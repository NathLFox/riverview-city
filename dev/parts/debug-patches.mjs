// debug mode (debug.js), both cities. Run by p36.mjs after gun-patches
import fs from 'node:fs';
export default fix => {
  fix("const ready = d => { if (d &&", fs.readFileSync('dev/parts/debug.js', 'utf8').replace(/\r\n/g, '\n') + "const ready = d => { if (d &&");
  fix("gl.render(scene, cam); lookDraw(dt); }", "dbgTick(dt); gl.render(scene, cam); lookDraw(dt); }");
  fix("self.riverview = { ", "self.riverview = { DBG, dbgGo, dbgAt, dbgSolids, ");
  let h = fs.readFileSync('index.html', 'utf8'); const put = (a, b) => { if (h.split(a).length !== 2) throw Error('debug: ' + a); h = h.replace(a, () => b); };
  const yard = '<div class="row"><button id="byard">Go to the building yard</button></div>'; put(yard, yard + '\n<div class="row"><button id="bhit" aria-pressed="false">Show hitboxes</button></div>');
  put('#hurt{position:fixed', '#dbg{position:fixed;left:14px;top:74px;padding:12px 16px;font:600 17px/1.5 "Barlow Condensed","Arial Narrow",Arial;pointer-events:none}#dbg span{display:block}#dbg i{display:inline-block;width:14px;height:14px;margin-right:9px;border-radius:3px;vertical-align:-1px}\n#hurt{position:fixed');
  put('<div id="hitm" hidden>', '<div id="dbg" class="plate" hidden><span><i data-k="wall"></i>Solid</span><span><i data-k="give"></i>Can be knocked over</span><span><i data-k="car"></i>Vehicles</span><span><i data-k="body"></i>Body shot</span><span><i data-k="head"></i>Headshot</span><span><i data-k="you"></i>You, against walls</span></div>\n<div id="hitm" hidden>');
  h = h.replace(/#blook,#byard\b|#byard,#blook\b/, q => q + ',#bhit'); if (!h.includes(',#bhit')) put('#dbg{position', '#bhit{flex:1}#dbg{position');
  fs.writeFileSync('index.html', h);
};
