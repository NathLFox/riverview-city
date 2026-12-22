// ---------- vehicles as real bodies: weight, spin, suspension and crashes ----------
const SPEC = [{ n: 'car', w: 1.66, h: 1.45, top: 38, acc: 9, m: 1, cg: .5, eye: [-.1, 1.2, .36] }, { n: 'van', w: 1.86, h: 2.2, top: 31, acc: 6.5, m: 1.7, cg: .7, eye: [.85, 1.8, .42] }, { n: 'bus', w: 2.4, h: 4.4, top: 22, acc: 4, m: 7, cg: 1.15, eye: [4.65, 2.2, .6] }];
const GRAV = 13, UP = new V3(0, 1, 0), v1 = new V3(), v2 = new V3(), v3 = new V3(), v4 = new V3(), v5 = new V3(), qt = new T.Quaternion(), qu = new T.Quaternion();
const boxOf = V => ({ x: V.x, z: V.z, w: V.len / 2, d: SPEC[V.k].w / 2, c: Math.cos(V.ry), s: Math.sin(V.ry) });
const gapTo = V => { const b = boxOf(V), dx = me.x - V.x, dz = me.z - V.z; return Math.hypot(Math.max(0, Math.abs(dx * b.c - dz * b.s) - b.w), Math.max(0, Math.abs(dx * b.s + dz * b.c) - b.d)); };
const left = [], loose = []; // vehicles the player has got out of, and ones knocked flying
const ride = () => { // the nearest vehicle within reach
  if (me.fly || me.car) return null; let best = 2.2, hitV = null; const look = (V, from) => { if (Math.abs(V.x - me.x) > 9 || Math.abs(V.z - me.z) > 9 || Math.abs((V.y || 0) - me.y) > 1) return; const g = gapTo(V); if (g < best) { best = g; hitV = { V, from, g }; } };
  for (const p of parked) if (!p.gone) look(p, 'parked'); for (const V of left) if (V.hp > 0) look(V, 'left'); for (const c of cars) if (c.v < 4) look(c, 'traffic'); return hitV;
};
const axes = V => { V.F.set(1, 0, 0).applyQuaternion(V.q); V.U.set(0, 1, 0).applyQuaternion(V.q); V.R.set(0, 0, 1).applyQuaternion(V.q); if (Math.abs(V.F.y) < .95) V.ry = Math.atan2(-V.F.z, V.F.x); const c = SPEC[V.k].cg; V.x = V.p.x - V.U.x * c; V.y = V.p.y - V.U.y * c; V.z = V.p.z - V.U.z * c; };
const makeRide = (k, col, x, z, ry) => {
  const S = SPEC[k], g = new T.Group(), L = KIND[k].len, put = (geo, m, px, shade) => { const o = new T.Mesh(geo, m); o.position.x = px; o.castShadow = o.receiveShadow = !!shade; g.add(o); return o; }, body = put(KIND[k].g, lam({ color: C(col).clone() }), 0, true);
  const lights = [put(carL.geometry, clM, L / 2), put(carT.geometry, clM, -L / 2)], glow = put(beam.geometry, beamM, L / 2); let dash = null;
  if (k < 2) {
    const b = new Batch(), [ex, ey, ez] = S.eye; b.box(ex + .86, ey - .37, 0, .5, .13, S.w - .22, '#23262b').box(ex - .1, ey - (k ? .62 : .245), 0, 1.6, .012, S.w - .2, '#2b2e34').box(ex + .62, ey - .27, ez, .06, .1, .34, '#15171a').box(ex + .585, ey - .25, ez - .07, .01, .06, .09, '#d8d4c4').box(ex + .585, ey - .25, ez + .07, .01, .06, .09, '#d8d4c4'); dash = put(b.build(), propMat, 0);
    const w = new Batch(); w.geo(new T.TorusGeometry(.17, .017, 6, 20), null, '#111316').box(0, -.015, 0, .32, .03, .02, '#111316'); const s = new T.Mesh(w.build(), propMat), h = new T.Group(); h.position.set(ex + .5, ey - .21, ez); h.rotation.set(0, -PI / 2, 0); s.rotation.x = -.35; h.add(s); dash.add(h); dash.wheel = s; dash.visible = false;
  }
  scene.add(g); const i = S.m / 12 * 1.15, hh = S.h * .9;
  const V = { k, col, len: L, g, body, lights, glow, dash, b: null, hp: 100, st: 0, f: 0, slip: 0, stun: 0, bad: 0, still: 0, life: 0, wheels: 0, wet: 0, broken: [false, false], x, y: 0, z, ry, p: new V3(x, S.cg, z), v: new V3(), w: new V3(), q: new T.Quaternion().setFromAxisAngle(UP, ry), F: new V3(1, 0, 0), U: new V3(0, 1, 0), R: new V3(0, 0, 1), I: new V3(i * (hh * hh + S.w * S.w), i * (L * L + S.w * S.w), i * (L * L + hh * hh)), dryAt: [x, z] };
  axes(V); return V;
};
const settle = V => { V.g.position.set(V.x, V.y, V.z); V.g.quaternion.copy(V.q); };
const floorAt = (x, z, y) => { // what is under this point: ground, ramp, roof, or nothing but river
  let g = y > -1 && dry(x, z) ? 0 : -9; rampUp.on = null; const r = rampUp(x, z, y); if (r > 0 && r > g) g = r; for (const b of near(x, z)) if (b.y1 > g && b.y1 <= y + .45) { const dx = x - b.x, dz = z - b.z; if (Math.abs(dx * b.c - dz * b.s) <= b.w && Math.abs(dx * b.s + dz * b.c) <= b.d) { g = b.y1; rampUp.on = null; } } return g;
};
const upright = (V, x = V.x, z = V.z) => { V.q.setFromAxisAngle(UP, V.ry); V.p.set(x, Math.max(0, floorAt(x, z, V.y + .6)) + SPEC[V.k].cg + .02, z); V.v.set(0, 0, 0); V.w.set(0, 0, 0); V.bad = 0; V.wet = 0; axes(V); settle(V); };
const spin = (V, t, out) => { out.copy(t).applyQuaternion(qt.copy(V.q).invert()); out.x /= V.I.x; out.y /= V.I.y; out.z /= V.I.z; return out.applyQuaternion(V.q); }; // torque to turn rate
const push = (V, r, j) => { V.v.addScaledVector(j, 1 / SPEC[V.k].m); V.w.add(spin(V, v5.crossVectors(r, j), v5)); };
const speedAt = (V, r, out) => out.crossVectors(V.w, r).add(V.v);
const heft = (V, r, n) => 1 / SPEC[V.k].m + v4.crossVectors(spin(V, v4.crossVectors(r, n), v4), r).dot(n);
// one contact: A is pushed along n at point pt; B may be another body or nothing
const ra = new V3(), rb = new V3(), vr = new V3(), tv = new V3(), jv = new V3();
const contact = (A, B, pt, n, bounce, grip) => {
  ra.subVectors(pt, A.p); speedAt(A, ra, vr); if (B) { rb.subVectors(pt, B.p); vr.sub(speedAt(B, rb, v3)); } const vn = vr.dot(n); if (vn >= 0) return 0;
  const j = -(1 + bounce) * vn / (heft(A, ra, n) + (B ? heft(B, rb, n) : 0)); tv.copy(vr).addScaledVector(n, -vn); const t = tv.length(); jv.copy(n).multiplyScalar(j); if (t > .05) { tv.multiplyScalar(1 / t); jv.addScaledVector(tv, -Math.min(grip * j, t / (heft(A, ra, tv) + (B ? heft(B, rb, tv) : 0)))); }
  push(A, ra, jv); if (B) push(B, rb, v3.copy(jv).negate()); return j;
};
// --- damage you can see
const crumple = (V, pt, n, amt) => {
  if (!V.shape) { V.body.geometry = V.body.geometry.clone(); V.shape = V.body.geometry.attributes.position.array.slice(); }
  const S = SPEC[V.k], P = V.body.geometry.attributes.position, a = P.array, o = V.shape, q = qu.copy(V.q).invert(), c = v1.subVectors(pt, V.p).applyQuaternion(q), d = v2.copy(n).applyQuaternion(q), R = 1.1 + amt * 1.6; c.y += S.cg; c.x = clamp(c.x, -V.len / 2, V.len / 2); c.z = clamp(c.z, -S.w / 2, S.w / 2);
  for (let i = 0; i < a.length; i += 3) { const D = Math.hypot(a[i] - c.x, (a[i + 1] - c.y) * .7, a[i + 2] - c.z); if (D > R) continue; const k = amt * (1 - D / R) * (1 + .5 * Math.sin(o[i] * 9 + o[i + 1] * 13 + o[i + 2] * 7)) * 1.5, m = [d.x, d.y - .12, d.z]; for (let e = 0; e < 3; e++) a[i + e] = o[i + e] + clamp(a[i + e] + m[e] * k - o[i + e], -.5, .5); }
  P.needsUpdate = true; V.body.geometry.computeVertexNormals(); if (amt > .1 && Math.abs(c.x) > V.len * .33) { const i = c.x > 0 ? 0 : 1; V.broken[i] = true; V.lights[i].visible = false; if (!i) V.glow.visible = false; }
};
const nil = () => new T.Matrix4().makeScale(0, 0, 0), bits = Array.from({ length: 260 }, () => ({ t: 0 })), puffs = Array.from({ length: 70 }, () => ({ t: 0 }));
const bitI = inst(new T.BoxGeometry(1, 1, 1), new T.MeshBasicMaterial(), bits.map(() => ({ m: nil(), c: '#fff' })), false, false), puffI = inst(new T.IcosahedronGeometry(1, 1), new T.MeshLambertMaterial({ transparent: true, opacity: .3, depthWrite: false }), puffs.map(() => ({ m: nil(), c: '#fff' })), false, false); bitI.frustumCulled = puffI.frustumCulled = false; let bitAt = 0, puffAt = 0;
const any = a => Array.isArray(a) ? a[Math.random() * a.length | 0] : a;
const fling = (x, y, z, n, col, sp, size = .06, life = .9) => { for (let k = 0; k < n; k++) { const i = bitAt++ % bits.length, a = Math.random() * 7; Object.assign(bits[i], { x, y, z, vx: Math.cos(a) * sp * Math.random(), vy: Math.random() * sp * .8, vz: Math.sin(a) * sp * Math.random(), t: life * (.5 + Math.random()), s: size * (.5 + Math.random()), r: a }); bitI.setColorAt(i, C(any(col))); } bitI.instanceColor.needsUpdate = true; };
const puff = (x, y, z, col, s, up = 1.4, life = 1.6) => { const i = puffAt++ % puffs.length; Object.assign(puffs[i], { x, y, z, vy: up, t: life, T: life, s, vx: (Math.random() - .5) * .8, vz: (Math.random() - .5) * .8 }); puffI.setColorAt(i, C(col)); puffI.instanceColor.needsUpdate = true; };
// --- street furniture that gives way
const flying = [], vanish = e => { e.o.setMatrixAt(e.i, M0.makeScale(0, 0, 0)); e.o.instanceMatrix.needsUpdate = true; };
const snapOff = (b, vx, vz) => {
  const e = b.prop, sp = Math.hypot(vx, vz), m = e.m.elements; unsolid(b); const o = new T.Mesh(e.o.geometry, e.o.material.clone()); if (e.c) o.material.color.copy(C(e.c)); o.castShadow = true; o.position.set(m[12], 0, m[14]); o.quaternion.setFromRotationMatrix(M1.extractRotation(e.m)); scene.add(o); vanish(e);
  const tall = e.x !== undefined; if (tall) { pools.setMatrixAt(lamps.indexOf(e), M0); pools.instanceMatrix.needsUpdate = true; e.x = 1e6; }
  const G = glowG.attributes.position; for (let i = 0; i < G.count; i++) if (Math.hypot(G.getX(i) - m[12], G.getZ(i) - m[14]) < 2) { G.setY(i, -99); G.needsUpdate = true; }
  flying.push({ o, tall, q0: o.quaternion.clone(), axis: new V3(vz, 0, -vx).normalize(), a: 0, w: tall ? .6 + sp * .06 : sp * .5, vx: vx * (tall ? .12 : .75), vy: tall ? 0 : 1.5 + sp * .16, vz: vz * (tall ? .12 : .75), t: 45 }); if (flying.length > 24) { const f = flying.shift(); scene.remove(f.o); f.o.material.dispose(); }
  fling(m[12], .6, m[14], 8, ['#c9c4b8', '#8d8577', '#444'], 4); puff(m[12], .3, m[14], '#b9b2a4', .5);
};
const rubble = dt => {
  bits.forEach((b, i) => { if (b.t <= 0) return; b.t -= dt; b.vy -= 13 * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; if (b.y < .03 && b.vy < 0 && b.y > -.5) { b.y = .03; b.vy *= -.35; b.vx *= .6; b.vz *= .6; } const s = b.t > 0 ? b.s : 0; bitI.setMatrixAt(i, M0.makeRotationY(b.r += dt * 9).scale(tmp.set(s * 1.6, s, s)).setPosition(b.x, b.y, b.z)); bitI.instanceMatrix.needsUpdate = true; });
  puffs.forEach((p, i) => { if (p.t <= 0) return; p.t -= dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; const u = 1 - Math.max(0, p.t) / p.T, s = p.t > 0 ? p.s * (.4 + u * 1.5) * Math.min(1, (1 - u) * 3) : 0; puffI.setMatrixAt(i, M0.makeRotationY(i + u).scale(tmp.set(s, s, s)).setPosition(p.x, p.y, p.z)); puffI.instanceMatrix.needsUpdate = true; });
  for (let i = flying.length; i--;) {
    const f = flying[i], o = f.o; f.t -= dt; if (f.t <= 0) { scene.remove(o); o.material.dispose(); flying.splice(i, 1); continue; } if (f.rest) continue; o.position.x += f.vx * dt; o.position.z += f.vz * dt;
    if (f.tall) { f.w += Math.sin(Math.max(.08, f.a)) * 4.5 * dt; f.a = Math.min(PI / 2 - .02, f.a + f.w * dt); f.vx *= Math.exp(-dt * 3); f.vz *= Math.exp(-dt * 3); if (f.a >= PI / 2 - .03) { thud(.3); f.rest = true; o.position.y = .12; } }
    else { f.vy -= 13 * dt; o.position.y += f.vy * dt; f.a += f.w * dt; if (o.position.y < .25 && f.vy < 0) { if (dry(o.position.x, o.position.z)) { o.position.y = .25; f.vy *= -.35; f.vx *= .55; f.vz *= .55; f.w *= .5; if (Math.abs(f.vy) < .6) { f.rest = true; f.a = Math.round(f.a / PI - .5) * PI + PI / 2; } } else if (o.position.y < -4) f.t = 0; } }
    o.quaternion.setFromAxisAngle(f.axis, f.a).multiply(f.q0);
  }
};
// --- turning parked, waiting and passing vehicles into loose bodies, and back again
const scrap = V => { scene.remove(V.g); V.body.material.dispose(); if (V.shape) V.body.geometry.dispose(); };
const eject = (V, e, d, s) => { // the driver gets out on the kerb side and legs it
  let p = peds[0], far = -1; for (const q of peds) { const r = farOff(q.x, q.z); if (r > far) { far = r; p = q; } } const [x, z] = loc(V.x, V.z, V.ry, 0, -SPEC[V.k].w / 2 - .6);
  Object.assign(p, { trail: null, e, d, s: clamp(s, 1, e.len - 1), side: 1, lat: 1, cross: false, wait: false, x, z, flee: 9, ry: Math.atan2(-Math.sin(V.ry), -Math.cos(V.ry)) });
};
const park = V => { // a vehicle comes to rest and becomes part of the scenery
  const S = SPEC[V.k]; if (V.driver && V.U.y > .5) eject(V, V.driver.e, V.driver.d, V.driver.s); V.driver = null; settle(V); V.v.set(0, 0, 0); V.w.set(0, 0, 0); V.f = V.still = V.life = 0; V.glow.visible = false; V.lights.forEach(o => o.visible = false); if (V.dash) V.dash.visible = false;
  const tipped = V.U.y < .5; V.b = solid(V.p.x, V.p.z, V.len, tipped ? Math.max(S.w, S.h) : S.w, tipped ? V.p.y + S.w / 2 : V.y + S.h, V.y - 1.5, V.ry); V.b.owner = V; left.push(V);
  if (left.length > 14) { const i = left.findIndex(o => Math.hypot(o.x - me.x, o.z - me.z) > 120); if (i >= 0) { const [o] = left.splice(i, 1); unsolid(o.b); scrap(o); } }
};
const letGo = V => { V.still = V.life = 0; loose.push(V); if (loose.length > 12) park(loose.splice(loose.findIndex(o => o !== V), 1)[0]); return V; };
const wake = b => { const o = b.owner; unsolid(b); if (o.g) { left.splice(left.indexOf(o), 1); o.b = null; return letGo(o); } o.gone = true; vanish(o); if (Math.random() < .4) alarm(); const V = makeRide(o.k, o.c, o.x, o.z, o.ry); V.lights.forEach(l => l.visible = false); V.glow.visible = false; V.wreck = true; return letGo(V); };
const relocate = c => { for (let i = 0; i < 12 && !drop(c, i < 8 ? 180 : 90); i++); };
const knock = c => { const V = makeRide(c.k, c.col, c.x, c.z, c.ry); V.v.copy(V.F).multiplyScalar(c.v); V.driver = { e: c.e, d: c.d, s: c.s }; V.wreck = true; relocate(c); return letGo(V); };
const struck = (V, dv, pt, n) => { // what a knock of dv metres a second does
  V.still = 0; if (dv < 2.2) return; const mine = V === me.car, d = Math.hypot(V.x - me.x, V.z - me.z); V.stun = Math.max(V.stun, Math.min(.9, dv * .07)); V.hp = Math.max(0, V.hp - Math.max(0, dv - 3.5) * 3.4); crumple(V, pt, n, clamp((dv - 2) * .028, .02, .42));
  if (T0 - (V.hitAt ?? -9) > .12) {
    V.hitAt = T0; if (d < 90) { const q = 1 / (1 + d * .06); thud(Math.min(1, dv / 14) * q); if (dv > 6) smash(Math.min(1, dv / 18) * q); } fling(pt.x, pt.y, pt.z, Math.min(26, dv * 1.6), ['#ffd27a', '#ffb13b', '#fff1c4'], 2 + dv * .45, .045, .5);
    if (dv > 6) { fling(pt.x, pt.y + .3, pt.z, Math.min(30, dv * 1.8), ['#bfe0ea', '#8fb4c2', '#2a2c30', V.col], 2 + dv * .35, .09, 1.5); for (let i = 0; i < 3; i++) puff(pt.x, pt.y, pt.z, '#c9c4ba', .28 + dv * .01); }
  }
  if (mine) { me.shake = Math.min(.5, Math.max(me.shake || 0, dv * .022)); if (V.hp === 0 && !V.dead) { V.dead = true; say('She\'s had it, find another motor'); } }
};
const cp = new V3(), nn = new V3(), old = new V3();
const strike = (V, B, pt, n) => { const j = contact(V, B, pt, n, .16, .3); if (j) { struck(V, j / SPEC[V.k].m, pt, n); if (B) struck(B, j / SPEC[B.k].m, pt, n.clone().negate()); } };
const railings = V => { let hit = 0; for (const r of rail) { const e = r.m.elements; if (!r.gone && r.o && Math.abs(e[12] - V.x) < 4.5 && Math.abs(e[14] - V.z) < 4.5) { r.gone = true; vanish(r); hit++; } } if (hit) { thud(.6); fling(V.x, 1, V.z, 16, '#26343f', 6, .12, 1.4); V.hp = Math.max(1, V.hp - 5); } };
const physics = (V, dt, drive) => { // returns true once it has gone under water
  const S = SPEC[V.k], B = S.cg, len = V.len, r = Math.min(S.w / 2, 1), rows = Math.max(2, Math.ceil((len - 2 * r) / (r * 1.3))), n = Math.max(Math.ceil(dt * 200), Math.ceil((V.v.length() + V.w.length() * len / 2) * dt / .25)), h = dt / n, kw = S.m * 170 / 4, cw = S.m * 12.5 / 4, sag = GRAV / 170;
  V.stun = Math.max(0, V.stun - dt); let wheels = 0;
  for (let i = 0; i < n; i++) {
    old.copy(V.p); V.v.y -= GRAV * h; wheels = 0;
    if (V.U.y > .25) for (const a of [-1, 1]) for (const b of [-1, 1]) { // a spring at each wheel
      v1.set(a * len * .31, -B, b * (S.w / 2 - .12)).applyQuaternion(V.q); const x = V.p.x + v1.x, y = V.p.y + v1.y, z = V.p.z + v1.z, g = floorAt(x, z, y), on = rampUp.on, pen = Math.min(.4, g + sag - y); if (pen <= 0) continue; wheels++;
      nn.set(0, 1, 0); if (on) nn.set(-on.c * rampUp.slope, 1, on.s * rampUp.slope).normalize(); speedAt(V, v1, v2); const f = kw * pen - cw * v2.dot(nn); if (f > 0) push(V, v2.copy(v1), v3.copy(nn).multiplyScalar(f * h));
    }
    if (wheels > 1) { // tyres: drive, brake and grip
      const g = wheels / 4, f = V.v.dot(V.F), s = V.v.dot(V.R); let f1 = f, s1, yr = 0;
      if (drive) {
        const { go, steer, hand } = drive, a = Math.abs(f), alive = V.hp > 0 ? .55 + .45 * Math.min(1, V.hp / 60) : 0; V.st = lerp(V.st, steer, 1 - Math.exp(-h * (V.k === 2 ? 4 : 7))); s1 = s * Math.exp(-h * (hand ? 1.5 : V.stun > 0 ? 2.2 : 9) * g);
        if (go && f * go < -.4) f1 += go * 17 * h * g; else if (go > 0) f1 += go * S.acc * alive * Math.max(0, 1 - f / (S.top * (.5 + alive / 2))) * h * g; else if (go < 0) f1 += go * S.acc * .7 * Math.min(1, alive * 2) * Math.max(0, 1 + f / 8) * h * g; else f1 -= Math.sign(f) * Math.min(a, 1.6 * h);
        if (hand) f1 -= Math.sign(f1) * Math.min(Math.abs(f1), 8 * h * g);
        yr = V.st * Math.sign(f) * Math.min(a * .68 / (len * .62), 12.5 / Math.max(a, 1), 1.9) * (hand && a > 4 ? 1.5 : 1);
      } else { f1 -= Math.sign(f) * Math.min(Math.abs(f), 4.5 * h * g); s1 = s - Math.sign(s) * Math.min(Math.abs(s), 9 * h * g); }
      v1.copy(V.F).multiplyScalar((f1 - f) * S.m).addScaledVector(V.R, (s1 - s) * S.m); V.v.addScaledVector(v1, 1 / S.m); V.w.add(spin(V, v2.crossVectors(v3.copy(V.U).multiplyScalar(-B * .3), v1), v2)); // a touch of lean and dive
      V.w.addScaledVector(V.U, (yr - V.w.dot(V.U)) * Math.min(1, h * (V.stun > 0 ? 1.5 : drive ? 14 : 3) * g)); V.slip = Math.abs(s);
    } else if (!wheels && drive) { V.w.multiplyScalar(Math.exp(-h * .8)); V.w.addScaledVector(v1.crossVectors(V.U, UP), h * 5); V.slip = 0; } // ease level in the air
    V.p.addScaledVector(V.v, h); const w = V.w.length(); if (w > 14) V.w.multiplyScalar(14 / w); qt.set(V.w.x * h / 2, V.w.y * h / 2, V.w.z * h / 2, 0).multiply(V.q); V.q.set(V.q.x + qt.x, V.q.y + qt.y, V.q.z + qt.z, V.q.w + qt.w).normalize(); axes(V);
    let lift = 0; for (const a of [-.48, .48]) for (const b of [-.46, .46]) for (const top of [0, 1]) { // the bodywork scraping the ground
      v1.set(a * len * (top && V.k < 2 ? .6 : 1), (top ? S.h - .03 : .24) - B, b * S.w).applyQuaternion(V.q); cp.copy(V.p).add(v1); const g = floorAt(cp.x, cp.z, cp.y + .35), d = g - cp.y; if (d <= 0 || d > 1.2) continue; lift = Math.max(lift, d); cp.y = g;
      const j = contact(V, null, cp, UP, .12, .5) / S.m; if (j > 3.2) struck(V, j * .55, cp, UP); else if (V.v.length() > 5 && Math.random() < .05) fling(cp.x, g + .05, cp.z, 1, '#ffc35a', 3, .04, .4);
    }
    V.p.y += lift * .5;
    for (let j = 0; j <= rows; j++) { // walls, street furniture and other vehicles
      const o = -len / 2 + r + (len - 2 * r) * j / rows, half = S.h / 2 * Math.abs(V.U.y) + S.w / 2 * (1 - Math.abs(V.U.y)), here = () => { v1.set(o, S.h / 2 - B, 0).applyQuaternion(V.q); cp.copy(V.p).add(v1); }; here();
      const meet = (box, other, hitY, into, share) => { // push apart, then knock
        const p = pushOut(box, cp.x, cp.z, r); if (!p) return; const dx = p[0] - cp.x, dz = p[1] - cp.z, q = Math.hypot(dx, dz); if (q < 1e-6) return; const n = new V3(dx / q, 0, dz / q), O = other(into(n), n); if (O === false) return; const k = O ? share ?? SPEC[O.k].m / (SPEC[O.k].m + S.m) : 1;
        V.p.x += dx * k; V.p.z += dz * k; if (O) { O.p.x -= dx * (1 - k); O.p.z -= dz * (1 - k); axes(O); } strike(V, O, new V3(cp.x + dx * k - n.x * r, hitY, cp.z + dz * k - n.z * r), n); axes(V); here();
      }, own = n => -(V.v.x * n.x + V.v.z * n.z);
      for (const b of [...near(cp.x, cp.z)]) { if (b.y1 < cp.y - half + .4 || b.y0 > cp.y + half - .1) continue; meet(b, (into, n) => { if (b.prop && into > 4.5 - S.m * .3) { snapOff(b, V.v.x, V.v.z); V.v.multiplyScalar(1 - .07 / S.m); struck(V, 3.4 / S.m, cp, n); return false; } return b.owner && into > 2.2 ? wake(b) : null; }, Math.min(cp.y, b.y1 - .05), own); }
      for (const c of cars) { if (Math.abs(c.x - cp.x) > 8 || Math.abs(c.z - cp.z) > 8 || V.y > SPEC[c.k].h - .3) continue; meet(boxOf(c), into => { if (into > 2.6) return knock(c); c.v = 0; if (into > 1 && Math.random() < .3) honk(4); return null; }, cp.y, n => -((V.v.x - Math.cos(c.ry) * c.v) * n.x + (V.v.z + Math.sin(c.ry) * c.v) * n.z)); }
      for (const O of me.car && me.car !== V ? [...loose, me.car] : [...loose]) { if (O === V || Math.abs(O.x - cp.x) > 8 || Math.abs(O.z - cp.z) > 8 || Math.abs(O.p.y - cp.y) > (SPEC[O.k].h + S.h) / 2 - .2) continue; meet(boxOf(O), () => O, cp.y, own); }
    }
    // the river edge holds you at low speed; go fast enough and you are through the railings
    if (V.y < .6 && V.y > -.4) { let wet = 0; for (const a of [-.5, 0, .5]) for (const b of [-.5, .5]) { const q = loc(V.x, V.z, V.ry, a * len, b * S.w); if (!dry(q[0], q[1])) wet++; } if (wet && !V.wet) { if (Math.hypot(V.v.x, V.v.z) < 9) { V.p.copy(old); V.v.x *= -.25; V.v.z *= -.25; wet = 0; axes(V); } else railings(V); } V.wet = wet; if (!wet && wheels > 2) V.dryAt = [V.x, V.z]; } else V.wet = 6;
    const ex = clamp(V.p.x, B0.x0 + 3, B0.x1 - 3), ez = clamp(V.p.z, B0.z0 + 3, B0.z1 - 3); if (ex !== V.p.x || ez !== V.p.z) { if (ex !== V.p.x) V.v.x *= -.3; if (ez !== V.p.z) V.v.z *= -.3; V.p.x = ex; V.p.z = ez; axes(V); if (drive && T0 - edgeAt > 6) { edgeAt = T0; say('That\'s the edge of Riverview'); } }
  }
  V.wheels = wheels; V.f = V.v.dot(V.F); settle(V); if (V.hp < 45 && Math.random() < dt * (V.hp > 0 ? 7 : 12)) { const p = v1.set(len * (V.k === 2 ? -.42 : .36), S.h * .6 - B, 0).applyQuaternion(V.q).add(V.p); puff(p.x, p.y, p.z, V.hp > 20 ? '#d8d6d0' : '#4a4a4c', .24, 1.5, 1.7); }
  return V.y < -1.7;
};
const splash = V => { plop(1 / (1 + Math.hypot(V.x - me.x, V.z - me.z) * .03)); fling(V.x, -1.5, V.z, 60, ['#dff2f8', '#9fd0e0', '#6db3cc'], 11, .16, 1.5); for (let i = 0; i < 8; i++) puff(V.x + (Math.random() - .5) * 4, -2, V.z + (Math.random() - .5) * 4, '#e6f4f8', .7, 4.5, 1.1); };
function wrecks(dt) {
  for (const V of [...loose]) {
    if (!loose.includes(V)) continue; const under = physics(V, dt, null); if (!loose.includes(V)) continue; const off = () => loose.splice(loose.indexOf(V), 1); if (under) { off(); splash(V); scrap(V); continue; }
    V.still = V.v.length() < .5 && V.w.length() < .4 ? V.still + dt : 0; V.life += dt; if (V.still > .7 || V.life > 25 || farOff(V.x, V.z) > 300) { off(); if (V.U.y > .97 && V.y < .3) upright(V); park(V); }
  }
  if (frames % 120 === 0) for (const V of [...left]) if (V.wreck && Math.hypot(V.x - me.x, V.z - me.z) > 160 && at(V.x, V.z) & DRIVE) { left.splice(left.indexOf(V), 1); unsolid(V.b); scrap(V); } // towed away
  rubble(dt);
}
const getIn = ({ V, from }) => {
  let car; const n = SPEC[V.k].n;
  if (from === 'left') { car = V; unsolid(V.b); V.b = null; left.splice(left.indexOf(V), 1); upright(V); say('Back behind the wheel'); }
  else if (from === 'parked') { V.gone = true; unsolid(V.b); vanish(V); car = makeRide(V.k, V.c, V.x, V.z, V.ry); if (Math.random() < .35) { alarm(); say('You\'ve set the alarm off!'); } else say('You\'ve nicked a ' + n); }
  else { const { e, d, s } = V; car = makeRide(V.k, V.col, V.x, V.z, V.ry); eject(V, e, d, s); relocate(V); honk(0); say(V.k === 2 ? 'You\'ve nicked a bus!' : '“Oi! That\'s my ' + n + '!”'); }
  car.wreck = false; me.car = car; Object.assign(me, { x: car.x, z: car.z, vx: 0, vy: 0, vz: 0, boom: 0, looked: -9, jump: null }); hero.visible = false; if (!me.third) { me.yaw = car.ry - PI / 2; me.pitch = -.04; } driveUI(); settle(car);
};
const getOut = force => {
  const V = me.car; if (!V) return true; const moving = V.v.length() > 4; if (!force && moving) { say('Slow down first'); return false; }
  const w = SPEC[V.k].w / 2 + .6, l = V.len / 2 + .7; let spot;
  for (const [a, c] of [[0, w], [0, -w], [-l * .6, w], [-l * .6, -w], [l * .6, w], [l * .6, -w], [-l, 0], [l, 0], [0, w + 1], [0, -w - 1]]) { const [x, z] = loc(V.x, V.z, V.ry, a, c), y = floorAt(x, z, V.y + .5); if (y > -1 && near(x, z).every(q => q.y0 > y + 1.7 || q.y1 <= y + .45 || !pushOut(q, x, z, .36)) && cars.every(o => Math.abs(o.x - x) > 7 || Math.abs(o.z - z) > 7 || !pushOut(boxOf(o), x, z, .36))) { spot = [x, z, y]; break; } }
  if (!spot && !force) { say('No room to get out here'); return false; } if (!spot) spot = [V.x, V.z, Math.max(0, V.y)];
  me.car = null; if (moving || V.wheels < 3) letGo(V); else park(V); V.dash && (V.dash.visible = false);
  Object.assign(me, { x: spot[0], z: spot[1], y: spot[2], vx: 0, vy: 0, vz: 0, cy: spot[2] + 1.68, boom: 0, side: 0, face: V.ry + PI / 2, ground: true }); if (!spot[2]) me.safe = [spot[0], spot[1]]; driveUI(); engine(0, 0, 0); return true;
};
const driveUI = () => { const on = !!me.car; $('hud').classList.toggle('driving', on); $('speed').hidden = !on; $('dot').hidden = on || me.third; $('jump').textContent = on ? 'Brake' : 'Jump'; if (!on) keys.Space = false; };
function drive(dt) {
  const V = me.car, K = SPEC[V.k], e = k => 1 - Math.exp(-dt * k), go1 = clamp((keys.KeyW || keys.ArrowUp ? 1 : 0) - (keys.KeyS || keys.ArrowDown ? 1 : 0) - stick.y * 1.2, -1, 1), steer = clamp((keys.KeyA || keys.ArrowLeft ? 1 : 0) - (keys.KeyD || keys.ArrowRight ? 1 : 0) - stick.x, -1, 1), r0 = V.ry;
  const under = physics(V, dt, { go: go1, steer, hand: !!keys.Space }), v = Math.abs(V.f); Object.assign(me, { x: V.x, z: V.z, y: Math.max(0, V.y), vx: V.v.x, vz: V.v.z });
  if (under) { const q = go(...V.dryAt); splash(V); me.car = null; driveUI(); engine(0, 0, 0); scrap(V); say('Straight in the river!'); Object.assign(me, { x: q[0], z: q[1], y: 0, vx: 0, vy: 0, vz: 0, cy: 1.68, boom: 0, ground: true, safe: [q[0], q[1]] }); me.yaw = Math.atan2(me.x - V.x, me.z - V.z); me.face = me.yaw + PI; me.pitch = -.1; return; }
  if (V.wheels === 0 && V.y > .25) { me.jump ||= { x: V.x, z: V.z, t: 0 }; me.jump.t += dt; } else if (me.jump && V.wheels > 1) { const j = me.jump, far = Math.hypot(V.x - j.x, V.z - j.z); if (j.t > .55 && far > 6) say('Jump: ' + Math.round(far) + ' m, ' + j.t.toFixed(1) + ' s'); me.jump = null; }
  if ((V.U.y < .45 || V.wheels < 3) && V.v.length() < 1 && V.w.length() < 1) { V.bad += dt; if (V.bad > 1.8) { const q = V.wet ? V.dryAt : [V.x, V.z]; upright(V, q[0], q[1]); say('Back on your wheels'); } } else V.bad = 0;
  engine(v, V.hp > 0 ? Math.abs(go1) : 0, V.wheels > 1 ? V.slip : 0); V.glow.visible = U.night.value > .01 && !V.broken[0]; V.lights.forEach((o, i) => o.visible = !V.broken[i]); if (V.dash) { V.dash.visible = !me.third; V.dash.wheel.rotation.z = V.st * 1.9; }
  me.shake = (me.shake || 0) * Math.exp(-dt * 6); const idle = T0 - (me.looked ?? -9) > 1.1, back = V.ry - PI / 2; hero.visible = false;
  if (!me.third) { me.yaw += Math.atan2(Math.sin(V.ry - r0), Math.cos(V.ry - r0)); if (idle && v > 1) { me.yaw = turn(me.yaw, back, e(3)); me.pitch = lerp(me.pitch, -.04, e(2)); } const [ex, ey, ez] = K.eye; cam.position.set(ex, ey - K.cg, ez).applyQuaternion(V.q).add(V.p); cam.rotation.set(me.pitch, me.yaw, 0); cam.quaternion.premultiply(qt.copy(V.q).multiply(qu.setFromAxisAngle(UP, -V.ry))); }
  else {
    if (idle && v > 1) { const rev = V.f < -2 && V.stun <= 0; me.yaw = turn(me.yaw, rev ? back + PI : back, e(rev ? 1.6 : V.wheels ? 3.2 : 1)); me.pitch = lerp(me.pitch, -.16, e(2)); }
    const sn = Math.sin(me.yaw), cs = Math.cos(me.yaw), sp = Math.sin(me.pitch), cq = Math.cos(me.pitch); V.camY = lerp(V.camY ?? V.y, V.y, e(9)); const y = Math.max(.4, V.camY + K.h + .55), d = reach(V.x, y, V.z, sn * cq, -sp, cs * cq, (V.len * .9 + 2.6) * (cam.aspect < 1 ? 1.4 : 1) * me.zoom / 3.6); me.boom = d < me.boom ? d : lerp(me.boom, d, e(5));
    cam.position.set(V.x + sn * cq * me.boom, y - sp * me.boom, V.z + cs * cq * me.boom); cam.rotation.set(me.pitch, me.yaw, 0);
  }
  if (!calm && me.shake > .005) for (const a of ['x', 'y', 'z']) cam.position[a] += (Math.random() - .5) * me.shake;
  const fov = (cam.aspect < 1 ? 82 : 70) + (calm ? 0 : Math.min(15, v * .45)); if (Math.abs(cam.fov - fov) > .05) { cam.fov = lerp(cam.fov, fov, e(4)); cam.updateProjectionMatrix(); }
  if (frames % 4 === 0) { $('mph').textContent = Math.round(V.v.length() * 2.237); $('hp').style.width = V.hp + '%'; $('hp').style.background = V.hp > 45 ? '' : '#c9222a'; }
}
// people leap out of the way of anything on the loose
const dodge = (p, dt) => {
  for (const V of me.car ? [me.car, ...loose] : loose) {
    const rx = p.x - V.x, rz = p.z - V.z; if (Math.abs(rx) > 44 || Math.abs(rz) > 44 || V.y > 2.2) continue; const v = Math.hypot(V.v.x, V.v.z), b = boxOf(V); if (V.U.y < .8) b.d = Math.max(b.d, SPEC[V.k].h * .7);
    if (v > 2) { const fx = V.v.x / v, fz = V.v.z / v, u = rx * fx + rz * fz, w = rz * fx - rx * fz, wide = Math.abs(V.f) > v * .9 && V.U.y > .8 ? b.d : V.len / 2; if (u > -V.len / 2 && u < V.len / 2 + v * .9 + 1 && Math.abs(w) < wide + 1.2) { const s = w >= 0 ? 1 : -1; p.x -= fz * s * 6.5 * dt; p.z += fx * s * 6.5 * dt; p.ry = Math.atan2(-fz * s, fx * s); p.walk = 1; p.ph += dt * 14; p.flee = Math.max(p.flee || 0, 2); } }
    const q = pushOut(b, p.x, p.z, .35); if (q) { p.x = q[0]; p.z = q[1]; p.flee = 2; }
  }
};

