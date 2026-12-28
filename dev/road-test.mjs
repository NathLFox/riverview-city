// kerbs: shootrv.mjs roadpics (pictures) and roadplay (walking, driving, parked cars, people, editor)
const GO = (x, z, y, tx, tz, ty = 0) => `(()=>{const r=riverview;r.view(${x},${y},${z},${tx},${ty},${tz});return 1})()`;
export const pics = async ({ ev, snap, frames }) => {
  await ev("document.exitPointerLock?.();riverview.time(13);riverview.person(false);1");
  const spots = JSON.parse(await ev(`(()=>{const r=riverview,G=r.G,E=G.edges.filter(e=>e.c<4&&e.len>60),o={};const L=(e,s,f)=>G.lane(e,0,s,f);
    const h=E.find(e=>e.c===3&&r.objs.some(b=>b.semi&&Math.hypot(b.x-L(e,e.len/2,0)[0],b.z-L(e,e.len/2,0)[1])<25)),b=E.find(e=>e.c===1&&e.zeb),q=(e,s,f)=>L(e,s,f).slice(0,2);
    o.down=[...q(h,h.len*.62,h.hw+.9),1.7,...q(h,h.len*.62+2.4,h.hw-.6)];o.across=[...q(h,h.len/2,h.hw+1.4),1.6,...q(h,h.len/2+5,-h.hw)];o.close=[...q(h,h.len/2,h.hw-1.2),.6,...q(h,h.len/2+2.2,h.hw+.2)];o.along=[...q(h,h.len*.3,h.hw+.7),1.7,...q(h,h.len*.3+16,h.hw-1)];
    o.zebra=[...q(b,b.zeb-9,b.hw+1),1.7,...q(b,b.zeb,-1)];const n=G.nodes.find(n=>n.arms.filter(a=>a.e.c<4).length>=4),a=n.arms[0];const p=G.lane(a.e,a.dir,a.e.trim[a.dir]+4,a.e.hw+1.5);o.junction=[p[0],p[1],3,n.x,n.z];o.air=[p[0]+6,p[1]+6,28,n.x,n.z];
    const k=r.parked.filter(p=>p.kerb&&p.over>.38)[200],[nx,nz]=k.kerb,F=[Math.cos(k.ry),-Math.sin(k.ry)];o.parked=[k.x-F[0]*3.6-nx*.3,k.z-F[1]*3.6-nz*.3,.5,k.x,k.z];o.parked2=[k.x-F[0]*5+nx*3,k.z-F[1]*5+nz*3,1.6,k.x,k.z];
    const M=r.MOUTH.filter((m,i,l)=>!i||Math.hypot(m.x-l[i-1].x,m.z-l[i-1].z)>9);M.forEach((m,i)=>{const s=r.ENTRY.indexOf(m)<5?1:-1;o['mouth'+i]=[m.x-m.fx*s*7+m.fz*3,m.z-m.fz*s*7-m.fx*3,1.7,m.x+m.fx*s*3,m.z+m.fz*s*3];o['mside'+i]=[m.x+m.fx*s*6+m.fz*6,m.z+m.fz*s*6-m.fx*6,1.5,m.x,m.z]});return JSON.stringify(o)})()`));
  for (const n in spots) { const [x, z, y, a, b] = spots[n]; await ev(GO(x, z, y, a, b, n.startsWith('parked') ? .4 : 0)); await frames(25); await snap('rd-' + n); }
  { const [x, z, y, a, b] = spots.along; await ev('riverview.time(22.5);1'); await ev(GO(x, z, y, a, b)); await frames(30); await snap('rd-night'); await ev('riverview.time(13);riverview.wx.kind=2;riverview.wx.rain=riverview.wx.wet=riverview.wx.grey=1;1'); await frames(40); await snap('rd-rain'); await ev('riverview.wx.kind=0;riverview.wx.rain=riverview.wx.wet=riverview.wx.grey=0;1'); }
  await ev("riverview.free();riverview.person(false);document.getElementById('byard').click();1"); await new Promise(r => setTimeout(r, 1800)); await ev("Object.assign(riverview.me,{x:-215,z:7508,y:0,yaw:-.9,pitch:-.2});1"); await frames(30); await snap('rd-yard'); console.log(JSON.stringify(Object.keys(spots)));
};
export const play = async ({ ev }) => {
  await ev("document.exitPointerLock?.();riverview.time(13);riverview.person(true);1");
  console.log(await ev(`(()=>{const r=riverview,G=r.G,m=r.me,out={};const draw=r.gl.render;r.gl.render=()=>{};
    const e=G.edges.find(e=>e.c===2&&e.len>120&&!e.zeb),L=f=>G.lane(e,0,e.len/2,f);out.heights=[0,e.hw-.2,e.hw-.05,e.hw+.05,e.hw+2].map(f=>+r.roadY(...L(f).slice(0,2)).toFixed(4));
    let bad=0,deep=0,n=0;for(const q of G.edges)if(q.c<4)for(let s=1;s<q.len;s+=7){for(const f of[-q.hw/2,0,q.hw/2]){n++;const p=G.lane(q,0,s,f);if(r.roadY(p[0],p[1])!==-r.STEP.drop)bad++}}out.lanes=n+' points, not lowered '+bad;
    let up=0;for(const o of r.objs){if(o.car||o.name==='Tree'&&0)continue;if(r.roadY(o.x,o.z)<0){up++;deep=deep||[];deep.push(o.name)}}out.thingsOnRoad=up;out.names=[...new Set(deep||[])];
    const a=L(e.hw+1.6),b=L(-e.hw-1.6);Object.assign(m,{x:a[0],z:a[1],y:0,vx:0,vy:0,vz:0,fly:false,ground:true,yaw:Math.atan2(a[0]-b[0],a[1]-b[1])});r.keys.KeyW=true;let lo=9,hi=-9,jump=0,was=0,air=0,cy=m.cy,cj=0;for(let i=0;i<900;i++){r.tick(1/60);if(i<9)continue;lo=Math.min(lo,m.y);hi=Math.max(hi,m.y);jump=Math.max(jump,Math.abs(m.y-was));was=m.y;cj=Math.max(cj,i>30?Math.abs(m.cy-cy):0);cy=m.cy;if(!m.ground)air++}r.keys.KeyW=false;out.walk={lo:+lo.toFixed(3),hi:+hi.toFixed(3),biggestStep:+jump.toFixed(3),eyeStep:+cj.toFixed(4),air};
    r.gl.render=draw;return JSON.stringify(out)})()`));
  console.log(await ev(`(()=>{const r=riverview,m=r.me,G=r.G,out=[];const draw=r.gl.render;r.gl.render=()=>{};
    for(const k of [0,2,3,7]){const e=G.edges.find(e=>e.c===2&&e.len>140&&!e.zeb),p=G.lane(e,0,30,1.5),V=r.makeRide(k,'#a33',p[0],p[1],Math.atan2(-p[3],p[2]));m.car&&r.scrap(m.car);r.upright(V);m.car=V;Object.assign(m,{x:V.x,z:V.z,fly:false});const rest=[];for(let i=0;i<60;i++)r.tick(1/60);rest.push(V.y.toFixed(3),V.U.y.toFixed(4),V.wheels);
      // slowly over the kerb and on to the pavement
      r.keys.KeyW=true;r.keys.KeyA=true;let hi=-9,tip=1,vm=0,hp=V.hp;for(let i=0;i<110;i++){r.tick(1/60);hi=Math.max(hi,V.y);tip=Math.min(tip,V.U.y);vm=Math.max(vm,V.v.length())}r.keys.KeyW=r.keys.KeyA=false;out.push({k,rest,high:+hi.toFixed(3),tip:+tip.toFixed(3),speed:+vm.toFixed(1),hp:V.hp-hp,ground:r.roadY(V.x,V.z).toFixed(3)});m.car=null;r.scrap(V)}
    r.gl.render=draw;return JSON.stringify(out)})()`));
  console.log(await ev(`(()=>{const r=riverview,l=r.parked.filter(p=>p.kerb),o={up:0,part:0,flat:0,most:0};for(const p of l){const e=p.m.elements,t=Math.abs(e[9]);o.most=Math.max(o.most,Math.asin(t)*180/Math.PI);t>.034?o.up++:t>.004?o.part++:o.flat++}
    const lots=r.parked.filter(p=>!p.kerb);o.others=lots.length;o.othersTilted=lots.filter(p=>Math.abs(p.m.elements[9])>1e-6||Math.abs(p.m.elements[13])>1e-6).length;o.mouth=r.MOUTH.length;
    const c=l[50],id=r.objs.find(b=>b.x===c.x&&b.z===c.z&&b.car);r.ed.ready(id);o.edited=id.name;return JSON.stringify(o)})()`));
};
export const edit = async ({ ev }) => { await ev("document.exitPointerLock?.();1"); // things put down on a road stand on it, and level again off it; a real saved edit does the same
  console.log(await ev(`(()=>{const r=riverview,e=r.G.edges.find(e=>e.c===2&&e.len>140&&!e.zeb),p=r.G.lane(e,0,40,0),out={};
    const put=(ob,x,z)=>r.ed.yardCopy(ob,'t'+Math.random(),{x,y:0,z,ry:0,sx:1,sy:1,sz:1}),ht=o=>[+o.parts[0].m.elements[13].toFixed(3),+o.parts[0].m.elements[9].toFixed(4)];
    const find=n=>r.objs.find(o=>o.name===n&&!o.src&&o.parts.length);for(const n of ['Bench','Phone box','Parked car']){const s=n==='Parked car'?r.objs.find(o=>o.car&&r.parked.some(q=>q.kerb&&q.over>.39&&q.x===o.x)):find(n);if(!s)continue;r.ed.ready(s);const a=put(s,p[0],p[1]),o=[ht(s),ht(a)];const g=r.G.lane(e,0,40,e.hw+2);const b=put(s,g[0],g[1]);o.push(ht(b));out[n]=o}
    return JSON.stringify(out)})()`)); };
export const mount = async ({ ev }) => { await ev("document.exitPointerLock?.();riverview.time(13);riverview.person(true);1"); // every vehicle over the kerb at two speeds, straight on, where there is nothing to hit
  console.log(await ev(`(()=>{const r=riverview,m=r.me,G=r.G,draw=r.gl.render,out=[];r.gl.render=()=>{};let spot;
    for(const e of G.edges){if(e.c>3||e.len<80)continue;for(let s=20;s<e.len-20&&!spot;s+=4)for(const d of[-1,1]){let ok=true;for(let f=-3;f<e.hw+13&&ok;f+=1)for(const w of[-3,-1.5,0,1.5,3]){const p=G.lane(e,0,s+w,f*d);if(!r.dry(p[0],p[1])||r.near(p[0],p[1]).some(b=>b.y1>0&&r.pushOut(b,p[0],p[1],.6))||f>e.hw+.2&&r.roadY(p[0],p[1])<0){ok=false;break}}if(ok){spot=[e,s,d];break}}if(spot)break}
    if(!spot)return 'no clear spot';const [e,s,d]=spot,a=G.lane(e,0,s,(e.hw-6)*d),b=G.lane(e,0,s,(e.hw+6)*d),dx=b[0]-a[0],dz=b[1]-a[1],L=Math.hypot(dx,dz),ry=Math.atan2(-dz,dx);
    for(const c of r.cars)if(Math.hypot(c.x-a[0],c.z-a[1])<60)r.relocate(c);
    for(let k=0;k<14;k++)for(const sp of[3,14])for(const back of[0,1]){const A=back?[b[0],b[1]]:a,V=r.makeRide(k,'#a33',A[0],A[1],back?ry+Math.PI:ry);r.upright(V);m.car=V;Object.assign(m,{x:V.x,z:V.z,fly:false});let up=-9,tip=1,lift=0,gone=0;const q=back?-1:1;
      for(let i=0;i<Math.min(400,(L-1)/sp*60);i++){V.v.x=dx/L*sp*q;V.v.z=dz/L*sp*q;const x=V.x,z=V.z;r.tick(1/60);gone+=Math.hypot(V.x-x,V.z-z);tip=Math.min(tip,V.U.y);lift=Math.max(lift,V.y)}
      if(V.hp<99.5||tip<.97||lift>.25||gone<L-4||V.wheels<3)out.push([k,sp,back,'hp '+V.hp.toFixed(1),'tip '+tip.toFixed(3),'lift '+lift.toFixed(2),gone.toFixed(1),V.wheels].join(' '));m.car=null;r.scrap(V)}
    r.gl.render=draw;return JSON.stringify({tried:56,trouble:out})})()`)); };
