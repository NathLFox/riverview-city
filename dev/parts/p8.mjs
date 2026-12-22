import fs from 'node:fs'; const D='C:/Users/NathL/riverview-city/';
const ed=(f,a,b)=>{let s=fs.readFileSync(D+f,'utf8');if(s.split(a).length!==2)throw Error(a);fs.writeFileSync(D+f,s.replace(a,()=>b))};
ed('index.html','@media(max-width:640px){','@media(min-width:641px){.third #hint{bottom:20px}}\n@media(max-width:640px){');
ed('city.js',"$('dot').hidden = v;","$('dot').hidden = v; $('hud').classList.toggle('third', v);");
