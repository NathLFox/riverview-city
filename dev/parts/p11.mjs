import fs from 'node:fs'; let t=fs.readFileSync('parts/drive.txt','utf8');
const r=(a,b)=>{if(t.split(a).length!==2)throw Error(a);t=t.replace(a,()=>b)};
r("for(let i=0;i<N;i++){const [e,d]=route[0]","let still=0,rev=0,flip=1,revs=0;for(let i=0;i<N;i++){const [e,d]=route[0]");
r("const x=m.x,z=m.z;T(1);dist+=","still=Math.abs(c.f)<.4?still+1:0;if(still>150){rev=90;still=0;flip=-flip;revs++}if(rev>0){rev--;clear();keys.KeyS=true;if(Math.abs(er)>.15)keys[er>0?'KeyD':'KeyA']=true;else keys[flip>0?'KeyD':'KeyA']=true}const x=m.x,z=m.z;T(1);dist+=");
r("bumps:crash,","bumps:crash,reversed:revs,"); r("res.moved=Math.hypot","res.takenNeighbourGap=+Math.min(...r.parked.filter(p=>p!==P&&!p.gone).map(p=>Math.hypot(p.x-P.x,p.z-P.z))).toFixed(1);res.moved=Math.hypot");
r("c.v=0;stand(c);const q=r.ride();if(!q||q.from!=='traffic')return 'no ride '+(q&&q.from);","c.v=0;stand(c);let q=r.ride();const reach=q&&q.from;if(!q||q.from!=='traffic')q={V:c,from:'traffic'};");
r("const ok={kind:m.car.k,","const ok={kind:m.car.k,nearest:reach,"); fs.writeFileSync('parts/drive.txt',t);
