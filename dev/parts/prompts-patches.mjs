// every button prompt to the left of the small map, with the user's controller button pictures (2026-12-29)
import fs from 'node:fs';
export default fix => {
  fix('const repairUI = () => {', fs.readFileSync('dev/parts/padpics.js', 'utf8') + fs.readFileSync('dev/parts/prompts.js', 'utf8') + 'const repairUI = () => {');
  fix("b.hidden = !on; if (!on) return; const s = 'Repair' + (isTouch && !pad.on ? '' : '  ' + (pad.on ? padName(4) : 'R')), ok = !hurtCar(V); if (b.textContent !== s) b.textContent = s; if (b.disabled !== ok) b.disabled = ok; };", "prompt('repair', 4, 'R', on && 'Repair'); if (!on) return; const ok = !hurtCar(V); if (b.disabled !== ok) b.disabled = ok; };");
  fix("if (b.hidden === on) b.hidden = !on; if (!on) return; const s = 'Restart lap' + (isTouch && !pad.on ? '' : '  hold ' + (pad.on ? padName(5) : 'T')), f = ", "prompt('regrid', 5, 'T', on && (isTouch && !pad.on ? 'Restart Lap' : 'Hold to Restart Lap')); if (!on) return; const f = ");
  fix("'%'; if (b.textContent !== s) b.textContent = s; if (b.style", "'%'; if (b.style");
  fix("const u = fade ? null : use(), s = u && u.s ? (isTouch ? u.s : (pad.on ? padName(3) : 'E') + '  ' + u.s) : ''; if (s !== hintWas) { hintWas = s; $('hint').hidden = !s; $('hint').textContent = s; }", "const u = fade ? null : use(); prompt('hint', 3, 'E', u && u.s); flyPrompts();");
  fix("$('hint').hidden = true; hintWas = '';", "prompt('hint');"); fix("hintWas = ''; $('hint').hidden = true;", "prompt('hint');");
  fix('padHelp(); hintWas = null; };', 'padHelp(); };');
  fix("here = '', hintWas,", "here = '',");
  fix("pad.on ? 'Flying: ' + padName(0) + ' up, ' + padName(1) + ' down' : 'Flying: Space up, C down'", "'Flying'");
  for (const [a, b] of [["'Get out' : 'Bail out'", "'Get Out' : 'Bail Out'"], ["'Get in with '", "'Get In with '"], ["(r.from === 'left' || r.from === 'net' ? 'Drive this ' : 'Steal this ') + SPEC[r.V.k].n", "r.from === 'left' || r.from === 'net' ? 'Drive' : 'Steal'"], ["s: 'Look at the lap times'", "s: 'Look at the Lap Times'"], ["s: 'Take the lift down'", "s: 'Take the Lift Down'"], ["s: 'Take the lift up'", "s: 'Take the Lift Up'"], ["s: 'Catch the metro'", "s: 'Catch the Metro'"], ["s: 'Go outside'", "s: 'Go Outside'"], ["s: 'Go inside'", "s: 'Go Inside'"], ["s: 'Go back to the city'", "s: 'Go Back to the City'"]]) fix(a, b);
  let h = fs.readFileSync('index.html', 'utf8'); const put = (a, b) => { if (h.split(a).length !== 2) throw Error('prompts: ' + a.slice(0, 80)); h = h.replace(a, () => b); }, line = id => { const m = h.match(new RegExp('^#' + id + '\\{position:fixed.*\\n', 'm')); if (!m) throw Error('prompts: #' + id); put(m[0], ''); };
  for (const id of ['hint', 'repair', 'regrid']) line(id);
  put('@media(min-width:641px){.third #hint{bottom:20px}.driving #hint{bottom:92px}}\n', '');
  put('<button id="repair" hidden disabled>Repair</button><button id="regrid" hidden>Restart lap</button>\n<button id="hint" hidden></button>', '<div id="prompts"><button id="hint" hidden></button><button id="repair" hidden disabled></button><button id="regrid" hidden></button><button id="pup" tabindex="-1" hidden></button><button id="pdown" tabindex="-1" hidden></button></div>');
  put('#speed{position:fixed', `#prompts{position:fixed;right:331px;bottom:14px;height:200px;display:flex;flex-direction:column;justify-content:center;align-items:flex-end;pointer-events:none}
#prompts button{pointer-events:auto;display:flex;align-items:center;justify-content:flex-end;gap:12px;min-height:34px;padding:0;background:none;border-radius:4px;color:#fff;font:700 27px/1 "Barlow Condensed","Arial Narrow",Arial,sans-serif;text-align:right;white-space:nowrap;text-shadow:0 0 3px #000c,0 1px 5px #000a}#prompts #pup,#prompts #pdown{pointer-events:none}
#prompts .key{display:flex;align-items:center;justify-content:center;min-width:28px}#prompts img{display:block;filter:drop-shadow(0 1px 3px #0009)}#prompts b{font-weight:700}#prompts button:hover b{text-decoration:underline;text-underline-offset:4px}#prompts #repair:disabled{opacity:.5;cursor:default}#prompts #repair:disabled b{text-decoration:none}
#prompts #regrid{background:linear-gradient(90deg,var(--red) var(--f,0%),transparent var(--f,0%)) bottom/100% 3px no-repeat}
#prompts .tap{min-height:44px;padding:0 14px;border-radius:6px;background:var(--blue);font-size:20px;text-shadow:none;margin:3px 0}#prompts #regrid.tap{background:linear-gradient(90deg,var(--red) var(--f,0%),var(--blue) var(--f,0%))}
@media(min-width:641px) and (max-width:1000px){#prompts{right:241px;height:140px}#prompts button{font-size:23px;min-height:30px}.driving #prompts{height:auto;bottom:84px}}
@media(max-width:640px){#prompts{right:140px;height:auto;bottom:14px;max-width:calc(100vw - 300px)}.driving #prompts{bottom:88px}#prompts button{font-size:20px;white-space:normal}#prompts .tap{font-size:17px;padding:6px 10px}}
#speed{position:fixed`);
  fs.writeFileSync('index.html', h);
};
