
// ---------- what you can hear: a listener on you, facing the way the camera does, and an engine for each of the nearest vehicles ----------
const EARS = { voices: 12, far: 80, near: 9, engine: .15, road: 2.5, inside: .5 }; // engines at once, metres they carry, metres at which they've halved, how loud, how much of the street you hear from inside a car
const putAt = (o, x, y, z) => { if (o.positionX) { const t = ac.currentTime; o.positionX.setTargetAtTime(x, t, .02); o.positionY.setTargetAtTime(y, t, .02); o.positionZ.setTargetAtTime(z, t, .02); } else o.setPosition(x, y, z); };
const speaker = (x, y, z) => { const p = ac.createPanner(); p.panningModel = 'equalpower'; p.rolloffFactor = 0; if (p.positionX) { p.positionX.value = x; p.positionY.value = y; p.positionZ.value = z; } else p.setPosition(x, y, z); return p; }; // direction only: loudness is worked out here, so it can fade right out
const heardAt = (x, z, y = 1) => { if (!ac) return null; const p = speaker(x, y, z); p.connect(out); return p; }; // somewhere to send a one-off sound so it comes from a place in the world
let voices = null, street, pickAt = 0; const facing = new V3();
const makeVoice = () => {
  const o = ac.createOscillator(), o2 = ac.createOscillator(), f = ac.createBiquadFilter(), g = ac.createGain(), s = ac.createBufferSource(), sf = ac.createBiquadFilter(), sg = ac.createGain(), all = ac.createGain(), p = speaker(0, 0, 0);
  o.type = 'sawtooth'; o2.type = 'square'; f.type = 'lowpass'; s.buffer = hush; s.loop = true; sf.type = 'bandpass'; sf.frequency.value = 750; sf.Q.value = .6; g.gain.value = sg.gain.value = all.gain.value = 0;
  o.connect(f); o2.connect(f); f.connect(g).connect(all); s.connect(sf).connect(sg).connect(all); all.connect(p).connect(street); o.start(); o2.start(); s.start(0, Math.random() * 3); return { c: null, o, o2, f, g, s, sf, sg, all, p, rest: 0, d: 0, dv: 0, gas: 0, v: 0 };
};
const pace = c => (c.v?.isVector3 ? Math.hypot(c.v.x, c.v.z) : Math.abs(c.v)) || 0; // traffic keeps a number, a driven vehicle a direction too
const hear = dt => {
  if (!ac || !(dt > 0)) return; const t = ac.currentTime, L = ac.listener, ex = ed.on ? cam.position.x : me.x, ey = ed.on ? cam.position.y : me.y + 1.6, ez = ed.on ? cam.position.z : me.z; if (!Number.isFinite(ex + ey + ez)) return;
  facing.set(0, 0, -1).applyQuaternion(cam.quaternion); let fx = facing.x, fz = facing.z; const n = Math.hypot(fx, fz); if (n > .05) { fx /= n; fz /= n; } else { fx = -Math.sin(me.yaw); fz = -Math.cos(me.yaw); }
  putAt(L, ex, ey, ez); if (L.forwardX) { L.forwardX.setTargetAtTime(fx, t, .02); L.forwardZ.setTargetAtTime(fz, t, .02); L.forwardY.value = 0; } else L.setOrientation(fx, 0, fz, 0, 1, 0);
  if (!voices) { street = ac.createDynamicsCompressor(); street.threshold.value = -22; street.ratio.value = 5; street.connect(out); voices = Array.from({ length: EARS.voices }, makeVoice); }
  const away = c => Math.hypot(c.x - ex, 1 - ey, c.z - ez), silent = ed.on && ed.frozen || !me.on;
  if ((pickAt -= dt) < 0) { // hand the voices to the nearest vehicles; whoever has one keeps it unless they're clearly further off
    pickAt = .15; const held = new Map(voices.filter(v => v.c).map(v => [v.c, v])), want = new Set([...cars, ...mates.filter(m => m.car).map(m => m.car)].map(c => [away(c) - (held.has(c) ? 5 : 0) - (c.mate ? 15 : 0), c]).filter(q => q[0] < EARS.far).sort((a, b) => a[0] - b[0]).slice(0, EARS.voices).map(q => q[1]));
    for (const v of voices) if (v.c && !want.has(v.c)) { v.c = null; v.rest = .25; v.all.gain.setTargetAtTime(0, t, .05); }
    for (const c of want) if (!held.has(c)) { const v = voices.find(v => !v.c && v.rest <= 0); if (!v) break; Object.assign(v, { c, d: away(c), dv: 0, gas: 0, v: pace(c), fresh: true }); }
  }
  const within = me.car && !ed.on ? me.third ? .75 : EARS.inside : 1;
  for (const v of voices) {
    v.rest -= dt; const c = v.c; if (!c) continue; const d = away(c), sp = pace(c), jump = !(Math.abs(d - v.d) <= 12); if (jump) { v.c = null; v.rest = .25; v.all.gain.setTargetAtTime(0, t, .02); continue; } // it has been moved elsewhere in town
    v.dv = lerp(v.dv, (d - v.d) / dt, 1 - Math.exp(-dt * 12)); v.d = d; v.gas = lerp(v.gas, clamp((sp - v.v) / dt / 2.5, 0, 1), 1 - Math.exp(-dt * 5)); v.v = sp;
    const k = v.fresh ? .001 : .07, bend = 343 / (343 + clamp(v.dv, -80, 80)), hz = note(c.k, sp) * (c.max || 1) * bend, dull = within / (1 + d / 45), big = c.k === 2 ? 1.7 : c.k === 1 ? 1.25 : c.k > 2 ? 1.35 : 1; // the pitch bends as it passes; distance and glass take the top off
    v.o.frequency.setTargetAtTime(hz, t, k); v.o2.frequency.setTargetAtTime(hz / 2, t, k); v.f.frequency.setTargetAtTime(((c.k > 2 ? 700 : 460) + v.gas * (c.k > 2 ? 900 : 420) + sp * 16) * dull, t, k); v.g.gain.setTargetAtTime(EARS.engine * big * (.55 + v.gas * .6 + Math.min(.3, sp * .03)), t, k);
    v.sf.frequency.setTargetAtTime((420 + sp * 45) * bend * dull, t, k); v.sg.gain.setTargetAtTime(EARS.road * big * Math.min(1.4, (sp / 10) ** 1.5), t, k); // tyres on tarmac
    if (v.fresh) { v.p.positionX ? (v.p.positionX.cancelScheduledValues(t), v.p.positionX.setValueAtTime(c.x, t), v.p.positionY.setValueAtTime(1, t), v.p.positionZ.cancelScheduledValues(t), v.p.positionZ.setValueAtTime(c.z, t)) : putAt(v.p, c.x, 1, c.z); v.fresh = false; } else putAt(v.p, c.x, 1, c.z);
    v.all.gain.setTargetAtTime(silent ? 0 : within * EARS.near / (EARS.near + Math.max(0, d - 2)) * (1 - smooth(EARS.far * .55, EARS.far, d)), t, .06);
  }
};
document.addEventListener('visibilitychange', () => { if (ac?.suspend) document.hidden ? ac.suspend() : ac.resume(); }); // no engines droning on while you're in another tab
