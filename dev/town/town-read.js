  const P = s => s.split(' ').map(p => p.split(',').map(Number)), { l, r, t, b } = D.F0, [N, S] = D.river.map(P), F = { l, r, t, b };
  const roads = D.roads.map(([c, kind, p]) => ({ c, rural: kind === 1, village: kind === 2, p: P(p) })), ring = P(D.ring), J = {}, off = { x: 1610, y: 1300 };
  for (const k in D.J) { J[k + 'o'] = D.J[k].out; J[k + 'i'] = D.J[k].inn; }
  const T = { K: D.K, CX: D.CX, CY: D.CY, W: D.W, H: D.H, FAR: F, name: 'Fairfax', key: 'crownford' /* its first name, kept so saved edits still open */, roads, rings: D.rings, rails: D.rails.map(P), locked: D.locked || {} /* the user's own changes, put in by dev/lockin.mjs */,
    land: { N: [[l, t], [r, t], ...[...N].reverse()], S: [...S, [r, b], [l, b]] }, banks: D.bank.map(P), coast: [[-9000, -9000], [-9001, -9000]], shores: [N, S],
    parks: D.greens.map(P), lakes: D.lakes.map(P), paths: D.paths.map(P), pitches: D.pitches, paving: {}, tanks: [], cranes: D.cranes, places: [...D.places, ['Mitchell Park Raceway', 172, 126, 169.5, 20, 0]], race: typeof RV === 'undefined' ? null : RV.race,
    // only the second city has these
    zones: D.zones.map(([z, bare, p]) => ({ z, bare, p: P(p) })), fields: D.fields.map(([k, p]) => ({ k, p: P(p) })), villages: D.villages, pins: D.pins && new Map(D.pins.split(' ').map(q => q.split('=')).map(([k, v]) => [k, parseInt(v, 36)])), start: D.start, core: [off.x, off.y], focus: [off.x, off.y], title: [1650, 1430], spots: D.spots, ships: D.ships, towers: D.city,
    ramps: { big: [1960, 1935, 105], list: [[1500, 860, 100, 2, 2], [1230, 1910, 80, 1, 1.9], [640, 560, 130, 2, 2], [2500, 420, 150, 2, 2], [2900, 1420, 130, 2, 1.9], [1500, 2300, 120, 2, 2], [560, 1400, 130, 2, 1.8], [2560, 2300, 130, 1, 1.9], [2350, 1880, 140, 1, 1.8]], wet: [[560, 1500, 170], [2900, 1430, 190], [250, 1680, 170]] },
    aroad: { loop: true, main: ring, hs: D.heights, total: D.total, J, slips: D.slips, no: 'A100', lost: [], h: [] } };
  T.next = T; return T;
