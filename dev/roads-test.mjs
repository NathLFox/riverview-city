// what stands near each junction, and where there is open ground beside a road: writes dev/rv/roads-plan.json. rdplan
import fs from 'node:fs';
export const plan = async ({ ev }) => {
  const d = JSON.parse(await ev(`JSON.stringify(riverview.objs.filter(o=>!o.del).map(o=>({n:o.name,id:o.id,x:o.x,z:o.z,s:(o.solids||[]).map(b=>[b.x,b.z,b.w,b.d,b.ry||0])})))`));
  fs.writeFileSync('dev/rv/roads-plan.json', JSON.stringify(d)); const k = {}; for (const o of d) k[o.n] = (k[o.n] || 0) + 1; console.log(d.length, JSON.stringify(k)); };
