// Turns the traced roads into streets and junctions that cars and people can follow.
function roadGraph(M) {
  const X = p => [(p[0] - M.CX) * M.K, (p[1] - M.CY) * M.K], hyp = Math.hypot;
  const roads = M.roads.map(r => ({ c: r.c, rural: r.rural, village: r.village, p: r.p.map(X) }));
  const proj = (p, a, b) => { const dx = b[0] - a[0], dz = b[1] - a[1], L = dx * dx + dz * dz, t = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dz) / L)); return [a[0] + dx * t, a[1] + dz * t, t]; };
  // join loose ends to the street they nearly touch
  for (const r of roads) for (const e of [0, r.p.length - 1]) { let best = 16, at; for (const o of roads) if (o !== r) for (let i = 0; i < o.p.length - 1; i++) { const q = proj(r.p[e], o.p[i], o.p[i + 1]), d = hyp(q[0] - r.p[e][0], q[1] - r.p[e][1]); if (d < best) { best = d; at = q; } } if (at) r.p[e] = [at[0], at[1]]; }
  const cuts = roads.map(r => r.p.map((p, i) => ({ t: i, p, j: i === 0 || i === r.p.length - 1 })));
  for (let a = 0; a < roads.length; a++) for (let b = a + 1; b < roads.length; b++) for (let i = 0; i < roads[a].p.length - 1; i++) for (let k = 0; k < roads[b].p.length - 1; k++) {
    const p = roads[a].p[i], q = roads[a].p[i + 1], r = roads[b].p[k], s = roads[b].p[k + 1], ux = q[0] - p[0], uz = q[1] - p[1], vx = s[0] - r[0], vz = s[1] - r[1], d = ux * vz - uz * vx; if (Math.abs(d) < 1e-6) continue;
    const t = ((r[0] - p[0]) * vz - (r[1] - p[1]) * vx) / d, w = ((r[0] - p[0]) * uz - (r[1] - p[1]) * ux) / d, e = .5 / hyp(ux, uz), f = .5 / hyp(vx, vz);
    if (t < -e || t > 1 + e || w < -f || w > 1 + f) continue; const at = [p[0] + ux * t, p[1] + uz * t]; cuts[a].push({ t: i + t, p: at, j: true }); cuts[b].push({ t: k + w, p: at, j: true });
  }
  const nodes = [], nodeAt = p => { let n = nodes.find(n => hyp(n.x - p[0], n.z - p[1]) < 15); if (!n) nodes.push(n = { x: p[0], z: p[1], arms: [], id: nodes.length }); return n; };
  const HW = [0, 6.4, 5.4, 4.5, 2.2], SW = [0, 3.4, 3, 2.8, .5], edges = [];
  const chaikin = a => { const o = [a[0]]; for (let i = 0; i < a.length - 1; i++) { const [p, q] = [a[i], a[i + 1]]; if (i) o.push([p[0] * .75 + q[0] * .25, p[1] * .75 + q[1] * .25]); if (i < a.length - 2) o.push([p[0] * .25 + q[0] * .75, p[1] * .25 + q[1] * .75]); } o.push(a[a.length - 1]); return o; };
  roads.forEach((r, ri) => { const c = cuts[ri].sort((a, b) => a.t - b.t); let cur = null, n0 = null;
    for (const q of c) { if (!n0) { n0 = nodeAt(q.p); cur = [[n0.x, n0.z]]; continue; } if (!q.j) { cur.push(q.p); continue; }
      const n = nodeAt(q.p); if (n === n0) continue; cur.push([n.x, n.z]); cur = cur.filter((p, i) => i === 0 || i === cur.length - 1 || (hyp(p[0] - n0.x, p[1] - n0.z) > 9 && hyp(p[0] - n.x, p[1] - n.z) > 9));
      let len = 0; for (let i = 1; i < cur.length; i++) len += hyp(cur[i][0] - cur[i - 1][0], cur[i][1] - cur[i - 1][1]);
      const same = edges.find(e => ((e.a === n0 && e.b === n) || (e.a === n && e.b === n0)) && Math.abs(e.len - len) < 25);
      if (!same) { const p = chaikin(chaikin(cur)), s = [0]; for (let i = 1; i < p.length; i++) s.push(s[i - 1] + hyp(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1])); edges.push({ id: edges.length, c: r.c, a: n0, b: n, p, s, len: s[s.length - 1], hw: HW[r.c], sw: r.rural ? .4 : SW[r.c], ...(r.rural ? { rural: true } : {}), ...(r.village ? { village: true } : {}) }); }
      n0 = n; cur = [[n.x, n.z]]; } });
  // position and heading part way along a street
  const at = (e, s) => { s = Math.max(0, Math.min(e.len, s)); let lo = 0, hi = e.s.length - 1; while (hi - lo > 1) { const m = lo + hi >> 1; if (e.s[m] <= s) lo = m; else hi = m; } const p = e.p[lo], q = e.p[hi], L = e.s[hi] - e.s[lo] || 1, t = (s - e.s[lo]) / L; return [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, (q[0] - p[0]) / L, (q[1] - p[1]) / L]; };
  // along a lane: dir 1 runs backwards, off is metres to the left of travel
  const lane = (e, dir, s, off) => { const [x, z, u, w] = at(e, dir ? e.len - s : s), k = dir ? -1 : 1, fx = u * k, fz = w * k; return [x + fz * off, z - fx * off, fx, fz]; };
  for (const e of edges) { e.a.arms.push({ e, dir: 0 }); e.b.arms.push({ e, dir: 1 }); e.trim = [0, 0]; e.walk = [[0, 0], [0, 0]]; }
  for (const n of nodes) { for (const a of n.arms) { const q = lane(a.e, a.dir, Math.min(12, a.e.len / 2), 0); a.ang = Math.atan2(q[1] - n.z, q[0] - n.x); } n.arms.sort((a, b) => a.ang - b.ang); const N = n.arms.length;
    n.arms.forEach((a, i) => { a.i = i; let trim = N > 1 ? 2 : 0; for (const side of [0, 1]) { const b = n.arms[(i + (side ? N - 1 : 1)) % N]; if (N < 2) continue; let th = side ? a.ang - b.ang : b.ang - a.ang; th = (th + Math.PI * 4) % (Math.PI * 2) || Math.PI * 2; const cut = (p, q) => th > 3.05 ? 0 : Math.max(0, Math.min(26, (q + p * Math.cos(th)) / Math.max(.2, Math.sin(th)))); trim = Math.max(trim, cut(a.e.hw, b.e.hw)); a.e.walk[a.dir][side] = Math.min(a.e.len * .45, cut(a.e.hw + 1.9, b.e.hw + 1.9)); } // side 0: clockwise neighbour on screen
      a.e.trim[a.dir] = Math.min(a.e.len * .42, trim + (N > 2 ? 3.4 : 0)); });
    n.signal = N > 2 && n.arms.filter(a => a.e.c === 1).length > 2; }
  for (const [x, y, R, r] of M.rings || []) { const p = X([x, y]), n = nodes.reduce((a, b) => hyp(b.x - p[0], b.z - p[1]) < hyp(a.x - p[0], a.z - p[1]) ? b : a); n.ring = { R, r }; n.signal = false; } // roundabouts
  return { nodes, edges, at, lane };
}
if (typeof module !== 'undefined') module.exports = roadGraph;
