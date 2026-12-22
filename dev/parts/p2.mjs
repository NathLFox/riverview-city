import fs from 'node:fs'; import path from 'node:path'; const d=import.meta.dirname;
const ed=(f,l)=>{f=path.join(d,f);let s=fs.readFileSync(f,'utf8');for(const [a,b] of l){const n=s.split(a).length-1;if(n!==1)throw Error(n+' matches: '+a);s=s.replace(a,()=>b)}fs.writeFileSync(f,s)};
ed('life.js',[["const agree = (c, o) => o.turn.from","const agree = (c, o) => !o.turn || o.turn.from"],["clamp(p.lx / M.W * 100, 8, 92)","clamp(p.lx / M.W * 100, 13, 86)"]]);
ed('town.js',[["chunk(r.build(), lam(), roofs,","chunk(r.build(), propMat, roofs,"],["B(x, z + 9.5, 8.5, 8.5, 25, 1, '#c4b89e', { shop: false });","B(x, z + 9.5, 8.5, 8.5, 25, 4, '#c4b89e', { shop: false }); for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) for (const [y, h, w] of [[14.2, 3.6, 1.5], [7, 4.2, 1.2]]) S.box(x + a * 4.26, y, z + 9.5 + b * 4.26, a ? .12 : w, h, b ? .12 : w, '#39424a');"]]);
ed('make.mjs',[["let hour = 16.6","let hour = 15.4"],["16:36</b>","15:24</b>"],["value=\"16.6\"'","value=\"15.4\"'"]]);
