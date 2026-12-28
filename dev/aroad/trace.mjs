// reads the coloured lines off the user's sketch, in map numbers (same as map.js)
import fs from 'node:fs'; import zlib from 'node:zlib';
const b=fs.readFileSync('dev/aroad/Riverview_NewARoad.png'); let p=8,W,H,ct,id=[]; while(p<b.length){const l=b.readUInt32BE(p),t=b.toString('latin1',p+4,p+8);if(t==='IHDR'){W=b.readUInt32BE(p+8);H=b.readUInt32BE(p+12);ct=b[p+17];}if(t==='IDAT')id.push(b.subarray(p+8,p+8+l));p+=12+l;}
const n=ct===6?4:3,r=zlib.inflateSync(Buffer.concat(id)),S=W*n,o=Buffer.alloc(S*H);for(let y=0;y<H;y++){const f=r[y*(S+1)];for(let x=0;x<S;x++){const v=r[y*(S+1)+1+x],a=x>=n?o[y*S+x-n]:0,u=y?o[(y-1)*S+x]:0,c=x>=n&&y?o[(y-1)*S+x-n]:0;let q=0;if(f===1)q=a;else if(f===2)q=u;else if(f===3)q=(a+u)>>1;else if(f===4){const P=a+u-c,A=Math.abs(P-a),B=Math.abs(P-u),C=Math.abs(P-c);q=A<=B&&A<=C?a:B<=C?u:c;}o[y*S+x]=v+q&255;}}
const px=(x,y)=>[o[(y*W+x)*n],o[(y*W+x)*n+1],o[(y*W+x)*n+2]],M=(x,y)=>[(x-41.4)/1.327,(y+109)/1.3276].map(v=>+v.toFixed(1));
const is={blue:(r,g,b)=>b>200&&r<60&&g<60,red:(r,g,b)=>r>235&&g<40&&b<40,pink:(r,g,b)=>r>225&&b>200&&g<150&&g>80,black:(r,g,b)=>r<6&&g<6&&b<6};
console.log(W,H,ct);const at={};for(const k in is){at[k]=[];for(let y=5;y<H;y++)for(let x=0;x<W;x++)if(is[k](...px(x,y)))at[k].push([x,y]);console.log(k,at[k].length)}
// blobs of pink
const seen=new Set();for(const [x,y] of at.pink){const k=x+','+y;if(seen.has(k))continue;const q=[[x,y]],l=[];seen.add(k);while(q.length){const c=q.pop();l.push(c);for(const e of at.pink)if(Math.abs(e[0]-c[0])<3&&Math.abs(e[1]-c[1])<3&&!seen.has(e+'')){seen.add(e+'');q.push(e)}}if(l.length>12)console.log('pink',l.length,...M(l.reduce((a,c)=>a+c[0],0)/l.length,l.reduce((a,c)=>a+c[1],0)/l.length))}
const col=(k,s,x0,x1)=>{for(let x=x0;x<=x1;x+=s){const l=at[k].filter(c=>c[0]===x).map(c=>c[1]);const g=[];for(const y of l){const e=g[g.length-1];if(e&&y-e[1]<2)e[1]=y;else g.push([y,y])}if(g.length)console.log(k,x,M(x,0)[0],'|',g.map(([a,b])=>M(0,(a+b)/2)[1]).join(' '))}};
col('blue',40,24,1919);col('blue',10,60,240);col('blue',10,1010,1190);col('red',12,100,345);col('red',10,1060,1190);col('black',60,1236,1750);
