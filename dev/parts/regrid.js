// ---------- start the lap again: hold T (or RB, or the button) and you and your car are back on the grid, mended, with the clock at nothing ----------
const REGRID = { hold: .4, spots: [2, 3, 1, 4, 0], near: 30, far: 150 }; // seconds to hold it, so a slip doesn't cost you a lap; P3, then the next ones if somebody is standing in it; how close to the track counts, and how far from it if you've been driving here
const regrid = { key: false, pad: false, t: 0, V: null, ok: null, look: 0 }; // V: the car you were last driving on the track
const gridAt = (k, V) => { const q = lapAt(-4 - k * 4), o = k % 2 ? -2.3 : 2.3, u = -V.len / 2 - .35; return [q.x + q.fx * u + q.fz * o, q.z + q.fz * u - q.fx * o, q.fx, q.fz]; }; // nose just behind the painted line
const offTrack = V => { let b = 1e9; for (let i = 0; i < LN; i += 3) b = Math.min(b, Math.hypot(LAP[i].x - V.x, LAP[i].z - V.z)); return b; };
const regridCar = () => { // which car would come back with you, if any
  if (!me.on || ed.on || fade || me.pas || me.fly || lapV.on || !$('map').hidden) return null; const near = V => V && (offTrack(V) < REGRID.near || V === regrid.V && offTrack(V) < REGRID.far) ? V : null;
  if (me.car) return TT.on === 'run' || TT.on === 'ready' ? me.car : near(me.car);
  const W = regrid.V; if (!W) return null; const V = left.includes(W) || loose.includes(W) ? W : netV.get(uidOf(W)); return V && !mates.some(m => m.car && (m.car === V || uidOf(m.car) === uidOf(V))) && Math.hypot(V.x - me.x, V.z - me.z) < REGRID.far && offTrack(V) < REGRID.far ? V : null; // thrown out, or got out to look at the damage
};
const regridGo = () => {
  const V = regridCar(); if (!V) return false; if (me.act) endAct(); ragEnd(); fightOff();
  if (me.car !== V) { if (me.car) return false; const i = loose.indexOf(V); if (i >= 0) { loose.splice(i, 1); left.push(V); } if (left.includes(V)) { if (V.b) unsolid(V.b); V.b = null; left.splice(left.indexOf(V), 1); V.wreck = V.twin = false; V._vb = null; me.car = V; hero.visible = false; Object.assign(me, { vx: 0, vy: 0, vz: 0, boom: 0, looked: -9, jump: null }); } else getIn({ V, from: 'net' }); }
  const busy = q => [...loose, ...left, ...netV.values(), ...mates.filter(m => m.car && !m.pas).map(m => m.car)].some(o => o !== V && Math.hypot(o.x - q[0], o.z - q[1]) < (o.len + V.len) / 2 + .6) || [...peds, ...mates.filter(m => !m.car)].some(o => Math.hypot(o.x - q[0], o.z - q[1]) < V.len / 2 + .8);
  setDown(V, REGRID.spots.map(k => gridAt(k, V)).find(q => !busy(q)) || gridAt(2, V)); if (hurtCar(V)) repair(); driveUI(); me.boom = 0; V.om = 0;
  Object.assign(TT, { on: 'ready', V, t: 0, sat: 0, next: 0, i: 0, miss: false, splits: [], gap: '', gapT: 0, why: '', nose: null }); trialGates(); trialBar.set('ready'); chime(660); say('Back on the grid'); return true;
};
const regridTick = dt => {
  if (me.car && !me.pas && (TT.on === 'run' || TT.on === 'ready')) regrid.V = me.car; if ((regrid.look -= dt) <= 0) { regrid.look = .2; regrid.ok = regridCar(); }
  const held = regrid.key || regrid.pad; if (!held) regrid.t = 0; else if (regrid.t >= 0 && regridCar()) { regrid.t += dt; if (regrid.t >= REGRID.hold) { regridGo(); regrid.t = -1; } } // once each time you hold it
  const b = $('regrid'), on = !!regrid.ok; if (b.hidden === on) b.hidden = !on; if (!on) return; const s = 'Restart lap' + (isTouch && !pad.on ? '' : '  hold ' + (pad.on ? padName(5) : 'T')), f = Math.round(clamp(regrid.t / REGRID.hold, 0, 1) * 100) + '%'; if (b.textContent !== s) b.textContent = s; if (b.style.getPropertyValue('--f') !== f) b.style.setProperty('--f', f);
};
$('regrid').onclick = e => { regridGo(); e.target.blur(); };
addEventListener('keydown', e => { if (e.code === 'KeyT' && !e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey && e.target.type !== 'text' && !(e.target.tagName === 'INPUT' && e.target.type !== 'range')) regrid.key = true; }); addEventListener('keyup', e => { if (e.code === 'KeyT') regrid.key = false; }); addEventListener('blur', () => { regrid.key = false; });

