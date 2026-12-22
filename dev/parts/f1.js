//@ MODEL
// ---------- the Formula 1 car: modelled on photographs of the 1996 Ferrari F310 (no sponsors' marks) ----------
const F1K = 8, F1CAR = { len: 4.36, w: 2, h: 1.02, ax: [1.2, -1.66], front: [.84, .16, .325], back: [.79, .2, .33], steer: .42 }; // axles; for each end: how far out the wheel sits, half its width, its radius
KIND.push((() => {
  const b = new Batch(), RED = '#fff', WHITE = '#f1f0ea', BLACK = '#17181b', GOLD = '#c39a4c', YEL = '#f4c21d', DARK = '#0c0d0f'; // pure white takes the car's own paint
  const skin = (B, st, ...a) => loft(B, st[0][0] < st.at(-1)[0] ? st : [...st].reverse(), ...a);
  const smoothed = st => { const S = [], n = st.length; for (let i = 0; i < n - 1; i++) for (let k = 0; k < 4; k++) S.push(st[i].map((v, e) => { const a = (st[i - 1] || st[i])[e], q = st[i + 1][e], d = (st[i + 2] || st[i + 1])[e], t = k / 4; return .5 * (2 * v + (q - a) * t + (2 * a - 5 * v + 4 * q - d) * t * t + (3 * v - a - 3 * q + d) * t * t * t); })); S.push(st[n - 1]); return S; };
  const ringAt = (st, sec, x) => { const S = smoothed(st), up = S[0][0] < S.at(-1)[0] ? 1 : -1; let i = 0; while (i < S.length - 2 && (S[i + 1][0] - x) * up < 0) i++; const t = clamp((x - S[i][0]) / (S[i + 1][0] - S[i][0]), 0, 1); return sec(S[i].map((v, e) => lerp(v, S[i + 1][e], t))); };
  const topAt = (st, sec, x, z) => { const r = ringAt(st, sec, x), a = Math.abs(z); for (let i = r.length - 1; i; i--) if (a <= r[i - 1][0] && a >= r[i][0]) return lerp(r[i][1], r[i - 1][1], (a - r[i][0]) / (r[i - 1][0] - r[i][0] || 1)); return r[0][1]; };
  const sideAt = (st, sec, x, y) => { const r = ringAt(st, sec, x); for (let i = 0; i < r.length - 1; i++) if (y >= r[i][1] && y <= r[i + 1][1]) return lerp(r[i][0], r[i + 1][0], (y - r[i][1]) / (r[i + 1][1] - r[i][1] || 1)); return r[0][0]; };
  const face = (P, col) => { const g = new T.BufferGeometry(), v = []; for (let i = 1; i < P.length - 1; i++) v.push(...P[0], ...P[i], ...P[i + 1]); g.setAttribute('position', new T.Float32BufferAttribute(v, 3)); g.computeVertexNormals(); b.geo(g, null, col); };
  const onTop = (st, sec, x0, x1, z0, z1, col, up = .009) => { const n = Math.max(1, Math.ceil(Math.abs(z1 - z0) / .05)), Y = (x, z) => [x, topAt(st, sec, x, z) + up, z], a = Math.min(x0, x1), c = Math.max(x0, x1), l = Math.min(z0, z1), d = Math.abs(z1 - z0) / n; for (let i = 0; i < n; i++) face([Y(a, l + i * d), Y(a, l + (i + 1) * d), Y(c, l + (i + 1) * d), Y(c, l + i * d)], col); };
  const onSide = (at, x0, x1, y0, y1, col, out = .008) => { for (const s of [-1, 1]) { const P = [[x0, y0], [x1, y0], [x1, y1], [x0, y1]].map(([x, y]) => [x, y, s * (at(x, y) + out)]); face(s > 0 ? P : P.reverse(), col); } };
  const disc = (at, x, y, rx, ry, col, out) => { for (const s of [-1, 1]) { const P = Array.from({ length: 14 }, (_, i) => { const a = i / 14 * PI * 2 * s, X = x + Math.cos(a) * rx, Y = y + Math.sin(a) * ry; return [X, Y, s * (at(X, Y) + out)]; }); face(P, col); } };
  const oval = (x, rx, rz, col, up) => { const n = 20, P = i => { const a = i / n * PI * 2, X = x + Math.cos(a) * rx, Z = Math.sin(a) * rz; return [X, topAt(tub, hull, X, Z) + up, Z]; }; for (let i = 0; i < n / 2; i++) { const a = P(i + n / 4), c = P(i + 1 + n / 4), d = P(n + n / 4 - i - 1), e = P(n + n / 4 - i); face([a, e, d, c].map(q => q), col); } }; // a badge laid over the nose
  const rod = (p, q, t = .022, c = BLACK) => { for (const s of [-1, 1]) { const A = new V3(p[0], p[1], p[2] * s), D = new V3(q[0], q[1], q[2] * s).sub(A), L = D.length(), m = new T.Matrix4().makeRotationFromQuaternion(new T.Quaternion().setFromUnitVectors(new V3(1, 0, 0), D.clone().normalize())); m.setPosition(A.addScaledVector(D, .5)); b.geo(new T.BoxGeometry(L, t * .6, t * 1.4), m, c); } };
  const plate = (pts, z, w, col) => { for (const s of [-1, 1]) { const S = new T.Shape(); pts.forEach(([x, y], i) => i ? S.lineTo(x, y) : S.moveTo(x, y)); b.geo(new T.ExtrudeGeometry(S, { depth: w, bevelEnabled: false }).translate(0, 0, s * z - w / 2), null, col); } };
  const blade = (x, y, z, chord, t, span, tilt, col) => b.geo(new T.BoxGeometry(chord, t, span).rotateZ(tilt), mat4(x, y, z), col);
  const slab = ([, w, yb, ys]) => [[w * .8, yb], [w, yb + .06], [w, lerp(yb, ys, .5)], [w * .98, ys - .07], [w * .8, ys - .012], [w * .4, ys], [0, ys + .006]];
  const off = (s, cz) => ({ geo: (g, m, c) => { const p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, p.getZ(i) + s * cz(p.getX(i))); b.geo(g, m, c); } });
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
  // wheels: fat slicks on gold rims
  const smear = '#' + C(GOLD).clone().lerp(C(DARK).clone(), .5).getHexString();
  for (const [x, [z, h, r], turns] of [[F1CAR.ax[0], F1CAR.front, true], [F1CAR.ax[1], F1CAR.back, false]]) for (const s of [-1, 1]) {
    const part = (f, blur) => { const a = b.p.length; f(); wheelPart(b, a, x, r, blur, turns ? z : 0); }, at = mat4(x, r, s * z), o = s * h, R = r * .63, tube = (pts, c) => b.geo(new T.LatheGeometry(pts.map(([p, q]) => new T.Vector2(p, q)), 28).rotateX(PI / 2), at, c);
    part(() => tube([[R, -h + .02], [r * .9, -h], [r * .975, -h + .025], [r, -h + .07], [r, h - .07], [r * .975, h - .025], [r * .9, h], [R, h - .02]], '#1a1b1e')); part(() => b.geo(new T.CylinderGeometry(R, R, h * 2 - .1, 20).rotateX(PI / 2), at, DARK));
    part(() => { for (const f of [0, PI]) for (let i = 0; i < 5; i++) { const a = f + i * .17, q = [r * .73, r * .84], P = (rad, t) => [x + Math.cos(t) * rad, r + Math.sin(t) * rad, s * (z + h) + s * .003], Q = [P(q[0], a), P(q[1], a), P(q[1], a + .11), P(q[0], a + .11)]; face(s > 0 ? Q : Q.reverse(), '#d9b21f'); } }, '#3a3420'); // the tyre maker's yellow lettering
    part(() => { b.geo(new T.TorusGeometry(R * .96, .014, 6, 28), mat4(x, r, s * z + o * .93), GOLD); b.geo(new T.CylinderGeometry(R * .97, R * .8, .05, 24, 1, true).rotateX(PI / 2 * s), mat4(x, r, s * z + o * .8), GOLD); for (let i = 0; i < 10; i++) b.geo(new T.BoxGeometry(R * .8, .018, .02).translate(R * .52, 0, 0).rotateZ(i * PI / 5 + (i % 2 ? .12 : -.12)), mat4(x, r, s * z + o * .84), GOLD); }, smear); part(() => b.geo(new T.CylinderGeometry(.045, .045, .05, 8).rotateX(PI / 2), mat4(x, r, s * z + o * .86), '#33353a'));
  }
  // markings
  const one = (x, k, put) => { put(x - .5 * k, x + .3 * k, -.13 * k, .13 * k); put(x + .3 * k, x + .5 * k, -.3 * k, .3 * k); put(x - .5 * k, x - .3 * k, .13 * k, .34 * k); }; one(1.34, .24, (x0, x1, z0, z1) => onTop(tub, hull, x0, x1, z0, z1, WHITE));
  oval(.99, .1, .15, WHITE, .008); oval(.99, .088, .135, YEL, .011); oval(.99, .04, .07, '#d8321e', .014); onTop(tub, hull, .56, .66, -.17, .17, WHITE); for (let i = -3; i <= 3; i++) onTop(tub, hull, .575, .645, i * .045 - .011, i * .045 + .011, BLACK, .013); onTop(tub, hull, 1.66, 1.71, -.075, .075, '#24449a'); for (const [i, c] of ['#1e8a46', WHITE, '#d8321e'].entries()) onTop(tub, hull, 1.78, 1.82, -.05 + i * .033, -.017 + i * .033, c);
  const tubS = (x, y) => sideAt(tub, hull, x, y), covS = (x, y) => sideAt(cover, hull, x, y); disc(tubS, .62, .4, .055, .075, YEL, .008); disc(tubS, .62, .4, .022, .045, DARK, .012);
  for (let i = 0; i < 8; i++) onSide(covS, -.72 - i * .062, -.688 - i * .062, .55 - i * .011, .68 - i * .017, WHITE, .012);
  disc(podOut, .06, .33, .125, .145, WHITE, .006); disc(podOut, .06, .33, .11, .13, YEL, .01); disc(podOut, .06, .33, .05, .06, '#d8321e', .014); onSide(podOut, -.68, -.24, .22, .3, '#24449a', .01); for (let i = 0; i < 6; i++) onSide(podOut, -.63 + i * .064, -.59 + i * .064, .24, .28, WHITE, .014); onSide(podOut, -.56, -.34, .38, .405, WHITE, .01);
  for (const s of [-1, 1]) { const Z = s * .513, d = s; for (const [x0, x1, y0, y1] of [[-1.915, -1.885, .48, .68], [-1.95, -1.85, .455, .485], [-1.9 + (d > 0 ? -.065 : 0), -1.9 + (d > 0 ? 0 : .065), .63, .68]]) { const P = [[x0, y0, Z], [x1, y0, Z], [x1, y1, Z], [x0, y1, Z]]; face(s > 0 ? P : P.reverse(), WHITE); } b.box(-1.93, .8, s * .512, .34, .08, .006, WHITE).box(-1.93, .82, s * .516, .2, .04, .004, '#d8321e'); }
  return { len: F1CAR.len, w: F1CAR.w, h: F1CAR.h, g: b.build() };
})());
//@ SPOT
own(4714, () => { // the one and only: outside the open garage in the middle of the pit lane. Added after every other parked car, so they all keep their numbers
  const ry = PITS.ry + PI / 2, [x, z] = loc(PITS.x, PITS.z, PITS.ry + PI, 1.5 * 6.4 + 8, PITS.d / 2 + 2.6), K = KIND[F1K]; OBJ('Formula 1 car', x, z, ry, () => { const p = { m: mat4(x, 0, z, ry), c: SHINE[F1K - 3][0], x, z, ry, k: F1K, len: K.len }; p.b = solid(x, z, K.len, K.w, K.h, -1, ry); p.b.owner = p; parked.push(p); }, { car: true });
});
//@ RULES
// ---------- the Formula 1 car: whoever is in it can be seen, and there is only ever one ----------
const F1P = parked.find(p => p.k === F1K), f1 = { lost: 0, dead: 0, t: 0 };
const pilotUp = V => { // a helmet and shoulders in the driver's own colour
  if (V.k !== F1K) return; const o = V === me.car && !me.pas ? me : mates.find(m => m.car === V && !m.pas), col = o && (o === me ? worn : o.col); if (o && V.pilotCol !== col) {
    if (V.pilot) { V.g.remove(V.pilot); V.pilot.geometry.dispose(); } const b = new Batch(); b.geo(new T.SphereGeometry(.125, 18, 12).scale(1.12, 1.05, .95), mat4(-.2, .8, 0), col).geo(new T.SphereGeometry(.128, 18, 4, PI * .62, PI * .76, PI * .42, PI * .17).scale(1.12, 1.05, .95), mat4(-.197, .8, 0), '#14161a').box(-.2, .915, 0, .2, .02, .05, '#f1f0ea').geo(new T.SphereGeometry(.2, 12, 8).scale(.7, .6, 1), mat4(-.22, .57, 0), col);
    V.pilot = new T.Mesh(b.build(), propMat); V.pilotCol = col; V.g.add(V.pilot); }
  if (V.pilot) V.pilot.visible = !!o && !(o === me && (!me.third || me.act));
};
const f1Back = turn => { // back outside its garage, good as new
  const p = F1P; if (!p) return; p.turn = turn; if (!p.gone) return; p.gone = false; hash(p.b); p.o.setMatrixAt(p.i, p.m); p.o.instanceMatrix.needsUpdate = true;
};
const f1Keep = dt => { // run by the host, or by you on your own: if it has been lost in the river, towed away or wrecked and left, it goes back
  if (!F1P?.gone || (f1.t += dt) < 1) return; const s = f1.t; f1.t = 0; const all = [me, ...mates], on = [me.car, me.act?.V, ...mates.map(m => m.car), ...left, ...loose].find(V => V?.k === F1K);
  if (on) { f1.lost = 0; const i = left.indexOf(on); f1.dead = i >= 0 && on.hp <= 0 && all.every(o => Math.hypot(o.x - on.x, o.z - on.z) > 40) ? f1.dead + s : 0; if (f1.dead > 10) { left.splice(i, 1); unsolid(on.b); scrap(on); f1.dead = 0; } return; }
  if ((f1.lost += s) < 5) return; const near5 = o => Math.hypot(o.x - F1P.x, o.z - F1P.z) < 5; if (all.some(near5) || [...left, ...loose].some(near5)) return; f1.lost = 0; f1Back((F1P.turn || 0) + 1); if (net.host) tellAll({ back: F1P.turn }); say('The Formula 1 car is back at the raceway');
};
