import fs from 'node:fs'; const D='C:/Users/NathL/riverview-city/';
const ed=(f,l)=>{let s=fs.readFileSync(D+f,'utf8');for(const [a,b] of l){const n=s.split(a).length-1;if(n!==1)throw Error(n+' matches: '+a);s=s.replace(a,()=>b)}fs.writeFileSync(D+f,s)};
const avatar=`// ---------- third person ----------
const hero = new T.Group(), heroIn = new T.Group(), part = (f, parent, x, y, z) => { const b = new Batch(); f(b); const g = new T.Group(), m = new T.Mesh(b.build(), propMat); m.castShadow = true; g.add(m); g.position.set(x, y, z); parent.add(g); return g; };
heroIn.position.y = -.95; hero.add(heroIn); hero.rotation.order = 'YXZ'; hero.visible = false; scene.add(hero);
const JK = '#c9222a', JN = '#34507c', SKIN = '#d9a277', HR = '#3a2519', SOLE = '#f1efe8';
const torso = part(b => {
  b.geo(new T.CylinderGeometry(.215, .175, .56, 12).scale(1.1, 1, .7), mat4(0, .3, 0), JK).geo(new T.CylinderGeometry(.217, .21, .13, 12).scale(1.1, 1, .71), mat4(0, .39, 0), '#f1efe8').geo(new T.CylinderGeometry(.18, .178, .08, 12).scale(1.1, 1, .72), mat4(0, .03, 0), '#23272d');
  b.geo(new T.TorusGeometry(.095, .04, 6, 12).rotateX(PI / 2), mat4(0, .585, -.015), '#a51a22').cyl(0, .55, 0, .06, .055, .12, SKIN, 8).box(0, .12, -.21, .3, .38, .15, '#23272d').box(0, .16, -.295, .22, .17, .04, '#3a4049'); for (const s of [-.12, .12]) b.box(s, .1, .145, .045, .42, .02, '#23272d');
}, heroIn, 0, .86, 0);
const headG = part(b => { b.geo(new T.SphereGeometry(.13, 14, 10).scale(.95, 1.15, 1), mat4(0, .1, 0), SKIN).geo(new T.SphereGeometry(.145, 14, 8, 0, PI * 2, 0, PI * .52).rotateX(-.35).scale(1, 1.08, 1.04), mat4(0, .12, -.012), HR).box(0, .07, .12, .03, .05, .045, SKIN); for (const s of [-1, 1]) b.box(s * .048, .11, .117, .026, .03, .02, '#1a1512').geo(new T.SphereGeometry(.03, 6, 5), mat4(s * .125, .08, 0), SKIN); }, torso, 0, .7, 0);
const legs = [-1, 1].map(s => { const hip = part(b => b.cyl(0, -.43, 0, .07, .088, .45, JN, 8), heroIn, s * .095, .88, 0), knee = part(b => b.cyl(0, -.38, 0, .06, .071, .4, JN, 8).box(0, -.44, .045, .115, .085, .28, SOLE).box(0, -.385, .03, .1, .05, .2, '#2d5fa6'), hip, 0, -.43, 0); return { hip, knee }; });
const arms = [-1, 1].map(s => { const sh = part(b => b.cyl(0, -.28, 0, .05, .066, .31, JK, 8), torso, s * .265, .51, 0), el = part(b => b.cyl(0, -.24, 0, .045, .052, .26, JK, 8).geo(new T.SphereGeometry(.05, 8, 6).scale(.8, 1.2, 1), mat4(0, -.28, 0), SKIN), sh, 0, -.27, 0); return { sh, el }; });
const turn = (a, b, k) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * k;
const camBlocked = (x, y, z) => y < .3 || near(x, z).some(b => (b.w > .5 || b.d > .5) && y > b.y0 - .2 && y < b.y1 + .2 && pushOut(b, x, z, .3)) || cars.some(c => c.k && y < (c.k === 2 ? 4.7 : 2.5) && Math.abs(c.x - x) < 7 && Math.abs(c.z - z) < 7 && pushOut({ x: c.x, z: c.z, w: c.len / 2, d: 1.2, c: Math.cos(c.ry), s: Math.sin(c.ry) }, x, z, .3));
const reach = (x, y, z, dx, dy, dz, far) => { let d = 0; while (d < far) { const n = Math.min(far, d + .12); if (camBlocked(x + dx * n, y + dy * n, z + dz * n)) return d; d = n; } return far; }; // how far the camera can back off before something is in the way
function follow(dt, v) {
  const e = k => 1 - Math.exp(-dt * k), sn = Math.sin(me.yaw), cs = Math.cos(me.yaw), sp = Math.sin(me.pitch), cp = Math.cos(me.pitch), y = me.cy + .06;
  const side = reach(me.x, y, me.z, cs, 0, -sn, .5); me.side = side < me.side ? side : lerp(me.side, side, e(5)); const x = me.x + cs * me.side, z = me.z - sn * me.side;
  const d = reach(x, y, z, sn * cp, -sp, cs * cp, me.zoom + (me.fly ? 2 : 0)); me.boom = d < me.boom ? d : lerp(me.boom, d, e(5));
  cam.position.set(x + sn * cp * me.boom, y - sp * me.boom, z + cs * cp * me.boom);
  if (v > .4) me.face = turn(me.face, Math.atan2(me.vx, me.vz), e(11));
  const air = !me.ground && !me.fly, go = Math.min(1, v / 4), amp = me.fly || air ? 0 : go * (v > 6 ? .95 : .55), s = Math.sin(me.bob), run = smooth(5, 9, v), k = e(12), P = me.pose;
  P.tilt = lerp(P.tilt, me.fly ? Math.min(1.25, v / 26) : run * .16, e(6)); P.amp = lerp(P.amp, amp, k); P.air = lerp(P.air, air ? 1 : 0, k); P.fly = lerp(P.fly, me.fly ? Math.min(1, v / 20) : 0, e(6)); P.run = lerp(P.run, run, k);
  hero.visible = me.boom > .75; hero.position.set(me.x, me.cy - 1.68 + .95 + Math.abs(Math.cos(me.bob)) * .05 * P.amp, me.z); hero.rotation.set(P.tilt, me.face, 0);
  legs.forEach((l, i) => { const q = i ? 1 : -1; l.hip.rotation.x = -s * q * P.amp - P.air * (i ? .75 : .1); l.knee.rotation.x = .06 + Math.max(0, Math.cos(me.bob) * q) * P.amp * 1.25 + P.air * (i ? 1.1 : .5) + P.fly * .12; });
  arms.forEach((a, i) => { const q = i ? 1 : -1; a.sh.rotation.set(s * q * P.amp * .9 - P.air * .5 - P.fly * 2.7, 0, q * (.07 + P.air * .45)); a.el.rotation.x = -.15 - P.run * 1.25 * (1 - P.fly) - P.air * .3; });
  torso.rotation.y = s * P.amp * .12; headG.rotation.set(-P.tilt * .75, clamp(Math.atan2(Math.sin(me.yaw + PI - me.face), Math.cos(me.yaw + PI - me.face)), -.9, .9) * (v > .4 ? .5 : .8), 0);
}
const person = (v = !me.third) => { me.third = v; me.boom = 0; me.side = 0; if (v) me.face = me.yaw + PI; else hero.visible = false; $('dot').hidden = v; $('bview').textContent = v ? 'First person' : 'Third person'; };

`;
ed('city.js',[
["// ---------- sound",avatar+"// ---------- sound"],
["bob: 0, vx: 0,","bob: 0, third: false, zoom: 3.6, boom: 0, side: 0, face: 0, pose: { tilt: 0, amp: 0, air: 0, fly: 0, run: 0 }, vx: 0,"],
["f(); me.vy = me.vx = me.vz = 0;","f(); me.vy = me.vx = me.vz = 0; me.face = me.yaw + PI; me.boom = 0;"],
["me.z); cam.rotation.set(me.pitch, me.yaw, 0);","me.z); cam.rotation.set(me.pitch, me.yaw, 0); if (me.third) follow(dt, v);"],
["if (e.code === 'KeyF') fly();","if (e.code === 'KeyF') fly(); if (e.code === 'KeyV') person();"],
["const ptr = {};","$('view').addEventListener('wheel', e => { if (!me.on || !me.third) return; e.preventDefault(); me.zoom = clamp(me.zoom * Math.exp(clamp(e.deltaY, -120, 120) * .0015), 1.8, 9); }, { passive: false });\nconst ptr = {};"],
["$('bfly').onclick =","$('bview').onclick = e => { person(); e.target.blur(); }; $('bfly').onclick ="],
["<dt>Fly</dt><dd>Soar over the rooftops</dd>","<dt>Third person</dt><dd>See yourself walking</dd><dt>Fly</dt><dd>Soar over the rooftops</dd>"],
["on: me.on, fly: me.fly }","on: me.on, fly: me.fly, third: me.third, zoom: me.zoom }"],
["flyUI(); if (d.on) start(); }","flyUI(); if (d.zoom) me.zoom = d.zoom; if (d.third) person(true); if (d.on) start(); }"],
["self.riverview = { me,","self.riverview = { hero, cam, camBlocked, person, me,"],
["view: (x, y, z, a, b, c) => { shot = true;","view: (x, y, z, a, b, c) => { shot = true; hero.visible = false;"]]);
ed('index.html',[['<button id="bfly"','<button id="bview">Third person</button><button id="bfly"'],['<dt>F</dt>','<dt>V</dt><dd>Third person, scroll to zoom</dd><dt>F</dt>'],['lift up Civic Tower, flying,','lift up Civic Tower, first or third person view, flying,']]);
