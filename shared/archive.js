// The wall of real photographs: choose a kind, open one, step through them
const $ = s => document.querySelector(s), li = [...document.querySelectorAll('.wall li')], box = $('#box'), fl = [...document.querySelectorAll('.filt button')];
let at = 0; const open = () => li.filter(x => !x.hidden);
const show = i => {
  const L = open(); at = (i + L.length) % L.length; const b = L[at].querySelector('button'), im = b.querySelector('img'), p = box.querySelector('img');
  p.src = b.dataset.src; p.alt = im.alt; p.width = im.getAttribute('width'); p.height = im.getAttribute('height');
  box.querySelector('h3').textContent = b.dataset.title + (b.dataset.date && b.dataset.date !== 'undated' ? ', ' + b.dataset.date : ''); box.querySelector('.txt').textContent = b.dataset.text; box.querySelector('.cap').innerHTML = b.dataset.credit;
  if (!box.open) box.showModal();
};
li.forEach(x => x.querySelector('button').onclick = () => show(open().indexOf(x)));
box.querySelector('.shut').onclick = () => box.close(); box.querySelector('.prev').onclick = () => show(at - 1); box.querySelector('.next').onclick = () => show(at + 1);
box.addEventListener('click', e => { if (e.target === box) box.close(); }); box.addEventListener('keydown', e => { if (e.key === 'ArrowLeft') show(at - 1); if (e.key === 'ArrowRight') show(at + 1); });
fl.forEach(b => b.onclick = () => { fl.forEach(x => x.setAttribute('aria-pressed', x === b)); li.forEach(x => x.hidden = !!b.dataset.f && x.dataset.g !== b.dataset.f); });
