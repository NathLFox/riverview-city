import { createRequire } from 'node:module'; import fs from 'node:fs'; const req=createRequire(import.meta.url),d='C:/Users/NathL/riverview-city/';const M=req(d+'map.js'),G=req(d+'graph.js')(M);
const q=([x,z])=>`${(x/M.K+M.CX).toFixed(1)},${(z/M.K+M.CY).toFixed(1)}`,pl=a=>a.map(p=>p.join()).join(' ');
let s='<svg xmlns="http://www.w3.org/2000/svg" width="1536" height="1024" style="position:absolute;left:0;top:0">';
for(const k in M.land)s+=`<polygon points="${pl(M.land[k])}" fill="none" stroke="#0ff" stroke-width="2"/>`;
for(const e of G.edges)s+=`<polyline points="${e.p.map(q).join(' ')}" fill="none" stroke="${['','#f00','#ff0','#f0f','#fff'][e.c]}" stroke-width="2"/>`;
for(const n of G.nodes)s+=`<circle cx="${n.x/M.K+M.CX}" cy="${n.z/M.K+M.CY}" r="3" fill="${n.arms.length<2?'#f00':n.signal?'#0f0':'#fff'}"/>`;
for(const r of M.rails)s+=`<polyline points="${pl(r)}" fill="none" stroke="#fa0" stroke-dasharray="4 3" stroke-width="2"/>`;
for(const r of M.parks)s+=`<polygon points="${pl(r)}" fill="#0f03" stroke="#0f0"/>`;for(const r of M.paths)s+=`<polyline points="${pl(r)}" fill="none" stroke="#fb8"/>`;for(const r of M.lakes)s+=`<polygon points="${pl(r)}" fill="none" stroke="#0ff"/>`;
fs.writeFileSync('crops/overlay.html',`<body style="margin:0"><img src="map.png">${s}</svg>`);
// connectivity
const seen=new Set,walk=n=>{const st=[n];let c=0;while(st.length){const x=st.pop();if(seen.has(x))continue;seen.add(x);c++;for(const a of x.arms)if(a.e.c<4)st.push(a.dir?a.e.a:a.e.b)}return c};
console.log('nodes',G.nodes.length,'edges',G.edges.length,'km',(G.edges.reduce((a,e)=>a+e.len,0)/1000).toFixed(1),'signals',G.nodes.filter(n=>n.signal).length,'groups',G.nodes.map(n=>seen.has(n)?0:walk(n)).filter(Boolean),'short',G.edges.filter(e=>e.len<25).map(e=>q([e.a.x,e.a.z])+' '+e.len.toFixed(0)));
