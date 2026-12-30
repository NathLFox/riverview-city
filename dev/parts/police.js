//@ MODEL
// ---------- the police Convoy: the everyday one in the white, red and blue of a mid 1990s British police car, no real force's name or badge ----------
const COP = 14, COPC = { red: '#ff3a14', blue: '#183a94', white: '#fbfbf8', glass: '#1746c8', deep: '#0f2f92' };
const STENCIL = (() => { // block capitals made of flat pieces, one high; only the letters needed
  const t = .21, w = .64, box = (a, b, c, d) => [[a, b], [c, b], [c, d], [a, d]], ring = (y0, y1, c, q) => { const o = [[c, y0], [w - c, y0], [w, y0 + c], [w, y1 - c], [w - c, y1], [c, y1], [0, y1 - c], [0, y0 + c]], i = [[t + q, y0 + t], [w - t - q, y0 + t], [w - t, y0 + t + q], [w - t, y1 - t - q], [w - t - q, y1 - t], [t + q, y1 - t], [t, y1 - t - q], [t, y0 + t + q]]; return o.map((p, k) => [p, o[(k + 1) % 8], i[(k + 1) % 8], i[k]]); };
  const O = ring(0, 1, .19, .07);
  return { P: [w, [box(0, 0, t, 1), box(t, 1 - t, w - .18, 1), box(t, .36, w - .18, .36 + t * .9), [[w - .18, .36], [w, .54], [w - t, .6], [w - .18 - .04, .36 + t * .9], [w - .18 - .04, .36]], [[w, .54], [w, .82], [w - t, .74], [w - t, .6]], [[w, .82], [w - .18, 1], [w - .22, 1], [w - .22, 1 - t], [w - t, .74]]]], O: [w, O], L: [.54, [box(0, 0, t, 1), box(t, 0, .54, t)]], I: [t, [box(0, 0, t, 1)]], C: [w, O.filter((_, k) => k !== 2)], E: [.57, [box(0, 0, t, 1), box(t, 0, .57, t), box(t, .41, .52, .59), box(t, 1 - t, .57, 1)]] }; })();
const wordOf = (text, h, gap = .15) => { const out = []; let x = 0; for (const ch of text) { const [w, bits] = STENCIL[ch]; for (const p of bits) out.push(p.map(([a, b]) => [(a + x) * h, (b - .5) * h])); x += w + gap; } const half = (x - gap) * h / 2; return { bits: out.map(p => p.map(([a, b]) => [a - half, b])), half }; }; // pieces of a word round its own middle: [along, up]
const copCar = {
  paint: ({ one, side, rect, both, BLACK }) => { const { red, blue, white } = COPC, big = wordOf('POLICE', .15), small = wordOf('POLICE', .062), hood = wordOf('POLICE', .115), boot = wordOf('POLICE', .075);
    for (const x of [.82, -.32, -1.2]) side(BLACK, rect(x - .005, x + .005, .3, .88)); // the door gaps run through the stripe
    both(s => { const lay = (word, col, cx, cy) => { for (const p of word.bits) one(col, p.map(([a, v]) => [cx + a * s, cy + v]), 0, 1, [[[0, 0, s], .3]]); }; // each side reads the right way round
      lay(big, blue, .26, .385); lay(small, white, -1.76, .823); });
    side(blue, rect(-1.76 - small.half - .025, -1.76 + small.half + .025, .78, .866));
    side(red, [[-1.86, .575], [1.56, .575], [1.66, .742], [-1.86, .742]]); side(blue, [[-1.86, .557], [1.535, .557], [1.695, .76], [-1.86, .76]]); // it stops short of the tail lamps
    const flatly = (word, cx, d, col) => { for (const p of word.bits) one(col, p.map(([a, v]) => [cx - d * v, -d * a]), 0, 2, [[[0, 1, 0], .6]]); }; // on the bonnet (d 1) or the boot (-1), read from that end
    flatly(hood, 1.52, 1, white); one(blue, rect(1.52 - .085, 1.52 + .085, -hood.half - .035, hood.half + .035), 0, 2, [[[0, 1, 0], .6]]);
    flatly(boot, -1.86, -1, white); one(blue, rect(-1.86 - .055, -1.86 + .055, -boot.half - .03, boot.half + .03), 0, 2, [[[0, 1, 0], .8]]); },
  more: ({ b, flat, both }) => { const X = -.12, Y = 1.4, { glass, deep, white, blue } = COPC; // the light bar: a blue lamp each side of a lit POLICE box
    const bar = (hw, h, z0, z1, col, y = Y) => { const S = new T.Shape(); [[-hw, 0], [hw, 0], [hw, h * .74], [hw - h * .3, h], [-hw + h * .3, h], [-hw, h * .74]].forEach(([x, v], i) => i ? S.lineTo(x, v) : S.moveTo(x, v)); b.geo(new T.ExtrudeGeometry(S, { depth: z1 - z0, bevelEnabled: false }), mat4(X, y, z0), col); };
    bar(.15, .025, -.6, .6, '#23262a'); both(s => { b.box(X, Y - .02, s * .5, .1, .06, .05, '#23262a'); bar(.135, .115, Math.min(s * .215, s * .585), Math.max(s * .215, s * .585), glass, Y + .025); for (const z of [.3, .4, .5]) bar(.1375, .117, s * z - .006, s * z + .006, deep, Y + .025); bar(.138, .118, s * .21 - .012, s * .21 + .012, '#23262a', Y + .025); });
    bar(.13, .11, -.2, .2, white, Y + .025); const w = wordOf('POLICE', .062); for (const d of [1, -1]) for (const p of w.bits) flat(p.map(([a, v]) => [X + d * .134, Y + .025 + .042 + v, -d * a]), [d, 0, 0], blue); } };
//@ SPOTS
// ---------- three of the Convoys already parked about are police cars: the nearest to where you start, one in Branschurch and one by the raceway. Nothing is added, so nothing else moves ----------
const COPS = [[X(766), Z(427) + 8], null, [PITS.x, PITS.z]].map(at => { const l = parked.filter(p => p.k === 0 && (at || zoneAt(p.x, p.z) === 'old')); if (!l.length) return null; const c = at || [l.reduce((a, p) => a + p.x, 0) / l.length, l.reduce((a, p) => a + p.z, 0) / l.length], p = l.reduce((a, q) => Math.hypot(q.x - c[0], q.z - c[1]) < Math.hypot(a.x - c[0], a.z - c[1]) ? q : a); p.k = COP; p.c = '#f6f5f1'; return p; });
//@ DOOR
const copDoor = (b, D, s, L) => { // an open door carries on the stripe, and the front ones the lettering
  for (const [y0, y1, z, col] of [[.557, .76, .061, COPC.blue], [.575, .742, .0625, COPC.red]]) b.box(-L / 2, y0, s * z, L, y1 - y0, .004, col); b.box(-L / 2, .5, s * .064, L, .055, .012, '#3b3f44');
  if (D.f > .5) for (const p of wordOf('POLICE', .15).bits) b.geo(new T.ShapeGeometry(new T.Shape(p.map(([a, v]) => new T.Vector2(a, v)))).rotateY(s > 0 ? 0 : PI), mat4(.26 - D.f, .385, s * .068), COPC.blue);
};
