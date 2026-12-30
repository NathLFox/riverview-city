// ---------- what you can press just now, listed to the left of the small map: the key or the controller's own button, then what it does ----------
const prompt = (id, pic, key, label) => { // pic: which controller button (PADN). Only touches the page when something has changed. No label puts it away
  const b = $(id), bare = isTouch && !pad.on, sig = label ? [label, pad.on ? pic + (pad.ps ? 'p' : 'x') : bare ? '' : key].join('|') : ''; if (b.sig === sig) return; b.sig = sig; b.hidden = !label; if (!label) return;
  const k = document.createElement('span'), t = document.createElement('b'), P = pad.on && PADPIC[pad.ps ? 1 : 0][pic]; k.className = 'key'; t.textContent = label; b.classList.toggle('tap', bare);
  if (P) { const im = new Image(), s = pic < 4 ? 28 / 96 : pic < 6 ? 36 / 96 : 28 / 96; im.src = P[0]; im.width = Math.round(P[1] * s); im.height = Math.round(P[2] * s); im.alt = padName(pic); k.append(im); } else k.textContent = key;
  b.replaceChildren(...(bare ? [t] : [k, ' ', t]));
};
const flyPrompts = () => { const on = me.fly && !me.car && !(isTouch && !pad.on); prompt('pup', 0, 'Space', on && 'Up'); prompt('pdown', 1, 'C', on && 'Down'); };
