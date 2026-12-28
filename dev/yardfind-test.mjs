// what each kind of building looks like, for choosing which ones stand in the building yard: shootrv.mjs yardfind
export default async ({ ev }) => {
  console.log(await ev(`(()=>{const N=['House','Terraced house','Branschurch building','Shop building','Warehouse','Building','Civic Tower','Town hall','Church','Market arcade','Metro entrance','Dock shed','Race control','Raceway clubhouse','Pit garage','Grandstand','Ticket booth','Tea hut'],o=[];
  for(const n of N){const l=riverview.objs.filter(b=>b.name===n&&!b.src),by={};for(const b of l){const p=b.parts.filter(e=>e.s),k=[...new Set(b.parts.filter(e=>e.st!==undefined||e.style!==undefined).map(e=>e.st??e.style))].join('+');(by[k]||=[]).push(b)}
   for(const k in by){const v=by[k];o.push(n+' ['+k+'] '+v.length+' e.g. '+[0,1,2].map(i=>v[Math.floor(v.length*(i+.5)/3)]).map(b=>{riverview.ed.ready(b);const s=b.box;return b.id+' '+['x','y','z'].map(a=>s.min[a].toFixed(1)+'..'+s.max[a].toFixed(1)).join(' ')+' lights'+b.lights.length+' parts'+b.parts.length}).join(' | '))}}
  o.push(JSON.stringify(Object.keys(riverview.objs.find(b=>b.name==='House').parts[0])));return o.join('\\n')})()`));
};
