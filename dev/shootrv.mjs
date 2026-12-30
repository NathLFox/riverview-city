// node shootrv.mjs [shots] [checks]
import { spawn } from 'node:child_process'; import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
const want = process.argv.slice(2), all = !want.length, root = process.env.RVROOT || 'C:/Users/NathL/riverview-city', out = path.join(import.meta.dirname, 'rv'); fs.mkdirSync(out, { recursive: true });
const srv = http.createServer((q, r) => { const f = path.join(root, q.url === '/' ? 'index.html' : path.basename(q.url)); if (!fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': f.endsWith('js') ? 'text/javascript' : 'text/html; charset=utf-8' }); r.end(fs.readFileSync(f)); }); await new Promise(r => srv.listen(0, r)); const url = `http://localhost:${srv.address().port}/`;
const prof = path.join(out, 'prof' + process.pid), edge = spawn('C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', ['--headless=new', '--remote-debugging-port=0', '--user-data-dir=' + prof, '--window-size=1280,760', 'about:blank']);
const sleep = ms => new Promise(r => setTimeout(r, ms)), until = async (f, ms, what) => { const t = Date.now(); while (Date.now() - t < ms) { const v = await f(); if (v) return v; await sleep(60); } throw Error('timed out: ' + what); };
let ws; const wait = {}; let id = 0, errs = 0;
const cmd = (method, params = {}) => new Promise(r => { wait[++id] = r; ws.send(JSON.stringify({ id, method, params })); });
const ev = async e => { const r = await cmd('Runtime.evaluate', { expression: e, awaitPromise: true, returnByValue: true }); if (r.exceptionDetails) { errs++; console.log('EVAL', r.exceptionDetails.exception?.description?.slice(0, 600)); } return r.result?.value; };
const snap = async n => { const r = await cmd('Page.captureScreenshot', { format: 'jpeg', quality: 80 }); fs.writeFileSync(path.join(out, n + '.jpg'), Buffer.from(r.data, 'base64')); };
const frames = n => ev(`new Promise(r=>{let k=${n};const f=()=>--k?requestAnimationFrame(f):r(1);f()})`), faded = () => ev("new Promise(r=>{const f=()=>document.getElementById('fade').classList.contains('on')?requestAnimationFrame(f):r(1);f()})");
try {
  const port = await until(() => { try { return fs.readFileSync(path.join(prof, 'DevToolsActivePort'), 'utf8').split('\n')[0]; } catch { } }, 20000, 'browser');
  const tab = await until(async () => (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find(t => t.type === 'page'), 10000, 'tab');
  ws = new WebSocket(tab.webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
  ws.onmessage = m => { const d = JSON.parse(m.data); if (d.id) wait[d.id]?.(d.result ?? d); else if (d.method === 'Runtime.exceptionThrown') { errs++; console.log('EXC', d.params.exceptionDetails.exception?.description?.slice(0, 900)); } else if (d.method === 'Runtime.consoleAPICalled' && d.params.type !== 'log') { const s = d.params.args.map(a => a.value ?? a.description).join(' '); if (!s.includes('are deprecated with r150')) { errs++; console.log(d.params.type, s.slice(0, 2500)); } } };
  await cmd('Runtime.enable'); await cmd('Page.enable'); await cmd('Page.addScriptToEvaluateOnNewDocument', { source: (process.env.TOWN ? "try{localStorage.setItem('rv-city','crownford')}catch(e){};" : '') + "Object.defineProperty(navigator,'getGamepads',{value:()=>[],configurable:true})" }); /* a real controller on this PC would join in with the tests */ if (want.includes('mouse') || want.includes('fxsave')) await cmd('Page.addScriptToEvaluateOnNewDocument', { source: fs.readFileSync(path.join(import.meta.dirname, 'parts/mockdb.js'), 'utf8') }); const t0 = Date.now(); await cmd('Page.navigate', { url });
  await until(() => ev("!!self.riverview||/not (load|start)/.test(document.getElementById('go')?.textContent||'')"), 90000, 'city'); console.log('built in', Date.now() - t0, 'ms', await ev("document.getElementById('go').textContent"));
  if (!await ev('!!self.riverview')) throw Error('city failed to start'); if (!want.includes('wxcycle')) await ev('riverview.wxNow?.(0);1'); // the weather changes by itself: hold it clear, or no two runs would match
  await frames(30); if (all || want.includes('0-intro')) await snap('0-intro');
  if (all || want.includes('checks')) { console.log('title ms/frame', await ev('new Promise(r=>{let n=0,t=performance.now();const f=()=>++n<90?requestAnimationFrame(f):r(((performance.now()-t)/90).toFixed(1));f()})'), await ev('JSON.stringify({...riverview.gl.info.render,buildings:riverview.bl.length,trees:riverview.trees.length,cars:riverview.cars.length})')); }
  if (process.env.INTRO) { await sleep(700); await snap(process.env.TOWN ? 'tn-intro' : 'tn-intro-rv'); }
  await ev('riverview.start()');
  if (want.includes('trapv')) await ev(`self.trap={};for(const c of riverview.cars){let v=c.v;Object.defineProperty(c,'v',{get:()=>v,set:n=>{if(!(n>=0)){const w=(new Error().stack.split('\\n')[2]||'').trim().slice(0,90),k=(Number.isNaN(n)?'NaN ':n===undefined?'undefined ':'negative ')+w;trap[k]=trap[k]||{times:0,lowest:0};trap[k].times++;trap[k].lowest=Math.min(trap[k].lowest,n||0)}v=n}})}const P=AudioParam.prototype,S=P.setTargetAtTime;P.setTargetAtTime=function(...q){if(!q.every(Number.isFinite)){trap.badAudio=(trap.badAudio||0)+1}return S.apply(this,q)};1`);
  const at = (px, py, dz, yaw, p, h, y = 0) => ev(`(()=>{const r=riverview,m=r.me;r.free();Object.assign(m,{x:r.X(${px}),y:${y},z:r.Z(${py})+${dz},yaw:${yaw},pitch:${p},vx:0,vz:0,vy:0,fly:false});m.cy=m.y+1.68;r.time(${h})})()`);
  const shots = [['1-spawn', 766, 427, 8.2, -1.42, .05, 15.4], ['2-centre', 606, 428, 8.5, 1.4, .12, 13], ['3-oldtown', 985, 500, -3, .05, .16, 10], ['4-docks', 1150, 190, 6, .9, .16, 9], ['5-westridge', 113, 250, 7, 0, .05, 11], ['6-park', 265, 460, 0, 1.2, .03, 15], ['7-industrial', 200, 825, 8, 1.4, .1, 12], ['8-oakridge', 1096, 850, 6, .3, .05, 14], ['9-night', 520, 428, 8.5, -1.5, .08, 20.5], ['10-tower', 422, 533, -7.6, -1.1, -.2, 17.2, 68], ['11-bridge', 443, 300, 0, 0, .05, 17], ['12-crescent', 1087, 530, 0, -1.2, .04, 18.1], ['13-meadow', 690, 800, 0, .4, .04, 16]];
  for (const [n, ...a] of shots) if (all || want.includes(n)) { await at(...a); await frames(30); await snap(n); }
  if (all || want.includes('14-air')) { await ev('riverview.time(13);riverview.view(riverview.X(668),1150,riverview.Z(510)+30,riverview.X(668),0,riverview.Z(510))'); await frames(16); await snap('14-air'); await ev('riverview.view(riverview.X(1000),260,riverview.Z(860),riverview.X(820),0,riverview.Z(430))'); await frames(16); await snap('15-air2'); await ev('riverview.view(riverview.X(900),170,riverview.Z(330),riverview.X(1150),0,riverview.Z(130))'); await frames(16); await snap('16-air3'); await ev('riverview.free()'); }
  if (all || want.includes('map')) { await ev("document.getElementById('bmap').click()"); await frames(3); await snap('17-map'); await ev("[...document.querySelectorAll('#mapbox button')].find(b=>b.textContent==='Branschurch Town').click()"); await faded(); console.log('travel', await ev("(()=>{const r=riverview;return [r.me.x/1.7+668,r.me.z/1.7+510].map(v=>v.toFixed(0))+''})()"));
    await cmd('Emulation.setDeviceMetricsOverride', { width: 390, height: 780, deviceScaleFactor: 2, mobile: true }); await ev("dispatchEvent(new Event('resize'));document.getElementById('touch').hidden=false;1"); await frames(30); await snap('18-phone'); await ev("document.getElementById('bmap').click()"); await frames(3); await snap('19-phone-map'); console.log('overflow', await ev('document.documentElement.scrollWidth')); await ev("document.getElementById('mapx').click()"); await cmd('Emulation.clearDeviceMetricsOverride'); await ev("dispatchEvent(new Event('resize'))"); }
  if (all || want.includes('checks')) {
    await at(606, 428, 8.5, 1.4, .12, 13); await frames(40); console.log('street ms/frame', await ev('new Promise(r=>{let n=0,t=performance.now();const f=()=>++n<120?requestAnimationFrame(f):r(((performance.now()-t)/120).toFixed(1));f()})'), await ev('JSON.stringify(riverview.gl.info.render)'));
    console.log(await ev(`(()=>{const L=riverview,m=L.me,{X,Z}=L;L.gl.render=()=>{};const place=(px,py,dx,dz,yaw,y=0)=>Object.assign(m,{x:X(px)+dx,y,z:Z(py)+dz,yaw,pitch:0,vx:0,vz:0,vy:0,fly:false});const sim=(k,n)=>{L.keys[k]=true;for(let i=0;i<n;i++)L.tick(1/60);L.keys[k]=false;return [(m.x/1.7+668).toFixed(1),m.y.toFixed(2),(m.z/1.7+510).toFixed(1)]+''};
      const r={};place(606,428,0,8.5,1.4);const ov={},trav=L.cars.map(()=>0),was=L.cars.map(c=>[c.x,c.z]);let idle=0,off=0,rightSide=0,samples=0;for(let i=0;i<7200;i++){L.tick(1/30);L.cars.forEach((c,k)=>{const d=Math.hypot(c.x-was[k][0],c.z-was[k][1]);if(d<3)trav[k]+=d;was[k]=[c.x,c.z]});if(i%30===0){for(let a=0;a<L.cars.length;a++){const A=L.cars[a];idle=Math.max(idle,A.idle);samples++;if(!A.turn&&!(L.at(A.x,A.z)&32)&&Math.abs(A.z)<800)off++;for(let b=a+1;b<L.cars.length;b++){const C=L.cars[b];if(Math.hypot(A.x-C.x,A.z-C.z)<1.9)ov[a+'-'+b]=(ov[a+'-'+b]||0)+1}}}}
      r.traffic={clips:Object.keys(ov).length,longest:Math.max(0,...Object.values(ov)),avgMetres:trav.reduce((a,b)=>a+b)/trav.length|0,least:Math.min(...trav)|0,longestWait:idle|0,offRoad:off,samples};
      r.peds={bad:L.peds.filter(p=>!isFinite(p.x+p.z)).length,wet:L.peds.filter(p=>!(L.at(p.x,p.z)&3)&&Math.abs(p.x)<1100&&Math.abs(p.z)<830).length,inCarriageway:L.peds.filter(p=>(L.at(p.x,p.z)&32)&&!p.cross).length,inBuildings:L.peds.filter(p=>L.at(p.x,p.z)&16).length};
      place(570,320,0,0,Math.PI);r.startOfRiverWalk=sim('KeyW',5);place(650,285,0,60,0);place(560,302,0,0,0);r.riverStopsYou=sim('KeyW',400);place(443,320,4,0,0);r.crossBridge=sim('KeyW',1500);place(422,533,0,22,0);r.towerWall=sim('KeyW',240);place(422,533,8,-7,0,68);r.deckRail=sim('KeyW',200);place(3,500,0,0,Math.PI/2);r.mapEdge=sim('KeyW',200);return JSON.stringify(r,null,1)})()`));
    await ev('1');
  }
  const lib = f => { const D = path.join(import.meta.dirname, 'parts'); return fs.readFileSync(path.join(D, f), 'utf8').replace('LIB', () => fs.readFileSync(path.join(D, 'ped-lib.txt'), 'utf8')); };
  if (want.includes('trapv')) console.log('TRAP', await ev('JSON.stringify(trap)'));
  if (want.includes('launch')) console.log(await ev(lib('ped-launch.txt')));
  if (want.includes('melaunch')) console.log(await ev(lib('me-launch.txt')));
  if (want.includes('fp')) console.log('FP', await ev(lib('fp.txt')));
  if (want.includes('eda')) console.log(await ev(lib('ed-a.txt')));
  if (want.includes('fxsave')) await (await import('./fxsave-test.mjs')).default({ cmd, ev, sleep, until, url });
  if (want.includes('edb')) console.log(await ev(lib('ed-b.txt')));
  if (want.includes('mouse')) await (await import('./ed-mouse.mjs')).default({ cmd, ev, snap, frames, sleep, until, url });
  if (want.includes('bad')) await (await import('./ed-bad.mjs')).default({ cmd, ev, sleep, until, url });
  if (want.includes('edc')) await (await import('./ed-more.mjs')).default({ cmd, ev, snap, frames, sleep });
  if (want.includes('front')) await (await import('./ed-front.mjs')).default({ ev, snap, frames, sleep });
  if (want.includes('finput')) await (await import('./fight-input.mjs')).default({ cmd, ev, snap, frames, sleep });
  if (want.includes('ffreeze')) await (await import('./fight-freeze.mjs')).default({ ev, snap });
  if (want.includes('dkeys')) await (await import('./dodge-keys.mjs')).default({ cmd, ev, snap, frames, sleep });
  if (want.some(w => w.startsWith('d-'))) await (await import('./dodge-test.mjs')).default({ cmd, ev, snap, frames, sleep, want });
  if (want.some(w => w.startsWith('p-'))) await (await import('./mates-test.mjs')).default({ cmd, ev, snap, frames, sleep, want });
  if (want.some(w => w.startsWith('s-'))) await (await import('./spar-test.mjs')).default({ cmd, ev, snap, frames, sleep, want });
  if (want.some(w => w.startsWith('w-'))) await (await import('./mind2-test.mjs')).default({ cmd, ev, snap, frames, sleep, want });
  if (want.some(w => w.startsWith('m-'))) await (await import('./mind-test.mjs')).default({ cmd, ev, snap, frames, sleep, want });
  if (want.some(w => w.startsWith('r-'))) await (await import('./seats-test.mjs')).default({ ev, snap, sleep, want });
  if (want.includes('bigwho')) await (await import('./bigwho-test.mjs')).default({ ev, snap, sleep });
  if (want.includes('cullwhat')) await (await import('./cull2-test.mjs')).default({ ev });
  if (want.includes('cullsafe')) await (await import('./cull3-test.mjs')).safe({ ev });
  if (want.includes('culldrive')) await (await import('./cull3-test.mjs')).drive({ ev });
  if (want.includes('cullwhy')) await (await import('./cull3-test.mjs')).why({ ev });
  if (want.includes('cullmove')) await (await import('./cull3-test.mjs')).move({ ev });
  if (want.includes('cullshade')) await (await import('./cull3-test.mjs')).shade({ ev });
  if (want.some(w => w.startsWith('sk-'))) await (await import('./skid-test.mjs')).default({ ev, snap, frames, want });
  if (want.some(w => w.startsWith('cv-'))) await (await import('./cover-test.mjs')).default({ ev, snap, frames, cmd, want });
  if (want.includes('cv-aim')) await (await import('./cover-test.mjs')).aim({ ev });
  if (want.includes('cv-edge')) await (await import('./cover-test.mjs')).edge({ ev, snap, frames });
  if (want.includes('vl-stuck')) await (await import('./village-test.mjs')).stuck({ ev });
  if (want.some(w => w.startsWith('gn-'))) await (await import('./gun-test.mjs')).default({ cmd, ev, snap, frames, sleep, until, want });
  if (want.some(w => w.startsWith('sh-'))) await (await import('./shoot-test.mjs')).default({ cmd, ev, snap, frames, sleep, until, want });
  if (want.some(w => w.startsWith('dp-'))) await (await import('./depot-test.mjs')).default({ cmd, ev, snap, frames, sleep, until, want });
  if (want.includes('shed-play')) await (await import('./shed-test.mjs')).play({ cmd, ev, frames, sleep });
  if (want.some(w => w.startsWith('shed-'))) await (await import('./shed-test.mjs')).default({ cmd, ev, snap, frames, sleep, until, want });
  if (want.includes('vl-pins')) await (await import('./village-test.mjs')).pins({ ev });
  if (want.some(w => w.startsWith('vl-'))) await (await import('./village-test.mjs')).default({ ev, snap, frames, want });
  if (want.some(w => w.startsWith('ds-'))) await (await import('./dash-test.mjs')).default({ ev, want });
  if (want.some(w => w.startsWith('sp-'))) await (await import('./sprint-test.mjs')).default({ ev, snap, frames, cmd, want });
  if (want.includes('cv-pose')) await (await import('./cover-test.mjs')).pose({ ev });
  if (want.includes('cvwhy')) await (await import('./cover-test.mjs')).why({ ev });
  if (want.includes('cullpics')) await (await import('./cull3-test.mjs')).pics({ ev, snap, frames });
  if (want.includes('cull')) await (await import('./cull-test.mjs')).default({ ev, sleep });
  if (want.includes('bigmap')) await (await import('./bigmap-test.mjs')).default({ cmd, ev, snap, sleep });
  if (want.some(w => w.startsWith('tn-'))) await (await import('./town-test.mjs')).default({ cmd, ev, snap, frames, sleep, until, want });
  if (want.some(w => w.startsWith('pr-'))) await (await import('./prompts-test.mjs')).default({ cmd, ev, snap, frames, sleep, until, want });
  if (want.some(w => w.startsWith('wy-'))) await (await import('./way-test.mjs')).default({ ev, snap, frames, sleep, want });
  if (want.some(w => w.startsWith('dv-'))) await (await import('./dive-test.mjs')).default({ ev, snap, frames, sleep, want });
  if (want.some(w => w.startsWith('bp-'))) await (await import('./bump-test.mjs')).default({ ev, snap, sleep, want });
  if (want.some(w => w.startsWith('tk-'))) await (await import('./tackle-test.mjs')).default({ ev, snap, frames, sleep, want });
  if (want.some(w => w.startsWith('hu-'))) await (await import('./hunt-test.mjs')).default({ ev, snap, frames, sleep, want });
  if (want.some(w => w.startsWith('co-'))) await (await import('./cops-test.mjs')).default({ ev, snap, frames, sleep, want });
  if (want.some(w => w.startsWith('ca-'))) await (await import('./calls-test.mjs')).default({ ev, snap, frames, sleep, want });
  if (want.some(w => w.startsWith('gr-'))) await (await import('./grit-test.mjs')).default({ ev, snap, frames, sleep, want });
  if (want.includes('grmore')) await (await import('./grit-test.mjs')).more({ ev, snap, frames });
  if (want.some(w => w.startsWith('ha-'))) await (await import('./haul-test.mjs')).default({ ev, snap, frames, sleep, want });
  if (want.some(w => w.startsWith('re-'))) await (await import('./react-test.mjs')).default({ ev, snap, frames, sleep, want });
  if (want.some(w => w.startsWith('lk-'))) await (await import('./looks-test.mjs')).default({ cmd, ev, snap, frames, sleep, want });
  if (want.some(w => w.startsWith('pe-'))) await (await import('./people-test.mjs')).default({ ev, snap, frames, want });
  if (want.includes('kerb')) await (await import('./kerb-test.mjs')).default({ ev, snap, frames });
  for (const k of ['wxcycle', 'weather', 'wxpics', 'wxroom', 'rainfall', 'rainride', 'rainlean']) if (want.includes(k)) await (await import('./weather-test.mjs')).default[k]({ ev, snap, frames, sleep, cmd });
  if (want.includes('buildings')) await (await import('./buildings-test.mjs')).default({ ev });
  if (want.includes('semipics')) await (await import('./semi-test.mjs')).pics({ ev, snap, sleep });
  if (want.includes('semistreets')) await (await import('./semi-test.mjs')).streets({ ev, snap, sleep });
  if (want.includes('semiplay')) await (await import('./semi-test.mjs')).play({ ev });
  if (want.includes('places')) await (await import('./semi-test.mjs')).places({ ev });
  if (want.includes('semicost')) await (await import('./semi-test.mjs')).cost({ ev, sleep });
  if (want.includes('solopics')) await (await import('./semi-test.mjs')).solo({ ev, snap, sleep });
  if (want.includes('solostreets')) await (await import('./semi-test.mjs')).soloStreets({ ev, snap, sleep });
  if (want.includes('roadpics')) await (await import('./road-test.mjs')).pics({ ev, snap, frames });
  if (want.includes('roadedit')) await (await import('./road-test.mjs')).edit({ ev });
  if (want.includes('roadmount')) await (await import('./road-test.mjs')).mount({ ev });
  if (want.includes('roadplay')) await (await import('./road-test.mjs')).play({ ev });
  if (want.includes('semifind')) await (await import('./semi-test.mjs')).find({ ev });
  if (want.includes('yard')) await (await import('./yard-test.mjs')).default({ cmd, ev, snap, sleep, until });
  if (want.includes('yardpics')) await (await import('./yard-test.mjs')).pics({ ev, snap, sleep });
  if (want.includes('yardfind')) await (await import('./yardfind-test.mjs')).default({ cmd, ev, snap, sleep, until });
  for (const [k, f] of [['blkpics', 'pics'], ['blkstreets', 'streets'], ['blkplay', 'play'], ['blkcost', 'cost']]) if (want.includes(k)) await (await import('./block-test.mjs'))[f]({ ev, snap, sleep, frames });
  for (const [k, f] of [['hipics', 'pics'], ['histreets', 'streets'], ['hiplay', 'play'], ['hicost', 'cost'], ['hipics2', 'pics2'], ['hilongs', 'longs']]) if (want.includes(k)) await (await import('./high-test.mjs'))[f]({ ev, snap, sleep, frames });
  for (const [k, f] of [['dklist', 'list'], ['dkjump', 'jump'], ['dkcrowd', 'crowd'], ['dkstreets', 'streets'], ['dkzone', 'zone'], ['dkpics', 'pics'], ['dkplay', 'play'], ['dkcost', 'cost']]) if (want.includes(k)) await (await import('./docks-test.mjs'))[f]({ ev, snap, sleep, frames });
  for (const [k, f] of [['rgids', 'ids'], ['rgpics', 'pics'], ['rgmap', 'map'], ['rgeach', 'each'], ['rgpaths', 'paths'], ['rgwhy', 'why'], ['rgall', 'all'], ['rgkerbs', 'kerbs'], ['rgticks', 'ticks'], ['rgcars', 'traffic'], ['rgbusy', 'busy'], ['rgwalk', 'walk'], ['rgcost', 'cost'], ['rgdrive', 'drive']]) if (want.includes(k)) await (await import('./ring-test.mjs'))[f]({ ev, snap, sleep, frames, cmd });
  for (const [k, f] of [['arpics', 'pics'], ['armap', 'map'], ['arclear', 'clear'], ['arcars', 'cars'], ['ardrive', 'drive'], ['arlow', 'low2'], ['arme', 'me2'], ['arways', 'ways'], ['arsigns', 'signs'], ['arwhy', 'why'], ['arslip', 'slipat'], ['argant', 'gant'], ['arslope', 'slopes'], ['arslopeme', 'slopeme'], ['arwalk', 'walk']]) if (want.includes(k)) await (await import('./aroad-test.mjs'))[f]({ ev, snap, sleep, frames, until });
  if (want.includes('rdplan')) await (await import('./roads-test.mjs')).plan({ ev, snap, sleep, frames });
  for (const [k, f] of [['wklist', 'list'], ['wkpics', 'pics'], ['wkstreets', 'streets'], ['wkplay', 'play'], ['wkcost', 'cost'], ['wkclear', 'clear']]) if (want.includes(k)) await (await import('./works-test.mjs'))[f]({ ev, snap, sleep, frames });
  for (const [k, f] of [['gllist', 'list'], ['glpics', 'pics'], ['glstreets', 'streets'], ['glplay', 'play'], ['glcost', 'cost']]) if (want.includes(k)) await (await import('./glass-test.mjs'))[f]({ ev, snap, sleep, frames });
  if (want.includes('where')) await (await import('./where-test.mjs')).default({ ev, snap, sleep });
  for (const [k, f] of [['brifind', 'find'], ['bripics', 'pics'], ['bristreets', 'streets'], ['briplay', 'play'], ['bricost', 'cost']]) if (want.includes(k)) await (await import('./brick-test.mjs'))[f]({ ev, snap, sleep, frames });
  for (const [k, f] of [['stopics', 'pics'], ['stostreets', 'streets'], ['stoplay', 'play'], ['stocost', 'cost'], ['stobrick', 'brick'], ['stohome', 'home']]) if (want.includes(k)) await (await import('./stone-test.mjs'))[f]({ ev, snap, sleep, frames });
  for (const [k, f] of [['tudfind', 'find'], ['tudpics', 'pics'], ['tudstreets', 'streets'], ['tudplay', 'play'], ['tudcost', 'cost']]) if (want.includes(k)) await (await import('./tudor-test.mjs'))[f]({ ev, snap, sleep, frames });
  for (const [k, f] of [['terrfind', 'find'], ['terrgaps', 'gaps'], ['terrroom', 'room'], ['terrwhy', 'why'], ['terrbend', 'bend'], ['terrcost', 'cost'], ['terrpics', 'pics'], ['terrstreets', 'streets'], ['terrplay', 'play']]) if (want.includes(k)) await (await import('./terr-test.mjs'))[f]({ ev, snap, sleep, frames });
  if (want.includes('chy')) await (await import('./chy-test.mjs')).default({ ev, snap, frames });
  if (want.includes('plateedit')) await (await import('./plates-test.mjs')).edited({ ev, snap, frames });
  for (const k of ['plates', 'platepics']) if (want.includes(k)) await (await import('./plates-test.mjs')).default[k]({ ev, snap, frames });
  for (const k of ['glide', 'glideme', 'glidejam', 'glidetrace', 'glidepics']) if (want.includes(k)) await (await import('./glide-test.mjs')).default[k]({ ev, snap, frames });
  if (want.includes('padtouch')) await (await import('./padtouch-test.mjs')).default({ ev, sleep });
  if (want.includes('pad')) await (await import('./pad-test.mjs')).default({ cmd, ev, snap, sleep, until });
  for (const k of ['carpics', 'carmix', 'carplay', 'buspics', 'busclose', 'busplay', 'vanpics', 'vanmix', 'sppics', 'cost', 'reverse']) if (want.includes(k)) await (await import('./cars-test.mjs')).default[k]({ cmd, ev, snap, sleep, frames });
  if (want.includes('posters')) await (await import('./trial-test.mjs')).posters({ ev, snap, sleep, frames });
  for (const k of ['trial', 'trialpics', 'regrid']) if (want.includes(k)) await (await import('./trial-test.mjs')).default[k]({ cmd, ev, snap, sleep, frames });
  for (const k of ['f1sum', 'f1two', 'fwpics']) if (want.includes(k)) await (await import('./f1two-test.mjs')).default[k]({ ev, snap, sleep, frames });
  for (const k of ['racepics', 'raceplay', 'raceids']) if (want.includes(k)) await (await import('./race-test.mjs')).default[k]({ ev, snap, sleep, frames });
  if (want.includes('rvcount')) await (await import('./calling-pics.mjs')).counts({ ev });
  if (want.includes('calling')) await (await import('./calling-pics.mjs')).default.calling({ ev, snap, sleep, cmd });
  for (const k of ['steer', 'steerpics']) if (want.includes(k)) await (await import('./steer-test.mjs')).default[k]({ ev, snap, sleep, frames });
  for (const k of ['gap', 'shade', 'shadepics', 'shadenear', 'shadeed', 'suns', 'speckle']) if (want.includes(k)) await (await import('./shade-test.mjs')).default[k]({ ev, snap, sleep, frames });
  if (want.includes('smallmap')) await (await import('./mini-test.mjs')).default({ cmd, ev, snap, frames, sleep });
  if (want.includes('myarrow')) await (await import('./arrow-test.mjs')).default({ ev, snap, frames });
  if (want.includes('mapzoom')) await (await import('./zoom-test.mjs')).default({ ev, snap });
  if (want.includes('inside')) await (await import('./inside-test.mjs')).default({ cmd, ev, snap, sleep, until });
  if (want.includes('objids')) await (await import('./inside-test.mjs')).objids({ ev });
  if (want.includes('laps')) await (await import('./laps-test.mjs')).default({ cmd, ev, snap, sleep });
  if (want.includes('sendlap')) await (await import('./sendlap-test.mjs')).default({ cmd, ev, snap, sleep });
  if (want.includes('travel')) await (await import('./travel-test.mjs')).default({ cmd, ev, snap, sleep });
  if (want.includes('fov')) await (await import('./fov-test.mjs')).default({ cmd, ev, snap, sleep, until });
  if (want.includes('options')) await (await import('./opts-test.mjs')).default({ cmd, ev, snap, frames, sleep });
  if (want.includes('version')) await (await import('./version-test.mjs')).default({ cmd, ev, snap, frames });
  if (want.includes('minisize')) await (await import('./minisize-test.mjs')).default({ ev });
  if (want.includes('pulledpics')) await (await import('./pulled-pics.mjs')).default({ ev, snap, frames });
  if (want.includes('missing')) await (await import('./miss.mjs')).default({ ev });
  if (want.includes('overlap')) await (await import('./overlap.mjs')).default({ ev });
  if (want.includes('gridpics')) await (await import('./grid-pics.mjs')).default({ ev, snap, frames });
  if (want.includes('corner')) await (await import('./corner.mjs')).default({ ev });
  if (want.includes('cornerpics')) await (await import('./corner-pics.mjs')).default({ ev, snap, frames });
  if (want.includes('copwhere')) await (await import('./cops-where.mjs')).default({ ev });
  if (want.includes('coptough')) await (await import('./police-test.mjs')).tough({ ev });
  if (want.includes('copdoors')) await (await import('./police-test.mjs')).doors({ ev, snap, frames });
  for (const k of ['dirtpics', 'dirtstreets', 'dirtdoor', 'dirtwet']) if (want.includes(k)) await (await import('./dirt-test.mjs'))[k]({ ev, snap, frames });
  if (want.includes('cops')) await (await import('./police-test.mjs')).default({ ev, snap, frames });
  if (want.includes('carnames')) await (await import('./carnames-test.mjs')).default({ ev, snap, frames });
  if (want.includes('world')) await (await import('./world-test.mjs')).default({ ev });
  if (want.includes('locked')) await (await import('./locked-test.mjs')).default({ ev, snap, sleep, frames });
  for (const k of ['f1pics', 'f1play', 'f1flip', 'handling', 'f1more']) if (want.includes(k)) await (await import('./f1-test.mjs')).default[k]({ ev, snap, sleep, frames });
  if (want.includes('fixit')) await (await import('./repair-test.mjs')).default({ ev, snap, sleep, frames });
  if (want.includes('who')) await (await import('./who-test.mjs')).default({ ev, snap, sleep, frames });
  if (want.includes('racebefore')) await (await import('./race-before.mjs')).default({ ev, snap, sleep });
  if (want.includes('names')) await (await import('./names-test.mjs')).default({ ev, snap, sleep });
  if (want.includes('whl')) await (await import('./wheel-test.mjs')).default({ ev, snap, sleep });
  if (want.includes('dmg')) await (await import('./dmg-test.mjs')).default({ ev, snap, sleep });
  if (want.includes('vol')) await (await import('./vol-test.mjs')).default({ cmd, ev, snap, sleep, until });
  if (want.includes('fleet')) await (await import('./fleet-test.mjs')).default({ cmd, ev, sleep, until });
  if (want.includes('llock')) await (await import('./lock-test.mjs')).default({ cmd, ev, snap, frames, sleep });
  if (want.includes('carlook')) await (await import('./look-test.mjs')).default({ cmd, ev, snap, frames, sleep });
  if (want.includes('lpics')) await (await import('./lock-pics.mjs')).default({ cmd, ev, snap, frames });
  if (want.includes('foot')) await (await import('./foot-test.mjs')).default({ ev, snap });
  if (want.includes('fmany')) await (await import('./fight-many.mjs')).default({ ev });
  if (want.includes('fwhy')) await (await import('./fight-why.mjs')).default({ ev });
  if (want.includes('ko')) await (await import('./ko-test.mjs')).default({ ev });
  if (want.includes('slowup')) await (await import('./slowup-test.mjs')).default({ ev });
  if (want.includes('slow2')) await (await import('./slow2-test.mjs')).default({ ev, snap });
  if (want.includes('fallpics')) await (await import('./fallpics-test.mjs')).default({ ev, snap });
  if (want.includes('spin')) await (await import('./spin-test.mjs')).default({ ev });
  if (want.includes('lie')) await (await import('./lie-test.mjs')).default({ ev, snap });
  if (want.some(w => w.startsWith('pl-'))) await (await import('./plunge-test.mjs')).default({ ev, snap, want });
  if (want.includes('size')) await (await import('./size-test.mjs')).default({ ev });
  if (want.includes('dbg')) await (await import('./debug-test.mjs')).default({ cmd, ev, snap, sleep });
  if (want.includes('dbgcars')) await (await import('./debug-test.mjs')).cars({ ev, snap, sleep });
  if (want.some(w => w.startsWith('hx-'))) await (await import('./hitedit-test.mjs')).default({ cmd, ev, snap, sleep, want });
  if (want.includes('hxshared')) await (await import('./hitedit-test.mjs')).shared({ ev, sleep });
  if (want.includes('hull')) await (await import('./hull-test.mjs')).default({ ev, snap });
  if (want.includes('fxpics')) await (await import('./fairfax-pics.mjs')).default({ ev, snap, sleep, cmd }); if (want.includes('fxpose')) await (await import('./fairfax-pics.mjs')).pose({ ev, snap, sleep, cmd }); if (want.includes('fxact')) await (await import('./fairfax-pics.mjs')).act({ ev, snap, sleep, cmd });
  if (want.includes('ledge')) await (await import('./ledge-test.mjs')).default({ ev, snap });
  if (want.includes('ffall')) await (await import('./fall-test.mjs')).default({ ev, snap });
  if (want.includes('alarms')) await (await import('./alarm-test.mjs')).default({ ev });
  if (want.includes('ears')) await (await import('./ears-test.mjs')).default({ ev });
  if (want.includes('estreet')) await (await import('./ears-street.mjs')).default({ ev });
  if (want.includes('inroad')) await (await import('./carriageway.mjs')).default({ ev });
  if (want.includes('fback')) await (await import('./fight-back.mjs')).default({ ev, snap });
  if (want.includes('fight')) await (await import('./fight-test.mjs')).default({ ev, snap, cmd, frames, sleep });
  if (want.includes('ped')) console.log(await ev(lib('ped-num.txt')));
  for (const [n, sp] of [['p-slow', 7], ['p-fast', 15]]) if (want.includes(n)) { console.log(n, await ev(lib('ped-shot.txt').replaceAll('SPEED', sp))); const d = await ev('pedSheet()'); fs.writeFileSync(path.join(out, n + '.jpg'), Buffer.from(d.split(',')[1], 'base64')); console.log(n, await ev('pedInfo')); }
  if (want.includes('probe')) console.log(await ev(fs.readFileSync('parts/probe.txt','utf8')));
  if (want.includes('third')) {
    console.log(await ev(fs.readFileSync('parts/third.txt', 'utf8')));
    const T3 = async (n, px, py, dz, yaw, p, h, keys, k, y = 0, extra = '') => { await at(px, py, dz, yaw, p, h, y); await ev('riverview.person(true);' + extra + keys.map(q => "riverview.keys." + q + "=true").join(';') + ';1'); await frames(k); await snap(n); await ev('for(const k in riverview.keys)riverview.keys[k]=false'); };
    await T3('t1-walk', 590, 428, 8, 1.5, -.08, 13, ['KeyW'], 70); await T3('t2-run', 752, 427, 8, -1.5, -.05, 15.4, ['KeyW', 'ShiftLeft'], 50); await T3('t3-front', 985, 500, 0, 3.1, -.05, 10, ['KeyS'], 60); await T3('t4-side', 265, 460, 4, 1.2, -.1, 15, ['KeyD'], 50); await T3('t5-fly', 700, 440, 0, .8, -.25, 14, ['KeyW'], 80, 90, 'riverview.me.fly=true;'); await T3('t6-night', 520, 428, 8, -1.5, -.05, 20.5, [], 40); await T3('t7-tower', 422, 533, -6, -1.1, -.15, 16, [], 40, 68);
    await cmd('Emulation.setDeviceMetricsOverride', { width: 390, height: 780, deviceScaleFactor: 2, mobile: true }); await ev("dispatchEvent(new Event('resize'));document.getElementById('touch').hidden=false;1"); await T3('t8-phone', 752, 427, 8, -1.5, -.05, 15.4, [], 40); await cmd('Emulation.clearDeviceMetricsOverride'); await ev("dispatchEvent(new Event('resize'))");
  }
  if (want.includes('drive')) {
    const D = async (n, k, px, py, yawOff, h, third, hold, k2) => { await at(px, py, 8, 0, 0, h); await frames(3); await ev("(()=>{const r=riverview,m=r.me;r.person(" + third + ");const V=r.cars.filter(c=>c.k===" + k + "&&!c.turn).sort((a,b)=>Math.hypot(a.x-m.x,a.z-m.z)-Math.hypot(b.x-m.x,b.z-m.z))[0];r.getIn({V,from:'traffic'});" + (third ? "m.yaw=m.car.ry-Math.PI/2+" + yawOff + ";m.pitch=-.16;m.looked=1e9;" : "") + hold.map(q => "r.keys." + q + "=true").join(';') + "})()"); await frames(k2); await snap(n); await ev('for(const k in riverview.keys)riverview.keys[k]=false;riverview.me.looked=-9;riverview.getOut(true)'); };
    await D('d1-chase', 0, 752, 427, 0, 15, true, ['KeyW'], 90); await D('d2-seat', 0, 606, 428, 0, 13, false, ['KeyW'], 60); await D('d3-bus', 2, 520, 428, .5, 12, true, ['KeyW'], 70); await D('d4-night', 0, 520, 428, 0, 20.5, true, ['KeyW'], 70); await D('d5-vanseat', 1, 985, 500, 0, 11, false, ['KeyW'], 40);
    await ev("(()=>{const r=riverview,m=r.me,X=r.X,Z=r.Z;const P=r.parked.filter(p=>!p.gone&&!p.k&&Math.hypot(p.x-X(1096),p.z-Z(850))<120)[2];r.person(true);Object.assign(m,{x:P.x-Math.sin(P.ry)*1.6,z:P.z-Math.cos(P.ry)*1.6,y:0,cy:1.68,yaw:P.ry+1.2,pitch:-.15,vx:0,vz:0});r.time(14)})()"); await frames(40); await snap('d6-parked');
    await cmd('Emulation.setDeviceMetricsOverride', { width: 390, height: 780, deviceScaleFactor: 2, mobile: true }); await ev("dispatchEvent(new Event('resize'));document.getElementById('touch').hidden=false;1"); await D('d7-phone', 0, 752, 427, 0, 15, true, [], 30); await cmd('Emulation.clearDeviceMetricsOverride'); await ev("dispatchEvent(new Event('resize'))");
    console.log(await ev(fs.readFileSync('parts/drive.txt', 'utf8')));
  }
  if (want.includes('seq')) { const o = JSON.parse(await ev(fs.readFileSync('parts/seq.txt','utf8'))); console.log(o.info); for (const [ms, n] of o.shots) { await ev('new Promise(r=>setTimeout(r,' + ms + '))'); await snap(n); } console.log(await ev('JSON.stringify(window.__log||null)')); }
  if (want.includes('look')) { console.log(await ev(fs.readFileSync('parts/look.txt','utf8'))); await frames(16); await snap('look'); await ev('riverview.free()'); }
  if (want.includes('aishots')) {
    const run = (cls, stop) => "(()=>{const r=riverview,m=r.me,{G}=r,g=r.gl.render;r.gl.render=()=>{};r.time(13);Object.assign(m,{x:r.X(606)-3,z:r.Z(428)+9,y:0});for(let i=0;i<30;i++)r.tick(1/30);const es=G.edges.filter(e=>e.c===" + cls + "&&e.len>90&&Math.hypot(e.p[e.p.length>>1][0]-m.x,e.p[e.p.length>>1][1]-m.z)<260);let got=null;for(const e of es.slice(0,6)){const q=G.lane(e,0,e.len*.5,[0,3,2.5,1.75][" + cls + "]),V=r.makeRide(0,'#c3121c',q[0],q[1],Math.atan2(-q[3],q[2])+.35);r.upright(V,q[0],q[1]);r.letGo(V);for(let i=0;i<30*70&&!got;i++){r.tick(1/30);const c=r.cars.find(c=>c.e===e&&" + stop + "&&Math.hypot(c.x-q[0],c.z-q[1])<8);if(c)got=[q,c]}if(got)break}r.gl.render=g;if(!got)return 'none';const [q]=got;r.view(q[0]-q[2]*15+q[3]*5,9,q[1]-q[3]*15-q[2]*5,q[0]+q[2]*2,0,q[1]+q[3]*2);return 'got'})()";
    console.log(await ev(run(2, 'Math.abs(c.o)>1.6'))); await frames(2); await snap('a1-round'); await ev('riverview.free()');
    console.log(await ev("(()=>{const r=riverview,g=r.gl.render;r.gl.render=()=>{};let p=null;for(let i=0;i<30*120&&!p;i++){r.tick(1/30);p=r.peds.find(p=>p.zebra&&p.cross&&r.cars.some(c=>c.e===p.e&&c.v<.5&&Math.hypot(c.x-p.x,c.z-p.z)<12))}r.gl.render=g;if(!p)return 'none';r.view(p.x+9,5,p.z+9,p.x,.5,p.z);return 'zebra'})()")); await frames(2); await snap('a2-zebra'); await ev('riverview.free()');
  }
  if (want.includes('supers')) {
    await ev("(()=>{const r=riverview,R=r.RAMPS[0],c=Math.cos(R.ry),q=Math.sin(R.ry);self.show=(a,b)=>[R.x-c*(30+a)+q*b,R.z+q*(30+a)+c*b];r.time(14);self.five=['#c3121c','#f39a12','#aab3bb','#ff6a13','#e9ecef'].map((col,i)=>{const [x,z]=show(0,(i-2)*3.6),V=r.makeRide(i+3,col,x,z,R.ry+.0);r.upright(V,x,z);return V})})()");
    const look = async (n, a, b, y, ta, tb, ty) => { await ev("(()=>{const p=show(" + a + "," + b + "),t=show(" + ta + "," + tb + ");riverview.view(p[0]," + y + ",p[1],t[0]," + ty + ",t[1])})()"); await frames(4); await snap(n); };
    await look('u1-front', -8.5, -7, 2.6, 0, 0, .5); await look('u2-back', 8.5, 6, 2.6, 0, 0, .6);
    for (let i = 0; i < 5; i++) { const b = (i - 2) * 3.6; await ev("five.forEach((V,j)=>V.g.visible=j===" + i + ")"); await look('u3-side' + i, -2.6, b - 4.6, 1.3, 0, b, .55); }
    await ev("five.forEach(V=>riverview.scene.remove(V.g));riverview.free()");
    const take = "const r=riverview,m=r.me;r.time(14);const take=(k,x,z,ry,v)=>{if(m.car){m.car.v.set(0,0,0);r.getOut(true)}m.x=x;m.z=z;m.y=0;r.getIn({V:r.parked.find(p=>!p.gone&&p.k===k&&Math.hypot(p.x-x,p.z-z)>60),from:'parked'});const c=m.car;c.ry=ry;r.upright(c,x,z);c.v.set(Math.cos(ry)*v,0,-Math.sin(ry)*v);return c};const g=r.G.edges.filter(e=>e.c===1&&e.len>120)[3],q=r.G.lane(g,0,25,3.2),ry=Math.atan2(-q[3],q[2]);";
    for (const [n, k, third, n2] of [['u4-seat-cavallo', 3, false, 40], ['u5-seat-merlin', 6, false, 40], ['u6-chase', 7, true, 70]]) { await ev("(()=>{" + take + "r.person(" + third + ");take(" + k + ",q[0],q[1],ry,15);r.keys.KeyW=true;for(let i=0;i<" + n2 + ";i++)r.tick(1/60);r.keys.KeyW=false})()"); await frames(2); await snap(n); }
    await ev("(()=>{const r=riverview,m=r.me;m.car.v.set(0,0,0);r.getOut(true);r.person(true);const p=r.parked.filter(p=>p.k>2&&!p.gone).sort((a,b)=>Math.hypot(a.x-r.X(766),a.z-r.Z(427)-8)-Math.hypot(b.x-r.X(766),b.z-r.Z(427)-8));self.nearest=p.slice(0,5).map(p=>p.k+' '+Math.hypot(p.x-r.X(766),p.z-r.Z(427)-8).toFixed(0)+'m')+' parked '+p.length+' traffic '+r.cars.filter(c=>c.k>2).length;const a=p[0];m.x=a.x-Math.sin(a.ry)*2.4;m.z=a.z-Math.cos(a.ry)*2.4;m.y=0;r.time(20.6)})()"); await frames(40); await snap('u7-street-night'); console.log(await ev('nearest'));
    await ev("(()=>{const r=riverview,c=r.cars.find(c=>c.k>2&&r.at(c.x,c.z)&32);r.time(12);r.view(c.x+Math.cos(c.ry+.6)*9,2.5,c.z-Math.sin(c.ry+.6)*9,c.x,.5,c.z)})()"); await frames(2); await snap('u8-traffic'); await ev('riverview.free()');
  }
  if (want.includes('stunts')) {
    const setup = "const r=riverview,m=r.me,{X,Z}=r;const put=(k,x,z,ry,v)=>{if(m.car){const o=m.car;o.v.set(0,0,0);r.getOut(true);const i=r.left.indexOf(o);if(i>=0){r.left.splice(i,1);r.near(o.x,o.z).filter(b=>b.owner===o).forEach(b=>{b.x=1e6});o.g.visible=false}}Object.assign(m,{x,z,y:0});const p=r.parked.find(p=>!p.gone&&p.k===Math.min(k,1)&&Math.hypot(p.x-x,p.z-z)>60);r.getIn(k===2?{V:r.cars.find(c=>c.k===2),from:'traffic'}:{V:p,from:'parked'});const c=m.car;c.ry=ry;r.upright(c,x,z);c.v.set(Math.cos(ry)*v,0,-Math.sin(ry)*v);m.x=x;m.z=z;return c};const step=n=>{const g=r.gl.render;r.gl.render=()=>{};for(let i=0;i<n;i++)r.tick(1/60);r.gl.render=g;};";
    const scene = async (n, third, hour, body) => { await ev("(()=>{" + setup + "r.person(" + third + ");r.time(" + hour + ");" + body + "})()"); await frames(2); await snap(n); await ev("for(const k in riverview.keys)riverview.keys[k]=false"); };
    const ramp = (i, back) => "const R=r.RAMPS[" + i + "];const c=put(0,R.x-Math.cos(R.ry)*" + back + ",R.z+Math.sin(R.ry)*" + back + ",R.ry,19);r.keys.KeyW=true;";
    await scene('s1-approach', true, 14, ramp(0, 24) + "step(30);");
    await scene('s2-air', true, 14, ramp(0, 24) + "m.yaw=R.ry-Math.PI/2+1.15;m.pitch=-.04;step(1);m.looked=1e9;m.yaw=R.ry-Math.PI/2+1.15;m.pitch=-.02;m.zoom=6;step(128);");
    await scene('s3-seat', false, 14, "m.zoom=3.6;m.looked=-9;" + ramp(0, 24) + "step(70);");
    await scene('s4-crash', true, 13, "const t=r.cars.filter(c=>c.k===0&&!c.turn&&c.e.len>60&&r.dry(c.x,c.z)&&Math.hypot(c.x-X(600),c.z-Z(430))<500).sort((a,b)=>b.e.len-a.e.len)[0];Object.assign(m,{x:t.x,z:t.z});const c=put(0,t.x+Math.cos(t.ry)*16,t.z-Math.sin(t.ry)*16,t.ry+Math.PI,27);t.v=9;r.keys.KeyW=true;m.looked=1e9;m.yaw=c.ry-Math.PI/2+.9;m.pitch=-.25;step(26);");
    await scene('s5-after', true, 13, "const c=m.car;m.looked=1e9;m.yaw=c.ry+Math.PI/2-.6;m.pitch=-.3;m.zoom=3;step(50);");
    await scene('s6-bus', true, 12, "m.zoom=4.5;m.looked=-9;const g=r.G.edges.filter(e=>e.c===2&&e.len>90&&Math.abs(e.p[0][0])<500)[3],q=r.G.lane(g,0,15,3.4);const c=put(2,q[0],q[1],Math.atan2(-q[3],q[2]),17);r.keys.KeyW=true;step(110);");
    await scene('s7-lamp', true, 20.6, "m.zoom=4;const g=r.G.edges.filter(e=>e.c===1&&e.len>90&&Math.abs(e.p[0][0])<500)[2],q=r.G.lane(g,0,g.trim[0]+7-14,g.hw+.6);const c=put(0,q[0],q[1],Math.atan2(-q[3],q[2]),20);r.keys.KeyW=true;let i=0;const n=r.flying.length;while(r.flying.length===n&&i++<150)step(1);step(22);");
    await scene('s8-river', true, 15, "m.zoom=3.6;const R=r.RAMPS.find(q=>q.wet);const c=put(0,R.x-Math.cos(R.ry)*24,R.z+Math.sin(R.ry)*24,R.ry,20);r.keys.KeyW=true;let i=0;while(m.car&&m.car.y>-.9&&i++<400)step(1);");
    await ev("(()=>{const r=riverview;let i=0;r.keys.KeyW=true;while(r.me.car&&i++<300)r.tick(1/60);r.keys.KeyW=false})()"); await frames(5); await snap('s9-ashore');
    await ev("(()=>{" + setup + "r.time(13);const R=r.RAMPS[0];r.view(R.x-Math.cos(R.ry+.9)*38,22,R.z+Math.sin(R.ry+.9)*38,R.x+Math.cos(R.ry)*20,0,R.z-Math.sin(R.ry)*20)})()"); await frames(16); await snap('s10-field'); await ev('riverview.free()');
    await ev("document.getElementById('bmap').click()"); await frames(3); await snap('s11-map'); await ev("document.getElementById('mapx').click()");
  }
  console.log(errs ? errs + ' ERRORS' : 'no errors');
} catch (e) { console.log('FAILED', e.message); } finally { try { if (ws) await Promise.race([cmd('Browser.close'), sleep(3000)]); } catch { } edge.kill(); srv.close(); for (let i = 0; i < 20; i++) { await sleep(250); try { fs.rmSync(prof, { recursive: true, force: true }); break; } catch { } } } // the browser's leftovers pile up otherwise
process.exit(0);
