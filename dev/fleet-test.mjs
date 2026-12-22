// Loads the city several times over: traffic and people must come out the same every time, or two players see different cars. shootrv.mjs fleet
export default async ({ cmd, ev, sleep, until }) => {
  const seen = [];
  for (let i = 0; i < 8; i++) {
    seen.push(JSON.parse(await ev(`(()=>{const r=riverview;return JSON.stringify({n:r.cars.length,cars:r.cars.map(c=>c.k+c.col+c.max.toFixed(3)),peds:r.peds.map(p=>[p.sh,p.tr,p.hr,p.sk,p.h.toFixed(3)].join()),parked:r.parked?.map(p=>p.k+p.c)})})()`)));
    if (i < 7) { await ev('self.old=1'); await cmd('Page.reload'); await until(async () => { try { return await ev('!self.old&&!!self.riverview'); } catch { } }, 60000, 'reload'); }
  }
  const A = seen[0], diff = k => seen.map(s => A[k] ? A[k].filter((v, i) => s[k][i] !== v).length : 'n/a');
  console.log('fleet', JSON.stringify({ cars: seen.map(s => s.n), carsDiffering: diff('cars'), peopleDiffering: diff('peds'), parkedDiffering: diff('parked') }));
};
