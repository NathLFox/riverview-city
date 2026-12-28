// ---------- a building you can go into: a door with a glow round it on one of Branschurch's houses, and an empty room behind it ----------
// The room is far overhead and only there while you're in it, so nothing in the street can touch it. Its a (across), b (towards the door) are measured from the middle of the floor
const INSIDE = { y: 400, w: 6.4, d: 8.4, h: 3.4, near: 2.2 }, room = { on: false, solids: [] }, HOME = DOORAT.ob; // near: how close to the door you have to be
const homeAt = (a, b, y = 0) => { const p = loc(HOME.x, HOME.z, HOME.ry, a, b), v = new V3(p[0], y, p[1]); return HOME.D ? v.applyMatrix4(HOME.D) : v; }; // follows the house if it's moved in the world editor
const roomO = (() => {
  const { w, d, h } = INSIDE, b = new Batch(), wall = '#d9d2c4', t = .2; b.box(0, -t, 0, w, t, d, '#8a7a66').box(0, h, 0, w, t, d, '#eeebe4'); for (const s of [-1, 1]) b.box(s * (w + t) / 2, 0, 0, t, h, d + 2 * t, wall).box(0, 0, s * (d + t) / 2, w, h, t, wall);
  frontDoor((a, y, f, W, H, D, c) => b.box(a, y, d / 2 - f, W, H, D, c)); const o = new T.Mesh(b.build(), propMat); o.matrixAutoUpdate = false; o.visible = false; scene.add(o); return o;
})();
const glowO = [0, 1].map(() => { const o = new T.Mesh(doorO.geometry, doorO.material.clone()); o.matrixAutoUpdate = false; o.renderOrder = 2; o.visible = false; scene.add(o); return o; }), GLOW = new T.Matrix4().makeScale(.8, .955, 1); // round the inside of the door
const ARCHED = new T.Matrix4().makeScale((HOME?.stone?.w || STO.w) / STO.w, 1, 1); { // and an arched glow round the outside: brightest on the edge of the stone surround, fading outwards
  const g = new T.BufferGeometry(), p = [], c = [], n = 20, R = [[.5, .35], [.6, 1], [.78, .55], [1.02, .18], [1.35, 0]], out = (i, r) => i < 0 ? [r, .1] : i > n ? [-r, .1] : [Math.cos(PI * i / n) * r, 2.12 + Math.sin(PI * i / n) * r], v = (q, a) => { p.push(q[0], q[1], 0); c.push(1, .72, .3, a); };
  for (let i = -1; i <= n; i++) for (let k = 0; k < R.length - 1; k++) { const [r, a] = R[k], [s, b] = R[k + 1], A = out(i, r), B = out(i, s), D = out(i + 1, s), E = out(i + 1, r); v(A, a); v(B, b); v(D, b); v(A, a); v(D, b); v(E, a); }
  g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('color', new T.Float32BufferAttribute(c, 4)); const o = glowO[0], m = o.material; o.geometry = g; m.map = null; m.alphaMap = null; m.vertexColors = true; m.color.set('#fff'); m.needsUpdate = true; o.renderOrder = 2;
}
const inRoom = () => { const dx = me.x - HOME.x, dz = me.z - HOME.z, c = Math.cos(HOME.ry), s = Math.sin(HOME.ry); return Math.abs(me.y - INSIDE.y - 1.5) < 3 && Math.abs(dx * c - dz * s) < INSIDE.w / 2 + .5 && Math.abs(dx * s + dz * c) < INSIDE.d / 2 + .5; };
const roomShut = () => { room.on = false; roomO.visible = glowO[1].visible = false; for (const b of room.solids) unsolid(b); room.solids = []; };
const goIn = () => { // called while the screen is black
  const { y, w, d, h } = INSIDE, { x, z, ry } = HOME; if (room.on) roomShut(); room.on = true; lockHold(null); fightOff(); const S1 = (a, b, W, D, top, bot) => { const p = loc(x, z, ry, a, b); room.solids.push(solid(p[0], p[1], W, D, top, bot, ry)); };
  S1(0, 0, w + 4, d + 4, y, y - 2); S1(0, 0, w + 4, d + 4, y + h + 2, y + h); for (const s of [-1, 1]) { S1(s * (w / 2 + 1), 0, 2, d + 4, y + h, y - 1); S1(0, s * (d / 2 + 1), w + 4, 2, y + h, y - 1); }
  roomO.matrix.copy(mat4(x, y, z, ry)); roomO.visible = true; const p = loc(x, z, ry, 0, d / 2 - 1.3); Object.assign(me, { x: p[0], y, z: p[1], yaw: ry, pitch: me.third ? -.12 : 0, fly: false, ground: true }); flyUI();
};
const goOut = () => { roomShut(); const p = homeAt(0, DOORAT.b + 1.2), q = homeAt(0, DOORAT.b + 2.2); Object.assign(me, { x: p.x, y: Math.max(0, p.y), z: p.z, yaw: Math.atan2(p.x - q.x, p.z - q.z), pitch: me.third ? -.12 : 0, fly: false, ground: true }); flyUI(); };
const doorUse = () => { // what E does here, if it's anything to do with the door
  if (room.on) { const p = loc(HOME.x, HOME.z, HOME.ry, 0, INSIDE.d / 2); return Math.hypot(me.x - p[0], me.z - p[1]) < INSIDE.near ? { s: 'Go outside', f: goOut } : null; }
  if (!HOME || HOME.del || me.fly) return null; const p = homeAt(0, DOORAT.b), q = homeAt(0, DOORAT.b + 1), out = (me.x - p.x) * (q.x - p.x) + (me.z - p.z) * (q.z - p.z); return out > 0 && Math.abs(me.y - p.y) < 1.5 && Math.hypot(me.x - p.x, me.z - p.z) < INSIDE.near ? { s: 'Go inside', f: goIn } : null;
};
const insideTick = () => { // each frame, last thing before the picture is drawn
  if (room.on && !inRoom()) roomShut(); // fast travel, joining a game and so on
  const lit = (o, far, d) => { o.visible = far > d; if (o.visible) o.material.opacity = (.5 + .3 * smooth(0, 1, clamp((10 - d) / 7, 0, 1))) * (calm ? 1 : .88 + .12 * Math.sin(performance.now() / 700)); };
  if (HOME) { const o = glowO[0], p = loc(HOME.x, HOME.z, HOME.ry, 0, DOORAT.b + .06); o.matrix.makeRotationY(HOME.ry).setPosition(p[0], 0, p[1]); if (HOME.D) o.matrix.premultiply(HOME.D); const e = o.matrix.elements, c = cam.position; lit(o, HOME.del || room.on ? 0 : 150, Math.hypot(c.x - e[12], c.y - e[13], c.z - e[14])); o.matrix.multiply(ARCHED); }
  if (!room.on) return; const { x, z, ry } = HOME, p = loc(x, z, ry, 0, INSIDE.d / 2 - .235); glowO[1].matrix.makeRotationY(ry + PI).setPosition(p[0], INSIDE.y, p[1]).multiply(GLOW); lit(glowO[1], 99, Math.hypot(me.x - p[0], me.z - p[1]));
  sun.intensity = 0; hemi.color.set('#fff6e8'); hemi.groundColor.set('#a89c8c'); hemi.intensity = 1.7; bulbs.forEach((b, i) => { b.intensity = i ? 0 : 9; }); bulbs[0].position.set(x, INSIDE.y + INSIDE.h - .5, z); // the same light in here whatever the time is outside
};
const homePin = (() => { // the glowing yellow marker on the small map: a halo, and a diamond on top so it isn't taken for traffic
  const c = [0, 1].map(() => Object.assign(document.createElement('canvas'), { width: 80, height: 80 })), [h, d] = c.map(e => e.getContext('2d')), r = h.createRadialGradient(40, 40, 4, 40, 40, 38); r.addColorStop(0, 'rgba(255,214,40,1)'); r.addColorStop(.4, 'rgba(255,200,30,.6)'); r.addColorStop(1, 'rgba(255,190,20,0)'); h.fillStyle = r; h.fillRect(0, 0, 80, 80);
  d.beginPath(); d.moveTo(40, 27); d.lineTo(53, 40); d.lineTo(40, 53); d.lineTo(27, 40); d.closePath(); d.lineJoin = 'round'; d.lineWidth = 7; d.strokeStyle = '#17181c'; d.stroke(); d.fillStyle = '#ffe14a'; d.fill(); return c;
})();
const homeMini = () => { if (!HOME || HOME.del) return; const { width: W, height: H } = mg.canvas, p = homeAt(0, 0), x = (p.x - me.x) * MINI.k + W / 2, y = (p.z - me.z) * MINI.k + H / 2; if (x < -40 || y < -40 || x > W + 40 || y > H + 40) return; const u = calm ? .5 : .5 + .5 * Math.sin(performance.now() / 450), z = 66 + 14 * u; mg.globalAlpha = .65 + .35 * u; mg.drawImage(homePin[0], x - z / 2, y - z / 2, z, z); mg.globalAlpha = 1; mg.drawImage(homePin[1], x - 40, y - 40); };
{ const open = ed.open; ed.open = () => room.on ? say('Go outside first') : open(); }

