const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const press = (list, b) => list.forEach(x => x.setAttribute('aria-pressed', x === b));
// rooms filter
$$('[data-f]').forEach(b => b.onclick = () => { press($$('[data-f]'), b); $$('#list li').forEach(li => li.hidden = !!b.dataset.f && !li.dataset.k.split(' ').includes(b.dataset.f)); });
// television
let clip = $('#chan button');
const still = () => { const t = $('#tube'); t.replaceChildren(); const i = new Image(960, 720); i.src = clip.dataset.i; i.alt = ''; const p = document.createElement('button'), s = document.createElement('span'); p.type = 'button'; p.setAttribute('aria-label', 'Play this clip'); s.textContent = 'Play the clip'; p.append(s); p.onclick = play; t.append(i, p); };
const play = () => { const v = document.createElement('video'), t = document.createElement('track'); v.src = `video/tv-${clip.dataset.n}.mp4`; v.poster = clip.dataset.i; v.controls = v.playsInline = true; v.setAttribute('aria-label', clip.textContent); t.kind = 'captions'; t.srclang = 'en'; t.label = 'English'; t.src = `video/tv-${clip.dataset.n}.vtt`; v.append(t); v.onerror = still; $('#tube').replaceChildren(v); v.play().catch(() => {}); v.focus(); };
$('#play').onclick = play;
$$('#chan button').forEach(b => b.onclick = () => { clip = b; press($$('#chan button'), b); still(); $('#q').textContent = `"${b.dataset.q}"`; $('#d').textContent = b.dataset.d; $('#yt').href = `https://www.youtube.com/watch?v=${b.dataset.v}&t=${b.dataset.s}s`; if (innerWidth < 900) $('#tube').scrollIntoView({block: 'center'}); });
// aerials
$$('#years button').forEach(b => b.onclick = () => { press($$('#years button'), b); $('#airimg').src = `img/air/a${b.dataset.y}.jpg`; $('#airt').textContent = b.dataset.t; $('#airmap').classList.toggle('off', b.dataset.y !== '2010'); });
// the live inn
const c = $('#live'), load = $('#load');
try {
  const slow = setTimeout(() => load.hidden = false, 1200), {createScene} = await import('./scene.js');
  const s = await createScene(c, {time: 'night', view: 'hero', onProgress: p => load.textContent = `Loading the 3D inn, ${Math.min(99, Math.round(p * 100))}%`});
  clearTimeout(slow); load.hidden = true; c.classList.add('on');
  $$('[data-time]').forEach(b => b.onclick = () => { press($$('[data-time]'), b); s.setTime(b.dataset.time); });
} catch (x) { console.warn(x); load.hidden = true; $$('[data-time]').forEach(b => b.hidden = true); }
