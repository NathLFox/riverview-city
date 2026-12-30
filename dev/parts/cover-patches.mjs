// taking cover (cover.js), both cities. Run by p36.mjs after skid-patches. HTML parts are here too
import fs from 'node:fs';
export default (fix, all) => {
  fix('// ---------- third person ----------\n', fs.readFileSync('dev/parts/cover.js', 'utf8') + '\n// ---------- third person ----------\n');
  fix('if (L > 1) { f /= L; s /= L; }\n  const run = keys.ShiftLeft', 'if (L > 1) { f /= L; s /= L; } if (cvr.on && coverWalk(dt, f, s)) return;\n  const run = keys.ShiftLeft');
  fix("- torso.rotation.y, 0);\n  fightSkin();\n}", "- torso.rotation.y, 0);\n  fightSkin(); coverSkin(HB, cvr.skin, dt, cvr.on && cvr.st !== 'out' && (cvr.st === 'in' || cvr.slide > 0 || !cvr.dash && Math.hypot(cvr.x - me.x, cvr.z - me.z) < .45), cvr.low, cvr.on && cvr.st === 'in' ? cvr.v : 0, me.gait, cvr.on && cvr.slide > 0 ? coverSlid(cvr.x - me.x, cvr.z - me.z, me.face) : null);\n}");
  fix('const side = reach(me.x, y, me.z, cs, 0, -sn, .5);', 'const [px, pz] = coverCam(me.x, me.z), [bs, bc] = coverBack(sn, cs), side = reach(px, y, pz, cs, 0, -sn, .5);');
  fix('const x = me.x + cs * me.side, z = me.z - sn * me.side;\n  const d = reach(x, y, z, sn * cp, -sp, cs * cp,', 'const x = px + cs * me.side, z = pz - sn * me.side;\n  const d = reach(x, y, z, bs * cp, -sp, bc * cp,');
  fix('cam.position.set(x + sn * cp * me.boom, y - sp * me.boom, z + cs * cp * me.boom);\n  if (fi.m) me.face', 'cam.position.set(x + bs * cp * me.boom, y - sp * me.boom, z + bc * cp * me.boom);\n  if (fi.m) me.face');
  fix('hurt: m.hurt, slip: m.slip });\n};', 'hurt: m.hurt, slip: m.slip }); coverSkin(av, m.cvr ||= { k: 0, low: 0, ph: 0, v: 0 }, dt, !!m.cv, m.cv === 2 || m.cv === 4, m.cv && m.cv < 3 && v > .15 ? m.vx * Math.cos(m.face) - m.vz * Math.sin(m.face) : 0, Gt, m.cv > 2 ? coverSlid(m.vx, m.vz, m.face) : null);\n};');
  fix('if (lk.box > .02) s.b = q2(lk.box);', "if (cvr.on && (cvr.st === 'in' || cvr.slide > 0)) s.cv = (cvr.low ? 2 : 1) + (cvr.slide > 0 ? 2 : 0); if (lk.box > .02) s.b = q2(lk.box);");
  fix('m.box = lerp(m.box, s.b || 0, e(12));', 'm.cv = s.cv || 0; m.box = lerp(m.box, s.b || 0, e(12));');
  fix('if ((fi.st || fi.m) && (me.act || me.rag || me.car)) fightOff();', 'if (cvr.on && (me.act || me.rag || me.car || me.fly)) coverOff(); if ((fi.st || fi.m) && (me.act || me.rag || me.car)) fightOff();');
  fix('const hop = again => { ', 'const hop = again => { if (cvr.on) return; ');
  fix('const attack = () => { ', 'const attack = () => { coverOff(); ');
  fix('const lockHold = how => { if (how === lk.on ||', 'const lockHold = how => { if (how && cvr.on || how === lk.on ||');
  fix('const jumpTo = (f, keep) => { if (fade) return; fade = true;', 'const jumpTo = (f, keep) => { if (fade) return; coverOff(); fade = true;');
  fix('  open() { options(false, false);', '  open() { coverOff(); options(false, false);');
  fix('if (hit(7) || hit(5)) attack();', 'if (hit(7)) attack(); if (hit(5) && (cvr.on || !regrid.ok)) coverKey();');
  fix("if (e.code === 'KeyE') doUse();", "if (e.code === 'KeyE') doUse(); if (e.code === 'KeyQ') coverKey();");
  fix("prompt('hint', 3, 'E', u && u.s); flyPrompts();", "prompt('hint', 3, 'E', u && u.s); prompt('cover', 5, 'Q', cvr.on ? 'Leave Cover' : isTouch && !pad.on && coverCan() && coverFind() ? 'Take Cover' : ''); flyPrompts();");
  fix("$('byard').onclick = yardGo;", "$('byard').onclick = yardGo; $('cover').onclick = () => coverKey();");
  fix("[N(7), 'Punch, three in a row for a combo'],", "[N(5), 'Take cover behind something, and again to leave it'], [N(7), 'Punch, three in a row for a combo'],");
  fix('self.riverview = { ', 'self.riverview = { person, COVER, COVERPOSE, cvr, coverKey, coverFind, coverRay, ');
  fix('rollHand = (row, i, k, f) => {', 'rollHand = (row, i, k, f, inn = 0) => {'); fix('wristAt[i] = r;\n', 'wristAt[i] = r -= s * inn;\n'); // hands turned inwards
  fix('rollHands = (row, k, f) => { rollHand(row, 0, k || 0, f); rollHand(row, 1, k || 0, f); };', 'rollHands = (row, k, f, inn) => { rollHand(row, 0, k || 0, f, inn); rollHand(row, 1, k || 0, f, inn); };');
  fix('rollHands(row, st, folkWear[row].f); rollFeet(row, g, on, 1.06)', 'rollHands(row, st, folkWear[row].f, B.wrist); rollFeet(row, g, on, 1.06)');
  let h = fs.readFileSync('index.html', 'utf8'); const put = (a, b) => { if (h.includes(b)) return; if (h.split(a).length !== 2) throw Error('index.html: ' + a); h = h.replace(a, () => b); };
  put('<button id="hint" hidden></button><button id="repair"', '<button id="hint" hidden></button><button id="cover" hidden></button><button id="repair"');
  put('<dt>Click</dt><dd>Punch', '<dt>Q</dt><dd>Take cover behind something, and again to leave it</dd><dt>Click</dt><dd>Punch'); fs.writeFileSync('index.html', h);
};
