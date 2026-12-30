// officers tackle you (tackle.js): run by p36.mjs last of the police parts, after haul (figure) and fall (R.lain)
import fs from 'node:fs';
export default fix => {
  fix("const mind = (p, dt) => {", fs.readFileSync('dev/parts/tackle.js', 'utf8').replace(/\r\n/g, '\n') + "const mind = (p, dt) => {");
  fix("  if (p.rag.haul) return hauled(p, i, dt);", "  if (p.rag.haul) return hauled(p, i, dt); if (p.rag.tackle) return tackling(p, i, dt);");
  // near enough, they go for you; the others gather round
  fix("    else if (d < 1.25 && lv) {", "    else if (c.tk && c.tk.at !== null && d < 6 && lv) return standBy(p, c.tk, dt); else if (c.tk) { if (d < 2.1) { face(p, t.x, t.z, dt, 8); return NOWHERE; } } else if (lv && k.clear && d < TACKLE.from && (p.sp || 0) + d > 1 && canTackle(p, c, d)) { tackle(p, c); return NOWHERE; } else if (lv && d < 1.5 && bodyAt(o) && o.rag.up === undefined && (o.rag.t ?? 1) > .5) { tackle(p, c, true); return NOWHERE; }\n    else if (d < 1.25 && lv) {");
  fix("  if (T0 - (c.held ?? -9) > .15) c.grab", "  if (c.tk) { if (c.tk.p.rag?.tackle !== c.tk) c.tk = null; else { spotted(c, true); c.grab = 0; } }\n  if (T0 - (c.held ?? -9) > .15) c.grab");
  fix("  }); for (const k in pm) pm[k].instanceMatrix.needsUpdate = true;", "  }); notInMyFace(); for (const k in pm) pm[k].instanceMatrix.needsUpdate = true;", 2); // yours and a guest's game
  // nobody gets up with an officer on their back
  fix("    if ((R.still > .8 && R.t > .8) || R.lain > 1.8 ||", "    if (R.held > T0) { R.still = R.lain = 0; R.low = Math.min(R.low || 0, 3); }\n    if ((R.still > .8 && R.t > .8) || R.lain > 1.8 ||");
  fix("if (e.nab) nabbed();\n", "if (e.nab) nabbed(); if (e.tkl) e.tkl === 1 ? pinned() : floored(...e.tkl);\n");
  fix("self.riverview = { ", "self.riverview = { TACKLE, tackle, floored, ");
};
