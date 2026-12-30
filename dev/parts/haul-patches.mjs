// pulling drivers out of their cars (haul.js): run by p36.mjs after the police
import fs from 'node:fs';
export default fix => {
  fix("const mind = (p, dt) => {", fs.readFileSync('dev/parts/haul.js', 'utf8').replace(/\r\n/g, '\n') + "const mind = (p, dt) => {");
  // the driver stays put until you've reached the door
  fix("const getIn = ({ V, from, o, i }) => {", "const getIn = ({ V, from, o, i, act }) => {");
  fix("net.jack(V); if (!net.guest) witness('steal', V.x, V.z, { who: me }); if (!e.one) eject(V, e, d, s, { mine: true, jack: true }); relocate(V); honk(0); say(V.k === 2 ? 'You\\'ve nicked a bus!' : '“Oi! That\\'s my ' + n + '!”'); }",
    "const c = act && (!e.one || !(V.y > .3)) && offRoad(V.x, V.z, e, d, s); net.jack(V, !!c); honk(0); if (c) act.vic = c; else { if (!net.guest) nicked(V, { e, d, s }, me); say(V.k === 2 ? 'You\\'ve nicked a bus!' : '“Oi! That\\'s my ' + n + '!”'); } relocate(V); }");
  fix("boom = me.boom; getIn(r); const V = me.car; if (!V) return;", "boom = me.boom, held = {}; getIn({ ...r, act: held }); const V = me.car; if (!V) return;");
  fix("act: { kind: 'in', i, V, s, t: 0,", "act: { kind: 'in', vic: held.vic, i, V, s, t: 0,");
  fix("function act(dt) {\n  const A = me.act, V = A.V,", "function act(dt) {\n  if (me.act.kind === 'in' && me.act.vic && !me.act.vic.done && !me.act.path.length) return haulMe(me.act, me.act.V, dt);\n  const A = me.act, V = A.V,");
  fix("const A = me.act; if (!A) return; me.act = null; const d = A.V.door;", "const A = me.act; if (!A) return; if (A.vic) { pullNow(A, true); heroRest(); } me.act = null; const d = A.V.door;");
  fix("says: null, call: null }); if (o) driverOut(p, V, o);\n};", "says: null, call: null }); if (o) driverOut(p, V, o); return p;\n};");
  fix("let R = p.rag, P = R.p; R.t += dt; const back", "if (p.rag.haul) return hauled(p, i, dt); let R = p.rag, P = R.p; R.t += dt; const back");
  fix("jam: 0, g: {} }); if (p.foe) Object.assign(p.br,", "jam: 0, g: {} }); if (R.jk) driverOut(p, R.jk.V, R.jk); else if (p.foe) Object.assign(p.br,"); // up they get, and now they're cross
  fix("me.rag || me.act ? 0 : gripOf(fi.st, me.gait)", "me.act ? me.act.fist || 0 : me.rag ? 0 : gripOf(fi.st, me.gait)");
  // the back door was opening when you got in the front: the rolling wheels had come to use the same name (V.back) for something else
  fix("V.door.back === !!V.back) return V.door; const D = DOOR(V.k, V.back);", "V.door.back === !!V.rearDoor) return V.door; const D = DOOR(V.k, V.rearDoor);"); fix("s, back: !!V.back, up: D.up,", "s, back: !!V.rearDoor, up: D.up,");
  fix("const i = me.pas?.i || 0; if (!i) V.back = false;", "const i = me.pas?.i || 0; if (!i) V.rearDoor = false;"); fix("V.back = i > 1 && isCar(V.k); let pick", "V.rearDoor = i > 1 && isCar(V.k); let pick"); fix("V.back = i > 1 && isCar(V.k); Object.assign(me,", "V.rearDoor = i > 1 && isCar(V.k); Object.assign(me,");
  fix("if (R.t > 8) for (const V of", "if (R.t > 8 || R.jk) for (const V of"); // thrown down right beside the car: they get up clear of it
  fix("let v = 0, P = null, done = false, w = 0; A.t += dt;", "let v = 0, P = null, done = false, w = 0; A.t += dt * (A.vic?.done ? HAUL.rate : 1);"); // and climbing in after it
  // you run to the door when there's somebody to drag out, easing off over the last couple of steps
  fix("A.sp = Math.min(A.path.length > 1 || A.far ? (A.far = 1, 3.4) : 2.2, A.sp + 6 * dt);", "A.sp = A.vic ? Math.min(HAUL.run, A.path.length > 1 ? 99 : HAUL.arrive + d * HAUL.brake, A.sp + HAUL.push * dt) : Math.min(A.path.length > 1 || A.far ? (A.far = 1, 3.4) : 2.2, A.sp + 6 * dt);");
  // shared games
  fix("net.jack = c => netTell({ jack: cars.indexOf(c) });", "net.jack = (c, wait) => netTell({ jack: cars.indexOf(c), wait });");
  fix("if (c) { witness('steal', c.x, c.z, { who: m }); if (!c.e.one) eject(c, c.e, c.d, c.s, { mine: true, jack: true, who: m }); relocate(c); } }", "if (c) { const at = { x: c.x, z: c.z, ry: c.ry, k: c.k }, v = e.wait ? offRoad(c.x, c.z, c.e, c.d, c.s) : { e: c.e, d: c.d, s: c.s }; if (e.wait) m.vic = v && { V: at, v }; else nicked(at, v, m); relocate(c); } }\n    if (e.pull !== undefined && m.vic) { const { V, v } = m.vic; m.vic = null; nicked(V, v, m, e.pull); }");
  fix("else if (o.car) s.c = {", "else if (o.car) s.c = { ");
  fix("b: o.car.hand ? 1 : 0 }; return s;", "b: o.car.hand ? 1 : 0 }; if (isMe) { const q = handsOf(); if (q) s.A = q.flatMap(v => [q2(v.x), q2(v.y), q2(v.z)]); } else if (o.hands) s.A = o.hands.flatMap(v => [q2(v.x), q2(v.y), q2(v.z)]); return s;");
  fix("if (s.R) netTrack(m, s.R, '_rb', at); };", "if (s.R) netTrack(m, s.R, '_rb', at); if (s.A) netTrack(m, s.A, '_ab', at); };");
  fix("const a = sample(m, [4]); if (!a) return; mateFight(m, s, dt);", "const a = sample(m, [4]); if (!a) return; mateFight(m, s, dt); { const r = s.A && sample(m, null, '_ab'); if (r) { m.hands ||= Array.from({ length: 16 }, () => new V3()); m.hands.forEach((v, j) => v.set(r[1 + j * 3], r[2 + j * 3], r[3 + j * 3])); } else m.hands = m._ab = null; }");
  fix("show = !m.car && d < MATE.show;", "show = (!m.car || m.hands) && d < MATE.show;");
  fix("if (!show) return; if (m.rag) { heroSkin(m.rag.p, av);", "if (!show) return; if (m.hands) { heroSkin(m.hands, av); m.limp = true; return; } if (m.rag) { heroSkin(m.rag.p, av);");
  fix("self.riverview = {", "self.riverview = { HAUL, haulSpec, victim, hauler, enterCar, pullNow,");
};
