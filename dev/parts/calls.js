// ---------- calling the police: some of those who see you do something serious run and phone it in, unless you stop them ----------
const BILL = {
  share: { assault: .3, steal: .5, runover: .8 }, // of those who see it, how many go and call; the rest do what they always did
  near: 60, dial: 4,        // metres off they'll run for a phone box they can see, seconds on the phone before it's gone through
  lost: 32, hide: 1.6, least: 3, // with no box in sight: how far from you, or how many seconds out of your sight, before they've got the call in; and never sooner than this
  pace: [5.1, 5.9], nag: 3.6, again: 20, // how fast they run (you do 7), seconds between saying so, seconds before somebody you keep hitting makes their mind up again
  log: []                   // every call that got through: who about, what for, where and when. The police will work from this
};
let kiosks = [], kiosksAt = -99; const kioskAt = o => o.t || o;
const phoneBy = (p, who, not) => { // the nearest box they can see, unless you're standing in the way
  if (T0 - kiosksAt > 10 || T0 < kiosksAt) { kiosks = objs.filter(o => o.name === 'Phone box'); kiosksAt = T0; } const l = [];
  for (const o of kiosks) { const q = kioskAt(o), dx = q.x - p.x, dz = q.z - p.z, d = Math.hypot(dx, dz); if (q.del || o.del || d > BILL.near || not.includes(o)) continue; const u = clamp(((who.x - p.x) * dx + (who.z - p.z) * dz) / (d * d || 1), 0, 1); if (d > 3 && Math.hypot(p.x + dx * u - who.x, p.z + dz * u - who.z) < 4) continue; l.push([d, o]); }
  for (const [, o] of l.sort((a, b) => a[0] - b[0])) if (sightline(p.x, p.z, kioskAt(o).x, kioskAt(o).z, 1.5)) return o; return null;
};
const toBox = p => { // pick a box, and which side of it to stand
  const c = p.call, o = phoneBy(p, c.who, c.not); if (!o) return false; const q = kioskAt(o); let best = 1e9, s = null;
  for (let k = 0; k < 4; k++) { const a = (q.ry || 0) + k * PI / 2, x = q.x + Math.sin(a) * .98, z = q.z + Math.cos(a) * .98, d = Math.hypot(x - p.x, z - p.z) + (roadY(x, z) < -.05 ? 50 : 0) + (stepFree(p, x, z) ? 0 : 200) + (peds.some(r => r !== p && r.call?.box === o && Math.hypot(r.call.sx - x, r.call.sz - z) < .5) ? 20 : 0); if (d < best) { best = d; s = [x, z]; } }
  if (best >= 200) { c.not.push(o); return false; } Object.assign(c, { box: o, bx: q.x, bz: q.z, sx: s[0], sz: s[1], dial: 0, best: 1e9, bestAt: T0, here: false }); p.away = null; p.flee = 0; p.mood = { k: 'call' }; return true;
};
const legIt = p => { const o = p.call.who; p.mood = { k: 'bolt', x: o.x, z: o.z, from: o, far: BILL.lost + 1, until: T0 + 14, v: p.call.v }; runFrom(p, o); };
const dob = (p, who, k) => { p.call = { who, k, at: T0, v: span(BILL.pace), hid: 0, not: [], look: T0 + 1.2, say: T0 + BILL.nag }; p.fear = p.fright = p.mull = p.aid = null; p.flee = 0; p.wait = false; speak(p, 'call', .1); if (!toBox(p)) legIt(p); };
const told = (p, w, you) => { // do they go for the phone over this one?
  if (p.call || !BILL.share[w.k] || w.k === 'runover' && !w.mine || w.k === 'assault' && !w.victim || Math.random() >= BILL.share[w.k]) return false; dob(p, you, w.k); return true;
};
const rungIn = p => { // the call has gone through
  const c = p.call, o = c.who; o.wanted = { calls: (o.wanted?.calls || 0) + 1, k: c.k, x: o.x, z: o.z, at: T0 }; if (BILL.log.push({ who: o, k: c.k, x: o.x, z: o.z, at: T0, box: !!c.box }) > 50) BILL.log.shift();
  for (const q of peds) if (q.call?.who === o) { q.call = null; if (q.mood?.k === 'call') { q.mood = null; if (q === p || !q.cross) rejoin(q, o.x, o.z); } runFrom(q, o); } // the police know now, so nobody else needs to
  const s = 'Someone\'s called the police on you!'; o === me ? say(s) : tellMate(o, { say: s });
};
const phoning = (p, dt) => { // each frame, for anyone on their way to call
  const c = p.call; if (!c) return; const o = c.who; if (p.foe || p.rag || o !== me && !mates.includes(o)) { p.call = null; if (p.mood?.k === 'call') p.mood = null; return; }
  if (T0 > c.say) { c.say = T0 + BILL.nag; speak(p, c.dial > 0 ? 'dial' : 'call'); } if (c.box) { if (p.mood?.k !== 'call') p.mood = { k: 'call' }; return; }
  if (T0 > c.look) { c.look = T0 + 1.2; if (toBox(p)) return; } const d = Math.hypot(o.x - p.x, o.z - p.z); if (T0 > (c.peek || 0)) { c.peek = T0 + .2; c.hid = d > 8 && !sightline(p.x, p.z, o.x, o.z, 1) ? c.hid + .2 : 0; }
  if (T0 - c.at > BILL.least && (d > BILL.lost || c.hid > BILL.hide)) return rungIn(p); if (!p.mood && !(p.flee > 0)) legIt(p);
};
const ringing = (p, m, dt) => { // running to the box, then on the phone
  const c = p.call; if (!c?.box) { p.mood = null; rejoin(p); return null; } const d = Math.hypot(c.sx - p.x, c.sz - p.z), other = peds.some(q => q !== p && q.call?.box === c.box && q.call.dial > 0);
  if (d < c.best - .3) { c.best = d; c.bestAt = T0; } const lost = T0 - c.bestAt > 2; if (lost && d < 2) c.here = true; // not getting any nearer: close enough will do, or else give that box up
  if (!c.here && d > .4 && !(c.dial > 0 && d < .8) && !(other && d < 2.4)) { if (m.stuck > 1.2 || lost) { c.not.push(c.box); c.box = null; c.dial = 0; if (!toBox(p)) { rejoin(p); legIt(p); } return NOWHERE; } p.pace = d > 1.5 ? c.v : 2.2; return headFor(p, c.sx, c.sz, dt); }
  face(p, c.bx, c.bz, dt, 9); if (other) return NOWHERE; if (!c.dial) { speak(p, 'dial'); c.say = T0 + BILL.nag; } c.dial += dt; bodyOf(p).seen = T0; p.br.pose = 'phone'; if (c.dial > BILL.dial) rungIn(p); return NOWHERE;
};
