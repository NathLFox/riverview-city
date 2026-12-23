// your arrow follows you, not the camera: shootrv.mjs myarrow
export default async ({ ev, snap, frames }) => {
  console.log('arrow', await ev(`(async()=>{const r=riverview,m=r.me,P2=Math.PI,w=ms=>new Promise(f=>setTimeout(f,ms)),out={};const spy=(id,draw)=>{const g=document.getElementById(id).getContext('2d'),o=g.rotate;let a=null;g.rotate=function(v){a=v;return o.call(this,v)};draw();delete g.rotate;return a},n=a=>+(((a*180/P2)%360+360)%360).toFixed(0),mini=()=>n(spy('mc',r.mini)),v=ry=>n(Math.atan2(Math.cos(ry),Math.sin(ry))),f=a=>n(Math.atan2(Math.sin(a),-Math.cos(a)));
    r.person(true);m.face=P2;await w(100);const cam=[];for(const y of [0,1.5,3]){m.yaw=y;await w(120);cam.push(mini())}out.standing={cameraTurned:cam,youFace:f(m.face)};
    m.yaw=0;r.keys.KeyD=true;await w(900);out.walkingRight={arrow:mini(),moving:f(Math.atan2(m.vx,m.vz)),camera:n(-m.yaw)};r.keys.KeyD=false;await w(300);
    r.person(false);m.yaw=1;await w(120);out.firstPerson={arrow:mini(),looking:n(-m.yaw)};r.person(true);
    const q=r.LAP[10],V=r.makeRide(0,'#c3121c',q.x,q.z,Math.atan2(-q.fz,q.fx));m.car=V;r.upright(V);m.x=V.x;m.z=V.z;const c2=[];for(const y of [0,2,4]){m.looked=1e9;m.yaw=y;await w(120);c2.push(mini())}out.driving={cameraTurned:c2,carFaces:v(V.ry)};self.V=V;
    document.getElementById('bmap').click();await w(200);const big=[];{const g=document.getElementById('whoc').getContext('2d'),o=g.rotate;g.rotate=function(v){big.push(n(v));return o.call(this,v)};await w(300);delete g.rotate}out.bigMap=big.at(-1);document.getElementById('mapx').click();return JSON.stringify(out,null,1)})()`));
  await ev("riverview.me.yaw=V.ry+1.2;riverview.me.looked=1e9"); await frames(15); await snap('arrow-drive');
};
