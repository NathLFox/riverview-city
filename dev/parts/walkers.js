// ---------- how people find their way ----------
const pgrid = new Map(), pkey = (x, z) => Math.floor(x / 4) * 8192 + Math.floor(z / 4);
const stepFree = (p, x, z) => { // could this person stand here?
  if (!dry(x, z)) return false; for (const b of near(x, z)) if (b.y1 > .4 && b.y0 < 1.6 && pushOut(b, x, z, .3)) return false; for (const b of blocks) if (!b.person && Math.abs(b.x - x) < 9 && Math.abs(b.z - z) < 9 && pushOut(b, x, z, .4)) return false;
  if (at(x, z) & DRIVE) for (const c of cars) { const dx = c.x - x, dz = c.z - z; if (Math.abs(dx) > 18 || Math.abs(dz) > 18) continue; if (pushOut(boxOf(c), x, z, .5)) return false; if (!p.cross && c.v > .6) { const u = -(dx * Math.cos(c.ry) - dz * Math.sin(c.ry)), w = Math.abs(dx * Math.sin(c.ry) + dz * Math.cos(c.ry)); if (u > 0 && u < 5 + c.v * 1.6 && w < 1.6) return false; } }
  return true;
};
const roadClear = (p, time) => { // look both ways: is anything going to get here before they are over?
  for (const c of cars) { const dx = p.x - c.x, dz = p.z - c.z; if (c.v < .6 || Math.abs(dx) + Math.abs(dz) > 75) continue; const u = dx * Math.cos(c.ry) - dz * Math.sin(c.ry), w = Math.abs(dx * Math.sin(c.ry) + dz * Math.cos(c.ry)); if (c.e !== p.e && w > 12) continue; if (u > -3 && u - c.len / 2 < c.v * time + 1) return false; }
  for (const V of me.car ? [me.car, ...loose] : loose) { const v = Math.hypot(V.v.x, V.v.z), dx = p.x - V.x, dz = p.z - V.z; if (v > 1.5 && (dx * V.v.x + dz * V.v.z) / v > -3 && Math.hypot(dx, dz) < v * time + 4) return false; } return true;
};
const crossLine = p => { for (let l = -1; l <= 1.001; l += .08) { const q = G.lane(p.e, p.d, p.s, l * wOff(p.e)); if (near(q[0], q[1]).some(b => b.y1 > .4 && b.y0 < 1.6 && pushOut(b, q[0], q[1], .4)) || blocks.some(b => pushOut(b, q[0], q[1], .5))) return false; } return true; };
const aboutTurn = p => { if (p.trail) p.d = 1 - p.d; else { p.s = p.e.len - p.s; p.d = 1 - p.d; p.side = 1 - p.side; p.lat = p.side ? 1 : -1; } };
const steer = (p, ux, uz) => { // bend the way they want to go around people and obstacles
  let ax = 0, az = 0; const i = Math.floor(p.x / 4), j = Math.floor(p.z / 4);
  for (let a = i - 1; a <= i + 1; a++) for (let b = j - 1; b <= j + 1; b++) for (const q of pgrid.get(a * 8192 + b) || []) { if (q === p) continue; const dx = q.x - p.x, dz = q.z - p.z, r = Math.hypot(dx, dz); if (r > 2.4 || r < 1e-4) continue; if (r < .95) { const k = (.95 - r) * 1.7 / r; ax -= dx * k; az -= dz * k; } const u = dx * ux + dz * uz, w = dx * uz - dz * ux; if (u > .1 && Math.abs(w) < .6 && Math.sin(q.ry) * ux + Math.cos(q.ry) * uz < .6) { ax += uz * .5; az -= ux * .5; } } // pass on the left
  if (me.on && !me.car && me.y < 2) { const dx = me.x - p.x, dz = me.z - p.z, r = Math.hypot(dx, dz), u = dx * ux + dz * uz, w = dx * uz - dz * ux; if (r < 2.6 && u > 0 && Math.abs(w) < .9) { const s = w > 0 ? -1 : 1, k = (2.8 - r) * .55; ax += uz * k * s; az -= ux * k * s; } if (r < .8 && r > 1e-4) { ax -= dx / r * .8; az -= dz / r * .8; } }
  let x = ux + ax, z = uz + az, L = Math.hypot(x, z) || 1; x /= L; z /= L; const ok = (x, z) => stepFree(p, p.x + x * .55, p.z + z * .55) && stepFree(p, p.x + x * 1.15, p.z + z * 1.15);
  if (ok(x, z)) return [x, z]; if (!stepFree(p, p.x, p.z)) return [ux, uz]; const s0 = T0 < (p.sideT || 0) ? p.turnS : 1;
  for (const a of [.4, .8, 1.2, 1.6, 2.1]) for (const s of [s0, -s0]) { const c = Math.cos(a), n = Math.sin(a) * s, X = ux * c + uz * n, Z = uz * c - ux * n; if (ok(X, Z)) { p.turnS = s; p.sideT = T0 + 1.6; return [X, Z]; } } return null;
};
const think = (p, dt) => { // returns how they move this frame: direction, distance to the target and whether they walk
  let go = true; const t = pedAt(p), dx = t[0] - p.x, dz = t[1] - p.z, d = Math.hypot(dx, dz), lost = d < 7 && d > 1.3 && !stepFree(p, t[0], t[1]), on = d < 1.5 || lost; // the way on carries past whatever is in the way
  if (p.trail) { if (on) p.s += (p.d ? -1 : 1) * p.v * dt; if (p.s < 0 || p.s > p.trail.length - 1) { p.d = 1 - p.d; p.s = clamp(p.s, 0, p.trail.length - 1); } }
  else if (p.wait) {
    go = d > .3; p.waited = (p.waited || 0) + dt; const need = (wOff(p.e) * 2) / 1.9 + .8; if (p.waited > .7 && roadClear(p, p.zebra ? Math.min(need, 5) : need + 1)) { p.wait = false; p.cross = true; p.waited = 0; } else if (p.waited > (p.zebra ? 40 : 9)) { p.wait = false; p.waited = 0; }
  } else if (p.cross) { if (on) p.lat += (p.side ? -1 : 1) * dt * Math.max(1.9, p.v) / wOff(p.e); if (Math.abs(p.lat) >= 1 && Math.sign(p.lat) !== (p.side ? 1 : -1)) { p.side = 1 - p.side; p.lat = p.side ? 1 : -1; p.cross = false; } }
  else {
    const was = p.s, e = p.e; if (on) p.s += p.v * dt; const zs = e.zeb ? (p.d ? e.len - e.zeb : e.zeb) : -1; if (zs > 0 && was < zs && p.s >= zs && Math.random() < .45) { p.wait = p.zebra = true; p.waited = 0; }
    else if (e.c === 3 && d < 1 && p.s > e.trim[p.d] + 6 && p.s < e.len - e.trim[1 - p.d] - 6 && Math.random() < dt * .02 && crossLine(p)) { p.wait = true; p.zebra = false; p.waited = 0; } // quiet street: nip over where there's a gap
    if (!p.wait && p.s >= e.len - e.walk[1 - p.d][1 - p.side]) { const n = nodeOf(e, p.d), a = armIn(e, p.d), L = n.arms.length, b = n.arms[(a.i + (p.side ? 1 : L - 1)) % L]; p.e = b.e; p.d = b.dir; p.lat = p.side ? 1 : -1; p.s = b.e.walk[b.dir][p.side]; }
  }
  if (me.on && !me.car && me.y < 2) { const a = p.x - me.x, b = p.z - me.z, r = Math.hypot(a, b); if (r < .5 && r > 1e-4) { p.x = me.x + a / r * .5; p.z = me.z + b / r * .5; } }
  let ux = 0, uz = 0; if (d > .001) { ux = dx / d; uz = dz / d; if (p.flee > 0 && (me.car ? [me.car, ...loose] : loose).some(V => Math.hypot(V.x - p.x, V.z - p.z) < 7 && (V.x - p.x) * ux + (V.z - p.z) * uz > 0)) go = false; // don't step back out in front of it
    if (go) { const q = steer(p, ux, uz); if (q) [ux, uz] = q; else go = false; } }
  p.chk = (p.chk || 0) + dt; if (p.chk > 2.5) { const far = Math.hypot(p.x - (p.ox ?? 1e9), p.z - (p.oz ?? 1e9)); p.ox = p.x; p.oz = p.z; p.chk = 0; if (!p.wait && far < .6) { p.jam = (p.jam || 0) + 1; if (p.jam % 2) { if (!p.cross) aboutTurn(p); } else if (p.jam > 3 && unseen(p.x, p.z)) { dropPed(p, 60); p.jam = 0; } } else p.jam = 0; }
  return [ux, uz, d, go];
};
