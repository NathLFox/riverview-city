// ---------- traffic (keeps left) ----------
const focus = { x: X(690), z: Z(430) }, farOff = (x, z) => Math.hypot(x - focus.x, z - focus.z), M0 = new T.Matrix4(), M1 = new T.Matrix4(), M2 = new T.Matrix4(), tmp = new V3();
const CYC = 8, streets = G.edges.filter(e => e.c < 4 && e.len > 18), OFF = [0, 3, 2.5, 1.75], TOP = [0, 12, 9.5, 7.5];
for (const n of G.nodes) n.ways = n.arms.filter(a => a.e.c < 4);
const phase = (n, t) => { const u = (t + n.id * 3.1) / CYC, f = u % 1; return [n.ways[Math.floor(u) % n.ways.length], f < .72 ? 2 : f < .86 ? 1 : 0]; };
const heads = []; {
  const b = new Batch(), poles = []; b.cyl(0, 0, 0, .1, .08, 3.2, '#26343f', 6).box(0, 2.5, 0, .4, 1.2, .4, '#1a1f26');
  for (const n of G.nodes) if (n.signal) for (const a of n.ways) { const d = 1 - a.dir, q = G.lane(a.e, d, a.e.len - a.e.trim[1 - d] + 1, a.e.hw + .6); poles.push({ m: mat4(q[0], 0, q[1], ryOf(q[2], q[3])) }); solid(q[0], q[1], .3, .3, 4); for (let k = 0; k < 3; k++) heads.push({ m: mat4(q[0] - q[2] * .21, 3.5 - k * .38, q[1] - q[3] * .21), n, a, k, c: 0 }); }
  chunk(b.build(), lam(), poles, { far: 600 });
}
const headI = inst(new T.SphereGeometry(.14, 8, 6), new T.MeshBasicMaterial(), heads, false, false); headI.frustumCulled = false;
const paintSignals = t => { let ch = false; heads.forEach((h, i) => { const [a, g] = phase(h.n, t), on = a === h.a ? (g === 2 ? 2 : g === 1 ? 1 : 0) : 0, c = on === h.k ? 1 : 2; if (h.c === c) return; h.c = c; ch = true; headI.setColorAt(i, C((c === 1 ? ['#ff2a20', '#ffb020', '#30ff80'] : ['#3a0d0b', '#3a2a0b', '#0b3018'])[h.k])); }); if (ch) headI.instanceColor.needsUpdate = true; };
const shell = f => { const b = new Batch(); f((pts, w, c) => { const s = new T.Shape(); pts.forEach(([x, y], i) => i ? s.lineTo(x, y) : s.moveTo(x, y)); b.geo(new T.ExtrudeGeometry(s, { depth: w, bevelEnabled: false }).translate(0, 0, -w / 2), null, c); }, b); return b.build(); };
const wheels = (b, xs, z, r) => { for (const x of xs) for (const s of [-z, z]) { b.geo(new T.CylinderGeometry(r, r, .24, 12).rotateX(PI / 2), mat4(x, r, s), '#15161a'); b.geo(new T.CylinderGeometry(r * .5, r * .5, .26, 8).rotateX(PI / 2), mat4(x, r, s), '#b9bcc0'); } };
const KIND = [
  { len: 3.9, g: shell((ex, b) => { ex([[-1.92, .33], [1.95, .33], [1.98, .62], [1.86, .84], [.95, .95], [-1.85, .95], [-1.95, .6]], 1.64, '#fff'); ex([[.95, .93], [.3, 1.38], [-1.35, 1.4], [-1.84, .94]], 1.46, '#1c2a34'); ex([[.32, 1.36], [.22, 1.43], [-1.3, 1.45], [-1.42, 1.38]], 1.48, '#fff'); for (const x of [-.42, -1.2]) ex([[x, .94], [x + .1, .94], [x + .1, 1.4], [x, 1.4]], 1.49, '#fff'); b.box(1.95, .36, 0, .12, .18, 1.62, '#2a2c30').box(-1.93, .36, 0, .12, .18, 1.62, '#2a2c30').box(1.97, .5, 0, .04, .12, .5, '#f4f4ee').box(-1.96, .58, 0, .04, .12, .5, '#f2c83a'); wheels(b, [-1.22, 1.22], .74, .3); }) },
  { len: 5, g: shell((ex, b) => { ex([[-2.45, .4], [2.45, .4], [2.48, .95], [1.75, 1.15], [1.05, 2.15], [-2.4, 2.2], [-2.48, .8]], 1.84, '#fff'); ex([[1.72, 1.18], [1.1, 2.02], [.35, 2.02], [.35, 1.18]], 1.87, '#1c2a34'); b.box(2.45, .42, 0, .14, .22, 1.84, '#2a2c30').box(-2.47, .42, 0, .1, .22, 1.84, '#2a2c30'); wheels(b, [-1.55, 1.6], .82, .34); }) },
  { len: 9, g: shell((ex, b) => { const r = '#b81c24'; b.box(0, .4, 0, 9, 3.95, 2.35, r); for (const s of [-1.18, 1.18]) b.box(-.1, 1.3, s, 8.2, .85, .04, '#22303a').box(-.1, 3, s, 8.4, .8, .04, '#22303a').box(.3, 2.35, s, 5, .42, .05, '#f0e6cc'); b.box(4.5, 1.25, 0, .05, 1.05, 2.1, '#22303a').box(4.5, 2.95, 0, .05, .85, 2.1, '#22303a').box(4.5, 2.4, 0, .06, .4, 1.5, '#1a1a1a').box(4.54, 2.47, 0, .03, .24, 1.2, '#ffe27a').box(-4.5, 3, 0, .05, .8, 2, '#22303a').box(0, 4.35, 0, 8.8, .1, 2.2, '#d8d4cc'); wheels(b, [-2.6, 2.9], 1.06, .48); }) }];
chunk(KIND[0].g, lam(), parked.filter((_, i) => i % 9), { far: 380 }); chunk(KIND[1].g, lam(), parked.filter((_, i) => !(i % 9)).map(p => ({ ...p, c: pick(['#f0eee8', '#f0eee8', '#27497c'])})), { far: 380 });
const cars = [], nodeOf = (e, d) => d ? e.a : e.b, armIn = (e, d) => nodeOf(e, d).arms.find(a => a.e === e && a.dir === 1 - d);
const choose = c => { const n = nodeOf(c.e, c.d), f = G.lane(c.e, c.d, c.e.len, 0); let o = n.ways.filter(a => a.e !== c.e || a.dir !== 1 - c.d); if (!o.length) o = n.ways; const w = o.map(a => { const q = G.lane(a.e, a.dir, Math.min(6, a.e.len / 2), 0); return (1.2 + f[2] * q[2] + f[3] * q[3]) * (c.k === 2 ? [0, 9, 1.5, .02] : [0, 2.4, 1.5, .8])[a.e.c]; }); let r = Math.random() * w.reduce((a, b) => a + b, 0), i = 0; while (i < o.length - 1 && (r -= w[i]) > 0) i++; c.nx = o[i]; const q = G.lane(c.nx.e, c.nx.dir, Math.min(6, c.nx.e.len / 2), 0), dot = f[2] * q[2] + f[3] * q[3]; c.bend = dot > .86 ? 0 : f[2] * q[3] - f[3] * q[2] > 0 ? 2 : 1; }; // 0 straight on, 1 left, 2 right
const drop = (c, lo) => { for (let k = 0; k < 40; k++) { const e = streets[Math.random() * streets.length | 0], m = e.p[e.p.length >> 1], r = farOff(m[0], m[1]); if (r > 360 || r < lo || (c.k === 2 && e.c !== 1) || Math.random() > [0, 1, .7, .4][e.c]) continue; const d = Math.random() * 2 | 0, a = e.trim[d] + c.len / 2, b = e.len - e.trim[1 - d] - c.len / 2; if (b - a < 2) continue; const s = lerp(a, b, Math.random()); if (cars.some(o => o !== c && o.e === e && o.d === d && Math.abs(o.s - s) < (o.len + c.len) / 2 + 3)) continue; Object.assign(c, { e, d, s, v: 4, turn: null, stuck: 0, idle: 0 }); choose(c); return true; } return false; };
for (let i = 0; i < 96; i++) { const k = i < 7 ? 2 : i < 18 ? 1 : 0, c = { k, len: KIND[k].len, max: rr(.85, 1.1), col: k === 2 ? '#ffffff' : k ? pick(['#f0eee8', '#f0eee8', '#8f1f28', '#27497c']) : pick(CARC), x: 0, z: 0, ry: 0 }; if (drop(c, 0)) { c.i = cars.filter(o => o.k === k).length; cars.push(c); } }
const carI = KIND.map((K, k) => { const o = inst(K.g, lam(), cars.filter(c => c.k === k).map(c => ({ m: new T.Matrix4(), c: c.col }))); o.frustumCulled = false; return o; });
const clM = new T.MeshBasicMaterial({ vertexColors: true }), carL = inst((() => { const b = new Batch(); for (const z of [-.6, .6]) b.box(.02, .58, z, .06, .16, .32, '#fff'); return b.build(); })(), clM, cars.map(() => ({ m: new T.Matrix4() })), false, false), carT = inst((() => { const b = new Batch(); for (const z of [-.62, .62]) b.box(-.02, .7, z, .06, .18, .3, '#ff2018'); return b.build(); })(), clM, cars.map(() => ({ m: new T.Matrix4() })), false, false); carL.frustumCulled = carT.frustumCulled = false;
const beamM = addM({ color: 0xfff0c8 }), beam = inst(new T.PlaneGeometry(11, 5).rotateX(-PI / 2).translate(5, .07, 0), beamM, cars.map(() => ({ m: new T.Matrix4() })), false, false); beam.frustumCulled = false;
const agree = (c, o) => !o.turn || o.turn.from === c.e || (c.bend < 2 && o.turn.bend < 2 && o.turn.face[0] * Math.cos(c.ry) - o.turn.face[1] * Math.sin(c.ry) < -.8); // may these two use a junction together?
function moveCars(dt, t) {
  const lanes = {}, key = (e, d) => e.id * 2 + d, busy = {}; for (const c of cars) { (lanes[key(c.e, c.d)] ||= []).push(c); if (c.turn) (busy[c.turn.n.id] ||= []).push(c); }
  const crossing = peds.filter(p => p.cross);
  for (const c of cars) {
    let gap = 99; for (const o of lanes[key(c.e, c.d)]) if (o !== c && (o.s > c.s || (o.s === c.s && o.i > c.i))) gap = Math.min(gap, o.s - c.s - (o.len + c.len) / 2 - 1.5);
    const end = c.e.len - c.e.trim[1 - c.d] - c.len / 2, n = nodeOf(c.e, c.d), N = c.nx, s1 = N.e.trim[N.dir] + c.len / 2; let go = false;
    if (!c.turn && c.s > end - 30) {
      go = (busy[n.id] || []).every(o => agree(c, o)) && (lanes[key(N.e, N.dir)] || []).every(o => o === c || o.s - o.len / 2 > s1 + c.len / 2 + 1);
      if (go && n.signal) { const [a, g] = phase(n, t); go = a.e === c.e && a.dir === 1 - c.d && g === 2; } if (!go) gap = Math.min(gap, end - c.s);
    }
    const fx = Math.cos(c.ry), fz = -Math.sin(c.ry), see = (x, z) => { const u = (x - c.x) * fx + (z - c.z) * fz, w = Math.abs((x - c.x) * fz - (z - c.z) * fx); if (u > 0 && u < 18 && w < 1.8) gap = Math.min(gap, u - c.len / 2 - 1.6); };
    if (me.on && me.y < 2) { const g0 = gap; see(me.x, me.z); c.stuck = gap < g0 && c.v < .3 ? c.stuck + dt : 0; if (c.stuck > 4) { c.stuck = -5; honk(Math.hypot(me.x - c.x, me.z - c.z)); } }
    for (const p of crossing) if (Math.abs(p.x - c.x) + Math.abs(p.z - c.z) < 24) see(p.x, p.z);
    const want = Math.min(c.turn && c.turn.bend ? 5.2 : TOP[c.e.c] * c.max, !c.turn && c.bend ? Math.sqrt(27 + 7 * Math.max(0, end - c.s)) : 99, Math.sqrt(8 * Math.max(0, gap)));
    c.v += clamp(want - c.v, -11 * dt, 3 * dt); if (gap <= 0) c.v = 0; c.s += c.v * dt; c.idle = c.v < .1 ? c.idle + dt : 0;
    if (c.turn) { if (c.s >= s1t(c)) c.turn = null; }
    else if (c.s >= end) {
      if (go) {
        const p = G.lane(c.e, c.d, c.s, OFF[c.e.c]), q = G.lane(N.e, N.dir, s1, OFF[N.e.c]), D = Math.hypot(q[0] - p[0], q[1] - p[1]), k = Math.max(2.5, D * .4), L = Math.max(5, D * (c.bend ? 1.12 : 1));
        c.turn = { n, from: c.e, face: [p[2], p[3]], bend: c.bend, p, q, k, L }; (busy[n.id] ||= []).push(c); c.e = N.e; c.d = N.dir; c.s = s1 - L; choose(c); (lanes[key(c.e, c.d)] ||= []).push(c);
      } else { c.s = end; c.v = 0; }
    }
    if (c.turn) {
      const { p, q, k, L } = c.turn, u = clamp(1 - (s1t(c) - c.s) / L, 0, 1), w = 1 - u, f = i => { const a = p[i], b = a + p[i + 2] * k, e = q[i], d = e - q[i + 2] * k; return [w * w * w * a + 3 * w * w * u * b + 3 * w * u * u * d + u * u * u * e, w * w * (b - a) + 2 * w * u * (d - b) + u * u * (e - d)]; }, [x, dx] = f(0), [z, dz] = f(1);
      c.x = x; c.z = z; c.ry = Math.atan2(-dz, dx);
    } else { const q = G.lane(c.e, c.d, c.s, OFF[c.e.c]); c.x = q[0]; c.z = q[1]; c.ry = ryOf(q[2], q[3]); }
    if (farOff(c.x, c.z) > 420 || (c.idle > 45 && farOff(c.x, c.z) > 130)) drop(c, 180);
  }
  cars.forEach((c, i) => { const f = Math.cos(c.ry) * c.len / 2, g = -Math.sin(c.ry) * c.len / 2; M0.makeRotationY(c.ry).setPosition(c.x, 0, c.z); carI[c.k].setMatrixAt(c.i, M0); M0.setPosition(c.x + f, 0, c.z + g); carL.setMatrixAt(i, M0); beam.setMatrixAt(i, M0); M0.setPosition(c.x - f, 0, c.z - g); carT.setMatrixAt(i, M0); });
  for (const o of [...carI, carL, carT, beam]) o.instanceMatrix.needsUpdate = true;
}
const s1t = c => c.e.trim[c.d] + c.len / 2;

// ---------- people ----------
const peds = [], SK = ['#f0c8a4', '#d9a277', '#a86f48', '#7a4a2e', '#5a3622', '#ebb98e'], HAIR = ['#2a1c16', '#5b3a22', '#a8743c', '#15120f', '#8c8c8c', '#c9542d'], SH = ['#c8443a', '#2f5f9e', '#e9b53c', '#efe8da', '#3f7d5f', '#7d4a86', '#2d3138', '#3a5f3f', '#4fa3b5'], TR = ['#2c3a55', '#3a5078', '#3a3a3e', '#8a7458', '#1f2328', '#5a6478'];
const trails = paths.map(p => along(p, 1)), footways = G.edges.filter(e => e.len > 10), wOff = e => e.c === 4 ? .9 : e.hw + 1.9;
const pedAt = p => { if (p.trail) { const q = p.trail[clamp(p.s | 0, 0, p.trail.length - 1)]; return [q[0] - q[3] * p.off, q[1] + q[2] * p.off]; } return G.lane(p.e, p.d, p.s, p.lat * (wOff(p.e) + p.off * .5)); };
const dropPed = (p, lo) => {
  p.cross = p.wait = false; for (let k = 0; k < 40; k++) {
    p.trail = null; if (Math.random() < .3) { const t = trails[Math.random() * trails.length | 0], s = Math.random() * t.length | 0, r = farOff(t[s][0], t[s][1]); if (r < 260 && r > lo) { p.trail = t; p.s = s; p.d = Math.random() * 2 | 0; } }
    if (!p.trail) { const e = footways[Math.random() * footways.length | 0], m = e.p[e.p.length >> 1], r = farOff(m[0], m[1]); if (r > 260 || r < lo) continue; p.e = e; p.d = Math.random() * 2 | 0; p.side = Math.random() * 2 | 0; p.lat = p.side ? 1 : -1; p.s = Math.random() * e.len; }
    [p.x, p.z] = pedAt(p); return;
  } if (!p.e) { p.e = footways[0]; p.d = p.side = 0; p.lat = -1; p.s = 1; [p.x, p.z] = pedAt(p); }
};
for (let k = 0; k < 190; k++) { const p = { ry: 0, v: rr(1.05, 1.7), ph: R() * 9, h: rr(.88, 1.06), off: rr(-.9, .9), sk: pick(SK), hr: pick(HAIR), sh: pick(SH), tr: pick(TR), walk: 1 }; dropPed(p, 0); peds.push(p); }
const limb = (w, h, d, f) => { const b = new Batch(); b.box(0, -h, 0, w, h, d, '#fff'); if (f) b.box(0, -h, f, w, .09, d + .12, '#333'); return b.build(); };
const body = new Batch(); body.geo(new T.CylinderGeometry(.21, .17, .58, 8).scale(1.1, 1, .7), mat4(0, 1.15, 0), '#fff'); body.box(0, .8, 0, .34, .12, .22, '#555');
const pm = {}, pl = (k, g, col, n = 1) => { pm[k] = inst(g, new T.MeshLambertMaterial({ vertexColors: true }), Array.from({ length: peds.length * n }, (_, i) => ({ m: new T.Matrix4(), c: peds[i / n | 0][col] }))); pm[k].frustumCulled = false; };
const sph = (r, sy, y, z) => new Batch().geo(new T.SphereGeometry(r, 10, 8).scale(1, sy, 1), mat4(0, y, z), '#fff').build();
pl('b', body.build(), 'sh'); pl('h', sph(.135, 1.15, 1.62, 0), 'sk'); pl('r', sph(.145, 1, 1.68, -.03), 'hr'); pl('l', limb(.14, .84, .16, .05), 'tr', 2); pl('a', limb(.09, .56, .1), 'sh', 2);
function movePeds(dt) {
  peds.forEach((p, i) => {
    let go = true; const t = pedAt(p), dx = t[0] - p.x, dz = t[1] - p.z, d = Math.hypot(dx, dz);
    if (me.on && me.y < 2 && Math.hypot(me.x - p.x, me.z - p.z) < 1.1 && (me.x - p.x) * dx + (me.z - p.z) * dz > 0) go = false;
    if (p.trail) { if (d < 1 && go) p.s += (p.d ? -1 : 1) * p.v * dt; if (p.s < 0 || p.s > p.trail.length - 1) { p.d = 1 - p.d; p.s = clamp(p.s, 0, p.trail.length - 1); } }
    else if (p.wait) { go = d > .3; if (cars.every(c => c.v < .6 || Math.abs(c.x - p.x) + Math.abs(c.z - p.z) > 24)) { p.wait = false; p.cross = true; } }
    else if (p.cross) { if (go) p.lat += (p.side ? -1 : 1) * dt * Math.max(1.5, p.v) / wOff(p.e); if (Math.abs(p.lat) >= 1 && Math.sign(p.lat) !== (p.side ? 1 : -1)) { p.side = 1 - p.side; p.lat = p.side ? 1 : -1; p.cross = false; } }
    else {
      const was = p.s, e = p.e; if (d < 1.2 && go) p.s += p.v * dt; const zs = e.zeb ? (p.d ? e.len - e.zeb : e.zeb) : -1; if (zs > 0 && was < zs && p.s >= zs && Math.random() < .4) p.wait = true;
      if (p.s >= e.len - e.walk[1 - p.d][1 - p.side]) { const n = nodeOf(e, p.d), a = armIn(e, p.d), L = n.arms.length, b = n.arms[(a.i + (p.side ? 1 : L - 1)) % L]; p.e = b.e; p.d = b.dir; p.lat = p.side ? 1 : -1; p.s = b.e.walk[b.dir][p.side]; }
    }
    const m = Math.min(d, p.v * 1.5 * dt, go ? 9 : 0), still = m < p.v * dt * .4; if (d > .01) { p.x += dx / d * m; p.z += dz / d * m; } if (d > .05 && !still) { const w = Math.atan2(dx, dz); p.ry += Math.atan2(Math.sin(w - p.ry), Math.cos(w - p.ry)) * Math.min(1, dt * 7); }
    p.walk = lerp(p.walk, still ? 0 : 1, Math.min(1, dt * 8)); p.ph += (still ? 0 : p.v) * dt * 4.3; if (farOff(p.x, p.z) > 300) dropPed(p, 130);
    const sw = Math.sin(p.ph) * .55 * p.walk; M0.makeRotationY(p.ry).scale(tmp.set(p.h, p.h, p.h)).setPosition(p.x, Math.abs(Math.cos(p.ph)) * .03, p.z); pm.b.setMatrixAt(i, M0); pm.h.setMatrixAt(i, M0); pm.r.setMatrixAt(i, M0);
    for (const s of [0, 1]) { const g = s ? 1 : -1; pm.l.setMatrixAt(i * 2 + s, M2.multiplyMatrices(M0, M1.makeRotationX(sw * g).setPosition(g * .09, .86, 0))); pm.a.setMatrixAt(i * 2 + s, M2.multiplyMatrices(M0, M1.makeRotationX(-sw * g).setPosition(g * .27, 1.41, 0))); }
  }); for (const k in pm) pm[k].instanceMatrix.needsUpdate = true;
}

// ---------- trains ----------
const coach = new Batch(); coach.box(0, .5, 0, 18.4, 2.7, 2.7, '#fff').box(0, 3.2, 0, 18.2, .3, 2.2, '#8d949c').box(0, .5, 0, 18.5, .7, 2.74, '#27497c').box(0, 0, 0, 14, .5, 1.8, '#222'); for (const s of [-1.36, 1.36]) { for (let k = -3; k <= 3; k++) coach.box(k * 2.2, 1.6, s, 1.6, .95, .04, '#22303a'); for (const k of [-8.3, 8.3]) coach.box(k, .7, s, 1, 2.1, .05, '#d9a53a'); }
const trains = [[0, 1, 0, 4, 21], [0, -1, 900, 4, 24], [0, 1, 2100, 3, 19], [2, 1, 300, 3, 14], [4, -1, 100, 3, 13]].map(([l, d, s, n, v]) => ({ p: along(rails[l], 1), d, s, n, v })), coachI = inst(coach.build(), lam(), trains.flatMap(t => Array.from({ length: t.n }, () => ({ m: new T.Matrix4(), c: '#e6e2d6' })))); coachI.frustumCulled = false;
const moveTrains = dt => { let i = 0; for (const t of trains) { const L = t.p.length; t.s = (t.s + t.v * dt) % L; for (let k = 0; k < t.n; k++) { const s = ((t.s - k * 19) % L + L) % L, q = t.p[t.d > 0 ? Math.floor(s) : L - 1 - Math.floor(s)], f = s % 1 * t.d; M0.makeRotationY(ryOf(q[2], q[3])).setPosition(q[0] + q[2] * f + q[3] * 2 * t.d, DECK, q[1] + q[3] * f - q[2] * 2 * t.d); coachI.setMatrixAt(i++, M0); } } coachI.instanceMatrix.needsUpdate = true; };

//TIME
// ---------- player ----------
const me = { x: X(766), y: 0, z: Z(427) + 8.2, vy: 0, yaw: -1.42, pitch: .05, ground: true, fly: false, ride: 0, on: false, lock: false, cy: 1.7, bob: 0, vx: 0, vz: 0, safe: [X(766), Z(427) + 8.2] };
const keys = {}, stick = { x: 0, y: 0 }; let fade = false, edgeAt = 0;
const PLACES = M.places.map(([n, x, y, gx, gy]) => ({ n, lx: x, ly: y, x: X(x), z: Z(y), go: [X(gx), Z(gy)] }));
const say = s => { $('toast').textContent = s; $('toast').classList.add('on'); clearTimeout(say.t); say.t = setTimeout(() => $('toast').classList.remove('on'), 2800); };
const jumpTo = f => { if (fade) return; fade = true; $('fade').classList.add('on'); setTimeout(() => { f(); me.vy = me.vx = me.vz = 0; me.cy = me.y + 1.68; $('fade').classList.remove('on'); fade = false; }, 380); };
const use = () => { // what E does here
  const [x, z] = TOWER, a = me.x - x, b = me.z - z; if (me.y > 60 && me.y < 76 && Math.abs(a) < 11 && Math.abs(b) < 11) return { s: 'Take the lift down', f: () => { me.x = x; me.z = z + 16.5; me.y = 0; me.yaw = PI; me.pitch = 0; } };
  if (me.y < 3 && Math.hypot(a, b - 14.5) < 5) return { s: 'Take the lift up', f: () => { me.x = x + 8.6; me.z = z - 7.4; me.y = 68; me.yaw = -1; me.pitch = -.14; me.fly = false; flyUI(); } };
  if (me.y < 3 && Math.hypot(me.x - METRO[0], me.z - METRO[1] - 3) < 7) return { s: 'Catch the metro', f: () => map(true), now: true };
};
const doUse = () => { const u = me.on && use(); if (u) u.now ? u.f() : jumpTo(u.f); };
const pushOut = (b, nx, nz, r) => { const dx = nx - b.x, dz = nz - b.z, u = dx * b.c - dz * b.s, v = dx * b.s + dz * b.c, cu = clamp(u, -b.w, b.w), cv = clamp(v, -b.d, b.d), du = u - cu, dv = v - cv, q = Math.hypot(du, dv); if (q >= r) return null; let pu, pv; if (q > 1e-5) { pu = cu + du / q * r; pv = cv + dv / q * r; } else if (b.w - Math.abs(u) < b.d - Math.abs(v)) { pu = (Math.sign(u) || 1) * (b.w + r); pv = v; } else { pu = u; pv = (Math.sign(v) || 1) * (b.d + r); } return [b.x + pu * b.c + pv * b.s, b.z - pu * b.s + pv * b.c]; };
function hit(nx, nz) { // keep the player out of walls, cars and the river
  for (let pass = 0; pass < 2; pass++) for (const b of near(nx, nz)) { if (me.y >= b.y1 - .45 || me.y + 1.75 <= b.y0) continue; const p = pushOut(b, nx, nz, .38); if (p) [nx, nz] = p; }
  if (me.y < 1.2) { for (const c of cars) { if ((nx - c.x) ** 2 + (nz - c.z) ** 2 > 40) continue; const p = pushOut({ x: c.x, z: c.z, w: c.len / 2, d: c.k === 2 ? 1.2 : .9, c: Math.cos(c.ry), s: Math.sin(c.ry) }, nx, nz, .35); if (p) [nx, nz] = p; } const ok = (x, z) => dry(x + .4, z) && dry(x - .4, z) && dry(x, z + .4) && dry(x, z - .4); if (!ok(nx, nz) && ok(me.x, me.z)) { if (ok(nx, me.z)) nz = me.z; else if (ok(me.x, nz)) nx = me.x; else { nx = me.x; nz = me.z; } } }
  return [nx, nz];
}
function walk(dt) {
  let f = (keys.KeyW || keys.ArrowUp ? 1 : 0) - (keys.KeyS || keys.ArrowDown ? 1 : 0) - stick.y, s = (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0) + stick.x; const L = Math.hypot(f, s); if (L > 1) { f /= L; s /= L; }
  const run = keys.ShiftLeft || keys.ShiftRight || Math.hypot(stick.x, stick.y) > .95, sp = me.fly ? (run ? 110 : 34) : run ? 9.5 : 4.4, sn = Math.sin(me.yaw), cs = Math.cos(me.yaw), k = 1 - Math.exp(-dt * (me.ground || me.fly ? 11 : 3));
  me.vx = lerp(me.vx, (-sn * f + cs * s) * sp, k); me.vz = lerp(me.vz, (-cs * f - sn * s) * sp, k);
  if (me.fly) { const up = (keys.Space ? 1 : 0) - (keys.KeyC || keys.ControlLeft ? 1 : 0) + f * Math.sin(me.pitch) * 1.2; me.vy = lerp(me.vy, up * sp * .8, k); }
  const steps = Math.ceil(Math.hypot(me.vx, me.vz) * dt / .3) || 1; for (let i = 0; i < steps; i++) [me.x, me.z] = hit(me.x + me.vx * dt / steps, me.z + me.vz * dt / steps);
  const ex = clamp(me.x, B0.x0 + 2, B0.x1 - 2), ez = clamp(me.z, B0.z0 + 2, B0.z1 - 2); if (ex !== me.x || ez !== me.z) { me.x = ex; me.z = ez; if (T0 - edgeAt > 6) { edgeAt = T0; say('That\'s the edge of Riverview'); } }
  let g = dry(me.x, me.z) ? 0 : -20; if (me.y < g - 2) g = -20; for (const b of near(me.x, me.z)) if (b.y1 <= me.y + .5 && b.y1 > g && pushOut(b, me.x, me.z, .15)) g = b.y1;
  if (!me.fly) me.vy -= 19 * dt; if (me.ground && me.vy <= 0 && me.y - g < .5 && !me.fly) me.y = g; else me.y += me.vy * dt;
  if (me.y <= g) { if (me.vy < -7) step(.5); me.y = g; me.vy = Math.max(0, me.vy); me.ground = true; } else me.ground = me.y - g < .02; if (me.fly) me.y = clamp(me.y, Math.max(g, 0), 520);
  if (me.ground && g > -1 && g < 1) me.safe = [me.x, me.z];
  if (me.y < -4 && !fade) { say('Back on dry land'); jumpTo(() => { [me.x, me.z] = me.safe; me.y = 0; }); }
  const v = Math.hypot(me.vx, me.vz); if (me.ground && v > .6 && !me.fly) { const w = Math.floor(me.bob / PI); me.bob += dt * (3.6 + v * 1.05); if (Math.floor(me.bob / PI) !== w) step(run ? .3 : .18); }
  me.cy = lerp(me.cy, me.y + 1.68, 1 - Math.exp(-dt * (Math.abs(me.cy - me.y - 1.68) > 1 ? 60 : 18)));
  cam.position.set(me.x, me.cy + (calm || me.fly ? 0 : Math.abs(Math.sin(me.bob)) * .05 * Math.min(1, v / 4)), me.z); cam.rotation.set(me.pitch, me.yaw, 0);
  const fov = (cam.aspect < 1 ? 82 : 70) + (run && v > 5 && !calm ? 6 : 0); if (Math.abs(cam.fov - fov) > .05) { cam.fov = lerp(cam.fov, fov, 1 - Math.exp(-dt * 7)); cam.updateProjectionMatrix(); }
}

//SOUND
// ---------- map ----------
const MS = 1.5, mapC = document.createElement('canvas'); mapC.width = M.W * MS; mapC.height = M.H * MS; const mx = x => x / K + M.CX, mz = z => z / K + M.CY;
{
  const g = mapC.getContext('2d'); g.scale(MS / K, MS / K); g.translate(-X(0), -Z(0)); g.lineJoin = g.lineCap = 'round';
  const fill = (p, c) => { g.fillStyle = c; g.beginPath(); p.forEach(q => g.lineTo(q[0], q[1])); g.closePath(); g.fill(); }, line = (p, w, c) => { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); p.forEach(q => g.lineTo(q[0], q[1])); g.stroke(); };
  g.fillStyle = '#1f4f78'; g.fillRect(-4000, -4000, 8000, 8000); lands.forEach(p => { fill(p, '#6f9440'); line([...p, p[0]], 3, '#c9a97a'); });
  fill(W2(M.paving.centre), '#9a948a'); for (const k of ['docks', 'industry', 'south']) fill(W2(M.paving[k]), '#867d70'); fill(W2(M.paving.old), '#a39783'); parks.forEach(p => fill(p, '#5a8a30')); paths.forEach(p => line(p, 3, '#d0b98c')); lakes.forEach(p => fill(p, '#2d6b99'));
  for (const [x, y, w, h, r] of M.pitches) { g.save(); g.translate(X(x), Z(y)); g.rotate(r); g.strokeStyle = '#e6efd0'; g.lineWidth = 2; g.strokeRect(-w * K / 2, -h * K / 2, w * K, h * K); g.restore(); }
  for (const t of trees) { const e = t.m.elements; g.fillStyle = '#2f5f2a'; g.beginPath(); g.arc(e[12], e[14], 4.2, 0, 7); g.fill(); }
  for (const c of [4, 3, 2, 1]) for (const e of G.edges) if (e.c === c) line(e.p, e.hw * 2 + 6, '#4a4a4e'); for (const c of [4, 3, 2, 1]) for (const e of G.edges) if (e.c === c) line(e.p, e.hw * 2 + 1, ['', '#e2e0da', '#c9c7c2', '#b3b1ad', '#e6d9bc'][c]);
  for (const b of bl) { const e = b.m.elements; if (b.s[2] > 1) continue; const w = [e[0] / 2, e[2] / 2], d = [e[8] / 2, e[10] / 2]; fill([[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => [e[12] + w[0] * i + d[0] * j, e[14] + w[1] * i + d[1] * j]), b.s[0] === 7 ? '#8e4534' : b.s[0] === 2 ? '#5d4742' : b.s[0] === 6 ? '#6f7478' : '#3d3f46'); }
  rails.forEach(r => { line(r, 9, '#3a2c22'); g.setLineDash([3, 6]); line(r, 6, '#c08a4a'); g.setLineDash([]); });
}
const arrow = (g, x, y, s) => { g.save(); g.translate(x, y); g.rotate(-me.yaw); g.beginPath(); g.moveTo(0, -s); g.lineTo(s * .7, s * .8); g.lineTo(0, s * .4); g.lineTo(-s * .7, s * .8); g.closePath(); g.fillStyle = '#e0252d'; g.strokeStyle = '#fff'; g.lineWidth = s * .25; g.stroke(); g.fill(); g.restore(); };
const mg = $('mc').getContext('2d'), bg = $('bigc').getContext('2d'); $('bigc').width = mapC.width; $('bigc').height = mapC.height;
const mini = () => { const w = 240 / K * MS, k = 336 / 240; mg.fillStyle = '#1f4f78'; mg.fillRect(0, 0, 336, 336); mg.drawImage(mapC, mx(me.x) * MS - w / 2, mz(me.z) * MS - w / 2, w, w, 0, 0, 336, 336); mg.fillStyle = '#ffd23d'; for (const c of cars) mg.fillRect((c.x - me.x) * k + 165, (c.z - me.z) * k + 165, 6, 6); arrow(mg, 168, 168, 17); };
const go = (x, z) => { let best = 1e9, q; for (const e of footways) for (let s = 2; s < e.len; s += 5) { const p = G.lane(e, 0, s, wOff(e)), d = (p[0] - x) ** 2 + (p[1] - z) ** 2; if (d < best && (at(p[0], p[1]) & LAND) && near(p[0], p[1]).every(b => !pushOut(b, p[0], p[1], .5))) { best = d; q = p; } } return q; };
for (const p of PLACES) { const b = document.createElement('button'); b.textContent = p.n; b.style.left = clamp(p.lx / M.W * 100, 13, 86) + '%'; b.style.top = p.ly / M.H * 100 + '%'; b.onclick = () => { map(false); jumpTo(() => { me.fly = false; const q = go(...p.go); me.x = q[0]; me.z = q[1]; me.yaw = Math.atan2(me.x - p.x, me.z - p.z); me.pitch = .05; me.y = 0; flyUI(); }); }; $('mapbox').append(b); }
const map = v => { if (!me.on) return; $('map').hidden = !v; if (v) { document.exitPointerLock?.(); for (const k in keys) keys[k] = false; bg.drawImage(mapC, 0, 0); arrow(bg, mx(me.x) * MS, mz(me.z) * MS, 24); $('mapx').focus(); } else document.activeElement?.blur(); };

//INPUT
// ---------- main loop ----------
const size = () => { gl.setSize(innerWidth, innerHeight, false); cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix(); glowM.uniforms.H.value = innerHeight * ratio * .9; }; addEventListener('resize', size); size();
let last = performance.now(), T0 = 0, frames = 0, slow = 0, here = '', hintWas, shot = false;
const LX = X(700), LZ = Z(440);
function tick(dt) {
  T0 += dt; U.time.value = T0; hour = (hour + dt / 55) % 24; light(); paintSignals(T0); moveCars(dt, T0); movePeds(dt); moveTrains(dt);
  if (me.on && !shot) {
    walk(dt); focus.x = me.x; focus.z = me.z;
    if (frames % 6 === 0) { mini(); const u = fade ? null : use(), s = u ? (isTouch ? u.s : 'E  ' + u.s) : ''; if (s !== hintWas) { hintWas = s; $('hint').hidden = !s; $('hint').textContent = s; } let p, best = 190; for (const q of PLACES) { const d = Math.hypot(q.x - me.x, q.z - me.z); if (d < best) { best = d; p = q; } } if (p && p.n !== here) { here = p.n; if (!me.fly) say(p.n); } }
  } else if (!shot) { const a = calm ? .35 : .35 + Math.sin(T0 * .03) * .25, w = innerWidth > 900 ? 1 : 0; cam.position.set(LX - Math.sin(a) * 430 + 60, 150, LZ + Math.cos(a) * 470); cam.lookAt(LX - 150 * w, 10 - 70 * (1 - w), LZ - 60); }
  const p = cam.position; aimSun(me.on || shot ? p.x : LX, p.y, me.on || shot ? p.z : LZ); sky.position.copy(p);
  if (frames % 12 === 0) for (const t of tiles) { const d = Math.hypot(t.x - p.x, t.z - p.z); t.o.visible = d < t.far && d >= t.from; }
  const n = U.night.value; if (n > .02 && frames % 3 === 0) { const q = []; for (const l of lamps) { const d = (l.x - p.x) ** 2 + (l.z - p.z) ** 2; if (d < 1600) q.push([l, d]); } q.sort((a, b) => a[1] - b[1]); bulbs.forEach((b, i) => { const l = q[i]; b.intensity = l ? n * 34 * (1 - smooth(14, 38, Math.sqrt(l[1]))) : 0; if (l) b.position.set(l[0].x, 4.9, l[0].z); }); } else if (n <= .02) bulbs.forEach(b => b.intensity = 0);
  gl.render(scene, cam); frames++;
}
function loop(now) {
  requestAnimationFrame(loop); const raw = (now - last) / 1000; last = now; if (document.hidden) return; tick(clamp(raw, 0, .05));
  if (frames > 40 && raw < .5) { slow = lerp(slow, raw, .03); if (slow > .03 && ratio > .7) { ratio *= .85; gl.setPixelRatio(ratio); size(); slow = .016; } } // drop resolution on slow machines
}
const hot = self.claude?.hot; hot?.snapshot?.(() => ({ x: me.x, y: me.y, z: me.z, yaw: me.yaw, pitch: me.pitch, hour, on: me.on, fly: me.fly }));
const ready = d => { if (d && typeof d.x === 'number') { me.x = d.x; me.y = d.y; me.z = d.z; me.yaw = d.yaw; me.pitch = d.pitch; hour = d.hour; me.fly = !!d.fly; me.cy = me.y + 1.68; flyUI(); if (d.on) start(); } $('go').disabled = false; $('go').textContent = 'Start walking'; requestAnimationFrame(loop); };
hot?.ready ? hot.ready(ready) : ready(hot?.data);
self.riverview = { me, cars, peds, keys, tick, gl, start, use: doUse, G, X, Z, at, bl, trees, map, time: h => hour = h, view: (x, y, z, a, b, c) => { shot = true; cam.position.set(x, y, z); cam.lookAt(a, b, c); }, free: () => { shot = false; }, get hour() { return hour; } };
}
}
