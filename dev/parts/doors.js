// ---------- getting in and out: a door that swings on its hinge, and a body posed through the opening ----------
const DOOR = k => { // in car space: hinge (front) and back edge along the car, sill, waistline and roof heights, where the glass starts, and whether it lifts upward
  const S = SPEC[k], ex = S.eye[0];
  if (k === 0) return { f: .92, b: -.38, y0: .36, belt: .95, top: 1.37, gf: .3, up: false };
  if (k === 1) return { f: 1.7, b: .38, y0: .45, belt: 1.18, top: 2, gf: 1.1, up: false };
  if (k === 2) return null; // the bus has a folding door at the front, so you just step up
  return { f: ex + .85, b: ex - .6, y0: .3, belt: S.h * .58, top: S.h - .07, gf: ex + .45, up: k === 4 || k >= 6 };
};
const doors = new Set(), ease = u => { u = clamp(u, 0, 1); return u * u * (3 - 2 * u); };
const doorOf = (V, s) => {
  if (V.door && V.door.s === s) return V.door; const D = DOOR(V.k); if (!D) return null; if (V.door) { V.g.remove(V.door.p); V.g.remove(V.door.gap); doors.delete(V.door); }
  const hw = SPEC[V.k].w / 2, L = D.f - D.b, col = '#' + C(V.col).getHexString(), gl = D.gf - D.b, gx = (D.gf + D.b) / 2 - D.f, b = new Batch();
  b.box(-L / 2, D.y0, s * .03, L, D.belt - D.y0, .06, col).box(gx, D.top - .05, s * .03, gl, .05, .05, col).box(D.b - D.f + .03, D.belt, s * .03, .06, D.top - D.belt, .05, col).box(gx, D.belt, s * .03, gl - .04, D.top - D.belt - .05, .02, '#1c2a34');
  b.box(-L / 2, D.y0 + .05, -s * .002, L - .08, D.belt - D.y0 - .1, .012, '#3a3d44').box(D.b - D.f + .22, D.belt - .13, s * .068, .16, .035, .03, '#2a2c30'); // the inside trim and the handle
  const p = new T.Group(), m = new T.Mesh(b.build(), propMat); m.castShadow = true; p.add(m); p.position.set(D.f, 0, s * (hw + .005)); p.visible = false; V.g.add(p);
  const gb = new Batch(); gb.box((D.f + D.b) / 2, D.y0 + .02, s * (hw + .004), L - .05, D.belt - D.y0 - .03, .004, '#141619'); const gap = new T.Mesh(gb.build(), propMat); gap.visible = false; V.g.add(gap);
  return V.door = { p, gap, s, up: D.up, a: 0, to: 0, rate: 2.4 };
};
const doorTo = (V, s, to, rate = 2.4) => { const d = doorOf(V, s); if (d) { d.to = to; d.rate = rate; doors.add(d); } };
const moveDoors = dt => { for (const d of doors) { d.a += clamp(d.to - d.a, -d.rate * dt, d.rate * dt); const ang = ease(d.a) * 1.15; if (d.up) d.p.rotation.set(0, 0, -ang); else d.p.rotation.set(0, d.s * ang, 0); d.p.visible = d.gap.visible = d.a > .003; if (d.a === d.to) { doors.delete(d); if (!d.to) thud(-.3); } } };
const seatOf = V => { const [ex, ey, ez] = SPEC[V.k].eye; return V.k === 2 ? [ex - .35, ey - .78, ez] : [ex - .28, ey - .74, ez]; };
const toW = (V, a, c, y = 0) => { const [x, z] = loc(V.x, V.z, V.ry, a, c); return [x, V.y + y, z]; };
const toL = (V, x, z) => { const dx = x - V.x, dz = z - V.z, c = Math.cos(V.ry), s = Math.sin(V.ry); return [dx * c - dz * s, dx * s + dz * c]; };
const faceW = (V, dx, dz) => { const c = Math.cos(V.ry), s = Math.sin(V.ry); return Math.atan2(dx * c + dz * s, -dx * s + dz * c); };
const clearAt = (x, z, y) => y > -1 && near(x, z).every(q => q.y0 > y + 1.7 || q.y1 <= y + .45 || !pushOut(q, x, z, .36)) && cars.every(o => Math.abs(o.x - x) > 7 || Math.abs(o.z - z) > 7 || !pushOut(boxOf(o), x, z, .36));
const standAt = (V, s) => V.k === 2 ? [3.7, s * (SPEC[2].w / 2 + .5)] : [seatOf(V)[0] + .05, s * (SPEC[V.k].w / 2 + .5)];
const posed = o => { // the figure placed by hand: hips, facing, lean, how far each leg has folded into a seat, legs lifted over the sill, arms reaching
  hero.position.set(o.h[0], o.h[1] + .07, o.h[2]); heroIn.position.y = -.95; hero.rotation.set(o.tilt, o.face, 0); const sit = (o.sit[0] + o.sit[1]) / 2;
  legs.forEach((l, i) => { const w = o.sit[i], k = o.lift[i]; l.hip.rotation.x = -1.4 * w - .55 * k; l.knee.rotation.x = .06 + .75 * w + 1.2 * k; });
  arms.forEach((a, i) => { const q = i ? 1 : -1, r = o.reach[i]; a.sh.rotation.set(-.8 * sit - r, 0, q * (.07 + .12 * r)); a.el.rotation.x = -.15 - .55 * sit + .1 * r; });
  torso.rotation.y = 0; headG.rotation.set(-o.tilt * .6, 0, 0);
};
const enterCar = r => { // walk to the driver's door, open it, get in, shut it
  if (me.act) return; const x0 = me.x, z0 = me.z, y0 = me.y, yaw = me.yaw, pitch = me.pitch, boom = me.boom; getIn(r); const V = me.car; if (!V) return;
  const hw = SPEC[V.k].w / 2, st = seatOf(V), [la, lc] = toL(V, x0, z0), s = V.k === 2 ? -1 : Math.abs(st[2]) < .1 && lc < 0 ? -1 : 1, Q = standAt(V, s), ends = V.len / 2 + .7, path = [];
  if (!(Math.sign(lc) === s && Math.abs(lc) > hw * .6)) { const e = Math.abs(la) > V.len / 2 ? Math.sign(la) * ends : V.k === 2 || Math.abs(la - ends) < Math.abs(la + ends) ? ends : -ends; if (Math.abs(la) <= V.len / 2 + .2) path.push([e, Math.sign(lc || 1) * (hw + .7)]); path.push([e, s * (hw + .7)]); }
  path.push(Q); Object.assign(me, { x: x0, z: z0, y: y0, yaw, pitch, boom, vx: 0, vz: 0, act: { kind: 'in', V, s, t: 0, path, gy: y0, sp: 0, all: 0, d0: boom } });
};
const leaveCar = () => { // open the door, swing out, stand, step clear and shut it
  const V = me.car; if (!V || me.act) return; if (V.v.length() > 1.5 || V.wheels < 3 || V.U.y < .8) return getOut();
  let pick = null; for (const s of V.k === 2 ? [-1, 1] : [1, -1]) { const Q = standAt(V, s), [x, , z] = toW(V, Q[0], Q[1]), y = floorAt(x, z, V.y + .5); if (Math.abs(y - V.y) < .3 && clearAt(x, z, y)) { pick = { s, Q, y }; break; } }
  if (!pick) return getOut(); const { s, Q } = pick, hw = SPEC[V.k].w / 2, st = seatOf(V); let Q2 = [V.k === 2 ? 3.2 : st[0] - .5, s * (hw + .95)]; { const [x, , z] = toW(V, Q2[0], Q2[1]); if (!clearAt(x, z, pick.y)) Q2 = Q; }
  me.car = null; settle(V); V.v.set(0, 0, 0); V.w.set(0, 0, 0); V.f = 0; V.dash && (V.dash.visible = false); /* it only becomes solid once you are out, so the camera is not shut inside it */ driveUI(); engine(0, 0, 0); if (V.k !== 2) doorTo(V, s, 1, 2.6);
  const h = toW(V, st[0], st[2], st[1]); Object.assign(me, { act: { kind: 'out', V, s, t: 0, Q, Q2, gy: pick.y, d0: me.boom }, x: h[0], z: h[2], y: pick.y, vx: 0, vz: 0, vy: 0, ground: true, face: faceW(V, 1, 0), cy: h[1] + .8 });
};
const endAct = () => { // finish at once (a teleport, or the river)
  const A = me.act; if (!A) return; me.act = null; const d = A.V.door; if (d) { d.a = d.to = 0; doors.add(d); }
  if (A.kind === 'out') park(A.V); if (A.kind === 'in') { hero.visible = false; Object.assign(me, { x: A.V.x, z: A.V.z, y: Math.max(0, A.V.y), boom: 0 }); } else { const [x, , z] = toW(A.V, A.Q2[0], A.Q2[1]); Object.assign(me, { x, z, y: A.gy, cy: A.gy + 1.68 }); }
};
const actCam = (A, V, w, dt) => { // a directed camera: over your shoulder on the door side, blending into the car camera (w = 1) at the hand-over
  const e = k => 1 - Math.exp(-dt * k), K = SPEC[V.k], back = V.ry - PI / 2;
  if (T0 - (me.looked ?? -9) > 1.1) { { const ty = turn(back + A.s * .55, back, w), df = Math.atan2(Math.sin(ty - me.yaw), Math.cos(ty - me.yaw)), lim = (A.kind === 'in' && A.path.length ? .7 : 1.2) * dt; me.yaw += clamp(df * e(A.kind === 'in' && A.path.length ? 1.5 : 2.5), -lim, lim); } /* a steady swing, never a whip round */ me.pitch = lerp(me.pitch, lerp(-.2, -.16, w), e(2)); } // the mouse still looks round; the camera takes over again after a second
  const sn = Math.sin(me.yaw), cs = Math.cos(me.yaw), sp = Math.sin(me.pitch), cq = Math.cos(me.pitch), hy = me.cy + .06, side = reach(me.x, hy, me.z, cs, 0, -sn, .5) * (1 - w);
  A.side = A.side === undefined ? me.side * (1 - w) : side < A.side ? side : lerp(A.side, side, e(5));
  V.camY = V.camY ?? V.y; const px = lerp(me.x + cs * A.side, V.x, w), py = lerp(hy, Math.max(.4, V.camY + K.h + .55), w), pz = lerp(me.z - sn * A.side, V.z, w);
  const carD = A.kind === 'out' ? A.d0 : (V.len * .9 + 2.6) * (cam.aspect < 1 ? 1.4 : 1) * me.zoom / 3.6, headD = A.kind === 'in' ? lerp(A.d0, me.zoom, ease(A.all / .8)) : me.zoom;
  const dd = reach(px, py, pz, sn * cq, -sp, cs * cq, lerp(headD, carD, w)); A.boom = A.boom === undefined || dd < A.boom ? dd : lerp(A.boom, dd, e(5));
  cam.position.set(px + sn * cq * A.boom, py - sp * A.boom, pz + cs * cq * A.boom); cam.rotation.set(me.pitch, me.yaw, 0); hero.visible = A.boom > .75 && w < .999; me.boom = A.boom; me.side = A.side;
};
function act(dt) {
  const A = me.act, V = A.V, s = A.s, st = seatOf(V), seat = toW(V, st[0], st[2], st[1]), e = k => 1 - Math.exp(-dt * k), arm = s > 0 ? 0 : 1, bus = V.k === 2;
  const faceCar = faceW(V, 0, -s), faceOut = faceW(V, 0, s), faceFwd = faceW(V, 1, 0), moving = keys.KeyW || keys.KeyA || keys.KeyS || keys.KeyD || keys.ArrowUp || keys.ArrowDown || keys.ArrowLeft || keys.ArrowRight || Math.hypot(stick.x, stick.y) > .3;
  let v = 0, P = null, done = false, w = 0; A.t += dt; A.all += dt; const t = A.t, two = (a, b) => { const r = [0, 0]; r[arm] = a; r[1 - arm] = b; return r; };
  if (A.kind === 'in' && A.path.length) { // walking round to the door
    const [a, c] = A.path[0], [tx, , tz] = toW(V, a, c), dx = tx - me.x, dz = tz - me.z, d = Math.hypot(dx, dz); A.sp = Math.min(A.path.length > 1 || A.far ? (A.far = 1, 3.4) : 2.2, A.sp + 6 * dt); const m = Math.min(d, A.sp * dt);
    if (d > 1e-4) { me.x += dx / d * m; me.z += dz / d * m; me.vx = dx / d * A.sp; me.vz = dz / d * A.sp; } v = A.sp;
    if (A.all > 7) { me.x = tx; me.z = tz; A.path.length = 1; } // never walk round in circles
    if (d - m < .01 || A.all > 7) { A.path.shift(); if (!A.path.length) { A.t = 0; A.sp = 0; me.vx = me.vz = 0; A.h0 = [me.x, me.z]; A.f0 = me.face; } }
  } else if (A.kind === 'in') {
    const T1 = .5, T2 = bus ? 1.2 : 1.5, T3 = bus ? 1.2 : 1.95, u = (t - T1) / (T2 - T1);
    if (!A.open && t > .12 && !bus) { A.open = true; doorTo(V, s, 1, 2.4); } if (!A.shut && t > T2 && !bus) { A.shut = true; doorTo(V, s, 0, 3.2); }
    w = ease((t - (T2 - .4)) / (T3 - T2 + .4)); const ex = ease((u - .1) / .75), ey = ease(u / .85), stand = [A.h0[0], A.gy + .88, A.h0[1]], lead = ease((u - .2) / .45), rest = ease((u - .45) / .45);
    const h = [lerp(stand[0], seat[0], ex), lerp(stand[1], seat[1], ey) - .1 * Math.sin(PI * clamp(u, 0, 1)), lerp(stand[2], seat[2], ex)];
    const r = 1.1 * ease(t / .3) * (1 - ease(u * 2.5)) + (t > T2 && T3 > T2 ? .9 * Math.sin(PI * clamp((t - T2) / (T3 - T2), 0, 1)) : 0);
    P = { h, face: u < 0 ? turn(A.f0, faceCar, ease(t / .35)) : turn(faceCar, faceFwd, ease((u - .1) / .6)), tilt: .3 * Math.sin(PI * clamp(u, 0, 1)), sit: two(lead, rest), lift: two(Math.sin(PI * lead), Math.sin(PI * rest)), reach: two(bus ? 0 : r, 0) };
    if (u > 0 && !me.third) { me.yaw = turn(me.yaw, V.ry - PI / 2, e(4)); me.pitch = lerp(me.pitch, -.04, e(4)); }
    if (t >= T3) { done = true; me.act = null; hero.visible = false; Object.assign(me, { x: V.x, z: V.z, y: Math.max(0, V.y), vx: 0, vz: 0 }); if (!me.third) me.boom = 0; if (!me.third) { me.yaw = V.ry - PI / 2; me.pitch = -.04; } driveUI(); }
  } else { // getting out
    w = 1 - ease(t / 1.3); const T1 = bus ? .1 : .35, T2 = T1 + .95, T3 = T2 + .55, T4 = T3 + (bus ? 0 : .45), u = (t - T1) / (T2 - T1), Qw = toW(V, A.Q[0], A.Q[1]), Q2 = toW(V, A.Q2[0], A.Q2[1]);
    if (t < T2) {
      const ex = ease(u / .75), ey = ease((u - .15) / .85), stand = [Qw[0], A.gy + .88, Qw[2]], lead = 1 - ease(u / .45), rest = 1 - ease((u - .2) / .45);
      P = { h: [lerp(seat[0], stand[0], ex), lerp(seat[1], stand[1], ey) - .1 * Math.sin(PI * clamp(u, 0, 1)), lerp(seat[2], stand[2], ex)], face: turn(faceFwd, faceOut, ease((u - .2) / .6)), tilt: .3 * Math.sin(PI * clamp(u, 0, 1)), sit: two(lead, rest), lift: two(Math.sin(PI * lead), Math.sin(PI * rest)), reach: two(bus ? 0 : 1.1 * ease(t / .2) * (1 - ease(u * 2)), 0) };
      if (!me.third) me.pitch = lerp(me.pitch, 0, e(3));
    } else if (t < T3) { // a step or two clear of the door
      const k = clamp((t - T2) / (T3 - T2), 0, 1), d = Math.hypot(Q2[0] - Qw[0], Q2[2] - Qw[2]); me.x = lerp(Qw[0], Q2[0], k); me.z = lerp(Qw[2], Q2[2], k); me.y = A.gy;
      v = d / (T3 - T2); if (d > .05) { me.vx = (Q2[0] - Qw[0]) / d * v; me.vz = (Q2[2] - Qw[2]) / d * v; } else v = 0; A.f1 = me.face;
    } else { // and push it shut
      if (!A.shut && !bus) { A.shut = true; doorTo(V, s, 0, 3.2); } const k = (t - T3) / Math.max(T4 - T3, .01);
      P = { h: [Q2[0], A.gy + .88, Q2[2]], face: turn(A.f1 ?? faceOut, faceCar, ease(k / .5) * .6), tilt: 0, sit: [0, 0], lift: [0, 0], reach: two(bus ? 0 : .9 * Math.sin(PI * clamp(k, 0, 1)), 0) };
    }
    if (t >= T4 || (t > T2 && moving)) { done = true; if (!A.shut && !bus) doorTo(V, s, 0, 3.2); me.act = null; park(V); if (P) { me.x = P.h[0]; me.z = P.h[2]; me.face = P.face; } Object.assign(me, { y: A.gy, vx: 0, vz: 0, ground: true }); if (!A.gy) me.safe = [me.x, me.z]; }
  }
  if (P && !done) { me.x = P.h[0]; me.z = P.h[2]; me.cy = P.h[1] + .8; } else { me.y = me.act ? A.gy : me.y; me.cy = lerp(me.cy, me.y + 1.68, e(18)); }
  me.gait ||= {}; gait(me.gait, v, dt, .87); if (done && A.kind === 'in') return;
  if (me.third) { follow(dt, v); if (P && !done) { me.face = P.face; posed(P); } actCam(A, V, w, dt); } else { cam.position.set(me.x, me.cy, me.z); cam.rotation.set(me.pitch, me.yaw, 0); hero.visible = false; }
}
