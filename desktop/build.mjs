// Copies the game from the folder above into app/, swapping the internet bits for local copies.
// Run: npm run pack  (or npm run dist to make the .exe)
import fs from 'node:fs'; import path from 'node:path';
const src = path.resolve('..'), out = path.resolve('app');
fs.rmSync(out, { recursive: true, force: true }); fs.mkdirSync(out, { recursive: true });
for (const f of ['city.js', 'editor.js', 'map.js', 'town.js', 'graph.js']) fs.copyFileSync(path.join(src, f), path.join(out, f));
fs.cpSync('vendor', path.join(out, 'vendor'), { recursive: true }); fs.copyFileSync('shim.js', path.join(out, 'shim.js'));
let html = fs.readFileSync(path.join(src, 'index.html'), 'utf8');
{ const v = (p => p.build?.buildVersion || p.version)(JSON.parse(fs.readFileSync('package.json', 'utf8'))); if (!html.includes('>v' + v + '</div>')) throw Error('the page does not say v' + v + ': run node dev/parts/p36.mjs in the folder above first'); }
const swap = (a, b) => { if (html.split(a).length !== 2) throw Error('index.html changed, cannot find: ' + a.slice(0, 80)); html = html.replace(a, () => b); };
swap(html.match(/<link rel="stylesheet" href="https:\/\/fonts\.googleapis\.com[^>]*>/)[0], '<link rel="stylesheet" href="vendor/fonts.css">');
swap('<script src="https://cdnjs.cloudflare.com/ajax/libs/three.js/0.160.0/three.min.js"></script>', '<script src="vendor/three.min.js"></script>\n<script src="shim.js"></script>');
html = html.replace(/<link rel="preconnect"[^>]*>\s*/g, '');
if (/https?:\/\/(?!www\.w3\.org)/.test(html)) console.warn('note: index.html still mentions a web address:', html.match(/https?:\/\/[^"' )]+/g));
fs.writeFileSync(path.join(out, 'index.html'), html);
console.log('app/ ready:', fs.readdirSync(out).join(', '));
