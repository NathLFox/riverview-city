// do people's feet step when they fight? leg matrices read back from what is actually drawn
export default async ({ ev, snap }) => {
  console.log(await ev(`(()=>{const r=riverview,m=r.me,draw=r.gl.render;r.gl.render=()=>{};const R=n=>Math.round(n*100)/100,M=new r.hero.matrix.constructor(),V=r.cam.position.constructor;
  self.setup=(d,third=true)=>{r.free();r.lockHold(null);if(m.rag)r.ragEnd();Object.assign(m,{x:r.X(606),y:0,z:r.Z(428),yaw:1.4,pitch:-.05,vx:0,vz:0,vy:0,ground:true,fly:false,hp:undefined,hurt:null,hitAt:-99});r.person(third);r.time(13);for(const q of r.peds){q.foe=false;if(Math.hypot(q.x-m.x,q.z-m.z)<30){q.rag=null;q.x+=400}}
    const f=m.yaw+Math.PI,p=r.peds.find(q=>!q.rag&&!q.trail&&Math.hypot(q.x-m.x,q.z-m.z)>45);Object.assign(p,{x:m.x+Math.sin(f)*d,z:m.z+Math.cos(f)*d,y:0,hurt:null,fright:null,foe:true,brave:true,downs:0,hp:3,hitAt:-99,flee:0,sp:0,va:0,wait:true,waited:0,cross:false,ry:m.yaw});p.br={m:null,t:0,st:1,stop:0,v:0,todo:0,stuck:0,seen:0,next:1e9};return p};
  self.feet=p=>{const i=r.peds.indexOf(p);return [0,1].map(s=>{r.pm.k.getMatrixAt(i*2+s,M);return new V(0,-.38,0).applyMatrix4(M)})};
  const out={},go=(n,d,each,k=90)=>{const p=setup(d);let lift=0,slip=[],last=null,v=[],spread=[9,0],bad=0;for(let i=0;i<k;i++){each&&each(p,i);const x=p.x,z=p.z;r.tick(1/60);if(p.rag||m.rag)break;const f=feet(p);v.push(Math.hypot(p.x-x,p.z-z)*60);if(i>25){const lo=Math.min(f[0].y,f[1].y);lift=Math.max(lift,Math.abs(f[0].y-f[1].y));const w=Math.hypot(f[0].x-f[1].x,f[0].z-f[1].z);spread=[Math.min(spread[0],w),Math.max(spread[1],w)];if(last){const k=f[0].y<=f[1].y?0:1;slip.push(Math.hypot(f[k].x-last[k].x,f[k].z-last[k].z)*60)}last=f}if(!isFinite(f[0].x+f[1].y))bad++}v=v.slice(25).sort((a,b)=>a-b);slip.sort((a,b)=>a-b);out[n]={bodySpeed:R(v[v.length>>1]),lowFootSpeed:R(slip[slip.length>>1]),footLift:R(lift),feetApart:spread.map(R),bad}};
  go('closing in',3.1,(p,i)=>{const a=m.yaw+Math.PI;if(i<1)p.br.next=0;if(Math.hypot(p.x-m.x,p.z-m.z)<2){m.x-=Math.sin(a)*.0/1}},50);
  go('chasing',9,(p,i)=>{if(i<1)p.br.next=0},80);
  go('backing off',1.4,p=>{const a=p.ry;m.x=p.x+Math.sin(a)*1.3;m.z=p.z+Math.cos(a)*1.3;m.vx=m.vz=0});
  go('you circle them',1.7,(p,i)=>{if(!i)r.lockHold('mouse');r.keys.KeyA=true},120);r.keys.KeyA=false;r.lockHold(null);
  go('standing off',1.7,null);
  go('staggered',1.3,(p,i)=>{if(i===20)r.attack()},50);
  r.gl.render=draw;return JSON.stringify(out).replaceAll('},','},\\n')})()`));
  await ev("self.requestAnimationFrame=()=>0;1");
  for (const i of [0, 1, 2]) { await ev(`(()=>{const r=riverview,m=r.me,p=setup(1.4);for(let i=0;i<${40 + i * 7};i++){const a=p.ry;m.x=p.x+Math.sin(a)*1.3;m.z=p.z+Math.cos(a)*1.3;m.vx=m.vz=0;r.tick(1/60)}const a=p.ry+Math.PI/2;r.view(p.x+Math.sin(a)*2.8,1.1,p.z+Math.cos(a)*2.8,p.x,.8,p.z);r.hero.visible=true;r.gl.render(r.scene,r.cam)})()`); await snap('ft-back' + i); }
};
