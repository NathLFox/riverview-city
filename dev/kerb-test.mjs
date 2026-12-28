// cars parked with two wheels over the kerb: shootrv.mjs kerb. IDS=save on the old build first, to compare names and places
import fs from 'node:fs'; const f = 'dev/rv/kerb-before.json';
export default async ({ ev, snap, frames }) => {
  const now = JSON.parse(await ev("JSON.stringify(riverview.objs.map(o=>[o.id,o.car?'car':o.x.toFixed(2)+','+o.z.toFixed(2),o.parts[0]?.k??-1]))"));
  if (process.env.IDS === 'save') return fs.writeFileSync(f, JSON.stringify(now));
  const was = JSON.parse(fs.readFileSync(f, 'utf8')); console.log('objects', now.length, 'same names, places and kinds:', was.length === now.length && was.every((v, i) => v + '' === now[i] + ''));
  console.log(await ev(`(()=>{const r=riverview,l=r.parked.filter(p=>p.kerb),n={},c={},bad=[],DR=32;let side=0,mid=0;
    for(const p of l){const o=p.over.toFixed(2);n[o]=(n[o]||0)+1;const b=p.b,[nx,nz]=p.kerb,on=k=>r.at(p.x+nx*k,p.z+nz*k)&DR;if(!on(b.d+.6))side++;if(on(-b.d))mid++;c[p.k]=+(b.d*2).toFixed(2);
      for(const q of r.near(p.x,p.z))if(q!==b&&q.y0<1){for(let u=-1;u<=1;u+=.125)for(const v of [-1,0,1]){const x=b.x+u*b.w*b.c+v*b.d*b.s,z=b.z-u*b.w*b.s+v*b.d*b.c;if(r.pushOut(q,x,z,.02)){bad.push([p.k,q.owner?'car':'thing',+p.over.toFixed(2),+p.x.toFixed(1),+p.z.toFixed(1)].join());u=2;break}}}}
    return JSON.stringify({street:l.length,others:r.parked.length-l.length,reachPastKerb:n,kerbsideOnPavement:side,otherSideOnRoad:mid,widths:c,touching:bad.length,bad:bad.slice(0,8)})})()`));
  for (const [n, k, back, side, h] of [['kerb-1', 40, 9, 2.6, 1.7], ['kerb-2', 300, 7, -4, 2], ['kerb-3', 700, 0, 7, 6]]) {
    await ev(`(()=>{const r=riverview,l=r.parked.filter(p=>p.kerb),p=l[${k}%l.length],[nx,nz]=p.kerb,F=[Math.cos(p.ry),-Math.sin(p.ry)];r.time(13);r.view(p.x-F[0]*${back}-nx*${side},${h},p.z-F[1]*${back}-nz*${side},p.x,.4,p.z)})()`); await frames(20); await snap(n);
  }
  // take one, and see that it starts where it stood
  await ev('riverview.free()'); console.log('taken', await ev(`(()=>{const r=riverview,m=r.me,p=r.parked.filter(p=>p.kerb&&!p.gone&&Math.abs(p.over-.4)<.01)[60],x=p.x,z=p.z;Object.assign(m,{x,z,y:0});r.getIn({V:p,from:'parked'});for(let i=0;i<30;i++)r.tick(1/60);const c=m.car;return JSON.stringify({moved:Math.hypot(c.x-x,c.z-z).toFixed(3),hp:c.hp,level:c.U.y.toFixed(3)})})()`));
};
