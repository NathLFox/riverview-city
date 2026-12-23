//@ MODEL
// ---------- the vans: a Ford Transit (with the "smiley" nose it had from 1994) and a Vauxhall Combo B, modelled on photographs, no makers' badges ----------
const VAN2 = 13, isVan = k => k === 1 || k === VAN2;
const van = ({ len, st, bumpers, ax, r, arch, patches: P0, lamps, door, more }) => {
  const b = new Batch(), L = len / 2, w = Math.max(...st.map(s => s[1])), both = f => { f(-1); f(1); }, BLACK = '#1b1d20', GASKET = '#0e0f11', patches = [];
  // the skin: x, half width, underside, top, half width at the top, how rounded the top edge is
  const ring = ([x, w, yb, yt, wt, r]) => { const h = [[w * .9, yb], [w * .985, lerp(yb, yt, .1)], [w, lerp(yb, yt, .28)], [w, lerp(yb, yt, .5)], [lerp(w, wt + r * .12, .55), lerp(yb, yt - r, .78)], [wt + r * .12, yt - r], [wt - r * .22, yt - r * .28], [wt - r, yt], [wt * .45, yt + .018], [0, yt + .022]]; return [...h, ...h.slice(0, -1).reverse().map(([z, y]) => [-z, y])].map(([z, y]) => [x, y, z]); };
  const S = []; for (let i = 0; i < st.length - 1; i++) { const n = Math.max(1, Math.round((st[i + 1][0] - st[i][0]) / .45)); for (let k = 0; k < n; k++) S.push(st[i].map((v, e) => lerp(v, st[i + 1][e], k / n))); } S.push(st.at(-1));
  const rings = S.map(ring), m = rings[0].length, I = []; for (let i = 0; i < rings.length - 1; i++) for (let j = 0; j < m - 1; j++) { const a = i * m + j, c = a + m; I.push(a, c, c + 1, a, c + 1, a + 1); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(rings.flat(2), 3)); g.setIndex(I); g.computeVertexNormals(); const G = g.toNonIndexed(), Q = G.attributes.position.array, N = G.attributes.normal.array, tris = []; for (let i = 0; i < Q.length; i += 9) tris.push([0, 3, 6].map(k => [Q[i + k], Q[i + k + 1], Q[i + k + 2], N[i + k], N[i + k + 1], N[i + k + 2]]));
  for (const [R, d] of [[rings[0], -1], [rings.at(-1), 1]]) for (let j = 1; j < m - 1; j++) tris.push([R[0], ...(d < 0 ? [R[j], R[j + 1]] : [R[j + 1], R[j]])].map(o => [...o, d, 0, 0]));
  // paint: shapes cut exactly into the skin; the first in the list wins
  const area = (col, pts, u, v, more) => { let A = 0; pts.forEach((p, i) => { const q = pts[(i + 1) % pts.length]; A += p[0] * q[1] - q[0] * p[1]; }); if (A < 0) pts = [...pts].reverse(); patches.push([col, [...pts.map((p, i) => { const q = pts[(i + 1) % pts.length], a = -(q[1] - p[1]), c = q[0] - p[0], n = [0, 0, 0]; n[u] = a; n[v] = c; return [n, a * p[0] + c * p[1]]; }), ...more]]); };
  const rect = (a, e, y0, y1, c = 0) => { const [p, q] = a < e ? [a, e] : [e, a]; return c ? [[p + c, y0], [q - c, y0], [q, y0 + c], [q, y1 - c], [q - c, y1], [p + c, y1], [p, y1 - c], [p, y0 + c]] : [[p, y0], [q, y0], [q, y1], [p, y1]]; };
  const kit = { side: (s, col, pts) => area(col, pts, 0, 1, [[[0, 0, s], .5]]), end: (d, col, pts, x) => area(col, pts, 2, 1, [[[d, 0, 0], x]]), top: (col, pts, y) => area(col, pts, 0, 2, [[[0, 1, 0], y]]), rect, both, L, w, BLACK, GASKET, GLASS: '#22303a' };
  P0(kit);
  const put = (p, col) => { const k = C(col); for (let i = 1; i < p.length - 1; i++) for (const o of [p[0], p[i], p[i + 1]]) { b.p.push(o[0], o[1], o[2]); b.n.push(o[3], o[4], o[5]); b.c.push(k.r, k.g, k.b); b.u.push(0, 0); } }, val = (o, [n, d]) => o[0] * n[0] + o[1] * n[1] + o[2] * n[2] - d;
  for (const t of tris) { let bits = [t]; for (const [c, cut] of patches) { const next = []; for (const bit of bits) { if (cut.some(q => bit.every(o => val(o, q) <= 1e-6))) { next.push(bit); continue; } let p = bit; for (const q of cut) { if (p.every(o => val(o, q) >= -1e-6)) continue; const yes = [], no = []; p.forEach((o, i) => { const e = p[(i + 1) % p.length], a = val(o, q), z = val(e, q); (a >= 0 ? yes : no).push(o); if (a >= 0 !== z >= 0) { const f = o.map((k, j) => lerp(k, e[j], a / (a - z))); yes.push(f); no.push(f); } }); if (no.length > 2) next.push(no); p = yes; if (p.length < 3) break; } if (p.length > 2) put(p, c); } bits = next; } for (const p of bits) put(p, '#fff'); }
  // bumpers: a strip that wraps round the corners
  for (const [d, x0, x1, y0, y1, W, cx, cz, bow, col] of bumpers) {
    const h = [[x0, W]]; for (let i = 0; i <= 5; i++) { const a = i / 5 * PI / 2; h.push([x1 - bow - cx + Math.sin(a) * cx, W - cz + Math.cos(a) * cz]); } h.push([x1 - bow * .25, (W - cz) * .5], [x1, 0]); const o = [...h, ...h.slice(0, -1).reverse().map(([x, z]) => [x, -z])];
    const quad = (A, B, y, Y, n0, n1, i0, i1) => { const q = [[d * A[0], y, A[1], ...n0], [d * B[0], y, B[1], ...n1], [d * (B[0] - i1), Y, B[1], ...n1], [d * (A[0] - i0), Y, A[1], ...n0]]; put(d > 0 ? q : q.reverse(), col); };
    const nor = o.map((p, i) => { const a = o[Math.max(0, i - 1)], e = o[Math.min(o.length - 1, i + 1)], x = a[1] - e[1], z = e[0] - a[0], l = Math.hypot(x, z) || 1; return [d * x / l, 0, z / l]; });
    for (let i = 0; i < o.length - 1; i++) quad(o[i], o[i + 1], y0, y1, nor[i], nor[i + 1], 0, 0); const cap = (y, up) => { const q = o.map(([x, z]) => [d * x, y, z, 0, up, 0]); put(d * up > 0 ? q : q.reverse(), col); }; cap(y1, 1); cap(y0, -1);
  }
  b.box(0, .2, 0, len - .5, .2, w * 1.7, BLACK);
  for (const x of ax) both(s => { const c = [x, r, s * (w + .006), 0, 0, s]; for (const [R, col, out] of [[r + .1, arch, 0], [r + .055, '#0b0c0e', .003]]) for (let i = 0; i < 12; i++) { const at = k => { const a = lerp(-.12, PI + .12, k / 12); return [x + Math.cos(a) * R, r + Math.sin(a) * R, s * (w + .006 + out), 0, 0, s]; }, q = [[c[0], c[1], s * (w + .006 + out), 0, 0, s], at(i), at(i + 1)]; put(s > 0 ? q : q.reverse(), col); } });
  hollow(b, ax[1], r, r + .05, w - .115, .3); wheels(b, ax, w - .115, r); more({ ...kit, b });
  const [front, back] = [0, 1].map(i => { const l = new Batch(); both(s => lamps[i](l, s)); return l.build(); });
  return { len, w: w * 2, h: Math.max(...st.map(s => s[3])) + .02, g: b.build(), lamps: [front, back], doors: [door] };
};
KIND[1] = van({ len: 5, ax: [-1.5, 1.6], r: .335, arch: '#0b0c0e', // Transit: one long wedge from bumper to roof, a small smiling oval grille between tall lamps with amber corners
  st: [[-2.47, .925, .42, 2.11, .8, .12], [-2.42, .95, .4, 2.16, .84, .14], [-1.2, .96, .38, 2.18, .85, .15], [.7, .96, .38, 2.17, .85, .15], [1.0, .96, .37, 2.08, .84, .13], [1.86, .955, .36, 1.22, .87, .08], [2.2, .94, .36, 1.045, .865, .08], [2.35, .905, .36, .965, .83, .08], [2.43, .83, .37, .9, .76, .06], [2.465, .72, .38, .85, .67, .04]],
  bumpers: [[1, 2.04, 2.5, .28, .63, .965, .3, .36, .05, '#33373c'], [-1, 1.96, 2.5, .36, .56, .965, .06, .08, .01, '#3a3e43']],
  patches: ({ side, end, top, rect, both, GLASS, GASKET, BLACK }) => {
    top(GLASS, [[1.05, -.7], [1.05, .7], [1.8, .8], [1.8, -.8]], 1); top(GASKET, [[1.0, -.75], [1.0, .75], [1.9, .85], [1.9, -.85]], 1); // windscreen
    end(1, '#33373c', rect(-1, 1, .2, .625), 2.02); // the grille: slats, then its oval, lower in the middle
    for (const y of [.725, .755, .785]) end(1, '#3a3e43', rect(-.29, .29, y, y + .01), 2.3); end(1, BLACK, [[-.3, .815], [.3, .815], [.355, .795], [.36, .765], [.31, .72], [.18, .69], [-.18, .69], [-.31, .72], [-.36, .765], [-.355, .795]], 2.3);
    both(s => { const lamp = (col, P, x) => end(1, col, P.map(([z, y]) => [z * s, y]), x); lamp('#b9c6cc', [[.43, .7], [.775, .685], [.775, .895], [.62, .89], [.5, .85], [.43, .79]], 2.1); lamp('#d9781c', [[.79, .685], [.99, .69], [.99, .88], [.79, .895]], 2.23); lamp(GASKET, [[.415, .687], [.99, .672], [.99, .893], [.79, .91], [.61, .905], [.49, .864], [.415, .8]], 2.215); });
    both(s => { side(s, GLASS, [[1.52, 1.24], [.44, 1.24], [.44, 1.93], [.5, 1.97], [1.02, 1.97]]); side(s, GASKET, [[1.62, 1.2], [.4, 1.2], [.4, 2.0], [1.06, 2.0]]); // cab windows, door lines, side repeaters
      for (const x of [.34, 1.18]) side(s, BLACK, rect(x - .006, x + .006, .42, x < 1 ? 2.02 : 1.2)); side(s, '#d9781c', rect(1.98, 2.04, .93, .965)); });
    side(-1, BLACK, rect(-.86, -.848, .42, 2.0)); side(-1, '#55595e', rect(-2.1, -.86, 1.13, 1.155)); // the sliding door and its rail, on the pavement side
    both(s => { end(-1, GLASS, rect(s * .1, s * .68, 1.3, 1.9, .06), 2.3); end(-1, GASKET, rect(s * .07, s * .71, 1.27, 1.93, .07), 2.3); for (const [c, y0, y1] of [['#a3161a', .8, .93], ['#e4e0d8', .945, 1.02], ['#a3161a', 1.035, 1.09], ['#d9781c', 1.105, 1.22]]) end(-1, c, rect(s * .8, s * .99, y0, y1), 2.36); end(-1, GASKET, rect(s * .785, s * .99, .785, 1.235), 2.35); });
    end(-1, BLACK, rect(-.006, .006, .56, 2.08), 2.3);
  },
  lamps: [(l, s) => l.box(2.44, .72, s * .6, .04, .11, .22, '#fff', -s * .3), (l, s) => l.box(-2.475, .81, s * .87, .03, .11, .1, '#ff2018')], door: { f: 1.18, b: .34, y0: .42, belt: 1.2, top: 2, gf: 1.1, up: false },
  more: ({ b, both, BLACK }) => { b.box(2.51, .42, 0, .02, .11, .52, '#eceae2').box(-2.485, .66, -.36, .02, .11, .5, '#eeb81c').box(-2.485, 1.05, .1, .03, .14, .04, BLACK); both(s => { b.box(1.5, 1.24, s * 1.06, .1, .24, .15, BLACK).box(1.53, 1.24, s * .97, .06, .05, .14, BLACK).box(.46, 1.05, s * .962, .05, .13, .03, BLACK); }); b.box(-.76, 1.05, -.962, .05, .13, .03, BLACK); } });
KIND[VAN2] = van({ len: 4.22, ax: [-1.17, 1.32], r: .285, arch: '#4a4e53', // Combo: a small car's rounded nose with a tall box behind
  st: [[-2.08, .795, .34, 1.7, .66, .15], [-2.02, .83, .32, 1.755, .69, .17], [-1.2, .845, .3, 1.79, .705, .17], [-.42, .845, .28, 1.79, .705, .17], [-.12, .845, .28, 1.7, .675, .15], [.24, .845, .27, 1.5, .62, .1], [.98, .84, .27, 1.0, .74, .09], [1.35, .825, .27, .915, .71, .1], [1.68, .785, .27, .8, .66, .1], [1.88, .715, .28, .7, .58, .08], [2.0, .6, .3, .61, .47, .06], [2.05, .48, .32, .55, .36, .04]],
  bumpers: [[1, 1.7, 2.11, .22, .53, .825, .3, .44, .07, '#34383d'], [-1, 1.62, 2.11, .3, .5, .85, .12, .14, .02, '#34383d']],
  patches: ({ side, end, top, rect, both, GLASS, GASKET, BLACK }) => {
    top(GLASS, [[.29, -.53], [.29, .53], [.9, .67], [.9, -.67]], .9); top(GASKET, [[.25, -.56], [.25, .56], [.98, .71], [.98, -.71]], .9);
    both(s => { end(1, '#dfe7ea', [[s * .4, .56], [s * .74, .58], [s * .76, .67], [s * .66, .73], [s * .42, .69]], 1.62); }); end(1, '#34383d', rect(-1, 1, .2, .525), 1.7); end(1, BLACK, rect(-.35, .35, .565, .655, .02), 1.8);
    both(s => { side(s, GLASS, [[.8, 1.03], [-.22, 1.03], [-.22, 1.38], [-.14, 1.43], [.24, 1.43]]); side(s, GASKET, [[.89, 1.0], [-.255, 1.0], [-.255, 1.46], [.25, 1.46]]); // door windows, door lines, rubbing strips
      side(s, BLACK, rect(-.316, -.304, .32, 1.5)); side(s, BLACK, rect(.844, .856, .32, 1.02)); side(s, '#2a2d31', rect(-.28, .8, .6, .655)); side(s, '#2a2d31', rect(-.74, -.34, .6, .655)); side(s, '#d9781c', rect(.9, .955, .66, .695)); });
    both(s => { end(-1, GLASS, rect(s * .07, s * .59, 1.04, 1.56, .07), 1.95); end(-1, GASKET, rect(s * .04, s * .62, 1.01, 1.59, .08), 1.95); for (const [c, y0, y1] of [['#a3161a', .64, .76], ['#e4e0d8', .772, .84], ['#d9781c', .852, .93], ['#a3161a', .942, .99]]) end(-1, c, rect(s * .64, s * .9, y0, y1), 1.93); });
    end(-1, BLACK, rect(-.006, .006, .5, 1.7), 1.95);
  },
  lamps: [(l, s) => l.box(1.915, .6, s * .55, .05, .085, .2, '#fff', -s * .62), (l, s) => l.box(-2.085, .65, s * .71, .03, .1, .11, '#ff2018')], door: { f: .85, b: -.31, y0: .32, belt: 1, top: 1.46, gf: .5, up: false },
  more: ({ b, both, BLACK }) => { b.box(2.12, .33, 0, .02, .11, .5, '#eceae2').box(-2.12, .35, 0, .02, .11, .5, '#eeb81c').box(-2.09, .82, .1, .03, .05, .14, BLACK); both(s => b.box(.74, 1.02, s * .93, .09, .15, .15, BLACK).box(.76, 1.02, s * .84, .05, .04, .12, BLACK).box(-.16, .86, s * .848, .12, .045, .025, BLACK)); } });
Object.assign(OWNL, { 1: KIND[1].lamps, [VAN2]: KIND[VAN2].lamps });
//@ EVEN
// ---------- and the vans: one of each in every two ----------
const pairs = n => { const l = []; while (l.length < n) l.push(...(R() < .5 ? [1, VAN2] : [VAN2, 1])); return l; };
own(4718, () => { const l = parked.filter(p => p.k === 1), m = pairs(l.length); l.forEach((p, i) => { const K = KIND[p.k = m[i]]; p.len = K.len; p.b.w = K.len / 2; p.b.d = K.w / 2; p.b.y1 = K.h; }); });
//@ TRAFFIC
own(4719, () => { const l = cars.filter(c => c.k === 1), m = pairs(l.length), n = {}; l.forEach((c, i) => { c.k = m[i]; c.len = KIND[c.k].len; }); for (const c of cars) { n[c.k] ??= 0; c.i = n[c.k]++; } });
