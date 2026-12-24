// ---------- playing together over your home network: one game hosts and runs the world, the others join it ----------
// The host's game runs everything: people, traffic, wrecks, the clock. A few times a second it tells each guest what is going on near them.
// Each game moves its own player (so walking and driving feel instant) and tells the others where it is. Needs the desktop app (self.rvNet).
const NETW = { port: 47896, rate: 15, send: 20, far: 230, delay: .12, lost: 6, ver: '%%BUILD%%', cols: [JK, '#2f6fd0', '#2e9a4a', '#e0a21a', '#8a3fc4', '#e06a1a', '#19a0a8', '#d0408a'] }; // port; snapshots and player updates a second; metres of world each guest is told about; seconds of smoothing; seconds of silence before giving up on someone
const netV = new Map(); // on a guest: the host's wrecks and left-behind vehicles, by id
const net = { role: null, guest: false, host: false, name: (() => { try { return localStorage.getItem('rv-name') || ''; } catch (_) { return ''; } })(), col: NETW.cols[0], ws: null, peers: new Map(), nid: 1, sendT: 0, out: [], hostName: '', status: '' };
const clock = () => performance.now() / 1000, q2 = v => Math.round(v * 100) / 100, q3 = v => Math.round(v * 1000) / 1000;
const colOf = V => V.col ||= '#' + V.body.material.color.getHexString();
const poseOf = V => [q2(V.p.x), q2(V.p.y), q2(V.p.z), q3(V.q.x), q3(V.q.y), q3(V.q.z), q3(V.q.w), q2(V.v.x), q2(V.v.y), q2(V.v.z)];
// smoothing: keep the last few reports, and show things a moment in the past, in between two of them
// (players' own reports carry the time they were made, so uneven delivery doesn't show as a jerky car)
const stamp = (m, t) => { if (!Number.isFinite(t)) return clock(); const lag = clock() - t; m.lag = m.lag === undefined || lag < m.lag || lag - m.lag > 1 ? lag : Math.min(lag, m.lag + .001); return t + m.lag; };
const netTrack = (o, a, key = '_nb', at = clock()) => { const b = o[key] ||= [], L = b[b.length - 1]; if (L && at <= L[0]) { o[key + 'At'] = clock(); return; } if (L && (Math.abs(a[0] - L[1]) > 25 || Math.abs(a[1] - L[2]) > 25)) b.length = 0; b.push([at, ...a]); while (b.length > 6) b.shift(); o[key + 'At'] = clock(); };
const sample = (o, ang, key = '_nb') => {
  const b = o[key]; if (!b || !b.length) return null; const t = clock() - NETW.delay; if (b.length === 1 || t <= b[0][0]) return b[b.length === 1 ? 0 : 0];
  let i = 1; while (i < b.length - 1 && b[i][0] < t) i++; const A = b[i - 1], B = b[i], k = Math.min(1.4, (t - A[0]) / Math.max(1e-3, B[0] - A[0]));
  return A.map((v, j) => j === 0 ? t : ang && ang.includes(j) ? v + Math.atan2(Math.sin(B[j] - v), Math.cos(B[j] - v)) * k : v + (B[j] - v) * k);
};
// ---------- what each player sends: where they are, and their vehicle if they're in one ----------
const stateOf = (o, isMe) => {
  const s = { t: q3(clock()), x: q2(o.x), y: q2(o.y || 0), z: q2(o.z), vx: q2(o.vx || 0), vz: q2(o.vz || 0), f: q3(isMe && !o.third && !o.car ? o.yaw + PI : o.face ?? 0), g: o.ground ? 1 : 0 };
  if (isMe) fightState(s); if (o.rag) s.R = o.rag.p.flatMap(v => [q2(v.x), q2(v.y), q2(v.z)]); if (o.pas) s[isMe && me.act ? 'q' : 'p'] = [idOf(o.pas.o), o.pas.i]; else if (o.car) s.c = { u: uidOf(o.car), k: o.car.k, col: colOf(o.car), p: poseOf(o.car), h: Math.round(o.car.hp), w: q2(o.car.st || 0), b: o.car.hand ? 1 : 0 }; return s;
};
const mateFrom = (m, s) => { m.s = s; const at = m.at = stamp(m, s.t); netTrack(m, [s.x, s.z, s.y, s.f, s.vx, s.vz], '_nb', at); if (s.c) netTrack(m, s.c.p, '_cb', at); if (s.R) netTrack(m, s.R, '_rb', at); };
const steerMate = (m, dt) => { // a remote player, drawn where they were a moment ago
  const s = m.s; if (!s) return; const a = sample(m, [4]); if (!a) return; mateFight(m, s, dt); if (m.pas && s.c) unseat(m);
  if (s.c && !m.car) { // they've got into something
    const V = makeRide(s.c.k, s.c.col, s.c.p[0], s.c.p[2], 0); V.col = s.c.col; V.uid = s.c.u; V.mate = m; V.puppet = true; if (V.dash) V.dash.visible = false; m.car = V; m._cb = null; netTrack(m, s.c.p, '_cb', m.at);
    { const L = netV.get(V.uid); if (L) { scrap(L); netV.delete(V.uid); } } for (const L of [...left, ...loose]) if (L.uid === V.uid) { if (L.b) { left.splice(left.indexOf(L), 1); unsolid(L.b); } else loose.splice(loose.indexOf(L), 1); scrap(L); } // back into the one they left: no twin
  }
  if (m.car && !m.pas && s.c?.u !== m.car.uid) { const V = m.car; m.car = null; m._cb = null; if (net.host) { V.from = m.id; V.fromAt = T0; V.puppet = false; V.mate = null; if (V.v.length() > 4) letGo(V); else park(V); } /* bailed out: it carries on without them */ else scrap(V); }
  if (seated(m, s)) return carried(m);
  if (m.car) { const V = m.car, c = sample(m, null, '_cb'); if (c) { V.p.set(c[1], c[2], c[3]); V.q.set(c[4], c[5], c[6], c[7]).normalize(); V.v.set(c[8], c[9], c[10]); V.w.set(0, 0, 0); axes(V); settle(V); V.hp = s.c?.h ?? 100; V.st = s.c?.w || 0; V.hand = !!s.c?.b; dentUp(V, true); smoky(V, dt); } m.x = V.x; m.z = V.z; m.y = Math.max(0, V.y); m.vx = V.v.x; m.vz = V.v.z; return; }
  if (s.R) { const r = sample(m, null, '_rb'), n = (r.length - 1) / 3; if (!m.rag) { m.rag = { p: Array.from({ length: n }, () => new V3()) }; thudFar(.3, Math.hypot(m.x - cam.position.x, m.z - cam.position.z), heardAt(m.x, m.z)); } for (let j = 0; j < n; j++) m.rag.p[j].set(r[1 + j * 3], r[2 + j * 3], r[3 + j * 3]); m.x = m.rag.p[0].x; m.z = m.rag.p[0].z; m.y = a[3]; m.vx = m.vz = 0; return; }
  if (m.rag) { m.rag = null; m._rb = null; }
  m.x = a[1]; m.z = a[2]; m.y = a[3]; m.face = a[4]; m.vx = a[5]; m.vz = a[6]; m.ground = !!s.g; gait(m.gait, m.ground ? Math.hypot(m.vx, m.vz) : 0, dt, .87);
};
// ---------- the host ----------
const peersOn = () => [...net.peers.values()].filter(p => p.m);
const sendTo = (p, o) => post(p.id, JSON.stringify(o)); // (far.js sorts out who came by join code)
const tellAll = (o, but) => { for (const p of peersOn()) if (p !== but) p.ev.push(o); };
const snapFor = p => { // everything near this guest
  const m = p.m, R = NETW.far, by = (x, z, r = R) => Math.abs(x - m.x) < r && Math.abs(z - m.z) < r, P = [], Gr = [], Cr = [], Vs = [], F = [], H = [], Dv = [];
  peds.forEach((q, i) => { if (!by(q.x, q.z)) return; if (q.rag) Gr.push([i, ...q.rag.p.flatMap(v => [q2(v.x), q2(v.y), q2(v.z)])]); else P.push([i, q2(q.x), q2(q.z), q2(q.y || 0), q3(q.ry), q.low ? q2(q.low) : 0]); if (q.rag) return; const f = fightRow(q, i, m); if (f) F.push(f); if (q.hurt) H.push([i, q.hurtN || 0, q2(q.hurt.t), q2(q.hurt.len), q2(q.hurt.dx), q2(q.hurt.dz), q2(q.hurt.k)]); });
  cars.forEach((c, i) => { if (by(c.x, c.z, R * 1.3)) Cr.push([i, q2(c.x), q2(c.z), q3(c.ry), q2(c.v)]); });
  for (const V of [...loose, ...left]) { if (!by(V.x, V.z)) continue; Vs.push([uidOf(V), V.k, colOf(V), ...poseOf(V), Math.round(V.hp)]); Dv.push(V); }
  if (me.car && !me.pas) Dv.push(me.car); for (const o of mates) if (o.car && !o.pas) Dv.push(o.car);
  const pl = [{ id: 'host', name: net.name || 'Host', col: net.col, s: stateOf(me, true) }]; for (const o of mates) if (o !== m) pl.push({ id: o.id, name: o.name, col: o.col, s: o.puppet ? o.s : stateOf(o) });
  return { t: q2(T0), h: q3(hour), hs: timeHeld || ed.on ? 1 : 0, tr: trains.map(t => q2(t.s)), P, G: Gr, F, H, C: Cr, V: Vs, D: giveDents(Dv, p.dn), pl, ev: p.ev.splice(0) };
};
const hostMsg = async (id, raw) => {
  const p = net.peers.get(id); if (!p) return; let o; try { o = JSON.parse(raw); } catch (_) { return; } p.last = clock();
  if (o.hello) {
    if (o.hello.ver !== NETW.ver) { sendTo(p, { no: 'That copy of the game is a different version from the host\'s. Both players need the same build.' }); setTimeout(() => kickOff(id), 300); return; }
    const used = new Set([net.col, ...mates.map(m => m.col)]), col = NETW.cols.find(c => !used.has(c)) || NETW.cols[id % NETW.cols.length], name = String(o.hello.name || '').slice(0, 20) || 'Player ' + (peersOn().length + 2);
    p.m = join({ id: 'p' + id, name, col, puppet: true, x: me.x + 2, z: me.z, y: me.y }); p.ev = []; p.dn = new Map(); if (o.s) mateFrom(p.m, o.s);
    const edits = self.rvEdits ? await self.rvEdits.all() : null;
    sendTo(p, { welcome: { you: 'p' + id, col, host: net.name || 'Host', t: q2(T0), h: q3(hour), at: [q2(me.x), q2(me.z), q2(me.y)], gone: parked.map((v, i) => v.gone ? i : -1).filter(i => i >= 0), edits, laps: lapsAll() } });
    { const laps = takeLaps(o.hello.laps); if (laps) tellAll({ laps }, p); } say(name + ' has joined your game'); tellAll({ say: name + ' has joined' }, p); netUI(); return;
  }
  if (!p.m) return; const m = p.m; takeDents(o.D, p.dn);
  if (o.s) { const c = o.s.c, was = m.s?.c; mateFrom(m, o.s); if (c && was && Math.hypot(c.p[0] - was.p[0], c.p[2] - was.p[2]) > 60) makeRoom(c.p[0], c.p[2], KIND[c.k].len); } // they fast travelled in a vehicle: clear the traffic out of where they landed
  for (const e of o.ev || []) {
    if (e.laps) { const laps = takeLaps(e.laps, true); if (laps) tellAll({ laps }, p); } fromGuest(m, e); if (e.woke !== undefined) takeWoke(e.woke, p); if (e.ram) takeRam(e.ram, m);
    if (e.bump !== undefined) { const c = cars[e.bump], V = m.car; if (c && V) { if (e.into > 2.6) knock(c, V); else c.v = 0; } } // their car ran into the traffic
    if (e.jack !== undefined) { const c = cars[e.jack]; if (c) { eject(c, c.e, c.d, c.s, { mine: true, jack: true, who: m }); relocate(c); } } // they took a car from the traffic: its driver gets out
    if (e.took !== undefined) { const V = parked[e.took]; if (V && !V.gone) { V.gone = true; unsolid(V.b); vanish(V); tellAll({ gone: e.took }, p); } }
  }
};
const dropPeer = id => { const p = net.peers.get(id); if (!p) return; net.peers.delete(id); if (p.m) { const n = p.m.name; leave(p.m); say(n + ' has left'); tellAll({ say: n + ' has left' }); } netUI(); };
const hostGame = async () => {
  if (!self.rvNet || net.role) return; net.status = 'Starting…'; netUI();
  try { const r = await self.rvNet.host(NETW.port); net.addrs = r.addrs; net.port = r.port; } catch (e) { net.status = 'Couldn\'t start hosting (' + e.message + '). Is another copy already hosting?'; netUI(); return; }
  net.role = 'host'; net.host = true; net.col = NETW.cols[0]; net.status = '';
  self.rvNet.on('join', (id, from) => { net.peers.set(id, { id, from, m: null, ev: [], last: clock() }); }); // (returns nothing: the app would try to copy it)
  self.rvNet.on('msg', (id, s) => hostMsg(id, s)); self.rvNet.on('leave', id => dropPeer(id));
  self.rvEditsSaved = all => tellAll({ edits: all }); // you changed the world: show the guests
  farOpen(); say('You\'re hosting. Others can join you now'); netUI();
};
const stopHosting = async () => { if (!net.host) return; for (const id of [...net.peers.keys()]) dropPeer(id); farStop(); await self.rvNet.stop(); net.role = null; net.host = false; self.rvEditsSaved = null; say('You\'ve stopped hosting'); netUI(); };
// ---------- a guest ----------
const netTell = e => { if (net.guest) net.out.push(e); };
net.bump = (c, into) => netTell({ bump: cars.indexOf(c), into: q2(into) }); net.jack = c => netTell({ jack: cars.indexOf(c) }); net.took = V => { const i = parked.indexOf(V); if (net.guest) netTell({ took: i }); else if (net.host) tellAll({ gone: i }); };
const joinGame = addr => {
  if (net.role) return; addr = String(addr || '').trim(); if (!addr) return; const code = codeOf(addr), url = 'ws://' + (/^\[.*\]:\d+$|^[^:\[\]]+:\d+$/.test(addr) ? addr : (addr.includes(':') && !addr.startsWith('[') ? '[' + addr + ']' : addr) + ':' + NETW.port);
  let ws; try { ws = code ? farJoin(code) : new WebSocket(url); } catch (_) { net.status = 'That doesn\'t look like an address'; netUI(); return; }
  net.role = 'joining'; net.ws = ws; net.status = code ? 'Looking for the game…' : 'Connecting to ' + addr + '…'; NETW.delay = code ? FAR.smooth : .12; netUI(); const give = setTimeout(() => { if (net.role === 'joining') { if (code && !ws.why) ws.why = ws.found ? FARNO : 'No answer from the join code service. Try again in a moment'; ws.close(); if (!code) net.status = 'No game found at ' + addr + '. Check the address, and that the host has pressed Host.'; } }, code ? FAR.wait * 1000 : 6000);
  ws.onopen = () => ws.send(JSON.stringify({ hello: { name: net.name, ver: NETW.ver, laps: lapsAll() }, s: stateOf(me, true) }));
  ws.onmessage = e => { let o; try { o = JSON.parse(e.data); } catch (_) { return; } if (o.no) { net.status = o.no; netUI(); return; } if (o.welcome) { clearTimeout(give); welcome(o.welcome); return; } if (net.guest) snapshot(o); };
  ws.onclose = () => { clearTimeout(give); if (net.guest) backHome('You\'ve lost the connection to ' + net.hostName + '\'s game'); else if (net.role === 'joining') { net.role = null; net.ws = null; if (code) { if (!/different version/.test(net.status)) net.status = ws.why || 'Couldn\'t connect'; } else if (!/^No game|different version/.test(net.status)) net.status = 'Couldn\'t connect to ' + addr; netUI(); } };
  ws.onerror = () => { };
};
const welcome = w => { // you're in: their world replaces yours
  net.role = 'guest'; net.guest = true; net.me = w.you; net.col = w.col; wear(w.col); /* you see yourself in the colour everyone else sees */ net.hostName = w.host; net.lastAt = clock(); net.status = '';
  if (me.car) { me.car.v.set(0, 0, 0); getOut(true); } lockTo?.(null);
  for (const V of [...loose, ...left]) { if (V.b) unsolid(V.b); scrap(V); } loose.length = left.length = 0; for (const m of [...mates]) leave(m); dentBook.clear(); net.dn = new Map();
  for (const p of peds) Object.assign(p, { rag: null, mood: null, mull: null, low: 0, br: null, foe: false, foeO: false, hurt: null, vs: null, mem: null, mems: null, _f: null, _h: null, _nb: null, _rb: null, _nbAt: 0, _rbAt: 0 }); for (const c of cars) { c._nb = null; c._nbAt = 0; }
  for (const i of w.gone || []) { const V = parked[i]; if (V && !V.gone) { V.gone = true; unsolid(V.b); vanish(V); } }
  takeLaps(w.laps);
  T0 = w.t; hour = w.h; if (w.edits && self.rvEdits) self.rvEdits.show(w.edits); $('bed').hidden = true; if (ed.on) ed.close?.();
  if (w.at) { me.x = w.at[0] + 1.8; me.z = w.at[1] + 1.2; me.y = w.at[2]; me.vx = me.vz = me.vy = 0; me.cy = me.y + 1.68; } // you arrive next to the host
  say('You\'ve joined ' + w.host + '\'s game'); netUI();
};
const snapshot = o => { // what the host says is going on round you
  if (o.now) { for (const e of o.now) fromHost(e); return; }
  const now = clock(), st = net.stat ||= { n: 0, gaps: [] }; if (st.at) { st.gaps.push(now - st.at); if (st.gaps.length > 300) st.gaps.shift(); } st.at = now; st.n++; net.lastAt = now; if (Math.abs(o.t - T0) > 2) T0 = o.t; else T0 += (o.t - T0) * .1; if (!!o.hs !== !!net.still) { net.still = !!o.hs; optTime(); } if (net.still || Math.abs(o.h - hour) > .05 && Math.abs(o.h - hour) < 23.9) hour = o.h;
  (o.tr || []).forEach((s, i) => { const t = trains[i]; if (t && Math.abs(t.s - s) > 1.5) t.s = s; });
  for (const a of o.P) { const p = peds[a[0]]; if (!p) continue; netTrack(p, [a[1], a[2], a[3], a[4]]); p.low = a[5]; p._rbAt = 0; p._f = p._h = null; }
  for (const a of o.F || []) if (peds[a[0]]) peds[a[0]]._f = a; for (const a of o.H || []) if (peds[a[0]]) peds[a[0]]._h = a;
  for (const a of o.G) { const p = peds[a[0]]; if (!p) continue; netTrack(p, a.slice(1), '_rb'); }
  for (const a of o.C) { const c = cars[a[0]]; if (c) netTrack(c, [a[1], a[2], a[3], a[4]]); }
  takeDents(o.D, net.dn);
  for (const a of o.V) { if (me.car && !me.pas && me.car.uid === a[0]) continue; const tw = twinOf(a[0]); if (tw) { tw.twin = true; tw.hp = a[13]; netTrack(tw, a.slice(3, 13), '_vb'); continue; } let V = netV.get(a[0]); if (!V) { V = makeRide(a[1], a[2], a[3], a[5], 0); V.col = a[2]; V.uid = V.net = a[0]; V.lights.forEach(l => l.visible = false); V.glow.visible = false; if (V.dash) V.dash.visible = false; netV.set(a[0], V); } V.hp = a[13]; netTrack(V, a.slice(3, 13), '_vb'); }
  const here = new Set(); for (const q of o.pl) { here.add(q.id); let m = mates.find(x => x.id === q.id); if (!m) m = join({ id: q.id, name: q.name, col: q.col, puppet: true, x: q.s.x, z: q.s.z, y: q.s.y }); mateFrom(m, q.s); }
  for (const m of [...mates]) if (!here.has(m.id)) leave(m);
  for (const e of o.ev || []) { if (e.ram) takeRam(e.ram); if (e.say) say(e.say); if (e.laps) takeLaps(e.laps, true); if (e.gone !== undefined) { const V = parked[e.gone]; if (V && !V.gone) { V.gone = true; unsolid(V.b); vanish(V); } } if (e.edits && self.rvEdits) self.rvEdits.show(e.edits); }
};
const leaveGame = () => { if (!net.guest && net.role !== 'joining') return; const ws = net.ws; backHome('You\'ve left ' + (net.hostName || 'the') + '\'s game'); try { ws?.close(); } catch (_) { } };
const backHome = msg => { // back to your own city, where you are
  const was = net.guest; net.guest = false; net.col = JK; wear(JK); net.role = null; const ws = net.ws; net.ws = null; if (ws) ws.onclose = null; for (const m of [...mates]) leave(m); for (const V of netV.values()) scrap(V); netV.clear();
  if (was) { for (const p of peds) { Object.assign(p, { rag: null, _nb: null, _rb: null, low: 0, mood: null, mull: null, br: null, foe: false, foeO: false, hurt: null, vs: null, mem: null, mems: null, _f: null, _h: null }); dropPed(p, 30); } for (const c of cars) { c._nb = null; relocate(c); } self.rvEdits?.own(); $('bed').hidden = false; }
  say(msg); netUI();
};
// ---------- each frame ----------
const guestPeds = dt => {
  const now = clock();
  peds.forEach((p, i) => {
    const sx = p.x, sz = p.z;
    if (p._rb && now - (p._rbAt || 0) < .4) { const a = sample(p, null, '_rb'); if (a) { const n = (a.length - 1) / 3; if (!p.rag || p.rag.p.length !== n) p.rag = { p: Array.from({ length: n }, () => new V3()), ped: true, k: p.h, fresh: true }; if (p.rag.fresh) { p.rag.fresh = false; p.hurt = null; p.foe = false; if (p.br) p.br.m = null; thudFar(.25, Math.hypot(p.x - cam.position.x, p.z - cam.position.z), heardAt(p.x, p.z)); } for (let j = 0; j < n; j++) p.rag.p[j].set(a[1 + j * 3], a[2 + j * 3], a[3 + j * 3]); p.x = p.rag.p[0].x; p.z = p.rag.p[0].z; pedSkin(p, i); return; } }
    if (p.rag) { p.rag = null; p.g = {}; } // they're back on their feet
    if (!p._nb || now - (p._nbAt || 0) > 1) { p.x = p.z = -1e4; p.y = 0; } else { const a = sample(p, [4]); p.x = a[1]; p.z = a[2]; p.y = a[3]; p.ry = a[4]; } const on = guestFight(p, i, dt);
    const vx = (p.x - sx) / Math.max(dt, 1e-3), vz = (p.z - sz) / Math.max(dt, 1e-3), ok = Math.hypot(vx, vz) < 20 ? 1 : 0; p.va = lerp(p.va || 0, Math.min(8, Math.hypot(vx, vz) * ok), 1 - Math.exp(-dt * 10)); p.g ||= {}; gait(p.g, footwork(p, vx * ok, vz * ok, dt) / p.h, dt, .84); if (p.low) p.g.pel -= p.low * .36;
    drawPed(p, i, on);
  }); for (const k in pm) pm[k].instanceMatrix.needsUpdate = true;
};
const guestCars = () => { const now = clock(); for (const c of cars) { if (!c._nb || now - (c._nbAt || 0) > 1) { c.x = c.z = -1e4; c.v = 0; continue; } const a = sample(c, [3]); c.x = a[1]; c.z = a[2]; c.ry = a[3]; c.v = a[4]; } };
const guestWrecks = dt => { const now = clock(); for (const [id, V] of netV) { if (now - (V._vbAt || 0) > 1.5) { scrap(V); netV.delete(id); continue; } const a = sample(V, null, '_vb'); V.p.set(a[1], a[2], a[3]); V.q.set(a[4], a[5], a[6], a[7]).normalize(); V.v.set(a[8], a[9], a[10]); axes(V); settle(V); dentUp(V, true); if (V.v.length() > .3) smoky(V, dt); } };
const netTick = dt => {
  if (!net.role) return; const now = clock();
  for (const m of mates) if (m.puppet) steerMate(m, dt);
  if (net.guest) {
    guestWrecks(dt); twins(dt); if (now - net.lastAt > NETW.lost) { const ws = net.ws; backHome('The host\'s game has stopped answering'); try { ws?.close(); } catch (_) { } return; }
    if ((net.sendT -= dt) <= 0 && net.ws?.readyState === 1 && !(net.ws.bufferedAmount > FAR.full)) { net.sendT = 1 / NETW.send; net.ws.send(JSON.stringify({ s: stateOf(me, true), D: giveDents([me.car && !me.pas ? me.car : null, ...loose, ...left], net.dn), ev: net.out.splice(0) })); }
  }
  if (net.host && (net.sendT -= dt) <= 0) { net.sendT = 1 / NETW.rate; for (const p of peersOn()) { if (now - p.last > NETW.lost) { kickOff(p.id); dropPeer(p.id); continue; } if (choked(p.id)) continue; /* a slow line: let it catch up rather than fall further behind */ const t = performance.now(), j = JSON.stringify(snapFor(p)), st = net.stat ||= { n: 0, ms: 0, bytes: 0 }; post(p.id, j); st.n++; st.ms = Math.max(st.ms * .98, performance.now() - t); st.bytes = st.bytes * .9 + j.length * .1; } }
};
// ---------- the Play together panel (desktop app only) ----------
const netUI = () => {
  const box = $('netbox'); if (!box || box.hidden) return; const nm = $('netname'); if (nm && document.activeElement !== nm) nm.value = net.name; const S = (id, v) => { const e = $(id); if (e) e.hidden = !v; };
  S('nethome', !net.role); S('nethost', net.host); S('netguest', net.guest || net.role === 'joining');
  $('netmsg').textContent = net.status; $('netmsg').hidden = !net.status;
  if (net.host) { $('netaddr').innerHTML = (net.addrs || []).map(a => '<b>' + a + '</b>').join(' or ') || '<b>this computer\'s address</b>'; $('netcode').textContent = net.code ? codeShow(net.code) : net.codeBad ? 'No code just now' : 'Getting a code…'; $('netcodeb').hidden = !net.code; $('netcodep').textContent = net.codeBad && !net.code ? 'Can\'t reach the join code service, so only people on your home network can join. Still trying.' : 'Give this to anyone you\'d like to join you, wherever they are.'; $('netwho').textContent = peersOn().length ? 'Playing with: ' + peersOn().map(p => p.m.name).join(', ') : 'Nobody has joined yet.'; }
  if (net.role === 'joining') $('netghead').textContent = 'Joining…'; else if (net.guest) { $('netghead').textContent = 'In ' + net.hostName + '\'s game'; $('netgwho').textContent = 'Also here: ' + mates.map(m => m.name).join(', '); }
};
if (self.rvNet) {
  const css = document.createElement('style'); css.textContent = '#netbox{position:fixed;top:70px;right:14px;width:min(330px,calc(100vw - 28px));background:#17191df2;color:#fff;border-radius:10px;padding:16px;font:16px/1.35 Barlow,Arial,sans-serif;box-shadow:0 6px 24px #0008;z-index:30}#netbox h2{font:700 24px/1 "Barlow Condensed",sans-serif;margin:0 0 10px}#netbox h3{font:700 18px/1 "Barlow Condensed",sans-serif;margin:14px 0 6px}#netbox p{margin:6px 0;color:#d2d0c8}#netbox label{display:block;font-size:14px;color:#d2d0c8;margin-bottom:4px}#netbox input{width:100%;box-sizing:border-box;font:16px Barlow,sans-serif;padding:9px 10px;border-radius:6px;border:1px solid #3a3e46;background:#22252b;color:#fff}#netbox .row{display:flex;gap:8px;margin-top:8px}#netbox .row button{flex:1}#netbox b{color:#fff}#netcode{font:700 34px/1.1 "Barlow Condensed",sans-serif;letter-spacing:.06em;color:#fff!important;user-select:text}#netmsg{background:#3a2a12;border-radius:6px;padding:8px 10px;color:#ffd58a!important}#netx{position:absolute;top:10px;right:10px;min-height:34px;padding:0 12px;background:#33373f}';
  document.head.appendChild(css);
  const box = document.createElement('div'); box.id = 'netbox'; box.hidden = true;
  box.innerHTML = '<button id="netx">Close</button><h2>Play together</h2><label for="netname">Your name</label><input id="netname" maxlength="20" placeholder="Your name"><p id="netmsg" hidden></p>' +
    '<div id="nethome"><h3>Host a game</h3><p>Others join your city, at home or over the internet.</p><div class="row"><button id="nethostb">Host</button></div><h3>Join a game</h3><label for="netaddr2">Join code, or the host\'s address at home</label><input id="netaddr2" placeholder="for example KTM-4PX"><div class="row"><button id="netjoinb">Join</button></div></div>' +
    '<div id="nethost" hidden><h3>You\'re hosting</h3><p id="netcode" aria-live="polite"></p><p id="netcodep"></p><div class="row"><button id="netcodeb" hidden>Copy code</button></div><p>On your home network they can also use <span id="netaddr"></span></p><p id="netwho"></p><div class="row"><button id="netstopb">Stop hosting</button></div></div>' +
    '<div id="netguest" hidden><h3 id="netghead"></h3><p id="netgwho"></p><div class="row"><button id="netleaveb">Leave</button></div></div>';
  document.body.appendChild(box); for (const k of ['keydown', 'keyup']) box.addEventListener(k, e => { if (e.target.tagName === 'INPUT') { e.stopPropagation(); if (k === 'keydown' && e.key === 'Enter' && e.target.id === 'netaddr2') joinGame(e.target.value); } });
  const nm = $('netname'); nm.value = net.name; nm.addEventListener('input', () => { net.name = nm.value.trim().slice(0, 20); try { localStorage.setItem('rv-name', net.name); } catch (_) { } });
  try { $('netaddr2').value = localStorage.getItem('rv-host') || ''; } catch (_) { }
  $('netjoinb').onclick = () => { const a = $('netaddr2').value; try { localStorage.setItem('rv-host', a.trim()); } catch (_) { } joinGame(a); };
  $('netcodeb').onclick = async () => { try { await navigator.clipboard.writeText(codeShow(net.code)); say('Code copied'); } catch (_) { say('Couldn\'t copy it. The code is ' + codeShow(net.code)); } }; $('nethostb').onclick = hostGame; $('netstopb').onclick = stopHosting; $('netleaveb').onclick = leaveGame; $('netx').onclick = () => { box.hidden = true; };
  const b = document.createElement('button'); b.id = 'bnet'; b.textContent = 'Play together'; $('tools').appendChild(b); b.onclick = () => { box.hidden = !box.hidden; if (!box.hidden) { document.exitPointerLock?.(); net.status = net.role ? net.status : ''; netUI(); } };
}
