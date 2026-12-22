import fs from 'node:fs';
let p = fs.readFileSync('parts/p14.mjs', 'utf8'); const mark = "fs.writeFileSync(D + 'city.js', s);"; if (p.split(mark).length !== 2) throw 1;
p = p.replace(mark, () => `// ramps: a vehicle going up one rides on its surface and never hits its own framework
r("let p = loc(x, z, ry, l - .15, 0); solid(p[0], p[1], .3, w, h - .12, -1, ry);", "let p = loc(x, z, ry, l - .15, 0); solid(p[0], p[1], .3, w, h - .12, -1, ry).ramp = r;");
r("solid(p[0], p[1], l / N, .2, H(i) - .12, -1, ry); }", "solid(p[0], p[1], l / N, .2, H(i) - .12, -1, ry).ramp = r; }");
r("const railings = V =>", "const riding = (V, r) => { const [u, w] = rampPart(r, V.x, V.z); return Math.abs(w) < r.w / 2 && u < r.l + V.len / 2 && V.y > r.h * Math.pow(clamp(u / r.l, 0, 1), 1.5) - .6; };\\nconst railings = V =>");
r("if (b.y1 < cp.y - half + .4 || b.y0 > cp.y + half - .1) continue;", "if (b.y1 < cp.y - half + .4 || b.y0 > cp.y + half - .1 || (b.ramp && riding(V, b.ramp))) continue;");
r("g = floorAt(cp.x, cp.z, cp.y + .35), d = g - cp.y; if (d <= 0 || d > 1.2) continue; lift = Math.max(lift, d); cp.y = g;", "g = floorAt(cp.x, cp.z, cp.y + .35), on = rampUp.on, d = g - cp.y; if (d <= 0 || d > 1.2) continue; lift = Math.max(lift, d); cp.y = g; nn.set(0, 1, 0); if (on) nn.set(-on.c * rampUp.slope, 1, on.s * rampUp.slope).normalize();");
r("const j = contact(V, null, cp, UP, .12, .5) / S.m; if (j > 3.2) struck(V, j * .55, cp, UP);", "const j = contact(V, null, cp, nn, on ? 0 : .12, on ? .04 : .5) / S.m; if (j > (on ? 9 : 3.2)) struck(V, j * (on ? .3 : .55), cp, UP);");
// people see a fast car coming from further off, and jump as quickly as they need to
r("u < V.len / 2 + v * .9 + 1 &&", "u < V.len / 2 + v * 1.1 + 1 &&");
r("p.x -= fz * s * 6.5 * dt; p.z += fx * s * 6.5 * dt;", "const run = clamp((wide + 1.2 - Math.abs(w)) / Math.max(.05, (u - V.len / 2) / v) * 1.5, 6.5, 14); p.x -= fz * s * run * dt; p.z += fx * s * run * dt;");
r("if (Math.abs(rx) > 44 || Math.abs(rz) > 44 ||", "if (Math.abs(rx) > 95 || Math.abs(rz) > 95 ||");
` + mark);
fs.writeFileSync('parts/p14.mjs', p);
let s = fs.readFileSync('parts/supers.js', 'utf8'); const q = (x, y) => { if (s.split(x).length !== 2) throw Error(x); s = s.replace(x, () => y); };
q("a[1] - .4, .55)", "a[1] - .31, .55)");
q("m.onBeforeCompile = s => {", `m.onBeforeCompile = s => { // only the white parts take the paint colour; wheels, glass and plates keep their own
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\\nvarying float vPaint;').replace('#include <color_vertex>', '#include <color_vertex>\\nvPaint = step(.999, min(color.r, min(color.g, color.b))); vColor.rgb = mix(color.rgb, vColor.rgb, vPaint);');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\\nvarying float vPaint;').replace('#include <color_fragment>', 'diffuseColor.rgb = mix(vColor.rgb, diffuse * vColor.rgb, vPaint);');
   `);
fs.writeFileSync('parts/supers.js', s);
// tests: clear away the last car, and trace every model at every speed
let t = fs.readFileSync('parts/probe-super.txt', 'utf8'); const w = (x, y) => { if (t.split(x).length !== 2) throw Error(x); t = t.replace(x, () => y); };
w("if(m.car){m.car.v.set(0,0,0);r.getOut(true)}Object.assign(m,{x,z,y:0});T(1);", "if(m.car){const o=m.car;o.v.set(0,0,0);r.getOut(true);const i=r.left.indexOf(o);if(i>=0)r.left.splice(i,1);r.unsolid(o.b);r.scene.remove(o.g)}Object.assign(m,{x,z,y:0});T(1);");
w("const S2=r.SPEC[k],s0=r.near;const g=r.G.edges.filter(e=>e.len>300).sort((a,b)=>b.len-a.len)[0];const c=put(k,0,0,0);", "const S2=r.SPEC[k],px=r.X(690),pz=r.Z(800);const c=put(k,px,pz,0);"); w("c.p.set(m.x=r.X(700),c.p.y,m.z=r.Z(800));", "c.p.x=px;c.p.z=pz;");
fs.writeFileSync('parts/probe-super.txt', t);
let h = fs.readFileSync('shootrv.mjs', 'utf8'); if (!h.includes("'trace'")) h = h.replace("  if (want.includes('probe'))", () => "  if (want.includes('trace')) console.log(await ev(fs.readFileSync('parts/trace.txt','utf8')));\n  if (want.includes('probe'))"); fs.writeFileSync('shootrv.mjs', h);
