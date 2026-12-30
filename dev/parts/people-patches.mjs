// people as proper low-poly figures (people.js). Run by p36.mjs, after the roads and before the vehicles get their names
import fs from 'node:fs';
export default (fix, get, set) => {
  const all = (a, b, n) => { const l = get().split(a); if (l.length !== n + 1) throw Error('people: ' + (l.length - 1) + ' of ' + a.slice(0, 80)); set(l.join(b)); };
  // the passers-by: the same matrices as ever for each part of the body, kept in plain lists for people.js to read instead of being drawn as boxes
  { const s = get(), a = s.indexOf("const limb = (w, h, d, f) => {"), z = s.indexOf("// ---------- how people find their way"); if (a < 0 || z < a) throw Error('people: limbs');
    set(s.slice(0, a) + "const pm = {}, poses = n => { const a = new Float32Array(peds.length * n * 16); return { a, setMatrixAt: (i, m) => m.toArray(a, i * 16), getMatrixAt: (i, m) => m.fromArray(a, i * 16), instanceMatrix: {} }; }; for (const [k, n] of [['b', 1], ['h', 1], ['r', 1], ['l', 2], ['k', 2], ['a', 2], ['f', 2]]) pm[k] = poses(n); // trunk, head, hair, thighs, shins, upper arms, forearms\n" + s.slice(z)); }
  // you: joints only; the body is drawn over them
  { const s = get(), a = s.indexOf("part = (f, parent, x, y, z) => { const b = new Batch(); f(b);"), e = "g.position.set(x, y, z); parent.add(g); return g; };", z = s.indexOf(e, a); if (a < 0 || z < 0) throw Error('people: part'); set(s.slice(0, a) + "part = (parent, x, y, z) => { const g = new T.Group(); " + s.slice(z)); }
  { const s = get(), a = s.indexOf("const torso = part(b => {"), z = s.indexOf("const turn = (a, b, k) =>", a); if (a < 0 || z < 0) throw Error('people: hero');
    set(s.slice(0, a) + "const torso = part(heroIn, 0, .86, 0), headG = part(torso, 0, .7, 0), legs = [-1, 1].map(s => { const hip = part(heroIn, s * .095, .88, 0); return { hip, knee: part(hip, 0, -.43, 0) }; }), arms = [-1, 1].map(s => { const sh = part(torso, s * .225, .51, 0); return { sh, el: part(sh, 0, -.27, 0) }; });\n" + fs.readFileSync('dev/parts/people.js', 'utf8').replace(/\r\n/g, '\n') + s.slice(z)); }
  { const s = get(), a = s.indexOf("fpMesh = g => {"), z = s.indexOf("fpIn.rotation.y = PI;", a); if (a < 0 || z < 0) throw Error('people: own arms'); set(s.slice(0, a) + "fpArm = arms.map(() => part(fpIn, 0, 0, 0)), fpUp = arms.map(() => part(fpIn, 0, 0, 0)); " + s.slice(z)); }
  // shoulders the width of a person's, the same for everybody
  fix("out.set((i ? .265 : -.265) * Math.cos(twist), .51, -(i ? .265 : -.265) * Math.sin(twist))", "out.set((i ? .225 : -.225) * Math.cos(twist), .51, -(i ? .225 : -.225) * Math.sin(twist))");
  fix("[-.265, 1.37, 0], [.265, 1.37, 0], [-.28, 1.1, -.01], [.28, 1.1, -.01], [-.28, .82, 0], [.28, .82, 0]", "[-.225, 1.37, 0], [.225, 1.37, 0], [-.24, 1.1, -.01], [.24, 1.1, -.01], [-.245, .82, 0], [.245, .82, 0]"); fix("[-.265, .98, .16], [.265, .98, .16]", "[-.225, .98, .16], [.225, .98, .16]");
  fix(".setPosition(g * .27, 1.41, 0), L = m.clone()".replace('0), L', '0)), L'), ".setPosition(g * .225, 1.37, 0)), L = m.clone()");
  fix("P[5 + s] = at(0, -.28, 0, A); P[7 + s] = at(0, -.55, 0, A);", "P[5 + s] = at(0, -.27, 0, A); { const b = pedBend(p, th[s][0] - th[1 - s][0]); P[7 + s] = at(0, -.27 - .28 * Math.cos(b), .28 * Math.sin(b), A); }");
  fix("['a', 'f', 3, .27, 1.41, .28]", "['a', 'f', 3, .225, 1.37, .27]"); fix(".setPosition(g * .27, 1.41, 0))); pm.f.setMatrixAt(i * 2 + s, M2.multiply(M1.makeTranslation(0, -.28, 0)));", ".setPosition(g * .225, 1.37, 0))); pm.f.setMatrixAt(i * 2 + s, M2.multiply(M1.makeRotationX(-pedBend(p, th[s][0] - th[1 - s][0])).setPosition(0, -.27, 0)));");
  fix("function drawPed(p, i, on) {", "const pedBend = (p, swing) => .16 + (p.g.amp || 0) * (.1 + (p.g.r || 0) * 1.25) + clamp(-swing, 0, 1) * .35; // elbows: a little bent, more on the forward swing, and tucked up when running\nfunction drawPed(p, i, on) {");
  fix("elbow(s, [lerp(g * .28, F[0], w)", "elbow(s, [lerp(g * .24, F[0], w)");
  fix("  root.traverse(o => { if (!o.geometry?.attributes?.color) return;", "  root.traverse(o => { if (!o.geometry?.attributes?.color) return; /* (the body itself takes its colour from people.js) */");
  { let n = 0; set(get().replace(/a\.el\.rotation\.x = ([^;]*);/g, (_, v) => { n++; return 'a.el.rotation.set(' + v + ', 0, 0);'; })); if (n !== 3) throw Error('people: elbows ' + n); } // all three angles, or the twist a guard puts in the elbow stays there after the fight
  fix("self.riverview = { G, G0,", "self.riverview = { arms, drawPed, wristAt, rollHand, WRIST, fpG, folkCount, folkParts, folkWear, folkM, folkA, dressAs, HERO, TOPS, BOTTOMS, HAIRS, putFigure, G, G0,");
};
