// each pedestrian punch frozen as it lands: how far the fist is from the shoulder and from your head, plus a picture
export default async ({ ev, snap }) => {
  for (const third of [true, false]) for (const n of ['jab', 'cross', 'hook']) {
    console.log(third ? 'third' : 'first', n, await ev(`(()=>{const r=riverview,m=r.me;r.free();for(const q of r.peds){q.foe=false;if(Math.hypot(q.x-m.x,q.z-m.z)<25){q.rag=null;q.x+=400}}
    Object.assign(m,{x:r.X(606),y:0,z:r.Z(428)+8.5,yaw:1.4,pitch:-.05,vx:0,vz:0,vy:0,ground:true,fly:false,hp:undefined,hurt:null,hitAt:-99});r.person(${third});r.time(13);
    const f=m.yaw+Math.PI,p=r.peds.find(q=>!q.rag&&!q.trail&&Math.hypot(q.x-m.x,q.z-m.z)>25);Object.assign(p,{x:m.x+Math.sin(f)*1.15,z:m.z+Math.cos(f)*1.15,y:0,rag:null,hurt:null,fright:null,foe:true,brave:true,downs:0,hp:3,flee:0,ry:m.yaw,wait:false,cross:false});
    p.br={m:null,t:0,st:1,stop:0,v:0,todo:0,stuck:0,seen:1e9,next:1e9,combo:0};for(let i=0;i<6;i++)r.tick(1/60);const M=r.MOVES.${n},s=M.limb;Object.assign(p.br,{m:M,t:0,landed:false});
    let k=0;while(!p.br.landed&&k++<60)r.tick(1/60);p.br.stop=99;const j=p.br.j[s],hit=!!m.hurt;
    if(${third}){const x=m.x+Math.sin(f)*.5,z=m.z+Math.cos(f)*.5;r.view(x+Math.cos(f)*2.7,1.7,z-Math.sin(f)*2.7,x,1.05,z);r.hero.visible=true}r.tick(1e-3);
    return JSON.stringify({frames:k,hit,reach:+j[0].distanceTo(j[2]).toFixed(2),fistToHead:+Math.hypot(j[2].x-m.x,j[2].z-m.z).toFixed(2),fistHeight:+j[2].y.toFixed(2),gap:+Math.hypot(p.x-m.x,p.z-m.z).toFixed(2)})})()`));
    await snap((third ? 'z-' : 'z-eyes-') + n);
  }
  await ev('riverview.free();1');
};
