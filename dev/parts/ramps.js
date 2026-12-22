// ---------- stunt ramps, fitted into open ground once everything else is in place ----------
const RAMPS = []; // x,z is the middle of the foot; it climbs along ry
const rampPart = (r, x, z) => { const dx = x - r.x, dz = z - r.z; return [dx * r.c - dz * r.s, dx * r.s + dz * r.c]; };
const rampUp = (x, z, y) => { // height of any ramp here that a wheel or foot at height y could be on
  let h = 0; for (const r of RAMPS) { if (Math.abs(x - r.x) > 16 || Math.abs(z - r.z) > 16) continue; const [u, w] = rampPart(r, x, z); if (u < 0 || u > r.l || Math.abs(w) > r.w / 2) continue; const q = r.h * Math.pow(u / r.l, 1.5); if (q > h && q <= y + .8) { h = q; rampUp.on = r; rampUp.slope = 1.5 * r.h / r.l * Math.sqrt(u / r.l); } } return h;
};
{
  let seed = 1996; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (const t of trees) { const x = t.m.elements[12], z = t.m.elements[14]; t.b = near(x, z).find(b => b.w === .3 && b.x === x && b.z === z); }
  const owner = new Map(trees.map(t => [t.b, t]));
  const clear = (x, z, ry, from, to, w, ramps, wetFrom) => { // is there a straight, open run here? gives back the trees in the way
    const cut = new Set();
    for (let u = from; u <= to; u += 2.5) for (const v of [-w / 2, 0, w / 2]) {
      const p = loc(x, z, ry, u, v), b = at(p[0], p[1]), on = ramps.some(([a, c]) => u > a - 2 && u < c + 2); if (u > wetFrom) { if (b & (LAND | ROAD)) return null; continue; }
      if (!(b & LAND) || b & (RAIL | BUILT) || (on && b & (ROAD | SOFT)) || p[0] < B0.x0 + 8 || p[0] > B0.x1 - 8 || p[1] < B0.z0 + 8 || p[1] > B0.z1 - 8) return null;
      for (const q of near(p[0], p[1])) if (q.y0 < 4 && pushOut(q, p[0], p[1], 1.4)) { if (owner.has(q)) cut.add(owner.get(q)); else return null; }
    } return cut;
  };
  const find = (px, py, rad, from, to, w, ramps, wetFrom = 1e9, tries = 5000) => { let best; for (let i = 0; i < tries; i++) { const a = rnd() * PI * 2, d = Math.sqrt(rnd()) * rad * K, x = X(px) + Math.cos(a) * d, z = Z(py) + Math.sin(a) * d, ry = rnd() * PI * 2, cut = clear(x, z, ry, from, to, w, ramps, wetFrom); if (cut && (!best || cut.size < best.cut.size)) { best = { x, z, ry, cut }; if (!cut.size) break; } } return best; };
  const fell = cut => { for (const t of cut) { unsolid(t.b); trees.splice(trees.indexOf(t), 1); } };
  const build = (x, z, ry, w, l, h) => {
    const r = { x, z, ry, w, l, h, c: Math.cos(ry), s: Math.sin(ry) }, b = new Batch(), N = 10, H = i => h * Math.pow(i / N, 1.5), V = (u, y, v) => new V3(u, y, v); RAMPS.push(r);
    for (let i = 0; i < N; i++) {
      const u0 = l * i / N, du = l / N, y0 = H(i) + .02, dy = H(i + 1) - H(i); b.quad(V(u0, y0, w / 2), V(du, dy, 0), V(0, 0, -w), i % 2 ? '#a9763f' : '#b98549');
      for (const s of [-1, 1]) { b.quad(V(u0, y0 + .015, s > 0 ? w / 2 : -w / 2 + .45), V(du, dy, 0), V(0, 0, -.45), i % 2 ? '#f2c11d' : '#1b1b1d'); b.box(u0 + du / 2, 0, s * (w / 2 - .06), du, Math.max(.02, (H(i) + H(i + 1)) / 2 - .04), .1, i % 2 ? '#f2c11d' : '#1b1b1d'); }
    }
    for (const s of [-1, 0, 1]) b.box(l - .12, 0, s * (w / 2 - .12), .18, h - .05, .18, '#6b4a2b'); b.box(l - .12, h * .45, 0, .12, .2, w, '#6b4a2b').box(l - .1, h - .28, 0, .12, .28, w, '#c9222a');
    const o = add(b.build(), propMat); o.position.set(x, 0, z); o.rotation.y = ry; let p = loc(x, z, ry, l - .15, 0); solid(p[0], p[1], .3, w, h - .12, -1, ry);
    for (let i = 3; i < N; i++) for (const s of [-1, 1]) { p = loc(x, z, ry, l * (i + .5) / N, s * (w / 2 - .1)); solid(p[0], p[1], l / N, .2, H(i) - .12, -1, ry); }
    claim(...loc(x, z, ry, l / 2, 0), l, w, ry);
  };
  { // the big one at Meadowbrook: over a row of parked cars and down the other side
    const gap = 19, l = 12, q = find(700, 800, 105, -62, l * 2 + gap + 30, 7, [[0, l * 2 + gap]], 1e9, 9000);
    if (q) {
      fell(q.cut); build(q.x, q.z, q.ry, 6, l, 3.1); const e = loc(q.x, q.z, q.ry, l * 2 + gap, 0); build(e[0], e[1], q.ry + PI, 7, l, 3); RAMPS.show = { x: q.x, z: q.z, ry: q.ry, l, gap };
      for (let i = 0; i < 7; i++) { const p = loc(q.x, q.z, q.ry, l + 2.3 + i * 2.4, 0), ry = q.ry + PI / 2, o = { m: mat4(p[0], 0, p[1], ry), c: CARC[(i * 5 + 1) % CARC.length], x: p[0], z: p[1], ry }; o.b = solid(p[0], p[1], 4, 1.75, 1.45, -1, ry); parked.push(o); }
    }
  }
  for (const [x, y, rad, n, h] of [[1150, 170, 130, 2, 2], [250, 500, 120, 2, 1.9], [590, 120, 100, 1, 1.9], [210, 800, 170, 2, 2], [560, 975, 90, 1, 2], [130, 70, 110, 1, 1.9], [1010, 860, 190, 2, 1.8], [1190, 500, 150, 1, 1.8], [760, 180, 90, 1, 1.8]]) for (let k = 0; k < n; k++) { const l = 7.5, q = find(x, y, rad, -32, l + 26, 5, [[0, l]]); if (q) { fell(q.cut); build(q.x, q.z, q.ry, 4.6, l, h); } }
  for (const [x, y, rad] of [[1180, 150, 170], [680, 700, 260], [420, 250, 260]]) { const l = 7.5, q = find(x, y, rad, -34, l + 24, 5, [[0, l]], l + 5, 12000); if (q) { fell(q.cut); build(q.x, q.z, q.ry, 4.6, l, 2); RAMPS.at(-1).wet = true; } } // and a few aimed at the water
}
