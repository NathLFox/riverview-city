// other players on the zoomed big map: shootrv.mjs bigwho
export default async ({ ev, snap, sleep }) => {
  await ev("(()=>{const r=riverview,m=r.me;r.net.role='host';const a=r.join({name:'Sam',x:m.x+60,z:m.z+30}),b=r.join({name:'Alex',x:m.x+900,z:m.z});document.getElementById('bmap').click();r.bigZoom(4);document.getElementById('mapme').click();return 1})()"); await sleep(900); await snap('bigwho');
};
