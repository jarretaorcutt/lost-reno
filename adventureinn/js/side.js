// The sidebar with the real photograph and the story. Works on every page that has a .split block.
const box = document.querySelector('.split'), side = document.querySelector('.side'), more = document.querySelector('#story');
side?.addEventListener('click', e => {
  const b = e.target.closest('.th button'); if (!b) return; const f = b.closest('.real'), i = f.querySelector('.frame img'); f.querySelectorAll('.th button').forEach(x => x.setAttribute('aria-pressed', x === b));
  i.width = b.dataset.w; i.height = b.dataset.h; i.src = b.dataset.src; i.alt = b.getAttribute('aria-label'); i.parentElement.href = b.dataset.src; f.querySelector('.chip').textContent = b.dataset.lab; f.querySelector('figcaption').innerHTML = b.dataset.cap;
});
export const showStory = key => { const n = side.querySelector(`[data-s="${key}"]`); if (!n) return false; side.querySelectorAll('.story').forEach(x => x.hidden = x !== n); side.scrollTop = 0; return true; };
export const openSide = on => { box.classList.toggle('wide', !on); more?.setAttribute('aria-pressed', on); };
if (more) more.onclick = () => openSide(box.classList.contains('wide'));
