(async () => { const r = riverview, wait = ms => new Promise(f => setTimeout(f, ms)), log = [];
  r.net.name = 'Hosty'; await r.hostGame(); const t0 = performance.now(); let p; while (!(p = [...r.net.peers.values()].find(q => q.m))) { if (performance.now() - t0 > 45000) return { err: 'nobody joined' }; await wait(200); }
  const m = p.m, loose0 = r.loose.length; await wait(1500); await claude.use('db').then(d => d.collection('edits').doc('s98').set({ items: {} })); // change the world while they're here
  for (let k = 0; k < 40; k++) { await wait(250); log.push({ w: Date.now(), car: !!m.car, carAt: m.car ? [m.car.x, m.car.z, m.car.v.length()] : null, loose: r.loose.length, left: r.left.filter(V => V.from === m.id).length, gone: r.parked.filter(V => V.gone).length }); }
  await wait(5000); return { log, wrecksMade: Math.max(...log.map(l => l.loose)) - loose0, guestLeftCarHere: log.at(-1).left, sawThemDrive: log.some(l => l.car && l.carAt[2] > 3), parkedGone: log.at(-1).gone };
})()
