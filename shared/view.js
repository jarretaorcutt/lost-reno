// Every look-around on the page: Full screen, the picker under the picture, the story beside it, and the real photographs large enough to move around in.
import './full.js';
const small = matchMedia('(max-width:900px),(max-height:520px)');
document.querySelectorAll('.split').forEach(box => {
  const pic = box.querySelector('.look,.live,.full'), full = box.querySelector('[data-full]'), more = box.querySelector('[data-more],#story'), pick = box.querySelector('[data-pick]'), ch = box.querySelector('.choose'), side = box.querySelector('.side');
  if (!pic || !full) return;
  const open = k => { if (box.dataset.open === k) k = ''; if (k) box.dataset.open = k; else delete box.dataset.open; pick?.setAttribute('aria-pressed', k === 'pick'); if (box.classList.contains('fs') && small.matches) more?.setAttribute('aria-pressed', k === 'side'); };
  fuller(box, full, {done: on => { pick?.setAttribute('aria-pressed', false); more?.setAttribute('aria-pressed', on && small.matches ? false : !box.classList.contains('wide')); }});
  // on a small full screen the story and the list of rooms open one at a time beside the picture
  more?.addEventListener('click', e => { if (!box.classList.contains('fs') || !small.matches) return; e.stopImmediatePropagation(); open('side'); }, true);
  if (pick) pick.onclick = () => open('pick');
  ch?.addEventListener('click', e => { if (box.dataset.open === 'pick' && e.target.closest('[data-r],[data-v],[data-p]')) open('pick'); });
  // the words step aside while the picture is being moved
  pic.addEventListener('pointerdown', e => { if (e.target.tagName === 'CANVAS') pic.classList.add('held', 'seen'); }); for (const t of ['pointerup', 'pointercancel']) addEventListener(t, () => pic.classList.remove('held'));
  ch?.addEventListener('click', () => pic.classList.remove('seen'));
  side?.addEventListener('click', e => { const a = e.target.closest('.frame a'); if (!a || e.metaKey || e.ctrlKey || e.shiftKey) return; e.preventDefault(); photo(a); });
});
// a link can open one room or view: #s1-dining, #s2-street
const goTo = () => { const m = location.hash.match(/^#(s\d)-([\w-]+)$/), b = m && document.querySelector(`#${m[1]} [data-r="${m[2]}"],#${m[1]} [data-v="${m[2]}"]`); if (!b) return; document.getElementById(m[1]).scrollIntoView({behavior: 'instant'}); b.click(); };
addEventListener('load', () => setTimeout(goTo, 400)); addEventListener('hashchange', goTo);
let D, im, cap, reset;
function photo(a) {
  if (!D) { D = document.createElement('dialog'); D.className = 'seeit'; D.setAttribute('aria-label', 'Photograph'); D.innerHTML = '<button type="button" class="shut">Close</button><img alt=""><div class="cap2"></div>'; im = D.querySelector('img'); cap = D.querySelector('.cap2'); reset = zoomer(D, im); D.querySelector('.shut').onclick = () => D.close(); document.body.append(D); }
  const i = a.querySelector('img'), f = a.closest('figure'); im.src = a.href; im.alt = i.alt; cap.innerHTML = f.querySelector('figcaption')?.innerHTML || ''; reset(); D.showModal();
}
