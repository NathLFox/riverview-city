// ---------- options: volume, time of day and field of view, in a panel under the clock ----------
const optsOpen = () => !$('opts').hidden, optTime = () => { $('timep').textContent = $('ct').textContent; if (!$('time').matches(':active')) $('time').value = hour; $('time').disabled = $('bstill').disabled = net.guest; $('timeh').hidden = !net.guest; $('bstill').textContent = timeStill() ? 'Frozen' : 'Freeze'; $('bstill').setAttribute('aria-pressed', timeStill()); };
let timeHeld = false; const timeStill = () => net.guest ? !!net.still : timeHeld; // the clock stopped with the Freeze button; the host's button counts for everyone. The slider and the [ and ] keys still move it
let optLock = false; // was the mouse steering the view when it opened?
const options = (v = !optsOpen(), back = true) => {
  if (v === optsOpen()) return; $('opts').hidden = !v; $('bopt').setAttribute('aria-expanded', v); $('clock').setAttribute('aria-expanded', v);
  if (v) { optLock = me.lock; document.exitPointerLock?.(); map(false); if ($('netbox')) $('netbox').hidden = true; optTime(); volUI(); }
  else { document.activeElement?.blur(); if (back && optLock && me.on && !ed.on && !isTouch && !pad.on) grab(); }
};
for (const id of ['bopt', 'clock']) $(id).onclick = e => { e.currentTarget.blur(); options(); }; $('optx').onclick = () => options(false); $('bstill').onclick = () => { if (net.guest) return; timeHeld = !timeHeld; optTime(); };
$('view').addEventListener('pointerdown', () => options(false, false)); $('bnet')?.addEventListener('click', () => options(false, false));
addEventListener('keydown', e => { // before the rest of the game hears it
  if (optsOpen() && e.code === 'Escape') { options(false, false); e.stopImmediatePropagation(); return; }
  if (e.code !== 'KeyO' || !me.on || ed.on || e.repeat || e.ctrlKey || e.metaKey || e.altKey || !$('map').hidden || e.target.tagName === 'INPUT' && e.target.type !== 'range') return; options(); e.stopImmediatePropagation();
}, true);
// field of view, top to bottom in degrees, one for each view and remembered for next time. Speed widens it on top of this
const FOV = { was: 70, least: 50, most: 100, wide: 125 }, fovs = {}; // what the game was built round; the sliders' ends; as wide as it ever gets with speed added
for (const k of ['fov1', 'fov3']) {
  let v = NaN; try { v = parseFloat(localStorage.getItem('rv-' + k)); } catch (_) { } fovs[k] = v >= FOV.least && v <= FOV.most ? v : FOV.was;
  const show = () => { $(k).value = fovs[k]; $(k + 'p').textContent = fovs[k] + '°'; $(k).setAttribute('aria-valuetext', fovs[k] + ' degrees'); }; show();
  $(k).oninput = e => { fovs[k] = clamp(Math.round(+e.target.value), FOV.least, FOV.most); try { localStorage.setItem('rv-' + k, fovs[k]); } catch (_) { } show(); };
}
let fovView = null; // which view it was last frame: changing view jumps straight to the other one's setting instead of zooming there
const fovNow = more => { const k = me.third ? 'fov3' : 'fov1'; if (fovView && fovView !== k) { cam.fov += fovs[k] - fovs[fovView]; lens(); } fovView = k; return Math.min(FOV.wide, fovs[k] + (cam.aspect < 1 ? 12 : 0) + more); };
const lens = () => { cam.updateProjectionMatrix(); glowM.uniforms.H.value = innerHeight * ratio * .9 * Math.tan(FOV.was * PI / 360) / Math.tan(cam.fov * PI / 360); }; // lamp glows are sized in pixels, so they follow the view
const optNudge = (el, d) => { el.value = el.id === 'time' ? (hour + d * .5 + 24) % 24 : +el.value + d * 5; el.dispatchEvent(new Event('input')); optTime(); }; // a controller moving a slider

