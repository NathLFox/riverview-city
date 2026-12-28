// the plate letter sheet: node dev/plates/make.mjs -> dev/plates/sheet.html
import fs from 'node:fs';
const lib = fs.readFileSync('dev/parts/plates.js', 'utf8').replace(/^\/\/@ MODEL\r?\n/, '');
fs.writeFileSync('dev/plates/sheet.html', `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Riverview number plates</title><meta name="claude:search" content="A sheet of British 1990s style number plate letters and numbers, A to Z and 0 to 9, with sample white front plates and yellow back plates at several sizes. Made for the Riverview game. Also called a licence plate font or lettering specimen."><style>
:root{color-scheme:light dark;--bg:light-dark(#e9eaec,#1c1e21);--ink:light-dark(#17181b,#eceae4);--dim:light-dark(#555a61,#a2a6ad)}:root[data-theme=light]{color-scheme:light}:root[data-theme=dark]{color-scheme:dark}
body{margin:0;background:var(--bg);color:var(--ink);font:17px/1.5 system-ui,sans-serif}main{max-width:1080px;margin:auto;padding:32px 16px 56px}h1{font-size:30px;line-height:1.2;margin:0 0 6px}h2{font-size:20px;margin:40px 0 12px}p{margin:0 0 12px;color:var(--dim);max-width:65ch}canvas{display:block;max-width:100%;height:auto}
.set{background:#f3f2ec;border-radius:8px;padding:20px}.row{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,300px),1fr));gap:18px}.small{display:flex;flex-wrap:wrap;gap:20px;align-items:end}</style></head><body><main>
<h1>Riverview number plates</h1><p>Our own letters, drawn to the old British plate sizes used in 1996: 79 mm tall, 57 mm wide, with 14 mm strokes. Not in the game yet.</p>
<h2>Letters and numbers</h2><div class="set"><canvas id="az" role="img" aria-label="The letters A to Z and numbers 0 to 9"></canvas></div>
<h2>Sample plates</h2><p>White on the front, yellow on the back. The first two are the plate from your bus photo; the rest are made up.</p><div class="row" id="pl"></div>
<h2>From further away</h2><p>The same plate at smaller sizes, as you would see it down the street.</p><div class="small" id="sm"></div></main><script>
${lib}
const cv=(w,h,s,f,label)=>{const c=document.createElement('canvas');c.width=w*s;c.height=h*s;const g=c.getContext('2d');g.scale(s,s);f(g);if(label){c.setAttribute('role','img');c.setAttribute('aria-label',label)}return c};
{const rows=['ABCDEFGHI','JKLMNOPQR','STUVWXYZ','0123456789'],W=10*57+9*20,c=document.getElementById('az');c.width=W*2;c.height=(4*79+3*30)*2;const g=c.getContext('2d');g.scale(2,2);g.fillStyle=g.strokeStyle='#121214';rows.forEach((r,j)=>[...r].forEach((ch,i)=>{g.save();g.translate(i*77+(PLATE.G[ch].w?21.5:0),j*109);PLATE.letter(g,ch);g.restore()}))}
for(const [t,b] of [['K305 FYG',0],['K305 FYG',1],['N482 RVC',0],['M76 BWX',1],['P219 HJT',0],['L853 DSA',1]])document.getElementById('pl').append(cv(520,111,2,g=>PLATE.draw(g,t,b),t));
for(const w of [200,120,80,50]){const c=cv(520,111,w*2/520,g=>PLATE.draw(g,'N482 RVC',1),'N482 RVC');c.style.width=w+'px';document.getElementById('sm').append(c)}
</script></body></html>`);
