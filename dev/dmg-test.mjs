// dents up close: shootrv.mjs dmg
export default async ({ ev, snap, sleep }) => {
  console.log('dents', await ev(`(()=>{const r=riverview,V3=r.me.car?.p.constructor;const P=r.parked.filter(p=>!p.gone&&!p.k&&/e9e6df|b9bec2|d8cfae/.test(p.c)).sort((a,b)=>Math.hypot(a.x-r.me.x,a.z-r.me.z)-Math.hypot(b.x-r.me.x,b.z-r.me.z))[0];r.getIn({V:P,from:'parked'});const V=r.me.car,p=V.p.clone();self.V=V;r.person(true);
    for(const [f,s,dv] of [[V.len/2,.4,14],[V.len/2,-.5,10],[0,.85,11]]){const pt=p.clone().addScaledVector(V.F,f).addScaledVector(V.R,s);const n=(f?V.F:V.R).clone().negate();r.struck(V,dv,pt,n);}
    const a=V.body.geometry.attributes,bad=q=>{let k=0;for(const v of q.array)if(!Number.isFinite(v))k++;return k};let zero=0;for(let i=0;i<a.normal.count;i++)if(Math.hypot(a.normal.getX(i),a.normal.getY(i),a.normal.getZ(i))<.5)zero++;return JSON.stringify({colour:P.c,list:r.dentBook.get(V.uid),hp:V.hp,broken:V.broken,badNumbers:bad(a.position)+bad(a.normal),flatNormals:zero})})()`));
  for (const [n, a] of [['dmg-front', .6], ['dmg-side', -1.2]]) { await ev(`(()=>{const m=riverview.me;m.yaw=V.ry+Math.PI/2+${a};m.pitch=-.22;m.looked=riverview.T0?.()??1e9;return 1})()`); await sleep(500); await snap(n); }
};
