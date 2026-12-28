// ---------- smooth driving: traffic follows curves instead of the road's short straight pieces, and only ever turns by rolling along with its wheels steered ----------
const GLIDE = { ease: 9, bend: .36, slant: .85, side: 3.5, tight: 1.2, wheel: .15, most: .45, corner: 3.4, brake: 4.5, back: 1.9, backUp: 2.2, stop: 18, mouth: 6.5 };
// ease: metres either way a bend is spread over; bend: tightest curve when moving over (1 / radius); slant: steepest angle across the lane; side: sideways grip when moving over at speed; tight: the curve when there is no room to back up
// wheel: seconds to turn the steering; most: tightest curve of all; corner: sideways grip they slow down for on bends; brake: gentle braking; back, backUp: reversing speed and how quickly it builds; stop: braking for something right in front; mouth: how fast they come up to a junction without lights
const LANES = new Map(), wrapA = a => Math.atan2(Math.sin(a), Math.cos(a));
const laneOf = e => { // the middle of the road, evened out, a point about every metre: place, direction, how sharply it bends
  let l = LANES.get(e); if (l) return l; const n = Math.max(4, Math.ceil(e.len)), h = e.len / n, P = []; l = { n, h, x: [], z: [], u: [], w: [], k: [] };
  for (let i = 0; i <= n; i++) { const s = i * h, r = Math.min(GLIDE.ease, s, e.len - s); let x = 0, z = 0, t = 0; for (let j = -8; j <= 8; j++) { const g = 1 + Math.cos(PI * j / 9), q = G.at(e, s + r * j / 8); x += q[0] * g; z += q[1] * g; t += g; } l.x.push(x / t); l.z.push(z / t); }
  for (let i = 0; i <= n; i++) { const a = Math.max(0, i - 1), b = Math.min(n, i + 1), dx = l.x[b] - l.x[a], dz = l.z[b] - l.z[a], L = Math.hypot(dx, dz) || 1; l.u.push(dx / L); l.w.push(dz / L); }
  for (let i = 0; i <= n; i++) { const a = Math.max(0, i - 2), b = Math.min(n, i + 2); l.k.push(Math.abs(wrapA(Math.atan2(l.w[b], l.u[b]) - Math.atan2(l.w[a], l.u[a]))) / ((b - a) * h)); }
  LANES.set(e, l); return l;
};
const laneAt = (e, d, s, off) => { // the same answer as G.lane, but on the evened-out line
  const l = laneOf(e), f = clamp((d ? e.len - s : s) / l.h, 0, l.n), i = Math.min(l.n - 1, f | 0), t = f - i, u = lerp(l.u[i], l.u[i + 1], t), w = lerp(l.w[i], l.w[i + 1], t), L = (Math.hypot(u, w) || 1) * (d ? -1 : 1), fx = u / L, fz = w / L;
  return [lerp(l.x[i], l.x[i + 1], t) + fz * off, lerp(l.z[i], l.z[i + 1], t) - fx * off, fx, fz];
};
const bendSpeed = c => { if (c.turn) return c.turn.fast; const l = laneOf(c.e); let k = 0; for (const a of [0, .5, 1, 1.5]) { const s = c.s + a * Math.max(3, c.v), i = Math.round(clamp((c.d ? c.e.len - s : s) / l.h, 0, l.n)); k = Math.max(k, l.k[i]); } const left = lineAt(c.e, c.d) - c.len / 2 - c.s; let v = k > .01 ? Math.max(4, Math.sqrt(GLIDE.corner / k)) : 99; if (left < 26 && c.nx && !c.bend) { if (c.fastFor !== c.nx || c.fastOn !== c.e) { const { p, q, k } = turnPlan(c, c.nx); c.fastFor = c.nx; c.fastOn = c.e; c.fast = arcOf(p, q, k).fast; } v = Math.min(v, Math.sqrt(c.fast ** 2 + 7 * Math.max(0, left))); if (!nodeOf(c.e, c.d).signal && nodeOf(c.e, c.d).arms.length > 2) v = Math.min(v, Math.sqrt(GLIDE.mouth ** 2 + 7 * Math.max(0, left))); } return v; }; // steady up to a junction without lights, as somebody may be coming
const arcOf = (p, q, k) => { const T = [0]; let was = p, m = 0; for (let i = 1; i <= 32; i++) { const t = bez(p, q, k, i / 32); T.push(T[i - 1] + Math.hypot(t[0] - was[0], t[1] - was[1])); m = Math.max(m, Math.abs(wrapA(Math.atan2(t[3], t[2]) - Math.atan2(was[3], was[2]))) / Math.max(.05, T[i] - T[i - 1])); was = t; } return { p, q, k, T, L: T[32], fast: Math.max(4, Math.sqrt(GLIDE.corner * 1.6 / Math.max(.004, m))) }; }; // a turn, and how far along it each part is, so nobody speeds up half way round
const arcAt = (t, s) => { if (s <= 0) return bez(t.p, t.q, t.k, 0); let i = 1; while (i < 32 && t.T[i] < s) i++; return bez(t.p, t.q, t.k, Math.min(1, (i - 1 + (s - t.T[i - 1]) / (t.T[i] - t.T[i - 1] || 1)) / 32)); };
const shiftLen = c => { // road needed to move over to where it wants to be, from the way it already points
  const D = (c.want || 0) - (c.o || 0), g = Math.sign(D), m = Math.max(0, (c.m || 0) * g), K = GLIDE.bend, M = GLIDE.slant, a = Math.abs(D) + m * m / (2 * K); return (a < M * M / K ? 2 * Math.sqrt(a / K) : a / M + M / K) - m / K;
};
const slide = (c, ds) => { // moving across the lane: c.o is how far over, c.m the slant (it can only change by rolling)
  const tight = T0 < (c.noBack || 0), off = (c.want || 0) - (c.o || 0), g = Math.sign(off), there = Math.abs(off) < .03, a = there ? 0 : Math.abs(off) + .1, /* steer for a touch beyond, so the last bit isn't slow */ v = Math.max(.1, Math.abs(c.v)), K = tight ? GLIDE.tight : Math.min(GLIDE.bend, GLIDE.side / (v * v)), M = tight ? 1.3 : Math.min(GLIDE.slant, 2.2 / v), m = c.m || 0;
  const to = ds < 0 ? (a > .3 ? g * Math.max(m * g, 0) : 0) : g * Math.min(M, .85 * Math.sqrt(2 * K * a), a / (tight ? 1 : Math.max(1.2, .4 * v))), step = K * Math.abs(ds) * (Math.abs(to) < Math.abs(m) ? 1.6 : 1); // backing up, it goes straight back the way it points
  c.m = m + clamp(to - m, -step, step); c.o = (c.o || 0) + c.m * ds; if (there) { const w = (c.want || 0) - c.o, k = .03 * Math.abs(ds); c.o += clamp(w, -k, k); if (Math.abs(w) < .002 && Math.abs(c.m) < .004) { c.o = c.want || 0; c.m = 0; } }
};
const pointTo = (c, to, dt) => { // swing the bodywork round to face along its path, no faster than its wheels could
  const ds = c.v * dt, fresh = c.gx === undefined || Math.hypot(c.x - c.gx, c.z - c.gz) > 3; c.gx = c.x; c.gz = c.z; if (fresh) { c.ry = c.to = to; c.steer = 0; return; }
  if (Math.abs(ds) < 1e-5) return; const most = T0 < (c.noBack || 0) ? GLIDE.tight : GLIDE.most, ahead = clamp(wrapA(to - c.to) / ds, -most, most), b = 1.2 + .25 * Math.abs(c.v); c.to = to;
  c.steer = lerp(c.steer || 0, clamp(ahead + wrapA(to - c.ry) / b * Math.sign(ds), -most, most), 1 - Math.exp(-dt / GLIDE.wheel)); c.ry = wrapA(c.ry + c.steer * ds);
};
