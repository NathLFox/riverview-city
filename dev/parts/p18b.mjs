import fs from 'node:fs'; let p = fs.readFileSync('parts/p18.mjs', 'utf8'); const cut = p.indexOf("r('if (c.bend)'"); p = p.slice(0, cut) + String.raw`
r("if (!go) gap = Math.min(gap, end - c.s);", "if (c.noWay) go = false; if (!go) gap = Math.min(gap, end - c.s);");
r("if (me.on && me.y < 2) { const g0 = gap; see(me.x, me.z); c.stuck = gap < g0 && c.v < .3 ? c.stuck + dt : 0; if (c.stuck > 4) { c.stuck = -5; honk(Math.hypot(me.x - c.x, me.z - c.z)); } }\n", "");
r("if (Math.abs(V.x - c.x) + Math.abs(V.z - c.z) < 40) for (const u of [-.45, 0, .45]) see(", "if (Math.abs(V.x - c.x) + Math.abs(V.z - c.z) < 40 && Math.hypot(V.v.x, V.v.z) > 2.5) for (const u of [-.45, 0, .45]) see(");
r("    const want = Math.min(c.turn && c.turn.bend ? 5.2", ${'`'}    if (zeb[c.e.id] && !c.turn) { const z = (c.d ? c.e.len - c.e.zeb : c.e.zeb) - c.s - c.len / 2 - 2.4; if (z > -.5 && z > c.v * c.v / 16 - .6) gap = Math.min(gap, Math.max(0, z)); } // give way at the zebra
    c.held = null; if (!c.turn && !c.pass?.on) for (const o of holds[c.e.id] || []) { if (o === c || o.pass?.d === c.d || !o.pass) continue; const z = c.e.len - o.pass.b - c.s - c.len / 2 - .5; if (z > -1.5 && (o.pass.on || (T0 - o.pass.since > 5 && z > c.v * c.v / 12))) { gap = Math.min(gap, z); c.held = o; } } // someone is coming round something on our side
    c.heldT = c.held && c.v < .4 ? (c.heldT || 0) + dt : c.held ? c.heldT || 0 : 0;
    const e0 = c.e, d0 = c.d; if (nb.length || c.o || c.want || c.noWay || (c.lead && c.lead.blockT > 2.5)) gap = Math.min(gap, negotiate(c, nb, lanes, dt, end)); else { c.blockT = c.waitT = 0; c.slow = false; c.pass = null; }
    const moved = c.e !== e0 || c.d !== d0, back = c.back > 0 && !moved; if (back) { c.back -= dt; const low = c.turn ? s1t(c) - c.turn.L : c.e.trim[c.d] + c.len / 2; for (const o of lanes[key(c.e, c.d)]) if (o !== c && o.s < c.s && c.s - o.s - (o.len + c.len) / 2 < 2) o.back = Math.max(o.back || 0, .3); c.v = 0; if (rear > .9 && c.s > low && !hits(c, nb, -c.len / 2 - .2, c.o)) { c.v = -1.4; } }
    const want = back ? c.v : Math.min(c.slow ? 5 : 99, c.turn && c.turn.back ? 3.2 : 99, c.turn && c.turn.bend ? 5.2${'`'});
r("if (gap <= 0) c.v = 0; c.s += c.v * dt;", "if (gap <= 0 && !back) c.v = 0; c.s += c.v * dt; { const st = Math.abs(c.v) * dt * .62, o0 = c.o || 0; c.o = o0 + clamp((c.want || 0) - o0, -st, st); const sl = Math.abs(c.v) > .05 ? Math.atan((c.o - o0) / (c.v * dt)) : c.yaw || 0; c.yaw = lerp(c.yaw || 0, sl, 1 - Math.exp(-dt * 6)); }");
r("else if (c.s >= end) {", "else if (c.s >= end && !moved) {");
{ const i = s.indexOf("    if (c.turn) {\n      const { p, q, k, L } = c.turn, u = clamp("), j = s.indexOf("    if (farOff(c.x, c.z) > 420", i); if (i < 0 || j < 0) throw 5; s = s.slice(0, i) + "    { const q = pathAt(c, c.s), o = c.o || 0; c.x = q[0] - q[3] * o; c.z = q[1] + q[2] * o; c.ry = ryOf(q[2], q[3]) - (c.yaw || 0); }\n" + s.slice(j); }
r("const s1t = c => c.e.trim[c.d] + c.len / 2;", "const s1t = c => c.turn?.end ?? c.e.trim[c.d] + c.len / 2;");
r("Object.assign(c, { e, d, s, v: 4, turn: null, stuck: 0, idle: 0 }); choose(c); return true;", "Object.assign(c, { e, d, s, v: 4, turn: null, idle: 0, ...CALM }); choose(c); return true;");
r("Object.assign(c, { e, d: 0, s: e.len / 2, v: 4, turn: null, stuck: 0, idle: 0 });", "Object.assign(c, { e, d: 0, s: e.len / 2, v: 4, turn: null, idle: 0, ...CALM });");
r("const choose = c => {", "const CALM = { o: 0, want: 0, yaw: 0, pass: null, held: null, heldT: 0, blockT: 0, waitT: 0, back: 0, slow: false, noWay: false };\nconst choose = c => {");
r("[0, 2.4, 1.5, .8])[a.e.c]; });", "[0, 2.4, 1.5, .8])[a.e.c] * (a.e['shut' + a.dir] && a.e['shut' + a.dir] > T0 ? .02 : 1); });");
r("farOff(c.x, c.z) > 130)) drop(c, 180);", "farOff(c.x, c.z) > 60 && unseen(c.x, c.z))) drop(c, 180);");
// recovery truck: wrecks go once you're away, or after a minute out of sight
r("if (V.wreck && Math.hypot(V.x - me.x, V.z - me.z) > 160 && at(V.x, V.z) & DRIVE)", "if (V.wreck && (V.down = (V.down || 0) + 2) && (Math.hypot(V.x - me.x, V.z - me.z) > 160 || (V.down > 60 && Math.hypot(V.x - me.x, V.z - me.z) > 50 && unseen(V.x, V.z))) && at(V.x, V.z) & DRIVE)");
// people
r("function movePeds(dt) {\n", fs.readFileSync('parts/walkers.js', 'utf8') + "function movePeds(dt) {\n  pgrid.clear(); for (const p of peds) { const k = pkey(p.x, p.z), l = pgrid.get(k); l ? l.push(p) : pgrid.set(k, [p]); }\n");
{ const i = s.indexOf("    let go = true; const t = pedAt(p), dx = t[0] - p.x, dz = t[1] - p.z, d = Math.hypot(dx, dz);\n"), j = s.indexOf("    p.walk = lerp(p.walk, still", i); if (i < 0 || j < 0) throw 6;
  s = s.slice(0, i) + "    const [ux, uz, d, go] = think(p, dt); if (p.flee > 0) p.flee -= dt; const m = Math.min(d, Math.max(p.v * (p.flee > 0 ? 3 : d > 1 ? 1.5 : 1.15), p.cross ? 2.3 : 0) * dt, go ? 9 : 0), still = m < p.v * dt * .4; p.x += ux * m; p.z += uz * m; if (!still) { const w = Math.atan2(ux, uz); p.ry += Math.atan2(Math.sin(w - p.ry), Math.cos(w - p.ry)) * Math.min(1, dt * 7); }\n    else if (p.wait && p.waited > .1) { const q = G.lane(p.e, p.d, p.s, 0), w = Math.atan2(q[0] - p.x, q[1] - p.z) + Math.sin(p.waited * 2.2) * .7; p.ry += Math.atan2(Math.sin(w - p.ry), Math.cos(w - p.ry)) * Math.min(1, dt * 6); } // looking both ways\n    if (m) for (const b of near(p.x, p.z)) if (b.y1 > .4 && b.y0 < 1.6) { const q = pushOut(b, p.x, p.z, .24); if (q && Math.hypot(q[0] - p.x, q[1] - p.z) < .6) [p.x, p.z] = q; }\n" + s.slice(j); }
r("p.cross = p.wait = false; for (let k = 0; k < 40; k++) {", "p.cross = p.wait = p.zebra = false; p.jam = p.chk = p.waited = 0; for (let k = 0; k < 40; k++) {");
r("self.riverview = { KIND,", "self.riverview = { blocks: typeof blocks === 'undefined' ? [] : blocks, KIND,");
fs.writeFileSync(F, s);
`; p = p.replace(/\r/g, ''); fs.writeFileSync('parts/p18.mjs', p);
let d = fs.readFileSync('parts/drivers.js', 'utf8'); const q = (x, y) => { if (d.split(x).length !== 2) throw Error(x); d = d.replace(x, () => y); };
q("c.len / 2 + 2, cross =", "c.len / 2 + 1.5, cross ="); q("if (free < 1 ||", "if (free < .3 ||"); q("return room - 4.5;", "return room - (cross ? 7 : 4.5);"); fs.writeFileSync('parts/drivers.js', d);
