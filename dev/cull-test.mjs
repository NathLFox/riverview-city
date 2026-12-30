// what gets drawn and what it costs: [TOWN=1] shootrv.mjs cull
export default async ({ ev, sleep }) => {
  await ev(`(()=>{const r=riverview;r.time(13);self.fr=n=>new Promise(d=>{let i=0,t=performance.now();const f=()=>++i<n?requestAnimationFrame(f):d((performance.now()-t)/n);requestAnimationFrame(f)});
    self.info=()=>{const i=r.gl.info.render;return[i.calls,+(i.triangles/1e6).toFixed(2)]};self.scene=(()=>{let o=r.cam;while(o.parent)o=o.parent;if(!o.isScene)o=r.scene||r.hero.parent;while(o.parent)o=o.parent;return o})();return 1})()`);
  const spots = process.env.TOWN ? [['start street', 1610, 1300, 2], ['exchange', 1843, 1186, 2], ['ring road', 1625, 640, 2], ['village', 1130, 330, 2], ['up high', 1650, 1700, 160]] : [['start street', 766, 427, 2], ['centre', 590, 430, 2], ['up high', 700, 700, 160]];
  for (const [n, x, y, h] of spots) console.log(n, await ev(`(async()=>{const r=riverview,o={},go=a=>r.view(r.X(${x}),${h},r.Z(${y}),r.X(${x})+Math.cos(a)*90,${h}*.8,r.Z(${y})+Math.sin(a)*90);
    const c=[];for(let a=0;a<4;a++){go(a*Math.PI/2);await fr(12);const ms=+(await fr(30)).toFixed(1);c.push([...info(),ms])}o.fourWays=c;o.blocksOn=r.hoodS?r.hoodS.on+' of '+r.hoods.length:undefined;return JSON.stringify(o)})()`));
};
