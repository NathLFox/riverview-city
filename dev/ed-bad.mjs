// broken or unknown saved data must be ignored, and the city must still open
import fs from 'node:fs'; import path from 'node:path';
export default async ({ cmd, ev, sleep, until, url }) => { await ev(fs.readFileSync(path.join(import.meta.dirname, 'parts/ed-d.txt'), 'utf8')); await cmd('Page.navigate', { url }); await sleep(500); await until(() => ev('!!self.riverview'), 40000, 'reload'); console.log('opens with bad data, objects changed:', await ev('riverview.ed.objs.filter(riverview.ed.isChanged).length')); };
