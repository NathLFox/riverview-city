// road dirt on vehicles (dirt.js, 2026-12-28)
import fs from 'fs';
export default fix => {
  fix('const roll = m => { // teach a paint', fs.readFileSync('dev/parts/dirt.js', 'utf8') + 'const roll = m => { // teach a paint');
  fix("if (matte) m.userData.matte = true; m.onBeforeCompile", "if (matte) m.userData.matte = true; m.userData.grime = { value: o?.shininess ? 1 : GRIME.smart }; m.onBeforeCompile");
  fix('uniform float uPlate;\\n#define REG uPlate\\n', 'uniform vec3 uPlate;\\n#define REG uPlate.x\\n#define iS uPlate\\n'); fix('plate = m.userData.plate = { value: 0 }', 'plate = m.userData.plate = { value: new T.Vector3() }');
  fix('V.body.material.userData.plate.value = n; return V; }', 'V.body.material.userData.plate.value.set(...grimeFor(V.k, n)); return V; }'); fix('p.pn = n; p.s = [n, 0, 0];', 'p.pn = n; p.s = grimeFor(p.k, n);'); fix('p.s = [p.pn, 0, 0];', 'p.s = grimeFor(p.k, p.pn);');
  fix('regI[c.k].setX(c.i, n);', 'regI[c.k].setXYZ(c.i, ...grimeFor(c.k, n));');
  fix("'diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.006), texture2D(uPlates, vPl.xy).r * step(.5, vPl.z));\\n#include <specularmap_fragment>'); // the lettering", "'diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.006), texture2D(uPlates, vPl.xy).r * step(.5, vPl.z));\\n' + (was ? GRIMED.replace('grime()', 'grime() * (vPl.z > .5 ? .45 : 1.)') : '') + '\\n#include <specularmap_fragment>' + (was ? '\\nspecularStrength *= 1. - .85 * gr;' : '')); if (was) { grimy(s, m.userData.grime, 'vGp = vec4(position, wh.z > .5 ? 2. : -normal.x); vGa.xy = iS.yz;'); slotIn(s); } // the lettering, and the dirt over it");
  fix("m = new T.Mesh(b.build(), propMat); m.castShadow = true; p.add(m); p.position.set(D.f, 0, s * (hw + .005));", "m = new T.Mesh(b.build(), doorDirt(V)); m.material.userData.at.value.set(D.f, 0, s * (hw + .005), V.pn || 0); m.castShadow = true; p.add(m); p.position.set(D.f, 0, s * (hw + .005));");
  fix('self.riverview = { COP,', 'self.riverview = { GRIME, grimeOf, plateOn, COP,');
};
