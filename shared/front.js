// The front page: the menu, the finder, the filters, and the small window on each card. The page works as plain links without it.
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)], root = document.documentElement;
const cards = $$('.c'), groups = $$('.g'), chips = $$('#chips button'), side = $('#menu'), links = $$('#gs a');

// the menu: always there on a wide window, a drawer on a narrow one
const narrow = matchMedia('(max-width:1099px)'), rest = [$('.pg'), $('.tb'), $('.skip')];
const menu = (on, back = true) => {
  side.classList.toggle('open', on); $('#veil').hidden = !on; $('#mb').setAttribute('aria-expanded', on); rest.forEach(x => x.inert = on); root.style.overflow = on ? 'hidden' : '';
  if (on) { side.setAttribute('role', 'dialog'); side.setAttribute('aria-modal', 'true'); $('#mx').focus({preventScroll: true}); }
  else { side.removeAttribute('role'); side.removeAttribute('aria-modal'); if (back) $('#mb').focus({preventScroll: true}); }
};
const isOpen = () => side.classList.contains('open');
$('#mb').onclick = () => menu(true); $('#mx').onclick = $('#veil').onclick = () => menu(false);
addEventListener('keydown', e => {
  if (!isOpen()) return;
  if (e.key === 'Escape') menu(false);
  if (e.key === 'Tab') { const f = [...side.querySelectorAll('a,button')], a = f[0], z = f.at(-1); if (e.shiftKey && document.activeElement === a) { e.preventDefault(); z.focus(); } else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus(); } }
});
narrow.addEventListener('change', () => isOpen() && menu(false, false));

// which group is on screen
let tick = 0, held = 0;
const spy = () => { tick = 0; if (Date.now() < held) return; const y = innerHeight * .4, end = innerHeight + scrollY >= root.scrollHeight - 2; let on = null; for (const g of groups) { const r = g.getBoundingClientRect(); if (!g.hidden && r.top <= y && r.bottom > 60) on = g; } if (end && !on) on = null; mark(on?.id); };
const mark = id => links.forEach(a => a.hash === '#' + id ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current'));
addEventListener('scroll', () => tick ||= requestAnimationFrame(spy), {passive: true}); addEventListener('resize', spy);

// filters and order
let filter = '';
const show = f => {
  filter = f; const [t, v] = f.split(':'); let n = 0;
  chips.forEach(b => b.setAttribute('aria-pressed', b.dataset.f === f));
  const on = chips.find(b => b.dataset.f === f), row = on.parentNode; row.scrollTo({left: on.offsetLeft - (row.clientWidth - on.offsetWidth) / 2});
  for (const g of groups) {
    let k = 0; for (const c of g.querySelectorAll('.c')) { const on = !f || (t === 'g' ? g.id === v : c.dataset.k.split(' ').includes(v)); c.hidden = !on; k += on; }
    g.hidden = !!f && !k; n += k; const w = g.querySelector('.two'); if (w) w.hidden = t === 'k';
  }
  $('#shown').textContent = f ? `Showing ${n} of ${cards.length} places.` : ''; spy();
};
chips.forEach(b => b.onclick = () => show(b.dataset.f === filter ? '' : b.dataset.f));
const plain = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f'’.]/g, ''), key = c => plain(c.querySelector('h3').textContent).replace(/^(the|j p|old) /, '');
$('#sort').onchange = e => { const by = e.target.value === 'n' ? (a, b) => key(a).localeCompare(key(b)) : (a, b) => a.dataset.i - b.dataset.i; for (const g of document.querySelectorAll('.grid')) g.append(...[...g.children].sort(by)); };
$('#sort').value = 'y';

// a link to a place or a group always arrives, even when a filter had hidden it
const reach = id => { const x = id && document.getElementById(id); if (!x || !(x.matches('.c,.g'))) return null; if (x.hidden || x.closest('[hidden]')) show(''); return x; };
document.addEventListener('click', e => {
  const a = e.target.closest('a[href^="#"]'); if (!a) return; const x = reach(a.hash.slice(1)); if (isOpen()) menu(false, false);
  if (x?.matches('.g')) { mark(x.id); held = Date.now() + 900; setTimeout(spy, 950); const h = x.querySelector('h2'); h.tabIndex = -1; h.style.outline = '0'; h.focus({preventScroll: true}); }
});
addEventListener('hashchange', () => { const x = reach(location.hash.slice(1)); if (x) x.scrollIntoView(); });
// on a fresh visit the display fonts arrive late and move the rows, so land again when they are in, unless the visitor has started to move
if (reach(location.hash.slice(1))) {
  let still = true; for (const t of ['wheel', 'touchstart', 'keydown', 'pointerdown']) addEventListener(t, () => still = false, {once: true, passive: true});
  const land = () => still && document.getElementById(location.hash.slice(1))?.scrollIntoView({behavior: 'instant'}), again = () => { land(); document.fonts.ready.then(() => requestAnimationFrame(land)); };
  document.readyState === 'complete' ? again() : addEventListener('load', again, {once: true}); document.fonts.addEventListener('loadingdone', land);
}
spy();

// the small window: the real photograph, its credit, the whole text and every door
$$('.mo').forEach(b => { const d = b.nextElementSibling; b.onclick = () => d.showModal(); d.querySelector('.x').onclick = () => d.close(); d.onclick = e => { if (e.target === d) d.close(); }; });

// the finder
const q = $('#q'), hits = $('#hits'), say = $('#qs');
const index = [...cards.map(c => ({c, n: c.querySelector('h3').textContent, s: c.querySelector('.yr').textContent, h: c.querySelector('h3 a').getAttribute('href'), i: c.querySelector('.sc img').getAttribute('src'), t: plain([c.querySelector('.at').textContent, c.querySelector('.say').textContent, c.querySelector('.ln').textContent, c.closest('.g').querySelector('h2').textContent].join(' '))})),
  ...$$('.maps .t, .two .today').map(a => ({n: a.querySelector('b').textContent, s: a.querySelector('.tx span').textContent, h: a.getAttribute('href'), i: a.querySelector('img')?.getAttribute('src'), t: plain(a.textContent)}))].map(x => ({...x, p: plain(x.n)}));
const find = () => {
  const w = plain(q.value).trim(); hits.replaceChildren(); hits.hidden = !w; if (!w) { say.textContent = ''; return; }
  const W = w.split(/\s+/), all = index.filter(x => W.every(k => (x.p + ' ' + x.t).includes(k))).map(x => [x.p.startsWith(w) ? 0 : (' ' + x.p).includes(' ' + w) ? 1 : x.p.includes(w) ? 2 : (' ' + x.t).includes(' ' + w) ? 3 : 4, x]).sort((a, b) => a[0] - b[0]).map(x => x[1]);
  for (const x of all.slice(0, 8)) {
    const a = document.createElement('a'), im = document.createElement('img'), s = document.createElement('span'), b = document.createElement('b'), y = document.createElement('span');
    a.href = x.h; im.alt = ''; if (x.i) im.src = x.i; else im.style.visibility = 'hidden'; b.textContent = x.n; y.textContent = x.s; if (x.c) a.style.setProperty('--c', x.c.style.getPropertyValue('--c')); s.append(b, y); a.append(im, s); hits.append(a);
  }
  if (!all.length) { const p = document.createElement('p'), a = document.createElement('a'); p.textContent = 'Nothing by that name here yet. '; a.href = 'sitemap.html'; a.textContent = 'Look through the site map'; a.style.cssText = 'display:inline;padding:0;text-decoration:underline'; p.append(a); hits.append(p); }
  say.textContent = all.length ? `${all.length} found` : 'Nothing found';
};
q.addEventListener('input', find); q.addEventListener('focus', () => q.value && find());
$('.find').addEventListener('submit', e => { e.preventDefault(); hits.querySelector('a')?.click(); });
$('.find').addEventListener('keydown', e => {
  const a = [...hits.querySelectorAll('a')], i = a.indexOf(document.activeElement);
  if (e.key === 'ArrowDown' && a.length) { e.preventDefault(); a[Math.min(i + 1, a.length - 1)].focus(); }
  if (e.key === 'ArrowUp' && i >= 0) { e.preventDefault(); i ? a[i - 1].focus() : q.focus(); }
  if (e.key === 'Escape' && !hits.hidden) { e.preventDefault(); hits.hidden = true; q.focus(); hits.hidden = true; }
});
document.addEventListener('pointerdown', e => { if (!e.target.closest('.find')) hits.hidden = true; });
$('.find').addEventListener('focusout', e => { if (e.relatedTarget && !e.currentTarget.contains(e.relatedTarget)) hits.hidden = true; });

// send it to somebody
$('#send').onclick = async () => { const u = location.href.split('#')[0]; try { if (navigator.share && matchMedia('(pointer:coarse)').matches) return await navigator.share({title: document.title, url: u}); await navigator.clipboard.writeText(u); $('#send').textContent = 'Link copied'; } catch (r) { if (r.name !== 'AbortError') $('#send').textContent = 'Copy it from the address bar'; } };

// the film: it plays by itself unless the visitor asked for less motion or less data, and stops off screen
const v = $('#reel'), b = $('#hold');
if (v) {
  const calm = matchMedia('(prefers-reduced-motion:reduce)').matches || navigator.connection?.saveData; let want = !calm;
  const words = () => b.textContent = v.paused ? 'Play the film' : 'Pause the film', play = () => { if (!v.src) v.src = innerWidth * Math.min(devicePixelRatio || 1, 2) < 1100 ? v.dataset.s : v.dataset.l; v.play().catch(words); };
  v.onplay = v.onpause = words; b.onclick = () => { want = v.paused; want ? play() : v.pause(); }; words();
  new IntersectionObserver(e => { e[0].isIntersecting ? want && play() : v.pause(); }, {threshold: .15}).observe(v);
}
