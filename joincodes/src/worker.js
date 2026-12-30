// Join codes for Riverview City 1996. Hands a host a short code, and passes connection details between the host and
// whoever types that code, so their games can connect to each other directly. No game traffic comes through here.
import { DurableObject } from 'cloudflare:workers';
const ABC = 'ABCDEFGHJKMNPQRTUVWXYZ2346789', LEN = 6, GUESTS = 8, BIG = 16384, KEEP = 10 * 60e3; // no letters that look like numbers; most guests connecting at once; longest message; how long a code waits for a host who dropped off
const pick = n => { let s = ''; while (s.length < n) for (const b of crypto.getRandomValues(new Uint8Array(n * 2))) if (b < 232 && s.length < n) s += ABC[b % 29]; return s; }; // 232 = 8 x 29, so every letter is equally likely

export default {
  async fetch(req, env) {
    const u = new URL(req.url), parts = u.pathname.split('/').filter(Boolean);
    if (parts[0] === 'laps') return env.LAPS.get(env.LAPS.idFromName('all')).fetch(req);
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

// ---------- lap times players have chosen to send in ----------
const CARS = [['Graft Convoy', 38], ['Graft Mover', 31], ['Bus', 22], ['Ponce Jabber', 54], ['Jasmine Fable', 57], ['Kiji Ultra', 60], ['Merlin M1', 68], ['Ragazzo F355', 76], ['Ragazzo F310', 94], ['Johnsons FW18', 94], ['Graft Festival', 38], ['Luton Vector', 38], ['Luton Astro', 38], ['Luton Double', 31], ['Police Graft Convoy', 45.6], ['Graft Snatcher', 160 / 2.237]]; // in the game's order (SPEC), with top speeds in metres a second; the game's laps test checks these match
const LAP = 1285.9, GATES = 13, MOST = 3000, HOUR = 3600e3; // metres round; stretches between checkpoints; how many times are kept
const say = (o, status = 200) => Response.json(o, { status }), time = t => { const c = Math.floor(t * 100 + 1e-6), z = v => String(v).padStart(2, '0'); return Math.floor(c / 6000) + ':' + z(Math.floor(c / 100) % 60) + '.' + z(c % 100); };
export const lapOk = o => { // could anybody have driven this?
  const { id, name, k, t, s } = o || {}, car = CARS[k]; if (!Number.isInteger(k) || !car || typeof id !== 'string' || !/^[a-z0-9]{6,20}$/.test(id) || typeof name !== 'string' || typeof t !== 'number' || !(t < 1800) || !Array.isArray(s) || s.length !== GATES - 1) return null;
  const n = name.replace(/[^\p{L}\p{N} ._'-]/gu, '').replace(/\s+/g, ' ').trim().slice(0, 20); if (!n) return null; const top = car[1] * 1.1; if (t < LAP / top) return null;
  let was = 0; for (const x of [...s, t]) { if (typeof x !== 'number' || !(x - was > LAP / GATES / top * .85)) return null; was = x; } return { id, n, k, t: Math.round(t * 1000) / 1000, s: s.map(x => Math.round(x * 100) / 100) };
};
export class Laps extends DurableObject {
  constructor(ctx, env) { super(ctx, env); this.seen = new Map(); this.told = []; ctx.storage.sql.exec('CREATE TABLE IF NOT EXISTS laps (id TEXT, k INTEGER, n TEXT, t REAL, s TEXT, ver TEXT, at INTEGER, PRIMARY KEY (id, k))'); }
  async owner(req) { const key = this.env.LAPS_KEY, h = s => crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)); return !!key && crypto.subtle.timingSafeEqual(await h(req.headers.get('Authorization') || ''), await h('Bearer ' + key)); }
  often(who) { const now = Date.now(); if (this.seen.size > 5000) this.seen.clear(); const l = (this.seen.get(who) || []).filter(x => now - x < HOUR); l.push(now); this.seen.set(who, l); return l.length > 30; } // only in memory: nobody's address is written down
  async discord(text) { if (!this.env.DISCORD_HOOK) return 'no link set'; try { const r = await fetch(this.env.DISCORD_HOOK, { method: 'POST', headers: { 'content-type': 'application/json' }, signal: AbortSignal.timeout(8000), body: JSON.stringify({ username: 'Mitchell Park Raceway', content: text, allowed_mentions: { parse: [] } }) }); return r.ok ? 'sent' : 'Discord said ' + r.status; } catch { return 'no answer'; } }
  async fetch(req) {
    const sql = this.ctx.storage.sql;
    if (req.method === 'POST') {
      if (this.often(req.headers.get('CF-Connecting-IP') || '?')) return say({ no: 'slow down' }, 429); const raw = await req.text(); if (raw.length > 2000) return say({ no: 'too big' }, 413);
      let o; try { o = JSON.parse(raw); } catch { return say({ no: 'not a lap' }, 400); }
      if (o?.hello) return await this.owner(req) ? say({ discord: await this.discord('🏁 Mitchell Park Raceway is connected. Lap times that beat the board will show up here.') }) : say({ no: 'key' }, 403);
      const l = lapOk(o); if (!l) return say({ no: 'not a lap' }, 400); const old = sql.exec('SELECT t FROM laps WHERE id = ? AND k = ?', l.id, l.k).toArray()[0]; if (old && old.t <= l.t) return say({ ok: true });
      if (!old && sql.exec('SELECT COUNT(*) AS c FROM laps').one().c >= MOST) return say({ no: 'full' }, 503);
      sql.exec('INSERT OR REPLACE INTO laps VALUES (?, ?, ?, ?, ?, ?, ?)', l.id, l.k, l.n, l.t, JSON.stringify(l.s), String(o.ver || '').replace(/[^\w.]/g, '').slice(0, 12), Date.now());
      const now = Date.now(); this.told = this.told.filter(x => now - x < HOUR); if (this.told.length < 30) { this.told.push(now); this.ctx.waitUntil(this.discord('🏁 **' + l.n.replace(/[_*~`|]/g, '\\$&') + (o.first === true ? '** set a first time in the **' : '** beat the board in the **') + CARS[l.k][0] + '**: ' + time(l.t))); } return say({ ok: true });
    }
    if (!await this.owner(req)) return say({ no: 'key' }, 403);
    if (req.method === 'GET') return say({ laps: sql.exec('SELECT * FROM laps ORDER BY k, t').toArray().map(r => ({ ...r, s: JSON.parse(r.s), car: CARS[r.k]?.[0], time: time(r.t) })) });
    if (req.method === 'DELETE') { const u = new URL(req.url); return say({ gone: sql.exec('DELETE FROM laps WHERE id = ? AND k = ?', u.searchParams.get('id'), +u.searchParams.get('k')).rowsWritten > 0 }); }
    return say({ no: 'what?' }, 405);
  }
}
