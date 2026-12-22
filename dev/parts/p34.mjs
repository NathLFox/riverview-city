// node dev/parts/p34.mjs : ONE-OFF. Adds the editor's controls to the page (backups/index-before-editor.html -> index.html)
import fs from 'node:fs'; let s = fs.readFileSync('dev/backups/index-before-editor.html', 'utf8'); const r = (a, b) => { if (s.split(a).length !== 2) throw Error(a); s = s.replace(a, () => b); };
r('and touch controls.">', 'and touch controls. Also has a world editor: a separate fly-around view where houses, walls, lamp posts, post boxes and other objects can be moved, turned, resized, copied or removed, with undo and saved changes.">');
r('<dt>[ and ]</dt>', '<dt>B</dt><dd>Edit the world</dd><dt>[ and ]</dt>');
r('Sound on</button></div>', 'Sound on</button><button id="bed">Edit world</button></div>');
r('@media(min-width:641px){.third', `#edview{position:fixed;inset:0;touch-action:none}
#edbar{position:fixed;top:14px;left:14px;display:flex;flex-wrap:wrap;gap:8px;max-width:calc(100% - 290px)}#edbar>button,#edbar .set{box-shadow:0 3px 12px #0005}#edbar .set{display:flex;border-radius:6px;overflow:hidden}#edbar .set button{border-radius:0}
#edbar button[aria-pressed=true]{background:#ffc21a;color:#17191d}#edbar button:disabled{color:#8d9098;cursor:default}#edbar #eddone{background:var(--red)}#edbar #eddone:hover{background:#b5161e}
#edside{position:fixed;top:80px;right:14px;width:262px;max-height:calc(100% - 100px);overflow:auto;padding:20px;font-size:15px;line-height:1.4}#edside h2{font:700 25px/1.1 "Barlow Condensed","Arial Narrow",Arial;margin:0}#edside p{margin:2px 0 12px;color:#d2d0c8}#edside #edsave{margin:12px 0 0;font-size:14px}
#ednum{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:4px 8px;margin-bottom:14px}#ednum b{grid-column:1/-1;font-weight:600;margin-top:6px}#ednum label{font-size:13px;color:#d2d0c8}#ednum input{width:100%;height:38px;font:600 16px Barlow,Arial;color:#fff;background:#2b2e35;border:1px solid #50545d;border-radius:5px;padding:0 4px 0 7px;appearance:textfield;-moz-appearance:textfield}#ednum input::-webkit-inner-spin-button{display:none}#ednum input:disabled{opacity:.4}
#edacts{display:grid;grid-template-columns:1fr 1fr;gap:8px}#edside button{padding:0 8px;background:#33373f}#edside button:hover{background:#474c56}#edside #eddel{background:var(--red)}#edme{width:100%}
#edlist{display:grid;gap:6px;margin:8px 0 12px}#edlist div{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:6px}#edlist button{font-size:16px;text-align:left}
#edhelp{position:fixed;left:14px;bottom:14px;max-width:calc(100% - 300px);padding:14px 20px;font-size:14px;line-height:1.55;pointer-events:none}#edhelp b{color:#ffc21a;font-weight:600}
#edtip{position:fixed;left:0;top:0;padding:6px 10px;border-radius:6px;background:#17191d;color:#fff;font:700 20px/1 "Barlow Condensed","Arial Narrow",Arial;pointer-events:none;white-space:nowrap}
.editing #toast{top:auto;bottom:120px}#edsel{display:flex;flex-direction:column}#edsel[hidden]{display:none}
@media(max-width:760px),(max-height:560px){#edhelp{display:none}}@media(max-width:760px){#edbar{top:78px;max-width:calc(100% - 28px)}#edbar button{padding:0 12px}#edside{top:auto;bottom:10px;right:10px;left:10px;width:auto;max-height:38%}.editing #toast{bottom:42%}#edacts{order:-1;grid-template-columns:repeat(3,minmax(0,1fr));margin-bottom:12px}#edname,#edkind{order:-2}}
@media(min-width:641px){.third`);
r('<div id="toast" role="status"></div>', `<div id="edview" hidden></div>
<div id="edbar" hidden><div class="set" role="group" aria-label="Tool"><button id="edmove" aria-pressed="true">Move and turn</button><button id="edsize" aria-pressed="false">Resize</button></div><button id="edundo">Undo</button><button id="edredo">Redo</button><button id="edsnap" aria-pressed="true">Snap</button><button id="edfreeze" aria-pressed="false">Freeze traffic</button><button id="eddone">Back to the city</button></div>
<aside id="edside" class="plate" aria-label="Editor" hidden>
<div id="edsel" hidden><h2 id="edname"></h2><p id="edkind"></p>
<div id="ednum"><b>Size in metres</b><label>Width<input id="edfw" type="number" step="any"></label><label>Height<input id="edfh" type="number" step="any"></label><label>Depth<input id="edfd" type="number" step="any"></label><b>Moved by, in metres</b><label>East<input id="edfx" type="number" step="any"></label><label>Up<input id="edfy" type="number" step="any"></label><label>South<input id="edfz" type="number" step="any"></label><b>Turned by, in degrees</b><input id="edfr" type="number" step="any" aria-label="Turned by, in degrees"></div>
<div id="edacts"><button id="eddup">Duplicate</button><button id="edfind">Fly to it</button><button id="edground">Put on ground</button><button id="eddel">Delete</button><button id="edreset">Put back</button></div></div>
<div id="ednone"><h2 id="edcount">Your changes</h2><p id="edempty">Nothing changed yet. Click a house, a wall, a lamp post or anything else to pick it up.</p><div id="edlist"></div><button id="edme">Fly to my character</button></div>
<p id="edsave"></p></aside>
<div id="edhelp" class="plate" hidden><b>W A S D</b> fly, <b>Q E</b> down and up, <b>Shift</b> faster, <b>drag</b> to look round, <b>scroll</b> to zoom<br><b>Click</b> to select, <b>Shift click</b> for several, <b>1</b> move, <b>2</b> resize, <b>F</b> fly to it, <b>Ctrl D</b> duplicate, <b>Ctrl Z</b> undo</div>
<div id="edtip" hidden></div>
<div id="toast" role="status"></div>`);
r('<script src="city.js"></script>', '<script src="editor.js"></script>\n<script src="city.js"></script>');
fs.writeFileSync('index.html', s); console.log('page ok');
