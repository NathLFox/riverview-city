// ---------- diving out of a moving vehicle: the door's flung open, you swing round and get a foot on the sill, spring off it and stretch out head first; in the air the ragdoll takes over with all the speed you had ----------
// Placed in the car's own space, like haul.js: a along it, y up from the road, o outwards on the side you go out of. It keeps moving, so this runs after the vehicles have
const DIVE = { go: .66, across: .24, out: 3.4, up: 1.7, on: .7, keep: .96, roll: 5, over: 9, turn: .45, hold: .2, slip: .5, slow: 2.6, clear: .7, view: .55 }; // seconds to leaving the car, and more if you have to climb across first; how fast you spring outwards, upwards and forwards (metres a second); how much of the car's speed you take with you; how fast you roll in the air (radians a second); how fast you go over and over along the road, how firmly it turns you and holds you tucked up, how much of the road's grip you feel while rolling, and the speed at which you stop; how long you can't be hit by the car you've just left; seconds for the camera to come round to you
const dvQ = new T.Quaternion(), dvP = new V3();
const diver = (H, t, F) => { // you, t seconds after the door is flung open. H: where the seat and the side of the car are; F: the car's frame
  const { sa, sy, so, w, q0, d, bus } = H, sh = clamp(sy - .02, .56, 1.1), gh = Math.max(1, sh + .34), sill = bus ? .36 : clamp(sy - .2, .2, .55), fl = bus ? .36 : clamp(sy - .3, .14, .7), [h0, h1, h2, u0, u1, u2, f0, f1, f2, x, y, z] = curve([
    [0, sa + .08, sy + (bus ? .06 : 0), q0, .05, 1, 0, 1, 0, 0, .17, .26, .38], // at the wheel
    ...(d ? [[d, sa + .08, sy + .04, so * .6, .3, .85, .3, .85, 0, .5, .24, .3, .4]] : []), // over to the other seat
    [.17 + d, sa + .08, sy, so + .04, .3, .8, .34, .78, -.05, .62, .22, .3, .46], // round to the door, shoulder first
    [.35 + d, sa + .14, sh, w - .1, .42, .62, .6, .6, -.35, .72, .25, .4, .46], // crouched in the doorway
    [.51 + d, sa + .24, sh + .22, w + .42, .48, .42, .76, .35, -.85, .35, .2, .8, .34], // and spring
    [.66 + d, sa + .34, gh, w + 1, .5, .12, .86, .06, -1, .1, .15, .99, .1]], t), feet = [], n = H.s > 0 ? [0, 1] : [1, 0]; // stretched out, arms ahead
  feet[n[0]] = steps([[0, 0, sa + .5, fl, q0 + .1], [.05 + d, .27 + d, sa + .26, sill + .07, w - .04, .12], [.47 + d, .68 + d, sa - .06, gh - .16, w + .32, 0]], t);
  feet[n[1]] = steps([[0, 0, sa + .5, fl, q0 - .1], [.16 + d, .38 + d, sa + .02, sill + .07, w - .1, .14], [.43 + d, .66 + d, sa + .08, gh - .34, w + .4, .05]], t);
  return figure(F, [h0, h1, h2], [u0, u1, u2], [f0, f1, f2], feet, [[x, y, z], [x, y, z]]);
};
const diveFrame = (A, s) => ({ at: ([a, h, o], out) => out.set(a, h, o * s).applyQuaternion(A.q).add(A.at), dir: ([a, h, o], out) => out.set(a, h, o * s).applyQuaternion(A.q) });
const diveSide = V => { // which side to go out of: your own, or across to the other if there's a wall or a car in the way, now or where you'll be by then
  const i = me.pas?.i || 0, st = seatOf(V, i), own = V.k === 2 ? -1 : i ? seatSide(V, i) : st[2] < -.1 ? -1 : 1, w = SPEC[V.k].w / 2, a = V.k === 2 ? 3.65 : st[0] + .2;
  const free = s => [.45, DIVE.go, DIVE.go + .25].every(t => [.5, 1.2].every(o => { const [x, z] = loc(V.x + V.v.x * t, V.z + V.v.z * t, V.ry, a, s * (w + o)), y = floorAt(x, z, V.y + .5); return y > -3 && (y < -.8 || clearAt(x, z, y)); })); return free(own) ? own : V.k !== 2 && free(-own) ? -own : 0;
};
const dive = () => { // false: no room for it
  const V = me.car, s = V && !me.act && V.U.y > .6 && diveSide(V); if (!s) return false; const pas = me.pas, i = pas?.i || 0, st = seatOf(V, i), bus = V.k === 2, so = bus ? SPEC[2].w / 2 - .38 : Math.abs(st[2]), across = !bus && (so < .1 || Math.sign(st[2]) !== s);
  const H = { s, bus, sa: bus ? 3.65 : st[0], sy: bus ? 1.14 : st[1], so: Math.max(so, SPEC[V.k].w / 2 - .52), w: SPEC[V.k].w / 2, q0: bus ? so : st[2] * s, d: across ? DIVE.across : 0 }, piv = me.third ? [V.x, Math.max(.4, (V.camY ?? V.y) + SPEC[V.k].h + .55), V.z] : cam.position.toArray();
  me.car = me.pas = null; if (!pas) letGo(V); if (V.dash) V.dash.visible = false; if (!bus) { V.rearDoor = !!pas && i > 1 && isCar(V.k); doorTo(V, s, 1, 7); }
  me.act = { kind: 'dive', V, s, H, t: 0, at: new V3(V.x, V.y, V.z), q: V.q.clone(), vel: V.v.clone(), c0: new V3(...piv).sub(new V3(V.x, V.y, V.z)), d0: me.third ? me.boom : 0 }; Object.assign(me, { vx: 0, vz: 0, vy: 0, side: 0, ground: false }); driveUI(); engine(0, 0, 0); return true;
};
const diveTick = dt => { // each frame, once the vehicles have moved
  const A = me.act; if (A?.kind !== 'dive') return; const V = A.V; dvP.copy(A.at).addScaledVector(A.vel, dt); if (!A.lost && (!V.g.parent || dvP.distanceTo(tmp.set(V.x, V.y, V.z)) > 1.5)) A.lost = true; // gone in the river, or someone else's game has it now: carry on the way it was going
  if (A.lost) A.at.copy(dvP); else { A.at.set(V.x, V.y, V.z); A.q.copy(V.q); if (loose.includes(V)) A.vel.copy(V.v); }
  A.t += dt; const { H } = A, end = DIVE.go + H.d, t = Math.min(A.t, end), P = A.P = diver(H, t, diveFrame(A, A.s)), g = floorAt(P[0].x, P[0].z, P[0].y + .2); for (const [i, p] of P.entries()) p.y = Math.max(p.y, floorAt(p.x, p.z, P[0].y) + RAG.rad[i]);
  Object.assign(me, { x: P[0].x, z: P[0].z, y: Math.max(0, g), cy: P[2].y }); me.gait ||= {}; gait(me.gait, 0, dt, .861); heroSkin(P); ragFrame(P); me.face = Math.atan2(rZ.x, rZ.z);
  const u = ease(A.t / DIVE.view), sn = Math.sin(me.yaw), cs = Math.cos(me.yaw), sp = Math.sin(me.pitch), cq = Math.cos(me.pitch), pv = dvP.copy(A.at).add(A.c0).lerp(tmp.copy(P[0]).setY(P[0].y + .5), u), far = lerp(A.d0, Math.max(me.zoom, 3.2), u), boom = reach(pv.x, pv.y, pv.z, sn * cq, -sp, cs * cq, far); // out of the car's camera and onto you
  cam.position.set(pv.x + sn * cq * boom, pv.y - sp * boom, pv.z + cs * cq * boom); cam.rotation.set(me.pitch, me.yaw, 0); hero.visible = boom > .75; me.boom = boom;
  if (A.t < end) return; // off you go
  const c = diveFrame(A, A.s).dir([DIVE.on, 0, DIVE.out], new V3()), sp0 = Math.hypot(A.vel.x, A.vel.z), wx = sp0 > .5 ? A.vel.z / sp0 : 0, wz = sp0 > .5 ? -A.vel.x / sp0 : 0, spin = Math.min(DIVE.roll, sp0 * .35), k = DIVE.keep;
  const vel = P.map(p => { const x = p.x - P[0].x, y = p.y - P[0].y, z = p.z - P[0].z; return new V3(A.vel.x * k + c.x - wz * y * spin, A.vel.y * .5 + DIVE.up + (wz * x - wx * z) * spin, A.vel.z * k + c.z + wx * y * spin); });
  if (!A.lost && V.k !== 2) doorTo(V, A.s, 0, 1.3); me.act = null; me.rag = Object.assign(ragMake(P, vel), { cp: pv.clone(), boom, dive: true, left: V }); driveUI(); // the wind takes the door
};
const LOG = (() => { const p = RAG.rest.map(v => [...v]); Object.assign(p, { 5: [-.27, 1.13, .1], 6: [.27, 1.13, .1], 7: [-.1, 1.28, .27], 8: [.1, 1.25, .27], 11: [-.1, .5, .2], 12: [.1, .47, .13], 13: [-.09, .2, -.02], 14: [.09, .13, -.1], 2: [0, 1.65, .05] }); let y = 0, z = 0, n = 0; p.forEach((v, i) => { const w = 1 / RAG.inv[i]; n += w; y += v[1] * w; z += v[2] * w; }); return p.map(v => [v[0], v[1] - y / n, v[2] - z / n]); })(); // tucked up to roll: arms in, knees bent
const diveRoll = R => { // over and over along the road, side on to the way you're going, until you've slowed right down. It only steers the ragdoll, so whatever is in the way still stops you
  const P = R.p, O = R.o, W = RAG.inv, c = pv0.set(0, 0, 0), v = pv1.set(0, 0, 0); let all = 0; for (let i = 0; i < P.length; i++) { const w = 1 / W[i]; all += w; c.addScaledVector(P[i], w); v.addScaledVector(P[i], w).addScaledVector(O[i], -w); } c.divideScalar(all); v.divideScalar(all);
  const hs = Math.hypot(v.x, v.z), sp = hs / RH; if (sp < DIVE.slow) { R.dive = 2; return; } const fx = v.x / hs, fz = v.z / hs; ragFrame(P); // the axle lies across the road: (fz, 0, -fx)
  if (R.ph === undefined) { R.way = rY.x * fz - rY.z * fx < 0 ? -1 : 1; R.ph = Math.atan2(-(rZ.x * fx + rZ.z * fz), -rZ.y); R.on = 0; } R.on = Math.min(1, R.on + RH * 6); const w = Math.min(DIVE.over, sp / .5) * R.on, now = Math.atan2(-(rZ.x * fx + rZ.z * fz), -rZ.y), lead = Math.atan2(Math.sin(R.ph - now), Math.cos(R.ph - now)), lift = Math.max(0, floorAt(c.x, c.z, c.y + .2) + .25 - c.y) * R.on; if (lead < 1) R.ph += w * RH; // wait for the body to come round, and get it up over its shoulder
  const Y = rv1.set(fz, 0, -fx).multiplyScalar(R.way), cp = Math.cos(R.ph), sn = Math.sin(R.ph), Z = rv2.set(-fx * sn, -cp, -fz * sn), X = rv3.crossVectors(Y, Z), wx = fz * w * RH, wz = -fx * w * RH, k = DIVE.turn * R.on;
  for (let i = 0; i < P.length; i++) { const [a, b, d] = LOG[i], p = P[i], o = O[i], tx = c.x + X.x * a + Y.x * b + Z.x * d, ty = c.y + lift + X.y * a + Y.y * b + Z.y * d, tz = c.z + X.z * a + Y.z * b + Z.z * d, rx = p.x - c.x, ry = p.y - c.y, rz = p.z - c.z;
    const qx = v.x - wz * ry + (tx - p.x) * DIVE.hold, qy = v.y + wz * rx - wx * rz + (ty - p.y) * DIVE.hold, qz = v.z + wx * ry + (tz - p.z) * DIVE.hold; o.x -= (qx - (p.x - o.x)) * k; o.y -= (qy - (p.y - o.y)) * k; o.z -= (qz - (p.z - o.z)) * k; }
};
