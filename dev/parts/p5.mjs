import fs from 'node:fs'; const f='C:/Users/NathL/riverview-city/city.js'; let s=fs.readFileSync(f,'utf8');
for(const [a,b] of [["if (d > .05 && !still)","if (d > .001 && !still)"],
["const q = p.trail[clamp(p.s | 0, 0, p.trail.length - 1)]; return [q[0] - q[3] * p.off, q[1] + q[2] * p.off];","const i = clamp(p.s | 0, 0, p.trail.length - 1), q = p.trail[i], f = clamp(p.s - i, 0, 1); return [q[0] + q[2] * f - q[3] * p.off, q[1] + q[3] * f + q[2] * p.off];"]]){if(s.split(a).length!==2)throw Error(a);s=s.replace(a,()=>b)}
fs.writeFileSync(f,s);
