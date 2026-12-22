// Join codes for Riverview City 1996. Hands a host a short code, and passes connection details between the host and
// whoever types that code, so their games can connect to each other directly. No game traffic comes through here.
import { DurableObject } from 'cloudflare:workers';
const ABC = 'ABCDEFGHJKMNPQRTUVWXYZ2346789', LEN = 6, GUESTS = 8, BIG = 16384, KEEP = 10 * 60e3; // no letters that look like numbers; most guests connecting at once; longest message; how long a code waits for a host who dropped off
const pick = n => { let s = ''; while (s.length < n) for (const b of crypto.getRandomValues(new Uint8Array(n * 2))) if (b < 232 && s.length < n) s += ABC[b % 29]; return s; }; // 232 = 8 x 29, so every letter is equally likely

export default {
  async fetch(req, env) {
    const u = new URL(req.url), parts = u.pathname.split('/').filter(Boolean);
    if (req.headers.get('Upgrade') !== 'websocket') return new Response('Riverview City join codes\n');
    const room = (code, q) => env.ROOMS.get(env.ROOMS.idFromName(code)).fetch(new Request('https://room/' + q, { headers: { Upgrade: 'websocket' } }));
    if (parts[0] === 'host') {
      const back = u.searchParams.get('code'), key = u.searchParams.get('key');
      if (back && key) return ok(back) && key.length < 80 ? room(back, `host?code=${back}&key=${encodeURIComponent(key)}`) : new Response('bad code', { status: 400 });
      for (let i = 0; i < 5; i++) { const code = pick(LEN), r = await room(code, 'host?code=' + code); if (r.status === 101) return r; }
      return new Response('busy', { status: 503 });
    }
    if (parts[0] === 'join' && ok(parts[1])) return room(parts[1], 'join');
    return new Response('not found', { status: 404 });
  }
};
const ok = c => typeof c === 'string' && c.length === LEN && [...c].every(x => ABC.includes(x));

export class Room extends DurableObject {
  constructor(ctx, env) { super(ctx, env); ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('ping', 'pong')); } // answered without waking anything up
  hostWs() { return this.ctx.getWebSockets('host').find(w => w.readyState === 1); }
  async fetch(req) {
    const u = new URL(req.url), [mine, theirs] = Object.values(new WebSocketPair()), yes = () => new Response(null, { status: 101, webSocket: mine });
    const refuse = why => { theirs.accept(); theirs.send(JSON.stringify({ no: why })); theirs.close(1000, why); return yes(); }; // a browser can't read a refusal, so say it in a message
    if (u.pathname === '/host') {
      const had = await this.ctx.storage.get('key'), key = u.searchParams.get('key');
      if (key ? had !== key : had) return key ? refuse('gone') : new Response('taken', { status: 409 });
      for (const w of this.ctx.getWebSockets('host')) w.close(1000, 'replaced');
      const k = had || crypto.randomUUID(); if (!had) await this.ctx.storage.put('key', k); await this.ctx.storage.deleteAlarm();
      this.ctx.acceptWebSocket(theirs, ['host']); theirs.serializeAttachment({ host: true }); theirs.send(JSON.stringify({ code: u.searchParams.get('code'), key: k })); return yes();
    }
    const h = this.hostWs(); if (!h) return refuse('nocode');
    if (this.ctx.getWebSockets('guest').length >= GUESTS) return refuse('full');
    const id = crypto.randomUUID(); this.ctx.acceptWebSocket(theirs, ['guest', id]); theirs.serializeAttachment({ id, n: 0 }); theirs.send('{"ready":1}'); return yes();
  }
  webSocketMessage(ws, raw) {
    if (typeof raw !== 'string' || raw.length > BIG) return ws.close(1009, 'too big');
    let o; try { o = JSON.parse(raw); } catch { return; } const a = ws.deserializeAttachment(); if (!o || !a) return;
    if (a.host) { if (typeof o.to === 'string') for (const g of this.ctx.getWebSockets(o.to)) g.send(JSON.stringify({ d: o.d, c: o.c })); return; }
    if (++a.n > 80) return ws.close(1008, 'too many'); ws.serializeAttachment(a); // connecting takes a dozen or so
    this.hostWs()?.send(JSON.stringify({ from: a.id, d: o.d, c: o.c }));
  }
  async webSocketClose(ws) { try { ws.close(); } catch { } if (ws.deserializeAttachment()?.host && !this.ctx.getWebSockets('host').some(w => w !== ws && w.readyState === 1)) await this.ctx.storage.setAlarm(Date.now() + KEEP); }
  webSocketError(ws) { return this.webSocketClose(ws); }
  async alarm() { if (!this.hostWs()) { for (const w of this.ctx.getWebSockets()) w.close(1000, 'gone'); await this.ctx.storage.deleteAll(); } } // the code is free again
}
