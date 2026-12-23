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
  for (const c of cars) { M0.makeRotationY(c.ry).scale(size(c.k)).setPosition(c.x, SHADE.up, c.z); put(0); }
  for (const c of parked) { const m = c.m.elements; if (c.gone || Math.abs(m[12] - e.x) > SHADE.far || Math.abs(m[14] - e.z) > SHADE.far) continue; const k = c.k || 0; M0.copy(c.m).scale(size(k)); M0.elements[13] += SHADE.up; put(0); }
  shadeI.count = n; shadeI.instanceMatrix.needsUpdate = thin.needsUpdate = true;
};
