import fs from 'node:fs';
const ed = (f, l) => { let s = fs.readFileSync(f, 'utf8'); for (const [a, b] of l) { const n = s.split(a).length - 1; if (n !== 1) throw Error(n + ' matches: ' + a); s = s.replace(a, () => b); } fs.writeFileSync(f, s); };
ed('parts/ramps.js', [
  ['/ 2147483647, wide = new Batch();', '/ 2147483647;'],
  ['wide.geo(b.build(), mat4(x, 0, z, ry)); let p', 'const o = add(b.build(), propMat); o.position.set(x, 0, z); o.rotation.y = ry; let p'],
  ['  add(wide.build(), propMat);\n', '']]);
ed('parts/drive2.js', [
  ['new T.MeshLambertMaterial({ transparent: true, opacity: .5, depthWrite: false })', 'new T.MeshLambertMaterial({ transparent: true, opacity: .3, depthWrite: false })'],
  ['new T.IcosahedronGeometry(1, 0), new T.MeshLambertMaterial', 'new T.IcosahedronGeometry(1, 1), new T.MeshLambertMaterial'],
  ["'#c9c4ba', .5 + dv * .02)", "'#c9c4ba', .28 + dv * .01)"],
  ["dt * (V.hp > 0 ? 9 : 16)", "dt * (V.hp > 0 ? 7 : 12)"], ["'#4a4a4c', .45, 2, 2)", "'#4a4a4c', .24, 1.5, 1.7)"],
  ["'#e6f4f8', 1.4, 4, 1.3)", "'#e6f4f8', .7, 4.5, 1.1)"],
  ['V.glow.visible = false; return letGo(V); };\nconst relocate', 'V.glow.visible = false; V.wreck = true; return letGo(V); };\nconst relocate'],
  ['V.driver = { e: c.e, d: c.d, s: c.s }; relocate(c);', 'V.driver = { e: c.e, d: c.d, s: c.s }; V.wreck = true; relocate(c);'],
  ['  } rubble(dt);', '  }\n  if (frames % 120 === 0) for (const V of [...left]) if (V.wreck && Math.hypot(V.x - me.x, V.z - me.z) > 160 && at(V.x, V.z) & DRIVE) { left.splice(left.indexOf(V), 1); unsolid(V.b); scrap(V); } // towed away\n  rubble(dt);'],
  ['me.car = car; Object.assign(me,', 'car.wreck = false; me.car = car; Object.assign(me,']]);
ed('parts/p12.mjs', [['q = r.l + 6; fill([p(-3, -7), p(q, 0), p(-3, 7)]', 'q = r.l + 11; fill([p(-7, -11), p(q, 0), p(-7, 11)]'], ['line([p(-3, -7), p(q, 0), p(-3, 7), p(-3, -7)], 1.6,', 'line([p(-7, -11), p(q, 0), p(-7, 11), p(-7, -11)], 2,']]);
ed('parts/p12.mjs', [["r('self.riverview = { parked,", "r('for (const r of RAMPS) { const p = (u, v)', 'for (const r of RAMPS) if (r !== RAMPS[1]) { const p = (u, v)');\nr('self.riverview = { parked,"]]);
// shots: start each stunt with a clean slate, and aim straight at a lamp post
ed('shootrv.mjs', [
  ['const put=(k,x,z,ry,v)=>{if(m.car){m.car.v.set(0,0,0);r.getOut(true)}', 'const put=(k,x,z,ry,v)=>{if(m.car){const o=m.car;o.v.set(0,0,0);r.getOut(true);const i=r.left.indexOf(o);if(i>=0){r.left.splice(i,1);r.near(o.x,o.z).filter(b=>b.owner===o).forEach(b=>{b.x=1e6});o.g.visible=false}}'],
  ["const g=r.G.edges.filter(e=>e.c===1&&e.len>90&&Math.abs(e.p[0][0])<500)[2],q=r.G.lane(g,0,12,g.hw+.6);const c=put(0,q[0],q[1],Math.atan2(-q[3],q[2]),22);r.keys.KeyW=true;step(40);", "const g=r.G.edges.filter(e=>e.c===1&&e.len>90&&Math.abs(e.p[0][0])<500)[2],q=r.G.lane(g,0,g.trim[0]+7-14,g.hw+.6);const c=put(0,q[0],q[1],Math.atan2(-q[3],q[2]),20);r.keys.KeyW=true;let i=0;const n=r.flying.length;while(r.flying.length===n&&i++<150)step(1);step(22);"]]);
