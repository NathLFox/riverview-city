// free falling: a line straight down from your feet decides it, not how long you've been falling (user's rule, 2026-12-29). Run by p36.mjs
export default fix => {
  fix("const FALL = 1.2; // seconds of falling before you go limp in the air\n", `const FALL = 12 * .3048; // more than this under your feet (12 ft, in metres) and you're in free fall
const beneath = (x, z, y) => { // a line straight down from here to whatever it meets first, vehicles and the river included: how far that is
  const on = rampUp.on; let g = Math.max(floorAt(x, z, y), -3); rampUp.on = on;
  for (const V of [...cars, ...left, ...loose, ...mates.map(m => m.car).filter(Boolean)]) { if (Math.abs(V.x - x) > 7 || Math.abs(V.z - z) > 7) continue; const top = (V.y || 0) + SPEC[V.k || 0].h; if (top > g && top <= y + .45 && pushOut(rideBox(V), x, z, .01)) g = top; }
  return y - g;
};
`);
  fix("me.fallT = me.ground || me.fly || me.vy >= 0 ? 0 : (me.fallT || 0) + dt; if (me.fallT > FALL && me.y > 0 && !me.ragNext) { me.fallT = 0; const a", "if (!me.ground && !me.fly && me.vy < 0 && me.y > -.5 && !me.ragNext && !fade && beneath(me.x, me.z, me.y) > FALL) { /* not on the way up, so a jump still looks like one */ const a");
  fix("} // falling this long, you tumble", "} // that far to fall, you tumble");
  fix("R.t += dt;\n  if (R.up === undefined) {\n    const fast = ragStep(R, dt); R.still", "R.t += dt;\n  if (R.up === undefined) {\n    if (R.low > .8 && Math.hypot(P.reduce((a, p, i) => a + p.x - R.o[i].x, 0), P.reduce((a, p, i) => a + p.z - R.o[i].z, 0)) / P.length / RH < 2.5) { const k = Math.min(.35, (R.low - .8) * .35); for (let i = 0; i < P.length; i++) { R.o[i].x = lerp(R.o[i].x, P[i].x, k); R.o[i].z = lerp(R.o[i].z, P[i].z, k); } } /* down and nearly stopped: come to rest, rather than spinning round on the spot */ const fast = ragStep(R, dt); R.still");
  // the body can't push or turn itself: bending limits and reflexes used to shove one joint without pushing back on the rest, so a limb pinned at its limit drove you round and round on the floor
  fix("const ragStep = (R, dt) => {", `const RAGQ = Array.from({ length: 16 }, () => new V3());
const ragHold = P => { for (let i = 0; i < P.length; i++) RAGQ[i].copy(P[i]); }, ragEven = P => { // take out whatever those moves did to the whole body: no shove, and no turn about any axis
  const W = RAG.inv, c = rgC.set(0, 0, 0), d = rgD.set(0, 0, 0), L = rgL.set(0, 0, 0); let n = 0; for (let i = 0; i < P.length; i++) { const m = 1 / W[i]; n += m; c.addScaledVector(RAGQ[i], m); d.addScaledVector(P[i], m); } c.divideScalar(n); d.divideScalar(n).sub(c); let xx = 0, yy = 0, zz = 0, xy = 0, xz = 0, yz = 0;
  for (let i = 0; i < P.length; i++) { const m = 1 / W[i], r = rgR.subVectors(RAGQ[i], c); L.addScaledVector(rgV.subVectors(P[i], RAGQ[i]).sub(d).cross(r), -m); xx += m * (r.y * r.y + r.z * r.z); yy += m * (r.x * r.x + r.z * r.z); zz += m * (r.x * r.x + r.y * r.y); xy -= m * r.x * r.y; xz -= m * r.x * r.z; yz -= m * r.y * r.z; }
  const e = 1e-3; rgM.set(xx + e, xy, xz, xy, yy + e, yz, xz, yz, zz + e).invert(); L.applyMatrix3(rgM); // now how far it turned
  for (let i = 0; i < P.length; i++) P[i].sub(d).sub(rgV.crossVectors(L, rgR.subVectors(RAGQ[i], c)));
}, rgC = new V3(), rgD = new V3(), rgL = new V3(), rgR = new V3(), rgV = new V3(), rgM = new T.Matrix3();
const ragStep = (R, dt) => {`);
  fix("ragMuscle(R); if (R.dive === true && R.down) diveRoll(R);", "if (R.down) ragHold(P); ragMuscle(R); if (R.down) ragEven(P); if (R.dive === true && R.down) diveRoll(R);");
  fix("      ragFrame(P); for (const [a, k, f, sgn] of RAG.hinges) {", "      ragHold(P); ragFrame(P); for (const [a, k, f, sgn] of RAG.hinges) {");
  fix("P[i].addScaledVector(rZ, (-.16 - back) * .5); } // a thigh only goes so far behind you\n", "P[i].addScaledVector(rZ, (-.16 - back) * .5); } // a thigh only goes so far behind you\n      ragEven(P);\n");
  // and once you're down and hardly travelling you go limp: nothing left that could move you but gravity
  fix("let fast = 0; R.cars = carsAt(", "let fast = 0; if (R.down) { let x = 0, z = 0; for (let i = 0; i < P.length; i++) { x += P[i].x - O[i].x; z += P[i].z - O[i].z; } R.idle = Math.max(0, (R.idle || 0) + (Math.hypot(x, z) / P.length / RH < 2.5 ? dt : -dt)); } const stiff = clamp(1.5 - (R.idle || 0) / .8, 0, 1); R.cars = carsAt(");
  fix("ragMuscle(R); if (R.down) ragEven(P);", "if (stiff > 0) ragMuscle(R, stiff); if (R.down) ragEven(P);");
  fix("const ragMuscle = R => {", "const ragMuscle = (R, stiff = 1) => {"); fix("const m = R.musc ?? 1; if (m <= 0) return;", "const m = (R.musc ?? 1) * stiff; if (m <= 0) return;");
  fix("ragHold(P); ragFrame(P); for (const [a, k, f, sgn] of RAG.hinges) {", "ragHold(P); ragFrame(P); if (stiff > 0) for (const [a, k, f, sgn] of RAG.hinges) {");
  fix("if (side < 0) { P[k].addScaledVector(fw, -side * sgn * .6); P[a].addScaledVector(fw, side * sgn * .2); P[f].addScaledVector(fw, side * sgn * .2); }", "if (side < 0) { const g = side * sgn * stiff; P[k].addScaledVector(fw, -g * .6); P[a].addScaledVector(fw, g * .2); P[f].addScaledVector(fw, g * .2); }");
  fix("P[k].addScaledVector(rX, (Math.sign(lat) * lim - lat) * .5);", "P[k].addScaledVector(rX, (Math.sign(lat) * lim - lat) * .5 * stiff);");
  fix("P[i].addScaledVector(rZ, (-.16 - back) * .5);", "P[i].addScaledVector(rZ, (-.16 - back) * .5 * stiff);");
  fix("if ((R.still > .8 && R.t > .8) ||", "if (!R.down || !R.lie || R.lie.distanceTo(P[0]) > .2) { R.lie = P[0].clone(); R.lain = 0; } else R.lain += dt; /* a twitching foot is no reason to stay down */\n    if ((R.still > .8 && R.t > .8) || R.lain > 1.8 ||");
  // proper falling speed: you keep gathering speed until the air holds you, about 123 mph (it used to stop dead at 72)
  fix("const RAGQ = Array", "const PLUNGE = { most: 55, g: 19 }; // the fastest you fall (metres a second), and how hard you're pulled down in free fall: the same as in a jump\nconst RAGQ = Array");
  fix("let vx = (p.x - o.x) * .998, vy = (p.y - o.y) * .998, vz = (p.z - o.z) * .998; const sp = Math.hypot(vx, vy, vz), cap = 32 * RH;", "const air = !R.down, g = air && R.fall ? PLUNGE.g : RG, thin = air ? (R.fall ? 1 : .998) * (1 - g / PLUNGE.most ** 2 * Math.hypot(p.x - o.x, p.y - o.y, p.z - o.z)) : .998; let vx = (p.x - o.x) * thin, vy = (p.y - o.y) * thin, vz = (p.z - o.z) * thin; const sp = Math.hypot(vx, vy, vz), cap = (air ? PLUNGE.most * 1.15 : 32) * RH;");
  fix("p.y += vy - RG * RH * RH; p.z += vz; }", "p.y += vy - g * RH * RH; p.z += vz; }");
  fix("self.riverview = { ", "self.riverview = { FALL, under: beneath, jump, boxesAll: () => [...new Set([...cells.values()].flat())], ");
};
