// ---------- buildings you can go into: a door with a glow round it on one of Branschurch's houses, a shutter at the back of a warehouse in Bexmoor Works (Fairfax), and a small empty room behind each ----------
// The room is far overhead and only there while you're in it, so nothing in the street can touch it. Its a (across), b (towards the door) are measured from the middle of the floor
const INSIDE = { y: 400, w: 6.4, d: 8.4, h: 3.4, near: 2.2 }, room = { on: false, solids: [] }; // near: how close to the door you have to be
// each way in: ob the building; x, z, ry the middle of the building in line with the door, facing out of it; b how far out the wall is; w, top the opening
const HOMES = [DOORAT.ob && { ob: DOORAT.ob, x: DOORAT.ob.x, z: DOORAT.ob.z, ry: DOORAT.ob.ry, b: DOORAT.b }, SHEDAT.ob && (o => { const { n, sx, d } = o.works, hw = n * WORK.pier / 2, a = -hw + hw / Math.round(2 * hw / 4.2), ry = o.ry + PI, p = loc(o.x, o.z, ry, a * sx, 0); return { ob: o, x: p[0], z: p[1], ry, b: d / 2, w: 3 * sx, top: 3.2, end: (hw + a) * sx /* to the corner of the building */, shed: true }; })(SHEDAT.ob)].filter(Boolean);
let HM = HOMES[0] || null, HOME = HM && HM.ob; // the one you're in, or the nearest
const homeNear = () => { if (room.on || HOMES.length < 2) return; let far = 1e9; for (const h of HOMES) { const d = Math.hypot(me.x - (h.ob.t?.x ?? h.x), me.z - (h.ob.t?.z ?? h.z)); if (d < far) { far = d; HM = h; } } HOME = HM.ob; DOORAT.b = HM.b; };
const homeAt = (a, b, y = 0, h = HM) => { const p = loc(h.x, h.z, h.ry, a, b), v = new V3(p[0], y, p[1]); return h.ob.D ? v.applyMatrix4(h.ob.D) : v; }; // follows the building if it's moved in the world editor
for (const hm of HOMES) hm.room = hm.shed ? (() => { const o = new T.Group(); o.visible = false; scene.add(o); return o; })() : (() => {
  const { w, d, h } = INSIDE, b = new Batch(), wall = '#d9d2c4', t = .2; b.box(0, -t, 0, w, t, d, '#8a7a66').box(0, h, 0, w, t, d, '#eeebe4'); for (const s of [-1, 1]) b.box(s * (w + t) / 2, 0, 0, t, h, d + 2 * t, wall).box(0, 0, s * (d + t) / 2, w, h, t, wall);
  frontDoor((a, y, f, W, H, D, c) => b.box(a, y, d / 2 - f, W, H, D, c)); const o = new T.Mesh(b.build(), propMat); o.matrixAutoUpdate = false; o.visible = false; scene.add(o); return o;
})();
for (const hm of HOMES) hm.glow = [0, 1].map(() => { const o = new T.Mesh(doorO.geometry, doorO.material.clone()); o.matrixAutoUpdate = false; o.renderOrder = 2; o.visible = false; scene.add(o); return o; }); const GLOW = new T.Matrix4().makeScale(.8, .955, 1); // round the inside of the door
const ARCHED = new T.Matrix4().makeScale((DOORAT.ob?.stone?.w || STO.w) / STO.w, 1, 1), NOSCALE = new T.Matrix4(), hazy = (o, p, c) => { const g = new T.BufferGeometry(), m = o.material; g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('color', new T.Float32BufferAttribute(c, 4)); o.geometry = g; m.map = m.alphaMap = null; m.vertexColors = true; m.side = T.DoubleSide; m.color.set('#fff'); m.needsUpdate = true; };
for (const hm of HOMES) if (hm.shed) { // a square one round the shutter, outside and in
  const p = [], c = [], w = hm.w / 2, R = [[-.1, .3], [0, 1], [.2, .55], [.48, .18], [.85, 0]], at = (i, r) => [[-Math.min(w + r, hm.end), .02], [-Math.min(w + r, hm.end), hm.top + r], [w + r, hm.top + r], [w + r, .02]][i], v = (q, a) => { p.push(q[0], q[1], 0); c.push(1, .72, .3, a); };
  for (let i = 0; i < 3; i++) for (let k = 0; k < 4; k++) { const [r0, a0] = R[k], [r1, a1] = R[k + 1]; v(at(i, r0), a0); v(at(i + 1, r0), a0); v(at(i + 1, r1), a1); v(at(i, r0), a0); v(at(i + 1, r1), a1); v(at(i, r1), a1); } for (const o of hm.glow) hazy(o, p, c);
}
if (DOORAT.ob) { // and an arched glow round the outside: brightest on the edge of the stone surround, fading outwards
  const g = new T.BufferGeometry(), p = [], c = [], n = 20, R = [[.5, .35], [.6, 1], [.78, .55], [1.02, .18], [1.35, 0]], out = (i, r) => i < 0 ? [r, .1] : i > n ? [-r, .1] : [Math.cos(PI * i / n) * r, 2.12 + Math.sin(PI * i / n) * r], v = (q, a) => { p.push(q[0], q[1], 0); c.push(1, .72, .3, a); };
  for (let i = -1; i <= n; i++) for (let k = 0; k < R.length - 1; k++) { const [r, a] = R[k], [s, b] = R[k + 1], A = out(i, r), B = out(i, s), D = out(i + 1, s), E = out(i + 1, r); v(A, a); v(B, b); v(D, b); v(A, a); v(D, b); v(E, a); }
  g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('color', new T.Float32BufferAttribute(c, 4)); const o = HOMES[0].glow[0], m = o.material; o.geometry = g; m.map = null; m.alphaMap = null; m.vertexColors = true; m.color.set('#fff'); m.needsUpdate = true; o.renderOrder = 2;
}
const inRoom = () => { if (HM.shed) { const [X, t, y] = depotIs(me); return X > -.6 && X < DEPOT.W + .6 && t > -.6 && t < DEPOT.D + .6 && y > -3 && y < 13; } const dx = me.x - HM.x, dz = me.z - HM.z, c = Math.cos(HM.ry), s = Math.sin(HM.ry); return Math.abs(me.y - INSIDE.y - 1.5) < 3 && Math.abs(dx * c - dz * s) < INSIDE.w / 2 + .5 && Math.abs(dx * s + dz * c) < INSIDE.d / 2 + .5; };
const roomShut = () => { room.on = false; HM.room.visible = HM.glow[1].visible = false; for (const b of room.solids) unsolid(b); room.solids = []; };
const goIn = () => { // called while the screen is black
  const { y, w, d, h } = INSIDE, { x, z, ry } = HM; if (room.on) roomShut(); room.on = true; lockHold(null); fightOff(); if (HM.shed) return depotIn(); const S1 = (a, b, W, D, top, bot) => { const p = loc(x, z, ry, a, b); room.solids.push(solid(p[0], p[1], W, D, top, bot, ry)); };
  S1(0, 0, w + 4, d + 4, y, y - 2); S1(0, 0, w + 4, d + 4, y + h + 2, y + h); for (const s of [-1, 1]) { S1(s * (w / 2 + 1), 0, 2, d + 4, y + h, y - 1); S1(0, s * (d / 2 + 1), w + 4, 2, y + h, y - 1); }
  HM.room.matrix.copy(mat4(x, y, z, ry)); HM.room.visible = true; const p = loc(x, z, ry, 0, d / 2 - 1.3); Object.assign(me, { x: p[0], y, z: p[1], yaw: ry, pitch: me.third ? -.12 : 0, fly: false, ground: true }); flyUI();
};
const goOut = () => { roomShut(); const p = homeAt(0, DOORAT.b + 1.2), q = homeAt(0, DOORAT.b + 2.2); Object.assign(me, { x: p.x, y: Math.max(0, p.y), z: p.z, yaw: Math.atan2(p.x - q.x, p.z - q.z), pitch: me.third ? -.12 : 0, fly: false, ground: true }); flyUI(); };
const doorUse = () => { // what E does here, if it's anything to do with the door
  if (room.on) { const p = loc(HM.x, HM.z, HM.ry, 0, HM.shed ? 0 : INSIDE.d / 2); return Math.abs(me.y - INSIDE.y) < 2 && Math.hypot(me.x - p[0], me.z - p[1]) < INSIDE.near ? { s: 'Go outside', f: goOut } : null; }
  if (!HOME || HOME.del || me.fly) return null; const p = homeAt(0, DOORAT.b), q = homeAt(0, DOORAT.b + 1), out = (me.x - p.x) * (q.x - p.x) + (me.z - p.z) * (q.z - p.z); return out > 0 && Math.abs(me.y - p.y) < 1.5 && Math.hypot(me.x - p.x, me.z - p.z) < INSIDE.near ? { s: 'Go inside', f: goIn } : null;
};
const insideTick = () => { // each frame, last thing before the picture is drawn
  depotKeep(); if (room.on && !inRoom()) roomShut(); homeNear(); // fast travel, joining a game and so on
  const lit = (o, far, d) => { o.visible = far > d; if (o.visible) o.material.opacity = (.5 + .3 * smooth(0, 1, clamp((10 - d) / 7, 0, 1))) * (calm ? 1 : .88 + .12 * Math.sin(performance.now() / 700)); };
  for (const h of HOMES) { const o = h.glow[0], p = loc(h.x, h.z, h.ry, 0, h.b + .06); o.matrix.makeRotationY(h.ry).setPosition(p[0], 0, p[1]); if (h.ob.D) o.matrix.premultiply(h.ob.D); const e = o.matrix.elements, c = cam.position; lit(o, h.ob.del || room.on ? 0 : 150, Math.hypot(c.x - e[12], c.y - e[13], c.z - e[14])); o.matrix.multiply(h.shed ? NOSCALE : ARCHED); }
  if (!room.on) return; const { x, z, ry } = HM, g1 = HM.glow[1], p = loc(x, z, ry, 0, HM.shed ? -.14 : INSIDE.d / 2 - .235); g1.matrix.makeRotationY(ry + PI).setPosition(p[0], INSIDE.y, p[1]).multiply(HM.shed ? NOSCALE : GLOW); lit(g1, 99, Math.hypot(me.x - p[0], me.z - p[1]));
  if (HM.shed) return depotTick(); sun.intensity = 0; hemi.color.set('#fff6e8'); hemi.groundColor.set('#a89c8c'); hemi.intensity = 1.7; bulbs.forEach((b, i) => { b.intensity = i ? 0 : 9; }); bulbs[0].position.set(x, INSIDE.y + INSIDE.h - .5, z); // the same light in here whatever the time is outside
};
const homePin = (() => { // the glowing yellow marker on the small map: a halo, and a diamond on top so it isn't taken for traffic
  const c = [0, 1].map(() => Object.assign(document.createElement('canvas'), { width: 80, height: 80 })), [h, d] = c.map(e => e.getContext('2d')), r = h.createRadialGradient(40, 40, 4, 40, 40, 38); r.addColorStop(0, 'rgba(255,214,40,1)'); r.addColorStop(.4, 'rgba(255,200,30,.6)'); r.addColorStop(1, 'rgba(255,190,20,0)'); h.fillStyle = r; h.fillRect(0, 0, 80, 80);
  d.beginPath(); d.moveTo(40, 27); d.lineTo(53, 40); d.lineTo(40, 53); d.lineTo(27, 40); d.closePath(); d.lineJoin = 'round'; d.lineWidth = 7; d.strokeStyle = '#17181c'; d.stroke(); d.fillStyle = '#ffe14a'; d.fill(); return c;
})();
const homeMini = () => { for (const h of HOMES) homeMini1(h); }, homeMini1 = h => { if (h.ob.del) return; const { width: W, height: H } = mg.canvas, p = homeAt(0, 0, 0, h), x = (p.x - me.x) * MINI.k + W / 2, y = (p.z - me.z) * MINI.k + H / 2; if (x < -40 || y < -40 || x > W + 40 || y > H + 40) return; const u = calm ? .5 : .5 + .5 * Math.sin(performance.now() / 450), z = 66 + 14 * u; mg.globalAlpha = .65 + .35 * u; mg.drawImage(homePin[0], x - z / 2, y - z / 2, z, z); mg.globalAlpha = 1; mg.drawImage(homePin[1], x - 40, y - 40); };
{ const open = ed.open; ed.open = () => room.on ? say('Go outside first') : open(); }

