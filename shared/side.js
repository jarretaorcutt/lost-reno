// The sidebar with the real photograph and the story, for every .split block on the page
document.querySelectorAll('.split').forEach(box => {
  const side = box.querySelector('.side'), more = box.querySelector('[data-more]');
  side.addEventListener('click', e => {
    const b = e.target.closest('.th button'); if (!b) return; const f = b.closest('.real'), i = f.querySelector('.frame img'); f.querySelectorAll('.th button').forEach(x => x.setAttribute('aria-pressed', x === b));
    i.width = b.dataset.w; i.height = b.dataset.h; i.src = b.dataset.src; i.alt = b.getAttribute('aria-label'); i.parentElement.href = b.dataset.src; f.querySelector('.chip').textContent = b.dataset.lab; f.querySelector('figcaption').innerHTML = b.dataset.cap;
  });
  more.onclick = () => { const wide = box.classList.toggle('wide'); more.setAttribute('aria-pressed', !wide); };
});
export const showStory = (box, key) => { const side = document.querySelector(box + ' .side'), n = side.querySelector(`[data-s="${key}"]`); if (!n) return; side.querySelectorAll('.story').forEach(x => x.hidden = x !== n); side.scrollTop = 0; };
