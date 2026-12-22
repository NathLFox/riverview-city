// ---------- the same ragdoll for everyone else: people are drawn as instanced parts, so their skin writes matrices instead of turning groups ----------
const PED = { knock: 4, react: [.15, .75], leap: 7, lie: [1.2, 3.6], rise: 1.7 }; // speed that knocks you off your feet, seconds to notice a car, how fast they can jump aside, how long they lie there, how long getting up takes
const pq0 = new T.Quaternion(), pq1 = new T.Quaternion(), pq2 = new T.Quaternion(), pv0 = new V3(), pv1 = new V3(), pv2 = new V3(), pvS = new V3();
const pedBase = p => { const g = p.g; M0.makeRotationY(p.ry).scale(tmp.set(p.h, p.h, p.h)).setPosition(p.x, (p.y || 0) + (g.pel - .86) * p.h, p.z); if (g.r > .3) M0.multiply(M1.makeRotationX(g.r * g.amp * .14)); return M0; };
const pedJoints = p => { // where a walking person's joints are right now
  const m = pedBase(p).clone(), at = (x, y, z, k = m) => new V3(x, y, z).applyMatrix4(k), P = [[0, .92, 0], [0, 1.4, 0], [0, 1.66, 0]].map(q => at(...q)), th = p.g.legs.map(f => legIK(.43, .41, f.reach, p.g.pel - f.y)); P[15] = at(0, 1.15, .12);
  for (const s of [0, 1]) { const g = s ? 1 : -1, A = m.clone().multiply(M1.makeRotationX((th[s][0] - th[1 - s][0]) * .45).setPosition(g * .27, 1.41, 0)), L = m.clone().multiply(M1.makeRotationX(-th[s][0]).setPosition(g * .09, .86, 0)); P[3 + s] = at(0, 0, 0, A); P[5 + s] = at(0, -.28, 0, A); P[7 + s] = at(0, -.55, 0, A); P[9 + s] = at(0, 0, 0, L); P[11 + s] = at(0, -.43, 0, L); L.multiply(M1.makeRotationX(th[s][1]).setPosition(0, -.43, 0)); P[13 + s] = at(0, -.38, 0, L); }
  return P;
};
const pedAim = (parent, a, b, rest, out) => { pv0.subVectors(b, a).normalize().applyQuaternion(out.copy(parent).invert()); out.setFromUnitVectors(rest, pv0); return out.premultiply(parent); };
const pedSkin = (p, i) => {
  const P = p.rag.p, k = p.h, S = pvS.set(k, k, k); ragFrame(P); mB.makeBasis(rX, rY, rZ); pq0.setFromRotationMatrix(mB); M0.compose(pv1.copy(P[0]).addScaledVector(rY, -.92 * k), pq0, S); pm.b.setMatrixAt(i, M0);
  pedAim(pq0, P[1], P[2], QU, pq1); M2.compose(pv1.set(0, 1.46, 0).applyMatrix4(M0), pq1, S).multiply(M1.makeTranslation(0, -1.46, 0)); pm.h.setMatrixAt(i, M2); pm.r.setMatrixAt(i, M2); // the head turns about the neck
  for (const s of [0, 1]) { const g = s ? 1 : -1, j = i * 2 + s; for (const [up, low, a, x, y, len] of [['l', 'k', 9, .09, .86, .43], ['a', 'f', 3, .27, 1.41, .28]]) {
    pedAim(pq0, P[a + s], P[a + 2 + s], QD, pq1); pm[up].setMatrixAt(j, M2.compose(pv1.set(g * x, y, 0).applyMatrix4(M0), pq1, S)); pedAim(pq1, P[a + 2 + s], P[a + 4 + s], QD, pq2); pm[low].setMatrixAt(j, M2.compose(pv2.set(0, -len, 0).applyMatrix4(M2), pq2, S));
  } }
};
const pedHit = p => { // is something driving into this person, rather than brushing past?
  const hit = (b, vx, vz) => { const v = Math.hypot(vx, vz); if (v < PED.knock) return null; const q = pushOut(b, p.x, p.z, .35); if (!q) return null; const nx = q[0] - p.x, nz = q[1] - p.z, l = Math.hypot(nx, nz) || 1; return (vx * nx + vz * nz) / l > 2.5 ? [vx, vz] : null; };
  for (const V of me.car ? [me.car, ...loose] : loose) if (Math.abs(V.x - p.x) < 9 && Math.abs(V.z - p.z) < 9 && Math.abs(V.y - (p.y || 0)) < 1.3) { const v = hit(boxOf(V), V.v.x, V.v.z); if (v) { v.by = V; return v; } }
  for (const c of cars) if (c.v >= PED.knock && Math.abs(c.x - p.x) < 9 && Math.abs(c.z - p.z) < 9 && !(p.y > 1)) { const v = hit(boxOf(c), Math.cos(c.ry) * c.v, -Math.sin(c.ry) * c.v); if (v) return v; } return null;
};
const thudFar = (v, d) => { const g = (2 + v * 5) / (1 + d * .12); if (g > .15) thud((g - 2) / 5); }; // a thud that fades with distance
const pedFall = (p, v) => { // same launch as yours: swept off at the legs
  const s = Math.hypot(v[0], v[1]), pts = p.rag ? p.rag.p.map(q => q.clone()) : pedJoints(p), up = 1.3 + s * .06; p.rag = ragMake(pts, pts.map((_, i) => { const k = RAG.legs.includes(i) ? 1.35 : 1; return new V3(v[0] * k, up, v[1] * k); }));
  Object.assign(p.rag, { ped: true, k: p.h, lie: PED.lie[0] + Math.random() * (PED.lie[1] - PED.lie[0]) }); p.flee = p.sp = p.va = 0; p.alarm = null; thudFar(Math.min(1, s / 18), Math.hypot(p.x - cam.position.x, p.z - cam.position.z));
  if (v.by) { v.by.v.multiplyScalar(1 - .05 / SPEC[v.by.k].m); if (v.by === me.car) me.shake = Math.max(me.shake || 0, Math.min(.2, s * .01)); }
};
const pedRag = (p, i, dt) => { // tumble, lie there, get up and carry on
  let R = p.rag, P = R.p; R.t += dt; const back = () => { p.rag = null; dropPed(p, 130); p.y = p.va = p.sp = 0; };
  if (farOff(p.x, p.z) > 300) { back(); return false; }
  if (R.up !== undefined) { const v = pedHit(p); if (v) { pedFall(p, v); R = p.rag; P = R.p; } } // knocked down again
  if (R.up === undefined) {
    const stir = !R.rest || (me.car ? [me.car, ...loose] : loose).concat(cars).some(V => Math.abs(V.x - p.x) < 6 && Math.abs(V.z - p.z) < 6 && (V.v.lengthSq ? V.v.lengthSq() : V.v * V.v) > .3); // once settled, only a vehicle nearby needs the physics again
    if (stir) { const fast = ragStep(R, dt); R.still = fast < .45 ? R.still + dt : 0; R.rest = R.still > .5; } else R.still += dt;
    if (P[0].y < -2.6) { if (!R.wet) { R.wet = true; const d = Math.hypot(p.x - cam.position.x, p.z - cam.position.z); if (d < 120) { plop(.5 / (1 + d * .05)); fling(P[0].x, -2.9, P[0].z, 16, ['#dff2f8', '#9fd0e0'], 5, .1, 1); } } if (P[0].y < -5) { back(); return false; } } // into the river, and turns up somewhere else in town
    p.x = P[0].x; p.z = P[0].z; p.y = Math.max(0, P[0].y - .3);
    if (R.still > R.lie || R.t > 12) {
      const g = floorAt(p.x, p.z, P[0].y + .3); if (g > 2.5 || g < -1) { if (R.t > 12 && unseen(p.x, p.z)) { back(); return false; } } // stuck on a roof: stay there until nobody is looking
      else { let x = p.x, z = p.z; for (let n = 0; n < 3; n++) for (const b of near(x, z)) if (b.y1 > g + .4 && b.y0 < g + 1.6) { const q = pushOut(b, x, z, .3); if (q) [x, z] = q; }
        if (R.t > 8) for (const V of [...(me.car ? [me.car] : []), ...loose, ...cars]) if (Math.abs(V.x - x) < 9 && Math.abs(V.z - z) < 9) { const q = pushOut(boxOf(V), x, z, .55); if (q) [x, z] = q; } // a car has stopped on top of them: crawl out from under it
        if (Math.hypot(x - p.x, z - p.z) < 2.5 && [...(me.car ? [me.car] : []), ...loose, ...cars].every(V => Math.abs(V.x - x) > 9 || Math.abs(V.z - z) > 9 || !pushOut(boxOf(V), x, z, .5))) { // nobody stands up through a car
          ragFrame(P); const h = rZ.y < 0 ? pv1.subVectors(P[2], P[0]) : pv1.subVectors(P[0], P[2]); R.up = 0; R.from = P.map(q => q.clone()); R.fy = Math.atan2(h.x, h.z); R.at = [x, g, z]; } }
    }
  } else {
    R.up += dt; const u = R.up / PED.rise, [x, g, z] = R.at, A = ragPose(RAG.crouch, x, g, z, R.fy, p.h), B = ragPose(RAG.rest, x, g, z, R.fy, p.h), k1 = ease(u / .5), k2 = ease((u - .5) / .5); P.forEach((q, n) => q.copy(R.from[n]).lerp(A[n], k1).lerp(B[n], k2)); p.x = P[0].x; p.z = P[0].z; p.y = g;
    if (u >= 1) { Object.assign(p, { rag: null, x, z, y: g, ry: R.fy, sp: 0, va: 0, vy: 0, chk: 0, ox: undefined, jam: 0, g: {} }); return false; }
  }
  pedSkin(p, i); return true;
};
