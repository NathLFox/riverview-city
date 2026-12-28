// how many of each building stand in the city: shootrv.mjs buildings
export default async ({ ev }) => console.log(await ev("(()=>{const l=riverview.objs||riverview.ed.objs;if(!l)return 'objs not exposed: '+Object.keys(riverview.ed).join();const n={};for(const o of l)if(!o.del)n[o.name]=(n[o.name]||0)+1;return Object.entries(n).sort((a,b)=>b[1]-a[1]).map(e=>e.join(' ')).join('\\n')})()"));
