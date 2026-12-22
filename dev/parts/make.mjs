// assembles riverview-city/city.js once from the new sections plus the pieces shared with Larkhaven
import fs from 'node:fs'; import path from 'node:path';
const here = import.meta.dirname, L = 'C:/Users/NathL/larkhaven-city/', D = 'C:/Users/NathL/riverview-city/';
const src = fs.readFileSync(L + 'city.js', 'utf8'), part = f => fs.readFileSync(path.join(here, f), 'utf8');
const cut = (a, b) => { const i = src.indexOf(a), j = src.indexOf(b, i + 1); if (i < 0 || j < 0) throw Error('missing ' + a + ' / ' + b); return src.slice(i, j); };
const rep = (s, list) => { for (const [a, b] of list) { const n = s.split(a).length - 1; if (n !== 1) throw Error(n + ' matches: ' + a.slice(0, 80)); s = s.replace(a, () => b); } return s; };
let head = rep(src.slice(0, src.indexOf('// ---------- city plan')), [['.15, 3200)', '.15, 5200)'], ['FogExp2(0xffffff, .00105)', 'FogExp2(0xffffff, .00085)']]);
let facade = rep(cut('// building material', 'inst(gable, propMat, roofs)'), [
  ["g.setAttribute('iS', new T.InstancedBufferAttribute(new Float32Array(bl.flatMap(b => b.s)), 3));\n", '\n'],
  ['inst(g, m, bl);', 'chunk(g, m, bl, { cell: 260, attr: true });'],
  ['flat varying vec3 vD,vI,vNn;`)', 'flat varying vec3 vD,vI,vNn,vNw;`)'], ['vNn=normal;', 'vNn=normal; vNw=normalize(mat3(instanceMatrix)*(normal/(vD*vD)));'],
  ['flat varying vec3 vD,vI,vNn; uniform', 'flat varying vec3 vD,vI,vNn,vNw; uniform'],
  ['st==2?2.66:4.4,fh=st==2?3.3:3.6;', 'st==2?2.66:st==7?2.2:st==6?6.:4.4,fh=st==2?2.8:st==7?2.7:st==6?99.:3.6,G=st==7?3.5:4.9;'],
  ['st==2?vec2(.42,.55):', 'st==2?vec2(.42,.5):st==7?vec2(.46,.46):st==6?vec2(.7,.13):'],
  ['bool shop=st!=2&&vI.z<.5&&vP.y<4.9; float g0=(st!=2&&vI.z<.5)?4.9:0.;', 'bool shop=st!=2&&vI.z<.5&&vP.y<G; float g0=(st!=2&&vI.z<.5)?G:0.;'],
  ['float top=vD.y-1.-g0;', 'float top=vD.y-(st==2||st==7?.3:1.)-g0;'], ['if(!shop&&v>vD.y-1.)', 'if(!shop&&v>vD.y-(st==2||st==7?.3:1.))'],
  ['c=vec2(u/L*n,v/4.9)', 'c=vec2(u/L*n,v/G)'], ['(shop?4.9:fh)', '(shop?G:fh)'],
  ['} else if(st==5)', `} else if(st==7&&!shop){ // dark timber frame on plaster
    float bm=max(step(abs(f.x-.5),.0)+step(.455,abs(f.x-.5)),step(.44,abs(f.y-.5))); float dg=step(abs(abs(f.x-.5)*1.1-abs(f.y-.5)),.035)*step(.62,h1(id+face))*(1.-w); wall=mix(wall,vec3(.085,.055,.04),max(bm,dg)*(1.-far*.75)); if(dg>.5&&h1(id+face)>.62)w*=.2;
  } else if(st==6){ // corrugated sheet and roller doors
    float rb=fract(u*1.6); wall*=1.-.2*smoothstep(.55,.9,rb)*(1.-smoothstep(.3,.8,fwidth(u)*1.6)); float dm=step(abs(f.x-.5),.34)*step(v,4.2)*step(.5,h1(id+face+1.3))*step(vD.x*.0+.5,abs(vNn.z)); wall=mix(wall,mix(vec3(.16,.2,.26),vec3(.3,.1,.08),step(.5,h1(id+9.)))*(.8+.2*step(.5,fract(v*2.5))),dm); wall*=mix(vec3(.72,.68,.62),vec3(1.),smoothstep(0.,1.2,v)); if(v<4.4)w=0.;
  } else if(st==5)`],
  ['Rf=reflect(V,vNn); float fr=pow(1.-abs(dot(V,vNn)),3.);', 'Rf=reflect(V,vNw); float fr=pow(1.-abs(dot(V,vNw)),3.);'],
  ['mod(id.x,3.)==1.', '(vNn.z>.5||vNn.z<-.5)&&mod(id.x,3.)==1.'], ['(st==2?.45:.56)', '(st==2||st==7?.42:st==6?.7:.56)'], ['float G=', 'float G=']].filter(r => r[0] !== r[1]));
const draw = cut('const drawClock', '\n// ---------- railings');
const glow = cut('let glowM; {', '// ---------- sky, water');
let sky = rep(cut('// ---------- sky, water, hills', '// sailing boats').replace(/\{ \/\/ far shore[\s\S]*$/, ''), [['SphereGeometry(2600, 32, 20)', 'SphereGeometry(4400, 32, 20)'], ['sky.renderOrder = -1', 'sky.renderOrder = -100'], ['exp(-D*D*.00000085)', 'exp(-D*D*.0000006)']]);
sky = sky.replace(/\{ const w = new T\.Mesh\(new T\.RingGeometry[\s\S]*$/, '') + `{
  const w = new T.Mesh(new T.PlaneGeometry(9000, 9000).rotateX(-PI / 2), waterM); w.position.y = -3; w.renderOrder = -50; scene.add(w);
  const pondM = waterM.clone(); pondM.uniforms = skyU; pondM.depthFunc = T.AlwaysDepth; const b = new Batch(); lakes.forEach(l => polyFlat(b, l)); const p = new T.Mesh(b.build(), pondM); p.renderOrder = -24.5; scene.add(p);
  disc(yard, X(636), Z(146), 11, '#8fbf5a', 6); // the island in the park lake
  const h = new Batch(), n = 170, hy = k => Math.min(1, Math.abs((k / n * 360 - 319.5 + 540) % 360 - 180) < 30 ? 0 : (Math.abs((k / n * 360 - 319.5 + 540) % 360 - 180) - 29) / 34) * (60 + 90 * Math.pow(Math.abs(Math.sin(k * .21) * Math.cos(k * .083 + 1)), 1.2) + 20 * Math.sin(k * 1.7)), pt = (k, r, y) => { const a = (k % n) / n * PI * 2; return new V3(Math.cos(a) * r, y, Math.sin(a) * r); };
  for (let k = 0; k < n; k++) { const deg = k / n * 360; if (deg > 290 && deg < 349) continue; for (const [r0, y0, r1, y1, c] of [[2150, 0, 2500, .45, '#6d8a52'], [2500, .45, 2950, 1, '#5b7a55']]) { const a = pt(k, r0, -5 + hy(k % n) * y0), e = pt(k + 1, r0, -5 + hy((k + 1) % n) * y0), f = pt(k, r1, hy(k % n) * y1), q = pt(k + 1, r1, hy((k + 1) % n) * y1), g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute([a, f, e, e, f, q].flatMap(v => v.toArray()), 3)); g.computeVertexNormals(); h.geo(g, null, c); } }
  add(h.build(), propMat, false, false);
}
`;
let time = rep(cut('// ---------- time of day', '// ---------- player'), [['let hour = 17.5', 'let hour = 15.4'], [' wheelM.emissiveIntensity = n * .22;', ''], ['neonM.color.setScalar(lerp(.75, 1.7, n)); postM.color.setScalar(lerp(.7, 1.1, n)); bulbM.color.setScalar(lerp(.8, 2, n)); ', ''], ["'#ffb05a').multiplyScalar(n * .55)", "'#ffa245').multiplyScalar(n * .55)"]]);
const sound = cut('// ---------- sound', '// ---------- map');
let input = rep(cut('// ---------- input', '// ---------- main loop'), [['Welcome to Larkhaven', 'Welcome to Riverview'], ["const fly = () => { if (me.ride) return; ", 'const fly = () => { ']]);
let town = part('town.js').replace('//FACADE', () => facade).replace('//DRAWCLOCK', () => draw);
// the yard layer is built after the island is added
town = rep(town, [[' layer(yard, paving, -24);', '']]);
const street = part('street.js').replace('//GLOWS', () => glow), life = part('life.js').replace('//TIME', () => time).replace('//SOUND', () => sound).replace('//INPUT', () => input);
head = rep(head, [["if (!self.THREE)", "if (!self.THREE || typeof RV === 'undefined' || typeof roadGraph === 'undefined')"]]);
fs.writeFileSync(D + 'city.js', head + part('land.js') + '\n' + town + '\n' + street + '\n' + sky + 'layer(yard, grassT, -24);\n\n' + life);
console.log('city.js', fs.statSync(D + 'city.js').size);
// page
let h = fs.readFileSync(L + 'index.html', 'utf8');
h = rep(h, [['<title>Larkhaven city walk</title>', '<title>Riverview City 1996</title>'],
  [h.match(/<meta name="claude:search" content="[^"]*">/)[0], '<meta name="claude:search" content="Riverview City, a first-person 3D British city set in 1996 that you walk around in the browser, an open-world walking simulator built from a top-down map. Explore the City Centre, Old Town, docks, industrial estate, parks and suburbs along a winding river, with left-hand traffic, red buses, trains on viaducts, pedestrians and day and night. Includes a clickable map, a lift up Civic Tower, flying, and touch controls.">'],
  ['family=Overpass:wght@400;600;800', 'family=Barlow+Condensed:ital,wght@0,600;0,700;0,800;1,600&family=Barlow:wght@400;600'], ['--blue:#0b3a86;--ink:#0d1b33;--red:#d3222a;--plate:#fffdf8', '--blue:#17191d;--ink:#f3f1ea;--red:#c9222a;--plate:#17191d;--edge:#f3f1ea'],
  ['font:16px/1.5 Overpass,', 'font:16px/1.5 Barlow,'], ['button{font:600 16px/1 Overpass,"Segoe UI"', 'button{font:600 18px/1 "Barlow Condensed","Arial Narrow"'], ['min-height:44px;padding:4px 18px 0;', 'min-height:44px;padding:0 18px;'], ['button:hover{background:#124ba8}', 'button:hover{background:#3a3e46}'],
  ['inset 0 0 0 3px var(--plate),inset 0 0 0 5px var(--blue),0 6px 24px #0006}\n#intro', 'inset 0 0 0 4px var(--plate),inset 0 0 0 6px var(--edge),0 6px 24px #0008}\n#intro'],
  ['color:var(--blue);font-weight:800;letter-spacing:-.02em}', 'font-family:"Barlow Condensed","Arial Narrow",Arial,sans-serif;font-weight:800;text-align:center}\nh1 i{display:flex;align-items:center;gap:12px;font-size:.62em}h1 i::before,h1 i::after{content:"";flex:1;height:4px;background:var(--red)}\n#sub{text-align:center;font:italic 600 19px/1.2 "Barlow Condensed","Arial Narrow",Arial,sans-serif}'],
  ['dt{font-weight:800;color:var(--blue)}', 'dt{font-weight:600;color:#fff}dd{color:#d2d0c8}'], ['#clock b{font-size:20px;font-variant-numeric:tabular-nums;min-width:56px;color:var(--blue)}', '#clock b{font:700 24px/1 "Barlow Condensed","Arial Narrow",Arial;font-variant-numeric:tabular-nums;min-width:56px}'],
  ['0 0 0 3px var(--plate),0 0 0 5px var(--blue),0 6px 24px #0006}\n#mini canvas', '0 0 0 3px var(--plate),0 0 0 5px var(--edge),0 6px 24px #0008}\n#mini canvas'], ['font-weight:800;font-size:24px;line-height:1.15;', 'font:700 30px/1.1 "Barlow Condensed","Arial Narrow",Arial;'],
  ['width:min(92vw,calc(100vh - 110px),760px);aspect-ratio:1;', 'width:min(94vw,calc((100vh - 110px)*1.309),1180px);aspect-ratio:1335/1020;'], ['padding:3px 10px 0;font-size:14px;min-height:34px;', 'padding:0 10px;font-size:17px;min-height:34px;'],
  ['#mapbox button{font-size:13px;padding-inline:7px}', '#mapbox button{font-size:12px;padding-inline:5px;min-height:28px}'], ['background:#e9a878', 'background:#7d8f9c'],
  ['3D view of Larkhaven', '3D view of Riverview City'], ['<h1>Larkhaven</h1>', '<h1>RIVERVIEW<i>CITY</i></h1>\n<p id="sub">A great British city • 1996</p>'],
  ['A harbour city on its own island. Wander the streets, take the lift up Meridian Tower, or ride the big wheel at the end of the pier.', 'Follow the river from the docks to the suburbs. Take the lift up Civic Tower for the view, or catch the metro across town.'],
  ['<dt>E</dt><dd>Use a lift or the wheel</dd>', '<dt>E</dt><dd>Use the lift or metro</dd>'], ['<b id="ct">17:30</b>', '<b id="ct">15:24</b>'], ['value="17.5"', 'value="15.4"'], ['<script src="city.js"></script>', '<script src="map.js"></script>\n<script src="graph.js"></script>\n<script src="city.js"></script>']]);
fs.writeFileSync(D + 'index.html', h);
