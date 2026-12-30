// hitbox shapes baked in from the workshop (baked-hits.json, made by dev/bake-hits.mjs), both cities. Run by p36.mjs after hitedit-patches
import fs from 'node:fs';
export default fix => {
  const baked = JSON.parse(fs.readFileSync('dev/parts/baked-hits.json', 'utf8'));
  // a parked vehicle keeps its one solid (b), but what's put in the city's list is the pieces of its shape. They share everything else with it, and come out together
  fix(`const hash = b => {
  const {`, `const hash = b => { if (!b.hull) return hash1(b); const H = b.hull, kx = b.w / H.w, kz = b.d / H.d, y = b.y1 - H.h; b.sub = HULLS[H.k].map(([a0, a1, c0, c1, y0, y1]) => { const u = (a0 + a1) / 2 * kx, v = (c0 + c1) / 2 * kz; return hash1(Object.assign(Object.create(b), { of: b, x: b.x + u * b.c + v * b.s, z: b.z - u * b.s + v * b.c, w: (a1 - a0) / 2 * kx, d: (c1 - c0) / 2 * kz, c: b.c, s: b.s, y0: y0 < .3 ? b.y0 : y + y0, y1: y + y1, in: [] })); }); return b; };
const hash1 = b => {
  const {`);
  fix("const unsolid = b => { for (const k of b.in)", "const unsolid = b => { if (b.of) b = b.of; if (b.sub) { for (const s of b.sub) unsolid1(s); b.sub = null; } unsolid1(b); }, unsolid1 = b => { for (const k of b.in)");
  fix("const boxOf = V => ({", `const BAKED = ${JSON.stringify(baked)}; // hitboxes from the workshop, by what they belong to. boxes: back, front, left, right, bottom, top, in the vehicle's own directions
const HULLS = {}, FOOT = {}; for (const [id, q] of Object.entries(BAKED)) { const k = id.startsWith('any/vehicle/') ? SPEC.findIndex(s => s.n === id.slice(12)) : -1; if (k < 0) { console.warn('baked hitbox not used', id); continue; } HULLS[k] = q.boxes; FOOT[k] = [0, 1, 2, 3].map(i => Math[i % 2 ? 'max' : 'min'](...q.boxes.map(b => b[i]))); }
const hullAt = (V, [a0, a1, c0, c1, y0, y1]) => { const u = (a0 + a1) / 2, v = (c0 + c1) / 2, c = Math.cos(V.ry), s = Math.sin(V.ry), y = V.y || 0; return { x: V.x + u * c + v * s, z: V.z - u * s + v * c, w: (a1 - a0) / 2, d: (c1 - c0) / 2, c, s, y0: y + y0, y1: y + y1 }; };
const hullOf = (V, y0, y1) => HULLS[V.k || 0] ? HULLS[V.k || 0].map(b => hullAt(V, b)) : [{ ...boxOf(V), y0: (V.y || 0) + y0, y1: (V.y || 0) + y1 }]; // its boxes, or the plain one between these heights
const hullOn = (b, k, y = 0) => { if (!HULLS[k] || b.hull) return; unsolid(b); b.hull = { k, w: b.w, d: b.d, h: b.y1 - y }; hash(b); };
const boxOf = V => FOOT[V.k] ? hullAt(V, [...FOOT[V.k], 0, 0]) : ({`);
  fix("const ed = cityEditor({", "for (const p of parked) if (!p.gone && p.b) hullOn(p.b, p.k);\nconst ed = cityEditor({");
  fix("V.y - 1.5, V.ry); V.b.owner = V; left.push(V);", "V.y - 1.5, V.ry); V.b.owner = V; if (!tipped) hullOn(V.b, V.k, V.y); left.push(V);");
  fix("V.y - 1.5, V.ry); V.b.owner = V; }", "V.y - 1.5, V.ry); V.b.owner = V; if (!tipped) hullOn(V.b, V.k, V.y); }");
  fix("{ if (b.body || b.y1 < cp.y - half + .4", "{ if (b.body || b.of && !b.in.length || b.y1 < cp.y - half + .4"); // already driven off: don't set it loose twice
  fix("box(boxOf(c), (c.y || 0) + .25, (c.y || 0) + SPEC[c.k].h * .95, 'car', c);", "for (const q of hullOf(c, .25, SPEC[c.k].h * .95)) box(q, q.y0, q.y1, 'car', c);");
  fix("o.box(boxOf(c), (c.y || 0) + .25, (c.y || 0) + SPEC[c.k].h * .95); }", "for (const q of hullOf(c, .25, SPEC[c.k].h * .95)) o.box(q, q.y0, q.y1); }");
  fix("add({ ...boxOf(V), y0: V.y || 0, y1: (V.y || 0) + SPEC[V.k].h * .9 });", "for (const q of hullOf(V, 0, SPEC[V.k].h * .9)) add({ ...q, y0: Math.min(q.y0, (V.y || 0) + (q.y0 - (V.y || 0) < .3 ? 0 : 9)) });");
  fix("if (Math.abs(c.x - p.x) < 7 && Math.abs(c.z - p.z) < 7) hitBy({", "if (Math.abs(c.x - p.x) < 7 && Math.abs(c.z - p.z) < 7) if (HULLS[c.k]) for (const q of hullOf(c)) hitBy(q, Math.max(q.y0 - .25, (c.y || 0) + low), q.y1, [Math.cos(c.ry) * c.v, -Math.sin(c.ry) * c.v]); else hitBy({");
  fix("hitBy(boxOf(V), V.y + low, V.y + SPEC[V.k].h, [V.v.x, V.v.z]);", "for (const q of HULLS[V.k] && V.U.y > .5 ? hullOf(V) : [{ ...boxOf(V), y0: V.y, y1: V.y + SPEC[V.k].h }]) hitBy(q, Math.max(q.y0 - .25, V.y + low), q.y1, [V.v.x, V.v.z]);");
  fix("const top = (V.y || 0) + SPEC[V.k || 0].h; if (top > g && top <= y + .45 && pushOut(rideBox(V), x, z, .01)) g = top; }", "for (const q of HULLS[V.k || 0] ? hullOf(V) : [{ ...rideBox(V), y1: (V.y || 0) + SPEC[V.k || 0].h }]) if (q.y1 > g && q.y1 <= y + .45 && pushOut(q, x, z, .01)) g = q.y1; }");
  // the workshop starts from what's in the game, and says when a saved shape is in it
  fix("else if (it.type === 'car') { const S = SPEC[it.kind]; hm.add(", "else if (it.type === 'car' && BAKED[it.ids.all]) hm.add(O, hm.copy(BAKED[it.ids.all])); else if (it.type === 'car') { const S = SPEC[it.kind]; hm.add(");
  fix("hxHas(it) ? 'Saved, not in the game yet'", "hxHas(it) && BAKED[it.ids[hxHas(it)]]?.t !== hx.saved[it.ids[hxHas(it)]].t ? 'Saved, not in the game yet'");
  fix("self.riverview = { ", "self.riverview = { HULLS, FOOT, BAKED, hullOf, hullOn, boxOf, unsolid, hash, ");
};
