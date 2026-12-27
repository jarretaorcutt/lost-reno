// A 360 degree room view: drag, swipe, scroll or use the arrow keys to look around.
import * as THREE from 'three';
export function createPano(canvas, url, {turn = 180, onReady} = {}) {
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const renderer = new THREE.WebGLRenderer({canvas, antialias: true}), scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(72, 1, .1, 50);
  const ball = new THREE.Mesh(new THREE.SphereGeometry(10, 96, 60).scale(-1, 1, 1), new THREE.MeshBasicMaterial()); scene.add(ball); ball.visible = false;
  let lon = turn, lat = -4, vx = still ? 0 : .05, vy = 0, fov = 72, held = null, raf = 0, visible = true, touched = false; const pts = new Map(); let pinch = 0;
  const draw = () => { const a = THREE.MathUtils.degToRad(lon), b = THREE.MathUtils.degToRad(lat); camera.lookAt(Math.cos(b) * Math.cos(a), Math.sin(b), Math.cos(b) * Math.sin(a)); camera.fov = camera.aspect < 1 ? fov + 8 : fov - 6; camera.updateProjectionMatrix(); renderer.render(scene, camera); };
  const size = () => { const w = canvas.clientWidth, h = canvas.clientHeight; if (!w || !h) return; renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2)); renderer.setSize(w, h, false); camera.aspect = w / h; draw(); };
  const loop = () => { raf = 0; if (!visible) return; if (!held) { lon += vx; lat = Math.max(-70, Math.min(70, lat + vy)); if (touched) { vx *= .93; vy *= .93; } } draw(); if (!touched && !still || held || Math.abs(vx) + Math.abs(vy) > .004) raf = requestAnimationFrame(loop); };
  const wake = () => { if (!raf) raf = requestAnimationFrame(loop); };
  new THREE.TextureLoader().load(url, t => { t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = renderer.capabilities.getMaxAnisotropy(); t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; ball.material.map = t; ball.material.needsUpdate = true; ball.visible = true; size(); wake(); onReady?.(); }, undefined, () => onReady?.('error'));
  canvas.addEventListener('pointerdown', e => { canvas.setPointerCapture(e.pointerId); pts.set(e.pointerId, e); touched = true; vx = vy = 0; held = {x: e.clientX, y: e.clientY}; wake(); });
  canvas.addEventListener('pointermove', e => {
    if (!pts.has(e.pointerId)) return; pts.set(e.pointerId, e);
    if (pts.size === 2) { const [a, b] = [...pts.values()], d = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY); if (pinch) zoom((pinch - d) * .15); pinch = d; return; }
    const k = camera.fov / canvas.clientHeight; vx = -(e.clientX - held.x) * k; vy = (e.clientY - held.y) * k; lon += vx; lat = Math.max(-70, Math.min(70, lat + vy)); held = {x: e.clientX, y: e.clientY};
  });
  const up = e => { pts.delete(e.pointerId); pinch = 0; if (!pts.size) held = null; else { const p = [...pts.values()][0]; held = {x: p.clientX, y: p.clientY}; } if (still) vx = vy = 0; wake(); };
  canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);
  const zoom = d => { fov = Math.max(34, Math.min(86, fov + d)); touched = true; draw(); };
  canvas.addEventListener('wheel', e => { if (!e.ctrlKey && document.activeElement !== canvas) return; e.preventDefault(); zoom(e.deltaY * .03); }, {passive: false});
  canvas.tabIndex = 0; canvas.addEventListener('keydown', e => { const k = {ArrowLeft: [-7, 0], ArrowRight: [7, 0], ArrowUp: [0, 6], ArrowDown: [0, -6]}[e.key]; if (e.key === '+' || e.key === '=') zoom(-6); else if (e.key === '-') zoom(6); else if (k) { touched = true; vx = vy = 0; lon += k[0]; lat = Math.max(-70, Math.min(70, lat + k[1])); draw(); } else return; e.preventDefault(); });
  new ResizeObserver(size).observe(canvas); new IntersectionObserver(e => { visible = e[0].isIntersecting; if (visible) wake(); }).observe(canvas);
  return {zoom, turn: d => { touched = true; lon += d; draw(); }};
}
