// ---------- driving: any parked car, or one taken out of traffic ----------
const SPEC = [{ n: 'car', w: 1.66, h: 1.45, top: 28, acc: 8.5, eye: [-.1, 1.2, .36] }, { n: 'van', w: 1.86, h: 2.2, top: 24, acc: 6, eye: [.85, 1.8, .42] }, { n: 'bus', w: 2.4, h: 4.4, top: 17, acc: 3.6, eye: [4.65, 2.2, .6] }];
const boxOf = V => ({ x: V.x, z: V.z, w: V.len / 2, d: SPEC[V.k].w / 2, c: Math.cos(V.ry), s: Math.sin(V.ry) });
const gapTo = V => { const b = boxOf(V), dx = me.x - V.x, dz = me.z - V.z; return Math.hypot(Math.max(0, Math.abs(dx * b.c - dz * b.s) - b.w), Math.max(0, Math.abs(dx * b.s + dz * b.c) - b.d)); };
const ride = () => { // the nearest vehicle within reach
  if (me.fly || me.y > 1 || me.car) return null; let best = 2.2, hitV = null; const look = (V, from) => { if (Math.abs(V.x - me.x) > 9 || Math.abs(V.z - me.z) > 9) return; const g = gapTo(V); if (g < best) { best = g; hitV = { V, from, g }; } };
  for (const p of parked) if (!p.gone) look(p, 'parked'); for (const V of left) look(V, 'left'); for (const c of cars) if (c.v < 4) look(c, 'traffic'); return hitV;
};
const makeRide = (k, col, x, z, ry) => {
  const g = new T.Group(), L = KIND[k].len, put = (geo, m, px, shade) => { const o = new T.Mesh(geo, m); o.position.x = px; o.castShadow = o.receiveShadow = !!shade; g.add(o); return o; }, body = put(KIND[k].g, lam({ color: C(col).clone() }), 0, true);
  const lights = [put(carL.geometry, clM, L / 2), put(carT.geometry, clM, -L / 2)], glow = put(beam.geometry, beamM, L / 2); g.rotation.order = 'YXZ'; let dash = null;
  if (k < 2) { const b = new Batch(), [ex, ey, ez] = SPEC[k].eye; b.box(ex + .86, ey - .37, 0, .5, .13, SPEC[k].w - .22, '#23262b').box(ex + .62, ey - .27, ez, .06, .1, .34, '#15171a').box(ex + .585, ey - .25, ez - .07, .01, .06, .09, '#d8d4c4').box(ex + .585, ey - .25, ez + .07, .01, .06, .09, '#d8d4c4'); dash = put(b.build(), propMat, 0); const w = new Batch(); w.geo(new T.TorusGeometry(.17, .017, 6, 20), null, '#111316').box(0, -.015, 0, .32, .03, .02, '#111316'); const s = new T.Mesh(w.build(), propMat), h = new T.Group(); h.position.set(ex + .5, ey - .24, ez); h.rotation.set(0, -PI / 2, 0); s.rotation.x = -.35; h.add(s); dash.add(h); dash.wheel = s; }
  scene.add(g); return { k, col, x, z, ry, len: L, vx: 0, vz: 0, f: 0, st: 0, roll: 0, dip: 0, g, body, lights, glow, dash, b: null };
};
const left = []; // vehicles the player has got out of
const settle = V => { V.g.position.set(V.x, 0, V.z); V.g.rotation.set(V.roll, V.ry, V.dip); };
const eject = (V, e, d, s) => { // the driver gets out on the kerb side and legs it
  let p = peds[0], far = -1; for (const q of peds) { const r = farOff(q.x, q.z); if (r > far) { far = r; p = q; } } const [x, z] = loc(V.x, V.z, V.ry, 0, -SPEC[V.k].w / 2 - .6);
  Object.assign(p, { trail: null, e, d, s: clamp(s, 1, e.len - 1), side: 1, lat: 1, cross: false, wait: false, x, z, flee: 9, ry: Math.atan2(-Math.sin(V.ry), -Math.cos(V.ry)) });
};
const getIn = ({ V, from }) => {
  let car; const n = SPEC[V.k].n;
  if (from === 'left') { car = V; unsolid(V.b); V.b = null; left.splice(left.indexOf(V), 1); say('Back behind the wheel'); }
  else if (from === 'parked') { V.gone = true; unsolid(V.b); V.o.setMatrixAt(V.i, M0.makeScale(0, 0, 0)); V.o.instanceMatrix.needsUpdate = true; car = makeRide(V.k, V.c, V.x, V.z, V.ry); if (Math.random() < .35) { alarm(); say('You\'ve set the alarm off!'); } else say('You\'ve nicked a ' + n); }
  else { const { e, d, s } = V; car = makeRide(V.k, V.col, V.x, V.z, V.ry); eject(V, e, d, s); for (let i = 0; i < 12 && !drop(V, i < 8 ? 180 : 90); i++); honk(0); say(V.k === 2 ? 'You\'ve nicked a bus!' : '“Oi! That\'s my ' + n + '!”'); }
  me.car = car; Object.assign(me, { x: car.x, z: car.z, y: 0, vx: 0, vy: 0, vz: 0, boom: 0, looked: -9, stall: 0 }); hero.visible = false; if (!me.third) { me.yaw = car.ry - PI / 2; me.pitch = -.04; } driveUI(); settle(car);
};
const getOut = force => {
  const V = me.car; if (!V) return true; if (!force && Math.hypot(V.vx, V.vz) > 4) { say('Slow down first'); return false; }
  const w = SPEC[V.k].w / 2 + .6, l = V.len / 2 + .7, b = boxOf(V); let spot;
  for (const [a, c] of [[0, w], [0, -w], [-l * .6, w], [-l * .6, -w], [l * .6, w], [l * .6, -w], [-l, 0], [l, 0], [0, w + 1], [0, -w - 1]]) { const [x, z] = loc(V.x, V.z, V.ry, a, c); if (dry(x, z) && near(x, z).every(q => q.y0 > 1.7 || !pushOut(q, x, z, .36)) && cars.every(o => Math.abs(o.x - x) > 7 || Math.abs(o.z - z) > 7 || !pushOut(boxOf(o), x, z, .36))) { spot = [x, z]; break; } }
  if (!spot && !force) { say('No room to get out here'); return false; } if (!spot) spot = [V.x, V.z];
  V.vx = V.vz = V.f = V.st = V.roll = V.dip = 0; settle(V); V.b = solid(V.x, V.z, V.len, b.d * 2, SPEC[V.k].h, -1, V.ry); V.glow.visible = false; V.lights.forEach(o => o.visible = false); if (V.dash) V.dash.visible = false; left.push(V);
  if (left.length > 8) { const i = left.findIndex(o => Math.hypot(o.x - me.x, o.z - me.z) > 120); if (i >= 0) { const [o] = left.splice(i, 1); unsolid(o.b); scene.remove(o.g); o.body.material.dispose(); } }
  me.car = null; Object.assign(me, { x: spot[0], z: spot[1], y: 0, vx: 0, vy: 0, vz: 0, cy: 1.68, boom: 0, side: 0, face: V.ry + PI / 2, ground: true }); me.safe = [...spot]; driveUI(); engine(0, 0, 0); return true;
};
const driveUI = () => { const on = !!me.car; $('hud').classList.toggle('driving', on); $('speed').hidden = !on; $('dot').hidden = on || me.third; $('jump').textContent = on ? 'Brake' : 'Jump'; if (!on) keys.Space = false; };
function drive(dt) {
  const V = me.car, K = SPEC[V.k], e = k => 1 - Math.exp(-dt * k), go = clamp((keys.KeyW || keys.ArrowUp ? 1 : 0) - (keys.KeyS || keys.ArrowDown ? 1 : 0) - stick.y * 1.2, -1, 1), steer = clamp((keys.KeyA || keys.ArrowLeft ? 1 : 0) - (keys.KeyD || keys.ArrowRight ? 1 : 0) - stick.x, -1, 1), hand = !!keys.Space;
  let c = Math.cos(V.ry), s = Math.sin(V.ry), f = V.vx * c - V.vz * s, side = V.vx * s + V.vz * c; const f0 = f, r0 = V.ry;
  if (go && f * go < -.4) f += go * 17 * dt; else if (go > 0) f += go * K.acc * Math.max(0, 1 - f / K.top) * dt; else if (go < 0) f += go * K.acc * .7 * Math.max(0, 1 + f / 8) * dt; else f -= Math.sign(f) * Math.min(Math.abs(f), 1.6 * dt);
  if (hand) f -= Math.sign(f) * Math.min(Math.abs(f), 8 * dt); f *= Math.exp(-dt * .03); side *= Math.exp(-dt * (hand ? 1.5 : 9));
  V.st = lerp(V.st, steer, e(V.k === 2 ? 4 : 7)); const a = Math.abs(f), yr = V.st * Math.sign(f) * Math.min(a * .68 / (V.len * .62), 12 / Math.max(a, 1), 1.9) * (hand && a > 4 ? 1.5 : 1);
  V.vx = f * c + side * s; V.vz = -f * s + side * c;
  const n = Math.max(1, Math.ceil((Math.hypot(V.vx, V.vz) + Math.abs(yr) * V.len / 2) * dt / .25)), h = dt / n, r = Math.min(K.w / 2, 1), m = Math.max(2, Math.ceil((V.len - 2 * r) / (r * 1.3))), wet = () => { for (const u of [-.5, 0, .5]) for (const w of [-.5, .5]) { const p = loc(V.x, V.z, V.ry, u * V.len, w * K.w); if (!dry(p[0], p[1])) return 1; if (p[0] < B0.x0 + 1 || p[0] > B0.x1 - 1 || p[1] < B0.z0 + 1 || p[1] > B0.z1 - 1) return 2; } return 0; };
  let bang = 0;
  const shove = (p, x, z, o, give) => { const dx = p[0] - x, dz = p[1] - z, q = Math.hypot(dx, dz); if (q < 1e-6) return; const nx = dx / q, nz = dz / q, vn = V.vx * nx + V.vz * nz; V.x += dx; V.z += dz; V.ry += clamp((nx * Math.sin(V.ry) + nz * Math.cos(V.ry)) * -o / V.len * q * .9, -.05, .05); if (vn < 0) { bang = Math.max(bang, -vn); V.vx -= nx * vn * give; V.vz -= nz * vn * give; } };
  for (let i = 0; i < n; i++) {
    const was = [V.x, V.z, V.ry]; V.x += V.vx * h; V.z += V.vz * h; V.ry += yr * h;
    for (let pass = 0; pass < 2; pass++) for (let j = 0; j <= m; j++) {
      const o = -V.len / 2 + r + (V.len - 2 * r) * j / m; let x = V.x + Math.cos(V.ry) * o, z = V.z - Math.sin(V.ry) * o;
      for (const b of near(x, z)) { if (b.y1 < .45 || b.y0 > K.h) continue; const p = pushOut(b, x, z, r); if (p) { shove(p, x, z, o, 1.2); x = V.x + Math.cos(V.ry) * o; z = V.z - Math.sin(V.ry) * o; } }
      for (const q of cars) { if (Math.abs(q.x - x) > 8 || Math.abs(q.z - z) > 8) continue; const p = pushOut(boxOf(q), x, z, r); if (p) { const b0 = bang; shove(p, x, z, o, 1.3); q.v = 0; if (bang > 3 && b0 <= 3) honk(4); } }
    }
    const w = wet(); if (w) { const v = Math.hypot(V.vx, V.vz); bang = Math.max(bang, v); [V.x, V.z, V.ry] = was; V.vx *= -.25; V.vz *= -.25; if (w === 2 && T0 - edgeAt > 6) { edgeAt = T0; say('That\'s the edge of Riverview'); } break; }
  }
  if (bang > 2.5 && T0 - (V.hitAt || -9) > .25) { V.hitAt = T0; thud(Math.min(1, bang / 14)); V.dip -= Math.min(.06, bang * .004); }
  c = Math.cos(V.ry); s = Math.sin(V.ry); V.f = V.vx * c - V.vz * s; const slip = Math.abs(V.vx * s + V.vz * c), v = Math.abs(V.f);
  V.roll = lerp(V.roll, clamp(yr * V.f * (V.k === 2 ? .006 : .0045), -.07, .07), e(7)); V.dip = lerp(V.dip, clamp((V.f - f0) / dt * .0028, -.035, .03), e(7)); settle(V);
  me.x = V.x; me.z = V.z; me.y = 0; me.vx = V.vx; me.vz = V.vz; engine(v, Math.abs(go), slip);
  const night = U.night.value > .01; V.glow.visible = night; V.lights.forEach(o => o.visible = true); if (V.dash) { V.dash.visible = !me.third; V.dash.wheel.rotation.z = V.st * 1.9; }
  const idle = T0 - (me.looked ?? -9) > 1.1, back = V.ry - PI / 2; hero.visible = false;
  if (!me.third) { me.yaw += V.ry - r0; if (idle && v > 1) { me.yaw = turn(me.yaw, back, e(3)); me.pitch = lerp(me.pitch, -.04, e(2)); } const [ex, ey, ez] = K.eye, p = loc(V.x, V.z, V.ry, ex, ez); cam.position.set(p[0], ey, p[1]); cam.rotation.set(me.pitch, me.yaw, 0); }
  else {
    if (idle && v > 1) { me.yaw = turn(me.yaw, V.f < -2 ? back + PI : back, e(V.f < -2 ? 1.6 : 3.2)); me.pitch = lerp(me.pitch, -.16, e(2)); }
    const sn = Math.sin(me.yaw), cs = Math.cos(me.yaw), sp = Math.sin(me.pitch), cp = Math.cos(me.pitch), y = K.h + .55, d = reach(V.x, y, V.z, sn * cp, -sp, cs * cp, (V.len * .9 + 2.6) * me.zoom / 3.6); me.boom = d < me.boom ? d : lerp(me.boom, d, e(5));
    cam.position.set(V.x + sn * cp * me.boom, y - sp * me.boom, V.z + cs * cp * me.boom); cam.rotation.set(me.pitch, me.yaw, 0);
  }
  const fov = (cam.aspect < 1 ? 82 : 70) + (calm ? 0 : Math.min(12, v * .45)); if (Math.abs(cam.fov - fov) > .05) { cam.fov = lerp(cam.fov, fov, e(4)); cam.updateProjectionMatrix(); }
  if (frames % 4 === 0) $('mph').textContent = Math.round(v * 2.237);
}
// people leap out of the way of the player's car
const dodge = (p, dt) => {
  const V = me.car, fx = Math.cos(V.ry), fz = -Math.sin(V.ry), rx = p.x - V.x, rz = p.z - V.z; if (Math.abs(rx) > 40 || Math.abs(rz) > 40) return; const u = (rx * fx + rz * fz) * (V.f < 0 ? -1 : 1), w = rz * fx - rx * fz, v = Math.abs(V.f), wide = SPEC[V.k].w / 2;
  if (v > 2 && u > -V.len / 2 && u < V.len / 2 + v * .9 + 1 && Math.abs(w) < wide + 1.1) { const s = w >= 0 ? 1 : -1; p.x -= fz * s * 6.5 * dt; p.z += fx * s * 6.5 * dt; p.ry = Math.atan2(-fz * s, fx * s); p.walk = 1; p.ph += dt * 14; p.flee = Math.max(p.flee || 0, 2); }
  const q = pushOut(boxOf(V), p.x, p.z, .35); if (q) { p.x = q[0]; p.z = q[1]; p.flee = 2; }
};

