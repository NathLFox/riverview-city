// same eight routes, with the old and the new driving model, logging why the robot stops
import fs from 'node:fs';
const t = fs.readFileSync('parts/drive.txt', 'utf8'), i = t.indexOf('// an autopilot'), j = t.indexOf('// flat out'); let a = t.slice(i, j);
const r = (x, y) => { if (a.split(x).length !== 2) throw Error(a.split(x).length - 1 + ': ' + x); a = a.replace(x, () => y); };
r('[0,1,2].map(k=>{', '[[0,3],[0,12],[0,20],[0,31],[1,9],[1,22],[2,15],[2,28]].map(([k,gi])=>{const stops=[];'); r('e.len>60)[7]', 'e.len>60)[gi]'); r('N=60*120', 'N=60*60'); a = a.split('dist/120').join('dist/60');
r('flip=-flip;revs++', "flip=-flip;revs++;const pt=[c.x+Math.cos(c.ry)*(c.len/2+1.2),c.z-Math.sin(c.ry)*(c.len/2+1.2)];const tr=r.cars.filter(o=>Math.hypot(o.x-pt[0],o.z-pt[1])<(o.len+5)/2).length,wr=[...(r.left||[]),...(r.loose||[])].filter(o=>o!==c&&Math.hypot(o.x-pt[0],o.z-pt[1])<5).length,so=r.near(pt[0],pt[1]).filter(b=>b.y1>.45&&b.y0<1.4&&!b.owner&&r.pushOut(b,pt[0],pt[1],1.3)).map(b=>(b.w*2).toFixed(1)+'x'+(b.d*2).toFixed(1));stops.push((i/60|0)+'s '+(lim===0?'yielding ':'')+(tr?'traffic ':'')+(wr?'wreck ':'')+so.join('/')+(c.hp!==undefined?' hp'+Math.round(c.hp):'')+' at '+[(c.x/1.7+668)|0,(c.z/1.7+510)|0]+' er'+er.toFixed(1))");
r('offRoadPct:', 'stops:stops.slice(0,7),offRoadPct:');
const body = old => "(()=>{const r=riverview,{X,Z,me:m,keys}=r,res={};r.gl.render=()=>{};const T=(n,dt=1/60)=>{for(let i=0;i<n;i++)r.tick(dt)},clear=()=>{for(const k in keys)keys[k]=false};\n" + (old ? a.split('m.car.v.set(0,0,0)').join('m.car.vx=m.car.vz=0') : a) + "\nreturn res.autopilot.map(x=>JSON.stringify(x)).join('\\n')})()";
fs.writeFileSync('parts/cmp-new.txt', body(false)); fs.writeFileSync('parts/cmp-old.txt', body(true));
// the old version, in a folder of its own
fs.mkdirSync('oldcity', { recursive: true }); for (const f of ['map.js', 'graph.js']) fs.copyFileSync('C:/Users/NathL/riverview-city/' + f, 'oldcity/' + f); fs.copyFileSync('city-before-physics.js', 'oldcity/city.js'); fs.copyFileSync('index-before-physics.html', 'oldcity/index.html');
const s = fs.readFileSync('shootrv.mjs', 'utf8').replace("'rv')", "'cmp')");
fs.writeFileSync('cmp-new.mjs', s.replace('parts/probe.txt', 'parts/cmp-new.txt')); fs.writeFileSync('cmp-old.mjs', s.replace('parts/probe.txt', 'parts/cmp-old.txt').replace('C:/Users/NathL/riverview-city', process.cwd().replaceAll('\\', '/') + '/oldcity'));
