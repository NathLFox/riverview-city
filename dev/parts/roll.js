// ---------- turning the wheels, by how fast each vehicle is really moving ----------
const ROLL = { true: 16, top: 26, step: .5, blur: .65 }; // radians a second shown exactly; the most ever shown and the most in one frame (any faster and spokes seem to go backwards); how far they smear at speed
const TURN = { car: .5, bus: .42, ease: .04, quick: 9 }; // how far the front wheels steer at full lock (radians), how much less that is at speed, how fast traffic turns them
const lockOf = k => isF1(k) ? F1CAR.steer : k === 2 ? TURN.bus : TURN.car;
const steerOf = V => clamp(V.st || 0, -1, 1) * lockOf(V.k) / (1 + Math.abs(V.v.dot(V.F)) * TURN.ease);
const steerAI = (c, on, dt) => { // traffic: the angle that would give the curve it is really driving; standing still, it stays as it was
  let d = c.ry - (c.wr ?? c.ry); d = Math.atan2(Math.sin(d), Math.cos(d)); c.wr = c.ry; if (Math.abs(on) > 4) { c.lean = 0; return; } if (Math.abs(on) < dt * .3) return;
  const m = lockOf(c.k); c.lean = lerp(c.lean || 0, clamp(Math.atan(KIND[c.k].g.userData.base * d / on), -m, m), 1 - Math.exp(-dt * TURN.quick));
};
const rollTo = (o, w, dt) => { const a = Math.abs(w), s = a < ROLL.true ? a : ROLL.true + (ROLL.top - ROLL.true) * (1 - Math.exp(-(a - ROLL.true) / 30)); o.spun = ((o.spun || 0) + Math.sign(w) * Math.min(s * dt, ROLL.step)) % (PI * 2); o.smear = ROLL.blur * smooth(12, 42, a); };
const spinI = carI.map((o, k) => { const g = new T.BufferGeometry(); for (const n in KIND[k].g.attributes) g.setAttribute(n, KIND[k].g.attributes[n]); g.userData = KIND[k].g.userData; const a = new T.InstancedBufferAttribute(new Float32Array(o.instanceMatrix.count * 3), 3); a.setUsage(T.DynamicDrawUsage); g.setAttribute('aSpin', a); o.geometry = g; return a; });
const rollWheels = (dt, still) => {
  if (!(dt > 0)) return;
  if (!still) { for (const c of cars) { const dx = c.x - (c.wx ?? c.x), dz = c.z - (c.wz ?? c.z), on = dx * Math.cos(c.ry) - dz * Math.sin(c.ry), v = Math.abs(dx) + Math.abs(dz) > 4 ? c.v : on / dt; c.wx = c.x; c.wz = c.z; c.wv = lerp(c.wv || 0, v, 1 - Math.exp(-dt * 20)); rollTo(c, Math.abs(c.wv) < .05 ? 0 : c.wv / KIND[c.k].g.userData.wheel, dt); steerAI(c, on, dt); spinI[c.k].setXYZ(c.i, c.spun, c.smear, c.lean || 0); } for (const a of spinI) a.needsUpdate = true; }
  if (ed.on) return; for (const V of [...drv(), ...loose, ...left]) {
    const own = !V.puppet && !V.net, up = V.U.y > .3 && (!own || V.wheels > 0 || !!V.b); // off the ground they run on and slow down
    V.om = up ? V.b ? 0 : V.v.dot(V.F) / KIND[V.k].g.userData.wheel : (V.om || 0) * Math.exp(-dt * .7); if (Math.abs(V.om) < .15) V.om = 0; rollTo(V, V.om, dt); const B = V.back ||= { spun: 0 }; // the back wheels: locked solid by the handbrake, otherwise with the front ones
    rollTo(B, V.hand ? 0 : V.om, dt); V.body.material.userData.spin.value.set(V.spun, V.smear, B.spun, B.smear);
  }
};
