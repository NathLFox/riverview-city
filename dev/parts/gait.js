// ---------- gait: speed comes from the stride, and the legs are solved to where the feet must be ----------
// The tuning, in metres and seconds. Speed = stride x cadence, so a planted foot moves back at exactly the ground speed.
const GAIT = {
  walk: 1.8, run: 7,             // top speeds for the player
  walkUp: 2.2, runUp: 5.5, brake: 7, grip: 11, // how quickly speed builds and dies away, and the sideways grip that limits turning
  duty: [.6, .22],                  // share of each stride a foot spends on the ground: walking, running
  sweep: [.85, .95],                // longest distance a planted foot travels under the hip
  cadence: [v => .6 + .35 * v, v => 1.0 + .1 * v], // strides a second at speed v
  change: [2.2, 3.4]               // speeds where a walk turns into a run
};
const legIK = (l1, l2, x, h) => { // thigh and knee angles that put the sole x ahead of and h below the hip
  const d = clamp(Math.hypot(x, h), Math.abs(l1 - l2) + .05, l1 + l2 - 1e-4), a = Math.atan2(x, h);
  return [a + Math.acos(clamp((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1)), PI - Math.acos(clamp((l1 * l1 + l2 * l2 - d * d) / (2 * l1 * l2), -1, 1))];
};
const gait = (g, v, dt, L) => { // g carries phase and blends between frames; returns true on each footfall
  dt = dt > 0 ? Math.min(dt, .1) : 0; v = v > 0 && v < 1e3 ? v : 0; if (!Number.isFinite(g.r) || !Number.isFinite(g.ph) || !Number.isFinite(g.pel)) { g.r = 0; g.ph = 0; g.pel = undefined; } // a frame without a time step must not poison the stride
  g.r = lerp(g.r ?? 0, smooth(GAIT.change[0], GAIT.change[1], v), 1 - Math.exp(-dt * 6)); const r = g.r, amp = smooth(.05, .6, v), duty = lerp(...GAIT.duty, r), most = lerp(...GAIT.sweep, r);
  const F = Math.max(lerp(GAIT.cadence[0](v), GAIT.cadence[1](v), r), v * duty / most), D = v * duty / F, was = g.ph ?? 0; g.ph = (was + F * dt) % 1; let fell = false;
  g.legs ||= [{}, {}]; let pel = L * (.995 - amp * lerp(.035, .08, r)); const s = (g.ph * 2) % 1; pel -= r * amp * .045 * Math.cos(2 * PI * (s - duty / 2)); // runners sink through the stance and rise in flight
  g.legs.forEach((f, i) => {
    const u0 = (was + i * .5) % 1, u = (g.ph + i * .5) % 1; if (u < u0) fell = true; f.down = u < duty;
    if (f.down) { f.x = D / 2 - D * u / duty; f.y = 0; } else { const w = (u - duty) / (1 - duty), e = Math.pow(w, 1 + r * .5); f.x = -D / 2 + D * e * e * (3 - 2 * e); f.y = amp * (lerp(.08, .16, r) * Math.sin(PI * w) + r * .22 * Math.sin(PI * Math.min(1, w * 1.7))); } // heels kick up behind when running
    f.reach = f.x;
    if (f.down) pel = Math.min(pel, Math.sqrt(Math.max(0, L * L - f.reach * f.reach)));
  });
  g.rest = L * .995; g.pel = lerp(g.pel ?? pel, pel, 1 - Math.exp(-dt * 30)); g.D = D; g.F = F; g.amp = amp; return fell && v > .5;
};
