import {createScene, lodge, aerial} from './scene.js';
import {showStory, openSide} from './side.js';
import './view.js';
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const press = (list, b) => list.forEach(x => x.setAttribute('aria-pressed', x === b));
const PINS = [['Lobby and Hotel Desk', 'rooms/lobby.html', lodge(12.5, .5, 2.7)], ['Honeymoon Suite', 'rooms/honeymoon.html', lodge(9.5, .4, 7)], ['Waterfall Chapel', 'rooms/waterfall-chapel.html', lodge(19.4, -11.4, 3)], ['Candlelight chapel', 'rooms/candlelight-chapel.html', lodge(3, -9, 4.2)],
  ['Roman', 'rooms/roman.html', aerial(1140, 517, 3.1)], ['Cave', 'rooms/cave.html', aerial(1095, 530, 3.1)], ['Jungle', 'rooms/jungle.html', aerial(1048, 545, 3.1)],
  ['Super Space', 'rooms/super-space.html', aerial(966, 543, 2.2)], ['Super Ocean', 'rooms/super-ocean.html', aerial(925, 555, 2.2)], ["The '50s", 'rooms/fifties.html', aerial(884, 567, 2.2)], ['Arabian Nights', 'rooms/arabian-nights.html', aerial(843, 579, 2.2)], ['Western', 'rooms/western.html', aerial(802, 591, 2.2)], ['Oriental', 'rooms/oriental.html', aerial(762, 603, 2.2)],
  ["King Arthur's", 'rooms/king-arthurs.html', aerial(945, 549, 5.6)], ['Pirate', 'rooms/pirate.html', aerial(875, 570, 5.6)], ['Space', 'rooms/space.html', aerial(805, 590, 5.6)], ['Jungle rooms', 'rooms/jungle.html', aerial(900, 446, 3)], ['Ceremony patio', 'index.html#weddings', aerial(1134, 408, 3.4)]];
// buildings that can hide a label: outline and height
const BLOCKS = [[[[1178, 462], [1262, 436], [1285, 505], [1198, 532]], 7.5], [[[1020, 553], [1190, 500], [1200, 530], [1030, 588]], 3.4], [[[735, 612], [985, 538], [1010, 590], [752, 680]], 6.6], [[[655, 497], [1110, 400], [1117, 428], [662, 524]], 3.4]].map(([o, h]) => [o.map(([x, y]) => aerial(x, y, 0)), h]);
const cross = (a, b, c, d) => { const n = (b.x - a.x) * (d.z - c.z) - (b.z - a.z) * (d.x - c.x); if (!n) return -1; const t = ((c.x - a.x) * (d.z - c.z) - (c.z - a.z) * (d.x - c.x)) / n, u = ((c.x - a.x) * (b.z - a.z) - (c.z - a.z) * (b.x - a.x)) / n; return u >= 0 && u <= 1 ? t : -1; };
const hides = (cam, p, i) => BLOCKS.some(([o, h], k) => !(k === 0 && i < 3) && o.some((c, j) => { const t = cross(cam, p, c, o[(j + 1) % 4]); return t > 0 && t < .97 && cam.y + (p.y - cam.y) * t < h; }));
const box = $('#pins'), load = $('#load'), pins = PINS.map(([t, h, p]) => { const a = document.createElement('a'); a.href = h; a.textContent = t; a.hidden = true; const m = /rooms\/(.+)\.html/.exec(h); a.onclick = e => { if (e.metaKey || e.ctrlKey) return; if (showStory(m ? 'r-' + m[1] : 'patio')) { e.preventDefault(); openSide(true); pins.forEach(o => o.a.toggleAttribute('data-on', o.a === a)); } }; box.append(a); return {a, p, w: 0}; });
let labels = true;
try {
  const c = $('#live'), first = location.hash.slice(1), s = await createScene(c, {controls: true, view: 'street', onProgress: p => load.textContent = `Loading the 3D inn, ${Math.min(99, Math.round(p * 100))}%`});
  load.textContent = matchMedia('(pointer:coarse)').matches ? 'Drag to turn. Pinch to zoom.' : 'Drag to turn. Scroll to zoom.'; setTimeout(() => load.hidden = true, 6000); c.classList.add('on'); window.inn = s;
  const place = () => {
    const taken = [], W = c.clientWidth, H = c.clientHeight;
    pins.map((o, i) => ({o, i, q: s.project(o.p)})).sort((a, b) => a.q.near - b.q.near).forEach(({o, i, q}) => {
      let ok = labels && q.front && q.near < 175 && q.x > 10 && q.x < W - 10 && q.y > 50 && q.y < H - 100 && !hides(s.camera.position, o.p, i);
      if (ok) { if (!o.w) { o.a.hidden = false; o.w = o.a.offsetWidth; o.h = o.a.offsetHeight; } const x = Math.max(4, Math.min(W - o.w - 4, q.x - o.w / 2)), y = q.y - o.h; if (taken.some(t => x < t[2] && x + o.w > t[0] && y < t[3] && y + o.h > t[1])) ok = false; else { taken.push([x - 3, y - 3, x + o.w + 3, y + o.h + 3]); o.a.style.transform = `translate(${x}px,${y}px)`; } }
      o.a.hidden = !ok;
    });
  };
  s.onframe = place;
  $$('#views button').forEach(b => b.onclick = () => { press($$('#views button'), b); s.go(b.dataset.v); showStory(b.dataset.v); pins.forEach(o => o.a.removeAttribute('data-on')); history.replaceState(null, '', '#' + b.dataset.v); });
  $$('[data-time]').forEach(b => b.onclick = () => { press($$('[data-time]'), b); s.setTime(b.dataset.time); });
  $('#lab').onclick = e => { labels = !labels; e.currentTarget.setAttribute('aria-pressed', labels); place(); };
  if (s.VIEWS[first]) { s.go(first, true); showStory(first); press($$('#views button'), $(`#views [data-v="${first}"]`)); }
} catch (x) { console.warn(x); load.hidden = false; load.textContent = 'This browser cannot show the 3D model. The rooms and photographs still work.'; }
