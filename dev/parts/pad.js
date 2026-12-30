// ---------- game controllers (Xbox, PlayStation and anything else the computer sees as a standard one) ----------
const PAD = { dead: .16, look: [2.9, 1.9], curve: 1.8, steer: 1.5, buzz: 1 }; // stick movement ignored round the middle; fastest turn, sideways and up and down (radians a second); how gentle small movements are, looking and steering; vibration, 0 for none
const pad = { on: false, i: -1, was: [], menu: null, nav: 0, shake: 0, ps: false, focus: () => document.hasFocus() };
const PADN = [['A', '✕'], ['B', '○'], ['X', '□'], ['Y', '△'], ['LB', 'L1'], ['RB', 'R1'], ['LT', 'L2'], ['RT', 'R2'], ['View', 'Create'], ['Menu', 'Options']], padName = i => PADN[i][pad.ps ? 1 : 0];
const mapBtn = () => pad.touch ? 17 : 9; // the map: clicking the touchpad on a PlayStation controller (17), or the Menu button on one without a touchpad
const padStick = (x, y, curve) => { const m = Math.hypot(x, y); if (m < PAD.dead) return [0, 0]; const k = Math.pow(Math.min(1, (m - PAD.dead) / (.96 - PAD.dead)), curve) / m; return [x * k, y * k]; };
const padHelp = () => { // the title screen shows the controls for whatever you're holding
  const d = $('keys'); pad.keysWere ??= d.innerHTML; const N = padName, rows = [['Left stick', 'Walk, push right over to run'], ['Right stick', 'Look around'], [N(0), 'Jump (dodge in a fight)'], [N(3), 'Steal a car, get out, use the lift'], ['In a car', `${N(7)} go, ${N(6)} brake, ${N(0)} handbrake, ${N(1)} horn, ${N(4)} repair, hold ${N(5)} to restart a lap`], [N(7), 'Punch, three in a row for a combo'], [N(6), 'Hold to lock on to someone'], [N(2), 'Third person'], [pad.touch ? 'Touchpad click' : N(9), 'Map, with quick travel'], ['D-pad', 'Up and down for volume, left to fly, right for options']];
  d.innerHTML = pad.on ? rows.map(([a, b]) => `<dt>${a}</dt><dd>${b}</dd>`).join('') : pad.keysWere;
};
const padMode = v => { if (pad.on === v) return; pad.on = v; document.body.classList.toggle('pad', v); if (!v) padRest(); padHelp(); hintWas = null; };
const padRest = () => { regrid.pad = false; // let go of everything
  stick.x = stick.y = 0; for (const k of ['Space', 'KeyC']) if (pad['k' + k]) { keys[k] = false; pad['k' + k] = false; } if (lk.on === 'pad') lockHold(null); padPick(null);
};
const padKey = (k, v) => { if (v) { keys[k] = true; pad['k' + k] = true; } else if (pad['k' + k]) { keys[k] = false; pad['k' + k] = false; } };
const padPick = e => { if (pad.pick === e) return; pad.pick?.classList.remove('padsel'); pad.pick = e; e?.classList.add('padsel'); e?.scrollIntoView?.({ block: 'nearest' }); };
// menus: the title screen, the map, Play together and the options. Whichever is open, the stick or D-pad moves between its buttons
const padMenu = () => optsOpen() ? $('opts') : lapV.on ? $('lapask').hidden ? $('laps') : $('lapask') : !$('intro').hidden ? $('intro') : !$('map').hidden ? $('map') : $('netbox') && !$('netbox').hidden ? $('netbox') : null;
const padMove = (box, dx, dy) => {
  const l = [...box.querySelectorAll('button,#opts input')].filter(b => !b.disabled && b.getClientRects().length), mid = e => { const r = e.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }; if (!l.length) return padPick(null);
  if (!l.includes(pad.pick)) { let first = l[0]; if (box.id === 'map') { const q = l.filter(b => b.parentNode.id === 'mapbox'), at = [mx(me.x), mz(me.z)], r = $('mapbox').getBoundingClientRect(), d = b => { const [x, y] = mid(b); return Math.hypot(x - r.left - at[0] / M.W * r.width, y - r.top - at[1] / M.H * r.height); }; first = q.sort((a, b) => d(a) - d(b))[0] || first; } if (box.id === 'netbox') first = l.find(b => b.id !== 'netx') || first; if (box.id === 'opts') first = $('vol'); if (box.id === 'laps') first = $('lapx'); if (box.id === 'lapask') first = $('asky'); return padPick(first); }
  if (box.id === 'laps') { if (dx) lapTurn(dx); else if (dy && !$('lapsend').hidden) padPick(pad.pick === $('lapsend') ? $('lapx') : $('lapsend')); return; } // left and right go through the vehicles
  if (box.id === 'opts') { if (dx && pad.pick.type === 'range') optNudge(pad.pick, dx); else if (dy) padPick(l[clamp(l.indexOf(pad.pick) + dy, 0, l.length - 1)]); return; } // a list, with left and right moving a slider
  if (!dx && !dy) return; const [x, y] = mid(pad.pick); let best = null, far = 1e9; for (const b of l) { if (b === pad.pick) continue; const [u, v] = mid(b), on = (u - x) * dx + (v - y) * dy, off = Math.abs((u - x) * dy) + Math.abs((v - y) * dx); if (on < 4) continue; const d = on + off * 2; if (d < far) { far = d; best = b; } } if (best) padPick(best);
};
const buzz = (g, k, ms) => { if (PAD.buzz && k > .02) g.vibrationActuator?.playEffect?.('dual-rumble', { duration: ms, strongMagnitude: Math.min(1, k * PAD.buzz), weakMagnitude: Math.min(1, k * .7 * PAD.buzz) })?.catch?.(() => { }); };
const padTick = dt => {
  const l = navigator.getGamepads ? [...navigator.getGamepads()].filter(g => g && g.connected && g.buttons.length >= 10 && g.axes.length >= 4) : [];
  if (!l.length || !pad.focus() || ed.on) { if (pad.live) { pad.live = false; padRest(); } if (!l.length) padMode(false); pad.was = []; return; } pad.live = true;
  const val = (g, i) => { const b = g.buttons[i]; return b ? b.value || (b.pressed ? 1 : 0) : 0; }, busy = g => g.buttons.some((_, i) => val(g, i) > .4) || Math.hypot(g.axes[0], g.axes[1]) > .35 || Math.hypot(g.axes[2], g.axes[3]) > .35;
  const used = l.find(busy); if (used && (!pad.on || used.index !== pad.i)) { pad.i = used.index; pad.ps = /054c|playstation|dualsense|dualshock/i.test(used.id) || /^wireless controller/i.test(used.id); pad.touch = pad.ps && used.buttons.length > 17; pad.on = false; padMode(true); ac?.resume?.(); }
  const g = l.find(g => g.index === pad.i); if (!g || !pad.on) return;
  const now = g.buttons.map((_, i) => val(g, i) > (pad.was[i] ? .3 : .5)), hit = i => now[i] && !pad.was[i], box = padMenu(), fresh = box !== pad.menu; pad.menu = box;
  const [lx, ly] = padStick(g.axes[0], g.axes[1], 1);
  if (box) {
    if (fresh) { padRest(); padPick(null); pad.nav = .25; } if (!pad.pick || !box.contains(pad.pick) || pad.pick.disabled || !pad.pick.getClientRects().length) padMove(box, 0, 0);
    const dx = now[15] || lx > .6 ? 1 : now[14] || lx < -.6 ? -1 : 0, dy = now[13] || ly > .6 ? 1 : now[12] || ly < -.6 ? -1 : 0; if (!dx && !dy) pad.nav = 0; else if ((pad.nav -= dt) <= 0) { pad.nav = pad.held ? .14 : .32; padMove(box, Math.abs(lx) >= Math.abs(ly) || now[14] || now[15] ? dx : 0, Math.abs(lx) >= Math.abs(ly) && !now[12] && !now[13] ? 0 : dy); } pad.held = !!(dx || dy);
    if (!fresh && hit(0)) { const b = pad.pick; b?.click(); if (padMenu() !== box) padPick(null); } else if (box.id === 'map' && (hit(1) || hit(mapBtn()))) map(false); else if (box.id === 'netbox' && (hit(1) || hit(8))) $('netx').click(); else if (box.id === 'opts' && hit(1)) options(false); else if (box.id === 'laps' && hit(1)) lapClose(); else if (box.id === 'lapask' && hit(1)) askClose();
    pad.was = now; if (padMenu() !== box) { padPick(null); pad.wait = true; } return;
  }
  if (fresh) padPick(null); if (pad.wait) { if (now.some(Boolean)) { pad.was = now; return; } pad.wait = false; } // the button that closed the menu does nothing else
  if (!me.on) { pad.was = now; return; }
  const driving = me.car && !me.act && !me.pas, riding = me.car && !me.act && me.pas, rt = val(g, 7), lt = val(g, 6);
  if (driving) { const s = Math.abs(lx); stick.x = Math.sign(lx) * Math.pow(s, PAD.steer); stick.y = -((rt > .04 ? rt : 0) - (lt > .04 ? lt : 0)) / 1.2; } else { stick.x = lx; stick.y = ly; }
  const [rx, ry] = padStick(g.axes[2], g.axes[3], PAD.curve); if (rx || ry) look(rx * PAD.look[0] * dt / .0021, ry * PAD.look[1] * dt / .0021, .0021);
  if (me.car || me.act) { if (lk.on === 'pad') lockHold(null); padKey('KeyC', false); padKey('Space', !!driving && now[0]); if (hit(1) && me.car) honk(0); if (hit(4) && driving) repair(); }
  else if (me.fly) { padKey('Space', now[0] || now[7]); padKey('KeyC', now[1] || now[6]); }
  else { padKey('Space', false); padKey('KeyC', false); if (hit(0) || hit(1)) hop(); if (hit(7) || hit(5)) attack(); if (now[6] && lk.on !== 'pad' && !lk.on && hit(6)) lockHold('pad'); else if (!now[6] && lk.on === 'pad') lockHold(null); }
  regrid.pad = now[5] && !!regrid.ok; if (hit(3)) doUse(); if (hit(2)) person(); if (hit(mapBtn())) map(true); if (hit(8)) $('bnet')?.click(); if (hit(12)) louder(.1); if (hit(13)) louder(-.1); if (hit(14)) fly(); if (hit(15)) options(true);
  const k = me.shake || 0; if (k > pad.shake + .008) buzz(g, clamp(k * 2.4, .12, 1), 90 + k * 500); pad.shake = k; if (me.rag && !pad.rag) buzz(g, .8, 260); pad.rag = !!me.rag;
  pad.was = now;
};
for (const n of ['keydown', 'mousedown', 'wheel', 'touchstart']) addEventListener(n, () => padMode(false), { capture: true, passive: true }); addEventListener('mousemove', e => { if (pad.on && Math.hypot(e.movementX, e.movementY) > 3) padMode(false); }, true);
addEventListener('gamepadconnected', e => { pad.ps = /054c|playstation|dualsense|dualshock/i.test(e.gamepad.id) || /^wireless controller/i.test(e.gamepad.id); if (me.on) say('Controller connected'); }); addEventListener('gamepaddisconnected', () => { if (me.on) say('Controller disconnected'); });
// ---------- keeping a shared world going while its window is minimised or covered: Windows stops asking for pictures, so run without drawing any ----------
let drawnAt = 0, blind = false;
setInterval(() => { const now = performance.now(); if (!net.role || now - drawnAt < 200) return; let t = clamp((now - last) / 1000, 0, .25); last = now; blind = true; try { while (t > .001) { const d = Math.min(t, .05); tick(d); t -= d; } } finally { blind = false; } }, 33);
