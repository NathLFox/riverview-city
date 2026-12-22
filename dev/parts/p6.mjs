import fs from 'node:fs'; const f='C:/Users/NathL/riverview-city/city.js'; let s=fs.readFileSync(f,'utf8');
const a="if (d > .01) { p.x += dx / d * m;"; if(s.split(a).length!==2)throw Error(a); s=s.replace(a,"if (d > .001) { p.x += dx / d * m;"); fs.writeFileSync(f,s);
