// signs that give way. They are part of the big street meshes, so when one is hit its own triangles are lifted out into a mesh that can fall over
// .give on a solid: true for the light signs; a number for the heavy ones, which need you to be doing more than that (metres a second) and topple like lamp posts
const KNOCK = { from: 1.5, spin: 6, hurt: 1.5 }; // metres a second it takes to knock one over; the fastest it's sent spinning (radians a second); what it costs the vehicle
const givesWay = (b, V, into) => b.give && into > KNOCK.from && (b.give === true || Math.hypot(V.v.x, V.v.z) > b.give);
const knockOver = (b, vx, vz) => {
  const heavy = b.give !== true;
  const ob = objs.find(o => o.solids.includes(b)); unsolid(b); if (!ob || ob.down) return; ob.down = true; for (const q of ob.solids) unsolid(q); const sp = Math.hypot(vx, vz), g = roadY(b.x, b.z), o = new T.Group(), geos = [], shape = [], axis = new V3(vz, 0, -vx).normalize(), turned = M2.makeRotationY(-ob.ry).clone(); let hi = 0;
  const add1 = (G, mat, soft) => { const p = G.attributes.position.array; for (let i = 0; i < p.length; i += 3) { hi = Math.max(hi, p[i + 1] - g); p[i] -= b.x; p[i + 1] = Math.max(0, p[i + 1] - g); p[i + 2] -= b.z; } G.applyMatrix4(turned); G.boundingSphere = G.boundingBox = null; const m = new T.Mesh(G, mat); m.castShadow = true; o.add(m); geos.push(G); if (!soft) shape.push([G]); };
  for (const e of ob.parts) { const { o: I, i } = e.at[0], G = I.geometry.index ? I.geometry.toNonIndexed() : I.geometry.clone(), n = G.attributes.position.count, own = G.attributes.color?.array, c = C(e.list === heads ? ['#3a0d0b', '#3a2a0b', '#0b3018'][e.k] : e.c ?? '#fff').clone(); I.getMatrixAt(i, M0); G.applyMatrix4(M0); G.setAttribute('color', new T.Float32BufferAttribute(Array.from({ length: n * 3 }, (_, k) => [c.r, c.g, c.b][k % 3] * (own ? own[k] : 1)), 3)); for (const a of e.at) vanish(a); add1(G, propMat); } // boxes are drawn in one go with all the others
  for (const v of ob.verts) { // out of the street mesh and into its own
    const A = v.b.g.attributes, G = new T.BufferGeometry(); for (const [k, l, n] of [['position', A.position.array.slice(v.a, v.z), 3], ['normal', A.normal.array.slice(v.a, v.z), 3], ['color', A.color.array.slice(v.a, v.z), 3], ['uv', A.uv.array.slice(v.a / 3 * 2, v.z / 3 * 2), 2]]) G.setAttribute(k, new T.BufferAttribute(l, n)); add1(G, v.b.o.material, ob.name === 'Flagpole' && v.b.o.material !== propMat && v.b.o.material.map); // a flag is only cloth
    for (let i = v.a; i < v.z; i += 3) { A.position.array[i] = b.x; A.position.array[i + 1] = g; A.position.array[i + 2] = b.z; } A.position.addUpdateRange(v.a, v.z - v.a); A.position.needsUpdate = true; }
  const G = glowG.attributes.position; for (let i = 0; i < G.count; i++) if (Math.hypot(G.getX(i) - b.x, G.getZ(i) - b.z) < .6) { G.setY(i, -99); G.needsUpdate = true; }
  o.material = { dispose() { for (const g of geos) g.dispose(); } }; o.position.set(b.x, g, b.z); o.rotation.y = ob.ry; scene.add(o); const tall = hi > 2;
  kbAdd(o, shape, ob.name, new V3(vx, heavy ? .4 : 1 + Math.min(2.6, sp * .1), vz).multiplyScalar(heavy ? .8 : 1), axis.multiplyScalar(heavy ? .6 + sp * .06 : tall ? .8 + sp * .16 : Math.min(KNOCK.spin, sp * .4)));
  fling(b.x, g + .5, b.z, 8, hi < 1.5 ? ['#f4f3ec', '#fff3cf', '#2a2d30'] : ['#c9c4b8', '#8b9294', '#444'], 4); puff(b.x, g + .3, b.z, '#b9b2a4', .4);
};
