import fs from 'node:fs'; let s = fs.readFileSync('shootrv.mjs', 'utf8');
const blk = `  if (want.includes('supers')) {
    await ev("(()=>{const r=riverview,R=r.RAMPS[0],c=Math.cos(R.ry),q=Math.sin(R.ry);self.show=(a,b)=>[R.x-c*(30+a)+q*b,R.z+q*(30+a)+c*b];r.time(14);self.five=['#c3121c','#f39a12','#aab3bb','#ff6a13','#e9ecef'].map((col,i)=>{const [x,z]=show(0,(i-2)*3.6),V=r.makeRide(i+3,col,x,z,R.ry+.0);r.upright(V,x,z);return V})})()");
    const look = async (n, a, b, y, ta, tb, ty) => { await ev("(()=>{const p=show(" + a + "," + b + "),t=show(" + ta + "," + tb + ");riverview.view(p[0]," + y + ",p[1],t[0]," + ty + ",t[1])})()"); await frames(4); await snap(n); };
    await look('u1-front', -8.5, -7, 2.6, 0, 0, .5); await look('u2-back', 8.5, 6, 2.6, 0, 0, .6);
    for (let i = 0; i < 5; i++) { const b = (i - 2) * 3.6; await ev("five.forEach((V,j)=>V.g.visible=j===" + i + ")"); await look('u3-side' + i, -2.6, b - 4.6, 1.3, 0, b, .55); }
    await ev("five.forEach(V=>riverview.scene.remove(V.g));riverview.free()");
    const take = "const r=riverview,m=r.me;r.time(14);const take=(k,x,z,ry,v)=>{if(m.car){m.car.v.set(0,0,0);r.getOut(true)}m.x=x;m.z=z;m.y=0;r.getIn({V:r.parked.find(p=>!p.gone&&p.k===k&&Math.hypot(p.x-x,p.z-z)>60),from:'parked'});const c=m.car;c.ry=ry;r.upright(c,x,z);c.v.set(Math.cos(ry)*v,0,-Math.sin(ry)*v);return c};const g=r.G.edges.filter(e=>e.c===1&&e.len>120)[3],q=r.G.lane(g,0,25,3.2),ry=Math.atan2(-q[3],q[2]);";
    for (const [n, k, third, n2] of [['u4-seat-cavallo', 3, false, 40], ['u5-seat-merlin', 6, false, 40], ['u6-chase', 7, true, 70]]) { await ev("(()=>{" + take + "r.person(" + third + ");take(" + k + ",q[0],q[1],ry,15);r.keys.KeyW=true;for(let i=0;i<" + n2 + ";i++)r.tick(1/60);r.keys.KeyW=false})()"); await frames(2); await snap(n); }
    await ev("(()=>{const r=riverview,m=r.me;m.car.v.set(0,0,0);r.getOut(true);r.person(true);const p=r.parked.filter(p=>p.k>2&&!p.gone).sort((a,b)=>Math.hypot(a.x-r.X(766),a.z-r.Z(427)-8)-Math.hypot(b.x-r.X(766),b.z-r.Z(427)-8));self.nearest=p.slice(0,5).map(p=>p.k+' '+Math.hypot(p.x-r.X(766),p.z-r.Z(427)-8).toFixed(0)+'m')+' parked '+p.length+' traffic '+r.cars.filter(c=>c.k>2).length;const a=p[0];m.x=a.x-Math.sin(a.ry)*2.4;m.z=a.z-Math.cos(a.ry)*2.4;m.y=0;r.time(20.6)})()"); await frames(40); await snap('u7-street-night'); console.log(await ev('nearest'));
    await ev("(()=>{const r=riverview,c=r.cars.find(c=>c.k>2&&r.at(c.x,c.z)&32);r.time(12);r.view(c.x+Math.cos(c.ry+.6)*9,2.5,c.z-Math.sin(c.ry+.6)*9,c.x,.5,c.z)})()"); await frames(2); await snap('u8-traffic'); await ev('riverview.free()');
  }
`; const a = "  if (want.includes('stunts')) {"; if (!s.includes("includes('supers')")) s = s.replace(a, () => blk + a); fs.writeFileSync('shootrv.mjs', s);
let p = fs.readFileSync('parts/probe.txt', 'utf8'); const r = (x, y) => { if (p.split(x).length !== 2) throw Error(x); p = p.replace(x, () => y); };
r('p.k===Math.min(k,1)&&', 'p.k===(k===2?1:k)&&'); r('[0,1,2].map(k=>{const c=put', '[0,3,4,5,6,7].map(k=>{const c=put');
r('res.bigJump=[0,1].map', 'res.bigJump=[0,3,4,5,6,7].map'); r('res.jumps=r.RAMPS.slice(2).map(R=>JSON.stringify(jump(R,0,30)))', "res.jumps=[3,4,5,6,7].map(k=>r.RAMPS.slice(2).map(R=>{const j=jump(R,k,30);return j.mph+'mph/'+j.far+'m/up'+j.minUp+'/hp'+j.hp}).join(' | '))");
r('[[0,0],[0,1],[0,2],[2,0]]', '[[0,0],[7,0],[3,1],[6,2],[2,0]]'); r('for(const k of [0,1,2])for(const [a,b]', 'for(const k of [0,3,4,5,6,7])for(const [a,b]'); r('V.y>14', 'V.y>25'); r('length()>48', 'length()>80');
r('// 3. crashes', `// speed: straight, flat, nothing in the way (along the meadow)
res.pace=[0,3,4,5,6,7].map(k=>{const S2=r.SPEC[k],s0=r.near;const g=r.G.edges.filter(e=>e.len>300).sort((a,b)=>b.len-a.len)[0];const c=put(k,0,0,0);let t=0,t60=0,tp=0;for(let i=0;i<1200;i++){c.p.x=0;c.p.z=0;r.upright;const v=c.v.length();c.p.set(m.x=r.X(700),c.p.y,m.z=r.Z(800));keys.KeyW=true;T(1);t+=1/60;const n=c.v.length();if(!t60&&n>26.8)t60=t;tp=Math.max(tp,n)}clear();return S2.n+' 0-60 '+t60.toFixed(1)+'s top '+Math.round(tp*2.237)});
// 3. crashes`);
fs.writeFileSync('parts/probe.txt', p);
