// car alarms belong to the car they're going off in: they fade with distance and go where it goes. Run by p36.mjs
export default (fix) => {
  fix("if (!isF1(o.k) && Math.random() < .4) alarm(heardAt(o.x, o.z)); const V = makeRide(o.k, o.c, o.x, o.z, o.ry);", "const ring = !isF1(o.k) && Math.random() < .4, V = makeRide(o.k, o.c, o.x, o.z, o.ry); if (ring) alarm(V);");
  fix("alarm(heardAt(V.x, V.z));", "alarm(car);");
  fix("if (b.owner && Math.random() < .3) alarm(); }", "if (b.owner && !b.owner.g && !isF1(b.owner.k) && Math.random() < .3) alarm(Number.isFinite(b.owner.x + b.owner.z) ? b.owner : { x, z }); }");
  fix("const alarm = to => { if (!ac) return; const t = ac.currentTime, o = ac.createOscillator(), g = ac.createGain();", `const ALARM = { far: 90, near: 9 }, alarms = []; // metres they carry, metres at which they've halved
const alarmLoud = c => { const ex = ed.on ? cam.position.x : me.x, ey = ed.on ? cam.position.y : me.y + 1.6, ez = ed.on ? cam.position.z : me.z, d = Math.hypot(c.x - ex, (c.y || 0) + 1 - ey, c.z - ez), own = c === me.car; return !Number.isFinite(d) || ed.on && ed.frozen ? 0 : (own || !me.car || ed.on ? 1 : me.third ? .75 : EARS.inside) * ALARM.near / (ALARM.near + Math.max(0, d - 2)) * (1 - smooth(ALARM.far * .55, ALARM.far, d)); };
const alarmAt = c => c === me.car && !ed.on ? [me.x - Math.sin(cam.rotation.y) * 2, me.z - Math.cos(cam.rotation.y) * 2] : [c.x, c.z]; // in the car with it: straight ahead, or it lands in one ear
const hearAlarms = t => { for (let i = alarms.length; i--;) { const a = alarms[i]; if (t > a.end) { alarms.splice(i, 1); a.p.disconnect(); continue; } a.all.gain.setTargetAtTime(alarmLoud(a.c), t, .06); const [x, z] = alarmAt(a.c); if (Number.isFinite(x + z)) putAt(a.p, x, 1, z); } };
const alarm = c => { if (!ac || alarms.some(a => a.c === c)) return; const t = ac.currentTime, o = ac.createOscillator(), g = ac.createGain(), all = ac.createGain(), [x, z] = alarmAt(c), p = speaker(x, 1, z); all.gain.value = alarmLoud(c); alarms.push({ c, all, p, end: t + 5.8 });`);
  fix("o.connect(g).connect(to || out); o.start(t); o.stop(t + 5.7); };", "o.connect(g).connect(all).connect(p).connect(out); o.start(t); o.stop(t + 5.7); };");
  fix("const hear = dt => {\n  if (!ac || !(dt > 0)) return; const t = ac.currentTime,", "const hear = dt => {\n  if (!ac || !(dt > 0)) return; hearAlarms(ac.currentTime); const t = ac.currentTime,");
  fix("self.riverview = {", "self.riverview = { alarm, alarms, ALARM,");
};
