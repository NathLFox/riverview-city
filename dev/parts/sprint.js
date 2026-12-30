// ---------- sprinting (click the left stick, or C): faster than a run for as long as your stamina lasts. How it looks is SPRINT in walk.js ----------
const STAM = { faster: 1.2, lasts: 8, wait: 1, refill: 10, again: .25, show: 1 }; // how much faster than a run; seconds of sprinting in a full bar; seconds after you stop before it starts to fill, and to fill from empty; if you run it right down, how full it must be before you can sprint again; seconds the bar stays up once it's full
const stam = { k: 1, on: false, spent: false, idle: 9, slack: 0, full: 9, was: '' };
const sprintCan = () => me.on && !ed.on && !me.fly && !me.car && !me.act && !me.rag && !me.hurt && !cvr.on && !fi.m && !fi.slip && !lk.p && lk.on !== 'pad' && !fade;
const sprintKey = () => { if (stam.on) stam.on = false; else if (sprintCan() && !stam.spent && stam.k > .02) { stam.on = true; stam.slack = 0; } };
const sprintTick = dt => { // every moment, whatever you're doing, so it fills while you drive too
  const L = Math.hypot((keys.KeyW || keys.ArrowUp ? 1 : 0) - (keys.KeyS || keys.ArrowDown ? 1 : 0) - stick.y, (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0) + stick.x), moving = Math.hypot(me.vx || 0, me.vz || 0) > 2;
  if (stam.on) { stam.slack = L < .5 ? stam.slack + dt : 0; if (!sprintCan() || stam.slack > .3) stam.on = false; } // let go of the stick and you stop. A moment's grace, as clicking it in can knock it
  if (stam.on && moving) { stam.idle = 0; stam.k -= dt / STAM.lasts; if (stam.k <= 0) { stam.k = 0; stam.on = false; stam.spent = true; } } else if ((stam.idle += dt) > STAM.wait) stam.k = Math.min(1, stam.k + dt / STAM.refill); if (stam.k >= STAM.again) stam.spent = false;
  if (me.gait) me.gait.sprint = stam.on && moving || cvr.on && cvr.dash && !cvr.slide; stam.full = stam.k < 1 || stam.on ? 0 : stam.full + dt;
  const show = me.on && !me.car && !ed.on && stam.full < STAM.show, sig = show ? Math.round(stam.k * 200) + (stam.spent ? 's' : '') : ''; if (sig !== stam.was) { stam.was = sig; $('stam').hidden = !show; if (show) { $('sti').style.width = stam.k * 100 + '%'; $('sti').style.background = stam.spent ? '#c9222a' : ''; } }
};
