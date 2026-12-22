// ---------- fighting together: punches between players, and between guests and the people of the host's city ----------
// Whoever is being punched decides whether it caught them, in their own game, so a dodge you made in time on your screen always counts.
// Your own punches land where you saw them land; the host then decides what they do to the person. These messages go at once, not with the next update.
const SPAR = { wait: .45, slip: .04 }; // seconds a guessed flinch stands before the host's word replaces it, how far into a dodge you can no longer be hit by a player
const POSES = [null, 'tend', 'gasp', 'shake'], moveOf = k => Object.hasOwn(MOVES, k) ? MOVES[k] : null;
const netNow = e => { if (net.guest && net.ws?.readyState === 1) net.ws.send(JSON.stringify({ ev: [e] })); };
const tellMate = (m, e) => { const p = peersOn().find(p => p.m === m); if (p) sendTo(p, { now: [e] }); };
const forget = m => { m.gone = true; if (lk.p === m) lockTo(null); if (fi.foe === m) fi.foe = null; for (const p of peds) { if (p.vs === m) { p.vs = null; if (p.foe) { p.foe = false; if (p.br) p.br.m = null; } } if (p.mood && (p.mood.who === m || p.mood.from === m)) { p.mood = null; rejoin(p); } if (p.mull?.who === m) p.mull = null; if (p.mems) delete p.mems[m.id]; } }; // a player has gone: nobody is left swinging at the air
// ---------- player against player ----------
const strikeMate = (o, m) => { // one of your punches reaches another player
  const dir = Math.atan2(o.x - me.x, o.z - me.z); o.sparAt = T0; if (net.guest) return netNow({ pv: [o.id, fi.name, q3(dir)] });
  if (o.puppet) tellMate(o, { pv: ['host', fi.name, q3(dir)] }); else struckThem(o, punchMate(o, me, m, dir), m);
};
const struckThem = (o, r, m) => { if (!r || !o) return; o.sparAt = T0; connects(m); if (r === 2) say('You knocked ' + o.name + ' down'); if (!net.guest) witness('assault', o.x, o.z, { who: me }); };
const takePunch = (from, m, dir) => { // another player's punch arrives: 0 it missed, 1 it landed, 2 it knocked you down
  if (!from || !me.on || me.car || me.rag || me.act || me.fly || ed.on || fi.slip && fi.slip.t > SPAR.slip || Math.hypot(from.x - me.x, from.z - me.z) > m.reach + 1.1) return 0;
  from.sparAt = T0; return punchMe(from, m, dir);
};
const struckPlayer = (o, p, m) => o === me ? punchMe(p, m) : punchMate(o, p, m);
// stand-ins can be hurt too
const punchMate = (o, p, m, way = Math.atan2(o.x - p.x, o.z - p.z)) => {
  if (o.car || o.rag) return 0; const dir = way + (m.side || 0), dx = Math.sin(dir), dz = Math.cos(dir); o.hp = (o.hp ?? BRAWL.you) - m.hp; o.hitAt = T0; thud(.04, heardAt(o.x, o.z));
  if (o.hp > 0) { o.hurt = { t: 0, len: .5 + m.hp * .08, dx, dz, v: m.v * .8, k: .5 + m.hp * .2 }; return 1; } o.hp = BRAWL.you; mateFall(o, { v: [dx * 2.6, 1, dz * 2.6], legs: .75, topple: [dx * 1.6, dz * 1.6] }); satisfied(o); return 2;
};
const mateFall = (m, o) => { const pts = m.av.root.visible && !m.limp ? heroJoints(m.av) : ragPose(RAG.rest, m.x, m.y, m.z, m.face), v = o.v; m.rag = ragMake(pts, pts.map((_, i) => { const k = RAG.legs.includes(i) ? o.legs ?? 1 : 1, u = RAG.top.includes(i) ? 1 : 0; return new V3(v[0] * k + (o.topple ? o.topple[0] * u : 0), v[1], v[2] * k + (o.topple ? o.topple[1] * u : 0)); })); Object.assign(m, { vx: 0, vz: 0, vy: 0, hurt: null }); };
const sore = (m, dt) => { // a stand-in on their feet: knocked about by cars and punches, and mending
  const k = struckBy(m); if (k) { const s = Math.hypot(...k); return mateFall(m, { v: [k[0], 1.3 + s * .06, k[1]], legs: 1.35 }); } if (T0 - (m.hitAt ?? -99) > 6) m.hp = BRAWL.you;
  const h = m.hurt; if (h) { h.t += dt; if (h.t < .26) { const v = h.v * Math.exp(-h.t * 7); m.vx = h.dx * v; m.vz = h.dz * v; } if (h.t >= h.len) m.hurt = null; }
};
const limp = (m, dt) => { // a stand-in on the ground, then getting up, the way you do
  const R = m.rag, P = R.p; R.t += dt; if (R.up === undefined) {
    const fast = ragStep(R, dt); R.still = fast < .45 ? R.still + dt : 0; if (P[0].y < -1.2) { m.rag = null; [m.x, m.z] = m.safe; m.y = 0; return; }
    if (R.still > .8 && R.t > .8 || R.t > 12) { ragFrame(P); const h = rZ.y < 0 ? rv1.subVectors(P[2], P[0]) : rv1.subVectors(P[0], P[2]), g = Math.max(floorAt(P[0].x, P[0].z, P[0].y + .3), 0); R.fy = Math.atan2(h.x, h.z); m.y = g; const [x, z] = bump(m, P[0].x, P[0].z); R.up = 0; R.from = P.map(p => p.clone()); R.at = [x, g, z]; }
  } else { R.up += dt; const u = R.up / 1.4, [x, g, z] = R.at, A = ragPose(RAG.crouch, x, g, z, R.fy), B = ragPose(RAG.rest, x, g, z, R.fy), a = ease(u / .5), b = ease((u - .5) / .5); P.forEach((p, i) => p.copy(R.from[i]).lerp(A[i], a).lerp(B[i], b)); if (u >= 1) { m.rag = null; Object.assign(m, { x, z, y: g, face: R.fy, ground: true }); return; } }
  m.x = P[0].x; m.z = P[0].z;
};
// ---------- how a player's fighting looks to everyone else ----------
const fightState = s => { // added to what you send about yourself
  if (me.fly) s.fl = 1; if (me.act) s.ac = 1; if (!me.on) s.off = 1; if ((me.hp ?? BRAWL.you) < BRAWL.you) s.hp = q2(me.hp);
  if (fi.m) s.a = [COMBO.indexOf(fi.name), q2(fi.t), fi.n]; if (fi.st > .02) s.st = q2(fi.st); if (lk.box > .02) s.b = q2(lk.box); if (fi.slip) s.sl = slipping().map(q2);
  const h = me.hurt; if (h) s.h = [me.hurtN || 0, q2(h.t), q2(h.len), q2(h.dx), q2(h.dz), q2(h.k)];
};
const NOSLIP = [0, 0, 0];
const mateFight = (m, s, dt) => { // and drawn from what they sent
  m.hp = s.hp ?? BRAWL.you; m.act = !!s.ac; m.fly = !!s.fl; m.on = !s.off; const f = m.f, e = k => 1 - Math.exp(-dt * k), a = s.a;
  if (a && a[2] !== f.n) { f.n = a[2]; f.m = MOVES[COMBO[a[0]]] || null; f.t = a[1] - NETW.delay; burst(3 / (1 + Math.hypot(m.x - cam.position.x, m.z - cam.position.z) * .15), 'bandpass', 500, 1700, .16, 1.6, heardAt(m.x, m.z)); }
  if (f.m && (f.t += dt) >= f.m.end) f.m = null; f.st = lerp(f.st, s.R || s.c ? 0 : s.st || 0, e(16)); if (f.st < .002) f.st = 0; m.box = lerp(m.box, s.b || 0, e(12)); if (m.box < .002) m.box = 0; m.gait.box = m.box;
  m.slip = m.slip.map((v, i) => lerp(v, (s.sl || NOSLIP)[i], e(18))); const h = s.h;
  if (h && h[0] !== m.hn) { m.hn = h[0]; m.hurt = { t: h[1], len: h[2], dx: h[3], dz: h[4], k: h[5], v: 0 }; thudFar(.05, Math.hypot(m.x - cam.position.x, m.z - cam.position.z), heardAt(m.x, m.z)); } else if (m.hurt && (m.hurt.t += dt) >= m.hurt.len) m.hurt = null;
};
// ---------- the city's people, fighting ----------
const fightRow = (p, i, m) => { // what a guest needs to know to see somebody fight
  const b = p.br, foe = p.foe ? rival(p) === m ? 1 : 2 : 0; if (!b || !(foe || b.m || b.pose || b.st > .02)) return null;
  return [i, foe, b.m ? b.mv ?? 0 : -1, q2(b.t || 0), q2(b.from || 0), b.n || 0, (blocking(p) ? 1 : 0) | (p.flee > 0 ? 2 : 0), q2(b.st || 0), q2(b.off || 0), q2(b.wall || 0), T0 - (b.jolt ?? -99) < .3 ? q2(T0 - b.jolt) : -1, Math.max(0, POSES.indexOf(b.pose || null))];
};
const flinch = (p, m, dir) => { // show your punch landing straight away; the host's version follows a moment later
  p.hitAt = T0; if (thrown(p)) return; const a = dir + (m.side || 0); p._pre = T0 + SPAR.wait; p.hurt = { t: 0, len: .55 + m.hp * .1, dx: Math.sin(a), dz: Math.cos(a), v: 0, k: .6 + m.hp * .25 };
};
const guestFight = (p, i, dt) => { // on a guest: play out their punches, and judge the ones thrown at you
  const r = p._f, h = p._h, b = r || p.br ? bodyOf(p) : null, e = k => 1 - Math.exp(-dt * k);
  if (h && h[1] !== p._hn) { p._hn = h[1]; if (!(T0 < p._pre)) p.hurt = { t: h[2], len: h[3], dx: h[4], dz: h[5], k: h[6], v: 0 }; } if (p.hurt && (p.hurt.t += dt) >= p.hurt.len) p.hurt = null;
  p.foe = !!r && r[1] === 1; p.foeO = !!r && r[1] === 2; if (!b) return 0; p.flee = r && r[6] & 2 ? 1 : 0;
  if (r && r[2] >= 0 && r[5] !== b.n) { b.n = r[5]; b.m = MOVES[COMBO[r[2]]] || null; b.from = r[4]; b.t = Math.max(r[4], r[3] - NETW.delay * BRAWL.pace); b.dir = null; b.mine = r[1] === 1; b.landed = !!b.m && r[3] > b.m.hit + .15; if (b.from < 0) burst(3 / (1 + Math.hypot(p.x - cam.position.x, p.z - cam.position.z) * .15), 'bandpass', 460, 1500, .17, 1.5, heardAt(p.x, p.z)); }
  const m = b.m; if (m) {
    if ((!r || r[2] < 0) && !b.landed && b.t < m.hit - .1) { b.m = b.dir = null; } // the host says it was stopped
    else {
      b.t += dt * BRAWL.pace; const dx = me.x - p.x, dz = me.z - p.z;
      if (b.mine && b.dir == null && b.t >= m.hit - BRAWL.commit * BRAWL.pace) { const left = Math.max(.05, (m.hit - b.t) / BRAWL.pace), k = Math.min(BRAWL.lead * left, BRAWL.ahead / Math.max(Math.hypot(me.vx, me.vz), .01)); b.aim = b.dir = Math.atan2(dx + me.vx * k, dz + me.vz * k); } // committed: it goes there now, wherever you are
      if (!b.landed && b.t >= m.hit) {
        b.landed = true; if (b.mine) { const s = Math.sin(b.dir), c = Math.cos(b.dir), on = dx * s + dz * c; netNow({ pr: [i, b.n, on > 0 && on < m.reach && Math.abs(dx * c - dz * s) < m.wide && me.on && !me.rag && !me.car && !me.act && !me.fly && Math.abs(me.y - (p.y || 0)) < 1 && !wallAt(p.x + dx / 2, p.z + dz / 2) ? punchMe(p, m) : 0] }); }
        else if (!p.foeO) { thud(.03, heardAt(p.x, p.z)); if (me.car && Math.hypot(dx, dz) < 4) me.shake = Math.max(me.shake || 0, .035); } // hammering on a car
      }
      if (b.t >= m.end) b.m = b.dir = null;
    }
  }
  b.turn = lerp(b.turn || 0, b.dir != null ? 1 : 0, e(16)); if (b.turn > .01 && b.aim !== undefined) p.ry = turn(p.ry, b.aim, b.turn);
  b.cover = r && r[6] & 1 ? T0 + .3 : -99; b.sly = false; b.st = lerp(b.st || 0, r ? r[7] : 0, e(16)); b.off = lerp(b.off || 0, r ? r[8] : 0, e(14)); b.wall = lerp(b.wall || 0, r ? r[9] : 0, e(20)); if (b.wall < .002) b.wall = 0; b.pose = r ? POSES[r[11]] : null; if (r && r[10] >= 0 && T0 - (b.jolt ?? -99) > .3) b.jolt = T0 - r[10]; return b.st;
};
// ---------- the messages ----------
const fromGuest = (m, e) => { // the host hears what a guest did
  if (e.sw) heat(m);
  if (e.pb !== undefined) { const p = peds[e.pb]; if (p && blocking(p)) { p.br.jolt = p.br.seen = p.hitAt = T0; p.br.cover = T0 + BRAWL.cool; } }
  if (e.pw) { const [i, k, dir] = e.pw, p = peds[i], M = moveOf(k); if (p && M && !p.rag && !m.rag && !m.car && Number.isFinite(dir) && Math.hypot(p.x - m.x, p.z - m.z) < 5) { if (blocking(p)) { p.br.jolt = p.br.seen = T0; p.br.cover = T0 + BRAWL.cool; } else wallop(p, M, dir, m); } }
  if (e.pr) { const [i, n, r] = e.pr, p = peds[i], b = p?.br; if (b?.ask && b.n === n && rival(p) === m) { b.ask = 0; if (r) b.stop = .05; else { b.todo = 0; b.open = BRAWL.open; } } if (r === 2) satisfied(m); }
  if (e.pv) { // one player punches another
    const [id, k, dir] = e.pv, M = moveOf(k), o = id === 'host' ? me : mates.find(q => q.id === id); if (!M || !o || o === m || m.car || m.rag || !Number.isFinite(dir)) return;
    if (o.puppet) return tellMate(o, { pv: [m.id, k, dir] }); const r = o === me ? takePunch(m, M, dir) : punchMate(o, m, M, dir); tellMate(m, { pvr: [id, r, k] }); if (r) witness('assault', o.x, o.z, { who: m });
  }
  if (e.pvr) { const [id, r, k] = e.pvr, M = moveOf(k); if (!M) return; if (id === 'host') return struckThem(m, r, M); const o = mates.find(q => q.id === id); if (o) { tellMate(o, { pvr: [m.id, r, k] }); if (r) witness('assault', m.x, m.z, { who: o }); } }
  if (e.prang && Math.hypot(e.prang[0] - m.x, e.prang[1] - m.z) < 30) witness('crash', e.prang[0], e.prang[1]);
};
const fromHost = e => { // a guest hears about punches between players
  const o = id => mates.find(m => m.id === id);
  if (e.pv) { const M = moveOf(e.pv[1]); if (M) netNow({ pvr: [e.pv[0], takePunch(o(e.pv[0]), M, e.pv[2]), e.pv[1]] }); }
  if (e.pvr) { const M = moveOf(e.pvr[2]); if (M) struckThem(o(e.pvr[0]), e.pvr[1], M); }
};
