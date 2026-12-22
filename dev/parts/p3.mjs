import fs from 'node:fs'; import path from 'node:path'; const f=path.join(import.meta.dirname,'life.js');let s=fs.readFileSync(f,'utf8');
const a="q = t.p[Math.floor(t.d > 0 ? s : L - 1 - s)]"; if(s.split(a).length!==2)throw Error('x'); s=s.replace(a,"q = t.p[t.d > 0 ? Math.floor(s) : L - 1 - Math.floor(s)]"); fs.writeFileSync(f,s);
