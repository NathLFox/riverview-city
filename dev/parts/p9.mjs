import fs from 'node:fs'; const D='C:/Users/NathL/riverview-city/', rd=f=>fs.readFileSync('parts/'+f,'utf8');
const ed=(f,l)=>{let s=fs.readFileSync(D+f,'utf8');for(const [a,b] of l){const n=s.split(a).length-1;if(n!==1)throw Error(n+' matches: '+a);s=s.replace(a,()=>b)}fs.writeFileSync(D+f,s)};
let s=fs.readFileSync(D+'city.js','utf8');
const i=s.indexOf('const solid = ('),j=s.indexOf('};',i)+2; let blk=s.slice(i,j);
const b2=blk.replace('cells.get(k).push(b); }','cells.get(k).push(b); b.in.push(k); }\n  return b;').replace('y0, y1 }','y0, y1, in: [] }'); if(!b2.includes('b.in.push')||!b2.includes('in: []'))throw Error('solid');
s=s.slice(0,i)+b2+"\nconst unsolid = b => { for (const k of b.in) { const l = cells.get(k), i = l.indexOf(b); if (i >= 0) l.splice(i, 1); } };"+s.slice(j);
const c0="o.computeBoundingSphere(); tiles.push("; if(s.split(c0).length!==2)throw Error('chunk'); s=s.replace(c0,"l.forEach((e, i) => { e.o = o; e.i = i; }); "+c0); fs.writeFileSync(D+'city.js',s);
ed('city.js',[
["parked.push({ m: mat4(q[0], 0, q[1], ry), c: pick(CARC) }); solid(q[0], q[1], 4, 1.75, 1.45, -1, ry); }","const p = { m: mat4(q[0], 0, q[1], ry), c: pick(CARC), x: q[0], z: q[1], ry }; p.b = solid(q[0], q[1], 4, 1.75, 1.45, -1, ry); parked.push(p); }"],
["chunk(KIND[0].g, lam(), parked.filter((_, i) => i % 9), { far: 380 }); chunk(KIND[1].g, lam(), parked.filter((_, i) => !(i % 9)).map(p => ({ ...p, c: pick(['#f0eee8', '#f0eee8', '#27497c'])})), { far: 380 });","parked.forEach((p, i) => { p.k = i % 9 ? 0 : 1; p.len = KIND[p.k].len; if (p.k) p.c = pick(['#f0eee8', '#f0eee8', '#27497c']); }); for (const k of [0, 1]) chunk(KIND[k].g, lam(), parked.filter(p => p.k === k), { far: 380 });"],
["    for (const p of crossing)","    for (const V of me.car ? [me.car, ...left] : left) if (Math.abs(V.x - c.x) + Math.abs(V.z - c.z) < 40) for (const u of [-.45, 0, .45]) see(V.x + Math.cos(V.ry) * V.len * u, V.z - Math.sin(V.ry) * V.len * u);\n    for (const p of crossing)"],
["const m = Math.min(d, p.v * 1.5 * dt, go ? 9 : 0)","if (p.flee > 0) p.flee -= dt; const m = Math.min(d, p.v * (p.flee > 0 ? 3 : 1.5) * dt, go ? 9 : 0)"],
["if (farOff(p.x, p.z) > 300) dropPed(p, 130);","if (me.car) dodge(p, dt); if (farOff(p.x, p.z) > 300) dropPed(p, 130);"],
["setTimeout(() => { f(); me.vy","setTimeout(() => { getOut(true); f(); me.vy"],
["const use = () => { // what E does here\n","const use = () => { // what E does here\n  if (me.car) return { s: Math.abs(me.car.f) < 1.5 ? 'Get out' : '', f: () => getOut(), now: true }; const r = ride(), take = r && { s: (r.from === 'left' ? 'Drive this ' : 'Steal this ') + SPEC[r.V.k].n, f: () => getIn(r), now: true }; if (r && r.g < 1.2) return take;\n"],
["f: () => map(true), now: true };\n","f: () => map(true), now: true };\n  return take;\n"],
["const u = fade ? null : use(), s = u ?","const u = fade ? null : use(), s = u && u.s ?"],
["// ---------- sound",rd('drive.js')+"// ---------- sound"],
["\n\n// ---------- map ----------","\n"+rd('carsound.js')+"\n// ---------- map ----------"],
["$('dot').hidden = v;","$('dot').hidden = v || !!me.car; if (me.car) { me.yaw = me.car.ry - PI / 2; me.pitch = v ? -.16 : -.04; }"],
["const fly = () => { ","const fly = () => { if (me.car) return say('Get out first'); "],
["const look = (dx, dy, s) => { ","const look = (dx, dy, s) => { me.looked = T0; "],
["if (me.ground && !me.fly) { me.vy = 7.2;","if (me.ground && !me.fly && !me.car) { me.vy = 7.2;"],
["if (e.code === 'KeyV') person();","if (e.code === 'KeyV') person(); if (e.code === 'KeyH' && me.car) honk(0);"],
["$('jump').onpointerdown = jump;","$('jump').onpointerdown = () => { if (me.car) keys.Space = true; else jump(); }; for (const n of ['pointerup', 'pointercancel', 'pointerleave']) $('jump').addEventListener(n, () => keys.Space = false);"],
["<dt>Map</dt><dd>Travel between the sights</dd>","<dt>Cars</dt><dd>Walk up and tap to steal one</dd><dt>Map</dt><dd>Travel between the sights</dd>"],
["    walk(dt); focus.x","    if (me.car) drive(dt); else walk(dt); focus.x"],
["self.riverview = { hero,","self.riverview = { parked, left, near, pushOut, dry, boxOf, SPEC, getIn, getOut, ride, hero,"],
["shot = true; hero.visible = false;","shot = true; hero.visible = false;"]]);
ed('index.html',[
['<dt>E</dt><dd>Use the lift or metro</dd>','<dt>E</dt><dd>Steal a car, get out, use the lift</dd><dt>In a car</dt><dd>W A S D drive, Space handbrake, H horn</dd>'],
['<button id="hint"','<div id="speed" class="plate" hidden><b id="mph">0</b> mph</div>\n<button id="hint"'],
['#dot{position','#speed{position:fixed;left:50%;bottom:16px;transform:translateX(-50%);padding:10px 18px;font:600 17px/1 "Barlow Condensed","Arial Narrow",Arial;white-space:nowrap;pointer-events:none}#speed b{display:inline-block;min-width:38px;text-align:right;font-size:32px;font-variant-numeric:tabular-nums}\n#dot{position'],
['.third #hint{bottom:20px}}','.third #hint{bottom:20px}.driving #hint{bottom:92px}}'],
['and touch controls.">','cars, vans and buses you can steal and drive, and touch controls.">']]);
