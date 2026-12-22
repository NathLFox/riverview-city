import fs from 'node:fs'; const F = 'C:/Users/NathL/riverview-city/city.js'; let s = fs.readFileSync('city-before-gait.js', 'utf8');
const r = (a, b) => { const n = s.split(a).length - 1; if (n !== 1) throw Error(n + ' matches: ' + a.slice(0, 120)); s = s.replace(a, () => b); };
// the player: speed builds and turns within the limits of the legs
r("  const run = keys.ShiftLeft || keys.ShiftRight || Math.hypot(stick.x, stick.y) > .95, sp = me.fly ? (run ? 110 : 34) : run ? 9.5 : 4.4, sn = Math.sin(me.yaw), cs = Math.cos(me.yaw), k = 1 - Math.exp(-dt * (me.ground || me.fly ? 11 : 3));\n  me.vx = lerp(me.vx, (-sn * f + cs * s) * sp, k); me.vz = lerp(me.vz, (-cs * f - sn * s) * sp, k);",
`  const run = keys.ShiftLeft || keys.ShiftRight || Math.hypot(stick.x, stick.y) > .95, sp = me.fly ? (run ? 110 : 34) : (run ? GAIT.run : GAIT.walk) * Math.min(1, L / .9), sn = Math.sin(me.yaw), cs = Math.cos(me.yaw), k = 1 - Math.exp(-dt * (me.ground || me.fly ? 11 : 3));
  const mg = Math.min(1, L) || 1, wx = (-sn * f + cs * s) / mg * (me.fly ? sp * Math.min(1, L) : sp), wz = (-cs * f - sn * s) / mg * (me.fly ? sp * Math.min(1, L) : sp);
  if (me.fly || !me.ground) { me.vx = lerp(me.vx, wx, k); me.vz = lerp(me.vz, wz, k); }
  else { // on foot: push off, brake and corner only as hard as the feet allow
    const v0 = Math.hypot(me.vx, me.vz), ux = v0 > .05 ? me.vx / v0 : wx / (Math.hypot(wx, wz) || 1), uz = v0 > .05 ? me.vz / v0 : wz / (Math.hypot(wx, wz) || 1), dx = wx - me.vx, dz = wz - me.vz, along = dx * ux + dz * uz, side = dx * uz - dz * ux;
    const up = (run ? GAIT.runUp : GAIT.walkUp) * (1 - .5 * smooth(0, Math.max(sp, .5), v0)) + 1, a = clamp(along, -GAIT.brake * dt, up * dt), b = clamp(side, -GAIT.grip * dt, GAIT.grip * dt); me.vx += ux * a + uz * b; me.vz += uz * a - ux * b;
  }
  if (!Number.isFinite(me.vx) || !Number.isFinite(me.vz)) me.vx = me.vz = 0; // never let a bad sum freeze you in place`);
r("  const v = Math.hypot(me.vx, me.vz); if (me.ground && v > .6 && !me.fly) { const w = Math.floor(me.bob / PI); me.bob += dt * (3.6 + v * 1.05); if (Math.floor(me.bob / PI) !== w) step(run ? .3 : .18); }",
  "  const v = Math.hypot(me.vx, me.vz); me.gait ||= {}; if (gait(me.gait, me.ground && !me.fly ? v : 0, dt, .87) && me.ground && !me.fly) step(me.gait.r > .5 ? .3 : .18);");
r("me.cy + (calm || me.fly ? 0 : Math.abs(Math.sin(me.bob)) * .05 * Math.min(1, v / 4))", "me.cy + (calm || me.fly ? 0 : (me.gait.pel - me.gait.rest) * .5)");
r("const fov = (cam.aspect < 1 ? 82 : 70) + (run && v > 5 && !calm ? 6 : 0);", "const fov = (cam.aspect < 1 ? 82 : 70) + (!calm ? 6 * smooth(3.5, 6, v) : 0);");
r("  const steps = Math.ceil(Math.hypot(me.vx, me.vz) * dt / .3) || 1; for (let i = 0; i < steps; i++) [me.x, me.z] = hit(me.x + me.vx * dt / steps, me.z + me.vz * dt / steps);",
  "  const x0 = me.x, z0 = me.z, steps = Math.ceil(Math.hypot(me.vx, me.vz) * dt / .3) || 1; for (let i = 0; i < steps; i++) [me.x, me.z] = hit(me.x + me.vx * dt / steps, me.z + me.vz * dt / steps);\n  if (!me.fly && me.ground && dt > 0) { const ax = (me.x - x0) / dt, az = (me.z - z0) / dt; if (Math.hypot(ax, az) < Math.hypot(me.vx, me.vz)) { me.vx = ax; me.vz = az; } } // walking into something stops you rather than leaving your legs striding on the spot");
// the figure: legs solved to the feet, arms against the legs
r("  const air = !me.ground && !me.fly, go = Math.min(1, v / 4), amp = me.fly || air ? 0 : go * (v > 6 ? .95 : .55), s = Math.sin(me.bob), run = smooth(5, 9, v), k = e(12), P = me.pose;",
  "  for (const k in me.pose) if (!Number.isFinite(me.pose[k])) me.pose[k] = 0; if (!Number.isFinite(v)) v = 0;\n  const air = !me.ground && !me.fly, Gt = me.gait, run = Gt.r * Gt.amp, k = e(12), P = me.pose, acc = clamp(((v - (P.v ?? v)) / Math.max(dt, 1e-3)) * .02, -.12, .12); P.v = v;");
r("P.tilt = lerp(P.tilt, me.fly ? Math.min(1.25, v / 26) : run * .16, e(6)); P.amp = lerp(P.amp, amp, k);", "P.tilt = lerp(P.tilt, me.fly ? Math.min(1.25, v / 26) : run * .17 + Gt.amp * .03 + acc, e(6));");
r("hero.position.set(me.x, me.cy - 1.68 + .95 + Math.abs(Math.cos(me.bob)) * .05 * P.amp, me.z);", "hero.position.set(me.x, me.cy - 1.68 + .95, me.z); heroIn.position.y = -.95 + (Gt.pel - .88) * (1 - P.air) * (1 - P.fly);");
{ const i = s.indexOf("  legs.forEach((l, i) => { const q = i ? 1 : -1; l.hip.rotation.x"), j = s.indexOf("  torso.rotation.y = s * P.amp * .12;"); if (i < 0 || j < 0) throw 7;
  s = s.slice(0, i) + `  const th = legs.map((l, i) => { const f = Gt.legs[i], [a, b] = legIK(.43, .44, f.reach, Gt.pel - f.y), q = i ? 1 : -1, still = 1 - Math.max(P.air, P.fly); l.hip.rotation.x = -a * still - P.air * (i ? .75 : .1); l.knee.rotation.x = b * still + .06 + P.air * (i ? 1.1 : .5) + P.fly * .12; return a; });
  arms.forEach((a, i) => { const q = i ? 1 : -1; a.sh.rotation.set((th[i] - th[1 - i]) * lerp(.45, .6, Gt.r) * (1 - P.air) - P.air * .5 - P.fly * 2.7, 0, q * (.07 + P.air * .45)); a.el.rotation.x = -.15 - (run * 1.35 + Gt.amp * .15) * (1 - P.fly) - P.air * .3; });
` + "  torso.rotation.y = (th[0] - th[1]) * .14;" + s.slice(j + "  torso.rotation.y = s * P.amp * .12;".length); }
// people: knees, and the same gait
r("pl('l', limb(.14, .84, .16, .05), 'tr', 2);", "pl('l', limb(.14, .43, .16), 'tr', 2); pl('k', limb(.13, .41, .15, .05), 'tr', 2);");
r("const m = Math.min(d, Math.max(p.v * (p.flee > 0 ? 3 : d > 1 ? 1.5 : 1.15), p.cross ? 2.3 : 0) * dt, go ? 9 : 0), still = m < p.v * dt * .4; p.x += ux * m; p.z += uz * m;",
  "const x0 = p.x, z0 = p.z, want = go ? Math.max(p.v * (p.flee > 0 ? 3.6 : d > 1.2 ? 1.12 : 1), p.cross ? 2 : 0) : 0; p.sp = p.flee > 0 ? Math.max(want, p.sp || 0) : (p.sp || 0) + clamp(want - (p.sp || 0), -5 * dt, 2.2 * dt); const m = Math.min(d, p.sp * dt), still = m < p.v * dt * .4; p.x += ux * m; p.z += uz * m; if (m < p.sp * dt) p.sp = Math.max(m / Math.max(dt, 1e-3), p.sp - 5 * dt);");
r("    p.walk = lerp(p.walk, still ? 0 : 1, Math.min(1, dt * 8)); p.ph += (still ? 0 : p.v) * dt * 4.3; if (me.car || loose.length) dodge(p, dt); if (farOff(p.x, p.z) > 300) dropPed(p, 130);",
  "    if (me.car || loose.length) dodge(p, dt); if (farOff(p.x, p.z) > 300) { dropPed(p, 130); p.va = p.sp = 0; } p.va = lerp(p.va || 0, Math.min(8, Math.hypot(p.x - x0, p.z - z0) / Math.max(dt, 1e-3)), 1 - Math.exp(-dt * 10)); p.g ||= {}; gait(p.g, p.va / p.h, dt, .84); const Gp = p.g;");
r("    const sw = Math.sin(p.ph) * .55 * p.walk; M0.makeRotationY(p.ry).scale(tmp.set(p.h, p.h, p.h)).setPosition(p.x, Math.abs(Math.cos(p.ph)) * .03, p.z);",
  "    M0.makeRotationY(p.ry).scale(tmp.set(p.h, p.h, p.h)).setPosition(p.x, (Gp.pel - .86) * p.h, p.z); if (Gp.r > .3) M0.multiply(M1.makeRotationX(Gp.r * Gp.amp * .14));");
r("    for (const s of [0, 1]) { const g = s ? 1 : -1; pm.l.setMatrixAt(i * 2 + s, M2.multiplyMatrices(M0, M1.makeRotationX(sw * g).setPosition(g * .09, .86, 0))); pm.a.setMatrixAt(i * 2 + s, M2.multiplyMatrices(M0, M1.makeRotationX(-sw * g).setPosition(g * .27, 1.41, 0))); }",
  "    const th = Gp.legs.map(f => legIK(.43, .41, f.reach, Gp.pel - f.y)); for (const s of [0, 1]) { const g = s ? 1 : -1, [a, b] = th[s]; M2.multiplyMatrices(M0, M1.makeRotationX(-a).setPosition(g * .09, .86, 0)); pm.l.setMatrixAt(i * 2 + s, M2); pm.k.setMatrixAt(i * 2 + s, M2.multiply(M1.makeRotationX(b).setPosition(0, -.43, 0))); pm.a.setMatrixAt(i * 2 + s, M2.multiplyMatrices(M0, M1.makeRotationX((th[s][0] - th[1 - s][0]) * .45).setPosition(g * .27, 1.41, 0))); }");
r("const limb = (w, h, d, f) => {", fs.readFileSync('parts/gait.js', 'utf8') + "const limb = (w, h, d, f) => {");
r("self.riverview = {", "self.riverview = { GAIT, gait, legIK, legs, heroIn,");
fs.writeFileSync(F, s);
