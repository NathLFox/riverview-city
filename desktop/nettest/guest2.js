(async () => { const r = riverview, wait = ms => new Promise(f => setTimeout(f, ms)), log = []; let editsShown = 0; const show = self.rvEdits.show; self.rvEdits.show = a => { editsShown++; show(a); };
  r.net.name = 'Guesty'; const t0 = performance.now(); while (!r.net.guest) { if (!r.net.role) r.joinGame('127.0.0.1'); if (performance.now() - t0 > 40000) return { err: 'could not join', status: r.net.status }; await wait(600); }
  await wait(1000); const editsAtJoin = editsShown; const P = r.parked.filter(v => !v.gone && !v.k).sort((a, b) => Math.hypot(a.x - r.me.x, a.z - r.me.z) - Math.hypot(b.x - r.me.x, b.z - r.me.z))[0], pi = r.parked.indexOf(P);
  r.getIn({ V: P, from: 'parked' }); r.keys.KeyW = true; await wait(2500); r.keys.KeyW = false; const drove = Math.hypot(r.me.car.x - P.x, r.me.car.z - P.z);
  // line up behind a moving traffic car and run into it
  const c = r.cars.filter(c => c.x > -1e3 && c.v > 4).sort((a, b) => Math.hypot(a.x - r.me.x, a.z - r.me.z) - Math.hypot(b.x - r.me.x, b.z - r.me.z))[0], ci = r.cars.indexOf(c), V = r.me.car, fx = Math.cos(c.ry), fz = -Math.sin(c.ry);
  r.upright(V, c.x - fx * 9, c.z - fz * 9); V.ry = c.ry; V.q.setFromAxisAngle({ x: 0, y: 1, z: 0 }, c.ry); V.v.set(fx * 22, 0, fz * 22); await wait(1500);
  const carAfter = [r.cars[ci].x, r.cars[ci].z], movedAway = Math.hypot(carAfter[0] - c.x, carAfter[1] - c.z); V.v.set(0, 0, 0); await wait(800); r.getOut(true); await wait(2500);
  const wrecksSeen = r.netV.size, players = r.mates.map(m => m.name), editsLater = editsShown; r.leaveGame(); await wait(800);
  return { editsAtJoin, editsLater, parkedIndex: pi, drove: +drove.toFixed(1), rammedCar: ci, theCarWentFrom: +movedAway.toFixed(1), wrecksSeen, players };
})()
