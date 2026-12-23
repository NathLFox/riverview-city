// the industrial corner: GRID=name node dev/shootrv.mjs cornerpics
export default async ({ ev, snap, frames }) => { const n = process.env.GRID || 'now'; await ev('riverview.time(14)'); for (const [k, a] of [['top', '-345,190,905,-345,0,785'], ['low', '-470,12,803,-380,5,797']]) { await ev(`riverview.view(${a})`); await frames(30); await snap(`corner-${k}-${n}`); } };
