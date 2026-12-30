// signs that give way when you hit them (knock.js): anything whose solid has .give. Run by p36.mjs after aroad
import fs from 'node:fs';
export default (fix, now) => {
  fix("const rubble = dt => {", fs.readFileSync('dev/parts/debris.js', 'utf8').replace(/\r\n/g, '\n') + fs.readFileSync('dev/parts/knock.js', 'utf8').replace(/\r\n/g, '\n') + "const rubble = dt => {");
  fix("solid(x, z, .14, .14, h); }, uv = i", "solid(x, z, .14, .14, h).give = true; }, uv = i");
  fix("solid(c[0], c[1], 2.5, .2, y + 1.2, -.5, ry); }); }", "solid(c[0], c[1], 2.5, .2, y + 1.2, -.5, ry).give = true; }); }");
  fix("solid(c[0], c[1], .4, .26, 1.02, -.5, ry);", "solid(c[0], c[1], .4, .26, 1.02, -.5, ry).give = true;");
  fix("solid(u.x, u.z, 1.6, .2, 3.3, -1, ry); });", "solid(u.x, u.z, 1.6, .2, 3.3, -1, ry).give = true; });");
  fix("meet(b, (into, n) => { if (b.prop &&", "meet(b, (into, n) => { if (givesWay(b, V, into)) { const big = b.give !== true; knockOver(b, V.v.x, V.v.z); V.v.multiplyScalar(1 - (big ? .07 : .04) / S.m); struck(V, (big ? 3.4 : KNOCK.hurt) / S.m, cp, n); return false; } if (b.prop &&");
  // the heavy ones, over 35 mph (the user's number, 2026-12-29)
  fix("solid(q[0], q[1], .2, .2, 2.8); }); }", "solid(q[0], q[1], .2, .2, 2.8).give = 35 / 2.237; }); }"); fix("solid(x, z, .2, .2, h); });", "solid(x, z, .2, .2, h).give = 35 / 2.237; });"); fix("solid(q[0], q[1], .3, .3, 4); for (let k = 0; k < 3; k++) heads.push", "solid(q[0], q[1], .3, .3, 4).give = 35 / 2.237; for (let k = 0; k < 3; k++) heads.push");
  // whatever's been knocked over is a solid body from then on (debris.js), lamp posts, benches and the rest included
  { const s = now(), i = s.indexOf('  for (let i = flying.length; i--;) {'), j = s.indexOf('\n};\n', i); fix(s.slice(i, j), '  kbStep(dt);'); const k = now().indexOf('  flying.push({ o, tall, q0: o.quaternion.clone()'), l = now().indexOf('\n', k); fix(now().slice(k, l), "  kbAdd(o, [[o.geometry, new T.Matrix4().makeScale(o.scale.x, o.scale.y, o.scale.z)]], e.ob?.name, new V3(vx * .85, tall ? .3 : 1 + Math.min(2.2, sp * .08), vz * .85), new V3(vz, 0, -vx).normalize().multiplyScalar(tall ? .6 + sp * .06 : Math.min(5, sp * .25)));"); }
  { const s = now(), i = s.indexOf('  for (const f of flying) if (f.tall && f.rest)'), j = s.indexOf('\n', i); fix(s.slice(i, j), '  kbBlocks(put);'); }
  fix("const floorAt = (x, z, y) => {", "let rolling = 0; const floorAt = (x, z, y) => {"); fix("if (b.y1 > g && b.y1 <= y + .45) { const dx = x - b.x, dz = z - b.z; if (Math.abs(dx * b.c - dz * b.s) <= b.w", "if (b.y1 > g && b.y1 <= y + .45 && !(b.body && rolling && (rolling > 1 || b.y1 > g + KB.roll))) { const dx = x - b.x, dz = z - b.z; if (Math.abs(dx * b.c - dz * b.s) <= b.w");
  fix("g = floorAt(x, z, y), on = rampUp.on, pen = Math.min(dn", "g = feel(1, x, z, y), on = rampUp.on, pen = Math.min(dn"); fix("const g = floorAt(cp.x, cp.z, cp.y + .35), on = rampUp.on, d = g - cp.y;", "const g = feel(2, cp.x, cp.z, cp.y + .35), on = rampUp.on, d = g - cp.y;");
  fix("for (const b of [...near(cp.x, cp.z)]) { if (b.y1 < cp.y - half + .4", "for (const b of [...near(cp.x, cp.z)]) { if (b.body || b.y1 < cp.y - half + .4");
  fix('self.riverview = { ', 'self.riverview = { KNOCK, KB, kbStep, knockOver, flying, ');
};
