// rebuilds city.js and index.html from the pre-physics backups plus the new sections
import fs from 'node:fs'; const D = 'C:/Users/NathL/riverview-city/', rd = f => fs.readFileSync('parts/' + f, 'utf8');
let s = fs.readFileSync('city-before-physics.js', 'utf8');
const a = s.indexOf('// ---------- driving: any parked car'), b = s.indexOf('// ---------- sound', a); if (a < 0 || b < 0) throw 1; s = s.slice(0, a) + rd('drive2.js') + s.slice(b);
const r = (x, y) => { const n = s.split(x).length - 1; if (n !== 1) throw Error(n + ' matches: ' + x); s = s.replace(x, () => y); };
r('const outer = [], lands', rd('ramps.js') + 'const outer = [], lands');
// furniture that can be knocked over
r("const lamp = (x, z, nx, nz) => { lamps.push({ x: x + nx * 1.7, z: z + nz * 1.7, m: mat4(x, 0, z, ryOf(nx, nz)) }); solid(x, z, .3, .3, 6); };", "const prop = (list, e, b) => { list.push(e); b.prop = e; };\nconst lamp = (x, z, nx, nz) => prop(lamps, { x: x + nx * 1.7, z: z + nz * 1.7, m: mat4(x, 0, z, ryOf(nx, nz)) }, solid(x, z, .3, .3, 6));");
r("benches.push({ m: mat4(x, 0, z, ry) }); solid(x, z, 1.9, .7, .62, -1, ry);", "prop(benches, { m: mat4(x, 0, z, ry) }, solid(x, z, 1.9, .7, .62, -1, ry));");
r("phones.push({ m: mat4(q[0], 0, q[1], ry) }); solid(q[0], q[1], 1, 1, 2.6, -1, ry);", "prop(phones, { m: mat4(q[0], 0, q[1], ry) }, solid(q[0], q[1], 1, 1, 2.6, -1, ry));");
r("posts.push({ m: mat4(q[0], 0, q[1], ry) }); solid(q[0], q[1], .5, .5, 1.6);", "prop(posts, { m: mat4(q[0], 0, q[1], ry) }, solid(q[0], q[1], .5, .5, 1.6));");
r("bins.push({ m: mat4(q[0], 0, q[1]), c: '#23282c' }); solid(q[0], q[1], .6, .6, 1.2);", "prop(bins, { m: mat4(q[0], 0, q[1]), c: '#23282c' }, solid(q[0], q[1], .6, .6, 1.2));");
r('let glowM; {', 'let glowM, glowG; {'); r('const o = new T.Points(g, glowM);', 'glowG = g; const o = new T.Points(g, glowM);');
r('p.k = i % 9 ? 0 : 1;', 'p.k = i % 9 || (RAMPS.show && i >= parked.length - 7) ? 0 : 1; p.b.owner = p;');
r('of me.car ? [me.car, ...left] : left) if', 'of me.car ? [me.car, ...left, ...loose] : [...left, ...loose]) if');
r('if (me.car) dodge(p, dt);', 'if (me.car || loose.length) dodge(p, dt);');
{ const i = s.indexOf('const pushOut = ('), j = s.indexOf('\n', i), fn = s.slice(i, j + 1); s = s.slice(0, i) + s.slice(j + 1); const e = s.indexOf('\n', s.indexOf('const near = (')) + 1; s = s.slice(0, e) + fn + s.slice(e); } // needed while the city is being built
// on foot: ramps, and vehicles on the loose
r('pushOut(b, me.x, me.z, .15)) g = b.y1;', 'pushOut(b, me.x, me.z, .15)) g = b.y1; g = Math.max(g, rampUp(me.x, me.z, me.y) || -20);');
r('  if (me.y < 1.2) { for (const c of cars)', '  for (const V of loose) if (Math.abs(V.y - me.y) < 1.5) { const p = pushOut(boxOf(V), nx, nz, .36); if (p) [nx, nz] = p; }\n  if (me.y < 1.2) { for (const c of cars)');
r('if (me.car) drive(dt); else walk(dt);', 'if (me.car) drive(dt); else walk(dt); wrecks(dt);');
r('const thud =', `const burst = (v, type, f0, f1, len, rate = 1) => { if (!ac) return; const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(), t = ac.currentTime; s.buffer = hush; s.playbackRate.value = rate; f.type = type; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + len); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.001, t + len); s.connect(f).connect(g).connect(out); s.start(t, 1 + Math.random()); s.stop(t + len + .02); };
const smash = v => burst(v * 14, 'highpass', 2200, 1600, .7, 2.5), plop = v => burst(v * 6, 'lowpass', 2600, 240, 1.3);
const thud =`);
r('  rails.forEach(r => { line(r, 9,', "  for (const r of RAMPS) { const p = (u, v) => loc(r.x, r.z, r.ry, u, v), q = r.l + 11; fill([p(-7, -11), p(q, 0), p(-7, 11)], '#f2c11d'); line([p(-7, -11), p(q, 0), p(-7, 11), p(-7, -11)], 2, '#1b1b1d'); }\n  rails.forEach(r => { line(r, 9,");
r('for (const r of RAMPS) { const p = (u, v)', 'for (const r of RAMPS) if (r !== RAMPS[1]) { const p = (u, v)');
r('self.riverview = { parked, left,', 'self.riverview = { RAMPS, rampUp, loose, flying, makeRide, upright, floorAt, letGo, parked, left,');
fs.writeFileSync(D + 'city.js', s);
let h = fs.readFileSync('index-before-physics.html', 'utf8'); const t = (x, y) => { if (h.split(x).length !== 2) throw Error(x); h = h.replace(x, () => y); };
t('<b id="mph">0</b> mph</div>', '<b id="mph">0</b> mph<span><i id="hp"></i></span></div>'); t('#dot{position', '#speed span{display:block;height:4px;margin-top:6px;border-radius:2px;background:#4a4d53;overflow:hidden}#speed i{display:block;height:100%;width:100%;background:#f3f1ea}\n#dot{position');
t('you can steal and drive,', 'you can steal and drive, high-speed crashes, stunt ramps and jumps,');
fs.writeFileSync(D + 'index.html', h);
