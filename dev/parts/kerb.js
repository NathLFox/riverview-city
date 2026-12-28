// ---------- cars parked along a street sit with their kerbside wheels up over the kerb. Done once every one has its final shape, so wide and narrow ones line up ----------
const KERB = { over: .4, gap: .06 }; // how far the bodywork reaches past the edge of the road; the least room left beside lamp posts, phone boxes and the like
for (const p of parked) if (p.kerb) {
  const [nx, nz] = p.kerb, b = p.b, ob = p.ob, x = p.x, z = p.z, full = .95 + KERB.over - b.d, put = o => { b.x = x + nx * o; b.z = z + nz * o; }; unsolid(b); // built .95 in from the edge
  const hits = () => { for (let u = -b.w; u <= b.w + .01; u += b.w / 8) for (const v of [-b.d, 0, b.d]) { const a = b.x + u * b.c + v * b.s, c = b.z - u * b.s + v * b.c; if (near(a, c).some(q => q !== b && pushOut(q, a, c, KERB.gap))) return true; } return false; };
  let o = full; for (put(o); o > 0 && hits(); put(o)) o = Math.max(0, o - .05);
  hash(b); p.x = b.x; p.z = b.z; p.m.setPosition(p.x, 0, p.z); p.over = o - .95 + b.d; ob.spot = [ob.x, ob.z]; ob.x = p.x; ob.z = p.z; // spot: where it was first built, which its saved edits go by
}
