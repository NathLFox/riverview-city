// Fairfax only: draw less (cull.js). Run by p36.mjs after bigmap-patches. Riverview keeps its old way of doing it, line for line
import fs from 'node:fs';
export default (fix, all) => {
  const src = fs.readFileSync('dev/parts/cull.js', 'utf8'), at = src.indexOf('const hoods = ');
  fix('const chunk = (geo, mat, list, { far = M.zones ? 1900 : 9999, from = 0, cell = 170,', 'const chunk1 = (geo, mat, list, { far = 9999, from = 0, join = 0, nest = join, cell = 170,');
  fix("const tile = { o, x: (i + .5) * cell, z: (j + .5) * cell, far, from }; o.userData.own = l;", "const tile = { o, x: (i + .5) * cell, z: (j + .5) * cell, far, from }; if (nest) { tile.join = join; tile.jx = (Math.floor(tile.x / nest) + .5) * nest; tile.jz = (Math.floor(tile.z / nest) + .5) * nest; } o.userData.own = l;");
  fix('const boxes = tracked([]), cellsS = {}', src.slice(0, at) + 'const boxes = tracked([]), cellsS = {}');
  fix('// ---------- main loop ----------\n', src.slice(at) + '\n// ---------- main loop ----------\n');
  fix('if (frames % 12 === 0) for (const t of tiles) {', 'if (!M.zones && frames % 12 === 0) for (const t of tiles) {');
  fix('shades(); gl.render(scene, cam);', 'shades(); if (M.zones) { cullTiles(); shadeTick(); } gl.render(scene, cam);');
  fix('rocked = reel(p, dt), hurt = pedHit(p);', 'rocked = reel(p, dt), hurt = p.g && pedHit(p);'); // (both cities) somebody hit in the first moment they exist has no pose to fall from yet
  fix('self.riverview = { ', 'self.riverview = { REACH, hoods, hoodS, tiles, cullTiles, scene, sun, ');
};
