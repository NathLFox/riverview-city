import fs from 'node:fs'; const F = 'C:/Users/NathL/riverview-city/city.js'; let s = fs.readFileSync(F, 'utf8');
const a = "const [x, z] = spot(1055, 128); claim(x, z, 98, 46, 0); B(x, z, 88, 34, 13, 6, '#5f7387', { shop: false }); gable(x, 13, z, 0, 89, 4, 35, '#545c66', '#5f7387');";
if (s.split(a).length !== 2) throw 1;
s = s.replace(a, () => "let [x, z] = spot(1055, 128); x += 4; claim(x, z, 90, 46, 0); B(x, z, 82, 34, 13, 6, '#5f7387', { shop: false }); gable(x, 13, z, 0, 83, 4, 35, '#545c66', '#5f7387'); // clear of the road on its west side");
fs.writeFileSync(F, s);
