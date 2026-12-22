// After host8/guest8 (joining by code): node desktop/nettest/compare8.mjs
import fs from 'node:fs'; const rd = n => JSON.parse(fs.readFileSync(import.meta.dirname + '/' + n + '.json', 'utf8')), H = rd('host8'), G = rd('guest8');
for (const [n, j] of [['host', H], ['guest', G]]) { const { script, ...r } = j, { rows, ...s } = script || {}; console.log(n, JSON.stringify({ errors: r.errors, failed: r.failed, ms: r.msPerFrame, web: r.webRequests }), JSON.stringify(s, null, 1)); }
const med = a => a.sort((x, y) => x - y)[a.length >> 1]?.toFixed(2), hr = H.script?.rows || [], gr = G.script?.rows || [], P = [], C = [], me = [];
for (const h of hr) { const g = gr.reduce((b, q) => !b || Math.abs(q.at - h.at) < Math.abs(b.at - h.at) ? q : b, null); if (!g || Math.abs(g.at - h.at) > 80) continue; for (const [k, L] of [['peds', P], ['cars', C]]) h[k].forEach((a, i) => { const b = g[k][i]; if (b[0] > -5000 && Math.hypot(a[0] - b[0], a[1] - b[1]) < 25) L.push(Math.hypot(a[0] - b[0], a[1] - b[1])); }); }
console.log({ peopleMetresApart: med(P), n: P.length, trafficMetresApart: med(C), m: C.length });
