// focusing on vehicles: picking, circling every kind at a steady distance, arms down, priorities, letting go; then pictures
export default async ({ cmd, ev, snap }) => {
  await ev(`(()=>{const r=riverview,m=r.me,lk=r.lk;self.R2=n=>Math.round(n*100)/100;self.Q=r.LAP[10];
  self.clear=()=>{for(const q of r.peds){q.foe=false;q.hitAt=-99;q.hurt=null;q.fright=null;if(Math.hypot(q.x-m.x,q.z-m.z)<60){q.rag=null;q.x+=400}}};
  self.scrapAll=()=>{for(const V of self.mine||[]){const i=r.left.indexOf(V);if(i>=0)r.left.splice(i,1);if(V.b)r.unsolid(V.b);r.scrap(V)}self.mine=[]};
  self.put=(k,x,z,ry=0,col='#c4161f')=>{const V=r.makeRide(k,col,x,z,ry);V.ry=ry;r.upright(V,x,z);V.b=null;r.left.push(V);self.mine.push(V);r.tick(1e-4);return V};
  self.spot=(third,x=Q.x,z=Q.z)=>{r.free();if(m.rag)r.ragEnd();r.lockHold(null);scrapAll();Object.assign(m,{x,y:0,z,yaw:0,pitch:-.05,vx:0,vz:0,vy:0,ground:true,fly:false,hurt:null,hitAt:-99});clear();lk.box=0;r.fi.st=0;r.fi.seen=-99;r.fi.m=null;r.person(third);r.tick(1e-3)};
  self.run=(n,f)=>{for(let i=0;i<n;i++){r.tick(1/60);f&&f(i)}};r.time(13);document.getElementById('toast').style.display='none'})()`);
  console.log(await ev(`(()=>{const r=riverview,m=r.me,lk=r.lk,draw=r.gl.render;r.gl.render=()=>{};const out={facts:Object.fromEntries(r.SPEC.map((S,k)=>[k,r.rideFacts(k).join(' | ')])),round:{}};
  for(let k=0;k<14;k++){spot(k%2===0,Q.x,Q.z+4);const V=put(k,Q.x,Q.z,k*.45);r.lockHold('mouse');run(50);const got=lk.p?.ride===V,d0=r.rideNear(V).far;let lo=9,hi=0,sweep=0,a=Math.atan2(m.x-V.x,m.z-V.z),st=0,off=0,bad=0,t=0;r.keys.KeyA=true;for(;t<2600&&Math.abs(sweep)<6.283;t++){r.tick(1/60);const d=r.rideNear(V).far;lo=Math.min(lo,d);hi=Math.max(hi,d);const b=Math.atan2(m.x-V.x,m.z-V.z);sweep+=Math.atan2(Math.sin(b-a),Math.cos(b-a));a=b;st=Math.max(st,r.fi.st);if(!lk.p)bad++;else{r.cam.updateMatrixWorld();const v=r.cam.position.clone().set(lk.p.x,1,lk.p.z).project(r.cam);off=Math.max(off,Math.abs(v.x));if(v.z>1)bad++}}r.keys.KeyA=false;out.round[k]={got,edge:R2(d0),lo:R2(lo),hi:R2(hi),lap:R2(sweep/6.283),secs:R2(t/60),arms:R2(st),offCentre:R2(off),bad}}
  let V,p;const ped=(d,a,foe)=>{const p=r.peds.find(q=>!q.rag&&!q.trail&&!q.used&&Math.hypot(q.x-m.x,q.z-m.z)>70),f=m.yaw+Math.PI+a;Object.assign(p,{x:m.x+Math.sin(f)*d,z:m.z+Math.cos(f)*d,y:0,rag:null,hurt:null,fright:null,brave:foe,foe,downs:0,hp:3,hitAt:-99,flee:0,wait:true,waited:0,cross:false});p.br={m:null,t:0,st:0,stop:0,v:0,todo:0,stuck:0,seen:0,next:1e9};return p};
  spot(true);V=put(0,Q.x,Q.z-6);p=ped(3,0,false);r.lockHold('mouse');out.personInFrontWins=lk.p===p;
  spot(true);V=put(0,Q.x,Q.z-4);p=ped(4,1.4,false);r.lockHold('mouse');out.carAheadBeatsPersonAside=lk.p?.ride===V;run(40);p.foe=true;p.brave=true;run(30);out.attackerTakesOver=lk.p===p;out.guardUpThen=R2(r.fi.st);
  spot(true);V=put(0,Q.x,Q.z-4);p=ped(5,2.8,true);r.lockHold('mouse');out.fighterBehindFirst=lk.p===p;
  spot(true);V=put(0,Q.x,Q.z+5);r.lockHold('mouse');out.carBehindIgnored=!lk.p;
  spot(true);V=put(0,Q.x,Q.z-5);const W=put(10,Q.x+6,Q.z-5);r.lockHold('mouse');run(40);const c=lk.p?.ride===V;r.look(100,0,.0021);out.flickToNextCar=[c,lk.p?.ride===W];
  spot(true);V=put(0,Q.x,Q.z-4);r.lockHold('mouse');run(40);const b1=lk.box;r.lockHold(null);let st=0;run(30,()=>{st=Math.max(st,r.fi.st)});out.letGo={was:R2(b1),box:R2(lk.box),arms:R2(st),label:document.getElementById('about').hidden};
  spot(true);V=put(0,Q.x,Q.z-4);r.lockHold('mouse');run(20);r.keys.KeyW=true;run(200);r.keys.KeyW=false;r.attack();run(5);out.punchNoFoe=!r.fi.foe;run(200);
  V.x+=0;V.p.x+=40;V.x+=40;run(5);out.lostWhenFar=!lk.p;
  spot(true);const T=r.cars[0],T0={x:T.x,z:T.z};Object.assign(m,{x:T.x+4,z:T.z+1,y:0});clear();m.yaw=Math.atan2(T.x-m.x,T.z-m.z)+Math.PI;r.lockHold('mouse');out.traffic=!!lk.p?.ride;
  scrapAll();const P=r.parked.find(q=>!q.gone&&q.k===1);const n=[P.x+Math.sin(P.ry)*2.6,P.z+Math.cos(P.ry)*2.6];Object.assign(m,{x:n[0],z:n[1]});clear();m.yaw=Math.atan2(P.x-m.x,P.z-m.z)+Math.PI;r.lockHold(null);r.lockHold('touch');run(100);out.parkedVanTallerThanYou=lk.p?.ride===P;r.keys.KeyW=true;run(150);r.keys.KeyW=false;out.walkUpToParked=R2(r.rideNear(P).far);r.lockHold(null);
  spot(true);r.gl.render=draw;return JSON.stringify(out,null,1).replace(/\\n {3,}/g,' ').replace(/\\n {2}\\}/g,'}')})()`));
  await ev("self.requestAnimationFrame=()=>0;1");
  const shot = async (n, k, third, keys, col, y = 4.2) => { await ev(`(()=>{const r=riverview;spot(${third});const V=put(${k},Q.x,Q.z-${y},.5,'${col}');r.lockHold('mouse');run(50);for(const q of ${JSON.stringify(keys)})r.keys[q]=true;run(${keys.length ? 75 : 10});for(const q of ${JSON.stringify(keys)})r.keys[q]=false;r.gl.render(r.scene,r.cam)})()`); await snap(n); };
  await shot('look-1', 7, true, [], '#c3121c'); await shot('look-2', 0, true, ['KeyA'], '#27497c'); await shot('look-3', 11, false, [], '#c4161f', 3); await shot('look-4', 2, true, [], '#ffffff', 7); await shot('look-5', 1, true, ['KeyD'], '#f0eee8', 3.4);
  await ev(`(()=>{const r=riverview,m=r.me;spot(true);const V=put(5,Q.x,Q.z-4,.5,'#f39a12');r.lockHold('mouse');run(50);r.keys.KeyA=true;run(60);const a=m.face;r.view(m.x+Math.sin(a+.5)*2.6,1.2,m.z+Math.cos(a+.5)*2.6,m.x,.9,m.z);r.hero.visible=true;r.gl.render(r.scene,r.cam);r.keys.KeyA=false})()`); await snap('look-6');
  await cmd('Emulation.setDeviceMetricsOverride', { width: 390, height: 780, deviceScaleFactor: 1, mobile: true }); await ev("dispatchEvent(new Event('resize'));document.getElementById('touch').hidden=false;1"); await shot('look-7', 6, true, [], '#aab3bb');
};
