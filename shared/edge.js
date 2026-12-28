// The hard edge: a map of what is solid, drawn once from the model itself, so a visitor can walk up to a wall and never through it.
import * as THREE from 'three';
const SOFT = /Ground|Asphalt|Concrete|Road|Water|Lake|Hills|Grass|Lawn|Terrain|Dirt|Gravel|Sidewalk|Paving|Ballast|Sky/i, N = 512;
export function createEdge(renderer, scene, model, mid, half, stand = []) {
  const size = half * 2, cell = size / N, x0 = mid.x - half, z0 = mid.z - half, LOW = -20, SPAN = 240;
  const paint = new THREE.ShaderMaterial({side: THREE.DoubleSide, toneMapped: false, fog: false,
    vertexShader: 'varying float h; void main(){ vec4 p=vec4(position,1.);\n#ifdef USE_INSTANCING\np=instanceMatrix*p;\n#endif\np=modelMatrix*p; h=p.y; gl_Position=projectionMatrix*viewMatrix*p; }',
    fragmentShader: `varying float h; void main(){ float v=clamp((h-(${LOW}.))/${SPAN}.,0.,1.)*65535.; gl_FragColor=vec4(floor(v/256.)/255.,mod(floor(v),256.)/255.,1.,1.); }`});
  const target = new THREE.WebGLRenderTarget(N, N, {minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter}), cam = new THREE.OrthographicCamera(-half, half, half, -half, .1, 600), px = new Uint8Array(N * N * 4);
  let top, solid; const at = p => { const i = Math.floor((p.x - x0) / cell), j = Math.floor((p.z - z0) / cell); return i < 0 || j < 0 || i >= N || j >= N ? -1 : j * N + i; };
  // looking straight down gives the top of everything; straight up gives how low it reaches
  const shoot = up => {
    cam.position.set(mid.x, up ? -60 : 300, mid.z); cam.up.set(0, 0, up ? 1 : -1); cam.lookAt(mid.x, up ? 300 : -60, mid.z); cam.updateMatrixWorld();
    renderer.setRenderTarget(target); renderer.clear(); renderer.render(scene, cam); renderer.readRenderTargetPixels(target, 0, 0, N, N, px);
    const out = new Float32Array(N * N);
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { // back to one map, x across and z down
      const k = (j * N + (up ? N - 1 - i : i)) * 4, z = up ? j : N - 1 - j; out[z * N + (up ? N - 1 - i : i)] = px[k + 2] ? LOW + (px[k] * 256 + px[k + 1]) / 65535 * SPAN : NaN;
    }
    return out;
  };
  const api = {
    build() {
      const off = [], hide = o => { if (o.visible) { o.visible = false; off.push(o); } };
      scene.children.forEach(o => { if (o !== model) hide(o); }); model.traverse(o => { if (o.isMesh && SOFT.test(o.material.name)) hide(o); });
      const bg = scene.overrideMaterial, was = renderer.getClearColor(new THREE.Color()), a = renderer.getClearAlpha(), sh = renderer.shadowMap.enabled, tm = renderer.toneMapping; scene.overrideMaterial = paint; renderer.setClearColor(0, 0); renderer.shadowMap.enabled = false; renderer.toneMapping = THREE.NoToneMapping;
      top = shoot(false); const low = shoot(true);
      renderer.setRenderTarget(null); renderer.setClearColor(was, a); renderer.shadowMap.enabled = sh; renderer.toneMapping = tm; scene.overrideMaterial = bg; off.forEach(o => o.visible = true);
      // walls are what stands on the ground; close doorways and gaps, then fill what they enclose
      const wall = new Uint8Array(N * N), r = Math.max(1, Math.round(1.1 / cell)), grown = new Uint8Array(N * N), tmp = new Uint8Array(N * N);
      for (let k = 0; k < N * N; k++) wall[k] = low[k] < 1.5 && top[k] > 2.6 ? 1 : 0;
      for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) if (wall[j * N + i]) for (let d = -r; d <= r; d++) if (i + d >= 0 && i + d < N) tmp[j * N + i + d] = 1;
      for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) if (tmp[j * N + i]) for (let d = -r; d <= r; d++) if (j + d >= 0 && j + d < N) grown[(j + d) * N + i] = 1;
      const seen = new Uint8Array(N * N), st = []; for (let i = 0; i < N; i++) for (const k of [i, (N - 1) * N + i, i * N, i * N + N - 1]) if (!grown[k] && !seen[k]) { seen[k] = 1; st.push(k); }
      const near = (k, f) => { const i = k % N; if (i) f(k - 1); if (i < N - 1) f(k + 1); if (k >= N) f(k - N); if (k < N * (N - 1)) f(k + N); };
      while (st.length) near(st.pop(), k => { if (!grown[k] && !seen[k]) { seen[k] = 1; st.push(k); } });
      solid = new Uint8Array(N * N); for (let k = 0; k < N * N; k++) solid[k] = seen[k] ? 0 : 1;
      // a lamp post, a parked car or a small tree is not a building
      const done = new Uint8Array(N * N); for (let s = 0; s < N * N; s++) if (solid[s] && !done[s]) { const all = [s]; done[s] = 1; let n = 0; for (let q = 0; q < all.length; q++) { n += wall[all[q]] || !grown[all[q]] ? 1 : 0; near(all[q], k => { if (solid[k] && !done[k]) { done[k] = 1; all.push(k); } }); } if (n * cell * cell < 14) all.forEach(k => solid[k] = 0); }
      // a big roof whose back was never drawn is a building too, unless one of the page's own views stands under it
      const under = new Uint8Array(N * N); for (let k = 0; k < N * N; k++) under[k] = !solid[k] && top[k] > 2.6 ? 1 : 0;
      const keep = new Set(stand.map(p => at(p))); for (let s = 0; s < N * N; s++) if (under[s] === 1) { const all = [s]; under[s] = 2; let mine = false; for (let q = 0; q < all.length; q++) { mine ||= keep.has(all[q]); near(all[q], k => { if (under[k] === 1) { under[k] = 2; all.push(k); } }); } if (!mine && all.length * cell * cell > 80) all.forEach(k => solid[k] = 1); }
      // the roof above each solid spot, taken from its neighbours where the edge has been widened
      for (let pass = 0; pass <= r; pass++) { const t = top.slice(); for (let k = 0; k < N * N; k++) if (solid[k] && !(t[k] > 2.6)) near(k, q => { if (t[q] > 2.6) top[k] = Math.max(top[k] || 0, t[q]); }); }
      return api;
    },
    roof(p) { const k = at(p); return k >= 0 && solid[k] ? top[k] + .8 : -Infinity; },
    inside(p) { return p.y < api.roof(p); },
    share() { let n = 0; for (const v of solid) n += v; return n / solid.length; }, map: () => ({solid, top, N})
  };
  return api.build();
}
