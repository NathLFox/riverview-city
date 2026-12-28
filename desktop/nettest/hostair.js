(async () => { const r = riverview, wait = ms => new Promise(f => setTimeout(f, ms)), rec = [];
  r.net.name = 'Hosty'; await r.hostGame(); if (!r.net.host) return { err: 'host failed', status: r.net.status };
  const t0 = performance.now(); let p; while (!(p = [...r.net.peers.values()].find(q => q.m))) { if (performance.now() - t0 > 45000) return { err: 'nobody joined' }; await wait(200); }
  const m = p.m; { const s = r.mainX(600), q = r.mainAt(s), b = r.mainOff(s, 9); Object.assign(r.me, { x: b[0], z: b[1], y: q.h, fly: false, vx: 0, vz: 0, vy: 0 }); }
  for (let k = 0; k < 110; k++) { await wait(110); if (k === 8) ; rec.push({ w: Date.now(), me: [r.me.x, r.me.z], guest: [m.x, m.z, !!m.car], peds: r.peds.map(q => [q.x, q.z, !!q.rag]), cars: r.cars.map(c => [c.x, c.z, c.y || 0]) }); }
  await wait(4000); const left = !r.net.peers.size || ![...r.net.peers.values()].some(q => q.m);
  return { stat: r.net.stat, rec, guestName: m.name, guestCol: m.col, theyLeftCleanly: left, matesAfter: r.mates.length };
})()
