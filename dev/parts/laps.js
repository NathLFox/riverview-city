// ---------- the raceway's scoreboard shows best laps: press E at race control's door, and the camera swings over to it ----------
const LAPB = { rows: 5, out: 2.1, back: 1.2, near: 2.6, order: [7, 3, 4, 5, 6, 8, 9, 0, 10, 11, 12, 1, 13, 2] }; // how many times fit; seconds for the camera to get there and back; how close to the door you have to be; the order vehicles come up in
const lapV = { on: false, u: 0, k: null, arc: 0, lock: false, to: new V3(), q: new T.Quaternion(), p: new V3() }; // u: how far over the camera is
const lapMe = (() => { let i = ''; try { i = localStorage.getItem('rv-id') || ''; } catch (_) { } if (!/^[a-z0-9]{6,20}$/.test(i)) { i = Math.random().toString(36).slice(2, 12).padEnd(6, '0'); try { localStorage.setItem('rv-id', i); } catch (_) { } } return i; })(); // tells your times from other people's, whatever anyone is called
const lapOf = (() => { try { return JSON.parse(localStorage.getItem('rv-board')) || {}; } catch (_) { return {}; } })(); // other people's best laps: kind of vehicle, then player, then { n: name, t: seconds }. Your own are in TT.best
const lapPro = LAPS_BAKED; // the times that come with the game: laps.json, filled in by npm run laps in desktop
const myLap = k => TT.best[k] ? { [lapMe]: { n: net.name || 'Player', t: TT.best[k].t } } : {};
const lapsAll = () => Object.fromEntries(SPEC.map((_, k) => [k, { ...lapOf[k], ...myLap(k) }]).filter(([, o]) => Object.keys(o).length));
const takeLaps = (o, live) => { // someone else's times; gives back whatever was news
  const news = {}; if (!o || typeof o !== 'object') return null;
  for (const k in o) { if (!SPEC[k] || !/^\d+$/.test(k) || !o[k] || typeof o[k] !== 'object') continue; for (const id of Object.keys(o[k]).slice(0, 60)) {
    const e = o[k][id], t = +e?.t, n = String(e?.n || 'Player').slice(0, 20); if (id === lapMe || !/^[a-z0-9]{6,20}$/.test(id) || !(t > 5 && t < 3600)) continue; const old = lapOf[k]?.[id]; if (old && (old.t < t || old.t === t && old.n === n)) continue;
    (lapOf[k] ||= {})[id] = { n, t }; (news[k] ||= {})[id] = { n, t }; if (live && (!old || t < old.t)) say(n + ': ' + lapTime(t) + ' in the ' + SPEC[k].n); const l = Object.entries(lapOf[k]).sort((a, b) => a[1].t - b[1].t); for (const [x] of l.slice(40)) delete lapOf[k][x]; } }
  if (!Object.keys(news).length) return null; try { localStorage.setItem('rv-board', JSON.stringify(lapOf)); } catch (_) { } if (lapV.on) lapDraw(); return news;
};
const lapNew = k => { lapV.k = k; const o = { laps: { [k]: myLap(k) } }; if (net.host) tellAll(o); else netTell(o); if (lapV.on) lapDraw(); if (lapCan(k)) askOpen(k); }; // you've set a new best
const lapName = k => SPEC[k].n[0].toUpperCase() + SPEC[k].n.slice(1);
const proOf = k => { const l = [[lapPro.id, lapPro.name || 'Posh Monkey', lapPro.laps[k]], ...Object.entries(lapPro.others || {}).map(([id, e]) => [id, e.n, e.laps[k]])]; return l.filter(e => e[2]); }; // the shipped times for a vehicle: id, name, seconds
const lapRows = k => {
  const o = { ...lapOf[k] }; let mine = TT.best[k]?.t ?? Infinity; delete o[lapMe]; for (const [id, n, t] of proOf(k)) if (id === lapMe) mine = Math.min(mine, t); else if (!(o[id]?.t <= t)) o[id] = { n, t }; // one line each, whichever of their times is faster
  return [...Object.values(o), ...(mine < Infinity ? [{ n: net.name || 'You', t: mine, me: true }] : [])].sort((a, b) => a.t - b.t);
};
const lapBoardT = t => { const c = Math.floor(t * 100 + 1e-6), z = v => String(v).padStart(2, '0'); return z(Math.floor(c / 6000)) + '.' + z(Math.floor(c / 100) % 60) + '.' + z(c % 100); };
const lapC = document.createElement('canvas'), lapT = new T.CanvasTexture(lapC); lapC.width = 2048; lapC.height = 890; lapT.colorSpace = T.SRGBColorSpace; lapT.anisotropy = 8;
const lapO = new T.Mesh(new T.PlaneGeometry(10.7, 4.65), new T.MeshBasicMaterial({ map: lapT })); lapO.matrixAutoUpdate = false; lapO.visible = false; scene.add(lapO); // covers the painted numbers while someone is looking
const lapDraw = () => {
  const g = lapC.getContext('2d'), k = lapV.k, l = lapRows(k), F = '"Barlow Condensed","Arial Narrow",Arial'; g.fillStyle = '#060608'; g.fillRect(0, 0, 2048, 890); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#fff'; g.font = '800 148px ' + F; g.fillText(lapName(k) + ' Best Times:', 1024, 100, 1960);
  let show = l.slice(0, LAPB.rows); const i = l.findIndex(e => e.me); if (i >= LAPB.rows) show[LAPB.rows - 1] = l[i]; // yours is always up there
  g.font = '700 128px ' + F; show.forEach((e, j) => { g.fillStyle = e.me ? '#ffc21a' : '#fff'; g.fillText(e.n + ': ' + lapBoardT(e.t), 1024, 248 + j * 136, 1960); }); if (!l.length) { g.fillStyle = '#a9adb5'; g.fillText('No times yet', 1024, 300); } lapT.needsUpdate = true; $('lapn').textContent = lapName(k); $('laps').classList.toggle('send', lapCan(k)); $('lapsend').hidden = !lapCan(k); };
const lapTurn = d => { if (!$('lapask').hidden) askClose(); const o = LAPB.order; lapV.k = o[(o.indexOf(lapV.k) + d + o.length) % o.length]; lapDraw(); };
const lapObj = n => objs.find(o => o.name === n), lapNear = () => { // at race control, or stood in front of the board itself
  if (me.fly || me.car || me.y > 1.5) return false; const c = lapObj('Race control'), b = lapObj('Scoreboard'); if (!b || b.del) return false; const p = new V3(me.x, me.y, me.z), at = ob => ob.D ? v1.copy(p).applyMatrix4(M1.copy(ob.D).invert()) : v1.copy(p);
  if (c && !c.del) { const q = at(c), d = loc(c.x, c.z, c.ry, 0, 6), out = (q.x - d[0]) * Math.sin(c.ry) + (q.z - d[1]) * Math.cos(c.ry); if (out > 0 && Math.hypot(q.x - d[0], q.z - d[1]) < LAPB.near) return true; } const q = at(b); return Math.abs(q.x - b.x) < 7 && q.z > b.z && q.z - b.z < 13;
};
const doorO = (() => { // a faint warm glow round the frame of race control's door
  const t = canvasTex(256, 384, (g, w, h) => { g.clearRect(0, 0, w, h); g.strokeStyle = '#ffc45a'; g.shadowColor = '#ffb030'; g.lineWidth = 7; for (const b of [46, 24, 10]) { g.shadowBlur = b; g.beginPath(); g.moveTo(56, h + 30); g.lineTo(56, 58); g.lineTo(w - 56, 58); g.lineTo(w - 56, h + 30); g.stroke(); } });
  const o = new T.Mesh(new T.PlaneGeometry(3.4, 3.6).translate(0, 1.8, 0), new T.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, toneMapped: false })); o.matrixAutoUpdate = false; o.renderOrder = 2; scene.add(o); return o;
})();
let doorC = null; const doorGlow = () => { // follows the tower if it's moved in the world editor
  const c = doorC ||= lapObj('Race control'); if (!c || c.del) { doorO.visible = false; return; } const p = loc(c.x, c.z, c.ry, 0, 6.235); doorO.matrix.makeRotationY(c.ry).setPosition(p[0], 0, p[1]); if (c.D) doorO.matrix.premultiply(c.D); const e = doorO.matrix.elements, d = Math.hypot(me.x - e[12], me.z - e[14]); doorO.visible = d < 150; if (!doorO.visible) return;
  doorO.material.opacity = (.5 + .3 * smooth(0, 1, clamp((10 - d) / 7, 0, 1))) * (calm ? 1 : .88 + .12 * Math.sin(performance.now() / 700)); // a little brighter as you walk up, and slowly breathing
};
const lapOpen = () => {
  if (lapV.on || fade || ed.on || me.act || me.rag) return; const b = lapObj('Scoreboard'); if (!b) return; options(false, false); lapV.lock = me.lock; document.exitPointerLock?.(); fightOff(); lockHold(null); for (const k in keys) keys[k] = false; stick.x = stick.y = 0; me.vx = me.vz = 0;
  if (lapV.k === null) lapV.k = LAPB.order.find(k => TT.best[k]) ?? LAPB.order.find(k => lapRows(k).length) ?? LAPB.order[0]; lapDraw();
  lapO.matrix.makeTranslation(b.x, 4.96, b.z + .26); if (b.D) lapO.matrix.premultiply(b.D); lapO.visible = true;
  const t = Math.tan(cam.fov * PI / 360), far = Math.max(3.9 / t, 6.6 / (t * cam.aspect)), at = new V3(b.x, 5.35, b.z + .2), eye = new V3(b.x, 5.1, b.z + .2 + far); if (b.D) { at.applyMatrix4(b.D); eye.applyMatrix4(b.D); } eye.y = Math.max(eye.y, .8); lapV.to.copy(eye); lapV.q.setFromRotationMatrix(M1.lookAt(eye, at, UP)); // near enough to fill the view, whatever shape the window is
  const from = cam.position; lapV.arc = -1; for (const h of [2, 6, 12, 20, 30]) { let ok = true; for (let i = 1; i < 60 && ok; i++) { lapPath(from, i / 60, h, v1); ok = !camBlocked(v1.x, v1.y, v1.z); } if (ok) { lapV.arc = h; break; } } // over whatever is in the way
  lapV.on = true; $('hud').hidden = true; $('laps').hidden = false; if (lapV.arc < 0 || calm) lapV.u = 1;
};
const lapPath = (a, u, h, out) => { const e = smooth(0, 1, u), across = e * e * (1.6 - .6 * e); out.lerpVectors(a, lapV.to, across); out.y = lerp(a.y, lapV.to.y, across) + h * Math.sin(PI * Math.pow(e, .6)); return out; }; // up first, then across
const lapClose = (regrab = false) => { if (!lapV.on) return; askClose(); lapV.on = false; $('laps').hidden = true; $('hud').hidden = !me.on || ed.on; document.activeElement?.blur(); hintWas = ''; $('hint').hidden = true; if (lapV.arc < 0 || calm) lapV.u = 0; if (regrab && lapV.lock && !isTouch && !pad.on) grab(); };
const lapCam = dt => { // each frame, once the ordinary camera is where it wants to be
  doorGlow();
  if (lapV.on && (me.act || me.rag || me.car || fade || ed.on || !me.on)) lapClose(); if (!lapV.on && !lapV.u) return;
  lapV.u = clamp(lapV.u + (lapV.on ? dt / LAPB.out : -dt / LAPB.back), 0, 1); if (!lapV.u || ed.on || shot) { lapV.u = 0; lapO.visible = false; if (!me.third && !ed.on) hero.visible = false; return; }
  const u = lapV.u; lapPath(lapV.p.copy(cam.position), u, Math.max(0, lapV.arc), cam.position); cam.quaternion.slerp(lapV.q, smooth(0, 1, Math.min(1, u * 1.25))); fpG.visible = false;
  if (!me.third && !me.act && !me.rag && !me.car) { hero.visible = u > .12; hero.position.set(me.x, me.y + .95, me.z); hero.rotation.set(0, me.yaw + PI, 0); } // you're still stood there
};
// ---------- beaten the times that came with the game, or there weren't any? you can send yours in (desktop only, and only if you say so) ----------
const lapSent = (() => { try { return JSON.parse(localStorage.getItem('rv-sent')) || {}; } catch (_) { return {}; } })(), asking = { k: null, end: 0, busy: false };
const askOpen = k => { const best = proOf(k).sort((a, b) => a[2] - b[2])[0]; asking.k = k; asking.busy = false; $('askh').textContent = !best ? 'First time on the board!' : best[0] === lapMe ? 'You beat your own record!' : 'You beat ' + best[1] + '\u2019s time!'; $('askt').textContent = lapName(k) + ', ' + lapTime(TT.best[k].t) + '. Send it in?'; $('askn').value = net.name; $('askm').textContent = ''; $('lapask').hidden = false; clearTimeout(asking.end); if (!lapV.on) asking.end = setTimeout(() => { if (document.activeElement !== $('askn') && !asking.busy) askClose(); }, 25000); };
const askClose = () => { clearTimeout(asking.end); if ($('lapask').hidden) return; if ($('lapask').contains(document.activeElement)) document.activeElement.blur(); $('lapask').hidden = true; asking.k = null; };
const askSend = async () => {
  const k = asking.k, b = TT.best[k], name = $('askn').value.trim().slice(0, 20), m = s => { $('askm').textContent = s; }; if (k === null || asking.busy || !b) return; if (!name) { document.exitPointerLock?.(); $('askn').focus(); return m('Type your name first'); }
  if (name !== net.name) { net.name = name; if ($('netname')) $('netname').value = name; try { localStorage.setItem('rv-name', name); } catch (_) { } } asking.busy = true; m('Sending\u2026'); let r; try { r = await rvDesk.sendLap({ id: lapMe, name, k, t: b.t, s: b.s, first: !proOf(k).length, ver: $('version').textContent.slice(1) }); } catch (_) { r = 'no'; } asking.busy = false;
  if (r === 'ok') { lapSent[k] = b.t; try { localStorage.setItem('rv-sent', JSON.stringify(lapSent)); } catch (_) { } say('Lap time sent. Nice driving!'); if (asking.k === k) askClose(); if (lapV.on) lapDraw(); } else m(r === 'offline' ? 'Couldn\u2019t reach the internet. You can try again from race control' : r === 'slow down' ? 'Too many just now. Try again later from race control' : 'That didn\u2019t work. You can try again from race control');
};
const lapCan = k => { const b = TT.best[k], p = proOf(k); return !!(self.rvDesk?.sendLap && b?.s?.length === TRIAL.n && lapPro.id !== lapMe && p.every(e => b.t < e[2]) && !(lapSent[k] <= b.t)); };
$('asky').onclick = askSend; $('askx').onclick = askClose; $('lapsend').onclick = () => askOpen(lapV.k);
addEventListener('keydown', e => { if ($('lapask').hidden || e.ctrlKey || e.metaKey || e.altKey) return; const c = e.code, typing = e.target === $('askn'), eat = () => { e.preventDefault(); e.stopImmediatePropagation(); };
  if (typing) { e.stopImmediatePropagation(); if (c === 'Enter') askSend(); else if (c === 'Escape') askClose(); return; } if (!e.repeat && c === 'KeyY') { eat(); askSend(); } else if (!e.repeat && (c === 'KeyN' || c === 'Escape' && lapV.on)) { eat(); askClose(); } else if (c === 'Tab' || /^(Enter|Space)$/.test(c) && e.target.tagName === 'BUTTON') e.stopImmediatePropagation(); else if (lapV.on) eat(); }, true);
$('lapl').onclick = () => lapTurn(-1); $('lapr').onclick = () => lapTurn(1); $('lapx').onclick = () => lapClose(true);
addEventListener('keydown', e => { if (!lapV.on || e.ctrlKey || e.metaKey || e.altKey || optsOpen()) return; const c = e.code; if (c === 'Tab') return; if (/^(Enter|Space)$/.test(c) && e.target.tagName === 'BUTTON') { e.stopImmediatePropagation(); return; }
  e.preventDefault(); e.stopImmediatePropagation(); if (c === 'ArrowLeft' || c === 'KeyA') lapTurn(-1); else if (c === 'ArrowRight' || c === 'KeyD') lapTurn(1); else if (!e.repeat && /^(KeyE|Escape|Enter|Space)$/.test(c)) lapClose(c !== 'Escape'); }, true);
for (const n of ['pointerdown', 'mousedown', 'wheel']) addEventListener(n, e => { if (lapV.on && e.target === $('view')) e.stopImmediatePropagation(); }, { capture: true, passive: true }); // no punching or grabbing the mouse meanwhile

