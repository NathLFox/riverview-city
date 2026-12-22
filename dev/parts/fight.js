
// ---------- hand to hand: fists are placed along paths and the arms solved to reach them, the same way feet drive the legs ----------
// Positions are metres from the waist: x to the body's left, y up, z forward. Limb 0 is the right, 1 the left. Times in seconds.
// hit: when it lands, chain: when the next move may start, wide: how far to the side it still catches you, hp: how much it takes out of you (for them, every punch that lands counts as one), v/up/top: how it throws them
const MOVES = {
  jab: { wide: .36, hit: .12, chain: .24, end: .38, reach: 1.3, want: .92, hp: 1, v: 2, up: .5, top: 1.5, limb: 1, fist: [[0, .1, .54, .36], [.05, .15, .52, .22], [.12, .02, .64, .62], [.17, .02, .64, .6], [.38, .1, .54, .36]], twist: [[0, 0], [.05, .15], [.12, -.45], [.38, 0]] },
  cross: { wide: .36, hit: .15, chain: .3, end: .46, reach: 1.35, want: .92, hp: 1, v: 2.7, up: .8, top: 1.6, limb: 0, fist: [[0, -.12, .5, .27], [.06, -.2, .5, .12], [.15, .02, .65, .72], [.2, .02, .64, .7], [.46, -.12, .5, .27]], twist: [[0, 0], [.06, -.2], [.15, .75], [.22, .7], [.46, 0]], lean: [[0, 0], [.15, .12], [.46, 0]] },
  hook: { wide: .48, hit: .2, chain: .42, end: .6, reach: 1.3, want: .85, hp: 2, v: 3.4, up: 1.6, top: 1.7, side: -.8, limb: 1, fist: [[0, .1, .54, .36], [.1, .46, .58, .08], [.16, .36, .66, .42], [.21, -.04, .67, .52], [.28, -.2, .62, .36], [.6, .1, .54, .36]], twist: [[0, 0], [.1, .5], [.21, -.75], [.3, -.85], [.6, 0]], dip: [[0, 0], [.1, .06], [.3, .02], [.6, 0]] }
};
const COMBO = ['jab', 'cross', 'hook'], GUARD = [[-.12, .5, .27], [.1, .54, .36]], fi = { m: null, t: 0, st: 0, seen: -99, combo: 0, comboAt: -99, next: false, stop: 0, foe: null, dir: 0, landed: false, slip: null, slipAt: -99, want: -99 };
const track = (k, t) => { if (!k) return [0, 0, 0]; let i = 0; while (i < k.length - 2 && t > k[i + 1][0]) i++; const a = k[i], b = k[i + 1], u = ease((t - a[0]) / (b[0] - a[0])); return a.slice(1).map((v, n) => lerp(v, b[n + 1], u)); };
// who is fighting whom: everyone fights, fears and remembers a particular player (p.vs; nobody in particular means you)
const rival = p => p.vs || me, onMe = p => !!p.foe && rival(p) === me, folk = () => mates.length ? [...peds, ...mates.filter(m => !m.car && !m.act && !m.fly)] : peds;
const canFight = () => me.on && !ed.on && !me.car && !me.act && !me.rag && !me.fly && !fade && me.ground && !(me.hurt && me.hurt.t < .28) && $('map').hidden && me.y > -1;
const fightOff = () => { fi.m = fi.foe = null; fi.slip = null; fi.want = -99; fi.next = false; fi.st = fi.stop = 0; me.hurt = null; fpG.visible = false; };
const wallAt = (x, z, y = me.y + 1.1) => near(x, z).find(b => b.y0 < y && b.y1 > y && pushOut(b, x, z, .04));
const foeAt = (range, wide) => { // whoever is most nearly in front of you
  let best = 1e9, foe = null; for (const p of folk()) { const dx = p.x - me.x, dz = p.z - me.z, d = Math.hypot(dx, dz); if (d > range || p.rag || Math.abs((p.y || 0) - me.y) > 1) continue; const a = Math.abs(Math.atan2(Math.sin(Math.atan2(dx, dz) - fi.dir), Math.cos(Math.atan2(dx, dz) - fi.dir))); if (a > wide && d > .6) continue; if (wallAt(me.x + dx * .5, me.z + dz * .5)) continue; const s = d + a * 1.4 + (p.mate && !sparring(p) ? .6 : 0); if (s < best) { best = s; foe = p; } } return foe;
};
const attack = () => { // each punch in quick succession is the next in the combo; one pressed early waits its turn
  if (!canFight()) return; if (fi.slip) { fi.slip.then = true; return; } if (fi.m) { fi.next = true; return; } const n = COMBO[fi.combo = T0 - fi.comboAt < .75 ? (fi.combo + 1) % 3 : 0], v = Math.hypot(me.vx, me.vz);
  fi.dir = lk.p ? lockDir() : me.third && v > .5 ? Math.atan2(me.vx, me.vz) : me.yaw + PI; fi.foe = lk.p && !lk.p.rag && lockFar(lk.p) < 2.7 ? lk.p : foeAt(2.7, me.third ? 1.2 : .6); if (fi.foe) fi.dir = Math.atan2(fi.foe.x - me.x, fi.foe.z - me.z);
  Object.assign(fi, { m: MOVES[n], name: n, t: 0, landed: false, next: false, seen: T0, v0: v, n: (fi.n || 0) + 1 }); heat(); netNow({ sw: 1 }); burst(3.5, 'bandpass', 500, 1700, .16, 1.6);
};
// a dodge: one quick step, whichever way you're pressing, or straight back. No magic: it works by not being where the punch goes
const DODGE = { len: .34, v: 6, rest: .22, counter: .2 }; // seconds, starting speed, seconds before the next one, how far into it you can punch out of it
const dodgy = () => sparring() || peds.some(p => onMe(p) && !p.rag && Math.hypot(p.x - me.x, p.z - me.z) < 3); // in a fight, jump becomes dodge
const sidestep = () => {
  fi.want = T0; if (!canFight() || fi.slip || T0 < fi.slipAt || fi.m && !fi.landed) return; // you're committed to your punches too: it waits until the punch has landed
  const f = (keys.KeyW || keys.ArrowUp ? 1 : 0) - (keys.KeyS || keys.ArrowDown ? 1 : 0) - stick.y, s = (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0) + stick.x, steer = Math.hypot(f, s) > .25;
  const who = lk.p || peds.filter(p => onMe(p) && !p.rag).sort((a, b) => Math.hypot(a.x - me.x, a.z - me.z) - Math.hypot(b.x - me.x, b.z - me.z))[0], face = who ? lockDir(who) : me.yaw + PI;
  fi.slip = { t: 0, who: lk.p, face, base: lk.p || !steer ? face : me.yaw + PI, a: steer ? Math.atan2(-s, f) : PI, then: false }; fi.m = null; fi.next = false; fi.want = -99; fi.comboAt = -99; burst(2.4, 'bandpass', 320, 950, .2, 1.2); step(.4);
};
const hop = again => { if (!dodgy() || me.fly || me.car) jump(); else if (!again) sidestep(); };
const slipping = () => { const s = fi.slip; if (!s) return [0, 0, 0]; const u = Math.sin(PI * Math.pow(clamp(s.t / DODGE.len, 0, 1), .7)), a = (s.who && s.who === lk.p ? lockDir() : s.base) + s.a - me.face; return [Math.sin(a) * u, Math.cos(a) * u, u]; }; // how far you're leaning into it: left, forwards, at all
const scare = (p, t, wait = 0, x, z) => { if (!p.rag && !p.foe) p.fright = { at: T0 + wait, t, x, z }; };
// too many punches too quickly and they cover up. Nothing gets through or knocks the guard aside; it only comes down once you stop throwing
const holding = p => !p.rag && !!p.br && T0 < (p.br.cover ?? -99), blocking = p => holding(p) || !p.rag && !!p.br?.m && p.br.sly && p.br.dir == null; // they start their next punch from behind the guard, and it opens as they commit to it
const thrown = p => !!p.br?.m && p.br.dir != null && !p.br.landed; // once they've committed, hitting them doesn't stop it coming
const heat = (o = me) => { for (const p of peds) if (blocking(p) && Math.hypot(p.x - o.x, p.z - o.z) < 3.2) p.br.cover = T0 + BRAWL.cool; }; // every punch you throw near them keeps it up
const stopped = (p, m) => { // a punch into the guard
  p.br.jolt = p.br.seen = p.hitAt = T0; p.br.cover = T0 + BRAWL.cool; fi.stop = .05; fi.next = false; me.shake = Math.max(me.shake || 0, .008); thud(.02); burst(3.2, 'lowpass', 620, 190, .09, 1.1);
};
const wallop = (p, m, dir, by = me) => { // somebody takes a hit, from you or another player (this runs on the host)
  if (rival(p) !== by && !thrown(p) && (!p.foe || Math.random() < BRAWL.swap || Math.hypot(rival(p).x - p.x, rival(p).z - p.z) > 3)) p.vs = by === me ? null : by; // with two of you at them, they turn on one and then the other
  const s = m.side || 0, dx = Math.sin(dir + s), dz = Math.cos(dir + s); recall(p, 2, by); p.hp = (T0 - (p.hitAt ?? -99) > BRAWL.forget ? BRAWL.them : p.hp ?? BRAWL.them) - 1; p.hitAt = T0; p.wait = false; p.brave ??= Math.random() < BRAWL.brave; if (p.brave && !p.foe && !beaten(p)) { p.foe = true; p.downs = 0; p.fright = null; p.flee = 0; } p.br ||= { m: null, t: 0, st: 0, stop: 0, v: 0, todo: 0, stuck: 0 }; const both = thrown(p); if (!both) Object.assign(p.br, { m: null, todo: 0, open: 0, dir: null, seen: T0, next: T0 + .7 + Math.random() * .4 }); p.br.run = T0 - (p.br.last ?? -99) < BRAWL.rapid ? (p.br.run || 0) + 1 : 1; p.br.last = T0; const enough = !both && !beaten(p) && p.br.run >= BRAWL.flurry; if (enough) { p.br.run = 0; p.br.cover = T0 + BRAWL.cool; }
  if (p.hp <= 0) { p.hurt = null; p.downs = (p.downs || 0) + 1; if (p.downs >= BRAWL.downs) { p.foe = false; p.downs = 0; } const v = [dx * m.v, dz * m.v]; v.up = m.up; v.top = m.top; v.legs = .75; pedFall(p, v); p.rag.lie = lerp(...BRAWL.out, Math.random()); witness('down', p.x, p.z, { victim: p, by: true, who: by }); p.br.cover = -99; p.hp = BRAWL.them; p.br.m = null; } else if (!both) { p.hurtN = (p.hurtN || 0) + 1; p.hurt = { t: 0, len: enough ? .26 : .55 + m.hp * .1, dx, dz, v: m.v * .75, k: .6 + m.hp * .25 }; }
  if (beaten(p) && !p.rag) { p.foe = false; p.mood = { k: 'bolt', x: by.x, z: by.z, from: by, far: 22, until: T0 + 4, v: 6 }; } witness('assault', p.x, p.z, { victim: p, who: by });
};
const connects = m => { if (fi.m) fi.stop = m.hp > 1 ? .065 : .04; me.shake = Math.max(me.shake || 0, .012 + m.hp * .006); thud(Math.min(.5, m.hp * .06)); burst(5 + Math.min(m.hp, 4), 'bandpass', 1500, 380, .1, 1.5); const f = fi.dir; fling(me.x + Math.sin(f) * .85, me.y + 1.45, me.z + Math.cos(f) * .85, 5 + Math.min(m.hp, 4) * 2, ['#fff', '#f4ecdc'], 2.2, me.third ? .045 : .018, .35); }; // the feel of one landing
const land = () => { // has this move connected?
  const m = fi.m, foe = foeAt(m.reach, 1.1);
  if (foe?.mate) return strikeMate(foe, m);
  if (foe && blocking(foe)) { netNow({ pb: peds.indexOf(foe) }); return stopped(foe, m); }
  if (foe) { const dir = Math.atan2(foe.x - me.x, foe.z - me.z); if (net.guest) { netNow({ pw: [peds.indexOf(foe), fi.name, q3(dir)] }); flinch(foe, m, dir); } else wallop(foe, m, dir); return connects(m); }
  const x = me.x + Math.sin(fi.dir) * .8, z = me.z + Math.cos(fi.dir) * .8, b = wallAt(x, z, me.y + 1.2); if (b) { fi.stop = .05; me.shake = Math.max(me.shake || 0, .015); thud(.05); if (b.owner && Math.random() < .3) alarm(); }
};
const fight = dt => { // timing, and how the body travels during a move; called while on foot, before you are moved
  if (me.fly) return fightOff(); const m = fi.m, h = me.hurt; if (T0 - (me.hitAt ?? -99) > 6) me.hp = Math.min(BRAWL.you, (me.hp ?? BRAWL.you) + dt * .8); bruise();
  if (h) { h.t += dt; fi.seen = T0; const v = h.v * Math.exp(-h.t * 7); fvx = h.dx * v; fvz = h.dz * v; if (h.t >= h.len) me.hurt = null; }
  fi.st = lerp(fi.st, m || T0 - fi.seen < 2.6 || lk.box > .3 ? 1 : 0, 1 - Math.exp(-dt * (m ? 26 : lk.box > .3 ? 12 : 6)));
  const label = dodgy() ? 'Dodge' : 'Jump'; if ($('jump').textContent !== label) $('jump').textContent = label; if (T0 - fi.want < .3) sidestep();
  const s = fi.slip; if (s) { s.t += dt; fi.seen = T0; const a = (s.who && s.who === lk.p ? lockDir() : s.base) + s.a, v = DODGE.v * (1 - .75 * Math.min(1, s.t / DODGE.len)); fvx = Math.sin(a) * v; fvz = Math.cos(a) * v; if (s.t >= DODGE.len || s.then && s.t >= DODGE.counter) { fi.slip = null; fi.slipAt = T0 + DODGE.rest; if (s.then) attack(); } return; }
  if (!m) return;
  if (fi.stop > 0) { fi.stop -= dt; me.vx = me.vz = 0; return; } fi.t += dt; fi.seen = T0;
  if (!fi.landed && fi.t >= m.hit) { fi.landed = true; land(); }
  const dx = Math.sin(fi.dir), dz = Math.cos(fi.dir); let v = 0; if (fi.t < m.hit) v = fi.foe && !fi.foe.rag ? clamp((Math.hypot(fi.foe.x - me.x, fi.foe.z - me.z) - m.want) / Math.max(.03, m.hit - fi.t), 0, 8) : .8 + fi.v0 * .6 * (1 - fi.t / m.hit); me.vx = dx * v; me.vz = dz * v; // step in to the right distance
  if (fi.t >= (fi.next ? m.chain : m.end)) { const next = fi.next; fi.m = null; fi.comboAt = T0; if (next) attack(); }
};
// the pose: where the fists are, and how the body turns, leans and dips
const fightPose = (f = fi) => {
  const m = f.m, t = f.t, bob = calm ? 0 : Math.sin(T0 * 5) * .012, F = GUARD.map(g => [g[0], g[1] + bob, g[2]]), one = k => m?.[k] ? track(m[k], t)[0] : 0; if (m) F[m.limb] = track(m.fist, t);
  const from = m && f.from < 0 ? f.from : 0, c = !from ? 0 : t < 0 ? ease((t - from) / .16) : 1 - ease(t / (m.hit * .7)), off = f.off || 0; // c: fist drawn back before it's thrown, off: overbalanced after missing
  if (c) { const q = m.limb ? [.36, .5, -.04] : [-.38, .5, -.08]; F[m.limb] = F[m.limb].map((v, i) => v + (q[i] - GUARD[m.limb][i]) * c); } if (off) for (const q of F) q[1] -= .16 * off;
  const g = f.wall || 0, j = g ? g * Math.max(0, 1 - (T0 - (f.jolt ?? -99)) / .16) : 0; if (g) F.forEach((q, i) => { const o = [i ? .08 : -.08, .82 + bob, .29 - j * .07]; for (const n of [0, 1, 2]) q[n] = lerp(q[n], o[n], g); }); // wall: covered up behind both forearms
  if (f.pose) { if (f.pose === 'tend') F.forEach((q, i) => { q[0] = i ? .2 : -.2; q[1] = -.15; q[2] = .5; }); else if (f.pose === 'gasp') F.forEach((q, i) => { q[0] = i ? .17 : -.17; q[1] = .84; q[2] = .07; }); else { F[0] = [-.3, .93 + (calm ? 0 : Math.sin(T0 * 15) * .05), .2]; F[1] = [.3, .02, .06]; } } // hands to their head, or shaking a fist
  const tl = f.pose === 'tend' ? .5 : 0;
  return { F, twist: one('twist') + (m?.limb ? .5 : -.55) * c, lean: one('lean') - .1 * c + .42 * off + .15 * g - .14 * j + tl, dip: one('dip') + .03 + .05 * c + .05 * off + .06 * g };
};
const shoulderOf = (i, twist, out) => out.set((i ? .265 : -.265) * Math.cos(twist), .51, -(i ? .265 : -.265) * Math.sin(twist)), fS = new V3(), fE = new V3(), fF = new V3(), fD = new V3(), fP = new V3(), fq1 = new T.Quaternion(), fq2 = new T.Quaternion(), fq3 = new T.Quaternion();
const elbow = (i, f, twist) => { // leaves the shoulder in fS, the elbow in fE and the reachable fist in fF
  shoulderOf(i, twist, fS); fF.fromArray(f); fD.subVectors(fF, fS); const d = clamp(fD.length(), .12, .545); fD.normalize(); fF.copy(fS).addScaledVector(fD, d); fP.set(i ? .7 : -.7, -1, -.25); fP.addScaledVector(fD, -fP.dot(fD)).normalize(); const a = clamp((.27 * .27 + d * d - .28 * .28) / (2 * .27 * d), -1, 1); fE.copy(fS).addScaledVector(fD, .27 * a).addScaledVector(fP, .27 * Math.sqrt(1 - a * a));
};
const QX = new V3(1, 0, 0), QZ = new V3(0, 0, 1);
const HB = { root: hero, heroIn, torso, headG, legs, arms }; // your figure; other players have one just like it
const fightSkin = (o = { B: HB, f: fi, g: me.gait, face: me.face, air: me.pose.air, box: lk.box, lx: lk.lx, lz: lk.lz, hurt: me.hurt, slip: slipping() }) => { // third person, over the top of the walking pose
  const { root: hero, heroIn, torso, headG, legs, arms } = o.B, w = o.f.st, Gt = o.g, [rx, rz] = rocked(o.face, o.hurt || null); torso.rotation.x = rz * .8; torso.rotation.z = -rx * .8; headG.rotation.x += rz * .7; const [sx, sz, su] = o.slip; torso.rotation.x += sz * .3; torso.rotation.z -= sx * .5; headG.rotation.z = sx * .3; if (w < .01) return; const P = fightPose(o.f), slow = 1 - Gt.amp, air = o.air, dip = (P.dip * w + su * .13) * (1 - air); hero.rotation.x += P.lean * w; heroIn.position.y -= dip; torso.rotation.y = lerp(torso.rotation.y, P.twist, w); headG.rotation.y = lerp(headG.rotation.y, -P.twist * .85, w); headG.rotation.x -= P.lean * w * .7;
  legs.forEach((l, i) => { const f = Gt.legs[i]; if (air < .3) { const B = o.box, x = f.reach * o.lx * B + (i ? .08 : -.08) * B, h = Gt.pel - f.y - dip, [a, b] = legIK(.43, .44, f.reach * lerp(1, o.lz, B) + (i ? .17 : -.17) * lerp(slow, 1, B * .8) * w, Math.hypot(x, h)); l.hip.quaternion.setFromAxisAngle(QZ, Math.atan2(x, h)).multiply(fq1.setFromAxisAngle(QX, -a - P.lean * w)); l.knee.rotation.x = b; /* feet step whichever way you're going, not just forwards */ } });
  arms.forEach((a, i) => { elbow(i, P.F[i], P.twist); fq3.setFromAxisAngle(QU, -P.twist); fD.subVectors(fE, fS).normalize().applyQuaternion(fq3); fq1.setFromUnitVectors(QD, fD); fD.subVectors(fF, fE).normalize().applyQuaternion(fq3).applyQuaternion(fq2.copy(fq1).invert()); fq2.setFromUnitVectors(QD, fD); a.sh.quaternion.slerp(fq1, w); a.el.quaternion.slerp(fq2, w); });
};
// first person: your own arms
const fpG = new T.Group(), fpIn = new T.Group(), fpMesh = g => { const o = new T.Mesh(g, propMat); o.receiveShadow = false; o.frustumCulled = false; fpIn.add(o); return o; }, fpArm = arms.map(a => fpMesh(a.el.children[0].geometry)), fpUp = arms.map(a => fpMesh(a.sh.children[0].geometry)); fpIn.rotation.y = PI; fpG.add(fpIn); fpG.visible = false; scene.add(fpG);
const fightEyes = () => {
  if (me.hurt && !me.third && !calm) { const [rx, rz] = rocked(me.yaw + PI); cam.rotation.x -= rz * .22; cam.rotation.z = rx * .22; } // a punch snaps your view round
  if (fi.slip && !me.third && !calm) { const [x, , u] = slipping(); cam.rotation.z += x * .08; cam.position.y -= u * .14; }
  fpG.visible = !me.third && fi.st > .02; if (!fpG.visible) return; const P = fightPose(); fpG.position.copy(cam.position); fpG.quaternion.copy(cam.quaternion); fpIn.position.set(0, -.8 - (1 - fi.st) * .45, -.16);
  fpArm.forEach((o, i) => { elbow(i, P.F[i], P.twist * .6); o.position.copy(fE); o.quaternion.setFromUnitVectors(QD, fD.subVectors(fF, fE).normalize()); fpUp[i].position.copy(fS); fpUp[i].quaternion.setFromUnitVectors(QD, fD.subVectors(fE, fS).normalize()); });
};
// ---------- and they can do the same to you ----------
const BRAWL = { them: 12, flurry: 3, rapid: 1.8, cool: 1.1, out: [14, 20], forget: 30, brave: .6, downs: 1, you: 5, pace: .85, run: 4.4, rest: [.6, 1.5], quit: 14, tell: .5, follow: .38, commit: .24, lead: .8, ahead: .48, open: .8, swap: .5 }; // punches to knock someone out, how many in a row (each within `rapid` seconds of the last) before they cover up, how long you must hold off before they uncover, seconds out cold, seconds before they've got their strength back; share who fight back, knockdowns before they've had enough, how much you can take, how fast they punch next to you, how fast they chase, seconds between flurries, how far off you must get; then seconds from the wind-up to the punch landing (first of a flurry, and the rest), how long before landing they can no longer change their aim, how much they allow for you moving and at most how many metres, how long a miss leaves them open, how often they turn on another player who hits them
const rocked = (face, h = me.hurt) => { if (!h) return [0, 0]; const a = rock(h) * .5, c = Math.cos(face), s = Math.sin(face); return [(h.dx * c - h.dz * s) * a, (h.dx * s + h.dz * c) * a]; }; // which way a hit bends you: to your left, and forwards
let bruised = -1; const bruise = () => { const v = Math.round((1 - (me.hp ?? BRAWL.you) / BRAWL.you) * 20) / 20; if (v !== bruised) { bruised = v; $('hurt').style.opacity = v; } };
const satisfied = o => { for (const q of peds) if (q.foe && rival(q) === o) { q.foe = false; q.downs = 0; if (q.br) q.br.seen = T0; } }; // they've made their point
const punchMe = (p, m, way = Math.atan2(me.x - p.x, me.z - p.z)) => { // one of theirs lands, or another player's; gives 1, or 2 if it knocks you down
  const dir = way + (m.side || 0), dx = Math.sin(dir), dz = Math.cos(dir); me.hp = (me.hp ?? BRAWL.you) - m.hp; me.hitAt = T0; me.shake = Math.max(me.shake || 0, .03 + m.hp * .012); thud(Math.min(.5, m.hp * .08)); burst(5 + m.hp, 'bandpass', 1300, 330, .1, 1.4); fling(me.x - dx * .25, me.y + 1.45, me.z - dz * .25, 5, ['#fff', '#f4ecdc'], 2.2, me.third ? .045 : .018, .35); fi.m = fi.slip = null; fi.next = false;
  if (me.hp > 0) { me.hurt = { t: 0, len: .5 + m.hp * .08, dx, dz, v: m.v * .8, k: .5 + m.hp * .2 }; me.hurtN = (me.hurtN || 0) + 1; bruise(); return 1; }
  me.hp = 0; bruise(); ragStart({ v: [dx * 2.6, 1, dz * 2.6], legs: .75, topple: [dx * 1.6, dz * 1.6], say: p.mate ? p.name + ' knocked you down!' : 'Knocked down!' }); me.hp = BRAWL.you; satisfied(me); return 2;
};
const stalk = (p, dt, me = rival(p)) => { // (me in here is whichever player they are after) // somebody you've hit comes after you: close in, throw a flurry, back off a step, go again
  const b = p.br; if (!p.foe && !(b && blocking(p))) return false; const dx = me.x - p.x, dz = me.z - p.z, d = Math.hypot(dx, dz) || 1e-4, ux = dx / d, uz = dz / d; if (p.foe && (p.quits ??= Math.random() < MIND.quit) && !p.hurt && !holding(p) && !thrown(p) && losing(p)) { yieldNow(p); return false; } // they can see how this is going
  if (d > (p.aid ? 28 : BRAWL.quit) || !me.on || me.car || me.act || me.fly || ed.on && !me.mate || Math.abs(me.y - (p.y || 0)) > 2.2 || b.stuck > 3.5) { p.foe = false; p.downs = b.stuck = 0; b.m = null; return false; }
  const set = b.dir != null; p.ry = turn(p.ry, set ? b.dir : Math.atan2(dx, dz), 1 - Math.exp(-dt * (set ? 22 : 10))); b.seen = T0; let v = 0, straight = d < 3 || set;
  if (holding(p)) { b.m = null; b.sly = true; b.dir = null; b.todo = 0; b.open = 0; b.next = b.cover; v = T0 - (b.jolt ?? -99) < .14 ? -1.8 : d < 1 ? -.8 : 0; }
  else if (b.m) {
    const m = b.m; if (b.stop > 0) { b.stop -= dt; return true; } b.t += dt * BRAWL.pace;
    if (b.dir == null && b.t >= m.hit - BRAWL.commit * BRAWL.pace) { // past here the punch goes where it was aimed, whether or not you're still there
      const left = Math.max(.05, (m.hit - b.t) / BRAWL.pace), sp = Math.hypot(me.vx, me.vz), k = Math.min(BRAWL.lead * left, BRAWL.ahead / Math.max(sp, .01)) + (me.puppet ? .16 : 0), ax = dx + me.vx * k, az = dz + me.vz * k; b.dir = Math.atan2(ax, az); b.lunge = clamp((Math.hypot(ax, az) - m.want) / left, 0, 3.4);
    }
    if (b.t < m.hit) v = b.dir == null ? (d > 1.5 ? 1.2 : 0) : b.lunge;
    else if (!b.landed && me.puppet) { b.landed = true; b.ask = T0; } // their own game says whether it caught them
    else if (!b.landed) { b.landed = true; const s = Math.sin(b.dir), c = Math.cos(b.dir), on = dx * s + dz * c, wide = Math.abs(dx * c - dz * s); if (on > 0 && on < m.reach && wide < m.wide && !me.rag && Math.abs(me.y - (p.y || 0)) < 1 && !wallAt(p.x + dx / 2, p.z + dz / 2, me.y + 1.1)) { struckPlayer(me, p, m); b.stop = m.hp > 1 ? .065 : .04; if (!p.foe) return true; } else { b.todo = 0; b.open = BRAWL.open; } } // hit nothing: they stumble on past, wide open
    if (b.ask && T0 - b.ask > .6) b.ask = 0; if (!b.ask && b.t >= (b.todo ? m.chain : m.end)) { b.m = null; if (!b.open) b.dir = null; if (b.todo && d < 1.9 && !me.rag) swing(p, BRAWL.follow); else { b.todo = 0; b.next = T0 + lerp(...BRAWL.rest, Math.random()); } }
    if (b.open > 0) v = 1.5 * b.open / BRAWL.open;
  } else if (b.open > 0) v = 1.1 * b.open / BRAWL.open;
  else if (me.rag) v = d < 1.8 ? -1 : 0;
  else if (T0 < b.next) v = d > 3.2 ? BRAWL.run : d > 1.9 ? 1.3 : d < 1.45 ? -1.1 : 0; // keeping their distance between goes
  else if (d < 1.55) { if (!peds.some(q => q !== p && q.foe && rival(q) === me && q.br?.m)) { const r = Math.random(); b.todo = r < .3 ? 1 : r < .65 ? 2 : 3; b.combo = 0; const sly = b.sly; swing(p); b.sly = sly; } } // one at a time
  else v = d > 3 ? BRAWL.run : 2.4;
  b.v += clamp(v - b.v, -14 * dt, (b.m ? 40 : 9) * dt); let mx = ux, mz = uz; if (b.dir != null) { mx = Math.sin(b.dir); mz = Math.cos(b.dir); } if (!straight && v > 0) { const q = steer(p, ux, uz); if (q) [mx, mz] = q; else b.v = 0; } const x = p.x + mx * b.v * dt, z = p.z + mz * b.v * dt;
  if (b.v && stepFree(p, x, z)) { p.x = x; p.z = z; b.stuck = 0; } else if (v > .5 && !b.m) { b.v = 0; b.stuck += dt; } if (d < .55 && !me.rag && stepFree(p, me.x - ux * .55, me.z - uz * .55)) { p.x = me.x - ux * .55; p.z = me.z - uz * .55; }
  for (const q of peds) if (q !== p && !q.rag && Math.abs(q.x - p.x) < .7 && Math.abs(q.z - p.z) < .7) { const ax = p.x - q.x, az = p.z - q.z, r = Math.hypot(ax, az); if (r < .7) { const k = Math.min(.7 - r, 2.5 * dt) / (r || 1), x = p.x + (r ? ax : uz) * k, z = p.z + (r ? az : -ux) * k; if (stepFree(p, x, z)) { p.x = x; p.z = z; } } } // don't stand inside each other
  return true;
};
const swing = (p, tell = BRAWL.tell) => { const b = p.br, mv = b.combo++ % 3, m = MOVES[COMBO[mv]], t = m.hit - tell * BRAWL.pace; Object.assign(b, { m, mv, n: (b.n || 0) + 1, ask: 0, t, from: t, dir: null, landed: false, stop: 0, sly: false }); b.todo--; burst(3 / (1 + Math.hypot(p.x - cam.position.x, p.z - cam.position.z) * .15), 'bandpass', 460, 1500, .17, 1.5); };
const guard = (p, dt) => { const b = p.br; if (!b) return 0; if (b.open > 0) { b.open -= dt; b.off = Math.sin(PI * Math.pow(clamp(1 - b.open / BRAWL.open, 0, 1), .6)); if (b.open <= 0) { b.open = b.off = 0; if (!b.m) b.dir = null; } } else b.off = 0; const up = blocking(p); b.wall = lerp(b.wall || 0, up && !p.hurt ? 1 : 0, 1 - Math.exp(-dt * (up ? 20 : 9))); if (b.wall < .002) b.wall = 0; return b.st = lerp(b.st, !p.hurt && (up || p.foe || T0 - b.seen < 1.5 && !(p.flee > 0) && !p.fright) ? 1 : 0, 1 - Math.exp(-dt * (up ? 22 : 11))); };
const footwork = (p, vx, vz, dt) => { // which way their feet have to step; returns how fast to step
  const near = p.foe || p.foeO || p.hurt || p.br && blocking(p) ? 1 : 0, spin = near && dt > 0 ? Math.min(3, Math.abs(Math.atan2(Math.sin(p.ry - (p.ryWas ?? p.ry)), Math.cos(p.ry - (p.ryWas ?? p.ry)))) / dt) : 0, k = 1 - Math.exp(-dt * 10); p.ryWas = p.ry; p.spin = near ? lerp(p.spin || 0, spin, k) : 0;
  p.bx = lerp(p.bx || 0, near * (1 - smooth(2.6, 3.6, p.va)), k); if (p.bx < .002) p.bx = 0; p.g.box = p.bx; if (!p.bx) { p.lx = 0; p.lz = 1; return p.va; }
  const v = Math.max(p.va, p.spin * .4 * p.bx), c = Math.cos(p.ry), s = Math.sin(p.ry), n = Math.max(v, .05); p.lx = lerp(p.lx || 0, clamp((vx * c - vz * s) / n, -1, 1), k); p.lz = lerp(p.lz ?? 1, clamp((vx * s + vz * c) / n, -1, 1), k); return v; // turning on the spot takes steps too
};
const pedLegs = p => { const g = p.g, B = p.bx || 0, st = p.br?.st || 0; return g.legs.map((f, i) => { const q = i ? 1 : -1, x = (f.reach * (p.lx || 0) + q * .07) * B, h = g.pel - f.y, [a, b] = legIK(.43, .41, f.reach * lerp(1, p.lz ?? 1, B) + q * .15 * st * lerp(1 - g.amp, 1, B * .8), Math.hypot(x, h)); return [a, b, Math.atan2(x, h)]; }); }; // thigh, knee and sideways angles
const pedGuard = (p, i) => { // their guard and punches, drawn over the walking pose; expects their body matrix in M0
  const w = p.br.st, P = fightPose(p.br), tw = P.twist * w, Mu = fM.copy(M0).multiply(M1.makeTranslation(0, .86, 0)).multiply(M1.makeRotationX(P.lean * w)); pm.b.setMatrixAt(i, M2.copy(Mu).multiply(M1.makeRotationY(tw)).multiply(M1.makeTranslation(0, -.86, 0))); if (!p.hurt) { M2.copy(Mu).multiply(M1.makeTranslation(0, -.86, 0)); pm.h.setMatrixAt(i, M2); pm.r.setMatrixAt(i, M2); }
  const j = p.br.j ||= [0, 1].map(() => [new V3(), new V3(), new V3()]); for (const s of [0, 1]) { const g = s ? 1 : -1, F = P.F[s]; elbow(s, [lerp(g * .28, F[0], w), lerp(-.03, F[1], w), lerp(.03, F[2], w)], tw); const k = i * 2 + s; j[s][0].copy(fS).applyMatrix4(Mu); j[s][1].copy(fE).applyMatrix4(Mu); j[s][2].copy(fF).applyMatrix4(Mu); // where the joints are, in case they go down from here
    fq1.setFromUnitVectors(QD, fD.subVectors(fE, fS).normalize()); pm.a.setMatrixAt(k, M2.copy(Mu).multiply(M1.makeRotationFromQuaternion(fq1).setPosition(fS))); fq1.setFromUnitVectors(QD, fD.subVectors(fF, fE).normalize()); pm.f.setMatrixAt(k, M2.copy(Mu).multiply(M1.makeRotationFromQuaternion(fq1).setPosition(fE))); }
};
const fM = new T.Matrix4();
// how people take it: rocked back on their heels for a moment, then away as fast as they can
const reel = (p, dt) => {
  const f = p.fright, fx = f?.x ?? rival(p).x, fz = f?.z ?? rival(p).z; if (p.foe) p.fright = null; else if (f && T0 >= f.at && !p.hurt && !blocking(p)) { p.fright = null; p.wait = false; p.flee = Math.max(p.flee || 0, f.t); p.fear = { x: f.x, z: f.z, at: T0 }; if (!p.cross && towards(p, fx, fz) && Math.hypot(fx - p.x, fz - p.z) < 40) aboutTurn(p); }
  const h = p.hurt; if (!h) return false; h.t += dt; const v = h.v * Math.exp(-h.t * 7) * dt, x = p.x + h.dx * v, z = p.z + h.dz * v; if (dry(x, z) && !near(x, z).some(b => b.y1 > .4 && b.y0 < 1.6 && pushOut(b, x, z, .28))) { p.x = x; p.z = z; } if (h.t >= h.len) { p.hurt = null; scare(p, 5 + Math.random() * 3); } return true;
};
const rock = h => Math.sin(PI * Math.min(1, Math.sqrt(h.t / h.len))) * h.k; // snaps back fast, recovers slowly
