// ---------- the police: they come to where the call was made, talk to whoever made it, look for you, and chase you if they see you (fuzz.js). Runs on the host ----------
const FUZZ = {
  eta: 15, from: 175,           // seconds until the first car gets there; metres it's taken to be away until it knows
  eye: 38, carEye: 60, passing: 32, // how far an officer on foot, a car that's looking for you, and one still on its way can make you out
  run: 7.2, grab: .75, drag: 2.6, // how fast officers run (you do 7, so a straight race is lost in the end), seconds with a hand on you before you're nicked, and to get you out of a stopped car
  search: 45, guard: 300, cruise: 2, // seconds spent looking round first; seconds the extra police stay (real time), and how many cars go round the nearby streets
  most: [[250, 4], [450, 3], [650, 2], [850, 1]], more: [6, 11], // metres you are from the scene: how many cars after you; seconds between new ones joining
  heat: { runover: 1, steal: 1, assault: .5 }, crowd: [8, 5], rush: [1, 2.5], calm: [12, 20], // carry on breaking the law in a chase and more come: how many more cars each thing is worth; the most there can be after you in a vehicle, and on foot; seconds until the next turns up; seconds of behaving before it starts to cool off, then seconds for each car fewer
  rear: 110, lag: 1.5, swap: 2, // once there are as many as there can be: a car this many metres off you, and not gaining for this many seconds, is brought back in on a street near you; seconds between one and the next
  forget: 13, clear: 70, radio: 6, // seconds out of everyone's sight before you've lost them, and how far you must be from them all; seconds they still know where you went
  corner: 11, brake: 12, // how hard they corner, and brake for a bend; on the straight they go as fast as the car will
  look: 1.5, sight: 55, // how many seconds ahead they try out ways past things, and how near they are when they come straight for you
  block: 13, back: .7, cast: 22 // how fast they come at you head on, how long they drop back before the next go, how fast they go when they've lost you
};
const COPLOOK = (i, L) => ({ ...L, f: false, hair: 'bobby', hr: ['#2a1c16', '#5b3a22', '#15120f'][i % 3], face: [0, 1, 7][i % 3], top: 'bobby', low: 'trousers', a: '#e4e4de', b: '#1a1f2e', c: '#161b2a', d: '#23262e', shoe: '#17181c', bag: undefined, specs: undefined, skin: L.skin });
TOPS.bobby = (K, f = 0) => { TOPS.shirt(K, f); const b = [0, 0, 0]; for (const s of [-1, 1]) K.slab(s * .15, 1.452, -.004, .085, .012, .05, 5, b, { turn: -s * .3 }); K.slab(.085, 1.33, .128, .042, .075, .03, 5, b); K.slab(.1, 1.39, .124, .01, .06, .01, 5, b); K.slab(-.085, 1.3, .127, .05, .03, .008, 7, b); return K; }; // epaulettes, a radio and a number
const bobbyShape = K => { hairShape(K, { ...HAIRS.crop, hem: [18, 18, 17, 11, 12, 5.5, 4.5], out: [.3, .5], only: .3 }); const b = [0, 1, 1], ring = [[27.5, 1.4, 1.6], [27, 4.2, 4.8], [25, 7, 8.2], [21.5, 8.6, 10.2], [17.6, 9.3, 11.3], [16.4, 9.5, 11.6], [15.9, 11.2, 13.6], [15.3, 11.3, 13.7]].map(([y, rx, rz]) => { const p = headP(0, y, 0), q = headP(rx, y, rz); return { y: p[1], z: p[2] - .004, rx: Math.abs(q[0]), rz: Math.abs(q[2] - p[2]), b }; }); K.loft(ring, { n: 10, zone: 5, t: 14, top: true, bot: true }); const q = headP(0, 20.4, 11.6); K.slab(0, q[1], q[2] - .002, .04, .046, .012, 7, b, { lean: -.006 }); return K; }; // the tall helmet, with its badge
const fuzz = { units: [], cases: [], list: [], sent: '', sentAt: -9 }, tellThem = (o, s) => o === me ? say(s) : tellMate(o, { say: s });
const copDress = (p, on) => { const i = peds.indexOf(p); dressAs(i, on ? COPLOOK(i, p.look) : p.look); p.copOn = !!on; };
const copOff = p => { const u = p.cop?.u; p.cop = null; if (p.mood?.k === 'cop') p.mood = null; copDress(p, false); if (u) { const i = u.out.indexOf(p); if (i >= 0) u.out.splice(i, 1); } };
// ---- finding the way by road
let ways = null, waysOn = null; const waysAll = () => ways ||= [...G.edges, ...airEdges].filter(e => (e.c === undefined || e.c < 4) && (e.one || [.05, .2, .35, .5, .65, .8, .95].every(k => { const q = G.lane(e, 0, e.len * k, 0); return dry(q[0], q[1]); }))).map(e => ({ e, b: e.p.reduce((a, q) => [Math.min(a[0], q[0]), Math.min(a[1], q[1]), Math.max(a[2], q[0]), Math.max(a[3], q[1])], [1e9, 1e9, -1e9, -1e9]) }));
const nearRoad = (x, z, y = 0, ry) => { let best = 1e9, r = null; for (const { e, b } of waysAll()) { const add = e.one ? y > 2.5 ? 0 : 5 : y > 2.5 ? 8 : 0; if (Math.hypot(Math.max(0, b[0] - x, x - b[2]), Math.max(0, b[1] - z, z - b[3])) + add >= best) continue; for (let i = 1; i < e.p.length; i++) { const p = e.p[i - 1], q = e.p[i], dx = q[0] - p[0], dz = q[1] - p[1], L = dx * dx + dz * dz || 1, t = clamp(((x - p[0]) * dx + (z - p[1]) * dz) / L, 0, 1), d = Math.hypot(p[0] + dx * t - x, p[1] + dz * t - z) + add + (ry === undefined ? 0 : 9 * (1 - Math.abs(dx * Math.cos(ry) - dz * Math.sin(ry)) / Math.sqrt(L))); if (d < best) { best = d; r = { e, s: e.s[i - 1] + (e.s[i] - e.s[i - 1]) * t, d }; } } } return r; };
const route = (from, to) => { // the shortest way there: [length, [[street, direction, from, to], ...]]
  const A = nearRoad(from.x, from.z, from.y, from.ry), B = nearRoad(to.x, to.z, to.y); if (!A || !B) return null; const on = waysOn ||= new Set(waysAll().map(w => w.e)), D = new Map(), open = [], put = (n, d, by) => { const o = D.get(n); if (o && o.d <= d) return; D.set(n, { d, by }); open.push([d, n]); };
  const way = d => { if (from.ry === undefined) return 0; const q = G.lane(A.e, d, d ? A.e.len - A.s : A.s, 0); return q[2] * Math.cos(from.ry) - q[3] * Math.sin(from.ry) < -.2 ? 30 : 0; }; // turning round takes a moment
  let best = 1e9, end = null; if (A.e === B.e) { const d = B.s >= A.s ? 0 : 1; if (!(A.e.one && d)) { best = Math.abs(B.s - A.s) + way(d); end = { d }; } }
  put(A.e.b, A.e.len - A.s + way(0), { e: A.e, dir: 0, first: true }); if (!A.e.one) put(A.e.a, A.s + way(1), { e: A.e, dir: 1, first: true });
  while (open.length) { let k = 0; for (let i = 1; i < open.length; i++) if (open[i][0] < open[k][0]) k = i; const [d, n] = open[k]; open[k] = open.at(-1); open.pop(); if (d >= best) break; if (D.get(n).d < d) continue;
    if (n === B.e.a && d + B.s < best) { best = d + B.s; end = { n, d: 0 }; } if (n === B.e.b && !B.e.one && d + B.e.len - B.s < best) { best = d + B.e.len - B.s; end = { n, d: 1 }; }
    for (const a of n.arms) if (on.has(a.e)) if (!(a.e.one && a.dir)) put(a.dir ? a.e.a : a.e.b, d + a.e.len + 3, { e: a.e, dir: a.dir, n }); }
  if (!end) return null; const at = (e, d, s) => d ? e.len - s : s; if (!end.n) return [best, [[A.e, end.d, at(A.e, end.d, A.s), at(A.e, end.d, B.s)]]];
  const l = [[B.e, end.d, 0, at(B.e, end.d, B.s)]]; let n = end.n; for (let k = 0; k < 400; k++) { const b = D.get(n).by; l.unshift([b.e, b.dir, b.first ? at(b.e, b.dir, A.s) : 0, b.e.len]); if (b.first) break; n = b.n; } return [best, l];
};
const trackOf = (r, off = 0, gr = 1) => { // that way as a line of points to drive along, on the left, and round the roundabouts
  const P = []; r[1].forEach(([e, d, s0, s1], i) => {
    const a = i ? Math.max(s0, e.trim[d]) : s0, b = i < r[1].length - 1 ? Math.min(s1, e.len - e.trim[1 - d]) : s1, n = Math.max(1, Math.ceil((b - a) / 4)), o = e.one ? 0 : (e.off || 2) + off;
    if (i) { const k = (d ? e.b : e.a).ring; if (k?.F && P.length) { const p = P.at(-1), q = G.lane(e, d, a, o), R = k.F.r, t0 = Math.atan2(p[1] - k.z, p[0] - k.x) + .3, t1 = Math.atan2(q[1] - k.z, q[0] - k.x) - .3, w = (t1 - t0 + PI * 8) % (PI * 2); if (w < 5.9) for (let j = 0, m = Math.max(1, Math.round(w * R / 4)); j <= m; j++) { const t = t0 + w * j / m; P.push([k.x + Math.cos(t) * R, k.z + Math.sin(t) * R]); } } }
    if (b > a || !i) for (let j = 0; j <= n; j++) { const q = G.lane(e, d, lerp(a, b, j / n), o); P.push([q[0], q[1]]); } });
  const c = [0]; for (let i = 1; i < P.length; i++) c.push(c[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1])); return { P, c, v: paceOf(P, gr), i: 0 };
};
// ---- driving
const ahead4 = (V, x, z, body = 1.15, more = 0) => { // how far along a straight line until something's in the way, and how fast that thing is going the same way
  const dx = x - V.x, dz = z - V.z, d = Math.hypot(dx, dz) || 1, fx = dx / d, fz = dz / d, L = V.len / 2; const them = [...cars, ...left, ...loose, ...drv()].filter(o => o !== V && Math.abs(o.x - V.x) < d + more + 8 && Math.abs(o.z - V.z) < d + more + 8 && Math.abs((o.y || 0) - V.y) < 2);
  for (let s = L + .4; s < d + 1 + more; s += 1.6) { const a = V.x + fx * s, b = V.z + fz * s; for (const o of them) if (pushOut(boxOf(o), a, b, body)) return [s - L, o.v?.isVector3 ? o.v.x * fx + o.v.z * fz : (o.v || 0) * (Math.cos(o.ry) * fx - Math.sin(o.ry) * fz), o]; if (s < d + 1) for (const o of near(a, b)) if (!o.owner && o.y1 > V.y + .5 && o.y0 < V.y + 1.4 && pushOut(o, a, b, body)) return [s - L, 0, null]; }
  return [99, 0, null];
};
const holds = V => SPEC[V.k].grip || 1, paceOf = (P, gr = 1) => { // the fastest they can take each point of a line and still get round what comes after it
  const n = P.length, v = Array(n).fill(99); for (let k = 1; k < n - 1; k++) { const a = P[Math.max(0, k - 2)], b = P[k], e = P[Math.min(n - 1, k + 2)], w = Math.abs(off(Math.atan2(e[1] - b[1], e[0] - b[0]), Math.atan2(b[1] - a[1], b[0] - a[0]))), l = (Math.hypot(b[0] - a[0], b[1] - a[1]) + Math.hypot(e[0] - b[0], e[1] - b[1])) / 2; if (l > .5) v[k] = Math.sqrt(Math.max(36, FUZZ.corner * gr * l / Math.max(w, .005))); }
  for (let k = n - 2; k >= 0; k--) v[k] = Math.min(v[k], Math.sqrt(v[k + 1] ** 2 + 2 * FUZZ.brake * gr * Math.hypot(P[k + 1][0] - P[k][0], P[k + 1][1] - P[k][1]))); return v;
};
const turnTo = (V, x, z, ry, f, px, pz) => { const e = off(Math.atan2(-(pz - z), px - x), ry), d = Math.max(3, Math.hypot(px - x, pz - z)), v = Math.max(2, f), gr = holds(V), can = Math.min(v * .68 / (V.len * .62), 12.5 * gr / v, SPEC[V.k].turn || 1.9); return [clamp(Math.abs(e) > 1.57 ? Math.sign(e) : 2 * Math.sin(e) / d * v / can, -1, 1), Math.max(6, Math.abs(e) > 1.57 ? 0 : Math.sqrt(FUZZ.corner * gr * d / Math.max(.02, 2 * Math.abs(Math.sin(e))))), e]; }; // which way to turn the wheel, the fastest it'll make that turn, and how far round it is
const helm = (V, x, z, vt, flat) => { // steer for a point and hold a speed; flat: foot to the floor until it's reached
  const v = Math.abs(V.f), [steer, most, e] = turnTo(V, V.x, V.z, V.ry, v, x, z); if (flat) vt = Math.min(vt, most); else if (Math.abs(e) > 1.3) vt = Math.min(vt, 6);
  return { go: flat ? V.f < vt - .2 ? 1 : V.f > vt + 1.2 ? -1 : 0 : clamp((vt - V.f) * (V.f > vt ? .35 : .6), -1, 1), steer, hand: Math.abs(e) > 1.1 && v > 9 };
};
// ---- thinking ahead: they try a few ways in their head, and take the quickest that doesn't end in a crash
const about = (V, foe) => { // everything near enough to matter over the next moment
  const R = Math.abs(V.f) * FUZZ.look + 16, by = o => Math.abs(o.x - V.x) < R + 25 && Math.abs(o.z - V.z) < R + 25;
  return { foe, movers: [...cars, ...loose, ...drv()].filter(o => o !== V && o !== foe && by(o) && Math.abs((o.y || 0) - V.y) < 2).map(o => ({ b: boxOf(o), vx: o.v?.isVector3 ? o.v.x : (o.v || 0) * Math.cos(o.ry), vz: o.v?.isVector3 ? o.v.z : -(o.v || 0) * Math.sin(o.ry) })), folk: peds.filter(p => !p.rag && Math.abs(p.x - V.x) < R && Math.abs(p.z - V.z) < R && Math.abs((p.y || 0) - V.y) < 2) };
};
const tryWay = (V, w, aim, o, how) => { // drive it in your head: [how bad it is, seconds until it hits something]
  const S = SPEC[V.k], nose = V.len / 2 - .55, B = S.w / 2 + .28, T = FUZZ.look, f0 = Math.max(0, V.f), rider = { x: 0, z: 0, y: V.y, len: V.len }, skip = new Set(), once = new Set(); let x = V.x, z = V.z, ry = V.ry, f = f0, st = V.st || 0, bad = Math.abs(o) * 1.1 + (how ? 6 + how * 9 : 0), go = aim(o);
  for (let t = 0, n = 0; t < T; n++) {
    const dt = clamp(1.2 / Math.max(f, 1), .035, .12), q = go(t, x, z), [s, most] = turnTo(V, x, z, ry, f, q[0], q[1]), vt = Math.min(most, how ? how > 1 ? 0 : Math.max(4, f0 * .55) : q[2] ?? 99); if (q[3] < 3.2) return [bad, 99]; // got you
    if (n) { st = lerp(st, s, 1 - Math.exp(-dt * 7)); f = f > vt ? Math.max(vt, f - 17 * (S.grip || 1) * dt) : Math.min(vt, f + S.acc * Math.max(0, 1 - f / S.top) * dt); ry += st * Math.min(f * .68 / (V.len * .62), 12.5 * (S.grip || 1) / Math.max(f, 1), S.turn || 1.9) * dt; x += Math.cos(ry) * f * dt; z -= Math.sin(ry) * f * dt; t += dt; }
    const px = x + Math.cos(ry) * nose, pz = z - Math.sin(ry) * nose, hit = v => [bad + 100 + 250 * (1 - t / T) + 5 * v, t];
    for (const b of near(px, pz)) { if (skip.has(b) || b.y1 < V.y + .45 || b.y0 > V.y + 1.4 || !pushOut(b, px, pz, B)) continue; if (b.ramp) { rider.x = px; rider.z = pz; if (riding(rider, b.ramp)) continue; } if (!n || b.owner && b.owner === w.foe) { skip.add(b); continue; } if ((b.body || b.prop && f > 8 || b.give && f > Math.max(8, b.give * 1.1))) { skip.add(b); bad += 14; continue; } return hit(f); }
    if (V.y < 1.5 && n && !dry(px, pz)) return hit(f + 12);
    for (const m of w.movers) { const a = px - m.vx * t, b = pz - m.vz * t; if (Math.abs(a - m.b.x) > 9 || Math.abs(b - m.b.z) > 9 || skip.has(m) || !pushOut(m.b, a, b, B)) continue; if (!n) { skip.add(m); continue; } return hit(Math.hypot(Math.cos(ry) * f - m.vx, -Math.sin(ry) * f - m.vz)); }
    for (const p of w.folk) if (!once.has(p)) { const a = p.x + Math.sin(p.ry) * (p.sp || 0) * t - px, b = p.z + Math.cos(p.ry) * (p.sp || 0) * t - pz; if (a * a + b * b < 1.7) { once.add(p); bad += 35; } }
  } return [bad, 99];
};
const WAYS = [0, -1.7, 1.7, -3.4, 3.4, -5.5, 5.5, -8.5, 8.5];
const pickWay = (V, u, foe, aims) => { // aims: ways of going about it, best first. A plan is made ten times a second
  if (T0 < (u.look || 0) && u.plan) return; u.look = T0 + .1; const w = about(V, foe); let best = 1e9, r = null; const go = (k, o, how) => { const [c, t] = tryWay(V, w, aims[k], o, how), s = c + k * 5 + Math.abs(o - (u.plan?.o || 0)) * .5; if (s < best) { best = s; r = { k, o, how, hits: t, f: V.f }; } };
  for (let k = 0; k < aims.length && best > 90; k++) for (const o of WAYS) { go(k, o, 0); if (best < Math.abs(o) * 1.1 + k * 5) break; } if (best > 90) for (let k = 0; k < aims.length; k++) for (const how of V.f < 5 ? [1] : [1, 2]) for (const o of WAYS) go(k, o, how); u.plan = r; r.bad = best > 90; u.kn = Math.min(u.plan.k, aims.length - 1);
};
const steerWay = (V, u, aims) => { const p = u.plan, q = aims[Math.min(p.k, aims.length - 1)](p.o)(0, V.x, V.z), vt = p.how ? p.how > 1 ? 0 : Math.max(4, p.f * .55) : q[2] ?? 99; return helm(V, q[0], q[1], vt, true); };
const lineAim = (V, P, sp, i, cap = 99) => o => { // following a line, so far to one side of it
  let j = Math.min(P.length - 1, i + 1), a = j; return (t, x, z) => { const L = clamp(5 + Math.abs(V.f) * .45, 6, 22); while (j < P.length - 1 && (Math.hypot(P[j][0] - x, P[j][1] - z) < L || (x - P[j][0]) * (P[j + 1][0] - P[j][0]) + (z - P[j][1]) * (P[j + 1][1] - P[j][1]) > 0)) j++; while (a < j && (x - P[a][0]) * (P[a][0] - P[a - 1][0]) + (z - P[a][1]) * (P[a][1] - P[a - 1][1]) > 0) a++;
    const p = P[j], q = P[Math.max(0, j - 1)], l = Math.hypot(p[0] - q[0], p[1] - q[1]) || 1; return [p[0] + (p[1] - q[1]) / l * o, p[1] - (p[0] - q[0]) / l * o, Math.min(cap, Math.sqrt(sp[a] ** 2 + 2 * FUZZ.brake * holds(V) * Math.hypot(P[a][0] - x, P[a][1] - z)))]; }; };
const backOut = V => { // which way to reverse: the one with most room, that turns it round best
  let best = -1e9, r = 0; for (const s of [0, -1, 1]) { let x = V.x, z = V.z, ry = V.ry, f = 0, d = 0; for (let t = 0; t < 1.3; t += .1) { f = Math.min(6, f + .6); ry -= s * Math.min(f * .68 / (V.len * .62), 1.9) * .1; x -= Math.cos(ry) * f * .1; z += Math.sin(ry) * f * .1; const a = x - Math.cos(ry) * (V.len / 2 - .6), b = z + Math.sin(ry) * (V.len / 2 - .6); if (!dry(a, b) || near(a, b).some(q => q.y1 > V.y + .45 && q.y0 < V.y + 1.4 && !q.ramp && pushOut(q, a, b, 1)) || [...cars, ...loose, ...drv()].some(o => o !== V && Math.abs(o.x - a) < 8 && Math.abs(o.z - b) < 8 && pushOut(boxOf(o), a, b, 1))) break; d += f * .1; } const v = d + (s ? .6 : 0) + Math.random() * .5; if (v > best) { best = v; r = s; } } return [r, best];
};
// ---- working out where you're going
const guess = (c, D) => { // where you'd be that far on, if you keep to the road and go as straight as you can
  const t = c.o.car, w = t && nearRoad(t.x, t.z, t.y, Math.atan2(-(c.vz || 0), c.vx || 0)); if (!w || w.d > 14) return null; let { e, s } = w, q = G.lane(e, 0, s, 0), d = q[2] * (c.vx || 0) + q[3] * (c.vz || 0) >= 0 ? 0 : 1, at = d ? e.len - s : s;
  for (let k = 0; k < 14; k++) { if (at + D <= e.len) { q = G.lane(e, d, at + D, 0); return { x: q[0], z: q[1], y: t.y }; } D -= e.len - at; q = G.lane(e, d, e.len - .5, 0); const n = d ? e.a : e.b; let b = -.3, r = null; for (const a of n.arms) { if (a.e === e || a.e.one && a.dir) continue; const g = G.lane(a.e, a.dir, Math.min(8, a.e.len / 2), 0), l = q[2] * g[2] + q[3] * g[3]; if (l > b) { b = l; r = a; } } if (!r) return { x: q[0], z: q[1], y: t.y }; e = r.e; d = r.dir; at = 0; }
  return null;
};
const cutOff = (V, u, c, tv) => { // somewhere on your road it can get to before you do
  if (tv < 7) return null; for (const s of [3, 5, 8]) { const g = guess(c, tv * s); if (!g) return null; const r = route(V, g); if (r && r[0] / 21 < s + .6) return g; } return null;
};
const along = 0, trackRide = (V, u, vmax, end) => { // along the planned way
  const t = u.track; if (!t || t.P.length < 2) return { go: V.f > .3 ? -1 : 0, steer: 0, hand: true }; const { P, c } = t; while (t.i < P.length - 2 && (V.x - P[t.i + 1][0]) * (P[t.i + 1][0] - P[t.i][0]) + (V.z - P[t.i + 1][1]) * (P[t.i + 1][1] - P[t.i][1]) > -1) t.i++;
  const v = Math.abs(V.f), first = Math.hypot(P[t.i + 1][0] - V.x, P[t.i + 1][1] - V.z); u.togo = first + c.at(-1) - c[t.i + 1]; let vt = Math.min(vmax, Math.sqrt(t.v[t.i + 1] ** 2 + 2 * FUZZ.brake * holds(V) * Math.max(0, first - 3))); if (end) vt = Math.min(vt, Math.sqrt(Math.max(0, 9 * (u.togo - end))));
  if (!u.calm) { const aims = [lineAim(V, P, t.v, t.i, vt < vmax && end ? vt : vmax)]; pickWay(V, u, null, aims); return steerWay(V, u, aims); }
  const L = clamp(5 + v * .5, 6, 24); let j = t.i + 1; while (j < P.length - 1 && first + c[j] - c[t.i + 1] < L) j++; const p = P[j], q = P[j - 1], l = Math.hypot(p[0] - q[0], p[1] - q[1]) || 1, fx = (p[0] - q[0]) / l, fz = (p[1] - q[1]) / l;
  if (T0 > (u.look || 0)) { u.look = T0 + .1; u.gap = ahead4(V, p[0], p[1]); } if (u.gap && u.gap[0] < 99) vt = Math.min(vt, Math.max(0, u.gap[1]) + Math.sqrt(12 * Math.max(0, u.gap[0] - 2.5))); if (peds.some(o => { const a = (o.x - V.x) * fx + (o.z - V.z) * fz; return !o.cop && a > 0 && a < 4 + v * v / 10 + V.len / 2 && Math.abs((o.x - V.x) * fz - (o.z - V.z) * fx) < 1.4; })) vt = 0;
  return helm(V, p[0], p[1], vt);
};
const goalFor = (u, to, every = 1, o = 0) => { // a new plan only when they've moved or the car has come off its line
  const t = u.track; if (T0 < (u.planAt || 0) && t) return; u.planAt = T0 + every * (.8 + Math.random() * .4); if (t && Math.hypot(t.to[0] - to.x, t.to[1] - to.z) < 12 && !u.back) { const p = t.P[t.i], q = t.P[Math.min(t.i + 1, t.P.length - 1)], dx = q[0] - p[0], dz = q[1] - p[1], k = clamp(((u.V.x - p[0]) * dx + (u.V.z - p[1]) * dz) / (dx * dx + dz * dz || 1), 0, 1); if (Math.hypot(p[0] + dx * k - u.V.x, p[1] + dz * k - u.V.z) < 9) return; }
  const r = route(u.V, to); if (r) { u.track = trackOf(r, o, holds(u.V)); u.track.to = [to.x, to.z]; u.back = 0; } };
const trailOf = (V, c) => { // the way you went, from where this car has got to
  const l = c.crumbs; let k = -1, b = 14; for (let i = l.length - 1; i >= 0; i--) { const d = Math.hypot(l[i][0] - V.x, l[i][1] - V.z); if (d < b && Math.abs((l[i][2] || 0) - V.y) < 2) { b = d; k = i; } } if (k < 0 || k > l.length - 2) return null; const n = l[k + 1], P = [[V.x, V.z], ...((n[0] - l[k][0]) * (V.x - l[k][0]) + (n[1] - l[k][1]) * (V.z - l[k][1]) > 0 ? [] : [l[k]]), ...l.slice(k + 1)]; return P.length > 1 ? P : null;
};
const paceFrom = (P, V) => [99, ...paceOf(P.slice(1), holds(V))]; // joining the line isn't a bend in it
const hunt = (V, u, o, r, tv) => { // it can see you: straight at you by the quickest clear way, or the way you went, and hit you where it hurts
  const c = u.c, foe = o.car, cx = c.vx || 0, cz = c.vz || 0, F = tv > 2.5 ? [cx / tv, cz / tv] : [Math.cos(foe.ry), -Math.sin(foe.ry)], [fx, fz] = F, dx = V.x - foe.x, dz = V.z - foe.z, a = dx * fx + dz * fz, b = -dx * fz + dz * fx, v = Math.abs(V.f), L = foe.len / 2, same = Math.cos(V.ry) * fx - Math.sin(V.ry) * fz; // a: how far in front of you it is, b: how far to the side
  let ax = 0, az = 0, cap = 99; const put = (f, s) => { ax = fx * f - fz * s; az = fz * f + fx * s; };
  if (tv < 2.5) { const w = fuzz.units.filter(q => q.c === c && q.V && q.crew).indexOf(u) % 2; put((w ? 1 : -1) * (L + 2.6), 0); cap = Math.sqrt(Math.max(0, 14 * (r - 6.2))); } // stopped: one at your nose and one at your tail
  else if (same < -.35 && a > 0) cap = Math.max(FUZZ.block, 0); // meeting you head on
  else if (a > L + 1) { put(clamp(a, 6, 14), b * .4); cap = Math.max(3, tv - 8); } // got in front: slow up and block the way
  else { if (a < -L - 16 || u.swing === undefined) u.swing = Math.abs(b) > .7 ? Math.sign(b) : u.swing || (Math.random() < .5 ? 1 : -1); const close = a > -L - 5 && Math.abs(b) < 5; // come up to your back corner, then across it
    if (close) { u.hitBy ||= T0 + 1.5; if (T0 > u.hitBy) { u.ease = T0 + FUZZ.back; u.hitBy = 0; u.swing = -u.swing; } } else u.hitBy = 0; if (T0 < (u.ease || 0)) { put(2, u.swing * 1.5); cap = Math.max(4, tv - 7); } else if (v > tv + 5) put(0, u.swing * .35); /* coming in fast: hit it square */ else if (close) put(1.2, -u.swing * .7); else if (same > .5) put(-L * .6, u.swing * .9); }
  const lead = tv > 2.5 && T0 >= (u.ease || 0) ? clamp(r / Math.max(9, v), 0, 1.3) : .15, straight = q => { const l = r || 1, nx = -dz / l, nz = dx / l; return (t, x, z) => { const h = t + clamp(lead - t, 0, 1.3), gx = foe.x + cx * h + ax, gz = foe.z + cz * h + az, k = Math.min(1, r / 14); return [gx + nx * q * k, gz + nz * q * k, cap, Math.hypot(foe.x + cx * t - x, foe.z + cz * t - z)]; }; };
  const aims = [straight], P = r > 9 && tv > 2.5 && same > -.2 && trailOf(V, c); if (P) aims.push(lineAim(V, P, paceFrom(P, V), 0)); if (r < 7) { u.plan = null; return helm(V, foe.x + cx * lead + ax, foe.z + cz * lead + az, cap, tv > 2.5); } pickWay(V, u, foe, aims); return steerWay(V, u, aims);
};
const aiDrive = (V, dt) => { // what the officer at the wheel does this frame
  const u = V.ai, c = u.c, o = c?.o, v = Math.abs(V.f); let d = null; u.calm = false;
  if (u.role === 'chase' && o) {
    const t = o.car && !o.act ? o.car : o, know = T0 - c.seenAt < FUZZ.radio, x = know ? t.x : c.last.x, z = know ? t.z : c.last.z, r = Math.hypot(x - V.x, z - V.z), tv = o.car ? Math.hypot(c.vx || 0, c.vz || 0) : 0; if (T0 > (u.peek || 0)) { u.peek = T0 + .2; u.clear = know && r < FUZZ.sight && Math.abs((t.y || 0) - V.y) < 2 && sightline(V.x, V.z, x, z, 2.5) && [.3, .6].every(k => dry(lerp(V.x, x, k), lerp(V.z, z, k))); }
    if (u.clear) { u.track = null; if (o.car && (tv > 2.5 || r > 8.5) && !(v < .8 && tv < 1 && r < 17 && T0 - (u.nearAt ||= T0) > 1)) { d = hunt(V, u, o, r, tv); if (v > 1) u.nearAt = 0; }
      else { if (r < 17) u.pull = T0 + 2; d = helm(V, x, z, o.car || T0 < (u.pull || 0) ? 0 : 7 + Math.sqrt(11 * Math.max(0, r - 15))); if (v < 1.2 && r < 24) u.halt = true; } }
    else { const P = know && o.car && !u.flank && Math.abs((t.y || 0) - V.y) < 6 && trailOf(V, c); if (P) { u.track = null; const aims = [lineAim(V, P, paceFrom(P, V), 0)]; pickWay(V, u, null, aims); d = steerWay(V, u, aims); }
      else { if (T0 > (u.cutAt || 0)) { u.cutAt = T0 + 1; u.cut = know && o.car ? cutOff(V, u, c, tv) : null; } const g = know ? u.cut || { x, z, y: t.y } : c.hunch || { x, z, y: t.y }; goalFor(u, g, .9); d = trackRide(V, u, 99, know ? 0 : 6); if (!know && u.togo < 9) u.role = 'cast'; } }
  } else if (u.role === 'answer') { goalFor(u, c.at, u.track ? 1 : 0, .6); const t = c.eta - T0; d = trackRide(V, u, t > 0 ? clamp((u.togo ?? FUZZ.from) / Math.max(t - .8, .6), 11, 30) : 30, 3); if (u.togo < 5.5 && v < 1.5 || u.togo < 24 && v < .5 && T0 - (u.slowAt ||= T0) > 2.5) u.halt = true; else if (v > 1) u.slowAt = 0; }
  else if (u.role === 'cruise' || u.role === 'cast' || u.role === 'leave') { // round the nearby streets, or away
    u.calm = u.role !== 'cast'; if (!u.track || u.togo < 14) { const m = u.role === 'leave' ? null : u.role === 'cast' ? c.last : c.at; let q = null, b = 1e9; for (let k = 0; k < 9; k++) { const n = G.nodes[Math.random() * G.nodes.length | 0], a = m ? Math.hypot(n.x - m.x, n.z - m.z) : -farOff(n.x, n.z), s = m ? Math.abs(a - 110) : a; if (s < b) { b = s; q = n; } } u.track = null; u.planAt = 0; if (q) goalFor(u, q); }
    d = trackRide(V, u, u.calm ? 9.5 : FUZZ.cast, 0);
  }
  if (!d) return { go: V.f > .4 ? -1 : V.f < -.4 ? 1 : 0, steer: 0, hand: true };
  // backing out when it has got itself stuck
  if (T0 < (u.back || 0)) return { go: -.9, steer: -(u.was || 0), hand: false }; u.jam = v < .9 && d.go > .3 || v < 4 && !u.calm && u.plan?.bad && u.plan.hits < .8 && !u.halt ? (u.jam || 0) + dt : 0; if (u.jam > (u.calm ? 1.1 : .35)) { u.jam = 0; const [w, m] = backOut(V); u.back = T0 + clamp(.45 + m * .2, .5, 1.4); u.was = -w; u.plan = null; u.jams = (u.jams || 0) + 1; u.planAt = 0; } if (v > 7) u.jams = 0; return d;
};
// ---- cars and crews
const patrolCar = (c, role, spot, kind = COP) => { // put one on a street out of sight, facing the way it's going
  const [x, z, ry, y] = spot, V = makeRide(kind, '#f6f5f1', x, z, ry); if (y > 1) V.y = y; upright(V); V.v.copy(V.F).multiplyScalar(role === 'cruise' ? 8 : 13); const u = { V, c, role, out: [], crew: 2, since: T0 }; V.ai = u; letGo(V); fuzz.units.push(u); return u;
};
const spotFor = (to, lo, hi, want, ahead, byRoad) => { // somewhere on the streets lo to hi metres from there, that nobody can see
  let best = 1e9, r = null; const l = waysAll().filter(({ b }) => Math.hypot(Math.max(0, b[0] - to.x, to.x - b[2]), Math.max(0, b[1] - to.z, to.z - b[3])) < hi); for (let k = 0; k < 90 && l.length && !(byRoad && best < 12); k++) { const { e } = l[Math.random() * l.length | 0]; if (e.one || e.len < 20) continue; const d = Math.random() * 2 | 0, q = G.lane(e, d, lerp(e.trim[d] + 4, e.len - e.trim[1 - d] - 4, Math.random()), e.off || 2), a = Math.hypot(q[0] - to.x, q[1] - to.z); if (a < lo || a > hi || farOff(q[0], q[1]) < 75 || !unseen(q[0], q[1])) continue;
    if ([...cars, ...left, ...loose, ...drv()].some(o => Math.hypot(o.x - q[0], o.z - q[1]) < 9)) continue; const w = byRoad ? (r => r ? r[0] / 14 + r[1].length * 1.1 : 99)(route({ x: q[0], z: q[1], ry: Math.atan2(-q[3], q[2]) }, to)) : a, s = Math.abs(w - want) * (byRoad ? 15 : 1) + (q[2] * (to.x - q[0]) + q[3] * (to.z - q[1]) < 0 ? 60 : 0) - (ahead ? ((q[0] - to.x) * ahead.x + (q[1] - to.z) * ahead.z) / a * 50 : 0); if (s < best) { best = s; r = [q[0], q[1], Math.atan2(-q[3], q[2]), 0]; } } return r;
};
const deploy = (u, job) => { // both of them get out
  const V = u.V; if (!V || !u.crew) return; const i = loose.indexOf(V); if (i >= 0) { loose.splice(i, 1); if (V.U.y > .9 && V.y < .4) upright(V); park(V); }
  for (let n = u.crew; n--;) { let p = null, far = -1; for (const q of peds) { if (q.cop || q.call || q.foe || q.rag || q.mood?.k === 'await') continue; const r = farOff(q.x, q.z); if (r > far) { far = r; p = q; } } if (!p) break;
    let s = n ? -1 : 1, q = null; for (const k of [s, -s]) { const [a, b] = [.3 - (k !== s ? 1.3 : 0), k * (SPEC[V.k].w / 2 + .5)], w = toW(V, a, b); q = [w[0], w[2]]; if (clearAt(q[0], q[1], Math.max(0, V.y))) { s = k; break; } }
    Object.assign(p, { x: q[0], z: q[1], y: 0, sp: 0, va: 0, vy: 0, flee: 0, trail: null, arc: null, cross: false, wait: false, low: 0, foe: false, brave: false, hp: undefined, hurt: null, fright: null, fear: null, alarm: null, mull: null, mem: null, mems: null, vs: null, away: null, eye: null, says: null, call: null, aid: null, ry: faceW(V, 0, s), mood: { k: 'cop' }, cop: { u, job, n, at: T0 } }); const e = nearRoad(q[0], q[1])?.e; if (e) { p.e = e; p.d = 0; p.side = 0; p.lat = -1; p.s = e.len / 2; } copDress(p, true); u.out.push(p); }
  doorTo(V, 1, 1); u.doorAt = T0 + 1.3; u.crew = 0; u.role = 'parked'; u.halt = false; u.track = null;
};
const driveOff = (u, role) => { const V = u.V, i = left.indexOf(V); if (i >= 0) { left.splice(i, 1); if (V.b) unsolid(V.b); V.b = null; letGo(V); } u.crew = 2; u.role = role; u.track = null; u.planAt = 0; u.back = 0; u.halt = false; };
const jobs = (u, job) => { for (const p of u.out) if (p.cop.job !== job) Object.assign(p.cop, { job, to: null, at: T0 }); };
const unitGone = (u, scrapIt) => { for (const p of [...u.out]) { if (scrapIt) { copOff(p); dropPed(p, 130); } else p.cop.job = 'off'; } const V = u.V; if (V) { V.ai = null; for (const l of [loose, left]) { const i = l.indexOf(V); if (i >= 0 && scrapIt) { l.splice(i, 1); if (V.b) unsolid(V.b); scrap(V); } } } u.V = null; };
const hidden = V => { // no part of it is on anyone's screen. Players on other computers could be looking any way, so for them it has to be behind something
  cam.updateMatrixWorld(); const p = cam.position, e = cam.matrixWorld.elements, wide = 1.2 / cam.projectionMatrix.elements[0], L = V.len / 2, w = SPEC[V.k].w / 2, c = Math.cos(V.ry), s = Math.sin(V.ry), pts = [[0, 0], [L, w], [L, -w], [-L, w], [-L, -w]].map(([a, b]) => [V.x + c * a + s * b, V.z - s * a + c * b]);
  const wall = (x0, y0, z0, x, z) => { const d = Math.hypot(x - x0, z - z0); if (d > 500) return true; for (let k = 2; k < d - 3; k += 2) { const a = lerp(x0, x, k / d), b = lerp(z0, z, k / d), y = lerp(y0, 1.6, k / d); if (near(a, b).some(q => q.w > 2 && q.d > 2 && !q.owner && q.y0 < 1 && q.y1 > y && pushOut(q, a, b, .05))) return true; } return false; };
  return pts.every(([x, z]) => { const dx = x - p.x, dz = z - p.z, d = Math.hypot(dx, dz), front = -(dx * e[8] + dz * e[10]); return d > 25 && (front < -2 || Math.abs(dx * e[0] + dz * e[2]) > wide * front + 2) || wall(p.x, p.y, p.z, x, z); }) && mates.every(m => pts.every(([x, z]) => wall(m.x, (m.y || 0) + 2, m.z, x, z)));
};
const clearWrecks = () => { // a police car that's done for goes once nobody can see it
  for (const l of [left, loose]) for (const V of [...l]) { if (!isCop(V.k) || V.ai?.crew || !(V.wreck || V.hp <= 0) || farOff(V.x, V.z) < 25 || !hidden(V)) { V.hidFor = 0; continue; } V.hidFor = (V.hidFor || 0) + .25; if (V.hidFor < 1) continue;
    const u = fuzz.units.find(u => u.V === V); if (u) { u.V = null; V.ai = null; } l.splice(l.indexOf(V), 1); if (V.b) unsolid(V.b); scrap(V); } };
const bringUp = (c, live, o, dt) => { // as many as there can be are after you: the one at the back comes round on another street
  let far = null, b = 0; for (const u of live) { const d = Math.hypot(u.V.x - o.x, u.V.z - o.z), gain = ((u.dWas ?? d) - d) / (dt || 1); u.dWas = d; u.lag = d > FUZZ.rear && gain < 4 ? (u.lag || 0) + dt : 0; if (u.lag > FUZZ.lag && d > b) { b = d; far = u; } }
  if (!far || T0 < (c.swapAt || 0) || T0 - c.seenAt > FUZZ.radio || !hidden(far.V) || far.out.some(p => !unseen(p.x, p.z))) return; c.swapAt = T0 + .5;
  const v = Math.hypot(c.vx || 0, c.vz || 0), a = Math.atan2(c.vz || 0, c.vx || 0) + [0, 1.3, -1.3][c.side = ((c.side ?? -1) + 1) % 3], s = spotFor(o, 80, 190, 100, v > 2 ? { x: Math.cos(a), z: Math.sin(a) } : null); if (!s || Math.hypot(s[0] - o.x, s[1] - o.z) > b - 10) return;
  const k = far.V.k; unitGone(far, true); patrolCar(c, 'chase', s, k); c.swapAt = T0 + FUZZ.swap; c.swaps = (c.swaps || 0) + 1;
};
// ---- officers on foot
const spotNear = (p, m, a, b) => { for (let k = 0; k < 10; k++) { const t = Math.random() * PI * 2, r = lerp(a, b, Math.random()), x = m.x + Math.sin(t) * r, z = m.z + Math.cos(t) * r; if (roadY(x, z) > -.05 && dry(x, z) && stepFree(p, x, z) && sightline(p.x, p.z, x, z)) return [x, z]; } return null; };
const copMind = (p, dt) => {
  const k = p.cop, u = k.u, c = u.c, V = u.V; p.pace = 0; p.flee = 0; p.fear = p.fright = p.mull = null; if (p.mood?.k !== 'cop') p.mood = { k: 'cop' }; bodyOf(p).pose = null; if (p.low) bend(p, dt, 0);
  const to = (x, z, v, near) => { const d = Math.hypot(x - p.x, z - p.z); if (d <= near) { p.mood.stuck = 0; return null; } if (k.by && T0 < k.by[2]) { x = k.by[0]; z = k.by[1]; } else if ((p.mood.stuck || 0) > .9) { const q = spotNear(p, p, 2, 6); p.mood.stuck = 0; if (q) k.by = [q[0], q[1], T0 + 1.2]; } p.pace = v; return headFor(p, x, z, dt); };
  if (k.job === 'off' || k.job === 'board' && !V) { // no car to go back to: walk away, and be gone once nobody's looking
    if (!k.off) { k.off = true; rejoin(p); } if (farOff(p.x, p.z) > 30 && unseen(p.x, p.z)) { copOff(p); dropPed(p, 130); return NOWHERE; } p.mood = null; return think(p, dt); } k.off = false;
  if (k.job === 'board') { const w = toW(V, .3, (k.n ? -1 : 1) * (SPEC[V.k].w / 2 + .5)); const g = to(w[0], w[2], c?.chase ? 5.8 : 2, 1.1); if (g && T0 - k.at < 25) return g; doorTo(V, 1, 1, 3); u.doorAt = T0 + .5; copOff(p); dropPed(p, 130); return NOWHERE; }
  if (!c) { k.job = 'board'; return NOWHERE; } const o = c.o, t = o.car || o;
  if (k.job === 'chase') {
    const d = Math.hypot(t.x - p.x, t.z - p.z), lv = Math.abs((t.y || 0) - (p.y || 0)) < 1.6; if (T0 > (k.shout || 0) && d < 26) { k.shout = T0 + 4 + Math.random() * 3; speak(p, 'halt'); } if (T0 > (k.look || 0)) { k.look = T0 + .25; k.clear = lv && sightline(p.x, p.z, t.x, t.z, o.car ? 2.5 : 0); if (!k.clear) k.crumb = [...c.crumbs].reverse().find(q => Math.hypot(q[0] - p.x, q[1] - p.z) > 1 && sightline(p.x, p.z, q[0], q[1])); }
    if (o.car) { const q = pushOut(boxOf(o.car), p.x, p.z, 1); if (q && lv) { face(p, t.x, t.z, dt, 10); if (Math.hypot(c.vx || 0, c.vz || 0) < 1.6) { if (c.held !== T0) c.grab += dt / FUZZ.drag; c.held = T0; bodyOf(p).seen = T0; p.br.pose = 'shake'; } return NOWHERE; } }
    else if (d < 1.25 && lv) { if (c.held !== T0) c.grab += dt / FUZZ.grab; c.held = T0; face(p, t.x, t.z, dt, 12); if (d > .75) { p.pace = FUZZ.run; return [(t.x - p.x) / d, (t.z - p.z) / d, d - .7, true]; } return NOWHERE; }
    if (k.clear && d < 3.2 && !o.car) { p.pace = FUZZ.run; return [(t.x - p.x) / d, (t.z - p.z) / d, d, true]; } const q = k.clear ? [t.x, t.z] : k.crumb || [c.last.x, c.last.z], g = to(q[0], q[1], FUZZ.run, 1); if (g) return g; k.job = 'search'; return NOWHERE;
  }
  if (k.job === 'chat') { // a word with whoever rang
    const b = c.by, ok = b && b.mood?.k === 'await' && b.mood.c === c && !b.rag; if (!ok) { const g = to(c.at.x, c.at.z, 2.2, 3); if (g && T0 - k.at < 14) return g; if (!c.talked) { c.talked = T0; } return NOWHERE; }
    const a = Math.atan2(p.x - b.x, p.z - b.z), g = to(b.x + Math.sin(a + (k.n ? .55 : 0)) * 1.25, b.z + Math.cos(a + (k.n ? .55 : 0)) * 1.25, 2.4, Math.hypot(p.x - b.x, p.z - b.z) < 1.7 ? 9 : .5); if (g) return g; face(p, b.x, b.z, dt, 6); if (!k.n || !u.out.some(q => !q.cop.n)) { c.chat = (c.chat || 0) + dt; b.mood.to = p; const n = Math.floor(c.chat / 2.7); if (n !== c.line) { c.line = n; if (n < 4) speak(n % 2 ? b : p, n % 2 ? 'tell' : 'ask'); else c.talked = T0; } } return NOWHERE;
  }
  // looking about: briskly while it's fresh, then just keeping an eye on the place
  const hot = k.job === 'search'; if (k.rest > T0) { p.ry += Math.sin((T0 + k.n * 2) * 1.3) * dt * .9; return NOWHERE; } if (!k.to) { k.to = spotNear(p, hot ? c.last || c.at : c.at, 3, hot ? 32 : 20) || spotNear(p, p, 4, 14); k.at = T0; if (!k.to) { k.rest = T0 + 1; return NOWHERE; } }
  const g = to(k.to[0], k.to[1], hot ? 2.7 : 1.35, .8); if (g && T0 - k.at < 16) return g; k.to = null; k.rest = T0 + (hot ? .6 + Math.random() * 1.2 : 2 + Math.random() * 5); return NOWHERE;
};
const awaiting = (p, m, dt) => { // the one who rang, waiting for them
  const c = m.c, o = c.o; p.pace = 0; if (!fuzz.cases.includes(c) || c.talked || T0 > m.until) { p.mood = null; rejoin(p); return null; } if (!c.chat && onFoot(o) && Math.hypot(o.x - p.x, o.z - p.z) < 7 && sightline(p.x, p.z, o.x, o.z)) { p.mood = offYouGo(p, o); return null; } // you've come back for them
  if (m.to && !m.to.rag) face(p, m.to.x, m.to.z, dt, 5); else p.ry += Math.sin(T0 * 1.1) * dt * .8; return NOWHERE;
};
// ---- the whole thing, for each player they're after
const callCops = (o, at, by, k) => { let c = fuzz.cases.find(c => c.o === o); if (c && c.chase) return c; if (!c) fuzz.cases.push(c = { o, units: 0 }); Object.assign(c, { at: { x: at.x, z: at.z, y: 0 }, k, by, last: { x: o.x, z: o.z }, state: 'coming', eta: T0 + FUZZ.eta, seenAt: -99, crumbs: [], grab: 0, chat: 0, line: -1, talked: 0, until: 0, chase: false, nextAt: 0 }); const u = fuzz.units.find(u => u.c === c && u.V && u.role !== 'leave' && u.crew); if (u) { u.role = 'answer'; u.track = null; } for (const q of fuzz.units) if (q.c === c && q.out.length) jobs(q, 'board'); return c; };
const spotted = (c, quiet) => { const o = c.o; if (!c.chase) { c.chase = true; c.state = 'chase'; c.grab = 0; c.nextAt = T0 + 5; if (!quiet) tellThem(o, 'The police have spotted you!'); } c.seenAt = T0; c.last = { x: o.x, z: o.z, y: o.y }; };
const copSaw = (p, o, k) => { // an officer sees you do something, or you hit one
  if (!o || !p.cop) return; let c = fuzz.cases.find(c => c.o === o); if (!c) { c = callCops(o, p, null, k); c.state = 'chase'; } const u = p.cop.u; if (u.c !== c && !u.c?.chase) u.c = c; spotted(c); };
const outrage = (k, o, x, z) => { // something else you've done while they're already after you: it goes out on the radio
  const c = !net.guest && o.who && fuzz.cases.find(c => c.o === o.who), h = FUZZ.heat[k], v = o.victim; if (!c?.chase || !h || k === 'runover' && !o.mine || k === 'assault' && (!v || T0 - (v.sinAt ?? -99) < 10)) return; if (v) v.sinAt = T0;
  const top = FUZZ.crowd[0]; c.heat = Math.min(top, (c.heat || 0) + h); c.hot = { x, z }; c.sinAt = T0; spotted(c); c.nextAt = Math.min(c.nextAt, T0 + span(FUZZ.rush)); if (T0 > (c.moreAt ?? -99)) { c.moreAt = T0 + 25; tellThem(c.o, 'More police are after you!'); }
};
const nick = c => { const o = c.o; tellThem(o, 'You\'re nicked!'); if (o === me) nabbed(); else tellMate(o, { nab: 1 }); shut(c); };
const nabbed = () => setTimeout(() => jumpTo(() => { Object.assign(me, { x: X(766), y: 0, z: Z(427) + 8.2, yaw: -1.42, pitch: .05, fly: false, ground: true, hp: undefined, hurt: null, safe: [X(766), Z(427) + 8.2] }); setTimeout(() => say('They\'ve let you off with a caution'), 900); }), 900);
const shut = c => { const i = fuzz.cases.indexOf(c); if (i >= 0) fuzz.cases.splice(i, 1); c.o.wanted = null; for (const u of fuzz.units) if (u.c === c) { u.c = null; if (u.out.length) jobs(u, 'board'); else if (u.role !== 'parked') { u.role = 'leave'; u.track = null; } } };
const canSee = c => { // does any of them have you in sight?
  const o = c.o, t = o.car || o; if (o.fly || inYard(o.z) || o === me && (!me.on || ed.on || room.on)) return false; for (const u of fuzz.units) { if (u.c !== c && u.c) continue;
    for (const p of u.out) { if (p.rag || p.cop.job === 'off') continue; const dx = t.x - p.x, dz = t.z - p.z, d = Math.hypot(dx, dz); if (d < FUZZ.eye && (d < 7 || Math.abs(off(Math.atan2(dx, dz), p.ry)) < 1.15) && Math.abs((t.y || 0) - (p.y || 0)) < 6 && sightline(p.x, p.z, t.x, t.z, o.car ? 2.5 : 0)) return true; }
    const V = u.V; if (V && u.crew && u.role !== 'leave' && u.c) { const dx = t.x - V.x, dz = t.z - V.z, d = Math.hypot(dx, dz); if (d < (c.chase ? FUZZ.carEye : FUZZ.passing) && (d < 14 || Math.abs(off(Math.atan2(-dz, dx), V.ry)) < 1.4) && Math.abs((t.y || 0) - V.y) < 6 && sightline(V.x, V.z, t.x, t.z, o.car ? 2.5 : 0)) return true; } } return false;
};
const caseTick = (c, dt) => {
  const o = c.o, mine = fuzz.units.filter(u => u.c === c), from = c.hot || c.at, away = Math.hypot(o.x - from.x, o.z - from.z); if (o !== me && !mates.includes(o)) return shut(c);
  if (dt > 0) { const P = o.car || o, q = c.was; if (q && (T0 - q[2]) > .09) { const n = T0 - q[2], a = (P.x - q[0]) / n, b = (P.z - q[1]) / n; if (Math.hypot(a, b) < 90) { c.vx = lerp(c.vx || 0, a, .6); c.vz = lerp(c.vz || 0, b, .6); } c.was = [P.x, P.z, T0]; } c.was ||= [P.x, P.z, T0]; } // how fast you're really going, whoever's game it is
  if (T0 > (c.look || 0)) { c.look = T0 + .2; if (canSee(c)) spotted(c); if (c.chase && T0 - c.seenAt < FUZZ.radio) { const q = c.crumbs.at(-1); c.last = { x: o.x, z: o.z, y: o.car ? o.car.y : o.y }; if (!q || Math.hypot(q[0] - o.x, q[1] - o.z) > 1.5) { c.crumbs.push([o.x, o.z, o.car ? o.car.y : o.y || 0]); if (c.crumbs.length > 40) c.crumbs.shift(); } } }
  if (c.chase && T0 - c.seenAt < FUZZ.radio) c.hunch = null; else if (c.chase && !c.hunch) c.hunch = guess(c, 60) || { x: c.last.x, z: c.last.z, y: c.last.y };
  if (T0 - (c.held ?? -9) > .15) c.grab = Math.max(0, c.grab - dt * 1.5); if (c.grab >= 1) return nick(c);
  if (c.state === 'coming') { // the first car
    let u = mine.find(u => u.V && u.role !== 'leave' && u.role !== 'cruise'); if (!u && T0 > c.nextAt) { c.nextAt = T0 + .4; const s = spotFor(c.at, 80, 240, FUZZ.eta + .8, null, true); if (s) { u = patrolCar(c, 'answer', s); u.first = true; } }
    if (u?.halt && u.crew) { deploy(u, 'chat'); c.state = 'chat'; } else if (u && !u.crew && !u.out.length && u.role === 'parked') driveOff(u, 'answer'); if (u && T0 > c.eta + 20 && u.crew && unseen(u.V.x, u.V.z) && !(u.togo < 30)) { unitGone(u, true); c.eta = T0 + 8; } return; // got lost: send another
  }
  if (c.state === 'chat' && c.talked) { c.state = 'search'; c.until = T0 + FUZZ.search; for (const u of mine) jobs(u, 'search'); } if (c.state === 'chat' && !mine.some(u => u.out.length)) c.state = 'search', c.until = T0 + FUZZ.search;
  if (c.chase) {
    if (c.heat && T0 - c.sinAt > FUZZ.calm[0]) c.heat = Math.max(0, c.heat - dt / FUZZ.calm[1]); const riding = !!o.car && !o.act, base = riding ? FUZZ.most.find(q => away < q[0])?.[1] || 0 : 2, most = Math.max(base, Math.min(FUZZ.crowd[riding ? 0 : 1], base + Math.ceil(c.heat || 0))), live = mine.filter(u => u.V && u.role !== 'leave');
    for (const u of mine) { if (u.out.length) { const V = u.V, d = V ? Math.min(...u.out.map(p => Math.hypot(p.x - V.x, p.z - V.z))) : 99, r = Math.hypot(o.x - (V || u.out[0]).x, o.z - (V || u.out[0]).z), slow = riding && Math.hypot(c.vx || 0, c.vz || 0) < 2 && u.out.some(p => Math.hypot(p.x - o.x, p.z - o.z) < 14); jobs(u, (riding && !slow || !riding && r > 70 && !u.out.some(p => Math.hypot(p.x - o.x, p.z - o.z) < 18)) && d < 70 ? 'board' : riding && !slow ? 'off' : 'chase'); } else if (u.role === 'parked' && u.V && T0 - (u.doorAt || 0) > 0) driveOff(u, 'chase'); else if (u.crew && !['chase', 'leave'].includes(u.role) && !(u.role === 'cast' && T0 - c.seenAt > .5)) { u.role = 'chase'; u.track = null; u.planAt = 0; } if (u.halt && u.crew && u.role === 'chase') deploy(u, 'chase'); }
    if (T0 > (c.sortAt || 0)) { c.sortAt = T0 + 1; live.filter(u => u.crew).sort((a, b) => Math.hypot(a.V.x - o.x, a.V.z - o.z) - Math.hypot(b.V.x - o.x, b.V.z - o.z)).forEach((u, i) => { u.flank = i > 0; }); }
    if (live.length > most) { const u = live.filter(u => u.crew).sort((a, b) => Math.hypot(b.V.x - o.x, b.V.z - o.z) - Math.hypot(a.V.x - o.x, a.V.z - o.z))[0]; if (u && T0 > (c.dropAt || 0)) { c.dropAt = T0 + 2.5; u.role = 'leave'; u.track = null; u.c = null; } }
    const full = (c.heat && riding ? live.filter(u => u.crew || Math.hypot(u.V.x - o.x, u.V.z - o.z) < 50).length : live.length) >= most; if (full && most && live.length <= most && T0 > (c.rearAt || 0)) { const n = Math.min(1, T0 - (c.rearWas ?? T0)); c.rearAt = T0 + .25; c.rearWas = T0; bringUp(c, live, o, n); }
    if (!full && live.length <= most && T0 > c.nextAt && T0 - c.seenAt < FUZZ.radio + 3 && fuzz.units.length < (c.heat ? 12 : 8)) { c.nextAt = T0 + span(c.heat && T0 - c.sinAt < FUZZ.calm[0] ? FUZZ.rush : FUZZ.more); const v = Math.hypot(c.vx || 0, c.vz || 0), a = Math.atan2(c.vz || 0, c.vx || 0) + (c.heat ? [0, 1.3, -1.3, 0, PI][c.side = ((c.side ?? -1) + 1) % 5] : 0), s = spotFor(o, 85, 230, 120, riding && v > 4 || c.heat ? { x: Math.cos(a), z: Math.sin(a) } : null); if (s) patrolCar(c, 'chase', s, c.heat ? SNATCH : COP); } // the extra ones come from all round
    const gap = Math.min(...fuzz.units.filter(u => u.c === c).flatMap(u => [...u.out, ...(u.V && u.crew ? [u.V] : [])]).map(q => Math.hypot(q.x - o.x, q.z - o.z)), 1e9), hid = T0 - c.seenAt; if (hid > FUZZ.forget && (gap > FUZZ.clear || hid > 24) || hid > 3 && gap > 260 && (gap < 1e8 || !most)) { c.chase = false; c.heat = 0; c.hot = null; tellThem(o, 'You\'ve lost them. Lie low for a while'); settleIn(c); } return;
  }
  if (c.state === 'search' && T0 > c.until) settleIn(c); if (c.state === 'guard') guardTick(c, mine);
};
const settleIn = c => { // extra police about the place, for five minutes
  c.state = 'guard'; c.until = T0 + FUZZ.guard; c.nextAt = T0; const l = fuzz.units.filter(u => u.c === c).sort((a, b) => (a.V ? Math.hypot(a.V.x - c.at.x, a.V.z - c.at.z) : 1e9) - (b.V ? Math.hypot(b.V.x - c.at.x, b.V.z - c.at.z) : 1e9)); l.forEach((u, i) => { u.post = i ? i <= FUZZ.cruise ? 'cruise' : 'leave' : 'scene'; });
};
const guardTick = (c, mine) => {
  if (T0 > c.until) { tellThem(c.o, 'The heat\'s died down'); return shut(c); }
  for (const u of mine) { if (!u.V) continue; const d = Math.hypot(u.V.x - c.at.x, u.V.z - c.at.z); if (u.post === 'leave') { if (u.out.length) jobs(u, 'board'); else if (u.role !== 'leave') { if (u.role === 'parked') driveOff(u, 'leave'); u.role = 'leave'; u.track = null; u.c = null; } continue; }
    if (u.post === 'scene') { if (u.out.length) jobs(u, d < 45 ? 'beat' : 'board'); else if (u.role === 'parked') { if (d >= 45) { driveOff(u, 'answer'); c.eta = 0; } else if (farOff(u.V.x, u.V.z) < 220 && farOff(u.V.x, u.V.z) > 40 && unseen(u.V.x, u.V.z)) { u.crew = 2; deploy(u, 'beat'); } } else if (u.role !== 'answer') { u.role = 'answer'; u.track = null; u.planAt = 0; c.eta = 0; } if (u.halt && u.crew && u.role === 'answer') deploy(u, 'beat'); }
    else if (u.out.length) jobs(u, 'board'); else if (u.role === 'parked') driveOff(u, 'cruise'); else if (u.role !== 'cruise') { u.role = 'cruise'; u.track = null; u.planAt = 0; } }
  if (T0 > c.nextAt) { c.nextAt = T0 + 3; const have = k => mine.some(u => u.V && u.post === k), n = mine.filter(u => u.V && u.post === 'cruise').length; if (!have('scene') || n < FUZZ.cruise) { const s = spotFor(c.at, 70, 260, 130); if (s) { const k = have('scene') ? 'cruise' : 'scene'; patrolCar(c, k === 'scene' ? 'answer' : 'cruise', s).post = k; } } }
};
const fuzzTick = dt => {
  if (net.guest) { fuzz.cases.length = fuzz.units.length = 0; return; } if (T0 > (fuzz.wreckAt || 0)) { fuzz.wreckAt = T0 + .25; clearWrecks(); } for (const c of [...fuzz.cases]) caseTick(c, dt);
  for (const u of [...fuzz.units]) { const V = u.V; if (V) {
      if (u.doorAt && T0 > u.doorAt) { u.doorAt = 0; doorTo(V, 1, 0, 3); }
      if (!left.includes(V) && !loose.includes(V)) { V.ai = null; u.V = null; const o = V === me.car ? me : mates.find(m => m.car && m.car.uid === V.uid); if (o && u.out[0]) copSaw(u.out[0], o, 'steal'); } // somebody's had it away
      else if (u.crew && (V.hp <= 0 || (V.U.y < .5 || V.wheels < 2) && V.v.length() < 1 && (u.tip = (u.tip || 0) + dt) > 2.5)) { deploy(u, u.c?.chase ? 'chase' : 'off'); V.ai = null; V.wreck = true; u.V = null; } else if (V.U.y > .5 && V.wheels > 1) u.tip = 0;
      if (u.V && u.crew && ((u.jams > 2 || u.role === 'leave') && farOff(V.x, V.z) > 60 && unseen(V.x, V.z) || u.jams > 4 && farOff(V.x, V.z) > 110)) unitGone(u, true);
      if (u.V && !u.c && u.role === 'parked' && !u.out.length) { if (farOff(V.x, V.z) > 60 && unseen(V.x, V.z)) unitGone(u, true); else driveOff(u, 'leave'); } if (u.V && !u.c && u.out.length) jobs(u, 'board'); }
    if (!u.V && !u.out.length) fuzz.units.splice(fuzz.units.indexOf(u), 1); }
};
// ---- lights and sirens, for everyone; on another player's game the host says which cars have them on
const lampB = new T.MeshBasicMaterial({ color: '#6fa8ff', toneMapped: false }), haloB = (() => { const c = document.createElement('canvas'), g = c.getContext('2d'); c.width = c.height = 64; const q = g.createRadialGradient(32, 32, 0, 32, 32, 32); q.addColorStop(0, 'rgba(150,195,255,1)'); q.addColorStop(.25, 'rgba(50,110,255,.6)'); q.addColorStop(1, 'rgba(20,50,255,0)'); g.fillStyle = q; g.fillRect(0, 0, 64, 64); return new T.SpriteMaterial({ map: new T.CanvasTexture(c), blending: T.AdditiveBlending, transparent: true, depthWrite: false, fog: false }); })(), lampG = new T.BoxGeometry(.285, .124, .375);
const blues = (V, on) => { if (!V.blues) { if (!on) return; V.blues = [-1, 1].map(s => { const q = new T.Group(), a = new T.Mesh(lampG, lampB), h = new T.Sprite(haloB); a.position.set(-.12, 1.483, s * .4); h.position.set(-.12, 1.52, s * .4); h.scale.setScalar(1.9); q.add(a, h); V.g.add(q); return q; }); } const t = calm ? .5 : 2, f = (T0 + (V.pn || 0) * .13) * t % 1; V.blues.forEach((q, i) => { const n = (f + i * .5) % 1; q.visible = !!on && n < .42; }); };
const SIREN = { near: 15, far: 210, most: 3 }, horns = new Map(), sirenTick = l => {
  if (!ac) return; const t = ac.currentTime, ex = ed.on ? cam.position.x : me.x, ez = ed.on ? cam.position.z : me.z, want = new Set(l.filter(q => q.siren && me.on && !(ed.on && ed.frozen)).map(q => [Math.hypot(q.V.x - ex, q.V.z - ez), q.V]).filter(q => q[0] < SIREN.far).sort((a, b) => a[0] - b[0]).slice(0, SIREN.most).map(q => q[1]));
  for (const [V, h] of horns) if (!want.has(V)) { h.g.gain.setTargetAtTime(0, t, .05); h.o.stop(t + .4); setTimeout(() => h.p.disconnect(), 700); horns.delete(V); }
  for (const V of want) { let h = horns.get(V); if (!h) { const o = ac.createOscillator(), f = ac.createBiquadFilter(), g = ac.createGain(), p = speaker(V.x, 1, V.z); o.type = 'square'; f.type = 'lowpass'; f.frequency.value = 1500; g.gain.value = 0; o.connect(f).connect(g).connect(p).connect(out); o.start(); horns.set(V, h = { o, f, g, p, at: Math.random() * 1.1 }); }
    const d = Math.hypot(V.x - ex, V.z - ez), v = d > 1 ? (V.v.x * (ex - V.x) + V.v.z * (ez - V.z)) / d : 0, bend = 343 / (343 - clamp(v, -60, 60)); h.o.frequency.setTargetAtTime(((T0 + h.at) % 1.1 < .55 ? 622 : 466) * bend, t, .012); h.f.frequency.setTargetAtTime(1700 / (1 + d / 90), t, .1); h.g.gain.setTargetAtTime(.075 * (me.car && !ed.on ? me.third ? .8 : EARS.inside : 1) * SIREN.near / (SIREN.near + Math.max(0, d - 3)) * (1 - smooth(SIREN.far * .6, SIREN.far, d)), t, .06); if (Number.isFinite(V.x + V.z)) putAt(h.p, V.x, 1, V.z); } };
const fuzzShow = () => {
  let l; if (net.guest) { l = (fuzz.list || []).map(([id, s]) => ({ V: netV.get(id), siren: s > 1, on: s > 0 })).filter(q => q.V); for (const V of netV.values()) if (V.k === COP && V.blues && !l.some(q => q.V === V)) blues(V, false); }
  else { l = fuzz.units.filter(u => u.V).map(u => ({ V: u.V, on: u.role !== 'leave' && u.role !== 'cruise', siren: u.crew > 0 && (u.role === 'answer' && !(u.togo < 45) && u.c?.state !== 'guard' || u.role === 'chase') })); for (const V of [...left, ...loose, ...drv()]) if (V.blues && !l.some(q => q.V === V)) blues(V, false);
    if (mates.length) { const m = l.map(q => [uidOf(q.V), q.siren ? 2 : q.on ? 1 : 0]), s = JSON.stringify(m); if (s !== fuzz.sent || T0 - fuzz.sentAt > 4) { fuzz.sent = s; fuzz.sentAt = T0; tellAll({ cl: m }); } } }
  for (const q of l) blues(q.V, q.on); sirenTick(l); fuzz.show = l;
};
const copMini = () => { // blue on the small map
  const l = fuzz.show || [], { width: W, height: H } = mg.canvas, on = !calm && T0 * 2 % 1 < .5, dot = (x, z, r) => { const a = (x - me.x) * MINI.k + W / 2, b = (z - me.z) * MINI.k + H / 2; if (a < -9 || b < -9 || a > W + 9 || b > H + 9) return; mg.beginPath(); mg.arc(a, b, r, 0, PI * 2); mg.fillStyle = on ? '#7fb0ff' : '#1f55ff'; mg.fill(); mg.lineWidth = 3; mg.strokeStyle = '#fff'; mg.stroke(); };
  for (const q of l) dot(q.V.x, q.V.z, 10); for (const p of peds) if (p.copOn) dot(p.x, p.z, 5.5);
};
