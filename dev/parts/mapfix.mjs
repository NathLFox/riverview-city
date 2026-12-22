import fs from 'node:fs';
const f = 'C:/Users/NathL/riverview-city/map.js'; let s = fs.readFileSync(f, 'utf8');
if (!s.includes('543,935')) { const a = '1085,667 1150,678 1243,690 1290,688`'; if (s.split(a).length !== 2) throw Error('anchor'); s = s.replace(a, a.slice(0, -1) + '\n548,891 543,935 552,985 610,990\n400,985 470,992 552,985`'); fs.writeFileSync(f, s); }
