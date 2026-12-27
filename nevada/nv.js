// Nevada at night, year by year. Every place is a light: on while somebody was living, working or staying up late there.
const $ = s => document.querySelector(s), cv = $('#map'), g = cv.getContext('2d'), calm = matchMedia('(prefers-reduced-motion:reduce)').matches, D = await (await fetch('data.json')).json();
const P = D.places, B = D.box, rad = Math.PI/180, m = la => Math.asinh(Math.tan(la*rad)), K = 180/Math.PI, WX = B[1] - B[0], WY = (m(B[3]) - m(B[2]))*K, px = lo => lo - B[0], py = la => (m(B[3]) - m(la))*K;
const C = {mine: '#ffb04d', rail: '#dfe9ff', neon: '#ff7f8e', farm: '#a9e08a', road: '#ffe08a', post: '#8fc4ff', home: '#ffd2a8'}, KN = {mine: 'Mines and mills', rail: 'Railroad towns', neon: 'Casinos and hotels', farm: 'Farm towns', road: 'Stations and stops', post: 'Camps and bases', home: 'Towns and neighborhoods'}, LOW = +$('#yr').min, HIGH = +$('#yr').max;
const bg = {}, load = (k, f) => { const i = new Image(); i.onload = () => { bg[k] = i; go(); }; i.src = f; }; load('s', 'relief_s.webp');
let W = 0, H = 0, dpr = 1, s = 1, s0 = 1, cx = WX/2, cy = WY/2, year = 1907, sel = null, near = null, raf = 0, playing = 0;
const X = x => (x - cx)*s + W/2, Y = y => (y - cy)*s + H/2;
for (const p of P) { if (p.la) { p.x = px(p.lo); p.y = py(p.la); } p.g = 0; }
const lit = (p, y = year) => p.a <= y && (p.z ?? 9999) >= y, was = (p, y = year) => (p.z ?? 9999) < y;
const spr = {}; for (const k in C) { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'), r = x.createRadialGradient(64, 64, 0, 64, 64, 64), h = C[k]; r.addColorStop(0, '#fff'); r.addColorStop(.055, '#fff'); r.addColorStop(.1, h); r.addColorStop(.2, h + '70'); r.addColorStop(.5, h + '1c'); r.addColorStop(1, h + '00'); x.fillStyle = r; x.fillRect(0, 0, 128, 128); spr[k] = c; }
const go = () => { raf ||= requestAnimationFrame(paint); };
const poly = (R, close) => { g.beginPath(); for (const r of R) { r.forEach(([a, b], i) => g[i ? 'lineTo' : 'moveTo'](X(px(a)), Y(py(b)))); if (close) g.closePath(); } };
let last = 0;
function paint(t) { cv.parentElement.classList.toggle('close', s > s0*1.5);
  raf = 0; const dt = Math.min(.05, (t - last)/1000 || .016); last = t; let more = false; g.setTransform(dpr, 0, 0, dpr, 0, 0); g.fillStyle = '#04060e'; g.fillRect(0, 0, W, H);
  if (s*dpr > 150 && !bg.ask) { bg.ask = 1; load('b', 'relief.webp'); } const i = (s*dpr > 150 && bg.b) || bg.s || bg.b; if (i) { g.imageSmoothingQuality = 'high'; g.drawImage(i, X(0), Y(0), WX*s, WY*s); }
  for (const w of D.water) if (w.r && w.a <= year && (w.z ?? 9999) >= year) { poly(w.r, true); g.fillStyle = 'rgba(70,120,176,.62)'; g.fill(); }
  poly(D.state, true); g.strokeStyle = 'rgba(190,208,240,.5)'; g.lineWidth = 1.2; g.stroke();
  if (s > s0*1.7 || $('#co').value) for (const [n, r] of Object.entries(D.counties)) { const on = $('#co').value === n; if (!on && s <= s0*1.7) continue; poly(r, true); g.strokeStyle = on ? 'rgba(255,196,107,.9)' : 'rgba(170,190,230,.2)'; g.lineWidth = on ? 1.6 : 1; g.stroke(); }
  g.lineJoin = g.lineCap = 'round';
  for (const r of D.roads) if (r.a <= year && (r.z ?? 9999) >= year) { g.beginPath(); r.s.forEach(([a, b], i) => g[i ? 'lineTo' : 'moveTo'](X(px(b)), Y(py(a)))); g.setLineDash(r.t ? [1, 6] : []); g.strokeStyle = r.t ? 'rgba(255,205,130,.75)' : 'rgba(255,190,110,.26)'; g.lineWidth = r.t ? 2.4 : 2.2; g.stroke(); }
  for (const r of D.rails) for (let k = 1; k < r.s.length; k++) { const [a, b] = [r.s[k - 1], r.s[k]], y0 = Math.max(a[2], b[2]); if (y0 > year) continue; const gone = (r.z ?? 9999) < year, w = Math.min(2.4, 1 + s/s0*.25); g.beginPath(); g.moveTo(X(px(a[1])), Y(py(a[0]))); g.lineTo(X(px(b[1])), Y(py(b[0]))); g.setLineDash(gone ? [2, 6] : []); g.strokeStyle = gone ? 'rgba(190,205,235,.28)' : 'rgba(225,234,255,.72)'; g.lineWidth = w; g.stroke(); }
  g.setLineDash([]); const z = Math.min(2.1, Math.sqrt(s/s0)), Q = $('#co').value;
  for (const p of P) if (p.x !== undefined) { const x = X(p.x), y = Y(p.y); if (was(p) && !(p.g > .02)) { g.beginPath(); g.arc(x, y, 2.3*z, 0, 7); g.strokeStyle = C[p.k] + '88'; g.lineWidth = 1; g.stroke(); } }
  g.globalCompositeOperation = 'lighter';
  for (const p of P) if (p.x !== undefined) {
    const want = lit(p) ? 1 : 0; if (calm) p.g = want; else if (Math.abs(p.g - want) > .01) { p.g += (want - p.g)*Math.min(1, dt*(want ? 5 : 2.4)); more = true; } else p.g = want;
    if (p.g < .02) continue; const x = X(p.x), y = Y(p.y); if (x < -60 || y < -60 || x > W + 60 || y > H + 60) continue; let a = p.g; if (!calm && p.g > .04 && p.g < .82) a *= .35 + .65*Math.random(); if (Q && p.c !== Q) a *= .25;
    const R = (p.page ? 33 : 24)*z*(p.soft ? .82 : 1); g.globalAlpha = a*(p.soft ? .8 : 1); g.drawImage(spr[p.k], x - R, y - R, 2*R, 2*R);
  }
  g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
  const box = ['.name h1', '.name a', '#y', '.zoom'].map(q => { const r = $(q).getBoundingClientRect(), c = cv.getBoundingClientRect(); return [r.left - c.left - 8, r.top - c.top - 6, r.right - c.left + 8, r.bottom - c.top + 6]; }), hit = b => box.some(q => b[0] < q[2] && b[2] > q[0] && b[1] < q[3] && b[3] > q[1]); g.textBaseline = 'middle';
  const say = (t, x, y, o = {}) => { g.font = `${o.w || 600} ${o.f || 14}px Overpass, sans-serif`; const w = g.measureText(t).width, h = (o.f || 14)*.7; for (const [dx, al] of o.c ? [[-w/2, 0]] : [[10, 0], [-w - 10, 0]]) { const b = [x + dx - 3, y - h, x + dx + w + 3, y + h]; if (b[0] < 4 || b[2] > W - 4 || hit(b)) continue; box.push(b); g.lineWidth = 4; g.strokeStyle = 'rgba(4,7,16,.85)'; g.strokeText(t, x + dx, y + 1); g.fillStyle = o.i || '#eef2fa'; g.fillText(t, x + dx, y + 1); return; } };
  if (sel?.x !== undefined) { const x = X(sel.x), y = Y(sel.y); g.beginPath(); g.arc(x, y, 13*z, 0, 7); g.strokeStyle = '#fff'; g.lineWidth = 2; g.stroke(); say(sel.n, x + 6, y, {f: 17, w: 800, i: '#fff'}); }
  if (near && near !== sel) say(near.n, X(near.x), Y(near.y), {f: 16, w: 700, i: '#fff'});
  const top = W < 700 ? 9 : 16, L = P.filter(p => p.x !== undefined && lit(p) && p !== sel && p !== near).sort((a, b) => b.w - a.w); for (const p of s > s0*1.9 ? L : L.slice(0, top)) say(p.n, X(p.x), Y(p.y), {f: s > s0*1.9 ? 15 : 14});
  if (more) go(); else last = 0;
}
const size = () => { const r = cv.getBoundingClientRect(), k = s/s0; W = r.width; H = r.height; dpr = Math.min(2, devicePixelRatio || 1); cv.width = W*dpr; cv.height = H*dpr; s0 = Math.min(W/(WX*.96), H/(WY*.985)); s = s0*(k || 1); if (k === 1) home(); go(); };
const home = () => { s = s0; cx = WX/2 - (W > 760 ? Math.min((W - WX*s)/2/s*.55, 2.1) : 0); cy = WY/2; };
const hold = () => { s = Math.max(s0, Math.min(s0*14, s)); cx = Math.max(-1.5, Math.min(WX + .6, cx)); cy = Math.max(.3, Math.min(WY - .3, cy)); if (s <= s0*1.01) home(); go(); };
const zoom = (k, x = W/2, y = H/2) => { const a = (x - W/2)/s + cx, b = (y - H/2)/s + cy; s = Math.max(s0, Math.min(s0*14, s*k)); cx = a - (x - W/2)/s; cy = b - (y - H/2)/s; hold(); };
const at = (x, y, r) => P.filter(p => p.x !== undefined && (lit(p) || was(p)) && Math.hypot(X(p.x) - x, Y(p.y) - y) < r).sort((a, b) => lit(b) - lit(a) || Math.hypot(X(a.x) - x, Y(a.y) - y) - Math.hypot(X(b.x) - x, Y(b.y) - y));
const pt = new Map(); let moved = 0, gap = 0;
cv.addEventListener('pointerdown', e => { cv.setPointerCapture(e.pointerId); pt.set(e.pointerId, [e.offsetX, e.offsetY]); if (pt.size === 1) moved = 0; });
cv.addEventListener('pointermove', e => { const o = pt.get(e.pointerId); if (!o) { const n = at(e.offsetX, e.offsetY, 14)[0] || null; if (n !== near) { near = n; cv.style.cursor = n ? 'pointer' : 'grab'; go(); } return; } const dx = e.offsetX - o[0], dy = e.offsetY - o[1]; pt.set(e.pointerId, [e.offsetX, e.offsetY]); moved += Math.abs(dx) + Math.abs(dy); if (pt.size === 2) { const [a, b] = [...pt.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (gap) zoom(d/gap, (a[0] + b[0])/2, (a[1] + b[1])/2); gap = d; } else if (s > s0*1.01) { cx -= dx/s; cy -= dy/s; hold(); } });
const up = e => { const one = pt.size === 1; pt.delete(e.pointerId); gap = 0; if (e.type === 'pointerup' && one && moved < 8) { const t = e.pointerType === 'touch' ? 24 : 15, a = at(e.offsetX, e.offsetY, t); if (a.length === 1 || (a.length && s >= s0*9)) open(a[0]); else if (a.length) { group = a; shut(); list(); if (s < s0*6) zoom(2.6, e.offsetX, e.offsetY); if (innerWidth <= 920) $('#places').scrollIntoView({behavior: calm ? 'auto' : 'smooth'}); } } };
cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up); cv.addEventListener('wheel', e => { e.preventDefault(); zoom(Math.exp(-e.deltaY*.0016), e.offsetX, e.offsetY); }, {passive: false});
cv.addEventListener('keydown', e => { const d = 60/s, k = {ArrowLeft: [-d, 0], ArrowRight: [d, 0], ArrowUp: [0, -d], ArrowDown: [0, d]}[e.key]; if (k) { cx += k[0]; cy += k[1]; hold(); } else if (e.key === '+' || e.key === '=') zoom(1.4); else if (e.key === '-') zoom(1/1.4); else return; e.preventDefault(); });
$('#zi').onclick = () => zoom(1.6); $('#zo').onclick = () => zoom(1/1.6); $('#zh').onclick = () => { home(); go(); };
function el(t, o = {}, ...c) { const e = document.createElement(t); for (const k in o) k === 'class' ? e.className = o[k] : k === 'text' ? e.textContent = o[k] : k === 'on' ? e.onclick = o[k] : e.setAttribute(k, o[k]); e.append(...c.filter(x => x != null)); return e; }
const span = p => p.z ? (p.a === p.z ? `${p.a}` : `${p.a} to ${p.z}`) : `From ${p.a}`, big = s => s ? s[0].toUpperCase() + s.slice(1) : '';
let group = null, more = false;
function list() {
  const q = $('#q').value.trim().toLowerCase(), c = $('#co').value; let A = P.filter(p => (!c || p.c === c) && (!q || `${p.n} ${p.c} ${p.t}`.toLowerCase().includes(q))), h, l = '';
  if (group && !q) { A = group; h = 'Right here'; } else if (q) { h = `${A.length} found`; } else { A = A.filter(p => lit(p)); h = c ? `${c}${c === 'Carson City' ? '' : ' County'}, ${year}` : `Lit in ${year}`; }
  A = [...A].sort((a, b) => lit(b) - lit(a) || (group ? 0 : b.w - a.w || a.n.localeCompare(b.n))); if (!A.length) l = q ? 'Nothing here by that name yet.' : 'No light from this list in that year. Try moving it.';
  const N = more || q ? 400 : 14; $('#ph').textContent = h; $('#lead').textContent = l; $('#lead').hidden = !l;
  $('#list').replaceChildren(...A.slice(0, N).map(p => el('li', {}, el('button', {type: 'button', class: lit(p) ? '' : 'out', style: `--c:${C[p.k]}`, on: () => open(p)}, el('i'), el('span', {}, el('b', {text: p.n}), el('small', {text: p.c === 'Carson City' ? p.c : p.c + ' County'})), el('span', {text: span(p)})))));
  $('#all').hidden = A.length <= N; $('#all').textContent = `Show all ${A.length}`;
}
function shut() { sel = null; $('#card').hidden = true; $('#browse').hidden = false; go(); }
const fig = f => el('figure', {class: f.w > f.h*2.6 ? 'pano' : ''}, el(f.w > f.h*2.6 ? 'div' : 'span', {tabIndex: f.w > f.h*2.6 ? 0 : -1}, el('img', {src: f.f, alt: f.s, width: f.w, height: f.h})), el('figcaption', {}, `${f.s} ${f.d ? big(f.d) + '. ' : ''}`, el('a', {href: f.u, text: f.c}), f.l ? `. ${f.l}.` : ''));
function open(p, quiet) {
  sel = p; if (!lit(p) && p.a) set(Math.max(LOW, Math.min(HIGH, p.z ? Math.round((p.a + p.z)/2) : p.a + 5)), true); const c = $('#card'), f = p.pics.find(q => q.f), m = p.pics.filter(q => q.f && q !== f), r = p.pics.filter(q => !q.f);
  c.replaceChildren(...[el('button', {type: 'button', class: 'back', text: 'Back to the map', on: () => { shut(); cv.focus({preventScroll: true}); }}),
    f && fig(f),
    el('h2', {text: p.n}), el('p', {class: 'when', text: `${span(p)}. ${p.c === 'Carson City' ? p.c : p.c + ' County'}`}), p.page && el('a', {class: 'btn', href: `../${p.page}/index.html`, text: 'Walk in'}), el('p', {text: p.t}),
    p.voice && el('blockquote', {}, `“${p.voice.quote}”`, el('cite', {}, el('a', {href: p.voice.url, text: p.voice.who}))), ...m.map(fig), p.now && el('p', {}, el('b', {text: 'Today: '}), p.now), (p.notes.length || p.open) && el('p', {class: 'q', text: [...p.notes.map(n => big(n).replace(/\.?$/, '.')), p.open && `Note: ${p.open.replace(/\.?$/, '.')}`].filter(Boolean).join(' ')}),
    (r.length || p.films.length) && el('h3', {text: 'More to see'}), (r.length || p.films.length) && el('ul', {}, ...r.map(q => el('li', {}, el('a', {href: q.u, text: q.s || q.c}), q.s ? ` ${q.c}` : '')), ...p.films.map(q => el('li', {}, el('a', {href: q.url, text: q.title}), ' Film'))),
    p.src.length && el('h3', {text: 'Sources'}), p.src.length && el('ul', {}, ...p.src.map(q => el('li', {}, el('a', {href: q[1], text: q[0]}))))].filter(Boolean));
  c.hidden = false; $('#browse').hidden = true; c.parentElement.scrollTop = 0; if (p.x !== undefined && !quiet) { s = Math.max(s, s0*2.6); cx = p.x; cy = p.y; hold(); } if (!quiet) { history.replaceState(null, '', '#' + p.id); if (innerWidth <= 920) c.scrollIntoView({behavior: calm ? 'auto' : 'smooth'}); } go();
}
function set(y, keep) {
  year = y; $('#yr').value = y; $('#y').textContent = y; const n = P.filter(p => lit(p)).length; $('#n').textContent = `${n} ${n === 1 ? 'light' : 'lights'} on`; $('#yr').setAttribute('aria-valuetext', `${y}, ${n} places lit`);
  const M = D.moments.filter(q => q.y <= y).at(-1) || D.moments[0]; if (M) { const b = $('#mom'); b.replaceChildren(el('b', {text: `${M.y}. `}), M.t, ...(M.u[0] ? [' ', el('a', {href: M.u[0][1], text: 'Source'})] : [])); }
  for (const b of document.querySelectorAll('[data-a]')) b.setAttribute('aria-pressed', +b.dataset.a <= y && y <= +b.dataset.z); if (!keep && !sel) { group = null; if (!playing || y % 3 === 0) list(); } go();
}
const stop = () => { clearInterval(playing); playing = 0; $('#play').textContent = 'Play the years'; list(); };
$('#play').onclick = () => { if (playing) return stop(); if (sel) shut(); if (year >= HIGH) set(LOW); $('#play').textContent = 'Stop'; playing = setInterval(() => { if (year >= HIGH) return stop(); set(year + 1); }, calm ? 900 : 330); };
$('#yr').oninput = e => { if (playing) stop(); if (sel) shut(); set(+e.target.value); }; for (const b of document.querySelectorAll('[data-a]')) b.onclick = () => { if (playing) stop(); if (sel) shut(); set(+b.dataset.y); };
$('#q').oninput = () => { group = null; list(); }; $('#co').onchange = () => { group = null; list(); const r = D.counties[$('#co').value]; if (r) { const a = r.flat(), xs = a.map(q => px(q[0])), ys = a.map(q => py(q[1])), w = Math.max(...xs) - Math.min(...xs), h = Math.max(...ys) - Math.min(...ys); cx = (Math.max(...xs) + Math.min(...xs))/2; cy = (Math.max(...ys) + Math.min(...ys))/2; s = Math.min(W/w, H/h)*.8; hold(); } else { home(); go(); } }; $('#all').onclick = () => { more = true; list(); };
addEventListener('keydown', e => { if (e.key === 'Escape' && sel) shut(); });
{ const h = [...Array(HIGH - LOW + 1)].map((_, i) => P.filter(p => lit(p, LOW + i)).length), M = Math.max(...h), w = h.length; $('#yr').style.setProperty('--bars', `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 ${w} 100' preserveAspectRatio='none'><path fill='#2a3a66' d='M0 100${h.map((v, i) => `V${100 - v/M*96}H${i + 1}`).join('')}V100Z'/></svg>`)}")`); }
new ResizeObserver(size).observe(cv.parentElement); size(); await document.fonts.ready; set(1907); const h = P.find(p => p.id === location.hash.slice(1)); if (h) open(h); else list();
window.fuller?.($('.app'), $('#full'));
