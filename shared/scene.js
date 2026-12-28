// One building, live in the browser. Everything that differs between buildings comes from the page's config:
// {model, views:{name:{at:[x,y,z],to:[x,y,z],tall?}}, look:{day:{},night:{}}, floods:[], bulbs:[], sun:[x,y,z], center, reach, far}
import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {DRACOLoader} from 'three/addons/loaders/DRACOLoader.js';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {EffectComposer} from 'three/addons/postprocessing/EffectComposer.js';
import {RenderPass} from 'three/addons/postprocessing/RenderPass.js';
import {UnrealBloomPass} from 'three/addons/postprocessing/UnrealBloomPass.js';
import {OutputPass} from 'three/addons/postprocessing/OutputPass.js';
import {createEdge} from './edge.js';

const HERE = new URL('.', import.meta.url).href;
// model metres: x and y on the ground, z up
const V = p => new THREE.Vector3(p[0], p[2], -p[1]);

const LOOK = {
  night: {top: '#101a3c', mid: '#33477e', low: '#d08a5a', hemi: ['#7f8ad0', '#4d4146', 1.7], sun: ['#a9b2ff', .7], exposure: 1.05, glow: 1, bloom: .34, fog: '#33406a', near: 60, far: 420, lamps: 1},
  day: {top: '#3f7fc4', mid: '#8fbfe6', low: '#eef3ea', hemi: ['#dbe8ff', '#a3967c', 2.1], sun: ['#fff0d2', 3.9], exposure: 1.0, glow: .16, bloom: 0, fog: '#d3e2ea', near: 220, far: 900, lamps: 0}
};

export async function createScene(canvas, cfg, {time = 'day', view, controls = false, drift = true, inPage = false, onProgress} = {}) {
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches, R = cfg.reach || 34, floor = cfg.floor || 0;
  const VIEWS = Object.fromEntries(Object.entries(cfg.views).map(([k, v]) => [k, {at: V(v.at), to: V(v.to), tall: v.tall && V(v.tall), slim: v.slim && V(v.slim), hide: v.hide}]));
  const look = {day: {...LOOK.day, ...cfg.look?.day}, night: {...LOOK.night, ...cfg.look?.night}};
  const renderer = new THREE.WebGLRenderer({canvas, antialias: false, powerPreference: 'high-performance'});
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.shadowMap.autoUpdate = false;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(38, 1, cfg.near || .3, cfg.far || 1500);
  scene.fog = new THREE.Fog('#000', 100, 600);

  const sky = new THREE.Mesh(new THREE.SphereGeometry((cfg.far || 1500) * .75, 32, 20), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false, toneMapped: false,
    uniforms: {a: {value: new THREE.Color()}, b: {value: new THREE.Color()}, c: {value: new THREE.Color()}, stars: {value: 1}, clouds: {value: 0}},
    vertexShader: 'varying vec3 d; void main(){ d=normalize(position); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `varying vec3 d; uniform vec3 a,b,c; uniform float stars,clouds;
      float h(vec2 p){ return fract(sin(dot(p,vec2(41.3,289.1)))*45758.5); }
      float n(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y); }
      float f(vec2 p){ return n(p)*.5+n(p*2.1)*.26+n(p*4.3)*.14+n(p*8.7)*.07; }
      void main(){ vec3 v=normalize(d); float y=max(v.y,0.); vec3 k=mix(c,b,smoothstep(0.,.20,y)); k=mix(k,a,smoothstep(.14,.72,y));
        vec2 q=v.xz/(v.y+.12); k=mix(k,vec3(1.),clouds*smoothstep(.50,.78,f(q*1.5+3.))*smoothstep(.02,.22,y)*.85);
        k=mix(k,c*1.05,(1.-clouds)*smoothstep(.48,.8,f(q*vec2(.7,2.2)+9.))*(1.-smoothstep(.05,.5,y))*.35);
        vec2 g=vec2(atan(v.z,v.x)*150.,asin(v.y)*150.); vec2 id=floor(g); float s=step(.9965,h(id)); float r=length(fract(g)-.5); k+=stars*s*smoothstep(.32,.0,r)*smoothstep(.12,.5,y)*vec3(.95,.92,1.);
        gl_FragColor=vec4(k,1.);
        #include <colorspace_fragment>
      }`
  }));
  scene.add(sky);

  const hemi = new THREE.HemisphereLight(), sun = new THREE.DirectionalLight();
  const mid = V(cfg.center || [0, 0, 0]); sun.target.position.copy(mid); sun.position.copy(mid).add(V(cfg.sun || [-52, -44, 62])); sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, {left: -R, right: R, top: R, bottom: -R, near: 1, far: 400}); sun.shadow.bias = -.0005; sun.shadow.normalBias = .04 * R / 34;
  scene.add(hemi, sun, sun.target);
  // evening lights: floods [from, to, colour, power, angle, reach], bulbs [at, colour, power, reach]
  const lamps = new THREE.Group(); scene.add(lamps);
  for (const [from, to, color, power, angle = .9, reach = 26] of cfg.floods || []) { const l = new THREE.SpotLight(color, power, reach, angle, .9, 1.6); l.position.copy(V(from)); l.target.position.copy(V(to)); lamps.add(l, l.target); }
  for (const [p, color, power, reach] of cfg.bulbs || []) { const l = new THREE.PointLight(color, power, reach, 1.7); l.position.copy(V(p)); lamps.add(l); }

  const draco = new DRACOLoader().setDecoderPath(HERE + 'three/draco/');
  const file = await new GLTFLoader().setDRACOLoader(draco).loadAsync(cfg.model, e => onProgress?.(e.loaded / (cfg.bytes || 1e6)));
  draco.dispose();
  const model = file.scene, glowing = new Map();
  model.traverse(o => {
    if (!o.isMesh) return; const m = o.material;
    o.castShadow = !/Ground|Asphalt|Concrete|Road|Water|Lake|Hills/i.test(m.name); o.receiveShadow = !/Hills/i.test(m.name);
    if (m.map) m.map.anisotropy = 8;
    if (/needles|leaf|flag|Cloth/i.test(m.name)) { m.side = THREE.DoubleSide; m.roughness = .85; }
    if (m.metalness > .3) { m.metalness = .15; m.roughness = Math.max(.4, m.roughness); }
    if (/Lit window/.test(m.name)) { m.emissive.set('#ffb765'); m.emissiveIntensity = .8; }
    if (/Water|Lake/.test(m.name)) { m.roughness = .32; m.metalness = 0; m.color.lerp(new THREE.Color('#5d93ab'), .55); }
    if (m.map && !m.emissiveMap && m.emissive.r + m.emissive.g + m.emissive.b > .02) m.emissiveMap = m.map; // a lit sign glows in its own colors
    if (m.emissiveIntensity && (m.emissive.r + m.emissive.g + m.emissive.b) > .02) glowing.set(m, Math.min(m.emissiveIntensity, 3));
  });
  scene.add(model);
  // a place with two lives keeps both in one model: a view's hide says which parts are not there yet, or no longer
  let era; const setEra = h => { h ??= ''; if (h === era) return; era = h; const r = h && new RegExp('^(' + h + ')'); model.traverse(o => { if (!o.isMesh && o.parent && /^\w+$/.test(o.name)) o.visible = !(r && r.test(o.name)); }); renderer.shadowMap.needsUpdate = true; stale = true; };
  let edge = null, stale = false; const good = new THREE.Vector3(), goodAim = new THREE.Vector3(); let was = false;

  const target = new THREE.WebGLRenderTarget(4, 4, {type: THREE.HalfFloatType, samples: 4});
  const composer = new EffectComposer(renderer, target), bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), .6, .5, 1);
  composer.addPass(new RenderPass(scene, camera)); composer.addPass(bloom); composer.addPass(new OutputPass());

  const aim = new THREE.Vector3(), home = new THREE.Vector3();
  view ||= Object.keys(VIEWS)[0];
  let orbit = null, current = 'night', move = null, tick = 0, visible = true, raf = 0, last = 0;
  const api = {
    camera, scene, renderer, VIEWS,
    setTime(t) {
      const k = look[t]; current = t; const u = sky.material.uniforms;
      u.a.value.set(k.top); u.b.value.set(k.mid); u.c.value.set(k.low); u.stars.value = t === 'night' ? 1 : 0; u.clouds.value = t === 'day' ? 1 : 0;
      hemi.color.set(k.hemi[0]); hemi.groundColor.set(k.hemi[1]); hemi.intensity = k.hemi[2]; sun.color.set(k.sun[0]); sun.intensity = k.sun[1];
      scene.fog.color.set(k.fog); scene.fog.near = k.near; scene.fog.far = k.far; renderer.toneMappingExposure = k.exposure;
      bloom.strength = k.bloom; bloom.enabled = k.bloom > 0; lamps.visible = !!k.lamps; glowing.forEach((v, m) => m.emissiveIntensity = v * (t === 'day' && /Lit window/i.test(m.name) ? 0 : k.glow));
      renderer.shadowMap.needsUpdate = true; api.render();
    },
    go(name, instant = still) {
      const v = VIEWS[name]; if (!v) return; const swap = () => setEra(v.hide); const wide = camera.aspect < 1 ? 1 + (1 - camera.aspect) * .75 : 1;
      const to = camera.aspect < 1 && v.tall ? v.tall : v.to, at = to.clone().add(v.at.clone().sub(to).multiplyScalar(wide)); at.y = v.tall ? v.at.y : Math.max(floor + 1.4, at.y); if (camera.aspect < 1 && v.slim) at.copy(v.slim);
      if (instant) { swap(); camera.position.copy(at); aim.copy(to); move = null; } else { // rise over any building between here and there
        let lift = Math.min(14, camera.position.distanceTo(at) * .10); const q = new THREE.Vector3(); if (edge) for (let i = 1; i < 48; i++) { const t = i / 48, w = Math.sin(t * Math.PI); q.lerpVectors(camera.position, at, t); if (w > .3) lift = Math.max(lift, Math.min(55, (edge.roof(q) + 1 - q.y) / w)); }
        move = {p0: camera.position.clone(), a0: aim.clone(), p1: at, a1: to.clone(), t: 0, swap, lift}; was = false;
      }
      home.copy(at); if (orbit && instant) orbit.target.copy(aim); if (instant) { camera.lookAt(aim); api.render(); }
    },
    project(p) { const q = p.clone().project(camera); return {x: (q.x + 1) / 2 * canvas.clientWidth, y: (1 - q.y) / 2 * canvas.clientHeight, front: q.z < 1, near: camera.position.distanceTo(p)}; },
    onframe: null,
    render() { composer.render(); api.onframe?.(); },
    resize() {
      const w = canvas.clientWidth, h = canvas.clientHeight; if (!w || !h) return; const d = Math.min(devicePixelRatio || 1, w < 700 ? 1.5 : 1.75);
      renderer.setPixelRatio(d); renderer.setSize(w, h, false); composer.setPixelRatio(d); composer.setSize(w, h); camera.aspect = w / h; camera.fov = w / h < .8 ? 50 : cfg.fov || 40; camera.updateProjectionMatrix();
    }
  };
  api.resize(); api.go(view, true);
  // walk up to a wall, never through it: come in closer first, and if there is no room, stay where you were
  const spot = new THREE.Vector3();
  const keepOut = () => {
    if (!edge || move) return; if (stale) { edge.build(); stale = false; }
    const c = camera.position;
    if (edge.inside(c)) {
      if (!was) return; // it started in here, so let it out
      let ok = false; const d = c.distanceTo(orbit.target);
      for (let k = 1; k <= 24 && !ok; k++) { spot.lerpVectors(c, orbit.target, k * .025); if (spot.distanceTo(orbit.target) < Math.min(d, 4)) break; ok = !edge.inside(spot); }
      if (ok && spot.distanceTo(good) < 6) c.copy(spot); else { c.copy(good); orbit.target.copy(goodAim); }
      camera.lookAt(orbit.target);
    }
    good.copy(c); goodAim.copy(orbit.target); was = true;
  };
  if (controls) {
    try { edge = createEdge(renderer, scene, model, mid, Math.min(260, (cfg.maxDistance || 70) + R), Object.values(VIEWS).map(v => v.at)); api.edge = edge; api.resize(); } catch (x) { console.warn(x); }
    orbit = new OrbitControls(camera, canvas); Object.assign(orbit, {enableDamping: !still, dampingFactor: .08, minDistance: 2.5, maxDistance: cfg.maxDistance || 70, maxPolarAngle: 1.555, zoomSpeed: .7}); orbit.target.copy(aim);
    orbit.addEventListener('start', () => move = null); orbit.addEventListener('change', () => { orbit.target.y = Math.max(floor + .4, orbit.target.y); camera.position.y = Math.max(floor + .9, camera.position.y); keepOut(); if (still) api.render(); }); orbit.update(); canvas.tabIndex = 0; orbit.listenToKeyEvents(canvas); orbit.keyPanSpeed = 24;
    // inside a page: the wheel scrolls the page until the model is clicked, and a vertical swipe still scrolls
    if (inPage) { orbit.enableZoom = false; canvas.style.touchAction = 'pan-y'; canvas.addEventListener('pointerdown', () => orbit.enableZoom = true); canvas.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') orbit.enableZoom = false; }); }
  }
  api.setTime(time);
  const frame = now => {
    raf = 0; if (!visible) return; const dt = Math.min(.05, (now - last) / 1000 || 0); last = now; tick += dt;
    if (move) {
      move.t = Math.min(1, move.t + dt / 2.4); const e = move.t * move.t * (3 - 2 * move.t); if (e > .5) move.swap(); camera.position.lerpVectors(move.p0, move.p1, e); camera.position.y += Math.sin(e * Math.PI) * move.lift; aim.lerpVectors(move.a0, move.a1, e);
      if (orbit) orbit.target.copy(aim); camera.lookAt(aim); if (move.t >= 1) move = null;
    } else if (orbit) orbit.update();
    else if (drift && !still) { camera.position.set(home.x + Math.sin(tick * .11) * (cfg.drift ?? 1.4), home.y + Math.sin(tick * .17) * .25 * (cfg.drift ?? 1.4), home.z + Math.sin(tick * .09) * .85 * (cfg.drift ?? 1.4)); camera.lookAt(aim); }
    api.render(); next();
  };
  const next = () => { if (!raf && visible && !(still && !orbit && !move)) raf = requestAnimationFrame(frame); };
  new IntersectionObserver(e => { visible = e[0].isIntersecting && !document.hidden; next(); }).observe(canvas);
  document.addEventListener('visibilitychange', () => { visible = !document.hidden; next(); });
  new ResizeObserver(() => { api.resize(); api.render(); }).observe(canvas);
  next();
  return api;
}
