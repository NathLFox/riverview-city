// ---------- the terrace: narrow brick houses packed together, straight on to the pavement (from the user's photo, 2026-12-27) ----------
// Every plot keeps its name and spot. It holds two houses (one where there's no room), stretched sideways to meet the plots next door, moved up to the pavement, with a back yard where the back of the old house stood
const terraces = tracked([]), yardsB = tracked([]), TERR = { w: [6.4, 8.95], d: 9, up: 3.85, join: 4.2 }; // w: how wide the shape is for one house and for two; up: how far forward; join: the widest gap that is closed
const TERRBRICK = { '#a5523d': '#b4573a', '#8f4436': '#a34a32', '#b06a4e': '#ba6440', '#9b6a52': '#ad5d40', '#7c4a41': '#994c36', '#a87f62': '#b56c46' };
const terrUp = (x, z, w, d, ry, h, c, brick, roof, q, set) => {
  const seed = Math.min(999, Math.floor(q / 97 * 1000)), T1 = { x, z, d, ry, h, floors: h > 7 ? 3 : 2 }, b = TERRBRICK[brick] || brick, info = making.terr = { seed, d, floors: T1.floors, painted: c !== brick && seed % 4 === 0 };
  const e = { m: mat4(x, 0, z, ry), c: b, s: [HEX(roof), seed, info.painted ? -2 - HEX(c) : -1], T: T1 }; T1.ob = making; terraces.push(e); T1.b = solid(x, z, w, d, h, -.5, ry);
  const f = d / 2 + set + .15, l = w - 1.5, p = loc(x, z, ry, -.75, f); OBJ('Garden wall', p[0], p[1], ry, ob => { info.front = ob; T1.wall = ob; T1.y = { m: mat4(p[0], 0, p[1], ry), c: b, s: [HEX(roof), seed, -1] }; yardsB.push(T1.y); T1.wb = solid(p[0], p[1], l, .24, .75, -1, ry); });
};
//%%SHAPE%%
  const STONE = 12, OPT = 900; // OPT: something only some houses have; the shader leaves it off the others
  const terrace = (lo, units, floors) => {
    const K = new Kit(), W = TERR.w[units - 1], hw = W / 2, f = TERR.d / 2, H = 5.8 + 2.6 * (floors - 2), U1 = W / units, FR = face(0, f, 0, 1), BK = face(0, -f, 0, -1, 3), hf = [], hb = [], k = U1 / 4.475; ids = 0;
    const stone = (F, a, b, y0, y1, o = .04) => bar(K, F, a, b, y0, y1, 0, o, STONE), lev = [0, ...Array.from({ length: floors - 1 }, (_, i) => 2.8 + 2.6 * i)];
    const opt = (n, fn) => { const at = K.k.length; fn(); for (let i = at + 1; i < K.k.length; i += 2) K.k[i] = OPT + n; };
    for (let i = 0; i < units; i++) {
      const x0 = -hw + i * U1, dx = x0 + .93 * k, wx = x0 + 3.02 * k, pr = [[wx - .93, wx - .13], [wx + .13, wx + .93]], sash = { cols: [], over: .5, sill: false, d: -.1, edge: .055 };
      // the way in: a stone step, a panelled door set well back and a light over it
      const D = [dx - .46, dx + .46, .14, 2.5, .24]; hf.push(D); stone(FR, dx - .64, dx + .64, 2.5, 2.77); K.box(dx, 0, f + .06, 1.12, .14, .42, STONE);
      if (lo) { flat(K, FR, D[0], D[1], .14, 2.5, .02, FRAME); leaf(K, FR, dx - .4, dx + .4, .14, 2.06, .03, 1); flat(K, FR, dx - .4, dx + .4, 2.12, 2.44, .03, GLASS, 0, ++ids + .8 / 20, [[0, 0], [.8, 0], [.8, .32], [0, .32]]); }
      else { bar(K, FR, D[0], dx - .4, .14, 2.5, -.24, -.12, FRAME); bar(K, FR, dx + .4, D[1], .14, 2.5, -.24, -.12, FRAME); leaf(K, FR, dx - .4, dx + .4, .14, 2.08, -.2); win(K, FR, dx - .4, dx + .4, 2.08, 2.5, 0, { cols: [], over: 0, sill: false, d: -.17, edge: .045 }); bar(K, FR, dx - .1, dx + .1, .14 + .92, .14 + .96, -.2, -.17, PLAIN, '#c9a24a'); }
      // downstairs a pair of sashes with a brick pier between; upstairs one over the door and a pair over the pair
      for (const [j, y] of lev.entries()) { const y0 = j ? y + .8 : .82, y1 = j ? y + 2.3 : 2.5; if (j) { hf.push([dx - .42, dx + .42, y0, y1]); win(K, FR, dx - .42, dx + .42, y0, y1, lo, { ...sash, cols: [.5] }); stone(FR, dx - .6, dx + .6, y1, y1 + .25); stone(FR, dx - .55, dx + .55, y0 - .14, y0, .08); }
        for (const [a, b] of pr) { hf.push([a, b, y0, y1]); win(K, FR, a, b, y0, y1, lo, sash); } stone(FR, wx - 1.12, wx + 1.12, y1, y1 + (j ? .25 : .27)); stone(FR, wx - 1.06, wx + 1.06, y0 - .14, y0, .08); }
      // the back, looking on to the yard
      const m = p => [-(x0 + p[1] * k), -(x0 + p[0] * k), p[2], p[3]], bw = [[.35, 1.35, 1.05, 2.3], ...lev.slice(1).flatMap(y => [[.5, 1.4, y + .95, y + 2.2], [2.5, 3.5, y + .85, y + 2.25]])].map(m), bd = m([1.55, 2.4, .14, 2.12]); hb.push(...bw);
      for (const [a, b, c, d] of bw) { win(K, BK, a, b, c, d, lo, { ...sash, cols: [] }); stone(BK, a - .1, b + .1, d, d + .2); stone(BK, a - .08, b + .08, c - .12, c, .07); } if (lo) flat(K, BK, ...bd, .02, DOOR); else { bar(K, BK, bd[0] - .06, bd[1] + .06, .14, bd[3] + .06, -.02, .03, FRAME); leaf(K, BK, ...bd, .035); }
      if (!lo) { const g = '#1d1f22', px = x0 + .13; K.rod([px, .1, f + .07], [px, H - .05, f + .07], .045, PLAIN, g, 6); for (let y = .7; y < H; y += 1.5) K.box(px, y, f + .06, .15, .06, .12, PLAIN, g); K.rod([px, H - .06, f + .07], [px, H + .06, f + .3], .045, PLAIN, g, 6); K.rod([px, .12, f + .07], [px + .03, .06, f + .2], .045, PLAIN, g, 6); // the downpipe at each join
        for (let a = .14; a < U1 - .05; a += .3) { const p = x0 + a, q = p + .14, y0 = H - .2, y1 = H - .06, c = '#4a2c22'; flat(K, FR, p, q, y0, y1, .085, PLAIN, c); K.quad([FR(p, y0, 0), FR(q, y0, 0), FR(q, y0, .085), FR(p, y0, .085)], PLAIN, c); K.quad([FR(p, y0, 0), FR(p, y0, .085), FR(p, y1, .085), FR(p, y1, 0)], PLAIN, c); K.quad([FR(q, y0, .085), FR(q, y0, 0), FR(q, y1, 0), FR(q, y1, .085)], PLAIN, c); } // little brick brackets under the gutter
        bar(K, FR, x0 + 1.72 * k, x0 + 1.72 * k + .22, .34, .48, 0, .012, PLAIN, '#5b3527'); // air brick
        opt(i * 10 + 1, () => { const y = 2.8 + .3, a = x0 + 1.72 * k; bar(K, FR, a, a + .24, y + 1.3, y + 1.6, 0, .1, PLAIN, '#e6c21c'); }); // a burglar alarm
        opt(i * 10 + 2, () => { const q = .5, a = x0 + 2.4 * k, T0 = t => [H + .02 + 2.9 * t + .06, (f + .32) * (1 - t)]; const [ya, za] = T0(q), [yb, zb] = T0(q + .16); K.quad([[a, ya, za], [a + .6, ya, za], [a + .6, yb, zb], [a, yb, zb]], PLAIN, '#d8dadb'); K.quad([[a + .06, ya + .035, za - .03], [a + .54, ya + .035, za - .03], [a + .54, yb - .01, zb + .04], [a + .06, yb - .01, zb + .04]], PLAIN, '#26323b'); }); // a loft window
        opt(i * 10 + 3, () => { const a = x0 + 1.72 * k + .1, y = 2.8 + 1.9, z = f, c = [a, y + .1, z + .4], n = 12; K.rod([a, y, z], [a, y + .02, z + .36], .02, PLAIN, '#55595d', 5); for (let v = 0; v < n; v++) { const p = v / n * PI * 2, q = (v + 1) / n * PI * 2, P = t => [c[0] + Math.cos(t) * .3, c[1] + Math.sin(t) * .28, c[2] - Math.sin(t) * .1 + .05]; K.tri([c, P(p), P(q)], PLAIN, '#7b7f83'); K.tri([c, P(q), P(p)], PLAIN, '#4d5154'); } }); // a satellite dish
      }
    }
    if (lo) { flat(K, FR, -hw, hw, 0, H, 0, WALL); flat(K, BK, -hw, hw, 0, H, 0, BRICKS); } else { wall(K, FR, -hw, hw, 0, H, hf); wall(K, BK, -hw, hw, 0, H, hb, BRICKS); }
    const rise = 2.9, ez = f + .32, ey = H + .02, Y = ey + rise, sl = Math.hypot(rise, ez); // the roof: slates, a gutter back and front, and a stone coping up every join
    for (const s of [1, -1]) { const F = face(s * hw, 0, s, 0, 5); flat(K, F, -f, f, 0, H, 0, BRICKS); K.tri([F(-f, H), F(f, H), F(0, H + rise * f / ez)], BRICKS, 0, [[5 - f, H], [5 + f, H], [5, H + 2.7]]);
      K.quad(s > 0 ? [[-hw, ey, ez], [hw, ey, ez], [hw, Y, 0], [-hw, Y, 0]] : [[hw, ey, -ez], [-hw, ey, -ez], [-hw, Y, 0], [hw, Y, 0]], ROOF, 0, [[-s * hw, 0], [s * hw, 0], [s * hw, sl], [-s * hw, sl]]); K.quad(s > 0 ? [[hw, H, f], [-hw, H, f], [-hw, H, ez], [hw, H, ez]].reverse() : [[-hw, H, -f], [hw, H, -f], [hw, H, -ez], [-hw, H, -ez]].reverse(), PLAIN, '#3a2a22'); K.box(0, H - .05, s * (ez + .03), W, .1, .13, PLAIN, '#1d1f22');
      for (let i = 0; i <= units; i++) { const a = i ? -hw + i * U1 - .13 : -hw, b = i < units ? -hw + i * U1 + .13 : hw, y = .11, P = (x, t, o) => [x, ey + rise * t + o, s * ez * (1 - t)], q = (p, c) => K.quad(s > 0 ? p : [...p].reverse(), PLAIN, c || '#cbbfa4'); q([P(a, 0, y), P(b, 0, y), P(b, 1, y), P(a, 1, y)]); if (!lo) { q([P(b, 0, 0), P(b, 1, 0), P(b, 1, y), P(b, 0, y)], '#b5aa92'); q([P(a, 1, 0), P(a, 0, 0), P(a, 0, y), P(a, 1, y)], '#b5aa92'); q([P(a, 0, 0), P(b, 0, 0), P(b, 0, y), P(a, 0, y)]); } } }
    if (!lo) K.rod([-hw, Y, 0], [hw, Y, 0], .09, PLAIN, '#6d6258', 6);
    for (let i = 1; i <= units; i++) { // a big shared stack on each join, with its row of pots
      const x = i < units ? -hw + i * U1 : hw - .42, t = Y + 1.3; K.box(x, H + 1.2, 0, .8, t - H - 1.2, 1.5, BRICKS); K.box(x, t, 0, .9, .1, 1.6, BRICKS); K.box(x, t + .1, 0, .98, .1, 1.68, BRICKS); K.box(x, t + .2, 0, .84, .07, 1.52, PLAIN, '#8d877c'); if (!lo) for (const s of [1, -1]) { const z = s * .78, y = Y - rise * .78 / ez; K.box(x, y - .05, z, .9, .2, .1, PLAIN, '#b9bcbd'); }
      for (const [j, z] of [-.54, -.18, .18, .54].entries()) { const put = () => { const c = ['#c9a878', '#b8603c', '#c08a58', '#b8603c'][(j + i) % 4]; K.rod([x, t + .25, z], [x, t + .68, z], .115, PLAIN, c, lo ? 4 : 8); if (!lo) { K.rod([x, t + .62, z], [x, t + .7, z], .14, PLAIN, c, 8); K.disc(x, t + .705, z, .115, PLAIN, '#1c1512', 8); } }; j === 1 ? put() : opt(i * 10 + 4 + j, put); }
      if (!lo) opt(i * 10, () => { const X = x - .3, top = t + 2, z = .4; K.rod([X, t - .8, z], [X, top, z], .02, PLAIN, '#4a4c4f'); K.rod([X - .75, top - .05, z], [X + .7, top - .05, z], .013, PLAIN, '#7d8084'); for (let n = 0; n < 9; n++) { const q = X - .7 + n / 8 * 1.35; K.rod([q, top - .05, z - .36], [q, top - .05, z + .36], .009, PLAIN, '#7d8084', 3); } });
    }
    return K.build();
  };
  // behind: brick walls, a gate for each house standing open, a lean-to and flagstones. Nought is the middle of the back wall; the house is at TERR.up
  const yardB = (lo, units) => { const K = new Kit(), W = TERR.w[units - 1], hw = W / 2, U1 = W / units, D = TERR.up, h = 1.8, run = (x, z, w, d) => { K.box(x, 0, z, w, h, d, BRICKS); K.box(x, h, z, w + (w > d ? 0 : .08), .07, d + (w > d ? .08 : 0), PLAIN, '#a9a08e'); }; ids = 80;
    K.box(0, 0, D / 2, W - .1, .03, D, SLAB); for (let i = 0; i < units; i++) { const x0 = -hw + i * U1; run(x0 + .2, .11, .4, .22); run(x0 + 1.35 + (U1 - 1.35) / 2, .11, U1 - 1.35, .22); const g = K.p.length; if (!lo) { K.box(x0 + .44, .08, .62, .05, 1.68, .88, DOOR); }
      const a = x0 + U1 - 1.12, w = 1.9, z0 = 1.5; const F = face(a, z0, 0, -1), L = face(a - w / 2, 0, -1, 0), R = face(a + w / 2, 0, 1, 0); flat(K, F, -w / 2, w / 2, 0, 2.1, 0, BRICKS); if (!lo) win(K, F, -.35, .35, 1.1, 1.75, 1, { cols: [], over: 0 }); for (const [G, s] of [[L, 1], [R, -1]]) K.quad(s > 0 ? [G(z0, 0), G(D, 0), G(D, 2.9), G(z0, 2.1)] : [G(-D, 0), G(-z0, 0), G(-z0, 2.1), G(-D, 2.9)], BRICKS, 0, s > 0 ? [[z0, 0], [D, 0], [D, 2.9], [z0, 2.1]] : [[-D, 0], [-z0, 0], [-z0, 2.1], [-D, 2.9]]);
      const o = w / 2 + .08; K.quad([[a + o, 2.1, z0 - .12], [a - o, 2.1, z0 - .12], [a - o, 2.98, D], [a + o, 2.98, D]], ROOF, 0, [[o, 0], [-o, 0], [-o, 2.5], [o, 2.5]]); }
    for (let i = 0; i <= units; i++) run(-hw + i * U1 + (i === 0 ? .06 : i === units ? -.06 : 0), D / 2 + .1, .12, D - .2); return K.build(); };
//%%FIT%%
// ---------- the terraces find their neighbours: each plot stretches to meet the next one along, and comes forward to the pavement as far as there's room ----------
{
  const L = terraces.map(e => e.T), mine = new Set(L.flatMap(t => [t.b, t.wb])), key = t => 'terraced-house@' + t.x.toFixed(1) + ',' + t.z.toFixed(1), grid = new Map(), cellOf = (x, z) => Math.floor(x / 16) + ',' + Math.floor(z / 16);
  for (const t of L) { const k = RV.locked?.[key(t)]; t.gone = !!k?.del; [t.px, t.pz, t.pr] = k && !k.del ? [k.t[0], k.t[2], k.t[3]] : [t.x, t.z, t.ry]; const g = cellOf(t.px, t.pz); grid.has(g) || grid.set(g, []); grid.get(g).push(t); } // where the user has moved one, that's where it stands
  for (const t of L) { t.nb = [null, null]; t.ext = [3.2, 3.2]; if (t.gone) continue; const c = Math.cos(t.pr), s = Math.sin(t.pr), fx = t.px + s * TERR.up, fz = t.pz + c * TERR.up;
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const o of grid.get(cellOf(t.px + i * 16, t.pz + j * 16)) || []) { if (o === t || o.gone) continue; const turnBy = Math.atan2(Math.sin(o.pr - t.pr), Math.cos(o.pr - t.pr)); if (Math.abs(turnBy) > .3) continue; const dx = o.px + Math.sin(o.pr) * TERR.up - fx, dz = o.pz + Math.cos(o.pr) * TERR.up - fz, a = dx * c - dz * s, b = dx * s + dz * c + (o.d - t.d) / 2, k = a > 0 ? 1 : 0; if (Math.abs(b) > 1.6 || Math.abs(a) < 4 || Math.abs(a) > 6.4 + TERR.join) continue; if (!t.nb[k] || Math.abs(a) < t.nb[k].a) t.nb[k] = { o, a: Math.abs(a), turn: Math.abs(turnBy) }; } }
  for (const t of L) for (const k of [0, 1]) { const n = t.nb[k]; if (n && n.o.nb[1 - k]?.o !== t) t.nb[k] = null; } // only where both agree
  const wet = (t, a, b) => { const p = loc(t.px, t.pz, t.pr, a, b); const v = at(p[0], p[1]), o = paveOut(p[0], p[1]); return o < .1 || v & RAIL || o > 1.5 && (v & ROAD || !(v & LAND)) || near(p[0], p[1]).some(q => !mine.has(q) && !q.owner && q.y0 < 3 && pushOut(q, p[0], p[1], .12)); };
  const other = (t, a, b) => { const p = loc(t.px, t.pz, t.pr, a, b); return near(p[0], p[1]).some(q => q !== t.b && q !== t.wb && mine.has(q) && q.y1 > 3 && pushOut(q, p[0], p[1], .8)); };
  for (const t of L) { if (t.gone) { t.F = TERR.up; continue; } const D = t.d / 2;
    for (const k of [0, 1]) { const n = t.nb[k], s = k ? 1 : -1; if (n) { t.ext[k] = n.a / 2 + Math.tan(n.turn / 2) * D; continue; } // the end of a row runs on a little if nothing's there
      t.ext[k] = 2.3; for (let e = 2.4; e <= 4.5; e += .2) { let ok = true; for (let b = -D; b <= D + TERR.up - .3 && ok; b += .5) if (wet(t, s * (e + .3), b) || wet(t, s * (e + .15), b + .25) || other(t, s * e, b)) ok = false; if (!ok) break; t.ext[k] = Math.min(e, 4.475); } }
    const clash = (l, r, F) => { for (let b = D + .3; b <= D + F - .3; b += .4) for (let i = 0; i <= 26; i++) { const a = -l + (l + r) * i / 26; if (wet(t, a, b) || other(t, a, b) && !t.nb.some(n => n)) return true; } return false; };
    let done = false; for (const F of [TERR.up, 3, 2.2, 1.4, .7]) { for (let cut = 0; cut <= 2.8 && !done; cut += .4) for (const [l, r] of [[t.ext[0] - cut, t.ext[1]], [t.ext[0], t.ext[1] - cut]]) if (l > 1.2 && r > 1.2 && l + r >= 5.2 && !clash(l, r, F)) { t.ext = [l, r]; t.F = F; done = true; break; } if (done) break; } if (!done) t.F = .4;
  }
  const first = t => { let r = t; for (let i = 0; i < 80 && r.nb[0] && r.nb[0].o.h === t.h; i++) r = r.nb[0].o; return r; }; // one brick all along a row
  terraces.forEach(e => { e.c0 = e.c; }); const byT = new Map(terraces.map(e => [e.T, e]));
  for (const e of terraces) { const t = e.T, [l, r] = t.ext, w = l + r, mid = (r - l) / 2, two = w >= 7.2 ? 2 : 1, W = TERR.w[two - 1], F = t.F, seed = e.s[1], p = loc(t.x, t.z, t.ry, mid, F), q = loc(t.x, t.z, t.ry, mid, -t.d / 2), sx = w / W, sz = F / TERR.up, b = t.b;
    e.units = two; e.w0 = W; e.floors = t.floors; e.c = byT.get(first(t)).c0; e.m = mat4(p[0], 0, p[1], t.ry, sx, 1, t.d / TERR.d); if (two === 1) e.s[1] = seed + 1000; Object.assign(t.ob.terr, { units: two, wide: w, F, ends: t.nb.map(n => !n) });
    const y = t.y; y.units = two; y.c = e.c; y.s[1] = e.s[1]; y.m = mat4(q[0], 0, q[1], t.ry, sx, 1, sz);
    unsolid(b); b.x = p[0]; b.z = p[1]; b.w = w / 2; hash(b);
    const U1 = w / two, walls = []; for (let i = 0; i < two; i++) { const x0 = mid - w / 2 + i * U1; walls.push([x0 + .2 * sx, .11, .4 * sx, .22, 1.87], [x0 + 1.35 * sx + (U1 - 1.35 * sx) / 2, .11, U1 - 1.35 * sx, .22, 1.87], [x0 + U1 - 1.12 * sx, (1.5 + TERR.up) / 2 * sz, 1.9 * sx, (TERR.up - 1.5) * sz, 2.5]); } for (let i = 0; i <= two; i++) walls.push([mid - w / 2 + i * U1, F / 2, .14, F, 1.87]);
    const was = making; making = t.wall; walls.forEach(([a, c, ww, dd, y1], i) => { const o = loc(t.x, t.z, t.ry, a, -t.d / 2 + c); if (i) solid(o[0], o[1], ww, dd, y1, -1, t.ry); else { unsolid(t.wb); Object.assign(t.wb, { x: o[0], z: o[1], w: ww / 2, d: dd / 2, y1 }); hash(t.wb); } }); making = was;
  }
  drawTerraces();
}
