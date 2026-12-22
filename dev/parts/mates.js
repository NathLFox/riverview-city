// ---------- other players: people sharing this world. Stand-ins for now (riverview.buddy); a network connection drives them later ----------
const MATE = { cols: ['#2f6fd0', '#2e9a4a', '#e0a21a', '#8a3fc4', '#e06a1a', '#19a0a8', '#d0408a'], keep: 60, tag: 120, show: 170 }; // jacket colours; metres within which nothing near another player gets recycled; how far off you can see their name and them
const NONE = [], drv = () => { const mine = me.car && !me.pas; if (!mates.length && !netV.size) return mine ? [me.car] : NONE; const l = mine ? [me.car] : []; for (const m of mates) if (m.car && !m.pas) l.push(m.car); for (const V of netV.values()) l.push(V); return l; }; // (on a guest, the host's wrecks count too) // every vehicle someone is driving
const feet = () => { const l = me.on && !me.car ? [me] : []; for (const m of mates) if (!m.car) l.push(m); return l; }; // every player on foot
const avPath = o => { const p = []; while (o && o !== hero) { p.unshift(o.parent.children.indexOf(o)); o = o.parent; } return p; }, avAt = (r, p) => p.reduce((o, i) => o.children[i], r);
const recolour = (root, col) => { // their own jacket colour, so you can tell players apart
  if (col === JK) return; // red is how it comes
  const from = [C(JK), C('#a51a22')], to = [C(col), C(col).multiplyScalar(.8)];
  root.traverse(o => { if (!o.geometry?.attributes?.color) return; o.geometry = o.geometry.clone(); o.userData.own = true; const c = o.geometry.attributes.color; for (let i = 0; i < c.count; i++) for (let k = 0; k < 2; k++) if (Math.abs(c.getX(i) - from[k].r) + Math.abs(c.getY(i) - from[k].g) + Math.abs(c.getZ(i) - from[k].b) < .03) { c.setXYZ(i, to[k].r, to[k].g, to[k].b); break; } c.needsUpdate = true; });
};
let worn = JK; const redKit = new Map(); // your own jacket: red, unless the game you've joined gave you another colour
const wear = col => {
  if (col === worn) return; for (const [o, g] of redKit) { o.geometry.dispose(); o.geometry = g; } redKit.clear(); worn = col; if (col === JK) return;
  hero.traverse(o => { if (o.geometry) redKit.set(o, o.geometry); }); recolour(hero, col); hero.traverse(o => { if (redKit.get(o) === o.geometry) redKit.delete(o); delete o.userData.own; });
};
const makeAvatar = col => { // a copy of you, in their colours
  const mine = worn; wear(JK); const was = hero.visible, root = hero.clone(true); wear(mine); hero.visible = was; root.visible = true; recolour(root, col); scene.add(root);
  return { root, heroIn: avAt(root, avPath(heroIn)), torso: avAt(root, avPath(torso)), headG: avAt(root, avPath(headG)), legs: legs.map(l => ({ hip: avAt(root, avPath(l.hip)), knee: avAt(root, avPath(l.knee)) })), arms: arms.map(a => ({ sh: avAt(root, avPath(a.sh)), el: avAt(root, avPath(a.el)) })) };
};
const tagOf = (name, col) => { // their name, floating over them
  const c = document.createElement('canvas'); c.width = 256; c.height = 64; const g = c.getContext('2d'); g.font = '700 34px "Barlow Condensed", sans-serif'; const w = Math.min(248, g.measureText(name).width + 34), x0 = (256 - w) / 2;
  g.fillStyle = 'rgba(18,20,24,.8)'; g.beginPath(); g.roundRect(x0, 10, w, 44, 10); g.fill(); g.fillStyle = col; g.fillRect(x0 + 9, 22, 6, 20); g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(name, 128 + 5, 33);
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; const s = new T.Sprite(new T.SpriteMaterial({ map: t, transparent: true, depthWrite: false, sizeAttenuation: false })); s.scale.set(.3, .075, 1); s.renderOrder = 9; scene.add(s); return s;
};
let mateN = 0;
const join = (o = {}) => { // another player arrives
  const i = mateN++, col = o.col || MATE.cols[i % MATE.cols.length], name = o.name || 'Player ' + (i + 2);
  const m = { id: o.id ?? 'm' + i, name, col, x: o.x ?? me.x + 2, z: o.z ?? me.z, y: o.y ?? 0, vx: 0, vy: 0, vz: 0, face: o.face ?? me.yaw + PI, ground: true, fly: false, car: null, gait: {}, pose: { tilt: 0, air: 0, fly: 0, run: 0 }, safe: [o.x ?? me.x, o.z ?? me.z],
    ctl: { vx: 0, vz: 0, jump: false, drive: { go: 0, steer: 0, hand: false } }, puppet: !!o.puppet, bot: o.bot || null, mate: true, on: true, f: { m: null, t: 0, st: 0, n: -1 }, box: 0, lx: 0, lz: 1, slip: [0, 0, 0], hurt: null };
  m.av = makeAvatar(col); m.tag = tagOf(name, col); mates.push(m); return m;
};
const leave = m => { const i = mates.indexOf(m); if (i < 0) return; forget(m); if (m.pas) unseat(m); if (m.car) { if (m.puppet && !net.host) { scrap(m.car); m.car = null; } else hopOut(m, true); } scene.remove(m.av.root); m.av.root.traverse(o => { if (o.userData.own) o.geometry.dispose(); }); scene.remove(m.tag); m.tag.material.map.dispose(); m.tag.material.dispose(); mates.splice(i, 1); };
const hopIn = (m, k = 0, col, ry = m.face - PI / 2) => { // into a vehicle: a kind (0 car, 1 van, ...) brings a fresh one, or one left behind
  if (m.car) return m.car; let V;
  if (typeof k === 'object') { V = k; const j = left.indexOf(V); if (j >= 0) { left.splice(j, 1); unsolid(V.b); V.b = null; upright(V); } else return null; }
  else V = makeRide(k, col || CARC[Math.random() * CARC.length | 0], m.x, m.z, ry);
  V.wreck = false; V.mate = m; if (V.dash) V.dash.visible = false; settle(V); m.car = V; m.ctl.drive = { go: 0, steer: 0, hand: false }; return V;
};
const hopOut = (m, force) => { // out of the vehicle, on whichever side there's room
  const V = m.car; if (!V) return true; const moving = V.v.length() > 4; if (!force && moving) return false; const w = SPEC[V.k].w / 2 + .6, l = V.len / 2 + .7; let spot;
  for (const [a, c] of [[0, w], [0, -w], [-l * .6, w], [-l * .6, -w], [l * .6, w], [l * .6, -w], [-l, 0], [l, 0]]) { const [x, z] = loc(V.x, V.z, V.ry, a, c), y = floorAt(x, z, V.y + .5); if (y > -1 && near(x, z).every(q => q.y0 > y + 1.7 || q.y1 <= y + .45 || !pushOut(q, x, z, .36))) { spot = [x, z, y]; break; } }
  if (!spot && !force) return false; if (!spot) spot = [V.x, V.z, Math.max(0, V.y)];
  const pas = m.pas; m.car = m.pas = null; if (!pas) { V.mate = null; V.puppet = false; V.from = m.id; V.fromAt = T0; if (moving || V.wheels < 3) letGo(V); else park(V); } Object.assign(m, { x: spot[0], z: spot[1], y: spot[2], vx: 0, vy: 0, vz: 0, face: V.ry + PI / 2, ground: true }); if (pas && moving && spot[2] < 1) mateFall(m, { v: [V.v.x * .9, 1, V.v.z * .9], legs: 1 }); return true;
};
const bump = (m, nx, nz) => { // keep another player out of walls, cars, the river and other people (your own hit(), for them)
  for (let pass = 0; pass < 2; pass++) for (const b of near(nx, nz)) { if (m.y >= b.y1 - .45 || m.y + 1.75 <= b.y0) continue; const p = pushOut(b, nx, nz, .38); if (p) [nx, nz] = p; }
  for (const V of [...loose, ...drv()]) if (Math.abs(V.y - m.y) < 1.5) { const p = pushOut(boxOf(V), nx, nz, .36); if (p) [nx, nz] = p; }
  if (m.y < 1.2) { for (const c of cars) { if ((nx - c.x) ** 2 + (nz - c.z) ** 2 > 40) continue; const p = pushOut(boxOf(c), nx, nz, .35); if (p) [nx, nz] = p; } const ok = (x, z) => dry(x + .4, z) && dry(x - .4, z) && dry(x, z + .4) && dry(x, z - .4); if (!ok(nx, nz) && ok(m.x, m.z)) { if (ok(nx, m.z)) nz = m.z; else if (ok(m.x, nz)) nx = m.x; else { nx = m.x; nz = m.z; } } }
  for (const o of feet()) if (o !== m && Math.abs(o.y - m.y) < 1.5) { const dx = nx - o.x, dz = nz - o.z, r = Math.hypot(dx, dz); if (r < .6 && r > 1e-4) { nx = o.x + dx / r * .6; nz = o.z + dz / r * .6; } }
  return [nx, nz];
};
const stride = (m, dt) => { // walking, running and jumping, from what they want to do (m.ctl)
  const c = m.ctl, k = 1 - Math.exp(-dt * (m.ground ? 9 : 2)); m.vx = lerp(m.vx, c.vx, k); m.vz = lerp(m.vz, c.vz, k); if (!Number.isFinite(m.vx) || !Number.isFinite(m.vz)) m.vx = m.vz = 0; if (c.jump && m.ground) { m.vy = 6.2; m.ground = false; } c.jump = false;
  const x0 = m.x, z0 = m.z, steps = Math.ceil(Math.hypot(m.vx, m.vz) * dt / .3) || 1; for (let i = 0; i < steps; i++) [m.x, m.z] = bump(m, m.x + m.vx * dt / steps, m.z + m.vz * dt / steps);
  if (m.ground && dt > 0) { const ax = (m.x - x0) / dt, az = (m.z - z0) / dt; if (Math.hypot(ax, az) < Math.hypot(m.vx, m.vz)) { m.vx = ax; m.vz = az; } }
  m.x = clamp(m.x, B0.x0 + 2, B0.x1 - 2); m.z = clamp(m.z, B0.z0 + 2, B0.z1 - 2);
  let g = dry(m.x, m.z) ? 0 : -20; for (const b of near(m.x, m.z)) if (b.y1 <= m.y + .5 && b.y1 > g && pushOut(b, m.x, m.z, .15)) g = b.y1; g = Math.max(g, rampUp(m.x, m.z, m.y) || -20);
  m.vy -= 19 * dt; if (m.ground && m.vy <= 0 && m.y - g < .5) m.y = g; else m.y += m.vy * dt; if (m.y <= g) { m.y = g; m.vy = Math.max(0, m.vy); m.ground = true; } else m.ground = m.y - g < .02;
  if (m.ground && g > -1 && g < 1) m.safe = [m.x, m.z]; if (m.y < -4) { [m.x, m.z] = m.safe; m.y = m.vy = 0; }
  const v = Math.hypot(m.vx, m.vz); if (v > .4) m.face = turn(m.face, Math.atan2(m.vx, m.vz), 1 - Math.exp(-dt * 10)); gait(m.gait, m.ground ? v : 0, dt, .87);
};
const steady = (m, dt) => { // at the wheel
  if (m.pas) return carried(m);
  const V = m.car; if (!m.puppet) { const under = physics(V, dt, m.ctl.drive); if (under) { splash(V); m.car = null; scrap(V); const q = go(...V.dryAt); Object.assign(m, { x: q[0], z: q[1], y: 0, vx: 0, vy: 0, vz: 0, ground: true }); return; } }
  if (!m.puppet) { if ((V.U.y < .45 || V.wheels < 3) && V.v.length() < 1 && V.w.length() < 1) { V.bad = (V.bad || 0) + dt; if (V.bad > 1.8) upright(V, V.x, V.z); } else V.bad = 0; }
  Object.assign(m, { x: V.x, z: V.z, y: Math.max(0, V.y), vx: V.v.x, vz: V.v.z, face: V.ry + PI / 2 }); V.glow.visible = U.night.value > .01 && !V.broken[0]; V.lights.forEach((o, i) => o.visible = !V.broken[i]); if (V.dash) V.dash.visible = false;
};
const dress = (m, dt) => { // their body and name, drawn where they are (your third-person pose, for them)
  const av = m.av, d = Math.hypot(m.x - cam.position.x, m.z - cam.position.z), show = !m.car && d < MATE.show; av.root.visible = show; m.tag.visible = d < MATE.tag && !(m.car && m.car === me.car); m.tag.position.set(m.x, m.rag ? m.rag.p[0].y + 1.1 : m.car ? Math.max(0, m.car.y) + SPEC[m.car.k].h + .8 + (m.pas ? m.pas.i * .42 : 0) : m.y + 2.2, m.z); if (!show) return; if (m.rag) { heroSkin(m.rag.p, av); m.limp = true; return; } if (m.limp) { m.limp = false; heroRest(av, m.face); }
  const Gt = m.gait; if (!Gt.legs) return; const e = k => 1 - Math.exp(-dt * k), v = Math.hypot(m.vx, m.vz), air = !m.ground, run = Gt.r * Gt.amp, P = m.pose, k = e(12), acc = clamp(((v - (P.v ?? v)) / Math.max(dt, 1e-3)) * .02, -.12, .12); P.v = v;
  P.tilt = lerp(P.tilt, run * .17 + Gt.amp * .03 + acc, e(6)); P.air = lerp(P.air, air ? 1 : 0, k); P.run = lerp(P.run, run, k);
  av.root.position.set(m.x, m.y + .95, m.z); av.heroIn.position.y = -.95 + (Gt.pel - .88) * (1 - P.air); av.root.rotation.set(P.tilt, m.face, 0);
  const th = av.legs.map((l, i) => { const f = Gt.legs[i], [a, b] = legIK(.43, .44, f.reach, Gt.pel - f.y), still = 1 - P.air; l.hip.rotation.set(-a * still - P.air * (i ? .75 : .1), 0, 0); l.knee.rotation.x = b * still + .06 + P.air * (i ? 1.1 : .5); return a; });
  av.arms.forEach((a, i) => { const q = i ? 1 : -1; a.sh.rotation.set((th[i] - th[1 - i]) * lerp(.45, .6, Gt.r) * (1 - P.air) - P.air * .5, 0, q * (.07 + P.air * .45)); a.el.rotation.x = -.15 - (run * 1.35 + Gt.amp * .15) - P.air * .3; });
  av.torso.rotation.y = (th[0] - th[1]) * .14; av.headG.rotation.set(-P.tilt * .75, 0, 0);
  if (v > .15) { const c = Math.cos(m.face), s = Math.sin(m.face); m.lx = lerp(m.lx, (m.vx * c - m.vz * s) / v, k); m.lz = lerp(m.lz, (m.vx * s + m.vz * c) / v, k); }
  fightSkin({ B: av, f: m.f, g: Gt, face: m.face, air: P.air, box: m.box, lx: m.lx, lz: m.lz, hurt: m.hurt, slip: m.slip });
};
// a stand-in player for trying things out: 'follow' keeps you company (and drives after you), 'wander' tags along behind passers-by, 'drive' follows the traffic
const BOT = { gap: [2.5, 4], carGap: 11, far: 80 };
const leadCar = (V, l) => l.filter(c => Math.hypot(c.x - V.x, c.z - V.z) < 70 && (c.x - V.x) * Math.cos(V.ry) - (c.z - V.z) * Math.sin(V.ry) > 4).sort((a, b) => Math.hypot(a.x - V.x, a.z - V.z) - Math.hypot(b.x - V.x, b.z - V.z))[0];
const chaseIn = (m, t, gap) => { // drive after something: along the way it went (so corners aren't cut), keeping a gap
  const V = m.car, b = m.bot; if (b.after !== t) { b.after = t; b.crumbs = []; } const cr = b.crumbs, last = cr[cr.length - 1]; if (!last || Math.hypot(t.x - last[0], t.z - last[1]) > 2) cr.push([t.x, t.z]); if (cr.length > 80) cr.shift();
  const fx = Math.cos(V.ry), fz = -Math.sin(V.ry); while (cr.length > 1 && ((cr[0][0] - V.x) * fx + (cr[0][1] - V.z) * fz < 5 || Math.hypot(cr[0][0] - V.x, cr[0][1] - V.z) < 5)) cr.shift(); const aim = cr.length ? cr[0] : [t.x, t.z];
  const dx = t.x - V.x, dz = t.z - V.z, d = Math.hypot(dx, dz), er = off(Math.atan2(-(aim[1] - V.z), aim[0] - V.x), V.ry), ahead = Math.max(0, (dx * fx + dz * fz) / (d || 1)), their = (t.v?.isVector3 ? t.v.length() : t.v || 0) * ahead, sp = clamp(their + clamp((d - gap) * .6, -their - 2, 7), 0, 45) * clamp(1.35 - Math.abs(er) * .9, .3, 1); V.f ??= 0;
  m.ctl.drive = { go: clamp((sp - V.f) / 3, -1, 1), steer: clamp(er * 2.4, -1, 1) * (V.f < -.5 ? -1 : 1), hand: sp < .1 && V.f < 1 };
};
const think2 = (m, dt) => { // the stand-in's choices
  const b = m.bot, c = m.ctl; b.t = (b.t || 0) + dt;
  const chauffeur = me.pas?.o === m; if (b.mode === 'follow' && !chauffeur) {
    if (m.pas) return; if (me.car && !me.pas && !m.car && !b.own && me.car.v.length() < 3 && Math.hypot(me.x - m.x, me.z - m.z) < 12 && sitIn(m, me)) return; // ride with you if there's room, or follow in their own car
    if (me.car && !m.car) { if (Math.hypot(me.x - m.x, me.z - m.z) < 40) hopIn(m, me.car.k > 2 ? me.car.k : 0, null, me.car.ry); else { c.vx = c.vz = 0; return; } }
    if (!me.car && m.car) { if (m.car.v.length() < 2) hopOut(m); else { m.ctl.drive = { go: -clamp(m.car.f / 3, -1, 1), steer: 0, hand: true }; return; } }
    if (m.car) return chaseIn(m, me.car, BOT.carGap);
    const sd = b.side ||= 1, fx = Math.cos(me.face ?? me.yaw + PI), fz = -Math.sin(me.face ?? me.yaw + PI); let tx = me.x + fx * 1.7 * sd, tz = me.z + fz * 1.7 * sd; if (near(tx, tz).some(q => q.y1 > me.y + .4 && q.y0 < me.y + 1.6 && pushOut(q, tx, tz, .4)) || !dry(tx, tz)) { b.side = -sd; tx = me.x - fx * 1.7 * sd; tz = me.z - fz * 1.7 * sd; } // walk beside you, not behind
    const dx = tx - m.x, dz = tz - m.z, d = Math.hypot(dx, dz) || 1; if (Math.hypot(me.x - m.x, me.z - m.z) > BOT.far) { const a = me.yaw; Object.assign(m, { x: me.x + Math.sin(a) * 6, z: me.z + Math.cos(a) * 6, y: me.y, vx: 0, vz: 0 }); return; } // left behind: catch up out of sight
    const you = Math.hypot(me.vx, me.vz), sp = d > 6 ? GAIT.run : d > 1.2 ? Math.max(GAIT.walk * .8, you * 1.15) : d > .4 ? you : 0; c.vx = dx / d * sp; c.vz = dz / d * sp; return;
  }
  if (b.mode === 'drive' || chauffeur) { if (!m.car) hopIn(m, b.k ?? 0); let l = b.lead; if (!l || !cars.includes(l) || Math.hypot(l.x - m.x, l.z - m.z) > 70) l = b.lead = leadCar(m.car, cars); if (!l) { m.ctl.drive = { go: 0, steer: 0, hand: true }; return; } return chaseIn(m, l, BOT.carGap); }
  if (m.car) { hopOut(m, true); return; } // wander
  let p = b.lead; if (!p || p.rag || p.flee > 0 || Math.hypot(p.x - m.x, p.z - m.z) > 30) p = b.lead = peds.filter(q => !q.rag && !q.foe && !q.mood && !q.trail && Math.hypot(q.x - m.x, q.z - m.z) < 60).sort((a, q) => Math.hypot(a.x - m.x, a.z - m.z) - Math.hypot(q.x - m.x, q.z - m.z))[0];
  if (!p) { c.vx = c.vz = 0; return; } const dx = p.x - m.x, dz = p.z - m.z, d = Math.hypot(dx, dz) || 1, sp = d > 8 ? GAIT.run : d > 3.5 ? GAIT.walk * 1.15 : d > 2.5 ? Math.min(GAIT.walk, p.va || 0) : 0; c.vx = dx / d * sp; c.vz = dz / d * sp;
};
const buddy = (mode = 'follow', o = {}) => { const a = me.yaw + PI / 2; return join({ name: 'Buddy', x: me.x + Math.sin(a) * 2, z: me.z + Math.cos(a) * 2, y: me.y, face: me.yaw + PI, ...o, bot: { mode, ...(o.bot || {}) } }); };
const moveMates = dt => { for (const m of [...mates]) { if (m.bot && !m.puppet) think2(m, dt); if (m.car) steady(m, dt); else if (!m.puppet) { if (m.rag) limp(m, dt); else { sore(m, dt); if (!m.rag) stride(m, dt); } } dress(m, dt); } share(dt); };
// share the city's people and traffic between the players, so nobody walks an empty town: every half second, if someone has far fewer around them, a few from the edges are moved their way, out of sight
const SHARE = { every: .5, peds: [150, 3], cars: [220, 2], fair: .6, clear: 60 }; // metres counted round each player and how many move at a time; the share that counts as fair; how near any player nothing may appear
let shareT = 0;
const share = dt => {
  if (!mates.length || ed.on || net.guest || (shareT += dt) < SHARE.every) return; shareT = 0; const who = [focus, ...mates];
  const fits = (x, z, need, R) => who.every(w => w === need || Math.hypot(w.x - x, w.z - z) > SHARE.clear) && unseen(x, z) && Math.hypot(need.x - x, need.z - z) > 35 && Math.hypot(need.x - x, need.z - z) < R * .9;
  for (const kind of ['peds', 'cars']) {
    const list = kind === 'peds' ? peds : cars, [R, n] = SHARE[kind], cnt = who.map(w => list.filter(o => Math.hypot(o.x - w.x, o.z - w.z) < R).length); let lo = 0, hi = 0; cnt.forEach((c, i) => { if (c < cnt[lo]) lo = i; if (c > cnt[hi]) hi = i; });
    if (cnt[lo] >= cnt[hi] * SHARE.fair - 1) continue; const need = who[lo]; let moved = 0;
    const spare = list.filter(o => kind === 'peds' ? !o.rag && !o.foe && !o.mood && !o.mull && !(o.flee > 0) && !o.hurt : !o.turn && !o.pass).map(o => [farOff(o.x, o.z), o]).filter(q => q[0] > SHARE.clear && unseen(q[1].x, q[1].z)).sort((a, b) => b[0] - a[0]);
    for (const [, o] of spare) { if (moved >= n) break; const was = { ...o };
      toward.at = need; let ok = false; try { for (let t = 0; t < 10 && !ok; t++) { if (kind === 'peds') { dropPed(o, 40); ok = fits(o.x, o.z, need, R); } else if (drop(o, 60)) { const q = G.lane(o.e, o.d, o.s, OFF[o.e.c]); ok = fits(q[0], q[1], need, R); if (ok) { o.x = q[0]; o.z = q[1]; o.ry = ryOf(q[2], q[3]); carI[o.k].setMatrixAt(o.i, M0.makeScale(0, 0, 0)); carI[o.k].instanceMatrix.needsUpdate = true; } } } } finally { toward.at = null; }
      if (ok) moved++; else { for (const k in o) if (!(k in was)) delete o[k]; Object.assign(o, was); } }
  }
};
