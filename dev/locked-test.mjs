// changes locked into map.js: shootrv.mjs locked
export default async ({ ev, snap, frames }) => {
  console.log('locked', await ev(`(()=>{const L=RV.locked,bad=[];let n=0;for(const id in L){const o=riverview.objs.find(o=>o.id===id),t=L[id].t;if(!o&&L[id].firefox)continue;if(!o||Math.abs(o.t.x-t[0])>1e-3||Math.abs(o.t.z-t[2])>1e-3||Math.abs(o.t.ry-t[3])>1e-3||Math.abs(o.t.sx-t[4])>1e-3||!!o.del!==!!L[id].del||(o.del&&o.solids.some(b=>b.in.length)))bad.push(id);else n++}return JSON.stringify({ok:n,of:Object.keys(L).length,bad})})()`));
  await ev('riverview.time(14);(()=>{const r=riverview,p=(x,y,h)=>[r.X(x),h,r.Z(y)];r.view(...p(128,142,14),...p(128.5,122,0))})()'); await frames(16); await snap('lock-gate');
};
