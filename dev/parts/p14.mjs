import fs from 'node:fs'; const D = 'C:/Users/NathL/riverview-city/';
let s = fs.readFileSync('city-before-super.js', 'utf8'); const r = (x, y) => { const n = s.split(x).length - 1; if (n !== 1) throw Error(n + ' matches: ' + x); s = s.replace(x, () => y); };
r('parked.forEach((p, i) => { p.k = i % 9', fs.readFileSync('parts/supers.js', 'utf8') + 'parked.forEach((p, i) => { p.k = i % 9');
r(" for (const k of [0, 1]) chunk(KIND[k].g, lam(), parked.filter(p => p.k === k), { far: 380 });", `
{ // one of each near where you start, then more dotted about, mostly in the smarter parts of town
  const swap = (p, k, i) => { const K = KIND[k], b = p.b; p.k = k; p.c = shade(k, i); p.len = K.len; b.w = K.len / 2; b.d = K.w / 2; b.y1 = K.h; }, SX = X(766), SZ = Z(427) + 8, free = parked.slice(0, RAMPS.show ? -7 : undefined).filter(p => !p.k), D = p => Math.hypot(p.x - SX, p.z - SZ);
  free.sort((a, b) => D(a) - D(b)); [6, 3, 7, 4, 5].forEach((k, i) => free[i * 2] && swap(free[i * 2], k, 0)); const rest = free.slice(14).filter(p => ['centre', 'old', 'east', 'oak'].includes(zoneAt(p.x, p.z))), n = 45;
  for (let i = 0; i < n; i++) { const p = rest[Math.floor((i + .5) * rest.length / n)]; if (p) swap(p, [3, 4, 5, 3, 6, 4, 5, 7, 3][i % 9], i); }
}
KIND.forEach((K, k) => k !== 2 && chunk(K.g, k > 2 ? glossM : lam(), parked.filter(p => p.k === k), { far: 380 }));`);
// traffic
r("const k = i < 7 ? 2 : i < 18 ? 1 : 0, c = {", "const k = i < 7 ? 2 : i < 18 ? 1 : i % 7 === 4 ? [3, 4, 5, 6, 3, 7, 4, 5, 6, 7, 3, 4][(i - 18) / 7 | 0] : 0, c = {"); r("max: rr(.85, 1.1), col: k === 2 ?", "max: rr(.85, 1.1), col: k > 2 ? shade(k, i) : k === 2 ?");
r('const o = inst(K.g, lam(), cars', 'const o = inst(K.g, k > 2 ? glossM : lam(), cars');
r("carL.setMatrixAt(i, M0); beam.setMatrixAt(i, M0); M0.setPosition(c.x - f, 0, c.z - g); carT.setMatrixAt(i, M0); });", "beam.setMatrixAt(i, M0); for (const [o, a] of [[carL, 1], [carT, 0]]) { lampAt(tmp, c.k, c.len, a); M0.makeRotationY(c.ry); const u = tmp.x, y = tmp.y, h = tmp.z || 1; M0.scale(tmp.set(1, h, 1)).setPosition(c.x + Math.cos(c.ry) * u, y, c.z - Math.sin(c.ry) * u); o.setMatrixAt(i, M0); } });");
r('d: c.k === 2 ? 1.2 : .9, c: Math.cos(c.ry), s: Math.sin(c.ry) }, nx, nz, .35)', 'd: c.k === 2 ? 1.2 : c.k > 2 ? 1 : .9, c: Math.cos(c.ry), s: Math.sin(c.ry) }, nx, nz, .35)');
r('cars.some(c => c.k && y <', 'cars.some(c => (c.k === 1 || c.k === 2) && y <');
// how they drive
r(", eye: [4.65, 2.2, .6] }];", `, eye: [4.65, 2.2, .6] },
  { n: 'Cavallo GT', top: 54, acc: 14, m: 1, grip: 1.3, eye: [.12, 1, .34] }, { n: 'Toro Furioso', top: 57, acc: 14.5, m: 1.1, grip: 1.3, eye: [.12, 1, .34] }, { n: 'Kestrel V12', top: 60, acc: 14, m: 1.1, grip: 1.25, eye: [.12, 1, .34] }, // supercars
  { n: 'Merlin LM', top: 68, acc: 18, m: .9, grip: 1.45, eye: [.2, 1.02, 0] }, { n: 'Nordvik One', top: 76, acc: 22, m: .95, grip: 1.6, eye: [.15, 1, 0] }]; // hypercars, driven from the middle
SPEC.forEach((S, k) => { if (k > 2) Object.assign(S, { w: KIND[k].w, h: KIND[k].h, cg: .4, fast: true }); });`);
r('body = put(KIND[k].g, lam({ color: C(col).clone() }), 0, true);', 'body = put(KIND[k].g, paintOf(k, { color: C(col).clone() }), 0, true);');
r('glow = put(beam.geometry, beamM, L / 2); let dash = null;', 'glow = put(beam.geometry, beamM, L / 2); let dash = null; lights.forEach((o, i) => { lampAt(tmp, k, L, !i); o.position.set(tmp.x, tmp.y, 0); o.scale.y = tmp.z || 1; });');
r('  if (k < 2) {\n', '  if (k !== 2) {\n'); r('ey - (k ? .62 : .245)', 'ey - (k === 1 ? .62 : .245)');
r('top && V.k < 2 ? .6 : 1', 'top && V.k !== 2 ? .6 : 1');
r('V.stun > 0 ? 2.2 : 9) * g)', 'V.stun > 0 ? 2.2 : 9 * (S.grip || 1)) * g)'); r('12.5 / Math.max(a, 1), 1.9)', '12.5 * (S.grip || 1) / Math.max(a, 1), 1.9)'); r('go * 17 * h * g', 'go * 17 * (S.grip || 1) * h * g');
// only the dented part of a smooth body loses its smooth shading
r('V.shape = V.body.geometry.attributes.position.array.slice(); }', 'V.shape = V.body.geometry.attributes.position.array.slice(); V.norm = V.body.geometry.attributes.normal.array.slice(); }');
r('V.body.geometry.computeVertexNormals(); if', '{ const N = V.body.geometry.attributes.normal; V.body.geometry.computeVertexNormals(); for (let i = 0; i < a.length; i += 9) { let same = true; for (let e = 0; e < 9; e++) if (a[i + e] !== o[i + e]) { same = false; break; } if (same) for (let e = 0; e < 9; e++) N.array[i + e] = V.norm[i + e]; } N.needsUpdate = true; } if');
r("if (Math.random() < .35) { alarm(); say('You\\'ve set the alarm off!'); }", "if (Math.random() < .35) { alarm(); say(V.k > 2 ? 'You\\'ve nicked a ' + n + ', and the alarm\\'s going!' : 'You\\'ve set the alarm off!'); }");
r('Math.min(15, v * .45)', 'Math.min(V.k > 2 ? 24 : 15, v * .45)');
// engine note
r('rev = .25 + .75 * (v % 7.5) / 7.5 * (v > 7.5 ? .7 : 1) + (v > 7.5 ? .2 : 0), hz = (k === 2 ? 30 : k ? 38 : 44)', 'G1 = k > 2 ? 13 : 7.5, rev = .25 + .75 * (v % G1) / G1 * (v > G1 ? .7 : 1) + (v > G1 ? .2 : 0), hz = [44, 38, 30, 66, 58, 62, 70, 82][k]');
r('240 + gas * 420 + v * 14', '(k > 2 ? 420 : 240) + gas * (k > 2 ? 900 : 420) + v * 14');
r('  signM.emissiveIntensity = n * .8;', '  glossM.reflectivity = lerp(.6, .07, n); for (const V of [...left, ...loose, me.car]) if (V && V.k > 2) V.body.material.reflectivity = glossM.reflectivity;\n  signM.emissiveIntensity = n * .8;');
r('self.riverview = { RAMPS,', 'self.riverview = { KIND, scene, unsolid, RAMPS,');
// ramps: a vehicle going up one rides on its surface and never hits its own framework
r("let p = loc(x, z, ry, l - .15, 0); solid(p[0], p[1], .3, w, h - .12, -1, ry);", "let p = loc(x, z, ry, l - .15, 0); solid(p[0], p[1], .3, w, h - .12, -1, ry).ramp = r;");
r("solid(p[0], p[1], l / N, .2, H(i) - .12, -1, ry); }", "solid(p[0], p[1], l / N, .2, H(i) - .12, -1, ry).ramp = r; }");
r("const railings = V =>", "const riding = (V, r) => { const [u, w] = rampPart(r, V.x, V.z); return Math.abs(w) < r.w / 2 && u < r.l + V.len / 2 && V.y > r.h * Math.pow(clamp(u / r.l, 0, 1), 1.5) - .6; };\nconst railings = V =>");
r("if (b.y1 < cp.y - half + .4 || b.y0 > cp.y + half - .1) continue;", "if (b.y1 < cp.y - half + .4 || b.y0 > cp.y + half - .1 || (b.ramp && riding(V, b.ramp))) continue;");
r("g = floorAt(cp.x, cp.z, cp.y + .35), d = g - cp.y; if (d <= 0 || d > 1.2) continue; lift = Math.max(lift, d); cp.y = g;", "g = floorAt(cp.x, cp.z, cp.y + .35), on = rampUp.on, d = g - cp.y; if (d <= 0 || d > 1.2) continue; lift = Math.max(lift, d); cp.y = g; nn.set(0, 1, 0); if (on) nn.set(-on.c * rampUp.slope, 1, on.s * rampUp.slope).normalize();");
r("const j = contact(V, null, cp, UP, .12, .5) / S.m; if (j > 3.2) struck(V, j * .55, cp, UP);", "const j = contact(V, null, cp, nn, on ? 0 : .12, on ? .04 : .5) / S.m; if (j > (on ? 9 : 3.2)) struck(V, j * (on ? .3 : .55), cp, UP);");
// people see a fast car coming from further off, and jump as quickly as they need to
r("u < V.len / 2 + v * .9 + 1 &&", "u < V.len / 2 + v * 1.1 + 1 &&");
r("p.x -= fz * s * 6.5 * dt; p.z += fx * s * 6.5 * dt;", "const run = clamp((wide + 1.2 - Math.abs(w)) / Math.max(.05, (u - V.len / 2) / v) * 1.5, 6.5, 14); p.x -= fz * s * run * dt; p.z += fx * s * run * dt;");
r("if (Math.abs(rx) > 44 || Math.abs(rz) > 44 ||", "if (Math.abs(rx) > 95 || Math.abs(rz) > 95 ||");
fs.writeFileSync(D + 'city.js', s);
let h = fs.readFileSync('index-before-super.html', 'utf8'); if (h.split('high-speed crashes,').length !== 2) throw 1; fs.writeFileSync(D + 'index.html', h.replace('high-speed crashes,', 'supercars and hypercars, high-speed crashes,'));
