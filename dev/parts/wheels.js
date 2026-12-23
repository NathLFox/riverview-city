// ---------- wheels that turn: they stay part of the bodywork, marked so the graphics card can spin them ----------
const wheelPart = (b, from, x, y, blur, z = 0) => (b.wh ||= []).push([from / 3, b.p.length / 3, x, y, blur && C(blur).clone(), z]); // these corners belong to the wheel at x, y; blur: the colour they smear into at speed; z: how far out the wheel is, if it steers
const wheelMarks = (b, g) => { // called as the shape is built
  const n = b.p.length / 3, h = new Float32Array(n * 3), q = new Float32Array(b.c); for (const [a, e, x, y, c, z] of b.wh) for (let i = a; i < e; i++) { h.set([x, y, 1 + z], i * 3); if (c) q.set([c.r, c.g, c.b], i * 3); }
  g.setAttribute('wh', new T.BufferAttribute(h, 3)); g.setAttribute('wq', new T.BufferAttribute(q, 3)); g.userData.wheel = b.wh[0][3]; const xs = b.wh.map(w => w[2]); g.userData.base = Math.max(...xs) - Math.min(...xs); // the size of the wheels, and how far apart the axles are
};
const roll = m => { // teach a paint to turn the wheels. spin: x how far round, y how blurred; z, w the same for the back wheels
  m.shadowSide = T.DoubleSide; // the bodies are open underneath, so both sides have to stop the sunlight
  const was = Object.hasOwn(m, 'onBeforeCompile') ? m.onBeforeCompile : null, spin = m.userData.spin = { value: new T.Vector4() }, steer = m.userData.steer = { value: 0 }; m.customProgramCacheKey = () => was ? m.userData.matte ? 'roll-matte' : 'roll-gloss' : 'roll-plain';
  m.onBeforeCompile = (s, r) => {
    was?.(s, r); s.uniforms.uSpin = spin; s.uniforms.uSteer = steer; const turn = v => `if (wh.z > .5) { float wc = cos(SPIN.x), ws = sin(SPIN.x); ${v} }`;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 wh; attribute vec3 wq;\n#ifdef USE_INSTANCING\nattribute vec3 aSpin;\n#define SPIN aSpin.xy\n#define STEER aSpin.z\n#else\nuniform vec4 uSpin; uniform float uSteer;\n#define STEER uSteer\n#define SPIN (wh.x < 0. ? uSpin.zw : uSpin.xy)\n#endif' + (was ? '' : '\nuniform vec3 diffuse;'))
      .replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\n' + turn('objectNormal.xy = mat2(wc, -ws, ws, wc) * objectNormal.xy; if (wh.z > 1.2) { float sc = cos(STEER), ss = sin(STEER); objectNormal.xz = vec2(objectNormal.x * sc + objectNormal.z * ss, objectNormal.z * sc - objectNormal.x * ss); }'))
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n' + turn('transformed.xy = wh.xy + mat2(wc, -ws, ws, wc) * (transformed.xy - wh.xy); vColor.rgb = mix(color.rgb, wq, SPIN.y)' + (was ? '' : ' / max(diffuse, vec3(.002))') + '; if (wh.z > 1.2) { float sc = cos(STEER), ss = sin(STEER), pz = sign(position.z) * (wh.z - 1.); vec2 d = transformed.xz - vec2(wh.x, pz); transformed.xz = vec2(wh.x + d.x * sc + d.y * ss, pz + d.y * sc - d.x * ss); }')); // (wheels keep their own colour, whatever the paint)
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
