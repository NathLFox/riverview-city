import fs from 'node:fs';
const ed = (f, l) => { let s = fs.readFileSync(f, 'utf8'); for (const [a, b] of l) { const n = s.split(a).length - 1; if (n !== 1) throw Error(f + ' ' + n + ' matches: ' + a); s = s.replace(a, () => b); } fs.writeFileSync(f, s); };
ed('parts/drivers.js', [
 ["if (room < Math.min(need - .2, 5) &&", "if (T0 > (c.noBack || 0) && room < Math.min(need - .2, 5) &&"],
 ["o !== c && o.turn && o.yieldTo !== c", "o !== c && (o.turn || (o.e !== c.e && o.v > .3)) && o.yieldTo !== c"]]);
ed('parts/p18.mjs', [["!hits(c, nb, -c.len / 2 - .2, c.o)) { c.v = -1.4; }", "!hits(c, nb, -c.len / 2 - .2, c.o)) c.v = -1.4; else if ((c.backT = (c.backT || 0) + dt) > 1.2) { c.noBack = T0 + 8; c.back = c.backT = 0; } // no room behind: squeeze round on a tighter line instead\n     "],
 ["Math.abs(c.v) * dt * .62, o0", "Math.abs(c.v) * dt * (T0 < (c.noBack || 0) ? 1.3 : .62), o0"]]);
ed('parts/walkers.js', [["let ux = 0, uz = 0; if (d > .001)", "if (me.on && !me.car && me.y < 2) { const a = p.x - me.x, b = p.z - me.z, r = Math.hypot(a, b); if (r < .5 && r > 1e-4) { p.x = me.x + a / r * .5; p.z = me.z + b / r * .5; } }\n  let ux = 0, uz = 0; if (d > .001)"]]);
