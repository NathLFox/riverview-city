const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('rvDesk', {
  sendLap: o => ipcRenderer.invoke('laps:send', o),
  loadEdits: () => ipcRenderer.invoke('edits:load'),
  saveEdit: (id, doc) => ipcRenderer.invoke('edits:save', id, doc),
  loadHits: () => ipcRenderer.invoke('hits:load'),
  saveHit: (id, doc) => ipcRenderer.invoke('hits:save', id, doc)
});
// playing together: hosting runs a small server in the app; guests connect with an ordinary WebSocket
const hand = { join: null, msg: null, leave: null };
for (const k of ['join', 'msg', 'leave']) ipcRenderer.on('net:' + k, (_e, ...a) => hand[k]?.(...a));
contextBridge.exposeInMainWorld('rvNet', {
  host: port => ipcRenderer.invoke('net:host', port),
  stop: () => ipcRenderer.invoke('net:stop'),
  joinAt: () => ipcRenderer.invoke('net:joinAt'),
  addrs: () => ipcRenderer.invoke('net:addrs'),
  send: (id, data) => ipcRenderer.send('net:send', id, data),
  kick: id => ipcRenderer.send('net:kick', id),
  on: (k, f) => { if (k in hand) hand[k] = f; }
});
