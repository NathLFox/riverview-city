(async () => { const r = riverview, wait = ms => new Promise(f => setTimeout(f, ms)), rec = [];
  r.net.name = 'Guesty'; const t0 = performance.now(); while (!r.net.guest) { if (!r.net.role) r.joinGame('127.0.0.1'); if (performance.now() - t0 > 40000) return { err: 'could not join', status: r.net.status }; await wait(600); }
  await wait(1500); const host = r.mates.find(m => m.id === 'host'), meet = host ? Math.hypot(host.x - r.me.x, host.z - r.me.z) : -1;
  { const s = r.mainX(598), q = r.mainAt(s), b = r.mainOff(s, 9); Object.assign(r.me, { x: b[0], z: b[1], y: q.h, fly: false, vx: 0, vz: 0, vy: 0 }); } await wait(2500);
  for (let k = 0; k < 80; k++) { await wait(110); rec.push({ w: Date.now(), me: [r.me.x, r.me.z], host: host ? [host.x, host.z] : null, peds: r.peds.map(q => [q.x, q.z, !!q.rag]), cars: r.cars.map(c => [c.x, c.z, c.y || 0]) }); }
  const shown = r.peds.filter(q => q.x > -1e3).length, carsShown = r.cars.filter(c => c.x > -1e3).length, players = r.mates.map(m => m.name);
  r.leaveGame(); await wait(1500); const after = { guest: r.net.guest, peopleBack: r.peds.filter(q => q.x > -1e3).length, carsBack: r.cars.filter(c => c.x > -1e3).length };
  const gs = (r.net.stat?.gaps || []).slice().sort((a, b) => a - b); return { gaps: { n: gs.length, median: gs[gs.length >> 1], p95: gs[Math.floor(gs.length * .95)], max: gs.at(-1), over300ms: gs.filter(x => x > .3).length }, rec, meetMetres: meet, shown, carsShown, players, after, editButtonHidden: null };
})()
