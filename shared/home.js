// Runs a building page. The page's <script id="cfg" type="application/json"> says what is in it.
import {showStory} from './side.js';
import './view.js';
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)], cfg = JSON.parse($('#cfg').textContent);
const press = (list, b) => list.forEach(x => x.setAttribute('aria-pressed', x === b)), coarse = matchMedia('(pointer:coarse)').matches;

// rooms you can stand in
let pano = null, room = null;
const enter = async name => {
  if (room === name) return;
  room = name; showStory('#s1', name);
  const r = cfg.rooms[name];
  press($$('#rooms button[data-r]'), $(`#rooms [data-r="${name}"]`));
  $('#rname').textContent = r.name; $('#rtext').textContent = r.text; $('#look').style.backgroundImage = `url(img/${name}.jpg)`;
  const old = $('#look canvas'), c = document.createElement('canvas');
  c.setAttribute('aria-label', `${r.name}, a 360 degree view. Drag or use the arrow keys to look around.`); old.replaceWith(c);
  const l = $('#rload'); l.hidden = false; l.textContent = 'Opening the room';
  try {
    const {createPano} = await import('./pano.js');
    pano = createPano(c, `pano/${name}.jpg`, {turn: r.turn ?? 180, onReady: e => {
      if (room !== name) return;
      if (e) { l.textContent = 'This view could not load.'; return; }
      c.classList.add('on'); l.textContent = coarse ? 'Swipe to look around' : 'Drag to look around';
      setTimeout(() => { if (room === name) l.hidden = true; }, 4500);
    }});
  } catch (x) { console.warn(x); l.textContent = 'This browser cannot show the 360 view.'; }
};
if (cfg.rooms) {
  $$('#rooms button[data-r]').forEach(b => b.onclick = () => enter(b.dataset.r));
  $('#in').onclick = () => pano?.zoom(-10); $('#out').onclick = () => pano?.zoom(10);
  $$('a[data-go]').forEach(a => a.addEventListener('click', () => enter(a.dataset.go)));
  new IntersectionObserver((e, o) => { if (e[0].isIntersecting) { o.disconnect(); if (!room) enter(Object.keys(cfg.rooms)[0]); } }, {rootMargin: '500px'}).observe($('#look'));
}

// the building
let make; const load = $('#load'), start = cfg.start || 'day';
if ($('#live')) try {
  const slow = setTimeout(() => load.hidden = false, 1200);
  make = (await import('./scene.js')).createScene;
  const s = await make($('#live'), cfg.scene, {view: 'hero', time: start, onProgress: p => load.textContent = `Loading the building, ${Math.min(99, Math.round(p * 100))}%`});
  clearTimeout(slow); load.hidden = true; $('#live').classList.add('on');
  $$('#herotime button').forEach(b => b.onclick = () => { press($$('#herotime button'), b); s.setTime(b.dataset.time); });
} catch (x) { console.warn(x); load.hidden = true; $('#herotime').hidden = true; }
new IntersectionObserver(async (e, o) => {
  if (!e[0].isIntersecting) return;
  o.disconnect(); const l = $('#oload');
  try {
    make ??= (await import('./scene.js')).createScene;
    const c = $('#orbit'), s = await make(c, cfg.scene, {controls: true, inPage: true, time: start, view: $('#views button').dataset.v});
    c.classList.add('on'); l.textContent = coarse ? 'Drag to turn. Pinch to zoom.' : 'Drag to turn. Click, then scroll to zoom.'; setTimeout(() => l.hidden = true, 5000);
    $$('#views button').forEach(b => b.onclick = () => { press($$('#views button'), b); s.go(b.dataset.v); showStory('#s2', b.dataset.v); });
    $$('#otime button[data-time]').forEach(b => b.onclick = () => { press($$('#otime button[data-time]'), b); s.setTime(b.dataset.time); });
  } catch (x) { console.warn(x); l.textContent = 'This browser cannot show the 3D model.'; }
}, {rootMargin: '300px'}).observe($('#orbit'));
