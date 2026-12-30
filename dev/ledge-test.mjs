// free fall is decided by what is under your feet: shootrv.mjs ledge
export default async ({ ev, snap }) => {
  console.log(await ev(`(()=>{const r=riverview,m=r.me,draw=r.gl.render,R=n=>Math.round(n*100)/100,out={};r.gl.render=()=>{};r.time(13);r.person(true);
  self.set=(x,z,y,o={})=>{r.free();if(m.rag)r.ragEnd();r.lockHold(null);Object.assign(m,{x,z,y,yaw:0,pitch:-.1,vx:0,vz:0,vy:0,ground:false,fly:false,ragNext:null,hurt:null,hp:undefined,cy:y+1.68,...o});for(const q of r.peds)if(Math.hypot(q.x-x,q.z-z)<30){q.rag=null;q.x+=400}};
  const X=r.X(265),Z=r.Z(460),go=n=>{let at=null;for(let i=0;i<n;i++){r.tick(1/60);if(m.rag&&!at)at=[R(i/60),R(m.y)]}return at};
  out.trace={ground:R(r.under(X,Z,10)),river:R(r.under(r.X(560),r.Z(285),0))};
  const V=r.makeRide(2,'#fff',X,Z,0);r.upright(V,X,Z);V.b=null;r.left.push(V);out.trace.bus=R(r.under(X,Z,10));set(X,Z,7.5);out.ontoBusFrom7m=go(6);r.left.splice(r.left.indexOf(V),1);r.scrap(V);
  // flat roofs of all heights: jump on the spot, then walk off the edge
  const roofs=r.boxesAll().filter(b=>b.y0<=0&&b.w>3&&b.d>3&&b.y1>2&&b.y1<40),pickd=[2.2,3,3.5,4,5,8,14,25].map(h=>roofs.reduce((a,b)=>Math.abs(b.y1-h)<Math.abs(a.y1-h)?b:a));out.roofs=[];
  for(const b of pickd){const row={h:R(b.y1)};set(b.x,b.z,b.y1+.01,{ground:true});go(5);row.stand=[m.ground,!!m.rag];let any=false;for(let j=0;j<2;j++){r.jump();any=!!go(75)||any}row.jumpTumbles=any;row.y=R(m.y);
    let best=null;for(let k=0;k<4;k++){const u=k<2?(k?-1:1)*(b.w):0,v=k>1?(k>2?-1:1)*(b.d):0,px=e=>b.x+(u+Math.sign(u)*e)*b.c+(v+Math.sign(v)*e)*b.s,pz=e=>b.z-(u+Math.sign(u)*e)*b.s+(v+Math.sign(v)*e)*b.c;const d=Math.min(r.under(px(.5),pz(.5),b.y1),r.under(px(1.5),pz(1.5),b.y1));if(!best||d>best.d)best={d,x:px(-1.2),z:pz(-1.2),a:Math.atan2(px(1)-b.x,pz(1)-b.z)}}
    set(best.x,best.z,b.y1+.01,{ground:true,yaw:best.a+Math.PI});go(3);r.keys.KeyW=true;let off=null,t=null,y=null;for(let i=0;i<300&&!m.rag;i++){const g=m.ground;r.tick(1/60);if(g&&!m.ground&&off===null)off=i;if(m.rag){t=R((i-off)/60);y=R(m.y)}if(m.ground&&off!==null)break}r.keys.KeyW=false;row.drop=R(best.d);row.tumbleAfterEdge=t;let n=0;while(m.rag&&n++<900)r.tick(1/60);row.upAgain=!m.rag;out.roofs.push(row)}
  // nothing in everyday walking or travelling sets it off
  const bad=[];for(const p of r.PLACES){set(p.go[0],p.go[1],0);m.y=Math.max(0,r.floorAt(m.x,m.z,2));m.ground=true;for(const a of [0,2.1,4.2]){m.yaw=a;r.keys.KeyW=r.keys.ShiftLeft=true;const h=go(50);r.keys.KeyW=r.keys.ShiftLeft=false;if(h)bad.push([p.n,R(m.x),R(m.z),R(m.y)])}}out.places=r.PLACES.length;out.wrongly=bad;
  r.gl.render=draw;return JSON.stringify(out).replaceAll('},','},\\n')})()`));
};
