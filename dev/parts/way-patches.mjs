// making way for the police (way.js): run by p36.mjs after the drivers being pulled out
import fs from 'node:fs';
export default fix => {
  fix("function moveCars(dt, t) {", fs.readFileSync('dev/parts/way.js', 'utf8').replace(/\r\n/g, '\n') + "function moveCars(dt, t) {");
  fix("  const crossing = peds.filter(p => p.cross || at(p.x, p.z) & DRIVE);\n", "  const crossing = peds.filter(p => p.cross || at(p.x, p.z) & DRIVE); kerbed = cars.filter(c => c.kerb);\n");
  fix("    const easy = Math.min(c.slow || c.o ?", "    const aside = sirens.length || c.kerb ? makeWay(c, end) : 99, easy = Math.min(aside, c.slow || c.o ?");
  fix("pointTo(c, ryOf(q[2], q[3]) - Math.atan(c.m || 0), dt); if (c.y || c.e.one) airSet(c); }", "pointTo(c, ryOf(q[2], q[3]) - Math.atan(c.m || 0), dt); if (c.y || c.e.one) airSet(c); if (c.kerb && !c.e.one) liftOff(c); else c.heel = 0; }");
  fix("M0.makeRotationY(c.ry); if (tl) M0.multiply(M1.makeRotationZ(Math.atan(tl))); M0.setPosition(c.x, up, c.z);", "M0.makeRotationY(c.ry); if (tl) M0.multiply(M1.makeRotationZ(Math.atan(tl))); if (c.heel) M0.multiply(M1.makeRotationX(Math.atan(c.heel))); M0.setPosition(c.x, up, c.z);");
  fix("else c.y = c.tilt = 0; } };", "else { c.y = c.tilt = c.heel = 0; if (farOff(c.x, c.z) < 140) liftOff(c); } } };"); // on another player's game
  fix("K = tight ? GLIDE.tight : Math.min(GLIDE.bend, GLIDE.side / (v * v)), M = tight ? 1.3 : Math.min(GLIDE.slant, 2.2 / v)", "K = tight ? GLIDE.tight : c.kerb ? swerveK(c) : Math.min(GLIDE.bend, GLIDE.side / (v * v)), M = tight ? 1.3 : c.kerb ? Math.min(WAY.swerve[2], 4 / v) : Math.min(GLIDE.slant, 2.2 / v)");
  fix("sharp = Math.sqrt(8 * Math.max(0, gap)), want = back", "sharp = aside < 99 && T0 < c.giveTill && gap === line ? 99 : Math.sqrt(8 * Math.max(0, gap)), want = back"); // over the line at a junction, if that's what it takes
  fix("      if (go) {\n        const p = laneAt(c.e, c.d, c.s, c.e.off)", "      if (go && !(c.kerb && Math.abs(c.o || 0) > .8 && c.idle < 6)) {\n        const p = laneAt(c.e, c.d, c.s, c.e.off)");
  fix("else if (c.v < .5 || c.s > end + 1) c.v = 0;", "else if (c.kerb && T0 < c.giveTill ? c.s > end + WAY.over : c.v < .5 && !(c.v < 0) || c.s > end + 1 && !c.kerb) c.v = 0;");
  // people don't walk into a car that's up on the pavement
  fix("  if (at(x, z) & DRIVE) for (const c of cars) {", "  for (const c of kerbed) if (Math.abs(c.x - x) < 9 && Math.abs(c.z - z) < 9 && pushOut(boxOf(c), x, z, .35)) return false;\n  if (at(x, z) & DRIVE) for (const c of cars) {");
  fix("spot1(p); heed(p); phoning(p, dt);", "spot1(p); heed(p); if (uproar.length) alarmed(p); phoning(p, dt);");
  fix("  for (const q of l) blues(q.V, q.on); sirenTick(l); fuzz.show = l;", "  for (const q of l) blues(q.V, q.on); sirenTick(l); fuzz.show = l; wayList();");
  fix("self.riverview = {", "self.riverview = { get T0() { return T0; }, WAY, siren4, makeWay, kerbHit, get sirens() { return sirens; }, get uproar() { return uproar; },");
};
