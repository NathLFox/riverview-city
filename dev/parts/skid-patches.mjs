// tyre marks and mud (skid.js), both cities. Run by p36.mjs after cull-patches
import fs from 'node:fs';
export default (fix, all) => {
  fix('// --- turning parked, waiting and passing vehicles into loose bodies, and back again\n', fs.readFileSync('dev/parts/skid.js', 'utf8') + '// --- turning parked, waiting and passing vehicles into loose bodies, and back again\n');
  fix('if (go && f * go < -.4) f1 += go * 17', 'V.brk = go && f * go < -.4 ? Math.abs(go) : 0; V.gas = go; if (go && f * go < -.4) f1 += go * 17');
  fix('} else { f1 -= Math.sign(f) * Math.min(Math.abs(f), 4.5 * h * g);', '} else { V.brk = V.gas = 0; f1 -= Math.sign(f) * Math.min(Math.abs(f), 4.5 * h * g);');
  fix('r: e.hw, s: e.sw }, x, x + dx', 'r: e.hw, s: e.sw, u: e.rural }, x, x + dx');
  fix('  f1Keep(dt); rubble(dt);\n', '  f1Keep(dt); rubble(dt); skidTick(dt);\n');
  fix('self.riverview = { ', 'self.riverview = { SKID, skid, softOf, clods, tyreMarks, wx, ');
};
