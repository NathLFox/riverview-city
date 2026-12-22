// ---------- minds: people notice what happens around them, take a moment, then decide for themselves what to do about it ----------
// Something happens (witness) -> whoever could see or hear it takes it in (sees) -> a moment later they make up their own mind (decide) -> and act on it (mind)
const MIND = {
  assault: { far: 24, loud: 5 }, down: { far: 30, loud: 8 }, runover: { far: 38, loud: 12 }, crash: { far: 60, loud: 32 }, // how far off it can be seen, and heard without looking
  react: [.25, 1],                  // seconds to take it in
  nerve: .84, helpers: 2, chasers: 3, // nerve runs 0 to 1: above this they'll step in; and how many will at once
  quit: .3, limit: [3, 5],          // share who'd run from a fight they're losing, and how many more punches they've got left in them by then
  chase: [11, 17], pace: [5.6, 6.6], lost: 75, // seconds they keep after a car, how fast they run, how far ahead it has to get
  brutal: 9, safe: 11, stare: [4, 9], gasp: .35, // metres a second lost in a crash worth staring at, how far off they like to be, seconds they stare, share with their hands to their head
  // wave two
  remember: 300, know: 15, again: 25, square: .8, shy: .45, // seconds they remember you, metres they'll know you from, seconds before they react to you again, nerve to square up to you, and below which they keep well clear
  kind: .3, tenders: 2, wait: 9, // share who go to help someone lying hurt, how many at once, how far they hang back while you're still about
  gawk: 45, slow: [2, 4.5], // metres ahead a driver will brake for a crash, seconds they sit and look
  driver: [.7, .4] // a driver whose car you wrecked or took: above the first they come for you, above the second they stay and rage at it, below it they leg it
};
const driverOf = V => !V ? null : V === me.car || V === wheel.V && T0 - wheel.at < 15 ? me : V.mate || V.from && T0 - (V.fromAt ?? -99) < 15 && mates.find(m => m.id === V.from) || null; // which player is, or just was, at the wheel
const anger = { id: 0 }, prangs = [], wheel = { V: null, at: -99 }; // the current fight, recent crashes, what you last drove
const span = ([a, b]) => lerp(a, b, Math.random()), nerveOf = p => p.nerve ??= Math.random(), bodyOf = p => p.br ||= { m: null, t: 0, st: 0, stop: 0, v: 0, todo: 0, stuck: 0, seen: -99, next: 0 };
const sightline = (x0, z0, x1, z1, short = 0) => { const d = Math.hypot(x1 - x0, z1 - z0); for (let s = .5; s < d - short; s += .5) { const x = lerp(x0, x1, s / d), z = lerp(z0, z1, s / d); if (near(x, z).some(b => (b.w > .5 || b.d > .5) && !b.owner && b.y0 < 1.5 && b.y1 > 1.7 && pushOut(b, x, z, 0))) return false; } return true; };
const sees = (p, k, x, z) => { const K = MIND[k], dx = x - p.x, dz = z - p.z, d = Math.hypot(dx, dz); return d < K.far && (d < K.loud || Math.abs(off(Math.atan2(dx, dz), p.ry)) < 1.75) && (d < 4 || sightline(p.x, p.z, x, z, 3)); };
const witness = (k, x, z, o = {}) => { // tell everyone who could have noticed
  if (k === 'assault') { const w = o.who ||= me, a = w.anger ||= { id: 0, at: -99 }; if (T0 - a.at > 10) a.id = ++anger.id; a.at = T0; o.id = a.id; }
  if (k === 'crash') for (const c of cars) { const dx = x - c.x, dz = z - c.z, u = dx * Math.cos(c.ry) - dz * Math.sin(c.ry); if (u > 4 && u < MIND.gawk && Math.abs(dx * Math.sin(c.ry) + dz * Math.cos(c.ry)) < 14) { c.gawk = T0 + span(MIND.slow) + u / 20; if (Math.random() < .3) honk(Math.hypot(me.x - c.x, me.z - c.z), heardAt(c.x, c.z)); } } // drivers brake and have a look
  for (const p of peds) {
    if (p === o.victim || p.rag || p.foe || p.y > 1 || Math.abs(p.x - x) > MIND[k].far || Math.abs(p.z - z) > MIND[k].far) continue;
    if (k === 'down' && (p.mull || p.mood || p.flee > 0 || !(p.kind ??= Math.random() < MIND.kind))) continue; // only the kind come over, and only if nothing else has them
    if (k === 'crash' && (p.mull || p.flee > 0 || p.mood) || p.mood?.k === 'chase' || p.mull && p.mull.k !== 'crash') continue; // more on their mind already
    if (k === 'assault' && p.dealt === o.id) { if (p.flee > 0 && Math.hypot(p.x - x, p.z - z) < 15) p.flee = Math.max(p.flee, 3); continue; } // they decided about this one the first time
    if (sees(p, k, x, z)) { p.mull = { k, x, z, at: T0 + span(MIND.react), ...o }; if (o.id) p.dealt = o.id; }
  }
};
const accident = (V, dv) => { // knocks add up over a moment: was that one brutal?
  V.jar = (T0 - (V.jarAt ?? -9) < .4 ? V.jar : 0) + dv; V.jarAt = T0; if (V.jar < MIND.brutal || prangs.some(q => T0 - q.at < 5 && Math.hypot(q.x - V.x, q.z - V.z) < 25)) return; if (prangs.push({ x: V.x, z: V.z, at: T0 }) > 8) prangs.shift(); if (net.guest) return netNow({ prang: [q2(V.x), q2(V.z)] }); witness('crash', V.x, V.z);
};
const flattened = (p, v) => { const V = v.by || v.car, who = driverOf(v.by), mine = !!who; witness('runover', p.x, p.z, { victim: p, V: mine || v.car ? V : null, mine, who }); }; // no driver to blame if a wreck did it
const decide = (p, w) => {
  const you = w.who || me, d = Math.hypot(w.x - p.x, w.z - p.z), n = nerveOf(p), sore = T0 - (p.hitAt ?? -99) < 60; if (p.foe || p.rag) return;
  if (w.k === 'assault' || w.mine) recall(p, 1, you); // they'll know you again
  const tend = () => w.victim && (p.kind ??= Math.random() < MIND.kind) && n > .3 && peds.filter(q => q.mood?.k === 'tend' && q.mood.who === w.victim).length < MIND.tenders && (p.mood = { k: 'tend', who: w.victim, until: T0 + 45, by: w.k === 'assault' || w.mine || w.by, from: you }); // someone kind goes to help, once it's safe
  if (w.k === 'assault') {
    const helping = peds.filter(q => q.aid && q.foe).length; // it's easier to be brave when somebody else already is
    if (!(n > MIND.nerve - helping * .05 && helping < MIND.helpers) && tend()) { p.flee = 0; p.wait = false; return; }
    if (n > MIND.nerve - helping * .05 && helping < MIND.helpers && !sore && you.on && !you.car && !you.rag) { p.foe = p.brave = true; p.vs = you === me ? null : you; p.aid = w.victim || true; p.downs = 0; p.flee = 0; p.fright = p.mood = null; p.wait = false; Object.assign(bodyOf(p), { m: null, dir: null, open: 0, todo: 0, stuck: 0, cover: -99, sly: false, next: T0 + .2 }); return; }
  } else if (w.k === 'runover') {
    if (n > MIND.nerve && w.V && !sore && peds.filter(q => q.mood?.k === 'chase').length < MIND.chasers) { p.flee = 0; p.wait = false; p.mood = { k: 'chase', V: w.V, mine: w.mine, who: you, until: T0 + span(MIND.chase), v: span(MIND.pace) }; return; }
    if (tend()) { p.flee = 0; p.wait = false; return; }
  } else if (w.k === 'down') { if (tend()) { p.wait = false; return; } p.mood = null; return; }
  else { // a crash: get clear if they're too near, then stop and stare
    const m = { k: 'stare', x: w.x, z: w.z, for: span(MIND.stare), gasp: Math.random() < MIND.gasp }; p.mood = d < MIND.safe ? { k: 'bolt', x: w.x, z: w.z, far: MIND.safe + 1.5, until: T0 + 3, v: 3.4, then: m } : m; return;
  }
  p.mood = null; scare(p, 4 + Math.random() * 4, 0, w.x, w.z);
};
const rejoin = (p, x, z) => { // find the nearest path to walk on; if there's something to get away from, set off the other way
  let best = 1e9, to = null; const try1 = (q, s, o) => { const d = (q[0] - p.x) ** 2 + (q[1] - p.z) ** 2; if (d < best) { best = d; to = { s, ...o }; } };
  for (const e of footways) { const b = e.bb ||= e.p.reduce((a, q) => [Math.min(a[0], q[0]), Math.min(a[1], q[1]), Math.max(a[2], q[0]), Math.max(a[3], q[1])], [1e9, 1e9, -1e9, -1e9]); if (p.x < b[0] - 30 || p.z < b[1] - 30 || p.x > b[2] + 30 || p.z > b[3] + 30) continue; for (const side of [0, 1]) { const lo = Math.min(e.walk[0][side], e.len / 2), hi = Math.max(e.len - e.walk[1][1 - side], e.len / 2); for (let s = lo; s <= hi; s += 2) try1(G.lane(e, 0, s, (side ? 1 : -1) * wOff(e)), s, { e, side }); } }
  for (const t of trails) for (let i = 0; i < t.length; i += 3) try1(t[i], i, { trail: t }); if (!to || best > 3600) return;
  Object.assign(p, { trail: to.trail || null, s: to.s, d: 0, cross: false, wait: false, zebra: false, jam: 0, chk: 0, ox: undefined }); if (!to.trail) Object.assign(p, { e: to.e, side: to.side, lat: to.side ? 1 : -1 }); else p.d = Math.random() * 2 | 0;
  if (x === undefined ? !to.trail && Math.random() < .5 : towards(p, x, z)) aboutTurn(p);
};
const towards = (p, x, z) => { const a = pedAt(p), s = p.s; p.s += p.trail && p.d ? -4 : 4; const b = pedAt(p); p.s = s; return (b[0] - a[0]) * (x - a[0]) + (b[1] - a[1]) * (z - a[1]) > 0; }; // does their way lead there?
const losing = p => p.hp !== undefined && T0 - (p.hitAt ?? -99) < BRAWL.forget && p.hp <= (p.limit ??= Math.round(span(MIND.limit))) && p.hp / BRAWL.them < (rival(p).hp ?? BRAWL.you) / BRAWL.you - .1;
const yieldNow = p => { p.foe = false; p.aid = null; p.downs = 0; p.gaveUp = T0; p.fright = null; Object.assign(p.br, { m: null, dir: null, open: 0, todo: 0, cover: -99, sly: false, seen: -99 }); const o = rival(p); p.mood = { k: 'bolt', x: o.x, z: o.z, from: o, far: 22, until: T0 + 4, v: 6 }; };
const beaten = p => T0 - (p.gaveUp ?? -99) < 40;
const NOWHERE = [0, 0, 0, false], face = (p, x, z, dt, k = 7) => { p.ry = turn(p.ry, Math.atan2(x - p.x, z - p.z), 1 - Math.exp(-dt * k)); };
const strike1 = (p, V, dt) => { // hammering on the car
  const b = bodyOf(p); b.seen = T0; if (!b.m) { if (T0 < (b.next || 0)) return; const i = (b.combo = (b.combo || 0) + 1) % 2; Object.assign(b, { m: MOVES[COMBO[i]], mv: i, n: (b.n || 0) + 1, ask: 0, t: 0, from: 0, dir: null, landed: false }); }
  b.t += dt * .85; if (!b.landed && b.t >= b.m.hit) { b.landed = true; thud(.03, heardAt(V.x, V.z)); if (V === me.car) me.shake = Math.max(me.shake || 0, .035); } if (b.t >= b.m.end) { b.m = null; b.next = T0 + .15 + Math.random() * .4; }
};
const headFor = (p, x, z, dt) => { // run straight there, round whatever's in the way
  const dx = x - p.x, dz = z - p.z, d = Math.hypot(dx, dz) || 1e-4, q = steer(p, dx / d, dz / d), m = p.mood; m.stuck = q && p.va > .8 ? 0 : (m.stuck || 0) + dt; return q ? [q[0], q[1], d, true] : NOWHERE;
};
// ---------- wave two: remembering you, helping the fallen, drivers who get out ----------
const memOf = (p, o) => o === me ? p.mem : p.mems?.[o.id], recall = (p, w, o = me) => { const was = memOf(p, o), r = !was || was.w <= w || T0 - was.at > MIND.remember ? { w, at: T0 } : was; r.at = T0; if (o === me) p.mem = r; else (p.mems ||= {})[o.id] = r; }; // they remember each player separately. // w: 1 saw what you did, 2 you did it to them
const onFoot = (o = me) => o.on && !o.car && !o.fly && !o.act && !o.rag && !(o === me && ed.on) && o.y < 2;
const spot1 = p => { // do they recognise you, now, here?
  if (!p.mem && !p.mems || p.mood || p.mull || p.foe || p.rag || p.hurt || p.flee > 0) return; if (p.mem && T0 - p.mem.at > MIND.remember) p.mem = null; const known = (mates.length ? [me, ...mates] : [me]).filter(o => { const r = memOf(p, o); return r && T0 - r.at <= MIND.remember && onFoot(o); }); if (!known.length) return; if (T0 - (p.metAt ?? -99) < MIND.again || (p.look = (p.look || 0) + 1) % 20) return;
  const you = known.filter(o => { const dx = o.x - p.x, dz = o.z - p.z; return Math.hypot(dx, dz) <= MIND.know && Math.abs(off(Math.atan2(dx, dz), p.ry)) <= 1.6 && sightline(p.x, p.z, o.x, o.z); }).sort((a, b) => Math.hypot(a.x - p.x, a.z - p.z) - Math.hypot(b.x - p.x, b.z - p.z))[0]; if (!you) return; const r = memOf(p, you); p.metAt = T0; const n = nerveOf(p) + (r.w > 1 ? .15 : 0);
  p.wait = false; p.mood = n > MIND.square ? { k: 'square', who: you, until: T0 + 7 } : n < MIND.shy ? { k: 'bolt', from: you, far: 16, until: T0 + 5, v: 3.6 } : { k: 'stare', who: you, for: 3 + Math.random() * 2, near: 11 };
};
const driverOut = (p, V, o) => { // a driver whose car has been wrecked or taken, standing beside it
  const you = o.who || me; p.nerve = Math.random(); p.mem = p.mems = null; const n = p.nerve; if (o.mine) recall(p, 2, you); p.flee = 0;
  if (o.mine && n > MIND.driver[0]) p.mood = { k: 'chase', V: o.jack ? you.car || { ...V, v: 0 } : V, mine: true, who: you, until: T0 + span(MIND.chase) + 4, v: span(MIND.pace) };
  else if (n > MIND.driver[1]) p.mood = { k: 'stare', x: V.x, z: V.z, for: 4 + Math.random() * 3, shake: o.mine, gasp: !o.mine, back: true };
  else p.flee = 9;
};
const bend = (p, dt, k) => { p.low = lerp(p.low || 0, k, 1 - Math.exp(-dt * 5)); if (p.low < .01) p.low = 0; }; // crouching down beside someone
const mind = (p, dt) => { // what they're up to, if it isn't just walking along; called when they aren't fighting
  p.pace = 0; if (p.br) p.br.pose = null; if (p.low && p.mood?.k !== 'tend') bend(p, dt, 0); spot1(p); if (p.aid && !p.foe) { p.aid = null; if (!p.mood) rejoin(p, rival(p).x, rival(p).z); }
  const w = p.mull; if (w && T0 >= w.at && !p.hurt && !(w.k === 'crash' && p.cross && T0 - w.at < 6)) { p.mull = null; decide(p, w); } // nobody stops to stare in the middle of the road
  const c = p.fear; if (c && !(p.flee > 0)) p.fear = null; else if (c && !p.mood && !p.cross && T0 - c.at > .8) { c.at = T0; const x = c.x ?? rival(p).x, z = c.z ?? rival(p).z; if (Math.hypot(x - p.x, z - p.z) < 14 && towards(p, x, z)) { aboutTurn(p); c.at += 1; } } // still running the right way?
  const m = p.mood; if (!m || p.foe) return null; p.waited = 0; const you = m.who || me; // the player it's about
  if (m.k === 'bolt') { // straight away from it, then back to a path and keep going
    const a = m.from || m, dx = p.x - a.x, dz = p.z - a.z, d = Math.hypot(dx, dz) || 1; p.pace = m.v;
    if (d > m.far || T0 > m.until || m.stuck > .5) { p.mood = m.then || null; if (!m.then) { rejoin(p, a.x, a.z); p.flee = 5 + Math.random() * 4; p.fear = { x: m.from ? undefined : a.x, z: m.from ? undefined : a.z, at: T0 }; } return m.then ? NOWHERE : null; } return headFor(p, p.x + dx / d * 6, p.z + dz / d * 6, dt);
  }
  if (m.k === 'stare') {
    if (p.flee > 0) { p.mood = null; return null; } m.t = (m.t || 0) + dt; if (m.who) { m.x = m.who.x; m.z = m.who.z; } face(p, m.x, m.z, dt, 5); if (m.t > m.for || m.near && Math.hypot(m.x - p.x, m.z - p.z) > m.near) { p.mood = null; if (m.back) rejoin(p); return null; }
    if (m.shake || m.gasp && m.t < m.for * .7) { bodyOf(p).seen = T0; p.br.pose = m.shake ? 'shake' : 'gasp'; } return NOWHERE;
  }
  if (m.k === 'square') { // walk up to you, guard up, and stand there: your move
    const dx = you.x - p.x, dz = you.z - p.z, d = Math.hypot(dx, dz); bodyOf(p).seen = T0; face(p, you.x, you.z, dt, 9);
    if (!onFoot(you) || d > 14 || T0 > m.until) { p.mood = { k: 'stare', who: you, for: 2.4, shake: true, near: 25, back: true }; return NOWHERE; }
    m.close = d < 2.3 ? (m.close || 0) + dt : 0; if (m.close > 2.5) { p.mood = null; p.foe = p.brave = true; p.vs = you === me ? null : you; p.downs = 0; Object.assign(bodyOf(p), { m: null, dir: null, open: 0, todo: 0, stuck: 0, cover: -99, sly: false, next: T0 }); return NOWHERE; } // you stood your ground, so here it comes
    if (d > 1.8) { p.pace = d > 5 ? 2.2 : 1.4; return headFor(p, you.x, you.z, dt); } return NOWHERE;
  }
  if (m.k === 'tend') { // hang back while it's dangerous, then go and crouch beside them until they're up
    const v = m.who, by = m.from || me, at = v.rag ? v.rag.p[0] : v, dx = at.x - p.x, dz = at.z - p.z, d = Math.hypot(dx, dz), risky = m.by && onFoot(by) && Math.hypot(by.x - at.x, by.z - at.z) < MIND.wait || v.foe;
    if (T0 > m.until || !v.rag && (m.t || v.foe || T0 - m.until > -40 && !v.hurt && T0 - (v.hitAt ?? -99) > 4)) { p.mood = null; rejoin(p); return null; } // they're up, or it's over
    if (risky && d < 4) { p.mood = { k: 'bolt', from: by, far: MIND.wait + 3, until: T0 + 3, v: 4.5, then: m }; return null; }
    if (risky || !v.rag) { face(p, at.x, at.z, dt, 4); if (d < MIND.wait - 2 && !v.rag) return headFor(p, p.x - dx, p.z - dz, dt); return NOWHERE; } // keep back and watch
    if (d > 1.3) { p.pace = d > 6 ? 3.4 : 1.6; m.stuck = 0; const R = v.rag; if (R.t < 25 && d < 30) R.lie = Math.max(R.lie, R.still + 1.5); return headFor(p, at.x, at.z, dt); } // they stay down for the help that's coming
    m.t = (m.t || 0) + dt; face(p, at.x, at.z, dt, 6); bend(p, dt, 1); bodyOf(p).seen = T0; p.br.pose = 'tend'; v.rag.lie = Math.min(v.rag.lie, v.rag.still + Math.max(.2, 3.5 - m.t)); return NOWHERE; // a few moments with someone beside them, and they're back up
  }
  // after the car
  p.flee = 0; if (m.mine && you.car) m.V = you.car; const V = m.V, foot = m.mine && !you.car && !you.act && you.on, dMe = Math.hypot(you.x - p.x, you.z - p.z);
  if (foot && !you.rag && !you.fly && dMe < 13 && Math.abs(you.y - (p.y || 0)) < 2) { p.mood = null; p.foe = p.brave = true; p.vs = you === me ? null : you; p.aid = p; p.downs = 0; Object.assign(bodyOf(p), { m: null, dir: null, open: 0, todo: 0, stuck: 0, cover: -99, sly: false, next: T0 }); return NOWHERE; } // you got out: now it's personal
  const x = foot && dMe < 40 ? you.x : V.x, z = foot && dMe < 40 ? you.z : V.z, d = Math.hypot(x - p.x, z - p.z), sp = V.v?.lengthSq ? Math.hypot(V.v.x, V.v.z) : V.v || 0, by = !foot && !!pushOut(boxOf(V), p.x, p.z, 1);
  if (by && sp < 2.5) { m.bang = (m.bang || 0) + dt; m.stuck = 0; if (m.bang < 9) { m.until = Math.max(m.until, T0 + 2); face(p, x, z, dt, 10); strike1(p, V, dt); return NOWHERE; } }
  else if (p.br?.m) p.br.m = null;
  if (T0 > m.until || d > MIND.lost || m.stuck > 2 || m.bang >= 9 || V.y < -1.5) { p.mood = { k: 'stare', x, z, for: 2.6, shake: true, back: true }; return NOWHERE; } // gives up, and lets them know it
  p.pace = m.v; return headFor(p, x, z, dt);
};
