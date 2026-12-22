import fs from 'node:fs'; let s = fs.readFileSync('shootrv.mjs', 'utf8');
const blk = `  if (want.includes('stunts')) {
    const setup = "const r=riverview,m=r.me,{X,Z}=r;const put=(k,x,z,ry,v)=>{if(m.car){m.car.v.set(0,0,0);r.getOut(true)}Object.assign(m,{x,z,y:0});const p=r.parked.find(p=>!p.gone&&p.k===Math.min(k,1)&&Math.hypot(p.x-x,p.z-z)>60);r.getIn(k===2?{V:r.cars.find(c=>c.k===2),from:'traffic'}:{V:p,from:'parked'});const c=m.car;c.ry=ry;r.upright(c,x,z);c.v.set(Math.cos(ry)*v,0,-Math.sin(ry)*v);m.x=x;m.z=z;return c};const step=n=>{const g=r.gl.render;r.gl.render=()=>{};for(let i=0;i<n;i++)r.tick(1/60);r.gl.render=g;};";
    const scene = async (n, third, hour, body) => { await ev("(()=>{" + setup + "r.person(" + third + ");r.time(" + hour + ");" + body + "})()"); await frames(2); await snap(n); await ev("for(const k in riverview.keys)riverview.keys[k]=false"); };
    const ramp = (i, back) => "const R=r.RAMPS[" + i + "];const c=put(0,R.x-Math.cos(R.ry)*" + back + ",R.z+Math.sin(R.ry)*" + back + ",R.ry,19);r.keys.KeyW=true;";
    await scene('s1-approach', true, 14, ramp(0, 24) + "step(30);");
    await scene('s2-air', true, 14, ramp(0, 24) + "m.yaw=R.ry-Math.PI/2+1.15;m.pitch=-.04;step(1);m.looked=1e9;m.yaw=R.ry-Math.PI/2+1.15;m.pitch=-.02;m.zoom=6;step(128);");
    await scene('s3-seat', false, 14, "m.zoom=3.6;m.looked=-9;" + ramp(0, 24) + "step(70);");
    await scene('s4-crash', true, 13, "const t=r.cars.filter(c=>c.k===0&&!c.turn&&c.e.len>60&&r.dry(c.x,c.z)&&Math.hypot(c.x-X(600),c.z-Z(430))<500).sort((a,b)=>b.e.len-a.e.len)[0];Object.assign(m,{x:t.x,z:t.z});const c=put(0,t.x+Math.cos(t.ry)*16,t.z-Math.sin(t.ry)*16,t.ry+Math.PI,27);t.v=9;r.keys.KeyW=true;m.looked=1e9;m.yaw=c.ry-Math.PI/2+.9;m.pitch=-.25;step(26);");
    await scene('s5-after', true, 13, "const c=m.car;m.looked=1e9;m.yaw=c.ry+Math.PI/2-.6;m.pitch=-.3;m.zoom=3;step(50);");
    await scene('s6-bus', true, 12, "m.zoom=4.5;m.looked=-9;const g=r.G.edges.filter(e=>e.c===2&&e.len>90&&Math.abs(e.p[0][0])<500)[3],q=r.G.lane(g,0,15,3.4);const c=put(2,q[0],q[1],Math.atan2(-q[3],q[2]),17);r.keys.KeyW=true;step(110);");
    await scene('s7-lamp', true, 20.6, "m.zoom=4;const g=r.G.edges.filter(e=>e.c===1&&e.len>90&&Math.abs(e.p[0][0])<500)[2],q=r.G.lane(g,0,12,g.hw+.6);const c=put(0,q[0],q[1],Math.atan2(-q[3],q[2]),22);r.keys.KeyW=true;step(40);");
    await scene('s8-river', true, 15, "m.zoom=3.6;const R=r.RAMPS.find(q=>q.wet);const c=put(0,R.x-Math.cos(R.ry)*24,R.z+Math.sin(R.ry)*24,R.ry,20);r.keys.KeyW=true;let i=0;while(m.car&&m.car.y>-.9&&i++<400)step(1);");
    await ev("(()=>{const r=riverview;let i=0;r.keys.KeyW=true;while(r.me.car&&i++<300)r.tick(1/60);r.keys.KeyW=false})()"); await frames(5); await snap('s9-ashore');
    await ev("(()=>{" + setup + "r.time(13);const R=r.RAMPS[0];r.view(R.x-Math.cos(R.ry+.9)*38,22,R.z+Math.sin(R.ry+.9)*38,R.x+Math.cos(R.ry)*20,0,R.z-Math.sin(R.ry)*20)})()"); await frames(16); await snap('s10-field'); await ev('riverview.free()');
    await ev("document.getElementById('bmap').click()"); await frames(3); await snap('s11-map'); await ev("document.getElementById('mapx').click()");
  }
`; const a = "  console.log(errs ?"; if (!s.includes("includes('stunts')")) s = s.replace(a, () => blk + a); fs.writeFileSync('shootrv.mjs', s);
let t = fs.readFileSync('parts/drive.txt', 'utf8'); t = t.split('m.car.vx=m.car.vz=0').join('m.car.v.set(0,0,0)').replace('Object.assign(c,{x:q[0],z:q[1],ry:Math.atan2(-q[3],q[2]),vx:0,vz:0});', 'c.ry=Math.atan2(-q[3],q[2]);r.upright(c,q[0],q[1]);').replace('c.ry+c.vx', 'c.ry+c.v.x'); fs.writeFileSync('parts/drive.txt', t);
