// calling the police (calls.js): run by p36.mjs straight after react-patches
import fs from 'node:fs';
export default fix => {
  fix("const mind = (p, dt) => {", fs.readFileSync('dev/parts/calls.js', 'utf8').replace(/\r\n/g, '\n') + "const mind = (p, dt) => {");
  fix("spot1(p); heed(p); if (p.foe)", "spot1(p); heed(p); phoning(p, dt); if (p.foe)");
  fix("  if (m.k === 'bolt') { // straight away", "  if (m.k === 'call') return ringing(p, m, dt);\n  if (m.k === 'bolt') { // straight away");
  // who decides to call
  fix("if (p === o.victim || p.rag || p.foe ||", "if (p === o.victim || p.rag || p.foe || p.call ||");
  fix("|| k === 'steal' && (p.mull || p.flee > 0 || p.mood)) continue;", "|| k === 'steal' && p.mull) continue;");
  fix("p.mull && p.mull.k !== 'crash') continue; // more on", "p.mull && p.mull.k !== 'crash' && !(['tumble', 'steal'].includes(p.mull.k) && BILL.share[k])) continue; // more on");
  fix("const tend = () => w.victim &&", "if (told(p, w, you)) return;\n  const tend = () => w.victim &&");
  fix("else if (w.k === 'steal') { if (p.cross) return;", "else if (w.k === 'steal') { if (p.cross || p.mood || p.flee > 0) return;");
  // stopping them, and the ones you hit
  fix("  const s = m.side || 0, dx = Math.sin(dir + s), dz = Math.cos(dir + s); recall(p, 2, by);", "  if (p.call) { p.call = p.mood = p.away = null; (by.anger ||= { id: 0 }).at = -99; } // that's them stopped, but it's a fresh offence to anyone watching\n  const s = m.side || 0, dx = Math.sin(dir + s), dz = Math.cos(dir + s); recall(p, 2, by);");
  fix("else if (!p.foe && !p.rag) runFrom(p, by); witness(", "else if (!p.foe && !p.rag) runFrom(p, by); if (!p.foe && !p.rag && T0 - (p.rungAt ?? -99) > BILL.again) { p.rungAt = T0; if (Math.random() < BILL.share.assault) dob(p, by, 'assault'); } witness(");
  fix("if (!h.mild) scare(", "if (!h.mild && !p.call) scare(");
  fix("p.flee = p.sp = p.va = 0; p.alarm = p.mood = p.mull = null; thudFar", "p.flee = p.sp = p.va = 0; p.alarm = p.mood = p.mull = p.call = null; thudFar");
  // driven off and left them behind: that counts as getting away from you
  fix("const dropPed = (p, lo) => {\n", "const dropPed = (p, lo) => {\n  if (p.call && !p.rag) rungIn(p); p.call = null;\n");
  fix("low: 0, mood: null, mull: null, br: null, foe: false, foeO: false,", "low: 0, mood: null, mull: null, call: null, br: null, foe: false, foeO: false,");
  fix("vs: null, away: null, eye: null, says: null });", "vs: null, away: null, eye: null, says: null, call: null });");
  // a hand to the ear
  fix("else if (f.pose === 'gasp') F.forEach(", "else if (f.pose === 'phone') { F[0] = [-.3, .02, .06]; F[1] = [.17, .7, .08]; } else if (f.pose === 'gasp') F.forEach(");
  fix("const POSES = [null, 'tend', 'gasp', 'shake']", "const POSES = [null, 'tend', 'gasp', 'shake', 'phone']");
  fix("  if (e.pvr) { const M = moveOf(e.pvr[2]);", "  if (e.say) say(e.say);\n  if (e.pvr) { const M = moveOf(e.pvr[2]);"); // a word for one guest only
  fix("self.riverview = {", "self.riverview = { BILL, dob, rungIn, phoneBy, told,");
};
