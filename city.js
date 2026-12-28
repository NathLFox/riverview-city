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
const OBJ = (name, x, z, ry, f, more) => { const was = making; making = { name, x, z, ry, parts: [], verts: [], solids: [], glows: [], clocks: [], meshes: [], ...more }; objs.push(making); const ob = making; try { return f(making); } finally { making = was; if (cleared(name, x, z)) scrub(ob); } };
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
    if (this.wh) wheelMarks(this, g); if (this.shared) this.g = g; return g;
  }
}
const canvasTex = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return t; };
const speckle = (a, b, n, extra) => { const t = canvasTex(256, 256, (g, w, h) => { g.fillStyle = a; g.fillRect(0, 0, w, h); g.fillStyle = b; for (let i = 0; i < n; i++) { g.globalAlpha = R() * .35; g.fillRect(R() * w, R() * h, 1 + R() * 3, 1 + R() * 3); } g.globalAlpha = 1; extra && extra(g, w, h); }); t.wrapS = t.wrapT = T.RepeatWrapping; return t; };

// ---------- scene ----------
const gl = new T.WebGLRenderer({ canvas: $('view'), antialias: true, stencil: true, powerPreference: 'high-performance' });
let ratio = Math.min(devicePixelRatio || 1, 1.6);
gl.setPixelRatio(ratio); gl.toneMapping = T.ACESFilmicToneMapping; gl.toneMappingExposure = 1.05;
{ const k = 'shadowmap_vertex', c = T.ShaderChunk[k], a = 'directionalLightShadows[ i ].shadowNormalBias'; if (!c.includes(a)) console.warn('shadow margin not found'); T.ShaderChunk[k] = c.replace(a, a + ' * ( shadowWorldNormal.y > .998 && worldPosition.y < .3 ? 0. : 1. )'); } // the margin that stops speckles isn't needed on the ground, which casts no shadow itself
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
  const o = new T.InstancedMesh(g, m, Math.max(1, list.length + spare)); o.castShadow = cast; o.receiveShadow = recv; o.count = list.length; if (m.userData?.shade) o.customDepthMaterial = m.userData.shade;
  list.forEach((e, i) => { o.setMatrixAt(i, e.m); if (e.c !== undefined) o.setColorAt(i, C(e.c)); }); scene.add(o); return o;
};

// ---------- the lie of the land ----------
const M = RV, K = M.K, X = x => (x - M.CX) * K, Z = y => (y - M.CY) * K, W2 = a => a.map(p => [X(p[0]), Z(p[1])]), G0 = roadGraph(M);
const soft = (a, n = 2) => { for (; n--;) { const o = [a[0]]; for (let i = 0; i < a.length - 1; i++) { const p = a[i], q = a[i + 1]; o.push([p[0] * .75 + q[0] * .25, p[1] * .75 + q[1] * .25], [p[0] * .25 + q[0] * .75, p[1] * .25 + q[1] * .75]); } o.push(a[a.length - 1]); a = o; } return a; };
const round = a => soft([...a, a[0]]).slice(0, -1);
const inPoly = (x, z, p) => { let c = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if ((p[i][1] > z) !== (p[j][1] > z) && x < (p[j][0] - p[i][0]) * (z - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]) c = !c; return c; };
const along = (pts, step) => { const o = []; let d = 0; for (let i = 0; i < pts.length - 1; i++) { const a = pts[i], b = pts[i + 1], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (!L) continue; const fx = (b[0] - a[0]) / L, fz = (b[1] - a[1]) / L; for (; d < L; d += step) o.push([a[0] + fx * d, a[1] + fz * d, fx, fz]); d -= L; } return o; };
const land = Object.fromEntries(Object.entries(M.land).map(([k, p]) => [k, W2(p)])), lakes = M.lakes.map(l => round(W2(l))), parks = M.parks.map(p => round(W2(p))), paths = M.paths.map(p => soft(W2(p))), rails = M.rails.map(r => soft(W2(r))), banks = M.banks.map(W2), coast = W2(M.coast);
const B0 = { x0: X(0), x1: X(M.W), z0: Z(0), z1: Z(M.H) };
// one-metre grid saying what is where
const LAND = 1, ROAD = 2, RAIL = 4, GREEN = 8, BUILT = 16, DRIVE = 32, SHORE = 64, SOFT = 128;
const GX = Math.floor(X(-12)), GZ = Math.floor(Z(-12)), GW = Math.ceil(1362 * K), GH = Math.ceil(1046 * K), grid = new Uint8Array(GW * GH);
const at = (x, z) => { const i = Math.floor(x - GX), j = Math.floor(z - GZ); return i < 0 || j < 0 || i >= GW || j >= GH ? (j < 0 && x > RB.x0 && x < RB.x1 && z > RB.z0 ? LAND : 0) : grid[j * GW + i]; };
{
  const c = document.createElement('canvas'); c.width = GW; c.height = GH; const g = c.getContext('2d', { willReadFrequently: true });
  const put = (bit, draw, clear) => { g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, GW, GH); g.translate(-GX, -GZ); draw(); const d = new Uint32Array(g.getImageData(0, 0, GW, GH).data.buffer); for (let i = 0; i < d.length; i++) if (d[i] >>> 24 > 127) { if (clear) grid[i] &= ~bit; else grid[i] |= bit; } };
  const fill = p => { g.beginPath(); p.forEach(q => g.lineTo(q[0], q[1])); g.closePath(); g.fill(); }, line = (p, w) => { g.lineWidth = w; g.beginPath(); p.forEach(q => g.lineTo(q[0], q[1])); g.stroke(); };
  g.lineCap = g.lineJoin = 'round';
  put(LAND, () => Object.values(land).forEach(fill)); put(LAND, () => lakes.forEach(fill), true);
  put(ROAD, () => G0.edges.forEach(e => line(e.p, (e.hw + e.sw) * 2))); put(DRIVE, () => G0.edges.forEach(e => e.c < 4 && line(e.p, e.hw * 2)));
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
const YARD = { x0: -260, x1: 460, z: 7500, hw: 6, path: 3.5, lawn: 4, gap: 9 }, inYard = z => z > 5000; // hw: half the road; path: the pavement; lawn: from there to the front of the building
const dry = (x, z) => inYard(z) || (at(x, z) & (LAND | ROAD)) !== 0;

// ---------- tiles: only nearby detail is drawn ----------
const tiles = [], tileOf = (x, z, c) => Math.floor(x / c) + ',' + Math.floor(z / c);
const chunk = (geo, mat, list, { far = 9999, from = 0, cell = 170, cast = true, recv = true, attr } = {}) => {
  const by = {}, proto = { geo, mat, cast, recv, attr }; for (const e of list) (by[tileOf(e.m.elements[12], e.m.elements[14], cell)] ||= []).push(e);
  for (const k in by) { const l = by[k], [i, j] = k.split(',').map(Number); let g = geo; if (attr) { g = new T.BufferGeometry(); for (const n in geo.attributes) g.setAttribute(n, geo.attributes[n]); if (geo.index) g.setIndex(geo.index); g.userData = geo.userData; g.setAttribute('iS', new T.InstancedBufferAttribute(new Float32Array(l.flatMap(e => e.s)), 3)); } const o = inst(g, mat, l, cast, recv); const tile = { o, x: (i + .5) * cell, z: (j + .5) * cell, far, from }; o.userData.own = l; l.forEach((e, i) => { e.o = o; e.i = i; (e.at ||= []).push({ o, i, tile, proto }); }); o.computeBoundingSphere(); tiles.push(tile); }
};
const boxes = tracked([]), cellsS = {}, cellS = (x, z) => cellsS[tileOf(x, z, 220)] ||= new Batch(true);
const S = {
  box: (x, y, z, w, h, d, c, ry = 0) => { boxes.push({ m: mat4(x, y, z, ry, w, h, d), c }); },
  cyl: (x, ...a) => cellS(x, a[1]).cyl(x, ...a), quad: (o, ...a) => cellS(o.x, o.z).quad(o, ...a),
  geo: (g, m, c) => { let x, z; if (m) { x = m.elements[12]; z = m.elements[14]; } else { g.computeBoundingSphere(); x = g.boundingSphere.center.x; z = g.boundingSphere.center.z; } return cellS(x, z).geo(g, m, c); } };
// a box placed in a building's own directions: a along the street, b towards it
const LB = (x, z, ry, a, y, b, w, h, d, c) => { const p = loc(x, z, ry, a, b); S.box(p[0], y, p[1], w, h, d, c, ry); };
const ryOf = (fx, fz) => Math.atan2(-fz, fx);

// ---------- Mitchell Park Raceway: traced from the user's drawing (M.race in map.js), built without disturbing the city's random numbers ----------
const RC = M.race, RB = { x0: X(33), x1: X(323), z0: Z(-26) }; // the field runs on past the old northern edge here
const edge = (x, z, m) => inYard(z) ? [clamp(x, YARD.x0 - 40, YARD.x1 + 40), clamp(z, YARD.z - 120, YARD.z + 120)] : z < B0.z0 + m && x > RB.x0 - 12 && x < RB.x1 + 12 ? [clamp(x, RB.x0 + m, RB.x1 - m), Math.max(z, RB.z0 + m)] : [clamp(x, B0.x0 + m, B0.x1 - m), clamp(z, B0.z0 + m, B0.z1 - m)];
const own = (seed, f) => { const keep = sd; sd = seed; try { return f(); } finally { sd = keep; } };
const walked = (pts, step) => { const p = along(pts, step), n = p.length; let d = 0; p.forEach((q, i) => { const a = p[Math.max(0, i - 1)], b = p[Math.min(n - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; if (i) d += Math.hypot(q[0] - p[i - 1][0], q[1] - p[i - 1][1]); q.t = [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; q.s = d; }); return p.map(q => ({ x: q[0], z: q[1], fx: q.t[0], fz: q.t[1], s: q.s, h: 0 })); };
const TW = 5.25, LAP = walked(soft([...W2(RC.track), W2(RC.track)[0]]), 2), LN = LAP.length, lapAt = i => LAP[(i % LN + LN) % LN]; // clockwise: the infield is on the right
{ // which way it bends, smoothed, and how far back the barriers stand: wider outside the corners, for the gravel
  LAP.forEach((q, i) => { const a = lapAt(i - 1), b = lapAt(i + 1), l = Math.hypot(b.x - a.x, b.z - a.z); q.fx = (b.x - a.x) / l; q.fz = (b.z - a.z) / l; });
  const raw = LAP.map((q, i) => { const a = lapAt(i - 4), b = lapAt(i + 4); return Math.asin(clamp(a.fx * b.fz - a.fz * b.fx, -1, 1)) / 16; }), blur = (l, k) => l.map((_, i) => { let s = 0; for (let j = -k; j <= k; j++) s += l[(i + j + LN) % LN]; return s / (2 * k + 1); });
  const c = blur(raw, 3), wide = s => blur(LAP.map((_, i) => 5 * smooth(.016, .034, s * c[i])), 7), l = wide(1), r = wide(-1); LAP.forEach((q, i) => { q.c = c[i]; q.gl = l[i]; q.gr = r[i]; q.ol = 8 + l[i]; q.or = 8 + r[i]; });
}
const nearest = (l, x, z) => { let b = 1e9, q; for (const p of l) { const d = (p.x - x) ** 2 + (p.z - z) ** 2; if (d < b) { b = d; q = p; } } return [Math.sqrt(b), q]; };
const PIT = walked(soft(W2(RC.pit)), 1.5), PADDOCK = walked(soft(W2(RC.paddock)), 1.5), ENTRY = walked(soft(W2(RC.entry)), 1), EW = 4, DW = 5.1, DH = 5.8; // half widths: road, bridge; and the height of the deck
const DECKAT = (() => { let b = 1e9, s = 0; for (const q of ENTRY) { const d = nearest(LAP, q.x, q.z)[0]; if (d < b) { b = d; s = q.s; } } return s; })(), SPAN = 10, CLIMB = 37;
{ const ease = t => { t = clamp(t, 0, 1); const k = .2, m = 1 / (1 - k); return t < k ? m * t * t / (2 * k) : t > 1 - k ? 1 - m * (1 - t) ** 2 / (2 * k) : m * (t - k / 2); }; for (const q of ENTRY) q.h = DH * ease(1 - (Math.abs(q.s - DECKAT) - SPAN) / CLIMB); ENTRY.forEach((q, i) => { const a = ENTRY[Math.max(0, i - 1)], b = ENTRY[Math.min(ENTRY.length - 1, i + 1)]; q.up = (b.h - a.h) / ((b.s - a.s) || 1); }); }
const RAISED = ENTRY.filter(q => q.h > .01), RBOX = RAISED.reduce((b, q) => [Math.min(b[0], q.x - 8), Math.max(b[1], q.x + 8), Math.min(b[2], q.z - 8), Math.max(b[3], q.z + 8)], [1e9, -1e9, 1e9, -1e9]);
const deckAt = (x, z, y) => raceDeck(x, z) || airAt(x, z, 0, y), raceDeck = (x, z) => { if (x < RBOX[0] || x > RBOX[1] || z < RBOX[2] || z > RBOX[3]) return null; const [, q] = nearest(RAISED, x, z), dx = x - q.x, dz = z - q.z, u = dx * q.fx + dz * q.fz; if (Math.abs(u) > 1 || Math.abs(dx * q.fz - dz * q.fx) > DW) return null; return { h: q.h + q.up * u, q }; };
const deckUp = (x, z, y, h) => { const d = deckAt(x, z, y); if (!d || d.h <= h || d.h > y + .8) return h; rampUp.on = { c: d.q.fx, s: -d.q.fz }; rampUp.slope = d.q.up; return d.h; };
const rectOf = ([x, y, w, d, ry]) => ({ x: X(x), z: Z(y), w, d, ry }), PITS = rectOf(RC.pits), LOT = rectOf(RC.lot), STANDS = [{ ...rectOf(RC.north), n: 'Hangar Bend' }, { ...rectOf(RC.south), ry: RC.south[4] + PI, n: 'Paddock' }, { ...rectOf(RC.west), n: 'Viaduct' }];
const inRect = (r, x, z, m = 0) => { const dx = x - r.x, dz = z - r.z, c = Math.cos(r.ry), s = Math.sin(r.ry); return Math.abs(dx * c - dz * s) < r.w / 2 + m && Math.abs(dx * s + dz * c) < r.d / 2 + m; };
let raceOn = false; // while the raceway itself is going up
const CLUB = { x: X(207), z: Z(66.5), w: 17, d: 9, ry: PI }, cleared = (n, x, z) => { // trees and the like that would stand on it
  if (aClear(n, x, z)) return true; if (raceOn || n !== 'Tree' || x < RB.x0 || x > RB.x1 || z < RB.z0 || z > Z(162)) return false; const [d, q] = nearest(LAP, x, z), left = (x - q.x) * q.fz - (z - q.z) * q.fx > 0;
  return d < (left ? q.ol : q.or) + 3 || nearest(PIT, x, z)[0] < 9 || nearest(PADDOCK, x, z)[0] < 7 || nearest(ENTRY, x, z)[0] < 8.5 || [PITS, LOT, ...STANDS].some(r => inRect(r, x, z, 4)) || inRect(CLUB, x, z, 5);
};
const scrub = ob => { for (const e of ob.parts) { const i = e.list.lastIndexOf(e); if (i >= 0) e.list.splice(i, 1); } for (const b of ob.solids) unsolid(b); objs.splice(objs.lastIndexOf(ob), 1); };
// a strip of ground between two distances from a line; left of travel is positive
const strip = (b, l, f0, f1, col, uvs = 6, from = 0, to = l.length - 1) => { let was; for (let i = from; i <= to; i++) { const q = l[i % l.length], j = i % l.length, o0 = typeof f0 === 'function' ? f0(q, j) : f0, o1 = typeof f1 === 'function' ? f1(q, j) : f1, now = [[q.x + q.fz * o0, q.z - q.fx * o0], [q.x + q.fz * o1, q.z - q.fx * o1]]; if (was) { const c = typeof col === 'function' ? col(j) : col; if (c) { flatTri(b, was[0], was[1], now[1], c, uvs); flatTri(b, was[0], now[1], now[0], c, uvs); } } was = now; } };
const slab = (b, r, a, c, w, d, col, uvs = 6) => { const p = loc(r.x, r.z, r.ry, a, c); patch(b, p[0], p[1], Math.cos(r.ry), -Math.sin(r.ry), w, d, col, uvs); };
const BAYS = [-28.5, -15.5, -10.5, 1.5, 6.5, 18.5, 23.5, 35.5], BAYN = 30; // rows of the car park, across it
const raceGround = ({ green, sand, side, kerb, rd, mk }) => {
  const white = '#f1efe8', tar = '#b4b6bd';
  strip(green, LAP, q => -q.or, q => q.ol, i => Math.floor(i / 6) % 2 ? '#d4ee9e' : '#b9d986', 9, 0, LN); // mown verges
  for (const [k, s] of [['gl', 1], ['gr', -1]]) strip(sand, LAP, s * (TW + 1.3), q => s * (TW + 1.3 + Math.max(0, q[k] * 1.25)), i => LAP[i][k] > .5 && '#fff', 5, 0, LN); // gravel
  const [a, b] = [ENTRY.findIndex(q => q.h > .01), ENTRY.findLastIndex(q => q.h > .01)], ends = [[0, a + 1], [b - 1, ENTRY.length - 1]];
  slab(side, LOT, 0, 0, LOT.w + 2, LOT.d + 2, '#fff', 3); slab(kerb, LOT, 0, 0, LOT.w + .5, LOT.d + .5, '#d9d4c8'); strip(side, PADDOCK, -4.2, 4.2, '#e6dfd0', 3);
  for (const [i, j] of ends) { strip(side, ENTRY, -EW - 1.3, EW + 1.3, '#fff', 3, i, j); strip(kerb, ENTRY, -EW - .25, EW + .25, '#d9d4c8', 6, i, j); }
  slab(rd, LOT, 0, 0, LOT.w, LOT.d, '#e4e4e8', 9); strip(rd, PADDOCK, -3.4, 3.4, '#fff', 9); for (const [i, j] of ends) strip(rd, ENTRY, -EW, EW, '#fff', 9, i, j);
  slab(rd, PITS, 0, 0, PITS.w + 4, PITS.d + 1, '#d6d6da', 9); strip(rd, PIT, -4.5, 12, i => PIT[i].s > 14 && PIT[i].s < 112 && '#fff', 9); strip(rd, PIT, -9, -3, i => PIT[i].s > 18 && PIT[i].s < 122 && '#d6d6da', 9); strip(rd, PIT, -3.6, 3.6, '#fff', 9);
  strip(rd, PIT, 3.6, 12, i => false); strip(rd, LAP, -TW, TW, tar, 9, 0, LN); strip(rd, LAP, q => clamp(-q.c * 60, -2.6, 2.6) - 1.5, q => clamp(-q.c * 60, -2.6, 2.6) + 1.5, '#9c9ea6', 9, 0, LN); // darker where everyone drives
  strip(green, PIT, 4.2, 8, i => PIT[i].s > 14 && PIT[i].s < 112 && '#c6e592', 9);
  for (const s of [-1, 1]) { strip(mk, LAP, s * (TW - .3), s * (TW - .15), white, 6, 0, LN); strip(mk, LAP, s * TW, s * (TW + 1), i => Math.abs(LAP[i].c) > .013 && (i % 2 ? '#c4161f' : '#f4f2ec'), 6, 0, LN); strip(mk, PIT, s * 3.35, s * 3.5, i => PIT[i].s > 14 && PIT[i].s < 122 && white); }
  for (let i = 0; i < 4; i++) for (let k = 0; k < 14; k++) { const o = -TW + .375 + k * .75, q = LAP[0], u = i * .75 - 1.1; patch(mk, q.x + q.fx * u + q.fz * o, q.z + q.fz * u - q.fx * o, q.fx, q.fz, .75, .75, (i + k) % 2 ? '#17181c' : '#f7f5ef'); } // the line
  for (let k = 0; k < 14; k++) { const q = lapAt(-4 - k * 4), o = k % 2 ? -2.3 : 2.3, P = (u, v) => [q.x + q.fx * u + q.fz * (o + v), q.z + q.fz * u - q.fx * (o + v)]; for (const [u, v, l, w] of [[0, 0, .16, 2.4], [-.6, -1.2, 1.2, .14], [-.6, 1.2, 1.2, .14]]) { const p = P(u, v); patch(mk, p[0], p[1], q.fx, q.fz, l, w, white); } } // the grid
  for (const c of BAYS) for (let k = 0; k <= BAYN; k++) slab(mk, LOT, (k - BAYN / 2) * 2.6, c, .11, 4.8, white);
  for (const [i, j] of ends) for (let k = i + 8; k < j - 3; k += 6) { const q = ENTRY[k]; patch(mk, q.x, q.z, q.fx, q.fz, 2, .13, '#e9e7df'); }
  for (const c of [-22, -4.5, 12.5, 29.5]) for (const a of [-34, 34]) slab(mk, LOT, a * (c === -4.5 || c === 29.5 ? -1 : 1), c, 2.6, .16, white);
};

// ---------- ground: flat layers painted back to front ----------
const asphalt = speckle('#55575d', '#8f9197', 2600), grassT = speckle('#5c8a3b', '#9dbb55', 5200), roughT = speckle('#8f8779', '#5e574c', 3200), dirtT = speckle('#d0b98c', '#a58b5c', 2600);
const paving = speckle('#b4ada2', '#857e74', 1500, g => { g.strokeStyle = '#8b8479'; g.lineWidth = 3; for (let i = 0; i <= 2; i++) { g.strokeRect(i * 128, 0, 128, 128); g.strokeRect(i * 128 - 64, 128, 128, 128); } });
const cobble = speckle('#9c9284', '#5f574c', 1200, g => { g.strokeStyle = '#6b6255'; g.lineWidth = 4; for (let j = 0; j < 8; j++) for (let i = -1; i < 6; i++) g.strokeRect(i * 48 + j % 2 * 24, j * 32, 48, 32); });
// ---------- wet ground: rain darkens the roads and pavements, and puddles in the dips mirror the sky and the street lamps. weather.js works the two numbers ----------
const wetU = { value: 0 }, rainU = { value: 0 }; // how wet the ground is, how hard it is raining; both 0 to 1
const wetten = (m, soft) => { // soft: grass, gravel and mud only darken
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, { uWet: wetU, uRain: rainU, uT: U.time, uTop: U.top, uHor: U.hor });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWetP;').replace('#include <project_vertex>', '#include <project_vertex>\nvWetP=(modelMatrix*vec4(transformed,1.)).xyz;');
    if (!s.fragmentShader.includes('#include <opaque_fragment>')) console.warn('wet ground: shader changed');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
varying vec3 vWetP; uniform float uWet,uRain,uT; uniform vec3 uTop,uHor;
float wh(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float wn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(wh(i),wh(i+vec2(1,0)),f.x),mix(wh(i+vec2(0,1)),wh(i+vec2(1,1)),f.x),f.y);}`)
    .replace('#include <opaque_fragment>', soft ? 'outgoingLight*=1.-.28*uWet;\n#include <opaque_fragment>' : `if(uWet>.001){
  vec3 V=vWetP-cameraPosition; float D=length(V); V/=D; vec2 p=vWetP.xz;
  float pud=smoothstep(.8-.2*uWet,.86-.2*uWet,wn(p*.21)*.62+wn(p*.83)*.38)*uWet; vec2 tilt=(vec2(wn(p*7.),wn(p*7.+31.))-.5)*.1*(1.-pud)*exp(-D*.05);
  if(uRain>.01&&pud>.01&&D<26.){ for(int k=0;k<2;k++){ vec2 q=p*(2.6+float(k)*1.3)+float(k)*5.3,c=floor(q); float a=uT*1.5+wh(c)*9.,t=fract(a),r0=wh(c+floor(a)*.37); vec2 o=fract(q)-.5-(vec2(r0,wh(c+r0*7.))-.5)*.45; float d=length(o),w=d-t*.42; tilt+=o/max(d,.02)*sin(w*60.)*smoothstep(.09,0.,abs(w))*(1.-t)*.22*uRain*(1.-D/26.); } }
  vec3 n=normalize(vec3(tilt.x,1.,tilt.y)),r=reflect(V,n); r.y=abs(r.y); float f=.02+.98*pow(1.-clamp(dot(-V,n),0.,1.),5.);
  outgoingLight*=mix(1.,.68,uWet)*(1.-.25*pud); outgoingLight=mix(outgoingLight,mix(uHor,uTop,smoothstep(0.,.6,r.y)),uWet*f*mix(.38,.85,pud));
  #if NUM_POINT_LIGHTS > 0
  vec3 rv=(viewMatrix*vec4(r,0.)).xyz; for(int i=0;i<NUM_POINT_LIGHTS;i++){ vec3 l=pointLights[i].position+vViewPosition; float ld=length(l); vec3 g=pointLights[i].color*vec3(1.,.78,.5)*pow(max(dot(rv,l/ld),0.),mix(38.,260.,pud))*(.03+f)*mix(.25,.8,pud)*uWet*smoothstep(32.,14.,ld); outgoingLight+=g/(1.+max(g.r,max(g.g,g.b))*1.1); }
  #endif
}
#include <opaque_fragment>`);
  }; m.customProgramCacheKey = () => soft ? 'damp' : 'wet'; return m;
};
const layer = (b, map, order) => { const m = add(b.build(), wetten(lam({ map, depthFunc: T.AlwaysDepth }), map === grassT || map === roughT || map === dirtT), false); m.renderOrder = order; m.frustumCulled = false; return m; };
const flatTri = (b, a, q, r, col, uvs) => { const k = C(col), up = (q[0] - a[0]) * (r[1] - a[1]) - (q[1] - a[1]) * (r[0] - a[0]) < 0 ? [a, q, r] : [a, r, q]; for (const v of up) { b.p.push(v[0], v[2] ?? b.y ?? 0, v[1]); b.n.push(0, 1, 0); b.c.push(k.r, k.g, k.b); b.u.push(v[0] / uvs, -v[1] / uvs); } };
const polyFlat = (b, p, col = '#fff', uvs = 6) => { for (const f of T.ShapeUtils.triangulateShape(p.map(q => new T.Vector2(q[0], q[1])), [])) flatTri(b, p[f[0]], p[f[1]], p[f[2]], col, uvs); };
const ribbon = (b, p, o0, o1, col = '#fff', uvs = 6) => { let was; for (let i = 0; i < p.length; i++) { const a = p[Math.max(0, i - 1)], c = p[Math.min(p.length - 1, i + 1)], L = Math.hypot(c[0] - a[0], c[1] - a[1]) || 1, nx = (c[1] - a[1]) / L, nz = -(c[0] - a[0]) / L, now = [[p[i][0] + nx * o0, p[i][1] + nz * o0], [p[i][0] + nx * o1, p[i][1] + nz * o1]]; if (was) { flatTri(b, was[0], was[1], now[1], col, uvs); flatTri(b, was[0], now[1], now[0], col, uvs); } was = now; } };
const disc = (b, x, z, r, col = '#fff', uvs = 6) => { for (let i = 0; i < 14; i++) { const a = i / 14 * PI * 2, c = (i + 1) / 14 * PI * 2; flatTri(b, [x, z], [x + Math.cos(a) * r, z + Math.sin(a) * r], [x + Math.cos(c) * r, z + Math.sin(c) * r], col, uvs); } };
const patch = (b, x, z, fx, fz, l, w, col = '#fff', uvs = 6) => { const a = fx * l / 2, c = fz * l / 2, e = -fz * w / 2, f = fx * w / 2, p = [x - a - e, z - c - f], q = [x + a - e, z + c - f], r = [x + a + e, z + c + f], s = [x - a + e, z - c + f]; flatTri(b, p, q, r, col, uvs); flatTri(b, p, r, s, col, uvs); };
const sideOf = b => { const i = b.length >> 1, p = b[i], q = b[i + 1], L = Math.hypot(q[0] - p[0], q[1] - p[1]), nx = (q[1] - p[1]) / L, nz = -(q[0] - p[0]) / L; return at(p[0] + nx * 6, p[1] + nz * 6) & LAND ? 1 : -1; };
// ---------- kerbs: the road lies four inches lower than the pavement ----------
// Only the road goes down. Pavements, buildings and everything standing on them stay at height 0, so nothing anybody has placed or saved has moved.
const STEP = { drop: .1016, lip: .1, mouth: 3, stone: .28, long: .915 }; // how far down; how gently a foot or wheel goes over the edge; how long a side road takes to come back up; width and length of a kerbstone
// ---------- roundabouts ----------
// M.rings in map.js says which junctions are one: map x, y, radius of the road's outer edge, radius of the island. The city is still laid out round the old junction, so nothing has moved; the new road is painted over it, whatever stood in the way comes out, and traffic is told afterwards.
// ---------- the A road: a dual carriageway on supports through the middle of the city, with two junctions (RV.next and RV.aroad in map.js) ----------
// G0 is the network the city was laid out round; G is the one that is really there. Everything that places buildings goes by G0, everything that paints, drives or walks by G.
const AR = M.aroad, G = roadGraph(M.next), AW = 9.6, SW2 = 3.1, LANE = [3.2, 6.8], DEEP = 1.1, WALLED = 3.3; // half widths: main deck, slip road; how far each lane's middle is from the middle; how thick the deck is; below this height it stands on solid walls
const MAIN = (() => { const p = AR.main, a = p[0], b = p[1], y = p[p.length - 2], z = p[p.length - 1], on = (q, r, x) => [x, q[1] + (r[1] - q[1]) * (x - q[0]) / (r[0] - q[0])], l = walked(soft(W2([on(a, b, -480), on(a, b, -120), ...p, on(y, z, 1560), on(y, z, 1900)]), 2), 4);
  const raw = l.map(q => { const x = q.x / K + M.CX, h = AR.h; let i = 1; while (i < h.length - 1 && h[i][0] < x) i++; const [u, v] = h[i - 1], [s, t] = h[i]; return v + (t - v) * clamp((x - u) / (s - u), 0, 1); });
  l.forEach((q, i) => { let s = 0, n = 0; for (let j = -9; j <= 9; j++) { const w = 10 - Math.abs(j), k = clamp(i + j, 0, l.length - 1); s += raw[k] * w; n += w; } q.h = s / n; q.s = i * 4; }); l.forEach((q, i) => { const a = l[Math.max(0, i - 1)], b = l[Math.min(l.length - 1, i + 1)]; q.up = (b.h - a.h) / (b.s - a.s); }); return l; })();
const mainAt = s => { const f = clamp(s / 4, 0, MAIN.length - 1.001), i = f | 0, t = f - i, a = MAIN[i], b = MAIN[i + 1], g = k => a[k] + (b[k] - a[k]) * t; return { x: g('x'), z: g('z'), fx: g('fx'), fz: g('fz'), h: g('h'), up: g('up'), s }; }, mainOff = (s, o) => { const q = mainAt(s); return [q.x + q.fz * o, q.z - q.fx * o]; }, mainX = x => MAIN.reduce((a, b) => Math.abs(b.x - X(x)) < Math.abs(a.x - X(x)) ? b : a).s; // o: metres to the north
const airEdges = [], airNodes = [], SLIPS = [], airEdge = (p, a, b, more) => { const s = [0]; for (let i = 1; i < p.length; i++) s.push(s[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1])); const e = { id: G.edges.length + airEdges.length, a, b, p, s, len: s[s.length - 1], sw: .5, trim: [0, 0], walk: [[0, 0], [0, 0]], hold: [0, 0], one: true, off: 0, ...more }; airEdges.push(e); a.arms.push({ e, dir: 0 }); b.arms.push({ e, dir: 1 }); return e; };
const airNode = (x, z) => { const n = { x, z, arms: [], air: true, signal: false, id: G.nodes.length + airNodes.length }; airNodes.push(n); return n; };
{ const long = MAIN.at(-1).s, cuts = { 1: [], '-1': [] };
  for (const S of AR.slips) { // from its roundabout out to the A road
    const j = AR.J[S.j], C0 = [X(j[0]), Z(j[1])], n = G.nodes.reduce((a, b) => Math.hypot(b.x - C0[0], b.z - C0[1]) < Math.hypot(a.x - C0[0], a.z - C0[1]) ? b : a), away = Math.sign(S.x - j[0]), s0 = mainX(S.x), ease = t => 10.1 - (10.1 - LANE[1]) * smooth(14, 50, t), P = t => mainOff(s0 + away * t, S.side * ease(t));
    const first = soft([[n.x, n.z], ...W2(S.p), P(0), P(9)], 3), pts = [...first]; for (let t = 12; t <= 50; t += 3) pts.push(P(Math.min(50, t))); if (pts.length && (50 - 12) % 3) pts.push(P(50));
    const q = walked(pts, 2), last = P(50), end = q[q.length - 1]; if (Math.hypot(end.x - last[0], end.z - last[1]) > .05) q.push({ x: last[0], z: last[1], fx: end.fx, fz: end.fz, s: end.s + Math.hypot(end.x - last[0], end.z - last[1]), h: 0 }); const d1 = q.reduce((a, b) => { const p = P(0); return Math.hypot(b.x - p[0], b.z - p[1]) < Math.hypot(a.x - p[0], a.z - p[1]) ? b : a; }).s, beside = a => { const b = MAIN.reduce((p, c) => (c.x - a.x) ** 2 + (c.z - a.z) ** 2 < (p.x - a.x) ** 2 + (p.z - a.z) ** 2 ? c : p); return mainAt(b.s + (a.x - b.x) * b.fx + (a.z - b.z) * b.fz).h; }, h1 = beside(q.find(a => a.s >= d1)), d0 = 27;
    const curve = t => { t = clamp(t, 0, 1); const k = .16, m = 1 / (1 - k); return t < k ? m * t * t / (2 * k) : t > 1 - k ? 1 - m * (1 - t) ** 2 / (2 * k) : m * (t - k / 2); }; for (const a of q) a.h = a.s >= d1 ? beside(a) : a.s < d0 ? -STEP.drop * smooth(0, 4, d0 - a.s) : (h1 + mainAt(s0).up * away * (a.s - d1)) * curve((a.s - d0) / (d1 - d0)); // it arrives at the main road's own slope
    q.forEach((a, i) => { const u = q[Math.max(0, i - 1)], v = q[Math.min(q.length - 1, i + 1)]; a.up = (v.h - u.h) / ((v.s - u.s) || 1); }); const node = airNode(...last), sl = { ...S, n, q, d0, d1, away, s0, node, at: s0 + away * 50 }; SLIPS.push(sl); cuts[S.side].push(sl); }
  for (const side of [1, -1]) { const run = (o, a, b) => { const l = [], lo = Math.min(a, b), hi = Math.max(a, b); l.push(mainOff(lo, side * o)); for (let s = Math.ceil((lo + .5) / 4) * 4; s < hi - .5; s += 4) l.push(mainOff(s, side * o)); l.push(mainOff(hi, side * o)); return a < b ? l : l.reverse(); }, from = side > 0 ? 0 : long, to = side > 0 ? long : 0; // the northern side runs east
    const nd = (s, o) => airNode(...mainOff(s, side * o)); airEdge(run(LANE[0], from, to), nd(from, LANE[0]), nd(to, LANE[0]), { c: 1, hw: 1.8, top: 25.5, main: side, lane: 0, m0: from, m1: to });
    let a = nd(from, LANE[1]), s = from; for (const c of [...cuts[side].sort((a, b) => (a.at - b.at) * side), null]) { const n = c ? c.node : nd(to, LANE[1]), t = c ? c.at : to; airEdge(run(LANE[1], s, t), a, n, { c: 1, hw: 1.8, top: 21, main: side, lane: 1, m0: s, m1: t }); a = n; s = t; } }
  for (const S of SLIPS) { const p = S.q.map(a => [a.x, a.z]); S.e = S.way === 'on' ? airEdge(p, S.n, S.node, { c: 3, hw: SW2 - .2, top: 19, slip: S }) : airEdge(p.reverse(), S.node, S.n, { c: 3, hw: SW2 - .2, top: 19, slip: S }); }
  for (const n of new Set(SLIPS.map(S => S.n))) { for (const a of n.arms) { const q = G.lane(a.e, a.dir, 14, 0); a.ang = Math.atan2(q[1] - n.z, q[0] - n.x); } n.arms.sort((a, b) => a.ang - b.ang).forEach((a, i) => { a.i = i; }); n.junction = true; }
  for (const n of airNodes) n.ways = n.arms.filter(a => !a.dir); for (const S of SLIPS) if (S.way === 'on') { S.node.from = [S.e, S.node.arms.find(a => a.dir && a.e.main).e]; } }
for (const e of G.edges) { e.off = [0, 3, 2.5, 1.75, 0][e.c]; e.top = [0, 12, 9.5, 7.5, 0][e.c]; }
// what is under or on a deck at any point
const airBits = new Map(), airPut = (q, w, slip) => { for (let i = 1; i < q.length; i++) { const a = q[i - 1], b = q[i], dx = b.x - a.x, dz = b.z - a.z, L = dx * dx + dz * dz; if (L < 1e-4) continue; const l = Math.sqrt(L), t = { x: a.x, z: a.z, dx, dz, q: L, w, h: a.h, dh: b.h - a.h, fx: dx / l, fz: dz / l, up: (b.h - a.h) / l, l, ua: a.up, ub: b.up, slip }; for (let i = Math.floor((Math.min(a.x, b.x) - w - 1) / 16); i <= Math.floor((Math.max(a.x, b.x) + w + 1) / 16); i++) for (let j = Math.floor((Math.min(a.z, b.z) - w - 1) / 16); j <= Math.floor((Math.max(a.z, b.z) + w + 1) / 16); j++) { const k = i * 4096 + j, m = airBits.get(k); m ? m.push(t) : airBits.set(k, [t]); } } };
airPut(MAIN, AW); for (const S of SLIPS) airPut(S.q.filter(a => a.s > S.d0 - 8), SW2, S);
const airAt = (x, z, more = 0, on) => { // on: a height, for the highest road no more than a step above it; or a slip road (null for the main one), to stay on that
  // the piece of each road that is right under this point (not merely in reach: the next one up the hill would be higher, and cars climbed stairs), then the higher road of the two
  const l = airBits.get(Math.floor(x / 16) * 4096 + Math.floor(z / 16)); if (!l) return null; let best = null, h = -9, k = -1; const s = [], g = [], ts = [];
  for (const b of l) { const u = x - b.x, w = z - b.z, t = Math.max(0, Math.min(1, (u * b.dx + w * b.dz) / b.q)), d = Math.hypot(u - b.dx * t, w - b.dz * t); if (d > b.w + more || on !== undefined && typeof on !== 'number' && (b.slip || null) !== on) continue; let i = 0; while (i < s.length && s[i].slip !== b.slip) i++; if (i === s.length || d < g[i]) { s[i] = b; g[i] = d; ts[i] = t; } }
  for (let i = 0; i < s.length; i++) { const b = s[i], t = ts[i], y = b.h + b.dh * t + t * (1 - t) * b.l * ((1 - t) * (b.ua - b.up) - t * (b.ub - b.up)); if (y > h && !(typeof on === 'number' && y > on + .8)) { h = y; best = b; k = i; } } // a curve through the heights and slopes at both ends, so that neither ever jumps
  if (!best) return null; const t = ts[k], A = best.ua - best.up, B = best.ub - best.up; return { h: h + .02 * clamp((h + STEP.drop) / .1, 0, 1), q: { fx: best.fx, fz: best.fz, up: best.up + A * (1 - t) * (1 - 3 * t) - B * t * (2 - 3 * t), slip: best.slip }, slip: best.slip }; };
// where the old network and the new one differ, and what small things go because of it
const KITH = { 'Lamp post': 5.7, Tree: 6.5, 'Bus shelter': 2.6, 'Crossing beacon': 3.2, 'Phone box': 2.7 }, KIT = ['Lamp post', 'Litter bin', 'Post box', 'Phone box', 'Bus shelter', 'Crossing beacon', 'Bench'], aClear = (n, x, z) => {
  if (n !== 'Tree' && !KIT.includes(n)) return false; const d = airAt(x, z, n === 'Tree' ? 2.6 : .6); if (d && (n === 'Tree' || d.h - DEEP < (KITH[n] || 2))) return true; const was = oldOut(x, z), now = roadOut(x, z); if (now < .02 && n !== 'Crossing beacon') return true; if (Math.abs(was - now) < .3) return false; return now < .4 || n !== 'Tree' && n !== 'Bench' && was < 3.6 && now > 4.5; };
const RINGF = { f: 10, line: 17.5, isle: [18.4, 30, 1.05, .45], walk: 16.5, out: 24, dome: .75, dash: 39 }; // rounding of the corners; where traffic waits; the little island up the middle of each approach (from, to, half width at each end); where people turn off to walk round; how far out it is painted; height of the grass; where the middle line starts
const MINIF = { ...RINGF, f: 6, line: 10.6, walk: 9.8, out: 16, dash: 15, r: 5.6, turn: 6, lead: 6, fast: 5, round: 2, probe: 14 }; Object.assign(RINGF, { r: 11.8, turn: 9, lead: 8, fast: 6.5, round: 2.4, probe: 26 }); // the painted mini ones, and the full size ones: r: the circle they drive; turn: how tightly they turn on and off it; lead: from the line to the circle; fast: how they come up to it; round: how far out people walk; probe: where a road's direction is taken from
const JUNCF = { ...RINGF, f: 6, r: 13.4, line: 19.6, walk: 18.4, isle: [20.6, 30, 1.05, .45], out: 26, probe: 27 }; // the ones under the A road
const RINGS = G.nodes.filter(n => n.ring).map(n => { const k = n.ring, F = k.r < 4 ? MINIF : n.junction ? JUNCF : RINGF; Object.assign(k, { n, x: n.x, z: n.z, F, mini: k.r < 4 }); k.arms = n.arms.filter(a => a.e.c < 4).map(arm => { const q = G.lane(arm.e, arm.dir, F.probe, 0), a = Math.atan2(q[1] - k.z, q[0] - k.x), hw = arm.e.hw, f = F.f, cx = Math.sqrt((k.R + f) ** 2 - (hw + f) ** 2); return arm.ring = { arm, a, hw, sw: arm.e.sw, isle: F.isle.slice(0, 2).concat([null, [1.05, .45], [.6, .36], [.42, .26]][arm.e.c]), slab: arm.e.c < 3, one: arm.e.one ? arm.dir ? "off" : "on" : null, /* narrower on narrower roads, and only painted on the narrowest, so that a bus gets by */ dash: Math.min(F.dash, arm.e.len > 62 && arm.e.c < 3 ? arm.e.len / 2 - 3 : arm.e.len - 12), cx, w: Math.atan2(hw + f, cx), u: [Math.cos(a), Math.sin(a)], v: [-Math.sin(a), Math.cos(a)] }; }); return k; }); // u: out along the road; v: across it, towards the side traffic arrives on
const TAU = PI * 2, round2 = a => (a % TAU + TAU) % TAU, ringPt = (k, q, u, v) => [k.x + q.u[0] * u + q.v[0] * v, k.z + q.u[1] * u + q.v[1] * v];
const ringOut = (k, x, z) => { const dx = x - k.x, dz = z - k.z; let o = Math.hypot(dx, dz) - k.R; for (const q of k.arms) { const u = dx * q.u[0] + dz * q.u[1], v = Math.abs(dx * q.v[0] + dz * q.v[1]); if (u > 0 && Math.atan2(v, u) < q.w) o = u < q.cx ? k.F.f - Math.hypot(u - q.cx, v - q.hw - k.F.f) : v - q.hw; } return o; }; // metres outside the road's edge
const ringIsle = (k, x, z) => { if (k.mini) return -99; const dx = x - k.x, dz = z - k.z; let o = k.r - Math.hypot(dx, dz); for (const q of k.arms) { if (!q.slab) continue; const [a, b, p, w] = q.isle, u = dx * q.u[0] + dz * q.u[1], v = Math.abs(dx * q.v[0] + dz * q.v[1]); o = Math.max(o, Math.min(u - a, b - u, p + (w - p) * Math.max(0, Math.min(1, (u - a) / (b - a))) - v)); } return o; }; // metres inside one of its islands
const ringAll = new Map(), ringCell = (x, z) => Math.floor(x / 64) * 1000 + Math.floor(z / 64); for (const k of RINGS) for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) { const g = ringCell(k.x + i * 45, k.z + j * 45), l = ringAll.get(g) || []; if (!l.includes(k)) l.push(k); ringAll.set(g, l); }
const ringNear = (x, z) => { const l = ringAll.get(ringCell(x, z)); let b, w = 45; if (l) for (const k of l) { const d = Math.max(Math.abs(x - k.x), Math.abs(z - k.z)); if (d < w) { w = d; b = k; } } return b; };
const armRing = (e, d) => (d ? e.b : e.a).arms.find(a => a.e === e && a.dir === d).ring;
const domeAt = (k, r) => { const t = Math.max(0, Math.min(1, (k.r - .45 - r) / (k.r - 2.4))); return RINGF.dome * t * t * (3 - 2 * t); };
const ringRun = (k, i, o) => { if (o === 'sw') o = Math.max(k.arms[i].sw, k.arms[(i + 1) % k.arms.length].sw); // the edge of the road, o metres further out, from one arm round to the next
  const a = k.arms[i], b = k.arms[(i + 1) % k.arms.length], f = k.F.f, p = [], side = (q, s) => { const l = [ringPt(k, q, k.F.out, s * (q.hw + o))], top = Math.asin(q.cx / (k.R + f)); for (let j = 0; j <= 12; j++) { const t = top * j / 12; l.push(ringPt(k, q, q.cx - (f - o) * Math.sin(t), s * (q.hw + f - (f - o) * Math.cos(t)))); } return l; };
  p.push(...side(a, 1)); const a0 = a.a + a.w, span = round2(b.a - b.w - a0), n = Math.max(2, Math.ceil(span * 9)); for (let j = 1; j < n; j++) { const t = a0 + span * j / n; p.push([k.x + Math.cos(t) * (k.R + o), k.z + Math.sin(t) * (k.R + o)]); } p.push(...side(b, -1).reverse()); return p;
};
const ringEdge = (k, o) => k.arms.flatMap((_, i) => ringRun(k, i, o));
const roadBits = new Map(), roadBits0 = new Map(), roadCell = (x, z) => Math.floor(x / 16) * 4096 + Math.floor(z / 16);
{
  const put = (b, x0, x1, z0, z1) => { const m = b.r + Math.max(STEP.mouth, b.s + 1.5); for (let i = Math.floor((Math.min(x0, x1) - m) / 16); i <= Math.floor((Math.max(x0, x1) + m) / 16); i++) for (let j = Math.floor((Math.min(z0, z1) - m) / 16); j <= Math.floor((Math.max(z0, z1) + m) / 16); j++) { const k = i * 4096 + j; let l = into.get(k); if (!l) into.set(k, l = []); l.push(b); } }; let into;
  for (const [N, m] of [[G0, roadBits0], [G, roadBits]]) { into = m;
  for (const e of N.edges) if (e.c < 4) for (let i = 1; i < e.p.length; i++) { const [x, z] = e.p[i - 1], dx = e.p[i][0] - x, dz = e.p[i][1] - z; put({ x, z, dx, dz, q: dx * dx + dz * dz || 1, r: e.hw, s: e.sw }, x, x + dx, z, z + dz); }
  for (const n of N.nodes) { const a = n.arms.filter(a => a.e.c < 4 && !a.e.one); if (a.length) put({ x: n.x, z: n.z, dx: 0, dz: 0, q: 1, r: Math.max(...a.map(a => a.e.hw)), s: Math.max(...a.map(a => a.e.sw)) }, n.x, n.x, n.z, n.z); }
  } }
const roadOut = (x, z) => { const o = roadOut0(x, z), k = RINGS.length && ringNear(x, z); return k ? Math.max(Math.min(o, ringOut(k, x, z)), ringIsle(k, x, z)) : o; }, oldOut = (x, z) => { const o = roadOut0(x, z, roadBits0), k = ringNear(x, z); return k && !k.n.junction ? Math.max(Math.min(o, ringOut(k, x, z)), ringIsle(k, x, z)) : o; }, roadOut0 = (x, z, bits = roadBits) => { // metres from the edge of the nearest street: less than nought on it
  const l = bits.get(roadCell(x, z)); let best = 99; if (l) for (const b of l) { const u = x - b.x, w = z - b.z, t = Math.max(0, Math.min(1, (u * b.dx + w * b.dz) / b.q)), d = Math.hypot(u - b.dx * t, w - b.dz * t) - b.r; if (d < best) { best = d; if (d < -STEP.lip) return d; } } return best;
};
const paveNow = (x, z) => paveOut(x, z, roadBits), paveOut = (x, z, bits = roadBits0) => { const l = bits.get(roadCell(x, z)); let best = 99; if (l) for (const b of l) { const u = x - b.x, w = z - b.z, t = Math.max(0, Math.min(1, (u * b.dx + w * b.dz) / b.q)); best = Math.min(best, Math.hypot(u - b.dx * t, w - b.dz * t) - b.r - b.s); } return best; }; // metres from the back of the nearest pavement
const MOUTH = [...ENTRY, ...PADDOCK].filter(q => !(q.h > .01) && roadOut(q.x, q.z) < STEP.mouth + 1); // where the raceway's own road meets a street, it slopes down to it
const inMouth = (x, z) => { let k = 0; for (const q of MOUTH) { const u = x - q.x, w = z - q.z; if (Math.abs(u) > 6 || Math.abs(w) > 6 || Math.abs(u * q.fx + w * q.fz) > .8) continue; k = Math.max(k, Math.min(1, (EW - Math.abs(u * q.fz - w * q.fx)) / STEP.lip)); } return k; };
const roadY = (x, z) => { // height of the ground here
  if (inYard(z)) { const o = Math.min(YARD.hw - Math.abs(z - YARD.z), x - YARD.x0 - 6, YARD.x1 - 6 - x); return o > 0 ? -STEP.drop * Math.min(1, o / STEP.lip) : 0; }
  const o = roadOut(x, z); if (o > .4 && RINGS.length) { const k = ringNear(x, z), r = k && Math.hypot(x - k.x, z - k.z); if (k && r < k.r) return domeAt(k, r); } if (o >= STEP.mouth) return 0; const y = o < 0 ? Math.min(1, -o / STEP.lip) : 0; if (o < -STEP.lip) return -STEP.drop;
  return -STEP.drop * Math.max(y, MOUTH.length ? inMouth(x, z) * (o <= 0 ? 1 : 1 - o / STEP.mouth) : 0);
};
const sit = m => { // stand a parked car on whatever is under its four wheels
  const e = m.elements, L = Math.hypot(e[0], e[2]) || 1, fx = e[0] / L, fz = e[2] / L, x = e[12], z = e[14], h = (u, v) => roadY(x + fx * u - fz * v, z + fz * u + fx * v), a = h(1.25, .72), b = h(1.25, -.72), c = h(-1.25, .72), d = h(-1.25, -.72);
  const X = new V3(fx, (a + b - c - d) / 5, fz).normalize(), W = new V3(-fz, (a + c - b - d) / 2.88, fx).normalize(); return m.makeBasis(X, new V3().crossVectors(W, X).normalize(), W).setPosition(x, (a + b + c + d) / 4, z);
};
const kerbT = canvasTex(512, 32, (g, w, h) => { // four stones in a row, with a joint between each
  for (let i = 0; i < 4; i++) { const v = [250, 238, 246, 232][i]; g.fillStyle = `rgb(${v},${v},${v - 3})`; g.fillRect(i * 128, 0, 128, h); for (let k = 0; k < 90; k++) { const d = v - 26 + (k * 37 + i * 11) % 44; g.fillStyle = `rgba(${d},${d},${d - 4},.5)`; g.fillRect(i * 128 + (k * 53 + i * 17) % 126, (k * 29) % 31, 2, 2); } g.fillStyle = '#6b665e'; g.fillRect(i * 128, 0, 3, h); }
}); kerbT.wrapS = kerbT.wrapT = T.RepeatWrapping;
const kerbFace = '#77726a', kerbTop = '#aeaaa2', LONG = STEP.long * 4;
const kerbLine = (b, p, w, col) => { // like ribbon, both sides at once, with the stones running along the street
  const k = C(col); let was, s = 0; const v = (q, u) => { b.p.push(q[0], 0, q[1]); b.n.push(0, 1, 0); b.c.push(k.r, k.g, k.b); b.u.push(u, .5); };
  for (let i = 0; i < p.length; i++) { const a = p[Math.max(0, i - 1)], c = p[Math.min(p.length - 1, i + 1)], L = Math.hypot(c[0] - a[0], c[1] - a[1]) || 1, nx = (c[1] - a[1]) / L * w, nz = -(c[0] - a[0]) / L * w; if (i) s += Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]); const now = [[p[i][0] - nx, p[i][1] - nz], [p[i][0] + nx, p[i][1] + nz], s / LONG]; if (was) for (const [q, u] of [[was[0], was[2]], [now[1], now[2]], [was[1], was[2]], [was[0], was[2]], [now[0], now[2]], [now[1], now[2]]]) v(q, u); was = now; }
};
const kerbRing = (b, x, z, r, col) => { const k = C(col), N = 28, turns = Math.max(1, Math.round(PI * 2 * r / STEP.long)) / 4; for (let i = 0; i < N; i++) { const a = i / N, c = (i + 1) / N; for (const [q, u] of [[null, a], [c, c], [a, a]]) { b.p.push(q === null ? x : x + Math.cos(q * PI * 2) * r, 0, q === null ? z : z + Math.sin(q * PI * 2) * r); b.n.push(0, 1, 0); b.c.push(k.r, k.g, k.b); b.u.push(u * turns, .5); } } };
// The road is cut into the ground: first its outline marks a hole at pavement height, then the kerb's face, the road and its markings are painted lower down and only inside the hole.
// So the near kerb hides the edge of the road, the far one shows its face, and junctions need no special corners.
// The road goes on first and counts each spot it covers, so nothing is painted twice: the face only fills what the road left (1), the markings only go on the road (2).
const inHole = (m, n = 1, count) => { Object.assign(m.material, { stencilWrite: true, stencilFunc: T.EqualStencilFunc, stencilRef: n, stencilZPass: count ? T.IncrementStencilOp : T.KeepStencilOp }); return m; };
const cutOut = (b, order) => { const m = add(b.build(), new T.MeshBasicMaterial({ colorWrite: false, depthWrite: false, depthFunc: T.AlwaysDepth, stencilWrite: true, stencilFunc: T.AlwaysStencilFunc, stencilRef: 1, stencilZPass: T.ReplaceStencilOp }), false, false); m.renderOrder = order; m.frustumCulled = false; return m; };
const low = () => { const b = new Batch(); b.y = -STEP.drop; return b; };
const mouths = (hole, rd) => { // the raceway's road, where it slopes down to a street
  for (const l of [ENTRY, PADDOCK]) for (let i = 1; i < l.length; i++) { const q = l[i - 1], r = l[i]; if (!MOUTH.includes(q) || !MOUTH.includes(r)) continue;
    const w = l === ENTRY ? EW : 3.4, P = (q, s) => { const x = q.x + q.fz * w * s, z = q.z - q.fx * w * s, o = roadOut(x, z); return [x, z, -STEP.drop * clamp(1 - o / STEP.mouth, 0, 1)]; }, a = P(q, -1), b = P(q, 1), c = P(r, 1), d = P(r, -1); if (Math.min(a[2], b[2], c[2], d[2]) > -.001) continue;
    for (const t of [[a, b, c], [a, c, d]]) { flatTri(hole, ...t.map(v => [v[0], v[1]]), '#fff', 9); flatTri(rd, ...t, '#fff', 9); } }
};
const yard = new Batch(true), zebras = [];
{
  const gr = new Batch(), rough = new Batch(), pv = new Batch(), cb = new Batch(), green = new Batch(), prom = new Batch(), sand = new Batch(), side = new Batch(), kerb = new Batch(), kerb0 = new Batch(), rd0 = new Batch(), mk0 = new Batch(), hole = new Batch(), under = low(), rd = low(), mk = low(), wall = new Batch(), z = M.paving;
  for (const k in land) { polyFlat(gr, land[k], '#fff', 9); const p = land[k]; p.forEach((a, i) => { const b = p[(i + 1) % p.length]; if (Math.abs(a[0]) + Math.abs(a[1]) > 2600 && Math.abs(b[0]) + Math.abs(b[1]) > 2600) return; wall.quad(new V3(a[0], -7, a[1]), new V3(b[0] - a[0], 0, b[1] - a[1]), new V3(0, 7, 0), '#968d7c'); }); }
  polyFlat(pv, W2(z.centre), '#d2cdc4', 3); polyFlat(rough, W2(z.docks), '#c9c4ba', 8); polyFlat(rough, W2(z.industry), '#fff', 8); polyFlat(rough, W2(z.south), '#fff', 8); polyFlat(cb, W2(z.old), '#fff', 2.4);
  polyFlat(cb, W2([[970, 449], [1002, 449], [1002, 500], [970, 500]]), '#f6e3b8', 2.4); polyFlat(cb, W2([[545, 752], [597, 752], [597, 786], [545, 786]]), '#e6d3a8', 2.4);
  parks.forEach(p => polyFlat(green, p, '#dff0b8', 9)); for (const b of banks) ribbon(prom, b, 0, sideOf(b) * 4.4, '#dccfb4', 3);
  paths.forEach(p => ribbon(sand, p, -1.5, 1.5, '#fff', 5)); lakes.forEach(l => ribbon(sand, [...l, l[0]], -1.4, 1.4, '#fff', 5));
  for (const e of G.edges) { const w = e.hw + e.sw; ribbon(side, e.p, -w, w, e.c === 4 ? '#e6d9bc' : '#fff', 3); if (e.c === 4) continue; kerbLine(kerb, e.p, e.hw + STEP.stone, kerbTop); ribbon(hole, e.p, -e.hw, e.hw); ribbon(under, e.p, -e.hw - 3, e.hw + 3, kerbFace); ribbon(rd, e.p, -e.hw, e.hw, '#fff', 9); }
  for (const n of G.nodes) { const a = n.arms.filter(a => a.e.c < 4); if (!a.length) continue; if (n.junction) continue; const h = Math.max(...a.map(a => a.e.hw)), w = Math.max(...a.map(a => a.e.hw + a.e.sw)); disc(side, n.x, n.z, w, '#fff', 3); kerbRing(kerb, n.x, n.z, h + STEP.stone, kerbTop); disc(hole, n.x, n.z, h); disc(under, n.x, n.z, h + 3, kerbFace); disc(rd, n.x, n.z, h, '#fff', 9); }
  for (const k of RINGS) { // roundabouts (ring.js)
    polyFlat(side, ringEdge(k, 'sw'), '#fff', 3); polyFlat(hole, ringEdge(k, 0)); polyFlat(under, ringEdge(k, 3), kerbFace); polyFlat(rd, ringEdge(k, 0), '#fff', 9);
    k.arms.forEach((_, i) => { const p = ringRun(k, i, 0), q = ringRun(k, i, STEP.stone), c = C(kerbTop); let s = 0; const v = (e, u) => { kerb.p.push(e[0], 0, e[1]); kerb.n.push(0, 1, 0); kerb.c.push(c.r, c.g, c.b); kerb.u.push(u / LONG, .5); }; for (let j = 1; j < p.length; j++) { const l = Math.hypot(p[j][0] - p[j - 1][0], p[j][1] - p[j - 1][1]), t = s + l; for (const [e, u] of [[p[j - 1], s], [p[j], t], [q[j], t], [p[j - 1], s], [q[j], t], [q[j - 1], s]]) v(e, u); s = t; } });
    for (const q of k.arms) { const w = '#f1efe8', at2 = (u, v) => ringPt(k, q, u, v), [a, b, P, e] = q.isle; if (q.one !== 'on') for (const u of [k.F.line - .95, k.F.line - .5]) for (let v = q.one ? -q.hw + .5 : 1.1; v < q.hw + .1; v += .95) { const c = at2(u, v); patch(mk, c[0], c[1], q.v[0], q.v[1], .6, .2, w); } // give way
      if (k.mini || q.one) continue;
      for (const s of [-1, 1]) { ribbon(mk, [at2(b - .5, s * (e + .25)), at2(q.dash - 1, s * .07)], -.06, .06, w); ribbon(mk, [at2(a - .2, s * (P + .25)), at2(b - .5, s * (e + .25))], -.06, .06, w); } for (let u = q.slab ? b + 1 : a + .6; u < q.dash - 3; u += 1.7) { const t = u < b ? P + (e - P) * (u - a) / (b - a) + .15 : (e + .15) * (1 - (u - b) / (q.dash - b)); ribbon(mk, [at2(u, -t), at2(u + 1, t)], -.1, .1, w); } } // the hatching that leads up to it
    if (k.mini) { const w = '#f1efe8', C2 = (r, a) => [k.x + Math.cos(a) * r, k.z + Math.sin(a) * r]; polyFlat(mk, Array.from({ length: 24 }, (_, i) => C2(k.r, i / 24 * TAU)), w); for (let j = 0; j < 3; j++) { const a = k.arms[0].a + .3 + j * TAU / 3, A = 3.3; ribbon(mk, Array.from({ length: 9 }, (_, i) => C2(A, a + i / 8 * .85)), -.12, .12, w); polyFlat(mk, [C2(A - .5, a + .84), C2(A, a + 1.22), C2(A + .5, a + .84)], w); } }
  }
for (const e of G0.edges) { if (e.c > 2 || e.len <= 62) continue; const m = G.at(e, e.len / 2), zn = zoneAt(m[0], m[1]); if (!(at(m[0], m[1]) & LAND) || e.id % (zn === 'centre' || zn === 'old' ? 2 : 4)) continue; e.zeb = e.len / 2; zebras.push(e); e.lost = true; // the crossings stay where they were, if the road under them did
    for (const f of G.edges) { if (f.c !== e.c || f.zeb) continue; for (let s = 24; s < f.len - 24; s += .5) { const q = G.at(f, s); if (Math.hypot(q[0] - m[0], q[1] - m[1]) < .5) { f.zeb = f.a === undefined ? 0 : Math.abs(s - f.len / 2) < .6 ? f.len / 2 : s; e.lost = false; break; } } if (!e.lost) break; } }
  const pt = (e, s, o) => G.lane(e, 0, s, o), white = '#f1efe8';
  for (const e of G.edges) {
    if (e.c > 3) continue; const a = e.a.ring ? armRing(e, 0).dash : e.trim[0], b = e.len - (e.b.ring ? armRing(e, 1).dash : e.trim[1]), m = pt(e, e.len / 2, 0), zn = zoneAt(m[0], m[1]), busy = zn === 'centre' || zn === 'old';
    if (e.zeb) { for (let k = -e.hw + .55; k < e.hw; k += 1.15) { const q = pt(e, e.zeb, k); patch(mk, q[0], q[1], q[2], q[3], 3, .58, white); } }
    for (let s = a + 2; s < b - 2; s += e.c === 1 ? 6 : 8) { if (e.zeb && Math.abs(s - e.zeb) < 7) continue; const q = pt(e, s + 1.2, 0); patch(mk, q[0], q[1], q[2], q[3], e.c === 1 ? 3.2 : 2, .13, '#e9e7df'); }
    for (const d of [0, 1]) { const n = d ? e.a : e.b; if (n.arms.length < 3 || n.ring) continue; const q = G.lane(e, d, e.len - e.trim[1 - d] + .6, e.hw / 2); patch(mk, q[0], q[1], q[2], q[3], n.signal ? .4 : .22, e.hw - .5, white); }
    if (e.c === 1 && busy && b - a > 12) { const p = []; for (let s = a; s <= b; s += 4) p.push(pt(e, s, 0)); for (const o of [e.hw - .35, e.hw - .6]) for (const s of [-1, 1]) ribbon(mk, p, s * o - .06, s * o + .06, '#e9c135'); }
  }
  for (const [x, y, w, h, r] of M.pitches) {
    const cx = X(x), cz = Z(y), fx = Math.cos(r), fz = Math.sin(r), L = w * K, D = h * K, ln = (u, v, l, d) => patch(mk0, cx + fx * u - fz * v, cz + fz * u + fx * v, fx, fz, l, d, '#f4f6ee');
    for (let k = 0; k < 10; k++) patch(green, cx + fx * (k - 4.5) * L / 10, cz + fz * (k - 4.5) * L / 10, fx, fz, L / 10, D, k % 2 ? '#d4ee9e' : '#b9d986', 9);
    ln(0, 0, .14, D); ribbon(mk0, Array.from({ length: 29 }, (_, i) => [cx + Math.cos(i / 14 * PI) * 9.1, cz + Math.sin(i / 14 * PI) * 9.1]), -.07, .07, '#f4f6ee');
    for (const s of [-1, 1]) OBJ('Goal', cx + fx * s * L / 2, cz + fz * s * L / 2, -r, () => {
      const gx = s * L / 2; ln(0, s * D / 2, L, .14); ln(gx, 0, .14, D); ln(s * L * .35, 0, .14, D * .55); for (const t of [-1, 1]) ln(s * L * .425, t * D * .275, L * .15, .14);
      for (const t of [-1, 1]) { const q = [cx + fx * gx - fz * t * 3.6, cz + fz * gx + fx * t * 3.6]; S.box(q[0], 0, q[1], .12, 2.4, .12, '#fff'); solid(q[0], q[1], .2, .2, 2.4); } S.box(cx + fx * gx, 2.4, cz + fz * gx, .12, .12, 7.3, '#fff', -r);
    });
  }
  raceGround({ green, sand, side, kerb: kerb0, rd: rd0, mk: mk0 }); mouths(hole, rd);
  for (const S of SLIPS) for (let i = 1; i < S.q.length; i++) { const a = S.q[i - 1], b = S.q[i]; if (b.s > S.d0 + 3 || b.s < 20) continue; const P = (q, o) => [q.x + q.fz * o * SW2, q.z - q.fx * o * SW2, Math.min(0, q.h)], p = P(a, -1), q = P(b, -1), r = P(b, 1), t = P(a, 1); for (const k of [[p, q, r], [p, r, t]]) { flatTri(hole, ...k.map(v => [v[0], v[1]]), '#fff', 9); flatTri(rd, ...k, '#fff', 9); } }
  add(wall.build(), propMat, false).renderOrder = -40; layer(gr, grassT, -30); layer(rough, roughT, -29); layer(pv, paving, -28.5); layer(cb, cobble, -28); layer(green, grassT, -27); layer(prom, paving, -26); layer(sand, dirtT, -25); layer(side, paving, -23); layer(kerb, kerbT, -22); layer(kerb0, null, -21.9); layer(rd0, asphalt, -21.8); layer(mk0, null, -21.7); cutOut(hole, -21.5); inHole(layer(rd, asphalt, -21.4), 1, true); inHole(layer(under, null, -21)); inHole(layer(mk, null, -20), 2);
}

// ---------- buildings ----------
const bl = tracked([]), glows = tracked([], 'glows'), roofs = tracked([]), stacks = tracked([]), glass = new Batch(true), signs = new Batch(true);
// style: 0 glass, 1 windows in brick or stone, 2 brick home, 3 ribbon windows, 4 plain, 6 warehouse, 7 timber framed. shop: glazed ground floor
const B = (x, z, w, d, h, style, col, { y = 0, ry = 0, shop = true, hit = true } = {}) => { bl.push({ m: mat4(x, y, z, ry, w, h, d), c: col, s: [style, R() * 97, y || (shop ? 0 : 1)] }); if (hit) solid(x, z, w, d, y + h, y - .5, ry); };
const parapet = (x, z, w, d, y, col, ry = 0, h = .8) => { for (const s of [-1, 1]) { LB(x, z, ry, 0, y, s * d / 2, w + .4, h, .4, col); LB(x, z, ry, s * w / 2, y, 0, .4, h, d, col); } };
const gable = (x, y, z, ry, w, rh, d, c, wall) => roofs.push({ m: mat4(x, y, z, ry, w, rh, d), c, wall });
const stack = (x, y, z, ry, c) => stacks.push({ m: mat4(x, y, z, ry), c });
const board = (b, x, y, z, nx, nz, w, h, uv) => { const ux = nz, uz = -nx; b.quad(new V3(x - ux * w / 2, y - h / 2, z - uz * w / 2), new V3(ux * w, 0, uz * w), new V3(0, h, 0), '#fff', uv); };
const SHOPS = ['Riverview Chippy', 'Rewind Video', 'Turner\'s Butchers', 'Star News', 'The Anchor', 'Crusty Cob Bakery', 'Greasy Spoon Café', 'Spin City Records', 'Golden Kebab', 'Kwik Cuts', 'Pound Basket', 'The Fox & Hound', 'Taj Palace', 'Dockside Bookies', 'Fruit & Veg', 'Corner Off-Licence', 'Pixel Arcade', 'Electrics & TV', 'Threads', 'Sparkle Dry Cleaners', 'Sunseeker Travel', 'Bell\'s Chemist', 'The Red Barge', 'Branschurch Books'];
const PAINT = ['#b3262e', '#0f4f5c', '#21406f', '#d98a1f', '#55305f', '#1f5a3c', '#e2d6bd', '#2b2b30'];
const signT = canvasTex(1024, 1536, g => { SHOPS.forEach((s, i) => { const x = i % 2 * 512, y = (i >> 1) * 128, c = PAINT[(i * 3 + (i >> 3)) % 8]; g.fillStyle = c; g.fillRect(x, y, 512, 128); g.strokeStyle = g.fillStyle = c === '#e2d6bd' ? '#3b2a20' : '#fff3d6'; g.lineWidth = 4; g.strokeRect(x + 9, y + 9, 494, 110); g.font = i % 3 ? '700 58px "Barlow Condensed","Arial Narrow",Arial' : 'italic 700 50px Georgia,serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(s, x + 256, y + 67, 450); }); });
const shopSigns = (x, z, ry, w, d, low) => {
  const nx = Math.sin(ry), nz = Math.cos(ry), n = Math.max(1, Math.floor(w / 8.5)), sw = low?.w || Math.min(5.2, w / n - .8), sh = low?.h || (low ? .8 : 1.15), y = low?.y || (low ? 2.95 : 4.15); fronting = true;
  for (let q = 0; q < n; q++) {
    const a = low?.a ?? (q + .5) / n * w - w / 2, i = R() * SHOPS.length | 0, u = i % 2 / 2, v = 1 - ((i >> 1) + 1) / 12, p = loc(x, z, ry, a, d / 2 + .25);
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
// ---------- the dock sheds: three kinds (from the user's three photos, 2026-12-28) ----------
// 0: a long shed of ribbed metal over a concrete base, with see-through strips and tall shutters. 1: an old concrete shed with a row of barrel roofs, a canopy and a loading platform. 2: a white transit shed with shutters all along the front.
// The great one on the quay is kind 0; the plots nearest the water get a mix. Each is made to the size of its own plot
const docks = tracked([]), berths = new Batch(true), DOCKC = [['#a9b0b1', '#9fa9a6', '#a4adb5'], ['#a39a86', '#9b9484', '#aaa08a'], ['#d9dedd', '#d3dad8', '#dcdcd4']];
const dockSrc = new Set(Object.values(RV.locked || {}).map(v => v.src)), dockSide = (x, z) => { const id = 'warehouse@' + x.toFixed(1) + ',' + z.toFixed(1); return x > 580 && z < -430 && zoneAt(x, z) === 'docks' && !RV.locked?.[id] && !dockSrc.has(id); }; // the plots by the water; none that has been moved or copied by hand
const berthT = canvasTex(1024, 1536, g => { for (let i = 0; i < 24; i++) { const x = i % 2 * 512, y = (i >> 1) * 128; g.fillStyle = '#1b3f8f'; g.fillRect(x, y, 512, 128); g.strokeStyle = g.fillStyle = '#f4f6f4'; g.lineWidth = 4; g.strokeRect(x + 7, y + 7, 498, 114); g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '700 60px Arial,sans-serif'; g.fillText((i ? 'TRANSIT SHED ' : 'QUAY SHED ') + (i + 1), x + 256, y + 50, 470); g.font = '600 26px Arial,sans-serif'; g.fillText('COPPERWORTH DOCKS', x + 256, y + 98, 450); } });
const dockUp = (x, z, w, d, ry, st, seed, big) => {
  const n = docks.length, E = big ? 10.6 : [7.4, 5.5, 6.4][st], c = DOCKC[st][seed % 3], info = making.dock = { style: st, seed, w, d, h: E, big: !!big };
  docks.push({ m: mat4(x, 0, z, ry), c, s: [0, seed + 1000, -36e7] }); const box = (a0, a1, b0, b1, y1) => { const p = loc(x, z, ry, (a0 + a1) / 2, (b0 + b1) / 2); solid(p[0], p[1], a1 - a0, b1 - b0, y1, -.5, ry); }, W = w / 2, f = d / 2;
  const sign = (a, b, y, W1, r) => { const i = n % 24, u = i % 2 / 2, v = 1 - ((i >> 1) + 1) / 12, p = loc(x, z, ry, a, b); board(berths, p[0], y, p[1], Math.sin(ry + r), Math.cos(ry + r), W1, W1 / 4, [u + .001, v + .001, u + .499, v + .0823]); };
  if (st === 1) { const L = info.lay = quayLay(w, d); box(-W, L.x1, -f, L.fm, E); if (L.x1 < W) box(L.x1, W, -f + 1.5, L.fa, 3.5); box(-W + 1.5, L.x1, L.fm, f - .2, 1.1); for (let i = 0; i < 4; i++) box(-W + i * .375, -W + (i + 1) * .375, L.fm, f - .2, .275 * (i + .0) + .22); sign(-W + Math.min(4.6, w * .22), L.fm + .42, 4.98, 2.6, 0); return; }
  box(-W, W, -f, f, E); if (st === 2) { sign(-W + 2.6, f + .2, E - .85, 3.4, 0); sign(W + .09, Math.min(f - 2.4, d * .33), E - .9, 3.2, PI / 2); return; }
  sign(big ? -W + 3.3 : -W + 2.6, f + .09, big ? 6.6 : 5, big ? 4.4 : 3.2, 0); if (!big) return; sign(W + .09, 5, 6.6, 5, PI / 2); sign(W - 4.5, -f - .09, 6.6, 5, PI);
  box(-W - 3.1, -W - .5, f - 5.2, f - 2.6, 2.6); box(DOCKAT.crate - 1.7, DOCKAT.crate + 1.7, f + .3, f + 2.4, 2); box(DOCKAT.stair - .5, DOCKAT.stair + .5, f + .3, f + 2.7, 1.6);
};
const DOCKAT = { crate: 9.5, stair: -21.6 }, quayLay = (w, d) => { const an = w > 27 ? 6.4 : 0, x1 = w / 2 - an, fm = d / 2 - 3.1; return { an, x1, fm, fa: fm - .6, n: Math.max(2, Math.round((x1 + w / 2) / 6)) }; }; // the barrel roofed one: a low office at the end if there's room, the platform along the front, and how many barrels
{ // docks: big shed, cranes, containers, ships
  let [x, z] = spot(1055, 128); x += 4; claim(x, z, 90, 46, 0); OBJ('Dock shed', x, z, 0, () => { const q = R() * 97; dockUp(x, z, 82, 34, 0, 0, Math.min(999, Math.floor(q / 97 * 1000)), true); }); // clear of the road on its west side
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
// ---------- the 1930s semi: a pair of houses under one hipped roof, with curved bays (from the user's photo, 2026-12-27) ----------
// Every pair shares one shape; its colours come with each copy. s on the big part: roof colour, a seed from 0 to 999, and the colour of the rendered upstairs (0: brick all the way up)
const semis = tracked([]), porches = tracked([]), glazed = tracked([]), dishes = tracked([]), fronts = tracked([]), hedges = tracked([]);
const SEMI = { w: 13.6, d: 9, top: 5.5, door: 5.4, bay: 2.4, wide: 1.6, out: .6 }, HEX = c => parseInt(c.slice(1), 16); // door and bay: how far their middles are from the party wall
const SEMIBRICK = { '#a5523d': '#b0683f', '#8f4436': '#a25a38', '#b06a4e': '#b97349', '#9b6a52': '#a66d49', '#7c4a41': '#8d5136', '#a87f62': '#b48258' }, SEMIROOF = { '#4a4d55': '#6b5f57', '#54565c': '#756558', '#3f434a': '#5e534c', '#5d5a5a': '#7d6a5b', '#8e4534': '#94654b', '#7d3d30': '#84583f', '#9a5540': '#9d7054', '#6e3a30': '#79503f' };
const semiTrim = (seed, half) => [0, 0, 0, 0, 1, 1, 2][Math.floor(seed / (1 + 6 * half)) % 7]; // 0 white, 1 dark brown, 2 cream; half 0 is on the left from the street. The shader works it out the same way
const semiUp = (x, z, w, d, ry, brick, c, roof, q, set, edge) => {
  const seed = Math.min(999, Math.floor(q / 97 * 1000)), b = SEMIBRICK[brick] || brick, up1 = c === brick ? 0 : HEX(c), rf = HEX(SEMIROOF[roof] || roof), k = d / SEMI.d, info = making.semi = { seed, up: up1, end: [] };
  semis.push({ m: mat4(x, 0, z, ry, 1, 1, k), c: b, s: [rf, seed, up1] }); solid(x, z, w, d, SEMI.top, -.5, ry);
  for (const half of [0, 1]) { const s = half ? 1 : -1, p = loc(x, z, ry, s * SEMI.bay, d / 2 + .25 * k), at = loc(x, z, ry, s * SEMI.door, d / 2); solid(p[0], p[1], SEMI.wide * 1.7, .5 * k, SEMI.top, -.5, ry);
    const kind = Math.floor(seed / (2 + 9 * half)) % 3; info.end[half] = kind; if (kind === 1) { porches.push({ m: mat4(at[0], 0, at[1], ry), c: b, s: [rf, seed + 1000 * (half + 1), 0] }); const o = loc(x, z, ry, s * SEMI.door, d / 2 + .65); solid(o[0], o[1], 2.3, 1.3, 2.4, -.5, ry); } else if (kind === 2) glazed.push({ m: mat4(at[0], 0, at[1], ry), c: b, s: [rf, seed + 1000 * (half + 1), 0] }); // 0: an open porch set back in the wall
  }
  if (seed % 4 === 0) { const p = loc(x, z, ry, (seed % 8 ? .5 : -.5), d / 2); dishes.push({ m: mat4(p[0], 3.35, p[1], ry), c: b, s: [rf, seed, 0] }); }
  const f = d / 2 + set + .15, g = hedge.includes(edge), n = loc(x, z, ry, -.75, f), l = loc(x, z, ry, 0, f), me0 = making; // the name and spot are the ones it always had, so saved edits still find it
  OBJ(g ? 'Hedge' : 'Garden wall', n[0], n[1], ry, ob => { me0.semi.front = ob; (g ? hedges : fronts).push({ m: mat4(l[0], 0, l[1], ry), c: g ? edge : b, s: [rf, seed, 0] }); const t = g ? .6 : .26, h = g ? 1.05 : .8; solid(l[0], l[1], 9.8, t, h, -1, ry); for (const s of [-1, 1]) { const e = loc(x, z, ry, s * 6.35, f); solid(e[0], e[1], .9, t, h, -1, ry); } });
};
// ---------- the 1930s detached house: pebbledash over brick, an angled bay and a tiled canopy over the door (from the user's picture, 2026-12-26) ----------
// Two shapes, one the mirror of the other: 0 has the door on the left as you face it, 1 on the right
const solos = [tracked([]), tracked([])], soloWalls = [tracked([]), tracked([])], soloHedges = [tracked([]), tracked([])];
const SOLO = { w: 9, d: 9, top: 5.5, door: 2.35, bay: 1.7, wide: 1.85, flat: 1.15, out: .7 }, SOLOBRICK = { '#a5523d': '#9c7048', '#8f4436': '#8a6041', '#b06a4e': '#a97d52', '#9b6a52': '#94704f', '#7c4a41': '#7d5a40', '#a87f62': '#ab8a61' }, DASHES = ['#bdb7aa', '#c9c2b4', '#b3aea3', '#cfc5b0', '#d9d2c2'], LOWHEDGE = ['#6f7f62', '#5f7a45', '#7b8a6c', '#4f7038'];
const soloUp = (x, z, w, d, ry, brick, c, roof, q, set, edge) => {
  const seed = Math.min(999, Math.floor(q / 97 * 1000)), k = d / SOLO.d, m = Math.floor(seed / 13) % 2, s = m ? 1 : -1, b = SOLOBRICK[brick] || brick, dash = HEX(c === brick ? DASHES[seed % 5] : c), rf = HEX(SEMIROOF[roof] || roof), S1 = [rf, seed + 1000, dash], g = hedge.includes(edge), info = making.solo = { seed, m, plain: c === brick, hedge: g };
  solos[m].push({ m: mat4(x, 0, z, ry, 1, 1, k), c: b, s: S1 }); solid(x, z, w, d, SOLO.top, -.5, ry); const p = loc(x, z, ry, -s * SOLO.bay, d / 2 + SOLO.out * k / 2), o = loc(x, z, ry, s * SOLO.door, d / 2 + .25 * k); solid(p[0], p[1], 3, SOLO.out * k, SOLO.top, -.5, ry); solid(o[0], o[1], 2.3, .5 * k, 2.5, -.5, ry);
  const f = d / 2 + set + .15, n = loc(x, z, ry, -.75, f), l = loc(x, z, ry, 0, f);
  OBJ(g ? 'Hedge' : 'Garden wall', n[0], n[1], ry, ob => { info.front = ob; (g ? soloHedges : soloWalls)[m].push({ m: mat4(l[0], 0, l[1], ry), c: g ? LOWHEDGE[seed % 4] : b, s: S1 }); for (const [a, e] of [[-4.5, -SOLO.door - .75], [-SOLO.door + .75, 4.5]]) { const t = loc(x, z, ry, -s * (a + e) / 2, f); solid(t[0], t[1], e - a, g ? .7 : .26, g ? .65 : .8, -1, ry); } });
};
// ---------- the terrace: narrow brick houses packed together, straight on to the pavement (from the user's photo, 2026-12-27) ----------
// Every plot keeps its name and spot. It holds two houses (one where there's no room), stretched sideways to meet the plots next door, moved up to the pavement, with a back yard where the back of the old house stood
const terraces = tracked([]), yardsB = tracked([]), TERR = { w: [6.4, 8.95], d: 9, up: 3.85, join: 4.2 }; // w: how wide the shape is for one house and for two; up: how far forward; join: the widest gap that is closed
const TERRBRICK = { '#a5523d': '#b4573a', '#8f4436': '#a34a32', '#b06a4e': '#ba6440', '#9b6a52': '#ad5d40', '#7c4a41': '#994c36', '#a87f62': '#b56c46' };
const terrUp = (x, z, w, d, ry, h, c, brick, roof, q, set) => {
  const seed = Math.min(999, Math.floor(q / 97 * 1000)), T1 = { x, z, d, ry, h, floors: h > 7 ? 3 : 2 }, b = TERRBRICK[brick] || brick, info = making.terr = { seed, d, floors: T1.floors, painted: c !== brick && seed % 4 === 0 };
  const e = { m: mat4(x, 0, z, ry), c: b, s: [HEX(roof), seed, info.painted ? -2 - HEX(c) : -1], T: T1 }; T1.ob = making; terraces.push(e); T1.b = solid(x, z, w, d, h, -.5, ry);
  const f = d / 2 + set + .15, l = w - 1.5, p = loc(x, z, ry, -.75, f); OBJ('Garden wall', p[0], p[1], ry, ob => { info.front = ob; T1.wall = ob; T1.y = { m: mat4(p[0], 0, p[1], ry), c: b, s: [HEX(roof), seed, -1] }; yardsB.push(T1.y); T1.wb = solid(p[0], p[1], l, .24, .75, -1, ry); });
};
// ---------- Branschurch's timber framed houses (from the user's photo of an old oak beamed house, 2026-12-27) ----------
// White plaster between close-set oak posts, each floor leaning out over the one below, a great gable to the street with another roof crossing behind it, and an open porch cut into one corner. Those with a shop have an oak shopfront instead, under the same signs as before
const tudors = tracked([]), TUD = { w: 7.7, d: 10, ground: 2.65, shop: 3.5, floor: 2.5, out: .32, rise: 4.3, porch: 1.75, deep: 1.6, tall: 8.6 }; // out: how far each floor leans over the last; porch and deep: its width and how far in the door is; tall: built this high or more, it gets a third floor
const TUDWALL = { '#efe3c8': '#f3efe6', '#f2ead9': '#f5f2ec', '#e9dccb': '#eee8dc', '#e6d3a8': '#ecdcb4', '#d9b9a0': '#e2c3a6' };
const tudorUp = (x, z, w, d, ry, h, c, shop, tile, q) => {
  const seed = Math.min(999, Math.floor(q / 97 * 1000)), floors = h > TUD.tall ? 3 : 2, side = shop || seed % 2 ? 1 : -1, H = (shop ? TUD.shop : TUD.ground) + TUD.floor * (floors - 1), sx = w / TUD.w, sz = d / TUD.d; making.tudor = { seed, floors, shop, side, w, d, h: H, c };
  tudors.push({ m: mat4(x, 0, z, ry, sx, 1, sz), c: TUDWALL[c] || c, s: [HEX(tile), seed + 1000, -3e7] });
  if (shop) { solid(x, z, w, d, H, -.5, ry); return; }
  const p = TUD.deep * sz, o = TUD.porch * sx, S1 = (a, b, W, D, top, bot) => { const t = loc(x, z, ry, a, b); solid(t[0], t[1], W, D, top, bot, ry); }; S1(0, -p / 2, w, d - p, H, -.5); S1(-side * o / 2, d / 2 - p / 2, w - o, p, H, -.5); S1(side * (w / 2 - .11), d / 2 - .11, .22, .22, H, -.5); S1(0, d / 2 - p / 2, w, p, H, TUD.ground - .15); // you can stand in the porch
};
// ---------- Branschurch's plain fronted houses: honey coloured stone with an arched door (from the user's photo, 2026-12-27) ----------
// Rough stone in courses, smooth stone round every opening, tall sash windows, a mossy stone roof between coped gables, and iron railings along the pavement
const stones = tracked([]), irons = tracked([]), STO = { w: 7.7, d: 10, h: 6.1, floor: 2.6, rise: 4.5, tall: 8.6, rail: 1.08 }; // tall: built this high or more, it gets a third floor; rail: how far in front the railings stand
const STOWALL = { '#a5523d': '#c4a066', '#8f4436': '#b7935c', '#b06a4e': '#cba970', '#9b6a52': '#bda276', '#7c4a41': '#ad9468', '#a87f62': '#c6ae82', '#efe3c8': '#d2b987', '#f2ead9': '#d5c298', '#e6d3a8': '#cfae72', '#e9dccb': '#c9b998', '#d9b9a0': '#c8a479' };
const stoneUp = (x, z, w, d, ry, h, c, q, set) => {
  const home = Math.hypot(x - 537.69, z + 178.382) < .5; // the one you can go into: a blue door, a lantern and no railings in the way
  let seed = Math.min(999, Math.floor(q / 97 * 1000)); if (home) while (Math.floor(seed / 3) % 6 !== 1 || (v => v - Math.floor(v))(Math.sin(seed * 12.9898 + 14 * 4.137 + 1.7) * 437.585) > .6) seed = (seed + 1) % 1000; const floors = h > STO.tall && !home ? 3 : 2, H = STO.h + STO.floor * (floors - 2), sx = w / STO.w, col = STOWALL[c] || c, s = [0, seed + 1000, -5e7], F = d / 2 + STO.rail; solid(x, z, w, d, H, -.5, ry);
  const room = [-1, -.5, 0, .5, 1].every(k => { const p = loc(x, z, ry, k * w / 2, F + .14); return paveOut(p[0], p[1]) > .02 && at(p[0], p[1]) & LAND; }), rail = !home && set > .2 && room && seed % 10 < 7; making.stone = { seed, floors, w, d, h: H, c: col, rail };
  stones.push({ m: mat4(x, 0, z, ry, sx, 1, d / STO.d), c: col, s }); if (!rail) return; const p = loc(x, z, ry, 0, d / 2); irons.push({ m: mat4(p[0], 0, p[1], ry, sx, 1, 1), c: col, s });
  const S1 = (a, b, W, D) => { const t = loc(x, z, ry, a, b); solid(t[0], t[1], W, D, 1.15, -.5, ry); }, g = .56 * sx, l = w / 2 - g; for (const t of [-1, 1]) { S1(t * (g + l / 2), F, l, .16); S1(t * (w / 2 - .08), d / 2 + STO.rail / 2, .1, STO.rail); }
};
// ---------- Branschurch's red brick shops: Victorian brick and terracotta under curved gables (from the user's photo of an old lads' club, 2026-12-27) ----------
// Two fronts, both from the photo: one great gable, or a pair of small ones with a pier between. A shop window on one side with the shop's sign where the photo has lettered panels, and a grand doorway on the other
const redshops = tracked([]), RED = { w: 7.7, d: 10, h: 7.6, bay: 1.87, sign: 3.1, signW: 2.86, signH: .7 }; // h: up to the big cornice; bay: how far the middle of each half is from the middle; sign: how high the middle of the sign is
const REDWALL = { '#a5523d': '#9c4a37', '#8f4436': '#8a3f33', '#b06a4e': '#a5523c', '#9b6a52': '#94493a', '#7c4a41': '#833d34', '#a87f62': '#a2533f', '#efe3c8': '#98463a', '#f2ead9': '#a04d38', '#e6d3a8': '#8f4335', '#e9dccb': '#a85741', '#d9b9a0': '#8d4538' };
const redSeed = q => Math.min(999, Math.floor(q / 97 * 1000)), redSide = q => Math.floor(redSeed(q) / 2) % 2 ? 1 : -1; // 1: the doorway is on the right as you face it
const redSign = (q, w) => ({ a: -redSide(q) * RED.bay * w / RED.w, y: RED.sign, w: RED.signW * w / RED.w, h: RED.signH });
const redUp = (x, z, w, d, ry, c, q) => {
  const seed = redSeed(q), side = redSide(q), twin = seed % 5 < 2, col = REDWALL[c] || c; making.red = { seed, side, twin, w, d, h: RED.h, c: col };
  redshops.push({ m: mat4(x, 0, z, ry, w / RED.w, 1, d / RED.d), c: col, s: [HEX(SLATE[seed % 4]), seed + 1000, -7e7] }); solid(x, z, w, d, RED.h, -.5, ry);
};
// ---------- the plain blocks behind Romsley's streets: 1930s brick offices (from the user's photo, 2026-12-27) ----------
// Warm brick, a darker banded ground floor on a pale stone base, a middle part standing forward up to a ledge below the top floor, one narrow window at each end, and an arched way in
const offices = tracked([]), BLK = { d: 12, end: 1.9, bay: 2.3, first: 3.95, floor: 3.05, back: .3 }, BLKH = n => BLK.first + (n - 1) * BLK.floor + .2, BLKW = k => 2 * BLK.end + k * BLK.bay; // end: the part each side with the narrow window; first: where the first floor starts; back: how far the ends are set back
const BLKWALL = { '#a5523d': '#9f5a3c', '#8f4436': '#924f37', '#b06a4e': '#a96341', '#9b6a52': '#9a5b3b', '#7c4a41': '#8b4a34', '#a87f62': '#a56643' };
const blockUp = (x, z, w, d, ry, h, c, q) => {
  const seed = Math.min(999, Math.floor(q / 97 * 1000)), bays = w < 13 ? 3 : 5, floors = h < 10.5 ? 3 : 4, col = BLKWALL[c] || c, H = BLKH(floors); making.block = { seed, bays, floors, w, d, h: H, c: col };
  offices.push({ m: mat4(x, 0, z, ry, w / BLKW(bays), 1, d / BLK.d), c: col, s: [0, seed + 1000, -9e7] }); solid(x, z, w, d, H, -.5, ry);
};
// ---------- Romsley's big shop buildings: four London fronts (from the user's four photos, 2026-12-27) ----------
// 0: a 1960s office slab over black granite; 1: cream stucco with corner blocks and hoods over the windows; 2: white stone with giant arches; 3: striped red brick and stone under a slate attic
// The old "long windows" shops (from three more photos, 2026-12-27). 4: pale stone grid with a glass bay and a glass top floor; 5: low strips of clear and pale green glass; 6: a wall of mirror glass
// Every one keeps its name and spot, and stretches sideways to meet the building next door, so the streets have no gaps. Shopfronts fill the ground floor, each with its own sign
const highs = tracked([]), HIGH = { d: 16, join: 9, end: 4, unit: [6.4, 6.4, 5.6, 6.4, 6.4, 6.4, 6.4], open: [5.5, 5.5, 4.5, 5.6, 5.6, 5.5, 5.8], sign: [[3.95, .95], [3.72, .78], [4.12, .9], [3.9, .95], [3.74, .76], [3.62, .72], [4.08, .8]], more: 2 }; // join: the widest gap that is closed; end: how far a row's end may run on; unit: how wide each shop is; open: its opening; sign: the middle and height of its sign; more: about how much taller than the old ones
const HIGHN = [[2, 3, 5, 8, 11], [2, 3, 4], [1, 2, 3], [2, 3, 4], [2, 3, 4, 6, 9, 12], [2, 3, 4, 5], [2, 3, 4, 6, 9, 13]], HIGHK = [[4, 6, 8], [4, 6, 8], [2, 3, 4], [4, 6, 8], [4, 6, 8], [4, 6, 8], [4, 6, 8]], HIGHB = [3.7, 3.4, 3.0, 2.9];
const highW = (t, k) => t === 2 ? k * 5.6 + 1.3 : k * 3.2 + 1.1, highH = (t, n) => t === 0 ? 6.2 + 3.1 * n : t === 1 ? 4.45 + HIGHB.slice(0, n).reduce((a, b) => a + b) + .75 : t === 2 ? 5 + 3.35 * n + 3.75 : t === 3 ? 4.5 + 3.55 * n + .7 : t === 4 ? 4.9 + 3.4 * n : t === 5 ? 5.2 + 2.9 * n : 5.6 + 3.1 * n, highT = (t, n) => highH(t, n) + [3.4, 1.4, 2.4, 2.4, 3.15, .6, .3][t]; // to the top of the front wall, and to the top of everything
const HIGHC = [['#c9c8c2', '#d3cdbd', '#b9bdbf', '#c4b8a2'], ['#e6dcc4', '#eee8da', '#dfd3bb', '#e3d2c0', '#d9dad4'], ['#cfcabd', '#c6bda9', '#d6d2c8', '#bfb8aa'], ['#a8452f', '#b04f34', '#983f30', '#a65740'], ['#d8d2c6', '#cfc8ba', '#dcdad4', '#c9c3b8'], ['#a3bdb4', '#a6b9be', '#93abb8', '#b7c0b2'], ['#4f7a74', '#4a6b80', '#577868', '#6c675c']];
let highWas = [-1, -1], highAt = null;
const highUp = (x, z, w, d, ry, h, q, shops, long) => {
  const seed = Math.min(999, Math.floor(q / 97 * 1000)), next = highAt && Math.hypot(x - highAt[0], z - highAt[1]) < 45, want = h + HIGH.more, fits = t => Math.min(...HIGHN[t].map(n => Math.abs(highT(t, n) - want))) < 4.5; let t = h > 26 ? 0 : [1, 3, 2, 1, 3, 0, 2, 3, 1, 2, 3, 0, 1][seed % 13];
  if (long) { const near1 = s => highs.some(e => e.ob.high.style === s && Math.hypot(e.T.x - x, e.T.z - z) < 45); t = h > 26 ? [4, 6][seed % 2] : [4, 5, 6, 5, 4, 6, 5][seed % 7]; for (let i = 0; i < 3 && (near1(t) || !fits(t)); i++) t = 4 + (t - 3) % 3; if (!fits(t)) t = 4; }
  else if (h <= 26) for (let i = 0; i < 4 && (next && t === highWas[0] || !fits(t)); i++) t = (t + 1) % 4; if (!long) { highWas = [t, highWas[0]]; highAt = [x, z]; }
  const n = HIGHN[t].reduce((a, b) => Math.abs(highT(t, b) - want) < Math.abs(highT(t, a) - want) ? b : a), sy = clamp(want / highT(t, n), .95, 1.06), c = HIGHC[t][Math.floor(seed / 13) % HIGHC[t].length], H = highH(t, n) * sy, info = making.high = { seed, style: t, floors: n, w, d, sy, h: H, c };
  highs.push({ m: mat4(x, 0, z, ry), c, s: [0, seed + 1000, -(11 + 2 * t) * 1e7], T: { x, z, w, d, ry, sy, shops, info, ob: making, b: solid(x, z, w, d, H, -.5, ry) } });
};
// ---------- Romsley's six glass office towers (from the user's two photos of a Bishopsgate tower, 2026-12-27) ----------
// Blue green glass on a plan whose four sides each bend outwards in the middle, pale stone fins running up past the roof, a pair of wide ones on every bend, one dark louvred floor, and a glass lobby behind columns under a pale canopy
// Only six of them, so each is made to the exact size of its own plot and nothing is stretched
const towers = tracked([]), TOWER1 = { pod: 5.4, floor: 3.3, crown: 2.2, deep: 2, bend: 1.45, corner: 1.7, cut: .42, back: .6, up: 2 }; // pod: height of the lobby floor; deep: how far the lobby glass stands back; bend: half the flat part in the middle of a side; corner: how far the corners are drawn in; cut: the small slice off each corner; back: how far the tower stands in from the plot; up: about how much taller than the old ones
const TOWERC = ['#4a707c', '#46627f', '#4c7672', '#52687a'];
const towerUp = (x, z, w, d, ry, h, q) => {
  const T1 = TOWER1, seed = Math.min(999, Math.floor(q / 97 * 1000)), n = Math.round((h + T1.up - T1.pod - T1.crown) / T1.floor), H = T1.pod + n * T1.floor + T1.crown, c = TOWERC[towers.length % TOWERC.length], info = making.glass = { seed, floors: n, w, d, h: H, c };
  towers.push({ m: mat4(x, 0, z, ry), c, s: [0, seed + 1000, -25e7], T: { x, z, w, d, ry, info, ob: making, b: solid(x, z, w, d, H, -.5, ry) } });
};
let drawTowers; // called once everything else is in place
// ---------- the warehouses: three kinds of working building (from the user's three photos, 2026-12-28) ----------
// 0: a row of tall gabled sheds, cream render over a painted brick base. 1: a two storey brick works with small paned windows and slate roofs. 2: a long works with brick piers, arched windows and coloured frames.
// The photos show them run down; here it is 1996 and they are busy: shutters up on lit, full stores, painted signs, pallets, bins and a fork lift outside
const works = tracked([]), clutter = [tracked([]), tracked([]), tracked([]), tracked([])], trades = new Batch(true), WORK = { shed: 9, bay: 3.2, pier: 4.6, deep: [9.5, 15, 22] }; // shed, bay, pier: how wide one gable, one window and one pair of windows are; deep: the depths each is made in
const WORKN = [[1, 2, 3, 4], [4, 6, 8, 11], [3, 4, 5, 6, 8]], WORKU = [WORK.shed, WORK.bay, WORK.pier]; // how many of those it can have across the front
const workH = (st, tall) => [[5.6, 7.6], [7.5, 10.9], [7.1, 10.2]][st][tall ? 1 : 0]; // up to the gutters
const WORKC = [['#ddd0ae', '#d2c8ae', '#e0d9c6', '#cfc7b2', '#c9cdc4'], ['#96543c', '#8a4a38', '#9d6045', '#84503f', '#a06a4c'], ['#9a5638', '#8d4c34', '#a5623f', '#8a5240', '#985a45']], WORKROOF = [['#7d8a84', '#8b8f8c', '#6f7f86', '#8d8878'], ['#54565c', '#4a4d55', '#5d5a5a', '#5a5550']];
const TRADES = ['Ockley & Sons', 'Rushbury Pallets', 'Dunmere Joinery', 'Tansley Tool Hire', 'Brindle Bearings', 'Marlow & Pike Ltd', 'Northbank Motors', 'Elmhurst Engineering', 'Riverview Removals', 'Quayside Timber', 'Sprocket & Shaw', 'Harkwell Foods', 'Bellingate Beds', 'Exhausts & Tyres', 'Stannard Steel', 'Copperworth Cold Store', 'Wragby Window Co.', 'Priddle Paper & Board', 'Oakes Upholstery', 'Vixen Printers', 'Buxgreen Dairies', 'Tolley Plant Hire', 'Cash & Carry', 'Carpet Warehouse'];
const tradeT = canvasTex(1024, 1536, g => { const P = [['#f0ead8', '#7d1f1c'], ['#1d3566', '#f6f1df'], ['#1f4d35', '#f4e9c4'], ['#f3efe2', '#1c2f5c'], ['#8c1f1d', '#fbf3dc'], ['#e3b22c', '#1a1a1c'], ['#efeee9', '#17181b']]; TRADES.forEach((t, i) => { const x = i % 2 * 512, y = (i >> 1) * 128, [c, k] = P[(i * 3 + (i >> 2)) % 7]; g.fillStyle = c; g.fillRect(x, y, 512, 128); g.strokeStyle = g.fillStyle = k; g.lineWidth = 5; g.strokeRect(x + 8, y + 8, 496, 112); g.font = i % 3 === 1 ? '700 52px Georgia,serif' : '700 62px "Barlow Condensed","Arial Narrow",Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t, x + 256, y + 52, 440); g.font = '600 24px Arial,sans-serif'; g.fillText(i % 2 ? 'TRADE & PUBLIC WELCOME' : 'DELIVERIES AT SHUTTER DOOR', x + 256, y + 98, 420); }); });
const workLay = (st, n) => { // where things are along the front, in the shape's own metres: shutters, doors, the sign (middle, height, width) and room to stand things
  const u = WORKU[st], at = i => (i - (n - 1) / 2) * u;
  if (st === 0) { const sh = n > 3 ? [0, n - 1] : [n - 1], free = [...Array(n).keys()].filter(i => !sh.includes(i)), b = free[0] ?? 0; return { sh, door: free, sign: [at(b), free.length ? 3.98 : 4.95, 4.6], room: [...sh.map(i => at(i) - 3.3), ...free.map(i => at(i) + 3.6)] }; }
  if (st === 1) { const m = n >> 1, sh = n > 8 ? [m, 1] : [m], door = [n - 2]; return { sh, door, sign: [at(m - 1), 3.5, 3], room: [at(m + 1) - 1.55, at(0) + 1.5, at(n - 1)] }; }
  const m = n >> 1, sh = n > 5 ? [m, 1] : [m], door = [n - 1]; return { sh, door, sign: [at(m - 1), 3.83, 3.9], room: [at(m - 1), at(n - 1) - 1.2, at(0)] };
};
const workSeen = { n: 0, last: -1 }, worksUp = (x, z, w, d, ry, h, q) => {
  const seed = Math.min(999, Math.floor(q / 97 * 1000)), last = workSeen.last; let st = [0, 1, 2, 0, 2][seed % 5]; if (st === last) st = (st + 1 + (seed >> 3) % 2) % 3; // never the same as the one put up just before
  workSeen.n++; workSeen.last = st; if (dockSide(x, z)) { let k = docks.length % 3; if (k === 1 && (d < 13.5 || w < 17)) k = 2; return dockUp(x, z, w, d, ry, k, seed); } // the plots by the water are dock sheds (docks.js); the rest carry on as if these were still here
  const near1 = (l, v) => l.reduce((a, b) => Math.abs(Math.log(b / v)) < Math.abs(Math.log(a / v)) ? b : a), u = WORKU[st], n = near1(WORKN[st].map(k => k * u), w) / u, D = near1(WORK.deep, d), N = Math.round(n), deep = WORK.deep.indexOf(D) + 1, tall = h > 9.6, H = workH(st, tall), sx = w / (N * u), sz = d / D;
  const c = WORKC[st][Math.floor(seed / 5) % 5], rf = HEX(WORKROOF[st ? 1 : 0][Math.floor(seed / 11) % 4]), s = [rf, seed + 1000, -30e7 - 2e7 * st], L = workLay(st, N); making.works = { style: st, seed, n: N, deep, tall, w, d, h: H, sx, sz };
  works.push({ m: mat4(x, 0, z, ry, sx, 1, sz), c, s }); solid(x, z, w, d, H, -.5, ry);
  { const i = (workSeen.n * 7 + seed) % TRADES.length, uu = i % 2 / 2, v = 1 - ((i >> 1) + 1) / 12, [a, y, W] = L.sign, p = loc(x, z, ry, a * sx, d / 2 + .12); board(trades, p[0], y, p[1], Math.sin(ry), Math.cos(ry), W * sx, W / 4, [uu + .001, v + .001, uu + .499, v + .0823]); }
  if (!RV.locked?.['warehouse@' + x.toFixed(1) + ',' + z.toFixed(1)]) L.room.forEach((a, i) => { /* those moved by hand in map.js stand closer together */ const r = Math.floor(seed / (3 + 4 * i)) % 7; if (r > 4) return; const k = [0, 1, 2, 0, 3][r], W = [1.3, 1.5, 1.2, 1.35][k], dp = [1.1, 1, 1.1, 2.6][k]; if (k === 3 && (i || !L.sh.length)) return; const p = loc(x, z, ry, a * sx, d / 2 + .3 + dp / 2); if ([-1, 0, 1].some(i => [-1, 1].some(j => { const e = loc(p[0], p[1], ry, i * (W / 2 + .2), j * (dp / 2 + .15)); return paveOut(e[0], e[1]) < .05; }))) return; clutter[k].push({ m: mat4(p[0], 0, p[1], ry + (k === 3 ? .25 : ((seed + i * 37) % 9 - 4) * .02)), c, s: [rf, (seed * 3 + i * 131) % 1000 + 1000, -30e7] }); solid(p[0], p[1], W, dp, k === 3 ? 2.1 : 1.3, -.5, ry); }); // things standing outside, never out on the pavement
};
const HOUSE = { centre: 'Shop building', old: 'Branschurch building', west: 'Terraced house', industry: 'Warehouse', docks: 'Warehouse' }, raise = (...a) => OBJ(HOUSE[a[5]] || 'House', a[0], a[1], a[4], () => raising(...a));
const raising = (x, z, w, d, ry, zn, o, core, set) => {
  if (zn === 'centre') {
    const tall = R() < .07 && w > 16 && d > 14, st = tall ? pick([3, 0, 1]) : pick([1, 1, 1, 3, 1]), c = st === 0 ? pick(GLASS) : st === 3 ? pick(STONE) : pick(R() < .6 ? BRICK : STONE), h = tall ? rr(34, 50) : rr(9.5, 14) + core * rr(1, 14);
    if (st === 1 || st === 3) { const q = R() * 97, shops = []; for (let i = 0; i < Math.max(1, Math.floor(w / 8.5)); i++) shops.push({ i: R() * SHOPS.length | 0, c: R() < .45 ? pick(PAINT) : 0 }); if (!tall && h < 17 && R() < .42) { rr(3, 4.5); pick(SLATE); } else { if (st === 1) pick(STONE); for (let k = 0; k < 1 + w * d / 170; k++) for (let i = 0; i < 6; i++) R(); } return highUp(x, z, w, d, ry, h, q, shops, st === 3); }
    { const q = R() * 97; for (let i = 0; i < Math.max(1, Math.floor(w / 8.5)); i++) { R(); if (R() < .45) pick(PAINT); } for (let k = 0; k < 1 + w * d / 170; k++) for (let i = 0; i < 6; i++) R(); return towerUp(x, z, w, d, ry, h, q); }
    B(x, z, w, d, h, st, c, { ry }); shopSigns(x, z, ry, w, d);
    if (!tall && h < 17 && R() < .42) { gable(x, h, z, ry, w + .4, rr(3, 4.5), d + .6, pick(SLATE), c); stack(...up(x, z, ry, w / 2 - 1.2, 0, h + 2.2), ry, c); }
    else { parapet(x, z, w, d, h, st === 1 ? pick(STONE) : '#a8a197', ry); for (let k = 0; k < 1 + w * d / 170; k++) LB(x, z, ry, rr(-.3, .3) * w, h, rr(-.3, .3) * d, rr(1.4, 3), rr(1, 2.4), rr(1.4, 3), pick(['#b9bcc0', '#9aa0a6', '#8d8577'])); }
  } else if (zn === 'old') {
    const st = pick([7, 7, 1, 2]), shop = st !== 2 && R() < .6, h = rr(6.8, 9.4), c = st === 7 ? pick(CREAM) : pick(R() < .7 ? BRICK : CREAM), front = R() < .35; { const q = R() * 97; if (shop) shopSigns(x, z, ry, w, d, st === 7 || redSign(q, w)); if (!front) rr(3.2, 4.4); const tile = pick(TILE); if (R() < .8) pick(BRICK); if (st === 1 && shop) return redUp(x, z, w, d, ry, c, q); if (st !== 7) return stoneUp(x, z, w, d, ry, h, c, q, set); return tudorUp(x, z, w, d, ry, h, c, shop, tile, q); } B(x, z, w, d, h, st, c, { ry, shop }); if (shop) shopSigns(x, z, ry, w, d, st === 7);
    if (front) gable(x, h, z, ry + PI / 2, d + .8, w * .5, w + .5, pick(TILE), c); else gable(x, h, z, ry, w + .1, rr(3.2, 4.4), d + .9, pick(TILE), c); if (R() < .8) stack(...up(x, z, ry, w / 2 - .8, 0, h + (front ? 1 : 2.4)), ry, pick(BRICK));
  } else if (zn === 'west') {
    const h = 5.8 + (o.h > .75 ? 2.6 : 0), c = o.h < .2 ? pick(CREAM) : o.b; terrUp(x, z, w, d, ry, h, c, o.b, o.sl, R() * 97, set);
  } else if (zn === 'industry' || zn === 'docks') {
    const c = pick(R() < .6 ? TIN : BRICK), h = rr(6.5, 12), q = R() * 97; for (let i = R() < .7 ? 2 : 6; i--;) R(); worksUp(x, z, w, d, ry, h, q);
    if (zn === 'industry' && R() < .12) { const p = loc(x, z, ry, w / 2 - 2.5, -d / 2 + 2.5); S.cyl(p[0], 0, p[1], 1.7, 1.1, rr(24, 34), '#8f4a38', 12); }
  } else {
    const two = w > 10, h = 5.5, c = R() < .35 ? pick(CREAM) : o.b, roof = zn === 'oak' ? o.t : R() < .6 ? o.sl : o.t; if (two) return semiUp(x, z, w, d, ry, o.b, c, roof, R() * 97, set, R() < .6 ? pick(hedge) : '#a87f62'); return soloUp(x, z, w, d, ry, o.b, c, roof, R() * 97, set, R() < .6 ? pick(hedge) : '#a87f62'); B(x, z, w, d, h, 2, c, { ry }); gable(x, h, z, ry, w + .5, 3.1, d + .9, roof, o.b); stack(...up(x, z, ry, w / 2 - 1, 0, h + 2.2), ry, o.b);
    for (const s of [1]) { const a = s * w * .29; LB(x, z, ry, a, 0, d / 2 + .5, 2.5, 2.7, 1.1, '#f2ead9'); LB(x, z, ry, a, 1, d / 2 + 1.07, 2.1, 1.2, .06, '#3a4a55'); LB(x, z, ry, a, 2.7, d / 2 + .5, 2.7, .25, 1.3, roof); } garden(x, z, ry, w, d, set, R() < .6 ? pick(hedge) : '#a87f62');
  }
};
for (const e of [...G0.edges].sort((a, b) => a.c - b.c)) {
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
  const pts = []; for (const e of G0.edges) if (e.c < 4) for (let s = 6; s < e.len; s += 14) pts.push(G.at(e, s));
  for (let k = 0; k < 14000; k++) {
    const x = rr(B0.x0 + 10, B0.x1 - 10), z = rr(B0.z0 + 10, B0.z1 - 10); if (at(x, z) !== LAND) continue; const zn = zoneAt(x, z); if (!['centre', 'industry', 'docks', 'old'].includes(zn)) continue;
    let best = 1e9, f; for (const p of pts) { const q = (p[0] - x) ** 2 + (p[1] - z) ** 2; if (q < best) { best = q; f = p; } }
    const big = zn === 'industry' || zn === 'docks', w = big ? rr(14, 30) : zn === 'old' ? rr(6, 9) : rr(9, 18), d = big ? rr(12, 24) : zn === 'old' ? rr(7, 10) : rr(9, 16), ry = ryOf(f[2], f[3]), g = big ? 7 : 2.4; if (best > 130 ** 2 || !free(x, z, w + g, d + g, ry)) continue; claim(x, z, w, d, ry);
    if (zn === 'centre') OBJ('Building', x, z, ry, () => { const h = rr(7, 15), c = pick(BRICK); blockUp(x, z, w, d, ry, h, c, R() * 97); }); else raise(x, z, w, d, ry, zn, { h: .5, b: pick(BRICK), t: pick(TILE), sl: pick(SLATE) }, 0, 0);
  }
}
const DOORAT = { x: 535.5, z: -177.8, ob: null, b: 0 }, frontDoor = put => { // put(across, up, out from the wall, width, height, depth, colour)
  put(0, 0, .04, 1.5, 2.9, .12, '#2b2b30'); for (const s of [-1, 1]) put(s * .68, 0, .12, .14, 2.9, .2, '#fff'); put(0, 2.76, .12, 1.5, .14, .2, '#fff'); put(0, 2.2, .11, 1.24, .09, .16, '#fff'); put(0, 2.29, .08, 1.22, .47, .08, '#ffe2a0'); for (const a of [-.21, .21]) put(a, 2.29, .11, .045, .47, .1, '#fff');
  put(0, .06, .1, 1.22, 2.14, .08, '#1d3557'); for (const s of [-1, 1]) { put(s * .28, .22, .15, .42, .7, .04, '#2a4a75'); put(s * .28, 1.14, .15, .42, .9, .04, '#2a4a75'); } put(.5, .98, .19, .06, .2, .06, '#d8b13a'); put(0, 0, .3, 1.7, .06, .55, '#b9b2a6');
};
{ const far = o => Math.hypot(o.x - DOORAT.x, o.z - DOORAT.z), ob = DOORAT.ob = objs.filter(o => o.name === 'Branschurch building' && o.solids.length && far(o) < 8).sort((a, b) => far(a) - far(b))[0] || null; if (ob) { const was = making; making = ob; DOORAT.b = ob.solids[0].d; if (!ob.stone) frontDoor((a, y, f, w, h, d, c) => LB(ob.x, ob.z, ob.ry, a, y, DOORAT.b + f, w, h, d, c)); making = was; } }
raceOn = true; own(4711, () => { // the raceway's buildings, while walls, windows and roofs are still being collected
  const L = PITS, bd = 12, front = { x: 0, z: 0 }; [front.x, front.z] = loc(L.x, L.z, L.ry, 0, -L.d / 2 + bd / 2 + 1); const ry = L.ry + PI, n = 14, w = 6.4, green = '#1f4a36', cream = '#efe6cf', brick = '#8f4436';
  for (let i = 0; i < n; i++) { // pit garages, with a railed terrace on top
    const a = (i - (n - 1) / 2) * w + 8, p = loc(front.x, front.z, ry, a, 0); OBJ('Pit garage', p[0], p[1], ry, () => {
      B(p[0], p[1], w, bd, 4.4, 4, brick, { ry, shop: false }); LB(p[0], p[1], ry, 0, 0, bd / 2 + .03, w - 1, 3.1, .1, i % 5 === 3 ? '#23262b' : green); for (let k = 1; k < 5 && i % 5 !== 3; k++) LB(p[0], p[1], ry, 0, k * .62, bd / 2 + .09, w - 1, .05, .04, '#163528');
      LB(p[0], p[1], ry, 0, 3.35, bd / 2 + .08, w, .75, .16, cream); LB(p[0], p[1], ry, 0, 4.4, bd / 2 + .5, w, .16, 1.4, cream); LB(p[0], p[1], ry, 0, 4.4, 0, w, .1, bd, '#b9b2a6');
      for (const y of [4.95, 5.45]) LB(p[0], p[1], ry, 0, y, bd / 2 + 1.1, w, .06, .06, '#fff'); for (const u of [-w / 2, -w / 6, w / 6]) LB(p[0], p[1], ry, u, 4.5, bd / 2 + 1.1, .07, 1, .07, '#fff'); LB(p[0], p[1], ry, 0, 4.5, -bd / 2 + .15, w, 1, .3, brick);
      const q = loc(p[0], p[1], ry, 0, bd / 2 + 1.1), e = loc(p[0], p[1], ry, 0, bd / 2 + .5); solid(q[0], q[1], w, .16, 5.5, 4.4, ry); solid(e[0], e[1], w, 1.4, 4.56, 4.3, ry);
    });
  }
  { const p = loc(front.x, front.z, ry, -(n / 2) * w + 8 - 5.2, 0); OBJ('Race control', p[0], p[1], ry, () => { // white tower by the line
    B(p[0], p[1], 10, bd, 4.4, 1, cream, { ry, shop: false }); B(p[0], p[1], 10, bd - 2, 3.6, 3, cream, { y: 4.4, ry }); B(p[0], p[1], 7.6, 7.6, 3.4, 3, cream, { y: 8, ry }); for (const [y, W, D] of [[4.4, 10.8, bd + .8], [8, 10.8, bd - 1.2], [11.4, 8.8, 8.8]]) LB(p[0], p[1], ry, 0, y, 0, W, .28, D, '#fff');
    for (const s of [-1, 1]) LB(p[0], p[1], ry, s * 5.2, 8.9, 0, .06, .06, bd - 1.4, green); LB(p[0], p[1], ry, 0, 8.9, 5.3, 10.4, .06, .06, green); LB(p[0], p[1], ry, 0, 11.68, 0, 3, 2.6, 3, cream); LB(p[0], p[1], ry, 0, 14.28, 0, 3.5, .3, 3.5, green); clockAt.push([p[0], 13, p[1], 1.58, 2.1]);
    { const D = (a, y, b, w, h, d, c) => LB(p[0], p[1], ry, a, y, bd / 2 + b, w, h, d, c); // a door that doesn't open, where the middle window would be: this is where you look at the lap times (laps.js makes the frame glow)
      D(0, 0, .04, 1.9, 3.04, .12, '#2b2b30'); for (const s of [-1, 1]) D(s * .87, 0, .12, .16, 3.04, .2, '#fff'); D(0, 2.9, .12, 1.9, .16, .2, '#fff'); D(0, 2.3, .11, 1.6, .1, .16, '#fff'); D(0, 2.4, .08, 1.58, .5, .08, '#ffe2a0'); for (const a of [-.27, .27]) D(a, 2.4, .11, .05, .5, .1, '#fff');
      D(0, .06, .1, 1.58, 2.24, .08, green); for (const s of [-1, 1]) { D(s * .37, .24, .15, .56, .72, .04, '#2a6349'); D(s * .37, 1.2, .15, .56, .92, .04, '#2a6349'); } D(.66, 1.0, .19, .07, .22, .06, '#d8b13a'); D(0, 0, .32, 2.1, .06, .6, '#b9b2a6'); } S.cyl(p[0], 14.5, p[1], .09, .05, 6, '#f4f4f0', 6);
  }); }
  OBJ('Raceway clubhouse', CLUB.x, CLUB.z, CLUB.ry, () => { const { x, z, w, d, ry } = CLUB; B(x, z, w, d, 3.4, 2, brick, { ry }); gable(x, 3.4, z, ry, w + .8, 3.4, d + 1.4, '#54565c', brick); stack(...up(x, z, ry, w / 2 - 1.6, 0, 4.9), ry, brick); // pavilion with a veranda
    LB(x, z, ry, 0, 0, d / 2 + 1.5, w, .16, 3, '#b08a5a'); LB(x, z, ry, 0, 2.7, d / 2 + 1.5, w + .4, .14, 3.2, green); for (let k = 0; k <= 5; k++) { const a = (k / 5 - .5) * (w - .4), q = loc(x, z, ry, a, d / 2 + 2.8); LB(x, z, ry, a, .16, d / 2 + 2.8, .14, 2.56, .14, '#fff'); solid(q[0], q[1], .16, .16, 2.7); } });
}); raceOn = false;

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
let drawHighs; // called once Romsley has closed its alleys
let drawTerraces; // called once the terraces have found their neighbours
{ // ---------- the semi's shape ----------
  // what each surface is, for the shader: plain, wall (brick, or rendered upstairs), roof tiles, glass, leaded glass, window frames, front door, brick whatever the wall is, hung tiles, leaves
  const PLAIN = 0, WALL = 1, ROOF = 2, GLASS = 3, LEAD = 4, FRAME = 5, DOOR = 6, BRICKS = 7, HUNG = 8, LEAF = 9, SLAB = 10, DASH = 11;
  class Kit {
    constructor() { this.p = []; this.n = []; this.c = []; this.u = []; this.k = []; }
    tri(P, k, col, uv, N, code = 0) { const c = C(col || '#fff'); let n = N; if (!n) { const [a, b, d] = P.map(v => new V3(...v)), m = b.clone().sub(a).cross(d.clone().sub(a)).normalize(); n = [m, m, m].map(v => [v.x, v.y, v.z]); } P.forEach((v, i) => { this.p.push(...v); this.n.push(...n[i]); this.c.push(c.r, c.g, c.b); this.u.push(...(uv ? uv[i] : [0, 0])); this.k.push(k, code); }); }
    quad(P, k, col, uv, N, code) { const f = (a, b, c) => this.tri([P[a], P[b], P[c]], k, col, uv && [uv[a], uv[b], uv[c]], N && [N[a], N[b], N[c]], code); f(0, 1, 2); f(0, 2, 3); } // anticlockwise from outside
    box(x, y, z, w, h, d, k, col) { const X = [x - w / 2, x + w / 2], Y = [y, y + h], Zz = [z - d / 2, z + d / 2]; const q = (P, a, b) => this.quad(P, k, col, P.map(v => [v[a], v[b]])); const [a, b] = X, [e, f] = Y, [i, j] = Zz;
      q([[a, e, j], [b, e, j], [b, f, j], [a, f, j]], 0, 1); q([[b, e, i], [a, e, i], [a, f, i], [b, f, i]], 0, 1); q([[b, e, j], [b, e, i], [b, f, i], [b, f, j]], 2, 1); q([[a, e, i], [a, e, j], [a, f, j], [a, f, i]], 2, 1); q([[a, f, j], [b, f, j], [b, f, i], [a, f, i]], 0, 2); if (e > .02) q([[a, e, i], [b, e, i], [b, e, j], [a, e, j]], 0, 2); }
    rod(A, B, r, k, col, seg = 4) { const a = new V3(...A), b = new V3(...B), t = b.clone().sub(a), L = t.length(); t.normalize(); const s = new V3().crossVectors(t, Math.abs(t.y) > .9 ? new V3(1, 0, 0) : new V3(0, 1, 0)).normalize(), u = new V3().crossVectors(s, t), ring = i => { const w = (i + .5) / seg * PI * 2; return s.clone().multiplyScalar(Math.cos(w)).addScaledVector(u, Math.sin(w)); };
      for (let i = 0; i < seg; i++) { const n0 = ring(i), n1 = ring(i + 1), P = [a.clone().addScaledVector(n0, r), a.clone().addScaledVector(n1, r), b.clone().addScaledVector(n1, r), b.clone().addScaledVector(n0, r)].map(v => [v.x, v.y, v.z]), m = n0.clone().add(n1).normalize(), N = seg > 5 ? [n0, n1, n1, n0].map(v => [v.x, v.y, v.z]) : [m, m, m, m].map(v => [v.x, v.y, v.z]); const nn = new V3().subVectors(new V3(...P[1]), new V3(...P[0])).cross(new V3().subVectors(new V3(...P[2]), new V3(...P[0]))); const flip = nn.dot(m) < 0, o = flip ? [1, 0, 3, 2] : [0, 1, 2, 3]; this.quad(o.map(j => P[j]), k, col, o.map(j => [[0, 0], [.2, 0], [.2, L], [0, L]][j]), o.map(j => N[j])); } }
    disc(x, y, z, r, k, col, seg = 10) { for (let i = 0; i < seg; i++) { const a = i / seg * PI * 2, b = (i + 1) / seg * PI * 2; this.tri([[x, y, z], [x + Math.cos(b) * r, y, z - Math.sin(b) * r].map((v, j) => v), [x + Math.cos(a) * r, y, z - Math.sin(a) * r]].reverse(), k, col); } }
    build() { const g = new T.BufferGeometry(), f = (a, n) => new T.Float32BufferAttribute(a, n); g.setAttribute('position', f(this.p, 3)); g.setAttribute('normal', f(this.n, 3)); g.setAttribute('color', f(this.c, 3)); g.setAttribute('uv', f(this.u, 2)); g.setAttribute('aK', f(this.k, 2)); return g; }
  }
  // a flat face to build on: a point on it and the way it looks. a runs to the right as you face it, y is up, d comes out towards you
  const face = (ox, oz, nx, nz, u0 = 0) => { const f = (a, y, d = 0) => [ox + nz * a + nx * d, y, oz - nx * a + nz * d]; f.n = [nx, 0, nz]; f.u0 = u0; return f; };
  const flat = (K, F, a0, a1, y0, y1, d, k, col, code, uv) => K.quad([F(a0, y0, d), F(a1, y0, d), F(a1, y1, d), F(a0, y1, d)], k, col, uv || [[F.u0 + a0, y0], [F.u0 + a1, y0], [F.u0 + a1, y1], [F.u0 + a0, y1]], undefined, code);
  const bar = (K, F, a0, a1, y0, y1, d0, d1, k, col) => { flat(K, F, a0, a1, y0, y1, d1, k, col); K.quad([F(a1, y0, d1), F(a1, y0, d0), F(a1, y1, d0), F(a1, y1, d1)], k, col); K.quad([F(a0, y0, d0), F(a0, y0, d1), F(a0, y1, d1), F(a0, y1, d0)], k, col); K.quad([F(a0, y1, d1), F(a1, y1, d1), F(a1, y1, d0), F(a0, y1, d0)], k, col); K.quad([F(a0, y0, d0), F(a1, y0, d0), F(a1, y0, d1), F(a0, y0, d1)], k, col); };
  const wall = (K, F, a0, a1, y0, y1, holes, k = WALL, deep = .11) => { // a wall with openings, and the sides of each opening
    const xs = [...new Set([a0, a1, ...holes.flatMap(h => [h[0], h[1]])])].sort((p, q) => p - q), ys = [...new Set([y0, y1, ...holes.flatMap(h => [h[2], h[3]])])].sort((p, q) => p - q), inn = (a, y) => holes.some(h => a > h[0] && a < h[1] && y > h[2] && y < h[3]);
    for (let j = 0; j < ys.length - 1; j++) for (let i = 0; i < xs.length - 1; i++) if (!inn((xs[i] + xs[i + 1]) / 2, (ys[j] + ys[j + 1]) / 2)) flat(K, F, xs[i], xs[i + 1], ys[j], ys[j + 1], 0, k);
    for (const [p, q, r, s, dp = deep] of holes) { const uv = [[0, r], [dp, r], [dp, s], [0, s]]; K.quad([F(p, r, 0), F(p, r, -dp), F(p, s, -dp), F(p, s, 0)], k, 0, uv); K.quad([F(q, r, -dp), F(q, r, 0), F(q, s, 0), F(q, s, -dp)], k, 0, uv); K.quad([F(p, s, 0), F(p, s, -dp), F(q, s, -dp), F(q, s, 0)], k, 0, uv); K.quad([F(p, r, -dp), F(p, r, 0), F(q, r, 0), F(q, r, -dp)], k, 0, uv); }
  };
  let ids = 0; // every window has its own number, so its light and curtains are its own
  const win = (K, F, a0, a1, y0, y1, lo, { cols = [.5], over = .3, lead = false, d = -.07, sill = true, grid, id = ++ids, span, from = 0, edge = .065 } = {}) => { // over: how much of its height the small lights along the top take. span and from: for a window made of several flat pieces
    const wide = span || a1 - a0, code = id + wide / 20, h = y1 - y0, yt = y1 - h * over, uv = (p, q, r, s) => [[from + p - a0, r - y0], [from + q - a0, r - y0], [from + q - a0, s - y0], [from + p - a0, s - y0]];
    if (lo) { flat(K, F, a0, a1, y0, y1, .02, FRAME); const e = edge * .9, m = over ? yt - e / 2 : y1 - e, n = [0, ...cols, 1]; for (let i = 0; i < n.length - 1; i++) { const p = a0 + (a1 - a0) * n[i] + e * (i ? .5 : 1), q = a0 + (a1 - a0) * n[i + 1] - e * (i < n.length - 2 ? .5 : 1); flat(K, F, p, q, y0 + e, m, .04, GLASS, 0, code, uv(p, q, y0 + e, m)); if (over) flat(K, F, p, q, yt + e / 2, y1 - e, .04, lead ? LEAD : GLASS, 0, code, uv(p, q, yt + e / 2, y1 - e)); } return; }
    flat(K, F, a0, a1, y0, yt, d - .03, GLASS, 0, code, uv(a0, a1, y0, yt)); if (over) flat(K, F, a0, a1, yt, y1, d - .03, lead ? LEAD : GLASS, 0, code, uv(a0, a1, yt, y1));
    const b = (p, q, r, s, o = 0) => bar(K, F, p, q, r, s, d - .03, d + .05 + o, FRAME); b(a0, a1, y0, y0 + edge); b(a0, a1, y1 - edge, y1); b(a0, a0 + edge, y0, y1, .004); b(a1 - edge, a1, y0, y1, .004); for (const c of cols) { const m = a0 + (a1 - a0) * c; b(m - .035, m + .035, y0, y1, .004); } if (over) b(a0, a1, yt - .03, yt + .03);
    const N = [0, ...cols, 1]; for (let i = 0; i < N.length - 1; i++) { const p = a0 + (a1 - a0) * N[i] + .05, q = a0 + (a1 - a0) * N[i + 1] - .05, r = y0 + edge, s = (over ? yt : y1) - .03; for (const [e, f, g, h2] of [[p, p + .035, r, s], [q - .035, q, r, s], [p, q, r, r + .035], [p, q, s - .035, s]]) bar(K, F, e, f, g, h2, d - .03, d + .02, FRAME); if (grid) { const G = (e, f, g, h) => flat(K, F, e, f, g, h, d - .015, FRAME), t = .011; for (const [lo1, hi, nr] of over ? [[r, s, grid[1]], [yt + .03, y1 - edge, 2]] : [[r, s, grid[1]]]) { for (let v = 1; v < grid[0]; v++) { const c = lerp(p, q, v / grid[0]); G(c - t, c + t, lo1, hi); } for (let v = 1; v < nr; v++) { const c = lerp(lo1, hi, v / nr); G(p, q, c - t, c + t); } } } } // the opening part of each light
    if (sill) bar(K, F, a0 - .06, a1 + .06, y0 - .07, y0, -.1, .07, FRAME);
  };
  const soldier = (K, F, a0, a1, y0, y1) => flat(K, F, a0, a1, y0, y1, .008, BRICKS, 0, 0, [[y0, a0], [y0, a1], [y1, a1], [y1, a0]]); // a row of bricks stood on end
  const leaf = (K, F, a0, a1, y0, y1, d, lo) => { // a panelled front door
    const w = a1 - a0, h = y1 - y0, m = (a0 + a1) / 2; flat(K, F, a0, a1, y0, y1, d, DOOR); if (lo) return; for (const s of [-1, 1]) for (const [p, q] of [[.06, .33], [.42, .72], [.78, .94]]) { const c = m + s * w * .22; bar(K, F, c - w * .15, c + w * .15, y0 + h * p, y0 + h * q, d, d + .025, DOOR); }
    bar(K, F, m - .13, m + .13, y0 + h * .36, y0 + h * .4, d, d + .035, PLAIN, '#c9a24a'); bar(K, F, a1 - .13, a1 - .07, y0 + h * .47, y0 + h * .53, d, d + .07, PLAIN, '#c9a24a');
  };
  const hip = (K, x, z0, z1, y, rise, over, ridge, open) => { // the four slopes; open: the back stands against a wall
    const zc = open ? z0 : (z0 + z1) / 2, half = (z1 - z0) / 2, run = open ? z1 - z0 - ridge : half, Y = y + rise, R0 = open ? 0 : ridge, sl = Math.hypot(rise, run), se = Math.hypot(rise, x - R0), q = (P, uv) => K.quad(P, ROOF, 0, uv);
    if (open) { const f = z0 + ridge; K.tri([[-x, y, z1], [x, y, z1], [0, Y, f]], ROOF, 0, [[-x, 0], [x, 0], [0, sl]]); q([[x, y, z1], [x, y, z0], [0, Y, z0], [0, Y, f]], [[-z1, 0], [-z0, 0], [-z0, se], [-f, se]]); q([[-x, y, z0], [-x, y, z1], [0, Y, f], [0, Y, z0]], [[z0, 0], [z1, 0], [f, se], [z0, se]]); return; }
    q([[-x, y, z1], [x, y, z1], [R0, Y, zc], [-R0, Y, zc]], [[-x, 0], [x, 0], [R0, sl], [-R0, sl]]); q([[x, y, z0], [-x, y, z0], [-R0, Y, zc], [R0, Y, zc]], [[-x, 0], [x, 0], [R0, sl], [-R0, sl]]);
    for (const s of [1, -1]) K.tri([[s * x, y, s > 0 ? z1 : z0], [s * x, y, s > 0 ? z0 : z1], [s * R0, Y, zc]], ROOF, 0, [[-half, 0], [half, 0], [0, se]]);
  };
  const semi = lo => {
    const K = new Kit(), H = SEMI.top, hw = SEMI.w / 2, f = SEMI.d / 2; ids = 0; const R = (SEMI.wide ** 2 + SEMI.out ** 2) / (2 * SEMI.out), th = Math.asin(SEMI.wide / R), zc = f + SEMI.out - R;
    const FR = face(0, f, 0, 1), BK = face(0, -f, 0, -1, 3), SD = { 1: face(hw, 0, 1, 0, 5), '-1': face(-hw, 0, -1, 0, 9) }, pair = (s, a, b) => s > 0 ? [a, b] : [-b, -a], W = lo ? (F, a, b, c, d) => flat(K, F, a, b, c, d, 0, WALL) : (F, a, b, c, d, h) => wall(K, F, a, b, c, d, h);
    const up2 = [4.72, 6.05, 4.05, 5.3], dr = [4.62, 6.18, .15, 2.6, .5], hf = [1, -1].flatMap(s => [[...pair(s, up2[0], up2[1]), up2[2], up2[3]], [...pair(s, dr[0], dr[1]), dr[2], dr[3], dr[4]]]); W(FR, -hw, hw, 0, H, hf);
    for (const s of [1, -1]) {
      const [u0, u1] = pair(s, up2[0], up2[1]); win(K, FR, u0, u1, up2[2], up2[3], lo); if (!lo) { soldier(K, FR, u0 - .1, u1 + .1, up2[3], H - .02); }
      const [d0, d1] = pair(s, dr[0], dr[1]); soldier(K, FR, d0 - .12, d1 + .12, dr[3], dr[3] + .24); K.box(s * SEMI.door, 0, f - .05, 1.7, .15, .9, PLAIN, '#a39c90'); // the way in: a door set back, glass each side and above
      if (lo) { flat(K, FR, d0, d1, dr[2], dr[3], .02, FRAME); leaf(K, FR, d0 + .34, d1 - .34, dr[2], 2.12, .03, 1); } else { const e = -dr[4], B = [d0 + .33, d1 - .33]; leaf(K, FR, B[0], B[1], .17, 2.1, e + .04); for (const [p, q] of [[d0, B[0]], [B[1], d1]]) win(K, FR, p, q, .75, 2.1, 0, { cols: [], over: 0, d: e + .04, sill: false }), flat(K, FR, p, q, .15, .75, e + .03, FRAME); win(K, FR, d0, d1, 2.1, dr[3], 0, { cols: [], over: 0, d: e + .04, sill: false, lead: true }); flat(K, FR, d0, d1, dr[2], dr[3], e, PLAIN, '#26201c'); }
      // the bay: brick to the sill, window, hung tiles, window, right up to the eaves
      const cx = s * SEMI.bay, N = 10, P = (i, o = 0) => { const a = -th + 2 * th * i / N; return [cx + Math.sin(a) * (R + o), zc + Math.cos(a) * (R + o), Math.sin(a), Math.cos(a), a * R]; }, step = lo ? 2 : 1;
      const band = (y0, y1, k, o = 0, o1 = o, col) => { for (let i = 0; i < N; i += step) { const a = P(i, o), b = P(i + step, o), c = P(i, o1), e = P(i + step, o1); K.quad([[a[0], y0, a[1]], [b[0], y0, b[1]], [e[0], y1, e[1]], [c[0], y1, c[1]]], k, col, [[a[4], y0], [b[4], y0], [b[4], y1], [a[4], y1]], [a, b, b, a].map(v => [v[2], 0, v[3]])); } };
      const shelf = (y, o, k, col, upw) => { for (let i = 0; i < N; i += step) { const a = P(i, o), b = P(i + step, o); K.tri(upw ? [[cx, y, f - .1], [a[0], y, a[1]], [b[0], y, b[1]]] : [[cx, y, f - .1], [b[0], y, b[1]], [a[0], y, a[1]]], k, col); } }, ledge = (y0, y1, o) => { band(y0, y1, FRAME, o); shelf(y1, o, FRAME, 0, true); if (!lo) shelf(y0, o, FRAME, 0, false); };
      band(0, 1.05, BRICKS); band(2.72, 3.88, HUNG, .1, .03); if (!lo) shelf(2.72, .1, PLAIN, '#6b4436', false); ledge(1.05, 1.12, .06); ledge(3.88, 3.95, .07); band(2.62, 2.72, FRAME, .02); band(5.36, H, FRAME, .02);
      for (const [y0, y1] of [[1.12, 2.62], [3.95, 5.36]]) { const id = ++ids, n = 5, len = 2 * R * Math.sin(th / n); for (let i = 0; i < n; i++) { const a = P(i * 2), b = P(i * 2 + 2), t = [(b[0] - a[0]) / len, (b[1] - a[1]) / len]; win(K, face(a[0], a[1], -t[1], t[0]), 0, len, y0, y1, lo, { cols: [], lead: true, d: -.05, sill: false, id, span: len * n, from: i * len, edge: .055 }); } }
      // the side and the back
      const F = SD[s]; win(K, F, -.45, .45, 3.3, 4.6, lo, { cols: [], over: 0, lead: true }); win(K, F, s > 0 ? 1.6 : -2.5, s > 0 ? 2.5 : -1.6, 1.3, 2.3, lo, { over: 0 });
      for (const [a, b, y0, y1, o] of [[.7, 2.5, 1, 2.35], [3.9, 5.7, 1.1, 2.3], [.9, 2.7, 3.7, 5, 0], [4.3, 5.7, 3.8, 5, 0]]) { const [p, q] = pair(s, a, b); win(K, BK, p, q, y0, y1, lo, { cols: b - a > 1.6 ? [1 / 3, 2 / 3] : [.5] }); } const [k0, k1] = pair(s, 2.8, 3.65); if (lo) flat(K, BK, k0, k1, .1, 2.1, .02, DOOR); else { bar(K, BK, k0 - .07, k1 + .07, .1, 2.17, -.02, .03, FRAME); leaf(K, BK, k0, k1, .1, 2.1, .035); }
    }
    const inSide = s => [[-.45, .45, 3.3, 4.6], s > 0 ? [1.6, 2.5, 1.3, 2.3] : [-2.5, -1.6, 1.3, 2.3]]; for (const s of [1, -1]) W(SD[s], -f, f, 0, H, inSide(s)); W(BK, -hw, hw, 0, H, [1, -1].flatMap(s => [[.7, 2.5, 1, 2.35], [3.9, 5.7, 1.1, 2.3], [.9, 2.7, 3.7, 5], [4.3, 5.7, 3.8, 5]].map(([a, b, c, d]) => [...pair(s, a, b), c, d])));
    // the roof: a white board and black gutter round the eaves, and a row of round tiles along the ridge and hips
    const ex = hw + .38, ez = f + .64, ey = H + .1, rise = 3.2, rg = ex - ez + .5; K.quad([[-ex, H, -ez], [ex, H, -ez], [ex, H, ez], [-ex, H, ez]], PLAIN, '#dcdad2'); hip(K, ex + .06, -ez - .06, ez + .06, ey, rise, 0, rg);
    for (const s of [1, -1]) { K.box(0, H, s * (ez - .02), 2 * ex, .13, .05, PLAIN, '#e9e8e2'); K.box(s * (ex - .02), H, 0, .05, .13, 2 * ez, PLAIN, '#e9e8e2'); K.box(0, H + .02, s * (ez + .06), 2 * ex + .22, .1, .11, PLAIN, '#26282b'); K.box(s * (ex + .06), H + .02, 0, .11, .1, 2 * ez + .22, PLAIN, '#26282b'); }
    const Y = ey + rise; if (!lo) { K.rod([-rg - .05, Y, 0], [rg + .05, Y, 0], .1, ROOF, 0, 6); for (const s of [1, -1]) for (const t of [1, -1]) K.rod([s * (ex + .03), ey + .01, t * (ez + .03)], [s * rg, Y, 0], .09, ROOF, 0, 6); }
    // chimney on the party wall
    K.box(0, Y - .7, 0, .98, 2.05, .78, BRICKS); K.box(0, Y + 1.08, 0, 1.08, .09, .88, BRICKS); K.box(0, Y + 1.17, 0, 1.16, .09, .96, BRICKS); if (!lo) { K.box(0, Y - .42, 0, 1.3, .44, 1.0, PLAIN, '#b9bcbd'); K.box(0, Y + 1.35, 0, 1.0, .05, .8, PLAIN, '#9a958c'); } for (const s of [-.24, .24]) { K.rod([s, Y + 1.35, 0], [s, Y + 1.72, 0], .13, PLAIN, '#b8603c', lo ? 4 : 10); if (!lo) { K.rod([s, Y + 1.66, 0], [s, Y + 1.74, 0], .155, PLAIN, '#b8603c', 10); K.disc(s, Y + 1.735, 0, .13, PLAIN, '#1c1512'); } }
    if (!lo) { // a television aerial for each half
      for (const [x, z, top, n, w] of [[-.56, .2, Y + 2.5, 9, .55], [.56, -.1, Y + 3.1, 12, .5]]) { K.rod([x, Y + .3, z], [x, top, z], .022, PLAIN, '#4a4c4f'); K.rod([x - .9, top - .06, z], [x + .8, top - .06, z], .014, PLAIN, '#7d8084'); for (let i = 0; i < n; i++) { const q = x - .85 + i / (n - 1) * 1.6; K.rod([q, top - .06, z - w * (.6 + .4 * (1 - i / n))], [q, top - .06, z + w * (.6 + .4 * (1 - i / n))], .009, PLAIN, '#7d8084', 3); } }
      for (const s of [1, -1]) { K.rod([s * .22, 0, f + .06], [s * .22, H, f + .06], .04, PLAIN, '#2b2523', 6); for (const y of [.6, 2.4, 4.2]) K.box(s * .22, y, f + .05, .13, .05, .11, PLAIN, '#2b2523'); K.rod([s * (hw + .07), 0, f - .5], [s * (hw + .07), H, f - .5], .04, PLAIN, '#2b2523', 6); K.rod([s * (hw + .08), 0, -2.9], [s * (hw + .08), 4.6, -2.9], .055, PLAIN, '#4b2a22', 6); K.rod([s * (hw + .08), 4.6, -2.9], [s * (hw + .5), 5.1, -2.9], .055, PLAIN, '#4b2a22', 6); K.rod([s * (hw + .5), 5.1, -2.9], [s * (hw + .5), 6.4, -2.9], .055, PLAIN, '#4b2a22', 6); }
    }
    return K.build();
  };
  // a brick and glass porch built on, with a little hipped roof; nought is the middle of the door on the front of the house
  const porch = lo => { const K = new Kit(), w = 1.12, o = 1.3, y = 2.36, F = face(0, o, 0, 1), L = face(-w, 0, -1, 0), Rr = face(w, 0, 1, 0); ids = 40;
    for (const s of [1, -1]) { const [a, b] = s > 0 ? [.5, w] : [-w, -.5]; flat(K, F, a, b, 0, .78, 0, BRICKS); win(K, F, a, b, .78, y, lo, { cols: [], over: 0, d: lo ? 0 : -.05 }); } const A = [[L, 0, o], [Rr, -o, 0]]; for (const [G, a, b] of A) { flat(K, G, a, b, 0, .78, 0, BRICKS); win(K, G, a, b, .78, y, lo, { over: 0, d: lo ? 0 : -.05 }); }
    bar(K, F, -.5, .5, .1, y, -.05, .015, FRAME); leaf(K, F, -.43, .43, .12, 2.2, .03, lo); K.box(0, 0, o + .22, 1.3, .12, .5, PLAIN, '#a39c90');
    const x = w + .22, z = o + .26; K.box(0, y, z / 2, 2 * x - .06, .12, z - .03, PLAIN, '#e9e8e2'); hip(K, x, 0, z, y + .12, .95, 0, .35, true); if (!lo) { K.box(0, y + .03, z + .02, 2 * x + .1, .08, .08, PLAIN, '#26282b'); for (const s of [1, -1]) { K.box(s * (x + .02), y + .03, z / 2, .08, .08, z, PLAIN, '#26282b'); K.rod([s * x, y + .13, z], [0, y + 1.07, .35], .06, ROOF, 0, 6); K.box(s * .8, .62, o + .1, .42, .16, .16, PLAIN, '#2d2a28'); } K.rod([0, y + 1.07, 0], [0, y + 1.07, .37], .065, ROOF, 0, 6); } return K.build(); };
  // white or brown glazed doors closing the porch off
  const glaze = lo => { const K = new Kit(), F = face(0, 0, 0, 1); ids = 50; bar(K, F, -.8, .8, .13, 2.62, -.04, .02, FRAME); const pane = (a, b, c, d, k) => { flat(K, F, a, b, c, d, .03, k, 0, 51 + 1.6 / 20, [[a + .8, c], [b + .8, c], [b + .8, d], [a + .8, d]]); if (!lo) for (const [p, q, r, s] of [[a - .03, a, c, d], [b, b + .03, c, d], [a - .03, b + .03, c - .03, c], [a - .03, b + .03, d, d + .03]]) bar(K, F, p, q, r, s, .02, .05, FRAME); };
    pane(-.68, .68, 2.32, 2.52, LEAD); for (const s of [1, -1]) { const [a, b] = s > 0 ? [.1, .66] : [-.66, -.1]; pane(a, b, .3, 1.02, GLASS); pane(a, b, 1.2, 2.12, GLASS); } if (!lo) { bar(K, F, -.012, .012, .15, 2.24, .02, .024, PLAIN, '#55585a'); for (const s of [1, -1]) bar(K, F, s * .055 - .015, s * .055 + .015, .95, 1.25, .02, .08, PLAIN, '#c9ccce'); } return K.build(); };
  const dish = () => { const K = new Kit(), g = '#6e7276', c = [0, .1, .42]; K.box(0, -.12, .03, .12, .28, .05, PLAIN, '#55595d'); K.rod([0, 0, .04], [0, .02, .36], .022, PLAIN, '#55595d', 5); const n = new V3(-.35, .38, .86).normalize(), s = new V3().crossVectors(new V3(0, 1, 0), n).normalize(), u = new V3().crossVectors(n, s), P = (r, a, b) => { const v = new V3(...c).addScaledVector(s, Math.cos(a) * r).addScaledVector(u, Math.sin(a) * r).addScaledVector(n, b); return [v.x, v.y, v.z]; };
    for (let i = 0; i < 14; i++) { const a = i / 14 * PI * 2, b = (i + 1) / 14 * PI * 2; for (const [r0, r1, h0, h1] of [[0, .18, 0, .02], [.18, .32, .02, .075]]) { const q = [P(r0, a, h0), P(r1, a, h1), P(r1, b, h1), P(r0, b, h0)]; if (r0) K.quad(q, PLAIN, g); else K.tri([q[0], q[1], q[2]], PLAIN, g); const m = [...q].reverse(); if (r0) K.quad(m, PLAIN, '#4d5154'); else K.tri([q[0], q[2], q[1]], PLAIN, '#4d5154'); } } const e = new V3(...c).addScaledVector(n, .36).addScaledVector(u, -.12); K.rod(P(.31, -PI / 2, .07), [e.x, e.y, e.z], .012, PLAIN, '#55595d'); K.box(e.x, e.y - .03, e.z, .07, .07, .09, PLAIN, '#2b2d30'); return K.build(); };
  const gate = (K, s) => { // ironwork, standing open into the garden
    const hx = s * 4.98, g = '#1d1f22', a = 1.25, at = (t, y) => [hx + s * Math.cos(a) * t, y, -Math.sin(a) * t]; for (const [p, q] of [[[0, .1], [.86, .1]], [[0, .1], [0, .8]], [[.86, .1], [.86, .8]], [[0, .74], [.86, .74]], [[0, .8], [.43, .95]], [[.43, .95], [.86, .8]]]) K.rod(at(...p), at(...q), .016, PLAIN, g); for (let i = 1; i < 8; i++) K.rod(at(i * .1075, .1), at(i * .1075, .8 + .13 * (1 - Math.abs(i - 4) / 4)), .009, PLAIN, g, 3); };
  const path = K => { for (const s of [1, -1]) K.box(s * SEMI.door, 0, -2.4, 1.1, .035, 5.1, SLAB); }; // paving slabs from each gate to its door
  const front = lo => { const K = new Kit(); const run = (a, b) => { K.box((a + b) / 2, 0, 0, b - a, .66, .22, BRICKS); if (!lo) { const y = .66, h = .12, F = [face(0, .12, 0, 1), face(0, -.12, 0, -1)]; F.forEach((G, i) => { const [p, q] = i ? [-b, -a] : [a, b]; flat(K, G, p, q, y, y + h, 0, BRICKS, 0, 0, [[0, p], [0, q], [h, q], [h, p]]); }); K.quad([[a, y + h, .12], [b, y + h, .12], [b, y + h, -.12], [a, y + h, -.12]], BRICKS, 0, [[0, a], [0, b], [.24, b], [.24, a]]); } else K.box((a + b) / 2, .66, 0, b - a, .12, .24, BRICKS); }, pier = x => { K.box(x, 0, 0, .36, .9, .36, BRICKS); K.box(x, .9, 0, .42, .07, .42, BRICKS); };
    for (const s of [1, -1]) { const q = (a, b) => s > 0 ? run(a, b) : run(-b, -a); q(.18, 4.62); q(6.18, 6.8); pier(s * 4.78); pier(s * 6.02); if (!lo) gate(K, s); } pier(0); path(K); return K.build(); };
  const hedgeG = lo => { const K = new Kit(), hs = (a, b, c) => { const v = Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5; return v - Math.floor(v) - .5; }, bush = (a, b) => { const n = lo ? 1 : Math.max(2, Math.round((b - a) / .42)), T1 = [[-.3, 0], [-.33, .55], [-.24, .98], [0, 1.06], [.24, .98], [.33, .55], [.3, 0]], pt = (i, j) => { const x = a + (b - a) * i / n, j2 = T1[j], r = lo || !j2[1] ? 0 : .11; return [x + (i && i < n ? hs(i, j, 1) * r : 0), j2[1] + hs(i, j, 2 + a) * r, -j2[0] + hs(i, j, 3 + a) * r]; };
      for (let i = 0; i < n; i++) for (let j = 0; j < 6; j++) { const P = [pt(i, j), pt(i + 1, j), pt(i + 1, j + 1), pt(i, j + 1)], U2 = P.map(p => [p[0], p[1] - p[2]]); K.quad(P, LEAF, 0, U2); } for (const [i, r] of [[0, 1], [n, 0]]) for (let j = 1; j < 5; j++) { const P = [pt(i, 0), pt(i, j), pt(i, j + 1)], q = r ? [P[0], P[2], P[1]] : P; K.tri(q, LEAF, 0, q.map(p => [p[2], p[1]])); K.tri([pt(i, 0), pt(i, 6), pt(i, 5)].slice(0, 3)[r ? 'reverse' : 'slice'](), LEAF, 0); } };
    for (const s of [1, -1]) { const q = (a, b) => s > 0 ? bush(a, b) : bush(-b, -a); q(.02, 4.6); q(6.2, 6.8); for (const x of [4.8, 6.02]) { K.box(s * x, 0, 0, .14, 1.02, .14, PLAIN, '#6f5941'); if (!lo) K.box(s * x, 1.02, 0, .18, .05, .18, PLAIN, '#7d664b'); } if (!lo) gate(K, s); } path(K); return K.build(); };

  // the detached house. s: which side the door is on; the bay is on the other
  const solo = (lo, s) => {
    const K = new Kit(), H = SOLO.top, hw = SOLO.w / 2, f = SOLO.d / 2, mid = 2.72, cx = -s * SOLO.bay, dx = s * SOLO.door; ids = 60; const FR = face(0, f, 0, 1), BK = face(0, -f, 0, -1, 3), RT = face(hw, 0, 1, 0, 5), LT = face(-hw, 0, -1, 0, 9), white = '#e4e0d6';
    const two = (F, a, b, holes) => { for (const [y0, y1, k] of [[0, mid, BRICKS], [mid, H, DASH]]) lo ? flat(K, F, a, b, y0, y1, 0, k) : wall(K, F, a, b, y0, y1, holes.filter(h => h[2] >= y0 && h[3] <= y1), k); }, band = (F, a, b) => { bar(K, F, a - .04, b + .04, mid - .1, mid + .03, 0, .04, BRICKS); if (!lo) { bar(K, F, a - .06, b + .06, mid + .03, mid + .1, 0, .06, BRICKS); soldier(K, F, a, b, mid - .33, mid - .1); } };
    const round1 = (F, a, b, c, d) => { if (lo) return; for (const [p, q, r, t] of [[a - .13, a, c, d + .13], [b, b + .13, c, d + .13], [a, b, d, d + .13]]) bar(K, F, p, q, r, t, 0, .035, FRAME); bar(K, F, a - .24, b + .24, c - .1, c, -.08, .12, FRAME); }; // a broad white surround and a sill
    const wd = (F, a, b, c, d, o) => { win(K, F, a, b, c, d, lo, { grid: [2, 4], sill: false, ...o }); round1(F, a, b, c, d); };
    const up1 = [dx - .95, dx + .95, 3.82, 5.2], hD = [dx - .5, dx + .5, .3, 2.42, .16]; two(FR, -hw, hw, [up1, hD]); band(FR, -hw, hw); wd(FR, ...up1, { cols: [1 / 3, 2 / 3] });
    for (const [F, h] of [[RT, [[-.5, .5, 3.4, 4.7], [1.5, 2.6, 1.1, 2.3]]], [LT, [[-.5, .5, 3.4, 4.7], [-2.6, -1.5, 1.1, 2.3]]]]) { two(F, -f, f, h); band(F, -f, f); for (const [a, b, c, d] of h) wd(F, a, b, c, d); }
    const hb = [[-3.7, -1.9, 3.7, 5], [-.6, .6, 3.8, 5], [1.9, 3.7, 3.7, 5], [-3.7, -1.9, 1, 2.4], [1.2, 3.6, 1, 2.4]]; two(BK, -hw, hw, hb); band(BK, -hw, hw); hb.forEach(([a, b, c, d]) => wd(BK, a, b, c, d, { cols: b - a > 1.5 ? [1 / 3, 2 / 3] : [.5] })); if (!lo) bar(K, BK, -.52, .42, .1, 2.17, -.02, .03, FRAME); leaf(K, BK, -.45, .35, .1, 2.1, .035, lo);
    // the bay: three flat sides, white posts at the corners
    const c1 = SOLO.wide - SOLO.flat, L1 = Math.hypot(c1, SOLO.out), nx = SOLO.out / L1, nz = c1 / L1, kx = (1 - nz) / nx, ring = o => [[cx - SOLO.wide - o / nx, f], [cx - SOLO.flat - o * kx, f + SOLO.out + o], [cx + SOLO.flat + o * kx, f + SOLO.out + o], [cx + SOLO.wide + o / nx, f]], N3 = [[-nx, 0, nz], [0, 0, 1], [nx, 0, nz]];
    const belt = (y0, y1, k, o = 0, o1 = o, col) => { const A = ring(o), B1 = ring(o1); let u = 0; for (let i = 0; i < 3; i++) { const l = Math.hypot(A[i + 1][0] - A[i][0], A[i + 1][1] - A[i][1]); K.quad([[A[i][0], y0, A[i][1]], [A[i + 1][0], y0, A[i + 1][1]], [B1[i + 1][0], y1, B1[i + 1][1]], [B1[i][0], y1, B1[i][1]]], k, col, [[u, y0], [u + l, y0], [u + l, y1], [u, y1]], [N3[i], N3[i], N3[i], N3[i]]); u += l; } }, lid = (y, o, k, col, upw) => { const [a, b, c, d] = ring(o).map(p => [p[0], y, p[1]]); K.quad(upw ? [a, b, c, d] : [d, c, b, a], k, col); };
    const ledge = (y0, y1, o) => { belt(y0, y1, FRAME, o); lid(y1, o, FRAME, 0, true); lid(y0, o, FRAME, 0, false); }; belt(0, 1.02, BRICKS); ledge(1.02, 1.12, .1); belt(2.6, 2.76, FRAME, .03); belt(2.76, 3.62, HUNG, .13, .04); lid(2.76, .13, PLAIN, '#6b4436', false); ledge(3.62, 3.72, .1); belt(5.28, H + .02, FRAME, .03);
    for (const [y0, y1] of [[1.12, 2.6], [3.72, 5.28]]) { const id = ++ids, R = ring(0), wide = L1 * 2 + SOLO.flat * 2; let u = 0; for (let i = 0; i < 3; i++) { const l = Math.hypot(R[i + 1][0] - R[i][0], R[i + 1][1] - R[i][1]), G = face(R[i][0], R[i][1], N3[i][0], N3[i][2]); win(K, G, .07, l - .07, y0, y1, lo, { cols: i === 1 ? [1 / 3, 2 / 3] : [], grid: [2, 4], d: -.05, sill: false, id, span: wide, from: u }); for (const [p, q] of [[0, .07], [l - .07, l]]) flat(K, G, p, q, y0, y1, .012, FRAME); u += l; }
      if (!lo) for (const i of [1, 2]) K.rod([R[i][0], y0, R[i][1]], [R[i][0], y1, R[i][1]], .055, FRAME, 0, 6); }
    // the front door, between two white pillars on brick, under a little tiled roof
    if (lo) { flat(K, FR, dx - .5, dx + .5, .3, 2.42, .02, FRAME); leaf(K, FR, dx - .42, dx + .42, .32, 2.1, .03, 1); } else { bar(K, FR, dx - .5, dx - .44, .3, 2.42, -.16, .02, FRAME); bar(K, FR, dx + .44, dx + .5, .3, 2.42, -.16, .02, FRAME); leaf(K, FR, dx - .44, dx + .44, .3, 2.12, -.1); win(K, FR, dx - .44, dx + .44, 2.12, 2.42, 0, { cols: [], over: 0, sill: false, edge: .035, d: -.09, grid: [4, 1] }); }
    for (const t of [-1, 1]) { const a = dx + t * .82; K.box(a, 0, f + .22, .46, .95, .44, BRICKS); K.box(a, .95, f + .24, .56, .07, .52, PLAIN, white); K.box(a, 1.02, f + .2, .38, 1.42, .38, PLAIN, white); if (!lo) K.box(a, 2.38, f + .22, .46, .08, .46, PLAIN, white); }
    K.box(dx, 2.46, f + .24, 2.2, .14, .5, PLAIN, white); K.box(dx, 0, f + .3, 1.18, .3, .62, PLAIN, '#3a3230'); K.box(dx, 0, f + .72, 1.4, .15, .34, PLAIN, '#3a3230'); if (!lo) { K.box(dx, .27, f + .62, 1.2, .035, .05, PLAIN, '#cfcabf'); K.box(dx, .125, f + .895, 1.42, .03, .03, PLAIN, '#cfcabf'); }
    { const a = new Kit(), z = .84, x = 1.32; hip(a, x, 0, z, 2.62, .82, 0, .22, true); if (!lo) for (const t of [1, -1]) a.rod([t * x, 2.63, z], [0, 3.45, .22], .055, ROOF, 0, 6); a.box(0, 2.56, z / 2, 2 * x - .04, .08, z - .02, PLAIN, '#26282b'); for (let i = 0; i < a.p.length; i += 3) { a.p[i] += dx; a.p[i + 2] += f; } for (const q of 'pncuk') for (const v of a[q]) K[q].push(v); }
    // the roof comes to a point, with deep eaves on white brackets
    const ex = hw + .55, ez = f + .82, ey = H + .12, rise = 3.15, Y = ey + rise; K.quad([[-ex, H, -ez], [ex, H, -ez], [ex, H, ez], [-ex, H, ez]], PLAIN, '#dcdad2'); hip(K, ex + .06, -ez - .06, ez + .06, ey, rise, 0, .1);
    for (const t of [1, -1]) { K.box(0, H, t * (ez - .02), 2 * ex, .13, .05, PLAIN, '#e9e8e2'); K.box(t * (ex - .02), H, 0, .05, .13, 2 * ez, PLAIN, '#e9e8e2'); K.box(0, H + .02, t * (ez + .06), 2 * ex + .22, .1, .11, PLAIN, '#26282b'); K.box(t * (ex + .06), H + .02, 0, .11, .1, 2 * ez + .22, PLAIN, '#26282b'); }
    if (!lo) { K.rod([-.14, Y, 0], [.14, Y, 0], .13, ROOF, 0, 6); for (const t of [1, -1]) for (const u of [1, -1]) K.rod([t * (ex + .04), ey + .02, u * (ez + .04)], [t * .1, Y, 0], .12, ROOF, 0, 6);
      for (const a of [s * 4.05, s * .78, -s * 4.05]) { if (Math.abs(a - cx) < SOLO.wide + .15) continue; K.box(a, H - .5, f + .05, .11, .5, .1, FRAME); K.box(a, H - .14, f + .28, .11, .14, .5, FRAME); K.rod([a, H - .42, f + .08], [a, H - .1, f + .46], .045, FRAME); } for (const t of [1, -1]) for (const b of [-3.4, 0, 3.4]) { K.box(t * (hw + .05), H - .5, b, .1, .5, .11, FRAME); K.box(t * (hw + .22), H - .14, b, .38, .14, .11, FRAME); }
      const px = s * 4.32, br = '#4a3226'; K.rod([px, 0, f + .07], [px, H - .3, f + .07], .045, PLAIN, br, 6); K.rod([px, H - .3, f + .07], [px, H + .04, f + .8], .045, PLAIN, br, 6); for (const y of [.5, 1.9, 3.4, 4.8]) K.box(px, y, f + .06, .14, .06, .13, PLAIN, br); K.rod([-s * (hw + .08), 0, -3], [-s * (hw + .08), H, -3], .045, PLAIN, br, 6); }
    // the tall chimney at the door end
    const qx = s * 3.95, qz = -.7; K.box(qx, 5.6, qz, .82, 3.7, .82, BRICKS); K.box(qx, 9.12, qz, .94, .1, .94, BRICKS); K.box(qx, 9.22, qz, 1.06, .1, 1.06, BRICKS); K.box(qx, 9.32, qz, .96, .08, .96, BRICKS); if (!lo) { K.box(qx, 5.9, qz, .98, .62, .98, PLAIN, '#a9adae'); K.box(qx, 9.4, qz, .8, .04, .8, PLAIN, '#9a958c'); } for (const t of [-.2, .2]) { K.rod([qx + t, 9.4, qz], [qx + t, 10.05, qz], .12, PLAIN, '#b8693f', lo ? 4 : 10); if (!lo) { K.rod([qx + t, 10.0, qz], [qx + t, 10.1, qz], .15, PLAIN, '#b8693f', 10); K.rod([qx + t, 9.42, qz], [qx + t, 9.5, qz], .15, PLAIN, '#b8693f', 10); K.disc(qx + t, 10.095, qz, .125, PLAIN, '#1c1512'); } }
    if (!lo) { const x = qx - s * .5, top = 11, z = qz; K.rod([x, 6.3, z], [x, top, z], .022, PLAIN, '#4a4c4f'); K.rod([x - .8, top - .06, z], [x + .8, top - .06, z], .014, PLAIN, '#7d8084'); for (let i = 0; i < 10; i++) { const q = x - .75 + i / 9 * 1.5; K.rod([q, top - .06, z - .4], [q, top - .06, z + .4], .009, PLAIN, '#7d8084', 3); } }
    return K.build();
  };
  const hash3 = (a, b, c) => { const v = Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5; return v - Math.floor(v) - .5; };
  const low = (K, lo, a, b) => { // a low rounded hedge, lumpy like lavender
    const n = lo ? 1 : Math.max(3, Math.round((b - a) / .24)), M1 = lo ? 4 : 7, pt = (i, j) => { const t = j / M1 * PI, end = lo ? 1 : i === 0 || i === n ? .72 : 1, r = lo ? 1 : 1 + hash3(i, j, a) * .22 + .1 * Math.sin(i * 1.9 + a); return [a + (b - a) * i / n, Math.sin(t) * .62 * r * end, -Math.cos(t) * .36 * r * end * (j === 0 || j === M1 ? .85 : 1)]; };
    for (let i = 0; i < n; i++) for (let j = 0; j < M1; j++) { const P = [pt(i, j), pt(i, j + 1), pt(i + 1, j + 1), pt(i + 1, j)]; K.quad(P, LEAF, 0, P.map(p => [p[0], p[1] - p[2]])); } for (const [i, r] of [[0, 1], [n, 0]]) for (let j = 1; j < M1; j++) { const P = [pt(i, 0), pt(i, j), pt(i, j + 1)], q = r ? P.reverse() : P; K.tri(q, LEAF, 0, q.map(p => [p[2], p[1]])); } };
  const ball = (K, x, z, r, col) => { const g = new T.IcosahedronGeometry(r, 2), p = g.attributes.position.array, q = i => { const v = [p[i], p[i + 1], p[i + 2]], k = 1 + hash3(Math.round(v[0] * 90), Math.round(v[1] * 90), Math.round(v[2] * 90)) * .16; return [x + v[0] * k, Math.max(0, r * .85 + v[1] * k), z + v[2] * k]; }; for (let i = 0; i < p.length; i += 9) { const P = [q(i), q(i + 3), q(i + 6)]; K.tri(P, LEAF, col, P.map(v => [v[0] + v[2], v[1] - v[2]])); } };
  const soloFront = (green, s) => lo => { const K = new Kit(), g = -s * SOLO.door, X = a => -s * a, span = (a, b) => [X(a), X(b)].sort((p, q) => p - q), gl = -SOLO.door - .62, gr = -SOLO.door + .62; // along the pavement; -SOLO.door is always the gateway once turned round
    if (green) { low(K, lo, ...span(-4.45, gl - .06)); low(K, lo, ...span(gr + .06, 4.45)); if (!lo) for (const [a, z, r] of [[.1, -3.7, .42], [1.7, -3.45, .5], [3.5, -3.7, .4], [-3.75, -3.9, .5], [-3.6, -2.9, .36]]) ball(K, X(a), z, r); }
    else { const run = (a, b) => { K.box((a + b) / 2, 0, 0, b - a, .66, .22, BRICKS); K.box((a + b) / 2, .66, 0, b - a, .1, .28, BRICKS); }, pier = x => { K.box(x, 0, 0, .36, .9, .36, BRICKS); K.box(x, .9, 0, .42, .07, .42, BRICKS); }; run(...span(-4.5, gl - .2)); run(...span(gr + .2, 4.32)); for (const a of [gl - .18, gr + .18, 4.32]) pier(X(a)); if (!lo) for (const [a, z, r] of [[.1, -3.7, .4], [3.5, -3.7, .42]]) ball(K, X(a), z, r, '#5c7842'); }
    K.box(X(-SOLO.door), 0, -2.05, 1.2, .035, 4.4, SLAB); return K.build(); };

  const STONE = 12, OPT = 900; // OPT: something only some houses have; the shader leaves it off the others
  const terrace = (lo, units, floors) => {
    const K = new Kit(), W = TERR.w[units - 1], hw = W / 2, f = TERR.d / 2, H = 5.8 + 2.6 * (floors - 2), U1 = W / units, FR = face(0, f, 0, 1), BK = face(0, -f, 0, -1, 3), hf = [], hb = [], k = U1 / 4.475; ids = 0;
    const stone = (F, a, b, y0, y1, o = .04) => bar(K, F, a, b, y0, y1, 0, o, STONE), lev = [0, ...Array.from({ length: floors - 1 }, (_, i) => 2.8 + 2.6 * i)];
    const opt = (n, fn) => { const at = K.k.length; fn(); for (let i = at + 1; i < K.k.length; i += 2) K.k[i] = OPT + n; };
    for (let i = 0; i < units; i++) {
      const x0 = -hw + i * U1, dx = x0 + .93 * k, wx = x0 + 3.02 * k, pr = [[wx - .93, wx - .13], [wx + .13, wx + .93]], sash = { cols: [], over: .5, sill: false, d: -.1, edge: .055 };
      // the way in: a stone step, a panelled door set well back and a light over it
      const D = [dx - .46, dx + .46, .14, 2.5, .24]; hf.push(D); stone(FR, dx - .64, dx + .64, 2.5, 2.77); K.box(dx, 0, f + .06, 1.12, .14, .42, STONE);
      if (lo) { flat(K, FR, D[0], D[1], .14, 2.5, .02, FRAME); leaf(K, FR, dx - .4, dx + .4, .14, 2.06, .03, 1); flat(K, FR, dx - .4, dx + .4, 2.12, 2.44, .03, GLASS, 0, ++ids + .8 / 20, [[0, 0], [.8, 0], [.8, .32], [0, .32]]); }
      else { bar(K, FR, D[0], dx - .4, .14, 2.5, -.24, -.12, FRAME); bar(K, FR, dx + .4, D[1], .14, 2.5, -.24, -.12, FRAME); leaf(K, FR, dx - .4, dx + .4, .14, 2.08, -.2); win(K, FR, dx - .4, dx + .4, 2.08, 2.5, 0, { cols: [], over: 0, sill: false, d: -.17, edge: .045 }); bar(K, FR, dx - .1, dx + .1, .14 + .92, .14 + .96, -.2, -.17, PLAIN, '#c9a24a'); }
      // downstairs a pair of sashes with a brick pier between; upstairs one over the door and a pair over the pair
      for (const [j, y] of lev.entries()) { const y0 = j ? y + .8 : .82, y1 = j ? y + 2.3 : 2.5; if (j) { hf.push([dx - .42, dx + .42, y0, y1]); win(K, FR, dx - .42, dx + .42, y0, y1, lo, { ...sash, cols: [.5] }); stone(FR, dx - .6, dx + .6, y1, y1 + .25); stone(FR, dx - .55, dx + .55, y0 - .14, y0, .08); }
        for (const [a, b] of pr) { hf.push([a, b, y0, y1]); win(K, FR, a, b, y0, y1, lo, sash); } stone(FR, wx - 1.12, wx + 1.12, y1, y1 + (j ? .25 : .27)); stone(FR, wx - 1.06, wx + 1.06, y0 - .14, y0, .08); }
      // the back, looking on to the yard
      const m = p => [-(x0 + p[1] * k), -(x0 + p[0] * k), p[2], p[3]], bw = [[.35, 1.35, 1.05, 2.3], ...lev.slice(1).flatMap(y => [[.5, 1.4, y + .95, y + 2.2], [2.5, 3.5, y + .85, y + 2.25]])].map(m), bd = m([1.55, 2.4, .14, 2.12]); hb.push(...bw);
      for (const [a, b, c, d] of bw) { win(K, BK, a, b, c, d, lo, { ...sash, cols: [] }); stone(BK, a - .1, b + .1, d, d + .2); stone(BK, a - .08, b + .08, c - .12, c, .07); } if (lo) flat(K, BK, ...bd, .02, DOOR); else { bar(K, BK, bd[0] - .06, bd[1] + .06, .14, bd[3] + .06, -.02, .03, FRAME); leaf(K, BK, ...bd, .035); }
      if (!lo) { const g = '#1d1f22', px = x0 + .13; K.rod([px, .1, f + .07], [px, H - .05, f + .07], .045, PLAIN, g, 6); for (let y = .7; y < H; y += 1.5) K.box(px, y, f + .06, .15, .06, .12, PLAIN, g); K.rod([px, H - .06, f + .07], [px, H + .06, f + .3], .045, PLAIN, g, 6); K.rod([px, .12, f + .07], [px + .03, .06, f + .2], .045, PLAIN, g, 6); // the downpipe at each join
        for (let a = .14; a < U1 - .05; a += .3) { const p = x0 + a, q = p + .14, y0 = H - .2, y1 = H - .06, c = '#4a2c22'; flat(K, FR, p, q, y0, y1, .085, PLAIN, c); K.quad([FR(p, y0, 0), FR(q, y0, 0), FR(q, y0, .085), FR(p, y0, .085)], PLAIN, c); K.quad([FR(p, y0, 0), FR(p, y0, .085), FR(p, y1, .085), FR(p, y1, 0)], PLAIN, c); K.quad([FR(q, y0, .085), FR(q, y0, 0), FR(q, y1, 0), FR(q, y1, .085)], PLAIN, c); } // little brick brackets under the gutter
        bar(K, FR, x0 + 1.72 * k, x0 + 1.72 * k + .22, .34, .48, 0, .012, PLAIN, '#5b3527'); // air brick
        opt(i * 10 + 1, () => { const y = 2.8 + .3, a = x0 + 1.72 * k; bar(K, FR, a, a + .24, y + 1.3, y + 1.6, 0, .1, PLAIN, '#e6c21c'); }); // a burglar alarm
        opt(i * 10 + 2, () => { const q = .5, a = x0 + 2.4 * k, T0 = t => [H + .02 + 2.9 * t + .06, (f + .32) * (1 - t)]; const [ya, za] = T0(q), [yb, zb] = T0(q + .16); K.quad([[a, ya, za], [a + .6, ya, za], [a + .6, yb, zb], [a, yb, zb]], PLAIN, '#d8dadb'); K.quad([[a + .06, ya + .035, za - .03], [a + .54, ya + .035, za - .03], [a + .54, yb - .01, zb + .04], [a + .06, yb - .01, zb + .04]], PLAIN, '#26323b'); }); // a loft window
        opt(i * 10 + 3, () => { const a = x0 + 1.72 * k + .1, y = 2.8 + 1.9, z = f, c = [a, y + .1, z + .4], n = 12; K.rod([a, y, z], [a, y + .02, z + .36], .02, PLAIN, '#55595d', 5); for (let v = 0; v < n; v++) { const p = v / n * PI * 2, q = (v + 1) / n * PI * 2, P = t => [c[0] + Math.cos(t) * .3, c[1] + Math.sin(t) * .28, c[2] - Math.sin(t) * .1 + .05]; K.tri([c, P(p), P(q)], PLAIN, '#7b7f83'); K.tri([c, P(q), P(p)], PLAIN, '#4d5154'); } }); // a satellite dish
      }
    }
    if (lo) { flat(K, FR, -hw, hw, 0, H, 0, WALL); flat(K, BK, -hw, hw, 0, H, 0, BRICKS); } else { wall(K, FR, -hw, hw, 0, H, hf); wall(K, BK, -hw, hw, 0, H, hb, BRICKS); }
    const rise = 2.9, ez = f + .32, ey = H + .02, Y = ey + rise, sl = Math.hypot(rise, ez); // the roof: slates, a gutter back and front, and a stone coping up every join
    for (const s of [1, -1]) { const F = face(s * hw, 0, s, 0, 5); flat(K, F, -f, f, 0, H, 0, BRICKS); K.tri([F(-f, H), F(f, H), F(0, H + rise * f / ez)], BRICKS, 0, [[5 - f, H], [5 + f, H], [5, H + 2.7]]);
      K.quad(s > 0 ? [[-hw, ey, ez], [hw, ey, ez], [hw, Y, 0], [-hw, Y, 0]] : [[hw, ey, -ez], [-hw, ey, -ez], [-hw, Y, 0], [hw, Y, 0]], ROOF, 0, [[-s * hw, 0], [s * hw, 0], [s * hw, sl], [-s * hw, sl]]); K.quad(s > 0 ? [[hw, H, f], [-hw, H, f], [-hw, H, ez], [hw, H, ez]].reverse() : [[-hw, H, -f], [hw, H, -f], [hw, H, -ez], [-hw, H, -ez]].reverse(), PLAIN, '#3a2a22'); K.box(0, H - .05, s * (ez + .03), W, .1, .13, PLAIN, '#1d1f22');
      for (let i = 0; i <= units; i++) { const a = i ? -hw + i * U1 - .13 : -hw, b = i < units ? -hw + i * U1 + .13 : hw, y = .11, P = (x, t, o) => [x, ey + rise * t + o, s * ez * (1 - t)], q = (p, c) => K.quad(s > 0 ? p : [...p].reverse(), PLAIN, c || '#cbbfa4'); q([P(a, 0, y), P(b, 0, y), P(b, 1, y), P(a, 1, y)]); if (!lo) { q([P(b, 0, 0), P(b, 1, 0), P(b, 1, y), P(b, 0, y)], '#b5aa92'); q([P(a, 1, 0), P(a, 0, 0), P(a, 0, y), P(a, 1, y)], '#b5aa92'); q([P(a, 0, 0), P(b, 0, 0), P(b, 0, y), P(a, 0, y)]); } } }
    if (!lo) K.rod([-hw, Y, 0], [hw, Y, 0], .09, PLAIN, '#6d6258', 6);
    for (let i = 1; i <= units; i++) { // a big shared stack on each join, with its row of pots
      const x = i < units ? -hw + i * U1 : hw - .42, t = Y + 1.3; K.box(x, H + 1.2, 0, .8, t - H - 1.2, 1.5, BRICKS); K.box(x, t, 0, .9, .1, 1.6, BRICKS); K.box(x, t + .1, 0, .98, .1, 1.68, BRICKS); K.box(x, t + .2, 0, .84, .07, 1.52, PLAIN, '#8d877c'); if (!lo) for (const s of [1, -1]) { const z = s * .78, y = Y - rise * .78 / ez; K.box(x, y - .05, z, .9, .2, .1, PLAIN, '#b9bcbd'); }
      for (const [j, z] of [-.54, -.18, .18, .54].entries()) { const put = () => { const c = ['#c9a878', '#b8603c', '#c08a58', '#b8603c'][(j + i) % 4]; K.rod([x, t + .25, z], [x, t + .68, z], .115, PLAIN, c, lo ? 4 : 8); if (!lo) { K.rod([x, t + .62, z], [x, t + .7, z], .14, PLAIN, c, 8); K.disc(x, t + .705, z, .115, PLAIN, '#1c1512', 8); } }; j === 1 ? put() : opt(i * 10 + 4 + j, put); }
      if (!lo) opt(i * 10, () => { const X = x - .3, top = t + 2, z = .4; K.rod([X, t - .8, z], [X, top, z], .02, PLAIN, '#4a4c4f'); K.rod([X - .75, top - .05, z], [X + .7, top - .05, z], .013, PLAIN, '#7d8084'); for (let n = 0; n < 9; n++) { const q = X - .7 + n / 8 * 1.35; K.rod([q, top - .05, z - .36], [q, top - .05, z + .36], .009, PLAIN, '#7d8084', 3); } });
    }
    return K.build();
  };
  // behind: brick walls, a gate for each house standing open, a lean-to and flagstones. Nought is the middle of the back wall; the house is at TERR.up
  const yardB = (lo, units) => { const K = new Kit(), W = TERR.w[units - 1], hw = W / 2, U1 = W / units, D = TERR.up, h = 1.8, run = (x, z, w, d) => { K.box(x, 0, z, w, h, d, BRICKS); K.box(x, h, z, w + (w > d ? 0 : .08), .07, d + (w > d ? .08 : 0), PLAIN, '#a9a08e'); }; ids = 80;
    K.box(0, 0, D / 2, W - .1, .03, D, SLAB); for (let i = 0; i < units; i++) { const x0 = -hw + i * U1; run(x0 + .2, .11, .4, .22); run(x0 + 1.35 + (U1 - 1.35) / 2, .11, U1 - 1.35, .22); const g = K.p.length; if (!lo) { K.box(x0 + .44, .08, .62, .05, 1.68, .88, DOOR); }
      const a = x0 + U1 - 1.12, w = 1.9, z0 = 1.5; const F = face(a, z0, 0, -1), L = face(a - w / 2, 0, -1, 0), R = face(a + w / 2, 0, 1, 0); flat(K, F, -w / 2, w / 2, 0, 2.1, 0, BRICKS); if (!lo) win(K, F, -.35, .35, 1.1, 1.75, 1, { cols: [], over: 0 }); for (const [G, s] of [[L, 1], [R, -1]]) K.quad(s > 0 ? [G(z0, 0), G(D, 0), G(D, 2.9), G(z0, 2.1)] : [G(-D, 0), G(-z0, 0), G(-z0, 2.1), G(-D, 2.9)], BRICKS, 0, s > 0 ? [[z0, 0], [D, 0], [D, 2.9], [z0, 2.1]] : [[-D, 0], [-z0, 0], [-z0, 2.1], [-D, 2.9]]);
      const o = w / 2 + .08; K.quad([[a + o, 2.1, z0 - .12], [a - o, 2.1, z0 - .12], [a - o, 2.98, D], [a + o, 2.98, D]], ROOF, 0, [[o, 0], [-o, 0], [-o, 2.5], [o, 2.5]]); }
    for (let i = 0; i <= units; i++) run(-hw + i * U1 + (i === 0 ? .06 : i === units ? -.06 : 0), D / 2 + .1, .12, D - .2); return K.build(); };
  const OAK = 13, DAUB = 14;
  const tudor = (lo, n, shop, s) => { // n: floors; s: which side the porch is on
    const K = new Kit(), hw = TUD.w / 2, f = TUD.d / 2, G = shop ? TUD.shop : TUD.ground, S = TUD.floor, H = G + S * (n - 1), rise = TUD.rise, zf = i => f + TUD.out * i, top = zf(n - 1); let bn = 0; ids = 0;
    const pr = (a, b) => s > 0 ? [a, b] : [-b, -a];
    const beam = (F, a, b, c, d, w, o = .035, from = 0) => { // a piece of oak from (a,b) to (c,d), standing out from the wall
      const L = Math.hypot(c - a, d - b), rx = (d - b) / L * w / 2, ry = -(c - a) / L * w / 2, t = ++bn * 3.7, P = [[a - rx, b - ry], [a + rx, b + ry], [c + rx, d + ry], [c - rx, d - ry]], uv = [[t, 0], [t + w, 0], [t + w, L], [t, L]], q = (i, k) => F(P[i][0], P[i][1], k); K.quad([q(0, o), q(1, o), q(2, o), q(3, o)], OAK, 0, uv); if (lo) return;
      const e = [[t, 0], [t + .08, 0], [t + .08, L], [t, L]]; K.quad([q(1, o), q(1, from), q(2, from), q(2, o)], OAK, 0, e); K.quad([q(0, from), q(0, o), q(3, o), q(3, from)], OAK, 0, e); };
    const cas = (F, a0, a1, y0, y1, cols, rows, kind = LEAD, id = ++ids) => { // a window of many lights between oak bars
      const w = a1 - a0, g = lo ? .02 : -.07, b = lo ? .03 : -.02; flat(K, F, a0, a1, y0, y1, g, kind, 0, id + w / 20, [[0, 0], [w, 0], [w, y1 - y0], [0, y1 - y0]]); for (let i = 1; i < cols; i++) { const x = a0 + w * i / cols; beam(F, x, y0, x, y1, .07, b, g); } for (let j = 1; j < rows; j++) { const y = y0 + (y1 - y0) * (rows === 2 ? .52 : j / rows); beam(F, a0, y, a1, y, .08, b + .004, g); }
      for (const x of [a0 - .05, a1 + .05]) beam(F, x, y0 - .1, x, y1 + .1, .13, .06); beam(F, a0 - .11, y1 + .05, a1 + .11, y1 + .05, .13, .075); beam(F, a0 - .14, y0 - .06, a1 + .14, y0 - .06, .14, .1); };
    const daub = (F, a0, a1, y0, y1, holes = []) => lo ? flat(K, F, a0, a1, y0, y1, 0, DAUB) : wall(K, F, a0, a1, y0, y1, holes, DAUB, .07);
    const studs = (F, a0, a1, y0, y1, holes, gap, w = .16) => { const N = Math.round((a1 - a0) / gap); for (let i = 1; i < N; i++) { const x = a0 + (a1 - a0) * i / N, at = holes.filter(h => x > h[0] - .16 && x < h[1] + .16).sort((p, q) => p[2] - q[2]); let y = y0; for (const h of at) { if (h[2] - .1 - y > .08) beam(F, x, y, x, h[2] - .1, w); y = h[3] + .08; } if (y1 - y > .08) beam(F, x, y, x, y1, w); } };
    const rail = (F, a0, a1, y, holes, w = .15) => { let a = a0; for (const h of holes.filter(h => y > h[2] - .1 && y < h[3] + .1).sort((p, q) => p[0] - q[0])) { if (h[0] - .1 > a) beam(F, a, y, h[0] - .1, y, w, .045); a = h[1] + .1; } if (a1 > a) beam(F, a, y, a1, y, w, .045); };
    const FR = Array.from({ length: n }, (_, i) => face(0, zf(i), 0, 1)), BK = face(0, -f, 0, -1), SD = t => face(t * hw, 0, t, 0);
    // the ground floor
    if (shop) { const F = FR[0], wins = [[-hw + .3, -.72], [.72, hw - .3]], hol = [...wins.map(w => [...w, .8, 2.38]), [-.5, .5, .12, 2.38]]; daub(F, -hw, hw, 0, G, hol); wins.forEach((w, i) => { cas(F, ...w, .8, 2.38, 4, 1, GLASS, 801 + i); const N = 7; for (let j = 0; j < N; j++) { const a = w[0] - .08 + (w[1] - w[0] + .16) * (j + .5) / N; beam(F, a, .12, a, .74, (w[1] - w[0] + .16) / N - .015, .03); } });
      flat(K, F, -.5, .5, .12, 2.38, lo ? .02 : -.07, OAK, 0, 0, [[90, 0], [91, 0], [91, 2.3], [90, 2.3]]); flat(K, F, -.34, .34, .95, 2.2, lo ? .03 : -.055, GLASS, 0, 803 + .68 / 20, [[0, 0], [.68, 0], [.68, 1.25], [0, 1.25]]); if (!lo) { beam(F, 0, .95, 0, 2.2, .04, -.04, -.055); beam(F, -.34, 1.6, .34, 1.6, .04, -.04, -.055); bar(K, F, .39, .43, 1, 1.2, -.07, .02, PLAIN, '#c9a24a'); } for (const a of [-hw + .11, -.6, .6, hw - .11]) beam(F, a, 0, a, G, .22, .06); beam(F, -hw, 2.46, hw, 2.46, .16, .05); beam(F, -hw, .08, hw, .08, .18, .05); }
    else { const F = FR[0], e = hw - TUD.porch, [a0, a1] = pr(-hw, e), w0 = [...pr(-1.45, .95), .92, 2.18]; daub(F, a0, a1, 0, G, [w0]); studs(F, a0, a1, .2, G, [w0], .43); rail(F, a0, a1, 1.42, [w0]); cas(F, ...w0, 5, 2); beam(F, a0, .1, a1, .1, .22, .06); for (const a of [-hw + .11, e - .11]) beam(F, s * a, 0, s * a, G, .22, .06);
      // the porch: open at the front, with the door at the back of it and a post at the corner
      const zb = f - TUD.deep, B = face(0, zb, 0, 1), [b0, b1] = pr(e, hw), I = face(s * e, 0, s, 0), O = face(s * hw, 0, -s, 0), zz = (t, p, q) => t > 0 ? [-q, -p] : [p, q]; flat(K, B, b0, b1, 0, G, 0, DAUB); for (const [W, t] of [[I, s], [O, -s]]) { const [p, q] = zz(t, zb, f); flat(K, W, p, q, 0, G, 0, DAUB); if (!lo) { studs(W, p, q, .1, G, [], .5); beam(W, p, 1.42, q, 1.42, .13, .04); beam(W, p, .15, q, .15, .2, .05); } }
      K.quad([[b0, G - .1, zb], [b1, G - .1, zb], [b1, G - .1, f], [b0, G - .1, f]], OAK, 0, [[50, 0], [51.7, 0], [51.7, 1.6], [50, 1.6]]); K.quad([[b0, .07, f + .04], [b1, .07, f + .04], [b1, .07, zb], [b0, .07, zb]], SLAB, 0, [[b0, f], [b1, f], [b1, zb], [b0, zb]]); K.quad([[b0, 0, f + .04], [b1, 0, f + .04], [b1, .07, f + .04], [b0, .07, f + .04]], PLAIN, '#8a8278');
      const m = (b0 + b1) / 2, N = 5; for (let i = 0; i < N; i++) { const x = m - .46 + .92 * (i + .5) / N; beam(B, x, .08, x, 2.05, .176, .03); } for (const x of [-.53, .53]) beam(B, m + x, .05, m + x, 2.12, .14, .07); beam(B, m - .6, 2.14, m + .6, 2.14, .16, .08); if (!lo) { for (const y of [.45, 1.65]) bar(K, B, m - .44, m + .3, y, y + .06, .03, .045, PLAIN, '#17181a'); bar(K, B, m + .3, m + .38, 1, 1.12, .03, .08, PLAIN, '#17181a'); }
      const px = s * (hw - .14); K.box(px, 0, f - .11, .22, G, .22, OAK); beam(F, b0, G - .16, b1, G - .16, .3, .06); if (!lo) for (const [p, q] of [[px - s * .1, px - s * .62], [s * (e + .02), s * (e + .5)]]) K.rod([p, G - .85, f - .08], [q, G - .28, f - .08], .06, OAK); }
    // the floors above, each leaning out
    for (let i = 1; i < n; i++) { const F = FR[i], y = G + S * (i - 1), wide = i === 1 ? 1.35 : 1.1, w = [-wide, wide, y + .95, y + 2.08]; daub(F, -hw, hw, y, y + S, [w]); studs(F, -hw, hw, y + .25, y + S - .15, [w], .43); rail(F, -hw, hw, y + 1.38, [w]); cas(F, ...w, i === 1 ? 5 : 4, 2); for (const t of [-1, 1]) beam(F, t * (hw - .11), y, t * (hw - .11), y + S, .22, .06);
      beam(F, -hw - .03, y + .1, hw + .03, y + .1, .26, .1); K.quad([[-hw, y, zf(i - 1)], [hw, y, zf(i - 1)], [hw, y, zf(i)], [-hw, y, zf(i)]], OAK, 0, [[60, 0], [67, 0], [67, .3], [60, .3]]); if (!lo) for (let j = 0; j <= 12; j++) K.box(-hw + .12 + j * (TUD.w - .24) / 12, y - .13, zf(i - 1) + .16, .13, .13, .3, OAK); }
    // the great gable
    const F = FR[n - 1], hy = x => H + rise * (1 - Math.abs(x) / hw), aw = [-.72, .72, H + 1.32, H + 2.28], tri = (F, sg = 1) => K.tri([F(-hw, H), F(hw, H), F(0, H + rise)], DAUB, 0, [[-hw, H], [hw, H], [0, H + rise]]); tri(F); beam(F, -hw, H + .04, hw, H + .04, .26, .09); const cx = y => hw * (1 - (y - H) / rise);
    for (let i = -8; i <= 8; i++) { const x = i * .43, t = hy(x) - .1, in1 = Math.abs(x) < .9; if (in1) beam(F, x, H + .16, x, H + 1.12, .16); else { if (t - H > .3) beam(F, x, H + .16, x, t, .16); } } beam(F, -cx(H + 1.17) + .05, H + 1.17, cx(H + 1.17) - .05, H + 1.17, .17, .055); beam(F, -cx(H + 2.42), H + 2.42, cx(H + 2.42), H + 2.42, .15, .05); for (const t of [-1, 1]) { beam(F, t * .12, H + 3.5, t * .62, H + 2.48, .13); beam(F, t * (hw - .2), H + .12, t * .1, H + rise - .12, .2, .05); }
    { const w = aw[1] - aw[0], fr = .03; flat(K, F, aw[0], aw[1], aw[2], aw[3], fr, LEAD, 0, ++ids + w / 20, [[0, 0], [w, 0], [w, .96], [0, .96]]); for (const x of [-.24, .24]) beam(F, x, aw[2], x, aw[3], .07, .06, fr); for (const x of [-.78, .78]) beam(F, x, aw[2] - .1, x, aw[3] + .1, .13, .08); beam(F, -.9, aw[2] - .05, .9, aw[2] - .05, .12, .11); if (!lo) K.quad([F(-.92, aw[3] + .1, .24), F(.92, aw[3] + .1, .24), F(.92, aw[3] + .2, .02), F(-.92, aw[3] + .2, .02)], PLAIN, '#a9b0b5'); }
    // sides and back
    for (const t of [-1, 1]) { const W = SD(t), r = i => t > 0 ? [-zf(i), f] : [-f, zf(i)]; for (let i = 0; i < n; i++) { const [p, q] = r(i), y0 = i ? G + S * (i - 1) : 0, y1 = i ? y0 + S : G; flat(K, W, p, q, y0, y1, 0, DAUB); studs(W, p, q, y0, y1, [], .95); for (const y of [y0 + .12, (y0 + y1) / 2]) beam(W, p, y, q, y, .2, .045); } }
    { const w = []; for (let i = 0; i < n; i++) { const y = i ? G + S * (i - 1) : 0; w.push([-2.6, -1.1, y + 1, y + 2.05], [i ? 1.1 : 1.5, i ? 2.6 : 2.7, y + 1, y + 2.05]); } daub(BK, -hw, hw, 0, H, w); studs(BK, -hw, hw, .2, H, [...w, [-.5, .5, .1, 2.1]], .86); for (const h of w) cas(BK, ...h, 3, 1); for (let i = 0; i < n; i++) beam(BK, -hw, i ? G + S * (i - 1) : .12, hw, i ? G + S * (i - 1) : .12, .22, .06); for (const t of [-1, 1]) beam(BK, t * (hw - .11), 0, t * (hw - .11), H, .22, .065); for (let i = 0; i < 5; i++) beam(BK, -.36 + i * .18, .1, -.36 + i * .18, 2.05, .176, .03); for (const x of [-.5, .5]) beam(BK, x, 0, x, 2.1, .13, .06); beam(BK, -.57, 2.14, .57, 2.14, .14, .07); tri(BK); beam(BK, -hw, H + .04, hw, H + .04, .22, .06); for (let i = -3; i <= 3; i++) beam(BK, i * .86, H + .1, i * .86, hy(i * .86) - .1, .16); beam(BK, -cx(H + 1.7), H + 1.7, cx(H + 1.7), H + 1.7, .16, .05); }
    // the roofs: one from front to back, and one crossing it
    const ov = .34, ex = hw + ov, lift = .13, Y = H + rise + lift, ye = H + lift - rise * ov / hw, z1 = top + .5, z0 = -f - .35, sl = Math.hypot(ex, Y - ye), T1 = .12;
    for (const t of [1, -1]) { const q = (o, a, b) => [[t * ex, ye - o, a], [t * ex, ye - o, b], [0, Y - o, b], [0, Y - o, a]], A = q(0, z1, z0), U1 = q(T1, z1, z0), uv = [[-z1, 0], [-z0, 0], [-z0, sl], [-z1, sl]]; K.quad(t > 0 ? A : [...A].reverse(), ROOF, 0, t > 0 ? uv : [...uv].reverse()); K.quad(t > 0 ? [...U1].reverse() : U1, OAK, 0, uv); const e = [[t * ex, ye - T1, z1], [t * ex, ye - T1, z0], [t * ex, ye, z0], [t * ex, ye, z1]]; K.quad(t > 0 ? e : e.reverse(), ROOF, 0, [[0, 0], [9, 0], [9, .1], [0, .1]]); }
    for (const [W, sg] of [[face(0, z1, 0, 1), 1], [face(0, z0, 0, -1), -1]]) { for (const t of [-1, 1]) { const nx = (Y - ye) / sl, ny = ex / sl, k = T1 / ny / 2; K.quad(t > 0 ? [W(ex, ye - T1), W(ex, ye), W(0, Y), W(0, Y - T1)] : [W(-ex, ye), W(-ex, ye - T1), W(0, Y - T1), W(0, Y)], ROOF, 0, [[0, 0], [0, .1], [5, .1], [5, 0]]); const g = .19, off = [-t * nx * g, -ny * g]; beam(W, t * (ex + .02) + off[0], ye + off[1], 0, Y - g / ny, .3, -.02, -.1); } }
    K.box(0, Y - .75, z1 + .02, .13, 1.15, .13, OAK); if (!lo) { K.box(0, Y + .4, z1 + .02, .19, .06, .19, OAK); K.rod([0, Y + .46, z1 + .02], [0, Y + 1.15, z1 + .02], .035, OAK); K.rod([0, Y + .03, z1], [0, Y + .03, z0], .1, ROOF, 0, 6); }
    const zc = -1.3, hd = 2.75, rc = rise * .84, X = hw + .22, sc = Math.hypot(hd, rc), yc = H + rc + .1; for (const t of [1, -1]) { const P = [[-X, H + .1, zc + t * hd], [X, H + .1, zc + t * hd], [X, yc, zc], [-X, yc, zc]], uv = [[-X, 0], [X, 0], [X, sc], [-X, sc]]; K.quad(t > 0 ? P : [...P].reverse(), ROOF, 0, t > 0 ? uv : [...uv].reverse()); const Q = P.map(p => [p[0], p[1] - .1, p[2]]); K.quad(t > 0 ? Q.reverse() : Q, OAK, 0, uv);
      const W = SD(t), z = v => -t * v, [p, q] = [z(zc) - hd, z(zc) + hd]; K.tri([W(p, H), W(q, H), W(z(zc), H + rc)], DAUB, 0, [[p, H], [q, H], [z(zc), H + rc]]); for (const i of [-2, -1, 0, 1, 2]) beam(W, z(zc) + i * .85, H, z(zc) + i * .85, H + rc * (1 - Math.abs(i * .85) / hd) - .05, .16); beam(W, p, H + .03, q, H + .03, .22, .06); for (const u of [p, q]) beam(W, u, H, z(zc), H + rc, .2, .15, .05); }
    if (!lo) K.rod([-X, yc + .02, zc], [X, yc + .02, zc], .1, ROOF, 0, 6);
    // a brick chimney with two shafts, on the side away from the porch
    { const x = -s * 2.3, t = Y + 1.1; K.box(x, H + 1, zc, 1.0, t - H - 1.75, .85, BRICKS); K.box(x, t - .75, zc, 1.1, .1, .95, BRICKS); for (const o of [-.26, .26]) { K.box(x + o, t - .65, zc, .4, 1.1, .5, BRICKS); K.box(x + o, t + .45, zc, .5, .1, .6, BRICKS); K.rod([x + o, t + .55, zc], [x + o, t + .95, zc], .12, PLAIN, '#b8693f', lo ? 4 : 8); if (!lo) K.disc(x + o, t + .955, zc, .12, PLAIN, '#1c1512', 8); }
      if (!lo) { K.box(x, yc - .9, zc, 1.12, .3, 1.5, PLAIN, '#8f9395'); opt2(K, 0, () => { const q = x - .6, y = t + 2.1; K.rod([q, t - 1, zc], [q, y, zc], .02, PLAIN, '#4a4c4f'); K.rod([q - .7, y - .05, zc], [q + .7, y - .05, zc], .013, PLAIN, '#7d8084'); for (let i = 0; i < 9; i++) { const u = q - .65 + i / 8 * 1.3; K.rod([u, y - .05, zc - .36], [u, y - .05, zc + .36], .009, PLAIN, '#7d8084', 3); } }); } }
    return K.build();
  };
  const opt2 = (K, n, fn) => { const at = K.k.length; fn(); for (let i = at + 1; i < K.k.length; i += 2) K.k[i] = OPT + n; };
  const RUBBLE = 15, ASH = 16;
  const stoneH = (lo, n) => {
    const K = new Kit(), hw = STO.w / 2, f = STO.d / 2, H = STO.h + STO.floor * (n - 2), rise = STO.rise, FR = face(0, f, 0, 1), BK = face(0, -f, 0, -1, 3), hf = [], hb = []; ids = 0;
    const sash = (F, a0, a1, y0, y1, holes, small, flush = lo) => { const lo = flush; // a sash window in a smooth stone surround
      holes.push([a0, a1, y0, y1, .12]); win(K, F, a0, a1, y0, y1, lo, { cols: [], over: .5, grid: [3, 2], sill: false, d: -.09, edge: .05 }); const t = small ? .13 : .19, o = .035, B = lo ? (a, b, c, d) => flat(K, F, a, b, c, d, .015, ASH) : (a, b, c, d) => bar(K, F, a, b, c, d, 0, o, ASH);
      B(a0 - t, a0, y0 - .12, y1 + t + .03); B(a1, a1 + t, y0 - .12, y1 + t + .03); B(a0, a1, y1, y1 + t + .03); if (lo) B(a0, a1, y0 - .12, y0); else bar(K, F, a0 - .02, a1 + .02, y0 - .12, y0, -.1, .06, ASH); };
    for (const s of [-1, 1]) sash(FR, s * 2.42 - .52, s * 2.42 + .52, .72, 2.4, hf); for (let i = 1; i < n; i++) { const y = i === 1 ? 3.45 : 3.4 + STO.floor * (i - 1), t = i === 1 ? 1.8 : 1.6; for (const a of [-2.42, 0, 2.42]) sash(FR, a - .48, a + .48, y, y + t, hf); }
    // the arched door, with a fanlight over it and a keystone
    const r = .5, sp = 2.12, N = lo ? 8 : 16, dp = -.17, R1 = r + .21, arc = (i, q) => { const a = PI * i / N; return [Math.cos(a) * q, sp + Math.sin(a) * q]; }, P = (p, d) => FR(p[0], p[1], d); hf.push([-r, r, .1, sp + r, .17]);
    for (let i = 0; i < N; i++) { const a = arc(i, r), b = arc(i + 1, r), c = arc(i, R1), e = arc(i + 1, R1), o = lo ? .03 : .045; K.quad([P(a, o), P(c, o), P(e, o), P(b, o)], ASH, 0, [a, c, e, b]); if (lo) { K.tri([P([0, sp], .022), P(a, .022), P(b, .022)], GLASS, 0, [[r, 0], [a[0] + r, a[1] - sp], [b[0] + r, b[1] - sp]], undefined, 40 + 2 * r / 20); continue; }
      K.quad([P(c, o), P(c, 0), P(e, 0), P(e, o)], ASH, 0, [[0, 0], [.05, 0], [.05, .1], [0, .1]]); K.quad([P(a, dp), P(a, o), P(b, o), P(b, dp)], ASH, 0, [[0, 0], [.2, 0], [.2, .1], [0, .1]]); K.tri([P([0, sp], dp + .02), P(a, dp + .02), P(b, dp + .02)], GLASS, 0, [[r, 0], [a[0] + r, a[1] - sp], [b[0] + r, b[1] - sp]], undefined, 40 + 2 * r / 20); const g = arc(i, r - .06), h = arc(i + 1, r - .06), j = arc(i, .2), k = arc(i + 1, .2), l = arc(i, .17), m = arc(i + 1, .17); K.quad([P(g, dp + .05), P(a, dp + .05), P(b, dp + .05), P(h, dp + .05)], FRAME); K.quad([P(l, dp + .05), P(j, dp + .05), P(k, dp + .05), P(m, dp + .05)], FRAME); }
    if (!lo) for (let i = 1; i < 6; i++) { const a = PI * i / 6, c = Math.cos(a), s = Math.sin(a), w = .014, q = (k, t) => [c * k - s * t, sp + s * k + c * t]; K.quad([P(q(.18, -w), dp + .055), P(q(r - .03, -w), dp + .055), P(q(r - .03, w), dp + .055), P(q(.18, w), dp + .055)], FRAME); }
    for (const s of [-1, 1]) { const [a, b] = s > 0 ? [r, R1] : [-R1, -r]; lo ? flat(K, FR, a, b, 0, sp, .03, ASH) : bar(K, FR, a, b, 0, sp, 0, .045, ASH); } K.quad([FR(-.08, sp + r - .03, .08), FR(.08, sp + r - .03, .08), FR(.13, sp + r + .29, .08), FR(-.13, sp + r + .29, .08)], ASH); if (!lo) { K.quad([FR(.08, sp + r - .03, .08), FR(.08, sp + r - .03, 0), FR(.13, sp + r + .29, 0), FR(.13, sp + r + .29, .08)], ASH); K.quad([FR(-.08, sp + r - .03, 0), FR(-.08, sp + r - .03, .08), FR(-.13, sp + r + .29, .08), FR(-.13, sp + r + .29, 0)], ASH); }
    if (lo) { flat(K, FR, -r, r, .1, sp, .02, FRAME); leaf(K, FR, -.43, .43, .1, sp - .05, .03, 1); } else { for (const s of [-1, 1]) { const [a, b] = s > 0 ? [.43, r] : [-r, -.43]; bar(K, FR, a, b, .1, sp, dp, dp + .06, FRAME); } bar(K, FR, -r, r, sp - .05, sp + .03, dp, dp + .07, FRAME); leaf(K, FR, -.43, .43, .1, sp - .05, dp + .02); } K.box(0, 0, f + .1, 1.3, .1, .5, ASH);
    if (!lo) opt2(K, 14, () => { K.box(-.98, 1.95, f + .1, .19, .27, .17, PLAIN, '#17181a'); K.box(-.98, 2.0, f + .1, .15, .17, .18, PLAIN, '#d9cda6'); K.box(-.98, 2.22, f + .1, .24, .04, .22, PLAIN, '#17181a'); }); // a lantern
    // the back
    for (const s of [-1, 1]) sash(BK, s * 2.4 - .5, s * 2.4 + .5, .85, 2.3, hb, 1); for (let i = 1; i < n; i++) { const y = 3.5 + STO.floor * (i - 1); for (const a of [-2.4, 0, 2.4]) sash(BK, a - .45, a + .45, y, y + 1.45, hb, 1); } if (!lo) bar(K, BK, -.5, .5, .1, 2.17, -.02, .03, FRAME); leaf(K, BK, -.43, .43, .1, 2.1, .035, lo);
    for (const [F, h] of [[FR, hf], [BK, hb]]) { lo ? flat(K, F, -hw, hw, 0, H, 0, RUBBLE) : wall(K, F, -hw, hw, 0, H, h, RUBBLE, .12); if (!lo) for (const s of [-1, 1]) for (let y = 0, i = 0; y < H - .3; y += .36, i++) { const w = i % 2 ? .2 : .36, [a, b] = s > 0 ? [hw - w, hw] : [-hw, -hw + w]; flat(K, F, a, b, y, y + .345, .012, ASH); } } // bigger smooth stones up the corners
    // the gable ends rise above the roof, with smooth coping stones
    const Y = H + rise, ez = f + .16, ry0 = H + .04, sl = Math.hypot(f, rise), nz = rise / sl, ny = f / sl, T1 = .3;
    for (const s of [-1, 1]) { const F = face(s * hw, 0, s, 0, 5), hs = []; sash(F, 1.0 * s - .42, 1.0 * s + .42, H + .55, H + 1.65, hs, 1, true); flat(K, F, -f, f, 0, H, 0, RUBBLE); K.tri([F(-f, H), F(f, H), F(0, Y)], RUBBLE, 0, [[5 - f, H], [5 + f, H], [5, Y]]);
      const X0 = s * hw + s * .05, X1 = s * hw - s * T1, xa = Math.min(X0, X1), xb = Math.max(X0, X1), up = .3; for (const t of [1, -1]) { const at2 = (x, z, y) => [x, y, t * z], A = [xa, xb], z0 = f + .2, yb = H - .02 - 0, y0 = yb + up * .9, yt = Y + up; const top = [at2(A[0], z0, y0), at2(A[1], z0, y0), at2(A[1], 0, yt), at2(A[0], 0, yt)]; K.quad(t > 0 ? top : top.reverse(), ASH, 0, [[0, 0], [.35, 0], [.35, 6.7], [0, 6.7]]);
        for (const [x, d] of [[xb, 1], [xa, -1]]) { const q = [at2(x, z0, y0 - .42), at2(x, 0, yt - .5), at2(x, 0, yt), at2(x, z0, y0)], o = d * t > 0; K.quad(o ? q : q.reverse(), ASH, 0, [[0, 0], [6.7, 0], [6.7, .3], [0, .3]]); } const e = [at2(A[0], z0, y0 - .42), at2(A[1], z0, y0 - .42), at2(A[1], z0, y0), at2(A[0], z0, y0)]; K.quad(t > 0 ? e : e.reverse(), ASH); K.box((xa + xb) / 2, H - .35, t * (f + .06), T1 + .05, .33, .3, ASH); }
      K.box((xa + xb) / 2, Y + up - .12, 0, T1 + .05, .26, .34, ASH); }
    // the roof, gutters and downpipe
    const xr = hw - .2, sr = Math.hypot(ez, rise); for (const t of [1, -1]) { const y1 = Y + .04, q = [[-xr, ry0 - .02, ez], [xr, ry0 - .02, ez], [xr, y1, 0], [-xr, y1, 0]].map(p => [p[0], p[1], p[2] * t]), uv = [[-xr, 0], [xr, 0], [xr, sr], [-xr, sr]]; K.quad(t > 0 ? q : [...q].reverse(), ROOF, 0, t > 0 ? uv : [...uv].reverse()); K.box(0, H - .1, t * (ez + .05), 2 * xr - .1, .1, .12, PLAIN, '#cfc4a4'); K.box(0, H - .02, t * (f + .07), 2 * xr, .05, .2, PLAIN, '#4c4438'); } lo ? 0 : K.rod([-xr, Y + .06, 0], [xr, Y + .06, 0], .12, ASH, 0, 6);
    if (!lo) { const x = -hw + .5, g = '#1c1d1f'; K.rod([x, .1, f + .08], [x, H - .35, f + .08], .045, PLAIN, g, 6); K.rod([x, H - .35, f + .08], [x, H - .05, f + .2], .045, PLAIN, g, 6); for (let y = .7; y < H - .4; y += 1.6) K.box(x, y, f + .07, .15, .06, .13, PLAIN, g); }
    // two dormers, on some
    opt2(K, 4, () => { for (const s of [-1, 1]) { const x = s * 1.75, zd = f - .62, y0 = Y - rise * zd / ez + .02, h = 1.2, y1 = y0 + h, zb = zd - h * ez / rise - .05, w = .5, F = face(x, zd, 0, 1); flat(K, F, -w, w, y0 - .12, y1, 0, FRAME); win(K, F, -w + .04, w - .04, y0 + .04, y1 - .05, 1, { cols: [.5], over: 0, id: 50 + s }); if (!lo) for (const c of [-.235, .235]) for (const y of [.42, .8]) bar(K, F, c - .18, c + .18, y0 + y - .011, y0 + y + .011, .04, .05, FRAME);
        for (const t of [-1, 1]) { const q = [[x + t * w, y0 - .1, zd], [x + t * w, y1, zb], [x + t * w, y1, zd]]; K.tri(t > 0 ? q : q.reverse(), PLAIN, '#54585b'); } K.box(x, y1, (zd + zb) / 2 + .08, 2 * w + .2, .07, zd - zb + .12, PLAIN, '#7b7f80'); K.box(x, y1 - .02, zd + .15, 2 * w + .22, .08, .05, FRAME); } });
    // a chimney at each end: one of brick, one of stone
    for (const [s, k, pots] of [[1, BRICKS, 2], [-1, RUBBLE, 3]]) { const x = s * (hw - .75), t = Y + 1.45; K.box(x, Y - .9, -.25, .85, t - Y + .9, 1.15, k); K.box(x, t, -.25, .97, .12, 1.27, ASH); K.box(x, t + .12, -.25, .8, .06, 1.05, PLAIN, '#8d877c'); if (!lo) K.box(x, Y - .28, -.25, .95, .2, 1.3, PLAIN, '#9a9c9c'); for (let i = 0; i < pots; i++) { const z = -.25 + (i - (pots - 1) / 2) * .36, c = (i + pots) % 3 === 1 ? '#d0b27c' : '#b8603c'; K.rod([x, t + .15, z], [x, t + .66, z], .115, PLAIN, c, lo ? 4 : 8); if (!lo) { K.rod([x, t + .6, z], [x, t + .69, z], .14, PLAIN, c, 8); K.disc(x, t + .695, z, .115, PLAIN, '#1c1512', 8); } } }
    if (!lo) opt2(K, 0, () => { const x = hw - 1.3, z = -.25, y = Y + 3.3; K.rod([x, Y - .1, z], [x, y, z], .02, PLAIN, '#6a6c6f'); K.rod([x - .8, y - .05, z], [x + .7, y - .05, z], .013, PLAIN, '#7d8084'); for (let i = 0; i < 10; i++) { const u = x - .75 + i / 9 * 1.4; K.rod([u, y - .05, z - .34], [u, y - .05, z + .34], .009, PLAIN, '#7d8084', 3); } });
    return K.build();
  };
  const ironwork = lo => { // railings on a low stone wall, with a gate standing open. Nought is the front of the house
    const K = new Kit(), hw = STO.w / 2, F = STO.rail, g = '#15161a', gp = .52, y0 = .28, y1 = 1.08; const spike = (x, z, y) => { K.rod([x, y0 - .02, z], [x, y, z], .009, PLAIN, g, 3); if (!lo) { K.rod([x, y, z], [x, y + .05, z], .017, PLAIN, g, 4); K.rod([x, y + .05, z], [x, y + .1, z], .007, PLAIN, g, 3); } };
    const run = (a, b) => { K.box((a + b) / 2, 0, F, b - a, y0 - .04, .22, RUBBLE); K.box((a + b) / 2, y0 - .04, F, b - a, .05, .27, ASH); for (const y of [y0 + .12, y1 - .1]) K.box((a + b) / 2, y, F, b - a, .03, .02, PLAIN, g); const n = Math.round((b - a) / (lo ? .24 : .12)); for (let i = 0; i <= n; i++) spike(a + (b - a) * i / n, F, y1 + (i % 2 && !lo ? -.16 : 0)); for (let i = 0; i <= 2; i++) K.box(a + (b - a) * i / 2, y0, F, .04, y1 - y0 + .12, .04, PLAIN, g); }; run(-hw + .05, -gp); run(gp, hw - .05);
    for (const s of [-1, 1]) { const x = s * (hw - .07); K.box(x, 0, F / 2, .14, y0 - .02, F - .1, RUBBLE); for (const y of [y0 + .12, y1 - .1]) K.box(x, y, F / 2, .02, .03, F, PLAIN, g); const n = lo ? 3 : 7; for (let i = 1; i <= n; i++) spike(x, F * i / (n + 1), y1); }
    const a = 1.35, at3 = (t, y) => [gp - .03 - Math.cos(a) * t, y, F - Math.sin(a) * t]; for (const y of [.12, .45, y1 - .1]) K.rod(at3(0, y), at3(.94, y), .014, PLAIN, g); const n = lo ? 4 : 8; for (let i = 0; i <= n; i++) K.rod(at3(.94 * i / n, .1), at3(.94 * i / n, y1 + .1 * Math.sin(PI * i / n)), i && i < n ? .009 : .018, PLAIN, g, 3); K.box(0, 0, F / 2, 1.0, .03, F, SLAB);
    if (!lo) for (const [x, z, r] of [[-3.3, .5, .2], [-2.5, .8, .16], [-1.5, .4, .2], [1.4, .75, .17], [2.2, .4, .22], [3.2, .7, .19], [-3, F + .17, .1], [-1.1, F + .16, .09], [2.6, F + .17, .11]]) ball(K, x, z, r, '#4f6b35'); return K.build(); };
  const TERRA = 17;
  const redshop = (lo, twin, s) => { // s: which side the doorway is on
    const K = new Kit(), hw = RED.w / 2, f = RED.d / 2, H = RED.h, T1 = .36, FR = face(0, f, 0, 1), BK = face(0, -f, 0, -1, 3); ids = 0;
    const pr = (a, b) => s > 0 ? [a, b] : [-b, -a], B = (F, a, b, c, d, o, k = TERRA) => lo ? flat(K, F, a, b, c, d, Math.max(.012, o * .5), k) : k === BRICKS ? post(F, a, b, c, d, o) : bar(K, F, a, b, c, d, 0, o, k);
    const post = (F, a, b, c, d, o) => { const uv = [[0, c], [o, c], [o, d], [0, d]]; flat(K, F, a, b, c, d, o, BRICKS); K.quad([F(b, c, o), F(b, c, 0), F(b, d, 0), F(b, d, o)], BRICKS, 0, uv); K.quad([F(a, c, 0), F(a, c, o), F(a, d, o), F(a, d, 0)], BRICKS, 0, uv); K.quad([F(a, d, o), F(b, d, o), F(b, d, 0), F(a, d, 0)], BRICKS, 0, [[a, d], [b, d], [b, d + o], [a, d + o]]); }; // brick all the way round
    // a moulding that follows a line of points from left to right: inw towards the wall, out beyond the line, standing from d0 out to d1
    const mould = (F, P, inw, out, d0, d1, k = TERRA) => { const n = P.length, N = P.map((p, i) => { const t = (a, b) => { const x = b[0] - a[0], y = b[1] - a[1], l = Math.hypot(x, y) || 1; return [-y / l, x / l]; }, a = i ? t(P[i - 1], p) : t(p, P[1]), b = i < n - 1 ? t(p, P[i + 1]) : a, x = a[0] + b[0], y = a[1] + b[1], q = Math.max(.7, (x * x + y * y) / 2); return [x / q, y / q]; }), at = (i, o, d) => F(P[i][0] + N[i][0] * o, P[i][1] + N[i][1] * o, d); let u = 0;
      for (let i = 0; i < n - 1; i++) { const l = Math.hypot(P[i + 1][0] - P[i][0], P[i + 1][1] - P[i][1]), v = u + l; K.quad([at(i, -inw, d1), at(i + 1, -inw, d1), at(i + 1, out, d1), at(i, out, d1)], k, 0, [[u, 0], [v, 0], [v, inw + out], [u, inw + out]]); K.quad([at(i, out, d1), at(i + 1, out, d1), at(i + 1, out, d0), at(i, out, d0)], k, 0, [[u, 0], [v, 0], [v, d1 - d0], [u, d1 - d0]]); if (!lo) K.quad([at(i, -inw, Math.max(d0, 0)), at(i + 1, -inw, Math.max(d0, 0)), at(i + 1, -inw, d1), at(i, -inw, d1)], k, 0, [[u, 0], [v, 0], [v, .1], [u, .1]]); u = v; } };
    // a wall under a line of points, with openings in it; back: seen from behind
    const under = (F, P, y0, holes, d, k, back) => { const xs = [...new Set([...P.map(p => p[0]), ...holes.flatMap(h => [h[0], h[1]])])].sort((a, b) => a - b), top = (x, m) => { for (let i = 0; i < P.length - 1; i++) { const [a, b] = [P[i], P[i + 1]]; if (b[0] - a[0] > 1e-6 && m > a[0] && m < b[0]) return a[1] + (b[1] - a[1]) * (x - a[0]) / (b[0] - a[0]); } return y0; };
      for (let i = 0; i < xs.length - 1; i++) { const a = xs[i], b = xs[i + 1], m = (a + b) / 2, ta = top(a, m), tb = top(b, m), h = holes.find(h => m > h[0] && m < h[1]), q = (c, e, g, j) => { const p = [[a, c], [b, e], [b, g], [a, j]], v = p.map(p => F(p[0], p[1], d)), uv = p.map(p => [p[0] + F.u0, p[1]]); K.quad(back ? v.reverse() : v, k, 0, back ? uv.reverse() : uv); }; if (h) { q(y0, y0, h[2], h[2]); q(h[3], h[3], tb, ta); } else q(y0, y0, tb, ta); } };
    const cheeks = (F, holes, dp, k) => { for (const [p, q, r, t] of holes) { const uv = [[0, r], [dp, r], [dp, t], [0, t]]; K.quad([F(p, r, 0), F(p, r, -dp), F(p, t, -dp), F(p, t, 0)], k, 0, uv); K.quad([F(q, r, -dp), F(q, r, 0), F(q, t, 0), F(q, t, -dp)], k, 0, uv); K.quad([F(p, t, 0), F(p, t, -dp), F(q, t, -dp), F(q, t, 0)], k, 0, uv); K.quad([F(p, r, -dp), F(p, r, 0), F(q, r, 0), F(q, r, -dp)], k, 0, uv); } };
    const spin = (x, y, z, L, k = TERRA, seg = lo ? 5 : 10) => { for (let j = 0; j < L.length - 1; j++) { const [r0, y0] = L[j], [r1, y1] = L[j + 1], l = Math.hypot(y1 - y0, r0 - r1) || 1, nr = (y1 - y0) / l, ny = (r0 - r1) / l; for (let i = 0; i < seg; i++) { const a = i / seg * PI * 2, b = (i + 1) / seg * PI * 2, p = (w, r, h) => [x + Math.sin(w) * r, y + h, z + Math.cos(w) * r], n = w => [Math.sin(w) * nr, ny, Math.cos(w) * nr], N = [n(a), n(b), n(b), n(a)]; K.quad([p(a, r0, y0), p(b, r0, y0), p(b, r1, y1), p(a, r1, y1)], k, 0, [[0, y0], [.1, y0], [.1, y1], [0, y1]], N); } } };
    const orb = (x, y, z, r) => { const L = [[r * .75, 0], [r * .75, r * .25], [r * .38, r * .45], [r * .38, r * .7]], n = lo ? 3 : 6, c = r * 1.6; for (let i = 0; i <= n; i++) { const a = -1.15 + (PI / 2 + 1.15) * i / n; L.push([Math.cos(a) * r, c + Math.sin(a) * r]); } spin(x, y, z, L); }; // a ball on a little neck
    const sash = (F, a0, a1, y0, y1, o, t = .15) => { win(K, F, a0, a1, y0, y1, lo, { sill: false, d: -.09, edge: .055, ...o }); B(F, a0 - t, a0, y0, y1, .045); B(F, a1, a1 + t, y0, y1, .045); B(F, a0 - t - .04, a1 + t + .04, y0 - .15, y0, .1); B(F, a0 - t, a1 + t, y1, y1 + .16, .06); };
    const bays = [-RED.bay, RED.bay], X = s * RED.bay, SX = -s * RED.bay;
    // the ground floor: a shop window and the doorway
    const shopw = [SX - 1.36, SX + 1.36, .78, 2.55, .14], door = [X - .62, X + .62, .16, 2.72, .3], up = bays.map(c => [c - .86, c + .86, 4.25, 6.3, .14]), hf = [shopw, door, ...up]; lo ? flat(K, FR, -hw, hw, 0, H, 0, BRICKS) : wall(K, FR, -hw, hw, 0, H, hf, BRICKS);
    win(K, FR, shopw[0], shopw[1], shopw[2], shopw[3], lo, { cols: [1 / 3, 2 / 3], over: .2, sill: false, d: -.08, edge: .07, id: 801 }); for (const t of [-1, 1]) { const e = SX + t * 1.42; B(FR, e - .06, e + .06, .55, 2.62, .07); } B(FR, SX - 1.5, SX + 1.5, .64, .78, .13); B(FR, SX - 1.48, SX + 1.48, 2.55, 2.68, .08); if (!lo) for (const i of [-1, 0, 1]) { const c = SX + i * .92; bar(K, FR, c - .38, c + .38, .2, .54, .08, .1, TERRA); }
    B(FR, SX - 1.5, SX + 1.5, 2.68, 3.52, .06); // behind the sign
    for (const [a, b] of [[-hw - .05, X - .95], [X + .95, hw + .05]].filter(q => q[1] - q[0] > .1)) B(FR, a, b, 0, .58, .075, BRICKS), B(FR, a, b, .58, .66, .1);
    // the doorway: square headed, between moulded piers, with a curved hood on top
    { const [a, b, y0, y1, dp] = door, D = -dp; if (lo) { flat(K, FR, a, b, 0, y1, .02, FRAME); leaf(K, FR, a + .08, b - .08, .16, 2.12, .035, 1); flat(K, FR, a + .1, b - .1, 2.2, y1 - .06, .04, GLASS, 0, ++ids + .05, [[0, 0], [1, 0], [1, .5], [0, .5]]); }
      else { flat(K, FR, a, b, y0, y1, D, PLAIN, '#15120f'); for (const [p, q] of [[a, a + .07], [b - .07, b]]) bar(K, FR, p, q, y0, y1, D, D + .09, FRAME); for (const t of [-1, 1]) { const [p, q] = t > 0 ? [X + .005, b - .07] : [a + .07, X - .005], w = q - p; flat(K, FR, p, q, y0, 2.14, D + .02, DOOR); for (const [c, e] of [[.1, .75], [.88, 1.1]]) bar(K, FR, p + .09, q - .09, y0 + c, y0 + e, D + .02, D + .045, DOOR); flat(K, FR, p + .1, q - .1, y0 + 1.22, 2.02, D + .03, GLASS, 0, 40 + (w - .2) / 20, [[0, 0], [w - .2, 0], [w - .2, .65], [0, .65]]); for (const [c, e, g, h] of [[p + .07, q - .07, y0 + 1.19, y0 + 1.23], [p + .07, q - .07, 2.0, 2.05], [p + .07, p + .11, y0 + 1.19, 2.05], [q - .11, q - .07, y0 + 1.19, 2.05]]) bar(K, FR, c, e, g, h, D + .02, D + .05, DOOR); const k = X + t * .07; bar(K, FR, k - .015, k + .015, 1.05, 1.35, D + .03, D + .09, PLAIN, '#c9a24a'); }
        bar(K, FR, a, b, 2.14, 2.22, D, D + .1, FRAME); win(K, FR, a, b, 2.22, y1, 0, { cols: [1 / 3, 2 / 3], over: 0, sill: false, d: D + .04, edge: .05 }); }
      for (const t of [-1, 1]) { const p = X + t * .8, F1 = (w, c, d, o) => B(FR, p - w, p + w, c, d, o); F1(.18, 0, 2.62, .13); if (!lo) { F1(.21, 0, .5, .17); F1(.21, .5, .58, .19); F1(.07, .75, 2.3, .155); F1(.2, 2.44, 2.52, .17); } F1(.22, 2.62, 2.74, .2); }
      B(FR, X - 1.02, X + 1.02, 2.74, 2.94, .15); B(FR, X - 1.1, X + 1.1, 2.94, 3.02, .24); const n = lo ? 5 : 12, R0 = 1.06, r = .47, A = i => { const w = PI * (1 - i / n); return [X + Math.cos(w) * R0, 3.02 + Math.sin(w) * r]; }, P = Array.from({ length: n + 1 }, (_, i) => A(i)); under(FR, P, 3.02, [], lo ? .06 : .08, TERRA); mould(FR, P, .11, .04, 0, .24); if (!lo) { const P2 = P.map(p => [X + (p[0] - X) * .8, 3.02 + (p[1] - 3.02) * .68]); mould(FR, P2, .04, 0, 0, .13); const c = [X, 3.04]; for (let i = 1; i < 8; i++) { const w = PI * i / 8, x = Math.cos(w), y = Math.sin(w), g = .02, q = (l, o) => FR(c[0] + x * .7 * l - y * o, c[1] + y * .26 * l + x * o * .5, .1); K.quad([q(.3, -g), q(1, -g * 1.8), q(1, g * 1.8), q(.3, g)], TERRA); } } // a shell in the hood
      K.box(X, 0, f + .02, 1.6, .16, .56, PLAIN, '#a29a8c'); }
    // brick piers up the front, dressed in terracotta, and the bands across
    for (const [a, b] of [[-hw - .02, -hw + .46], [-.23, .23], [hw - .46, hw + .02]]) { B(FR, a, b, 0, 3.3, .11, BRICKS); B(FR, a - .02, b + .02, 0, .62, .15, BRICKS); B(FR, a - .03, b + .03, 3.3, 3.66, .16); B(FR, a, b, 3.9, 5.5, .11, BRICKS); B(FR, a - .02, b + .02, 3.9, 4.16, .15); B(FR, a, b, 5.5, 7.1, .115); if (!lo) { for (let y = 5.62; y < 6.9; y += .3) bar(K, FR, a - .015, b + .015, y, y + .2, .1, .145, TERRA); bar(K, FR, a - .03, b + .03, 6.95, 7.2, 0, .18, TERRA); for (const y of [1.3, 2.3]) bar(K, FR, a - .01, b + .01, y, y + .16, 0, .13, TERRA); } }
    const course = (y0, y1, o) => K.box(0, y0, f + (o - .45) / 2, 2 * (hw + o), y1 - y0, o + .45, TERRA); course(3.62, 3.74, .13); course(3.74, 3.86, .22); course(H - .42, H - .3, .16); course(H - .3, H - .14, .25); course(H - .14, H, .38); if (!lo) for (let i = 0; i < 27; i++) K.box(-hw + .1 + i * (RED.w - .2) / 26, H - .41, f + .2, .13, .11, .14, TERRA);
    // the tall windows on the first floor, under pointed pediments
    for (const h of up) { const c = (h[0] + h[1]) / 2; sash(FR, h[0], h[1], h[2], h[3], { cols: [1 / 3, 2 / 3], over: .3, grid: [1, 1] }, .17); if (!lo) for (const t of [-1, 1]) K.box(c + t * .94, 3.9, f + .05, .16, .2, .12, TERRA); B(FR, c - 1.12, c + 1.12, 6.46, 6.56, .19); const P = [[c - 1.14, 6.56], [c, 7.04], [c + 1.14, 6.56]]; under(FR, P, 6.56, [], .05, TERRA); mould(FR, P, .1, .03, 0, .2); }
    // the gables: sweeping in from the piers, a step, and a rounded head
    const n = lo ? 3 : 8, sweep = (x0, y0, x1, y1) => Array.from({ length: n + 1 }, (_, i) => { const w = PI / 2 * i / n; return [x0 - (x0 - x1) * Math.sin(w), y1 - (y1 - y0) * Math.cos(w)]; }), head = (r, y, h) => Array.from({ length: n + 1 }, (_, i) => { const w = PI / 2 * i / n; return [r * Math.cos(w), y + h * Math.sin(w)]; }), whole = (cx, R) => [...R.map(p => [cx - p[0], p[1]]), ...[...R].reverse().slice(1).map(p => [cx + p[0], p[1]])];
    const gab = (cx, R, holes) => { const P = whole(cx, R); under(FR, P, H, lo ? [] : holes, 0, BRICKS); if (!lo) cheeks(FR, holes, .13, BRICKS); under(FR, P, H - .3, [], -T1, BRICKS, true); mould(FR, P, .15, .06, -T1 - .05, .09); if (!lo) mould(FR, P, .045, .1, -.02, .15); const bk = P.map(p => [-p[0], p[1]]).reverse(), G = face(0, f - T1, 0, -1); mould(G, bk, .12, .06, 0, .05); };
    if (!twin) { const c = 1.12, holes = [-c, c].map(x => [x - .58, x + .58, 8.12, 10.0]); gab(0, [[3.4, 8.7], ...sweep(3.4, 8.8, 2.5, 10.1), [2.5, 10.42], ...sweep(2.16, 10.42, 1.14, 11.6), [1.14, 11.86], ...head(.98, 11.86, .8)], holes); for (const h of holes) sash(FR, ...h, { cols: [.5], over: .32, grid: [1, 1] }, .13);
      B(FR, -.2, .2, H, 10.3, .1, BRICKS); B(FR, -.24, .24, 9.2, 10.3, .125); B(FR, -.62, .62, 10.36, 11.02, .1); if (!lo) { bar(K, FR, -.5, .5, 10.46, 10.92, .1, .13, TERRA); for (const x of [-.3, 0, .3]) bar(K, FR, x - .1, x + .1, 10.55, 10.83, .13, .16, TERRA); } B(FR, -.72, .72, 11.02, 11.12, .17); { const P = [[-.72, 11.12], [0, 11.46], [.72, 11.12]]; under(FR, P, 11.12, [], .06, TERRA); mould(FR, P, .08, .03, 0, .17); } B(FR, -.98, .98, 11.78, 11.88, .12); if (!lo) for (let i = 1; i < 8; i++) { const w = PI * i / 8, x = Math.cos(w), y = Math.sin(w), q = (l, o) => FR(x * l - y * o, 11.9 + y * l * .78 + x * o, .04); K.quad([q(.2, -.03), q(.76, -.07), q(.76, .07), q(.2, .03)], TERRA); }
      for (const t of [-1, 1]) { K.box(t * 2.33, 10.46, f - .15, .26, .12, .4, TERRA); orb(t * 2.33, 10.58, f - .15, .14); } }
    else { for (const cx of bays) { const holes = [[cx - .56, cx + .56, 8.12, 9.72]]; gab(cx, [[1.53, 8.6], ...sweep(1.53, 8.7, .98, 9.85), [.98, 10.1], ...head(.82, 10.1, .68)], holes); sash(FR, ...holes[0], { cols: [.5], over: .32, grid: [1, 1] }, .13); B(FR, cx - .82, cx + .82, 10.06, 10.15, .12); if (!lo) for (let i = 1; i < 8; i++) { const w = PI * i / 8, x = Math.cos(w), y = Math.sin(w), q = (l, o) => FR(cx + x * l - y * o, 10.17 + y * l * .78 + x * o, .04); K.quad([q(.17, -.025), q(.62, -.06), q(.62, .06), q(.17, .025)], TERRA); } for (const t of [-1, 1]) orb(cx + t * .9, 10.14, f - .15, .09); }
      K.box(0, H, f - .15, .7, 2.75, .6, BRICKS); for (const y of [8.7, 9.75]) K.box(0, y, f - .15, .78, .14, .68, TERRA); K.box(0, H + 2.75, f - .15, .86, .12, .76, TERRA); K.box(0, H + 2.87, f - .15, .7, .14, .6, TERRA); K.box(0, H + 3.01, f - .15, .5, .12, .42, TERRA); }
    for (const t of [-1, 1]) { const x = t * (hw - .22); K.box(x, H, f - .13, .5, 1.2, .52, BRICKS); K.box(x, H + .55, f - .13, .55, .12, .57, TERRA); K.box(x, H + 1.2, f - .13, .62, .1, .64, TERRA); K.box(x, H + 1.3, f - .13, .5, .1, .52, TERRA); orb(x, H + 1.4, f - .13, .19); }
    // sides and back
    for (const t of [-1, 1]) { const F = face(t * hw, 0, t, 0, 5), hs = [[-.5, .5, 4.4, 5.95], [t * 2.6 - .45, t * 2.6 + .45, 4.4, 5.95]]; lo ? flat(K, F, -f, f, 0, H, 0, BRICKS) : wall(K, F, -f, f, 0, H, hs, BRICKS, .12); for (const h of hs) { win(K, F, ...h, lo, { cols: [], over: .5, sill: false, d: -.08, grid: [2, 1] }); B(F, h[0] - .08, h[1] + .08, h[2] - .12, h[2], .07); B(F, h[0] - .1, h[1] + .1, h[3], h[3] + .2, .025); } }
    const hb = [[-3, -1.8, 1.1, 2.6], [1.6, 3, 1.1, 2.6], ...[-2.4, 0, 2.4].map(c => [c - .55, c + .55, 4.4, 6.1])]; lo ? flat(K, BK, -hw, hw, 0, H, 0, BRICKS) : wall(K, BK, -hw, hw, 0, H, hb, BRICKS, .12); for (const h of hb) { win(K, BK, ...h, lo, { cols: h[1] - h[0] > 1.3 ? [.5] : [], over: .5, sill: false, d: -.08, grid: [2, 1] }); B(BK, h[0] - .08, h[1] + .08, h[2] - .12, h[2], .07); B(BK, h[0] - .1, h[1] + .1, h[3], h[3] + .2, .025); } if (!lo) bar(K, BK, -.52, .52, .1, 2.2, -.02, .03, FRAME); leaf(K, BK, -.45, .45, .1, 2.12, .035, lo); B(BK, -hw, hw, H - .08, H + .1, .04); // a band over the join with the gable
    // slate roofs running back from the gables
    const z1 = f - T1, z0 = -f - .22, rf = (cx, half, rise, oL, oR) => { const Y = H + rise, k = rise / half; for (const t of [-1, 1]) { const o = t > 0 ? oR : oL, x = half + o, y = H + .05 - k * o, l = Math.hypot(x, Y + .05 - y), P = [[cx + t * x, y, z1], [cx + t * x, y, z0], [cx, Y + .05, z0], [cx, Y + .05, z1]], uv = [[-z1, 0], [-z0, 0], [-z0, l], [-z1, l]]; K.quad(t > 0 ? P : [...P].reverse(), ROOF, 0, t > 0 ? uv : [...uv].reverse()); const e = P.map(p => [p[0], p[1] - .09, p[2]]); K.quad(t > 0 ? e.reverse() : e, PLAIN, '#4a4038'); const g = [[cx + t * x, y - .09, z0], [cx + t * x, y, z0], [cx, Y + .05, z0], [cx, Y - .04, z0]]; K.quad(t > 0 ? g : g.reverse(), PLAIN, '#3c3a3a'); if (o > .1) K.box(cx + t * (x + .03), y - .08, (z1 + z0) / 2, .12, .1, z1 - z0, PLAIN, '#1c1d1f'); }
      K.tri([BK(-cx - half, H), BK(-cx + half, H), BK(-cx, Y)], BRICKS, 0, [[-half, H], [half, H], [0, Y]]); if (!lo) K.rod([cx, Y + .07, z1], [cx, Y + .07, z0], .09, TERRA, 0, 6); };
    if (twin) { rf(-hw / 2, hw / 2, 2, .2, 0); rf(hw / 2, hw / 2, 2, 0, .2); } else rf(0, hw, 3.5, .2, .2);
    if (!lo) for (const t of [-1, 1]) { const x = t * (hw + .07), z = -f + .5; K.rod([x, .1, z], [x, H - .25, z], .045, PLAIN, '#1c1d1f', 6); K.rod([x, H - .25, z], [t * (hw + .2), H - .1, z], .045, PLAIN, '#1c1d1f', 6); for (let y = .8; y < H - .5; y += 1.7) K.box(x, y, z, .13, .06, .15, PLAIN, '#1c1d1f'); }
    // a tall chimney on the shop side
    { const x = -s * (hw - .55), z = -1.6, t = twin ? 11.3 : 12.2; K.box(x, H - .4, z, .8, t - H + .4, 1.25, BRICKS); K.box(x, t - .75, z, .88, .12, 1.33, TERRA); K.box(x, t, z, .94, .12, 1.39, TERRA); K.box(x, t + .12, z, 1.02, .1, 1.47, TERRA); if (!lo) K.box(x, H + .1, z, .92, .5, 1.4, PLAIN, '#8f9395'); for (const o of [-.38, 0, .38]) { K.rod([x, t + .2, z + o], [x, t + .72, z + o], .12, PLAIN, '#b8603c', lo ? 4 : 8); if (!lo) { K.rod([x, t + .66, z + o], [x, t + .75, z + o], .145, PLAIN, '#b8603c', 8); K.disc(x, t + .755, z + o, .12, PLAIN, '#1c1512', 8); } }
      if (!lo) opt2(K, 0, () => { const q = x + s * .5, y = t + 1.9; K.rod([q, t - .9, z], [q, y, z], .02, PLAIN, '#4a4c4f'); K.rod([q - .7, y - .05, z], [q + .7, y - .05, z], .013, PLAIN, '#7d8084'); for (let i = 0; i < 9; i++) { const u = q - .65 + i / 8 * 1.3; K.rod([u, y - .05, z - .36], [u, y - .05, z + .36], .009, PLAIN, '#7d8084', 3); } }); }
    return K.build();
  };
  const BANDED = 18, PALE = 19;
  const block = (lo, k, n) => { // k: windows across the middle part; n: floors
    const K = new Kit(), hw = BLKW(k) / 2, c = hw - BLK.end, f = BLK.d / 2, fe = f - BLK.back, H = BLKH(n), yC = BLK.first + (n - 2) * BLK.floor, FR = face(0, f, 0, 1), FE = face(0, fe, 0, 1), BK = face(0, -f, 0, -1, 3); ids = 0;
    const B = (F, a, b, y0, y1, o, kd, col) => lo ? flat(K, F, a, b, y0, y1, Math.max(.012, o * .5), kd, col) : bar(K, F, a, b, y0, y1, 0, o, kd, col), tile = '#4a2c22';
    const pane = (F, [a, b, y0, y1], cols, plain) => { // a white metal window; plain: fewer pieces, for the sides and back
      const w = b - a, code = ++ids + w / 20, g = lo ? .025 : -.1, e = .05, uv = [[0, 0], [w, 0], [w, y1 - y0], [0, y1 - y0]]; flat(K, F, a, b, y0, y1, g, GLASS, 0, code, uv);
      const S = lo || plain ? (p, q, r, t) => flat(K, F, p, q, r, t, g + .02, FRAME) : (p, q, r, t) => bar(K, F, p, q, r, t, g, g + .05, FRAME); S(a, b, y0, y0 + e); S(a, b, y1 - e, y1); S(a, a + e, y0 + e, y1 - e); S(b - e, b, y0 + e, y1 - e); for (const m of cols) S(a + w * m - .03, a + w * m + .03, y0 + e, y1 - e); if (!lo && !plain && w > 1) S(a + w * (cols[cols.length - 1] || 0) + .03, b - e, y0 + .42, y0 + .46);
      B(F, a - .06, b + .06, y0 - .08, y0, .07, PLAIN, tile); };
    const walls = (F, a, b, y0, y1, hs, kd) => lo ? flat(K, F, a, b, y0, y1, 0, kd) : wall(K, F, a, b, y0, y1, hs.filter(h => h[0] >= a && h[1] <= b && h[2] >= y0 && h[3] <= y1), kd, .12), lvl = i => i ? BLK.first + (i - 1) * BLK.floor + .72 : 1.4, bay = i => (i - (k - 1) / 2) * BLK.bay;
    // the middle part: stone base, banded dark brick, then the floors up to the ledge
    const r = .95, sp = 2.6, top = sp + r, mid = (k - 1) / 2, g0 = [], up = []; for (let i = 0; i < k; i++) if (i !== mid) g0.push([bay(i) - .62, bay(i) + .62, lvl(0), lvl(0) + 1.65]); for (let j = 1; j < n - 1; j++) for (let i = 0; i < k; i++) { const w = i === mid ? .92 : .62; up.push([bay(i) - w, bay(i) + w, lvl(j), lvl(j) + 1.6]); }
    const door = [-r, r, 0, top, .5]; walls(FR, -c, c, 0, 3.72, [door, ...g0], BANDED); walls(FR, -c, c, 3.72, yC, up, BRICKS); for (const h of g0) pane(FR, h, [.5]); for (const h of up) pane(FR, h, h[1] - h[0] > 1.5 ? [.2, .8] : [.5]);
    for (const [a, b] of [[-c - .04, -r - .3], [r + .3, c + .04]]) { B(FR, a, b, 0, .72, .07, PALE); B(FR, a, b, .72, .8, .1, PALE); B(FR, a, b, 3.68, 3.8, .09, PLAIN, tile); }
    for (const s of [-1, 1]) { const F = face(s * c, f, s, 0), [a, b] = s > 0 ? [0, BLK.back] : [-BLK.back, 0]; flat(K, F, a, b, 0, 3.72, 0, BANDED); flat(K, F, a, b, 3.72, yC, 0, BRICKS); }
    // bricks on end under the ledge, and the ledge
    if (lo) flat(K, FR, -c, c, yC - .52, yC - .08, .01, BANDED); else { soldier(K, FR, -c, c, yC - .3, yC - .08); soldier(K, FR, -c, c, yC - .56, yC - .34); const N = Math.round(2 * c / .3); for (let i = 0; i < N; i++) { const x = -c + (i + .5) * 2 * c / N; bar(K, FR, x - .05, x + .05, yC - .52, yC - .1, 0, .04, BRICKS); } } K.box(0, yC - .08, (fe + f + .14) / 2, 2 * c + .28, .2, f + .14 - fe, PALE);
    // the arched way in: rings of brick, a pale stone doorcase with a plain name panel, and blue doors
    { const N = lo ? 6 : 14, D = lo ? .03 : -.5, arc = (i, q) => { const a = PI * i / N; return [Math.cos(a) * q, sp + Math.sin(a) * q]; }, P = (p, d) => FR(p[0], p[1], d);
      for (let i = 0; i < N; i++) { const a = arc(i, r), b = arc(i + 1, r), o = arc(i, r + .3), e = arc(i + 1, r + .3), u = PI * i / N * 1.1, v = PI * (i + 1) / N * 1.1; K.quad([P(a, .05), P(o, .05), P(e, .05), P(b, .05)], BRICKS, 0, [[0, u], [.3, u], [.3, v], [0, v]]); K.tri([P([0, sp], D + .01), P(a, D + .01), P(b, D + .01)], GLASS, 0, [[r, 0], [a[0] + r, a[1] - sp], [b[0] + r, b[1] - sp]], undefined, 60 + 2 * r / 20); if (lo) continue;
        K.quad([P(o, .05), P(o, 0), P(e, 0), P(e, .05)], BRICKS); K.quad([P(a, D), P(a, .05), P(b, .05), P(b, D)], PALE, 0, [[0, u], [.5, u], [.5, v], [0, v]]); const sx = i < N / 2 ? r : -r; if (i !== N / 2 - .5) K.tri(i < N / 2 ? [P(a, 0), P([sx, top], 0), P(b, 0)] : [P(a, 0), P([sx, top], 0), P(b, 0)], BANDED, 0, [a, [sx, top], b]); }
      if (!lo) { K.tri([P([r, top], 0), P([-r, top], 0), P([0, top], 0)], BANDED); for (let i = 1; i < 6; i++) { const a = PI * i / 6, x = Math.cos(a), y = Math.sin(a), q = (l, t) => FR(x * l - y * t, sp + y * l + x * t, D + .04); K.quad([q(.05, -.018), q(r, -.018), q(r, .018), q(.05, .018)], FRAME); } }
      for (const s of [-1, 1]) { const [a, b] = s > 0 ? [r, r + .3] : [-r - .3, -r]; B(FR, a, b, 0, sp, .05, PALE); }
      const S = (a, b, y0, y1, o, kd, col) => lo ? flat(K, FR, a, b, y0, y1, D + o * .3, kd, col) : bar(K, FR, a, b, y0, y1, D, D + o, kd, col); if (lo) flat(K, FR, -r, r, .3, sp, D, PALE); else flat(K, FR, -r, r, 0, sp, D, PALE); S(-r, r, 2.2, 2.62, .12, PALE); S(-.72, .72, 2.28, 2.54, .15, PLAIN, '#cfc6b2');
      for (const s of [-1, 1]) { const [a, b] = s > 0 ? [.008, .68] : [-.68, -.008]; S(a, b, .32, 2.2, .06, PLAIN, '#1d2f63'); if (!lo) { flat(K, FR, a + .12, b - .12, 1.15, 2.05, D + .065, GLASS, 0, 61 + .43 / 20, [[0, 0], [.43, 0], [.43, .9], [0, .9]]); bar(K, FR, s * .07 - .015, s * .07 + .015, 1.0, 1.5, D + .06, D + .11, PLAIN, '#c9ccce'); } }
      K.box(0, 0, f - .12, 1.9, .3, .78, PALE); K.box(0, 0, f + .38, 2.3, .15, .34, PALE); if (!lo) for (const s of [-1, 1]) { K.box(s * 1.12, 2.35, f + .1, .16, .3, .16, PLAIN, '#e9e4d2'); K.box(s * 1.12, 2.65, f + .1, .2, .05, .2, PLAIN, '#17181a'); } }
    // the ends, and the top floor right across
    const he = [], ht = []; for (let j = 0; j < n - 1; j++) for (const s of [-1, 1]) he.push([s * (c + .98) - .38, s * (c + .98) + .38, lvl(j), lvl(j) + 1.62]); for (const s of [-1, 1]) ht.push([s * (c + .98) - .38, s * (c + .98) + .38, lvl(n - 1), lvl(n - 1) + 1.6]); for (let i = 0; i < k; i++) ht.push([bay(i) - .62, bay(i) + .62, lvl(n - 1), lvl(n - 1) + 1.6]);
    walls(FE, -hw, -c, 0, yC, he, BRICKS); walls(FE, c, hw, 0, yC, he, BRICKS); walls(FE, -hw, hw, yC, H, ht, BRICKS); for (const h of [...he, ...ht]) pane(FE, h, h[1] - h[0] > 1 ? [.5] : [.3]);
    // sides and back
    for (const s of [-1, 1]) { const F = face(s * hw, 0, s, 0, 5), [a, b] = s > 0 ? [-fe, f] : [-f, fe], hs = []; for (let j = 0; j < n; j++) for (const z of [-4.1, -1.4, 1.4, 4.1]) hs.push([z - .5, z + .5, lvl(j), lvl(j) + 1.6]); walls(F, a, b, 0, H, hs, BRICKS); for (const h of hs) pane(F, h, [.35], true); }
    { const hs = [], m = k + 2, W = 2 * hw / m; for (let j = 0; j < n; j++) for (let i = 0; i < m; i++) if (j || i !== (m - 1) / 2) { const x = (i - (m - 1) / 2) * W; hs.push([x - .55, x + .55, lvl(j), lvl(j) + 1.6]); } walls(BK, -hw, hw, 0, H, hs, BRICKS); for (const h of hs) pane(BK, h, [.5], true); B(BK, -.62, .62, .05, 2.25, .04, FRAME); flat(K, BK, -.54, .54, .05, 2.17, lo ? .035 : .05, PLAIN, '#33413a'); }
    // concrete round the top, a flat roof behind it, and what stands on it
    { const o = .16, t = .42, y = H, z0 = -f, z1 = fe; K.box(0, y, z1 + o - t / 2, 2 * (hw + o), .2, t, PALE); K.box(0, y, z0 - o + t / 2, 2 * (hw + o), .2, t, PALE); for (const s of [-1, 1]) K.box(s * (hw + o - t / 2), y, (z0 + z1) / 2, t, .2, z1 - z0 + 2 * o - 2 * t, PALE); const e = hw - .1; K.quad([[-e, y + .04, z1 - .1], [e, y + .04, z1 - .1], [e, y + .04, z0 + .1], [-e, y + .04, z0 + .1]], PLAIN, '#6f6d69');
      K.box(-hw * .35, y, -1.6, 3, 2.1, 2.6, BRICKS); K.box(-hw * .35, y + 2.1, -1.6, 3.3, .16, 2.9, PALE); if (!lo) { const F = face(-hw * .35, -.3, 0, 1); bar(K, F, -.45, .45, .04 + y, y + 1.95, 0, .04, PLAIN, '#33413a'); K.box(hw * .45, y + .04, 1.2, 1.5, .8, 1.1, PLAIN, '#8f9698'); K.box(hw * .45, y + .84, 1.2, 1.2, .12, .8, PLAIN, '#6f7678'); for (const [a, b] of [[.62, -2.6], [.2, 2.9]]) { K.rod([hw * a, y, b], [hw * a, y + .8, b], .12, PLAIN, '#9aa0a2', 8); K.box(hw * a, y + .8, b, .4, .08, .4, PLAIN, '#7e8587'); }
        opt2(K, 0, () => { const x = -hw * .35 - 1.2; K.rod([x, y + 2.2, -2.4], [x, y + 5, -2.4], .035, PLAIN, '#7d8084', 5); for (const a of [3.9, 4.6]) K.box(x, y + a, -2.4, .9, .04, .04, PLAIN, '#7d8084'); }); } }
    if (!lo) { for (const s of [-1, 1]) { const x = s * (c + .12); K.rod([x, .1, fe + .07], [x, H - .1, fe + .07], .05, PLAIN, '#2b2523', 6); for (let y = 1; y < H; y += 2) if (Math.abs(y - yC) > .3) K.box(x, y, fe + .06, .16, .07, .14, PLAIN, '#2b2523'); } opt2(K, 1, () => { K.box(-c + .35, 4.3, f + .06, .3, .3, .12, PLAIN, '#1f5fb0'); }); }
    return K.build();
  };
  const STUCCO = 20, DRESS = 21, STRIPE = 22, PORT = 23, PANEL = 24, GRANITE = 25, LIME = 26, FROST = 27, BOARD = 28, MIRROR = 29, SIDE = 950; // SIDE: windows in the side walls, left off where another building stands against them
  const high = (lo, t, k, n) => {
    const K = new Kit(), W = highW(t, k), hw = W / 2, f = HIGH.d / 2, H = highH(t, n), FR = face(0, f, 0, 1), BK = face(0, -f, 0, -1, 3), U1 = HIGH.unit[t], units = t === 2 ? k : k / 2, uc = i => (i - (units - 1) / 2) * U1, dark = '#17181a'; ids = 0; let F = FR;
    const B = (a, b, y0, y1, o, kd, col, G = FR) => lo ? flat(K, G, a, b, y0, y1, Math.max(.012, o * .6), kd, col) : bar(K, G, a, b, y0, y1, 0, o, kd, col);
    const belt = (y0, y1, o, kd, back = .3) => K.box(0, y0, f + (o - back) / 2, 2 * (hw + Math.min(o, .02)), y1 - y0, o + back, kd); // a moulding right across; it stops at the ends, where the next building starts
    const arc = (r, ry, N, x, sp) => Array.from({ length: N + 1 }, (_, i) => { const a = PI * i / N; return [x + Math.cos(a) * r, sp + Math.sin(a) * ry]; });
    // glass with its bars: ay is the height of a rounded top above y1; v and h are where the bars go, as parts of the width and height
    const pane = ([a, b, y0, y1], { d = -.14, v = [], h = [], ay = 0, e = .055, kd = FRAME, col, sill, id = ++ids } = {}) => { const w = b - a, D = lo ? .02 : d, x = (a + b) / 2, code = id + w / 20, S = (p, q, r, s) => flat(K, FR, p, q, r, s, D + .02, kd, col); flat(K, FR, a, b, y0, y1, D, GLASS, 0, code, [[0, 0], [w, 0], [w, y1 - y0], [0, y1 - y0]]);
      if (ay) { const N = lo ? 4 : 8, P = arc(w / 2, ay, N, x, y1); for (let i = 0; i < N; i++) K.tri([FR(x, y1, D), FR(...P[i], D), FR(...P[i + 1], D)], GLASS, 0, [[w / 2, 1], [P[i][0] - a, 1 + P[i][1] - y1], [P[i + 1][0] - a, 1 + P[i + 1][1] - y1]], undefined, code); }
      if (lo && w < 1.6) { for (const m of h) S(a, b, y0 + (y1 - y0) * m - .04, y0 + (y1 - y0) * m + .04); return; } S(a, b, y0, y0 + e); S(a, a + e, y0 + e, y1); S(b - e, b, y0 + e, y1); if (!ay) S(a, b, y1 - e, y1); for (const m of v) S(a + w * m - .025, a + w * m + .025, y0, y1); for (const m of h) S(a, b, y0 + (y1 - y0) * m - .028, y0 + (y1 - y0) * m + .028); };
    const corners = (x, r, ry, sp, kd, d = 0, deep = .14, N = lo ? 4 : 8, col) => { const P = arc(r, ry, N, x, sp); for (let i = 0; i < N; i++) { const a = P[i], b = P[i + 1], c = [x + (i < N / 2 ? r : -r), sp + ry]; K.tri([FR(...a, d), FR(...c, d), FR(...b, d)], kd, col, [a, c, b]); if (!lo) K.quad([FR(...a, d - deep), FR(...a, d), FR(...b, d), FR(...b, d - deep)], kd, col, [[0, i * .2], [deep, i * .2], [deep, i * .2 + .2], [0, i * .2 + .2]]); } }; // the wall round a rounded top
    const ring = (x, r, ry, sp, th, o, kd, N = lo ? 4 : 10) => { const P = arc(r, ry, N, x, sp), Q = arc(r + th, ry + th, N, x, sp), z = lo ? .02 : o; for (let i = 0; i < N; i++) { K.quad([FR(...P[i], z), FR(...Q[i], z), FR(...Q[i + 1], z), FR(...P[i + 1], z)], kd, 0, [[0, i * .3], [th, i * .3], [th, i * .3 + .3], [0, i * .3 + .3]]); if (!lo) K.quad([FR(...Q[i], z), FR(...Q[i], 0), FR(...Q[i + 1], 0), FR(...Q[i + 1], z)], kd); } };
    const peak = (x, y, w, h, o, kd) => { const P = [[x - w, y], [x + w, y], [x, y + h]]; K.tri(P.map(p => FR(...p, o * .5)), kd, 0, P); if (lo) return; for (const s of [-1, 1]) { const q = s > 0 ? [[x + w + .08, y], [x + w + .08, y + .1], [x, y + h + .12], [x, y + h]] : [[x - w - .08, y + .1], [x - w - .08, y], [x, y + h], [x, y + h + .12]]; K.quad(q.map(p => FR(...p, o)), kd, 0, q); const u = s > 0 ? [q[1], q[2]] : [q[3], q[0]]; K.quad([FR(...u[0], o), FR(...(s > 0 ? q[1] : q[3]), 0), FR(...u[1], 0), FR(...u[1], o)], kd); } };
    // a shopfront: goods in the windows, a door set back, and a panel below the glass
    const shop = (i, top, col, { rise = .5, arch = 0, z = -.22, panel = col } = {}) => { const o = HIGH.open[t] / 2, c = uc(i), D = lo ? .015 : z, s = [0, 1, -1][(i + k) % 3], dw = .62, dx = s * (o - dw - .12) + c, R = (a, b, y0, y1, e, cc = col) => lo ? flat(K, FR, a, b, y0, y1, D + e * .3, PLAIN, cc) : bar(K, FR, a, b, y0, y1, D - .02, D + e, PLAIN, cc), runs = s ? [s > 0 ? [c - o, dx - dw] : [dx + dw, c + o]] : [[c - o, c - dw], [c + dw, c + o]];
      for (const [j, [a, b]] of runs.entries()) { const w = b - a, m = w > 3 ? 3 : 2, id = 801 + i * 2 + j; flat(K, FR, a, b, 0, rise, D + .01, PLAIN, panel); flat(K, FR, a, b, rise, top, D, GLASS, 0, id + w / 20, [[0, 0], [w, 0], [w, top - rise], [0, top - rise]]); R(a, b, rise - .06, rise + .04, .09); R(a, b, top - .08, top, .06); for (let q = 0; q <= m; q++) { const x = a + w * q / m; R(Math.max(a, x - .045), Math.min(b, x + .045), rise, top, .05); }
        if (arch) for (let q = 0; q < m; q++) corners(a + w * (q + .5) / m, w / m / 2 - .04, arch, top - arch - .06, PLAIN, D + .025, 0, lo ? 4 : 8, col); else if (!lo) R(a, b, top - .62, top - .56, .04); }
      if (s) R(s > 0 ? dx + dw : c - o, s > 0 ? c + o : dx - dw, 0, top, .05);
      const E = lo ? D : D - .55; if (!lo) { for (const q of [-1, 1]) { const G = face(dx + q * dw, f + D, -q, 0), [a, b] = q < 0 ? [0, .55] : [-.55, 0]; flat(K, G, a, b, 0, top, 0, PLAIN, col); } K.quad([FR(dx - dw, top - .02, E), FR(dx + dw, top - .02, E), FR(dx + dw, top - .02, D), FR(dx - dw, top - .02, D)].reverse(), PLAIN, '#d8d2c4'); K.quad([FR(dx - dw, .02, D + .2), FR(dx + dw, .02, D + .2), FR(dx + dw, .02, E), FR(dx - dw, .02, E)], SLAB, 0, [[0, 0], [1.2, 0], [1.2, .8], [0, .8]]); }
      flat(K, FR, dx - dw, dx + dw, 0, top, E, PLAIN, col); flat(K, FR, dx - dw + .1, dx + dw - .1, .32, 2.12, E + .02, GLASS, 0, 841 + i + 1.04 / 20, [[0, 0], [1.04, 0], [1.04, 1.8], [0, 1.8]]); flat(K, FR, dx - dw + .1, dx + dw - .1, 2.24, top - .1, E + .02, GLASS, 0, 851 + i + 1.04 / 20, [[0, 0], [1.04, 0], [1.04, .8], [0, .8]]); if (!lo) bar(K, FR, dx + .34, dx + .38, .95, 1.35, E + .02, E + .08, PLAIN, '#c9ccce'); };
    // sides and back: plain, with windows on a side that nothing stands against
    const rest = (kd, ys, wh, rowsH = H) => { for (const s of [-1, 1]) { const G = face(s * hw, 0, s, 0, 5); flat(K, G, -f, f, 0, rowsH, 0, kd); const at0 = K.k.length; for (const y of ys) for (const z of [-5.6, -2.8, 0, 2.8, 5.6]) { flat(K, G, z - .6, z + .6, y - .06, y + wh + .06, .02, FRAME); flat(K, G, z - .52, z + .52, y, y + wh, .035, GLASS, 0, 0, [[0, 0], [1.04, 0], [1.04, wh], [0, wh]]); if (!lo) { flat(K, G, z - .52, z + .52, y + wh * .5 - .03, y + wh * .5 + .03, .045, FRAME); bar(K, G, z - .7, z + .7, y - .16, y - .06, 0, .1, DRESS); } } const m = HIGH.sign[t][0] - HIGH.sign[t][1] / 2 - .1, wd = 2.5, c1 = ['#d9dbda', '#1f1a17', '#2c211b', '#81868a', '#3a3e41', '#3c444d', '#2b2f30'][t], at1 = K.k.length; for (const q of [f - 2.4, f - 5.4]) { const z = -s * q; flat(K, G, z - 1.36, z + 1.36, .1, m + .1, .02, PLAIN, c1); flat(K, G, z - 1.25, z + 1.25, .55, m, .035, GLASS, 0, 0, [[0, 0], [wd, 0], [wd, m - .55], [0, m - .55]]); for (const v of lo ? [] : [-.42, .42]) flat(K, G, z + v - .035, z + v + .035, .55, m, .05, PLAIN, c1); if (!lo) bar(K, G, z - 1.4, z + 1.4, .45, .55, 0, .09, PLAIN, c1); } // a shop window round the corner
      for (let i = at0 + 1; i < K.k.length; i += 2) K.k[i] = SIDE + (i > at1 ? 2 : 0) + (s > 0 ? 1 : 0); }
      flat(K, BK, -hw, hw, 0, rowsH, 0, BRICKS); const m = Math.round(W / 3.4); for (const y of ys) for (let i = 0; i < m; i++) { const x = (i - (m - 1) / 2) * W / m; if (!lo) flat(K, BK, x - .58, x + .58, y - .06, y + wh * .9 + .06, .02, FRAME); flat(K, BK, x - .5, x + .5, y, y + wh * .9, .035, GLASS, 0, ++ids + .05, [[0, 0], [1, 0], [1, wh], [0, wh]]); } if (!lo) for (let i = 0; i < units; i++) flat(K, BK, uc(i) - .5, uc(i) + .5, .05, 2.2, .03, PLAIN, '#3b4640'); };
    const deck = (y, z1 = f - .3, col = '#73716c', a = -hw + .02, x = hw - .02) => { K.quad([[a, y, z1], [x, y, z1], [x, y, -f], [a, y, -f]], PLAIN, col); };
    const plant = (y, x, z) => { K.box(x, y, z, 3.2, 1.9, 2.6, PANEL); K.box(-x * .8, y, z - 1.6, 1.8, 1.1, 1.4, PLAIN, '#8f9698'); if (!lo) { K.box(x, y + 1.9, z, 3.4, .12, 2.8, PLAIN, '#6f7274'); for (const a of [-.3, .25]) K.rod([hw * a, y, -f + 1.6], [hw * a, y + 1, -f + 1.6], .13, PLAIN, '#9aa0a2', 6); } };
    const stackAt = (y, top, zs) => { for (const [s, z] of zs) { const x = s * (hw - .5); K.box(x, y, z, .9, top - y, 2.4, BRICKS); K.box(x, top, z, 1.0, .14, 2.55, DRESS); for (let i = 0; i < 5; i++) { const q = z + (i - 2) * .44; K.rod([x, top + .14, q], [x, top + .72, q], .12, PLAIN, i % 3 ? '#b8683f' : '#cdb07c', lo ? 3 : 7); } } };
    const slates = (y0, y1, z0, z1, kd = BRICKS) => { const l = Math.hypot(y1 - y0, z0 - z1); K.quad([[-hw, y0, z0], [hw, y0, z0], [hw, y1, z1], [-hw, y1, z1]], ROOF, 0, [[-hw, 0], [hw, 0], [hw, l], [-hw, l]]); for (const s of [-1, 1]) { const q = [[s * hw, y0, z0], [s * hw, y0, -f], [s * hw, y1, -f], [s * hw, y1, z1]]; K.quad(s > 0 ? q : q.reverse(), kd, 0, (s > 0 ? q : q).map(p => [p[2], p[1]])); } K.quad([[hw, y0, -f], [-hw, y0, -f], [-hw, y1, -f], [hw, y1, -f]], BRICKS, 0, [[0, 0], [W, 0], [W, y1 - y0], [0, y1 - y0]]); deck(y1, z1, '#5d6064'); }; // a steep front slope to a flat top
    const solidWall = (y0, y1, holes, kd) => lo ? flat(K, FR, -hw, hw, y0, y1, 0, kd) : wall(K, FR, -hw, hw, y0, y1, holes, kd, .14);
    const ground = (top, y1, kd, wide = HIGH.open[t]) => { const hs = Array.from({ length: units }, (_, i) => [uc(i) - wide / 2, uc(i) + wide / 2, 0, top, .24]); solidWall(0, y1, hs, kd); };

    if (t === 0) { // the 1960s slab
      ground(3.42, 4.62, GRANITE); for (let i = 0; i < units; i++) { shop(i, 3.4, '#d9dbda', { panel: '#1b1d20' }); B(uc(i) - 2.9, uc(i) + 2.9, 3.42, 3.5, .5, PLAIN, '#e4e5e2'); }
      const hs = []; for (let i = 0; i < k * 2; i++) { const x = (i - k + .5) * 1.6; hs.push([x - .68, x + .68, 4.8, 5.85]); } solidWall(4.62, 6.2, hs, GRANITE); for (const h of hs) pane(h, { col: dark, kd: PLAIN }); belt(6.14, 6.3, .16, PANEL);
      const up = []; for (let j = 0; j < n; j++) for (let i = 0; i < k * 2; i++) { const x = (i - k + .5) * 1.6; up.push([x - .6 + (i % 2 ? -.06 : .06), x + .6 + (i % 2 ? -.06 : .06), 7.28 + 3.1 * j, 8.72 + 3.1 * j]); } solidWall(6.2, H, up, PANEL); for (const h of up) pane(h, { d: -.1, e: .06 });
      if (!lo) { for (let i = 0; i <= k; i++) { const x = (i - k / 2) * 3.2; flat(K, FR, x - .025, x + .025, 6.3, H, .008, PLAIN, '#7d7e7b'); } for (let j = 0; j < n; j++) for (const y of [6.98 + 3.1 * j, 8.95 + 3.1 * j]) flat(K, FR, -hw, hw, y - .018, y + .018, .01, PLAIN, '#8b8c88'); } for (const s of [-1, 1]) B(s > 0 ? hw - .5 : -hw, s > 0 ? hw : -hw + .5, 6.3, H, .12, DRESS); belt(H - .3, H + .12, .14, DRESS);
      rest(PANEL, Array.from({ length: n }, (_, j) => 7.28 + 3.1 * j), 1.45); deck(H + .02, f - .2);
      { const a0 = -hw + .5, a1 = hw - 3.4, z = f - 1.1, y1 = H + 3.0, G = face(0, z, 0, 1), m = Math.round((a1 - a0) / 1.6); for (const [y, h, kd] of [[H + .05, .95, GLASS], [H + 1.0, .6, PANEL], [H + 1.6, 1.3, GLASS]]) for (let i = 0; i < (kd === GLASS ? m : 1); i++) { const q = kd === GLASS ? (a1 - a0) / m : a1 - a0, a = a0 + i * q; flat(K, G, a, a + q, y, y + h, 0, kd, 0, kd === GLASS ? ++ids + q / 20 : 0, [[0, 0], [q, 0], [q, h], [0, h]]); if (kd === GLASS && !lo) bar(K, G, a - .03, a + .03, y, y + h, 0, .06, FRAME); } K.box((a0 + a1) / 2, H, (z - .02 - f + 2) / 2, a1 - a0 - .04, 2.98, z - .02 + f - 2, PANEL); K.box((a0 + a1) / 2, y1, (z + 1.1 - f + 1.6) / 2, a1 - a0 + .5, .26, z + 1.1 + f - 1.6, PLAIN, '#3b332c'); deck(y1 + .275, z + 1.0, '#6b6863', a0 - .15, a1 + .15); // a glazed top floor under a wide flat roof, and a taller end
        const x = hw - 1.75; K.box(x, H, f - 3.1, 3.3, 3.5, 5.6, PANEL); K.box(x, H + 3.5, f - 3.1, 3.4, .18, 5.7, DRESS); const G2 = face(x, f - .3, 0, 1); for (const y of [H + .7, H + 2.1]) for (const q of [-.95, 0, .95]) { flat(K, G2, q - .42, q + .42, y, y + .95, .015, GLASS, 0, ++ids + .042, [[0, 0], [.84, 0], [.84, .95], [0, .95]]); } if (!lo) for (let i = 0; i < 3; i++) K.rod([x - 1 + i, H + 3.6, f - 4], [x - 1 + i, H + 5.2 + i * .4, f - 4], .03, PLAIN, '#7d8084', 4); } }

    if (t === 1) { // cream stucco
      ground(3.3, 4.45, STUCCO); for (let i = 0; i < units; i++) shop(i, 3.28, ['#1f1a17', '#23302a', '#2a2023'][i % 3], { arch: .5, panel: '#1a1613' }); for (let i = 0; i <= units; i++) { const x = (i - units / 2) * U1; B(Math.max(-hw, x - .4), Math.min(hw, x + .4), 0, 3.2, .07, STUCCO); if (!lo) { B(Math.max(-hw, x - .45), Math.min(hw, x + .45), 0, .3, .11, STUCCO); B(Math.max(-hw, x - .45), Math.min(hw, x + .45), 3.12, 3.28, .12, STUCCO); } } belt(4.18, 4.32, .16, STUCCO); belt(4.32, 4.48, .28, STUCCO);
      let y = 4.45; const hs = [], ys = [], X = i => (i - (k - 1) / 2) * 3.2, tall = [2.5, 2.0, 1.55, 1.45], up = [.42, .62, .62, .6]; for (let j = 0; j < n; j++) { ys.push(y); for (let i = 0; i < k; i++) hs.push([X(i) - .52, X(i) + .52, y + up[j], y + up[j] + tall[j]]); y += HIGHB[j]; } solidWall(4.45, H, hs, STUCCO);
      hs.forEach((h, q) => { const j = Math.floor(q / k), i = q % k, x = X(i), y1 = h[3]; pane(h, { v: [.5], h: j < 2 ? [.25, .5, .75] : [.5] }); if (lo && j > 1) return; for (const s of [-1, 1]) B(x + (s > 0 ? .52 : -.7), x + (s > 0 ? .7 : -.52), h[2] - .05, y1 + .16, .06, STUCCO); if (!lo) B(x - .74, x + .74, h[2] - .16, h[2], .13, STUCCO); if (j > 1) { B(x - .52, x + .52, y1, y1 + .16, .06, STUCCO); return; } B(x - .72, x + .72, y1, y1 + .22, .08, STUCCO); if (!lo) for (const s of [-1, 1]) K.box(x + s * .66, y1 + .02, f + .1, .13, .24, .2, STUCCO); B(x - .86, x + .86, y1 + .26, y1 + .36, .27, DRESS); if (!lo || j === 0) { const fancy = i % 2 === Math.floor(k / 2) % 2; if (j === 0 && fancy) peak(x, y1 + .36, .84, .36, .24, DRESS); else if (j === 1 && fancy) { const P = arc(.84, .26, lo ? 4 : 8, x, y1 + .36); for (let a = 0; a < P.length - 1; a++) { K.tri([FR(x, y1 + .36, .12), FR(...P[a], .12), FR(...P[a + 1], .12)], DRESS); if (!lo) K.quad([FR(...P[a], .24), FR(...P[a], 0), FR(...P[a + 1], 0), FR(...P[a + 1], .24)], DRESS); } if (!lo) ring(x, .74, .18, y1 + .36, .1, .24, DRESS, 8); } } });
      for (let j = 1; j < n; j++) { belt(ys[j] - .1, ys[j] + .06, .1, DRESS); if (!lo) belt(ys[j] + .06, ys[j] + .14, .17, DRESS); }
      const quoin = (a, b) => { for (let q = 4.55, i = 0; q < H - 1; q += .36, i++) { const s = i % 2 ? .16 : 0; B(a > 0 ? a + s : a, a > 0 ? b : b - s, q, q + .31, .07, DRESS); } }; if (lo) for (const s of [-1, 1]) flat(K, FR, s > 0 ? hw - .72 : -hw, s > 0 ? hw : -hw + .72, 4.5, H - .8, .014, DRESS); else { quoin(hw - .72, hw); quoin(-hw, -hw + .72); }
      belt(H - .85, H - .7, .14, STUCCO); belt(H - .7, H - .5, .3, STUCCO); belt(H - .5, H - .38, .5, STUCCO); if (!lo) for (let q = -hw + .2; q < hw - .1; q += .42) K.box(q, H - .72, f + .2, .16, .16, .3, STUCCO);
      rest(STUCCO, ys.map((a, j) => a + up[j]), 1.7); slates(H - .1, H + 1.4, f - .45, f - 1.9, STUCCO); for (let i = 0; i < k / 2; i++) { const x = (i - (k / 2 - 1) / 2) * 6.4, z = f - .75, G = face(x, z, 0, 1), P = Array.from({ length: (lo ? 4 : 10) + 1 }, (_, i) => { const a = PI * i / (lo ? 4 : 10); return [Math.cos(a), Math.sin(a)]; }); // little round-headed windows in the roof
        K.box(x, H - .1, z - .75, 1.3, .75, 1.5, STUCCO); for (let a = 0; a < P.length - 1; a++) { const p = P[a], q = P[a + 1], A = (v, r, d) => G(v[0] * r, H + .65 + v[1] * r, d); K.tri([G(0, H + .65, 0), A(p, .65, 0), A(q, .65, 0)], STUCCO, 0, [[0, H], [p[0], H + p[1]], [q[0], H + q[1]]]); K.quad([A(p, .65, .06), A(p, .65, -1.5), A(q, .65, -1.5), A(q, .65, .06)], PLAIN, '#8b8f92'); K.tri([G(0, H + .65, .02), A(p, .42, .02), A(q, .42, .02)], GLASS, 0, [[.4, .4], [.4 + p[0] * .4, .4 + p[1] * .4], [.4 + q[0] * .4, .4 + q[1] * .4]], undefined, 700 + i + .04); } flat(K, G, -.42, .42, H + .22, H + .65, .02, GLASS, 0, 700 + i + .04, [[0, 0], [.84, 0], [.84, .4], [0, .4]]); }
      stackAt(H - .2, H + 2.9, [[1, -1.5], [-1, -3.5]]); }

    if (t === 2) { // white stone and giant arches
      const r = 2.25, y0 = 5.0, sp = y0 + 3.35 * n + .2, D = lo ? .02 : -.34, top = sp + r; ground(3.62 + .95, 5.0, PORT); for (let i = 0; i < units; i++) { shop(i, 3.6, '#2c211b', { z: -.2 }); flat(K, FR, uc(i) - 2.25, uc(i) + 2.25, 3.6, 4.57, lo ? .012 : -.05, PLAIN, '#2c211b'); if (!lo) K.quad([FR(uc(i) - 2.25, 3.6, -.22), FR(uc(i) + 2.25, 3.6, -.22), FR(uc(i) + 2.25, 3.6, -.05), FR(uc(i) - 2.25, 3.6, -.05)], PLAIN, '#2c211b'); }
      if (!lo) for (let i = 0; i <= units; i++) { const x = (i - units / 2) * 5.6, a = Math.max(-hw, x - .4), b = Math.min(hw, x + .4); B(a, b, .55, 3.3, .05, PORT); B(a, b, 3.7, 4.4, .05, PORT); B(a - .05 > -hw ? a - .05 : a, b + .05 < hw ? b + .05 : b, 0, .4, .09, PORT); } belt(4.68, 4.82, .2, PORT); belt(4.82, 5.02, .42, PORT);
      const hs = Array.from({ length: k }, (_, i) => [uc(i) - r, uc(i) + r, y0 + .02, top, .34]); solidWall(5.0, H, hs, PORT);
      for (let i = 0; i < k; i++) { const x = uc(i), cols = [[-r, -1.12], [-.92, .92], [1.12, r]]; if (!lo) corners(x, r, r, sp, PORT, 0, .34, 12); ring(x, r, r, sp, .34, .1, PORT, lo ? 6 : 14); if (!lo) ring(x, r + .34, r + .34, sp, .1, .16, PORT, 14);
        for (let j = 0; j < n; j++) { const y = y0 + 3.35 * j; cols.forEach(([a, b], c) => pane([x + a, x + b, y + .1, y + 2.62], { d: D, h: [.72], v: c === 1 ? [.33, .67] : [.5], e: .06 })); const M = (a, b, c, d, o) => lo ? flat(K, FR, x + a, x + b, c, d, D + .03, PORT) : bar(K, FR, x + a, x + b, c, d, D, D + o, PORT); M(-r, r, y + 2.62, y + 3.45, .1); if (!lo) { M(-r, r, y + 2.62, y + 2.76, .18); M(-r, r, y + 3.3, y + 3.45, .2); M(-.8, .8, y + 2.88, y + 3.18, .14); } for (const s of [-1.02, 1.02]) M(s - .1, s + .1, y, y + 2.62, .16); if (!lo) M(-r, r, y, y + .1, .16); }
        const N = lo ? 6 : 14, P = arc(r, r, N, x, sp), id = ++ids; for (let a = 0; a < N; a++) K.tri([FR(x, sp, D), FR(...P[a], D), FR(...P[a + 1], D)], GLASS, 0, [[r, 0], [P[a][0] - x + r, P[a][1] - sp], [P[a + 1][0] - x + r, P[a + 1][1] - sp]], undefined, id + 2 * r / 20); for (const s of [-1.02, 1.02]) { const q = Math.sqrt(r * r - 1.02 * 1.02) + .02; lo ? flat(K, FR, x + s - .1, x + s + .1, sp, sp + q, D + .03, PORT) : bar(K, FR, x + s - .1, x + s + .1, sp, sp + q, D, D + .16, PORT); } if (!lo) { for (const h of [.75, 1.5]) flat(K, FR, x - .92, x + .92, sp + h - .03, sp + h + .03, D + .02, FRAME); for (const v of [-.31, .31]) flat(K, FR, x + v - .025, x + v + .025, sp, sp + 2.18, D + .02, FRAME); const y = sp + .02, q = [[x - 1.15, y], [x + 1.15, y], [x, y + .36]]; K.tri(q.map(p => FR(...p, D + .2)), PORT, 0, q); }
        if (!lo) { const g = '#17181b', z = .3, a = x - r + .02, b = x + r - .02, y = 5.06, R = (p, q) => K.rod(FR(...p), FR(...q), .014, PLAIN, g, 3); K.box(x, 4.98, f + .16, 2 * r, .07, .36, PORT); for (const h of [.08, .72, .84]) K.box(x, y + h, f + z, 2 * r, .03, .03, PLAIN, g); for (let q = 0; q <= 26; q++) R([a + (b - a) * q / 26, y, z], [a + (b - a) * q / 26, y + .84, z]); for (const s of [a, b]) K.box(s, y + .8, f + z / 2, .03, .03, z, PLAIN, g); } } // an iron balcony along the first floor
      for (let i = 0; i <= k; i++) { const x = (i - k / 2) * 5.6, a = Math.max(-hw, x - .5), b = Math.min(hw, x + .5); B(a, b, 5.05, sp - .3, .1, PORT); B(a, b, sp - .3, sp, .2, PORT); if (!lo && i && i < k) { const P = arc(.3, .3, 6, x, top - .35), Q = arc(.3, -.3, 6, x, top - .35).reverse(); for (const L of [P, Q]) for (let q = 0; q < 6; q++) K.tri([FR(x, top - .35, .1), FR(...L[q], .06), FR(...L[q + 1], .06)], PORT, 0, [[x, 0], L[q], L[q + 1]]); } }
      belt(H - .62, H - .48, .14, PORT); belt(H - .48, H - .26, .38, PORT); belt(H - .26, H, .62, PORT); if (!lo) for (let q = -hw + .25; q < hw - .1; q += .5) K.box(q, H - .5, f + .26, .2, .22, .36, PORT);
      { const z = f - .7, G = face(0, z, 0, 1), y1 = H + 2.4; K.box(0, H - .1, (z - f) / 2, W, 2.5, z + f, PORT); for (let i = 0; i < k; i++) for (const [a, w] of [[-1.75, .55], [0, .8], [1.75, .55]]) { const x = uc(i) + a; if (!lo) flat(K, G, x - w - .07, x + w + .07, H + .45, H + 1.92, .015, FRAME); flat(K, G, x - w, x + w, H + .52, H + 1.85, .03, GLASS, 0, ++ids + w / 10, [[0, 0], [2 * w, 0], [2 * w, 1.33], [0, 1.33]]); if (!lo) flat(K, G, x - .03, x + .03, H + .52, H + 1.85, .04, FRAME); } K.box(0, y1 - .18, z - .1, W, .24, .7, PORT); deck(y1 + .02, z - .3); plant(y1, hw * .4, -2); }
      rest(PORT, Array.from({ length: n + 1 }, (_, j) => y0 + .8 + 3.35 * j), 1.8); }

    if (t === 3) { // striped brick and stone
      ground(3.4, 4.5, PLAIN); flat(K, FR, -hw, hw, 0, 4.5, .008, PLAIN, '#71767b') ; if (!lo) { K.p.length -= 18; K.n.length -= 18; K.c.length -= 18; K.u.length -= 12; K.k.length -= 12; } for (let i = 0; i < units; i++) shop(i, 3.38, '#81868a', { panel: '#5d6266', z: -.2 }); for (let i = 0; i <= units; i++) { const x = (i - units / 2) * 6.4; B(Math.max(-hw, x - .4), Math.min(hw, x + .4), 0, 3.4, .06, PLAIN, '#6b7075'); } belt(4.4, 4.56, .36, PLAIN); // grey piers; the ledge over the sign
      const hs = [], win3 = i => i % 2 ? [-1.02, 1.02] : [-1.75, 0, 1.75], w = .5, base = j => 4.5 + 3.55 * j, all = []; for (let j = 0; j < n; j++) for (let i = 0; i < units; i++) for (const a of win3(i)) { const y = base(j), arch = j === 1 ? w : j === 0 ? .26 : 0, h = [uc(i) + a - w, uc(i) + a + w, y + .72, y + (j === 1 ? 2.3 : j === 0 ? 2.45 : 2.5)]; hs.push([h[0], h[1], h[2], h[3] + arch]); all.push([h, arch, j]); } solidWall(4.5, H, hs, STRIPE);
      for (const [h, arch, j] of all) { const x = (h[0] + h[1]) / 2; pane(h, { ay: arch, h: [.52] }); if (arch) { if (!lo) corners(x, w, arch, h[3], DRESS, 0, .14); ring(x, w, arch, h[3], .2, .07, DRESS, lo ? 4 : 8); if (!lo) { bar(K, FR, x - .09, x + .09, h[3] + arch - .02, h[3] + arch + .28, 0, .13, DRESS); if (j === 1) ring(x, w + .2, w + .2, h[3], .08, .13, DRESS, 8); } } else B(x - w - .16, x + w + .16, h[3], h[3] + .28, .08, DRESS);
        for (const s of [-1, 1]) { const a = x + s * (w + .1); if (lo) flat(K, FR, a - .1, a + .1, h[2], h[3], .014, DRESS); else { bar(K, FR, a - .1, a + .1, h[2], h[3], 0, .06, DRESS); K.rod(FR(a, h[2] + .15, .08), FR(a, h[3] - .16, .08), .065, DRESS, 0, 6); K.box(a, h[3] - .16, f + .07, .24, .16, .18, DRESS); K.box(a, h[2], f + .07, .22, .15, .17, DRESS); } } if (!lo) for (const q of [-.3, 0, .3]) { bar(K, FR, x + q - .13, x + q + .13, h[2] - .5, h[2] - .22, 0, .03, DRESS); flat(K, FR, x + q - .08, x + q + .08, h[2] - .45, h[2] - .27, .036, PLAIN, '#7a3322'); } }
      for (let j = 0; j < n; j++) { const y = base(j); belt(y + .56, y + .72, .13, DRESS); if (!lo) belt(y + .12, y + .2, .09, DRESS); if (j) belt(y - .06, y + .12, .2, DRESS); } for (let i = 0; i <= units; i++) { const x = (i - units / 2) * 6.4, a = Math.max(-hw, x - .42), b = Math.min(hw, x + .42); B(a, b, 4.56, H - .7, .17, STRIPE); if (!lo) for (let j = 0; j < n; j++) for (const q of [.5, 2.35]) bar(K, FR, a, b, base(j) + q, base(j) + q + .2, .17, .24, DRESS); }
      belt(H - .7, H - .52, .16, DRESS); belt(H - .3, H - .14, .42, DRESS); belt(H - .14, H, .55, DRESS); if (!lo) for (let q = -hw + .15; q < hw - .05; q += .36) K.box(q, H - .56, f + .16, .17, .28, .32, DRESS);
      rest(BRICKS, Array.from({ length: n }, (_, j) => base(j) + .8), 1.75); slates(H - .05, H + 2.35, f - .1, f - 1.5); for (let i = 0; i < k; i++) { const x = (i - (k - 1) / 2) * 3.2, z = f - .5, G = face(x, z, 0, 1); K.box(x, H + .5, z - .7, 1.5, 1.35, 1.4, PLAIN, '#565b60'); K.box(x, H + 1.85, z - .6, 1.7, .1, 1.7, PLAIN, '#7b8084'); flat(K, G, -.68, .68, H + .55, H + 1.8, .012, FRAME); for (const s of [-.32, .32]) flat(K, G, s - .27, s + .27, H + .64, H + 1.71, .025, GLASS, 0, 720 + i * 2 + (s > 0 ? 1 : 0) + .027, [[0, 0], [.54, 0], [.54, 1.07], [0, 1.07]]); }
      stackAt(H, H + 4, [[1, -2], [-1, -4]]); }
    const over = (y0, y1, col, w = HIGH.open[t]) => { for (let i = 0; i < units; i++) { flat(K, FR, uc(i) - w / 2, uc(i) + w / 2, y0, y1, lo ? .012 : -.06, PLAIN, col); if (!lo) K.quad([FR(uc(i) - w / 2, y0, -.24), FR(uc(i) + w / 2, y0, -.24), FR(uc(i) + w / 2, y0, -.06), FR(uc(i) - w / 2, y0, -.06)], PLAIN, col); } }; // the board behind each sign
    if (t === 4) { // the pale stone grid
      ground(4.16, 4.9, LIME); for (let i = 0; i < units; i++) shop(i, 3.3, '#3a3e41', { rise: .3, panel: '#2c2d2e' }); over(3.3, 4.16, '#22262a'); if (!lo) { const c = uc(units >> 1); K.box(c, 3.2, f + .55, 4.6, .06, 1.1, PLAIN, '#a9bdb9'); for (const q of [-1.9, -.65, .65, 1.9]) K.rod([c + q, 3.3, f + 1.0], [c + q, 3.62, f + .02], .025, PLAIN, '#c4c8c9', 4); for (let i = 0; i <= units; i++) { const x = (i - units / 2) * U1; B(Math.max(-hw, x - .4), Math.min(hw, x + .4), 0, .28, .03, PLAIN, '#4a4a48'); } }
      const x0 = -hw + .8, x1 = x0 + 2.7, a0 = x1 + .3, a1 = hw - .85, m = k - 1, gp = (a1 - a0 - .85 - 2.1 * m) / m, hs = [], bays = []; for (let j = 0; j < n; j++) { const y = 4.9 + 3.4 * j; let a = a0; for (let i = 0; i <= m; i++) { const w = i === (j % 2 ? 0 : m) ? .85 : 2.1; hs.push([a, a + w, y + .65, y + 2.85, .34]); a += w + gp; } bays.push([x0, x1, y, y + 3.4]); }
      solidWall(4.9, H, [...hs, [x0, x1, 4.9, H, .5]], LIME); for (const h of hs) pane(h, { d: -.32, v: h[1] - h[0] > 1 ? [.5] : [], e: .05 }); for (const h of bays) pane(h, { d: -.48, v: [.33, .67], h: [.28], e: .04 }); // every other row starts with a half window, as in the photo
      const G = face(0, f - .5, 0, 1), q = 1.6, c = Math.round((W - 1.1) / q), pw = (W - 1.1) / c; for (let i = 0; i < c; i++) { const a = -hw + .55 + i * pw; flat(K, G, a, a + pw, H, H + 2.72, .02, GLASS, 0, ++ids + pw / 20, [[0, 0], [pw, 0], [pw, 2.7], [0, 2.7]]); if (!lo) bar(K, G, a - .03, a + .03, H, H + 2.72, .02, .08, FRAME); } if (!lo) bar(K, G, -hw + .5, hw - .5, H + .7, H + .76, .02, .07, FRAME);
      const l0 = lo ? -hw : x1; K.box((l0 + hw) / 2, H - .04, f - .25, hw - l0, .1, .5, LIME); for (const s of [-1, 1]) K.box(s * (hw - .27), H, f - .6, .54, 2.74, 1.2, LIME); K.box(0, H, -.28, W - .02, 2.72, 2 * f - .56, LIME); K.box(0, H + 2.72, .15, W, .43, 2 * f + .3, LIME); // a glass top floor inside a stone frame
      rest(LIME, Array.from({ length: n }, (_, j) => 5.75 + 3.4 * j), 1.9); deck(H + 3.17, f - .1); plant(H + 3.17, hw * .3, -2.5); }

    if (t === 5) { // strips of clear and pale green glass
      ground(4.0, 4.2, DRESS); for (let i = 0; i < units; i++) shop(i, 3.2, '#3c444d', { rise: .4, panel: '#1d1a2b' }); over(3.2, 4.0, '#6d757c'); for (let i = 0; i <= units; i++) { const x = (i - units / 2) * U1; B(Math.max(-hw, x - .44), Math.min(hw, x + .44), .12, 4.0, .05, BOARD); } belt(4.18, 4.7, .24, DRESS);
      const e = .34, m = 2 * k, pw = (W - 2 * e) / m, x0 = -hw + e, yT = 4.05 + 2.9 * n, rows = []; for (let j = 0, y = 4.7; j < n; j++) { const s = j ? 1.55 : .9; rows.push([y, y + s, 0], [y + s, y + s + 1.35, 1]); y += s + 1.35; }
      for (const [r, [y0, y1, clear]] of rows.entries()) { if (!clear) flat(K, FR, x0, -x0, y0, y1, .03, FROST, 0, 0, [[0, r], [m, r], [m, r + .99], [0, r + .99]]); else for (let i = 0; i < m; i++) { const a = x0 + i * pw; flat(K, FR, a, a + pw, y0, y1, .03, GLASS, 0, ++ids + pw / 20, [[0, 0], [pw, 0], [pw, 1.35], [0, 1.35]]); if (!lo && (i + (r >> 1)) % 3 === 1) for (const [p, q, u, v] of [[a + .04, a + pw - .04, y0 + .04, y0 + .12], [a + .04, a + pw - .04, y1 - .12, y1 - .04], [a + .04, a + .12, y0 + .1, y1 - .1], [a + pw - .12, a + pw - .04, y0 + .1, y1 - .1]]) flat(K, FR, p, q, u, v, .06, FRAME); } if (lo) flat(K, FR, x0, -x0, y0 - .04, y0 + .04, .05, FRAME); else bar(K, FR, x0, -x0, y0 - .035, y0 + .035, .03, .1, FRAME); }
      for (let i = 0; i <= m; i++) { const a = x0 + i * pw; lo ? flat(K, FR, a - .035, a + .035, 4.7, yT, .06, FRAME) : bar(K, FR, a - .03, a + .03, 4.7, yT, .03, .12, FRAME); } solidWall(4.2, H, [], DRESS); for (const s of [-1, 1]) K.box(s * (hw - e / 2), 4.7, f + .05, e, H - 4.7, .5, DRESS);
      belt(yT, yT + .56, .17, DRESS); K.box(0, yT + .56, f + .02, W + .03, H - yT - .56, .64, PLAIN, '#3c3e40'); deck(H - .06); for (const y of [.3, .6]) K.rod([-hw + .1, H + y, f - .1], [hw - .1, H + y, f - .1], .025, PLAIN, '#c9ccce', 4); for (let i = 0; i <= k; i++) K.rod([-hw + .1 + i * (W - .2) / k, H - .02, f - .1], [-hw + .1 + i * (W - .2) / k, H + .6, f - .1], .025, PLAIN, '#c9ccce', 4);
      K.box(-hw * .35, H - .02, -3, 2.6, 1.3, 2.2, PLAIN, '#8f9698'); rest(DRESS, Array.from({ length: n }, (_, j) => 5.65 + 2.9 * j), 1.25); }

    if (t === 6) { // a wall of mirror glass
      ground(4.55, 4.82, DRESS); for (let i = 0; i < units; i++) shop(i, 3.62, '#2b2f30', { rise: .22 }); over(3.62, 4.55, '#1d2324'); const o = .55, G = face(0, f + o, 0, 1), m = 2 * k, r = 2 * n, y0 = 5.6, pw = W / m, ph = (H - y0) / r;
      K.quad([[-hw, 4.8, f], [hw, 4.8, f], [hw, y0, f + o], [-hw, y0, f + o]], MIRROR, 0, [[0, -.99], [m, -.99], [m, -.01], [0, -.01]]); flat(K, G, -hw, hw, y0, H, 0, MIRROR, 0, 0, [[0, 0], [m, 0], [m, r], [0, r]]); // it hangs out over the shops, with a slope of glass underneath
      for (const s of [-1, 1]) { const q = [[s * hw, 4.8, f], [s * hw, y0, f + o], [s * hw, H, f + o], [s * hw, H, f]]; K.quad(s > 0 ? [q[3], q[2], q[1], q[0]] : q, PLAIN, '#33383a'); }
      for (let i = 0; i <= m; i++) { const a = clamp(-hw + i * pw, -hw + .03, hw - .03); lo ? flat(K, G, a - .035, a + .035, y0, H, .02, FRAME) : bar(K, G, a - .028, a + .028, y0, H, 0, .05, FRAME); if (!lo) K.rod([a, 4.8, f + .01], [a, y0, f + o + .01], .03, FRAME, 0, 4); } for (let j = 0; j <= r; j++) { const y = y0 + j * ph; lo ? flat(K, G, -hw, hw, y - .035, y + .035, .02, FRAME) : bar(K, G, -hw, hw, y - .028, y + .028, 0, .05, FRAME); }
      K.box(0, H - .02, f + o / 2 - .1, W, .16, o + .3, PLAIN, '#2e3234'); deck(H + .02); plant(H + .02, hw * .35, -2.5); rest(DRESS, Array.from({ length: n }, (_, j) => 6.5 + 3.1 * j), 1.45); }
    return K.build();
  };
  drawHighs = () => { for (let t = 0; t < HIGHK.length; t++) for (const k of HIGHK[t]) for (const n of HIGHN[t]) both(lo => high(lo, t, k, n), highs.filter(e => e.k === k && e.ob.high.style === t && e.ob.high.floors === n), 75, 9999, 90); };
  const SKIN = 30; // tower glass. Across: one pane each; up: two to a floor. Below nought: the louvred floor. From 100: above the roof. From 200: the lobby
  const tower = (lo, { w, d, floors: n, h: H, seed, open = [] }) => {
    const K = new Kit(), T1 = TOWER1, Y0 = T1.pod, f0 = d / 2, W2 = w / 2, hw = W2 - T1.back, f = f0 - T1.back, yR = H - T1.crown, dark = Math.round(n * .42), stone = '#dcd8cc', steel = '#8b979b', soot = '#33383b';
    // the outline, left to right as you look at each side: a slope, the flat middle, a slope, and a slice off the corner
    const q = T1.corner, c = T1.cut, m = T1.bend, P = [[-hw + q + c, f - q], [-m, f], [m, f], [hw - q - c, f - q], [hw - q, f - q - c], [hw, m], [hw, -m], [hw - q, -f + q + c], [hw - q - c, -f + q], [m, -f], [-m, -f], [-hw + q + c, -f + q], [-hw + q, -f + q + c], [-hw, -m], [-hw, m], [-hw + q, f - q - c]];
    const inner = e => P.map(([x, z]) => [x * (1 - e / hw), z * (1 - e / f)]), IN = inner(.4), ringUp = (A, B, ya, yb, col) => { for (let i = 0; i < 16; i++) { const j = (i + 1) % 16; K.quad([[A[i][0], ya, A[i][1]], [A[j][0], ya, A[j][1]], [B[j][0], yb, B[j][1]], [B[i][0], yb, B[i][1]]], PLAIN, col); } };
    let u0 = seed % 7 * 40; for (let i = 0; i < 16; i++) { const [a, b] = [P[i], P[(i + 1) % 16]], L = Math.hypot(b[0] - a[0], b[1] - a[1]), tx = (b[0] - a[0]) / L, tz = (b[1] - a[1]) / L, F = face(a[0], a[1], -tz, tx), kind = i % 4, bays = kind === 0 || kind === 2 ? Math.max(1, Math.round(L / 2.6)) : 1, N = kind === 3 ? 1 : kind === 1 ? 4 : bays * 3;
      const skin = (y0, y1, v0, v1) => flat(K, F, 0, L, y0, y1, 0, SKIN, 0, 0, [[u0, v0], [u0 + N, v0], [u0 + N, v1], [u0, v1]]), yd = Y0 + dark * T1.floor; skin(Y0, yd, 0, dark * 2); skin(yd, yd + T1.floor, -.999, -.001); skin(yd + T1.floor, yR, dark * 2 + 2, n * 2); skin(yR, H, 100, 101.4); u0 += N + 3;
      const fin = (x, wd, o) => { if (lo) flat(K, F, x - wd / 2, x + wd / 2, Y0, H + .3, o * .6, DRESS); else { bar(K, F, x - wd / 2, x + wd / 2, Y0, H + .3, 0, o, DRESS); bar(K, F, x - wd / 2 - .06, x + wd / 2 + .06, H - .02, H + .56, -.34, o + .07, PLAIN, '#ebe9e2'); } };
      if (kind === 1) for (const s of [.36, L - .36]) fin(s, .7, .2); else if (kind !== 3) for (let k = 0; k <= bays; k++) { if (k === (kind ? 0 : bays)) continue; fin(clamp(k * L / bays, .13, L - .13), .2, .24); }
      if (!lo) for (const y of [.18, .42]) K.rod([a[0], H + y, a[1]], [b[0], H + y, b[1]], .03, PLAIN, '#b9bfc0', 4); }
    // the top: a coping, the back of the glass, a walkway round the edge, and the plant in the middle
    ringUp(P, IN, H, H, steel); ringUp([...IN].map((p, i) => IN[(16 - i) % 16]), [...IN].map((p, i) => IN[(16 - i) % 16]), yR, H, soot); for (let i = 1; i < 15; i++) K.tri([P[0], P[i], P[i + 1]].map(p => [p[0], yR + .01, p[1]]), PLAIN, '#5f5e5a');
    { const A = inner(.5), B1 = inner(1.7); ringUp(A, B1, yR + 1.1, yR + 1.1, steel); if (!lo) { for (let i = 0; i < 16; i++) { const j = (i + 1) % 16; for (const y of [1.6, 2.1]) K.rod([B1[i][0], yR + y, B1[i][1]], [B1[j][0], yR + y, B1[j][1]], .025, PLAIN, '#c9cdce', 4); K.rod([B1[i][0], yR, B1[i][1]], [B1[i][0], yR + 2.1, B1[i][1]], .035, PLAIN, '#9aa2a5', 4); }
        for (const s of [-1, 1]) for (const t of [-1, 1]) K.rod([s * w * .2, yR + 1, t * d * .17], [s * (hw - 2.4), yR + 1, t * (f - 2.4)], .12, PLAIN, '#a59d8a', 4); } }
    const pw = w * .44, pd = d * .4, pz = -d * .05, py = yR + 2.9; K.box(0, yR, pz, pw, 2.9, pd, PLAIN, '#dfe1de'); K.box(0, py, pz, pw + .16, .12, pd + .16, PLAIN, '#6d675a');
    if (!lo) { for (const [F, L] of [[face(0, pz + pd / 2, 0, 1), pw], [face(0, pz - pd / 2, 0, -1), pw], [face(pw / 2, pz, 1, 0), pd], [face(-pw / 2, pz, -1, 0), pd]]) for (let a = -L / 2 + .2; a < L / 2 - .1; a += .4) flat(K, F, a, a + .07, yR, py, .012, PLAIN, '#b4b9b8'); // ribbed white cladding
      const R4 = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => [a * pw / 2, pz + b * pd / 2]); R4.forEach((a, i) => { const b = R4[(i + 1) % 4]; for (const y of [.6, 1.05]) K.rod([a[0], py + y, a[1]], [b[0], py + y, b[1]], .025, PLAIN, '#e3e5e2', 4); for (const t of [0, .33, .67]) K.rod([lerp(a[0], b[0], t), py, lerp(a[1], b[1], t)], [lerp(a[0], b[0], t), py + 1.05, lerp(a[1], b[1], t)], .03, PLAIN, '#e3e5e2', 4); });
      K.box(pw * .1, py + .55, pz, pw * .42, .08, pd * .5, PLAIN, '#3a3d3e'); for (const s of [-1, 1]) for (const t of [-1, 1]) K.box(pw * .1 + s * pw * .19, py + .1, pz + t * pd * .22, .09, .5, .09, PLAIN, '#3a3d3e');
      for (const [a, b, r, t] of [[-.02, .16, .42, .3], [.1, -.14, .36, 2.1], [.24, .12, .46, -.5], [.02, -.02, .3, 1.2]]) { const x = pw * a, z = pz + pd * b, y = py + 1.6; K.rod([x, py + .6, z], [x, y, z], .035, PLAIN, '#8d9294', 5); const nn = new V3(Math.sin(t) * .85, .5, Math.cos(t) * .85).normalize(), sd1 = new V3(nn.z, 0, -nn.x).normalize(), up1 = new V3().crossVectors(nn, sd1), at1 = (g, e, o) => [x + sd1.x * Math.cos(g) * e + up1.x * Math.sin(g) * e + nn.x * o, y + up1.y * Math.sin(g) * e + nn.y * o, z + sd1.z * Math.cos(g) * e + up1.z * Math.sin(g) * e + nn.z * o]; for (let i = 0; i < 12; i++) { const g = i / 12 * PI * 2, h = (i + 1) / 12 * PI * 2, T3 = [at1(0, 0, 0), at1(g, r, .13), at1(h, r, .13)]; K.tri(T3, PLAIN, '#eceeec'); K.tri([T3[0], T3[2], T3[1]], PLAIN, '#a9adad'); } } // satellite dishes
      for (const t of [-.26, .02]) { K.box(w * .325, yR + .3, d * t, w * .13, 1.5, d * .2, PLAIN, '#a9b0b2'); for (let i = 0; i < 4; i++) K.box(w * .325, yR + .5 + i * .3, d * t, w * .13 + .03, .05, d * .2 + .03, PLAIN, '#7e8689'); } for (let i = 0; i < 4; i++) { const z = -d * .24 + i * d * .13; K.box(-w * .32, yR + .3, z, w * .1, .7, d * .1, PLAIN, '#474c4e'); K.rod([-w * .32, yR + 1, z], [-w * .32, yR + 1.12, z], d * .038, PLAIN, '#7e8689', 10); K.disc(-w * .32, yR + 1.13, z, d * .034, PLAIN, '#17191a'); }
      const cx = w * .17, cz = f - 3.2; K.box(cx, yR + .05, cz, 1.5, 1.2, 1.2, PLAIN, '#e9e6da'); K.rod([cx, yR + 1, cz], [cx, yR + 3.2, cz], .16, PLAIN, '#e9e6da', 8); K.rod([cx, yR + 3.1, cz], [cx + 1.1, yR + 4.3, f - .9], .13, PLAIN, '#e9e6da', 6); K.rod([cx + .55, yR + 4.35, f - .8], [cx + 1.65, yR + 4.25, f - .8], .07, PLAIN, '#e9e6da', 5); } // the little crane that lowers the window cleaners
    // the lobby floor: stone at the sides and back, glass set back behind columns at the front
    const FR = face(0, f0, 0, 1), dp = T1.deep, g = f0 - dp, G = face(0, g, 0, 1), end = .7, ys = 4.62; for (const s of [-1, 1]) { const S = face(s * W2, 0, s, 0, 5); flat(K, S, -f0, f0, 0, Y0, 0, DRESS);
      if (open[s > 0 ? 1 : 0]) { const a0 = s > 0 ? -f0 + T1.deep + .5 : -f0 + 1, a1 = a0 + d - T1.deep - 1.5, nn = Math.max(2, Math.round((a1 - a0) / 4.4)), p = (a1 - a0 + .6) / nn; for (let i = 0; i < nn; i++) { const a = a0 + i * p, b = a + p - .6; flat(K, S, a, b, .45, ys, .03, SKIN, 0, 0, [[500 + i * 12, 200], [503 + i * 12, 200], [503 + i * 12, 201.99], [500 + i * 12, 201.99]]); if (!lo) { bar(K, S, a - .1, b + .1, .33, .45, 0, .14, DRESS); for (const [e, g1, y0, y1] of [[a - .08, a, .45, ys + .08], [b, b + .08, .45, ys + .08], [a, b, ys, ys + .08]]) bar(K, S, e, g1, y0, y1, 0, .1, PLAIN, '#2b3133'); } } bar(K, S, -f0, f0, Y0 - .3, Y0, 0, .14, DRESS); } // windows round the side where nothing stands against it
      const E = face(s * (W2 - end), f0, -s, 0), [a, b] = s < 0 ? [0, dp] : [-dp, 0]; flat(K, E, a, b, 0, Y0, 0, DRESS); flat(K, FR, s < 0 ? -W2 : W2 - end, s < 0 ? -W2 + end : W2, 0, Y0, 0, DRESS); }
    { const B = face(0, -f0, 0, -1, 3); flat(K, B, -W2, W2, 0, Y0, 0, DRESS); for (const s of [-1, 1]) flat(K, B, s * w * .28 - 1.9, s * w * .28 + 1.9, 1.2, 4, .03, SKIN, 0, 0, [[300 + s * 9, 200], [304 + s * 9, 200], [304 + s * 9, 201.99], [300 + s * 9, 201.99]]); flat(K, B, -1.3, 1.3, .05, 2.7, .03, PLAIN, '#3c4346'); if (!lo) { bar(K, B, -.02, .02, .05, 2.7, .03, .05, PLAIN, '#1d2123'); K.box(0, 2.85, -f0 - .5, 3.2, .1, 1, PLAIN, soot); } }
    const NL = Math.round((w - 2 * end) / 1.5) | 1, lw = (w - 2 * end) / NL; flat(K, G, -W2 + end, W2 - end, 0, ys, 0, SKIN, 0, 0, [[350, 200], [350 + NL, 200], [350 + NL, 201.99], [350, 201.99]]); K.quad([[-W2 + end, .03, f0], [W2 - end, .03, f0], [W2 - end, .03, g], [-W2 + end, .03, g]], SLAB, 0, [[0, 0], [w, 0], [w, dp], [0, dp]]);
    K.quad([[-W2, ys, g], [W2, ys, g], [W2, ys, f0], [-W2, ys, f0]], PLAIN, '#cfccc2'); flat(K, FR, -W2, W2, ys, Y0, .004, PLAIN, '#22272a'); K.quad([[-W2, Y0, f0], [W2, Y0, f0], [W2, Y0, -f0], [-W2, Y0, -f0]], PLAIN, '#a7a294');
    const cols = Math.max(3, Math.round((w - 1.4) / 4.8) | 1); for (let i = 1; i < cols; i++) K.box(-W2 + end / 2 + i * (w - end) / cols, 0, f0 - .3, .56, ys + .02, .56, DRESS);
    // the canopy right along the front: pale panels underneath, and a rail along the top of it
    const cy = Y0 - .5, co = 1.05, cz = f0 + co / 2; K.box(0, cy, cz, w, .16, co, PLAIN, '#6f777a'); K.box(0, cy + .16, cz + .02, w, .2, co + .04, PLAIN, stone); if (!lo) { const N = Math.round(w / 1.5), a = w / N; for (let i = 0; i < N; i++) { const x = -W2 + (i + .5) * a; K.quad([[x - a / 2 + .05, cy - .012, f0 + .08], [x + a / 2 - .05, cy - .012, f0 + .08], [x + a / 2 - .05, cy - .012, f0 + co - .06], [x - a / 2 + .05, cy - .012, f0 + co - .06]], PLAIN, '#efede4'); K.rod([-W2 + .1 + i * (w - .2) / N, cy + .3, f0 + co - .12], [-W2 + .1 + i * (w - .2) / N, cy + 1.25, f0 + co - .12], .022, PLAIN, '#a9afb1', 4); } for (const y of [.62, .94, 1.25]) K.rod([-W2 + .1, cy + y, f0 + co - .12], [W2 - .1, cy + y, f0 + co - .12], .022, PLAIN, '#a9afb1', 4); }
    // the revolving door, with an ordinary glass door each side
    if (lo) flat(K, G, -1.2, 1.2, 2.5, 2.8, .03, PLAIN, '#1c2022'); else { const r = 1.15, zc = g + .1, S = 14, at1 = i => { const a = PI * i / S; return [-Math.cos(a) * r, zc + Math.sin(a) * r]; }; for (let i = 0; i < S; i++) { const [a, b] = [at1(i), at1(i + 1)]; if (i < 4 || i > 9) K.quad([[a[0], .05, a[1]], [b[0], .05, b[1]], [b[0], 2.45, b[1]], [a[0], 2.45, a[1]]], SKIN, 0, [[400 + i * .18 + .04, 200.1], [400 + i * .18 + .2, 200.1], [400 + i * .18 + .2, 201.1], [400 + i * .18 + .04, 201.1]]); K.quad([[a[0], 2.45, a[1]], [b[0], 2.45, b[1]], [b[0], 2.85, b[1]], [a[0], 2.85, a[1]]], PLAIN, '#23282a'); K.tri([[0, 2.85, zc], [a[0], 2.85, a[1]], [b[0], 2.85, b[1]]], PLAIN, '#3a4042'); if (i === 4 || i === 10) K.rod([a[0], 0, a[1]], [a[0], 2.5, a[1]], .045, PLAIN, '#c3c7c8', 6); }
      for (const a of [.5, 1.5, 2.6]) { const e = [Math.cos(a) * r * .9, zc + Math.sin(a) * r * .9]; K.rod([0, .06, zc], [e[0], .06, e[1]], .03, PLAIN, '#c3c7c8', 4); K.rod([0, 1.1, zc], [e[0], 1.1, e[1]], .025, PLAIN, '#c3c7c8', 4); K.rod([e[0], .05, e[1]], [e[0], 2.42, e[1]], .025, PLAIN, '#c3c7c8', 4); } K.rod([0, 0, zc], [0, 2.45, zc], .04, PLAIN, '#c3c7c8', 6);
      for (const s of [-1, 1]) { const x = s * 2.1; for (const [a, b, y0, y1] of [[x - .55, x - .49, 0, 2.4], [x + .49, x + .55, 0, 2.4], [x - .55, x + .55, 2.34, 2.44], [x - .55, x + .55, 0, .1]]) bar(K, G, a, b, y0, y1, 0, .06, PLAIN, '#b9bec0'); bar(K, G, x - s * .4 - .02, x - s * .4 + .02, .9, 1.5, .04, .11, PLAIN, '#e1e4e4'); } }
    return K.build();
  };
  drawTowers = () => { for (const e of towers) both(lo => tower(lo, e.ob.glass), [e], 110, 9999, 90); };
  const RENDER = 31, PAINTED = 32, SHUT = 33, SHEET = 34, INNER = 35, ENDS = 36, LIGHT = 37; // SHUT: a roller shutter, rolled up by a different amount on each; INNER: lit up inside; ENDS: side walls, some of them painted
  const workKit = lo => {
    const K = new Kit(); ids = 0;
    const B = (F, a, b, y0, y1, o, kd, col) => lo ? flat(K, F, a, b, y0, y1, Math.max(.014, o * .6), kd, col) : bar(K, F, a, b, y0, y1, 0, o, kd, col);
    const skin = (F, a0, a1, y0, y1, hs, kd) => { if (lo) return flat(K, F, a0, a1, y0, y1, 0, kd); hs = hs.filter(h => h[1] > a0 && h[0] < a1 && h[3] > y0 && h[2] < y1); // a wall with openings, which may run on into the wall above
      const cut = (l, p, q) => [...new Set([p, q, ...l.filter(v => v > p && v < q)])].sort((i, j) => i - j), xs = cut(hs.flatMap(h => [h[0], h[1]]), a0, a1), ys = cut(hs.flatMap(h => [h[2], h[3]]), y0, y1);
      for (let j = 0; j < ys.length - 1; j++) for (let i = 0; i < xs.length - 1; i++) { const x = (xs[i] + xs[i + 1]) / 2, y = (ys[j] + ys[j + 1]) / 2; if (!hs.some(h => x > h[0] && x < h[1] && y > h[2] && y < h[3])) flat(K, F, xs[i], xs[i + 1], ys[j], ys[j + 1], 0, kd); } };
    const cheeks = (F, [p, q, r, s], a, b, kd, col) => { const uv = [[0, r], [b - a, r], [b - a, s], [0, s]], u2 = [[p, 0], [p, b - a], [q, b - a], [q, 0]]; K.quad([F(p, r, -a), F(p, r, -b), F(p, s, -b), F(p, s, -a)], kd, col, uv); K.quad([F(q, r, -b), F(q, r, -a), F(q, s, -a), F(q, s, -b)], kd, col, uv); K.quad([F(p, s, -a), F(p, s, -b), F(q, s, -b), F(q, s, -a)], kd, col, u2); K.quad([F(p, r, -b), F(p, r, -a), F(q, r, -a), F(q, r, -b)], kd, col, u2); };
    // a window of small panes. rows and cols: how many. plain: fewer pieces, for the sides and back
    const pane = (F, h, kd, { cols = 3, rows = 4, plain, sill, open } = {}) => { const [a, b, y0, y1] = h, w = b - a, H = y1 - y0, code = ++ids + w / 20, g = lo ? .02 : plain ? -.1 : -.14, e = .06; if (!lo) cheeks(F, h, 0, -g, kd); flat(K, F, a, b, y0, y1, g, GLASS, 0, code, [[0, 0], [w, 0], [w, H], [0, H]]);
      const S = (p, q, r, t, o = .05) => lo || plain ? flat(K, F, p, q, r, t, g + .015, FRAME) : bar(K, F, p, q, r, t, g, g + o, FRAME); S(a, b, y0, y0 + e); S(a, b, y1 - e, y1); S(a, a + e, y0 + e, y1 - e); S(b - e, b, y0 + e, y1 - e);
      if (lo) { S(a + w / 2 - .025, a + w / 2 + .025, y0, y1); S(a, b, y0 + H * .55, y0 + H * .55 + .05); } else { const t = .016; for (let i = 1; i < cols; i++) flat(K, F, a + w * i / cols - t, a + w * i / cols + t, y0 + e, y1 - e, g + .02, FRAME); for (let i = 1; i < rows; i++) flat(K, F, a + e, b - e, y0 + H * i / rows - t, y0 + H * i / rows + t, g + .024, FRAME); if (!plain) S(a + e, b - e, y0 + H * .5 - .03, y0 + H * .5 + .03, .07); }
      if (sill) B(F, a - .1, b + .1, y0 - .13, y0, .1, PLAIN, sill); };
    // a roller shutter over a store with the lights on. full: things stacked inside
    const shutter = (F, a, b, y1, id, kd, full = true) => { const w = b - a, dp = .28, code = id + 1 + y1 / 20, uv = [[0, 0], [w, 0], [w, y1], [0, y1]], M = (a + b) / 2; if (lo) { flat(K, F, a, b, 0, y1, .012, INNER, '#8d8674'); flat(K, F, a, b, 0, y1, .03, SHUT, 0, full ? code : 90.5, uv); return; }
      cheeks(F, [a, b, 0, y1], 0, dp, kd); flat(K, F, a, b, 0, y1, -dp + .02, SHUT, 0, full ? code : 90.5, uv); for (const [p, q] of [[a, a + .09], [b - .09, b]]) bar(K, F, p, q, 0, y1, -dp, -dp + .08, PLAIN, '#85898b'); bar(K, F, a, b, y1 - .34, y1, -dp - .3, -dp + .1, PLAIN, '#7d8284'); if (!full) return;
      const R0 = dp, R1 = 5.2, P = a - .5, Q = b + .5, T2 = y1 + .25; cheeks(F, [P, Q, 0, T2], R0, R1, INNER, '#b9b2a0'); flat(K, F, P, Q, 0, T2, -R1, INNER, '#c2bba8'); flat(K, F, P, Q, 0, .012, -R0, INNER, '#77736a'); K.quad([F(P, .015, -R0), F(Q, .015, -R0), F(Q, .015, -R1), F(P, .015, -R1)], INNER, '#6f6c66');
      for (const [p, q] of [[P, a], [b, Q]]) K.quad([F(q, 0, -R0), F(p, 0, -R0), F(p, T2, -R0), F(q, T2, -R0)], INNER, '#8f897b'); // the back of the front wall
      const box = (x, y, d, W, H, D, c) => bar(K, F, x - W / 2, x + W / 2, y, y + H, d - D, d, INNER, c), wood = '#a9814f', card = ['#b98d58', '#c39a66', '#a67c4b', '#c7a676'], col = ['#2c5c9a', '#a83228', '#2f7348', '#d0a02c'];
      for (const x of [P + .12, M - .05, Q - .12]) box(x, 0, -R1 + 1.1, .1, 3.3, .1, '#2f5fa0'); for (const y of [1.35, 2.7]) { box(M, y, -R1 + 1.1, Q - P - .2, .11, .08, '#d9702a'); box(M, y + .09, -R1 + 1, Q - P - .2, .03, .95, wood); } // racking along the back
      const nn = Math.floor((Q - P) / .8); for (const [lv, y] of [[0, .02], [1, 1.48], [2, 2.83]]) for (let i = 0; i < nn; i++) { const r = hash3(i + id * 3, lv, y1) + .5; if (r < .16) continue; box(P + .5 + i * .8, y, -R1 + .95, .68, .45 + r * .55, .7, r > .82 ? col[(i + lv) % 4] : card[(i * 3 + lv) % 4]); }
      for (const [x, d, n2] of [[P + .95, -1.7, 3], [Q - 1, -2.3, 2]]) { box(x, .02, d, 1.15, .13, 1, wood); for (let j = 0; j < n2; j++) { box(x - .28, .15 + j * .42, d - .04, .53, .4, .9, card[(j + id) % 4]); box(x + .28, .15 + j * .42, d - .06, .53, .4, .86, card[(j + id + 2) % 4]); } }
      for (const d of [-1.8, -3.6]) bar(K, F, M - .75, M + .75, T2 - .14, T2 - .07, d - .16, d, LIGHT, '#ffffff', 1); };
    const lamp = (F, a, y) => { if (lo) return; bar(K, F, a - .05, a + .05, y, y + .08, 0, .34, PLAIN, '#303336'); bar(K, F, a - .2, a + .2, y - .14, y, .2, .48, PLAIN, '#303336'); K.quad([F(a - .17, y - .145, .22), F(a + .17, y - .145, .22), F(a + .17, y - .145, .46), F(a - .17, y - .145, .46)], LIGHT); flat(K, F, a - .15, a + .15, y - .12, y - .03, .485, LIGHT); };
    const door = (F, a, b, y0, y1, kd) => { if (lo) return flat(K, F, a, b, y0, y1, .02, DOOR); cheeks(F, [a, b, y0, y1], 0, .16, kd); flat(K, F, a, b, y0, y1, -.12, DOOR); for (const [p, q, r, t] of [[a, a + .07, y0, y1], [b - .07, b, y0, y1], [a, b, y1 - .07, y1]]) bar(K, F, p, q, r, t, -.12, -.05, FRAME); bar(K, F, b - .17, b - .13, y0 + .85, y0 + 1.1, -.12, -.05, PLAIN, '#c5c8c9'); bar(K, F, a + .1, b - .1, y0 + .05, y0 + .28, -.12, -.105, PLAIN, '#7e8386'); };
    const pipe = (F, a, y, col = '#26282a', d = .08) => { if (lo) return; const P = F(a, 0, d), Q = F(a, y, d); K.rod(P, Q, .055, PLAIN, col, 6); for (let i = 1; i < y; i += 2.1) bar(K, F, a - .09, a + .09, i, i + .07, 0, d + .07, PLAIN, col); };
    const tri = (F, a, m, b, y, r, kd, o = 0) => K.tri([F(a, y, o), F(b, y, o), F(m, y + r, o)], kd, 0, [[a, y], [b, y], [m, y + r]].map(p => [p[0] + F.u0, p[1]]));
    return { K, B, skin, cheeks, pane, shutter, lamp, door, pipe, tri };
  };
  // the gabled sheds; the ridges run away from the street
  const sheds = (lo, n, m, tall) => {
    const { K, B, skin, pane, shutter, lamp, door, pipe, tri } = workKit(lo), u = WORK.shed, hw = n * u / 2, f = WORK.deep[m - 1] / 2, E = workH(0, tall), rise = 3.3, dy = 2.35, L = workLay(0, n), FR = face(0, f, 0, 1), BK = face(0, -f, 0, -1, 3), strip = '#eeebe0';
    const hf = [], wins = [], doors = [], SH = L.sh.map(i => (i - (n - 1) / 2) * u); for (const c of SH) hf.push([c - 2.1, c + 2.1, 0, 4.3]); for (const i of L.door) { const c = (i - (n - 1) / 2) * u; doors.push([c - 2.75, c - 1.75, .04, 2.12]); wins.push([c - .95, c + .35, 1.1, 2.05], [c + 1.3, c + 2.6, 1.1, 2.05]); if (tall) wins.push([c - 2.4, c - .4, 5.5, 6.6], [c + .4, c + 2.4, 5.5, 6.6]); }
    const hs = [...hf, ...doors, ...wins]; skin(FR, -hw, hw, 0, dy, hs, PAINTED); skin(FR, -hw, hw, dy, E, hs, RENDER); SH.forEach((c, i) => { shutter(FR, c - 2.1, c + 2.1, 4.3, i, RENDER); B(FR, c - 2.35, c + 2.35, 4.32, 4.66, .1, PLAIN, strip); lamp(FR, c, 5.02); if (!lo) for (const s of [-1, 1]) { const p = FR(c + s * 2.35, 0, .3); K.rod(p, [p[0], .95, p[2]], .1, PLAIN, '#e0b21f', 8); K.rod([p[0], .55, p[2]], [p[0], .72, p[2]], .104, PLAIN, '#1c1c1e', 8); } }); // yellow posts guard the opening
    for (const h of doors) door(FR, ...h, PAINTED); for (const h of wins) pane(FR, h, h[2] > dy ? RENDER : PAINTED, { cols: 2, rows: 2 }); 
    const clear = (a, y0, y1) => !SH.some(c => a > c - 2.35 && a < c + 2.35 && y0 < 4.7 && y1 > dy); // white strips over the joints
    const vert = (F, a, y0, y1) => { if (clear(a, y0, y1) || F !== FR) B(F, a - .07, a + .07, y0, y1, .035, PLAIN, strip); }; const flatS = (F, y) => { let run = -hw; if (F === FR && y < 4.7) for (const c of [...SH].sort((a, b) => a - b)) { B(F, run, c - 2.36, y - .07, y + .07, .04, PLAIN, strip); run = c + 2.36; } B(F, run, hw, y - .07, y + .07, .04, PLAIN, strip); };
    for (const F of lo ? [FR] : [FR, BK]) { flatS(F, dy); if (F === BK || tall) flatS(F, 5.2); flatS(F, E); if (!lo) for (let i = 0; i < n; i++) { const c = (i - (n - 1) / 2) * u; vert(F, c - u / 2 + .1, dy, E); vert(F, c + u / 2 - .1, dy, E); for (const a of [-2.95, 2.95]) { vert(F, c + a, dy, E); vert(F, c + a, E, E + (u / 2 - 2.95) / (u / 2) * rise - .1); } } }
    { const hb = [], sb = [0], cb = -(n - 1) / 2 * u; skin(BK, -hw, hw, 0, dy, [[cb - 1.8, cb + 1.8, 0, 3.6]], PAINTED); skin(BK, -hw, hw, dy, E, [[cb - 1.8, cb + 1.8, 0, 3.6]], RENDER); shutter(BK, cb - 1.8, cb + 1.8, 3.6, 7, RENDER, false); }
    for (const s of [-1, 1]) { const F = face(s * hw, 0, s, 0, 5), k = m * 2, W = 2 * f / k, hw2 = []; for (let i = 0; i < k; i++) { const c = -f + (i + .5) * W; hw2.push([c - 1.1, c + 1.1, E - 1.85, E - .75]); } skin(F, -f, f, 0, dy, [], PAINTED); skin(F, -f, f, dy, E, hw2, RENDER); for (const h of hw2) pane(F, h, RENDER, { cols: 4, rows: 2, plain: true }); B(F, -f, f, dy - .07, dy + .07, .04, PLAIN, strip); if (!lo) for (let i = 1; i < k; i++) B(F, -f + i * W - .07, -f + i * W + .07, dy, E, .035, PLAIN, strip); pipe(F, f - .4, E); }
    for (let i = 0; i < n; i++) { const c = (i - (n - 1) / 2) * u, a = c - u / 2, b = c + u / 2, sl = Math.hypot(u / 2, rise), Y = E + rise + .12, z = f + .3, ov = i === 0 ? .22 : 0, ow = i === n - 1 ? .22 : 0, k = rise / (u / 2); flat(K, FR, a, b, E, E + .12, 0, RENDER); flat(K, BK, -b, -a, E, E + .12, 0, RENDER); tri(FR, a, c, b, E + .12, rise, RENDER); tri(BK, -b, -c, -a, E + .12, rise, RENDER); for (const q of [-1, 1]) for (const t of [-1, 1]) { const e = t < 0 ? a - ov : b + ow, y = E + .09 - (t < 0 ? ov : ow) * k, P = [[e, y, q * f - .02], [c, Y - .03, q * f - .02], [c, Y - .03, q * z], [e, y, q * z]]; K.quad(t * q < 0 ? P : [...P].reverse(), PLAIN, '#6f7672'); } // and the underside, so no sky shows from below
      K.quad([[a - ov, E + .12 - ov * k, -z], [a - ov, E + .12 - ov * k, z], [c, Y, z], [c, Y, -z]], SHEET, 0, [[-z, 0], [z, 0], [z, sl], [-z, sl]]); K.quad([[b + ow, E + .12 - ow * k, z], [b + ow, E + .12 - ow * k, -z], [c, Y, -z], [c, Y, z]], SHEET, 0, [[-z, 0], [z, 0], [z, sl], [-z, sl]]);
      for (const F of [FR, BK]) { const q = F === FR ? 1 : -1; for (const t of [-1, 1]) { const P = [F(q * c + t * u / 2, E - .1, .32), F(q * c + t * u / 2, E + .13, .32), F(q * c, Y + .02, .32), F(q * c, Y - .21, .32)]; K.quad(t > 0 ? P : [P[0], P[3], P[2], P[1]], PLAIN, '#57635f'); } if (lo) continue; bar(K, F, q * c - .55, q * c + .55, E + 1.0, E + 1.95, 0, .05, PLAIN, strip); for (let j = 0; j < 6; j++) bar(K, F, q * c - .47, q * c + .47, E + 1.07 + j * .14, E + 1.14 + j * .14, .05, .085, PLAIN, '#5d605d'); }
      if (!lo) { K.rod([c, Y + .02, -z], [c, Y + .02, z], .13, SHEET, 0, 6); for (let j = 0; j < m; j++) { const zz = -f + (j + .5) * 2 * f / m; K.box(c, Y - .1, zz, .9, .5, 2, PLAIN, '#8b9290'); K.box(c, Y + .4, zz, 1.25, .1, 2.2, PLAIN, '#6d7573'); } } if (i) { K.box(a, E + .02, 0, .5, .16, 2 * z, PLAIN, '#4c5351'); pipe(FR, a, E + .1); if (!lo) K.box(a, E - .35, f + .12, .34, .36, .24, PLAIN, '#26282a'); } }
    for (const s of [-1, 1]) K.box(s * (hw + .25), E - .1, 0, .14, .13, 2 * f + .5, PLAIN, '#26282a'); if (!lo) for (const c of SH) for (const s of [-1]) { B(FR, c + s * 2.95 - .2, c + s * 2.95 + .2, 1.5, 1.9, .03, PLAIN, '#e7c21c'); B(FR, c + s * 2.95 - .13, c + s * 2.95 + .13, 1.57, 1.72, .036, PLAIN, '#1b1b1d'); }
    return K.build();
  };
  // slate roofs in one, two or three spans; hips: sloping in at the ends, otherwise brick gables
  const spans = (kit, lo, hw, f, m, E, hips) => { const { K, tri } = kit, S = 2 * f / m, rise = S * (hips ? .27 : .37), o = .24; for (let i = 0; i < m; i++) { const z0 = -f + i * S, z1 = z0 + S, zc = (z0 + z1) / 2, sl = Math.hypot(S / 2, rise), a = i ? 0 : o, b = i === m - 1 ? o : 0, k = rise / (S / 2), y = E + .14;
      if (hips) { hip(K, hw + o, z0 - a, z1 + b, y, rise, 0, hw - S * .4); const x = hw + o; K.quad([[-x, y - .005, z0 - a], [x, y - .005, z0 - a], [x, y - .005, z1 + b], [-x, y - .005, z1 + b]], PLAIN, '#54504a'); for (const s of [-1, 1]) K.box(s * (hw + .1), E - .04, zc, .26, .2, z1 - z0 + a + b, PLAIN, '#232426'); } else { const x = hw + .14; K.quad([[-x, y - b * k, z1 + b], [x, y - b * k, z1 + b], [x, y + rise, zc], [-x, y + rise, zc]], ROOF, 0, [[-x, 0], [x, 0], [x, sl], [-x, sl]]); K.quad([[x, y - a * k, z0 - a], [-x, y - a * k, z0 - a], [-x, y + rise, zc], [x, y + rise, zc]], ROOF, 0, [[-x, 0], [x, 0], [x, sl], [-x, sl]]);
        for (const s of [-1, 1]) { const F = face(s * hw, 0, s, 0, 5); tri(F, s > 0 ? -z1 : z0, s > 0 ? -zc : zc, s > 0 ? -z0 : z1, E + .14, rise, ENDS); flat(K, F, s > 0 ? -z1 : z0, s > 0 ? -z0 : z1, E, E + .14, 0, ENDS); for (const t of [-1, 1]) { const e = zc + t * S / 2, P = [[s * hw, y - .03, e], [s * x, y - .03, e], [s * x, y + rise - .03, zc], [s * hw, y + rise - .03, zc]]; K.quad(t * s < 0 ? P : [...P].reverse(), PLAIN, '#3a3734'); } for (const t of [-1, 1]) { const e = zc + t * S / 2, P = [[s * x, y - .2, e], [s * x, y + .03, e], [s * x, y + rise + .03, zc], [s * x, y + rise - .2, zc]]; K.quad(t * s < 0 ? P : [P[0], P[3], P[2], P[1]], PLAIN, '#2b2a2c'); } } }
      if (!lo) K.rod([-(hips ? hw - S * .4 : hw + .14), y + rise, zc], [hips ? hw - S * .4 : hw + .14, y + rise, zc], .1, PLAIN, '#6d4a3d', 6); if (i) K.box(0, E + .02, z0, 2 * hw, .18, .5, PLAIN, '#4d4f52'); }
    for (const s of [-1, 1]) K.box(0, E - .02, s * (f + .2), 2 * hw + .4, .14, .16, PLAIN, '#232426'); return { S, rise, top: E + .14 + rise }; };
  // a brick chimney with pots
  const stackW = (K, lo, x, z, y0, y1) => { K.box(x, y0, z, 1.15, y1 - y0, .7, BRICKS); K.box(x, y1, z, 1.27, .1, .82, BRICKS); for (const t of [-.3, .3]) K.rod([x + t, y1 + .1, z], [x + t, y1 + .55, z], .13, PLAIN, '#b07a4f', lo ? 4 : 8); };
  // side and back walls shared by the two brick kinds
  const roundW = (kit, lo, hw, f, m, E, lv, kd, sill) => { const { K, skin, pane, shutter, pipe } = kit, BK = face(0, -f, 0, -1, 3); for (const s of [-1, 1]) { const F = face(s * hw, 0, s, 0, 5), k = m * 2 + 1, W = 2 * f / k, hs = []; for (const [y0, y1] of lv) for (let i = 0; i < k; i++) { const c = -f + (i + .5) * W; hs.push([c - .62, c + .62, y0, y1]); } skin(F, -f, f, 0, E, hs, kd); for (const h of hs) pane(F, h, kd, { plain: true, sill }); pipe(F, f - .5, E); }
    const k = Math.round(2 * hw / 4.2), W = 2 * hw / k, hs = [], sh = [-hw + W / 2 - 1.5, -hw + W / 2 + 1.5, 0, 3.2]; lv.forEach(([y0, y1], j) => { for (let i = 0; i < k; i++) if (i || j) { const c = -hw + (i + .5) * W; hs.push([c - .65, c + .65, y0, y1]); } }); skin(BK, -hw, hw, 0, E, [...hs, sh], BRICKS); for (const h of hs) pane(BK, h, BRICKS, { plain: true, sill }); shutter(BK, sh[0], sh[1], 3.2, 7, BRICKS, false); pipe(BK, hw - .5, E); };
  // the brick works with small paned windows
  const mill = (lo, n, m, tall) => {
    const kit = workKit(lo), { K, B, skin, pane, shutter, lamp, door, pipe } = kit, u = WORK.bay, hw = n * u / 2, f = WORK.deep[m - 1] / 2, E = workH(1, tall), L = workLay(1, n), FR = face(0, f, 0, 1), stone = '#b9ad95', at = i => (i - (n - 1) / 2) * u, lv = [[1, 3], [4.6, 6.6], ...(tall ? [[8, 10]] : [])];
    const wins = [], ds = L.door.map(i => [at(i) - .55, at(i) + .55, .12, 2.75]), sh = L.sh.map(i => [at(i) - 1.42, at(i) + 1.42, 0, 3.15]); lv.forEach(([y0, y1], j) => { for (let i = 0; i < n; i++) if (j || !L.sh.includes(i) && !L.door.includes(i)) wins.push([at(i) - .64, at(i) + .64, y0, y1]); });
    skin(FR, -hw, hw, 0, E, [...wins, ...ds, ...sh], BRICKS); for (const h of wins) { pane(FR, h, BRICKS, { cols: 3, rows: 4, sill: '#8d8371' }); if (!lo) soldier(K, FR, h[0] - .1, h[1] + .1, h[3], h[3] + .23); }
    sh.forEach((h, i) => { shutter(FR, h[0], h[1], h[3], i, PLAIN); B(FR, h[0] - .22, h[1] + .22, 3.16, 3.52, .06, PLAIN, stone); for (const [a, b] of [[h[0] - .22, h[0]], [h[1], h[1] + .22]]) B(FR, a, b, 0, 3.16, .05, PLAIN, stone); lamp(FR, (h[0] + h[1]) / 2, 3.86); });
    for (const h of ds) { if (lo) { door(FR, h[0], h[1], h[2], h[3]); } else { door(FR, h[0], h[1], h[2], 2.2, BRICKS); pane(FR, [h[0], h[1], 2.2, h[3]], BRICKS, { cols: 3, rows: 1 }); } B(FR, h[0] - .2, h[1] + .2, 2.76, 3.02, .1, PLAIN, stone); K.box((h[0] + h[1]) / 2, 0, f + .16, 1.5, .12, .4, PLAIN, '#8f887a'); }
    B(FR, -hw, hw, 4.05, 4.22, .06, BRICKS); if (tall) B(FR, -hw, hw, 7.45, 7.62, .06, BRICKS); B(FR, -hw, hw, E - .24, E, .1, BRICKS); if (!lo) { B(FR, -hw, hw, E - .36, E - .24, .05, BRICKS); B(FR, -hw, hw, 0, .34, .05, BRICKS); }
    roundW(kit, lo, hw, f, m, E, lv, BRICKS, '#8d8371'); const { S, rise, top } = spans(kit, lo, hw, f, m, E, true); for (const x of n > 6 ? [-hw * .72, hw * .05, hw * .6] : [-hw * .6, hw * .5]) stackW(K, lo, x, f - S / 2 - .5, E + .5, top + 1);
    if (!lo) { pipe(FR, at(n - 2) - 1.55, E); pipe(FR, -hw + .22, E, '#7a3526'); const a = at(n - 1) + 1.42; pipe(FR, a, 4.6, '#26282a', .12); opt2(K, 0, () => { K.box(at(0) - 1.1, 5.6, f + .08, .34, .4, .16, PLAIN, '#c8281f'); K.box(at(0) - 1.1, 5.5, f + .08, .2, .1, .14, PLAIN, '#2b6fd0'); }); opt2(K, 4, () => { K.box(at(n - 1), 3.35, f + .3, .8, .5, .6, PLAIN, '#a9aeac'); K.box(at(n - 1), 3.42, f + .605, .6, .36, .01, PLAIN, '#3a3e40'); }); }
    return K.build();
  };
  // the long works with piers and arched windows
  const arched = (lo, n, m, tall) => {
    const kit = workKit(lo), { K, B, skin, pane, shutter, lamp, door, pipe } = kit, u = WORK.pier, hw = n * u / 2, f = WORK.deep[m - 1] / 2, E = workH(2, tall), L = workLay(2, n), FR = face(0, f, 0, 1), at = i => (i - (n - 1) / 2) * u, wd = .66, ar = .2, lv = [[.98, 3.1], [4.55, 6.3], ...(tall ? [[7.65, 9.4]] : [])], rects = [], arcs = [], sh = L.sh.map(i => [at(i) - 1.5, at(i) + 1.5, 0, 3.2]), D1 = at(n - 1) + 1.15, dr = [D1 - .58, D1 + .58, .12, 3.05];
    lv.forEach(([y0, y1], j) => { for (let i = 0; i < n; i++) for (const s of [-1, 1]) { if (!j && (L.sh.includes(i) || i === n - 1 && s > 0)) continue; const c = at(i) + s * .98; (j ? arcs : rects).push([c - wd, c + wd, y0, y1]); } });
    skin(FR, -hw, hw, 0, E, [...rects, ...arcs, dr, ...sh], BRICKS); for (const h of rects) { pane(FR, h, BRICKS, { cols: 3, rows: 5 }); if (!lo) for (const [a, b, c, d] of [[h[0] - .07, h[0], h[2], h[3] + .07], [h[1], h[1] + .07, h[2], h[3] + .07], [h[0], h[1], h[3], h[3] + .07]]) bar(K, FR, a, b, c, d, 0, .05, FRAME); }
    const crown = h => { const c = (h[0] + h[1]) / 2, w = (h[1] - h[0]) / 2, ys = h[3] - ar, R = (w * w + ar * ar) / (2 * ar), yc = h[3] - R, th = Math.asin(w / R), N = lo ? 2 : 6, P = (i, r, d) => { const t = -th + 2 * th * i / N; return FR(c + Math.sin(t) * r, yc + Math.cos(t) * r, d); }, Y = i => yc + Math.cos(-th + 2 * th * i / N) * R, X1 = i => c + Math.sin(-th + 2 * th * i / N) * R, q = lo ? .04 : 0; // fills in above the curve, then a ring of bricks on end
      for (let i = 0; i < N; i++) { const a = X1(i), b = X1(i + 1); K.quad([[a, Y(i)], [b, Y(i + 1)], [b, h[3]], [a, h[3]]].map(p => FR(p[0], p[1], q)), BRICKS, 0, [[a, Y(i)], [b, Y(i + 1)], [b, h[3]], [a, h[3]]]); const g = [2 * th * R * i / N, 2 * th * R * (i + 1) / N]; K.quad([P(i, R, q + .012), P(i + 1, R, q + .012), P(i + 1, R + .24, q + .012), P(i, R + .24, q + .012)], BRICKS, 0, [[0, g[0]], [0, g[1]], [.24, g[1]], [.24, g[0]]]); if (!lo) { K.quad([P(i, R, -.14), P(i + 1, R, -.14), P(i + 1, R, 0), P(i, R, 0)].reverse(), BRICKS); K.quad([P(i, R - .06, -.085), P(i + 1, R - .06, -.085), P(i + 1, R, -.085), P(i, R, -.085)], FRAME); } } };
    for (const h of arcs) { pane(FR, h, BRICKS, { cols: 2, rows: 3 }); crown(h); }
    // the arched way in at the end, with a fanlight
    if (lo) door(FR, dr[0], dr[1], dr[2], 2.25); else { door(FR, dr[0], dr[1], dr[2], 2.25, BRICKS); } pane(FR, [dr[0], dr[1], 2.25, dr[3]], BRICKS, { cols: 4, rows: 2 }); crown(dr); K.box(D1, 0, f + .16, 1.6, .12, .4, PLAIN, '#8f887a');
    sh.forEach((h, i) => { shutter(FR, h[0], h[1], h[3], i, BRICKS); B(FR, h[0] - .1, h[1] + .1, 3.2, 3.5, .16, PLAIN, '#9aa3a8'); }); lamp(FR, D1, 3.6); lamp(FR, sh[0][1] + .35, 3.75);
    // brick piers, and painted ledges between them under each row of windows
    for (let i = 0; i <= n; i++) { const c = clamp(at(i) - u / 2, -hw + .24, hw - .24); B(FR, c - .24, c + .24, 0, E - .3, .15, BRICKS); }
    for (let i = 0; i < n; i++) { const a = at(i) - u / 2 + .24, b = at(i) + u / 2 - .24; if (!L.sh.includes(i)) B(FR, a, i === n - 1 ? dr[0] - .1 : b, .84, .98, .08, FRAME); for (let j = 1; j < lv.length; j++) B(FR, a, b, lv[j][0] - .13, lv[j][0], .08, FRAME); } B(FR, -hw, hw, E - .3, E, .17, BRICKS); if (!lo) for (let i = 0; i < n * 9; i++) { const x = -hw + (i + .5) * u / 9; bar(K, FR, x - .1, x + .1, E - .44, E - .3, 0, .1, BRICKS); }
    roundW(kit, lo, hw, f, m, E, lv.slice(1), ENDS, 0); const { S, rise, top } = spans(kit, lo, hw, f, m, E, false);
    // a lantern with a glazed front on the roof, and a chimney
    { const x = at(n >> 1) + u * .5, z = f - S * .3, y = E + .14 + rise * .55; K.box(x, y - .8, z - .3, 1.9, 1.9, 1.7, PLAIN, '#d5d1c4'); K.box(x, y + 1.1, z - .3, 2.2, .12, 2, PLAIN, '#55585b'); const F = face(x, z + .55, 0, 1); flat(K, F, -.7, .7, y - .15, y + .85, .02, GLASS, 0, 150.07, [[0, 0], [1.4, 0], [1.4, 1], [0, 1]]); for (const v of [-.72, 0, .72]) flat(K, F, v - .04, v + .04, y - .18, y + .88, .035, FRAME); stackW(K, lo, -hw * .55, f - S / 2 - .6, E + .8, top + .9); }
    if (!lo) { for (const i of n > 4 ? [1, n - 2] : [1]) pipe(FR, at(i) + u / 2 + .34, E - .3); K.box(at(n - 1) - 1.98, 3.55, f + .12, .3, .42, .2, PLAIN, '#33383c'); opt2(K, 0, () => K.box(at(0) - 1.7, 3.75, f + .1, .36, .36, .16, PLAIN, '#e4be2a')); opt2(K, 1, () => { K.rod([hw * .3, top, -f + S / 2], [hw * .3, top + 2.6, -f + S / 2], .03, PLAIN, '#6d7174'); for (let i = 0; i < 6; i++) K.box(hw * .3, top + 1.4 + i * .2, -f + S / 2, .9 - i * .08, .02, .02, PLAIN, '#8b9092'); }); }
    return K.build();
  };
  // what stands outside: 0 loaded pallets, 1 wheeled bins, 2 a stack of empty pallets and drums, 3 a fork lift
  const palletK = (K, x, y, z) => { for (let i = 0; i < 6; i++) K.box(x - .5 + i * .2, y + .1, z, .13, .025, 1, PLAIN, '#a98654'); for (const t of [-.42, 0, .42]) K.box(x, y, z + t, 1.15, .1, .1, PLAIN, '#8d6c41'); };
  const outside = [K => { palletK(K, 0, 0, 0); for (let j = 0; j < 3; j++) for (const [a, b] of [[-.29, -.24], [.29, -.24], [-.29, .25], [.29, .25]]) if (j < 2 || a < 0 || b < 0) K.box(a, .13 + j * .37, b, .55, .355, .47, PLAIN, ['#b98d58', '#c7a06b', '#ae8450'][(j + (a > 0)) % 3]); },
    K => { for (const [x, c, l] of [[-.36, '#2f6a45', '#275a3a'], [.42, '#3b4044', '#2f3336']]) { K.box(x, .12, 0, .62, .92, .7, PLAIN, c); K.box(x, 1.04, .02, .68, .08, .8, PLAIN, l); K.rod([x - .3, 1.05, -.42], [x + .3, 1.05, -.42], .03, PLAIN, l, 5); for (const t of [-.27, .27]) K.rod([x + t - .04, .11, -.28], [x + t + .04, .11, -.28], .11, PLAIN, '#161718', 8); K.box(x, .5, .355, .3, .16, .01, PLAIN, '#e6e4da'); } },
    K => { for (let i = 0; i < 6; i++) palletK(K, -.02 + (i % 3 - 1) * .03, i * .135, (i % 2) * .03); for (const [x, z, c] of [[-.25, .1, '#27507f'], [.33, -.1, '#8c2f26']]) { K.rod([x, .81, z], [x, 1.55, z], .26, PLAIN, c, 12); K.disc(x, 1.551, z, .26, PLAIN, c, 12); K.rod([x, 1.05, z], [x, 1.09, z], .272, PLAIN, c, 12); K.rod([x, 1.29, z], [x, 1.33, z], .272, PLAIN, c, 12); } },
    K => { const y = '#e0a81e', k = '#222427'; K.box(0, .28, -.45, 1, .55, 1.35, PLAIN, y); K.box(0, .3, -1.08, .96, .85, .24, PLAIN, k); K.box(0, .83, -.35, .55, .14, .5, PLAIN, k); K.box(0, .95, -.62, .5, .5, .1, PLAIN, k); for (const s of [-1, 1]) { for (const [z, r] of [[.12, .27], [-.85, .22]]) { K.rod([s * .4, r, z], [s * .56, r, z], r, PLAIN, k, 12); K.rod([s * .56, r, z], [s * .57, r, z], r * .55, PLAIN, '#d9d4c4', 10); for (let i = 0; i < 12; i++) { const a = i / 12 * PI * 2, b = (i + 1) / 12 * PI * 2, P = [[s * .565, r, z], [s * .565, r + Math.sin(a) * r, z + Math.cos(a) * r], [s * .565, r + Math.sin(b) * r, z + Math.cos(b) * r]]; K.tri(s > 0 ? [P[0], P[2], P[1]] : P, PLAIN, i % 2 ? '#2a2c2f' : '#35383b'); } } K.rod([s * .44, .8, -.95], [s * .44, 2.05, -.8], .035, PLAIN, k); K.rod([s * .44, .8, .16], [s * .44, 2.05, -.02], .035, PLAIN, k); K.box(s * .3, .1, .34, .08, 2.1, .1, PLAIN, '#5a5e61'); K.box(s * .24, .1, .9, .11, .045, 1.05, PLAIN, '#6b7073'); } K.box(0, 2.05, -.42, 1, .06, .95, PLAIN, k); K.box(0, 2.12, .34, .7, .08, .1, PLAIN, '#5a5e61'); K.box(0, .3, .42, .9, .4, .05, PLAIN, '#5a5e61'); K.rod([0, .8, .1], [0, 1.15, -.08], .03, PLAIN, k); K.disc(0, 1.16, -.08, .17, PLAIN, k, 12); }];
  const drawWorks = () => {
  for (const [st, f] of [[0, sheds], [1, mill], [2, arched]]) for (const n of WORKN[st]) for (const m of [1, 2, 3]) for (const tall of [false, true]) { const l = works.filter(e => { const w = e.ob.works; return w.style === st && w.n === n && w.deep === m && w.tall === tall; }); if (l.length) both(lo => f(lo, n, m, tall), l, 105); }
  outside.forEach((f, i) => { const K = new Kit(); f(K); chunk(K.build(), m, clutter[i], { cell: 120, far: 150, attr: true }); });
  };
  const RIB = 38, CONC = 39, BLOCKW = 41, FELT = 42, YEL = '#e2b31c', BLUE = '#1f5fb4', GALV = '#8b9294', bitsAt = (seed, i) => hash3(seed + i * 7.7, i, 5) + .5;
  const bollard = (K, x, z, black) => { K.rod([x, 0, z], [x, 1.05, z], .11, PLAIN, YEL, 8); K.disc(x, 1.051, z, .11, PLAIN, YEL, 8); if (black) for (const y of [.25, .65]) K.rod([x, y, z], [x, y + .2, z], .114, PLAIN, '#1c1c1e', 8); };
  const flood = (K, F, a, y) => { K.rod(F(a, y - .7, .1), F(a, y + .55, .1), .035, PLAIN, '#5b6063', 5); K.rod(F(a, y + .5, .1), F(a, y + .62, .8), .03, PLAIN, '#5b6063', 5); bar(K, F, a - .2, a + .2, y + .5, y + .66, .7, 1.0, PLAIN, '#3a3e41'); K.quad([F(a - .17, y + .495, .73), F(a + .17, y + .495, .73), F(a + .17, y + .495, .97), F(a - .17, y + .495, .97)], LIGHT); };
  // a low pitched metal roof with its ridge along the building, and see-through strips down it
  const metalRoof = (K, lo, hw, f, E, rise, step) => { const sl = Math.hypot(f, rise), Y = E + rise, N0 = [0, f / sl, rise / sl]; for (const t of [1, -1]) { const P = t > 0 ? [[-hw, E, f], [hw, E, f], [hw, Y, 0], [-hw, Y, 0]] : [[hw, E, -f], [-hw, E, -f], [-hw, Y, 0], [hw, Y, 0]]; K.quad(P, RIB, '#b9bfbf', [[-hw, 0], [hw, 0], [hw, sl], [-hw, sl]]); const at = (x, k) => [x * t, E + rise * k + .05 * N0[1], t * (f * (1 - k) + .05 * N0[2])]; for (let x = -hw + step * .8; x < hw - step * .5; x += step) K.quad([at(x - .5, .14), at(x + .5, .14), at(x + .5, .86), at(x - .5, .86)], RIB, '#a9a787', [[0, 0], [1, 0], [1, sl * .7], [0, sl * .7]]); }
    K.rod([-hw - .05, Y, 0], [hw + .05, Y, 0], .16, PLAIN, '#a7adad', 6); for (const t of [-1, 1]) K.box(0, E - .1, t * (f + .1), 2 * hw + .3, .2, .22, PLAIN, '#6d7476'); // gutters, and flashing up each end
    for (const s of [-1, 1]) for (const t of [-1, 1]) { const x = s * (hw + .1), P = [[x, E - .16, t * (f + .1)], [x, E + .1, t * (f + .1)], [x, Y + .1, 0], [x, Y - .16, 0]]; K.quad(s * t < 0 ? P : [...P].reverse(), PLAIN, '#7f8688'); const T1 = [[s * (hw - .1), E + .1, t * (f + .1)], [x, E + .1, t * (f + .1)], [x, Y + .1, 0], [s * (hw - .1), Y + .1, 0]]; K.quad(s * t > 0 ? T1 : [...T1].reverse(), PLAIN, '#8d9496'); const U1 = [[s * hw, E - .16, t * f], [x, E - .16, t * f], [x, Y - .16, 0], [s * hw, Y - .16, 0]]; K.quad(s * t > 0 ? [...U1].reverse() : U1, PLAIN, '#5e6466'); } };
  // the long metal shed
  const longShed = (lo, { w, d, h: E, big, seed }) => {
    const kit = workKit(lo), { K, B, skin, shutter, pipe, tri, lamp } = kit, hw = w / 2, f = d / 2, base = big ? 3.3 : 2.3, dw = big ? 5.2 : 4, dh = big ? 6.8 : 4.8, rise = d * .085, nd = big ? 5 : w > 26 ? 2 : 1, p = w / nd, at = i => -hw + (i + .5) * p + (big ? 1 : nd === 1 ? w * .14 : 0);
    const glaze = (F, a, b, y0, y1) => { const n = Math.floor((b - a) / 1.9); if (n < 1) return; const g = (b - a) / n; for (let i = 0; i < n; i++) { const c = a + (i + .5) * g; flat(K, F, c - .52, c + .52, y0, y1, .03, RIB, (i + n) % 3 ? '#8f9468' : '#a7a77c'); } }, walls = (F, L, ds) => { const hs = ds.map(x => [x - dw / 2, x + dw / 2, 0, dh]); skin(F, -L, L, 0, base, hs, CONC); skin(F, -L, L, base, E, hs, RIB); B(F, -L, ds.length ? ds[0] - dw / 2 - .3 : L, base - .06, base + .1, .07, PLAIN, '#767d7f'); ds.forEach((x, i) => B(F, x + dw / 2 + .3, i < ds.length - 1 ? ds[i + 1] - dw / 2 - .3 : L, base - .06, base + .1, .07, PLAIN, '#767d7f')); const e = [-L + .6, ...ds.flatMap(x => [x - dw / 2 - .7, x + dw / 2 + .7]), L - .6]; for (let i = 0; i < e.length; i += 2) glaze(F, e[i], e[i + 1], big ? 7.4 : 5.7, E - .55); };
    [face(0, f, 0, 1), face(0, -f, 0, -1, 3)].forEach((F, q) => { const ds = !q ? [...Array(nd).keys()].map(at) : big ? [...Array(nd).keys()].map(at).map(x => -x).reverse() : [0]; walls(F, hw, ds); ds.forEach((x, i) => { shutter(F, x - dw / 2, x + dw / 2, dh, i + q * 10, CONC, !q || big); B(F, x - dw / 2 - .3, x + dw / 2 + .3, dh, dh + .75, .5, PLAIN, '#a5b7bd'); for (const s of [-1, 1]) { B(F, x + s * (dw / 2 + .16) - .14, x + s * (dw / 2 + .16) + .14, 0, dh, .16, PLAIN, GALV); if (!lo) { const P = F(x + s * (dw / 2 + .55), 0, .75); bollard(K, P[0], P[2], true); } } lamp(F, x + dw / 2 + 1, dh - .1); if (!lo) { const c = x - dw / 2 - 1.3; B(F, c - .35, c + .35, base + .5, base + 1.2, .04, PLAIN, '#eceeec'); B(F, c - .06 - (i % 2) * .1, c + .06 - (i % 2) * .1, base + .6, base + 1.1, .05, PLAIN, '#17181a'); if (i % 2) B(F, c + .06, c + .18, base + .6, base + 1.1, .05, PLAIN, '#17181a'); B(F, c - .9, c - .45, 1.1, 1.75, .22, PLAIN, '#d8dad6'); B(F, c - .3, c - .02, 1.2, 1.7, .16, PLAIN, '#b8291f'); } }); // the door's number, a switch box and a red fire point
      for (let i = 0; i <= nd; i++) { const a = clamp(-hw + i * p, -hw + .5, hw - .5); if (!ds.some(x => Math.abs(x - a) < dw / 2 + .5)) pipe(F, a, E - .1, '#7d8587', .1); } });
    for (const s of [-1, 1]) { const F = face(s * hw, 0, s, 0, 5); walls(F, f, []); tri(F, -f, 0, f, E, rise, RIB); }
    metalRoof(K, lo, hw, f, E, rise, 4.1);
    if (big && !lo) { const X = -hw - 1.8, Z = f - 3.9; K.rod([X, 0, Z], [X, 2.35, Z], 1.25, PLAIN, '#24483d', 18); for (let y = .35; y < 2.3; y += .38) K.rod([X, y, Z], [X, y + .1, Z], 1.29, PLAIN, '#1d3b32', 18); for (let i = 0; i < 18; i++) { const a = i / 18 * PI * 2, b = (i + 1) / 18 * PI * 2; K.tri([[X, 2.65, Z], [X + Math.sin(a) * 1.25, 2.35, Z + Math.cos(a) * 1.25], [X + Math.sin(b) * 1.25, 2.35, Z + Math.cos(b) * 1.25]], PLAIN, '#2b5548'); } // a water tank round the corner
      for (const [x, z] of [[X - 1.8, Z + 1.6], [X - 1.8, Z - 1.6], [-hw - .7, f + .8], [hw + .7, f + .8], [hw + .7, -f - .8], [-hw - .7, -f - .8]]) bollard(K, x, z, true);
      { const x = DOCKAT.crate, z = f + 1.35, wd = '#8d7145'; for (const y of [0, 1.86]) K.box(x, y, z, 3.4, .12, 2.1, PLAIN, wd); for (const a of [-1.62, -.54, .54, 1.62]) for (const b of [-.97, .97]) K.box(x + a, .1, z + b, .12, 1.8, .12, PLAIN, '#7c623b'); for (const b of [-1, 1]) for (const y of [.55, 1.15]) K.box(x, y, z + b, 3.4, .16, .05, PLAIN, wd); K.box(x - .6, .12, z, 1.4, 1.1, 1.4, PLAIN, '#7f8a8c'); K.box(x + .95, .12, z, 1, .8, 1.2, PLAIN, '#b98d58'); }
      { const x = DOCKAT.stair, z = f + .6; for (let i = 0; i < 9; i++) K.box(x, .3 + i * .28, z + 1.9 - i * .2, .8, .05, .24, PLAIN, '#8f8152'); for (const s of [-.42, .42]) { K.rod([x + s, .1, z + 2], [x + s, 2.6, z + .2], .04, PLAIN, YEL, 5); K.rod([x + s, 1.1, z + 2.05], [x + s, 3.6, z + .15], .03, PLAIN, YEL, 5); for (const [y, b] of [[0, 1.95], [0, .15]]) K.rod([x + s, y, z + b], [x + s, b > 1 ? 1.1 : 3.6, z + b], .04, PLAIN, YEL, 5); K.rod([x + s, 1.2, z + .15], [x + s, 1.2, z + 1.2], .03, PLAIN, YEL, 5); } } } // wheeled steps
    return K.build();
  };
  // the white transit shed
  const transit = (lo, { w, d, h: E, seed }) => {
    const kit = workKit(lo), { K, B, skin, shutter, pipe, tri } = kit, hw = w / 2, f = d / 2, n = Math.max(3, Math.round(w / 4.3)), p = w / n, dw = p - 1.15, dh = 4.55, rise = d * .11, FR = face(0, f, 0, 1), BK = face(0, -f, 0, -1, 3), hs = [];
    for (let i = 0; i < n; i++) { const c = -hw + (i + .5) * p; hs.push([c - dw / 2, c + dw / 2, 0, dh]); } skin(FR, -hw, hw, 0, 1.3, hs, CONC); skin(FR, -hw, hw, 1.3, E, hs, RIB); hs.forEach((h, i) => { shutter(FR, h[0], h[1], dh, i, CONC); }); B(FR, -hw, hw, dh + .06, E - .1, .1, RIB);
    for (let i = 0; i <= n; i++) { const c = clamp(-hw + i * p, -hw + .29, hw - .29), q = i && i < n ? .46 : .28; B(FR, c - q, c + q, 0, 1.3, .16, CONC); B(FR, c - q, c + q, 1.3, dh + .06, .12, RIB); if (lo) continue; for (const s of i === 0 ? [.62] : i === n ? [-.62] : [-.7, .7]) bollard(K, c + s, f + .62); flood(K, FR, c, E); }
    if (!lo) { const c = -hw + (n >> 1) * p, N = 14; for (let i = 0; i < N; i++) { const a = i / N * PI * 2, b = (i + 1) / N * PI * 2; K.rod(FR(c + Math.cos(a) * .3, 1.75 + Math.sin(a) * .3, .24), FR(c + Math.cos(b) * .3, 1.75 + Math.sin(b) * .3, .24), .065, PLAIN, i % 4 ? '#c8321f' : '#f0efe8', 5); } } // a lifebelt on the middle pier
    for (const s of [-1, 1]) { const F = face(s * hw, 0, s, 0, 5), ew = Math.min(4.4, d * .34), hd = s > 0 && d > 11 ? [[-f * .28 - ew / 2, -f * .28 + ew / 2, 0, 4.4]] : []; skin(F, -f, f, 0, 1.5, hd, CONC); skin(F, -f, f, 1.5, E, hd, RIB); tri(F, -f, 0, f, E, rise, RIB); for (const h of hd) { shutter(F, h[0], h[1], h[3], 7, RIB, false); if (!lo) for (const e of [h[0] - .35, h[1] + .35]) { const P = F(e, 0, .5); bollard(K, P[0], P[2]); } }
      const e = s > 0 ? -f + 1.4 : f - 1.9; if (d > 11 || s < 0) { B(F, e - .58, e + .58, 0, 2.18, .05, PLAIN, '#e4e6e3'); B(F, e - .5, e + .5, .05, 2.1, .08, PLAIN, BLUE); if (!lo) { B(F, e - .22, e + .22, 1.35, 1.7, .09, PLAIN, '#eef0ee'); B(F, e + .32, e + .4, .95, 1.15, .12, PLAIN, '#c9ccce'); } } pipe(F, s > 0 ? f - .25 : -f + .25, E - .1, '#8d9496'); }
    skin(BK, -hw, hw, 0, 1.5, [], CONC); skin(BK, -hw, hw, 1.5, E, [], RIB); if (!lo) for (let i = 1; i < n; i += 2) flood(K, BK, -hw + i * p, E); for (let i = 0; i < n; i++) flat(K, BK, -hw + (i + .5) * p - 1, -hw + (i + .5) * p + 1, E - 1.7, E - .7, .03, RIB, '#a9a787');
    metalRoof(K, lo, hw, f, E, rise, 2.7); return K.build();
  };
  // the old quay shed with barrel roofs
  const quay = (lo, { w, d, h: E, seed, lay: { an, x1, fm, fa, n } }) => {
    const kit = workKit(lo), { K, B, skin, cheeks, pane, pipe } = kit, x0 = -w / 2, f = d / 2, bw = (x1 - x0) / n, rise = bw * .27, FR = face(0, fm, 0, 1), BK = face(0, -f, 0, -1, 3), deck = 1.1, N = lo ? 5 : 12, R0 = (bw * bw / 4 + rise * rise) / (2 * rise), th = Math.asin(bw / 2 / R0), doors = ['#8c2f29', '#7d2c28', '#93392e', '#6f3a30'], pale = '#b3aa95';
    const at = i => x0 + (i + .5) * bw, arc = (i, k, o = 0) => { const t = -th + 2 * th * k / N; return [at(i) + Math.sin(t) * (R0 + o), E + rise - R0 + Math.cos(t) * (R0 + o)]; }, dW = Math.min(3.3, bw - 1.9), hs = []; for (let i = 0; i < n; i++) hs.push([at(i) - dW / 2, at(i) + dW / 2, deck, 4.05]);
    skin(FR, x0, x1, 0, E, hs, CONC); skin(BK, -x1, -x0, 0, E, [], CONC);
    hs.forEach((h, i) => { const open = bitsAt(seed, i) < .4, col = doors[(seed + i) % 4], m = (h[0] + h[1]) / 2; if (lo) { flat(K, FR, ...h, .02, open ? INNER : PLAIN, open ? '#7d7564' : col); return; } cheeks(FR, h, 0, .22, CONC);
      const leafD = (a, b, dd) => { bar(K, FR, a, b, deck, 4.05, dd - .06, dd, PLAIN, col); for (const y of [deck + .15, 2.5, 3.75]) bar(K, FR, a + .04, b - .04, y, y + .14, dd, dd + .04, PLAIN, col); for (let x = a + .3; x < b - .1; x += .3) flat(K, FR, x, x + .025, deck + .05, 4, dd + .002, PLAIN, '#4d1d1a'); };
      if (!open) { leafD(h[0], m - .02, -.12); leafD(m + .02, h[1], -.12); return; } leafD(h[0] - dW * .3, h[0] + dW * .18, .14); bar(K, FR, h[0] - dW * .3, h[1], 4.08, 4.2, 0, .2, PLAIN, '#4a4d4e'); // slid back along its rail
      const P = h[0] - .5, Q = h[1] + .5, D1 = 4.8, T2 = 4.4; cheeks(FR, [P, Q, deck, T2], .22, D1, INNER, '#a89f8b'); flat(K, FR, P, Q, deck, T2, -D1, INNER, '#b0a792'); for (const [a, b] of [[P, h[0]], [h[1], Q]]) K.quad([FR(b, deck, -.22), FR(a, deck, -.22), FR(a, T2, -.22), FR(b, T2, -.22)], INNER, '#8f897b'); K.quad([FR(P, deck + .01, -.22), FR(Q, deck + .01, -.22), FR(Q, deck + .01, -D1), FR(P, deck + .01, -D1)], INNER, '#6f6a5f'); bar(K, FR, m - .7, m + .7, T2 - .12, T2 - .05, -2.4, -2.2, LIGHT, '#ffffff', 1);
      const cc = ['#b98d58', '#c7a676', '#8f7a52', '#c9c3b0']; for (let j = 0; j < 9; j++) { const a = lerp(P + .6, Q - .6, bitsAt(seed + j, i)), b = -1.6 - bitsAt(seed, i + j * 3) * 2.2; bar(K, FR, a - .48, a + .48, deck, deck + .6 + bitsAt(j, seed + i) * 1.3, b - .9, b, INNER, cc[j % 4]); } });
    // each barrel: the arch at both ends, the roof, and its raised lights
    for (let i = 0; i < n; i++) { for (const [F, q, z] of [[FR, 1, fm], [BK, -1, -f]]) for (let k = 0; k < N; k++) { const a = arc(i, k), b = arc(i, k + 1), Z = z, P = q > 0 ? [[a[0], E, Z], [b[0], E, Z], [b[0], b[1], Z], [a[0], a[1], Z]] : [[b[0], E, Z], [a[0], E, Z], [a[0], a[1], Z], [b[0], b[1], Z]]; K.quad(P, CONC, 0, P.map(v => [v[0], v[1]])); const A = arc(i, k, .16), C1 = arc(i, k + 1, .16), a2 = arc(i, k, -.2), b2 = arc(i, k + 1, -.2), Z2 = z + q * .22, r = [[a2[0], a2[1], Z2], [b2[0], b2[1], Z2], [C1[0], C1[1], Z2], [A[0], A[1], Z2]]; K.quad(q > 0 ? r : [r[1], r[0], r[3], r[2]], PLAIN, pale); if (lo) continue; const u = [[a2[0], a2[1], z], [b2[0], b2[1], z], [b2[0], b2[1], Z2], [a2[0], a2[1], Z2]]; K.quad(q > 0 ? u : [...u].reverse(), PLAIN, '#8b8371'); }
      for (let k = 0; k < N; k++) { const a = arc(i, k, .16), b = arc(i, k + 1, .16), l = 2 * th * R0 / N; K.quad([[a[0], a[1], fm + .22], [b[0], b[1], fm + .22], [b[0], b[1], -f - .22], [a[0], a[1], -f - .22]], FELT, 0, [[k * l, fm], [(k + 1) * l, fm], [(k + 1) * l, -f], [k * l, -f]]); }
      const L = fm + f, m = Math.max(1, Math.round(L / 5)); for (const s of [-1, 1]) for (let j = 0; j < m; j++) { const zc = -f + (j + .5) * L / m, t0 = s * th * .3, t1 = s * th * .62, P = (t, o) => [at(i) + Math.sin(t) * (R0 + o), E + rise - R0 + Math.cos(t) * (R0 + o)], a = P(Math.min(t0, t1), .3), b = P(Math.max(t0, t1), .3), q = (e, o) => [[a[0], a[1], zc + e], [b[0], b[1], zc + e], [b[0], b[1], zc - e], [a[0], a[1], zc - e]].map(v => [v[0], v[1] + o, v[2]]); K.quad(q(1.05, 0), PLAIN, '#6d7072'); K.quad(q(.93, .02), PLAIN, '#a9b7bd'); if (!lo) { const g = q(1.05, 0), e = g.map(v => [v[0], v[1] - .28, v[2]]); for (let k = 0; k < 4; k++) { const j2 = (k + 1) % 4; K.quad([e[k], e[j2], g[j2], g[k]], PLAIN, '#5b5e60'); } } }
      if (i) K.box(x0 + i * bw, E + .02, (fm - f) / 2, .5, .24, L + .3, PLAIN, '#5a564d'); }
    for (const [s, X] of [[-1, x0], [1, x1]]) { const F = face(X, 0, s, 0, 5), [a, b] = s > 0 ? [-fm, f] : [-f, fm]; skin(F, a, b, 0, E, [], CONC); B(F, a, b, E - .3, E + .25, .16, PLAIN, pale); if (!lo) for (let k = 1, m = Math.round((b - a) / 5); k < m; k++) { const c = a + (b - a) * k / m; B(F, c - .22, c + .22, 0, E - .3, .16, CONC); } }
    // piers, the canopy on its iron rods, and the platform with its steps
    for (let i = 0; i <= n; i++) { const c = clamp(x0 + i * bw, x0 + .28, x1 - .28), end = i === 0 || i === n; B(FR, c - .28, c + .28, end ? 0 : deck, E + (end ? .5 : .1), .32, CONC); if (!lo) { const P = FR(c, E + .35, .2); K.rod(P, [c, 4.32, fm + 2.9], .045, PLAIN, '#8d8877', 5); } }
    { const z1 = fm + 3.2, y0 = 4.72, y1 = 4.22, sl = Math.hypot(3.2, .5), a = x0, b = x1; K.quad([[a, y1, z1], [b, y1, z1], [b, y0, fm], [a, y0, fm]], RIB, '#6c716f', [[a, 0], [b, 0], [b, sl], [a, sl]]); K.quad([[a, y0 - .12, fm], [b, y0 - .12, fm], [b, y1 - .12, z1], [a, y1 - .12, z1]], PLAIN, '#77705f'); K.box((a + b) / 2, y1 - .3, z1, b - a + .1, .34, .1, PLAIN, '#6b5a43'); for (const [x, s] of [[a, -1], [b, 1]]) { const P = [[x, y0 - .75, fm], [x, y1 - .3, z1], [x, y1 + .03, z1], [x, y0 + .03, fm]]; K.quad(s < 0 ? P : [...P].reverse(), RIB, '#959a97', P.map(v => [v[2], v[1]])); K.quad(s < 0 ? [...P].reverse() : P, RIB, '#8a8f8c', P.map(v => [v[2], v[1]])); } if (!lo) for (let i = 0; i < n; i++) bar(K, FR, at(i) - .6, at(i) + .6, 4.34, 4.42, 1.2, 1.36, LIGHT); }
    const px = x0 + 1.5, pz = (fm + f - .2) / 2, pd = f - .2 - fm; K.box((px + x1) / 2, 0, pz, x1 - px, deck, pd, CONC); K.box((px + x1) / 2, deck - .16, f - .17, x1 - px, .17, .08, PLAIN, '#8f866f'); for (let i = 0; i < 4; i++) K.box(x0 + (i + .5) * .375, 0, pz, .375, .275 * (i + .0) + .22, pd, CONC); if (!lo) for (const z of [fm + .15, f - .3]) { K.rod([x0 + .15, 1.1, z], [px, 2.05, z], .03, PLAIN, '#6d7173', 5); for (const [x, y] of [[x0 + .15, 0], [px, deck]]) K.rod([x, y, z], [x, y + (y ? .95 : 1.1), z], .03, PLAIN, '#6d7173', 5); }
    if (!lo) for (let i = 0; i < n; i++) { const r = bitsAt(seed + 3, i), x = x0 + (i + 1) * bw - .4, z = fm + 1.9; if (i === n - 1 || r < .12) continue; if (r < .42) { for (const t of [-1, .9]) K.box(x + t, deck, z, .1, .1, .95, PLAIN, '#7c623b'); for (let l = 0; l < 3; l++) for (let k = 0; k < 4 - l; k++) K.rod([x - 1.5, deck + .2 + l * .17, z - .3 + k * .2 + l * .1], [x + 1.5, deck + .2 + l * .17, z - .3 + k * .2 + l * .1], .095, PLAIN, k % 2 ? '#a2512c' : '#b05f35', 7); } // pipes
        else if (r < .72) { for (let l = 0; l < 3; l++) { K.box(x, deck + .08 + l * .36, z, 2.6, .27, .9, PLAIN, ['#c2a068', '#b8945c', '#caa972'][l]); for (const t of [-.8, .8]) K.box(x + t, deck + l * .36, z, .1, .09, .95, PLAIN, '#7c623b'); } } // timber
        else for (const s of [-.65, .65]) { palletK(K, x + s, deck, z); for (let l = 0; l < 4; l++) K.box(x + s, deck + .13 + l * .2, z, 1.05 - (l % 2) * .06, .19, .92, PLAIN, l % 2 ? '#d9d5c6' : '#cfcab9'); } } // sacks
    if (!lo) { pipe(BK, -x1 + .6, E); pipe(FR, x0 + bw * n - .75, 4.4, '#3b3d3d', .1); K.rod([x0 + bw * .5, E + rise, -f * .3], [x0 + bw * .5, E + rise + 3.4, -f * .3], .035, PLAIN, '#6d7174', 5); }
    if (an) { const b = w / 2, a = x1, H = 3.4, F = face(0, fa, 0, 1), Bk = face(0, -f + 1.5, 0, -1), S = face(b, 0, 1, 0, 5), m = (a + b) / 2, ws1 = [a + .45, a + 1.45, 1.75, 2.5], dr = [a + 1.95, a + 2.85, .1, 2.2], dd = [b - 2.75, b - .65, .1, 2.45]; skin(F, a, b, 0, H, [ws1, dr, dd], BLOCKW); pane(F, ws1, BLOCKW, { cols: 2, rows: 1 }); for (const h of [dr, dd]) { if (!lo) cheeks(F, h, 0, .1, BLOCKW); flat(K, F, ...h, lo ? .02 : -.08, PLAIN, BLUE); if (!lo) { if (h === dd) { flat(K, F, (h[0] + h[1]) / 2 - .012, (h[0] + h[1]) / 2 + .012, h[2], h[3], -.07, PLAIN, '#123a72'); for (let k = 0; k < 6; k++) flat(K, F, h[0] + .15 + k * .31, h[0] + .38 + k * .31, 1.95, 2.25, -.07, PLAIN, '#dfe5e6'); } bar(K, F, (h[0] + h[1]) / 2 + .12, (h[0] + h[1]) / 2 + .17, 1, 1.25, -.08, 0, PLAIN, '#c9ccce'); } }
      K.box((dd[0] + dd[1]) / 2, 0, fa + .3, 2.6, .1, .6, CONC); skin(Bk, -b, -a, 0, H, [], BLOCKW); const wn = [-fa + 1.6, -fa + 2.9, 1.3, 2.4]; skin(S, -fa, f - 1.5, 0, H, [wn], BLOCKW); pane(S, wn, BLOCKW, { cols: 2, rows: 2 }); const zc = (fa - f + 1.5) / 2; K.box(m + .08, H, zc, b - a + .2, .22, fa + f - 1.5 + .3, PLAIN, '#cfccc2'); if (!lo) { K.box(m, H + .22, zc, .9, .5, .9, PLAIN, GALV); pipe(F, b - .25, H, '#3b3d3d'); } }
    return K.build();
  };
  const drawDocks = () => { for (const e of docks) { const q = e.ob.dock; both(lo => [longShed, quay, transit][q.style](lo, q), [e], q.big ? 210 : 120); } };
  const LEFTOFF = 'if(aK.y>949.5){ if(mod(floor(iS.x/(mod(floor(aK.y-949.5),2.)>.5?2.:1.)),2.)>.5)transformed=vec3(0.); } else if(aK.y>899.5){ float o=aK.y-900.,wh=mod(o,10.); float v=fract(sin(vI.y*12.9898+o*4.137+1.7)*437.585); if(v>(wh<.5?.5:wh<1.5?.14:wh<2.5?.22:wh<3.5?.24:.62))transformed=vec3(0.); }'; // the odds of an aerial, an alarm, a loft window, a dish and each spare chimney pot
  const ROLLED = 'if(aK.x>32.5&&aK.x<33.5&&floor(aK.y)!=90.){ float hh=fract(aK.y)*20.,r=fract(sin(iS.y*12.9898+floor(aK.y)*4.137)*437.585),up=r<.3?0.:r<.75?.9:.25+(r-.75)*1.6; transformed.y=mix(up*(hh-.34),hh,uv.y/hh); } '; // how far up each warehouse shutter is
  const m = lam();
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, { uN: U.night, uTop: U.top, uHor: U.hor, uSD: U.sunDir, uSC: U.sunCol });
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
attribute vec3 iS; attribute vec2 aK; varying vec3 vW,vQ,vNw; varying vec2 vU; flat varying vec2 vK; flat varying vec3 vI,vB; flat varying float vHf; flat varying float vSu;`).replace('#include <color_vertex>', `vColor=color;
#ifdef USE_INSTANCING_COLOR
vB=instanceColor.xyz;
#else
vB=vec3(.4,.15,.07);
#endif`).replace('#include <begin_vertex>', `#include <begin_vertex>
vU=uv; vK=aK; vI=iS; vHf=position.x>0.?1.:0.; if(iS.y>999.5){vHf=floor(iS.y/1000.)-1.;vI.y=mod(iS.y,1000.);} vQ=position; vW=(instanceMatrix*vec4(position,1.)).xyz; vNw=normalize(mat3(instanceMatrix)*normal);
vSu=iS.z<-.5?(abs(normal.x)>.7?length(instanceMatrix[2].xyz):length(instanceMatrix[0].xyz)):1.;
` + ROLLED + 'if(aK.x>32.5&&aK.x<33.5)vU.y=transformed.y; ' + LEFTOFF);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
varying vec3 vW,vQ,vNw; varying vec2 vU; flat varying vec2 vK; flat varying vec3 vI,vB; flat varying float vHf; flat varying float vSu; uniform float uN; uniform vec3 uTop,uHor,uSD,uSC;
float h1(vec2 p){p=fract(p*vec2(.1031,.1030)+vI.y*.0137);p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x*7.13);}
vec3 hx(float c){return pow(vec3(floor(c/65536.),mod(floor(c/256.),256.),mod(c,256.))/255.,vec3(2.2));}
float pk(float d,float n){return mod(floor(vI.y/d),n);}
vec3 brick(vec3 c,vec2 u){vec2 b=vec2(u.x*4.44+.5*mod(floor(u.y*13.33),2.),u.y*13.33),w=fwidth(vec2(u.x*4.44,u.y*13.33)),f=fract(b);float r=h1(floor(b)),q=h1(floor(b)+7.3),m=1.-smoothstep(.03,.03+w.x+.02,min(f.x,1.-f.x))*smoothstep(.09,.09+w.y+.03,min(f.y,1.-f.y)),k=1.-smoothstep(.3,.9,max(w.x,w.y));
vec3 o=c*(1.+(r-.5)*.5);o=mix(o,c*vec3(.55,.45,.5),step(.86,q)*.8);o=mix(o,c*vec3(1.25,1.2,.95),step(q,.14)*.7);o=mix(o,vec3(.42,.36,.29),m*.5);return mix(c*.97+vec3(.03,.026,.02),o,k);}
float ns(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h1(i),h1(i+vec2(1.,0.)),f.x),mix(h1(i+vec2(0.,1.)),h1(i+1.),f.x),f.y); }
vec3 terr(vec3 c,vec2 u){vec2 g=vec2(u.x*4.44,u.y*13.33),w=fwidth(g);g.x+=.5*mod(floor(g.y),2.);vec2 f=fract(g);float r=h1(floor(g)),q=h1(floor(g)+7.3),q2=h1(floor(g)+19.1),m=1.-smoothstep(.03,.03+w.x+.02,min(f.x,1.-f.x))*smoothstep(.08,.08+w.y+.03,min(f.y,1.-f.y)),k=1.-smoothstep(.3,.9,max(w.x,w.y));
vec3 o=c*(1.+(r-.5)*.55); o=mix(o,vec3(.50,.27,.15),step(q,.16)*.75); o=mix(o,c*vec3(.42,.36,.42),step(.86,q)*.85); o=mix(o,c*vec3(1.35,1.05,.8),step(q2,.18)*.6);
float pl=1.-smoothstep(.55,1.05,u.y); vec3 dk=mix(vec3(.05,.035,.032),vec3(.12,.06,.045),r); o=mix(o,dk,step(q2,pl*.85)*.85); vec3 a=mix(c*.98+vec3(.012,.01,.006),vec3(.085,.05,.042),pl*.55); o=mix(o,vec3(.36,.29,.22),m*.55*(1.-pl*.4)); return mix(a,o,k);}`)
    .replace('#include <color_fragment>', `#include <color_fragment>
vec3 glow=vec3(0.); int kd=int(vK.x+.5); vec3 col=diffuseColor.rgb;
float tr=pk(1.+6.*vHf,7.); vec3 trim=tr<3.5?vec3(.84,.85,.83):tr<5.5?vec3(.055,.02,.014):vec3(.74,.66,.47);
bool wk=vI.z<-29e7,hd=vI.z<-10e7&&!wk,od=vI.z<-8e7&&!hd&&!wk,bd=vI.z<-6e7&&!od&&!hd&&!wk,sd=vI.z<-4e7&&!bd&&!od&&!hd&&!wk,td=vI.z<-2e7&&!sd&&!bd&&!od&&!hd&&!wk,tc=vI.z<-.5&&!td&&!sd&&!bd&&!od&&!hd&&!wk; float ws=floor((-vI.z-29e7)/2e7),wt=pk(5.,5.); float hs=floor((-vI.z-10e7)/2e7); if(sd)trim=vec3(.82,.82,.78); if(bd||od)trim=vec3(.84,.84,.81); if(hd)trim=hs>5.5?vec3(.03,.031,.033):hs>4.5?vec3(.15,.18,.215):hs>3.5?vec3(.40,.42,.43):hs<.5?vec3(.50,.52,.53):hs<1.5?vec3(.84,.84,.81):hs<2.5?vec3(.035,.032,.03):vec3(.74,.72,.66); if(tc)trim=tr<5.5?vec3(.84,.85,.83):tr<6.2?vec3(.74,.66,.47):vec3(.055,.02,.014); if(wk)trim=ws<.5||ws>2.5?vec3(.80,.80,.76):ws<1.5?(wt<2.?vec3(.66,.61,.48):wt<4.?vec3(.78,.78,.74):vec3(.05,.13,.09)):(wt<2.?vec3(.03,.075,.33):wt<3.?vec3(.025,.15,.09):wt<4.?vec3(.22,.025,.03):vec3(.76,.76,.72)); float dr0=pk(3.+8.*vHf,6.);
if(wk&&(kd==7||kd>=31)){ // the warehouses (works.js)
 vec2 q=vec2(vU.x*vSu,vU.y); float n=ns(q*1.1+vI.y),n2=ns(q*vec2(2.6,.35)+17.),pd=pk(7.,8.); vec3 paint=pd<4.?vec3(.27,.05,.032):pd<5.?vec3(.035,.07,.19):pd<6.?vec3(.035,.11,.07):pd<7.?vec3(.15,.03,.03):vec3(.23,.215,.19); vec3 wb=ws<.5?vB*vec3(.80,.75,.62):ws<1.5?vB*vec3(.80,.66,.62):vB*vec3(.88,.80,.76);
 vec2 bg=vec2(q.x*4.44+.5*mod(floor(q.y*13.33),2.),q.y*13.33),bw=fwidth(vec2(q.x*4.44,q.y*13.33)),bf=fract(bg); float bk=1.-smoothstep(.3,.9,max(bw.x,bw.y)),mo=1.-smoothstep(.03,.05+bw.x,min(bf.x,1.-bf.x))*smoothstep(.08,.12+bw.y,min(bf.y,1.-bf.y));
 if(kd==7||(kd==36&&pk(3.,5.)>1.5)){ float r=h1(floor(bg)+3.1); col=brick(wb,q); col=mix(col,vec3(.085,.055,.06),bk*step(ws>1.5?.74:.86,r)*.6); col=mix(col,wb*vec3(1.35,1.2,1.),bk*step(r,.12)*.5); col*=.86+.26*n; col*=1.-.16*smoothstep(.55,.95,n2); }
 else if(kd==32||kd==36){ col=paint*(.9+.2*n)*(1.-.34*bk*mo)*(1.+bk*(h1(floor(bg))-.5)*.12); col*=1.-.14*smoothstep(.55,.95,n2); }
 else if(kd==31){ col=wb*(.93+.1*n); float g=h1(floor(q*40.)),k=1.-smoothstep(.3,1.,fwidth(q.x)*40.); col*=1.+k*(g-.5)*.07; col*=1.-.13*smoothstep(.6,.95,n2); }
 else if(kd==33){ float c=ws>2.5?0.:pk(4.+3.*floor(vK.y),7.),l=fract(vU.y/.1),w=fwidth(vU.y/.1),k=1.-smoothstep(.3,.9,w); vec3 b=c<3.?vec3(.36,.38,.39):c<4.?vec3(.03,.16,.12):c<5.?vec3(.04,.09,.25):c<6.?vec3(.23,.035,.03):vec3(.55,.53,.45); col=b*(.92+.12*n)*mix(.86,.62+.5*sin(l*3.1416),k); }
 else if(kd==34){ float l=fract(vU.x/.15),w=fwidth(vU.x/.15),k=1.-smoothstep(.25,.8,w),s=fract(vU.y/2.1),ws2=fwidth(vU.y/2.1); col=hx(vI.x)*(.88+.2*n)*mix(.86,.66+.42*(.5+.5*cos(l*6.2832)),k); col*=1.-.3*(1.-smoothstep(.008,.02+ws2,s))*(1.-smoothstep(.1,.4,ws2)); col=mix(col,vec3(.13,.135,.07),smoothstep(.62,.9,ns(vU*.9+vI.y))*.35);
  float sx=fract(vU.x/3.6+.5),rl=step(abs(sx-.5),.13)*step(.9,vU.y)*step(vU.y,4.3); vec3 V=normalize(vW-cameraPosition),Rf=reflect(V,normalize(vNw)); col=mix(col,vec3(.42,.45,.42)*(.85+.2*n),rl); glow+=rl*vec3(1.,.86,.6)*smoothstep(.3,.6,uN)*step(.45,h1(vec2(vI.y,3.)))*.3; }
 else if(kd==35){ float on=smoothstep(.3,.6,uN),wk2=step(.3,h1(vec2(vI.y,8.))),back=clamp(-vNw.y*.0+1.,0.,1.); col=vColor.rgb*.5; glow=vColor.rgb*mix(vec3(.2,.2,.195),vec3(.42,.37,.28)*mix(.08,1.,wk2),on)*(vNw.y>.5?1.25:abs(vNw.x+vNw.z)>.9?1.:.85); }
 else if(kd==38){ float l=fract(vU.x/.26),w=fwidth(vU.x/.26),k=1.-smoothstep(.25,.8,w); vec3 b=vColor.r<.99?vColor.rgb:vB; col=b*(.92+.13*n)*mix(.9,smoothstep(.0,.14,l)*(1.-smoothstep(.46,.6,l))*.3+.76,k); col=mix(col,b*vec3(.72,.66,.55),smoothstep(.62,.95,n2)*.4); if(vNw.y>.5)col=mix(col,vec3(.30,.29,.22),smoothstep(.55,.9,ns(vU*vec2(1.7,.25)+vI.y))*.4); } // the dock sheds (docks.js): ribbed metal
 else if(kd==39){ vec3 b=vec3(.40,.385,.345); if(vB.r<.43&&vB.r>vB.b*1.15)b=vec3(.36,.325,.25); float g=h1(floor(q*30.)),k=1.-smoothstep(.3,1.,fwidth(q.x)*30.); vec2 jn=vec2(q.x/2.4,q.y/1.2),jw=fwidth(jn),jf=fract(jn); col=b*(.84+.28*n)*(1.+k*(g-.5)*.1); col*=1.-.2*(1.-smoothstep(.2,.7,max(jw.x,jw.y)))*(1.-smoothstep(.004,.008+jw.x,min(jf.x,1.-jf.x))*smoothstep(.008,.014+jw.y,min(jf.y,1.-jf.y))); col*=1.-.24*smoothstep(.5,.95,n2); col*=mix(.75,1.,smoothstep(0.,.7,vQ.y+.3*n)); }
 else if(kd==41){ vec2 g=vec2(q.x/.45,q.y/.225); g.x+=.5*mod(floor(g.y),2.); vec2 w=fwidth(vec2(q.x/.45,q.y/.225)),f=fract(g); float k=1.-smoothstep(.3,.9,max(w.x,w.y)),m=1.-smoothstep(.02,.04+w.x,min(f.x,1.-f.x))*smoothstep(.04,.07+w.y,min(f.y,1.-f.y)); col=vec3(.43,.385,.29)*(.88+.2*n)*(1.+k*(h1(floor(g))-.5)*.22)*(1.-.32*k*m); col*=mix(.72,1.,smoothstep(0.,.5,vQ.y)); }
 else if(kd==42){ float l=fract(vU.y/1.0),w=fwidth(vU.y); col=vec3(.155,.135,.11)*(.8+.45*ns(vU*.7+vI.y))*(1.+(h1(floor(vU*22.))-.5)*.16*(1.-smoothstep(.3,1.,fwidth(vU.x)*22.))); col*=1.-.25*(1.-smoothstep(.02,.03+w,l))*(1.-smoothstep(.15,.5,w)); col=mix(col,vec3(.22,.21,.13),smoothstep(.62,.9,n2)*.35); }
 else { col=vec3(.75); glow=vK.y>.5?vec3(.95,.97,1.)*mix(.9,mix(.1,1.1,step(.3,h1(vec2(vI.y,8.)))),smoothstep(.3,.6,uN)):vec3(1.,.8,.5)*uN*1.4; }
 if(kd<34||kd==36){ col*=mix(.7,1.,smoothstep(0.,.55,vQ.y+.2*n)); if(vNw.y>.5)col*=.8; } }
else if(tc&&(kd==1||kd==7)){ col=terr(vB,vec2(vU.x*vSu,vU.y)); if(kd==1&&vI.z<-1.5&&abs(vHf-mod(vI.y,8.)/4.+.25)<.5){ vec3 p=hx(-vI.z-2.); float l=dot(col,vec3(.4)); col=p*(.93+.12*clamp(l*3.,0.,1.))*mix(.75,1.,smoothstep(0.,.5,vQ.y)); } if(kd==1)col*=mix(1.,.84,smoothstep(vQ.y>6.?7.6:5.,vQ.y>6.?8.4:5.8,vQ.y)); }
else if(hd&&kd==7){ col=brick(hs>2.5&&hs<3.5?mix(vB,vec3(dot(vB,vec3(.33))),.22)*vec3(.72,.8,.85):vec3(.34,.235,.14),vec2(vU.x*vSu,vU.y))*(.85+.25*ns(vU*.5+vI.y)); }
else if(kd>=20&&kd<=30){ vec2 q=vec2(vU.x*vSu,vU.y); float n=ns(q*1.7+vI.y),n2=ns(q*vec2(2.6,.4)+13.); vec3 st=hs>5.5?vec3(.60,.585,.55):hs>4.5?vec3(.62,.635,.63):hs>3.5?vB*.95:hs>2.5?vec3(.47,.42,.34):hs>1.5?vB:hs>.5?vB*vec3(.86,.75,.62):vec3(.60,.54,.42);
 if(kd==20){ col=vB*(.92+.12*n); float l=fract(vU.y/.42),w=fwidth(vU.y/.42); col*=1.-.13*(1.-smoothstep(.3,1.,w*3.))*(1.-smoothstep(.035,.045+w,l)); col*=1.-.13*smoothstep(.55,.95,n2); }
 else if(kd==21){ col=st*(.86+.2*n); col*=1.-.24*smoothstep(.55,.95,n2); }
 else if(kd==22){ float y=vU.y/.62,l=fract(y),w=fwidth(y),s=mix(smoothstep(.36-w,.36+w,l)*(1.-smoothstep(1.-w,1.,l)),.64,smoothstep(.4,1.,w)); vec3 a=brick(vB,q),b=st*(.85+.25*ns(q*3.)); col=mix(b,a,s); col*=1.-.2*smoothstep(.5,.95,n2); }
 else if(kd==23){ vec2 g=vec2(q.x/.95,vU.y/.46); g.x+=.5*mod(floor(g.y),2.); vec2 w=fwidth(vec2(q.x/.95,vU.y/.46)),f=fract(g); float k=1.-smoothstep(.2,.6,max(w.x,w.y)); col=vB*(.88+.16*n); col*=1.+k*(h1(floor(g))-.5)*.11; col*=1.-.26*k*(1.-smoothstep(.012,.02+w.x,min(f.x,1.-f.x))*smoothstep(.02,.03+w.y,min(f.y,1.-f.y))); col=mix(col,vec3(.17,.165,.16),smoothstep(.5,.95,n2)*.38); }
 else if(kd==24){ col=vB*(.93+.1*n); col*=1.-.16*smoothstep(.5,.95,n2); }
 else if(kd==26){ vec2 g=q/vec2(1.6,.85),w=fwidth(g),f=fract(g); float k=1.-smoothstep(.2,.7,max(w.x,w.y)); col=vB*(.93+.1*n)*(1.+k*(h1(floor(g))-.5)*.05); col*=1.-.3*k*(1.-smoothstep(.006,.01+w.x,min(f.x,1.-f.x))*smoothstep(.01,.015+w.y,min(f.y,1.-f.y))); col*=1.-.1*smoothstep(.5,.95,n2); }
 else if(kd==27){ vec3 V=normalize(vW-cameraPosition),N=normalize(vNw),Rf=reflect(V,N); float fr=pow(1.-abs(dot(V,N)),3.); col=vB*(.82+.12*h1(floor(vU)))*(.95+.08*n); glow=mix(uHor,uTop,smoothstep(-.05,.55,Rf.y))*(.07+fr*.45); }
 else if(kd==28){ float d=(q.x+vU.y)/.2,w=fwidth(d),l=fract(d),b=pk(5.,4.); vec3 c=b<2.?vec3(.045,.035,.21):b<3.?vec3(.025,.09,.08):vec3(.06,.065,.075); col=c*(.9+.2*n)*mix(1.,mix(.35,1.,smoothstep(.06,.12+w,l)),1.-smoothstep(.3,1.,w)); }
 else if(kd>=29){ vec2 id=floor(vU),f=fract(vU); vec3 V=normalize(vW-cameraPosition),N=normalize(normalize(vNw)+(vec3(h1(id),h1(id+7.),h1(id+13.))-.5)*.012),Rf=reflect(V,N); float fr=pow(1.-abs(dot(V,N)),3.),day=1.-uN*.94; vec3 sky=mix(uHor,uTop,smoothstep(-.05,.6,Rf.y)); sky=mix(sky,vec3(.85,.87,.9)*day,smoothstep(.45,.8,ns(Rf.xz/max(.2,Rf.y+.25)*1.7+4.))*.45);
  vec3 P=vW+Rf*(24./max(dot(Rf,N),.08)),tg=normalize(vec3(vNw.z,0.,-vNw.x)); float s=dot(P,tg),bi=floor(s/13.),hh=8.+13.*h1(vec2(bi,4.)),r=h1(vec2(bi,9.)); vec2 g=vec2(s/2.6,P.y/3.3),a=fract(g); float k=1.-smoothstep(.25,.8,max(fwidth(g.x),fwidth(g.y))),wn=k*step(.3,a.x)*step(a.x,.72)*step(.28,a.y)*step(a.y,.8); vec3 bc=r<.35?vec3(.30,.13,.09):r<.7?vec3(.36,.34,.30):vec3(.19,.20,.21); bc=mix(bc,vec3(.05,.065,.075),wn)*day+vec3(1.,.7,.4)*wn*uN*.35*step(.5,h1(floor(g))); if(P.y<0.)bc=vec3(.19,.195,.2)*day; // the street opposite, made up, but it moves properly as you walk by
  float on=smoothstep(.3,.6,uN)*step(.5,h1(floor(vU/vec2(3.,2.))+vI.y))*step(0.,vU.y)*mix(.35,1.,fract(vU.y*.5))*(.8+.2*h1(id+3.)),dt=step(.5,fract(vU.y*.5))*(1.-smoothstep(.022,.04,length(f-vec2(.5,.78))))*(1.-smoothstep(.02,.08,fwidth(vU.x))); 
  float fl=vU.y*.5,l=fract(fl),wl=fwidth(fl),lob=step(199.,vU.y),top=step(99.,vU.y)*(1.-lob),sp=0.,bn=0.; if(kd==30){ vec2 pn=vec2(id.x,floor(fl)); sp=(1.-smoothstep(.24-wl,.24+wl,l))*(1.-lob)*(1.-top); bn=step(h1(pn+51.),.2)*step(1.-(.2+.8*h1(pn+3.)),(l-.24)/.76)*(1.-sp)*(1.-lob)*(1.-top); on=mix(on*(1.-sp)*(1.-top)*(1.-bn*.35),smoothstep(.3,.6,uN)*step(0.,vU.y),lob); dt*=.45*(1.-bn)*(1.-sp)*(1.-top)*step(0.,vU.y); }
  col=vB*.05; glow=mix(sky,bc,step(P.y,hh))*mix(vB*4.,vec3(1.),.3)*(.5+fr*.45)*(1.-on*.5)+uSC*pow(max(dot(Rf,uSD),0.),260.)*4.+on*vec3(1.,.8,.54)*.36*mix(vec3(1.),vB*4.,.3)+dt*vec3(.8,.78,.7)*(.25+.5*on);
  if(kd==30){ glow=mix(glow,vec3(dot(glow,vec3(.3,.5,.2)))*vec3(.92,1.04,1.06),.5*(1.-on)); glow*=1.-.3*sp-.45*bn; col=mix(col,vec3(.09,.18,.19),sp); col=mix(col,vec3(.20,.29,.29),bn); if(lob>.5){ col=vec3(.10,.085,.065); glow*=.8; } // tower glass: a green strip at each floor, and blinds down here and there
   if(vU.y<0.){ float lv=fract(vU.y*16.),q1=1.-smoothstep(.2,.8,fwidth(vU.y)*16.); col=vec3(.03,.029,.027)*mix(1.,.5+smoothstep(.1,.7,lv),q1); glow*=.05; }
   float wx=fwidth(vU.x),lx=(1.-smoothstep(.022,.022+wx,min(f.x,1.-f.x)))*(1.-smoothstep(.25,.9,wx)),dy=min(l,1.-l); dy=lob>.5?min(dy,abs(l-.62)):min(dy,min(abs(l-.24),abs(l-.8))); float ly=vU.y<0.?0.:(1.-smoothstep(.009,.009+wl,dy))*(1.-smoothstep(.12,.4,wl)),ln=max(lx,ly); glow*=1.-.85*ln; col=mix(col,vec3(.045,.05,.053),ln); } }
 else { vec3 V=normalize(vW-cameraPosition),N=normalize(vNw),Rf=reflect(V,N); float fr=pow(1.-abs(dot(V,N)),3.); col=vec3(.012,.012,.014)*(1.+.8*h1(floor(q*40.))); vec2 g=q/vec2(1.6,1.15),w=fwidth(g),f=fract(g); col+=.03*(1.-smoothstep(.2,.7,max(w.x,w.y)))*(1.-smoothstep(.004,.006+w.x,min(f.x,1.-f.x))*smoothstep(.006,.008+w.y,min(f.y,1.-f.y))); glow=mix(uHor,uTop,smoothstep(-.05,.55,Rf.y))*(.05+fr*.4); }
 bool dull=kd<25||kd==26||kd==28; if(dull&&vNw.y>.5)col=mix(col*.75,vec3(.2,.195,.18),.4); if(dull)col*=mix(.74,1.,smoothstep(0.,.7,vQ.y)); }
else if((od&&kd==7)||kd==18){ vec2 q=vec2(vU.x*vSu,vU.y),b=vec2(q.x*4.44+.5*mod(floor(q.y*13.33),2.),q.y*13.33); float k=1.-smoothstep(.3,.9,max(fwidth(q.x)*4.44,fwidth(q.y)*13.33)),r=h1(floor(b)+3.1); vec3 c=kd==18?mix(vB*vec3(.44,.34,.36),vec3(.13,.045,.035),.45):vB; col=brick(c,q); if(kd==7){ col=mix(col,c*vec3(1.3,1.25,1.05),k*step(.72,r)*.45); col=mix(col,c*vec3(.5,.42,.42),k*step(r,.1)*.5); }
 else { float y=fract(q.y/.375),w=fwidth(q.y/.375); col*=1.-.55*(1.-smoothstep(.3,1.,w*2.))*(1.-smoothstep(.09,.1+w,y)); col*=1.-.06*smoothstep(.3,1.,w*2.); } col*=.92+.16*ns(q*.6+vI.y); col*=mix(.72,1.,smoothstep(0.,.6,vQ.y)); }
else if(kd==19){ vec2 q=vec2(vU.x*vSu,vU.y); float n=ns(q*2.3+vI.y); col=vec3(.56,.50,.39)*(.88+.2*n); col*=1.-.22*smoothstep(.55,.9,ns(q*vec2(3.,.5)+17.)); col*=mix(.7,1.,smoothstep(0.,.4,vQ.y)); if(vQ.y>5.)col=mix(col,vec3(.36,.35,.32),.65); }
else if(bd&&kd==7){ vec2 q=vec2(vU.x*vSu,vU.y),b=vec2(q.x*4.44+.5*mod(floor(q.y*13.33),2.),q.y*13.33); float k=1.-smoothstep(.3,.9,max(fwidth(q.x)*4.44,fwidth(q.y)*13.33)),r=h1(floor(b)+3.1); col=brick(vB,q); col=mix(col,vec3(.105,.062,.066),k*step(.8,r)*.62); col=mix(col,vec3(.40,.25,.185),k*step(r,.11)*.5); col=mix(col,vec3(.15,.085,.075),(1.-k)*.22); col*=.9+.2*ns(q*.8+vI.y); col*=mix(.66,1.,smoothstep(0.,.7,vQ.y)); }
else if(kd==17){ vec2 q=vec2(vU.x*vSu,vU.y); float n2=ns(q*3.1+vI.y); vec3 c=mix(vec3(.37,.098,.046),vB,.25); col=c*(.86+.26*n2); vec2 g=q/vec2(.46,.3),w=fwidth(g),f=fract(g); float k=1.-smoothstep(.2,.7,max(w.x,w.y)); col*=1.-.3*k*(1.-smoothstep(.015,.02+w.x,min(f.x,1.-f.x))); col*=1.+k*(h1(floor(g))-.5)*.14; col*=1.-.3*smoothstep(.5,.9,ns(q*vec2(3.2,.6)+23.)); col*=mix(.62,1.,smoothstep(0.,.6,vQ.y)); if(vNw.y>.5)col=mix(col*.6,vec3(.11,.095,.075),.45); }
else if((tc||bd||hd||wk)&&kd==2){ vec2 g=vec2(vU.x*vSu*3.6,vU.y*4.8); g.x+=.5*mod(floor(g.y),2.); vec2 w=fwidth(vec2(vU.x*vSu*3.6,vU.y*4.8)),f=fract(g),id=floor(g); float k=1.-smoothstep(.3,.9,max(w.x,w.y)),r=h1(id); vec3 c=hx(hd?4869461.:vI.x); c=mix(c,vHf>.5?c*vec3(1.18,1.05,.92):c*vec3(.9,.95,1.02),.8)*.8; col=c*(1.+k*(r-.5)*.34); col*=mix(1.,mix(.55,1.,smoothstep(0.,.14,f.y))*mix(.7,1.,smoothstep(0.,.04+w.x,min(f.x,1.-f.x))),k); col=mix(col,vec3(.30,.27,.16),k*step(.9,h1(id+31.))*.06); }
else if(sd&&kd==7){ col=brick(vec3(.30,.115,.07),vU); }
else if(kd==15||kd==16){ vec2 q=vec2(vU.x*vSu,vU.y),s1=q*.9+vI.y*.37,s2=q*2.7+9.; float n1=ns(s1),n2=ns(s2); vec3 grey=vec3(dot(vB,vec3(.36)))*vec3(1.02,.97,.88);
 if(kd==15){ float row=floor(q.y/.135),hr=h1(vec2(row,3.)),cw=.24+.26*hr; vec2 g=vec2(q.x/cw+hr*7.,q.y/.135),w=fwidth(vec2(q.x/cw,q.y/.135)),f=fract(g); float id=floor(g.x),r=h1(vec2(id,row)),r2=h1(vec2(id+17.,row)),k=1.-smoothstep(.3,.9,max(w.x,w.y)),m=1.-smoothstep(.02,.05+w.x,min(f.x,1.-f.x))*smoothstep(.04,.13+w.y,min(f.y,1.-f.y));
  vec3 bs=mix(vB*vec3(.97,.87,.8),grey,.12),o=bs*(1.+k*(r-.5)*.36); o=mix(o,bs*vec3(1.16,1.02,.84),k*step(r2,.2)*.6); o=mix(o,grey*.85,k*step(.84,r2)*.7); o*=1.+k*(h1(floor(q*31.))-.5)*.16; col=mix(o,bs*.66,k*m*.55)*(1.-.1*(1.-k)); }
 else { col=mix(vB,vec3(.62,.55,.42),.5)*(.94+.12*n2); }
 col=mix(col,grey*.92,smoothstep(.5,.85,n1)*.55); col*=1.-.25*smoothstep(.55,.9,ns(s1*vec2(2.6,.5)+31.)); col*=mix(.66,1.,smoothstep(0.,.55,vQ.y+.25*n2)); if(kd==16&&vNw.y>.4)col=mix(col*.62,vec3(.12,.125,.04),smoothstep(.45,.8,n2)*.6); }
else if(sd&&kd==2){ float yy=vU.y*(5.4-.0*vU.y); vec2 g=vec2(vU.x*vSu*3.1,yy*(1.+.045*vU.y)); float rw=floor(g.y); g.x=g.x*(.8+.5*h1(vec2(rw,7.)))+h1(vec2(rw,2.))*5.; vec2 w=vec2(fwidth(vU.x*vSu)*3.1,fwidth(vU.y)*7.),f=fract(g),id=floor(g); float k=1.-smoothstep(.3,.9,max(w.x,w.y)),r=h1(id),r2=h1(id+31.); vec3 c=vec3(.062,.056,.05); col=c*(1.+k*(r-.5)*.8); col*=mix(.8,mix(.42,1.1,smoothstep(0.,.22,f.y))*mix(.65,1.,smoothstep(0.,.05+w.x,min(f.x,1.-f.x))),k);
 vec2 p=vec2(vU.x*vSu,vU.y); float li=smoothstep(.72,.8,ns(p*vec2(7.,17.)+vI.y))*step(.45,r2); col=mix(col,vec3(.24,.23,.2),li*(.15+.5*k)); float ms=ns(p*1.1+vI.y*.7)*.7+li*.0+r*.12*k+.12+.035*vU.y; col=mix(col,vec3(.075,.08,.018),smoothstep(.68,.95,ms)*.75); }
else if(td&&kd==7){ col=brick(vec3(.36,.13,.075),vU); }
else if(td&&kd==2){ vec2 g=vec2(vU.x*5.6,vU.y*7.2); g.x+=.5*mod(floor(g.y),2.); vec2 w=fwidth(vec2(vU.x*5.6,vU.y*7.2)),f=fract(g),id=floor(g); float k=1.-smoothstep(.3,.9,max(w.x,w.y)),r=h1(id),r2=h1(id+31.); vec3 c=mix(hx(vI.x),vec3(.115,.078,.058),.76); col=c*(1.+k*(r-.5)*.7); col=mix(col,vec3(.05,.042,.038),k*step(.84,r2)*.6); col=mix(col,vec3(.22,.115,.07),k*step(r2,.12)*.45); col*=mix(.8,mix(.5,1.,smoothstep(0.,.2,f.y))*mix(.72,1.,smoothstep(0.,.05+w.x,min(f.x,1.-f.x))),k); }
else if(kd==13){ float o=pk(1.,10.),k=1.-smoothstep(.25,.8,fwidth(vU.x)*60.),b=h1(vec2(floor(vU.x/3.7),5.)); vec3 c=o<6.?vec3(.088,.074,.064):o<8.?vec3(.026,.024,.023):vec3(.085,.05,.032); float g=h1(floor(vec2(vU.x*60.,vU.y*1.7)))+h1(floor(vec2(vU.x*24.,vU.y*.8+9.))); col=c*(.8+.45*b)*(1.+k*(g-1.)*.55); col*=1.-.55*k*step(.93,h1(floor(vec2(vU.x*42.,vU.y*.9+3.)))); }
else if(kd==14){ vec2 q=vU*1.3,i=floor(q),f=fract(q); f=f*f*(3.-2.*f); float n=mix(mix(h1(i),h1(i+vec2(1.,0.)),f.x),mix(h1(i+vec2(0.,1.)),h1(i+1.),f.x),f.y); col=vB*(.9+.1*n); col*=mix(.7,1.,smoothstep(.1,.7,vQ.y)); }
else if(kd==12){ float sp=pk(1.+4.*vHf,8.); vec3 buff=vec3(.62,.50,.33); col=sp<4.?buff:sp<6.5?vec3(.80,.79,.74):dr0<.5||dr0>4.5?vec3(.15,.016,.028):dr0<1.5?vec3(.03,.05,.13):vec3(.05,.052,.055); if(sp<4.)col*=.93+.14*h1(floor(vU*vec2(9.,9.))); col*=mix(.75,1.,smoothstep(0.,.25,vQ.y)); }
else if(kd==1||kd==7){ col=brick(vB,vU); if(kd==1&&vI.z>.5&&vQ.y>2.72){ vec3 r=hx(vI.z); float g=h1(floor(vU*38.)),k=1.-smoothstep(.3,1.,fwidth(vU.x)*38.); col=r*(.95+k*(g-.5)*.16); col*=mix(.8,1.,smoothstep(2.72,2.8,vQ.y)); }
  if(kd==1||vQ.y<1.2)col*=mix(.7,1.,smoothstep(0.,.55,vQ.y)); if(kd==1)col*=mix(1.,.86,smoothstep(4.9,5.5,vQ.y)); }
else if(kd==2){ vec2 g=vec2(vU.x*3.3,vU.y*3.1),w=fwidth(g),f=fract(g),id=floor(g); float k=1.-smoothstep(.25,.8,max(w.x,w.y)),r=h1(id); vec3 c=hx(vI.x); col=c*(1.+k*(r-.5)*.34); float low=smoothstep(0.,.16,f.y),roll=.5+.5*cos((f.x-.5)*6.2832); col*=mix(1.,mix(.5,1.,low)*mix(.78,1.1,roll),k); float ln=.5+.5*sin(vU.x*1.7+vI.y)*sin(vU.y*2.3+vU.x*.6); col=mix(col,vec3(.36,.36,.24),k*step(.8,h1(id+31.))*ln*.13); col*=1.-.08*(1.-k); }
else if(kd==8){ vec2 g=vec2(vU.x*6.2,vU.y*8.6); g.x+=.5*mod(floor(g.y),2.); vec2 w=fwidth(vec2(vU.x*6.2,vU.y*8.6)),f=fract(g); float k=1.-smoothstep(.3,.9,max(w.x,w.y)),r=h1(floor(g)); vec3 c=mix(vec3(.40,.115,.06),hx(vI.x),.25); col=c*(1.+k*(r-.5)*.5); col*=mix(1.,smoothstep(0.,.05+w.x,min(f.x,1.-f.x))*.35+.65,k)*mix(.92,mix(.5,1.,smoothstep(0.,.2,f.y)),k); }
else if(kd==11){ vec2 g=vU*34.,ip=floor(g),fp=fract(g); float w=max(fwidth(g.x),fwidth(g.y)),k=1.-smoothstep(.3,1.2,w),n=0.; if(k>.01){ float d1=9.,d2=9.,id=0.; for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){ vec2 o=vec2(float(i),float(j)),c=ip+o; vec2 q=o+.15+.7*vec2(h1(c),h1(c+19.7))-fp; float d=dot(q,q); if(d<d1){d2=d1;d1=d;id=h1(c+41.3);}else if(d<d2)d2=d; } n=(id-.5)*.34-.3*(1.-smoothstep(.02,.3,sqrt(d2)-sqrt(d1)))+.07; } // loose pebbles
 col=hx(vI.z)*(.95+k*n); col*=mix(.86,1.,smoothstep(2.74,2.95,vQ.y))*mix(1.,.92,smoothstep(4.9,5.5,vQ.y)); }
else if(kd==5) col=trim*(.93+.07*vColor.r);
else if(kd==6){ float d=pk(3.+8.*vHf,6.); col=d<.5?vec3(.06,.007,.009):d<1.5?vec3(.012,.03,.1):d<2.5?vec3(.014,.07,.035):d<3.5?vec3(.72,.73,.71):d<4.5?vec3(.02,.02,.022):vec3(.2,.012,.01); if(sd&&d<.5)col=vec3(.17,.155,.115); if(tc&&d<.5)col=vec3(.115,.012,.014); if(tc&&d>4.5)col=vec3(.26,.014,.012); if(wk&&ws>1.5)col=trim*.9; if(vNw.y>.5)col*=1.2; }
else if(kd==10){ vec2 g=vec2(vU.x/.55,vU.y/.6),w=fwidth(g),f=fract(g); float k=1.-smoothstep(.3,.9,max(w.x,w.y)); col=vec3(.43,.41,.37)*(1.+(h1(floor(g))-.5)*.2)*(1.-.4*k*(1.-smoothstep(.02,.02+w.x,min(f.x,1.-f.x))*smoothstep(.02,.02+w.y,min(f.y,1.-f.y)))); }
else if(kd==9){ float g=h1(floor(vU*17.)),g2=h1(floor(vU*7.)+3.),k=1.-smoothstep(.3,1.,fwidth(vU.x)*17.); col=(vColor.r<.99?vColor.rgb:vB)*(.82+k*(g-.5)*.75+(g2-.5)*.3)*mix(.55,1.1,smoothstep(0.,1.,vQ.y)); }
else if(kd==3||kd==4){
  float id=floor(vK.y+.0001),wd=(vK.y-id)*20.; if(id>951.5){id=861.+mod(floor(vI.y),7.);wd=2.5;} else if(id>949.){id=200.+floor(vQ.y/2.4)*9.+floor(vQ.z/2.8+.5)+4.+step(0.,vQ.x)*150.;wd=1.04;} else if(id>899.){id=60.+step(0.,vQ.x);wd=.92;} float r=h1(vec2(id,3.)),r2=h1(vec2(9.,id)),x=vU.x/wd,e=min(x,1.-x); vec3 V=normalize(vW-cameraPosition),N=normalize(vNw),Rf=reflect(V,N); float fr=pow(1.-abs(dot(V,N)),3.);
  vec3 sky=mix(uHor,uTop,smoothstep(-.05,.55,Rf.y)); sky=mix(sky,vec3(.16,.17,.19)*(1.-uN*.8),smoothstep(.02,-.12,Rf.y)*.7);
  float drawn=smoothstep(.55,.75,uN)*step(.4,r2),cw=mix(.13+.1*r,.52,drawn),far=smoothstep(.02,.12,fwidth(vU.x)); float cur=(1.-smoothstep(cw-.01,cw+.01,e))*step(.12,r)*step(id,800.); float fold=.78+.22*mix(sin(vU.x*46.+sin(vU.y*3.)*.8),0.,far);
  vec3 cc=r2<.45?vec3(.72,.69,.6):r2<.65?vec3(.55,.42,.32):r2<.8?vec3(.3,.4,.38):vec3(.56,.3,.27); float net=step(.58,h1(vec2(id,17.)))*(1.-cur)*step(id,800.); if(od||(hd&&(hs<.5||hs>1.5&&hs<2.5||hs>3.5&&hs<4.5)&&id<800.)){ cur=step(hs>3.5?.78:.4,r)*(r>(hs>3.5?.93:.75)?1.:smoothstep(0.,.02,x-.55*r2)); fold=mix(.72+.28*step(.22,fract(vU.x*11.)),.94,far); cc=vec3(.66,.67,.63); net=0.; } if(wk){ cur=step(.86,r)*smoothstep(0.,.02,x-.5*r2); net=0.; cc=vec3(.62,.62,.57); fold=.95; } vec3 room=vec3(.028,.03,.032); if(wk)room=mix(vec3(.05,.052,.05),vec3(.11,.1,.085),r2)*(1.+.6*smoothstep(.4,1.,vU.y)); room=mix(room,vec3(.5,.5,.48)*(.95+.05*mix(sin(vU.x*70.),0.,far)),net*.34); room=mix(room,cc*fold*.62,cur);
  float gd=0.; vec3 gc=vec3(1.); if(id>800.){ vec2 q=vec2(vU.x*3.4,vU.y*2.6); float g=h1(floor(q)+id),kk=1.-smoothstep(.2,.6,fwidth(q.x)); vec2 fq=fract(q); gd=kk*step(.3,g)*step(fq.y,.45+.45*fract(g*13.))*step(abs(fq.x-.5),.3+.17*fract(g*7.)); gc=mix(vec3(.3,.2,.12),.2+.16*cos(g*40.+vec3(0.,.9,2.2)),.6); room=mix(room,gc*.35,gd); float sh=kk*step(fq.y,.07); room=mix(room,vec3(.05,.032,.02),sh); gc=mix(gc,vec3(.12,.07,.04),sh); gd=max(gd,sh); } float on=smoothstep(r*.8,r*.8+.15,uN)*step(.4,h1(vec2(id,29.))); if(id>800.)on=smoothstep(.3,.6,uN); vec3 warm=mix(vec3(1.,.62,.3),vec3(1.,.78,.52),r2); float ld=0.; if(td&&kd==4){ vec2 q=pk(7.,3.)<1.?vec2(vU.x*4.2+vU.y*2.9,vU.x*4.2-vU.y*2.9):vec2(vU.x*6.,vU.y*4.2),w=fwidth(q),f=abs(fract(q)-.5); ld=(1.-smoothstep(.03,.03+max(w.x,w.y),.5-max(f.x,f.y)))*(1.-smoothstep(.3,.8,max(w.x,w.y))); } else if(kd==4&&pk(5.+4.*vHf,2.)<.5){ vec2 q=vec2(vU.x*7.5+vU.y*5.,vU.x*7.5-vU.y*5.),w=fwidth(q),f=abs(fract(q)-.5); ld=(1.-smoothstep(.035,.035+max(w.x,w.y),.5-max(f.x,f.y)))*(1.-smoothstep(.3,.8,max(w.x,w.y))); }
  col=mix(room,vec3(.05),ld*.8)*(1.-on*.5); glow=(sky*(.2+fr*.65)*(1.-on*.6)+uSC*pow(max(dot(Rf,uSD),0.),260.)*5.)*(1.-ld*.6)+on*warm*(1.-ld*.8)*mix(mix(vec3(.62),gc*1.1,gd),cc*fold*.75,cur)*(.75+.25*(1.-net)); }
diffuseColor.rgb=col;`).replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=glow;');
  }; m.customProgramCacheKey = () => 'semi';
  { const dm = m.userData.shade = new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking }); dm.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 iS; attribute vec2 aK;').replace('#include <begin_vertex>', '#include <begin_vertex>\n' + ROLLED + LEFTOFF.replace('vI.y', '(iS.y>999.5?mod(iS.y,1000.):iS.y)')); }; dm.customProgramCacheKey = () => 'semishade'; } // what's left off a house casts no shadow either
  const both = (f, list, near, far = 9999, cell = 90) => { chunk(f(0), m, list, { cell, far: near, attr: true }); chunk(f(1), m, list, { cell, from: near, far, attr: true }); }; // drawn in full nearby and simply further off
  both(semi, semis, 190); both(porch, porches, 170, 1300); both(glaze, glazed, 170, 1300); chunk(dish(), m, dishes, { cell: 90, far: 190, attr: true }); both(front, fronts, 130, 1300); both(hedgeG, hedges, 130, 1300);
  for (const i of [0, 1]) { const s = i ? 1 : -1; both(lo => solo(lo, s), solos[i], 190); both(soloFront(false, s), soloWalls[i], 130, 1300); both(soloFront(true, s), soloHedges[i], 130, 1300); }
  for (const n of [2, 3]) for (const [shop, sd] of [[true, 1], [false, 1], [false, -1]]) both(lo => tudor(lo, n, shop, sd), tudors.filter(e => { const t = e.ob.tudor; return t.floors === n && t.shop === shop && t.side === sd; }), 95, 9999, 60);
  for (const n of [2, 3]) both(lo => stoneH(lo, n), stones.filter(e => e.ob.stone.floors === n), 80, 9999, 60); both(ironwork, irons, 45, 260, 60);
  for (const tw of [false, true]) for (const sd of [1, -1]) both(lo => redshop(lo, tw, sd), redshops.filter(e => e.ob.red.twin === tw && e.ob.red.side === sd), 80, 9999, 60);
  for (const k of [3, 5]) for (const n of [3, 4]) both(lo => block(lo, k, n), offices.filter(e => e.ob.block.bays === k && e.ob.block.floors === n), 90);
  drawWorks(); drawDocks();
  drawTerraces = () => { for (const u of [1, 2]) { for (const n of [2, 3]) both(lo => terrace(lo, u, n), terraces.filter(e => e.units === u && e.floors === n), 95, 9999, 60); both(lo => yardB(lo, u), yardsB.filter(e => e.units === u), 60, 600, 60); } };
}
const signM = new T.MeshLambertMaterial({ map: signT, emissiveMap: signT, emissive: 0xffffff, emissiveIntensity: 0 });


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
const lamp = (x, z, nx, nz) => OBJ('Lamp post', x, z, ryOf(nx, nz), () => prop(lamps, { x: x + nx * 1.7, z: z + nz * 1.7, m: mat4(x, roadY(x, z), z, ryOf(nx, nz)) }, solid(x, z, .3, .3, 6)));
const bench = (x, z, ry) => OBJ('Bench', x, z, ry, () => { prop(benches, { m: mat4(x, 0, z, ry) }, solid(x, z, 1.9, .7, .62, -1, ry)); });
for (const b of banks) {
  const s = sideOf(b); along(b, 3).forEach(([x, z, fx, fz], i) => {
    if (x < B0.x0 || x > B0.x1 || z < B0.z0 || z > B0.z1) return; const nx = fz * s, nz = -fx * s, q = o => [x + nx * o, z + nz * o], ok = p => !(at(p[0], p[1]) & (ROAD | RAIL));
    let p = q(.5); if (ok(p)) OBJ('Railing', p[0], p[1], ryOf(fx, fz), () => rail.push({ m: mat4(p[0], 0, p[1], ryOf(fx, fz)) })); p = q(4); if (i % 12 === 5 && ok(p)) lamp(p[0], p[1], -nx, -nz); p = q(3.6); if (i % 16 === 10 && ok(p)) bench(p[0], p[1], Math.atan2(-nx, -nz));
  });
}
for (const e of G0.edges) {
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
    if (Math.abs(x) > 2600 || Math.abs(z) > 2200 || r === rails[3] && x < X(AR.railEnd)) continue; const ry = ryOf(fx, fz), m = { m: mat4(x, 0, z, ry) }; let road = false;
    for (let u = -7; u <= 7; u += 1.4) for (const w of [-4.5, 0, 4.5]) if (at(x + fx * u - fz * w, z + fz * u + fx * w) & ROAD) road = true; else { const X0 = x + fx * u - fz * w, Z0 = z + fz * u + fx * w, d = airAt(X0, Z0, .5); if (roadOut(X0, Z0) < 3 || d && d.h < 3) road = true; }
    OBJ(road ? 'Railway bridge' : 'Railway arch', x, z, ry, () => { (road ? gird : arch).push(m); if (!road) for (const s of [-1, 1]) solid(x + fx * s * 5.35, z + fz * s * 5.35, 1.6, 8.6, 6.4, -9, ry); solid(x, z, 12.4, 8.8, DECK, 5.4, ry); });
  }
  chunk(a.build(), lam(), arch, { cell: 260 }); chunk(b.build(), lam(), gird, { cell: 260 });
}
// ---------- street furniture ----------
const parked = tracked([]), CARC = ['#8f1f28', '#e9e6df', '#2b2f36', '#27497c', '#8d949c', '#b9bec2', '#2f6b5e', '#b4382c', '#6f7f8c', '#d8cfae', '#3a5f3f', '#16181c'];
for (const e of G0.edges) {
  if (e.c > 3) continue; const mid = G.at(e, e.len / 2), zn = zoneAt(mid[0], mid[1]), busy = zn === 'centre' || zn === 'old', work = zn === 'docks' || zn === 'industry';
  for (const d of [0, 1]) {
    const lo = e.trim[d] + 5, hi = e.len - e.trim[1 - d] - 5, put = (s, o) => { const q = G.lane(e, d, s, o); return [q[0], q[1], q[2], q[3], -q[3], q[2], at(q[0], q[1])]; };
    for (let s = lo + (d ? 17 : 2); s < hi; s += 34) { const q = put(s, e.hw + .6); lamp(q[0], q[1], q[4], q[5]); }
    if (e.c > 1) for (let s = lo + 3; s < hi - 2; s += 6.2) if (R() < (work ? .12 : .36) && !(e.zeb && Math.abs(s - (d ? e.len - e.zeb : e.zeb)) < 11)) { const q = put(s, e.hw - .95); if (!(q[6] & LAND)) continue; const ry = ryOf(q[2], q[3]); OBJ('Parked car', q[0], q[1], ry, () => { const p = { m: mat4(q[0], 0, q[1], ry), c: pick(CARC), x: q[0], z: q[1], ry, kerb: [-q[4], -q[5]] }; p.b = solid(q[0], q[1], 4, 1.75, 1.45, -1, ry); parked.push(p); }, { car: true }); }
    for (let s = lo + 8; s < hi; s += 13) {
      const r = R(), q = put(s, e.hw + .75); if (!(q[6] & LAND)) continue; const ry = Math.atan2(q[4], q[5]);
      if (e.c === 1 && r < .42 && !work) tree(q[0], q[1], rr(.75, 1)); else if (busy && r > .93) OBJ('Phone box', q[0], q[1], ry, () => prop(phones, { m: mat4(q[0], 0, q[1], ry) }, solid(q[0], q[1], 1, 1, 2.6, -1, ry))); else if (r > .895 && !work) OBJ('Post box', q[0], q[1], ry, () => prop(posts, { m: mat4(q[0], 0, q[1], ry) }, solid(q[0], q[1], .5, .5, 1.6))); else if (r > .8) OBJ('Litter bin', q[0], q[1], 0, () => prop(bins, { m: mat4(q[0], 0, q[1]), c: '#23282c' }, solid(q[0], q[1], .6, .6, 1.2)));
    }
    if (e.c === 1 && e.len > 90 && d === e.id % 2) { const q = put(lo + 18, e.hw + 2.5); if ((q[6] & LAND) && !(q[6] & BUILT)) { const ry = Math.atan2(q[4], q[5]), b = loc(q[0], q[1], ry, 0, -.6); OBJ('Bus shelter', q[0], q[1], ry, () => { shelters.push({ m: mat4(q[0], 0, q[1], ry) }); solid(b[0], b[1], 4, .2, 2.4, -1, ry); }); } }
  }
}
for (const e of zebras) if (!e.lost) for (const s of [-1, 1]) { const q = G.lane(e, 0, e.zeb + 2.1 * s, s * (e.hw + .45)); OBJ('Crossing beacon', q[0], q[1], 0, () => { for (let k = 0; k < 6; k++) S.cyl(q[0], k * .45, q[1], .07, .07, .45, k % 2 ? '#1a1a1a' : '#f4f4f0', 6); S.geo(new T.SphereGeometry(.2, 8, 6), mat4(q[0], 2.85, q[1]), '#ff9a1f'); glows.push([q[0], 2.85, q[1], 1.3, '#ff9a2a']); solid(q[0], q[1], .2, .2, 2.8); }); }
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
  let h = 0; for (const r of RAMPS) { if (r.gone || Math.abs(x - r.x) > 16 || Math.abs(z - r.z) > 16) continue; const [u, w] = rampPart(r, x, z); if (u < 0 || u > r.l || Math.abs(w) > r.w / 2) continue; const q = r.h * Math.pow(u / r.l, 1.5) + (r.low || 0); if (q > h && q <= y + .8) { h = q; rampUp.on = r; rampUp.slope = 1.5 * r.h / r.l * Math.sqrt(u / r.l); } } return deckUp(x, z, y, h);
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
  { // the big one at Buxgreen: over a row of parked cars and down the other side
    const gap = 19, l = 12, q = find(700, 800, 105, -62, l * 2 + gap + 30, 7, [[0, l * 2 + gap]], 1e9, 9000);
    if (q) {
      fell(q.cut); build(q.x, q.z, q.ry, 6, l, 3.1); const e = loc(q.x, q.z, q.ry, l * 2 + gap, 0); build(e[0], e[1], q.ry + PI, 7, l, 3); RAMPS.show = { x: q.x, z: q.z, ry: q.ry, l, gap };
      for (let i = 0; i < 7; i++) { const p = loc(q.x, q.z, q.ry, l + 2.3 + i * 2.4, 0), ry = q.ry + PI / 2, o = { m: mat4(p[0], 0, p[1], ry), c: CARC[(i * 5 + 1) % CARC.length], x: p[0], z: p[1], ry }; OBJ('Parked car', p[0], p[1], ry, () => { o.b = solid(p[0], p[1], 4, 1.75, 1.45, -1, ry); parked.push(o); }, { car: true }); }
    }
  }
  for (const [x, y, rad, n, h] of [[1150, 170, 130, 2, 2], [250, 500, 120, 2, 1.9], [590, 120, 100, 1, 1.9], [210, 800, 170, 2, 2], [560, 975, 90, 1, 2], [130, 70, 110, 1, 1.9], [1010, 860, 190, 2, 1.8], [1190, 500, 150, 1, 1.8], [760, 180, 90, 1, 1.8]]) for (let k = 0; k < n; k++) { const l = 7.5, q = find(x, y, rad, -32, l + 26, 5, [[0, l]]); if (x === 130 && y === 70) seed = 592924634; /* the raceway stands here now; the ramps after it stay where they were */ else if (q) { fell(q.cut); build(q.x, q.z, q.ry, 4.6, l, h); } }
  for (const [x, y, rad] of [[1180, 150, 170], [680, 700, 260], [420, 250, 260]]) { const l = 7.5, q = find(x, y, rad, -34, l + 24, 5, [[0, l]], l + 5, 12000); if (q) { fell(q.cut); build(q.x, q.z, q.ry, 4.6, l, 2); RAMPS.at(-1).wet = true; } } // and a few aimed at the water
}
raceOn = true; own(4712, () => {
  const G1 = '#1f5a3c', CR = '#f4ecdc', RED = '#c4161f', STEEL = '#c9ced2', CON = '#b9b5ab';
  // the raceway's own signs and flags
  const SG = [['MITCHELL PARK RACEWAY', G1, CR], ['START', '#17181c', '#fff'], ['RACE CONTROL', G1, CR], ['PADDOCK CLUB & TEA ROOM', '#7a1f24', CR], ['TICKETS', RED, '#fff'], ['TEAS, ICES, HOT PIES', '#21406f', '#fff'], ['BRINDLE TYRES', '#f2c01a', '#17181c'], ['HARKER MOTOR OIL', RED, '#fff'], ['STAR NEWS', '#21406f', '#fff'], ['DOCKSIDE ALES', '#5b3a1e', '#f6e3b8'], ['HANGAR BEND STAND', G1, CR], ['PADDOCK STAND', G1, CR], ['VIADUCT STAND', G1, CR], ['REWIND VIDEO', '#55305f', '#fff']];
  const tex = canvasTex(1024, 2048, g => { SG.forEach(([s, c, k], i) => { const y = i * 128; g.fillStyle = c; g.fillRect(0, y, 1024, 128); g.strokeStyle = g.fillStyle = k; g.lineWidth = 5; g.strokeRect(10, y + 10, 1004, 108); g.font = (i > 5 && i < 10 ? 'italic ' : '') + '800 82px "Barlow Condensed","Arial Narrow",Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(s, 512, y + 68, 950); });
    const y = 14 * 128; g.save(); g.beginPath(); g.rect(0, y, 256, 128); g.clip(); g.fillStyle = '#1b2f6b'; g.fillRect(0, y, 256, 128); for (const [w, c] of [[28, '#fff'], [11, '#c4161f']]) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(0, y); g.lineTo(256, y + 128); g.moveTo(256, y); g.lineTo(0, y + 128); g.stroke(); } for (const [w, c] of [[44, '#fff'], [26, '#c4161f']]) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(128, y); g.lineTo(128, y + 128); g.moveTo(0, y + 64); g.lineTo(256, y + 64); g.stroke(); } g.restore();
    for (let i = 0; i < 16; i++) for (let j = 0; j < 8; j++) { g.fillStyle = (i + j) % 2 ? '#17181c' : '#fff'; g.fillRect(256 + i * 16, y + j * 16, 16, 16); } g.fillStyle = '#e7b91c'; g.fillRect(512, y, 256, 128); g.fillStyle = G1; g.fillRect(768, y, 256, 128); g.fillStyle = '#17181c'; g.fillRect(0, y + 128, 1024, 128); g.fillStyle = '#f7f5ef'; g.font = '800 96px "Barlow Condensed","Arial Narrow",Arial'; g.textAlign = 'center'; '7 22 4 15 9 31 12 3'.split(' ').forEach((s, i) => g.fillText(s, 64 + i * 128, y + 198)); });
  const uvS = i => [.002, 1 - (i + 1) / 16 + .001, .998, 1 - i / 16 - .001], uvF = k => [k / 4 + .002, 1 / 16 + .001, k / 4 + .248, 2 / 16 - .001], sb = new Batch(true);
  const sign = (x, y, z, ry, w, i, two) => { for (const s of two ? [1, -1] : [1]) { const nx = Math.sin(ry) * s, nz = Math.cos(ry) * s; board(sb, x + nx * .09, y, z + nz * .09, nx, nz, w, w / 8, uvS(i)); } S.box(x, y - w / 16 - .06, z, w + .14, w / 8 + .12, .14, '#2b2b30', ry); };
  const flag = (x, z, k, h = 8) => OBJ('Flagpole', x, z, 0, () => { S.cyl(x, 0, z, .09, .05, h, '#f4f4f0', 6); S.geo(new T.SphereGeometry(.13, 6, 5), mat4(x, h, z), '#d8b13a'); for (const s of [-1, 1]) board(sb, x + 1.05, h - .75, z + s * .01, 0, s, 2, 1.1, s < 0 ? [uvF(k)[2], uvF(k)[1], uvF(k)[0], uvF(k)[3]] : uvF(k)); solid(x, z, .2, .2, h); });

  // --- the bridge over the track: brick ramps, a steel span and parapets you can't drive off
  { const b = new Batch(), road = new Batch(), l = RAISED, up1 = (q, o, y) => new V3(q.x + q.fz * o, y, q.z - q.fx * o), face = (B, p, q, r, s, c, k = 0) => { const n = new V3().crossVectors(q.clone().sub(p), r.clone().sub(p)).normalize(), K = C(c); for (const v of [p, q, r, p, r, s]) { B.p.push(v.x, v.y, v.z); B.n.push(n.x, n.y, n.z); B.c.push(K.r, K.g, K.b); B.u.push(k ? v.x / k : 0, k ? -v.z / k : 0); } }, on = q => Math.abs(q.s - DECKAT) < SPAN;
    for (let i = 0; i + 1 < l.length; i++) { const p = l[i], q = l[i + 1], span = on(p) && on(q), T1 = .02, wall = (o, y0, y1, y2, y3, c) => face(b, up1(p, o, y0), up1(q, o, y1), up1(q, o, y3), up1(p, o, y2), c);
      face(road, up1(p, -EW, p.h + T1), up1(q, -EW, q.h + T1), up1(q, EW, q.h + T1), up1(p, EW, p.h + T1), '#fff', 9);
      for (const s of [-1, 1]) { const o = s * DW, u = s * (DW - .35), top = q => q.h + .95 * Math.min(1, q.h / .5); face(b, up1(p, s * EW, p.h + .06), up1(q, s * EW, q.h + .06), up1(q, u, q.h + .06), up1(p, u, p.h + .06), '#c9c3b6'); const c = span ? '#3f7068' : '#8a5646';
        wall(o, span ? p.h - .75 : -.1, span ? q.h - .75 : -.1, top(p), top(q), c); wall(u, p.h, q.h, top(p), top(q), c); face(b, up1(p, o + s * .06, top(p)), up1(q, o + s * .06, top(q)), up1(q, u - s * .06, top(q)), up1(p, u - s * .06, top(p)), span ? '#355f58' : '#b9a68c'); wall(o + s * .06, top(p) - .16, top(q) - .16, top(p), top(q), span ? '#355f58' : '#b9a68c'); }
      if (span) face(b, up1(p, -DW, p.h - .5), up1(q, -DW, q.h - .5), up1(q, DW, q.h - .5), up1(p, DW, p.h - .5), '#4c5a56'); else if (on(p) !== on(q)) { const e = on(p) ? p : q; face(b, up1(e, -DW, -.1), up1(e, DW, -.1), up1(e, DW, e.h), up1(e, -DW, e.h), '#8a5646'); face(b, up1(e, -DW, e.h - .9), up1(e, DW, e.h - .9), up1(e, DW, e.h - .5), up1(e, -DW, e.h - .5), '#b9a68c'); }
      if (i % 6 < 2 && p.h > .02) face(road, up1(p, -.07, p.h + .035), up1(q, -.07, q.h + .035), up1(q, .07, q.h + .035), up1(p, .07, p.h + .035), '#fff'); }
    for (let i = 0; i + 2 < l.length; i += 2) { const p = l[i], q = l[i + 2], m = l[i + 1], ry = ryOf(q.x - p.x, q.z - p.z), lo = Math.min(p.h, q.h), span = Math.abs(m.s - DECKAT) < SPAN; if (lo > .3) solid(m.x, m.z, 2.15, DW * 2, lo - .1, span ? lo - .5 : -1, ry).ramp = { deck: true }; if (lo > .1) for (const s of [-1, 1]) { const o = up1(m, s * (DW - .17), 0); solid(o.x, o.z, 2.15, .35, m.h + .95, span ? lo - .5 : -1, ry); } }
    const o = add(road.build(), wetten(lam({ map: asphalt, side: T.DoubleSide, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 })), false); o.name = 'bridge road'; add(b.build(), propMat).name = 'bridge';
    const c = l[Math.floor(l.length / 2)], ry = Math.atan2(c.fz, -c.fx); for (const s of [-1, 1]) { const p = up1(c, s * (DW + .1), DH + .28), a = Math.atan2(c.fz * s, -c.fx * s); OBJ('Bridge banner', p.x, p.z, a, () => sign(p.x, p.y, p.z, a, 11, 0)); }
  }

  // --- barriers all the way round, open at the pit lane; tyres where cars leave the road
  const tyres = tracked([]), wall = (s, key) => { const P = i => { const q = lapAt(i), o = q[key] * s; return { x: q.x + q.fz * o, z: q.z - q.fx * o, q }; }; let sec = [];
    const flush = () => { if (sec.length) { const m = sec[sec.length >> 1]; OBJ('Track barrier', m.x, m.z, m.ry, () => { for (const k of sec) { for (const y of [.42, .78]) S.box(k.x, y, k.z, k.l + .06, .3, .1, STEEL, k.ry); S.box(k.x, .55, k.z, k.l + .04, .36, .05, '#8f979d', k.ry); S.box(k.p.x, 0, k.p.z, .14, 1.12, .2, '#7d858b', k.ry); solid(k.x, k.z, k.l + .06, .3, 1.1, -1, k.ry);
      if (k.g > 1.6) { for (let u = -k.l / 2 + .4; u < k.l / 2; u += .8) { const e = loc(k.x, k.z, k.ry, u, 0), n = [-k.q.fz * s * .55, k.q.fx * s * .55]; tyres.push({ m: mat4(e[0] + n[0], 0, e[1] + n[1]), c: Math.floor((k.i * 4 + u) / 3.2) % 2 ? '#d8202a' : '#f4f2ec' }); } solid(k.x - k.q.fz * s * .55, k.z + k.q.fx * s * .55, k.l, .8, 1.05, -1, k.ry); } } }); } sec = []; };
    for (let i = 0; i < LN; i += 2) { const p = P(i), q = P(i + 2), l = Math.hypot(q.x - p.x, q.z - p.z), x = (p.x + q.x) / 2, z = (p.z + q.z) / 2, bad = [p, q, { x, z }].some(e => nearest(LAP, e.x, e.z)[0] < p.q[key] - 1.4 || nearest(PIT, e.x, e.z)[0] < 4.4) || l < .8; if (bad) { flush(); continue; } sec.push({ x, z, l, ry: ryOf(q.x - p.x, q.z - p.z), p, q: lapAt(i + 1), g: lapAt(i + 1)[key === 'ol' ? 'gl' : 'gr'], i }); if (sec.length === 3) flush(); } flush(); };
  wall(1, 'ol'); wall(-1, 'or');
  { const b = new Batch(); for (let k = 0; k < 3; k++) b.cyl(0, k * .34, 0, .39, .39, .3, k === 1 ? '#fff' : '#26272b', 9); chunk(b.build(), lam(), tyres, { far: 420, cast: false }); }

  // --- grandstands: painted timber and iron, corrugated roof, striped valance
  STANDS.forEach((r, si) => OBJ('Grandstand', r.x, r.z, r.ry, () => { const { x, z, w, d, ry } = r, N = 13, run = .88, rise = .42, f = d / 2 - 1.5, W = w - 5, back = f - N * run, box = (a, y, c, W, h, D, col) => LB(x, z, ry, a, y, c, W, h, D, col), block = (a, c, W, D, y1, y0 = -1) => { const p = loc(x, z, ry, a, c); solid(p[0], p[1], W, D, y1, y0, ry); };
    for (let i = 0; i < N; i++) { const c = f - (i + .5) * run, y = (i + 1) * rise; box(0, 0, c, W, y, run, i % 2 ? CON : '#c4c0b6'); block(0, c, W, run + .02, y); const nb = Math.round(W / 11); for (let k = 0; k < nb; k++) box((k + .5) / nb * W - W / 2, y, c - .2, W / nb - 1.4, .38, .34, [G1, CR, RED][(k + si) % 3]); }
    const top = N * rise, rb = back - 3.4; box(0, 0, (back + rb) / 2, W, top, 3.4, CON); block(0, (back + rb) / 2, W, 3.42, top); box(0, 0, rb - .2, W + .4, 9.2, .4, '#8f4436'); block(0, rb - .2, W + .4, .4, 9.2); for (let k = 0; k * 9 < W; k++) box(k * 9 - W / 2 + 4.5 * (W % 9 / 9), 0, rb - .5, .7, 9, .3, '#7c4a41');
    for (const s of [-1, 1]) { for (let i = 0; i < N; i += 2) { box(s * W / 2, 0, f - (i + 1) * run, .22, (i + 2) * rise + .8, run * 2, '#8f4436'); block(s * W / 2, f - (i + 1) * run, .24, run * 2, (i + 2) * rise + .8); } box(s * W / 2, 0, (back + rb) / 2, .22, top + 1, 3.4, '#8f4436'); block(s * W / 2, (back + rb) / 2, .24, 3.4, top + 1); }
    const D = f - rb + 1.6, mid = (f + rb) / 2, tilt = .11, p = loc(x, z, ry, 0, mid); S.geo(new T.BoxGeometry(W + 2.4, .16, D).rotateX(-tilt), mat4(p[0], 10.1, p[1], ry), '#2f6b4a'); { const q = loc(x, z, ry, 0, mid); solid(q[0], q[1], W + 2.4, D, 10.2, 9.3, ry); }
    for (let k = 0; k * 3 <= W + 2; k++) S.geo(new T.BoxGeometry(.12, .1, D).rotateX(-tilt), (() => { const q = loc(x, z, ry, k * 3 - W / 2 - 1, mid); return mat4(q[0], 10.22, q[1], ry); })(), '#275a3e');
    const fy = 10.1 + Math.sin(tilt) * D / 2, n = Math.round((W + 2.4) / 1.2); for (let k = 0; k < n; k++) box((k + .5) / n * (W + 2.4) - (W + 2.4) / 2, fy - .95 + (k % 2 ? .12 : 0), f + .82, (W + 2.4) / n, .95 - (k % 2 ? .12 : 0), .1, k % 2 ? CR : G1);
    for (let k = 0; k * 10 <= W; k++) { const a = clamp(k * 10 - W / 2 + (W % 10) / 2, -W / 2 + .4, W / 2 - .4); for (const [c, y0, y1] of [[f - 6.5 * run, 7 * rise, 10], [f + .3, 0, 10.6]]) { const q = loc(x, z, ry, a, c); S.cyl(q[0], y0, q[1], .1, .09, y1 - y0, '#fff', 7); solid(q[0], q[1], .22, .22, y1, y0 - .5); } }
    { const q = loc(x, z, ry, 0, f + 1); sign(q[0], fy - .4, q[1], ry, 11, 10 + si); const e = loc(x, z, ry, 0, rb - .48); sign(e[0], 6.6, e[1], ry + PI, 13, 10 + si); }
  }));
  STANDS.forEach(r => { for (let k = 0; k < 5; k++) { const p = loc(r.x, r.z, r.ry, (k / 4 - .5) * (r.w - 8), -r.d / 2 + .3); flag(p[0], p[1], [0, 1, 2, 3, 0][k], 14); } });
  for (let i = 0; i < LN; i += 3) for (const s of [1, -1]) { // catch fencing in front of the crowd
    const E = i => { const q = lapAt(i), o = s * ((s > 0 ? q.ol : q.or) + .7); return [q.x + q.fz * o, q.z - q.fx * o]; }, p = E(i), q = E(i + 3), m = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2]; if (!STANDS.some(r => inRect(r, m[0], m[1], 11)) || STANDS.some(r => inRect(r, m[0], m[1], 0)) || nearest(PIT, m[0], m[1])[0] < 5 || nearest(PADDOCK, m[0], m[1])[0] < 5) continue; const l = Math.hypot(q[0] - p[0], q[1] - p[1]), ry = ryOf(q[0] - p[0], q[1] - p[1]);
    OBJ('Catch fence', m[0], m[1], ry, () => { S.box(p[0], 0, p[1], .1, 3.2, .1, '#5d666c', ry); for (let y = 1.2; y < 3.2; y += .28) S.box(m[0], y, m[1], l, .025, .025, '#9aa3a8', ry); for (let u = -l / 2 + .5; u < l / 2; u += .5) { const e = loc(m[0], m[1], ry, u, 0); S.box(e[0], 1.1, e[1], .02, 2.05, .02, '#9aa3a8', ry); } solid(m[0], m[1], l, .12, 3.2, -1, ry); }); }

  // --- start line, scoreboard, marshals, advertising
  { const q = lapAt(0), ry = Math.atan2(-q.fx, -q.fz); OBJ('Start gantry', q.x, q.z, ry, () => { for (const s of [-1, 1]) { const a = s * 7.2, p = loc(q.x, q.z, ry, a, 0); LB(q.x, q.z, ry, a, 0, 0, .5, 6.9, .5, '#fff'); LB(q.x, q.z, ry, a, 0, 0, .8, .5, .8, G1); solid(p[0], p[1], .6, .6, 7); } LB(q.x, q.z, ry, 0, 5.3, 0, 15, 1.6, .5, G1); solid(q.x, q.z, 15, .5, 6.9, 5.3, ry);
      for (const s of [-1, 1]) { const a = s > 0 ? ry : ry + PI; for (const e of [-1, 1]) { const p = loc(q.x, q.z, a, e * 5.2, .27); board(sb, p[0], 6.1, p[1], Math.sin(a), Math.cos(a), 2.8, 1.4, uvF(1)); } const p = loc(q.x, q.z, a, 0, .2); sign(p[0], 6.1, p[1], a, 7, 1); } for (let k = 0; k < 5; k++) { const p = loc(q.x, q.z, ry, (k - 2) * .7, .3); S.geo(new T.SphereGeometry(.2, 8, 6), mat4(p[0], 5.1, p[1]), '#e0252d'); glows.push([p[0], 5.1, p[1], .9, '#ff3020']); } }); }
  { const x = X(190), z = Z(-9), ry = 0; OBJ('Scoreboard', x, z, ry, () => { for (const s of [-1, 1]) { S.box(x + s * 5, 0, z, .4, 9, .3, '#fff'); solid(x + s * 5, z, .5, .5, 9); } S.box(x, 2.6, z, 11, 6.2, .4, '#17181c'); S.box(x, 8.8, z, 11.6, .25, .9, G1); solid(x, z, 11, .5, 8.9, 2.5); const nx = 0, nz = 1; board(sb, x, 8, z + .25, nx, nz, 10.4, 1.3, uvS(0)); for (let k = 0; k < 3; k++) board(sb, x, 6.6 - k * 1.45, z + .23, nx, nz, 10.4, 1.3, k % 2 ? [.998, 0, .002, 1 / 16].map((v, i) => [.002, .001, .998, 1 / 16 - .001][i]) : [.002, .001, .998, 1 / 16 - .001]); }); }
  for (const [k, i] of [.13, .27, .4, .55, .7, .86].entries()) { const q = lapAt(Math.round(i * LN)), o = q.ol + 2.6, x = q.x + q.fz * o, z = q.z - q.fx * o, ry = Math.atan2(-q.fz, q.fx); if (at(x, z) & (BUILT | RAIL) || nearest(ENTRY, x, z)[0] < 9) continue; OBJ('Marshal post', x, z, ry, () => { LB(x, z, ry, 0, 0, 0, 2.6, 2.3, 2, '#f4f2ec'); LB(x, z, ry, 0, 2.3, 0, 3, .16, 2.4, '#e8641c'); LB(x, z, ry, 0, 1.1, 1.01, 1.9, .85, .06, '#2c3a42'); LB(x, z, ry, 0, .2, 1.02, 2.2, .5, .05, '#e8641c'); solid(x, z, 2.6, 2, 2.4, -1, ry); }); }
  [.06, .09, .215, .32, .345, .46, .485, .515, .62, .655, .75, .9].forEach((i, k) => { const q = lapAt(Math.round(i * LN)), s = k % 3 === 2 ? -1 : 1, o = s * ((s > 0 ? q.ol : q.or) + .45), x = q.x + q.fz * o, z = q.z - q.fx * o, ry = Math.atan2(-q.fz * s, q.fx * s); if (nearest(PIT, x, z)[0] < 6 || nearest(ENTRY, x, z)[0] < 8) return; OBJ('Advertising board', x, z, ry, () => { sign(x, 1.75, z, ry, 7.4, [6, 7, 8, 9, 13][k % 5]); for (const a of [-3, 3]) LB(x, z, ry, a, 0, -.1, .12, 2.2, .12, '#5d666c'); solid(x, z, 7.4, .2, 2.2, -1, ry); }); });

  // --- the way in, and the paddock
  { const q = ENTRY.find(q => q.s > 33), ry = Math.atan2(-q.fx, -q.fz), g = ENTRY.find(e => e.s > 39); OBJ('Raceway gates', q.x, q.z, ry, () => { for (const s of [-1, 1]) { const a = s * 6.3, p = loc(q.x, q.z, ry, a, 0); LB(q.x, q.z, ry, a, 0, 0, 1.3, 5, 1.3, '#8f4436'); LB(q.x, q.z, ry, a, 5, 0, 1.6, .3, 1.6, '#d8cfbd'); solid(p[0], p[1], 1.3, 1.3, 5.3, -1, ry); for (let k = 1; k < 6; k++) LB(q.x, q.z, ry, a + s * (.65 + k * .9 - .45), 0, 0, .9, 1.5, .3, '#8f4436'); const w = loc(q.x, q.z, ry, a + s * 2.9, 0); solid(w[0], w[1], 4.5, .3, 1.5, -1, ry); }
      LB(q.x, q.z, ry, 0, 5.2, 0, 13.4, .2, .3, G1); LB(q.x, q.z, ry, 0, 6.9, 0, 13.4, .16, .3, G1); solid(q.x, q.z, 13, .4, 7, 5.1, ry); sign(q.x, 6.12, q.z, ry, 12, 0, true); for (const a of [-6.3, 6.3]) { const p = loc(q.x, q.z, ry, a, 0); S.geo(new T.SphereGeometry(.3, 8, 6), mat4(p[0], 5.55, p[1]), '#fff3d0'); glows.push([p[0], 5.55, p[1], 2, '#ffd9a0']); } });
    const p = [g.x + g.fz * 7, g.z - g.fx * 7], a = Math.atan2(-g.fz, g.fx); OBJ('Ticket booth', p[0], p[1], a, () => { LB(p[0], p[1], a, 0, 0, 0, 2.4, 2.5, 2, G1); LB(p[0], p[1], a, 0, 1.1, 1.01, 1.7, .9, .06, '#ffe7b0'); LB(p[0], p[1], a, 0, 2.5, .2, 2.9, .16, 2.8, CR); solid(p[0], p[1], 2.4, 2, 2.6, -1, a); const e = loc(p[0], p[1], a, 0, 1.62); sign(e[0], 2.72 + .2, e[1], a, 2.4, 4); }); }
  { const p = loc(CLUB.x, CLUB.z, CLUB.ry, 0, CLUB.d / 2 + 3.15); OBJ('Clubhouse sign', p[0], p[1], CLUB.ry, () => sign(p[0], 3.15, p[1], CLUB.ry, 7, 3)); const L = PITS, c = loc(L.x, L.z, L.ry + PI, -(7 * 6.4) + 8 - 5.2, L.d / 2 - .85); OBJ('Race control sign', c[0], c[1], L.ry + PI, () => sign(c[0], 3.7, c[1], L.ry + PI, 6.4, 2)); }
  { const x = X(162), z = Z(56), ry = PI / 2; OBJ('Tea hut', x, z, ry, () => { LB(x, z, ry, 0, 0, 0, 5, 2.7, 2.6, CR); LB(x, z, ry, 0, 1.05, 1.32, 3.6, 1.1, .06, '#3a2a1c'); LB(x, z, ry, 0, .98, 1.55, 3.9, .08, .5, '#b08a5a'); for (let k = 0; k < 8; k++) { const e = loc(x, z, ry, (k - 3.5) * .55, 1.95); S.geo(new T.BoxGeometry(.55, .06, 1.4).rotateX(.35), mat4(e[0], 2.45, e[1], ry), k % 2 ? CR : RED); } LB(x, z, ry, 0, 2.7, 0, 5.3, .14, 2.9, G1); solid(x, z, 5, 2.6, 2.8, -1, ry); const e = loc(x, z, ry, 0, 1.36); sign(e[0], 3.2, e[1], ry, 4.6, 5); }); bench(x + 6, z - 3.5, -PI / 2); bench(x + 6, z + 3.5, -PI / 2); }
  for (let k = 0; k < 6; k++) { const q = lapAt(-8 - k * 9), o = q.ol + 2.2; flag(q.x + q.fz * o, q.z - q.fx * o, [0, 2, 3, 0, 1, 3][k]); }
  for (const a of [-1, 0, 1]) for (const c of [-13, 4, 21]) { const p = loc(LOT.x, LOT.z, LOT.ry, a * 26 + 1.3, c - .0); if (a || c !== 4) lamp(p[0], p[1], 0, 1); else lamp(p[0], p[1], 0, -1); }
  for (const k of [18, 40, 62, 84]) { const q = PADDOCK[Math.min(PADDOCK.length - 1, k)]; lamp(q.x + q.fz * 4.6, q.z - q.fx * 4.6, -q.fz, q.fx); } for (let s = 14; s < DECKAT - SPAN - CLIMB; s += 26) { const q = ENTRY.find(e => e.s >= s); if (Math.abs(s - 36) < 8) continue; lamp(q.x + q.fz * 5.6, q.z - q.fx * 5.6, -q.fz, q.fx); }
  sb.o = add(sb.build(), new T.MeshLambertMaterial({ map: tex, side: T.DoubleSide }), false);
  { const mark = (l, w) => { for (const q of l) for (let o = -w; o <= w; o += .7) { const i = Math.floor(q.x + q.fz * o - GX), j = Math.floor(q.z - q.fx * o - GZ); if (i >= 0 && j >= 0 && i < GW && j < GH) grid[j * GW + i] |= ROAD | DRIVE; } }; mark(LAP, TW); mark(PIT, 3.5); mark(PADDOCK, 3.4); mark(ENTRY.filter(q => q.h < .1 && q.s > 12), EW); }
}); raceOn = false;
const ringB = new Batch(true), ringT = canvasTex(2048, 256, g => { // roundabout ahead, give way, sharp left (two wide), then the grey backs of the round and three sided ones, with keep left in a corner
  const tri = (x, up, r, c) => { g.fillStyle = g.strokeStyle = c; g.lineJoin = 'round'; g.lineWidth = r; g.beginPath(); const h = up ? [[128, 38], [226, 208], [30, 208]] : [[30, 46], [226, 46], [128, 216]]; h.forEach(([a, b], i) => g[i ? 'lineTo' : 'moveTo'](x + a, b)); g.closePath(); g.stroke(); g.fill(); }, inner = (x, up, m, c) => { const o = [x + 128, up ? 151 : 103]; g.save(); g.translate(...o); g.scale(m, m); g.translate(-o[0], -o[1]); tri(x, up, 14, c); g.restore(); };
  tri(0, true, 30, '#c4161f'); inner(0, true, .74, '#f6f5ef'); g.strokeStyle = g.fillStyle = '#141416'; g.lineWidth = 9; for (let i = 0; i < 3; i++) { const a = i * TAU / 3 - .5, b = a + 1.45, R = 29, c = [128, 158]; g.beginPath(); g.arc(c[0], c[1], R, a, b); g.stroke(); const p = [c[0] + Math.cos(b) * R, c[1] + Math.sin(b) * R], t = [-Math.sin(b), Math.cos(b)], n = [Math.cos(b), Math.sin(b)]; g.beginPath(); g.moveTo(p[0] + t[0] * 17, p[1] + t[1] * 17); g.lineTo(p[0] + n[0] * 12, p[1] + n[1] * 12); g.lineTo(p[0] - n[0] * 12, p[1] - n[1] * 12); g.fill(); }
  tri(256, false, 30, '#c4161f'); inner(256, false, .7, '#f6f5ef'); g.fillStyle = '#141416'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '700 40px Arial,sans-serif'; g.fillText('GIVE', 384, 82); g.fillText('WAY', 384, 122);
  g.fillStyle = '#141416'; g.fillRect(512, 0, 512, 256); g.fillStyle = '#f6f5ef'; for (let i = 0; i < 4; i++) { const x = 530 + i * 122; g.beginPath(); [[62, 18], [112, 18], [50, 128], [112, 238], [62, 238], [0, 128]].forEach(([a, b], j) => g[j ? 'lineTo' : 'moveTo'](x + a, b)); g.fill(); }
  g.fillStyle = '#f4f3ec'; g.fillRect(1024, 0, 128, 128); g.fillStyle = '#1452a8'; g.beginPath(); g.arc(1088, 64, 60, 0, 7); g.fill(); g.strokeStyle = g.fillStyle = '#fff'; g.lineWidth = 13; g.beginPath(); g.moveTo(1114, 38); g.lineTo(1076, 76); g.stroke(); g.beginPath(); [[1056, 96], [1062, 54], [1098, 90]].forEach(([a, b], j) => g[j ? 'lineTo' : 'moveTo'](a, b)); g.fill();
  g.fillStyle = '#1452a8'; g.beginPath(); g.arc(1216, 64, 60, 0, 7); g.fill(); g.strokeStyle = g.fillStyle = '#fff'; g.lineWidth = 11; for (let i = 0; i < 3; i++) { const a = i * TAU / 3 - .5, b = a + 1.35, R = 33, c = [1216, 64]; g.beginPath(); g.arc(c[0], c[1], R, a, b); g.stroke(); const p = [c[0] + Math.cos(b) * R, c[1] + Math.sin(b) * R], t = [-Math.sin(b), Math.cos(b)], n = [Math.cos(b), Math.sin(b)]; g.beginPath(); g.moveTo(p[0] + t[0] * 18, p[1] + t[1] * 18); g.lineTo(p[0] + n[0] * 13, p[1] + n[1] * 13); g.lineTo(p[0] - n[0] * 13, p[1] - n[1] * 13); g.fill(); } g.fillStyle = '#8b9294'; g.beginPath(); g.arc(1216, 192, 60, 0, 7); g.fill(); // the mini roundabout sign, and its back
  tri(1280, false, 30, '#8b9294'); tri(1536, true, 30, '#8b9294');
});
// ---------- roundabouts: what stands on them, once everything else in the city is in place ----------
own(7575, () => { for (const k of RINGS) {
  for (const o of [...objs]) if (Math.abs(o.x - k.x) < 26 && Math.abs(o.z - k.z) < 26 && ['Lamp post', 'Tree', 'Litter bin', 'Post box', 'Phone box', 'Bench', 'Bus shelter'].includes(o.name) && (ringOut(k, o.x, o.z) < .4 || Math.hypot(o.x - k.x, o.z - k.z) < k.R)) scrub(o);
  for (let i = Math.floor(k.x - 32 - GX); i < k.x + 32 - GX; i++) for (let j = Math.floor(k.z - 32 - GZ); j < k.z + 32 - GZ; j++) { const o = roadOut(i + GX + .5, j + GZ + .5), g = j * GW + i; if (o < 0) grid[g] |= DRIVE | ROAD; else { grid[g] &= ~DRIVE; if (o < 3.4) grid[g] |= ROAD; } }
  if (!k.mini) {
  // the raised ground: grass in the middle, slabs up the approaches, stone kerbs round both
  const grass = new Batch(), slab = new Batch(), stone = new Batch(), N = 48, pt = (r, i) => [k.x + Math.cos(i / N * TAU) * r, k.z + Math.sin(i / N * TAU) * r, domeAt(k, r)], rs = [0, 1.5, 2.6, 3.7, 4.8, 5.9, 7, k.r - .3];
  for (let i = 0; i < N; i++) for (let j = 1; j < rs.length; j++) { const a = pt(rs[j - 1], i), b = pt(rs[j - 1], i + 1), c = pt(rs[j], i + 1), d = pt(rs[j], i); flatTri(grass, a, d, c, '#fff', 9); if (j > 1) flatTri(grass, a, c, b, '#fff', 9); }
  const edging = (p, inner) => { const c = C(kerbTop), f = C(kerbFace); let s = 0; const v = (e, y, u, n, c) => { stone.p.push(e[0], y, e[1]); stone.n.push(...n); stone.c.push(c.r, c.g, c.b); stone.u.push(u / LONG, .5); }; p.forEach((a, i) => { const m = (i + 1) % p.length, b = p[m], l = Math.hypot(b[0] - a[0], b[1] - a[1]), t = s + l, n = [(b[1] - a[1]) / l, 0, -(b[0] - a[0]) / l], A = inner[i], B = inner[m]; for (const [e, u] of [[a, s], [b, t], [B, t], [a, s], [B, t], [A, s]]) v(e, .012, u, [0, 1, 0], c); for (const [e, y, u] of [[a, -.12, s], [b, -.12, t], [b, .012, t], [a, -.12, s], [b, .012, t], [a, .012, s]]) v(e, y, u, n, f); s = t; }); };
  edging(Array.from({ length: N }, (_, i) => pt(k.r, i).slice(0, 2)), Array.from({ length: N }, (_, i) => pt(k.r - .3, i).slice(0, 2)));
  for (const q of k.arms) { if (!q.slab) continue; const [a, b, p, w] = q.isle, shape = m => [[a + m + .25, -p + m], [a + m, -p + m + .3], [a + m, p - m - .3], [a + m + .25, p - m], [b - m - .2, w - m], [b - m, w - m - .15], [b - m, -w + m + .15], [b - m - .2, -w + m]].map(([u, v]) => ringPt(k, q, u, v)); edging(shape(0), shape(.2)); const l = shape(.2); for (let i = 2; i < l.length; i++) flatTri(slab, [...l[0], .012], [...l[i - 1], .012], [...l[i], .012], '#fff', 3); }
  const lift = { polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2, side: T.DoubleSide }; add(grass.build(), wetten(lam({ map: grassT, ...lift }), true), false); add(slab.build(), wetten(lam({ map: paving, ...lift })), false); add(stone.build(), wetten(lam({ map: kerbT, ...lift })), false);
  for (let i = 0; i < 26; i++) { const a = i / 26 * TAU, r = 2.7, x = k.x + Math.cos(a) * r, z = k.z + Math.sin(a) * r; S.geo(new T.IcosahedronGeometry(.3, 0), mat4(x, domeAt(k, r) + .1, z, i), ['#e2542d', '#f2c230', '#f4f0e6', '#c22f5d'][i % 4]); } // bedding plants
  for (let i = 0; i < 7; i++) { const a = i / 6 * TAU, r = i === 6 ? 0 : 1.25, s = i === 6 ? 1 : rr(.6, .75); S.geo(new T.IcosahedronGeometry(s, 1), mat4(k.x + Math.cos(a) * r, domeAt(k, r) + s * .5, k.z + Math.sin(a) * r, i), ['#4f7d3d', '#5c8a3c', '#4a7434'][i % 3]); }
  }
  const verge = (k, q, u, v) => { for (let i = 0; i < 24; i++, v += .25) { const c = ringPt(k, q, u, v); if (roadOut(c[0], c[1]) > .35 && !airAt(c[0], c[1], .7)?.slip) return c; } return null; }; // roads bend: keep a sign out of them
  // signs. Each is drawn facing u, the way traffic arrives from
  const post = (x, z, h) => { S.cyl(x, 0, z, .045, .045, h, '#8b9294', 6); solid(x, z, .14, .14, h); }, uv = i => [i / 8 + .002, .004, (i + 1) / 8 - .002, .996], face = (x, y, z, q, i, w, h = w, back) => { board(ringB, x + q.u[0] * .06, y, z + q.u[1] * .06, q.u[0], q.u[1], w, h, uv(i)); if (back) board(ringB, x - q.u[0] * .06, y, z - q.u[1] * .06, -q.u[0], -q.u[1], w, h, uv(back)); };
  for (const q of k.arms) { if (q.one === 'on') continue; const ry = Math.atan2(q.u[0], q.u[1]);
    if (k.mini) { const c = verge(k, q, 13.2, q.hw + .6); if (!c) continue; OBJ('Road sign', c[0], c[1], ry, () => { post(c[0], c[1], 2.95); face(c[0], 2.55, c[1], q, 1, .8, .8, 5); for (const s of [1, -1]) board(ringB, c[0] + q.u[0] * .06 * s, 1.86, c[1] + q.u[1] * .06 * s, q.u[0] * s, q.u[1] * s, .52, .52, s > 0 ? [4.5 / 8 + .002, .504, 5 / 8 - .002, .996] : [4.5 / 8 + .002, .004, 5 / 8 - .002, .496]); }); continue; }
    { const r = k.r - 1.5, y = domeAt(k, r), c = ringPt(k, q, r, .9); OBJ('Road sign', c[0], c[1], ry, () => { for (const s of [-.9, .9]) { const p = ringPt(k, q, r, .9 + s); S.box(p[0], 0, p[1], .08, y + 1.15, .08, '#8b9294', ry); } LB(c[0], c[1], ry, 0, y + .5, 0, 2.5, .66, .07, '#8b9294'); board(ringB, c[0] + q.u[0] * .05, y + .83, c[1] + q.u[1] * .05, q.u[0], q.u[1], 2.44, .6, [2 / 8 + .002, .004, 4 / 8 - .002, .996]); solid(c[0], c[1], 2.5, .2, y + 1.2, -.5, ry); }); }
    for (const [u, i, back, y] of [[22.6, 1, 5, 2.55], [44, 0, 6, 2.55]]) { if (u > 40 && (q.one || q.arm.e.len < 66)) continue; const c = verge(k, q, u, q.hw + .7); if (!c) continue; OBJ('Road sign', c[0], c[1], ry, () => { post(c[0], c[1], y + .3); face(c[0], y, c[1], q, i, .95, .95, back); }); }
    if (q.slab) for (const [u, two] of [[RINGF.isle[0] + .6, 0], [RINGF.isle[1] - .7, 1]]) { const c = ringPt(k, q, u, 0), a = two ? q : { u: q.u.map(v => -v) }; OBJ('Keep left bollard', c[0], c[1], ry, () => { LB(c[0], c[1], ry, 0, 0, 0, .42, .16, .3, '#2a2d30'); LB(c[0], c[1], ry, 0, .16, 0, .38, .86, .22, '#f4f3ec'); for (const s of two ? [1] : [1, -1]) board(ringB, c[0] + q.u[0] * .12 * s, .74, c[1] + q.u[1] * .12 * s, q.u[0] * s, q.u[1] * s, .34, .34, [4 / 8 + .002, .504, 4.5 / 8 - .002, .996]); solid(c[0], c[1], .4, .26, 1.02, -.5, ry); glows.push([c[0], .75, c[1], .9, '#fff3cf']); }); }
  }
  k.arms.forEach((a, i) => { const b = k.arms[(i + 1) % k.arms.length], a0 = a.a + a.w, span = round2(b.a - b.w - a0), n = span > 1.4 && !k.mini ? 3 : 1; if (k.mini && objs.some(o => o.name === 'Lamp post' && Math.hypot(o.x - k.x, o.z - k.z) < 22 && Math.abs(Math.atan2(Math.sin(Math.atan2(o.z - k.z, o.x - k.x) - a0 - span / 2), Math.cos(Math.atan2(o.z - k.z, o.x - k.x) - a0 - span / 2))) < .9)) return; for (let j = 0; j < n; j++) { const t = a0 + span * (n > 1 ? j / (n - 1) : .5), r = k.R + .75; lamp(k.x + Math.cos(t) * r, k.z + Math.sin(t) * r, -Math.cos(t), -Math.sin(t)); } });
} });
const ASIGN = {}, aSignT = canvasTex(1024, 2048, g => { // green, as on any primary route
  let x = 0, y = 0, row = 0; const put = (k, w, h, f, col = '#00703c') => { if (x + w > 1024) { x = 0; y += row; row = 0; } g.save(); g.translate(x, y); g.fillStyle = col; g.fillRect(0, 0, w, h); g.strokeStyle = g.fillStyle = '#fff'; g.lineWidth = 5; g.strokeRect(8, 8, w - 16, h - 16); g.textBaseline = 'middle'; f(w, h); g.restore(); ASIGN[k] = { uv: [(x + 2) / 1024, 1 - (y + h - 2) / 2048, (x + w - 2) / 1024, 1 - (y + 2) / 2048] }; x += w; row = Math.max(row, h); };
  const F = n => { g.font = '700 ' + n + 'px "Barlow Condensed","Arial Narrow",Arial'; }, num = (t, x, y) => { g.fillStyle = '#ffd400'; g.fillText(t, x, y); g.fillStyle = '#fff'; }, arrow = (x, y, a) => { g.save(); g.translate(x, y); g.rotate(a); g.fillRect(-6, -14, 12, 48); g.beginPath(); g.moveTo(0, -40); g.lineTo(24, -8); g.lineTo(-24, -8); g.fill(); g.restore(); };
  const thr = (k, t) => put(k, 620, 190, w => { F(62); const a = Math.min(400, g.measureText(t).width), b = g.measureText('A96').width, x = (w - a - b - 24) / 2; g.fillText(t, x, 62, 400); num('A96', x + a + 24, 62); g.fillRect(30, 108, w - 60, 5); for (const u of [-180, 180]) { g.beginPath(); [[-13, 124], [13, 124], [13, 142], [40, 142], [0, 174], [-40, 142], [-13, 142]].forEach(([p, q], i) => g[i ? 'lineTo' : 'moveTo'](w / 2 + u + p, q)); g.fill(); } });
  const off = (k, l, far) => put(k, 512, 256, () => { F(56); const n = l.length + !!far; [...l, ...far ? [far] : []].forEach((t, i) => g.fillText(t, 130, 128 + (i - (n - 1) / 2) * 62, 350)); arrow(68, 128, -.75); });
  thr('pn-thr', 'Copperworth Docks'); thr('ps-thr', 'The West'); thr('dn-thr', 'Seafront'); thr('ds-thr', "St. Hornham's Park"); for (const [k, l] of [['ps', ["St. Hornham's Park", 'Rushbury']], ['dn', ['Copperworth Docks', 'Branschurch']], ['ds', ['Copperworth Docks', 'Romsley']]]) off(k + '-far', l, '150 yds');
  off('pn-off', ["St. Hornham's Park", 'Chedminster']); off('ds-off', ['Copperworth Docks', 'Romsley']); off('dn-off', ['Copperworth Docks', 'Branschurch']); off('ps-off', ["St. Hornham's Park", 'Rushbury']);
  for (const [k, t] of [['east', 'The East'], ['west', 'The West']]) put(k, 256, 128, () => { F(54); num('A96', 20, 44); F(42); g.fillText(t, 20, 90, 150); arrow(214, 66, 0); });
  for (const [k, a, b] of [['welcome', 'Welcome to', 'RIVERVIEW CITY'], ['leave', 'Leaving Riverview City', 'Thank you for visiting']]) put(k, 512, 160, w => { g.textAlign = 'center'; F(k === 'leave' ? 54 : 44); g.fillText(a, w / 2, k === 'leave' ? 58 : 48, 460); F(k === 'leave' ? 42 : 66); g.fillText(b, w / 2, 110, 460); g.textAlign = 'left'; });
});
const softT = canvasTex(64, 64, g => { const q = g.createRadialGradient(32, 32, 0, 32, 32, 32); q.addColorStop(0, '#fff'); q.addColorStop(.35, '#888'); q.addColorStop(1, '#000'); g.fillStyle = q; g.fillRect(0, 0, 64, 64); });
const addM = o => new T.MeshBasicMaterial({ map: softT, blending: T.AdditiveBlending, transparent: true, depthWrite: false, fog: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8, ...o });
const poolM = addM({ color: 0xffa245 });
// ---------- the A road itself ----------
const AIRLAMP = [], aSigns = new Batch(true), aroadB = { piers: 0, noPier: [], gantries: [] };
own(9613, () => {
  const V = (q, o, y) => new V3(q.x + q.fz * o, y, q.z - q.fx * o), face = (B, p, q, r, s, c, k = 0) => { const n = new V3().crossVectors(q.clone().sub(p), r.clone().sub(p)).normalize(), K = C(c); for (const v of [p, q, r, p, r, s]) { B.p.push(v.x, v.y, v.z); B.n.push(n.x, n.y, n.z); B.c.push(K.r, K.g, K.b); B.u.push(k ? v.x / k : 0, k ? -v.z / k : 0); } };
  const CON1 = '#b9b5aa', CONC2 = '#a7a398', DARK = '#7f7c74', WALL = '#a39d90', STEEL2 = '#8f979d', WHITE = '#f1efe8', flat1 = lam({ map: asphalt, side: T.DoubleSide, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 }), roadM = wetten(flat1), lineM = wetten(lam({ side: T.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 }));
  const over = (x, z, h, w, slipOnly) => { const l = airBits.get(Math.floor(x / 16) * 4096 + Math.floor(z / 16)) || []; return l.some(b => { if (!!b.slip !== slipOnly) return false; const u = x - b.x, v = z - b.z, t = Math.max(0, Math.min(1, (u * b.dx + v * b.dz) / b.q)); return Math.hypot(u - b.dx * t, v - b.dz * t) < b.w + w && Math.abs(b.h + b.dh * t - h) < 1.2; }); };
  const build = (l, W, slip) => { // one length of road: surface, edges, sides, underside
    const step = slip ? 400 : 75; for (let g = 0; g + 1 < l.length; g += step) { const b = new Batch(), rd = new Batch(), mk = new Batch(); for (let i = g; i < Math.min(l.length - 1, g + step); i++) { const p = l[i], q = l[i + 1], low = Math.max(p.h, q.h) < WALLED, base = -.15;
        face(rd, V(p, -W, p.h + .02), V(q, -W, q.h + .02), V(q, W, q.h + .02), V(p, W, p.h + .02), '#fff', 9);
        if (!low) face(b, V(p, -W, p.h - DEEP), V(q, -W, q.h - DEEP), V(q, W, q.h - DEEP), V(p, W, p.h - DEEP), DARK); if (i && low !== Math.max(l[i - 1].h, p.h) < WALLED) face(b, V(p, -W, base), V(p, W, base), V(p, W, p.h - .05), V(p, -W, p.h - .05), WALL);
        for (const s of [-1, 1]) { const o = s * W, u = s * (W + .32), m = V({ x: (p.x + q.x) / 2, z: (p.z + q.z) / 2, fx: p.fx, fz: p.fz }, s * (W + .1), 0), hid = over(m.x, m.z, (p.h + q.h) / 2, slip ? .1 : .1, !slip), key = s < 0 ? 'a' : 'b'; p['hid' + key] = hid; if (hid) continue; const T1 = .92, wall = (o, y0, y1, y2, y3, c) => face(b, V(p, o, y0), V(q, o, y1), V(q, o, y3), V(p, o, y2), c), foot = r => low ? base : r.h - DEEP - .1;
          wall(u, foot(p), foot(q), p.h - .02, q.h - .02, low ? WALL : CONC2); wall(u + s * .1, p.h - .1, q.h - .1, p.h + T1, q.h + T1, CON1); wall(o, p.h, q.h, p.h + T1, q.h + T1, CON1); face(b, V(p, o, p.h + T1), V(q, o, q.h + T1), V(q, u + s * .1, q.h + T1), V(p, u + s * .1, p.h + T1), '#c6c2b7'); face(b, V(p, u, p.h - .1), V(q, u, q.h - .1), V(q, u + s * .1, q.h - .1), V(p, u + s * .1, p.h - .1), CONC2);
          const rail1 = s * (W + .2); for (const y of [T1 + .22]) { wall(rail1 - .04, p.h + y, q.h + y, p.h + y + .09, q.h + y + .09, STEEL2); wall(rail1 + .04, p.h + y, q.h + y, p.h + y + .09, q.h + y + .09, STEEL2); face(b, V(p, rail1 - .04, p.h + y + .09), V(q, rail1 - .04, q.h + y + .09), V(q, rail1 + .04, q.h + y + .09), V(p, rail1 + .04, p.h + y + .09), STEEL2); } { const e = V(p, rail1, 0); b.box(e.x, p.h + T1, e.z, .08, .3, .08, STEEL2, ryOf(p.fx, p.fz)); }
          for (const [r, k] of [[p, -1], [q, 1]]) { const v = l[i + (k < 0 ? -1 : 2)], c = l[i + 1]; if (v && k < 0 && l[i - 1]['hid' + key] || !v) face(b, V(r, o, r.h), V(r, u + s * .1, r.h), V(r, u + s * .1, r.h + T1), V(r, o, r.h + T1), CONC2); } }
        if (!slip) { for (const [o, s] of [[-.28, -1], [.28, 1]]) face(b, V(p, o, p.h), V(q, o, q.h), V(q, o * .6, q.h + .84), V(p, o * .6, p.h + .84), CON1); face(b, V(p, -.17, p.h + .84), V(q, -.17, q.h + .84), V(q, .17, q.h + .84), V(p, .17, p.h + .84), '#c6c2b7');
          const paint = (o, w, h = .035) => face(mk, V(p, o - w / 2, p.h + h), V(q, o - w / 2, q.h + h), V(q, o + w / 2, q.h + h), V(p, o + w / 2, p.h + h), WHITE); for (const s of [-1, 1]) { paint(s * 1.25, .16); if (i % 3 === 0) paint(s * 5, .14); const m = V({ x: (p.x + q.x) / 2, z: (p.z + q.z) / 2, fx: p.fx, fz: p.fz }, s * 9.2, 0); if (!over(m.x, m.z, p.h, .2, true)) paint(s * 8.75, .16); else if (i % 2) paint(s * 8.65, .2); } }
        else if (p.s > slip.d0 && p.s < slip.d1 - 2) for (const s of [-1, 1]) { const o = s * (W - .45); face(mk, V(p, o - .07, p.h + .035), V(q, o - .07, q.h + .035), V(q, o + .07, q.h + .035), V(p, o + .07, p.h + .035), WHITE); } }
      const o = add(rd.build(), roadM, false); o.name = 'a road'; add(b.build(), propMat).name = 'a road sides'; if (mk.p.length) add(mk.build(), lineM, false); }
    const n = slip ? 3 : 2; for (let i = 0; i + 1 < l.length; i += n) { const p = l[i], q = l[Math.min(l.length - 1, i + n)], m = l[Math.min(l.length - 1, i + (n >> 1))], ry = ryOf(q.x - p.x, q.z - p.z), L = Math.hypot(q.x - p.x, q.z - p.z) + .3, lo = Math.min(p.h, q.h), hi = Math.max(p.h, q.h), c = { x: (p.x + q.x) / 2, z: (p.z + q.z) / 2, fx: m.fx, fz: m.fz }, wall = hi < WALLED;
      if (Math.abs(c.x) > 2600 || L < .5) continue; if (lo > .3) solid(c.x, c.z, L, W * 2, lo - .1, wall ? -1 : lo - DEEP, ry).ramp = { deck: true }; for (let j = i; j < Math.min(l.length - 1, i + n); j++) { const a = l[j], b = l[j + 1], l1 = Math.hypot(b.x - a.x, b.z - a.z), y1 = ryOf(b.x - a.x, b.z - a.z); for (const s of [-1, 1]) if (!a['hid' + (s < 0 ? 'a' : 'b')]) { const o = V({ x: (a.x + b.x) / 2, z: (a.z + b.z) / 2, fx: a.fx, fz: a.fz }, s * (W + .21), 0); solid(o.x, o.z, l1 + .1, .42, Math.max(a.h, b.h) + .95, wall ? -1 : lo - DEEP, y1); } } if (!slip) solid(c.x, c.z, L, .5, hi + .84, wall ? -1 : lo - .3, ry); } };
  build(MAIN, AW); for (const S of SLIPS) build(S.q.filter(a => a.s >= S.d0 - .1), SW2, S);
  // supports: about every 27 metres, moved along or in and out so that none stands in a road or on the railway
  const good = (x, z) => roadOut(x, z) > 1.5 && !(at(x, z) & RAIL) && !(at(x + 1, z + 1) & RAIL) && !(at(x - 1, z - 1) & RAIL) && !paths.some(p => p.some((a, i) => i && (() => { const b = p[i - 1], dx = a[0] - b[0], dz = a[1] - b[1], t = clamp(((x - b[0]) * dx + (z - b[1]) * dz) / (dx * dx + dz * dz || 1), 0, 1); return Math.hypot(x - b[0] - dx * t, z - b[1] - dz * t) < 2.4; })()));
  const pier = (q, W, cols, r) => { const ry = ryOf(q.fx, q.fz), top = q.h - DEEP; OBJ('A road support', q.x, q.z, ry, () => { const lo = Math.min(.6 - W, cols[0] - 1), hi = Math.max(W - .6, cols.at(-1) + 1), mid = V(q, (lo + hi) / 2, 0); S.box(mid.x, top - .95, mid.z, 1.5, 1, hi - lo, CONC2, ry); for (const o of cols) { const p = V(q, o, 0), dry1 = at(p.x, p.z) & LAND, y0 = dry1 ? -.2 : -8; S.cyl(p.x, y0, p.z, r, r, top - .95 - y0, CON1, 14); if (dry1) S.cyl(p.x, -.1, p.z, r + .25, r + .25, .3, CONC2, 14); solid(p.x, p.z, r * 1.8, r * 1.8, top, y0, ry); } solid(mid.x, mid.z, 1.5, hi - lo, top, top - .95, ry); }); aroadB.piers++; };
  const place = (l, W, sets, gap, r) => { const L = l.at(-1).s, S = s => { const i = Math.min(l.length - 2, Math.max(0, l.findIndex(q => q.s >= s))); return l[i]; }; let last = -99; for (let s = l[0].s + 6; s < L; s += 1) { if (s - last < gap) continue; let done = false; for (const d of [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 12, 14, 16, 18]) { const q = S(s + d); if (!q || q.h < WALLED + .3 || Math.abs(q.x) > 2400) continue; const cols = sets.find(c => c.every(o => { const p = V(q, o, 0); return good(p.x, p.z); }) && !(W < 5 && over(q.x, q.z, q.h, -1, false))); if (cols) { pier(q, W, cols, r); last = s = q.s; done = true; break; } } if (!done) { if (S(s).h > WALLED + .3 && Math.abs(S(s).x) < 2400) aroadB.noPier.push([S(s).x / K + M.CX | 0, S(s).z / K + M.CY | 0]); s += 12; } } };
  place(MAIN, AW, [[-6, 6], [-4.4, 4.4], [-7.6, 7.6], [-7.6, 4.4], [-4.4, 7.6], [-7.6, 0], [0, 7.6], [-3, 3], [-11.4, 11.4], [-13, 11.4], [-11.4, 13], [-14.5, 12], [-12, 14.5], [-7.6, 12], [-12, 7.6], [-16, 7.6], [-7.6, 16]], 27, .8); for (const S of SLIPS) place(S.q.filter(a => a.s > S.d0 && a.s < S.d1 - 4), SW2, [[0], [-1.2], [1.2]], 21, .75);
  // lights down the middle
  for (let s = 20; s < MAIN.at(-1).s - 20; s += 38) { const q = mainAt(s); let rail1 = false; for (const d of [-9, -5, 0, 5, 9]) for (const o of [-4, 0, 4]) { const p = V(q, o, 0); if (at(p.x + q.fx * d, p.z + q.fz * d) & RAIL && q.h < 6) rail1 = true; } if (rail1 || Math.abs(q.x) > 2000) continue; AIRLAMP.push({ m: mat4(q.x, q.h + .8, q.z, ryOf(q.fx, q.fz)), q }); for (const o of [-1, 1]) { const p = V(q, o * 3, 0); glows.push([p.x, q.h + 9.1, p.z, 3, '#ffc98a']); } }
  { const b = new Batch(); b.cyl(0, 0, 0, .13, .08, 8.5, '#7d858b', 8); for (const s of [-1, 1]) b.box(0, 8.35, s * 1.5, .09, .09, 3, '#7d858b').box(0, 8.25, s * 3, .34, .16, .9, '#5d646a').box(0, 8.2, s * 3, .26, .06, .7, '#fff3d0'); chunk(b.build(), lam(), AIRLAMP, { cell: 300, far: 1300 });
    const pl = inst(new T.PlaneGeometry(24, 19).rotateX(-PI / 2), poolM, AIRLAMP.map(({ q }) => ({ m: new T.Matrix4().makeRotationY(ryOf(q.fx, q.fz)).multiply(new T.Matrix4().makeRotationZ(Math.atan(q.up))).setPosition(q.x, q.h + .09, q.z) })), false, false); pl.frustumCulled = false; aroadB.pool = pl; }
  { const x = X(AR.railEnd) + 5, z = rails[3][0][1]; OBJ('Buffer stop', x, z, 0, () => { for (const s of [-2, 2]) { S.box(x, DECK - .1, z + s, .5, 1.3, 2.2, '#b3262e'); S.box(x - .3, DECK + .75, z + s, .12, .3, 1.8, '#f4f3ec'); } }); }
  // signs
  const W0 = (x, y, z, ry, w, h, i) => { board(aSigns, x + Math.sin(ry) * .08, y, z + Math.cos(ry) * .08, Math.sin(ry), Math.cos(ry), w, h, ASIGN[i].uv); S.box(x, y - h / 2 - .05, z, w + .1, h + .1, .1, '#8b9294', ry); };
  // gantries: a lattice bridge right over the road, its legs outside the barriers and outside any slip road, the signs standing on top
  const unit1 = new T.BoxGeometry(1, 1, 1), ZED = new V3(0, 0, 1), GAL = '#8f979d', SIGNW = { thr: [6.2, 1.9], off: [4.8, 2.4], big: [6.4, 2] };
  const bar = (a, b, t) => { const d = new V3().subVectors(b, a), l = d.length(); S.geo(unit1.clone(), new T.Matrix4().compose(a.clone().add(b).multiplyScalar(.5), new T.Quaternion().setFromUnitVectors(ZED, d.normalize()), new V3(t, t, l)), GAL); };
  const gantry = (s, signs) => { for (const d of [0, 1, -1, 2, -2, 3, -3, 4, -4, 5, -5, 6, -6, 7, -7, 8, -8, 9, -9, 10, -10]) if (Math.abs((((s + d - 20) % 38) + 38) % 38 - 19) <= 11) { s += d; break; } // clear of the lamps down the middle
    const q = mainAt(s), ry0 = ryOf(q.fx, q.fz), y0 = q.h + 5.7, y1 = y0 + 1.25, P = (o, k, y) => new V3(q.x + q.fz * o + q.fx * k, y, q.z - q.fx * o + q.fz * k), leg = side => { let o = AW + 1; const bad = () => [-.6, .6].some(k => { const p = P(side * o, k, 0), d = airAt(p.x, p.z, .75); return d && d.slip || q.h < WALLED && roadOut(p.x, p.z) < .6; }); while (o < 30 && bad()) o += .2; return o; }, hi = leg(1), lo = -leg(-1), base = q.h < WALLED ? -.2 : q.h - 1.15;
    OBJ('A road gantry', q.x, q.z, ry0, () => { const n = Math.round((hi - lo) / 2.1), at1 = i => lo + (hi - lo) * i / n;
      for (const k of [-.55, .55]) { for (const y of [y0, y1]) bar(P(lo - .1, k, y), P(hi + .1, k, y), .17); for (let i = 0; i < n; i++) { const m = (at1(i) + at1(i + 1)) / 2; bar(P(at1(i), k, y0), P(m, k, y1), .1); bar(P(m, k, y1), P(at1(i + 1), k, y0), .1); } }
      for (let i = 0; i <= n; i++) for (const y of [y0, y1]) { bar(P(at1(i), -.55, y), P(at1(i), .55, y), .09); if (i < n) bar(P(at1(i), i % 2 ? -.55 : .55, y), P(at1(i + 1), i % 2 ? .55 : -.55, y), .07); }
      for (const o of [lo, hi]) { for (const k of [-.55, .55]) bar(P(o, k, base), P(o, k, y1 + .1), .24); const m = 4, a = q.h + .6, h = (y0 - a) / m; for (let i = 0; i < m; i++) bar(P(o, i % 2 ? -.55 : .55, a + h * i), P(o, i % 2 ? .55 : -.55, a + h * (i + 1)), .11); const c = P(o, 0, 0); S.box(c.x, base, c.z, 1.9, q.h + .5 - base, .7, CONC2, ry0); solid(c.x, c.z, 1.9, .7, q.h + .5, base, ry0); for (const k of [-.55, .55]) { const e = P(o, k, 0); solid(e.x, e.z, .26, .26, y1, base, ry0); } }
      for (const [side, o, up, k, i] of signs) { const [w, h] = SIGNW[k], f = side > 0 ? -1 : 1, b = y1 - .12 + up, ry = Math.atan2(q.fx * f, q.fz * f), c = P(side * o, .74 * f, 0); W0(c.x, b + h / 2, c.z, ry, w, h, i); const ribs = Math.round(w / 1.5); for (let j = 0; j <= ribs; j++) { const v = side * o + (j / ribs - .5) * (w - .3); bar(P(v, .6 * f, up ? b : y0), P(v, .6 * f, b + h), .1); } for (let j = 0; j < 3; j++) bar(P(side * o - w / 2, .66 * f, b + h * (.15 + j * .35)), P(side * o + w / 2, .66 * f, b + h * (.15 + j * .35)), .06);
        if (!up) for (const v of [-.3, .3]) { const e = P(side * o + v * w, 1.15 * f, 0); S.box(e.x, b - .12, e.z, .22, .16, .34, '#4a5055', ry0); glows.push([e.x, b + .3, e.z, 1, '#fff3cf']); } } }); aroadB.gantries.push({ s, hi, lo, q }); };
  for (const S1 of SLIPS) if (S1.way === 'off') { const at1 = S1.s0 + S1.away * (S1.j === 'pn' ? 13 : 24), thr = [S1.side, 4.6, 0, 'thr', S1.j + '-thr'], first = S1.j === 'pn'; gantry(at1, [thr, [S1.side, 10.4, 0, 'off', S1.j + '-off'], ...first ? [[1, 4.6, 1.95, 'big', 'welcome'], [-1, 5, 0, 'big', 'leave']] : []]); if (!first) gantry(S1.at + S1.away * 105, [thr, [S1.side, 5.3, 1.95, 'off', S1.j + '-far']]); }
  for (const S1 of SLIPS) if (S1.way === 'on') { const q = S1.q.find(a => a.s > 25), ry = Math.atan2(-q.fx, -q.fz), free = v => [-.8, 0, .8].every(k => { const p = V(q, -v, 0), x = p.x + Math.cos(ry) * k, z = p.z - Math.sin(ry) * k; return roadOut(x, z) > .4 && !airAt(x, z, .5); }); let v1 = SW2 + .9; while (v1 < 12 && !free(v1)) v1 += .2; const u = V(q, -v1, 0); OBJ('A road sign', u.x, u.z, ry, () => { const a = [Math.cos(ry), -Math.sin(ry)]; for (const k of [-.7, .7]) S.box(u.x + a[0] * k - Math.sin(ry) * .1, -.1, u.z + a[1] * k - Math.cos(ry) * .1, .1, 3.4, .1, '#7d858b', ry); W0(u.x, 2.75, u.z, ry, 2.5, 1.2, S1.side > 0 ? 'east' : 'west'); solid(u.x, u.z, 1.6, .2, 3.3, -1, ry); }); }
  gantry(mainX(1321), [[-1, 5, 0, 'big', 'welcome'], [1, 5, 0, 'big', 'leave']]);
  aSigns.o = add(aSigns.build(), new T.MeshLambertMaterial({ map: aSignT, emissiveMap: aSignT, emissive: '#fff', emissiveIntensity: .3 }), false);
  // street lamps for the new streets, wherever the old ones don't already do
  for (const e of G.edges) if (e.c < 4) for (const d of [0, 1]) for (let s = e.trim[d] + (d ? 22 : 7); s < e.len - e.trim[1 - d] - 5; s += 34) { const q = G.lane(e, d, s, e.hw + .6); if (Math.abs(oldOut(q[0], q[1]) - .6) < .45 || roadOut(q[0], q[1]) < .4 || !(at(q[0], q[1]) & LAND) || lamps.some(l => Math.hypot(l.x - q[0], l.z - q[1]) < 13)) continue; const a = airAt(q[0], q[1], 1); if (a && a.h - DEEP < 5.8) continue; lamp(q[0], q[1], -q[3], q[2]); }
});

const outer = tracked([]), lands = Object.values(land);
for (let k = 0; k < 2600; k++) { const x = rr(B0.x0 - 620, B0.x1 + 620), z = rr(B0.z0 - 620, B0.z1 + 620); if ((x > B0.x0 - 4 && x < B0.x1 + 4 && z > B0.z0 - 4 && z < B0.z1 + 4) || Math.sin(x * .018) * Math.cos(z * .02) < -.1 || !lands.some(p => inPoly(x, z, p)) || (z < B0.z0 && G0.edges.some(e => e.c < 4 && Math.abs(x - e.p[0][0]) < 14))) continue; OBJ('Tree', x, z, 0, () => outer.push({ m: mat4(x, 0, z, R() * 7, rr(1.1, 2.1)), c: pick(['#5c8a3c', '#6f9a3f', '#4f7d3d', '#4a7434']) })); }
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
const pools = inst(new T.PlaneGeometry(15, 15).rotateX(-PI / 2), poolM, lamps.map(l => ({ m: mat4(l.x, .06, l.z) })), false, false, 400); pools.frustumCulled = false;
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


// ---------- Romsley closes its alleys: each big shop building stretches to the one next door, once the trees and lamp posts are in place ----------
{
  const all = [], cell = new Map(), key = (x, z) => Math.floor(x / 40) + ',' + Math.floor(z / 40), mine = new Map(highs.map(e => [e.ob, e])); for (const ob of objs) { if (ob.name !== 'Shop building') continue; const b = ob.solids[0]; if (!b) continue; const q = { ob, b, x: b.x, z: b.z, ry: Math.atan2(b.s, b.c), w: b.w, d: b.d, e: mine.get(ob), ext: [0, 0], nb: [null, null] }; all.push(q); const g = key(q.x, q.z); cell.has(g) || cell.set(g, []); cell.get(g).push(q); }
  const seen = (p, q) => { const c = Math.cos(p.ry), s = Math.sin(p.ry), at1 = (a, b) => { const o = loc(q.x, q.z, q.ry, a, b), dx = o[0] - p.x, dz = o[1] - p.z; return [dx * c - dz * s, dx * s + dz * c]; }; return at1; };
  for (const p of all) for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const q of cell.get(key(p.x + i * 40, p.z + j * 40)) || []) { if (q === p || Math.abs(Math.atan2(Math.sin(q.ry - p.ry), Math.cos(q.ry - p.ry))) > .45) continue; const T1 = seen(p, q), m = T1(0, q.d), k = m[0] > 0 ? 1 : 0, s = k ? 1 : -1, near1 = T1(-s * q.w, q.d), gap = s * near1[0] - p.w; if (Math.abs(near1[1] - p.d) > 1.8 || gap > HIGH.join || gap < -2.5) continue; if (!p.nb[k] || gap < p.nb[k].gap) p.nb[k] = { q, gap }; }
  const blocked = (p, a, b, skip) => { const o = loc(p.x, p.z, p.ry, a, b), v = at(o[0], o[1]); if (!(v & LAND) || v & (ROAD | RAIL) || paveOut(o[0], o[1]) < .15) return true; return near(o[0], o[1]).some(q => q !== p.b && q !== skip && !q.owner && q.y0 < 5 && pushOut(q, o[0], o[1], .25)); };
  const reach = (p, k, want, skip) => { const s = k ? 1 : -1; let ok = 0; for (let e = .25; ; e += .25) { const a = s * (p.w + Math.min(e, want)); for (let b = -p.d + .1; b <= p.d; b += .45) if (blocked(p, a, b, skip)) return ok; if (blocked(p, a, p.d, skip)) return ok; ok = Math.min(e, want); if (e >= want) return ok; } };
  const got = { closed: 0, left: [] };
  for (const p of all) for (const k of [0, 1]) { const nb = p.nb[k]; if (!nb || !p.e || nb.gap < .02) continue; const both1 = nb.q.e && nb.q.nb[1 - k]?.q === p; p.ext[k] = reach(p, k, Math.max(0, both1 ? nb.gap / 2 : nb.gap) + .03, nb.q.b); }
  for (const p of all) for (const k of [0, 1]) { const nb = p.nb[k]; if (!nb || !p.e || nb.gap < .02 || !(nb.q.e && nb.q.nb[1 - k]?.q === p)) continue; const left = nb.gap - p.ext[k] - nb.q.ext[1 - k]; if (left > .1) { const e = reach(p, k, p.ext[k] + left + .03, nb.q.b); if (e > p.ext[k]) p.ext[k] = e; } } // one side takes up what the other couldn't
  for (const p of all) if (p.e) for (const k of [0, 1]) if (!p.nb[k]) p.ext[k] = Math.max(0, reach(p, k, HIGH.end + .5) - .5);
  for (const p of all) for (const k of [0, 1]) { const nb = p.nb[k]; if (!nb || nb.gap < .3) continue; const left = nb.gap - p.ext[k] - (nb.q.nb[1 - k]?.q === p ? nb.q.ext[1 - k] : 0); if (left < .3) got.closed++; else got.left.push([+left.toFixed(1), !!p.e, !!nb.q.e]); }
  highs.closed = got;
  for (const p of all) { const e = p.e; if (!e) continue; const T1 = e.T, t = T1.info.style, [l, r] = p.ext, w = T1.w + l + r, mid = (r - l) / 2, c = loc(T1.x, T1.z, T1.ry, mid, 0), k = HIGHK[t].reduce((a, b) => Math.abs(Math.log(highW(t, b) / w)) < Math.abs(Math.log(highW(t, a) / w)) ? b : a), sx = w / highW(t, k), b = T1.b, shut = [0, 1].reduce((n, i) => { const q = p.nb[i]; return n + (q && q.gap - p.ext[i] - (q.q.nb[1 - i]?.q === p ? q.q.ext[1 - i] : 0) < 1.5 ? 1 << i : 0); }, 0);
    e.k = k; e.w0 = highW(t, k); e.m = mat4(c[0], 0, c[1], T1.ry, sx, T1.sy, T1.d / HIGH.d); e.s[0] = shut; Object.assign(T1.info, { bays: k, wide: w, shut }); unsolid(b); b.x = c[0]; b.z = c[1]; b.w = w / 2; hash(b);
    const was = making, units = t === 2 ? k : k / 2, nx = Math.sin(T1.ry), nz = Math.cos(T1.ry), [y0, sh0] = HIGH.sign[t], y = y0 * T1.sy, sh = sh0 * T1.sy; making = p.ob; fronting = true;
    const used = []; for (let i = 0; i < units; i++) { const first = T1.shops[t === 3 ? 0 : i] || { i: (T1.info.seed * 7 + i * 11 + 5) % SHOPS.length, c: 0 }; let n = first.i; if (t !== 3) { while (used.includes(n)) n = (n + 5) % SHOPS.length; used.push(n); } const col = PAINT[(n * 3 + (n >> 3)) % 8], a = mid + (i - (units - 1) / 2) * HIGH.unit[t] * sx, open = HIGH.open[t] * sx, sw = Math.min(open - .3, sh * 5), u = n % 2 / 2, v = 1 - ((n >> 1) + 1) / 12, z1 = T1.d / 2, small = t === 0 || t === 6, full = t === 3 ? HIGH.unit[t] * sx + (units > 0 ? (w - HIGH.unit[t] * sx * units) / units : 0) : small ? sw + .16 : open + .1, q = t === 3 ? mid + (i - (units - 1) / 2) * full : a;
      LB(T1.x, T1.z, T1.ry, q, y - sh / 2 - .05, z1 + .06, full, sh + .1, .26, small ? '#1b1c1f' : col); const o = loc(T1.x, T1.z, T1.ry, q, z1 + .2); board(signs, o[0], y, o[1], nx, nz, sw, sh, [u + .002, v + .002, u + .498, v + .0813]);
      const aw = T1.shops[t === 3 ? 0 : i]?.c; if (aw && ![2, 4, 6].includes(t)) for (let j = 0; j < 6; j++) { const g = new T.BoxGeometry(open / 6, .05, 1.5).rotateX(.5), h = loc(T1.x, T1.z, T1.ry, a + (j - 2.5) * open / 6, z1 + .82); S.geo(g, mat4(h[0], y - sh / 2 - .42, h[1], T1.ry), j % 2 ? '#f4ecdc' : aw); } }
    fronting = false; making = was; }
  drawHighs();
}
for (const { T: { x, z, w, d, ry, info, ob } } of towers) info.open = [-1, 1].map(s => [-.35, 0, .35].every(b => { const p = loc(x, z, ry, s * (w / 2 + 1.2), b * d); return !near(p[0], p[1]).some(q => !ob.solids.includes(q) && q.y1 > 3 && (q.w > 2 || q.d > 2) && pushOut(q, p[0], p[1], .6)); })); // which sides are clear
drawTowers();
for (const { T: { x, z, w, d, ry, info, ob, b } } of towers) { // now the alleys are closed, let people in under the front, behind the columns
  const was = making, p = loc(x, z, ry, 0, -TOWER1.deep / 2), end = .7, cols = Math.max(3, Math.round((w - 1.4) / 4.8) | 1); unsolid(b); b.x = p[0]; b.z = p[1]; b.d = (d - TOWER1.deep) / 2; hash(b); making = ob; solid(x, z, w, d, info.h, 4.62, ry);
  for (let i = 0; i <= cols; i++) { const c = loc(x, z, ry, i ? i === cols ? w / 2 - end / 2 : -w / 2 + end / 2 + i * (w - end) / cols : -w / 2 + end / 2, d / 2 - (i % cols ? .3 : TOWER1.deep / 2)); solid(c[0], c[1], i % cols ? .56 : end, i % cols ? .56 : TOWER1.deep, 4.7, -.5, ry); }
  making = was; }
signs.o = add(signs.build(), signM, false); const tradeM = new T.MeshLambertMaterial({ map: tradeT, emissiveMap: tradeT, emissive: 0xffffff, emissiveIntensity: 0 }); trades.o = add(trades.build(), tradeM, false); const berthM = new T.MeshLambertMaterial({ map: berthT, emissiveMap: berthT, emissive: 0xffffff, emissiveIntensity: 0 }); berths.o = add(berths.build(), berthM, false); ringB.o = add(ringB.build(), new T.MeshLambertMaterial({ map: ringT, alphaTest: .5 }), false);
chunk(new T.BoxGeometry(1, 1, 1).translate(0, .5, 0), new T.MeshLambertMaterial(), boxes, { cell: 220, far: 1300 });
for (const k in cellsS) { const [i, j] = k.split(',').map(Number), o = cellsS[k].o = add(cellsS[k].build(), propMat); tiles.push(cellsS[k].tile = { o, x: (i + .5) * 220, z: (j + .5) * 220, far: 2600, from: 0 }); }
glass.o = add(glass.build(), lam({ transparent: true, opacity: .22, depthWrite: false }), false, false);

// ---------- sky, water, hills ----------
const noise = `float hs(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hs(i),hs(i+vec2(1,0)),f.x),mix(hs(i+vec2(0,1)),hs(i+vec2(1,1)),f.x),f.y);}
float fb(vec2 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*ns(p);p=p*2.03+7.1;a*=.5;}return s;}`;
const skyG = { value: 0 }, skyU = { g: skyG, uN: U.night, t: U.time, top: U.top, hor: U.hor, sd: U.sunDir, sc: U.sunCol };
const sky = new T.Mesh(new T.SphereGeometry(4400, 32, 20), new T.ShaderMaterial({ uniforms: skyU, side: T.BackSide, depthWrite: false, vertexShader: 'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader: `varying vec3 d;uniform float uN,t,g;uniform vec3 top,hor,sd,sc;${noise}
void main(){vec3 v=normalize(d);float y=max(v.y,0.);vec3 c=mix(hor,top,pow(smoothstep(0.,.75,y),.62));float s=max(dot(v,sd),0.);
c+=sc*(pow(s,9.)*.22+pow(s,90.)*.4)*(1.-uN);c+=sc*smoothstep(.9993,.9997,s)*9.*(1.-uN);
float m=dot(v,normalize(vec3(-sd.x,max(-sd.y,.12),-sd.z)));c+=vec3(.9,.93,1.)*(smoothstep(.9994,.9997,m)*1.6+pow(max(m,0.),220.)*.12)*uN;
vec2 q=v.xz/(y+.12);float st=step(.9975,hs(floor(v.xz/(y+.35)*210.)));c+=st*smoothstep(.65,1.,uN)*smoothstep(.02,.3,y)*.8;
float k=fb(q*1.25+t*.006),cl=smoothstep(.5,.78,k)*smoothstep(.0,.16,y);vec3 cc=mix(mix(hor,vec3(1.),.45)+sc*pow(s,4.)*.35,hor*.55,smoothstep(.6,.95,k)*.5);c=mix(c,mix(cc,top*1.7+.01,uN),cl*.8);
if(g>0.){vec2 o=v.xz/(y+.2);float a=fb(o*.8+t*.007),b=fb(o*2.1-t*.011+a*1.4);vec3 oc=mix(hor,top,smoothstep(0.,.5,y));oc*=mix(1.,.72+.56*smoothstep(.22,.74,a*.62+b*.38),smoothstep(0.,.2,y));oc+=hor*pow(s,5.)*.14*(1.-uN);c=mix(c,oc,g);} // one unbroken lid of cloud, a little brighter where the sun is behind it
gl_FragColor=vec4(c,1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}` })); sky.frustumCulled = false; sky.renderOrder = -100; scene.add(sky);
const waterM = new T.ShaderMaterial({ uniforms: skyU, vertexShader: 'varying vec3 w;void main(){vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}',
  fragmentShader: `varying vec3 w;uniform float uN,t,g;uniform vec3 top,hor,sd,sc;${noise}
float hh(vec2 p){return ns(p*.22+t*.22)*1.1+ns(p*.6-t*.35)*.5+ns(p*1.7+t*.6)*.16;}
void main(){vec3 V=w-cameraPosition;float D=length(V);V/=D;float e=.25+D*.004,k=1./(1.+D*.012);float h=hh(w.xz);vec3 n=normalize(vec3((h-hh(w.xz+vec2(e,0.)))/e*k,1.,(h-hh(w.xz+vec2(0.,e)))/e*k));
vec3 r=reflect(V,n);r.y=abs(r.y);float f=.06+.94*pow(1.-max(dot(-V,n),0.),4.);vec3 s=mix(hor,top,smoothstep(0.,.6,r.y));
vec3 deep=mix(vec3(.015,.13,.17),vec3(.006,.016,.035),uN);deep=mix(deep,vec3(.05,.068,.07),g*.85*(1.-uN));vec3 c=mix(deep,s,min(f,.85));c+=sc*pow(max(dot(r,sd),0.),140.)*2.2*(1.-uN);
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
const mates = [], toward = { at: null }, focus = { x: X(690), z: Z(430) }, farOff = (x, z) => { if (toward.at) return Math.hypot(x - toward.at.x, z - toward.at.z); let d = Math.hypot(x - focus.x, z - focus.z); for (const m of mates) d = Math.min(d, Math.hypot(x - m.x, z - m.z)); return d; }, M0 = new T.Matrix4(), M1 = new T.Matrix4(), M2 = new T.Matrix4(), tmp = new V3();
const CYC = 8, streets = G.edges.filter(e => e.c < 4 && e.len > 18), OFF = [0, 3, 2.5, 1.75], TOP = [0, 12, 9.5, 7.5];
for (const n of G.nodes) n.ways = n.arms.filter(a => a.e.c < 4 && !(a.e.one && a.dir));
// ---------- roundabouts: how traffic uses them ----------
for (const k of RINGS) for (const q of k.arms) { const a = q.arm; a.e.trim[a.dir] = k.F.line; a.e.walk[a.dir] = [k.F.walk, k.F.walk]; } // told now, after the city has been laid out round the old junction
const phase = (n, t) => { const u = (t + n.id * 3.1) / CYC, f = u % 1; return [n.ways[Math.floor(u) % n.ways.length], f < .72 ? 2 : f < .86 ? 1 : 0]; };
const heads = tracked([]); {
  const b = new Batch(), poles = tracked([]); b.cyl(0, 0, 0, .1, .08, 3.2, '#26343f', 6).box(0, 2.5, 0, .4, 1.2, .4, '#1a1f26');
  for (const n of G.nodes) if (n.signal) for (const a of n.ways) { const d = 1 - a.dir, q = G.lane(a.e, d, a.e.len - a.e.trim[1 - d] + 1, a.e.hw + .6); OBJ('Traffic light', q[0], q[1], ryOf(q[2], q[3]), () => { poles.push({ m: mat4(q[0], 0, q[1], ryOf(q[2], q[3])) }); solid(q[0], q[1], .3, .3, 4); for (let k = 0; k < 3; k++) heads.push({ m: mat4(q[0] - q[2] * .21, 3.5 - k * .38, q[1] - q[3] * .21), n, a, k, c: 0 }); }); }
  chunk(b.build(), lam(), poles, { far: 600 });
}
const headI = inst(new T.SphereGeometry(.14, 8, 6), new T.MeshBasicMaterial(), heads, false, false, 300); heads.forEach((h, i) => h.at = [{ o: headI, i }]); headI.frustumCulled = false;
const paintSignals = t => { let ch = false; heads.forEach((h, i) => { const [a, g] = phase(h.n, t), on = a === h.a ? (g === 2 ? 2 : g === 1 ? 1 : 0) : 0, c = on === h.k ? 1 : 2; if (h.c === c) return; h.c = c; ch = true; headI.setColorAt(i, C((c === 1 ? ['#ff2a20', '#ffb020', '#30ff80'] : ['#3a0d0b', '#3a2a0b', '#0b3018'])[h.k])); }); if (ch) headI.instanceColor.needsUpdate = true; };
const shell = f => { const b = new Batch(); f((pts, w, c) => { const s = new T.Shape(); pts.forEach(([x, y], i) => i ? s.lineTo(x, y) : s.moveTo(x, y)); b.geo(new T.ExtrudeGeometry(s, { depth: w, bevelEnabled: false }).translate(0, 0, -w / 2), null, c); }, b); return b.build(); };
// ---------- wheels that turn: they stay part of the bodywork, marked so the graphics card can spin them ----------
const wheelPart = (b, from, x, y, blur, z = 0) => (b.wh ||= []).push([from / 3, b.p.length / 3, x, y, blur && C(blur).clone(), z]); // these corners belong to the wheel at x, y; blur: the colour they smear into at speed; z: how far out the wheel is, if it steers
const wheelMarks = (b, g) => { // called as the shape is built
  const n = b.p.length / 3, h = new Float32Array(n * 3), q = new Float32Array(b.c); for (const [a, e, x, y, c, z] of b.wh) for (let i = a; i < e; i++) { h.set([x, y, 1 + z], i * 3); if (c) q.set([c.r, c.g, c.b], i * 3); }
  g.setAttribute('wh', new T.BufferAttribute(h, 3)); g.setAttribute('wq', new T.BufferAttribute(q, 3)); g.userData.wheel = b.wh[0][3]; const xs = b.wh.map(w => w[2]); g.userData.base = Math.max(...xs) - Math.min(...xs); // the size of the wheels, and how far apart the axles are
};
const roll = m => { // teach a paint to turn the wheels. spin: x how far round, y how blurred; z, w the same for the back wheels
  m.shadowSide = T.DoubleSide; // the bodies are open underneath, so both sides have to stop the sunlight
  const was = Object.hasOwn(m, 'onBeforeCompile') ? m.onBeforeCompile : null, spin = m.userData.spin = { value: new T.Vector4() }, steer = m.userData.steer = { value: 0 }, plate = m.userData.plate = { value: 0 }; m.customProgramCacheKey = () => was ? m.userData.matte ? 'roll-matte' : 'roll-gloss' : 'roll-plain';
  m.onBeforeCompile = (s, r) => {
    was?.(s, r); s.uniforms.uSpin = spin; s.uniforms.uSteer = steer; s.uniforms.uPlate = plate; s.uniforms.uPlates = { value: PLATET }; const turn = v => `if (wh.z > .5) { float wc = cos(SPIN.x), ws = sin(SPIN.x); ${v} }`;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 wh; attribute vec3 wq;\n#ifdef USE_INSTANCING\nattribute vec3 aSpin;\n#define SPIN aSpin.xy\n#define STEER aSpin.z\n#else\nuniform vec4 uSpin; uniform float uSteer;\n#define STEER uSteer\n#define SPIN (wh.x < 0. ? uSpin.zw : uSpin.xy)\n#endif' + (was ? '' : '\nuniform vec3 diffuse;'))
      .replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\n' + turn('objectNormal.xy = mat2(wc, -ws, ws, wc) * objectNormal.xy; if (wh.z > 1.2) { float sc = cos(STEER), ss = sin(STEER); objectNormal.xz = vec2(objectNormal.x * sc + objectNormal.z * ss, objectNormal.z * sc - objectNormal.x * ss); }'))
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n' + turn('transformed.xy = wh.xy + mat2(wc, -ws, ws, wc) * (transformed.xy - wh.xy); vColor.rgb = mix(color.rgb, wq, SPIN.y)' + (was ? '' : ' / max(diffuse, vec3(.002))') + '; if (wh.z > 1.2) { float sc = cos(STEER), ss = sin(STEER), pz = sign(position.z) * (wh.z - 1.); vec2 d = transformed.xz - vec2(wh.x, pz); transformed.xz = vec2(wh.x + d.x * sc + d.y * ss, pz + d.y * sc - d.x * ss); }')); // (wheels keep their own colour, whatever the paint)
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 pl; varying vec3 vPl;\n#ifdef USE_INSTANCING\nattribute vec3 iS;\n#define REG iS.x\n#else\nuniform float uPlate;\n#define REG uPlate\n#endif').replace('#include <begin_vertex>', '#include <begin_vertex>\nfloat rn = REG - 1.; vPl = vec3(0.); if (pl.z > .5 && rn > -.5) vPl = pl.z < 1.5 ? vec3((mod(rn, 5.) + pl.x) / 5., 1. - (floor(rn / 5. + .001) + 1. - pl.y) * 112. / 2144., 1.) : vec3((mod(rn, 10.) + pl.x) / 10., 1. - (1232. + (floor(rn / 10. + .001) + 1. - pl.y) * 152.) / 2144., 1.);');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D uPlates; varying vec3 vPl;').replace('#include <specularmap_fragment>', 'diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.006), texture2D(uPlates, vPl.xy).r * step(.5, vPl.z));\n#include <specularmap_fragment>'); // the lettering
  }; return m;
};
const hollow = (b, x, r, R, z, floor) => { // open up a front wheel arch, so the wheel has room to steer: cuts a round hole of radius R in everything built so far, and lines it. z: how far out the wheel sits
  const n = 20, deep = z - r * .5 - .15, ring = Array.from({ length: n }, (_, i) => { const a = (i + .5) / n * PI * 2; return [x + Math.cos(a) * R, r + Math.sin(a) * R]; }), out = { p: [], n: [], c: [], u: [] }, rim = [[], []];
  const planes = s => [o => o[2] * s - deep, ...ring.map(([X, Y], i) => { const [U, V] = ring[(i + 1) % n], a = Y - V, c = U - X, l = Math.hypot(a, c); return o => ((o[0] - X) * a + (o[1] - Y) * c) / l; })], both = [1, -1].map(planes);
  const keep = p => { for (let i = 1; i < p.length - 1; i++) for (const o of [p[0], p[i], p[i + 1]]) { out.p.push(o[0], o[1], o[2]); out.n.push(o[3], o[4], o[5]); out.c.push(o[6], o[7], o[8]); out.u.push(o[9], o[10]); } };
  for (let t = 0; t < b.p.length / 9; t++) {
    const tri = [0, 1, 2].map(k => { const i = t * 3 + k; return [...b.p.slice(i * 3, i * 3 + 3), ...b.n.slice(i * 3, i * 3 + 3), ...b.c.slice(i * 3, i * 3 + 3), ...b.u.slice(i * 2, i * 2 + 2)]; }); let bits = [tri];
    both.forEach((cut, side) => { const next = []; for (const bit of bits) { if (cut.some(f => bit.every(o => f(o) <= 1e-6))) { next.push(bit); continue; } let p = bit; for (const f of cut) { if (p.every(o => f(o) >= -1e-6)) continue; const yes = [], no = []; p.forEach((o, i) => { const e = p[(i + 1) % p.length], a = f(o), z = f(e); (a >= 0 ? yes : no).push(o); if (a >= 0 !== z >= 0) { const m = o.map((k, j) => lerp(k, e[j], a / (a - z))); yes.push(m); no.push(m); } }); if (no.length > 2) next.push(no); p = yes; if (p.length < 3) break; } if (p.length > 2) for (const o of p) rim[side].push([o[0], o[1], Math.abs(o[2])]); } bits = next; });
    bits.forEach(keep);
  }
  Object.assign(b, out); const DARK = '#0b0c0e', edge = ring.map(([X, Y]) => [X, Math.max(Y, floor)]);
  [1, -1].forEach((s, side) => { // the lining runs out to wherever the bodywork's edge is
    const far = ring.map(([X, Y]) => { let m = 0; for (const o of rim[side]) if (Math.hypot(o[0] - X, o[1] - Y) < .05) m = Math.max(m, o[2]); return m || z; }), tri = (...P) => { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute((s > 0 ? P : P.reverse()).flat(), 3)); g.computeVertexNormals(); b.geo(g, null, DARK); };
    for (let i = 0; i < n; i++) { const j = (i + 1) % n, [X, Y] = edge[i], [U, V] = edge[j]; if (Y === floor && V === floor) continue; const a = [X, Y, s * deep], c = [U, V, s * deep], d = [U, V, s * far[j]], e = [X, Y, s * far[i]]; tri(a, e, d); tri(a, d, c); tri([x, r, s * deep], a, c); }
    const low = edge.filter(e => e[1] === floor).map(e => e[0]); if (low.length > 1) tri([x, r, s * deep], [Math.min(...low), floor, s * deep], [Math.max(...low), floor, s * deep]);
  });
};
const wheels = (b, xs, z, r) => { for (const x of xs) for (const s of [-z, z]) {
  const part = (f, blur) => { const a = b.p.length; f(); wheelPart(b, a, x, r, blur, x > 0 ? z : 0); }, o = Math.sign(s), R = r * .62, n = r > .4 ? 8 : 5, face = s + o * .136;
  part(() => b.geo(new T.CylinderGeometry(r, r, .24, 12).rotateX(PI / 2), mat4(x, r, s), '#15161a'));
  part(() => b.geo(new T.CylinderGeometry(R, R, .26, 10).rotateX(PI / 2), mat4(x, r, s), '#b9bcc0'), '#85888d');
  part(() => { for (let i = 0; i < n; i++) { const a = i / n * PI * 2, c = Math.cos(a), e = Math.sin(a), l = R * .36, w = R * (n > 5 ? .13 : .16), k = R * .5; b.quad(new V3(x + c * k + e * w * o, r + e * k - c * w * o, face), new V3(c * l, e * l, 0), new V3(-e * w * 2 * o, c * w * 2 * o, 0), '#24262b'); } }, '#85888d'); // slots in the steel, on the outside
} };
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
const LAMPS = { 0: [-.1, .533, .03, .635, .8], 10: [-.055, .533, .035, .665, .86], 11: [-.1, .537, .045, .6, .8], 12: [-.07, .523, .03, .638, .8] }; // where the lights sit: front x, y; back x, y
const lampAt = (o, k, L, f) => { const a = LAMPS[k]; if (!a) return o.set(f ? L / 2 : -L / 2, 0, 0); return f ? o.set(L / 2 + a[0], a[1] - .31, .55) : o.set(-L / 2 + a[2], a[3] - .34, .5); }; // x, lift, height scale
// ---------- the sports cars: a Porsche Boxster (986), Lotus Elise (series 1), Toyota Supra (Mk4), McLaren F1 and Ferrari F355, modelled on photographs, no makers' badges ----------
const sport = ({ len, w, body, cabin, shell = '#fff', sec = hull, sharp = 0, soft = false, tuck = 0, ax, r = .32, rim = '#c9ccd1', spokes = 5, detail = 4, plain, paint, cab, lamps, door, more }) => {
  const crown = plain?.crown || canopy, b = new Batch(), L = len / 2, both = f => { f(-1); f(1); }, BLACK = '#121316', PI2 = PI * 2;
  const smooth = st => { const cut = sharp ? st.findIndex((q, i) => i && i < st.length - 1 && q[5]) : -1; if (cut > 0) return [...smooth(st.slice(0, cut + 1)).slice(0, -1), ...smooth(st.slice(cut).map((q, i) => i ? q : q.slice(0, 5)))]; st = st.map(q => q.slice(0, 5)); const S = [], n = st.length; for (let i = 0; i < n - 1; i++) for (let k = 0; k < detail; k++) S.push(st[i].map((v, e) => { const a = (st[i - 1] || st[i])[e], q = st[i + 1][e], d = (st[i + 2] || st[i + 1])[e], t = k / detail; return .5 * (2 * v + (q - a) * t + (2 * a - 5 * v + 4 * q - d) * t * t + (3 * v - a - 3 * q + d) * t * t * t); })); S.push(st[n - 1]); return S; };
  const put = (p, col) => { const k = C(col); for (let i = 1; i < p.length - 1; i++) for (const o of [p[0], p[i], p[i + 1]]) { b.p.push(o[0], o[1], o[2]); b.n.push(o[3], o[4], o[5]); b.c.push(k.r, k.g, k.b); b.u.push(0, 0); } }, val = (o, [n, d]) => o[0] * n[0] + o[1] * n[1] + o[2] * n[2] - d;
  const skin = (st, sec, base, fill) => { // a smooth skin through cross-sections, with shapes of other colours cut exactly into it; the first in the list wins
    const patches = [], area = (col, pts, u, v, more) => { let A = 0; pts.forEach((p, i) => { const q = pts[(i + 1) % pts.length]; A += p[0] * q[1] - q[0] * p[1]; }); if (A < 0) pts = [...pts].reverse(); patches.push([col, [...pts.map((p, i) => { const q = pts[(i + 1) % pts.length], n = [0, 0, 0]; n[u] = p[1] - q[1]; n[v] = q[0] - p[0]; return [n, n[u] * p[0] + n[v] * p[1]]; }), ...more]]); };
    fill({ side: (col, pts, z = .3) => both(s => area(col, pts, 0, 1, [[[0, 0, s], z]])), end: (d, col, pts, x) => both(s => area(col, pts.map(([z, y]) => [z * s, y]), 2, 1, Array.isArray(x) ? x : [[[d, 0, 0], x]])), top: (col, pts, y) => both(s => area(col, pts.map(([x, z]) => [x, z * s]), 0, 2, [[[0, 1, 0], y]])),
      rect: (a, e, y0, y1, c = 0) => c ? [[a + c, y0], [e - c, y0], [e, y0 + c], [e, y1 - c], [e - c, y1], [a + c, y1], [a, y1 - c], [a, y0 + c]] : [[a, y0], [e, y0], [e, y1], [a, y1]], disc: (x, y, r, q = r) => Array.from({ length: 12 }, (_, i) => [x + Math.cos(i / 12 * PI2) * r, y + Math.sin(i / 12 * PI2) * q]), both, L, BLACK });
    const rings = smooth(st).map(s => { const h = sec(s); return [...h, ...h.slice(0, -1).reverse().map(([z, y]) => [-z, y])].map(([z, y]) => [s[0], y, z]); }), m = rings[0].length, I = []; for (let i = 0; i < rings.length - 1; i++) for (let j = 0; j < m - 1; j++) { const a = i * m + j, c = a + m; I.push(a, c, c + 1, a, c + 1, a + 1); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(rings.flat(2), 3)); g.setIndex(I); g.computeVertexNormals(); const G = g.toNonIndexed(), Q = G.attributes.position.array, N = G.attributes.normal.array, tris = []; if (sharp && sec !== crown) { // edges tighter than this many degrees stay edges
      const F = [], at = new Map(), key = i => [0, 1, 2].map(k => Math.round(Q[i + k] * 1e4)).join(); for (let i = 0; i < Q.length; i += 9) { const f = new V3(Q[i + 3] - Q[i], Q[i + 4] - Q[i + 1], Q[i + 5] - Q[i + 2]).cross(new V3(Q[i + 6] - Q[i], Q[i + 7] - Q[i + 1], Q[i + 8] - Q[i + 2])); F.push([f, f.clone().normalize()]); for (const c of [0, 3, 6]) { const k = key(i + c); at.has(k) ? at.get(k).push(i / 9) : at.set(k, [i / 9]); } }
      const lim = Math.cos(sharp * PI / 180); for (let i = 0; i < Q.length; i += 3) { const me = F[Math.floor(i / 9)][1], n = new V3(); for (const f of at.get(key(i))) if (F[f][1].dot(me) > lim) n.add(F[f][0]); n.normalize().toArray(N, i); } } for (let i = 0; i < Q.length; i += 9) tris.push([0, 3, 6].map(k => [Q[i + k], Q[i + k + 1], Q[i + k + 2], N[i + k], N[i + k + 1], N[i + k + 2]]));
    if (soft && sec !== crown) for (const t of tris) for (const o of t) for (const [R, d] of [[rings[0], -1], [rings.at(-1), 1]]) if (Math.abs(o[0] - R[0][0]) < 1e-5) o.splice(3, 3, d, 0, 0); // the flat tip shades smoothly into the curve round it
    for (const [R, d] of [[rings[0], -1], [rings.at(-1), 1]]) for (let j = 1; j < m - 1; j++) tris.push([R[0], ...(d < 0 ? [R[j], R[j + 1]] : [R[j + 1], R[j]])].map(o => [...o, d, 0, 0]));
    for (const t of tris) { let bits = [t]; for (const [c, cut] of patches) { const next = []; for (const bit of bits) { if (cut.some(q => bit.every(o => val(o, q) <= 1e-6))) { next.push(bit); continue; } let p = bit; const off = []; for (const q of cut) { if (p.every(o => val(o, q) >= -1e-6)) continue; const yes = [], no = []; p.forEach((o, i) => { const e = p[(i + 1) % p.length], a = val(o, q), z = val(e, q); (a >= 0 ? yes : no).push(o); if (a >= 0 !== z >= 0) { const f = o.map((k, j) => lerp(k, e[j], a / (a - z))); yes.push(f); no.push(f); } }); if (no.length > 2) off.push(no); p = yes; if (p.length < 3) break; } if (p.length > 2) { next.push(...off); if (c) put(p, c); } else next.push(bit); } /* a shape that only passes near leaves the panel whole */ bits = next; } for (const p of bits) put(p, base); }
  };
  const S = smooth(body), wide = x => { let i = 0; while (i < S.length - 2 && S[i + 1][0] < x) i++; return lerp(S[i][1], S[i + 1][1], clamp((x - S[i][0]) / (S[i + 1][0] - S[i][0]), 0, 1)); };
  skin(body, sec, '#fff', k => { for (const x of ax) k.side(BLACK, Array.from({ length: 15 }, (_, i) => { const a = lerp(-.5, PI + .5, i / 14); return [x + Math.cos(a) * (r + .035), r + Math.sin(a) * (r + .035)]; }), w / 2 - .2); paint(k); k.side(CARBON, k.rect(ax[0], ax[1], .05, .185)); for (const x of plain ? plain.seams : [door.f, door.b]) k.side(BLACK, k.rect(x - .005, x + .005, plain ? .3 : .2, plain ? plain.belt - .02 : 1)); });
  skin(cabin, crown, shell, cab);
  b.box((ax[0] + ax[1]) / 2, .11, 0, ax[1] - ax[0] - .1, .08, w * .84, CARBON).box(tuck / 2, .14, 0, len - .7 - tuck, .1, w * .5, CARBON);
  if (plain) { hollow(b, ax[1], r, r + .035, w / 2 - .115, .15); wheels(b, ax, w / 2 - .115, r); } else hollow(b, ax[1], r, r + .035, wide(ax[1]) - .123, .1);
  if (!plain) for (const x of ax) for (const s of [-1, 1]) { const o = wide(x) + .012, turns = x > 0 ? o - .135 : 0, disc = (rad, out, d, c, n) => b.geo(new T.CylinderGeometry(rad, rad, d, n).rotateX(PI / 2), mat4(x, r, s * (out - d / 2)), c), smear = '#' + C(rim).clone().lerp(C('#2b2d32').clone(), .55).getHexString(); let at = b.p.length; disc(r, o, .27, CARBON, 18); wheelPart(b, at, x, r, null, turns); at = b.p.length; disc(r * .74, o + .004, .05, '#2b2d32', 16);
    for (let i = 0; i < spokes; i++) b.geo(new T.BoxGeometry(r * .7, r * .19, .03).translate(r * .37, 0, 0).rotateZ(i * PI2 / spokes + .3), mat4(x, r, s * (o + .006)), rim); b.geo(new T.TorusGeometry(r * .72, .014, 4, 18), mat4(x, r, s * (o + .012)), rim); wheelPart(b, at, x, r, smear, turns); at = b.p.length; disc(.05, o + .025, .04, rim, 8); wheelPart(b, at, x, r, null, turns); }
  const pipe = (z, y, rad = .045, x = -L) => b.geo(new T.CylinderGeometry(rad, rad, .16, 10).rotateZ(PI / 2), mat4(x, y, z), '#9a9da2').geo(new T.CylinderGeometry(rad * .75, rad * .75, .01, 10).rotateZ(PI / 2), mat4(x - .082, y, z), '#08090a');
  const plates = (yf, yb, xf = L, xb = -L) => b.box(xf + .012, yf, 0, .02, .1, .46, '#eceae2').box(xb - .012, yb, 0, .02, .1, .46, '#eeb81c');
  const face = (y, z, d = 1) => { z = Math.abs(z); for (let q = 0; q < 1; q += .004) { const x = d * (L - q); let i = 0; while (i < S.length - 2 && S[i + 1][0] < x) i++; const t = clamp((x - S[i][0]) / (S[i + 1][0] - S[i][0]), 0, 1), h = sec(S[i].map((v, e) => lerp(v, S[i + 1][e], t))), hit = []; for (let j = 0; j < h.length - 1; j++) { const [a, e] = [h[j], h[j + 1]]; if ((a[0] - z) * (e[0] - z) <= 0 && a[0] !== e[0]) hit.push(lerp(a[1], e[1], (z - a[0]) / (e[0] - a[0]))); } if (hit.length && y <= Math.max(...hit) && y >= (z < h[0][0] ? h[0][1] : Math.min(...hit))) return x; } return d * L; }; // where the skin is, seen from the front (or the back)
  const glow = (l, y, z, r, col, d = 1, q = r) => { const k = C(col), pt = i => { const a = d * i / 16 * PI2, Y = y + Math.cos(a) * q, Z = z + Math.sin(a) * r; return [face(Y, Z, d) + d * .008, Y, Z]; }, o = [face(y, z, d) + d * .01, y, z]; for (let i = 0; i < 16; i++) for (const p of [o, pt(i), pt(i + 1)]) { l.p.push(...p); l.n.push(d, 0, 0); l.c.push(k.r, k.g, k.b); l.u.push(0, 0); } }; // a lit disc that follows the skin
  const pod = ({ s, d = 1, hole, c, r, tilt = 0, yaw = 0, wall = '#fff', edge, bezel = '#e4e8ea', glass, bulge = .3, back = 0, barrel = .05, n: count = 24, domes = [1, .75, .5, .25] }) => { // a real lamp set in a hole in the skin: walls from the hole's edge down to a round lens that faces where it is told
    if (c[0] === null) c = [face(c[1], c[2], d) - d * back, c[1], c[2]]; const N = hole ? hole.length : count, n = new V3(d * Math.cos(tilt) * Math.cos(yaw), Math.sin(tilt), s * Math.sin(yaw) * Math.cos(tilt)), R = new V3(0, 0, s).addScaledVector(n, -n.z * s).normalize(), U = new V3().crossVectors(n, R); if (U.y < 0) U.negate(); const mid = new V3(c[0], c[1], s * c[2]);
    const on = (rad, i, out = 0) => { const a = i / N * PI2; return mid.clone().addScaledVector(R, Math.cos(a) * rad).addScaledVector(U, Math.sin(a) * rad).addScaledVector(n, out); }, turn = new V3().crossVectors(on(r, 0).sub(mid), on(r, 1).sub(mid)).dot(n) > 0;
    const O = hole && hole.map(([z, y]) => new V3(face(y, z, d), y, s * z)), band = (A, B, col) => { const f = A.map((p, i) => { const q = new V3().crossVectors(A[(i + 1) % N].clone().sub(p), B[i].clone().sub(p)); return (turn ? q : q.negate()).normalize(); }), at = (p, i) => { i = (i + N) % N; const m = f[i].clone().add(f[(i + N - 1) % N]).normalize(); return [p.x, p.y, p.z, m.x, m.y, m.z]; }; for (let i = 0; i < N; i++) { const j = (i + 1) % N, q = [at(A[i], i), at(A[j], j), at(B[j], j), at(B[i], i)]; put(turn ? q : q.reverse(), col); } };
    const ring = (rad, out) => Array.from({ length: N }, (_, i) => on(rad, i, out)), ctr = O && O.reduce((a, p) => a.add(p), new V3()).divideScalar(N);
    if (O) band(O, ring(r * 1.14, -.004), wall); else band(ring(r * 1.14, -barrel), ring(r * 1.14, -.004), bezel); if (edge) band(O.map(p => p.clone().add(new V3(.003 * d, .003, 0))), O.map(p => p.clone().lerp(ctr, .045).add(new V3(.002 * d, .002, 0))), edge);
    band(ring(r * 1.14, -.004), ring(r * 1.1, .012), bezel); band(ring(r * 1.1, .012), ring(r, .008), bezel);
    const dome = k => .008 + r * bulge * (1 - k * k); domes.forEach((k, w) => { const k2 = domes[w + 1] || 0; for (let i = 0; i < N; i++) { const v = (kk, j) => { const p = on(r * kk, j, dome(kk)), m = on(r * kk, j).sub(mid).multiplyScalar(bulge * 2.2 / r).add(n).normalize(); return [p.x, p.y, p.z, m.x, m.y, m.z]; }, q = [v(k, i), v(k, i + 1), v(k2, i + 1), v(k2, i)], a = (i + .5) / N * PI2, u = Math.cos(a) * (k - .125), h = Math.sin(a) * (k - .125); put(turn ? q : q.reverse(), glass(u, h, k)); } });
  };
  const sky = (st, sec) => { const S = smooth(st); return (x, z) => { let i = 0; while (i < S.length - 2 && S[i + 1][0] < x) i++; const t = clamp((x - S[i][0]) / (S[i + 1][0] - S[i][0]), 0, 1), h = sec(S[i].map((v, e) => lerp(v, S[i + 1][e], t))); z = Math.abs(z); let y = -1; for (let j = 0; j < h.length - 1; j++) { const [a, e] = [h[j], h[j + 1]]; if ((a[0] - z) * (e[0] - z) <= 0 && a[0] !== e[0]) y = Math.max(y, lerp(a[1], e[1], (z - a[0]) / (e[0] - a[0]))); } return y; }; }; // how high a skin is above a point
  const flat = (pts, hint, col, even) => { const V = pts.map(p => new V3(...p)), n = new V3(); for (let i = 1; i < V.length - 1; i++) n.add(V[i].clone().sub(V[0]).cross(V[i + 1].clone().sub(V[0]))); n.normalize(); const ok = n.x * hint[0] + n.y * hint[1] + n.z * hint[2] >= 0; if (!ok) n.negate(); if (even) n.set(...hint).normalize(); const P = pts.map(p => [...p, n.x, n.y, n.z]); put(ok ? P : P.reverse(), col); };
  const fine = (M, d = .05) => M.flatMap((p, i) => { const q = M[(i + 1) % M.length], n = Math.max(1, Math.ceil(Math.hypot(q[0] - p[0], q[1] - p[1]) / d)); return Array.from({ length: n }, (_, k) => [lerp(p[0], q[0], k / n), lerp(p[1], q[1], k / n)]); }); // more points along the long edges, so they follow the curve of the skin
  const sideAt = (x, y) => { let i = 0; while (i < S.length - 2 && S[i + 1][0] < x) i++; const t = clamp((x - S[i][0]) / (S[i + 1][0] - S[i][0]), 0, 1), h = sec(S[i].map((v, e) => lerp(v, S[i + 1][e], t))); let z = 0; for (let j = 0; j < h.length - 1; j++) { const [a, e] = [h[j], h[j + 1]]; if ((a[1] - y) * (e[1] - y) <= 0 && a[1] !== e[1]) z = Math.max(z, lerp(a[0], e[0], (y - a[1]) / (e[1] - a[1]))); } return z || h[0][0]; }; // how far out the skin is, seen from the side
  const dig = ({ s = 1, on, d = 1, pts, deep, wall = VOID, floor = VOID, step = .05, surf = skies.body, split }) => { // hollow out a hole cut in the skin: walls going in from its edge to a floor that follows the skin, deep(u, v) below it. on: 'side' [x, y], 'end' [z, y] or 'top' [x, z]
    const P = { side: (u, v, q) => [u, v, s * (sideAt(u, v) - q)], end: (u, v, q) => [face(v, u, d) - d * q, v, s * u], top: (u, v, q) => [u, surf(u, v) - q, s * v] }[on], out = { side: [0, 0, s], end: [d, 0, 0], top: [0, 1, 0] }[on], D = typeof deep === 'number' ? () => deep : deep, F = typeof floor === 'string' ? () => floor : floor, M = fine(pts, step), n = M.length, mid = P(M.reduce((a, p) => a + p[0], 0) / n, M.reduce((a, p) => a + p[1], 0) / n, 0);
    M.forEach((p, i) => { const q = M[(i + 1) % n], A = P(...p, 0), B = P(...q, 0), a = D(...p), e = D(...q); if (a + e > .003) flat([A, B, P(...q, e), P(...p, a)], mid.map((v, k) => v - (A[k] + B[k]) / 2), wall); });
    const us = [...M.map(p => p[0])].sort((a, e) => a - e).filter((u, i, L) => !i || u - L[i - 1] > .002), span = u => { const v = []; M.forEach((p, i) => { const q = M[(i + 1) % n]; if ((p[0] - u) * (q[0] - u) <= 0) v.push(...(p[0] === q[0] ? [p[1], q[1]] : [lerp(p[1], q[1], (u - p[0]) / (q[0] - p[0]))])); }); return [Math.min(...v), Math.max(...v)]; };
    for (let i = 0; i < us.length - 1; i++) { const [a, e] = [us[i], us[i + 1]], A = span(a), E = span(e), K = Math.max(1, Math.ceil(Math.max(A[1] - A[0], E[1] - E[0]) / step)); for (let k = 0; k < K; k++) { const c = (u, R, k) => [u, lerp(R[0], R[1], k / K)], um = (a + e) / 2, Q = [c(a, A, k), c(a, A, k + 1), c(e, E, k + 1), c(e, E, k)], on3 = L => L.map(([u, v]) => P(u, v, D(u, v)));
      if (split) { const yes = [], no = []; Q.forEach((p, i) => { const q = Q[(i + 1) % 4], f = split(...p), g = split(...q); (f >= 0 ? yes : no).push(p); if (f >= 0 !== g >= 0) { const t = f / (f - g), m = [lerp(p[0], q[0], t), lerp(p[1], q[1], t)]; yes.push(m); no.push(m); } }); if (yes.length > 2) flat(on3(yes), out, '#fff'); if (no.length > 2) flat(on3(no), out, VOID); continue; } // paint on one side of a line, black on the other
      flat(on3(Q), out, F(um, lerp(lerp(A[0], A[1], (k + .5) / K), lerp(E[0], E[1], (k + .5) / K), .5))); } } };
  const lit = (l, s, { d = 1, c, back = 0, r, tilt = 0, yaw = 0, bulge = .3 }, rad, col) => { const n = new V3(d * Math.cos(tilt) * Math.cos(yaw), Math.sin(tilt), s * Math.sin(yaw) * Math.cos(tilt)), x = c[0] === null ? face(c[1], c[2], d) - d * back : c[0]; l.geo(new T.CylinderGeometry(rad, rad, .004, 18).applyQuaternion(new T.Quaternion().setFromUnitVectors(new V3(0, 1, 0), n)), mat4(x + n.x * (.011 + r * bulge), c[1] + n.y * (.011 + r * bulge), s * c[2] + n.z * (.011 + r * bulge)), col); }; // the lit part of a lamp made with pod
  const eggs = (x, y, z, [ax, ay, az, aw], col = '#fff', n = 14) => both(s => b.geo(new T.SphereGeometry(1, n, Math.round(n * .7)), mat4(x, y, s * z).multiply(new T.Matrix4().makeScale(.07, .054, .1)), col).geo(new T.SphereGeometry(1, n, Math.round(n * .57)), mat4(x - .049, y, s * z).multiply(new T.Matrix4().makeScale(.012, .039, .075)), '#8fa0aa').box(ax, ay, s * az, .05, .035, aw, col)); // rounded door mirrors on an arm
  const wrap = ({ d = 1, from, prof, col, reach = 9, out = 0 }) => { // a bumper: a profile of [height, how far out] drawn round the end of the car, from one wheel arch to the other
    const P = [[d * L, 0], ...[...(d > 0 ? [...S].reverse() : S)].filter(q => q[0] * d >= from).map(q => [q[0], q[1]])]; let C = [...P.slice(1).reverse().map(([x, z]) => [x, -z]), ...P]; if (reach < 9) C = C.flatMap((p, i) => { const q = C[i + 1], r = Math.abs(p[1]) <= reach ? [p] : []; if (q) for (const e of p[1] < 0 ? [-reach, reach] : [reach]) if ((p[1] - e) * (q[1] - e) < 0) { const t = (e - p[1]) / (q[1] - p[1]); r.push([lerp(p[0], q[0], t), e]); } return r; });
    const N = C.map((p, i) => { const a = C[Math.max(i - 1, 0)], e = C[Math.min(i + 1, C.length - 1)], x = e[1] - a[1], z = a[0] - e[0], n = Math.hypot(x, z) * d; return [x / n * d * d, z / n]; }), R = C.map(([x, z], i) => { const [nx, nz] = N[i], g = Math.sign(nx * d + nz * Math.sign(z) + 1e-9), k = reach < 9 ? 1 : clamp((x * d - from) / .12, 0, 1); return prof.map(([y, o], j) => { const a = prof[Math.max(j - 1, 0)], e = prof[Math.min(j + 1, prof.length - 1)], dy = e[0] - a[0], dq = e[1] - a[1], q = Math.hypot(dy, dq) || 1, v = o > 0 ? o * lerp(.3, 1, k) : o; return [x + g * nx * (v + out), y, z + g * nz * (v + out), g * nx * dy / q, -dq / q, g * nz * dy / q]; }); });
    for (let i = 0; i < R.length - 1; i++) for (let j = 0; j < prof.length - 1; j++) { const Q = [R[i][j], R[i][j + 1], R[i + 1][j + 1], R[i + 1][j]], w = new V3(Q[1][0] - Q[0][0], Q[1][1] - Q[0][1], Q[1][2] - Q[0][2]).cross(new V3(Q[2][0] - Q[0][0], Q[2][1] - Q[0][1], Q[2][2] - Q[0][2])); put(w.x * Q[0][3] + w.y * Q[0][4] + w.z * Q[0][5] > 0 ? Q : Q.reverse(), col); } };
  const slot = (M, X, d, col) => { M = fine(M); const cy = M.reduce((a, p) => a + p[1], 0) / M.length, cz = M.reduce((a, p) => a + p[0], 0) / M.length; M.forEach(([z, y], i) => { const [z2, y2] = M[(i + 1) % M.length]; flat([[face(y, z, d), y, z], [face(y2, z2, d), y2, z2], [X, y2, z2], [X, y, z]], [0, cy - (y + y2) / 2, cz - (z + z2) / 2], col); }); flat(M.map(([z, y]) => [X, y, z]), [d, 0, 0], VOID); }; // a slot going in from the skin to a black back
  const skies = { body: sky(body, sec), cabin: sky(cabin, crown) };
  more({ b, pod, put, flat, slot, dig, eggs, wrap, sideAt, sky: skies, smooth, face, L, both, BLACK, pipe, plates, mirror: (x, y, z, col = '#fff') => both(s => b.box(x, y, s * z, .1, .09, .17, col).box(x - .053, y + .012, s * z, .006, .066, .14, '#8fa0aa').box(x + .01, y - .02, s * (z - .1), .05, .035, .12, col)) });
  const [front, back] = [0, 1].map(i => { const l = new Batch(); both(s => lamps[i](l, s, glow, lit)); return l.build(); });
  if (plain) return { len, w, h: plain.top + .03, g: b.build(), lamps: [front, back], doors: plain.doors.map(([f, e, gf]) => ({ f, b: e, y0: .3, belt: plain.belt, top: plain.top - .03, gf, up: false })) };
  return { len, w, h: Math.max(...cabin.map(g => g[3])) + .02, g: b.build(), lamps: [front, back], doors: [{ y0: .2, ...door }] };
};
const rounded = (pts, r, grow = 0, bend = [0, .25, .5, .75, 1]) => { // a shape with its corners rounded, and made bigger all round by grow
  const n = pts.length, mx = pts.reduce((a, p) => a + p[0], 0) / n, my = pts.reduce((a, p) => a + p[1], 0) / n, hx = Math.max(...pts.map(p => Math.abs(p[0] - mx))), hy = Math.max(...pts.map(p => Math.abs(p[1] - my))); pts = pts.map(([x, y]) => [mx + (x - mx) * (1 + grow / hx), my + (y - my) * (1 + grow / hy)]);
  return pts.flatMap((p, i) => { const a = pts[(i + n - 1) % n], e = pts[(i + 1) % n], to = q => { const d = Math.hypot(q[0] - p[0], q[1] - p[1]), t = Math.min(r / d, .48); return [lerp(p[0], q[0], t), lerp(p[1], q[1], t)]; }, A = to(a), E = to(e); return bend.map(t => [0, 1].map(k => (1 - t) * (1 - t) * A[k] + 2 * t * (1 - t) * p[k] + t * t * E[k])); }); };
const ringOf = (z, y, r, q = r, n = 24) => Array.from({ length: n }, (_, i) => [z + Math.cos(i / n * PI * 2) * r, y + Math.sin(i / n * PI * 2) * q]);
const VOID = '#0d0b09', CLOTH = '#2a2b2f', SPLIT = '#ff2018', SPLENS = '#cfdade', SPAMB = '#dd7a1a', SPRED = '#a3161a', orb = (l, x, y, z, r, col, d) => l.geo(new T.CylinderGeometry(r, r, .02, 12).rotateZ(PI / 2), mat4(x, y, z), col);
const ELISE = { // the Elise's lamps, seen from the front as [z, y]: the egg-shaped cover (leaning out at the top, narrower at the bottom), the scoop round the small lamp, the mouth, and where each lamp stands
  big: g => Array.from({ length: 28 }, (_, i) => { const a = i / 28 * PI * 2, u = Math.cos(a) * (.1 + g) * (1 + .1 * Math.sin(a)), v = Math.sin(a) * (.102 + g); return [.59 + u * .94 + v * .34, .592 + v * .94 - u * .34]; }),
  small: Array.from({ length: 24 }, (_, i) => { const a = i / 24 * PI * 2; return [.392 + Math.cos(a) * .06, .499 + Math.sin(a) * .041]; }), mouth: Array.from({ length: 28 }, (_, i) => { const a = (i + .5) / 28 * PI * 2, c = Math.cos(a), q = Math.sin(a); return [Math.sign(c) * Math.abs(c) ** .5 * .335, .317 + Math.sign(q) * Math.abs(q) ** .6 * .068]; }),
  tail: z => Array.from({ length: 24 }, (_, i) => { const a = i / 24 * PI * 2; return [z + Math.cos(a) * .064, .672 + Math.sin(a) * .068]; }), lampX: z => z > .5 ? -1.765 : -1.822, vent: rounded([[.2, .322], [.44, .332], [.515, .42], [.17, .426]], .035), pipes: rounded([[-.105, .305], [.105, .305], [.115, .418], [-.115, .418]], .03), well: [[-.4, -.1], [-.4, .44], [-1.36, .47], [-1.4, .47], [-1.4, -.1]],
  bonnet: rounded([[1.02, .045], [1.02, .3], [1.22, .24], [1.22, .045]], .03), scoop: rounded([[-.64, .52], [-.5, .5], [-.4, .6], [-.47, .69], [-.61, .675]], .06),
  lamp: [1.545, .602, .598], dot: [1.712, .502, .394], spot: [1.848, .317, .272] };
const ULTRA = { // the Supra's lamps: the clear cover over the front ones, each light under it, and the round ones at the back
  lens: [[.342, .515], [.57, .526], [.755, .548], [.762, .574], [.735, .606], [.67, .633], [.57, .648], [.44, .649], [.366, .63], [.332, .578]],
  front: [[.433, .58, .06, .1, 0], [.578, .582, .044, .08, .1], [.686, .581, .032, .065, .25]].map(([z, y, r, back, yaw]) => ({ c: [null, y, z], r, back, yaw, tilt: .75, bulge: .3 })),
  tail: [[.315, .047, 0, .02], [.43, .053, .05, .022], [.548, .053, .15, .03], [.663, .049, .3, .04]].map(([z, R, yaw, back]) => ({ d: -1, R, c: [null, .705, z], r: R * .84, back, yaw, bulge: .4 })),
  mouth: rounded([[-.47, .262], [.47, .262], [.54, .372], [-.54, .372]], .03), duct: rounded([[.655, .262], [.76, .275], [.79, .345], [.632, .34]], .02), vent: ringOf(-.765, .45, .052, .095, 20) };
const JABBER = { // the Boxster's lamps, intakes and plate recess
  big: { c: [null, .65, .7], r: .05, back: .05, tilt: .7, yaw: .35, bulge: .35 }, small: { c: [null, .578, .558], r: .019, back: .025, tilt: .6, yaw: .15, bulge: .4 },
  duct: rounded([[.35, .252], [.67, .262], [.71, .322], [.35, .322]], .025), scoop: rounded([[-.75, .53], [-.64, .5], [-.57, .66], [-.6, .74], [-.73, .72]], .05), plate: rounded([[-.35, .415], [.35, .415], [.35, .56], [-.35, .56]], .04) };
const RAGAZZO = { // the F355's round lamps, fog lamps, grille and scoops
  tail: [.465, .655].map(z => ({ d: -1, c: [null, .672, z], r: .06, back: .012, bulge: .3 })), fog: { c: [null, .278, .545], r: .029, back: .022, bulge: .3 },
  grille: rounded([[-.5, .325], [.5, .325], [.5, .43], [-.5, .43]], .035), slit: rounded([[-.64, .383], [.64, .383], [.64, .412], [-.64, .412]], .012), scoop: rounded([[.66, .5], [.1, .56], [-.3, .6], [-.385, .585], [-.4, .48], [-.34, .433], [-.2, .44], [.5, .478]], .03), glass: [[-1.3, -.36], [-1.3, .36], [-.64, .43], [-.64, -.43]] };
const MERLIN = { // the McLaren F1's lamps, mouths, slots and the scallop behind each front wheel
  cover: rounded([[.47, .575], [.485, .535], [.77, .545], [.8, .6], [.775, .69], [.64, .695]], .02), lamps: [[.7, .617, .05, .2, .085], [.572, .598, .04, .05, .075]].map(([z, y, r, yaw, back]) => ({ c: [null, y, z], r, yaw, back, tilt: .65, bulge: .3 })),
  mouth: rounded([[.45, .215], [.77, .225], [.79, .3], [.47, .306]], .03), duct: ringOf(.385, .262, .036, .034, 18), dip: [[1.37, -.2], [1.37, .2], [1.64, .12], [1.64, -.12]],
  panel: rounded([[-.77, .582], [.77, .582], [.77, .752], [-.77, .752]], .06), tail: [[.675, .4], [.522, .12]].map(([z, yaw]) => ({ d: -1, c: [null, .667, z], r: .06, yaw, back: .012, bulge: .35 })), slots: [.474, .524].flatMap(y => [[.05, .26], [.31, .52], [.58, .755]].map(([a, e]) => rounded([[a, y], [e, y], [e, y + .03], [a, y + .03]], .01))), under: [[-.46, .312], [.46, .312], [.4, .43], [-.4, .43]],
  side: rounded([[.84, .565], [.26, .235], [-.36, .655]], .025), in: (x, y) => clamp(((x - .26) * .33 - (y - .235) * .58) / -.448, 0, 1) }; // in: 0 along the edge by the wheel, 1 at the back corner
KIND.push(
  sport({ len: 4.32, w: 1.8, ax: [-1.135, 1.28], r: .32, soft: true, shell: CLOTH, // Boxster: the same soft curve front and back, "fried egg" headlamps, a black fabric hood
    sec: ([x, w, yb, ys, yc]) => { const t = clamp((-x - .7) / .7, 0, 1), k = t * t * (3 - 2 * t), m = (a, b) => lerp(a, b, k), up = (a, b) => lerp(yb, ys, m(a, b)); // the back is a dome: the boot is highest in the middle and rolls down over the shoulders into the lamps
      return [[w * m(.94, .87), yb], [w * m(.985, .965), up(.22, .2)], [w, up(.5, .46)], [w * m(.985, .98), up(.75, .7)], [w * m(.95, .935), up(.91, .88)], [w * m(.87, .845), ys], [w * m(.72, .66), lerp(ys, yc, m(.25, .48)) + .012], [w * m(.42, .36), lerp(ys, yc, m(.85, .84)) + .012], [0, yc + .014]]; },
    body: [[-2.16, .26, .285, .6, .67], [-2.145, .43, .27, .632, .713], [-2.105, .57, .255, .672, .77], [-2.03, .69, .24, .71, .822], [-1.92, .78, .22, .75, .868], [-1.76, .848, .197, .783, .9], [-1.5, .888, .167, .823, .918], [-1.135, .9, .15, .865, .915], [-.5, .875, .14, .84, .865], [.1, .865, .14, .8, .835], [.7, .875, .14, .795, .8], [1.28, .895, .15, .8, .745], [1.52, .886, .153, .755, .693], [1.69, .85, .158, .702, .649], [1.845, .777, .165, .637, .602], [1.975, .685, .172, .577, .561], [2.07, .585, .18, .525, .522], [2.125, .475, .19, .485, .492], [2.15, .36, .2, .46, .468], [2.16, .22, .215, .435, .445]],
    cabin: [[-1.3, .46, .85, .925], [-.95, .61, .85, 1.05], [-.5, .675, .84, 1.2], [-.1, .69, .82, 1.265], [.2, .69, .8, 1.235], [.55, .685, .78, 1.05], [1, .62, .74, .775]], door: { f: .84, b: -.5, belt: .84, top: 1.2, gf: .55, up: false },
    paint: ({ side, end, top, rect, disc, BLACK }) => {
      const LINE = '#17181b', oval = (z, y, r, q = r) => Array.from({ length: 22 }, (_, i) => [z + Math.cos(i / 22 * (PI * 2)) * r, y + Math.sin(i / 22 * (PI * 2)) * q]);
      // the headlamps, front to back: a glint, the big round light up in the wing, a small one by the bonnet and the amber corner in the toe
      const E = (c, p) => end(1, c, p, 1.4), toe = [[.45, .497], [.74, .505], [.66, .69], [.6, .665], [.545, .605], [.45, .57]];
      E(null, oval(.7, .65, .07, .056)); E('#2a3138', oval(.7, .65, .08, .065));
      E(null, oval(.558, .578, .027, .02)); E('#2a3138', oval(.558, .578, .037, .028));
      E(SPAMB, [[.45, .515], [.453, .505], [.463, .499], [.655, .5], [.668, .543], [.45, .54]]); E('#2a3138', [[.45, .54], [.668, .543], [.674, .549], [.45, .546]]); E('#2a3138', [[.655, .5], [.662, .5], [.675, .546], [.668, .546]]);
      const lamp = (c, g) => { E(c, oval(.7, .615, .125 + g, .108 + g)); E(c, rounded(toe, .03, g)); }; lamp('#75848f', 0); lamp('#c6ced3', .006); lamp(LINE, .013);
      // the nose: where the bonnet and the bumper meet, two slatted ducts and a black lip
      end(1, LINE, rect(-.1, .46, .512, .518), 1.8); top(LINE, [[.98, .65], [1.5, .565], [1.5, .557], [.98, .642]], .5); top(LINE, [[1.5, .565], [2.07, .452], [2.07, .444], [1.5, .557]], .4); side(LINE, rect(1.63, 1.87, .548, .554));
      end(1, null, JABBER.duct, 1.6); end(1, CARBON, rect(-.1, 1, .1, .212), 1.6); side(SPAMB, rounded([[1.65, .508], [1.79, .512], [1.79, .54], [1.65, .54]], .008));
      // the tail: lamps that wrap round the corners, amber over red, a dark hollow for the plate
      const tail = [[.45, .675], [.5, .628], [.95, .638], [.95, .76], [.78, .805], [.62, .775]];
      const near = g => { const P = [[-1.93, .6], [-1.86, .65], [-1.825, .71], [-1.835, .76], [-1.885, .8], [-1.97, .83]]; return P.slice(1).map((q, i) => { const p = P[i], dx = q[0] - p[0], dy = q[1] - p[1], n = Math.hypot(dx, dy), a = [-dy / n, dx / n, 0]; return [a, a[0] * p[0] + a[1] * p[1] - g]; }); }; // how far forward they reach along the side: only just round the corner, with a rounded edge
      const amb = [[.51, .702], [.95, .71], [.95, .76], [.78, .805], [.62, .775]]; end(-1, SPAMB, rounded(amb, .02), near(0)); end(-1, SPRED, rounded(tail, .035), near(0)); end(-1, LINE, rounded(tail, .04, .009), near(.009));
      end(-1, null, JABBER.plate, 1.9); end(-1, LINE, rect(-.1, .5, .69, .696), 1.8); top(LINE, [[-2.14, .53], [-1.42, .64], [-1.42, .632], [-2.14, .522]], .69); end(-1, CARBON, rect(-.1, 1, .1, .218), 1.45); end(-1, CARBON, rounded([[-.2, .1], [.2, .1], [.13, .305], [-.13, .305]], .04), 2);
      side(LINE, rect(-1.9, -1.485, .63, .636)); top(LINE, rect(-1.402, -1.395, 0, .64), .5); top(SPRED, rounded([[-1.47, -.24], [-1.47, .24], [-1.435, .26], [-1.435, -.26]], .01), .5);
      side(null, JABBER.scoop); side(LINE, rounded([[-.75, .53], [-.64, .5], [-.57, .66], [-.6, .74], [-.73, .72]], .05, .01)); side('#9fa3a8', rounded([[-.44, .725], [-.3, .725], [-.3, .757], [-.44, .757]], .014)); },
    cab: ({ side, top, rect }) => { top(TINT, [[.27, 0], [.27, .5], [.9, .54], [.9, 0]], .7); side(TINT, rounded([[-.42, .87], [.72, .85], [.3, 1.13], [-.1, 1.165], [-.36, 1.12]], .04), .3); side('#17181b', [[-.5, .7], [1.1, .7], [.74, .856], [-.45, .876]], .3); top('#fff', [[.17, 0], [.17, .75], [1.1, .75], [1.1, 0]], .7); top('#2b3238', rounded([[-.98, -.36], [-.98, .36], [-.66, .4], [-.66, -.4]], .07), 1); },
    lamps: [(l, s, glow, lit) => { lit(l, s, JABBER.big, .03, '#fff'); lit(l, s, JABBER.small, .012, '#fff'); }, (l, s, glow) => { for (const z of [.6, .68]) glow(l, .668, s * z, .03, SPLIT, -1); }],
    more: ({ b, both, pipe, pod, dig, face }) => {
      both(s => { pod({ s, ...JABBER.big, hole: ringOf(.7, .65, .07, .056), wall: '#c3ccd2', bezel: '#f1f4f5', glass: (u, h, k) => k < .3 ? '#fbfcfc' : h > .3 ? '#dbe5ea' : '#93a3ad' }); pod({ s, ...JABBER.small, hole: ringOf(.558, .578, .027, .02), wall: '#c3ccd2', bezel: '#f1f4f5', glass: (u, h, k) => h > .2 ? '#eef3f5' : '#a4b1b9' }); // round lamps set down into the big ones
        dig({ s, on: 'end', pts: JABBER.duct, deep: .1 }); for (const y of [.274, .297]) for (let i = 0; i < 6; i++) { const [p, q] = [.365 + i * .054, .419 + i * .054], x = (face(y, p) + face(y, q)) / 2 - .03; b.box(x, y, s * (p + q) / 2, .012, .006, .058, '#4a4e54', -s * Math.atan2(face(y, p) - face(y, q), .054)); }
        dig({ s, on: 'side', pts: JABBER.scoop, deep: x => .09 * clamp((-.56 - x) / .12, 0, 1), wall: '#fff', floor: x => x > -.63 ? '#fff' : VOID, step: .03 }); }); dig({ on: 'end', d: -1, pts: JABBER.plate, deep: .035 });
      b.box(2.17, .35, 0, .02, .1, .46, '#eceae2').box(-2.148, .438, 0, .02, .1, .46, '#eeb81c'); for (const [q, x, c] of [[1, -2.07, '#9a9da2'], [.8, -2.075, '#08090a']]) b.geo(new T.CylinderGeometry(1, 1, .16, 18).rotateZ(PI / 2), mat4(x, .245, 0).multiply(new T.Matrix4().makeScale(1, .05 * q, .1 * q)), c);
      both(s => b.geo(new T.SphereGeometry(1, 14, 10), mat4(.6, .93, s * .89).multiply(new T.Matrix4().makeScale(.07, .058, .11)), '#fff').geo(new T.SphereGeometry(1, 14, 8), mat4(.551, .93, s * .89).multiply(new T.Matrix4().makeScale(.012, .042, .08)), '#8fa0aa').box(.62, .875, s * .79, .05, .04, .14, '#fff')); } }),
  sport({ len: 3.73, w: 1.74, ax: [-1.155, 1.145], r: .3, spokes: 6, soft: true, tuck: .5, // Elise: tiny, tall wings with round lamps standing up in deep egg-shaped bowls, small lamps in scoops of their own, spotlights in the ends of the mesh, a black top and a scoop behind each door
    sec: ([x, w, yb, ys, yc]) => { const t = clamp((x - .7) / .5, 0, 1), k = t * t * (3 - 2 * t), m = (a, b) => lerp(a, b, k), up = f => lerp(yb, ys, f), over = f => lerp(ys, yc, f), r = clamp((-x - 1.2) / .5, 0, 1); return [[w * lerp(.9, .8, r), yb], [w * lerp(.985, .95, r), up(.25)], [w, up(.5)], [w * m(.965, .975), up(m(.82, .78))], [w * m(.92, .91), up(m(.92, .94))], [w * m(.86, .77), over(0) + .006 * k], [w * m(.66, .56), over(m(.35, .34)) + .005], [w * m(.4, .34), over(m(.85, .87)) + .01], [0, yc + .015]]; }, // from the front wheels on, the wings stand up in a rounded ridge with the bonnet low between them
    body: [[-1.865, .28, .29, .735, .765], [-1.852, .45, .26, .755, .78], [-1.81, .59, .24, .785, .797], [-1.73, .705, .222, .82, .812], [-1.6, .79, .205, .853, .822], [-1.42, .845, .183, .875, .825], [-1.155, .865, .16, .88, .822], [-.6, .83, .14, .785, .79], [-.1, .8, .13, .67, .76], [.4, .815, .13, .68, .73], [.8, .84, .13, .73, .68], [1.145, .855, .14, .755, .63], [1.42, .832, .15, .728, .572], [1.53, .8, .155, .686, .541], [1.615, .762, .16, .616, .515], [1.7, .708, .165, .537, .489], [1.775, .635, .17, .485, .464], [1.83, .53, .178, .45, .443], [1.855, .42, .187, .428, .427], [1.865, .3, .2, .405, .412]],
    cabin: [[-1.36, .52, .79, .84], [-1.05, .6, .79, .94], [-.72, .635, .78, 1.045], [-.38, .655, .76, 1.12], [0, .66, .74, 1.13], [.25, .655, .72, 1.05], [.6, .64, .69, .87], [.98, .54, .64, .67]], door: { f: .62, b: -.4, belt: .74, top: 1.08, gf: .4, up: false },
    paint: ({ side, end, top, rect, disc, BLACK }) => { end(1, null, ELISE.big(0), 1.3); end(1, '#0d0e10', ELISE.big(.009), 1.3); end(1, null, ELISE.small, 1.4); end(1, null, ELISE.mouth.filter(p => p[0] > -.2), 1.7); end(1, CARBON, rect(-.1, 1, .1, .205), 1.5); top(null, ELISE.bonnet, .5); side(null, ELISE.scoop);
      for (const z of [.48, .622]) end(-1, null, ELISE.tail(z), 1.5); end(-1, null, ELISE.vent, 1.6); end(-1, null, ELISE.pipes, 1.7); // holes for the lamps, the grilles and the exhaust
      end(-1, SPRED, disc(.565, .372, .031), 1.5); end(-1, '#5c1013', disc(.565, .372, .036), 1.5);
      side(BLACK, [[-.4, .27], [.75, .25], [.72, .29], [-.4, .31]]); },
    cab: ({ side, top, rect }) => { top(TINT, [[.16, 0], [.16, .5], [.82, .49], [.82, 0]], .62); top(null, ELISE.well, .6); side(TINT, [[-.2, .79], [.66, .74], [.25, .98], [0, 1.04], [-.19, 1.04]], .3); top('#17181b', [[-.21, 0], [-.21, .75], [.9, .75], [.9, 0]], .62); },
    lamps: [(l, s) => { for (const [[x, y, z], r, t, w] of [[ELISE.lamp, .034, .3, .1], [ELISE.spot, .024, .06, 0]]) l.geo(new T.CylinderGeometry(r, r, .004, 16).rotateZ(PI / 2 + t).rotateY(-s * w), mat4(x + .034 * r / .034, y + .012 * (t > .1), s * z), '#fff'); }, (l, s) => l.geo(new T.CylinderGeometry(.027, .027, .004, 16).rotateZ(PI / 2).rotateY(s * .1), mat4(ELISE.lampX(.48) - .031, .672, s * .482), SPLIT)], more: ({ b, pod, put, flat, slot, dig, eggs, sky, face, both, plates }) => {
      // behind the seats: the roof stops at a hoop, with an upright window set in under it and a buttress running back into each wing
      const W = -.345, H = -.4, inner = x => lerp(.44, .47, clamp((H - x) / .96, 0, 1)), ZS = Array.from({ length: 17 }, (_, i) => (i - 8) / 8), lip = z => sky.cabin(H, z), glassTop = z => lip(z) - .05;
      for (let i = 0; i < 16; i++) { const [u, v] = [ZS[i] * .44, ZS[i + 1] * .44], g = z => clamp(z, -.405, .405); flat([[H, lip(u), u], [H, lip(v), v], [W, glassTop(v), v], [W, glassTop(u), u]], [-.5, -1, 0], '#fff'); flat([[W, .74, u], [W, .74, v], [W, glassTop(v), v], [W, glassTop(u), u]], [-1, 0, 0], '#0c0d0f');
        flat([[W - .004, .78, g(u)], [W - .004, .78, g(v)], [W - .004, glassTop(v) - .022, g(v)], [W - .004, glassTop(u) - .022, g(u)]], [-1, 0, 0], '#2c3b45'); }
      both(s => { flat(rounded([[s * .14, .78], [s * .33, .78], [s * .31, .985], [s * .16, .985]], .06).map(([z, y]) => [W - .007, y, z]), [-1, 0, 0], '#12181d'); // a headrest seen through it
        const X = Array.from({ length: 25 }, (_, i) => lerp(W, -1.36, i / 24)); for (let i = 0; i < 24; i++) { const [p, q] = [X[i], X[i + 1]], hi = x => Math.max(sky.cabin(Math.min(x, H), inner(x)) - (x > H ? .05 * (x - H) / (W - H) : 0), sky.body(x, inner(x)) - .03), lo = x => sky.body(x, inner(x)) - .04; flat([[p, hi(p), s * inner(p)], [q, hi(q), s * inner(q)], [q, lo(q), s * inner(q)], [p, lo(p), s * inner(p)]], [0, 0, -s], '#fff'); } });
      b.geo(new T.CylinderGeometry(.04, .044, .022, 16).rotateX(PI / 2 - .2), mat4(-.6, .925, .582), '#c9ced2').geo(new T.CylinderGeometry(.026, .026, .03, 12).rotateX(PI / 2 - .2), mat4(-.6, .926, .583), '#8d959b'); // the fuel cap
      { // the engine cover, a little proud of the deck and rounded at the back, with a pair of vents and a pair of slots
        const xs = [-.35, -.42, -.46, -.55, -.64, -.68, -.73, -.77, -.86, -.96, -1.06, -1.16, -1.25, -1.32, -1.37, -1.4, -1.415], vs = [-1, -.975, -.9, -.8, -.6, -.4, -.2, -.1, 0, .1, .2, .4, .6, .8, .9, .975, 1], half = x => x > -1 ? .415 : .415 * Math.sqrt(Math.max(.02, 1 - ((-x - 1) / .42) ** 2)), up = x => lerp(.05, .01, clamp((-x - .4) / .9, 0, 1));
        const P = (x, v) => { const z = v * half(x), rib = Math.max(0, 1 - Math.abs(v) / .1) * .008 * clamp((x + 1.1) / .3, 0, 1); return new V3(x, sky.body(x, z) + .004 + up(x) * (1 - v ** 6) + rib, z); }, N = (x, v) => { const e = .01, a = P(x + e, v).sub(P(x - e, v)), w = Math.abs(v) > .98 ? Math.sign(v) * .98 : v, c = P(x, w + e).sub(P(x, w - e)); return c.cross(a).normalize(); };
        for (let i = 0; i < xs.length - 1; i++) for (let j = 0; j < vs.length - 1; j++) { const x = (xs[i] + xs[i + 1]) / 2, v = Math.abs(vs[j] + vs[j + 1]) / 2, vent = v > .1 && v < .8 && (x < -.46 && x > -.68 || x < -.73 && x > -.77), Q = [[xs[i], vs[j]], [xs[i], vs[j + 1]], [xs[i + 1], vs[j + 1]], [xs[i + 1], vs[j]]].map(([x, v]) => { const p = P(x, v), n = N(x, v); if (n.y < 0) n.negate(); return [p.x, p.y, p.z, n.x, n.y, n.z]; }), w = new V3(Q[1][0] - Q[0][0], Q[1][1] - Q[0][1], Q[1][2] - Q[0][2]).cross(new V3(Q[2][0] - Q[0][0], Q[2][1] - Q[0][1], Q[2][2] - Q[0][2])); put(w.y > 0 ? Q : Q.reverse(), v > .975 || i === xs.length - 2 ? '#17181b' : vent ? VOID : '#fff'); } }
      { // the lip along the tail: it follows the curve of the back and fades out over the wings
        const n = 28, R = Array.from({ length: n + 1 }, (_, i) => { const z = lerp(-.715, .715, i / n), q = clamp((1 - Math.abs(z) / .715) * 2.6, 0, 1), k = q * q * (3 - 2 * q), x = face(.72, z, -1), y = lerp(sky.body(x + .03, z), .836, k); return [[x + .2, sky.body(x + .2, z) - .003, z], [x - .03 * k, y, z], [x - .034 * k, y - .016 * k, z], [x + .012, .775, z]]; });
        for (let i = 0; i < n; i++) [[-.06, 1, 0], [-1, .1, 0], [-.6, -1, 0]].forEach((h, j) => flat([R[i][j], R[i + 1][j], R[i + 1][j + 1], R[i][j + 1]], h, '#fff', true)); }
      b.box(-1.872, .738, 0, .02, .022, .27, '#8d1216');
      both(s => { for (const [z, a, e] of [[.48, '#c3161c', '#ff6a5e'], [.622, '#d9700f', '#ff9a35']]) pod({ s, d: -1, hole: ELISE.tail(z), c: [ELISE.lampX(z), .672, z], r: .049, tilt: 0, yaw: z > .5 ? .22 : .1, bezel: '#2a1a16', bulge: .5, glass: (u, h, k) => k < .3 && z > .5 ? e : h > .45 ? e : a });
        slot(ELISE.vent.map(([z, y]) => [s * z, y]), -1.81, -1, VOID); for (let i = 0; i < 11; i++) b.box(-1.815, .328, s * (.185 + i * .03), .006, .088, .005, '#50565c'); for (let i = 0; i < 4; i++) b.box(-1.816, .336 + i * .022, s * .335, .006, .005, .31, '#50565c');
        b.geo(new T.CylinderGeometry(.041, .041, .12, 16).rotateZ(PI / 2), mat4(-1.82, .362, s * .05), '#b4b9bd').geo(new T.CylinderGeometry(.033, .033, .004, 16).rotateZ(PI / 2), mat4(-1.882, .362, s * .05), '#08090a'); }); slot(ELISE.pipes, -1.775, -1, VOID);
      { const U = [[-1.47, .67, .192], [-1.6, .63, .207], [-1.73, .56, .224], [-1.81, .47, .242], [-1.852, .36, .262], [-1.862, .24, .285]]; for (let i = 0; i < 5; i++) { const [p, q] = [U[i], U[i + 1]]; flat([[p[0], p[2], -p[1]], [p[0], p[2], p[1]], [q[0], q[2], q[1]], [q[0], q[2], -q[1]]], [-.2, -1, 0], '#17181b'); } } // a dark floor under the tail
      const flute = (u, h, k) => k < .3 ? '#f7fafb' : h < -.35 ? '#8fa1ac' : Math.floor((u + 1) * 6) % 2 ? '#e3ebef' : '#b4c4cd';
      both(s => { pod({ s, hole: ELISE.big(0), c: ELISE.lamp, r: .07, tilt: .3, yaw: .1, edge: '#c9d2d7', glass: flute }); // the big ones
        pod({ s, hole: ELISE.small, c: ELISE.dot, r: .043, tilt: .22, yaw: .06, bezel: '#5a6268', bulge: .55, glass: (u, h, k) => k < .3 ? '#e9c79a' : h > .3 ? '#f1f3f3' : '#b9c0c3' }); // the small ones, back in their scoops
        const [x, y, z] = ELISE.spot; b.geo(new T.CylinderGeometry(.052, .046, .06, 18).rotateZ(-PI / 2), mat4(x - .03, y, s * z), '#2b2e32').geo(new T.TorusGeometry(.049, .006, 6, 18).rotateY(PI / 2), mat4(x, y, s * z), '#dfe4e7').geo(new T.SphereGeometry(1, 16, 10), mat4(x, y, s * z).multiply(new T.Matrix4().makeScale(.017, .046, .046)), '#c3d0d8'); });
      { const M = ELISE.mouth, X = 1.822, O = M.map(([z, y]) => new V3(face(y, Math.abs(z)), y, z)), n = M.length; O.forEach((p, i) => { const q = O[(i + 1) % n], N = new V3(0, .32 - (p.y + q.y) / 2, -(p.z + q.z) / 2 * .3).normalize(), v = (o, x) => [x, o.y, o.z, N.x, N.y, N.z], Q = [v(p, p.x), v(q, q.x), v(q, X), v(p, X)], w = new V3().crossVectors(new V3(q.x - p.x, q.y - p.y, q.z - p.z), new V3(X - q.x, 0, 0)); put(w.dot(N) > 0 ? Q : Q.reverse(), VOID); }); // the mouth goes in, with a mesh at the back of it
        b.box(X - .01, .24, 0, .02, .15, .68, VOID); for (let i = -9; i < 10; i++) b.box(X + .006, .25, i * .033, .006, .13, .006, '#4a4f55'); for (let i = 0; i < 6; i++) b.box(X + .007, .258 + i * .023, 0, .006, .005, .64, '#4a4f55'); }
      plates(.125, .6, 1.868, -1.869); eggs(.45, .85, .84, [.46, .79, .72, .22]);
      both(s => { dig({ s, on: 'top', pts: ELISE.bonnet, deep: x => lerp(.02, .06, clamp((x - 1.02) / .2, 0, 1)), wall: '#fff' }); for (let i = 0; i < 4; i++) { const x = 1.055 + i * .042; b.box(x, sky.body(x, .15) - .022, s * .15, .006, .006, .24 - i * .012, '#4a4f55'); } // the vents in the bonnet
        dig({ s, on: 'side', pts: ELISE.scoop, deep: x => .1 * clamp((-.4 - x) / .17, 0, 1), wall: '#fff', floor: x => x > -.52 ? '#fff' : VOID, step: .03 }); }); } }),
  sport({ len: 4.52, w: 1.83, ax: [-1.25, 1.3], r: .33, soft: true, tuck: .45, rim: '#a9acb2', // Supra: a long rounded bonnet over a deep bumper, low clear lamps with three round lights, four round lights a side and the tall hoop of a wing
    sec: ([, w, yb, ys, yc]) => [[w * .94, yb], [w * .985, lerp(yb, ys, .22)], [w, lerp(yb, ys, .5)], [w * .985, lerp(yb, ys, .75)], [w * .95, lerp(yb, ys, .91)], [w * .88, ys], [w * .74, lerp(ys, yc, .3) + .012], [w * .4, lerp(ys, yc, .85) + .014], [0, yc + .016]],
    body: [[-2.26, .28, .335, .745, .79], [-2.245, .43, .315, .775, .82], [-2.205, .55, .302, .822, .858], [-2.13, .66, .285, .862, .892], [-2.02, .755, .26, .898, .911], [-1.87, .83, .226, .92, .92], [-1.67, .885, .182, .938, .93], [-1.25, .915, .15, .935, .92], [-.6, .89, .14, .87, .885], [0, .875, .14, .83, .865], [.6, .88, .14, .81, .835], [1.3, .915, .15, .775, .775], [1.65, .885, .154, .706, .714], [1.8, .84, .157, .663, .675], [1.93, .775, .162, .615, .64], [2.05, .685, .167, .565, .592], [2.14, .595, .173, .52, .55], [2.205, .5, .182, .485, .513], [2.245, .38, .195, .457, .482], [2.26, .24, .21, .435, .455]],
    cabin: [[-2.02, .57, .88, .92], [-1.5, .735, .89, 1.07], [-1, .775, .87, 1.2], [-.5, .775, .85, 1.265], [-.1, .79, .83, 1.255], [.3, .81, .81, 1.11], [.88, .8, .77, .82]], door: { f: .74, b: -.6, belt: .86, top: 1.2, gf: .45, up: false },
    paint: ({ side, end, top, rect, disc, BLACK }) => {
      const LINE = '#17181b', ring = (z, y, r, q = r) => Array.from({ length: 20 }, (_, i) => [z + Math.cos(i / 20 * (PI * 2)) * r, y + Math.sin(i / 20 * (PI * 2)) * q]), lens = ULTRA.lens;
      const E = (c, p) => end(1, c, p, 1.5); E(null, rounded(lens, .03)); E('#0d0e10', rounded(lens.map(([z, y]) => [z, y - .003]), .032, .01));
      // the bumper: a wide mouth, an amber lamp over a duct at each corner, a black lip
      end(1, null, ULTRA.mouth, 1.9); end(1, null, ULTRA.duct, 1.6);
      end(1, SPAMB, rounded([[.635, .355], [.8, .362], [.8, .402], [.625, .398]], .014), 1.6); end(1, BLACK, rounded([[.655, .262], [.76, .275], [.812, .41], [.615, .406]], .03), 1.6); end(1, CARBON, rect(-.1, 1, .1, .238), 1.66);
      side(LINE, rect(1.64, 1.93, .546, .552)); top(LINE, [[2.02, .686], [.86, .735], [.86, .728], [2.02, .679]], .5); top(LINE, rect(2.128, 2.135, 0, .37), .4);
      for (const { c: [, y, z], R } of ULTRA.tail) { end(-1, null, ring(z, y, R), 1.7); end(-1, '#6d2a2c', ring(z, y, R + .005), 1.7); }
      const tail = [[.27, .645], [.71, .632], [.77, .7], [.725, .782], [.35, .776], [.235, .73]]; end(-1, '#2a0f12', rounded(tail, .05), 1.7); end(-1, BLACK, rounded(tail, .055, .01), 1.7);
      end(-1, '#8b9298', rounded([[-.14, .838], [.14, .838], [.14, .862], [-.14, .862]], .01), 1.9); end(-1, LINE, rect(-.1, .27, .722, .729), 1.9); top(LINE, [[-2.25, .667], [-1.8, .6], [-1.8, .593], [-2.25, .66]], .7); side(LINE, rect(-1.866, -1.86, .2, .8)); // the boot shuts between the lamps, a third of the way down them, with a slim brake light above
      side(null, ULTRA.vent); side(SPAMB, disc(.845, .63, .026)); side(BLACK, rect(-.5, -.36, .745, .77)); },
    cab: ({ side, top, rect }) => { top(TINT, [[.02, 0], [.02, .53], [.3, .625], [.74, .735], [.84, .4], [.85, 0]], .75); side(TINT, [[-.52, .91], [.52, .87], [.12, 1.13], [-.3, 1.17], [-.52, 1.16]], .3); side(TINT, rounded([[-1.2, .945], [-.57, .915], [-.57, 1.158], [-.8, 1.115]], .05), .3); side('#08090a', rounded([[-1.25, .925], [.58, .857], [.13, 1.145], [-.3, 1.185], [-.6, 1.174], [-.83, 1.125]], .04), .3); top(TINT, rounded([[-1.73, -.52], [-1.73, .52], [-.84, .55], [-.84, -.55]], .1), .9); top('#08090a', rounded([[-1.73, -.52], [-1.73, .52], [-.84, .55], [-.84, -.55]], .1, .025), .9); },
    lamps: [(l, s, glow, lit) => { for (const o of ULTRA.front) lit(l, s, o, o.r * .55, '#fff'); }, (l, s, glow, lit) => { for (const o of ULTRA.tail.slice(1, 3)) lit(l, s, o, o.r * .8, SPLIT); }],
    more: ({ b, put, smooth, face, both, pipe, pod, dig, slot }) => {
      both(s => { dig({ s, on: 'end', pts: rounded(ULTRA.lens, .03), deep: .17, wall: '#23282c', floor: '#929da3' }); // the headlamps: a silver bowl under the edge of the cover, with the three lights standing in it
        ULTRA.front.forEach((o, i) => pod({ s, ...o, bezel: i ? '#d9dfe2' : '#f4f6f6', barrel: .07, glass: (u, h, k) => k < .3 ? '#eef3f5' : h > .25 ? (i ? '#7f929d' : '#d3e0e8') : i ? '#36424b' : '#8ba3b2' }));
        ULTRA.tail.forEach((o, i) => pod({ s, ...o, hole: ringOf(o.c[2], .705, o.R, o.R, 20), wall: '#2a0f12', bezel: '#4a1c1f', glass: (u, h, k) => { const [c, e] = [['#dedcd6', '#fbfcfc'], [SPRED, '#e2575a'], [SPRED, '#e2575a'], [SPAMB, '#ffb050']][i]; return h > .4 && k < .9 ? e : c; } }));
        dig({ s, on: 'end', pts: ULTRA.duct, deep: .1 }); dig({ s, on: 'side', pts: ULTRA.vent, deep: x => .02 + .06 * clamp((-.71 - x) / .1, 0, 1), step: .03 }); });
      slot(ULTRA.mouth, 2.08, 1, VOID); for (let i = 0; i < 4; i++) b.box(2.1, .278 + i * .024, 0, .012, .005, .96, '#3d4146'); for (let i = -7; i < 8; i++) b.box(2.098, .262, i * .064, .008, .108, .005, '#33373b'); b.box(2.27, .4, 0, .02, .1, .46, '#eceae2').box(-2.274, .483, 0, .02, .185, .31, '#eeb81c'); pipe(-.55, .25, .062, -2.1); // the rear plate is the squarer, two-line kind
      { const prof = [[.425, 0], [.405, .022], [.37, .032], [.328, .03], [.308, 0]], N = 24, R = Array.from({ length: N + 1 }, (_, i) => { const z = lerp(-.8, .8, i / N), k = Math.min(1, (1 - Math.abs(z) / .8) * 5), e = .01, dx = (face(.38, z + e, -1) - face(.38, z - e, -1)) / (2 * e), n = Math.hypot(1, dx); return prof.map(([y, o], j) => { const a = prof[Math.max(j - 1, 0)], c = prof[Math.min(j + 1, 4)], v = new V3(-(a[0] - c[0]) / n, (c[1] - a[1]) * Math.max(k, .2), dx * (a[0] - c[0]) / n).normalize(); return [face(Math.max(y, .35), z, -1) - o * k + (o ? 0 : .012), y, z, v.x, v.y, v.z]; }); }); for (let i = 0; i < N; i++) for (let j = 0; j < 4; j++) put([R[i][j], R[i][j + 1], R[i + 1][j + 1], R[i + 1][j]], '#fff'); } // the ledge along the bottom of the bumper
      { const U = [[-1.6, .84, .172], [-1.87, .77, .23], [-2.02, .7, .264], [-2.13, .61, .29], [-2.205, .5, .307], [-2.245, .38, .32]]; for (let i = 0; i < U.length - 1; i++) { const [a, e] = [U[i], U[i + 1]], v = ([x, z, y], s) => [x, y, z * s, -.2, -.98, 0]; put([v(a, -1), v(a, 1), v(e, 1), v(e, -1)], '#17181b'); } } // a dark floor under the tail, sweeping up from the back wheels
      both(s => b.geo(new T.SphereGeometry(1, 14, 10), mat4(.5, .93, s * .885).multiply(new T.Matrix4().makeScale(.075, .06, .11)), '#fff').geo(new T.SphereGeometry(1, 14, 8), mat4(.449, .93, s * .885).multiply(new T.Matrix4().makeScale(.012, .042, .08)), '#8fa0aa').box(.52, .875, s * .79, .05, .04, .14, '#fff'));
      // the wing: one hoop, broad where it stands on the back and thinner over the top
      const half = [[.68, .87, -1.85, .36, .05], [.677, .95, -1.885, .3, .046], [.66, 1.04, -1.925, .255, .042], [.622, 1.115, -1.965, .235, .04], [.56, 1.166, -2.005, .225, .038], [.465, 1.194, -2.045, .22, .036], [.27, 1.21, -2.09, .22, .035], [0, 1.214, -2.11, .22, .035]], H = smooth(half), P = [...H, ...H.slice(0, -1).reverse().map(([z, ...q]) => [-z, ...q])];
      const R = P.map(([z, y, x, c, t], i) => { const a = P[Math.max(i - 1, 0)], e = P[Math.min(i + 1, P.length - 1)], dz = e[0] - a[0], dy = e[1] - a[1], d = Math.hypot(dz, dy), nz = dy / d, ny = -dz / d; return [[.5, .15], [.3, .5], [-.1, .5], [-.5, .12], [-.5, -.12], [-.1, -.5], [.3, -.5], [.5, -.15]].map(([u, v]) => { const n = new V3(u * .5, v * 2 * ny, v * 2 * nz).normalize(); return [x + u * c, y + v * t * ny, z + v * t * nz, n.x, n.y, n.z]; }); });
      for (let i = 0; i < R.length - 1; i++) for (let j = 0; j < 8; j++) { const k = (j + 1) % 8; put([R[i][j], R[i][k], R[i + 1][k], R[i + 1][j]], '#fff'); } } }),
  sport({ len: 4.29, w: 1.84, ax: [-1.45, 1.27], r: .33, soft: true, tuck: .5, // McLaren F1: a teardrop cabin with the driver in the middle, a scoop on the roof, lamps under dark glass, deep scallops behind the front wheels and a black mesh tail
    sec: ([x, w, yb, ys, yc]) => { const t = clamp((x - .7) / .6, 0, 1), k = t * t * (3 - 2 * t), m = (a, b) => lerp(a, b, k), up = f => lerp(yb, ys, f), over = f => lerp(ys, yc, f); return [[w * .9, yb], [w * .985, up(.22)], [w, up(.5)], [w * .98, up(.77)], [w * .94, up(.92)], [w * m(.87, .82), ys + .004 * k], [w * m(.69, .6), over(m(.35, .32)) + .007], [w * .4, over(.85) + .012], [0, yc + .015]]; },
    body: [[-2.145, .56, .3, .755, .8], [-2.13, .68, .29, .775, .815], [-2.09, .775, .27, .802, .835], [-2.01, .845, .25, .835, .855], [-1.88, .89, .225, .872, .87], [-1.7, .912, .19, .9, .88], [-1.45, .92, .16, .91, .882], [-.9, .905, .14, .85, .855], [-.3, .88, .13, .76, .805], [.3, .872, .13, .72, .765], [.8, .89, .13, .742, .7], [1.27, .912, .14, .757, .625], [1.5, .9, .148, .715, .578], [1.68, .87, .153, .654, .537], [1.83, .82, .158, .584, .497], [1.96, .75, .163, .514, .462], [2.055, .66, .17, .458, .432], [2.115, .55, .18, .42, .408], [2.14, .42, .19, .398, .392], [2.145, .3, .2, .383, .38]],
    cabin: [[-1.72, .3, .86, .885], [-1.3, .5, .84, .985], [-.75, .625, .82, 1.085], [-.25, .675, .77, 1.135], [.15, .685, .73, 1.115], [.6, .67, .68, .955], [1, .6, .63, .77], [1.3, .48, .59, .635]], door: { f: .86, b: -.48, belt: .78, top: 1.08, gf: .5, up: true },
    paint: ({ side, end, top, rect, disc, BLACK }) => { const LINE = '#17181b', M = MERLIN;
      end(1, null, M.cover, 1.35); end(1, LINE, rounded([[.47, .575], [.485, .535], [.77, .545], [.8, .6], [.775, .69], [.64, .695]], .02, .008), 1.35); end(1, null, M.mouth, 1.6); end(1, null, M.duct, 1.7);
      end(1, SPAMB, rect(.42, .545, .383, .405), 1.7); end(1, SPLENS, rect(.545, .635, .383, .405), 1.7); end(1, BLACK, rounded([[.41, .374], [.645, .374], [.645, .414], [.41, .414]], .01), 1.7);
      end(1, LINE, rect(-.1, .9, .338, .343), 1.7); end(1, CARBON, rounded([[.44, .182], [.76, .186], [.76, .197], [.44, .194]], .005), 1.6); end(1, CARBON, [[-.3, .1], [.3, .1], [.25, .226], [-.25, .226]], 1.9); // the bumper sits higher in the middle
      top(null, [[1.37, 0], [1.37, .2], [1.64, .12], [1.64, 0]], .4); top(LINE, [[1.3, .31], [1.84, .25], [1.84, .243], [1.3, .303]], .4); top(LINE, [[1.835, 0], [1.842, 0], [1.842, .25], [1.835, .25]], .4);
      end(-1, null, M.panel, 1.75); for (const q of M.slots) end(-1, null, q, 1.75); end(-1, null, M.under, 1.9); end(-1, LINE, rounded(M.panel, .001, .006), 1.75); end(-1, SPRED, rounded([[.66, .425], [.75, .425], [.75, .45], [.66, .45]], .006), 1.75);
      side(null, M.side); for (let i = 0; i < 5; i++) top(null, rect(-2 + i * .046, -1.974 + i * .046, 0, .27), .5); for (const z of [.36, .43]) top(BLACK, rounded([[-1.9, z], [-1.62, z], [-1.62, z + .032], [-1.9, z + .032]], .012), .5); side(SPAMB, disc(.93, .59, .02)); },
    cab: ({ side, top, rect }) => { top(TINT, [[.09, 0], [.09, .48], [.6, .555], [1.12, .5], [1.12, 0]], .55); side(TINT, rounded([[-.4, .85], [.8, .765], [.38, .945], [.05, 1.03], [-.38, 1.035]], .03), .3); side(TINT, rounded([[-1.02, .9], [-.47, .855], [-.47, 1.03], [-.72, .995]], .03), .3); top('#121316', rounded([[-1.2, .065], [-1, .065], [-1, .09], [-1.2, .09]], .01), .85); top('#121316', rounded([[-.92, .065], [-.72, .065], [-.72, .09], [-.92, .09]], .01), .85); top(TINT, rounded([[-1.46, .115], [-1.44, .3], [-.62, .43], [-.6, .115]], .03), .85); },
    lamps: [(l, s, glow, lit) => { for (const o of MERLIN.lamps) lit(l, s, o, o.r * .55, '#fff'); }, (l, s, glow, lit) => lit(l, s, MERLIN.tail[1], .044, SPLIT)], more: ({ b, both, plates, pipe, pod, put, flat, dig, eggs, sky, sideAt }) => { const M = MERLIN;
      both(s => { dig({ s, on: 'end', pts: M.cover, deep: .15, floor: '#262b30' }); for (const o of M.lamps) pod({ s, ...o, bezel: '#c9d0d4', barrel: .06, glass: (u, h, k) => k < .3 ? '#fbfcfc' : h > .3 ? '#dfe8ec' : '#93a3ad' }); // two lamps under dark glass
        dig({ s, on: 'end', pts: M.mouth, deep: .12 }); dig({ s, on: 'end', pts: M.duct, deep: .07, wall: '#fff', step: .03 });
        for (const o of M.tail) { const am = o.c[2] > .6; pod({ s, ...o, barrel: .05, bezel: '#2a2c30', glass: (u, h, k) => h > .45 && k < .95 ? (am ? '#ffb050' : '#e2575a') : k < .3 ? (am ? '#f0922c' : '#c3262a') : am ? SPAMB : SPRED }); } for (const q of M.slots) dig({ s, on: 'end', d: -1, pts: q, deep: .04 });
        dig({ s, on: 'side', pts: M.side, deep: (x, y) => .12 * (1 - M.in(x, y)) ** 1.2, wall: '#fff', split: (x, y) => M.in(x, y) - .16 }); // the scallop: it runs in from the door and opens behind the wheel, with a blade across it
        const B = Array.from({ length: 9 }, (_, i) => { const t = i / 8, x = lerp(-.2, .56, t), y = lerp(.585, .412, t), z = sideAt(x, y); return [x, y, z - .004 * (1 - t), z - .12 * (1 - M.in(x, y)) ** 1.2]; }); for (let i = 0; i < 8; i++) { const [p, q] = [B[i], B[i + 1]], v = (o, k, h) => [o[0], o[1] + h, s * o[k]]; flat([v(p, 2, .009), v(q, 2, .009), v(q, 3, .009), v(p, 3, .009)], [0, 1, 0], '#fff'); flat([v(p, 2, -.009), v(q, 2, -.009), v(q, 3, -.009), v(p, 3, -.009)], [0, -1, 0], '#fff'); flat([v(p, 2, -.009), v(q, 2, -.009), v(q, 2, .009), v(p, 2, .009)], [0, 0, s], '#fff'); }
        b.box(.64, .73, s * .82, .055, .14, .03, '#fff'); for (const z of [.115, .205]) pipe(s * z, .365, .037, -2.045); });
      dig({ on: 'end', d: -1, pts: M.panel, deep: .045, step: .07 }); for (let i = 0; i < 6; i++) b.box(-2.118, .6 + i * .025, 0, .01, .006, .86, '#34383d'); dig({ on: 'end', d: -1, pts: M.under, deep: .1 }); dig({ on: 'top', pts: M.dip, deep: x => .05 * clamp((1.64 - x) / .24, 0, 1), wall: '#fff', floor: x => x > 1.42 ? '#fff' : VOID });
      for (let i = 0; i < 5; i++) dig({ on: 'top', pts: [[-2 + i * .046, -.27], [-2 + i * .046, .27], [-1.974 + i * .046, .27], [-1.974 + i * .046, -.27]], deep: .022, step: .1 });
      { // the scoop on the roof: open at the front, melting into the spine behind
        const X = Array.from({ length: 13 }, (_, i) => lerp(.02, -.85, i / 12)), Z = [-1, -.95, -.85, -.6, -.3, 0, .3, .6, .85, .95, 1], hw = x => lerp(.17, .1, clamp((.02 - x) / .87, 0, 1)), up = x => { const t = clamp((.02 - x) / .87, 0, 1); return .052 * (1 - t * t * (3 - 2 * t)); }, P = (x, v) => new V3(x, sky.cabin(Math.min(x, -.02), v * hw(x)) - .003 + up(x) * (1 - v ** 8), v * hw(x)), N = (x, v) => { const e = .01, a = P(x + e, v).sub(P(x - e, v)), w = clamp(v, -.96, .96), c = P(x, w + e).sub(P(x, w - e)).cross(a).normalize(); return c.y < 0 ? c.negate() : c; };
        for (let i = 0; i < 12; i++) for (let j = 0; j < 10; j++) { const Q = [[X[i], Z[j]], [X[i], Z[j + 1]], [X[i + 1], Z[j + 1]], [X[i + 1], Z[j]]].map(([x, v]) => { const p = P(x, v), n = N(x, v); return [p.x, p.y, p.z, n.x, n.y, n.z]; }), w = new V3(Q[1][0] - Q[0][0], Q[1][1] - Q[0][1], Q[1][2] - Q[0][2]).cross(new V3(Q[2][0] - Q[0][0], Q[2][1] - Q[0][1], Q[2][2] - Q[0][2])); put(w.y > 0 ? Q : Q.reverse(), '#fff'); }
        for (let j = 0; j < 10; j++) { const lo = v => { const p = P(.02, v); return [.018, p.y - up(.02) * (1 - v ** 8) - .004, p.z]; }, hi = v => { const p = P(.02, v); return [.018, p.y, p.z]; }, mid = v => { const p = hi(v); return [.018, Math.max(lo(v)[1], p[1] - .009), p[2]]; }; flat([lo(Z[j]), lo(Z[j + 1]), mid(Z[j + 1]), mid(Z[j])], [1, 0, 0], VOID); flat([mid(Z[j]), mid(Z[j + 1]), hi(Z[j + 1]), hi(Z[j])], [1, 0, 0], '#fff'); } }
      { const U = [[-1.75, .8, .2], [-1.88, .79, .226], [-2.01, .75, .251], [-2.09, .69, .271], [-2.13, .6, .291], [-2.143, .5, .301]]; for (let i = 0; i < 5; i++) { const [p, q] = [U[i], U[i + 1]]; flat([[p[0], p[2], -p[1]], [p[0], p[2], p[1]], [q[0], q[2], q[1]], [q[0], q[2], -q[1]]], [-.2, -1, 0], VOID); } } // a dark floor under the tail
      plates(.236, .617, 2.143, -2.14); eggs(.62, .9, .85, [.64, .84, .81, .06]); } }),
  sport({ len: 4.25, w: 1.92, ax: [-1.25, 1.2], r: .33, sharp: 42, // F355: a crisp wide wedge of a nose over an upright bumper, long scoops in the doors, sails either side of the rear window and round tail lamps held in black trim
    sec: ([, w, yb, ys, yc]) => [[w * .94, yb], [w * .99, lerp(yb, ys, .2)], [w, lerp(yb, ys, .5)], [w * .99, lerp(yb, ys, .78)], [w * .955, lerp(yb, ys, .93)], [w * .9, ys], [w * .7, lerp(ys, yc, .3) + .008], [w * .4, lerp(ys, yc, .8) + .012], [0, yc + .015]],
    body: [[-2.125, .8, .3, .8, .83], [-2.09, .87, .25, .85, .865], [-1.98, .915, .2, .885, .885], [-1.7, .94, .17, .9, .885], [-1.25, .955, .15, .905, .88], [-.6, .93, .14, .84, .845], [0, .905, .13, .775, .8], [.6, .91, .13, .745, .755], [1.2, .945, .14, .745, .685], [1.6, .93, .16, .66, .61], [1.9, .895, .18, .572, .54], [2.03, .84, .19, .525, .508], [2.1, .735, .2, .492, .488], [2.125, .62, .21, .478, .478]],
    cabin: [[-1.78, .56, .85, .885], [-1.15, .645, .85, 1.025], [-.6, .69, .83, 1.135], [-.15, .705, .79, 1.165], [.2, .705, .77, 1.13], [.6, .7, .73, .96], [1.08, .62, .67, .7]], door: { f: .8, b: -.42, belt: .8, top: 1.1, gf: .5, up: false },
    paint: ({ side, end, top, rect, disc, BLACK }) => {
      const LINE = '#17181b', seam = (x0, z0, x1, z1, t = .008) => top(LINE, [[x0, z0], [x1, z1], [x1, z1 + t], [x0, z0 + t]], .4);
      end(1, null, RAGAZZO.grille, 1.9);
      end(1, SPAMB, rect(.79, .84, .345, .42), 1.75); end(1, SPLENS, rect(.575, .785, .345, .42), 1.75); end(1, BLACK, rect(.56, .855, .332, .433, .015), 1.75); end(1, null, ringOf(.545, .278, .037), 1.8); end(1, BLACK, ringOf(.545, .278, .042), 1.8);
      side(LINE, rect(1.56, 2.03, .47, .477)); end(1, BLACK, rect(-.1, .62, .2, .222), 1.8);
      seam(1.12, .56, 1.86, .4); seam(1.5, .47, 1.5, .8); top(LINE, [[1.5, .478], [1.508, .476], [1.508, .8], [1.5, .8]], .4); top(LINE, [[1.83, .407], [1.838, .405], [1.838, .76], [1.83, .76]], .4); seam(1.5, .8, 1.838, .76); top(LINE, rect(1.86, 1.867, 0, .4), .4); // the bonnet and the pop-up lamps
      top(BLACK, rect(1.13, 1.17, 0, .3, .012), .5);
      for (const z of [.465, .655]) { end(-1, null, ringOf(z, .672, .072), 1.8); end(-1, '#3a3d42', ringOf(z, .672, .079), 1.8); } // two round lamps a side...
      end(-1, BLACK, rect(.355, .772, .575, .81, .05), 1.8); end(-1, BLACK, [[.2, .775], [.36, .7], [.42, .7], [.42, .81], [.2, .81]], 1.8); end(-1, BLACK, rect(-.1, .78, .775, .81), 1.8); // ...in black trim that runs across under the lip
      end(-1, LINE, rect(0, .8, .548, .555), 1.8); end(-1, null, RAGAZZO.slit, 1.8); end(-1, CARBON, rect(0, .66, .28, .325), 1.8); for (let i = 0; i < 6; i++) top(null, rect(-1.96 + i * .065, -1.93 + i * .065, 0, .48), .5);
      side(null, RAGAZZO.scoop); side(BLACK, rect(-.7, .85, .3, .31)); side(SPAMB, rect(1.62, 1.72, .5, .525)); },
    cab: ({ side, top, rect }) => { top(TINT, [[.08, 0], [.08, .5], [.6, .57], [.88, .55], [.88, 0]], .62); side(TINT, [[-.36, .86], [.68, .79], [.25, 1.0], [0, 1.06], [-.36, 1.05]], .3); side(TINT, [[-.88, .9], [-.42, .87], [-.42, 1.045], [-.6, 1.02]], .3); top(null, [[-1.3, 0], [-1.3, .36], [-.64, .43], [-.64, 0]], .85); for (let i = 0; i < 4; i++) top(null, rect(-1.65 + i * .08, -1.61 + i * .08, 0, .4), .8); },
    lamps: [(l, s) => l.box(2.093, .3825, s * .665, .05, .06, .13, '#fff', -s * .2), (l, s, glow, lit) => { for (const o of RAGAZZO.tail) lit(l, s, o, .042, SPLIT); }], more: ({ b, both, plates, pipe, pod, dig, eggs, slot, sky }) => { plates(.265, .47, 2.125, -2.125); both(s => { pipe(s * .42, .27, .038, -2.06); pipe(s * .52, .27, .038, -2.06); }); eggs(.58, .9, .92, [.6, .845, .8, .22]);
      both(s => { RAGAZZO.tail.forEach((o, i) => pod({ s, ...o, hole: ringOf(o.c[2], .672, .072), wall: '#1c1d20', bezel: '#4a1c1f', glass: (u, h, k) => k < .45 ? (i ? SPAMB : '#e9e4da') : h > .45 ? '#e2575a' : SPRED })); // two round lamps a side, standing in their rings
        pod({ s, ...RAGAZZO.fog, hole: ringOf(.545, .278, .037), wall: '#1c1d20', bezel: '#8d9399', glass: (u, h, k) => k < .3 ? '#fbfcfc' : h > .2 ? '#e6edf0' : '#a9b6bd' });
        dig({ s, on: 'side', pts: RAGAZZO.scoop, deep: x => .11 * clamp((.64 - x) / .9, 0, 1), wall: '#fff', floor: x => x > -.22 ? '#fff' : VOID }); }); // the long scoop in the door, deepest where the air goes in
      slot(RAGAZZO.grille, 2.05, 1, VOID); for (let i = 0; i < 5; i++) b.box(2.075, .34 + i * .018, 0, .014, .005, .96, '#43474d'); for (const z of [-.25, 0, .25]) b.box(2.072, .33, z, .01, .095, .008, '#33373b'); slot(RAGAZZO.slit, -2.07, -1, VOID);
      dig({ on: 'top', surf: sky.cabin, pts: RAGAZZO.glass, deep: x => .06 * clamp((-.64 - x) / .5, 0, 1), wall: '#fff', floor: TINT, step: .09 }); // the back window, sunk between the sails
      for (let i = 0; i < 6; i++) dig({ on: 'top', pts: [[-1.96 + i * .065, -.48], [-1.96 + i * .065, .48], [-1.93 + i * .065, .48], [-1.93 + i * .065, -.48]], deep: .022, step: .12 }); for (let i = 0; i < 4; i++) dig({ on: 'top', surf: sky.cabin, pts: [[-1.65 + i * .08, -.4], [-1.65 + i * .08, .4], [-1.61 + i * .08, .4], [-1.61 + i * .08, -.4]], deep: .016, step: .1 }); // real gaps between the slats
      b.geo(new T.BoxGeometry(.22, .03, 1.5).rotateZ(-.13), mat4(-2.03, .884, 0), '#fff'); } }));
// ---------- the Formula 1 car: modelled on photographs of the 1996 Ferrari F310 (no sponsors' marks) ----------
const F1K = 8, FWK = 9, isF1 = k => k === F1K || k === FWK, F1CAR = { len: 4.36, w: 2, h: 1.02, ax: [1.2, -1.66], front: [.84, .16, .325], back: [.79, .2, .33], steer: .42 }; // axles; for each end: how far out the wheel sits, half its width, its radius
const f1Kit = b => { // what both cars are made with
  const WHITE = '#f1f0ea', BLACK = '#17181b', GOLD = '#c39a4c', YEL = '#f4c21d', DARK = '#0c0d0f';
  const skin = (B, st, ...a) => loft(B, st[0][0] < st.at(-1)[0] ? st : [...st].reverse(), ...a);
  const smoothed = st => { const S = [], n = st.length; for (let i = 0; i < n - 1; i++) for (let k = 0; k < 4; k++) S.push(st[i].map((v, e) => { const a = (st[i - 1] || st[i])[e], q = st[i + 1][e], d = (st[i + 2] || st[i + 1])[e], t = k / 4; return .5 * (2 * v + (q - a) * t + (2 * a - 5 * v + 4 * q - d) * t * t + (3 * v - a - 3 * q + d) * t * t * t); })); S.push(st[n - 1]); return S; };
  const ringAt = (st, sec, x) => { const S = smoothed(st), up = S[0][0] < S.at(-1)[0] ? 1 : -1; let i = 0; while (i < S.length - 2 && (S[i + 1][0] - x) * up < 0) i++; const t = clamp((x - S[i][0]) / (S[i + 1][0] - S[i][0]), 0, 1); return sec(S[i].map((v, e) => lerp(v, S[i + 1][e], t))); };
  const topAt = (st, sec, x, z) => { const r = ringAt(st, sec, x), a = Math.abs(z); for (let i = r.length - 1; i; i--) if (a <= r[i - 1][0] && a >= r[i][0]) return lerp(r[i][1], r[i - 1][1], (a - r[i][0]) / (r[i - 1][0] - r[i][0] || 1)); return r[0][1]; };
  const sideAt = (st, sec, x, y) => { const r = ringAt(st, sec, x); for (let i = 0; i < r.length - 1; i++) if (y >= r[i][1] && y <= r[i + 1][1]) return lerp(r[i][0], r[i + 1][0], (y - r[i][1]) / (r[i + 1][1] - r[i][1] || 1)); return r[0][0]; };
  const face = (P, col) => { const g = new T.BufferGeometry(), v = []; for (let i = 1; i < P.length - 1; i++) v.push(...P[0], ...P[i], ...P[i + 1]); g.setAttribute('position', new T.Float32BufferAttribute(v, 3)); g.computeVertexNormals(); b.geo(g, null, col); };
  const onTop = (st, sec, x0, x1, z0, z1, col, up = .009) => { const n = Math.max(1, Math.ceil(Math.abs(z1 - z0) / .05)), Y = (x, z) => [x, topAt(st, sec, x, z) + up, z], a = Math.min(x0, x1), c = Math.max(x0, x1), l = Math.min(z0, z1), d = Math.abs(z1 - z0) / n; for (let i = 0; i < n; i++) face([Y(a, l + i * d), Y(a, l + (i + 1) * d), Y(c, l + (i + 1) * d), Y(c, l + i * d)], col); };
  const onSide = (at, x0, x1, y0, y1, col, out = .008) => { for (const s of [-1, 1]) { const P = [[x0, y0], [x1, y0], [x1, y1], [x0, y1]].map(([x, y]) => [x, y, s * (at(x, y) + out)]); face(s > 0 ? P : P.reverse(), col); } };
  const disc = (at, x, y, rx, ry, col, out) => { for (const s of [-1, 1]) { const P = Array.from({ length: 14 }, (_, i) => { const a = i / 14 * PI * 2 * s, X = x + Math.cos(a) * rx, Y = y + Math.sin(a) * ry; return [X, Y, s * (at(X, Y) + out)]; }); face(P, col); } };
  const rod = (p, q, t = .022, c = BLACK) => { for (const s of [-1, 1]) { const A = new V3(p[0], p[1], p[2] * s), D = new V3(q[0], q[1], q[2] * s).sub(A), L = D.length(), m = new T.Matrix4().makeRotationFromQuaternion(new T.Quaternion().setFromUnitVectors(new V3(1, 0, 0), D.clone().normalize())); m.setPosition(A.addScaledVector(D, .5)); b.geo(new T.BoxGeometry(L, t * .6, t * 1.4), m, c); } };
  const plate = (pts, z, w, col) => { for (const s of [-1, 1]) { const S = new T.Shape(); pts.forEach(([x, y], i) => i ? S.lineTo(x, y) : S.moveTo(x, y)); b.geo(new T.ExtrudeGeometry(S, { depth: w, bevelEnabled: false }).translate(0, 0, s * z - w / 2), null, col); } };
  const blade = (x, y, z, chord, t, span, tilt, col) => b.geo(new T.BoxGeometry(chord, t, span).rotateZ(tilt), mat4(x, y, z), col);
  const slab = ([, w, yb, ys]) => [[w * .8, yb], [w, yb + .06], [w, lerp(yb, ys, .5)], [w * .98, ys - .07], [w * .8, ys - .012], [w * .4, ys], [0, ys + .006]];
  const off = (s, cz) => ({ geo: (g, m, c) => { const p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, p.getZ(i) + s * cz(p.getX(i))); b.geo(g, m, c); } });
  const wheels4 = (RIM = GOLD, SPOKE = GOLD, lip = .014) => { // fat slicks on coloured rims
  const smear = '#' + C(SPOKE).clone().lerp(C(DARK).clone(), .5).getHexString();
  for (const [x, [z, h, r], turns] of [[F1CAR.ax[0], F1CAR.front, true], [F1CAR.ax[1], F1CAR.back, false]]) for (const s of [-1, 1]) {
    const part = (f, blur) => { const a = b.p.length; f(); wheelPart(b, a, x, r, blur, turns ? z : 0); }, at = mat4(x, r, s * z), o = s * h, R = r * .63, tube = (pts, c) => b.geo(new T.LatheGeometry(pts.map(([p, q]) => new T.Vector2(p, q)), 28).rotateX(PI / 2), at, c);
    part(() => tube([[R, -h + .02], [r * .9, -h], [r * .975, -h + .025], [r, -h + .07], [r, h - .07], [r * .975, h - .025], [r * .9, h], [R, h - .02]], '#1a1b1e')); part(() => b.geo(new T.CylinderGeometry(R, R, h * 2 - .1, 20).rotateX(PI / 2), at, DARK));
    part(() => { for (const f of [0, PI]) for (let i = 0; i < 5; i++) { const a = f + i * .17, q = [r * .73, r * .84], P = (rad, t) => [x + Math.cos(t) * rad, r + Math.sin(t) * rad, s * (z + h) + s * .003], Q = [P(q[0], a), P(q[1], a), P(q[1], a + .11), P(q[0], a + .11)]; face(s > 0 ? Q : Q.reverse(), '#d9b21f'); } }, '#3a3420'); // the tyre maker's yellow lettering
    const rim = () => { b.geo(new T.TorusGeometry(R * .96, lip, 6, 28), mat4(x, r, s * z + o * .93), RIM); b.geo(new T.CylinderGeometry(R * .97, R * .8, .05, 24, 1, true).rotateX(PI / 2 * s), mat4(x, r, s * z + o * .8), RIM); }; if (RIM !== SPOKE) part(rim); part(() => { if (RIM === SPOKE) rim(); for (let i = 0; i < 10; i++) b.geo(new T.BoxGeometry(R * .8, .018, .02).translate(R * .52, 0, 0).rotateZ(i * PI / 5 + (i % 2 ? .12 : -.12)), mat4(x, r, s * z + o * .84), SPOKE); }, smear); part(() => b.geo(new T.CylinderGeometry(.045, .045, .05, 8).rotateX(PI / 2), mat4(x, r, s * z + o * .86), '#33353a'));
  }
  };
  return { WHITE, BLACK, GOLD, YEL, DARK, skin, ringAt, topAt, sideAt, face, onTop, onSide, disc, rod, plate, blade, slab, off, wheels4 };
};
KIND.push((() => {
  const b = new Batch(), RED = '#fff', { WHITE, BLACK, YEL, DARK, skin, topAt, sideAt, face, onTop, onSide, disc, rod, plate, blade, slab, off, wheels4 } = f1Kit(b); // pure white takes the car's own paint
  const oval = (x, rx, rz, col, up) => { const n = 20, P = i => { const a = i / n * PI * 2, X = x + Math.cos(a) * rx, Z = Math.sin(a) * rz; return [X, topAt(tub, hull, X, Z) + up, Z]; }; for (let i = 0; i < n / 2; i++) { const a = P(i + n / 4), c = P(i + 1 + n / 4), d = P(n + n / 4 - i - 1), e = P(n + n / 4 - i); face([a, e, d, c].map(q => q), col); } }; // a badge laid over the nose
  // the tub: a low nose running back to the cockpit, dropping away inside it
  const tub = [[2.125, .015, .262, .27, .275], [2.09, .065, .215, .275, .305], [2.02, .1, .19, .285, .33], [1.8, .15, .16, .34, .4], [1.3, .2, .14, .43, .5], [.85, .25, .11, .52, .595], [.5, .28, .09, .57, .635], [.34, .29, .08, .57, .6], [.22, .3, .08, .56, .3], [-.1, .3, .08, .56, .28], [-.5, .3, .08, .56, .3]]; skin(b, tub, hull, RED);
  b.box(-.08, .43, 0, .8, .012, .4, DARK).box(.25, .43, 0, .02, .16, .36, DARK).box(-.33, .43, 0, .1, .16, .34, '#22242a'); // seat
  // engine cover, shoulders and airbox
  const cover = [[-.43, .315, .2, .74, .79], [-.7, .31, .16, .72, .83], [-1.1, .235, .14, .59, .74], [-1.5, .16, .15, .47, .56], [-1.9, .1, .2, .37, .42]], box = [[-.47, .1, .68, .93, 1], [-.65, .1, .68, .93, 1], [-1, .075, .6, .83, .9], [-1.45, .04, .45, .62, .68], [-1.85, .02, .34, .43, .47]];
  skin(b, cover, hull, RED); skin(b, box, hull, RED); b.geo(new T.CylinderGeometry(.058, .058, .012, 16).scale(1, 1, 1.15).rotateZ(PI / 2).rotateX(PI / 2), mat4(-.468, .88, 0), DARK).box(-.6, 1, 0, .16, .025, .035, DARK);
  b.box(-.415, .55, 0, .05, .2, .27, '#2a2421'); // headrest
  const rail = [[.55, .012, .5, .57, .59], [.3, .035, .46, .61, .635], [0, .055, .42, .69, .715], [-.25, .065, .4, .745, .775], [-.5, .07, .4, .76, .79]]; for (const s of [-1, 1]) skin(off(s, () => .245), rail, hull, RED); // the high cockpit sides
  // sidepods: tall mouths standing clear of the body, drawn in towards the back
  const pod = [[.3, .185, .13, .55], [.2, .2, .1, .56], [-.3, .205, .07, .56], [-.8, .18, .07, .51], [-1.15, .12, .08, .42], [-1.4, .05, .1, .32]], cz = x => lerp(.4, .625, smooth(-1.4, -.35, x)), podOut = (x, y) => cz(x) + sideAt(pod, slab, x, y);
  for (const s of [-1, 1]) { skin(off(s, cz), pod, slab, RED); skin(off(s, () => .625), [[.29, .15, .18, .51], [.306, .15, .18, .51]], slab, DARK, false); }
  skin(b, [[.16, .27, .1, .4, .42], [-.1, .42, .08, .5, .525], [-.6, .52, .08, .5, .54], [-1.05, .38, .1, .42, .47], [-1.45, .18, .12, .33, .38]], hull, RED); // the bodywork joining them on
  b.box(-.62, .045, 0, 2.5, .03, 1.24, BLACK).box(1, .06, 0, .9, .03, .34, BLACK).box(-1.95, .1, 0, .3, .2, .74, BLACK).box(-1.85, .2, 0, .5, .17, .16, '#2b2d32').box(-2.12, .3, 0, .05, .09, .09, '#ff2418'); // floor, diffuser, gearbox and rain light
  plate([[1.02, .13], [1.02, .32], [.62, .33], [.62, .12]], .3, .015, RED); plate([[.72, .08], [.72, .36], [-.02, .2], [-.02, .08]], .43, .015, RED); // turning vanes and bargeboards
  for (const s of [-1, 1]) { b.box(.3, .66, s * .4, .07, .07, .15, RED).box(.262, .67, s * .4, .006, .05, .13, '#9fb2bd'); } rod([.3, .62, .28], [.3, .68, .37], .02, RED); // mirrors
  // front wing
  b.box(1.98, .085, 0, .34, .022, 1.42, BLACK).box(2.12, .087, 0, .1, .026, 1.4, WHITE); for (const s of [-1, 1]) { blade(1.77, .15, s * .46, .26, .016, .48, -.42, BLACK); blade(1.63, .23, s * .46, .16, .014, .48, -.62, BLACK); } plate([[2.18, .05], [2.16, .13], [1.95, .21], [1.55, .27], [1.53, .05]], .715, .02, BLACK); plate([[1.98, .1], [1.98, .27], [1.82, .27], [1.8, .1]], .085, .018, BLACK);
  // rear wing: striped flap, black plates with the number on
  plate([[-1.62, .36], [-1.62, .6], [-1.72, .93], [-2.18, .93], [-2.18, .32]], .5, .02, BLACK); blade(-1.86, .82, 0, .24, .018, .98, -.12, BLACK); { const n = 22; for (let i = 0; i < n; i++) blade(-2.05, .885, (i + .5 - n / 2) * .98 / n, .2, .02, .98 / n, -.5, i < 4 || i >= n - 4 ? (i === 0 || i === n - 1 ? WHITE : '#e8431c') : i % 2 ? BLACK : WHITE); } blade(-1.95, .43, 0, .2, .02, .98, -.2, BLACK); b.box(-1.93, .3, 0, .16, .52, .02, BLACK);
  for (const s of [-1, 1]) b.box(-1.2, .5, s * .52, .5, .012, .22, BLACK); plate([[-.95, .5], [-1.45, .5], [-1.45, .62], [-1.2, .6]], .63, .012, BLACK); // the little wings ahead of the back wheels
  // suspension
  for (const y of [.42, .2]) { rod([1.38, y + .02, .16], [1.22, y - .02, .7]); rod([.86, y + .04, .22], [1.18, y - .02, .7]); rod([-1.4, y, .14], [-1.64, y - .01, .62]); rod([-1.9, y, .1], [-1.68, y - .01, .62]); } rod([.98, .5, .22], [1.2, .2, .7], .026); rod([-1.45, .5, .14], [-1.66, .2, .62], .026);
  wheels4();
  // markings
  const one = (x, k, put) => { put(x - .5 * k, x + .3 * k, -.13 * k, .13 * k); put(x + .3 * k, x + .5 * k, -.3 * k, .3 * k); put(x - .5 * k, x - .3 * k, .13 * k, .34 * k); }; one(1.34, .24, (x0, x1, z0, z1) => onTop(tub, hull, x0, x1, z0, z1, WHITE));
  oval(.99, .1, .15, WHITE, .008); oval(.99, .088, .135, YEL, .011); oval(.99, .04, .07, '#d8321e', .014); onTop(tub, hull, .56, .66, -.17, .17, WHITE); for (let i = -3; i <= 3; i++) onTop(tub, hull, .575, .645, i * .045 - .011, i * .045 + .011, BLACK, .013); onTop(tub, hull, 1.66, 1.71, -.075, .075, '#24449a'); for (const [i, c] of ['#1e8a46', WHITE, '#d8321e'].entries()) onTop(tub, hull, 1.78, 1.82, -.05 + i * .033, -.017 + i * .033, c);
  const tubS = (x, y) => sideAt(tub, hull, x, y), covS = (x, y) => sideAt(cover, hull, x, y); disc(tubS, .62, .4, .055, .075, YEL, .008); disc(tubS, .62, .4, .022, .045, DARK, .012);
  for (let i = 0; i < 8; i++) onSide(covS, -.72 - i * .062, -.688 - i * .062, .55 - i * .011, .68 - i * .017, WHITE, .012);
  disc(podOut, .06, .33, .125, .145, WHITE, .006); disc(podOut, .06, .33, .11, .13, YEL, .01); disc(podOut, .06, .33, .05, .06, '#d8321e', .014); onSide(podOut, -.68, -.24, .22, .3, '#24449a', .01); for (let i = 0; i < 6; i++) onSide(podOut, -.63 + i * .064, -.59 + i * .064, .24, .28, WHITE, .014); onSide(podOut, -.56, -.34, .38, .405, WHITE, .01);
  for (const s of [-1, 1]) { const Z = s * .513, d = s; for (const [x0, x1, y0, y1] of [[-1.915, -1.885, .48, .68], [-1.95, -1.85, .455, .485], [-1.9 + (d > 0 ? -.065 : 0), -1.9 + (d > 0 ? 0 : .065), .63, .68]]) { const P = [[x0, y0, Z], [x1, y0, Z], [x1, y1, Z], [x0, y1, Z]]; face(s > 0 ? P : P.reverse(), WHITE); } b.box(-1.93, .8, s * .512, .34, .08, .006, WHITE).box(-1.93, .82, s * .516, .2, .04, .004, '#d8321e'); }
  return { len: F1CAR.len, w: F1CAR.w, h: F1CAR.h, g: b.build() };
})());
// ---------- the second Formula 1 car: modelled on photographs of the 1996 Williams FW18 (no real sponsors' marks) ----------
KIND.push((() => {
  const b = new Batch(), BLUE = '#fff', NAVY = '#1733a6', RED = '#d8201e', { WHITE, BLACK, YEL, DARK, skin, ringAt, topAt, sideAt, face, onTop, onSide, disc, rod, plate, blade, slab, off, wheels4 } = f1Kit(b), GOLD = '#b8944a';
  const shiny = f => { const a = b.c.length; f(); for (let i = a; i < b.c.length; i += 3) if (Math.min(b.c[i], b.c[i + 1], b.c[i + 2]) < .999) for (let k = 0; k < 3; k++) b.c[i + k] += 2; }; // polished, in its own colour rather than the car's (see gloss)
  // a painted pattern: cuts the surface exactly along curved lines. f gives the distance inside the white; each band is painted down to its own depth
  const livery = (f, bands, base) => ({ geo: g => {
    g = g.index ? g.toNonIndexed() : g; const P = g.attributes.position.array, N = g.attributes.normal.array, todo = []; for (let i = 0; i < P.length; i += 9) todo.push([0, 3, 6].map(k => [P[i + k], P[i + k + 1], P[i + k + 2], N[i + k], N[i + k + 1], N[i + k + 2]]));
    const mid = (p, q, t) => p.map((v, i) => lerp(v, q[i], t)), put = (poly, col) => { const k = C(col); for (let i = 1; i < poly.length - 1; i++) for (const v of [poly[0], poly[i], poly[i + 1]]) { const l = Math.hypot(v[3], v[4], v[5]) || 1; b.p.push(v[0], v[1], v[2]); b.n.push(v[3] / l, v[4] / l, v[5] / l); b.c.push(k.r, k.g, k.b); b.u.push(0, 0); } };
    while (todo.length) { const t = todo.pop(), L = [0, 1, 2].map(i => { const p = t[i], q = t[(i + 1) % 3]; return Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]); }), m = L.indexOf(Math.max(...L)); if (L[m] > .07) { const p = t[m], q = t[(m + 1) % 3], r = t[(m + 2) % 3], h = mid(p, q, .5); todo.push([p, h, r], [h, q, r]); continue; }
      let poly = t.map(v => [...v, f(v[0], v[1], Math.abs(v[2]))]); for (const [d, col, own] of bands) { const yes = [], no = [], v = p => own ? own(p[0], p[1], Math.abs(p[2])) : p[6]; poly.forEach((p, i) => { const q = poly[(i + 1) % poly.length], u = v(p) - d, w = v(q) - d; (u > 0 ? yes : no).push(p); if (u > 0 !== w > 0) { const e = mid(p, q, u / (u - w)); yes.push(e); no.push(e); } }); if (yes.length > 2) put(yes, col); poly = no; if (poly.length < 3) break; }
      if (poly.length > 2) put(poly, base); }
  } });
  const STRIPE = [[.066, WHITE], [.054, RED], [.043, WHITE], [.008, GOLD], [0, WHITE]], round = (p, q, r) => p < r && q < r ? r - Math.hypot(r - p, r - q) : Math.min(p, q);
  // letters made of strokes, so there is something to read on it
  const V = x => [[x, 0], [x + .24, 0], [x + .24, 1], [x, 1]], H = (y, a = 0, c = 1, h = .19) => [[a, y], [c, y], [c, y + h], [a, y + h]], ABC = { B: [V(0), H(0, .2, .9), H(.405, .2, .9), H(.81, .2, .9), [[.76, .1], [1, .1], [1, .45], [.76, .45]], [[.76, .55], [1, .55], [1, .9], [.76, .9]]], R: [V(0), H(.405, .2, .9), H(.81, .2, .9), [[.76, .45], [1, .5], [1, .9], [.76, .9]], [[.72, 0], [1, 0], [.72, .42], [.44, .42]]], I: [V(0)], N: [V(0), V(.76), [[.72, 0], [1, 0], [.28, 1], [0, 1]]], D: [V(0), H(0, .2, .86), H(.81, .2, .86), [[.76, .12], [1, .2], [1, .8], [.76, .88]]], L: [V(0), H(0, .2, 1)], E: [V(0), H(0, .2, 1), H(.405, .2, .85), H(.81, .2, 1)], 5: [H(0, 0, .9), H(.42, 0, .9), H(.81, 0, 1), [[0, .5], [.24, .5], [.24, .85], [0, .85]], [[.76, .1], [1, .1], [1, .52], [.76, .52]]] };
  const word = (t, w, h, gap, put) => { const wide = c => c === 'I' ? w * .24 + gap : w + gap, W = [...t].reduce((a, c) => a + wide(c), -gap); let at = 0; for (const c of t) { for (const q of ABC[c]) { const n = 3; for (let k = 0; k < n; k++) put([lerp3(q[0], q[1], k / n), lerp3(q[0], q[1], (k + 1) / n), lerp3(q[3], q[2], (k + 1) / n), lerp3(q[3], q[2], k / n)].map(([u, v]) => [at + u * w - W / 2, v * h])); } at += wide(c); } }, lerp3 = (p, q, t) => [lerp(p[0], q[0], t), lerp(p[1], q[1], t)];
  const sideWord = (t, at, x, y, w, h, gap, col, out = .008, lean = 0) => { for (const s of [-1, 1]) word(t, w, h, gap, P => face(P.map(([u, v]) => { const X = x + s * (u + v * lean), Y = y + v; return [X, Y, s * (at(X, Y) + out)]; }), col)); };
  // the tub: a high nose, drooping a little at the tip, and a low cockpit edge
  const tub = [[2.1, .02, .385, .41, .425], [2.06, .07, .35, .425, .452], [1.95, .1, .325, .445, .488], [1.7, .135, .285, .475, .53], [1.3, .18, .225, .505, .582], [.95, .225, .155, .53, .625], [.6, .262, .1, .55, .648], [.36, .28, .08, .565, .64], [.22, .29, .08, .56, .3], [-.1, .3, .08, .56, .28], [-.5, .3, .08, .56, .3]];
  const cover = [[-.43, .315, .2, .72, .77], [-.7, .305, .16, .7, .8], [-1.1, .23, .14, .57, .7], [-1.5, .155, .15, .45, .55], [-1.9, .1, .2, .37, .42]], box = [[-.45, .1, .66, .88, 1], [-.62, .092, .66, .88, .985], [-1, .062, .56, .75, .85], [-1.45, .036, .44, .58, .65], [-1.85, .02, .34, .43, .47]];
  const pod = [[.24, .2, .1, .545], [.12, .212, .08, .56], [-.35, .215, .06, .56], [-.8, .185, .06, .535], [-1.15, .125, .07, .46], [-1.42, .055, .1, .36]], cz = x => lerp(.4, .635, smooth(-1.42, -.35, x)), podOut = (x, y) => cz(x) + sideAt(pod, slab, x, y);
  const onPod = (x, y, z) => { const top = lerp(.33, .82, Math.pow(clamp((.2 - x) / 1.12, 0, 1.2), 1.25)) - z, side = (-.8 - .3 * (y - .1) - x) * .3; return Math.max(top, side); }; // spreads out over the top of the sidepods, then down their sides as broad slashes
  shiny(() => {
    skin(livery((x, y) => round(y - .425, 1.03 - x, .13), [[0, NAVY, (x, y, z) => Math.min(.335 - x, .255 - z)], ...STRIPE], BLUE), tub, hull, BLUE);
    skin(livery((x, y) => Math.max(y - (.7 + (x + .5) * .24), (.535 + (x + .5) * .1) - y), [[.012, WHITE], [0, NAVY]], BLUE), cover, hull, BLUE); // a blue flash along the white engine cover
    skin(livery((x, y) => .925 - y - Math.max(0, -.62 - x) * .28, [[.1, WHITE], [.086, NAVY], [.078, WHITE], [.045, GOLD], [.034, WHITE], [.02, RED]], WHITE), box, hull, WHITE);
    for (const s of [-1, 1]) skin(off2(s), pod, slab, BLUE);
    skin(livery(onPod, [[0, NAVY, (x, y, z) => Math.min(x + .42, .25 - z)], ...STRIPE], BLUE), [[.14, .27, .1, .38, .4], [-.1, .43, .08, .5, .525], [-.6, .52, .08, .5, .54], [-1.05, .38, .1, .42, .47], [-1.45, .18, .12, .33, .38]], hull, BLUE); // the bodywork joining them on
    for (let x = 2.1; x > .1; x -= .05) { const [[z0, y0], [z1, y1]] = [x, x - .05].map(X => ringAt(tub, hull, X)[0]); face([[x, y0, -z0], [x, y0, z0], [x - .05, y1, z1], [x - .05, y1, -z1]], BLUE); } // the underside of the nose, which is high enough to see
    const rail = [[.42, .012, .5, .575, .6], [.2, .034, .46, .605, .63], [-.05, .045, .42, .64, .665], [-.27, .056, .4, .715, .745], [-.5, .068, .4, .755, .785]]; for (const s of [-1, 1]) skin(off(s, () => .245), rail, hull, BLUE); // low cockpit sides, rising to the headrest
  });
  function off2(s) { const L = livery(onPod, STRIPE, BLUE); return { geo: g => { const p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, p.getZ(i) + s * cz(p.getX(i))); L.geo(g); } }; }
  for (const s of [-1, 1]) skin(off(s, () => .635), [[.23, .155, .14, .5], [.246, .155, .14, .5]], slab, DARK, false); // tall square mouths
  b.box(-.08, .43, 0, .8, .012, .4, DARK).box(.25, .43, 0, .02, .16, .36, DARK).box(-.33, .43, 0, .1, .16, .34, '#22242a'); // seat
  skin(b, [[-.449, .062, .72, .9, .955], [-.437, .062, .72, .9, .955]], hull, DARK, false); // the airbox mouth
  b.box(-.415, .55, 0, .05, .2, .3, NAVY).geo(new T.CylinderGeometry(.075, .075, .02, 18).rotateZ(PI / 2), mat4(-.385, .68, 0), '#1b1c20'); // headrest
  b.box(-.62, .045, 0, 2.5, .03, 1.24, BLACK).box(.95, .06, 0, .7, .03, .34, BLACK).box(-1.95, .1, 0, .3, .2, .74, BLACK).box(-1.85, .2, 0, .5, .17, .16, '#2b2d32').box(-2.12, .3, 0, .05, .09, .09, '#ff2418'); // floor, diffuser, gearbox and rain light
  b.box(1.12, .6, 0, .02, .17, .012, BLACK); // aerial
  // front wing, hung from the nose on two white pillars
  b.box(1.9, .1, 0, .2, .018, 1.42, BLACK); for (const s of [-1, 1]) { blade(1.72, .165, s * .46, .26, .016, .48, -.42, BLACK); blade(1.83, .125, s * .16, .12, .014, .3, -.2, BLACK); }
  shiny(() => {
    b.box(2.08, .092, 0, .2, .026, 1.42, WHITE); for (const s of [-1, 1]) for (const [x, w, c] of [[2.15, .035, NAVY], [2.122, .012, GOLD], [2.105, .008, RED]]) b.box(x, .117, s * .42, w, .003, .44, c);
    plate([[2.18, .05], [2.18, .16], [1.98, .24], [1.58, .26], [1.56, .05]], .715, .02, WHITE); plate([[2.06, .1], [1.99, .365], [1.84, .345], [1.84, .1]], .064, .016, WHITE);
    for (const s of [-1, 1]) for (const e of [-1, 1]) { const Z = s * .064 + e * .0095, P = [[2.055, .115, Z], [1.985, .27, Z], [1.93, .115, Z]]; face(e > 0 ? P : P.reverse(), RED); const Q = [[1.66, .11, s * .715 + e * .0115], [2.04, .11, s * .715 + e * .0115], [2.04, .15, s * .715 + e * .0115], [1.66, .15, s * .715 + e * .0115]]; if (s === e) face(e > 0 ? Q : Q.reverse(), RED); }
    for (const s of [-1, 1]) { const n = 16, at = (a, r) => { const u = Math.cos(a) * .085 * r, w = Math.sin(a) * .14 * r; return [1.72 + u * Math.cos(.42), .176 - u * Math.sin(.42) + .009, s * .46 + w]; }; for (const [r, c, up] of [[1, WHITE, 0], [.88, NAVY, .003]]) face(Array.from({ length: n }, (_, i) => at(i / n * PI * 2, r)).map(([x, y, z]) => [x, y + up, z]).reverse(), c); }
    // turning vanes: big blue boards from behind the front wheels to the sidepods
    plate([[1.0, .1], [.98, .33], [.66, .4], [.2, .29], [.16, .07]], .47, .015, BLUE); for (const s of [-1, 1]) { const Z = s * (.47 + .0095); for (const [x0, x1, y0, y1, c, e] of [[.36, .72, .17, .28, WHITE, 0], [.4, .68, .2, .25, RED, .002]]) { const P = [[x0, y0], [x1, y0], [x1, y1], [x0, y1]].map(([x, y]) => [x, y, Z + s * e]); face(s > 0 ? P : P.reverse(), c); } }
    // rear wing: a white flap with the stripes along it, between deep blue plates that reach forward past the wheels
    plate([[-1.2, .53], [-1.2, .7], [-1.74, .72], [-1.76, .95], [-2.18, .95], [-2.18, .32], [-1.8, .32], [-1.72, .53]], .5, .018, BLUE);
    { let u = -.12; for (const [w, c] of [[.018, WHITE], [.07, NAVY], [.012, WHITE], [.026, GOLD], [.01, WHITE], [.01, RED], [.094, WHITE]]) { const m = u + w / 2, a = -.42; blade(-2.03 - m * Math.cos(a), .885 - m * Math.sin(a), 0, w, .02, .98, a, c); u += w; } }
    for (const s of [-1, 1]) { b.box(.3, .665, s * .42, .07, .07, .16, BLUE); }
  });
  blade(-1.86, .82, 0, .24, .018, .98, -.12, BLACK); blade(-1.95, .43, 0, .2, .02, .98, -.2, BLACK); b.box(-1.93, .3, 0, .16, .52, .02, BLACK);
  for (const s of [-1, 1]) b.box(.262, .675, s * .42, .006, .05, .14, '#9fb2bd'); rod([.3, .6, .28], [.3, .68, .38], .02, BLACK); // mirrors
  // suspension: the front arms meet the raised nose
  for (const y of [.45, .27]) { rod([1.4, y + .02, .15], [1.22, y - .05, .7]); rod([.86, y + .04, .22], [1.18, y - .05, .7]); } for (const y of [.42, .2]) { rod([-1.4, y, .14], [-1.64, y - .01, .62]); rod([-1.9, y, .1], [-1.68, y - .01, .62]); } rod([1, .5, .22], [1.2, .2, .7], .026); rod([-1.45, .5, .14], [-1.66, .2, .62], .026);
  wheels4(YEL, '#1c1d21', .021); // yellow rims, black spokes
  // markings: the number, and one of the raceway's own sponsors
  shiny(() => {
    const topWord = (t, x, w, h, gap, col) => word(t, w, h, gap, P => face(P.map(([u, v]) => [x - v, topAt(tub, hull, x - v, u) + .009, -u]), col)); topWord('5', 1.52, .125, .17, 0, WHITE);
    for (let i = 0; i < 4; i++) onTop(tub, hull, 1.8 - i * .035, 1.765 - i * .035, -.085, .085, '#f0dfa0'); for (let i = 0; i < 2; i++) onTop(tub, hull, 1.747 - i * .025, 1.722 - i * .025, -.055, .055, RED, .014); onTop(tub, hull, .74, .71, -.15, .15, NAVY, .02); onTop(tub, hull, .7, .69, -.15, .15, GOLD, .02);
    sideWord('BRINDLE', podOut, -.27, .22, .088, .14, .02, WHITE); const covS = (x, y) => sideAt(cover, hull, x, y); sideWord('BRINDLE', covS, -.76, .573, .038, .055, .011, WHITE, .012);
    disc((x, y) => sideAt(box, hull, x, y), -.6, .9, .085, .042, NAVY, .008); disc((x, y) => sideAt(box, hull, x, y), -.6, .9, .05, .014, WHITE, .011);
    for (const s of [-1, 1]) for (const q of ABC[5]) face(q.map(([u, v]) => [-1.3 + s * (u - .5) * .1, .55 + v * .135, s * .5105]), WHITE); for (const s of [-1, 1]) for (const [x0, x1, y0, y1] of [[-2.13, -1.8, .87, .9], [-2.13, -1.8, .74, .82]]) { const P = [[x0, y0, s * .5105], [x1, y0, s * .5105], [x1, y1, s * .5105], [x0, y1, s * .5105]]; face(s > 0 ? P : P.reverse(), WHITE); }
  });
  return { len: F1CAR.len, w: F1CAR.w, h: F1CAR.h, g: b.build() };
})());
// ---------- the everyday cars of 1996: a Ford Escort, Ford Fiesta, Vauxhall Vectra and Vauxhall Astra, modelled on photographs, no makers' badges ----------
const FAMILY = [0, 10, 11, 12], isCar = k => k === 0 || k >= 10 && k < 13, sporty = k => k > 2 && k < 10; // which kinds of vehicle they are; the supercars, hypercars and racing cars
const LENS = '#dfe7ea', AMBER = '#d9781c', TAIL = '#a3161a';
const SALOON = ([, w, yb, ys, yc]) => [[w * .94, yb], [w * .99, lerp(yb, ys, .25)], [w, lerp(yb, ys, .55)], [w * .985, lerp(yb, ys, .82)], [w * .95, lerp(yb, ys, .95)], [w * .88, ys + .003], [w * .55, lerp(ys, yc, .7) + .004], [0, yc + .008]]; // the everyday bodywork: upright sides, rolled shoulders
const CROWN = ([, w, yb, yt]) => [[w, yb], [w * .945, lerp(yb, yt, .4)], [w * .87, lerp(yb, yt, .8)], [w * .8, lerp(yb, yt, .94)], [w * .62, lerp(yb, yt, .995) + .004], [0, yt + .014]]; // upright windows under a gently domed roof
const easy = (pts, r, grow = 0) => rounded(pts, r, grow, r < .025 ? [0, 1] : [0, .5, 1]); // rounded corners with fewer points, for cars there are hundreds of
const ESCORT = { // the Escort's oval grille, egg-ended lamps and plate recess, seen from the front as [z, y]
  grille: Array.from({ length: 16 }, (_, i) => { const a = (i + .5) / 16 * PI * 2, c = Math.cos(a), q = Math.sin(a); return [Math.sign(c) * Math.abs(c) ** .7 * .345, .607 + Math.sign(q) * Math.abs(q) ** .8 * .036]; }),
  lamp: easy([[.385, .6], [.44, .553], [.71, .553], [.745, .6], [.735, .65], [.64, .668], [.47, .652]], .03), beam: { c: [null, .606, .55], r: .038, back: .035, tilt: .3, yaw: .12, bulge: .35, n: 12, domes: [1, .55] },
  tail: easy([[.4, .69], [.46, .612], [1, .612], [1, .772], [.47, .772]], .045), plate: easy([[-.3, .622], [.3, .622], [.3, .765], [-.3, .765]], .02) };
KIND[0] = sport({ len: 4.14, w: 1.69, ax: [-1.255, 1.27], r: .3, soft: true, detail: 1, tuck: .3, sec: SALOON, // Escort: soft and rounded, a slim oval grille between egg-ended lamps, painted bumpers that wrap right round and a sloping tailgate over a small bustle
  plain: { crown: CROWN, belt: .9, top: 1.37, seams: [.82, -.32, -1.2], doors: [[.82, -.3, .52], [-.34, -1.22, -.38]] },
  body: [[-2.07, .42, .33, .75, .79], [-2.05, .57, .31, .8, .84], [-2.0, .685, .285, .85, .88], [-1.9, .765, .25, .885, .91], [-1.74, .812, .22, .905, .93], [-1.5, .836, .2, .91, .935], [-1.255, .843, .19, .908, .925], [-.4, .845, .18, .9, .915], [.5, .845, .18, .885, .91], [.95, .843, .18, .872, .915], [1.27, .838, .185, .842, .895], [1.5, .824, .19, .806, .862], [1.7, .793, .2, .763, .822], [1.85, .742, .21, .715, .772], [1.95, .675, .225, .67, .724], [2.015, .585, .24, .628, .678], [2.055, .465, .26, .585, .625], [2.07, .31, .28, .553, .583]],
  cabin: [[-1.8, .66, .86, .9], [-1.62, .705, .87, 1.02], [-1.36, .738, .87, 1.19], [-1.13, .752, .87, 1.305], [-.95, .758, .87, 1.348], [-.6, .765, .87, 1.366], [-.2, .768, .87, 1.366], [.08, .768, .87, 1.35], [.24, .766, .87, 1.305], [.6, .757, .86, 1.12], [.95, .73, .85, .94], [1.1, .69, .84, .87]],
  paint: ({ side, end, top, rect, disc, BLACK }) => { const E = ESCORT, LINE = '#1b1d20';
    end(1, null, E.grille, 1.9); end(1, null, E.lamp, 1.6); end(1, LINE, easy([[.385, .6], [.44, .553], [.71, .553], [.745, .6], [.735, .65], [.64, .668], [.47, .652]], .03, .006), 1.6);
    const at = (c, p) => end(-1, c, p, 1.8); at('#c9959a', easy([[.425, .68], [.47, .628], [.54, .628], [.54, .7], [.44, .7]], .02)); at('#b9602a', rect(.56, 1, .628, .665)); at('#cf3a3e', rect(.56, 1, .728, .74)); at('#4c0c0f', rect(.545, .555, .61, .78)); at(TAIL, E.tail); // tail lamps that turn the corner
    end(-1, null, E.plate, 1.9); top(LINE, [[1.12, .69], [1.12, .7], [1.9, .56], [1.9, .55]], .6); side(AMBER, easy([[.9, .615], [.955, .615], [.955, .645], [.9, .645]], .012)); },
  cab: ({ side, top, rect }) => { const P = [[[.76, .93], [.24, 1.275], [.05, 1.3], [-.27, 1.305], [-.27, .93]], [[-.35, .93], [-.35, 1.305], [-.84, 1.3], [-.93, 1.27], [-.97, .93]], [[-1.05, .935], [-1.03, 1.255], [-1.12, 1.23], [-1.3, 1.12], [-1.5, .955], [-1.49, .935]]];
    for (const p of P) side(TINT, easy(p, .02), .3); top(TINT, [[.27, 0], [.27, .575], [.6, .615], [.97, .63], [1.0, 0]], .88); top('#1b1d20', [[.255, 0], [.255, .59], [.6, .632], [1.0, .65], [1.03, 0]], .87); top(TINT, easy([[-1.68, -.53], [-1.68, .53], [-1.15, .57], [-1.15, -.57]], .05), .9); },
  lamps: [(l, s, glow, lit) => lit(l, s, ESCORT.beam, .03, '#fff'), (l, s, glow) => glow(l, .705, s * .62, .045, SPLIT, -1, .035)],
  more: ({ b, both, pod, dig, eggs, wrap }) => { const E = ESCORT, DARK = '#1b1d20', GREY = '#3b3f44';
    wrap({ from: 1.66, col: '#fff', prof: [[.21, -.12], [.205, .0], [.235, .026], [.33, .04], [.45, .038], [.51, .026], [.535, -.02]] }); wrap({ d: -1, from: 1.64, col: '#fff', prof: [[.23, -.12], [.225, .0], [.255, .026], [.35, .04], [.5, .038], [.565, .024], [.585, -.02]] });
    wrap({ col: VOID, reach: .56, from: 1.5, out: .003, prof: [[.262, .031], [.325, .04]] }); wrap({ d: -1, col: VOID, reach: .5, from: 1.5, out: .003, prof: [[.262, .029], [.29, .034]] }); // the slots low in the bumpers
    dig({ on: 'end', pts: E.grille, deep: .05, step: .2 }); for (const y of [.592, .616]) b.box(2.035, y, 0, .01, .007, .6, '#3d4146');
    both(s => { dig({ s, on: 'end', pts: E.lamp, deep: .055, step: .2, wall: '#59626a', floor: '#aeb9bf' }); pod({ s, ...E.beam, bezel: '#e6ebed', barrel: .03, glass: (u, h, k) => k < .6 ? '#fbfcfc' : h > 0 ? '#dbe4e8' : '#9fadb5' });
      b.box(.03, .5, s * .848, 1.76, .055, .022, GREY).box(-.12, .77, s * .838, .15, .04, .03, DARK).box(-1.02, .77, s * .838, .15, .04, .03, DARK); });
    dig({ on: 'end', d: -1, pts: E.plate, deep: .022, step: .3, wall: DARK, floor: '#fff' }); b.box(-2.075, .77, 0, .03, .028, .5, DARK).box(-2.062, .637, 0, .02, .11, .5, '#eeb81c').box(2.117, .375, 0, .02, .11, .5, '#eceae2');
    b.geo(new T.CylinderGeometry(.024, .024, .14, 8).rotateZ(PI / 2), mat4(-2.05, .2, .42), '#8d9196'); eggs(.68, .975, .83, [.7, .935, .76, .1], DARK, 9); } });
const everyday = o => { // the parts every other everyday car shares: lamps in bowls, bumpers wrapped round the ends, windows, plates, strips, handles and mirrors
  const DARK = '#1b1d20', GREY = '#3b3f44', L = o.len / 2, hw = o.w / 2, B = o.bumper, prof = (y0, y1) => [[y0, -.12], [y0 - .005, 0], [y0 + .025, .026], [lerp(y0, y1, .37), .04], [lerp(y0, y1, .75), .038], [y1 - .025, .025], [y1, -.02]], beam = { r: .042, back: .035, tilt: .3, yaw: .12, bulge: .35, n: 12, domes: [1, .55], ...o.beam };
  return sport({ len: o.len, w: o.w, ax: o.ax, r: o.r, soft: true, detail: 1, tuck: .3, sec: SALOON, body: o.body, cabin: o.cabin, plain: { crown: CROWN, belt: o.belt, top: o.top, seams: [o.doors[0][0], o.doors[0][1] - .02, o.doors[1][1] + .02], doors: o.doors },
    paint: k => { const { end, top, side } = k; if (o.grille) end(1, null, o.grille, L - .2); for (const p of o.split || []) end(1, DARK, p, L - .5); end(1, null, easy(o.lamp, .02), L - .5); end(1, DARK, easy(o.lamp, .02, .006), L - .5); if (o.plate) end(-1, null, o.plate, L - .2);
      const [x0, z0, x1, z1] = o.bonnet; top(DARK, [[x0, z0], [x0, z0 + .01], [x1, z1 + .01], [x1, z1]], .55); side(AMBER, easy(k.rect(o.blink, o.blink + .055, .625, .655), .012)); o.paint(k, (c, p) => end(-1, c, p, o.tailX)); },
    cab: ({ side, top }) => { for (const p of o.panes) side(TINT, easy(p, .02), .3); const [r1, r0, z1, z0] = o.back, [f1, f0, w1, w0] = o.front, y = o.belt - .02, wind = g => [[f1 - g, 0], [f1 - g, w1 + g], [lerp(f1, f0, .47), lerp(w1, w0, .7) + g], [f0 + g, w0 + g], [f0 + g * 1.5, 0]]; top(TINT, wind(0), y); top(DARK, wind(.016), y - .01); top(TINT, easy([[r0, -z0], [r0, z0], [r1, z1], [r1, -z1]], .05), y); top(DARK, easy([[r0, -z0], [r0, z0], [r1, z1], [r1, -z1]], .05, .014), y - .01); },
    lamps: [(l, s, glow, lit) => lit(l, s, beam, beam.r * .8, '#fff'), (l, s, glow) => glow(l, o.stop[1], s * o.stop[0], .042, SPLIT, -1, .034)],
    more: t => { const { b, both, pod, dig, eggs, wrap } = t; wrap({ from: B.from[0], col: B.col, prof: prof(B.front[0], B.front[1]) }); wrap({ d: -1, from: B.from[1], col: B.col, prof: prof(B.rear[0], B.rear[1]) }); wrap({ col: VOID, reach: B.slot[2], from: L - .5, out: .004, prof: [[B.slot[0], .036], [B.slot[1], .0405]] });
      both(s => { dig({ s, on: 'end', pts: easy(o.lamp, .02), deep: .055, step: .2, wall: '#59626a', floor: '#aeb9bf' }); pod({ s, ...beam, bezel: '#e6ebed', barrel: .03, glass: (u, h, k) => k < .6 ? '#fbfcfc' : h > 0 ? '#dbe4e8' : '#9fadb5' });
        if (o.strip) b.box((o.strip[0] + o.strip[1]) / 2, o.strip[2], s * (hw + .003), o.strip[1] - o.strip[0], o.strip[3], .022, GREY); for (const [, e] of o.doors) b.box(e + .18, o.belt - .135, s * (hw - .007), .15, .04, .03, o.handle || DARK); });
      if (o.grille) dig({ on: 'end', pts: o.grille, deep: .05, step: .2 }); if (o.plate) dig({ on: 'end', d: -1, pts: o.plate, deep: .02, step: .3, wall: DARK, floor: '#fff' });
      b.box(L + .047, o.plates[0], 0, .02, .11, .5, '#eceae2').box(-L + (o.plate ? .008 : -.012), o.plates[1], 0, .02, .11, .5, '#eeb81c').geo(new T.CylinderGeometry(.024, .024, .14, 8).rotateZ(PI / 2), mat4(-L + .02, B.rear[0] - .03, .4), '#8d9196'); eggs(...o.mirror, o.mirrorCol || DARK, 9); o.more({ ...t, prof, GREY, DARK, L }); } }); };
const slats = (b, x, ys, w) => { for (const y of ys) b.box(x, y, 0, .01, .007, w, '#3d4146'); }, vee = (flat, x, y0, y1, w, t = .02) => { for (const s of [-1, 1]) flat([[x, y1, s * w], [x, y1, s * (w - t)], [x, y0, 0], [x, y0, s * t]], [1, 0, 0], '#cfd4d8'); }; // the bars of a grille; the V in the middle of it
KIND.push(
  everyday({ len: 3.76, w: 1.61, ax: [-1.306, 1.14], r: .285, belt: .88, top: 1.33, doors: [[.8, -.3, .52], [-.34, -1.18, -.38]], // Fiesta: small and upright, square lamps at the corners, a thin slot for a grille, big grey bumpers and tall tail lamps
    body: [[-1.88, .5, .32, .8, .84], [-1.86, .62, .3, .835, .865], [-1.8, .71, .27, .87, .89], [-1.68, .765, .24, .885, .9], [-1.5, .793, .21, .888, .905], [-1.306, .802, .19, .885, .9], [-.4, .805, .18, .878, .892], [.5, .805, .18, .866, .89], [.9, .802, .18, .852, .9], [1.14, .797, .185, .83, .882], [1.35, .787, .19, .797, .85], [1.55, .765, .2, .757, .803], [1.7, .73, .21, .72, .757], [1.79, .68, .22, .69, .722], [1.845, .61, .24, .655, .685], [1.873, .5, .26, .62, .648], [1.88, .38, .28, .6, .622]],
    cabin: [[-1.78, .66, .86, .9], [-1.68, .69, .86, .99], [-1.5, .71, .86, 1.14], [-1.32, .722, .86, 1.265], [-1.2, .728, .86, 1.308], [-.9, .732, .86, 1.326], [-.2, .735, .86, 1.326], [.08, .735, .86, 1.312], [.24, .733, .86, 1.27], [.58, .722, .85, 1.1], [.9, .7, .84, .93], [1.04, .66, .83, .86]],
    panes: [[[.72, .915], [.24, 1.23], [.06, 1.258], [-.27, 1.265], [-.27, .915]], [[-.35, .915], [-.35, 1.265], [-1.02, 1.258], [-1.14, 1.225], [-1.38, .99], [-1.4, .915]]], front: [.27, .95, .55, .6], back: [-1.23, -1.68, .54, .52], bonnet: [1.05, .67, 1.72, .56], blink: .88,
    lamp: [[.4, .543], [.72, .543], [.722, .652], [.4, .66]], beam: { c: [null, .602, .5] }, split: [[[.606, .53], [.614, .53], [.614, .67], [.606, .67]]], stop: [.63, .74], tailX: 1.68, plate: easy([[-.3, .615], [.3, .615], [.3, .765], [-.3, .765]], .02), plates: [.375, .632],
    bumper: { col: '#44484d', from: [1.5, 1.66], front: [.2, .53], rear: [.22, .555], slot: [.265, .32, .5] }, mirror: [.6, .96, .8, [.62, .92, .73, .1]],
    paint: ({ end, top, rect }, at) => { end(1, '#17181b', rect(-.1, .39, .545, .566), 1.6); at('#d9b9b4', [[.558, .588], [.62, .588], [.62, .636], [.569, .636]]); at(AMBER, [[.565, .655], [1, .655], [1, .7], [.576, .7]]); at('#4c0c0f', [[.563, .646], [1, .646], [1, .655], [.565, .655]]); at('#4c0c0f', [[.576, .7], [1, .7], [1, .708], [.578, .708]]); at(TAIL, [[.545, .575], [1, .575], [1, .795], [.6, .795]]); },
    more: ({ b, wrap, L }) => { for (const d of [1, -1]) wrap({ d, from: d > 0 ? 1.5 : 1.66, col: '#fff', out: .004, prof: [[.2, .0], [.232, .027], [.258, .033]] }); b.box(-L + .0, .775, 0, .03, .022, .3, '#1b1d20'); } }),
  everyday({ len: 4.48, w: 1.714, ax: [-1.277, 1.36], r: .31, belt: .92, top: 1.385, doors: [[.86, -.28, .54], [-.32, -1.2, -.36]], // Vectra: long and sleek, lamps swept back either side of a V in the grille, a dark band round painted bumpers and mirrors that flow out of the bonnet
    body: [[-2.24, .42, .36, .83, .87], [-2.22, .57, .34, .875, .91], [-2.16, .69, .31, .915, .945], [-2.05, .775, .27, .94, .965], [-1.86, .823, .23, .95, .975], [-1.6, .848, .2, .945, .965], [-1.277, .855, .19, .932, .95], [-.4, .857, .18, .918, .935], [.5, .857, .18, .9, .93], [1, .855, .18, .888, .94], [1.36, .848, .19, .85, .91], [1.65, .828, .195, .795, .86], [1.86, .79, .2, .745, .81], [2.01, .735, .21, .698, .762], [2.115, .655, .225, .65, .712], [2.185, .55, .24, .61, .668], [2.225, .42, .26, .575, .625], [2.24, .28, .28, .55, .59]],
    cabin: [[-1.86, .66, .9, .955], [-1.66, .705, .9, 1.06], [-1.38, .74, .9, 1.2], [-1.1, .758, .9, 1.305], [-.88, .768, .9, 1.355], [-.5, .775, .9, 1.378], [-.1, .778, .9, 1.375], [.1, .777, .9, 1.35], [.28, .774, .89, 1.3], [.66, .762, .88, 1.13], [1.04, .73, .87, .965], [1.2, .68, .86, .89]],
    panes: [[[.84, .955], [.28, 1.27], [.08, 1.305], [-.25, 1.315], [-.25, .955]], [[-.33, .955], [-.33, 1.315], [-.78, 1.305], [-.87, 1.285], [-.93, .955]], [[-1.01, .96], [-.97, 1.262], [-1.08, 1.235], [-1.3, 1.11], [-1.52, .98], [-1.51, .96]]], front: [.31, 1.09, .58, .64], back: [-1.12, -1.76, .57, .53], bonnet: [1.22, .71, 2.03, .5], blink: .93,
    lamp: [[.345, .565], [.4, .548], [.79, .562], [.8, .62], [.76, .668], [.4, .66]], beam: { c: [null, .607, .52], r: .044 }, split: [], grille: [[-.25, .553], [.25, .553], [.315, .648], [-.315, .648]], stop: [.62, .68], tailX: 1.94, plate: easy([[-.31, .655], [.31, .655], [.31, .8], [-.31, .8]], .02), plates: [.355, .672],
    bumper: { col: '#fff', from: [1.74, 1.66], front: [.2, .53], rear: [.22, .59], slot: [.255, .325, .6] }, strip: [-.86, .98, .5, .05], handle: '#fff', mirror: [.74, .985, .84, [.79, .94, .76, .14]], mirrorCol: '#fff',
    paint: ({ side, rect }, at) => { at('#dcc6c2', [[.44, .745], [1, .745], [1, .79], [.421, .79]]); at('#4c0c0f', [[.443, .737], [1, .737], [1, .745], [.44, .745]]); at('#c02a2f', [[.492, .62], [1, .62], [1, .63], [.488, .63]]); at(TAIL, [[.5, .6], [1, .6], [1, .84], [.4, .84]]); },
    more: ({ b, flat, wrap, GREY, DARK, L }) => { slats(b, L - .045, [.575, .6, .624], .5); vee(flat, L + .004, .555, .645, .1); for (const [d, y] of [[1, .53], [-1, .59]]) wrap({ d, from: d > 0 ? 1.74 : 1.66, col: GREY, out: .005, prof: [[y - .1, .0385], [y - .03, .03], [y - .008, .008]] }); b.box(-L + .01, .81, 0, .03, .025, .5, '#fff'); } }),
  everyday({ len: 4.06, w: 1.69, ax: [-1.31, 1.205], r: .3, belt: .9, top: 1.365, doors: [[.84, -.3, .54], [-.34, -1.2, -.38]], // Astra: a clean wedge with a steep tail, dark bumpers, a dark band between the tail lamps and a small lip over the rear window
    body: [[-2.03, .52, .33, .79, .83], [-2.01, .64, .31, .83, .865], [-1.95, .735, .28, .875, .905], [-1.83, .795, .245, .9, .922], [-1.62, .83, .21, .908, .93], [-1.31, .843, .19, .903, .92], [-.4, .845, .18, .893, .908], [.5, .845, .18, .878, .9], [.95, .842, .18, .862, .905], [1.205, .836, .185, .832, .88], [1.45, .822, .19, .79, .84], [1.65, .795, .2, .752, .8], [1.8, .75, .21, .715, .76], [1.91, .685, .225, .675, .718], [1.98, .595, .24, .638, .678], [2.018, .48, .26, .605, .64], [2.03, .35, .28, .585, .612]],
    cabin: [[-1.9, .68, .88, .92], [-1.78, .712, .88, 1.02], [-1.58, .738, .88, 1.165], [-1.4, .75, .88, 1.28], [-1.27, .756, .88, 1.335], [-.9, .764, .88, 1.358], [-.2, .768, .88, 1.36], [.06, .768, .88, 1.345], [.24, .766, .88, 1.3], [.6, .756, .87, 1.12], [.95, .73, .85, .945], [1.1, .69, .84, .87]],
    panes: [[[.76, .935], [.24, 1.265], [.05, 1.295], [-.27, 1.3], [-.27, .935]], [[-.35, .935], [-.35, 1.3], [-.92, 1.292], [-1, .935]], [[-1.08, .94], [-1.0, 1.285], [-1.2, 1.255], [-1.45, 1.085], [-1.62, .96], [-1.61, .94]]], front: [.27, 1, .575, .63], back: [-1.3, -1.8, .57, .54], bonnet: [1.12, .7, 1.84, .53], blink: .91,
    lamp: [[.35, .555], [.39, .54], [.745, .545], [.755, .6], [.735, .655], [.37, .65]], beam: { c: [null, .598, .49], r: .044 }, split: [[[.61, .53], [.618, .53], [.618, .67], [.61, .67]]], grille: [[-.25, .553], [.25, .553], [.3, .632], [-.3, .632]], stop: [.64, .72], tailX: 1.8, plates: [.37, .648],
    bumper: { col: '#33373c', from: [1.575, 1.68], front: [.2, .53], rear: [.22, .575], slot: [.262, .322, .55] }, strip: [-.9, .84, .54, .045], mirror: [.68, .975, .83, [.7, .935, .76, .1]],
    paint: ({ end, rect }, at) => { at(AMBER, rect(.51, 1, .748, .775)); at('#4c0c0f', rect(.51, 1, .74, .748)); at(TAIL, rect(.51, 1, .62, .79)); at('#26292d', rect(-.1, .51, .612, .79)); },
    more: ({ b, flat, L }) => { slats(b, L - .045, [.572, .595, .617], .48); vee(flat, L + .004, .555, .63, .085); b.geo(new T.BoxGeometry(.2, .036, .95).rotateZ(.14), mat4(-1.335, 1.33, 0), '#26292d'); } }));
// ---------- the bus: a double decker modelled on photographs of the Optare Spectra, in plain red with a grey skirt and a thin white line; no maker's badge ----------
// It keeps the old bus's length, width and height, so roads, stops, seats and handling are as they were. There are only a few buses, so it can afford the detail.
const ADVERT = { x0: -2.9, x1: 2.7, y0: 2.485, y1: 2.975, z: 1.2 }; // left plain on both sides for adverts: 5.6 x .49 m, the shape of a real London bus side (80 to 7). Nothing else may go here
const BUS = (() => {
  const b = new Batch(), RED = '#b81c24', SEAM = '#7d1218', WHITE = '#ece8df', BLACK = '#17181b', GASKET = '#0e0f11', GLASS = '#30424e', GREY = '#565a5f', DARK = '#3c4046', AMBER = '#d9781c', TAIL = '#a3161a', CLEAR = '#fbfcfc', STEEL = '#8d9196', both = f => { f(-1); f(1); };
  // the skin: a rounded plan (nose, half width, tail) at each height, joined up
  const plan = [[.27, 4.4, 1.17, -4.43], [.34, 4.45, 1.19, -4.47], [.62, 4.46, 1.2, -4.48], [1.02, 4.46, 1.2, -4.48], [1.28, 4.45, 1.2, -4.48], [2.4, 4.38, 1.2, -4.47], [2.47, 4.39, 1.2, -4.47], [2.96, 4.37, 1.2, -4.45], [3.95, 4.27, 1.185, -4.36], [4.14, 4.25, 1.17, -4.33], [4.25, 4.21, 1.13, -4.28], [4.33, 4.12, 1.04, -4.18], [4.375, 3.94, .88, -4]];
  const half = ([, f, w, r]) => { const P = [[r, 0], [r, w * .5]], cr = .16, cf = .36, cz = .27; for (let i = 0; i <= 4; i++) { const a = i / 4 * PI / 2; P.push([r + cr - Math.cos(a) * cr, w - cr + Math.sin(a) * cr]); } for (const x of [-3.4, -2.4, 0, 2.2, 3.1]) P.push([x, w]); for (let i = 0; i <= 6; i++) { const a = i / 6 * PI / 2; P.push([f - cf + Math.sin(a) * (cf - .05), w - cz + Math.cos(a) * cz]); } P.push([f - .02, w * .42], [f, 0]); return P; };
  const round = l => { const h = half(l); return [...h, ...h.slice(1, -1).reverse().map(([x, z]) => [x, -z])]; }, row = y => { const i = clamp(plan.findIndex(l => l[0] >= y), 1, plan.length - 1), t = (y - plan[i - 1][0]) / (plan[i][0] - plan[i - 1][0]); return plan[i].map((v, k) => lerp(plan[i - 1][k], v, t)); };
  const rings = plan.map(l => round(l).map(([x, z]) => [x, l[0], z])), m = rings[0].length, I = []; for (let i = 0; i < rings.length - 1; i++) for (let j = 0; j < m; j++) { const a = i * m + j, c = i * m + (j + 1) % m; I.push(a, c, c + m, a, c + m, a + m); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(rings.flat(2), 3)); g.setIndex(I); g.computeVertexNormals(); const G = g.toNonIndexed(), P = G.attributes.position.array, N = G.attributes.normal.array, tris = []; for (let i = 0; i < P.length; i += 9) tris.push([0, 3, 6].map(k => [P[i + k], P[i + k + 1], P[i + k + 2], N[i + k], N[i + k + 1], N[i + k + 2]]));
  const put = (p, col) => { const k = C(col); for (let i = 1; i < p.length - 1; i++) for (const o of [p[0], p[i], p[i + 1]]) { b.p.push(o[0], o[1], o[2]); b.n.push(o[3], o[4], o[5]); b.c.push(k.r, k.g, k.b); b.u.push(0, 0); } };
  const flat = (pts, hint, col) => { const V = pts.map(p => new V3(...p)), n = new V3(); for (let i = 1; i < V.length - 1; i++) n.add(V[i].clone().sub(V[0]).cross(V[i + 1].clone().sub(V[0]))); n.normalize(); const ok = n.dot(new V3(...hint)) >= 0; if (!ok) n.negate(); const Q = pts.map(p => [...p, n.x, n.y, n.z]); put(ok ? Q : Q.reverse(), col); };
  // where the skin is, and which way it faces, at a point seen from an end [z, y] or a side [x, y]; q: pushed this far out
  const skin = (on, d, u, v, q = 0) => { const [U, D] = on === 'end' ? [2, 0] : [0, 2]; let best = null; for (const t of tris) { const [a, e, c] = t, k = (e[1] - c[1]) * (a[U] - c[U]) + (c[U] - e[U]) * (a[1] - c[1]); if (Math.abs(k) < 1e-9) continue; const A = ((e[1] - c[1]) * (u - c[U]) + (c[U] - e[U]) * (v - c[1])) / k, E = ((c[1] - a[1]) * (u - c[U]) + (a[U] - c[U]) * (v - c[1])) / k; if (A < -1e-4 || E < -1e-4 || A + E > 1.0001) continue; const o = a.map((_, i) => A * a[i] + E * e[i] + (1 - A - E) * c[i]); if (!best || d * o[D] > d * best[D]) best = o; } const o = best || [on === 'end' ? d * 4.4 : u, v, on === 'end' ? u : d * 1.2, on === 'end' ? d : 0, 0, on === 'end' ? 0 : d]; return [o[0] + o[3] * q, o[1] + o[4] * q, o[2] + o[5] * q, o[3], o[4], o[5]]; };
  // paint: shapes cut exactly into the skin, each pushed in by `deep`, with its edges lined. The first in the list wins
  const patches = [], walls = [], easyBox = (a, e, y0, y1, c) => { const [p, q] = a < e ? [a, e] : [e, a]; return c ? easy([[p, y0], [q, y0], [q, y1], [p, y1]], c) : [[p, y0], [q, y0], [q, y1], [p, y1]]; };
  const shape = (on, d, col, pts, deep = 0, wall = GASKET, from = 0) => { let A = 0; pts.forEach((p, i) => { const q = pts[(i + 1) % pts.length]; A += p[0] * q[1] - q[0] * p[1]; }); if (A < 0) pts = [...pts].reverse(); const U = on === 'end' ? 2 : 0; patches.push([col, [...pts.map((p, i) => { const q = pts[(i + 1) % pts.length], a = -(q[1] - p[1]), c = q[0] - p[0], l = Math.hypot(a, c) || 1, n = [0, c / l, 0]; n[U] = a / l; return [n, (a * p[0] + c * p[1]) / l]; }), on === 'end' ? [[d, 0, 0], 3.9] : [[0, 0, d], .9]], deep]); if (deep) walls.push([on, d, pts, deep, wall, from]); };
  const side = (s, col, x0, x1, y0, y1, c = 0, ...k) => shape('side', s, col, easyBox(x0, x1, y0, y1, c), ...k), end = (d, col, z0, z1, y0, y1, c = 0, ...k) => shape('end', d, col, easyBox(z0, z1, y0, y1, c), ...k), all = (col, y0, y1) => patches.push([col, [[[0, 1, 0], y0], [[0, -1, 0], -y1]], 0]);
  // front: upper windows in two halves, the blind, the big windscreen, grille and lamps
  both(s => end(1, GLASS, s * .022, s * 1.13, 3.06, 3.96, .07, .03)); end(1, GASKET, -1.165, 1.165, 3.02, 4.0, .1);
  end(1, VOID, -.8, .8, 2.52, 2.94, .03, .035); end(1, GASKET, -.83, .83, 2.49, 2.97, .05);
  end(1, GLASS, -1.15, 1.15, 1.34, 2.34, .1, .035); end(1, GASKET, -1.18, 1.18, 1.3, 2.38, .13);
  end(1, VOID, -.56, .56, .72, .9, .02, .07); both(s => { end(1, '#aeb9bf', s * .62, s * .93, .715, .905, .025, .06, '#59626a'); end(1, AMBER, s * .955, s * 1.165, .715, .905, .02, .012); }); end(1, BLACK, -1.185, 1.185, .69, .93, .03);
  end(1, SEAM, -1.12, 1.12, .985, .993); end(1, SEAM, -1.12, 1.12, 1.255, 1.263);
  // back: one window upstairs, none below; the flap over the engine, the engine door and the tall stacks of lamps
  shape('end', -1, GLASS, easy([[-.9, 3.12], [.9, 3.12], [.96, 3.84], [-.96, 3.84]], .07), .03); shape('end', -1, GASKET, easy([[-.94, 3.08], [.94, 3.08], [1.0, 3.88], [-1.0, 3.88]], .09));
  both(s => { end(-1, GASKET, s * .84, s * 1.1, .77, 1.54, .02, .03); end(-1, GASKET, s * .84, s * .99, 2.6, 2.86, .015, .02); });
  { const frame = (z, y0, y1, t = .007) => { for (const e of [-z, z]) end(-1, GASKET, e - t, e + t, y0, y1, 0, .012); for (const y of [y0, y1]) end(-1, GASKET, -z, z, y - t, y + t, 0, .012); }; frame(.76, 1.62, 2.38); frame(.76, .7, 1.56); }
  end(-1, SEAM, -1.19, 1.19, 3.0, 3.01); end(-1, SEAM, -1.19, 1.19, 1.586, 1.594);
  // sides: upstairs windows with sliding tops, then downstairs. Each pane is sunk into its rubber
  const pane = (s, x0, x1, y0, y1, c, bar) => { side(s, GLASS, x0, x1, y0, y1, c, .024); if (bar) bars.push([s, x0, x1, bar]); }, bars = [];
  both(s => { const U = [-4.12, -2.95, -1.75, -.55, .65, 1.85, 3.72]; for (let i = 0; i < 6; i++) pane(s, U[i] + .035, U[i + 1] - .035, 3.06, 3.88, .07, i > 0 && i < 5 && 3.65); side(s, BLACK, U[0] - .02, U[6] + .02, 3.02, 3.92, .09); });
  { const D = [-3.35, -2.1, -.85, .4, 1.65, 3.0]; for (let i = 0; i < 5; i++) pane(-1, D[i] + .035, D[i + 1] - .035, 1.45, 2.3, .07, i > 0 && 2.09); } // nearside: windows and folding doors
  for (const x of [3.13, 3.57]) side(-1, GLASS, x + .045, x + .385, .5, 2.26, .04, .06, BLACK, .035); side(-1, GASKET, 3.1, 4.02, .34, 2.36, 0, .035); side(-1, BLACK, -3.45, 3.06, 1.4, 2.36, .06);
  for (const [a, e] of [[-3.36, -2.15], [-2.09, -.88], [-.82, .4]]) pane(1, a, e, 1.45, 2.3, .07, 2.09); // offside: windows, a blank panel over the stairs, the driver's window, the emergency door
  side(1, '#101114', .5, 2.56, 1.45, 2.3, .05, .008); side(1, GLASS, 2.74, 3.88, 1.32, 2.29, .08, .03); side(1, GASKET, 2.69, 3.93, 1.27, 2.34, .1);
  pane(1, -3.86, -3.54, 1.42, 2.3, .05); side(1, BLACK, -3.93, 2.64, 1.4, 2.36, .06);
  for (const x of [-3.95, -3.45]) side(1, GASKET, x - .007, x + .007, .5, 2.4, 0, .012);
  both(s => { side(s, VOID, -4.28, -4.0, .95, 1.42, .015, .05); side(s, VOID, -4.22, -4.08, 2.54, 2.93, .012, .05); side(s, AMBER, 3.24, 3.33, 1.06, 1.1); side(s, SEAM, -4.3, 3.05, 1.176, 1.184); }); // engine vents, side repeaters, the seam below the windows
  for (const x of [-1.7, -.5, .7]) both(s => side(s, DARK, x - .006, x + .006, .3, .655, 0, .008)); side(1, SEAM, 1.0, 1.28, .78, .788); side(1, SEAM, 1.0, 1.28, 1.05, 1.058); for (const x of [1.0, 1.28]) side(1, SEAM, x - .004, x + .004, .78, 1.058); // skirt joints and the fuel flap
  all(WHITE, 2.405, 2.45); all(DARK, .655, .665); all(GREY, -9, .655);
  const v = (o, [n, d]) => o[0] * n[0] + o[1] * n[1] + o[2] * n[2] - d, press = (o, d) => d ? [o[0] - o[3] * d, o[1] - o[4] * d, o[2] - o[5] * d, o[3], o[4], o[5]] : o;
  for (const t of tris) { let bits = [t]; for (const [c, cut, deep] of patches) { const next = []; for (const bit of bits) { if (cut.some(q => bit.every(o => v(o, q) <= 1e-6))) { next.push(bit); continue; } let p = bit; for (const q of cut) { if (p.every(o => v(o, q) >= -1e-6)) continue; const yes = [], no = []; p.forEach((o, i) => { const e = p[(i + 1) % p.length], a = v(o, q), w = v(e, q); (a >= 0 ? yes : no).push(o); if (a >= 0 !== w >= 0) { const z = o.map((k, j) => lerp(k, e[j], a / (a - w))); yes.push(z); no.push(z); } }); if (no.length > 2) next.push(no); p = yes; if (p.length < 3) break; } if (p.length > 2) put(p.map(o => press(o, deep)), c); } bits = next; } for (const p of bits) put(p, RED); }
  for (const [on, d, pts, deep, col, from] of walls) { const M = pts.flatMap((p, i) => { const q = pts[(i + 1) % pts.length], n = on === 'end' ? Math.max(1, Math.ceil(Math.hypot(q[0] - p[0], q[1] - p[1]) / .22)) : 1; return Array.from({ length: n }, (_, k) => [lerp(p[0], q[0], k / n), lerp(p[1], q[1], k / n)]); }), mid = [0, 1].map(k => M.reduce((a, p) => a + p[k], 0) / M.length), S = M.map(p => skin(on, d, p[0], p[1])); S.forEach((a, i) => { const e = S[(i + 1) % S.length], p = M[i], q = M[(i + 1) % M.length], h = [0, mid[1] - (p[1] + q[1]) / 2, 0]; h[on === 'end' ? 2 : 0] = mid[0] - (p[0] + q[0]) / 2; const at = (o, k) => press(o, k).slice(0, 3); flat([at(a, from), at(e, from), at(e, deep), at(a, deep)], h, col); }); }
  { const r = rings.at(-1), f = rings[0]; for (let j = 1; j < m - 1; j++) { put([r[0], r[j], r[j + 1]].map(o => [...o, 0, 1, 0]), RED); put([f[0], f[j + 1], f[j]].map(o => [...o, 0, -1, 0]), BLACK); } }
  // strips that run round the body and stand proud of it: the bumpers, the peak round the roof, the gutter
  const belt = (prof, far, col) => { const L = prof.map(([y, q]) => { const o = round(row(y)); return o.map((p, i) => { const a = o[(i + m - 1) % m], e = o[(i + 1) % m], x = e[1] - a[1], z = a[0] - e[0], l = Math.hypot(x, z) || 1, k = (x * p[0] + z * p[1] < 0 ? -1 : 1) / l, w = far(p[0]); return { p: [p[0] + x * k * q * w, y, p[1] + z * k * q * w], n: [x * k, z * k], w }; }); }); for (let i = 0; i < m; i++) { const j = (i + 1) % m; if (!L[0][i].w && !L[0][j].w) continue; for (let k = 0; k < prof.length - 1; k++) { const dy = prof[k + 1][0] - prof[k][0], dq = prof[k + 1][1] - prof[k][1], l = Math.hypot(dy, dq), o = (r, c) => [...L[r][c].p, L[r][c].n[0] * dy / l, -dq / l, L[r][c].n[1] * dy / l], q = [o(k, i), o(k, j), o(k + 1, j), o(k + 1, i)], A = new V3(...q[1]).sub(new V3(...q[0])), B = new V3(...q[2]).sub(new V3(...q[0])); put(A.cross(B).dot(new V3(q[0][3] + q[2][3], q[0][4] + q[2][4], q[0][5] + q[2][5])) >= 0 ? q : q.reverse(), col); } } };
  belt([[.275, -.02], [.3, .028], [.36, .045], [.59, .045], [.64, .03], [.66, -.004]], x => x > 3.15 ? 1 : 0, GREY); belt([[.275, -.02], [.3, .02], [.36, .03], [.58, .03], [.65, -.004]], x => x < -3.45 ? 1 : 0, GREY);
  belt([[4.04, -.004], [4.075, .026], [4.15, .03], [4.2, .02], [4.235, -.004]], x => x > 3.2 ? 1 : 0, RED); belt([[4.0, -.003], [4.01, .014], [4.03, .014], [4.045, -.003]], () => 1, RED); belt([[2.985, -.003], [2.992, .02], [3.006, .02], [3.014, -.003]], x => x > 3.2 ? 1 : 0, RED);
  // the bits that stick out
  const block = (n, k) => { const g = new T.SphereGeometry(1, n, k), P = g.attributes.position; for (let i = 0; i < P.count; i++) P.setXYZ(i, ...[P.getX(i), P.getY(i), P.getZ(i)].map(v => Math.sign(v) * Math.abs(v) ** .5)); g.computeVertexNormals(); return g; }; // a block with well rounded corners
  const lens = (d, z, y, back, [hx, hy, hz], col) => { const [x, , , nx, , nz] = skin('end', d, z, y, -back); b.geo(block(12, 8), mat4(x, y, z, Math.atan2(-nz, nx) + (d < 0 ? PI : 0)).multiply(new T.Matrix4().makeScale(hx, hy, hz)), col); }, tube = (pts, r, col) => b.geo(new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p => new V3(...p))), 10, r, 6), null, col);
  b.box(0, .1, 0, 8.3, .2, 1.8, BLACK); // underbody
  b.box(4.5, .43, 0, .03, .12, .54, '#eceae2').box(-4.505, .42, 0, .03, .12, .54, '#eeb81c').geo(new T.CylinderGeometry(.045, .045, .2, 10, 1, true).rotateZ(PI / 2), mat4(-4.5, .32, .62), '#55585d').geo(new T.CylinderGeometry(.044, .044, .01, 10).rotateZ(PI / 2), mat4(-4.52, .32, .62), VOID); // plates, exhaust
  for (let i = 0; i < 5; i++) b.box(4.425, .738 + i * .034, 0, .03, .012, 1.12, '#4a4f55'); // the grille's slats
  both(s => { lens(1, s * .775, .81, .045, [.03, .08, .14], CLEAR); // headlamps
    for (const [y, c] of [[.85, TAIL], [1.0, AMBER], [1.155, CLEAR], [1.31, TAIL], [1.46, AMBER]]) lens(-1, s * .965, y, .022, [.03, .066, .1], c); for (const [y, c] of [[2.67, TAIL], [2.79, AMBER]]) lens(-1, s * .915, y, .015, [.024, .052, .058], c); // tail lamps
    for (const z of [.45, .28]) b.box(-4.49, .8, s * z, .02, .014, .1, GASKET); b.box(-4.49, 1.7, s * .5, .03, .016, .13, STEEL); // handles
    for (let i = 0; i < 6; i++) b.box(-4.14, .985 + i * .073, s * 1.182, .27, .014, .03, '#3c4047'); for (let i = 0; i < 6; i++) b.box(-4.15, 2.57 + i * .06, s * 1.182, .13, .012, .03, '#3c4047'); // the vents' slats
    b.geo(block(10, 6), mat4(...skin('end', 1, s * .98, 4.12, .03).slice(0, 3), s * -.5).multiply(new T.Matrix4().makeScale(.02, .022, .07)), AMBER); // marker lamps in the peak
    tube([[4.33, 2.4, s * 1.1], [4.47, 2.44, s * 1.22], [4.53, 2.38, s * 1.34], [4.53, 2.2, s * 1.37], [4.52, 1.98, s * 1.37]], .013, BLACK); b.geo(block(12, 8), mat4(4.51, 2.03, s * 1.38).multiply(new T.Matrix4().makeScale(.05, .19, .1)), BLACK).geo(block(10, 6), mat4(4.468, 2.03, s * 1.38).multiply(new T.Matrix4().makeScale(.012, .165, .08)), '#9fb0b8'); }); // mirrors on looped arms
  for (const [z0, z1] of [[.62, -.14], [-.2, -.96]]) { const a = skin('end', 1, z0, 1.3, .02), e = skin('end', 1, z1, 1.43, .012), k = skin('end', 1, lerp(z0, z1, .3), 1.39, .004), l = skin('end', 1, z1 - .02, 1.44, .004); tube([a, [...a].map((v, i) => lerp(v, e[i], .5)), e].map(p => p.slice(0, 3)), .011, BLACK); tube([k, skin('end', 1, lerp(z0, z1, .68), 1.415, .004), l].map(p => p.slice(0, 3)), .009, GASKET); b.geo(new T.CylinderGeometry(.03, .03, .04, 10).rotateZ(PI / 2), mat4(a[0], a[1], a[2]), BLACK); } // wipers
  for (const [s, x0, x1, y] of bars) { const z = skin('side', s, (x0 + x1) / 2, y, -.014)[2]; b.box((x0 + x1) / 2, y - .012, z, x1 - x0 - .01, .024, .024, GASKET); if (x1 - x0 > .9) b.box((x0 + x1) / 2, y + .01, z, .02, (y > 3 ? 3.87 : 2.29) - y - .01, .02, GASKET); } // sliding tops
  b.box(3.56, .4, -1.178, .03, 1.94, .03, BLACK); for (const x of [3.5, 3.63]) b.box(x, .95, -1.17, .02, .75, .03, '#e9c53a'); b.box(3.31, 1.33, 1.185, .025, .95, .03, GASKET); b.box(-3.55, 1.12, 1.2, .1, .03, .03, STEEL); // door edges and rails, the driver's sliding window, the emergency door's handle
  // wheels, in real arches with a rubber lip
  const AX = [-2.6, 2.2], r = .48, zw = 1.075; for (const x of AX) hollow(b, x, r, r + .09, zw, .28); { const k = C('#0b0c0e').clone(), q = C(VOID).clone(); for (let i = 0; i < b.c.length; i += 3) if (Math.abs(b.c[i] - k.r) + Math.abs(b.c[i + 1] - k.g) + Math.abs(b.c[i + 2] - k.b) < 1e-6) { b.c[i] = q.r; b.c[i + 1] = q.g; b.c[i + 2] = q.b; } } // matt inside the arches, so nothing glints
  for (const x of AX) both(s => b.geo(new T.TorusGeometry(r + .1, .022, 6, 22, PI + .5).rotateZ(-.25), mat4(x, r, s * 1.2), '#1b1d20')); wheels(b, AX, zw, r);
  for (const x of AX) both(s => { const a = b.p.length, f = x > 0, z = s * (zw + .13); b.geo(new T.CylinderGeometry(f ? .1 : .125, f ? .13 : .15, .07, 12).rotateX(s * PI / 2), mat4(x, r, z + s * .025), STEEL).geo(new T.CylinderGeometry(.05, .07, .04, 10).rotateX(s * PI / 2), mat4(x, r, z + s * .075), '#5c6066'); for (let i = 0; i < 8; i++) { const t = (i + .5) / 8 * PI * 2; b.geo(new T.BoxGeometry(.026, .026, .03), mat4(x + Math.cos(t) * .2, r + Math.sin(t) * .2, z + s * .012), '#5c6066'); } wheelPart(b, a, x, r, null, f ? zw : 0); }); // hubs and wheel nuts
  // what shines: headlamps and the destination blind at the front, tail lamps at the back
  const front = new Batch(), back = new Batch(), glow = (l, d, z, y, q, h, w, col) => { const [x, , , nx, , nz] = skin('end', d, z, y, q); l.box(x, y - h / 2, z, .012, h, w, col, Math.atan2(-nz, nx) + (d < 0 ? PI : 0)); };
  both(s => { glow(front, 1, s * .775, .81, -.012, .12, .22, '#fff'); for (const y of [.85, 1.31]) glow(back, -1, s * .965, y, .009, .1, .15, '#ff2018'); glow(back, -1, s * .915, 2.67, .01, .07, .08, '#ff2018'); });
  const FONT = { A: 'ehhvhhh', B: 'uhhuhhu', C: 'ehggghe', D: 'uhhhhhu', E: 'vgguggv', G: 'ehgnhhf', H: 'hhhvhhh', L: 'ggggggv', M: 'hrllhhh', N: 'hhpljhh', O: 'ehhhhhe', R: 'uhhukih', S: 'fgge11u', T: 'v444444', U: 'hhhhhhe', W: 'hhhllla', Y: 'hha4444', 9: 'ehhf11e', 6: 'egguhhe'.replace(' ', '') }; // five dots across, seven down: each row a number in base 32
  const say = (txt, z, y, u, h = u * 1.13) => { for (const ch of txt) { const f = FONT[ch]; if (f) for (let j = 0; j < 7; j++) { const n = parseInt(f[j], 32); for (let i = 0; i < 5; i++) if (n >> (4 - i) & 1) { let k = i; while (k < 5 && n >> (4 - k) & 1) k++; const o = skin('end', 1, z - (i + k) / 2 * u, y - j * h, -.03); front.quad(new V3(o[0], y - j * h, z - i * u), new V3(0, 0, -(k - i) * u + u * .1), new V3(0, h * .88, 0), '#f3dc3a'); i = k; } } z -= (f ? 6 : 3) * u; } };
  say('BRANSCHURCH TOWN', .74, 2.888, .0098); say('MARDY GREEN', .74, 2.796, .0098); say('ROMSLEY', .74, 2.695, .0235, .021); say('96', -.3, 2.875, .037, .046);
  return { g: b.build(), front: front.build(), back: back.build() };
})();
KIND[2].g = BUS.g; const OWNL = { 2: [BUS.front, BUS.back] }; // vehicles with lamps of their own shape: front, back
// ---------- the vans: a Ford Transit (with the "smiley" nose it had from 1994) and a Vauxhall Combo B, modelled on photographs, no makers' badges ----------
const PRESS = 'pressed in', VAN2 = 13, isVan = k => k === 1 || k === VAN2;
const van = ({ len, st, bumpers, ax, r, arch, patches: P0, lamps, door, more }) => {
  const b = new Batch(), L = len / 2, w = Math.max(...st.map(s => s[1])), both = f => { f(-1); f(1); }, BLACK = '#1b1d20', GASKET = '#0e0f11', patches = [];
  // the skin: x, half width, underside, top, half width at the top, how rounded the top edge is
  const ring = ([x, w, yb, yt, wt, r]) => { const h = [[w * .9, yb], [w * .985, lerp(yb, yt, .1)], [w, lerp(yb, yt, .28)], [w, lerp(yb, yt, .5)], [lerp(w, wt + r * .12, .55), lerp(yb, yt - r, .78)], [wt + r * .12, yt - r], [wt - r * .22, yt - r * .28], [wt - r, yt], [wt * .45, yt + .018], [0, yt + .022]]; return [...h, ...h.slice(0, -1).reverse().map(([z, y]) => [-z, y])].map(([z, y]) => [x, y, z]); };
  const S = []; for (let i = 0; i < st.length - 1; i++) { const n = Math.max(1, Math.round((st[i + 1][0] - st[i][0]) / .45)); for (let k = 0; k < n; k++) S.push(st[i].map((v, e) => lerp(v, st[i + 1][e], k / n))); } S.push(st.at(-1));
  const rings = S.map(ring), m = rings[0].length, I = []; for (let i = 0; i < rings.length - 1; i++) for (let j = 0; j < m - 1; j++) { const a = i * m + j, c = a + m; I.push(a, c, c + 1, a, c + 1, a + 1); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(rings.flat(2), 3)); g.setIndex(I); g.computeVertexNormals(); const G = g.toNonIndexed(), Q = G.attributes.position.array, N = G.attributes.normal.array, tris = []; for (let i = 0; i < Q.length; i += 9) tris.push([0, 3, 6].map(k => [Q[i + k], Q[i + k + 1], Q[i + k + 2], N[i + k], N[i + k + 1], N[i + k + 2]]));
  for (const [R, d] of [[rings[0], -1], [rings.at(-1), 1]]) for (let j = 1; j < m - 1; j++) tris.push([R[0], ...(d < 0 ? [R[j], R[j + 1]] : [R[j + 1], R[j]])].map(o => [...o, d, 0, 0]));
  // paint: shapes cut exactly into the skin; the first in the list wins
  const area = (col, pts, u, v, more) => { let A = 0; pts.forEach((p, i) => { const q = pts[(i + 1) % pts.length]; A += p[0] * q[1] - q[0] * p[1]; }); if (A < 0) pts = [...pts].reverse(); patches.push([col, [...pts.map((p, i) => { const q = pts[(i + 1) % pts.length], a = -(q[1] - p[1]), c = q[0] - p[0], n = [0, 0, 0]; n[u] = a; n[v] = c; return [n, a * p[0] + c * p[1]]; }), ...more]]); };
  const rect = (a, e, y0, y1, c = 0) => { const [p, q] = a < e ? [a, e] : [e, a]; return c ? [[p + c, y0], [q - c, y0], [q, y0 + c], [q, y1 - c], [q - c, y1], [p + c, y1], [p, y1 - c], [p, y0 + c]] : [[p, y0], [q, y0], [q, y1], [p, y1]]; };
  const kit = { side: (s, col, pts) => area(col, pts, 0, 1, [[[0, 0, s], .5]]), end: (d, col, pts, x) => area(col, pts, 2, 1, [[[d, 0, 0], x]]), top: (col, pts, y) => area(col, pts, 0, 2, [[[0, 1, 0], y]]), rect, both, L, w, BLACK, GASKET, GLASS: '#22303a' };
  P0(kit);
  const put = (p, col) => { const k = C(col); for (let i = 1; i < p.length - 1; i++) for (const o of [p[0], p[i], p[i + 1]]) { b.p.push(o[0], o[1], o[2]); b.n.push(o[3], o[4], o[5]); b.c.push(k.r, k.g, k.b); b.u.push(0, 0); } }, val = (o, [n, d]) => o[0] * n[0] + o[1] * n[1] + o[2] * n[2] - d;
  for (const t of tris) { let bits = [t]; for (const [c, cut] of patches) { const next = []; for (const bit of bits) { if (cut.some(q => bit.every(o => val(o, q) <= 1e-6))) { next.push(bit); continue; } let p = bit; const off = []; for (const q of cut) { if (p.every(o => val(o, q) >= -1e-6)) continue; const yes = [], no = []; p.forEach((o, i) => { const e = p[(i + 1) % p.length], a = val(o, q), z = val(e, q); (a >= 0 ? yes : no).push(o); if (a >= 0 !== z >= 0) { const f = o.map((k, j) => lerp(k, e[j], a / (a - z))); yes.push(f); no.push(f); } }); if (no.length > 2) off.push(no); p = yes; if (p.length < 3) break; } if (p.length > 2) { next.push(...off); if (c === PRESS) put(p.map(o => [o[0], o[1], o[2] - Math.sign(o[2]) * .012, ...o.slice(3)]), '#fff'); else if (c) put(p, c); } else next.push(bit); } bits = next; } for (const p of bits) put(p, '#fff'); }
  // bumpers: a strip that wraps round the corners
  for (const [d, x0, x1, y0, y1, W, cx, cz, bow, col, reach = 9] of bumpers) {
    const h = [[x0, W]]; for (let i = 0; i <= 5; i++) { const a = i / 5 * PI / 2; h.push([x1 - bow - cx + Math.sin(a) * cx, W - cz + Math.cos(a) * cz]); } h.push([x1 - bow * .25, (W - cz) * .5], [x1, 0]); const o = [...h, ...h.slice(0, -1).reverse().map(([x, z]) => [x, -z])];
    const nor = o.map((p, i) => { const a = o[Math.max(0, i - 1)], e = o[Math.min(o.length - 1, i + 1)], x = a[1] - e[1], z = e[0] - a[0], l = Math.hypot(x, z) || 1; return [d * x / l, z / l]; }), H = y1 - y0, prof = reach < 9 ? [[y0, .004], [y1, .004]] : [[y0, -.05], [y0 + H * .07, -.014], [y0 + H * .3, 0], [y0 + H * .72, 0], [y1 - H * .08, -.016], [y1, -.055]]; // rounded over at the top and bottom
    const at = (i, j) => { const [y, q] = prof[j], a = prof[Math.max(0, j - 1)], e = prof[Math.min(prof.length - 1, j + 1)], dy = e[0] - a[0], dq = e[1] - a[1], l = Math.hypot(dy, dq), [nx, nz] = nor[i]; return [d * o[i][0] + nx * q, y, o[i][1] + nz * q, nx * dy / l, -dq / l, nz * dy / l]; };
    for (let i = 0; i < o.length - 1; i++) if (Math.max(Math.abs(o[i][1]), Math.abs(o[i + 1][1])) <= reach + 1e-6) for (let j = 0; j < prof.length - 1; j++) { const q = [at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1)]; put(d > 0 ? q : q.reverse(), col); }
    if (reach === 9) for (const [j, up] of [[prof.length - 1, 1], [0, -1]]) { const q = o.map((_, i) => [...at(i, j).slice(0, 3), 0, up, 0]); put(d * up > 0 ? q : q.reverse(), col); }
  }
  b.box(0, .2, 0, len - .5, .2, w * 1.7, BLACK);
  const out = (on, d, u, v) => { const [U, D] = on === 'end' ? [2, 0] : [0, 2]; let best = -9; for (const t of tris) { const [a, e, c] = t, k = (e[1] - c[1]) * (a[U] - c[U]) + (c[U] - e[U]) * (a[1] - c[1]); if (Math.abs(k) < 1e-9) continue; const p = ((e[1] - c[1]) * (u - c[U]) + (c[U] - e[U]) * (v - c[1])) / k, q = ((c[1] - a[1]) * (u - c[U]) + (a[U] - c[U]) * (v - c[1])) / k; if (p > -1e-4 && q > -1e-4 && p + q < 1.0001) best = Math.max(best, d * (p * a[D] + q * e[D] + (1 - p - q) * c[D])); } return best; };
  const hug = (x, y) => clamp(out('side', 1, x, y), w - .12, w); // how far out the side is here
  for (const x of ax) both(s => { const c = [x, r, s * (w + .006), 0, 0, s]; for (const [R, col, up] of [[r + .1, arch, 0], [r + .055, '#0b0c0e', .003]]) for (let i = 0; i < 12; i++) { const at = k => { const a = lerp(-.12, PI + .12, k / 12); const X = x + Math.cos(a) * R, Y = r + Math.sin(a) * R; const h = hug(X, Math.max(Y, .4)); return [X, Y, s * (h + .006 + up + (w - h) * .3), 0, 0, s]; }, q = [[c[0], c[1], s * (w + .006 + up), 0, 0, s], at(i), at(i + 1)]; put(s > 0 ? q : q.reverse(), col); } });
  hollow(b, ax[1], r, r + .05, w - .115, .3); wheels(b, ax, w - .115, r);
  // depth: how far out the skin is at a point seen from an end [z, y] or a side [x, y]; hollows lined from their edge in; lamps, mirrors and lips
  const flat = (pts, hint, col) => { const V = pts.map(p => new V3(...p)), n = new V3(); for (let i = 1; i < V.length - 1; i++) n.add(V[i].clone().sub(V[0]).cross(V[i + 1].clone().sub(V[0]))); n.normalize(); const ok = n.dot(new V3(...hint)) >= 0; if (!ok) n.negate(); const P = pts.map(p => [...p, n.x, n.y, n.z]); put(ok ? P : P.reverse(), col); };
  const cup = ({ on = 'end', d = 1, pts, deep, wall = VOID, floor = VOID }) => { const M = pts.flatMap((p, i) => { const q = pts[(i + 1) % pts.length], n = Math.max(1, Math.ceil(Math.hypot(q[0] - p[0], q[1] - p[1]) / .3)); return Array.from({ length: n }, (_, k) => [lerp(p[0], q[0], k / n), lerp(p[1], q[1], k / n)]); }), P = ([u, v], q) => { const x = d * (out(on, d, u, v) - q); return on === 'end' ? [x, v, u] : [u, v, x]; }, mid = [0, 1].map(k => M.reduce((a, p) => a + p[k], 0) / M.length), c = P(mid, deep), D = on === 'end' ? [d, 0, 0] : [0, 0, d];
    M.forEach((p, i) => { const q = M[(i + 1) % M.length], a = P(p, 0), e = P(q, 0), A = P(p, deep), E = P(q, deep); flat([a, e, E, A], c.map((v, k) => v - (A[k] + E[k]) / 2), wall); if (floor) flat([c, A, E], D, floor); }); };
  const turned = (x, y, z, s, yaw) => mat4(x, y, s * z).multiply(new T.Matrix4().makeRotationY(-s * yaw)), beam = (s, y, z, R, yaw, back) => { const x = out('end', 1, z, y) - back, m = turned(x, y, z, s, yaw); b.geo(new T.CylinderGeometry(R * 1.14, R * 1.2, .03, 14).rotateZ(-PI / 2), m, '#e6ebed').geo(new T.SphereGeometry(1, 12, 6).scale(.03, R, R).translate(.012, 0, 0), m, '#fbfcfc'); };
  const glare = (l, s, y, z, R, yaw, back) => l.geo(new T.CylinderGeometry(R * .8, R * .8, .004, 14).rotateZ(-PI / 2).translate(.046, 0, 0), turned(out('end', 1, z, y) - back, y, z, s, yaw), '#fff');
  const block = (n, m) => { const g = new T.SphereGeometry(1, n, m), P = g.attributes.position; for (let i = 0; i < P.count; i++) P.setXYZ(i, ...[P.getX(i), P.getY(i), P.getZ(i)].map(v => Math.sign(v) * Math.abs(v) ** .55)); g.computeVertexNormals(); return g; }; // a block with well rounded corners
  const mirrors = (x, y, z, [hx, hy, hz], arm, col = BLACK) => both(s => b.geo(block(12, 8), mat4(x, y, s * z).multiply(new T.Matrix4().makeScale(hx, hy, hz)), col).geo(block(12, 6), mat4(x - hx * .72, y, s * z).multiply(new T.Matrix4().makeScale(hx * .4, hy * .78, hz * .78)), '#8fa0aa').box(x + .02, y - hy * .6, s * (z - hz * .5 - arm / 2), .05, .04, arm + hz, col));
  const lips = (R, t, col) => { for (const x of ax) both(s => { const g = new T.TorusGeometry(R, t, 4, 14, PI + .1).rotateZ(-.05), P = g.attributes.position; for (let i = 0; i < P.count; i++) P.setZ(i, P.getZ(i) + s * (hug(x + P.getX(i), Math.max(r + P.getY(i), .4)) + .004)); b.geo(g, mat4(x, r, 0), col); }); };
  more({ ...kit, b, cup, beam, mirrors, lips, out });
  const [front, back] = [0, 1].map(i => { const l = new Batch(); both(s => lamps[i](l, s, glare)); return l.build(); });
  return { len, w: w * 2, h: Math.max(...st.map(s => s[3])) + .02, g: b.build(), lamps: [front, back], doors: [door] };
};
const SMILE = [[-.3, .815], [.3, .815], [.355, .795], [.36, .765], [.31, .72], [.18, .69], [-.18, .69], [-.31, .72], [-.36, .765], [-.355, .795]], TALL = [[.43, .7], [.775, .685], [.775, .895], [.62, .89], [.5, .85], [.43, .79]], PRESSED = [[[-2.22, 1.26], [-.96, 1.26], [-.96, 1.9], [-2.22, 1.9]], [[-.75, 1.26], [.24, 1.26], [.24, 1.9], [-.75, 1.9]]].map(p => easy(p, .06)); // the grille, the lamps and the panels pressed into the sides
KIND[1] = van({ len: 5, ax: [-1.5, 1.6], r: .335, arch: '#0b0c0e', // Transit: one long wedge from bumper to roof, a small smiling oval grille between tall lamps with amber corners
  st: [[-2.47, .925, .42, 2.11, .8, .12], [-2.42, .95, .4, 2.16, .84, .14], [-1.2, .96, .38, 2.18, .85, .15], [.7, .96, .38, 2.17, .85, .15], [1.0, .96, .37, 2.08, .84, .13], [1.86, .955, .36, 1.22, .87, .08], [2.2, .94, .36, 1.045, .865, .08], [2.35, .905, .36, .965, .83, .08], [2.43, .83, .37, .9, .76, .06], [2.465, .72, .38, .85, .67, .04]],
  bumpers: [[1, 2.04, 2.5, .28, .63, .965, .3, .36, .05, '#33373c'], [1, 2.04, 2.5, .33, .39, .965, .3, .36, .05, VOID, .61], [-1, 1.96, 2.5, .36, .56, .965, .06, .08, .01, '#3a3e43']],
  patches: ({ side, end, top, rect, both, GLASS, GASKET, BLACK }) => {
    top(GLASS, [[1.05, -.7], [1.05, .7], [1.8, .8], [1.8, -.8]], 1); top(GASKET, [[1.0, -.75], [1.0, .75], [1.9, .85], [1.9, -.85]], 1); // windscreen
    end(1, '#33373c', rect(-1, 1, .2, .625), 2.02); // the grille: slats, then its oval, lower in the middle
    end(1, null, SMILE, 2.3); for (const p of PRESSED) both(s => side(s, PRESS, p));
    both(s => { const lamp = (col, P, x) => end(1, col, P.map(([z, y]) => [z * s, y]), x); lamp(null, TALL, 2.1); lamp('#d9781c', [[.79, .685], [.99, .69], [.99, .88], [.79, .895]], 2.23); lamp(GASKET, [[.415, .687], [.99, .672], [.99, .893], [.79, .91], [.61, .905], [.49, .864], [.415, .8]], 2.215); });
    both(s => { side(s, GLASS, [[1.52, 1.24], [.44, 1.24], [.44, 1.93], [.5, 1.97], [1.02, 1.97]]); side(s, GASKET, [[1.62, 1.2], [.4, 1.2], [.4, 2.0], [1.06, 2.0]]); // cab windows, door lines, side repeaters
      for (const x of [.34, 1.18]) side(s, BLACK, rect(x - .006, x + .006, .42, x < 1 ? 2.02 : 1.2)); side(s, '#d9781c', rect(1.98, 2.04, .93, .965)); });
    side(-1, BLACK, rect(-.86, -.848, .42, 2.0)); side(-1, '#55595e', rect(-2.1, -.86, 1.13, 1.155)); // the sliding door and its rail, on the pavement side
    both(s => { end(-1, GLASS, rect(s * .1, s * .68, 1.3, 1.9, .06), 2.3); end(-1, GASKET, rect(s * .07, s * .71, 1.27, 1.93, .07), 2.3); for (const [c, y0, y1] of [['#a3161a', .8, .93], ['#e4e0d8', .945, 1.02], ['#a3161a', 1.035, 1.09], ['#d9781c', 1.105, 1.22]]) end(-1, c, rect(s * .8, s * .99, y0, y1), 2.36); end(-1, GASKET, rect(s * .785, s * .99, .785, 1.235), 2.35); });
    end(-1, BLACK, rect(-.006, .006, .56, 2.08), 2.3);
  },
  lamps: [(l, s, glare) => glare(l, s, .785, .635, .078, .25, .045), (l, s) => l.box(-2.475, .81, s * .87, .03, .11, .1, '#ff2018')], door: { f: 1.18, b: .34, y0: .42, belt: 1.2, top: 2, gf: 1.1, up: false },
  more: ({ b, both, BLACK, cup, beam, mirrors, lips, out }) => { cup({ pts: SMILE, deep: .06 }); for (const [y, W] of [[.718, .5], [.744, .6], [.77, .66]]) b.box(out('end', 1, 0, y) - .03, y, 0, .012, .008, W, '#4a4f55');
    both(s => { cup({ pts: TALL.map(([z, y]) => [z * s, y]), deep: .06, wall: '#59626a', floor: '#aeb9bf' }); beam(s, .785, .635, .078, .25, .045); for (const p of PRESSED) cup({ on: 'side', d: s, pts: p, deep: .012, wall: '#fff', floor: null }); }); mirrors(1.5, 1.38, 1.1, [.05, .135, .08], .06); lips(.43, .016, '#1b1d20');
    b.box(2.51, .42, 0, .02, .11, .52, '#eceae2').box(-2.485, .66, -.36, .02, .11, .5, '#eeb81c').box(-2.485, 1.05, .1, .03, .14, .04, BLACK); both(s => { b.box(.46, 1.05, s * .962, .05, .13, .03, BLACK); }); b.box(-.76, 1.05, -.962, .05, .13, .03, BLACK); } });
const ALMOND = [[.415, .575], [.58, .558], [.7, .572], [.748, .61], [.742, .665], [.69, .71], [.6, .728], [.49, .715], [.42, .67]], SLIM = easy([[-.34, .568], [.34, .568], [.37, .61], [.33, .652], [-.33, .652], [-.37, .61]], .02), LOAD = easy([[-1.94, 1.04], [-.5, 1.04], [-.5, 1.6], [-1.94, 1.6]], .07);
KIND[VAN2] = van({ len: 4.22, ax: [-1.17, 1.32], r: .285, arch: '#4a4e53', // Combo: a small car's rounded nose with a tall box behind
  st: [[-2.08, .795, .34, 1.7, .66, .15], [-2.02, .83, .32, 1.755, .69, .17], [-1.2, .845, .3, 1.79, .705, .17], [-.42, .845, .28, 1.79, .705, .17], [-.12, .845, .28, 1.7, .675, .15], [.24, .845, .27, 1.5, .62, .1], [.98, .84, .27, 1.0, .74, .09], [1.35, .825, .27, .915, .71, .1], [1.68, .785, .27, .8, .66, .1], [1.88, .715, .28, .7, .58, .08], [2.0, .6, .3, .61, .47, .06], [2.05, .48, .32, .55, .36, .04]],
  bumpers: [[1, 1.7, 2.11, .22, .53, .825, .3, .44, .07, '#34383e'], [1, 1.7, 2.11, .265, .315, .825, .3, .44, .07, VOID, .4], [-1, 1.62, 2.11, .3, .5, .85, .12, .14, .02, '#34383e']],
  patches: ({ side, end, top, rect, both, GLASS, GASKET, BLACK }) => {
    top(GLASS, [[.29, -.53], [.29, .53], [.9, .67], [.9, -.67]], .9); top(GASKET, [[.25, -.56], [.25, .56], [.98, .71], [.98, -.71]], .9);
    both(s => { end(1, null, ALMOND.map(([z, y]) => [z * s, y]), 1.62); end(1, GASKET, easy(ALMOND, .01, .007).map(([z, y]) => [z * s, y]), 1.6); side(s, PRESS, LOAD); }); end(1, '#34383e', rect(-1, 1, .2, .525), 1.7); end(1, null, SLIM, 1.8);
    both(s => { side(s, GLASS, [[.8, 1.03], [-.22, 1.03], [-.22, 1.38], [-.14, 1.43], [.24, 1.43]]); side(s, GASKET, [[.89, 1.0], [-.255, 1.0], [-.255, 1.46], [.25, 1.46]]); // door windows, door lines, rubbing strips
      side(s, BLACK, rect(-.316, -.304, .32, 1.5)); side(s, BLACK, rect(.844, .856, .32, 1.02)); side(s, '#d9781c', rect(.9, .955, .66, .695)); });
    both(s => { end(-1, GLASS, rect(s * .07, s * .59, 1.04, 1.56, .07), 1.95); end(-1, GASKET, rect(s * .04, s * .62, 1.01, 1.59, .08), 1.95); for (const [c, y0, y1] of [['#a3161a', .64, .76], ['#e4e0d8', .772, .84], ['#d9781c', .852, .93], ['#a3161a', .942, .99]]) end(-1, c, rect(s * .64, s * .9, y0, y1), 1.93); });
    end(-1, BLACK, rect(-.006, .006, .5, 1.7), 1.95);
  },
  lamps: [(l, s, glare) => glare(l, s, .642, .555, .055, .4, .04), (l, s) => l.box(-2.085, .65, s * .71, .03, .1, .11, '#ff2018')], door: { f: .85, b: -.31, y0: .32, belt: 1, top: 1.46, gf: .5, up: false },
  more: ({ b, both, BLACK, cup, beam, mirrors, lips, out }) => { cup({ pts: SLIM, deep: .05 }); for (const y of [.585, .606, .627]) b.box(out('end', 1, 0, y) - .025, y, 0, .012, .007, .66, '#4a4f55');
    both(s => { cup({ pts: ALMOND.map(([z, y]) => [z * s, y]), deep: .055, wall: '#59626a', floor: '#aeb9bf' }); beam(s, .642, .555, .055, .4, .04); cup({ on: 'side', d: s, pts: LOAD, deep: .012, wall: '#fff', floor: null }); b.box(.26, .6, s * .845, 1.08, .055, .026, '#2a2d31').box(-.54, .6, s * .845, .4, .055, .026, '#2a2d31'); }); mirrors(.74, 1.1, .96, [.045, .07, .09], .06); lips(.375, .02, '#4a4e53');
    b.box(2.12, .33, 0, .02, .11, .5, '#eceae2').box(-2.12, .35, 0, .02, .11, .5, '#eeb81c').box(-2.09, .82, .1, .03, .05, .14, BLACK); both(s => b.box(-.16, .86, s * .848, .12, .045, .025, BLACK)); } });
for (let k = 3; k < 8; k++) OWNL[k] = KIND[k].lamps; for (const k of FAMILY) if (KIND[k].lamps) OWNL[k] = KIND[k].lamps; Object.assign(OWNL, { 1: KIND[1].lamps, [VAN2]: KIND[VAN2].lamps });
// glossy paint: a painted sky for it to reflect, strongest at glancing angles
const skyTex = canvasTex(256, 128, (g, w, h) => { const l = g.createLinearGradient(0, 0, 0, h); [[0, '#5d8fce'], [.4, '#cfe2f2'], [.49, '#ffffff'], [.5, '#5f6258'], [1, '#2a2b2c']].forEach(([a, c]) => l.addColorStop(a, c)); g.fillStyle = l; g.fillRect(0, 0, w, h); g.fillStyle = '#4b4f55'; for (let i = 0; i < 26; i++) { const t = 4 + (i * 7) % 11; g.fillRect(i * 10, h / 2 - t, 8, t); } }); skyTex.mapping = T.EquirectangularReflectionMapping;
const PLASTIC = ['#3b3f44', '#44484d', '#33373c', '#34383e', '#3a3e43', '#2a2d31', '#4a4e53', '#565a5f', '#3c4046']; // the grey bumpers, door strips and arch edges on everyday cars and vans, and the bus's skirt and its joints: anything painted exactly one of these is matt
const gloss = (o, matte) => { const m = new T.MeshPhongMaterial({ vertexColors: true, specular: 0x777777, shininess: 110, envMap: skyTex, combine: T.MixOperation, reflectivity: .6, ...o }); if (matte) m.userData.matte = true; m.onBeforeCompile = s => { // only the white parts take the paint colour; wheels, glass and plates keep their own
    if (matte) s.fragmentShader = s.fragmentShader.replace('#include <specularmap_fragment>', '#include <specularmap_fragment>\nspecularStrength *= .1 + .9 * vShine;').replace('#include <common>', '#include <common>\nvarying float vShine;'); /* tyres and bare carbon don't shine */ s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying float vPaint;').replace('#include <color_vertex>', '#include <color_vertex>\nvPaint = step(.999, min(color.r, min(color.g, color.b))); vColor.rgb = mix(color.rgb, vColor.rgb, vPaint);');
    if (matte) s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying float vShine;').replace('vColor.rgb = mix(color.rgb, vColor.rgb, vPaint);', 'vShine = vPaint; if (color.r > 1.5) { vPaint = 0.; vColor.rgb = color.rgb - 2.; } else vColor.rgb = mix(color.rgb, vColor.rgb, vPaint);'); /* bodywork polished in its own colour has 2 added to it */
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vPaint;').replace('#include <color_fragment>', 'diffuseColor.rgb = mix(vColor.rgb, diffuse * vColor.rgb, vPaint);');
    s.fragmentShader = s.fragmentShader.replace('#include <envmap_fragment>', 'specularStrength *= .12 + .88 * pow(1. - abs(dot(normalize(vViewPosition), normal)), 2.5);\n#include <envmap_fragment>'); const flat = [CLOTH, VOID, ...PLASTIC].map(h => { const c = C(h); return 'step(distance(color.rgb, vec3(' + [c.r, c.g, c.b].map(v => v.toFixed(6)) + ')), .0004)'; }).join(' + '); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying float vCloth;').replace('#include <color_vertex>', '#include <color_vertex>\nvCloth = min(1., ' + flat + ');'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vCloth;').replace('#include <specularmap_fragment>', '#include <specularmap_fragment>\nspecularStrength *= 1. - vCloth;'); }; return m; }, glossM = roll(gloss()), matteM = roll(gloss({}, true)), CARP = { reflectivity: .26, shininess: 60, specular: 0x444444 }, carM = roll(gloss(CARP)); // everyday paint: a softer shine
const paintOf = (k, o) => roll(sporty(k) ? gloss(o, isF1(k)) : !sporty(k) ? gloss({ ...CARP, ...o }) : lam(o)), SHINE = [['#b9bec4', '#f2c01a', '#c3121c', '#e9e6df'], ['#f39a12', '#5b1f86', '#b9d40f', '#17181c'], ['#c3121c', '#aab3bb', '#1b2d5c'], ['#ff6a13', '#d9dcdf', '#1a3fa0'], ['#c3121c', '#f2c01a', '#17181c'], ['#d3121b'], ['#1733a6']], shade = (k, i) => SHINE[k - 3][i % SHINE[k - 3].length];
parked.forEach((p, i) => { p.k = i % 9 || (RAMPS.show && i >= parked.length - 7) ? 0 : 1; p.b.owner = p; p.len = KIND[p.k].len; if (p.k) p.c = pick(['#f0eee8', '#f0eee8', '#27497c']); });
{ // one of each near where you start, then more dotted about, mostly in the smarter parts of town
  const swap = (p, k, i) => { const K = KIND[k], b = p.b; p.k = k; p.c = shade(k, i); p.len = K.len; b.w = K.len / 2; b.d = K.w / 2; b.y1 = K.h; }, SX = X(766), SZ = Z(427) + 8, free = parked.slice(0, RAMPS.show ? -7 : undefined).filter(p => !p.k), D = p => Math.hypot(p.x - SX, p.z - SZ);
  free.sort((a, b) => D(a) - D(b)); [6, 3, 7, 4, 5].forEach((k, i) => free[i * 2] && swap(free[i * 2], k, 0)); const rest = free.slice(14).filter(p => ['centre', 'old', 'east', 'oak'].includes(zoneAt(p.x, p.z))), n = 45;
  for (let i = 0; i < n; i++) { const p = rest[Math.floor((i + .5) * rest.length / n)]; if (p) swap(p, [3, 4, 5, 3, 6, 4, 5, 7, 3][i % 9], i); }
}
own(4713, () => { // race-day visitors, and a few fast ones outside the garages. Added last, so every other parked car keeps its number
  const stand = (x, z, ry, k, c) => OBJ('Parked car', x, z, ry, () => { const K = KIND[k], p = { m: mat4(x, 0, z, ry), c, x, z, ry, k, len: K.len }; p.b = solid(x, z, K.len, sporty(k) ? K.w : k ? 1.9 : 1.75, sporty(k) ? K.h : k ? 2.2 : 1.45, -1, ry); p.b.owner = p; parked.push(p); }, { car: true });
  BAYS.forEach((c, r) => { for (let k = 0; k < BAYN; k++) { if (R() > .4 - r * .025) continue; const p = loc(LOT.x, LOT.z, LOT.ry, (k + .5 - BAYN / 2) * 2.6, c + rr(-.15, .15)), v = R(); if (near(p[0], p[1]).some(b => pushOut(b, p[0], p[1], 1.3))) continue; const kind = v < .06 ? 3 + (R() * 3 | 0) : v < .15 ? 1 : 0; stand(p[0], p[1], LOT.ry + (R() < .5 ? PI / 2 : -PI / 2), kind, sporty(kind) ? shade(kind, k) : kind ? pick(['#f0eee8', '#27497c', '#1f5a3c']) : pick(CARC)); } });
  [3, 6, 4, 7, 5, 3].forEach((k, i) => { const p = loc(PITS.x, PITS.z, PITS.ry + PI, (i * 2 + 1 - 6.5) * 6.4 + 8, PITS.d / 2 + 2.6); stand(p[0], p[1], PITS.ry + PI / 2, k, shade(k, i)); });
  [-22, -14, 6, 14, 30].forEach((a, i) => { const p = loc(PITS.x, PITS.z, PITS.ry, a, PITS.d / 2 - 4); stand(p[0], p[1], PITS.ry + (i % 2 ? PI : 0), 1, ['#f0eee8', '#c4161f', '#1f5a3c', '#f0eee8', '#27497c'][i]); });
});
[[F1K, 4714, 1.5], [FWK, 4715, -.5]].forEach(([k, seed, bay]) => own(seed, () => { // one of each: outside their garages in the middle of the pit lane. Added after every other parked car, so they all keep their numbers
  const ry = PITS.ry + PI / 2, [x, z] = loc(PITS.x, PITS.z, PITS.ry + PI, bay * 6.4 + 8, PITS.d / 2 + 2.6), K = KIND[k]; OBJ('Formula 1 car', x, z, ry, () => { const p = { m: mat4(x, 0, z, ry), c: SHINE[k - 3][0], x, z, ry, k, len: K.len }; p.b = solid(x, z, K.len, K.w, K.h, -1, ry); p.b.owner = p; parked.push(p); }, { car: true });
}));
// ---------- which everyday car is which: every four in a row are one of each, in a shuffled order, so they are equally common in every street ----------
const mixed = n => { const l = []; while (l.length < n) { const q = [...FAMILY]; for (let i = 3; i; i--) { const j = R() * (i + 1) | 0; [q[i], q[j]] = [q[j], q[i]]; } l.push(...q); } return l; };
own(4716, () => { const l = parked.filter(p => p.k === 0), m = mixed(l.length); l.forEach((p, i) => { const K = KIND[p.k = m[i]]; p.len = K.len; p.b.w = K.len / 2; p.b.d = K.w / 2; p.b.y1 = K.h; }); });
// ---------- and the vans: one of each in every two ----------
const pairs = n => { const l = []; while (l.length < n) l.push(...(R() < .5 ? [1, VAN2] : [VAN2, 1])); return l; };
own(4718, () => { const l = parked.filter(p => p.k === 1), m = pairs(l.length); l.forEach((p, i) => { const K = KIND[p.k = m[i]]; p.len = K.len; p.b.w = K.len / 2; p.b.d = K.w / 2; p.b.y1 = K.h; }); });
// ---------- the terraces find their neighbours: each plot stretches to meet the next one along, and comes forward to the pavement as far as there's room ----------
{
  const L = terraces.map(e => e.T), mine = new Set(L.flatMap(t => [t.b, t.wb])), key = t => 'terraced-house@' + t.x.toFixed(1) + ',' + t.z.toFixed(1), grid = new Map(), cellOf = (x, z) => Math.floor(x / 16) + ',' + Math.floor(z / 16);
  for (const t of L) { const k = RV.locked?.[key(t)]; t.gone = !!k?.del; [t.px, t.pz, t.pr] = k && !k.del ? [k.t[0], k.t[2], k.t[3]] : [t.x, t.z, t.ry]; const g = cellOf(t.px, t.pz); grid.has(g) || grid.set(g, []); grid.get(g).push(t); } // where the user has moved one, that's where it stands
  for (const t of L) { t.nb = [null, null]; t.ext = [3.2, 3.2]; if (t.gone) continue; const c = Math.cos(t.pr), s = Math.sin(t.pr), fx = t.px + s * TERR.up, fz = t.pz + c * TERR.up;
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const o of grid.get(cellOf(t.px + i * 16, t.pz + j * 16)) || []) { if (o === t || o.gone) continue; const turnBy = Math.atan2(Math.sin(o.pr - t.pr), Math.cos(o.pr - t.pr)); if (Math.abs(turnBy) > .3) continue; const dx = o.px + Math.sin(o.pr) * TERR.up - fx, dz = o.pz + Math.cos(o.pr) * TERR.up - fz, a = dx * c - dz * s, b = dx * s + dz * c + (o.d - t.d) / 2, k = a > 0 ? 1 : 0; if (Math.abs(b) > 1.6 || Math.abs(a) < 4 || Math.abs(a) > 6.4 + TERR.join) continue; if (!t.nb[k] || Math.abs(a) < t.nb[k].a) t.nb[k] = { o, a: Math.abs(a), turn: Math.abs(turnBy) }; } }
  for (const t of L) for (const k of [0, 1]) { const n = t.nb[k]; if (n && n.o.nb[1 - k]?.o !== t) t.nb[k] = null; } // only where both agree
  const wet = (t, a, b) => { const p = loc(t.px, t.pz, t.pr, a, b); const v = at(p[0], p[1]), o = paveOut(p[0], p[1]); return o < .1 || v & RAIL || o > 1.5 && (v & ROAD || !(v & LAND)) || near(p[0], p[1]).some(q => !mine.has(q) && !q.owner && q.y0 < 3 && pushOut(q, p[0], p[1], .12)); };
  const other = (t, a, b) => { const p = loc(t.px, t.pz, t.pr, a, b); return near(p[0], p[1]).some(q => q !== t.b && q !== t.wb && mine.has(q) && q.y1 > 3 && pushOut(q, p[0], p[1], .8)); };
  for (const t of L) { if (t.gone) { t.F = TERR.up; continue; } const D = t.d / 2;
    for (const k of [0, 1]) { const n = t.nb[k], s = k ? 1 : -1; if (n) { t.ext[k] = n.a / 2 + Math.tan(n.turn / 2) * D; continue; } // the end of a row runs on a little if nothing's there
      t.ext[k] = 2.3; for (let e = 2.4; e <= 4.5; e += .2) { let ok = true; for (let b = -D; b <= D + TERR.up - .3 && ok; b += .5) if (wet(t, s * (e + .3), b) || wet(t, s * (e + .15), b + .25) || other(t, s * e, b)) ok = false; if (!ok) break; t.ext[k] = Math.min(e, 4.475); } }
    const clash = (l, r, F) => { for (let b = D + .3; b <= D + F - .3; b += .4) for (let i = 0; i <= 26; i++) { const a = -l + (l + r) * i / 26; if (wet(t, a, b) || other(t, a, b) && !t.nb.some(n => n)) return true; } return false; };
    let done = false; for (const F of [TERR.up, 3, 2.2, 1.4, .7]) { for (let cut = 0; cut <= 2.8 && !done; cut += .4) for (const [l, r] of [[t.ext[0] - cut, t.ext[1]], [t.ext[0], t.ext[1] - cut]]) if (l > 1.2 && r > 1.2 && l + r >= 5.2 && !clash(l, r, F)) { t.ext = [l, r]; t.F = F; done = true; break; } if (done) break; } if (!done) t.F = .4;
  }
  const first = t => { let r = t; for (let i = 0; i < 80 && r.nb[0] && r.nb[0].o.h === t.h; i++) r = r.nb[0].o; return r; }; // one brick all along a row
  terraces.forEach(e => { e.c0 = e.c; }); const byT = new Map(terraces.map(e => [e.T, e]));
  for (const e of terraces) { const t = e.T, [l, r] = t.ext, w = l + r, mid = (r - l) / 2, two = w >= 7.2 ? 2 : 1, W = TERR.w[two - 1], F = t.F, seed = e.s[1], p = loc(t.x, t.z, t.ry, mid, F), q = loc(t.x, t.z, t.ry, mid, -t.d / 2), sx = w / W, sz = F / TERR.up, b = t.b;
    e.units = two; e.w0 = W; e.floors = t.floors; e.c = byT.get(first(t)).c0; e.m = mat4(p[0], 0, p[1], t.ry, sx, 1, t.d / TERR.d); if (two === 1) e.s[1] = seed + 1000; Object.assign(t.ob.terr, { units: two, wide: w, F, ends: t.nb.map(n => !n) });
    const y = t.y; y.units = two; y.c = e.c; y.s[1] = e.s[1]; y.m = mat4(q[0], 0, q[1], t.ry, sx, 1, sz);
    unsolid(b); b.x = p[0]; b.z = p[1]; b.w = w / 2; hash(b);
    const U1 = w / two, walls = []; for (let i = 0; i < two; i++) { const x0 = mid - w / 2 + i * U1; walls.push([x0 + .2 * sx, .11, .4 * sx, .22, 1.87], [x0 + 1.35 * sx + (U1 - 1.35 * sx) / 2, .11, U1 - 1.35 * sx, .22, 1.87], [x0 + U1 - 1.12 * sx, (1.5 + TERR.up) / 2 * sz, 1.9 * sx, (TERR.up - 1.5) * sz, 2.5]); } for (let i = 0; i <= two; i++) walls.push([mid - w / 2 + i * U1, F / 2, .14, F, 1.87]);
    const was = making; making = t.wall; walls.forEach(([a, c, ww, dd, y1], i) => { const o = loc(t.x, t.z, t.ry, a, -t.d / 2 + c); if (i) solid(o[0], o[1], ww, dd, y1, -1, t.ry); else { unsolid(t.wb); Object.assign(t.wb, { x: o[0], z: o[1], w: ww / 2, d: dd / 2, y1 }); hash(t.wb); } }); making = was;
  }
  drawTerraces();
}
// ---------- cars parked along a street sit with their kerbside wheels up over the kerb. Done once every one has its final shape, so wide and narrow ones line up ----------
const KERB = { over: .4, gap: .06 }; // how far the bodywork reaches past the edge of the road; the least room left beside lamp posts, phone boxes and the like
for (const p of parked) if (p.kerb) {
  const [nx, nz] = p.kerb, b = p.b, ob = p.ob, x = p.x, z = p.z, full = .95 + KERB.over - b.d, put = o => { b.x = x + nx * o; b.z = z + nz * o; }; unsolid(b); // built .95 in from the edge
  const hits = () => { for (let u = -b.w; u <= b.w + .01; u += b.w / 8) for (const v of [-b.d, 0, b.d]) { const a = b.x + u * b.c + v * b.s, c = b.z - u * b.s + v * b.c; if (near(a, c).some(q => q !== b && pushOut(q, a, c, KERB.gap))) return true; } return false; };
  let o = full; for (put(o); o > 0 && hits(); put(o)) o = Math.max(0, o - .05);
  hash(b); p.x = b.x; p.z = b.z; p.m.setPosition(p.x, 0, p.z); p.over = o - .95 + b.d; ob.spot = [ob.x, ob.z]; ob.x = p.x; ob.z = p.z; // spot: where it was first built, which its saved edits go by
}
for (const p of parked) sit(p.m); // two wheels up, two down
{ // the map of what is where, now that everything has been placed by the old one: wherever the two networks differ, the new one counts
  const bits = N => { const c = document.createElement('canvas'); c.width = GW; c.height = GH; const g = c.getContext('2d', { willReadFrequently: true }); g.lineCap = g.lineJoin = 'round'; g.translate(-GX, -GZ); for (const e of N.edges) { g.lineWidth = (e.hw + e.sw) * 2 + 1; g.beginPath(); e.p.forEach(q => g.lineTo(q[0], q[1])); g.stroke(); } const d = new Uint32Array(g.getImageData(0, 0, GW, GH).data.buffer), o = new Uint8Array(GW * GH); for (let i = 0; i < d.length; i++) o[i] = d[i] >>> 24 > 0 ? 1 : 0; return o; }, a = bits(G0), b = bits(G);
  for (let i = 0; i < a.length; i++) { if (!a[i] && !b[i]) continue; const x = i % GW + GX + .5, z = (i / GW | 0) + GZ + .5, was = oldOut(x, z), now = roadOut(x, z); if (Math.abs(was - now) < .02) continue; if (ringNear(x, z) && !ringNear(x, z).n.junction) continue; if (now < 0) grid[i] |= DRIVE | ROAD; else { grid[i] &= ~DRIVE; if (now < 2.9) grid[i] |= ROAD; else if (paveNow(x, z) > 0) grid[i] &= ~ROAD; } }
  { const l = rails[3], x1 = X(AR.railEnd) - 6; for (let i = 0; i < grid.length; i++) if (grid[i] & RAIL) { const x = i % GW + GX, z = (i / GW | 0) + GZ; if (x < x1 && x > l[0][0] - 9 && Math.abs(z - l[0][1]) < 9) grid[i] &= ~RAIL; } while (l[1][0] < x1) l.shift(); l[0] = [x1, l[0][1]]; }
  for (const [l, w] of [[MAIN, AW], ...SLIPS.map(S => [S.q, SW2])]) for (const q of l) if (q.h < 2.7 && q.h > -.05) for (let o = -w; o <= w; o += .5) for (const u of [-1.5, -.5, .5, 1.5]) { const i = Math.floor(q.x + q.fz * o + q.fx * u - GX), j = Math.floor(q.z - q.fx * o + q.fz * u - GZ); if (i >= 0 && j >= 0 && i < GW && j < GH) grid[j * GW + i] |= BUILT; }
}

// ---------- number plate letters, our own drawings to the pre-2001 British sizes in millimetres: 79 high, 57 wide, 14 strokes, 11 between letters, 33 between groups; no font file ----------
// s: lines drawn 14 thick; f: solid shapes. Everything is trimmed to the letter's own 57 x 79 box. I and 1 are the same bar, O and 0 the same ring, as on real plates
const PLATE = (() => {
  const STEM = 'M7 0V79', RING = 'M23 7H34A16 16 0 0 1 50 23V56A16 16 0 0 1 34 72H23A16 16 0 0 1 7 56V23A16 16 0 0 1 23 7Z', BOWL = 'M7 7H33A17 17 0 0 1 33 41H7', SIX = 'M50 24V23A16 16 0 0 0 34 7H23A16 16 0 0 0 7 23V56A16 16 0 0 0 23 72H34A16 16 0 0 0 50 56V49A16 16 0 0 0 34 33H23A16 16 0 0 0 7 49';
  const G = {
    A: { f: ['M0 79L20.5 0H36.5L57 79H42L38.2 64H18.8L15 79ZM22 51H35L28.5 25Z'] }, B: { s: [STEM, 'M7 7H31.5A16 16 0 0 1 31.5 39H7', 'M31.5 39H33.5A16.5 16.5 0 0 1 33.5 72H7'] }, C: { s: ['M50 27V23A16 16 0 0 0 34 7H23A16 16 0 0 0 7 23V56A16 16 0 0 0 23 72H34A16 16 0 0 0 50 56V52'] },
    D: { s: [STEM, 'M7 7H31A19 19 0 0 1 50 26V53A19 19 0 0 1 31 72H7'] }, E: { s: [STEM, 'M7 7H57', 'M7 39H50', 'M7 72H57'] }, F: { s: [STEM, 'M7 7H57', 'M7 40H48'] }, G: { s: ['M50 26V23A16 16 0 0 0 34 7H23A16 16 0 0 0 7 23V56A16 16 0 0 0 23 72H34A16 16 0 0 0 50 56V46H30'] },
    H: { s: [STEM, 'M50 0V79', 'M7 39.5H50'] }, I: { w: 14, s: [STEM] }, J: { s: ['M50 0V56A16 16 0 0 1 34 72H23A16 16 0 0 1 7 56V50'] }, K: { s: [STEM, 'M9 48L50 -6', 'M25 32L52 86'] }, L: { s: ['M7 0V72H57'] },
    M: { s: [STEM, 'M50 0V79'], f: ['M0 0H15.5L28.5 33L41.5 0H57L34.5 57H22.5Z'] }, N: { s: [STEM, 'M50 0V79'], f: ['M0 0H15L57 79H42Z'] }, O: { s: [RING] }, P: { s: [STEM, BOWL] }, Q: { s: [RING, 'M31 50L58 83'] }, R: { s: [STEM, BOWL], f: ['M23 42H39L57 79H41Z'] },
    S: { s: ['M50 24V23A16 16 0 0 0 34 7H23A16 16 0 0 0 23 39H33.5A16.5 16.5 0 0 1 33.5 72H23A16 16 0 0 1 7 56V54'] }, T: { s: ['M0 7H57', 'M28.5 0V79'] }, U: { s: ['M7 0V56A16 16 0 0 0 23 72H34A16 16 0 0 0 50 56V0'] }, V: { f: ['M0 0H15L28.5 56L42 0H57L36 79H21Z'] },
    W: { f: ['M0 0H13.5L18.5 48L23 16H34L38.5 48L43.5 0H57L46 79H33.5L28.5 45L23.5 79H11Z'] }, X: { f: ['M0 0H16.5L57 79H40.5Z', 'M40.5 0H57L16.5 79H0Z'] }, Y: { f: ['M0 0H16L28.5 29L41 0H57L35.5 46V79H21.5V46Z'] }, Z: { f: ['M0 0H57V13L18 65H57V79H0V66L39 14H0Z'] },
    2: { s: ['M7 26V23A16 16 0 0 1 23 7H34A16 16 0 0 1 50 23C50 46 7 45 7 72H57'] }, 3: { s: ['M7 23A16 16 0 0 1 23 7H33A16 16 0 0 1 33 39H22', 'M33 39H33.5A16.5 16.5 0 0 1 33.5 72H23A16 16 0 0 1 7 56V55'] }, 4: { f: ['M30 0H46V48H57V62H46V79H32V62H0V49ZM32 20V48H15Z'] }, 5: { s: ['M53 7H12V33H32A18 19.5 0 0 1 32 72H23A16 16 0 0 1 7 56V55'] },
    6: { s: [SIX] }, 7: { f: ['M0 0H57V13L29 79H13L41 14H0Z'] }, 8: { s: ['M24 7H33A16 16 0 0 1 33 39H24A16 16 0 0 1 24 7Z', 'M23.5 39H33.5A16.5 16.5 0 0 1 33.5 72H23.5A16.5 16.5 0 0 1 23.5 39Z'] }, 9: { turn: 6 } };
  G[1] = G.I; G[0] = G.O; const wide = ch => ch === ' ' ? 22 : G[ch].w || 57, long = t => [...t].reduce((a, ch) => a + wide(ch) + 11, -11);
  const letter = (g, ch) => { const q = G[ch]; g.save(); if (q.turn !== undefined) { g.translate(57, 79); g.rotate(Math.PI); letter(g, q.turn); g.restore(); return; } g.beginPath(); g.rect(0, 0, wide(ch), 79); g.clip(); g.lineWidth = 14; g.lineJoin = 'miter'; for (const p of q.s || []) g.stroke(new Path2D(p)); for (const p of q.f || []) g.fill(new Path2D(p), 'evenodd'); g.restore(); };
  // a whole plate, 520 x 111 mm, drawn with its top left corner at 0, 0; scale the canvas first
  const draw = (g, text, back) => { g.fillStyle = back ? '#f2c51d' : '#f3f2ec'; g.beginPath(); g.roundRect(0, 0, 520, 111, 8); g.fill(); g.fillStyle = g.strokeStyle = '#121214'; g.save(); g.translate((520 - long(text)) / 2, 16); for (const ch of text) { if (ch !== ' ') letter(g, ch); g.translate(wide(ch) + 11, 0); } g.restore(); };
  return { G, letter, draw, long };
})();
// ---------- registrations: 50 of them, right for 1996 (K from August 1992, L 1993, M 1994, N 1995, P from August 1996), with real issuing office letters at the end. Number 1 is the first in the list ----------
const REGS = 'K768 HUA, K797 OEU, K573 OPO, K484 FVX, K685 CMP, L547 TOU, L745 CGS, L830 DTM, L799 UMO, L264 DMP, L159 FUR, L603 UEU, M194 BGK, M619 NGP, M367 VLB, M693 ADA, M830 CBT, M571 MOG, M703 JNW, M749 KPU, M474 TNM, M830 PUC, M60 YCR, N151 VLM, N269 WWT, N149 FLE, N53 OAE, N396 SNA, N424 TDA, N660 AOE, N78 LGT, N170 EOK, N549 WOJ, N51 PWS, N57 MXE, N688 DMH, N37 UMG, P502 OGX, P905 DGK, P117 LUG, P395 OVB, P526 XFB, P854 OAR, P346 TNK, P530 BMO, P404 TYG, P881 GDB, P864 NBM, P735 JUG, P772 CMM'.split(', '), SHARED = REGS.length;
REGS.push('M17 CHY'); // private plates come after the shared ones, and only ever go on the vehicle they belong to: this one is on the red F355 in the pits, for the best racer
const SINCE = { 0: 'M', 1: 'M', 2: 'K', 3: 'P', 4: 'P', 5: 'L', 6: 'L', 7: 'M', 10: 'K', 11: 'N', 12: 'K', 13: 'M' }; // no vehicle wears a plate from before its model was on sale; racing cars have none
const regsFor = KIND.map((_, k) => SINCE[k] ? REGS.map((t, i) => i < SHARED && t[0] >= SINCE[k] ? i + 1 : 0).filter(Boolean) : []), anyReg = (k, not, rnd = Math.random) => { const l = regsFor[k].filter(n => n !== not); return l.length ? l[rnd() * l.length | 0] : 0; };
// all the lettering in one picture, 5 across and 11 down, with the same again on two lines underneath for square plates. Only the ink: the plate's own colour comes from the model, so front and back always match
const PLATET = canvasTex(2560, 2144, (g, w, h) => { g.fillStyle = '#000'; g.fillRect(0, 0, w, h); g.fillStyle = g.strokeStyle = '#fff'; const line = (t, x, y, k) => { g.save(); g.translate(x, y); g.scale(k, k); g.translate(-PLATE.long(t) / 2, -39.5); for (const ch of t) { if (ch !== ' ') PLATE.letter(g, ch); g.translate((ch === ' ' ? 22 : PLATE.G[ch].w || 57) + 11, 0); } g.restore(); };
  REGS.forEach((t, i) => { line(t, (i % 5 + .5) * 512, ((i / 5 | 0) + .5) * 112, 512 / 520); const [a, b] = t.split(' '), x = (i % 10 + .5) * 256, y = 1232 + (i / 10 | 0) * 152; line(a, x, y + 41, .74); line(b, x, y + 111, .74); }); });
PLATET.colorSpace = T.NoColorSpace;
KIND.forEach(({ g }, k) => { // mark the faces that show a plate: across, up, and 1 for one line or 2 for two
  if (!SINCE[k]) return; const P = g.attributes.position.array, N = g.attributes.normal.array, K = g.attributes.color.array, n = P.length / 3, pl = new Float32Array(n * 3); g.userData.plates = [];
  for (const [d, col] of [[1, '#eceae2'], [-1, '#eeb81c']]) { const c = C(col).clone(), l = []; for (let i = 0; i < n; i++) if (N[i * 3] * d > .99 && Math.abs(K[i * 3] - c.r) + Math.abs(K[i * 3 + 1] - c.g) + Math.abs(K[i * 3 + 2] - c.b) < 1e-4) l.push(i); if (!l.length) continue; const lim = o => [Math.min(...l.map(i => P[i * 3 + o])), Math.max(...l.map(i => P[i * 3 + o]))], [y0, y1] = lim(1), [z0, z1] = lim(2), two = (z1 - z0) / (y1 - y0) < 3; g.userData.plates.push([d, l.length, +(z1 - z0).toFixed(3), +(y1 - y0).toFixed(3)]);
    for (const i of l) { const z = (P[i * 3 + 2] - z0) / (z1 - z0); pl[i * 3] = d > 0 ? 1 - z : z; pl[i * 3 + 1] = (P[i * 3 + 1] - y0) / (y1 - y0); pl[i * 3 + 2] = two ? 2 : 1; } }
  g.setAttribute('pl', new T.BufferAttribute(pl, 3));
});
own(4790, () => { const at = REGS.map(() => []); for (const p of parked) { let n = 0, far = -1; const l = [...regsFor[p.k]]; while (l.length && far < 130) { const m = l.splice(R() * l.length | 0, 1)[0], d = at[m - 1].reduce((a, q) => Math.min(a, Math.hypot(q.x - p.x, q.z - p.z)), 999); if (d > far) { far = d; n = m; } } p.pn = n; p.s = [n, 0, 0]; if (n) at[n - 1].push(p); } }); // parked cars: any plate at random with no double within 130 m, or failing that the one whose double is furthest off
{ const p = parked.find(p => p.k === 7 && Math.hypot(p.x - PITS.x, p.z - PITS.z) < 60); if (p) { p.pn = REGS.indexOf('M17 CHY') + 1; p.s = [p.pn, 0, 0]; } else console.warn('no F355 in the pits for M17 CHY'); }
KIND.forEach((K, k) => k !== 2 && chunk(K.g, isF1(k) ? matteM : sporty(k) ? glossM : !sporty(k) ? carM : roll(lam()), parked.filter(p => p.k === k), { far: 380, attr: true }));
const cars = [], nodeOf = (e, d) => d ? e.a : e.b, armIn = (e, d) => nodeOf(e, d).arms.find(a => a.e === e && a.dir === 1 - d);
const lineAt = (e, d) => e.len - e.trim[1 - d] - (e.hold ? e.hold[1 - d] : 0); // where a car waits at the end of a street
for (const e of G.edges) e.hold = [0, 0];
for (let pass = 0; pass < 2; pass++) for (const n of G.nodes) { if (n.ring) continue; // set the line back wherever turning traffic needs the room
  const sweeps = []; for (const a of n.ways) for (const b of n.ways) { if (a === b) continue; const d = 1 - a.dir, p = G.lane(a.e, d, lineAt(a.e, d) - 2, a.e.off), q = G.lane(b.e, b.dir, b.e.trim[b.dir] + 2, b.e.off), D = Math.hypot(q[0] - p[0], q[1] - p[1]), k = Math.max(2.5, D * .4); for (let i = 0; i <= 12; i++) { const u = i / 12, w = 1 - u, f = j => w * w * w * p[j] + 3 * w * w * u * (p[j] + p[j + 2] * k) + 3 * w * u * u * (q[j] - q[j + 2] * k) + u * u * u * q[j]; sweeps.push([a, f(0), f(1)]); } }
  for (const a of n.ways) { const e = a.e, d = 1 - a.dir, most = Math.min(16, e.len * .3); for (; e.hold[a.dir] < most; e.hold[a.dir] += 1) { const q = G.lane(e, d, lineAt(e, d) - 2.4, e.off), b = { x: q[0], z: q[1], w: 2.4, d: .95, c: q[2], s: -q[3] }; if (!sweeps.some(s => s[0] !== a && pushOut(b, s[1], s[2], 1.15))) break; } }
}
const CALM = { o: 0, want: 0, m: 0, gx: undefined, pass: null, held: null, heldT: 0, blockT: 0, waitT: 0, back: 0, slow: false, noWay: false };
const choose = c => { if (!nodeOf(c.e, c.d).ways.length) { c.nx = null; c.bend = 0; return; } const n = nodeOf(c.e, c.d), f = G.lane(c.e, c.d, c.e.len, 0); let o = n.ways.filter(a => a.e !== c.e || a.dir !== 1 - c.d); if (!o.length) o = n.ways; const w = o.map(a => { const q = G.lane(a.e, a.dir, Math.min(6, a.e.len / 2), 0); return (1.2 + f[2] * q[2] + f[3] * q[3]) * (c.k === 2 ? [0, 9, 1.5, .02] : [0, 2.4, 1.5, .8])[a.e.c] * (a.e['shut' + a.dir] && a.e['shut' + a.dir] > T0 ? .02 : 1); }); let r = Math.random() * w.reduce((a, b) => a + b, 0), i = 0; while (i < o.length - 1 && (r -= w[i]) > 0) i++; c.nx = o[i]; const q = G.lane(c.nx.e, c.nx.dir, Math.min(6, c.nx.e.len / 2), 0), dot = f[2] * q[2] + f[3] * q[3]; c.bend = dot > .86 ? 0 : f[2] * q[3] - f[3] * q[2] > 0 ? 2 : 1; }; // 0 straight on, 1 left, 2 right
const drop = (c, lo) => { for (let k = 0; k < 40; k++) { const e = streets[Math.random() * streets.length | 0], m = e.p[e.p.length >> 1], r = farOff(m[0], m[1]); if (r > 360 || r < lo || (c.k === 2 && e.c !== 1) || Math.random() > [0, 1, .7, .4][e.c]) continue; const d = Math.random() * 2 | 0, a = e.trim[d] + c.len / 2, b = lineAt(e, d) - c.len / 2; if (b - a < 2) continue; const s = lerp(a, b, Math.random()); if (cars.some(o => o !== c && o.e === e && o.d === d && Math.abs(o.s - s) < (o.len + c.len) / 2 + 3)) continue; Object.assign(c, { e, d, s, v: 4, turn: null, idle: 0, ...CALM }); choose(c); return true; } return false; };
// ---------- traffic on the A road ----------
const AROAD = { cars: 30, gap: 1.15, near: 2.5, pull: 2, ease: 3, hard: 9, pass: 2.2, back: 5 }; // how many of its own; seconds and metres left to whoever is in front; how briskly they pull away, brake gently and brake hard (metres a second, each second); how much slower someone has to be before they overtake; seconds before they think again
const carsAt = y => cars.filter(c => Math.abs((c.y || 0) - (y || 0)) < 2.4), alongMain = (e, ms) => clamp((ms - e.m0) / (e.m1 - e.m0), 0, 1) * e.len, mainOf = c => c.e.m0 + (c.e.m1 - c.e.m0) * c.s / c.e.len, laneBy = (side, lane, ms) => airEdges.find(e => e.main === side && e.lane === lane && (ms - e.m0) * (ms - e.m1) <= 0);
let airClose = { t: -9, on: true, s: 0 }; const airNear = () => { const now = performance.now() / 1000; if (now - airClose.t < .5) return airClose.on; let b = 1e9, s = 0; for (let i = 0; i < MAIN.length; i += 6) { const d = farOff(MAIN[i].x, MAIN[i].z); if (d < b) { b = d; s = MAIN[i].s; } } airClose = { t: now, on: b < 400, s }; return airClose.on; };
const dropA = (c, lo) => { if (!airNear()) return false; for (let k = 0; k < 24; k++) { const ms = airClose.s + (Math.random() * 2 - 1) * 520; if (ms < 30 || ms > MAIN.at(-1).s - 30) continue; const side = Math.random() < .5 ? 1 : -1, lane = Math.random() < .42 ? 0 : 1, p = mainOff(ms, side * LANE[lane]), r = farOff(p[0], p[1]); if (r < lo || r > 410) continue; const e = laneBy(side, lane, ms), s = alongMain(e, ms); if (cars.some(o => o !== c && o.e === e && Math.abs(o.s - s) < 30)) continue; Object.assign(c, { e, d: 0, s, v: e.top * .85, turn: null, idle: 0, ...CALM }); { const q = G.lane(e, 0, s, 0); c.x = q[0]; c.z = q[1]; c.ry = ryOf(q[2], q[3]); airSet(c); } choose(c); return true; } return false; };
const airSet = c => { const a = c.e.one && (airAt(c.x, c.z, .6, c.e.slip || null) || airAt(c.x, c.z, 0, c.y || 0)); if (!a) { c.y = c.tilt = 0; return; } c.y = a.h; c.tilt = a.q.up * (a.q.fx * Math.cos(c.ry) - a.q.fz * Math.sin(c.ry)); }; // height and slope of the road under it
const squeeze = c => { // no luck at random: take the nearest free stretch of street
  let best = null, far = 1e9; for (const e of streets) { if (c.k === 2 && e.c !== 1) continue; for (const d of [0, 1]) for (let s = e.trim[d] + c.len / 2; s <= lineAt(e, d) - c.len / 2; s += 4) { if (cars.some(o => o !== c && o.e === e && o.d === d && Math.abs(o.s - s) < (o.len + c.len) / 2 + 3)) continue; const q = G.lane(e, d, s, 0), r = farOff(q[0], q[1]); if (r < far) { far = r; best = { e, d, s }; } } }
  Object.assign(c, best, { v: 4, turn: null, idle: 0, ...CALM }); choose(c);
};
for (let i = 0; i < 96; i++) { const k = i < 7 ? 2 : i < 18 ? 1 : i % 7 === 4 ? [3, 4, 5, 6, 3, 7, 4, 5, 6, 7, 3, 4][(i - 18) / 7 | 0] : 0, c = { k, len: KIND[k].len, max: rr(.85, 1.1), col: sporty(k) ? shade(k, i) : k === 2 ? '#ffffff' : k ? pick(['#f0eee8', '#f0eee8', '#8f1f28', '#27497c']) : pick(CARC), x: 0, z: 0, ry: 0 }; let ok = false; for (let t = 0; t < 6 && !ok; t++) ok = drop(c, 0); if (!ok) squeeze(c); { c.i = cars.filter(o => o.k === k).length; cars.push(c); } }
own(4717, () => { const l = cars.filter(c => c.k === 0), m = mixed(l.length), n = {}; l.forEach((c, i) => { c.k = m[i]; c.len = KIND[c.k].len; }); for (const c of cars) { n[c.k] ??= 0; c.i = n[c.k]++; } });
own(4719, () => { const l = cars.filter(c => c.k === 1), m = pairs(l.length), n = {}; l.forEach((c, i) => { c.k = m[i]; c.len = KIND[c.k].len; }); for (const c of cars) { n[c.k] ??= 0; c.i = n[c.k]++; } });
own(4791, () => { for (const c of cars) c.pn = anyReg(c.k, 0, R); });
own(9641, () => { for (let i = 0; i < AROAD.cars; i++) { const k = i % 11 === 6 ? 3 + (i / 11 | 0) : i % 4 === 1 ? pick([1, VAN2]) : pick(FAMILY), c = { k, len: KIND[k].len, max: rr(.88, 1.12), col: sporty(k) ? shade(k, i) : k === 1 || k === VAN2 ? pick(['#f0eee8', '#f0eee8', '#8f1f28', '#27497c']) : pick(CARC), x: 0, z: 0, ry: 0, a: true }; if (!dropA(c, 0)) { const e = airEdges.find(e => e.main && !e.lane), s = 60 + i * 34; Object.assign(c, { e, d: 0, s, v: 0, turn: null, idle: 0, ...CALM }); choose(c); } c.i = cars.filter(o => o.k === k).length; cars.push(c); c.pn = anyReg(k, 0, R); } });
const plateOn = (V, n) => { V.pn = n; V.body.material.userData.plate.value = n; return V; }, plateOf = id => { const m = /~(\d+)$/.exec(id); return m ? +m[1] : id[0] === 'k' ? parked[parseInt(id.slice(1))]?.pn || 0 : 0; }; // a vehicle's own number, or read back from the name it goes by between players
const carI = KIND.map((K, k) => { const o = inst(K.g, isF1(k) ? matteM : sporty(k) ? glossM : !sporty(k) ? carM : roll(lam()), cars.filter(c => c.k === k).map(c => ({ m: new T.Matrix4(), c: c.col }))); o.frustumCulled = false; return o; });
const clM = new T.MeshBasicMaterial({ vertexColors: true }), carL = inst((() => { const b = new Batch(); for (const z of [-.6, .6]) b.box(.02, .58, z, .06, .16, .32, '#fff'); return b.build(); })(), clM, cars.map(() => ({ m: new T.Matrix4() })), false, false), carT = inst((() => { const b = new Batch(); for (const z of [-.62, .62]) b.box(-.02, .7, z, .06, .18, .3, '#ff2018'); return b.build(); })(), clM, cars.map(() => ({ m: new T.Matrix4() })), false, false); carL.frustumCulled = carT.frustumCulled = false; const ownL = Object.fromEntries(Object.entries(OWNL).map(([k, l]) => [k, l.map(g => { const o = inst(g, clM, cars.filter(c => c.k === +k).map(() => ({ m: new T.Matrix4() })), false, false); o.frustumCulled = false; return o; })]));
const beamM = addM({ color: 0xfff0c8 }), beam = inst(new T.PlaneGeometry(11, 5).rotateX(-PI / 2).translate(5, .07, 0), beamM, cars.map(() => ({ m: new T.Matrix4() })), false, false); beam.frustumCulled = false;
const agree = (c, o) => !o.turn || o.turn.from === c.e || (c.bend < 2 && o.turn.bend < 2 && o.turn.face[0] * Math.cos(c.ry) - o.turn.face[1] * Math.sin(c.ry) < -.8); // may these two use a junction together?
// ---------- how drivers deal with things in the way ----------
const blocks = [], unseen = (x, z) => { for (const m of mates) if (Math.hypot(m.x - x, m.z - z) < 60) return false; const p = cam.position, dx = x - p.x, dz = z - p.z, d = Math.hypot(dx, dz), e = cam.matrixWorld.elements; if (d > 230 || (d > 25 && -(dx * e[8] + dz * e[10]) < -.15 * d)) return true; if (d < 35) return false; for (let k = 3; k < d - 4; k += 3) { const a = p.x + dx * k / d, b = p.z + dz * k / d, y = lerp(p.y, 1.5, k / d); if (near(a, b).some(q => q.w > 2 && q.d > 2 && q.y0 < 1 && q.y1 > y && pushOut(q, a, b, .05))) return true; } return false; }; // out of shot, or hidden behind a building
const findBlocks = () => { // everything standing in a road that isn't part of the traffic
  blocks.length = 0; const put = (b, more) => blocks.push(Object.assign(b, more));
  for (const V of [...left, ...loose, ...drv()]) { if (V.y > 1.5 && !airAt(V.x, V.z) || V.y < -.5 || Math.hypot(V.v.x, V.v.z) > 2.5) continue; const b = boxOf(V); b.y = V.y; if (V.U.y < .8) b.d = Math.max(b.d, SPEC[V.k].h * .6); put(b); }
  for (const b of ed.inRoad) put({ x: b.x, z: b.z, w: b.w, d: b.d, c: b.c, s: b.s });
  for (const f of flying) if (f.tall && f.rest) { const x = -f.axis.z, z = f.axis.x; put({ x: f.o.position.x + x * 2.8, z: f.o.position.z + z * 2.8, w: 2.8, d: .25, c: x, s: -z }); }
  for (const o of feet()) if (!o.fly && (o.y < 1.5 ? at(o.x, o.z) & DRIVE || airAt(o.x, o.z) : airAt(o.x, o.z))) put({ y: o.y, x: o.x, z: o.z, w: .48, d: .48, c: 1, s: 0 }, { person: true });
};
const bez = (p, q, k, u) => { const w = 1 - u, f = i => { const a = p[i], b = a + p[i + 2] * k, e = q[i], d = e - q[i + 2] * k; return [w * w * w * a + 3 * w * w * u * b + 3 * w * u * u * d + u * u * u * e, w * w * (b - a) + 2 * w * u * (d - b) + u * u * (e - d)]; }, [x, dx] = f(0), [z, dz] = f(1), L = Math.hypot(dx, dz) || 1; return [x, z, dx / L, dz / L]; };
// ---------- smooth driving: traffic follows curves instead of the road's short straight pieces, and only ever turns by rolling along with its wheels steered ----------
const GLIDE = { ease: 9, bend: .36, slant: .85, side: 3.5, tight: 1.2, wheel: .15, most: .45, corner: 3.4, brake: 4.5, back: 1.9, backUp: 2.2, stop: 18, mouth: 6.5 };
// ease: metres either way a bend is spread over; bend: tightest curve when moving over (1 / radius); slant: steepest angle across the lane; side: sideways grip when moving over at speed; tight: the curve when there is no room to back up
// wheel: seconds to turn the steering; most: tightest curve of all; corner: sideways grip they slow down for on bends; brake: gentle braking; back, backUp: reversing speed and how quickly it builds; stop: braking for something right in front; mouth: how fast they come up to a junction without lights
const LANES = new Map(), wrapA = a => Math.atan2(Math.sin(a), Math.cos(a));
const laneOf = e => { // the middle of the road, evened out, a point about every metre: place, direction, how sharply it bends
  let l = LANES.get(e); if (l) return l; const n = Math.max(4, Math.ceil(e.len)), h = e.len / n, P = []; l = { n, h, x: [], z: [], u: [], w: [], k: [] };
  for (let i = 0; i <= n; i++) { const s = i * h, r = Math.min(GLIDE.ease, s, e.len - s); let x = 0, z = 0, t = 0; for (let j = -8; j <= 8; j++) { const g = 1 + Math.cos(PI * j / 9), q = G.at(e, s + r * j / 8); x += q[0] * g; z += q[1] * g; t += g; } l.x.push(x / t); l.z.push(z / t); }
  for (let i = 0; i <= n; i++) { const a = Math.max(0, i - 1), b = Math.min(n, i + 1), dx = l.x[b] - l.x[a], dz = l.z[b] - l.z[a], L = Math.hypot(dx, dz) || 1; l.u.push(dx / L); l.w.push(dz / L); }
  for (let i = 0; i <= n; i++) { const a = Math.max(0, i - 2), b = Math.min(n, i + 2); l.k.push(Math.abs(wrapA(Math.atan2(l.w[b], l.u[b]) - Math.atan2(l.w[a], l.u[a]))) / ((b - a) * h)); }
  LANES.set(e, l); return l;
};
const laneAt = (e, d, s, off) => { // the same answer as G.lane, but on the evened-out line
  const l = laneOf(e), f = clamp((d ? e.len - s : s) / l.h, 0, l.n), i = Math.min(l.n - 1, f | 0), t = f - i, u = lerp(l.u[i], l.u[i + 1], t), w = lerp(l.w[i], l.w[i + 1], t), L = (Math.hypot(u, w) || 1) * (d ? -1 : 1), fx = u / L, fz = w / L;
  return [lerp(l.x[i], l.x[i + 1], t) + fz * off, lerp(l.z[i], l.z[i + 1], t) - fx * off, fx, fz];
};
const bendSpeed = c => { if (c.turn) return c.turn.fast; const l = laneOf(c.e); let k = 0; for (const a of [0, .5, 1, 1.5]) { const s = c.s + a * Math.max(3, c.v), i = Math.round(clamp((c.d ? c.e.len - s : s) / l.h, 0, l.n)); k = Math.max(k, l.k[i]); } const left = lineAt(c.e, c.d) - c.len / 2 - c.s; let v = k > .01 ? Math.max(4, Math.sqrt(GLIDE.corner / k)) : 99; if (left < 26 && c.nx && !c.bend) { if (c.fastFor !== c.nx || c.fastOn !== c.e) { const { p, q, k } = turnPlan(c, c.nx); c.fastFor = c.nx; c.fastOn = c.e; c.fast = nodeOf(c.e, c.d).ring ? nodeOf(c.e, c.d).ring.F.fast : arcOf(p, q, k).fast; } v = Math.min(v, Math.sqrt(c.fast ** 2 + 7 * Math.max(0, left))); if (!nodeOf(c.e, c.d).signal && nodeOf(c.e, c.d).arms.length > 2) v = Math.min(v, Math.sqrt(GLIDE.mouth ** 2 + 7 * Math.max(0, left))); } return v; }; // steady up to a junction without lights, as somebody may be coming
const arcOf = (p, q, k) => { const T = [0]; let was = p, m = 0; for (let i = 1; i <= 32; i++) { const t = bez(p, q, k, i / 32); T.push(T[i - 1] + Math.hypot(t[0] - was[0], t[1] - was[1])); m = Math.max(m, Math.abs(wrapA(Math.atan2(t[3], t[2]) - Math.atan2(was[3], was[2]))) / Math.max(.05, T[i] - T[i - 1])); was = t; } return { p, q, k, T, L: T[32], fast: Math.max(4, Math.sqrt(GLIDE.corner * 1.6 / Math.max(.004, m))) }; }; // a turn, and how far along it each part is, so nobody speeds up half way round
const arcAt = (t, s) => { if (t.P) return ringAt(t, s); if (s <= 0) return bez(t.p, t.q, t.k, 0); let i = 1; while (i < 32 && t.T[i] < s) i++; return bez(t.p, t.q, t.k, Math.min(1, (i - 1 + (s - t.T[i - 1]) / (t.T[i] - t.T[i - 1] || 1)) / 32)); };
const shiftLen = c => { // road needed to move over to where it wants to be, from the way it already points
  const D = (c.want || 0) - (c.o || 0), g = Math.sign(D), m = Math.max(0, (c.m || 0) * g), K = GLIDE.bend, M = GLIDE.slant, a = Math.abs(D) + m * m / (2 * K); return (a < M * M / K ? 2 * Math.sqrt(a / K) : a / M + M / K) - m / K;
};
const slide = (c, ds) => { // moving across the lane: c.o is how far over, c.m the slant (it can only change by rolling)
  const tight = T0 < (c.noBack || 0), off = (c.want || 0) - (c.o || 0), g = Math.sign(off), there = Math.abs(off) < .03, a = there ? 0 : Math.abs(off) + .1, /* steer for a touch beyond, so the last bit isn't slow */ v = Math.max(.1, Math.abs(c.v)), K = tight ? GLIDE.tight : Math.min(GLIDE.bend, GLIDE.side / (v * v)), M = tight ? 1.3 : Math.min(GLIDE.slant, 2.2 / v), m = c.m || 0;
  const to = ds < 0 ? (a > .3 ? g * Math.max(m * g, 0) : 0) : g * Math.min(M, .85 * Math.sqrt(2 * K * a), a / (tight ? 1 : Math.max(1.2, .4 * v))), step = K * Math.abs(ds) * (Math.abs(to) < Math.abs(m) ? 1.6 : 1); // backing up, it goes straight back the way it points
  c.m = m + clamp(to - m, -step, step); c.o = (c.o || 0) + c.m * ds; if (there) { const w = (c.want || 0) - c.o, k = .03 * Math.abs(ds); c.o += clamp(w, -k, k); if (Math.abs(w) < .002 && Math.abs(c.m) < .004) { c.o = c.want || 0; c.m = 0; } }
};
const pointTo = (c, to, dt) => { // swing the bodywork round to face along its path, no faster than its wheels could
  const ds = c.v * dt, fresh = c.gx === undefined || Math.hypot(c.x - c.gx, c.z - c.gz) > 3; c.gx = c.x; c.gz = c.z; if (fresh) { c.ry = c.to = to; c.steer = 0; return; }
  if (Math.abs(ds) < 1e-5) return; const most = T0 < (c.noBack || 0) ? GLIDE.tight : GLIDE.most, ahead = clamp(wrapA(to - c.to) / ds, -most, most), b = 1.2 + .25 * Math.abs(c.v); c.to = to;
  c.steer = lerp(c.steer || 0, clamp(ahead + wrapA(to - c.ry) / b * Math.sign(ds), -most, most), 1 - Math.exp(-dt / GLIDE.wheel)); c.ry = wrapA(c.ry + c.steer * ds);
};
const RINGC = { need: 1.3, past: 1 }; // the seconds kept clear in front of and behind whoever is coming from the right
const ringPath = (k, A, B, p, q, off, offB, big) => { // from the line, round clockwise, and out: points every 40 cm
  const f = k.F.turn, leg = (o, v) => { const cx = Math.sqrt((k.F.r + f) ** 2 - (v + f) ** 2), top = Math.asin(cx / (k.F.r + f)), w = Math.atan2(v + f, cx); return { w, at: s => Array.from({ length: 13 }, (_, i) => { const t = top * i / 12; return ringPt(k, o, cx - f * Math.sin(t), s * (v + f - f * Math.cos(t))); }) }; }, a = leg(A, off), b = leg(B, offB), a0 = A.a + a.w; let span = round2(B.a - b.w - a0); let inA = a.at(1), outB = b.at(-1).reverse(); if (span > 5.8) { // the next way out is so close that the two bends overlap: meet half way, never back up round the ring
    const mid = a0 - (TAU - span) / 2, by = c => { const d = Math.atan2(c[1] - k.z, c[0] - k.x) - mid; return Math.atan2(Math.sin(d), Math.cos(d)); }; span = 0; inA = inA.filter(c => by(c) < 0); outB = outB.filter(c => by(c) > 0); }
  const raw = [[p[0], p[1]], ...inA], n = Math.ceil(span * 12); for (let i = 1; i < n; i++) { const t = a0 + span * i / n; raw.push([k.x + Math.cos(t) * k.F.r, k.z + Math.sin(t) * k.F.r]); } raw.push(...outB, [q[0], q[1]]);
  const S = [0]; for (let i = 1; i < raw.length; i++) S.push(S[i - 1] + Math.hypot(raw[i][0] - raw[i - 1][0], raw[i][1] - raw[i - 1][1])); const L = S[S.length - 1], m = Math.ceil(L / .4), h = L / m, P = []; let j = 1; for (let i = 0; i <= m; i++) { while (j < S.length - 1 && S[j] < i * h) j++; const t = clamp((i * h - S[j - 1]) / (S[j] - S[j - 1] || 1), 0, 1); P.push([lerp(raw[j - 1][0], raw[j][0], t), lerp(raw[j - 1][1], raw[j][1], t)]); }
  P.forEach((c, i) => { const a = i < 3 ? p : P[i - 3], b = i > m - 3 ? q : P[i + 3]; if (i < 3) { c.push(p[2], p[3]); return; } if (i > m - 3) { c.push(q[2], q[3]); return; } const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; c.push((b[0] - a[0]) / l, (b[1] - a[1]) / l); }); return { P, h, L, fast: big ? 5.5 : Math.sqrt(GLIDE.corner * 1.6 * f), ring: k };
};
const ringAt = (t, s) => { const f = clamp(s / t.h, 0, t.P.length - 1), i = Math.min(t.P.length - 2, f | 0), u = f - i, a = t.P[i], b = t.P[i + 1], x = lerp(a[2], b[2], u), z = lerp(a[3], b[3], u), l = Math.hypot(x, z) || 1; return [lerp(a[0], b[0], u), lerp(a[1], b[1], u), x / l, z / l]; };
const ringWay = (c, N, s) => { const n = nodeOf(c.e, c.d), p = laneAt(c.e, c.d, s ?? lineAt(c.e, c.d) - c.len / 2, c.e.off), q = laneAt(N.e, N.dir, N.e.trim[N.dir] + c.len / 2, N.e.off); return ringPath(n.ring, armIn(c.e, c.d).ring, N.ring, p, q, c.e.off, N.e.off, c.k === 2); };
const ringFull = (c, N, lanes) => { // room on the way out, for this one and for everyone already going there? Nobody goes on just to sit there
  let room = 99, want = c.len + 2; const at0 = N.e.trim[N.dir]; for (const o of lanes[N.e.id * 2 + N.dir] || []) if (o !== c) { if (o.turn) { if (o.turn.ring) want += o.len + 2; } else if (o.v < 2.5) room = Math.min(room, o.s - o.len / 2 - at0); } return room < want;
};
const ringClear = (c, n, on, left) => { // give way to the right
  const k = n.ring, A = armIn(c.e, c.d).ring, h = c.e.off + k.F.turn, me0 = A.a + Math.asin(h / (k.F.r + k.F.turn)), t = (left + k.F.lead) / Math.max(c.v, 3), clash = (d, v, half) => (d + half + 1) / v > t - RINGC.past && (d - half) / v < t + RINGC.need;
  if (k.mini) { const B = k.bus; if (B && B.c !== c && B.at > performance.now() - 250 && B.c.idle > 4 && !B.c.turn) return false; if (on?.some(o => o !== c && o.turn?.ring && (o.k === 2 || c.k === 2))) { if (c.k === 2 && (!B || B.c === c || B.at < performance.now() - 250 || B.c.turn)) k.bus = { c, at: performance.now() }; return false; } } // a bus needs a mini one to itself, and is let go once it has waited a bit
  for (const o of on || []) { if (o === c || !o.turn?.ring) continue; const a = Math.atan2(o.z - k.z, o.x - k.x), out = round2(o.to2 - a), mine = round2(A.a - a); if (out < mine + .02 || o.turn.L - (s1t(o) - o.s) < 1 && mine < .3) continue; if (clash(round2(me0 - a) * k.F.r, Math.max(o.v, 3.5), o.len / 2)) return false; }
  for (const V of [...drv(), ...loose]) { const dx = V.x - k.x, dz = V.z - k.z, r = Math.hypot(dx, dz), a = Math.atan2(dz, dx), v = (V.v.z * dx - V.v.x * dz) / (r || 1); if (V.y > 2.5 || r > k.R + 1 || r < k.r - 2 || v < 1 || round2(A.a - a) > 4.6) continue; if (clash(round2(me0 - a) * k.F.r, Math.max(v, 3), V.len / 2)) return false; } // you, too
  return true;
};
const ringTail = (c, on) => { let g = 99; for (const o of on || []) if (o !== c && o.turn?.ring && o.turn.from === c.e) { const u = o.turn.L - (s1t(o) - o.s); if (u < 16) g = Math.min(g, u + lineAt(c.e, c.d) - o.len / 2 - c.s - (o.len + c.len) / 2 - 1.5); } return g; }; // whoever has just pulled out in front
const walkRing = (p, n, a, b) => { // people go round the outside
  const k = n.ring, w = Math.atan2(wOff(a.e), k.F.walk), s = p.side ? 1 : -1, r = k.R + k.F.round, a0 = a.ring.a + s * w, a1 = b.ring.a - s * w, span = round2((a1 - a0) * s); p.arc = { k, r, a0, span: span * s, s: 0, L: Math.max(.5, span * r), to: { e: b.e, d: b.dir, side: p.side, lat: s, s: k.F.walk }, from: { e: a.e, d: a.dir, side: 1 - p.side, lat: -s, s: k.F.walk } };
};
const arcPed = p => { const c = p.arc, a = c.a0 + c.span * clamp(c.s / c.L, 0, 1), r = c.r + p.off * .4; return [c.k.x + Math.cos(a) * r, c.k.z + Math.sin(a) * r]; };
const arcBack = p => { const c = p.arc; p.arc = { ...c, a0: c.a0 + c.span, span: -c.span, s: c.L - c.s, to: c.from, from: c.to }; };
const pathAt = (c, s) => { if (c.turn) { const u = c.turn.L - (s1t(c) - s); if (u < c.turn.L) return arcAt(c.turn, u); } return laneAt(c.e, c.d, s, c.e.off); };
const halfW = c => SPEC[c.k].w / 2 + .2, struts = (x, z, r) => near(x, z).some(b => b.y1 > .45 && b.y0 < 1.3 && pushOut(b, x, z, r));
const hits = (c, nb, u, o) => { // would the car touch anything u metres on, if it kept o metres to the right of its lane?
  const q = pathAt(c, c.s + u), x = q[0] - q[3] * o, z = q[1] + q[2] * o, h = halfW(c); for (const b of nb) if ((b !== c.touch || Math.abs(u) > c.len / 2 + .2) && pushOut(b, x, z, h)) return true;
  if (!o) return false; const turning = c.turn && c.s + u < s1t(c); if (turning ? !(at(x, z) & DRIVE) : Math.abs(c.e.off - o) > c.e.hw - h + .3) return true; return struts(x, z, h - .05);
};
const clearRun = (c, nb, a, b, o) => { for (let u = a; u <= b; u += 1.2) if (hits(c, nb, u, o)) return false; return !hits(c, nb, b, o); };
const turnPlan = (c, N) => { const p = laneAt(c.e, c.d, lineAt(c.e, c.d) - c.len / 2, c.e.off), q = laneAt(N.e, N.dir, N.e.trim[N.dir] + c.len / 2, N.e.off), D = Math.hypot(q[0] - p[0], q[1] - p[1]); return { p, q, k: Math.max(2.5, D * .4) }; };
const turnClear = (c, nb, N) => { if (nodeOf(c.e, c.d).ring) { const w = ringWay(c, N), h = halfW(c); for (let s = 0; s <= w.L; s += 1.2) { const t = ringAt(w, s); for (const b of nb) if (pushOut(b, t[0], t[1], h)) return false; } return true; } const { p, q, k } = turnPlan(c, N), h = halfW(c); for (let i = 0; i <= 10; i++) { const t = bez(p, q, k, i / 10); for (const b of nb) if (pushOut(b, t[0], t[1], h)) return false; } return true; };
const bendOf = (c, N) => { const f = G.lane(c.e, c.d, c.e.len, 0), q = G.lane(N.e, N.dir, Math.min(6, N.e.len / 2), 0), dot = f[2] * q[2] + f[3] * q[3]; return dot > .86 ? 0 : f[2] * q[3] - f[3] * q[2] > 0 ? 2 : 1; };
const turnBack = (c, nb, other) => { // swing round into the opposite lane and go back the way it came
  if (c.e.one) return false;
  const e = c.e, h = halfW(c) - .1, p = [c.x, c.z, Math.cos(c.ry), -Math.sin(c.ry)], hi = e.len - e.trim[c.d] - c.len / 2 - 1; for (const back of [4, 7, 1]) for (const k of [5.5, 8, 4]) {
    const s2 = e.len - c.s + back; if (s2 > hi || s2 < e.trim[1 - c.d] + c.len / 2) continue; if (other.some(o => o !== c && o.s > s2 - 20 && o.s < s2 + (o.len + c.len) / 2 + 2)) continue;
    const q = laneAt(e, 1 - c.d, s2, e.off); let ok = true, L = 0, was = p; for (let i = 1; i <= 14 && ok; i++) { const t = bez(p, q, k, i / 14); L += Math.hypot(t[0] - was[0], t[1] - was[1]); was = t; for (const r of [-c.len / 2 + h, 0, c.len / 2 - h]) { const x = t[0] + t[2] * r, z = t[1] + t[3] * r; if (nb.some(b => pushOut(b, x, z, h)) || struts(x, z, h * .8) || !dry(x, z) || cars.some(o => o !== c && Math.abs(o.x - x) + Math.abs(o.z - z) < 12 && pushOut(boxOf(o), x, z, h - .2))) { ok = false; break; } } }
    if (!ok) continue; e['shut' + c.d] = T0 + 50; c.d = 1 - c.d; c.turn = { n: { id: -1 }, from: e, face: [p[2], p[3]], bend: 1, ...arcOf(p, q, k), end: s2, back: true }; c.s = s2 - c.turn.L; c.o = c.want = c.m = 0; c.to = c.ry; c.pass = null; c.blockT = c.waitT = 0; choose(c); return true;
  } return false;
};
const giveWay = (c, dt) => { // part way through a junction: wait for anyone already in the path
  const h = halfW(c) - .25, n = c.len / 2 - .6, l = cars.filter(o => o !== c && Math.abs((o.y || 0) - (c.y || 0)) < 2.4 && (o.turn || (o.e !== c.e && o.v > .3)) && o.yieldTo !== c && o !== c.lead && Math.abs(o.x - c.x) + Math.abs(o.z - c.z) < 22); c.yieldTo = null; if (!l.length) { c.yieldT = 0; return 99; }
  const ring = c.turn.ring; for (let u = 0; u <= (ring ? 9.5 : 6.5); u += 1.1) { const q = pathAt(c, c.s + n + u); for (const o of l) if (pushOut(boxOf(o), q[0], q[1], h)) { const a = Math.cos(c.ry) * (o.x - c.x) - Math.sin(c.ry) * (o.z - c.z); if (a < 0) continue; c.yieldT = (c.yieldT || 0) + (c.v < .3 ? dt : 0); if (c.yieldT > (ring ? 25 : 4)) continue; c.yieldTo = o; return u - .9; } } c.yieldT = Math.max(0, (c.yieldT || 0) - dt); return 99;
};
const airLanes = (c, lanes, to) => { // is there room beside it, in front and behind?
  const p = [c.x, c.z]; for (const o of cars) { if (o === c || !(o.e === to || o.e.main === to.main && o.e.lane === to.lane || o.e.slip && to.lane && o.e.slip.side === to.main && Math.abs((o.y || 0) - c.y) < 1 && Math.hypot(o.x - p[0], o.z - p[1]) < 60)) continue; if (Math.abs(o.x - p[0]) + Math.abs(o.z - p[1]) > 140) continue; const u = (o.x - p[0]) * Math.cos(c.ry) - (o.z - p[1]) * Math.sin(c.ry), g = Math.abs(u) - (o.len + c.len) / 2; if (g < 5 + (u > 0 ? Math.max(0, c.v - o.v) * 2.5 : Math.max(0, o.v - c.v) * 3.5 + 4)) return false; }
  for (const V of [...drv(), ...left, ...loose]) if (Math.abs(V.y - c.y) < 2.4 && Math.hypot(V.x - p[0], V.z - p[1]) < 26 && Math.abs((V.x - p[0]) * Math.sin(c.ry) + (V.z - p[1]) * Math.cos(c.ry)) < 6) return false; return true;
};
const airMove = (c, dt, lanes) => { // the open road and the slip roads; the last bit down to a roundabout is ordinary driving
  if (c.turn) return false; const n = nodeOf(c.e, 0), end = c.e.len; if (n.ring && lineAt(c.e, 0) - c.s < 45) return false;
  let gap = 200, lv = 0, squeeze1 = 9; const lead = (g, v) => { const worth = g - Math.max(0, c.v - v) * 2; if (worth < gap - Math.max(0, c.v - lv) * 2) { gap = g; lv = v; } }; c.lead = null;
  { let e = c.e, base = -c.s, first = true; while (e && base < 130) { let b = null; for (const o of lanes[e.id * 2] || []) if (o !== c && base + o.s > (first ? 0 : -3) && (!first || o.s > c.s || o.s === c.s && o.i > c.i) && (!b || o.s < b.s)) b = o; if (b) { lead(base + b.s - (b.len + c.len) / 2, b.v); if (first) c.lead = b; break; } base += e.len; const m = first ? c.nx?.e : nodeOf(e, 0).ways?.find(a => a.e.main)?.e; first = false; e = m?.one ? m : null; if (e === c.e) e = null; } }
  const mix = n.from && n.from.includes(c.e) && end - c.s < 70 ? n.from.find(e => e !== c.e) : null; if (mix) for (const o of lanes[mix.id * 2] || []) { const D = end - c.s, Do = mix.len - o.s; if (Do > 70 || o.turn || Do > D || Do === D && o.i > c.i) continue; const g = D - Do - (o.len + c.len) / 2; if (g > 3) lead(g, o.v); else if (g > -40 && c.v > o.v - (D < 25 ? 9 : 4)) squeeze1 = Math.min(squeeze1, D < 14 ? -8 : -3); } // two into one, in turn
  const fx = Math.cos(c.ry), fz = -Math.sin(c.ry); for (const b of blocks) if (Math.abs((b.y || 0) - c.y) < 2.4) { const u = (b.x - c.x) * fx + (b.z - c.z) * fz, w = Math.abs((b.x - c.x) * fz - (b.z - c.z) * fx); if (u > 0 && u < 130 && w < 1.2 + Math.abs(b.w * (b.c * fz + b.s * fx)) + Math.abs(b.d * (b.c * fx - b.s * fz))) lead(u - c.len / 2 - (b.person ? .6 : 2.4), 0); }
  for (const V of [...drv(), ...left, ...loose]) { if (Math.abs(V.y - c.y) > 2.4 || Math.hypot(V.v.x, V.v.z) <= 2.5) continue; const u = (V.x - c.x) * fx + (V.z - c.z) * fz, w = Math.abs((V.x - c.x) * fz - (V.z - c.z) * fx); if (u > 0 && u < 130 && w < 1.9) lead(u - (V.len + c.len) / 2, Math.max(0, V.v.x * fx + V.v.z * fz)); }
  let top = c.e.top * (c.max || 1); if (c.e.slip) { const l = laneOf(c.e), i = Math.round(clamp((c.s + c.v * .8) / l.h, 0, l.n)); top = Math.min(top, Math.sqrt(5 / Math.max(.004, l.k[i]))); if (n.ring) top = Math.min(top, Math.sqrt(121 + 4.4 * Math.max(0, lineAt(c.e, 0) - 45 - c.s))); } else if (c.nx?.e.slip) top = Math.min(top, Math.sqrt(324 + 4 * Math.max(0, end - c.s)));
  if (T0 < (c.gawk || 0)) top *= .5; const want = AROAD.near + Math.max(0, c.v * AROAD.gap + c.v * (c.v - lv) / (2 * Math.sqrt(AROAD.pull * AROAD.ease))), a = AROAD.pull * (1 - (Math.max(0, c.v) / Math.max(1, top)) ** 4 - (want / Math.max(.4, gap)) ** 2); c.v = Math.max(0, c.v + clamp(Math.min(a, squeeze1), -AROAD.hard, AROAD.pull) * dt); if (gap < .3) c.v = Math.min(c.v, Math.max(0, lv)); // on their bumper: no faster than they are
  if (c.e.main && T0 > (c.think || 0) && !net.guest) { c.think = T0 + .4 + Math.random() * .3; const ms = mainOf(c), to = laneBy(c.e.main, 1 - c.e.lane, ms), slow = lv < top - AROAD.pass && gap < 18 + c.v * 1.6, merging = c.e.lane === 1 && mix && (lanes[mix.id * 2] || []).some(o => Math.abs((mix.len - o.s) - (end - c.s)) < 22);
    const go = c.e.lane ? (slow || merging) && !c.nx?.e.slip : T0 > (c.keep || 0) && !(lanes[to.id * 2] || []).some(o => { const u = (o.x - c.x) * fx + (o.z - c.z) * fz; return u > 0 && u < 55 && o.v < top; }) && !(SLIPS.some(S => S.side === c.e.main && Math.abs(S.at - ms) < 70)); // keep left unless overtaking
    if (go && to && c.v > 6 && Math.abs(c.o || 0) < .3 && airLanes(c, lanes, to)) { const l = lanes[c.e.id * 2]; l.splice(l.indexOf(c), 1); const x = c.x, z = c.z; c.e = to; c.s = alongMain(to, ms); for (let i = 0; i < 2; i++) { const q = laneAt(to, 0, c.s, 0); c.s = clamp(c.s + (x - q[0]) * q[2] + (z - q[1]) * q[3], 0, to.len); } const q = laneAt(to, 0, c.s, 0); c.o = -(x - q[0]) * q[3] + (z - q[1]) * q[2]; c.want = 0; c.keep = T0 + AROAD.back; choose(c); (lanes[to.id * 2] ||= []).push(c); } }
  c.idle = c.v < .1 ? c.idle + dt : 0; c.s += c.v * dt; slide(c, c.v * dt); c.want = 0;
  if (c.s >= c.e.len) { const N = c.nx; if (!nodeOf(c.e, 0).ways.length || !N) { if (!dropA(c, 180)) c.v = 0, c.s = c.e.len - 1; } else { c.s -= c.e.len; c.e = N.e; c.d = N.dir; choose(c); (lanes[c.e.id * 2] ||= []).push(c); } }
  const q = laneAt(c.e, c.d, c.s, c.e.off), o = c.o || 0; c.x = q[0] - q[3] * o; c.z = q[1] + q[2] * o; pointTo(c, ryOf(q[2], q[3]) - Math.atan(c.m || 0), dt); airSet(c);
  if (farOff(c.x, c.z) > 430) (c.a ? dropA : drop)(c, 180); return true;
};
// works out how to get past; returns how far the car may go for now
const negotiate = (c, nb, lanes, dt, end) => {
  const off = c.e.off, h = halfW(c), nose = c.len / 2 - .5, top = Math.min(26, c.turn ? 26 : end - c.s + c.len / 2), same = lanes[c.e.id * 2 + c.d] || [], other = lanes[c.e.id * 2 + 1 - c.d] || [];
  c.touch = null; for (const q of nb) if (!q.person && [-nose, 0, nose].some(u => pushOut(q, c.x + Math.cos(c.ry) * u, c.z - Math.sin(c.ry) * u, h - .22))) c.touch = q; // already up against it: ease off it rather than sit there
  let a = null, b = 0; for (let u = -c.len / 2 - .6; u <= top; u += 1.2) if (hits(c, nb, u, 0)) { if (a === null) a = u; else if (u - b > c.len + 6) break; b = u; }
  const queued = c.lead && c.lead.blockT > 2.5 && c.leadGap < 5; c.slow = false;
  if (a === null) { c.want = 0; if (Math.abs(c.o) < .15) c.pass = null; c.waitT = 0; if (!queued && !c.noWay) { c.blockT = 0; return 99; } }
  let room = 99;
  if (a !== null) {
    const from = Math.max(a - 1.2, -c.len / 2 - .6), to = b + 1.2, ok = o => clearRun(c, nb, from, to, o), lim = c.e.hw - h + .3; let o = null; const held = nb.some(q => q.person) && c.waitT < 2.5;
    const side = Math.sign(c.want || 0); if (side && ok(c.want)) o = c.want; else if (side) { for (let m = .3; m < (side > 0 ? lim + off : 3) && o === null; m += .3) if (ok(side * m)) o = side * m; if (o === null && T0 - (c.sureAt || -9) < 1.5) o = c.want; else if (o !== null) c.sureAt = T0; } if (side && o === c.want && ok(o)) c.sureAt = T0; if (o === null) for (let m = .3; m < lim + off && o === null; m += .3) { if (ok(m)) o = m; else if (m < 3 && ok(-m)) o = -m; }
    if (o !== null) {
      const A = c.s + a - c.len / 2, B = c.s + b + c.len / 2 + 1.5, cross = !c.turn && off - o - h < .15; let go = !held;
      if (cross) {
        c.pass ||= { e: c.e, d: c.d, on: false, since: T0 }; c.pass.a = A; c.pass.b = B;
        if (c.pass.on && c.waitT > 5) { const rival = other.find(q => Math.abs(c.e.len - q.s - c.s) < 30 && q.v < .4 && (q.pass?.on || q.held || q.waitT > 3)); if (rival && !(rival.yieldTill > T0) && (rival.waitT || 0) + (rival.heldT || 0) >= c.waitT - 4 || c.waitT > 16) { c.pass.on = false; c.pass.since = T0; c.yieldTill = T0 + 9; c.back = 4; c.waitT = 0; } }
        if (!c.pass.on && !(c.yieldTill > T0)) { const time = (B - c.s) / 4 + 1; for (const q of other) { const s = c.e.len - q.s; if (s < c.s - 3) continue; const free = s - q.len / 2 - B; if (free < .3 || (q.held !== c && free < q.v * time) || (q.heldT > 8 && q.heldT > c.waitT)) go = false; } if (same.some(q => q !== c && q.s > c.s && q.s - q.len / 2 < B + c.len / 2 && q.s > c.s + b && q.v < 1.5)) go = false; if (go) c.pass.on = true; }
        else go = c.pass.on;
      } else c.pass = null;
      if (go) { c.want = o; c.slow = true; } else if (!c.pass?.on) c.want = Math.abs(c.o) < .15 || a - nose > 4 ? 0 : c.want;
      for (let u = Math.max(-nose, a - 1); u <= top; u += .6) if (hits(c, nb, u, Math.abs(c.want - c.o) < .08 ? c.want : c.o)) { room = u - nose; break; }
      c.waitT = Math.abs(c.v) < .4 ? c.waitT + dt : c.waitT; c.blockT = 0;
      if (go) { const need = shiftLen(c); const over = Math.abs(c.want - c.o) > .1; if (T0 > (c.noBack || 0) && !(c.back > 0) && over && room < Math.min(need * .75 - .3, 7)) c.back = clamp((need + .6 - room) / GLIDE.back + .4, .8, 5); c.room = room; return over && room < .15 && T0 > (c.noBack || 0) ? 0 : Math.max(.12, Math.min(room + .6, over && room < need + 2 ? 1 : 99)); }
      if (held && c.waitT > 1.6 && T0 - (c.honked ?? -9) > 5) { c.honked = T0; honk(Math.hypot(me.x - c.x, me.z - c.z), heardAt(c.x, c.z)); }
      c.room = room; return room - (cross ? 7.5 : 6);
    }
    c.pass = null; room = a - nose; // no way round at all
  }
  if (c.v < .4) c.blockT = (c.blockT || 0) + dt;
  if (c.blockT > 2.5 && !c.turn) { const behind = same.some(q => q !== c && q.s < c.s && c.s - q.s < (q.len + c.len) / 2 + 3); if ((!behind || c.blockT > 7) && T0 > (c.tryAt || 0)) { c.tryAt = T0 + .7; if (turnBack(c, nb, other)) return 99; if (!behind && a !== null && room < 8) c.back = .8; } }
  if ((c.blockT > 14 || c.idle > 22) && unseen(c.x, c.z) && farOff(c.x, c.z) > 45) { relocate(c); c.o = c.want = c.blockT = 0; c.pass = null; return 99; }
  c.room = room; return room - 6;
};
function moveCars(dt, t) {
  if (net.guest) { guestCars(); return drawCars(); }
  findBlocks(); const zeb = {}; for (const p of peds) if (p.zebra && (p.wait || p.cross) && p.e && !p.trail) zeb[p.e.id] = true;
  const exitFree = (c, N, s1) => (lanes[N.e.id * 2 + N.dir] || []).every(o => o === c || o.s - o.len / 2 > s1 + c.len / 2 + 1), patient = {}; for (const c of cars) if (!c.turn && c.idle > 8 && !c.full && c.s > lineAt(c.e, c.d) - c.len / 2 - 1) { const n = nodeOf(c.e, c.d); if (!(patient[n.id]?.idle > c.idle)) patient[n.id] = c; } // whoever has waited longest goes next
  const odd = cars.filter(c => c.turn?.back || c.pass?.on), holds = {}; for (const c of cars) if (c.pass && !c.turn && c.pass.e === c.e) (holds[c.e.id] ||= []).push(c);
  const lanes = {}, key = (e, d) => e.id * 2 + d, busy = {}; for (const c of cars) { (lanes[key(c.e, c.d)] ||= []).push(c); if (c.turn) (busy[c.turn.n.id] ||= []).push(c); }
  const crossing = peds.filter(p => p.cross || at(p.x, p.z) & DRIVE);
  for (const c of cars) {
    if (c.a && farOff(c.x, c.z) > 430 && !airNear()) { c.v = 0; continue; } if (c.e.one && airMove(c, dt, lanes)) continue;
    let gap = 99, rear = 99; c.lead = null; for (const o of lanes[key(c.e, c.d)]) if (o !== c) { const g = Math.abs(o.s - c.s) - (o.len + c.len) / 2; if (o.s > c.s || (o.s === c.s && o.i > c.i)) { if (g - 1.5 < gap) { gap = g - 1.5; c.lead = o; } } else rear = Math.min(rear, g); } c.leadGap = gap;
    const end = lineAt(c.e, c.d) - c.len / 2, n = nodeOf(c.e, c.d), nb = blocks.filter(b => Math.abs((b.y || 0) - (c.y || 0)) < 2.4 && Math.abs(b.x - c.x) + Math.abs(b.z - c.z) < 50); c.noWay = false;
    if (nb.length && !c.turn && c.s > end - 14 && !turnClear(c, nb, c.nx)) { const o = n.ways.filter(a => (a.e !== c.e || a.dir !== 1 - c.d) && (c.k !== 2 || a.e.c < 3) && turnClear(c, nb, a)); if (o.length) { c.nx = o[Math.random() * o.length | 0]; c.bend = bendOf(c, c.nx); } else c.noWay = true; }
    if (!c.turn && c.idle > 6 && c.s > end - 1 && c.full && T0 > (c.tryAt || 0)) { c.tryAt = T0 + 3; const o = n.ways.filter(a => (a.e !== c.e || a.dir !== 1 - c.d) && a.e !== c.nx.e && (c.k !== 2 || a.e.c < 3)); if (o.length) { c.nx = o[Math.random() * o.length | 0]; c.bend = bendOf(c, c.nx); } } // that way is jammed, so try another
    const N = c.nx, s1 = N.e.trim[N.dir] + c.len / 2; let go = false, line = 99;
    if (!c.turn && c.s > end - 30 && n.ring) { c.full = ringFull(c, N, lanes); go = !c.full && !c.noWay && ringClear(c, n, busy[n.id], Math.max(0, end - c.s)); gap = Math.min(gap, ringTail(c, busy[n.id])); if (!go) gap = Math.min(gap, line = end - c.s); }
    else if (!c.turn && c.s > end - 30) {
      go = (busy[n.id] || []).every(o => agree(c, o)) && (lanes[key(N.e, N.dir)] || []).every(o => o === c || o.s - o.len / 2 > s1 + c.len / 2 + 1);
      c.full = !exitFree(c, N, s1); if (go && !n.signal && patient[n.id] && patient[n.id] !== c && patient[n.id].idle > c.idle + 1) go = false; if (go && n.signal) { const [a, g] = phase(n, t); const green = a.e === c.e && a.dir === 1 - c.d && g === 2; go = green || c.lit === n && c.v > 3 && c.v * c.v / 14 > end - c.s; c.lit = go ? n : null; } if (c.noWay) go = false; if (!go) gap = Math.min(gap, line = end - c.s);
    }
    const fx = Math.cos(c.ry), fz = -Math.sin(c.ry), see = (x, z, wide = 1.8) => { const u = (x - c.x) * fx + (z - c.z) * fz, w = Math.abs((x - c.x) * fz - (z - c.z) * fx); if (u > 0 && u < 18 && w < wide) gap = Math.min(gap, u - c.len / 2 - 1.6); };
        for (const V of [...drv(), ...left, ...loose]) if (Math.abs(V.x - c.x) + Math.abs(V.z - c.z) < 40 && Math.abs(V.y - (c.y || 0)) < 2.4 && Math.hypot(V.v.x, V.v.z) > 2.5) for (const u of [-.45, 0, .45]) see(V.x + Math.cos(V.ry) * V.len * u, V.z - Math.sin(V.ry) * V.len * u);
    if (!(c.y > 2)) for (const p of crossing) if (Math.abs(p.x - c.x) + Math.abs(p.z - c.z) < 24) see(p.x, p.z, p.cross ? 1.8 : SPEC[c.k].w / 2 + .3);
    if (zeb[c.e.id] && !c.turn) { const z = (c.d ? c.e.len - c.e.zeb : c.e.zeb) - c.s - c.len / 2 - 2.4; if (z > -.5 && z > c.v * c.v / 16 - .6) gap = Math.min(gap, Math.max(0, z)); } // give way at the zebra
    c.held = null; if (!c.turn && !c.pass?.on) for (const o of holds[c.e.id] || []) { if (o === c || o.pass?.d === c.d || !o.pass) continue; const z = c.e.len - o.pass.b - c.s - c.len / 2 - .5; if (z > -1.5 && (o.pass.on || (T0 - o.pass.since > 5 && z > c.v * c.v / 12))) { gap = Math.min(gap, z); c.held = o; } } // someone is coming round something on our side
    if (c.turn && !c.turn.back) gap = Math.min(gap, giveWay(c, dt)); else c.yieldTo = null;
    for (const o of odd) if (o !== c && o.e === c.e && o.d !== (o.turn ? 1 - c.d : c.d) || (o !== c && o.turn && o.e === c.e)) see(o.x, o.z, 2); // someone turning round or on our side
    c.heldT = c.held && c.v < .4 ? (c.heldT || 0) + dt : c.held ? c.heldT || 0 : 0;
    const e0 = c.e, d0 = c.d, clear = gap === line ? 99 : gap + 1.3; c.room = 99; if (nb.length || c.o || c.want || c.noWay || (c.lead && c.lead.blockT > 2.5)) gap = Math.min(gap, negotiate(c, nb, lanes, dt, end)); else { c.blockT = c.waitT = 0; c.slow = false; c.pass = null; }
    const moved = c.e !== e0 || c.d !== d0, back = c.back > 0 && !moved; if (back) { c.back -= dt; const low = c.turn ? s1t(c) - c.turn.L : c.e.trim[c.d] + c.len / 2; for (const o of lanes[key(c.e, c.d)]) if (o !== c && o.s < c.s && c.s - o.s - (o.len + c.len) / 2 < 2) o.back = Math.max(o.back || 0, .3); c.vb = 0; if (rear > .9 && c.s > low && !hits(c, nb, -c.len / 2 - .2, c.o)) c.vb = -GLIDE.back; else if ((c.backT = (c.backT || 0) + dt) > 1.2) { c.noBack = T0 + 8; c.back = c.backT = 0; } // no room behind: squeeze round on a tighter line instead
      }
    const easy = Math.min(c.slow || c.o ? nb.some(q => q.person) ? 3.6 : c.slow ? 5 : 99 : 99, bendSpeed(c), T0 < (c.gawk || 0) ? 0 : 99, c.turn && c.turn.back ? 3.2 : 99, c.turn && c.turn.bend ? 5.2 : c.e.top * c.max, !c.turn && c.bend ? Math.sqrt(27 + 7 * Math.max(0, end - c.s)) : 99), sharp = Math.sqrt(8 * Math.max(0, gap)), want = back ? c.vb : Math.min(easy, sharp);
    { const down = c.v <= 0 ? GLIDE.backUp : back ? 11 : gap <= 0 ? Math.max(GLIDE.stop, Math.min(30, c.v * c.v / 2 / Math.max(.3, clear - .4)), c.v * c.v / 2 / Math.max(.3, c.room - .4)) : sharp < c.v ? 11 : clamp(GLIDE.brake + (c.v - want - .5) * 2, GLIDE.brake, 9); c.v += c.v > 0 && want < 0 ? -Math.min(c.v, down * dt) : clamp(want - c.v, -down * dt, (c.v < 0 ? 6 : 3) * dt); } c.s += c.v * dt; slide(c, c.v * dt); c.idle = c.v < .1 ? c.idle + dt : 0;
    if (c.turn) { if (c.s >= s1t(c)) c.turn = null; }
    else if (c.s >= end && !moved) {
      if (go) {
        const p = laneAt(c.e, c.d, c.s, c.e.off), q = laneAt(N.e, N.dir, s1, N.e.off), D = Math.hypot(q[0] - p[0], q[1] - p[1]), arc = n.ring ? ringWay(c, N, c.s) : arcOf(p, q, Math.max(2.5, D * .4)); if (n.ring) c.to2 = N.ring.a;
        c.turn = { n, from: c.e, face: [p[2], p[3]], bend: n.ring ? 0 : c.bend, ...arc }; (busy[n.id] ||= []).push(c); c.e = N.e; c.d = N.dir; c.s = s1 - arc.L; choose(c); (lanes[key(c.e, c.d)] ||= []).push(c);
      } else if (c.v < .5 || c.s > end + 1) c.v = 0; /* too late to stop on the line: a little over it, not dead in an instant */
    }
    { const q = pathAt(c, c.s), o = c.o || 0; c.x = q[0] - q[3] * o; c.z = q[1] + q[2] * o; pointTo(c, ryOf(q[2], q[3]) - Math.atan(c.m || 0), dt); if (c.y || c.e.one) airSet(c); }
    if (farOff(c.x, c.z) > 420 || (c.idle > 45 && farOff(c.x, c.z) > 60 && unseen(c.x, c.z))) (c.a && airNear() ? dropA : drop)(c, 180);
  }
  drawCars();
}
function drawCars() {
  cars.forEach((c, i) => { const f = Math.cos(c.ry) * c.len / 2, g = -Math.sin(c.ry) * c.len / 2; const up = c.y || -STEP.drop, tl = c.tilt || 0; M0.makeRotationY(c.ry); if (tl) M0.multiply(M1.makeRotationZ(Math.atan(tl))); M0.setPosition(c.x, up, c.z); carI[c.k].setMatrixAt(c.i, M0); for (const o of ownL[c.k] || []) o.setMatrixAt(c.i, M0); M0.setPosition(c.x + f, up + tl * c.len / 2, c.z + g); beam.setMatrixAt(i, M0); for (const [o, a] of [[carL, 1], [carT, 0]]) { lampAt(tmp, c.k, c.len, a); M0.makeRotationY(c.ry); const u = tmp.x, y = tmp.y, h = tmp.z || 1; M0.scale(tmp.set(1, h, LAMPS[c.k]?.[4] || 1).multiplyScalar(OWNL[c.k] ? 0 : 1)).setPosition(c.x + Math.cos(c.ry) * u, y + up + tl * u, c.z - Math.sin(c.ry) * u); o.setMatrixAt(i, M0); } });
  for (const o of [...carI, ...Object.values(ownL).flat(), carL, carT, beam]) o.instanceMatrix.needsUpdate = true;
}
const s1t = c => c.turn?.end ?? c.e.trim[c.d] + c.len / 2;

// ---------- people ----------
const peds = [], SK = ['#f0c8a4', '#d9a277', '#a86f48', '#7a4a2e', '#5a3622', '#ebb98e'], HAIR = ['#2a1c16', '#5b3a22', '#a8743c', '#15120f', '#8c8c8c', '#c9542d'], SH = ['#c8443a', '#2f5f9e', '#e9b53c', '#efe8da', '#3f7d5f', '#7d4a86', '#2d3138', '#3a5f3f', '#4fa3b5'], TR = ['#2c3a55', '#3a5078', '#3a3a3e', '#8a7458', '#1f2328', '#5a6478'];
const trails = paths.map(p => along(p, 1)).flatMap(l => { const o = [[]]; for (const q of l) { const d = airAt(q[0], q[1], .8); if (d && d.h < 3.3 || roadOut(q[0], q[1]) < .3 && oldOut(q[0], q[1]) > .6) { if (o.at(-1).length) o.push([]); } else o.at(-1).push(q); } return o.filter(a => a.length > (o.length > 1 ? 18 : 0)); }), footways = G.edges.filter(e => e.len > 10), wOff = e => e.c === 4 ? .9 : e.hw + 1.9;
const pedAt = p => { if (p.arc) return arcPed(p); if (p.trail) { const i = clamp(p.s | 0, 0, p.trail.length - 1), q = p.trail[i], f = clamp(p.s - i, 0, 1); return [q[0] + q[2] * f - q[3] * p.off, q[1] + q[3] * f + q[2] * p.off]; } return G.lane(p.e, p.d, p.s, p.lat * (wOff(p.e) + p.off * .5)); };
const dropPed = (p, lo) => {
  p.arc = p.rag = p.mood = p.mull = p.aid = p.mem = p.mems = p.vs = null; p.low = 0; p.foe = false; p.y = 0; p.cross = p.wait = p.zebra = false; p.jam = p.chk = p.waited = 0; for (let k = 0; k < 40; k++) {
    p.trail = null; if (Math.random() < .3) { const t = trails[Math.random() * trails.length | 0], s = Math.random() * t.length | 0, r = farOff(t[s][0], t[s][1]); if (r < 260 && r > lo) { p.trail = t; p.s = s; p.d = Math.random() * 2 | 0; } }
    if (!p.trail) { const e = footways[Math.random() * footways.length | 0], m = e.p[e.p.length >> 1], r = farOff(m[0], m[1]); if (r > 260 || r < lo) continue; p.e = e; p.d = Math.random() * 2 | 0; p.side = Math.random() * 2 | 0; p.lat = p.side ? 1 : -1; p.s = Math.random() * e.len; const [a, b] = p.d ? [e.b, e.a] : [e.a, e.b]; p.s = clamp(p.s, a.ring ? a.ring.F.walk : 0, e.len - (b.ring ? b.ring.F.walk : 0)); }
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
  const box = g.box || 0, off = .5 - .22 * box; /* circling: quick, short steps with the feet kept apart */ g.r = lerp(g.r ?? 0, smooth(GAIT.change[0], GAIT.change[1], v) * (1 - box), 1 - Math.exp(-dt * (6 + 8 * box))); const r = g.r, amp = smooth(.05, .6, v), duty = lerp(...GAIT.duty, r), most = lerp(...GAIT.sweep, r);
  const F = Math.max(lerp(GAIT.cadence[0](v), GAIT.cadence[1](v), r), v * duty / most) * (1 + .7 * box), D = v * duty / F, was = g.ph ?? 0; g.ph = (was + F * dt) % 1; let fell = false;
  g.legs ||= [{}, {}]; let pel = L * (.995 - amp * lerp(.035, .08, r)); const s = (g.ph * 2) % 1; pel -= r * amp * .045 * Math.cos(2 * PI * (s - duty / 2)); // runners sink through the stance and rise in flight
  g.legs.forEach((f, i) => {
    const u0 = (was + i * off) % 1, u = (g.ph + i * off) % 1; if (u < u0) fell = true; f.down = u < duty;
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
  if (!dry(x, z)) return false; for (const b of near(x, z)) if (b.y1 > .4 && b.y0 < 1.6 && pushOut(b, x, z, .3)) return false; for (const b of blocks) if (!b.person && !(b.y > 2) && Math.abs(b.x - x) < 9 && Math.abs(b.z - z) < 9 && pushOut(b, x, z, .4)) return false;
  if (at(x, z) & DRIVE) for (const c of cars) { if (c.y > 2.4) continue; const dx = c.x - x, dz = c.z - z; if (Math.abs(dx) > 18 || Math.abs(dz) > 18) continue; if (pushOut(boxOf(c), x, z, .5)) return false; if (!p.cross && c.v > .6) { const u = -(dx * Math.cos(c.ry) - dz * Math.sin(c.ry)), w = Math.abs(dx * Math.sin(c.ry) + dz * Math.cos(c.ry)); if (u > 0 && u < 5 + c.v * 1.6 && w < 1.6) return false; } }
  return true;
};
const roadClear = (p, time) => { // look both ways: is anything going to get here before they are over?
  for (const c of cars) { const dx = p.x - c.x, dz = p.z - c.z; if (c.y > 2.4 || c.v < .6 || Math.abs(dx) + Math.abs(dz) > 75) continue; const u = dx * Math.cos(c.ry) - dz * Math.sin(c.ry), w = Math.abs(dx * Math.sin(c.ry) + dz * Math.cos(c.ry)); if (c.e !== p.e && w > 12) continue; if (u > -3 && u - c.len / 2 < c.v * time + 1) return false; }
  for (const V of (me.car || mates.length ? [...drv(), ...loose] : loose)) { const v = Math.hypot(V.v.x, V.v.z), dx = p.x - V.x, dz = p.z - V.z; if (v > 1.5 && (dx * V.v.x + dz * V.v.z) / v > -3 && Math.hypot(dx, dz) < v * time + 4) return false; } return true;
};
const crossLine = p => { for (let l = -1; l <= 1.001; l += .08) { const q = G.lane(p.e, p.d, p.s, l * wOff(p.e)); if (near(q[0], q[1]).some(b => b.y1 > .4 && b.y0 < 1.6 && pushOut(b, q[0], q[1], .4)) || blocks.some(b => !(b.y > 2) && pushOut(b, q[0], q[1], .5))) return false; } return true; };
const aboutTurn = p => { if (p.arc) arcBack(p); else if (p.trail) p.d = 1 - p.d; else { p.s = p.e.len - p.s; p.d = 1 - p.d; p.side = 1 - p.side; p.lat = p.side ? 1 : -1; } };
const steer = (p, ux, uz) => { // bend the way they want to go around people and obstacles
  let ax = 0, az = 0; const i = Math.floor(p.x / 4), j = Math.floor(p.z / 4);
  for (let a = i - 1; a <= i + 1; a++) for (let b = j - 1; b <= j + 1; b++) for (const q of pgrid.get(a * 8192 + b) || []) { if (q === p) continue; const dx = q.x - p.x, dz = q.z - p.z, r = Math.hypot(dx, dz); if (r > 2.4 || r < 1e-4) continue; if (r < .95) { const k = (.95 - r) * 1.7 / r; ax -= dx * k; az -= dz * k; } const u = dx * ux + dz * uz, w = dx * uz - dz * ux; if (u > .1 && Math.abs(w) < .6 && Math.sin(q.ry) * ux + Math.cos(q.ry) * uz < .6) { ax += uz * .5; az -= ux * .5; } } // pass on the left
  for (const o of feet()) if (o.y < 2) { const dx = o.x - p.x, dz = o.z - p.z, r = Math.hypot(dx, dz), u = dx * ux + dz * uz, w = dx * uz - dz * ux; if (r < 2.6 && u > 0 && Math.abs(w) < .9) { const s = w > 0 ? -1 : 1, k = (2.8 - r) * .55; ax += uz * k * s; az -= ux * k * s; } if (r < .8 && r > 1e-4) { ax -= dx / r * .8; az -= dz / r * .8; } }
  let x = ux + ax, z = uz + az, L = Math.hypot(x, z) || 1; x /= L; z /= L; const ok = (x, z) => stepFree(p, p.x + x * .55, p.z + z * .55) && stepFree(p, p.x + x * 1.15, p.z + z * 1.15);
  if (ok(x, z)) return [x, z]; if (!stepFree(p, p.x, p.z)) return [ux, uz]; const s0 = T0 < (p.sideT || 0) ? p.turnS : 1;
  for (const a of [.4, .8, 1.2, 1.6, 2.1]) for (const s of [s0, -s0]) { const c = Math.cos(a), n = Math.sin(a) * s, X = ux * c + uz * n, Z = uz * c - ux * n; if (ok(X, Z)) { p.turnS = s; p.sideT = T0 + 1.6; return [X, Z]; } } return null;
};
const think = (p, dt) => { // returns how they move this frame: direction, distance to the target and whether they walk
  let go = true; const t = pedAt(p), dx = t[0] - p.x, dz = t[1] - p.z, d = Math.hypot(dx, dz), lost = d < 7 && d > 1.3 && !stepFree(p, t[0], t[1]), on = d < 1.5 || lost; // the way on carries past whatever is in the way
  if (p.trail) { if (on) p.s += (p.d ? -1 : 1) * p.v * dt; if (p.s < 0 || p.s > p.trail.length - 1) { p.d = 1 - p.d; p.s = clamp(p.s, 0, p.trail.length - 1); } }
  else if (p.arc) { if (on) p.arc.s += p.v * dt; if (p.arc.s >= p.arc.L) { Object.assign(p, p.arc.to); p.arc = null; } }
  else if (p.wait) {
    go = d > .3; p.waited = (p.waited || 0) + dt; const need = (wOff(p.e) * 2) / 1.9 + .8; if (p.waited > .7 && roadClear(p, p.zebra ? Math.min(need, 5) : need + 1)) { p.wait = false; p.cross = true; p.waited = 0; } else if (p.waited > (p.zebra ? 40 : 9)) { p.wait = false; p.waited = 0; }
  } else if (p.cross) { if (on) p.lat += (p.side ? -1 : 1) * dt * Math.max(1.9, p.v) / wOff(p.e); if (Math.abs(p.lat) >= 1 && Math.sign(p.lat) !== (p.side ? 1 : -1)) { p.side = 1 - p.side; p.lat = p.side ? 1 : -1; p.cross = false; } }
  else {
    const was = p.s, e = p.e; if (on) p.s += p.v * dt; const zs = e.zeb ? (p.d ? e.len - e.zeb : e.zeb) : -1; if (zs > 0 && was < zs && p.s >= zs && Math.random() < .45) { p.wait = p.zebra = true; p.waited = 0; }
    else if (e.c === 3 && d < 1 && p.s > e.trim[p.d] + 6 && p.s < e.len - e.trim[1 - p.d] - 6 && Math.random() < dt * .02 && crossLine(p)) { p.wait = true; p.zebra = false; p.waited = 0; } // quiet street: nip over where there's a gap
    if (!p.wait && p.s >= e.len - e.walk[1 - p.d][1 - p.side]) { const n = nodeOf(e, p.d), a = armIn(e, p.d), L = n.arms.length, st = p.side ? 1 : L - 1; let b = n.arms[(a.i + st) % L]; while (b.e.one) b = n.arms[(b.i + st) % L]; if (n.ring && a.ring && b.ring) walkRing(p, n, a, b); p.e = b.e; p.d = b.dir; p.lat = p.side ? 1 : -1; p.s = b.e.walk[b.dir][p.side]; }
  }
  for (const o of feet()) if (o.y < 2) { const a = p.x - o.x, b = p.z - o.z, r = Math.hypot(a, b); if (r < .5 && r > 1e-4) { p.x = o.x + a / r * .5; p.z = o.z + b / r * .5; } }
  let ux = 0, uz = 0; if (d > .001) { ux = dx / d; uz = dz / d; if (p.flee > 0 && ((me.car || mates.length ? [...drv(), ...loose] : loose)).some(V => Math.hypot(V.x - p.x, V.z - p.z) < 7 && (V.x - p.x) * ux + (V.z - p.z) * uz > 0)) go = false; // don't step back out in front of it
    if (go) { const q = steer(p, ux, uz); if (q) [ux, uz] = q; else go = false; } }
  p.chk = (p.chk || 0) + dt; if (p.chk > 2.5) { const far = Math.hypot(p.x - (p.ox ?? 1e9), p.z - (p.oz ?? 1e9)); p.ox = p.x; p.oz = p.z; p.chk = 0; if (!p.wait && far < .6) { p.jam = (p.jam || 0) + 1; if (p.jam % 2) { if (!p.cross) aboutTurn(p); } else if (p.jam > 3 && unseen(p.x, p.z)) { dropPed(p, 60); p.jam = 0; } } else p.jam = 0; }
  return [ux, uz, d, go];
};
function movePeds(dt) {
  if (net.guest) return guestPeds(dt);
  if (me.car && !me.pas) { wheel.V = me.car; wheel.at = T0; } pgrid.clear(); for (const p of peds) { const k = pkey(p.x, p.z), l = pgrid.get(k); l ? l.push(p) : pgrid.set(k, [p]); }
  peds.forEach((p, i) => {
    if (p.rag && pedRag(p, i, dt)) return; const sx = p.x, sz = p.z, rocked = reel(p, dt), hurt = pedHit(p); if (hurt) flattened(p, hurt); if (hurt) { pedFall(p, hurt); if (pedRag(p, i, dt)) return; }
    if (p.y) { p.vy = (p.vy || 0) - 13 * dt; p.y += p.vy * dt; const g = Math.max(0, floorAt(p.x, p.z, p.y + .2)); if (p.y <= g) { p.y = g; p.vy = 0; } } // stepping down off whatever they landed on
    const [ux, uz, d, go] = rocked || stalk(p, dt) ? [0, 0, 0, false] : mind(p, dt) || think(p, dt), on = guard(p, dt); if (p.flee > 0) p.flee -= dt; const x0 = p.x, z0 = p.z, want = go ? p.pace || Math.max(p.v * (p.flee > 0 ? 3.6 : d > 1.2 ? 1.12 : 1), p.cross ? 2 : 0) : 0; p.sp = p.flee > 0 ? Math.max(want, p.sp || 0) : (p.sp || 0) + clamp(want - (p.sp || 0), -5 * dt, (p.pace ? 8 : 2.2) * dt); const m = Math.min(d, p.sp * dt), still = m < p.v * dt * .4; p.x += ux * m; p.z += uz * m; if (m < p.sp * dt) p.sp = Math.max(m / Math.max(dt, 1e-3), p.sp - 5 * dt); if (!still) { const w = Math.atan2(ux, uz); p.ry += Math.atan2(Math.sin(w - p.ry), Math.cos(w - p.ry)) * Math.min(1, dt * 7); }
    else if (p.wait && p.waited > .1) { const q = G.lane(p.e, p.d, p.s, 0), w = Math.atan2(q[0] - p.x, q[1] - p.z) + Math.sin(p.waited * 2.2) * .7; p.ry += Math.atan2(Math.sin(w - p.ry), Math.cos(w - p.ry)) * Math.min(1, dt * 6); } // looking both ways
    if (m && !(p.flee > 0)) for (const b of near(p.x, p.z)) if (b.y1 > .4 && b.y0 < 1.6) { const q = pushOut(b, p.x, p.z, .24); if (q && Math.hypot(q[0] - p.x, q[1] - p.z) < .6) [p.x, p.z] = q; }
    if (me.car || mates.length || loose.length) dodge(p, dt); if (farOff(p.x, p.z) > 300) { dropPed(p, 130); p.va = p.sp = 0; } const vx = (p.x - sx) / Math.max(dt, 1e-3), vz = (p.z - sz) / Math.max(dt, 1e-3); p.va = lerp(p.va || 0, Math.min(8, Math.hypot(vx, vz)), 1 - Math.exp(-dt * 10)); p.g ||= {}; gait(p.g, footwork(p, vx, vz, dt) / p.h, dt, .84); if (p.low) p.g.pel -= p.low * .36; drawPed(p, i, on);
  }); for (const k in pm) pm[k].instanceMatrix.needsUpdate = true;
}
function drawPed(p, i, on) {
    pedBase(p); pm.b.setMatrixAt(i, M0); const nod = p.hurt ? M2.copy(M0).multiply(M1.makeTranslation(0, 1.46, 0)).multiply(M1.makeRotationX(p.nod * rock(p.hurt) * .8)).multiply(M1.makeTranslation(0, -1.46, 0)) : M0; pm.h.setMatrixAt(i, nod); pm.r.setMatrixAt(i, nod);
    const th = pedLegs(p); for (const s of [0, 1]) { const g = s ? 1 : -1, [a, b, o] = th[s]; M2.copy(M0).multiply(M1.makeRotationZ(o).setPosition(g * .09, .86, 0)).multiply(M1.makeRotationX(-a)); pm.l.setMatrixAt(i * 2 + s, M2); pm.k.setMatrixAt(i * 2 + s, M2.multiply(M1.makeRotationX(b).setPosition(0, -.43, 0))); pm.a.setMatrixAt(i * 2 + s, M2.multiplyMatrices(M0, M1.makeRotationX((th[s][0] - th[1 - s][0]) * .45 - (p.hurt ? rock(p.hurt) * 1.5 : 0)).setPosition(g * .27, 1.41, 0))); pm.f.setMatrixAt(i * 2 + s, M2.multiply(M1.makeTranslation(0, -.28, 0))); }
    if (on > .02) pedGuard(p, i);
}

// ---------- trains ----------
const coach = new Batch(); coach.box(0, .5, 0, 18.4, 2.7, 2.7, '#fff').box(0, 3.2, 0, 18.2, .3, 2.2, '#8d949c').box(0, .5, 0, 18.5, .7, 2.74, '#27497c').box(0, 0, 0, 14, .5, 1.8, '#222'); for (const s of [-1.36, 1.36]) { for (let k = -3; k <= 3; k++) coach.box(k * 2.2, 1.6, s, 1.6, .95, .04, '#22303a'); for (const k of [-8.3, 8.3]) coach.box(k, .7, s, 1, 2.1, .05, '#d9a53a'); }
const trains = [[0, 1, 0, 4, 21], [0, -1, 900, 4, 24], [0, 1, 2100, 3, 19], [2, 1, 300, 3, 14], [4, -1, 100, 3, 13]].map(([l, d, s, n, v]) => ({ p: along(rails[l], 1), d, s, n, v })), coachI = inst(coach.build(), lam(), trains.flatMap(t => Array.from({ length: t.n }, () => ({ m: new T.Matrix4(), c: '#e6e2d6' })))); coachI.frustumCulled = false;
const moveTrains = dt => { let i = 0; for (const t of trains) { const L = t.p.length; t.s = (t.s + t.v * dt) % L; for (let k = 0; k < t.n; k++) { const s = ((t.s - k * 19) % L + L) % L, q = t.p[t.d > 0 ? Math.floor(s) : L - 1 - Math.floor(s)], f = s % 1 * t.d; M0.makeRotationY(ryOf(q[2], q[3])).setPosition(q[0] + q[2] * f + q[3] * 2 * t.d, DECK, q[1] + q[3] * f - q[2] * 2 * t.d); coachI.setMatrixAt(i++, M0); } } coachI.instanceMatrix.needsUpdate = true; };

// ---------- time of day ----------
let hour = 15.4, clockWas = -1; const SKY = [[-.3, '#050919', '#131c3a'], [-.1, '#1a2352', '#6d4a78'], [.02, '#3a5590', '#f08a5a'], [.2, '#3f78bd', '#f6c08c'], [.5, '#2c74cc', '#b9d8ec'], [1, '#2470d0', '#c3e0f0']].map(([e, a, b]) => [e, C(a), C(b)]);
// ---------- the weather: clear, a grey British overcast, or rain, picked in the options. Everything fades: wx.grey is how clouded over it is, wx.rain how hard it's raining, wx.wet how wet the ground is, each 0 to 1 ----------
const WX = { fade: 5, sun: .1, haze: 1.9, shine: .5, light: 2.6, drab: .3, dark: .24, murk: 1.5, // seconds to cloud over; how much direct sun is left; how much thicker the haze is; how much of the paint's shine is left; brightness of the light from the sky; how much colour goes out of everything; how much darker it is in the rain; and how much more haze
  top: '#7d858d', hor: '#a9afb4', nightTop: '#0b0c12', nightHor: '#2b231f', above: '#d6dfe7', below: '#858a8f' }; // the cloud overhead and at the horizon, by day and by night (street lamps light it from below); the light it gives from above, and off the ground
const SKIES = ['Clear', 'Overcast', 'Rain'], wx = { kind: 0, grey: 0, rain: 0, wet: 0, u: skyG }, wxKind = () => net.guest ? net.sky || 0 : wx.kind;
const wxUI = () => { const k = wxKind(); $('wxp').textContent = SKIES[k]; SKIES.forEach((_, i) => { const b = $('bwx' + i); b.setAttribute('aria-pressed', i === k); b.disabled = net.guest; }); };
const wxTick = dt => {
  const k = wxKind(), to = (v, t, s) => t > v ? Math.min(t, v + dt / s) : Math.max(t, v - dt / s); wx.grey = to(wx.grey, k || wx.rain > .3 ? 1 : 0, WX.fade); // the cloud comes first and goes last
  wx.rain = to(wx.rain, k === 2 && wx.grey > .6 ? 1 : 0, 4); wx.wet = wx.rain > .3 ? to(wx.wet, 1, RAIN.soak) : k === 2 ? wx.wet : to(wx.wet, 0, RAIN.dry); wx.u.value = smooth(0, 1, wx.grey); rainU.value = wx.rain; wetU.value = wx.wet;
};
const wxNow = k => { wx.kind = k; wx.grey = k ? 1 : 0; wx.rain = wx.wet = k === 2 ? 1 : 0; wxUI(); }; // straight there, for tests
const wxLight = (e, n) => { // after the clear day's light has been worked out. e: how high the sun is; n: how much it is night
  const g = wx.u.value; scene.fog.density = .00085 * (lerp(1, WX.haze, g) + WX.murk * wx.rain); if (!g) return; const day = smooth(-.14, .4, e), mix = (a, b, to) => to.copy(C(a)).lerp(C(b), day);
  U.top.value.lerp(mix(WX.nightTop, WX.top, wxA), g); U.hor.value.lerp(mix(WX.nightHor, WX.hor, wxA), g); U.sunCol.value.multiplyScalar(1 - .97 * g); { const q = 1 - WX.dark * wx.rain * day; U.top.value.multiplyScalar(q); U.hor.value.multiplyScalar(q); } scene.fog.color.copy(U.hor.value);
  sun.intensity *= lerp(1, WX.sun, g); hemi.color.lerp(mix('#4a5272', WX.above, wxA), g); hemi.groundColor.lerp(mix('#4a4040', WX.below, wxA), g); hemi.intensity = lerp(hemi.intensity, lerp(2.3, WX.light, day) * (1 - WX.dark * wx.rain * day), g);
  const s = lerp(1, WX.shine, g * (1 - n)); glossM.reflectivity *= s; carM.reflectivity *= s;
}, wxA = new T.Color();
{ const c = T.ShaderChunk.fog_fragment, a = '#ifdef USE_FOG'; if (!c.includes(a) || !c.includes('fogDensity')) console.warn('drab weather: fog shader changed'); else T.ShaderChunk.fog_fragment = c.replace(a, a + '\n{ float drab = clamp((fogDensity / .00085 - 1.) / ' + (WX.haze - 1).toFixed(3) + ', 0., 1.) * ' + WX.drab.toFixed(3) + '; gl_FragColor.rgb = mix(gl_FragColor.rgb, vec3(dot(gl_FragColor.rgb, vec3(.299, .587, .114))), drab); }'); } // every surface already knows how thick the haze is, so it can tell how grey the day is from that
function light() {
  const a = (hour - 6) / 12 * PI, d = U.sunDir.value.set(Math.cos(a), Math.sin(a) * .9, .42).normalize(), e = d.y; let k = 0; while (k < SKY.length - 2 && e > SKY[k + 1][0]) k++;
  const f = clamp((e - SKY[k][0]) / (SKY[k + 1][0] - SKY[k][0]), 0, 1); U.top.value.lerpColors(SKY[k][1], SKY[k + 1][1], f); U.hor.value.lerpColors(SKY[k][2], SKY[k + 1][2], f);
  const n = U.night.value = smooth(.16, -.07, e); U.sunCol.value.set('#ff9a55').lerp(C('#fff4e0'), smooth(.03, .5, e));
  scene.fog.color.copy(U.hor.value); const up = e > -.02;
  sun.color.copy(up ? U.sunCol.value : C('#8fa8e8')); sun.intensity = up ? 3.6 * smooth(-.02, .16, e) : .9 * smooth(-.02, -.2, e);
  lightDir.copy(d); if (!up) lightDir.set(-d.x, Math.max(.35, -d.y), -d.z).normalize(); if (up && lightDir.y < .1) { lightDir.y = .1; lightDir.normalize(); }
  hemi.color.copy(U.top.value).lerp(C('#ffffff'), .35 * (1 - n)); hemi.groundColor.copy(U.hor.value).multiplyScalar(.7); hemi.color.lerp(C("#5a6fae"), n * .75); hemi.groundColor.lerp(C("#4a4458"), n * .8); hemi.intensity = lerp(2.5, 2.3, n);
  glossM.reflectivity = lerp(.6, .07, n); carM.reflectivity = lerp(CARP.reflectivity, .04, n); wxLight(e, n); for (const V of [...left, ...loose, ...drv()]) if (V && !sporty(V.k)) V.body.material.reflectivity = carM.reflectivity; for (const V of [...left, ...loose, ...drv()]) if (V && sporty(V.k)) V.body.material.reflectivity = glossM.reflectivity;
  signM.emissiveIntensity = n * .8; tradeM.emissiveIntensity = berthM.emissiveIntensity = n * .35; clockM.emissiveIntensity = n * .9; clM.color.setScalar(lerp(.55, 2, n)); poolM.color.set('#ffa245').multiplyScalar(n * .55); beamM.color.set('#fff0c8').multiplyScalar(n * .4); pools.visible = beam.visible = n > .01;
  const m = Math.floor(hour * 60); if (m !== clockWas) { clockWas = m; drawClock(hour); $('ct').textContent = String(m / 60 % 24 | 0).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0'); optTime(); }
}
const lightDir = new V3(0, 1, 0), SUNGAP = .04; let ext = 0; // metres between a thing and its shadow, along the light
function aimSun(x, y, z) {
  const want = y > 60 ? 430 : y > 14 ? 230 : 95; if (want !== ext) { ext = want; const c = sun.shadow.camera; c.left = c.bottom = -ext; c.right = c.top = ext; c.near = 10; c.far = 1700; c.updateProjectionMatrix(); sun.shadow.normalBias = ext / 300; sun.shadow.bias = -SUNGAP * ext / 95 / (c.far - c.near); }
  const s = ext * 2 / 2048 * 4; x = Math.round(x / s) * s; z = Math.round(z / s) * s; sun.target.position.set(x, 0, z); sun.position.copy(lightDir).multiplyScalar(850).add(sun.target.position); sun.target.updateMatrixWorld();
}


// ---------- player ----------
const me = { x: X(766), y: 0, z: Z(427) + 8.2, vy: 0, yaw: -1.42, pitch: .05, ground: true, fly: false, ride: 0, on: false, lock: false, cy: 1.7, bob: 0, third: false, zoom: 3.6, boom: 0, side: 0, face: 0, pose: { tilt: 0, amp: 0, air: 0, fly: 0, run: 0 }, vx: 0, vz: 0, safe: [X(766), Z(427) + 8.2] };
const keys = {}, stick = { x: 0, y: 0 }; let fade = false, edgeAt = 0;
const PLACES = M.places.map(([n, x, y, gx, gy, yaw]) => ({ n, yaw, lx: x, ly: y, x: X(yaw === undefined ? x : 180), z: Z(yaw === undefined ? y : 55), go: [X(gx), Z(gy)] }));
const say = s => { $('toast').textContent = s; $('toast').classList.add('on'); clearTimeout(say.t); say.t = setTimeout(() => $('toast').classList.remove('on'), 2800); };
const jumpTo = (f, keep) => { if (fade) return; fade = true; $('fade').classList.add('on'); setTimeout(() => { if (keep && me.act) endAct(); if (!keep || !me.car || me.pas) getOut(true); ragEnd(); f(); me.vy = me.vx = me.vz = 0; me.face = me.yaw + PI; me.boom = 0; me.cy = me.y + 1.68; $('fade').classList.remove('on'); fade = false; }, 380); };
const use = () => { // what E does here
  if (me.act || me.rag) return null; if (me.car) return { s: Math.abs(me.car.f) < 1.5 ? 'Get out' : 'Bail out', f: () => Math.abs(me.car.f) < 1.5 ? leaveCar() : bail(), now: true }; const dr = doorUse(); if (dr || room.on) return dr; if (plotY.on) return yardUse(); const r = ride(), take = r && { s: r.from === 'seat' ? 'Get in with ' + r.o.name : (r.from === 'left' || r.from === 'net' ? 'Drive this ' : 'Steal this ') + SPEC[r.V.k].n, f: () => enterCar(r), now: true }; if (r && r.g < 1.2) return take; if (lapNear()) return { s: 'Look at the lap times', f: lapOpen, now: true };
  const tw = (a, y, b) => { const p = new V3(TOWER[0] + a, y, TOWER[1] + b); return TOWER.ob.D ? p.applyMatrix4(TOWER.ob.D) : p; }, top = tw(0, 68, 0), foot = tw(0, 0, 14.5), to = (p, o) => Object.assign(me, { x: p.x, y: p.y, z: p.z }, o); if (!TOWER.ob.del && me.y > top.y - 8 && me.y < top.y + 8 && Math.hypot(me.x - top.x, me.z - top.z) < 15) return { s: 'Take the lift down', f: () => to(tw(0, 0, 16.5), { yaw: PI, pitch: 0 }) };
  if (!TOWER.ob.del && Math.abs(me.y - foot.y) < 3 && Math.hypot(me.x - foot.x, me.z - foot.z) < 5) return { s: 'Take the lift up', f: () => { to(tw(8.6, 68, -7.4), { yaw: -1, pitch: -.14, fly: false }); flyUI(); } };
  const ms = new V3(METRO[0], 0, METRO[1] + 3); if (METRO.ob.D) ms.applyMatrix4(METRO.ob.D); if (!METRO.ob.del && Math.abs(me.y - ms.y) < 3 && Math.hypot(me.x - ms.x, me.z - ms.z) < 7) return { s: 'Catch the metro', f: () => map(true), now: true };
  return take;
};
const doUse = () => { const u = me.on && use(); if (u) u.now ? u.f() : jumpTo(u.f); };
function hit(nx, nz) { // keep the player out of walls, cars and the river
  for (let pass = 0; pass < 2; pass++) for (const b of near(nx, nz)) { if (me.y >= b.y1 - .45 || me.y + 1.75 <= b.y0) continue; const p = pushOut(b, nx, nz, .38); if (p) [nx, nz] = p; }
  for (const V of [...loose, ...drv()]) if (V !== me.car && Math.abs(V.y - me.y) < 1.5) { const p = pushOut(boxOf(V), nx, nz, .36); if (p) [nx, nz] = p; }
  if (!me.fly) for (const o of mates) if (!o.car && !o.rag && Math.abs(o.y - me.y) < 1.5) { const dx = nx - o.x, dz = nz - o.z, r = Math.hypot(dx, dz); if (r < .5 && r > 1e-4) { nx = o.x + dx / r * .5; nz = o.z + dz / r * .5; } } // players can't stand inside each other
  { for (const c of carsAt(me.y)) { if ((nx - c.x) ** 2 + (nz - c.z) ** 2 > 40) continue; const p = pushOut({ x: c.x, z: c.z, w: c.len / 2, d: c.k === 2 ? 1.2 : sporty(c.k) ? 1 : .9, c: Math.cos(c.ry), s: Math.sin(c.ry) }, nx, nz, .35); if (p) [nx, nz] = p; } const ok = (x, z) => dry(x + .4, z) && dry(x - .4, z) && dry(x, z + .4) && dry(x, z - .4); if (me.y < 1.2 && !ok(nx, nz) && ok(me.x, me.z)) { if (ok(nx, me.z)) nz = me.z; else if (ok(me.x, nz)) nx = me.x; else { nx = me.x; nz = me.z; } } }
  return [nx, nz];
}
function walk(dt) {
  if (!me.fly) { const k = struckBy(); if (k) return knocked(k); }
  locking(dt); fight(dt);
  let f = (keys.KeyW || keys.ArrowUp ? 1 : 0) - (keys.KeyS || keys.ArrowDown ? 1 : 0) - stick.y, s = (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0) + stick.x; f += rideKeep(f, s); const L = Math.hypot(f, s); if (L > 1) { f /= L; s /= L; }
  const run = keys.ShiftLeft || keys.ShiftRight || Math.hypot(stick.x, stick.y) > .95, sp = me.fly ? (run ? 110 : 34) : lerp(run ? GAIT.run : GAIT.walk, run ? LOCK.quick : LOCK.step, lk.box) * Math.min(1, L / .9), hd = lk.p ? lockWay() + PI : me.yaw, sn = Math.sin(hd), cs = Math.cos(hd), k = 1 - Math.exp(-dt * (me.ground || me.fly ? 11 : 3));
  const mg = Math.min(1, L) || 1, wx = (-sn * f + cs * s) / mg * (me.fly ? sp * Math.min(1, L) : sp), wz = (-cs * f - sn * s) / mg * (me.fly ? sp * Math.min(1, L) : sp);
  if (me.fly || !me.ground) { me.vx = lerp(me.vx, wx, k); me.vz = lerp(me.vz, wz, k); }
  else { // on foot: push off, brake and corner only as hard as the feet allow
    const v0 = Math.hypot(me.vx, me.vz), ux = v0 > .05 ? me.vx / v0 : wx / (Math.hypot(wx, wz) || 1), uz = v0 > .05 ? me.vz / v0 : wz / (Math.hypot(wx, wz) || 1), dx = wx - me.vx, dz = wz - me.vz, along = dx * ux + dz * uz, side = dx * uz - dz * ux;
    const up = (run ? GAIT.runUp : GAIT.walkUp) * (1 - .5 * smooth(0, Math.max(sp, .5), v0)) + 1 + 9 * lk.box, a = clamp(along, -(GAIT.brake + 6 * lk.box) * dt, up * dt), b = clamp(side, -GAIT.grip * dt, GAIT.grip * dt); me.vx += ux * a + uz * b; me.vz += uz * a - ux * b;
  }
  if (fi.m || fi.slip || me.hurt && me.hurt.t < .26) { me.vx = fvx; me.vz = fvz; } // a punch plants your feet and carries you with it
  if (!Number.isFinite(me.vx) || !Number.isFinite(me.vz)) me.vx = me.vz = 0; // never let a bad sum freeze you in place
  if (me.fly) { const up = (keys.Space ? 1 : 0) - (keys.KeyC || keys.ControlLeft ? 1 : 0) + f * Math.sin(me.pitch) * 1.2; me.vy = lerp(me.vy, up * sp * .8, k); }
  const x0 = me.x, z0 = me.z, steps = Math.ceil(Math.hypot(me.vx, me.vz) * dt / .3) || 1; for (let i = 0; i < steps; i++) [me.x, me.z] = hit(me.x + me.vx * dt / steps, me.z + me.vz * dt / steps);
  if (!me.fly && me.ground && dt > 0) { const ax = (me.x - x0) / dt, az = (me.z - z0) / dt; if (Math.hypot(ax, az) < Math.hypot(me.vx, me.vz)) { me.vx = ax; me.vz = az; } } // walking into something stops you rather than leaving your legs striding on the spot
  const [ex, ez] = edge(me.x, me.z, 2); if (ex !== me.x || ez !== me.z) { me.x = ex; me.z = ez; if (T0 - edgeAt > 6) { edgeAt = T0; say('That\'s the edge of Riverview'); } }
  let g = dry(me.x, me.z) ? roadY(me.x, me.z) : -20; if (me.y < g - 2) g = -20; for (const b of near(me.x, me.z)) if (b.y1 <= me.y + .5 && b.y1 > g && pushOut(b, me.x, me.z, .15)) g = b.y1; g = Math.max(g, rampUp(me.x, me.z, me.y) || -20);
  if (!me.fly) me.vy -= 19 * dt; if (me.ground && me.vy <= 0 && me.y - g < .5 && !me.fly) me.y = g; else me.y += me.vy * dt;
  if (me.y <= g) { if (me.vy < -7) step(.5); if (me.vy < -14 && !me.fly) me.ragNext = { v: [me.vx * .8, 0, me.vz * .8], topple: [Math.sin(me.face) * 2.5, Math.cos(me.face) * 2.5] }; /* a long drop: your legs give way */ me.y = g; me.vy = Math.max(0, me.vy); me.ground = true; } else me.ground = me.y - g < .02; if (me.fly) me.y = clamp(me.y, Math.max(g, 0), 520);
  me.fallT = me.ground || me.fly || me.vy >= 0 ? 0 : (me.fallT || 0) + dt; if (me.fallT > FALL && me.y > 0 && !me.ragNext) { me.fallT = 0; const a = me.third ? me.face : me.yaw + PI; me.ragNext = { v: [me.vx, me.vy, me.vz], topple: [Math.sin(a) * 1.6, Math.cos(a) * 1.6], fall: [Math.cos(a), (Math.random() - .5) * .8, -Math.sin(a)] }; } // falling this long, you tumble
  if (me.ground && g > -1 && g < 1) me.safe = [me.x, me.z];
  if (me.y < -4 && !fade) { say('Back on dry land'); jumpTo(() => { [me.x, me.z] = me.safe; me.y = 0; }); }
  const v = Math.hypot(me.vx, me.vz); me.gait ||= {}; if (gait(me.gait, me.ground && !me.fly ? v : 0, dt, .87) && me.ground && !me.fly) step(me.gait.r > .5 ? .3 : .18);
  me.cy = lerp(me.cy, me.y + 1.68, 1 - Math.exp(-dt * (Math.abs(me.cy - me.y - 1.68) > 1 ? 60 : 18)));
  cam.position.set(me.x, me.cy + (calm || me.fly ? 0 : (me.gait.pel - me.gait.rest) * .5), me.z); cam.rotation.set(me.pitch, me.yaw, 0); if (me.third) follow(dt, v);
  me.shake = (me.shake || 0) * Math.exp(-dt * 9); if (!calm && me.shake > .004) for (const a of ['x', 'y', 'z']) cam.position[a] += (Math.random() - .5) * me.shake; fightEyes(); lockMark();
  const fov = fovNow(!calm ? 6 * smooth(3.5, 6, v) : 0); if (Math.abs(cam.fov - fov) > .05) { cam.fov = lerp(cam.fov, fov, 1 - Math.exp(-dt * 7)); lens(); }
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
const camBlocked = (x, y, z) => y < .3 || near(x, z).some(b => (b.w > .5 || b.d > .5) && y > b.y0 - .2 && y < b.y1 + .2 && pushOut(b, x, z, .3)) || cars.some(c => (c.k === 1 || c.k === 2) && y - (c.y || 0) < (c.k === 2 ? 4.7 : 2.5) && y > (c.y || 0) - .3 && Math.abs(c.x - x) < 7 && Math.abs(c.z - z) < 7 && pushOut({ x: c.x, z: c.z, w: c.len / 2, d: 1.2, c: Math.cos(c.ry), s: Math.sin(c.ry) }, x, z, .3));
const reach = (x, y, z, dx, dy, dz, far) => { let d = 0; while (d < far) { const n = Math.min(far, d + .12); if (camBlocked(x + dx * n, y + dy * n, z + dz * n)) return d; d = n; } return far; }; // how far the camera can back off before something is in the way
function follow(dt, v) {
  const e = k => 1 - Math.exp(-dt * k), sn = Math.sin(me.yaw), cs = Math.cos(me.yaw), sp = Math.sin(me.pitch), cp = Math.cos(me.pitch), y = me.cy + .06;
  const side = reach(me.x, y, me.z, cs, 0, -sn, .5); me.side = side < me.side ? side : lerp(me.side, side, e(5)); const x = me.x + cs * me.side, z = me.z - sn * me.side;
  const d = reach(x, y, z, sn * cp, -sp, cs * cp, me.zoom + (me.fly ? 2 : 0)); me.boom = d < me.boom ? d : lerp(me.boom, d, e(5));
  cam.position.set(x + sn * cp * me.boom, y - sp * me.boom, z + cs * cp * me.boom);
  if (fi.m) me.face = turn(me.face, fi.dir, e(26)); else if (fi.slip) me.face = turn(me.face, fi.slip.who && fi.slip.who === lk.p ? lockDir() : fi.slip.face, e(20)); else if (lk.box > .3 && lk.p) me.face = turn(me.face, lockDir(), e(16)); else if (v > .4) me.face = turn(me.face, Math.atan2(me.vx, me.vz), e(11));
  if (v > .15) { const c = Math.cos(me.face), s = Math.sin(me.face); lk.lx = lerp(lk.lx, (me.vx * c - me.vz * s) / v, e(12)); lk.lz = lerp(lk.lz, (me.vx * s + me.vz * c) / v, e(12)); }
  for (const k in me.pose) if (!Number.isFinite(me.pose[k])) me.pose[k] = 0; if (!Number.isFinite(v)) v = 0;
  const air = !me.ground && !me.fly, Gt = me.gait, run = Gt.r * Gt.amp, k = e(12), P = me.pose, acc = clamp(((v - (P.v ?? v)) / Math.max(dt, 1e-3)) * .02, -.12, .12); P.v = v;
  P.tilt = lerp(P.tilt, me.fly ? Math.min(1.25, v / 26) : run * .17 + Gt.amp * .03 + acc, e(6)); P.air = lerp(P.air, air ? 1 : 0, k); P.fly = lerp(P.fly, me.fly ? Math.min(1, v / 20) : 0, e(6)); P.run = lerp(P.run, run, k);
  hero.visible = me.boom > .75; hero.position.set(me.x, me.cy - 1.68 + .95, me.z); heroIn.position.y = -.95 + (Gt.pel - .88) * (1 - P.air) * (1 - P.fly); hero.rotation.set(P.tilt, me.face, 0);
  const th = legs.map((l, i) => { const f = Gt.legs[i], [a, b] = legIK(.43, .44, f.reach, Gt.pel - f.y), q = i ? 1 : -1, still = 1 - Math.max(P.air, P.fly); l.hip.rotation.set(-a * still - P.air * (i ? .75 : .1), 0, 0); l.knee.rotation.x = b * still + .06 + P.air * (i ? 1.1 : .5) + P.fly * .12; return a; });
  arms.forEach((a, i) => { const q = i ? 1 : -1; a.sh.rotation.set((th[i] - th[1 - i]) * lerp(.45, .6, Gt.r) * (1 - P.air) - P.air * .5 - P.fly * 2.7, 0, q * (.07 + P.air * .45)); a.el.rotation.x = -.15 - (run * 1.35 + Gt.amp * .15) * (1 - P.fly) - P.air * .3; });
  torso.rotation.y = (th[0] - th[1]) * .14; headG.rotation.set(-P.tilt * .75, clamp(Math.atan2(Math.sin(me.yaw + PI - me.face), Math.cos(me.yaw + PI - me.face)), -.9, .9) * (v > .4 ? .5 : .8), 0);
  fightSkin();
}
const person = (v = !me.third) => { me.third = v; me.boom = 0; me.side = 0; if (v) me.face = me.yaw + PI; else hero.visible = false; $('dot').hidden = v || !!me.car; if (me.car) { me.yaw = me.car.ry - PI / 2; me.pitch = v ? -.16 : -.04; } $('hud').classList.toggle('third', v); $('bview').textContent = v ? 'First person' : 'Third person'; };

// ---------- vehicles as real bodies: weight, spin, suspension and crashes ----------
const SPEC = [{ n: 'car', w: 1.66, h: 1.45, top: 38, acc: 9, m: 1, cg: .5, eye: [-.1, 1.2, .36] }, { n: 'van', w: 1.86, h: 2.2, top: 31, acc: 6.5, m: 1.7, cg: .7, eye: [.85, 1.8, .42] }, { n: 'bus', w: 2.4, h: 4.4, top: 22, acc: 4, m: 7, cg: 1.15, eye: [4.65, 2.2, .6] },
  { n: 'Ponce Jabber', top: 54, acc: 14, m: 1, grip: 1.56, turn: 2.28, eye: [-.02, 1.07, .34] }, { n: 'Jasmine Fable', top: 57, acc: 14.5, m: 1.1, grip: 1.56, turn: 2.28, eye: [-.02, .97, .3] }, { n: 'Kiji Ultra', top: 60, acc: 14, m: 1.1, grip: 1.5, turn: 2.28, eye: [-.12, 1.08, .35] }, // supercars
  { n: 'Merlin M1', top: 68, acc: 18, m: .9, grip: 1.74, turn: 2.28, eye: [.15, .99, 0] }, { n: 'Ragazzo F355', top: 76, acc: 22, m: .95, grip: 1.92, turn: 2.28, eye: [.1, 1, .33] },
  { n: 'Ragazzo F310', top: 94, acc: 33, m: .75, grip: 2.5, aero: .8, down: 40, turn: 2.4, eye: [-.1, .83, 0] }]; // the Formula 1 car. aero: how much more grip the wings give it at 60 metres a second; down: how hard they press it onto the road by then (gravity is 13) // hypercars, driven from the middle
SPEC.push({ ...SPEC[F1K], n: 'Johnsons FW18' }, ...['Graft Festival', 'Luton Vector', 'Luton Astro'].map(n => ({ ...SPEC[0], n }))); SPEC[0].n = 'Graft Convoy'; Object.assign(SPEC[1], { n: 'Graft Mover', w: KIND[1].w, h: KIND[1].h }); SPEC.push({ ...SPEC[1], n: 'Luton Double', w: KIND[VAN2].w, h: KIND[VAN2].h, m: 1.2, cg: .58, eye: [.12, 1.28, .36] }); /* the vans drive alike too, the small one being lighter */ for (const k of FAMILY) Object.assign(SPEC[k], { w: KIND[k].w, h: KIND[k].h, eye: [-.1, 1.16, .36] }); /* the everyday cars all drive alike */ // the second Formula 1 car drives exactly like the first
SPEC.forEach((S, k) => { if (sporty(k)) Object.assign(S, { w: KIND[k].w, h: KIND[k].h, cg: isF1(k) ? .28 : .4, fast: true }); });
const GRAV = 13, UP = new V3(0, 1, 0), v1 = new V3(), v2 = new V3(), v3 = new V3(), v4 = new V3(), v5 = new V3(), qt = new T.Quaternion(), qu = new T.Quaternion();
const boxOf = V => ({ x: V.x, z: V.z, w: V.len / 2, d: SPEC[V.k].w / 2, c: Math.cos(V.ry), s: Math.sin(V.ry) });
const gapTo = V => { const b = boxOf(V), dx = me.x - V.x, dz = me.z - V.z; return Math.hypot(Math.max(0, Math.abs(dx * b.c - dz * b.s) - b.w), Math.max(0, Math.abs(dx * b.s + dz * b.c) - b.d)); };
const left = [], loose = []; // vehicles the player has got out of, and ones knocked flying
const ride = () => { // the nearest vehicle within reach
  if (me.fly || me.car) return null; let best = 2.2, hitV = null; const look = (V, from) => { if (Math.abs(V.x - me.x) > 9 || Math.abs(V.z - me.z) > 9 || Math.abs((V.y || 0) - me.y) > 1) return; const g = gapTo(V); if (g < best) { best = g; hitV = { V, from, g }; } };
  for (const p of parked) if (!p.gone) look(p, 'parked'); for (const V of left) if (V.hp > 0) look(V, 'left'); for (const c of cars) if (c.v < 4) look(c, 'traffic'); for (const V of netV.values()) if (V.hp > 0 && V.v.length() < 1 && V.U.y > .5) look(V, 'net'); lifts(look); if (hitV?.from === 'seat') { hitV.o = mates.find(m => carOf(m) === hitV.V); hitV.i = freeSeat(hitV.V); } return hitV;
};
const axes = V => { V.F.set(1, 0, 0).applyQuaternion(V.q); V.U.set(0, 1, 0).applyQuaternion(V.q); V.R.set(0, 0, 1).applyQuaternion(V.q); if (Math.abs(V.F.y) < .95) V.ry = Math.atan2(-V.F.z, V.F.x); const c = SPEC[V.k].cg; V.x = V.p.x - V.U.x * c; V.y = V.p.y - V.U.y * c; V.z = V.p.z - V.U.z * c; };
const makeRide = (k, col, x, z, ry) => {
  const S = SPEC[k], g = new T.Group(), L = KIND[k].len, put = (geo, m, px, shade) => { const o = new T.Mesh(geo, m); o.position.x = px; o.castShadow = o.receiveShadow = !!shade; g.add(o); return o; }, body = put(KIND[k].g, paintOf(k, { color: C(col).clone() }), 0, true);
  const lights = [put(carL.geometry, clM, L / 2), put(carT.geometry, clM, -L / 2)], glow = put(beam.geometry, beamM, L / 2); let dash = null; lights.forEach((o, i) => { lampAt(tmp, k, L, !i); o.position.set(tmp.x, tmp.y, 0); o.scale.y = tmp.z || 1; o.scale.z = LAMPS[k]?.[4] || 1; if (OWNL[k]) { o.geometry = OWNL[k][i]; o.position.set(0, 0, 0); o.scale.set(1, 1, 1); } }); if (isF1(k)) for (const o of [...lights, glow]) o.scale.setScalar(0); // no headlights on a racing car
  if (k !== 2) {
    const b = new Batch(), [ex, ey, ez] = S.eye, f = isF1(k); if (f) b.box(ex + .3, ey - .23, 0, .1, .03, .03, '#17181b'); else b.box(ex + .86, ey - .37, 0, .5, .13, S.w - .22, '#23262b').box(ex - .1, ey - (k === 1 ? .62 : .245), 0, 1.6, .012, S.w - .2, '#2b2e34').box(ex + .62, ey - .27, ez, .06, .1, .34, '#15171a').box(ex + .585, ey - .25, ez - .07, .01, .06, .09, '#d8d4c4').box(ex + .585, ey - .25, ez + .07, .01, .06, .09, '#d8d4c4'); dash = put(b.build(), propMat, 0);
    const w = new Batch(); if (f) { w.box(0, -.05, 0, .2, .1, .025, '#1b1c20').box(0, .005, .014, .09, .035, .004, '#9fc27a'); for (const [x, y, c] of [[-.075, .02, '#d8321e'], [.075, .02, '#2f6fd0'], [-.075, -.03, '#f4c21d'], [.075, -.03, '#2e9a4a'], [0, -.03, '#f1f0ea']]) w.box(x, y, .014, .02, .02, .008, c); } /* the dials are on the wheel, as on the real one */ w.geo(new T.TorusGeometry(f ? .125 : .17, .017, 6, 20), null, '#111316').box(0, -.015, 0, .32, .03, .02, '#111316'); const s = new T.Mesh(w.build(), propMat), h = new T.Group(); h.position.set(ex + (f ? .31 : .5), ey - .21, ez); h.rotation.set(0, -PI / 2, 0); s.rotation.x = -.35; h.add(s); dash.add(h); dash.wheel = s; dash.visible = false;
  }
  scene.add(g); const i = S.m / 12 * 1.15, hh = S.h * .9;
  const V = { k, col, len: L, g, body, lights, glow, dash, b: null, hp: 100, st: 0, f: 0, slip: 0, stun: 0, bad: 0, still: 0, life: 0, wheels: 0, wet: 0, broken: [false, false], x, y: 0, z, ry, p: new V3(x, S.cg + roadY(x, z), z), v: new V3(), w: new V3(), q: new T.Quaternion().setFromAxisAngle(UP, ry), F: new V3(1, 0, 0), U: new V3(0, 1, 0), R: new V3(0, 0, 1), I: new V3(i * (hh * hh + S.w * S.w), i * (L * L + S.w * S.w), i * (L * L + hh * hh)), dryAt: [x, z] };
  axes(V); rides.add(V); return plateOn(V, anyReg(k));
};
const settle = V => { V.g.position.set(V.x, V.y, V.z); V.g.quaternion.copy(V.q); };
const floorAt = (x, z, y) => { // what is under this point: ground, ramp, roof, or nothing but river
  let g = y > -1 && dry(x, z) ? roadY(x, z) : -9; rampUp.on = null; const r = rampUp(x, z, y); if (r > 0 && r > g) g = r; for (const b of near(x, z)) if (b.y1 > g && b.y1 <= y + .45) { const dx = x - b.x, dz = z - b.z; if (Math.abs(dx * b.c - dz * b.s) <= b.w && Math.abs(dx * b.s + dz * b.c) <= b.d) { g = b.y1; rampUp.on = null; } } return g;
};
const upright = (V, x = V.x, z = V.z) => { V.q.setFromAxisAngle(UP, V.ry); V.p.set(x, Math.max(-STEP.drop, floorAt(x, z, V.y + .6)) + SPEC[V.k].cg + .02, z); V.v.set(0, 0, 0); V.w.set(0, 0, 0); V.bad = 0; V.wet = 0; axes(V); settle(V); };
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
  bits.forEach((b, i) => { if (b.t <= 0) return; b.t -= dt; b.vy -= 13 * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; if (b.y < .03 && b.vy < 0 && b.y > -.5 && b.y < .03 + roadY(b.x, b.z)) { b.y = .03 + roadY(b.x, b.z); b.vy *= -.35; b.vx *= .6; b.vz *= .6; } const s = b.t > 0 ? b.s : 0; bitI.setMatrixAt(i, M0.makeRotationY(b.r += dt * 9).scale(tmp.set(s * 1.6, s, s)).setPosition(b.x, b.y, b.z)); bitI.instanceMatrix.needsUpdate = true; });
  puffs.forEach((p, i) => { if (p.t <= 0) return; p.t -= dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; const u = 1 - Math.max(0, p.t) / p.T, s = p.t > 0 ? p.s * (.4 + u * 1.5) * Math.min(1, (1 - u) * 3) : 0; puffI.setMatrixAt(i, M0.makeRotationY(i + u).scale(tmp.set(s, s, s)).setPosition(p.x, p.y, p.z)); puffI.instanceMatrix.needsUpdate = true; });
  for (let i = flying.length; i--;) {
    const f = flying[i], o = f.o; f.t -= dt; if (f.t <= 0) { scene.remove(o); o.material.dispose(); flying.splice(i, 1); continue; } if (f.rest) continue; o.position.x += f.vx * dt; o.position.z += f.vz * dt;
    if (f.tall) { f.w += Math.sin(Math.max(.08, f.a)) * 4.5 * dt; f.a = Math.min(PI / 2 - .02, f.a + f.w * dt); f.vx *= Math.exp(-dt * 3); f.vz *= Math.exp(-dt * 3); if (f.a >= PI / 2 - .03) { thud(.3); f.rest = true; o.position.y = .12; } }
    else { f.vy -= 13 * dt; o.position.y += f.vy * dt; f.a += f.w * dt; if (o.position.y < .25 && f.vy < 0) { if (dry(o.position.x, o.position.z)) { o.position.y = .25; f.vy *= -.35; f.vx *= .55; f.vz *= .55; f.w *= .5; if (Math.abs(f.vy) < .6) { f.rest = true; f.a = Math.round(f.a / PI - .5) * PI + PI / 2; } } else if (o.position.y < -4) f.t = 0; } }
    o.quaternion.setFromAxisAngle(f.axis, f.a).multiply(f.q0);
  }
};
// --- turning parked, waiting and passing vehicles into loose bodies, and back again
const scrap = V => { rides.delete(V); scene.remove(V.g); V.body.material.dispose(); if (V.shape) V.body.geometry.dispose(); V.cabin?.geometry.dispose(); V.pilot?.geometry.dispose(); };
const eject = (V, e, d, s, o) => { // the driver gets out on the kerb side and legs it
  let p = peds[0], far = -1; for (const q of peds) { const r = farOff(q.x, q.z); if (r > far) { far = r; p = q; } } const [x, z] = loc(V.x, V.z, V.ry, 0, -SPEC[V.k].w / 2 - .6);
  Object.assign(p, { rag: null, y: 0, trail: null, e, d, s: clamp(s, 1, e.len - 1), side: 1, lat: 1, cross: false, wait: false, x, z, flee: 9, ry: Math.atan2(-Math.sin(V.ry), -Math.cos(V.ry)), mood: null, mull: null, foe: false, aid: null, low: 0, mem: null, mems: null, vs: null }); if (o) driverOut(p, V, o);
};
const park = V => { // a vehicle comes to rest and becomes part of the scenery
  const S = SPEC[V.k]; if (V.driver && V.U.y > .5) eject(V, V.driver.e, V.driver.d, V.driver.s, V.driver); V.driver = null; settle(V); V.v.set(0, 0, 0); V.w.set(0, 0, 0); V.f = V.still = V.life = 0; V.glow.visible = false; V.lights.forEach(o => o.visible = false); if (V.dash) V.dash.visible = false;
  const tipped = V.U.y < .5; V.b = solid(V.p.x, V.p.z, V.len, tipped ? Math.max(S.w, S.h) : S.w, tipped ? V.p.y + S.w / 2 : V.y + S.h, V.y - 1.5, V.ry); V.b.owner = V; left.push(V);
  if (left.length > 14) { const i = left.findIndex(o => Math.hypot(o.x - me.x, o.z - me.z) > 120); if (i >= 0) { const [o] = left.splice(i, 1); unsolid(o.b); scrap(o); } }
};
const letGo = V => { V.still = V.life = 0; loose.push(V); if (loose.length > 12) park(loose.splice(loose.findIndex(o => o !== V), 1)[0]); return V; };
const wake = b => { const o = b.owner; unsolid(b); if (o.g) { left.splice(left.indexOf(o), 1); o.b = null; return letGo(o); } net.woke(o); o.gone = true; vanish(o); if (!isF1(o.k) && Math.random() < .4) alarm(heardAt(o.x, o.z)); const V = makeRide(o.k, o.c, o.x, o.z, o.ry); V.uid = 'k' + parked.indexOf(o) + (o.turn ? '.' + o.turn : ''); plateOn(V, o.pn); V.lights.forEach(l => l.visible = false); V.glow.visible = false; V.wreck = true; return letGo(V); };
const relocate = c => { // the traffic car starts again in another street, and leaves this spot at once so it can't be hit twice
  if (c.a && c.e.one) { let e = c.e; if (!dropA(c, 180)) { e = airEdges.find(e => e.main && !e.lane && Math.hypot(e.p[0][0] - me.x, e.p[0][1] - me.z) > 400) || airEdges[0]; Object.assign(c, { e, d: 0, s: 40 + Math.random() * 300, v: 0, turn: null, idle: 0, ...CALM }); choose(c); } const q = laneAt(c.e, 0, c.s, 0); c.x = q[0]; c.z = q[1]; c.ry = ryOf(q[2], q[3]); airSet(c); regTo(c, anyReg(c.k, c.pn)); carI[c.k].setMatrixAt(c.i, M0.makeScale(0, 0, 0)); carI[c.k].instanceMatrix.needsUpdate = true; return; }
  let ok = false; for (let i = 0; i < 12 && !ok; i++) ok = drop(c, i < 8 ? 180 : 90);
  if (!ok) { const l = streets.filter(e => (c.k !== 2 || e.c === 1) && e.len - e.trim[0] - e.trim[1] > c.len + 4 && farOff(e.p[e.p.length >> 1][0], e.p[e.p.length >> 1][1]) > 150), e = l[Math.random() * l.length | 0]; Object.assign(c, { e, d: 0, s: e.len / 2, v: 4, turn: null, idle: 0, ...CALM }); choose(c); }
  const q = G.lane(c.e, c.d, c.s, c.e.off); c.x = q[0]; c.z = q[1]; c.ry = ryOf(q[2], q[3]); c.y = c.tilt = 0; regTo(c, anyReg(c.k, c.pn)); carI[c.k].setMatrixAt(c.i, M0.makeScale(0, 0, 0)); carI[c.k].instanceMatrix.needsUpdate = true;
};
const knock = (c, by) => { const V = plateOn(makeRide(c.k, c.col, c.x, c.z, c.ry), c.pn); if (c.y > .3) { V.y = c.y; upright(V); } V.v.copy(V.F).multiplyScalar(c.v); V.driver = c.e.one ? null : { e: c.e, d: c.d, s: c.s, who: driverOf(by), mine: !!driverOf(by) }; V.wreck = true; relocate(c); return letGo(V); };
const struck = (V, dv, pt, n) => { // what a knock of dv metres a second does
  V.still = 0; if (dv < 2.2) return; accident(V, dv); V.stun = Math.max(V.stun, Math.min(.9, dv * .07)); if (ownsDents(V)) { V.hp = Math.max(0, V.hp - Math.max(0, dv - 3.5) * 3.4); crumple(V, pt, n, clamp((dv - 2) * .028, .02, .42)); } bang(V, dv, pt); if (V === me.car && V.hp === 0 && !V.dead) { V.dead = true; say('She\'s had it, find another motor'); }
};
const bang = (V, dv, pt) => { // the noise, sparks and glass
  const mine = V === me.car, d = Math.hypot(V.x - me.x, V.z - me.z);
  if (T0 - (V.hitAt ?? -9) > .12) {
    V.hitAt = T0; if (d < 90) { const q = 1 / (1 + d * .06); const to = heardAt(pt.x, pt.z); thud(Math.min(1, dv / 14) * q, to); if (dv > 6) smash(Math.min(1, dv / 18) * q, to); } fling(pt.x, pt.y, pt.z, Math.min(26, dv * 1.6), ['#ffd27a', '#ffb13b', '#fff1c4'], 2 + dv * .45, .045, .5);
    if (dv > 6) { fling(pt.x, pt.y + .3, pt.z, Math.min(30, dv * 1.8), ['#bfe0ea', '#8fb4c2', '#2a2c30', V.col], 2 + dv * .35, .09, 1.5); for (let i = 0; i < 3; i++) puff(pt.x, pt.y, pt.z, '#c9c4ba', .28 + dv * .01); }
  }
  if (mine) { me.shake = Math.min(.5, Math.max(me.shake || 0, dv * .022)); }
};
const cp = new V3(), nn = new V3(), old = new V3();
const strike = (V, B, pt, n) => { const r = ramming(V, B), j = contact(V, B, pt, n, .16, .3); if (j) { if (r) rammed(r, j / SPEC[r.O.k].m, pt, r.O === V ? n : n.clone().negate()); struck(V, j / SPEC[V.k].m, pt, n); if (B) struck(B, j / SPEC[B.k].m, pt, n.clone().negate()); } };
const riding = (V, r) => { if (r.deck) { const d = deckAt(V.x, V.z, V.y); return !!d && V.y > d.h - .7; } const [u, w] = rampPart(r, V.x, V.z); return Math.abs(w) < r.w / 2 && u < r.l + V.len / 2 && V.y > r.h * Math.pow(clamp(u / r.l, 0, 1), 1.5) - .6; };
const railings = V => { let hit = 0; for (const r of rail) { const e = r.m.elements; if (!r.gone && r.o && Math.abs(e[12] - V.x) < 4.5 && Math.abs(e[14] - V.z) < 4.5) { r.gone = true; vanish(r); hit++; } } if (hit) { thud(.6); fling(V.x, 1, V.z, 16, '#26343f', 6, .12, 1.4); V.hp = Math.max(1, V.hp - 5); } };
const physics = (V, dt, drive) => { // returns true once it has gone under water
  const S = SPEC[V.k], B = S.cg, len = V.len, r = Math.min(S.w / 2, 1), rows = Math.max(2, Math.ceil((len - 2 * r) / (r * 1.3))), n = Math.max(Math.ceil(dt * 200), Math.ceil((V.v.length() + V.w.length() * len / 2) * dt / .25)), h = dt / n, kw = S.m * 170 / 4, cw = S.m * 12.5 / 4, sag = GRAV / 170;
  V.stun = Math.max(0, V.stun - dt); V.hand = !!drive?.hand; let wheels = 0;
  for (let i = 0; i < n; i++) {
    old.copy(V.p); V.v.y -= GRAV * h; wheels = 0; const dn = S.down ? S.down * Math.min(1, V.v.lengthSq() / 3600) : 0; if (dn) V.v.y -= dn * h;
    if (V.U.y > .25) for (const a of [-1, 1]) for (const b of [-1, 1]) { // a spring at each wheel
      v1.set(a * len * .31, -B, b * (S.w / 2 - .12)).applyQuaternion(V.q); const x = V.p.x + v1.x, y = V.p.y + v1.y, z = V.p.z + v1.z, g = floorAt(x, z, y), on = rampUp.on, pen = Math.min(dn ? .55 : .4, g + sag + dn / 170 - y); if (pen <= 0) continue; wheels++;
      nn.set(0, 1, 0); if (on) nn.set(-on.c * rampUp.slope, 1, on.s * rampUp.slope).normalize(); speedAt(V, v1, v2); const f = kw * pen - cw * v2.dot(nn); if (f > 0) push(V, v2.copy(v1), v3.copy(nn).multiplyScalar(f * h));
    }
    if (wheels > 1) { // tyres: drive, brake and grip
      const g = wheels / 4, f = V.v.dot(V.F), s = V.v.dot(V.R); let f1 = f, s1, yr = 0;
      if (drive) {
        const { go, steer, hand } = drive, a = Math.abs(f), alive = V.hp > 0 ? .55 + .45 * Math.min(1, V.hp / 60) : 0, gr = (S.grip || 1) * (1 + (S.aero || 0) * a / 60); V.st = lerp(V.st, steer, 1 - Math.exp(-h * (V.k === 2 ? 4 : 7))); s1 = s * Math.exp(-h * (hand ? 1.5 : V.stun > 0 ? 2.2 : 9 * gr) * g);
        if (go && f * go < -.4) f1 += go * 17 * gr * h * g; else if (go > 0) f1 += go * S.acc * alive * Math.max(0, 1 - f / (S.top * (.5 + alive / 2))) * h * g; else if (go < 0) f1 += go * S.acc * .7 * Math.min(1, alive * 2) * Math.max(0, 1 + f / (V.k === 2 ? 8 : S.top * .25)) * h * g; else f1 -= Math.sign(f) * Math.min(a, 1.6 * h);
        if (hand) f1 -= Math.sign(f1) * Math.min(Math.abs(f1), 8 * h * g);
        yr = V.st * Math.sign(f) * Math.min(a * .68 / (len * .62), 12.5 * gr / Math.max(a, 1), S.turn || 1.9) * (hand && a > 4 ? 1.5 : 1);
      } else { f1 -= Math.sign(f) * Math.min(Math.abs(f), 4.5 * h * g); s1 = s - Math.sign(s) * Math.min(Math.abs(s), 9 * h * g); }
      v1.copy(V.F).multiplyScalar((f1 - f) * S.m).addScaledVector(V.R, (s1 - s) * S.m); V.v.addScaledVector(v1, 1 / S.m); V.w.add(spin(V, v2.crossVectors(v3.copy(V.U).multiplyScalar(-B * .3), v1), v2)); // a touch of lean and dive
      V.w.addScaledVector(V.U, (yr - V.w.dot(V.U)) * Math.min(1, h * (V.stun > 0 ? 1.5 : drive ? 14 : 3) * g)); V.slip = Math.abs(s);
    } else if (!wheels && drive) { V.w.multiplyScalar(Math.exp(-h * .8)); V.w.addScaledVector(v1.crossVectors(V.U, UP), h * 5); V.slip = 0; } // ease level in the air
    if (S.down) { const up = V.U.y; v1.crossVectors(V.U, UP); if (up > -.2) { V.w.addScaledVector(v1, h * (up < .985 ? 90 : 0)); v2.copy(V.w).addScaledVector(V.U, -V.w.dot(V.U)); V.w.addScaledVector(v2, -(1 - Math.exp(-h * (up < .985 ? 12 : 3)))); } } /* the wings hold it level after a knock */ V.p.addScaledVector(V.v, h); const w = V.w.length(); if (w > 14) V.w.multiplyScalar(14 / w); qt.set(V.w.x * h / 2, V.w.y * h / 2, V.w.z * h / 2, 0).multiply(V.q); V.q.set(V.q.x + qt.x, V.q.y + qt.y, V.q.z + qt.z, V.q.w + qt.w).normalize(); axes(V);
    let lift = 0; for (const a of [-.48, .48]) for (const b of [-.46, .46]) for (const top of [0, 1]) { // the bodywork scraping the ground
      v1.set(a * len * (top && V.k !== 2 ? .6 : 1), (top ? S.h - .03 : .24) - B, b * S.w).applyQuaternion(V.q); cp.copy(V.p).add(v1); const g = floorAt(cp.x, cp.z, cp.y + .35), on = rampUp.on, d = g - cp.y; if (d <= 0 || d > 1.2) continue; lift = Math.max(lift, d); cp.y = g; nn.set(0, 1, 0); if (on) nn.set(-on.c * rampUp.slope, 1, on.s * rampUp.slope).normalize();
      const j = contact(V, null, cp, nn, on ? 0 : .12, on ? .04 : .5) / S.m; if (j > (on ? 9 : 3.2)) struck(V, j * (on ? .3 : .55), cp, UP); else if (V.v.length() > 5 && Math.random() < .05) fling(cp.x, g + .05, cp.z, 1, '#ffc35a', 3, .04, .4);
    }
    V.p.y += lift * .5;
    for (let j = 0; j <= rows; j++) { // walls, street furniture and other vehicles
      const o = -len / 2 + r + (len - 2 * r) * j / rows, half = S.h / 2 * Math.abs(V.U.y) + S.w / 2 * (1 - Math.abs(V.U.y)), here = () => { v1.set(o, S.h / 2 - B, 0).applyQuaternion(V.q); cp.copy(V.p).add(v1); }; here();
      const meet = (box, other, hitY, into, share) => { // push apart, then knock
        const p = pushOut(box, cp.x, cp.z, r); if (!p) return; const dx = p[0] - cp.x, dz = p[1] - cp.z, q = Math.hypot(dx, dz); if (q < 1e-6) return; const n = new V3(dx / q, 0, dz / q), O = other(into(n), n); if (O === false) return; const k = O ? share ?? SPEC[O.k].m / (SPEC[O.k].m + S.m) : 1;
        V.p.x += dx * k; V.p.z += dz * k; if (O) { O.p.x -= dx * (1 - k); O.p.z -= dz * (1 - k); axes(O); } strike(V, O, new V3(cp.x + dx * k - n.x * r, S.down ? Math.min(hitY, V.p.y) : O && SPEC[O.k].down ? Math.min(hitY, O.p.y) : hitY, cp.z + dz * k - n.z * r), n); axes(V); here();
      }, own = n => -(V.v.x * n.x + V.v.z * n.z);
      for (const b of [...near(cp.x, cp.z)]) { if (b.y1 < cp.y - half + .4 || b.y0 > cp.y + half - .1 || (b.ramp && riding(V, b.ramp))) continue; meet(b, (into, n) => { if (b.prop && into > 4.5 - S.m * .3) { snapOff(b, V.v.x, V.v.z); V.v.multiplyScalar(1 - .07 / S.m); struck(V, 3.4 / S.m, cp, n); return false; } return b.owner && into > 2.2 ? wake(b) : null; }, Math.min(cp.y, b.y1 - .05), own); }
      for (const c of cars) { if (Math.abs(c.x - cp.x) > 8 || Math.abs(c.z - cp.z) > 8 || Math.abs(V.y - (c.y || 0)) > SPEC[c.k].h - .3) continue; meet(boxOf(c), into => { if (net.guest) { if (V === me.car) net.bump(c, into); return null; } if (into > 2.6) return knock(c, V); c.v = 0; if (into > 1 && Math.random() < .3) honk(4, heardAt(c.x, c.z)); return null; }, cp.y, n => -((V.v.x - Math.cos(c.ry) * c.v) * n.x + (V.v.z + Math.sin(c.ry) * c.v) * n.z)); }
      for (const O of [...loose, ...drv().filter(o => o !== V)]) { if (O === V || Math.abs(O.x - cp.x) > 8 || Math.abs(O.z - cp.z) > 8 || Math.abs(O.p.y - cp.y) > (SPEC[O.k].h + S.h) / 2 - .2) continue; meet(boxOf(O), () => O, cp.y, own); }
    }
    // the river edge holds you at low speed; go fast enough and you are through the railings
    if (V.y < .6 && V.y > -.4) { let wet = 0; for (const a of [-.5, 0, .5]) for (const b of [-.5, .5]) { const q = loc(V.x, V.z, V.ry, a * len, b * S.w); if (!dry(q[0], q[1])) wet++; } if (wet && !V.wet) { if (Math.hypot(V.v.x, V.v.z) < 9) { V.p.copy(old); V.v.x *= -.25; V.v.z *= -.25; wet = 0; axes(V); } else railings(V); } V.wet = wet; if (!wet && wheels > 2) V.dryAt = [V.x, V.z]; } else V.wet = 6;
    const [ex, ez] = edge(V.p.x, V.p.z, 3); if (ex !== V.p.x || ez !== V.p.z) { if (ex !== V.p.x) V.v.x *= -.3; if (ez !== V.p.z) V.v.z *= -.3; V.p.x = ex; V.p.z = ez; axes(V); if (drive && T0 - edgeAt > 6) { edgeAt = T0; say('That\'s the edge of Riverview'); } }
  }
  V.wheels = wheels; V.f = V.v.dot(V.F); settle(V); if (V.hp < 45 && Math.random() < dt * (V.hp > 0 ? 7 : 12)) { const p = v1.set(len * (V.k === 2 ? -.42 : .36), S.h * .6 - B, 0).applyQuaternion(V.q).add(V.p); puff(p.x, p.y, p.z, V.hp > 20 ? '#d8d6d0' : '#4a4a4c', .24, 1.5, 1.7); }
  return V.y < -1.7;
};
const splash = V => { plop(1 / (1 + Math.hypot(V.x - me.x, V.z - me.z) * .03), heardAt(V.x, V.z)); fling(V.x, -1.5, V.z, 60, ['#dff2f8', '#9fd0e0', '#6db3cc'], 11, .16, 1.5); for (let i = 0; i < 8; i++) puff(V.x + (Math.random() - .5) * 4, -2, V.z + (Math.random() - .5) * 4, '#e6f4f8', .7, 4.5, 1.1); };
function wrecks(dt) {
  for (const V of [...loose]) {
    if (!loose.includes(V)) continue; const under = physics(V, dt, null); if (!loose.includes(V)) continue; const off = () => loose.splice(loose.indexOf(V), 1); if (under) { off(); splash(V); scrap(V); continue; }
    V.still = V.v.length() < .5 && V.w.length() < .4 ? V.still + dt : 0; V.life += dt; if (V.still > .7 || V.life > 25 || farOff(V.x, V.z) > 300) { off(); if (V.U.y > .97 && V.y < .3) upright(V); park(V); }
  }
  if (frames % 120 === 0) for (const V of [...left]) if (V.wreck && (V.down = (V.down || 0) + 2) && (farOff(V.x, V.z) > 160 || (V.down > 60 && farOff(V.x, V.z) > 50 && unseen(V.x, V.z))) && at(V.x, V.z) & DRIVE) { left.splice(left.indexOf(V), 1); unsolid(V.b); scrap(V); } // towed away
  f1Keep(dt); rubble(dt);
}
const getIn = ({ V, from, o, i }) => {
  if (from === 'seat') { sitDown(V, o, i); driveUI(); return; }
  let car; const n = SPEC[V.k].n;
  if (from === 'left') { car = V; unsolid(V.b); V.b = null; left.splice(left.indexOf(V), 1); upright(V); say('Back behind the wheel'); }
  else if (from === 'net') { car = V; netV.delete(V.uid); V.net = null; upright(V); say('Behind the wheel'); }
  else if (from === 'parked') { V.gone = true; unsolid(V.b); vanish(V); net.took(V); car = makeRide(V.k, V.c, V.x, V.z, V.ry); car.uid = 'k' + parked.indexOf(V) + (V.turn ? '.' + V.turn : ''); plateOn(car, V.pn); if (!isF1(V.k) && Math.random() < .35) { alarm(heardAt(V.x, V.z)); say(sporty(V.k) ? 'You\'ve nicked a ' + n + ', and the alarm\'s going!' : 'You\'ve set the alarm off!'); } else say('You\'ve nicked a ' + n); }
  else { const { e, d, s } = V; car = plateOn(makeRide(V.k, V.col, V.x, V.z, V.ry), V.pn); if (V.y > .3) { car.y = V.y; upright(car); } net.jack(V); if (!e.one) eject(V, e, d, s, { mine: true, jack: true }); relocate(V); honk(0); say(V.k === 2 ? 'You\'ve nicked a bus!' : '“Oi! That\'s my ' + n + '!”'); }
  car.wreck = car.twin = false; car._vb = null; me.car = car; Object.assign(me, { x: car.x, z: car.z, vx: 0, vy: 0, vz: 0, boom: 0, looked: -9, jump: null }); hero.visible = false; if (!me.third) { me.yaw = car.ry - PI / 2; me.pitch = -.04; } driveUI(); settle(car);
};
const getOut = force => {
  if (me.act) endAct(); const V = me.car; if (!V) return true; const moving = V.v.length() > 4; if (!force && moving) { say('Slow down first'); return false; }
  const w = SPEC[V.k].w / 2 + .6, l = V.len / 2 + .7; let spot;
  for (const [a, c] of [[0, w], [0, -w], [-l * .6, w], [-l * .6, -w], [l * .6, w], [l * .6, -w], [-l, 0], [l, 0], [0, w + 1], [0, -w - 1]]) { const [x, z] = loc(V.x, V.z, V.ry, a, me.pas ? c * seatSide(V, me.pas.i) : c), y = floorAt(x, z, V.y + .5); if (y > -1 && near(x, z).every(q => q.y0 > y + 1.7 || q.y1 <= y + .45 || !pushOut(q, x, z, .36)) && carsAt(y).every(o => Math.abs(o.x - x) > 7 || Math.abs(o.z - z) > 7 || !pushOut(boxOf(o), x, z, .36))) { spot = [x, z, y]; break; } }
  if (!spot && !force) { say('No room to get out here'); return false; } if (!spot) spot = [V.x, V.z, Math.max(0, V.y)];
  const pas = me.pas; me.car = me.pas = null; if (!pas) { if (moving || V.wheels < 3) letGo(V); else park(V); } V.dash && (V.dash.visible = false);
  Object.assign(me, { x: spot[0], z: spot[1], y: spot[2], vx: 0, vy: 0, vz: 0, cy: spot[2] + 1.68, boom: 0, side: 0, face: V.ry + PI / 2, ground: true }); if (Math.abs(spot[2]) < .2) me.safe = [spot[0], spot[1]]; driveUI(); engine(0, 0, 0); return true;
};
const driveUI = () => { const on = !!me.car && !me.act; $('hud').classList.toggle('driving', on); $('speed').hidden = !on; $('dot').hidden = on || me.third; $('jump').textContent = on ? 'Brake' : 'Jump'; $('jump').hidden = on && !!me.pas; repairUI(); if (!on) keys.Space = false; };
// ---------- getting in and out: a door that swings on its hinge, and a body posed through the opening ----------
const DOOR = (k, back) => { if (isF1(k)) return null; // you climb over the side
  // in car space: hinge (front) and back edge along the car, sill, waistline and roof heights, where the glass starts, and whether it lifts upward
  const S = SPEC[k], ex = S.eye[0];
  if (isCar(k)) return KIND[k].doors[back ? 1 : 0];
  if (isVan(k)) return KIND[k].doors[0];
  if (k === 2) return null; // the bus has a folding door at the front, so you just step up
  return KIND[k].doors[0];
};
const doors = new Set(), ease = u => { u = clamp(u, 0, 1); return u * u * (3 - 2 * u); };
const doorOf = (V, s) => {
  if (V.door && V.door.s === s && V.door.back === !!V.back) return V.door; const D = DOOR(V.k, V.back); if (!D) return null; if (V.door) { V.g.remove(V.door.p); V.g.remove(V.door.gap); doors.delete(V.door); }
  const hw = SPEC[V.k].w / 2, L = D.f - D.b, col = '#' + C(V.col).getHexString(), gl = D.gf - D.b, gx = (D.gf + D.b) / 2 - D.f, b = new Batch();
  b.box(-L / 2, D.y0, s * .03, L, D.belt - D.y0, .06, col).box(gx, D.top - .05, s * .03, gl, .05, .05, col).box(D.b - D.f + .03, D.belt, s * .03, .06, D.top - D.belt, .05, col).box(gx, D.belt, s * .03, gl - .04, D.top - D.belt - .05, .02, '#1c2a34');
  b.box(-L / 2, D.y0 + .05, -s * .002, L - .08, D.belt - D.y0 - .1, .012, '#3a3d44').box(D.b - D.f + .22, D.belt - .13, s * .068, .16, .035, .03, '#2a2c30'); // the inside trim and the handle
  const p = new T.Group(), m = new T.Mesh(b.build(), propMat); m.castShadow = true; p.add(m); p.position.set(D.f, 0, s * (hw + .005)); p.visible = false; V.g.add(p);
  const gb = new Batch(); gb.box((D.f + D.b) / 2, D.y0 + .02, s * (hw + .004), L - .05, D.belt - D.y0 - .03, .004, '#141619'); const gap = new T.Mesh(gb.build(), propMat); gap.visible = false; V.g.add(gap);
  return V.door = { p, gap, s, back: !!V.back, up: D.up, a: 0, to: 0, rate: 2.4 };
};
const doorTo = (V, s, to, rate = 2.4) => { const d = doorOf(V, s); if (d) { d.to = to; d.rate = rate; doors.add(d); } };
const moveDoors = dt => { for (const d of doors) { d.a += clamp(d.to - d.a, -d.rate * dt, d.rate * dt); const ang = ease(d.a) * 1.15; if (d.up) d.p.rotation.set(0, 0, -ang); else d.p.rotation.set(0, d.s * ang, 0); d.p.visible = d.gap.visible = d.a > .003; if (d.a === d.to) { doors.delete(d); if (!d.to) thud(-.3); } } };
const seatOf = (V, i = 0) => { const [ex, ey, ez] = SEATS[V.k][i]; return V.k === 2 ? [ex - .35, ey - .78, ez] : [ex - .28, ey - .74, ez]; };
const toW = (V, a, c, y = 0) => { const [x, z] = loc(V.x, V.z, V.ry, a, c); return [x, V.y + y, z]; };
const toL = (V, x, z) => { const dx = x - V.x, dz = z - V.z, c = Math.cos(V.ry), s = Math.sin(V.ry); return [dx * c - dz * s, dx * s + dz * c]; };
const faceW = (V, dx, dz) => { const c = Math.cos(V.ry), s = Math.sin(V.ry); return Math.atan2(dx * c + dz * s, -dx * s + dz * c); };
const clearAt = (x, z, y) => y > -1 && near(x, z).every(q => q.y0 > y + 1.7 || q.y1 <= y + .45 || !pushOut(q, x, z, .36)) && carsAt(y).every(o => Math.abs(o.x - x) > 7 || Math.abs(o.z - z) > 7 || !pushOut(boxOf(o), x, z, .36));
const standAt = (V, s, i) => V.k === 2 ? [3.7, s * (SPEC[2].w / 2 + .5)] : [(V.k === 1 && i > 1 ? seatOf(V)[0] : seatOf(V, i)[0]) + .05, s * (SPEC[V.k].w / 2 + .5)];
const posed = o => { // the figure placed by hand: hips, facing, lean, how far each leg has folded into a seat, legs lifted over the sill, arms reaching
  hero.position.set(o.h[0], o.h[1] + .07, o.h[2]); heroIn.position.y = -.95; hero.rotation.set(o.tilt, o.face, 0); const sit = (o.sit[0] + o.sit[1]) / 2;
  legs.forEach((l, i) => { const w = o.sit[i], k = o.lift[i]; l.hip.rotation.x = -1.4 * w - .55 * k; l.knee.rotation.x = .06 + .75 * w + 1.2 * k; });
  arms.forEach((a, i) => { const q = i ? 1 : -1, r = o.reach[i]; a.sh.rotation.set(-.8 * sit - r, 0, q * (.07 + .12 * r)); a.el.rotation.x = -.15 - .55 * sit + .1 * r; });
  torso.rotation.y = 0; headG.rotation.set(-o.tilt * .6, 0, 0);
};
const enterCar = r => { // walk to the driver's door, open it, get in, shut it
  if (me.act) return; const x0 = me.x, z0 = me.z, y0 = me.y, yaw = me.yaw, pitch = me.pitch, boom = me.boom; getIn(r); const V = me.car; if (!V) return; const i = me.pas?.i || 0; if (!i) V.back = false;
  const hw = SPEC[V.k].w / 2, st = seatOf(V, i), [la, lc] = toL(V, x0, z0), s = V.k === 2 ? -1 : i ? seatSide(V, i) : Math.abs(st[2]) < .1 && lc < 0 ? -1 : 1, Q = standAt(V, s, i), ends = V.len / 2 + .7, path = [];
  if (!(Math.sign(lc) === s && Math.abs(lc) > hw * .6)) { const e = Math.abs(la) > V.len / 2 ? Math.sign(la) * ends : V.k === 2 || Math.abs(la - ends) < Math.abs(la + ends) ? ends : -ends; if (Math.abs(la) <= V.len / 2 + .2) path.push([e, Math.sign(lc || 1) * (hw + .7)]); path.push([e, s * (hw + .7)]); }
  path.push(Q); Object.assign(me, { x: x0, z: z0, y: y0, yaw, pitch, boom, vx: 0, vz: 0, act: { kind: 'in', i, V, s, t: 0, path, gy: y0, sp: 0, all: 0, d0: boom } }); driveUI();
};
const leaveCar = () => { // open the door, swing out, stand, step clear and shut it
  const V = me.car; if (!V || me.act) return; if (V.v.length() > 1.5 || V.wheels < 3 || V.U.y < .8) return getOut();
  const pas = me.pas, i = pas?.i || 0; V.back = i > 1 && isCar(V.k); let pick = null; for (const s of V.k === 2 ? [-1, 1] : i ? [seatSide(V, i)] : [1, -1]) { const Q = standAt(V, s, i), [x, , z] = toW(V, Q[0], Q[1]), y = floorAt(x, z, V.y + .5); if (Math.abs(y - V.y) < .3 && clearAt(x, z, y)) { pick = { s, Q, y }; break; } }
  if (!pick) return getOut(); const { s, Q } = pick, hw = SPEC[V.k].w / 2, st = seatOf(V, i); let Q2 = [V.k === 2 ? 3.2 : Q[0] - .55, s * (hw + .95)]; { const [x, , z] = toW(V, Q2[0], Q2[1]); if (!clearAt(x, z, pick.y)) Q2 = Q; }
  me.car = me.pas = null; if (!pas) { settle(V); V.v.set(0, 0, 0); V.w.set(0, 0, 0); V.f = 0; } V.dash && (V.dash.visible = false); /* it only becomes solid once you are out, so the camera is not shut inside it */ driveUI(); engine(0, 0, 0); if (V.k !== 2) doorTo(V, s, 1, 2.6);
  const h = toW(V, st[0], st[2], st[1]); Object.assign(me, { act: { kind: 'out', pas: !!pas, i, V, s, t: 0, Q, Q2, gy: pick.y, d0: me.boom }, x: h[0], z: h[2], y: pick.y, vx: 0, vz: 0, vy: 0, ground: true, face: faceW(V, 1, 0), cy: h[1] + .8 });
};
const endAct = () => { // finish at once (a teleport, or the river)
  const A = me.act; if (!A) return; me.act = null; const d = A.V.door; if (d) { d.a = d.to = 0; doors.add(d); }
  if (A.kind === 'out' && !A.pas) park(A.V); if (A.kind === 'in') { hero.visible = false; Object.assign(me, { x: A.V.x, z: A.V.z, y: Math.max(0, A.V.y), boom: 0 }); } else { const [x, , z] = toW(A.V, A.Q2[0], A.Q2[1]); Object.assign(me, { x, z, y: A.gy, cy: A.gy + 1.68 }); }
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
  const A = me.act, V = A.V, s = A.s, st = seatOf(V, A.i), seat = toW(V, st[0], st[2], st[1]), e = k => 1 - Math.exp(-dt * k), arm = s > 0 ? 0 : 1, bus = V.k === 2;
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
    if (t >= T4 || (t > T2 && moving)) { done = true; if (!A.shut && !bus) doorTo(V, s, 0, 3.2); me.act = null; if (!A.pas) park(V); if (P) { me.x = P.h[0]; me.z = P.h[2]; me.face = P.face; } Object.assign(me, { y: A.gy, vx: 0, vz: 0, ground: true }); if (!A.gy) me.safe = [me.x, me.z]; }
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
  const low = R.ped ? .35 : 0; /* a car clears someone lying flat rather than ploughing them along */ for (const c of R.cars) if (Math.abs(c.x - p.x) < 7 && Math.abs(c.z - p.z) < 7) hitBy({ x: c.x, z: c.z, w: c.len / 2, d: c.k === 2 ? 1.2 : sporty(c.k) ? 1 : .9, c: Math.cos(c.ry), s: Math.sin(c.ry) }, (c.y || 0) + low, (c.y || 0) + SPEC[c.k].h, [Math.cos(c.ry) * c.v, -Math.sin(c.ry) * c.v]);
  for (const V of R.loose) if (Math.abs(V.x - p.x) < 7 && Math.abs(V.z - p.z) < 7) hitBy(boxOf(V), V.y + low, V.y + SPEC[V.k].h, [V.v.x, V.v.z]);
  const g = floorAt(p.x, p.z, p.y + .2); if (p.y - r < g + .003) { /* resting on it counts as touching, so the grip works every pass */ const vy = p.y - o.y; p.y = g + r; if (vy < 0) { o.y = p.y + vy * .05; if (!R.ped && i < 3 && vy < -5 * RH) me.shake = Math.max(me.shake || 0, Math.min(.22, -vy / RH * .012)); if (vy < -6 * RH && i < 3 && T0 - R.bang > .2) { R.bang = T0; const v = Math.min(1.2, -vy / RH / 18) - .3; R.ped ? thudFar(v, Math.hypot(p.x - cam.position.x, p.z - cam.position.z), heardAt(p.x, p.z)) : thud(v); } } const hx = p.x - o.x, hz = p.z - o.z, hs = Math.hypot(hx, hz), cut = RMU * RG * RH * RH / 3; if (hs <= cut) { o.x = p.x; o.z = p.z; } else { o.x = p.x - hx * (1 - cut / hs); o.z = p.z - hz * (1 - cut / hs); } if (hs < 3 * RH) { o.x = lerp(o.x, p.x, .04); o.z = lerp(o.z, p.z, .04); } } /* sliding friction: a body on tarmac slows steadily, and soon stops once it is going slowly */
  p.x = clamp(p.x, B0.x0 + 1, B0.x1 - 1); p.z = clamp(p.z, B0.z0 + 1, B0.z1 - 1);
};
const TUMBLE = { spin: 3.2, grip: .16, flail: 8 }; // a long fall: how fast you turn over (radians a second), how firmly, how fast the limbs thrash
const ragFlail = R => { // turning over in the air, arms and legs going everywhere
  const P = R.p, O = R.o, W = RAG.inv, c = pv0.set(0, 0, 0), v = pv1.set(0, 0, 0); let all = 0; for (let i = 0; i < P.length; i++) { const w = 1 / W[i]; all += w; c.addScaledVector(P[i], w); v.addScaledVector(P[i], w).addScaledVector(O[i], -w); } c.divideScalar(all); v.divideScalar(all);
  R.ph = (R.ph ?? Math.random() * 9) + RH * TUMBLE.flail; const on = Math.min(1, R.t * 2.5), s0 = TUMBLE.spin * RH * on; R.tw = R.tw || pv2.fromArray(R.fall).clone();
  const pull = (i, x, y, z, from, k) => { rv1.copy(P[from]).addScaledVector(rX, x).addScaledVector(rY, y).addScaledVector(rZ, z).sub(P[i]).multiplyScalar(k * on); P[i].add(rv1); const w = 1 / W[i] / all; for (let n = 0; n < P.length; n++) P[n].addScaledVector(rv1, -w); }; // pushing a limb pushes the rest of you the other way
  for (const s of [0, 1]) { const g = s ? 1 : -1, q = R.ph + s * 2.4, l = R.ph * .8 + s * PI; pull(5 + s, g * .2, .08 * Math.sin(q), .16 * Math.cos(q), 3 + s, .05); pull(7 + s, g * .34, .3 * Math.sin(q), .3 * Math.cos(q), 3 + s, .06); pull(11 + s, g * .08, -.34, .1 + .24 * Math.sin(l), 9 + s, .05); pull(13 + s, g * .12, -.62, -.12 + .3 * Math.sin(l - .7), 9 + s, .04); }
  for (let i = 0; i < P.length; i++) { rv1.subVectors(P[i], c); rv2.crossVectors(R.tw, rv1).multiplyScalar(s0).add(v); rv3.subVectors(P[i], O[i]); O[i].addScaledVector(rv2.sub(rv3), -TUMBLE.grip * on); }
};
const ragMuscle = R => { // reflexes: reach out to break the fall, cover your head while sliding, then go limp
  const P = R.p, O = R.o; ragFrame(P); if (R.fall && !R.down) { ragFlail(R); if (P[0].y - floorAt(P[0].x, P[0].z, P[0].y + .2) > 5) return; } const vx = (P[0].x - O[0].x) / RH, vy = (P[0].y - O[0].y) / RH, vz = (P[0].z - O[0].z) / RH, sp = Math.hypot(vx, vy, vz);
  const g = floorAt(P[0].x, P[0].z, P[0].y + .2), air = P[0].y - g > .45 && P[1].y - g > .45;
  if (!air && sp < 2) R.musc = Math.max(0, (R.musc ?? 1) - RH * 1.6); const m = R.musc ?? 1; if (m <= 0) return;
  for (const s of [0, 1]) { const sg = s ? 1 : -1, sh = P[3 + s], el = P[5 + s], hd = P[7 + s];
    if (air) { rv1.set(vx * .25, -1 + Math.min(0, vy * .05), vz * .25).addScaledVector(rZ, .6).normalize(); rv2.copy(sh).addScaledVector(rv1, .5).addScaledVector(rX, sg * .08); rv3.copy(sh).addScaledVector(rv1, .26).addScaledVector(rX, sg * .07); } // arms out towards the landing
    else { rv2.copy(P[2]).addScaledVector(rZ, .2).addScaledVector(rX, sg * .1).addScaledVector(rY, -.06); rv3.copy(sh).addScaledVector(rZ, .12).addScaledVector(rY, -.16).addScaledVector(rX, sg * .1); } // hands up round the head
    hd.addScaledVector(rv2.sub(hd).multiplyScalar(.12 * m), 1); el.addScaledVector(rv3.sub(el).multiplyScalar(.05 * m), 1); rv2.add(rv3).multiplyScalar(-1 / 12); for (const i of [0, 1, 15]) P[i].add(rv2); /* the trunk weighs four times a limb, three points of it */ }
  if (air) for (const s of [0, 1]) { const k = P[11 + s]; rv2.copy(P[9 + s]).addScaledVector(rY, -.36).addScaledVector(rZ, .16); k.addScaledVector(rv2.sub(k), .03 * m); } // knees tucked a little
};
const ragStep = (R, dt) => { // move every joint, then hold the skeleton together and out of the world
  const n = Math.max(1, Math.round(dt / RH)), P = R.p, O = R.o, W = RAG.inv, size = R.k || 1, by = V => Math.abs(V.x - P[0].x) < 11 && Math.abs(V.z - P[0].z) < 11; let fast = 0; R.cars = carsAt(Math.max(0, P[0].y - .5)).filter(by); R.loose = ((me.car || mates.length ? [...drv(), ...loose] : loose)).filter(by); const shoved = [...R.cars, ...R.loose].some(V => pushOut(boxOf(V), P[0].x, P[0].z, 1.4)), moving = () => { let e = 0; for (let i = 0; i < P.length; i++) e += P[i].distanceToSquared(O[i]) / W[i]; return e; }, height = () => { let e = 0; for (let i = 0; i < P.length; i++) e += P[i].y / W[i]; return e * 2 * RG * RH * RH; };
  for (let s = 0; s < n; s++) {
    let had = moving() + height();
    for (let i = 0; i < P.length; i++) { const p = P[i], o = O[i]; let vx = (p.x - o.x) * .998, vy = (p.y - o.y) * .998, vz = (p.z - o.z) * .998; const sp = Math.hypot(vx, vy, vz), cap = 32 * RH; if (sp > cap) { vx *= cap / sp; vy *= cap / sp; vz *= cap / sp; } o.copy(p); /* nothing in a tumble moves faster than this */ p.x += vx; p.y += vy - RG * RH * RH; p.z += vz; }
    const rise = () => { let a = 0, b = 0; for (let i = 0; i < P.length; i++) { a += (P[i].y - O[i].y) / W[i]; b += 1 / W[i]; } return a / b; }, was = Math.max(rise(), 1.2 * RH);
    const m0 = moving() + height(); ragMuscle(R); if (!R.down && Math.min(P[0].y, P[1].y) - floorAt(P[0].x, P[0].z, P[0].y + .2) < .5) R.down = true; if (!R.down) had += Math.max(0, moving() + height() - m0); // reflexes can add to a fall in the air, but not once they have landed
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
    const has = moving(), may = Math.max(0, had - height()); if (has > may && !shoved) { const k = Math.sqrt(may / has); for (let i = 0; i < P.length; i++) O[i].lerpVectors(P[i], O[i], k); } // speed and height together never grow just from holding the skeleton together; only a vehicle can add to them
  }
  for (let i = 0; i < P.length; i++) fast = Math.max(fast, P[i].distanceTo(O[i]) / RH); return fast;
};
// the player's skin: turn joint positions into the figure's pose
const QD = new V3(0, -1, 0), QU = new V3(0, 1, 0), qA = new T.Quaternion(), qB = new T.Quaternion(), mB = new T.Matrix4();
const aim = (g, parentQ, from, to, restDir) => { rv1.subVectors(to, from).normalize().applyQuaternion(qB.copy(parentQ).invert()); g.quaternion.setFromUnitVectors(restDir, rv1); return parentQ.clone().multiply(g.quaternion); };
const heroSkin = (P, B = HB) => { const { root: hero, heroIn, torso, headG, legs, arms } = B;
  ragFrame(P); mB.makeBasis(rX, rY, rZ); hero.quaternion.setFromRotationMatrix(mB); hero.position.copy(P[0]).addScaledVector(rY, .03); heroIn.position.y = -.95; torso.quaternion.identity(); const hq = hero.quaternion;
  legs.forEach((l, i) => aim(l.knee, aim(l.hip, hq, P[9 + i], P[11 + i], QD), P[11 + i], P[13 + i], QD));
  arms.forEach((a, i) => aim(a.el, aim(a.sh, hq, P[3 + i], P[5 + i], QD), P[5 + i], P[7 + i], QD)); aim(headG, hq, P[1], P[2], QU);
};
const heroRest = (B = HB, face = me.face) => { const { root: hero, heroIn, torso, headG, legs, arms } = B; for (const g of [torso, headG, ...legs.flatMap(l => [l.hip, l.knee]), ...arms.flatMap(a => [a.sh, a.el])]) g.rotation.set(0, 0, 0); hero.rotation.set(0, face, 0); heroIn.position.y = -.95; };
const heroJoints = (B = HB) => { const { root: hero, heroIn, torso, headG, legs, arms } = B; // where the figure's joints are right now
  hero.updateMatrixWorld(true); const at = (g, x, y, z) => g.localToWorld(new V3(x, y, z));
  return [at(torso, 0, .06, 0), at(torso, 0, .54, 0), at(headG, 0, .1, 0), at(arms[0].sh, 0, 0, 0), at(arms[1].sh, 0, 0, 0), at(arms[0].el, 0, 0, 0), at(arms[1].el, 0, 0, 0), at(arms[0].el, 0, -.28, 0), at(arms[1].el, 0, -.28, 0), at(legs[0].hip, 0, 0, 0), at(legs[1].hip, 0, 0, 0), at(legs[0].knee, 0, 0, 0), at(legs[1].knee, 0, 0, 0), at(legs[0].knee, 0, -.38, 0), at(legs[1].knee, 0, -.38, 0), at(torso, 0, .29, .12)];
};
const ragPose = (pose, x, y, z, fy, k = 1) => { const c = Math.cos(fy) * k, s = Math.sin(fy) * k; return pose.map(([a, b, d]) => new V3(x + a * c + d * s, y + b * k, z - a * s + d * c)); };
const FALL = 1.2; // seconds of falling before you go limp in the air
const ragStart = (o = {}) => { // o.v: velocity, o.legs/o.top: extra for the legs or upper body, o.topple: a stumble in this direction
  if (me.rag || me.car || me.act || me.fly) return; const fy = me.third ? me.face : me.yaw + PI, pts = me.third && hero.visible && Math.hypot(hero.position.x - me.x, hero.position.z - me.z) < .6 && Math.abs(hero.position.y - .95 - me.y) < 1 ? heroJoints() /* only if the figure is really where you are */ : ragPose(RAG.rest, me.x, me.y, me.z, fy), v = o.v || [0, 0, 0];
  const vel = pts.map((_, i) => { const k = RAG.legs.includes(i) ? o.legs ?? 1 : 1, u = RAG.top.includes(i) ? 1 : 0; return new V3(v[0] * k + (o.topple ? o.topple[0] * u : 0), v[1], v[2] * k + (o.topple ? o.topple[1] * u : 0)); });
  me.rag = ragMake(pts, vel); me.rag.fall = o.fall; me.rag.cp = new V3(me.x, me.cy, me.z); me.rag.boom = me.third ? me.boom : 0; Object.assign(me, { vx: 0, vz: 0, vy: 0 }); if (o.say) say(o.say);
};
const ragEnd = () => { const R = me.rag; if (!R) return; me.rag = null; heroRest(); if (!me.third) hero.visible = false; me.boom = R.boom; me.side = 0; };
function ragdoll(dt) {
  const R = me.rag, P = R.p, e = k => 1 - Math.exp(-dt * k); R.t += dt;
  if (R.up === undefined) {
    const fast = ragStep(R, dt); R.still = fast < .45 ? R.still + dt : 0;
    if (P[0].y < -1.2) { const p = P[0]; ragEnd(); Object.assign(me, { x: p.x, z: p.z, y: p.y, vy: -2, ground: false, cy: p.y + 1.68 }); return; } // into the river: swim for it as usual
    if ((R.still > .8 && R.t > .8) || (R.low = R.down ? (R.low || 0) + dt : 0) > 12 || R.t > 30 && P[0].y - R.o[0].y > -3 * RH) { // lie there a moment, then get up
      ragFrame(P); const face = rZ.y < 0, h = face ? rv1.subVectors(P[2], P[0]) : rv1.subVectors(P[0], P[2]), g = Math.max(floorAt(P[0].x, P[0].z, P[0].y + .3), -1);
      me.y = g; const [x, z] = hit(P[0].x, P[0].z); R.up = 0; R.from = P.map(p => p.clone()); R.fy = Math.atan2(h.x, h.z); R.at = [x, g, z];
    }
  } else {
    R.up += dt; const u = R.up / 1.4, [x, g, z] = R.at, A = ragPose(RAG.crouch, x, g, z, R.fy), B = ragPose(RAG.rest, x, g, z, R.fy), k1 = ease(u / .5), k2 = ease((u - .5) / .5);
    P.forEach((p, i) => p.copy(R.from[i]).lerp(A[i], k1).lerp(B[i], k2));
    if (u >= 1) { ragEnd(); Object.assign(me, { x, z, y: g, vx: 0, vz: 0, vy: 0, ground: true, face: R.fy, cy: g + 1.68 }); if (Math.abs(g) < .2) me.safe = [x, z]; return; }
  }
  heroSkin(P); me.x = P[0].x; me.z = P[0].z; me.y = Math.max(0, Math.min(me.y, P[0].y)); hero.visible = true;
  // the camera stays outside, looking at the body; in first person it comes back to your eyes as you stand
  const fp = !me.third, back = fp && R.up !== undefined ? ease((R.up - .7) / .7) : 0, pv = rv2.copy(P[0]).add(rv3.set(0, .5, 0)).lerp(rv3.copy(P[2]).add(rv1.set(0, .08, 0)), back);
  R.cp.lerp(pv, back > 0 ? 1 : e(10 + Math.max(0, R.o[0].y - P[0].y) / RH * 1.5)); /* keeps up with a long fall */ const sn = Math.sin(me.yaw), cs = Math.cos(me.yaw), sp = Math.sin(me.pitch), cq = Math.cos(me.pitch), want = Math.max(me.zoom, 3.2) * (1 - back);
  const d = reach(R.cp.x, R.cp.y, R.cp.z, sn * cq, -sp, cs * cq, want); R.boom = d < R.boom ? d : lerp(R.boom, d, e(4)); if (back > 0) R.boom = Math.min(R.boom, want);
  cam.position.set(R.cp.x + sn * cq * R.boom, R.cp.y - sp * R.boom, R.cp.z + cs * cq * R.boom); cam.rotation.set(me.pitch, me.yaw, 0); hero.visible = R.boom > .6; me.shake = (me.shake || 0) * Math.exp(-dt * 6); if (!calm && me.shake > .005) for (const k of ['x', 'y', 'z']) cam.position[k] += (Math.random() - .5) * me.shake; /* a hard landing jolts the view */
  if (R.up !== undefined && fp && R.up > 1.35) hero.visible = false;
}
const itsMe = () => me, struckBy = (me = itsMe()) => { // a vehicle moving into you knocks you flying
  for (const c of carsAt(me.y)) { if (c.v < 4 || Math.abs(c.x - me.x) > 8 || Math.abs(c.z - me.z) > 8) continue; if (pushOut({ x: c.x, z: c.z, w: c.len / 2, d: c.k === 2 ? 1.2 : sporty(c.k) ? 1 : .9, c: Math.cos(c.ry), s: Math.sin(c.ry) }, me.x, me.z, .42)) return [Math.cos(c.ry) * c.v, -Math.sin(c.ry) * c.v]; }
  for (const V of [...loose, ...drv()]) { const sp = Math.hypot(V.v.x, V.v.z); if (sp < 4 || Math.abs(V.y - me.y) > 1.5 || Math.abs(V.x - me.x) > 9 || Math.abs(V.z - me.z) > 9) continue; if (pushOut(boxOf(V), me.x, me.z, .42)) return [V.v.x, V.v.z]; } return null;
};
const knocked = v => { const s = Math.hypot(v[0], v[1]); ragStart({ v: [v[0], 1.3 + s * .06, v[1]], legs: 1.35, say: s > 12 ? 'Ouch!' : '' }); };
const bail = () => { // throw yourself out of a moving vehicle
  const V = me.car; if (!V) return; const vel = V.v.clone(); if (!getOut(true)) return; const dx = me.x - V.x, dz = me.z - V.z, d = Math.hypot(dx, dz) || 1;
  me.third || (me.face = me.yaw + PI); ragStart({ v: [vel.x * .9 + dx / d * 1.6, 1, vel.z * .9 + dz / d * 1.6], legs: 1 });
};
// ---------- the same ragdoll for everyone else: people are drawn as instanced parts, so their skin writes matrices instead of turning groups ----------
const PED = { knock: 4, react: [.15, .75], leap: 7, lie: [1.2, 3.6], rise: 1.7 }; // speed that knocks you off your feet, seconds to notice a car, how fast they can jump aside, how long they lie there, how long getting up takes
const pq0 = new T.Quaternion(), pq1 = new T.Quaternion(), pq2 = new T.Quaternion(), pv0 = new V3(), pv1 = new V3(), pv2 = new V3(), pvS = new V3();
const pedBase = p => { const g = p.g; M0.makeRotationY(p.ry).scale(tmp.set(p.h, p.h, p.h)).setPosition(p.x, (p.y || roadY(p.x, p.z)) + (g.pel - .86) * p.h, p.z); if (g.r > .3) M0.multiply(M1.makeRotationX(g.r * g.amp * .14)); if (p.hurt) { const h = p.hurt, a = rock(h) * .42, c = Math.cos(p.ry), s = Math.sin(p.ry), x = h.dx * c - h.dz * s, z = h.dx * s + h.dz * c; p.nod = z; M0.multiply(M1.makeRotationAxis(tmp.set(z, 0, -x).normalize(), a)); } return M0; };
const pedJoints = p => { // where a walking person's joints are right now
  const m = pedBase(p).clone(), at = (x, y, z, k = m) => new V3(x, y, z).applyMatrix4(k), P = [[0, .92, 0], [0, 1.4, 0], [0, 1.66, 0]].map(q => at(...q)), th = pedLegs(p); P[15] = at(0, 1.15, .12);
  for (const s of [0, 1]) { const g = s ? 1 : -1, A = m.clone().multiply(M1.makeRotationX((th[s][0] - th[1 - s][0]) * .45 - (p.hurt ? rock(p.hurt) * 1.5 : 0)).setPosition(g * .27, 1.41, 0)), L = m.clone().multiply(M1.makeRotationZ(th[s][2]).setPosition(g * .09, .86, 0)).multiply(M1.makeRotationX(-th[s][0])); P[3 + s] = at(0, 0, 0, A); P[5 + s] = at(0, -.28, 0, A); P[7 + s] = at(0, -.55, 0, A); P[9 + s] = at(0, 0, 0, L); P[11 + s] = at(0, -.43, 0, L); L.multiply(M1.makeRotationX(th[s][1]).setPosition(0, -.43, 0)); P[13 + s] = at(0, -.38, 0, L); if (p.br?.st > .4 && p.br.j) for (const n of [0, 1, 2]) P[3 + n * 2 + s].copy(p.br.j[s][n]); }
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
  for (const V of (me.car || mates.length ? [...drv(), ...loose] : loose)) if (Math.abs(V.x - p.x) < 9 && Math.abs(V.z - p.z) < 9 && Math.abs(V.y - (p.y || 0)) < 1.3) { const v = hit(boxOf(V), V.v.x, V.v.z); if (v) { v.by = V; return v; } }
  for (const c of cars) if (!(c.y > 2) && c.v >= PED.knock && Math.abs(c.x - p.x) < 9 && Math.abs(c.z - p.z) < 9 && !(p.y > 1)) { const v = hit(boxOf(c), Math.cos(c.ry) * c.v, -Math.sin(c.ry) * c.v); if (v) { v.car = c; return v; } } return null;
};
const thudFar = (v, d, to) => { const g = (2 + v * 5) / (1 + d * .12); if (g > .15) thud((g - 2) / 5, to); }; // a thud that fades with distance
const pedFall = (p, v) => { // same launch as yours: swept off at the legs
  const s = Math.hypot(v[0], v[1]), pts = p.rag ? p.rag.p.map(q => q.clone()) : pedJoints(p), up = v.up ?? 1.3 + s * .06; p.hurt = null; p.rag = ragMake(pts, pts.map((_, i) => { const k = RAG.legs.includes(i) ? v.legs ?? 1.35 : RAG.top.includes(i) ? v.top ?? 1 : 1; return new V3(v[0] * k, up, v[1] * k); }));
  Object.assign(p.rag, { ped: true, k: p.h, lie: PED.lie[0] + Math.random() * (PED.lie[1] - PED.lie[0]) }); p.flee = p.sp = p.va = 0; p.alarm = p.mood = p.mull = null; thudFar(Math.min(1, s / 18), Math.hypot(p.x - cam.position.x, p.z - cam.position.z), heardAt(p.x, p.z));
  if (v.by) { v.by.v.multiplyScalar(1 - .05 / SPEC[v.by.k].m); if (v.by === me.car) me.shake = Math.max(me.shake || 0, Math.min(.2, s * .01)); }
};
const pedRag = (p, i, dt) => { // tumble, lie there, get up and carry on
  let R = p.rag, P = R.p; R.t += dt; const back = () => { p.rag = null; dropPed(p, 130); p.y = p.va = p.sp = 0; };
  if (farOff(p.x, p.z) > 300) { back(); return false; }
  if (R.up !== undefined) { const v = pedHit(p); if (v) { pedFall(p, v); R = p.rag; P = R.p; } } // knocked down again
  if (R.up === undefined) {
    const stir = !R.rest || ((me.car || mates.length ? [...drv(), ...loose] : loose)).concat(cars).some(V => Math.abs(V.x - p.x) < 6 && Math.abs(V.z - p.z) < 6 && (V.v.lengthSq ? V.v.lengthSq() : V.v * V.v) > .3); // once settled, only a vehicle nearby needs the physics again
    if (stir) { const fast = ragStep(R, dt); R.still = fast < .45 ? R.still + dt : 0; R.rest = R.still > .5; } else R.still += dt;
    if (P[0].y < -2.6) { if (!R.wet) { R.wet = true; const d = Math.hypot(p.x - cam.position.x, p.z - cam.position.z); if (d < 120) { plop(.5 / (1 + d * .05), heardAt(P[0].x, P[0].z)); fling(P[0].x, -2.9, P[0].z, 16, ['#dff2f8', '#9fd0e0'], 5, .1, 1); } } if (P[0].y < -5) { back(); return false; } } // into the river, and turns up somewhere else in town
    p.x = P[0].x; p.z = P[0].z; p.y = Math.max(0, P[0].y - .3);
    const most = Math.max(12, R.lie + 4); if (R.still > R.lie || R.t > most) {
      const g = floorAt(p.x, p.z, P[0].y + .3); if (g > 2.5 || g < -1) { if (R.t > most && unseen(p.x, p.z)) { back(); return false; } } // stuck on a roof: stay there until nobody is looking
      else { let x = p.x, z = p.z; for (let n = 0; n < 3; n++) for (const b of near(x, z)) if (b.y1 > g + .4 && b.y0 < g + 1.6) { const q = pushOut(b, x, z, .3); if (q) [x, z] = q; }
        if (R.t > 8) for (const V of [...drv(), ...loose, ...carsAt(p.y)]) if (Math.abs(V.x - x) < 9 && Math.abs(V.z - z) < 9) { const q = pushOut(boxOf(V), x, z, .55); if (q) [x, z] = q; } // a car has stopped on top of them: crawl out from under it
        if (Math.hypot(x - p.x, z - p.z) < 2.5 && [...drv(), ...loose, ...carsAt(p.y)].every(V => Math.abs(V.x - x) > 9 || Math.abs(V.z - z) > 9 || !pushOut(boxOf(V), x, z, .5))) { // nobody stands up through a car
          ragFrame(P); const h = rZ.y < 0 ? pv1.subVectors(P[2], P[0]) : pv1.subVectors(P[0], P[2]); R.up = 0; R.from = P.map(q => q.clone()); R.fy = Math.atan2(h.x, h.z); R.at = [x, g, z]; } }
    }
  } else {
    R.up += dt; const u = R.up / PED.rise, [x, g, z] = R.at, A = ragPose(RAG.crouch, x, g, z, R.fy, p.h), B = ragPose(RAG.rest, x, g, z, R.fy, p.h), k1 = ease(u / .5), k2 = ease((u - .5) / .5); P.forEach((q, n) => q.copy(R.from[n]).lerp(A[n], k1).lerp(B[n], k2)); p.x = P[0].x; p.z = P[0].z; p.y = g;
    if (u >= 1) { Object.assign(p, { rag: null, x, z, y: g, ry: R.fy, sp: 0, va: 0, vy: 0, chk: 0, ox: undefined, jam: 0, g: {} }); if (p.foe) Object.assign(p.br, { m: null, st: 0, seen: T0, stuck: 0, next: T0 + .3 + Math.random() * .6 }); else if (T0 - (p.hitAt ?? -99) < 45) scare(p, 6 + Math.random() * 4); return false; }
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
  carCam(V, v, r0, dt, K.eye);
}
function carCam(V, v, r0, dt, eye) { // the view from a seat, or from behind the car
  const K = SPEC[V.k], e = k => 1 - Math.exp(-dt * k); me.shake = (me.shake || 0) * Math.exp(-dt * 6); const idle = T0 - (me.looked ?? -9) > (me.pas ? 5 : 1.1), back = V.ry - PI / 2; hero.visible = false;
  if (!me.third) { me.yaw += Math.atan2(Math.sin(V.ry - r0), Math.cos(V.ry - r0)); if (idle && v > 1) { me.yaw = turn(me.yaw, back, e(3)); me.pitch = lerp(me.pitch, -.04, e(2)); } const [ex, ey, ez] = eye; cam.position.set(ex, ey - K.cg, ez).applyQuaternion(V.q).add(V.p); cam.rotation.set(me.pitch, me.yaw, 0); cam.quaternion.premultiply(qt.copy(V.q).multiply(qu.setFromAxisAngle(UP, -V.ry))); }
  else {
    if (idle && v > 1) { const rev = V.f < -2 && V.stun <= 0; me.yaw = turn(me.yaw, rev ? back + PI : back, e(rev ? 1.6 : V.wheels ? 3.2 : 1)); me.pitch = lerp(me.pitch, -.16, e(2)); }
    const sn = Math.sin(me.yaw), cs = Math.cos(me.yaw), sp = Math.sin(me.pitch), cq = Math.cos(me.pitch); V.camY = lerp(V.camY ?? V.y, V.y, e(9)); const y = Math.max(.4, V.camY + K.h + .55), d = reach(V.x, y, V.z, sn * cq, -sp, cs * cq, (V.len * .9 + 2.6) * (cam.aspect < 1 ? 1.4 : 1) * me.zoom / 3.6); me.boom = d < me.boom ? d : lerp(me.boom, d, e(5));
    cam.position.set(V.x + sn * cq * me.boom, y - sp * me.boom, V.z + cs * cq * me.boom); cam.rotation.set(me.pitch, me.yaw, 0);
  }
  if (!calm && me.shake > .005) for (const a of ['x', 'y', 'z']) cam.position[a] += (Math.random() - .5) * me.shake;
  const fov = fovNow(calm ? 0 : Math.min(sporty(V.k) ? 24 : 15, v * .45)); if (Math.abs(cam.fov - fov) > .05) { cam.fov = lerp(cam.fov, fov, e(4)); lens(); }
  if (frames % 4 === 0) { $('mph').textContent = Math.round(V.v.length() * 2.237); $('hp').style.width = V.hp + '%'; $('hp').style.background = V.hp > 45 ? '' : '#c9222a'; repairUI(); }
}
// people leap out of the way of anything on the loose
const dodge = (p, dt) => {
  for (const V of (me.car || mates.length ? [...drv(), ...loose] : loose)) {
    const rx = p.x - V.x, rz = p.z - V.z; if (Math.abs(rx) > 95 || Math.abs(rz) > 95 || V.y > 2.2) continue; const v = Math.hypot(V.v.x, V.v.z), b = boxOf(V); if (V.U.y < .8) b.d = Math.max(b.d, SPEC[V.k].h * .7);
    if (v > 2) { const fx = V.v.x / v, fz = V.v.z / v, u = rx * fx + rz * fz, w = rz * fx - rx * fz, wide = Math.abs(V.f) > v * .9 && V.U.y > .8 ? b.d : V.len / 2; if (u > -V.len / 2 && u < V.len / 2 + v * 1.1 + 1 && Math.abs(w) < wide + 1.2) { if (!p.alarm || T0 - p.alarm.seen > 1.5) p.alarm = { at: T0 + (p.flee > 0 ? .1 : PED.react[0] + Math.random() * (PED.react[1] - PED.react[0])) }; p.alarm.seen = T0; const s = w >= 0 ? 1 : -1; const run = clamp((wide + 1.2 - Math.abs(w)) / Math.max(.05, (u - V.len / 2) / v) * 1.5, 4.5, PED.leap); if (T0 >= p.alarm.at) { /* it takes a moment to notice */ p.x -= fz * s * run * dt; p.z += fx * s * run * dt; p.ry = Math.atan2(-fz * s, fx * s); p.walk = 1; p.ph += dt * 14; p.flee = Math.max(p.flee || 0, 2); } } }
    const q = pushOut(b, p.x, p.z, .35); if (q) { p.x = q[0]; p.z = q[1]; p.flee = 2; }
  }
};
// ---------- lock on: hold right click and the camera keeps someone in view; if they're fighting you, you circle them with your guard up ----------
const LOCK = { ride: 9, near: 12, far: 16, blind: 1.2, step: 2.1, quick: 3, flick: 70 }; // metres to catch a vehicle (0: never), to catch and to lose someone, seconds they may be out of sight, circling speeds, how far the mouse goes to swap to the next person
const lk = { on: null, p: null, had: false, t: 0, blind: 0, look: 0, box: 0, lx: 0, lz: 1, flick: 0, swapAt: -9 }; // on: what is holding it ('mouse' or 'touch'), p: who, box: 0 walking to 1 circling, lx/lz: which way you are moving, to your left and ahead
const lockAt = p => p.rag ? p.rag.p[0] : p, lockDir = (p = lk.p) => { const q = lockAt(p); return Math.atan2(q.x - me.x, q.z - me.z); }, lockFar = p => { if (p.ride) return rideNear(p.ride).far; const q = lockAt(p); return Math.hypot(q.x - me.x, q.z - me.z); }, off = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b));
const inView = p => { const q = lockAt(p), d = lockFar(p), n = Math.ceil(d / .4), y = me.y + 1.5; for (let i = 1; i < n; i++) { const x = lerp(me.x, q.x, i / n), z = lerp(me.z, q.z, i / n); if (near(x, z).some(b => b !== p.ride?.b && (b.w > .5 || b.d > .5) && b.y0 < y && b.y1 > y && pushOut(b, x, z, 0))) return false; } return true; }; // lamp posts don't count
const sparring = (p = lk.p) => !!p && (p.mate ? T0 - (p.sparAt ?? -99) < 4 : onMe(p) || rival(p) === me && T0 - (p.hitAt ?? -99) < 2.5 && !(p.flee > 0));
const lockable = p => p !== lk.p && !(p.ride && p.ride === lk.p?.ride) && lockFar(p) < (p.ride ? LOCK.ride : LOCK.near) && Math.abs((p.y || 0) - me.y) < 3;
const whom = (score, also = () => true, kind) => { const F = kind === 'ride' ? [] : folk().filter(lockable), busy = F.some(p => onMe(p) || p.mate && sparring(p)); return (kind === 'folk' || busy ? F : [...F, ...ridesBy().filter(lockable)]).filter(also).map(p => [score(p), p]).filter(q => q[0] < 99).sort((a, b) => a[0] - b[0]).slice(0, 8).find(q => inView(q[1]))?.[1]; }; // vehicles only count while nobody is fighting you
const ahead = p => p.ride ? (a => a > 1 ? 99 : a * 2.2 + lockFar(p) * .25 + .5)(rideOff(p)) : Math.abs(off(lockDir(p), me.yaw + PI)) * 2.2 + lockFar(p) * .25 + (p.rag ? 2 : 0) + (p.mate && !sparring(p) ? 1.5 : 0) - (onMe(p) || p.mate && sparring(p) ? 3 : 0); // whoever you're looking at, and first of all anyone fighting you
const lockTo = p => { lk.p = p || null; lk.t = lk.blind = lk.flick = 0; lk.spar = false; if (p) lk.had = true; };
const lockHold = how => { if (how === lk.on || how && (!me.on || ed.on || me.car || me.act || me.fly)) return; lk.on = how; lk.had = false; lockTo(null); if (how) { lockTo(whom(ahead)); if (how === 'touch' && !lk.p) { lk.on = null; say('Nothing near enough'); } } $('block').setAttribute('aria-pressed', lk.on === 'touch'); };
const lockLook = dx => { if (T0 - lk.swapAt < .35) return; lk.flick += dx; if (Math.abs(lk.flick) < LOCK.flick) return; const s = Math.sign(lk.flick), a = lockDir(); lk.flick = 0; const p = whom(p => -s * off(lockDir(p), a), p => { const o = -s * off(lockDir(p), a); return o > .04 && o < 1.7; }, lk.p.ride ? 'ride' : 'folk'); if (p) { lockTo(p); lk.swapAt = T0; } }; // a flick of the mouse moves on to the next person that way
const locking = dt => { // called on foot, before you are moved
  if (lk.on && me.fly) lockHold(null); let p = lk.p; lk.flick *= Math.exp(-dt * 5);
  if (p) {
    if ((lk.look -= dt) < 0) { lk.look = .2; lk.seen = inView(p); } lk.blind = lk.seen ? 0 : lk.blind + dt;
    if (p.car || p.gone || p.ride && !rideHere(p.ride) || lockFar(p) > LOCK.far || lk.blind > LOCK.blind || Math.abs((p.y || 0) - me.y) > 5) { lockTo(null); if (lk.on === 'touch') lockHold(null); } // they got away
    else if (p.ride && peds.some(onMe)) { const q = whom(ahead, onMe, 'folk'); if (q) lockTo(q); } // never mind the car, someone's after you
    else if (lk.spar && (p.rag || !sparring(p))) { const q = peds.some(o => onMe(o) && o !== p) && whom(ahead, o => onMe(o) && !o.rag); if (q) lockTo(q); } // that one's done with, and here's another
  } else if (lk.on && (lk.look -= dt) < 0) { lk.look = .2; lockTo(whom(ahead, o => onMe(o) || !lk.had)); }
  p = lk.p; if (p) lk.calm = !!p.ride; if (sparring(p)) lk.spar = true; lk.box = lerp(lk.box, (p && (p.ride || sparring(p)) || fi.slip) && me.ground ? 1 : 0, 1 - Math.exp(-dt * 9)); if (lk.box < .002) lk.box = 0; me.gait ||= {}; me.gait.box = lk.box; if (!p) return; lk.t += dt;
  // the camera: swing round to them, quickly but not in one jump, then stay with them
  const q = lockAt(p), d = Math.max(.6, p.ride ? Math.hypot(q.x - me.x, q.z - me.z) : lockFar(p)), third = me.third, k = 1 - Math.exp(-dt * lerp(4, 14, smooth(0, .45, lk.t))), aim = lockDir(p) + PI + (third ? Math.asin(clamp(me.side / d, 0, .64)) : 0), y = p.ride ? p.y + p.tall * .55 : p.rag ? q.y : (p.y || 0) + (third ? 1.25 : 1.5) * (p.h || 1);
  me.yaw += clamp(off(aim, me.yaw) * k, -8 * dt, 8 * dt); me.pitch = lerp(me.pitch, clamp(Math.atan2(y - me.cy, d), third ? -.3 : -1, .5), k); me.looked = T0;
};
const lockMark = () => { // a pointer over their head
  const o = $('lockon'), p = lk.p; let show = !!p && !p.ride && !me.car && !me.act && !me.rag; if (show) { const q = lockAt(p); cam.updateMatrixWorld(); tmp.set(q.x, p.rag ? q.y + .5 : (p.y || 0) + 2.02 * (p.h || 1), q.z).project(cam); show = tmp.z < 1; if (show) { o.style.transform = `translate(${((tmp.x + 1) / 2 * innerWidth).toFixed(1)}px,${(Math.max(.02, (1 - tmp.y) / 2) * innerHeight).toFixed(1)}px)`; o.classList.toggle('foe', sparring(p)); o.classList.toggle('wall', blocking(p)); o.classList.toggle('tell', onMe(p) && !!p.br?.m && !p.br.landed); } } if (o.hidden === show) o.hidden = !show; rideMark();
};

// ---------- and the same for vehicles: hold it near one you like to walk round it, with its name and figures above ----------
const rideBox = c => ({ x: c.x, z: c.z, w: (c.len || KIND[c.k || 0].len) / 2, d: SPEC[c.k || 0].w / 2, c: Math.cos(c.ry), s: Math.sin(c.ry) });
const rideNear = c => { const b = rideBox(c), dx = me.x - b.x, dz = me.z - b.z, u = dx * b.c - dz * b.s, v = dx * b.s + dz * b.c, cu = clamp(u, -b.w, b.w), cv = clamp(v, -b.d, b.d); return { b, cu, cv, far: Math.hypot(u - cu, v - cv), at: (u, v) => [b.x + u * b.c + v * b.s, b.z - u * b.s + v * b.c] }; }; // the closest part of it to you
const rideAim = c => { const n = rideNear(c); return n.at(n.cu * (c.k === 2 ? .7 : .25), 0); }; // you look at the middle, leaning towards the end you're standing by
const asRide = c => ({ ride: c, get x() { return rideAim(c)[0]; }, get z() { return rideAim(c)[1]; }, get y() { return c.y || 0; }, tall: SPEC[c.k || 0].h });
const rideHere = c => c !== me.car && !c.gone && (loose.includes(c) || left.includes(c) || cars.includes(c) || parked.includes(c) || mates.some(m => m.car === c));
const ridesBy = () => [...parked.filter(c => !c.gone), ...carsAt(me.y), ...left, ...loose, ...mates.map(m => m.car).filter(Boolean)].filter(c => c !== me.car && Math.abs(c.x - me.x) < 20 && Math.abs(c.z - me.z) < 20).map(asRide);
const rideOff = p => { const n = rideNear(p.ride), a = [[-1, -1], [-1, 1], [1, -1], [1, 1]].map(([i, j]) => { const [x, z] = n.at(i * n.b.w, j * n.b.d); return off(Math.atan2(x - me.x, z - me.z), me.yaw + PI); }), lo = Math.min(...a), hi = Math.max(...a); return lo < 0 && hi > 0 && hi - lo < PI ? 0 : Math.min(...a.map(Math.abs)); }; // how far you'd have to turn to be looking at any of it
const lockWay = () => { const p = lk.p; if (!p.ride) return lockDir(); const n = rideNear(p.ride); if (n.far < .05) return lockDir(); const [x, z] = n.at(n.cu, n.cv); return Math.atan2(x - me.x, z - me.z); }; // walking is measured from its nearest edge, so left and right follow its outline
const rideKeep = (f, s) => { const c = lk.p?.ride; if (!c || Math.abs(f) > .1 || Math.abs(s) < .1) { lk.keep = null; return 0; } const { far } = rideNear(c); lk.keep ??= Math.max(far, .6); return clamp((far - lk.keep) * 2.5, -.5, .5); }; // going sideways, you stay as far from it as you were
const rideFacts = k => { const S = SPEC[k], to = S.top * 2.237 > 61 ? 60 : 40, t = -S.top / S.acc * Math.log(1 - to / 2.237 / S.top); return [S.n[0].toUpperCase() + S.n.slice(1), 'Top speed ' + Math.round(S.top * 2.237) + ' mph', '0 to ' + to + ' mph in ' + t.toFixed(1) + ' s']; }; // worked out from the same numbers it drives by
let aboutK = -1; const rideMark = () => {
  const o = $('about'), p = lk.p; let show = !!p?.ride && !me.car && !me.act && !me.rag; if (show) { tmp.set(p.x, p.y + p.tall + .22, p.z).project(cam); show = tmp.z < 1; }
  if (show) { const k = p.ride.k || 0; if (k !== aboutK) { aboutK = k; o.replaceChildren(...rideFacts(k).map((s, i) => { const e = document.createElement(i ? 'span' : 'b'); e.textContent = s; return e; })); } if (o.hidden) o.hidden = false; const w = o.offsetWidth / 2 + 8, h = o.offsetHeight, top = innerWidth <= 640 ? 134 : 70; o.style.transform = `translate(${clamp((tmp.x + 1) / 2 * innerWidth, w, innerWidth - w).toFixed(1)}px,${clamp((1 - tmp.y) / 2 * innerHeight, h + top, innerHeight - 90).toFixed(1)}px) translate(-50%,-100%)`; }
  else if (!o.hidden) o.hidden = true;
};

// ---------- hand to hand: fists are placed along paths and the arms solved to reach them, the same way feet drive the legs ----------
// Positions are metres from the waist: x to the body's left, y up, z forward. Limb 0 is the right, 1 the left. Times in seconds.
// hit: when it lands, chain: when the next move may start, wide: how far to the side it still catches you, hp: how much it takes out of you (for them, every punch that lands counts as one), v/up/top: how it throws them
const MOVES = {
  jab: { wide: .36, hit: .12, chain: .24, end: .38, reach: 1.3, want: .92, hp: 1, v: 2, up: .5, top: 1.5, limb: 1, fist: [[0, .1, .54, .36], [.05, .15, .52, .22], [.12, .02, .64, .62], [.17, .02, .64, .6], [.38, .1, .54, .36]], twist: [[0, 0], [.05, .15], [.12, -.45], [.38, 0]] },
  cross: { wide: .36, hit: .15, chain: .3, end: .46, reach: 1.35, want: .92, hp: 1, v: 2.7, up: .8, top: 1.6, limb: 0, fist: [[0, -.12, .5, .27], [.06, -.2, .5, .12], [.15, .02, .65, .72], [.2, .02, .64, .7], [.46, -.12, .5, .27]], twist: [[0, 0], [.06, -.2], [.15, .75], [.22, .7], [.46, 0]], lean: [[0, 0], [.15, .12], [.46, 0]] },
  hook: { wide: .48, hit: .2, chain: .42, end: .6, reach: 1.3, want: .85, hp: 2, v: 3.4, up: 1.6, top: 1.7, side: -.8, limb: 1, fist: [[0, .1, .54, .36], [.1, .46, .58, .08], [.16, .36, .66, .42], [.21, -.04, .67, .52], [.28, -.2, .62, .36], [.6, .1, .54, .36]], twist: [[0, 0], [.1, .5], [.21, -.75], [.3, -.85], [.6, 0]], dip: [[0, 0], [.1, .06], [.3, .02], [.6, 0]] }
};
const COMBO = ['jab', 'cross', 'hook'], GUARD = [[-.12, .5, .27], [.1, .54, .36]], fi = { m: null, t: 0, st: 0, seen: -99, combo: 0, comboAt: -99, next: false, stop: 0, foe: null, dir: 0, landed: false, slip: null, slipAt: -99, want: -99 };
const track = (k, t) => { if (!k) return [0, 0, 0]; let i = 0; while (i < k.length - 2 && t > k[i + 1][0]) i++; const a = k[i], b = k[i + 1], u = ease((t - a[0]) / (b[0] - a[0])); return a.slice(1).map((v, n) => lerp(v, b[n + 1], u)); };
// who is fighting whom: everyone fights, fears and remembers a particular player (p.vs; nobody in particular means you)
const rival = p => p.vs || me, onMe = p => !!p.foe && rival(p) === me, folk = () => mates.length ? [...peds, ...mates.filter(m => !m.car && !m.act && !m.fly)] : peds;
const canFight = () => me.on && !ed.on && !me.car && !me.act && !me.rag && !me.fly && !fade && me.ground && !(me.hurt && me.hurt.t < .28) && $('map').hidden && me.y > -1;
const fightOff = () => { fi.m = fi.foe = null; fi.slip = null; fi.want = -99; fi.next = false; fi.st = fi.stop = 0; me.hurt = null; fpG.visible = false; };
const wallAt = (x, z, y = me.y + 1.1) => near(x, z).find(b => b.y0 < y && b.y1 > y && pushOut(b, x, z, .04));
const foeAt = (range, wide) => { // whoever is most nearly in front of you
  let best = 1e9, foe = null; for (const p of folk()) { const dx = p.x - me.x, dz = p.z - me.z, d = Math.hypot(dx, dz); if (d > range || p.rag || Math.abs((p.y || 0) - me.y) > 1) continue; const a = Math.abs(Math.atan2(Math.sin(Math.atan2(dx, dz) - fi.dir), Math.cos(Math.atan2(dx, dz) - fi.dir))); if (a > wide && d > .6) continue; if (wallAt(me.x + dx * .5, me.z + dz * .5)) continue; const s = d + a * 1.4 + (p.mate && !sparring(p) ? .6 : 0); if (s < best) { best = s; foe = p; } } return foe;
};
const attack = () => { // each punch in quick succession is the next in the combo; one pressed early waits its turn
  if (!canFight()) return; if (fi.slip) { fi.slip.then = true; return; } if (fi.m) { fi.next = true; return; } const n = COMBO[fi.combo = T0 - fi.comboAt < .75 ? (fi.combo + 1) % 3 : 0], v = Math.hypot(me.vx, me.vz);
  fi.dir = lk.p ? lockDir() : me.third && v > .5 ? Math.atan2(me.vx, me.vz) : me.yaw + PI; fi.foe = lk.p && !lk.p.ride && !lk.p.rag && lockFar(lk.p) < 2.7 ? lk.p : foeAt(2.7, me.third ? 1.2 : .6); if (fi.foe) fi.dir = Math.atan2(fi.foe.x - me.x, fi.foe.z - me.z);
  Object.assign(fi, { m: MOVES[n], name: n, t: 0, landed: false, next: false, seen: T0, v0: v, n: (fi.n || 0) + 1 }); heat(); netNow({ sw: 1 }); burst(3.5, 'bandpass', 500, 1700, .16, 1.6);
};
// a dodge: one quick step, whichever way you're pressing, or straight back. No magic: it works by not being where the punch goes
const DODGE = { len: .34, v: 6, rest: .22, counter: .2 }; // seconds, starting speed, seconds before the next one, how far into it you can punch out of it
const dodgy = () => sparring() || peds.some(p => onMe(p) && !p.rag && Math.hypot(p.x - me.x, p.z - me.z) < 3); // in a fight, jump becomes dodge
const sidestep = () => {
  fi.want = T0; if (!canFight() || fi.slip || T0 < fi.slipAt || fi.m && !fi.landed) return; // you're committed to your punches too: it waits until the punch has landed
  const f = (keys.KeyW || keys.ArrowUp ? 1 : 0) - (keys.KeyS || keys.ArrowDown ? 1 : 0) - stick.y, s = (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0) + stick.x, steer = Math.hypot(f, s) > .25;
  const who = lk.p || peds.filter(p => onMe(p) && !p.rag).sort((a, b) => Math.hypot(a.x - me.x, a.z - me.z) - Math.hypot(b.x - me.x, b.z - me.z))[0], face = who ? lockDir(who) : me.yaw + PI;
  fi.slip = { t: 0, who: lk.p, face, base: lk.p || !steer ? face : me.yaw + PI, a: steer ? Math.atan2(-s, f) : PI, then: false }; fi.m = null; fi.next = false; fi.want = -99; fi.comboAt = -99; burst(2.4, 'bandpass', 320, 950, .2, 1.2); step(.4);
};
const hop = again => { if (!dodgy() || me.fly || me.car) jump(); else if (!again) sidestep(); };
const slipping = () => { const s = fi.slip; if (!s) return [0, 0, 0]; const u = Math.sin(PI * Math.pow(clamp(s.t / DODGE.len, 0, 1), .7)), a = (s.who && s.who === lk.p ? lockDir() : s.base) + s.a - me.face; return [Math.sin(a) * u, Math.cos(a) * u, u]; }; // how far you're leaning into it: left, forwards, at all
const scare = (p, t, wait = 0, x, z) => { if (!p.rag && !p.foe) p.fright = { at: T0 + wait, t, x, z }; };
// too many punches too quickly and they cover up. Nothing gets through or knocks the guard aside; it only comes down once you stop throwing
const holding = p => !p.rag && !!p.br && T0 < (p.br.cover ?? -99), blocking = p => holding(p) || !p.rag && !!p.br?.m && p.br.sly && p.br.dir == null; // they start their next punch from behind the guard, and it opens as they commit to it
const thrown = p => !!p.br?.m && p.br.dir != null && !p.br.landed; // once they've committed, hitting them doesn't stop it coming
const heat = (o = me) => { for (const p of peds) if (blocking(p) && Math.hypot(p.x - o.x, p.z - o.z) < 3.2) p.br.cover = T0 + BRAWL.cool; }; // every punch you throw near them keeps it up
const stopped = (p, m) => { // a punch into the guard
  p.br.jolt = p.br.seen = p.hitAt = T0; p.br.cover = T0 + BRAWL.cool; fi.stop = .05; fi.next = false; me.shake = Math.max(me.shake || 0, .008); thud(.02); burst(3.2, 'lowpass', 620, 190, .09, 1.1);
};
const wallop = (p, m, dir, by = me) => { // somebody takes a hit, from you or another player (this runs on the host)
  if (rival(p) !== by && !thrown(p) && (!p.foe || Math.random() < BRAWL.swap || Math.hypot(rival(p).x - p.x, rival(p).z - p.z) > 3)) p.vs = by === me ? null : by; // with two of you at them, they turn on one and then the other
  const s = m.side || 0, dx = Math.sin(dir + s), dz = Math.cos(dir + s); recall(p, 2, by); p.hp = (T0 - (p.hitAt ?? -99) > BRAWL.forget ? BRAWL.them : p.hp ?? BRAWL.them) - 1; p.hitAt = T0; p.wait = false; p.brave ??= Math.random() < BRAWL.brave; if (p.brave && !p.foe && !beaten(p)) { p.foe = true; p.downs = 0; p.fright = null; p.flee = 0; } p.br ||= { m: null, t: 0, st: 0, stop: 0, v: 0, todo: 0, stuck: 0 }; const both = thrown(p); if (!both) Object.assign(p.br, { m: null, todo: 0, open: 0, dir: null, seen: T0, next: T0 + .7 + Math.random() * .4 }); p.br.run = T0 - (p.br.last ?? -99) < BRAWL.rapid ? (p.br.run || 0) + 1 : 1; p.br.last = T0; const enough = !both && !beaten(p) && p.br.run >= BRAWL.flurry; if (enough) { p.br.run = 0; p.br.cover = T0 + BRAWL.cool; }
  if (p.hp <= 0) { p.hurt = null; p.downs = (p.downs || 0) + 1; if (p.downs >= BRAWL.downs) { p.foe = false; p.downs = 0; } const v = [dx * m.v, dz * m.v]; v.up = m.up; v.top = m.top; v.legs = .75; pedFall(p, v); p.rag.lie = lerp(...BRAWL.out, Math.random()); witness('down', p.x, p.z, { victim: p, by: true, who: by }); p.br.cover = -99; p.hp = BRAWL.them; p.br.m = null; } else if (!both) { p.hurtN = (p.hurtN || 0) + 1; p.hurt = { t: 0, len: enough ? .26 : .55 + m.hp * .1, dx, dz, v: m.v * .75, k: .6 + m.hp * .25 }; }
  if (beaten(p) && !p.rag) { p.foe = false; p.mood = { k: 'bolt', x: by.x, z: by.z, from: by, far: 22, until: T0 + 4, v: 6 }; } witness('assault', p.x, p.z, { victim: p, who: by });
};
const connects = m => { if (fi.m) fi.stop = m.hp > 1 ? .065 : .04; me.shake = Math.max(me.shake || 0, .012 + m.hp * .006); thud(Math.min(.5, m.hp * .06)); burst(5 + Math.min(m.hp, 4), 'bandpass', 1500, 380, .1, 1.5); const f = fi.dir; fling(me.x + Math.sin(f) * .85, me.y + 1.45, me.z + Math.cos(f) * .85, 5 + Math.min(m.hp, 4) * 2, ['#fff', '#f4ecdc'], 2.2, me.third ? .045 : .018, .35); }; // the feel of one landing
const connect = () => { // has this move connected?
  const m = fi.m, foe = foeAt(m.reach, 1.1);
  if (foe?.mate) return strikeMate(foe, m);
  if (foe && blocking(foe)) { netNow({ pb: peds.indexOf(foe) }); return stopped(foe, m); }
  if (foe) { const dir = Math.atan2(foe.x - me.x, foe.z - me.z); if (net.guest) { netNow({ pw: [peds.indexOf(foe), fi.name, q3(dir)] }); flinch(foe, m, dir); } else wallop(foe, m, dir); return connects(m); }
  const x = me.x + Math.sin(fi.dir) * .8, z = me.z + Math.cos(fi.dir) * .8, b = wallAt(x, z, me.y + 1.2); if (b) { fi.stop = .05; me.shake = Math.max(me.shake || 0, .015); thud(.05); if (b.owner && Math.random() < .3) alarm(); }
};
let fvx = 0, fvz = 0;
const fight = dt => { // timing, and how the body travels during a move; called while on foot, before you are moved
  if (me.fly) return fightOff(); const m = fi.m, h = me.hurt; if (T0 - (me.hitAt ?? -99) > 6) me.hp = Math.min(BRAWL.you, (me.hp ?? BRAWL.you) + dt * .8); bruise();
  if (h) { h.t += dt; fi.seen = T0; const v = h.v * Math.exp(-h.t * 7); fvx = h.dx * v; fvz = h.dz * v; if (h.t >= h.len) me.hurt = null; }
  fi.st = lerp(fi.st, m || T0 - fi.seen < 2.6 || lk.box > .3 && !lk.calm ? 1 : 0, 1 - Math.exp(-dt * (m ? 26 : lk.box > .3 ? 12 : 6)));
  const label = dodgy() ? 'Dodge' : 'Jump'; if ($('jump').textContent !== label) $('jump').textContent = label; if (T0 - fi.want < .3) sidestep();
  const s = fi.slip; if (s) { s.t += dt; fi.seen = T0; const a = (s.who && s.who === lk.p ? lockDir() : s.base) + s.a, v = DODGE.v * (1 - .75 * Math.min(1, s.t / DODGE.len)); fvx = Math.sin(a) * v; fvz = Math.cos(a) * v; if (s.t >= DODGE.len || s.then && s.t >= DODGE.counter) { fi.slip = null; fi.slipAt = T0 + DODGE.rest; if (s.then) attack(); } return; }
  if (!m) return;
  if (fi.stop > 0) { fi.stop -= dt; fvx = fvz = 0; return; } fi.t += dt; fi.seen = T0;
  if (!fi.landed && fi.t >= m.hit) { fi.landed = true; connect(); }
  const dx = Math.sin(fi.dir), dz = Math.cos(fi.dir); let v = 0; if (fi.t < m.hit) v = fi.foe && !fi.foe.rag ? clamp((Math.hypot(fi.foe.x - me.x, fi.foe.z - me.z) - m.want) / Math.max(.03, m.hit - fi.t), 0, 8) : .8 + fi.v0 * .6 * (1 - fi.t / m.hit); fvx = dx * v; fvz = dz * v; // step in to the right distance
  if (fi.t >= (fi.next ? m.chain : m.end)) { const next = fi.next; fi.m = null; fi.comboAt = T0; if (next) attack(); }
};
// the pose: where the fists are, and how the body turns, leans and dips
const fightPose = (f = fi) => {
  const m = f.m, t = f.t, bob = calm ? 0 : Math.sin(T0 * 5) * .012, F = GUARD.map(g => [g[0], g[1] + bob, g[2]]), one = k => m?.[k] ? track(m[k], t)[0] : 0; if (m) F[m.limb] = track(m.fist, t);
  const from = m && f.from < 0 ? f.from : 0, c = !from ? 0 : t < 0 ? ease((t - from) / .16) : 1 - ease(t / (m.hit * .7)), off = f.off || 0; // c: fist drawn back before it's thrown, off: overbalanced after missing
  if (c) { const q = m.limb ? [.36, .5, -.04] : [-.38, .5, -.08]; F[m.limb] = F[m.limb].map((v, i) => v + (q[i] - GUARD[m.limb][i]) * c); } if (off) for (const q of F) q[1] -= .16 * off;
  const g = f.wall || 0, j = g ? g * Math.max(0, 1 - (T0 - (f.jolt ?? -99)) / .16) : 0; if (g) F.forEach((q, i) => { const o = [i ? .08 : -.08, .82 + bob, .29 - j * .07]; for (const n of [0, 1, 2]) q[n] = lerp(q[n], o[n], g); }); // wall: covered up behind both forearms
  if (f.pose) { if (f.pose === 'tend') F.forEach((q, i) => { q[0] = i ? .2 : -.2; q[1] = -.15; q[2] = .5; }); else if (f.pose === 'gasp') F.forEach((q, i) => { q[0] = i ? .17 : -.17; q[1] = .84; q[2] = .07; }); else { F[0] = [-.3, .93 + (calm ? 0 : Math.sin(T0 * 15) * .05), .2]; F[1] = [.3, .02, .06]; } } // hands to their head, or shaking a fist
  const tl = f.pose === 'tend' ? .5 : 0;
  return { F, twist: one('twist') + (m?.limb ? .5 : -.55) * c, lean: one('lean') - .1 * c + .42 * off + .15 * g - .14 * j + tl, dip: one('dip') + .03 + .05 * c + .05 * off + .06 * g };
};
const shoulderOf = (i, twist, out) => out.set((i ? .265 : -.265) * Math.cos(twist), .51, -(i ? .265 : -.265) * Math.sin(twist)), fS = new V3(), fE = new V3(), fF = new V3(), fD = new V3(), fP = new V3(), fq1 = new T.Quaternion(), fq2 = new T.Quaternion(), fq3 = new T.Quaternion();
const elbow = (i, f, twist) => { // leaves the shoulder in fS, the elbow in fE and the reachable fist in fF
  shoulderOf(i, twist, fS); fF.fromArray(f); fD.subVectors(fF, fS); const d = clamp(fD.length(), .12, .545); fD.normalize(); fF.copy(fS).addScaledVector(fD, d); fP.set(i ? .7 : -.7, -1, -.25); fP.addScaledVector(fD, -fP.dot(fD)).normalize(); const a = clamp((.27 * .27 + d * d - .28 * .28) / (2 * .27 * d), -1, 1); fE.copy(fS).addScaledVector(fD, .27 * a).addScaledVector(fP, .27 * Math.sqrt(1 - a * a));
};
const QX = new V3(1, 0, 0), QZ = new V3(0, 0, 1);
const HB = { root: hero, heroIn, torso, headG, legs, arms }; // your figure; other players have one just like it
const fightSkin = (o = { B: HB, f: fi, g: me.gait, face: me.face, air: me.pose.air, box: lk.box, lx: lk.lx, lz: lk.lz, hurt: me.hurt, slip: slipping() }) => { // third person, over the top of the walking pose
  const { root: hero, heroIn, torso, headG, legs, arms } = o.B, w = o.f.st, Gt = o.g, [rx, rz] = rocked(o.face, o.hurt || null); torso.rotation.x = rz * .8; torso.rotation.z = -rx * .8; headG.rotation.x += rz * .7; const [sx, sz, su] = o.slip; torso.rotation.x += sz * .3; torso.rotation.z -= sx * .5; headG.rotation.z = sx * .3; if (w < .01 && !(o.box > .01)) return; const P = fightPose(o.f), slow = 1 - Gt.amp, air = o.air, dip = (P.dip * w + su * .13) * (1 - air); hero.rotation.x += P.lean * w; heroIn.position.y -= dip; torso.rotation.y = lerp(torso.rotation.y, P.twist, w); headG.rotation.y = lerp(headG.rotation.y, -P.twist * .85, w); headG.rotation.x -= P.lean * w * .7;
  legs.forEach((l, i) => { const f = Gt.legs[i]; if (air < .3) { const B = o.box, x = f.reach * o.lx * B + (i ? .08 : -.08) * B, h = Gt.pel - f.y - dip, [a, b] = legIK(.43, .44, f.reach * lerp(1, o.lz, B) + (i ? .17 : -.17) * lerp(slow, 1, B * .8) * w, Math.hypot(x, h)); l.hip.quaternion.setFromAxisAngle(QZ, Math.atan2(x, h)).multiply(fq1.setFromAxisAngle(QX, -a - P.lean * w)); l.knee.rotation.x = b; /* feet step whichever way you're going, not just forwards */ } });
  arms.forEach((a, i) => { elbow(i, P.F[i], P.twist); fq3.setFromAxisAngle(QU, -P.twist); fD.subVectors(fE, fS).normalize().applyQuaternion(fq3); fq1.setFromUnitVectors(QD, fD); fD.subVectors(fF, fE).normalize().applyQuaternion(fq3).applyQuaternion(fq2.copy(fq1).invert()); fq2.setFromUnitVectors(QD, fD); a.sh.quaternion.slerp(fq1, w); a.el.quaternion.slerp(fq2, w); });
};
// first person: your own arms
const fpG = new T.Group(), fpIn = new T.Group(), fpMesh = g => { const o = new T.Mesh(g, propMat); o.receiveShadow = false; o.frustumCulled = false; fpIn.add(o); return o; }, fpArm = arms.map(a => fpMesh(a.el.children[0].geometry)), fpUp = arms.map(a => fpMesh(a.sh.children[0].geometry)); fpIn.rotation.y = PI; fpG.add(fpIn); fpG.visible = false; scene.add(fpG);
const fightEyes = () => {
  if (me.hurt && !me.third && !calm) { const [rx, rz] = rocked(me.yaw + PI); cam.rotation.x -= rz * .22; cam.rotation.z = rx * .22; } // a punch snaps your view round
  if (fi.slip && !me.third && !calm) { const [x, , u] = slipping(); cam.rotation.z += x * .08; cam.position.y -= u * .14; }
  fpG.visible = !me.third && fi.st > .02; if (!fpG.visible) return; const P = fightPose(); fpG.position.copy(cam.position); fpG.quaternion.copy(cam.quaternion); fpIn.position.set(0, -.8 - (1 - fi.st) * .45, -.16);
  fpArm.forEach((o, i) => { elbow(i, P.F[i], P.twist * .6); o.position.copy(fE); o.quaternion.setFromUnitVectors(QD, fD.subVectors(fF, fE).normalize()); fpUp[i].position.copy(fS); fpUp[i].quaternion.setFromUnitVectors(QD, fD.subVectors(fE, fS).normalize()); });
};
// ---------- and they can do the same to you ----------
const BRAWL = { them: 12, flurry: 3, rapid: 1.8, cool: 1.1, out: [14, 20], forget: 30, brave: .6, downs: 1, you: 5, pace: .85, run: 4.4, rest: [.6, 1.5], quit: 14, tell: .5, follow: .38, commit: .24, lead: .8, ahead: .48, open: .8, swap: .5 }; // punches to knock someone out, how many in a row (each within `rapid` seconds of the last) before they cover up, how long you must hold off before they uncover, seconds out cold, seconds before they've got their strength back; share who fight back, knockdowns before they've had enough, how much you can take, how fast they punch next to you, how fast they chase, seconds between flurries, how far off you must get; then seconds from the wind-up to the punch landing (first of a flurry, and the rest), how long before landing they can no longer change their aim, how much they allow for you moving and at most how many metres, how long a miss leaves them open, how often they turn on another player who hits them
const rocked = (face, h = me.hurt) => { if (!h) return [0, 0]; const a = rock(h) * .5, c = Math.cos(face), s = Math.sin(face); return [(h.dx * c - h.dz * s) * a, (h.dx * s + h.dz * c) * a]; }; // which way a hit bends you: to your left, and forwards
let bruised = -1; const bruise = () => { const v = Math.round((1 - (me.hp ?? BRAWL.you) / BRAWL.you) * 20) / 20; if (v !== bruised) { bruised = v; $('hurt').style.opacity = v; } };
const satisfied = o => { for (const q of peds) if (q.foe && rival(q) === o) { q.foe = false; q.downs = 0; if (q.br) q.br.seen = T0; } }; // they've made their point
const punchMe = (p, m, way = Math.atan2(me.x - p.x, me.z - p.z)) => { // one of theirs lands, or another player's; gives 1, or 2 if it knocks you down
  const dir = way + (m.side || 0), dx = Math.sin(dir), dz = Math.cos(dir); me.hp = (me.hp ?? BRAWL.you) - m.hp; me.hitAt = T0; me.shake = Math.max(me.shake || 0, .03 + m.hp * .012); thud(Math.min(.5, m.hp * .08)); burst(5 + m.hp, 'bandpass', 1300, 330, .1, 1.4); fling(me.x - dx * .25, me.y + 1.45, me.z - dz * .25, 5, ['#fff', '#f4ecdc'], 2.2, me.third ? .045 : .018, .35); fi.m = fi.slip = null; fi.next = false;
  if (me.hp > 0) { me.hurt = { t: 0, len: .5 + m.hp * .08, dx, dz, v: m.v * .8, k: .5 + m.hp * .2 }; me.hurtN = (me.hurtN || 0) + 1; bruise(); return 1; }
  me.hp = 0; bruise(); ragStart({ v: [dx * 2.6, 1, dz * 2.6], legs: .75, topple: [dx * 1.6, dz * 1.6], say: p.mate ? p.name + ' knocked you down!' : 'Knocked down!' }); me.hp = BRAWL.you; satisfied(me); return 2;
};
const stalk = (p, dt, me = rival(p)) => { // (me in here is whichever player they are after) // somebody you've hit comes after you: close in, throw a flurry, back off a step, go again
  const b = p.br; if (!p.foe && !(b && blocking(p))) return false; const dx = me.x - p.x, dz = me.z - p.z, d = Math.hypot(dx, dz) || 1e-4, ux = dx / d, uz = dz / d; if (p.foe && (p.quits ??= Math.random() < MIND.quit) && !p.hurt && !holding(p) && !thrown(p) && losing(p)) { yieldNow(p); return false; } // they can see how this is going
  if (d > (p.aid ? 28 : BRAWL.quit) || !me.on || me.car || me.act || me.fly || ed.on && !me.mate || Math.abs(me.y - (p.y || 0)) > 2.2 || b.stuck > 3.5) { p.foe = false; p.downs = b.stuck = 0; b.m = null; return false; }
  const set = b.dir != null; p.ry = turn(p.ry, set ? b.dir : Math.atan2(dx, dz), 1 - Math.exp(-dt * (set ? 22 : 10))); b.seen = T0; let v = 0, straight = d < 3 || set;
  if (holding(p)) { b.m = null; b.sly = true; b.dir = null; b.todo = 0; b.open = 0; b.next = b.cover; v = T0 - (b.jolt ?? -99) < .14 ? -1.8 : d < 1 ? -.8 : 0; }
  else if (b.m) {
    const m = b.m; if (b.stop > 0) { b.stop -= dt; return true; } b.t += dt * BRAWL.pace;
    if (b.dir == null && b.t >= m.hit - BRAWL.commit * BRAWL.pace) { // past here the punch goes where it was aimed, whether or not you're still there
      const left = Math.max(.05, (m.hit - b.t) / BRAWL.pace), sp = Math.hypot(me.vx, me.vz), k = Math.min(BRAWL.lead * left, BRAWL.ahead / Math.max(sp, .01)) + (me.puppet ? .16 : 0), ax = dx + me.vx * k, az = dz + me.vz * k; b.dir = Math.atan2(ax, az); b.lunge = clamp((Math.hypot(ax, az) - m.want) / left, 0, 3.4);
    }
    if (b.t < m.hit) v = b.dir == null ? (d > 1.5 ? 1.2 : 0) : b.lunge;
    else if (!b.landed && me.puppet) { b.landed = true; b.ask = T0; } // their own game says whether it caught them
    else if (!b.landed) { b.landed = true; const s = Math.sin(b.dir), c = Math.cos(b.dir), on = dx * s + dz * c, wide = Math.abs(dx * c - dz * s); if (on > 0 && on < m.reach && wide < m.wide && !me.rag && Math.abs(me.y - (p.y || 0)) < 1 && !wallAt(p.x + dx / 2, p.z + dz / 2, me.y + 1.1)) { struckPlayer(me, p, m); b.stop = m.hp > 1 ? .065 : .04; if (!p.foe) return true; } else { b.todo = 0; b.open = BRAWL.open; } } // hit nothing: they stumble on past, wide open
    if (b.ask && T0 - b.ask > .6) b.ask = 0; if (!b.ask && b.t >= (b.todo ? m.chain : m.end)) { b.m = null; if (!b.open) b.dir = null; if (b.todo && d < 1.9 && !me.rag) swing(p, BRAWL.follow); else { b.todo = 0; b.next = T0 + lerp(...BRAWL.rest, Math.random()); } }
    if (b.open > 0) v = 1.5 * b.open / BRAWL.open;
  } else if (b.open > 0) v = 1.1 * b.open / BRAWL.open;
  else if (me.rag) v = d < 1.8 ? -1 : 0;
  else if (T0 < b.next) v = d > 3.2 ? BRAWL.run : d > 1.9 ? 1.3 : d < 1.45 ? -1.1 : 0; // keeping their distance between goes
  else if (d < 1.55) { if (!peds.some(q => q !== p && q.foe && rival(q) === me && q.br?.m)) { const r = Math.random(); b.todo = r < .3 ? 1 : r < .65 ? 2 : 3; b.combo = 0; const sly = b.sly; swing(p); b.sly = sly; } } // one at a time
  else v = d > 3 ? BRAWL.run : 2.4;
  b.v += clamp(v - b.v, -14 * dt, (b.m ? 40 : 9) * dt); let mx = ux, mz = uz; if (b.dir != null) { mx = Math.sin(b.dir); mz = Math.cos(b.dir); } if (!straight && v > 0) { const q = steer(p, ux, uz); if (q) [mx, mz] = q; else b.v = 0; } const x = p.x + mx * b.v * dt, z = p.z + mz * b.v * dt;
  if (b.v && stepFree(p, x, z)) { p.x = x; p.z = z; b.stuck = 0; } else if (v > .5 && !b.m) { b.v = 0; b.stuck += dt; } if (d < .55 && !me.rag && stepFree(p, me.x - ux * .55, me.z - uz * .55)) { p.x = me.x - ux * .55; p.z = me.z - uz * .55; }
  for (const q of peds) if (q !== p && !q.rag && Math.abs(q.x - p.x) < .7 && Math.abs(q.z - p.z) < .7) { const ax = p.x - q.x, az = p.z - q.z, r = Math.hypot(ax, az); if (r < .7) { const k = Math.min(.7 - r, 2.5 * dt) / (r || 1), x = p.x + (r ? ax : uz) * k, z = p.z + (r ? az : -ux) * k; if (stepFree(p, x, z)) { p.x = x; p.z = z; } } } // don't stand inside each other
  return true;
};
const swing = (p, tell = BRAWL.tell) => { const b = p.br, mv = b.combo++ % 3, m = MOVES[COMBO[mv]], t = m.hit - tell * BRAWL.pace; Object.assign(b, { m, mv, n: (b.n || 0) + 1, ask: 0, t, from: t, dir: null, landed: false, stop: 0, sly: false }); b.todo--; burst(3 / (1 + Math.hypot(p.x - cam.position.x, p.z - cam.position.z) * .15), 'bandpass', 460, 1500, .17, 1.5); };
const guard = (p, dt) => { const b = p.br; if (!b) return 0; if (b.open > 0) { b.open -= dt; b.off = Math.sin(PI * Math.pow(clamp(1 - b.open / BRAWL.open, 0, 1), .6)); if (b.open <= 0) { b.open = b.off = 0; if (!b.m) b.dir = null; } } else b.off = 0; const up = blocking(p); b.wall = lerp(b.wall || 0, up && !p.hurt ? 1 : 0, 1 - Math.exp(-dt * (up ? 20 : 9))); if (b.wall < .002) b.wall = 0; return b.st = lerp(b.st, !p.hurt && (up || p.foe || T0 - b.seen < 1.5 && !(p.flee > 0) && !p.fright) ? 1 : 0, 1 - Math.exp(-dt * (up ? 22 : 11))); };
const footwork = (p, vx, vz, dt) => { // which way their feet have to step; returns how fast to step
  const near = p.foe || p.foeO || p.hurt || p.br && blocking(p) ? 1 : 0, spin = near && dt > 0 ? Math.min(3, Math.abs(Math.atan2(Math.sin(p.ry - (p.ryWas ?? p.ry)), Math.cos(p.ry - (p.ryWas ?? p.ry)))) / dt) : 0, k = 1 - Math.exp(-dt * 10); p.ryWas = p.ry; p.spin = near ? lerp(p.spin || 0, spin, k) : 0;
  p.bx = lerp(p.bx || 0, near * (1 - smooth(2.6, 3.6, p.va)), k); if (p.bx < .002) p.bx = 0; p.g.box = p.bx; if (!p.bx) { p.lx = 0; p.lz = 1; return p.va; }
  const v = Math.max(p.va, p.spin * .4 * p.bx), c = Math.cos(p.ry), s = Math.sin(p.ry), n = Math.max(v, .05); p.lx = lerp(p.lx || 0, clamp((vx * c - vz * s) / n, -1, 1), k); p.lz = lerp(p.lz ?? 1, clamp((vx * s + vz * c) / n, -1, 1), k); return v; // turning on the spot takes steps too
};
const pedLegs = p => { const g = p.g, B = p.bx || 0, st = p.br?.st || 0; return g.legs.map((f, i) => { const q = i ? 1 : -1, x = (f.reach * (p.lx || 0) + q * .07) * B, h = g.pel - f.y, [a, b] = legIK(.43, .41, f.reach * lerp(1, p.lz ?? 1, B) + q * .15 * st * lerp(1 - g.amp, 1, B * .8), Math.hypot(x, h)); return [a, b, Math.atan2(x, h)]; }); }; // thigh, knee and sideways angles
const pedGuard = (p, i) => { // their guard and punches, drawn over the walking pose; expects their body matrix in M0
  const w = p.br.st, P = fightPose(p.br), tw = P.twist * w, Mu = fM.copy(M0).multiply(M1.makeTranslation(0, .86, 0)).multiply(M1.makeRotationX(P.lean * w)); pm.b.setMatrixAt(i, M2.copy(Mu).multiply(M1.makeRotationY(tw)).multiply(M1.makeTranslation(0, -.86, 0))); if (!p.hurt) { M2.copy(Mu).multiply(M1.makeTranslation(0, -.86, 0)); pm.h.setMatrixAt(i, M2); pm.r.setMatrixAt(i, M2); }
  const j = p.br.j ||= [0, 1].map(() => [new V3(), new V3(), new V3()]); for (const s of [0, 1]) { const g = s ? 1 : -1, F = P.F[s]; elbow(s, [lerp(g * .28, F[0], w), lerp(-.03, F[1], w), lerp(.03, F[2], w)], tw); const k = i * 2 + s; j[s][0].copy(fS).applyMatrix4(Mu); j[s][1].copy(fE).applyMatrix4(Mu); j[s][2].copy(fF).applyMatrix4(Mu); // where the joints are, in case they go down from here
    fq1.setFromUnitVectors(QD, fD.subVectors(fE, fS).normalize()); pm.a.setMatrixAt(k, M2.copy(Mu).multiply(M1.makeRotationFromQuaternion(fq1).setPosition(fS))); fq1.setFromUnitVectors(QD, fD.subVectors(fF, fE).normalize()); pm.f.setMatrixAt(k, M2.copy(Mu).multiply(M1.makeRotationFromQuaternion(fq1).setPosition(fE))); }
};
const fM = new T.Matrix4();
// how people take it: rocked back on their heels for a moment, then away as fast as they can
const reel = (p, dt) => {
  const f = p.fright, fx = f?.x ?? rival(p).x, fz = f?.z ?? rival(p).z; if (p.foe) p.fright = null; else if (f && T0 >= f.at && !p.hurt && !blocking(p)) { p.fright = null; p.wait = false; p.flee = Math.max(p.flee || 0, f.t); p.fear = { x: f.x, z: f.z, at: T0 }; if (!p.cross && towards(p, fx, fz) && Math.hypot(fx - p.x, fz - p.z) < 40) aboutTurn(p); }
  const h = p.hurt; if (!h) return false; h.t += dt; const v = h.v * Math.exp(-h.t * 7) * dt, x = p.x + h.dx * v, z = p.z + h.dz * v; if (dry(x, z) && !near(x, z).some(b => b.y1 > .4 && b.y0 < 1.6 && pushOut(b, x, z, .28))) { p.x = x; p.z = z; } if (h.t >= h.len) { p.hurt = null; scare(p, 5 + Math.random() * 3); } return true;
};
const rock = h => Math.sin(PI * Math.min(1, Math.sqrt(h.t / h.len))) * h.k; // snaps back fast, recovers slowly
// ---------- minds: people notice what happens around them, take a moment, then decide for themselves what to do about it ----------
// Something happens (witness) -> whoever could see or hear it takes it in (sees) -> a moment later they make up their own mind (decide) -> and act on it (mind)
const MIND = {
  assault: { far: 24, loud: 5 }, down: { far: 30, loud: 8 }, runover: { far: 38, loud: 12 }, crash: { far: 60, loud: 32 }, // how far off it can be seen, and heard without looking
  react: [.25, 1],                  // seconds to take it in
  nerve: .84, helpers: 2, chasers: 3, // nerve runs 0 to 1: above this they'll step in; and how many will at once
  quit: .3, limit: [3, 5],          // share who'd run from a fight they're losing, and how many more punches they've got left in them by then
  chase: [11, 17], pace: [5.6, 6.6], lost: 75, // seconds they keep after a car, how fast they run, how far ahead it has to get
  brutal: 9, safe: 11, stare: [4, 9], gasp: .35, // metres a second lost in a crash worth staring at, how far off they like to be, seconds they stare, share with their hands to their head
  // wave two
  remember: 300, know: 15, again: 25, square: .8, shy: .45, // seconds they remember you, metres they'll know you from, seconds before they react to you again, nerve to square up to you, and below which they keep well clear
  kind: .3, tenders: 2, wait: 9, // share who go to help someone lying hurt, how many at once, how far they hang back while you're still about
  gawk: 45, slow: [2, 4.5], // metres ahead a driver will brake for a crash, seconds they sit and look
  driver: [.7, .4] // a driver whose car you wrecked or took: above the first they come for you, above the second they stay and rage at it, below it they leg it
};
const driverOf = V => !V ? null : V === me.car && !me.pas || V === wheel.V && T0 - wheel.at < 15 ? me : V.mate || V.from && T0 - (V.fromAt ?? -99) < 15 && mates.find(m => m.id === V.from) || null; // which player is, or just was, at the wheel
const anger = { id: 0 }, prangs = [], wheel = { V: null, at: -99 }; // the current fight, recent crashes, what you last drove
const span = ([a, b]) => lerp(a, b, Math.random()), nerveOf = p => p.nerve ??= Math.random(), bodyOf = p => p.br ||= { m: null, t: 0, st: 0, stop: 0, v: 0, todo: 0, stuck: 0, seen: -99, next: 0 };
const sightline = (x0, z0, x1, z1, short = 0) => { const d = Math.hypot(x1 - x0, z1 - z0); for (let s = .5; s < d - short; s += .5) { const x = lerp(x0, x1, s / d), z = lerp(z0, z1, s / d); if (near(x, z).some(b => (b.w > .5 || b.d > .5) && !b.owner && b.y0 < 1.5 && b.y1 > 1.7 && pushOut(b, x, z, 0))) return false; } return true; };
const sees = (p, k, x, z) => { const K = MIND[k], dx = x - p.x, dz = z - p.z, d = Math.hypot(dx, dz); return d < K.far && (d < K.loud || Math.abs(off(Math.atan2(dx, dz), p.ry)) < 1.75) && (d < 4 || sightline(p.x, p.z, x, z, 3)); };
const witness = (k, x, z, o = {}) => { // tell everyone who could have noticed
  if (k === 'assault') { const w = o.who ||= me, a = w.anger ||= { id: 0, at: -99 }; if (T0 - a.at > 10) a.id = ++anger.id; a.at = T0; o.id = a.id; }
  if (k === 'crash') for (const c of cars) { const dx = x - c.x, dz = z - c.z, u = dx * Math.cos(c.ry) - dz * Math.sin(c.ry); if (u > 4 && u < MIND.gawk && Math.abs(dx * Math.sin(c.ry) + dz * Math.cos(c.ry)) < 14) { c.gawk = T0 + span(MIND.slow) + u / 20; if (Math.random() < .3) honk(Math.hypot(me.x - c.x, me.z - c.z), heardAt(c.x, c.z)); } } // drivers brake and have a look
  for (const p of peds) {
    if (p === o.victim || p.rag || p.foe || p.y > 1 || Math.abs(p.x - x) > MIND[k].far || Math.abs(p.z - z) > MIND[k].far) continue;
    if (k === 'down' && (p.mull || p.mood || p.flee > 0 || !(p.kind ??= Math.random() < MIND.kind))) continue; // only the kind come over, and only if nothing else has them
    if (k === 'crash' && (p.mull || p.flee > 0 || p.mood) || p.mood?.k === 'chase' || p.mull && p.mull.k !== 'crash') continue; // more on their mind already
    if (k === 'assault' && p.dealt === o.id) { if (p.flee > 0 && Math.hypot(p.x - x, p.z - z) < 15) p.flee = Math.max(p.flee, 3); continue; } // they decided about this one the first time
    if (sees(p, k, x, z)) { p.mull = { k, x, z, at: T0 + span(MIND.react), ...o }; if (o.id) p.dealt = o.id; }
  }
};
const accident = (V, dv) => { // knocks add up over a moment: was that one brutal?
  V.jar = (T0 - (V.jarAt ?? -9) < .4 ? V.jar : 0) + dv; V.jarAt = T0; if (V.jar < MIND.brutal || prangs.some(q => T0 - q.at < 5 && Math.hypot(q.x - V.x, q.z - V.z) < 25)) return; if (prangs.push({ x: V.x, z: V.z, at: T0 }) > 8) prangs.shift(); if (net.guest) return netNow({ prang: [q2(V.x), q2(V.z)] }); witness('crash', V.x, V.z);
};
const flattened = (p, v) => { const V = v.by || v.car, who = driverOf(v.by), mine = !!who; witness('runover', p.x, p.z, { victim: p, V: mine || v.car ? V : null, mine, who }); }; // no driver to blame if a wreck did it
const decide = (p, w) => {
  const you = w.who || me, d = Math.hypot(w.x - p.x, w.z - p.z), n = nerveOf(p), sore = T0 - (p.hitAt ?? -99) < 60; if (p.foe || p.rag) return;
  if (w.k === 'assault' || w.mine) recall(p, 1, you); // they'll know you again
  const tend = () => w.victim && (p.kind ??= Math.random() < MIND.kind) && n > .3 && peds.filter(q => q.mood?.k === 'tend' && q.mood.who === w.victim).length < MIND.tenders && (p.mood = { k: 'tend', who: w.victim, until: T0 + 45, by: w.k === 'assault' || w.mine || w.by, from: you }); // someone kind goes to help, once it's safe
  if (w.k === 'assault') {
    const helping = peds.filter(q => q.aid && q.foe).length; // it's easier to be brave when somebody else already is
    if (!(n > MIND.nerve - helping * .05 && helping < MIND.helpers) && tend()) { p.flee = 0; p.wait = false; return; }
    if (n > MIND.nerve - helping * .05 && helping < MIND.helpers && !sore && you.on && !you.car && !you.rag) { p.foe = p.brave = true; p.vs = you === me ? null : you; p.aid = w.victim || true; p.downs = 0; p.flee = 0; p.fright = p.mood = null; p.wait = false; Object.assign(bodyOf(p), { m: null, dir: null, open: 0, todo: 0, stuck: 0, cover: -99, sly: false, next: T0 + .2 }); return; }
  } else if (w.k === 'runover') {
    if (n > MIND.nerve && w.V && !sore && peds.filter(q => q.mood?.k === 'chase').length < MIND.chasers) { p.flee = 0; p.wait = false; p.mood = { k: 'chase', V: w.V, mine: w.mine, who: you, until: T0 + span(MIND.chase), v: span(MIND.pace) }; return; }
    if (tend()) { p.flee = 0; p.wait = false; return; }
  } else if (w.k === 'down') { if (tend()) { p.wait = false; return; } p.mood = null; return; }
  else { // a crash: get clear if they're too near, then stop and stare
    const m = { k: 'stare', x: w.x, z: w.z, for: span(MIND.stare), gasp: Math.random() < MIND.gasp }; p.mood = d < MIND.safe ? { k: 'bolt', x: w.x, z: w.z, far: MIND.safe + 1.5, until: T0 + 3, v: 3.4, then: m } : m; return;
  }
  p.mood = null; scare(p, 4 + Math.random() * 4, 0, w.x, w.z);
};
const rejoin = (p, x, z) => { // find the nearest path to walk on; if there's something to get away from, set off the other way
  let best = 1e9, to = null; const try1 = (q, s, o) => { const d = (q[0] - p.x) ** 2 + (q[1] - p.z) ** 2; if (d < best) { best = d; to = { s, ...o }; } };
  for (const e of footways) { const b = e.bb ||= e.p.reduce((a, q) => [Math.min(a[0], q[0]), Math.min(a[1], q[1]), Math.max(a[2], q[0]), Math.max(a[3], q[1])], [1e9, 1e9, -1e9, -1e9]); if (p.x < b[0] - 30 || p.z < b[1] - 30 || p.x > b[2] + 30 || p.z > b[3] + 30) continue; for (const side of [0, 1]) { const lo = Math.min(e.walk[0][side], e.len / 2), hi = Math.max(e.len - e.walk[1][1 - side], e.len / 2); for (let s = lo; s <= hi; s += 2) try1(G.lane(e, 0, s, (side ? 1 : -1) * wOff(e)), s, { e, side }); } }
  for (const t of trails) for (let i = 0; i < t.length; i += 3) try1(t[i], i, { trail: t }); if (!to || best > 3600) return;
  Object.assign(p, { arc: null, trail: to.trail || null, s: to.s, d: 0, cross: false, wait: false, zebra: false, jam: 0, chk: 0, ox: undefined }); if (!to.trail) Object.assign(p, { e: to.e, side: to.side, lat: to.side ? 1 : -1 }); else p.d = Math.random() * 2 | 0;
  if (x === undefined ? !to.trail && Math.random() < .5 : towards(p, x, z)) aboutTurn(p);
};
const towards = (p, x, z) => { const a = pedAt(p), s = p.s; p.s += p.trail && p.d ? -4 : 4; const b = pedAt(p); p.s = s; return (b[0] - a[0]) * (x - a[0]) + (b[1] - a[1]) * (z - a[1]) > 0; }; // does their way lead there?
const losing = p => p.hp !== undefined && T0 - (p.hitAt ?? -99) < BRAWL.forget && p.hp <= (p.limit ??= Math.round(span(MIND.limit))) && p.hp / BRAWL.them < (rival(p).hp ?? BRAWL.you) / BRAWL.you - .1;
const yieldNow = p => { p.foe = false; p.aid = null; p.downs = 0; p.gaveUp = T0; p.fright = null; Object.assign(p.br, { m: null, dir: null, open: 0, todo: 0, cover: -99, sly: false, seen: -99 }); const o = rival(p); p.mood = { k: 'bolt', x: o.x, z: o.z, from: o, far: 22, until: T0 + 4, v: 6 }; };
const beaten = p => T0 - (p.gaveUp ?? -99) < 40;
const NOWHERE = [0, 0, 0, false], face = (p, x, z, dt, k = 7) => { p.ry = turn(p.ry, Math.atan2(x - p.x, z - p.z), 1 - Math.exp(-dt * k)); };
const strike1 = (p, V, dt) => { // hammering on the car
  const b = bodyOf(p); b.seen = T0; if (!b.m) { if (T0 < (b.next || 0)) return; const i = (b.combo = (b.combo || 0) + 1) % 2; Object.assign(b, { m: MOVES[COMBO[i]], mv: i, n: (b.n || 0) + 1, ask: 0, t: 0, from: 0, dir: null, landed: false }); }
  b.t += dt * .85; if (!b.landed && b.t >= b.m.hit) { b.landed = true; thud(.03, heardAt(V.x, V.z)); if (V === me.car) me.shake = Math.max(me.shake || 0, .035); } if (b.t >= b.m.end) { b.m = null; b.next = T0 + .15 + Math.random() * .4; }
};
const headFor = (p, x, z, dt) => { // run straight there, round whatever's in the way
  const dx = x - p.x, dz = z - p.z, d = Math.hypot(dx, dz) || 1e-4, q = steer(p, dx / d, dz / d), m = p.mood; m.stuck = q && p.va > .8 ? 0 : (m.stuck || 0) + dt; return q ? [q[0], q[1], d, true] : NOWHERE;
};
// ---------- wave two: remembering you, helping the fallen, drivers who get out ----------
const memOf = (p, o) => o === me ? p.mem : p.mems?.[o.id], recall = (p, w, o = me) => { const was = memOf(p, o), r = !was || was.w <= w || T0 - was.at > MIND.remember ? { w, at: T0 } : was; r.at = T0; if (o === me) p.mem = r; else (p.mems ||= {})[o.id] = r; }; // they remember each player separately. // w: 1 saw what you did, 2 you did it to them
const onFoot = (o = me) => o.on && !o.car && !o.fly && !o.act && !o.rag && !(o === me && ed.on) && o.y < 2;
const spot1 = p => { // do they recognise you, now, here?
  if (!p.mem && !p.mems || p.mood || p.mull || p.foe || p.rag || p.hurt || p.flee > 0) return; if (p.mem && T0 - p.mem.at > MIND.remember) p.mem = null; const known = (mates.length ? [me, ...mates] : [me]).filter(o => { const r = memOf(p, o); return r && T0 - r.at <= MIND.remember && onFoot(o); }); if (!known.length) return; if (T0 - (p.metAt ?? -99) < MIND.again || (p.look = (p.look || 0) + 1) % 20) return;
  const you = known.filter(o => { const dx = o.x - p.x, dz = o.z - p.z; return Math.hypot(dx, dz) <= MIND.know && Math.abs(off(Math.atan2(dx, dz), p.ry)) <= 1.6 && sightline(p.x, p.z, o.x, o.z); }).sort((a, b) => Math.hypot(a.x - p.x, a.z - p.z) - Math.hypot(b.x - p.x, b.z - p.z))[0]; if (!you) return; const r = memOf(p, you); p.metAt = T0; const n = nerveOf(p) + (r.w > 1 ? .15 : 0);
  p.wait = false; p.mood = n > MIND.square ? { k: 'square', who: you, until: T0 + 7 } : n < MIND.shy ? { k: 'bolt', from: you, far: 16, until: T0 + 5, v: 3.6 } : { k: 'stare', who: you, for: 3 + Math.random() * 2, near: 11 };
};
const driverOut = (p, V, o) => { // a driver whose car has been wrecked or taken, standing beside it
  const you = o.who || me; p.nerve = Math.random(); p.mem = p.mems = null; const n = p.nerve; if (o.mine) recall(p, 2, you); p.flee = 0;
  if (o.mine && n > MIND.driver[0]) p.mood = { k: 'chase', V: o.jack ? you.car || { ...V, v: 0 } : V, mine: true, who: you, until: T0 + span(MIND.chase) + 4, v: span(MIND.pace) };
  else if (n > MIND.driver[1]) p.mood = { k: 'stare', x: V.x, z: V.z, for: 4 + Math.random() * 3, shake: o.mine, gasp: !o.mine, back: true };
  else p.flee = 9;
};
const bend = (p, dt, k) => { p.low = lerp(p.low || 0, k, 1 - Math.exp(-dt * 5)); if (p.low < .01) p.low = 0; }; // crouching down beside someone
const mind = (p, dt) => { // what they're up to, if it isn't just walking along; called when they aren't fighting
  p.pace = 0; if (p.br) p.br.pose = null; if (p.low && p.mood?.k !== 'tend') bend(p, dt, 0); spot1(p); if (p.aid && !p.foe) { p.aid = null; if (!p.mood) rejoin(p, rival(p).x, rival(p).z); }
  const w = p.mull; if (w && T0 >= w.at && !p.hurt && !(w.k === 'crash' && p.cross && T0 - w.at < 6)) { p.mull = null; decide(p, w); } // nobody stops to stare in the middle of the road
  const c = p.fear; if (c && !(p.flee > 0)) p.fear = null; else if (c && !p.mood && !p.cross && T0 - c.at > .8) { c.at = T0; const x = c.x ?? rival(p).x, z = c.z ?? rival(p).z; if (Math.hypot(x - p.x, z - p.z) < 14 && towards(p, x, z)) { aboutTurn(p); c.at += 1; } } // still running the right way?
  const m = p.mood; if (!m || p.foe) return null; p.waited = 0; const you = m.who || me; // the player it's about
  if (m.k === 'bolt') { // straight away from it, then back to a path and keep going
    const a = m.from || m, dx = p.x - a.x, dz = p.z - a.z, d = Math.hypot(dx, dz) || 1; p.pace = m.v;
    if (d > m.far || T0 > m.until || m.stuck > .5) { p.mood = m.then || null; if (!m.then) { rejoin(p, a.x, a.z); p.flee = 5 + Math.random() * 4; p.fear = { x: m.from ? undefined : a.x, z: m.from ? undefined : a.z, at: T0 }; } return m.then ? NOWHERE : null; } return headFor(p, p.x + dx / d * 6, p.z + dz / d * 6, dt);
  }
  if (m.k === 'stare') {
    if (p.flee > 0) { p.mood = null; return null; } m.t = (m.t || 0) + dt; if (m.who) { m.x = m.who.x; m.z = m.who.z; } face(p, m.x, m.z, dt, 5); if (m.t > m.for || m.near && Math.hypot(m.x - p.x, m.z - p.z) > m.near) { p.mood = null; if (m.back) rejoin(p); return null; }
    if (m.shake || m.gasp && m.t < m.for * .7) { bodyOf(p).seen = T0; p.br.pose = m.shake ? 'shake' : 'gasp'; } return NOWHERE;
  }
  if (m.k === 'square') { // walk up to you, guard up, and stand there: your move
    const dx = you.x - p.x, dz = you.z - p.z, d = Math.hypot(dx, dz); bodyOf(p).seen = T0; face(p, you.x, you.z, dt, 9);
    if (!onFoot(you) || d > 14 || T0 > m.until) { p.mood = { k: 'stare', who: you, for: 2.4, shake: true, near: 25, back: true }; return NOWHERE; }
    m.close = d < 2.3 ? (m.close || 0) + dt : 0; if (m.close > 2.5) { p.mood = null; p.foe = p.brave = true; p.vs = you === me ? null : you; p.downs = 0; Object.assign(bodyOf(p), { m: null, dir: null, open: 0, todo: 0, stuck: 0, cover: -99, sly: false, next: T0 }); return NOWHERE; } // you stood your ground, so here it comes
    if (d > 1.8) { p.pace = d > 5 ? 2.2 : 1.4; return headFor(p, you.x, you.z, dt); } return NOWHERE;
  }
  if (m.k === 'tend') { // hang back while it's dangerous, then go and crouch beside them until they're up
    const v = m.who, by = m.from || me, at = v.rag ? v.rag.p[0] : v, dx = at.x - p.x, dz = at.z - p.z, d = Math.hypot(dx, dz), risky = m.by && onFoot(by) && Math.hypot(by.x - at.x, by.z - at.z) < MIND.wait || v.foe;
    if (T0 > m.until || !v.rag && (m.t || v.foe || T0 - m.until > -40 && !v.hurt && T0 - (v.hitAt ?? -99) > 4)) { p.mood = null; rejoin(p); return null; } // they're up, or it's over
    if (risky && d < 4) { p.mood = { k: 'bolt', from: by, far: MIND.wait + 3, until: T0 + 3, v: 4.5, then: m }; return null; }
    if (risky || !v.rag) { face(p, at.x, at.z, dt, 4); if (d < MIND.wait - 2 && !v.rag) return headFor(p, p.x - dx, p.z - dz, dt); return NOWHERE; } // keep back and watch
    if (d > 1.3) { p.pace = d > 6 ? 3.4 : 1.6; m.stuck = 0; const R = v.rag; if (R.t < 25 && d < 30) R.lie = Math.max(R.lie, R.still + 1.5); return headFor(p, at.x, at.z, dt); } // they stay down for the help that's coming
    m.t = (m.t || 0) + dt; face(p, at.x, at.z, dt, 6); bend(p, dt, 1); bodyOf(p).seen = T0; p.br.pose = 'tend'; v.rag.lie = Math.min(v.rag.lie, v.rag.still + Math.max(.2, 3.5 - m.t)); return NOWHERE; // a few moments with someone beside them, and they're back up
  }
  // after the car
  p.flee = 0; if (m.mine && you.car) m.V = you.car; const V = m.V, foot = m.mine && !you.car && !you.act && you.on, dMe = Math.hypot(you.x - p.x, you.z - p.z);
  if (foot && !you.rag && !you.fly && dMe < 13 && Math.abs(you.y - (p.y || 0)) < 2) { p.mood = null; p.foe = p.brave = true; p.vs = you === me ? null : you; p.aid = p; p.downs = 0; Object.assign(bodyOf(p), { m: null, dir: null, open: 0, todo: 0, stuck: 0, cover: -99, sly: false, next: T0 }); return NOWHERE; } // you got out: now it's personal
  const x = foot && dMe < 40 ? you.x : V.x, z = foot && dMe < 40 ? you.z : V.z, d = Math.hypot(x - p.x, z - p.z), sp = V.v?.lengthSq ? Math.hypot(V.v.x, V.v.z) : V.v || 0, by = !foot && !!pushOut(boxOf(V), p.x, p.z, 1);
  if (by && sp < 2.5) { m.bang = (m.bang || 0) + dt; m.stuck = 0; if (m.bang < 9) { m.until = Math.max(m.until, T0 + 2); face(p, x, z, dt, 10); strike1(p, V, dt); return NOWHERE; } }
  else if (p.br?.m) p.br.m = null;
  if (T0 > m.until || d > MIND.lost || m.stuck > 2 || m.bang >= 9 || V.y < -1.5) { p.mood = { k: 'stare', x, z, for: 2.6, shake: true, back: true }; return NOWHERE; } // gives up, and lets them know it
  p.pace = m.v; return headFor(p, x, z, dt);
};

// ---------- other players: people sharing this world. Stand-ins for now (riverview.buddy); a network connection drives them later ----------
const MATE = { cols: ['#2f6fd0', '#2e9a4a', '#e0a21a', '#8a3fc4', '#e06a1a', '#19a0a8', '#d0408a'], keep: 60, tag: 120, show: 170 }; // jacket colours; metres within which nothing near another player gets recycled; how far off you can see their name and them
const NONE = [], drv = () => { const mine = me.car && !me.pas; if (!mates.length && !netV.size) return mine ? [me.car] : NONE; const l = mine ? [me.car] : []; for (const m of mates) if (m.car && !m.pas) l.push(m.car); for (const V of netV.values()) l.push(V); return l; }; // (on a guest, the host's wrecks count too) // every vehicle someone is driving
const feet = () => { const l = me.on && !me.car ? [me] : []; for (const m of mates) if (!m.car) l.push(m); return l; }; // every player on foot
const avPath = o => { const p = []; while (o && o !== hero) { p.unshift(o.parent.children.indexOf(o)); o = o.parent; } return p; }, avAt = (r, p) => p.reduce((o, i) => o.children[i], r);
const recolour = (root, col) => { // their own jacket colour, so you can tell players apart
  if (col === JK) return; // red is how it comes
  const from = [C(JK), C('#a51a22')], to = [C(col), C(col).multiplyScalar(.8)];
  root.traverse(o => { if (!o.geometry?.attributes?.color) return; o.geometry = o.geometry.clone(); o.userData.own = true; const c = o.geometry.attributes.color; for (let i = 0; i < c.count; i++) for (let k = 0; k < 2; k++) if (Math.abs(c.getX(i) - from[k].r) + Math.abs(c.getY(i) - from[k].g) + Math.abs(c.getZ(i) - from[k].b) < .03) { c.setXYZ(i, to[k].r, to[k].g, to[k].b); break; } c.needsUpdate = true; });
};
let worn = JK; const redKit = new Map(); // your own jacket: red, unless the game you've joined gave you another colour
const wear = col => {
  if (col === worn) return; for (const [o, g] of redKit) { o.geometry.dispose(); o.geometry = g; } redKit.clear(); worn = col; if (col === JK) return;
  hero.traverse(o => { if (o.geometry) redKit.set(o, o.geometry); }); recolour(hero, col); hero.traverse(o => { if (redKit.get(o) === o.geometry) redKit.delete(o); delete o.userData.own; });
};
const makeAvatar = col => { // a copy of you, in their colours
  const mine = worn; wear(JK); const was = hero.visible, root = hero.clone(true); wear(mine); hero.visible = was; root.visible = true; recolour(root, col); scene.add(root);
  return { root, heroIn: avAt(root, avPath(heroIn)), torso: avAt(root, avPath(torso)), headG: avAt(root, avPath(headG)), legs: legs.map(l => ({ hip: avAt(root, avPath(l.hip)), knee: avAt(root, avPath(l.knee)) })), arms: arms.map(a => ({ sh: avAt(root, avPath(a.sh)), el: avAt(root, avPath(a.el)) })) };
};
const tagOf = (name, col) => { // their name, floating over them
  const c = document.createElement('canvas'); c.width = 256; c.height = 64; const g = c.getContext('2d'); g.font = '700 34px "Barlow Condensed", sans-serif'; const w = Math.min(248, g.measureText(name).width + 34), x0 = (256 - w) / 2;
  g.fillStyle = 'rgba(18,20,24,.8)'; g.beginPath(); g.roundRect(x0, 10, w, 44, 10); g.fill(); g.fillStyle = col; g.fillRect(x0 + 9, 22, 6, 20); g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(name, 128 + 5, 33);
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; const s = new T.Sprite(new T.SpriteMaterial({ map: t, transparent: true, depthWrite: false, sizeAttenuation: false })); s.scale.set(.3, .075, 1); s.renderOrder = 9; scene.add(s); return s;
};
let mateN = 0;
const join = (o = {}) => { // another player arrives
  const i = mateN++, col = o.col || MATE.cols[i % MATE.cols.length], name = o.name || 'Player ' + (i + 2);
  const m = { id: o.id ?? 'm' + i, name, col, x: o.x ?? me.x + 2, z: o.z ?? me.z, y: o.y ?? 0, vx: 0, vy: 0, vz: 0, face: o.face ?? me.yaw + PI, ground: true, fly: false, car: null, gait: {}, pose: { tilt: 0, air: 0, fly: 0, run: 0 }, safe: [o.x ?? me.x, o.z ?? me.z],
    ctl: { vx: 0, vz: 0, jump: false, drive: { go: 0, steer: 0, hand: false } }, puppet: !!o.puppet, bot: o.bot || null, mate: true, on: true, f: { m: null, t: 0, st: 0, n: -1 }, box: 0, lx: 0, lz: 1, slip: [0, 0, 0], hurt: null };
  m.av = makeAvatar(col); m.tag = tagOf(name, col); mates.push(m); return m;
};
const leave = m => { const i = mates.indexOf(m); if (i < 0) return; forget(m); if (m.pas) unseat(m); if (m.car) { if (m.puppet && !net.host) { scrap(m.car); m.car = null; } else hopOut(m, true); } scene.remove(m.av.root); m.av.root.traverse(o => { if (o.userData.own) o.geometry.dispose(); }); scene.remove(m.tag); m.tag.material.map.dispose(); m.tag.material.dispose(); mates.splice(i, 1); };
const hopIn = (m, k = 0, col, ry = m.face - PI / 2) => { // into a vehicle: a kind (0 car, 1 van, ...) brings a fresh one, or one left behind
  if (m.car) return m.car; let V;
  if (typeof k === 'object') { V = k; const j = left.indexOf(V); if (j >= 0) { left.splice(j, 1); unsolid(V.b); V.b = null; upright(V); } else return null; }
  else V = makeRide(k, col || CARC[Math.random() * CARC.length | 0], m.x, m.z, ry);
  V.wreck = false; V.mate = m; if (V.dash) V.dash.visible = false; settle(V); m.car = V; m.ctl.drive = { go: 0, steer: 0, hand: false }; return V;
};
const hopOut = (m, force) => { // out of the vehicle, on whichever side there's room
  const V = m.car; if (!V) return true; const moving = V.v.length() > 4; if (!force && moving) return false; const w = SPEC[V.k].w / 2 + .6, l = V.len / 2 + .7; let spot;
  for (const [a, c] of [[0, w], [0, -w], [-l * .6, w], [-l * .6, -w], [l * .6, w], [l * .6, -w], [-l, 0], [l, 0]]) { const [x, z] = loc(V.x, V.z, V.ry, a, c), y = floorAt(x, z, V.y + .5); if (y > -1 && near(x, z).every(q => q.y0 > y + 1.7 || q.y1 <= y + .45 || !pushOut(q, x, z, .36))) { spot = [x, z, y]; break; } }
  if (!spot && !force) return false; if (!spot) spot = [V.x, V.z, Math.max(0, V.y)];
  const pas = m.pas; m.car = m.pas = null; if (!pas) { V.mate = null; V.puppet = false; V.from = m.id; V.fromAt = T0; if (moving || V.wheels < 3) letGo(V); else park(V); } Object.assign(m, { x: spot[0], z: spot[1], y: spot[2], vx: 0, vy: 0, vz: 0, face: V.ry + PI / 2, ground: true }); if (pas && moving && spot[2] < 1) mateFall(m, { v: [V.v.x * .9, 1, V.v.z * .9], legs: 1 }); return true;
};
const bump = (m, nx, nz) => { // keep another player out of walls, cars, the river and other people (your own hit(), for them)
  for (let pass = 0; pass < 2; pass++) for (const b of near(nx, nz)) { if (m.y >= b.y1 - .45 || m.y + 1.75 <= b.y0) continue; const p = pushOut(b, nx, nz, .38); if (p) [nx, nz] = p; }
  for (const V of [...loose, ...drv()]) if (Math.abs(V.y - m.y) < 1.5) { const p = pushOut(boxOf(V), nx, nz, .36); if (p) [nx, nz] = p; }
  { for (const c of carsAt(m.y)) { if ((nx - c.x) ** 2 + (nz - c.z) ** 2 > 40) continue; const p = pushOut(boxOf(c), nx, nz, .35); if (p) [nx, nz] = p; } const ok = (x, z) => dry(x + .4, z) && dry(x - .4, z) && dry(x, z + .4) && dry(x, z - .4); if (m.y < 1.2 && !ok(nx, nz) && ok(m.x, m.z)) { if (ok(nx, m.z)) nz = m.z; else if (ok(m.x, nz)) nx = m.x; else { nx = m.x; nz = m.z; } } }
  for (const o of feet()) if (o !== m && Math.abs(o.y - m.y) < 1.5) { const dx = nx - o.x, dz = nz - o.z, r = Math.hypot(dx, dz); if (r < .6 && r > 1e-4) { nx = o.x + dx / r * .6; nz = o.z + dz / r * .6; } }
  return [nx, nz];
};
const stride = (m, dt) => { // walking, running and jumping, from what they want to do (m.ctl)
  const c = m.ctl, k = 1 - Math.exp(-dt * (m.ground ? 9 : 2)); m.vx = lerp(m.vx, c.vx, k); m.vz = lerp(m.vz, c.vz, k); if (!Number.isFinite(m.vx) || !Number.isFinite(m.vz)) m.vx = m.vz = 0; if (c.jump && m.ground) { m.vy = 6.2; m.ground = false; } c.jump = false;
  const x0 = m.x, z0 = m.z, steps = Math.ceil(Math.hypot(m.vx, m.vz) * dt / .3) || 1; for (let i = 0; i < steps; i++) [m.x, m.z] = bump(m, m.x + m.vx * dt / steps, m.z + m.vz * dt / steps);
  if (m.ground && dt > 0) { const ax = (m.x - x0) / dt, az = (m.z - z0) / dt; if (Math.hypot(ax, az) < Math.hypot(m.vx, m.vz)) { m.vx = ax; m.vz = az; } }
  [m.x, m.z] = edge(m.x, m.z, 2);
  let g = dry(m.x, m.z) ? roadY(m.x, m.z) : -20; for (const b of near(m.x, m.z)) if (b.y1 <= m.y + .5 && b.y1 > g && pushOut(b, m.x, m.z, .15)) g = b.y1; g = Math.max(g, rampUp(m.x, m.z, m.y) || -20);
  m.vy -= 19 * dt; if (m.ground && m.vy <= 0 && m.y - g < .5) m.y = g; else m.y += m.vy * dt; if (m.y <= g) { m.y = g; m.vy = Math.max(0, m.vy); m.ground = true; } else m.ground = m.y - g < .02;
  if (m.ground && g > -1 && g < 1) m.safe = [m.x, m.z]; if (m.y < -4) { [m.x, m.z] = m.safe; m.y = m.vy = 0; }
  const v = Math.hypot(m.vx, m.vz); if (v > .4) m.face = turn(m.face, Math.atan2(m.vx, m.vz), 1 - Math.exp(-dt * 10)); gait(m.gait, m.ground ? v : 0, dt, .87);
};
const steady = (m, dt) => { // at the wheel
  if (m.pas) return carried(m);
  const V = m.car; if (!m.puppet) { const under = physics(V, dt, m.ctl.drive); if (under) { splash(V); m.car = null; scrap(V); const q = go(...V.dryAt); Object.assign(m, { x: q[0], z: q[1], y: 0, vx: 0, vy: 0, vz: 0, ground: true }); return; } }
  if (!m.puppet) { if ((V.U.y < .45 || V.wheels < 3) && V.v.length() < 1 && V.w.length() < 1) { V.bad = (V.bad || 0) + dt; if (V.bad > 1.8) upright(V, V.x, V.z); } else V.bad = 0; }
  Object.assign(m, { x: V.x, z: V.z, y: Math.max(0, V.y), vx: V.v.x, vz: V.v.z, face: V.ry + PI / 2 }); V.glow.visible = U.night.value > .01 && !V.broken[0]; V.lights.forEach((o, i) => o.visible = !V.broken[i]); if (V.dash) V.dash.visible = false;
};
const dress = (m, dt) => { // their body and name, drawn where they are (your third-person pose, for them)
  const av = m.av, d = Math.hypot(m.x - cam.position.x, m.z - cam.position.z), show = !m.car && d < MATE.show; av.root.visible = show; m.tag.visible = d < MATE.tag && !(m.car && m.car === me.car); m.tag.position.set(m.x, m.rag ? m.rag.p[0].y + 1.1 : m.car ? Math.max(0, m.car.y) + SPEC[m.car.k].h + .8 + (m.pas ? m.pas.i * .42 : 0) : m.y + 2.2, m.z); if (!show) return; if (m.rag) { heroSkin(m.rag.p, av); m.limp = true; return; } if (m.limp) { m.limp = false; heroRest(av, m.face); }
  const Gt = m.gait; if (!Gt.legs) return; const e = k => 1 - Math.exp(-dt * k), v = Math.hypot(m.vx, m.vz), air = !m.ground, run = Gt.r * Gt.amp, P = m.pose, k = e(12), acc = clamp(((v - (P.v ?? v)) / Math.max(dt, 1e-3)) * .02, -.12, .12); P.v = v;
  P.tilt = lerp(P.tilt, run * .17 + Gt.amp * .03 + acc, e(6)); P.air = lerp(P.air, air ? 1 : 0, k); P.run = lerp(P.run, run, k);
  av.root.position.set(m.x, m.y + .95, m.z); av.heroIn.position.y = -.95 + (Gt.pel - .88) * (1 - P.air); av.root.rotation.set(P.tilt, m.face, 0);
  const th = av.legs.map((l, i) => { const f = Gt.legs[i], [a, b] = legIK(.43, .44, f.reach, Gt.pel - f.y), still = 1 - P.air; l.hip.rotation.set(-a * still - P.air * (i ? .75 : .1), 0, 0); l.knee.rotation.x = b * still + .06 + P.air * (i ? 1.1 : .5); return a; });
  av.arms.forEach((a, i) => { const q = i ? 1 : -1; a.sh.rotation.set((th[i] - th[1 - i]) * lerp(.45, .6, Gt.r) * (1 - P.air) - P.air * .5, 0, q * (.07 + P.air * .45)); a.el.rotation.x = -.15 - (run * 1.35 + Gt.amp * .15) - P.air * .3; });
  av.torso.rotation.y = (th[0] - th[1]) * .14; av.headG.rotation.set(-P.tilt * .75, 0, 0);
  if (v > .15) { const c = Math.cos(m.face), s = Math.sin(m.face); m.lx = lerp(m.lx, (m.vx * c - m.vz * s) / v, k); m.lz = lerp(m.lz, (m.vx * s + m.vz * c) / v, k); }
  fightSkin({ B: av, f: m.f, g: Gt, face: m.face, air: P.air, box: m.box, lx: m.lx, lz: m.lz, hurt: m.hurt, slip: m.slip });
};
// a stand-in player for trying things out: 'follow' keeps you company (and drives after you), 'wander' tags along behind passers-by, 'drive' follows the traffic
const BOT = { gap: [2.5, 4], carGap: 11, far: 80 };
const leadCar = (V, l) => l.filter(c => Math.hypot(c.x - V.x, c.z - V.z) < 70 && (c.x - V.x) * Math.cos(V.ry) - (c.z - V.z) * Math.sin(V.ry) > 4).sort((a, b) => Math.hypot(a.x - V.x, a.z - V.z) - Math.hypot(b.x - V.x, b.z - V.z))[0];
const chaseIn = (m, t, gap) => { // drive after something: along the way it went (so corners aren't cut), keeping a gap
  const V = m.car, b = m.bot; if (b.after !== t) { b.after = t; b.crumbs = []; } const cr = b.crumbs, last = cr[cr.length - 1]; if (!last || Math.hypot(t.x - last[0], t.z - last[1]) > 2) cr.push([t.x, t.z]); if (cr.length > 80) cr.shift();
  const fx = Math.cos(V.ry), fz = -Math.sin(V.ry); while (cr.length > 1 && ((cr[0][0] - V.x) * fx + (cr[0][1] - V.z) * fz < 5 || Math.hypot(cr[0][0] - V.x, cr[0][1] - V.z) < 5)) cr.shift(); const aim = cr.length ? cr[0] : [t.x, t.z];
  const dx = t.x - V.x, dz = t.z - V.z, d = Math.hypot(dx, dz), er = off(Math.atan2(-(aim[1] - V.z), aim[0] - V.x), V.ry), ahead = Math.max(0, (dx * fx + dz * fz) / (d || 1)), their = (t.v?.isVector3 ? t.v.length() : t.v || 0) * ahead, sp = clamp(their + clamp((d - gap) * .6, -their - 2, 7), 0, 45) * clamp(1.35 - Math.abs(er) * .9, .3, 1); V.f ??= 0;
  m.ctl.drive = { go: clamp((sp - V.f) / 3, -1, 1), steer: clamp(er * 2.4, -1, 1) * (V.f < -.5 ? -1 : 1), hand: sp < .1 && V.f < 1 };
};
const think2 = (m, dt) => { // the stand-in's choices
  const b = m.bot, c = m.ctl; b.t = (b.t || 0) + dt;
  const chauffeur = me.pas?.o === m; if (b.mode === 'follow' && !chauffeur) {
    if (m.pas) return; if (me.car && !me.pas && !m.car && !b.own && me.car.v.length() < 3 && Math.hypot(me.x - m.x, me.z - m.z) < 12 && sitIn(m, me)) return; // ride with you if there's room, or follow in their own car
    if (me.car && !m.car) { if (Math.hypot(me.x - m.x, me.z - m.z) < 40) hopIn(m, isF1(me.car.k) ? 7 : sporty(me.car.k) ? me.car.k : 0, null, me.car.ry); else { c.vx = c.vz = 0; return; } }
    if (!me.car && m.car) { if (m.car.v.length() < 2) hopOut(m); else { m.ctl.drive = { go: -clamp(m.car.f / 3, -1, 1), steer: 0, hand: true }; return; } }
    if (m.car) return chaseIn(m, me.car, BOT.carGap);
    const sd = b.side ||= 1, fx = Math.cos(me.face ?? me.yaw + PI), fz = -Math.sin(me.face ?? me.yaw + PI); let tx = me.x + fx * 1.7 * sd, tz = me.z + fz * 1.7 * sd; if (near(tx, tz).some(q => q.y1 > me.y + .4 && q.y0 < me.y + 1.6 && pushOut(q, tx, tz, .4)) || !dry(tx, tz)) { b.side = -sd; tx = me.x - fx * 1.7 * sd; tz = me.z - fz * 1.7 * sd; } // walk beside you, not behind
    const dx = tx - m.x, dz = tz - m.z, d = Math.hypot(dx, dz) || 1; if (Math.hypot(me.x - m.x, me.z - m.z) > BOT.far) { const a = me.yaw; Object.assign(m, { x: me.x + Math.sin(a) * 6, z: me.z + Math.cos(a) * 6, y: me.y, vx: 0, vz: 0 }); return; } // left behind: catch up out of sight
    const you = Math.hypot(me.vx, me.vz), sp = d > 6 ? GAIT.run : d > 1.2 ? Math.max(GAIT.walk * .8, you * 1.15) : d > .4 ? you : 0; c.vx = dx / d * sp; c.vz = dz / d * sp; return;
  }
  if (b.mode === 'drive' || chauffeur) { if (!m.car) hopIn(m, b.k ?? 0); let l = b.lead; if (!l || !cars.includes(l) || Math.hypot(l.x - m.x, l.z - m.z) > 70) l = b.lead = leadCar(m.car, cars); if (!l) { m.ctl.drive = { go: 0, steer: 0, hand: true }; return; } return chaseIn(m, l, BOT.carGap); }
  if (m.car) { hopOut(m, true); return; } // wander
  let p = b.lead; if (!p || p.rag || p.flee > 0 || Math.hypot(p.x - m.x, p.z - m.z) > 30) p = b.lead = peds.filter(q => !q.rag && !q.foe && !q.mood && !q.trail && Math.hypot(q.x - m.x, q.z - m.z) < 60).sort((a, q) => Math.hypot(a.x - m.x, a.z - m.z) - Math.hypot(q.x - m.x, q.z - m.z))[0];
  if (!p) { c.vx = c.vz = 0; return; } const dx = p.x - m.x, dz = p.z - m.z, d = Math.hypot(dx, dz) || 1, sp = d > 8 ? GAIT.run : d > 3.5 ? GAIT.walk * 1.15 : d > 2.5 ? Math.min(GAIT.walk, p.va || 0) : 0; c.vx = dx / d * sp; c.vz = dz / d * sp;
};
const buddy = (mode = 'follow', o = {}) => { const a = me.yaw + PI / 2; return join({ name: 'Buddy', x: me.x + Math.sin(a) * 2, z: me.z + Math.cos(a) * 2, y: me.y, face: me.yaw + PI, ...o, bot: { mode, ...(o.bot || {}) } }); };
const moveMates = dt => { for (const m of [...mates]) { if (m.bot && !m.puppet) think2(m, dt); if (m.car) steady(m, dt); else if (!m.puppet) { if (m.rag) limp(m, dt); else { sore(m, dt); if (!m.rag) stride(m, dt); } } dress(m, dt); } share(dt); };
// share the city's people and traffic between the players, so nobody walks an empty town: every half second, if someone has far fewer around them, a few from the edges are moved their way, out of sight
const SHARE = { every: .5, peds: [150, 3], cars: [220, 2], fair: .6, clear: 60 }; // metres counted round each player and how many move at a time; the share that counts as fair; how near any player nothing may appear
let shareT = 0;
const share = dt => {
  if (!mates.length || ed.on || net.guest || (shareT += dt) < SHARE.every) return; shareT = 0; const who = [focus, ...mates];
  const fits = (x, z, need, R) => who.every(w => w === need || Math.hypot(w.x - x, w.z - z) > SHARE.clear) && unseen(x, z) && Math.hypot(need.x - x, need.z - z) > 35 && Math.hypot(need.x - x, need.z - z) < R * .9;
  for (const kind of ['peds', 'cars']) {
    const list = kind === 'peds' ? peds : cars.filter(c => !c.a), [R, n] = SHARE[kind], cnt = who.map(w => list.filter(o => Math.hypot(o.x - w.x, o.z - w.z) < R).length); let lo = 0, hi = 0; cnt.forEach((c, i) => { if (c < cnt[lo]) lo = i; if (c > cnt[hi]) hi = i; });
    if (cnt[lo] >= cnt[hi] * SHARE.fair - 1) continue; const need = who[lo]; let moved = 0;
    const spare = list.filter(o => kind === 'peds' ? !o.rag && !o.foe && !o.mood && !o.mull && !(o.flee > 0) && !o.hurt : !o.turn && !o.pass).map(o => [farOff(o.x, o.z), o]).filter(q => q[0] > SHARE.clear && unseen(q[1].x, q[1].z)).sort((a, b) => b[0] - a[0]);
    for (const [, o] of spare) { if (moved >= n) break; const was = { ...o };
      toward.at = need; let ok = false; try { for (let t = 0; t < 10 && !ok; t++) { if (kind === 'peds') { dropPed(o, 40); ok = fits(o.x, o.z, need, R); } else if (drop(o, 60)) { const q = G.lane(o.e, o.d, o.s, o.e.off); ok = fits(q[0], q[1], need, R); if (ok) { o.x = q[0]; o.z = q[1]; o.ry = ryOf(q[2], q[3]); carI[o.k].setMatrixAt(o.i, M0.makeScale(0, 0, 0)); carI[o.k].instanceMatrix.needsUpdate = true; } } } } finally { toward.at = null; }
      if (ok) moved++; else { for (const k in o) if (!(k in was)) delete o[k]; Object.assign(o, was); } }
  }
};

// ---------- playing together over your home network: one game hosts and runs the world, the others join it ----------
// The host's game runs everything: people, traffic, wrecks, the clock. A few times a second it tells each guest what is going on near them.
// Each game moves its own player (so walking and driving feel instant) and tells the others where it is. Needs the desktop app (self.rvNet).
const NETW = { port: 47896, rate: 15, send: 20, far: 230, delay: .12, lost: 6, ver: '08105e9ae92b', cols: [JK, '#2f6fd0', '#2e9a4a', '#e0a21a', '#8a3fc4', '#e06a1a', '#19a0a8', '#d0408a'] }; // port; snapshots and player updates a second; metres of world each guest is told about; seconds of smoothing; seconds of silence before giving up on someone
const netV = new Map(); // on a guest: the host's wrecks and left-behind vehicles, by id
const net = { role: null, guest: false, host: false, name: (() => { try { return localStorage.getItem('rv-name') || ''; } catch (_) { return ''; } })(), col: NETW.cols[0], ws: null, peers: new Map(), nid: 1, sendT: 0, out: [], hostName: '', status: '' };
const clock = () => performance.now() / 1000, q2 = v => Math.round(v * 100) / 100, q3 = v => Math.round(v * 1000) / 1000;
const colOf = V => V.col ||= '#' + V.body.material.color.getHexString();
const poseOf = V => [q2(V.p.x), q2(V.p.y), q2(V.p.z), q3(V.q.x), q3(V.q.y), q3(V.q.z), q3(V.q.w), q2(V.v.x), q2(V.v.y), q2(V.v.z)];
// smoothing: keep the last few reports, and show things a moment in the past, in between two of them
// (players' own reports carry the time they were made, so uneven delivery doesn't show as a jerky car)
const stamp = (m, t) => { if (!Number.isFinite(t)) return clock(); const lag = clock() - t; m.lag = m.lag === undefined || lag < m.lag || lag - m.lag > 1 ? lag : Math.min(lag, m.lag + .001); return t + m.lag; };
const netTrack = (o, a, key = '_nb', at = clock()) => { const b = o[key] ||= [], L = b[b.length - 1]; if (L && at <= L[0]) { o[key + 'At'] = clock(); return; } if (L && (Math.abs(a[0] - L[1]) > 25 || Math.abs(a[1] - L[2]) > 25)) b.length = 0; b.push([at, ...a]); while (b.length > 6) b.shift(); o[key + 'At'] = clock(); };
const sample = (o, ang, key = '_nb') => {
  const b = o[key]; if (!b || !b.length) return null; const t = clock() - NETW.delay; if (b.length === 1 || t <= b[0][0]) return b[b.length === 1 ? 0 : 0];
  let i = 1; while (i < b.length - 1 && b[i][0] < t) i++; const A = b[i - 1], B = b[i], k = Math.min(1.4, (t - A[0]) / Math.max(1e-3, B[0] - A[0]));
  return A.map((v, j) => j === 0 ? t : ang && ang.includes(j) ? v + Math.atan2(Math.sin(B[j] - v), Math.cos(B[j] - v)) * k : v + (B[j] - v) * k);
};
// ---------- what each player sends: where they are, and their vehicle if they're in one ----------
const stateOf = (o, isMe) => {
  const s = { t: q3(clock()), x: q2(o.x), y: q2(o.y || 0), z: q2(o.z), vx: q2(o.vx || 0), vz: q2(o.vz || 0), f: q3(isMe && !o.third && !o.car ? o.yaw + PI : o.face ?? 0), g: o.ground ? 1 : 0 };
  if (isMe) fightState(s); if (o.rag) s.R = o.rag.p.flatMap(v => [q2(v.x), q2(v.y), q2(v.z)]); if (o.pas) s[isMe && me.act ? 'q' : 'p'] = [idOf(o.pas.o), o.pas.i]; else if (o.car) s.c = { u: uidOf(o.car), k: o.car.k, col: colOf(o.car), p: poseOf(o.car), h: Math.round(o.car.hp), w: q2(o.car.st || 0), b: o.car.hand ? 1 : 0 }; return s;
};
const mateFrom = (m, s) => { m.s = s; const at = m.at = stamp(m, s.t); netTrack(m, [s.x, s.z, s.y, s.f, s.vx, s.vz], '_nb', at); if (s.c) netTrack(m, s.c.p, '_cb', at); if (s.R) netTrack(m, s.R, '_rb', at); };
const steerMate = (m, dt) => { // a remote player, drawn where they were a moment ago
  const s = m.s; if (!s) return; const a = sample(m, [4]); if (!a) return; mateFight(m, s, dt); if (m.pas && s.c) unseat(m);
  if (s.c && !m.car) { // they've got into something
    const V = makeRide(s.c.k, s.c.col, s.c.p[0], s.c.p[2], 0); V.col = s.c.col; V.uid = s.c.u; plateOn(V, plateOf(V.uid)); V.mate = m; V.puppet = true; if (V.dash) V.dash.visible = false; m.car = V; m._cb = null; netTrack(m, s.c.p, '_cb', m.at);
    { const L = netV.get(V.uid); if (L) { scrap(L); netV.delete(V.uid); } } for (const L of [...left, ...loose]) if (L.uid === V.uid) { if (L.b) { left.splice(left.indexOf(L), 1); unsolid(L.b); } else loose.splice(loose.indexOf(L), 1); scrap(L); } // back into the one they left: no twin
  }
  if (m.car && !m.pas && s.c?.u !== m.car.uid) { const V = m.car; m.car = null; m._cb = null; if (net.host) { V.from = m.id; V.fromAt = T0; V.puppet = false; V.mate = null; if (V.v.length() > 4) letGo(V); else park(V); } /* bailed out: it carries on without them */ else scrap(V); }
  if (seated(m, s)) return carried(m);
  if (m.car) { const V = m.car, c = sample(m, null, '_cb'); if (c) { V.p.set(c[1], c[2], c[3]); V.q.set(c[4], c[5], c[6], c[7]).normalize(); V.v.set(c[8], c[9], c[10]); V.w.set(0, 0, 0); axes(V); settle(V); V.hp = s.c?.h ?? 100; V.st = s.c?.w || 0; V.hand = !!s.c?.b; dentUp(V, true); smoky(V, dt); } m.x = V.x; m.z = V.z; m.y = Math.max(0, V.y); m.vx = V.v.x; m.vz = V.v.z; return; }
  if (s.R) { const r = sample(m, null, '_rb'), n = (r.length - 1) / 3; if (!m.rag) { m.rag = { p: Array.from({ length: n }, () => new V3()) }; thudFar(.3, Math.hypot(m.x - cam.position.x, m.z - cam.position.z), heardAt(m.x, m.z)); } for (let j = 0; j < n; j++) m.rag.p[j].set(r[1 + j * 3], r[2 + j * 3], r[3 + j * 3]); m.x = m.rag.p[0].x; m.z = m.rag.p[0].z; m.y = a[3]; m.vx = m.vz = 0; return; }
  if (m.rag) { m.rag = null; m._rb = null; }
  m.x = a[1]; m.z = a[2]; m.y = a[3]; m.face = a[4]; m.vx = a[5]; m.vz = a[6]; m.ground = !!s.g; gait(m.gait, m.ground ? Math.hypot(m.vx, m.vz) : 0, dt, .87);
};
// ---------- the host ----------
const peersOn = () => [...net.peers.values()].filter(p => p.m);
const sendTo = (p, o) => post(p.id, JSON.stringify(o)); // (far.js sorts out who came by join code)
const tellAll = (o, but) => { for (const p of peersOn()) if (p !== but) p.ev.push(o); };
const snapFor = p => { // everything near this guest
  const m = p.m, R = NETW.far, by = (x, z, r = R) => Math.abs(x - m.x) < r && Math.abs(z - m.z) < r, P = [], Gr = [], Cr = [], Vs = [], F = [], H = [], Dv = [];
  peds.forEach((q, i) => { if (!by(q.x, q.z)) return; if (q.rag) Gr.push([i, ...q.rag.p.flatMap(v => [q2(v.x), q2(v.y), q2(v.z)])]); else P.push([i, q2(q.x), q2(q.z), q2(q.y || 0), q3(q.ry), q.low ? q2(q.low) : 0]); if (q.rag) return; const f = fightRow(q, i, m); if (f) F.push(f); if (q.hurt) H.push([i, q.hurtN || 0, q2(q.hurt.t), q2(q.hurt.len), q2(q.hurt.dx), q2(q.hurt.dz), q2(q.hurt.k)]); });
  cars.forEach((c, i) => { if (by(c.x, c.z, R * 1.3)) Cr.push([i, q2(c.x), q2(c.z), q3(c.ry), q2(c.v), c.pn, q2(c.y || 0)]); });
  for (const V of [...loose, ...left]) { if (!by(V.x, V.z)) continue; Vs.push([uidOf(V), V.k, colOf(V), ...poseOf(V), Math.round(V.hp)]); Dv.push(V); }
  if (me.car && !me.pas) Dv.push(me.car); for (const o of mates) if (o.car && !o.pas) Dv.push(o.car);
  const pl = [{ id: 'host', name: net.name || 'Host', col: net.col, s: stateOf(me, true) }]; for (const o of mates) if (o !== m) pl.push({ id: o.id, name: o.name, col: o.col, s: o.puppet ? o.s : stateOf(o) });
  return { t: q2(T0), h: q3(hour), hs: timeHeld || ed.on ? 1 : 0, wx: wx.kind, tr: trains.map(t => q2(t.s)), P, G: Gr, F, H, C: Cr, V: Vs, D: giveDents(Dv, p.dn), pl, ev: p.ev.splice(0) };
};
const hostMsg = async (id, raw) => {
  const p = net.peers.get(id); if (!p) return; let o; try { o = JSON.parse(raw); } catch (_) { return; } p.last = clock();
  if (o.hello) {
    if (o.hello.ver !== NETW.ver) { sendTo(p, { no: 'That copy of the game is a different version from the host\'s. Both players need the same build.' }); setTimeout(() => kickOff(id), 300); return; }
    const used = new Set([net.col, ...mates.map(m => m.col)]), col = NETW.cols.find(c => !used.has(c)) || NETW.cols[id % NETW.cols.length], name = String(o.hello.name || '').slice(0, 20) || 'Player ' + (peersOn().length + 2);
    p.m = join({ id: 'p' + id, name, col, puppet: true, x: me.x + 2, z: me.z, y: me.y }); p.ev = []; p.dn = new Map(); if (o.s) mateFrom(p.m, o.s);
    const edits = self.rvEdits ? await self.rvEdits.all() : null;
    sendTo(p, { welcome: { you: 'p' + id, col, host: net.name || 'Host', t: q2(T0), h: q3(hour), at: [q2(me.x), q2(me.z), q2(me.y)], gone: parked.map((v, i) => v.gone ? i : -1).filter(i => i >= 0), f1: F1S.map(p => p.turn || 0), edits, laps: lapsAll() } });
    { const laps = takeLaps(o.hello.laps); if (laps) tellAll({ laps }, p); } say(name + ' has joined your game'); tellAll({ say: name + ' has joined' }, p); netUI(); return;
  }
  if (!p.m) return; const m = p.m; takeDents(o.D, p.dn);
  if (o.s) { const c = o.s.c, was = m.s?.c; mateFrom(m, o.s); if (c && was && Math.hypot(c.p[0] - was.p[0], c.p[2] - was.p[2]) > 60) makeRoom(c.p[0], c.p[2], KIND[c.k].len); } // they fast travelled in a vehicle: clear the traffic out of where they landed
  for (const e of o.ev || []) {
    if (e.laps) { const laps = takeLaps(e.laps, true); if (laps) tellAll({ laps }, p); } fromGuest(m, e); if (e.woke !== undefined) takeWoke(e.woke, p); if (e.ram) takeRam(e.ram, m);
    if (e.bump !== undefined) { const c = cars[e.bump], V = m.car; if (c && V) { if (e.into > 2.6) knock(c, V); else c.v = 0; } } // their car ran into the traffic
    if (e.jack !== undefined) { const c = cars[e.jack]; if (c) { if (!c.e.one) eject(c, c.e, c.d, c.s, { mine: true, jack: true, who: m }); relocate(c); } } // they took a car from the traffic: its driver gets out
    if (e.took !== undefined) { const V = parked[e.took]; if (V && !V.gone) { V.gone = true; unsolid(V.b); vanish(V); tellAll({ gone: e.took }, p); } }
  }
};
const dropPeer = id => { const p = net.peers.get(id); if (!p) return; net.peers.delete(id); if (p.m) { const n = p.m.name; leave(p.m); say(n + ' has left'); tellAll({ say: n + ' has left' }); } netUI(); };
const hostGame = async () => {
  if (!self.rvNet || net.role) return; net.status = 'Starting…'; netUI();
  try { const r = await self.rvNet.host(NETW.port); net.addrs = r.addrs; net.port = r.port; } catch (e) { net.status = 'Couldn\'t start hosting (' + e.message + '). Is another copy already hosting?'; netUI(); return; }
  net.role = 'host'; net.host = true; net.col = NETW.cols[0]; net.status = '';
  self.rvNet.on('join', (id, from) => { net.peers.set(id, { id, from, m: null, ev: [], last: clock() }); }); // (returns nothing: the app would try to copy it)
  self.rvNet.on('msg', (id, s) => hostMsg(id, s)); self.rvNet.on('leave', id => dropPeer(id));
  self.rvEditsSaved = all => tellAll({ edits: all }); // you changed the world: show the guests
  farOpen(); say('You\'re hosting. Others can join you now'); netUI();
};
const stopHosting = async () => { if (!net.host) return; for (const id of [...net.peers.keys()]) dropPeer(id); farStop(); await self.rvNet.stop(); net.role = null; net.host = false; self.rvEditsSaved = null; say('You\'ve stopped hosting'); netUI(); };
// ---------- a guest ----------
const netTell = e => { if (net.guest) net.out.push(e); };
net.bump = (c, into) => netTell({ bump: cars.indexOf(c), into: q2(into) }); net.jack = c => netTell({ jack: cars.indexOf(c) }); net.took = V => { const i = parked.indexOf(V); if (net.guest) netTell({ took: i }); else if (net.host) tellAll({ gone: i }); };
const joinGame = addr => {
  if (net.role) return; addr = String(addr || '').trim(); if (!addr) return; const code = codeOf(addr), url = 'ws://' + (/^\[.*\]:\d+$|^[^:\[\]]+:\d+$/.test(addr) ? addr : (addr.includes(':') && !addr.startsWith('[') ? '[' + addr + ']' : addr) + ':' + NETW.port);
  let ws; try { ws = code ? farJoin(code) : new WebSocket(url); } catch (_) { net.status = 'That doesn\'t look like an address'; netUI(); return; }
  net.role = 'joining'; net.ws = ws; net.status = code ? 'Looking for the game…' : 'Connecting to ' + addr + '…'; NETW.delay = code ? FAR.smooth : .12; netUI(); const give = setTimeout(() => { if (net.role === 'joining') { if (code && !ws.why) ws.why = ws.found ? FARNO : 'No answer from the join code service. Try again in a moment'; ws.close(); if (!code) net.status = 'No game found at ' + addr + '. Check the address, and that the host has pressed Host.'; } }, code ? FAR.wait * 1000 : 6000);
  ws.onopen = () => ws.send(JSON.stringify({ hello: { name: net.name, ver: NETW.ver, laps: lapsAll() }, s: stateOf(me, true) }));
  ws.onmessage = e => { let o; try { o = JSON.parse(e.data); } catch (_) { return; } if (o.no) { net.status = o.no; netUI(); return; } if (o.welcome) { clearTimeout(give); welcome(o.welcome); return; } if (net.guest) snapshot(o); };
  ws.onclose = () => { clearTimeout(give); if (net.guest) backHome('You\'ve lost the connection to ' + net.hostName + '\'s game'); else if (net.role === 'joining') { net.role = null; net.ws = null; if (code) { if (!/different version/.test(net.status)) net.status = ws.why || 'Couldn\'t connect'; } else if (!/^No game|different version/.test(net.status)) net.status = 'Couldn\'t connect to ' + addr; netUI(); } };
  ws.onerror = () => { };
};
const welcome = w => { // you're in: their world replaces yours
  net.role = 'guest'; net.guest = true; net.me = w.you; net.col = w.col; wear(w.col); /* you see yourself in the colour everyone else sees */ net.hostName = w.host; net.lastAt = clock(); net.status = '';
  if (me.car) { me.car.v.set(0, 0, 0); getOut(true); } lockTo?.(null);
  for (const V of [...loose, ...left]) { if (V.b) unsolid(V.b); scrap(V); } loose.length = left.length = 0; for (const m of [...mates]) leave(m); dentBook.clear(); net.dn = new Map();
  for (const p of peds) Object.assign(p, { rag: null, mood: null, mull: null, low: 0, br: null, foe: false, foeO: false, hurt: null, vs: null, mem: null, mems: null, _f: null, _h: null, _nb: null, _rb: null, _nbAt: 0, _rbAt: 0 }); for (const c of cars) { c._nb = null; c._nbAt = 0; }
  for (const i of w.gone || []) { const V = parked[i]; if (V && !V.gone) { V.gone = true; unsolid(V.b); vanish(V); } }
  takeLaps(w.laps);
  F1S.forEach((p, n) => { const turn = w.f1?.[n] || 0; if (!(w.gone || []).includes(parked.indexOf(p))) f1Back(p, turn); p.turn = turn; }); T0 = w.t; hour = w.h; if (w.edits && self.rvEdits) self.rvEdits.show(w.edits); $('bed').hidden = true; if (ed.on) ed.close?.();
  if (w.at) { me.x = w.at[0] + 1.8; me.z = w.at[1] + 1.2; me.y = w.at[2]; me.vx = me.vz = me.vy = 0; me.cy = me.y + 1.68; } // you arrive next to the host
  say('You\'ve joined ' + w.host + '\'s game'); netUI();
};
const snapshot = o => { // what the host says is going on round you
  if (o.now) { for (const e of o.now) fromHost(e); return; }
  const now = clock(), st = net.stat ||= { n: 0, gaps: [] }; if (st.at) { st.gaps.push(now - st.at); if (st.gaps.length > 300) st.gaps.shift(); } st.at = now; st.n++; net.lastAt = now; if (Math.abs(o.t - T0) > 2) T0 = o.t; else T0 += (o.t - T0) * .1; if (!!o.hs !== !!net.still || (o.wx | 0) !== (net.sky || 0)) { net.still = !!o.hs; net.sky = clamp(o.wx | 0, 0, 2); optTime(); } if (net.still || Math.abs(o.h - hour) > .05 && Math.abs(o.h - hour) < 23.9) hour = o.h;
  (o.tr || []).forEach((s, i) => { const t = trains[i]; if (t && Math.abs(t.s - s) > 1.5) t.s = s; });
  for (const a of o.P) { const p = peds[a[0]]; if (!p) continue; netTrack(p, [a[1], a[2], a[3], a[4]]); p.low = a[5]; p._rbAt = 0; p._f = p._h = null; }
  for (const a of o.F || []) if (peds[a[0]]) peds[a[0]]._f = a; for (const a of o.H || []) if (peds[a[0]]) peds[a[0]]._h = a;
  for (const a of o.G) { const p = peds[a[0]]; if (!p) continue; netTrack(p, a.slice(1), '_rb'); }
  for (const a of o.C) { const c = cars[a[0]]; if (c) { c.up = a[6] || 0; netTrack(c, [a[1], a[2], a[3], a[4]]); if (a[5] && a[5] !== c.pn) regTo(c, a[5]); } }
  takeDents(o.D, net.dn);
  for (const a of o.V) { if (me.car && !me.pas && me.car.uid === a[0]) continue; const tw = twinOf(a[0]); if (tw) { tw.twin = true; tw.hp = a[13]; netTrack(tw, a.slice(3, 13), '_vb'); continue; } let V = netV.get(a[0]); if (!V) { V = makeRide(a[1], a[2], a[3], a[5], 0); V.col = a[2]; V.uid = V.net = a[0]; plateOn(V, plateOf(V.uid)); V.lights.forEach(l => l.visible = false); V.glow.visible = false; if (V.dash) V.dash.visible = false; netV.set(a[0], V); } V.hp = a[13]; netTrack(V, a.slice(3, 13), '_vb'); }
  const here = new Set(); for (const q of o.pl) { here.add(q.id); let m = mates.find(x => x.id === q.id); if (!m) m = join({ id: q.id, name: q.name, col: q.col, puppet: true, x: q.s.x, z: q.s.z, y: q.s.y }); mateFrom(m, q.s); }
  for (const m of [...mates]) if (!here.has(m.id)) leave(m);
  for (const e of o.ev || []) { if (e.ram) takeRam(e.ram); if (e.back !== undefined) f1Back(F1S[e.back[0]], e.back[1]); if (e.say) say(e.say); if (e.laps) takeLaps(e.laps, true); if (e.gone !== undefined) { const V = parked[e.gone]; if (V && !V.gone) { V.gone = true; unsolid(V.b); vanish(V); } } if (e.edits && self.rvEdits) self.rvEdits.show(e.edits); }
};
const leaveGame = () => { if (!net.guest && net.role !== 'joining') return; const ws = net.ws; backHome('You\'ve left ' + (net.hostName || 'the') + '\'s game'); try { ws?.close(); } catch (_) { } };
const backHome = msg => { // back to your own city, where you are
  const was = net.guest; net.guest = false; net.col = JK; wear(JK); net.role = null; const ws = net.ws; net.ws = null; if (ws) ws.onclose = null; for (const m of [...mates]) leave(m); for (const V of netV.values()) scrap(V); netV.clear();
  if (was) { for (const p of peds) { Object.assign(p, { rag: null, _nb: null, _rb: null, low: 0, mood: null, mull: null, br: null, foe: false, foeO: false, hurt: null, vs: null, mem: null, mems: null, _f: null, _h: null }); dropPed(p, 30); } for (const c of cars) { c._nb = null; relocate(c); } self.rvEdits?.own(); $('bed').hidden = false; }
  say(msg); netUI();
};
// ---------- each frame ----------
const guestPeds = dt => {
  const now = clock();
  peds.forEach((p, i) => {
    const sx = p.x, sz = p.z;
    if (p._rb && now - (p._rbAt || 0) < .4) { const a = sample(p, null, '_rb'); if (a) { const n = (a.length - 1) / 3; if (!p.rag || p.rag.p.length !== n) p.rag = { p: Array.from({ length: n }, () => new V3()), ped: true, k: p.h, fresh: true }; if (p.rag.fresh) { p.rag.fresh = false; p.hurt = null; p.foe = false; if (p.br) p.br.m = null; thudFar(.25, Math.hypot(p.x - cam.position.x, p.z - cam.position.z), heardAt(p.x, p.z)); } for (let j = 0; j < n; j++) p.rag.p[j].set(a[1 + j * 3], a[2 + j * 3], a[3 + j * 3]); p.x = p.rag.p[0].x; p.z = p.rag.p[0].z; pedSkin(p, i); return; } }
    if (p.rag) { p.rag = null; p.g = {}; } // they're back on their feet
    if (!p._nb || now - (p._nbAt || 0) > 1) { p.x = p.z = -1e4; p.y = 0; } else { const a = sample(p, [4]); p.x = a[1]; p.z = a[2]; p.y = a[3]; p.ry = a[4]; } const on = guestFight(p, i, dt);
    const vx = (p.x - sx) / Math.max(dt, 1e-3), vz = (p.z - sz) / Math.max(dt, 1e-3), ok = Math.hypot(vx, vz) < 20 ? 1 : 0; p.va = lerp(p.va || 0, Math.min(8, Math.hypot(vx, vz) * ok), 1 - Math.exp(-dt * 10)); p.g ||= {}; gait(p.g, footwork(p, vx * ok, vz * ok, dt) / p.h, dt, .84); if (p.low) p.g.pel -= p.low * .36;
    drawPed(p, i, on);
  }); for (const k in pm) pm[k].instanceMatrix.needsUpdate = true;
};
const guestCars = () => { const now = clock(); for (const c of cars) { if (!c._nb || now - (c._nbAt || 0) > 1) { c.x = c.z = -1e4; c.v = 0; continue; } const a = sample(c, [3]); c.x = a[1]; c.z = a[2]; c.ry = a[3]; c.v = a[4]; const d = c.up && airAt(c.x, c.z, .6, c.up); if (d) { c.y = d.h; c.tilt = d.q.up * (d.q.fx * Math.cos(c.ry) - d.q.fz * Math.sin(c.ry)); } else c.y = c.tilt = 0; } };
const guestWrecks = dt => { const now = clock(); for (const [id, V] of netV) { if (now - (V._vbAt || 0) > 1.5) { scrap(V); netV.delete(id); continue; } const a = sample(V, null, '_vb'); V.p.set(a[1], a[2], a[3]); V.q.set(a[4], a[5], a[6], a[7]).normalize(); V.v.set(a[8], a[9], a[10]); axes(V); settle(V); dentUp(V, true); if (V.v.length() > .3) smoky(V, dt); } };
const netTick = dt => {
  if (!net.role) return; const now = clock();
  for (const m of mates) if (m.puppet) steerMate(m, dt);
  if (net.guest) {
    guestWrecks(dt); twins(dt); if (now - net.lastAt > NETW.lost) { const ws = net.ws; backHome('The host\'s game has stopped answering'); try { ws?.close(); } catch (_) { } return; }
    if ((net.sendT -= dt) <= 0 && net.ws?.readyState === 1 && !(net.ws.bufferedAmount > FAR.full)) { net.sendT = 1 / NETW.send; net.ws.send(JSON.stringify({ s: stateOf(me, true), D: giveDents([me.car && !me.pas ? me.car : null, ...loose, ...left], net.dn), ev: net.out.splice(0) })); }
  }
  if (net.host && (net.sendT -= dt) <= 0) { net.sendT = 1 / NETW.rate; for (const p of peersOn()) { if (now - p.last > NETW.lost) { kickOff(p.id); dropPeer(p.id); continue; } if (choked(p.id)) continue; /* a slow line: let it catch up rather than fall further behind */ const t = performance.now(), j = JSON.stringify(snapFor(p)), st = net.stat ||= { n: 0, ms: 0, bytes: 0 }; post(p.id, j); st.n++; st.ms = Math.max(st.ms * .98, performance.now() - t); st.bytes = st.bytes * .9 + j.length * .1; } }
};
// ---------- the Play together panel (desktop app only) ----------
const netUI = () => {
  const box = $('netbox'); if (!box || box.hidden) return; const nm = $('netname'); if (nm && document.activeElement !== nm) nm.value = net.name; const S = (id, v) => { const e = $(id); if (e) e.hidden = !v; };
  S('nethome', !net.role); S('nethost', net.host); S('netguest', net.guest || net.role === 'joining');
  $('netmsg').textContent = net.status; $('netmsg').hidden = !net.status;
  if (net.host) { $('netaddr').innerHTML = (net.addrs || []).map(a => '<b>' + a + '</b>').join(' or ') || '<b>this computer\'s address</b>'; $('netcode').textContent = net.code ? codeShow(net.code) : net.codeBad ? 'No code just now' : 'Getting a code…'; $('netcodeb').hidden = !net.code; $('netcodep').textContent = net.codeBad && !net.code ? 'Can\'t reach the join code service, so only people on your home network can join. Still trying.' : 'Give this to anyone you\'d like to join you, wherever they are.'; $('netwho').textContent = peersOn().length ? 'Playing with: ' + peersOn().map(p => p.m.name).join(', ') : 'Nobody has joined yet.'; }
  if (net.role === 'joining') $('netghead').textContent = 'Joining…'; else if (net.guest) { $('netghead').textContent = 'In ' + net.hostName + '\'s game'; $('netgwho').textContent = 'Also here: ' + mates.map(m => m.name).join(', '); }
};
if (self.rvNet) {
  const css = document.createElement('style'); css.textContent = '#netbox{position:fixed;top:70px;right:14px;width:min(330px,calc(100vw - 28px));background:#17191df2;color:#fff;border-radius:10px;padding:16px;font:16px/1.35 Barlow,Arial,sans-serif;box-shadow:0 6px 24px #0008;z-index:30}#netbox h2{font:700 24px/1 "Barlow Condensed",sans-serif;margin:0 0 10px}#netbox h3{font:700 18px/1 "Barlow Condensed",sans-serif;margin:14px 0 6px}#netbox p{margin:6px 0;color:#d2d0c8}#netbox label{display:block;font-size:14px;color:#d2d0c8;margin-bottom:4px}#netbox input{width:100%;box-sizing:border-box;font:16px Barlow,sans-serif;padding:9px 10px;border-radius:6px;border:1px solid #3a3e46;background:#22252b;color:#fff}#netbox .row{display:flex;gap:8px;margin-top:8px}#netbox .row button{flex:1}#netbox b{color:#fff}#netcode{font:700 34px/1.1 "Barlow Condensed",sans-serif;letter-spacing:.06em;color:#fff!important;user-select:text}#netmsg{background:#3a2a12;border-radius:6px;padding:8px 10px;color:#ffd58a!important}#netx{position:absolute;top:10px;right:10px;min-height:34px;padding:0 12px;background:#33373f}';
  document.head.appendChild(css);
  const box = document.createElement('div'); box.id = 'netbox'; box.hidden = true;
  box.innerHTML = '<button id="netx">Close</button><h2>Play together</h2><label for="netname">Your name</label><input id="netname" maxlength="20" placeholder="Your name"><p id="netmsg" hidden></p>' +
    '<div id="nethome"><h3>Host a game</h3><p>Others join your city, at home or over the internet.</p><div class="row"><button id="nethostb">Host</button></div><h3>Join a game</h3><label for="netaddr2">Join code, or the host\'s address at home</label><input id="netaddr2" placeholder="for example KTM-4PX"><div class="row"><button id="netjoinb">Join</button></div></div>' +
    '<div id="nethost" hidden><h3>You\'re hosting</h3><p id="netcode" aria-live="polite"></p><p id="netcodep"></p><div class="row"><button id="netcodeb" hidden>Copy code</button></div><p>On your home network they can also use <span id="netaddr"></span></p><p id="netwho"></p><div class="row"><button id="netstopb">Stop hosting</button></div></div>' +
    '<div id="netguest" hidden><h3 id="netghead"></h3><p id="netgwho"></p><div class="row"><button id="netleaveb">Leave</button></div></div>';
  document.body.appendChild(box); for (const k of ['keydown', 'keyup']) box.addEventListener(k, e => { if (e.target.tagName === 'INPUT') { e.stopPropagation(); if (k === 'keydown' && e.key === 'Enter' && e.target.id === 'netaddr2') joinGame(e.target.value); } });
  const nm = $('netname'); nm.value = net.name; nm.addEventListener('input', () => { net.name = nm.value.trim().slice(0, 20); try { localStorage.setItem('rv-name', net.name); } catch (_) { } });
  try { $('netaddr2').value = localStorage.getItem('rv-host') || ''; } catch (_) { }
  $('netjoinb').onclick = () => { const a = $('netaddr2').value; try { localStorage.setItem('rv-host', a.trim()); } catch (_) { } joinGame(a); };
  $('netcodeb').onclick = async () => { try { await navigator.clipboard.writeText(codeShow(net.code)); say('Code copied'); } catch (_) { say('Couldn\'t copy it. The code is ' + codeShow(net.code)); } }; $('nethostb').onclick = hostGame; $('netstopb').onclick = stopHosting; $('netleaveb').onclick = leaveGame; $('netx').onclick = () => { box.hidden = true; };
  const b = document.createElement('button'); b.id = 'bnet'; b.textContent = 'Play together'; $('tools').appendChild(b); b.onclick = () => { box.hidden = !box.hidden; if (!box.hidden) { document.exitPointerLock?.(); net.status = net.role ? net.status : ''; netUI(); } };
}

// ---------- playing over the internet: a join code finds the host, then the two games talk to each other directly ----------
// The service only introduces them (see joincodes/). After that nothing goes through it. Desktop app only: rvNet.joinAt gives its address.
const FAR = { wait: 25, smooth: .17, part: 60000, full: 48000, ping: 25, ice: [{ urls: 'stun:stun.cloudflare.com:3478' }] }; // seconds to wait for a connection; seconds of smoothing (home network is .12); longest single message; bytes queued before a snapshot is skipped
const farP = new Map(); let farId = 1000, farWs = null, farKey = null, farOn = false, farT = 0; // guests who came by code, by id; the host's line to the service
const codeOf = s => { const c = String(s || '').toUpperCase().replace(/[\s-]/g, ''); return /^[A-HJKMNP-RT-Z2-46-9]{6}$/.test(c) ? c : null; }, codeShow = c => c.slice(0, 3) + '-' + c.slice(3);
const farPipe = (ch, got) => { // whole messages over a channel that only takes them in pieces
  let buf = ''; ch.onmessage = e => { const s = e.data; if (typeof s !== 'string') return; if (s[0] !== '~') { got(buf + s.slice(1)); buf = ''; } else if ((buf += s.slice(1)).length > 4e6) { buf = ''; ch.close(); } };
  return s => { if (ch.readyState !== 'open' || ch.bufferedAmount > 2e6) return; let i = 0; while (s.length - i > FAR.part) { let j = i + FAR.part; if ((s.charCodeAt(j - 1) & 0xfc00) === 0xd800) j--; ch.send('~' + s.slice(i, j)); i = j; } ch.send('=' + s.slice(i)); };
};
const farPeer = tell => { // one direct connection, being set up; tell() passes details to the other side through the service
  const pc = new RTCPeerConnection({ iceServers: FAR.ice }); let line = Promise.resolve(); pc.onicecandidate = e => { if (e.candidate) tell({ c: e.candidate.toJSON() }); };
  const hear = o => line = line.then(async () => { if (pc.signalingState === 'closed') return; if (o.d) { await pc.setRemoteDescription(o.d); if (o.d.type === 'offer') { await pc.setLocalDescription(); tell({ d: pc.localDescription.toJSON() }); } } else if (o.c) await pc.addIceCandidate(o.c); }).catch(() => { }); // one at a time, in order
  return { pc, hear };
};
// ---------- the host ----------
const farDrop = id => { const p = farP.get(id); if (!p) return; farP.delete(id); clearTimeout(p.t); try { p.pc.close(); } catch (_) { } if (net.peers.has(id)) dropPeer(id); };
const farGuest = (from, o) => { // someone has typed your code
  let p = [...farP.values()].find(q => q.from === from);
  if (!p) {
    if (o.d?.type !== 'offer' || farP.size >= 8) return; const id = farId++; p = farPeer(m => { if (farWs?.readyState === 1) farWs.send(JSON.stringify({ to: from, ...m })); }); p.from = from; farP.set(id, p); p.t = setTimeout(() => { if (!p.up) farDrop(id); }, FAR.wait * 1000);
    p.pc.ondatachannel = e => { const ch = p.ch = e.channel; p.send = farPipe(ch, s => hostMsg(id, s)); ch.onclose = () => farDrop(id); const up = () => { if (p.up) return; p.up = true; net.peers.set(id, { id, from: 'code', m: null, ev: [], last: clock() }); }; if (ch.readyState === 'open') up(); else ch.onopen = up; };
    p.pc.onconnectionstatechange = () => { if (p.pc.connectionState === 'failed') farDrop(id); };
  }
  p.hear(o);
};
const farHost = async () => { // ask for a code, and keep listening for as long as you're hosting
  const at = await self.rvNet.joinAt?.(); if (!at || !net.host || !farOn) return; let ws; try { ws = new WebSocket(at + '/host' + (farKey ? `?code=${farKey.code}&key=${farKey.key}` : '')); } catch (_) { return; } farWs = ws; let beat;
  ws.onopen = () => { beat = setInterval(() => { if (ws.readyState === 1) ws.send('ping'); }, FAR.ping * 1000); };
  ws.onmessage = e => { let o; try { o = JSON.parse(e.data); } catch (_) { return; } if (o.no) { farKey = null; net.code = null; return; } if (o.code) { farT = 0; farKey = o; net.code = o.code; net.codeBad = false; netUI(); } else if (o.from) farGuest(o.from, o); };
  ws.onclose = () => { clearInterval(beat); if (farWs !== ws) return; farWs = null; if (!farOn) return; if (!net.code) net.codeBad = true; netUI(); farT = Math.min(60, (farT || 1) * 2); setTimeout(() => { if (farOn && !farWs) farHost(); }, farT * 1000); };
};
const farOpen = () => { farOn = true; farKey = null; farT = 0; net.code = null; net.codeBad = false; farHost(); };
const farStop = () => { farOn = false; const ws = farWs; farWs = null; try { ws?.close(); } catch (_) { } for (const id of [...farP.keys()]) farDrop(id); net.code = farKey = null; };
const post = (id, s) => { const p = farP.get(id); if (p) p.send?.(s); else self.rvNet?.send(id, s); }, kickOff = id => farP.has(id) ? farDrop(id) : self.rvNet.kick(id), choked = id => (farP.get(id)?.ch?.bufferedAmount || 0) > FAR.full;
// ---------- a guest: looks like a WebSocket to the rest of the game ----------
const farJoin = code => {
  const s = { readyState: 0, get bufferedAmount() { return ch?.bufferedAmount || 0; }, send: m => pipe?.(m), close: () => end() }; let ws = null, ch = null, pipe = null, pc = null, over = false;
  const end = why => { if (over) return; over = true; s.readyState = 3; if (why) s.why = why; try { ws?.close(); } catch (_) { } try { pc?.close(); } catch (_) { } s.onclose?.(); };
  (async () => {
    const at = await self.rvNet.joinAt?.(); if (over) return; if (!at) return end('Join codes aren\'t set up in this copy'); ws = new WebSocket(at + '/join/' + code); const mine = [], tell = m => { if (ws.readyState === 1) ws.send(JSON.stringify(m)); }, p = farPeer(tell); pc = p.pc;
    ws.onmessage = async e => {
      let o; try { o = JSON.parse(e.data); } catch (_) { return; } if (o.no) return end(o.no === 'full' ? 'Too many people are joining that game. Try again in a minute' : 'No game found with the code ' + codeShow(code) + '. Check it, and that the host is still hosting');
      if (o.ready) { s.found = true; ch = pc.createDataChannel('game'); pipe = farPipe(ch, m => s.onmessage?.({ data: m })); ch.onopen = () => { s.readyState = 1; try { ws.close(); } catch (_) { } s.onopen?.(); }; ch.onclose = () => end(); await pc.setLocalDescription(); tell({ d: pc.localDescription.toJSON() }); return; }
      p.hear(o);
    };
    ws.onclose = () => { if (s.readyState === 0 && !s.found) end('Couldn\'t reach the join code service. Check your internet connection'); };
    pc.onconnectionstatechange = () => { if (pc.connectionState === 'failed') end(s.readyState === 0 ? FARNO : undefined); };
  })().catch(() => end('Couldn\'t connect'));
  return s;
};
const FARNO = 'Found the game, but the two computers couldn\'t connect directly. One of the routers is probably blocking it';

// ---------- fighting together: punches between players, and between guests and the people of the host's city ----------
// Whoever is being punched decides whether it caught them, in their own game, so a dodge you made in time on your screen always counts.
// Your own punches land where you saw them land; the host then decides what they do to the person. These messages go at once, not with the next update.
const SPAR = { wait: .45, slip: .04 }; // seconds a guessed flinch stands before the host's word replaces it, how far into a dodge you can no longer be hit by a player
const POSES = [null, 'tend', 'gasp', 'shake'], moveOf = k => Object.hasOwn(MOVES, k) ? MOVES[k] : null;
const netNow = e => { if (net.guest && net.ws?.readyState === 1) net.ws.send(JSON.stringify({ ev: [e] })); };
const tellMate = (m, e) => { const p = peersOn().find(p => p.m === m); if (p) sendTo(p, { now: [e] }); };
const forget = m => { m.gone = true; if (lk.p === m) lockTo(null); if (fi.foe === m) fi.foe = null; for (const p of peds) { if (p.vs === m) { p.vs = null; if (p.foe) { p.foe = false; if (p.br) p.br.m = null; } } if (p.mood && (p.mood.who === m || p.mood.from === m)) { p.mood = null; rejoin(p); } if (p.mull?.who === m) p.mull = null; if (p.mems) delete p.mems[m.id]; } }; // a player has gone: nobody is left swinging at the air
// ---------- player against player ----------
const strikeMate = (o, m) => { // one of your punches reaches another player
  const dir = Math.atan2(o.x - me.x, o.z - me.z); o.sparAt = T0; if (net.guest) return netNow({ pv: [o.id, fi.name, q3(dir)] });
  if (o.puppet) tellMate(o, { pv: ['host', fi.name, q3(dir)] }); else struckThem(o, punchMate(o, me, m, dir), m);
};
const struckThem = (o, r, m) => { if (!r || !o) return; o.sparAt = T0; connects(m); if (r === 2) say('You knocked ' + o.name + ' down'); if (!net.guest) witness('assault', o.x, o.z, { who: me }); };
const takePunch = (from, m, dir) => { // another player's punch arrives: 0 it missed, 1 it landed, 2 it knocked you down
  if (!from || !me.on || me.car || me.rag || me.act || me.fly || ed.on || fi.slip && fi.slip.t > SPAR.slip || Math.hypot(from.x - me.x, from.z - me.z) > m.reach + 1.1) return 0;
  from.sparAt = T0; return punchMe(from, m, dir);
};
const struckPlayer = (o, p, m) => o === me ? punchMe(p, m) : punchMate(o, p, m);
// stand-ins can be hurt too
const punchMate = (o, p, m, way = Math.atan2(o.x - p.x, o.z - p.z)) => {
  if (o.car || o.rag) return 0; const dir = way + (m.side || 0), dx = Math.sin(dir), dz = Math.cos(dir); o.hp = (o.hp ?? BRAWL.you) - m.hp; o.hitAt = T0; thud(.04, heardAt(o.x, o.z));
  if (o.hp > 0) { o.hurt = { t: 0, len: .5 + m.hp * .08, dx, dz, v: m.v * .8, k: .5 + m.hp * .2 }; return 1; } o.hp = BRAWL.you; mateFall(o, { v: [dx * 2.6, 1, dz * 2.6], legs: .75, topple: [dx * 1.6, dz * 1.6] }); satisfied(o); return 2;
};
const mateFall = (m, o) => { const pts = m.av.root.visible && !m.limp ? heroJoints(m.av) : ragPose(RAG.rest, m.x, m.y, m.z, m.face), v = o.v; m.rag = ragMake(pts, pts.map((_, i) => { const k = RAG.legs.includes(i) ? o.legs ?? 1 : 1, u = RAG.top.includes(i) ? 1 : 0; return new V3(v[0] * k + (o.topple ? o.topple[0] * u : 0), v[1], v[2] * k + (o.topple ? o.topple[1] * u : 0)); })); Object.assign(m, { vx: 0, vz: 0, vy: 0, hurt: null }); };
const sore = (m, dt) => { // a stand-in on their feet: knocked about by cars and punches, and mending
  const k = struckBy(m); if (k) { const s = Math.hypot(...k); return mateFall(m, { v: [k[0], 1.3 + s * .06, k[1]], legs: 1.35 }); } if (T0 - (m.hitAt ?? -99) > 6) m.hp = BRAWL.you;
  const h = m.hurt; if (h) { h.t += dt; if (h.t < .26) { const v = h.v * Math.exp(-h.t * 7); m.vx = h.dx * v; m.vz = h.dz * v; } if (h.t >= h.len) m.hurt = null; }
};
const limp = (m, dt) => { // a stand-in on the ground, then getting up, the way you do
  const R = m.rag, P = R.p; R.t += dt; if (R.up === undefined) {
    const fast = ragStep(R, dt); R.still = fast < .45 ? R.still + dt : 0; if (P[0].y < -1.2) { m.rag = null; [m.x, m.z] = m.safe; m.y = 0; return; }
    if (R.still > .8 && R.t > .8 || R.t > 12) { ragFrame(P); const h = rZ.y < 0 ? rv1.subVectors(P[2], P[0]) : rv1.subVectors(P[0], P[2]), g = Math.max(floorAt(P[0].x, P[0].z, P[0].y + .3), -STEP.drop); R.fy = Math.atan2(h.x, h.z); m.y = g; const [x, z] = bump(m, P[0].x, P[0].z); R.up = 0; R.from = P.map(p => p.clone()); R.at = [x, g, z]; }
  } else { R.up += dt; const u = R.up / 1.4, [x, g, z] = R.at, A = ragPose(RAG.crouch, x, g, z, R.fy), B = ragPose(RAG.rest, x, g, z, R.fy), a = ease(u / .5), b = ease((u - .5) / .5); P.forEach((p, i) => p.copy(R.from[i]).lerp(A[i], a).lerp(B[i], b)); if (u >= 1) { m.rag = null; Object.assign(m, { x, z, y: g, face: R.fy, ground: true }); return; } }
  m.x = P[0].x; m.z = P[0].z;
};
// ---------- how a player's fighting looks to everyone else ----------
const fightState = s => { // added to what you send about yourself
  if (me.fly) s.fl = 1; if (me.act) s.ac = 1; if (!me.on) s.off = 1; if ((me.hp ?? BRAWL.you) < BRAWL.you) s.hp = q2(me.hp);
  if (fi.m) s.a = [COMBO.indexOf(fi.name), q2(fi.t), fi.n]; if (fi.st > .02) s.st = q2(fi.st); if (lk.box > .02) s.b = q2(lk.box); if (fi.slip) s.sl = slipping().map(q2);
  const h = me.hurt; if (h) s.h = [me.hurtN || 0, q2(h.t), q2(h.len), q2(h.dx), q2(h.dz), q2(h.k)];
};
const NOSLIP = [0, 0, 0];
const mateFight = (m, s, dt) => { // and drawn from what they sent
  m.hp = s.hp ?? BRAWL.you; m.act = !!s.ac; m.fly = !!s.fl; m.on = !s.off; const f = m.f, e = k => 1 - Math.exp(-dt * k), a = s.a;
  if (a && a[2] !== f.n) { f.n = a[2]; f.m = MOVES[COMBO[a[0]]] || null; f.t = a[1] - NETW.delay; burst(3 / (1 + Math.hypot(m.x - cam.position.x, m.z - cam.position.z) * .15), 'bandpass', 500, 1700, .16, 1.6, heardAt(m.x, m.z)); }
  if (f.m && (f.t += dt) >= f.m.end) f.m = null; f.st = lerp(f.st, s.R || s.c ? 0 : s.st || 0, e(16)); if (f.st < .002) f.st = 0; m.box = lerp(m.box, s.b || 0, e(12)); if (m.box < .002) m.box = 0; m.gait.box = m.box;
  m.slip = m.slip.map((v, i) => lerp(v, (s.sl || NOSLIP)[i], e(18))); const h = s.h;
  if (h && h[0] !== m.hn) { m.hn = h[0]; m.hurt = { t: h[1], len: h[2], dx: h[3], dz: h[4], k: h[5], v: 0 }; thudFar(.05, Math.hypot(m.x - cam.position.x, m.z - cam.position.z), heardAt(m.x, m.z)); } else if (m.hurt && (m.hurt.t += dt) >= m.hurt.len) m.hurt = null;
};
// ---------- the city's people, fighting ----------
const fightRow = (p, i, m) => { // what a guest needs to know to see somebody fight
  const b = p.br, foe = p.foe ? rival(p) === m ? 1 : 2 : 0; if (!b || !(foe || b.m || b.pose || b.st > .02)) return null;
  return [i, foe, b.m ? b.mv ?? 0 : -1, q2(b.t || 0), q2(b.from || 0), b.n || 0, (blocking(p) ? 1 : 0) | (p.flee > 0 ? 2 : 0), q2(b.st || 0), q2(b.off || 0), q2(b.wall || 0), T0 - (b.jolt ?? -99) < .3 ? q2(T0 - b.jolt) : -1, Math.max(0, POSES.indexOf(b.pose || null))];
};
const flinch = (p, m, dir) => { // show your punch landing straight away; the host's version follows a moment later
  p.hitAt = T0; if (thrown(p)) return; const a = dir + (m.side || 0); p._pre = T0 + SPAR.wait; p.hurt = { t: 0, len: .55 + m.hp * .1, dx: Math.sin(a), dz: Math.cos(a), v: 0, k: .6 + m.hp * .25 };
};
const guestFight = (p, i, dt) => { // on a guest: play out their punches, and judge the ones thrown at you
  const r = p._f, h = p._h, b = r || p.br ? bodyOf(p) : null, e = k => 1 - Math.exp(-dt * k);
  if (h && h[1] !== p._hn) { p._hn = h[1]; if (!(T0 < p._pre)) p.hurt = { t: h[2], len: h[3], dx: h[4], dz: h[5], k: h[6], v: 0 }; } if (p.hurt && (p.hurt.t += dt) >= p.hurt.len) p.hurt = null;
  p.foe = !!r && r[1] === 1; p.foeO = !!r && r[1] === 2; if (!b) return 0; p.flee = r && r[6] & 2 ? 1 : 0;
  if (r && r[2] >= 0 && r[5] !== b.n) { b.n = r[5]; b.m = MOVES[COMBO[r[2]]] || null; b.from = r[4]; b.t = Math.max(r[4], r[3] - NETW.delay * BRAWL.pace); b.dir = null; b.mine = r[1] === 1; b.landed = !!b.m && r[3] > b.m.hit + .15; if (b.from < 0) burst(3 / (1 + Math.hypot(p.x - cam.position.x, p.z - cam.position.z) * .15), 'bandpass', 460, 1500, .17, 1.5, heardAt(p.x, p.z)); }
  const m = b.m; if (m) {
    if ((!r || r[2] < 0) && !b.landed && b.t < m.hit - .1) { b.m = b.dir = null; } // the host says it was stopped
    else {
      b.t += dt * BRAWL.pace; const dx = me.x - p.x, dz = me.z - p.z;
      if (b.mine && b.dir == null && b.t >= m.hit - BRAWL.commit * BRAWL.pace) { const left = Math.max(.05, (m.hit - b.t) / BRAWL.pace), k = Math.min(BRAWL.lead * left, BRAWL.ahead / Math.max(Math.hypot(me.vx, me.vz), .01)); b.aim = b.dir = Math.atan2(dx + me.vx * k, dz + me.vz * k); } // committed: it goes there now, wherever you are
      if (!b.landed && b.t >= m.hit) {
        b.landed = true; if (b.mine) { const s = Math.sin(b.dir), c = Math.cos(b.dir), on = dx * s + dz * c; netNow({ pr: [i, b.n, on > 0 && on < m.reach && Math.abs(dx * c - dz * s) < m.wide && me.on && !me.rag && !me.car && !me.act && !me.fly && Math.abs(me.y - (p.y || 0)) < 1 && !wallAt(p.x + dx / 2, p.z + dz / 2) ? punchMe(p, m) : 0] }); }
        else if (!p.foeO) { thud(.03, heardAt(p.x, p.z)); if (me.car && Math.hypot(dx, dz) < 4) me.shake = Math.max(me.shake || 0, .035); } // hammering on a car
      }
      if (b.t >= m.end) b.m = b.dir = null;
    }
  }
  b.turn = lerp(b.turn || 0, b.dir != null ? 1 : 0, e(16)); if (b.turn > .01 && b.aim !== undefined) p.ry = turn(p.ry, b.aim, b.turn);
  b.cover = r && r[6] & 1 ? T0 + .3 : -99; b.sly = false; b.st = lerp(b.st || 0, r ? r[7] : 0, e(16)); b.off = lerp(b.off || 0, r ? r[8] : 0, e(14)); b.wall = lerp(b.wall || 0, r ? r[9] : 0, e(20)); if (b.wall < .002) b.wall = 0; b.pose = r ? POSES[r[11]] : null; if (r && r[10] >= 0 && T0 - (b.jolt ?? -99) > .3) b.jolt = T0 - r[10]; return b.st;
};
// ---------- the messages ----------
const fromGuest = (m, e) => { // the host hears what a guest did
  if (e.sw) heat(m);
  if (e.pb !== undefined) { const p = peds[e.pb]; if (p && blocking(p)) { p.br.jolt = p.br.seen = p.hitAt = T0; p.br.cover = T0 + BRAWL.cool; } }
  if (e.pw) { const [i, k, dir] = e.pw, p = peds[i], M = moveOf(k); if (p && M && !p.rag && !m.rag && !m.car && Number.isFinite(dir) && Math.hypot(p.x - m.x, p.z - m.z) < 5) { if (blocking(p)) { p.br.jolt = p.br.seen = T0; p.br.cover = T0 + BRAWL.cool; } else wallop(p, M, dir, m); } }
  if (e.pr) { const [i, n, r] = e.pr, p = peds[i], b = p?.br; if (b?.ask && b.n === n && rival(p) === m) { b.ask = 0; if (r) b.stop = .05; else { b.todo = 0; b.open = BRAWL.open; } } if (r === 2) satisfied(m); }
  if (e.pv) { // one player punches another
    const [id, k, dir] = e.pv, M = moveOf(k), o = id === 'host' ? me : mates.find(q => q.id === id); if (!M || !o || o === m || m.car || m.rag || !Number.isFinite(dir)) return;
    if (o.puppet) return tellMate(o, { pv: [m.id, k, dir] }); const r = o === me ? takePunch(m, M, dir) : punchMate(o, m, M, dir); tellMate(m, { pvr: [id, r, k] }); if (r) witness('assault', o.x, o.z, { who: m });
  }
  if (e.pvr) { const [id, r, k] = e.pvr, M = moveOf(k); if (!M) return; if (id === 'host') return struckThem(m, r, M); const o = mates.find(q => q.id === id); if (o) { tellMate(o, { pvr: [m.id, r, k] }); if (r) witness('assault', m.x, m.z, { who: o }); } }
  if (e.prang && Math.hypot(e.prang[0] - m.x, e.prang[1] - m.z) < 30) witness('crash', e.prang[0], e.prang[1]);
};
const fromHost = e => { // a guest hears about punches between players
  const o = id => mates.find(m => m.id === id);
  if (e.pv) { const M = moveOf(e.pv[1]); if (M) netNow({ pvr: [e.pv[0], takePunch(o(e.pv[0]), M, e.pv[2]), e.pv[1]] }); }
  if (e.pvr) { const M = moveOf(e.pvr[2]); if (M) struckThem(o(e.pvr[0]), e.pvr[1], M); }
};

// ---------- passengers: riding in another player's vehicle ----------
// me.pas / m.pas = { o: who is driving, i: which seat }, and .car is then the driver's vehicle. The driver's game runs the vehicle; each passenger's game looks after its own seat.
const SEATS = (() => { // where each passenger's eyes are, in car space, after the driver's own seat (0)
  const own = SPEC.map(S => S.eye), pair = (x, y, z) => [[x, y, -z], [x, y, z]];
  return own.map((e, k) => k === VAN2 ? [e, [e[0], e[1], -e[2]]] : isCar(k) ? [e, [e[0], e[1], -e[2]], ...pair(-.95, 1.14, .36)] : k === 1 ? [e, [e[0], e[1], -e[2]], ...pair(-.3, 1.75, .42)]
    : k === 2 ? [e, ...pair(4.3, 3.65, .72), ...pair(3.3, 3.65, .72), ...pair(2.3, 3.65, .72), ...pair(1.3, 3.65, .72)] // the top deck, front seats first
      : isF1(k) ? [e] : k === 6 ? [e, ...pair(e[0] - .4, e[1], .46)] : [e, [e[0], e[1], -e[2]]]);
})();
const seatSide = (V, i) => SEATS[V.k][i][2] > 0 ? 1 : -1, myId = () => net.guest ? net.me : 'host', idOf = o => o === me ? myId() : o.id, whoIs = id => id === myId() ? me : mates.find(m => m.id === id);
const carOf = o => o && !o.pas && (o === me ? !me.act && me.car : mates.includes(o) && o.car) || null; // the vehicle this player is driving
const taken = V => { const s = new Set([0]); for (const m of mates) { if (m.pas && m.car === V) s.add(m.pas.i); if (m.want && carOf(whoIs(m.want[0])) === V) s.add(m.want[1]); } if (me.pas && me.car === V) s.add(me.pas.i); return s; };
const freeSeat = V => { const t = taken(V); return SEATS[V.k].findIndex((_, i) => !t.has(i)); };
const lifts = look => { for (const m of mates) { const V = carOf(m); if (V && V.v.length() < 3 && V.U.y > .8 && freeSeat(V) > 0) look(V, 'seat'); } }; // cars you could get into, for ride()
const sitDown = (V, o, i) => { me.car = V; me.pas = { o, i, ry: V.ry }; V.back = i > 1 && isCar(V.k); Object.assign(me, { vx: 0, vy: 0, vz: 0, boom: 0, looked: -9, jump: null }); hero.visible = false; };
const unseat = m => { m.pas = null; m.car = null; };
const turfed = V => { // the driver has got out, left, or gone in the river: so have you
  const { o } = me.pas, there = mates.includes(o), vel = me.pas.vel, sp = vel ? vel.length() : 0; if (me.act) { const d = V.door; me.act = null; if (d) { d.a = d.to = 0; doors.add(d); } }
  if (V.y < -.9) { me.car = me.pas = null; const q = go(V.x, V.z); Object.assign(me, { x: q[0], z: q[1], y: 0, vx: 0, vy: 0, vz: 0, cy: 1.68, boom: 0, ground: true, safe: [q[0], q[1]] }); me.face = me.yaw + PI; driveUI(); engine(0, 0, 0); if (there) say('Straight in the river!'); return; }
  if (sp > 5) { const now = V.v.clone(); V.v.copy(vel); bail(); V.v.copy(now); if (there) say(o.name + ' bailed out!'); } else { getOut(true); if (there) say(o.name + ' has got out, so you have too'); }
};
const ridden = dt => { // each frame as a passenger, once the vehicle has moved
  const P = me.pas, V = me.car; if (carOf(P.o) !== V) return turfed(V);
  if (mates.some(m => m.pas && m.car === V && m.pas.i === P.i && idOf(m) < myId())) { const i = freeSeat(V); if (i < 1) { getOut(true); say('That seat\'s taken'); return; } P.i = i; } // two of you went for the same seat
  const A = me.act; if (A) { if (V.v.length() < 2) return; if (A.kind === 'in' && A.path.length) { me.act = null; me.car = me.pas = null; hero.visible = me.third; me.boom = A.boom ?? me.boom; driveUI(); say(P.o.name + ' drove off without you'); return; } endAct(); driveUI(); if (!me.third) { me.yaw = V.ry - PI / 2; me.pitch = -.04; } } // they set off while you were climbing in
  Object.assign(me, { x: V.x, z: V.z, y: Math.max(0, V.y), vx: V.v.x, vz: V.v.z }); if (V.puppet) { V.f = V.v.dot(V.F); V.wheels = V.y - Math.max(0, floorAt(V.x, V.z, V.y + .5)) < .3 ? 4 : 0; }
  (P.vel ||= new V3()).copy(V.v); const v = Math.abs(V.f), was = P.v ??= v; P.gas = lerp(P.gas || 0, clamp((v - was) / Math.max(dt, 1e-3) / 4, 0, 1), 1 - Math.exp(-dt * 5)); P.v = v; const r0 = P.ry; P.ry = V.ry;
  if (V.puppet) { P.slow = lerp(P.slow ?? v, v, 1 - Math.exp(-dt * 9)); if (P.slow - v > 3.5 && T0 - (P.bang ?? -9) > .6) { P.bang = T0; me.shake = Math.max(me.shake || 0, Math.min(.16, (P.slow - v) * .018)); thud(.1); } } // you feel it when they hit something
  if (ed.on || shot || !me.on) return; engine(v, P.gas, 0); if (V.dash) { V.dash.visible = !me.third; V.dash.wheel.rotation.z = (V.st || 0) * 1.9; } carCam(V, v, r0, dt, SEATS[V.k][P.i]);
};
// ---------- everyone else's seats ----------
const seated = (m, s) => { // a remote player who says they're in somebody's vehicle; true once they've been dealt with
  m.want = Array.isArray(s.q) ? s.q : null; const p = Array.isArray(s.p) ? s.p : null, o = p && whoIs(p[0]), V = o && o !== m && carOf(o); if (!V || !SEATS[V.k][p[1]]) { if (m.pas) { if (carOf(m.pas.o) === me.car && me.car) say(m.name + ' got out'); unseat(m); } return false; }
  if (m.car && !m.pas) return false; if (!m.pas && V === me.car) say(m.name + (o === me ? ' got in with you' : ' got in')); m.pas = { o, i: p[1] }; m.car = V; return true;
};
const carried = m => { // carried by the vehicle they're in
  const V = m.car; if (carOf(m.pas.o) !== V) { if (m.puppet) unseat(m); else hopOut(m, true); return; } Object.assign(m, { x: V.x, z: V.z, y: Math.max(0, V.y), vx: V.v.x, vz: V.v.z, face: V.ry + PI / 2 });
};
const sitIn = (m, o) => { const V = carOf(o), i = V ? freeSeat(V) : -1; if (i < 1 || m.car) return false; m.car = V; m.pas = { o, i }; return true; }; // a stand-in gets in with somebody
// The bodies are solid shapes made to be seen from outside, so from the back seats and the top deck you get a plain interior to look out of instead.
const cabinOf = V => {
  if (V.cabin) return V.cabin; const b = new Batch(), col = '#' + C(V.col).getHexString(), dark = '#2c2f36', rail = (x0, y0, x1, y1, z, c) => b.geo(new T.BoxGeometry(Math.hypot(x1 - x0, y1 - y0), .06, .05).rotateZ(Math.atan2(y1 - y0, x1 - x0)), mat4((x0 + x1) / 2, (y0 + y1) / 2, z), c), both = f => { f(-1); f(1); };
  if (isCar(V.k)) {
    b.box(1.42, .84, 0, 1, .1, 1.6, col).box(-.53, 1.4, 0, 1.75, .04, 1.48, col).box(-1.62, .92, 0, .45, .03, 1.5, '#23262b').box(-.4, .34, 0, 2.6, .03, 1.5, '#1b1d21');
    both(s => { b.box(0, .34, s * .8, 3.7, .6, .04, col).box(-.37, .94, s * .74, .1, .47, .04, col).box(-1.2, .94, s * .74, .1, .47, .04, col).box(-.42, .4, s * .38, .14, .6, .5, dark).box(-.42, 1, s * .38, .09, .13, .24, dark); rail(.95, .94, .32, 1.42, s * .74, col); rail(-1.84, .94, -1.38, 1.42, s * .74, col); });
  } else if (V.k === 1) {
    b.box(2.1, .98, 0, .75, .08, 1.8, col).box(-.68, 2.13, 0, 3.45, .05, 1.84, col).box(-2.4, .45, 0, .06, 1.72, 1.8, col).box(-.3, .45, 0, 4.2, .03, 1.8, '#1b1d21');
    both(s => { b.box(0, .45, s * .91, 4.8, .73, .04, col).box(-1.6, 1.15, s * .91, 1.65, 1, .04, col).box(.33, 1.15, s * .91, .1, 1, .04, col).box(.35, .5, s * .42, .15, .85, .55, dark).box(.35, 1.4, s * .42, .1, .16, .26, dark); rail(1.75, 1.15, 1.05, 2.15, s * .91, col); });
  } else {
    const red = '#b81c24'; b.box(4.46, 2.95, 0, .04, 1, .05, '#17181b').box(0, 2.45, 0, 8.9, .05, 2.3, '#3a3d44').box(0, 4.3, 0, 9, .05, 2.35, '#d8d4cc').box(4.48, 2.5, 0, .05, .45, 2.35, red).box(4.48, 3.95, 0, .05, .36, 2.35, red).box(-4.48, 2.5, 0, .05, 1.85, 2.35, red).box(4.4, 3.1, 0, .035, .035, 2.2, '#e9c53a');
    both(s => { b.box(0, 2.5, s * 1.17, 8.9, .5, .04, red).box(0, 3.9, s * 1.17, 8.9, .42, .04, red); for (const x of [-4.4, -2.95, -1.75, -.55, .65, 1.85, 3.8]) b.box(x, 3, s * 1.17, .08, .92, .05, '#17181b'); b.box(4.44, 3, s * 1.17, .06, .92, .05, '#17181b'); for (const x of [3.95, 2.95, 1.95, .95, -.05, -1.05]) b.box(x, 2.5, s * .68, .1, .82, .85, '#27497c').box(x, 3.32, s * .68, .11, .04, .85, '#e9c53a'); });
  }
  const m = new T.Mesh(b.build(), propMat); if (isCar(V.k)) m.scale.set(V.len / 3.9, KIND[V.k].h / 1.45, KIND[V.k].w / 1.66); m.visible = false; V.g.add(m); return V.cabin = m;
};
let cabV = null;
const cabin = () => { // swap the interior in and out
  const V = me.pas && me.car && !me.act && !me.third && !ed.on && !shot && (V => V.k === 2 || (V.k === 1 || isCar(V.k)) && me.pas.i > 1)(me.car) ? me.car : null; if (V === cabV) return;
  if (cabV) { cabV.body.visible = true; if (cabV.cabin) cabV.cabin.visible = false; } if (V) { cabinOf(V).visible = true; V.body.visible = false; } cabV = V;
};

// ---------- damage everyone can see ----------
// Every vehicle has an id that is the same in every game (uid), and a list of its dents, oldest first. One game at a time adds to a list:
// the driver's while someone is driving it, otherwise the host's. The rest are sent the new dents and press them in, in the same order, so the shape matches exactly.
const dentBook = new Map(), DENTS = 300, UIDP = Math.random().toString(36).slice(2, 7) + '-'; let uidN = 0; // dents by vehicle id; the most one vehicle can have
const uidOf = V => V.uid ||= UIDP + (++uidN).toString(36) + '~' + (V.pn || 0);
const ownsDents = V => !V.puppet && !(net.guest && (V !== me.car || me.pas)); // is this game the one that decides this vehicle's damage?
const press = (V, D) => { // push one dent into the bodywork: where (cm), which way, how deep
  const S = SPEC[V.k], a = V.body.geometry.attributes.position.array, o = V.shape, amt = D[6] / 1000, R = 1.1 + amt * 1.6, x = D[0] / 100, y = D[1] / 100, z = D[2] / 100, m = [D[3] / 100, D[4] / 100 - .12, D[5] / 100];
  for (let i = 0; i < a.length; i += 3) { const d = Math.hypot(a[i] - x, (a[i + 1] - y) * .7, a[i + 2] - z); if (d > R) continue; const k = amt * (1 - d / R) * (1 + .5 * Math.sin(o[i] * 9 + o[i + 1] * 13 + o[i + 2] * 7)) * 1.5; for (let e = 0; e < 3; e++) a[i + e] = o[i + e] + clamp(a[i + e] + m[e] * k - o[i + e], -.5, .5); }
  if (amt > .1 && Math.abs(x) > V.len * .33) { const i = x > 0 ? 0 : 1; V.broken[i] = true; V.lights[i].visible = false; if (!i) V.glow.visible = false; }
};
const lastFix = l => { for (let i = l.length - 1; i >= 0; i--) if (l[i][6] < 0) return i; return -1; }; // a repair is an entry in the list too (depth -1), so it reaches everyone in the right order
const unbend = V => { // the bodywork as it left the factory
  if (V.shape) { const G = V.body.geometry.attributes; G.position.array.set(V.shape); G.normal.array.set(V.norm); G.position.needsUpdate = G.normal.needsUpdate = true; }
  V.broken.forEach((b, i) => { if (b && (V.mate || V === me.car)) { V.lights[i].visible = true; if (!i) V.glow.visible = U.night.value > .01; } V.broken[i] = false; });
};
const dentUp = (V, far) => { // press in whatever is on the list and not yet on the car
  const l = dentBook.get(uidOf(V)), was = V.done; if (!l || was === l.length) { V.done ??= 0; return; }
  const mend = lastFix(l), from = Math.max(was || 0, mend + 1); if (mend >= (was || 0)) unbend(V); if (from === l.length) { V.done = l.length; return; }
  if (!V.shape) { V.body.geometry = V.body.geometry.clone(); V.shape = V.body.geometry.attributes.position.array.slice(); V.norm = V.body.geometry.attributes.normal.array.slice(); }
  let big = null; for (let i = from; i < l.length; i++) { press(V, l[i]); if (!big || l[i][6] > big[6]) big = l[i]; } V.done = l.length;
  const G = V.body.geometry, a = G.attributes.position.array, o = V.shape, N = G.attributes.normal; G.attributes.position.needsUpdate = true; G.computeVertexNormals();
  for (let i = 0; i < a.length; i += 9) { let same = true; for (let e = 0; e < 9; e++) if (a[i + e] !== o[i + e]) { same = false; break; } if (same) for (let e = 0; e < 9; e++) N.array[i + e] = V.norm[i + e]; } N.needsUpdate = true;
  if (far && was !== undefined && T0 - (V.hitAt ?? -9) > .5) bang(V, big[6] / 28 + 2, outOf(V, big)); // someone else's crash, as it happens: sparks and noise here too
};
const dentAt = (V, pt, n, amt) => { const S = SPEC[V.k], q = V.q.clone().invert(), c = pt.clone().sub(V.p).applyQuaternion(q), d = n.clone().applyQuaternion(q); return [clamp(c.x, -V.len / 2, V.len / 2) * 100, (c.y + S.cg) * 100, clamp(c.z, -S.w / 2, S.w / 2) * 100, d.x * 100, d.y * 100, d.z * 100, amt * 1000].map(Math.round); };
const outOf = (V, D) => new V3(D[0] / 100, D[1] / 100 - SPEC[V.k].cg, D[2] / 100).applyQuaternion(V.q).add(V.p); // back from the car's own measurements to a place in the world
const crumple = (V, pt, n, amt) => { const id = uidOf(V); let l = dentBook.get(id); if (!l) dentBook.set(id, l = []); if (l.length - lastFix(l) <= DENTS) l.push(dentAt(V, pt, n, amt)); dentUp(V); };
// the Repair button: whoever is driving can have the car good as new
const hurtCar = V => { const l = dentBook.get(V.uid); return V.hp < 100 || !!l && lastFix(l) < l.length - 1; };
const repair = () => {
  const V = me.car; if (!V || me.pas || me.act || ed.on || !me.on) return; if (!hurtCar(V)) return say('Nothing to repair');
  const l = dentBook.get(uidOf(V)); if (l && lastFix(l) < l.length - 1) { l.push([0, 0, 0, 0, 0, 0, -1]); dentUp(V); } V.hp = 100; V.dead = V.wreck = false; V.stun = 0; thud(.15); say('Good as new'); repairUI();
};
const repairUI = () => { const b = $('repair'), V = me.car, on = !!V && !me.pas && !me.act; b.hidden = !on; if (!on) return; const s = 'Repair' + (isTouch && !pad.on ? '' : '  ' + (pad.on ? padName(4) : 'R')), ok = !hurtCar(V); if (b.textContent !== s) b.textContent = s; if (b.disabled !== ok) b.disabled = ok; };
// sending: only what the other side hasn't had. had: vehicle id -> how many dents they've got
const giveDents = (Vs, had) => { const out = []; for (const V of Vs) { const l = V && dentBook.get(V.uid), n = l ? had.get(V.uid) || 0 : 0; if (l && l.length > n) { out.push([V.uid, n, ...l.slice(n).flat()]); had.set(V.uid, l.length); } } return out.length ? out : undefined; };
const takeDents = (list, had) => { for (const [id, from, ...a] of Array.isArray(list) ? list : []) { if (typeof id !== 'string' || id.length > 24 || !(from >= 0) || a.length % 7 || !a.every(Number.isFinite)) continue; let l = dentBook.get(id); if (!l) dentBook.set(id, l = []); for (let i = Math.max(0, l.length - from) * 7; i < a.length && l.length < DENTS * 20; i += 7) l.push(a.slice(i, i + 7)); had.set(id, l.length); } };
// hitting something another game is in charge of: tell that game, so it takes the knock there too
const ramming = (V, B) => { if (!net.role || !B) return null; const mine = me.car && !me.pas ? me.car : null; if (V.puppet) B.byAt = T0; else if (B.puppet) V.byAt = T0; const O = mine === V ? B : mine === B ? V : null; return O && (net.guest || O.puppet) ? { O, v: O.v.clone(), w: O.w.clone() } : null; };
const rammed = (r, dv, pt, n) => {
  const { O } = r; if (dv < 2.2) return; const e = { ram: [uidOf(O), ...O.v.clone().sub(r.v).toArray().map(q2), ...O.w.clone().sub(r.w).toArray().map(q2), q2(dv), ...dentAt(O, pt, n, 0)] };
  if (net.guest) netTell(e); else { const p = peersOn().find(p => p.m === O.mate); if (p) p.ev.push(e); }
};
const takeRam = (a, m) => { // someone else's game says they hit this
  if (!Array.isArray(a) || a.length !== 15 || !a.slice(1).every(Number.isFinite)) return; const id = a[0];
  if (net.host) { const o = mates.find(q => q !== m && q.puppet && q.car && !q.pas && q.car.uid === id), p = o && peersOn().find(q => q.m === o); if (p) { p.ev.push({ ram: a }); return; } }
  const V = me.car && !me.pas && me.car.uid === id ? me.car : net.host ? [...loose, ...left].find(q => q.uid === id) : null; if (!V || T0 - (V.byAt ?? -9) < .4) return; // (already felt it here)
  if (V.b) wake(V.b); if (V !== me.car && m) { V.from = m.id; V.fromAt = T0; } const D = a.slice(8), k = i => clamp(a[i], -30, 30); V.v.x += k(1); V.v.y += k(2); V.v.z += k(3); V.w.x += k(4) / 3; V.w.y += k(5) / 3; V.w.z += k(6) / 3;
  struck(V, clamp(a[7], 0, 40), outOf(V, D), new V3(D[3], D[4], D[5]).normalize().applyQuaternion(V.q));
};
// a parked car knocked out of its space: gone from the space in every game
let wokeBy = null;
net.woke = o => { const i = parked.indexOf(o); if (net.guest) netTell({ woke: i }); else if (net.host) tellAll({ gone: i }, wokeBy); };
const takeWoke = (i, p) => { const o = parked[i]; if (!o || o.gone || !o.b) return; wokeBy = p; const V = wake(o.b); wokeBy = null; V.from = p.m.id; V.fromAt = T0; };
const smoky = (V, dt) => { if (V.hp < 45 && Math.random() < dt * (V.hp > 0 ? 7 : 12)) { const S = SPEC[V.k], p = new V3(V.len * (V.k === 2 ? -.42 : .36), S.h * .6 - S.cg, 0).applyQuaternion(V.q).add(V.p); puff(p.x, p.y, p.z, V.hp > 20 ? '#d8d6d0' : '#4a4a4c', .24, 1.5, 1.7); } };
// on a guest: vehicles you got out of or knocked about are run here too, and drift to where the host has them
const twinOf = id => left.find(V => V.uid === id) || loose.find(V => V.uid === id), reqt = new T.Quaternion();
const twins = dt => { const now = clock(); for (const V of [...left, ...loose]) {
  if (!V.twin) continue; if (now - (V._vbAt || 0) > 1.5) { V.twin = false; if (Math.hypot(V.x - me.x, V.z - me.z) < NETW.far * .8) { if (V.b) { unsolid(V.b); left.splice(left.indexOf(V), 1); } else loose.splice(loose.indexOf(V), 1); scrap(V); } continue; } // the host has moved it on
  dentUp(V, true); const a = sample(V, null, '_vb'); if (!a) continue; const p = new V3(a[1], a[2], a[3]), d = p.distanceTo(V.p); reqt.set(a[4], a[5], a[6], a[7]).normalize(); const turn = V.q.angleTo(reqt); if (d < .01 && turn < .01) continue;
  const k = d > 6 || (d < .04 && turn < .04) ? 1 : 1 - Math.exp(-dt * 6); V.p.lerp(p, k); V.q.slerp(reqt, k); axes(V); settle(V);
  if (V.b) { const S = SPEC[V.k], tipped = V.U.y < .5; unsolid(V.b); V.b = solid(V.p.x, V.p.z, V.len, tipped ? Math.max(S.w, S.h) : S.w, tipped ? V.p.y + S.w / 2 : V.y + S.h, V.y - 1.5, V.ry); V.b.owner = V; }
} };

// ---------- the Formula 1 cars: whoever is in one can be seen, and there is only ever one of each ----------
const F1S = parked.filter(p => isF1(p.k)), f1 = F1S.map(() => ({ lost: 0, dead: 0 })); let f1T = 0; // where each one is kept, and how long it has been missing or wrecked
const pilotUp = V => { // a helmet and shoulders in the driver's own colour
  if (!isF1(V.k)) return; const o = V === me.car && !me.pas ? me : mates.find(m => m.car === V && !m.pas), col = o && (o === me ? worn : o.col); if (o && V.pilotCol !== col) {
    if (V.pilot) { V.g.remove(V.pilot); V.pilot.geometry.dispose(); } const b = new Batch(); b.geo(new T.SphereGeometry(.125, 18, 12).scale(1.12, 1.05, .95), mat4(-.2, .8, 0), col).geo(new T.SphereGeometry(.128, 18, 4, PI * .62, PI * .76, PI * .42, PI * .17).scale(1.12, 1.05, .95), mat4(-.197, .8, 0), '#14161a').box(-.2, .915, 0, .2, .02, .05, '#f1f0ea').geo(new T.SphereGeometry(.2, 12, 8).scale(.7, .6, 1), mat4(-.22, .57, 0), col);
    V.pilot = new T.Mesh(b.build(), propMat); V.pilotCol = col; V.g.add(V.pilot); }
  if (V.pilot) V.pilot.visible = !!o && !(o === me && (!me.third || me.act));
};
const f1Back = (p, turn) => { // back outside its garage, good as new
  if (!p) return; p.turn = turn; if (!p.gone) return; p.gone = false; hash(p.b); p.o.setMatrixAt(p.i, p.m); p.o.instanceMatrix.needsUpdate = true;
};
const f1Keep = dt => { // run by the host, or by you on your own: if one has been lost in the river, towed away or wrecked and left, it goes back
  if ((f1T += dt) < 1) return; const s = f1T, all = [me, ...mates]; f1T = 0; F1S.forEach((p, n) => {
    const f = f1[n]; if (!p.gone) { f.lost = f.dead = 0; return; } const on = [me.car, me.act?.V, ...mates.map(m => m.car), ...left, ...loose].find(V => V?.k === p.k);
    if (on) { f.lost = 0; const i = left.indexOf(on); f.dead = i >= 0 && on.hp <= 0 && all.every(o => Math.hypot(o.x - on.x, o.z - on.z) > 40) ? f.dead + s : 0; if (f.dead > 10) { left.splice(i, 1); unsolid(on.b); scrap(on); f.dead = 0; } return; }
    if ((f.lost += s) < 5) return; const near5 = o => Math.hypot(o.x - p.x, o.z - p.z) < 5; if (all.some(near5) || [...left, ...loose].some(near5)) return; f.lost = 0; f1Back(p, (p.turn || 0) + 1); if (net.host) tellAll({ back: [n, p.turn] }); say('The ' + SPEC[p.k].n + ' is back at the raceway');
  });
};
// ---------- turning the wheels, by how fast each vehicle is really moving ----------
const ROLL = { true: 16, top: 26, step: .5, blur: .65 }; // radians a second shown exactly; the most ever shown and the most in one frame (any faster and spokes seem to go backwards); how far they smear at speed
const TURN = { car: .5, bus: .42, ease: .04, quick: 9 }; // how far the front wheels steer at full lock (radians), how much less that is at speed, how fast traffic turns them
const lockOf = k => isF1(k) ? F1CAR.steer : k === 2 ? TURN.bus : TURN.car;
const steerOf = V => clamp(V.st || 0, -1, 1) * lockOf(V.k) / (1 + Math.abs(V.v.dot(V.F)) * TURN.ease);
const steerAI = (c, on, dt) => { // traffic: the angle that would give the curve it is really driving; standing still, it stays as it was
  let d = c.ry - (c.wr ?? c.ry); d = Math.atan2(Math.sin(d), Math.cos(d)); c.wr = c.ry; if (Math.abs(on) > 4) { c.lean = 0; return; } if (Math.abs(on) < dt * .3) return;
  const m = lockOf(c.k); c.lean = lerp(c.lean || 0, clamp(Math.atan(KIND[c.k].g.userData.base * d / on), -m, m), 1 - Math.exp(-dt * TURN.quick));
};
const rollTo = (o, w, dt) => { const a = Math.abs(w), s = a < ROLL.true ? a : ROLL.true + (ROLL.top - ROLL.true) * (1 - Math.exp(-(a - ROLL.true) / 30)); o.spun = ((o.spun || 0) + Math.sign(w) * Math.min(s * dt, ROLL.step)) % (PI * 2); o.smear = ROLL.blur * smooth(12, 42, a); };
const spinI = carI.map((o, k) => { const g = new T.BufferGeometry(); for (const n in KIND[k].g.attributes) g.setAttribute(n, KIND[k].g.attributes[n]); g.userData = KIND[k].g.userData; const a = new T.InstancedBufferAttribute(new Float32Array(o.instanceMatrix.count * 3), 3); a.setUsage(T.DynamicDrawUsage); g.setAttribute('aSpin', a); o.geometry = g; return a; });
const regI = carI.map(o => { const a = new T.InstancedBufferAttribute(new Float32Array(o.instanceMatrix.count * 3), 3); o.geometry.setAttribute('iS', a); return a; }), regTo = (c, n) => { c.pn = n; regI[c.k].setX(c.i, n); regI[c.k].needsUpdate = true; }; for (const c of cars) regTo(c, c.pn);
const rollWheels = (dt, still) => {
  if (!(dt > 0)) return;
  if (!still) { for (const c of cars) { const dx = c.x - (c.wx ?? c.x), dz = c.z - (c.wz ?? c.z), on = dx * Math.cos(c.ry) - dz * Math.sin(c.ry), v = Math.abs(dx) + Math.abs(dz) > 4 ? c.v : on / dt; c.wx = c.x; c.wz = c.z; c.wv = lerp(c.wv || 0, v, 1 - Math.exp(-dt * 20)); rollTo(c, Math.abs(c.wv) < .05 ? 0 : c.wv / KIND[c.k].g.userData.wheel, dt); steerAI(c, on, dt); spinI[c.k].setXYZ(c.i, c.spun, c.smear, c.lean || 0); } for (const a of spinI) a.needsUpdate = true; }
  if (ed.on) return; for (const V of [...drv(), ...loose, ...left]) {
    const own = !V.puppet && !V.net, up = V.U.y > .3 && (!own || V.wheels > 0 || !!V.b); // off the ground they run on and slow down
    V.om = up ? V.b ? 0 : V.v.dot(V.F) / KIND[V.k].g.userData.wheel : (V.om || 0) * Math.exp(-dt * .7); if (Math.abs(V.om) < .15) V.om = 0; rollTo(V, V.om, dt); const B = V.back ||= { spun: 0 }; // the back wheels: locked solid by the handbrake, otherwise with the front ones
    pilotUp(V); V.body.material.userData.steer.value = steerOf(V); rollTo(B, V.hand ? 0 : V.om, dt); V.body.material.userData.spin.value.set(V.spun, V.smear, B.spun, B.smear);
  }
};

// ---------- game controllers (Xbox, PlayStation and anything else the computer sees as a standard one) ----------
const PAD = { dead: .16, look: [2.9, 1.9], curve: 1.8, steer: 1.5, buzz: 1 }; // stick movement ignored round the middle; fastest turn, sideways and up and down (radians a second); how gentle small movements are, looking and steering; vibration, 0 for none
const pad = { on: false, i: -1, was: [], menu: null, nav: 0, shake: 0, ps: false, focus: () => document.hasFocus() };
const PADN = [['A', '✕'], ['B', '○'], ['X', '□'], ['Y', '△'], ['LB', 'L1'], ['RB', 'R1'], ['LT', 'L2'], ['RT', 'R2'], ['View', 'Create'], ['Menu', 'Options']], padName = i => PADN[i][pad.ps ? 1 : 0];
const padStick = (x, y, curve) => { const m = Math.hypot(x, y); if (m < PAD.dead) return [0, 0]; const k = Math.pow(Math.min(1, (m - PAD.dead) / (.96 - PAD.dead)), curve) / m; return [x * k, y * k]; };
const padHelp = () => { // the title screen shows the controls for whatever you're holding
  const d = $('keys'); pad.keysWere ??= d.innerHTML; const N = padName, rows = [['Left stick', 'Walk, push right over to run'], ['Right stick', 'Look around'], [N(0), 'Jump (dodge in a fight)'], [N(3), 'Steal a car, get out, use the lift'], ['In a car', `${N(7)} go, ${N(6)} brake, ${N(0)} handbrake, ${N(1)} horn, ${N(4)} repair, hold ${N(5)} to restart a lap`], [N(7), 'Punch, three in a row for a combo'], [N(6), 'Hold to lock on to someone'], [N(2), 'Third person'], [N(9), 'Map, with quick travel'], ['D-pad', 'Up and down for volume, left to fly, right for options']];
  d.innerHTML = pad.on ? rows.map(([a, b]) => `<dt>${a}</dt><dd>${b}</dd>`).join('') : pad.keysWere;
};
const padMode = v => { if (pad.on === v) return; pad.on = v; document.body.classList.toggle('pad', v); if (!v) padRest(); padHelp(); hintWas = null; };
const padRest = () => { regrid.pad = false; // let go of everything
  stick.x = stick.y = 0; for (const k of ['Space', 'KeyC']) if (pad['k' + k]) { keys[k] = false; pad['k' + k] = false; } if (lk.on === 'pad') lockHold(null); padPick(null);
};
const padKey = (k, v) => { if (v) { keys[k] = true; pad['k' + k] = true; } else if (pad['k' + k]) { keys[k] = false; pad['k' + k] = false; } };
const padPick = e => { if (pad.pick === e) return; pad.pick?.classList.remove('padsel'); pad.pick = e; e?.classList.add('padsel'); e?.scrollIntoView?.({ block: 'nearest' }); };
// menus: the title screen, the map, Play together and the options. Whichever is open, the stick or D-pad moves between its buttons
const padMenu = () => optsOpen() ? $('opts') : lapV.on ? $('lapask').hidden ? $('laps') : $('lapask') : !$('intro').hidden ? $('intro') : !$('map').hidden ? $('map') : $('netbox') && !$('netbox').hidden ? $('netbox') : null;
const padMove = (box, dx, dy) => {
  const l = [...box.querySelectorAll('button,#opts input')].filter(b => !b.disabled && b.getClientRects().length), mid = e => { const r = e.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }; if (!l.length) return padPick(null);
  if (!l.includes(pad.pick)) { let first = l[0]; if (box.id === 'map') { const q = l.filter(b => b.parentNode.id === 'mapbox'), at = [mx(me.x), mz(me.z)], r = $('mapbox').getBoundingClientRect(), d = b => { const [x, y] = mid(b); return Math.hypot(x - r.left - at[0] / M.W * r.width, y - r.top - at[1] / (M.H + NORTH) * r.height); }; first = q.sort((a, b) => d(a) - d(b))[0] || first; } if (box.id === 'netbox') first = l.find(b => b.id !== 'netx') || first; if (box.id === 'opts') first = $('vol'); if (box.id === 'laps') first = $('lapx'); if (box.id === 'lapask') first = $('asky'); return padPick(first); }
  if (box.id === 'laps') { if (dx) lapTurn(dx); else if (dy && !$('lapsend').hidden) padPick(pad.pick === $('lapsend') ? $('lapx') : $('lapsend')); return; } // left and right go through the vehicles
  if (box.id === 'opts') { if (dx && pad.pick.type === 'range') optNudge(pad.pick, dx); else if (dy) padPick(l[clamp(l.indexOf(pad.pick) + dy, 0, l.length - 1)]); return; } // a list, with left and right moving a slider
  if (!dx && !dy) return; const [x, y] = mid(pad.pick); let best = null, far = 1e9; for (const b of l) { if (b === pad.pick) continue; const [u, v] = mid(b), on = (u - x) * dx + (v - y) * dy, off = Math.abs((u - x) * dy) + Math.abs((v - y) * dx); if (on < 4) continue; const d = on + off * 2; if (d < far) { far = d; best = b; } } if (best) padPick(best);
};
const buzz = (g, k, ms) => { if (PAD.buzz && k > .02) g.vibrationActuator?.playEffect?.('dual-rumble', { duration: ms, strongMagnitude: Math.min(1, k * PAD.buzz), weakMagnitude: Math.min(1, k * .7 * PAD.buzz) })?.catch?.(() => { }); };
const padTick = dt => {
  const l = navigator.getGamepads ? [...navigator.getGamepads()].filter(g => g && g.connected && g.buttons.length >= 10 && g.axes.length >= 4) : [];
  if (!l.length || !pad.focus() || ed.on) { if (pad.live) { pad.live = false; padRest(); } if (!l.length) padMode(false); pad.was = []; return; } pad.live = true;
  const val = (g, i) => { const b = g.buttons[i]; return b ? b.value || (b.pressed ? 1 : 0) : 0; }, busy = g => g.buttons.some((_, i) => val(g, i) > .4) || Math.hypot(g.axes[0], g.axes[1]) > .35 || Math.hypot(g.axes[2], g.axes[3]) > .35;
  const used = l.find(busy); if (used && (!pad.on || used.index !== pad.i)) { pad.i = used.index; pad.ps = /054c|playstation|dualsense|dualshock/i.test(used.id) || /^wireless controller/i.test(used.id); pad.on = false; padMode(true); ac?.resume?.(); }
  const g = l.find(g => g.index === pad.i); if (!g || !pad.on) return;
  const now = g.buttons.map((_, i) => val(g, i) > (pad.was[i] ? .3 : .5)), hit = i => now[i] && !pad.was[i], box = padMenu(), fresh = box !== pad.menu; pad.menu = box;
  const [lx, ly] = padStick(g.axes[0], g.axes[1], 1);
  if (box) {
    if (fresh) { padRest(); padPick(null); pad.nav = .25; } if (!pad.pick || !box.contains(pad.pick) || pad.pick.disabled || !pad.pick.getClientRects().length) padMove(box, 0, 0);
    const dx = now[15] || lx > .6 ? 1 : now[14] || lx < -.6 ? -1 : 0, dy = now[13] || ly > .6 ? 1 : now[12] || ly < -.6 ? -1 : 0; if (!dx && !dy) pad.nav = 0; else if ((pad.nav -= dt) <= 0) { pad.nav = pad.held ? .14 : .32; padMove(box, Math.abs(lx) >= Math.abs(ly) || now[14] || now[15] ? dx : 0, Math.abs(lx) >= Math.abs(ly) && !now[12] && !now[13] ? 0 : dy); } pad.held = !!(dx || dy);
    if (!fresh && hit(0)) { const b = pad.pick; b?.click(); if (padMenu() !== box) padPick(null); } else if (box.id === 'map' && (hit(1) || hit(9))) map(false); else if (box.id === 'netbox' && (hit(1) || hit(8))) $('netx').click(); else if (box.id === 'opts' && hit(1)) options(false); else if (box.id === 'laps' && hit(1)) lapClose(); else if (box.id === 'lapask' && hit(1)) askClose();
    pad.was = now; if (padMenu() !== box) { padPick(null); pad.wait = true; } return;
  }
  if (fresh) padPick(null); if (pad.wait) { if (now.some(Boolean)) { pad.was = now; return; } pad.wait = false; } // the button that closed the menu does nothing else
  if (!me.on) { pad.was = now; return; }
  const driving = me.car && !me.act && !me.pas, riding = me.car && !me.act && me.pas, rt = val(g, 7), lt = val(g, 6);
  if (driving) { const s = Math.abs(lx); stick.x = Math.sign(lx) * Math.pow(s, PAD.steer); stick.y = -((rt > .04 ? rt : 0) - (lt > .04 ? lt : 0)) / 1.2; } else { stick.x = lx; stick.y = ly; }
  const [rx, ry] = padStick(g.axes[2], g.axes[3], PAD.curve); if (rx || ry) look(rx * PAD.look[0] * dt / .0021, ry * PAD.look[1] * dt / .0021, .0021);
  if (me.car || me.act) { if (lk.on === 'pad') lockHold(null); padKey('KeyC', false); padKey('Space', !!driving && now[0]); if (hit(1) && me.car) honk(0); if (hit(4) && driving) repair(); }
  else if (me.fly) { padKey('Space', now[0] || now[7]); padKey('KeyC', now[1] || now[6]); }
  else { padKey('Space', false); padKey('KeyC', false); if (hit(0) || hit(1)) hop(); if (hit(7) || hit(5)) attack(); if (now[6] && lk.on !== 'pad' && !lk.on && hit(6)) lockHold('pad'); else if (!now[6] && lk.on === 'pad') lockHold(null); }
  regrid.pad = now[5] && !!regrid.ok; if (hit(3)) doUse(); if (hit(2)) person(); if (hit(9)) map(true); if (hit(8)) $('bnet')?.click(); if (hit(12)) louder(.1); if (hit(13)) louder(-.1); if (hit(14)) fly(); if (hit(15)) options(true);
  const k = me.shake || 0; if (k > pad.shake + .008) buzz(g, clamp(k * 2.4, .12, 1), 90 + k * 500); pad.shake = k; if (me.rag && !pad.rag) buzz(g, .8, 260); pad.rag = !!me.rag;
  pad.was = now;
};
for (const n of ['keydown', 'mousedown', 'wheel', 'touchstart']) addEventListener(n, () => padMode(false), { capture: true, passive: true }); addEventListener('mousemove', e => { if (pad.on && Math.hypot(e.movementX, e.movementY) > 3) padMode(false); }, true);
addEventListener('gamepadconnected', e => { pad.ps = /054c|playstation|dualsense|dualshock/i.test(e.gamepad.id) || /^wireless controller/i.test(e.gamepad.id); if (me.on) say('Controller connected'); }); addEventListener('gamepaddisconnected', () => { if (me.on) say('Controller disconnected'); });
// ---------- keeping a shared world going while its window is minimised or covered: Windows stops asking for pictures, so run without drawing any ----------
let drawnAt = 0, blind = false;
setInterval(() => { const now = performance.now(); if (!net.role || now - drawnAt < 200) return; let t = clamp((now - last) / 1000, 0, .25); last = now; blind = true; try { while (t > .001) { const d = Math.min(t, .05); tick(d); t -= d; } } finally { blind = false; } }, 33);

// ---------- sound (made in the browser) ----------
let ac, out, hush, quiet = false, vol = (() => { try { const v = parseFloat(localStorage.getItem('rv-vol')); return v >= 0 && v <= 1 ? v : 1; } catch (_) { return 1; } })(), volWas = vol || .5; // 0 to 1, remembered for next time
const loud = () => quiet ? 0 : .5 * vol * vol; // squared, so each step sounds like an even change
const sound = ctx => { if (ac && !ctx) return; try { motor = voices = null; ac = ctx || new (self.AudioContext || self.webkitAudioContext)(); out = ac.createGain(); out.gain.value = loud(); out.connect(ac.destination); hush = ac.createBuffer(1, ac.sampleRate * 4, ac.sampleRate); const d = hush.getChannelData(0); let b = 0; for (let i = 0; i < d.length; i++) { b = b * .97 + (Math.random() * 2 - 1) * .06; d[i] = b * Math.min(1, i / 9000, (d.length - i) / 9000); } const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = hush; s.loop = true; f.type = 'lowpass'; f.frequency.value = 420; g.gain.value = .3; s.connect(f).connect(g).connect(out); s.start(); } catch (e) { ac = null; } };
const step = v => { if (!ac) return; const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(), t = ac.currentTime; s.buffer = hush; f.type = 'bandpass'; f.frequency.value = 420 + Math.random() * 260; g.gain.setValueAtTime(v * 1.4, t); g.gain.exponentialRampToValueAtTime(.001, t + .11); s.connect(f).connect(g).connect(out); s.start(t, 1 + Math.random()); s.stop(t + .12); };
const honk = (d, to = out) => { if (!ac) return; const t = ac.currentTime; for (const q of [392, 494]) { const o = ac.createOscillator(), g = ac.createGain(); o.type = 'triangle'; o.frequency.value = q; g.gain.setValueAtTime(.12 / (1 + d * .1), t); g.gain.setValueAtTime(.0001, t + .28); o.connect(g).connect(to || out); o.start(t); o.stop(t + .3); } };

let motor; // engine note and tyre squeal
const note = (k, v) => { const G1 = isF1(k) ? 15 : sporty(k) ? 13 : 7.5, rev = .25 + .75 * (v % G1) / G1 * (v > G1 ? .7 : 1) + (v > G1 ? .2 : 0); return [44, 38, 30, 66, 58, 62, 70, 82, 150, 150, 47, 41, 45, 42][k] * (1 + rev * 1.5); }; // how fast an engine turns at this speed, through the gears
const engine = (v, gas, slip) => {
  if (!ac) return; const t = ac.currentTime;
  if (!motor) { if (!v && !gas) return; const o = ac.createOscillator(), o2 = ac.createOscillator(), f = ac.createBiquadFilter(), g = ac.createGain(), s = ac.createBufferSource(), sf = ac.createBiquadFilter(), sg = ac.createGain(); o.type = 'sawtooth'; o2.type = 'square'; f.type = 'lowpass'; g.gain.value = sg.gain.value = 0; o.connect(f); o2.connect(f); f.connect(g).connect(out); s.buffer = hush; s.loop = true; sf.type = 'bandpass'; sf.frequency.value = 1500; sf.Q.value = 5; s.connect(sf).connect(sg).connect(out); o.start(); o2.start(); s.start(); motor = { o, o2, f, g, sg }; }
  const on = !!me.car, k = me.car?.k || 0, hz = note(k, v);
  motor.o.frequency.setTargetAtTime(hz, t, .07); motor.o2.frequency.setTargetAtTime(hz / 2, t, .07); motor.f.frequency.setTargetAtTime((isF1(k) ? 1100 : sporty(k) ? 420 : 240) + gas * (sporty(k) ? 900 : 420) + v * 14, t, .08); motor.g.gain.setTargetAtTime(on ? .07 + gas * .06 : 0, t, .08); motor.sg.gain.setTargetAtTime(on && slip > 2.2 ? Math.min(2.2, slip * .3) : 0, t, .05);
};
const burst = (v, type, f0, f1, len, rate = 1, to) => { if (!ac) return; const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(), t = ac.currentTime; s.buffer = hush; s.playbackRate.value = rate; f.type = type; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + len); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.001, t + len); s.connect(f).connect(g).connect(to || out); s.start(t, 1 + Math.random()); s.stop(t + len + .02); };
const smash = (v, to) => burst(v * 14, 'highpass', 2200, 1600, .7, 2.5, to), plop = (v, to) => burst(v * 6, 'lowpass', 2600, 240, 1.3, 1, to);
const thud = (v, to) => { if (!ac) return; const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(), t = ac.currentTime; s.buffer = hush; f.type = 'lowpass'; f.frequency.value = 900; g.gain.setValueAtTime(2 + v * 5, t); g.gain.exponentialRampToValueAtTime(.001, t + .35); s.connect(f).connect(g).connect(to || out); s.start(t, 1 + Math.random()); s.stop(t + .36); };
const alarm = to => { if (!ac) return; const t = ac.currentTime, o = ac.createOscillator(), g = ac.createGain(); o.type = 'square'; g.gain.value = 0; for (let i = 0; i < 14; i++) { o.frequency.setValueAtTime(i % 2 ? 640 : 860, t + i * .4); g.gain.setValueAtTime(.035, t + i * .4); g.gain.setValueAtTime(0, t + i * .4 + .3); } o.connect(g).connect(to || out); o.start(t); o.stop(t + 5.7); };
// ---------- what you can hear: a listener on you, facing the way the camera does, and an engine for each of the nearest vehicles ----------
const EARS = { voices: 12, far: 80, near: 9, engine: .15, road: 2.5, inside: .5 }; // engines at once, metres they carry, metres at which they've halved, how loud, how much of the street you hear from inside a car
const putAt = (o, x, y, z) => { if (o.positionX) { const t = ac.currentTime; o.positionX.setTargetAtTime(x, t, .02); o.positionY.setTargetAtTime(y, t, .02); o.positionZ.setTargetAtTime(z, t, .02); } else o.setPosition(x, y, z); };
const speaker = (x, y, z) => { const p = ac.createPanner(); p.panningModel = 'equalpower'; p.rolloffFactor = 0; if (p.positionX) { p.positionX.value = x; p.positionY.value = y; p.positionZ.value = z; } else p.setPosition(x, y, z); return p; }; // direction only: loudness is worked out here, so it can fade right out
const heardAt = (x, z, y = 1) => { if (!ac) return null; const p = speaker(x, y, z); p.connect(out); return p; }; // somewhere to send a one-off sound so it comes from a place in the world
let voices = null, street, pickAt = 0; const facing = new V3();
const makeVoice = () => {
  const o = ac.createOscillator(), o2 = ac.createOscillator(), f = ac.createBiquadFilter(), g = ac.createGain(), s = ac.createBufferSource(), sf = ac.createBiquadFilter(), sg = ac.createGain(), all = ac.createGain(), p = speaker(0, 0, 0);
  o.type = 'sawtooth'; o2.type = 'square'; f.type = 'lowpass'; s.buffer = hush; s.loop = true; sf.type = 'bandpass'; sf.frequency.value = 750; sf.Q.value = .6; g.gain.value = sg.gain.value = all.gain.value = 0;
  o.connect(f); o2.connect(f); f.connect(g).connect(all); s.connect(sf).connect(sg).connect(all); all.connect(p).connect(street); o.start(); o2.start(); s.start(0, Math.random() * 3); return { c: null, o, o2, f, g, s, sf, sg, all, p, rest: 0, d: 0, dv: 0, gas: 0, v: 0 };
};
const pace = c => (c.v?.isVector3 ? Math.hypot(c.v.x, c.v.z) : Math.abs(c.v)) || 0; // traffic keeps a number, a driven vehicle a direction too
const hear = dt => {
  if (!ac || !(dt > 0)) return; const t = ac.currentTime, L = ac.listener, ex = ed.on ? cam.position.x : me.x, ey = ed.on ? cam.position.y : me.y + 1.6, ez = ed.on ? cam.position.z : me.z; if (!Number.isFinite(ex + ey + ez)) return;
  facing.set(0, 0, -1).applyQuaternion(cam.quaternion); let fx = facing.x, fz = facing.z; const n = Math.hypot(fx, fz); if (n > .05) { fx /= n; fz /= n; } else { fx = -Math.sin(me.yaw); fz = -Math.cos(me.yaw); }
  putAt(L, ex, ey, ez); if (L.forwardX) { L.forwardX.setTargetAtTime(fx, t, .02); L.forwardZ.setTargetAtTime(fz, t, .02); L.forwardY.value = 0; } else L.setOrientation(fx, 0, fz, 0, 1, 0);
  if (!voices) { street = ac.createDynamicsCompressor(); street.threshold.value = -22; street.ratio.value = 5; street.connect(out); voices = Array.from({ length: EARS.voices }, makeVoice); }
  const away = c => Math.hypot(c.x - ex, 1 + (c.y || 0) - ey, c.z - ez), silent = ed.on && ed.frozen || !me.on;
  if ((pickAt -= dt) < 0) { // hand the voices to the nearest vehicles; whoever has one keeps it unless they're clearly further off
    pickAt = .15; const held = new Map(voices.filter(v => v.c).map(v => [v.c, v])), want = new Set([...cars, ...mates.filter(m => m.car && !m.pas && m.car !== me.car).map(m => m.car)].map(c => [away(c) - (held.has(c) ? 5 : 0) - (c.mate ? 15 : 0), c]).filter(q => q[0] < EARS.far).sort((a, b) => a[0] - b[0]).slice(0, EARS.voices).map(q => q[1]));
    for (const v of voices) if (v.c && !want.has(v.c)) { v.c = null; v.rest = .25; v.all.gain.setTargetAtTime(0, t, .05); }
    for (const c of want) if (!held.has(c)) { const v = voices.find(v => !v.c && v.rest <= 0); if (!v) break; Object.assign(v, { c, d: away(c), dv: 0, gas: 0, v: pace(c), fresh: true }); }
  }
  const within = me.car && !ed.on ? me.third ? .75 : EARS.inside : 1;
  for (const v of voices) {
    v.rest -= dt; const c = v.c; if (!c) continue; const d = away(c), sp = pace(c), jump = !(Math.abs(d - v.d) <= 12); if (jump) { v.c = null; v.rest = .25; v.all.gain.setTargetAtTime(0, t, .02); continue; } // it has been moved elsewhere in town
    v.dv = lerp(v.dv, (d - v.d) / dt, 1 - Math.exp(-dt * 12)); v.d = d; v.gas = lerp(v.gas, clamp((sp - v.v) / dt / 2.5, 0, 1), 1 - Math.exp(-dt * 5)); v.v = sp;
    const k = v.fresh ? .001 : .07, bend = 343 / (343 + clamp(v.dv, -80, 80)), hz = note(c.k, sp) * (c.max || 1) * bend, dull = within / (1 + d / 45), big = c.k === 2 ? 1.7 : c.k === 1 ? 1.25 : isF1(c.k) ? 1.9 : sporty(c.k) ? 1.35 : 1; // the pitch bends as it passes; distance and glass take the top off
    v.o.frequency.setTargetAtTime(hz, t, k); v.o2.frequency.setTargetAtTime(hz / 2, t, k); v.f.frequency.setTargetAtTime(((isF1(c.k) ? 1700 : sporty(c.k) ? 700 : 460) + v.gas * (sporty(c.k) ? 900 : 420) + sp * 16) * dull, t, k); v.g.gain.setTargetAtTime(EARS.engine * big * (.55 + v.gas * .6 + Math.min(.3, sp * .03)), t, k);
    v.sf.frequency.setTargetAtTime((420 + sp * 45) * (1 + 1.1 * wx.wet) * bend * dull, t, k); v.sg.gain.setTargetAtTime(EARS.road * (1 + .5 * wx.wet) * big * Math.min(1.4, (sp / 10) ** 1.5), t, k); // tyres on tarmac
    if (v.fresh) { v.p.positionX ? (v.p.positionX.cancelScheduledValues(t), v.p.positionX.setValueAtTime(c.x, t), v.p.positionY.setValueAtTime(1, t), v.p.positionZ.cancelScheduledValues(t), v.p.positionZ.setValueAtTime(c.z, t)) : putAt(v.p, c.x, 1, c.z); v.fresh = false; } else putAt(v.p, c.x, 1, c.z);
    v.all.gain.setTargetAtTime(silent ? 0 : within * EARS.near / (EARS.near + Math.max(0, d - 2)) * (1 - smooth(EARS.far * .55, EARS.far, d)), t, .06);
  }
};
document.addEventListener('visibilitychange', () => { if (ac?.suspend) document.hidden ? ac.suspend() : ac.resume(); }); // no engines droning on while you're in another tab

// ---------- map ----------
const NORTH = 28, MS = 1.5, mapC = document.createElement('canvas'); mapC.width = M.W * MS; mapC.height = (M.H + NORTH) * MS; const mx = x => x / K + M.CX, mz = z => z / K + M.CY + NORTH;
const MINI = { full: 1.4, k: 1.4, far: .45, from: 8, to: 60, out: 1.6, back: .9, px: 480, pz: 320 }, miniC = document.createElement('canvas'); miniC.width = (M.W * K + MINI.px * 2) * MINI.full; miniC.height = ((M.H + NORTH) * K + MINI.pz * 2) * MINI.full; // pixels to a metre on the small map (two to each one on the page): full close up, k just now. It zooms out to far times that between these speeds (metres a second), this quickly out and back. px, pz: metres painted past the big map's edges, where the land carries on
const miniH = document.createElement('canvas'); miniH.width = miniC.width >> 1; miniH.height = miniC.height >> 1; // the same at half size, for when it is zoomed out: shrinking the big one smoothly every frame took longer than drawing the whole city
const drawMap = () => { paintMap(mapC, MS / K); paintMap(miniC, MINI.full, MINI.px, MINI.pz); miniH.getContext('2d').drawImage(miniC, 0, 0, miniH.width, miniH.height); };
const paintMap = (canvas, scale, px = 0, pz = 0) => {
  const g = canvas.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.scale(scale, scale); g.translate(px, pz); g.translate(-X(0), -Z(-NORTH)); g.lineJoin = g.lineCap = 'round';
  const fill = (p, c) => { g.fillStyle = c; g.beginPath(); p.forEach(q => g.lineTo(q[0], q[1])); g.closePath(); g.fill(); }, line = (p, w, c) => { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); p.forEach(q => g.lineTo(q[0], q[1])); g.stroke(); };
  g.fillStyle = '#1f4f78'; g.fillRect(-4000, -4000, 8000, 8000); lands.forEach(p => { fill(p, '#6f9440'); line([...p, p[0]], 3, '#c9a97a'); });
  fill(W2(M.paving.centre), '#9a948a'); for (const k of ['docks', 'industry', 'south']) fill(W2(M.paving[k]), '#867d70'); fill(W2(M.paving.old), '#a39783'); parks.forEach(p => fill(p, '#5a8a30')); paths.forEach(p => line(p, 3, '#d0b98c')); lakes.forEach(p => fill(p, '#2d6b99'));
  for (const [x, y, w, h, r] of M.pitches) { g.save(); g.translate(X(x), Z(y)); g.rotate(r); g.strokeStyle = '#e6efd0'; g.lineWidth = 2; g.strokeRect(-w * K / 2, -h * K / 2, w * K, h * K); g.restore(); }
  for (const t of trees) { if (t.ob?.del) continue; const e = t.m.elements; g.fillStyle = '#2f5f2a'; g.beginPath(); g.arc(e[12], e[14], 4.2, 0, 7); g.fill(); }
  for (const c of [4, 3, 2, 1]) for (const e of G.edges) if (e.c === c) line(e.p, e.hw * 2 + 6, '#4a4a4e'); for (const c of [4, 3, 2, 1]) for (const e of G.edges) if (e.c === c) line(e.p, e.hw * 2 + 1, ['', '#e2e0da', '#c9c7c2', '#b3b1ad', '#e6d9bc'][c]);
  for (const k of RINGS) for (const [r, c] of [[k.R + 2.5, '#4a4a4e'], [k.R, '#e2e0da'], [k.r + 1.5, '#4a4a4e'], [k.r, '#5a8a30']]) { g.fillStyle = c; g.beginPath(); g.arc(k.x, k.z, r, 0, 7); g.fill(); if (r === k.R) for (const q of k.arms) line([[k.x, k.z], ringPt(k, q, k.F.out, 0)], q.hw * 2 + 1, c); }
  for (const [w, c] of [[6, '#23422f'], [0, '#3f9a5a']]) { for (const S of SLIPS) line(S.q.map(q => [q.x, q.z]), 7 + w * .8, c); line(MAIN.map(q => [q.x, q.z]), AW * 2 + w, c); } line(MAIN.map(q => [q.x, q.z]), 1.6, '#e8f2e4');

  { const l = q => [q.x, q.z]; line(ENTRY.map(l), 10, '#4a4a4e'); line(PADDOCK.map(l), 8, '#4a4a4e'); line([...LAP, LAP[0]].map(l), 17, '#e9e6df'); line(PIT.map(l), 9, '#55565c'); line([...LAP, LAP[0]].map(l), 11, '#1d1e22'); const R4 = (r, m = 0) => [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => loc(r.x, r.z, r.ry, a * (r.w / 2 + m), b * (r.d / 2 + m)));
    line(ENTRY.map(l), 7, '#c9c7c2'); line(PADDOCK.map(l), 5, '#c9c7c2'); fill(R4(LOT), '#8d8f96'); fill(R4(PITS), '#a09c94'); STANDS.forEach(r => fill(R4(r, -1), '#2f6b4a')); const q = LAP[0]; for (let i = 0; i < 2; i++) for (let k = 0; k < 4; k++) { g.fillStyle = (i + k) % 2 ? '#fff' : '#111'; g.fillRect(q.x - 4 + i * 4, q.z - 8 + k * 4, 4, 4); } }
  for (const b of bl) { const e = b.m.elements; if (b.s[2] > 1 || b.ob?.del) continue; const w = [e[0] / 2, e[2] / 2], d = [e[8] / 2, e[10] / 2]; fill([[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => [e[12] + w[0] * i + d[0] * j, e[14] + w[1] * i + d[1] * j]), b.s[0] === 7 ? '#8e4534' : b.s[0] === 2 ? '#5d4742' : b.s[0] === 6 ? '#6f7478' : '#3d3f46'); }
  for (const [H, b] of [...semis.map(b => [SEMI, b]), ...solos.flat().map(b => [SOLO, b]), ...terraces.map(b => [{ w: b.w0 }, b]), ...tudors.map(b => [TUD, b]), ...stones.map(b => [STO, b]), ...redshops.map(b => [RED, b]), ...offices.map(b => [{ w: BLKW(b.ob.block.bays), d: BLK.d, map: "#3d3f46" }, b]), ...highs.map(b => [{ w: b.w0, d: HIGH.d, map: "#3d3f46" }, b]), ...towers.map(b => [{ w: b.ob.glass.w, d: b.ob.glass.d, map: "#3d3f46" }, b]), ...works.map(b => [{ w: WORKU[b.ob.works.style] * b.ob.works.n, d: WORK.deep[b.ob.works.deep - 1], map: "#6f7478" }, b]), ...docks.map(b => [{ w: b.ob.dock.w, d: b.ob.dock.d, map: "#6f7478" }, b])]) { if (b.ob?.del) continue; const e = b.m.elements, w = [e[0] * H.w / 2, e[2] * H.w / 2], d = [e[8] * (H.d || SEMI.d) / 2, e[10] * (H.d || SEMI.d) / 2]; fill([[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => [e[12] + w[0] * i + d[0] * j, e[14] + w[1] * i + d[1] * j]), H.map || '#5d4742'); }
  for (const r of RAMPS) if (r !== RAMPS[1] && !r.gone) { const p = (u, v) => loc(r.x, r.z, r.ry, u, v), q = r.l + 11; fill([p(-7, -11), p(q, 0), p(-7, 11)], '#f2c11d'); line([p(-7, -11), p(q, 0), p(-7, 11), p(-7, -11)], 2, '#1b1b1d'); }
  rails.forEach(r => { line(r, 9, '#3a2c22'); g.setLineDash([3, 6]); line(r, 6, '#c08a4a'); g.setLineDash([]); });
}; drawMap();
const arrow = (g, x, y, s, col = '#e0252d') => { g.save(); g.translate(x, y); g.rotate(headed(me.car || me.third || me.rag || me.act ? me : { face: me.yaw + PI })); g.beginPath(); g.moveTo(0, -s); g.lineTo(s * .7, s * .8); g.lineTo(0, s * .4); g.lineTo(-s * .7, s * .8); g.closePath(); g.fillStyle = col; g.strokeStyle = '#fff'; g.lineWidth = s * .25; g.stroke(); g.fill(); g.restore(); };
const mg = $('mc').getContext('2d'), bg = $('bigc').getContext('2d'); $('bigc').width = mapC.width; $('bigc').height = mapC.height;
// ---------- the other players on the maps, in their jacket colours ----------
const WHO = { dot: 13, edge: 24 }; // size on the small map, and how far edge arrows sit from its rim
const headed = m => m.car ? Math.atan2(Math.cos(m.car.ry), Math.sin(m.car.ry)) : Math.atan2(Math.sin(m.face), -Math.cos(m.face)); // clockwise from north
const myCol = () => net.role ? worn : '#e0252d';
const whoDot = (g, x, y, s, m) => { // a dot with a nose pointing the way they face
  g.save(); g.translate(x, y); g.rotate(headed(m)); g.lineJoin = 'round'; g.strokeStyle = '#fff'; g.lineWidth = s * .5; g.fillStyle = m.col; g.beginPath(); g.arc(0, 0, s * .8, -PI * .28, PI * 1.28); g.lineTo(0, -s * 1.7); g.closePath(); g.stroke(); g.fill(); g.restore();
};
const words = (g, s, x, y, size) => { g.font = '700 ' + size + 'px "Barlow Condensed","Arial Narrow",Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.strokeStyle = '#14161a'; g.lineWidth = size * .28; g.strokeText(s, x, y); g.fillStyle = '#fff'; g.fillText(s, x, y); };
const farText = d => d < 1000 ? Math.round(d / 10) * 10 + ' m' : (d / 1000).toFixed(1) + ' km';
const whoMini = () => { // anyone off the edge of the small map gets an arrow on its rim
  const { width: W, height: H } = mg.canvas, cx = W / 2, cy = H / 2, k = MINI.k, used = [];
  for (const m of mates) {
    if (m.car && m.car === me.car) continue; const dx = m.x - me.x, dz = m.z - me.z, d = Math.hypot(dx, dz), f = Math.min((cx - WHO.edge) / (Math.abs(dx) * k || 1e-6), (cy - WHO.edge) / (Math.abs(dz) * k || 1e-6)); if (f >= 1) { whoDot(mg, cx + dx * k, cy + dz * k, WHO.dot, m); continue; }
    const x = cx + dx * k * f, y = cy + dz * k * f; mg.save(); mg.translate(x, y); mg.rotate(Math.atan2(dx, -dz)); mg.beginPath(); mg.moveTo(0, -18); mg.lineTo(15, 11); mg.lineTo(-15, 11); mg.closePath(); mg.lineJoin = 'round'; mg.strokeStyle = '#fff'; mg.lineWidth = 7; mg.stroke(); mg.fillStyle = m.col; mg.fill(); mg.restore();
    let tx = clamp(x - dx / d * 62, 46, W - 46), ty = clamp(y - dz / d * 38, 18, H - 18); for (let n = 0; n < 8 && used.some(u => Math.abs(u[0] - tx) < 74 && Math.abs(u[1] - ty) < 26); n++) ty += ty < cy ? 26 : -26; used.push([tx, ty]); words(mg, farText(d), tx, ty, 26);
  }
};
const wg = $('whoc').getContext('2d'); $('whoc').width = mapC.width; $('whoc').height = mapC.height;
const whoMap = () => { // you and everyone else on the big map, over the place names; sizes are in screen pixels
  const px = mapC.width / ($('whoc').clientWidth || mapC.width), at = o => [clamp(mx(o.x) * MS, 12 * px, mapC.width - 12 * px), clamp(mz(o.z) * MS, 12 * px, mapC.height - 12 * px)], used = []; wg.clearRect(0, 0, mapC.width, mapC.height);
  const p = at(me); for (const m of mates) if (!(m.car && m.car === me.car)) whoDot(wg, ...at(m), 7 * px, m); arrow(wg, ...p, 11 * px, myCol());
  if (!mates.length) return; const all = [[me, 'You'], ...mates.map(m => [m, m.name])], dots = all.map(([o]) => at(o)), hit = (a, b) => Math.abs(a[0] - b[0]) < a[2] + b[2] && Math.abs(a[1] - b[1]) < a[3] + b[3];
  all.forEach(([o, s], i) => { // a name goes below its dot, or wherever beside it is clear of the other dots and names
    const [x, y] = dots[i], h = 9 * px; wg.font = '700 ' + 17 * px + 'px "Barlow Condensed","Arial Narrow",Arial'; const w = wg.measureText(s).width / 2 + 3 * px, cost = b => (b[0] < b[2] || b[0] > mapC.width - b[2] || b[1] < h || b[1] > mapC.height - h ? 9 : 0) + used.filter(u => hit(b, u)).length * 3 + dots.filter((d, k) => k !== i && hit(b, [d[0], d[1], 9 * px, 9 * px])).length;
    let best, least = 1e9; for (const [a, c] of [[0, 1], [0, -1], [1, 0], [-1, 0], [1, 1], [-1, 1], [1, -1], [-1, -1]]) { const b = [x + a * (w + (c ? 6 : 13) * px), y + c * (a ? 16 : 22) * px, w, h], k = cost(b); if (k < least) { least = k; best = b; } }
    used.push(best); words(wg, s, best[0], best[1], 17 * px);
  });
};
const miniSize = () => { const c = mg.canvas, [w, h] = innerWidth > 640 ? [600, 400] : [336, 336]; if (c.width !== w) { c.width = w; c.height = h; } }; miniSize(); addEventListener('resize', miniSize); // landscape, but square on a phone
const mini = (dt = 0) => { const want = MINI.full * lerp(1, MINI.far, clamp((Math.hypot(me.vx, me.vz) - MINI.from) / (MINI.to - MINI.from), 0, 1)); MINI.k = lerp(MINI.k, want, 1 - Math.exp(-dt * (want < MINI.k ? MINI.out : MINI.back))); const { width: W, height: H } = mg.canvas, k = MINI.k, f = MINI.full, w = W * f / k, h = H * f / k, x = (mx(me.x) * K + MINI.px) * f - w / 2, y = (mz(me.z) * K + MINI.pz) * f - h / 2, dot = 6 * Math.sqrt(k / f); mg.imageSmoothingQuality = 'low'; /* anything better redoes the whole picture every frame */ mg.fillStyle = '#1f4f78'; mg.fillRect(0, 0, W, H); const far = clamp((.9 - k / f) / .3, 0, 1), hx = miniH.width / miniC.width, hy = miniH.height / miniC.height; if (far < 1) mg.drawImage(miniC, x, y, w, h, 0, 0, W, H); if (far > 0) { mg.globalAlpha = far; mg.drawImage(miniH, x * hx, y * hy, w * hx, h * hy, 0, 0, W, H); mg.globalAlpha = 1; } mg.fillStyle = '#ffd23d'; for (const c of cars) mg.fillRect((c.x - me.x) * k + W / 2 - dot / 2, (c.z - me.z) * k + H / 2 - dot / 2, dot, dot); trialMini(); homeMini(); whoMini(); arrow(mg, W / 2, H / 2, 17, myCol()); };
const go = (x, z) => { let best = 1e9, q; for (const e of footways) for (let s = 2; s < e.len; s += 5) { const p = G.lane(e, 0, s, wOff(e)), d = (p[0] - x) ** 2 + (p[1] - z) ** 2; if (d < best && (at(p[0], p[1]) & LAND) && near(p[0], p[1]).every(b => !pushOut(b, p[0], p[1], .5))) { best = d; q = p; } } return q; };
// ---------- fast travel in a vehicle: it comes too, and arrives stopped on the nearest clear bit of road ----------
const berth = (V, p) => { // where vehicle V can stand near place p: [x, z, fx, fz]
  const L = V.len / 2, W = SPEC[V.k].w / 2, [gx, gz] = p.go, spots = [];
  const add = (q, more = 0) => { const d = Math.hypot(q[0] - gx, q[1] - gz); if (d < 420) spots.push([d + more + (q[2] * (p.x - q[0]) + q[3] * (p.z - q[1]) < 0 ? 12 : 0), q]); }; // facing the place if there's a choice
  if (p.yaw !== undefined) for (const l of [ENTRY, PADDOCK]) for (const q of l) for (const s of [1, -1]) add([q.x + q.fz * s * 1.8, q.z - q.fx * s * 1.8, q.fx * s, q.fz * s]); // the raceway's own roads
  else for (const e of streets) { if (V.k === 2 && e.c > 2) continue; for (const d of [0, 1]) for (let s = e.trim[d] + L + 2; s <= lineAt(e, d) - L - 2; s += 4) { const q = G.lane(e, d, s, e.off), a = G.lane(e, d, s - L, 0), b = G.lane(e, d, s + L, 0); if (a[2] * b[2] + a[3] * b[3] > .985) add(q); } }
  spots.sort((a, b) => a[0] - b[0]);
  const others = [...loose, ...left, ...netV.values(), ...mates.filter(m => m.car && m.car !== V && !m.pas).map(m => m.car), ...(net.guest ? cars : [])]; // the host's traffic isn't a guest's to move
  const clear = q => {
    for (let a = -L - .6; a <= L + .7; a += (2 * L + 1.2) / 6) for (const c of [-W - .3, 0, W + .3]) { const x = q[0] + q[2] * a - q[3] * c, z = q[1] + q[3] * a + q[2] * c; if (!dry(x, z) || floorAt(x, z, 1) > .12 || near(x, z).some(b => b.y1 > .3 && b.y0 < 2.5 && pushOut(b, x, z, .25))) return false; }
    return others.every(o => o === V || Math.hypot(o.x - q[0], o.z - q[1]) > L + o.len / 2 + 1.5) && !peds.some(o => Math.hypot(o.x - q[0], o.z - q[1]) < L + 1.5) && !mates.some(m => !m.car && Math.hypot(m.x - q[0], m.z - q[1]) < L + 1.5);
  };
  return spots.find(s => clear(s[1]))?.[1];
};
const makeRoom = (x, z, len) => { for (const c of cars) for (let n = 0; n < 6 && Math.hypot(c.x - x, c.z - z) < (len + c.len) / 2 + 5; n++) relocate(c); }; // traffic in the way starts again somewhere else
const setDown = (V, q) => { // the vehicle you're driving, stopped and upright at [x, z, fx, fz], with you behind the wheel
  V.y = 0; V.ry = ryOf(q[2], q[3]); upright(V, q[0], q[1]);
  Object.assign(V, { f: 0, st: 0, stun: 0, camY: undefined, dryAt: [q[0], q[1]] }); Object.assign(me, { x: V.x, y: V.y, z: V.z, fly: false, jump: null, shake: 0, safe: [q[0], q[1]], yaw: V.ry - PI / 2, pitch: me.third ? -.16 : -.04 }); flyUI();
};
const bringCar = p => { // true if the vehicle you're driving came with you
  const V = me.car; if (!V || me.pas) return false; const q = berth(V, p); if (!q) { getOut(true); return false; }
  focus.x = q[0]; focus.z = q[1]; if (!net.guest) makeRoom(q[0], q[1], V.len); setDown(V, q); return true;
};
for (const p of PLACES) { const b = document.createElement('button'); b.textContent = p.n; b.style.left = clamp(p.lx / M.W * 100, 13, 86) + '%'; b.style.top = (p.ly + NORTH) / (M.H + NORTH) * 100 + '%'; b.onclick = () => { map(false); jumpTo(() => { if (bringCar(p)) return; me.fly = false; const q = p.yaw === undefined ? go(...p.go) : p.go; me.x = q[0]; me.z = q[1]; me.yaw = p.yaw ?? Math.atan2(me.x - p.x, me.z - p.z); me.pitch = .05; me.y = 0; flyUI(); }, true); }; $('mapbox').append(b); }
const map = v => { if (!me.on) return; $('map').hidden = !v; if (v) { options(false, false); document.exitPointerLock?.(); for (const k in keys) keys[k] = false; bg.drawImage(mapC, 0, 0); whoMap(); $('mapbar').firstElementChild.textContent = me.car && !me.pas ? 'Pick a place to go straight there, vehicle and all.' : 'Pick a place to go straight there.'; $('mapx').focus(); } else document.activeElement?.blur(); };

// ---------- input ----------
const grab = () => { try { const p = $('view').requestPointerLock?.(); p?.catch?.(() => { }); } catch (e) { } };
const flyUI = () => { $('bfly').textContent = me.fly ? 'Walk' : 'Fly'; $('bfly').setAttribute('aria-pressed', me.fly); };
const fly = () => { if (me.car) return say('Get out first'); if (room.on) return say('Go outside first'); me.fly = !me.fly; if (me.fly) { me.y += 1; me.vy = 6; say(isTouch ? 'Flying: look up and push forward' : pad.on ? 'Flying: ' + padName(0) + ' up, ' + padName(1) + ' down' : 'Flying: Space up, C down'); } flyUI(); };
const volUI = () => { if (out) out.gain.setTargetAtTime(loud(), ac.currentTime, .02); $('bsnd').textContent = quiet || !vol ? 'Sound off' : 'Sound on'; $('bsnd').setAttribute('aria-pressed', !(quiet || !vol)); $('vol').value = quiet ? 0 : Math.round(vol * 100); $('volp').textContent = quiet || !vol ? 'Off' : Math.round(vol * 100) + '%'; $('vol').setAttribute('aria-valuetext', quiet || !vol ? 'Off' : Math.round(vol * 100) + '%'); };
const volume = v => { vol = clamp(Math.round(v * 100) / 100, 0, 1); if (vol) volWas = vol; quiet = false; try { localStorage.setItem('rv-vol', vol); } catch (_) { } volUI(); };
const louder = d => { if (!quiet) volume(vol + d); else if (d > 0) volume(vol || volWas); say(vol && !quiet ? 'Volume ' + Math.round(vol * 100) + '%' : 'Sound off'); };
const mute = () => { if (quiet || !vol) volume(vol || volWas); else { quiet = true; volUI(); } };
volUI(); $('vol').oninput = e => volume(e.target.value / 100);
const jump = () => { if (me.ground && !me.fly && !me.car) { me.vy = 7.2; me.ground = false; } };
const start = () => { me.on = true; $('intro').hidden = true; $('hud').hidden = false; $('touch').hidden = !isTouch; sound(); document.activeElement?.blur(); cam.near = .15; if (!isTouch) grab(); say('Welcome to Riverview'); };
$('go').onclick = start;
addEventListener('keydown', e => { if (ed.on) return; if (!me.on || e.ctrlKey && e.code !== 'ControlLeft' || e.metaKey) return; if (!$('map').hidden) { if (e.code === 'Escape' || e.code === 'KeyM') map(false); return; } if (e.target.type === 'range' && /Arrow/.test(e.code)) return; if (e.target.tagName === 'BUTTON' && (e.code === 'Space' || e.code === 'Enter')) return;
  keys[e.code] = true; if (/Space|Arrow/.test(e.code)) e.preventDefault(); if (e.repeat && !/Bracket/.test(e.code)) return;
  if (e.code === 'Space') hop(e.repeat); if (e.code === 'KeyE') doUse(); if (e.code === 'KeyM') map(true); if (e.code === 'KeyP' && me.on && !e.repeat && !net.role) { const b = mates.find(m => m.bot); if (b) { leave(b); say('Your stand-in player heads off'); } else { buddy(); say('A stand-in player joins you'); } } if (e.code === 'KeyF') fly(); if (e.code === 'KeyV') person(); if (e.code === 'KeyB') { if (!net.guest) ed.open(); return; } if (e.code === 'KeyH' && me.car) honk(0); if (e.code === 'KeyR') repair(); if (!e.ctrlKey && !e.metaKey) { if (e.code === 'Minus' || e.code === 'NumpadSubtract') louder(-.1); if (e.code === 'Equal' || e.code === 'NumpadAdd') louder(.1); } if (e.code === 'BracketLeft') hour = (hour + 23.75) % 24; if (e.code === 'BracketRight') hour = (hour + .25) % 24; });
addEventListener('keyup', e => keys[e.code] = false); addEventListener('blur', () => { for (const k in keys) keys[k] = false; lockHold(null); });
const look = (dx, dy, s) => { me.looked = T0; if (lk.p) return lockLook(dx); me.yaw -= dx * s; me.pitch = clamp(me.pitch - dy * s, -1.5, 1.5); };
document.addEventListener('pointerlockchange', () => { me.lock = document.pointerLockElement === $('view'); });
document.addEventListener('mousemove', e => { if (me.lock && Math.abs(e.movementX) < 400) look(e.movementX, e.movementY, .0021); });
$('view').addEventListener('wheel', e => { if (!me.on || !me.third) return; e.preventDefault(); me.zoom = clamp(me.zoom * Math.exp(clamp(e.deltaY, -120, 120) * .0015), 1.8, 9); }, { passive: false });
let byTouch = false, tap = null; // click to punch; if the mouse can't be captured, only a click that didn't drag the view counts
$('view').addEventListener('mousedown', e => { if (byTouch || !me.on || e.button) return; if (me.lock) attack(); else tap = [e.clientX, e.clientY]; });
addEventListener('mouseup', e => { const t = tap; tap = null; if (t && !me.lock && !e.button && Math.hypot(e.clientX - t[0], e.clientY - t[1]) < 6) attack(); });
let rightAt = -9; $('view').addEventListener('mousedown', e => { if (e.button === 2 && !byTouch) { rightAt = T0; lockHold('mouse'); } }); // hold right click to lock on
addEventListener('mouseup', e => { if (e.button === 2 && lk.on === 'mouse') { rightAt = T0; lockHold(null); } }); addEventListener('mousemove', e => { if (lk.on === 'mouse' && !(e.buttons & 2)) lockHold(null); }); addEventListener('contextmenu', e => { if (e.target === $('view') || lk.on || T0 - rightAt < .4) e.preventDefault(); });
const ptr = {}; // dragging works when the mouse cannot be captured, and on touch screens
$('view').addEventListener('pointerdown', e => { byTouch = e.pointerType === 'touch'; if (!me.on) return; document.activeElement?.blur(); try { $('view').setPointerCapture(e.pointerId); } catch (_) { } ptr[e.pointerId] = { x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, move: e.pointerType === 'touch' && e.clientX < innerWidth * .45 }; if (e.pointerType === 'touch') $('touch').hidden = false; else if (!me.lock) grab(); });
$('view').addEventListener('pointermove', e => { const p = ptr[e.pointerId]; if (!p || me.lock) return; if (p.move) { const a = (e.clientX - p.sx) / 52, b = (e.clientY - p.sy) / 52, L = Math.max(1, Math.hypot(a, b)); stick.x = a / L; stick.y = b / L; $('nub').style.transform = `translate(${stick.x * 34}px,${stick.y * 34}px)`; } else look(e.clientX - p.x, e.clientY - p.y, .0045); p.x = e.clientX; p.y = e.clientY; });
for (const n of ['pointerup', 'pointercancel']) $('view').addEventListener(n, e => { if (ptr[e.pointerId]?.move) { stick.x = stick.y = 0; $('nub').style.transform = ''; } delete ptr[e.pointerId]; });
$('time').oninput = e => { hour = +e.target.value % 24; };
$('bmap').onclick = $('mini').onclick = () => map(true); $('mapx').onclick = () => map(false); $('bview').onclick = e => { person(); e.target.blur(); }; $('bfly').onclick = e => { fly(); e.target.blur(); }; $('bsnd').onclick = e => { mute(); e.target.blur(); }; $('repair').onclick = e => { repair(); e.target.blur(); }; $('hint').onclick = e => { doUse(); e.target.blur(); }; $('bpunch').onpointerdown = () => attack(); $('block').onpointerdown = () => lockHold(lk.on ? null : 'touch'); $('jump').onpointerdown = () => { if (me.car) keys.Space = true; else hop(); }; for (const n of ['pointerup', 'pointercancel', 'pointerleave']) $('jump').addEventListener(n, () => keys.Space = false);
if (isTouch) $('keys').innerHTML = '<dt>Left thumb</dt><dd>Walk, push further to run</dd><dt>Right thumb</dt><dd>Look around</dd><dt>Cars</dt><dd>Walk up and tap to steal one</dd><dt>Map</dt><dd>Travel between the sights</dd><dt>Punch</dt><dd>Tap three times for a combo</dd><dt>Lock on</dt><dd>Keep someone in view, and circle them in a fight</dd><dt>Third person</dt><dd>See yourself walking</dd><dt>Fly</dt><dd>Soar over the rooftops</dd>';


// ---------- editor (editor.js) ----------
const ed = cityEditor({ roadY, sit, T, V3, $, C, scene, cam, gl, objs, tiles, solid, unsolid, hash, near, pushOut, at, DRIVE, B0, lamps, lamps0, pools, glowG, glowN, SPARE, glows, clocks, heads, headI, lists: [trees, lamps, benches, bins, rail, phones, posts, shelters, parked, bl, semis, ...solos, terraces, yardsB, tudors, stones, irons, redshops, offices, highs, towers, works, docks, ...clutter], RAMPS, me, hero, keys, say, person, drawMap, mat4, isTouch,
  open() { options(false, false); document.exitPointerLock?.(); fightOff(); lockHold(null); lk.box = 0; lockMark(); for (const k in keys) keys[k] = false; stick.x = stick.y = 0; map(false); engine(0, 0, 0); $('hud').hidden = true; $('hint').hidden = true; hintWas = ''; if (!me.car && !me.act && !me.rag) { hero.visible = true; hero.position.set(me.x, me.y + .95, me.z); hero.rotation.set(0, me.third ? me.face : me.yaw + PI, 0); } },
  close() { $('hud').hidden = false; for (const k in keys) keys[k] = false; if (!me.third && !me.act && !me.rag) hero.visible = false; drawMap(); if (!me.car && !me.fly && me.y < 3 && near(me.x, me.z).some(b => b.y0 < me.y + 1.6 && b.y1 > me.y + .45 && pushOut(b, me.x, me.z, .2))) { const q = go(me.x, me.z); if (q) { me.x = q[0]; me.z = q[1]; me.y = 0; } } } });
$('bed').onclick = e => { e.target.blur(); ed.open(); };

// ---------- options: volume, time of day and field of view, in a panel under the clock ----------
const optsOpen = () => !$('opts').hidden, optTime = () => { $('timep').textContent = $('ct').textContent; if (!$('time').matches(':active')) $('time').value = hour; $('time').disabled = $('bstill').disabled = net.guest; $('timeh').hidden = !net.guest; $('bstill').textContent = timeStill() ? 'Frozen' : 'Freeze'; $('bstill').setAttribute('aria-pressed', timeStill()); wxUI(); };
let timeHeld = false; const timeStill = () => net.guest ? !!net.still : timeHeld; // the clock stopped with the Freeze button; the host's button counts for everyone. The slider and the [ and ] keys still move it
let optLock = false; // was the mouse steering the view when it opened?
const options = (v = !optsOpen(), back = true) => {
  if (v === optsOpen()) return; $('opts').hidden = !v; $('bopt').setAttribute('aria-expanded', v); $('clock').setAttribute('aria-expanded', v);
  if (v) { optLock = me.lock; document.exitPointerLock?.(); map(false); if ($('netbox')) $('netbox').hidden = true; optTime(); volUI(); }
  else { document.activeElement?.blur(); if (back && optLock && me.on && !ed.on && !isTouch && !pad.on) grab(); }
};
for (const id of ['bopt', 'clock']) $(id).onclick = e => { e.currentTarget.blur(); options(); }; $('optx').onclick = () => options(false); SKIES.forEach((_, i) => $('bwx' + i).onclick = () => { if (net.guest) return; wx.kind = i; wxUI(); }); $('bstill').onclick = () => { if (net.guest) return; timeHeld = !timeHeld; optTime(); };
$('view').addEventListener('pointerdown', () => options(false, false)); $('bnet')?.addEventListener('click', () => options(false, false));
addEventListener('keydown', e => { // before the rest of the game hears it
  if (optsOpen() && e.code === 'Escape') { options(false, false); e.stopImmediatePropagation(); return; }
  if (e.code !== 'KeyO' || !me.on || ed.on || lapV.on || e.repeat || e.ctrlKey || e.metaKey || e.altKey || !$('map').hidden || e.target.tagName === 'INPUT' && e.target.type !== 'range') return; options(); e.stopImmediatePropagation();
}, true);
// field of view, top to bottom in degrees, one for each view and remembered for next time. Speed widens it on top of this
const FOV = { was: 70, least: 50, most: 100, wide: 125 }, fovs = {}; // what the game was built round; the sliders' ends; as wide as it ever gets with speed added
for (const k of ['fov1', 'fov3']) {
  let v = NaN; try { v = parseFloat(localStorage.getItem('rv-' + k)); } catch (_) { } fovs[k] = v >= FOV.least && v <= FOV.most ? v : FOV.was;
  const show = () => { $(k).value = fovs[k]; $(k + 'p').textContent = fovs[k] + '°'; $(k).setAttribute('aria-valuetext', fovs[k] + ' degrees'); }; show();
  $(k).oninput = e => { fovs[k] = clamp(Math.round(+e.target.value), FOV.least, FOV.most); try { localStorage.setItem('rv-' + k, fovs[k]); } catch (_) { } show(); };
}
let fovView = null; // which view it was last frame: changing view jumps straight to the other one's setting instead of zooming there
const fovNow = more => { const k = me.third ? 'fov3' : 'fov1'; if (fovView && fovView !== k) { cam.fov += fovs[k] - fovs[fovView]; lens(); } fovView = k; return Math.min(FOV.wide, fovs[k] + (cam.aspect < 1 ? 12 : 0) + more); };
const lens = () => { cam.updateProjectionMatrix(); glowM.uniforms.H.value = innerHeight * ratio * .9 * Math.tan(FOV.was * PI / 360) / Math.tan(cam.fov * PI / 360); }; // lamp glows are sized in pixels, so they follow the view
const optNudge = (el, d) => { el.value = el.id === 'time' ? (hour + d * .5 + 24) % 24 : +el.value + d * 5; el.dispatchEvent(new Event('input')); optTime(); }; // a controller moving a slider

// ---------- time trials at the raceway: stop behind the line, drive a lap through every checkpoint, inside the barriers ----------
const TRIAL = { wait: 3, zone: 30, n: 12, half: 6.4, show: 9 }; // seconds to sit still; how far behind the line counts; checkpoints; half the width of one; how long a result stays up
const CPS = Array.from({ length: TRIAL.n }, (_, i) => Math.round((i + 1) * LN / (TRIAL.n + 1))); // which samples of the lap they stand on
const TT = { on: '', V: null, t: 0, sat: 0, next: 0, i: 0, miss: false, splits: [], gap: '', gapT: 0, end: 0, bar: 0, text: '', why: '', best: (() => { try { return JSON.parse(localStorage.getItem('rv-laps')) || {}; } catch (_) { return {}; } })() }; // on: '', 'ready', 'run' or 'done'. best laps by kind of vehicle
const lapTime = t => { const c = Math.floor(t * 100 + 1e-6); return Math.floor(c / 6000) + ':' + String(Math.floor(c / 100) % 60).padStart(2, '0') + '.' + String(c % 100).padStart(2, '0'); };
const chime = (f, len = .16, v = .14) => { if (!ac) return; const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime; o.type = 'triangle'; o.frequency.value = f; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0001, t + len); o.connect(g).connect(out); o.start(t); o.stop(t + len + .02); };
const lineRy = q => Math.atan2(-q.fx, -q.fz);
const trialBar = (() => { // the banner, let down from the start gantry
  const W = 13.3, H = 1.7, c = document.createElement('canvas'), g = c.getContext('2d'), q = LAP[0], o = new T.Group(); c.width = 2048; c.height = 262; const tex = new T.CanvasTexture(c); tex.colorSpace = T.SRGBColorSpace; tex.anisotropy = 8;
  const m = new T.MeshBasicMaterial({ map: tex }), geo = new T.PlaneGeometry(W, H).translate(0, -H / 2, 0); for (const s of [0, PI]) { const p = new T.Mesh(geo, m); p.rotation.y = s; p.position.z = s ? -.02 : .02; o.add(p); }
  o.position.set(q.x - q.fx * .3, 4.85, q.z - q.fz * .3); o.rotation.y = lineRy(q); o.visible = false; scene.add(o);
  const draw = (a, b, back, ink) => { g.fillStyle = back; g.fillRect(0, 0, 2048, 262); for (const x0 of [0, 2048 - 264]) for (let i = 0; i < 6; i++) for (let j = 0; j < 6; j++) { g.fillStyle = (i + j) % 2 ? '#17181c' : '#fff'; g.fillRect(x0 + i * 44, j * 44, 44, 44); } g.fillStyle = ink; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '800 132px "Barlow Condensed","Arial Narrow",Arial'; g.fillText(a, 1024, b ? 92 : 138, 1440); if (b) { g.font = '700 84px "Barlow Condensed","Arial Narrow",Arial'; g.fillText(b, 1024, 204, 1440); } tex.needsUpdate = true; };
  return { o, set(k) { if (TT.text === k) return; TT.text = k; if (k === 'ready') draw('TIME TRIAL READY', 'Cross the line to start', '#1f5a3c', '#f4ecdc'); else if (k) draw('FINISH', '', '#17181c', '#fff'); } };
})();
const gates = [0, 1].map(k => { // the next checkpoint in yellow, and the one after it in white
  const o = new T.Group(), mat = a => new T.MeshBasicMaterial({ color: k ? '#ffffff' : '#ffc21a', transparent: a < 1, opacity: a, depthWrite: a === 1, side: T.DoubleSide }), W = TRIAL.half * 2;
  for (const s of [-1, 1]) { const p = new T.Mesh(new T.CylinderGeometry(.2, .2, 3.4, 10).translate(0, 1.7, 0), mat(1)); p.position.x = s * TRIAL.half; o.add(p); }
  const line = new T.Mesh(new T.PlaneGeometry(W, 1.8).rotateX(-PI / 2), mat(k ? .45 : .85)), veil = new T.Mesh(new T.PlaneGeometry(W, 3).translate(0, 1.5, 0), mat(k ? .1 : .3)); line.position.y = .07; o.add(line, veil); o.visible = false; scene.add(o); return o;
});
const trialGates = () => gates.forEach((o, k) => { const c = TT.on === 'run' ? CPS[TT.next + k] : undefined; o.visible = c !== undefined; if (o.visible) { const q = LAP[c]; o.position.set(q.x, 0, q.z); o.rotation.y = lineRy(q); } });
const offLine = (q, x, z) => [(x - q.x) * q.fx + (z - q.z) * q.fz, (x - q.x) * q.fz - (z - q.z) * q.fx]; // how far past a sample of the lap, and how far to its left
const crossed = (q, a, b, l, r) => { const [u0] = offLine(q, a[0], a[1]), [u1] = offLine(q, b[0], b[1]); if (u0 >= 0 || u1 < 0 || u1 - u0 > 12) return -1; const f = u0 / (u0 - u1), [, o] = offLine(q, lerp(a[0], b[0], f), lerp(a[1], b[1], f)); return o < l && o > -r ? f : -1; }; // driven over going forwards? how far through the frame, or -1
const trialEnd = why => { const run = TT.on === 'run'; TT.on = ''; TT.sat = 0; TT.V = null; trialGates(); if (run && why) { TT.why = why; say(why + ': time trial cancelled'); chime(196, .5); } };
const trialUI = (a, t, b, c, bad) => { const set = (id, s) => { const e = $(id); if (e.textContent !== s) e.textContent = s; }; $('trial').hidden = !a; if (!a) return; set('trh', a); set('trt', t); set('trs', b); set('trb', c); $('trt').hidden = !t; $('trb').hidden = !c; $('trs').classList.toggle('bad', !!bad); };
const bestText = k => TT.best[k] ? 'Best in this car ' + lapTime(TT.best[k].t) : '';
function trial(dt) {
  const V = me.car && !me.pas && !me.act ? me.car : null, at0 = LAP[0]; let near0 = '';
  if (TT.on === 'ready' || TT.on === 'run') { if (V !== TT.V) trialEnd('You got out'); }
  if (!V) TT.nose = null;
  else {
    const nose = [V.x + V.F.x * V.len / 2, V.z + V.F.z * V.len / 2], was = TT.V === V && TT.nose || nose, [u, o] = offLine(at0, nose[0], nose[1]), still = V.v.length() < .6, ahead = V.F.x * at0.fx + V.F.z * at0.fz > .8, on = o < at0.ol && o > -at0.or; TT.nose = nose;
    if (TT.on === '' || TT.on === 'done') {
      const here = on && ahead && still && V.wheels > 1; TT.sat = here && u <= 0 && u > -TRIAL.zone ? TT.sat + dt : 0;
      if (TT.sat > .5) near0 = 'wait'; else if (here && u > 0 && u < V.len + 1 && TT.on === '') near0 = 'over';
      if (TT.sat >= TRIAL.wait) { TT.on = 'ready'; TT.V = V; near0 = ''; trialBar.set('ready'); chime(660); }
    } else if (TT.on === 'ready') {
      const f = crossed(at0, was, nose, at0.ol, at0.or);
      if (f >= 0) { Object.assign(TT, { on: 'run', t: dt * (1 - f), next: 0, i: 0, miss: false, splits: [], gap: '', why: '' }); trialGates(); chime(880, .4, .2); }
      else if (!on || u > 0 || u < -TRIAL.zone - 15) trialEnd();
    } else {
      let b = 1e9, i = TT.i; for (let k = -15; k <= 15; k++) { const j = (TT.i + k + LN) % LN, q = LAP[j], d = (q.x - V.x) ** 2 + (q.z - V.z) ** 2; if (d < b) { b = d; i = j; } } TT.i = i; // follow the car round, so another stretch of track close by can't be mistaken for this one
      const q = LAP[i], [a, l] = offLine(q, V.x, V.z);
      if (l > q.ol + .2 || l < -q.or - .2 || Math.abs(a) > 8) trialEnd('You left the track');
      else {
        const c = CPS[TT.next], f = c === undefined ? crossed(at0, was, nose, at0.ol, at0.or) : crossed(LAP[c], was, nose, TRIAL.half, TRIAL.half), old = TT.best[V.k];
        if (f >= 0) {
          const t = TT.t + dt * f, d = old && (c === undefined ? old.t : old.s[TT.next]) !== undefined ? t - (c === undefined ? old.t : old.s[TT.next]) : null; TT.gap = d === null ? '' : (d < 0 ? '-' : '+') + Math.abs(d).toFixed(2) + ' s'; TT.gapT = 2.5;
          if (c !== undefined) { TT.splits.push(t); TT.next++; TT.miss = false; trialGates(); chime(TT.next === TRIAL.n ? 990 : 740); if (TT.next === TRIAL.n) trialBar.set('finish'); }
          else {
            const first = !old, better = first || t < old.t; if (better) { TT.best[V.k] = { t, s: TT.splits }; try { localStorage.setItem('rv-laps', JSON.stringify(TT.best)); } catch (_) { } lapNew(V.k); }
            Object.assign(TT, { on: 'done', t, end: TRIAL.show, sat: 0, last: { t, k: V.k, better, first, was: old?.t } }); trialGates(); say('Lap time ' + lapTime(t) + (better && !first ? ', a new best!' : '')); for (const [n, h] of [[0, 660], [130, 880], [260, 1100]]) setTimeout(() => chime(h, .3, .2), n);
          }
        }
        if (TT.on === 'run') { TT.t += dt; const past = c === undefined || f >= 0 ? 0 : ((i - c + LN * 1.5) % LN) - LN / 2; if (!TT.miss && past > 4 && past < LN / 4) { TT.miss = true; say('Missed checkpoint ' + (TT.next + 1)); chime(220, .3); } }
      }
    }
  }
  if (TT.on === 'done' && (TT.end -= dt) <= 0) { TT.on = ''; TT.V = null; } if (TT.gapT > 0 && (TT.gapT -= dt) <= 0) TT.gap = '';
  const down = TT.on === 'ready' || TT.on === 'run' && TT.next === TRIAL.n; TT.bar = clamp(TT.bar + (down ? dt : -dt) * (calm ? 99 : 2.5), 0, 1); trialBar.o.visible = TT.bar > 0; trialBar.o.scale.y = Math.max(.01, TT.bar);
  const k = V?.k; if (TT.on === 'run') trialUI('Time trial', lapTime(TT.t), TT.miss ? 'Go back to checkpoint ' + (TT.next + 1) : TT.next < TRIAL.n ? 'Checkpoint ' + (TT.next + 1) + ' of ' + TRIAL.n : 'To the finish line', TT.gap || bestText(k), TT.miss);
  else if (TT.on === 'ready') trialUI('Time trial ready', '', 'Cross the line to start', bestText(k)); else if (near0 === 'wait') trialUI('Time trial', '', 'Hold still: ' + Math.ceil(TRIAL.wait - TT.sat), bestText(k)); else if (near0 === 'over') trialUI('Time trial', '', 'Back up behind the line', '');
  else if (TT.on === 'done') { const L = TT.last; trialUI(L.better ? 'New best lap' : 'Lap complete', lapTime(L.t), L.first ? 'First lap in this car' : L.better ? 'Was ' + lapTime(L.was) : lapTime(L.t - L.was).replace(/^0:0?/, '') + ' s off your best', L.better ? '' : bestText(L.k)); } else trialUI();
}
const trialMini = () => { if (TT.on !== 'run') return; const k = MINI.k, { width: W, height: H } = mg.canvas; for (let n = TRIAL.n - 1; n >= TT.next; n--) { const q = LAP[CPS[n]]; mg.beginPath(); mg.arc(W / 2 + (q.x - me.x) * k, H / 2 + (q.z - me.z) * k, n === TT.next ? 10 : 7, 0, 7); mg.fillStyle = n === TT.next ? '#ffc21a' : '#fff'; mg.fill(); mg.strokeStyle = '#17191d'; mg.lineWidth = 3; mg.stroke(); } }; // checkpoints still to come

// ---------- the dark patch under every vehicle: the daylight that can't reach in there. It stays within the bodywork, and the sun's own shadow does the rest ----------
const SHADE = { dark: .75, far: 300, long: 1, wide: 1.04, up: .035, gone: 3.5 }; // how dark; how far off parked ones are drawn; its size against the vehicle's; height off the road; how high a vehicle is when its patch has faded out
const shadeI = (() => {
  const n = 96, c = document.createElement('canvas'); c.width = c.height = n; const g = c.getContext('2d'), I = g.createImageData(n, n), at = i => Math.min(i + .5, n - i - .5) / n;
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const a = 255 * smooth(0, .11, at(i)) * smooth(0, .23, at(j)); I.data.set([a, a, a, 255], (j * n + i) * 4); } g.putImageData(I, 0, 0);
  const m = new T.MeshBasicMaterial({ color: 0, alphaMap: new T.CanvasTexture(c), opacity: SHADE.dark, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -6 });
  m.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float aThin; varying float vThin;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvThin = aThin;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vThin;').replace('#include <alphamap_fragment>', '#include <alphamap_fragment>\ndiffuseColor.a *= 1. - vThin;'); };
  const max = cars.length + parked.length + 300, geo = new T.PlaneGeometry(1, 1).rotateX(-PI / 2); geo.setAttribute('aThin', new T.InstancedBufferAttribute(new Float32Array(max), 1).setUsage(T.DynamicDrawUsage));
  const o = new T.InstancedMesh(geo, m, max); o.instanceMatrix.setUsage(T.DynamicDrawUsage); o.castShadow = o.receiveShadow = o.frustumCulled = false; o.renderOrder = -1; o.count = 0; o.name = 'vehicle shade'; scene.add(o); return o;
})();
const rides = new Set(), shS = new V3(), shA = new V3(), shB = new V3(), shC = new V3(); // rides: every vehicle that is driven, rolling or left somewhere (makeRide adds them, scrap takes them away)
const shades = () => {
  const max = shadeI.instanceMatrix.count, thin = shadeI.geometry.attributes.aThin, e = cam.position; let n = 0; const size = k => shS.set(KIND[k].len * SHADE.long, 1, SPEC[k].w * SHADE.wide), put = t => { if (n < max) { shadeI.setMatrixAt(n, M0); thin.array[n++] = t; } };
  for (const V of rides) { // first, as these matter most
    if (!V.g.parent) { rides.delete(V); continue; } if (!V.g.visible) continue;
    const up = Math.abs(V.U.y), S = SPEC[V.k], level = V.U.y > .8, p = V.g.position, on = rampUp.on, x = level ? p.x : V.p.x, z = level ? p.z : V.p.z, floor = floorAt(x, z, level ? p.y + .3 : V.p.y); rampUp.on = on;
    const gap = Math.max(0, level ? p.y - floor : V.p.y - floor - lerp(S.w / 2, S.h / 2, up)); if (gap > SHADE.gone) continue; size(V.k);
    const F = v1.set(1, 0, 0).applyQuaternion(V.g.quaternion), flat = Math.hypot(F.x, F.z), ry = flat > .05 ? ryOf(F.x, F.z) : V.ry, k = 1 + gap * .12, fx = Math.cos(ry), fz = -Math.sin(ry);
    if (level) { shS.x *= k; shS.z *= k; } else shS.set(Math.max(S.h, shS.x * flat) * k, 1, lerp(S.h, S.w, up) * SHADE.wide * k); // in the air, or on its side or roof
    const tilt = (dx, dz) => { const y = p.y + .9, d = floorAt(x + dx, z + dz, y) - floorAt(x - dx, z - dz, y); return Math.abs(d) < 1.3 ? d / 2 : 0; }, a = level ? tilt(fx * 1.1, fz * 1.1) / 1.1 : 0, b = level ? tilt(-fz * .6, fx * .6) / .6 : 0; rampUp.on = on; // the slope of the ground there, along the vehicle and across it
    M0.makeBasis(shA.set(fx, a, fz).normalize(), shB.set(fz * b - fx * a, 1, -fx * b - fz * a).normalize(), shC.set(-fz, b, fx).normalize()).scale(shS).setPosition(x, floor + SHADE.up, z); put(smooth(.1, SHADE.gone, gap));
  }
  for (const c of cars) { M0.makeRotationY(c.ry); if (c.tilt) M0.multiply(M1.makeRotationZ(Math.atan(c.tilt))); M0.scale(size(c.k)).setPosition(c.x, SHADE.up + (c.y ? c.y + .02 : -STEP.drop), c.z); put(0); }
  for (const c of parked) { const m = c.m.elements; if (c.gone || Math.abs(m[12] - e.x) > SHADE.far || Math.abs(m[14] - e.z) > SHADE.far) continue; const k = c.k || 0; M0.copy(c.m).scale(size(k)); M0.elements[13] += SHADE.up; put(0); }
  shadeI.count = n; shadeI.instanceMatrix.needsUpdate = thin.needsUpdate = true;
};
// ---------- the raceway's scoreboard shows best laps: press E at race control's door, and the camera swings over to it ----------
const LAPB = { rows: 5, out: 2.1, back: 1.2, near: 2.6, order: [7, 3, 4, 5, 6, 8, 9, 0, 10, 11, 12, 1, 13, 2] }; // how many times fit; seconds for the camera to get there and back; how close to the door you have to be; the order vehicles come up in
const lapV = { on: false, u: 0, k: null, arc: 0, lock: false, to: new V3(), q: new T.Quaternion(), p: new V3() }; // u: how far over the camera is
const lapMe = (() => { let i = ''; try { i = localStorage.getItem('rv-id') || ''; } catch (_) { } if (!/^[a-z0-9]{6,20}$/.test(i)) { i = Math.random().toString(36).slice(2, 12).padEnd(6, '0'); try { localStorage.setItem('rv-id', i); } catch (_) { } } return i; })(); // tells your times from other people's, whatever anyone is called
const lapOf = (() => { try { return JSON.parse(localStorage.getItem('rv-board')) || {}; } catch (_) { return {}; } })(); // other people's best laps: kind of vehicle, then player, then { n: name, t: seconds }. Your own are in TT.best
const lapPro = {"id":"pjoz4nzpi6","name":"Nate","laps":{"1":53.346,"2":66.495,"6":33.442,"9":23.325},"others":{"s2hkmso0or":{"laps":{"0":45.316,"1":51.217,"2":63.606,"3":35.15,"4":35.123,"5":35.917,"6":31.809,"7":29.959,"8":21.501,"9":21.789,"10":45.259,"11":45.23,"12":45.351,"13":51.05},"n":"Mitchy"}}}; // the times that come with the game: laps.json, filled in by npm run laps in desktop
const myLap = k => TT.best[k] ? { [lapMe]: { n: net.name || 'Player', t: TT.best[k].t } } : {};
const lapsAll = () => Object.fromEntries(SPEC.map((_, k) => [k, { ...lapOf[k], ...myLap(k) }]).filter(([, o]) => Object.keys(o).length));
const takeLaps = (o, live) => { // someone else's times; gives back whatever was news
  const news = {}; if (!o || typeof o !== 'object') return null;
  for (const k in o) { if (!SPEC[k] || !/^\d+$/.test(k) || !o[k] || typeof o[k] !== 'object') continue; for (const id of Object.keys(o[k]).slice(0, 60)) {
    const e = o[k][id], t = +e?.t, n = String(e?.n || 'Player').slice(0, 20); if (id === lapMe || !/^[a-z0-9]{6,20}$/.test(id) || !(t > 5 && t < 3600)) continue; const old = lapOf[k]?.[id]; if (old && (old.t < t || old.t === t && old.n === n)) continue;
    (lapOf[k] ||= {})[id] = { n, t }; (news[k] ||= {})[id] = { n, t }; if (live && (!old || t < old.t)) say(n + ': ' + lapTime(t) + ' in the ' + SPEC[k].n); const l = Object.entries(lapOf[k]).sort((a, b) => a[1].t - b[1].t); for (const [x] of l.slice(40)) delete lapOf[k][x]; } }
  if (!Object.keys(news).length) return null; try { localStorage.setItem('rv-board', JSON.stringify(lapOf)); } catch (_) { } if (lapV.on) lapDraw(); return news;
};
const lapNew = k => { lapV.k = k; const o = { laps: { [k]: myLap(k) } }; if (net.host) tellAll(o); else netTell(o); if (lapV.on) lapDraw(); if (lapCan(k)) askOpen(k); }; // you've set a new best
const lapName = k => SPEC[k].n[0].toUpperCase() + SPEC[k].n.slice(1);
const proOf = k => { const l = [[lapPro.id, lapPro.name || 'Posh Monkey', lapPro.laps[k]], ...Object.entries(lapPro.others || {}).map(([id, e]) => [id, e.n, e.laps[k]])]; return l.filter(e => e[2]); }; // the shipped times for a vehicle: id, name, seconds
const lapRows = k => {
  const o = { ...lapOf[k] }; let mine = TT.best[k]?.t ?? Infinity; delete o[lapMe]; for (const [id, n, t] of proOf(k)) if (id === lapMe) mine = Math.min(mine, t); else if (!(o[id]?.t <= t)) o[id] = { n, t }; // one line each, whichever of their times is faster
  return [...Object.values(o), ...(mine < Infinity ? [{ n: net.name || 'You', t: mine, me: true }] : [])].sort((a, b) => a.t - b.t);
};
const lapBoardT = t => { const c = Math.floor(t * 100 + 1e-6), z = v => String(v).padStart(2, '0'); return z(Math.floor(c / 6000)) + '.' + z(Math.floor(c / 100) % 60) + '.' + z(c % 100); };
const lapC = document.createElement('canvas'), lapT = new T.CanvasTexture(lapC); lapC.width = 2048; lapC.height = 890; lapT.colorSpace = T.SRGBColorSpace; lapT.anisotropy = 8;
const lapO = new T.Mesh(new T.PlaneGeometry(10.7, 4.65), new T.MeshBasicMaterial({ map: lapT })); lapO.matrixAutoUpdate = false; lapO.visible = false; scene.add(lapO); // covers the painted numbers while someone is looking
const lapDraw = () => {
  const g = lapC.getContext('2d'), k = lapV.k, l = lapRows(k), F = '"Barlow Condensed","Arial Narrow",Arial'; g.fillStyle = '#060608'; g.fillRect(0, 0, 2048, 890); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#fff'; g.font = '800 148px ' + F; g.fillText(lapName(k) + ' Best Times:', 1024, 100, 1960);
  let show = l.slice(0, LAPB.rows); const i = l.findIndex(e => e.me); if (i >= LAPB.rows) show[LAPB.rows - 1] = l[i]; // yours is always up there
  g.font = '700 128px ' + F; show.forEach((e, j) => { g.fillStyle = e.me ? '#ffc21a' : '#fff'; g.fillText(e.n + ': ' + lapBoardT(e.t), 1024, 248 + j * 136, 1960); }); if (!l.length) { g.fillStyle = '#a9adb5'; g.fillText('No times yet', 1024, 300); } lapT.needsUpdate = true; $('lapn').textContent = lapName(k); $('laps').classList.toggle('send', lapCan(k)); $('lapsend').hidden = !lapCan(k); };
const lapTurn = d => { if (!$('lapask').hidden) askClose(); const o = LAPB.order; lapV.k = o[(o.indexOf(lapV.k) + d + o.length) % o.length]; lapDraw(); };
const lapObj = n => objs.find(o => o.name === n), lapNear = () => { // at race control, or stood in front of the board itself
  if (me.fly || me.car || me.y > 1.5) return false; const c = lapObj('Race control'), b = lapObj('Scoreboard'); if (!b || b.del) return false; const p = new V3(me.x, me.y, me.z), at = ob => ob.D ? v1.copy(p).applyMatrix4(M1.copy(ob.D).invert()) : v1.copy(p);
  if (c && !c.del) { const q = at(c), d = loc(c.x, c.z, c.ry, 0, 6), out = (q.x - d[0]) * Math.sin(c.ry) + (q.z - d[1]) * Math.cos(c.ry); if (out > 0 && Math.hypot(q.x - d[0], q.z - d[1]) < LAPB.near) return true; } const q = at(b); return Math.abs(q.x - b.x) < 7 && q.z > b.z && q.z - b.z < 13;
};
const doorO = (() => { // a faint warm glow round the frame of race control's door
  const t = canvasTex(256, 384, (g, w, h) => { g.clearRect(0, 0, w, h); g.strokeStyle = '#ffc45a'; g.shadowColor = '#ffb030'; g.lineWidth = 7; for (const b of [46, 24, 10]) { g.shadowBlur = b; g.beginPath(); g.moveTo(56, h + 30); g.lineTo(56, 58); g.lineTo(w - 56, 58); g.lineTo(w - 56, h + 30); g.stroke(); } });
  const o = new T.Mesh(new T.PlaneGeometry(3.4, 3.6).translate(0, 1.8, 0), new T.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, toneMapped: false })); o.matrixAutoUpdate = false; o.renderOrder = 2; scene.add(o); return o;
})();
let doorC = null; const doorGlow = () => { // follows the tower if it's moved in the world editor
  const c = doorC ||= lapObj('Race control'); if (!c || c.del) { doorO.visible = false; return; } const p = loc(c.x, c.z, c.ry, 0, 6.235); doorO.matrix.makeRotationY(c.ry).setPosition(p[0], 0, p[1]); if (c.D) doorO.matrix.premultiply(c.D); const e = doorO.matrix.elements, d = Math.hypot(me.x - e[12], me.z - e[14]); doorO.visible = d < 150; if (!doorO.visible) return;
  doorO.material.opacity = (.5 + .3 * smooth(0, 1, clamp((10 - d) / 7, 0, 1))) * (calm ? 1 : .88 + .12 * Math.sin(performance.now() / 700)); // a little brighter as you walk up, and slowly breathing
};
const lapOpen = () => {
  if (lapV.on || fade || ed.on || me.act || me.rag) return; const b = lapObj('Scoreboard'); if (!b) return; options(false, false); lapV.lock = me.lock; document.exitPointerLock?.(); fightOff(); lockHold(null); for (const k in keys) keys[k] = false; stick.x = stick.y = 0; me.vx = me.vz = 0;
  if (lapV.k === null) lapV.k = LAPB.order.find(k => TT.best[k]) ?? LAPB.order.find(k => lapRows(k).length) ?? LAPB.order[0]; lapDraw();
  lapO.matrix.makeTranslation(b.x, 4.96, b.z + .26); if (b.D) lapO.matrix.premultiply(b.D); lapO.visible = true;
  const t = Math.tan(cam.fov * PI / 360), far = Math.max(3.9 / t, 6.6 / (t * cam.aspect)), at = new V3(b.x, 5.35, b.z + .2), eye = new V3(b.x, 5.1, b.z + .2 + far); if (b.D) { at.applyMatrix4(b.D); eye.applyMatrix4(b.D); } eye.y = Math.max(eye.y, .8); lapV.to.copy(eye); lapV.q.setFromRotationMatrix(M1.lookAt(eye, at, UP)); // near enough to fill the view, whatever shape the window is
  const from = cam.position; lapV.arc = -1; for (const h of [2, 6, 12, 20, 30]) { let ok = true; for (let i = 1; i < 60 && ok; i++) { lapPath(from, i / 60, h, v1); ok = !camBlocked(v1.x, v1.y, v1.z); } if (ok) { lapV.arc = h; break; } } // over whatever is in the way
  lapV.on = true; $('hud').hidden = true; $('laps').hidden = false; if (lapV.arc < 0 || calm) lapV.u = 1;
};
const lapPath = (a, u, h, out) => { const e = smooth(0, 1, u), across = e * e * (1.6 - .6 * e); out.lerpVectors(a, lapV.to, across); out.y = lerp(a.y, lapV.to.y, across) + h * Math.sin(PI * Math.pow(e, .6)); return out; }; // up first, then across
const lapClose = (regrab = false) => { if (!lapV.on) return; askClose(); lapV.on = false; $('laps').hidden = true; $('hud').hidden = !me.on || ed.on; document.activeElement?.blur(); hintWas = ''; $('hint').hidden = true; if (lapV.arc < 0 || calm) lapV.u = 0; if (regrab && lapV.lock && !isTouch && !pad.on) grab(); };
const lapCam = dt => { // each frame, once the ordinary camera is where it wants to be
  doorGlow();
  if (lapV.on && (me.act || me.rag || me.car || fade || ed.on || !me.on)) lapClose(); if (!lapV.on && !lapV.u) return;
  lapV.u = clamp(lapV.u + (lapV.on ? dt / LAPB.out : -dt / LAPB.back), 0, 1); if (!lapV.u || ed.on || shot) { lapV.u = 0; lapO.visible = false; if (!me.third && !ed.on) hero.visible = false; return; }
  const u = lapV.u; lapPath(lapV.p.copy(cam.position), u, Math.max(0, lapV.arc), cam.position); cam.quaternion.slerp(lapV.q, smooth(0, 1, Math.min(1, u * 1.25))); fpG.visible = false;
  if (!me.third && !me.act && !me.rag && !me.car) { hero.visible = u > .12; hero.position.set(me.x, me.y + .95, me.z); hero.rotation.set(0, me.yaw + PI, 0); } // you're still stood there
};
// ---------- beaten the times that came with the game, or there weren't any? you can send yours in (desktop only, and only if you say so) ----------
const lapSent = (() => { try { return JSON.parse(localStorage.getItem('rv-sent')) || {}; } catch (_) { return {}; } })(), asking = { k: null, end: 0, busy: false };
const askOpen = k => { const best = proOf(k).sort((a, b) => a[2] - b[2])[0]; asking.k = k; asking.busy = false; $('askh').textContent = !best ? 'First time on the board!' : best[0] === lapMe ? 'You beat your own record!' : 'You beat ' + best[1] + '\u2019s time!'; $('askt').textContent = lapName(k) + ', ' + lapTime(TT.best[k].t) + '. Send it in?'; $('askn').value = net.name; $('askm').textContent = ''; $('lapask').hidden = false; clearTimeout(asking.end); if (!lapV.on) asking.end = setTimeout(() => { if (document.activeElement !== $('askn') && !asking.busy) askClose(); }, 25000); };
const askClose = () => { clearTimeout(asking.end); if ($('lapask').hidden) return; if ($('lapask').contains(document.activeElement)) document.activeElement.blur(); $('lapask').hidden = true; asking.k = null; };
const askSend = async () => {
  const k = asking.k, b = TT.best[k], name = $('askn').value.trim().slice(0, 20), m = s => { $('askm').textContent = s; }; if (k === null || asking.busy || !b) return; if (!name) { document.exitPointerLock?.(); $('askn').focus(); return m('Type your name first'); }
  if (name !== net.name) { net.name = name; if ($('netname')) $('netname').value = name; try { localStorage.setItem('rv-name', name); } catch (_) { } } asking.busy = true; m('Sending\u2026'); let r; try { r = await rvDesk.sendLap({ id: lapMe, name, k, t: b.t, s: b.s, first: !proOf(k).length, ver: $('version').textContent.slice(1) }); } catch (_) { r = 'no'; } asking.busy = false;
  if (r === 'ok') { lapSent[k] = b.t; try { localStorage.setItem('rv-sent', JSON.stringify(lapSent)); } catch (_) { } say('Lap time sent. Nice driving!'); if (asking.k === k) askClose(); if (lapV.on) lapDraw(); } else m(r === 'offline' ? 'Couldn\u2019t reach the internet. You can try again from race control' : r === 'slow down' ? 'Too many just now. Try again later from race control' : 'That didn\u2019t work. You can try again from race control');
};
const lapCan = k => { const b = TT.best[k], p = proOf(k); return !!(self.rvDesk?.sendLap && b?.s?.length === TRIAL.n && lapPro.id !== lapMe && p.every(e => b.t < e[2]) && !(lapSent[k] <= b.t)); };
$('asky').onclick = askSend; $('askx').onclick = askClose; $('lapsend').onclick = () => askOpen(lapV.k);
addEventListener('keydown', e => { if ($('lapask').hidden || e.ctrlKey || e.metaKey || e.altKey) return; const c = e.code, typing = e.target === $('askn'), eat = () => { e.preventDefault(); e.stopImmediatePropagation(); };
  if (typing) { e.stopImmediatePropagation(); if (c === 'Enter') askSend(); else if (c === 'Escape') askClose(); return; } if (!e.repeat && c === 'KeyY') { eat(); askSend(); } else if (!e.repeat && (c === 'KeyN' || c === 'Escape' && lapV.on)) { eat(); askClose(); } else if (c === 'Tab' || /^(Enter|Space)$/.test(c) && e.target.tagName === 'BUTTON') e.stopImmediatePropagation(); else if (lapV.on) eat(); }, true);
$('lapl').onclick = () => lapTurn(-1); $('lapr').onclick = () => lapTurn(1); $('lapx').onclick = () => lapClose(true);
addEventListener('keydown', e => { if (!lapV.on || e.ctrlKey || e.metaKey || e.altKey || optsOpen()) return; const c = e.code; if (c === 'Tab') return; if (/^(Enter|Space)$/.test(c) && e.target.tagName === 'BUTTON') { e.stopImmediatePropagation(); return; }
  e.preventDefault(); e.stopImmediatePropagation(); if (c === 'ArrowLeft' || c === 'KeyA') lapTurn(-1); else if (c === 'ArrowRight' || c === 'KeyD') lapTurn(1); else if (!e.repeat && /^(KeyE|Escape|Enter|Space)$/.test(c)) lapClose(c !== 'Escape'); }, true);
for (const n of ['pointerdown', 'mousedown', 'wheel']) addEventListener(n, e => { if (lapV.on && e.target === $('view')) e.stopImmediatePropagation(); }, { capture: true, passive: true }); // no punching or grabbing the mouse meanwhile

// ---------- start the lap again: hold T (or RB, or the button) and you and your car are back on the grid, mended, with the clock at nothing ----------
const REGRID = { hold: .4, spots: [2, 3, 1, 4, 0], over: 5, walk: 30 }; // seconds to hold it, so a slip doesn't cost you a lap; P3, then the next ones if somebody is standing in it; how far over the barrier a car can be thrown and still come back; how far from it you can be on foot
const regrid = { key: false, pad: false, t: 0, V: null, ok: null, look: 0 }; // V: the car you were last driving on the track
const gridAt = (k, V) => { const q = lapAt(-4 - k * 4), o = k % 2 ? -2.3 : 2.3, u = -V.len / 2 - .35; return [q.x + q.fx * u + q.fz * o, q.z + q.fz * u - q.fx * o, q.fx, q.fz]; }; // nose just behind the painted line
const onTrack = (V, over) => LAP.some(q => { const [a, l] = offLine(q, V.x, V.z); return Math.abs(a) < 2.5 && l < q.ol + over && l > -q.or - over; }); // between the barriers, wherever on the lap that is
const regridCar = () => { // which car would come back with you, if any
  if (!me.on || ed.on || fade || me.pas || me.fly || lapV.on || !$('map').hidden) return null; 
  if (me.car) return onTrack(me.car, me.car === regrid.V ? REGRID.over : 0) ? me.car : null;
  const W = regrid.V; if (!W) return null; const V = left.includes(W) || loose.includes(W) ? W : netV.get(uidOf(W)); return V && !mates.some(m => m.car && (m.car === V || uidOf(m.car) === uidOf(V))) && Math.hypot(V.x - me.x, V.z - me.z) < REGRID.walk && onTrack(V, REGRID.over) ? V : null; // thrown out, or got out to look at the damage
};
const regridGo = () => {
  const V = regridCar(); if (!V) return false; if (me.act) endAct(); ragEnd(); fightOff();
  if (me.car !== V) { if (me.car) return false; const i = loose.indexOf(V); if (i >= 0) { loose.splice(i, 1); left.push(V); } if (left.includes(V)) { if (V.b) unsolid(V.b); V.b = null; left.splice(left.indexOf(V), 1); V.wreck = V.twin = false; V._vb = null; me.car = V; hero.visible = false; Object.assign(me, { vx: 0, vy: 0, vz: 0, boom: 0, looked: -9, jump: null }); } else getIn({ V, from: 'net' }); }
  const busy = q => [...loose, ...left, ...netV.values(), ...mates.filter(m => m.car && !m.pas).map(m => m.car)].some(o => o !== V && Math.hypot(o.x - q[0], o.z - q[1]) < (o.len + V.len) / 2 + .6) || [...peds, ...mates.filter(m => !m.car)].some(o => Math.hypot(o.x - q[0], o.z - q[1]) < V.len / 2 + .8);
  setDown(V, REGRID.spots.map(k => gridAt(k, V)).find(q => !busy(q)) || gridAt(2, V)); if (hurtCar(V)) repair(); driveUI(); me.boom = 0; V.om = 0;
  Object.assign(TT, { on: 'ready', V, t: 0, sat: 0, next: 0, i: 0, miss: false, splits: [], gap: '', gapT: 0, why: '', nose: null }); trialGates(); trialBar.set('ready'); chime(660); say('Back on the grid'); return true;
};
const regridTick = dt => {
  if (me.car && !me.pas && (TT.on === 'run' || TT.on === 'ready')) regrid.V = me.car; if ((regrid.look -= dt) <= 0) { regrid.look = .2; regrid.ok = regridCar(); }
  const held = regrid.key || regrid.pad; if (!held) regrid.t = 0; else if (regrid.t >= 0 && regridCar()) { regrid.t += dt; if (regrid.t >= REGRID.hold) { regridGo(); regrid.t = -1; } } // once each time you hold it
  const b = $('regrid'), on = !!regrid.ok; if (b.hidden === on) b.hidden = !on; if (!on) return; const s = 'Restart lap' + (isTouch && !pad.on ? '' : '  hold ' + (pad.on ? padName(5) : 'T')), f = Math.round(clamp(regrid.t / REGRID.hold, 0, 1) * 100) + '%'; if (b.textContent !== s) b.textContent = s; if (b.style.getPropertyValue('--f') !== f) b.style.setProperty('--f', f);
};
$('regrid').onclick = e => { regridGo(); e.target.blur(); };
addEventListener('keydown', e => { if (e.code === 'KeyT' && !e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey && e.target.type !== 'text' && !(e.target.tagName === 'INPUT' && e.target.type !== 'range')) regrid.key = true; }); addEventListener('keyup', e => { if (e.code === 'KeyT') regrid.key = false; }); addEventListener('blur', () => { regrid.key = false; });

// ---------- a building you can go into: a door with a glow round it on one of Branschurch's houses, and an empty room behind it ----------
// The room is far overhead and only there while you're in it, so nothing in the street can touch it. Its a (across), b (towards the door) are measured from the middle of the floor
const INSIDE = { y: 400, w: 6.4, d: 8.4, h: 3.4, near: 2.2 }, room = { on: false, solids: [] }, HOME = DOORAT.ob; // near: how close to the door you have to be
const homeAt = (a, b, y = 0) => { const p = loc(HOME.x, HOME.z, HOME.ry, a, b), v = new V3(p[0], y, p[1]); return HOME.D ? v.applyMatrix4(HOME.D) : v; }; // follows the house if it's moved in the world editor
const roomO = (() => {
  const { w, d, h } = INSIDE, b = new Batch(), wall = '#d9d2c4', t = .2; b.box(0, -t, 0, w, t, d, '#8a7a66').box(0, h, 0, w, t, d, '#eeebe4'); for (const s of [-1, 1]) b.box(s * (w + t) / 2, 0, 0, t, h, d + 2 * t, wall).box(0, 0, s * (d + t) / 2, w, h, t, wall);
  frontDoor((a, y, f, W, H, D, c) => b.box(a, y, d / 2 - f, W, H, D, c)); const o = new T.Mesh(b.build(), propMat); o.matrixAutoUpdate = false; o.visible = false; scene.add(o); return o;
})();
const glowO = [0, 1].map(() => { const o = new T.Mesh(doorO.geometry, doorO.material.clone()); o.matrixAutoUpdate = false; o.renderOrder = 2; o.visible = false; scene.add(o); return o; }), GLOW = new T.Matrix4().makeScale(.8, .955, 1); // round the inside of the door
const ARCHED = new T.Matrix4().makeScale((HOME?.stone?.w || STO.w) / STO.w, 1, 1); { // and an arched glow round the outside: brightest on the edge of the stone surround, fading outwards
  const g = new T.BufferGeometry(), p = [], c = [], n = 20, R = [[.5, .35], [.6, 1], [.78, .55], [1.02, .18], [1.35, 0]], out = (i, r) => i < 0 ? [r, .1] : i > n ? [-r, .1] : [Math.cos(PI * i / n) * r, 2.12 + Math.sin(PI * i / n) * r], v = (q, a) => { p.push(q[0], q[1], 0); c.push(1, .72, .3, a); };
  for (let i = -1; i <= n; i++) for (let k = 0; k < R.length - 1; k++) { const [r, a] = R[k], [s, b] = R[k + 1], A = out(i, r), B = out(i, s), D = out(i + 1, s), E = out(i + 1, r); v(A, a); v(B, b); v(D, b); v(A, a); v(D, b); v(E, a); }
  g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('color', new T.Float32BufferAttribute(c, 4)); const o = glowO[0], m = o.material; o.geometry = g; m.map = null; m.alphaMap = null; m.vertexColors = true; m.color.set('#fff'); m.needsUpdate = true; o.renderOrder = 2;
}
const inRoom = () => { const dx = me.x - HOME.x, dz = me.z - HOME.z, c = Math.cos(HOME.ry), s = Math.sin(HOME.ry); return Math.abs(me.y - INSIDE.y - 1.5) < 3 && Math.abs(dx * c - dz * s) < INSIDE.w / 2 + .5 && Math.abs(dx * s + dz * c) < INSIDE.d / 2 + .5; };
const roomShut = () => { room.on = false; roomO.visible = glowO[1].visible = false; for (const b of room.solids) unsolid(b); room.solids = []; };
const goIn = () => { // called while the screen is black
  const { y, w, d, h } = INSIDE, { x, z, ry } = HOME; if (room.on) roomShut(); room.on = true; lockHold(null); fightOff(); const S1 = (a, b, W, D, top, bot) => { const p = loc(x, z, ry, a, b); room.solids.push(solid(p[0], p[1], W, D, top, bot, ry)); };
  S1(0, 0, w + 4, d + 4, y, y - 2); S1(0, 0, w + 4, d + 4, y + h + 2, y + h); for (const s of [-1, 1]) { S1(s * (w / 2 + 1), 0, 2, d + 4, y + h, y - 1); S1(0, s * (d / 2 + 1), w + 4, 2, y + h, y - 1); }
  roomO.matrix.copy(mat4(x, y, z, ry)); roomO.visible = true; const p = loc(x, z, ry, 0, d / 2 - 1.3); Object.assign(me, { x: p[0], y, z: p[1], yaw: ry, pitch: me.third ? -.12 : 0, fly: false, ground: true }); flyUI();
};
const goOut = () => { roomShut(); const p = homeAt(0, DOORAT.b + 1.2), q = homeAt(0, DOORAT.b + 2.2); Object.assign(me, { x: p.x, y: Math.max(0, p.y), z: p.z, yaw: Math.atan2(p.x - q.x, p.z - q.z), pitch: me.third ? -.12 : 0, fly: false, ground: true }); flyUI(); };
const doorUse = () => { // what E does here, if it's anything to do with the door
  if (room.on) { const p = loc(HOME.x, HOME.z, HOME.ry, 0, INSIDE.d / 2); return Math.hypot(me.x - p[0], me.z - p[1]) < INSIDE.near ? { s: 'Go outside', f: goOut } : null; }
  if (!HOME || HOME.del || me.fly) return null; const p = homeAt(0, DOORAT.b), q = homeAt(0, DOORAT.b + 1), out = (me.x - p.x) * (q.x - p.x) + (me.z - p.z) * (q.z - p.z); return out > 0 && Math.abs(me.y - p.y) < 1.5 && Math.hypot(me.x - p.x, me.z - p.z) < INSIDE.near ? { s: 'Go inside', f: goIn } : null;
};
const insideTick = () => { // each frame, last thing before the picture is drawn
  if (room.on && !inRoom()) roomShut(); // fast travel, joining a game and so on
  const lit = (o, far, d) => { o.visible = far > d; if (o.visible) o.material.opacity = (.5 + .3 * smooth(0, 1, clamp((10 - d) / 7, 0, 1))) * (calm ? 1 : .88 + .12 * Math.sin(performance.now() / 700)); };
  if (HOME) { const o = glowO[0], p = loc(HOME.x, HOME.z, HOME.ry, 0, DOORAT.b + .06); o.matrix.makeRotationY(HOME.ry).setPosition(p[0], 0, p[1]); if (HOME.D) o.matrix.premultiply(HOME.D); const e = o.matrix.elements, c = cam.position; lit(o, HOME.del || room.on ? 0 : 150, Math.hypot(c.x - e[12], c.y - e[13], c.z - e[14])); o.matrix.multiply(ARCHED); }
  if (!room.on) return; const { x, z, ry } = HOME, p = loc(x, z, ry, 0, INSIDE.d / 2 - .235); glowO[1].matrix.makeRotationY(ry + PI).setPosition(p[0], INSIDE.y, p[1]).multiply(GLOW); lit(glowO[1], 99, Math.hypot(me.x - p[0], me.z - p[1]));
  scene.fog.density = .00085; sun.intensity = 0; hemi.color.set('#fff6e8'); hemi.groundColor.set('#a89c8c'); hemi.intensity = 1.7; bulbs.forEach((b, i) => { b.intensity = i ? 0 : 9; }); bulbs[0].position.set(x, INSIDE.y + INSIDE.h - .5, z); // the same light in here whatever the time is outside
};
const homePin = (() => { // the glowing yellow marker on the small map: a halo, and a diamond on top so it isn't taken for traffic
  const c = [0, 1].map(() => Object.assign(document.createElement('canvas'), { width: 80, height: 80 })), [h, d] = c.map(e => e.getContext('2d')), r = h.createRadialGradient(40, 40, 4, 40, 40, 38); r.addColorStop(0, 'rgba(255,214,40,1)'); r.addColorStop(.4, 'rgba(255,200,30,.6)'); r.addColorStop(1, 'rgba(255,190,20,0)'); h.fillStyle = r; h.fillRect(0, 0, 80, 80);
  d.beginPath(); d.moveTo(40, 27); d.lineTo(53, 40); d.lineTo(40, 53); d.lineTo(27, 40); d.closePath(); d.lineJoin = 'round'; d.lineWidth = 7; d.strokeStyle = '#17181c'; d.stroke(); d.fillStyle = '#ffe14a'; d.fill(); return c;
})();
const homeMini = () => { if (!HOME || HOME.del) return; const { width: W, height: H } = mg.canvas, p = homeAt(0, 0), x = (p.x - me.x) * MINI.k + W / 2, y = (p.z - me.z) * MINI.k + H / 2; if (x < -40 || y < -40 || x > W + 40 || y > H + 40) return; const u = calm ? .5 : .5 + .5 * Math.sin(performance.now() / 450), z = 66 + 14 * u; mg.globalAlpha = .65 + .35 * u; mg.drawImage(homePin[0], x - z / 2, y - z / 2, z, z); mg.globalAlpha = 1; mg.drawImage(homePin[1], x - 40, y - 40); };
{ const open = ed.open; ed.open = () => room.on ? say('Go outside first') : open(); }

// ---------- rain: streaks round the camera, splashes where they land, and the sound of it ----------
const RAIN = { n: 9000, box: 40, tall: 18, fall: 9, wind: [1.6, .7], shut: .035, splash: 1500, reach: 26, cell: .75, side: 64, dry: 45, soak: 14, loud: .5, drops: .25 }; // streaks; the space they fill round you; metres a second down and sideways; how long the "photo" is, which sets their length; splashes, and the space for those; the map of what is overhead: metres to a square, squares along a side; seconds for the ground to dry and to get wet; volume; how loud the single drops are against the hiss
const cover = (() => { const n = RAIN.side, d = new Float32Array(n * n * 2), tex = new T.DataTexture(d, n, n, T.RGFormat, T.FloatType); tex.magFilter = tex.minFilter = T.NearestFilter; return { d, tex, x: 1e9, z: 1e9, at: 0, u: { value: new T.Vector3() } }; })(); // for each square round the camera: the height rain gets down to, and where it splashes (-99 for nowhere)
const coverUp = (cx, cz) => {
  const n = RAIN.side, c = RAIN.cell, x0 = Math.round(cx / c) * c - n * c / 2, z0 = Math.round(cz / c) * c - n * c / 2, d = cover.d, on = rampUp.on, seen = new Set();
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const x = x0 + (i + .5) * c, z = z0 + (j + .5) * c, h = Math.max(dry(x, z) ? roadY(x, z) : -3, rampUp(x, z, 99) || -3), k = (j * n + i) * 2; d[k] = d[k + 1] = h; } rampUp.on = on;
  const lay = (x, z, w, e, C, S, top) => { // a box seen from above; w and e are half its width and depth
    const ex = Math.abs(w * C) + Math.abs(e * S), ez = Math.abs(w * S) + Math.abs(e * C), i1 = Math.min(n - 1, Math.floor((x + ex - x0) / c)), j1 = Math.min(n - 1, Math.floor((z + ez - z0) / c));
    for (let j = Math.max(0, Math.floor((z - ez - z0) / c)); j <= j1; j++) for (let i = Math.max(0, Math.floor((x - ex - x0) / c)); i <= i1; i++) { const dx = x0 + (i + .5) * c - x, dz = z0 + (j + .5) * c - z; if (Math.abs(dx * C - dz * S) > w || Math.abs(dx * S + dz * C) > e) continue; const k = (j * n + i) * 2; if (top > d[k]) { d[k] = top; d[k + 1] = top > 2.2 ? top : -99; } }
  };
  for (let x = x0; x < x0 + n * c + CS; x += CS) for (let z = z0; z < z0 + n * c + CS; z += CS) for (const b of near(x, z)) if (!seen.has(b) && b.y1 > .4 && Math.min(b.w, b.d) > .35) { seen.add(b); lay(b.x, b.z, b.w, b.d, b.c, b.s, b.y1); }
  for (const s of shelters) { const e = s.m.elements; if (Math.abs(e[12] - cx) < 30 && Math.abs(e[14] - cz) < 30) lay(e[12], e[14], 2.05, .8, e[0], -e[2], 2.5); }
  cover.x = cx; cover.z = cz; cover.u.value.set(x0, z0, n * c); cover.tex.needsUpdate = true;
};
const covered = (x, y, z) => { const n = RAIN.side, u = cover.u.value, i = Math.floor((x - u.x) / RAIN.cell), j = Math.floor((z - u.y) / RAIN.cell); return i >= 0 && j >= 0 && i < n && j < n && cover.d[(j * n + i) * 2] > y + .3; };
const rain = (() => {
  const quads = (n, seedN) => { const g = new T.InstancedBufferGeometry(), s = new Float32Array(n * 4); for (let i = 0; i < s.length; i++) s[i] = Math.random(); g.setAttribute('position', new T.Float32BufferAttribute([-.5, 0, 0, .5, 0, 0, .5, 1, 0, -.5, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.setAttribute('seed', new T.InstancedBufferAttribute(s, 4)); g.instanceCount = n; return g; };
  const u = { rain: rainU, uT: U.time, cov: { value: cover.tex }, at: cover.u, off: { value: new V3() }, go: { value: new V3() }, ink: { value: new T.Color() }, box: { value: new V3(RAIN.box, RAIN.tall, RAIN.box) }, reach: { value: RAIN.reach }, car: { value: new T.Matrix4() }, room: { value: new V3() }, bp: { value: bulbs.map(() => new V3()) }, bi: { value: bulbs.map(() => 0) } };
  const head = 'attribute vec4 seed;varying vec2 q;varying float a;varying vec3 lit;uniform sampler2D cov;uniform vec3 at,off,go,box,room,ink,bp[4];uniform float rain,uT,reach,bi[4];uniform mat4 car;\nvec2 over(vec2 p){vec2 c=(p-at.xy)/at.z;return c.x<0.||c.y<0.||c.x>1.||c.y>1.?vec2(-99.):texture2D(cov,c).rg;}\nvec3 lamps(vec3 p){vec3 l=ink;for(int i=0;i<4;i++){float d=distance(p,bp[i]);l+=vec3(1.,.62,.3)*bi[i]*.05/(1.+d*d*.12);}return l;}\n';
  const mat = (vs, fs) => new T.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, side: T.DoubleSide, vertexShader: head + vs, fragmentShader: 'varying vec2 q;varying float a;varying vec3 lit;void main(){' + fs + '\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}' });
  const fall = new T.Mesh(quads(calm ? RAIN.n / 2 : RAIN.n), mat(`void main(){ gl_Position=vec4(0.,0.,2.,1.); if(seed.w>rain)return; vec3 c=cameraPosition,p=c+mod(seed.xyz*box+off-c,box)-box*.5; vec3 m=(car*vec4(p,1.)).xyz;
if(over(p.xz).x>p.y||all(lessThan(abs(m),room)))return; vec3 A=(viewMatrix*vec4(p,1.)).xyz,B=(viewMatrix*vec4(p-go,1.)).xyz; if(A.z>-.6||B.z>-.6)return; float d=-A.z; vec2 s=B.xy/-B.z-A.xy/-A.z; s=length(s)>1e-5?normalize(vec2(-s.y,s.x)):vec2(1.,0.);
vec3 P=mix(A,B,position.y); P.xy+=s*position.x*max(.009,d*.0021); q=vec2(position.x*2.,position.y); a=.62*smoothstep(.6,2.5,d)*(1.-smoothstep(box.x*.3,box.x*.5,length(p.xz-c.xz))); lit=lamps(p); gl_Position=projectionMatrix*vec4(P,1.); }`, 'gl_FragColor=vec4(lit,a*(1.-q.x*q.x)*smoothstep(0.,.25,q.y)*smoothstep(1.,.5,q.y));'));
  const spl = new T.Mesh(quads(calm ? RAIN.splash / 2 : RAIN.splash), mat(`float hs(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
void main(){ gl_Position=vec4(0.,0.,2.,1.); if(seed.w>rain)return; float k=uT*3.2+seed.z*50.,t=fract(k),n=mod(floor(k),97.); vec2 c=cameraPosition.xz,h=vec2(hs(seed.xy+n*.013),hs(seed.yx+n*.017)); vec2 w=c+mod(h*reach-c,reach)-reach*.5; float y=over(w).y; if(y<-20.)return; vec3 p=vec3(w.x,y+.012,w.y); vec3 m=(car*vec4(p,1.)).xyz; if(all(lessThan(abs(m.xz),room.xz)))return;
vec4 A=viewMatrix*vec4(p,1.); float d=-A.z; if(d<.6)return; float z=(.035+.045*seed.x)*(.4+.6*t); A.xy+=vec2(position.x*2.*z,position.y*z*.9); q=vec2(position.x*2.,position.y); a=.75*(1.-t)*(1.-smoothstep(reach*.3,reach*.5,length(w-c))); lit=lamps(p); gl_Position=projectionMatrix*A; }`, 'float d=length(q),w=atan(q.x,q.y),k=pow(abs(cos(w*3.)),6.);gl_FragColor=vec4(lit,a*(k*smoothstep(.35,.8,d)*smoothstep(1.,.85,d)+.45*smoothstep(.3,0.,q.y)*smoothstep(1.,.5,d)));'));
  for (const o of [fall, spl]) { o.frustumCulled = o.visible = o.castShadow = o.receiveShadow = false; o.renderOrder = 6; scene.add(o); } fall.name = 'rain'; spl.name = 'splashes';
  return { u, fall, spl, was: new V3(), v: new V3(), in: false };
})();
const rainTick = dt => { // last thing before the picture, once the camera is where it's going to be
  const c = cam.position, u = rain.u, on = wx.rain > .001 && !room.on; rain.fall.visible = rain.spl.visible = on; rain.in = room.on; if (!on) return;
  const now = performance.now(); if (Math.hypot(c.x - cover.x, c.z - cover.z) > 3 || now - cover.at > 1500) { coverUp(c.x, c.z); cover.at = now; }
  const v = v1.subVectors(c, rain.was).divideScalar(Math.max(dt, 1e-3)); rain.was.copy(c); if (!me.car || ed.on) v.set(0, 0, 0); else if (v.length() > 90) v.copy(rain.v); rain.v.lerp(v, 1 - Math.exp(-dt * 8)); // how fast the camera is going, so the rain comes at you when you drive; on foot it only falls with the wind, or it looks stuck to you
  const [wx0, wz0] = RAIN.wind; u.off.value.set(wx0 * T0 % RAIN.box, -RAIN.fall * T0 % RAIN.tall, wz0 * T0 % RAIN.box); u.go.value.set(wx0, -RAIN.fall, wz0).sub(rain.v).multiplyScalar(RAIN.shut);
  u.ink.value.copy(U.hor.value).multiplyScalar(lerp(1.9, 2.4, U.night.value)).addScalar(.03); bulbs.forEach((b, i) => { u.bp.value[i].copy(b.position); u.bi.value[i] = b.intensity / 34; });
  const V = me.car; if (V && V.g) { V.g.updateMatrixWorld(); u.car.value.copy(V.g.matrixWorld).invert(); const S = SPEC[V.k]; u.room.value.set(V.len / 2, S.h, S.w / 2); } else u.room.value.set(0, 0, 0); // none of it falls inside whatever you're driving
};
let pour = null; const rainHear = () => { // a steady hiss, and a lower drumming when there's a roof over you
  if (!ac) return; if (!pour || pour.ac !== ac) {
    if (wx.rain < .001) return; const n = ac.sampleRate * 4, over = ac.sampleRate * .5, B = ac.createBuffer(1, n, ac.sampleRate), d = B.getChannelData(0), raw = new Float32Array(n + over); for (let i = 0; i < raw.length; i++) raw[i] = (Math.random() * 2 - 1) * .16;
    for (let k = 0; k < 900; k++) { const i = Math.random() * (raw.length - 400) | 0, v = RAIN.drops * (.15 + Math.random() * .5), f = .1 + Math.random() * .35; for (let j = 0; j < 300; j++) raw[i + j] += v * Math.exp(-j / 45) * Math.sin(j * f); } // single drops
    for (let i = 0; i < n; i++) { const k = Math.min(1, i / over); d[i] = raw[i] * Math.sqrt(k) + (i < over ? raw[n + i] * Math.sqrt(1 - k) : 0); } // joined up end to end, so the loop can't be heard
    const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(), rf = ac.createBiquadFilter(), rg = ac.createGain(); s.buffer = B; s.loop = true; f.type = 'lowpass'; f.frequency.value = 6500; rf.type = 'bandpass'; rf.frequency.value = 330; rf.Q.value = .8; g.gain.value = rg.gain.value = 0; s.connect(f).connect(g).connect(out); s.connect(rf).connect(rg).connect(out); s.start(); pour = { ac, f, g, rg };
  }
  const c = cam.position, t = ac.currentTime, held = ed.on && ed.frozen || !me.on, car = me.car && !me.third && !isF1(me.car.k), roof = room.on ? 'room' : car ? 'car' : covered(c.x, c.y, c.z) ? 'roof' : '', [hiss, top, drum] = { room: [.16, 500, .25], car: [.32, 1300, 1.5], roof: [.55, 2600, .35], '': [1, 6500, 0] }[roof], v = held ? 0 : wx.rain * RAIN.loud; pour.roof = roof;
  pour.g.gain.setTargetAtTime(v * hiss, t, .15); pour.f.frequency.setTargetAtTime(top, t, .12); pour.rg.gain.setTargetAtTime(v * drum, t, .15);
};

// ---------- the building yard: one of each kind of building, side by side, far outside the city ----------
// Every one is a copy of a real building out in the city, made the first time you go, so whatever is changed about a kind of building changes here too.
// The yard is so far south that neither can be seen from the other. n: the kind; s: its walls (see B); w and h: about how wide and tall, to choose between looks
const plotY = { on: false, built: null, back: null, list: [] };
const YARDS = [[ // on your left as you arrive, houses first
  ['1930s semi', { n: 'House', like: ({ semi: q }) => !q ? 999 : [!q.up, q.end[0] === 1, q.end[1] === 2, semiTrim(q.seed, 0) === 1, !semiTrim(q.seed, 1), q.front.name === 'Garden wall', !(Math.floor(q.seed / 9) % 2), Math.floor(q.seed / 3) % 6 === 0].reduce((n, ok, i) => n + (ok ? 0 : 9 - i), 0) }], ['1930s detached', { n: 'House', like: ({ solo: q }) => !q ? 999 : [!q.m, Math.floor(q.seed / 3) % 6 === 1, q.seed % 7 < 4, q.hedge, q.plain].reduce((n, ok, i) => n + (ok ? 0 : 9 - i), 0) }], ['Terraced house', { n: 'Terraced house', like: ({ terr: q }) => !q ? 999 : [q.floors === 2, q.units === 2, !q.painted, Math.abs(q.wide - 8.95) < .15, q.F > 3.8, q.seed % 8 < 4, Math.floor(q.seed / 3) % 6 === 0, Math.floor(q.seed / 5) % 8 === 7, [0, 5].includes(Math.floor(q.seed / 11) % 6)].reduce((n, ok, i) => n + (ok ? 0 : 12 - i), 0) }],
  ['Branschurch, timber framed', { n: 'Branschurch building', like: ({ tudor: q }) => !q ? 999 : [!q.shop, q.floors === 2, q.side === 1, q.seed % 10 < 6, Math.abs(q.w - 7.7) < .5, q.d > 8.5, q.c === '#f2ead9' || q.c === '#efe3c8', Math.floor(q.seed / 7) % 3 > 0].reduce((n, ok, i) => n + (ok ? 0 : 12 - i), 0) }], ['Branschurch, timber framed shop', { n: 'Branschurch building', like: ({ tudor: q }) => !q ? 999 : [q.shop, q.floors === 3, q.seed % 10 < 6, Math.abs(q.w - 7.7) < .5, q.d > 8.5].reduce((n, ok, i) => n + (ok ? 0 : 12 - i), 0) }], ['Branschurch, plain front', { n: 'Branschurch building', like: ({ stone: q }) => !q ? 999 : [q.floors === 2, q.rail, q.d > 8.5, Math.abs(q.w - 7.9) < .6, q.c === '#c4a066' || q.c === '#cba970', Math.floor(q.seed / 3) % 6 === 0].reduce((n, ok, i) => n + (ok ? 0 : 12 - i), 0) }], ['Branschurch, brick shop', { n: 'Branschurch building', like: ({ red: q }) => !q ? 999 : [!q.twin, q.side === 1, Math.abs(q.w - 7.8) < .6, q.d > 8.5, q.seed % 10 < 6].reduce((n, ok, i) => n + (ok ? 0 : 12 - i), 0) }], ['Branschurch, twin gables', { n: 'Branschurch building', like: ({ red: q }) => !q ? 999 : [q.twin, q.side === 1, Math.abs(q.w - 7.8) < .6, q.d > 8.5, q.seed % 10 < 6].reduce((n, ok, i) => n + (ok ? 0 : 12 - i), 0) }],
  ['Building', { n: 'Building', like: ({ block: q }) => !q ? 999 : [q.floors === 4, q.bays === 5, Math.abs(q.w - 15.3) < .9, q.d > 10, q.seed % 10 < 6].reduce((n, ok, i) => n + (ok ? 0 : 12 - i), 0) }], ['Shops, striped brick', { n: 'Shop building', like: ({ high: q }) => !q ? 999 : [q.style === 3, q.floors === 3, q.shut === 0, Math.abs(q.wide - 19) < 3, q.d > 13].reduce((n, ok, i) => n + (ok ? 0 : 12 - i), 0) }], ['Shops, white stone arches', { n: 'Shop building', like: ({ high: q }) => !q ? 999 : [q.style === 2, q.floors === 2, q.shut === 0, Math.abs(q.wide - 19) < 3, q.d > 13].reduce((n, ok, i) => n + (ok ? 0 : 12 - i), 0) }], ['Shops, cream stucco', { n: 'Shop building', like: ({ high: q }) => !q ? 999 : [q.style === 1, q.floors === 3, q.shut === 0, Math.abs(q.wide - 19) < 3, q.d > 13].reduce((n, ok, i) => n + (ok ? 0 : 12 - i), 0) }], ['Shops, 1960s office slab', { n: 'Shop building', like: ({ high: q }) => !q ? 999 : [q.style === 0, q.floors === 3, q.shut === 0, Math.abs(q.wide - 19) < 3, q.d > 13].reduce((n, ok, i) => n + (ok ? 0 : 12 - i), 0) }], ['Shops, pale stone grid', { n: 'Shop building', like: ({ high: q }) => !q ? 999 : [q.style === 4, q.floors === 3, q.shut === 0, Math.abs(q.wide - 19) < 3, q.d > 13].reduce((n, ok, i) => n + (ok ? 0 : 12 - i), 0) }], ['Shops, glass strips', { n: 'Shop building', like: ({ high: q }) => !q ? 999 : [q.style === 5, q.floors === 2, q.shut === 0, Math.abs(q.wide - 19) < 3, q.d > 13].reduce((n, ok, i) => n + (ok ? 0 : 12 - i), 0) }], ['Shops, mirror glass', { n: 'Shop building', like: ({ high: q }) => !q ? 999 : [q.style === 6, q.floors === 4, q.shut === 0, Math.abs(q.wide - 19) < 3, q.d > 13].reduce((n, ok, i) => n + (ok ? 0 : 12 - i), 0) }], ['Glass offices', { n: 'Shop building', like: ({ glass: q }) => !q ? 999 : Math.abs(q.w - q.d) }],
  ['Warehouse, gabled sheds', { n: 'Warehouse', like: ({ works: q }) => !q ? 999 : [q.style === 0, !q.tall, q.n === 3, q.deep === 2, Math.abs(q.sx - 1) < .09].reduce((n, ok, i) => n + (ok ? 0 : 12 - i), 0) }], ['Warehouse, brick works', { n: 'Warehouse', like: ({ works: q }) => !q ? 999 : [q.style === 1, !q.tall, q.n === 8, q.deep === 2, Math.abs(q.sx - 1) < .09].reduce((n, ok, i) => n + (ok ? 0 : 12 - i), 0) }], ['Warehouse, arched windows', { n: 'Warehouse', like: ({ works: q }) => !q ? 999 : [q.style === 2, !q.tall, q.n === 5, q.deep === 2, Math.abs(q.sx - 1) < .09].reduce((n, ok, i) => n + (ok ? 0 : 12 - i), 0) }], ['Dock shed, long metal', { n: 'Dock shed' }], ['Dock shed, barrel roofs', { n: 'Warehouse', like: ({ dock: q }) => !q ? 999 : [q.style === 1, q.w > 28, Math.abs(q.d - 18) < 4].reduce((n, ok, i) => n + (ok ? 0 : 12 - i), 0) }], ['Dock shed, transit', { n: 'Warehouse', like: ({ dock: q }) => !q ? 999 : [q.style === 2, q.w > 24, Math.abs(q.d - 18) < 4].reduce((n, ok, i) => n + (ok ? 0 : 12 - i), 0) }]
], [ // on your right
  ['Ticket booth', { n: 'Ticket booth' }], ['Tea hut', { n: 'Tea hut' }], ['Metro entrance', { n: 'Metro entrance' }], ['Pit garage', { n: 'Pit garage' }], ['Race control', { n: 'Race control' }], ['Raceway clubhouse', { n: 'Raceway clubhouse' }],
  ['Church', { n: 'Church' }], ['Town hall', { n: 'Town hall' }], ['Civic Tower', { n: 'Civic Tower' }], ['Market arcade', { n: 'Market arcade' }], ['Grandstand', { n: 'Grandstand' }]
]];
const yardPick = q => { // the first building of that kind closest to the look asked for
  let best = null, far = 1e9; for (const ob of objs) { if (ob.name !== q.n || ob.src || ob === HOME) continue; if (q.like) { const d = q.like(ob); if (d < far) { far = d; best = ob; } continue; } if (ob.semi || ob.solo || ob.terr || ob.tudor || ob.stone || ob.red || ob.block || ob.high || ob.glass || ob.works) continue; const e = ob.parts.find(p => p.s), m = e && (e.m0 || e.m).elements, d = e ? (q.s === undefined || e.s[0] === q.s ? 0 : 500) + (q.w ? Math.abs(Math.hypot(m[0], m[2]) - q.w) : 0) + (q.h ? Math.abs(m[5] - q.h) : 0) : 0; if (d < far - .01) { far = d; best = ob; } } return best;
};
const yardBuild = () => {
  const { x0, x1, z, gap, hw, path } = YARD, own = [], signs = YARDS.flat().length, rows = Math.ceil((signs + 1) / 2), tex = canvasTex(1024, rows * 128, g => { [...YARDS.flat().map(q => q[0]), 'Back to the city'].forEach((t, i) => { const x = i % 2 * 512, y = (i >> 1) * 128, out = i === signs; g.fillStyle = out ? '#f5c518' : '#17181c'; g.fillRect(x, y, 512, 128); g.strokeStyle = g.fillStyle = out ? '#17181c' : '#f4f1e8'; g.lineWidth = 5; g.strokeRect(x + 9, y + 9, 494, 110); g.font = '700 60px "Barlow Condensed","Arial Narrow",Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t, x + 256, y + 67, 466); }); });
  const flat = (map, order, a, b, c, d) => { const l = new Batch(); polyFlat(l, [[a, b], [c, b], [c, d], [a, d]]); own.push(layer(l, map, order)); };
  flat(grassT, -30, -3000, z - 2400, 3000, z + 2600); flat(paving, -29, x0 - 6, z - hw - path, x1 + 6, z + hw + path); { const box = (b, m, col = '#fff') => { const [a, c, d, e] = [x0 + 6 - m, x1 - 6 + m, z - hw - m, z + hw + m]; polyFlat(b, [[a, d], [c, d], [c, e], [a, e]], col); return b; }, st = new Batch();
    for (const s of [-1, 1]) kerbLine(st, [[x0 + 6 - STEP.stone, z + s * (hw + STEP.stone / 2)], [x1 - 6 + STEP.stone, z + s * (hw + STEP.stone / 2)]], STEP.stone / 2, kerbTop); for (const x of [x0 + 6 - STEP.stone / 2, x1 - 6 + STEP.stone / 2]) kerbLine(st, [[x, z - hw], [x, z + hw]], STEP.stone / 2, kerbTop);
    own.push(layer(st, kerbT, -28.8), cutOut(box(new Batch(), 0), -28.6), inHole(layer(box(low(), 0), asphalt, -28.4), 1, true), inHole(layer(box(low(), 3, kerbFace), null, -28.2))); }
  const face = new Batch(), post = new Batch(), lampAt = [], sign = (x, zz, s, i) => { const u = i % 2 / 2, v = 1 - ((i >> 1) + 1) / rows; board(face, x, 1.9, zz + s * .06, 0, s, 3.6, .9, [u + .002, v + .001, u + .498, v + 1 / rows - .001]); post.box(x, 1.42, zz, 3.7, .98, .1, '#2a2d33'); for (const k of [-1.5, 1.5]) { post.box(x + k, 0, zz, .1, 1.45, .1, '#2a2d33'); } solid(x, zz, 3.7, .16, 2.4); };
  let i = 0; YARDS.forEach((row, r) => { // the left row faces south, the right row north
    let x = x0 + 22, lit = -1e9; const s = r ? -1 : 1, lampBy = a => { if (a - lit > 15) { lampAt.push([a, -s]); lit = a; } }; for (const [t, q] of row) {
      const k = i++, src = yardPick(q); if (!src) { console.warn('building yard: no', t); continue; } ed.ready(src); const plot = (src.semi || src.solo || src.terr)?.front, { min } = src.box, max = src.box.max.clone(), w = max.x - min.x, m = Math.max(w, 4), left = x + (m - w) / 2, cx = r ? left + max.x : left - min.x;
      if (src.stone) max.z = src.stone.d / 2 + STO.rail + .2 - YARD.lawn; else if (src.tudor || src.red) max.z = (src.tudor || src.red).d / 2 - YARD.lawn + .5; else if (src.terr) max.z = src.terr.F + src.terr.d / 2 - YARD.lawn + .02; /* straight on to the pavement */ else if (plot) max.z = Math.hypot(plot.x - src.x, plot.z - src.z) - YARD.lawn + .35; /* its garden wall stands along the pavement */ const ry = r ? PI : 0, zz = z - s * (hw + path + YARD.lawn + max.z), ob = ed.yardCopy(src, 'yard-' + k, { x: cx, y: 0, z: zz, ry, sx: 1, sy: 1, sz: 1 });
      if (plot) { ed.ready(plot); const dx = plot.x - src.x, dz = plot.z - src.z, c = Math.cos(src.ry), n = Math.sin(src.ry), p = loc(cx, zz, ry, dx * c - dz * n, dx * n + dz * c); ed.yardCopy(plot, 'yard-front-' + k, { x: p[0], y: 0, z: p[1], ry, sx: 1, sy: 1, sz: 1 }); } plotY.list.push({ t, ob, src, x: x + m / 2, z: z - s * (hw + path), s, w, h: max.y }); sign(x - 2.9, z - s * (hw + path + .5), s, k); lampBy(x - 6.4); if (m > 40) for (let a = x + 24; a < x + m - 12; a += 28) lampBy(a); x += m + gap;
    }
  });
  const post0 = objs.find(o => o.name === 'Lamp post' && !o.src); if (post0) for (const [x, s] of lampAt) ed.yardCopy(post0, 'yard-lamp-' + x + s, { x, y: 0, z: z + s * (hw + .7), ry: s < 0 ? -PI / 2 : PI / 2, sx: 1, sy: 1, sz: 1 }); // each leans over the road
  { const u = signs % 2 / 2, v = 1 - ((signs >> 1) + 1) / rows; for (const k of [-1, 1]) board(face, x0 + 1 + k * .06, 1.9, z, k, 0, 3.6, .9, [u + .002, v + .001, u + .498, v + 1 / rows - .001]); post.box(x0 + 1, 1.42, z, .1, .98, 3.7, '#2a2d33'); for (const k of [-1.5, 1.5]) post.box(x0 + 1, 0, z + k, .1, 1.45, .1, '#2a2d33'); solid(x0 + 1, z, .16, 3.7, 2.4); } own.push(add(face.build(), lam({ map: tex }), false), add(post.build(), propMat)); plotY.built = own;
};
const yardGo = () => { if (inYard(me.z)) return yardLeave(); options(false); if (ed.on) return say('Close the editor first'); jumpTo(() => { // from wherever you are; it remembers the spot
  const p = room.on ? homeAt(0, DOORAT.b + 1.2) : me; plotY.back = { x: p.x, y: Math.max(0, p.y), z: p.z, yaw: me.yaw, fly: me.fly }; Object.assign(me, { x: YARD.x0 + 11, y: 0, z: YARD.z, yaw: -PI / 2, pitch: me.third ? -.12 : 0, fly: false, ground: true }); flyUI(); yardTick(); say('Building yard'); }); };
const yardOut = () => { Object.assign(me, plotY.back || { x: X(766), y: 0, z: Z(427) + 8.2, yaw: -1.42, fly: false }, { pitch: me.third ? -.12 : 0, ground: false }); plotY.back = null; flyUI(); yardTick(); };
const yardLeave = () => { options(false); jumpTo(yardOut); };
const yardUse = () => Math.hypot(me.x - YARD.x0 - 1, me.z - YARD.z) < 3.2 && !me.fly ? { s: 'Go back to the city', f: yardOut } : null;
const yardTick = () => { // each frame: put it up the first time, and only draw it while you're there
  const on = inYard(me.z); if (on === plotY.on) return; if (on && !plotY.built) yardBuild(); plotY.on = on; const seen = o => { o.visible = on; }; plotY.built.forEach(seen); for (const P of ed.yardPools.values()) seen(P.o); for (const { meshes } of ed.yardObs) for (const k of meshes) seen(k.o);
  $('mini').style.display = on ? 'none' : ''; $('byard').textContent = on ? 'Go back to the city' : 'Go to the building yard';
};
$('byard').onclick = yardGo;
{ const open = ed.open; ed.open = () => plotY.on ? say('Go back to the city first') : open(); }

// ---------- main loop ----------
const size = () => { gl.setSize(innerWidth, innerHeight, false); cam.aspect = innerWidth / innerHeight; lens(); }; addEventListener('resize', size); size();
let last = performance.now(), T0 = 0, frames = 0, slow = 0, here = '', hintWas, shot = false;
const LX = X(700), LZ = Z(440);
function tick(dt) {
  if (!blind) padTick(dt);
  const still = ed.on && ed.frozen; T0 += dt; U.time.value = T0; if (!ed.on) { moveDoors(dt); if (!timeStill()) hour = (hour + dt / 55) % 24; } wxTick(dt); light(); if (!still) { paintSignals(T0); moveCars(dt, T0); moveTrains(dt); }
  if (ed.on) { if (TT.on === 'run') trialEnd('You opened the editor'); ed.tick(dt); focus.x = cam.position.x; focus.z = cam.position.z; }
  else if (me.on && !shot) {
    if ((fi.st || fi.m) && (me.act || me.rag || me.car)) fightOff(); if (lk.p && (me.act || me.rag || me.car)) { lockTo(null); lk.had = false; lk.box = 0; lockMark(); } if (me.act) act(dt); else if (me.rag) ragdoll(dt); else if (me.car) { if (!me.pas) drive(dt); } else walk(dt); wrecks(dt); regridTick(dt); trial(dt); if (!inYard(me.z)) { focus.x = me.x; focus.z = me.z; }
    if (!blind) mini(dt); if (frames % 6 === 0) { if (!$('map').hidden) whoMap(); const u = fade ? null : use(), s = u && u.s ? (isTouch ? u.s : (pad.on ? padName(3) : 'E') + '  ' + u.s) : ''; if (s !== hintWas) { hintWas = s; $('hint').hidden = !s; $('hint').textContent = s; } let p, best = 190; for (const q of PLACES) { const d = Math.hypot(q.x - me.x, q.z - me.z); if (d < best) { best = d; p = q; } } if (p && p.n !== here) { here = p.n; if (!me.fly) say(p.n); } }
  } else if (!shot) { const a = calm ? .35 : .35 + Math.sin(T0 * .03) * .25, w = innerWidth > 900 ? 1 : 0; cam.position.set(LX - Math.sin(a) * 430 + 60, 150, LZ + Math.cos(a) * 470); cam.lookAt(LX - 150 * w, 10 - 70 * (1 - w), LZ - 60); }
  netTick(dt); if (!still) { moveMates(dt); if (me.pas) ridden(dt); movePeds(dt); } cabin(); lapCam(dt); // after the vehicles, so people react to where those really are
  hear(dt); const p = cam.position; aimSun(me.on || shot ? p.x : LX, p.y, me.on || shot ? p.z : LZ); sky.position.copy(p);
  if (frames % 12 === 0) for (const t of tiles) { const d = Math.hypot(t.x - p.x, t.z - p.z); t.o.visible = d < t.far * (ed.on && !t.pair ? 2.2 : 1) + (t.grow || 0) && d >= t.from; }
  const n = U.night.value; if (n > .02 && frames % 3 === 0) { const q = []; for (const l of lamps) { const d = (l.x - p.x) ** 2 + (l.z - p.z) ** 2; if (d < 1600) q.push([l, d]); } q.sort((a, b) => a[1] - b[1]); bulbs.forEach((b, i) => { const l = q[i]; b.intensity = l ? n * 34 * (1 - smooth(14, 38, Math.sqrt(l[1]))) : 0; if (l) b.position.set(l[0].x, 4.9, l[0].z); }); } else if (n <= .02) bulbs.forEach(b => b.intensity = 0);
  insideTick(); yardTick(); rainHear(); if (!blind) { rainTick(dt); rollWheels(dt, still); shades(); gl.render(scene, cam); } if (ed.on) ed.draw(); frames++;
}
function loop(now) {
  requestAnimationFrame(loop); const raw = (now - last) / 1000; last = now; if (document.hidden) return; drawnAt = performance.now(); tick(clamp(raw, 0, .05));
  if (frames > 40 && raw < .5) { slow = lerp(slow, raw, .03); if (slow > .03 && ratio > .7) { ratio *= .85; gl.setPixelRatio(ratio); size(); slow = .016; } } // drop resolution on slow machines
}
const hot = self.claude?.hot; hot?.snapshot?.(() => ({ ...(p => ({ x: p.x, y: p.y, z: p.z }))(room.on ? homeAt(0, DOORAT.b + 1.2) : me), yaw: me.yaw, pitch: me.pitch, hour, on: me.on, fly: me.fly, third: me.third, zoom: me.zoom }));
const ready = d => { if (d && typeof d.x === 'number') { me.x = d.x; me.y = d.y; me.z = d.z; me.yaw = d.yaw; me.pitch = d.pitch; hour = d.hour; me.fly = !!d.fly; me.cy = me.y + 1.68; flyUI(); if (d.zoom) me.zoom = d.zoom; if (d.third) person(true); if (d.on) start(); } $('go').disabled = false; $('go').textContent = 'Start walking'; requestAnimationFrame(loop); };
hot?.ready ? hot.ready(ready) : ready(hot?.data);
self.riverview = { G, G0, AR, MAIN, SLIPS, airEdges, airNodes, airAt, aroadB, AIRLAMP, mainAt, mainOff, mainX, dropA, airSet, oldOut, AROAD, AW, SW2, trails, zebras, RINGS, RINGF, MINIF, RINGC, ringOut, ringIsle, ringWay, s1t, choose, docks, works, clutter, WORK, towers, highs, HIGH, offices, redshops, RED, stones, irons, STO, paveOut, tudors, TUD, terraces, yardsB, TERR, solos, soloWalls, soloHedges, semis, porches, glazed, dishes, fronts, hedges, SEMI, STEP, roadY, roadOut, sit, MOUTH, YARD, YARDS, plotY, yardGo, yardLeave, rainHear, RAIN, rain, rainU, wetU, cover, coverUp, covered, pourNow: () => pour, wxKind, wxNow, bulbs, WX, wx, wxLight, scene, sun, hemi, REGS, regsFor, plateOf, uidOf, MINI, mini, GLIDE, laneAt, laneOf, KERB, rideFacts, rideNear, INSIDE, room, HOME, DOORAT, homeAt, goIn, goOut, doorUse, roomO, glowO, REGRID, regrid, regridGo, regridCar, gridAt, loose, LAPB, lapSent, lapCan, askOpen, askClose, lapPro, lapMe, lapV, lapO, lapOf, lapRows, takeLaps, lapsAll, lapNew, lapNear, lapOpen, lapClose, PLACES, berth, bringCar, streets, focus, SHADE, shadeI, shades, rides, TT, TRIAL, CPS, trialEnd, FAMILY, isCar, isVan, F1K, F1P: F1S[0], F1S, f1Keep, f1Back, pilotUp, SPEC, LAP, repair, dentUp, hurtCar, ENTRY, PIT, PADDOCK, LOT, PITS, STANDS, DECKAT, deckAt, RB, floorAt, volume, mute, level: () => ({ vol, quiet, gain: loud(), now: out?.gain.value, running: ac?.state }), SEATS, PAD, pad, stick, padTick, ROLL, TURN, steerOf, rollWheels, spinI, carI, dentBook, uidOf, struck, wake, carOf, freeSeat, sitIn, idOf, canUse: use, scrap, unsolid, FAR, farP, codeOf, wear, JK, rival, onMe, memOf, punchMe, punchMate, takePunch, wallop, fromGuest, fromHost, spar: SPAR, mates, MATE, join, leave, hopIn, hopOut, buddy, drv, feet, BOT, SHARE, relocate, DRIVE, net, NETW, netV, hostGame, stopHosting, joinGame, leaveGame, snapFor, stateOf, sound, EARS, voices: () => voices, hear, honk, heardAt, engine, look, lk, LOCK, lockHold, lockTo, lockDir, sparring, fi, dodge: sidestep, DODGE, hop, dodgy, blocking, MIND, mind, witness, recall, driverOut, eject, knock, findBlocks, sees, rejoin, towards, MOVES, BRAWL, attack, fpG, hearts: () => arms, ed, objs, solidsAt: near, PED, pedHit, pedFall, pedJoints, pm, ragStart, ragEnd, struckBy, bail, RAG, heroJoints, enterCar, leaveCar, doorOf, doors, seatOf, GAIT, gait, legIK, legs, heroIn, blocks: typeof blocks === 'undefined' ? [] : blocks, KIND, scene, unsolid, RAMPS, rampUp, loose, flying, makeRide, upright, floorAt, letGo, parked, left, near, pushOut, dry, boxOf, SPEC, getIn, getOut, ride, hero, cam, camBlocked, person, me, cars, peds, keys, tick, gl, start, use: doUse, G, X, Z, at, bl, trees, map, time: h => hour = h, hourNow: () => hour, view: (x, y, z, a, b, c) => { shot = true; hero.visible = false; cam.position.set(x, y, z); cam.lookAt(a, b, c); }, free: () => { shot = false; }, get hour() { return hour; } };
}
}
