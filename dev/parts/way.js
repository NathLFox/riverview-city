// ---------- making way: drivers get up on the kerb for a police car with its siren going, and people on foot run from it (way.js). Runs on the host ----------
const WAY = {
  hear: 80, soon: 5, side: 13, // metres off a driver minds a siren, seconds before it reaches them, and how far to the side of its path they can be
  kerb: [1.15, .8, .45, .1, -.35, -.8], // how far past the edge of the road the middle of the car tries to get, best first
  roll: 6, mount: 3.8, room: 2.6, over: 3, swerve: [.5, 8, .85], wait: [.7, 1.8], // how fast they go looking for a gap, how fast over the kerb, clear metres they leave in front so they can get off again, how far over a junction's line they'll go to do it, how sharply they pull across (tightest curve, sideways grip, slant), seconds they sit after it's gone by
  flee: 45, chased: 24, foot: 15, react: [.1, .8], run: [2.5, 4.5] // metres people run from a siren, from a car being chased, and from someone being chased on foot; seconds to take it in; seconds they keep going after
};
let sirens = [], uproar = [], kerbed = []; // cars with sirens on; everything to run from; traffic up on the pavement
const wayList = () => { // once a frame
  sirens = (fuzz.show || []).filter(q => q.siren && q.V).map(q => q.V); uproar = sirens.map(V => ({ x: V.x, z: V.z, y: V.y, r: WAY.flee })); for (const c of fuzz.cases) if (c.chase) { const o = c.o, t = o.car && !o.act ? o.car : o; uproar.push({ x: t.x, z: t.z, y: t.y || 0, r: o.car ? WAY.chased : WAY.foot }); }
};
const siren4 = c => { // is one coming this way?
  for (const V of sirens) { const dx = c.x - V.x, dz = c.z - V.z, d = Math.hypot(dx, dz); if (d > WAY.hear || Math.abs(V.y - (c.y || 0)) > 2.4) continue; const v = Math.hypot(V.v.x, V.v.z), on = v > 2 ? (dx * V.v.x + dz * V.v.z) / v : d * Math.cos(off(Math.atan2(-dz, dx), V.ry)), to = Math.sqrt(Math.max(0, d * d - on * on));
    if (on < -4 || on > 14 && (on / Math.max(v, 6) > WAY.soon || to > Math.max(WAY.side, on * .4)) || d > 20 && !sightline(V.x, V.z, c.x, c.z, 3)) continue; return true; } return false;
};
const kerbNear = c => { const by = (q, r) => Math.abs(q.x - c.x) < r && Math.abs(q.z - c.z) < r && !(q.y > 2); return { blocks: blocks.filter(b => by(b, 34)), cars: cars.filter(a => a !== c && by(a, 34)).map(boxOf), peds: peds.filter(p => by(p, 26)) }; };
const kerbHit = (c, u, o, w = kerbNear(c)) => { // would it touch anything that far on, that far over?
  const q = pathAt(c, c.s + u), x = q[0] - q[3] * o, z = q[1] + q[2] * o, h = halfW(c) - .06, by = b => Math.abs(b.x - x) < 9 && Math.abs(b.z - z) < 9;
  return !dry(x, z) || near(x, z).some(b => b.y1 > .3 && b.y0 < 1.5 && pushOut(b, x, z, h)) || w.blocks.some(b => by(b) && pushOut(b, x, z, h)) || w.cars.some(b => by(b) && pushOut(b, x, z, h)) || w.peds.some(p => Math.abs(p.x - x) < 2 && Math.abs(p.z - z) < 2 && Math.hypot(p.x - x, p.z - z) < h + .4);
};
const swerveK = c => c.v < 2.6 ? GLIDE.tight : Math.min(WAY.swerve[0], WAY.swerve[1] / (c.v * c.v));
const makeWay = (c, end) => { // sets c.want, how far over to go; returns how fast it may go meanwhile
  if (T0 > (c.earAt || 0)) { c.earAt = T0 + .15 + Math.random() * .1; if (sirens.length && siren4(c)) c.giveTill = T0 + span(WAY.wait); }
  const give = T0 < (c.giveTill || 0), nose = c.len / 2; if (!give && !c.kerb) return 99; if (c.turn) return 99; // half way round a corner: carry on
  const left = end + WAY.over - c.s; w = kerbNear(c); c.pass = null; let room = 6; for (let u = nose - .4; u < nose + 6; u += .7) if (kerbHit(c, u, c.o || 0, w)) { room = Math.max(0, u - nose - .3); break; }
  if (c.v < 2.6) c.noBack = T0 + .2; // on full lock
  if (!give) { // back onto the road
    c.want = 0; if (Math.abs(c.o || 0) < .12) { c.kerb = false; c.goal = null; return 99; } if ((room < .5 || left < WAY.over + 3 && Math.abs(c.o) > .7) && c.v < .5 && !(c.back > 0) && T0 > (c.kbAt || 0)) { c.back = 1.3; c.kbAt = T0 + 2.5; } return Math.min(WAY.mount, Math.sqrt(5 * Math.max(room, c.back > 0 ? 1 : 0)));
  }
  if (!c.kerb) { c.kerb = true; c.kerbAt = T0; c.goal = null; c.lookAt = 0; }
  if (T0 > (c.lookAt || 0) && (c.goal === null || Math.abs(c.o - c.goal) > .1 || c.goalK > 1)) { // the best gap from here
    c.lookAt = T0 + .15; const was = c.goal; c.goal = null; for (let k = 0; k < WAY.kerb.length; k++) { const o = c.e.off - c.e.hw - WAY.kerb[k], D = Math.abs(o - (c.o || 0)), need = D < .1 ? 0 : 2 * Math.sqrt(D / swerveK(c)); if (left < need) continue; let ok = true;
      for (let u = 0; u <= need + nose + WAY.room && ok; u += .9) { const f = clamp((u + nose * .5) / Math.max(need, .1), 0, 1), s = f * f * (3 - 2 * f); if (kerbHit(c, u, lerp(c.o || 0, o, need ? s : 1), w)) ok = false; } if (ok) { c.goal = o; c.goalK = k; break; } }
    if (c.goal === null && was !== null && Math.abs((c.o || 0) - was) < .5) { c.goal = c.o; c.goalK = 0; } }
  const there = c.goal !== null && Math.abs((c.o || 0) - c.goal) < .15; c.want = c.goal ?? Math.min(0, c.o || 0); if (c.goal !== null && c.want > c.e.off) c.want = 0;
  return Math.min(there && c.goalK < 4 ? 0 : c.goal !== null && c.goalK < 4 ? WAY.mount : WAY.roll, Math.sqrt(6 * room), Math.sqrt(8 * Math.max(0, left - .5)));
};
const liftOff = c => { // sit it on the road, the pavement, or two wheels on each
  const fx = Math.cos(c.ry), fz = -Math.sin(c.ry), l = c.len * .3, w = SPEC[c.k].w * .42, h = (u, v) => roadY(c.x + fx * u - fz * v, c.z + fz * u + fx * v), a = h(l, w), b = h(l, -w), d = h(-l, w), e = h(-l, -w), m = (a + b + d + e) / 4;
  if (m < -STEP.drop * .97) { c.y = c.tilt = c.heel = 0; return; } c.y = m || 1e-4; c.tilt = (a + b - d - e) / 4 / l; c.heel = -(a + d - b - e) / 4 / w;
};
const alarmed = p => { // on foot: hear a siren or see a chase, and run for it
  if (T0 < (p.earAt || 0)) return; p.earAt = T0 + .2 + Math.random() * .1; let s = null, b = 1e9; for (const q of uproar) { const d = Math.hypot(q.x - p.x, q.z - p.z); if (d < q.r && d < b && Math.abs(q.y - (p.y || 0)) < 4) { b = d; s = q; } }
  if (!s || p.rag || p.foe || p.call || p.cop || p.hurt || p.mood && !['stare', 'square'].includes(p.mood.k)) { if (!s) p.heard = 0; return; } if (!p.heard) p.heard = T0 + span(WAY.react); if (T0 < p.heard) return;
  p.wait = p.zebra = false; p.waited = 0; p.mood = null; const fresh = !(p.flee > 0); p.flee = Math.max(p.flee || 0, span(WAY.run)); p.fear = { x: s.x, z: s.z, at: fresh ? T0 : p.fear?.at ?? T0 }; if (fresh && !p.cross && towards(p, s.x, s.z)) aboutTurn(p);
};
