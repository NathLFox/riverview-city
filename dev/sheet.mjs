// one picture out of many: node dev/sheet.mjs out.jpg cols a.jpg b.jpg ...
import { spawn } from 'node:child_process'; import fs from 'node:fs'; import path from 'node:path'; import os from 'node:os';
const [out, cols, ...f] = process.argv.slice(2), W = 1500, w = W / cols, h = Math.round(w * .6), H = Math.ceil(f.length / cols) * h, d = fs.mkdtempSync(path.join(os.tmpdir(), 'sheet'));
fs.writeFileSync(path.join(d, 's.html'), `<body style="margin:0;font-size:0">` + f.map(x => `<div style="display:inline-block;width:${w}px;height:${h}px;background:url(data:image/jpeg;base64,${fs.readFileSync(x).toString('base64')}) center/cover"></div>`).join(''));
await new Promise(r => spawn('C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', ['--headless=new', '--user-data-dir=' + path.join(d, 'p'), `--window-size=${W},${H}`, '--hide-scrollbars', '--screenshot=' + path.resolve(out), 'file:///' + path.join(d, 's.html').replace(/\\/g, '/')]).on('exit', r));
