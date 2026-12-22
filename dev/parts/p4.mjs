import fs from 'node:fs'; import path from 'node:path'; const d=import.meta.dirname;
const ed=(f,l)=>{f=path.join(d,f);let s=fs.readFileSync(f,'utf8');for(const [a,b] of l){const n=s.split(a).length-1;if(n!==1)throw Error(n+' matches: '+a);s=s.replace(a,()=>b)}fs.writeFileSync(f,s)};
ed('town.js',[["set + D / 2 + .5)","set + D / 2 + 1.1)"],["k < 9000","k < 14000"]]);
ed('life.js',[["{ freeLot: free, zoneAt, signalAt: phase, me,","{ me,"]]);
