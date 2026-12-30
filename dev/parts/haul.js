// ---------- pulling a driver out of their car: you open the door, grab them, drag them out over the sill, swing them round and shove them down the side of the car; from there they're a ragdoll ----------
// Everything is placed in car space: a along the car, y up from the road, o outwards from the middle of the car on the driver's side
const HAUL = { grab: .5, go: 1.85, end: 2.4, lie: [.35, .9], ahead: .1, rate: 1.25, shove: 1.4, topple: 1.1, run: 5.6, push: 16, arrive: 2.4, brake: 3.2 }; // seconds after the door starts to open: hands on them, the shove, you back at the door; how long they lie there; how early a guest warns the host; how fast it all plays; how much harder than the swing itself the shove is, and how much more of it goes into their shoulders (metres a second); running to the door: top speed, how quickly you get to it, speed as you arrive, and how late you ease off
const hv = () => new V3(), hX = hv(), hY = hv(), hZ = hv(), hD = hv(), hB = hv();
const curve = (K, t) => { // a smooth path through [time, ...numbers], which doesn't stop at each one
  const n = K.length; if (t <= K[0][0]) return K[0].slice(1); if (t >= K[n - 1][0]) return K[n - 1].slice(1); let i = 0; while (t > K[i + 1][0]) i++;
  const A = K[i], B = K[i + 1], P = K[i - 1] || A, Q = K[i + 2] || B, h = B[0] - A[0], u = (t - A[0]) / h, u2 = u * u, u3 = u2 * u; return A.slice(1).map((a, j) => { const b = B[j + 1], m = (b - P[j + 1]) / (B[0] - P[0]) * h, k = (Q[j + 1] - a) / (Q[0] - A[0]) * h; return (2 * u3 - 3 * u2 + 1) * a + (u3 - 2 * u2 + u) * m + (3 * u2 - 2 * u3) * b + (u3 - u2) * k; });
};
const steps = (K, t) => { // a foot: [from, till, a, y, o], planted in between, lifted on the way
  let p = K[0].slice(2); for (let i = 1; i < K.length; i++) { const [f, g, ...q] = K[i]; if (t <= f) break; const u = ease((t - f) / (g - f)); p = p.map((v, j) => lerp(v, q[j], u)); p[1] += (K[i][5] ?? .09) * Math.sin(PI * clamp((t - f) / (g - f), 0, 1)); p.length = 3; } return p;
};
const limb = (root, to, l1, l2, way, mid, end) => { // two bones from a joint to a target, bending the given way
  hD.subVectors(to, root); let d = hD.length() || 1e-4; hD.multiplyScalar(1 / d); d = clamp(d, Math.abs(l1 - l2) + .06, (l1 + l2) * .995); const x = (l1 * l1 - l2 * l2 + d * d) / (2 * d), h = Math.sqrt(Math.max(0, l1 * l1 - x * x));
  hB.copy(way).addScaledVector(hD, -way.dot(hD)); if (hB.lengthSq() < 1e-6) hB.set(0, 1, 0); hB.normalize(); mid.copy(root).addScaledVector(hD, x).addScaledVector(hB, h); end.copy(root).addScaledVector(hD, d);
};
const figure = (C0, h, up, f, feet, hands, k = 1) => { // sixteen joints from hips, spine, facing, feet and hands; hands are points in the world, or [across, up, ahead] of the hips
  const P = Array.from({ length: 16 }, hv), v = new V3(); C0.dir(up, hY).normalize(); C0.dir(f, hZ); hZ.addScaledVector(hY, -hZ.dot(hY)).normalize(); hX.crossVectors(hY, hZ); C0.at(h, P[0]); const put = (out, x, y, z) => out.copy(P[0]).addScaledVector(hX, x * k).addScaledVector(hY, y * k).addScaledVector(hZ, z * k);
  for (const i of [1, 2, 3, 4, 9, 10, 15]) { const [x, y, z] = RAG.rest[i]; put(P[i], x, y - .92, z); }
  const knee = hZ.clone().addScaledVector(hY, .45), elbow = hZ.clone().multiplyScalar(-1).addScaledVector(hY, -.8);
  for (const i of [0, 1]) { limb(P[9 + i], C0.at(feet[i], v), .43 * k, .38 * k, knee, P[11 + i], P[13 + i]); const q = hands[i]; limb(P[3 + i], q.isVector3 ? q : put(v, (i ? 1 : -1) * q[0], q[1], q[2]), .27 * k, .28 * k, elbow, P[5 + i], P[7 + i]); } return P;
};
const haulFrame = (V, s, y = V.y) => { const c = Math.cos(V.ry), n = Math.sin(V.ry); return { at: ([a, h, o], out) => out.set(V.x + a * c + o * s * n, y + h, V.z - a * n + o * s * c), dir: ([a, h, o], out) => out.set(a * c + o * s * n, h, -a * n + o * s * c) }; }; // the same way round as loc()
const haulSpec = (V, s) => { const st = seatOf(V), bus = V.k === 2; return { x: V.x, y: V.y, z: V.z, ry: V.ry, k: V.k, s, w: SPEC[V.k].w / 2, bus, sa: bus ? 3.65 : st[0], sy: bus ? 1.2 : st[1], so: bus ? SPEC[2].w / 2 - .38 : Math.abs(st[2]) }; };
const victim = (H, t, k = 1) => { // the driver, t seconds after the door started to open
  const { sa, sy, so, w, bus } = H, [h0, h1, h2, u0, u1, u2, f0, f1, f2, x, y, z] = curve([
    [.5, sa + .08, sy, so - (bus ? 0 : .22), .15, 1, bus ? .1 : -.2, bus ? .3 : 1, 0, bus ? 1 : 0, .17, .26, .38], // at the wheel
    ...(bus ? [] : [[.72, sa + .14, sy, so - .1, .42, .72, .3, .95, 0, .3, .22, .4, .38]]), // ducking under the roof
    [.9, sa + .16, sy + .02, lerp(so, w, .5), .26, .8, .6, .75, -.05, .5, .24, .5, .38], // hauled over sideways
    [1.25, sa + .02, Math.max(.64, lerp(sy, .68, .7)), w + .16, .04, .95, .42, .15, -.25, 1, .3, .5, .34], // over the sill
    [1.58, sa - .4, .74, w + .46, -.34, .95, .16, -.75, -.35, .5, .3, .34, .42], // on their feet, just about, and swung round
    [1.85, sa - .84, .73, w + .66, -.64, .8, .08, -.75, -.7, .1, .24, .56, .46], // shoved
    [2.15, sa - 1.72, .48, w + .92, -.95, .35, .1, -.4, -1, .1, .2, .75, .42]], t), fl = bus ? .36 : clamp(sy - .3, .14, .7), n = H.s > 0 ? [0, 1] : [1, 0], feet = []; // where it would go next: sets the speed of the shove
  feet[n[0]] = steps([[0, 0, sa + (bus ? -.12 : .56), fl, so + .1], [.92, 1.24, sa + .12, .07, w + .34], [1.36, 1.62, sa - .5, .07, w + .62], [1.7, 1.95, sa - 1.05, .07, w + .72, .05]], t); // out first
  feet[n[1]] = steps([[0, 0, sa + (bus ? .12 : .56), fl, so - .1], [1.1, 1.46, sa - .02, .08, w + .3, .22], [1.54, 1.85, sa - .62, .12, w + .42, .08]], t); // caught on the sill, then trailing
  return figure(haulFrame(H, H.s), [h0, h1, h2], [u0, u1, u2], [f0, f1, f2], feet, [[x, y, z], [x, y, z]], k);
};
const hauler = (H, t, gy, k) => { // and you
  const { sa, w } = H, a = sa + .05, [h0, h1, h2, u0, u1, u2, f0, f1, f2] = curve([
    [0, a, .9, w + .5, 0, 1, 0, 0, 0, -1],
    [.45, a, .84, w + .42, 0, .86, -.5, 0, 0, -1], // reaching in
    [.9, a + .16, .81, w + .6, .02, .98, -.08, -.1, 0, -1], // got them: heave
    [1.25, a + .16, .8, w + .84, .08, .96, .2, -.35, 0, -1], // leaning back on it
    [1.58, a, .85, w + .84, -.06, 1, .04, -.9, 0, -.45], // round they go
    [1.85, a - .4, .82, w + .8, -.56, .86, 0, -1, 0, -.05], // and shove
    [2.05, a - .42, .85, w + .78, -.3, 1, 0, -1, 0, -.15],
    [2.4, a, .92, w + .5, 0, 1, 0, -.15, 0, -1]], t), feet = [], n = H.s > 0 ? [0, 1] : [1, 0];
  feet[n[0]] = steps([[0, 0, a + .11, .07, w + .5], [.68, .96, a + .28, .07, w + .82], [1.36, 1.64, a + .02, .07, w + .66], [2.08, 2.36, a + .1, .07, w + .5]], t);
  feet[n[1]] = steps([[0, 0, a - .11, .07, w + .5], [.94, 1.22, a, .07, w + 1], [1.52, 1.8, a - .64, .07, w + .92], [1.94, 2.22, a - .1, .07, w + .52]], t);
  const F = haulFrame(H, H.s, gy), P = figure(F, [h0, h1, h2], [u0, u1, u2], [f0, f1, f2], feet, [[.24, -.08, .05], [.24, -.08, .05]]), on = ease((t - .12) / .36) * (1 - ease((t - HAUL.go) / .4)); if (on <= 0) return P;
  const v = victim(H, clamp(t, HAUL.grab, HAUL.go + .06), k), [l, r] = P[3].distanceTo(v[3]) + P[4].distanceTo(v[4]) < P[3].distanceTo(v[4]) + P[4].distanceTo(v[3]) ? [3, 4] : [4, 3], turnOver = clamp((t - 1.3) / .25, 0, 1); // each hand has a shoulder; as they're spun round, the hands change over
  const grip = i => v[i ? r : l].clone().lerp(v[1], .22), hands = [0, 1].map(i => P[7 + i].clone().lerp(turnOver > 0 && turnOver < 1 ? grip(i).lerp(v[1], .5 * Math.sin(PI * turnOver)) : grip(i), on)); const d = v[1].clone().sub(P[1]), far = clamp((P[3].distanceTo(hands[0]) + P[4].distanceTo(hands[1])) / 2 - .5, 0, .5), c = Math.cos(H.ry), q = Math.sin(H.ry), l2 = Math.hypot(d.x, d.z) || 1, da = (d.x * c - d.z * q) / l2 * far, dn = (d.x * q + d.z * c) / l2 * far * H.s; // no further than your arms: lean in for the rest
  return figure(F, [h0 + da * .45, h1 - far * .12, h2 + dn * .45], [u0 + da * 1.25, u1, u2 + dn * 1.25], [f0, f1, f2], feet, hands);
};
const dragOut = (H, c, who) => { // the driver appears in their seat with your hands on them
  const p = eject({ x: H.x, z: H.z, ry: H.ry, k: H.k }, c.e, c.d, c.s); if (c.trail) p.trail = c.trail; p.flee = 0; const pts = victim(H, HAUL.grab, p.h);
  p.rag = Object.assign(ragMake(pts, pts.map(hv)), { ped: true, k: p.h, lie: lerp(...HAUL.lie, Math.random()), haul: { H, t: HAUL.grab }, jk: { mine: true, jack: true, who, V: { x: H.x, z: H.z, ry: H.ry, k: H.k, len: KIND[H.k].len, v: 0 } } }); Object.assign(p, { x: pts[0].x, z: pts[0].z, y: 0, hurt: null, sp: 0, va: 0 }); return p;
};
const hauled = (p, i, dt) => { // each frame until they're let go
  const R = p.rag, h = R.haul, t = h.t += dt * HAUL.rate, P = victim(h.H, Math.min(t, HAUL.go), p.h); P.forEach((q, n) => R.p[n].copy(q));
  if (t >= HAUL.go) { const was = victim(h.H, HAUL.go - .02, p.h), k = HAUL.rate * HAUL.shove / .02, way = P[0].clone().sub(was[0]).setY(0).normalize(); R.o = P.map((q, n) => q.clone().addScaledVector(hD.subVectors(q, was[n]).multiplyScalar(k).addScaledVector(way, RAG.top.includes(n) ? HAUL.topple : 0), -RH)); R.haul = null; R.t = 0; thudFar(.3, Math.hypot(p.x - cam.position.x, p.z - cam.position.z), heardAt(p.x, p.z)); }
  else R.o.forEach((o, n) => o.copy(P[n])); p.x = P[0].x; p.z = P[0].z; p.y = Math.max(0, P[0].y - .7); pedSkin(p, i); return true;
};
const offRoad = (x, z, e, d, s) => { if (!e.one) return { e, d, s }; const q = { x, z }; rejoin(q); return q.trail || q.e ? q : null; }; // the A road has no pavement of its own: they make for the nearest one
const nicked = (V, c, who, H) => { witness('steal', V.x, V.z, { who }); if (H) return dragOut(H, c, who); if (!c.e?.one) return eject({ x: V.x, z: V.z, ry: V.ry, k: V.k }, c.e, c.d, c.s, { mine: true, jack: true, who }); };
const pullNow = (A, quick) => { // your hands are on them (or you've been whisked away, and they just get out)
  const v = A.vic, V = A.V; if (!v || v.out) return; v.out = true; const H = quick ? null : haulSpec(V, A.s); if (net.guest) netTell({ pull: H }); else v.p = nicked(V, v, me, H); say(V.k === 2 ? 'You\'ve nicked a bus!' : '“Oi! That\'s my ' + SPEC[V.k].n + '!”');
};
const haulMe = (A, V, dt) => { // your side of it, in place of the usual step through the door
  const v = A.vic, t = A.t += dt * HAUL.rate, H = v.H ||= haulSpec(V, A.s); A.all += dt; if (!v.from) { v.from = me.third && hero.visible ? heroJoints() : ragPose(RAG.rest, me.x, A.gy, me.z, me.face); V.k === 2 || doorTo(V, A.s, 1, 3.7); A.open = true; }
  if (t >= HAUL.grab - (net.guest ? HAUL.ahead : 0)) pullNow(A); const P = hauler(H, t, A.gy, v.p?.h || 1), k = ease(t / .3); if (k < 1) P.forEach((q, i) => q.lerpVectors(v.from[i], q, k));
  me.x = P[0].x; me.z = P[0].z; me.y = A.gy; me.cy = lerp(me.cy, P[2].y, 1 - Math.exp(-dt * 14)); me.vx = me.vz = 0; A.fist = Math.min(ease((t - .3) / .2), 1 - ease((t - HAUL.go) / .2)); v.P = P; me.gait ||= {}; gait(me.gait, 0, dt, .861);
  if (t > HAUL.go && t - dt * HAUL.rate <= HAUL.go) me.shake = Math.max(me.shake || 0, .06); const done = t >= HAUL.end; if (done) { v.done = true; A.t = .08; A.fist = 0; A.h0 = [me.x, me.z]; A.f0 = me.face = faceW(V, 0, -A.s); }
  if (me.third) { if (done) heroRest(); else { heroSkin(P); ragFrame(P); me.face = Math.atan2(rZ.x, rZ.z); } actCam(A, V, 0, dt); }
  else { const q = victim(H, clamp(t, HAUL.grab, HAUL.go), 1)[1], u = done ? 0 : 1 - Math.exp(-dt * 6), dx = q.x - me.x, dz = q.z - me.z; if (T0 - (me.looked ?? -9) > .6) { me.yaw = turn(me.yaw, Math.atan2(-dx, -dz), u); me.pitch = lerp(me.pitch, clamp(Math.atan2(q.y - me.cy, Math.hypot(dx, dz)), -.6, .1), u); } cam.position.set(me.x, me.cy, me.z); cam.rotation.set(me.pitch, me.yaw, 0); hero.visible = false; }
};
const handsOf = () => { const A = me.act; if (A?.kind !== 'in' || !A.vic) return null; return A.vic.done || !A.vic.P ? me.third && hero.visible ? heroJoints() : ragPose(RAG.rest, me.x, me.y, me.z, me.third ? me.face : me.yaw + PI) : A.vic.P; }; // what the other players see you doing
