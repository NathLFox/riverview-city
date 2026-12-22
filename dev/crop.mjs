import { spawn } from 'node:child_process'; import fs from 'node:fs'; import path from 'node:path';
const out=import.meta.dirname, edge=spawn('C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',['--headless=new','--remote-debugging-port=9334','--user-data-dir='+path.join(out,'profc'+Date.now()),'--window-size=1440,1200','about:blank']);
const sleep=ms=>new Promise(r=>setTimeout(r,ms));let tabs;for(let i=0;i<60&&!tabs;i++){try{tabs=(await(await fetch('http://127.0.0.1:9334/json')).json()).filter(t=>t.type==='page')}catch{await sleep(200)}}
const ws=new WebSocket(tabs[0].webSocketDebuggerUrl);await new Promise(r=>ws.onopen=r);let id=0;const w={};ws.onmessage=m=>{const d=JSON.parse(m.data);if(d.id)w[d.id](d.result??d)};
const cmd=(method,params={})=>new Promise(r=>{w[++id]=r;ws.send(JSON.stringify({id,method,params}))});
await cmd('Page.enable');await cmd('Emulation.setDeviceMetricsOverride',{width:1410,height:1080,deviceScaleFactor:1,mobile:false});
const z=3,W=470,H=360,img=fs.readFileSync(path.join(out,'crops/map.png')).toString('base64');
let html=`<body style="margin:0;overflow:hidden"><div id=v style="position:absolute;transform-origin:0 0"><img src="data:image/png;base64,${img}"><svg width=1536 height=1024 style="position:absolute;left:0;top:0">`;
for(let x=0;x<1536;x+=50)for(let y=0;y<1024;y+=50)html+=`<path d="M${x-3} ${y}h6M${x} ${y-3}v6" stroke="#f0f" stroke-width=".9"/><text x=${x+1.5} y=${y-1.5} font-size=6 font-family=Arial font-weight=700 fill="#fff" stroke="#000" stroke-width=1.4 paint-order=stroke>${x},${y}</text>`;
const {frameTree}=await cmd('Page.getFrameTree');await cmd('Page.setDocumentContent',{frameId:frameTree.frame.id,html:html+'</svg></div>'});await sleep(500);
for(let r=0;r<3;r++)for(let c=0;c<3;c++){const x=[0,435,870][c],y=[0,335,664][r];await cmd('Runtime.evaluate',{expression:`v.style.transform='scale(${z}) translate(${-x}px,${-y}px)'`});const s=await cmd('Page.captureScreenshot',{format:'jpeg',quality:82});fs.writeFileSync(path.join(out,`crops/c${r}${c}.jpg`),Buffer.from(s.data,'base64'))}
await cmd('Browser.close');edge.kill();process.exit(0);
