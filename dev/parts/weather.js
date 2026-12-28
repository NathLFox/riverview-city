// ---------- the weather: clear, a grey British overcast, or rain, picked in the options. Everything fades: wx.grey is how clouded over it is, wx.rain how hard it's raining, wx.wet how wet the ground is, each 0 to 1 ----------
const WX = { fade: 5, sun: .1, haze: 1.9, shine: .5, light: 2.6, drab: .3, dark: .24, murk: 1.5, // seconds to cloud over; how much direct sun is left; how much thicker the haze is; how much of the paint's shine is left; brightness of the light from the sky; how much colour goes out of everything; how much darker it is in the rain; and how much more haze
  top: '#7d858d', hor: '#a9afb4', nightTop: '#0b0c12', nightHor: '#2b231f', above: '#d6dfe7', below: '#858a8f' }; // the cloud overhead and at the horizon, by day and by night (street lamps light it from below); the light it gives from above, and off the ground
const SKIES = ['Clear', 'Overcast', 'Rain'], wx = { kind: 0, grey: 0, rain: 0, wet: 0, u: { value: 0 } }, wxKind = () => net.guest ? net.sky || 0 : wx.kind;
const wxUI = () => { const k = wxKind(); $('wxp').textContent = SKIES[k]; SKIES.forEach((_, i) => { const b = $('bwx' + i); b.setAttribute('aria-pressed', i === k); b.disabled = net.guest; }); };
const wxTick = dt => {
  const k = wxKind(), to = (v, t, s) => t > v ? Math.min(t, v + dt / s) : Math.max(t, v - dt / s); wx.grey = to(wx.grey, k || wx.rain > .3 ? 1 : 0, WX.fade); // the cloud comes first and goes last
  wx.rain = to(wx.rain, k === 2 && wx.grey > .6 ? 1 : 0, 4); wx.wet = wx.rain > .3 ? to(wx.wet, 1, RAIN.soak) : k === 2 ? wx.wet : to(wx.wet, 0, RAIN.dry); wx.u.value = smooth(0, 1, wx.grey); rainU.value = wx.rain; wetU.value = wx.wet;
};
const wxNow = k => { wx.kind = k; wx.grey = k ? 1 : 0; wx.rain = wx.wet = k === 2 ? 1 : 0; wxUI(); }; // straight there, for tests
const wxLight = (e, n) => { // after the clear day's light has been worked out. e: how high the sun is; n: how much it is night
  const g = wx.u.value; scene.fog.density = .00085 * (lerp(1, WX.haze, g) + WX.murk * wx.rain); if (!g) return; const day = smooth(-.14, .4, e), mix = (a, b, to) => to.copy(C(a)).lerp(C(b), day);
  U.top.value.lerp(mix(WX.nightTop, WX.top, wxA), g); U.hor.value.lerp(mix(WX.nightHor, WX.hor, wxA), g); U.sunCol.value.multiplyScalar(1 - .97 * g); { const q = 1 - WX.dark * wx.rain * day; U.top.value.multiplyScalar(q); U.hor.value.multiplyScalar(q); } scene.fog.color.copy(U.hor.value);
  sun.intensity *= lerp(1, WX.sun, g); hemi.color.lerp(mix('#4a5272', WX.above, wxA), g); hemi.groundColor.lerp(mix('#4a4040', WX.below, wxA), g); hemi.intensity = lerp(hemi.intensity, lerp(2.3, WX.light, day) * (1 - WX.dark * wx.rain * day), g);
  const s = lerp(1, WX.shine, g * (1 - n)); glossM.reflectivity *= s; carM.reflectivity *= s;
}, wxA = new T.Color();
{ const c = T.ShaderChunk.fog_fragment, a = '#ifdef USE_FOG'; if (!c.includes(a) || !c.includes('fogDensity')) console.warn('drab weather: fog shader changed'); else T.ShaderChunk.fog_fragment = c.replace(a, a + '\n{ float drab = clamp((fogDensity / .00085 - 1.) / ' + (WX.haze - 1).toFixed(3) + ', 0., 1.) * ' + WX.drab.toFixed(3) + '; gl_FragColor.rgb = mix(gl_FragColor.rgb, vec3(dot(gl_FragColor.rgb, vec3(.299, .587, .114))), drab); }'); } // every surface already knows how thick the haze is, so it can tell how grey the day is from that
