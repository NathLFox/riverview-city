// diving out of a moving vehicle (dive.js): run by p36.mjs after haul, whose figures and curves it uses
import fs from 'node:fs';
export default fix => {
  fix("const bail = () => { // throw yourself out of a moving vehicle\n  const V = me.car; if (!V) return;", "const bail = () => { // throw yourself out of a moving vehicle\n  const V = me.car; if (!V || dive()) return; /* no room to dive: just get clear of it */");
  fix("const mind = (p, dt) => {", fs.readFileSync('dev/parts/dive.js', 'utf8').replace(/\r\n/g, '\n') + "const mind = (p, dt) => {");
  fix("function act(dt) {\n", "function act(dt) {\n  if (me.act.kind === 'dive') return; // diveTick, once the car has moved\n");
  fix("if (me.pas) ridden(dt); movePeds(dt); }", "if (me.pas) ridden(dt); diveTick(dt); movePeds(dt); }");
  fix("const A = me.act; if (!A) return; if (A.vic)", "const A = me.act; if (!A) return; if (A.kind === 'dive') { me.act = null; heroRest(); hero.visible = me.third; const g = Math.max(0, floorAt(me.x, me.z, me.y + .5)); Object.assign(me, { y: g, cy: g + 1.68, ground: true }); if (V0door(A.V)) doorTo(A.V, A.s, 0, 3); driveUI(); return; } if (A.vic)");
  fix("const endAct = () => {", "const V0door = V => !!V.door && !!V.g.parent, endAct = () => {");
  fix("R.loose = ((me.car || mates.length ? [...drv(), ...loose] : loose)).filter(by);", "R.loose = ((me.car || mates.length ? [...drv(), ...loose] : loose)).filter(V => by(V) && (V !== R.left || R.t > DIVE.clear));");
  fix("  const fp = !me.third, back = fp && R.up !== undefined", "  if (R.dive && R.up === undefined) R.cp.addScaledVector(rv1.subVectors(P[0], R.o[0]), dt / RH * .85); /* the camera flies along with you */ const fp = !me.third, back = fp && R.up !== undefined");
  fix("cut = RMU * RG * RH * RH / 3;", "cut = RMU * RG * RH * RH / 3 * (R.dive === true && R.ph !== undefined ? DIVE.slip : 1);");
  fix("p.x = clamp(p.x, B0.x0 + 1, B0.x1 - 1); p.z = clamp(p.z, B0.z0 + 1, B0.z1 - 1);", "[p.x, p.z] = edge(p.x, p.z, 1); // the raceway runs on past the old edge of the city");
  fix("const m0 = moving() + height(); ragMuscle(R);", "const m0 = moving() + height(); ragMuscle(R); if (R.dive === true && R.down) diveRoll(R);");
  fix("const handsOf = () => { const A = me.act;", "const handsOf = () => { const A = me.act; if (A?.kind === 'dive') return A.P || null;");
  fix("self.riverview = { ", "self.riverview = { DIVE, dive, diver, diveSide, diveTick, bail, park, ");
};
