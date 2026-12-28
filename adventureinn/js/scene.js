// The inn's grounds, live in the browser. Model: models/adventure-inn.glb
import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {DRACOLoader} from 'three/addons/loaders/DRACOLoader.js';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {EffectComposer} from 'three/addons/postprocessing/EffectComposer.js';
import {RenderPass} from 'three/addons/postprocessing/RenderPass.js';
import {UnrealBloomPass} from 'three/addons/postprocessing/UnrealBloomPass.js';
import {OutputPass} from 'three/addons/postprocessing/OutputPass.js';
import {createEdge} from '../../shared/edge.js';

const BASE = new URL('..', import.meta.url).href;
// lodge(x, y, height): metres measured from the lodge's north-west corner. aerial(px, py, height): pixels on the 2010 aerial.
export const lodge = (x, y, h) => new THREE.Vector3(78.64 + .955 * x - .296 * y, h, -(25.61 + .296 * x + .955 * y));
export const aerial = (px, py, h) => new THREE.Vector3((px - 785) * .2, h, (py - 590) * .2);

export const VIEWS = {
  hero: {name: 'Virginia Street', at: lodge(45, 4, 2.2), to: lodge(17.5, -12, 7.4), tall: lodge(17, -7, 7.6)},
  street: {name: 'From Virginia Street', at: lodge(41, 3, 2.3), to: lodge(15.5, -6.5, 4.6)},
  wheel: {name: 'The water wheel', at: lodge(31, -8, 1.7), to: lodge(18, -7, 4.1)},
  drive: {name: 'The front drive', at: lodge(19, 21, 1.8), to: lodge(9, -2, 3.9)},
  sign: {name: 'The neon sign', at: lodge(38, 0, 1.9), to: lodge(22, -10.5, 4.7)},
  patio: {name: 'The ceremony patio', at: new THREE.Vector3(83.5, 2, -36.9), to: new THREE.Vector3(70.4, 1.45, -36)},
  suites: {name: 'The Super Suites', at: aerial(905, 470, 5), to: aerial(860, 575, 3)},
  row: {name: 'The long row', at: aerial(1145, 478, 3.2), to: aerial(900, 455, 1.6)},
  above: {name: 'From above', at: new THREE.Vector3(150, 52, -92), to: new THREE.Vector3(56, 0, -8)}
};

const LOOK = {
  night: {top: '#15103a', mid: '#3d2f78', low: '#c66a5a', hemi: ['#7d74d6', '#4a3a52', 1.9], sun: ['#a59cff', .8], exposure: 1.08, glow: 1, bloom: .34, fog: '#3a2c66', near: 90, far: 620, lamps: 1},
  day: {top: '#3f7fc4', mid: '#8fbfe6', low: '#eef3ea', hemi: ['#dbe8ff', '#a3967c', 2.1], sun: ['#fff0d2', 3.9], exposure: 1.0, glow: .16, bloom: 0, fog: '#d3e2ea', near: 220, far: 900, lamps: 0}
};

export async function createScene(canvas, {time = 'night', view = 'street', controls = false, drift = true, onProgress} = {}) {
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const renderer = new THREE.WebGLRenderer({canvas, antialias: false, powerPreference: 'high-performance'});
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.shadowMap.autoUpdate = false;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(38, 1, .3, 1500);
  scene.fog = new THREE.Fog('#000', 100, 600);

  const sky = new THREE.Mesh(new THREE.SphereGeometry(1100, 32, 20), new THREE.ShaderMaterial({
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
  sun.position.set(185, 105, 75); sun.target.position.set(80, 0, -20); sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, {left: -75, right: 75, top: 60, bottom: -60, near: 20, far: 330}); sun.shadow.bias = -.0006; sun.shadow.normalBias = .06;
  scene.add(hemi, sun, sun.target);
  // floodlights on the lodge, wheel, sign and courtyard, as seen in the 1992 footage
  const lamps = new THREE.Group(); scene.add(lamps);
  const flood = (from, to, color, power, angle = .9, reach = 34) => { const l = new THREE.SpotLight(color, power, reach, angle, .9, 1.6); l.position.copy(from); l.target.position.copy(to); lamps.add(l, l.target); };
  flood(lodge(23.5, -1, .4), lodge(17, -5, 4.5), '#ffd58a', 62);
  flood(lodge(22.4, -10, .4), lodge(16.5, -9.5, 5), '#ffd08a', 58);
  flood(lodge(9, 9, .5), lodge(8.5, 0, 4), '#ffdf9c', 55);
  flood(lodge(29, -13, 1), lodge(23.4, -12.6, 5.5), '#fff0e2', 16, .7, 20);
  const bulb = (p, color, power, reach) => { const l = new THREE.PointLight(color, power, reach, 1.7); l.position.copy(p); lamps.add(l); };
  bulb(aerial(1136, 409, 2.6), '#ffc58a', 26, 22); bulb(aerial(1010, 465, 4), '#ffc78c', 60, 46); bulb(aerial(850, 520, 5), '#ffc78c', 70, 52);

  const draco = new DRACOLoader().setDecoderPath(BASE + 'vendor/three/draco/');
  const file = await new GLTFLoader().setDRACOLoader(draco).loadAsync(BASE + 'models/adventure-inn.glb', e => onProgress?.(e.loaded / 1.83e6));
  draco.dispose();
  const model = file.scene, glowing = new Map(); let wheel;
  model.traverse(o => {
    if (o.name === 'wheel') wheel = o;
    if (!o.isMesh) return;
    o.castShadow = !/ground|neighbour|bulb|water|Ground light/i.test(o.name); o.receiveShadow = true;
    const m = o.material;
    if (m.map) m.map.anisotropy = 8;
    if (/Lea|Pine|Hedge/.test(m.name)) { m.side = THREE.DoubleSide; m.roughness = .85; }
    if (/Asphalt|Road/.test(m.name)) m.roughness = .82;
    if (/Window glass/.test(m.name)) { m.emissive.set('#ff9d45'); m.emissiveIntensity = .55; }
    if (/Neon yellow/.test(m.name)) { m.emissive.set('#d8ff5a'); m.color.set('#d8ff5a'); }
    if (m.emissiveIntensity && (m.emissive.r + m.emissive.g + m.emissive.b) > .02) glowing.set(m, /Sign cream|Sign white/.test(m.name) ? .55 : Math.min(m.emissiveIntensity, 3));
  });
  scene.add(model);

  const target = new THREE.WebGLRenderTarget(4, 4, {type: THREE.HalfFloatType, samples: 4});
  const composer = new EffectComposer(renderer, target), bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), .6, .5, 1);
  composer.addPass(new RenderPass(scene, camera)); composer.addPass(bloom); composer.addPass(new OutputPass());

  const aim = new THREE.Vector3(), home = new THREE.Vector3();
  let edge = null, stale = false, was = false;
  let orbit = null, current = 'night', move = null, tick = 0, visible = true, raf = 0, last = 0;
  const api = {
    camera, scene, renderer, VIEWS,
    setTime(t) {
      const k = LOOK[t]; current = t; const u = sky.material.uniforms;
      u.a.value.set(k.top); u.b.value.set(k.mid); u.c.value.set(k.low); u.stars.value = t === 'night' ? 1 : 0; u.clouds.value = t === 'day' ? 1 : 0;
      hemi.color.set(k.hemi[0]); hemi.groundColor.set(k.hemi[1]); hemi.intensity = k.hemi[2]; sun.color.set(k.sun[0]); sun.intensity = k.sun[1];
      scene.fog.color.set(k.fog); scene.fog.near = k.near; scene.fog.far = k.far; renderer.toneMappingExposure = k.exposure;
      bloom.strength = k.bloom; bloom.enabled = k.bloom > 0; lamps.visible = !!k.lamps; glowing.forEach((v, m) => m.emissiveIntensity = v * (t === 'day' && /glass/i.test(m.name) ? 0 : k.glow));
      renderer.shadowMap.needsUpdate = true; api.render();
    },
    go(name, instant = still) {
      const v = VIEWS[name]; if (!v) return; const wide = camera.aspect < 1 ? 1 + (1 - camera.aspect) * .75 : 1;
      const to = camera.aspect < 1 && v.tall ? v.tall : v.to, at = to.clone().add(v.at.clone().sub(to).multiplyScalar(wide)); at.y = v.tall ? v.at.y : Math.max(1.4, at.y);
      if (instant) { camera.position.copy(at); aim.copy(to); move = null; } else { // rise over any building between here and there
        let lift = Math.min(14, camera.position.distanceTo(at) * .10); const q = new THREE.Vector3(); if (edge) for (let i = 1; i < 48; i++) { const t = i / 48, w = Math.sin(t * Math.PI); q.lerpVectors(camera.position, at, t); if (w > .3) lift = Math.max(lift, Math.min(55, (edge.roof(q) + 1 - q.y) / w)); }
        move = {p0: camera.position.clone(), a0: aim.clone(), p1: at, a1: to.clone(), t: 0, lift}; was = false;
      }
      home.copy(at); if (orbit && instant) orbit.target.copy(aim); if (instant) { camera.lookAt(aim); api.render(); }
    },
    project(p) { const q = p.clone().project(camera); return {x: (q.x + 1) / 2 * canvas.clientWidth, y: (1 - q.y) / 2 * canvas.clientHeight, front: q.z < 1, near: camera.position.distanceTo(p)}; },
    onframe: null,
    render() { composer.render(); api.onframe?.(); },
    resize() {
      const w = canvas.clientWidth, h = canvas.clientHeight; if (!w || !h) return; const d = Math.min(devicePixelRatio || 1, w < 700 ? 1.5 : 1.75);
      renderer.setPixelRatio(d); renderer.setSize(w, h, false); composer.setPixelRatio(d); composer.setSize(w, h); camera.aspect = w / h; camera.fov = w / h < .8 ? 46 : 36; camera.updateProjectionMatrix();
    }
  };
  api.resize(); api.go(view, true);
  const good = new THREE.Vector3(), goodAim = new THREE.Vector3();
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
    try { edge = createEdge(renderer, scene, model, new THREE.Vector3(0, 0, 0), 224, Object.values(VIEWS).map(v => v.at || v)); api.edge = edge; api.resize(); } catch (x) { console.warn(x); }
    orbit = new OrbitControls(camera, canvas); Object.assign(orbit, {enableDamping: !still, dampingFactor: .08, minDistance: 3, maxDistance: 190, maxPolarAngle: 1.555, zoomSpeed: .7}); orbit.target.copy(aim);
    orbit.addEventListener('start', () => move = null); orbit.addEventListener('change', () => { orbit.target.y = Math.max(.4, orbit.target.y); camera.position.y = Math.max(.9, camera.position.y); keepOut(); if (still) api.render(); }); orbit.update(); canvas.tabIndex = 0; orbit.listenToKeyEvents(canvas); orbit.keyPanSpeed = 24;
  }
  api.setTime(time);
  const frame = now => {
    raf = 0; if (!visible) return; const dt = Math.min(.05, (now - last) / 1000 || 0); last = now; tick += dt;
    if (wheel && !still) wheel.rotateZ(-dt * .32);
    if (move) {
      move.t = Math.min(1, move.t + dt / 2.4); const e = move.t * move.t * (3 - 2 * move.t); camera.position.lerpVectors(move.p0, move.p1, e); camera.position.y += Math.sin(e * Math.PI) * move.lift; aim.lerpVectors(move.a0, move.a1, e);
      if (orbit) orbit.target.copy(aim); camera.lookAt(aim); if (move.t >= 1) move = null;
    } else if (orbit) orbit.update();
    else if (drift && !still) { camera.position.set(home.x + Math.sin(tick * .11) * 2.2, home.y + Math.sin(tick * .17) * .35, home.z + Math.sin(tick * .09) * 3.4); camera.lookAt(aim); }
    api.render(); next();
  };
  const next = () => { if (!raf && visible && !(still && !orbit && !move)) raf = requestAnimationFrame(frame); };
  new IntersectionObserver(e => { visible = e[0].isIntersecting && !document.hidden; next(); }).observe(canvas);
  document.addEventListener('visibilitychange', () => { visible = !document.hidden; next(); });
  new ResizeObserver(() => { api.resize(); api.render(); }).observe(canvas);
  next();
  return api;
}
