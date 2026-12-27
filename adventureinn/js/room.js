import {createPano} from './pano.js';
import './side.js';
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)], load = $('#load');
let c = $('#pano'), view;
const open = (url, at) => {
  load.hidden = false; load.textContent = 'Opening the room'; const n = c.cloneNode(); n.classList.remove('on'); c.replaceWith(n); c = n;
  try { view = createPano(c, url, {turn: 360 * at, onReady: bad => { if (bad) { load.textContent = 'This view did not load. The photograph is in the sidebar.'; return; } c.classList.add('on'); load.textContent = 'Drag to look around'; setTimeout(() => load.hidden = true, 4500); }}); } catch { fallback(url); }
};
const fallback = url => { const i = new Image(); i.src = url; i.alt = ''; $('#look').prepend(i); load.hidden = true; };
const first = document.querySelector('script[data-first]').dataset; open(first.first, +first.at);
$$('#scenes button').forEach(b => b.onclick = () => { $$('#scenes button').forEach(x => x.setAttribute('aria-pressed', x === b)); open(b.dataset.p, +b.dataset.at); });
$$('[data-z]').forEach(b => b.onclick = () => view?.zoom(+b.dataset.z));
const fs = $('#fs'); if (!document.fullscreenEnabled) fs.hidden = true; fs.onclick = () => document.fullscreenElement ? document.exitFullscreen() : $('#stage').requestFullscreen();
document.addEventListener('fullscreenchange', () => fs.textContent = document.fullscreenElement ? 'Leave full screen' : 'Full screen');
