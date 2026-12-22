// ---------- buildings ----------
const bl = [], glows = [], roofs = [], stacks = [], glass = new Batch(), signs = new Batch();
// style: 0 glass, 1 windows in brick or stone, 2 brick home, 3 ribbon windows, 4 plain, 6 warehouse, 7 timber framed. shop: glazed ground floor
const B = (x, z, w, d, h, style, col, { y = 0, ry = 0, shop = true, hit = true } = {}) => { bl.push({ m: mat4(x, y, z, ry, w, h, d), c: col, s: [style, R() * 97, y || (shop ? 0 : 1)] }); if (hit) solid(x, z, w, d, y + h, y - .5, ry); };
const parapet = (x, z, w, d, y, col, ry = 0, h = .8) => { for (const s of [-1, 1]) { LB(x, z, ry, 0, y, s * d / 2, w + .4, h, .4, col); LB(x, z, ry, s * w / 2, y, 0, .4, h, d, col); } };
const gable = (x, y, z, ry, w, rh, d, c, wall) => roofs.push({ m: mat4(x, y, z, ry, w, rh, d), c, wall });
const stack = (x, y, z, ry, c) => stacks.push({ m: mat4(x, y, z, ry), c });
const board = (b, x, y, z, nx, nz, w, h, uv) => { const ux = nz, uz = -nx; b.quad(new V3(x - ux * w / 2, y - h / 2, z - uz * w / 2), new V3(ux * w, 0, uz * w), new V3(0, h, 0), '#fff', uv); };
const SHOPS = ['Riverview Chippy', 'Rewind Video', 'Turner\'s Butchers', 'Star News', 'The Anchor', 'Crusty Cob Bakery', 'Greasy Spoon Café', 'Spin City Records', 'Golden Kebab', 'Kwik Cuts', 'Pound Basket', 'The Fox & Hound', 'Taj Palace', 'Dockside Bookies', 'Fruit & Veg', 'Corner Off-Licence', 'Pixel Arcade', 'Electrics & TV', 'Threads', 'Sparkle Dry Cleaners', 'Sunseeker Travel', 'Bell\'s Chemist', 'The Red Barge', 'Old Town Books'];
const PAINT = ['#b3262e', '#0f4f5c', '#21406f', '#d98a1f', '#55305f', '#1f5a3c', '#e2d6bd', '#2b2b30'];
const signT = canvasTex(1024, 1536, g => { SHOPS.forEach((s, i) => { const x = i % 2 * 512, y = (i >> 1) * 128, c = PAINT[(i * 3 + (i >> 3)) % 8]; g.fillStyle = c; g.fillRect(x, y, 512, 128); g.strokeStyle = g.fillStyle = c === '#e2d6bd' ? '#3b2a20' : '#fff3d6'; g.lineWidth = 4; g.strokeRect(x + 9, y + 9, 494, 110); g.font = i % 3 ? '700 58px "Barlow Condensed","Arial Narrow",Arial' : 'italic 700 50px Georgia,serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(s, x + 256, y + 67, 450); }); });
const shopSigns = (x, z, ry, w, d, low) => {
  const nx = Math.sin(ry), nz = Math.cos(ry), n = Math.max(1, Math.floor(w / 8.5)), sw = Math.min(5.2, w / n - .8), sh = low ? .8 : 1.15, y = low ? 2.95 : 4.15;
  for (let q = 0; q < n; q++) {
    const a = (q + .5) / n * w - w / 2, i = R() * SHOPS.length | 0, u = i % 2 / 2, v = 1 - ((i >> 1) + 1) / 12, p = loc(x, z, ry, a, d / 2 + .25);
    LB(x, z, ry, a, y - sh / 2 - .08, d / 2 + .1, sw + .2, sh + .16, .24, '#33302e'); board(signs, p[0], y, p[1], nx, nz, sw, sh, [u + .002, v + .002, u + .498, v + .0813]);
    if (R() < .45) { const c = pick(PAINT); for (let s = 0; s < 5; s++) { const g = new T.BoxGeometry(sw / 5, .05, 1.5).rotateX(.5), e = loc(x, z, ry, a + (s - 2) * sw / 5, d / 2 + .85); S.geo(g, mat4(e[0], y - sh / 2 - .42, e[1], ry), s % 2 ? '#f4ecdc' : c); } }
  }
};
const BRICK = ['#a5523d', '#8f4436', '#b06a4e', '#9b6a52', '#7c4a41', '#a87f62'], STONE = ['#cfc4ae', '#b9b2a6', '#a8a197', '#d8cfbd', '#9ca0a3'], GLASS = ['#56778f', '#3f6274', '#5f6e7c'], CREAM = ['#efe3c8', '#f2ead9', '#e6d3a8', '#e9dccb', '#d9b9a0'];
const SLATE = ['#4a4d55', '#54565c', '#3f434a', '#5d5a5a'], TILE = ['#8e4534', '#7d3d30', '#9a5540', '#6e3a30'], TIN = ['#8b959b', '#6f7f86', '#9b9486', '#5f7387', '#a39a88', '#78685c'], STALL = ['#b3262e', '#21406f', '#1f5a3c', '#d98a1f'];

// --- the places drawn on the map
const spot = (x, y) => [X(x), Z(y)], TOWER = spot(422, 533), HALL = spot(498, 549), CHURCH = spot(986, 466), MARKET = spot(484, 349), METRO = spot(684, 541), STATUE = spot(533, 396), clockAt = [];
{ // Civic Tower, with the lift
  const [x, z] = TOWER; claim(x, z, 34, 34, 0); B(x, z, 30, 26, 7, 3, '#b9b2a6'); parapet(x, z, 30, 26, 7, '#cfc8ba'); B(x, z, 21, 19, 61, 3, '#c9c0ae', { y: 7 }); B(x, z, 6, 5, 4.5, 4, '#a8a197', { y: 68 });
  for (const [a, b, w, d] of [[-10.3, 0, .1, 19], [10.3, 0, .1, 19], [0, -9.3, 21, .1], [0, 9.3, 21, .1]]) { glass.box(x + a, 68, z + b, w, 1.1, d, '#cfe6ee'); S.box(x + a, 69.1, z + b, w, .05, d, '#e6dfd0'); solid(x + a, z + b, w + .2, d + .2, 70.5, 68); }
  S.box(x, 0, z + 13.2, 5, 3.6, .8, '#b3262e'); S.box(x, .05, z + 13.65, 3, 2.8, .1, '#ffe7b0'); S.box(x, 68, z + 2.6, 2.4, 2.6, .3, '#b3262e'); S.cyl(x, 72.5, z, .25, .08, 14, '#c9ccd0', 6); glows.push([x, 86.5, z, 5, '#ff3a30']);
}
{ // town hall
  const [x, z] = HALL; claim(x, z, 34, 46, 0); B(x, z, 28, 36, 14, 1, '#cfc4ae', { shop: false }); parapet(x, z, 28, 36, 14, '#e3d9c6'); B(x, z + 12, 8.5, 8.5, 31, 1, '#cfc4ae', { shop: false }); S.box(x, 31, z + 12, 10, 1, 10, '#e3d9c6');
  S.geo(new T.SphereGeometry(4.2, 14, 8, 0, PI * 2, 0, PI / 2), mat4(x, 32, z + 12), '#3f7f78'); S.cyl(x, 36, z + 12, .4, .05, 5, '#e2b53e', 6); clockAt.push([x, 27, z + 12, 4.3, 5.4]);
  for (let k = -3; k <= 3; k++) S.cyl(x + k * 3.2, 0, z + 20, .55, .48, 9, '#e3d9c6', 10); S.box(x, 9, z + 19.6, 22, 1.4, 4, '#e3d9c6'); S.box(x, 0, z + 20, 23, .35, 4.6, '#cfc4ae'); solid(x, z + 20, 21, 1, 10);
}
{ // church and its market square
  const [x, z] = CHURCH; claim(x, z + 18, 50, 84, 0); B(x, z - 8, 13, 28, 11, 1, '#c4b89e', { shop: false }); gable(x, 11, z - 8, PI / 2, 29, 8, 14, '#545a60', '#c4b89e'); B(x, z + 9.5, 8.5, 8.5, 25, 4, '#c4b89e', { shop: false }); for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) for (const [y, h, w] of [[14.2, 3.6, 1.5], [7, 4.2, 1.2]]) S.box(x + a * 4.26, y, z + 9.5 + b * 4.26, a ? .12 : w, h, b ? .12 : w, '#39424a'); parapet(x, z + 9.5, 8.5, 8.5, 25, '#d8cdb4', 0, 1.2);
  S.geo(new T.ConeGeometry(5.2, 23, 8).translate(0, 11.5, 0), mat4(x, 25.6, z + 9.5), '#5f676d'); S.cyl(x, 48.5, z + 9.5, .12, .12, 2.6, '#e2b53e', 5); S.box(x, 49.9, z + 9.5, 1.5, .2, .2, '#e2b53e'); S.box(x, 0, z + 14, 3, 4.2, .4, '#4a3423'); clockAt.push([x, 21.5, z + 9.5, 4.32, 4]);
  for (const a of [-1, 1]) for (let k = 0; k < 4; k++) S.box(x + a * 7, 0, z - 19 + k * 7, 1, 8, 1, '#b3a78d');
  for (let k = 0; k < 8; k++) {
    const a = x + (k % 2 ? 10 : -10), b = z + 24 + (k >> 1) * 8, c = STALL[k % 4]; for (let s = 0; s < 6; s++) for (const q of [-1, 1]) S.geo(new T.BoxGeometry(.8, .06, 2).rotateX(q * .42), mat4(a + (s - 2.5) * .8, 2.6, b + q * .9), s % 2 ? '#f4ecdc' : c);
    for (const s of [-2.2, 2.2]) for (const q of [-1.6, 1.6]) S.box(a + s, 0, b + q, .1, 2.3, .1, '#6b4a30'); S.box(a, 0, b, 4.2, .95, 1.8, '#8a6240'); for (let q = 0; q < 12; q++) S.box(a + rr(-1.9, 1.9), .95, b + rr(-.7, .7), .34, .28, .34, pick(['#e2542d', '#f0b429', '#7fa83a', '#c22f3d', '#f2e3b8', '#7d3c83'])); solid(a, b, 4.4, 2, 1.2); glows.push([a, 2.3, b, 2.2, '#ffc46b']);
  }
}
{ // the big brick arcade, metro entrance, statue, storage tanks
  let [x, z] = MARKET; claim(x, z, 92, 66, 0); for (const s of [-1, 1]) { B(x + s * 26, z, 34, 62, 13, 1, '#a4543c'); gable(x + s * 26, 13, z, PI / 2, 63, 7, 35, '#5a4a46', '#a4543c'); } B(x, z - 4, 18, 50, 11, 0, '#5f6e7c'); gable(x, 11, z - 4, PI / 2, 50, 6, 18.4, '#9fc0cc', '#a4543c'); B(x, z + 25, 11, 11, 24, 1, '#a4543c', { shop: false }); gable(x, 24, z + 25, 0, 11.8, 7, 11.8, '#3f7f78', '#a4543c'); clockAt.push([x, 20, z + 25, 5.55, 5]); for (const s of [-1, 1]) shopSigns(x + s * 26, z, 0, 32, 62);
  [x, z] = METRO; claim(x, z, 20, 18, 0); for (const s of [-1, 1]) { S.box(x + s * 3, 0, z, .3, 1.2, 8, '#2d5fa6'); solid(x + s * 3, z, .4, 8, 1.3); } S.box(x, 3.2, z - 1, 7.4, .3, 9, '#e9edf2'); for (const s of [-1, 1]) for (const q of [-5, 3]) S.box(x + s * 3.4, 0, z + q, .25, 3.2, .25, '#2d5fa6'); S.box(x, 0, z - 4.6, 6, 3.2, .3, '#1c2126'); for (let k = 0; k < 6; k++) S.box(x, .02, z + 3 - k * 1.2, 5.6, .05 + k * .02, 1.1, k % 2 ? '#3a3f46' : '#23272d'); solid(x, z - 4.6, 6, .6, 3.3);
  [x, z] = STATUE; claim(x, z, 16, 14, 0); S.box(x, 0, z, 5, .5, 5, '#b9b2a6'); S.box(x, .5, z, 2.4, 3.4, 2.4, '#cfc4ae'); S.cyl(x, 3.9, z, .5, .34, 1.5, '#3f7f78', 8); S.cyl(x, 5.3, z, .34, .42, .9, '#3f7f78', 8); S.geo(new T.SphereGeometry(.28, 8, 6), mat4(x, 6.5, z), '#3f7f78'); S.box(x + .5, 5.9, z + .3, .2, 1.1, .2, '#3f7f78'); solid(x, z, 5, 5, .5); solid(x, z, 2.4, 2.4, 6.5);
  for (const [a, b, r] of M.tanks) { const t = X(a), u = Z(b), q = r * K * .88; claim(t, u, q * 2, q * 2, 0); S.cyl(t, 0, u, q, q, 11, '#b9bfc2', 24); S.cyl(t, 11, u, q, 1, 2, '#9aa2a6', 24); for (const y of [3, 7, 10.8]) S.cyl(t, y, u, q + .15, q + .15, .25, '#858d92', 24); solid(t, u, q * 1.8, q * 1.8, 11); }
}
{ // docks: big shed, cranes, containers, ships
  const [x, z] = spot(1055, 128); claim(x, z, 98, 46, 0); B(x, z, 88, 34, 13, 6, '#5f7387', { shop: false }); gable(x, 13, z, 0, 89, 4, 35, '#545c66', '#5f7387');
  const cr = new Batch(), Y = '#e8ac1c'; for (const a of [-7, 7]) { for (const b of [-6, 6]) cr.box(a, 0, b, 1, 22, 1, Y); cr.box(a, 8, 0, .8, .8, 12, Y).box(a, 21, 0, 1, 1.2, 14, Y); } cr.box(0, 22, -12, 2.4, 1.6, 52, Y).box(0, 21.4, 0, 15, 1.2, 1, Y).box(0, 23, 2, 1, 13, 1, Y).box(0, 20, -9, 2.6, 2, 3, '#f4ecdc').box(0, 10, -24, .15, 12, .15, '#333').box(0, 9, -24, 3, 1, 1.4, '#b3262e'); for (const s of [-1, 1]) cr.geo(new T.BoxGeometry(.3, .3, 29).rotateX(s * .43).translate(0, 29.4, 2 + s * 13.2), null, Y);
  const crG = cr.build(); for (const [a, b, r] of M.cranes) { const t = X(a), u = Z(b) + 3, o = add(crG, propMat); o.position.set(t, 0, u); o.rotation.y = r; for (const p of [-7, 7]) for (const q of [-6, 6]) { const e = loc(t, u, r, p, q); solid(e[0], e[1], 1.2, 1.2, 22); } claim(t, u, 17, 15, r); glows.push([t, 36, u, 4, '#ff3a30']); }
  const CONT = ['#b3402f', '#2d5f8f', '#3f7d5f', '#d98a1f', '#8d949c', '#7d4a52'], ry = .24;
  for (let a = 1100; a < 1290; a += 4.6) for (let b = 100; b < 236; b += 1.9) { const t = X(a), u = Z(b); if (Math.sin(a * .21) * Math.cos(b * .33 + a * .05) < .18 || !free(t, u, 6.6, 2.8, ry, ROAD | RAIL | BUILT | SHORE)) continue; claim(t, u, 6.1, 2.4, ry); const n = 1 + (R() * 3 | 0); for (let k = 0; k < n; k++) { S.box(t, k * 2.6, u, 6.1, 2.55, 2.44, pick(CONT), ry); LB(t, u, ry, 3.07, k * 2.6 + .1, 0, .06, 2.3, 2.2, '#d8d4cc'); } solid(t, u, 6.1, 2.44, n * 2.6, -1, ry); }
  const ship = (x, z, ry, L, W, hull, cargo) => {
    const g = new Batch(), s = new T.Shape([[-L / 2, -W / 2], [L * .32, -W / 2], [L / 2, 0], [L * .32, W / 2], [-L / 2, W / 2]].map(p => new T.Vector2(...p))); g.geo(new T.ExtrudeGeometry(s, { depth: 8, bevelEnabled: false }).rotateX(-PI / 2), mat4(0, -4, 0), hull); g.box(0, -4.2, 0, L * .7, 1.6, W + .1, '#7a2a20');
    g.box(-L * .4, 4, 0, L * .12, 10, W * .8, '#f2efe8').box(-L * .38, 11, 0, L * .07, 2, W * .95, '#26343f').cyl(-L * .45, 14, 0, 1.4, 1.2, 5, '#d98a1f', 10); for (let a = -L * .28; a < L * .3; a += 6.6) for (let b = -W / 2 + 1.9; b < W / 2 - 1; b += 2.6) for (let k = 0; k < cargo; k++) if (R() < .85 - k * .2) g.box(a, 4 + k * 2.6, b, 6.1, 2.5, 2.44, pick(CONT));
    const o = add(g.build(), propMat); o.position.set(x, -2, z); o.rotation.y = ry; }; ship(X(1156), Z(46), -1.25, 96, 17, '#3a4450', 3); ship(X(1284), Z(176), 1.33, 76, 14, '#b3302a', 2);
}
// --- streets lined with houses, shops and sheds
const hedge = ['#4f7a35', '#5c8a3c', '#476f31'], up = (x, z, ry, a, b, y) => { const p = loc(x, z, ry, a, b); return [p[0], y, p[1]]; };
const garden = (x, z, ry, w, d, set, c) => { const b = d / 2 + set + .15, g = hedge.includes(c), h = g ? 1.05 : .75, l = w - 1.5, p = loc(x, z, ry, -.75, b), q = loc(x, z, ry, w / 2 - .7, d / 2 + set / 2 + .2); LB(x, z, ry, -.75, 0, b, l, h, g ? .6 : .24, c); solid(p[0], p[1], l, g ? .6 : .24, h, -1, ry); patch(yard, q[0], q[1], Math.sin(ry), Math.cos(ry), set + 1, 1.1, '#cfc8ba', 3); };
const raise = (x, z, w, d, ry, zn, o, core, set) => {
  if (zn === 'centre') {
    const tall = R() < .07 && w > 16 && d > 14, st = tall ? pick([3, 0, 1]) : pick([1, 1, 1, 3, 1]), c = st === 0 ? pick(GLASS) : st === 3 ? pick(STONE) : pick(R() < .6 ? BRICK : STONE), h = tall ? rr(34, 50) : rr(9.5, 14) + core * rr(1, 14);
    B(x, z, w, d, h, st, c, { ry }); shopSigns(x, z, ry, w, d);
    if (!tall && h < 17 && R() < .42) { gable(x, h, z, ry, w + .4, rr(3, 4.5), d + .6, pick(SLATE), c); stack(...up(x, z, ry, w / 2 - 1.2, 0, h + 2.2), ry, c); }
    else { parapet(x, z, w, d, h, st === 1 ? pick(STONE) : '#a8a197', ry); for (let k = 0; k < 1 + w * d / 170; k++) LB(x, z, ry, rr(-.3, .3) * w, h, rr(-.3, .3) * d, rr(1.4, 3), rr(1, 2.4), rr(1.4, 3), pick(['#b9bcc0', '#9aa0a6', '#8d8577'])); }
  } else if (zn === 'old') {
    const st = pick([7, 7, 1, 2]), shop = st !== 2 && R() < .6, h = rr(6.8, 9.4), c = st === 7 ? pick(CREAM) : pick(R() < .7 ? BRICK : CREAM), front = R() < .35; B(x, z, w, d, h, st, c, { ry, shop }); if (shop) shopSigns(x, z, ry, w, d, st === 7);
    if (front) gable(x, h, z, ry + PI / 2, d + .8, w * .5, w + .5, pick(TILE), c); else gable(x, h, z, ry, w + .1, rr(3.2, 4.4), d + .9, pick(TILE), c); if (R() < .8) stack(...up(x, z, ry, w / 2 - .8, 0, h + (front ? 1 : 2.4)), ry, pick(BRICK));
  } else if (zn === 'west') {
    const h = 5.8 + (o.h > .75 ? 2.6 : 0), c = o.h < .2 ? pick(CREAM) : o.b; B(x, z, w, d, h, 2, c, { ry }); gable(x, h, z, ry, w + .02, 2.9, d + .7, o.sl, o.b); stack(...up(x, z, ry, w / 2 - .5, 0, h + 1.9), ry, o.b); garden(x, z, ry, w, d, set, '#8f4436');
  } else if (zn === 'industry' || zn === 'docks') {
    const c = pick(R() < .6 ? TIN : BRICK), h = rr(6.5, 12); B(x, z, w, d, h, 6, c, { ry, shop: false }); if (R() < .7) gable(x, h, z, ry, w + .4, rr(1.6, 2.8), d + .5, pick(['#6d747a', '#565b61', '#7c6f63', '#868d90']), c); else { parapet(x, z, w, d, h, '#a8a197', ry); for (let k = 0; k < 3; k++) LB(x, z, ry, rr(-.35, .35) * w, h, rr(-.3, .3) * d, 2.4, 1.6, 2.4, '#9aa0a6'); }
    if (zn === 'industry' && R() < .12) { const p = loc(x, z, ry, w / 2 - 2.5, -d / 2 + 2.5); S.cyl(p[0], 0, p[1], 1.7, 1.1, rr(24, 34), '#8f4a38', 12); }
  } else {
    const two = w > 10, h = 5.5, c = R() < .35 ? pick(CREAM) : o.b, roof = zn === 'oak' ? o.t : R() < .6 ? o.sl : o.t; B(x, z, w, d, h, 2, c, { ry }); gable(x, h, z, ry, w + .5, 3.1, d + .9, roof, o.b); stack(...up(x, z, ry, two ? 0 : w / 2 - 1, 0, h + 2.2), ry, o.b);
    for (const s of two ? [-1, 1] : [1]) { const a = s * w * .29; LB(x, z, ry, a, 0, d / 2 + .5, 2.5, 2.7, 1.1, '#f2ead9'); LB(x, z, ry, a, 1, d / 2 + 1.07, 2.1, 1.2, .06, '#3a4a55'); LB(x, z, ry, a, 2.7, d / 2 + .5, 2.7, .25, 1.3, roof); } garden(x, z, ry, w, d, set, R() < .6 ? pick(hedge) : '#a87f62');
  }
};
for (const e of [...G.edges].sort((a, b) => a.c - b.c)) {
  if (e.c > 3) continue;
  for (const d of [0, 1]) {
    let s = 1, run = 0, o = {};
    while (s < e.len - 3) {
      const q0 = G.lane(e, d, s, e.hw + 10), zn = zoneAt(q0[0], q0[1]); if (run-- <= 0) { if (zn === 'west' && o.was) s += 3; run = zn === 'west' ? 4 + R() * 4 | 0 : 2 + R() * 4 | 0; o = { h: R(), b: pick(BRICK), t: pick(TILE), sl: pick(SLATE) }; }
      let w, dp, set, gap = .05; const core = 1 - smooth(60, 420, Math.hypot(q0[0] - X(590), q0[1] - Z(430)));
      if (zn === 'centre') { w = rr(12, 25); dp = rr(14, 23); set = .2; gap = R() < .3 ? rr(1.5, 4) : .05; }
      else if (zn === 'old') { w = rr(6, 9.4); dp = rr(8.5, 12); set = .25; }
      else if (zn === 'west') { w = 6.4; dp = 9; set = 2.8; }
      else if (zn === 'industry' || zn === 'docks') { w = rr(18, 38); dp = rr(16, 30); set = rr(2, 5); gap = rr(3, 9); }
      else { w = R() < .22 ? 9 : 13.6; dp = 9; set = 5; gap = rr(2.6, 4.2); }
      let ok = false;
      for (const f of ['west', 'east', 'oak'].includes(zn) ? [1, .8] : [1, .72, .5]) {
        const D = dp * f, q = G.lane(e, d, s + w / 2, e.hw + e.sw + set + D / 2 + 1.1), ry = ryOf(q[2], q[3]), x = q[0], z = q[1]; if (x < B0.x0 || x > B0.x1 || z < B0.z0 || z > B0.z1 || !free(x, z, w - .3, D + .4, ry)) continue;
        ok = true; claim(x, z, w, D, ry); raise(x, z, w, D, ry, zn, o, core, set); break;
      }
      o.was = ok; s += ok ? w + gap : 2.5;
    }
  }
}
{ // --- fill the middle of big blocks
  const pts = []; for (const e of G.edges) if (e.c < 4) for (let s = 6; s < e.len; s += 14) pts.push(G.at(e, s));
  for (let k = 0; k < 14000; k++) {
    const x = rr(B0.x0 + 10, B0.x1 - 10), z = rr(B0.z0 + 10, B0.z1 - 10); if (at(x, z) !== LAND) continue; const zn = zoneAt(x, z); if (!['centre', 'industry', 'docks', 'old'].includes(zn)) continue;
    let best = 1e9, f; for (const p of pts) { const q = (p[0] - x) ** 2 + (p[1] - z) ** 2; if (q < best) { best = q; f = p; } }
    const big = zn === 'industry' || zn === 'docks', w = big ? rr(14, 30) : zn === 'old' ? rr(6, 9) : rr(9, 18), d = big ? rr(12, 24) : zn === 'old' ? rr(7, 10) : rr(9, 16), ry = ryOf(f[2], f[3]), g = big ? 7 : 2.4; if (best > 130 ** 2 || !free(x, z, w + g, d + g, ry)) continue; claim(x, z, w, d, ry);
    if (zn === 'centre') { const h = rr(7, 15); B(x, z, w, d, h, 1, pick(BRICK), { ry, shop: false }); parapet(x, z, w, d, h, '#a8a197', ry); } else raise(x, z, w, d, ry, zn, { h: .5, b: pick(BRICK), t: pick(TILE), sl: pick(SLATE) }, 0, 0);
  }
}
//FACADE
{ // pitched roofs, gable ends, chimneys
  const r = new Batch(), e = new Batch(), v = (x, y, z) => new V3(x, y, z); r.quad(v(-.5, 0, .5), v(1, 0, 0), v(0, 1, -.5), '#fff'); r.quad(v(.5, 0, -.5), v(-1, 0, 0), v(0, 1, .5), '#e8e8e8');
  for (const a of [[.5, 0, .49, .5, 0, -.49, .5, .98, 0], [-.5, 0, -.49, -.5, 0, .49, -.5, .98, 0]]) { const q = new T.BufferGeometry(); q.setAttribute('position', new T.Float32BufferAttribute(a, 3)); q.computeVertexNormals(); e.geo(q, null, '#fff'); }
  chunk(r.build(), propMat, roofs, { cell: 300 }); chunk(e.build(), lam(), roofs.map(o => ({ m: o.m, c: o.wall })), { cell: 300, cast: false });
  const c = new Batch(); c.box(0, 0, 0, .8, 2.3, 1.3, '#fff').box(0, 2.3, 0, .95, .15, 1.45, '#ddd'); for (const s of [-.35, .35]) c.cyl(0, 2.45, s, .14, .11, .5, '#c9764f', 6); c.box(.3, 2.4, 0, .04, 1.7, .04, '#333').box(.3, 3.9, 0, 1.1, .03, .03, '#333'); for (let k = 0; k < 4; k++) c.box(-.15 + k * .25, 3.88, 0, .02, .02, .5, '#333'); chunk(c.build(), lam(), stacks, { far: 520 });
}
const signM = new T.MeshLambertMaterial({ map: signT, emissiveMap: signT, emissive: 0xffffff, emissiveIntensity: 0 });
add(signs.build(), signM, false); layer(yard, paving, -24);

// ---------- clock faces ----------
const clockC = document.createElement('canvas'); clockC.width = clockC.height = 256; const clockT = new T.CanvasTexture(clockC); clockT.colorSpace = T.SRGBColorSpace;
const clockM = new T.MeshLambertMaterial({ map: clockT, emissiveMap: clockT, emissive: 0xffffff, emissiveIntensity: 0 });
{ const b = new Batch(); for (const [x, y, z, o, s] of clockAt) for (const [a, c] of [[1, 0], [0, 1], [-1, 0], [0, -1]]) board(b, x + a * o, y, z + c * o, a, c, s, s); add(b.build(), clockM, false); }
//DRAWCLOCK
