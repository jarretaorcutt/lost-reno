// The valley, year by year. Pictures are lined up in Web Mercator; places switch on and off with the year.
const $ = s => document.querySelector(s), cv = $('#map'), g = cv.getContext('2d'), still = matchMedia('(prefers-reduced-motion:reduce)').matches;
const D = await (await fetch('data.json')).json(), MO = JSON.parse($('#mo').textContent);
const R = 6378137, mx = lon => R*lon*Math.PI/180, my = lat => R*Math.log(Math.tan(Math.PI/4 + lat*Math.PI/360));
const P2 = ([a, b]) => [mx(a), my(b)];
for (const f of D.f) { f.n = f.n.replace(/ \((today's street line|as mapped in \d+)\)/, '').replace(/^(W |E )?4th St$/, (m, d) => `${d === 'W ' ? 'West ' : d === 'E ' ? 'East ' : ''}Fourth Street`); f.m = f.g === 'p' ? P2(f.c) : f.c.map(r => r.map(P2)); if (f.g !== 'p') { let a = 1e9, b = 1e9, c = -1e9, d = -1e9; for (const r of f.m) for (const [x, y] of r) { a = Math.min(a, x); b = Math.min(b, y); c = Math.max(c, x); d = Math.max(d, y); } f.bb = [a, b, c, d]; } }
const V = D.base.filter(b => b.frame === 'valley').sort((a, b) => a.year - b.year), S = D.base.filter(b => b.frame === 'sparks').sort((a, b) => a.year - b.year), C = D.base.filter(b => b.frame === 'city').sort((a, b) => a.year - b.year);
const F = V[0].b, MID = [(F[0] + F[2])/2, (F[1] + F[3])/2];
let tour = 0, was = 0, W = 0, H = 0, dpr = 1, s = .05, cx = MID[0], cy = MID[1], year = 1946, sel = null, ink = 0, fade = null, shown = null;
const off = new Set(), X = x => (x - cx)*s + W/2, Y = y => H/2 - (y - cy)*s, IX = x => (x - W/2)/s + cx, IY = y => cy - (y - H/2)/s;
const imgs = new Map(), img = n => { let i = imgs.get(n); if (!i) { i = new Image(); i.onload = () => { i.ok = 1; draw(); }; i.src = `t/${n}.webp`; imgs.set(n, i); } return i.ok ? i : null; };
const last = (L, y) => { let r = L[0]; for (const b of L) if (b.year <= y) r = b; return r; };
let raf = 0; const draw = () => { raf ||= requestAnimationFrame(paint); };

function base(b, a) {  // one lined up picture: the small copy first, the sharp pieces over it when they are needed
  g.globalAlpha = a; const [x0, y0, x1, y1] = b.b, k = (x1 - x0)/b.w;
  if (b.frame !== 'sparks') { const i = img(b.id + '_0'); if (i) g.drawImage(i, X(x0), Y(y1), (x1 - x0)*s, (y1 - y0)*s); }
  if (b.frame === 'sparks' || s*dpr > (b.frame === 'city' ? .24 : .078)) for (const [tx, ty] of b.tiles) {
    const l = x0 + tx*b.t*k, t = y1 - ty*b.t*k, w = Math.min(b.t, b.w - tx*b.t)*k, h = Math.min(b.t, b.h - ty*b.t)*k;
    if (X(l) > W || X(l + w) < 0 || Y(t) > H || Y(t - h) < 0) continue; const i = img(`${b.id}_${tx}_${ty}`); if (i) g.drawImage(i, X(l), Y(t), w*s + .6, h*s + .6);
  }
  g.globalAlpha = 1;
}
const under = b => b.part ? [...V].reverse().find(q => q.year < b.year && !q.part) : null;
function pictures() { const v = last(V, year), q = last(S, year), sp = q.year <= year && q.year >= v.year && s*dpr > .16 && inFrame(q) ? q : null, c = last(C, year); return {v, sp, u: under(v), c: c.year <= year && c.year >= v.year ? c : null}; }
const inFrame = b => X(b.b[0]) < W && X(b.b[2]) > 0 && Y(b.b[3]) < H && Y(b.b[1]) > 0;
const live = f => { const a = f.a ?? null, b = f.b ?? 9999; if (a === null) return false; if (f.k === 'flood') return year >= a && year <= Math.max(b, a); return f.s ? year >= a - 2 && year <= b + 2 : year >= a && year <= b; };
const on = f => (!tour || f.y === 'ours' || f.y === 'add' && year < 1920) && !off.has(f.y) && live(f) && (!f.s || s > .32);
const path = f => { g.beginPath(); for (const r of f.m) { r.forEach(([x, y], i) => i ? g.lineTo(X(x), Y(y)) : g.moveTo(X(x), Y(y))); if (f.g === 'a') g.closePath(); } };
const vis = f => f.g === 'p' ? (f.x = X(f.m[0]), f.v = Y(f.m[1]), f.x > -20 && f.x < W + 20 && f.v > -20 && f.v < H + 20) : X(f.bb[0]) < W && X(f.bb[2]) > 0 && Y(f.bb[3]) < H && Y(f.bb[1]) > 0;
const DOT = {town: '#ffcf5a', river: '#9fe0ff', road: '#ff8a5c', rail: '#fff', air: '#fff', water: '#a8ecff'};
let seen = [];
function paint() {
  raf = 0; g.setTransform(dpr, 0, 0, dpr, 0, 0); g.fillStyle = '#e9dfc4'; g.fillRect(0, 0, W, H); g.imageSmoothingQuality = 'high';
  const P = pictures(), key = P.v.id + (P.sp?.id || '') + (P.c?.id || ''); if (shown?.key !== key) { fade = shown && !still ? {from: shown.P, t: performance.now()} : null; shown = {key, P}; caption(P); }
  const all = (p, a) => { if (p.u) base(p.u, a*.34); base(p.v, a); if (p.sp) base(p.sp, a); if (p.c) base(p.c, a); };
  if (fade) { const k = Math.min(1, (performance.now() - fade.t)/520); all(fade.from, 1); all(P, k); if (k < 1) draw(); else fade = null; } else all(P, 1);
  seen = D.f.filter(f => on(f) && vis(f)); const z = Math.min(2.2, Math.max(.7, Math.sqrt(s/.09))); g.lineJoin = g.lineCap = 'round';
  for (const f of seen) if (f.g === 'a') {
    path(f); if (f.k === 'farm') { const un = f.z && year > 1956; if (!un) { g.fillStyle = 'rgba(74,140,58,.30)'; g.fill('evenodd'); } g.strokeStyle = `rgba(214,238,170,${un ? .6 : .42})`; g.lineWidth = un ? 1 : .7; if (un) g.setLineDash([3, 5]); g.stroke(); g.setLineDash([]); }
    else if (f.k === 'addition') { const nu = tour ? f.a > was : f.a > year - 2; if (year < 1920) { g.fillStyle = nu ? 'rgba(196,52,24,.5)' : 'rgba(150,62,36,.24)'; g.fill('evenodd'); } g.strokeStyle = nu ? '#a81f10' : '#8a3a22'; g.lineWidth = nu ? 2.2 : 1.3; if (f.v) g.setLineDash([6, 4]); g.stroke(); g.setLineDash([]); }
    else if (f.k === 'flood') { g.fillStyle = 'rgba(32,120,196,.5)'; g.fill('evenodd'); }
    else { g.fillStyle = f.y === 'rail' ? 'rgba(255,240,214,.26)' : f.y === 'road' ? 'rgba(232,82,36,.3)' : 'rgba(255,190,60,.24)'; g.fill('evenodd'); g.strokeStyle = f.y === 'rail' ? '#fff3dc' : f.y === 'road' ? '#ff7a45' : '#ffcf5a'; g.lineWidth = 1.5; g.stroke(); }
  }
  for (const f of seen) if (f.g === 'l') {
    path(f); const c = {water: ['#0c3b52', '#74d4f2', 2], road: ['#3a130a', '#ff6a33', 3], rail: ['#1a1410', '#fff3dc', 2.4], air: ['#33240f', '#fff', 3.2]}[f.y] || ['#222', '#ffcf5a', 2];
    g.strokeStyle = c[0]; g.lineWidth = c[2]*z + 2; g.stroke(); g.strokeStyle = c[1]; g.lineWidth = c[2]*z; if (f.y === 'rail') g.setLineDash([7*z, 5*z]); g.stroke(); g.setLineDash([]);
  }
  for (const f of seen) if (f.g === 'p' && f.y !== 'ours') { const r = f.s ? 2.6 : Math.min(6, 3 + z); g.beginPath(); f.k === 'bridge' ? g.rect(f.x - r, f.v - r*.7, r*2, r*1.4) : g.arc(f.x, f.v, f.k === 'flood' ? r*2 : r, 0, 7); g.fillStyle = f.k === 'flood' ? 'rgba(32,120,196,.75)' : DOT[f.y] || '#ffcf5a'; g.fill(); g.strokeStyle = '#2a1d0e'; g.lineWidth = 1.4; g.stroke(); }
  const taken = [], label = (t, x, y, font, big) => { g.font = font; const w = g.measureText(t).width, q = [x - 3, y - 11, x + w + 4, y + 7]; if (q[2] > W || taken.some(b => q[0] < b[2] && q[2] > b[0] && q[1] < b[3] && q[3] > b[1])) return; taken.push(q); g.lineWidth = big ? 4 : 3.4; g.strokeStyle = 'rgba(28,18,8,.86)'; g.strokeText(t, x, y + 3); g.fillStyle = big ? '#ffe9b0' : '#fff'; g.fillText(t, x, y + 3); };
  for (const f of seen) if (f.y === 'ours') { g.beginPath(); g.moveTo(f.x, f.v); g.lineTo(f.x - 7, f.v - 15); g.arc(f.x, f.v - 18, 7.6, Math.PI*.86, Math.PI*.14); g.closePath(); g.fillStyle = '#c0281f'; g.fill(); g.strokeStyle = '#fff1d0'; g.lineWidth = 2; g.stroke(); label(f.n, f.x + 12, f.v - 16, '700 16px "Archivo Narrow",sans-serif', 1); }
  const lines = seen.filter(f => f.g !== 'p' && f.k !== 'farm' && f.k !== 'flood'); for (const f of lines) if (s > (f.g === 'l' ? .05 : .16)) { let r = f.m[0], p = r[r.length >> 1]; if (f.g === 'a') p = [(f.bb[0] + f.bb[2])/2, (f.bb[1] + f.bb[3])/2]; const x = X(p[0]), y = Y(p[1]); if (x > 0 && y > 0 && x < W && y < H) label(f.n, x + 6, y, '600 14px "Archivo Narrow",sans-serif'); }
  if (s > .42) for (const f of seen) if (f.g === 'p' && f.y !== 'ours') label(f.n, f.x + 9, f.v, '600 14px "Archivo Narrow",sans-serif');
  if (sel && on(sel)) { g.strokeStyle = '#ff3b2a'; g.lineWidth = 3; if (sel.g === 'p') { g.beginPath(); g.arc(X(sel.m[0]), Y(sel.m[1]) - (sel.y === 'ours' ? 14 : 0), 15, 0, 7); g.stroke(); } else { path(sel); g.stroke(); } }
  const m = [100, 200, 500, 1000, 2640, 5280, 10560].find(m => m*.3048*s/.771 > 64) || 10560; $('#scale').style.width = m*.3048*s/.771 + 'px'; $('#scale').textContent = m >= 5280 ? `${m/5280} mile${m > 5280 ? 's' : ''}` : m === 2640 ? 'Half a mile' : `${m} feet`;
}
function caption(P) {
  const k = b => /orthophoto|photograph/.test(b.kind) ? 'Photographed from the air' : /plat/.test(b.kind) ? 'Survey map' : 'Government map';
  const one = b => `${k(b)}, ${b.date.replace(/^Plats filed /, 'filed ')}. <a href="${b.page}" target="_blank" rel="noopener">${esc(b.credit)}</a>`;
  $('#pic').innerHTML = `<b>What you are looking at.</b> ${P.c ? `${P.c.say}, ${P.c.date}. <a href="${P.c.page}" target="_blank" rel="noopener">${esc(P.c.credit)}</a>. ${P.c.note} Around it: ` : ''}${one(P.v)}.${P.sp ? ` Sparks: ${one(P.sp)}.` : ''}${P.u ? ` The faint parts were not photographed that year and are from ${P.u.year}.` : ''}`;
}
const esc = t => t.replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]));
const span = f => f.k === 'addition' ? `Laid out in ${f.a}` : f.k === 'farm' ? `Water from ${f.a}${f.b ? `. Built up by ${f.b}` : ''}` : f.k === 'flood' ? `${f.a}` : f.y === 'ours' ? (f.a === f.b ? `${f.a}` : `${f.a} to ${f.b}`) : f.s ? '' : f.b ? (f.a === f.b ? `${f.a}` : `${f.a} to ${f.b}`) : `From ${f.a}`;
const site = u => u.replace(/^https?:\/\/(www\.)?/, '').split('/')[0];
function pick(f, move) {
  sel = f; const b = $('#card'); if (!f) { b.hidden = true; draw(); return; } b.hidden = false;
  b.innerHTML = `<button class="x" aria-label="Close">Close</button>${f.i ? `<img src="${f.i}" alt="${esc(f.n)}, rebuilt in 3D">` : ''}<h2>${esc(f.n)}</h2>${span(f) ? `<p class="when">${span(f)}</p>` : ''}<p>${esc(f.t)}</p>${f.q ? '<p class="s">The spot is close, not exact.</p>' : ''}${f.h ? `<a class="btn" href="${f.h}">Go inside</a>` : f.u ? `<p class="s">Source: <a href="${esc(f.u)}" target="_blank" rel="noopener">${esc(site(f.u))}</a></p>` : ''}`;
  b.querySelector('.x').onclick = () => pick(null); if (move) { const p = f.g === 'p' ? f.m : [(f.bb[0] + f.bb[2])/2, (f.bb[1] + f.bb[3])/2]; fly(p[0], p[1], f.g === 'p' ? Math.max(s, .5) : Math.min(.6, .5*Math.min(W/(f.bb[2] - f.bb[0] + 60), H/(f.bb[3] - f.bb[1] + 60)))); } else draw();
  if (innerWidth < 900 && move) cv.scrollIntoView({block: 'nearest', behavior: still ? 'auto' : 'smooth'});
}
let t0; const list = () => { clearTimeout(t0); t0 = setTimeout(() => {
  const L = seen.filter(f => f.k !== 'farm' && !f.s), n = seen.filter(f => f.k === 'farm').length, sm = seen.filter(f => f.s).length; L.sort((a, b) => (b.y === 'ours') - (a.y === 'ours') || a.n.localeCompare(b.n));
  $('#here h2').textContent = `On the map in ${year}`; $('#here ul').replaceChildren(...L.slice(0, 60).map(f => { const li = document.createElement('li'), b = document.createElement('button'); b.textContent = f.n; b.className = 'k-' + f.y; b.onclick = () => pick(f, true); li.append(b); return li; }));
  $('#more').textContent = [n && `${n} fields watered from the ditches`, sm && `${sm} shops and offices from the city directories`, L.length > 60 && `${L.length - 60} more. Zoom in to see them`].filter(Boolean).join('. ') + (n || sm || L.length > 60 ? '.' : ''); }, 260); };
function photos() {
  const N = D.ph.map((p, i) => [Math.abs(p.y - year), i]).sort((a, b) => a[0] - b[0] || a[1] - b[1]).slice(0, 6).map(x => D.ph[x[1]]).sort((a, b) => a.y - b.y);
  $('#ph').replaceChildren(...N.map(p => { const f = document.createElement('figure'); f.innerHTML = `<a href="${esc(p.u)}" target="_blank" rel="noopener"><img loading="lazy" src="ph/${p.f}" width="${p.w}" height="${p.h}" alt="${esc(p.n)}"></a><figcaption><b>${esc(p.n)}, ${esc(p.d)}.</b> ${esc(p.r)}</figcaption>`; return f; }));
}
let tp; function setYear(y, quiet) {
  year = y; $('#yr').value = y; $('#y').textContent = y; const k = Object.keys(MO).map(Number).filter(a => a <= y).pop(); $('#mom').innerHTML = k ? `${k === y ? '' : `<b>${k}.</b> `}${MO[k]}` : 'Washoe people fish the river and camp in the meadows.'; if (sel && !live(sel)) pick(null);
  draw(); list(); clearTimeout(tp); tp = setTimeout(photos, quiet ? 500 : 160);
}
let an = 0; function fly(x, y, z) { cancelAnimationFrame(an); z = clampS(z); if (still) { cx = x; cy = y; s = z; keep(); draw(); list(); return; } const a = [cx, cy, Math.log(s)], b = [x, y, Math.log(z)], t = performance.now(); const go = n => { const k = Math.min(1, (n - t)/900), e = k*k*(3 - 2*k); cx = a[0] + (b[0] - a[0])*e; cy = a[1] + (b[1] - a[1])*e; s = Math.exp(a[2] + (b[2] - a[2])*e); keep(); draw(); k < 1 ? an = requestAnimationFrame(go) : list(); }; an = requestAnimationFrame(go); }
const minS = () => Math.max(W/(F[2] - F[0]), H/(F[3] - F[1]))*.98, clampS = z => Math.min(2.6, Math.max(minS(), z));
function keep() { s = clampS(s); const w = W/2/s, h = H/2/s, e = 500; cx = Math.min(F[2] + e - w, Math.max(F[0] - e + w, cx)); cy = Math.min(F[3] + e - h, Math.max(F[1] - e + h, cy)); if (2*w > F[2] - F[0] + 2*e) cx = MID[0]; if (2*h > F[3] - F[1] + 2*e) cy = MID[1]; }
function zoom(k, x = W/2, y = H/2) { const a = IX(x), b = IY(y); s = clampS(s*k); cx = a - (x - W/2)/s; cy = b + (y - H/2)/s; keep(); draw(); list(); }
function hit(x, y) {
  let best = null, d = 17; for (const f of seen) if (f.g === 'p') { const q = Math.hypot(f.x - x, f.v - (f.y === 'ours' ? 14 : 0) - y) - (f.y === 'ours' ? 5 : 0); if (q < d) { d = q; best = f; } } if (best) return best;
  d = 9; for (const f of seen) if (f.g === 'l') for (const r of f.m) for (let i = 1; i < r.length; i++) { const ax = X(r[i-1][0]), ay = Y(r[i-1][1]), bx = X(r[i][0]), by = Y(r[i][1]), dx = bx - ax, dy = by - ay, t = Math.max(0, Math.min(1, ((x - ax)*dx + (y - ay)*dy)/(dx*dx + dy*dy || 1))), q = Math.hypot(ax + t*dx - x, ay + t*dy - y); if (q < d) { d = q; best = f; } } if (best) return best;
  let ar = 1e18; for (const f of seen) if (f.g === 'a') { path(f); if (g.isPointInPath(x*dpr, y*dpr, 'evenodd')) { const a = (f.bb[2] - f.bb[0])*(f.bb[3] - f.bb[1]); if (a < ar) { ar = a; best = f; } } } return best;
}
// hands: drag to move, wheel or pinch to zoom, tap to read
const pt = new Map(); let moved = 0, pinch = 0;
cv.addEventListener('pointerdown', e => { cancelAnimationFrame(an); if (tour) stop(); cv.setPointerCapture(e.pointerId); pt.set(e.pointerId, [e.offsetX, e.offsetY]); moved = 0; });
cv.addEventListener('pointermove', e => { const o = pt.get(e.pointerId); if (!o) { if (e.pointerType === 'mouse') cv.style.cursor = hit(e.offsetX, e.offsetY) ? 'pointer' : 'grab'; return; }
  if (pt.size === 1) { const dx = e.offsetX - o[0], dy = e.offsetY - o[1]; moved += Math.abs(dx) + Math.abs(dy); if (moved > 4) { cx -= dx/s; cy += dy/s; keep(); draw(); } }
  pt.set(e.pointerId, [e.offsetX, e.offsetY]); if (pt.size === 2) { const [a, b] = [...pt.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pinch) zoom(d/pinch, (a[0] + b[0])/2, (a[1] + b[1])/2); pinch = d; moved = 9; } });
const up = e => { if (pt.delete(e.pointerId) && !pt.size) { if (e.type === 'pointerup' && moved <= 4) pick(hit(e.offsetX, e.offsetY)); list(); } pinch = 0; }; cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
let armed = false; cv.addEventListener('pointerdown', () => armed = true); cv.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') armed = false; });
cv.addEventListener('wheel', e => { if (!armed && !e.ctrlKey && document.body.scrollHeight > innerHeight + 40) return; e.preventDefault(); zoom(Math.exp(-e.deltaY*.0016), e.offsetX, e.offsetY); }, {passive: false});
cv.addEventListener('keydown', e => { const k = {ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1]}[e.key]; if (k) { cx += k[0]*70/s; cy += k[1]*70/s; keep(); draw(); list(); } else if (e.key === '+' || e.key === '=') zoom(1.4); else if (e.key === '-') zoom(1/1.4); else return; e.preventDefault(); });
$('#zi').onclick = () => zoom(1.7); $('#zo').onclick = () => zoom(1/1.7);
document.querySelectorAll('[data-go]').forEach(b => b.onclick = () => { const [lon, lat, z, y] = b.dataset.go.split(',').map(Number); stop(); if (y) setYear(y); z ? fly(mx(lon), my(lat), z) : fly(...MID, minS()); });
document.querySelectorAll('[data-lay]').forEach(b => b.onclick = () => { const k = b.dataset.lay, now = b.getAttribute('aria-pressed') !== 'true'; b.setAttribute('aria-pressed', now); k.split(' ').forEach(x => now ? off.delete(x) : off.add(x)); draw(); list(); });
let timer = 0; const play = $('#play'), old = $('#old'), stop = () => { clearInterval(timer); clearTimeout(tour); timer = tour = 0; play.textContent = 'Play the years'; old.textContent = 'Play the old maps'; draw(); list(); };
// The old maps: every picture of the city in order, each held long enough to read, with the camera on the part of town it shows.
const STEPS = [...new Set([1878, 1902, 1905, 1907, ...[...V, ...C].map(b => b.year)])].sort((a, b) => a - b).filter(y => y < 2011 || y === 2024), VIEW = {1863: [-119.8132, 39.527, 6200], 1868: [-119.8128, 39.5268, 1500], 1878: [-119.8125, 39.5275, 3400], 1882: [-119.8125, 39.5262, 6200]};
const show = i => { const y = STEPS[i], [a, b, h] = VIEW[y] || [-119.8125, 39.5262, 4500]; was = STEPS[i - 1] || 0; setYear(y); fly(mx(a), my(b), Math.min(H/h, W/(h*.86))); for (const n of STEPS.slice(i + 1, i + 3)) for (const q of [...V, ...C]) if (q.year === n) img(q.id + '_0'); tour = i + 1 < STEPS.length ? setTimeout(show, y <= 1937 ? 3600 : 2600, i + 1) : setTimeout(stop, 2600); };
old.onclick = () => { if (tour) return stop(); stop(); old.textContent = 'Stop'; const i = STEPS.findIndex(y => y > year); tour = 1; show(year > 1859 && year < 1946 && i > 0 ? i : 0); if (innerWidth < 900) cv.scrollIntoView({block: 'nearest', behavior: still ? 'auto' : 'smooth'}); };
play.onclick = () => { if (timer) return stop(); stop(); if (year >= 2024) setYear(1859); play.textContent = 'Stop'; timer = setInterval(() => { if (year >= 2024) return stop(); setYear(year + 1, true); }, 190); };
$('#yr').addEventListener('input', e => { if (timer || tour) stop(); setYear(+e.target.value); });
$('#ticks').innerHTML = [...new Set([...V, ...C].map(b => b.year))].map(y => `<i style="left:${(y - 1859)/165*100}%"${V.find(b => b.year === y && /photo/.test(b.kind)) ? '' : ' class="m"'}></i>`).join('') + [1860, 1880, 1900, 1920, 1940, 1960, 1980, 2000, 2020].map(y => `<span style="left:${(y - 1859)/165*100}%">${y}</span>`).join('');
new ResizeObserver(() => { W = cv.clientWidth; H = cv.clientHeight; dpr = Math.min(2, devicePixelRatio || 1); cv.width = W*dpr; cv.height = H*dpr; keep(); draw(); list(); }).observe(cv);
const q = new URLSearchParams(location.hash.slice(1)); W = cv.clientWidth; H = cv.clientHeight; s = minS(); if (W < 700) { cx = mx(-119.79); cy = my(39.529); s *= 1.05; } keep(); setYear(+q.get('y') || 1946); document.fonts?.ready.then(draw);
window.fuller?.($('.app'), $('#full'));
document.querySelectorAll('.tog button').forEach(b => b.onclick = () => { const a = $('.app'), on = a.dataset.t !== b.dataset.t; on ? a.dataset.t = b.dataset.t : delete a.dataset.t; document.querySelectorAll('.tog button').forEach(x => x.setAttribute('aria-pressed', on && x === b)); });
$('.go').addEventListener('click', e => { if (e.target.closest('button') && $('.app').dataset.t === 'go') $('.tog [data-t=go]').click(); });
