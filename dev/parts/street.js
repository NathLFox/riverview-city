// ---------- bridges and riverside ----------
const trees = [], lamps = [], benches = [], bins = [], rail = [], phones = [], posts = [], shelters = [];
const clearOf = (x, z, r, bad) => { for (const [a, b] of [[0, 0], [r, 0], [-r, 0], [0, r], [0, -r]]) { const v = at(x + a, z + b); if (!(v & LAND) || v & bad) return false; } return true; };
const tree = (x, z, s = rr(.8, 1.3)) => { trees.push({ m: mat4(x, 0, z, R() * 7, s, s * rr(.9, 1.2), s), c: pick(['#6f9a3f', '#5c8a3c', '#83a545', '#4f7d3d', '#4a7434', '#b98f3e']) }); solid(x, z, .6, .6, 3); };
const lamp = (x, z, nx, nz) => { lamps.push({ x: x + nx * 1.7, z: z + nz * 1.7, m: mat4(x, 0, z, ryOf(nx, nz)) }); solid(x, z, .3, .3, 6); };
const bench = (x, z, ry) => { benches.push({ m: mat4(x, 0, z, ry) }); solid(x, z, 1.9, .7, .62, -1, ry); };
for (const b of banks) {
  const s = sideOf(b); along(b, 3).forEach(([x, z, fx, fz], i) => {
    if (x < B0.x0 || x > B0.x1 || z < B0.z0 || z > B0.z1) return; const nx = fz * s, nz = -fx * s, q = o => [x + nx * o, z + nz * o], ok = p => !(at(p[0], p[1]) & (ROAD | RAIL));
    let p = q(.5); if (ok(p)) rail.push({ m: mat4(p[0], 0, p[1], ryOf(fx, fz)) }); p = q(4); if (i % 12 === 5 && ok(p)) lamp(p[0], p[1], -nx, -nz); p = q(3.6); if (i % 16 === 10 && ok(p)) bench(p[0], p[1], Math.atan2(-nx, -nz));
  });
}
for (const e of G.edges) {
  const runs = []; let a = -1; for (let s = 0; s <= e.len; s += 1.5) { const p = G.at(e, s), wet = !(at(p[0], p[1]) & LAND) && p[1] > B0.z0; if (wet && a < 0) a = s; if (!wet && a >= 0) { runs.push([a, s]); a = -1; } }
  for (const [r0, r1] of runs) {
    const s0 = Math.max(0, r0 - 5), s1 = Math.min(e.len, r1 + 5), L = s1 - s0, n = Math.ceil(L / 3), off = e.hw + e.sw + .1, kind = e.c === 4 ? 0 : e.id % 3, col = kind === 1 ? '#51606b' : '#c9bda4';
    for (const sd of [-1, 1]) {
      let was; for (let k = 0; k <= n; k++) {
        const q = G.lane(e, 0, s0 + L * k / n, sd * off);
        if (was) { const l = Math.hypot(q[0] - was[0], q[1] - was[1]), x = (q[0] + was[0]) / 2, z = (q[1] + was[1]) / 2, ry = ryOf(q[0] - was[0], q[1] - was[1]); S.box(x, -1.5, z, l + .1, 2.4, .45, col, ry); S.box(x, .9, z, l + .1, .22, .62, kind === 1 ? '#3f4c56' : '#ddd2ba', ry); solid(x, z, l + .1, .6, 1.5, -5, ry); if (k % 4 === 0 && kind !== 1) S.box(q[0], -1.5, q[1], .95, 3.1, .95, '#ddd2ba', ry); } was = q;
      }
      if (kind === 1 && L > 40) { // steel arch above the deck
        const m = Math.ceil(L / 4), hy = u => L * .68 * u * (1 - u) + .9; let w;
        for (let k = 0; k <= m; k++) { const q = G.lane(e, 0, s0 + L * k / m, sd * off), y = hy(k / m), p = new V3(q[0], y, q[1]); if (w) { const v = p.clone().sub(w), g = new T.BoxGeometry(v.length() + .2, .9, .7), c = w.clone().add(p).multiplyScalar(.5); g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new V3(1, 0, 0), v.clone().normalize())); S.geo(g, new T.Matrix4().makeTranslation(c.x, c.y, c.z), '#3f7068'); } if (k && k < m) S.box(q[0], 1, q[1], .16, Math.max(.1, y - 1), .16, '#3f7068'); w = p; }
      }
    }
    for (let s = r0 + 12; s < r1 - 8; s += 24) { const q = G.at(e, s); S.box(q[0], -7, q[1], 3.2, 5.8, off * 2 + 1, '#a89d88', ryOf(q[2], q[3])); }
  }
}

// ---------- railway on its viaduct ----------
const DECK = 6.7;
{
  const arch = [], gird = [], a = new Batch(), b = new Batch(), s = new T.Shape(), brick = '#8a5646', steel = '#3f7068';
  s.moveTo(-6.1, -7); s.lineTo(-4.6, -7); s.lineTo(-4.6, 2.5); s.absellipse(0, 2.5, 4.6, 3.2, PI, 0, true); s.lineTo(4.6, -7); s.lineTo(6.1, -7); s.lineTo(6.1, 6.4); s.lineTo(-6.1, 6.4); a.geo(new T.ExtrudeGeometry(s, { depth: 8.4, bevelEnabled: false, curveSegments: 8 }).translate(0, 0, -4.2), null, brick);
  const track = b => { b.box(0, 6.4, 0, 12.3, .12, 8.2, '#6b6258'); for (const z of [-2.75, -1.25, 1.25, 2.75]) b.box(0, 6.62, z, 12.3, .14, .1, '#b9b4ab'); for (let x = -5.5; x < 6; x += 1) for (const z of [-2, 2]) b.box(x, 6.52, z, .28, .1, 2.5, '#4a3a2e'); };
  for (const z of [-4.35, 4.35]) a.box(0, 5.9, z, 12.3, .4, .7, '#b9a68c').box(0, 6.3, z, 12.3, 1, .4, brick).box(0, 7.3, z, 12.3, .18, .56, '#b9a68c'); track(a);
  b.box(0, 5.5, 0, 12.3, .95, 8, '#39504c'); for (const z of [-4.3, 4.3]) { b.box(0, 5, z, 12.3, 3, .3, steel).box(0, 7.95, z, 12.3, .2, .7, steel); for (let x = -5; x < 6; x += 2) b.box(x, 5, z, .16, 3, .6, '#355f58'); } track(b);
  for (const r of rails) for (const [x, z, fx, fz] of along(r, 12)) {
    if (Math.abs(x) > 2600 || Math.abs(z) > 2200) continue; const ry = ryOf(fx, fz), m = { m: mat4(x, 0, z, ry) }; let road = false;
    for (let u = -7; u <= 7; u += 1.4) for (const w of [-4.5, 0, 4.5]) if (at(x + fx * u - fz * w, z + fz * u + fx * w) & ROAD) road = true;
    (road ? gird : arch).push(m); if (!road) for (const s of [-1, 1]) solid(x + fx * s * 5.35, z + fz * s * 5.35, 1.6, 8.6, 6.4, -9, ry); solid(x, z, 12.4, 8.8, DECK, 5.4, ry);
  }
  chunk(a.build(), lam(), arch, { cell: 260 }); chunk(b.build(), lam(), gird, { cell: 260 });
}
// ---------- street furniture ----------
const parked = [], CARC = ['#8f1f28', '#e9e6df', '#2b2f36', '#27497c', '#8d949c', '#b9bec2', '#2f6b5e', '#b4382c', '#6f7f8c', '#d8cfae', '#3a5f3f', '#16181c'];
for (const e of G.edges) {
  if (e.c > 3) continue; const mid = G.at(e, e.len / 2), zn = zoneAt(mid[0], mid[1]), busy = zn === 'centre' || zn === 'old', work = zn === 'docks' || zn === 'industry';
  for (const d of [0, 1]) {
    const lo = e.trim[d] + 5, hi = e.len - e.trim[1 - d] - 5, put = (s, o) => { const q = G.lane(e, d, s, o); return [q[0], q[1], q[2], q[3], -q[3], q[2], at(q[0], q[1])]; };
    for (let s = lo + (d ? 17 : 2); s < hi; s += 34) { const q = put(s, e.hw + .6); lamp(q[0], q[1], q[4], q[5]); }
    if (e.c > 1) for (let s = lo + 3; s < hi - 2; s += 6.2) if (R() < (work ? .12 : .36) && !(e.zeb && Math.abs(s - (d ? e.len - e.zeb : e.zeb)) < 11)) { const q = put(s, e.hw - .95); if (!(q[6] & LAND)) continue; const ry = ryOf(q[2], q[3]); parked.push({ m: mat4(q[0], 0, q[1], ry), c: pick(CARC) }); solid(q[0], q[1], 4, 1.75, 1.45, -1, ry); }
    for (let s = lo + 8; s < hi; s += 13) {
      const r = R(), q = put(s, e.hw + .75); if (!(q[6] & LAND)) continue; const ry = Math.atan2(q[4], q[5]);
      if (e.c === 1 && r < .42 && !work) tree(q[0], q[1], rr(.75, 1)); else if (busy && r > .93) { phones.push({ m: mat4(q[0], 0, q[1], ry) }); solid(q[0], q[1], 1, 1, 2.6, -1, ry); } else if (r > .895 && !work) { posts.push({ m: mat4(q[0], 0, q[1], ry) }); solid(q[0], q[1], .5, .5, 1.6); } else if (r > .8) { bins.push({ m: mat4(q[0], 0, q[1]), c: '#23282c' }); solid(q[0], q[1], .6, .6, 1.2); }
    }
    if (e.c === 1 && e.len > 90 && d === e.id % 2) { const q = put(lo + 18, e.hw + 2.5); if ((q[6] & LAND) && !(q[6] & BUILT)) { const ry = Math.atan2(q[4], q[5]), b = loc(q[0], q[1], ry, 0, -.6); shelters.push({ m: mat4(q[0], 0, q[1], ry) }); solid(b[0], b[1], 4, .2, 2.4, -1, ry); } }
  }
}
for (const e of zebras) for (const s of [-1, 1]) { const q = G.lane(e, 0, e.zeb + 2.1 * s, s * (e.hw + .45)); for (let k = 0; k < 6; k++) S.cyl(q[0], k * .45, q[1], .07, .07, .45, k % 2 ? '#1a1a1a' : '#f4f4f0', 6); S.geo(new T.SphereGeometry(.2, 8, 6), mat4(q[0], 2.85, q[1]), '#ff9a1f'); glows.push([q[0], 2.85, q[1], 1.3, '#ff9a2a']); solid(q[0], q[1], .2, .2, 2.8); }
for (const p of paths) along(p, 22).forEach(([x, z, fx, fz], i) => { const a = x - fz * 2.4, b = z + fx * 2.4; if (!clearOf(a, b, 1, ROAD | RAIL | BUILT)) return; if (i % 2) bench(a, b, Math.atan2(fz, -fx)); else lamp(a, b, fz, -fx); });
// trees: thick in the parks, dotted through gardens, and fields beyond the map
const LEAFY = { centre: .05, docks: .02, industry: .05, old: .14, west: .3, east: .34, oak: .32 };
for (let x = B0.x0 + 4; x < B0.x1; x += 9.5) for (let z = B0.z0 + 4; z < B0.z1; z += 9.5) {
  const a = x + rr(-4, 4), b = z + rr(-4, 4), v = at(a, b); if (!(v & LAND) || v & (ROAD | RAIL | BUILT | SOFT)) continue; const wood = Math.sin(a * .021 + 1) * Math.cos(b * .026) + Math.sin(a * .05 + b * .043) * .5, park = v & GREEN;
  if (R() > (park ? .38 + wood * .42 : LEAFY[zoneAt(a, b)]) || !clearOf(a, b, 2.3, ROAD | RAIL | BUILT | SOFT)) continue; tree(a, b, park ? rr(1, 1.9) : rr(.7, 1.15));
}
const outer = [], lands = Object.values(land);
for (let k = 0; k < 2600; k++) { const x = rr(B0.x0 - 620, B0.x1 + 620), z = rr(B0.z0 - 620, B0.z1 + 620); if ((x > B0.x0 - 4 && x < B0.x1 + 4 && z > B0.z0 - 4 && z < B0.z1 + 4) || Math.sin(x * .018) * Math.cos(z * .02) < -.1 || !lands.some(p => inPoly(x, z, p)) || (z < B0.z0 && G.edges.some(e => e.c < 4 && Math.abs(x - e.p[0][0]) < 14))) continue; outer.push({ m: mat4(x, 0, z, R() * 7, rr(1.1, 2.1)), c: pick(['#5c8a3c', '#6f9a3f', '#4f7d3d', '#4a7434']) }); }
{
  const treeG = (det, n) => {
    const t = new Batch(); t.cyl(0, 0, 0, .2, .13, 2.6, '#8f7a62', n); const blob = (x, y, z, r, s) => { const g = new T.IcosahedronGeometry(r, det), p = g.attributes.position; if (det) for (let i = 0; i < p.count; i++) { const k = 1 + .16 * Math.sin(p.getX(i) * 5.1 + s) * Math.cos(p.getZ(i) * 4.3 + p.getY(i) * 3 + s); p.setXYZ(i, p.getX(i) * k, p.getY(i) * k * .92, p.getZ(i) * k); } g.computeVertexNormals(); t.geo(g, mat4(x, y, z), s % 2 ? '#fff' : '#d9dcc8'); };
    if (det) { blob(0, 3.7, 0, 1.55, 1); blob(.75, 4.6, .35, 1.05, 2); blob(-.7, 4.35, -.45, 1.1, 3); } else { blob(0, 3.8, 0, 1.75, 1); blob(.2, 4.8, .1, 1.15, 2); } return t.build();
  }, nearT = treeG(1, 6), farT = treeG(0, 3), red = '#c4161f', iron = '#26343f', dark = '#2a2f36', post = '#4a5258';
  chunk(nearT, lam(), trees, { cell: 110, far: 210 }); chunk(farT, lam(), trees, { cell: 110, from: 210, far: 1700 }); chunk(farT, lam(), outer, { cell: 500, cast: false });
  const l = new Batch(); l.cyl(0, 0, 0, .16, .12, .9, '#3a4248', 8).cyl(0, 0, 0, .07, .06, 5.4, post, 6).box(.85, 5.35, 0, 1.75, .08, .08, post).box(1.6, 5.2, 0, .7, .16, .3, post).box(1.6, 5.15, 0, .55, .06, .22, '#fff3d0'); chunk(l.build(), lam(), lamps, { far: 420 });
  const b = new Batch(); for (let k = 0; k < 3; k++) { b.box(0, .44, -.2 + k * .2, 1.8, .06, .15, '#96683f'); if (k < 2) b.box(0, .66 + k * .2, -.33, 1.8, .14, .05, '#96683f'); } for (const s of [-.7, .7]) b.box(s, 0, 0, .08, .46, .5, dark).box(s, .4, -.34, .08, .5, .05, dark); chunk(b.build(), lam(), benches, { far: 240 });
  const c = new Batch(); c.cyl(0, 0, 0, .28, .32, .9, '#fff', 10).cyl(0, .9, 0, .35, .25, .12, '#c9a23a', 10); chunk(c.build(), lam(), bins, { far: 220 });
  const r = new Batch(); for (const x of [-1.5, 0]) r.box(x, 0, 0, .1, 1.1, .1, iron); for (const y of [.45, 1.08]) r.box(0, y, 0, 3.05, .07, .07, iron); for (let x = -1.2; x < 1.5; x += .3) r.box(x, .5, 0, .03, .58, .03, iron); chunk(r.build(), lam(), rail, { far: 330, cast: false });
  const p = new Batch(); p.box(0, 0, 0, .95, .25, .95, red).box(0, 2.2, 0, .95, .32, .95, red).box(0, 2.52, 0, .7, .12, .7, red).box(0, .25, 0, .78, 1.95, .78, '#a9c4cc').box(0, 2.28, .48, .7, .16, .02, '#fff6e4').box(0, 2.28, -.48, .7, .16, .02, '#fff6e4'); for (const x of [-.43, .43]) for (const z of [-.43, .43]) p.box(x, .25, z, .1, 1.95, .1, red); for (let y = .6; y < 2.2; y += .36) p.box(0, y, 0, .84, .04, .84, red); chunk(p.build(), lam(), phones, { far: 420 }); for (const q of phones) glows.push([q.m.elements[12], 2, q.m.elements[14], 1.6, '#ffe0a0']);
  const o = new Batch(); o.cyl(0, 0, 0, .26, .26, .18, '#1a1a1a', 12).cyl(0, .18, 0, .23, .23, 1.2, red, 12).cyl(0, 1.38, 0, .29, .2, .16, red, 12).box(0, 1.15, .22, .26, .05, .04, '#1a1a1a').box(0, .8, .225, .2, .24, .02, '#fff6e4'); chunk(o.build(), lam(), posts, { far: 300 });
  const h = new Batch(); for (const x of [-1.9, 1.9]) h.box(x, 0, -.6, .1, 2.4, .1, dark).box(x, 0, .5, .1, 2.4, .1, dark); h.box(0, 2.4, 0, 4.1, .12, 1.6, dark).box(0, .5, -.6, 3.8, 1.7, .04, '#b9d2da').box(0, .5, -.35, 2.8, .08, .35, '#b3262e').cyl(2.5, 0, .5, .05, .05, 2.9, dark, 6).box(2.5, 2.4, .5, .6, .6, .06, '#b3262e').box(2.5, 2.6, .54, .45, .2, .02, '#fff'); chunk(h.build(), lam(), shelters, { far: 420 });
}
const softT = canvasTex(64, 64, g => { const q = g.createRadialGradient(32, 32, 0, 32, 32, 32); q.addColorStop(0, '#fff'); q.addColorStop(.35, '#888'); q.addColorStop(1, '#000'); g.fillStyle = q; g.fillRect(0, 0, 64, 64); });
const addM = o => new T.MeshBasicMaterial({ map: softT, blending: T.AdditiveBlending, transparent: true, depthWrite: false, fog: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8, ...o });
const poolM = addM({ color: 0xffa245 }), pools = inst(new T.PlaneGeometry(15, 15).rotateX(-PI / 2), poolM, lamps.map(l => ({ m: mat4(l.x, .06, l.z) })), false, false); pools.frustumCulled = false;
{ // metro sign
  const [x, z] = METRO, t = canvasTex(128, 128, g => { g.fillStyle = '#1d56b0'; g.fillRect(0, 0, 128, 128); g.strokeStyle = g.fillStyle = '#fff'; g.lineWidth = 6; g.strokeRect(6, 6, 116, 116); g.font = '800 100px Arial'; g.textAlign = 'center'; g.fillText('M', 64, 101); }), b = new Batch();
  for (const s of [-1, 1]) board(b, x + 4.6, 5.2, z + 4 + s * .13, 0, s, 1.9, 1.9); S.box(x + 4.6, 4.2, z + 4, 2, 2, .2, '#1d56b0'); S.box(x + 4.6, 0, z + 4, .18, 4.3, .18, '#2a2f36'); add(b.build(), new T.MeshBasicMaterial({ map: t }), false); glows.push([x + 4.6, 5.2, z + 4, 4, '#4f8cff']);
}
//GLOWS
chunk(new T.BoxGeometry(1, 1, 1).translate(0, .5, 0), new T.MeshLambertMaterial(), boxes, { cell: 220, far: 1300 });
for (const k in cellsS) { const [i, j] = k.split(',').map(Number), o = add(cellsS[k].build(), propMat); tiles.push({ o, x: (i + .5) * 220, z: (j + .5) * 220, far: 2600, from: 0 }); }
add(glass.build(), lam({ transparent: true, opacity: .22, depthWrite: false }), false, false);
