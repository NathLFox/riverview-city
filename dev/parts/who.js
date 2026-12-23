// ---------- the other players on the maps, in their jacket colours ----------
const WHO = { dot: 13, edge: 24 }; // size on the small map, and how far edge arrows sit from its rim
const headed = m => m.car ? Math.atan2(Math.cos(m.car.ry), Math.sin(m.car.ry)) : Math.atan2(Math.sin(m.face), -Math.cos(m.face)); // clockwise from north
const myCol = () => net.role ? worn : '#e0252d';
const whoDot = (g, x, y, s, m) => { // a dot with a nose pointing the way they face
  g.save(); g.translate(x, y); g.rotate(headed(m)); g.lineJoin = 'round'; g.strokeStyle = '#fff'; g.lineWidth = s * .5; g.fillStyle = m.col; g.beginPath(); g.arc(0, 0, s * .8, -PI * .28, PI * 1.28); g.lineTo(0, -s * 1.7); g.closePath(); g.stroke(); g.fill(); g.restore();
};
const words = (g, s, x, y, size) => { g.font = '700 ' + size + 'px "Barlow Condensed","Arial Narrow",Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.strokeStyle = '#14161a'; g.lineWidth = size * .28; g.strokeText(s, x, y); g.fillStyle = '#fff'; g.fillText(s, x, y); };
const farText = d => d < 1000 ? Math.round(d / 10) * 10 + ' m' : (d / 1000).toFixed(1) + ' km';
const whoMini = () => { // anyone off the edge of the small map gets an arrow on its rim
  const { width: W, height: H } = mg.canvas, cx = W / 2, cy = H / 2, k = MINI.k, used = [];
  for (const m of mates) {
    if (m.car && m.car === me.car) continue; const dx = m.x - me.x, dz = m.z - me.z, d = Math.hypot(dx, dz), f = Math.min((cx - WHO.edge) / (Math.abs(dx) * k || 1e-6), (cy - WHO.edge) / (Math.abs(dz) * k || 1e-6)); if (f >= 1) { whoDot(mg, cx + dx * k, cy + dz * k, WHO.dot, m); continue; }
    const x = cx + dx * k * f, y = cy + dz * k * f; mg.save(); mg.translate(x, y); mg.rotate(Math.atan2(dx, -dz)); mg.beginPath(); mg.moveTo(0, -18); mg.lineTo(15, 11); mg.lineTo(-15, 11); mg.closePath(); mg.lineJoin = 'round'; mg.strokeStyle = '#fff'; mg.lineWidth = 7; mg.stroke(); mg.fillStyle = m.col; mg.fill(); mg.restore();
    let tx = clamp(x - dx / d * 62, 46, W - 46), ty = clamp(y - dz / d * 38, 18, H - 18); for (let n = 0; n < 8 && used.some(u => Math.abs(u[0] - tx) < 74 && Math.abs(u[1] - ty) < 26); n++) ty += ty < cy ? 26 : -26; used.push([tx, ty]); words(mg, farText(d), tx, ty, 26);
  }
};
const wg = $('whoc').getContext('2d'); $('whoc').width = mapC.width; $('whoc').height = mapC.height;
const whoMap = () => { // you and everyone else on the big map, over the place names; sizes are in screen pixels
  const px = mapC.width / ($('whoc').clientWidth || mapC.width), at = o => [clamp(mx(o.x) * MS, 12 * px, mapC.width - 12 * px), clamp(mz(o.z) * MS, 12 * px, mapC.height - 12 * px)], used = []; wg.clearRect(0, 0, mapC.width, mapC.height);
  const p = at(me); for (const m of mates) if (!(m.car && m.car === me.car)) whoDot(wg, ...at(m), 7 * px, m); arrow(wg, ...p, 11 * px, myCol());
  if (!mates.length) return; const all = [[me, 'You'], ...mates.map(m => [m, m.name])], dots = all.map(([o]) => at(o)), hit = (a, b) => Math.abs(a[0] - b[0]) < a[2] + b[2] && Math.abs(a[1] - b[1]) < a[3] + b[3];
  all.forEach(([o, s], i) => { // a name goes below its dot, or wherever beside it is clear of the other dots and names
    const [x, y] = dots[i], h = 9 * px; wg.font = '700 ' + 17 * px + 'px "Barlow Condensed","Arial Narrow",Arial'; const w = wg.measureText(s).width / 2 + 3 * px, cost = b => (b[0] < b[2] || b[0] > mapC.width - b[2] || b[1] < h || b[1] > mapC.height - h ? 9 : 0) + used.filter(u => hit(b, u)).length * 3 + dots.filter((d, k) => k !== i && hit(b, [d[0], d[1], 9 * px, 9 * px])).length;
    let best, least = 1e9; for (const [a, c] of [[0, 1], [0, -1], [1, 0], [-1, 0], [1, 1], [-1, 1], [1, -1], [-1, -1]]) { const b = [x + a * (w + (c ? 6 : 13) * px), y + c * (a ? 16 : 22) * px, w, h], k = cost(b); if (k < least) { least = k; best = b; } }
    used.push(best); words(wg, s, best[0], best[1], 17 * px);
  });
};
