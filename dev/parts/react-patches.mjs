// everyday reactions (react.js): run by p36.mjs near the end
import fs from 'node:fs';
export default fix => {
  fix("const mind = (p, dt) => {", fs.readFileSync('dev/parts/react.js', 'utf8').replace(/\r\n/g, '\n') + "const mind = (p, dt) => {");
  fix("bend(p, dt, 0); spot1(p); if", "bend(p, dt, 0); spot1(p); heed(p); if (p.foe) return NOWHERE; if");
  // two more things people can witness
  fix("crash: { far: 60, loud: 32 },", "crash: { far: 60, loud: 32 }, tumble: { far: 20, loud: 6 }, steal: { far: 24, loud: 5 },");
  fix("if (k === 'crash' && (p.mull || p.flee > 0 || p.mood) ||", "if (k === 'tumble' && (T0 - (p.done ?? -99) < 20 || p.flee > 0 || p.away || p.mood && !(p.mood.k === 'stare' && !p.mood.who)) || k === 'steal' && (p.mull || p.flee > 0 || p.mood)) continue;\n    if (k === 'crash' && (p.mull || p.flee > 0 || p.mood) ||");
  fix("  else { // a crash: get clear", "  else if (w.k === 'tumble') { const c = memOf(p, you)?.w === 2 || T0 - (p.hitAt ?? -99) < 60; if (Math.random() < REACT.ask && !c) speak(p, 'tumble', .2 + Math.random() * 1.8); if (p.cross) return; p.mood = { k: 'stare', who: you, for: 3.5 + Math.random() * 3, gasp: Math.random() < MIND.gasp, near: 28 }; return; }\n  else if (w.k === 'steal') { if (p.cross) return; p.wait = false; p.mood = { k: 'bolt', x: w.x, z: w.z, far: Math.max(7, d + 1.5), until: T0 + 3, v: 2.2, then: { k: 'stare', who: you, for: 3 + Math.random() * 3, near: 45 } }; return; }\n  else { // a crash: get clear");
  fix("if (q.foe && rival(q) === o) { q.foe = false;", "if (q.foe && rival(q) === o) { q.done = T0; q.foe = false;"); // whoever put you on the floor doesn't ask how you are
  fix("unsolid(V.b); vanish(V); net.took(V); car =", "unsolid(V.b); vanish(V); net.took(V); if (!net.guest) witness('steal', V.x, V.z, { who: me }); car =");
  fix("net.jack(V); if (!e.one) eject", "net.jack(V); if (!net.guest) witness('steal', V.x, V.z, { who: me }); if (!e.one) eject");
  fix("{ const c = cars[e.jack]; if (c) {", "{ const c = cars[e.jack]; if (c) { witness('steal', c.x, c.z, { who: m });"); fix("if (V && !V.gone) { V.gone = true; unsolid(V.b); vanish(V); tellAll({ gone: e.took }, p); }", "if (V && !V.gone) { witness('steal', V.x, V.z, { who: m }); V.gone = true; unsolid(V.b); vanish(V); tellAll({ gone: e.took }, p); }");
  // running away means until they're away
  fix("p.mood = { k: 'bolt', x: o.x, z: o.z, from: o, far: 22, until: T0 + 4, v: 6 };", "p.mood = offYouGo(p, o);"); fix("p.mood = { k: 'bolt', x: by.x, z: by.z, from: by, far: 22, until: T0 + 4, v: 6 }; }", "p.mood = offYouGo(p, by); } else if (!p.foe && !p.rag) runFrom(p, by);");
  fix("if (h.t >= h.len) { p.hurt = null; scare(", "if (h.t >= h.len) { p.hurt = null; if (!h.mild) scare("); // a nudge isn't a punch
  fix("p.arc = p.rag = p.mood = p.mull = p.aid = p.mem = p.mems = p.vs = null;", "p.arc = p.rag = p.mood = p.mull = p.aid = p.mem = p.mems = p.vs = p.away = p.eye = p.says = null;"); fix("low: 0, mem: null, mems: null, vs: null }); if (o) driverOut", "low: 0, mem: null, mems: null, vs: null, away: null, eye: null, says: null }); if (o) driverOut");
  fix("  if (net.guest) return guestPeds(dt);\n", "  if (net.guest) return guestPeds(dt); tumbles();\n");
  fix("pm.h.setMatrixAt(i, nod); pm.r.setMatrixAt(i, nod);\n", "{ const q = headTurn(p, nod); pm.h.setMatrixAt(i, q); pm.r.setMatrixAt(i, q); }\n");
  fix("cabin(); lapCam(dt); //", "bubbles(); cabin(); lapCam(dt); //");
  fix("for (const o of feet()) if (o.y < 2) { const dx = o.x - p.x, dz = o.z - p.z, r = Math.hypot(dx, dz), u =", "for (const o of feet()) if (o.y < 2 && !(Math.hypot(o.vx, o.vz) > REACT.fast)) { const dx = o.x - p.x, dz = o.z - p.z, r = Math.hypot(dx, dz), u ="); // no time to step round somebody who's running
  // shared games
  fix("q3(q.ry), q.low ? q2(q.low) : 0]);", "q3(q.ry), q.low ? q2(q.low) : 0, q.hy ? q2(q.hy) : 0]);"); fix("p.low = a[5]; p._rbAt = 0;", "p.low = a[5]; p.hyTo = a[6] || 0; p._rbAt = 0;"); fix("if (e.say) say(e.say);", "if (e.say) say(e.say); if (e.sy) hearSay(peds[e.sy[0]], e.sy[1], +e.sy[2] || 0);");
  fix("self.riverview = {", "self.riverview = { REACT, LINES, SAID, speak, heed, tumbles, beaten, bubblePool,");
};
