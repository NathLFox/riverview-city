import fs from 'node:fs'; const d='C:/Users/NathL/larkhaven-city/';
const ed=(f,list)=>{let s=fs.readFileSync(f,'utf8');for(const [a,b] of list){const n=s.split(a).length-1;if(n!==1)throw Error(n+' matches: '+a);s=s.replace(a,()=>b)}fs.writeFileSync(f,s)};
ed(d+'city.js',[["new T.BoxGeometry(r, .16, .16)","new T.BoxGeometry(r, .07, .07)"],["w + .04, .07, d + .04, '#e6dfd0'","w, .04, d, '#e6dfd0'"]]);
ed(d+'index.html',[["@media(max-width:640px){","@media(max-width:640px){#tools{top:78px}#toast{top:136px}"]]);
let h=fs.readFileSync('shoot.mjs','utf8');
h=h.replaceAll('await sleep(900)',`await ev("new Promise(r=>{const f=()=>document.getElementById('fade').classList.contains('on')?requestAnimationFrame(f):r(1);f()})")`);
fs.writeFileSync('shoot.mjs',h);
