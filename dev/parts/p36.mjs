// Builds the game: p35 (everything up to wave two), then other players (mates.js) and the patches that let the world respond to any player.
// Run from riverview-city: node dev/parts/p36.mjs
import fs from 'node:fs';
await import('./p35.mjs');
let s = fs.readFileSync('city.js', 'utf8');
const fix = (a, b, n = 1) => { const k = s.split(a).length - 1; if (k !== n) throw Error(`p36: expected ${n}, found ${k}: ${a.slice(0, 90)}`); s = s.split(a).join(b); };
fix('// ---------- sound', fs.readFileSync('dev/parts/mates.js', 'utf8') + '\n' + fs.readFileSync('dev/parts/net.js', 'utf8') + '\n' + fs.readFileSync('dev/parts/far.js', 'utf8') + '\n' + fs.readFileSync('dev/parts/spar.js', 'utf8') + '\n' + fs.readFileSync('dev/parts/seats.js', 'utf8') + '\n' + fs.readFileSync('dev/parts/dents.js', 'utf8') + '\n' + fs.readFileSync('dev/parts/roll.js', 'utf8') + '\n' + fs.readFileSync('dev/parts/pad.js', 'utf8') + '\n// ---------- sound');
// the world stays alive, and gets recycled, around every player, not just you
fix('const focus = { x: X(690), z: Z(430) }, farOff = (x, z) => Math.hypot(x - focus.x, z - focus.z),', 'const mates = [], toward = { at: null }, focus = { x: X(690), z: Z(430) }, farOff = (x, z) => { if (toward.at) return Math.hypot(x - toward.at.x, z - toward.at.z); let d = Math.hypot(x - focus.x, z - focus.z); for (const m of mates) d = Math.min(d, Math.hypot(x - m.x, z - m.z)); return d; },');
fix('const blocks = [], unseen = (x, z) => { ', 'const blocks = [], unseen = (x, z) => { for (const m of mates) if (Math.hypot(m.x - x, m.z - z) < 60) return false; '); // nothing vanishes under another player's nose
fix('Math.hypot(V.x - me.x, V.z - me.z) > 160 || (V.down > 60 && Math.hypot(V.x - me.x, V.z - me.z) > 50', 'farOff(V.x, V.z) > 160 || (V.down > 60 && farOff(V.x, V.z) > 50');
// every vehicle someone is driving, not just yours
fix('me.car ? [me.car, ...loose] : loose', '(me.car || mates.length ? [...drv(), ...loose] : loose)', 6);
fix('me.car ? [...left, ...loose, me.car] : [...left, ...loose]', '[...left, ...loose, ...drv()]');
fix('me.car ? [me.car, ...left, ...loose] : [...left, ...loose]', '[...drv(), ...left, ...loose]');
fix('me.car && me.car !== V ? [...loose, me.car] : [...loose]', '[...loose, ...drv().filter(o => o !== V)]');
fix('[...(me.car ? [me.car] : []), ...loose, ...cars]', '[...drv(), ...loose, ...cars]', 2);
fix('[...left, ...loose, me.car]', '[...left, ...loose, ...drv()]');
fix('if (me.car || loose.length) dodge(p, dt);', 'if (me.car || mates.length || loose.length) dodge(p, dt);');
fix('for (const V of loose) { const sp = Math.hypot(V.v.x, V.v.z); if (sp < 4 || Math.abs(V.y - me.y) > 1.5', 'for (const V of [...loose, ...drv()]) { const sp = Math.hypot(V.v.x, V.v.z); if (sp < 4 || Math.abs(V.y - me.y) > 1.5'); // another player's car can knock you flying
fix('for (const V of loose) if (Math.abs(V.y - me.y) < 1.5) { const p = pushOut(boxOf(V), nx, nz, .36);', 'for (const V of [...loose, ...drv()]) if (V !== me.car && Math.abs(V.y - me.y) < 1.5) { const p = pushOut(boxOf(V), nx, nz, .36);');
// all 96 traffic cars always make the list, in the same order: players' games refer to them by number, so a missing one shifted every car after it
fix('if (drop(c, 0)) { c.i =', 'let ok = false; for (let t = 0; t < 6 && !ok; t++) ok = drop(c, 0); if (!ok) squeeze(c); { c.i =');
fix('for (let i = 0; i < 96; i++) { const k = i < 7', 'const squeeze = c => { // no luck at random: take the nearest free stretch of street\n  let best = null, far = 1e9; for (const e of streets) { if (c.k === 2 && e.c !== 1) continue; for (const d of [0, 1]) for (let s = e.trim[d] + c.len / 2; s <= lineAt(e, d) - c.len / 2; s += 4) { if (cars.some(o => o !== c && o.e === e && o.d === d && Math.abs(o.s - s) < (o.len + c.len) / 2 + 3)) continue; const q = G.lane(e, d, s, 0), r = farOff(q[0], q[1]); if (r < far) { far = r; best = { e, d, s }; } } }\n  Object.assign(c, best, { v: 4, turn: null, idle: 0, ...CALM }); choose(c);\n};\nfor (let i = 0; i < 96; i++) { const k = i < 7');
// people and traffic make room for every player on foot
fix('if (me.on && !me.car && me.y < 2) { const dx = me.x - p.x, dz = me.z - p.z,', 'for (const o of feet()) if (o.y < 2) { const dx = o.x - p.x, dz = o.z - p.z,');
fix('if (me.on && !me.car && !me.fly && me.y < 1.5 && at(me.x, me.z) & DRIVE) put({ x: me.x, z: me.z, w: .3, d: .3, c: 1, s: 0 }, { person: true });', 'for (const o of feet()) if (!o.fly && o.y < 1.5 && at(o.x, o.z) & DRIVE) put({ x: o.x, z: o.z, w: .3, d: .3, c: 1, s: 0 }, { person: true });');
// other players move after the traffic and before the people, like you
fix('if (!still) movePeds(dt);', 'netTick(dt); if (!still) { moveMates(dt); movePeds(dt); }');
// on a guest, people and traffic are drawn where the host says, not run here
fix('function movePeds(dt) {\n', 'function movePeds(dt) {\n  if (net.guest) return guestPeds(dt);\n');
fix('function moveCars(dt, t) {\n  findBlocks();', 'function moveCars(dt, t) {\n  if (net.guest) { guestCars(); return drawCars(); }\n  findBlocks();');
fix('  cars.forEach((c, i) => { const f = Math.cos(c.ry) * c.len / 2', '  drawCars();\n}\nfunction drawCars() {\n  cars.forEach((c, i) => { const f = Math.cos(c.ry) * c.len / 2');
fix('if (into > 2.6) return knock(c, V);', 'if (net.guest) { if (V === me.car) net.bump(c, into); return null; } if (into > 2.6) return knock(c, V);'); // a guest's car bounces off traffic; the host decides what happens to it
fix('V.gone = true; unsolid(V.b); vanish(V); car = makeRide(V.k, V.c, V.x, V.z, V.ry);', 'V.gone = true; unsolid(V.b); vanish(V); net.took(V); car = makeRide(V.k, V.c, V.x, V.z, V.ry);');
fix('eject(V, e, d, s, { mine: true, jack: true }); relocate(V);', 'net.jack(V); eject(V, e, d, s, { mine: true, jack: true }); relocate(V);');
fix("if (e.code === 'KeyB') { ed.open(); return; }", "if (e.code === 'KeyB') { if (!net.guest) ed.open(); return; }");
fix('self.riverview = { sound,', 'self.riverview = { mates, MATE, join, leave, hopIn, hopOut, buddy, drv, feet, BOT, SHARE, relocate, DRIVE, net, NETW, netV, hostGame, stopHosting, joinGame, leaveGame, snapFor, stateOf, sound,');
fix("if (e.code === 'KeyM') map(true);", "if (e.code === 'KeyM') map(true); if (e.code === 'KeyP' && me.on && !e.repeat && !net.role) { const b = mates.find(m => m.bot); if (b) { leave(b); say('Your stand-in player heads off'); } else { buddy(); say('A stand-in player joins you'); } }"); // P: a stand-in second player, for trying out multiplayer
// fighting together (step 3, spar.js)
fix('p.aid = p.mem = null; p.low = 0;', 'p.aid = p.mem = p.mems = p.vs = null; p.low = 0;'); fix('low: 0, mem: null }); if (o) driverOut', 'low: 0, mem: null, mems: null, vs: null }); if (o) driverOut');
fix("mine: !!by && (by === me.car || by === wheel.V && T0 - wheel.at < 15) }", 'who: driverOf(by), mine: !!driverOf(by) }');
fix('const heroSkin = P => {\n', 'const heroSkin = (P, B = HB) => { const { root: hero, heroIn, torso, headG, legs, arms } = B;\n');
fix('const heroRest = () => { for', 'const heroRest = (B = HB, face = me.face) => { const { root: hero, heroIn, torso, headG, legs, arms } = B; for'); fix('hero.rotation.set(0, me.face, 0); heroIn.position.y = -.95; };', 'hero.rotation.set(0, face, 0); heroIn.position.y = -.95; };');
fix('const heroJoints = () => {', 'const heroJoints = (B = HB) => { const { root: hero, heroIn, torso, headG, legs, arms } = B;');
fix('const struckBy = () => {', 'const itsMe = () => me, struckBy = (me = itsMe()) => {');
fix('p.g.pel -= p.low * .36; const Gp = p.g;\n    pedBase(p);', 'p.g.pel -= p.low * .36; drawPed(p, i, on);\n  }); for (const k in pm) pm[k].instanceMatrix.needsUpdate = true;\n}\nfunction drawPed(p, i, on) {\n    pedBase(p);');
fix('    if (on > .02) pedGuard(p, i);\n  }); for (const k in pm) pm[k].instanceMatrix.needsUpdate = true;\n}', '    if (on > .02) pedGuard(p, i);\n}');
fix('if (me.on && !me.car && me.y < 2) { const a = p.x - me.x, b = p.z - me.z, r = Math.hypot(a, b); if (r < .5 && r > 1e-4) { p.x = me.x + a / r * .5; p.z = me.z + b / r * .5; } }', 'for (const o of feet()) if (o.y < 2) { const a = p.x - o.x, b = p.z - o.z, r = Math.hypot(a, b); if (r < .5 && r > 1e-4) { p.x = o.x + a / r * .5; p.z = o.z + b / r * .5; } }');
fix('  if (me.y < 1.2) { for (const c of cars) { if ((nx - c.x)', '  if (!me.fly) for (const o of mates) if (!o.car && !o.rag && Math.abs(o.y - me.y) < 1.5) { const dx = nx - o.x, dz = nz - o.z, r = Math.hypot(dx, dz); if (r < .5 && r > 1e-4) { nx = o.x + dx / r * .5; nz = o.z + dz / r * .5; } } // players can\'t stand inside each other\n  if (me.y < 1.2) { for (const c of cars) { if ((nx - c.x)');
fix('self.riverview = { mates,', 'self.riverview = { FAR, farP, codeOf, wear, JK, rival, onMe, memOf, punchMe, punchMate, takePunch, wallop, fromGuest, fromHost, spar: SPAR, mates,');
// passengers (seats.js)
fix('else if (me.car) drive(dt); else walk(dt);', 'else if (me.car) { if (!me.pas) drive(dt); } else walk(dt);');
fix('{ moveMates(dt); movePeds(dt); }', '{ moveMates(dt); if (me.pas) ridden(dt); movePeds(dt); } cabin();');
fix('  me.shake = (me.shake || 0) * Math.exp(-dt * 6); const idle = T0 - (me.looked ?? -9) > 1.1,', '  carCam(V, v, r0, dt, K.eye);\n}\nfunction carCam(V, v, r0, dt, eye) { // the view from a seat, or from behind the car\n  const K = SPEC[V.k], e = k => 1 - Math.exp(-dt * k); me.shake = (me.shake || 0) * Math.exp(-dt * 6); const idle = T0 - (me.looked ?? -9) > (me.pas ? 5 : 1.1),');
fix('const [ex, ey, ez] = K.eye; cam.position.set(ex, ey - K.cg, ez)', 'const [ex, ey, ez] = eye; cam.position.set(ex, ey - K.cg, ez)');
fix("if (me.car) { wheel.V = me.car; wheel.at = T0; }", "if (me.car && !me.pas) { wheel.V = me.car; wheel.at = T0; }");
fix('!V ? null : V === me.car || V === wheel.V', '!V ? null : V === me.car && !me.pas || V === wheel.V');
fix("for (const c of cars) if (c.v < 4) look(c, 'traffic'); return hitV;", "for (const c of cars) if (c.v < 4) look(c, 'traffic'); lifts(look); if (hitV?.from === 'seat') { hitV.o = mates.find(m => carOf(m) === hitV.V); hitV.i = freeSeat(hitV.V); } return hitV;");
fix("s: (r.from === 'left' ? 'Drive this ' : 'Steal this ') + SPEC[r.V.k].n,", "s: r.from === 'seat' ? 'Get in with ' + r.o.name : (r.from === 'left' ? 'Drive this ' : 'Steal this ') + SPEC[r.V.k].n,");
fix('const getIn = ({ V, from }) => {\n', 'const getIn = ({ V, from, o, i }) => {\n  if (from === \'seat\') { sitDown(V, o, i); driveUI(); return; }\n');
fix('const DOOR = k => {', 'const DOOR = (k, back) => {'); fix('  if (k === 0) return { f: .92,', '  if (k === 0 && back) return { f: -.42, b: -1.36, y0: .36, belt: .95, top: 1.37, gf: -.45, up: false };\n  if (k === 0) return { f: .92,');
fix('if (V.door && V.door.s === s) return V.door; const D = DOOR(V.k);', 'if (V.door && V.door.s === s && V.door.back === !!V.back) return V.door; const D = DOOR(V.k, V.back);'); fix('return V.door = { p, gap, s, up:', 'return V.door = { p, gap, s, back: !!V.back, up:');
fix('const seatOf = V => { const [ex, ey, ez] = SPEC[V.k].eye;', 'const seatOf = (V, i = 0) => { const [ex, ey, ez] = SEATS[V.k][i];');
fix('const standAt = (V, s) => V.k === 2 ? [3.7, s * (SPEC[2].w / 2 + .5)] : [seatOf(V)[0] + .05,', 'const standAt = (V, s, i) => V.k === 2 ? [3.7, s * (SPEC[2].w / 2 + .5)] : [(V.k === 1 && i > 1 ? seatOf(V)[0] : seatOf(V, i)[0]) + .05,');
fix("const V = me.car; if (!V) return;\n  const hw = SPEC[V.k].w / 2, st = seatOf(V), [la, lc] = toL(V, x0, z0), s = V.k === 2 ? -1 : Math", "const V = me.car; if (!V) return; const i = me.pas?.i || 0; if (!i) V.back = false;\n  const hw = SPEC[V.k].w / 2, st = seatOf(V, i), [la, lc] = toL(V, x0, z0), s = V.k === 2 ? -1 : i ? seatSide(V, i) : Math");
fix('Q = standAt(V, s), ends', 'Q = standAt(V, s, i), ends'); fix("act: { kind: 'in', V, s, t: 0,", "act: { kind: 'in', i, V, s, t: 0,");
fix("let pick = null; for (const s of V.k === 2 ? [-1, 1] : [1, -1]) { const Q = standAt(V, s),", "const pas = me.pas, i = pas?.i || 0; V.back = i > 1 && V.k === 0; let pick = null; for (const s of V.k === 2 ? [-1, 1] : i ? [seatSide(V, i)] : [1, -1]) { const Q = standAt(V, s, i),");
fix("const { s, Q } = pick, hw = SPEC[V.k].w / 2, st = seatOf(V); let Q2 = [V.k === 2 ? 3.2 : st[0] - .5,", "const { s, Q } = pick, hw = SPEC[V.k].w / 2, st = seatOf(V, i); let Q2 = [V.k === 2 ? 3.2 : Q[0] - .55,");
fix("me.car = null; settle(V); V.v.set(0, 0, 0); V.w.set(0, 0, 0); V.f = 0; V.dash", "me.car = me.pas = null; if (!pas) { settle(V); V.v.set(0, 0, 0); V.w.set(0, 0, 0); V.f = 0; } V.dash");
fix("act: { kind: 'out', V, s, t: 0,", "act: { kind: 'out', pas: !!pas, i, V, s, t: 0,");
fix("if (A.kind === 'out') park(A.V);", "if (A.kind === 'out' && !A.pas) park(A.V);"); fix("me.act = null; park(V); if (P)", "me.act = null; if (!A.pas) park(V); if (P)");
fix("const A = me.act, V = A.V, s = A.s, st = seatOf(V), seat", "const A = me.act, V = A.V, s = A.s, st = seatOf(V, A.i), seat");
fix("[-l, 0], [l, 0], [0, w + 1], [0, -w - 1]]) { const [x, z] = loc(V.x, V.z, V.ry, a, c),", "[-l, 0], [l, 0], [0, w + 1], [0, -w - 1]]) { const [x, z] = loc(V.x, V.z, V.ry, a, me.pas ? c * seatSide(V, me.pas.i) : c),");
fix("me.car = null; if (moving || V.wheels < 3) letGo(V); else park(V); V.dash", "const pas = me.pas; me.car = me.pas = null; if (!pas) { if (moving || V.wheels < 3) letGo(V); else park(V); } V.dash");
fix("$('jump').textContent = on ? 'Brake' : 'Jump';", "$('jump').textContent = on ? 'Brake' : 'Jump'; $('jump').hidden = on && !!me.pas;");
fix('...mates.filter(m => m.car).map(m => m.car)]', '...mates.filter(m => m.car && !m.pas && m.car !== me.car).map(m => m.car)]');
fix('self.riverview = { FAR,', 'self.riverview = { SEATS, carOf, freeSeat, sitIn, idOf, canUse: use, scrap, unsolid, FAR,');
fix('if (V.shape) V.body.geometry.dispose(); };', 'if (V.shape) V.body.geometry.dispose(); V.cabin?.geometry.dispose(); };');
// controllers, and carrying on while minimised (pad.js)
fix("last = now; if (document.hidden) return; tick(clamp(raw, 0, .05));", "last = now; if (document.hidden) return; drawnAt = performance.now(); tick(clamp(raw, 0, .05));");
fix("function tick(dt) {\n", "function tick(dt) {\n  if (!blind) padTick(dt);\n");
fix("(isTouch ? u.s : 'E  ' + u.s)", "(isTouch ? u.s : (pad.on ? padName(3) : 'E') + '  ' + u.s)");
fix("'Flying: look up and push forward' : 'Flying: Space up, C down'", "'Flying: look up and push forward' : pad.on ? 'Flying: ' + padName(0) + ' up, ' + padName(1) + ' down' : 'Flying: Space up, C down'");
// the towns' new names (the map's own list is in map.js; editor.js still saves these buildings under their old name)
fix("'Old Town Books'", "'Branschurch Books'"); fix("old: 'Old Town building'", "old: 'Branschurch building'"); fix('the big one at Meadowbrook', 'the big one at Buxgreen');
// wheels that turn (wheels.js marks them on the models, roll.js turns them)
{ const i = s.indexOf('const wheels = (b, xs, z, r) => {'), j = s.indexOf('\n', i); if (i < 0) throw Error('p36: wheels'); s = s.slice(0, i) + fs.readFileSync('dev/parts/wheels.js', 'utf8').trimEnd() + s.slice(j); }
fix("if (this.shared) this.g = g; return g;", "if (this.wh) wheelMarks(this, g); if (this.shared) this.g = g; return g;");
fix("disc(r, o, .27, CARBON, 18); disc(r * .76, o + .004, .05, '#2b2d32', 16);", "const smear = '#' + C(rim).clone().lerp(C('#2b2d32').clone(), .55).getHexString(); let at = b.p.length; disc(r, o, .27, CARBON, 18); wheelPart(b, at, x, r); at = b.p.length; disc(r * .76, o + .004, .05, '#2b2d32', 16);");
fix("mat4(x, r, s * (o + .006)), rim); disc(.06", "mat4(x, r, s * (o + .006)), rim); wheelPart(b, at, x, r, smear); disc(.06");
fix("rim: '#2f3238', // Merlin LM", "rim: '#7d828b', // Merlin LM"); // lighter, or you can't see them turn
fix("}; return m; }, glossM = gloss();", "}; return m; }, glossM = roll(gloss());");
fix("const paintOf = (k, o) => k > 2 ? gloss(o) : lam(o),", "const paintOf = (k, o) => roll(k > 2 ? gloss(o) : lam(o)),");
fix("k > 2 ? glossM : lam()", "k > 2 ? glossM : roll(lam())", 2);
fix("gl.render(scene, cam); if (ed.on) ed.draw(); frames++;", "if (!blind) { rollWheels(dt, still); gl.render(scene, cam); } if (ed.on) ed.draw(); frames++;");
fix('V.stun = Math.max(0, V.stun - dt); let wheels = 0;', 'V.stun = Math.max(0, V.stun - dt); V.hand = !!drive?.hand; let wheels = 0;');
// damage everyone can see (dents.js replaces the old crumple)
{ const i = s.indexOf('const crumple = (V, pt, n, amt) => {\n'), j = s.indexOf('\n};\n', i); if (i < 0 || j < 0 || j - i > 4000) throw Error('p36: crumple'); s = s.slice(0, i) + s.slice(j + 4); }
fix("const mine = V === me.car, d = Math.hypot(V.x - me.x, V.z - me.z); V.stun = Math.max(V.stun, Math.min(.9, dv * .07)); V.hp =", "V.stun = Math.max(V.stun, Math.min(.9, dv * .07)); if (ownsDents(V)) { V.hp =");
fix("crumple(V, pt, n, clamp((dv - 2) * .028, .02, .42));\n", "crumple(V, pt, n, clamp((dv - 2) * .028, .02, .42)); } bang(V, dv, pt); if (V === me.car && V.hp === 0 && !V.dead) { V.dead = true; say('She\\'s had it, find another motor'); }\n};\nconst bang = (V, dv, pt) => { // the noise, sparks and glass\n  const mine = V === me.car, d = Math.hypot(V.x - me.x, V.z - me.z);\n");
fix(" if (V.hp === 0 && !V.dead) { V.dead = true; say('She\\'s had it, find another motor'); } }\n", " }\n");
fix("const strike = (V, B, pt, n) => { const j = contact(V, B, pt, n, .16, .3); if (j) {", "const strike = (V, B, pt, n) => { const r = ramming(V, B), j = contact(V, B, pt, n, .16, .3); if (j) { if (r) rammed(r, j / SPEC[r.O.k].m, pt, r.O === V ? n : n.clone().negate());");
fix("o.gone = true; vanish(o); if (Math.random() < .4) alarm", "net.woke(o); o.gone = true; vanish(o); if (Math.random() < .4) alarm");
fix("const V = makeRide(o.k, o.c, o.x, o.z, o.ry); V.lights", "const V = makeRide(o.k, o.c, o.x, o.z, o.ry); V.uid = 'k' + parked.indexOf(o); V.lights");
fix("car = makeRide(V.k, V.c, V.x, V.z, V.ry);", "car = makeRide(V.k, V.c, V.x, V.z, V.ry); car.uid = 'k' + parked.indexOf(V);");
fix("car.wreck = false; me.car = car;", "car.wreck = car.twin = false; car._vb = null; me.car = car;");
fix('self.riverview = { SEATS,', 'self.riverview = { SEATS, PAD, pad, stick, padTick, ROLL, rollWheels, spinI, carI, dentBook, uidOf, struck, wake,');
// master volume: a slider by the Sound button, and the - and + keys
fix('let ac, out, hush, quiet = false;', "let ac, out, hush, quiet = false, vol = (() => { try { const v = parseFloat(localStorage.getItem('rv-vol')); return v >= 0 && v <= 1 ? v : 1; } catch (_) { return 1; } })(), volWas = vol || .5; // 0 to 1, remembered for next time\nconst loud = () => quiet ? 0 : .5 * vol * vol; // squared, so each step sounds like an even change");
fix('out.gain.value = quiet ? 0 : .5; out.connect', 'out.gain.value = loud(); out.connect');
fix("const mute = () => { quiet = !quiet; if (out) out.gain.value = quiet ? 0 : .5; $('bsnd').textContent = quiet ? 'Sound off' : 'Sound on'; $('bsnd').setAttribute('aria-pressed', !quiet); };",
  "const volUI = () => { if (out) out.gain.setTargetAtTime(loud(), ac.currentTime, .02); $('bsnd').textContent = quiet || !vol ? 'Sound off' : 'Sound on'; $('bsnd').setAttribute('aria-pressed', !(quiet || !vol)); $('vol').value = quiet ? 0 : Math.round(vol * 100); $('vol').setAttribute('aria-valuetext', quiet || !vol ? 'Off' : Math.round(vol * 100) + '%'); };\nconst volume = v => { vol = clamp(Math.round(v * 100) / 100, 0, 1); if (vol) volWas = vol; quiet = false; try { localStorage.setItem('rv-vol', vol); } catch (_) { } volUI(); };\nconst louder = d => { if (!quiet) volume(vol + d); else if (d > 0) volume(vol || volWas); say(vol && !quiet ? 'Volume ' + Math.round(vol * 100) + '%' : 'Sound off'); };\nconst mute = () => { if (quiet || !vol) volume(vol || volWas); else { quiet = true; volUI(); } };\nvolUI(); $('vol').oninput = e => volume(e.target.value / 100); $('vol').onchange = e => e.target.blur();");
fix("if (e.code === 'BracketLeft') hour", "if (!e.ctrlKey && !e.metaKey) { if (e.code === 'Minus' || e.code === 'NumpadSubtract') louder(-.1); if (e.code === 'Equal' || e.code === 'NumpadAdd') louder(.1); } if (e.code === 'BracketLeft') hour");
fix('self.riverview = { SEATS,', 'self.riverview = { volume, mute, level: () => ({ vol, quiet, gain: loud(), now: out?.gain.value, running: ac?.state }), SEATS,');
// Mitchell Park Raceway (race.js)
{ const part = Object.fromEntries(fs.readFileSync('dev/parts/race.js', 'utf8').split(/^\/\/@ /m).slice(1).map(p => [p.slice(0, p.indexOf('\n')).trim(), p.slice(p.indexOf('\n') + 1)]));
  fix('// ---------- ground: flat layers', part.PLAN + '\n// ---------- ground: flat layers'); fix('  add(wall.build(), propMat, false).renderOrder = -40;', '  raceGround({ green, sand, side, kerb, rd, mk });\n  add(wall.build(), propMat, false).renderOrder = -40;');
  fix('// building material: windows', part.BUILDINGS + '\n// building material: windows'); fix('const outer = tracked([])', part.SITE + 'const outer = tracked([])'); fix('KIND.forEach((K, k) => k !== 2 && chunk(K.g,', part.CARS + 'KIND.forEach((K, k) => k !== 2 && chunk(K.g,'); fix('  for (const b of bl) { const e = b.m.elements; if (b.s[2] > 1', part.MAP + '  for (const b of bl) { const e = b.m.elements; if (b.s[2] > 1'); }
fix('try { return f(making); } finally { making = was; } };', 'const ob = making; try { return f(making); } finally { making = was; if (cleared(name, x, z)) scrub(ob); } };');
fix('return i < 0 || j < 0 || i >= GW || j >= GH ? 0 : grid[j * GW + i]; };', 'return i < 0 || j < 0 || i >= GW || j >= GH ? (j < 0 && x > RB.x0 && x < RB.x1 && z > RB.z0 ? LAND : 0) : grid[j * GW + i]; };');
fix('if (q) { fell(q.cut); build(q.x, q.z, q.ry, 4.6, l, h); } }', 'if (x === 130 && y === 70) seed = 592924634; /* the raceway stands here now; the ramps after it stay where they were */ else if (q) { fell(q.cut); build(q.x, q.z, q.ry, 4.6, l, h); } }');
fix('rampUp.slope = 1.5 * r.h / r.l * Math.sqrt(u / r.l); } } return h;', 'rampUp.slope = 1.5 * r.h / r.l * Math.sqrt(u / r.l); } } return deckUp(x, z, y, h);'); fix('const riding = (V, r) => { ', 'const riding = (V, r) => { if (r.deck) { const d = deckAt(V.x, V.z); return !!d && V.y > d.h - .7; } ');
fix('const ex = clamp(me.x, B0.x0 + 2, B0.x1 - 2), ez = clamp(me.z, B0.z0 + 2, B0.z1 - 2);', 'const [ex, ez] = edge(me.x, me.z, 2);'); fix('const ex = clamp(V.p.x, B0.x0 + 3, B0.x1 - 3), ez = clamp(V.p.z, B0.z0 + 3, B0.z1 - 3);', 'const [ex, ez] = edge(V.p.x, V.p.z, 3);'); fix('m.x = clamp(m.x, B0.x0 + 2, B0.x1 - 2); m.z = clamp(m.z, B0.z0 + 2, B0.z1 - 2);', '[m.x, m.z] = edge(m.x, m.z, 2);');
fix('mapC.height = M.H * MS;', 'mapC.height = (M.H + NORTH) * MS;'); fix('const MS = 1.5, mapC', 'const NORTH = 28, MS = 1.5, mapC'); fix('mz = z => z / K + M.CY;', 'mz = z => z / K + M.CY + NORTH;'); fix('g.translate(-X(0), -Z(0)); g.lineJoin', 'g.translate(-X(0), -Z(-NORTH)); g.lineJoin'); fix("b.style.top = p.ly / M.H * 100 + '%'", "b.style.top = (p.ly + NORTH) / (M.H + NORTH) * 100 + '%'");
fix('M.places.map(([n, x, y, gx, gy]) => ({ n,', 'M.places.map(([n, x, y, gx, gy, yaw]) => ({ n, yaw,'); fix('at[1] / M.H * r.height', 'at[1] / (M.H + NORTH) * r.height'); fix('lx: x, ly: y, x: X(x), z: Z(y),', 'lx: x, ly: y, x: X(yaw === undefined ? x : 180), z: Z(yaw === undefined ? y : 55),'); fix('const q = go(...p.go); me.x = q[0]; me.z = q[1]; me.yaw = Math.atan2(me.x - p.x, me.z - p.z);', 'const q = p.yaw === undefined ? go(...p.go) : p.go; me.x = q[0]; me.z = q[1]; me.yaw = p.yaw ?? Math.atan2(me.x - p.x, me.z - p.z);');
fix('self.riverview = { volume,', 'self.riverview = { LAP, ENTRY, PIT, PADDOCK, LOT, PITS, STANDS, DECKAT, deckAt, RB, floorAt, volume,');
{ let h = fs.readFileSync('index.html', 'utf8'); const put = (a, b) => { if (h.split(a).length !== 2) throw Error('p36: index.html: ' + a.slice(0, 80)); h = h.replace(a, () => b); };
  put('<button id="bsnd" aria-pressed="true">Sound on</button>', '<div id="snd"><button id="bsnd" aria-pressed="true">Sound on</button><input id="vol" type="range" min="0" max="100" step="5" value="100" aria-label="Volume"></div>');
  put('#tools{position:fixed;top:14px;left:14px;display:flex;gap:8px}', '#tools{position:fixed;top:14px;left:14px;display:flex;flex-wrap:wrap;gap:8px;max-width:calc(100% - 270px)}#snd{display:flex;align-items:center;border-radius:6px;background:var(--blue);box-shadow:0 3px 12px #0005}#tools #bsnd{box-shadow:none;padding-right:10px;min-width:92px}#vol{width:92px;height:32px;margin:0 14px 0 0;accent-color:var(--red)}');
  put('@media(max-width:640px){#tools{top:78px}#toast{top:136px}', '@media(max-width:640px){#tools{top:78px;max-width:calc(100% - 28px)}#toast{top:188px}#tools #bsnd{min-width:0;padding-right:8px}');
  put('</style></head>', '.padsel{outline:4px solid #ffc21a!important;outline-offset:2px;z-index:2}.pad,.pad *{cursor:none!important}\n</style></head>');
  put('Explore the City Centre, Old Town, docks, industrial estate, parks and suburbs', 'Explore Romsley, Branschurch Town, Copperworth Docks, Rushbury Industrial, parks and suburbs');
  put('<dt>[ and ]</dt><dd>Change the time of day</dd>', '<dt>[ and ]</dt><dd>Change the time of day</dd><dt>- and +</dt><dd>Change the volume</dd>'); put('*1.309),1180px);aspect-ratio:1335/1020', '*1.274),1180px);aspect-ratio:1335/1048'); fs.writeFileSync('index.html', h); }
{ const h = (await import('node:crypto')).createHash('sha256').update(s + fs.readFileSync('map.js', 'utf8') + fs.readFileSync('editor.js', 'utf8')).digest('hex').slice(0, 12); fix('%%BUILD%%', h); } // both players need the same build
fs.writeFileSync('city.js', s); console.log('p36: other players and playing together added');
