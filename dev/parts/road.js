// ---------- kerbs: the road lies four inches lower than the pavement ----------
// Only the road goes down. Pavements, buildings and everything standing on them stay at height 0, so nothing anybody has placed or saved has moved.
const STEP = { drop: .1016, lip: .1, mouth: 3, stone: .28, long: .915 }; // how far down; how gently a foot or wheel goes over the edge; how long a side road takes to come back up; width and length of a kerbstone
const roadBits = new Map(), roadCell = (x, z) => Math.floor(x / 16) * 4096 + Math.floor(z / 16);
{
  const put = (b, x0, x1, z0, z1) => { const m = b.r + Math.max(STEP.mouth, b.s + 1.5); for (let i = Math.floor((Math.min(x0, x1) - m) / 16); i <= Math.floor((Math.max(x0, x1) + m) / 16); i++) for (let j = Math.floor((Math.min(z0, z1) - m) / 16); j <= Math.floor((Math.max(z0, z1) + m) / 16); j++) { const k = i * 4096 + j; let l = roadBits.get(k); if (!l) roadBits.set(k, l = []); l.push(b); } };
  for (const e of G.edges) if (e.c < 4) for (let i = 1; i < e.p.length; i++) { const [x, z] = e.p[i - 1], dx = e.p[i][0] - x, dz = e.p[i][1] - z; put({ x, z, dx, dz, q: dx * dx + dz * dz || 1, r: e.hw, s: e.sw }, x, x + dx, z, z + dz); }
  for (const n of G.nodes) { const a = n.arms.filter(a => a.e.c < 4); if (a.length) put({ x: n.x, z: n.z, dx: 0, dz: 0, q: 1, r: Math.max(...a.map(a => a.e.hw)), s: Math.max(...a.map(a => a.e.sw)) }, n.x, n.x, n.z, n.z); }
}
const roadOut = (x, z) => { // metres from the edge of the nearest street: less than nought on it
  const l = roadBits.get(roadCell(x, z)); let best = 99; if (l) for (const b of l) { const u = x - b.x, w = z - b.z, t = Math.max(0, Math.min(1, (u * b.dx + w * b.dz) / b.q)), d = Math.hypot(u - b.dx * t, w - b.dz * t) - b.r; if (d < best) { best = d; if (d < -STEP.lip) return d; } } return best;
};
const paveOut = (x, z) => { const l = roadBits.get(roadCell(x, z)); let best = 99; if (l) for (const b of l) { const u = x - b.x, w = z - b.z, t = Math.max(0, Math.min(1, (u * b.dx + w * b.dz) / b.q)); best = Math.min(best, Math.hypot(u - b.dx * t, w - b.dz * t) - b.r - b.s); } return best; }; // metres from the back of the nearest pavement
const MOUTH = [...ENTRY, ...PADDOCK].filter(q => !(q.h > .01) && roadOut(q.x, q.z) < STEP.mouth + 1); // where the raceway's own road meets a street, it slopes down to it
const inMouth = (x, z) => { let k = 0; for (const q of MOUTH) { const u = x - q.x, w = z - q.z; if (Math.abs(u) > 6 || Math.abs(w) > 6 || Math.abs(u * q.fx + w * q.fz) > .8) continue; k = Math.max(k, Math.min(1, (EW - Math.abs(u * q.fz - w * q.fx)) / STEP.lip)); } return k; };
const roadY = (x, z) => { // height of the ground here
  if (inYard(z)) { const o = Math.min(YARD.hw - Math.abs(z - YARD.z), x - YARD.x0 - 6, YARD.x1 - 6 - x); return o > 0 ? -STEP.drop * Math.min(1, o / STEP.lip) : 0; }
  const o = roadOut(x, z); if (o >= STEP.mouth) return 0; const y = o < 0 ? Math.min(1, -o / STEP.lip) : 0; if (o < -STEP.lip) return -STEP.drop;
  return -STEP.drop * Math.max(y, MOUTH.length ? inMouth(x, z) * (o <= 0 ? 1 : 1 - o / STEP.mouth) : 0);
};
const sit = m => { // stand a parked car on whatever is under its four wheels
  const e = m.elements, L = Math.hypot(e[0], e[2]) || 1, fx = e[0] / L, fz = e[2] / L, x = e[12], z = e[14], h = (u, v) => roadY(x + fx * u - fz * v, z + fz * u + fx * v), a = h(1.25, .72), b = h(1.25, -.72), c = h(-1.25, .72), d = h(-1.25, -.72);
  const X = new V3(fx, (a + b - c - d) / 5, fz).normalize(), W = new V3(-fz, (a + c - b - d) / 2.88, fx).normalize(); return m.makeBasis(X, new V3().crossVectors(W, X).normalize(), W).setPosition(x, (a + b + c + d) / 4, z);
};
const kerbT = canvasTex(512, 32, (g, w, h) => { // four stones in a row, with a joint between each
  for (let i = 0; i < 4; i++) { const v = [250, 238, 246, 232][i]; g.fillStyle = `rgb(${v},${v},${v - 3})`; g.fillRect(i * 128, 0, 128, h); for (let k = 0; k < 90; k++) { const d = v - 26 + (k * 37 + i * 11) % 44; g.fillStyle = `rgba(${d},${d},${d - 4},.5)`; g.fillRect(i * 128 + (k * 53 + i * 17) % 126, (k * 29) % 31, 2, 2); } g.fillStyle = '#6b665e'; g.fillRect(i * 128, 0, 3, h); }
}); kerbT.wrapS = kerbT.wrapT = T.RepeatWrapping;
const kerbFace = '#77726a', kerbTop = '#aeaaa2', LONG = STEP.long * 4;
const kerbLine = (b, p, w, col) => { // like ribbon, both sides at once, with the stones running along the street
  const k = C(col); let was, s = 0; const v = (q, u) => { b.p.push(q[0], 0, q[1]); b.n.push(0, 1, 0); b.c.push(k.r, k.g, k.b); b.u.push(u, .5); };
  for (let i = 0; i < p.length; i++) { const a = p[Math.max(0, i - 1)], c = p[Math.min(p.length - 1, i + 1)], L = Math.hypot(c[0] - a[0], c[1] - a[1]) || 1, nx = (c[1] - a[1]) / L * w, nz = -(c[0] - a[0]) / L * w; if (i) s += Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]); const now = [[p[i][0] - nx, p[i][1] - nz], [p[i][0] + nx, p[i][1] + nz], s / LONG]; if (was) for (const [q, u] of [[was[0], was[2]], [now[1], now[2]], [was[1], was[2]], [was[0], was[2]], [now[0], now[2]], [now[1], now[2]]]) v(q, u); was = now; }
};
const kerbRing = (b, x, z, r, col) => { const k = C(col), N = 28, turns = Math.max(1, Math.round(PI * 2 * r / STEP.long)) / 4; for (let i = 0; i < N; i++) { const a = i / N, c = (i + 1) / N; for (const [q, u] of [[null, a], [c, c], [a, a]]) { b.p.push(q === null ? x : x + Math.cos(q * PI * 2) * r, 0, q === null ? z : z + Math.sin(q * PI * 2) * r); b.n.push(0, 1, 0); b.c.push(k.r, k.g, k.b); b.u.push(u * turns, .5); } } };
// The road is cut into the ground: first its outline marks a hole at pavement height, then the kerb's face, the road and its markings are painted lower down and only inside the hole.
// So the near kerb hides the edge of the road, the far one shows its face, and junctions need no special corners.
// The road goes on first and counts each spot it covers, so nothing is painted twice: the face only fills what the road left (1), the markings only go on the road (2).
const inHole = (m, n = 1, count) => { Object.assign(m.material, { stencilWrite: true, stencilFunc: T.EqualStencilFunc, stencilRef: n, stencilZPass: count ? T.IncrementStencilOp : T.KeepStencilOp }); return m; };
const cutOut = (b, order) => { const m = add(b.build(), new T.MeshBasicMaterial({ colorWrite: false, depthWrite: false, depthFunc: T.AlwaysDepth, stencilWrite: true, stencilFunc: T.AlwaysStencilFunc, stencilRef: 1, stencilZPass: T.ReplaceStencilOp }), false, false); m.renderOrder = order; m.frustumCulled = false; return m; };
const low = () => { const b = new Batch(); b.y = -STEP.drop; return b; };
const mouths = (hole, rd) => { // the raceway's road, where it slopes down to a street
  for (const l of [ENTRY, PADDOCK]) for (let i = 1; i < l.length; i++) { const q = l[i - 1], r = l[i]; if (!MOUTH.includes(q) || !MOUTH.includes(r)) continue;
    const w = l === ENTRY ? EW : 3.4, P = (q, s) => { const x = q.x + q.fz * w * s, z = q.z - q.fx * w * s, o = roadOut(x, z); return [x, z, -STEP.drop * clamp(1 - o / STEP.mouth, 0, 1)]; }, a = P(q, -1), b = P(q, 1), c = P(r, 1), d = P(r, -1); if (Math.min(a[2], b[2], c[2], d[2]) > -.001) continue;
    for (const t of [[a, b, c], [a, c, d]]) { flatTri(hole, ...t.map(v => [v[0], v[1]]), '#fff', 9); flatTri(rd, ...t, '#fff', 9); } }
};
