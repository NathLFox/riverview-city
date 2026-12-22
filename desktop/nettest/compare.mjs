// Compares what the host and the guest recorded at the same moments.
import fs from 'node:fs'; const [hf = 'host', gf = 'guest'] = process.argv.slice(2), dir = import.meta.dirname;
const H = JSON.parse(fs.readFileSync(`${dir}/${hf}.json`)), G = JSON.parse(fs.readFileSync(`${dir}/${gf}.json`)), h = H.script || {}, g = G.script || {};
console.log('host errors', H.errors, 'web', H.webRequests, H.failed || ''); console.log('guest errors', G.errors, 'web', G.webRequests, G.failed || '');
if (h.err || g.err || !h.rec || !g.rec) { console.log(h.err, h.status, g.err, g.status); process.exit(); }
const { rec: _a, ...hs } = h, { rec: _b, ...gs } = g; console.log('host:', JSON.stringify(hs)); console.log('guest:', JSON.stringify(gs));
const near = w => h.rec.reduce((a, b) => Math.abs(b.w - w) < Math.abs(a.w - w) ? b : a), pe = [], ce = [], ge = [], he = [];
for (const r of g.rec) { const R = near(r.w); if (Math.abs(R.w - r.w) > 120) continue; r.peds.forEach((p, i) => { if (p[0] > -1e3 && !p[2] && !R.peds[i][2]) pe.push(Math.hypot(p[0] - R.peds[i][0], p[1] - R.peds[i][1])); }); r.cars.forEach((c, i) => { if (c[0] > -1e3) ce.push(Math.hypot(c[0] - R.cars[i][0], c[1] - R.cars[i][1])); }); if (R.guest) ge.push(Math.hypot(r.me[0] - R.guest[0], r.me[1] - R.guest[1])); if (r.host) he.push(Math.hypot(r.host[0] - R.me[0], r.host[1] - R.me[1])); }
const st = a => { a.sort((x, y) => x - y); return a.length ? { n: a.length, median: +a[a.length >> 1].toFixed(2), p95: +a[Math.floor(a.length * .95)].toFixed(2), over8m: a.filter(x => x > 8).length, max: +a[a.length - 1].toFixed(1) } : null; };
console.log('people, guest vs host (m)', st(pe)); console.log('traffic, guest vs host (m)', st(ce)); console.log('guest, as the host sees them (m)', st(ge)); console.log('host, as the guest sees them (m)', st(he));
