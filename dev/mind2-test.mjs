// wave two: w-memory w-tend w-drivers w-pics (each about a minute or less, two browsers at most at once)
export default async ({ ev, snap, sleep, want }) => {
  const part = n => want.includes('w-' + n);
  const ST = (await import('./mind-test.mjs')).STREET;
  await ev(`(()=>{const r=riverview,m=r.me;self.R2=n=>Math.round(n*100)/100;self.clearKeys=()=>{for(const k in r.keys)r.keys[k]=false};self.run=(n,f)=>{for(let i=0;i<n;i++){r.tick(1/60);if(f&&f(i))return i}return n};
  self.spot=(third=true)=>{r.free();clearKeys();if(m.car){m.car.v.set(0,0,0);r.getOut(true)}if(m.rag)r.ragEnd();r.lockHold(null);for(const q of r.peds)Object.assign(q,{foe:false,aid:null,mood:null,mull:null,dealt:0,fright:null,fear:null,hurt:null,hitAt:-99,gaveUp:-99,quits:false,flee:0,hp:undefined,br:null,rag:null,mem:null,metAt:-99,low:0,kind:false,nerve:Math.random()*.7});Object.assign(m,{x:r.X(606),y:0,z:r.Z(428)+8.5,yaw:1.4,pitch:-.05,vx:0,vz:0,vy:0,ground:true,fly:false,hp:undefined,hurt:null,hitAt:-99});r.person(third);Object.assign(r.fi,{m:null,next:false,slip:null,slipAt:-99,want:-99,comboAt:-99,combo:0,stop:0,seen:-99});for(const q of r.peds)if(Math.hypot(q.x-m.x,q.z-m.z)<70)q.x+=400;r.tick(1e-3)};
  self.who=(d,a,o={})=>{const p=r.peds.find(q=>!q.rag&&!q.used&&Math.hypot(q.x-m.x,q.z-m.z)>69),f=m.yaw+Math.PI+a;Object.assign(p,{used:1,x:m.x+Math.sin(f)*d,z:m.z+Math.cos(f)*d,y:0,sp:0,va:0,ry:f+Math.PI,wait:false,cross:false,brave:false,nerve:.3,...o});r.rejoin(p);p.ry=f+Math.PI;return p};self.free0=()=>{for(const q of r.peds)q.used=0};
  self.D=(p,q=m)=>Math.hypot(p.x-q.x,p.z-q.z);self.doing=p=>p.rag?'down':p.foe?'fighting':p.mood?p.mood.k:p.flee>0?'fleeing':'walking';self.mow=v=>{const x=v.x,z=v.z;return run(90,()=>{if(v.rag)return true;v.x=x;v.z=z;v.alarm={at:1e9,seen:1e9}})};r.time(13);if(r.BILL&&${!want.includes('m-none')})for(const k in r.BILL.share)r.BILL.share[k]=0})()`); // nobody phones the police here: calls-test.mjs covers that
  await ev(ST + ';1');
  if (['memory', 'tend', 'drivers'].some(part)) console.log(await ev(`(()=>{const T1=performance.now(),want=${JSON.stringify(want)},part=n=>want.includes('w-'+n),r=riverview,m=r.me,draw=r.gl.render;r.gl.render=()=>{};const out={};
  if(part('memory')){
    // see you beat someone, then meet you again later
    const meet=(n,o={})=>{spot();free0();const w=who(9,.3,{nerve:n,kind:false,...o});r.recall(w,1);const saw=!!w.mem;for(const q of r.peds)if(q!==w)q.mem=null;w.mood=null;w.flee=0;w.fear=null;w.mull=null;w.metAt=-99;run(30);m.x=w.x+Math.sin(w.ry)*8;m.z=w.z+Math.cos(w.ry)*8;m.yaw=Math.atan2(w.x-m.x,w.z-m.z)+Math.PI;run(45);return {w,saw}};
    for(const [n,nv] of [['timid',.2],['middling',.6],['bold',.9]]){const {w,saw}=meet(nv),k=doing(w),d0=D(w);run(150);out[n]={remembers:saw,first:k,metresAfter2_5s:R2(D(w)),from:R2(d0)}}
    let {w}=meet(.9);run(40);const st=[doing(w),R2(D(w))];run(60*7,()=>w.foe);out.boldStandsGroundThenFights=[...st,doing(w)];
    ({w}=meet(.9));run(40);m.x+=20;run(60);out.boldWhenYouLeave=doing(w)+(w.br?.pose==='shake'?' + fist':'');
    {spot();free0();const w=who(9,.3,{nerve:.9});w.mem={w:1,at:-400};m.x=w.x+Math.sin(w.ry)*8;m.z=w.z+Math.cos(w.ry)*8;run(60);out.forgetsAfter5min=doing(w)}
    {spot();free0();const w=who(9,.3,{nerve:.9});r.recall(w,1);const P=r.parked.find(p=>!p.gone&&!p.k&&Math.hypot(p.x-m.x,p.z-m.z)>60);r.getIn({V:P,from:'parked'});m.car.v.set(0,0,0);const q=[w.x+Math.sin(w.ry)*7,w.z+Math.cos(w.ry)*7];r.upright(m.car,...q);run(90);out.notThroughTheWindscreen=doing(w)}
    {spot();free0();const v=who(1.2,0);for(let i=0;i<3;i++){r.attack();run(20)}out.victimRemembersHarder=v.mem?.w}
    {spot();free0();const v=who(1.2,0),ws=[who(9,.3,{nerve:.2}),who(10,-.3,{nerve:.6})];for(let i=0;i<3;i++){r.attack();run(20)}run(60);out.witnessesRemember=ws.map(w=>[w.mem?.w,doing(w)]);out.victimHit=v.hp}
    {spot();free0();const bys=[0,1,2,3,4,5].map(i=>who(30+i,.3*i,{nerve:.9}));run(60);out.strangersIgnoreYou=bys.map(doing)}
  }
  if(part('tend')){
    let res=[];for(let k=0;k<4;k++){const c=street(13),v=self.put(16,0),t=self.put(20,7,{kind:true,nerve:.5});mow(v);r.keys.KeyW=true;run(60*3);clearKeys();const s0=doing(t);let reached=0,low=0,up=-1,left=-1;run(60*18,i=>{if(t.mood?.k==='tend'&&reached===0&&D(t,v.rag?v.rag.p[0]:v)<1.45)reached=i;if(t.low>.8)low++;if(up<0&&!v.rag)up=i;if(up>=0&&left<0&&!t.mood)left=i;return left>=0});res.push({first:s0,secondsToReach:reached?R2(reached/60+3):'never',crouched:R2(low/60),victimUp:R2(up/60+3),helperOffAfter:R2((left-up)/60)})}out.runOverThenHelped=res;
    {const c=street(13),v=self.put(16,0),T=[0,1,2,3].map(i=>self.put(18+i*2,7,{kind:true,nerve:.5}));mow(v);r.keys.KeyW=true;run(60*4);clearKeys();out.mostHelpers=T.filter(t=>t.mood?.k==='tend').length}
    {spot();free0();const v=who(1.2,0,{brave:false,hp:1,hitAt:1e9}),k=who(22,.2,{kind:true,nerve:.5});k.ry+=0;r.attack();run(30);const down=!!v.rag;const was=[k.mull?.k,k.mood?.k,k.kind,R2(k.nerve)];run(90);const a=[doing(k),R2(D(k,v.rag?v.rag.p[0]:v))];m.x+=0;run(60*3);const b=R2(D(k,v.rag?v.rag.p[0]:v));m.x+=40;run(60*5);out.koWhileYoureThere={was,down,first:a,stillBackAfter3s:b,afterYouLeave:[doing(k),R2(v.rag?D(k,v.rag?v.rag.p[0]:v):D(k,v))]}}
    {spot();free0();const v=who(1.2,0,{brave:false,hp:1,hitAt:1e9}),k=who(22,.2,{kind:true,nerve:.5});r.attack();run(30);r.witness('down',(v.rag?v.rag.p[0]:v).x,(v.rag?v.rag.p[0]:v).z,{victim:v});m.x+=40;run(60*5);const A=v.rag?v.rag.p[0]:v;m.x=A.x+1.5;m.z=A.z;run(30);out.youComeBack=[doing(k),R2(D(k))]}
    out.unkindWalkOn=(()=>{spot();free0();const v=who(1.2,0,{brave:false,hp:1,hitAt:1e9}),k=who(22,.2,{kind:false,nerve:.5});r.attack();run(30);r.witness('down',(v.rag?v.rag.p[0]:v).x,(v.rag?v.rag.p[0]:v).z,{victim:v});run(120);return doing(k)})();
  }
  if(part('drivers')){
    // traffic coming up on a crash
    {spot();r.time(13);run(240);out.cars=[r.cars.length,r.cars.filter(c=>c.v>3).length];const c=r.cars.filter(c=>c.v>3&&!c.turn).sort((a,b)=>D(a)-D(b))[0];const f=[Math.cos(c.ry),-Math.sin(c.ry)];const v0=c.v;r.witness('crash',c.x+f[0]*30,c.z+f[1]*30);let lo=99,held=0;run(60*3,()=>{lo=Math.min(lo,c.v);if(c.v<.3)held++});const mid=c.v;run(60*5);out.trafficGawks={from:R2(v0),slowest:R2(lo),secondsStopped:R2(held/60),thenSpeed:R2(c.v)}}
    // drivers whose car you take
    const jack=val=>{spot();const R0=Math.random;const c=r.cars.filter(c=>c.k<2&&!c.turn).sort((a,b)=>D(a)-D(b))[0];m.x=c.x+3;m.z=c.z;Math.random=()=>val;r.getIn({V:c,from:'traffic'});Math.random=R0;const p=r.peds.slice().sort((a,b)=>D(a)-D(b))[0];return p};
    for(const [n,v] of [['bold',.9],['angry',.55],['timid',.2]]){const p=jack(v);const k0=doing(p)+(p.mood?.shake?' shaking fist':'');m.car.v.set(0,0,0);run(60*4);out['carjack '+n]={at:k0,after4s:doing(p),metres:R2(D(p)),remembersYou:p.mem?.w}}
    {const p=jack(.9);run(30);m.car.v.set(0,0,0);r.getOut(true);run(90);out.carjackGetOut=doing(p)}
    // a traffic car you plough into: its driver gets out when it comes to rest
    {spot();const c=r.cars.filter(c=>c.k<2&&!c.turn&&c.v>3).sort((a,b)=>D(a)-D(b))[0];const R0=Math.random;Math.random=()=>.9;const V=r.knock(c,{});Math.random=R0;V.driver.mine=true;V.v.set(0,0,0);Math.random=()=>.9;run(120);Math.random=R0;const p=r.peds.slice().sort((a,b)=>D(a,V)-D(b,V))[0];out.wreckedDriver={out:!r.loose.includes(V),by:R2(D(p,V)),doing:doing(p),mine:p.mood?.mine}}
  }
  r.gl.render=draw;out.seconds=Math.round((performance.now()-T1)/1000);return JSON.stringify(out,null,1).replace(/\\n {3,}/g,' ')})()`));
  if (part('pics')) {
    const shot = async (n, code) => { console.log(n, await ev(`(()=>{try{const r=riverview,m=r.me;${code};r.tick(1e-4);return typeof info==='undefined'?'ok':JSON.stringify(info())}catch(e){return e.stack.slice(0,400)}})()`)); await sleep(120); await snap(n); };
    await shot('w2-jack', `spot();const R0=Math.random;const c=r.cars.filter(c=>c.k<2&&!c.turn).sort((a,b)=>D(a)-D(b))[0];m.x=c.x+3;m.z=c.z;Math.random=()=>.9;r.getIn({V:c,from:'traffic'});Math.random=R0;r.person(true);m.car.v.set(0,0,0);const p=r.peds.slice().sort((a,b)=>D(a)-D(b))[0];let n=0;while(!(p.br&&p.br.landed&&p.br.m)&&n++<300)r.tick(1/60);const V=m.car,dx=p.x-V.x,dz=p.z-V.z,d=Math.hypot(dx,dz);r.view(p.x+dx/d*2+dz/d*2.6,1.9,p.z+dz/d*2-dx/d*2.6,(p.x+V.x)/2,.9,(p.z+V.z)/2)`);
    await shot('w2-tend', `const c=street(13),v=put(16,0),t=put(20,7,{kind:true,nerve:.5}),t2=put(24,-7,{kind:true,nerve:.5});mow(v);r.keys.KeyW=true;run(60*3);clearKeys();m.car.v.set(0,0,0);r.getOut(true);{const a=v.rag?v.rag.p[0]:v;m.x=a.x+10;m.z=a.z+10;}run(2);let n=0,T=[t,t2];while(!T.some(q=>q.low>.9)&&n++<900)r.tick(1/60);run(20);const h=T.find(q=>q.low>.5)||t;const a=v.rag?v.rag.p[0]:v,dx=h.x-a.x,dz=h.z-a.z,d=Math.hypot(dx,dz)||1;const cx=(a.x+h.x)/2,cz=(a.z+h.z)/2;r.view(a.x-dx/d*2.6+dz/d*.8,2.3,a.z-dz/d*2.6-dx/d*.8,h.x,.55,h.z);var info=()=>[doing(h),R2(h.low),R2(D(h,a)),n,!!m.car,T.map(doing)]`);
    await shot('w2-square', `spot();free0();const w=who(9,.3,{nerve:.9});r.recall(w,1);m.x=w.x+Math.sin(w.ry)*8;m.z=w.z+Math.cos(w.ry)*8;m.yaw=Math.atan2(w.x-m.x,w.z-m.z)+Math.PI;run(150);const f=Math.atan2(w.x-m.x,w.z-m.z);r.view(m.x-Math.sin(f)*2.2+Math.cos(f)*2,1.9,m.z-Math.cos(f)*2.2-Math.sin(f)*2,(m.x+w.x)/2,1.1,(m.z+w.z)/2);r.hero.visible=true;var info=()=>[doing(w),R2(D(w)),R2(w.br?.st??-1)]`);
    await shot('w2-square-eyes', `spot(false);free0();const w=who(9,.3,{nerve:.9});r.recall(w,1);m.x=w.x+Math.sin(w.ry)*8;m.z=w.z+Math.cos(w.ry)*8;m.yaw=Math.atan2(w.x-m.x,w.z-m.z)+Math.PI;run(150);m.yaw=Math.atan2(w.x-m.x,w.z-m.z)+Math.PI;m.pitch=-.05;run(1);var info=()=>[doing(w),R2(D(w)),R2(w.br?.st??-1),R2(w.ry),r.me.act]`);
    await shot('w2-square-side', `spot();free0();const w=who(9,.3,{nerve:.9});r.recall(w,1);m.x=w.x+Math.sin(w.ry)*8;m.z=w.z+Math.cos(w.ry)*8;m.yaw=Math.atan2(w.x-m.x,w.z-m.z)+Math.PI;run(240);const f=w.ry+1.57;r.view(w.x+Math.sin(f)*2.6,1.4,w.z+Math.cos(f)*2.6,w.x,1.1,w.z);var info=()=>[doing(w),R2(D(w)),R2(w.br?.st??-1)]`);
    await ev('riverview.free();1');
  }
};
