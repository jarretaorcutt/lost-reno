// Runs a building page. The page's <script id="cfg" type="application/json"> says what is in it.
import {showStory} from './side.js';
import './view.js';
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)], cfg = JSON.parse($('#cfg').textContent);
const press = (list, b) => list.forEach(x => x.setAttribute('aria-pressed', x === b)), coarse = matchMedia('(pointer:coarse)').matches;
// a phone set to save data, or on a very slow line, keeps the still pictures until the visitor asks
const net = navigator.connection, saving = !!net && (net.saveData || /2g/.test(net.effectiveType)), size = cfg.scene?.bytes ? `, ${Math.max(1, Math.round(cfg.scene.bytes / 1e6))} MB` : '';
// run once, when the element is first on screen
const seen = (el, go, margin = '0px') => new IntersectionObserver((e, o) => { if (e[0].isIntersecting) { o.disconnect(); go(); } }, {rootMargin: margin}).observe(el);
// a chip that waits to be tapped
const ask = (chip, words, go) => { chip.hidden = false; chip.textContent = words; chip.setAttribute('role', 'button'); chip.tabIndex = 0; chip.style.cssText = 'cursor:pointer;z-index:3;pointer-events:auto;min-height:44px'; const run = e => { if (e.type === 'keydown' && e.key !== 'Enter' && e.key !== ' ') return; e.preventDefault(); chip.removeEventListener('click', run); chip.removeEventListener('keydown', run); chip.removeAttribute('role'); chip.removeAttribute('tabindex'); chip.style.cssText = ''; go(); }; chip.addEventListener('click', run); chip.addEventListener('keydown', run); };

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
  const l = $('#rload'); l.hidden = false; l.style.cssText = ''; l.textContent = 'Opening the room';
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
  const first = Object.keys(cfg.rooms)[0], open = () => { if (!room) enter(first); };
  seen($('#look'), () => { if (room) return; if (saving) ask($('#rload'), 'Tap to look around the room', open); else open(); }, '200px');
}

// the building
const load = $('#load'), start = cfg.start || 'day';
const hero = async () => {
  const slow = setTimeout(() => load.hidden = false, 1200);
  try {
    const {createScene} = await import('./scene.js');
    const s = await createScene($('#live'), cfg.scene, {view: 'hero', time: start, onProgress: p => load.textContent = `Loading the building, ${Math.min(99, Math.round(p * 100))}%`});
    clearTimeout(slow); load.hidden = true; $('#live').classList.add('on'); $('#herotime').style.display = '';
    $$('#herotime button').forEach(b => b.onclick = () => { press($$('#herotime button'), b); s.setTime(b.dataset.time); });
  } catch (x) { console.warn(x); clearTimeout(slow); load.hidden = true; $('#herotime').hidden = true; }
};
// the still picture and the words come first; the model follows once the page has arrived
const later = f => { const go = () => window.requestIdleCallback ? requestIdleCallback(f, {timeout: 1500}) : setTimeout(f, 200); document.readyState === 'complete' ? go() : addEventListener('load', go, {once: true}); };
if (!$('#live')) {}  // a page may open on a finished picture instead of the model
else if (saving) {
  $('#herotime').style.display = 'none';
  const b = document.createElement('button'); b.type = 'button'; b.className = 'btn alt'; b.textContent = `See it in 3D${size}`;
  $('#herotime').before(b); b.onclick = () => { b.remove(); load.hidden = false; hero(); };
} else later(() => seen($('#live'), hero));
const orbit = async () => {
  const l = $('#oload');
  try {
    l.textContent = 'Loading the building';
    const {createScene} = await import('./scene.js');
    const c = $('#orbit'), s = await createScene(c, cfg.scene, {controls: true, inPage: true, time: start, view: $('#views button[aria-pressed="true"]')?.dataset.v || $('#views button').dataset.v});
    c.classList.add('on'); l.textContent = coarse ? 'Drag to turn. Pinch to zoom.' : 'Drag to turn. Click, then scroll to zoom.'; setTimeout(() => l.hidden = true, 5000);
    $$('#views button').forEach(b => b.onclick = () => { press($$('#views button'), b); s.go(b.dataset.v); showStory('#s2', b.dataset.v); });
    $$('#otime button[data-time]').forEach(b => b.onclick = () => { press($$('#otime button[data-time]'), b); s.setTime(b.dataset.time); });
  } catch (x) { console.warn(x); l.textContent = 'This browser cannot show the 3D model.'; }
};
seen($('#orbit'), () => saving ? ask($('#oload'), `Tap to turn it in 3D${size}`, orbit) : orbit(), '300px');
