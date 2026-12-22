// ---------- how drivers deal with things in the way ----------
const blocks = [], unseen = (x, z) => { const p = cam.position, dx = x - p.x, dz = z - p.z, d = Math.hypot(dx, dz), e = cam.matrixWorld.elements; if (d > 230 || (d > 25 && -(dx * e[8] + dz * e[10]) < -.15 * d)) return true; if (d < 35) return false; for (let k = 3; k < d - 4; k += 3) { const a = p.x + dx * k / d, b = p.z + dz * k / d, y = lerp(p.y, 1.5, k / d); if (near(a, b).some(q => q.w > 2 && q.d > 2 && q.y0 < 1 && q.y1 > y && pushOut(q, a, b, .05))) return true; } return false; }; // out of shot, or hidden behind a building
const findBlocks = () => { // everything standing in a road that isn't part of the traffic
  blocks.length = 0; const put = (b, more) => blocks.push(Object.assign(b, more));
  for (const V of me.car ? [...left, ...loose, me.car] : [...left, ...loose]) { if (V.y > 1.5 || V.y < -.5 || Math.hypot(V.v.x, V.v.z) > 2.5) continue; const b = boxOf(V); if (V.U.y < .8) b.d = Math.max(b.d, SPEC[V.k].h * .6); put(b); }
  for (const f of flying) if (f.tall && f.rest) { const x = -f.axis.z, z = f.axis.x; put({ x: f.o.position.x + x * 2.8, z: f.o.position.z + z * 2.8, w: 2.8, d: .25, c: x, s: -z }); }
  if (me.on && !me.car && !me.fly && me.y < 1.5 && at(me.x, me.z) & DRIVE) put({ x: me.x, z: me.z, w: .3, d: .3, c: 1, s: 0 }, { person: true });
};
const bez = (p, q, k, u) => { const w = 1 - u, f = i => { const a = p[i], b = a + p[i + 2] * k, e = q[i], d = e - q[i + 2] * k; return [w * w * w * a + 3 * w * w * u * b + 3 * w * u * u * d + u * u * u * e, w * w * (b - a) + 2 * w * u * (d - b) + u * u * (e - d)]; }, [x, dx] = f(0), [z, dz] = f(1), L = Math.hypot(dx, dz) || 1; return [x, z, dx / L, dz / L]; };
const pathAt = (c, s) => { if (c.turn) { const { p, q, k, L } = c.turn, u = 1 - (s1t(c) - s) / L; if (u < 1) return bez(p, q, k, Math.max(0, u)); } return G.lane(c.e, c.d, s, OFF[c.e.c]); };
const halfW = c => SPEC[c.k].w / 2 + .2, struts = (x, z, r) => near(x, z).some(b => b.y1 > .45 && b.y0 < 1.3 && pushOut(b, x, z, r));
const hits = (c, nb, u, o) => { // would the car touch anything u metres on, if it kept o metres to the right of its lane?
  const q = pathAt(c, c.s + u), x = q[0] - q[3] * o, z = q[1] + q[2] * o, h = halfW(c); for (const b of nb) if ((b !== c.touch || Math.abs(u) > c.len / 2 + .2) && pushOut(b, x, z, h)) return true;
  if (!o) return false; const turning = c.turn && c.s + u < s1t(c); if (turning ? !(at(x, z) & DRIVE) : Math.abs(OFF[c.e.c] - o) > c.e.hw - h + .3) return true; return struts(x, z, h - .05);
};
const clearRun = (c, nb, a, b, o) => { for (let u = a; u <= b; u += 1.2) if (hits(c, nb, u, o)) return false; return !hits(c, nb, b, o); };
const turnPlan = (c, N) => { const p = G.lane(c.e, c.d, lineAt(c.e, c.d) - c.len / 2, OFF[c.e.c]), q = G.lane(N.e, N.dir, N.e.trim[N.dir] + c.len / 2, OFF[N.e.c]), D = Math.hypot(q[0] - p[0], q[1] - p[1]); return { p, q, k: Math.max(2.5, D * .4) }; };
const turnClear = (c, nb, N) => { const { p, q, k } = turnPlan(c, N), h = halfW(c); for (let i = 0; i <= 10; i++) { const t = bez(p, q, k, i / 10); for (const b of nb) if (pushOut(b, t[0], t[1], h)) return false; } return true; };
const bendOf = (c, N) => { const f = G.lane(c.e, c.d, c.e.len, 0), q = G.lane(N.e, N.dir, Math.min(6, N.e.len / 2), 0), dot = f[2] * q[2] + f[3] * q[3]; return dot > .86 ? 0 : f[2] * q[3] - f[3] * q[2] > 0 ? 2 : 1; };
const turnBack = (c, nb, other) => { // swing round into the opposite lane and go back the way it came
  const e = c.e, h = halfW(c) - .1, p = [c.x, c.z, Math.cos(c.ry), -Math.sin(c.ry)], hi = e.len - e.trim[c.d] - c.len / 2 - 1; for (const back of [4, 7, 1]) for (const k of [5.5, 8, 4]) {
    const s2 = e.len - c.s + back; if (s2 > hi || s2 < e.trim[1 - c.d] + c.len / 2) continue; if (other.some(o => o !== c && o.s > s2 - 20 && o.s < s2 + (o.len + c.len) / 2 + 2)) continue;
    const q = G.lane(e, 1 - c.d, s2, OFF[e.c]); let ok = true, L = 0, was = p; for (let i = 1; i <= 14 && ok; i++) { const t = bez(p, q, k, i / 14); L += Math.hypot(t[0] - was[0], t[1] - was[1]); was = t; for (const r of [-c.len / 2 + h, 0, c.len / 2 - h]) { const x = t[0] + t[2] * r, z = t[1] + t[3] * r; if (nb.some(b => pushOut(b, x, z, h)) || struts(x, z, h * .8) || !dry(x, z) || cars.some(o => o !== c && Math.abs(o.x - x) + Math.abs(o.z - z) < 12 && pushOut(boxOf(o), x, z, h - .2))) { ok = false; break; } } }
    if (!ok) continue; e['shut' + c.d] = T0 + 50; c.d = 1 - c.d; c.turn = { n: { id: -1 }, from: e, face: [p[2], p[3]], bend: 1, p, q, k, L, end: s2, back: true }; c.s = s2 - L; c.o = c.want = 0; c.pass = null; c.blockT = c.waitT = 0; choose(c); return true;
  } return false;
};
const giveWay = (c, dt) => { // part way through a junction: wait for anyone already in the path
  const h = halfW(c) - .25, n = c.len / 2 - .6, l = cars.filter(o => o !== c && (o.turn || (o.e !== c.e && o.v > .3)) && o.yieldTo !== c && o !== c.lead && Math.abs(o.x - c.x) + Math.abs(o.z - c.z) < 22); c.yieldTo = null; if (!l.length) { c.yieldT = 0; return 99; }
  for (let u = 0; u <= 6.5; u += 1.1) { const q = pathAt(c, c.s + n + u); for (const o of l) if (pushOut(boxOf(o), q[0], q[1], h)) { const a = Math.cos(c.ry) * (o.x - c.x) - Math.sin(c.ry) * (o.z - c.z); if (a < 0) continue; c.yieldT = (c.yieldT || 0) + (c.v < .3 ? dt : 0); if (c.yieldT > 4) continue; c.yieldTo = o; return u - .9; } } c.yieldT = Math.max(0, (c.yieldT || 0) - dt); return 99;
};
// works out how to get past; returns how far the car may go for now
const negotiate = (c, nb, lanes, dt, end) => {
  const off = OFF[c.e.c], h = halfW(c), nose = c.len / 2 - .5, top = Math.min(26, c.turn ? 26 : end - c.s + c.len / 2), same = lanes[c.e.id * 2 + c.d] || [], other = lanes[c.e.id * 2 + 1 - c.d] || [];
  c.touch = null; for (const q of nb) if (!q.person && [-nose, 0, nose].some(u => pushOut(q, c.x + Math.cos(c.ry) * u, c.z - Math.sin(c.ry) * u, h - .22))) c.touch = q; // already up against it: ease off it rather than sit there
  let a = null, b = 0; for (let u = -c.len / 2 - .6; u <= top; u += 1.2) if (hits(c, nb, u, 0)) { if (a === null) a = u; else if (u - b > c.len + 6) break; b = u; }
  const queued = c.lead && c.lead.blockT > 2.5 && c.leadGap < 5; c.slow = false;
  if (a === null) { c.want = 0; if (Math.abs(c.o) < .15) c.pass = null; c.waitT = 0; if (!queued && !c.noWay) { c.blockT = 0; return 99; } }
  let room = 99;
  if (a !== null) {
    const from = Math.max(a - 1.2, -c.len / 2 - .6), to = b + 1.2, ok = o => clearRun(c, nb, from, to, o), lim = c.e.hw - h + .3; let o = null; const held = nb.some(q => q.person) && c.waitT < 2.5;
    if (c.want && ok(c.want)) o = c.want; else for (let m = .3; m < lim + off && o === null; m += .3) { if (ok(m)) o = m; else if (m < 3 && ok(-m)) o = -m; }
    if (o !== null) {
      const A = c.s + a - c.len / 2, B = c.s + b + c.len / 2 + 1.5, cross = !c.turn && off - o - h < .15; let go = !held;
      if (cross) {
        c.pass ||= { e: c.e, d: c.d, on: false, since: T0 }; c.pass.a = A; c.pass.b = B;
        if (c.pass.on && c.waitT > 5) { const rival = other.find(q => Math.abs(c.e.len - q.s - c.s) < 30 && q.v < .4 && (q.pass?.on || q.held || q.waitT > 3)); if (rival && !(rival.yieldTill > T0) && (rival.waitT || 0) + (rival.heldT || 0) >= c.waitT - 4 || c.waitT > 16) { c.pass.on = false; c.pass.since = T0; c.yieldTill = T0 + 9; c.back = 4; c.waitT = 0; } }
        if (!c.pass.on && !(c.yieldTill > T0)) { const time = (B - c.s) / 4 + 1; for (const q of other) { const s = c.e.len - q.s; if (s < c.s - 3) continue; const free = s - q.len / 2 - B; if (free < .3 || (q.held !== c && free < q.v * time) || (q.heldT > 8 && q.heldT > c.waitT)) go = false; } if (same.some(q => q !== c && q.s > c.s && q.s - q.len / 2 < B + c.len / 2 && q.s > c.s + b && q.v < 1.5)) go = false; if (go) c.pass.on = true; }
        else go = c.pass.on;
      } else c.pass = null;
      if (go) { c.want = o; c.slow = true; } else if (!c.pass?.on) c.want = Math.abs(c.o) < .15 || a - nose > 4 ? 0 : c.want;
      for (let u = Math.max(-nose, a - 1); u <= top; u += .6) if (hits(c, nb, u, c.o)) { room = u - nose; break; }
      c.waitT = c.v < .4 ? c.waitT + dt : c.waitT; c.blockT = 0;
      if (go) { const need = Math.abs(c.want - c.o) / .62; if (T0 > (c.noBack || 0) && room < Math.min(need - .2, 5) && Math.abs(c.want - c.o) > .1) c.back = Math.max(c.back || 0, clamp((need - room) / 1.4, .25, 4)); return Math.max(.12, room + .6); }
      if (held && c.waitT > 1.6 && T0 - (c.honked ?? -9) > 5) { c.honked = T0; honk(Math.hypot(me.x - c.x, me.z - c.z)); }
      return room - (cross ? 7 : 4.5);
    }
    c.pass = null; room = a - nose; // no way round at all
  }
  if (c.v < .4) c.blockT = (c.blockT || 0) + dt;
  if (c.blockT > 2.5 && !c.turn) { const behind = same.some(q => q !== c && q.s < c.s && c.s - q.s < (q.len + c.len) / 2 + 3); if ((!behind || c.blockT > 7) && T0 > (c.tryAt || 0)) { c.tryAt = T0 + .7; if (turnBack(c, nb, other)) return 99; if (!behind && a !== null && room < 8) c.back = .8; } }
  if ((c.blockT > 14 || c.idle > 22) && unseen(c.x, c.z) && farOff(c.x, c.z) > 45) { relocate(c); c.o = c.want = c.blockT = 0; c.pass = null; return 99; }
  return room - 6;
};
