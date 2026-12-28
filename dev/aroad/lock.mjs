// what stands in the way of the A road (dev/aroad/clear.json, from shootrv arclear) into map.js. Takes out its own earlier entries first
import fs from 'node:fs'; let m = fs.readFileSync('map.js', 'utf8').replace(/^    "[^\n]*"aroad":1[^\n]*\n/gm, ''); const o = JSON.parse(fs.readFileSync('dev/aroad/clear.json')), have = new Set([...m.matchAll(/^    "([^"]+)": \{/gm)].map(a => a[1])), out = o.out.filter(a => !a[6]);
for (const [id, name, x, z] of o.hit) if (!out.some(a => a[0] === id)) console.log('a support stands in', id, name);
// garden walls and hedges of houses that go
const l = out.filter(a => !have.has(a[0])).map(([id, , n, x, z, ry]) => '    ' + JSON.stringify(id) + ': ' + JSON.stringify({ del: 1, aroad: 1, n, t: [+x.toFixed(4), 0, +z.toFixed(4), +ry.toFixed(4), 1, 1, 1] }) + ',\n');
m = m.replace(/  locked: \{\r?\n/, a => a + l.join('')); fs.writeFileSync('map.js', m); console.log('locked', l.length, 'already', out.filter(a => have.has(a[0])).map(a => a[0]).join(' '));
