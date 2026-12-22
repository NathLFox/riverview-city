// ---------- ragdolls: a jointed skeleton of particles (Verlet + constraints), shared by anyone who can fall over; a "skin" maps it onto a body ----------
// Joints, standing, feet at 0, facing +z, +x on the body's left: 0 pelvis 1 chest 2 head 3/4 shoulders 5/6 elbows 7/8 hands 9/10 hips 11/12 knees 13/14 ankles 15 belly (keeps the torso from folding flat)
const RAG = (() => {
  const rest = [[0, .92, 0], [0, 1.4, 0], [0, 1.66, 0], [-.265, 1.37, 0], [.265, 1.37, 0], [-.28, 1.1, -.01], [.28, 1.1, -.01], [-.28, .82, 0], [.28, .82, 0], [-.095, .88, 0], [.095, .88, 0], [-.095, .45, .02], [.095, .45, .02], [-.095, .07, 0], [.095, .07, 0], [0, 1.15, .12]];
  const crouch = [[0, .55, -.1], [0, 1, .16], [0, 1.27, .3], [-.265, .98, .16], [.265, .98, .16], [-.29, .72, .28], [.29, .72, .28], [-.24, .52, .36], [.24, .52, .36], [-.095, .52, -.1], [.095, .52, -.1], [-.11, .46, .3], [.11, .46, .3], [-.11, .07, .2], [.11, .07, .2], [0, .8, .12]];
  const rad = [.14, .15, .14, .07, .07, .06, .06, .06, .06, .08, .08, .07, .07, .07, .07, .1], inv = [.25, .25, .6, 1, 1, 1, 1, 1, 1, .8, .8, 1, 1, 1, 1, .25] /* the trunk is heavy and leads; limbs follow */;
  const D = (a, b) => Math.hypot(rest[a][0] - rest[b][0], rest[a][1] - rest[b][1], rest[a][2] - rest[b][2]);
  const bones = [[0, 1], [1, 3], [1, 4], [3, 4], [0, 9], [0, 10], [9, 10], [9, 3], [10, 4], [9, 4], [10, 3], [0, 3], [0, 4], [15, 0], [15, 1], [15, 3], [15, 4], [15, 9], [15, 10], [1, 2], [3, 5], [4, 6], [5, 7], [6, 8], [9, 11], [10, 12], [11, 13], [12, 14]].map(([a, b]) => [a, b, D(a, b), D(a, b)]);
  const limits = [[2, 3, D(2, 3) * .9, D(2, 3) * 1.12], [2, 4, D(2, 4) * .9, D(2, 4) * 1.12], [2, 15, D(2, 15) * .8, D(2, 15) * 1.2], // the neck
    [3, 7, .25, 9], [4, 8, .25, 9], [9, 13, .35, 9], [10, 14, .35, 9], [11, 1, .55, 9], [12, 1, .55, 9], [11, 12, .16, 9], [13, 14, .14, 9], [7, 15, .16, 9], [8, 15, .16, 9], [5, 15, .14, 9], [6, 15, .14, 9]]; // folds, and limbs through each other
  const hinges = [[9, 11, 13, 1], [10, 12, 14, 1], [3, 5, 7, -1], [4, 6, 8, -1]]; // knees only bend forwards, elbows only backwards
  return { rest, crouch, rad, inv, cons: bones.concat(limits), hinges, legs: [11, 12, 13, 14], top: [1, 2, 3, 4] };
})();
const RG = 26, RMU = 1.1, rv1 = new V3(), rv2 = new V3(), rv3 = new V3(), rX = new V3(), rY = new V3(), rZ = new V3(), RH = 1 / 120;
const ragFrame = P => { // the torso's axes: X to the body's left, Y up the spine, Z out of the chest
  rY.subVectors(P[1], P[0]).normalize(); rX.subVectors(P[10], P[9]).add(rv1.subVectors(P[4], P[3])); rX.addScaledVector(rY, -rX.dot(rY)).normalize(); rZ.crossVectors(rX, rY); };
const ragMake = (pts, vel) => ({ p: pts, o: pts.map((p, i) => p.clone().addScaledVector(vel[i], -RH)), t: 0, still: 0, bang: 0 });
const ragTop = (p, o, y) => { const vy = p.y - o.y; p.y = y; o.y = vy < 0 ? y + vy * .05 : y - vy; }; // land on a surface: keep the speed, bounce a little, never launch
const ragSide = (p, o, x, z) => { const nx = x - p.x, nz = z - p.z, l = Math.hypot(nx, nz) || 1, vx = p.x - o.x, vz = p.z - o.z, vn = (vx * nx + vz * nz) / l; p.x = x; p.z = z; o.x = x - vx; o.z = z - vz; if (vn < 0) { o.x += nx / l * vn * 1.2; o.z += nz / l * vn * 1.2; } }; // pushed off a wall: lose the speed into it
const ragCollide = (R, i) => {
  const p = R.p[i], o = R.o[i], r = RAG.rad[i];
  for (const b of near(p.x, p.z)) { if (p.y + r <= b.y0 || p.y - r >= b.y1) continue; const q = pushOut(b, p.x, p.z, r); if (!q) continue; if ((p.y - r > b.y1 - .25 || o.y - r > b.y1 - .05) && pushOut(b, p.x, p.z, 0)) ragTop(p, o, b.y1 + r); else ragSide(p, o, q[0], q[1]); } /* coming down from above means landing on top, never being shoved off the side */
  const hitBy = (bx, by, top, cv) => { if (p.y - r >= top || p.y + r <= by) return; const q = pushOut(bx, p.x, p.z, r); if (!q) return; if ((p.y > top - .3 || o.y - r > top - .05) && pushOut(bx, p.x, p.z, 0)) { ragTop(p, o, top + r); return; } /* only what is over the roof lands on it; what hangs beside it is pushed off the side */ ragSide(p, o, q[0], q[1]); const vx = (p.x - o.x) / RH, vz = (p.z - o.z) / RH, sp = Math.hypot(cv[0], cv[1]); if (vx * cv[0] + vz * cv[1] < sp * sp * 1.1) { o.x = p.x - cv[0] * 1.1 * RH; o.z = p.z - cv[1] * 1.1 * RH; o.y = Math.min(o.y, p.y - sp * .07 * RH); } }; /* thrown clear, a little faster than whatever hit you */ // a moving vehicle carries you with it
  for (const c of cars) if (Math.abs(c.x - p.x) < 7 && Math.abs(c.z - p.z) < 7) hitBy({ x: c.x, z: c.z, w: c.len / 2, d: c.k === 2 ? 1.2 : c.k > 2 ? 1 : .9, c: Math.cos(c.ry), s: Math.sin(c.ry) }, 0, SPEC[c.k].h, [Math.cos(c.ry) * c.v, -Math.sin(c.ry) * c.v]);
  for (const V of loose) if (Math.abs(V.x - p.x) < 7 && Math.abs(V.z - p.z) < 7) hitBy(boxOf(V), V.y, V.y + SPEC[V.k].h, [V.v.x, V.v.z]);
  const g = floorAt(p.x, p.z, p.y + .2); if (p.y - r < g + .003) { /* resting on it counts as touching, so the grip works every pass */ const vy = p.y - o.y; p.y = g + r; if (vy < 0) { o.y = p.y + vy * .05; if (i < 3 && vy < -5 * RH) me.shake = Math.max(me.shake || 0, Math.min(.22, -vy / RH * .012)); if (vy < -6 * RH && i < 3 && T0 - R.bang > .2) { R.bang = T0; thud(Math.min(1.2, -vy / RH / 18) - .3); } } const hx = p.x - o.x, hz = p.z - o.z, hs = Math.hypot(hx, hz), cut = RMU * RG * RH * RH / 3; if (hs <= cut) { o.x = p.x; o.z = p.z; } else { o.x = p.x - hx * (1 - cut / hs); o.z = p.z - hz * (1 - cut / hs); } if (hs < 3 * RH) { o.x = lerp(o.x, p.x, .04); o.z = lerp(o.z, p.z, .04); } } /* sliding friction: a body on tarmac slows steadily, and soon stops once it is going slowly */
  p.x = clamp(p.x, B0.x0 + 1, B0.x1 - 1); p.z = clamp(p.z, B0.z0 + 1, B0.z1 - 1);
};
const ragMuscle = R => { // reflexes: reach out to break the fall, cover your head while sliding, then go limp
  const P = R.p, O = R.o; ragFrame(P); const vx = (P[0].x - O[0].x) / RH, vy = (P[0].y - O[0].y) / RH, vz = (P[0].z - O[0].z) / RH, sp = Math.hypot(vx, vy, vz);
  const g = floorAt(P[0].x, P[0].z, P[0].y + .2), air = P[0].y - g > .45 && P[1].y - g > .45;
  if (!air && sp < 2) R.musc = Math.max(0, (R.musc ?? 1) - RH * 1.6); const m = R.musc ?? 1; if (m <= 0) return;
  for (const s of [0, 1]) { const sg = s ? 1 : -1, sh = P[3 + s], el = P[5 + s], hd = P[7 + s];
    if (air) { rv1.set(vx * .25, -1 + Math.min(0, vy * .05), vz * .25).addScaledVector(rZ, .6).normalize(); rv2.copy(sh).addScaledVector(rv1, .5).addScaledVector(rX, sg * .08); rv3.copy(sh).addScaledVector(rv1, .26).addScaledVector(rX, sg * .07); } // arms out towards the landing
    else { rv2.copy(P[2]).addScaledVector(rZ, .2).addScaledVector(rX, sg * .1).addScaledVector(rY, -.06); rv3.copy(sh).addScaledVector(rZ, .12).addScaledVector(rY, -.16).addScaledVector(rX, sg * .1); } // hands up round the head
    hd.addScaledVector(rv2.sub(hd), .12 * m); el.addScaledVector(rv3.sub(el), .05 * m); }
  if (air) for (const s of [0, 1]) { const k = P[11 + s]; rv2.copy(P[9 + s]).addScaledVector(rY, -.36).addScaledVector(rZ, .16); k.addScaledVector(rv2.sub(k), .03 * m); } // knees tucked a little
};
const ragStep = (R, dt) => { // move every joint, then hold the skeleton together and out of the world
  const n = Math.max(1, Math.round(dt / RH)), P = R.p, O = R.o, W = RAG.inv; let fast = 0;
  for (let s = 0; s < n; s++) {
    for (let i = 0; i < P.length; i++) { const p = P[i], o = O[i]; let vx = (p.x - o.x) * .998, vy = (p.y - o.y) * .998, vz = (p.z - o.z) * .998; const sp = Math.hypot(vx, vy, vz), cap = 32 * RH; if (sp > cap) { vx *= cap / sp; vy *= cap / sp; vz *= cap / sp; } o.copy(p); /* nothing in a tumble moves faster than this */ p.x += vx; p.y += vy - RG * RH * RH; p.z += vz; }
    ragMuscle(R);
    for (let k = 0; k < 28; k++) { const [a, b] = RAG.cons[k], wa = W[a] / (W[a] + W[b]), wb = 1 - wa; rv1.subVectors(P[b], O[b]).sub(rv2.subVectors(P[a], O[a])).multiplyScalar(.05); O[a].addScaledVector(rv1, -wa); O[b].addScaledVector(rv1, wb); } /* joints are damped, so limbs swing heavily rather than whip */
    for (let it = 0; it < 8; it++) {
      for (const [a, b, lo, hi] of RAG.cons) { const d = rv1.subVectors(P[b], P[a]), l = d.length() || 1e-6, t = l < lo ? lo : l > hi ? hi : l; if (t === l) continue; const k = (l - t) / l / (W[a] + W[b]); P[a].addScaledVector(d, W[a] * k); P[b].addScaledVector(d, -W[b] * k); }
      ragFrame(P); for (const [a, k, f, sgn] of RAG.hinges) { // keep the middle joint on its bending side of the limb, and in the limb's plane
        const ax = rv1.subVectors(P[f], P[a]), fw = rv2.crossVectors(ax, rX).normalize(), m = rv3.addVectors(P[a], P[f]).multiplyScalar(.5).sub(P[k]).negate(), side = m.dot(fw) * sgn, lat = m.dot(rX), lim = sgn > 0 ? .06 : .14;
        if (side < 0) { P[k].addScaledVector(fw, -side * sgn * .6); P[a].addScaledVector(fw, side * sgn * .2); P[f].addScaledVector(fw, side * sgn * .2); }
        if (Math.abs(lat) > lim) P[k].addScaledVector(rX, (Math.sign(lat) * lim - lat) * .5);
      }
      for (const i of [11, 12]) { const back = rv1.subVectors(P[i], P[i - 2]).dot(rZ); if (back < -.16) P[i].addScaledVector(rZ, (-.16 - back) * .5); } // a thigh only goes so far behind you
      if (it % 3 === 2 || it === 7) for (let i = 0; i < P.length; i++) ragCollide(R, i);
    }
  }
  for (let i = 0; i < P.length; i++) fast = Math.max(fast, P[i].distanceTo(O[i]) / RH); return fast;
};
// the player's skin: turn joint positions into the figure's pose
const QD = new V3(0, -1, 0), QU = new V3(0, 1, 0), qA = new T.Quaternion(), qB = new T.Quaternion(), mB = new T.Matrix4();
const aim = (g, parentQ, from, to, restDir) => { rv1.subVectors(to, from).normalize().applyQuaternion(qB.copy(parentQ).invert()); g.quaternion.setFromUnitVectors(restDir, rv1); return parentQ.clone().multiply(g.quaternion); };
const heroSkin = P => {
  ragFrame(P); mB.makeBasis(rX, rY, rZ); hero.quaternion.setFromRotationMatrix(mB); hero.position.copy(P[0]).addScaledVector(rY, .03); heroIn.position.y = -.95; torso.quaternion.identity(); const hq = hero.quaternion;
  legs.forEach((l, i) => aim(l.knee, aim(l.hip, hq, P[9 + i], P[11 + i], QD), P[11 + i], P[13 + i], QD));
  arms.forEach((a, i) => aim(a.el, aim(a.sh, hq, P[3 + i], P[5 + i], QD), P[5 + i], P[7 + i], QD)); aim(headG, hq, P[1], P[2], QU);
};
const heroRest = () => { for (const g of [torso, headG, ...legs.flatMap(l => [l.hip, l.knee]), ...arms.flatMap(a => [a.sh, a.el])]) g.rotation.set(0, 0, 0); hero.rotation.set(0, me.face, 0); heroIn.position.y = -.95; };
const heroJoints = () => { // where the figure's joints are right now
  hero.updateMatrixWorld(true); const at = (g, x, y, z) => g.localToWorld(new V3(x, y, z));
  return [at(torso, 0, .06, 0), at(torso, 0, .54, 0), at(headG, 0, .1, 0), at(arms[0].sh, 0, 0, 0), at(arms[1].sh, 0, 0, 0), at(arms[0].el, 0, 0, 0), at(arms[1].el, 0, 0, 0), at(arms[0].el, 0, -.28, 0), at(arms[1].el, 0, -.28, 0), at(legs[0].hip, 0, 0, 0), at(legs[1].hip, 0, 0, 0), at(legs[0].knee, 0, 0, 0), at(legs[1].knee, 0, 0, 0), at(legs[0].knee, 0, -.38, 0), at(legs[1].knee, 0, -.38, 0), at(torso, 0, .29, .12)];
};
const ragPose = (pose, x, y, z, fy) => { const c = Math.cos(fy), s = Math.sin(fy); return pose.map(([a, b, d]) => new V3(x + a * c + d * s, y + b, z - a * s + d * c)); };
const ragStart = (o = {}) => { // o.v: velocity, o.legs/o.top: extra for the legs or upper body, o.topple: a stumble in this direction
  if (me.rag || me.car || me.act || me.fly) return; const fy = me.third ? me.face : me.yaw + PI, pts = me.third && hero.visible && Math.hypot(hero.position.x - me.x, hero.position.z - me.z) < .6 && Math.abs(hero.position.y - .95 - me.y) < 1 ? heroJoints() /* only if the figure is really where you are */ : ragPose(RAG.rest, me.x, me.y, me.z, fy), v = o.v || [0, 0, 0];
  const vel = pts.map((_, i) => { const k = RAG.legs.includes(i) ? o.legs ?? 1 : 1, u = RAG.top.includes(i) ? 1 : 0; return new V3(v[0] * k + (o.topple ? o.topple[0] * u : 0), v[1], v[2] * k + (o.topple ? o.topple[1] * u : 0)); });
  me.rag = ragMake(pts, vel); me.rag.cp = new V3(me.x, me.cy, me.z); me.rag.boom = me.third ? me.boom : 0; Object.assign(me, { vx: 0, vz: 0, vy: 0 }); if (o.say) say(o.say);
};
const ragEnd = () => { const R = me.rag; if (!R) return; me.rag = null; heroRest(); if (!me.third) hero.visible = false; me.boom = R.boom; me.side = 0; };
function ragdoll(dt) {
  const R = me.rag, P = R.p, e = k => 1 - Math.exp(-dt * k); R.t += dt;
  if (R.up === undefined) {
    const fast = ragStep(R, dt); R.still = fast < .45 ? R.still + dt : 0;
    if (P[0].y < -1.2) { const p = P[0]; ragEnd(); Object.assign(me, { x: p.x, z: p.z, y: p.y, vy: -2, ground: false, cy: p.y + 1.68 }); return; } // into the river: swim for it as usual
    if ((R.still > .8 && R.t > .8) || R.t > 12) { // lie there a moment, then get up
      ragFrame(P); const face = rZ.y < 0, h = face ? rv1.subVectors(P[2], P[0]) : rv1.subVectors(P[0], P[2]), g = Math.max(floorAt(P[0].x, P[0].z, P[0].y + .3), -1);
      me.y = g; const [x, z] = hit(P[0].x, P[0].z); R.up = 0; R.from = P.map(p => p.clone()); R.fy = Math.atan2(h.x, h.z); R.at = [x, g, z];
    }
  } else {
    R.up += dt; const u = R.up / 1.4, [x, g, z] = R.at, A = ragPose(RAG.crouch, x, g, z, R.fy), B = ragPose(RAG.rest, x, g, z, R.fy), k1 = ease(u / .5), k2 = ease((u - .5) / .5);
    P.forEach((p, i) => p.copy(R.from[i]).lerp(A[i], k1).lerp(B[i], k2));
    if (u >= 1) { ragEnd(); Object.assign(me, { x, z, y: g, vx: 0, vz: 0, vy: 0, ground: true, face: R.fy, cy: g + 1.68 }); if (!g) me.safe = [x, z]; return; }
  }
  heroSkin(P); me.x = P[0].x; me.z = P[0].z; me.y = Math.max(0, Math.min(me.y, P[0].y)); hero.visible = true;
  // the camera stays outside, looking at the body; in first person it comes back to your eyes as you stand
  const fp = !me.third, back = fp && R.up !== undefined ? ease((R.up - .7) / .7) : 0, pv = rv2.copy(P[0]).add(rv3.set(0, .5, 0)).lerp(rv3.copy(P[2]).add(rv1.set(0, .08, 0)), back);
  R.cp.lerp(pv, back > 0 ? 1 : e(10)); const sn = Math.sin(me.yaw), cs = Math.cos(me.yaw), sp = Math.sin(me.pitch), cq = Math.cos(me.pitch), want = Math.max(me.zoom, 3.2) * (1 - back);
  const d = reach(R.cp.x, R.cp.y, R.cp.z, sn * cq, -sp, cs * cq, want); R.boom = d < R.boom ? d : lerp(R.boom, d, e(4)); if (back > 0) R.boom = Math.min(R.boom, want);
  cam.position.set(R.cp.x + sn * cq * R.boom, R.cp.y - sp * R.boom, R.cp.z + cs * cq * R.boom); cam.rotation.set(me.pitch, me.yaw, 0); hero.visible = R.boom > .6; me.shake = (me.shake || 0) * Math.exp(-dt * 6); if (!calm && me.shake > .005) for (const k of ['x', 'y', 'z']) cam.position[k] += (Math.random() - .5) * me.shake; /* a hard landing jolts the view */
  if (R.up !== undefined && fp && R.up > 1.35) hero.visible = false;
}
const struckBy = () => { // a vehicle moving into you knocks you flying
  if (me.y > 2) return null; for (const c of cars) { if (c.v < 4 || Math.abs(c.x - me.x) > 8 || Math.abs(c.z - me.z) > 8) continue; if (pushOut({ x: c.x, z: c.z, w: c.len / 2, d: c.k === 2 ? 1.2 : c.k > 2 ? 1 : .9, c: Math.cos(c.ry), s: Math.sin(c.ry) }, me.x, me.z, .42)) return [Math.cos(c.ry) * c.v, -Math.sin(c.ry) * c.v]; }
  for (const V of loose) { const sp = Math.hypot(V.v.x, V.v.z); if (sp < 4 || Math.abs(V.y - me.y) > 1.5 || Math.abs(V.x - me.x) > 9 || Math.abs(V.z - me.z) > 9) continue; if (pushOut(boxOf(V), me.x, me.z, .42)) return [V.v.x, V.v.z]; } return null;
};
const knocked = v => { const s = Math.hypot(v[0], v[1]); ragStart({ v: [v[0], 1.3 + s * .06, v[1]], legs: 1.35, say: s > 12 ? 'Ouch!' : '' }); };
const bail = () => { // throw yourself out of a moving vehicle
  const V = me.car; if (!V) return; const vel = V.v.clone(); if (!getOut(true)) return; const dx = me.x - V.x, dz = me.z - V.z, d = Math.hypot(dx, dz) || 1;
  me.third || (me.face = me.yaw + PI); ragStart({ v: [vel.x * .9 + dx / d * 1.6, 1, vel.z * .9 + dz / d * 1.6], legs: 1 });
};
