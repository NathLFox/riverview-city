// ---------- Fairfax only: a lighter way to draw a very big city ----------
const REACH = { sizes: [[1.5, 260], [4, 520], [8, 900]], most: 1900, trees: 1350, join: 620, block: 420, hood: 520, up: 60 }; // things up to this many metres big stop being drawn this far off; the furthest anything ordinary is drawn; beyond join metres, small tiles are swapped for blocks about block metres across, drawn in one go; hood: neighbourhoods skipped whole; up: how high you must be for shadows to be redrawn less often
const chunk = !M.zones ? chunk1 : (geo, mat, list, opt = {}) => {
  if (!geo.boundingBox) geo.computeBoundingBox(); const b = geo.boundingBox, w = [b.max.x - b.min.x, b.max.y - b.min.y, b.max.z - b.min.z], groups = new Map(), given = Math.min(opt.far ?? REACH.most, REACH.most);
  for (const e of list) { const m = e.m.elements, s = Math.max(w[0] * Math.hypot(m[0], m[1], m[2]), w[1] * Math.hypot(m[4], m[5], m[6]), w[2] * Math.hypot(m[8], m[9], m[10])); let far = given; for (const [k, d] of REACH.sizes) if (s <= k) { far = Math.min(far, d); break; } if (far === given && given === 1700) far = REACH.trees; (groups.get(far) || groups.set(far, []).get(far)).push(e); }
  for (const [far, l] of groups) { const cell = opt.cell || 170, from = opt.from || 0, n = Math.round(REACH.block / cell); if (far <= from) continue;
    if (far <= REACH.join + 200 || n < 2) { chunk1(geo, mat, l, { ...opt, far, nest: cell * Math.max(1, n) }); continue; }
    chunk1(geo, mat, l, { ...opt, far, join: cell * n }); const own = l.map(e => [e.o, e.i]); chunk1(geo, mat, l, { ...opt, far, cell: cell * n, from: REACH.join }); l.forEach((e, i) => { [e.o, e.i] = own[i]; }); } // each tile sits wholly inside one block, and both go by the block's middle, so nothing is ever drawn twice or missed
};
const hoods = [], hoodF = new T.Frustum(), hoodM = new T.Matrix4(), hoodS = { x: 1e9, z: 0, ed: false, n: 0, on: 0 };
const hoodsUp = () => { // sort every tile into its neighbourhood, once the city is finished
  const by = {}, s = new T.Sphere(), box = new T.Box3(), v = new V3();
  for (const t of tiles) { const o = t.o; if (!o.boundingSphere && !o.geometry.boundingSphere) o.geometry.computeBoundingSphere(); s.copy(o.boundingSphere || o.geometry.boundingSphere); const k = tileOf(t.jx ?? t.x, t.jz ?? t.z, REACH.hood) /* a small tile goes with the block that takes over from it, so they always swap in the same picture */, h = by[k] ||= { l: [], box: new T.Box3(), s: new T.Sphere(), on: true, grow: 0 }; if (s.radius > 0) { box.min.copy(s.center).subScalar(s.radius); box.max.copy(s.center).addScalar(s.radius); h.box.union(box); } h.l.push(t);
    if (!o.isGroup) { o.updateMatrix(); o.updateMatrixWorld(true); o.matrixAutoUpdate = o.matrixWorldAutoUpdate = false; } } // buildings stay put: no need to work out where they are sixty times a second
  for (const k in by) { const h = by[k]; h.box.getBoundingSphere(h.s); hoods.push(h); }
};
const cullTiles = () => { // just before each picture
  if (!hoods.length) hoodsUp(); const p = cam.position, all = ed.on, near = Math.hypot(p.x - hoodS.x, p.z - hoodS.z) > 60 || all !== hoodS.ed;
  if (near) { hoodS.x = p.x; hoodS.z = p.z; hoodS.ed = all; } const turn = frames % 12; for (let i = near ? 0 : turn; i < hoods.length; i += near ? 1 : 12) { const h = hoods[i]; h.fresh = true; h.grow = 0; /* a twelfth of them each time, unless you've just jumped somewhere */ for (const t of h.l) { const d = Math.hypot(t.x - p.x, t.z - p.z), mv = t.moved || 0, g = (t.grow || 0) + (t.from ? mv : 0); h.grow = Math.max(h.grow, g, mv); /* how far the editor has carried anything out of it */ t.want = d < t.far * (all && !t.pair ? 2.2 : 1) + g && d >= t.from && (!t.join || Math.hypot(t.jx - p.x, t.jz - p.z) < REACH.join); } }
  cam.updateMatrixWorld(); hoodF.setFromProjectionMatrix(hoodM.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)); const L = sun.shadow.getFrustum(); hoodS.on = 0;
  for (const h of hoods) { const r = h.s.radius; h.s.radius = r + h.grow + 30; const on = all || hoodF.intersectsSphere(h.s) || L.intersectsSphere(h.s); h.s.radius = r; if (on) hoodS.on++; if (on !== h.on || h.fresh) { h.on = on; h.fresh = false; for (const t of h.l) t.o.visible = on && t.want; } } // kept as well if its shadow could fall where you can see
};
let shadeAt = [1e9, 0, 0]; const shadeTick = () => { // high up, every third picture is plenty. Not lower down: a late shadow flickers round anything moving, and skipping it saved nothing there
  const p = cam.position, every = !ed.on && p.y > REACH.up ? 3 : 1, moved = Math.hypot(p.x - shadeAt[0], p.z - shadeAt[1]) > ext * .12 || ext !== shadeAt[2];
  gl.shadowMap.autoUpdate = false; if (frames % every === 0 || moved) { gl.shadowMap.needsUpdate = true; shadeAt = [p.x, p.z, ext]; } };
