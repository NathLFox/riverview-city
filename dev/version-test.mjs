// the version number in the bottom left corner, clear of everything else: shootrv.mjs version
import fs from 'node:fs';
export default async ({ cmd, ev, snap, frames }) => {
  const v = 'v' + (p => p.build?.buildVersion || p.version)(JSON.parse(fs.readFileSync(new URL('../desktop/package.json', import.meta.url), 'utf8')));
  const look = async n => { await frames(12); console.log(n, await ev(`(()=>{const e=document.getElementById('version'),b=e.getBoundingClientRect(),hit=[...document.querySelectorAll('button,.plate,#stick,#mini,#intro,aside')].filter(o=>{if(!o.getClientRects().length)return false;const q=o.getBoundingClientRect();return q.left<b.right&&b.left<q.right&&q.top<b.bottom&&b.top<q.bottom}).map(o=>o.id);return JSON.stringify({right:e.textContent===${JSON.stringify(v)},text:e.textContent,box:[b.left,b.top,b.right,b.bottom].map(Math.round),window:[innerWidth,innerHeight],overlaps:hit})})()`)); await snap('ver-' + n); };
  await look('foot'); await ev("document.getElementById('bed').click()"); await frames(20); console.log('editor open', await ev('riverview.ed.on')); await look('editor'); await snap('ver-editor');
  await cmd('Emulation.setDeviceMetricsOverride', { width: 390, height: 780, deviceScaleFactor: 2, mobile: true }); await ev("dispatchEvent(new Event('resize'));document.getElementById('touch').hidden=false;1"); await look('phone'); await cmd('Emulation.clearDeviceMetricsOverride');
};
