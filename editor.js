// The world editor: fly about, pick anything up, move it, turn it, resize it. city.js tags the objects and calls cityEditor() with its internals.
// An object's state is t = { x, y, z, ry, sx, sy, sz, del }. Its parts are moved by D = place(t) x inverse(place(as built)).
function cityEditor(W) {
  const { T, V3, $, C, scene, cam, gl, objs, me, say } = W, PI = Math.PI, clamp = (x, a, b) => Math.min(b, Math.max(a, x));
  const UP = new V3(0, 1, 0), a3 = new V3(), b3 = new V3(), c3 = new V3(), n3 = new T.Matrix3(), m4 = new T.Matrix4();
  const place = t => new T.Matrix4().compose(new V3(t.x, t.y, t.z), new T.Quaternion().setFromAxisAngle(UP, t.ry), new V3(t.sx, t.sy, t.sz));
  const ed = { on: false, frozen: false, inRoad: [], mode: 'move', snap: true, sel: [], hover: null }, byId = new Map();
  let drag = null;

  // ---------- take stock of every object ----------
  const slug = s => s.toLowerCase().replace(/[^a-z]+/g, '-');
  const start = ob => ({ x: ob.x, y: 0, z: ob.z, ry: ob.ry, sx: 1, sy: 1, sz: 1, del: false });
  const claimMeshes = ob => { for (const v of ob.verts) (v.b.owners ||= []).push({ a: v.a, z: v.z, ob }); for (const m of ob.meshes) m.o.userData.ob = ob; };
  { // felled trees never made it into the scene; clock faces are found from their number
    const keep = objs.filter(ob => ob.parts.every(e => e.at) && ob.parts.length + ob.verts.length + ob.meshes.length); objs.length = 0; for (const ob of keep) objs.push(ob);
    const batches = new Set(); W.headI.userData.own = W.heads;
    for (const ob of objs) { // named by kind and where it was built, so saved changes still fit if the city's code changes elsewhere
      const base = slug(ob.name === 'Branschurch building' ? 'Old Town building' : ob.name) /* the name it was saved under before the towns were renamed */ + '@' + (ob.spot || [ob.x, ob.z]).map(v => v.toFixed(1)).join(',') /* a car moved on to the kerb keeps its old one */; let id = base, n = 2; while (byId.has(id)) id = base + '#' + n++; ob.id = id; byId.set(id, ob); ob.t = start(ob); if (ob.ramp || ob.car) ob.grounded = true;
      for (const k of ob.clocks) ob.verts.push({ b: W.clocks, a: k * 72, z: k * 72 + 72 }); claimMeshes(ob); for (const v of ob.verts) batches.add(v.b); for (const e of ob.parts) if (e.at.length > 1) for (const a of e.at) a.tile.pair = true;
    }
    for (const b of batches) { b.o.userData.batch = b; b.owners.sort((p, q) => p.a - q.a); }
  }
  const geoBox = g => { g.boundingBox || g.computeBoundingBox(); return g.boundingBox; };
  const ready = ob => { // remember how it was built, the first time it is touched
    if (ob.inv) return ob; ob.inv = place(start(ob)).invert(); const box = ob.box = new T.Box3();
    const grow = (g, m) => { const k = geoBox(g), w = m4.multiplyMatrices(ob.inv, m); for (let i = 0; i < 8; i++) box.expandByPoint(a3.set(i & 1 ? k.max.x : k.min.x, i & 2 ? k.max.y : k.min.y, i & 4 ? k.max.z : k.min.z).applyMatrix4(w)); };
    for (const e of ob.parts) { e.m0 = e.m.clone(); grow(e.at[0].o.geometry, e.m0); }
    for (const v of ob.verts) { const A = v.b.g.attributes; v.p0 = A.position.array.slice(v.a, v.z); v.n0 = A.normal.array.slice(v.a, v.z); if (!v.flat) for (let i = 0; i < v.p0.length; i += 3) box.expandByPoint(a3.fromArray(v.p0, i).applyMatrix4(ob.inv)); }
    for (const k of ob.meshes) { if (!k.m0) { k.o.updateMatrix(); k.m0 = k.o.matrix.clone(); } k.o.matrixAutoUpdate = false; if (!k.flat) grow(k.o.geometry, k.m0); }
    ob.frontTop = 0; for (const v of ob.verts) if (v.front) for (let i = 1; i < v.p0.length; i += 3) ob.frontTop = Math.max(ob.frontTop, v.p0[i]); for (const e of ob.parts) if (e.front) ob.frontTop = Math.max(ob.frontTop, a3.set(0, geoBox(e.at[0].o.geometry).max.y, 0).applyMatrix4(e.m0).y); for (const k of ob.meshes) if (k.front) ob.frontTop = Math.max(ob.frontTop, geoBox(k.o.geometry).max.y); ob.wallTop = ob.frontTop && ob.parts[0] ? ob.tudor || ob.red || ob.high ? (ob.tudor || ob.red || ob.high).h : ob.parts[0].m0.elements[5] : 0;
    ob.solids0 = ob.solids.map(b => ({ x: b.x, z: b.z, w: b.w, d: b.d, c: b.c, s: b.s, y0: b.y0, y1: b.y1 })); const G = W.glowG.attributes.position; ob.lights = ob.glows.map(k => { const i = W.lamps0 + k; return { i, p: new V3().fromBufferAttribute(G, i) }; });
    if (ob.ramp) ob.ramp0 = { ...ob.ramp }; for (const s of 'xyz') if (box.max[s] - box.min[s] < .02) box.max[s] = box.min[s] + .02; return ob;
  };
  const light = (i, p) => { const G = W.glowG.attributes.position; p ? G.setXYZ(i, p.x, p.y, p.z) : G.setY(i, -99); G.needsUpdate = true; };
  const setInst = (e, m) => { e.m = m; for (const a of e.at) { a.o.setMatrixAt(a.i, m); a.o.instanceMatrix.needsUpdate = true; if (a.o.boundingSphere) a.o.boundingSphere = null; if (a.tile && e.m0) { const k = a.tile.pair ? 'moved' : 'grow'; a.tile[k] = Math.max(a.tile[k] || 0, Math.hypot(m.elements[12] - e.m0.elements[12], m.elements[14] - e.m0.elements[14])); } } };
  const apply = ob => { // put every part, wall, light and collision box where the state says
    ready(ob); const low = !ob.car && !ob.t.del && !ob.t.y && (ob.src || moved(ob)) ? W.roadY(ob.t.x, ob.t.z) : 0, t = low ? { ...ob.t, y: low } : ob.t; if (ob.ramp) ob.ramp.low = low; /* put down on a road, it stands on the road */ const D = ob.D = place(t).multiply(ob.inv), del = ob.del = !!t.del, none = () => new T.Matrix4().makeScale(0, 0, 0).setPosition(ob.x, 0, ob.z);
    // shop signs and awnings keep their real height however tall the building gets, and only squash if it drops below them
    const F = ob.frontTop ? place({ ...t, sy: Math.min(1, ob.wallTop * t.sy / (ob.frontTop + .1)) }).multiply(ob.inv) : D;
    for (const e of ob.parts) {
      if (e.gone && e.b) continue; /* a car somebody has driven off in */ e.gone = false; const m = del ? none() : (e.front ? F : D).clone().multiply(e.m0); if (ob.car && !del) W.sit(m); setInst(e, m); if (e.twin) { e.twin.m0 = e.m0; setInst(e.twin, m); }
      if (ob.car) Object.assign(e, { x: del ? 1e6 : m.elements[12], z: m.elements[14], ry: t.ry - ob.ry + (e.ry0 ??= e.ry) });
      const li = e.list === W.lamps ? W.lamps.indexOf(e) : -1; if (li >= 0) { a3.set(1.7, 5.2, 0).applyMatrix4(m); e.x = del ? 1e6 : a3.x; e.z = a3.z; if (li < W.pools.instanceMatrix.count) { W.pools.setMatrixAt(li, del ? none() : W.mat4(a3.x, .06, a3.z)); W.pools.instanceMatrix.needsUpdate = true; } light(e.gi ?? li, del ? null : a3); }
    }
    const nF = new T.Matrix3().getNormalMatrix(F), touched = new Set(); n3.getNormalMatrix(D);
    for (const v of ob.verts) {
      const P = v.b.g.attributes.position, N = v.b.g.attributes.normal, DV = v.front ? F : D, NV = v.front ? nF : n3; touched.add(v.b);
      for (let i = 0; i < v.p0.length; i += 3) { if (del) a3.set(ob.x, -60, ob.z); else a3.fromArray(v.p0, i).applyMatrix4(DV); if (v.flat && !del) a3.y = v.p0[i + 1]; a3.toArray(P.array, v.a + i); b3.fromArray(v.n0, i).applyMatrix3(NV).normalize().toArray(N.array, v.a + i); }
      if (v.b.tile) v.b.tile.grow = Math.max(v.b.tile.grow || 0, Math.hypot(t.x - ob.x, t.z - ob.z));
    }
    for (const b of touched) { b.g.attributes.position.needsUpdate = b.g.attributes.normal.needsUpdate = true; b.g.boundingSphere = b.g.boundingBox = null; }
    for (const k of ob.meshes) { k.o.matrix.multiplyMatrices(k.front ? F : D, k.m0); if (k.flat) k.o.matrix.elements[13] = 0; k.o.matrixWorldNeedsUpdate = true; k.o.visible = !del; }
    for (const l of ob.lights) light(l.i, del ? null : a3.copy(l.p).applyMatrix4(D));
    const L = new T.Matrix4().copy(D).setPosition(0, 0, 0);
    ob.solids.forEach((b, i) => { // the walls you bump into
      const s = ob.solids0[i]; if (b.owner?.gone) return; W.unsolid(b); if (del) return; a3.set(s.x, 0, s.z).applyMatrix4(D); b.x = a3.x; b.z = a3.z; const u = b3.set(s.c * s.w, 0, -s.s * s.w).applyMatrix4(L), v = c3.set(s.s * s.d, 0, s.c * s.d).applyMatrix4(L), w = u.length() || 1e-3;
      b.w = w; b.d = v.length(); b.c = u.x / w; b.s = -u.z / w; b.y1 = t.y + s.y1 * t.sy; b.y0 = s.y0 < 0 ? (t.y > .3 ? t.y : s.y0) : t.y + s.y0 * t.sy; W.hash(b);
    });
    if (ob.ramp) { const r = ob.ramp, s = ob.ramp0; Object.assign(r, { x: t.x, z: t.z, ry: t.ry, c: Math.cos(t.ry), s: Math.sin(t.ry), l: s.l * t.sx, h: s.h * t.sy, w: s.w * t.sz, gone: del }); }
  };
  const same = (a, b) => ['x', 'y', 'z', 'ry', 'sx', 'sy', 'sz'].every(k => Math.abs(a[k] - b[k]) < 5e-4) && !!a.del === !!b.del;
  const LOCKED = Object.fromEntries(Object.entries(RV.locked || {}).filter(([, v]) => !v.unless || !byId.has(v.unless))) /* unless: not needed where the city was built with that object in it, as Firefox does */, fromSaved = v => ({ x: v.t[0], y: v.t[1], z: v.t[2], ry: v.t[3], sx: v.t[4], sy: v.t[5], sz: v.t[6], del: !!v.del });
  const base = ob => LOCKED[ob.id] ? fromSaved(LOCKED[ob.id]) : { ...start(ob), del: !!ob.src }; // its normal place: as locked in (map.js), or as built
  const isChanged = ob => !same(ob.t, base(ob)), moved = ob => ob.src ? !ob.t.del : !same(ob.t, start(ob));
  const roads = () => { // changed things that now stand in a road, for the traffic to steer round
    ed.inRoad.length = 0; for (const ob of objs) if (ob.inv && !ob.del && moved(ob)) for (const b of ob.solids) { if (b.y0 > 1.5 || b.y1 < .4 || b.owner?.gone) continue; let hit = false; for (let u = -1; u <= 1 && !hit; u += .25) for (let v = -1; v <= 1; v += .25) if (W.at(b.x + u * b.w * b.c + v * b.d * b.s, b.z - u * b.w * b.s + v * b.d * b.c) & W.DRIVE) { hit = true; break; } if (hit) ed.inRoad.push(b); }
  };

  // ---------- copies: each kind of part keeps a growing pool of spares ----------
  let pools = new Map(), spareGlow = 0; const yardPools = new Map(), yardObs = []; // the building yard's copies are kept apart, so they can be hidden and are never listed or saved
  const poolAdd = (proto, e) => {
    const make = cap => { let g = proto.geo; if (proto.attr) { const was = g; g = new T.BufferGeometry(); for (const n in was.attributes) g.setAttribute(n, was.attributes[n]); if (was.index) g.setIndex(was.index); g.setAttribute('iS', new T.InstancedBufferAttribute(new Float32Array(cap * 3), 3)); } const o = new T.InstancedMesh(g, proto.mat, cap); o.castShadow = proto.cast; o.receiveShadow = proto.recv; if (proto.mat.userData?.shade) o.customDepthMaterial = proto.mat.userData.shade; o.frustumCulled = false; scene.add(o); return o; };
    let P = pools.get(proto); if (!P) pools.set(proto, P = { o: make(16), own: [], ats: [], n: 0, cap: 16 });
    if (P.n === P.cap) { // full: move into a mesh twice the size
      const was = P.o; P.cap *= 2; P.o = make(P.cap); P.o.instanceMatrix.array.set(was.instanceMatrix.array); if (was.instanceColor) { P.o.setColorAt(0, C(0)); P.o.instanceColor.array.set(was.instanceColor.array); } if (proto.attr) P.o.geometry.attributes.iS.array.set(was.geometry.attributes.iS.array);
      scene.remove(was); was.dispose(); P.ats.forEach((a, i) => { a.o = P.o; if (P.own[i].at[0] === a) P.own[i].o = P.o; });
    }
    const i = P.n++, a = { o: P.o, i, proto }; P.o.count = P.n; P.own.push(e); P.ats.push(a); P.o.userData.own = P.own; if (e.c !== undefined) { P.o.setColorAt(i, C(e.c)); P.o.instanceColor.needsUpdate = true; } if (proto.attr) { P.o.geometry.attributes.iS.array.set(e.s, i * 3); P.o.geometry.attributes.iS.needsUpdate = true; }
    (e.at ||= []).push(a); if (e.at[0] === a) { e.o = a.o; e.i = i; }
  };
  const nextGlow = (size, col) => { const A = W.glowG.attributes, i = W.glowN + spareGlow++ % W.SPARE; A.sz.setX(i, size); C(col).toArray(A.color.array, i * 3); A.sz.needsUpdate = A.color.needsUpdate = true; return i; };
  const quietly = (list, e) => Array.prototype.push.call(list, e);
  const copyOf = (src, id, t) => {
    ready(src); const ob = { ...src, id, src: src.id, t: { ...t }, parts: [], verts: [], solids: [], glows: [], clocks: [], meshes: [], inv: null, D: null, del: false }, twinOf = new Map();
    for (const e of src.parts) {
      const n = { ...e, m: e.m0.clone(), m0: null, at: null, ob, twin: null, gone: false, gi: undefined }; if (n.ry0 !== undefined) n.ry = n.ry0;
      if (e.list === W.heads) { const i = W.heads.length; if (i >= W.headI.instanceMatrix.count) continue; n.c = 0; quietly(W.heads, n); n.at = [{ o: W.headI, i }]; W.headI.count = i + 1; twinOf.set(e, n); ob.parts.push(n); continue; }
      twinOf.set(e, n); ob.parts.push(n); poolAdd(e.at[0].proto, n); if (e.twin) { n.twin = { m: n.m, c: e.twin.c, ob }; poolAdd(e.twin.at[0].proto, n.twin); }
      if (W.lists.includes(e.list)) { quietly(e.list, n); if (e.list === W.lamps) { n.gi = nextGlow(2.3, '#ffc98a'); W.pools.count = Math.min(W.lamps.length, W.pools.instanceMatrix.count); } }
    }
    const by = new Map(); // pieces that were welded into a bigger mesh get a small one of their own
    for (const v of src.verts) { const key = v.b.o.id + (v.front ? 'f' : ''); if (!by.has(key)) by.set(key, { b: v.b, p: [], n: [], c: [], u: [], flat: v.flat, front: v.front }); const l = by.get(key), A = v.b.g.attributes; for (const x of v.p0) l.p.push(x); for (const x of v.n0) l.n.push(x); for (let i = v.a; i < v.z; i++) l.c.push(A.color.array[i]); for (let i = v.a / 3 * 2; i < v.z / 3 * 2; i++) l.u.push(A.uv.array[i]); }
    const mesh = (g, o, m0, flat, front) => { const k = new T.Mesh(g, o.material); k.castShadow = o.castShadow; k.receiveShadow = o.receiveShadow; k.renderOrder = o.renderOrder; k.frustumCulled = !flat; scene.add(k); ob.meshes.push({ o: k, m0, flat, front }); };
    for (const l of by.values()) { const g = new T.BufferGeometry(); for (const [k, a, n] of [['position', l.p, 3], ['normal', l.n, 3], ['color', l.c, 3], ['uv', l.u, 2]]) g.setAttribute(k, new T.Float32BufferAttribute(a, n)); mesh(g, l.b.o, new T.Matrix4(), l.flat, l.front); }
    for (const k of src.meshes) mesh(k.o.geometry, k.o, k.m0.clone(), k.flat, k.front);
    if (src.ramp) W.RAMPS.push(ob.ramp = { ...src.ramp0 });
    src.solids.forEach((b, i) => { const n = W.hash({ ...b, ...src.solids0[i], in: [] }); if (b.prop) n.prop = twinOf.get(b.prop); if (b.owner) n.owner = twinOf.get(b.owner) || ob.parts[0]; if (b.ramp) n.ramp = ob.ramp; ob.solids.push(n); if (ob.car) ob.parts[0].b = n.owner && Object.assign(n, { owner: ob.parts[0] }); });
    for (const l of src.lights) { const i = nextGlow(W.glowG.attributes.sz.array[l.i], C(0).fromArray(W.glowG.attributes.color.array, l.i * 3)); W.glowG.attributes.position.setXYZ(i, l.p.x, l.p.y, l.p.z); ob.glows.push(i - W.lamps0); }
    objs.push(ob); byId.set(id, ob); claimMeshes(ob); apply(ob); return ob;
  };

  const yardCopy = (src, id, t) => { const city = pools; pools = yardPools; try { const ob = copyOf(src, id, t); objs.splice(objs.lastIndexOf(ob), 1); byId.delete(id); yardObs.push(ob); return ob; } finally { pools = city; } };

  // ---------- saving: the artifact's own database, with a copy in this browser ----------
  const pack = ob => isChanged(ob) ? { n: ob.name, t: [ob.t.x, ob.t.y, ob.t.z, ob.t.ry, ob.t.sx, ob.t.sy, ob.t.sz].map(v => Math.round(v * 1e4) / 1e4), ...(ob.t.del ? { del: 1 } : {}), ...(ob.src ? { src: ob.src } : {}) } : null;
  const LS = RV.key ? 'riverview-edits-' + RV.key : 'riverview-edits' /* each city keeps its own */, SH = 16, shardOf = id => { let h = 0; for (const c of id) h = h * 31 + c.charCodeAt(0) >>> 0; return h % SH; };
  const store = { e: {}, dirty: {} }; let col = null, server = null, flushing = false, timer = 0, offline = true, later = null;
  try { Object.assign(store, JSON.parse(localStorage.getItem(LS) || '{}')); store.e ||= {}; store.dirty ||= {}; } catch (e) { }
  const keepLocal = () => { try { localStorage.setItem(LS, JSON.stringify(store)); return true; } catch (e) { return false; } };
  const good = v => v && Array.isArray(v.t) && v.t.length === 7 && v.t.every(Number.isFinite) && v.t[4] > 0 && v.t[5] > 0 && v.t[6] > 0;
  const load = (id, v) => { // make one object match its saved record; no record means its normal place
    const ob = byId.get(id); if (v && !good(v)) return false; const t = v && fromSaved(v);
    if (!ob) { const src = v?.src && byId.get(v.src); if (!src || src.src) return false; copyOf(src, id, t); return true; }
    const to = t || base(ob); if (same(to, ob.t)) return false; ob.t = to; apply(ob); return true;
  };
  const status = msg => { const left = Object.keys(store.dirty).length; $('edsave').textContent = msg || (offline ? 'Saved in this browser' : left || flushing ? 'Saving…' : 'All changes saved'); };
  const settle = () => { roads(); W.drawMap(); if (ed.on) refresh(); };
  const again = ms => { clearTimeout(timer); timer = setTimeout(flush, ms); };
  const save = obs => { for (const ob of obs) { const v = pack(ob); if (v) store.e[ob.id] = v; else delete store.e[ob.id]; store.dirty[ob.id] = 1; } const ok = keepLocal(); roads(); status(ok || col ? '' : 'Could not save in this browser'); again(700); };
  const flush = async () => { // one small document per group of objects, written one at a time
    if (flushing || !col || !server) return status(); flushing = true; status(); let failed = false;
    for (let k = 0; k < SH && !failed; k++) {
      const ids = Object.keys(store.dirty).filter(id => shardOf(id) === k); if (!ids.length) continue; const body = { ...(server[k] || {}) }, sent = {}; for (const id of ids) { sent[id] = JSON.stringify(store.e[id]); if (store.e[id]) body[id] = JSON.parse(sent[id]); else delete body[id]; }
      try { await col.doc('s' + k).set({ items: body }); server[k] = body; for (const id of ids) if (JSON.stringify(store.e[id]) === sent[id]) delete store.dirty[id]; keepLocal(); offline = false; }
      catch (e) { failed = true; if (e?.code === 'unavailable' || e?.code === 'resource_exhausted') again(5000); else offline = true; }
    }
    flushing = false; status(); if (!failed && Object.keys(store.dirty).length) again(300); if (later) take(later);
  };
  const take = docs => { // what the database says, except for anything changed here and not sent yet
    if (drag || flushing) { later = docs; return; } later = null; const was = JSON.stringify(server); server = docs; offline = false; if (JSON.stringify(docs) !== was) {
      const all = {}; for (const k in docs) Object.assign(all, docs[k]); let n = 0; for (const id of new Set([...Object.keys(all), ...Object.keys(store.e)])) { if (store.dirty[id]) continue; if (all[id]) store.e[id] = all[id]; else delete store.e[id]; if (load(id, all[id] || null)) n++; } keepLocal(); if (n) settle();
    } status(); if (Object.keys(store.dirty).length) again(100);
  };
  for (const id in LOCKED) if (!load(id, LOCKED[id]) && !LOCKED[id].firefox) console.warn('locked change not applied', id);
  for (const id in store.e) load(id, store.e[id]); roads(); W.drawMap();
  self.claude?.use?.('db').then(db => { if (!db) return; col = db.collection(RV.key ? 'edits-fairfax' : 'edits') /* each city has its own, never mixed */ || null; if (!col) return; /* the desktop game keeps Fairfax's in its own storage */ col.onSnapshot(s => { if (s.metadata.fromCache || s.metadata.hasPendingWrites) return; const docs = {}; for (const d of s.docs) docs[+d.id.slice(1)] = { ...(d.data().items || {}) }; take(docs); }, () => { offline = true; col = null; status(); }); }).catch(() => { });

  // ---------- undo ----------
  const undo = [], redo = [], snapState = obs => obs.map(ob => [ob, { ...ob.t }]);
  const record = before => { const b = before.filter(([ob, t]) => !same(t, ob.t)); if (b.length) { undo.push({ b, a: snapState(b.map(e => e[0])) }); if (undo.length > 300) undo.shift(); redo.length = 0; save(b.map(e => e[0])); } refresh(); };
  const step = (from, to, k) => { if (drag) return; const op = from.pop(); if (!op) return; to.push(op); for (const [ob, t] of op[k]) { ob.t = { ...t }; apply(ob); } ed.sel = op[k].map(e => e[0]).filter(ob => !ob.t.del); save(op[k].map(e => e[0])); refresh(); };

  // ---------- the gizmo ----------
  const gs = new T.Scene(), giz = new T.Group(), COL = { x: '#ff4d4d', y: '#5fd24a', z: '#3d8bff' }, GOLD = '#ffc21a', handles = []; gs.add(giz);
  const flatM = c => new T.MeshBasicMaterial({ color: c, toneMapped: false, fog: false, transparent: true, depthTest: false, side: T.DoubleSide }), hitM = new T.MeshBasicMaterial({ visible: false, side: T.DoubleSide });
  const handle = (h, col, geos, hit, mode) => { const g = new T.Group(), m = flatM(col); for (const k of geos) g.add(new T.Mesh(k, m)); const q = new T.Mesh(hit, hitM); q.userData.h = h; g.add(q); Object.assign(h, { g, m, col, mode, q }); handles.push(h); giz.add(g); };
  const AX = { x: [0, 0, -PI / 2], y: [0, 0, 0], z: [PI / 2, 0, 0] }, lay = (g, a) => g.applyQuaternion(new T.Quaternion().setFromEuler(new T.Euler(...AX[a])));
  handle({ k: 'turn' }, GOLD, [new T.TorusGeometry(.86, .016, 8, 72).rotateX(PI / 2), new T.SphereGeometry(.07, 16, 12).translate(.608, 0, .608)], new T.TorusGeometry(.86, .075, 6, 40).rotateX(PI / 2), 'move');
  for (const a of 'xyz') handle({ k: 'move', a }, COL[a], [lay(new T.CylinderGeometry(.022, .022, .74, 10).translate(0, .59, 0), a), lay(new T.ConeGeometry(.075, .22, 18).translate(0, 1.07, 0), a)], lay(new T.CylinderGeometry(.1, .1, .95, 8).translate(0, .73, 0), a), 'move');
  handle({ k: 'ground' }, '#ffffff', [new T.CylinderGeometry(.15, .15, .03, 28), new T.TorusGeometry(.2, .012, 6, 36).rotateX(PI / 2)], new T.CylinderGeometry(.21, .21, .1, 16), 'move');
  for (const a of 'xyz') for (const s of [1, -1]) if (a !== 'y' || s > 0) handle({ k: 'size', a, s }, COL[a], [new T.BoxGeometry(.13, .13, .13)], new T.BoxGeometry(.22, .22, .22), 'size');
  handle({ k: 'all' }, GOLD, [new T.OctahedronGeometry(.13)], new T.SphereGeometry(.17, 8, 6), 'size');
  const boxLines = (col, o) => { const l = new T.LineSegments(new T.EdgesGeometry(new T.BoxGeometry(1, 1, 1)), new T.LineBasicMaterial({ color: col, toneMapped: false, fog: false, transparent: true, opacity: o, depthTest: false })); l.matrixAutoUpdate = l.visible = l.frustumCulled = false; gs.add(l); return l; }, hoverL = boxLines('#ffffff', .75), selL = [];
  const frame = (l, ob) => { ready(ob); l.matrix.copy(place(ob.t)).multiply(new T.Matrix4().compose(ob.box.getCenter(new V3()), new T.Quaternion(), ob.box.getSize(new V3()))); l.matrixWorldNeedsUpdate = true; l.visible = true; };
  const dirOf = (t, a) => a === 'y' ? new V3(0, 1, 0) : a === 'x' ? new V3(Math.cos(t.ry), 0, -Math.sin(t.ry)) : new V3(Math.sin(t.ry), 0, Math.cos(t.ry));
  const bounds = ob => ready(ob).box.clone().applyMatrix4(place(ob.t));
  const centre = () => { const box = new T.Box3(), p = new V3(); for (const ob of ed.sel) box.union(bounds(ob)); if (ed.sel.length === 1) ed.sel[0].box.getCenter(p).applyMatrix4(place(ed.sel[0].t)); else box.getCenter(p); return { p, y0: box.min.y, y1: box.max.y, box }; };
  const layout = () => { // handles keep the same size on screen however far away you are
    giz.visible = ed.sel.length > 0; while (selL.length < ed.sel.length) selL.push(boxLines(GOLD, 1)); selL.forEach((l, i) => { if (ed.sel[i]) frame(l, ed.sel[i]); else l.visible = false; }); hoverL.visible = false; if (ed.hover && !ed.hover.t.del && !ed.sel.includes(ed.hover) && !drag) frame(hoverL, ed.hover); if (!giz.visible) return;
    const { p, y0, y1 } = centre(), one = ed.sel.length === 1, ob = ed.sel[0], t = ob.t, at = new V3(p.x, y0 + Math.min((y1 - y0) / 2, 3), p.z), ahead = b3.set(0, 0, -1).applyQuaternion(cam.quaternion).clone(), size = q => Math.max(.05, a3.copy(q).sub(cam.position).dot(ahead) * Math.tan(cam.fov * PI / 360) * .3), ry = one ? t.ry : 0; ed.at = at;
    for (const h of handles) {
      const show = h.mode === ed.mode && !(h.k === 'move' && h.a === 'y' && ed.sel.some(o => o.grounded)) && !(h.mode === 'size' && ed.sel.some(o => o.car)) && (one || h.k !== 'size'); h.g.visible = h.q.visible = show; if (!show) continue;
      const pos = new V3(); if (h.mode === 'move') pos.copy(at); else if (h.k === 'size') { ob.box.getCenter(pos); pos[h.a] = h.s > 0 ? ob.box.max[h.a] : ob.box.min[h.a]; pos.applyMatrix4(place(t)); if (h.a !== 'y') pos.y = at.y; } else if (one) pos.copy(ob.box.max).applyMatrix4(place(t)); else pos.set(p.x, y1, p.z);
      const s = size(pos); if (h.k === 'size') pos.addScaledVector(dirOf(t, h.a), h.s * s * .22); if (h.k === 'all') pos.addScaledVector(UP, s * .22); h.g.position.copy(pos); h.g.scale.setScalar(s); h.g.rotation.set(0, ry, 0);
      const live = drag ? drag.h === h : ed.hot === h; h.m.color.set(live ? (h.k === 'ground' ? GOLD : '#ffffff') : h.col); h.m.opacity = drag && drag.h !== h ? .2 : 1;
    }
  };

  // ---------- picking ----------
  const ray = new T.Raycaster(); ray.far = 1600; const aimAt = (x, y) => ray.setFromCamera({ x: x / innerWidth * 2 - 1, y: 1 - y / innerHeight * 2 }, cam);
  const ownerOf = h => { const u = h.object.userData; if (u.ob) return u.ob; if (u.own) return u.own[h.instanceId]?.ob; if (u.batch) { const k = h.faceIndex * 9, l = u.batch.owners; let a = 0, b = l.length - 1; while (a < b) { const m = a + b + 1 >> 1; if (l[m].a <= k) a = m; else b = m - 1; } return l[a] && k >= l[a].a && k < l[a].z ? l[a].ob : null; } };
  const first = list => { for (const h of ray.intersectObjects(list, false)) { const ob = ownerOf(h); if (ob && !ob.t.del && !(ob.car && ob.parts[0]?.gone)) return { ob, p: h.point.clone(), d: h.distance }; } return null; };
  const slim = ob => { const s = ready(ob).box.getSize(new V3()); return Math.min(s.x * ob.t.sx, s.z * ob.t.sz) < 1.2; };
  const pick = (x, y) => { // straight ahead, then just beside, so thin things like lamp posts are easy to catch
    aimAt(x, y); const list = scene.children.filter(o => { const u = o.userData; if (!o.visible || !(u.own || u.ob || u.batch)) return false; const h = o.isInstancedMesh ? o : o.geometry; if (!h.boundingSphere) h.computeBoundingSphere(); a3.copy(h.boundingSphere.center).applyMatrix4(o.matrixWorld); return ray.ray.distanceToPoint(a3) < h.boundingSphere.radius * o.matrixWorld.getMaxScaleOnAxis() + a3.distanceTo(cam.position) * .02 + 1; });
    let best = first(list); if (best && slim(best.ob)) return best; for (const [a, b] of [[6, 0], [-6, 0], [0, 6], [0, -6]]) { aimAt(x + a, y + b); const q = first(list); if (q && slim(q.ob) && (!best || q.d < best.d)) { best = q; break; } } aimAt(x, y); return best;
  };
  const RANK = { ground: 0, all: 0, size: 0, move: 1, turn: 2 }, pickHandle = () => { if (!giz.visible) return null; giz.updateMatrixWorld(true); const l = ray.intersectObjects(handles.filter(h => h.q.visible).map(h => h.q), false).map(q => q.object.userData.h); return l.sort((a, b) => RANK[a.k] - RANK[b.k])[0] || null; };

  // ---------- dragging ----------
  const plane = new T.Plane(), onPlane = y => { plane.set(UP, -y); return ray.ray.intersectPlane(plane, new V3()); };
  const alongLine = (o, d) => { const r = ray.ray, w = new V3().subVectors(o, r.origin), b = d.dot(r.direction), k = 1 - b * b; return k < 1e-4 ? null : (b * w.dot(r.direction) - w.dot(d)) / k; }; // the nearest point on the handle's line to the mouse
  const round = (v, s) => ed.snap !== !!ed.flip ? Math.round(v / s) * s : v, sizeOf = (ob, a) => (ob.box.max[a] - ob.box.min[a]) * ob.t['s' + a];
  const begin = (h, hit) => {
    const c = centre(); drag = { h, before: snapState(ed.sel), at: ed.at.clone(), base: c.y0 };
    if (h.k === 'ground' || h.k === 'body') { drag.y = h.k === 'body' ? hit.y : ed.at.y; drag.p = onPlane(drag.y) || ed.at.clone(); } else if (h.k === 'turn') { const p = onPlane(ed.at.y); drag.a0 = p ? Math.atan2(p.x - ed.at.x, p.z - ed.at.z) : 0; } else if (h.k === 'all') drag.y0 = pointer.y;
    else { drag.o = h.k === 'move' ? ed.at.clone() : h.g.position.clone(); drag.d = dirOf(ed.sel.length === 1 ? ed.sel[0].t : { ry: 0 }, h.a); drag.s0 = alongLine(drag.o, drag.d) || 0; }
  };
  const pullSide = (ob, t0, a, sgn, want) => { // resize one way, with the far side staying put
    const k = 's' + a, s = clamp(want, .1, 400) / (ob.box.max[a] - ob.box.min[a]), f = sgn > 0 ? ob.box.min[a] : ob.box.max[a], d = dirOf(t0, a).multiplyScalar(f * (t0[k] - s)); ob.t = { ...t0, [k]: s, x: t0.x + d.x, y: t0.y + d.y, z: t0.z + d.z };
  };
  const move = () => {
    const { h, before } = drag; let tip = '';
    if (h.k === 'ground' || h.k === 'body') { const p = onPlane(drag.y); if (!p || p.distanceTo(cam.position) > 1500) return; const dx = round(p.x - drag.p.x, .25), dz = round(p.z - drag.p.z, .25); for (const [ob, t] of before) ob.t = { ...t, x: t.x + dx, z: t.z + dz }; tip = Math.hypot(dx, dz).toFixed(2) + ' m'; }
    else if (h.k === 'move') { const s = alongLine(drag.o, drag.d); if (s === null) return; const v = clamp(round(s - drag.s0, .25), -1500, 1500); for (const [ob, t] of before) ob.t = { ...t, x: t.x + drag.d.x * v, y: t.y + drag.d.y * v, z: t.z + drag.d.z * v }; tip = (v > 0 ? '+' : '') + v.toFixed(2) + ' m'; }
    else if (h.k === 'turn') { const p = onPlane(drag.at.y); if (!p) return; const a = round(Math.atan2(p.x - drag.at.x, p.z - drag.at.z) - drag.a0, PI / 12), c = Math.cos(a), s = Math.sin(a); for (const [ob, t] of before) { const x = t.x - drag.at.x, z = t.z - drag.at.z; ob.t = { ...t, ry: t.ry + a, x: drag.at.x + x * c + z * s, z: drag.at.z - x * s + z * c }; } tip = Math.round(Math.atan2(s, c) * 180 / PI) + '°'; }
    else if (h.k === 'size') { const s = alongLine(drag.o, drag.d); if (s === null) return; const [ob, t] = before[0], w = (ob.box.max[h.a] - ob.box.min[h.a]) * t['s' + h.a], want = Math.max(.1, round(w + (s - drag.s0) * h.s, w < 3 ? .05 : .25)); pullSide(ob, t, h.a, h.s, want); tip = { x: 'Width', y: 'Height', z: 'Depth' }[h.a] + ' ' + want.toFixed(2) + ' m'; }
    else { const k = clamp(round(Math.exp((drag.y0 - pointer.y) / 180), .05), .05, 20); for (const [ob, t] of before) ob.t = { ...t, sx: t.sx * k, sy: t.sy * k, sz: t.sz * k, x: drag.at.x + (t.x - drag.at.x) * k, y: drag.base + (t.y - drag.base) * k, z: drag.at.z + (t.z - drag.at.z) * k }; tip = Math.round(k * 100) + '%'; }
    for (const [ob] of before) { ob.t.x = clamp(ob.t.x, W.B0.x0 - 600, W.B0.x1 + 600); ob.t.z = clamp(ob.t.z, W.B0.z0 - 600, W.B0.z1 + 600); if (ob.grounded) ob.t.y = 0; apply(ob); }
    const e = $('edtip'); e.hidden = false; e.textContent = tip; e.style.transform = `translate(${Math.min(pointer.x + 18, innerWidth - 150)}px,${pointer.y + 14}px)`; numbers();
  };
  const finish = cancel => { if (!drag) return; const b = drag.before; drag = null; $('edtip').hidden = true; if (cancel) { for (const [ob, t] of b) { ob.t = t; apply(ob); } refresh(); } else record(b); if (later) take(later); };

  // ---------- actions ----------
  const each = (f, obs = ed.sel) => { if (drag) return; const b = snapState(obs); for (const ob of obs) { ob.t = { ...ob.t, ...f(ready(ob)) }; if (ob.grounded) ob.t.y = 0; apply(ob); } record(b); };
  const select = (obs, more) => { if (!more) ed.sel = obs; else for (const ob of obs) { const i = ed.sel.indexOf(ob); i < 0 ? ed.sel.push(ob) : ed.sel.splice(i, 1); } refresh(); };
  const duplicate = () => {
    if (!ed.sel.length || drag) return; const away = ed.sel.length > 1 ? centre().box.getSize(new V3()).x + .5 : 0, made = [];
    for (const ob of ed.sel) { const d = dirOf(ob.t, 'x'), gap = sizeOf(ready(ob), 'x') + .3; made.push(copyOf(ob.src ? byId.get(ob.src) : ob, 'copy-' + Date.now().toString(36) + '-' + (Math.random() * 1e9 | 0).toString(36), { ...ob.t, x: ob.t.x + (away || d.x * gap), z: ob.t.z + (away ? 0 : d.z * gap) })); }
    ed.sel = made; record(made.map(ob => [ob, { ...ob.t, del: true }]));
  };
  const remove = () => { const obs = ed.sel; if (!obs.length || drag) return; ed.sel = []; each(() => ({ del: true }), obs); say(obs.length > 1 ? obs.length + ' things removed' : obs[0].name + ' removed'); };
  const reset = (obs = ed.sel) => each(ob => base(ob), obs);
  const lookAt = ob => { const b = bounds(ob), c = b.getCenter(new V3()), r = clamp(b.getSize(new V3()).length() * 1.05, 5, 260); fly.to = c.clone().add(new V3(Math.sin(fly.yaw), .55, Math.cos(fly.yaw)).normalize().multiplyScalar(r)); fly.at = c; };
  const mode = m => { ed.mode = m; refresh(); };

  // ---------- the panel ----------
  const FIELDS = { fx: ['x', 0], fy: ['y', 0], fz: ['z', 0], fr: ['ry', 1], fw: ['x', 2], fh: ['y', 2], fd: ['z', 2] };
  const numbers = () => { if (ed.sel.length !== 1) return; const ob = ready(ed.sel[0]), t = ob.t; for (const id in FIELDS) { const el = $('ed' + id), [a, k] = FIELDS[id]; el.value = +(k === 0 ? t[a] - (ob[a] || 0) * (a !== 'y') : k === 1 ? (((t.ry - ob.ry) * 180 / PI + 180) % 360 + 360) % 360 - 180 : sizeOf(ob, a)).toFixed(2); el.disabled = (k === 0 && a === 'y' && !!ob.grounded) || (k === 2 && !!ob.car); } };
  for (const id in FIELDS) { const el = $('ed' + id), [a, k] = FIELDS[id]; el.addEventListener('change', () => { const v = parseFloat(el.value); if (!ed.sel[0] || !Number.isFinite(v)) return numbers(); if (k === 2) { const ob = ed.sel[0], b = snapState([ob]); pullMid(ob, a, v); if (ob.grounded) ob.t.y = 0; apply(ob); record(b); } else each(ob => k ? { ry: ob.ry + v * PI / 180 } : { [a]: clamp(v, -3000, 3000) + (a === 'y' ? 0 : ob[a]) }); }); el.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === 'Escape') el.blur(); }); }
  const pullMid = (ob, a, v) => { const t0 = { ...ob.t }; if (a === 'y') return pullSide(ob, t0, a, 1, v); const f = (ob.box.min[a] + ob.box.max[a]) / 2, s = clamp(v, .1, 400) / (ob.box.max[a] - ob.box.min[a]), d = dirOf(t0, a).multiplyScalar(f * (t0['s' + a] - s)); ob.t = { ...t0, ['s' + a]: s, x: t0.x + d.x, z: t0.z + d.z }; }; // typed sizes grow evenly both ways
  const refresh = () => {
    const n = ed.sel.length, one = n === 1, ob = ed.sel[0], press = (id, v) => $(id).setAttribute('aria-pressed', !!v); $('edsel').hidden = !n; $('ednone').hidden = !!n; $('ednum').hidden = !one; $('edname').textContent = one ? ob.name : n + ' things'; $('edkind').textContent = one ? (ob.src ? 'A copy you added' : isChanged(ob) ? 'Changed from the original' : 'As built') : 'Move, turn or resize them together'; $('edreset').hidden = !ed.sel.some(o => !o.src && isChanged(o));
    press('edmove', ed.mode === 'move'); press('edsize', ed.mode === 'size'); press('edsnap', ed.snap); press('edfreeze', ed.frozen); $('edundo').disabled = !undo.length; $('edredo').disabled = !redo.length; numbers(); status(); if (n) return;
    const l = objs.filter(isChanged); $('edcount').textContent = l.length ? 'Your changes (' + l.length + ')' : 'Your changes'; $('edempty').hidden = !!l.length;
    $('edlist').replaceChildren(...l.slice(-60).reverse().map(ob => { const row = document.createElement('div'), a = document.createElement('button'), b = document.createElement('button'); a.textContent = ob.name + (ob.src ? ' (added)' : ob.t.del ? ' (removed)' : ''); a.onclick = () => { if (!ob.t.del) select([ob]); lookAt(ob); }; b.textContent = ob.src ? 'Remove' : 'Put back'; b.onclick = () => reset([ob]); row.append(a, b); return row; }));
  };
  const BUTTONS = { edmove: () => mode('move'), edsize: () => mode('size'), edsnap: () => { ed.snap = !ed.snap; refresh(); }, edfreeze: () => { ed.frozen = !ed.frozen; refresh(); }, edundo: () => step(undo, redo, 'b'), edredo: () => step(redo, undo, 'a'), eddone: () => ed.close(), eddup: duplicate, eddel: remove, edreset: () => reset(ed.sel.filter(o => !o.src)), edfind: () => ed.sel[0] && lookAt(ed.sel[0]), edground: () => each(() => ({ y: 0 })), edme: () => { fly.to = new V3(me.x + Math.sin(fly.yaw) * 9, me.y + 6, me.z + Math.cos(fly.yaw) * 9); fly.at = new V3(me.x, me.y + 1, me.z); } };
  for (const id in BUTTONS) $(id).onclick = () => { BUTTONS[id](); $(id).blur(); };

  // ---------- the camera: its own, nothing to do with your character ----------
  const fly = { yaw: 0, pitch: -.4, v: new V3(), to: null, at: null }, held = {}, pointer = { x: 0, y: 0 }, view = $('edview'), fingers = new Map(); let press = null, hoverAt = 0, pinch = 0;
  ed.tick = dt => {
    dt = Math.min(dt, .05); const f = (held.KeyW || held.ArrowUp ? 1 : 0) - (held.KeyS || held.ArrowDown ? 1 : 0), s = (held.KeyD || held.ArrowRight ? 1 : 0) - (held.KeyA || held.ArrowLeft ? 1 : 0), u = (held.KeyE || held.Space ? 1 : 0) - (held.KeyQ || held.KeyC ? 1 : 0), p = cam.position, sp = clamp(9 + p.y * .55, 9, 160) * (held.ShiftLeft || held.ShiftRight ? 3.2 : 1);
    if (f || s || u) fly.to = null; const cp = Math.cos(fly.pitch); a3.set(-Math.sin(fly.yaw) * cp * f + Math.cos(fly.yaw) * s, Math.sin(fly.pitch) * f + u, -Math.cos(fly.yaw) * cp * f - Math.sin(fly.yaw) * s); if (a3.lengthSq() > 1) a3.normalize(); fly.v.lerp(a3.multiplyScalar(sp), 1 - Math.exp(-dt * 9)); p.addScaledVector(fly.v, dt);
    if (fly.to) { const k = 1 - Math.exp(-dt * 7); p.lerp(fly.to, k); const d = b3.subVectors(fly.at, p), y = Math.atan2(-d.x, -d.z), q = Math.atan2(d.y, Math.hypot(d.x, d.z)); fly.yaw += Math.atan2(Math.sin(y - fly.yaw), Math.cos(y - fly.yaw)) * k; fly.pitch += (q - fly.pitch) * k; if (p.distanceTo(fly.to) < .05) fly.to = null; }
    p.set(clamp(p.x, W.B0.x0 - 700, W.B0.x1 + 700), clamp(p.y, .4, 900), clamp(p.z, W.B0.z0 - 700, W.B0.z1 + 700)); cam.rotation.set(fly.pitch, fly.yaw, 0); if (cam.fov !== 60) { cam.fov = 60; cam.updateProjectionMatrix(); } cam.updateMatrixWorld();
    if (drag && fly.v.lengthSq() > .01) { aimAt(pointer.x, pointer.y); move(); }
    if (!drag && !press && pointer.in && pointer.moved && performance.now() - hoverAt > 90) { pointer.moved = false; hoverAt = performance.now(); aimAt(pointer.x, pointer.y); ed.hot = pickHandle(); ed.hover = ed.hot ? null : pick(pointer.x, pointer.y)?.ob || null; view.style.cursor = ed.hot ? 'grab' : ed.hover ? 'pointer' : 'default'; }
  };
  ed.draw = () => { layout(); const a = gl.autoClear, s = gl.shadowMap.autoUpdate; gl.autoClear = false; gl.shadowMap.autoUpdate = false; gl.clearDepth(); gl.render(gs, cam); gl.autoClear = a; gl.shadowMap.autoUpdate = s; };
  const swing = (dx, dy) => { fly.to = null; fly.yaw += dx * .0042; fly.pitch = clamp(fly.pitch + dy * .0042, -1.55, 1.4); }, pan = (dx, dy) => { fly.to = null; const k = Math.max(4, cam.position.y) * .0022; cam.position.add(a3.set(-dx * k, dy * k, 0).applyQuaternion(cam.quaternion)); };
  view.addEventListener('contextmenu', e => e.preventDefault());
  view.addEventListener('pointerdown', e => {
    e.preventDefault(); document.activeElement?.blur(); try { view.setPointerCapture(e.pointerId); } catch (_) { } fingers.set(e.pointerId, { x: e.clientX, y: e.clientY }); if (fingers.size > 1) { finish(true); press = null; pinch = 0; return; }
    Object.assign(pointer, { x: e.clientX, y: e.clientY }); press = { b: e.button, x: e.clientX, y: e.clientY }; if (e.button) return; cam.updateMatrixWorld(); layout(); aimAt(pointer.x, pointer.y); const h = pickHandle(); if (h) begin(h); else press.hit = pick(pointer.x, pointer.y);
  });
  view.addEventListener('pointermove', e => {
    const f = fingers.get(e.pointerId), dx = f ? e.clientX - f.x : 0, dy = f ? e.clientY - f.y : 0; if (f) { f.x = e.clientX; f.y = e.clientY; } Object.assign(pointer, { x: e.clientX, y: e.clientY, in: true, moved: true });
    if (fingers.size > 1) { const [a, b] = [...fingers.values()], d = Math.hypot(a.x - b.x, a.y - b.y); if (pinch) cam.position.add(a3.set(0, 0, -1).applyQuaternion(cam.quaternion).multiplyScalar((d - pinch) * Math.max(5, cam.position.y) * .006)); pinch = d; pan(dx / 2, dy / 2); return; }
    ed.flip = e.ctrlKey || e.metaKey; if (drag) { aimAt(pointer.x, pointer.y); move(); return; } if (!press || (!press.far && Math.hypot(e.clientX - press.x, e.clientY - press.y) < 5)) return;
    if (!press.far) { press.far = true; if (!press.b && press.hit && ed.sel.includes(press.hit.ob)) { aimAt(press.x, press.y); begin({ k: 'body' }, press.hit.p); aimAt(pointer.x, pointer.y); move(); return; } view.style.cursor = 'grabbing'; } // drag what is selected; anywhere else looks round
    const way = e.pointerType === 'touch' ? 1 : -1; press.b === 1 ? pan(dx, dy) : swing(dx * way, dy * way); // the mouse turns the view the way it moves, a finger drags the world
  });
  const lift = e => { fingers.delete(e.pointerId); if (drag) finish(e.type === 'pointercancel'); else if (press && !press.far && !press.b && e.type === 'pointerup') { const ob = press.hit?.ob; if (ob) select([ob], e.shiftKey); else if (!e.shiftKey) select([]); } press = null; pinch = 0; view.style.cursor = 'default'; pointer.moved = true; };
  view.addEventListener('pointerup', lift); view.addEventListener('pointercancel', lift); view.addEventListener('pointerleave', () => { pointer.in = false; ed.hover = null; }); view.addEventListener('dblclick', () => ed.sel[0] && lookAt(ed.sel[0]));
  view.addEventListener('wheel', e => { e.preventDefault(); fly.to = null; aimAt(e.clientX, e.clientY); const q = onPlane(0), d = q ? Math.min(q.distanceTo(cam.position), 300) : 60; cam.position.addScaledVector(ray.ray.direction, -clamp(e.deltaY * (e.deltaMode ? 30 : 1), -150, 150) * .0016 * Math.max(d, 5)); }, { passive: false });
  addEventListener('keydown', e => {
    if (!ed.on || performance.now() - ed.opened < 60) return; const c = e.code, box = e.target.tagName === 'INPUT'; if (box && e.target.type !== 'range') return;
    if (e.ctrlKey || e.metaKey) { const f = { KeyZ: () => e.shiftKey ? step(redo, undo, 'a') : step(undo, redo, 'b'), KeyY: () => step(redo, undo, 'a'), KeyD: () => e.repeat || duplicate(), KeyS: flush }[c]; if (f) { e.preventDefault(); f(); } return; }
    if (box && /Arrow/.test(c)) return; if (/Space|Arrow/.test(c)) e.preventDefault(); held[c] = true; if (e.repeat) return;
    if (c === 'Digit1') mode('move'); else if (c === 'Digit2') mode('size'); else if (c === 'KeyG') BUTTONS.edsnap(); else if (c === 'KeyF') BUTTONS.edfind(); else if (c === 'Delete' || c === 'Backspace') remove(); else if (c === 'Escape') drag ? finish(true) : select([]); else if (c === 'KeyB') ed.close();
  });
  addEventListener('keyup', e => { held[e.code] = false; }); addEventListener('blur', () => { for (const k in held) held[k] = false; finish(); });
  const PANES = ['edview', 'edbar', 'edside', 'edhelp'], show = v => { for (const id of PANES) $(id).hidden = !v; $('edtip').hidden = true; document.body.classList.toggle('editing', v); };
  ed.open = () => { if (ed.on || !me.on) return; ed.opened = performance.now(); ed.on = true; W.open(); const sn = Math.sin(me.yaw), cs = Math.cos(me.yaw); fly.yaw = me.yaw; fly.pitch = -.35; fly.v.set(0, 0, 0); let back = 1; for (let d = 1; d <= 14; d += .5) { if (W.near(me.x + sn * d, me.z + cs * d).some(b => b.y1 > me.y + d * .9 && W.pushOut(b, me.x + sn * d, me.z + cs * d, .8))) break; back = d; } fly.to = new V3(me.x + sn * back, me.y + Math.max(6, back * .93), me.z + cs * back); $('toast').classList.remove('on'); // rise behind the character, but not into a building
    fly.at = new V3(me.x - sn * 6, me.y + 1, me.z - cs * 6); show(true); refresh(); };
  ed.close = () => { if (!ed.on) return; finish(); ed.on = false; ed.sel = []; ed.hover = ed.hot = null; for (const k in held) held[k] = false; show(false); W.close(); flush(); };
  settle(); return Object.assign(ed, { yardCopy, yardPools, yardObs, objs, byId, apply, ready, pick, select, duplicate, remove, reset, lookAt, store, undo, redo, fly, handles, place, isChanged, sizeOf, bounds, stepUndo: BUTTONS.edundo, stepRedo: BUTTONS.edredo, setMode: mode });
}
