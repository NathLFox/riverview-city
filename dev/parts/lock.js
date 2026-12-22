// ---------- lock on: hold right click and the camera keeps someone in view; if they're fighting you, you circle them with your guard up ----------
const LOCK = { near: 12, far: 16, blind: 1.2, step: 2.1, quick: 3, flick: 70 }; // metres to catch and to lose someone, seconds they may be out of sight, circling speeds, how far the mouse goes to swap to the next person
const lk = { on: null, p: null, had: false, t: 0, blind: 0, look: 0, box: 0, lx: 0, lz: 1, flick: 0, swapAt: -9 }; // on: what is holding it ('mouse' or 'touch'), p: who, box: 0 walking to 1 circling, lx/lz: which way you are moving, to your left and ahead
const lockAt = p => p.rag ? p.rag.p[0] : p, lockDir = (p = lk.p) => { const q = lockAt(p); return Math.atan2(q.x - me.x, q.z - me.z); }, lockFar = p => { const q = lockAt(p); return Math.hypot(q.x - me.x, q.z - me.z); }, off = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b));
const inView = p => { const q = lockAt(p), d = lockFar(p), n = Math.ceil(d / .4), y = me.y + 1.5; for (let i = 1; i < n; i++) { const x = lerp(me.x, q.x, i / n), z = lerp(me.z, q.z, i / n); if (near(x, z).some(b => (b.w > .5 || b.d > .5) && b.y0 < y && b.y1 > y && pushOut(b, x, z, 0))) return false; } return true; }; // lamp posts don't count
const sparring = (p = lk.p) => !!p && (p.mate ? T0 - (p.sparAt ?? -99) < 4 : onMe(p) || rival(p) === me && T0 - (p.hitAt ?? -99) < 2.5 && !(p.flee > 0));
const lockable = p => p !== lk.p && lockFar(p) < LOCK.near && Math.abs((p.y || 0) - me.y) < 3;
const whom = (score, also = () => true) => folk().filter(p => lockable(p) && also(p)).map(p => [score(p), p]).sort((a, b) => a[0] - b[0]).slice(0, 8).find(q => inView(q[1]))?.[1];
const ahead = p => Math.abs(off(lockDir(p), me.yaw + PI)) * 2.2 + lockFar(p) * .25 + (p.rag ? 2 : 0) + (p.mate && !sparring(p) ? 1.5 : 0) - (onMe(p) || p.mate && sparring(p) ? 3 : 0); // whoever you're looking at, and first of all anyone fighting you
const lockTo = p => { lk.p = p || null; lk.t = lk.blind = lk.flick = 0; lk.spar = false; if (p) lk.had = true; };
const lockHold = how => { if (how === lk.on || how && (!me.on || ed.on || me.car || me.act || me.fly)) return; lk.on = how; lk.had = false; lockTo(null); if (how) { lockTo(whom(ahead)); if (how === 'touch' && !lk.p) { lk.on = null; say('Nobody near enough'); } } $('block').setAttribute('aria-pressed', lk.on === 'touch'); };
const lockLook = dx => { if (T0 - lk.swapAt < .35) return; lk.flick += dx; if (Math.abs(lk.flick) < LOCK.flick) return; const s = Math.sign(lk.flick), a = lockDir(); lk.flick = 0; const p = whom(p => -s * off(lockDir(p), a), p => { const o = -s * off(lockDir(p), a); return o > .04 && o < 1.7; }); if (p) { lockTo(p); lk.swapAt = T0; } }; // a flick of the mouse moves on to the next person that way
const locking = dt => { // called on foot, before you are moved
  if (lk.on && me.fly) lockHold(null); let p = lk.p; lk.flick *= Math.exp(-dt * 5);
  if (p) {
    if ((lk.look -= dt) < 0) { lk.look = .2; lk.seen = inView(p); } lk.blind = lk.seen ? 0 : lk.blind + dt;
    if (p.car || p.gone || lockFar(p) > LOCK.far || lk.blind > LOCK.blind || Math.abs((p.y || 0) - me.y) > 5) { lockTo(null); if (lk.on === 'touch') lockHold(null); } // they got away
    else if (lk.spar && (p.rag || !sparring(p))) { const q = peds.some(o => onMe(o) && o !== p) && whom(ahead, o => onMe(o) && !o.rag); if (q) lockTo(q); } // that one's done with, and here's another
  } else if (lk.on && (lk.look -= dt) < 0) { lk.look = .2; lockTo(whom(ahead, o => onMe(o) || !lk.had)); }
  p = lk.p; if (sparring(p)) lk.spar = true; lk.box = lerp(lk.box, (p && sparring(p) || fi.slip) && me.ground ? 1 : 0, 1 - Math.exp(-dt * 9)); if (lk.box < .002) lk.box = 0; me.gait ||= {}; me.gait.box = lk.box; if (!p) return; lk.t += dt;
  // the camera: swing round to them, quickly but not in one jump, then stay with them
  const q = lockAt(p), d = Math.max(.6, lockFar(p)), third = me.third, k = 1 - Math.exp(-dt * lerp(4, 14, smooth(0, .45, lk.t))), aim = lockDir(p) + PI + (third ? Math.asin(clamp(me.side / d, 0, .64)) : 0), y = p.rag ? q.y : (p.y || 0) + (third ? 1.25 : 1.5) * (p.h || 1);
  me.yaw += clamp(off(aim, me.yaw) * k, -8 * dt, 8 * dt); me.pitch = lerp(me.pitch, clamp(Math.atan2(y - me.cy, d), third ? -.3 : -1, .5), k); me.looked = T0;
};
const lockMark = () => { // a pointer over their head
  const o = $('lockon'), p = lk.p; let show = !!p && !me.car && !me.act && !me.rag; if (show) { const q = lockAt(p); cam.updateMatrixWorld(); tmp.set(q.x, p.rag ? q.y + .5 : (p.y || 0) + 2.02 * (p.h || 1), q.z).project(cam); show = tmp.z < 1; if (show) { o.style.transform = `translate(${((tmp.x + 1) / 2 * innerWidth).toFixed(1)}px,${(Math.max(.02, (1 - tmp.y) / 2) * innerHeight).toFixed(1)}px)`; o.classList.toggle('foe', sparring(p)); o.classList.toggle('wall', blocking(p)); o.classList.toggle('tell', onMe(p) && !!p.br?.m && !p.br.landed); } } if (o.hidden === show) o.hidden = !show;
};
