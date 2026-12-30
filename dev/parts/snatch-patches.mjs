// the Graft Snatcher (snatch.js, 2026-12-29): kind 15, a faster police car that only comes as a reinforcement. Run by p36 after fuzz, before the renames
import fs from 'node:fs';
export default fix => {
  const model = fs.readFileSync('dev/parts/snatch.js', 'utf8').replace(/\r\n/g, '\n').split(/^\/\/@ MODEL\n/m)[1];
  fix('|| k === 14,', '|| k === 14 || k === 15,');
  fix('KIND[COP] = convoy(copCar);', model + 'KIND[COP] = convoy(copCar); KIND[SNATCH] = snatcher();'); fix('[COP]: KIND[COP].lamps });', '[COP]: KIND[COP].lamps, [SNATCH]: KIND[SNATCH].lamps });');
  fix("tough: 1.8 }; // a fifth quicker than the Convoy, and takes 1.8 times the knocks\n", "tough: 1.8 }; // a fifth quicker than the Convoy, and takes 1.8 times the knocks\nSPEC[SNATCH] = { ...SPEC[0], n: 'Graft Snatcher', w: KIND[SNATCH].w, h: KIND[SNATCH].h, top: 160 / 2.237, acc: 14.5, grip: 1.35, turn: 2.2, cg: .45, tough: 1.8, eye: [-.12, 1.15, .36] }; // 160 mph\n");
  fix("12: 'K', 13: 'M', 14: 'M' }", "12: 'K', 13: 'M', 14: 'M', 15: 'K' }"); fix('45, 42, 44][k]', '45, 42, 44, 56][k]'); fix('9, 0, 14, 10,', '9, 0, 15, 14, 10,'); fix('14: [-.1, .533, .03, .635, .8],', '14: [-.1, .533, .03, .635, .8], 15: [-.05, .56, .02, .665, .8],');
  fix('if (V.k === COP) copDoor(b, D, s, L);', 'if (isCop(V.k)) copDoor(b, D, s, L, V.k === SNATCH ? .21 : .26);'); fix('const copDoor = (b, D, s, L) =>', 'const copDoor = (b, D, s, L, mid) =>'); fix('mat4(.26 - D.f, .385, s * .068)', 'mat4(mid - D.f, .385, s * .068)');
  fix('if (V.k === COP && V.blues', 'if (isCop(V.k) && V.blues'); fix('self.riverview = { ', 'self.riverview = { SNATCH, ');
};
