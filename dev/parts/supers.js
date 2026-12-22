// ---------- supercars and hypercars: smooth bodies lofted through cross-sections along the car ----------
const loft = (b, st, sec, col, smooth = true, caps = true) => {
  let S = st; if (smooth) { S = []; const n = st.length, cr = (a, p, q, d, t) => .5 * (2 * p + (q - a) * t + (2 * a - 5 * p + 4 * q - d) * t * t + (3 * p - a - 3 * q + d) * t * t * t); for (let i = 0; i < n - 1; i++) for (let k = 0; k < 4; k++) S.push(st[i].map((v, e) => cr((st[i - 1] || st[i])[e], v, st[i + 1][e], (st[i + 2] || st[i + 1])[e], k / 4))); S.push(st[n - 1]); }
  const P = [], I = [], rings = S.map(s => { const h = sec(s); return [...h, ...h.slice(0, -1).reverse().map(([z, y]) => [-z, y])].map(([z, y]) => [s[0], y, z]); }), m = rings[0].length; rings.forEach(r => r.forEach(p => P.push(...p)));
  for (let i = 0; i < rings.length - 1; i++) for (let j = 0; j < m - 1; j++) { const a = i * m + j, c = a + m; I.push(a, c, c + 1, a, c + 1, a + 1); }
  let g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setIndex(I); if (smooth) { g.computeVertexNormals(); g = g.toNonIndexed(); } else { g = g.toNonIndexed(); g.computeVertexNormals(); } b.geo(g, null, col);
  if (caps) for (const [r, f] of [[rings[0], 0], [rings.at(-1), 1]]) { const q = []; for (let j = 1; j < m - 1; j++) q.push(...r[0], ...(f ? r[j] : r[j + 1]), ...(f ? r[j + 1] : r[j])); const c = new T.BufferGeometry(); c.setAttribute('position', new T.Float32BufferAttribute(q, 3)); c.computeVertexNormals(); b.geo(c, null, col); }
};
const hull = ([, w, yb, ys, yc]) => [[w * .9, yb], [w * .985, lerp(yb, ys, .25)], [w, lerp(yb, ys, .5)], [w * .965, lerp(yb, ys, .82)], [w * .86, ys], [w * .66, lerp(ys, yc, .35) + .005], [w * .4, lerp(ys, yc, .85) + .01], [0, yc + .015]];
const canopy = ([, w, yb, yt]) => [[w, yb], [w * .93, lerp(yb, yt, .4)], [w * .8, lerp(yb, yt, .8)], [w * .6, lerp(yb, yt, .97)], [0, yt + .012]], lid = ([, w, yb, yt]) => [[w * .81, lerp(yb, yt, .8) + .006], [w * .61, lerp(yb, yt, .97) + .014], [0, yt + .028]];
const CARBON = '#15161a', TINT = '#111a21';
const exotic = ({ len, w, body, glass, roof, ax, r = .34, rim = '#c9ccd1', sharp, more }) => {
  const b = new Batch(), x0 = body[0][0], x1 = body.at(-1)[0]; loft(b, body, hull, '#fff', !sharp); loft(b, glass, canopy, TINT, !sharp); if (roof) loft(b, roof, lid, '#fff', !sharp, false);
  b.box((x0 + x1) / 2, .12, 0, x1 - x0 - .5, .07, w * .84, CARBON).box(x1 - .22, .13, 0, .42, .035, w * .78, CARBON).box(x0 + .1, .2, 0, .3, .16, w * .7, CARBON); // floor, splitter, diffuser
  for (const s of [-1, 1]) {
    b.box((ax[0] + ax[1]) / 2, .11, s * (w / 2 - .05), ax[1] - ax[0] - .8, .07, .1, CARBON);
    for (const x of ax) {
      const disc = (rad, out, d, c, n) => b.geo(new T.CylinderGeometry(rad, rad, d, n).rotateX(PI / 2), mat4(x, r, s * (out - d / 2)), c), o = w / 2;
      disc(r + .055, o - .015, .2, '#0b0c0e', 18); disc(r, o, .27, CARBON, 18); disc(r * .76, o + .004, .05, '#2b2d32', 16);
      for (let i = 0; i < 5; i++) b.geo(new T.BoxGeometry(r * .7, .05, .03).translate(r * .37, 0, 0).rotateZ(i * PI * .4 + .3), mat4(x, r, s * (o + .006)), rim); disc(.06, o + .025, .04, rim, 8);
    }
  }
  more(b); return { len, w, h: Math.max(...glass.map(g => g[3])) + .04, g: b.build() };
};
const wing = (b, x, y, span, chord, from, col = '#fff') => { b.box(x, y, 0, chord, .035, span, col).box(x - chord / 2, y + .02, 0, .03, .05, span, CARBON); for (const s of [-1, 1]) b.box(x, y - .07, s * span / 2, chord + .08, .17, .025, CARBON).box(x + .03, from, s * span * .3, .1, y - from, .03, CARBON); };
const pair = (b, x, y, z, ...a) => { for (const s of [-1, 1]) b.box(x, y, s * z, ...a); };
const LAMPS = { 3: [-.34, .5, -.02, .7], 4: [-.42, .47, -.02, .76], 5: [-.36, .48, -.02, .64], 6: [-.34, .52, -.02, .68], 7: [-.36, .48, -.02, .74] }; // where the lights sit: front x, y; back x, y
const lampAt = (o, k, L, f) => { const a = LAMPS[k]; if (!a) return o.set(f ? L / 2 : -L / 2, 0, 0); return f ? o.set(L / 2 + a[0], a[1] - .31, .55) : o.set(-L / 2 + a[2], a[3] - .34, .5); }; // x, lift, height scale
KIND.push(
  exotic({ len: 4.4, w: 1.92, ax: [-1.25, 1.32], // Cavallo GT
    body: [[-2.2, .78, .34, .78, .8], [-1.9, .9, .2, .86, .83], [-1.25, .95, .14, .92, .84], [-.5, .9, .13, .77, .78], [.5, .88, .13, .7, .71], [1.3, .93, .14, .76, .6], [1.9, .84, .16, .58, .5], [2.2, .6, .22, .4, .42]],
    glass: [[-1.75, .5, .78, .84], [-.95, .7, .74, 1.01], [-.25, .75, .72, 1.12], [.3, .75, .68, 1.09], [.8, .74, .64, .9], [1.25, .7, .56, .63]], roof: [[-1.3, .62, .76, .93], [-.8, .71, .74, 1.04], [-.25, .75, .72, 1.12], [.2, .75, .69, 1.1]],
    more: b => { pair(b, -.62, .4, .885, .5, .26, .06, CARBON); b.box(-2.2, .46, 0, .04, .1, 1.2, CARBON).box(-2.22, .5, 0, .04, .11, .5, '#f2c83a').box(2.1, .24, 0, .14, .1, .8, CARBON); pair(b, -2.2, .24, .42, .12, .08, .08, '#c9ccd1'); for (let i = 0; i < 4; i++) b.box(-1.5 - i * .1, .85 - i * .006, 0, .04, .03, .7, CARBON); } }),
  exotic({ len: 4.6, w: 2.02, ax: [-1.3, 1.42], sharp: true, r: .35, rim: '#b99a4a', // Toro Furioso
    body: [[-2.3, .9, .36, .9, .9], [-1.95, .97, .2, .95, .93], [-1.1, 1, .14, .95, .9], [-.4, .96, .13, .79, .8], [.5, .93, .13, .7, .71], [1.42, .97, .14, .74, .58], [2.05, .9, .16, .5, .46], [2.3, .74, .2, .36, .38]],
    glass: [[-1.55, .55, .84, .93], [-.55, .74, .76, 1.08], [.15, .75, .7, 1.11], [1.35, .74, .55, .6]], roof: [[-1.2, .64, .8, .99], [-.55, .74, .76, 1.08], [.15, .75, .7, 1.11]],
    more: b => { wing(b, -2.1, 1.22, 1.8, .36, .9); pair(b, -.72, .72, .86, .75, .2, .2, CARBON); pair(b, -.6, .3, .95, .55, .22, .05, CARBON); b.box(-2.3, .42, 0, .04, .16, 1.5, CARBON).box(-2.32, .46, 0, .04, .11, .5, '#f2c83a').box(2.2, .2, 0, .16, .1, 1.1, CARBON); pair(b, -2.3, .26, .22, .14, .1, .1, '#c9ccd1'); for (let i = 0; i < 5; i++) b.box(-1.5 - i * .13, .93, 0, .05, .035, .95, CARBON); } }),
  exotic({ len: 4.9, w: 2, ax: [-1.4, 1.5], // Kestrel V12
    body: [[-2.45, .72, .36, .7, .73], [-2.05, .88, .2, .8, .8], [-1.4, .98, .14, .9, .84], [-.5, .93, .13, .77, .78], [.6, .92, .13, .71, .71], [1.5, .97, .14, .77, .6], [2.1, .86, .16, .57, .5], [2.45, .58, .22, .38, .4]],
    glass: [[-2.05, .42, .78, .82], [-1.15, .68, .77, .99], [-.35, .77, .73, 1.12], [.25, .77, .69, 1.1], [.85, .76, .64, .89], [1.4, .68, .55, .62]], roof: [[-.9, .72, .76, 1.04], [-.35, .77, .73, 1.12], [.2, .77, .7, 1.105]],
    more: b => { pair(b, -.7, .36, .92, .7, .2, .06, CARBON); b.box(-2.44, .42, 0, .04, .14, 1.1, CARBON).box(-2.46, .46, 0, .04, .11, .5, '#f2c83a').box(2.36, .24, 0, .14, .08, .7, CARBON).box(-2.2, .85, 0, .26, .03, 1.5, '#fff'); pair(b, -2.2, .76, .7, .1, .1, .04, CARBON); pair(b, -2.44, .26, .16, .12, .09, .09, '#c9ccd1'); pair(b, 1.85, .57, .3, .5, .02, .16, CARBON); } }),
  exotic({ len: 4.5, w: 1.96, ax: [-1.28, 1.36], rim: '#2f3238', // Merlin LM
    body: [[-2.25, .84, .36, .82, .84], [-1.9, .92, .2, .88, .86], [-1.28, .96, .14, .93, .86], [-.5, .88, .13, .78, .78], [.5, .87, .13, .72, .72], [1.36, .94, .14, .78, .61], [1.95, .84, .16, .59, .51], [2.25, .56, .22, .4, .42]],
    glass: [[-1.7, .42, .82, .9], [-.9, .62, .76, 1.07], [-.2, .72, .73, 1.16], [.35, .72, .7, 1.12], [.85, .72, .65, .9], [1.3, .64, .56, .64]], roof: [[-1.3, .52, .8, 1], [-.8, .64, .76, 1.09], [-.2, .72, .73, 1.16], [.25, .72, .71, 1.13]],
    more: b => { wing(b, -2.12, 1.12, 1.7, .34, .84); b.box(-.75, 1.1, 0, .9, .13, .3, '#fff').box(-.29, 1.115, 0, .03, .11, .24, CARBON); pair(b, -.6, .38, .87, .55, .24, .06, CARBON); b.box(-2.25, .4, 0, .04, .2, 1.4, CARBON).box(-2.27, .46, 0, .04, .11, .5, '#f2c83a').box(2.14, .23, 0, .14, .1, .85, CARBON); pair(b, -2.25, .58, .12, .12, .09, .09, '#d9b45a'); pair(b, 1.7, .62, .33, .4, .02, .2, CARBON); } }),
  exotic({ len: 4.7, w: 2.04, ax: [-1.38, 1.46], r: .36, rim: '#d9b45a', // Nordvik One
    body: [[-2.35, .88, .42, .8, .76], [-1.95, .97, .22, .92, .82], [-1.38, 1, .14, .99, .82], [-.55, .86, .13, .72, .77], [.5, .84, .13, .64, .7], [1.46, .99, .14, .83, .56], [2.05, .9, .16, .56, .42], [2.35, .66, .2, .34, .34]],
    glass: [[-2.2, .1, .76, .86], [-1.2, .46, .76, 1.0], [-.35, .62, .74, 1.1], [.25, .66, .69, 1.09], [.85, .64, .62, .9], [1.5, .5, .5, .58]],
    more: b => { wing(b, -2.2, 1.14, 1.9, .42, .8, CARBON); b.box(-1.5, .9, 0, 1.3, .2, .03, CARBON); pair(b, -.45, .2, .9, 1.3, .3, .04, CARBON); pair(b, -.3, .13, .97, 1.9, .05, .12, '#d9b45a'); b.box(-2.34, .42, 0, .05, .22, 1.5, CARBON).box(-2.37, .48, 0, .04, .11, .5, '#f2c83a').box(2.2, .16, 0, .34, .04, 1.5, '#d9b45a').box(-2.35, .74, 0, .05, .03, 1.5, '#ff2018'); b.box(-2.36, .62, 0, .1, .08, .22, '#c9ccd1'); } }));
// glossy paint: a painted sky for it to reflect, strongest at glancing angles
const skyTex = canvasTex(256, 128, (g, w, h) => { const l = g.createLinearGradient(0, 0, 0, h); [[0, '#5d8fce'], [.4, '#cfe2f2'], [.49, '#ffffff'], [.5, '#5f6258'], [1, '#2a2b2c']].forEach(([a, c]) => l.addColorStop(a, c)); g.fillStyle = l; g.fillRect(0, 0, w, h); g.fillStyle = '#4b4f55'; for (let i = 0; i < 26; i++) { const t = 4 + (i * 7) % 11; g.fillRect(i * 10, h / 2 - t, 8, t); } }); skyTex.mapping = T.EquirectangularReflectionMapping;
const gloss = o => { const m = new T.MeshPhongMaterial({ vertexColors: true, specular: 0x777777, shininess: 110, envMap: skyTex, combine: T.MixOperation, reflectivity: .6, ...o }); m.onBeforeCompile = s => { // only the white parts take the paint colour; wheels, glass and plates keep their own
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying float vPaint;').replace('#include <color_vertex>', '#include <color_vertex>\nvPaint = step(.999, min(color.r, min(color.g, color.b))); vColor.rgb = mix(color.rgb, vColor.rgb, vPaint);');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vPaint;').replace('#include <color_fragment>', 'diffuseColor.rgb = mix(vColor.rgb, diffuse * vColor.rgb, vPaint);');
    s.fragmentShader = s.fragmentShader.replace('#include <envmap_fragment>', 'specularStrength *= .12 + .88 * pow(1. - abs(dot(normalize(vViewPosition), normal)), 2.5);\n#include <envmap_fragment>'); }; return m; }, glossM = gloss();
const paintOf = (k, o) => k > 2 ? gloss(o) : lam(o), SHINE = [['#c3121c', '#f2c01a', '#c3121c', '#e9e6df'], ['#f39a12', '#5b1f86', '#b9d40f', '#17181c'], ['#aab3bb', '#0f3a2a', '#1b2d5c'], ['#ff6a13', '#d9dcdf', '#1a3fa0'], ['#e9ecef', '#1aa6b8', '#7a0f1e']], shade = (k, i) => SHINE[k - 3][i % SHINE[k - 3].length];
