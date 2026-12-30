// ---------- the big map zooms and scrolls ----------
const BIG = { z: 1, to: 1, x: .5, y: .5, hold: null, moved: true, still: 0, keys: {}, B: [], close: 2.2, pan: .75, step: 1.6, ease: 14 }; // z: how far in; x, y: the middle of what's showing, from 0 to 1 across the whole map; hold: the spot that stays put while zooming; close: how big it gets, in screen pixels to a map unit; pan: how much of the view goes by a second; step: one press of + or -
const bigBox = () => [$('mapbox').clientWidth || 1, $('mapbox').clientHeight || 1], bigMost = () => Math.max(3, BIG.close * M.W / bigBox()[0]);
const bigAt = (u, v) => { const [w, h] = bigBox(); return [((u - BIG.x) * BIG.z + .5) * w, ((v - BIG.y) * BIG.z + .5) * h]; }, bigOf = o => bigAt(mx(o.x) / M.W, mz(o.z) / (M.H + NORTH)); // where something is on the screen, from the map's top left corner
const bigKeep = () => { const m = .5 / BIG.z; BIG.x = clamp(BIG.x, m, 1 - m); BIG.y = clamp(BIG.y, m, 1 - m); BIG.moved = true; };
const bigZoom = (k, px, py) => { // by k, about a spot on the screen, or the middle
  const [w, h] = bigBox(), ax = px === undefined ? 0 : px / w - .5, ay = py === undefined ? 0 : py / h - .5; BIG.to = clamp(BIG.to * k, 1, bigMost()); BIG.hold = { ax, ay, u: BIG.x + ax / BIG.z, v: BIG.y + ay / BIG.z }; };
const bigSet = z => { BIG.z = z; const q = BIG.hold; if (q) { BIG.x = q.u - q.ax / z; BIG.y = q.v - q.ay / z; } bigKeep(); };
const bigPan = (dx, dy) => { const [w, h] = bigBox(); BIG.hold = null; BIG.to = BIG.z; BIG.x += dx / w / BIG.z; BIG.y += dy / h / BIG.z; bigKeep(); };
const bigMe = () => { BIG.to = clamp(Math.max(BIG.z, bigMost() * .55), 1, bigMost()); BIG.z = BIG.to; BIG.hold = null; BIG.x = mx(me.x) / M.W; BIG.y = mz(me.z) / (M.H + NORTH); bigKeep(); };
const bigDraw = fine => {
  const [w, h] = bigBox(), r = Math.min(devicePixelRatio || 1, 2), c = $('bigc'), W = Math.round(w * r), H = Math.round(h * r); if (c.width !== W || c.height !== H) { c.width = W; c.height = H; $('whoc').width = W; $('whoc').height = H; }
  const want = W * BIG.z / M.W, s = MINI.full * K, src = want <= MS * 1.05 ? [mapC, MS, 0, 0] : want <= s / 2 ? [miniH, s / 2, MINI.px * MINI.full / 2, MINI.pz * MINI.full / 2] : [miniC, s, MINI.px * MINI.full, MINI.pz * MINI.full]; // whichever painted copy is just sharp enough
  const u = (BIG.x - .5 / BIG.z) * M.W, v = (BIG.y - .5 / BIG.z) * (M.H + NORTH); bg.imageSmoothingEnabled = true; bg.imageSmoothingQuality = fine ? 'high' : 'low'; bg.drawImage(src[0], u * src[1] + src[2], v * src[1] + src[3], M.W / BIG.z * src[1], (M.H + NORTH) / BIG.z * src[1], 0, 0, W, H);
  for (const [b, p] of BIG.B) { const [x, y] = bigAt(p.lx / M.W, (p.ly + NORTH) / (M.H + NORTH)), out = x < 0 || y < 0 || x > w || y > h; b.style.display = out ? 'none' : ''; if (out) continue; const a = (b.wide ||= b.offsetWidth) / 2 + 4; b.style.left = clamp(x, a, Math.max(a, w - a)) + 'px'; b.style.top = clamp(y, 16, h - 16) + 'px'; }
  $('mapbox').classList.toggle('far', BIG.z > 1.001); $('mapout').disabled = BIG.to <= 1.001; $('mapin').disabled = BIG.to >= bigMost() - .001;
};
const bigStep = dt => { // every frame while it's open
  const k = BIG.keys, dx = (k.ArrowRight || k.KeyD ? 1 : 0) - (k.ArrowLeft || k.KeyA ? 1 : 0), dy = (k.ArrowDown || k.KeyS ? 1 : 0) - (k.ArrowUp || k.KeyW ? 1 : 0), [w] = bigBox(); if (dx || dy) bigPan(dx * w * BIG.pan * dt, dy * w * BIG.pan * dt);
  if (BIG.z !== BIG.to) bigSet(Math.abs(BIG.to / BIG.z - 1) < .003 ? BIG.to : BIG.z * Math.pow(BIG.to / BIG.z, 1 - Math.exp(-dt * BIG.ease)));
  if (BIG.moved) { BIG.moved = false; BIG.still = 0; bigDraw(false); whoMap(); } else if (BIG.still >= 0 && (BIG.still += dt) > .15) { BIG.still = -1; bigDraw(true); } // tidied up once it stops
};
const bigOpen = () => { Object.assign(BIG, { z: 1, to: 1, x: .5, y: .5, hold: null, keys: {} }); for (const q of BIG.B) q[0].wide = 0; bigDraw(true); BIG.moved = false; BIG.still = -1; };
const bigKey = e => { if (/^(Arrow|Key[WASD]$)/.test(e.code)) { BIG.keys[e.code] = true; e.preventDefault(); } else if (/^(Equal|NumpadAdd)$/.test(e.code)) bigZoom(BIG.step); else if (/^(Minus|NumpadSubtract)$/.test(e.code)) bigZoom(1 / BIG.step); };
addEventListener('keyup', e => { delete BIG.keys[e.code]; }); addEventListener('blur', () => { BIG.keys = {}; }); addEventListener('resize', () => { if (!$('map').hidden) { for (const q of BIG.B) q[0].wide = 0; BIG.to = Math.min(BIG.to, bigMost()); bigKeep(); } });
{ // mouse and fingers
  const box = $('mapbox'), P = new Map(); let gone = 0, slid = false; const spot = e => { const r = box.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  $('map').addEventListener('wheel', e => { e.preventDefault(); const [x, y] = spot(e), [w, h] = bigBox(), d = e.deltaY * (e.deltaMode === 1 ? 33 : e.deltaMode === 2 ? 400 : 1); bigZoom(Math.exp(-clamp(d * (e.ctrlKey ? 5 : 1), -160, 160) * .0026), clamp(x, 0, w), clamp(y, 0, h)); }, { passive: false });
  box.addEventListener('pointerdown', e => { if (e.button) return; if (!P.size) { gone = 0; slid = false; } P.set(e.pointerId, spot(e)); });
  addEventListener('pointermove', e => { const a = P.get(e.pointerId); if (!a) return; const b = spot(e), [w, h] = bigBox();
    if (P.size > 1) { const o = [...P].find(([id]) => id !== e.pointerId)[1], d0 = Math.hypot(a[0] - o[0], a[1] - o[1]), d1 = Math.hypot(b[0] - o[0], b[1] - o[1]), z = clamp(BIG.z * d1 / Math.max(d0, 8), 1, bigMost()), m = [(a[0] + o[0]) / 2, (a[1] + o[1]) / 2], n = [(b[0] + o[0]) / 2, (b[1] + o[1]) / 2], u = BIG.x + (m[0] / w - .5) / BIG.z, v = BIG.y + (m[1] / h - .5) / BIG.z; slid = true; BIG.hold = null; BIG.z = BIG.to = z; BIG.x = u - (n[0] / w - .5) / z; BIG.y = v - (n[1] / h - .5) / z; bigKeep(); }
    else { gone += Math.hypot(b[0] - a[0], b[1] - a[1]); if (gone > 6) { slid = true; box.classList.add('drag'); } if (slid) bigPan(a[0] - b[0], a[1] - b[1]); }
    if (slid || P.size > 1) P.set(e.pointerId, b); else P.set(e.pointerId, a[0] === b[0] && a[1] === b[1] ? a : b); });
  const up = e => { P.delete(e.pointerId); if (!P.size) box.classList.remove('drag'); }; addEventListener('pointerup', up); addEventListener('pointercancel', up);
  box.addEventListener('click', e => { if (slid) { slid = false; e.stopPropagation(); e.preventDefault(); } }, true); box.addEventListener('dragstart', e => e.preventDefault()); // letting go of a drag over a place isn't picking it
  box.addEventListener('dblclick', e => { if (e.target.tagName !== 'BUTTON') bigZoom(2.2, ...spot(e)); });
  $('mapin').onclick = () => bigZoom(BIG.step); $('mapout').onclick = () => bigZoom(1 / BIG.step); $('mapme').onclick = bigMe;
}
