// The old town laid over today's ground. Metres: x east, y north, z up.
import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {DRACOLoader} from 'three/addons/loaders/DRACOLoader.js';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
const $ = s => document.querySelector(s), C = JSON.parse($('#cfg').textContent), P = C.places, G = C.grounds;
const V = (x, y, z = 0) => new THREE.Vector3(x, z, -y), still = matchMedia('(prefers-reduced-motion: reduce)').matches, small = Math.min(innerWidth, innerHeight) < 700;
const cv = $('#view'), stage = $('.stage'), say = t => { $('#wait').textContent = t; $('#wait').hidden = !t; };
let renderer; try { renderer = new THREE.WebGLRenderer({canvas: cv, antialias: true, powerPreference: 'high-performance'}); } catch { say('This view needs 3D graphics, and this browser has them turned off. The list below still tells you where everything is.'); throw 0; }
renderer.setPixelRatio(Math.min(devicePixelRatio, small ? 1.6 : 2)); renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(42, 1, 1, 6000); scene.background = new THREE.Color('#b9cede'); scene.fog = new THREE.Fog('#b9cede', 900, 2600);
const ctl = new OrbitControls(cam, cv); ctl.enableDamping = !still; ctl.maxPolarAngle = 1.53; ctl.minDistance = 8; ctl.maxDistance = 1500; ctl.screenSpacePanning = false;
scene.add(new THREE.HemisphereLight('#dbe8ff', '#a3967c', 2.1)); const sun = new THREE.DirectionalLight('#fff0d2', 3.6); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -.0005; sun.shadow.normalBias = .08; scene.add(sun, sun.target);
const D = await (await fetch('data.json')).json();
// ---- ground
const tl = new THREE.TextureLoader(), blank = new THREE.DataTexture(new Uint8Array([214, 205, 184, 255]), 1, 1); blank.needsUpdate = true; const T = new Map();
const tex = f => T.get(f) || (T.set(f, new Promise(ok => tl.load(f, t => { t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = renderer.capabilities.getMaxAnisotropy(); ok(t); }, undefined, () => ok(blank)))), T.get(f));
const gm = new THREE.ShaderMaterial({uniforms: {a: {value: blank}, b: {value: blank}, n: {value: blank}, f: {value: 0}, fogc: {value: new THREE.Color('#b9cede')}},
  vertexShader: 'varying vec2 u; varying float d; void main(){ u=uv; vec4 p=modelViewMatrix*vec4(position,1.); d=-p.z; gl_Position=projectionMatrix*p; }',
  fragmentShader: `uniform sampler2D a,b,n; uniform float f; uniform vec3 fogc; varying vec2 u; varying float d;
    void main(){ vec3 w=texture2D(n,u).rgb; w=mix(vec3(dot(w,vec3(.3,.6,.1))),w,.25)*.6; vec4 p=texture2D(a,u),q=texture2D(b,u); vec3 c=mix(mix(w,p.rgb,p.a),mix(w,q.rgb,q.a),f);
    gl_FragColor=vec4(mix(c,fogc,smoothstep(1100.,2600.,d)),1.);
    #include <colorspace_fragment>
    }`});
const ground = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), gm); ground.rotation.x = -Math.PI / 2; scene.add(ground);
const shade = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShadowMaterial({opacity: .38})); shade.rotation.x = -Math.PI / 2; shade.position.y = .06; shade.receiveShadow = true; scene.add(shade);
const floor = new THREE.Mesh(new THREE.CircleGeometry(5200, 48), new THREE.MeshBasicMaterial({color: '#8d9390', toneMapped: false})); floor.rotation.x = -Math.PI / 2; floor.position.y = -.6; scene.add(floor);
// ---- plain blocks: 1912 from the fire map, today from the street map
const TONE = {b: new THREE.Color('#c77a68'), w: new THREE.Color('#e3c67c'), i: new THREE.Color('#8fb0bd'), n: new THREE.Color('#9fd0f2')};
function blocks(list, mat, line) {
  const pos = [], col = [], seg = [];
  for (const [kind, roof, h10, p10] of list) {
    const h = h10 / 10, c = TONE[kind], pts = []; for (let i = 0; i < p10.length; i += 2) pts.push(new THREE.Vector2(p10[i] / 10, p10[i + 1] / 10)); if (THREE.ShapeUtils.isClockWise(pts)) pts.reverse();
    const v = (q, z, k = 1) => { pos.push(q.x, z, -q.y); col.push(c.r * k, c.g * k, c.b * k); }, m = pts.reduce((a, q) => a.add(q), new THREE.Vector2()).divideScalar(pts.length);
    pts.forEach((q, i) => { const r = pts[(i + 1) % pts.length]; v(q, 0, .8); v(r, 0, .8); v(r, h); v(q, 0, .8); v(r, h); v(q, h); seg.push(q.x, h, -q.y, r.x, h, -r.y, q.x, 0, -q.y, q.x, h, -q.y); if (roof) { v(q, h, .78); v(r, h, .78); v(m, h + 2, .78); seg.push(q.x, h, -q.y, m.x, h + 2, -m.y); } });
    if (!roof) for (const t of THREE.ShapeUtils.triangulateShape(pts, [])) t.forEach(i => v(pts[i], h, 1.08));
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.computeVertexNormals();
  const l = new THREE.BufferGeometry(); l.setAttribute('position', new THREE.Float32BufferAttribute(seg, 3)); const o = new THREE.Group(); const me = new THREE.Mesh(g, mat); me.castShadow = true; me.renderOrder = 2; const li = new THREE.LineSegments(l, line); li.renderOrder = 3; o.add(me, li); return o;
}
const oldM = new THREE.MeshLambertMaterial({vertexColors: true, transparent: true, side: THREE.DoubleSide}), oldL = new THREE.LineBasicMaterial({color: '#fff6df', transparent: true, toneMapped: false}), nowM = new THREE.MeshLambertMaterial({vertexColors: true, transparent: true, opacity: .42, side: THREE.DoubleSide, emissive: '#1c4a6e', emissiveIntensity: .5}), nowL = new THREE.LineBasicMaterial({color: '#e8f6ff', transparent: true, opacity: .75, toneMapped: false});
for (const [k, g] of Object.entries(D)) {
  const sets = new Map(); for (const [kind, roof, h, hide, p] of g.old) { const s = hide.map(i => g.keys[i]).join(' '); (sets.get(s) || sets.set(s, []).get(s)).push([kind, roof, h, p]); }
  g.g = new THREE.Group(); g.sets = [...sets].map(([s, l]) => { const o = blocks(l, oldM, oldL); o.userData.hide = s ? s.split(' ') : []; g.g.add(o); return o; }); g.nowG = blocks(g.now.map(([h, p]) => ['n', 0, h, p]), nowM, nowL); g.nowG.visible = false; g.nowG.children[0].castShadow = false; g.g.add(g.nowG); g.g.visible = false; scene.add(g.g);
}
// ---- our rebuilt buildings, each at its own spot
const draco = new DRACOLoader().setDecoderPath('../shared/three/draco/'), gl = new GLTFLoader().setDRACOLoader(draco), M = new Map();
const model = k => M.get(k) || (M.set(k, gl.loadAsync(`../${k}/model/${k}.glb`).then(f => {
  const q = P[k], keep = new RegExp('^(i\\d+_)?(' + q.keep.join('|') + ')(_|$)'), drop = [], o = f.scene;
  o.traverse(m => { if (!m.isMesh) return; let n = m, ok = false; while (n && n !== o) { if (keep.test(n.name)) ok = true; n = n.parent; } if (!ok) return drop.push(m);
    const a = m.material; m.castShadow = m.receiveShadow = true; if (a.metalness > .3) { a.metalness = .15; a.roughness = Math.max(.4, a.roughness); } if (/Lit window/i.test(a.name)) a.emissiveIntensity = 0; else if (a.emissiveIntensity) a.emissiveIntensity *= .25; if (a.map) a.map.anisotropy = 8; if (/leaf|flag|cloth/i.test(a.name)) a.side = THREE.DoubleSide; });
  drop.forEach(m => { m.parent.remove(m); m.geometry.dispose(); }); const w = new THREE.Group(); w.add(o); w.position.copy(V(q.d[0], q.d[1])); w.rotation.y = q.d[2] * Math.PI / 180; w.visible = false; scene.add(w); return w; })), M.get(k));
// ---- state
let gk = '', pos = 0, sel = '', dirty = true, move = null, run = 0, fade = null; const wake = () => { dirty = true; };
const yrs = () => G[gk].years, yr = $('#yr');
async function setPos(p) {
  pos = p; const Y = yrs(), i = Math.min(Y.length - 2, Math.floor(p)), f = p - i, id = ++run, near = Math.round(p); yr.value = p;
  const src = y => `g/${y.f}${small && y.s ? '-s' : ''}.webp`;
  document.querySelectorAll('#ys button').forEach((b, j) => b.setAttribute('aria-pressed', j === near)); $('#yn').textContent = Y[near].t; yr.setAttribute('aria-valuetext', Y[near].t);
  const old = Math.max(0, 1 - p); tone();  oldM.color.setScalar(.62 + .38 * old); oldM.emissive.set('#8fa3c4').multiplyScalar(.3 * (1 - old)); wake();
  const [a, b] = await Promise.all([tex(src(Y[i])), tex(src(Y[i + 1]))]); if (id !== run) return; gm.uniforms.a.value = a; gm.uniforms.b.value = b; gm.uniforms.f.value = f; gm.uniforms.n.value = await tex(src(Y[Y.length - 1])); wake();
}
function tone() { const old = Math.max(0, 1 - pos), far = sel ? 0 : .22 * (1 - old); oldM.opacity = .4 + .52 * old + far; oldL.opacity = .55 - .25 * old + far; wake(); }
function slide(to) { if (still) return setPos(to); const from = pos, t0 = performance.now(), ms = 500 + 260 * Math.abs(to - from); Promise.all(yrs().slice(Math.min(Math.floor(from), to), Math.max(Math.ceil(from), to) + 1).map(y => tex(`g/${y.f}${small && y.s ? '-s' : ''}.webp`))).then(() => { const go = performance.now(); fade = t => { const k = Math.min(1, (t - go) / ms), e = k * k * (3 - 2 * k); setPos(from + (to - from) * e); if (k === 1) fade = null; }; }); }
function setGround(k) {
  if (k === gk) return; if (gk) D[gk].g.visible = false; gk = k; const g = D[k], [x0, x1, v0, v1] = g.box; g.g.visible = true; for (const o of [ground, shade]) { o.scale.set(x1 - x0, v1 - v0, 1); o.position.x = (x0 + x1) / 2; o.position.z = -(v0 + v1) / 2; }
  const Y = yrs(); yr.max = Y.length - 1; $('#ys').innerHTML = Y.map((y, i) => `<button type="button" data-i="${i}">${y.l}</button>`).join(''); $('#ys').querySelectorAll('button').forEach(b => b.onclick = () => slide(+b.dataset.i)); $('#ghostlab').hidden = !g.old.length; g.nowG.visible = $('#nowb').checked; pos = Y.length - 1; gm.uniforms.f.value = 1; setPos(pos);
  pins();
}
function fly(at, to, now) { if (now || still) { cam.position.copy(at); ctl.target.copy(to); move = null; } else { const d = cam.position.distanceTo(at); move = {a: cam.position.clone(), b: at, c: ctl.target.clone(), e: to, t0: performance.now(), ms: Math.min(2600, 900 + d * 2), lift: Math.min(160, d * .16)}; } wake(); }
function look(how, now) {
  document.querySelectorAll('[data-look]').forEach(b => b.setAttribute('aria-pressed', b.dataset.look === how)); const g = G[gk], tall = cam.aspect < 1 ? 1 + (1 - cam.aspect) * .8 : 1;
  if (!sel || how === 'town') { const [a, t] = [g.at, g.to]; return fly(V((a[0] - t[0]) * tall + t[0], (a[1] - t[1]) * tall + t[1], a[2] * tall), V(...t), now); }
  const q = P[sel], [cx, cy] = q.c, r = Math.max(q.r, how === 'close' ? 21 : 0) * tall, an = q.d[2] * Math.PI / 180, o = (x, y) => [cx + x * Math.cos(an) - y * Math.sin(an), cy + x * Math.sin(an) + y * Math.cos(an)], F = q.back ? -1 : 1;
  if (how === 'top') fly(V(...o(0, -r * .5), r * 4.6), V(cx, cy, 0), now); else if (how === 'street') fly(V(...o(r * .35, F * (-r * 1.25 - 8)), 2.2), V(...o(0, 0), q.h * .42), now); else fly(V(...o(r * 1.15, F * -r * 2.7), r * 1.5 + 5), V(...o(r * .12, F * -r * .2), q.h * .1), now);
}
async function pick(k, now, keepHash) { setTimeout(tone);
  if (!P[k]) { sel = ''; for (const s of D[gk].sets) s.visible = true; for (const m of M.values()) m.then(w => { w.visible = false; wake(); }); card(); look('town', now); if (!keepHash) history.replaceState(null, '', location.pathname); pins(); return; }
  const q = P[k]; setGround(q.g); sel = k; card(); pins(); look('close', now); if (!keepHash) history.replaceState(null, '', '#' + k);
  for (const [n, m] of M) if (n !== k) m.then(w => { if (n !== sel) { w.visible = false; wake(); } });
  const R = Math.max(50, q.r * 2.2); sun.target.position.copy(V(...q.c)); sun.position.copy(V(q.c[0] - R * 1.1, q.c[1] - R, R * 1.35)); Object.assign(sun.shadow.camera, {left: -R, right: R, top: R, bottom: -R, near: 1, far: R * 5}); sun.shadow.camera.updateProjectionMatrix();
  say('Loading ' + q.n); let w; try { w = await model(k); } catch { say('This one would not load. Its own page still has it.'); return; } if (sel !== k) return; say(''); w.visible = true; for (const s of D[gk].sets) s.visible = ghosts && !s.userData.hide.includes(k); wake();
}
let ghosts = true; $('#oldb').onchange = e => { ghosts = e.target.checked; for (const s of D[gk].sets) s.visible = ghosts && !s.userData.hide.includes(sel); wake(); }; $('#nowb').onchange = e => { D[gk].nowG.visible = e.target.checked; wake(); };
const keys = Object.keys(P);
function card() { const q = P[sel]; document.querySelectorAll('.pl [data-k]').forEach(a => a.toggleAttribute('aria-current', a.dataset.k === sel)); $('#sel').value = sel; $('#card').hidden = !q; if (!q) return; $('#card').innerHTML = `<h2>${q.n}</h2><p class="w">${q.when}</p><p>${q.now}</p><p class="ln"><a href="../${k0(sel)}/index.html">Its page</a><button type="button" id="all">Back to the whole town</button></p>`; $('#all').onclick = () => pick(''); }
const k0 = k => k;
// ---- names on the ground
const pinBox = $('#pins'); let L = [];
function pins() { pinBox.innerHTML = ''; L = keys.filter(k => P[k].g === gk).map(k => { const b = document.createElement('button'); b.type = 'button'; b.tabIndex = -1; b.className = 'pin' + (k === sel ? ' on' : ''); b.innerHTML = `<span>${P[k].s || P[k].n}</span>`; b.onclick = () => pick(k); pinBox.append(b); return {k, b, p: V(...P[k].c, P[k].h + 3), w: 0}; }); L.forEach(l => l.w = l.b.firstChild.offsetWidth + 12); L.sort((a, b) => (b.k === sel) - (a.k === sel) || P[a.k].o - P[b.k].o); wake(); }
const v3 = new THREE.Vector3();
function place() { const W = cv.clientWidth, H = cv.clientHeight, used = []; for (const l of L) { v3.copy(l.p).project(cam); const x = (v3.x + 1) / 2 * W, y = (1 - v3.y) / 2 * H, off = (l.k !== sel && cam.position.y < 14) || v3.z > 1 || x < 0 || x > W || y < 30 || y > H; l.b.style.display = off ? 'none' : ''; if (off) continue; const r = [x - l.w / 2, y - 34, x + l.w / 2, y - 4], hit = used.some(u => r[0] < u[2] && r[2] > u[0] && r[1] < u[3] && r[3] > u[1]); l.b.classList.toggle('dot', hit); if (!hit) used.push(r); l.b.style.transform = `translate(${x}px,${y}px)`; } }
function size() { const w = stage.clientWidth, h = stage.clientHeight; renderer.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); wake(); }
new ResizeObserver(size).observe(stage); size(); ctl.addEventListener('change', wake); ctl.addEventListener('start', () => { move = null; document.querySelectorAll('[data-look]').forEach(b => b.setAttribute('aria-pressed', false)); });
yr.oninput = () => { fade = null; setPos(+yr.value); }; yr.onchange = () => { if (Math.abs(pos - Math.round(pos)) < .12) setPos(Math.round(pos)); };
document.querySelectorAll('[data-look]').forEach(b => b.onclick = () => look(b.dataset.look)); $('#sel').onchange = e => pick(e.target.value);
document.addEventListener('click', e => { const a = e.target.closest('[data-k]'); if (!a) return; e.preventDefault(); pick(a.dataset.k); if (!a.closest('.pl')) stage.scrollIntoView({behavior: still ? 'auto' : 'smooth', block: 'start'}); });
addEventListener('hashchange', () => pick(location.hash.slice(1), false, true));
setGround(P[location.hash.slice(1)]?.g || 'sparks'); await tex(`g/${yrs()[yrs().length - 1].f}${small ? '-s' : ''}.webp`); say(''); pick(location.hash.slice(1), true, true);
let seen = true; new IntersectionObserver(e => { seen = e[0].isIntersecting; if (seen) wake(); }).observe(stage);
renderer.setAnimationLoop(t => { if (!seen) return; if (fade) fade(t); if (move) { const k = Math.min(1, (t - move.t0) / move.ms), e = k < .5 ? 4 * k * k * k : 1 - (-2 * k + 2) ** 3 / 2; cam.position.lerpVectors(move.a, move.b, e); cam.position.y += Math.sin(Math.PI * e) * move.lift; ctl.target.lerpVectors(move.c, move.e, e); if (k === 1) move = null; dirty = true; } if (ctl.update()) dirty = true; if (cam.position.y < 1.6) { cam.position.y = 1.6; } if (!dirty) return; dirty = false; renderer.render(scene, cam); place(); });
window.__today = {async snap(w, h) { renderer.setPixelRatio(1); renderer.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); ctl.update(); renderer.render(scene, cam); const b = await new Promise(ok => cv.toBlob(ok, 'image/png')); renderer.setPixelRatio(Math.min(devicePixelRatio, small ? 1.6 : 2)); size(); return b; }, pick, look, setPos, get state() { return {gk, sel, pos, tris: renderer.info.render.triangles}; }, ready: () => !move && !fade && $('#wait').hidden};
