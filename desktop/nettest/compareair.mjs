// heights of the traffic, host against guest, for the A road run (hostair, guestair)
import fs from 'node:fs'; const J = f => JSON.parse(fs.readFileSync(`${import.meta.dirname}/${f}.json`)).script, h = J('hostair'), g = J('guestair'); let n = 0, up = 0, bad = 0, worst = 0;
for (const r of g.rec) { const R = h.rec.reduce((a, b) => Math.abs(b.w - r.w) < Math.abs(a.w - r.w) ? b : a); if (Math.abs(R.w - r.w) > 80) continue; r.cars.forEach((c, i) => { const H = R.cars[i]; if (c[0] < -1e3 || Math.hypot(c[0] - H[0], c[1] - H[1]) > 8) return; n++; if (H[2] > 2) up++; const d = Math.abs(c[2] - H[2]); worst = Math.max(worst, d); if (d > .5) bad++; }); }
console.log('heights compared', n, 'raised', up, 'wrong by over half a metre', bad, 'worst', worst.toFixed(2));
