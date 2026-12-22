import fs from 'node:fs';
let t = fs.readFileSync('parts/drive-why.txt', 'utf8'); const a = "const x=c.x+Math.cos(c.ry)*u*c.len,z=c.z-Math.sin(c.ry)*u*c.len;"; if (t.split(a).length !== 2) throw 1;
t = t.replace(a, () => "const x=c.p.x+c.F.x*u*c.len,z=c.p.z+c.F.z*u*c.len;"); fs.writeFileSync('parts/drive-why.txt', t);
const s = fs.readFileSync('why-new.mjs', 'utf8'), from = "'C:/Users/NathL/riverview-city'"; if (s.split(from).length !== 2) throw 2;
fs.writeFileSync('why-old.mjs', s.replace(from, () => JSON.stringify(process.cwd().replaceAll('\\', '/') + '/prevcity')));
