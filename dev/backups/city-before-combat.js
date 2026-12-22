{
const $ = id => document.getElementById(id);
const fail = m => { $('go').textContent = m; };
if (!self.THREE || typeof RV === 'undefined' || typeof roadGraph === 'undefined') fail('The 3D library did not load. Reload to retry.');
else try { boot(); } catch (e) { console.error(e); fail('This browser could not start 3D graphics.'); }

function boot() {
const T = THREE, V3 = T.Vector3, PI = Math.PI;
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const isTouch = matchMedia('(pointer:coarse)').matches;

// ---------- helpers ----------
let sd = 20417;
const R = () => { sd = sd + 0x6D2B79F5 | 0; let t = Math.imul(sd ^ sd >>> 15, 1 | sd); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const rr = (a, b) => a + R() * (b - a), pick = a => a[R() * a.length | 0];
const clamp = (x, a, b) => Math.min(b, Math.max(a, x)), lerp = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const C = h => new T.Color(h);
const mat4 = (x, y, z, ry = 0, sx = 1, sy = sx, sz = sx) => new T.Matrix4().compose(new V3(x, y, z), new T.Quaternion().setFromAxisAngle(new V3(0, 1, 0), ry), new V3(sx, sy, sz));

// ---------- objects: while something is being built, every part it is made of is noted down, so the editor can pick it up as one thing ----------
const objs = []; let making = null, fronting = false; // fronting: a shopfront is going up, and the editor keeps those pieces at their real height
const OBJ = (name, x, z, ry, f, more) => { const was = making; making = { name, x, z, ry, parts: [], verts: [], solids: [], glows: [], clocks: [], meshes: [], ...more }; objs.push(making); try { return f(making); } finally { making = was; } };
const tracked = (a, k = 'parts') => { Object.defineProperty(a, 'push', { value(...l) { for (const e of l) { if (making) { making[k].push(k === 'parts' ? e : this.length); if (k === 'parts') { e.ob = making; e.list = a; if (fronting) e.front = true; } } Array.prototype.push.call(this, e); } return this.length; } }); return a; };
const noteVerts = (b, a, more) => { if (!making || b.p.length === a) return; const l = making.verts, q = l[l.length - 1]; if (q && q.b === b && q.z === a && !more && !!q.front === fronting) q.z = b.p.length; else l.push({ b, a, z: b.p.length, front: fronting, ...more }); };

// Collects many small shapes into one mesh
class Batch {
  constructor(shared) { this.p = []; this.n = []; this.c = []; this.u = []; this.shared = shared; }
  quad(o, u, v, col, uv = [0, 0, 1, 1]) { // corner o, edges u and v, normal u x v
    const n = new V3().crossVectors(u, v).normalize(), k = C(col), a0 = this.p.length;
    for (const [a, b] of [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]]) {
      this.p.push(o.x + u.x * a + v.x * b, o.y + u.y * a + v.y * b, o.z + u.z * a + v.z * b);
      this.n.push(n.x, n.y, n.z); this.c.push(k.r, k.g, k.b); this.u.push(lerp(uv[0], uv[2], a), lerp(uv[1], uv[3], b));
    }
    if (this.shared) noteVerts(this, a0);
  }
  flat(x, z, w, d, y, col, uvs = 0) { // horizontal, facing up, centred
    const x0 = x - w / 2, z1 = z + d / 2;
    this.quad(new V3(x0, y, z1), new V3(w, 0, 0), new V3(0, 0, -d), col, uvs ? [x0 / uvs, -z1 / uvs, (x0 + w) / uvs, (-z1 + d) / uvs] : undefined);
  }
  geo(g, m, col) {
    g = g.index ? g.toNonIndexed() : g; if (m) g.applyMatrix4(m);
    const k = C(col), p = g.attributes.position.array, n = g.attributes.normal.array, a0 = this.p.length;
    for (let i = 0; i < p.length; i += 3) { this.p.push(p[i], p[i + 1], p[i + 2]); this.n.push(n[i], n[i + 1], n[i + 2]); this.c.push(k.r, k.g, k.b); this.u.push(0, 0); }
    if (this.shared) noteVerts(this, a0); return this;
  }
  box(x, y, z, w, h, d, col, ry = 0) { return this.geo(new T.BoxGeometry(w, h, d).translate(0, h / 2, 0), mat4(x, y, z, ry), col); }
  cyl(x, y, z, r0, r1, h, col, seg = 8) { return this.geo(new T.CylinderGeometry(r1, r0, h, seg).translate(0, h / 2, 0), mat4(x, y, z), col); }
  build() {
    const g = new T.BufferGeometry(), f = (a, n) => new T.Float32BufferAttribute(a, n);
    g.setAttribute('position', f(this.p, 3)); g.setAttribute('normal', f(this.n, 3)); g.setAttribute('color', f(this.c, 3)); g.setAttribute('uv', f(this.u, 2));
    if (this.shared) this.g = g; return g;
  }
}
const canvasTex = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return t; };
const speckle = (a, b, n, extra) => { const t = canvasTex(256, 256, (g, w, h) => { g.fillStyle = a; g.fillRect(0, 0, w, h); g.fillStyle = b; for (let i = 0; i < n; i++) { g.globalAlpha = R() * .35; g.fillRect(R() * w, R() * h, 1 + R() * 3, 1 + R() * 3); } g.globalAlpha = 1; extra && extra(g, w, h); }); t.wrapS = t.wrapT = T.RepeatWrapping; return t; };

// ---------- scene ----------
const gl = new T.WebGLRenderer({ canvas: $('view'), antialias: true, powerPreference: 'high-performance' });
let ratio = Math.min(devicePixelRatio || 1, 1.6);
gl.setPixelRatio(ratio); gl.toneMapping = T.ACESFilmicToneMapping; gl.toneMappingExposure = 1.05;
gl.shadowMap.enabled = true; gl.shadowMap.type = T.PCFSoftShadowMap;
const scene = new T.Scene(), cam = new T.PerspectiveCamera(70, 1, .15, 5200);
cam.rotation.order = 'YXZ'; scene.fog = new T.FogExp2(0xffffff, .00085);
const sun = new T.DirectionalLight(0xffffff, 3), hemi = new T.HemisphereLight(0xffffff, 0x888888, 1);
sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -.0004; sun.shadow.normalBias = .25;
scene.add(sun, sun.target, hemi);
const U = { night: { value: 0 }, time: { value: 0 }, top: { value: C(0) }, hor: { value: C(0) }, sunDir: { value: new V3(0, 1, 0) }, sunCol: { value: C(0xffffff) } };
const lam = o => new T.MeshLambertMaterial({ vertexColors: true, ...o });
const propMat = lam({ side: T.DoubleSide });
const add = (g, m, cast = true, recv = true) => { const o = new T.Mesh(g, m); o.castShadow = cast; o.receiveShadow = recv; scene.add(o); if (making) making.meshes.push({ o }); return o; };
const inst = (g, m, list, cast = true, recv = true, spare = 0) => {
  const o = new T.InstancedMesh(g, m, Math.max(1, list.length + spare)); o.castShadow = cast; o.receiveShadow = recv; o.count = list.length;
  list.forEach((e, i) => { o.setMatrixAt(i, e.m); if (e.c !== undefined) o.setColorAt(i, C(e.c)); }); scene.add(o); return o;
};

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
const solid = (x, z, w, d, y1, y0 = -9, ry = 0) => { const b = { x, z, w: w / 2, d: d / 2, c: Math.cos(ry), s: Math.sin(ry), y0, y1, in: [] }; if (making) making.solids.push(b); return hash(b); };
const hash = b => {
  const { x, z } = b, ex = Math.abs(b.w * b.c) + Math.abs(b.d * b.s) + 1, ez = Math.abs(b.w * b.s) + Math.abs(b.d * b.c) + 1;
  for (let i = Math.floor((x - ex) / CS); i <= Math.floor((x + ex) / CS); i++) for (let j = Math.floor((z - ez) / CS); j <= Math.floor((z + ez) / CS); j++) { const k = i * 4096 + j; cells.has(k) || cells.set(k, []); cells.get(k).push(b); b.in.push(k); }
  return b;
};
const unsolid = b => { for (const k of b.in) { const l = cells.get(k), i = l.indexOf(b); if (i >= 0) l.splice(i, 1); } b.in = []; };
const near = (x, z) => cells.get(Math.floor(x / CS) * 4096 + Math.floor(z / CS)) || [];
const pushOut = (b, nx, nz, r) => { const dx = nx - b.x, dz = nz - b.z, u = dx * b.c - dz * b.s, v = dx * b.s + dz * b.c, cu = clamp(u, -b.w, b.w), cv = clamp(v, -b.d, b.d), du = u - cu, dv = v - cv, q = Math.hypot(du, dv); if (q >= r) return null; let pu, pv; if (q > 1e-5) { pu = cu + du / q * r; pv = cv + dv / q * r; } else if (b.w - Math.abs(u) < b.d - Math.abs(v)) { pu = (Math.sign(u) || 1) * (b.w + r); pv = v; } else { pu = u; pv = (Math.sign(v) || 1) * (b.d + r); } return [b.x + pu * b.c + pv * b.s, b.z - pu * b.s + pv * b.c]; };
const dry = (x, z) => (at(x, z) & (LAND | ROAD)) !== 0;

// ---------- tiles: only nearby detail is drawn ----------
const tiles = [], tileOf = (x, z, c) => Math.floor(x / c) + ',' + Math.floor(z / c);
const chunk = (geo, mat, list, { far = 9999, from = 0, cell = 170, cast = true, recv = true, attr } = {}) => {
  const by = {}, proto = { geo, mat, cast, recv, attr }; for (const e of list) (by[tileOf(e.m.elements[12], e.m.elements[14], cell)] ||= []).push(e);
  for (const k in by) { const l = by[k], [i, j] = k.split(',').map(Number); let g = geo; if (attr) { g = geo.clone(); g.setAttribute('iS', new T.InstancedBufferAttribute(new Float32Array(l.flatMap(e => e.s)), 3)); } const o = inst(g, mat, l, cast, recv); const tile = { o, x: (i + .5) * cell, z: (j + .5) * cell, far, from }; o.userData.own = l; l.forEach((e, i) => { e.o = o; e.i = i; (e.at ||= []).push({ o, i, tile, proto }); }); o.computeBoundingSphere(); tiles.push(tile); }
};
const boxes = tracked([]), cellsS = {}, cellS = (x, z) => cellsS[tileOf(x, z, 220)] ||= new Batch(true);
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
const yard = new Batch(true), zebras = [];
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
    for (const s of [-1, 1]) OBJ('Goal', cx + fx * s * L / 2, cz + fz * s * L / 2, -r, () => {
      const gx = s * L / 2; ln(0, s * D / 2, L, .14); ln(gx, 0, .14, D); ln(s * L * .35, 0, .14, D * .55); for (const t of [-1, 1]) ln(s * L * .425, t * D * .275, L * .15, .14);
      for (const t of [-1, 1]) { const q = [cx + fx * gx - fz * t * 3.6, cz + fz * gx + fx * t * 3.6]; S.box(q[0], 0, q[1], .12, 2.4, .12, '#fff'); solid(q[0], q[1], .2, .2, 2.4); } S.box(cx + fx * gx, 2.4, cz + fz * gx, .12, .12, 7.3, '#fff', -r);
    });
  }
  add(wall.build(), propMat, false).renderOrder = -40; layer(gr, grassT, -30); layer(rough, roughT, -29); layer(pv, paving, -28.5); layer(cb, cobble, -28); layer(green, grassT, -27); layer(prom, paving, -26); layer(sand, dirtT, -25); layer(side, paving, -23); layer(kerb, null, -22); layer(rd, asphalt, -21); layer(mk, null, -20);
}

// ---------- buildings ----------
const bl = tracked([]), glows = tracked([], 'glows'), roofs = tracked([]), stacks = tracked([]), glass = new Batch(true), signs = new Batch(true);
// style: 0 glass, 1 windows in brick or stone, 2 brick home, 3 ribbon windows, 4 plain, 6 warehouse, 7 timber framed. shop: glazed ground floor
const B = (x, z, w, d, h, style, col, { y = 0, ry = 0, shop = true, hit = true } = {}) => { bl.push({ m: mat4(x, y, z, ry, w, h, d), c: col, s: [style, R() * 97, y || (shop ? 0 : 1)] }); if (hit) solid(x, z, w, d, y + h, y - .5, ry); };
const parapet = (x, z, w, d, y, col, ry = 0, h = .8) => { for (const s of [-1, 1]) { LB(x, z, ry, 0, y, s * d / 2, w + .4, h, .4, col); LB(x, z, ry, s * w / 2, y, 0, .4, h, d, col); } };
const gable = (x, y, z, ry, w, rh, d, c, wall) => roofs.push({ m: mat4(x, y, z, ry, w, rh, d), c, wall });
const stack = (x, y, z, ry, c) => stacks.push({ m: mat4(x, y, z, ry), c });
const board = (b, x, y, z, nx, nz, w, h, uv) => { const ux = nz, uz = -nx; b.quad(new V3(x - ux * w / 2, y - h / 2, z - uz * w / 2), new V3(ux * w, 0, uz * w), new V3(0, h, 0), '#fff', uv); };
const SHOPS = ['Riverview Chippy', 'Rewind Video', 'Turner\'s Butchers', 'Star News', 'The Anchor', 'Crusty Cob Bakery', 'Greasy Spoon Café', 'Spin City Records', 'Golden Kebab', 'Kwik Cuts', 'Pound Basket', 'The Fox & Hound', 'Taj Palace', 'Dockside Bookies', 'Fruit & Veg', 'Corner Off-Licence', 'Pixel Arcade', 'Electrics & TV', 'Threads', 'Sparkle Dry Cleaners', 'Sunseeker Travel', 'Bell\'s Chemist', 'The Red Barge', 'Old Town Books'];
const PAINT = ['#b3262e', '#0f4f5c', '#21406f', '#d98a1f', '#55305f', '#1f5a3c', '#e2d6bd', '#2b2b30'];
const signT = canvasTex(1024, 1536, g => { SHOPS.forEach((s, i) => { const x = i % 2 * 512, y = (i >> 1) * 128, c = PAINT[(i * 3 + (i >> 3)) % 8]; g.fillStyle = c; g.fillRect(x, y, 512, 128); g.strokeStyle = g.fillStyle = c === '#e2d6bd' ? '#3b2a20' : '#fff3d6'; g.lineWidth = 4; g.strokeRect(x + 9, y + 9, 494, 110); g.font = i % 3 ? '700 58px "Barlow Condensed","Arial Narrow",Arial' : 'italic 700 50px Georgia,serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(s, x + 256, y + 67, 450); }); });
const shopSigns = (x, z, ry, w, d, low) => {
  const nx = Math.sin(ry), nz = Math.cos(ry), n = Math.max(1, Math.floor(w / 8.5)), sw = Math.min(5.2, w / n - .8), sh = low ? .8 : 1.15, y = low ? 2.95 : 4.15; fronting = true;
  for (let q = 0; q < n; q++) {
    const a = (q + .5) / n * w - w / 2, i = R() * SHOPS.length | 0, u = i % 2 / 2, v = 1 - ((i >> 1) + 1) / 12, p = loc(x, z, ry, a, d / 2 + .25);
    LB(x, z, ry, a, y - sh / 2 - .08, d / 2 + .1, sw + .2, sh + .16, .24, '#33302e'); board(signs, p[0], y, p[1], nx, nz, sw, sh, [u + .002, v + .002, u + .498, v + .0813]);
    if (R() < .45) { const c = pick(PAINT); for (let s = 0; s < 5; s++) { const g = new T.BoxGeometry(sw / 5, .05, 1.5).rotateX(.5), e = loc(x, z, ry, a + (s - 2) * sw / 5, d / 2 + .85); S.geo(g, mat4(e[0], y - sh / 2 - .42, e[1], ry), s % 2 ? '#f4ecdc' : c); } }
  }
  fronting = false;
};
const BRICK = ['#a5523d', '#8f4436', '#b06a4e', '#9b6a52', '#7c4a41', '#a87f62'], STONE = ['#cfc4ae', '#b9b2a6', '#a8a197', '#d8cfbd', '#9ca0a3'], GLASS = ['#56778f', '#3f6274', '#5f6e7c'], CREAM = ['#efe3c8', '#f2ead9', '#e6d3a8', '#e9dccb', '#d9b9a0'];
const SLATE = ['#4a4d55', '#54565c', '#3f434a', '#5d5a5a'], TILE = ['#8e4534', '#7d3d30', '#9a5540', '#6e3a30'], TIN = ['#8b959b', '#6f7f86', '#9b9486', '#5f7387', '#a39a88', '#78685c'], STALL = ['#b3262e', '#21406f', '#1f5a3c', '#d98a1f'];

// --- the places drawn on the map
const spot = (x, y) => [X(x), Z(y)], TOWER = spot(422, 533), HALL = spot(498, 549), CHURCH = spot(986, 466), MARKET = spot(484, 349), METRO = spot(684, 541), STATUE = spot(533, 396), clockAt = tracked([], 'clocks');
OBJ('Civic Tower', ...TOWER, 0, ob => { // with the lift
  TOWER.ob = ob;
  const [x, z] = TOWER; claim(x, z, 34, 34, 0); B(x, z, 30, 26, 7, 3, '#b9b2a6'); parapet(x, z, 30, 26, 7, '#cfc8ba'); B(x, z, 21, 19, 61, 3, '#c9c0ae', { y: 7 }); B(x, z, 6, 5, 4.5, 4, '#a8a197', { y: 68 });
  for (const [a, b, w, d] of [[-10.3, 0, .1, 19], [10.3, 0, .1, 19], [0, -9.3, 21, .1], [0, 9.3, 21, .1]]) { glass.box(x + a, 68, z + b, w, 1.1, d, '#cfe6ee'); S.box(x + a, 69.1, z + b, w, .05, d, '#e6dfd0'); solid(x + a, z + b, w + .2, d + .2, 70.5, 68); }
  S.box(x, 0, z + 13.2, 5, 3.6, .8, '#b3262e'); S.box(x, .05, z + 13.65, 3, 2.8, .1, '#ffe7b0'); S.box(x, 68, z + 2.6, 2.4, 2.6, .3, '#b3262e'); S.cyl(x, 72.5, z, .25, .08, 14, '#c9ccd0', 6); glows.push([x, 86.5, z, 5, '#ff3a30']);
});
OBJ('Town hall', ...HALL, 0, () => {
  const [x, z] = HALL; claim(x, z, 34, 46, 0); B(x, z, 28, 36, 14, 1, '#cfc4ae', { shop: false }); parapet(x, z, 28, 36, 14, '#e3d9c6'); B(x, z + 12, 8.5, 8.5, 31, 1, '#cfc4ae', { shop: false }); S.box(x, 31, z + 12, 10, 1, 10, '#e3d9c6');
  S.geo(new T.SphereGeometry(4.2, 14, 8, 0, PI * 2, 0, PI / 2), mat4(x, 32, z + 12), '#3f7f78'); S.cyl(x, 36, z + 12, .4, .05, 5, '#e2b53e', 6); clockAt.push([x, 27, z + 12, 4.3, 5.4]);
  for (let k = -3; k <= 3; k++) S.cyl(x + k * 3.2, 0, z + 20, .55, .48, 9, '#e3d9c6', 10); S.box(x, 9, z + 19.6, 22, 1.4, 4, '#e3d9c6'); S.box(x, 0, z + 20, 23, .35, 4.6, '#cfc4ae'); solid(x, z + 20, 21, 1, 10);
});
OBJ('Church', ...CHURCH, 0, () => { // and its market square
  const [x, z] = CHURCH; claim(x, z + 18, 50, 84, 0); B(x, z - 8, 13, 28, 11, 1, '#c4b89e', { shop: false }); gable(x, 11, z - 8, PI / 2, 29, 8, 14, '#545a60', '#c4b89e'); B(x, z + 9.5, 8.5, 8.5, 25, 4, '#c4b89e', { shop: false }); for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) for (const [y, h, w] of [[14.2, 3.6, 1.5], [7, 4.2, 1.2]]) S.box(x + a * 4.26, y, z + 9.5 + b * 4.26, a ? .12 : w, h, b ? .12 : w, '#39424a'); parapet(x, z + 9.5, 8.5, 8.5, 25, '#d8cdb4', 0, 1.2);
  S.geo(new T.ConeGeometry(5.2, 23, 8).translate(0, 11.5, 0), mat4(x, 25.6, z + 9.5), '#5f676d'); S.cyl(x, 48.5, z + 9.5, .12, .12, 2.6, '#e2b53e', 5); S.box(x, 49.9, z + 9.5, 1.5, .2, .2, '#e2b53e'); S.box(x, 0, z + 14, 3, 4.2, .4, '#4a3423'); clockAt.push([x, 21.5, z + 9.5, 4.32, 4]);
  for (const a of [-1, 1]) for (let k = 0; k < 4; k++) S.box(x + a * 7, 0, z - 19 + k * 7, 1, 8, 1, '#b3a78d');
  for (let k = 0; k < 8; k++) {
    const a = x + (k % 2 ? 10 : -10), b = z + 24 + (k >> 1) * 8, c = STALL[k % 4]; OBJ('Market stall', a, b, 0, () => { for (let s = 0; s < 6; s++) for (const q of [-1, 1]) S.geo(new T.BoxGeometry(.8, .06, 2).rotateX(q * .42), mat4(a + (s - 2.5) * .8, 2.6, b + q * .9), s % 2 ? '#f4ecdc' : c);
    for (const s of [-2.2, 2.2]) for (const q of [-1.6, 1.6]) S.box(a + s, 0, b + q, .1, 2.3, .1, '#6b4a30'); S.box(a, 0, b, 4.2, .95, 1.8, '#8a6240'); for (let q = 0; q < 12; q++) S.box(a + rr(-1.9, 1.9), .95, b + rr(-.7, .7), .34, .28, .34, pick(['#e2542d', '#f0b429', '#7fa83a', '#c22f3d', '#f2e3b8', '#7d3c83'])); solid(a, b, 4.4, 2, 1.2); glows.push([a, 2.3, b, 2.2, '#ffc46b']); });
  }
});
{ // the big brick arcade, metro entrance, statue, storage tanks
  let [x, z] = MARKET; claim(x, z + 5, 92, 56, 0); OBJ('Market arcade', x, z, 0, () => { for (const s of [-1, 1]) { B(x + s * 26, z + 5, 34, 52, 13, 1, '#a4543c'); gable(x + s * 26, 13, z + 5, PI / 2, 53, 7, 35, '#5a4a46', '#a4543c'); } B(x, z + 2, 18, 44, 11, 0, '#5f6e7c'); gable(x, 11, z + 2, PI / 2, 44, 6, 18.4, '#9fc0cc', '#a4543c'); B(x, z + 25, 11, 11, 24, 1, '#a4543c', { shop: false }); gable(x, 24, z + 25, 0, 11.8, 7, 11.8, '#3f7f78', '#a4543c'); clockAt.push([x, 20, z + 25, 5.55, 5]); for (const s of [-1, 1]) shopSigns(x + s * 26, z + 5, 0, 32, 52); });
  [x, z] = METRO; claim(x, z, 20, 18, 0); OBJ('Metro entrance', x, z, 0, ob => { METRO.ob = ob; for (const s of [-1, 1]) { S.box(x + s * 3, 0, z, .3, 1.2, 8, '#2d5fa6'); solid(x + s * 3, z, .4, 8, 1.3); } S.box(x, 3.2, z - 1, 7.4, .3, 9, '#e9edf2'); for (const s of [-1, 1]) for (const q of [-5, 3]) S.box(x + s * 3.4, 0, z + q, .25, 3.2, .25, '#2d5fa6'); S.box(x, 0, z - 4.6, 6, 3.2, .3, '#1c2126'); for (let k = 0; k < 6; k++) S.box(x, .02, z + 3 - k * 1.2, 5.6, .05 + k * .02, 1.1, k % 2 ? '#3a3f46' : '#23272d'); solid(x, z - 4.6, 6, .6, 3.3); });
  [x, z] = STATUE; claim(x, z, 16, 14, 0); OBJ('Statue', x, z, 0, () => { S.box(x, 0, z, 5, .5, 5, '#b9b2a6'); S.box(x, .5, z, 2.4, 3.4, 2.4, '#cfc4ae'); S.cyl(x, 3.9, z, .5, .34, 1.5, '#3f7f78', 8); S.cyl(x, 5.3, z, .34, .42, .9, '#3f7f78', 8); S.geo(new T.SphereGeometry(.28, 8, 6), mat4(x, 6.5, z), '#3f7f78'); S.box(x + .5, 5.9, z + .3, .2, 1.1, .2, '#3f7f78'); solid(x, z, 5, 5, .5); solid(x, z, 2.4, 2.4, 6.5); });
  for (const [a, b, r] of M.tanks) { const t = X(a), u = Z(b), q = r * K * .88; claim(t, u, q * 2, q * 2, 0); OBJ('Storage tank', t, u, 0, () => { S.cyl(t, 0, u, q, q, 11, '#b9bfc2', 24); S.cyl(t, 11, u, q, 1, 2, '#9aa2a6', 24); for (const y of [3, 7, 10.8]) S.cyl(t, y, u, q + .15, q + .15, .25, '#858d92', 24); solid(t, u, q * 1.8, q * 1.8, 11); }); }
}
{ // docks: big shed, cranes, containers, ships
  let [x, z] = spot(1055, 128); x += 4; claim(x, z, 90, 46, 0); OBJ('Dock shed', x, z, 0, () => { B(x, z, 82, 34, 13, 6, '#5f7387', { shop: false }); gable(x, 13, z, 0, 83, 4, 35, '#545c66', '#5f7387'); }); // clear of the road on its west side
  const cr = new Batch(), Y = '#e8ac1c'; for (const a of [-7, 7]) { for (const b of [-6, 6]) cr.box(a, 0, b, 1, 22, 1, Y); cr.box(a, 8, 0, .8, .8, 12, Y).box(a, 21, 0, 1, 1.2, 14, Y); } cr.box(0, 22, -12, 2.4, 1.6, 52, Y).box(0, 21.4, 0, 15, 1.2, 1, Y).box(0, 23, 2, 1, 13, 1, Y).box(0, 20, -9, 2.6, 2, 3, '#f4ecdc').box(0, 10, -24, .15, 12, .15, '#333').box(0, 9, -24, 3, 1, 1.4, '#b3262e'); for (const s of [-1, 1]) cr.geo(new T.BoxGeometry(.3, .3, 29).rotateX(s * .43).translate(0, 29.4, 2 + s * 13.2), null, Y);
  const crG = cr.build(); for (const [a, b, r] of M.cranes) OBJ('Dock crane', X(a), Z(b) + 3, r, () => { const t = X(a), u = Z(b) + 3, o = add(crG, propMat); o.position.set(t, 0, u); o.rotation.y = r; for (const p of [-7, 7]) for (const q of [-6, 6]) { const e = loc(t, u, r, p, q); solid(e[0], e[1], 1.2, 1.2, 22); } claim(t, u, 17, 15, r); glows.push([t, 36, u, 4, '#ff3a30']); });
  const CONT = ['#b3402f', '#2d5f8f', '#3f7d5f', '#d98a1f', '#8d949c', '#7d4a52'], ry = .24;
  for (let a = 1100; a < 1290; a += 4.6) for (let b = 100; b < 236; b += 1.9) { const t = X(a), u = Z(b); if (Math.sin(a * .21) * Math.cos(b * .33 + a * .05) < .18 || !free(t, u, 6.6, 2.8, ry, ROAD | RAIL | BUILT | SHORE)) continue; claim(t, u, 6.1, 2.4, ry); OBJ('Container stack', t, u, ry, () => { const n = 1 + (R() * 3 | 0); for (let k = 0; k < n; k++) { S.box(t, k * 2.6, u, 6.1, 2.55, 2.44, pick(CONT), ry); LB(t, u, ry, 3.07, k * 2.6 + .1, 0, .06, 2.3, 2.2, '#d8d4cc'); } solid(t, u, 6.1, 2.44, n * 2.6, -1, ry); }); }
  const ship = (x, z, ry, L, W, hull, cargo) => {
    const g = new Batch(), s = new T.Shape([[-L / 2, -W / 2], [L * .32, -W / 2], [L / 2, 0], [L * .32, W / 2], [-L / 2, W / 2]].map(p => new T.Vector2(...p))); g.geo(new T.ExtrudeGeometry(s, { depth: 8, bevelEnabled: false }).rotateX(-PI / 2), mat4(0, -4, 0), hull); g.box(0, -4.2, 0, L * .7, 1.6, W + .1, '#7a2a20');
    g.box(-L * .4, 4, 0, L * .12, 10, W * .8, '#f2efe8').box(-L * .38, 11, 0, L * .07, 2, W * .95, '#26343f').cyl(-L * .45, 14, 0, 1.4, 1.2, 5, '#d98a1f', 10); for (let a = -L * .28; a < L * .3; a += 6.6) for (let b = -W / 2 + 1.9; b < W / 2 - 1; b += 2.6) for (let k = 0; k < cargo; k++) if (R() < .85 - k * .2) g.box(a, 4 + k * 2.6, b, 6.1, 2.5, 2.44, pick(CONT));
    OBJ('Cargo ship', x, z, ry, () => { const o = add(g.build(), propMat); o.position.set(x, -2, z); o.rotation.y = ry; }); }; ship(X(1156), Z(46), -1.25, 96, 17, '#3a4450', 3); ship(X(1284), Z(176), 1.33, 76, 14, '#b3302a', 2);
}
// --- streets lined with houses, shops and sheds
const hedge = ['#4f7a35', '#5c8a3c', '#476f31'], up = (x, z, ry, a, b, y) => { const p = loc(x, z, ry, a, b); return [p[0], y, p[1]]; };
const garden = (x, z, ry, w, d, set, c) => { const b = d / 2 + set + .15, g = hedge.includes(c), h = g ? 1.05 : .75, l = w - 1.5, p = loc(x, z, ry, -.75, b), q = loc(x, z, ry, w / 2 - .7, d / 2 + set / 2 + .2); OBJ(g ? 'Hedge' : 'Garden wall', p[0], p[1], ry, () => { LB(x, z, ry, -.75, 0, b, l, h, g ? .6 : .24, c); solid(p[0], p[1], l, g ? .6 : .24, h, -1, ry); }); const v0 = yard.p.length; patch(yard, q[0], q[1], Math.sin(ry), Math.cos(ry), set + 1, 1.1, '#cfc8ba', 3); noteVerts(yard, v0, { flat: true }); };
const HOUSE = { centre: 'Shop building', old: 'Old Town building', west: 'Terraced house', industry: 'Warehouse', docks: 'Warehouse' }, raise = (...a) => OBJ(HOUSE[a[5]] || 'House', a[0], a[1], a[4], () => raising(...a));
const raising = (x, z, w, d, ry, zn, o, core, set) => {
  if (zn === 'centre') {
    const tall = R() < .07 && w > 16 && d > 14, st = tall ? pick([3, 0, 1]) : pick([1, 1, 1, 3, 1]), c = st === 0 ? pick(GLASS) : st === 3 ? pick(STONE) : pick(R() < .6 ? BRICK : STONE), h = tall ? rr(34, 50) : rr(9.5, 14) + core * rr(1, 14);
    B(x, z, w, d, h, st, c, { ry }); shopSigns(x, z, ry, w, d);
    if (!tall && h < 17 && R() < .42) { gable(x, h, z, ry, w + .4, rr(3, 4.5), d + .6, pick(SLATE), c); stack(...up(x, z, ry, w / 2 - 1.2, 0, h + 2.2), ry, c); }
    else { parapet(x, z, w, d, h, st === 1 ? pick(STONE) : '#a8a197', ry); for (let k = 0; k < 1 + w * d / 170; k++) LB(x, z, ry, rr(-.3, .3) * w, h, rr(-.3, .3) * d, rr(1.4, 3), rr(1, 2.4), rr(1.4, 3), pick(['#b9bcc0', '#9aa0a6', '#8d8577'])); }
  } else if (zn === 'old') {
    const st = pick([7, 7, 1, 2]), shop = st !== 2 && R() < .6, h = rr(6.8, 9.4), c = st === 7 ? pick(CREAM) : pick(R() < .7 ? BRICK : CREAM), front = R() < .35; B(x, z, w, d, h, st, c, { ry, shop }); if (shop) shopSigns(x, z, ry, w, d, st === 7);
    if (front) gable(x, h, z, ry + PI / 2, d + .8, w * .5, w + .5, pick(TILE), c); else gable(x, h, z, ry, w + .1, rr(3.2, 4.4), d + .9, pick(TILE), c); if (R() < .8) stack(...up(x, z, ry, w / 2 - .8, 0, h + (front ? 1 : 2.4)), ry, pick(BRICK));
  } else if (zn === 'west') {
    const h = 5.8 + (o.h > .75 ? 2.6 : 0), c = o.h < .2 ? pick(CREAM) : o.b; B(x, z, w, d, h, 2, c, { ry }); gable(x, h, z, ry, w + .02, 2.9, d + .7, o.sl, o.b); stack(...up(x, z, ry, w / 2 - .5, 0, h + 1.9), ry, o.b); garden(x, z, ry, w, d, set, '#8f4436');
  } else if (zn === 'industry' || zn === 'docks') {
    const c = pick(R() < .6 ? TIN : BRICK), h = rr(6.5, 12); B(x, z, w, d, h, 6, c, { ry, shop: false }); if (R() < .7) gable(x, h, z, ry, w + .4, rr(1.6, 2.8), d + .5, pick(['#6d747a', '#565b61', '#7c6f63', '#868d90']), c); else { parapet(x, z, w, d, h, '#a8a197', ry); for (let k = 0; k < 3; k++) LB(x, z, ry, rr(-.35, .35) * w, h, rr(-.3, .3) * d, 2.4, 1.6, 2.4, '#9aa0a6'); }
    if (zn === 'industry' && R() < .12) { const p = loc(x, z, ry, w / 2 - 2.5, -d / 2 + 2.5); S.cyl(p[0], 0, p[1], 1.7, 1.1, rr(24, 34), '#8f4a38', 12); }
  } else {
    const two = w > 10, h = 5.5, c = R() < .35 ? pick(CREAM) : o.b, roof = zn === 'oak' ? o.t : R() < .6 ? o.sl : o.t; B(x, z, w, d, h, 2, c, { ry }); gable(x, h, z, ry, w + .5, 3.1, d + .9, roof, o.b); stack(...up(x, z, ry, two ? 0 : w / 2 - 1, 0, h + 2.2), ry, o.b);
    for (const s of two ? [-1, 1] : [1]) { const a = s * w * .29; LB(x, z, ry, a, 0, d / 2 + .5, 2.5, 2.7, 1.1, '#f2ead9'); LB(x, z, ry, a, 1, d / 2 + 1.07, 2.1, 1.2, .06, '#3a4a55'); LB(x, z, ry, a, 2.7, d / 2 + .5, 2.7, .25, 1.3, roof); } garden(x, z, ry, w, d, set, R() < .6 ? pick(hedge) : '#a87f62');
  }
};
for (const e of [...G.edges].sort((a, b) => a.c - b.c)) {
  if (e.c > 3) continue;
  for (const d of [0, 1]) {
    let s = 1, run = 0, o = {};
    while (s < e.len - 3) {
      const q0 = G.lane(e, d, s, e.hw + 10), zn = zoneAt(q0[0], q0[1]); if (run-- <= 0) { if (zn === 'west' && o.was) s += 3; run = zn === 'west' ? 4 + R() * 4 | 0 : 2 + R() * 4 | 0; o = { h: R(), b: pick(BRICK), t: pick(TILE), sl: pick(SLATE) }; }
      let w, dp, set, gap = .05; const core = 1 - smooth(60, 420, Math.hypot(q0[0] - X(590), q0[1] - Z(430)));
      if (zn === 'centre') { w = rr(12, 25); dp = rr(14, 23); set = .2; gap = R() < .3 ? rr(1.5, 4) : .05; }
      else if (zn === 'old') { w = rr(6, 9.4); dp = rr(8.5, 12); set = .25; }
      else if (zn === 'west') { w = 6.4; dp = 9; set = 2.8; }
      else if (zn === 'industry' || zn === 'docks') { w = rr(18, 38); dp = rr(16, 30); set = rr(2, 5); gap = rr(3, 9); }
      else { w = R() < .22 ? 9 : 13.6; dp = 9; set = 5; gap = rr(2.6, 4.2); }
      let ok = false;
      for (const f of ['west', 'east', 'oak'].includes(zn) ? [1, .8] : [1, .72, .5]) {
        const D = dp * f, q = G.lane(e, d, s + w / 2, e.hw + e.sw + set + D / 2 + 1.1), ry = ryOf(q[2], q[3]), x = q[0], z = q[1]; if (x < B0.x0 || x > B0.x1 || z < B0.z0 || z > B0.z1 || !free(x, z, w - .3, D + .4, ry)) continue;
        ok = true; claim(x, z, w, D, ry); raise(x, z, w, D, ry, zn, o, core, set); break;
      }
      o.was = ok; s += ok ? w + gap : 2.5;
    }
  }
}
{ // --- fill the middle of big blocks
  const pts = []; for (const e of G.edges) if (e.c < 4) for (let s = 6; s < e.len; s += 14) pts.push(G.at(e, s));
  for (let k = 0; k < 14000; k++) {
    const x = rr(B0.x0 + 10, B0.x1 - 10), z = rr(B0.z0 + 10, B0.z1 - 10); if (at(x, z) !== LAND) continue; const zn = zoneAt(x, z); if (!['centre', 'industry', 'docks', 'old'].includes(zn)) continue;
    let best = 1e9, f; for (const p of pts) { const q = (p[0] - x) ** 2 + (p[1] - z) ** 2; if (q < best) { best = q; f = p; } }
    const big = zn === 'industry' || zn === 'docks', w = big ? rr(14, 30) : zn === 'old' ? rr(6, 9) : rr(9, 18), d = big ? rr(12, 24) : zn === 'old' ? rr(7, 10) : rr(9, 16), ry = ryOf(f[2], f[3]), g = big ? 7 : 2.4; if (best > 130 ** 2 || !free(x, z, w + g, d + g, ry)) continue; claim(x, z, w, d, ry);
    if (zn === 'centre') OBJ('Building', x, z, ry, () => { const h = rr(7, 15); B(x, z, w, d, h, 1, pick(BRICK), { ry, shop: false }); parapet(x, z, w, d, h, '#a8a197', ry); }); else raise(x, z, w, d, ry, zn, { h: .5, b: pick(BRICK), t: pick(TILE), sl: pick(SLATE) }, 0, 0);
  }
}
// building material: windows, shopfronts and reflections are drawn in the shader
{
  const g = new T.BoxGeometry(1, 1, 1).translate(0, .5, 0), m = new T.MeshLambertMaterial();
  
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, { uN: U.night, uTop: U.top, uHor: U.hor, uSD: U.sunDir, uSC: U.sunCol });
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
attribute vec3 iS; varying vec3 vP,vW; flat varying vec3 vD,vI,vNn,vNw;`).replace('#include <begin_vertex>', `#include <begin_vertex>
vD=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));
vP=(position+vec3(.5,0.,.5))*vD; vI=iS; vNn=normal; vNw=normalize(mat3(instanceMatrix)*(normal/(vD*vD))); vW=(instanceMatrix*vec4(position,1.)).xyz;`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
varying vec3 vP,vW; flat varying vec3 vD,vI,vNn,vNw; uniform float uN; uniform vec3 uTop,uHor,uSD,uSC;
float h1(vec2 p){p=fract(p*vec2(.1031,.1030)+vI.y*.137);p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x*7.13);}
float bx(vec2 f,vec2 s,vec2 a){vec2 q=smoothstep(-a,a,s*.5-abs(f-.5));return q.x*q.y;}`)
    .replace('#include <color_fragment>', `#include <color_fragment>
vec3 glow=vec3(0.);
int st=int(vI.x+.5);
if(abs(vNn.y)<.5&&st!=4){
  bool sx=abs(vNn.x)>.5; float L=sx?vD.z:vD.x,u=sx?vP.z:vP.x,v=vP.y; float face=floor(dot(vNn,vec3(1.,0.,2.))*7.+.5);
  float cw=st==0?1.9:st==5?1.5:st==1?3.1:st==2?2.66:st==7?2.2:st==6?6.:4.4,fh=st==2?2.8:st==7?2.7:st==6?99.:3.6,G=st==7?3.5:4.9; vec2 sz=st==0?vec2(.93,.86):st==5?vec2(.8,.9):st==1?vec2(.5,.58):st==2?vec2(.42,.5):st==7?vec2(.46,.46):st==6?vec2(.7,.13):vec2(.97,.52);
  bool shop=st!=2&&vI.z<.5&&vP.y<G; float g0=(st!=2&&vI.z<.5)?G:0.;
  float top=vD.y-(st==2||st==7?.3:1.)-g0; fh=top/max(1.,floor(top/fh+.25)); float n=max(1.,floor(L/cw+.5)); vec2 c=vec2(u/L*n,(v-g0)/fh);
  if(shop){n=max(1.,floor(L/4.4+.5));c=vec2(u/L*n,v/G);sz=vec2(.88,.6);}
  vec2 id=floor(c),f=fract(c),a=vec2(fwidth(u)/L*n,fwidth(v)/(shop?G:fh))*.75+1e-4; if(shop)f.y+=.13;
  float far=smoothstep(.25,.8,max(a.x,a.y)); float w=mix(bx(f,sz,a),sz.x*sz.y,far);
  if(!shop&&v>vD.y-(st==2||st==7?.3:1.))w*=0.;
  vec3 wall=diffuseColor.rgb;
  if(st==1||st==2){ // brick courses and sills
    vec2 b=vec2(u*2.2+.5*mod(floor(v*6.),2.),v*6.),ba=fwidth(vec2(u*2.2,v*6.)); vec2 bf=fract(b); float mortar=1.-step(.08,bf.x)*step(.14,bf.y); float bk=1.-smoothstep(.25,.7,max(ba.x,ba.y));
    wall*=1.+bk*((h1(floor(b))-.5)*.22-mortar*.16);
    float fr=mix(bx(f,sz+vec2(.1,.1),a),0.,far); wall=mix(wall,min(wall*1.5+.08,vec3(.9)),fr*.75);
    wall*=1.-.18*(1.-far)*smoothstep(.05,0.,f.y);
  } else if(st==7&&!shop){ // dark timber frame on plaster
    float bm=max(step(abs(f.x-.5),.0)+step(.455,abs(f.x-.5)),step(.44,abs(f.y-.5))); float dg=step(abs(abs(f.x-.5)*1.1-abs(f.y-.5)),.035)*step(.62,h1(id+face))*(1.-w); wall=mix(wall,vec3(.085,.055,.04),max(bm,dg)*(1.-far*.75)); if(dg>.5&&h1(id+face)>.62)w*=.2;
  } else if(st==6){ // corrugated sheet and roller doors
    float rb=fract(u*1.6); wall*=1.-.2*smoothstep(.55,.9,rb)*(1.-smoothstep(.3,.8,fwidth(u)*1.6)); float dm=step(abs(f.x-.5),.34)*step(v,4.2)*step(.5,h1(id+face+1.3))*step(vD.x*.0+.5,abs(vNn.z)); wall=mix(wall,mix(vec3(.16,.2,.26),vec3(.3,.1,.08),step(.5,h1(id+9.)))*(.8+.2*step(.5,fract(v*2.5))),dm); wall*=mix(vec3(.72,.68,.62),vec3(1.),smoothstep(0.,1.2,v)); if(v<4.4)w=0.;
  } else if(st==5) wall*=.62; else if(st==0) wall*=.7;
  wall*=mix(.72,1.,smoothstep(0.,5.,vP.y+vI.z));
  bool door=st==2&&id.y<.5&&(vNn.z>.5||vNn.z<-.5)&&mod(id.x,3.)==1.;
  if(door){float dm=bx(vec2(f.x,clamp(f.y+.14,0.,1.)),vec2(.46,.82),a); wall=mix(wall,.22+.2*cos(vI.y+vec3(0.,1.4,2.6)),dm*.9); w=0.;}
  float r=h1(id+face),r2=h1(id.yx+face+3.7);
  vec3 V=normalize(vW-cameraPosition),Rf=reflect(V,vNw); float fr=pow(1.-abs(dot(V,vNw)),3.);
  vec3 sky=mix(uHor,uTop,smoothstep(-.05,.55,Rf.y)); sky=mix(sky,vec3(.16,.17,.19)*(1.-uN*.8),smoothstep(.02,-.12,Rf.y)*.7);
  vec3 tint=(st==0||st==5)?diffuseColor.rgb:vec3(.16,.2,.25);
  float strong=(st==0||st==5)?.5:.3;
  float on=smoothstep(r*.8,r*.8+.15,uN)*step(shop?.12:(st==2||st==7?.42:st==6?.7:.56),r2); on=mix(on,uN*.42,far*.85);
  vec3 warm=mix(vec3(1.,.66,.32),vec3(.85,.93,1.),step(.78,fract(r*9.7))*(st==2?.2:1.)); warm=mix(warm,warm*warm,.5); if(shop)warm=mix(vec3(1.,.6,.25),vec3(1.,.78,.5),step(.5,r));
  float inside=mix(.55+.45*f.y,.7,far)*(1.-.45*step(.5,fract(r*31.))*step(.5,f.x)*(1.-far)); if(shop)inside=mix(smoothstep(0.,4.,v)*.75+.25,.6,far)*(1.-.5*step(.45,h1(floor(vec2(u*2.6,v*1.6))+face))*step(v,2.1)*step(.12,fract(v*1.6))*(1.-far));
  diffuseColor.rgb=mix(wall,tint*.32,w);
  glow=w*(sky*(strong+fr*.6)*(1.-on*.7)+uSC*pow(max(dot(Rf,uSD),0.),260.)*5.)+w*on*warm*inside*(shop?.85:.62);
  if(shop&&!door)glow+=(1.-w)*uN*wall*vec3(1.,.7,.4)*.35;
} else if(vNn.y>.5) diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.42,.41,.4),.75);`)
    .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=glow;');
  };
  chunk(g, m, bl, { cell: 260, attr: true });
}

{ // pitched roofs, gable ends, chimneys
  const r = new Batch(), e = new Batch(), v = (x, y, z) => new V3(x, y, z); r.quad(v(-.5, 0, .5), v(1, 0, 0), v(0, 1, -.5), '#fff'); r.quad(v(.5, 0, -.5), v(-1, 0, 0), v(0, 1, .5), '#e8e8e8');
  for (const a of [[.5, 0, .49, .5, 0, -.49, .5, .98, 0], [-.5, 0, -.49, -.5, 0, .49, -.5, .98, 0]]) { const q = new T.BufferGeometry(); q.setAttribute('position', new T.Float32BufferAttribute(a, 3)); q.computeVertexNormals(); e.geo(q, null, '#fff'); }
  chunk(r.build(), propMat, roofs, { cell: 300 }); chunk(e.build(), lam(), roofs.map(o => o.twin = { m: o.m, c: o.wall, ob: o.ob }), { cell: 300, cast: false });
  const c = new Batch(); c.box(0, 0, 0, .8, 2.3, 1.3, '#fff').box(0, 2.3, 0, .95, .15, 1.45, '#ddd'); for (const s of [-.35, .35]) c.cyl(0, 2.45, s, .14, .11, .5, '#c9764f', 6); c.box(.3, 2.4, 0, .04, 1.7, .04, '#333').box(.3, 3.9, 0, 1.1, .03, .03, '#333'); for (let k = 0; k < 4; k++) c.box(-.15 + k * .25, 3.88, 0, .02, .02, .5, '#333'); chunk(c.build(), lam(), stacks, { far: 520 });
}
const signM = new T.MeshLambertMaterial({ map: signT, emissiveMap: signT, emissive: 0xffffff, emissiveIntensity: 0 });
signs.o = add(signs.build(), signM, false);

// ---------- clock faces ----------
const clockC = document.createElement('canvas'); clockC.width = clockC.height = 256; const clockT = new T.CanvasTexture(clockC); clockT.colorSpace = T.SRGBColorSpace;
const clockM = new T.MeshLambertMaterial({ map: clockT, emissiveMap: clockT, emissive: 0xffffff, emissiveIntensity: 0 });
const clocks = new Batch(true); { const b = clocks; for (const [x, y, z, o, s] of clockAt) for (const [a, c] of [[1, 0], [0, 1], [-1, 0], [0, -1]]) board(b, x + a * o, y, z + c * o, a, c, s, s); b.o = add(b.build(), clockM, false); }
const drawClock = t => { const g = clockC.getContext('2d'); g.fillStyle = '#e6d4b0'; g.fillRect(0, 0, 256, 256); g.translate(128, 128); g.fillStyle = '#fffaf0'; g.strokeStyle = '#1d2a44'; g.lineWidth = 9; g.beginPath(); g.arc(0, 0, 118, 0, 7); g.fill(); g.stroke(); g.lineCap = 'round';
  for (let i = 0; i < 12; i++) { g.rotate(PI / 6); g.lineWidth = i % 3 === 2 ? 11 : 5; g.beginPath(); g.moveTo(0, -104); g.lineTo(0, -88); g.stroke(); }
  for (const [a, l, w] of [[t / 12 * PI * 2, 58, 13], [t % 1 * PI * 2, 88, 8]]) { g.save(); g.rotate(a); g.lineWidth = w; g.beginPath(); g.moveTo(0, 12); g.lineTo(0, -l); g.stroke(); g.restore(); } g.setTransform(1, 0, 0, 1, 0, 0); clockT.needsUpdate = true; };


// ---------- bridges and riverside ----------
const [trees, lamps, benches, bins, rail, phones, posts, shelters] = Array.from({ length: 8 }, () => tracked([]));
const clearOf = (x, z, r, bad) => { for (const [a, b] of [[0, 0], [r, 0], [-r, 0], [0, r], [0, -r]]) { const v = at(x + a, z + b); if (!(v & LAND) || v & bad) return false; } return true; };
const tree = (x, z, s = rr(.8, 1.3)) => OBJ('Tree', x, z, 0, () => { trees.push({ m: mat4(x, 0, z, R() * 7, s, s * rr(.9, 1.2), s), c: pick(['#6f9a3f', '#5c8a3c', '#83a545', '#4f7d3d', '#4a7434', '#b98f3e']) }); solid(x, z, .6, .6, 3); });
const prop = (list, e, b) => { list.push(e); b.prop = e; };
const lamp = (x, z, nx, nz) => OBJ('Lamp post', x, z, ryOf(nx, nz), () => prop(lamps, { x: x + nx * 1.7, z: z + nz * 1.7, m: mat4(x, 0, z, ryOf(nx, nz)) }, solid(x, z, .3, .3, 6)));
const bench = (x, z, ry) => OBJ('Bench', x, z, ry, () => { prop(benches, { m: mat4(x, 0, z, ry) }, solid(x, z, 1.9, .7, .62, -1, ry)); });
for (const b of banks) {
  const s = sideOf(b); along(b, 3).forEach(([x, z, fx, fz], i) => {
    if (x < B0.x0 || x > B0.x1 || z < B0.z0 || z > B0.z1) return; const nx = fz * s, nz = -fx * s, q = o => [x + nx * o, z + nz * o], ok = p => !(at(p[0], p[1]) & (ROAD | RAIL));
    let p = q(.5); if (ok(p)) OBJ('Railing', p[0], p[1], ryOf(fx, fz), () => rail.push({ m: mat4(p[0], 0, p[1], ryOf(fx, fz)) })); p = q(4); if (i % 12 === 5 && ok(p)) lamp(p[0], p[1], -nx, -nz); p = q(3.6); if (i % 16 === 10 && ok(p)) bench(p[0], p[1], Math.atan2(-nx, -nz));
  });
}
for (const e of G.edges) {
  const runs = []; let a = -1; for (let s = 0; s <= e.len; s += 1.5) { const p = G.at(e, s), wet = !(at(p[0], p[1]) & LAND) && p[1] > B0.z0; if (wet && a < 0) a = s; if (!wet && a >= 0) { runs.push([a, s]); a = -1; } }
  for (const [r0, r1] of runs) {
    const s0 = Math.max(0, r0 - 5), s1 = Math.min(e.len, r1 + 5), L = s1 - s0, n = Math.ceil(L / 3), off = e.hw + e.sw + .1, kind = e.c === 4 ? 0 : e.id % 3, col = kind === 1 ? '#51606b' : '#c9bda4';
    for (const sd of [-1, 1]) { const mid = G.lane(e, 0, s0 + L / 2, sd * off); OBJ('Bridge side', mid[0], mid[1], ryOf(mid[2], mid[3]), () => {
      let was; for (let k = 0; k <= n; k++) {
        const q = G.lane(e, 0, s0 + L * k / n, sd * off);
        if (was) { const l = Math.hypot(q[0] - was[0], q[1] - was[1]), x = (q[0] + was[0]) / 2, z = (q[1] + was[1]) / 2, ry = ryOf(q[0] - was[0], q[1] - was[1]); S.box(x, -1.5, z, l + .1, 2.4, .45, col, ry); S.box(x, .9, z, l + .1, .22, .62, kind === 1 ? '#3f4c56' : '#ddd2ba', ry); solid(x, z, l + .1, .6, 1.5, -5, ry); if (k % 4 === 0 && kind !== 1) S.box(q[0], -1.5, q[1], .95, 3.1, .95, '#ddd2ba', ry); } was = q;
      }
      if (kind === 1 && L > 40) { // steel arch above the deck
        const m = Math.ceil(L / 4), hy = u => L * .68 * u * (1 - u) + .9; let w;
        for (let k = 0; k <= m; k++) { const q = G.lane(e, 0, s0 + L * k / m, sd * off), y = hy(k / m), p = new V3(q[0], y, q[1]); if (w) { const v = p.clone().sub(w), g = new T.BoxGeometry(v.length() + .2, .9, .7), c = w.clone().add(p).multiplyScalar(.5); g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new V3(1, 0, 0), v.clone().normalize())); S.geo(g, new T.Matrix4().makeTranslation(c.x, c.y, c.z), '#3f7068'); } if (k && k < m) S.box(q[0], 1, q[1], .16, Math.max(.1, y - 1), .16, '#3f7068'); w = p; }
      }
    }); }
    for (let s = r0 + 12; s < r1 - 8; s += 24) { const q = G.at(e, s); OBJ('Bridge pier', q[0], q[1], ryOf(q[2], q[3]), () => S.box(q[0], -7, q[1], 3.2, 5.8, off * 2 + 1, '#a89d88', ryOf(q[2], q[3]))); }
  }
}

// ---------- railway on its viaduct ----------
const DECK = 6.7;
{
  const arch = tracked([]), gird = tracked([]), a = new Batch(), b = new Batch(), s = new T.Shape(), brick = '#8a5646', steel = '#3f7068';
  s.moveTo(-6.1, -7); s.lineTo(-4.6, -7); s.lineTo(-4.6, 2.5); s.absellipse(0, 2.5, 4.6, 3.2, PI, 0, true); s.lineTo(4.6, -7); s.lineTo(6.1, -7); s.lineTo(6.1, 6.4); s.lineTo(-6.1, 6.4); a.geo(new T.ExtrudeGeometry(s, { depth: 8.4, bevelEnabled: false, curveSegments: 8 }).translate(0, 0, -4.2), null, brick);
  const track = b => { b.box(0, 6.4, 0, 12.3, .12, 8.2, '#6b6258'); for (const z of [-2.75, -1.25, 1.25, 2.75]) b.box(0, 6.62, z, 12.3, .14, .1, '#b9b4ab'); for (let x = -5.5; x < 6; x += 1) for (const z of [-2, 2]) b.box(x, 6.52, z, .28, .1, 2.5, '#4a3a2e'); };
  for (const z of [-4.35, 4.35]) a.box(0, 5.9, z, 12.3, .4, .7, '#b9a68c').box(0, 6.3, z, 12.3, 1, .4, brick).box(0, 7.3, z, 12.3, .18, .56, '#b9a68c'); track(a);
  b.box(0, 5.5, 0, 12.3, .95, 8, '#39504c'); for (const z of [-4.3, 4.3]) { b.box(0, 5, z, 12.3, 3, .3, steel).box(0, 7.95, z, 12.3, .2, .7, steel); for (let x = -5; x < 6; x += 2) b.box(x, 5, z, .16, 3, .6, '#355f58'); } track(b);
  for (const r of rails) for (const [x, z, fx, fz] of along(r, 12)) {
    if (Math.abs(x) > 2600 || Math.abs(z) > 2200) continue; const ry = ryOf(fx, fz), m = { m: mat4(x, 0, z, ry) }; let road = false;
    for (let u = -7; u <= 7; u += 1.4) for (const w of [-4.5, 0, 4.5]) if (at(x + fx * u - fz * w, z + fz * u + fx * w) & ROAD) road = true;
    OBJ(road ? 'Railway bridge' : 'Railway arch', x, z, ry, () => { (road ? gird : arch).push(m); if (!road) for (const s of [-1, 1]) solid(x + fx * s * 5.35, z + fz * s * 5.35, 1.6, 8.6, 6.4, -9, ry); solid(x, z, 12.4, 8.8, DECK, 5.4, ry); });
  }
  chunk(a.build(), lam(), arch, { cell: 260 }); chunk(b.build(), lam(), gird, { cell: 260 });
}
// ---------- street furniture ----------
const parked = tracked([]), CARC = ['#8f1f28', '#e9e6df', '#2b2f36', '#27497c', '#8d949c', '#b9bec2', '#2f6b5e', '#b4382c', '#6f7f8c', '#d8cfae', '#3a5f3f', '#16181c'];
for (const e of G.edges) {
  if (e.c > 3) continue; const mid = G.at(e, e.len / 2), zn = zoneAt(mid[0], mid[1]), busy = zn === 'centre' || zn === 'old', work = zn === 'docks' || zn === 'industry';
  for (const d of [0, 1]) {
    const lo = e.trim[d] + 5, hi = e.len - e.trim[1 - d] - 5, put = (s, o) => { const q = G.lane(e, d, s, o); return [q[0], q[1], q[2], q[3], -q[3], q[2], at(q[0], q[1])]; };
    for (let s = lo + (d ? 17 : 2); s < hi; s += 34) { const q = put(s, e.hw + .6); lamp(q[0], q[1], q[4], q[5]); }
    if (e.c > 1) for (let s = lo + 3; s < hi - 2; s += 6.2) if (R() < (work ? .12 : .36) && !(e.zeb && Math.abs(s - (d ? e.len - e.zeb : e.zeb)) < 11)) { const q = put(s, e.hw - .95); if (!(q[6] & LAND)) continue; const ry = ryOf(q[2], q[3]); OBJ('Parked car', q[0], q[1], ry, () => { const p = { m: mat4(q[0], 0, q[1], ry), c: pick(CARC), x: q[0], z: q[1], ry }; p.b = solid(q[0], q[1], 4, 1.75, 1.45, -1, ry); parked.push(p); }, { car: true }); }
    for (let s = lo + 8; s < hi; s += 13) {
      const r = R(), q = put(s, e.hw + .75); if (!(q[6] & LAND)) continue; const ry = Math.atan2(q[4], q[5]);
      if (e.c === 1 && r < .42 && !work) tree(q[0], q[1], rr(.75, 1)); else if (busy && r > .93) OBJ('Phone box', q[0], q[1], ry, () => prop(phones, { m: mat4(q[0], 0, q[1], ry) }, solid(q[0], q[1], 1, 1, 2.6, -1, ry))); else if (r > .895 && !work) OBJ('Post box', q[0], q[1], ry, () => prop(posts, { m: mat4(q[0], 0, q[1], ry) }, solid(q[0], q[1], .5, .5, 1.6))); else if (r > .8) OBJ('Litter bin', q[0], q[1], 0, () => prop(bins, { m: mat4(q[0], 0, q[1]), c: '#23282c' }, solid(q[0], q[1], .6, .6, 1.2)));
    }
    if (e.c === 1 && e.len > 90 && d === e.id % 2) { const q = put(lo + 18, e.hw + 2.5); if ((q[6] & LAND) && !(q[6] & BUILT)) { const ry = Math.atan2(q[4], q[5]), b = loc(q[0], q[1], ry, 0, -.6); OBJ('Bus shelter', q[0], q[1], ry, () => { shelters.push({ m: mat4(q[0], 0, q[1], ry) }); solid(b[0], b[1], 4, .2, 2.4, -1, ry); }); } }
  }
}
for (const e of zebras) for (const s of [-1, 1]) { const q = G.lane(e, 0, e.zeb + 2.1 * s, s * (e.hw + .45)); OBJ('Crossing beacon', q[0], q[1], 0, () => { for (let k = 0; k < 6; k++) S.cyl(q[0], k * .45, q[1], .07, .07, .45, k % 2 ? '#1a1a1a' : '#f4f4f0', 6); S.geo(new T.SphereGeometry(.2, 8, 6), mat4(q[0], 2.85, q[1]), '#ff9a1f'); glows.push([q[0], 2.85, q[1], 1.3, '#ff9a2a']); solid(q[0], q[1], .2, .2, 2.8); }); }
for (const p of paths) along(p, 22).forEach(([x, z, fx, fz], i) => { const a = x - fz * 2.4, b = z + fx * 2.4; if (!clearOf(a, b, 1, ROAD | RAIL | BUILT)) return; if (i % 2) bench(a, b, Math.atan2(fz, -fx)); else lamp(a, b, fz, -fx); });
// trees: thick in the parks, dotted through gardens, and fields beyond the map
const LEAFY = { centre: .05, docks: .02, industry: .05, old: .14, west: .3, east: .34, oak: .32 };
for (let x = B0.x0 + 4; x < B0.x1; x += 9.5) for (let z = B0.z0 + 4; z < B0.z1; z += 9.5) {
  const a = x + rr(-4, 4), b = z + rr(-4, 4), v = at(a, b); if (!(v & LAND) || v & (ROAD | RAIL | BUILT | SOFT)) continue; const wood = Math.sin(a * .021 + 1) * Math.cos(b * .026) + Math.sin(a * .05 + b * .043) * .5, park = v & GREEN;
  if (R() > (park ? .38 + wood * .42 : LEAFY[zoneAt(a, b)]) || !clearOf(a, b, 2.3, ROAD | RAIL | BUILT | SOFT)) continue; tree(a, b, park ? rr(1, 1.9) : rr(.7, 1.15));
}
// ---------- stunt ramps, fitted into open ground once everything else is in place ----------
const RAMPS = []; // x,z is the middle of the foot; it climbs along ry
const rampPart = (r, x, z) => { const dx = x - r.x, dz = z - r.z; return [dx * r.c - dz * r.s, dx * r.s + dz * r.c]; };
const rampUp = (x, z, y) => { // height of any ramp here that a wheel or foot at height y could be on
  let h = 0; for (const r of RAMPS) { if (r.gone || Math.abs(x - r.x) > 16 || Math.abs(z - r.z) > 16) continue; const [u, w] = rampPart(r, x, z); if (u < 0 || u > r.l || Math.abs(w) > r.w / 2) continue; const q = r.h * Math.pow(u / r.l, 1.5); if (q > h && q <= y + .8) { h = q; rampUp.on = r; rampUp.slope = 1.5 * r.h / r.l * Math.sqrt(u / r.l); } } return h;
};
{
  let seed = 1996; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (const t of trees) { const x = t.m.elements[12], z = t.m.elements[14]; t.b = near(x, z).find(b => b.w === .3 && b.x === x && b.z === z); }
  const owner = new Map(trees.map(t => [t.b, t]));
  const clear = (x, z, ry, from, to, w, ramps, wetFrom) => { // is there a straight, open run here? gives back the trees in the way
    const cut = new Set();
    for (let u = from; u <= to; u += 2.5) for (const v of [-w / 2, 0, w / 2]) {
      const p = loc(x, z, ry, u, v), b = at(p[0], p[1]), on = ramps.some(([a, c]) => u > a - 2 && u < c + 2); if (u > wetFrom) { if (b & (LAND | ROAD)) return null; continue; }
      if (!(b & LAND) || b & (RAIL | BUILT) || (on && b & (ROAD | SOFT)) || p[0] < B0.x0 + 8 || p[0] > B0.x1 - 8 || p[1] < B0.z0 + 8 || p[1] > B0.z1 - 8) return null;
      for (const q of near(p[0], p[1])) if (q.y0 < 4 && pushOut(q, p[0], p[1], 1.4)) { if (owner.has(q)) cut.add(owner.get(q)); else return null; }
    } return cut;
  };
  const find = (px, py, rad, from, to, w, ramps, wetFrom = 1e9, tries = 5000) => { let best; for (let i = 0; i < tries; i++) { const a = rnd() * PI * 2, d = Math.sqrt(rnd()) * rad * K, x = X(px) + Math.cos(a) * d, z = Z(py) + Math.sin(a) * d, ry = rnd() * PI * 2, cut = clear(x, z, ry, from, to, w, ramps, wetFrom); if (cut && (!best || cut.size < best.cut.size)) { best = { x, z, ry, cut }; if (!cut.size) break; } } return best; };
  const fell = cut => { for (const t of cut) { unsolid(t.b); trees.splice(trees.indexOf(t), 1); } };
  const build = (x, z, ry, w, l, h) => OBJ('Stunt ramp', x, z, ry, ob => {
    const r = { x, z, ry, w, l, h, c: Math.cos(ry), s: Math.sin(ry) }, b = new Batch(), N = 10; ob.ramp = r; const H = i => h * Math.pow(i / N, 1.5), V = (u, y, v) => new V3(u, y, v); RAMPS.push(r);
    for (let i = 0; i < N; i++) {
      const u0 = l * i / N, du = l / N, y0 = H(i) + .02, dy = H(i + 1) - H(i); b.quad(V(u0, y0, w / 2), V(du, dy, 0), V(0, 0, -w), i % 2 ? '#a9763f' : '#b98549');
      for (const s of [-1, 1]) { b.quad(V(u0, y0 + .015, s > 0 ? w / 2 : -w / 2 + .45), V(du, dy, 0), V(0, 0, -.45), i % 2 ? '#f2c11d' : '#1b1b1d'); b.box(u0 + du / 2, 0, s * (w / 2 - .06), du, Math.max(.02, (H(i) + H(i + 1)) / 2 - .04), .1, i % 2 ? '#f2c11d' : '#1b1b1d'); }
    }
    for (const s of [-1, 0, 1]) b.box(l - .12, 0, s * (w / 2 - .12), .18, h - .05, .18, '#6b4a2b'); b.box(l - .12, h * .45, 0, .12, .2, w, '#6b4a2b').box(l - .1, h - .28, 0, .12, .28, w, '#c9222a');
    const o = add(b.build(), propMat); o.position.set(x, 0, z); o.rotation.y = ry; let p = loc(x, z, ry, l - .15, 0); solid(p[0], p[1], .3, w, h - .12, -1, ry).ramp = r;
    for (let i = 3; i < N; i++) for (const s of [-1, 1]) { p = loc(x, z, ry, l * (i + .5) / N, s * (w / 2 - .1)); solid(p[0], p[1], l / N, .2, H(i) - .12, -1, ry).ramp = r; }
    claim(...loc(x, z, ry, l / 2, 0), l, w, ry);
  });
  { // the big one at Meadowbrook: over a row of parked cars and down the other side
    const gap = 19, l = 12, q = find(700, 800, 105, -62, l * 2 + gap + 30, 7, [[0, l * 2 + gap]], 1e9, 9000);
    if (q) {
      fell(q.cut); build(q.x, q.z, q.ry, 6, l, 3.1); const e = loc(q.x, q.z, q.ry, l * 2 + gap, 0); build(e[0], e[1], q.ry + PI, 7, l, 3); RAMPS.show = { x: q.x, z: q.z, ry: q.ry, l, gap };
      for (let i = 0; i < 7; i++) { const p = loc(q.x, q.z, q.ry, l + 2.3 + i * 2.4, 0), ry = q.ry + PI / 2, o = { m: mat4(p[0], 0, p[1], ry), c: CARC[(i * 5 + 1) % CARC.length], x: p[0], z: p[1], ry }; OBJ('Parked car', p[0], p[1], ry, () => { o.b = solid(p[0], p[1], 4, 1.75, 1.45, -1, ry); parked.push(o); }, { car: true }); }
    }
  }
  for (const [x, y, rad, n, h] of [[1150, 170, 130, 2, 2], [250, 500, 120, 2, 1.9], [590, 120, 100, 1, 1.9], [210, 800, 170, 2, 2], [560, 975, 90, 1, 2], [130, 70, 110, 1, 1.9], [1010, 860, 190, 2, 1.8], [1190, 500, 150, 1, 1.8], [760, 180, 90, 1, 1.8]]) for (let k = 0; k < n; k++) { const l = 7.5, q = find(x, y, rad, -32, l + 26, 5, [[0, l]]); if (q) { fell(q.cut); build(q.x, q.z, q.ry, 4.6, l, h); } }
  for (const [x, y, rad] of [[1180, 150, 170], [680, 700, 260], [420, 250, 260]]) { const l = 7.5, q = find(x, y, rad, -34, l + 24, 5, [[0, l]], l + 5, 12000); if (q) { fell(q.cut); build(q.x, q.z, q.ry, 4.6, l, 2); RAMPS.at(-1).wet = true; } } // and a few aimed at the water
}
const outer = tracked([]), lands = Object.values(land);
for (let k = 0; k < 2600; k++) { const x = rr(B0.x0 - 620, B0.x1 + 620), z = rr(B0.z0 - 620, B0.z1 + 620); if ((x > B0.x0 - 4 && x < B0.x1 + 4 && z > B0.z0 - 4 && z < B0.z1 + 4) || Math.sin(x * .018) * Math.cos(z * .02) < -.1 || !lands.some(p => inPoly(x, z, p)) || (z < B0.z0 && G.edges.some(e => e.c < 4 && Math.abs(x - e.p[0][0]) < 14))) continue; OBJ('Tree', x, z, 0, () => outer.push({ m: mat4(x, 0, z, R() * 7, rr(1.1, 2.1)), c: pick(['#5c8a3c', '#6f9a3f', '#4f7d3d', '#4a7434']) })); }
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
  const p = new Batch(); p.box(0, 0, 0, .95, .25, .95, red).box(0, 2.2, 0, .95, .32, .95, red).box(0, 2.52, 0, .7, .12, .7, red).box(0, .25, 0, .78, 1.95, .78, '#a9c4cc').box(0, 2.28, .48, .7, .16, .02, '#fff6e4').box(0, 2.28, -.48, .7, .16, .02, '#fff6e4'); for (const x of [-.43, .43]) for (const z of [-.43, .43]) p.box(x, .25, z, .1, 1.95, .1, red); for (let y = .6; y < 2.2; y += .36) p.box(0, y, 0, .84, .04, .84, red); chunk(p.build(), lam(), phones, { far: 420 }); for (const q of phones) { making = q.ob; glows.push([q.m.elements[12], 2, q.m.elements[14], 1.6, '#ffe0a0']); making = null; }
  const o = new Batch(); o.cyl(0, 0, 0, .26, .26, .18, '#1a1a1a', 12).cyl(0, .18, 0, .23, .23, 1.2, red, 12).cyl(0, 1.38, 0, .29, .2, .16, red, 12).box(0, 1.15, .22, .26, .05, .04, '#1a1a1a').box(0, .8, .225, .2, .24, .02, '#fff6e4'); chunk(o.build(), lam(), posts, { far: 300 });
  const h = new Batch(); for (const x of [-1.9, 1.9]) h.box(x, 0, -.6, .1, 2.4, .1, dark).box(x, 0, .5, .1, 2.4, .1, dark); h.box(0, 2.4, 0, 4.1, .12, 1.6, dark).box(0, .5, -.6, 3.8, 1.7, .04, '#b9d2da').box(0, .5, -.35, 2.8, .08, .35, '#b3262e').cyl(2.5, 0, .5, .05, .05, 2.9, dark, 6).box(2.5, 2.4, .5, .6, .6, .06, '#b3262e').box(2.5, 2.6, .54, .45, .2, .02, '#fff'); chunk(h.build(), lam(), shelters, { far: 420 });
}
const softT = canvasTex(64, 64, g => { const q = g.createRadialGradient(32, 32, 0, 32, 32, 32); q.addColorStop(0, '#fff'); q.addColorStop(.35, '#888'); q.addColorStop(1, '#000'); g.fillStyle = q; g.fillRect(0, 0, 64, 64); });
const addM = o => new T.MeshBasicMaterial({ map: softT, blending: T.AdditiveBlending, transparent: true, depthWrite: false, fog: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8, ...o });
const poolM = addM({ color: 0xffa245 }), pools = inst(new T.PlaneGeometry(15, 15).rotateX(-PI / 2), poolM, lamps.map(l => ({ m: mat4(l.x, .06, l.z) })), false, false, 400); pools.frustumCulled = false;
{ // metro sign
  const [x, z] = METRO, t = canvasTex(128, 128, g => { g.fillStyle = '#1d56b0'; g.fillRect(0, 0, 128, 128); g.strokeStyle = g.fillStyle = '#fff'; g.lineWidth = 6; g.strokeRect(6, 6, 116, 116); g.font = '800 100px Arial'; g.textAlign = 'center'; g.fillText('M', 64, 101); }), b = new Batch(); OBJ('Metro sign', x + 4.6, z + 4, 0, () => {
  for (const s of [-1, 1]) board(b, x + 4.6, 5.2, z + 4 + s * .13, 0, s, 1.9, 1.9); S.box(x + 4.6, 4.2, z + 4, 2, 2, .2, '#1d56b0'); S.box(x + 4.6, 0, z + 4, .18, 4.3, .18, '#2a2f36'); add(b.build(), new T.MeshBasicMaterial({ map: t }), false); glows.push([x + 4.6, 5.2, z + 4, 4, '#4f8cff']); });
}
const lamps0 = lamps.length, SPARE = 1500; let glowM, glowG, glowN; { // soft halos at night
  const all = [...lamps.map(l => [l.x, 5.2, l.z, 2.3, '#ffc98a']), ...glows, ...Array.from({ length: SPARE }, () => [0, -99, 0, 1, '#fff'])], g = new T.BufferGeometry(); glowN = all.length - SPARE; // a few spare lights for things added in the editor
 
  g.setAttribute('position', new T.Float32BufferAttribute(all.flatMap(a => [a[0], a[1], a[2]]), 3)); g.setAttribute('color', new T.Float32BufferAttribute(all.flatMap(a => C(a[4]).toArray()), 3)); g.setAttribute('sz', new T.Float32BufferAttribute(all.map(a => a[3]), 1));
  glowM = new T.ShaderMaterial({ uniforms: { uN: U.night, map: { value: softT }, H: { value: 800 } }, vertexShader: 'attribute float sz;attribute vec3 color;varying vec3 c;varying float f;uniform float H;void main(){vec4 p=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*p;gl_PointSize=max(1.5,sz*H/-p.z);c=color;f=exp(p.z*.0016);}', fragmentShader: 'uniform sampler2D map;uniform float uN;varying vec3 c;varying float f;void main(){gl_FragColor=vec4(c*texture2D(map,gl_PointCoord).r*uN*f*.9,1.);}', blending: T.AdditiveBlending, transparent: true, depthWrite: false });
  glowG = g; const o = new T.Points(g, glowM); o.frustumCulled = false; scene.add(o);
}
const bulbs = [0, 1, 2, 3].map(() => { const l = new T.PointLight(0xffb466, 0, 32, 1.4); scene.add(l); return l; });


chunk(new T.BoxGeometry(1, 1, 1).translate(0, .5, 0), new T.MeshLambertMaterial(), boxes, { cell: 220, far: 1300 });
for (const k in cellsS) { const [i, j] = k.split(',').map(Number), o = cellsS[k].o = add(cellsS[k].build(), propMat); tiles.push(cellsS[k].tile = { o, x: (i + .5) * 220, z: (j + .5) * 220, far: 2600, from: 0 }); }
glass.o = add(glass.build(), lam({ transparent: true, opacity: .22, depthWrite: false }), false, false);

// ---------- sky, water, hills ----------
const noise = `float hs(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hs(i),hs(i+vec2(1,0)),f.x),mix(hs(i+vec2(0,1)),hs(i+vec2(1,1)),f.x),f.y);}
float fb(vec2 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*ns(p);p=p*2.03+7.1;a*=.5;}return s;}`;
const skyU = { uN: U.night, t: U.time, top: U.top, hor: U.hor, sd: U.sunDir, sc: U.sunCol };
const sky = new T.Mesh(new T.SphereGeometry(4400, 32, 20), new T.ShaderMaterial({ uniforms: skyU, side: T.BackSide, depthWrite: false, vertexShader: 'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader: `varying vec3 d;uniform float uN,t;uniform vec3 top,hor,sd,sc;${noise}
void main(){vec3 v=normalize(d);float y=max(v.y,0.);vec3 c=mix(hor,top,pow(smoothstep(0.,.75,y),.62));float s=max(dot(v,sd),0.);
c+=sc*(pow(s,9.)*.22+pow(s,90.)*.4)*(1.-uN);c+=sc*smoothstep(.9993,.9997,s)*9.*(1.-uN);
float m=dot(v,normalize(vec3(-sd.x,max(-sd.y,.12),-sd.z)));c+=vec3(.9,.93,1.)*(smoothstep(.9994,.9997,m)*1.6+pow(max(m,0.),220.)*.12)*uN;
vec2 q=v.xz/(y+.12);float st=step(.9975,hs(floor(v.xz/(y+.35)*210.)));c+=st*smoothstep(.65,1.,uN)*smoothstep(.02,.3,y)*.8;
float k=fb(q*1.25+t*.006),cl=smoothstep(.5,.78,k)*smoothstep(.0,.16,y);vec3 cc=mix(mix(hor,vec3(1.),.45)+sc*pow(s,4.)*.35,hor*.55,smoothstep(.6,.95,k)*.5);c=mix(c,mix(cc,top*1.7+.01,uN),cl*.8);
gl_FragColor=vec4(c,1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}` })); sky.frustumCulled = false; sky.renderOrder = -100; scene.add(sky);
const waterM = new T.ShaderMaterial({ uniforms: skyU, vertexShader: 'varying vec3 w;void main(){vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}',
  fragmentShader: `varying vec3 w;uniform float uN,t;uniform vec3 top,hor,sd,sc;${noise}
float hh(vec2 p){return ns(p*.22+t*.22)*1.1+ns(p*.6-t*.35)*.5+ns(p*1.7+t*.6)*.16;}
void main(){vec3 V=w-cameraPosition;float D=length(V);V/=D;float e=.25+D*.004,k=1./(1.+D*.012);float h=hh(w.xz);vec3 n=normalize(vec3((h-hh(w.xz+vec2(e,0.)))/e*k,1.,(h-hh(w.xz+vec2(0.,e)))/e*k));
vec3 r=reflect(V,n);r.y=abs(r.y);float f=.06+.94*pow(1.-max(dot(-V,n),0.),4.);vec3 s=mix(hor,top,smoothstep(0.,.6,r.y));
vec3 deep=mix(vec3(.015,.13,.17),vec3(.006,.016,.035),uN);vec3 c=mix(deep,s,min(f,.85));c+=sc*pow(max(dot(r,sd),0.),140.)*2.2*(1.-uN);
c=mix(hor,c,exp(-D*D*.0000006));gl_FragColor=vec4(c,1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}` });
{
  const w = new T.Mesh(new T.PlaneGeometry(9000, 9000).rotateX(-PI / 2), waterM); w.position.y = -3; w.renderOrder = -50; scene.add(w);
  const pondM = waterM.clone(); pondM.uniforms = skyU; pondM.depthFunc = T.AlwaysDepth; const b = new Batch(); lakes.forEach(l => polyFlat(b, l)); const p = new T.Mesh(b.build(), pondM); p.renderOrder = -24.5; scene.add(p);
  disc(yard, X(636), Z(146), 11, '#8fbf5a', 6); // the island in the park lake
  const h = new Batch(), n = 170, hy = k => Math.min(1, Math.abs((k / n * 360 - 319.5 + 540) % 360 - 180) < 30 ? 0 : (Math.abs((k / n * 360 - 319.5 + 540) % 360 - 180) - 29) / 34) * (60 + 90 * Math.pow(Math.abs(Math.sin(k * .21) * Math.cos(k * .083 + 1)), 1.2) + 20 * Math.sin(k * 1.7)), pt = (k, r, y) => { const a = (k % n) / n * PI * 2; return new V3(Math.cos(a) * r, y, Math.sin(a) * r); };
  for (let k = 0; k < n; k++) { const deg = k / n * 360; if (deg > 290 && deg < 349) continue; for (const [r0, y0, r1, y1, c] of [[2150, 0, 2500, .45, '#6d8a52'], [2500, .45, 2950, 1, '#5b7a55']]) { const a = pt(k, r0, -5 + hy(k % n) * y0), e = pt(k + 1, r0, -5 + hy((k + 1) % n) * y0), f = pt(k, r1, hy(k % n) * y1), q = pt(k + 1, r1, hy((k + 1) % n) * y1), g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute([a, f, e, e, f, q].flatMap(v => v.toArray()), 3)); g.computeVertexNormals(); h.geo(g, null, c); } }
  add(h.build(), propMat, false, false);
}
yard.o = layer(yard, grassT, -24);

// ---------- traffic (keeps left) ----------
const focus = { x: X(690), z: Z(430) }, farOff = (x, z) => Math.hypot(x - focus.x, z - focus.z), M0 = new T.Matrix4(), M1 = new T.Matrix4(), M2 = new T.Matrix4(), tmp = new V3();
const CYC = 8, streets = G.edges.filter(e => e.c < 4 && e.len > 18), OFF = [0, 3, 2.5, 1.75], TOP = [0, 12, 9.5, 7.5];
for (const n of G.nodes) n.ways = n.arms.filter(a => a.e.c < 4);
const phase = (n, t) => { const u = (t + n.id * 3.1) / CYC, f = u % 1; return [n.ways[Math.floor(u) % n.ways.length], f < .72 ? 2 : f < .86 ? 1 : 0]; };
const heads = tracked([]); {
  const b = new Batch(), poles = tracked([]); b.cyl(0, 0, 0, .1, .08, 3.2, '#26343f', 6).box(0, 2.5, 0, .4, 1.2, .4, '#1a1f26');
  for (const n of G.nodes) if (n.signal) for (const a of n.ways) { const d = 1 - a.dir, q = G.lane(a.e, d, a.e.len - a.e.trim[1 - d] + 1, a.e.hw + .6); OBJ('Traffic light', q[0], q[1], ryOf(q[2], q[3]), () => { poles.push({ m: mat4(q[0], 0, q[1], ryOf(q[2], q[3])) }); solid(q[0], q[1], .3, .3, 4); for (let k = 0; k < 3; k++) heads.push({ m: mat4(q[0] - q[2] * .21, 3.5 - k * .38, q[1] - q[3] * .21), n, a, k, c: 0 }); }); }
  chunk(b.build(), lam(), poles, { far: 600 });
}
const headI = inst(new T.SphereGeometry(.14, 8, 6), new T.MeshBasicMaterial(), heads, false, false, 300); heads.forEach((h, i) => h.at = [{ o: headI, i }]); headI.frustumCulled = false;
const paintSignals = t => { let ch = false; heads.forEach((h, i) => { const [a, g] = phase(h.n, t), on = a === h.a ? (g === 2 ? 2 : g === 1 ? 1 : 0) : 0, c = on === h.k ? 1 : 2; if (h.c === c) return; h.c = c; ch = true; headI.setColorAt(i, C((c === 1 ? ['#ff2a20', '#ffb020', '#30ff80'] : ['#3a0d0b', '#3a2a0b', '#0b3018'])[h.k])); }); if (ch) headI.instanceColor.needsUpdate = true; };
const shell = f => { const b = new Batch(); f((pts, w, c) => { const s = new T.Shape(); pts.forEach(([x, y], i) => i ? s.lineTo(x, y) : s.moveTo(x, y)); b.geo(new T.ExtrudeGeometry(s, { depth: w, bevelEnabled: false }).translate(0, 0, -w / 2), null, c); }, b); return b.build(); };
const wheels = (b, xs, z, r) => { for (const x of xs) for (const s of [-z, z]) { b.geo(new T.CylinderGeometry(r, r, .24, 12).rotateX(PI / 2), mat4(x, r, s), '#15161a'); b.geo(new T.CylinderGeometry(r * .5, r * .5, .26, 8).rotateX(PI / 2), mat4(x, r, s), '#b9bcc0'); } };
const KIND = [
  { len: 3.9, g: shell((ex, b) => { ex([[-1.92, .33], [1.95, .33], [1.98, .62], [1.86, .84], [.95, .95], [-1.85, .95], [-1.95, .6]], 1.64, '#fff'); ex([[.95, .93], [.3, 1.38], [-1.35, 1.4], [-1.84, .94]], 1.46, '#1c2a34'); ex([[.32, 1.36], [.22, 1.43], [-1.3, 1.45], [-1.42, 1.38]], 1.48, '#fff'); for (const x of [-.42, -1.2]) ex([[x, .94], [x + .1, .94], [x + .1, 1.4], [x, 1.4]], 1.49, '#fff'); b.box(1.95, .36, 0, .12, .18, 1.62, '#2a2c30').box(-1.93, .36, 0, .12, .18, 1.62, '#2a2c30').box(1.97, .5, 0, .04, .12, .5, '#f4f4ee').box(-1.96, .58, 0, .04, .12, .5, '#f2c83a'); wheels(b, [-1.22, 1.22], .74, .3); }) },
  { len: 5, g: shell((ex, b) => { ex([[-2.45, .4], [2.45, .4], [2.48, .95], [1.75, 1.15], [1.05, 2.15], [-2.4, 2.2], [-2.48, .8]], 1.84, '#fff'); ex([[1.72, 1.18], [1.1, 2.02], [.35, 2.02], [.35, 1.18]], 1.87, '#1c2a34'); b.box(2.45, .42, 0, .14, .22, 1.84, '#2a2c30').box(-2.47, .42, 0, .1, .22, 1.84, '#2a2c30'); wheels(b, [-1.55, 1.6], .82, .34); }) },
  { len: 9, g: shell((ex, b) => { const r = '#b81c24'; b.box(0, .4, 0, 9, 3.95, 2.35, r); for (const s of [-1.18, 1.18]) b.box(-.1, 1.3, s, 8.2, .85, .04, '#22303a').box(-.1, 3, s, 8.4, .8, .04, '#22303a').box(.3, 2.35, s, 5, .42, .05, '#f0e6cc'); b.box(4.5, 1.25, 0, .05, 1.05, 2.1, '#22303a').box(4.5, 2.95, 0, .05, .85, 2.1, '#22303a').box(4.5, 2.4, 0, .06, .4, 1.5, '#1a1a1a').box(4.54, 2.47, 0, .03, .24, 1.2, '#ffe27a').box(-4.5, 3, 0, .05, .8, 2, '#22303a').box(0, 4.35, 0, 8.8, .1, 2.2, '#d8d4cc'); wheels(b, [-2.6, 2.9], 1.06, .48); }) }];
// ---------- supercars and hypercars: smooth bodies lofted through cross-sections along the car ----------
const loft = (b, st, sec, col, smooth = true, caps = true) => {
  let S = st; if (smooth) { S = []; const n = st.length, cr = (a, p, q, d, t) => .5 * (2 * p + (q - a) * t + (2 * a - 5 * p + 4 * q - d) * t * t + (3 * p - a - 3 * q + d) * t * t * t); for (let i = 0; i < n - 1; i++) for (let k = 0; k < 4; k++) S.push(st[i].map((v, e) => cr((st[i - 1] || st[i])[e], v, st[i + 1][e], (st[i + 2] || st[i + 1])[e], k / 4))); S.push(st[n - 1]); }
  const P = [], I = [], rings = S.map(s => { const h = sec(s); return [...h, ...h.slice(0, -1).reverse().map(([z, y]) => [-z, y])].map(([z, y]) => [s[0], y, z]); }), m = rings[0].length; rings.forEach(r => r.forEach(p => P.push(...p)));
  for (let i = 0; i < rings.length - 1; i++) for (let j = 0; j < m - 1; j++) { const a = i * m + j, c = a + m; I.push(a, c, c + 1, a, c + 1, a + 1); }
  let g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setIndex(I); if (smooth) { g.computeVertexNormals(); g = g.toNonIndexed(); } else { g = g.toNonIndexed(); g.computeVertexNormals(); } b.geo(g, null, col);
  if (caps) for (const [r, f] of [[rings[0], 0], [rings.at(-1), 1]]) { const q = []; for (let j = 1; j < m - 1; j++) q.push(...r[0], ...(f ? r[j] : r[j + 1]), ...(f ? r[j + 1] : r[j])); const c = new T.BufferGeometry(); c.setAttribute('position', new T.Float32BufferAttribute(q, 3)); c.computeVertexNormals(); b.geo(c, null, col); }
};
const hull = ([, w, yb, ys, yc]) => [[w * .9, yb], [w * .985, lerp(yb, ys, .25)], [w, lerp(yb, ys, .5)], [w * .965, lerp(yb, ys, .82)], [w * .86, ys], [w * .66, lerp(ys, yc, .35) + .005], [w * .4, lerp(ys, yc, .85) + .01], [0, yc + .015]];
const canopy = ([, w, yb, yt]) => [[w, yb], [w * .93, lerp(yb, yt, .4)], [w * .8, lerp(yb, yt, .8)], [w * .6, lerp(yb, yt, .97)], [0, yt + .012]], lid = ([, w, yb, yt]) => [[w * .81, lerp(yb, yt, .8) + .006], [w * .61, lerp(yb, yt, .97) + .014], [0, yt + .028]];
const CARBON = '#15161a', TINT = '#111a21';
const exotic = ({ len, w, body, glass, roof, ax, r = .34, rim = '#c9ccd1', sharp, more }) => {
  const b = new Batch(), x0 = body[0][0], x1 = body.at(-1)[0]; loft(b, body, hull, '#fff', !sharp); loft(b, glass, canopy, TINT, !sharp); if (roof) loft(b, roof, lid, '#fff', !sharp, false);
  b.box((x0 + x1) / 2, .12, 0, x1 - x0 - .5, .07, w * .84, CARBON).box(x1 - .22, .13, 0, .42, .035, w * .78, CARBON).box(x0 + .1, .2, 0, .3, .16, w * .7, CARBON); // floor, splitter, diffuser
  for (const s of [-1, 1]) {
    b.box((ax[0] + ax[1]) / 2, .11, s * (w / 2 - .05), ax[1] - ax[0] - .8, .07, .1, CARBON);
    for (const x of ax) {
      const disc = (rad, out, d, c, n) => b.geo(new T.CylinderGeometry(rad, rad, d, n).rotateX(PI / 2), mat4(x, r, s * (out - d / 2)), c), o = w / 2;
      disc(r + .055, o - .015, .2, '#0b0c0e', 18); disc(r, o, .27, CARBON, 18); disc(r * .76, o + .004, .05, '#2b2d32', 16);
      for (let i = 0; i < 5; i++) b.geo(new T.BoxGeometry(r * .7, .05, .03).translate(r * .37, 0, 0).rotateZ(i * PI * .4 + .3), mat4(x, r, s * (o + .006)), rim); disc(.06, o + .025, .04, rim, 8);
    }
  }
  more(b); return { len, w, h: Math.max(...glass.map(g => g[3])) + .04, g: b.build() };
};
const wing = (b, x, y, span, chord, from, col = '#fff') => { b.box(x, y, 0, chord, .035, span, col).box(x - chord / 2, y + .02, 0, .03, .05, span, CARBON); for (const s of [-1, 1]) b.box(x, y - .07, s * span / 2, chord + .08, .17, .025, CARBON).box(x + .03, from, s * span * .3, .1, y - from, .03, CARBON); };
const pair = (b, x, y, z, ...a) => { for (const s of [-1, 1]) b.box(x, y, s * z, ...a); };
const LAMPS = { 3: [-.34, .5, -.02, .7], 4: [-.42, .47, -.02, .76], 5: [-.36, .48, -.02, .64], 6: [-.34, .52, -.02, .68], 7: [-.36, .48, -.02, .74] }; // where the lights sit: front x, y; back x, y
const lampAt = (o, k, L, f) => { const a = LAMPS[k]; if (!a) return o.set(f ? L / 2 : -L / 2, 0, 0); return f ? o.set(L / 2 + a[0], a[1] - .31, .55) : o.set(-L / 2 + a[2], a[3] - .34, .5); }; // x, lift, height scale
KIND.push(
  exotic({ len: 4.4, w: 1.92, ax: [-1.25, 1.32], // Cavallo GT
    body: [[-2.2, .78, .34, .78, .8], [-1.9, .9, .2, .86, .83], [-1.25, .95, .14, .92, .84], [-.5, .9, .13, .77, .78], [.5, .88, .13, .7, .71], [1.3, .93, .14, .76, .6], [1.9, .84, .16, .58, .5], [2.2, .6, .22, .4, .42]],
    glass: [[-1.75, .5, .78, .84], [-.95, .7, .74, 1.01], [-.25, .75, .72, 1.12], [.3, .75, .68, 1.09], [.8, .74, .64, .9], [1.25, .7, .56, .63]], roof: [[-1.3, .62, .76, .93], [-.8, .71, .74, 1.04], [-.25, .75, .72, 1.12], [.2, .75, .69, 1.1]],
    more: b => { pair(b, -.62, .4, .885, .5, .26, .06, CARBON); b.box(-2.2, .46, 0, .04, .1, 1.2, CARBON).box(-2.22, .5, 0, .04, .11, .5, '#f2c83a').box(2.1, .24, 0, .14, .1, .8, CARBON); pair(b, -2.2, .24, .42, .12, .08, .08, '#c9ccd1'); for (let i = 0; i < 4; i++) b.box(-1.5 - i * .1, .85 - i * .006, 0, .04, .03, .7, CARBON); } }),
  exotic({ len: 4.6, w: 2.02, ax: [-1.3, 1.42], sharp: true, r: .35, rim: '#b99a4a', // Toro Furioso
    body: [[-2.3, .9, .36, .9, .9], [-1.95, .97, .2, .95, .93], [-1.1, 1, .14, .95, .9], [-.4, .96, .13, .79, .8], [.5, .93, .13, .7, .71], [1.42, .97, .14, .74, .58], [2.05, .9, .16, .5, .46], [2.3, .74, .2, .36, .38]],
    glass: [[-1.55, .55, .84, .93], [-.55, .74, .76, 1.08], [.15, .75, .7, 1.11], [1.35, .74, .55, .6]], roof: [[-1.2, .64, .8, .99], [-.55, .74, .76, 1.08], [.15, .75, .7, 1.11]],
    more: b => { wing(b, -2.1, 1.22, 1.8, .36, .9); pair(b, -.72, .72, .86, .75, .2, .2, CARBON); pair(b, -.6, .3, .95, .55, .22, .05, CARBON); b.box(-2.3, .42, 0, .04, .16, 1.5, CARBON).box(-2.32, .46, 0, .04, .11, .5, '#f2c83a').box(2.2, .2, 0, .16, .1, 1.1, CARBON); pair(b, -2.3, .26, .22, .14, .1, .1, '#c9ccd1'); for (let i = 0; i < 5; i++) b.box(-1.5 - i * .13, .93, 0, .05, .035, .95, CARBON); } }),
  exotic({ len: 4.9, w: 2, ax: [-1.4, 1.5], // Kestrel V12
    body: [[-2.45, .72, .36, .7, .73], [-2.05, .88, .2, .8, .8], [-1.4, .98, .14, .9, .84], [-.5, .93, .13, .77, .78], [.6, .92, .13, .71, .71], [1.5, .97, .14, .77, .6], [2.1, .86, .16, .57, .5], [2.45, .58, .22, .38, .4]],
    glass: [[-2.05, .42, .78, .82], [-1.15, .68, .77, .99], [-.35, .77, .73, 1.12], [.25, .77, .69, 1.1], [.85, .76, .64, .89], [1.4, .68, .55, .62]], roof: [[-.9, .72, .76, 1.04], [-.35, .77, .73, 1.12], [.2, .77, .7, 1.105]],
    more: b => { pair(b, -.7, .36, .92, .7, .2, .06, CARBON); b.box(-2.44, .42, 0, .04, .14, 1.1, CARBON).box(-2.46, .46, 0, .04, .11, .5, '#f2c83a').box(2.36, .24, 0, .14, .08, .7, CARBON).box(-2.2, .85, 0, .26, .03, 1.5, '#fff'); pair(b, -2.2, .76, .7, .1, .1, .04, CARBON); pair(b, -2.44, .26, .16, .12, .09, .09, '#c9ccd1'); pair(b, 1.85, .57, .3, .5, .02, .16, CARBON); } }),
  exotic({ len: 4.5, w: 1.96, ax: [-1.28, 1.36], rim: '#2f3238', // Merlin LM
    body: [[-2.25, .84, .36, .82, .84], [-1.9, .92, .2, .88, .86], [-1.28, .96, .14, .93, .86], [-.5, .88, .13, .78, .78], [.5, .87, .13, .72, .72], [1.36, .94, .14, .78, .61], [1.95, .84, .16, .59, .51], [2.25, .56, .22, .4, .42]],
    glass: [[-1.7, .42, .82, .9], [-.9, .62, .76, 1.07], [-.2, .72, .73, 1.16], [.35, .72, .7, 1.12], [.85, .72, .65, .9], [1.3, .64, .56, .64]], roof: [[-1.3, .52, .8, 1], [-.8, .64, .76, 1.09], [-.2, .72, .73, 1.16], [.25, .72, .71, 1.13]],
    more: b => { wing(b, -2.12, 1.12, 1.7, .34, .84); b.box(-.75, 1.1, 0, .9, .13, .3, '#fff').box(-.29, 1.115, 0, .03, .11, .24, CARBON); pair(b, -.6, .38, .87, .55, .24, .06, CARBON); b.box(-2.25, .4, 0, .04, .2, 1.4, CARBON).box(-2.27, .46, 0, .04, .11, .5, '#f2c83a').box(2.14, .23, 0, .14, .1, .85, CARBON); pair(b, -2.25, .58, .12, .12, .09, .09, '#d9b45a'); pair(b, 1.7, .62, .33, .4, .02, .2, CARBON); } }),
  exotic({ len: 4.7, w: 2.04, ax: [-1.38, 1.46], r: .36, rim: '#d9b45a', // Nordvik One
    body: [[-2.35, .88, .42, .8, .76], [-1.95, .97, .22, .92, .82], [-1.38, 1, .14, .99, .82], [-.55, .86, .13, .72, .77], [.5, .84, .13, .64, .7], [1.46, .99, .14, .83, .56], [2.05, .9, .16, .56, .42], [2.35, .66, .2, .34, .34]],
    glass: [[-2.2, .1, .76, .86], [-1.2, .46, .76, 1.0], [-.35, .62, .74, 1.1], [.25, .66, .69, 1.09], [.85, .64, .62, .9], [1.5, .5, .5, .58]],
    more: b => { wing(b, -2.2, 1.14, 1.9, .42, .8, CARBON); b.box(-1.5, .9, 0, 1.3, .2, .03, CARBON); pair(b, -.45, .2, .9, 1.3, .3, .04, CARBON); pair(b, -.3, .13, .97, 1.9, .05, .12, '#d9b45a'); b.box(-2.34, .42, 0, .05, .22, 1.5, CARBON).box(-2.37, .48, 0, .04, .11, .5, '#f2c83a').box(2.2, .16, 0, .34, .04, 1.5, '#d9b45a').box(-2.35, .74, 0, .05, .03, 1.5, '#ff2018'); b.box(-2.36, .62, 0, .1, .08, .22, '#c9ccd1'); } }));
// glossy paint: a painted sky for it to reflect, strongest at glancing angles
const skyTex = canvasTex(256, 128, (g, w, h) => { const l = g.createLinearGradient(0, 0, 0, h); [[0, '#5d8fce'], [.4, '#cfe2f2'], [.49, '#ffffff'], [.5, '#5f6258'], [1, '#2a2b2c']].forEach(([a, c]) => l.addColorStop(a, c)); g.fillStyle = l; g.fillRect(0, 0, w, h); g.fillStyle = '#4b4f55'; for (let i = 0; i < 26; i++) { const t = 4 + (i * 7) % 11; g.fillRect(i * 10, h / 2 - t, 8, t); } }); skyTex.mapping = T.EquirectangularReflectionMapping;
const gloss = o => { const m = new T.MeshPhongMaterial({ vertexColors: true, specular: 0x777777, shininess: 110, envMap: skyTex, combine: T.MixOperation, reflectivity: .6, ...o }); m.onBeforeCompile = s => { // only the white parts take the paint colour; wheels, glass and plates keep their own
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying float vPaint;').replace('#include <color_vertex>', '#include <color_vertex>\nvPaint = step(.999, min(color.r, min(color.g, color.b))); vColor.rgb = mix(color.rgb, vColor.rgb, vPaint);');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vPaint;').replace('#include <color_fragment>', 'diffuseColor.rgb = mix(vColor.rgb, diffuse * vColor.rgb, vPaint);');
    s.fragmentShader = s.fragmentShader.replace('#include <envmap_fragment>', 'specularStrength *= .12 + .88 * pow(1. - abs(dot(normalize(vViewPosition), normal)), 2.5);\n#include <envmap_fragment>'); }; return m; }, glossM = gloss();
const paintOf = (k, o) => k > 2 ? gloss(o) : lam(o), SHINE = [['#c3121c', '#f2c01a', '#c3121c', '#e9e6df'], ['#f39a12', '#5b1f86', '#b9d40f', '#17181c'], ['#aab3bb', '#0f3a2a', '#1b2d5c'], ['#ff6a13', '#d9dcdf', '#1a3fa0'], ['#e9ecef', '#1aa6b8', '#7a0f1e']], shade = (k, i) => SHINE[k - 3][i % SHINE[k - 3].length];
parked.forEach((p, i) => { p.k = i % 9 || (RAMPS.show && i >= parked.length - 7) ? 0 : 1; p.b.owner = p; p.len = KIND[p.k].len; if (p.k) p.c = pick(['#f0eee8', '#f0eee8', '#27497c']); });
{ // one of each near where you start, then more dotted about, mostly in the smarter parts of town
  const swap = (p, k, i) => { const K = KIND[k], b = p.b; p.k = k; p.c = shade(k, i); p.len = K.len; b.w = K.len / 2; b.d = K.w / 2; b.y1 = K.h; }, SX = X(766), SZ = Z(427) + 8, free = parked.slice(0, RAMPS.show ? -7 : undefined).filter(p => !p.k), D = p => Math.hypot(p.x - SX, p.z - SZ);
  free.sort((a, b) => D(a) - D(b)); [6, 3, 7, 4, 5].forEach((k, i) => free[i * 2] && swap(free[i * 2], k, 0)); const rest = free.slice(14).filter(p => ['centre', 'old', 'east', 'oak'].includes(zoneAt(p.x, p.z))), n = 45;
  for (let i = 0; i < n; i++) { const p = rest[Math.floor((i + .5) * rest.length / n)]; if (p) swap(p, [3, 4, 5, 3, 6, 4, 5, 7, 3][i % 9], i); }
}
KIND.forEach((K, k) => k !== 2 && chunk(K.g, k > 2 ? glossM : lam(), parked.filter(p => p.k === k), { far: 380 }));
const cars = [], nodeOf = (e, d) => d ? e.a : e.b, armIn = (e, d) => nodeOf(e, d).arms.find(a => a.e === e && a.dir === 1 - d);
const lineAt = (e, d) => e.len - e.trim[1 - d] - (e.hold ? e.hold[1 - d] : 0); // where a car waits at the end of a street
for (const e of G.edges) e.hold = [0, 0];
for (let pass = 0; pass < 2; pass++) for (const n of G.nodes) { // set the line back wherever turning traffic needs the room
  const sweeps = []; for (const a of n.ways) for (const b of n.ways) { if (a === b) continue; const d = 1 - a.dir, p = G.lane(a.e, d, lineAt(a.e, d) - 2, OFF[a.e.c]), q = G.lane(b.e, b.dir, b.e.trim[b.dir] + 2, OFF[b.e.c]), D = Math.hypot(q[0] - p[0], q[1] - p[1]), k = Math.max(2.5, D * .4); for (let i = 0; i <= 12; i++) { const u = i / 12, w = 1 - u, f = j => w * w * w * p[j] + 3 * w * w * u * (p[j] + p[j + 2] * k) + 3 * w * u * u * (q[j] - q[j + 2] * k) + u * u * u * q[j]; sweeps.push([a, f(0), f(1)]); } }
  for (const a of n.ways) { const e = a.e, d = 1 - a.dir, most = Math.min(16, e.len * .3); for (; e.hold[a.dir] < most; e.hold[a.dir] += 1) { const q = G.lane(e, d, lineAt(e, d) - 2.4, OFF[e.c]), b = { x: q[0], z: q[1], w: 2.4, d: .95, c: q[2], s: -q[3] }; if (!sweeps.some(s => s[0] !== a && pushOut(b, s[1], s[2], 1.15))) break; } }
}
const CALM = { o: 0, want: 0, yaw: 0, pass: null, held: null, heldT: 0, blockT: 0, waitT: 0, back: 0, slow: false, noWay: false };
const choose = c => { const n = nodeOf(c.e, c.d), f = G.lane(c.e, c.d, c.e.len, 0); let o = n.ways.filter(a => a.e !== c.e || a.dir !== 1 - c.d); if (!o.length) o = n.ways; const w = o.map(a => { const q = G.lane(a.e, a.dir, Math.min(6, a.e.len / 2), 0); return (1.2 + f[2] * q[2] + f[3] * q[3]) * (c.k === 2 ? [0, 9, 1.5, .02] : [0, 2.4, 1.5, .8])[a.e.c] * (a.e['shut' + a.dir] && a.e['shut' + a.dir] > T0 ? .02 : 1); }); let r = Math.random() * w.reduce((a, b) => a + b, 0), i = 0; while (i < o.length - 1 && (r -= w[i]) > 0) i++; c.nx = o[i]; const q = G.lane(c.nx.e, c.nx.dir, Math.min(6, c.nx.e.len / 2), 0), dot = f[2] * q[2] + f[3] * q[3]; c.bend = dot > .86 ? 0 : f[2] * q[3] - f[3] * q[2] > 0 ? 2 : 1; }; // 0 straight on, 1 left, 2 right
const drop = (c, lo) => { for (let k = 0; k < 40; k++) { const e = streets[Math.random() * streets.length | 0], m = e.p[e.p.length >> 1], r = farOff(m[0], m[1]); if (r > 360 || r < lo || (c.k === 2 && e.c !== 1) || Math.random() > [0, 1, .7, .4][e.c]) continue; const d = Math.random() * 2 | 0, a = e.trim[d] + c.len / 2, b = lineAt(e, d) - c.len / 2; if (b - a < 2) continue; const s = lerp(a, b, Math.random()); if (cars.some(o => o !== c && o.e === e && o.d === d && Math.abs(o.s - s) < (o.len + c.len) / 2 + 3)) continue; Object.assign(c, { e, d, s, v: 4, turn: null, idle: 0, ...CALM }); choose(c); return true; } return false; };
for (let i = 0; i < 96; i++) { const k = i < 7 ? 2 : i < 18 ? 1 : i % 7 === 4 ? [3, 4, 5, 6, 3, 7, 4, 5, 6, 7, 3, 4][(i - 18) / 7 | 0] : 0, c = { k, len: KIND[k].len, max: rr(.85, 1.1), col: k > 2 ? shade(k, i) : k === 2 ? '#ffffff' : k ? pick(['#f0eee8', '#f0eee8', '#8f1f28', '#27497c']) : pick(CARC), x: 0, z: 0, ry: 0 }; if (drop(c, 0)) { c.i = cars.filter(o => o.k === k).length; cars.push(c); } }
const carI = KIND.map((K, k) => { const o = inst(K.g, k > 2 ? glossM : lam(), cars.filter(c => c.k === k).map(c => ({ m: new T.Matrix4(), c: c.col }))); o.frustumCulled = false; return o; });
const clM = new T.MeshBasicMaterial({ vertexColors: true }), carL = inst((() => { const b = new Batch(); for (const z of [-.6, .6]) b.box(.02, .58, z, .06, .16, .32, '#fff'); return b.build(); })(), clM, cars.map(() => ({ m: new T.Matrix4() })), false, false), carT = inst((() => { const b = new Batch(); for (const z of [-.62, .62]) b.box(-.02, .7, z, .06, .18, .3, '#ff2018'); return b.build(); })(), clM, cars.map(() => ({ m: new T.Matrix4() })), false, false); carL.frustumCulled = carT.frustumCulled = false;
const beamM = addM({ color: 0xfff0c8 }), beam = inst(new T.PlaneGeometry(11, 5).rotateX(-PI / 2).translate(5, .07, 0), beamM, cars.map(() => ({ m: new T.Matrix4() })), false, false); beam.frustumCulled = false;
const agree = (c, o) => !o.turn || o.turn.from === c.e || (c.bend < 2 && o.turn.bend < 2 && o.turn.face[0] * Math.cos(c.ry) - o.turn.face[1] * Math.sin(c.ry) < -.8); // may these two use a junction together?
// ---------- how drivers deal with things in the way ----------
const blocks = [], unseen = (x, z) => { const p = cam.position, dx = x - p.x, dz = z - p.z, d = Math.hypot(dx, dz), e = cam.matrixWorld.elements; if (d > 230 || (d > 25 && -(dx * e[8] + dz * e[10]) < -.15 * d)) return true; if (d < 35) return false; for (let k = 3; k < d - 4; k += 3) { const a = p.x + dx * k / d, b = p.z + dz * k / d, y = lerp(p.y, 1.5, k / d); if (near(a, b).some(q => q.w > 2 && q.d > 2 && q.y0 < 1 && q.y1 > y && pushOut(q, a, b, .05))) return true; } return false; }; // out of shot, or hidden behind a building
const findBlocks = () => { // everything standing in a road that isn't part of the traffic
  blocks.length = 0; const put = (b, more) => blocks.push(Object.assign(b, more));
  for (const V of me.car ? [...left, ...loose, me.car] : [...left, ...loose]) { if (V.y > 1.5 || V.y < -.5 || Math.hypot(V.v.x, V.v.z) > 2.5) continue; const b = boxOf(V); if (V.U.y < .8) b.d = Math.max(b.d, SPEC[V.k].h * .6); put(b); }
  for (const b of ed.inRoad) put({ x: b.x, z: b.z, w: b.w, d: b.d, c: b.c, s: b.s });
  for (const f of flying) if (f.tall && f.rest) { const x = -f.axis.z, z = f.axis.x; put({ x: f.o.position.x + x * 2.8, z: f.o.position.z + z * 2.8, w: 2.8, d: .25, c: x, s: -z }); }
  if (me.on && !me.car && !me.fly && me.y < 1.5 && at(me.x, me.z) & DRIVE) put({ x: me.x, z: me.z, w: .3, d: .3, c: 1, s: 0 }, { person: true });
};
const bez = (p, q, k, u) => { const w = 1 - u, f = i => { const a = p[i], b = a + p[i + 2] * k, e = q[i], d = e - q[i + 2] * k; return [w * w * w * a + 3 * w * w * u * b + 3 * w * u * u * d + u * u * u * e, w * w * (b - a) + 2 * w * u * (d - b) + u * u * (e - d)]; }, [x, dx] = f(0), [z, dz] = f(1), L = Math.hypot(dx, dz) || 1; return [x, z, dx / L, dz / L]; };
const pathAt = (c, s) => { if (c.turn) { const { p, q, k, L } = c.turn, u = 1 - (s1t(c) - s) / L; if (u < 1) return bez(p, q, k, Math.max(0, u)); } return G.lane(c.e, c.d, s, OFF[c.e.c]); };
const halfW = c => SPEC[c.k].w / 2 + .2, struts = (x, z, r) => near(x, z).some(b => b.y1 > .45 && b.y0 < 1.3 && pushOut(b, x, z, r));
const hits = (c, nb, u, o) => { // would the car touch anything u metres on, if it kept o metres to the right of its lane?
  const q = pathAt(c, c.s + u), x = q[0] - q[3] * o, z = q[1] + q[2] * o, h = halfW(c); for (const b of nb) if ((b !== c.touch || Math.abs(u) > c.len / 2 + .2) && pushOut(b, x, z, h)) return true;
  if (!o) return false; const turning = c.turn && c.s + u < s1t(c); if (turning ? !(at(x, z) & DRIVE) : Math.abs(OFF[c.e.c] - o) > c.e.hw - h + .3) return true; return struts(x, z, h - .05);
};
const clearRun = (c, nb, a, b, o) => { for (let u = a; u <= b; u += 1.2) if (hits(c, nb, u, o)) return false; return !hits(c, nb, b, o); };
const turnPlan = (c, N) => { const p = G.lane(c.e, c.d, lineAt(c.e, c.d) - c.len / 2, OFF[c.e.c]), q = G.lane(N.e, N.dir, N.e.trim[N.dir] + c.len / 2, OFF[N.e.c]), D = Math.hypot(q[0] - p[0], q[1] - p[1]); return { p, q, k: Math.max(2.5, D * .4) }; };
const turnClear = (c, nb, N) => { const { p, q, k } = turnPlan(c, N), h = halfW(c); for (let i = 0; i <= 10; i++) { const t = bez(p, q, k, i / 10); for (const b of nb) if (pushOut(b, t[0], t[1], h)) return false; } return true; };
const bendOf = (c, N) => { const f = G.lane(c.e, c.d, c.e.len, 0), q = G.lane(N.e, N.dir, Math.min(6, N.e.len / 2), 0), dot = f[2] * q[2] + f[3] * q[3]; return dot > .86 ? 0 : f[2] * q[3] - f[3] * q[2] > 0 ? 2 : 1; };
const turnBack = (c, nb, other) => { // swing round into the opposite lane and go back the way it came
  const e = c.e, h = halfW(c) - .1, p = [c.x, c.z, Math.cos(c.ry), -Math.sin(c.ry)], hi = e.len - e.trim[c.d] - c.len / 2 - 1; for (const back of [4, 7, 1]) for (const k of [5.5, 8, 4]) {
    const s2 = e.len - c.s + back; if (s2 > hi || s2 < e.trim[1 - c.d] + c.len / 2) continue; if (other.some(o => o !== c && o.s > s2 - 20 && o.s < s2 + (o.len + c.len) / 2 + 2)) continue;
    const q = G.lane(e, 1 - c.d, s2, OFF[e.c]); let ok = true, L = 0, was = p; for (let i = 1; i <= 14 && ok; i++) { const t = bez(p, q, k, i / 14); L += Math.hypot(t[0] - was[0], t[1] - was[1]); was = t; for (const r of [-c.len / 2 + h, 0, c.len / 2 - h]) { const x = t[0] + t[2] * r, z = t[1] + t[3] * r; if (nb.some(b => pushOut(b, x, z, h)) || struts(x, z, h * .8) || !dry(x, z) || cars.some(o => o !== c && Math.abs(o.x - x) + Math.abs(o.z - z) < 12 && pushOut(boxOf(o), x, z, h - .2))) { ok = false; break; } } }
    if (!ok) continue; e['shut' + c.d] = T0 + 50; c.d = 1 - c.d; c.turn = { n: { id: -1 }, from: e, face: [p[2], p[3]], bend: 1, p, q, k, L, end: s2, back: true }; c.s = s2 - L; c.o = c.want = 0; c.pass = null; c.blockT = c.waitT = 0; choose(c); return true;
  } return false;
};
const giveWay = (c, dt) => { // part way through a junction: wait for anyone already in the path
  const h = halfW(c) - .25, n = c.len / 2 - .6, l = cars.filter(o => o !== c && (o.turn || (o.e !== c.e && o.v > .3)) && o.yieldTo !== c && o !== c.lead && Math.abs(o.x - c.x) + Math.abs(o.z - c.z) < 22); c.yieldTo = null; if (!l.length) { c.yieldT = 0; return 99; }
  for (let u = 0; u <= 6.5; u += 1.1) { const q = pathAt(c, c.s + n + u); for (const o of l) if (pushOut(boxOf(o), q[0], q[1], h)) { const a = Math.cos(c.ry) * (o.x - c.x) - Math.sin(c.ry) * (o.z - c.z); if (a < 0) continue; c.yieldT = (c.yieldT || 0) + (c.v < .3 ? dt : 0); if (c.yieldT > 4) continue; c.yieldTo = o; return u - .9; } } c.yieldT = Math.max(0, (c.yieldT || 0) - dt); return 99;
};
// works out how to get past; returns how far the car may go for now
const negotiate = (c, nb, lanes, dt, end) => {
  const off = OFF[c.e.c], h = halfW(c), nose = c.len / 2 - .5, top = Math.min(26, c.turn ? 26 : end - c.s + c.len / 2), same = lanes[c.e.id * 2 + c.d] || [], other = lanes[c.e.id * 2 + 1 - c.d] || [];
  c.touch = null; for (const q of nb) if (!q.person && [-nose, 0, nose].some(u => pushOut(q, c.x + Math.cos(c.ry) * u, c.z - Math.sin(c.ry) * u, h - .22))) c.touch = q; // already up against it: ease off it rather than sit there
  let a = null, b = 0; for (let u = -c.len / 2 - .6; u <= top; u += 1.2) if (hits(c, nb, u, 0)) { if (a === null) a = u; else if (u - b > c.len + 6) break; b = u; }
  const queued = c.lead && c.lead.blockT > 2.5 && c.leadGap < 5; c.slow = false;
  if (a === null) { c.want = 0; if (Math.abs(c.o) < .15) c.pass = null; c.waitT = 0; if (!queued && !c.noWay) { c.blockT = 0; return 99; } }
  let room = 99;
  if (a !== null) {
    const from = Math.max(a - 1.2, -c.len / 2 - .6), to = b + 1.2, ok = o => clearRun(c, nb, from, to, o), lim = c.e.hw - h + .3; let o = null; const held = nb.some(q => q.person) && c.waitT < 2.5;
    if (c.want && ok(c.want)) o = c.want; else for (let m = .3; m < lim + off && o === null; m += .3) { if (ok(m)) o = m; else if (m < 3 && ok(-m)) o = -m; }
    if (o !== null) {
      const A = c.s + a - c.len / 2, B = c.s + b + c.len / 2 + 1.5, cross = !c.turn && off - o - h < .15; let go = !held;
      if (cross) {
        c.pass ||= { e: c.e, d: c.d, on: false, since: T0 }; c.pass.a = A; c.pass.b = B;
        if (c.pass.on && c.waitT > 5) { const rival = other.find(q => Math.abs(c.e.len - q.s - c.s) < 30 && q.v < .4 && (q.pass?.on || q.held || q.waitT > 3)); if (rival && !(rival.yieldTill > T0) && (rival.waitT || 0) + (rival.heldT || 0) >= c.waitT - 4 || c.waitT > 16) { c.pass.on = false; c.pass.since = T0; c.yieldTill = T0 + 9; c.back = 4; c.waitT = 0; } }
        if (!c.pass.on && !(c.yieldTill > T0)) { const time = (B - c.s) / 4 + 1; for (const q of other) { const s = c.e.len - q.s; if (s < c.s - 3) continue; const free = s - q.len / 2 - B; if (free < .3 || (q.held !== c && free < q.v * time) || (q.heldT > 8 && q.heldT > c.waitT)) go = false; } if (same.some(q => q !== c && q.s > c.s && q.s - q.len / 2 < B + c.len / 2 && q.s > c.s + b && q.v < 1.5)) go = false; if (go) c.pass.on = true; }
        else go = c.pass.on;
      } else c.pass = null;
      if (go) { c.want = o; c.slow = true; } else if (!c.pass?.on) c.want = Math.abs(c.o) < .15 || a - nose > 4 ? 0 : c.want;
      for (let u = Math.max(-nose, a - 1); u <= top; u += .6) if (hits(c, nb, u, c.o)) { room = u - nose; break; }
      c.waitT = c.v < .4 ? c.waitT + dt : c.waitT; c.blockT = 0;
      if (go) { const need = Math.abs(c.want - c.o) / .62; if (T0 > (c.noBack || 0) && room < Math.min(need - .2, 5) && Math.abs(c.want - c.o) > .1) c.back = Math.max(c.back || 0, clamp((need - room) / 1.4, .25, 4)); return Math.max(.12, room + .6); }
      if (held && c.waitT > 1.6 && T0 - (c.honked ?? -9) > 5) { c.honked = T0; honk(Math.hypot(me.x - c.x, me.z - c.z)); }
      return room - (cross ? 7 : 4.5);
    }
    c.pass = null; room = a - nose; // no way round at all
  }
  if (c.v < .4) c.blockT = (c.blockT || 0) + dt;
  if (c.blockT > 2.5 && !c.turn) { const behind = same.some(q => q !== c && q.s < c.s && c.s - q.s < (q.len + c.len) / 2 + 3); if ((!behind || c.blockT > 7) && T0 > (c.tryAt || 0)) { c.tryAt = T0 + .7; if (turnBack(c, nb, other)) return 99; if (!behind && a !== null && room < 8) c.back = .8; } }
  if ((c.blockT > 14 || c.idle > 22) && unseen(c.x, c.z) && farOff(c.x, c.z) > 45) { relocate(c); c.o = c.want = c.blockT = 0; c.pass = null; return 99; }
  return room - 6;
};
function moveCars(dt, t) {
  findBlocks(); const zeb = {}; for (const p of peds) if (p.zebra && (p.wait || p.cross) && p.e && !p.trail) zeb[p.e.id] = true;
  const exitFree = (c, N, s1) => (lanes[N.e.id * 2 + N.dir] || []).every(o => o === c || o.s - o.len / 2 > s1 + c.len / 2 + 1), patient = {}; for (const c of cars) if (!c.turn && c.idle > 8 && !c.full && c.s > lineAt(c.e, c.d) - c.len / 2 - 1) { const n = nodeOf(c.e, c.d); if (!(patient[n.id]?.idle > c.idle)) patient[n.id] = c; } // whoever has waited longest goes next
  const odd = cars.filter(c => c.turn?.back || c.pass?.on), holds = {}; for (const c of cars) if (c.pass && !c.turn && c.pass.e === c.e) (holds[c.e.id] ||= []).push(c);
  const lanes = {}, key = (e, d) => e.id * 2 + d, busy = {}; for (const c of cars) { (lanes[key(c.e, c.d)] ||= []).push(c); if (c.turn) (busy[c.turn.n.id] ||= []).push(c); }
  const crossing = peds.filter(p => p.cross || at(p.x, p.z) & DRIVE);
  for (const c of cars) {
    let gap = 99, rear = 99; c.lead = null; for (const o of lanes[key(c.e, c.d)]) if (o !== c) { const g = Math.abs(o.s - c.s) - (o.len + c.len) / 2; if (o.s > c.s || (o.s === c.s && o.i > c.i)) { if (g - 1.5 < gap) { gap = g - 1.5; c.lead = o; } } else rear = Math.min(rear, g); } c.leadGap = gap;
    const end = lineAt(c.e, c.d) - c.len / 2, n = nodeOf(c.e, c.d), nb = blocks.filter(b => Math.abs(b.x - c.x) + Math.abs(b.z - c.z) < 50); c.noWay = false;
    if (nb.length && !c.turn && c.s > end - 14 && !turnClear(c, nb, c.nx)) { const o = n.ways.filter(a => (a.e !== c.e || a.dir !== 1 - c.d) && (c.k !== 2 || a.e.c < 3) && turnClear(c, nb, a)); if (o.length) { c.nx = o[Math.random() * o.length | 0]; c.bend = bendOf(c, c.nx); } else c.noWay = true; }
    if (!c.turn && c.idle > 6 && c.s > end - 1 && c.full && T0 > (c.tryAt || 0)) { c.tryAt = T0 + 3; const o = n.ways.filter(a => (a.e !== c.e || a.dir !== 1 - c.d) && a.e !== c.nx.e && (c.k !== 2 || a.e.c < 3)); if (o.length) { c.nx = o[Math.random() * o.length | 0]; c.bend = bendOf(c, c.nx); } } // that way is jammed, so try another
    const N = c.nx, s1 = N.e.trim[N.dir] + c.len / 2; let go = false;
    if (!c.turn && c.s > end - 30) {
      go = (busy[n.id] || []).every(o => agree(c, o)) && (lanes[key(N.e, N.dir)] || []).every(o => o === c || o.s - o.len / 2 > s1 + c.len / 2 + 1);
      c.full = !exitFree(c, N, s1); if (go && !n.signal && patient[n.id] && patient[n.id] !== c && patient[n.id].idle > c.idle + 1) go = false; if (go && n.signal) { const [a, g] = phase(n, t); go = a.e === c.e && a.dir === 1 - c.d && g === 2; } if (c.noWay) go = false; if (!go) gap = Math.min(gap, end - c.s);
    }
    const fx = Math.cos(c.ry), fz = -Math.sin(c.ry), see = (x, z, wide = 1.8) => { const u = (x - c.x) * fx + (z - c.z) * fz, w = Math.abs((x - c.x) * fz - (z - c.z) * fx); if (u > 0 && u < 18 && w < wide) gap = Math.min(gap, u - c.len / 2 - 1.6); };
        for (const V of me.car ? [me.car, ...left, ...loose] : [...left, ...loose]) if (Math.abs(V.x - c.x) + Math.abs(V.z - c.z) < 40 && Math.hypot(V.v.x, V.v.z) > 2.5) for (const u of [-.45, 0, .45]) see(V.x + Math.cos(V.ry) * V.len * u, V.z - Math.sin(V.ry) * V.len * u);
    for (const p of crossing) if (Math.abs(p.x - c.x) + Math.abs(p.z - c.z) < 24) see(p.x, p.z, p.cross ? 1.8 : SPEC[c.k].w / 2 + .3);
    if (zeb[c.e.id] && !c.turn) { const z = (c.d ? c.e.len - c.e.zeb : c.e.zeb) - c.s - c.len / 2 - 2.4; if (z > -.5 && z > c.v * c.v / 16 - .6) gap = Math.min(gap, Math.max(0, z)); } // give way at the zebra
    c.held = null; if (!c.turn && !c.pass?.on) for (const o of holds[c.e.id] || []) { if (o === c || o.pass?.d === c.d || !o.pass) continue; const z = c.e.len - o.pass.b - c.s - c.len / 2 - .5; if (z > -1.5 && (o.pass.on || (T0 - o.pass.since > 5 && z > c.v * c.v / 12))) { gap = Math.min(gap, z); c.held = o; } } // someone is coming round something on our side
    if (c.turn && !c.turn.back) gap = Math.min(gap, giveWay(c, dt)); else c.yieldTo = null;
    for (const o of odd) if (o !== c && o.e === c.e && o.d !== (o.turn ? 1 - c.d : c.d) || (o !== c && o.turn && o.e === c.e)) see(o.x, o.z, 2); // someone turning round or on our side
    c.heldT = c.held && c.v < .4 ? (c.heldT || 0) + dt : c.held ? c.heldT || 0 : 0;
    const e0 = c.e, d0 = c.d; if (nb.length || c.o || c.want || c.noWay || (c.lead && c.lead.blockT > 2.5)) gap = Math.min(gap, negotiate(c, nb, lanes, dt, end)); else { c.blockT = c.waitT = 0; c.slow = false; c.pass = null; }
    const moved = c.e !== e0 || c.d !== d0, back = c.back > 0 && !moved; if (back) { c.back -= dt; const low = c.turn ? s1t(c) - c.turn.L : c.e.trim[c.d] + c.len / 2; for (const o of lanes[key(c.e, c.d)]) if (o !== c && o.s < c.s && c.s - o.s - (o.len + c.len) / 2 < 2) o.back = Math.max(o.back || 0, .3); c.v = 0; if (rear > .9 && c.s > low && !hits(c, nb, -c.len / 2 - .2, c.o)) c.v = -1.4; else if ((c.backT = (c.backT || 0) + dt) > 1.2) { c.noBack = T0 + 8; c.back = c.backT = 0; } // no room behind: squeeze round on a tighter line instead
      }
    const want = back ? c.v : Math.min(c.slow ? 5 : 99, c.turn && c.turn.back ? 3.2 : 99, c.turn && c.turn.bend ? 5.2 : TOP[c.e.c] * c.max, !c.turn && c.bend ? Math.sqrt(27 + 7 * Math.max(0, end - c.s)) : 99, Math.sqrt(8 * Math.max(0, gap)));
    c.v += clamp(want - c.v, -11 * dt, 3 * dt); if (gap <= 0 && !back) c.v = 0; c.s += c.v * dt; { const st = Math.abs(c.v) * dt * (T0 < (c.noBack || 0) ? 1.3 : .62), o0 = c.o || 0; c.o = o0 + clamp((c.want || 0) - o0, -st, st); const sl = Math.abs(c.v) > .05 ? Math.atan((c.o - o0) / (c.v * dt)) : c.yaw || 0; c.yaw = lerp(c.yaw || 0, sl, 1 - Math.exp(-dt * 6)); } c.idle = c.v < .1 ? c.idle + dt : 0;
    if (c.turn) { if (c.s >= s1t(c)) c.turn = null; }
    else if (c.s >= end && !moved) {
      if (go) {
        const p = G.lane(c.e, c.d, c.s, OFF[c.e.c]), q = G.lane(N.e, N.dir, s1, OFF[N.e.c]), D = Math.hypot(q[0] - p[0], q[1] - p[1]), k = Math.max(2.5, D * .4), L = Math.max(5, D * (c.bend ? 1.12 : 1));
        c.turn = { n, from: c.e, face: [p[2], p[3]], bend: c.bend, p, q, k, L }; (busy[n.id] ||= []).push(c); c.e = N.e; c.d = N.dir; c.s = s1 - L; choose(c); (lanes[key(c.e, c.d)] ||= []).push(c);
      } else { c.s = end; c.v = 0; }
    }
    { const q = pathAt(c, c.s), o = c.o || 0; c.x = q[0] - q[3] * o; c.z = q[1] + q[2] * o; c.ry = ryOf(q[2], q[3]) - (c.yaw || 0); }
    if (farOff(c.x, c.z) > 420 || (c.idle > 45 && farOff(c.x, c.z) > 60 && unseen(c.x, c.z))) drop(c, 180);
  }
  cars.forEach((c, i) => { const f = Math.cos(c.ry) * c.len / 2, g = -Math.sin(c.ry) * c.len / 2; M0.makeRotationY(c.ry).setPosition(c.x, 0, c.z); carI[c.k].setMatrixAt(c.i, M0); M0.setPosition(c.x + f, 0, c.z + g); beam.setMatrixAt(i, M0); for (const [o, a] of [[carL, 1], [carT, 0]]) { lampAt(tmp, c.k, c.len, a); M0.makeRotationY(c.ry); const u = tmp.x, y = tmp.y, h = tmp.z || 1; M0.scale(tmp.set(1, h, 1)).setPosition(c.x + Math.cos(c.ry) * u, y, c.z - Math.sin(c.ry) * u); o.setMatrixAt(i, M0); } });
  for (const o of [...carI, carL, carT, beam]) o.instanceMatrix.needsUpdate = true;
}
const s1t = c => c.turn?.end ?? c.e.trim[c.d] + c.len / 2;

// ---------- people ----------
const peds = [], SK = ['#f0c8a4', '#d9a277', '#a86f48', '#7a4a2e', '#5a3622', '#ebb98e'], HAIR = ['#2a1c16', '#5b3a22', '#a8743c', '#15120f', '#8c8c8c', '#c9542d'], SH = ['#c8443a', '#2f5f9e', '#e9b53c', '#efe8da', '#3f7d5f', '#7d4a86', '#2d3138', '#3a5f3f', '#4fa3b5'], TR = ['#2c3a55', '#3a5078', '#3a3a3e', '#8a7458', '#1f2328', '#5a6478'];
const trails = paths.map(p => along(p, 1)), footways = G.edges.filter(e => e.len > 10), wOff = e => e.c === 4 ? .9 : e.hw + 1.9;
const pedAt = p => { if (p.trail) { const i = clamp(p.s | 0, 0, p.trail.length - 1), q = p.trail[i], f = clamp(p.s - i, 0, 1); return [q[0] + q[2] * f - q[3] * p.off, q[1] + q[3] * f + q[2] * p.off]; } return G.lane(p.e, p.d, p.s, p.lat * (wOff(p.e) + p.off * .5)); };
const dropPed = (p, lo) => {
  p.rag = null; p.y = 0; p.cross = p.wait = p.zebra = false; p.jam = p.chk = p.waited = 0; for (let k = 0; k < 40; k++) {
    p.trail = null; if (Math.random() < .3) { const t = trails[Math.random() * trails.length | 0], s = Math.random() * t.length | 0, r = farOff(t[s][0], t[s][1]); if (r < 260 && r > lo) { p.trail = t; p.s = s; p.d = Math.random() * 2 | 0; } }
    if (!p.trail) { const e = footways[Math.random() * footways.length | 0], m = e.p[e.p.length >> 1], r = farOff(m[0], m[1]); if (r > 260 || r < lo) continue; p.e = e; p.d = Math.random() * 2 | 0; p.side = Math.random() * 2 | 0; p.lat = p.side ? 1 : -1; p.s = Math.random() * e.len; }
    [p.x, p.z] = pedAt(p); return;
  } if (!p.e) { p.e = footways[0]; p.d = p.side = 0; p.lat = -1; p.s = 1; [p.x, p.z] = pedAt(p); }
};
for (let k = 0; k < 190; k++) { const p = { ry: 0, v: rr(1.05, 1.7), ph: R() * 9, h: rr(.88, 1.06), off: rr(-.9, .9), sk: pick(SK), hr: pick(HAIR), sh: pick(SH), tr: pick(TR), walk: 1 }; dropPed(p, 0); peds.push(p); }
// ---------- gait: speed comes from the stride, and the legs are solved to where the feet must be ----------
// The tuning, in metres and seconds. Speed = stride x cadence, so a planted foot moves back at exactly the ground speed.
const GAIT = {
  walk: 1.8, run: 7,             // top speeds for the player
  walkUp: 2.2, runUp: 5.5, brake: 7, grip: 11, // how quickly speed builds and dies away, and the sideways grip that limits turning
  duty: [.6, .22],                  // share of each stride a foot spends on the ground: walking, running
  sweep: [.85, .95],                // longest distance a planted foot travels under the hip
  cadence: [v => .6 + .35 * v, v => 1.0 + .1 * v], // strides a second at speed v
  change: [2.2, 3.4]               // speeds where a walk turns into a run
};
const legIK = (l1, l2, x, h) => { // thigh and knee angles that put the sole x ahead of and h below the hip
  const d = clamp(Math.hypot(x, h), Math.abs(l1 - l2) + .05, l1 + l2 - 1e-4), a = Math.atan2(x, h);
  return [a + Math.acos(clamp((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1)), PI - Math.acos(clamp((l1 * l1 + l2 * l2 - d * d) / (2 * l1 * l2), -1, 1))];
};
const gait = (g, v, dt, L) => { // g carries phase and blends between frames; returns true on each footfall
  dt = dt > 0 ? Math.min(dt, .1) : 0; v = v > 0 && v < 1e3 ? v : 0; if (!Number.isFinite(g.r) || !Number.isFinite(g.ph) || !Number.isFinite(g.pel)) { g.r = 0; g.ph = 0; g.pel = undefined; } // a frame without a time step must not poison the stride
  g.r = lerp(g.r ?? 0, smooth(GAIT.change[0], GAIT.change[1], v), 1 - Math.exp(-dt * 6)); const r = g.r, amp = smooth(.05, .6, v), duty = lerp(...GAIT.duty, r), most = lerp(...GAIT.sweep, r);
  const F = Math.max(lerp(GAIT.cadence[0](v), GAIT.cadence[1](v), r), v * duty / most), D = v * duty / F, was = g.ph ?? 0; g.ph = (was + F * dt) % 1; let fell = false;
  g.legs ||= [{}, {}]; let pel = L * (.995 - amp * lerp(.035, .08, r)); const s = (g.ph * 2) % 1; pel -= r * amp * .045 * Math.cos(2 * PI * (s - duty / 2)); // runners sink through the stance and rise in flight
  g.legs.forEach((f, i) => {
    const u0 = (was + i * .5) % 1, u = (g.ph + i * .5) % 1; if (u < u0) fell = true; f.down = u < duty;
    if (f.down) { f.x = D / 2 - D * u / duty; f.y = 0; } else { const w = (u - duty) / (1 - duty), e = Math.pow(w, 1 + r * .5); f.x = -D / 2 + D * e * e * (3 - 2 * e); f.y = amp * (lerp(.08, .16, r) * Math.sin(PI * w) + r * .22 * Math.sin(PI * Math.min(1, w * 1.7))); } // heels kick up behind when running
    f.reach = f.x;
    if (f.down) pel = Math.min(pel, Math.sqrt(Math.max(0, L * L - f.reach * f.reach)));
  });
  g.rest = L * .995; g.pel = lerp(g.pel ?? pel, pel, 1 - Math.exp(-dt * 30)); g.D = D; g.F = F; g.amp = amp; return fell && v > .5;
};
const limb = (w, h, d, f) => { const b = new Batch(); b.box(0, -h, 0, w, h, d, '#fff'); if (f) b.box(0, -h, f, w, .09, d + .12, '#333'); return b.build(); };
const body = new Batch(); body.geo(new T.CylinderGeometry(.21, .17, .58, 8).scale(1.1, 1, .7), mat4(0, 1.15, 0), '#fff'); body.box(0, .8, 0, .34, .12, .22, '#555');
const pm = {}, pl = (k, g, col, n = 1) => { pm[k] = inst(g, new T.MeshLambertMaterial({ vertexColors: true }), Array.from({ length: peds.length * n }, (_, i) => ({ m: new T.Matrix4(), c: peds[i / n | 0][col] }))); pm[k].frustumCulled = false; };
const sph = (r, sy, y, z) => new Batch().geo(new T.SphereGeometry(r, 10, 8).scale(1, sy, 1), mat4(0, y, z), '#fff').build();
pl('b', body.build(), 'sh'); pl('h', sph(.135, 1.15, 1.62, 0), 'sk'); pl('r', sph(.145, 1, 1.68, -.03), 'hr'); pl('l', limb(.14, .43, .16), 'tr', 2); pl('k', limb(.13, .41, .15, .05), 'tr', 2); pl('a', limb(.09, .3, .1), 'sh', 2); pl('f', limb(.088, .28, .098), 'sh', 2);
// ---------- how people find their way ----------
const pgrid = new Map(), pkey = (x, z) => Math.floor(x / 4) * 8192 + Math.floor(z / 4);
const stepFree = (p, x, z) => { // could this person stand here?
  if (!dry(x, z)) return false; for (const b of near(x, z)) if (b.y1 > .4 && b.y0 < 1.6 && pushOut(b, x, z, .3)) return false; for (const b of blocks) if (!b.person && Math.abs(b.x - x) < 9 && Math.abs(b.z - z) < 9 && pushOut(b, x, z, .4)) return false;
  if (at(x, z) & DRIVE) for (const c of cars) { const dx = c.x - x, dz = c.z - z; if (Math.abs(dx) > 18 || Math.abs(dz) > 18) continue; if (pushOut(boxOf(c), x, z, .5)) return false; if (!p.cross && c.v > .6) { const u = -(dx * Math.cos(c.ry) - dz * Math.sin(c.ry)), w = Math.abs(dx * Math.sin(c.ry) + dz * Math.cos(c.ry)); if (u > 0 && u < 5 + c.v * 1.6 && w < 1.6) return false; } }
  return true;
};
const roadClear = (p, time) => { // look both ways: is anything going to get here before they are over?
  for (const c of cars) { const dx = p.x - c.x, dz = p.z - c.z; if (c.v < .6 || Math.abs(dx) + Math.abs(dz) > 75) continue; const u = dx * Math.cos(c.ry) - dz * Math.sin(c.ry), w = Math.abs(dx * Math.sin(c.ry) + dz * Math.cos(c.ry)); if (c.e !== p.e && w > 12) continue; if (u > -3 && u - c.len / 2 < c.v * time + 1) return false; }
  for (const V of me.car ? [me.car, ...loose] : loose) { const v = Math.hypot(V.v.x, V.v.z), dx = p.x - V.x, dz = p.z - V.z; if (v > 1.5 && (dx * V.v.x + dz * V.v.z) / v > -3 && Math.hypot(dx, dz) < v * time + 4) return false; } return true;
};
const crossLine = p => { for (let l = -1; l <= 1.001; l += .08) { const q = G.lane(p.e, p.d, p.s, l * wOff(p.e)); if (near(q[0], q[1]).some(b => b.y1 > .4 && b.y0 < 1.6 && pushOut(b, q[0], q[1], .4)) || blocks.some(b => pushOut(b, q[0], q[1], .5))) return false; } return true; };
const aboutTurn = p => { if (p.trail) p.d = 1 - p.d; else { p.s = p.e.len - p.s; p.d = 1 - p.d; p.side = 1 - p.side; p.lat = p.side ? 1 : -1; } };
const steer = (p, ux, uz) => { // bend the way they want to go around people and obstacles
  let ax = 0, az = 0; const i = Math.floor(p.x / 4), j = Math.floor(p.z / 4);
  for (let a = i - 1; a <= i + 1; a++) for (let b = j - 1; b <= j + 1; b++) for (const q of pgrid.get(a * 8192 + b) || []) { if (q === p) continue; const dx = q.x - p.x, dz = q.z - p.z, r = Math.hypot(dx, dz); if (r > 2.4 || r < 1e-4) continue; if (r < .95) { const k = (.95 - r) * 1.7 / r; ax -= dx * k; az -= dz * k; } const u = dx * ux + dz * uz, w = dx * uz - dz * ux; if (u > .1 && Math.abs(w) < .6 && Math.sin(q.ry) * ux + Math.cos(q.ry) * uz < .6) { ax += uz * .5; az -= ux * .5; } } // pass on the left
  if (me.on && !me.car && me.y < 2) { const dx = me.x - p.x, dz = me.z - p.z, r = Math.hypot(dx, dz), u = dx * ux + dz * uz, w = dx * uz - dz * ux; if (r < 2.6 && u > 0 && Math.abs(w) < .9) { const s = w > 0 ? -1 : 1, k = (2.8 - r) * .55; ax += uz * k * s; az -= ux * k * s; } if (r < .8 && r > 1e-4) { ax -= dx / r * .8; az -= dz / r * .8; } }
  let x = ux + ax, z = uz + az, L = Math.hypot(x, z) || 1; x /= L; z /= L; const ok = (x, z) => stepFree(p, p.x + x * .55, p.z + z * .55) && stepFree(p, p.x + x * 1.15, p.z + z * 1.15);
  if (ok(x, z)) return [x, z]; if (!stepFree(p, p.x, p.z)) return [ux, uz]; const s0 = T0 < (p.sideT || 0) ? p.turnS : 1;
  for (const a of [.4, .8, 1.2, 1.6, 2.1]) for (const s of [s0, -s0]) { const c = Math.cos(a), n = Math.sin(a) * s, X = ux * c + uz * n, Z = uz * c - ux * n; if (ok(X, Z)) { p.turnS = s; p.sideT = T0 + 1.6; return [X, Z]; } } return null;
};
const think = (p, dt) => { // returns how they move this frame: direction, distance to the target and whether they walk
  let go = true; const t = pedAt(p), dx = t[0] - p.x, dz = t[1] - p.z, d = Math.hypot(dx, dz), lost = d < 7 && d > 1.3 && !stepFree(p, t[0], t[1]), on = d < 1.5 || lost; // the way on carries past whatever is in the way
  if (p.trail) { if (on) p.s += (p.d ? -1 : 1) * p.v * dt; if (p.s < 0 || p.s > p.trail.length - 1) { p.d = 1 - p.d; p.s = clamp(p.s, 0, p.trail.length - 1); } }
  else if (p.wait) {
    go = d > .3; p.waited = (p.waited || 0) + dt; const need = (wOff(p.e) * 2) / 1.9 + .8; if (p.waited > .7 && roadClear(p, p.zebra ? Math.min(need, 5) : need + 1)) { p.wait = false; p.cross = true; p.waited = 0; } else if (p.waited > (p.zebra ? 40 : 9)) { p.wait = false; p.waited = 0; }
  } else if (p.cross) { if (on) p.lat += (p.side ? -1 : 1) * dt * Math.max(1.9, p.v) / wOff(p.e); if (Math.abs(p.lat) >= 1 && Math.sign(p.lat) !== (p.side ? 1 : -1)) { p.side = 1 - p.side; p.lat = p.side ? 1 : -1; p.cross = false; } }
  else {
    const was = p.s, e = p.e; if (on) p.s += p.v * dt; const zs = e.zeb ? (p.d ? e.len - e.zeb : e.zeb) : -1; if (zs > 0 && was < zs && p.s >= zs && Math.random() < .45) { p.wait = p.zebra = true; p.waited = 0; }
    else if (e.c === 3 && d < 1 && p.s > e.trim[p.d] + 6 && p.s < e.len - e.trim[1 - p.d] - 6 && Math.random() < dt * .02 && crossLine(p)) { p.wait = true; p.zebra = false; p.waited = 0; } // quiet street: nip over where there's a gap
    if (!p.wait && p.s >= e.len - e.walk[1 - p.d][1 - p.side]) { const n = nodeOf(e, p.d), a = armIn(e, p.d), L = n.arms.length, b = n.arms[(a.i + (p.side ? 1 : L - 1)) % L]; p.e = b.e; p.d = b.dir; p.lat = p.side ? 1 : -1; p.s = b.e.walk[b.dir][p.side]; }
  }
  if (me.on && !me.car && me.y < 2) { const a = p.x - me.x, b = p.z - me.z, r = Math.hypot(a, b); if (r < .5 && r > 1e-4) { p.x = me.x + a / r * .5; p.z = me.z + b / r * .5; } }
  let ux = 0, uz = 0; if (d > .001) { ux = dx / d; uz = dz / d; if (p.flee > 0 && (me.car ? [me.car, ...loose] : loose).some(V => Math.hypot(V.x - p.x, V.z - p.z) < 7 && (V.x - p.x) * ux + (V.z - p.z) * uz > 0)) go = false; // don't step back out in front of it
    if (go) { const q = steer(p, ux, uz); if (q) [ux, uz] = q; else go = false; } }
  p.chk = (p.chk || 0) + dt; if (p.chk > 2.5) { const far = Math.hypot(p.x - (p.ox ?? 1e9), p.z - (p.oz ?? 1e9)); p.ox = p.x; p.oz = p.z; p.chk = 0; if (!p.wait && far < .6) { p.jam = (p.jam || 0) + 1; if (p.jam % 2) { if (!p.cross) aboutTurn(p); } else if (p.jam > 3 && unseen(p.x, p.z)) { dropPed(p, 60); p.jam = 0; } } else p.jam = 0; }
  return [ux, uz, d, go];
};
function movePeds(dt) {
  pgrid.clear(); for (const p of peds) { const k = pkey(p.x, p.z), l = pgrid.get(k); l ? l.push(p) : pgrid.set(k, [p]); }
  peds.forEach((p, i) => {
    if (p.rag && pedRag(p, i, dt)) return; const hurt = pedHit(p); if (hurt) { pedFall(p, hurt); if (pedRag(p, i, dt)) return; }
    if (p.y) { p.vy = (p.vy || 0) - 13 * dt; p.y += p.vy * dt; const g = Math.max(0, floorAt(p.x, p.z, p.y + .2)); if (p.y <= g) { p.y = g; p.vy = 0; } } // stepping down off whatever they landed on
    const [ux, uz, d, go] = think(p, dt); if (p.flee > 0) p.flee -= dt; const x0 = p.x, z0 = p.z, want = go ? Math.max(p.v * (p.flee > 0 ? 3.6 : d > 1.2 ? 1.12 : 1), p.cross ? 2 : 0) : 0; p.sp = p.flee > 0 ? Math.max(want, p.sp || 0) : (p.sp || 0) + clamp(want - (p.sp || 0), -5 * dt, 2.2 * dt); const m = Math.min(d, p.sp * dt), still = m < p.v * dt * .4; p.x += ux * m; p.z += uz * m; if (m < p.sp * dt) p.sp = Math.max(m / Math.max(dt, 1e-3), p.sp - 5 * dt); if (!still) { const w = Math.atan2(ux, uz); p.ry += Math.atan2(Math.sin(w - p.ry), Math.cos(w - p.ry)) * Math.min(1, dt * 7); }
    else if (p.wait && p.waited > .1) { const q = G.lane(p.e, p.d, p.s, 0), w = Math.atan2(q[0] - p.x, q[1] - p.z) + Math.sin(p.waited * 2.2) * .7; p.ry += Math.atan2(Math.sin(w - p.ry), Math.cos(w - p.ry)) * Math.min(1, dt * 6); } // looking both ways
    if (m && !(p.flee > 0)) for (const b of near(p.x, p.z)) if (b.y1 > .4 && b.y0 < 1.6) { const q = pushOut(b, p.x, p.z, .24); if (q && Math.hypot(q[0] - p.x, q[1] - p.z) < .6) [p.x, p.z] = q; }
    if (me.car || loose.length) dodge(p, dt); if (farOff(p.x, p.z) > 300) { dropPed(p, 130); p.va = p.sp = 0; } p.va = lerp(p.va || 0, Math.min(8, Math.hypot(p.x - x0, p.z - z0) / Math.max(dt, 1e-3)), 1 - Math.exp(-dt * 10)); p.g ||= {}; gait(p.g, p.va / p.h, dt, .84); const Gp = p.g;
    pedBase(p); pm.b.setMatrixAt(i, M0); pm.h.setMatrixAt(i, M0); pm.r.setMatrixAt(i, M0);
    const th = Gp.legs.map(f => legIK(.43, .41, f.reach, Gp.pel - f.y)); for (const s of [0, 1]) { const g = s ? 1 : -1, [a, b] = th[s]; M2.multiplyMatrices(M0, M1.makeRotationX(-a).setPosition(g * .09, .86, 0)); pm.l.setMatrixAt(i * 2 + s, M2); pm.k.setMatrixAt(i * 2 + s, M2.multiply(M1.makeRotationX(b).setPosition(0, -.43, 0))); pm.a.setMatrixAt(i * 2 + s, M2.multiplyMatrices(M0, M1.makeRotationX((th[s][0] - th[1 - s][0]) * .45).setPosition(g * .27, 1.41, 0))); pm.f.setMatrixAt(i * 2 + s, M2.multiply(M1.makeTranslation(0, -.28, 0))); }
  }); for (const k in pm) pm[k].instanceMatrix.needsUpdate = true;
}

// ---------- trains ----------
const coach = new Batch(); coach.box(0, .5, 0, 18.4, 2.7, 2.7, '#fff').box(0, 3.2, 0, 18.2, .3, 2.2, '#8d949c').box(0, .5, 0, 18.5, .7, 2.74, '#27497c').box(0, 0, 0, 14, .5, 1.8, '#222'); for (const s of [-1.36, 1.36]) { for (let k = -3; k <= 3; k++) coach.box(k * 2.2, 1.6, s, 1.6, .95, .04, '#22303a'); for (const k of [-8.3, 8.3]) coach.box(k, .7, s, 1, 2.1, .05, '#d9a53a'); }
const trains = [[0, 1, 0, 4, 21], [0, -1, 900, 4, 24], [0, 1, 2100, 3, 19], [2, 1, 300, 3, 14], [4, -1, 100, 3, 13]].map(([l, d, s, n, v]) => ({ p: along(rails[l], 1), d, s, n, v })), coachI = inst(coach.build(), lam(), trains.flatMap(t => Array.from({ length: t.n }, () => ({ m: new T.Matrix4(), c: '#e6e2d6' })))); coachI.frustumCulled = false;
const moveTrains = dt => { let i = 0; for (const t of trains) { const L = t.p.length; t.s = (t.s + t.v * dt) % L; for (let k = 0; k < t.n; k++) { const s = ((t.s - k * 19) % L + L) % L, q = t.p[t.d > 0 ? Math.floor(s) : L - 1 - Math.floor(s)], f = s % 1 * t.d; M0.makeRotationY(ryOf(q[2], q[3])).setPosition(q[0] + q[2] * f + q[3] * 2 * t.d, DECK, q[1] + q[3] * f - q[2] * 2 * t.d); coachI.setMatrixAt(i++, M0); } } coachI.instanceMatrix.needsUpdate = true; };

// ---------- time of day ----------
let hour = 15.4, clockWas = -1; const SKY = [[-.3, '#050919', '#131c3a'], [-.1, '#1a2352', '#6d4a78'], [.02, '#3a5590', '#f08a5a'], [.2, '#3f78bd', '#f6c08c'], [.5, '#2c74cc', '#b9d8ec'], [1, '#2470d0', '#c3e0f0']].map(([e, a, b]) => [e, C(a), C(b)]);
function light() {
  const a = (hour - 6) / 12 * PI, d = U.sunDir.value.set(Math.cos(a), Math.sin(a) * .9, .42).normalize(), e = d.y; let k = 0; while (k < SKY.length - 2 && e > SKY[k + 1][0]) k++;
  const f = clamp((e - SKY[k][0]) / (SKY[k + 1][0] - SKY[k][0]), 0, 1); U.top.value.lerpColors(SKY[k][1], SKY[k + 1][1], f); U.hor.value.lerpColors(SKY[k][2], SKY[k + 1][2], f);
  const n = U.night.value = smooth(.16, -.07, e); U.sunCol.value.set('#ff9a55').lerp(C('#fff4e0'), smooth(.03, .5, e));
  scene.fog.color.copy(U.hor.value); const up = e > -.02;
  sun.color.copy(up ? U.sunCol.value : C('#8fa8e8')); sun.intensity = up ? 3.6 * smooth(-.02, .16, e) : .9 * smooth(-.02, -.2, e);
  lightDir.copy(d); if (!up) lightDir.set(-d.x, Math.max(.35, -d.y), -d.z).normalize(); if (up && lightDir.y < .1) { lightDir.y = .1; lightDir.normalize(); }
  hemi.color.copy(U.top.value).lerp(C('#ffffff'), .35 * (1 - n)); hemi.groundColor.copy(U.hor.value).multiplyScalar(.7); hemi.color.lerp(C("#5a6fae"), n * .75); hemi.groundColor.lerp(C("#4a4458"), n * .8); hemi.intensity = lerp(2.5, 2.3, n);
  glossM.reflectivity = lerp(.6, .07, n); for (const V of [...left, ...loose, me.car]) if (V && V.k > 2) V.body.material.reflectivity = glossM.reflectivity;
  signM.emissiveIntensity = n * .8; clockM.emissiveIntensity = n * .9; clM.color.setScalar(lerp(.55, 2, n)); poolM.color.set('#ffa245').multiplyScalar(n * .55); beamM.color.set('#fff0c8').multiplyScalar(n * .4); pools.visible = beam.visible = n > .01;
  const m = Math.floor(hour * 60); if (m !== clockWas) { clockWas = m; drawClock(hour); $('ct').textContent = String(m / 60 % 24 | 0).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0'); if (document.activeElement !== $('time') || me.lock) $('time').value = hour; }
}
const lightDir = new V3(0, 1, 0); let ext = 0;
function aimSun(x, y, z) {
  const want = y > 60 ? 430 : y > 14 ? 230 : 95; if (want !== ext) { ext = want; const c = sun.shadow.camera; c.left = c.bottom = -ext; c.right = c.top = ext; c.near = 10; c.far = 1700; c.updateProjectionMatrix(); sun.shadow.normalBias = ext / 300; }
  const s = ext * 2 / 2048 * 4; x = Math.round(x / s) * s; z = Math.round(z / s) * s; sun.target.position.set(x, 0, z); sun.position.copy(lightDir).multiplyScalar(850).add(sun.target.position); sun.target.updateMatrixWorld();
}


// ---------- player ----------
const me = { x: X(766), y: 0, z: Z(427) + 8.2, vy: 0, yaw: -1.42, pitch: .05, ground: true, fly: false, ride: 0, on: false, lock: false, cy: 1.7, bob: 0, third: false, zoom: 3.6, boom: 0, side: 0, face: 0, pose: { tilt: 0, amp: 0, air: 0, fly: 0, run: 0 }, vx: 0, vz: 0, safe: [X(766), Z(427) + 8.2] };
const keys = {}, stick = { x: 0, y: 0 }; let fade = false, edgeAt = 0;
const PLACES = M.places.map(([n, x, y, gx, gy]) => ({ n, lx: x, ly: y, x: X(x), z: Z(y), go: [X(gx), Z(gy)] }));
const say = s => { $('toast').textContent = s; $('toast').classList.add('on'); clearTimeout(say.t); say.t = setTimeout(() => $('toast').classList.remove('on'), 2800); };
const jumpTo = f => { if (fade) return; fade = true; $('fade').classList.add('on'); setTimeout(() => { getOut(true); ragEnd(); f(); me.vy = me.vx = me.vz = 0; me.face = me.yaw + PI; me.boom = 0; me.cy = me.y + 1.68; $('fade').classList.remove('on'); fade = false; }, 380); };
const use = () => { // what E does here
  if (me.act || me.rag) return null; if (me.car) return { s: Math.abs(me.car.f) < 1.5 ? 'Get out' : 'Bail out', f: () => Math.abs(me.car.f) < 1.5 ? leaveCar() : bail(), now: true }; const r = ride(), take = r && { s: (r.from === 'left' ? 'Drive this ' : 'Steal this ') + SPEC[r.V.k].n, f: () => enterCar(r), now: true }; if (r && r.g < 1.2) return take;
  const tw = (a, y, b) => { const p = new V3(TOWER[0] + a, y, TOWER[1] + b); return TOWER.ob.D ? p.applyMatrix4(TOWER.ob.D) : p; }, top = tw(0, 68, 0), foot = tw(0, 0, 14.5), to = (p, o) => Object.assign(me, { x: p.x, y: p.y, z: p.z }, o); if (!TOWER.ob.del && me.y > top.y - 8 && me.y < top.y + 8 && Math.hypot(me.x - top.x, me.z - top.z) < 15) return { s: 'Take the lift down', f: () => to(tw(0, 0, 16.5), { yaw: PI, pitch: 0 }) };
  if (!TOWER.ob.del && Math.abs(me.y - foot.y) < 3 && Math.hypot(me.x - foot.x, me.z - foot.z) < 5) return { s: 'Take the lift up', f: () => { to(tw(8.6, 68, -7.4), { yaw: -1, pitch: -.14, fly: false }); flyUI(); } };
  const ms = new V3(METRO[0], 0, METRO[1] + 3); if (METRO.ob.D) ms.applyMatrix4(METRO.ob.D); if (!METRO.ob.del && Math.abs(me.y - ms.y) < 3 && Math.hypot(me.x - ms.x, me.z - ms.z) < 7) return { s: 'Catch the metro', f: () => map(true), now: true };
  return take;
};
const doUse = () => { const u = me.on && use(); if (u) u.now ? u.f() : jumpTo(u.f); };
function hit(nx, nz) { // keep the player out of walls, cars and the river
  for (let pass = 0; pass < 2; pass++) for (const b of near(nx, nz)) { if (me.y >= b.y1 - .45 || me.y + 1.75 <= b.y0) continue; const p = pushOut(b, nx, nz, .38); if (p) [nx, nz] = p; }
  for (const V of loose) if (Math.abs(V.y - me.y) < 1.5) { const p = pushOut(boxOf(V), nx, nz, .36); if (p) [nx, nz] = p; }
  if (me.y < 1.2) { for (const c of cars) { if ((nx - c.x) ** 2 + (nz - c.z) ** 2 > 40) continue; const p = pushOut({ x: c.x, z: c.z, w: c.len / 2, d: c.k === 2 ? 1.2 : c.k > 2 ? 1 : .9, c: Math.cos(c.ry), s: Math.sin(c.ry) }, nx, nz, .35); if (p) [nx, nz] = p; } const ok = (x, z) => dry(x + .4, z) && dry(x - .4, z) && dry(x, z + .4) && dry(x, z - .4); if (!ok(nx, nz) && ok(me.x, me.z)) { if (ok(nx, me.z)) nz = me.z; else if (ok(me.x, nz)) nx = me.x; else { nx = me.x; nz = me.z; } } }
  return [nx, nz];
}
function walk(dt) {
  if (!me.fly) { const k = struckBy(); if (k) return knocked(k); }
  let f = (keys.KeyW || keys.ArrowUp ? 1 : 0) - (keys.KeyS || keys.ArrowDown ? 1 : 0) - stick.y, s = (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0) + stick.x; const L = Math.hypot(f, s); if (L > 1) { f /= L; s /= L; }
  const run = keys.ShiftLeft || keys.ShiftRight || Math.hypot(stick.x, stick.y) > .95, sp = me.fly ? (run ? 110 : 34) : (run ? GAIT.run : GAIT.walk) * Math.min(1, L / .9), sn = Math.sin(me.yaw), cs = Math.cos(me.yaw), k = 1 - Math.exp(-dt * (me.ground || me.fly ? 11 : 3));
  const mg = Math.min(1, L) || 1, wx = (-sn * f + cs * s) / mg * (me.fly ? sp * Math.min(1, L) : sp), wz = (-cs * f - sn * s) / mg * (me.fly ? sp * Math.min(1, L) : sp);
  if (me.fly || !me.ground) { me.vx = lerp(me.vx, wx, k); me.vz = lerp(me.vz, wz, k); }
  else { // on foot: push off, brake and corner only as hard as the feet allow
    const v0 = Math.hypot(me.vx, me.vz), ux = v0 > .05 ? me.vx / v0 : wx / (Math.hypot(wx, wz) || 1), uz = v0 > .05 ? me.vz / v0 : wz / (Math.hypot(wx, wz) || 1), dx = wx - me.vx, dz = wz - me.vz, along = dx * ux + dz * uz, side = dx * uz - dz * ux;
    const up = (run ? GAIT.runUp : GAIT.walkUp) * (1 - .5 * smooth(0, Math.max(sp, .5), v0)) + 1, a = clamp(along, -GAIT.brake * dt, up * dt), b = clamp(side, -GAIT.grip * dt, GAIT.grip * dt); me.vx += ux * a + uz * b; me.vz += uz * a - ux * b;
  }
  if (!Number.isFinite(me.vx) || !Number.isFinite(me.vz)) me.vx = me.vz = 0; // never let a bad sum freeze you in place
  if (me.fly) { const up = (keys.Space ? 1 : 0) - (keys.KeyC || keys.ControlLeft ? 1 : 0) + f * Math.sin(me.pitch) * 1.2; me.vy = lerp(me.vy, up * sp * .8, k); }
  const x0 = me.x, z0 = me.z, steps = Math.ceil(Math.hypot(me.vx, me.vz) * dt / .3) || 1; for (let i = 0; i < steps; i++) [me.x, me.z] = hit(me.x + me.vx * dt / steps, me.z + me.vz * dt / steps);
  if (!me.fly && me.ground && dt > 0) { const ax = (me.x - x0) / dt, az = (me.z - z0) / dt; if (Math.hypot(ax, az) < Math.hypot(me.vx, me.vz)) { me.vx = ax; me.vz = az; } } // walking into something stops you rather than leaving your legs striding on the spot
  const ex = clamp(me.x, B0.x0 + 2, B0.x1 - 2), ez = clamp(me.z, B0.z0 + 2, B0.z1 - 2); if (ex !== me.x || ez !== me.z) { me.x = ex; me.z = ez; if (T0 - edgeAt > 6) { edgeAt = T0; say('That\'s the edge of Riverview'); } }
  let g = dry(me.x, me.z) ? 0 : -20; if (me.y < g - 2) g = -20; for (const b of near(me.x, me.z)) if (b.y1 <= me.y + .5 && b.y1 > g && pushOut(b, me.x, me.z, .15)) g = b.y1; g = Math.max(g, rampUp(me.x, me.z, me.y) || -20);
  if (!me.fly) me.vy -= 19 * dt; if (me.ground && me.vy <= 0 && me.y - g < .5 && !me.fly) me.y = g; else me.y += me.vy * dt;
  if (me.y <= g) { if (me.vy < -7) step(.5); if (me.vy < -14 && !me.fly) me.ragNext = { v: [me.vx * .8, 0, me.vz * .8], topple: [Math.sin(me.face) * 2.5, Math.cos(me.face) * 2.5] }; /* a long drop: your legs give way */ me.y = g; me.vy = Math.max(0, me.vy); me.ground = true; } else me.ground = me.y - g < .02; if (me.fly) me.y = clamp(me.y, Math.max(g, 0), 520);
  if (me.ground && g > -1 && g < 1) me.safe = [me.x, me.z];
  if (me.y < -4 && !fade) { say('Back on dry land'); jumpTo(() => { [me.x, me.z] = me.safe; me.y = 0; }); }
  const v = Math.hypot(me.vx, me.vz); me.gait ||= {}; if (gait(me.gait, me.ground && !me.fly ? v : 0, dt, .87) && me.ground && !me.fly) step(me.gait.r > .5 ? .3 : .18);
  me.cy = lerp(me.cy, me.y + 1.68, 1 - Math.exp(-dt * (Math.abs(me.cy - me.y - 1.68) > 1 ? 60 : 18)));
  cam.position.set(me.x, me.cy + (calm || me.fly ? 0 : (me.gait.pel - me.gait.rest) * .5), me.z); cam.rotation.set(me.pitch, me.yaw, 0); if (me.third) follow(dt, v);
  const fov = (cam.aspect < 1 ? 82 : 70) + (!calm ? 6 * smooth(3.5, 6, v) : 0); if (Math.abs(cam.fov - fov) > .05) { cam.fov = lerp(cam.fov, fov, 1 - Math.exp(-dt * 7)); cam.updateProjectionMatrix(); }
  if (me.ragNext) { const o = me.ragNext; me.ragNext = null; ragStart(o); }
}

// ---------- third person ----------
const hero = new T.Group(), heroIn = new T.Group(), part = (f, parent, x, y, z) => { const b = new Batch(); f(b); const g = new T.Group(), m = new T.Mesh(b.build(), propMat); m.castShadow = true; g.add(m); g.position.set(x, y, z); parent.add(g); return g; };
heroIn.position.y = -.95; hero.add(heroIn); hero.rotation.order = 'YXZ'; hero.visible = false; scene.add(hero);
const JK = '#c9222a', JN = '#34507c', SKIN = '#d9a277', HR = '#3a2519', SOLE = '#f1efe8';
const torso = part(b => {
  b.geo(new T.CylinderGeometry(.215, .175, .56, 12).scale(1.1, 1, .7), mat4(0, .3, 0), JK).geo(new T.CylinderGeometry(.217, .21, .13, 12).scale(1.1, 1, .71), mat4(0, .39, 0), '#f1efe8').geo(new T.CylinderGeometry(.18, .178, .08, 12).scale(1.1, 1, .72), mat4(0, .03, 0), '#23272d');
  b.geo(new T.TorusGeometry(.095, .04, 6, 12).rotateX(PI / 2), mat4(0, .585, -.015), '#a51a22').cyl(0, .55, 0, .06, .055, .12, SKIN, 8).box(0, .12, -.21, .3, .38, .15, '#23272d').box(0, .16, -.295, .22, .17, .04, '#3a4049'); for (const s of [-.12, .12]) b.box(s, .1, .145, .045, .42, .02, '#23272d');
}, heroIn, 0, .86, 0);
const headG = part(b => { b.geo(new T.SphereGeometry(.13, 14, 10).scale(.95, 1.15, 1), mat4(0, .1, 0), SKIN).geo(new T.SphereGeometry(.145, 14, 8, 0, PI * 2, 0, PI * .52).rotateX(-.35).scale(1, 1.08, 1.04), mat4(0, .12, -.012), HR).box(0, .07, .12, .03, .05, .045, SKIN); for (const s of [-1, 1]) b.box(s * .048, .11, .117, .026, .03, .02, '#1a1512').geo(new T.SphereGeometry(.03, 6, 5), mat4(s * .125, .08, 0), SKIN); }, torso, 0, .7, 0);
const legs = [-1, 1].map(s => { const hip = part(b => b.cyl(0, -.43, 0, .07, .088, .45, JN, 8), heroIn, s * .095, .88, 0), knee = part(b => b.cyl(0, -.38, 0, .06, .071, .4, JN, 8).box(0, -.44, .045, .115, .085, .28, SOLE).box(0, -.385, .03, .1, .05, .2, '#2d5fa6'), hip, 0, -.43, 0); return { hip, knee }; });
const arms = [-1, 1].map(s => { const sh = part(b => b.cyl(0, -.28, 0, .05, .066, .31, JK, 8), torso, s * .265, .51, 0), el = part(b => b.cyl(0, -.24, 0, .045, .052, .26, JK, 8).geo(new T.SphereGeometry(.05, 8, 6).scale(.8, 1.2, 1), mat4(0, -.28, 0), SKIN), sh, 0, -.27, 0); return { sh, el }; });
const turn = (a, b, k) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * k;
const camBlocked = (x, y, z) => y < .3 || near(x, z).some(b => (b.w > .5 || b.d > .5) && y > b.y0 - .2 && y < b.y1 + .2 && pushOut(b, x, z, .3)) || cars.some(c => (c.k === 1 || c.k === 2) && y < (c.k === 2 ? 4.7 : 2.5) && Math.abs(c.x - x) < 7 && Math.abs(c.z - z) < 7 && pushOut({ x: c.x, z: c.z, w: c.len / 2, d: 1.2, c: Math.cos(c.ry), s: Math.sin(c.ry) }, x, z, .3));
const reach = (x, y, z, dx, dy, dz, far) => { let d = 0; while (d < far) { const n = Math.min(far, d + .12); if (camBlocked(x + dx * n, y + dy * n, z + dz * n)) return d; d = n; } return far; }; // how far the camera can back off before something is in the way
function follow(dt, v) {
  const e = k => 1 - Math.exp(-dt * k), sn = Math.sin(me.yaw), cs = Math.cos(me.yaw), sp = Math.sin(me.pitch), cp = Math.cos(me.pitch), y = me.cy + .06;
  const side = reach(me.x, y, me.z, cs, 0, -sn, .5); me.side = side < me.side ? side : lerp(me.side, side, e(5)); const x = me.x + cs * me.side, z = me.z - sn * me.side;
  const d = reach(x, y, z, sn * cp, -sp, cs * cp, me.zoom + (me.fly ? 2 : 0)); me.boom = d < me.boom ? d : lerp(me.boom, d, e(5));
  cam.position.set(x + sn * cp * me.boom, y - sp * me.boom, z + cs * cp * me.boom);
  if (v > .4) me.face = turn(me.face, Math.atan2(me.vx, me.vz), e(11));
  for (const k in me.pose) if (!Number.isFinite(me.pose[k])) me.pose[k] = 0; if (!Number.isFinite(v)) v = 0;
  const air = !me.ground && !me.fly, Gt = me.gait, run = Gt.r * Gt.amp, k = e(12), P = me.pose, acc = clamp(((v - (P.v ?? v)) / Math.max(dt, 1e-3)) * .02, -.12, .12); P.v = v;
  P.tilt = lerp(P.tilt, me.fly ? Math.min(1.25, v / 26) : run * .17 + Gt.amp * .03 + acc, e(6)); P.air = lerp(P.air, air ? 1 : 0, k); P.fly = lerp(P.fly, me.fly ? Math.min(1, v / 20) : 0, e(6)); P.run = lerp(P.run, run, k);
  hero.visible = me.boom > .75; hero.position.set(me.x, me.cy - 1.68 + .95, me.z); heroIn.position.y = -.95 + (Gt.pel - .88) * (1 - P.air) * (1 - P.fly); hero.rotation.set(P.tilt, me.face, 0);
  const th = legs.map((l, i) => { const f = Gt.legs[i], [a, b] = legIK(.43, .44, f.reach, Gt.pel - f.y), q = i ? 1 : -1, still = 1 - Math.max(P.air, P.fly); l.hip.rotation.x = -a * still - P.air * (i ? .75 : .1); l.knee.rotation.x = b * still + .06 + P.air * (i ? 1.1 : .5) + P.fly * .12; return a; });
  arms.forEach((a, i) => { const q = i ? 1 : -1; a.sh.rotation.set((th[i] - th[1 - i]) * lerp(.45, .6, Gt.r) * (1 - P.air) - P.air * .5 - P.fly * 2.7, 0, q * (.07 + P.air * .45)); a.el.rotation.x = -.15 - (run * 1.35 + Gt.amp * .15) * (1 - P.fly) - P.air * .3; });
  torso.rotation.y = (th[0] - th[1]) * .14; headG.rotation.set(-P.tilt * .75, clamp(Math.atan2(Math.sin(me.yaw + PI - me.face), Math.cos(me.yaw + PI - me.face)), -.9, .9) * (v > .4 ? .5 : .8), 0);
}
const person = (v = !me.third) => { me.third = v; me.boom = 0; me.side = 0; if (v) me.face = me.yaw + PI; else hero.visible = false; $('dot').hidden = v || !!me.car; if (me.car) { me.yaw = me.car.ry - PI / 2; me.pitch = v ? -.16 : -.04; } $('hud').classList.toggle('third', v); $('bview').textContent = v ? 'First person' : 'Third person'; };

// ---------- vehicles as real bodies: weight, spin, suspension and crashes ----------
const SPEC = [{ n: 'car', w: 1.66, h: 1.45, top: 38, acc: 9, m: 1, cg: .5, eye: [-.1, 1.2, .36] }, { n: 'van', w: 1.86, h: 2.2, top: 31, acc: 6.5, m: 1.7, cg: .7, eye: [.85, 1.8, .42] }, { n: 'bus', w: 2.4, h: 4.4, top: 22, acc: 4, m: 7, cg: 1.15, eye: [4.65, 2.2, .6] },
  { n: 'Cavallo GT', top: 54, acc: 14, m: 1, grip: 1.3, eye: [.12, 1, .34] }, { n: 'Toro Furioso', top: 57, acc: 14.5, m: 1.1, grip: 1.3, eye: [.12, 1, .34] }, { n: 'Kestrel V12', top: 60, acc: 14, m: 1.1, grip: 1.25, eye: [.12, 1, .34] }, // supercars
  { n: 'Merlin LM', top: 68, acc: 18, m: .9, grip: 1.45, eye: [.2, 1.02, 0] }, { n: 'Nordvik One', top: 76, acc: 22, m: .95, grip: 1.6, eye: [.15, 1, 0] }]; // hypercars, driven from the middle
SPEC.forEach((S, k) => { if (k > 2) Object.assign(S, { w: KIND[k].w, h: KIND[k].h, cg: .4, fast: true }); });
const GRAV = 13, UP = new V3(0, 1, 0), v1 = new V3(), v2 = new V3(), v3 = new V3(), v4 = new V3(), v5 = new V3(), qt = new T.Quaternion(), qu = new T.Quaternion();
const boxOf = V => ({ x: V.x, z: V.z, w: V.len / 2, d: SPEC[V.k].w / 2, c: Math.cos(V.ry), s: Math.sin(V.ry) });
const gapTo = V => { const b = boxOf(V), dx = me.x - V.x, dz = me.z - V.z; return Math.hypot(Math.max(0, Math.abs(dx * b.c - dz * b.s) - b.w), Math.max(0, Math.abs(dx * b.s + dz * b.c) - b.d)); };
const left = [], loose = []; // vehicles the player has got out of, and ones knocked flying
const ride = () => { // the nearest vehicle within reach
  if (me.fly || me.car) return null; let best = 2.2, hitV = null; const look = (V, from) => { if (Math.abs(V.x - me.x) > 9 || Math.abs(V.z - me.z) > 9 || Math.abs((V.y || 0) - me.y) > 1) return; const g = gapTo(V); if (g < best) { best = g; hitV = { V, from, g }; } };
  for (const p of parked) if (!p.gone) look(p, 'parked'); for (const V of left) if (V.hp > 0) look(V, 'left'); for (const c of cars) if (c.v < 4) look(c, 'traffic'); return hitV;
};
const axes = V => { V.F.set(1, 0, 0).applyQuaternion(V.q); V.U.set(0, 1, 0).applyQuaternion(V.q); V.R.set(0, 0, 1).applyQuaternion(V.q); if (Math.abs(V.F.y) < .95) V.ry = Math.atan2(-V.F.z, V.F.x); const c = SPEC[V.k].cg; V.x = V.p.x - V.U.x * c; V.y = V.p.y - V.U.y * c; V.z = V.p.z - V.U.z * c; };
const makeRide = (k, col, x, z, ry) => {
  const S = SPEC[k], g = new T.Group(), L = KIND[k].len, put = (geo, m, px, shade) => { const o = new T.Mesh(geo, m); o.position.x = px; o.castShadow = o.receiveShadow = !!shade; g.add(o); return o; }, body = put(KIND[k].g, paintOf(k, { color: C(col).clone() }), 0, true);
  const lights = [put(carL.geometry, clM, L / 2), put(carT.geometry, clM, -L / 2)], glow = put(beam.geometry, beamM, L / 2); let dash = null; lights.forEach((o, i) => { lampAt(tmp, k, L, !i); o.position.set(tmp.x, tmp.y, 0); o.scale.y = tmp.z || 1; });
  if (k !== 2) {
    const b = new Batch(), [ex, ey, ez] = S.eye; b.box(ex + .86, ey - .37, 0, .5, .13, S.w - .22, '#23262b').box(ex - .1, ey - (k === 1 ? .62 : .245), 0, 1.6, .012, S.w - .2, '#2b2e34').box(ex + .62, ey - .27, ez, .06, .1, .34, '#15171a').box(ex + .585, ey - .25, ez - .07, .01, .06, .09, '#d8d4c4').box(ex + .585, ey - .25, ez + .07, .01, .06, .09, '#d8d4c4'); dash = put(b.build(), propMat, 0);
    const w = new Batch(); w.geo(new T.TorusGeometry(.17, .017, 6, 20), null, '#111316').box(0, -.015, 0, .32, .03, .02, '#111316'); const s = new T.Mesh(w.build(), propMat), h = new T.Group(); h.position.set(ex + .5, ey - .21, ez); h.rotation.set(0, -PI / 2, 0); s.rotation.x = -.35; h.add(s); dash.add(h); dash.wheel = s; dash.visible = false;
  }
  scene.add(g); const i = S.m / 12 * 1.15, hh = S.h * .9;
  const V = { k, col, len: L, g, body, lights, glow, dash, b: null, hp: 100, st: 0, f: 0, slip: 0, stun: 0, bad: 0, still: 0, life: 0, wheels: 0, wet: 0, broken: [false, false], x, y: 0, z, ry, p: new V3(x, S.cg, z), v: new V3(), w: new V3(), q: new T.Quaternion().setFromAxisAngle(UP, ry), F: new V3(1, 0, 0), U: new V3(0, 1, 0), R: new V3(0, 0, 1), I: new V3(i * (hh * hh + S.w * S.w), i * (L * L + S.w * S.w), i * (L * L + hh * hh)), dryAt: [x, z] };
  axes(V); return V;
};
const settle = V => { V.g.position.set(V.x, V.y, V.z); V.g.quaternion.copy(V.q); };
const floorAt = (x, z, y) => { // what is under this point: ground, ramp, roof, or nothing but river
  let g = y > -1 && dry(x, z) ? 0 : -9; rampUp.on = null; const r = rampUp(x, z, y); if (r > 0 && r > g) g = r; for (const b of near(x, z)) if (b.y1 > g && b.y1 <= y + .45) { const dx = x - b.x, dz = z - b.z; if (Math.abs(dx * b.c - dz * b.s) <= b.w && Math.abs(dx * b.s + dz * b.c) <= b.d) { g = b.y1; rampUp.on = null; } } return g;
};
const upright = (V, x = V.x, z = V.z) => { V.q.setFromAxisAngle(UP, V.ry); V.p.set(x, Math.max(0, floorAt(x, z, V.y + .6)) + SPEC[V.k].cg + .02, z); V.v.set(0, 0, 0); V.w.set(0, 0, 0); V.bad = 0; V.wet = 0; axes(V); settle(V); };
const spin = (V, t, out) => { out.copy(t).applyQuaternion(qt.copy(V.q).invert()); out.x /= V.I.x; out.y /= V.I.y; out.z /= V.I.z; return out.applyQuaternion(V.q); }; // torque to turn rate
const push = (V, r, j) => { V.v.addScaledVector(j, 1 / SPEC[V.k].m); V.w.add(spin(V, v5.crossVectors(r, j), v5)); };
const speedAt = (V, r, out) => out.crossVectors(V.w, r).add(V.v);
const heft = (V, r, n) => 1 / SPEC[V.k].m + v4.crossVectors(spin(V, v4.crossVectors(r, n), v4), r).dot(n);
// one contact: A is pushed along n at point pt; B may be another body or nothing
const ra = new V3(), rb = new V3(), vr = new V3(), tv = new V3(), jv = new V3();
const contact = (A, B, pt, n, bounce, grip) => {
  ra.subVectors(pt, A.p); speedAt(A, ra, vr); if (B) { rb.subVectors(pt, B.p); vr.sub(speedAt(B, rb, v3)); } const vn = vr.dot(n); if (vn >= 0) return 0;
  const j = -(1 + bounce) * vn / (heft(A, ra, n) + (B ? heft(B, rb, n) : 0)); tv.copy(vr).addScaledVector(n, -vn); const t = tv.length(); jv.copy(n).multiplyScalar(j); if (t > .05) { tv.multiplyScalar(1 / t); jv.addScaledVector(tv, -Math.min(grip * j, t / (heft(A, ra, tv) + (B ? heft(B, rb, tv) : 0)))); }
  push(A, ra, jv); if (B) push(B, rb, v3.copy(jv).negate()); return j;
};
// --- damage you can see
const crumple = (V, pt, n, amt) => {
  if (!V.shape) { V.body.geometry = V.body.geometry.clone(); V.shape = V.body.geometry.attributes.position.array.slice(); V.norm = V.body.geometry.attributes.normal.array.slice(); }
  const S = SPEC[V.k], P = V.body.geometry.attributes.position, a = P.array, o = V.shape, q = qu.copy(V.q).invert(), c = v1.subVectors(pt, V.p).applyQuaternion(q), d = v2.copy(n).applyQuaternion(q), R = 1.1 + amt * 1.6; c.y += S.cg; c.x = clamp(c.x, -V.len / 2, V.len / 2); c.z = clamp(c.z, -S.w / 2, S.w / 2);
  for (let i = 0; i < a.length; i += 3) { const D = Math.hypot(a[i] - c.x, (a[i + 1] - c.y) * .7, a[i + 2] - c.z); if (D > R) continue; const k = amt * (1 - D / R) * (1 + .5 * Math.sin(o[i] * 9 + o[i + 1] * 13 + o[i + 2] * 7)) * 1.5, m = [d.x, d.y - .12, d.z]; for (let e = 0; e < 3; e++) a[i + e] = o[i + e] + clamp(a[i + e] + m[e] * k - o[i + e], -.5, .5); }
  P.needsUpdate = true; { const N = V.body.geometry.attributes.normal; V.body.geometry.computeVertexNormals(); for (let i = 0; i < a.length; i += 9) { let same = true; for (let e = 0; e < 9; e++) if (a[i + e] !== o[i + e]) { same = false; break; } if (same) for (let e = 0; e < 9; e++) N.array[i + e] = V.norm[i + e]; } N.needsUpdate = true; } if (amt > .1 && Math.abs(c.x) > V.len * .33) { const i = c.x > 0 ? 0 : 1; V.broken[i] = true; V.lights[i].visible = false; if (!i) V.glow.visible = false; }
};
const nil = () => new T.Matrix4().makeScale(0, 0, 0), bits = Array.from({ length: 260 }, () => ({ t: 0 })), puffs = Array.from({ length: 70 }, () => ({ t: 0 }));
const bitI = inst(new T.BoxGeometry(1, 1, 1), new T.MeshBasicMaterial(), bits.map(() => ({ m: nil(), c: '#fff' })), false, false), puffI = inst(new T.IcosahedronGeometry(1, 1), new T.MeshLambertMaterial({ transparent: true, opacity: .3, depthWrite: false }), puffs.map(() => ({ m: nil(), c: '#fff' })), false, false); bitI.frustumCulled = puffI.frustumCulled = false; let bitAt = 0, puffAt = 0;
const any = a => Array.isArray(a) ? a[Math.random() * a.length | 0] : a;
const fling = (x, y, z, n, col, sp, size = .06, life = .9) => { for (let k = 0; k < n; k++) { const i = bitAt++ % bits.length, a = Math.random() * 7; Object.assign(bits[i], { x, y, z, vx: Math.cos(a) * sp * Math.random(), vy: Math.random() * sp * .8, vz: Math.sin(a) * sp * Math.random(), t: life * (.5 + Math.random()), s: size * (.5 + Math.random()), r: a }); bitI.setColorAt(i, C(any(col))); } bitI.instanceColor.needsUpdate = true; };
const puff = (x, y, z, col, s, up = 1.4, life = 1.6) => { const i = puffAt++ % puffs.length; Object.assign(puffs[i], { x, y, z, vy: up, t: life, T: life, s, vx: (Math.random() - .5) * .8, vz: (Math.random() - .5) * .8 }); puffI.setColorAt(i, C(col)); puffI.instanceColor.needsUpdate = true; };
// --- street furniture that gives way
const flying = [], vanish = e => { e.o.setMatrixAt(e.i, M0.makeScale(0, 0, 0)); e.o.instanceMatrix.needsUpdate = true; };
const snapOff = (b, vx, vz) => {
  const e = b.prop, sp = Math.hypot(vx, vz), m = e.m.elements; unsolid(b); const o = new T.Mesh(e.o.geometry, e.o.material.clone()); if (e.c) o.material.color.copy(C(e.c)); o.castShadow = true; o.position.set(m[12], 0, m[14]); o.quaternion.setFromRotationMatrix(M1.extractRotation(e.m)); o.position.y = m[13]; o.scale.setFromMatrixScale(e.m); scene.add(o); vanish(e);
  const tall = e.x !== undefined; if (tall) { pools.setMatrixAt(lamps.indexOf(e), M0); pools.instanceMatrix.needsUpdate = true; e.x = 1e6; }
  const G = glowG.attributes.position; for (let i = 0; i < G.count; i++) if (Math.hypot(G.getX(i) - m[12], G.getZ(i) - m[14]) < 2) { G.setY(i, -99); G.needsUpdate = true; }
  flying.push({ o, tall, q0: o.quaternion.clone(), axis: new V3(vz, 0, -vx).normalize(), a: 0, w: tall ? .6 + sp * .06 : sp * .5, vx: vx * (tall ? .12 : .75), vy: tall ? 0 : 1.5 + sp * .16, vz: vz * (tall ? .12 : .75), t: 45 }); if (flying.length > 24) { const f = flying.shift(); scene.remove(f.o); f.o.material.dispose(); }
  fling(m[12], .6, m[14], 8, ['#c9c4b8', '#8d8577', '#444'], 4); puff(m[12], .3, m[14], '#b9b2a4', .5);
};
const rubble = dt => {
  bits.forEach((b, i) => { if (b.t <= 0) return; b.t -= dt; b.vy -= 13 * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; if (b.y < .03 && b.vy < 0 && b.y > -.5) { b.y = .03; b.vy *= -.35; b.vx *= .6; b.vz *= .6; } const s = b.t > 0 ? b.s : 0; bitI.setMatrixAt(i, M0.makeRotationY(b.r += dt * 9).scale(tmp.set(s * 1.6, s, s)).setPosition(b.x, b.y, b.z)); bitI.instanceMatrix.needsUpdate = true; });
  puffs.forEach((p, i) => { if (p.t <= 0) return; p.t -= dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; const u = 1 - Math.max(0, p.t) / p.T, s = p.t > 0 ? p.s * (.4 + u * 1.5) * Math.min(1, (1 - u) * 3) : 0; puffI.setMatrixAt(i, M0.makeRotationY(i + u).scale(tmp.set(s, s, s)).setPosition(p.x, p.y, p.z)); puffI.instanceMatrix.needsUpdate = true; });
  for (let i = flying.length; i--;) {
    const f = flying[i], o = f.o; f.t -= dt; if (f.t <= 0) { scene.remove(o); o.material.dispose(); flying.splice(i, 1); continue; } if (f.rest) continue; o.position.x += f.vx * dt; o.position.z += f.vz * dt;
    if (f.tall) { f.w += Math.sin(Math.max(.08, f.a)) * 4.5 * dt; f.a = Math.min(PI / 2 - .02, f.a + f.w * dt); f.vx *= Math.exp(-dt * 3); f.vz *= Math.exp(-dt * 3); if (f.a >= PI / 2 - .03) { thud(.3); f.rest = true; o.position.y = .12; } }
    else { f.vy -= 13 * dt; o.position.y += f.vy * dt; f.a += f.w * dt; if (o.position.y < .25 && f.vy < 0) { if (dry(o.position.x, o.position.z)) { o.position.y = .25; f.vy *= -.35; f.vx *= .55; f.vz *= .55; f.w *= .5; if (Math.abs(f.vy) < .6) { f.rest = true; f.a = Math.round(f.a / PI - .5) * PI + PI / 2; } } else if (o.position.y < -4) f.t = 0; } }
    o.quaternion.setFromAxisAngle(f.axis, f.a).multiply(f.q0);
  }
};
// --- turning parked, waiting and passing vehicles into loose bodies, and back again
const scrap = V => { scene.remove(V.g); V.body.material.dispose(); if (V.shape) V.body.geometry.dispose(); };
const eject = (V, e, d, s) => { // the driver gets out on the kerb side and legs it
  let p = peds[0], far = -1; for (const q of peds) { const r = farOff(q.x, q.z); if (r > far) { far = r; p = q; } } const [x, z] = loc(V.x, V.z, V.ry, 0, -SPEC[V.k].w / 2 - .6);
  Object.assign(p, { rag: null, y: 0, trail: null, e, d, s: clamp(s, 1, e.len - 1), side: 1, lat: 1, cross: false, wait: false, x, z, flee: 9, ry: Math.atan2(-Math.sin(V.ry), -Math.cos(V.ry)) });
};
const park = V => { // a vehicle comes to rest and becomes part of the scenery
  const S = SPEC[V.k]; if (V.driver && V.U.y > .5) eject(V, V.driver.e, V.driver.d, V.driver.s); V.driver = null; settle(V); V.v.set(0, 0, 0); V.w.set(0, 0, 0); V.f = V.still = V.life = 0; V.glow.visible = false; V.lights.forEach(o => o.visible = false); if (V.dash) V.dash.visible = false;
  const tipped = V.U.y < .5; V.b = solid(V.p.x, V.p.z, V.len, tipped ? Math.max(S.w, S.h) : S.w, tipped ? V.p.y + S.w / 2 : V.y + S.h, V.y - 1.5, V.ry); V.b.owner = V; left.push(V);
  if (left.length > 14) { const i = left.findIndex(o => Math.hypot(o.x - me.x, o.z - me.z) > 120); if (i >= 0) { const [o] = left.splice(i, 1); unsolid(o.b); scrap(o); } }
};
const letGo = V => { V.still = V.life = 0; loose.push(V); if (loose.length > 12) park(loose.splice(loose.findIndex(o => o !== V), 1)[0]); return V; };
const wake = b => { const o = b.owner; unsolid(b); if (o.g) { left.splice(left.indexOf(o), 1); o.b = null; return letGo(o); } o.gone = true; vanish(o); if (Math.random() < .4) alarm(); const V = makeRide(o.k, o.c, o.x, o.z, o.ry); V.lights.forEach(l => l.visible = false); V.glow.visible = false; V.wreck = true; return letGo(V); };
const relocate = c => { // the traffic car starts again in another street, and leaves this spot at once so it can't be hit twice
  let ok = false; for (let i = 0; i < 12 && !ok; i++) ok = drop(c, i < 8 ? 180 : 90);
  if (!ok) { const l = streets.filter(e => (c.k !== 2 || e.c === 1) && e.len - e.trim[0] - e.trim[1] > c.len + 4 && farOff(e.p[e.p.length >> 1][0], e.p[e.p.length >> 1][1]) > 150), e = l[Math.random() * l.length | 0]; Object.assign(c, { e, d: 0, s: e.len / 2, v: 4, turn: null, idle: 0, ...CALM }); choose(c); }
  const q = G.lane(c.e, c.d, c.s, OFF[c.e.c]); c.x = q[0]; c.z = q[1]; c.ry = ryOf(q[2], q[3]); carI[c.k].setMatrixAt(c.i, M0.makeScale(0, 0, 0)); carI[c.k].instanceMatrix.needsUpdate = true;
};
const knock = c => { const V = makeRide(c.k, c.col, c.x, c.z, c.ry); V.v.copy(V.F).multiplyScalar(c.v); V.driver = { e: c.e, d: c.d, s: c.s }; V.wreck = true; relocate(c); return letGo(V); };
const struck = (V, dv, pt, n) => { // what a knock of dv metres a second does
  V.still = 0; if (dv < 2.2) return; const mine = V === me.car, d = Math.hypot(V.x - me.x, V.z - me.z); V.stun = Math.max(V.stun, Math.min(.9, dv * .07)); V.hp = Math.max(0, V.hp - Math.max(0, dv - 3.5) * 3.4); crumple(V, pt, n, clamp((dv - 2) * .028, .02, .42));
  if (T0 - (V.hitAt ?? -9) > .12) {
    V.hitAt = T0; if (d < 90) { const q = 1 / (1 + d * .06); thud(Math.min(1, dv / 14) * q); if (dv > 6) smash(Math.min(1, dv / 18) * q); } fling(pt.x, pt.y, pt.z, Math.min(26, dv * 1.6), ['#ffd27a', '#ffb13b', '#fff1c4'], 2 + dv * .45, .045, .5);
    if (dv > 6) { fling(pt.x, pt.y + .3, pt.z, Math.min(30, dv * 1.8), ['#bfe0ea', '#8fb4c2', '#2a2c30', V.col], 2 + dv * .35, .09, 1.5); for (let i = 0; i < 3; i++) puff(pt.x, pt.y, pt.z, '#c9c4ba', .28 + dv * .01); }
  }
  if (mine) { me.shake = Math.min(.5, Math.max(me.shake || 0, dv * .022)); if (V.hp === 0 && !V.dead) { V.dead = true; say('She\'s had it, find another motor'); } }
};
const cp = new V3(), nn = new V3(), old = new V3();
const strike = (V, B, pt, n) => { const j = contact(V, B, pt, n, .16, .3); if (j) { struck(V, j / SPEC[V.k].m, pt, n); if (B) struck(B, j / SPEC[B.k].m, pt, n.clone().negate()); } };
const riding = (V, r) => { const [u, w] = rampPart(r, V.x, V.z); return Math.abs(w) < r.w / 2 && u < r.l + V.len / 2 && V.y > r.h * Math.pow(clamp(u / r.l, 0, 1), 1.5) - .6; };
const railings = V => { let hit = 0; for (const r of rail) { const e = r.m.elements; if (!r.gone && r.o && Math.abs(e[12] - V.x) < 4.5 && Math.abs(e[14] - V.z) < 4.5) { r.gone = true; vanish(r); hit++; } } if (hit) { thud(.6); fling(V.x, 1, V.z, 16, '#26343f', 6, .12, 1.4); V.hp = Math.max(1, V.hp - 5); } };
const physics = (V, dt, drive) => { // returns true once it has gone under water
  const S = SPEC[V.k], B = S.cg, len = V.len, r = Math.min(S.w / 2, 1), rows = Math.max(2, Math.ceil((len - 2 * r) / (r * 1.3))), n = Math.max(Math.ceil(dt * 200), Math.ceil((V.v.length() + V.w.length() * len / 2) * dt / .25)), h = dt / n, kw = S.m * 170 / 4, cw = S.m * 12.5 / 4, sag = GRAV / 170;
  V.stun = Math.max(0, V.stun - dt); let wheels = 0;
  for (let i = 0; i < n; i++) {
    old.copy(V.p); V.v.y -= GRAV * h; wheels = 0;
    if (V.U.y > .25) for (const a of [-1, 1]) for (const b of [-1, 1]) { // a spring at each wheel
      v1.set(a * len * .31, -B, b * (S.w / 2 - .12)).applyQuaternion(V.q); const x = V.p.x + v1.x, y = V.p.y + v1.y, z = V.p.z + v1.z, g = floorAt(x, z, y), on = rampUp.on, pen = Math.min(.4, g + sag - y); if (pen <= 0) continue; wheels++;
      nn.set(0, 1, 0); if (on) nn.set(-on.c * rampUp.slope, 1, on.s * rampUp.slope).normalize(); speedAt(V, v1, v2); const f = kw * pen - cw * v2.dot(nn); if (f > 0) push(V, v2.copy(v1), v3.copy(nn).multiplyScalar(f * h));
    }
    if (wheels > 1) { // tyres: drive, brake and grip
      const g = wheels / 4, f = V.v.dot(V.F), s = V.v.dot(V.R); let f1 = f, s1, yr = 0;
      if (drive) {
        const { go, steer, hand } = drive, a = Math.abs(f), alive = V.hp > 0 ? .55 + .45 * Math.min(1, V.hp / 60) : 0; V.st = lerp(V.st, steer, 1 - Math.exp(-h * (V.k === 2 ? 4 : 7))); s1 = s * Math.exp(-h * (hand ? 1.5 : V.stun > 0 ? 2.2 : 9 * (S.grip || 1)) * g);
        if (go && f * go < -.4) f1 += go * 17 * (S.grip || 1) * h * g; else if (go > 0) f1 += go * S.acc * alive * Math.max(0, 1 - f / (S.top * (.5 + alive / 2))) * h * g; else if (go < 0) f1 += go * S.acc * .7 * Math.min(1, alive * 2) * Math.max(0, 1 + f / 8) * h * g; else f1 -= Math.sign(f) * Math.min(a, 1.6 * h);
        if (hand) f1 -= Math.sign(f1) * Math.min(Math.abs(f1), 8 * h * g);
        yr = V.st * Math.sign(f) * Math.min(a * .68 / (len * .62), 12.5 * (S.grip || 1) / Math.max(a, 1), 1.9) * (hand && a > 4 ? 1.5 : 1);
      } else { f1 -= Math.sign(f) * Math.min(Math.abs(f), 4.5 * h * g); s1 = s - Math.sign(s) * Math.min(Math.abs(s), 9 * h * g); }
      v1.copy(V.F).multiplyScalar((f1 - f) * S.m).addScaledVector(V.R, (s1 - s) * S.m); V.v.addScaledVector(v1, 1 / S.m); V.w.add(spin(V, v2.crossVectors(v3.copy(V.U).multiplyScalar(-B * .3), v1), v2)); // a touch of lean and dive
      V.w.addScaledVector(V.U, (yr - V.w.dot(V.U)) * Math.min(1, h * (V.stun > 0 ? 1.5 : drive ? 14 : 3) * g)); V.slip = Math.abs(s);
    } else if (!wheels && drive) { V.w.multiplyScalar(Math.exp(-h * .8)); V.w.addScaledVector(v1.crossVectors(V.U, UP), h * 5); V.slip = 0; } // ease level in the air
    V.p.addScaledVector(V.v, h); const w = V.w.length(); if (w > 14) V.w.multiplyScalar(14 / w); qt.set(V.w.x * h / 2, V.w.y * h / 2, V.w.z * h / 2, 0).multiply(V.q); V.q.set(V.q.x + qt.x, V.q.y + qt.y, V.q.z + qt.z, V.q.w + qt.w).normalize(); axes(V);
    let lift = 0; for (const a of [-.48, .48]) for (const b of [-.46, .46]) for (const top of [0, 1]) { // the bodywork scraping the ground
      v1.set(a * len * (top && V.k !== 2 ? .6 : 1), (top ? S.h - .03 : .24) - B, b * S.w).applyQuaternion(V.q); cp.copy(V.p).add(v1); const g = floorAt(cp.x, cp.z, cp.y + .35), on = rampUp.on, d = g - cp.y; if (d <= 0 || d > 1.2) continue; lift = Math.max(lift, d); cp.y = g; nn.set(0, 1, 0); if (on) nn.set(-on.c * rampUp.slope, 1, on.s * rampUp.slope).normalize();
      const j = contact(V, null, cp, nn, on ? 0 : .12, on ? .04 : .5) / S.m; if (j > (on ? 9 : 3.2)) struck(V, j * (on ? .3 : .55), cp, UP); else if (V.v.length() > 5 && Math.random() < .05) fling(cp.x, g + .05, cp.z, 1, '#ffc35a', 3, .04, .4);
    }
    V.p.y += lift * .5;
    for (let j = 0; j <= rows; j++) { // walls, street furniture and other vehicles
      const o = -len / 2 + r + (len - 2 * r) * j / rows, half = S.h / 2 * Math.abs(V.U.y) + S.w / 2 * (1 - Math.abs(V.U.y)), here = () => { v1.set(o, S.h / 2 - B, 0).applyQuaternion(V.q); cp.copy(V.p).add(v1); }; here();
      const meet = (box, other, hitY, into, share) => { // push apart, then knock
        const p = pushOut(box, cp.x, cp.z, r); if (!p) return; const dx = p[0] - cp.x, dz = p[1] - cp.z, q = Math.hypot(dx, dz); if (q < 1e-6) return; const n = new V3(dx / q, 0, dz / q), O = other(into(n), n); if (O === false) return; const k = O ? share ?? SPEC[O.k].m / (SPEC[O.k].m + S.m) : 1;
        V.p.x += dx * k; V.p.z += dz * k; if (O) { O.p.x -= dx * (1 - k); O.p.z -= dz * (1 - k); axes(O); } strike(V, O, new V3(cp.x + dx * k - n.x * r, hitY, cp.z + dz * k - n.z * r), n); axes(V); here();
      }, own = n => -(V.v.x * n.x + V.v.z * n.z);
      for (const b of [...near(cp.x, cp.z)]) { if (b.y1 < cp.y - half + .4 || b.y0 > cp.y + half - .1 || (b.ramp && riding(V, b.ramp))) continue; meet(b, (into, n) => { if (b.prop && into > 4.5 - S.m * .3) { snapOff(b, V.v.x, V.v.z); V.v.multiplyScalar(1 - .07 / S.m); struck(V, 3.4 / S.m, cp, n); return false; } return b.owner && into > 2.2 ? wake(b) : null; }, Math.min(cp.y, b.y1 - .05), own); }
      for (const c of cars) { if (Math.abs(c.x - cp.x) > 8 || Math.abs(c.z - cp.z) > 8 || V.y > SPEC[c.k].h - .3) continue; meet(boxOf(c), into => { if (into > 2.6) return knock(c); c.v = 0; if (into > 1 && Math.random() < .3) honk(4); return null; }, cp.y, n => -((V.v.x - Math.cos(c.ry) * c.v) * n.x + (V.v.z + Math.sin(c.ry) * c.v) * n.z)); }
      for (const O of me.car && me.car !== V ? [...loose, me.car] : [...loose]) { if (O === V || Math.abs(O.x - cp.x) > 8 || Math.abs(O.z - cp.z) > 8 || Math.abs(O.p.y - cp.y) > (SPEC[O.k].h + S.h) / 2 - .2) continue; meet(boxOf(O), () => O, cp.y, own); }
    }
    // the river edge holds you at low speed; go fast enough and you are through the railings
    if (V.y < .6 && V.y > -.4) { let wet = 0; for (const a of [-.5, 0, .5]) for (const b of [-.5, .5]) { const q = loc(V.x, V.z, V.ry, a * len, b * S.w); if (!dry(q[0], q[1])) wet++; } if (wet && !V.wet) { if (Math.hypot(V.v.x, V.v.z) < 9) { V.p.copy(old); V.v.x *= -.25; V.v.z *= -.25; wet = 0; axes(V); } else railings(V); } V.wet = wet; if (!wet && wheels > 2) V.dryAt = [V.x, V.z]; } else V.wet = 6;
    const ex = clamp(V.p.x, B0.x0 + 3, B0.x1 - 3), ez = clamp(V.p.z, B0.z0 + 3, B0.z1 - 3); if (ex !== V.p.x || ez !== V.p.z) { if (ex !== V.p.x) V.v.x *= -.3; if (ez !== V.p.z) V.v.z *= -.3; V.p.x = ex; V.p.z = ez; axes(V); if (drive && T0 - edgeAt > 6) { edgeAt = T0; say('That\'s the edge of Riverview'); } }
  }
  V.wheels = wheels; V.f = V.v.dot(V.F); settle(V); if (V.hp < 45 && Math.random() < dt * (V.hp > 0 ? 7 : 12)) { const p = v1.set(len * (V.k === 2 ? -.42 : .36), S.h * .6 - B, 0).applyQuaternion(V.q).add(V.p); puff(p.x, p.y, p.z, V.hp > 20 ? '#d8d6d0' : '#4a4a4c', .24, 1.5, 1.7); }
  return V.y < -1.7;
};
const splash = V => { plop(1 / (1 + Math.hypot(V.x - me.x, V.z - me.z) * .03)); fling(V.x, -1.5, V.z, 60, ['#dff2f8', '#9fd0e0', '#6db3cc'], 11, .16, 1.5); for (let i = 0; i < 8; i++) puff(V.x + (Math.random() - .5) * 4, -2, V.z + (Math.random() - .5) * 4, '#e6f4f8', .7, 4.5, 1.1); };
function wrecks(dt) {
  for (const V of [...loose]) {
    if (!loose.includes(V)) continue; const under = physics(V, dt, null); if (!loose.includes(V)) continue; const off = () => loose.splice(loose.indexOf(V), 1); if (under) { off(); splash(V); scrap(V); continue; }
    V.still = V.v.length() < .5 && V.w.length() < .4 ? V.still + dt : 0; V.life += dt; if (V.still > .7 || V.life > 25 || farOff(V.x, V.z) > 300) { off(); if (V.U.y > .97 && V.y < .3) upright(V); park(V); }
  }
  if (frames % 120 === 0) for (const V of [...left]) if (V.wreck && (V.down = (V.down || 0) + 2) && (Math.hypot(V.x - me.x, V.z - me.z) > 160 || (V.down > 60 && Math.hypot(V.x - me.x, V.z - me.z) > 50 && unseen(V.x, V.z))) && at(V.x, V.z) & DRIVE) { left.splice(left.indexOf(V), 1); unsolid(V.b); scrap(V); } // towed away
  rubble(dt);
}
const getIn = ({ V, from }) => {
  let car; const n = SPEC[V.k].n;
  if (from === 'left') { car = V; unsolid(V.b); V.b = null; left.splice(left.indexOf(V), 1); upright(V); say('Back behind the wheel'); }
  else if (from === 'parked') { V.gone = true; unsolid(V.b); vanish(V); car = makeRide(V.k, V.c, V.x, V.z, V.ry); if (Math.random() < .35) { alarm(); say(V.k > 2 ? 'You\'ve nicked a ' + n + ', and the alarm\'s going!' : 'You\'ve set the alarm off!'); } else say('You\'ve nicked a ' + n); }
  else { const { e, d, s } = V; car = makeRide(V.k, V.col, V.x, V.z, V.ry); eject(V, e, d, s); relocate(V); honk(0); say(V.k === 2 ? 'You\'ve nicked a bus!' : '“Oi! That\'s my ' + n + '!”'); }
  car.wreck = false; me.car = car; Object.assign(me, { x: car.x, z: car.z, vx: 0, vy: 0, vz: 0, boom: 0, looked: -9, jump: null }); hero.visible = false; if (!me.third) { me.yaw = car.ry - PI / 2; me.pitch = -.04; } driveUI(); settle(car);
};
const getOut = force => {
  if (me.act) endAct(); const V = me.car; if (!V) return true; const moving = V.v.length() > 4; if (!force && moving) { say('Slow down first'); return false; }
  const w = SPEC[V.k].w / 2 + .6, l = V.len / 2 + .7; let spot;
  for (const [a, c] of [[0, w], [0, -w], [-l * .6, w], [-l * .6, -w], [l * .6, w], [l * .6, -w], [-l, 0], [l, 0], [0, w + 1], [0, -w - 1]]) { const [x, z] = loc(V.x, V.z, V.ry, a, c), y = floorAt(x, z, V.y + .5); if (y > -1 && near(x, z).every(q => q.y0 > y + 1.7 || q.y1 <= y + .45 || !pushOut(q, x, z, .36)) && cars.every(o => Math.abs(o.x - x) > 7 || Math.abs(o.z - z) > 7 || !pushOut(boxOf(o), x, z, .36))) { spot = [x, z, y]; break; } }
  if (!spot && !force) { say('No room to get out here'); return false; } if (!spot) spot = [V.x, V.z, Math.max(0, V.y)];
  me.car = null; if (moving || V.wheels < 3) letGo(V); else park(V); V.dash && (V.dash.visible = false);
  Object.assign(me, { x: spot[0], z: spot[1], y: spot[2], vx: 0, vy: 0, vz: 0, cy: spot[2] + 1.68, boom: 0, side: 0, face: V.ry + PI / 2, ground: true }); if (!spot[2]) me.safe = [spot[0], spot[1]]; driveUI(); engine(0, 0, 0); return true;
};
const driveUI = () => { const on = !!me.car && !me.act; $('hud').classList.toggle('driving', on); $('speed').hidden = !on; $('dot').hidden = on || me.third; $('jump').textContent = on ? 'Brake' : 'Jump'; if (!on) keys.Space = false; };
// ---------- getting in and out: a door that swings on its hinge, and a body posed through the opening ----------
const DOOR = k => { // in car space: hinge (front) and back edge along the car, sill, waistline and roof heights, where the glass starts, and whether it lifts upward
  const S = SPEC[k], ex = S.eye[0];
  if (k === 0) return { f: .92, b: -.38, y0: .36, belt: .95, top: 1.37, gf: .3, up: false };
  if (k === 1) return { f: 1.7, b: .38, y0: .45, belt: 1.18, top: 2, gf: 1.1, up: false };
  if (k === 2) return null; // the bus has a folding door at the front, so you just step up
  return { f: ex + .85, b: ex - .6, y0: .3, belt: S.h * .58, top: S.h - .07, gf: ex + .45, up: k === 4 || k >= 6 };
};
const doors = new Set(), ease = u => { u = clamp(u, 0, 1); return u * u * (3 - 2 * u); };
const doorOf = (V, s) => {
  if (V.door && V.door.s === s) return V.door; const D = DOOR(V.k); if (!D) return null; if (V.door) { V.g.remove(V.door.p); V.g.remove(V.door.gap); doors.delete(V.door); }
  const hw = SPEC[V.k].w / 2, L = D.f - D.b, col = '#' + C(V.col).getHexString(), gl = D.gf - D.b, gx = (D.gf + D.b) / 2 - D.f, b = new Batch();
  b.box(-L / 2, D.y0, s * .03, L, D.belt - D.y0, .06, col).box(gx, D.top - .05, s * .03, gl, .05, .05, col).box(D.b - D.f + .03, D.belt, s * .03, .06, D.top - D.belt, .05, col).box(gx, D.belt, s * .03, gl - .04, D.top - D.belt - .05, .02, '#1c2a34');
  b.box(-L / 2, D.y0 + .05, -s * .002, L - .08, D.belt - D.y0 - .1, .012, '#3a3d44').box(D.b - D.f + .22, D.belt - .13, s * .068, .16, .035, .03, '#2a2c30'); // the inside trim and the handle
  const p = new T.Group(), m = new T.Mesh(b.build(), propMat); m.castShadow = true; p.add(m); p.position.set(D.f, 0, s * (hw + .005)); p.visible = false; V.g.add(p);
  const gb = new Batch(); gb.box((D.f + D.b) / 2, D.y0 + .02, s * (hw + .004), L - .05, D.belt - D.y0 - .03, .004, '#141619'); const gap = new T.Mesh(gb.build(), propMat); gap.visible = false; V.g.add(gap);
  return V.door = { p, gap, s, up: D.up, a: 0, to: 0, rate: 2.4 };
};
const doorTo = (V, s, to, rate = 2.4) => { const d = doorOf(V, s); if (d) { d.to = to; d.rate = rate; doors.add(d); } };
const moveDoors = dt => { for (const d of doors) { d.a += clamp(d.to - d.a, -d.rate * dt, d.rate * dt); const ang = ease(d.a) * 1.15; if (d.up) d.p.rotation.set(0, 0, -ang); else d.p.rotation.set(0, d.s * ang, 0); d.p.visible = d.gap.visible = d.a > .003; if (d.a === d.to) { doors.delete(d); if (!d.to) thud(-.3); } } };
const seatOf = V => { const [ex, ey, ez] = SPEC[V.k].eye; return V.k === 2 ? [ex - .35, ey - .78, ez] : [ex - .28, ey - .74, ez]; };
const toW = (V, a, c, y = 0) => { const [x, z] = loc(V.x, V.z, V.ry, a, c); return [x, V.y + y, z]; };
const toL = (V, x, z) => { const dx = x - V.x, dz = z - V.z, c = Math.cos(V.ry), s = Math.sin(V.ry); return [dx * c - dz * s, dx * s + dz * c]; };
const faceW = (V, dx, dz) => { const c = Math.cos(V.ry), s = Math.sin(V.ry); return Math.atan2(dx * c + dz * s, -dx * s + dz * c); };
const clearAt = (x, z, y) => y > -1 && near(x, z).every(q => q.y0 > y + 1.7 || q.y1 <= y + .45 || !pushOut(q, x, z, .36)) && cars.every(o => Math.abs(o.x - x) > 7 || Math.abs(o.z - z) > 7 || !pushOut(boxOf(o), x, z, .36));
const standAt = (V, s) => V.k === 2 ? [3.7, s * (SPEC[2].w / 2 + .5)] : [seatOf(V)[0] + .05, s * (SPEC[V.k].w / 2 + .5)];
const posed = o => { // the figure placed by hand: hips, facing, lean, how far each leg has folded into a seat, legs lifted over the sill, arms reaching
  hero.position.set(o.h[0], o.h[1] + .07, o.h[2]); heroIn.position.y = -.95; hero.rotation.set(o.tilt, o.face, 0); const sit = (o.sit[0] + o.sit[1]) / 2;
  legs.forEach((l, i) => { const w = o.sit[i], k = o.lift[i]; l.hip.rotation.x = -1.4 * w - .55 * k; l.knee.rotation.x = .06 + .75 * w + 1.2 * k; });
  arms.forEach((a, i) => { const q = i ? 1 : -1, r = o.reach[i]; a.sh.rotation.set(-.8 * sit - r, 0, q * (.07 + .12 * r)); a.el.rotation.x = -.15 - .55 * sit + .1 * r; });
  torso.rotation.y = 0; headG.rotation.set(-o.tilt * .6, 0, 0);
};
const enterCar = r => { // walk to the driver's door, open it, get in, shut it
  if (me.act) return; const x0 = me.x, z0 = me.z, y0 = me.y, yaw = me.yaw, pitch = me.pitch, boom = me.boom; getIn(r); const V = me.car; if (!V) return;
  const hw = SPEC[V.k].w / 2, st = seatOf(V), [la, lc] = toL(V, x0, z0), s = V.k === 2 ? -1 : Math.abs(st[2]) < .1 && lc < 0 ? -1 : 1, Q = standAt(V, s), ends = V.len / 2 + .7, path = [];
  if (!(Math.sign(lc) === s && Math.abs(lc) > hw * .6)) { const e = Math.abs(la) > V.len / 2 ? Math.sign(la) * ends : V.k === 2 || Math.abs(la - ends) < Math.abs(la + ends) ? ends : -ends; if (Math.abs(la) <= V.len / 2 + .2) path.push([e, Math.sign(lc || 1) * (hw + .7)]); path.push([e, s * (hw + .7)]); }
  path.push(Q); Object.assign(me, { x: x0, z: z0, y: y0, yaw, pitch, boom, vx: 0, vz: 0, act: { kind: 'in', V, s, t: 0, path, gy: y0, sp: 0, all: 0, d0: boom } }); driveUI();
};
const leaveCar = () => { // open the door, swing out, stand, step clear and shut it
  const V = me.car; if (!V || me.act) return; if (V.v.length() > 1.5 || V.wheels < 3 || V.U.y < .8) return getOut();
  let pick = null; for (const s of V.k === 2 ? [-1, 1] : [1, -1]) { const Q = standAt(V, s), [x, , z] = toW(V, Q[0], Q[1]), y = floorAt(x, z, V.y + .5); if (Math.abs(y - V.y) < .3 && clearAt(x, z, y)) { pick = { s, Q, y }; break; } }
  if (!pick) return getOut(); const { s, Q } = pick, hw = SPEC[V.k].w / 2, st = seatOf(V); let Q2 = [V.k === 2 ? 3.2 : st[0] - .5, s * (hw + .95)]; { const [x, , z] = toW(V, Q2[0], Q2[1]); if (!clearAt(x, z, pick.y)) Q2 = Q; }
  me.car = null; settle(V); V.v.set(0, 0, 0); V.w.set(0, 0, 0); V.f = 0; V.dash && (V.dash.visible = false); /* it only becomes solid once you are out, so the camera is not shut inside it */ driveUI(); engine(0, 0, 0); if (V.k !== 2) doorTo(V, s, 1, 2.6);
  const h = toW(V, st[0], st[2], st[1]); Object.assign(me, { act: { kind: 'out', V, s, t: 0, Q, Q2, gy: pick.y, d0: me.boom }, x: h[0], z: h[2], y: pick.y, vx: 0, vz: 0, vy: 0, ground: true, face: faceW(V, 1, 0), cy: h[1] + .8 });
};
const endAct = () => { // finish at once (a teleport, or the river)
  const A = me.act; if (!A) return; me.act = null; const d = A.V.door; if (d) { d.a = d.to = 0; doors.add(d); }
  if (A.kind === 'out') park(A.V); if (A.kind === 'in') { hero.visible = false; Object.assign(me, { x: A.V.x, z: A.V.z, y: Math.max(0, A.V.y), boom: 0 }); } else { const [x, , z] = toW(A.V, A.Q2[0], A.Q2[1]); Object.assign(me, { x, z, y: A.gy, cy: A.gy + 1.68 }); }
};
const actCam = (A, V, w, dt) => { // a directed camera: over your shoulder on the door side, blending into the car camera (w = 1) at the hand-over
  const e = k => 1 - Math.exp(-dt * k), K = SPEC[V.k], back = V.ry - PI / 2;
  if (T0 - (me.looked ?? -9) > 1.1) { { const ty = turn(back + A.s * .55, back, w), df = Math.atan2(Math.sin(ty - me.yaw), Math.cos(ty - me.yaw)), lim = (A.kind === 'in' && A.path.length ? .7 : 1.2) * dt; me.yaw += clamp(df * e(A.kind === 'in' && A.path.length ? 1.5 : 2.5), -lim, lim); } /* a steady swing, never a whip round */ me.pitch = lerp(me.pitch, lerp(-.2, -.16, w), e(2)); } // the mouse still looks round; the camera takes over again after a second
  const sn = Math.sin(me.yaw), cs = Math.cos(me.yaw), sp = Math.sin(me.pitch), cq = Math.cos(me.pitch), hy = me.cy + .06, side = reach(me.x, hy, me.z, cs, 0, -sn, .5) * (1 - w);
  A.side = A.side === undefined ? me.side * (1 - w) : side < A.side ? side : lerp(A.side, side, e(5));
  V.camY = V.camY ?? V.y; const px = lerp(me.x + cs * A.side, V.x, w), py = lerp(hy, Math.max(.4, V.camY + K.h + .55), w), pz = lerp(me.z - sn * A.side, V.z, w);
  const carD = A.kind === 'out' ? A.d0 : (V.len * .9 + 2.6) * (cam.aspect < 1 ? 1.4 : 1) * me.zoom / 3.6, headD = A.kind === 'in' ? lerp(A.d0, me.zoom, ease(A.all / .8)) : me.zoom;
  const dd = reach(px, py, pz, sn * cq, -sp, cs * cq, lerp(headD, carD, w)); A.boom = A.boom === undefined || dd < A.boom ? dd : lerp(A.boom, dd, e(5));
  cam.position.set(px + sn * cq * A.boom, py - sp * A.boom, pz + cs * cq * A.boom); cam.rotation.set(me.pitch, me.yaw, 0); hero.visible = A.boom > .75 && w < .999; me.boom = A.boom; me.side = A.side;
};
function act(dt) {
  const A = me.act, V = A.V, s = A.s, st = seatOf(V), seat = toW(V, st[0], st[2], st[1]), e = k => 1 - Math.exp(-dt * k), arm = s > 0 ? 0 : 1, bus = V.k === 2;
  const faceCar = faceW(V, 0, -s), faceOut = faceW(V, 0, s), faceFwd = faceW(V, 1, 0), moving = keys.KeyW || keys.KeyA || keys.KeyS || keys.KeyD || keys.ArrowUp || keys.ArrowDown || keys.ArrowLeft || keys.ArrowRight || Math.hypot(stick.x, stick.y) > .3;
  let v = 0, P = null, done = false, w = 0; A.t += dt; A.all += dt; const t = A.t, two = (a, b) => { const r = [0, 0]; r[arm] = a; r[1 - arm] = b; return r; };
  if (A.kind === 'in' && A.path.length) { // walking round to the door
    const [a, c] = A.path[0], [tx, , tz] = toW(V, a, c), dx = tx - me.x, dz = tz - me.z, d = Math.hypot(dx, dz); A.sp = Math.min(A.path.length > 1 || A.far ? (A.far = 1, 3.4) : 2.2, A.sp + 6 * dt); const m = Math.min(d, A.sp * dt);
    if (d > 1e-4) { me.x += dx / d * m; me.z += dz / d * m; me.vx = dx / d * A.sp; me.vz = dz / d * A.sp; } v = A.sp;
    if (A.all > 7) { me.x = tx; me.z = tz; A.path.length = 1; } // never walk round in circles
    if (d - m < .01 || A.all > 7) { A.path.shift(); if (!A.path.length) { A.t = 0; A.sp = 0; me.vx = me.vz = 0; A.h0 = [me.x, me.z]; A.f0 = me.face; } }
  } else if (A.kind === 'in') {
    const T1 = .5, T2 = bus ? 1.2 : 1.5, T3 = bus ? 1.2 : 1.95, u = (t - T1) / (T2 - T1);
    if (!A.open && t > .12 && !bus) { A.open = true; doorTo(V, s, 1, 2.4); } if (!A.shut && t > T2 && !bus) { A.shut = true; doorTo(V, s, 0, 3.2); }
    w = ease((t - (T2 - .4)) / (T3 - T2 + .4)); const ex = ease((u - .1) / .75), ey = ease(u / .85), stand = [A.h0[0], A.gy + .88, A.h0[1]], lead = ease((u - .2) / .45), rest = ease((u - .45) / .45);
    const h = [lerp(stand[0], seat[0], ex), lerp(stand[1], seat[1], ey) - .1 * Math.sin(PI * clamp(u, 0, 1)), lerp(stand[2], seat[2], ex)];
    const r = 1.1 * ease(t / .3) * (1 - ease(u * 2.5)) + (t > T2 && T3 > T2 ? .9 * Math.sin(PI * clamp((t - T2) / (T3 - T2), 0, 1)) : 0);
    P = { h, face: u < 0 ? turn(A.f0, faceCar, ease(t / .35)) : turn(faceCar, faceFwd, ease((u - .1) / .6)), tilt: .3 * Math.sin(PI * clamp(u, 0, 1)), sit: two(lead, rest), lift: two(Math.sin(PI * lead), Math.sin(PI * rest)), reach: two(bus ? 0 : r, 0) };
    if (u > 0 && !me.third) { me.yaw = turn(me.yaw, V.ry - PI / 2, e(4)); me.pitch = lerp(me.pitch, -.04, e(4)); }
    if (t >= T3) { done = true; me.act = null; hero.visible = false; Object.assign(me, { x: V.x, z: V.z, y: Math.max(0, V.y), vx: 0, vz: 0 }); if (!me.third) me.boom = 0; if (!me.third) { me.yaw = V.ry - PI / 2; me.pitch = -.04; } driveUI(); }
  } else { // getting out
    w = 1 - ease(t / 1.3); const T1 = bus ? .1 : .35, T2 = T1 + .95, T3 = T2 + .55, T4 = T3 + (bus ? 0 : .45), u = (t - T1) / (T2 - T1), Qw = toW(V, A.Q[0], A.Q[1]), Q2 = toW(V, A.Q2[0], A.Q2[1]);
    if (t < T2) {
      const ex = ease(u / .75), ey = ease((u - .15) / .85), stand = [Qw[0], A.gy + .88, Qw[2]], lead = 1 - ease(u / .45), rest = 1 - ease((u - .2) / .45);
      P = { h: [lerp(seat[0], stand[0], ex), lerp(seat[1], stand[1], ey) - .1 * Math.sin(PI * clamp(u, 0, 1)), lerp(seat[2], stand[2], ex)], face: turn(faceFwd, faceOut, ease((u - .2) / .6)), tilt: .3 * Math.sin(PI * clamp(u, 0, 1)), sit: two(lead, rest), lift: two(Math.sin(PI * lead), Math.sin(PI * rest)), reach: two(bus ? 0 : 1.1 * ease(t / .2) * (1 - ease(u * 2)), 0) };
      if (!me.third) me.pitch = lerp(me.pitch, 0, e(3));
    } else if (t < T3) { // a step or two clear of the door
      const k = clamp((t - T2) / (T3 - T2), 0, 1), d = Math.hypot(Q2[0] - Qw[0], Q2[2] - Qw[2]); me.x = lerp(Qw[0], Q2[0], k); me.z = lerp(Qw[2], Q2[2], k); me.y = A.gy;
      v = d / (T3 - T2); if (d > .05) { me.vx = (Q2[0] - Qw[0]) / d * v; me.vz = (Q2[2] - Qw[2]) / d * v; } else v = 0; A.f1 = me.face;
    } else { // and push it shut
      if (!A.shut && !bus) { A.shut = true; doorTo(V, s, 0, 3.2); } const k = (t - T3) / Math.max(T4 - T3, .01);
      P = { h: [Q2[0], A.gy + .88, Q2[2]], face: turn(A.f1 ?? faceOut, faceCar, ease(k / .5) * .6), tilt: 0, sit: [0, 0], lift: [0, 0], reach: two(bus ? 0 : .9 * Math.sin(PI * clamp(k, 0, 1)), 0) };
    }
    if (t >= T4 || (t > T2 && moving)) { done = true; if (!A.shut && !bus) doorTo(V, s, 0, 3.2); me.act = null; park(V); if (P) { me.x = P.h[0]; me.z = P.h[2]; me.face = P.face; } Object.assign(me, { y: A.gy, vx: 0, vz: 0, ground: true }); if (!A.gy) me.safe = [me.x, me.z]; }
  }
  if (P && !done) { me.x = P.h[0]; me.z = P.h[2]; me.cy = P.h[1] + .8; } else { me.y = me.act ? A.gy : me.y; me.cy = lerp(me.cy, me.y + 1.68, e(18)); }
  me.gait ||= {}; gait(me.gait, v, dt, .87); if (done && A.kind === 'in') return;
  if (me.third) { follow(dt, v); if (P && !done) { me.face = P.face; posed(P); } actCam(A, V, w, dt); } else { cam.position.set(me.x, me.cy, me.z); cam.rotation.set(me.pitch, me.yaw, 0); hero.visible = false; }
}
// ---------- ragdolls: a jointed skeleton of particles (Verlet + constraints), shared by anyone who can fall over; a "skin" maps it onto a body ----------
// Joints, standing, feet at 0, facing +z, +x on the body's left: 0 pelvis 1 chest 2 head 3/4 shoulders 5/6 elbows 7/8 hands 9/10 hips 11/12 knees 13/14 ankles 15 belly (keeps the torso from folding flat)
const RAG = (() => {
  const rest = [[0, .92, 0], [0, 1.4, 0], [0, 1.66, 0], [-.265, 1.37, 0], [.265, 1.37, 0], [-.28, 1.1, -.01], [.28, 1.1, -.01], [-.28, .82, 0], [.28, .82, 0], [-.095, .88, 0], [.095, .88, 0], [-.095, .45, .02], [.095, .45, .02], [-.095, .07, 0], [.095, .07, 0], [0, 1.15, .12]];
  const crouch = [[0, .55, -.1], [0, 1, .16], [0, 1.27, .3], [-.265, .98, .16], [.265, .98, .16], [-.29, .72, .28], [.29, .72, .28], [-.24, .52, .36], [.24, .52, .36], [-.095, .52, -.1], [.095, .52, -.1], [-.11, .46, .3], [.11, .46, .3], [-.11, .07, .2], [.11, .07, .2], [0, .8, .12]];
  const rad = [.14, .15, .14, .07, .07, .06, .06, .06, .06, .08, .08, .07, .07, .07, .07, .1], inv = [.25, .25, .6, 1, 1, 1, 1, 1, 1, .8, .8, 1, 1, 1, 1, .25] /* the trunk is heavy and leads; limbs follow */;
  const D = (a, b) => Math.hypot(rest[a][0] - rest[b][0], rest[a][1] - rest[b][1], rest[a][2] - rest[b][2]);
  const bones = [[0, 1], [1, 3], [1, 4], [3, 4], [0, 9], [0, 10], [9, 10], [9, 3], [10, 4], [9, 4], [10, 3], [0, 3], [0, 4], [15, 0], [15, 1], [15, 3], [15, 4], [15, 9], [15, 10], [1, 2], [3, 5], [4, 6], [5, 7], [6, 8], [9, 11], [10, 12], [11, 13], [12, 14]].map(([a, b]) => [a, b, D(a, b), D(a, b)]);
  const limits = [[2, 3, D(2, 3) * .9, D(2, 3) * 1.12], [2, 4, D(2, 4) * .9, D(2, 4) * 1.12], [2, 15, D(2, 15) * .8, D(2, 15) * 1.2], // the neck
    [3, 7, .25, 9], [4, 8, .25, 9], [9, 13, .35, 9], [10, 14, .35, 9], [11, 1, .55, 9], [12, 1, .55, 9], [11, 12, .16, 9], [13, 14, .14, 9], [7, 15, .16, 9], [8, 15, .16, 9], [5, 15, .14, 9], [6, 15, .14, 9]]; // folds, and limbs through each other
  const hinges = [[9, 11, 13, 1], [10, 12, 14, 1], [3, 5, 7, -1], [4, 6, 8, -1]]; // knees only bend forwards, elbows only backwards
  return { rest, crouch, rad, inv, cons: bones.concat(limits), hinges, legs: [11, 12, 13, 14], top: [1, 2, 3, 4] };
})();
const RG = 26, RMU = 1.1, rv1 = new V3(), rv2 = new V3(), rv3 = new V3(), rX = new V3(), rY = new V3(), rZ = new V3(), RH = 1 / 120;
const ragFrame = P => { // the torso's axes: X to the body's left, Y up the spine, Z out of the chest
  rY.subVectors(P[1], P[0]).normalize(); rX.subVectors(P[10], P[9]).add(rv1.subVectors(P[4], P[3])); rX.addScaledVector(rY, -rX.dot(rY)).normalize(); rZ.crossVectors(rX, rY); };
const ragMake = (pts, vel) => ({ p: pts, o: pts.map((p, i) => p.clone().addScaledVector(vel[i], -RH)), t: 0, still: 0, bang: 0 });
const ragTop = (p, o, y) => { const vy = p.y - o.y; p.y = y; o.y = vy < 0 ? y + vy * .05 : y - vy; }; // land on a surface: keep the speed, bounce a little, never launch
const ragSide = (p, o, x, z) => { const nx = x - p.x, nz = z - p.z, l = Math.hypot(nx, nz) || 1, vx = p.x - o.x, vz = p.z - o.z, vn = (vx * nx + vz * nz) / l; p.x = x; p.z = z; o.x = x - vx; o.z = z - vz; if (vn < 0) { o.x += nx / l * vn * 1.2; o.z += nz / l * vn * 1.2; } }; // pushed off a wall: lose the speed into it
const ragCollide = (R, i) => {
  const p = R.p[i], o = R.o[i], r = RAG.rad[i];
  for (const b of near(p.x, p.z)) { if (p.y + r <= b.y0 || p.y - r >= b.y1) continue; const q = pushOut(b, p.x, p.z, r); if (!q) continue; if ((p.y - r > b.y1 - .25 || o.y - r > b.y1 - .05) && pushOut(b, p.x, p.z, 0)) ragTop(p, o, b.y1 + r); else ragSide(p, o, q[0], q[1]); } /* coming down from above means landing on top, never being shoved off the side */
  const hitBy = (bx, by, top, cv) => { if (p.y - r >= top || p.y + r <= by) return; const q = pushOut(bx, p.x, p.z, r); if (!q) return; if (R.ped && p.y < by + .35 && pushOut(bx, p.x, p.z, 0) && Math.hypot(q[0] - p.x, q[1] - p.z) > .3 + r + Math.hypot(cv[0], cv[1]) * .02) { p.y = Math.min(p.y, by - r); o.y = Math.max(o.y, p.y); return; } /* well under the car: its floor holds them down, rather than flinging them out through the side */ if ((p.y > top - .3 || o.y - r > top - .05) && pushOut(bx, p.x, p.z, 0)) { ragTop(p, o, top + r); return; } /* only what is over the roof lands on it; what hangs beside it is pushed off the side */ ragSide(p, o, q[0], q[1]); const vx = (p.x - o.x) / RH, vz = (p.z - o.z) / RH, sp = Math.hypot(cv[0], cv[1]); if (vx * cv[0] + vz * cv[1] < sp * sp * 1.1) { o.x = p.x - cv[0] * 1.1 * RH; o.z = p.z - cv[1] * 1.1 * RH; o.y = Math.min(o.y, p.y - sp * .07 * RH); } }; /* thrown clear, a little faster than whatever hit you */ // a moving vehicle carries you with it
  const low = R.ped ? .35 : 0; /* a car clears someone lying flat rather than ploughing them along */ for (const c of R.cars) if (Math.abs(c.x - p.x) < 7 && Math.abs(c.z - p.z) < 7) hitBy({ x: c.x, z: c.z, w: c.len / 2, d: c.k === 2 ? 1.2 : c.k > 2 ? 1 : .9, c: Math.cos(c.ry), s: Math.sin(c.ry) }, low, SPEC[c.k].h, [Math.cos(c.ry) * c.v, -Math.sin(c.ry) * c.v]);
  for (const V of R.loose) if (Math.abs(V.x - p.x) < 7 && Math.abs(V.z - p.z) < 7) hitBy(boxOf(V), V.y + low, V.y + SPEC[V.k].h, [V.v.x, V.v.z]);
  const g = floorAt(p.x, p.z, p.y + .2); if (p.y - r < g + .003) { /* resting on it counts as touching, so the grip works every pass */ const vy = p.y - o.y; p.y = g + r; if (vy < 0) { o.y = p.y + vy * .05; if (!R.ped && i < 3 && vy < -5 * RH) me.shake = Math.max(me.shake || 0, Math.min(.22, -vy / RH * .012)); if (vy < -6 * RH && i < 3 && T0 - R.bang > .2) { R.bang = T0; const v = Math.min(1.2, -vy / RH / 18) - .3; R.ped ? thudFar(v, Math.hypot(p.x - cam.position.x, p.z - cam.position.z)) : thud(v); } } const hx = p.x - o.x, hz = p.z - o.z, hs = Math.hypot(hx, hz), cut = RMU * RG * RH * RH / 3; if (hs <= cut) { o.x = p.x; o.z = p.z; } else { o.x = p.x - hx * (1 - cut / hs); o.z = p.z - hz * (1 - cut / hs); } if (hs < 3 * RH) { o.x = lerp(o.x, p.x, .04); o.z = lerp(o.z, p.z, .04); } } /* sliding friction: a body on tarmac slows steadily, and soon stops once it is going slowly */
  p.x = clamp(p.x, B0.x0 + 1, B0.x1 - 1); p.z = clamp(p.z, B0.z0 + 1, B0.z1 - 1);
};
const ragMuscle = R => { // reflexes: reach out to break the fall, cover your head while sliding, then go limp
  const P = R.p, O = R.o; ragFrame(P); const vx = (P[0].x - O[0].x) / RH, vy = (P[0].y - O[0].y) / RH, vz = (P[0].z - O[0].z) / RH, sp = Math.hypot(vx, vy, vz);
  const g = floorAt(P[0].x, P[0].z, P[0].y + .2), air = P[0].y - g > .45 && P[1].y - g > .45;
  if (!air && sp < 2) R.musc = Math.max(0, (R.musc ?? 1) - RH * 1.6); const m = R.musc ?? 1; if (m <= 0) return;
  for (const s of [0, 1]) { const sg = s ? 1 : -1, sh = P[3 + s], el = P[5 + s], hd = P[7 + s];
    if (air) { rv1.set(vx * .25, -1 + Math.min(0, vy * .05), vz * .25).addScaledVector(rZ, .6).normalize(); rv2.copy(sh).addScaledVector(rv1, .5).addScaledVector(rX, sg * .08); rv3.copy(sh).addScaledVector(rv1, .26).addScaledVector(rX, sg * .07); } // arms out towards the landing
    else { rv2.copy(P[2]).addScaledVector(rZ, .2).addScaledVector(rX, sg * .1).addScaledVector(rY, -.06); rv3.copy(sh).addScaledVector(rZ, .12).addScaledVector(rY, -.16).addScaledVector(rX, sg * .1); } // hands up round the head
    hd.addScaledVector(rv2.sub(hd).multiplyScalar(.12 * m), 1); el.addScaledVector(rv3.sub(el).multiplyScalar(.05 * m), 1); rv2.add(rv3).multiplyScalar(-1 / 12); for (const i of [0, 1, 15]) P[i].add(rv2); /* the trunk weighs four times a limb, three points of it */ }
  if (air) for (const s of [0, 1]) { const k = P[11 + s]; rv2.copy(P[9 + s]).addScaledVector(rY, -.36).addScaledVector(rZ, .16); k.addScaledVector(rv2.sub(k), .03 * m); } // knees tucked a little
};
const ragStep = (R, dt) => { // move every joint, then hold the skeleton together and out of the world
  const n = Math.max(1, Math.round(dt / RH)), P = R.p, O = R.o, W = RAG.inv, size = R.k || 1, by = V => Math.abs(V.x - P[0].x) < 11 && Math.abs(V.z - P[0].z) < 11; let fast = 0; R.cars = cars.filter(by); R.loose = (me.car ? [me.car, ...loose] : loose).filter(by);
  for (let s = 0; s < n; s++) {
    for (let i = 0; i < P.length; i++) { const p = P[i], o = O[i]; let vx = (p.x - o.x) * .998, vy = (p.y - o.y) * .998, vz = (p.z - o.z) * .998; const sp = Math.hypot(vx, vy, vz), cap = 32 * RH; if (sp > cap) { vx *= cap / sp; vy *= cap / sp; vz *= cap / sp; } o.copy(p); /* nothing in a tumble moves faster than this */ p.x += vx; p.y += vy - RG * RH * RH; p.z += vz; }
    const rise = () => { let a = 0, b = 0; for (let i = 0; i < P.length; i++) { a += (P[i].y - O[i].y) / W[i]; b += 1 / W[i]; } return a / b; }, was = Math.max(rise(), 1.2 * RH);
    ragMuscle(R);
    for (let k = 0; k < 28; k++) { const [a, b] = RAG.cons[k], wa = W[a] / (W[a] + W[b]), wb = 1 - wa; rv1.subVectors(P[b], O[b]).sub(rv2.subVectors(P[a], O[a])).multiplyScalar(.05); O[a].addScaledVector(rv1, -wa); O[b].addScaledVector(rv1, wb); } /* joints are damped, so limbs swing heavily rather than whip */
    for (let it = 0; it < 8; it++) {
      for (const [a, b, lo, hi] of RAG.cons) { const d = rv1.subVectors(P[b], P[a]), l = d.length() || 1e-6, t = l < lo * size ? lo * size : l > hi * size ? hi * size : l; if (t === l) continue; const k = (l - t) / l / (W[a] + W[b]); P[a].addScaledVector(d, W[a] * k); P[b].addScaledVector(d, -W[b] * k); }
      ragFrame(P); for (const [a, k, f, sgn] of RAG.hinges) { // keep the middle joint on its bending side of the limb, and in the limb's plane
        const ax = rv1.subVectors(P[f], P[a]), fw = rv2.crossVectors(ax, rX).normalize(), m = rv3.addVectors(P[a], P[f]).multiplyScalar(.5).sub(P[k]).negate(), side = m.dot(fw) * sgn, lat = m.dot(rX), lim = sgn > 0 ? .06 : .14;
        if (side < 0) { P[k].addScaledVector(fw, -side * sgn * .6); P[a].addScaledVector(fw, side * sgn * .2); P[f].addScaledVector(fw, side * sgn * .2); }
        if (Math.abs(lat) > lim) P[k].addScaledVector(rX, (Math.sign(lat) * lim - lat) * .5);
      }
      for (const i of [11, 12]) { const back = rv1.subVectors(P[i], P[i - 2]).dot(rZ); if (back < -.16) P[i].addScaledVector(rZ, (-.16 - back) * .5); } // a thigh only goes so far behind you
      if (it % 3 === 2 || it === 7) for (let i = 0; i < P.length; i++) ragCollide(R, i);
    }
    const extra = rise() - was; if (extra > 0) for (const o of O) o.y += extra; // the ground can stop a fall but never throw you back up
  }
  for (let i = 0; i < P.length; i++) fast = Math.max(fast, P[i].distanceTo(O[i]) / RH); return fast;
};
// the player's skin: turn joint positions into the figure's pose
const QD = new V3(0, -1, 0), QU = new V3(0, 1, 0), qA = new T.Quaternion(), qB = new T.Quaternion(), mB = new T.Matrix4();
const aim = (g, parentQ, from, to, restDir) => { rv1.subVectors(to, from).normalize().applyQuaternion(qB.copy(parentQ).invert()); g.quaternion.setFromUnitVectors(restDir, rv1); return parentQ.clone().multiply(g.quaternion); };
const heroSkin = P => {
  ragFrame(P); mB.makeBasis(rX, rY, rZ); hero.quaternion.setFromRotationMatrix(mB); hero.position.copy(P[0]).addScaledVector(rY, .03); heroIn.position.y = -.95; torso.quaternion.identity(); const hq = hero.quaternion;
  legs.forEach((l, i) => aim(l.knee, aim(l.hip, hq, P[9 + i], P[11 + i], QD), P[11 + i], P[13 + i], QD));
  arms.forEach((a, i) => aim(a.el, aim(a.sh, hq, P[3 + i], P[5 + i], QD), P[5 + i], P[7 + i], QD)); aim(headG, hq, P[1], P[2], QU);
};
const heroRest = () => { for (const g of [torso, headG, ...legs.flatMap(l => [l.hip, l.knee]), ...arms.flatMap(a => [a.sh, a.el])]) g.rotation.set(0, 0, 0); hero.rotation.set(0, me.face, 0); heroIn.position.y = -.95; };
const heroJoints = () => { // where the figure's joints are right now
  hero.updateMatrixWorld(true); const at = (g, x, y, z) => g.localToWorld(new V3(x, y, z));
  return [at(torso, 0, .06, 0), at(torso, 0, .54, 0), at(headG, 0, .1, 0), at(arms[0].sh, 0, 0, 0), at(arms[1].sh, 0, 0, 0), at(arms[0].el, 0, 0, 0), at(arms[1].el, 0, 0, 0), at(arms[0].el, 0, -.28, 0), at(arms[1].el, 0, -.28, 0), at(legs[0].hip, 0, 0, 0), at(legs[1].hip, 0, 0, 0), at(legs[0].knee, 0, 0, 0), at(legs[1].knee, 0, 0, 0), at(legs[0].knee, 0, -.38, 0), at(legs[1].knee, 0, -.38, 0), at(torso, 0, .29, .12)];
};
const ragPose = (pose, x, y, z, fy, k = 1) => { const c = Math.cos(fy) * k, s = Math.sin(fy) * k; return pose.map(([a, b, d]) => new V3(x + a * c + d * s, y + b * k, z - a * s + d * c)); };
const ragStart = (o = {}) => { // o.v: velocity, o.legs/o.top: extra for the legs or upper body, o.topple: a stumble in this direction
  if (me.rag || me.car || me.act || me.fly) return; const fy = me.third ? me.face : me.yaw + PI, pts = me.third && hero.visible && Math.hypot(hero.position.x - me.x, hero.position.z - me.z) < .6 && Math.abs(hero.position.y - .95 - me.y) < 1 ? heroJoints() /* only if the figure is really where you are */ : ragPose(RAG.rest, me.x, me.y, me.z, fy), v = o.v || [0, 0, 0];
  const vel = pts.map((_, i) => { const k = RAG.legs.includes(i) ? o.legs ?? 1 : 1, u = RAG.top.includes(i) ? 1 : 0; return new V3(v[0] * k + (o.topple ? o.topple[0] * u : 0), v[1], v[2] * k + (o.topple ? o.topple[1] * u : 0)); });
  me.rag = ragMake(pts, vel); me.rag.cp = new V3(me.x, me.cy, me.z); me.rag.boom = me.third ? me.boom : 0; Object.assign(me, { vx: 0, vz: 0, vy: 0 }); if (o.say) say(o.say);
};
const ragEnd = () => { const R = me.rag; if (!R) return; me.rag = null; heroRest(); if (!me.third) hero.visible = false; me.boom = R.boom; me.side = 0; };
function ragdoll(dt) {
  const R = me.rag, P = R.p, e = k => 1 - Math.exp(-dt * k); R.t += dt;
  if (R.up === undefined) {
    const fast = ragStep(R, dt); R.still = fast < .45 ? R.still + dt : 0;
    if (P[0].y < -1.2) { const p = P[0]; ragEnd(); Object.assign(me, { x: p.x, z: p.z, y: p.y, vy: -2, ground: false, cy: p.y + 1.68 }); return; } // into the river: swim for it as usual
    if ((R.still > .8 && R.t > .8) || R.t > 12) { // lie there a moment, then get up
      ragFrame(P); const face = rZ.y < 0, h = face ? rv1.subVectors(P[2], P[0]) : rv1.subVectors(P[0], P[2]), g = Math.max(floorAt(P[0].x, P[0].z, P[0].y + .3), -1);
      me.y = g; const [x, z] = hit(P[0].x, P[0].z); R.up = 0; R.from = P.map(p => p.clone()); R.fy = Math.atan2(h.x, h.z); R.at = [x, g, z];
    }
  } else {
    R.up += dt; const u = R.up / 1.4, [x, g, z] = R.at, A = ragPose(RAG.crouch, x, g, z, R.fy), B = ragPose(RAG.rest, x, g, z, R.fy), k1 = ease(u / .5), k2 = ease((u - .5) / .5);
    P.forEach((p, i) => p.copy(R.from[i]).lerp(A[i], k1).lerp(B[i], k2));
    if (u >= 1) { ragEnd(); Object.assign(me, { x, z, y: g, vx: 0, vz: 0, vy: 0, ground: true, face: R.fy, cy: g + 1.68 }); if (!g) me.safe = [x, z]; return; }
  }
  heroSkin(P); me.x = P[0].x; me.z = P[0].z; me.y = Math.max(0, Math.min(me.y, P[0].y)); hero.visible = true;
  // the camera stays outside, looking at the body; in first person it comes back to your eyes as you stand
  const fp = !me.third, back = fp && R.up !== undefined ? ease((R.up - .7) / .7) : 0, pv = rv2.copy(P[0]).add(rv3.set(0, .5, 0)).lerp(rv3.copy(P[2]).add(rv1.set(0, .08, 0)), back);
  R.cp.lerp(pv, back > 0 ? 1 : e(10)); const sn = Math.sin(me.yaw), cs = Math.cos(me.yaw), sp = Math.sin(me.pitch), cq = Math.cos(me.pitch), want = Math.max(me.zoom, 3.2) * (1 - back);
  const d = reach(R.cp.x, R.cp.y, R.cp.z, sn * cq, -sp, cs * cq, want); R.boom = d < R.boom ? d : lerp(R.boom, d, e(4)); if (back > 0) R.boom = Math.min(R.boom, want);
  cam.position.set(R.cp.x + sn * cq * R.boom, R.cp.y - sp * R.boom, R.cp.z + cs * cq * R.boom); cam.rotation.set(me.pitch, me.yaw, 0); hero.visible = R.boom > .6; me.shake = (me.shake || 0) * Math.exp(-dt * 6); if (!calm && me.shake > .005) for (const k of ['x', 'y', 'z']) cam.position[k] += (Math.random() - .5) * me.shake; /* a hard landing jolts the view */
  if (R.up !== undefined && fp && R.up > 1.35) hero.visible = false;
}
const struckBy = () => { // a vehicle moving into you knocks you flying
  if (me.y > 2) return null; for (const c of cars) { if (c.v < 4 || Math.abs(c.x - me.x) > 8 || Math.abs(c.z - me.z) > 8) continue; if (pushOut({ x: c.x, z: c.z, w: c.len / 2, d: c.k === 2 ? 1.2 : c.k > 2 ? 1 : .9, c: Math.cos(c.ry), s: Math.sin(c.ry) }, me.x, me.z, .42)) return [Math.cos(c.ry) * c.v, -Math.sin(c.ry) * c.v]; }
  for (const V of loose) { const sp = Math.hypot(V.v.x, V.v.z); if (sp < 4 || Math.abs(V.y - me.y) > 1.5 || Math.abs(V.x - me.x) > 9 || Math.abs(V.z - me.z) > 9) continue; if (pushOut(boxOf(V), me.x, me.z, .42)) return [V.v.x, V.v.z]; } return null;
};
const knocked = v => { const s = Math.hypot(v[0], v[1]); ragStart({ v: [v[0], 1.3 + s * .06, v[1]], legs: 1.35, say: s > 12 ? 'Ouch!' : '' }); };
const bail = () => { // throw yourself out of a moving vehicle
  const V = me.car; if (!V) return; const vel = V.v.clone(); if (!getOut(true)) return; const dx = me.x - V.x, dz = me.z - V.z, d = Math.hypot(dx, dz) || 1;
  me.third || (me.face = me.yaw + PI); ragStart({ v: [vel.x * .9 + dx / d * 1.6, 1, vel.z * .9 + dz / d * 1.6], legs: 1 });
};
// ---------- the same ragdoll for everyone else: people are drawn as instanced parts, so their skin writes matrices instead of turning groups ----------
const PED = { knock: 4, react: [.15, .75], leap: 7, lie: [1.2, 3.6], rise: 1.7 }; // speed that knocks you off your feet, seconds to notice a car, how fast they can jump aside, how long they lie there, how long getting up takes
const pq0 = new T.Quaternion(), pq1 = new T.Quaternion(), pq2 = new T.Quaternion(), pv0 = new V3(), pv1 = new V3(), pv2 = new V3(), pvS = new V3();
const pedBase = p => { const g = p.g; M0.makeRotationY(p.ry).scale(tmp.set(p.h, p.h, p.h)).setPosition(p.x, (p.y || 0) + (g.pel - .86) * p.h, p.z); if (g.r > .3) M0.multiply(M1.makeRotationX(g.r * g.amp * .14)); return M0; };
const pedJoints = p => { // where a walking person's joints are right now
  const m = pedBase(p).clone(), at = (x, y, z, k = m) => new V3(x, y, z).applyMatrix4(k), P = [[0, .92, 0], [0, 1.4, 0], [0, 1.66, 0]].map(q => at(...q)), th = p.g.legs.map(f => legIK(.43, .41, f.reach, p.g.pel - f.y)); P[15] = at(0, 1.15, .12);
  for (const s of [0, 1]) { const g = s ? 1 : -1, A = m.clone().multiply(M1.makeRotationX((th[s][0] - th[1 - s][0]) * .45).setPosition(g * .27, 1.41, 0)), L = m.clone().multiply(M1.makeRotationX(-th[s][0]).setPosition(g * .09, .86, 0)); P[3 + s] = at(0, 0, 0, A); P[5 + s] = at(0, -.28, 0, A); P[7 + s] = at(0, -.55, 0, A); P[9 + s] = at(0, 0, 0, L); P[11 + s] = at(0, -.43, 0, L); L.multiply(M1.makeRotationX(th[s][1]).setPosition(0, -.43, 0)); P[13 + s] = at(0, -.38, 0, L); }
  return P;
};
const pedAim = (parent, a, b, rest, out) => { pv0.subVectors(b, a).normalize().applyQuaternion(out.copy(parent).invert()); out.setFromUnitVectors(rest, pv0); return out.premultiply(parent); };
const pedSkin = (p, i) => {
  const P = p.rag.p, k = p.h, S = pvS.set(k, k, k); ragFrame(P); mB.makeBasis(rX, rY, rZ); pq0.setFromRotationMatrix(mB); M0.compose(pv1.copy(P[0]).addScaledVector(rY, -.92 * k), pq0, S); pm.b.setMatrixAt(i, M0);
  pedAim(pq0, P[1], P[2], QU, pq1); M2.compose(pv1.set(0, 1.46, 0).applyMatrix4(M0), pq1, S).multiply(M1.makeTranslation(0, -1.46, 0)); pm.h.setMatrixAt(i, M2); pm.r.setMatrixAt(i, M2); // the head turns about the neck
  for (const s of [0, 1]) { const g = s ? 1 : -1, j = i * 2 + s; for (const [up, low, a, x, y, len] of [['l', 'k', 9, .09, .86, .43], ['a', 'f', 3, .27, 1.41, .28]]) {
    pedAim(pq0, P[a + s], P[a + 2 + s], QD, pq1); pm[up].setMatrixAt(j, M2.compose(pv1.set(g * x, y, 0).applyMatrix4(M0), pq1, S)); pedAim(pq1, P[a + 2 + s], P[a + 4 + s], QD, pq2); pm[low].setMatrixAt(j, M2.compose(pv2.set(0, -len, 0).applyMatrix4(M2), pq2, S));
  } }
};
const pedHit = p => { // is something driving into this person, rather than brushing past?
  const hit = (b, vx, vz) => { const v = Math.hypot(vx, vz); if (v < PED.knock) return null; const q = pushOut(b, p.x, p.z, .35); if (!q) return null; const nx = q[0] - p.x, nz = q[1] - p.z, l = Math.hypot(nx, nz) || 1; return (vx * nx + vz * nz) / l > 2.5 ? [vx, vz] : null; };
  for (const V of me.car ? [me.car, ...loose] : loose) if (Math.abs(V.x - p.x) < 9 && Math.abs(V.z - p.z) < 9 && Math.abs(V.y - (p.y || 0)) < 1.3) { const v = hit(boxOf(V), V.v.x, V.v.z); if (v) { v.by = V; return v; } }
  for (const c of cars) if (c.v >= PED.knock && Math.abs(c.x - p.x) < 9 && Math.abs(c.z - p.z) < 9 && !(p.y > 1)) { const v = hit(boxOf(c), Math.cos(c.ry) * c.v, -Math.sin(c.ry) * c.v); if (v) return v; } return null;
};
const thudFar = (v, d) => { const g = (2 + v * 5) / (1 + d * .12); if (g > .15) thud((g - 2) / 5); }; // a thud that fades with distance
const pedFall = (p, v) => { // same launch as yours: swept off at the legs
  const s = Math.hypot(v[0], v[1]), pts = p.rag ? p.rag.p.map(q => q.clone()) : pedJoints(p), up = 1.3 + s * .06; p.rag = ragMake(pts, pts.map((_, i) => { const k = RAG.legs.includes(i) ? 1.35 : 1; return new V3(v[0] * k, up, v[1] * k); }));
  Object.assign(p.rag, { ped: true, k: p.h, lie: PED.lie[0] + Math.random() * (PED.lie[1] - PED.lie[0]) }); p.flee = p.sp = p.va = 0; p.alarm = null; thudFar(Math.min(1, s / 18), Math.hypot(p.x - cam.position.x, p.z - cam.position.z));
  if (v.by) { v.by.v.multiplyScalar(1 - .05 / SPEC[v.by.k].m); if (v.by === me.car) me.shake = Math.max(me.shake || 0, Math.min(.2, s * .01)); }
};
const pedRag = (p, i, dt) => { // tumble, lie there, get up and carry on
  let R = p.rag, P = R.p; R.t += dt; const back = () => { p.rag = null; dropPed(p, 130); p.y = p.va = p.sp = 0; };
  if (farOff(p.x, p.z) > 300) { back(); return false; }
  if (R.up !== undefined) { const v = pedHit(p); if (v) { pedFall(p, v); R = p.rag; P = R.p; } } // knocked down again
  if (R.up === undefined) {
    const stir = !R.rest || (me.car ? [me.car, ...loose] : loose).concat(cars).some(V => Math.abs(V.x - p.x) < 6 && Math.abs(V.z - p.z) < 6 && (V.v.lengthSq ? V.v.lengthSq() : V.v * V.v) > .3); // once settled, only a vehicle nearby needs the physics again
    if (stir) { const fast = ragStep(R, dt); R.still = fast < .45 ? R.still + dt : 0; R.rest = R.still > .5; } else R.still += dt;
    if (P[0].y < -2.6) { if (!R.wet) { R.wet = true; const d = Math.hypot(p.x - cam.position.x, p.z - cam.position.z); if (d < 120) { plop(.5 / (1 + d * .05)); fling(P[0].x, -2.9, P[0].z, 16, ['#dff2f8', '#9fd0e0'], 5, .1, 1); } } if (P[0].y < -5) { back(); return false; } } // into the river, and turns up somewhere else in town
    p.x = P[0].x; p.z = P[0].z; p.y = Math.max(0, P[0].y - .3);
    if (R.still > R.lie || R.t > 12) {
      const g = floorAt(p.x, p.z, P[0].y + .3); if (g > 2.5 || g < -1) { if (R.t > 12 && unseen(p.x, p.z)) { back(); return false; } } // stuck on a roof: stay there until nobody is looking
      else { let x = p.x, z = p.z; for (let n = 0; n < 3; n++) for (const b of near(x, z)) if (b.y1 > g + .4 && b.y0 < g + 1.6) { const q = pushOut(b, x, z, .3); if (q) [x, z] = q; }
        if (R.t > 8) for (const V of [...(me.car ? [me.car] : []), ...loose, ...cars]) if (Math.abs(V.x - x) < 9 && Math.abs(V.z - z) < 9) { const q = pushOut(boxOf(V), x, z, .55); if (q) [x, z] = q; } // a car has stopped on top of them: crawl out from under it
        if (Math.hypot(x - p.x, z - p.z) < 2.5 && [...(me.car ? [me.car] : []), ...loose, ...cars].every(V => Math.abs(V.x - x) > 9 || Math.abs(V.z - z) > 9 || !pushOut(boxOf(V), x, z, .5))) { // nobody stands up through a car
          ragFrame(P); const h = rZ.y < 0 ? pv1.subVectors(P[2], P[0]) : pv1.subVectors(P[0], P[2]); R.up = 0; R.from = P.map(q => q.clone()); R.fy = Math.atan2(h.x, h.z); R.at = [x, g, z]; } }
    }
  } else {
    R.up += dt; const u = R.up / PED.rise, [x, g, z] = R.at, A = ragPose(RAG.crouch, x, g, z, R.fy, p.h), B = ragPose(RAG.rest, x, g, z, R.fy, p.h), k1 = ease(u / .5), k2 = ease((u - .5) / .5); P.forEach((q, n) => q.copy(R.from[n]).lerp(A[n], k1).lerp(B[n], k2)); p.x = P[0].x; p.z = P[0].z; p.y = g;
    if (u >= 1) { Object.assign(p, { rag: null, x, z, y: g, ry: R.fy, sp: 0, va: 0, vy: 0, chk: 0, ox: undefined, jam: 0, g: {} }); return false; }
  }
  pedSkin(p, i); return true;
};
function drive(dt) {
  const V = me.car, K = SPEC[V.k], e = k => 1 - Math.exp(-dt * k), go1 = clamp((keys.KeyW || keys.ArrowUp ? 1 : 0) - (keys.KeyS || keys.ArrowDown ? 1 : 0) - stick.y * 1.2, -1, 1), steer = clamp((keys.KeyA || keys.ArrowLeft ? 1 : 0) - (keys.KeyD || keys.ArrowRight ? 1 : 0) - stick.x, -1, 1), r0 = V.ry;
  const under = physics(V, dt, { go: go1, steer, hand: !!keys.Space }), v = Math.abs(V.f); Object.assign(me, { x: V.x, z: V.z, y: Math.max(0, V.y), vx: V.v.x, vz: V.v.z });
  if (under) { const q = go(...V.dryAt); splash(V); me.car = null; driveUI(); engine(0, 0, 0); scrap(V); say('Straight in the river!'); Object.assign(me, { x: q[0], z: q[1], y: 0, vx: 0, vy: 0, vz: 0, cy: 1.68, boom: 0, ground: true, safe: [q[0], q[1]] }); me.yaw = Math.atan2(me.x - V.x, me.z - V.z); me.face = me.yaw + PI; me.pitch = -.1; return; }
  if (V.wheels === 0 && V.y > .25) { me.jump ||= { x: V.x, z: V.z, t: 0 }; me.jump.t += dt; } else if (me.jump && V.wheels > 1) { const j = me.jump, far = Math.hypot(V.x - j.x, V.z - j.z); if (j.t > .55 && far > 6) say('Jump: ' + Math.round(far) + ' m, ' + j.t.toFixed(1) + ' s'); me.jump = null; }
  if ((V.U.y < .45 || V.wheels < 3) && V.v.length() < 1 && V.w.length() < 1) { V.bad += dt; if (V.bad > 1.8) { const q = V.wet ? V.dryAt : [V.x, V.z]; upright(V, q[0], q[1]); say('Back on your wheels'); } } else V.bad = 0;
  engine(v, V.hp > 0 ? Math.abs(go1) : 0, V.wheels > 1 ? V.slip : 0); V.glow.visible = U.night.value > .01 && !V.broken[0]; V.lights.forEach((o, i) => o.visible = !V.broken[i]); if (V.dash) { V.dash.visible = !me.third; V.dash.wheel.rotation.z = V.st * 1.9; }
  me.shake = (me.shake || 0) * Math.exp(-dt * 6); const idle = T0 - (me.looked ?? -9) > 1.1, back = V.ry - PI / 2; hero.visible = false;
  if (!me.third) { me.yaw += Math.atan2(Math.sin(V.ry - r0), Math.cos(V.ry - r0)); if (idle && v > 1) { me.yaw = turn(me.yaw, back, e(3)); me.pitch = lerp(me.pitch, -.04, e(2)); } const [ex, ey, ez] = K.eye; cam.position.set(ex, ey - K.cg, ez).applyQuaternion(V.q).add(V.p); cam.rotation.set(me.pitch, me.yaw, 0); cam.quaternion.premultiply(qt.copy(V.q).multiply(qu.setFromAxisAngle(UP, -V.ry))); }
  else {
    if (idle && v > 1) { const rev = V.f < -2 && V.stun <= 0; me.yaw = turn(me.yaw, rev ? back + PI : back, e(rev ? 1.6 : V.wheels ? 3.2 : 1)); me.pitch = lerp(me.pitch, -.16, e(2)); }
    const sn = Math.sin(me.yaw), cs = Math.cos(me.yaw), sp = Math.sin(me.pitch), cq = Math.cos(me.pitch); V.camY = lerp(V.camY ?? V.y, V.y, e(9)); const y = Math.max(.4, V.camY + K.h + .55), d = reach(V.x, y, V.z, sn * cq, -sp, cs * cq, (V.len * .9 + 2.6) * (cam.aspect < 1 ? 1.4 : 1) * me.zoom / 3.6); me.boom = d < me.boom ? d : lerp(me.boom, d, e(5));
    cam.position.set(V.x + sn * cq * me.boom, y - sp * me.boom, V.z + cs * cq * me.boom); cam.rotation.set(me.pitch, me.yaw, 0);
  }
  if (!calm && me.shake > .005) for (const a of ['x', 'y', 'z']) cam.position[a] += (Math.random() - .5) * me.shake;
  const fov = (cam.aspect < 1 ? 82 : 70) + (calm ? 0 : Math.min(V.k > 2 ? 24 : 15, v * .45)); if (Math.abs(cam.fov - fov) > .05) { cam.fov = lerp(cam.fov, fov, e(4)); cam.updateProjectionMatrix(); }
  if (frames % 4 === 0) { $('mph').textContent = Math.round(V.v.length() * 2.237); $('hp').style.width = V.hp + '%'; $('hp').style.background = V.hp > 45 ? '' : '#c9222a'; }
}
// people leap out of the way of anything on the loose
const dodge = (p, dt) => {
  for (const V of me.car ? [me.car, ...loose] : loose) {
    const rx = p.x - V.x, rz = p.z - V.z; if (Math.abs(rx) > 95 || Math.abs(rz) > 95 || V.y > 2.2) continue; const v = Math.hypot(V.v.x, V.v.z), b = boxOf(V); if (V.U.y < .8) b.d = Math.max(b.d, SPEC[V.k].h * .7);
    if (v > 2) { const fx = V.v.x / v, fz = V.v.z / v, u = rx * fx + rz * fz, w = rz * fx - rx * fz, wide = Math.abs(V.f) > v * .9 && V.U.y > .8 ? b.d : V.len / 2; if (u > -V.len / 2 && u < V.len / 2 + v * 1.1 + 1 && Math.abs(w) < wide + 1.2) { if (!p.alarm || T0 - p.alarm.seen > 1.5) p.alarm = { at: T0 + (p.flee > 0 ? .1 : PED.react[0] + Math.random() * (PED.react[1] - PED.react[0])) }; p.alarm.seen = T0; const s = w >= 0 ? 1 : -1; const run = clamp((wide + 1.2 - Math.abs(w)) / Math.max(.05, (u - V.len / 2) / v) * 1.5, 4.5, PED.leap); if (T0 >= p.alarm.at) { /* it takes a moment to notice */ p.x -= fz * s * run * dt; p.z += fx * s * run * dt; p.ry = Math.atan2(-fz * s, fx * s); p.walk = 1; p.ph += dt * 14; p.flee = Math.max(p.flee || 0, 2); } } }
    const q = pushOut(b, p.x, p.z, .35); if (q) { p.x = q[0]; p.z = q[1]; p.flee = 2; }
  }
};

// ---------- sound (made in the browser) ----------
let ac, out, hush, quiet = false;
const sound = () => { if (ac) return; try { ac = new (self.AudioContext || self.webkitAudioContext)(); out = ac.createGain(); out.gain.value = quiet ? 0 : .5; out.connect(ac.destination); hush = ac.createBuffer(1, ac.sampleRate * 4, ac.sampleRate); const d = hush.getChannelData(0); let b = 0; for (let i = 0; i < d.length; i++) { b = b * .97 + (Math.random() * 2 - 1) * .06; d[i] = b * Math.min(1, i / 9000, (d.length - i) / 9000); } const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = hush; s.loop = true; f.type = 'lowpass'; f.frequency.value = 420; g.gain.value = .3; s.connect(f).connect(g).connect(out); s.start(); } catch (e) { ac = null; } };
const step = v => { if (!ac) return; const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(), t = ac.currentTime; s.buffer = hush; f.type = 'bandpass'; f.frequency.value = 420 + Math.random() * 260; g.gain.setValueAtTime(v * 1.4, t); g.gain.exponentialRampToValueAtTime(.001, t + .11); s.connect(f).connect(g).connect(out); s.start(t, 1 + Math.random()); s.stop(t + .12); };
const honk = d => { if (!ac) return; const t = ac.currentTime; for (const q of [392, 494]) { const o = ac.createOscillator(), g = ac.createGain(); o.type = 'triangle'; o.frequency.value = q; g.gain.setValueAtTime(.12 / (1 + d * .1), t); g.gain.setValueAtTime(.0001, t + .28); o.connect(g).connect(out); o.start(t); o.stop(t + .3); } };

let motor; // engine note and tyre squeal
const engine = (v, gas, slip) => {
  if (!ac) return; const t = ac.currentTime;
  if (!motor) { if (!v && !gas) return; const o = ac.createOscillator(), o2 = ac.createOscillator(), f = ac.createBiquadFilter(), g = ac.createGain(), s = ac.createBufferSource(), sf = ac.createBiquadFilter(), sg = ac.createGain(); o.type = 'sawtooth'; o2.type = 'square'; f.type = 'lowpass'; g.gain.value = sg.gain.value = 0; o.connect(f); o2.connect(f); f.connect(g).connect(out); s.buffer = hush; s.loop = true; sf.type = 'bandpass'; sf.frequency.value = 1500; sf.Q.value = 5; s.connect(sf).connect(sg).connect(out); o.start(); o2.start(); s.start(); motor = { o, o2, f, g, sg }; }
  const on = !!me.car, k = me.car?.k || 0, G1 = k > 2 ? 13 : 7.5, rev = .25 + .75 * (v % G1) / G1 * (v > G1 ? .7 : 1) + (v > G1 ? .2 : 0), hz = [44, 38, 30, 66, 58, 62, 70, 82][k] * (1 + rev * 1.5);
  motor.o.frequency.setTargetAtTime(hz, t, .07); motor.o2.frequency.setTargetAtTime(hz / 2, t, .07); motor.f.frequency.setTargetAtTime((k > 2 ? 420 : 240) + gas * (k > 2 ? 900 : 420) + v * 14, t, .08); motor.g.gain.setTargetAtTime(on ? .07 + gas * .06 : 0, t, .08); motor.sg.gain.setTargetAtTime(on && slip > 2.2 ? Math.min(2.2, slip * .3) : 0, t, .05);
};
const burst = (v, type, f0, f1, len, rate = 1) => { if (!ac) return; const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(), t = ac.currentTime; s.buffer = hush; s.playbackRate.value = rate; f.type = type; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + len); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.001, t + len); s.connect(f).connect(g).connect(out); s.start(t, 1 + Math.random()); s.stop(t + len + .02); };
const smash = v => burst(v * 14, 'highpass', 2200, 1600, .7, 2.5), plop = v => burst(v * 6, 'lowpass', 2600, 240, 1.3);
const thud = v => { if (!ac) return; const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(), t = ac.currentTime; s.buffer = hush; f.type = 'lowpass'; f.frequency.value = 900; g.gain.setValueAtTime(2 + v * 5, t); g.gain.exponentialRampToValueAtTime(.001, t + .35); s.connect(f).connect(g).connect(out); s.start(t, 1 + Math.random()); s.stop(t + .36); };
const alarm = () => { if (!ac) return; const t = ac.currentTime, o = ac.createOscillator(), g = ac.createGain(); o.type = 'square'; g.gain.value = 0; for (let i = 0; i < 14; i++) { o.frequency.setValueAtTime(i % 2 ? 640 : 860, t + i * .4); g.gain.setValueAtTime(.035, t + i * .4); g.gain.setValueAtTime(0, t + i * .4 + .3); } o.connect(g).connect(out); o.start(t); o.stop(t + 5.7); };

// ---------- map ----------
const MS = 1.5, mapC = document.createElement('canvas'); mapC.width = M.W * MS; mapC.height = M.H * MS; const mx = x => x / K + M.CX, mz = z => z / K + M.CY;
const drawMap = () => {
  const g = mapC.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.scale(MS / K, MS / K); g.translate(-X(0), -Z(0)); g.lineJoin = g.lineCap = 'round';
  const fill = (p, c) => { g.fillStyle = c; g.beginPath(); p.forEach(q => g.lineTo(q[0], q[1])); g.closePath(); g.fill(); }, line = (p, w, c) => { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); p.forEach(q => g.lineTo(q[0], q[1])); g.stroke(); };
  g.fillStyle = '#1f4f78'; g.fillRect(-4000, -4000, 8000, 8000); lands.forEach(p => { fill(p, '#6f9440'); line([...p, p[0]], 3, '#c9a97a'); });
  fill(W2(M.paving.centre), '#9a948a'); for (const k of ['docks', 'industry', 'south']) fill(W2(M.paving[k]), '#867d70'); fill(W2(M.paving.old), '#a39783'); parks.forEach(p => fill(p, '#5a8a30')); paths.forEach(p => line(p, 3, '#d0b98c')); lakes.forEach(p => fill(p, '#2d6b99'));
  for (const [x, y, w, h, r] of M.pitches) { g.save(); g.translate(X(x), Z(y)); g.rotate(r); g.strokeStyle = '#e6efd0'; g.lineWidth = 2; g.strokeRect(-w * K / 2, -h * K / 2, w * K, h * K); g.restore(); }
  for (const t of trees) { if (t.ob?.del) continue; const e = t.m.elements; g.fillStyle = '#2f5f2a'; g.beginPath(); g.arc(e[12], e[14], 4.2, 0, 7); g.fill(); }
  for (const c of [4, 3, 2, 1]) for (const e of G.edges) if (e.c === c) line(e.p, e.hw * 2 + 6, '#4a4a4e'); for (const c of [4, 3, 2, 1]) for (const e of G.edges) if (e.c === c) line(e.p, e.hw * 2 + 1, ['', '#e2e0da', '#c9c7c2', '#b3b1ad', '#e6d9bc'][c]);
  for (const b of bl) { const e = b.m.elements; if (b.s[2] > 1 || b.ob?.del) continue; const w = [e[0] / 2, e[2] / 2], d = [e[8] / 2, e[10] / 2]; fill([[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => [e[12] + w[0] * i + d[0] * j, e[14] + w[1] * i + d[1] * j]), b.s[0] === 7 ? '#8e4534' : b.s[0] === 2 ? '#5d4742' : b.s[0] === 6 ? '#6f7478' : '#3d3f46'); }
  for (const r of RAMPS) if (r !== RAMPS[1] && !r.gone) { const p = (u, v) => loc(r.x, r.z, r.ry, u, v), q = r.l + 11; fill([p(-7, -11), p(q, 0), p(-7, 11)], '#f2c11d'); line([p(-7, -11), p(q, 0), p(-7, 11), p(-7, -11)], 2, '#1b1b1d'); }
  rails.forEach(r => { line(r, 9, '#3a2c22'); g.setLineDash([3, 6]); line(r, 6, '#c08a4a'); g.setLineDash([]); });
}; drawMap();
const arrow = (g, x, y, s) => { g.save(); g.translate(x, y); g.rotate(-me.yaw); g.beginPath(); g.moveTo(0, -s); g.lineTo(s * .7, s * .8); g.lineTo(0, s * .4); g.lineTo(-s * .7, s * .8); g.closePath(); g.fillStyle = '#e0252d'; g.strokeStyle = '#fff'; g.lineWidth = s * .25; g.stroke(); g.fill(); g.restore(); };
const mg = $('mc').getContext('2d'), bg = $('bigc').getContext('2d'); $('bigc').width = mapC.width; $('bigc').height = mapC.height;
const mini = () => { const w = 240 / K * MS, k = 336 / 240; mg.fillStyle = '#1f4f78'; mg.fillRect(0, 0, 336, 336); mg.drawImage(mapC, mx(me.x) * MS - w / 2, mz(me.z) * MS - w / 2, w, w, 0, 0, 336, 336); mg.fillStyle = '#ffd23d'; for (const c of cars) mg.fillRect((c.x - me.x) * k + 165, (c.z - me.z) * k + 165, 6, 6); arrow(mg, 168, 168, 17); };
const go = (x, z) => { let best = 1e9, q; for (const e of footways) for (let s = 2; s < e.len; s += 5) { const p = G.lane(e, 0, s, wOff(e)), d = (p[0] - x) ** 2 + (p[1] - z) ** 2; if (d < best && (at(p[0], p[1]) & LAND) && near(p[0], p[1]).every(b => !pushOut(b, p[0], p[1], .5))) { best = d; q = p; } } return q; };
for (const p of PLACES) { const b = document.createElement('button'); b.textContent = p.n; b.style.left = clamp(p.lx / M.W * 100, 13, 86) + '%'; b.style.top = p.ly / M.H * 100 + '%'; b.onclick = () => { map(false); jumpTo(() => { me.fly = false; const q = go(...p.go); me.x = q[0]; me.z = q[1]; me.yaw = Math.atan2(me.x - p.x, me.z - p.z); me.pitch = .05; me.y = 0; flyUI(); }); }; $('mapbox').append(b); }
const map = v => { if (!me.on) return; $('map').hidden = !v; if (v) { document.exitPointerLock?.(); for (const k in keys) keys[k] = false; bg.drawImage(mapC, 0, 0); arrow(bg, mx(me.x) * MS, mz(me.z) * MS, 24); $('mapx').focus(); } else document.activeElement?.blur(); };

// ---------- input ----------
const grab = () => { try { const p = $('view').requestPointerLock?.(); p?.catch?.(() => { }); } catch (e) { } };
const flyUI = () => { $('bfly').textContent = me.fly ? 'Walk' : 'Fly'; $('bfly').setAttribute('aria-pressed', me.fly); };
const fly = () => { if (me.car) return say('Get out first'); me.fly = !me.fly; if (me.fly) { me.y += 1; me.vy = 6; say(isTouch ? 'Flying: look up and push forward' : 'Flying: Space up, C down'); } flyUI(); };
const mute = () => { quiet = !quiet; if (out) out.gain.value = quiet ? 0 : .5; $('bsnd').textContent = quiet ? 'Sound off' : 'Sound on'; $('bsnd').setAttribute('aria-pressed', !quiet); };
const jump = () => { if (me.ground && !me.fly && !me.car) { me.vy = 7.2; me.ground = false; } };
const start = () => { me.on = true; $('intro').hidden = true; $('hud').hidden = false; $('touch').hidden = !isTouch; sound(); document.activeElement?.blur(); cam.near = .15; if (!isTouch) grab(); say('Welcome to Riverview'); };
$('go').onclick = start;
addEventListener('keydown', e => { if (ed.on) return; if (!me.on || e.ctrlKey && e.code !== 'ControlLeft' || e.metaKey) return; if (!$('map').hidden) { if (e.code === 'Escape' || e.code === 'KeyM') map(false); return; } if (e.target.id === 'time' && /Arrow/.test(e.code)) return; if (e.target.tagName === 'BUTTON' && (e.code === 'Space' || e.code === 'Enter')) return;
  keys[e.code] = true; if (/Space|Arrow/.test(e.code)) e.preventDefault(); if (e.repeat && !/Bracket/.test(e.code)) return;
  if (e.code === 'Space') jump(); if (e.code === 'KeyE') doUse(); if (e.code === 'KeyM') map(true); if (e.code === 'KeyF') fly(); if (e.code === 'KeyV') person(); if (e.code === 'KeyB') { ed.open(); return; } if (e.code === 'KeyH' && me.car) honk(0); if (e.code === 'BracketLeft') hour = (hour + 23.75) % 24; if (e.code === 'BracketRight') hour = (hour + .25) % 24; });
addEventListener('keyup', e => keys[e.code] = false); addEventListener('blur', () => { for (const k in keys) keys[k] = false; });
const look = (dx, dy, s) => { me.looked = T0; me.yaw -= dx * s; me.pitch = clamp(me.pitch - dy * s, -1.5, 1.5); };
document.addEventListener('pointerlockchange', () => { me.lock = document.pointerLockElement === $('view'); });
document.addEventListener('mousemove', e => { if (me.lock && Math.abs(e.movementX) < 400) look(e.movementX, e.movementY, .0021); });
$('view').addEventListener('wheel', e => { if (!me.on || !me.third) return; e.preventDefault(); me.zoom = clamp(me.zoom * Math.exp(clamp(e.deltaY, -120, 120) * .0015), 1.8, 9); }, { passive: false });
const ptr = {}; // dragging works when the mouse cannot be captured, and on touch screens
$('view').addEventListener('pointerdown', e => { if (!me.on) return; document.activeElement?.blur(); try { $('view').setPointerCapture(e.pointerId); } catch (_) { } ptr[e.pointerId] = { x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, move: e.pointerType === 'touch' && e.clientX < innerWidth * .45 }; if (e.pointerType === 'touch') $('touch').hidden = false; else if (!me.lock) grab(); });
$('view').addEventListener('pointermove', e => { const p = ptr[e.pointerId]; if (!p || me.lock) return; if (p.move) { const a = (e.clientX - p.sx) / 52, b = (e.clientY - p.sy) / 52, L = Math.max(1, Math.hypot(a, b)); stick.x = a / L; stick.y = b / L; $('nub').style.transform = `translate(${stick.x * 34}px,${stick.y * 34}px)`; } else look(e.clientX - p.x, e.clientY - p.y, .0045); p.x = e.clientX; p.y = e.clientY; });
for (const n of ['pointerup', 'pointercancel']) $('view').addEventListener(n, e => { if (ptr[e.pointerId]?.move) { stick.x = stick.y = 0; $('nub').style.transform = ''; } delete ptr[e.pointerId]; });
$('time').oninput = e => { hour = +e.target.value % 24; }; $('time').onchange = e => e.target.blur();
$('bmap').onclick = $('mini').onclick = () => map(true); $('mapx').onclick = () => map(false); $('bview').onclick = e => { person(); e.target.blur(); }; $('bfly').onclick = e => { fly(); e.target.blur(); }; $('bsnd').onclick = e => { mute(); e.target.blur(); }; $('hint').onclick = e => { doUse(); e.target.blur(); }; $('jump').onpointerdown = () => { if (me.car) keys.Space = true; else jump(); }; for (const n of ['pointerup', 'pointercancel', 'pointerleave']) $('jump').addEventListener(n, () => keys.Space = false);
if (isTouch) $('keys').innerHTML = '<dt>Left thumb</dt><dd>Walk, push further to run</dd><dt>Right thumb</dt><dd>Look around</dd><dt>Cars</dt><dd>Walk up and tap to steal one</dd><dt>Map</dt><dd>Travel between the sights</dd><dt>Third person</dt><dd>See yourself walking</dd><dt>Fly</dt><dd>Soar over the rooftops</dd>';


// ---------- editor (editor.js) ----------
const ed = cityEditor({ T, V3, $, C, scene, cam, gl, objs, tiles, solid, unsolid, hash, near, pushOut, at, DRIVE, B0, lamps, lamps0, pools, glowG, glowN, SPARE, glows, clocks, heads, headI, lists: [trees, lamps, benches, bins, rail, phones, posts, shelters, parked, bl], RAMPS, me, hero, keys, say, person, drawMap, mat4, isTouch,
  open() { document.exitPointerLock?.(); for (const k in keys) keys[k] = false; stick.x = stick.y = 0; map(false); engine(0, 0, 0); $('hud').hidden = true; $('hint').hidden = true; hintWas = ''; if (!me.car && !me.act && !me.rag) { hero.visible = true; hero.position.set(me.x, me.y + .95, me.z); hero.rotation.set(0, me.third ? me.face : me.yaw + PI, 0); } },
  close() { $('hud').hidden = false; for (const k in keys) keys[k] = false; if (!me.third && !me.act && !me.rag) hero.visible = false; drawMap(); if (!me.car && !me.fly && me.y < 3 && near(me.x, me.z).some(b => b.y0 < me.y + 1.6 && b.y1 > me.y + .45 && pushOut(b, me.x, me.z, .2))) { const q = go(me.x, me.z); if (q) { me.x = q[0]; me.z = q[1]; me.y = 0; } } } });
$('bed').onclick = e => { e.target.blur(); ed.open(); };

// ---------- main loop ----------
const size = () => { gl.setSize(innerWidth, innerHeight, false); cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix(); glowM.uniforms.H.value = innerHeight * ratio * .9; }; addEventListener('resize', size); size();
let last = performance.now(), T0 = 0, frames = 0, slow = 0, here = '', hintWas, shot = false;
const LX = X(700), LZ = Z(440);
function tick(dt) {
  const still = ed.on && ed.frozen; T0 += dt; U.time.value = T0; if (!ed.on) { moveDoors(dt); hour = (hour + dt / 55) % 24; } light(); if (!still) { paintSignals(T0); moveCars(dt, T0); moveTrains(dt); }
  if (ed.on) { ed.tick(dt); focus.x = cam.position.x; focus.z = cam.position.z; }
  else if (me.on && !shot) {
    if (me.act) act(dt); else if (me.rag) ragdoll(dt); else if (me.car) drive(dt); else walk(dt); wrecks(dt); focus.x = me.x; focus.z = me.z;
    if (frames % 6 === 0) { mini(); const u = fade ? null : use(), s = u && u.s ? (isTouch ? u.s : 'E  ' + u.s) : ''; if (s !== hintWas) { hintWas = s; $('hint').hidden = !s; $('hint').textContent = s; } let p, best = 190; for (const q of PLACES) { const d = Math.hypot(q.x - me.x, q.z - me.z); if (d < best) { best = d; p = q; } } if (p && p.n !== here) { here = p.n; if (!me.fly) say(p.n); } }
  } else if (!shot) { const a = calm ? .35 : .35 + Math.sin(T0 * .03) * .25, w = innerWidth > 900 ? 1 : 0; cam.position.set(LX - Math.sin(a) * 430 + 60, 150, LZ + Math.cos(a) * 470); cam.lookAt(LX - 150 * w, 10 - 70 * (1 - w), LZ - 60); }
  if (!still) movePeds(dt); // after the vehicles, so people react to where those really are
  const p = cam.position; aimSun(me.on || shot ? p.x : LX, p.y, me.on || shot ? p.z : LZ); sky.position.copy(p);
  if (frames % 12 === 0) for (const t of tiles) { const d = Math.hypot(t.x - p.x, t.z - p.z); t.o.visible = d < t.far * (ed.on && !t.pair ? 2.2 : 1) + (t.grow || 0) && d >= t.from; }
  const n = U.night.value; if (n > .02 && frames % 3 === 0) { const q = []; for (const l of lamps) { const d = (l.x - p.x) ** 2 + (l.z - p.z) ** 2; if (d < 1600) q.push([l, d]); } q.sort((a, b) => a[1] - b[1]); bulbs.forEach((b, i) => { const l = q[i]; b.intensity = l ? n * 34 * (1 - smooth(14, 38, Math.sqrt(l[1]))) : 0; if (l) b.position.set(l[0].x, 4.9, l[0].z); }); } else if (n <= .02) bulbs.forEach(b => b.intensity = 0);
  gl.render(scene, cam); if (ed.on) ed.draw(); frames++;
}
function loop(now) {
  requestAnimationFrame(loop); const raw = (now - last) / 1000; last = now; if (document.hidden) return; tick(clamp(raw, 0, .05));
  if (frames > 40 && raw < .5) { slow = lerp(slow, raw, .03); if (slow > .03 && ratio > .7) { ratio *= .85; gl.setPixelRatio(ratio); size(); slow = .016; } } // drop resolution on slow machines
}
const hot = self.claude?.hot; hot?.snapshot?.(() => ({ x: me.x, y: me.y, z: me.z, yaw: me.yaw, pitch: me.pitch, hour, on: me.on, fly: me.fly, third: me.third, zoom: me.zoom }));
const ready = d => { if (d && typeof d.x === 'number') { me.x = d.x; me.y = d.y; me.z = d.z; me.yaw = d.yaw; me.pitch = d.pitch; hour = d.hour; me.fly = !!d.fly; me.cy = me.y + 1.68; flyUI(); if (d.zoom) me.zoom = d.zoom; if (d.third) person(true); if (d.on) start(); } $('go').disabled = false; $('go').textContent = 'Start walking'; requestAnimationFrame(loop); };
hot?.ready ? hot.ready(ready) : ready(hot?.data);
self.riverview = { ed, objs, solidsAt: near, PED, pedHit, pedFall, pedJoints, pm, ragStart, ragEnd, struckBy, bail, RAG, heroJoints, enterCar, leaveCar, doorOf, doors, seatOf, GAIT, gait, legIK, legs, heroIn, blocks: typeof blocks === 'undefined' ? [] : blocks, KIND, scene, unsolid, RAMPS, rampUp, loose, flying, makeRide, upright, floorAt, letGo, parked, left, near, pushOut, dry, boxOf, SPEC, getIn, getOut, ride, hero, cam, camBlocked, person, me, cars, peds, keys, tick, gl, start, use: doUse, G, X, Z, at, bl, trees, map, time: h => hour = h, view: (x, y, z, a, b, c) => { shot = true; hero.visible = false; cam.position.set(x, y, z); cam.lookAt(a, b, c); }, free: () => { shot = false; }, get hour() { return hour; } };
}
}
