// the warehouse in Bexmoor Works you can go into: TOWN=1 shootrv.mjs shed-look
import fs from 'node:fs';
export default async ({ ev, frames, want }) => {
  await ev(`(()=>{const r=riverview;if(!r.me.on)r.start();r.time(13);document.getElementById('toast').style.display='none';return 1})()`);
  console.log('SHED', await ev(`(()=>{const r=riverview,o=r.objs.find(o=>o.id==='warehouse@1002.9,740.7');return JSON.stringify({x:o.x,z:o.z,ry:o.ry,works:o.works,keys:Object.keys(o),solids:o.solids.map(b=>[b.x,b.z,b.w,b.d,b.h,b.y].map(v=>+(+v).toFixed(2)))})})()`));
  if (want.includes('shed-look')) { await ev(`(()=>{self.S=Object.assign(document.createElement('canvas'),{width:1600,height:900});return 1})()`); const ry = 1.249, X0 = 1002.9, Z0 = 740.7;
    for (const [k, [a, h]] of [[0, 9], [Math.PI, 9], [Math.PI / 2, 9], [.5, 45]].entries()) { const R = h > 20 ? 55 : 30, x = X0 + Math.sin(ry + a) * R, z = Z0 + Math.cos(ry + a) * R; await ev(`riverview.view(${x},${h},${z},${X0},3,${Z0});1`); await frames(14); await ev(`(()=>{const r=riverview;r.gl.render(r.scene,r.cam);const e=r.gl.domElement;S.getContext('2d').drawImage(e,0,0,e.width,e.height,${k % 2}*800,${k / 2 | 0}*450,800,450);return 1})()`); }
    fs.writeFileSync('dev/rv/shed-look.jpg', Buffer.from((await ev(`S.toDataURL('image/jpeg',.9)`)).split(',')[1], 'base64')); }
};
// shed-play: up to the shutter, in, round the room, and out again, with pictures
export const play = async ({ cmd, ev, frames, sleep }) => {
  const pic = async k => { await frames(8); await ev(`(()=>{self.S||=Object.assign(document.createElement('canvas'),{width:1600,height:1350});const r=riverview,e=r.gl.domElement;r.gl.render(r.scene,r.cam);S.getContext('2d').drawImage(e,0,0,e.width,e.height,${k % 2}*800,${k / 2 | 0}*450,800,450);return 1})()`); };
  const key = async (code, k) => { await cmd('Input.dispatchKeyEvent', { type: 'keyDown', code, key: k }); await sleep(60); await cmd('Input.dispatchKeyEvent', { type: 'keyUp', code, key: k }); await sleep(1100); };
  const st = async n => console.log(n, await ev(`(()=>{const r=riverview,m=r.me,p=r.room.on?null:r.homeAt(0,r.DOORAT.b);return JSON.stringify({home:r.HOME.id,in:r.room.on,room:r.roomO.visible,hint:hint.hidden?'':hint.textContent,y:+m.y.toFixed(2),fromDoor:p?+Math.hypot(m.x-p.x,m.z-p.z).toFixed(2):null})})()`));
  const put = (b, a = 0, third = true) => ev(`(async()=>{const r=riverview,m=r.me,h=r.HOMES.find(h=>h.shed),q=r.homeAt(${a},0,0,h),p=r.homeAt(${a},h.b+${b},0,h);r.person(${third});Object.assign(m,{x:p.x,y:0,z:p.z,yaw:Math.atan2(p.x-q.x,p.z-q.z),pitch:-.05,vx:0,vy:0,vz:0,fly:false,face:Math.atan2(q.x-p.x,q.z-p.z)});return 1})()`);
  await ev('document.exitPointerLock?.();1'); await put(9); await sleep(600); await st('9 m away'); await pic(0); await ev('riverview.time(22);1'); await sleep(400); await pic(1); await ev('riverview.time(13);1');
  await put(1.6); await sleep(500); await st('at the shutter'); await key('KeyE', 'e'); await st('gone in'); await pic(2); await ev('riverview.me.yaw+=Math.PI;riverview.person(false);1'); await sleep(300); await pic(3);
  console.log('walls hold', await ev(`(()=>{const r=riverview,m=r.me,o=[],d=r.gl.render;r.gl.render=()=>{};for(let k=0;k<8;k++){m.yaw=k*Math.PI/4;r.keys.KeyW=r.keys.ShiftLeft=true;for(let i=0;i<150;i++)r.tick(1/60);r.keys.KeyW=r.keys.ShiftLeft=false;o.push(r.room.on&&m.y>399.9&&m.y<413)}r.gl.render=d;return JSON.stringify(o)})()`));
  await ev(`(()=>{const r=riverview,m=r.me,h=r.HOMES.find(h=>h.shed);Object.assign(m,r.depotAt(2.6,1.2));m.yaw=h.ry+Math.PI;m.vx=m.vz=0;return 1})()`); await sleep(400); await st('by the shutter inside'); await key('KeyE', 'e'); await st('out again');
  await put(1.4, 9); await sleep(900); await st('along the back wall, no prompt'); await put(1.6); await sleep(900); await st('back at the shutter'); await ev(`(()=>{const o=riverview.HOME;o.t.y=1;riverview.ed.apply(o);return 1})()`); await sleep(500); console.log('if lifted, the way in follows', await ev('JSON.stringify([riverview.homeAt(0,0).y,riverview.HOMES.find(h=>h.shed).glow[0].matrix.elements[13]])')); await ev(`(()=>{const o=riverview.HOME;o.t.y=0;riverview.ed.apply(o);return 1})()`);
  await ev(`riverview.view(${1002.9}+Math.sin(1.249)*24,5,740.7+Math.cos(1.249)*24,1002.9,3,740.7);1`); await pic(4);
  fs.writeFileSync('dev/rv/shed-play.jpg', Buffer.from((await ev(`S.toDataURL('image/jpeg',.9)`)).split(',')[1], 'base64'));
};
