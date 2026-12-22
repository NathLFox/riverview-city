import fs from 'node:fs'; const F = 'C:/Users/NathL/riverview-city/city.js'; let s = fs.readFileSync('city-before-dup.js', 'utf8');
const r = (x, y) => { if (s.split(x).length !== 2) throw Error(x); s = s.replace(x, () => y); };
r("const relocate = c => { for (let i = 0; i < 12 && !drop(c, i < 8 ? 180 : 90); i++); };", `const relocate = c => { // the traffic car starts again in another street, and leaves this spot at once so it can't be hit twice
  let ok = false; for (let i = 0; i < 12 && !ok; i++) ok = drop(c, i < 8 ? 180 : 90);
  if (!ok) { const l = streets.filter(e => (c.k !== 2 || e.c === 1) && e.len - e.trim[0] - e.trim[1] > c.len + 4 && farOff(e.p[e.p.length >> 1][0], e.p[e.p.length >> 1][1]) > 150), e = l[Math.random() * l.length | 0]; Object.assign(c, { e, d: 0, s: e.len / 2, v: 4, turn: null, stuck: 0, idle: 0 }); choose(c); }
  const q = G.lane(c.e, c.d, c.s, OFF[c.e.c]); c.x = q[0]; c.z = q[1]; c.ry = ryOf(q[2], q[3]); carI[c.k].setMatrixAt(c.i, M0.makeScale(0, 0, 0)); carI[c.k].instanceMatrix.needsUpdate = true;
};`);
fs.writeFileSync(F, s);
let t = fs.readFileSync('parts/trace.txt', 'utf8'); t = t.replace("const t=r.cars.filter(c=>!c.turn&&c.e.len>60&&c.k!==2)[(n*7)%60];", "const l=r.cars.filter(c=>!c.turn&&c.e.len>60&&c.k!==2),t=l[(n*7)%l.length];").replace("const t=r.cars.filter(c=>c.k!==2)[(n*5)%60];", "const l=r.cars.filter(c=>c.k!==2),t=l[(n*5)%l.length];"); fs.writeFileSync('parts/trace.txt', t);
