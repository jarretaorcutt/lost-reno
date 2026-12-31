// The arrival film: only fetched on wide screens, never for people who asked for less motion or less data.
{const v=document.getElementById('reel'),b=document.getElementById('hold'),wide=matchMedia('(min-aspect-ratio:1/1)');
let want=!matchMedia('(prefers-reduced-motion:reduce)').matches&&!navigator.connection?.saveData;
const say=()=>b.textContent=v.paused?'Play the film':'Pause the film',play=()=>{if(!wide.matches)return;if(!v.src)v.src=v.dataset.src;v.play().catch(say)};
b.hidden=false;say();v.onplaying=()=>v.classList.add('on');v.onplay=v.onpause=say;b.onclick=()=>{want=v.paused;want?play():v.pause()};
new IntersectionObserver(e=>e[0].isIntersecting?want&&play():v.pause(),{threshold:.15}).observe(v.parentNode);wide.addEventListener('change',()=>want&&play())}
// The board: real text in the page, cut into flaps here. It turns over once, when you reach it.
{const A=" ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789'",calm=matchMedia('(prefers-reduced-motion:reduce)').matches,rows=[...document.querySelectorAll('.board li')];
for(const s of document.querySelectorAll('.board [data-f]')){const t=s.textContent.toUpperCase().replace(/’/g,"'");s.setAttribute('aria-hidden','true');s.textContent='';
for(const w of t.split(' ')){if(s.childNodes.length)s.append(Object.assign(document.createElement('i'),{className:'s',textContent:' '}));const g=document.createElement('span');g.style.whiteSpace='nowrap';for(const c of w){const i=document.createElement('i');i.dataset.c=i.textContent=c;g.append(i)}s.append(g)}}
const turn=(r,n)=>[...r.querySelectorAll('i[data-c]')].forEach((i,k)=>{let left=4+k%7+n*2;const go=()=>{i.textContent=left?A[1+Math.floor(Math.random()*37)]:i.dataset.c;i.classList.remove('t');void i.offsetWidth;i.classList.add('t');if(left--)setTimeout(go,62)};go()});
if(!calm){const o=new IntersectionObserver(e=>{if(e[0].isIntersecting){o.disconnect();rows.forEach(turn)}},{threshold:.25});o.observe(document.querySelector('.board ul'))}}
