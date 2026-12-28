// ---------- wet ground: rain darkens the roads and pavements, and puddles in the dips mirror the sky and the street lamps. weather.js works the two numbers ----------
const wetU = { value: 0 }, rainU = { value: 0 }; // how wet the ground is, how hard it is raining; both 0 to 1
const wetten = (m, soft) => { // soft: grass, gravel and mud only darken
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, { uWet: wetU, uRain: rainU, uT: U.time, uTop: U.top, uHor: U.hor });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWetP;').replace('#include <project_vertex>', '#include <project_vertex>\nvWetP=(modelMatrix*vec4(transformed,1.)).xyz;');
    if (!s.fragmentShader.includes('#include <opaque_fragment>')) console.warn('wet ground: shader changed');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
varying vec3 vWetP; uniform float uWet,uRain,uT; uniform vec3 uTop,uHor;
float wh(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float wn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(wh(i),wh(i+vec2(1,0)),f.x),mix(wh(i+vec2(0,1)),wh(i+vec2(1,1)),f.x),f.y);}`)
    .replace('#include <opaque_fragment>', soft ? 'outgoingLight*=1.-.28*uWet;\n#include <opaque_fragment>' : `if(uWet>.001){
  vec3 V=vWetP-cameraPosition; float D=length(V); V/=D; vec2 p=vWetP.xz;
  float pud=smoothstep(.8-.2*uWet,.86-.2*uWet,wn(p*.21)*.62+wn(p*.83)*.38)*uWet; vec2 tilt=(vec2(wn(p*7.),wn(p*7.+31.))-.5)*.1*(1.-pud)*exp(-D*.05);
  if(uRain>.01&&pud>.01&&D<26.){ for(int k=0;k<2;k++){ vec2 q=p*(2.6+float(k)*1.3)+float(k)*5.3,c=floor(q); float a=uT*1.5+wh(c)*9.,t=fract(a),r0=wh(c+floor(a)*.37); vec2 o=fract(q)-.5-(vec2(r0,wh(c+r0*7.))-.5)*.45; float d=length(o),w=d-t*.42; tilt+=o/max(d,.02)*sin(w*60.)*smoothstep(.09,0.,abs(w))*(1.-t)*.22*uRain*(1.-D/26.); } }
  vec3 n=normalize(vec3(tilt.x,1.,tilt.y)),r=reflect(V,n); r.y=abs(r.y); float f=.02+.98*pow(1.-clamp(dot(-V,n),0.,1.),5.);
  outgoingLight*=mix(1.,.68,uWet)*(1.-.25*pud); outgoingLight=mix(outgoingLight,mix(uHor,uTop,smoothstep(0.,.6,r.y)),uWet*f*mix(.38,.85,pud));
  #if NUM_POINT_LIGHTS > 0
  vec3 rv=(viewMatrix*vec4(r,0.)).xyz; for(int i=0;i<NUM_POINT_LIGHTS;i++){ vec3 l=pointLights[i].position+vViewPosition; float ld=length(l); vec3 g=pointLights[i].color*vec3(1.,.78,.5)*pow(max(dot(rv,l/ld),0.),mix(38.,260.,pud))*(.03+f)*mix(.25,.8,pud)*uWet*smoothstep(32.,14.,ld); outgoingLight+=g/(1.+max(g.r,max(g.g,g.b))*1.1); }
  #endif
}
#include <opaque_fragment>`);
  }; m.customProgramCacheKey = () => soft ? 'damp' : 'wet'; return m;
};
