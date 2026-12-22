// what stands in the raceway's field before it is built, and every object's id and part count: shootrv.mjs racebefore
import fs from 'node:fs';
export default async ({ ev }) => {
  const o = JSON.parse(await ev(`JSON.stringify({ramps:riverview.RAMPS?.map(r=>[r.x/1.7+668,r.z/1.7+510,r.ry]),objs:riverview.objs.map(o=>[o.id,o.name,+(o.x/1.7+668).toFixed(1),+(o.z/1.7+510).toFixed(1),o.parts.length,o.verts.length])})`));
  if (process.env.SAVE) fs.writeFileSync('dev/rv/race-before.json', JSON.stringify(o)); console.log('ramps', JSON.stringify(o.ramps)); const by = {}; for (const q of o.objs) if (q[2] > 40 && q[2] < 335 && q[3] < 165) by[q[1]] = (by[q[1]] || 0) + 1; console.log(JSON.stringify(by)); console.log(o.objs.filter(q => Math.hypot(q[2] - 128, q[3] - 134) < 14).map(q => q.slice(1, 4).join(' ')).join(' | '));
};
