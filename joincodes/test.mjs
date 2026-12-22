// Checks the live join-code service: node joincodes/test.mjs [address]
const at = process.argv[2] || 'wss://riverview-join.nathlfox.workers.dev', res = {}, open = p => new Promise((ok, bad) => { const w = new WebSocket(at + p), q = [], wait = []; w.next = (ms = 8000) => q.length ? Promise.resolve(q.shift()) : new Promise((r, x) => { const t = setTimeout(() => x(Error('no answer: ' + p)), ms); wait.push(v => { clearTimeout(t); r(v); }); }); w.onmessage = e => { const v = e.data === 'pong' ? 'pong' : JSON.parse(e.data); wait.length ? wait.shift()(v) : q.push(v); }; w.gone = new Promise(r => w.onclose = e => r(e.code)); w.onopen = () => ok(w); w.onerror = () => bad(Error('refused ' + p)); });
const h = await open('/host'), { code, key } = await h.next(); res.code = /^[A-Z2-9]{6}$/.test(code) && !!key;
const a = await open('/join/' + code), b = await open('/join/' + code); res.ready = (await a.next()).ready === 1 && (await b.next()).ready === 1;
a.send('{"d":"offerA"}'); const fa = await h.next(); b.send('{"c":"candB"}'); const fb = await h.next(); res.relayed = fa.d === 'offerA' && fb.c === 'candB' && fa.from !== fb.from;
h.send(JSON.stringify({ to: fa.from, d: 'answerA' })); res.toRightGuest = (await a.next()).d === 'answerA' && await b.next(700).then(() => false, () => true);
h.send(JSON.stringify({ to: 'host', d: 'x' })); h.send('ping'); let p; do p = await h.next(); while (p !== 'pong'); res.ping = true;
const wrong = await open('/join/' + (code === 'AAAAAA' ? 'BBBBBB' : 'AAAAAA')); res.wrongCode = (await wrong.next()).no;
res.badKey = (await (await open(`/host?code=${code}&key=nope`)).next()).no; const h2 = await open(`/host?code=${code}&key=${key}`); res.resumed = (await h2.next()).code === code;
b.send('x'.repeat(17000)); res.tooBig = await b.gone; h2.close(); await h2.gone; const late = await open('/join/' + code); res.hostGone = (await late.next()).no; res.junkPath = await open('/join/abc').then(() => 'opened', () => 'refused');
console.log(JSON.stringify(res)); process.exit(0);
