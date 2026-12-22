// ---------- passengers: riding in another player's vehicle ----------
// me.pas / m.pas = { o: who is driving, i: which seat }, and .car is then the driver's vehicle. The driver's game runs the vehicle; each passenger's game looks after its own seat.
const SEATS = (() => { // where each passenger's eyes are, in car space, after the driver's own seat (0)
  const own = SPEC.map(S => S.eye), pair = (x, y, z) => [[x, y, -z], [x, y, z]];
  return own.map((e, k) => k === 0 ? [e, [e[0], e[1], -e[2]], ...pair(-.98, 1.18, .36)] : k === 1 ? [e, [e[0], e[1], -e[2]], ...pair(-.3, 1.75, .42)]
    : k === 2 ? [e, ...pair(4.3, 3.65, .72), ...pair(3.3, 3.65, .72), ...pair(2.3, 3.65, .72), ...pair(1.3, 3.65, .72)] // the top deck, front seats first
      : k >= 6 ? [e, ...pair(e[0] - .4, e[1], .46)] : [e, [e[0], e[1], -e[2]]]);
})();
const seatSide = (V, i) => SEATS[V.k][i][2] > 0 ? 1 : -1, myId = () => net.guest ? net.me : 'host', idOf = o => o === me ? myId() : o.id, whoIs = id => id === myId() ? me : mates.find(m => m.id === id);
const carOf = o => o && !o.pas && (o === me ? !me.act && me.car : mates.includes(o) && o.car) || null; // the vehicle this player is driving
const taken = V => { const s = new Set([0]); for (const m of mates) { if (m.pas && m.car === V) s.add(m.pas.i); if (m.want && carOf(whoIs(m.want[0])) === V) s.add(m.want[1]); } if (me.pas && me.car === V) s.add(me.pas.i); return s; };
const freeSeat = V => { const t = taken(V); return SEATS[V.k].findIndex((_, i) => !t.has(i)); };
const lifts = look => { for (const m of mates) { const V = carOf(m); if (V && V.v.length() < 3 && V.U.y > .8 && freeSeat(V) > 0) look(V, 'seat'); } }; // cars you could get into, for ride()
const sitDown = (V, o, i) => { me.car = V; me.pas = { o, i, ry: V.ry }; V.back = i > 1 && V.k === 0; Object.assign(me, { vx: 0, vy: 0, vz: 0, boom: 0, looked: -9, jump: null }); hero.visible = false; };
const unseat = m => { m.pas = null; m.car = null; };
const turfed = V => { // the driver has got out, left, or gone in the river: so have you
  const { o } = me.pas, there = mates.includes(o), vel = me.pas.vel, sp = vel ? vel.length() : 0; if (me.act) { const d = V.door; me.act = null; if (d) { d.a = d.to = 0; doors.add(d); } }
  if (V.y < -.9) { me.car = me.pas = null; const q = go(V.x, V.z); Object.assign(me, { x: q[0], z: q[1], y: 0, vx: 0, vy: 0, vz: 0, cy: 1.68, boom: 0, ground: true, safe: [q[0], q[1]] }); me.face = me.yaw + PI; driveUI(); engine(0, 0, 0); if (there) say('Straight in the river!'); return; }
  if (sp > 5) { const now = V.v.clone(); V.v.copy(vel); bail(); V.v.copy(now); if (there) say(o.name + ' bailed out!'); } else { getOut(true); if (there) say(o.name + ' has got out, so you have too'); }
};
const ridden = dt => { // each frame as a passenger, once the vehicle has moved
  const P = me.pas, V = me.car; if (carOf(P.o) !== V) return turfed(V);
  if (mates.some(m => m.pas && m.car === V && m.pas.i === P.i && idOf(m) < myId())) { const i = freeSeat(V); if (i < 1) { getOut(true); say('That seat\'s taken'); return; } P.i = i; } // two of you went for the same seat
  const A = me.act; if (A) { if (V.v.length() < 2) return; if (A.kind === 'in' && A.path.length) { me.act = null; me.car = me.pas = null; hero.visible = me.third; me.boom = A.boom ?? me.boom; driveUI(); say(P.o.name + ' drove off without you'); return; } endAct(); driveUI(); if (!me.third) { me.yaw = V.ry - PI / 2; me.pitch = -.04; } } // they set off while you were climbing in
  Object.assign(me, { x: V.x, z: V.z, y: Math.max(0, V.y), vx: V.v.x, vz: V.v.z }); if (V.puppet) { V.f = V.v.dot(V.F); V.wheels = V.y - Math.max(0, floorAt(V.x, V.z, V.y + .5)) < .3 ? 4 : 0; }
  (P.vel ||= new V3()).copy(V.v); const v = Math.abs(V.f), was = P.v ??= v; P.gas = lerp(P.gas || 0, clamp((v - was) / Math.max(dt, 1e-3) / 4, 0, 1), 1 - Math.exp(-dt * 5)); P.v = v; const r0 = P.ry; P.ry = V.ry;
  if (V.puppet) { P.slow = lerp(P.slow ?? v, v, 1 - Math.exp(-dt * 9)); if (P.slow - v > 3.5 && T0 - (P.bang ?? -9) > .6) { P.bang = T0; me.shake = Math.max(me.shake || 0, Math.min(.16, (P.slow - v) * .018)); thud(.1); } } // you feel it when they hit something
  if (ed.on || shot || !me.on) return; engine(v, P.gas, 0); if (V.dash) { V.dash.visible = !me.third; V.dash.wheel.rotation.z = (V.st || 0) * 1.9; } carCam(V, v, r0, dt, SEATS[V.k][P.i]);
};
// ---------- everyone else's seats ----------
const seated = (m, s) => { // a remote player who says they're in somebody's vehicle; true once they've been dealt with
  m.want = Array.isArray(s.q) ? s.q : null; const p = Array.isArray(s.p) ? s.p : null, o = p && whoIs(p[0]), V = o && o !== m && carOf(o); if (!V || !SEATS[V.k][p[1]]) { if (m.pas) { if (carOf(m.pas.o) === me.car && me.car) say(m.name + ' got out'); unseat(m); } return false; }
  if (m.car && !m.pas) return false; if (!m.pas && V === me.car) say(m.name + (o === me ? ' got in with you' : ' got in')); m.pas = { o, i: p[1] }; m.car = V; return true;
};
const carried = m => { // carried by the vehicle they're in
  const V = m.car; if (carOf(m.pas.o) !== V) { if (m.puppet) unseat(m); else hopOut(m, true); return; } Object.assign(m, { x: V.x, z: V.z, y: Math.max(0, V.y), vx: V.v.x, vz: V.v.z, face: V.ry + PI / 2 });
};
const sitIn = (m, o) => { const V = carOf(o), i = V ? freeSeat(V) : -1; if (i < 1 || m.car) return false; m.car = V; m.pas = { o, i }; return true; }; // a stand-in gets in with somebody
// The bodies are solid shapes made to be seen from outside, so from the back seats and the top deck you get a plain interior to look out of instead.
const cabinOf = V => {
  if (V.cabin) return V.cabin; const b = new Batch(), col = '#' + C(V.col).getHexString(), dark = '#2c2f36', rail = (x0, y0, x1, y1, z, c) => b.geo(new T.BoxGeometry(Math.hypot(x1 - x0, y1 - y0), .06, .05).rotateZ(Math.atan2(y1 - y0, x1 - x0)), mat4((x0 + x1) / 2, (y0 + y1) / 2, z), c), both = f => { f(-1); f(1); };
  if (V.k === 0) {
    b.box(1.42, .84, 0, 1, .1, 1.6, col).box(-.53, 1.4, 0, 1.75, .04, 1.48, col).box(-1.62, .92, 0, .45, .03, 1.5, '#23262b').box(-.4, .34, 0, 2.6, .03, 1.5, '#1b1d21');
    both(s => { b.box(0, .34, s * .8, 3.7, .6, .04, col).box(-.37, .94, s * .74, .1, .47, .04, col).box(-1.2, .94, s * .74, .1, .47, .04, col).box(-.42, .4, s * .38, .14, .6, .5, dark).box(-.42, 1, s * .38, .09, .13, .24, dark); rail(.95, .94, .32, 1.42, s * .74, col); rail(-1.84, .94, -1.38, 1.42, s * .74, col); });
  } else if (V.k === 1) {
    b.box(2.1, .98, 0, .75, .08, 1.8, col).box(-.68, 2.13, 0, 3.45, .05, 1.84, col).box(-2.4, .45, 0, .06, 1.72, 1.8, col).box(-.3, .45, 0, 4.2, .03, 1.8, '#1b1d21');
    both(s => { b.box(0, .45, s * .91, 4.8, .73, .04, col).box(-1.6, 1.15, s * .91, 1.65, 1, .04, col).box(.33, 1.15, s * .91, .1, 1, .04, col).box(.35, .5, s * .42, .15, .85, .55, dark).box(.35, 1.4, s * .42, .1, .16, .26, dark); rail(1.75, 1.15, 1.05, 2.15, s * .91, col); });
  } else {
    const red = '#b81c24'; b.box(0, 2.45, 0, 8.9, .05, 2.3, '#3a3d44').box(0, 4.3, 0, 9, .05, 2.35, '#d8d4cc').box(4.48, 2.5, 0, .05, .45, 2.35, red).box(4.48, 3.95, 0, .05, .36, 2.35, red).box(-4.48, 2.5, 0, .05, 1.85, 2.35, red).box(4.4, 3.1, 0, .035, .035, 2.2, '#e9c53a');
    both(s => { b.box(0, 2.5, s * 1.17, 8.9, .5, .04, red).box(0, 3.9, s * 1.17, 8.9, .42, .04, red); for (const x of [-4.4, -2.6, -.4, 1.8, 4.42]) b.box(x, 3, s * 1.17, .1, .92, .05, red); for (const x of [3.95, 2.95, 1.95, .95, -.05, -1.05]) b.box(x, 2.5, s * .68, .1, .82, .85, '#27497c').box(x, 3.32, s * .68, .11, .04, .85, '#e9c53a'); });
  }
  const m = new T.Mesh(b.build(), propMat); m.visible = false; V.g.add(m); return V.cabin = m;
};
let cabV = null;
const cabin = () => { // swap the interior in and out
  const V = me.pas && me.car && !me.act && !me.third && !ed.on && !shot && (V => V.k === 2 || V.k < 2 && me.pas.i > 1)(me.car) ? me.car : null; if (V === cabV) return;
  if (cabV) { cabV.body.visible = true; if (cabV.cabin) cabV.cabin.visible = false; } if (V) { cabinOf(V).visible = true; V.body.visible = false; } cabV = V;
};
