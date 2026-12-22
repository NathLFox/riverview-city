import fs from 'node:fs'; const f='C:/Users/NathL/larkhaven-city/city.js'; let s=fs.readFileSync(f,'utf8');
const r=(a,b)=>{const n=s.split(a).length-1; if(n!==1) throw Error(n+' matches: '+a.slice(0,70)); s=s.replace(a,()=>b)};
// steady per-window randomness
r('attribute vec3 iS; varying vec3 vP,vD,vW,vI,vNn;','attribute vec3 iS; varying vec3 vP,vW; flat varying vec3 vD,vI,vNn;');
r('varying vec3 vP,vD,vW,vI,vNn; uniform float uN;','varying vec3 vP,vW; flat varying vec3 vD,vI,vNn; uniform float uN;');
r('float face=dot(vNn,vec3(1.,0.,2.))*7.;','float face=floor(dot(vNn,vec3(1.,0.,2.))*7.+.5);');
// whole floors only
r('float n=max(1.,floor(L/cw+.5)); vec2 c=','float top=vD.y-1.-g0; fh=top/max(1.,floor(top/fh+.25)); float n=max(1.,floor(L/cw+.5)); vec2 c=');
// warmer light indoors, shelves in shop windows
r('if(shop)warm=vec3(1.,.74,.42);','warm=mix(warm,warm*warm,.5); if(shop)warm=mix(vec3(1.,.6,.25),vec3(1.,.78,.5),step(.5,r));');
r('if(shop)inside=.55+.45*step(.35,h1(floor(vec2(u*2.,v*2.5))))*(1.-far);','if(shop)inside=mix(smoothstep(0.,4.,v)*.75+.25,.6,far)*(1.-.5*step(.45,h1(floor(vec2(u*2.6,v*1.6))+face))*step(v,2.1)*step(.12,fract(v*1.6))*(1.-far));');
r('inside*(shop?1.25:.95)','inside*(shop?.85:.62)');
r('wall=mix(wall,.5+.5*cos(vI.y+vec3(0.,2.,4.))*.8,dm*.7)','wall=mix(wall,.22+.2*cos(vI.y+vec3(0.,1.4,2.6)),dm*.9)');
r('c+=st*uN*smoothstep(.02,.3,y)*.8;','c+=st*smoothstep(.65,1.,uN)*smoothstep(.02,.3,y)*.8;');
// brighter shade and nights
r('hemi.intensity = lerp(1.75, 1.5, n);','hemi.color.lerp(C("#5a6fae"), n * .75); hemi.groundColor.lerp(C("#4a4458"), n * .8); hemi.intensity = lerp(2.5, 2.3, n); wheelM.emissiveIntensity = n * .22;');
r("U.hor.value).multiplyScalar(.55)","U.hor.value).multiplyScalar(.7)");
r(".55 * smooth(-.02, -.2, e)",".9 * smooth(-.02, -.2, e)");
// glass rail on the deck
r("S.box(x + s * 12.2, 178, z, .12, 1.15, 24.4, '#cfe6ee'); S.box(x, 178, z + s * 12.2, 24.4, 1.15, .12, '#cfe6ee');","for (const [a, b, w, d] of [[s * 12.2, 0, .08, 24.4], [0, s * 12.2, 24.4, .08]]) { glass.box(x + a, 178, z + b, w, 1.1, d, '#cfe6ee'); S.box(x + a, 179.1, z + b, w + .04, .07, d + .04, '#e6dfd0'); }");
r('const bl = [], glows','const glass = new Batch(), bl = [], glows');
r('add(S.build(), propMat);',"add(S.build(), propMat); add(glass.build(), lam({ transparent: true, opacity: .22, depthWrite: false }), false, false);");
r('me.x = 0; me.z = 9.5; me.y = 178;','me.x = 0; me.z = 11.4; me.y = 178;');
// bridge line, wheel lights, opening camera
r('S.quad(new V3(a + 1, y0 + .04, BR.z + .12)','S.quad(new V3(a + 1, y0 + .05 + (y1 - y0) / dx, BR.z + .12)');
r("const bulbM =","const wheelM = lam({ side: T.DoubleSide, emissive: 0xffd9a8, emissiveIntensity: 0 });\nconst bulbM =");
r('new T.Mesh(b.build(), propMat); m.castShadow','new T.Mesh(b.build(), wheelM); m.castShadow');
r('new T.IcosahedronGeometry(.2, 0), mat4(Math.cos(t)','new T.IcosahedronGeometry(.32, 0), mat4(Math.cos(t)');
r('Math.sin(a) * 560 - 60, 74, Math.cos(a) * 600','Math.sin(a) * 440 - 30, 84, Math.cos(a) * 500');
fs.writeFileSync(f,s);
let h=fs.readFileSync('shoot.mjs','utf8');
h=h.replace("['2-downtown', 45.5, .15, 62","['2-downtown', 44.5, .15, 58").replace("['6-deck', 0, 178, 11.2, 3.3, -.15, 18.3]","['6-deck', 0, 178, 11.6, 3.3, -.35, 17.6]").replace("['4-terrace', -206, .15, -243, -1.2, .05, 9]","['4-terrace', -206, .15, -243, -1.2, .05, 19.5]");
h=h.replace("  // behaviour checks", `  await at(36,.15,478,3.14,0,19.2); await ev('larkhaven.use()'); await sleep(900); await ev("for(let i=0;i<1500;i++){larkhaven.me.yaw=0;larkhaven.tick(1/30)}larkhaven.time(19.2)"); await frames(5); await snap('11-ride'); console.log('ride', await ev('larkhaven.me.ride+" y="+larkhaven.me.y.toFixed(1)')); await ev('larkhaven.use()'); await sleep(900);
  await ev("document.getElementById('bmap').click()"); await frames(3); await snap('12-map'); await ev("[...document.querySelectorAll('#mapbox button')][3].click()"); await sleep(900); console.log('travel', await ev('[larkhaven.me.x,larkhaven.me.z]+""'));
  await cmd('Emulation.setDeviceMetricsOverride',{width:390,height:780,deviceScaleFactor:2,mobile:true}); await ev("dispatchEvent(new Event('resize'));document.getElementById('touch').hidden=false;1"); await frames(20); await snap('13-phone'); await ev("document.getElementById('hud').hidden=true;document.getElementById('intro').hidden=false;1"); await frames(3); await snap('14-phone-intro'); console.log('overflow', await ev('document.documentElement.scrollWidth'));
  // behaviour checks`);
fs.writeFileSync('shoot.mjs',h);
