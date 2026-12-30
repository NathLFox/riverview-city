// the best racer's own plate: shootrv.mjs chy
const REG = process.env.PLATE || 'M17 CHY', K = +(process.env.K || 7); // PLATE='K17 KWL' K=5 for the orange Ultra
export default async ({ ev, snap, frames }) => {
  console.log(await ev(`(()=>{const r=riverview;return JSON.stringify(r.parked.map((p,i)=>[i,p]).filter(([i,p])=>p.k===${K}&&Math.hypot(p.x-r.PITS.x,p.z-r.PITS.z)<300).map(([i,p])=>({i,c:p.c,x:p.x.toFixed(1),z:p.z.toFixed(1),plate:r.REGS[p.pn-1],kerb:!!p.kerb})))})()`));
  console.log(await ev(`(()=>{const r=riverview,n=r.REGS.indexOf('${REG}')+1,h=t=>{let h=0;for(const c of t)h=(h*31+c)|0;return h};return JSON.stringify({number:n,wearing:r.parked.filter(p=>p.pn===n).length+r.cars.filter(c=>c.pn===n).length,inTheHat:r.regsFor.some(l=>l.includes(n)),othersHash:[h(r.parked.filter(p=>!/^(M17 CHY|K17 KWL)$/.test(r.REGS[p.pn-1])&&!(p.k===5&&Math.hypot(p.x-r.PITS.x,p.z-r.PITS.z)<60)).map(p=>p.pn)),h(r.cars.map(c=>c.pn))]})})()`));
  if (await ev(`riverview.REGS.includes('${REG}')`)) {
    await ev("document.getElementById('hud').style.opacity=0;document.getElementById('toast').style.display='none';riverview.time(13);1");
    for (const [n, d, D, w] of [['f', 1, 2.6, .35], ['b', -1, .7, .6], ['wide', 1, 9, .6]]) { await ev(`(()=>{const r=riverview,p=r.parked.find(p=>r.REGS[p.pn-1]==='${REG}'),a=p.ry+${d > 0 ? w : `Math.PI-${w}`},q=p.len/2+${D};r.view(p.x+Math.cos(a)*q,${D > 5 ? 2 : 1},p.z-Math.sin(a)*q,p.x+Math.cos(p.ry)*p.len/2*${d},.5,p.z-Math.sin(p.ry)*p.len/2*${d})})()`); await frames(12); await snap('chy-' + n); }
    await ev('riverview.free()'); console.log(await ev(`(()=>{const r=riverview,m=r.me;r.person(true);const p=r.parked.find(p=>r.REGS[p.pn-1]==='${REG}');r.getIn({V:p,from:'parked'});const V=m.car,q=r.LAP[10];V.ry=Math.atan2(-q.fz,q.fx);r.upright(V,q.x,q.z);self.V=V;return JSON.stringify({driving:r.REGS[V.body.material.userData.plate.value.x-1],otherPlayersSee:r.REGS[r.plateOf(r.uidOf(V))-1]})})()`));
    await ev("(()=>{const r=riverview,p=self.V,A=p.ry+Math.PI-.3,D=p.len/2+1.9;r.view(p.x+Math.cos(A)*D,.95,p.z-Math.sin(A)*D,p.x-Math.cos(p.ry)*p.len/2,.5,p.z+Math.sin(p.ry)*p.len/2)})()"); await frames(12); await snap('chy-back');
  }
};
