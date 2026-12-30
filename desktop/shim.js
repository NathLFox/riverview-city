// Stands in for Claude's artifact database on the desktop: world edits live in a file in the user's app data folder.
// While you're a guest in someone else's game, the host's edits are shown instead, and yours are left alone.
(() => {
  const desk = self.rvDesk; if (!desk) return; const subs = []; let guestDocs = null;
  const snap = all => ({ metadata: { fromCache: false, hasPendingWrites: false }, docs: Object.entries(all).map(([id, v]) => ({ id, data: () => JSON.parse(JSON.stringify(v)) })) });
  const col = {
    doc: id => ({ set: async v => { if (guestDocs) throw Object.assign(Error('a guest cannot change the host\'s world'), { code: 'permission-denied' }); const all = await desk.saveEdit(id, JSON.parse(JSON.stringify(v))); for (const s of subs) s(snap(all)); self.rvEditsSaved?.(all); } }),
    onSnapshot: (ok, bad) => { subs.push(ok); desk.loadEdits().then(all => ok(snap(guestDocs || all)), e => bad && bad(e)); return () => subs.splice(subs.indexOf(ok), 1); }
  };
  const hitSubs = [], hits = { // the hitbox workshop's shapes
    doc: id => ({ set: async v => { const all = await desk.saveHit(id, JSON.parse(JSON.stringify(v))); for (const s of hitSubs) s(snap(all)); } }),
    onSnapshot: (ok, bad) => { hitSubs.push(ok); desk.loadHits().then(all => ok(snap(all)), e => bad && bad(e)); return () => hitSubs.splice(hitSubs.indexOf(ok), 1); }
  };
  self.rvEdits = { // used by the game's networking
    show: all => { guestDocs = all; for (const s of subs) s(snap(all)); },
    own: async () => { guestDocs = null; const all = await desk.loadEdits(); for (const s of subs) s(snap(all)); },
    all: () => desk.loadEdits()
  };
  self.claude = { use: async k => k === 'db' ? { collection: n => n === 'edits' ? col : n === 'hitboxes' ? hits : null } : null };
})();
