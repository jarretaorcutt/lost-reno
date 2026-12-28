// One spot, year by year. Every picture knows where the same thing is in it (data-at) and how big it is (data-span, 22 meters or whatever the
// place uses). While you scroll, both pictures are held to one moving point and one size, so the place stays put and the years go by.
for (const box of document.querySelectorAll('.yrs')) {
  if (matchMedia('(prefers-reduced-motion:reduce)').matches) break;
  const HOLD = .34, MELT = .72, stage = box.querySelector('.stage'), figs = [...stage.querySelectorAll('figure')], N = figs.length;
  const F = figs.map(f => { const n = f.dataset, p = s => s.split(',').map(Number), im = f.querySelector('img'); return {f, im, bg: f.querySelector('i'), cap: f.querySelector('figcaption'), w: +im.getAttribute('width'), h: +im.getAttribute('height'), at: p(n.at), span: +n.span, mid: p(n.mid || n.at), show: +n.show || 0, free: 'free' in n, year: +n.year, label: n.label}; });
  const words = document.createElement('div'), big = document.createElement('span'), caps = document.createElement('div'); words.className = 'words'; big.className = 'y'; big.setAttribute('aria-hidden', 'true'); words.append(big, caps); F.forEach(q => { caps.append(q.cap); q.im.style.width = q.w + 'px'; q.im.style.height = q.h + 'px'; }); stage.append(words);
  const rail = [...box.querySelectorAll('.rail a')]; box.classList.add('go');
  let W = 0, H = 0, len = 0, cur = -1, want = 0, raf = 0, top = 0, now = -1;
  const ease = t => t*t*(3 - 2*t), step = (a, b, t) => ease(Math.min(1, Math.max(0, (t - a)/(b - a)))), mix = (a, b, t) => a + (b - a)*t;
  // where a picture likes to sit when nothing is moving: filling the stage, but never blown up past what it can stand
  const rest = q => {
    const tall = W < H*.9; let s, cx = W/2, cy = H*(tall ? .37 : .47), [fx, fy] = tall ? [q.at[0], q.show ? mix(q.at[1], q.mid[1], .3) : q.mid[1]] : q.mid;
    if (q.show) s = Math.max(W/q.show, H/(q.show*.78));
    else { s = Math.max(W/q.w, H/q.h)*1.09; s = tall ? Math.min(s, Math.max(W/(q.span*1.75), W/q.w*1.09)) : Math.min(s, 1.9); if (tall) { const other = q.mid[0] > q.at[0] ? 1 : -1; fx = q.at[0] + other*q.span*.42; } }
    let x = cx - fx*s, y = cy - fy*s; const w = q.w*s, h = q.h*s, ox = w*.042, oy = h*.042;
    if (q.free) ; else if (w - 2*ox >= W) x = Math.min(-ox, Math.max(W - w + ox, x)); else if (!q.show) x = (W - w)/2;
    if (q.free) ; else if (h - 2*oy >= H) y = Math.min(-oy, Math.max(H - h + oy, y)); else if (!q.show) y = tall ? Math.max(0, cy - h/2) : (H - h)/2*.6;
    q.p = [x + q.at[0]*s, y + q.at[1]*s, Math.log(q.span*s)];
  };
  const size = () => { W = stage.clientWidth; H = stage.clientHeight; len = N*HOLD + (N - 1)*MELT; box.style.height = Math.round((len + 1)*H) + 'px'; top = parseFloat(getComputedStyle(stage).top) || 0; F.forEach(rest); aim(true); };
  const aim = hard => { want = Math.min(len, Math.max(0, (top - box.getBoundingClientRect().top)/H)); if (hard || cur < 0) cur = want; raf ||= requestAnimationFrame(tick); };
  const put = (q, p, a, b, z, soft = 4) => { q.im.style.setProperty('--fe', soft + '%'); const s = Math.exp(p[2])/q.span; q.im.style.transform = `translate(${p[0] - q.at[0]*s}px,${p[1] - q.at[1]*s}px) scale(${s})`; q.im.style.opacity = a; q.bg.style.opacity = b; q.f.style.zIndex = z; };
  // the next picture waits its turn until it has really arrived, so nobody looks at a blank
  const here = q => q.im.complete && q.im.naturalWidth > 0;
  const fetchOn = k => { if (k >= N) return; const q = F[k]; q.f.classList.add('on'); q.im.loading = 'eager'; const go = () => { raf ||= requestAnimationFrame(tick); fetchOn(k + 1); }; if (q.im.complete && q.im.naturalWidth) fetchOn(k + 1); else { q.im.addEventListener('load', go, {once: true}); q.im.addEventListener('error', go, {once: true}); } };
  new IntersectionObserver((e, o) => { if (e.some(x => x.isIntersecting)) { o.disconnect(); fetchOn(0); } }, {rootMargin: '600px'}).observe(stage);
  const tick = () => {
    raf = 0; cur += (want - cur)*.16; if (Math.abs(want - cur) < .0008) cur = want; else raf = requestAnimationFrame(tick);
    const u = HOLD + MELT, i = Math.min(N - 1, Math.floor(cur/u)), t = i === N - 1 ? 0 : Math.min(1, Math.max(0, (cur - i*u - HOLD)/MELT)), A = F[i], B = F[i + 1];
    F.forEach((q, k) => { const near = k >= i - 1 && k <= i + 3; q.f.classList.toggle('on', near); if (near) q.im.loading = 'eager'; if (k !== i) { q.im.style.opacity = q.bg.style.opacity = 0; } });
    const wait = B && t && !here(B) && here(A); if (!t || wait) put(A, A.p, 1, 1, 1); else {
      const e = ease(t), p = A.p.map((v, k) => mix(v, B.p[k], e)), out = !A.show && B.show;  // leaving the ground for the air: the photograph shrinks away over the map
      if (out) { put(B, p, 1, 1, 1); put(A, p, 1 - step(.5, .82, t), 1 - step(.04, .34, t), 2, mix(4, 22, step(0, .4, t))); }
      else { const into = A.show && !B.show; put(A, p, 1, 1, 1); put(B, p, into ? step(.16, .5, t) : step(.24, .76, t), into ? step(.62, .96, t) : step(.24, .76, t), 2, into ? mix(22, 4, step(.6, 1, t)) : 4); }
    }
    const n = t > .5 ? i + 1 : i, fade = t ? Math.abs(t - .5)*2 : 1; big.textContent = t && Math.abs(A.year - B.year) > 0 ? Math.round(mix(A.year, B.year, step(.1, .9, t))) : F[n].label;
    F.forEach((q, k) => { const a = k === n ? step(.35, .9, fade) : 0; q.cap.style.opacity = a; q.cap.style.visibility = a > .02 ? 'visible' : 'hidden'; });
    if (n !== now) { rail[now]?.removeAttribute('aria-current'); rail[n]?.setAttribute('aria-current', 'step'); now = n; }
  };
  const jump = k => { const far = Math.abs(k - now) > 1; scrollTo({top: scrollY + box.getBoundingClientRect().top - top + (k*(HOLD + MELT) + HOLD*.5)*H, behavior: far ? 'instant' : 'smooth'}); if (far) aim(true); };
  const linked = () => { const k = F.findIndex(q => '#' + q.f.id === location.hash); if (k >= 0) jump(k); };  // years.html#f9 opens on the ninth picture
  rail.forEach((a, k) => a.addEventListener('click', e => { e.preventDefault(); jump(k); }));
  addEventListener('scroll', () => aim(), {passive: true}); new ResizeObserver(size).observe(stage); size(); linked(); addEventListener('load', linked, {once: true}); addEventListener('hashchange', linked);
}
