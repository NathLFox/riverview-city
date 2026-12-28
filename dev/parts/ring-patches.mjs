// roundabouts (ring.js). Run by p36.mjs after everything else
import fs from 'node:fs';
export default fix => {
  const [geo, paint, furn, signs, traffic] = fs.readFileSync('dev/parts/ring.js', 'utf8').split(/\/\/%%[A-Z]+%%\r?\n/);
  // where the road is
  fix('const roadBits = new Map(),', geo + 'const roadBits = new Map(),'); fix('const roadOut = (x, z) => { // metres', 'const roadOut = (x, z) => { const o = roadOut0(x, z), k = RINGS.length && ringNear(x, z); return k ? Math.max(Math.min(o, ringOut(k, x, z)), ringIsle(k, x, z)) : o; }, roadOut0 = (x, z) => { // metres');
  fix('const o = roadOut(x, z); if (o >= STEP.mouth) return 0;', 'const o = roadOut(x, z); if (o > .4 && RINGS.length) { const k = ringNear(x, z), r = k && Math.hypot(x - k.x, z - k.z); if (k && r < k.r) return domeAt(k, r); } if (o >= STEP.mouth) return 0;');
  // painting
  fix('const pt = (e, s, o) => G.lane(e, 0, s, o), white =', paint.trim() + '\n  const pt = (e, s, o) => G.lane(e, 0, s, o), white =');
  fix('const a = e.trim[0], b = e.len - e.trim[1], m = pt(', 'const a = e.a.ring ? armRing(e, 0).dash : e.trim[0], b = e.len - (e.b.ring ? armRing(e, 1).dash : e.trim[1]), m = pt('); fix('if (n.arms.length < 3) continue; const q = G.lane(e, d, e.len', 'if (n.arms.length < 3 || n.ring) continue; const q = G.lane(e, d, e.len');
  // what stands there
  fix('const outer = tracked([]), lands', signs + furn + 'const outer = tracked([]), lands');
  fix('berths.o = add(berths.build(), berthM, false);', 'berths.o = add(berths.build(), berthM, false); ringB.o = add(ringB.build(), new T.MeshLambertMaterial({ map: ringT, alphaTest: .5 }), false);');
  // driving
  fix('const phase = (n, t) =>', '//%%RINGTRIM%%\nconst phase = (n, t) =>'); const cut = traffic.indexOf('const RINGC'); fix('//%%RINGTRIM%%\n', traffic.slice(0, cut)); fix('const pathAt = (c, s) =>', traffic.slice(cut) + 'const pathAt = (c, s) =>');
  fix('for (const n of G.nodes) { // set the line back', 'for (const n of G.nodes) { if (n.ring) continue; // set the line back');
  fix('const arcAt = (t, s) => { ', 'const arcAt = (t, s) => { if (t.P) return ringAt(t, s); ');
  fix('const { p, q, k } = turnPlan(c, c.nx); c.fastFor = c.nx; c.fastOn = c.e; c.fast = arcOf(p, q, k).fast;', 'const { p, q, k } = turnPlan(c, c.nx); c.fastFor = c.nx; c.fastOn = c.e; c.fast = nodeOf(c.e, c.d).ring ? nodeOf(c.e, c.d).ring.F.fast : arcOf(p, q, k).fast;');
  fix('const turnClear = (c, nb, N) => { ', 'const turnClear = (c, nb, N) => { if (nodeOf(c.e, c.d).ring) { const w = ringWay(c, N), h = halfW(c); for (let s = 0; s <= w.L; s += 1.2) { const t = ringAt(w, s); for (const b of nb) if (pushOut(b, t[0], t[1], h)) return false; } return true; } ');
  fix('for (let u = 0; u <= 6.5; u += 1.1) {', 'const ring = c.turn.ring; for (let u = 0; u <= (ring ? 9.5 : 6.5); u += 1.1) {'); fix('if (c.yieldT > 4) continue;', 'if (c.yieldT > (ring ? 25 : 4)) continue;');
  fix('if (!c.turn && c.s > end - 30) {', 'if (!c.turn && c.s > end - 30 && n.ring) { c.full = ringFull(c, N, lanes); go = !c.full && !c.noWay && ringClear(c, n, busy[n.id], Math.max(0, end - c.s)); gap = Math.min(gap, ringTail(c, busy[n.id])); if (!go) gap = Math.min(gap, line = end - c.s); }\n    else if (!c.turn && c.s > end - 30) {');
  fix('D = Math.hypot(q[0] - p[0], q[1] - p[1]), arc = arcOf(p, q, Math.max(2.5, D * .4));', 'D = Math.hypot(q[0] - p[0], q[1] - p[1]), arc = n.ring ? ringWay(c, N, c.s) : arcOf(p, q, Math.max(2.5, D * .4)); if (n.ring) c.to2 = N.ring.a;');
  fix('bend: c.bend, ...arc };', 'bend: n.ring ? 0 : c.bend, ...arc };');
  // walking
  fix('const pedAt = p => { if (p.trail)', 'const pedAt = p => { if (p.arc) return arcPed(p); if (p.trail)'); fix('const aboutTurn = p => { if (p.trail)', 'const aboutTurn = p => { if (p.arc) arcBack(p); else if (p.trail)');
  fix('p.rag = p.mood = p.mull', 'p.arc = p.rag = p.mood = p.mull'); fix('p.lat = p.side ? 1 : -1; p.s = Math.random() * e.len; }', 'p.lat = p.side ? 1 : -1; p.s = Math.random() * e.len; const [a, b] = p.d ? [e.b, e.a] : [e.a, e.b]; p.s = clamp(p.s, a.ring ? a.ring.F.walk : 0, e.len - (b.ring ? b.ring.F.walk : 0)); }');
  fix("  else if (p.wait) {\n    go = d > .3;", "  else if (p.arc) { if (on) p.arc.s += p.v * dt; if (p.arc.s >= p.arc.L) { Object.assign(p, p.arc.to); p.arc = null; } }\n  else if (p.wait) {\n    go = d > .3;");
  fix('b = n.arms[(a.i + (p.side ? 1 : L - 1)) % L]; p.e = b.e;', 'b = n.arms[(a.i + (p.side ? 1 : L - 1)) % L]; if (n.ring && a.ring && b.ring) walkRing(p, n, a, b); p.e = b.e;');
  fix('Object.assign(p, { trail: to.trail || null, s: to.s,', 'Object.assign(p, { arc: null, trail: to.trail || null, s: to.s,');
  // the maps
  fix("  { const l = q => [q.x, q.z]; line(ENTRY.map(l), 10,", "  for (const k of RINGS) for (const [r, c] of [[k.R + 2.5, '#4a4a4e'], [k.R, '#e2e0da'], [k.r + 1.5, '#4a4a4e'], [k.r, '#5a8a30']]) { g.fillStyle = c; g.beginPath(); g.arc(k.x, k.z, r, 0, 7); g.fill(); if (r === k.R) for (const q of k.arms) line([[k.x, k.z], ringPt(k, q, k.F.out, 0)], q.hw * 2 + 1, c); }\n  { const l = q => [q.x, q.z]; line(ENTRY.map(l), 10,");
  fix('self.riverview = { ', 'self.riverview = { RINGS, RINGF, MINIF, RINGC, ringOut, ringIsle, ringWay, s1t, choose, ');
};
