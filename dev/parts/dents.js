// ---------- damage everyone can see ----------
// Every vehicle has an id that is the same in every game (uid), and a list of its dents, oldest first. One game at a time adds to a list:
// the driver's while someone is driving it, otherwise the host's. The rest are sent the new dents and press them in, in the same order, so the shape matches exactly.
const dentBook = new Map(), DENTS = 300, UIDP = Math.random().toString(36).slice(2, 7) + '-'; let uidN = 0; // dents by vehicle id; the most one vehicle can have
const uidOf = V => V.uid ||= UIDP + (++uidN).toString(36);
const ownsDents = V => !V.puppet && !(net.guest && (V !== me.car || me.pas)); // is this game the one that decides this vehicle's damage?
const press = (V, D) => { // push one dent into the bodywork: where (cm), which way, how deep
  const S = SPEC[V.k], a = V.body.geometry.attributes.position.array, o = V.shape, amt = D[6] / 1000, R = 1.1 + amt * 1.6, x = D[0] / 100, y = D[1] / 100, z = D[2] / 100, m = [D[3] / 100, D[4] / 100 - .12, D[5] / 100];
  for (let i = 0; i < a.length; i += 3) { const d = Math.hypot(a[i] - x, (a[i + 1] - y) * .7, a[i + 2] - z); if (d > R) continue; const k = amt * (1 - d / R) * (1 + .5 * Math.sin(o[i] * 9 + o[i + 1] * 13 + o[i + 2] * 7)) * 1.5; for (let e = 0; e < 3; e++) a[i + e] = o[i + e] + clamp(a[i + e] + m[e] * k - o[i + e], -.5, .5); }
  if (amt > .1 && Math.abs(x) > V.len * .33) { const i = x > 0 ? 0 : 1; V.broken[i] = true; V.lights[i].visible = false; if (!i) V.glow.visible = false; }
};
const lastFix = l => { for (let i = l.length - 1; i >= 0; i--) if (l[i][6] < 0) return i; return -1; }; // a repair is an entry in the list too (depth -1), so it reaches everyone in the right order
const unbend = V => { // the bodywork as it left the factory
  if (V.shape) { const G = V.body.geometry.attributes; G.position.array.set(V.shape); G.normal.array.set(V.norm); G.position.needsUpdate = G.normal.needsUpdate = true; }
  V.broken.forEach((b, i) => { if (b && (V.mate || V === me.car)) { V.lights[i].visible = true; if (!i) V.glow.visible = U.night.value > .01; } V.broken[i] = false; });
};
const dentUp = (V, far) => { // press in whatever is on the list and not yet on the car
  const l = dentBook.get(uidOf(V)), was = V.done; if (!l || was === l.length) { V.done ??= 0; return; }
  const mend = lastFix(l), from = Math.max(was || 0, mend + 1); if (mend >= (was || 0)) unbend(V); if (from === l.length) { V.done = l.length; return; }
  if (!V.shape) { V.body.geometry = V.body.geometry.clone(); V.shape = V.body.geometry.attributes.position.array.slice(); V.norm = V.body.geometry.attributes.normal.array.slice(); }
  let big = null; for (let i = from; i < l.length; i++) { press(V, l[i]); if (!big || l[i][6] > big[6]) big = l[i]; } V.done = l.length;
  const G = V.body.geometry, a = G.attributes.position.array, o = V.shape, N = G.attributes.normal; G.attributes.position.needsUpdate = true; G.computeVertexNormals();
  for (let i = 0; i < a.length; i += 9) { let same = true; for (let e = 0; e < 9; e++) if (a[i + e] !== o[i + e]) { same = false; break; } if (same) for (let e = 0; e < 9; e++) N.array[i + e] = V.norm[i + e]; } N.needsUpdate = true;
  if (far && was !== undefined && T0 - (V.hitAt ?? -9) > .5) bang(V, big[6] / 28 + 2, outOf(V, big)); // someone else's crash, as it happens: sparks and noise here too
};
const dentAt = (V, pt, n, amt) => { const S = SPEC[V.k], q = V.q.clone().invert(), c = pt.clone().sub(V.p).applyQuaternion(q), d = n.clone().applyQuaternion(q); return [clamp(c.x, -V.len / 2, V.len / 2) * 100, (c.y + S.cg) * 100, clamp(c.z, -S.w / 2, S.w / 2) * 100, d.x * 100, d.y * 100, d.z * 100, amt * 1000].map(Math.round); };
const outOf = (V, D) => new V3(D[0] / 100, D[1] / 100 - SPEC[V.k].cg, D[2] / 100).applyQuaternion(V.q).add(V.p); // back from the car's own measurements to a place in the world
const crumple = (V, pt, n, amt) => { const id = uidOf(V); let l = dentBook.get(id); if (!l) dentBook.set(id, l = []); if (l.length - lastFix(l) <= DENTS) l.push(dentAt(V, pt, n, amt)); dentUp(V); };
// the Repair button: whoever is driving can have the car good as new
const hurtCar = V => { const l = dentBook.get(V.uid); return V.hp < 100 || !!l && lastFix(l) < l.length - 1; };
const repair = () => {
  const V = me.car; if (!V || me.pas || me.act || ed.on || !me.on) return; if (!hurtCar(V)) return say('Nothing to repair');
  const l = dentBook.get(uidOf(V)); if (l && lastFix(l) < l.length - 1) { l.push([0, 0, 0, 0, 0, 0, -1]); dentUp(V); } V.hp = 100; V.dead = V.wreck = false; V.stun = 0; thud(.15); say('Good as new'); repairUI();
};
const repairUI = () => { const b = $('repair'), V = me.car, on = !!V && !me.pas && !me.act; b.hidden = !on; if (!on) return; const s = 'Repair' + (isTouch && !pad.on ? '' : '  ' + (pad.on ? padName(4) : 'R')), ok = !hurtCar(V); if (b.textContent !== s) b.textContent = s; if (b.disabled !== ok) b.disabled = ok; };
// sending: only what the other side hasn't had. had: vehicle id -> how many dents they've got
const giveDents = (Vs, had) => { const out = []; for (const V of Vs) { const l = V && dentBook.get(V.uid), n = l ? had.get(V.uid) || 0 : 0; if (l && l.length > n) { out.push([V.uid, n, ...l.slice(n).flat()]); had.set(V.uid, l.length); } } return out.length ? out : undefined; };
const takeDents = (list, had) => { for (const [id, from, ...a] of Array.isArray(list) ? list : []) { if (typeof id !== 'string' || id.length > 24 || !(from >= 0) || a.length % 7 || !a.every(Number.isFinite)) continue; let l = dentBook.get(id); if (!l) dentBook.set(id, l = []); for (let i = Math.max(0, l.length - from) * 7; i < a.length && l.length < DENTS * 20; i += 7) l.push(a.slice(i, i + 7)); had.set(id, l.length); } };
// hitting something another game is in charge of: tell that game, so it takes the knock there too
const ramming = (V, B) => { if (!net.role || !B) return null; const mine = me.car && !me.pas ? me.car : null; if (V.puppet) B.byAt = T0; else if (B.puppet) V.byAt = T0; const O = mine === V ? B : mine === B ? V : null; return O && (net.guest || O.puppet) ? { O, v: O.v.clone(), w: O.w.clone() } : null; };
const rammed = (r, dv, pt, n) => {
  const { O } = r; if (dv < 2.2) return; const e = { ram: [uidOf(O), ...O.v.clone().sub(r.v).toArray().map(q2), ...O.w.clone().sub(r.w).toArray().map(q2), q2(dv), ...dentAt(O, pt, n, 0)] };
  if (net.guest) netTell(e); else { const p = peersOn().find(p => p.m === O.mate); if (p) p.ev.push(e); }
};
const takeRam = (a, m) => { // someone else's game says they hit this
  if (!Array.isArray(a) || a.length !== 15 || !a.slice(1).every(Number.isFinite)) return; const id = a[0];
  if (net.host) { const o = mates.find(q => q !== m && q.puppet && q.car && !q.pas && q.car.uid === id), p = o && peersOn().find(q => q.m === o); if (p) { p.ev.push({ ram: a }); return; } }
  const V = me.car && !me.pas && me.car.uid === id ? me.car : net.host ? [...loose, ...left].find(q => q.uid === id) : null; if (!V || T0 - (V.byAt ?? -9) < .4) return; // (already felt it here)
  if (V.b) wake(V.b); if (V !== me.car && m) { V.from = m.id; V.fromAt = T0; } const D = a.slice(8), k = i => clamp(a[i], -30, 30); V.v.x += k(1); V.v.y += k(2); V.v.z += k(3); V.w.x += k(4) / 3; V.w.y += k(5) / 3; V.w.z += k(6) / 3;
  struck(V, clamp(a[7], 0, 40), outOf(V, D), new V3(D[3], D[4], D[5]).normalize().applyQuaternion(V.q));
};
// a parked car knocked out of its space: gone from the space in every game
let wokeBy = null;
net.woke = o => { const i = parked.indexOf(o); if (net.guest) netTell({ woke: i }); else if (net.host) tellAll({ gone: i }, wokeBy); };
const takeWoke = (i, p) => { const o = parked[i]; if (!o || o.gone || !o.b) return; wokeBy = p; const V = wake(o.b); wokeBy = null; V.from = p.m.id; V.fromAt = T0; };
const smoky = (V, dt) => { if (V.hp < 45 && Math.random() < dt * (V.hp > 0 ? 7 : 12)) { const S = SPEC[V.k], p = new V3(V.len * (V.k === 2 ? -.42 : .36), S.h * .6 - S.cg, 0).applyQuaternion(V.q).add(V.p); puff(p.x, p.y, p.z, V.hp > 20 ? '#d8d6d0' : '#4a4a4c', .24, 1.5, 1.7); } };
// on a guest: vehicles you got out of or knocked about are run here too, and drift to where the host has them
const twinOf = id => left.find(V => V.uid === id) || loose.find(V => V.uid === id), reqt = new T.Quaternion();
const twins = dt => { const now = clock(); for (const V of [...left, ...loose]) {
  if (!V.twin) continue; if (now - (V._vbAt || 0) > 1.5) { V.twin = false; if (Math.hypot(V.x - me.x, V.z - me.z) < NETW.far * .8) { if (V.b) { unsolid(V.b); left.splice(left.indexOf(V), 1); } else loose.splice(loose.indexOf(V), 1); scrap(V); } continue; } // the host has moved it on
  dentUp(V, true); const a = sample(V, null, '_vb'); if (!a) continue; const p = new V3(a[1], a[2], a[3]), d = p.distanceTo(V.p); reqt.set(a[4], a[5], a[6], a[7]).normalize(); const turn = V.q.angleTo(reqt); if (d < .01 && turn < .01) continue;
  const k = d > 6 || (d < .04 && turn < .04) ? 1 : 1 - Math.exp(-dt * 6); V.p.lerp(p, k); V.q.slerp(reqt, k); axes(V); settle(V);
  if (V.b) { const S = SPEC[V.k], tipped = V.U.y < .5; unsolid(V.b); V.b = solid(V.p.x, V.p.z, V.len, tipped ? Math.max(S.w, S.h) : S.w, tipped ? V.p.y + S.w / 2 : V.y + S.h, V.y - 1.5, V.ry); V.b.owner = V; }
} };
