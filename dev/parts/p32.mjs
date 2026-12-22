// node dev/parts/p32.mjs : adds pedestrian ragdolls to backups/city-before-pedrag.js and writes city.js
import fs from 'node:fs'; import path from 'node:path'; const D = import.meta.dirname, F = path.join(D, '../../city.js'); let s = fs.readFileSync(path.join(D, '../backups/city-before-pedrag.js'), 'utf8');
const r = (a, b) => { const n = s.split(a).length - 1; if (n !== 1) throw Error(n + ' matches: ' + a.slice(0, 120)); s = s.replace(a, () => b); };
r('function drive(dt) {', fs.readFileSync(path.join(D, 'pedrag.js'), 'utf8') + 'function drive(dt) {');
// physics: body size, nearby traffic only, your own car counts, and no camera jolt from someone else's fall
r('for (const c of cars) if (Math.abs(c.x - p.x) < 7 && Math.abs(c.z - p.z) < 7) hitBy({', 'const low = R.ped ? .35 : 0; /* a car clears someone lying flat rather than ploughing them along */ for (const c of R.cars) if (Math.abs(c.x - p.x) < 7 && Math.abs(c.z - p.z) < 7) hitBy({');
r('s: Math.sin(c.ry) }, 0, SPEC[c.k].h, [Math.cos(c.ry) * c.v', 's: Math.sin(c.ry) }, low, SPEC[c.k].h, [Math.cos(c.ry) * c.v');
r('for (const V of loose) if (Math.abs(V.x - p.x) < 7 && Math.abs(V.z - p.z) < 7) hitBy(boxOf(V), V.y,', 'for (const V of R.loose) if (Math.abs(V.x - p.x) < 7 && Math.abs(V.z - p.z) < 7) hitBy(boxOf(V), V.y + low,');
r('if (i < 3 && vy < -5 * RH) me.shake', 'if (!R.ped && i < 3 && vy < -5 * RH) me.shake');
r('R.bang = T0; thud(Math.min(1.2, -vy / RH / 18) - .3);', 'R.bang = T0; const v = Math.min(1.2, -vy / RH / 18) - .3; R.ped ? thudFar(v, Math.hypot(p.x - cam.position.x, p.z - cam.position.z)) : thud(v);');
r('W = RAG.inv; let fast = 0;', 'W = RAG.inv, size = R.k || 1, by = V => Math.abs(V.x - P[0].x) < 11 && Math.abs(V.z - P[0].z) < 11; let fast = 0; R.cars = cars.filter(by); R.loose = (me.car ? [me.car, ...loose] : loose).filter(by);');
r('t = l < lo ? lo : l > hi ? hi : l; if (t === l)', 't = l < lo * size ? lo * size : l > hi * size ? hi * size : l; if (t === l)');
r('const ragPose = (pose, x, y, z, fy) => { const c = Math.cos(fy), s = Math.sin(fy); return', 'const ragPose = (pose, x, y, z, fy, k = 1) => { const c = Math.cos(fy) * k, s = Math.sin(fy) * k; return');
r('new V3(x + a * c + d * s, y + b, z', 'new V3(x + a * c + d * s, y + b * k, z');
r('const q = pushOut(bx, p.x, p.z, r); if (!q) return; if ((p.y > top - .3', 'const q = pushOut(bx, p.x, p.z, r); if (!q) return; if (R.ped && p.y < by + .35 && pushOut(bx, p.x, p.z, 0) && Math.hypot(q[0] - p.x, q[1] - p.z) > .3 + r + Math.hypot(cv[0], cv[1]) * .02) { p.y = Math.min(p.y, by - r); o.y = Math.max(o.y, p.y); return; } /* well under the car: its floor holds them down, rather than flinging them out through the side */ if ((p.y > top - .3');
// no free energy: reflexes push against your own trunk, and nothing limp speeds up skywards by itself
r('hd.addScaledVector(rv2.sub(hd), .12 * m); el.addScaledVector(rv3.sub(el), .05 * m); }', 'hd.addScaledVector(rv2.sub(hd).multiplyScalar(.12 * m), 1); el.addScaledVector(rv3.sub(el).multiplyScalar(.05 * m), 1); rv2.add(rv3).multiplyScalar(-1 / 12); for (const i of [0, 1, 15]) P[i].add(rv2); /* the trunk weighs four times a limb, three points of it */ }');
r('    ragMuscle(R);', '    const rise = () => { let a = 0, b = 0; for (let i = 0; i < P.length; i++) { a += (P[i].y - O[i].y) / W[i]; b += 1 / W[i]; } return a / b; }, was = Math.max(rise(), 1.2 * RH);\n    ragMuscle(R);');
r('ragCollide(R, i);\n    }\n  }', 'ragCollide(R, i);\n    }\n    const extra = rise() - was; if (extra > 0) for (const o of O) o.y += extra; // the ground can stop a fall but never throw you back up\n  }');
// people: arms that bend, falling, and human reactions
r("pl('a', limb(.09, .56, .1), 'sh', 2);", "pl('a', limb(.09, .3, .1), 'sh', 2); pl('f', limb(.088, .28, .098), 'sh', 2);");
r("  peds.forEach((p, i) => {\n", "  peds.forEach((p, i) => {\n    if (p.rag && pedRag(p, i, dt)) return; const hurt = pedHit(p); if (hurt) { pedFall(p, hurt); if (pedRag(p, i, dt)) return; }\n    if (p.y) { p.vy = (p.vy || 0) - 13 * dt; p.y += p.vy * dt; const g = Math.max(0, floorAt(p.x, p.z, p.y + .2)); if (p.y <= g) { p.y = g; p.vy = 0; } } // stepping down off whatever they landed on\n");
r("    M0.makeRotationY(p.ry).scale(tmp.set(p.h, p.h, p.h)).setPosition(p.x, (Gp.pel - .86) * p.h, p.z); if (Gp.r > .3) M0.multiply(M1.makeRotationX(Gp.r * Gp.amp * .14)); pm.b", "    pedBase(p); pm.b");
r(".setPosition(g * .27, 1.41, 0))); }", ".setPosition(g * .27, 1.41, 0))); pm.f.setMatrixAt(i * 2 + s, M2.multiply(M1.makeTranslation(0, -.28, 0))); }");
r("p.cross = p.wait = p.zebra = false; p.jam", "p.rag = null; p.y = 0; p.cross = p.wait = p.zebra = false; p.jam");
r("Object.assign(p, { trail: null, e, d, s: clamp(s, 1, e.len - 1)", "Object.assign(p, { rag: null, y: 0, trail: null, e, d, s: clamp(s, 1, e.len - 1)");
r("Math.abs(w) < wide + 1.2) { const s = w >= 0 ? 1 : -1;", "Math.abs(w) < wide + 1.2) { if (!p.alarm || T0 - p.alarm.seen > 1.5) p.alarm = { at: T0 + (p.flee > 0 ? .1 : PED.react[0] + Math.random() * (PED.react[1] - PED.react[0])) }; p.alarm.seen = T0; const s = w >= 0 ? 1 : -1;");
r("* 1.5, 6.5, 14); p.x -=", "* 1.5, 4.5, PED.leap); if (T0 >= p.alarm.at) { /* it takes a moment to notice */ p.x -=");
r("p.flee = Math.max(p.flee || 0, 2); } }", "p.flee = Math.max(p.flee || 0, 2); } } }");
r("self.riverview = { ragStart,", "self.riverview = { PED, pedHit, pedFall, pedJoints, pm, ragStart,");
fs.writeFileSync(F, s); console.log('city.js written', s.length);
