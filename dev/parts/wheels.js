// ---------- wheels that turn: they stay part of the bodywork, marked so the graphics card can spin them ----------
const wheelPart = (b, from, x, y, blur, z = 0) => (b.wh ||= []).push([from / 3, b.p.length / 3, x, y, blur && C(blur).clone(), z]); // these corners belong to the wheel at x, y; blur: the colour they smear into at speed; z: how far out the wheel is, if it steers
const wheelMarks = (b, g) => { // called as the shape is built
  const n = b.p.length / 3, h = new Float32Array(n * 3), q = new Float32Array(b.c); for (const [a, e, x, y, c, z] of b.wh) for (let i = a; i < e; i++) { h.set([x, y, 1 + z], i * 3); if (c) q.set([c.r, c.g, c.b], i * 3); }
  g.setAttribute('wh', new T.BufferAttribute(h, 3)); g.setAttribute('wq', new T.BufferAttribute(q, 3)); g.userData.wheel = b.wh[0][3];
};
const roll = m => { // teach a paint to turn the wheels. spin: x how far round, y how blurred; z, w the same for the back wheels
  const was = Object.hasOwn(m, 'onBeforeCompile') ? m.onBeforeCompile : null, spin = m.userData.spin = { value: new T.Vector4() }, steer = m.userData.steer = { value: 0 }; m.customProgramCacheKey = () => was ? m.userData.matte ? 'roll-matte' : 'roll-gloss' : 'roll-plain';
  m.onBeforeCompile = (s, r) => {
    was?.(s, r); s.uniforms.uSpin = spin; s.uniforms.uSteer = steer; const turn = v => `if (wh.z > .5) { float wc = cos(SPIN.x), ws = sin(SPIN.x); ${v} }`;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 wh; attribute vec3 wq;\n#ifdef USE_INSTANCING\nattribute vec2 aSpin;\n#define SPIN aSpin\n#define STEER 0.\n#else\nuniform vec4 uSpin; uniform float uSteer;\n#define STEER uSteer\n#define SPIN (wh.x < 0. ? uSpin.zw : uSpin.xy)\n#endif' + (was ? '' : '\nuniform vec3 diffuse;'))
      .replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\n' + turn('objectNormal.xy = mat2(wc, -ws, ws, wc) * objectNormal.xy; if (wh.z > 1.2) { float sc = cos(STEER), ss = sin(STEER); objectNormal.xz = vec2(objectNormal.x * sc + objectNormal.z * ss, objectNormal.z * sc - objectNormal.x * ss); }'))
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n' + turn('transformed.xy = wh.xy + mat2(wc, -ws, ws, wc) * (transformed.xy - wh.xy); vColor.rgb = mix(color.rgb, wq, SPIN.y)' + (was ? '' : ' / max(diffuse, vec3(.002))') + '; if (wh.z > 1.2) { float sc = cos(STEER), ss = sin(STEER), pz = sign(position.z) * (wh.z - 1.); vec2 d = transformed.xz - vec2(wh.x, pz); transformed.xz = vec2(wh.x + d.x * sc + d.y * ss, pz + d.y * sc - d.x * ss); }')); // (wheels keep their own colour, whatever the paint)
  }; return m;
};
const wheels = (b, xs, z, r) => { for (const x of xs) for (const s of [-z, z]) {
  const part = (f, blur) => { const a = b.p.length; f(); wheelPart(b, a, x, r, blur); }, o = Math.sign(s), R = r * .62, n = r > .4 ? 8 : 5, face = s + o * .136;
  part(() => b.geo(new T.CylinderGeometry(r, r, .24, 12).rotateX(PI / 2), mat4(x, r, s), '#15161a'));
  part(() => b.geo(new T.CylinderGeometry(R, R, .26, 10).rotateX(PI / 2), mat4(x, r, s), '#b9bcc0'), '#85888d');
  part(() => { for (let i = 0; i < n; i++) { const a = i / n * PI * 2, c = Math.cos(a), e = Math.sin(a), l = R * .36, w = R * (n > 5 ? .13 : .16), k = R * .5; b.quad(new V3(x + c * k + e * w * o, r + e * k - c * w * o, face), new V3(c * l, e * l, 0), new V3(-e * w * 2 * o, c * w * 2 * o, 0), '#24262b'); } }, '#85888d'); // slots in the steel, on the outside
} };
