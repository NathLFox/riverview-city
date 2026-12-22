// the real Space key and the phone button: jump normally, dodge in a fight; does the controls panel still fit
export default async ({ cmd, ev, sleep }) => {
  const st = () => ev("JSON.stringify({dodging:!!riverview.fi.slip,inAir:!riverview.me.ground,label:document.getElementById('jump').textContent})");
  await ev(`(()=>{const r=riverview,m=r.me;r.free();r.cars.length=0;r.person(true);Object.assign(m,{x:r.X(606),y:0,z:r.Z(428)+8.5,yaw:1.4,vx:0,vz:0,ground:true});self.mk=()=>{const p=r.peds.find(q=>!q.rag),f=m.yaw+Math.PI;Object.assign(p,{trail:undefined,x:m.x+Math.sin(f)*1.5,z:m.z+Math.cos(f)*1.5,y:0,foe:true,brave:true,downs:0,hp:3,hurt:null,fright:null,flee:0});p.br={m:null,t:0,st:1,stop:0,v:0,todo:0,stuck:0,open:0,dir:null,seen:0,next:1e9}}})()`); await sleep(400);
  const key = async t => cmd('Input.dispatchKeyEvent', { type: t, code: 'Space', key: ' ', windowsVirtualKeyCode: 32 });
  for (const w of ['alone', 'in a fight']) { if (w !== 'alone') await ev('mk();1'); await sleep(300); await key('keyDown'); await sleep(90); console.log('Space,', w, await st()); await key('keyUp'); await sleep(1200); await ev("document.getElementById('jump').onpointerdown();1"); await sleep(90); console.log('button,', w, await st()); await sleep(1200); }
};
