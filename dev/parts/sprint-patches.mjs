// sprinting and stamina (sprint.js), both cities. Run by p36.mjs after cover-patches. HTML parts are here too
import fs from 'node:fs';
export default fix => {
  fix('// ---------- third person ----------\n', fs.readFileSync('dev/parts/sprint.js', 'utf8') + '\n// ---------- third person ----------\n');
  fix('  if (!blind) padTick(dt);', '  if (!blind) padTick(dt); sprintTick(dt);');
  fix("Math.hypot(stick.x, stick.y) > .95, sp = me.fly ? (run ? 110 : 34) : lerp(run ? GAIT.run : GAIT.walk,", "Math.hypot(stick.x, stick.y) > .95 || stam.on, sp = me.fly ? (run ? 110 : 34) : lerp(run ? GAIT.run * (stam.on ? STAM.faster : 1) : GAIT.walk,");
  fix('LOCK.step, lk.box) * Math.min(1, L / .9), hd', 'LOCK.step, lk.box) * (stam.on ? 1 : Math.min(1, L / .9)), hd'); // flat out however far over the stick is
  fix('v / 26) : run * .17 +', 'v / 26) : run * .17 + SPRINT.lean * (Gt.w || 0) +'); fix('lerp(P.tilt, run * .17 +', 'lerp(P.tilt, run * .17 + SPRINT.lean * (Gt.w || 0) +');
  fix('fovNow(!calm ? 6 * smooth(3.5, 6, v) : 0)', 'fovNow(!calm ? 6 * smooth(3.5, 6, v) + 4 * (me.gait.w || 0) : 0)');
  fix("if (hit(0) || hit(1)) hop(); if (hit(7)) attack();", "if (hit(0) || hit(1)) hop(); if (hit(10)) sprintKey(); if (hit(7)) attack();");
  fix("if (e.code === 'KeyQ') coverKey();", "if (e.code === 'KeyQ') coverKey(); if (e.code === 'KeyC' && !e.repeat) sprintKey();");
  fix("['Left stick', 'Walk, push right over to run']", "['Left stick', 'Walk, push right over to run, click in to sprint']");
  fix("prompt('cover', 5, 'Q',", "prompt('dash', 5, 'C', isTouch && !pad.on && !stam.spent && sprintCan() && (stam.on || Math.hypot(me.vx, me.vz) > 3) ? stam.on ? 'Stop Sprinting' : 'Sprint' : ''); prompt('cover', 5, 'Q',"); // only a touch screen needs a button for it
  fix("$('cover').onclick = () => coverKey();", "$('cover').onclick = () => coverKey(); $('dash').addEventListener('pointerdown', e => { e.preventDefault(); sprintKey(); });");
  fix("if (cvr.on && (cvr.st === 'in' ||", "if (me.gait?.sprint) s.dh = 1; if (cvr.on && (cvr.st === 'in' ||"); fix('m.cv = s.cv || 0;', 'm.cv = s.cv || 0; if (m.gait) m.gait.sprint = !!s.dh;');
  fix('self.riverview = { ', 'self.riverview = { STAM, stam, sprintKey, SPRINT, ');
  let h = fs.readFileSync('index.html', 'utf8'); const put = (a, b) => { if (h.includes(b)) return; if (h.split(a).length !== 2) throw Error('index.html: ' + a); h = h.replace(a, () => b); };
  put('#hurt{position:fixed', '#stam{position:fixed;left:50%;bottom:16px;transform:translateX(-50%);width:220px;padding:11px 18px 13px;font:600 17px/1 "Barlow Condensed","Arial Narrow",Arial;text-align:center;pointer-events:none}#stam span{display:block;height:6px;margin-top:7px;border-radius:3px;background:#4a4d53;overflow:hidden}#stam i{display:block;height:100%;width:100%;background:#f3f1ea}@media(max-width:640px){#stam{bottom:auto;top:128px;width:150px;padding:8px 12px 10px;font-size:15px}}\n#hurt{position:fixed');
  put('<div id="trial" class="plate"', '<div id="stam" class="plate" hidden>Stamina<span><i id="sti"></i></span></div>\n<div id="trial" class="plate"');
  put('<button id="cover" hidden></button>', '<button id="dash" hidden></button><button id="cover" hidden></button>');
  put('<dt>E</dt><dd>Steal a car', '<dt>C</dt><dd>Sprint while you\'re moving, and again to stop</dd><dt>E</dt><dd>Steal a car'); fs.writeFileSync('index.html', h);
};
