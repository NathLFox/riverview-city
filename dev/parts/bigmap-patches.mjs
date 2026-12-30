// the big map zooms and scrolls (bigmap.js). Run by p36.mjs after town-patches
import fs from 'node:fs';
export default (fix, all) => {
  fix('for (const p of PLACES) { const b = document.createElement(\'button\');', fs.readFileSync('dev/parts/bigmap.js', 'utf8') + 'for (const p of PLACES) { const b = document.createElement(\'button\'); BIG.B.push([b, p]);');
  fix("b.style.left = clamp(p.lx / M.W * 100, 13, 86) + '%'; b.style.top = (p.ly + NORTH) / (M.H + NORTH) * 100 + '%'; ", '');
  fix('bg.drawImage(mapC, 0, 0); whoMap();', 'bigOpen(); whoMap();');
  fix("'Pick a place to go straight there, vehicle and all.' : 'Pick a place to go straight there.';", "'Pick a place to go straight there, vehicle and all.' : 'Pick a place to go straight there.'; $('maphow').textContent = pad.on ? 'Triggers zoom, right stick moves.' : matchMedia('(pointer:coarse)').matches ? 'Pinch to zoom, drag to move.' : 'Scroll to zoom, drag to move.';");
  fix("if (e.code === 'Escape' || e.code === 'KeyM') map(false); return; }", "if (e.code === 'Escape' || e.code === 'KeyM') map(false); else bigKey(e); return; }");
  fix('if (!blind) mini(dt);', "if (!blind) { mini(dt); if (!$('map').hidden) bigStep(dt); }");
  fix("$('bigc').width = mapC.width; $('bigc').height = mapC.height;\n", '\n'); fix("$('whoc').width = mapC.width; $('whoc').height = mapC.height;\n", '\n');
  fix("const px = mapC.width / ($('whoc').clientWidth || mapC.width), at = o => [clamp(mx(o.x) * MS, 12 * px, mapC.width - 12 * px), clamp(mz(o.z) * MS, 12 * px, mapC.height - 12 * px)], used = []; wg.clearRect(0, 0, mapC.width, mapC.height);", "const { width: CW, height: CH } = $('whoc'), px = CW / ($('whoc').clientWidth || CW), at = o => { const q = bigOf(o); return [clamp(q[0] * px, 12 * px, CW - 12 * px), clamp(q[1] * px, 12 * px, CH - 12 * px)]; }, used = [], faint = o => { const [x, y] = bigOf(o); return x < 0 || y < 0 || x * px > CW || y * px > CH ? .5 : 1; }; wg.clearRect(0, 0, CW, CH); // see through at the rim: off that way");
  fix("if (!(m.car && m.car === me.car)) whoDot(wg, ...at(m), 7 * px, m); arrow(wg, ...p, 11 * px, myCol());", "if (!(m.car && m.car === me.car)) { wg.globalAlpha = faint(m); whoDot(wg, ...at(m), 7 * px, m); } wg.globalAlpha = faint(me); arrow(wg, ...p, 11 * px, myCol()); wg.globalAlpha = 1;");
  fix('b[0] > mapC.width - b[2] || b[1] < h || b[1] > mapC.height - h', 'b[0] > CW - b[2] || b[1] < h || b[1] > CH - h');
  // controller: triggers zoom, the right stick moves it, and going past the last place in view slides along
  fix("at = [mx(me.x), mz(me.z)], r = $('mapbox').getBoundingClientRect(), d = b => { const [x, y] = mid(b); return Math.hypot(x - r.left - at[0] / M.W * r.width, y - r.top - at[1] / (M.H + NORTH) * r.height); };", "r = $('mapbox').getBoundingClientRect(), at = BIG.z > 1.01 ? [r.width / 2, r.height / 2] : bigOf(me), d = b => { const [x, y] = mid(b); return Math.hypot(x - r.left - at[0], y - r.top - at[1]); };");
  fix("if (box.id === 'netbox') first = l.find(", "if (box.id === 'intro') first = $('go'); /* not the city buttons above it */ if (box.id === 'netbox') first = l.find(");
  fix('if (d < far) { far = d; best = b; } } if (best) padPick(best);', "if (d < far) { far = d; best = b; } } if (best) padPick(best); else if (box.id === 'map') bigPan(dx * 160, dy * 160);");
  fix("    if (box.id === 'looks') { const [q]", "    if (box.id === 'map' && !fresh) { const [q, r] = padStick(g.axes[2], g.axes[3], 1.4), z = val(g, 7) - val(g, 6), [w] = bigBox(); if (q || r) bigPan(q * w * dt, r * w * dt); if (Math.abs(z) > .05) bigZoom(Math.exp(z * dt * 2.2)); }\n    if (box.id === 'looks') { const [q]");
  fix('self.riverview = { ', 'self.riverview = { BIG, bigAt, bigOf, bigZoom, bigPan, bigMost, bigBox, ');
  let h = fs.readFileSync('index.html', 'utf8'); const put = (a, b) => { if (h.split(b).length === 2) return; if (h.split(a).length !== 2) throw Error('bigmap: page: ' + a.slice(0, 80)); h = h.replace(a, () => b); };
  put('<button id="mapx">Close map</button>', '<span id="maphow"></span><button id="mapout" aria-label="Zoom out">−</button><button id="mapin" aria-label="Zoom in">+</button><button id="mapme">Find me</button><button id="mapx">Close map</button>');
  put('#mapbox #whoc{', '#mapbox{touch-action:none;overflow:clip;user-select:none;-webkit-user-select:none}#mapbox.far{cursor:grab}#mapbox.drag,#mapbox.drag button{cursor:grabbing}#mapbar button:disabled{opacity:.45}#maphow{opacity:.75}#mapbox #whoc{');
  fs.writeFileSync('index.html', h);
};
