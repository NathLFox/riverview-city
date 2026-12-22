// ---------- the lie of the land ----------
const M = RV, K = M.K, X = x => (x - M.CX) * K, Z = y => (y - M.CY) * K, W2 = a => a.map(p => [X(p[0]), Z(p[1])]), G = roadGraph(M);
const soft = (a, n = 2) => { for (; n--;) { const o = [a[0]]; for (let i = 0; i < a.length - 1; i++) { const p = a[i], q = a[i + 1]; o.push([p[0] * .75 + q[0] * .25, p[1] * .75 + q[1] * .25], [p[0] * .25 + q[0] * .75, p[1] * .25 + q[1] * .75]); } o.push(a[a.length - 1]); a = o; } return a; };
const round = a => soft([...a, a[0]]).slice(0, -1);
const inPoly = (x, z, p) => { let c = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if ((p[i][1] > z) !== (p[j][1] > z) && x < (p[j][0] - p[i][0]) * (z - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]) c = !c; return c; };
const along = (pts, step) => { const o = []; let d = 0; for (let i = 0; i < pts.length - 1; i++) { const a = pts[i], b = pts[i + 1], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (!L) continue; const fx = (b[0] - a[0]) / L, fz = (b[1] - a[1]) / L; for (; d < L; d += step) o.push([a[0] + fx * d, a[1] + fz * d, fx, fz]); d -= L; } return o; };
const land = Object.fromEntries(Object.entries(M.land).map(([k, p]) => [k, W2(p)])), lakes = M.lakes.map(l => round(W2(l))), parks = M.parks.map(p => round(W2(p))), paths = M.paths.map(p => soft(W2(p))), rails = M.rails.map(r => soft(W2(r))), banks = M.banks.map(W2), coast = W2(M.coast);
const B0 = { x0: X(0), x1: X(M.W), z0: Z(0), z1: Z(M.H) };
// one-metre grid saying what is where
const LAND = 1, ROAD = 2, RAIL = 4, GREEN = 8, BUILT = 16, DRIVE = 32, SHORE = 64, SOFT = 128;
const GX = Math.floor(X(-12)), GZ = Math.floor(Z(-12)), GW = Math.ceil(1362 * K), GH = Math.ceil(1046 * K), grid = new Uint8Array(GW * GH);
const at = (x, z) => { const i = Math.floor(x - GX), j = Math.floor(z - GZ); return i < 0 || j < 0 || i >= GW || j >= GH ? 0 : grid[j * GW + i]; };
{
  const c = document.createElement('canvas'); c.width = GW; c.height = GH; const g = c.getContext('2d', { willReadFrequently: true });
  const put = (bit, draw, clear) => { g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, GW, GH); g.translate(-GX, -GZ); draw(); const d = new Uint32Array(g.getImageData(0, 0, GW, GH).data.buffer); for (let i = 0; i < d.length; i++) if (d[i] >>> 24 > 127) { if (clear) grid[i] &= ~bit; else grid[i] |= bit; } };
  const fill = p => { g.beginPath(); p.forEach(q => g.lineTo(q[0], q[1])); g.closePath(); g.fill(); }, line = (p, w) => { g.lineWidth = w; g.beginPath(); p.forEach(q => g.lineTo(q[0], q[1])); g.stroke(); };
  g.lineCap = g.lineJoin = 'round';
  put(LAND, () => Object.values(land).forEach(fill)); put(LAND, () => lakes.forEach(fill), true);
  put(ROAD, () => G.edges.forEach(e => line(e.p, (e.hw + e.sw) * 2))); put(DRIVE, () => G.edges.forEach(e => e.c < 4 && line(e.p, e.hw * 2)));
  put(RAIL, () => rails.forEach(r => line(r, 13))); put(GREEN, () => parks.forEach(fill)); put(SHORE, () => { banks.forEach(b => line(b, 15)); line(coast, 34); });
  put(SOFT, () => { paths.forEach(p => line(p, 6)); lakes.forEach(l => { fill(l); line([...l, l[0]], 8); }); for (const [x, y, w, h, r] of M.pitches) { g.save(); g.translate(X(x), Z(y)); g.rotate(r); g.fillRect(-w * K / 2 - 5, -h * K / 2 - 5, w * K + 10, h * K + 10); g.restore(); } });
}
const loc = (x, z, ry, a, b) => { const c = Math.cos(ry), s = Math.sin(ry); return [x + a * c + b * s, z - a * s + b * c]; };
const sweep = (x, z, w, d, ry, f) => { const n = Math.ceil(w / .9), m = Math.ceil(d / .9); for (let i = 0; i <= n; i++) for (let j = 0; j <= m; j++) { const p = loc(x, z, ry, (i / n - .5) * w, (j / m - .5) * d); if (f(p[0], p[1]) === false) return false; } return true; };
const free = (x, z, w, d, ry, bad = ROAD | RAIL | GREEN | BUILT | SHORE | SOFT) => { const ok = (a, b) => { const v = at(a, b); return !!(v & LAND) && !(v & bad); }; for (const [a, b] of [[0, 0], [-.5, -.5], [.5, -.5], [.5, .5], [-.5, .5]]) { const p = loc(x, z, ry, a * w, b * d); if (!ok(p[0], p[1])) return false; } return sweep(x, z, w, d, ry, ok); };
const claim = (x, z, w, d, ry, bit = BUILT) => sweep(x, z, w, d, ry, (a, b) => { const i = Math.floor(a - GX), j = Math.floor(b - GZ); if (i >= 0 && j >= 0 && i < GW && j < GH) grid[j * GW + i] |= bit; });
const zoneAt = (x, z) => { const a = x / K + M.CX, b = z / K + M.CY; if (inPoly(x, z, land.A)) return 'west'; if (inPoly(x, z, land.C)) return a < 1034 ? 'old' : 'east'; if (inPoly(x, z, land.D)) return b > 798 + a * .2325 ? 'industry' : 'oak'; return a > 712 && b < 318 ? 'docks' : a < 46 && b < 640 ? 'west' : (a < 357 && b > 430) || b > 728 ? 'industry' : 'centre'; };

// ---------- collision ----------
const cells = new Map(), CS = 24;
const solid = (x, z, w, d, y1, y0 = -9, ry = 0) => {
  const b = { x, z, w: w / 2, d: d / 2, c: Math.cos(ry), s: Math.sin(ry), y0, y1 }, ex = Math.abs(b.w * b.c) + Math.abs(b.d * b.s) + 1, ez = Math.abs(b.w * b.s) + Math.abs(b.d * b.c) + 1;
  for (let i = Math.floor((x - ex) / CS); i <= Math.floor((x + ex) / CS); i++) for (let j = Math.floor((z - ez) / CS); j <= Math.floor((z + ez) / CS); j++) { const k = i * 4096 + j; cells.has(k) || cells.set(k, []); cells.get(k).push(b); }
};
const near = (x, z) => cells.get(Math.floor(x / CS) * 4096 + Math.floor(z / CS)) || [];
const dry = (x, z) => (at(x, z) & (LAND | ROAD)) !== 0;

// ---------- tiles: only nearby detail is drawn ----------
const tiles = [], tileOf = (x, z, c) => Math.floor(x / c) + ',' + Math.floor(z / c);
const chunk = (geo, mat, list, { far = 9999, from = 0, cell = 170, cast = true, recv = true, attr } = {}) => {
  const by = {}; for (const e of list) (by[tileOf(e.m.elements[12], e.m.elements[14], cell)] ||= []).push(e);
  for (const k in by) { const l = by[k], [i, j] = k.split(',').map(Number); let g = geo; if (attr) { g = geo.clone(); g.setAttribute('iS', new T.InstancedBufferAttribute(new Float32Array(l.flatMap(e => e.s)), 3)); } const o = inst(g, mat, l, cast, recv); o.computeBoundingSphere(); tiles.push({ o, x: (i + .5) * cell, z: (j + .5) * cell, far, from }); }
};
const boxes = [], cellsS = {}, cellS = (x, z) => cellsS[tileOf(x, z, 220)] ||= new Batch();
const S = {
  box: (x, y, z, w, h, d, c, ry = 0) => { boxes.push({ m: mat4(x, y, z, ry, w, h, d), c }); },
  cyl: (x, ...a) => cellS(x, a[1]).cyl(x, ...a), quad: (o, ...a) => cellS(o.x, o.z).quad(o, ...a),
  geo: (g, m, c) => { let x, z; if (m) { x = m.elements[12]; z = m.elements[14]; } else { g.computeBoundingSphere(); x = g.boundingSphere.center.x; z = g.boundingSphere.center.z; } return cellS(x, z).geo(g, m, c); } };
// a box placed in a building's own directions: a along the street, b towards it
const LB = (x, z, ry, a, y, b, w, h, d, c) => { const p = loc(x, z, ry, a, b); S.box(p[0], y, p[1], w, h, d, c, ry); };
const ryOf = (fx, fz) => Math.atan2(-fz, fx);

// ---------- ground: flat layers painted back to front ----------
const asphalt = speckle('#55575d', '#8f9197', 2600), grassT = speckle('#5c8a3b', '#9dbb55', 5200), roughT = speckle('#8f8779', '#5e574c', 3200), dirtT = speckle('#d0b98c', '#a58b5c', 2600);
const paving = speckle('#b4ada2', '#857e74', 1500, g => { g.strokeStyle = '#8b8479'; g.lineWidth = 3; for (let i = 0; i <= 2; i++) { g.strokeRect(i * 128, 0, 128, 128); g.strokeRect(i * 128 - 64, 128, 128, 128); } });
const cobble = speckle('#9c9284', '#5f574c', 1200, g => { g.strokeStyle = '#6b6255'; g.lineWidth = 4; for (let j = 0; j < 8; j++) for (let i = -1; i < 6; i++) g.strokeRect(i * 48 + j % 2 * 24, j * 32, 48, 32); });
const layer = (b, map, order) => { const m = add(b.build(), lam({ map, depthFunc: T.AlwaysDepth }), false); m.renderOrder = order; m.frustumCulled = false; return m; };
const flatTri = (b, a, q, r, col, uvs) => { const k = C(col), up = (q[0] - a[0]) * (r[1] - a[1]) - (q[1] - a[1]) * (r[0] - a[0]) < 0 ? [a, q, r] : [a, r, q]; for (const v of up) { b.p.push(v[0], 0, v[1]); b.n.push(0, 1, 0); b.c.push(k.r, k.g, k.b); b.u.push(v[0] / uvs, -v[1] / uvs); } };
const polyFlat = (b, p, col = '#fff', uvs = 6) => { for (const f of T.ShapeUtils.triangulateShape(p.map(q => new T.Vector2(q[0], q[1])), [])) flatTri(b, p[f[0]], p[f[1]], p[f[2]], col, uvs); };
const ribbon = (b, p, o0, o1, col = '#fff', uvs = 6) => { let was; for (let i = 0; i < p.length; i++) { const a = p[Math.max(0, i - 1)], c = p[Math.min(p.length - 1, i + 1)], L = Math.hypot(c[0] - a[0], c[1] - a[1]) || 1, nx = (c[1] - a[1]) / L, nz = -(c[0] - a[0]) / L, now = [[p[i][0] + nx * o0, p[i][1] + nz * o0], [p[i][0] + nx * o1, p[i][1] + nz * o1]]; if (was) { flatTri(b, was[0], was[1], now[1], col, uvs); flatTri(b, was[0], now[1], now[0], col, uvs); } was = now; } };
const disc = (b, x, z, r, col = '#fff', uvs = 6) => { for (let i = 0; i < 14; i++) { const a = i / 14 * PI * 2, c = (i + 1) / 14 * PI * 2; flatTri(b, [x, z], [x + Math.cos(a) * r, z + Math.sin(a) * r], [x + Math.cos(c) * r, z + Math.sin(c) * r], col, uvs); } };
const patch = (b, x, z, fx, fz, l, w, col = '#fff', uvs = 6) => { const a = fx * l / 2, c = fz * l / 2, e = -fz * w / 2, f = fx * w / 2, p = [x - a - e, z - c - f], q = [x + a - e, z + c - f], r = [x + a + e, z + c + f], s = [x - a + e, z - c + f]; flatTri(b, p, q, r, col, uvs); flatTri(b, p, r, s, col, uvs); };
const sideOf = b => { const i = b.length >> 1, p = b[i], q = b[i + 1], L = Math.hypot(q[0] - p[0], q[1] - p[1]), nx = (q[1] - p[1]) / L, nz = -(q[0] - p[0]) / L; return at(p[0] + nx * 6, p[1] + nz * 6) & LAND ? 1 : -1; };
const yard = new Batch(), zebras = [];
{
  const gr = new Batch(), rough = new Batch(), pv = new Batch(), cb = new Batch(), green = new Batch(), prom = new Batch(), sand = new Batch(), side = new Batch(), kerb = new Batch(), rd = new Batch(), mk = new Batch(), wall = new Batch(), z = M.paving;
  for (const k in land) { polyFlat(gr, land[k], '#fff', 9); const p = land[k]; p.forEach((a, i) => { const b = p[(i + 1) % p.length]; if (Math.abs(a[0]) + Math.abs(a[1]) > 2600 && Math.abs(b[0]) + Math.abs(b[1]) > 2600) return; wall.quad(new V3(a[0], -7, a[1]), new V3(b[0] - a[0], 0, b[1] - a[1]), new V3(0, 7, 0), '#968d7c'); }); }
  polyFlat(pv, W2(z.centre), '#d2cdc4', 3); polyFlat(rough, W2(z.docks), '#c9c4ba', 8); polyFlat(rough, W2(z.industry), '#fff', 8); polyFlat(rough, W2(z.south), '#fff', 8); polyFlat(cb, W2(z.old), '#fff', 2.4);
  polyFlat(cb, W2([[970, 449], [1002, 449], [1002, 500], [970, 500]]), '#f6e3b8', 2.4); polyFlat(cb, W2([[545, 752], [597, 752], [597, 786], [545, 786]]), '#e6d3a8', 2.4);
  parks.forEach(p => polyFlat(green, p, '#dff0b8', 9)); for (const b of banks) ribbon(prom, b, 0, sideOf(b) * 4.4, '#dccfb4', 3);
  paths.forEach(p => ribbon(sand, p, -1.5, 1.5, '#fff', 5)); lakes.forEach(l => ribbon(sand, [...l, l[0]], -1.4, 1.4, '#fff', 5));
  for (const e of G.edges) { const w = e.hw + e.sw; ribbon(side, e.p, -w, w, e.c === 4 ? '#e6d9bc' : '#fff', 3); if (e.c === 4) continue; ribbon(kerb, e.p, -e.hw - .28, e.hw + .28, '#d9d4c8'); ribbon(rd, e.p, -e.hw, e.hw, '#fff', 9); }
  for (const n of G.nodes) { const a = n.arms.filter(a => a.e.c < 4); if (!a.length) continue; const h = Math.max(...a.map(a => a.e.hw)), w = Math.max(...a.map(a => a.e.hw + a.e.sw)); disc(side, n.x, n.z, w, '#fff', 3); disc(kerb, n.x, n.z, h + .28, '#d9d4c8'); disc(rd, n.x, n.z, h, '#fff', 9); }
  const pt = (e, s, o) => G.lane(e, 0, s, o), white = '#f1efe8';
  for (const e of G.edges) {
    if (e.c > 3) continue; const a = e.trim[0], b = e.len - e.trim[1], m = pt(e, e.len / 2, 0), zn = zoneAt(m[0], m[1]), busy = zn === 'centre' || zn === 'old';
    if (e.len > 62 && e.c < 3 && (at(m[0], m[1]) & LAND) && e.id % (busy ? 2 : 4) === 0) { e.zeb = e.len / 2; zebras.push(e); for (let k = -e.hw + .55; k < e.hw; k += 1.15) { const q = pt(e, e.zeb, k); patch(mk, q[0], q[1], q[2], q[3], 3, .58, white); } }
    for (let s = a + 2; s < b - 2; s += e.c === 1 ? 6 : 8) { if (e.zeb && Math.abs(s - e.zeb) < 7) continue; const q = pt(e, s + 1.2, 0); patch(mk, q[0], q[1], q[2], q[3], e.c === 1 ? 3.2 : 2, .13, '#e9e7df'); }
    for (const d of [0, 1]) { const n = d ? e.a : e.b; if (n.arms.length < 3) continue; const q = G.lane(e, d, e.len - e.trim[1 - d] + .6, e.hw / 2); patch(mk, q[0], q[1], q[2], q[3], n.signal ? .4 : .22, e.hw - .5, white); }
    if (e.c === 1 && busy && b - a > 12) { const p = []; for (let s = a; s <= b; s += 4) p.push(pt(e, s, 0)); for (const o of [e.hw - .35, e.hw - .6]) for (const s of [-1, 1]) ribbon(mk, p, s * o - .06, s * o + .06, '#e9c135'); }
  }
  for (const [x, y, w, h, r] of M.pitches) {
    const cx = X(x), cz = Z(y), fx = Math.cos(r), fz = Math.sin(r), L = w * K, D = h * K, ln = (u, v, l, d) => patch(mk, cx + fx * u - fz * v, cz + fz * u + fx * v, fx, fz, l, d, '#f4f6ee');
    for (let k = 0; k < 10; k++) patch(green, cx + fx * (k - 4.5) * L / 10, cz + fz * (k - 4.5) * L / 10, fx, fz, L / 10, D, k % 2 ? '#d4ee9e' : '#b9d986', 9);
    ln(0, 0, .14, D); ribbon(mk, Array.from({ length: 29 }, (_, i) => [cx + Math.cos(i / 14 * PI) * 9.1, cz + Math.sin(i / 14 * PI) * 9.1]), -.07, .07, '#f4f6ee');
    for (const s of [-1, 1]) {
      const gx = s * L / 2; ln(0, s * D / 2, L, .14); ln(gx, 0, .14, D); ln(s * L * .35, 0, .14, D * .55); for (const t of [-1, 1]) ln(s * L * .425, t * D * .275, L * .15, .14);
      for (const t of [-1, 1]) { const q = [cx + fx * gx - fz * t * 3.6, cz + fz * gx + fx * t * 3.6]; S.box(q[0], 0, q[1], .12, 2.4, .12, '#fff'); solid(q[0], q[1], .2, .2, 2.4); } S.box(cx + fx * gx, 2.4, cz + fz * gx, .12, .12, 7.3, '#fff', -r);
    }
  }
  add(wall.build(), propMat, false).renderOrder = -40; layer(gr, grassT, -30); layer(rough, roughT, -29); layer(pv, paving, -28.5); layer(cb, cobble, -28); layer(green, grassT, -27); layer(prom, paving, -26); layer(sand, dirtT, -25); layer(side, paving, -23); layer(kerb, null, -22); layer(rd, asphalt, -21); layer(mk, null, -20);
}
