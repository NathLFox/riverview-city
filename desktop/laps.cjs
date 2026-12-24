// npm run laps: puts your own best laps (never anyone else's) into dev/parts/laps.json, which the next build shows on everyone's board. Works on a copy, so the game's save is never touched
const { app, BrowserWindow } = require('electron'), fs = require('fs'), path = require('path'), os = require('os');
for (const f of fs.readdirSync(os.tmpdir())) if (f.startsWith('riverview-laps-')) try { fs.rmSync(path.join(os.tmpdir(), f), { recursive: true, force: true }); } catch (_) { } // copies left by earlier runs
const from = path.join(app.getPath('appData'), 'Riverview City 1996', 'Local Storage', 'leveldb'), dir = fs.mkdtempSync(path.join(os.tmpdir(), 'riverview-laps-')), to = path.join(dir, 'Local Storage', 'leveldb'), out = path.join(__dirname, '..', 'dev', 'parts', 'laps.json');
fs.mkdirSync(to, { recursive: true }); for (const f of fs.readdirSync(from)) if (f !== 'LOCK') fs.copyFileSync(path.join(from, f), path.join(to, f));
app.setPath('userData', dir); app.disableHardwareAcceleration();
app.whenReady().then(async () => {
  let code = 0; try {
    const page = path.join(dir, 'blank.html'); fs.writeFileSync(page, '<title>laps</title>'); const w = new BrowserWindow({ show: false }); await w.loadFile(page);
    const s = await w.webContents.executeJavaScript("({ laps: localStorage.getItem('rv-laps'), id: localStorage.getItem('rv-id'), name: localStorage.getItem('rv-name') })"), best = JSON.parse(s.laps || '{}'), old = fs.existsSync(out) ? JSON.parse(fs.readFileSync(out, 'utf8')) : { laps: {} };
    const laps = { ...old.laps }; for (const k in best) { const t = +best[k]?.t; if (/^\d+$/.test(k) && t > 5 && t < 3600 && !(laps[k] <= t)) laps[k] = +t.toFixed(3); } // only ever gets faster
    if (!s.id) throw Error('no rv-id yet: open the newest game once first'); if (!s.name && !old.name) console.log('NO NAME SET: type one in the play together panel');
    const now = { id: s.id, name: s.name || old.name || '', laps, others: old.others || {} }; if (!process.argv.includes('--look')) fs.writeFileSync(out, JSON.stringify(now, null, 1) + '\n'); console.log(JSON.stringify(now));
  } catch (e) { console.log('laps: ' + e.message); code = 1; } app.exit(code);
});
