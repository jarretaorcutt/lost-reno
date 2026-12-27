// Nevada at night, year by year. Every place is a light: on while somebody was living, working or staying up late there.
const $ = s => document.querySelector(s), cv = $('#map'), g = cv.getContext('2d'), calm = matchMedia('(prefers-reduced-motion:reduce)').matches, D = await (await fetch('map.json')).json();
const P = D.places, B = D.box, rad = Math.PI/180, m = la => Math.asinh(Math.tan(la*rad)), K = 180/Math.PI, WX = B[1] - B[0], WY = (m(B[3]) - m(B[2]))*K, px = lo => lo - B[0], py = la => (m(B[3]) - m(la))*K;
const C = {mine: '#ffb04d', rail: '#dfe9ff', neon: '#ff7f8e', farm: '#a9e08a', road: '#ffe08a', post: '#8fc4ff', home: '#ffd2a8'}, KN = {mine: 'Mines and mills', rail: 'Railroad towns', neon: 'Casinos and hotels', farm: 'Farm towns', road: 'Stations and stops', post: 'Camps and bases', home: 'Towns and neighborhoods'}, LOW = +$('#yr').min, HIGH = +$('#yr').max;
const bg = {}, load = (k, f) => { const i = new Image(); i.onload = () => { bg[k] = i; go(); }; i.src = f; }; load('s', 'relief_s.webp');
let W = 0, H = 0, dpr = 1, s = 1, s0 = 1, cx = WX/2, cy = WY/2, year = 1907, sel = null, near = null, raf = 0, playing = 0;
const X = x => (x - cx)*s + W/2, Y = y => (y - cy)*s + H/2;
for (const p of P) { if (p.la) { p.x = px(p.lo); p.y = py(p.la); } p.g = 0; }
// a place can come back: sp holds every stretch of years it was alive
for (const p of P) { p.sp = p.sp?.length ? p.sp : [[p.a, p.z]]; p.last = Math.max(...p.sp.map(q => q[1] ?? 9999)); }
const lit = (p, y = year) => p.sp.some(q => q[0] <= y && (q[1] ?? 9999) >= y), was = (p, y = year) => p.a <= y && !lit(p, y), ended = (p, y = year) => Math.max(...p.sp.map(q => q[1] ?? 9999).filter(z => z < y)), next = (p, y = year) => p.sp.find(q => q[0] > y)?.[0];
let LB = [], few = null;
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
  LB = []; const say = (t, x, y, o = {}) => { g.font = `${o.w || 600} ${o.f || 14}px Overpass, sans-serif`; const w = g.measureText(t).width, h = (o.f || 14)*.7; for (const [dx, al] of o.c ? [[-w/2, 0]] : [[10, 0], [-w - 10, 0]]) { const b = [x + dx - 3, y - h, x + dx + w + 3, y + h]; if (b[0] < 4 || b[2] > W - 4 || hit(b)) continue; box.push(b); o.p && LB.push([b, o.p]); g.lineWidth = 4; g.strokeStyle = 'rgba(4,7,16,.85)'; g.strokeText(t, x + dx, y + 1); g.fillStyle = o.i || '#eef2fa'; g.fillText(t, x + dx, y + 1); return; } };
  if (sel?.x !== undefined) { const x = X(sel.x), y = Y(sel.y); g.beginPath(); g.arc(x, y, 13*z, 0, 7); g.strokeStyle = '#fff'; g.lineWidth = 2; g.stroke(); say(sel.n, x + 6, y, {f: 17, w: 800, i: '#fff', p: sel}); }
  if (near && near !== sel) say(near.n, X(near.x), Y(near.y), {f: 16, w: 700, i: '#fff', p: near});
  const top = W < 700 ? 9 : 16, nigh = s > s0*1.9, L = P.filter(p => p.x !== undefined && lit(p) && p !== sel && p !== near).sort((a, b) => b.w - a.w), out = P.filter(p => p.x !== undefined && p !== sel && p !== near && (p.sp.some(q => q[1] === year) || (was(p) && year - ended(p) < 6))).sort((a, b) => b.w - a.w);
  for (const p of out.slice(0, W < 700 ? 4 : 7)) say(lit(p) ? p.n : `${p.n}, dark since ${ended(p)}`, X(p.x), Y(p.y), {f: 14, w: lit(p) ? 700 : 400, i: lit(p) ? '#ffa48e' : '#aebbd8', p});
  for (const p of nigh ? L : L.slice(0, top)) say(p.n, X(p.x), Y(p.y), {f: nigh ? 15 : 14, p});
  if (nigh) for (const p of P) if (p.x !== undefined && was(p) && p !== sel && p !== near && !out.includes(p)) say(p.n, X(p.x), Y(p.y), {f: 14, w: 400, i: '#94a3c4', p});
  put();
  if (more) go(); else last = 0;
}
const size = () => { const r = cv.getBoundingClientRect(), k = s/s0; W = r.width; H = r.height; dpr = Math.min(2, devicePixelRatio || 1); cv.width = W*dpr; cv.height = H*dpr; s0 = Math.min(W/(WX*.96), H/(WY*.985)); s = s0*(k || 1); if (k === 1) home(); go(); };
const wide = () => W > 700, home = () => { s = s0; cx = WX/2 - (W > 760 ? Math.min((W - WX*s)/2/s*.55, 2.1) : 0); cy = WY/2; };
const hold = () => { s = Math.max(s0, Math.min(s0*14, s)); cx = Math.max(-1.5, Math.min(WX + .6, cx)); cy = Math.max(.3, Math.min(WY - .3, cy)); if (s <= s0*1.01) home(); go(); };
const zoom = (k, x = W/2, y = H/2) => { const a = (x - W/2)/s + cx, b = (y - H/2)/s + cy; s = Math.max(s0, Math.min(s0*14, s*k)); cx = a - (x - W/2)/s; cy = b - (y - H/2)/s; hold(); };
const at = (x, y, r) => P.filter(p => p.x !== undefined && (lit(p) || was(p)) && Math.hypot(X(p.x) - x, Y(p.y) - y) < r).sort((a, b) => lit(b) - lit(a) || Math.hypot(X(a.x) - x, Y(a.y) - y) - Math.hypot(X(b.x) - x, Y(b.y) - y));
const pt = new Map(); let moved = 0, gap = 0;
cv.addEventListener('pointerdown', e => { cv.setPointerCapture(e.pointerId); pt.set(e.pointerId, [e.offsetX, e.offsetY]); if (pt.size === 1) moved = 0; });
cv.addEventListener('pointermove', e => { const o = pt.get(e.pointerId); if (!o) { const n = pick(e.offsetX, e.offsetY, 14)[0] || null; if (n !== near) { near = n; cv.style.cursor = n ? 'pointer' : 'grab'; go(); } return; } const dx = e.offsetX - o[0], dy = e.offsetY - o[1]; pt.set(e.pointerId, [e.offsetX, e.offsetY]); moved += Math.abs(dx) + Math.abs(dy); if (pt.size === 2) { const [a, b] = [...pt.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (gap) zoom(d/gap, (a[0] + b[0])/2, (a[1] + b[1])/2); gap = d; } else if (s > s0*1.01) { cx -= dx/s; cy -= dy/s; hold(); } });
// a tap finds the light under the finger first, then the name, then whatever is close by
const pick = (x, y, r) => { const a = at(x, y, r); if (a.length && Math.hypot(X(a[0].x) - x, Y(a[0].y) - y) < 8 && a.filter(p => Math.hypot(X(p.x) - x, Y(p.y) - y) < 12).length === 1) return [a[0]]; const l = LB.find(([b]) => x >= b[0] - 2 && x <= b[2] + 2 && y >= b[1] - 7 && y <= b[3] + 7); return l ? [l[1]] : a; };
const up = e => { const one = pt.size === 1; pt.delete(e.pointerId); gap = 0; if (e.type === 'pointerup' && one && moved < 8) { if (playing) stop(); const a = pick(e.offsetX, e.offsetY, e.pointerType === 'touch' ? 24 : 15); if (a.length === 1) open(a[0], 1); else if (a.length) many(a, `${a.length} places right here`, e.offsetX, e.offsetY); else shut(); } };
cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up); cv.addEventListener('wheel', e => { e.preventDefault(); zoom(Math.exp(-e.deltaY*.0016), e.offsetX, e.offsetY); }, {passive: false});
cv.addEventListener('keydown', e => { const d = 60/s, k = {ArrowLeft: [-d, 0], ArrowRight: [d, 0], ArrowUp: [0, -d], ArrowDown: [0, d]}[e.key]; if (k) { cx += k[0]; cy += k[1]; hold(); } else if (e.key === '+' || e.key === '=') zoom(1.4); else if (e.key === '-') zoom(1/1.4); else return; e.preventDefault(); });
$('#zi').onclick = () => zoom(1.6); $('#zo').onclick = () => zoom(1/1.6); $('#zh').onclick = () => { home(); go(); };
function el(t, o = {}, ...c) { const e = document.createElement(t); for (const k in o) k === 'class' ? e.className = o[k] : k === 'text' ? e.textContent = o[k] : k === 'on' ? e.onclick = o[k] : e.setAttribute(k, o[k]); e.append(...c.filter(x => x != null)); return e; }
const span = p => p.z ? (p.a === p.z ? `${p.a}` : `${p.a} to ${p.z}`) : `From ${p.a}`, big = s => s ? s[0].toUpperCase() + s.slice(1) : '';
let more = false;
function list() {
  const q = $('#q').value.trim().toLowerCase(), c = $('#co').value; let A = P.filter(p => (!c || p.c === c) && (!q || `${p.n} ${p.c} ${p.t}`.toLowerCase().includes(q))), h, l = '';
  if (q) { h = `${A.length} found`; } else { A = A.filter(p => lit(p)); h = c ? `${c}${c === 'Carson City' ? '' : ' County'}, ${year}` : `Lit in ${year}`; }
  A = [...A].sort((a, b) => lit(b) - lit(a) || (b.w - a.w || a.n.localeCompare(b.n))); if (!A.length) l = q ? 'Nothing here by that name yet.' : 'No light from this list in that year. Try moving it.';
  const N = more || q ? 400 : 14; $('#ph').textContent = h; $('#lead').textContent = l; $('#lead').hidden = !l;
  $('#list').replaceChildren(...A.slice(0, N).map(p => el('li', {}, el('button', {type: 'button', class: lit(p) ? '' : 'out', style: `--c:${C[p.k]}`, on: () => open(p)}, el('i'), el('span', {}, el('b', {text: p.n}), el('small', {text: p.c === 'Carson City' ? p.c : p.c + ' County'})), el('span', {text: span(p)})))));
  $('#all').hidden = A.length <= N; $('#all').textContent = `Show all ${A.length}`;
}
const pop = $('#pop'), where = p => p.c === 'Carson City' ? p.c : p.c + ' County', spans = p => p.sp.map(q => q[1] === q[0] ? `${q[0]}` : `${q[0]} to ${q[1] ?? 'now'}`).join(', ');
function shut() { sel = few = null; pop.hidden = true; if (s <= s0*1.01) home(); go(); }
// beside the light on a wide screen, along the bottom on a phone
function put() { if (pop.hidden || !wide()) { pop.style.left = pop.style.top = ''; return; } const q = few || sel, w = pop.offsetWidth, h = pop.offsetHeight, x = few ? few.x : X(sel.x), y = few ? few.y : Y(sel.y), l = x + 34 + w < W - 72 ? x + 34 : x - w - 34; pop.style.left = `${Math.max(12, Math.min(W - w - 12, l))}px`; pop.style.top = `${Math.max(12, Math.min(H - h - 12, y - h*.4))}px`; }
const seen = () => { const r = cv.parentElement.getBoundingClientRect(); if (r.top < -40 || r.bottom > innerHeight + r.height*.35) cv.parentElement.scrollIntoView({behavior: calm ? 'auto' : 'smooth', block: 'end'}); };
const shutter = () => el('button', {type: 'button', class: 'x', 'aria-label': 'Close', text: '\u00d7', on: () => { shut(); cv.focus({preventScroll: true}); }});
function state(p) { const n = next(p); return lit(p) ? (p.sp.some(q => q[1] === year) ? `${year}: its last year` : `Lit in ${year}`) : p.a > year ? `Not here yet in ${year}` : `Dark since ${ended(p)}` + (n ? `. It comes back in ${n}` : ''); }
function open(p, tap) {
  sel = p; few = null; near = null; const f = p.f, u = p.page ? `../${p.page}/index.html` : `${p.u}.html`;
  if (p.a > year && !tap) set(p.a, true);
  pop.replaceChildren(...[shutter(), f && el('a', {class: 'im', href: u, tabIndex: -1}, el('img', {src: f.f, alt: f.s, width: f.w, height: f.h})), el('div', {class: 'tx'}, el('h2', {}, el('a', {href: u, text: p.n})), el('p', {class: 'when', text: `${spans(p)}. ${where(p)}`}), el('p', {class: `st ${lit(p) ? 'on' : ''}`, text: state(p)}), el('p', {text: p.t}), ...(p.why ? [el('p', {}, el('b', {text: 'Why it went dark. '}), p.why)] : []), f && el('p', {class: 'cr'}, 'Picture: ', el('a', {href: f.u, text: f.c}), f.l ? `, ${f.l}` : ''))].filter(Boolean), el('a', {class: 'btn', href: u, text: p.page ? 'Walk in' : 'Read its whole story'}));
  pop.hidden = false; pop.scrollTop = 0; pop.setAttribute('aria-label', p.n);
  if (p.x !== undefined) { if (!tap) { s = Math.max(s, s0*2.6); cx = p.x; cy = p.y; hold(); } if (!wide() && Y(p.y) > H*.26) cy = p.y + (H/2 - H*.2)/s; }
  if (innerWidth <= 920) seen(); history.replaceState(null, '', '#' + p.id); go(); if (!tap) pop.focus({preventScroll: true});
}
function many(A, t, x = W/2, y = H/2) { sel = null; few = {x, y}; A = [...A].sort((a, b) => lit(b) - lit(a) || b.w - a.w);
  pop.replaceChildren(shutter(), el('div', {class: 'tx'}, el('h2', {text: t}), el('ul', {class: 'pick'}, ...A.map(p => el('li', {}, el('button', {type: 'button', class: lit(p) ? '' : 'out', style: `--c:${C[p.k]}`, on: () => open(p, 1)}, el('i'), el('b', {text: p.n}), el('span', {text: spans(p)})))))), el('button', {type: 'button', class: 'btn', text: 'Zoom in here', on: () => { few = null; pop.hidden = true; zoom(3, x, y); }})); pop.hidden = false; pop.scrollTop = 0; if (innerWidth <= 920) seen(); go(); }
// what came on and what went dark this year: every name opens its story
function news() { const A = P.filter(p => p.sp.some(q => q[0] === year)).sort((a, b) => b.w - a.w), Z = P.filter(p => p.sp.some(q => q[1] === year)).sort((a, b) => b.w - a.w), N = innerWidth < 700 ? 2 : 3;
  const row = (h, L, c) => el('p', {class: c}, el('b', {text: h}), ...(L.length ? L.slice(0, L.length > N + 1 ? N : N + 1).map(p => el('button', {type: 'button', text: p.n, on: () => { if (playing) stop(); open(p, p.x !== undefined && s <= s0*1.05 ? 1 : 0); }})) : [el('span', {text: 'Nothing on this map'})]), L.length > N + 1 ? el('button', {type: 'button', text: `${L.length - N} more`, on: () => { if (playing) stop(); many(L, `${h} ${year}`); }}) : null);
  $('#ev').replaceChildren(row('Came on in', A, 'on'), row('Went dark in', Z, 'off')); for (const b of document.querySelectorAll('#ev p>b')) b.textContent += ` ${year}`; }
function set(y, keep) {
  year = y; $('#yr').value = y; $('#y').textContent = y; const n = P.filter(p => lit(p)).length; $('#n').textContent = `${n} ${n === 1 ? 'light' : 'lights'} on`; $('#yr').setAttribute('aria-valuetext', `${y}, ${n} places lit`);
  const M = D.moments.filter(q => q.y <= y).at(-1) || D.moments[0]; if (M) { const b = $('#mom'); b.replaceChildren(el('b', {text: `${M.y}. `}), M.t, ...(M.u[0] ? [' ', el('a', {href: M.u[0][1], text: 'Source'})] : [])); }
  for (const b of document.querySelectorAll('[data-a]')) b.setAttribute('aria-pressed', +b.dataset.a <= y && y <= +b.dataset.z); news(); if (!keep) { if (!playing || y % 3 === 0) list(); } go();
}
const stop = () => { clearInterval(playing); playing = 0; $('#play').textContent = 'Play the years'; list(); };
$('#play').onclick = () => { if (playing) return stop(); if (!pop.hidden) shut(); if (year >= HIGH) set(LOW); $('#play').textContent = 'Stop'; playing = setInterval(() => { if (year >= HIGH) return stop(); set(year + 1); }, calm ? 900 : 430); };
$('#yr').oninput = e => { if (playing) stop(); if (!pop.hidden) shut(); set(+e.target.value); }; for (const b of document.querySelectorAll('[data-a]')) b.onclick = () => { if (playing) stop(); if (!pop.hidden) shut(); set(+b.dataset.y); };
$('#q').oninput = () => { list(); }; $('#co').onchange = () => { list(); const r = D.counties[$('#co').value]; if (r) { const a = r.flat(), xs = a.map(q => px(q[0])), ys = a.map(q => py(q[1])), w = Math.max(...xs) - Math.min(...xs), h = Math.max(...ys) - Math.min(...ys); cx = (Math.max(...xs) + Math.min(...xs))/2; cy = (Math.max(...ys) + Math.min(...ys))/2; s = Math.min(W/w, H/h)*.8; hold(); } else { home(); go(); } }; $('#all').onclick = () => { more = true; list(); };
addEventListener('keydown', e => { if (e.key === 'Escape' && !pop.hidden) shut(); });
{ const h = [...Array(HIGH - LOW + 1)].map((_, i) => P.filter(p => lit(p, LOW + i)).length), M = Math.max(...h), w = h.length; $('#yr').style.setProperty('--bars', `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 ${w} 100' preserveAspectRatio='none'><path fill='#2a3a66' d='M0 100${h.map((v, i) => `V${100 - v/M*96}H${i + 1}`).join('')}V100Z'/></svg>`)}")`); }
new ResizeObserver(size).observe(cv.parentElement); size(); await document.fonts.ready; set(1907); const h = P.find(p => p.id === location.hash.slice(1)); list(); if (h) open(h);
window.fuller?.($('.app'), $('#full'));
