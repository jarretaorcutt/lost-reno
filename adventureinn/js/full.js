/* Full screen for any block, and one photograph you can zoom and move. Used by the look-arounds, the maps, the mall walk and every photo page. */
(() => {
  // fuller(box, button): real full screen where the browser has it, and the whole window where it does not (iPhones). Adds .fs to the box while it is on.
  window.fuller = (box, btn, {small = 'Leave', done} = {}) => {
    const words = btn.textContent, can = document.fullscreenEnabled && box.requestFullscreen; let fake = false, y = 0;
    // the page keeps its height while the box is out of it, and you come back to the spot you left
    const hold = () => { y = scrollY; if (box !== document.body) box.parentElement.style.minHeight = box.parentElement.offsetHeight + 'px'; }, back = () => { if (box === document.body) return; box.parentElement.style.minHeight = ''; const g = () => scrollTo({top: y, behavior: 'instant'}); g(); requestAnimationFrame(() => { g(); setTimeout(g, 80); }); };
    const say = on => { box.classList.toggle('fs', on); box.classList.toggle('fill', on && fake); document.documentElement.classList.toggle('filled', on && fake); btn.innerHTML = on ? '<span class="w">Leave full screen</span><span class="n">' + small + '</span>' : words; btn.setAttribute('aria-pressed', on); if (!on) { delete box.dataset.open; back(); } done?.(on); };
    const shut = () => { if (fake) { say(fake = false); btn.focus({preventScroll: true}); } };
    const fill = () => { fake = true; history.pushState({...history.state, full: 1}, ''); say(true); };
    btn.onclick = () => { if (document.fullscreenElement === box) document.exitFullscreen(); else if (fake) history.back(); else if (hold(), can) box.requestFullscreen({navigationUI: 'hide'}).catch(fill); else fill(); };
    document.addEventListener('fullscreenchange', () => { const on = document.fullscreenElement === box; if (!fake && on !== box.classList.contains('fs')) say(on); });
    addEventListener('popstate', shut); addEventListener('keydown', e => { if (e.key === 'Escape' && fake && !document.querySelector('dialog[open]')) history.back(); });
  };
  // zoomer(dialog, img): pinch, scroll, double tap or the buttons to zoom, then drag. The words step aside while you are close.
  window.zoomer = (box, im) => {
    const w = document.createElement('div'), bar = document.createElement('div'), P = new Map(); w.className = 'zw'; bar.className = 'zb'; im.replaceWith(w); w.append(im); im.draggable = false;
    bar.innerHTML = '<button type="button" class="zi">Zoom in</button><button type="button" class="zo">Zoom out</button>'; w.before(bar); const shut = box.querySelector('.shut'); if (shut) bar.append(shut); const [zi, zo] = bar.children;
    let s = 1, x = 0, y = 0, gap = 0, far = 0, t0 = 0, tx = 0, ty = 0;
    const put = () => { const W = w.clientWidth, H = w.clientHeight, r = (im.naturalWidth || 1) / (im.naturalHeight || 1), iw = Math.min(W, H * r), ih = iw / r, mx = Math.max(0, (iw * s - W) / 2), my = Math.max(0, (ih * s - H) / 2); x = Math.max(-mx, Math.min(mx, x)); y = Math.max(-my, Math.min(my, y)); im.style.transform = s > 1 ? `translate(${x}px,${y}px) scale(${s})` : ''; box.classList.toggle('zoomed', s > 1.01); zo.disabled = s <= 1.01; zi.disabled = s >= 7.9; };
    const at = e => { const b = w.getBoundingClientRect(); return [e.clientX - b.left - b.width / 2, e.clientY - b.top - b.height / 2]; };
    const to = (n, cx = 0, cy = 0) => { n = Math.max(1, Math.min(8, n)); x = cx - (cx - x) * n / s; y = cy - (cy - y) * n / s; s = n; put(); };
    zi.onclick = () => to(s * 1.6); zo.onclick = () => to(s / 1.6 < 1.1 ? 1 : s / 1.6);
    w.addEventListener('pointerdown', e => { if (e.button) return; w.setPointerCapture(e.pointerId); if (!P.size) far = 0; P.set(e.pointerId, e); gap = 0; });
    w.addEventListener('pointermove', e => { const o = P.get(e.pointerId); if (!o) return; P.set(e.pointerId, e); if (P.size === 2) { const [a, b] = [...P.values()], d = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY), [ax, ay] = at(a), [bx, by] = at(b); if (gap) to(s * d / gap, (ax + bx) / 2, (ay + by) / 2); gap = d; far = 99; return; } const dx = e.clientX - o.clientX, dy = e.clientY - o.clientY; far += Math.abs(dx) + Math.abs(dy); if (s > 1) { x += dx; y += dy; put(); } });
    const up = e => { if (!P.delete(e.pointerId)) return; gap = 0; if (e.type === 'pointerup' && far < 9 && !P.size) { const n = e.timeStamp; if (n - t0 < 340 && Math.hypot(e.clientX - tx, e.clientY - ty) < 40) { t0 = 0; s > 1.01 ? to(1) : to(2.6, ...at(e)); } else { t0 = n; tx = e.clientX; ty = e.clientY; } } };
    w.addEventListener('pointerup', up); w.addEventListener('pointercancel', up); w.addEventListener('wheel', e => { e.preventDefault(); to(s * Math.exp(-e.deltaY * .0022), ...at(e)); }, {passive: false});
    box.addEventListener('keydown', e => { const k = {ArrowLeft: [70, 0], ArrowRight: [-70, 0], ArrowUp: [0, 70], ArrowDown: [0, -70]}[e.key]; if (e.key === '+' || e.key === '=') to(s * 1.4); else if (e.key === '-') to(s / 1.4 < 1.05 ? 1 : s / 1.4); else if (k && s > 1.01) { x += k[0]; y += k[1]; put(); } else return; e.preventDefault(); e.stopImmediatePropagation(); }, true);
    new ResizeObserver(put).observe(w); im.addEventListener('load', () => { s = 1; x = y = 0; put(); }); const reset = () => { s = 1; x = y = 0; put(); }; box.addEventListener('close', reset); put(); return reset;
  };
})();
