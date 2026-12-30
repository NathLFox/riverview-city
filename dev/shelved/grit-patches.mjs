// the grain of the road (grit.js): run by p36.mjs after the drivers being pulled out
import fs from 'node:fs';
export default fix => {
  fix("const wetU = { value: 0 }, rainU = { value: 0 };", fs.readFileSync('dev/parts/grit.js', 'utf8').replace(/\r\n/g, '\n') + "const wetU = { value: 0 }, rainU = { value: 0 };");
  fix("const wetten = (m, soft) => { // soft: grass, gravel and mud only darken\n", "const wetten = (m, soft) => { // soft: grass, gravel and mud only darken\n  const grit = soft ? 0 : gritOf(m);\n");
  fix("uTop: U.top, uHor: U.hor });\n    s.vertexShader", "uTop: U.top, uHor: U.hor }); if (grit) s.uniforms.uGrit = gritU;\n    s.vertexShader");
  fix("mix(wh(i+vec2(0,1)),wh(i+vec2(1,1)),f.x),f.y);}`)\n", "mix(wh(i+vec2(0,1)),wh(i+vec2(1,1)),f.x),f.y);}\nfloat puddle(vec2 p){return uWet>.001?smoothstep(.8-.2*uWet,.86-.2*uWet,wn(p*.21)*.62+wn(p*.83)*.38)*uWet:0.;}\n${grit ? gritHead : ''}`)\n    .replace('#include <normal_fragment_maps>', grit ? `#include <normal_fragment_maps>\nvec3 grit=gritAt(vWetP.xz); grit.xy*=${grit.toFixed(2)}*(1.-puddle(vWetP.xz)); normal=normalize(normal+(viewMatrix*vec4(grit.x,0.,grit.y,0.)).xyz); diffuseColor.rgb*=1.+${(GRIT.gap * grit).toFixed(3)}*(grit.z-.34);` : '#include <normal_fragment_maps>')\n");
  fix("float pud=smoothstep(.8-.2*uWet,.86-.2*uWet,wn(p*.21)*.62+wn(p*.83)*.38)*uWet;", "float pud=puddle(p);");
  fix("*.1*(1.-pud)*exp(-D*.05);\n", "*.1*(1.-pud)*exp(-D*.05);${grit ? 'tilt+=grit.xy*' + GRIT.wet.toFixed(2) + ';' : ''}\n");
  fix("m.customProgramCacheKey = () => soft ? 'damp' : 'wet'; return m;", "m.customProgramCacheKey = () => soft ? 'damp' : 'wet' + grit; return m;");
  // painted lines sit on the same stones
  fix("const layer = (b, map, order) => { const m = add(b.build(), wetten(lam({ map, depthFunc: T.AlwaysDepth }),", "const layer = (b, map, order, grit) => { const m = add(b.build(), wetten(lam({ map, depthFunc: T.AlwaysDepth, ...(grit && { userData: { grit } }) }),");
  fix("layer(mk0, null, -21.7);", "layer(mk0, null, -21.7, GRIT.line);"); fix("inHole(layer(mk, null, -20), 2);", "inHole(layer(mk, null, -20, GRIT.line), 2);");
  fix("lineM = wetten(lam({ side: T.DoubleSide,", "lineM = wetten(lam({ userData: { grit: GRIT.line }, side: T.DoubleSide,");
  fix("self.riverview = {", "self.riverview = { GRIT, gritT,");
};
