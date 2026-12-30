// Fairfax: node dev/lockin.mjs <db_list file of `edits-fairfax`> fairfax writes dev/town/locked.json; then run node dev/town/plan.mjs
// copies the editor's saved changes (a db_list file of the artifact's `edits`) into `locked` in map.js: node dev/lockin.mjs <file>
import fs from 'node:fs'; import path from 'node:path'; import { createRequire } from 'node:module';
const f = path.join(import.meta.dirname, '../map.js'), FX = process.argv[3] === 'fairfax', fx = path.join(import.meta.dirname, 'town/locked.json'), old = FX ? fs.existsSync(fx) ? JSON.parse(fs.readFileSync(fx, 'utf8')) : {} : createRequire(import.meta.url)('../map.js').locked, items = {};
for (const l of fs.readFileSync(process.argv[2], 'utf8').split('\n')) { const i = l.indexOf('{'); if (i < 0) continue; let d; try { d = JSON.parse(l.slice(i)); } catch { continue; } if (/^s\d+$/.test(d.id || '')) Object.assign(items, d.data.items); }
const out = { ...old }, diff = [];
for (const [id, v] of Object.entries(items)) {
  if (!/^[a-z0-9@.,#+-]+$/i.test(id) || !Array.isArray(v.t) || v.t.length !== 7 || !v.t.every(Number.isFinite)) throw Error('odd record ' + id);
  const n = { ...(old[id]?.firefox && { firefox: 1 }), ...(old[id]?.unless && { unless: old[id].unless }), ...(v.del && { del: 1 }), ...(v.src && { src: v.src }), n: v.n, t: v.t };
  const extra = Object.keys(v).filter(k => !['n', 't', 'del', 'src'].includes(k)); if (extra.length) throw Error(id + ' has ' + extra);
  if (!old[id]) diff.push('new     ' + id + (v.del ? ' (removed)' : '')); else if (JSON.stringify(old[id].t) !== JSON.stringify(n.t) || !!old[id].del !== !!n.del) diff.push('changed ' + id); out[id] = n;
}
for (const id in old) if (!items[id] && !old[id].unless) diff.push('locked but no longer saved: ' + id);
if (FX) { fs.writeFileSync(fx, JSON.stringify(out)); console.log('Fairfax:', Object.keys(items).length, 'saved,', Object.keys(out).length, 'locked\n' + diff.join('\n')); process.exit(); }
let s = fs.readFileSync(f, 'utf8'); const a = s.indexOf('  locked: {'), b = s.indexOf('} },', a); if (a < 0 || b < 0) throw Error('locked block not found');
s = s.slice(0, a) + '  locked: {\n' + Object.entries(out).map(([k, v]) => `    ${JSON.stringify(k)}: ${JSON.stringify(v)}`).join(',\n') + s.slice(b + 1); fs.writeFileSync(f, s);
console.log(Object.keys(items).length, 'saved,', Object.keys(out).length, 'locked\n' + diff.join('\n'));
