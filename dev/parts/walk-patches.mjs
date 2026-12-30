// the walk (walk.js). Run by p36.mjs straight after the people
import fs from 'node:fs';
export default (fix, get, set) => {
  const many = (a, b, n) => { const l = get().split(a); if (l.length !== n + 1) throw Error('walk: ' + (l.length - 1) + ' of ' + a.slice(0, 90)); set(l.join(b)); };
  { const s = get(), a = s.indexOf('const gait = (g, v, dt, L) => {'), z = s.indexOf('const pm = {}, poses', a); if (a < 0 || z < 0) throw Error('walk: gait'); set(s.slice(0, a) + fs.readFileSync('dev/parts/walk.js', 'utf8').replace(/\r\n/g, '\n') + s.slice(z)); }
  { const s = get(), n = s.split('dt, .87)').length - 1; if (n < 2) throw Error('walk: players ' + n); set(s.replaceAll('dt, .87)', 'dt, .861)')); }
  many('[a, b] = legIK(.43, .44, f.reach, Gt.pel - f.y)', '[a, b] = legSolve(.861, f.reach, Gt.pel - f.y, Gt.amp)', 2);
  fix('legIK(.43, .44, f.reach * lerp(1, o.lz, B)', 'legSolve(.861, f.reach * lerp(1, o.lz, B)'); fix('fq1.setFromAxisAngle(QX, -a - P.lean * w)', 'fq1.setFromAxisAngle(QX, -a - hero.rotation.x)');
  many('l.hip.rotation.set(-a * still - P.air', 'l.hip.rotation.set((-a - P.tilt) * still - P.air', 2); many('b * still + .06 + P.air', 'b * still + .06 * (1 - still) + P.air', 2);
  fix('legIK(.43, .41, f.reach', 'legSolve(.84, f.reach'); fix('return [a, b, Math.atan2(x, h)]; }); }; // thigh', 'return [a + pedLean(g), b, Math.atan2(x, h)]; }); }; // thigh');
  fix('if (g.r > .3) M0.multiply(M1.makeRotationX(g.r * g.amp * .14));', 'M0.multiply(M1.makeRotationX(pedLean(g)));'); fix('const pedBase = p => {', 'const pedLean = g => (g.amp || 0) * (.03 + (g.r || 0) * .11); // leaning into it, with the legs still straight down to the ground\nconst pedBase = p => {');
  many('w, Math.hypot(x, h)); l.hip', 'w, Math.hypot(x, h), Gt.amp); l.hip', 1); many('lerp(1 - g.amp, 1, B * .8), Math.hypot(x, h))', 'lerp(1 - g.amp, 1, B * .8), Math.hypot(x, h), g.amp)', 1);
  // arms and shoulders
  { const s = get(), a = s.indexOf('const pedBend = '), z = s.indexOf('function drawPed(', a); if (a < 0 || z < 0) throw Error('walk: bend'); set(s.slice(0, a) + s.slice(z)); }
  many('pedBend(p, th[s][0] - th[1 - s][0])', 'armBend(p.g, s, p.arm)', 2); many('(th[s][0] - th[1 - s][0]) * .45', 'armSwing(p.g, s, p.arm)', 2);
  fix('pedBase(p); pm.b.setMatrixAt(i, M0);', 'p.arm ??= .8 + .4 * ((i * .618) % 1); pedBase(p); trunkM.copy(M0).multiply(M1.makeRotationY(trunkTwist(p.g) * p.arm)); pm.b.setMatrixAt(i, trunkM);'); fix('M2.multiplyMatrices(M0, M1.makeRotationX(armSwing', 'M2.multiplyMatrices(trunkM, M1.makeRotationX(armSwing'); fix('function drawPed(', 'const trunkM = new T.Matrix4();\nfunction drawPed(');
  many('(th[i] - th[1 - i]) * lerp(.45, .6, Gt.r) * (1 - P.air)', 'armSwing(Gt, i) * (1 - P.air)', 2);
  fix('a.el.rotation.set(-.15 - (run * 1.35 + Gt.amp * .15) * (1 - P.fly) - P.air * .3, 0, 0)', 'a.el.rotation.set(-.15 - (armBend(Gt, i) - .15) * (1 - P.fly) - P.air * .3, 0, 0)'); fix('a.el.rotation.set(-.15 - (run * 1.35 + Gt.amp * .15) - P.air * .3, 0, 0)', 'a.el.rotation.set(-armBend(Gt, i) - P.air * .3, 0, 0)');
  many('torso.rotation.y = (th[0] - th[1]) * .14;', 'torso.rotation.y = trunkTwist(Gt) * (1 - P.air);', 2); fix('(v > .4 ? .5 : .8), 0);', '(v > .4 ? .5 : .8) - torso.rotation.y, 0);'); fix('av.headG.rotation.set(-P.tilt * .75, 0, 0);', 'av.headG.rotation.set(-P.tilt * .75, -av.torso.rotation.y, 0);');
  fix('self.riverview = {', 'self.riverview = { STRIDE, RUN, armSwing, armBend, trunkTwist, FOLK, footAt,');
};
