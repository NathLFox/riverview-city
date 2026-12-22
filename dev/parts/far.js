// ---------- playing over the internet: a join code finds the host, then the two games talk to each other directly ----------
// The service only introduces them (see joincodes/). After that nothing goes through it. Desktop app only: rvNet.joinAt gives its address.
const FAR = { wait: 25, smooth: .17, part: 60000, full: 48000, ping: 25, ice: [{ urls: 'stun:stun.cloudflare.com:3478' }] }; // seconds to wait for a connection; seconds of smoothing (home network is .12); longest single message; bytes queued before a snapshot is skipped
const farP = new Map(); let farId = 1000, farWs = null, farKey = null, farOn = false, farT = 0; // guests who came by code, by id; the host's line to the service
const codeOf = s => { const c = String(s || '').toUpperCase().replace(/[\s-]/g, ''); return /^[A-HJKMNP-RT-Z2-46-9]{6}$/.test(c) ? c : null; }, codeShow = c => c.slice(0, 3) + '-' + c.slice(3);
const farPipe = (ch, got) => { // whole messages over a channel that only takes them in pieces
  let buf = ''; ch.onmessage = e => { const s = e.data; if (typeof s !== 'string') return; if (s[0] !== '~') { got(buf + s.slice(1)); buf = ''; } else if ((buf += s.slice(1)).length > 4e6) { buf = ''; ch.close(); } };
  return s => { if (ch.readyState !== 'open' || ch.bufferedAmount > 2e6) return; let i = 0; while (s.length - i > FAR.part) { let j = i + FAR.part; if ((s.charCodeAt(j - 1) & 0xfc00) === 0xd800) j--; ch.send('~' + s.slice(i, j)); i = j; } ch.send('=' + s.slice(i)); };
};
const farPeer = tell => { // one direct connection, being set up; tell() passes details to the other side through the service
  const pc = new RTCPeerConnection({ iceServers: FAR.ice }); let line = Promise.resolve(); pc.onicecandidate = e => { if (e.candidate) tell({ c: e.candidate.toJSON() }); };
  const hear = o => line = line.then(async () => { if (pc.signalingState === 'closed') return; if (o.d) { await pc.setRemoteDescription(o.d); if (o.d.type === 'offer') { await pc.setLocalDescription(); tell({ d: pc.localDescription.toJSON() }); } } else if (o.c) await pc.addIceCandidate(o.c); }).catch(() => { }); // one at a time, in order
  return { pc, hear };
};
// ---------- the host ----------
const farDrop = id => { const p = farP.get(id); if (!p) return; farP.delete(id); clearTimeout(p.t); try { p.pc.close(); } catch (_) { } if (net.peers.has(id)) dropPeer(id); };
const farGuest = (from, o) => { // someone has typed your code
  let p = [...farP.values()].find(q => q.from === from);
  if (!p) {
    if (o.d?.type !== 'offer' || farP.size >= 8) return; const id = farId++; p = farPeer(m => { if (farWs?.readyState === 1) farWs.send(JSON.stringify({ to: from, ...m })); }); p.from = from; farP.set(id, p); p.t = setTimeout(() => { if (!p.up) farDrop(id); }, FAR.wait * 1000);
    p.pc.ondatachannel = e => { const ch = p.ch = e.channel; p.send = farPipe(ch, s => hostMsg(id, s)); ch.onclose = () => farDrop(id); const up = () => { if (p.up) return; p.up = true; net.peers.set(id, { id, from: 'code', m: null, ev: [], last: clock() }); }; if (ch.readyState === 'open') up(); else ch.onopen = up; };
    p.pc.onconnectionstatechange = () => { if (p.pc.connectionState === 'failed') farDrop(id); };
  }
  p.hear(o);
};
const farHost = async () => { // ask for a code, and keep listening for as long as you're hosting
  const at = await self.rvNet.joinAt?.(); if (!at || !net.host || !farOn) return; let ws; try { ws = new WebSocket(at + '/host' + (farKey ? `?code=${farKey.code}&key=${farKey.key}` : '')); } catch (_) { return; } farWs = ws; let beat;
  ws.onopen = () => { beat = setInterval(() => { if (ws.readyState === 1) ws.send('ping'); }, FAR.ping * 1000); };
  ws.onmessage = e => { let o; try { o = JSON.parse(e.data); } catch (_) { return; } if (o.no) { farKey = null; net.code = null; return; } if (o.code) { farT = 0; farKey = o; net.code = o.code; net.codeBad = false; netUI(); } else if (o.from) farGuest(o.from, o); };
  ws.onclose = () => { clearInterval(beat); if (farWs !== ws) return; farWs = null; if (!farOn) return; if (!net.code) net.codeBad = true; netUI(); farT = Math.min(60, (farT || 1) * 2); setTimeout(() => { if (farOn && !farWs) farHost(); }, farT * 1000); };
};
const farOpen = () => { farOn = true; farKey = null; farT = 0; net.code = null; net.codeBad = false; farHost(); };
const farStop = () => { farOn = false; const ws = farWs; farWs = null; try { ws?.close(); } catch (_) { } for (const id of [...farP.keys()]) farDrop(id); net.code = farKey = null; };
const post = (id, s) => { const p = farP.get(id); if (p) p.send?.(s); else self.rvNet?.send(id, s); }, kickOff = id => farP.has(id) ? farDrop(id) : self.rvNet.kick(id), choked = id => (farP.get(id)?.ch?.bufferedAmount || 0) > FAR.full;
// ---------- a guest: looks like a WebSocket to the rest of the game ----------
const farJoin = code => {
  const s = { readyState: 0, get bufferedAmount() { return ch?.bufferedAmount || 0; }, send: m => pipe?.(m), close: () => end() }; let ws = null, ch = null, pipe = null, pc = null, over = false;
  const end = why => { if (over) return; over = true; s.readyState = 3; if (why) s.why = why; try { ws?.close(); } catch (_) { } try { pc?.close(); } catch (_) { } s.onclose?.(); };
  (async () => {
    const at = await self.rvNet.joinAt?.(); if (over) return; if (!at) return end('Join codes aren\'t set up in this copy'); ws = new WebSocket(at + '/join/' + code); const mine = [], tell = m => { if (ws.readyState === 1) ws.send(JSON.stringify(m)); }, p = farPeer(tell); pc = p.pc;
    ws.onmessage = async e => {
      let o; try { o = JSON.parse(e.data); } catch (_) { return; } if (o.no) return end(o.no === 'full' ? 'Too many people are joining that game. Try again in a minute' : 'No game found with the code ' + codeShow(code) + '. Check it, and that the host is still hosting');
      if (o.ready) { s.found = true; ch = pc.createDataChannel('game'); pipe = farPipe(ch, m => s.onmessage?.({ data: m })); ch.onopen = () => { s.readyState = 1; try { ws.close(); } catch (_) { } s.onopen?.(); }; ch.onclose = () => end(); await pc.setLocalDescription(); tell({ d: pc.localDescription.toJSON() }); return; }
      p.hear(o);
    };
    ws.onclose = () => { if (s.readyState === 0 && !s.found) end('Couldn\'t reach the join code service. Check your internet connection'); };
    pc.onconnectionstatechange = () => { if (pc.connectionState === 'failed') end(s.readyState === 0 ? FARNO : undefined); };
  })().catch(() => end('Couldn\'t connect'));
  return s;
};
const FARNO = 'Found the game, but the two computers couldn\'t connect directly. One of the routers is probably blocking it';
