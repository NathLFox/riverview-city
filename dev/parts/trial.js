// ---------- time trials at the raceway: stop behind the line, drive a lap through every checkpoint, inside the barriers ----------
const TRIAL = { wait: 3, zone: 30, n: 12, half: 6.4, show: 9 }; // seconds to sit still; how far behind the line counts; checkpoints; half the width of one; how long a result stays up
const CPS = Array.from({ length: TRIAL.n }, (_, i) => Math.round((i + 1) * LN / (TRIAL.n + 1))); // which samples of the lap they stand on
const TT = { on: '', V: null, t: 0, sat: 0, next: 0, i: 0, miss: false, splits: [], gap: '', gapT: 0, end: 0, bar: 0, text: '', why: '', best: (() => { try { return JSON.parse(localStorage.getItem('rv-laps')) || {}; } catch (_) { return {}; } })() }; // on: '', 'ready', 'run' or 'done'. best laps by kind of vehicle
const lapTime = t => { const c = Math.floor(t * 100 + 1e-6); return Math.floor(c / 6000) + ':' + String(Math.floor(c / 100) % 60).padStart(2, '0') + '.' + String(c % 100).padStart(2, '0'); };
const chime = (f, len = .16, v = .14) => { if (!ac) return; const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime; o.type = 'triangle'; o.frequency.value = f; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0001, t + len); o.connect(g).connect(out); o.start(t); o.stop(t + len + .02); };
const lineRy = q => Math.atan2(-q.fx, -q.fz);
const trialBar = (() => { // the banner, let down from the start gantry
  const W = 13.3, H = 1.7, c = document.createElement('canvas'), g = c.getContext('2d'), q = LAP[0], o = new T.Group(); c.width = 2048; c.height = 262; const tex = new T.CanvasTexture(c); tex.colorSpace = T.SRGBColorSpace; tex.anisotropy = 8;
  const m = new T.MeshBasicMaterial({ map: tex }), geo = new T.PlaneGeometry(W, H).translate(0, -H / 2, 0); for (const s of [0, PI]) { const p = new T.Mesh(geo, m); p.rotation.y = s; p.position.z = s ? -.02 : .02; o.add(p); }
  o.position.set(q.x - q.fx * .3, 4.85, q.z - q.fz * .3); o.rotation.y = lineRy(q); o.visible = false; scene.add(o);
  const draw = (a, b, back, ink) => { g.fillStyle = back; g.fillRect(0, 0, 2048, 262); for (const x0 of [0, 2048 - 264]) for (let i = 0; i < 6; i++) for (let j = 0; j < 6; j++) { g.fillStyle = (i + j) % 2 ? '#17181c' : '#fff'; g.fillRect(x0 + i * 44, j * 44, 44, 44); } g.fillStyle = ink; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '800 132px "Barlow Condensed","Arial Narrow",Arial'; g.fillText(a, 1024, b ? 92 : 138, 1440); if (b) { g.font = '700 84px "Barlow Condensed","Arial Narrow",Arial'; g.fillText(b, 1024, 204, 1440); } tex.needsUpdate = true; };
  return { o, set(k) { if (TT.text === k) return; TT.text = k; if (k === 'ready') draw('TIME TRIAL READY', 'Cross the line to start', '#1f5a3c', '#f4ecdc'); else if (k) draw('FINISH', '', '#17181c', '#fff'); } };
})();
const gates = [0, 1].map(k => { // the next checkpoint in yellow, and the one after it in white
  const o = new T.Group(), mat = a => new T.MeshBasicMaterial({ color: k ? '#ffffff' : '#ffc21a', transparent: a < 1, opacity: a, depthWrite: a === 1, side: T.DoubleSide }), W = TRIAL.half * 2;
  for (const s of [-1, 1]) { const p = new T.Mesh(new T.CylinderGeometry(.2, .2, 3.4, 10).translate(0, 1.7, 0), mat(1)); p.position.x = s * TRIAL.half; o.add(p); }
  const line = new T.Mesh(new T.PlaneGeometry(W, 1.8).rotateX(-PI / 2), mat(k ? .45 : .85)), veil = new T.Mesh(new T.PlaneGeometry(W, 3).translate(0, 1.5, 0), mat(k ? .1 : .3)); line.position.y = .07; o.add(line, veil); o.visible = false; scene.add(o); return o;
});
const trialGates = () => gates.forEach((o, k) => { const c = TT.on === 'run' ? CPS[TT.next + k] : undefined; o.visible = c !== undefined; if (o.visible) { const q = LAP[c]; o.position.set(q.x, 0, q.z); o.rotation.y = lineRy(q); } });
const offLine = (q, x, z) => [(x - q.x) * q.fx + (z - q.z) * q.fz, (x - q.x) * q.fz - (z - q.z) * q.fx]; // how far past a sample of the lap, and how far to its left
const crossed = (q, a, b, l, r) => { const [u0] = offLine(q, a[0], a[1]), [u1] = offLine(q, b[0], b[1]); if (u0 >= 0 || u1 < 0 || u1 - u0 > 12) return -1; const f = u0 / (u0 - u1), [, o] = offLine(q, lerp(a[0], b[0], f), lerp(a[1], b[1], f)); return o < l && o > -r ? f : -1; }; // driven over going forwards? how far through the frame, or -1
const trialEnd = why => { const run = TT.on === 'run'; TT.on = ''; TT.sat = 0; TT.V = null; trialGates(); if (run && why) { TT.why = why; say(why + ': time trial cancelled'); chime(196, .5); } };
const trialUI = (a, t, b, c, bad) => { const set = (id, s) => { const e = $(id); if (e.textContent !== s) e.textContent = s; }; $('trial').hidden = !a; if (!a) return; set('trh', a); set('trt', t); set('trs', b); set('trb', c); $('trt').hidden = !t; $('trb').hidden = !c; $('trs').classList.toggle('bad', !!bad); };
const bestText = k => TT.best[k] ? 'Best in this car ' + lapTime(TT.best[k].t) : '';
function trial(dt) {
  const V = me.car && !me.pas && !me.act ? me.car : null, at0 = LAP[0]; let near0 = '';
  if (TT.on === 'ready' || TT.on === 'run') { if (V !== TT.V) trialEnd('You got out'); }
  if (!V) TT.nose = null;
  else {
    const nose = [V.x + V.F.x * V.len / 2, V.z + V.F.z * V.len / 2], was = TT.V === V && TT.nose || nose, [u, o] = offLine(at0, nose[0], nose[1]), still = V.v.length() < .6, ahead = V.F.x * at0.fx + V.F.z * at0.fz > .8, on = o < at0.ol && o > -at0.or; TT.nose = nose;
    if (TT.on === '' || TT.on === 'done') {
      const here = on && ahead && still && V.wheels > 1; TT.sat = here && u <= 0 && u > -TRIAL.zone ? TT.sat + dt : 0;
      if (TT.sat > .5) near0 = 'wait'; else if (here && u > 0 && u < V.len + 1 && TT.on === '') near0 = 'over';
      if (TT.sat >= TRIAL.wait) { TT.on = 'ready'; TT.V = V; near0 = ''; trialBar.set('ready'); chime(660); }
    } else if (TT.on === 'ready') {
      const f = crossed(at0, was, nose, at0.ol, at0.or);
      if (f >= 0) { Object.assign(TT, { on: 'run', t: dt * (1 - f), next: 0, i: 0, miss: false, splits: [], gap: '', why: '' }); trialGates(); chime(880, .4, .2); }
      else if (!on || u > 0 || u < -TRIAL.zone - 15) trialEnd();
    } else {
      let b = 1e9, i = TT.i; for (let k = -15; k <= 15; k++) { const j = (TT.i + k + LN) % LN, q = LAP[j], d = (q.x - V.x) ** 2 + (q.z - V.z) ** 2; if (d < b) { b = d; i = j; } } TT.i = i; // follow the car round, so another stretch of track close by can't be mistaken for this one
      const q = LAP[i], [a, l] = offLine(q, V.x, V.z);
      if (l > q.ol + .2 || l < -q.or - .2 || Math.abs(a) > 8) trialEnd('You left the track');
      else {
        const c = CPS[TT.next], f = c === undefined ? crossed(at0, was, nose, at0.ol, at0.or) : crossed(LAP[c], was, nose, TRIAL.half, TRIAL.half), old = TT.best[V.k];
        if (f >= 0) {
          const t = TT.t + dt * f, d = old && (c === undefined ? old.t : old.s[TT.next]) !== undefined ? t - (c === undefined ? old.t : old.s[TT.next]) : null; TT.gap = d === null ? '' : (d < 0 ? '-' : '+') + Math.abs(d).toFixed(2) + ' s'; TT.gapT = 2.5;
          if (c !== undefined) { TT.splits.push(t); TT.next++; TT.miss = false; trialGates(); chime(TT.next === TRIAL.n ? 990 : 740); if (TT.next === TRIAL.n) trialBar.set('finish'); }
          else {
            const first = !old, better = first || t < old.t; if (better) { TT.best[V.k] = { t, s: TT.splits }; try { localStorage.setItem('rv-laps', JSON.stringify(TT.best)); } catch (_) { } }
            Object.assign(TT, { on: 'done', t, end: TRIAL.show, sat: 0, last: { t, k: V.k, better, first, was: old?.t } }); trialGates(); say('Lap time ' + lapTime(t) + (better && !first ? ', a new best!' : '')); for (const [n, h] of [[0, 660], [130, 880], [260, 1100]]) setTimeout(() => chime(h, .3, .2), n);
          }
        }
        if (TT.on === 'run') { TT.t += dt; const past = c === undefined || f >= 0 ? 0 : ((i - c + LN * 1.5) % LN) - LN / 2; if (!TT.miss && past > 4 && past < LN / 4) { TT.miss = true; say('Missed checkpoint ' + (TT.next + 1)); chime(220, .3); } }
      }
    }
  }
  if (TT.on === 'done' && (TT.end -= dt) <= 0) { TT.on = ''; TT.V = null; } if (TT.gapT > 0 && (TT.gapT -= dt) <= 0) TT.gap = '';
  const down = TT.on === 'ready' || TT.on === 'run' && TT.next === TRIAL.n; TT.bar = clamp(TT.bar + (down ? dt : -dt) * (calm ? 99 : 2.5), 0, 1); trialBar.o.visible = TT.bar > 0; trialBar.o.scale.y = Math.max(.01, TT.bar);
  const k = V?.k; if (TT.on === 'run') trialUI('Time trial', lapTime(TT.t), TT.miss ? 'Go back to checkpoint ' + (TT.next + 1) : TT.next < TRIAL.n ? 'Checkpoint ' + (TT.next + 1) + ' of ' + TRIAL.n : 'To the finish line', TT.gap || bestText(k), TT.miss);
  else if (TT.on === 'ready') trialUI('Time trial ready', '', 'Cross the line to start', bestText(k)); else if (near0 === 'wait') trialUI('Time trial', '', 'Hold still: ' + Math.ceil(TRIAL.wait - TT.sat), bestText(k)); else if (near0 === 'over') trialUI('Time trial', '', 'Back up behind the line', '');
  else if (TT.on === 'done') { const L = TT.last; trialUI(L.better ? 'New best lap' : 'Lap complete', lapTime(L.t), L.first ? 'First lap in this car' : L.better ? 'Was ' + lapTime(L.was) : lapTime(L.t - L.was).replace(/^0:0?/, '') + ' s off your best', L.better ? '' : bestText(L.k)); } else trialUI();
}
const trialMini = () => { if (TT.on !== 'run') return; const k = MINI.k, { width: W, height: H } = mg.canvas; for (let n = TRIAL.n - 1; n >= TT.next; n--) { const q = LAP[CPS[n]]; mg.beginPath(); mg.arc(W / 2 + (q.x - me.x) * k, H / 2 + (q.z - me.z) * k, n === TT.next ? 10 : 7, 0, 7); mg.fillStyle = n === TT.next ? '#ffc21a' : '#fff'; mg.fill(); mg.strokeStyle = '#17191d'; mg.lineWidth = 3; mg.stroke(); } }; // checkpoints still to come

