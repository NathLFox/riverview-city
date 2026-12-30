// the police Convoy (police.js, 2026-12-28): kind 14, drives like the Convoy, never in traffic
import fs from 'fs';
export default (fix, get, set) => { const [, model, spots] = fs.readFileSync('dev/parts/police.js', 'utf8').split(/^\/\/@ \w+\r?\n/m);
  fix('isCar = k => k === 0 || k >= 10 && k < 13,', 'isCar = k => k === 0 || k >= 10 && k < 13 || k === 14,');
  fix("rect: (a, e, y0, y1, c = 0) =>", "one: area, rect: (a, e, y0, y1, c = 0) =>"); // a shape on one side only, for writing
  fix("KIND[0] = sport({ len: 4.14,", model + "const convoy = kit => sport({ len: 4.14,");
  let s = get(); const a = s.indexOf('const convoy = kit =>'), z = s.indexOf('const everyday = o =>', a); let c = s.slice(a, z); const put = (x, y) => { if (c.split(x).length !== 2) throw Error('police: ' + x); c = c.replace(x, () => y); };
  put("side(AMBER, easy([[.9, .615], [.955, .615], [.955, .645], [.9, .645]], .012)); },", "side(AMBER, easy([[.9, .615], [.955, .615], [.955, .645], [.9, .645]], .012)); kit?.paint(k); },"); put("paint: ({ side, end, top, rect, disc, BLACK }) => { const E = ESCORT,", "paint: k => { const { side, end, top, rect } = k, E = ESCORT,");
  put("more: ({ b, both, pod, dig, eggs, wrap }) => { const E = ESCORT,", "more: t => { const { b, both, pod, dig, eggs, wrap } = t, E = ESCORT,"); put("[.7, .935, .76, .1], DARK, 9); } });", "[.7, .935, .76, .1], DARK, 9); kit?.more(t); } });\nKIND[0] = convoy();");
  set(s.slice(0, a) + c + s.slice(z));
  fix("[VAN2]: KIND[VAN2].lamps });", "[VAN2]: KIND[VAN2].lamps, [COP]: KIND[COP].lamps });");
  fix('for (let k = 3; k < 8; k++) OWNL[k] = KIND[k].lamps;', 'KIND[COP] = convoy(copCar); for (let k = 3; k < 8; k++) OWNL[k] = KIND[k].lamps;');
  fix('/* the everyday cars all drive alike */', "/* the everyday cars all drive alike */ SPEC[COP] = { ...SPEC[0], n: 'Police Graft Convoy', top: SPEC[0].top * 1.2, acc: SPEC[0].acc * 1.2, tough: 1.8 }; // a fifth quicker than the Convoy, and takes 1.8 times the knocks\n");
  fix('Math.max(0, dv - 3.5) * 3.4); crumple(V, pt, n, clamp((dv - 2) * .028, .02, .42));', 'Math.max(0, dv - 3.5) * 3.4 / (SPEC[V.k].tough || 1)); crumple(V, pt, n, clamp((dv - 2) * .028, .02, .42) / (SPEC[V.k].tough || 1));'); fix('V.hp = Math.max(1, V.hp - 5); }', 'V.hp = Math.max(1, V.hp - 5 / (SPEC[V.k].tough || 1)); }');
  fix('// ---------- the terraces find their neighbours', spots + '// ---------- the terraces find their neighbours'); fix('self.riverview = { ', 'self.riverview = { COP, COPS, doorOf, ');
  fix("0: [-.1, .533, .03, .635, .8], 10:", "0: [-.1, .533, .03, .635, .8], 14: [-.1, .533, .03, .635, .8], 10:");
  fix("12: 'K', 13: 'M' }", "12: 'K', 13: 'M', 14: 'M' }"); fix("150, 150, 47, 41, 45, 42][k]", "150, 150, 47, 41, 45, 42, 44][k]");
  fix("order: [7, 3, 4, 5, 6, 8, 9, 0, 10,", "order: [7, 3, 4, 5, 6, 8, 9, 0, 14, 10,");
  fix("'#2a2c30'); // the inside trim and the handle", "'#2a2c30'); /* the inside trim and the handle */ if (V.k === COP) copDoor(b, D, s, L);"); fix('const doorOf = (V, s) => {', fs.readFileSync('dev/parts/police.js', 'utf8').split(/^\/\/@ DOOR\r?\n/m)[1] + 'const doorOf = (V, s) => {');
};
