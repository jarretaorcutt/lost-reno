import {showStory} from './side.js';
import './view.js';
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const press = (list, b) => list.forEach(x => x.setAttribute('aria-pressed', x === b));
const coarse = matchMedia('(pointer:coarse)').matches;
// aerials
$$('#years button').forEach(b => b.onclick = () => { press($$('#years button'), b); $('#airimg').src = `img/air${b.dataset.y}.jpg`; $('#airimg').alt = b.dataset.a; $('#airt').textContent = b.dataset.t; });
// rooms you can stand in
const ROOMS = {
  barroom: ['The barroom', 'The Owl Club back bar down one side, lit cabinets down the other.', 180],
  dining: ['The dining room', 'Prime rib under a shelf of seventeen slot machines.', 180],
  upstairs: ['Upstairs', "The family's machine collection. The public only came up by invitation.", 180]
};
let pano = null, room = null;
const enter = async (name, instant) => {
  if (room === name) return; room = name; showStory('#s1', name); const [t, d, turn] = ROOMS[name]; press($$('#rooms button[data-r]'), $(`#rooms [data-r="${name}"]`)); $('#rname').textContent = t; $('#rtext').textContent = d; $('#look').style.backgroundImage = `url(img/${name}.jpg)`;
  const old = $('#look canvas'), c = document.createElement('canvas'); c.setAttribute('aria-label', `${t}, a 360 degree view. Drag or use the arrow keys to look around.`); old.replaceWith(c); const l = $('#rload'); l.hidden = false; l.textContent = 'Opening the room';
  try { const {createPano} = await import('./pano.js'); pano = createPano(c, `pano/${name}.jpg`, {turn, onReady: e => { if (room !== name) return; if (e) { l.textContent = 'This view could not load.'; return; } c.classList.add('on'); l.textContent = coarse ? 'Swipe to look around' : 'Drag to look around'; setTimeout(() => { if (room === name) l.hidden = true; }, 4500); }}); } catch (x) { console.warn(x); l.textContent = 'This browser cannot show the 360 view.'; }
};
$$('#rooms button[data-r]').forEach(b => b.onclick = () => enter(b.dataset.r)); $('#in').onclick = () => pano?.zoom(-10); $('#out').onclick = () => pano?.zoom(10);
new IntersectionObserver((e, o) => { if (e[0].isIntersecting) { o.disconnect(); enter('barroom'); } }, {rootMargin: '500px'}).observe($('#look'));
// the building
let make; const load = $('#load');
try {
  const slow = setTimeout(() => load.hidden = false, 1200); make = (await import('./scene.js')).createScene;
  const s = await make($('#live'), {view: 'hero', onProgress: p => load.textContent = `Loading the building, ${Math.min(99, Math.round(p * 100))}%`}); clearTimeout(slow); load.hidden = true; $('#live').classList.add('on');
  $$('#herotime button').forEach(b => b.onclick = () => { press($$('#herotime button'), b); s.setTime(b.dataset.time); });
} catch (x) { console.warn(x); load.hidden = true; $('#herotime').hidden = true; }
new IntersectionObserver(async (e, o) => {
  if (!e[0].isIntersecting) return; o.disconnect(); const l = $('#oload');
  try {
    const c = $('#orbit'), s = await make(c, {controls: true, inPage: true, view: 'above'}); c.classList.add('on'); l.textContent = coarse ? 'Drag to turn. Pinch to zoom.' : 'Drag to turn. Click, then scroll to zoom.'; setTimeout(() => l.hidden = true, 5000);
    $$('#views button').forEach(b => b.onclick = () => { press($$('#views button'), b); s.go(b.dataset.v); showStory('#s2', b.dataset.v); }); $$('#otime button').forEach(b => b.onclick = () => { press($$('#otime button'), b); s.setTime(b.dataset.time); });
  } catch (x) { console.warn(x); l.textContent = 'This browser cannot show the 3D model.'; }
}, {rootMargin: '300px'}).observe($('#orbit'));
