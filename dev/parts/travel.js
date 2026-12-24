// ---------- fast travel in a vehicle: it comes too, and arrives stopped on the nearest clear bit of road ----------
const berth = (V, p) => { // where vehicle V can stand near place p: [x, z, fx, fz]
  const L = V.len / 2, W = SPEC[V.k].w / 2, [gx, gz] = p.go, spots = [];
  const add = (q, more = 0) => { const d = Math.hypot(q[0] - gx, q[1] - gz); if (d < 420) spots.push([d + more + (q[2] * (p.x - q[0]) + q[3] * (p.z - q[1]) < 0 ? 12 : 0), q]); }; // facing the place if there's a choice
  if (p.yaw !== undefined) for (const l of [ENTRY, PADDOCK]) for (const q of l) for (const s of [1, -1]) add([q.x + q.fz * s * 1.8, q.z - q.fx * s * 1.8, q.fx * s, q.fz * s]); // the raceway's own roads
  else for (const e of streets) { if (V.k === 2 && e.c > 2) continue; for (const d of [0, 1]) for (let s = e.trim[d] + L + 2; s <= lineAt(e, d) - L - 2; s += 4) { const q = G.lane(e, d, s, OFF[e.c]), a = G.lane(e, d, s - L, 0), b = G.lane(e, d, s + L, 0); if (a[2] * b[2] + a[3] * b[3] > .985) add(q); } }
  spots.sort((a, b) => a[0] - b[0]);
  const others = [...loose, ...left, ...netV.values(), ...mates.filter(m => m.car && m.car !== V && !m.pas).map(m => m.car), ...(net.guest ? cars : [])]; // the host's traffic isn't a guest's to move
  const clear = q => {
    for (let a = -L - .6; a <= L + .7; a += (2 * L + 1.2) / 6) for (const c of [-W - .3, 0, W + .3]) { const x = q[0] + q[2] * a - q[3] * c, z = q[1] + q[3] * a + q[2] * c; if (!dry(x, z) || floorAt(x, z, 1) > .12 || near(x, z).some(b => b.y1 > .3 && b.y0 < 2.5 && pushOut(b, x, z, .25))) return false; }
    return others.every(o => o === V || Math.hypot(o.x - q[0], o.z - q[1]) > L + o.len / 2 + 1.5) && !peds.some(o => Math.hypot(o.x - q[0], o.z - q[1]) < L + 1.5) && !mates.some(m => !m.car && Math.hypot(m.x - q[0], m.z - q[1]) < L + 1.5);
  };
  return spots.find(s => clear(s[1]))?.[1];
};
const makeRoom = (x, z, len) => { for (const c of cars) for (let n = 0; n < 6 && Math.hypot(c.x - x, c.z - z) < (len + c.len) / 2 + 5; n++) relocate(c); }; // traffic in the way starts again somewhere else
const setDown = (V, q) => { // the vehicle you're driving, stopped and upright at [x, z, fx, fz], with you behind the wheel
  V.y = 0; V.ry = ryOf(q[2], q[3]); upright(V, q[0], q[1]);
  Object.assign(V, { f: 0, st: 0, stun: 0, camY: undefined, dryAt: [q[0], q[1]] }); Object.assign(me, { x: V.x, y: V.y, z: V.z, fly: false, jump: null, shake: 0, safe: [q[0], q[1]], yaw: V.ry - PI / 2, pitch: me.third ? -.16 : -.04 }); flyUI();
};
const bringCar = p => { // true if the vehicle you're driving came with you
  const V = me.car; if (!V || me.pas) return false; const q = berth(V, p); if (!q) { getOut(true); return false; }
  focus.x = q[0]; focus.z = q[1]; if (!net.guest) makeRoom(q[0], q[1], V.len); setDown(V, q); return true;
};
