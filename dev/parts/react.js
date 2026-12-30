// ---------- everyday reactions, for people on foot: you running past, bumping into them, taking a tumble, stealing a car; and what they say about it ----------
const REACT = {
  past: 3.2, fast: 3.8, glance: [1.2, 2], quip: .2, bored: 12, // metres off and metres a second for you to count as running past, seconds they look, share who say something, seconds before the same person looks again
  bump: .9, row: .3, sulk: [1.4, 2.4], sore: 2.5, // how hard you have to walk into someone (metres a second), share who start a fight over it, seconds the rest stand and glare, seconds before it counts again
  ask: .4, // share of those who see you go down who ask if you're alright
  clear: 34, tire: 45, // metres away before someone running from you feels safe, and seconds they'll keep it up for
  far: 24, farRed: 50, shown: 2.6 // how far off you can read what somebody says, and for how long
};
const LINES = { past: ['Where\'s the fire?', 'Someone\'s in a hurry!', 'You\'ll miss your bus!', 'Steady on!', 'Slow down, will ya?'], bump: ['Oi, watch it!', 'Mind where you\'re going!', 'Do you mind?', 'You blind or what?', 'Oi! Look where you\'re going!'], tumble: ['Bloody hell, you alright?', 'Blimey, you okay?', 'That looked nasty! You alright?', 'Oof! You alright, mate?', 'Bloody hell, that must\'ve hurt!'],
  call: ['That\'s it, I\'m calling Old Bill!', 'I\'m calling the police!', 'Right, I\'m phoning the police!', 'I\'m dialling 999!'], dial: ['Police, please! Quick!', 'Hello? Police!', 'Yeah, police please!'], // these two are in red: stop them and it doesn't get reported
  halt: ['Oi! Stop! Police!', 'Stay where you are!', 'Police! Don\'t move!', 'Come here, you!'], // officers, in blue
  ask: ['Now then, what happened?', 'Which way did they go?', 'What did they look like?', 'Did you get a good look?'], tell: ['They went that way!', 'I saw the whole thing!', 'Ran right past me, officer!', 'Scared the life out of me!'] };
const SAID = Object.values(LINES).flat(), REDN = SAID.indexOf(LINES.call[0]), BLUEN = SAID.indexOf(LINES.halt[0]), INKN = SAID.indexOf(LINES.tell[0]), lastSaid = {};
const speak = (p, k, wait = 0) => { let s; do s = LINES[k][Math.random() * LINES[k].length | 0]; while (s === lastSaid[k]); lastSaid[k] = s; const n = SAID.indexOf(s); hearSay(p, n, wait); tellAll({ sy: [peds.indexOf(p), n, wait] }); }, hearSay = (p, n, wait = 0) => { if (p && SAID[n]) p.says = { n, at: T0 + wait, until: T0 + wait + REACT.shown }; };
const runFrom = (p, o) => { p.away = { from: o, until: T0 + REACT.tire }; }, offYouGo = (p, o) => { runFrom(p, o); return { k: 'bolt', x: o.x, z: o.z, from: o, far: REACT.clear, until: T0 + 14, v: 6 }; }; // had enough: they run, and don't stop running until you're well behind them
const square1 = (p, o, wait) => { p.foe = p.brave = true; p.vs = o === me ? null : o; p.aid = null; p.downs = 0; p.flee = 0; p.fright = p.mood = p.mull = null; p.wait = false; Object.assign(bodyOf(p), { m: null, dir: null, open: 0, todo: 0, stuck: 0, cover: -99, sly: false, next: T0 + wait }); };
const heed = p => { // what the players on foot near them are up to
  const a = p.away; if (a) { const o = a.from, gone = T0 > a.until || o !== me && !mates.includes(o) || Math.hypot(o.x - p.x, o.z - p.z) > REACT.clear; if (gone || p.foe) p.away = null; else if (!p.mood) p.flee = Math.max(p.flee || 0, 1.5); }
  for (const o of feet()) {
    const dx = p.x - o.x, dz = p.z - o.z, r = Math.hypot(dx, dz); if (r > REACT.past || r < 1e-4 || Math.abs(o.y - (p.y || 0)) > 1.2 || !onFoot(o)) continue; const v = Math.hypot(o.vx, o.vz), busy = p.flee > 0 || p.away || p.mood && !['stare', 'square'].includes(p.mood.k);
    if (r < .62) {
      const at = (o.vx * dx + o.vz * dz) / r, into = at - (Math.sin(p.ry) * dx + Math.cos(p.ry) * dz) / r * (p.va || 0);
      if (at > .6 && into > REACT.bump && T0 - (p.bumpAt ?? -99) > REACT.sore) {
        p.bumpAt = p.ranAt = T0; p.hurtN = (p.hurtN || 0) + 1; p.hurt = { t: 0, len: .5, dx: dx / r, dz: dz / r, v: clamp(at * .5, 1, 2.8), k: clamp(.2 + at * .05, .2, .5), mild: true }; p.eye = { who: o, until: T0 + 2 };
        if (!busy) { const row = Math.random() < REACT.row && !beaten(p); speak(p, 'bump', .15); p.mull = null; if (row) square1(p, o, 1.1); else if (!p.cross) { p.wait = false; p.mood = { k: 'stare', who: o, for: span(REACT.sulk), near: 9, shake: Math.random() < .35 }; } return; }
      }
      if (r < .5) { p.x = o.x + dx / r * .5; p.z = o.z + dz / r * .5; }
    }
    if (v > REACT.fast && !busy && !p.mull && !p.mood && T0 - (p.ranAt ?? -99) > REACT.bored && sightline(p.x, p.z, o.x, o.z)) { p.ranAt = T0; p.eye = { who: o, until: T0 + span(REACT.glance) }; if (Math.random() < REACT.quip) speak(p, 'past', .35); }
  }
};
const tumbles = () => { for (const o of mates.length ? [me, ...mates] : [me]) { const d = !!o.rag; if (d && !o.wasDown) witness('tumble', o.x, o.z, { who: o }); o.wasDown = d; } }; // a player has gone over: who saw?
const headM = new T.Matrix4(), headR = new T.Matrix4(), headTurn = (p, m) => { // the head goes round to follow whoever has caught their eye
  const e = p.eye; if (e && (T0 > e.until || p.rag)) p.eye = null; const to = p.eye && !p.foe && !(p.flee > 0) ? clamp(off(Math.atan2(e.who.x - p.x, e.who.z - p.z), p.ry), -1.25, 1.25) : net.guest ? p.hyTo || 0 : 0;
  p.hy = lerp(p.hy || 0, to, 1 - Math.exp(-clamp(T0 - (p.hyAt ?? T0), 0, .1) * 9)); p.hyAt = T0; if (Math.abs(p.hy) < .01) { if (!to) p.hy = 0; return m; } return headM.copy(m).multiply(headR.makeRotationY(p.hy));
};
// speech bubbles: one picture for each thing anybody says, kept once it's been drawn
const bubblePic = new Map(), bubblePool = [], bubbleOf = n => { let t = bubblePic.get(n); if (t) return t; const c = document.createElement('canvas'), g = c.getContext('2d'), f = '700 40px "Barlow Condensed", "Arial Narrow", sans-serif'; g.font = f; const w = Math.ceil(g.measureText(SAID[n]).width) + 52; c.width = w; c.height = 92; g.font = f;
  g.fillStyle = '#17191d'; g.beginPath(); g.roundRect(1, 1, w - 2, 68, 18); g.moveTo(w / 2 - 15, 66); g.lineTo(w / 2, 90); g.lineTo(w / 2 + 15, 66); g.fill(); g.fillStyle = '#f6f4ee'; g.beginPath(); g.roundRect(5, 5, w - 10, 60, 14); g.moveTo(w / 2 - 10, 63); g.lineTo(w / 2, 82); g.lineTo(w / 2 + 10, 63); g.fill();
  g.fillStyle = n < REDN || n >= INKN ? '#17191d' : n < BLUEN ? '#d3121a' : '#1743b8'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(SAID[n], w / 2, 37); t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.wide = w / 92; bubblePic.set(n, t); return t; };
const bubbles = () => { let i = 0; for (const red of [true, false]) for (const p of peds) { const s = p.says; if (!s || T0 < s.at || s.n >= REDN !== red) continue; if (T0 > s.until || p.rag) { p.says = null; continue; } const d = Math.hypot(p.x - cam.position.x, p.z - cam.position.z); if (d > (red ? REACT.farRed : REACT.far) || i > 7) continue;
    const o = bubblePool[i] ||= (() => { const q = new T.Sprite(new T.SpriteMaterial({ transparent: true, depthWrite: false, sizeAttenuation: false, fog: false, toneMapped: false })); q.center.set(.5, 0); q.renderOrder = 10; scene.add(q); return q; })(), t = bubbleOf(s.n), k = .092 * clamp(6 / Math.max(d, 1), .5, 1) * smooth(0, .12, T0 - s.at); i++;
    if (o.material.map !== t) { o.material.map = t; o.material.needsUpdate = true; } o.material.opacity = smooth(0, .3, s.until - T0); o.scale.set(k * t.wide, k, 1); o.position.set(p.x, (p.y || 0) + 1.86 * (p.h || 1), p.z); o.visible = true; }
  for (; i < bubblePool.length; i++) bubblePool[i].visible = false; };
