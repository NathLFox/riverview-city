//@ MODEL
// ---------- the Formula 1 car: modelled on photographs of the 1996 Ferrari F310 (no sponsors' marks) ----------
const F1K = 8, FWK = 9, isF1 = k => k === F1K || k === FWK, F1CAR = { len: 4.36, w: 2, h: 1.02, ax: [1.2, -1.66], front: [.84, .16, .325], back: [.79, .2, .33], steer: .42 }; // axles; for each end: how far out the wheel sits, half its width, its radius
const f1Kit = b => { // what both cars are made with
  const WHITE = '#f1f0ea', BLACK = '#17181b', GOLD = '#c39a4c', YEL = '#f4c21d', DARK = '#0c0d0f';
  const skin = (B, st, ...a) => loft(B, st[0][0] < st.at(-1)[0] ? st : [...st].reverse(), ...a);
  const smoothed = st => { const S = [], n = st.length; for (let i = 0; i < n - 1; i++) for (let k = 0; k < 4; k++) S.push(st[i].map((v, e) => { const a = (st[i - 1] || st[i])[e], q = st[i + 1][e], d = (st[i + 2] || st[i + 1])[e], t = k / 4; return .5 * (2 * v + (q - a) * t + (2 * a - 5 * v + 4 * q - d) * t * t + (3 * v - a - 3 * q + d) * t * t * t); })); S.push(st[n - 1]); return S; };
  const ringAt = (st, sec, x) => { const S = smoothed(st), up = S[0][0] < S.at(-1)[0] ? 1 : -1; let i = 0; while (i < S.length - 2 && (S[i + 1][0] - x) * up < 0) i++; const t = clamp((x - S[i][0]) / (S[i + 1][0] - S[i][0]), 0, 1); return sec(S[i].map((v, e) => lerp(v, S[i + 1][e], t))); };
  const topAt = (st, sec, x, z) => { const r = ringAt(st, sec, x), a = Math.abs(z); for (let i = r.length - 1; i; i--) if (a <= r[i - 1][0] && a >= r[i][0]) return lerp(r[i][1], r[i - 1][1], (a - r[i][0]) / (r[i - 1][0] - r[i][0] || 1)); return r[0][1]; };
  const sideAt = (st, sec, x, y) => { const r = ringAt(st, sec, x); for (let i = 0; i < r.length - 1; i++) if (y >= r[i][1] && y <= r[i + 1][1]) return lerp(r[i][0], r[i + 1][0], (y - r[i][1]) / (r[i + 1][1] - r[i][1] || 1)); return r[0][0]; };
  const face = (P, col) => { const g = new T.BufferGeometry(), v = []; for (let i = 1; i < P.length - 1; i++) v.push(...P[0], ...P[i], ...P[i + 1]); g.setAttribute('position', new T.Float32BufferAttribute(v, 3)); g.computeVertexNormals(); b.geo(g, null, col); };
  const onTop = (st, sec, x0, x1, z0, z1, col, up = .009) => { const n = Math.max(1, Math.ceil(Math.abs(z1 - z0) / .05)), Y = (x, z) => [x, topAt(st, sec, x, z) + up, z], a = Math.min(x0, x1), c = Math.max(x0, x1), l = Math.min(z0, z1), d = Math.abs(z1 - z0) / n; for (let i = 0; i < n; i++) face([Y(a, l + i * d), Y(a, l + (i + 1) * d), Y(c, l + (i + 1) * d), Y(c, l + i * d)], col); };
  const onSide = (at, x0, x1, y0, y1, col, out = .008) => { for (const s of [-1, 1]) { const P = [[x0, y0], [x1, y0], [x1, y1], [x0, y1]].map(([x, y]) => [x, y, s * (at(x, y) + out)]); face(s > 0 ? P : P.reverse(), col); } };
  const disc = (at, x, y, rx, ry, col, out) => { for (const s of [-1, 1]) { const P = Array.from({ length: 14 }, (_, i) => { const a = i / 14 * PI * 2 * s, X = x + Math.cos(a) * rx, Y = y + Math.sin(a) * ry; return [X, Y, s * (at(X, Y) + out)]; }); face(P, col); } };
  const rod = (p, q, t = .022, c = BLACK) => { for (const s of [-1, 1]) { const A = new V3(p[0], p[1], p[2] * s), D = new V3(q[0], q[1], q[2] * s).sub(A), L = D.length(), m = new T.Matrix4().makeRotationFromQuaternion(new T.Quaternion().setFromUnitVectors(new V3(1, 0, 0), D.clone().normalize())); m.setPosition(A.addScaledVector(D, .5)); b.geo(new T.BoxGeometry(L, t * .6, t * 1.4), m, c); } };
  const plate = (pts, z, w, col) => { for (const s of [-1, 1]) { const S = new T.Shape(); pts.forEach(([x, y], i) => i ? S.lineTo(x, y) : S.moveTo(x, y)); b.geo(new T.ExtrudeGeometry(S, { depth: w, bevelEnabled: false }).translate(0, 0, s * z - w / 2), null, col); } };
  const blade = (x, y, z, chord, t, span, tilt, col) => b.geo(new T.BoxGeometry(chord, t, span).rotateZ(tilt), mat4(x, y, z), col);
  const slab = ([, w, yb, ys]) => [[w * .8, yb], [w, yb + .06], [w, lerp(yb, ys, .5)], [w * .98, ys - .07], [w * .8, ys - .012], [w * .4, ys], [0, ys + .006]];
  const off = (s, cz) => ({ geo: (g, m, c) => { const p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, p.getZ(i) + s * cz(p.getX(i))); b.geo(g, m, c); } });
  const wheels4 = (RIM = GOLD, SPOKE = GOLD, lip = .014) => { // fat slicks on coloured rims
  const smear = '#' + C(SPOKE).clone().lerp(C(DARK).clone(), .5).getHexString();
  for (const [x, [z, h, r], turns] of [[F1CAR.ax[0], F1CAR.front, true], [F1CAR.ax[1], F1CAR.back, false]]) for (const s of [-1, 1]) {
    const part = (f, blur) => { const a = b.p.length; f(); wheelPart(b, a, x, r, blur, turns ? z : 0); }, at = mat4(x, r, s * z), o = s * h, R = r * .63, tube = (pts, c) => b.geo(new T.LatheGeometry(pts.map(([p, q]) => new T.Vector2(p, q)), 28).rotateX(PI / 2), at, c);
    part(() => tube([[R, -h + .02], [r * .9, -h], [r * .975, -h + .025], [r, -h + .07], [r, h - .07], [r * .975, h - .025], [r * .9, h], [R, h - .02]], '#1a1b1e')); part(() => b.geo(new T.CylinderGeometry(R, R, h * 2 - .1, 20).rotateX(PI / 2), at, DARK));
    part(() => { for (const f of [0, PI]) for (let i = 0; i < 5; i++) { const a = f + i * .17, q = [r * .73, r * .84], P = (rad, t) => [x + Math.cos(t) * rad, r + Math.sin(t) * rad, s * (z + h) + s * .003], Q = [P(q[0], a), P(q[1], a), P(q[1], a + .11), P(q[0], a + .11)]; face(s > 0 ? Q : Q.reverse(), '#d9b21f'); } }, '#3a3420'); // the tyre maker's yellow lettering
    const rim = () => { b.geo(new T.TorusGeometry(R * .96, lip, 6, 28), mat4(x, r, s * z + o * .93), RIM); b.geo(new T.CylinderGeometry(R * .97, R * .8, .05, 24, 1, true).rotateX(PI / 2 * s), mat4(x, r, s * z + o * .8), RIM); }; if (RIM !== SPOKE) part(rim); part(() => { if (RIM === SPOKE) rim(); for (let i = 0; i < 10; i++) b.geo(new T.BoxGeometry(R * .8, .018, .02).translate(R * .52, 0, 0).rotateZ(i * PI / 5 + (i % 2 ? .12 : -.12)), mat4(x, r, s * z + o * .84), SPOKE); }, smear); part(() => b.geo(new T.CylinderGeometry(.045, .045, .05, 8).rotateX(PI / 2), mat4(x, r, s * z + o * .86), '#33353a'));
  }
  };
  return { WHITE, BLACK, GOLD, YEL, DARK, skin, ringAt, topAt, sideAt, face, onTop, onSide, disc, rod, plate, blade, slab, off, wheels4 };
};
KIND.push((() => {
  const b = new Batch(), RED = '#fff', { WHITE, BLACK, YEL, DARK, skin, topAt, sideAt, face, onTop, onSide, disc, rod, plate, blade, slab, off, wheels4 } = f1Kit(b); // pure white takes the car's own paint
  const oval = (x, rx, rz, col, up) => { const n = 20, P = i => { const a = i / n * PI * 2, X = x + Math.cos(a) * rx, Z = Math.sin(a) * rz; return [X, topAt(tub, hull, X, Z) + up, Z]; }; for (let i = 0; i < n / 2; i++) { const a = P(i + n / 4), c = P(i + 1 + n / 4), d = P(n + n / 4 - i - 1), e = P(n + n / 4 - i); face([a, e, d, c].map(q => q), col); } }; // a badge laid over the nose
  // the tub: a low nose running back to the cockpit, dropping away inside it
  const tub = [[2.125, .015, .262, .27, .275], [2.09, .065, .215, .275, .305], [2.02, .1, .19, .285, .33], [1.8, .15, .16, .34, .4], [1.3, .2, .14, .43, .5], [.85, .25, .11, .52, .595], [.5, .28, .09, .57, .635], [.34, .29, .08, .57, .6], [.22, .3, .08, .56, .3], [-.1, .3, .08, .56, .28], [-.5, .3, .08, .56, .3]]; skin(b, tub, hull, RED);
  b.box(-.08, .43, 0, .8, .012, .4, DARK).box(.25, .43, 0, .02, .16, .36, DARK).box(-.33, .43, 0, .1, .16, .34, '#22242a'); // seat
  // engine cover, shoulders and airbox
  const cover = [[-.43, .315, .2, .74, .79], [-.7, .31, .16, .72, .83], [-1.1, .235, .14, .59, .74], [-1.5, .16, .15, .47, .56], [-1.9, .1, .2, .37, .42]], box = [[-.47, .1, .68, .93, 1], [-.65, .1, .68, .93, 1], [-1, .075, .6, .83, .9], [-1.45, .04, .45, .62, .68], [-1.85, .02, .34, .43, .47]];
  skin(b, cover, hull, RED); skin(b, box, hull, RED); b.geo(new T.CylinderGeometry(.058, .058, .012, 16).scale(1, 1, 1.15).rotateZ(PI / 2).rotateX(PI / 2), mat4(-.468, .88, 0), DARK).box(-.6, 1, 0, .16, .025, .035, DARK);
  b.box(-.415, .55, 0, .05, .2, .27, '#2a2421'); // headrest
  const rail = [[.55, .012, .5, .57, .59], [.3, .035, .46, .61, .635], [0, .055, .42, .69, .715], [-.25, .065, .4, .745, .775], [-.5, .07, .4, .76, .79]]; for (const s of [-1, 1]) skin(off(s, () => .245), rail, hull, RED); // the high cockpit sides
  // sidepods: tall mouths standing clear of the body, drawn in towards the back
  const pod = [[.3, .185, .13, .55], [.2, .2, .1, .56], [-.3, .205, .07, .56], [-.8, .18, .07, .51], [-1.15, .12, .08, .42], [-1.4, .05, .1, .32]], cz = x => lerp(.4, .625, smooth(-1.4, -.35, x)), podOut = (x, y) => cz(x) + sideAt(pod, slab, x, y);
  for (const s of [-1, 1]) { skin(off(s, cz), pod, slab, RED); skin(off(s, () => .625), [[.29, .15, .18, .51], [.306, .15, .18, .51]], slab, DARK, false); }
  skin(b, [[.16, .27, .1, .4, .42], [-.1, .42, .08, .5, .525], [-.6, .52, .08, .5, .54], [-1.05, .38, .1, .42, .47], [-1.45, .18, .12, .33, .38]], hull, RED); // the bodywork joining them on
  b.box(-.62, .045, 0, 2.5, .03, 1.24, BLACK).box(1, .06, 0, .9, .03, .34, BLACK).box(-1.95, .1, 0, .3, .2, .74, BLACK).box(-1.85, .2, 0, .5, .17, .16, '#2b2d32').box(-2.12, .3, 0, .05, .09, .09, '#ff2418'); // floor, diffuser, gearbox and rain light
  plate([[1.02, .13], [1.02, .32], [.62, .33], [.62, .12]], .3, .015, RED); plate([[.72, .08], [.72, .36], [-.02, .2], [-.02, .08]], .43, .015, RED); // turning vanes and bargeboards
  for (const s of [-1, 1]) { b.box(.3, .66, s * .4, .07, .07, .15, RED).box(.262, .67, s * .4, .006, .05, .13, '#9fb2bd'); } rod([.3, .62, .28], [.3, .68, .37], .02, RED); // mirrors
  // front wing
  b.box(1.98, .085, 0, .34, .022, 1.42, BLACK).box(2.12, .087, 0, .1, .026, 1.4, WHITE); for (const s of [-1, 1]) { blade(1.77, .15, s * .46, .26, .016, .48, -.42, BLACK); blade(1.63, .23, s * .46, .16, .014, .48, -.62, BLACK); } plate([[2.18, .05], [2.16, .13], [1.95, .21], [1.55, .27], [1.53, .05]], .715, .02, BLACK); plate([[1.98, .1], [1.98, .27], [1.82, .27], [1.8, .1]], .085, .018, BLACK);
  // rear wing: striped flap, black plates with the number on
  plate([[-1.62, .36], [-1.62, .6], [-1.72, .93], [-2.18, .93], [-2.18, .32]], .5, .02, BLACK); blade(-1.86, .82, 0, .24, .018, .98, -.12, BLACK); { const n = 22; for (let i = 0; i < n; i++) blade(-2.05, .885, (i + .5 - n / 2) * .98 / n, .2, .02, .98 / n, -.5, i < 4 || i >= n - 4 ? (i === 0 || i === n - 1 ? WHITE : '#e8431c') : i % 2 ? BLACK : WHITE); } blade(-1.95, .43, 0, .2, .02, .98, -.2, BLACK); b.box(-1.93, .3, 0, .16, .52, .02, BLACK);
  for (const s of [-1, 1]) b.box(-1.2, .5, s * .52, .5, .012, .22, BLACK); plate([[-.95, .5], [-1.45, .5], [-1.45, .62], [-1.2, .6]], .63, .012, BLACK); // the little wings ahead of the back wheels
  // suspension
  for (const y of [.42, .2]) { rod([1.38, y + .02, .16], [1.22, y - .02, .7]); rod([.86, y + .04, .22], [1.18, y - .02, .7]); rod([-1.4, y, .14], [-1.64, y - .01, .62]); rod([-1.9, y, .1], [-1.68, y - .01, .62]); } rod([.98, .5, .22], [1.2, .2, .7], .026); rod([-1.45, .5, .14], [-1.66, .2, .62], .026);
  wheels4();
  // markings
  const one = (x, k, put) => { put(x - .5 * k, x + .3 * k, -.13 * k, .13 * k); put(x + .3 * k, x + .5 * k, -.3 * k, .3 * k); put(x - .5 * k, x - .3 * k, .13 * k, .34 * k); }; one(1.34, .24, (x0, x1, z0, z1) => onTop(tub, hull, x0, x1, z0, z1, WHITE));
  oval(.99, .1, .15, WHITE, .008); oval(.99, .088, .135, YEL, .011); oval(.99, .04, .07, '#d8321e', .014); onTop(tub, hull, .56, .66, -.17, .17, WHITE); for (let i = -3; i <= 3; i++) onTop(tub, hull, .575, .645, i * .045 - .011, i * .045 + .011, BLACK, .013); onTop(tub, hull, 1.66, 1.71, -.075, .075, '#24449a'); for (const [i, c] of ['#1e8a46', WHITE, '#d8321e'].entries()) onTop(tub, hull, 1.78, 1.82, -.05 + i * .033, -.017 + i * .033, c);
  const tubS = (x, y) => sideAt(tub, hull, x, y), covS = (x, y) => sideAt(cover, hull, x, y); disc(tubS, .62, .4, .055, .075, YEL, .008); disc(tubS, .62, .4, .022, .045, DARK, .012);
  for (let i = 0; i < 8; i++) onSide(covS, -.72 - i * .062, -.688 - i * .062, .55 - i * .011, .68 - i * .017, WHITE, .012);
  disc(podOut, .06, .33, .125, .145, WHITE, .006); disc(podOut, .06, .33, .11, .13, YEL, .01); disc(podOut, .06, .33, .05, .06, '#d8321e', .014); onSide(podOut, -.68, -.24, .22, .3, '#24449a', .01); for (let i = 0; i < 6; i++) onSide(podOut, -.63 + i * .064, -.59 + i * .064, .24, .28, WHITE, .014); onSide(podOut, -.56, -.34, .38, .405, WHITE, .01);
  for (const s of [-1, 1]) { const Z = s * .513, d = s; for (const [x0, x1, y0, y1] of [[-1.915, -1.885, .48, .68], [-1.95, -1.85, .455, .485], [-1.9 + (d > 0 ? -.065 : 0), -1.9 + (d > 0 ? 0 : .065), .63, .68]]) { const P = [[x0, y0, Z], [x1, y0, Z], [x1, y1, Z], [x0, y1, Z]]; face(s > 0 ? P : P.reverse(), WHITE); } b.box(-1.93, .8, s * .512, .34, .08, .006, WHITE).box(-1.93, .82, s * .516, .2, .04, .004, '#d8321e'); }
  return { len: F1CAR.len, w: F1CAR.w, h: F1CAR.h, g: b.build() };
})());
// ---------- the second Formula 1 car: modelled on photographs of the 1996 Williams FW18 (no real sponsors' marks) ----------
KIND.push((() => {
  const b = new Batch(), BLUE = '#fff', NAVY = '#1733a6', RED = '#d8201e', { WHITE, BLACK, YEL, DARK, skin, ringAt, topAt, sideAt, face, onTop, onSide, disc, rod, plate, blade, slab, off, wheels4 } = f1Kit(b), GOLD = '#b8944a';
  const shiny = f => { const a = b.c.length; f(); for (let i = a; i < b.c.length; i += 3) if (Math.min(b.c[i], b.c[i + 1], b.c[i + 2]) < .999) for (let k = 0; k < 3; k++) b.c[i + k] += 2; }; // polished, in its own colour rather than the car's (see gloss)
  // a painted pattern: cuts the surface exactly along curved lines. f gives the distance inside the white; each band is painted down to its own depth
  const livery = (f, bands, base) => ({ geo: g => {
    g = g.index ? g.toNonIndexed() : g; const P = g.attributes.position.array, N = g.attributes.normal.array, todo = []; for (let i = 0; i < P.length; i += 9) todo.push([0, 3, 6].map(k => [P[i + k], P[i + k + 1], P[i + k + 2], N[i + k], N[i + k + 1], N[i + k + 2]]));
    const mid = (p, q, t) => p.map((v, i) => lerp(v, q[i], t)), put = (poly, col) => { const k = C(col); for (let i = 1; i < poly.length - 1; i++) for (const v of [poly[0], poly[i], poly[i + 1]]) { const l = Math.hypot(v[3], v[4], v[5]) || 1; b.p.push(v[0], v[1], v[2]); b.n.push(v[3] / l, v[4] / l, v[5] / l); b.c.push(k.r, k.g, k.b); b.u.push(0, 0); } };
    while (todo.length) { const t = todo.pop(), L = [0, 1, 2].map(i => { const p = t[i], q = t[(i + 1) % 3]; return Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]); }), m = L.indexOf(Math.max(...L)); if (L[m] > .07) { const p = t[m], q = t[(m + 1) % 3], r = t[(m + 2) % 3], h = mid(p, q, .5); todo.push([p, h, r], [h, q, r]); continue; }
      let poly = t.map(v => [...v, f(v[0], v[1], Math.abs(v[2]))]); for (const [d, col, own] of bands) { const yes = [], no = [], v = p => own ? own(p[0], p[1], Math.abs(p[2])) : p[6]; poly.forEach((p, i) => { const q = poly[(i + 1) % poly.length], u = v(p) - d, w = v(q) - d; (u > 0 ? yes : no).push(p); if (u > 0 !== w > 0) { const e = mid(p, q, u / (u - w)); yes.push(e); no.push(e); } }); if (yes.length > 2) put(yes, col); poly = no; if (poly.length < 3) break; }
      if (poly.length > 2) put(poly, base); }
  } });
  const STRIPE = [[.066, WHITE], [.054, RED], [.043, WHITE], [.008, GOLD], [0, WHITE]], round = (p, q, r) => p < r && q < r ? r - Math.hypot(r - p, r - q) : Math.min(p, q);
  // letters made of strokes, so there is something to read on it
  const V = x => [[x, 0], [x + .24, 0], [x + .24, 1], [x, 1]], H = (y, a = 0, c = 1, h = .19) => [[a, y], [c, y], [c, y + h], [a, y + h]], ABC = { B: [V(0), H(0, .2, .9), H(.405, .2, .9), H(.81, .2, .9), [[.76, .1], [1, .1], [1, .45], [.76, .45]], [[.76, .55], [1, .55], [1, .9], [.76, .9]]], R: [V(0), H(.405, .2, .9), H(.81, .2, .9), [[.76, .45], [1, .5], [1, .9], [.76, .9]], [[.72, 0], [1, 0], [.72, .42], [.44, .42]]], I: [V(0)], N: [V(0), V(.76), [[.72, 0], [1, 0], [.28, 1], [0, 1]]], D: [V(0), H(0, .2, .86), H(.81, .2, .86), [[.76, .12], [1, .2], [1, .8], [.76, .88]]], L: [V(0), H(0, .2, 1)], E: [V(0), H(0, .2, 1), H(.405, .2, .85), H(.81, .2, 1)], 5: [H(0, 0, .9), H(.42, 0, .9), H(.81, 0, 1), [[0, .5], [.24, .5], [.24, .85], [0, .85]], [[.76, .1], [1, .1], [1, .52], [.76, .52]]] };
  const word = (t, w, h, gap, put) => { const wide = c => c === 'I' ? w * .24 + gap : w + gap, W = [...t].reduce((a, c) => a + wide(c), -gap); let at = 0; for (const c of t) { for (const q of ABC[c]) { const n = 3; for (let k = 0; k < n; k++) put([lerp3(q[0], q[1], k / n), lerp3(q[0], q[1], (k + 1) / n), lerp3(q[3], q[2], (k + 1) / n), lerp3(q[3], q[2], k / n)].map(([u, v]) => [at + u * w - W / 2, v * h])); } at += wide(c); } }, lerp3 = (p, q, t) => [lerp(p[0], q[0], t), lerp(p[1], q[1], t)];
  const sideWord = (t, at, x, y, w, h, gap, col, out = .008, lean = 0) => { for (const s of [-1, 1]) word(t, w, h, gap, P => face(P.map(([u, v]) => { const X = x + s * (u + v * lean), Y = y + v; return [X, Y, s * (at(X, Y) + out)]; }), col)); };
  // the tub: a high nose, drooping a little at the tip, and a low cockpit edge
  const tub = [[2.1, .02, .385, .41, .425], [2.06, .07, .35, .425, .452], [1.95, .1, .325, .445, .488], [1.7, .135, .285, .475, .53], [1.3, .18, .225, .505, .582], [.95, .225, .155, .53, .625], [.6, .262, .1, .55, .648], [.36, .28, .08, .565, .64], [.22, .29, .08, .56, .3], [-.1, .3, .08, .56, .28], [-.5, .3, .08, .56, .3]];
  const cover = [[-.43, .315, .2, .72, .77], [-.7, .305, .16, .7, .8], [-1.1, .23, .14, .57, .7], [-1.5, .155, .15, .45, .55], [-1.9, .1, .2, .37, .42]], box = [[-.45, .1, .66, .88, 1], [-.62, .092, .66, .88, .985], [-1, .062, .56, .75, .85], [-1.45, .036, .44, .58, .65], [-1.85, .02, .34, .43, .47]];
  const pod = [[.24, .2, .1, .545], [.12, .212, .08, .56], [-.35, .215, .06, .56], [-.8, .185, .06, .535], [-1.15, .125, .07, .46], [-1.42, .055, .1, .36]], cz = x => lerp(.4, .635, smooth(-1.42, -.35, x)), podOut = (x, y) => cz(x) + sideAt(pod, slab, x, y);
  const onPod = (x, y, z) => { const top = lerp(.33, .82, Math.pow(clamp((.2 - x) / 1.12, 0, 1.2), 1.25)) - z, side = (-.8 - .3 * (y - .1) - x) * .3; return Math.max(top, side); }; // spreads out over the top of the sidepods, then down their sides as broad slashes
  shiny(() => {
    skin(livery((x, y) => round(y - .425, 1.03 - x, .13), [[0, NAVY, (x, y, z) => Math.min(.335 - x, .255 - z)], ...STRIPE], BLUE), tub, hull, BLUE);
    skin(livery((x, y) => Math.max(y - (.7 + (x + .5) * .24), (.535 + (x + .5) * .1) - y), [[.012, WHITE], [0, NAVY]], BLUE), cover, hull, BLUE); // a blue flash along the white engine cover
    skin(livery((x, y) => .925 - y - Math.max(0, -.62 - x) * .28, [[.1, WHITE], [.086, NAVY], [.078, WHITE], [.045, GOLD], [.034, WHITE], [.02, RED]], WHITE), box, hull, WHITE);
    for (const s of [-1, 1]) skin(off2(s), pod, slab, BLUE);
    skin(livery(onPod, [[0, NAVY, (x, y, z) => Math.min(x + .42, .25 - z)], ...STRIPE], BLUE), [[.14, .27, .1, .38, .4], [-.1, .43, .08, .5, .525], [-.6, .52, .08, .5, .54], [-1.05, .38, .1, .42, .47], [-1.45, .18, .12, .33, .38]], hull, BLUE); // the bodywork joining them on
    for (let x = 2.1; x > .1; x -= .05) { const [[z0, y0], [z1, y1]] = [x, x - .05].map(X => ringAt(tub, hull, X)[0]); face([[x, y0, -z0], [x, y0, z0], [x - .05, y1, z1], [x - .05, y1, -z1]], BLUE); } // the underside of the nose, which is high enough to see
    const rail = [[.42, .012, .5, .575, .6], [.2, .034, .46, .605, .63], [-.05, .045, .42, .64, .665], [-.27, .056, .4, .715, .745], [-.5, .068, .4, .755, .785]]; for (const s of [-1, 1]) skin(off(s, () => .245), rail, hull, BLUE); // low cockpit sides, rising to the headrest
  });
  function off2(s) { const L = livery(onPod, STRIPE, BLUE); return { geo: g => { const p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, p.getZ(i) + s * cz(p.getX(i))); L.geo(g); } }; }
  for (const s of [-1, 1]) skin(off(s, () => .635), [[.23, .155, .14, .5], [.246, .155, .14, .5]], slab, DARK, false); // tall square mouths
  b.box(-.08, .43, 0, .8, .012, .4, DARK).box(.25, .43, 0, .02, .16, .36, DARK).box(-.33, .43, 0, .1, .16, .34, '#22242a'); // seat
  skin(b, [[-.449, .062, .72, .9, .955], [-.437, .062, .72, .9, .955]], hull, DARK, false); // the airbox mouth
  b.box(-.415, .55, 0, .05, .2, .3, NAVY).geo(new T.CylinderGeometry(.075, .075, .02, 18).rotateZ(PI / 2), mat4(-.385, .68, 0), '#1b1c20'); // headrest
  b.box(-.62, .045, 0, 2.5, .03, 1.24, BLACK).box(.95, .06, 0, .7, .03, .34, BLACK).box(-1.95, .1, 0, .3, .2, .74, BLACK).box(-1.85, .2, 0, .5, .17, .16, '#2b2d32').box(-2.12, .3, 0, .05, .09, .09, '#ff2418'); // floor, diffuser, gearbox and rain light
  b.box(1.12, .6, 0, .02, .17, .012, BLACK); // aerial
  // front wing, hung from the nose on two white pillars
  b.box(1.9, .1, 0, .2, .018, 1.42, BLACK); for (const s of [-1, 1]) { blade(1.72, .165, s * .46, .26, .016, .48, -.42, BLACK); blade(1.83, .125, s * .16, .12, .014, .3, -.2, BLACK); }
  shiny(() => {
    b.box(2.08, .092, 0, .2, .026, 1.42, WHITE); for (const s of [-1, 1]) for (const [x, w, c] of [[2.15, .035, NAVY], [2.122, .012, GOLD], [2.105, .008, RED]]) b.box(x, .117, s * .42, w, .003, .44, c);
    plate([[2.18, .05], [2.18, .16], [1.98, .24], [1.58, .26], [1.56, .05]], .715, .02, WHITE); plate([[2.06, .1], [1.99, .365], [1.84, .345], [1.84, .1]], .064, .016, WHITE);
    for (const s of [-1, 1]) for (const e of [-1, 1]) { const Z = s * .064 + e * .0095, P = [[2.055, .115, Z], [1.985, .27, Z], [1.93, .115, Z]]; face(e > 0 ? P : P.reverse(), RED); const Q = [[1.66, .11, s * .715 + e * .0115], [2.04, .11, s * .715 + e * .0115], [2.04, .15, s * .715 + e * .0115], [1.66, .15, s * .715 + e * .0115]]; if (s === e) face(e > 0 ? Q : Q.reverse(), RED); }
    for (const s of [-1, 1]) { const n = 16, at = (a, r) => { const u = Math.cos(a) * .085 * r, w = Math.sin(a) * .14 * r; return [1.72 + u * Math.cos(.42), .176 - u * Math.sin(.42) + .009, s * .46 + w]; }; for (const [r, c, up] of [[1, WHITE, 0], [.88, NAVY, .003]]) face(Array.from({ length: n }, (_, i) => at(i / n * PI * 2, r)).map(([x, y, z]) => [x, y + up, z]).reverse(), c); }
    // turning vanes: big blue boards from behind the front wheels to the sidepods
    plate([[1.0, .1], [.98, .33], [.66, .4], [.2, .29], [.16, .07]], .47, .015, BLUE); for (const s of [-1, 1]) { const Z = s * (.47 + .0095); for (const [x0, x1, y0, y1, c, e] of [[.36, .72, .17, .28, WHITE, 0], [.4, .68, .2, .25, RED, .002]]) { const P = [[x0, y0], [x1, y0], [x1, y1], [x0, y1]].map(([x, y]) => [x, y, Z + s * e]); face(s > 0 ? P : P.reverse(), c); } }
    // rear wing: a white flap with the stripes along it, between deep blue plates that reach forward past the wheels
    plate([[-1.2, .53], [-1.2, .7], [-1.74, .72], [-1.76, .95], [-2.18, .95], [-2.18, .32], [-1.8, .32], [-1.72, .53]], .5, .018, BLUE);
    { let u = -.12; for (const [w, c] of [[.018, WHITE], [.07, NAVY], [.012, WHITE], [.026, GOLD], [.01, WHITE], [.01, RED], [.094, WHITE]]) { const m = u + w / 2, a = -.42; blade(-2.03 - m * Math.cos(a), .885 - m * Math.sin(a), 0, w, .02, .98, a, c); u += w; } }
    for (const s of [-1, 1]) { b.box(.3, .665, s * .42, .07, .07, .16, BLUE); }
  });
  blade(-1.86, .82, 0, .24, .018, .98, -.12, BLACK); blade(-1.95, .43, 0, .2, .02, .98, -.2, BLACK); b.box(-1.93, .3, 0, .16, .52, .02, BLACK);
  for (const s of [-1, 1]) b.box(.262, .675, s * .42, .006, .05, .14, '#9fb2bd'); rod([.3, .6, .28], [.3, .68, .38], .02, BLACK); // mirrors
  // suspension: the front arms meet the raised nose
  for (const y of [.45, .27]) { rod([1.4, y + .02, .15], [1.22, y - .05, .7]); rod([.86, y + .04, .22], [1.18, y - .05, .7]); } for (const y of [.42, .2]) { rod([-1.4, y, .14], [-1.64, y - .01, .62]); rod([-1.9, y, .1], [-1.68, y - .01, .62]); } rod([1, .5, .22], [1.2, .2, .7], .026); rod([-1.45, .5, .14], [-1.66, .2, .62], .026);
  wheels4(YEL, '#1c1d21', .021); // yellow rims, black spokes
  // markings: the number, and one of the raceway's own sponsors
  shiny(() => {
    const topWord = (t, x, w, h, gap, col) => word(t, w, h, gap, P => face(P.map(([u, v]) => [x - v, topAt(tub, hull, x - v, u) + .009, -u]), col)); topWord('5', 1.52, .125, .17, 0, WHITE);
    for (let i = 0; i < 4; i++) onTop(tub, hull, 1.8 - i * .035, 1.765 - i * .035, -.085, .085, '#f0dfa0'); for (let i = 0; i < 2; i++) onTop(tub, hull, 1.747 - i * .025, 1.722 - i * .025, -.055, .055, RED, .014); onTop(tub, hull, .74, .71, -.15, .15, NAVY, .02); onTop(tub, hull, .7, .69, -.15, .15, GOLD, .02);
    sideWord('BRINDLE', podOut, -.27, .22, .088, .14, .02, WHITE); const covS = (x, y) => sideAt(cover, hull, x, y); sideWord('BRINDLE', covS, -.76, .573, .038, .055, .011, WHITE, .012);
    disc((x, y) => sideAt(box, hull, x, y), -.6, .9, .085, .042, NAVY, .008); disc((x, y) => sideAt(box, hull, x, y), -.6, .9, .05, .014, WHITE, .011);
    for (const s of [-1, 1]) for (const q of ABC[5]) face(q.map(([u, v]) => [-1.3 + s * (u - .5) * .1, .55 + v * .135, s * .5105]), WHITE); for (const s of [-1, 1]) for (const [x0, x1, y0, y1] of [[-2.13, -1.8, .87, .9], [-2.13, -1.8, .74, .82]]) { const P = [[x0, y0, s * .5105], [x1, y0, s * .5105], [x1, y1, s * .5105], [x0, y1, s * .5105]]; face(s > 0 ? P : P.reverse(), WHITE); }
  });
  return { len: F1CAR.len, w: F1CAR.w, h: F1CAR.h, g: b.build() };
})());
//@ SPOT
[[F1K, 4714, 1.5], [FWK, 4715, -.5]].forEach(([k, seed, bay]) => own(seed, () => { // one of each: outside their garages in the middle of the pit lane. Added after every other parked car, so they all keep their numbers
  const ry = PITS.ry + PI / 2, [x, z] = loc(PITS.x, PITS.z, PITS.ry + PI, bay * 6.4 + 8, PITS.d / 2 + 2.6), K = KIND[k]; OBJ('Formula 1 car', x, z, ry, () => { const p = { m: mat4(x, 0, z, ry), c: SHINE[k - 3][0], x, z, ry, k, len: K.len }; p.b = solid(x, z, K.len, K.w, K.h, -1, ry); p.b.owner = p; parked.push(p); }, { car: true });
}));
//@ RULES
// ---------- the Formula 1 cars: whoever is in one can be seen, and there is only ever one of each ----------
const F1S = parked.filter(p => isF1(p.k)), f1 = F1S.map(() => ({ lost: 0, dead: 0 })); let f1T = 0; // where each one is kept, and how long it has been missing or wrecked
const pilotUp = V => { // a helmet and shoulders in the driver's own colour
  if (!isF1(V.k)) return; const o = V === me.car && !me.pas ? me : mates.find(m => m.car === V && !m.pas), col = o && (o === me ? worn : o.col); if (o && V.pilotCol !== col) {
    if (V.pilot) { V.g.remove(V.pilot); V.pilot.geometry.dispose(); } const b = new Batch(); b.geo(new T.SphereGeometry(.125, 18, 12).scale(1.12, 1.05, .95), mat4(-.2, .8, 0), col).geo(new T.SphereGeometry(.128, 18, 4, PI * .62, PI * .76, PI * .42, PI * .17).scale(1.12, 1.05, .95), mat4(-.197, .8, 0), '#14161a').box(-.2, .915, 0, .2, .02, .05, '#f1f0ea').geo(new T.SphereGeometry(.2, 12, 8).scale(.7, .6, 1), mat4(-.22, .57, 0), col);
    V.pilot = new T.Mesh(b.build(), propMat); V.pilotCol = col; V.g.add(V.pilot); }
  if (V.pilot) V.pilot.visible = !!o && !(o === me && (!me.third || me.act));
};
const f1Back = (p, turn) => { // back outside its garage, good as new
  if (!p) return; p.turn = turn; if (!p.gone) return; p.gone = false; hash(p.b); p.o.setMatrixAt(p.i, p.m); p.o.instanceMatrix.needsUpdate = true;
};
const f1Keep = dt => { // run by the host, or by you on your own: if one has been lost in the river, towed away or wrecked and left, it goes back
  if ((f1T += dt) < 1) return; const s = f1T, all = [me, ...mates]; f1T = 0; F1S.forEach((p, n) => {
    const f = f1[n]; if (!p.gone) { f.lost = f.dead = 0; return; } const on = [me.car, me.act?.V, ...mates.map(m => m.car), ...left, ...loose].find(V => V?.k === p.k);
    if (on) { f.lost = 0; const i = left.indexOf(on); f.dead = i >= 0 && on.hp <= 0 && all.every(o => Math.hypot(o.x - on.x, o.z - on.z) > 40) ? f.dead + s : 0; if (f.dead > 10) { left.splice(i, 1); unsolid(on.b); scrap(on); f.dead = 0; } return; }
    if ((f.lost += s) < 5) return; const near5 = o => Math.hypot(o.x - p.x, o.z - p.z) < 5; if (all.some(near5) || [...left, ...loose].some(near5)) return; f.lost = 0; f1Back(p, (p.turn || 0) + 1); if (net.host) tellAll({ back: [n, p.turn] }); say('The ' + SPEC[p.k].n + ' is back at the raceway');
  });
};
