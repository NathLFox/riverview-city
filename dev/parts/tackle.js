// ---------- officers take you to the ground: a running leap at your waist, down you both go, then one of them kneels over you and you're nicked ----------
// The officer's body is posed (figure and limb, as in haul.js) and kept in p.rag, so it is drawn and sent to other players like any tumble; yours is the ordinary ragdoll, held down
const TACKLE = { from: 2.9, leap: .3, fast: 11.5, reach: .95, hit: 3.6, lift: .5, ride: .55, nick: 1.75, kneel: 4.2, miss: 4.2 }; // metres away they take off; seconds in the air; the fastest they can fly (they only go when that is enough to catch you); how close they have to end up; how hard they hit you and how much of it is upwards (metres a second, added to your own speed); seconds clinging on as you go down; seconds after the hit that you're nicked; seconds until they get off you; how fast they hit the road when they miss
const tkA = hv(), tkB = hv(), tkC = hv(), tkN = hv(), WORLD = { at: (q, out) => out.set(q[0], q[1], q[2]), dir: (q, out) => out.set(q[0], q[1], q[2]) };
const bodyAt = o => o.rag?.p?.length === 16 ? o.rag.p : null, hipsOf = (o, out) => { const P = bodyAt(o); return P ? out.copy(P[0]) : out.set(o.x, (o.y || 0) + .92, o.z); };
const goingBy = (c, x, z) => { const o = c.o; return (o === me ? me.vx : c.vx || 0) * x + (o === me ? me.vz : c.vz || 0) * z; }; // how fast you're getting away in that direction
const canTackle = (p, c, d) => { // near enough for the speed you're going, and a clear run at you?
  const o = c.o; if (d > Math.min(TACKLE.from, TACKLE.reach + (TACKLE.fast - Math.max(0, goingBy(c, (o.x - p.x) / d, (o.z - p.z) / d))) * TACKLE.leap * .9)) return false;
  if (o.car || o.fly || o.rag || o.ground === false || (o.y || 0) > 40) return false; const y = p.y || 0; for (let s = .5; s < d - .3; s += .4) if (!clearAt(lerp(p.x, o.x, s / d), lerp(p.z, o.z, s / d), y)) return false; return true; };
const tackle = (p, c, down) => { // they go for it; down: you're on the floor already, so there's no leap
  const o = c.o, pts = pedJoints(p), d = Math.hypot(o.x - p.x, o.z - p.z) || 1, way = [(o.x - p.x) / d, (o.z - p.z) / d], K = c.tk = { p, c, o, t: 0, at: down ? 0 : null, way, from: pts.map(q => q.clone()), h: pts[0].clone(), up: new V3(0, 1, 0), f: new V3(way[0], 0, way[1]), v0: Math.max(4, p.sp || 0) };
  p.rag = Object.assign(ragMake(pts, pts.map(hv)), { ped: true, k: p.h, lie: .5, tackle: K }); Object.assign(p, { hurt: null, sp: 0, va: 0 }); if (down) holdDown(o); };
const holdDown = o => o === me ? pinned() : o.puppet ? tellMate(o, { tkl: 1 }) : 0, pinned = () => { if (me.rag && me.rag.up === undefined) me.rag.held = T0 + TACKLE.kneel; };
const floored = (vx, vz, dx, dz) => { // you've been hit round the waist
  if (me.car || me.fly || !me.on || fade) return; if (me.act) endAct(); if (me.rag) return pinned(); lockHold(null); ragStart({ v: [vx, TACKLE.lift, vz], legs: .45, topple: [dx * 1.5, dz * 1.5] }); pinned(); me.shake = Math.max(me.shake || 0, .16); thud(.5); };
const standBy = (p, K, dt) => { // the other officers: round to the side, out of the way, and stand over you
  const V = hipsOf(K.o, tkA), s = K.side || 1, x = V.x - K.way[1] * s * 1.9, z = V.z + K.way[0] * s * 1.9, dx = x - p.x, dz = z - p.z, d = Math.hypot(dx, dz), a = Math.hypot(V.x - p.x, V.z - p.z); if (d < .5 || a < 2.2 && T0 - (K.t0 ??= T0) > 2.5) { face(p, V.x, V.z, dt, 8); return NOWHERE; }
  p.pace = Math.min(FUZZ.run, 1.6 + d * 1.6); if (a < 1.3) { const q = 1 / (a || 1); return [(p.x - V.x) * q * .7 + dx / d * .7, (p.z - V.z) * q * .7 + dz / d * .7, d, true]; } return [dx / d, dz / d, d, true]; };
const M00 = new T.Matrix4().makeScale(0, 0, 0), notInMyFace = () => { // as you fall the camera drops back, and nobody it ends up inside is drawn
  if (!me.rag || me.car) return; peds.forEach((p, i) => { if (Math.abs(p.x - cam.position.x) > .8 || Math.abs(p.z - cam.position.z) > .8 || Math.hypot(p.x - cam.position.x, p.z - cam.position.z) > .75 || Math.abs((p.y || 0) + 1 - cam.position.y) > 1.5) return;
    for (const k of 'bhr') pm[k].setMatrixAt(i, M00); for (const k of 'lkaf') for (const s of [0, 1]) pm[k].setMatrixAt(i * 2 + s, M00); }); };
const letUp = K => { if (K.c.tk === K) K.c.tk = null; if (K.o === me && me.rag) me.rag.held = 0; };
const offThem = (K, v) => { // finished, one way or another: back on their feet, or v: thrown down with this speed
  const p = K.p, R = p.rag, P = R.p; letUp(K); R.tackle = null; R.t = R.still = 0; if (v) { R.o = P.map((q, i) => new V3(q.x - v[0] * RH, q.y - (RAG.top.includes(i) ? -.6 : .3) * RH, q.z - v[1] * RH)); R.down = false; return; }
  R.o = P.map(q => q.clone()); R.up = 0; R.from = P.map(q => q.clone()); R.fy = Math.atan2(K.f.x, K.f.z); R.at = [P[0].x, Math.max(0, floorAt(P[0].x, P[0].z, P[0].y + .2)), P[0].z]; };
const tackling = (p, i, dt) => { // the officer, each frame until it's over
  const K = p.rag.tackle, o = K.o, c = K.c, P = p.rag.p, car = pedHit(p); K.t += dt; if (car) { letUp(K); p.rag.tackle = null; pedFall(p, car); return pedRag(p, i, dt); }
  const V = hipsOf(o, tkA), [wx, wz] = K.way, gone = Math.hypot(V.x - K.h.x, V.z - K.h.z) > 5 || o.car || o.fly || o !== me && !mates.includes(o); if (gone) { offThem(K); return pedRag(p, i, dt); }
  const ease1 = k => 1 - Math.exp(-dt * k); let feet, hands, g = floorAt(K.h.x, K.h.z, K.h.y + .2);
  if (K.at === null) { // in the air: arms out for your waist, legs trailing. They steer for you, but only so fast
    const u = Math.min(1, K.t / TACKLE.leap), d = Math.hypot(V.x - K.h.x, V.z - K.h.z) || 1; if (d > .3) { const a = ease1(9); K.way = [lerp(wx, (V.x - K.h.x) / d, a), lerp(wz, (V.z - K.h.z) / d, a)]; const l = Math.hypot(...K.way) || 1; K.way[0] /= l; K.way[1] /= l; }
    const [x, z] = K.way, left = Math.max(dt, TACKLE.leap - K.t), v = Math.min(TACKLE.fast, Math.max(K.v0, (d - .6) / left + Math.max(0, goingBy(c, x, z)))), go = Math.min(v * dt, Math.max(0, d - .6)); K.h.x += x * go; K.h.z += z * go; K.h.y = g + lerp(.9, .74, u) + .16 * Math.sin(PI * u);
    K.up.set(x * lerp(.35, 1, u), lerp(1, .3, u), z * lerp(.35, 1, u)).normalize(); K.f.set(x * lerp(1, .35, u), lerp(0, -1, u), z * lerp(1, .35, u)); const s = p.h;
    feet = [0, 1].map(n => [K.h.x - x * lerp(n ? .35 : .1, n ? .78 : .7, u) * s, Math.max(g + .07, K.h.y - lerp(.8, n ? .3 : .42, u)), K.h.z - z * lerp(n ? .35 : .1, n ? .78 : .7, u) * s]); hands = [-1, 1].map(n => new V3(K.h.x + x * .85 - z * .2 * n, K.h.y + .2, K.h.z + z * .85 + x * .2 * n));
    const Q = figure(WORLD, K.h.toArray(), K.up.toArray(), K.f.toArray(), feet, hands, s), b = ease(K.t / .13); if (b < 1) K.from.forEach((q, n) => { q.x += x * go; q.z += z * go; }); Q.forEach((q, n) => P[n].copy(b < 1 ? tkB.copy(K.from[n]).lerp(q, b) : q));
    if (d < TACKLE.reach && K.t > TACKLE.leap * .5) { // got you
      K.at = K.t; const sp = Math.min(4, v * .35) + TACKLE.hit * .6, vx = (o === me ? me.vx : c.vx || 0) * .6 + x * sp, vz = (o === me ? me.vz : c.vz || 0) * .6 + z * sp; if (o === me) floored(vx, vz, x, z); else if (o.puppet) tellMate(o, { tkl: [vx, vz, x, z].map(q2) }); else mateFall(o, { v: [vx, TACKLE.lift, vz], legs: .45, topple: [x * 1.5, z * 1.5] }); thudFar(.5, farOff(p.x, p.z), heardAt(p.x, p.z));
    } else if (K.t >= TACKLE.leap + .06) { offThem(K, [x * TACKLE.miss, z * TACKLE.miss]); thudFar(.3, farOff(p.x, p.z), heardAt(p.x, p.z)); return pedRag(p, i, dt); } // you turned out of it
  } else { // on the ground: holding on while you both go down, then up on their knees with their weight on you
    const t = K.t - K.at, B = bodyAt(o), chest = tkB.copy(B ? B[1] : V), a = tkC.subVectors(chest, V).setY(0); if (a.lengthSq() < .01) a.set(wx, 0, wz); a.normalize(); if (!K.side) { const s = (K.h.x - V.x) * a.z - (K.h.z - V.z) * a.x; K.side = s < 0 ? -1 : 1; const q = n => clearAt(V.x + a.z * n * .5, V.z - a.x * n * .5, g); if (!q(K.side) && q(-K.side)) K.side = -K.side; }
    const nx = a.z * K.side, nz = -a.x * K.side, up = smooth(TACKLE.ride, TACKLE.ride + .5, t), mx = lerp(V.x, chest.x, .35), mz = lerp(V.z, chest.z, .35), low = Math.max(g, floorAt(V.x, V.z, V.y + .2)); // up: 0 lying across you, 1 kneeling
    const hx = lerp(V.x - wx * .55, mx + nx * .46, up), hz = lerp(V.z - wz * .55, mz + nz * .46, up), hy = low + lerp(Math.max(.2, Math.min(.8, V.y - low + .1)), .5, up), k = ease1(lerp(22, 9, up)); K.h.x = lerp(K.h.x, hx, k); K.h.z = lerp(K.h.z, hz, k); K.h.y = lerp(K.h.y, hy, ease1(13));
    K.up.lerp(tkN.set(lerp(wx, -nx * .62, up), lerp(.22, .8, up), lerp(wz, -nz * .62, up)).normalize(), ease1(11)).normalize(); K.f.lerp(tkN.set(lerp(wx * .2, -nx, up), lerp(-1, -.55, up), lerp(wz * .2, -nz, up)).normalize(), ease1(11));
    const fx = lerp(wx, -nx, up), fz = lerp(wz, -nz, up), s = p.h; feet = [-1, 1].map(n => [K.h.x - fx * lerp(.74, .42, up) * s - fz * n * lerp(.1, .15, up), low + .08, K.h.z - fz * lerp(.74, .42, up) * s + fx * n * lerp(.1, .15, up)]);
    const top = Math.max(low + .22, chest.y + .13), wh = Math.max(low + .12, V.y + .1), h1 = new V3(lerp(V.x - wz * .22, chest.x + nx * .04, up), lerp(wh, top, up), lerp(V.z + wx * .22, chest.z + nz * .04, up)), h2 = new V3(lerp(V.x + wz * .22, lerp(V.x, chest.x, .35) + nx * .04, up), lerp(wh, Math.max(low + .22, lerp(V.y, chest.y, .35) + .13), up), lerp(V.z - wx * .22, lerp(V.z, chest.z, .35) + nz * .04, up));
    const sx = -(fz * (h1.x - h2.x) - fx * (h1.z - h2.z)); hands = sx > 0 ? [h1, h2] : [h2, h1]; figure(WORLD, K.h.toArray(), K.up.toArray(), K.f.toArray(), feet, hands, s).forEach((q, n) => P[n].copy(q));
    if (t > TACKLE.nick && !K.done) { K.done = true; if (fuzz.cases.includes(c)) nick(c); } if (t > TACKLE.kneel - .3) { offThem(K); return pedRag(p, i, dt); }
  }
  for (const [n, q] of P.entries()) q.y = Math.max(q.y, floorAt(q.x, q.z, K.h.y) + RAG.rad[n] * .9); p.rag.o.forEach((q, n) => q.copy(P[n])); p.x = P[0].x; p.z = P[0].z; p.y = Math.max(0, P[0].y - .7); pedSkin(p, i); return true;
};
