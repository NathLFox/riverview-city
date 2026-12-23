// the places changed in the 2026-12-23 pull: shootrv.mjs pulledpics
export default async ({ ev, snap, frames }) => { await ev('riverview.time(14)'); for (const [n, a] of [['ware', [-350, 150, 930, -350, 0, 775]], ['houses', [-560, 28, -655, -588, 2, -690]], ['bridge', [165, 22, -115, 205, 0, -149]]]) { await ev(`riverview.view(${a})`); await frames(30); await snap('pull-' + n); } };
