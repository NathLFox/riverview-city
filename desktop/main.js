const { app, BrowserWindow, ipcMain, Menu, session } = require('electron');
const JOIN = 'wss://riverview-join.nathlfox.workers.dev'; // hands out join codes and introduces players to each other (joincodes/)
const webTried = []; // the game is entirely local, so anything reaching for the internet is refused, except other copies of the game on your own network and the join code service
const lan = h => /^(localhost|127\.|10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.|169\.254\.|100\.(6[4-9]|[7-9]\d|1[01]\d|12[0-7])\.|\[?::1\]?$|\[?f[cd][0-9a-f]{2}:)/i.test(h);
const allowed = u => { try { const x = new URL(u); return x.protocol === 'ws:' && lan(x.hostname) || u.startsWith(JOIN + '/'); } catch (_) { return false; } };
const fs = require('fs'), path = require('path'), os = require('os');
const { WebSocketServer } = require('ws');

const editsFile = () => path.join(app.getPath('userData'), 'edits.json');
const readEdits = () => {
  try { return JSON.parse(fs.readFileSync(editsFile(), 'utf8')); } catch (_) { }
  try { return JSON.parse(fs.readFileSync(path.join(__dirname, 'seed-edits.json'), 'utf8')); } catch (_) { return {}; }
};
const writeEdits = all => { const f = editsFile(), tmp = f + '.tmp'; fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(tmp, JSON.stringify(all)); fs.renameSync(tmp, f); };
ipcMain.handle('edits:load', () => readEdits());
// shapes from the hitbox workshop, in a file of their own next to the edits
const hitsFile = () => path.join(app.getPath('userData'), 'hitboxes.json'), readHits = () => { try { return JSON.parse(fs.readFileSync(hitsFile(), 'utf8')); } catch (_) { return {}; } };
ipcMain.handle('hits:load', () => readHits());
ipcMain.handle('hits:save', (_e, id, doc) => { if (!/^h[a-z0-9]{2,20}$/.test(id) || typeof doc?.id !== 'string') throw Error('bad id'); const f = hitsFile(); if (fs.existsSync(f)) { try { JSON.parse(fs.readFileSync(f, 'utf8')); } catch (_) { fs.copyFileSync(f, f + '.damaged'); } } const all = readHits(); if (doc.gone) delete all[id]; else all[id] = doc; fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f + '.tmp', JSON.stringify(all)); fs.renameSync(f + '.tmp', f); return all; });
ipcMain.handle('edits:save', (_e, id, doc) => { if (!/^s\d+$/.test(id)) throw Error('bad id'); const all = readEdits(); all[id] = doc; writeEdits(all); return all; });

const test = process.env.RV_SELFTEST; // a quick automatic check: starts the city, looks around, saves a picture and a report, quits
if (test) app.setPath('userData', path.join(app.getPath('temp'), 'riverview-selftest' + (process.env.RV_PROFILE ? '-' + process.env.RV_PROFILE : '')));
else if (process.env.RV_PROFILE) app.setPath('userData', path.join(app.getPath('appData'), 'Riverview City 1996 ' + process.env.RV_PROFILE)); // a second copy on the same PC, for trying multiplayer

// ---------- playing together: the host runs a small server; guests connect to it straight from the game ----------
let server = null, win = null, nextId = 1; const socks = new Map();
const tell = (...a) => { if (win && !win.isDestroyed() && !win.webContents.isDestroyed()) win.webContents.send(...a); }; // (a friend can still be connected as the window closes)
const addrs = () => Object.values(os.networkInterfaces()).flat().filter(a => a && a.family === 'IPv4' && !a.internal).map(a => a.address);
ipcMain.handle('net:host', (_e, port) => new Promise((ok, bad) => {
  if (server) return ok({ port: server.address().port, addrs: addrs() });
  const s = new WebSocketServer({ port, host: '0.0.0.0', maxPayload: 4 << 20 });
  s.on('listening', () => { server = s; ok({ port: s.address().port, addrs: addrs() }); });
  s.on('error', e => { if (!server) bad(String(e.code || e.message)); });
  s.on('connection', (ws, req) => { const id = nextId++; socks.set(id, ws); ws.on('message', d => tell('net:msg', id, String(d))); ws.on('close', () => { socks.delete(id); tell('net:leave', id); }); ws.on('error', () => { }); tell('net:join', id, req.socket.remoteAddress); });
}));
ipcMain.handle('net:stop', () => { if (server) { for (const w of socks.values()) w.close(); socks.clear(); server.close(); server = null; } return true; });
ipcMain.on('net:send', (_e, id, data) => { const w = socks.get(id); if (w && w.readyState === 1 && w.bufferedAmount < 2e6) w.send(data); });
ipcMain.on('net:kick', (_e, id) => socks.get(id)?.close());
ipcMain.handle('net:addrs', () => addrs());
ipcMain.handle('net:joinAt', () => JOIN);
const LAPS = process.env.RV_LAPS || (test ? '' : JOIN.replace('wss:', 'https:') + '/laps'); // where a lap time goes when the player says yes to sending it in; never for an automatic check
ipcMain.handle('laps:send', async (_e, o) => { if (!LAPS) return 'off'; try { const r = await fetch(LAPS, { method: 'POST', body: JSON.stringify({ ...o, ver: o.ver || app.getVersion() }), signal: AbortSignal.timeout(9000) }); return r.ok ? 'ok' : (await r.json()).no || 'no'; } catch (_) { return 'offline'; } });

app.whenReady().then(() => {
  Menu.setApplicationMenu(null);
  session.defaultSession.webRequest.onBeforeRequest((d, cb) => { const web = /^(https?|wss?):/i.test(d.url) && !allowed(d.url); if (web) webTried.push(d.url); cb({ cancel: web }); });
  win = new BrowserWindow({
    width: 1280, height: 800, show: true, focusable: !test, backgroundColor: '#000000', title: 'Riverview City 1996', autoHideMenuBar: true,
    webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: true, nodeIntegration: false, sandbox: true, backgroundThrottling: false }
  });
  win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  win.webContents.on('will-navigate', (e, url) => { if (url !== win.webContents.getURL()) e.preventDefault(); }); // loading itself again is fine: that's how you change city
  win.webContents.on('before-input-event', (_e, i) => { if (i.type === 'keyDown' && i.key === 'F11') win.setFullScreen(!win.isFullScreen()); });
  win.loadFile(path.join(__dirname, 'app', 'index.html'));
  if (test) selftest(win, test);
});
app.on('window-all-closed', () => { if (server) { for (const w of socks.values()) w.terminate(); server.close(); server = null; } app.quit(); });

async function selftest(win, out) {
  const ev = js => win.webContents.executeJavaScript(js), wait = ms => new Promise(r => setTimeout(r, ms)), errors = [], t0 = Date.now();
  win.webContents.on('console-message', (e) => { const m = e.message ?? arguments[2]; if ((e.level ?? 0) >= 3 || e.level === 'error') errors.push(String(m).slice(0, 300)); });
  const report = {}; let over = false; const step = k => { report.step = k; console.log('[selftest]', k, ((Date.now() - t0) / 1000).toFixed(1) + 's'); }; setTimeout(async () => { over = true; report.failed = 'timed out'; report.answers = await Promise.race([ev('JSON.stringify({hidden:document.hidden,on:self.riverview?.me.on,car:!!self.riverview?.me.car,frame:self.riverview?.gl?.info.render.frame})').catch(String), wait(3000).then(() => 'NO ANSWER')]); await wait(500); report.later = await Promise.race([ev('self.riverview?.gl?.info.render.frame').catch(String), wait(3000).then(() => 'NO ANSWER')]); report.errors = errors; report.webRequests = webTried; fs.writeFileSync(out, JSON.stringify(report, null, 1)); app.exit(2); }, +(process.env.RV_TIMEOUT || 90) * 1000);
  try {
    for (let i = 0; i < 120 && !(await ev('!!self.riverview').catch(() => false)); i++) await wait(500);
    step('loaded'); report.loadedSeconds = (Date.now() - t0) / 1000;
    report.three = await ev('self.THREE?.REVISION'); report.fonts = await ev('document.fonts.ready.then(()=>[...document.fonts].filter(f=>f.status==="loaded").map(f=>f.family+" "+f.weight).join(", "))');
    step('fonts'); await ev('riverview.start()'); step('started'); await wait(4000);
    report.walking = await ev('riverview.me.on'); report.peds = await ev('riverview.peds.length'); report.cars = await ev('riverview.cars.length');
    report.edits = await ev('(()=>{return rvDesk.loadEdits().then(a=>Object.values(a).reduce((n,d)=>n+Object.keys(d.items||{}).length,0))})()');
    step('edits'); report.claudeDb = await ev('claude.use("db").then(d=>!!d.collection("edits"))');
    await ev('claude.use("db").then(d=>d.collection("edits").doc("s99").set({items:{"test@0,0":{n:"Test",t:[0,0,0,0,1,1,1]}}}))');
    report.saveWorks = !!JSON.parse(fs.readFileSync(editsFile(), 'utf8')).s99;
    await ev('claude.use("db").then(d=>d.collection("hitboxes").doc("hselftest").set({id:"selftest",body:"{}"}))'); report.hitsSave = !!readHits().hselftest; await ev('claude.use("db").then(d=>d.collection("hitboxes").doc("hselftest").set({id:"selftest",gone:1}))'); report.hitsGone = !readHits().hselftest;
    step('saved'); const fr = await ev('new Promise(r=>{let n=0;const t=performance.now();const f=()=>{if(++n<120)requestAnimationFrame(f);else r((performance.now()-t)/120)};requestAnimationFrame(f);setTimeout(()=>r(-n),10000)})'); // Windows doesn't ask a covered window for pictures, so don't wait for ever
    if (fr > 0) report.msPerFrame = Math.round(fr * 10) / 10; else { report.notDrawn = `only ${-fr} of 120 frames in 10 s`; report.window = { visible: win.isVisible(), focused: win.isFocused(), minimised: win.isMinimized() }; report.ticks = await ev('new Promise(r=>{const a=performance.now();let n=0;const i=setInterval(()=>{riverview.tick(1/60);if(++n===30){clearInterval(i);r(Math.round(performance.now()-a))}},1)})'); }
    if (process.env.RV_SCRIPT) { step('script'); report.script = await ev(fs.readFileSync(process.env.RV_SCRIPT, 'utf8')); } // a scenario to play out, for testing
    const pic = await Promise.race([win.webContents.capturePage(), wait(5000)]); if (pic) fs.writeFileSync(out.replace(/\.json$/, '') + '.png', pic.toPNG());
  } catch (e) { report.failed = String(e && e.stack || e); }
  if (over) return; report.errors = errors; report.webRequests = webTried; fs.writeFileSync(out, JSON.stringify(report, null, 1)); app.quit();
}
