// node dev/parts/p33.mjs : ONE-OFF. Tags every object in the city so the editor can move it (backups/city-before-editor.js -> city.js)
import fs from 'node:fs'; import path from 'node:path'; const D = import.meta.dirname; let s = fs.readFileSync(path.join(D, '../backups/city-before-editor.js'), 'utf8');
const r = (a, b, times = 1) => { const n = s.split(a).length - 1; if (n !== times) throw Error(n + ' matches: ' + a.slice(0, 140)); s = s.split(a).join(b); };
// --- the recorder
r("// Collects many small shapes into one mesh\n", `// ---------- objects: while something is being built, every part it is made of is noted down, so the editor can pick it up as one thing ----------
const objs = []; let making = null;
const OBJ = (name, x, z, ry, f, more) => { const was = making; making = { name, x, z, ry, parts: [], verts: [], solids: [], glows: [], clocks: [], meshes: [], ...more }; objs.push(making); try { return f(making); } finally { making = was; } };
const tracked = (a, k = 'parts') => { Object.defineProperty(a, 'push', { value(...l) { for (const e of l) { if (making) { making[k].push(k === 'parts' ? e : this.length); if (k === 'parts') { e.ob = making; e.list = a; } } Array.prototype.push.call(this, e); } return this.length; } }); return a; };
const noteVerts = (b, a, more) => { if (!making || b.p.length === a) return; const l = making.verts, q = l[l.length - 1]; if (q && q.b === b && q.z === a && !more) q.z = b.p.length; else l.push({ b, a, z: b.p.length, ...more }); };

// Collects many small shapes into one mesh
`);
r("constructor() { this.p = []; this.n = []; this.c = []; this.u = []; }", "constructor(shared) { this.p = []; this.n = []; this.c = []; this.u = []; this.shared = shared; }");
r("const n = new V3().crossVectors(u, v).normalize(), k = C(col);", "const n = new V3().crossVectors(u, v).normalize(), k = C(col), a0 = this.p.length;");
r("this.u.push(lerp(uv[0], uv[2], a), lerp(uv[1], uv[3], b));\n    }\n", "this.u.push(lerp(uv[0], uv[2], a), lerp(uv[1], uv[3], b));\n    }\n    if (this.shared) noteVerts(this, a0);\n");
r("const k = C(col), p = g.attributes.position.array, n = g.attributes.normal.array;", "const k = C(col), p = g.attributes.position.array, n = g.attributes.normal.array, a0 = this.p.length;");
r("this.u.push(0, 0); }\n    return this;", "this.u.push(0, 0); }\n    if (this.shared) noteVerts(this, a0); return this;");
r("g.setAttribute('uv', f(this.u, 2));\n    return g;", "g.setAttribute('uv', f(this.u, 2));\n    if (this.shared) this.g = g; return g;");
r("o.receiveShadow = recv; scene.add(o); return o; };\nconst inst = (g, m, list, cast = true, recv = true) => {\n  const o = new T.InstancedMesh(g, m, Math.max(1, list.length));", "o.receiveShadow = recv; scene.add(o); if (making) making.meshes.push({ o }); return o; };\nconst inst = (g, m, list, cast = true, recv = true, spare = 0) => {\n  const o = new T.InstancedMesh(g, m, Math.max(1, list.length + spare));");
r("y0, y1, in: [] }, ex =", "y0, y1, in: [] }; if (making) making.solids.push(b); return hash(b); };\nconst hash = b => {\n  const { x, z } = b, ex =");
r("const solid = (x, z, w, d, y1, y0 = -9, ry = 0) => {\n  const b =", "const solid = (x, z, w, d, y1, y0 = -9, ry = 0) => { const b =");
r("i = l.indexOf(b); if (i >= 0) l.splice(i, 1); } };", "i = l.indexOf(b); if (i >= 0) l.splice(i, 1); } b.in = []; };");
r("const by = {}; for (const e of list)", "const by = {}, proto = { geo, mat, cast, recv, attr }; for (const e of list)");
r("l.forEach((e, i) => { e.o = o; e.i = i; }); o.computeBoundingSphere(); tiles.push({ o, x: (i + .5) * cell, z: (j + .5) * cell, far, from }); }", "const tile = { o, x: (i + .5) * cell, z: (j + .5) * cell, far, from }; o.userData.own = l; l.forEach((e, i) => { e.o = o; e.i = i; (e.at ||= []).push({ o, i, tile, proto }); }); o.computeBoundingSphere(); tiles.push(tile); }");
r("const boxes = [], cellsS = {}, cellS = (x, z) => cellsS[tileOf(x, z, 220)] ||= new Batch();", "const boxes = tracked([]), cellsS = {}, cellS = (x, z) => cellsS[tileOf(x, z, 220)] ||= new Batch(true);");
r("const yard = new Batch(), zebras", "const yard = new Batch(true), zebras");
r("const bl = [], glows = [], roofs = [], stacks = [], glass = new Batch(), signs = new Batch();", "const bl = tracked([]), glows = tracked([], 'glows'), roofs = tracked([]), stacks = tracked([]), glass = new Batch(true), signs = new Batch(true);");
r("clockAt = [];", "clockAt = tracked([], 'clocks');");
r("const trees = [], lamps = [], benches = [], bins = [], rail = [], phones = [], posts = [], shelters = [];", "const [trees, lamps, benches, bins, rail, phones, posts, shelters] = Array.from({ length: 8 }, () => tracked([]));");
r("const parked = [], CARC", "const parked = tracked([]), CARC");
// --- what counts as one thing
r("    for (const s of [-1, 1]) {\n      const gx = s * L / 2;", "    for (const s of [-1, 1]) OBJ('Goal', cx + fx * s * L / 2, cz + fz * s * L / 2, -r, () => {\n      const gx = s * L / 2;");
r(".12, .12, 7.3, '#fff', -r);\n    }", ".12, .12, 7.3, '#fff', -r);\n    });");
r("{ // Civic Tower, with the lift\n", "OBJ('Civic Tower', ...TOWER, 0, ob => { // with the lift\n  TOWER.ob = ob;\n"); r("glows.push([x, 86.5, z, 5, '#ff3a30']);\n}", "glows.push([x, 86.5, z, 5, '#ff3a30']);\n});");
r("{ // town hall\n", "OBJ('Town hall', ...HALL, 0, () => {\n"); r("solid(x, z + 20, 21, 1, 10);\n}", "solid(x, z + 20, 21, 1, 10);\n});");
r("{ // church and its market square\n", "OBJ('Church', ...CHURCH, 0, () => { // and its market square\n");
r("c = STALL[k % 4]; for (let s = 0; s < 6", "c = STALL[k % 4]; OBJ('Market stall', a, b, 0, () => { for (let s = 0; s < 6"); r("glows.push([a, 2.3, b, 2.2, '#ffc46b']);\n  }\n}", "glows.push([a, 2.3, b, 2.2, '#ffc46b']); });\n  }\n});");
r("let [x, z] = MARKET; claim(x, z + 5, 92, 56, 0);", "let [x, z] = MARKET; claim(x, z + 5, 92, 56, 0); OBJ('Market arcade', x, z, 0, () => {"); r("shopSigns(x + s * 26, z + 5, 0, 32, 52);", "shopSigns(x + s * 26, z + 5, 0, 32, 52); });");
r("claim(x, z, 20, 18, 0); for", "claim(x, z, 20, 18, 0); OBJ('Metro entrance', x, z, 0, ob => { METRO.ob = ob; for"); r("solid(x, z - 4.6, 6, .6, 3.3);", "solid(x, z - 4.6, 6, .6, 3.3); });");
r("claim(x, z, 16, 14, 0); S.box", "claim(x, z, 16, 14, 0); OBJ('Statue', x, z, 0, () => { S.box"); r("solid(x, z, 2.4, 2.4, 6.5);", "solid(x, z, 2.4, 2.4, 6.5); });");
r("claim(t, u, q * 2, q * 2, 0); S.cyl", "claim(t, u, q * 2, q * 2, 0); OBJ('Storage tank', t, u, 0, () => { S.cyl"); r("solid(t, u, q * 1.8, q * 1.8, 11); }", "solid(t, u, q * 1.8, q * 1.8, 11); }); }");
r("claim(x, z, 90, 46, 0); B(x, z, 82", "claim(x, z, 90, 46, 0); OBJ('Dock shed', x, z, 0, () => { B(x, z, 82"); r("'#545c66', '#5f7387'); //", "'#545c66', '#5f7387'); }); //");
r("for (const [a, b, r] of M.cranes) { const t = X(a), u = Z(b) + 3, o = add", "for (const [a, b, r] of M.cranes) OBJ('Dock crane', X(a), Z(b) + 3, r, () => { const t = X(a), u = Z(b) + 3, o = add"); r("glows.push([t, 36, u, 4, '#ff3a30']); }", "glows.push([t, 36, u, 4, '#ff3a30']); });");
r("claim(t, u, 6.1, 2.4, ry); const n = 1 + (R() * 3 | 0);", "claim(t, u, 6.1, 2.4, ry); OBJ('Container stack', t, u, ry, () => { const n = 1 + (R() * 3 | 0);"); r("solid(t, u, 6.1, 2.44, n * 2.6, -1, ry); }", "solid(t, u, 6.1, 2.44, n * 2.6, -1, ry); }); }");
r("const o = add(g.build(), propMat); o.position.set(x, -2, z); o.rotation.y = ry; }; ship(", "OBJ('Cargo ship', x, z, ry, () => { const o = add(g.build(), propMat); o.position.set(x, -2, z); o.rotation.y = ry; }); }; ship(");
r("LB(x, z, ry, -.75, 0, b, l, h, g ? .6 : .24, c); solid(p[0], p[1], l, g ? .6 : .24, h, -1, ry); patch(yard, q[0], q[1], Math.sin(ry), Math.cos(ry), set + 1, 1.1, '#cfc8ba', 3); };", "OBJ(g ? 'Hedge' : 'Garden wall', p[0], p[1], ry, () => { LB(x, z, ry, -.75, 0, b, l, h, g ? .6 : .24, c); solid(p[0], p[1], l, g ? .6 : .24, h, -1, ry); }); const v0 = yard.p.length; patch(yard, q[0], q[1], Math.sin(ry), Math.cos(ry), set + 1, 1.1, '#cfc8ba', 3); noteVerts(yard, v0, { flat: true }); };");
r("const raise = (x, z, w, d, ry, zn, o, core, set) => {", "const HOUSE = { centre: 'Shop building', old: 'Old Town building', west: 'Terraced house', industry: 'Warehouse', docks: 'Warehouse' }, raise = (...a) => OBJ(HOUSE[a[5]] || 'House', a[0], a[1], a[4], () => raising(...a));\nconst raising = (x, z, w, d, ry, zn, o, core, set) => {");
r("if (zn === 'centre') { const h = rr(7, 15); B(x, z, w, d, h, 1, pick(BRICK), { ry, shop: false }); parapet(x, z, w, d, h, '#a8a197', ry); }", "if (zn === 'centre') OBJ('Building', x, z, ry, () => { const h = rr(7, 15); B(x, z, w, d, h, 1, pick(BRICK), { ry, shop: false }); parapet(x, z, w, d, h, '#a8a197', ry); });");
r("roofs.map(o => ({ m: o.m, c: o.wall }))", "roofs.map(o => o.twin = { m: o.m, c: o.wall, ob: o.ob })");
r("add(signs.build(), signM, false);", "signs.o = add(signs.build(), signM, false);");
r("{ const b = new Batch(); for (const [x, y, z, o, s] of clockAt)", "const clocks = new Batch(true); { const b = clocks; for (const [x, y, z, o, s] of clockAt)"); r("add(b.build(), clockM, false); }", "b.o = add(b.build(), clockM, false); }");
r("const tree = (x, z, s = rr(.8, 1.3)) => { trees.push(", "const tree = (x, z, s = rr(.8, 1.3)) => OBJ('Tree', x, z, 0, () => { trees.push("); r("solid(x, z, .6, .6, 3); };", "solid(x, z, .6, .6, 3); });");
r("const lamp = (x, z, nx, nz) => prop(lamps, {", "const lamp = (x, z, nx, nz) => OBJ('Lamp post', x, z, ryOf(nx, nz), () => prop(lamps, {"); r("solid(x, z, .3, .3, 6));", "solid(x, z, .3, .3, 6)));");
r("const bench = (x, z, ry) => { prop(", "const bench = (x, z, ry) => OBJ('Bench', x, z, ry, () => { prop("); r("solid(x, z, 1.9, .7, .62, -1, ry)); };", "solid(x, z, 1.9, .7, .62, -1, ry)); });");
r("if (ok(p)) rail.push({ m: mat4(p[0], 0, p[1], ryOf(fx, fz)) });", "if (ok(p)) OBJ('Railing', p[0], p[1], ryOf(fx, fz), () => rail.push({ m: mat4(p[0], 0, p[1], ryOf(fx, fz)) }));");
r("    for (const sd of [-1, 1]) {\n      let was;", "    for (const sd of [-1, 1]) { const mid = G.lane(e, 0, s0 + L / 2, sd * off); OBJ('Bridge side', mid[0], mid[1], ryOf(mid[2], mid[3]), () => {\n      let was;");
r("'#3f7068'); w = p; }\n      }\n    }", "'#3f7068'); w = p; }\n      }\n    }); }");
r("const q = G.at(e, s); S.box(q[0], -7, q[1], 3.2, 5.8, off * 2 + 1, '#a89d88', ryOf(q[2], q[3]));", "const q = G.at(e, s); OBJ('Bridge pier', q[0], q[1], ryOf(q[2], q[3]), () => S.box(q[0], -7, q[1], 3.2, 5.8, off * 2 + 1, '#a89d88', ryOf(q[2], q[3])));");
r("const arch = [], gird = [], a = new Batch()", "const arch = tracked([]), gird = tracked([]), a = new Batch()");
r("    (road ? gird : arch).push(m); if (!road)", "    OBJ(road ? 'Railway bridge' : 'Railway arch', x, z, ry, () => { (road ? gird : arch).push(m); if (!road)"); r("solid(x, z, 12.4, 8.8, DECK, 5.4, ry);", "solid(x, z, 12.4, 8.8, DECK, 5.4, ry); });");
r("const ry = ryOf(q[2], q[3]); const p = { m: mat4(q[0], 0, q[1], ry), c: pick(CARC), x: q[0], z: q[1], ry }; p.b = solid(q[0], q[1], 4, 1.75, 1.45, -1, ry); parked.push(p); }", "const ry = ryOf(q[2], q[3]); OBJ('Parked car', q[0], q[1], ry, () => { const p = { m: mat4(q[0], 0, q[1], ry), c: pick(CARC), x: q[0], z: q[1], ry }; p.b = solid(q[0], q[1], 4, 1.75, 1.45, -1, ry); parked.push(p); }, { car: true }); }");
const at3 = 'q[0], q[1], ';
r("{ prop(phones, { m: mat4(q[0], 0, q[1], ry) }, solid(q[0], q[1], 1, 1, 2.6, -1, ry)); }", `OBJ('Phone box', ${at3}ry, () => prop(phones, { m: mat4(q[0], 0, q[1], ry) }, solid(q[0], q[1], 1, 1, 2.6, -1, ry)));`);
r("{ prop(posts, { m: mat4(q[0], 0, q[1], ry) }, solid(q[0], q[1], .5, .5, 1.6)); }", `OBJ('Post box', ${at3}ry, () => prop(posts, { m: mat4(q[0], 0, q[1], ry) }, solid(q[0], q[1], .5, .5, 1.6)));`);
r("{ prop(bins, { m: mat4(q[0], 0, q[1]), c: '#23282c' }, solid(q[0], q[1], .6, .6, 1.2)); }", `OBJ('Litter bin', ${at3}0, () => prop(bins, { m: mat4(q[0], 0, q[1]), c: '#23282c' }, solid(q[0], q[1], .6, .6, 1.2)));`);
r("shelters.push({ m: mat4(q[0], 0, q[1], ry) }); solid(b[0], b[1], 4, .2, 2.4, -1, ry); }", `OBJ('Bus shelter', ${at3}ry, () => { shelters.push({ m: mat4(q[0], 0, q[1], ry) }); solid(b[0], b[1], 4, .2, 2.4, -1, ry); }); }`);
r("s * (e.hw + .45)); for (let k = 0; k < 6; k++) S.cyl", "s * (e.hw + .45)); OBJ('Crossing beacon', q[0], q[1], 0, () => { for (let k = 0; k < 6; k++) S.cyl"); r("solid(q[0], q[1], .2, .2, 2.8); }", "solid(q[0], q[1], .2, .2, 2.8); }); }");
r("  const build = (x, z, ry, w, l, h) => {\n", "  const build = (x, z, ry, w, l, h) => OBJ('Stunt ramp', x, z, ry, ob => {\n"); r("b = new Batch(), N = 10,", "b = new Batch(), N = 10; ob.ramp = r; const"); s = s.replace("ob.ramp = r; const H =", "ob.ramp = r; const H =");
r("claim(...loc(x, z, ry, l / 2, 0), l, w, ry);\n  };", "claim(...loc(x, z, ry, l / 2, 0), l, w, ry);\n  });");
r("o = { m: mat4(p[0], 0, p[1], ry), c: CARC[(i * 5 + 1) % CARC.length], x: p[0], z: p[1], ry }; o.b = solid(p[0], p[1], 4, 1.75, 1.45, -1, ry); parked.push(o); }", "o = { m: mat4(p[0], 0, p[1], ry), c: CARC[(i * 5 + 1) % CARC.length], x: p[0], z: p[1], ry }; OBJ('Parked car', p[0], p[1], ry, () => { o.b = solid(p[0], p[1], 4, 1.75, 1.45, -1, ry); parked.push(o); }, { car: true }); }");
r("const outer = [], lands", "const outer = tracked([]), lands"); r("continue; outer.push({ m: mat4(x, 0, z, R() * 7, rr(1.1, 2.1)), c: pick(['#5c8a3c', '#6f9a3f', '#4f7d3d', '#4a7434']) }); }", "continue; OBJ('Tree', x, z, 0, () => outer.push({ m: mat4(x, 0, z, R() * 7, rr(1.1, 2.1)), c: pick(['#5c8a3c', '#6f9a3f', '#4f7d3d', '#4a7434']) })); }");
r("for (const q of phones) glows.push([q.m.elements[12], 2, q.m.elements[14], 1.6, '#ffe0a0']);", "for (const q of phones) { making = q.ob; glows.push([q.m.elements[12], 2, q.m.elements[14], 1.6, '#ffe0a0']); making = null; }");
r("mat4(l.x, .06, l.z) })), false, false); pools", "mat4(l.x, .06, l.z) })), false, false, 400); pools");
r("b = new Batch();\n  for (const s of [-1, 1]) board(b, x + 4.6, 5.2", "b = new Batch(); OBJ('Metro sign', x + 4.6, z + 4, 0, () => {\n  for (const s of [-1, 1]) board(b, x + 4.6, 5.2"); r("glows.push([x + 4.6, 5.2, z + 4, 4, '#4f8cff']);", "glows.push([x + 4.6, 5.2, z + 4, 4, '#4f8cff']); });");
r("let glowM, glowG; {", "const lamps0 = lamps.length, SPARE = 1500; let glowM, glowG, glowN; {"); r("...glows], g = new T.BufferGeometry();", "...glows, ...Array.from({ length: SPARE }, () => [0, -99, 0, 1, '#fff'])], g = new T.BufferGeometry(); glowN = all.length - SPARE; // a few spare lights for things added in the editor\n ");
r("o = add(cellsS[k].build(), propMat); tiles.push({ o, x: (i + .5) * 220, z: (j + .5) * 220, far: 2600, from: 0 }); }", "o = cellsS[k].o = add(cellsS[k].build(), propMat); tiles.push(cellsS[k].tile = { o, x: (i + .5) * 220, z: (j + .5) * 220, far: 2600, from: 0 }); }");
r("add(glass.build(), lam({", "glass.o = add(glass.build(), lam({"); r("layer(yard, grassT, -24);", "yard.o = layer(yard, grassT, -24);");
r("const heads = []; {", "const heads = tracked([]); {"); r("const b = new Batch(), poles = [];", "const b = new Batch(), poles = tracked([]);");
r("a.e.hw + .6); poles.push(", "a.e.hw + .6); OBJ('Traffic light', q[0], q[1], ryOf(q[2], q[3]), () => { poles.push("); r("n, a, k, c: 0 }); }", "n, a, k, c: 0 }); }); }");
r("new T.MeshBasicMaterial(), heads, false, false); headI", "new T.MeshBasicMaterial(), heads, false, false, 300); heads.forEach((h, i) => h.at = [{ o: headI, i }]); headI");
// --- damage keeps an object's new size
r("o.quaternion.setFromRotationMatrix(M1.extractRotation(e.m)); scene.add(o); vanish(e);", "o.quaternion.setFromRotationMatrix(M1.extractRotation(e.m)); o.position.y = m[13]; o.scale.setFromMatrixScale(e.m); scene.add(o); vanish(e);");
// --- the lift and the metro follow their buildings
r("  const [x, z] = TOWER, a = me.x - x, b = me.z - z; if (me.y > 60 && me.y < 76 && Math.abs(a) < 11 && Math.abs(b) < 11)", "  const tw = (a, y, b) => { const p = new V3(TOWER[0] + a, y, TOWER[1] + b); return TOWER.ob.D ? p.applyMatrix4(TOWER.ob.D) : p; }, top = tw(0, 68, 0), foot = tw(0, 0, 14.5), to = (p, o) => Object.assign(me, { x: p.x, y: p.y, z: p.z }, o); if (!TOWER.ob.del && me.y > top.y - 8 && me.y < top.y + 8 && Math.hypot(me.x - top.x, me.z - top.z) < 15)");
r("f: () => { me.x = x; me.z = z + 16.5; me.y = 0; me.yaw = PI; me.pitch = 0; } };", "f: () => to(tw(0, 0, 16.5), { yaw: PI, pitch: 0 }) };");
r("if (me.y < 3 && Math.hypot(a, b - 14.5) < 5) return", "if (!TOWER.ob.del && Math.abs(me.y - foot.y) < 3 && Math.hypot(me.x - foot.x, me.z - foot.z) < 5) return");
r("f: () => { me.x = x + 8.6; me.z = z - 7.4; me.y = 68; me.yaw = -1; me.pitch = -.14; me.fly = false; flyUI(); } };", "f: () => { to(tw(8.6, 68, -7.4), { yaw: -1, pitch: -.14, fly: false }); flyUI(); } };");
r("  if (me.y < 3 && Math.hypot(me.x - METRO[0], me.z - METRO[1] - 3) < 7) return", "  const ms = new V3(METRO[0], 0, METRO[1] + 3); if (METRO.ob.D) ms.applyMatrix4(METRO.ob.D); if (!METRO.ob.del && Math.abs(me.y - ms.y) < 3 && Math.hypot(me.x - ms.x, me.z - ms.z) < 7) return");
// --- traffic goes round anything you leave in the road
r("  for (const f of flying) if (f.tall && f.rest)", "  for (const b of ed.inRoad) put({ x: b.x, z: b.z, w: b.w, d: b.d, c: b.c, s: b.s });\n  for (const f of flying) if (f.tall && f.rest)");
// --- the map can be redrawn
r("const mx = x => x / K + M.CX, mz = z => z / K + M.CY;\n{\n  const g = mapC.getContext('2d'); g.scale", "const mx = x => x / K + M.CX, mz = z => z / K + M.CY;\nconst drawMap = () => {\n  const g = mapC.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.scale");
r("for (const t of trees) { const e = t.m.elements; g.fillStyle", "for (const t of trees) { if (t.ob?.del) continue; const e = t.m.elements; g.fillStyle"); r("g.setLineDash([]); });\n}\nconst arrow", "g.setLineDash([]); });\n}; drawMap();\nconst arrow");
r("const e = b.m.elements; if (b.s[2] > 1) continue;", "const e = b.m.elements; if (b.s[2] > 1 || b.ob?.del) continue;"); r("for (const r of RAMPS) if (r !== RAMPS[1])", "for (const r of RAMPS) if (r !== RAMPS[1] && !r.gone)"); r("let h = 0; for (const r of RAMPS) { if (Math.abs", "let h = 0; for (const r of RAMPS) { if (r.gone || Math.abs");
// --- the editor itself, and its place in the main loop
r("// ---------- main loop ----------\n", `// ---------- editor (editor.js) ----------
const ed = cityEditor({ T, V3, $, C, scene, cam, gl, objs, tiles, solid, unsolid, hash, near, pushOut, at, DRIVE, B0, lamps, lamps0, pools, glowG, glowN, SPARE, glows, clocks, heads, headI, lists: [trees, lamps, benches, bins, rail, phones, posts, shelters, parked, bl], RAMPS, me, hero, keys, say, person, drawMap, mat4, isTouch,
  open() { document.exitPointerLock?.(); for (const k in keys) keys[k] = false; stick.x = stick.y = 0; map(false); engine(0, 0, 0); $('hud').hidden = true; $('hint').hidden = true; hintWas = ''; if (!me.car && !me.act && !me.rag) { hero.visible = true; hero.position.set(me.x, me.y + .95, me.z); hero.rotation.set(0, me.third ? me.face : me.yaw + PI, 0); } },
  close() { $('hud').hidden = false; for (const k in keys) keys[k] = false; if (!me.third && !me.act && !me.rag) hero.visible = false; drawMap(); if (!me.car && !me.fly && me.y < 3 && near(me.x, me.z).some(b => b.y0 < me.y + 1.6 && b.y1 > me.y + .45 && pushOut(b, me.x, me.z, .2))) { const q = go(me.x, me.z); if (q) { me.x = q[0]; me.z = q[1]; me.y = 0; } } } });
$('bed').onclick = e => { e.target.blur(); ed.open(); };

// ---------- main loop ----------
`);
r("addEventListener('keydown', e => { if (!me.on || e.ctrlKey", "addEventListener('keydown', e => { if (ed.on) return; if (!me.on || e.ctrlKey"); r("if (e.code === 'KeyV') person();", "if (e.code === 'KeyV') person(); if (e.code === 'KeyB') { ed.open(); return; }");
r("T0 += dt; U.time.value = T0; moveDoors(dt); hour = (hour + dt / 55) % 24; light(); paintSignals(T0); moveCars(dt, T0); moveTrains(dt);\n  if (me.on && !shot) {", "const still = ed.on && ed.frozen; T0 += dt; U.time.value = T0; if (!ed.on) { moveDoors(dt); hour = (hour + dt / 55) % 24; } light(); if (!still) { paintSignals(T0); moveCars(dt, T0); moveTrains(dt); }\n  if (ed.on) { ed.tick(dt); focus.x = cam.position.x; focus.z = cam.position.z; }\n  else if (me.on && !shot) {");
r("  movePeds(dt); // after", "  if (!still) movePeds(dt); // after");
r("t.o.visible = d < t.far && d >= t.from; }", "t.o.visible = d < t.far * (ed.on && !t.pair ? 2.2 : 1) + (t.grow || 0) && d >= t.from; }");
r("  gl.render(scene, cam); frames++;", "  gl.render(scene, cam); if (ed.on) ed.draw(); frames++;");
r("self.riverview = { PED,", "self.riverview = { ed, objs, solidsAt: near, PED,");
fs.writeFileSync(path.join(D, '../../city.js'), s); console.log('ok', s.length);
