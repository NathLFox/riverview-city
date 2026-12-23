//@ MODEL
// ---------- the everyday cars of 1996: a Ford Escort, Ford Fiesta, Vauxhall Vectra and Vauxhall Astra, modelled on photographs, no makers' badges ----------
const FAMILY = [0, 10, 11, 12], isCar = k => k === 0 || k >= 10 && k < 13, sporty = k => k > 2 && k < 10; // which kinds of vehicle they are; the supercars, hypercars and racing cars
const family = ({ len, body, belt, roof, ax, r = .3, trim, doors, paint, more }) => {
  const b = new Batch(), GLASS = '#18232b', BLACK = '#1b1d20', GREY = '#3b3f44', w = Math.max(...body.map(s => s[1])), L = len / 2;
  const sec = ([, w, yb, ys, yc]) => [[w * .9, yb], [w * .99, lerp(yb, ys, .22)], [w, lerp(yb, ys, .6)], [w * .97, lerp(yb, ys, .9)], [w * .88, ys], [w * .5, lerp(ys, yc, .75)], [0, yc]];
  // paint: patches of another colour cut exactly into the skin, each a box in x, y and distance from the middle
  const lay = (tris, col, patches) => { for (const t of tris) { let bits = [t]; for (const [c, lo, hi] of patches) { const next = []; for (const bit of bits) { let p = bit; const v = (o, a) => a === 2 ? Math.abs(o[2]) : o[a], out = []; if ([0, 1, 2].some(a => p.every(o => v(o, a) <= lo[a] + 1e-6) || p.every(o => v(o, a) >= hi[a] - 1e-6))) { next.push(bit); continue; }
    for (let a = 0; a < 3 && p.length > 2; a++) for (const [lim, d] of [[lo[a], 1], [hi[a], -1]]) { const yes = [], no = []; p.forEach((o, i) => { const e = p[(i + 1) % p.length], u = (v(o, a) - lim) * d, w = (v(e, a) - lim) * d; (u >= 0 ? yes : no).push(o); if (u >= 0 !== w >= 0) { const m = o.map((k, j) => lerp(k, e[j], u / (u - w))); yes.push(m); no.push(m); } }); if (no.length > 2) out.push(no); p = yes; if (p.length < 3) break; }
    next.push(...out); if (p.length > 2) put(p, c); } bits = next; } for (const p of bits) put(p, col); } };
  const put = (p, col) => { const k = C(col); for (let i = 1; i < p.length - 1; i++) for (const o of [p[0], p[i], p[i + 1]]) { b.p.push(o[0], o[1], o[2]); b.n.push(o[3], o[4], o[5]); b.c.push(k.r, k.g, k.b); b.u.push(0, 0); } };
  const soft = (st, f, col, patches = []) => { // a smooth skin through cross-sections, with flat ends
    const rings = st.map(s => { const h = f(s); return [...h, ...h.slice(0, -1).reverse().map(([z, y]) => [-z, y])].map(([z, y]) => [s[0], y, z]); }), m = rings[0].length, I = []; for (let i = 0; i < rings.length - 1; i++) for (let j = 0; j < m - 1; j++) { const a = i * m + j, c = a + m; I.push(a, c, c + 1, a, c + 1, a + 1); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(rings.flat(2), 3)); g.setIndex(I); g.computeVertexNormals(); const G = g.toNonIndexed(), P = G.attributes.position.array, N = G.attributes.normal.array, tris = []; for (let i = 0; i < P.length; i += 9) tris.push([0, 3, 6].map(k => [P[i + k], P[i + k + 1], P[i + k + 2], N[i + k], N[i + k + 1], N[i + k + 2]]));
    for (const [r, d] of [[rings[0], -1], [rings.at(-1), 1]]) for (let j = 1; j < m - 1; j++) tris.push([r[0], ...(d < 0 ? [r[j], r[j + 1]] : [r[j + 1], r[j]])].map(o => [...o, d, 0, 0])); lay(tris, col, patches);
  };
  const poly = (P, out, col, up = 0) => { const V = P.map(p => new V3(...p)), n = new V3().crossVectors(V[1].clone().sub(V[0]), V[2].clone().sub(V[0])).normalize(); if (n.dot(new V3(...out)) < 0) { V.reverse(); n.negate(); } for (const v of V) v.addScaledVector(n, up); const g = new T.BufferGeometry(), q = []; for (let i = 1; i < V.length - 1; i++) q.push(...V[0].toArray(), ...V[i].toArray(), ...V[i + 1].toArray()); g.setAttribute('position', new T.Float32BufferAttribute(q, 3)); g.computeVertexNormals(); b.geo(g, null, col); };
  const both = f => { f(-1); f(1); }, on = (x, y, z, W, H, D, col, turn = 0) => both(s => b.box(x, y, s * z, W, H, D, col, -s * turn)); // turn: how far a lamp wraps round the corner
  soft(body, sec, '#fff', [...paint(L).map(([col, x0, x1, y0, y1, z0 = 0, z1 = 9]) => [col, [x0, y0, z0], [x1, y1, z1]]), ...[...new Set(doors.flatMap(([f, e], i) => i ? [e] : [f, e - .02]))].map(x => [BLACK, [x - .006, .3, .5], [x + .006, belt - .03, 9]])]);
  // the cabin: pillars and roof in the car's colour, with the glass laid on
  const { r0, f0, r1, f1, wb, wt, top } = roof, X = (t, front) => front ? lerp(f0, f1, t) : lerp(r0, r1, t), Z = y => lerp(wb, wt, (y - belt) / (top - belt)), up = [0, 1, 0], c = .16;
  both(s => poly([[r0, belt, s * wb], [f0, belt, s * wb], [f1, top, s * wt], [r1, top, s * wt]], [0, 0, s], '#fff')); poly([[f0, belt, -wb], [f0, belt, wb], [f1, top, wt], [f1, top, -wt]], [1, .3, 0], '#fff'); poly([[r0, belt, -wb], [r0, belt, wb], [r1, top, wt], [r1, top, -wt]], [-1, .3, 0], '#fff');
  { const O = [[r1, wt], [f1, wt], [f1, -wt], [r1, -wt]], N = [[r1 + c, wt - c], [f1 - c, wt - c], [f1 - c, c - wt], [r1 + c, c - wt]], y = top + .03; for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; poly([[O[i][0], top, O[i][1]], [O[j][0], top, O[j][1]], [N[j][0], y, N[j][1]], [N[i][0], y, N[i][1]]], up, '#fff'); } poly(N.map(([x, z]) => [x, y, z]), up, '#fff'); }
  const screen = (front, t0, t1, m, col = GLASS, out = .012) => poly([[t0, -1], [t0, 1], [t1, 1], [t1, -1]].map(([t, s]) => [X(t, front), lerp(belt, top, t), s * (lerp(wb, wt, t) - m)]), [front ? 1 : -1, .3, 0], col, out);
  const pane = (P, col = GLASS, out = .012) => both(s => poly(P.map(([x, y]) => [x, y, s * Z(y)]), [0, 0, s], col, out)); // a side window: its corners along the car and up
  // bumpers, plates, rubbing strips, door lines, handles and mirrors
  const bump = (x0, x1, y0, y1, grow, col) => { const at = x => { let i = 0; while (i < body.length - 2 && body[i + 1][0] < x) i++; const p = body[i], q = body[i + 1]; return lerp(p[1], q[1], clamp((x - p[0]) / (q[0] - p[0]), 0, 1)); }, n = 3, end = x1 > 0 ? 1 : 0, st = []; for (let i = 0; i <= n; i++) { const x = lerp(x0, x1, i / n); st.push([x + (end ? i / n : -(1 - i / n)) * .035, at(x) + grow, y0, y1]); } soft(st, ([, w, a, e]) => [[w * .94, a], [w, lerp(a, e, .3)], [w, lerp(a, e, .85)], [w * .96, e], [0, e]], col); };
  bump(L - .4, L - .02, .2, trim.front, .012, trim.bumper || '#fff'); bump(-L + .02, -L + .4, .22, trim.back, .012, trim.bumper || '#fff');
  b.box(L + .015, trim.plate[0], 0, .02, .11, .5, '#eceae2').box(-L - .015, trim.plate[1], 0, .03, .11, .5, '#eeb81c').box(0, .17, 0, len - .7, .06, w * 1.7, BLACK);
  if (trim.strip) on((ax[0] + ax[1]) / 2, trim.strip, w - .008, ax[1] - ax[0] - .74, .05, .03, trim.stripCol || GREY);
  for (const [, e] of doors) on(e + .17, belt - .16, w - .016, .15, .045, .05, trim.handle || BLACK);
  on(f0 - .2, belt + .02, wb + .075, .09, .1, .15, trim.mirror || BLACK);
  for (const x of ax) both(s => { const P = []; for (let i = 0; i <= 10; i++) { const a = lerp(-.12, PI + .12, i / 10); P.push([x + Math.cos(a) * (r + .065), r + Math.sin(a) * (r + .065), s * (w + .004)]); } poly(P, [0, 0, s], '#0d0e10'); }); hollow(b, ax[1], r, r + .06, w - .115, .19); wheels(b, ax, w - .115, r);
  more({ b, L, w, on, both, poly, pane, screen, GLASS, BLACK, GREY, belt, top, Z, X });
  return { len, w: w * 2, h: top + .03, g: b.build(), doors: doors.map(([f, e, gf]) => ({ f, b: e, y0: .3, belt, top: top - .03, gf, up: false })) };
};
const LENS = '#dfe7ea', AMBER = '#d9781c', TAIL = '#a3161a';
KIND[0] = family({ len: 4.14, belt: .9, ax: [-1.255, 1.27], // Escort: soft and rounded, a slim oval grille, painted bumpers and a sloping tailgate over a small bustle
  body: [[-2.07, .7, .3, .74, .77], [-2.0, .79, .22, .87, .9], [-1.7, .835, .2, .9, .94], [-1.2, .845, .19, .9, .92], [.2, .845, .18, .89, .91], [.95, .84, .18, .87, .92], [1.4, .83, .19, .81, .88], [1.8, .79, .2, .69, .76], [1.99, .71, .22, .58, .645], [2.07, .58, .27, .5, .53]],
  roof: { r0: -1.78, f0: 1.0, r1: -1.02, f1: .2, wb: .765, wt: .6, top: 1.36 }, trim: { front: .5, back: .56, plate: [.3, .63], strip: .5 }, doors: [[.82, -.3, .52], [-.34, -1.22, -.38]],
  paint: L => [[LENS, L - .3, L + 1, .53, .64, .33], [AMBER, L - .39, L - .32, .57, .64, .5], [TAIL, -L - 1, -L + .3, .61, .77, .37]],
  more: ({ b, L, pane, screen, BLACK }) => {
    screen(true, .06, .95, .07); screen(false, .1, .93, .09); pane([[.72, .94], [.17, 1.32], [-.27, 1.32], [-.27, .94]]); pane([[-.35, .94], [-.35, 1.32], [-.88, 1.32], [-1.2, 1.1], [-1.22, .94]]); pane([[-1.29, .94], [-1.27, 1.08], [-1.02, 1.27], [-1.38, .94]]);
 b.box(L - .055, .575, 0, .05, .055, .56, BLACK).box(L - .05, .635, 0, .05, .012, .62, '#c9ced2').box(L + .012, .43, 0, .03, .04, .9, BLACK); // lamps, the oval grille and the slot below
 b.box(-L + .02, .76, 0, .03, .03, .56, BLACK);
  } });
KIND.push(
  family({ len: 3.76, belt: .88, ax: [-1.306, 1.14], r: .285, // Fiesta: small and upright, with big square lamps, plain grey bumpers and tall tail lamps
    body: [[-1.88, .72, .3, .83, .86], [-1.82, .775, .22, .88, .9], [-1.5, .8, .2, .885, .91], [-1, .805, .19, .88, .9], [.3, .805, .18, .87, .89], [.95, .8, .18, .85, .9], [1.3, .79, .19, .8, .86], [1.65, .765, .2, .72, .77], [1.82, .71, .24, .67, .7], [1.88, .66, .28, .6, .62]],
    roof: { r0: -1.74, f0: .98, r1: -1.32, f1: .24, wb: .73, wt: .58, top: 1.33 }, trim: { bumper: '#3f4348', front: .5, back: .52, plate: [.34, .62] }, doors: [[.8, -.3, .52], [-.34, -1.18, -.38]],
    paint: L => [[LENS, L - .3, L + 1, .505, .645, .35, .69], ['#e6cfa8', L - .24, L + 1, .505, .645, .69], ['#e9e2d2', -L - 1, -L + .19, .59, .64, .54], [TAIL, -L - 1, -L + .19, .53, .82, .54]],
    more: ({ b, L, on, pane, screen, BLACK }) => {
      screen(true, .06, .95, .06); screen(false, .1, .92, .07); pane([[.72, .92], [.2, 1.295], [-.27, 1.295], [-.27, .92]]); pane([[-.35, .92], [-.35, 1.295], [-1.0, 1.295], [-1.17, 1.05], [-1.2, .92]]);
       b.box(L + .005, .52, 0, .03, .04, .68, BLACK); // lamps, and a thin slot for a grille
       b.box(-L - .003, .6, 0, .02, .15, .62, '#26292d'); on(.1, .58, .797, 1.62, .02, .02, '#26292d');
    } }),
  family({ len: 4.48, belt: .92, ax: [-1.277, 1.36], r: .31, // Vectra: long and sleek, a short boot, painted bumpers, a V in the grille and mirrors that flow out of the bonnet
    body: [[-2.24, .7, .32, .82, .86], [-2.16, .79, .24, .93, .96], [-1.75, .845, .2, .95, .99], [-1.2, .855, .19, .93, .95], [.2, .855, .18, .91, .93], [.95, .85, .18, .89, .94], [1.45, .84, .19, .82, .89], [1.9, .8, .2, .7, .77], [2.14, .71, .23, .59, .64], [2.24, .56, .28, .51, .54]],
    roof: { r0: -1.74, f0: 1.12, r1: -.92, f1: .2, wb: .775, wt: .59, top: 1.385 }, trim: { front: .48, back: .55, plate: [.29, .68], strip: .52, handle: '#fff', mirror: '#fff' }, doors: [[.86, -.28, .54], [-.32, -1.2, -.36]],
    paint: L => [[LENS, L - .34, L + 1, .53, .65, .3], [AMBER, L - .43, L - .36, .56, .65, .5], ['#ece6dc', -L - 1, -L + .3, .71, .765, .42], [TAIL, -L - 1, -L + .36, .6, .835, .42]],
    more: ({ b, L, both, poly, pane, screen, BLACK, GREY }) => {
      screen(true, .06, .95, .07); screen(false, .14, .93, .09); pane([[.8, .965], [.18, 1.345], [-.25, 1.345], [-.25, .965]]); pane([[-.33, .965], [-.33, 1.345], [-.8, 1.345], [-.88, .965]]); pane([[-.95, .965], [-.87, 1.33], [-1.08, 1.24], [-1.34, 1.03], [-1.38, .965]]);
       b.box(L - .04, .53, 0, .06, .07, .46, BLACK).box(L + .012, .415, 0, .03, .035, .8, BLACK); both(s => poly([[L - .005, .6, s * .075], [L - .005, .6, s * .04], [L - .005, .53, 0], [L - .005, .53, s * .02]], [1, 0, 0], '#cfd4d8', .003)); // the V
      both(s => poly([[1.5, .86, s * .6], [.9, .95, s * .83], [.86, .95, s * .7]], [0, 1, 0], '#fff', .012)); // the sweep from bonnet to mirror
       b.box(-L + .02, .55, 0, .1, .055, 1.36, GREY).box(-L - .01, .8, 0, .05, .035, .66, '#fff');
    } }),
  family({ len: 4.06, belt: .9, ax: [-1.31, 1.205], // Astra: a clean wedge, dark bumpers, a dark band between the tail lamps and a small lip over the rear window
    body: [[-2.03, .73, .3, .82, .86], [-1.95, .8, .22, .9, .93], [-1.6, .835, .2, .91, .94], [-1.1, .845, .19, .9, .92], [.2, .845, .18, .88, .9], [.95, .84, .18, .85, .9], [1.35, .83, .19, .79, .86], [1.75, .8, .2, .7, .755], [1.95, .74, .24, .63, .67], [2.03, .67, .28, .56, .585]],
    roof: { r0: -1.86, f0: 1.02, r1: -1.24, f1: .2, wb: .765, wt: .6, top: 1.365 }, trim: { bumper: '#33373c', front: .5, back: .55, plate: [.32, .66], strip: .54 }, doors: [[.84, -.3, .54], [-.34, -1.2, -.38]],
    paint: L => [[LENS, L - .3, L + 1, .505, .63, .3, .68], ['#e6cfa8', L - .3, L + 1, .505, .63, .68], [TAIL, -L - 1, -L + .27, .6, .785, .47]],
    more: ({ b, L, both, poly, pane, screen, BLACK }) => {
      screen(true, .06, .95, .06); screen(false, .1, .9, .08); pane([[.74, .94], [.18, 1.325], [-.27, 1.325], [-.27, .94]]); pane([[-.35, .94], [-.35, 1.325], [-.9, 1.325], [-1.0, .94]]); pane([[-1.07, .94], [-.98, 1.32], [-1.16, 1.3], [-1.56, .94]]);
       b.box(L - .02, .525, 0, .05, .085, .5, BLACK).box(L + .02, .44, 0, .03, .03, .8, '#17191c'); both(s => poly([[L + .008, .61, s * .07], [L + .008, .61, s * .035], [L + .008, .53, 0], [L + .008, .53, s * .018]], [1, 0, 0], '#cfd4d8', .003));
       b.box(-L + .005, .63, 0, .05, .14, 1.0, '#26292d').box(-1.27, 1.35, 0, .16, .035, 1.16, '#26292d');
    } }));
//@ EVEN
// ---------- which everyday car is which: every four in a row are one of each, in a shuffled order, so they are equally common in every street ----------
const mixed = n => { const l = []; while (l.length < n) { const q = [...FAMILY]; for (let i = 3; i; i--) { const j = R() * (i + 1) | 0; [q[i], q[j]] = [q[j], q[i]]; } l.push(...q); } return l; };
own(4716, () => { const l = parked.filter(p => p.k === 0), m = mixed(l.length); l.forEach((p, i) => { const K = KIND[p.k = m[i]]; p.len = K.len; p.b.w = K.len / 2; p.b.d = K.w / 2; p.b.y1 = K.h; }); });
//@ TRAFFIC
own(4717, () => { const l = cars.filter(c => c.k === 0), m = mixed(l.length), n = {}; l.forEach((c, i) => { c.k = m[i]; c.len = KIND[c.k].len; }); for (const c of cars) { n[c.k] ??= 0; c.i = n[c.k]++; } });
