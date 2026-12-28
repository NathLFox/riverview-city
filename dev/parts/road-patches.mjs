// kerbs: the road lower than the pavement (road.js). Run by p36.mjs, before the vehicles get their names
import fs from 'node:fs';
export default fix => {
  fix('antialias: true, powerPreference', 'antialias: true, stencil: true, powerPreference');
  fix('b.p.push(v[0], 0, v[1]); b.n.push(0, 1, 0); b.c.push(k.r, k.g, k.b); b.u.push(v[0] / uvs', 'b.p.push(v[0], v[2] ?? b.y ?? 0, v[1]); b.n.push(0, 1, 0); b.c.push(k.r, k.g, k.b); b.u.push(v[0] / uvs');
  fix('const yard = new Batch(true), zebras = [];', fs.readFileSync('dev/parts/road.js', 'utf8') + 'const yard = new Batch(true), zebras = [];');
  fix('kerb = new Batch(), rd = new Batch(), mk = new Batch(), wall', 'kerb = new Batch(), kerb0 = new Batch(), rd0 = new Batch(), mk0 = new Batch(), hole = new Batch(), under = low(), rd = low(), mk = low(), wall');
  fix("ribbon(kerb, e.p, -e.hw - .28, e.hw + .28, '#d9d4c8'); ribbon(rd, e.p, -e.hw, e.hw, '#fff', 9);", "kerbLine(kerb, e.p, e.hw + STEP.stone, kerbTop); ribbon(hole, e.p, -e.hw, e.hw); ribbon(under, e.p, -e.hw - 3, e.hw + 3, kerbFace); ribbon(rd, e.p, -e.hw, e.hw, '#fff', 9);");
  fix("disc(kerb, n.x, n.z, h + .28, '#d9d4c8'); disc(rd, n.x, n.z, h, '#fff', 9);", "kerbRing(kerb, n.x, n.z, h + STEP.stone, kerbTop); disc(hole, n.x, n.z, h); disc(under, n.x, n.z, h + 3, kerbFace); disc(rd, n.x, n.z, h, '#fff', 9);");
  fix("ln = (u, v, l, d) => patch(mk, cx", "ln = (u, v, l, d) => patch(mk0, cx"); fix('ribbon(mk, Array.from({ length: 29 }', 'ribbon(mk0, Array.from({ length: 29 }');
  fix('raceGround({ green, sand, side, kerb, rd, mk });', 'raceGround({ green, sand, side, kerb: kerb0, rd: rd0, mk: mk0 }); mouths(hole, rd);');
  fix('layer(kerb, null, -22); layer(rd, asphalt, -21); layer(mk, null, -20);', 'layer(kerb, kerbT, -22); layer(kerb0, null, -21.9); layer(rd0, asphalt, -21.8); layer(mk0, null, -21.7); cutOut(hole, -21.5); inHole(layer(rd, asphalt, -21.4), 1, true); inHole(layer(under, null, -21)); inHole(layer(mk, null, -20), 2);');
  // what stands, walks, drives and falls on it
  fix("let g = y > -1 && dry(x, z) ? 0 : -9;", 'let g = y > -1 && dry(x, z) ? roadY(x, z) : -9;');
  fix('let g = dry(me.x, me.z) ? 0 : -20;', 'let g = dry(me.x, me.z) ? roadY(me.x, me.z) : -20;'); fix('let g = dry(m.x, m.z) ? 0 : -20;', 'let g = dry(m.x, m.z) ? roadY(m.x, m.z) : -20;');
  fix('V.p.set(x, Math.max(0, floorAt(x, z, V.y + .6))', 'V.p.set(x, Math.max(-STEP.drop, floorAt(x, z, V.y + .6))'); fix('p: new V3(x, S.cg, z)', 'p: new V3(x, S.cg + roadY(x, z), z)');
  fix('g = Math.max(floorAt(P[0].x, P[0].z, P[0].y + .3), 0);', 'g = Math.max(floorAt(P[0].x, P[0].z, P[0].y + .3), -STEP.drop);');
  fix('if (!spot[2]) me.safe', 'if (Math.abs(spot[2]) < .2) me.safe'); fix('if (!g) me.safe = [x, z];', 'if (Math.abs(g) < .2) me.safe = [x, z];');
  fix('.setPosition(p.x, (p.y || 0) + (g.pel', '.setPosition(p.x, (p.y || roadY(p.x, p.z)) + (g.pel');
  fix("M0.makeRotationY(c.ry).setPosition(c.x, 0, c.z); carI", 'M0.makeRotationY(c.ry).setPosition(c.x, -STEP.drop, c.z); carI'); fix('M0.setPosition(c.x + f, 0, c.z + g); beam', 'M0.setPosition(c.x + f, -STEP.drop, c.z + g); beam');
  fix('.setPosition(c.x + Math.cos(c.ry) * u, y, c.z', '.setPosition(c.x + Math.cos(c.ry) * u, y - STEP.drop, c.z'); fix('.setPosition(c.x, SHADE.up, c.z); put(0);', '.setPosition(c.x, SHADE.up - STEP.drop, c.z); put(0);');
  fix('if (b.y < .03 && b.vy < 0 && b.y > -.5) { b.y = .03;', 'if (b.y < .03 && b.vy < 0 && b.y > -.5 && b.y < .03 + roadY(b.x, b.z)) { b.y = .03 + roadY(b.x, b.z);');
  fix('h = Math.max(dry(x, z) ? 0 : -3, rampUp(x, z, 99))', 'h = Math.max(dry(x, z) ? roadY(x, z) : -3, rampUp(x, z, 99) || -3)');
  fix("ob.x = p.x; ob.z = p.z; // spot: where it was first built, which its saved edits go by\n}", "ob.x = p.x; ob.z = p.z; // spot: where it was first built, which its saved edits go by\n}\nfor (const p of parked) sit(p.m); // two wheels up, two down");
  fix('z: z + nz * 1.7, m: mat4(x, 0, z, ryOf(nx, nz))', 'z: z + nz * 1.7, m: mat4(x, roadY(x, z), z, ryOf(nx, nz))'); // a few stand just in the road
  // things moved in the editor
  fix('const q = r.h * Math.pow(u / r.l, 1.5);', 'const q = r.h * Math.pow(u / r.l, 1.5) + (r.low || 0);'); fix('const ed = cityEditor({ T,', 'const ed = cityEditor({ roadY, sit, T,');
  // the building yard's road
  fix('flat(asphalt, -28, x0 + 6, z - hw, x1 - 6, z + hw);', `{ const box = (b, m, col = '#fff') => { const [a, c, d, e] = [x0 + 6 - m, x1 - 6 + m, z - hw - m, z + hw + m]; polyFlat(b, [[a, d], [c, d], [c, e], [a, e]], col); return b; }, st = new Batch();
    for (const s of [-1, 1]) kerbLine(st, [[x0 + 6 - STEP.stone, z + s * (hw + STEP.stone / 2)], [x1 - 6 + STEP.stone, z + s * (hw + STEP.stone / 2)]], STEP.stone / 2, kerbTop); for (const x of [x0 + 6 - STEP.stone / 2, x1 - 6 + STEP.stone / 2]) kerbLine(st, [[x, z - hw], [x, z + hw]], STEP.stone / 2, kerbTop);
    own.push(layer(st, kerbT, -28.8), cutOut(box(new Batch(), 0), -28.6), inHole(layer(box(low(), 0), asphalt, -28.4), 1, true), inHole(layer(box(low(), 3, kerbFace), null, -28.2))); }`);
  fix('YARD, YARDS,', 'STEP, roadY, roadOut, sit, MOUTH, YARD, YARDS,');
};
