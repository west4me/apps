import * as THREE from '../timewalk/three.module.min.js';
import { FOODS, makeFood, rng } from './foods.js?v=1';
import { cutMesh } from './cut.js?v=1';
import { sfx, wake, setSound, soundOn } from './sound.js?v=1';

const $ = (id) => document.getElementById(id);
const canvas = $('stage');
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const { PI, sin, cos, abs, min, max, hypot, atan2 } = Math;
const mix = (a, b, t) => a + (b - a) * t;
const clamp = (v, a = 0, b = 1) => min(b, max(a, v));
const V = (x, y, z) => new THREE.Vector3(x, y, z);

let renderer;
try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }); } catch {
  $('pitch').textContent = 'This game needs WebGL, which is turned off or missing in this browser. Try another browser or device.';
  $('play').disabled = true;
  throw new Error('WebGL is not available');
}
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.NeutralToneMapping;
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(20, 1, 0.5, 80);
scene.background = new THREE.Color();

// ---------- Light ----------
{
  const room = new THREE.Scene();
  const box = (w, h, x, y, z, v) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(v, v, v), side: THREE.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); room.add(m); };
  room.background = new THREE.Color(0.42, 0.42, 0.45);
  box(5, 5, -5, 7, -4, 7); box(7, 2, 6, 5, 3, 2.4); box(9, 9, 0, -5, 0, 0.7);
  const p = new THREE.PMREMGenerator(renderer);
  scene.environment = p.fromScene(room, 0.03).texture;
  scene.environmentIntensity = 0.62;
}
const sun = new THREE.DirectionalLight('#fff3e0', 2.5);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
Object.assign(sun.shadow.camera, { left: -4, right: 4, top: 4, bottom: -4, near: 1, far: 24 });
sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.02; sun.shadow.radius = 5;
scene.add(sun, sun.target);

// ---------- State the drawing reads each frame ----------
const look = { elev: 82, w: 1.9, h: 1.78, x: 0, y: 0, z: 0, side: 0, dim: 0, flash: 0, shake: 0, sunX: -5, sunY: 6.4, sunZ: -4, sun: 2.5, pool: 0, burst: 0, burstA: 0, line: 0 };
const table = new THREE.Color(FOODS[4].table), night = new THREE.Color('#15131f'), white = new THREE.Color('#ffffff');
const line = { nx: 1, nz: 0, d: 0, set: false };
const uLine = { value: new THREE.Vector4(1, 0, 0, 0) };

// ---------- Table: flat color, with shadows, stains and marks laid over it ----------
const flat = (geo, mat, y) => { const m = new THREE.Mesh(geo, mat); m.rotation.x = -PI / 2; m.position.y = y; m.renderOrder = y * 1000; scene.add(m); return m; };
const shade = flat(new THREE.PlaneGeometry(60, 60), new THREE.ShadowMaterial({ opacity: 0.4, color: '#1b1038' }), 0.006);
shade.receiveShadow = true;

const rays = new THREE.Shape();
for (let i = 0; i < 18; i++) {
  const a = (i / 18) * PI * 2, w = 0.088;
  rays.moveTo(cos(a - w) * 0.1, sin(a - w) * 0.1);
  rays.lineTo(cos(a - w) * 7, sin(a - w) * 7); rays.lineTo(cos(a + w) * 7, sin(a + w) * 7); rays.lineTo(cos(a + w) * 0.1, sin(a + w) * 0.1);
}
const burst = flat(new THREE.ShapeGeometry(rays), new THREE.MeshBasicMaterial({ color: '#fff', transparent: true, opacity: 0, depthWrite: false, toneMapped: false }), 0.001);

const soft = document.createElement('canvas'); soft.width = soft.height = 128;
{ const g = soft.getContext('2d'), c = g.createRadialGradient(64, 64, 4, 64, 64, 64); c.addColorStop(0, 'rgba(255,255,255,1)'); c.addColorStop(0.55, 'rgba(255,255,255,.7)'); c.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = c; g.fillRect(0, 0, 128, 128); }
const pool = flat(new THREE.PlaneGeometry(7, 7), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(soft), transparent: true, opacity: 0, depthWrite: false, toneMapped: false }), 0.002);

const MARK = 1024, SPAN = 7;
const marks = document.createElement('canvas'); marks.width = marks.height = MARK;
const mg = marks.getContext('2d'), markTex = new THREE.CanvasTexture(marks);
markTex.colorSpace = THREE.SRGBColorSpace;
flat(new THREE.PlaneGeometry(SPAN, SPAN), new THREE.MeshBasicMaterial({ map: markTex, transparent: true, depthWrite: false, toneMapped: false }), 0.003);
const onMarks = (x, z) => [(x / SPAN + 0.5) * MARK, (z / SPAN + 0.5) * MARK];

const lineMat = new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, uniforms: { uLine },
  vertexShader: 'varying vec3 w; void main(){ vec4 p = modelMatrix*vec4(position,1.); w = p.xyz; gl_Position = projectionMatrix*viewMatrix*p; }',
  fragmentShader: 'varying vec3 w; uniform vec4 uLine; void main(){ float d = abs(dot(w.xz,uLine.xy)-uLine.z); float e = length(w.xz-uLine.xy*uLine.z); float a = 1.-smoothstep(.026,.034,d); vec3 c = mix(vec3(1.),vec3(.09),smoothstep(.011,.017,d)); gl_FragColor = vec4(c, a*uLine.w*step(e,1.62)); }',
});
flat(new THREE.PlaneGeometry(12, 12), lineMat, 0.008);
const grips = [0, 1].map(() => {
  const g = new THREE.Group();
  for (const [r, c, y] of [[0.115, '#171717', 0.01], [0.085, '#ffffff', 0.012]]) {
    const m = new THREE.Mesh(new THREE.CircleGeometry(r, 40), new THREE.MeshBasicMaterial({ color: c, toneMapped: false, transparent: true }));
    m.rotation.x = -PI / 2; m.position.y = y; m.renderOrder = 10 + y * 100; g.add(m);
  }
  scene.add(g); return g;
});

// ---------- Food surface: fine grain, plus the cut line draped over the top ----------
function skin(kind) {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: kind.rough });
  m.onBeforeCompile = (s) => {
    s.uniforms.uLine = uLine;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vO; varying vec3 vW;')
      .replace('#include <project_vertex>', '#include <project_vertex>\nvO = position; vW = (modelMatrix*vec4(transformed,1.)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vO; varying vec3 vW; uniform vec4 uLine; uniform mat3 normalMatrix;
      float h3(vec3 p){ p = fract(p*.3183099+.1); p *= 17.; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
      float n3(vec3 x){ vec3 i = floor(x), f = fract(x); f = f*f*(3.-2.*f);
        return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z); }
      float grain(vec3 p){ return n3(p*22.)*.6+n3(p*55.)*.4; }`)
      .replace('#include <color_fragment>', `#include <color_fragment>\nfloat gr = grain(vO); diffuseColor.rgb *= 1.+(gr-.5)*${(kind.grain * 2).toFixed(3)};`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      { vec3 e = vec3(.008,0.,0.); vec3 q = vec3(grain(vO+e.xyy)-gr,grain(vO+e.yxy)-gr,grain(vO+e.yyx)-gr)*${(kind.bump * 6).toFixed(3)};
        q = normalMatrix*q; normal = normalize(normal-(q-dot(q,normal)*normal)); }`)
      .replace('#include <tonemapping_fragment>', `#include <tonemapping_fragment>
      { float d = abs(dot(vW.xz,uLine.xy)-uLine.z); vec3 c = mix(vec3(1.),vec3(.01),smoothstep(.011,.017,d)); gl_FragColor.rgb = mix(gl_FragColor.rgb,c,(1.-smoothstep(.026,.034,d))*uLine.w); }`);
  };
  m.customProgramCacheKey = () => kind.id;
  return m;
}
function geometry(s) {
  const g = new THREE.BufferGeometry();
  for (const [name, a] of [['position', s.pos], ['normal', s.nor], ['color', s.col]]) g.setAttribute(name, new THREE.Float32BufferAttribute(a, 3));
  g.setIndex(new THREE.BufferAttribute(new Uint32Array(s.idx), 1));
  return g;
}
const solid = (geo, mat) => { const m = new THREE.Mesh(geo, mat); m.castShadow = m.receiveShadow = true; return m; };
const saltGeo = new THREE.BoxGeometry(0.042, 0.032, 0.036), saltMat = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.35 });
const stemMat = new THREE.MeshStandardMaterial({ color: '#4d351c', roughness: 0.8 });

// Salt and stems: a and b pick the side of the blade they stay on.
function trimmings(food, side, off = V(0, 0, 0)) {
  const g = new THREE.Group();
  const mine = (p) => !side || (p[0] * line.nx + p[2] * line.nz - line.d > 0) === (side > 0);
  for (const e of food.extras) {
    if (e.kind === 'stem' && mine(e.pts[0])) {
      const c = new THREE.CatmullRomCurve3(e.pts.map((p) => V(...p).sub(off)));
      g.add(solid(new THREE.TubeGeometry(c, 14, 0.036, 9, false), stemMat));
      const cap = solid(new THREE.SphereGeometry(0.045, 10, 8), stemMat); cap.position.copy(c.getPoint(1)); g.add(cap);
    }
    if (e.kind === 'salt') {
      const pts = e.pts.filter(mine), m = new THREE.InstancedMesh(saltGeo, saltMat, pts.length), o = new THREE.Object3D(), r = rng(food.seed);
      pts.forEach((p, i) => { o.position.set(...p).sub(off); o.rotation.set(r() * 6, r() * 6, r() * 6); o.scale.setScalar(0.65 + r() * 0.8); o.updateMatrix(); m.setMatrixAt(i, o.matrix); });
      m.castShadow = true; g.add(m);
    }
  }
  return g;
}

// ---------- Knife ----------
const knife = new THREE.Group();
{
  const s = new THREE.Shape();
  s.moveTo(-1.75, 0.03); s.quadraticCurveTo(-1.2, 0, 0, 0); s.lineTo(1.45, 0.0); s.lineTo(1.45, 0.5); s.lineTo(-0.9, 0.46); s.quadraticCurveTo(-1.5, 0.4, -1.75, 0.03);
  const blade = solid(new THREE.ExtrudeGeometry(s, { depth: 0.022, bevelEnabled: true, bevelSize: 0.008, bevelThickness: 0.008, bevelSegments: 2 }), new THREE.MeshStandardMaterial({ color: '#dfe4ea', metalness: 1, roughness: 0.24 }));
  blade.position.z = -0.011;
  const h = new THREE.Shape(); h.moveTo(1.42, 0.2); h.lineTo(2.75, 0.17); h.quadraticCurveTo(2.95, 0.3, 2.78, 0.48); h.lineTo(1.42, 0.5);
  const grip = solid(new THREE.ExtrudeGeometry(h, { depth: 0.1, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 4 }), new THREE.MeshStandardMaterial({ color: '#1c1c22', roughness: 0.42 }));
  grip.position.z = -0.05;
  const steel = new THREE.MeshStandardMaterial({ color: '#d5d9de', metalness: 1, roughness: 0.3 });
  for (const x of [1.68, 2.1, 2.52]) { const r = solid(new THREE.CylinderGeometry(0.035, 0.035, 0.172, 16), steel); r.rotation.x = PI / 2; r.position.set(x, 0.33, 0); knife.add(r); }
  knife.add(blade, grip); knife.visible = false; scene.add(knife);
}

// ---------- Scales ----------
function rounded(w, d, h, r) {
  const s = new THREE.Shape(), x = w / 2, y = d / 2;
  s.moveTo(-x + r, -y); s.lineTo(x - r, -y); s.quadraticCurveTo(x, -y, x, -y + r); s.lineTo(x, y - r); s.quadraticCurveTo(x, y, x - r, y); s.lineTo(-x + r, y); s.quadraticCurveTo(-x, y, -x, y - r); s.lineTo(-x, -y + r); s.quadraticCurveTo(-x, -y, -x + r, -y);
  const g = new THREE.ExtrudeGeometry(s, { depth: h - 0.03, bevelEnabled: true, bevelSize: 0.015, bevelThickness: 0.015, bevelSegments: 3 });
  g.rotateX(-PI / 2); g.translate(0, 0.015, 0); return g;
}
const SEG = { 0: 'abcdef', 1: 'bc', 2: 'abged', 3: 'abgcd', 4: 'fgbc', 5: 'afgcd', 6: 'afgedc', 7: 'abc', 8: 'abcdefg', 9: 'abcdfg', '-': 'g', ' ': '' };
const BARS = { a: [8, 0, 1], b: [46, 8, 0], c: [46, 52, 0], d: [8, 88, 1], e: [0, 52, 0], f: [0, 8, 0], g: [8, 44, 1] };
const PLATE = 0.4;
const scales = [-1, 1].map((k) => {
  const g = new THREE.Group(), body = solid(rounded(1.72, 2.06, 0.26, 0.05), new THREE.MeshStandardMaterial({ color: '#f4f4f1', roughness: 0.45 }));
  const plate = solid(rounded(1.6, 1.42, 0.07, 0.04), new THREE.MeshStandardMaterial({ color: '#c9ced4', metalness: 0.9, roughness: 0.34 }));
  plate.position.set(0, 0.32, -0.24);
  const c = document.createElement('canvas'); c.width = 512; c.height = 136;
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  const lcd = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 0.4), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false }));
  lcd.rotation.x = -PI / 2; lcd.position.set(0, 0.262, 0.76);
  g.add(body, plate, lcd); g.visible = false; scene.add(g);
  const s = { g, plate, k, on: '', show(v, state = '') {   // state: '' reading, 'lock' settled, 'good' an even cut
    const text = v === null ? '----' : v.toFixed(1), key = text + state;
    if (s.on === key) return; s.on = key;
    const x = c.getContext('2d'), ink = state === 'good' ? '#06281a' : '#1b2620';
    x.fillStyle = state === 'good' ? '#4fe39a' : state === 'lock' ? '#d3e6cd' : '#b3c6b0'; x.fillRect(0, 0, 512, 136);
    x.fillStyle = ink; x.font = '700 40px Archivo, sans-serif'; x.fillText('g', 474, 112);
    let px = 458;
    for (const ch of [...text].reverse()) {
      if (ch === '.') { px -= 17; x.fillRect(px + 2, 101, 11, 11); continue; }
      px -= 70;
      for (const b of SEG[ch]) { const [bx, by, flat] = BARS[b]; x.beginPath(); flat ? x.rect(px + bx + 3, 17 + by, 38, 12) : x.rect(px + bx - 1, 18 + by + 5, 12, 36); x.fill(); }
    }
    tex.needsUpdate = true; draw();
  } };
  return s;
});

// ---------- Crumbs and juice ----------
const BITS = 150, bits = [];
const crumbs = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 0), new THREE.MeshStandardMaterial({ roughness: 0.6 }), BITS);
crumbs.castShadow = true; crumbs.frustumCulled = false; crumbs.count = 0; scene.add(crumbs);
const dummy = new THREE.Object3D();
function spray(kind, reach, high) {
  bits.length = 0;
  const n = calm.matches ? 50 : BITS;
  for (let i = 0; i < n; i++) {
    const s = (Math.random() * 2 - 1) * reach, k = Math.random() < 0.5 ? -1 : 1, out = 0.5 + Math.random() * (kind.wet ? 2.6 : 1.9);
    bits.push({ p: V(line.nx * line.d - line.nz * s, 0.05 + Math.random() * high, line.nz * line.d + line.nx * s), v: V(line.nx * k * out - line.nz * s * 0.6, 1 + Math.random() * 3.6, line.nz * k * out + line.nx * s * 0.6), r: 0.01 + Math.random() ** 3 * 0.045, a: Math.random() * 6, down: false });
    crumbs.setColorAt(i, new THREE.Color(kind.bits[(Math.random() * kind.bits.length) | 0]));
  }
  crumbs.count = n; crumbs.instanceColor.needsUpdate = true; crumbs.userData.kind = kind;
}
function fall(dt) {
  let live = false;
  bits.forEach((b, i) => {
    if (!b.down) {
      live = true; b.v.y -= 14 * dt; b.p.addScaledVector(b.v, dt); b.a += dt * 9;
      if (b.p.y < b.r) {
        b.p.y = b.r * 0.6; b.down = true;
        if (crumbs.userData.kind.wet) stain(b);
      }
    }
    dummy.position.copy(b.p); dummy.rotation.set(b.a, b.a * 1.3, 0); dummy.scale.setScalar(b.r); if (b.down && crumbs.userData.kind.wet) dummy.scale.y *= 0.4;
    dummy.updateMatrix(); crumbs.setMatrixAt(i, dummy.matrix);
  });
  if (live) crumbs.instanceMatrix.needsUpdate = true; else crumbs.userData.busy = false;
}
function stain(b) {
  const [x, y] = onMarks(b.p.x, b.p.z), s = b.r * MARK / SPAN * (1.6 + Math.random() * 1.6);
  mg.fillStyle = crumbs.userData.kind.bits[0]; mg.globalAlpha = 0.5;
  mg.beginPath(); mg.ellipse(x, y, s * 1.5, s, atan2(b.v.z, b.v.x), 0, 7); mg.fill(); mg.globalAlpha = 1;
  markTex.needsUpdate = true;
}
function scar(half) {                                      // the groove the knife leaves in the table
  const at = (s, o) => onMarks(line.nx * (line.d + o) - line.nz * s, line.nz * (line.d + o) + line.nx * s);
  mg.lineCap = 'round';
  for (const [o, c, w] of [[0.012, 'rgba(255,255,255,.75)', 4], [0, 'rgba(23,16,40,.8)', 3.4]]) {
    mg.strokeStyle = c; mg.lineWidth = w; mg.beginPath(); mg.moveTo(...at(-half, o)); mg.lineTo(...at(half, o)); mg.stroke();
  }
  markTex.needsUpdate = true;
}

// ---------- Frame loop: draws only when something changes ----------
let stale = 3, last = 0, speed = 1;
const tweens = new Set();
const draw = () => { stale = max(stale, 2); };
const ease = {
  out: (t) => 1 - (1 - t) ** 3, in: (t) => t * t * t, io: (t) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2), line: (t) => t,
  back: (t) => 1 + 2.4 * (t - 1) ** 3 + 1.4 * (t - 1) ** 2,
  spring: (t) => (t >= 1 ? 1 : 1 - Math.exp(-6 * t) * cos(t * 15)),
};
function tween(ms, step, e = ease.io) {
  return new Promise((done) => tweens.add({ t: 0, ms: calm.matches ? min(ms, 260) : ms, step, e, done }));
}
const wait = (ms) => new Promise((done) => tweens.add({ t: 0, ms, step() {}, e: ease.line, done }));
function to(goal, ms, e) {
  const from = {}; for (const k in goal) from[k] = look[k];
  return tween(ms, (t) => { for (const k in goal) look[k] = mix(from[k], goal[k], t); }, e);
}
function frame(now) {
  requestAnimationFrame(frame);
  const real = min(0.05, (now - last) / 1000 || 0.016), dt = real * speed; last = now;
  for (const w of [...tweens]) {
    w.t += dt * 1000;
    const k = clamp(w.t / w.ms);
    w.step(w.e(k), k);
    if (k >= 1) { tweens.delete(w); w.done(); }
    draw();
  }
  if (crumbs.userData.busy) { fall(dt); draw(); }
  if (look.shake > 0.0005) { look.shake *= Math.exp(-9 * dt); draw(); } else look.shake = 0;
  if (look.flash > 0.002) { look.flash *= Math.exp(-11 * dt); draw(); } else look.flash = 0;
  if (stale > 0) { stale--; paint(); }
}
let W = 1, H = 1;
function size() {
  W = canvas.clientWidth || innerWidth; H = canvas.clientHeight || innerHeight;
  renderer.setPixelRatio(min(devicePixelRatio || 1, 2)); renderer.setSize(W, H, false);
  camera.aspect = W / H; measure(); draw();
}
addEventListener('resize', size);
canvas.addEventListener('webglcontextrestored', () => { stale = 3; });
document.addEventListener('visibilitychange', draw);

const free = { top: 54, bottom: 200 };
function measure() {
  const short = H < 520, foot = short ? 12 : screen === 'start' ? H - $('pitch').getBoundingClientRect().top + 8 : 212;
  free.top = screen === 'start' && !short ? $('start').firstElementChild.getBoundingClientRect().bottom : 54;
  free.bottom = foot;
  look.side = short && W > H ? (screen === 'start' ? 0.05 : 0.15) : 0;
}
function place() {
  // Fit the scene into the part of the screen the words and buttons leave free.
  const t = Math.tan((camera.fov / 2) * PI / 180), room = max(120, H - free.top - free.bottom), e = look.elev * PI / 180;
  const dist = max(look.w / (t * camera.aspect), (screen === 'start' && H < 520 ? 2 : look.h) / t * (H / room)), j = calm.matches ? 0 : look.shake;
  camera.position.set(look.x + (Math.random() - 0.5) * j, look.y + sin(e) * dist, look.z + cos(e) * dist + (Math.random() - 0.5) * j);
  camera.lookAt(look.x, look.y, look.z);
  camera.setViewOffset(W, H, W * look.side, (free.bottom - free.top) / 2, W, H);
  camera.updateMatrixWorld();
}
function paint() {
  place();
  scene.background.copy(table).lerp(night, look.dim).lerp(white, calm.matches ? 0 : look.flash);
  sun.position.set(look.sunX, look.sunY, look.sunZ); sun.intensity = look.sun + (calm.matches ? 0 : look.flash * 4);
  scene.environmentIntensity = 0.62 * (1 - look.dim * 0.55);
  pool.material.opacity = look.pool; pool.position.set(0, 0.002, 0);
  burst.visible = look.burstA > 0.005; burst.material.opacity = look.burstA; burst.scale.setScalar(max(0.001, look.burst));
  uLine.value.set(line.nx, line.nz, line.d, look.line);
  grips.forEach((g, i) => { const p = gripAt(i); g.position.set(p.x, 0, p.z); g.visible = look.line > 0.05; g.scale.setScalar(max(0.01, look.line)); });
  renderer.render(scene, camera);
}
const REACH = 1.62;
const gripAt = (i) => { const s = i ? REACH : -REACH; return { x: line.nx * line.d - line.nz * s, z: line.nz * line.d + line.nx * s }; };

// ---------- Aiming ----------
let screen = 'start', food = null, whole = null, halves = [];
const ray = new THREE.Raycaster(), ground = new THREE.Plane(V(0, 1, 0), 0);
function spot(e) {
  place();
  ray.setFromCamera(new THREE.Vector2((e.clientX / W) * 2 - 1, 1 - (e.clientY / H) * 2), camera);
  const p = V(); return ray.ray.intersectPlane(ground, p) ? p : null;
}
function onScreen(p) { const q = V(p.x, 0, p.z).project(camera); return [(q.x + 1) * W / 2, (1 - q.y) * H / 2]; }
function through(a, b) {
  let nx = b.z - a.z, nz = a.x - b.x; const l = hypot(nx, nz);
  if (l < 1e-4) return;
  nx /= l; nz /= l;
  if (nx < 0 || (nx === 0 && nz < 0)) { nx = -nx; nz = -nz; }
  line.nx = nx; line.nz = nz; line.d = clamp(a.x * nx + a.z * nz, -1.5, 1.5); line.set = true;
  if (!look.line) to({ line: 1 }, 160, ease.out);
  ready();
}
function hits() {
  const p = food.mesh.pos; let a = false, b = false;
  for (let i = 0; i < p.length && !(a && b); i += 3) { const v = p[i] * line.nx + p[i + 2] * line.nz - line.d; if (v > 0.03) a = true; else if (v < -0.03) b = true; }
  return a && b;
}
function ready() {
  const ok = line.set && hits(), hint = !line.set ? 'Draw your cut across it.' : ok ? 'Drag an end to turn it, or the middle to slide it.' : 'That line misses the food.';
  $('cut').disabled = !ok; if ($('hint').textContent !== hint) $('hint').textContent = hint;
  draw(); return ok;
}
let drag = null;
canvas.addEventListener('pointerdown', (e) => {
  wake();
  if (screen === 'busy') { speed = 3.5; return; }          // tap to hurry the reveal along
  if (screen !== 'aim' || drag) return;
  const p = spot(e); if (!p) return;
  drag = { id: e.pointerId, from: p, kind: 'new', x: e.clientX, y: e.clientY };
  if (line.set) {
    const near = [0, 1].map((i) => { const [x, y] = onScreen(gripAt(i)); return hypot(x - e.clientX, y - e.clientY); });
    const i = near[0] < near[1] ? 0 : 1, off = p.x * line.nx + p.z * line.nz - line.d;
    const [ax, ay] = onScreen({ x: 0, z: 0 }), [bx, by] = onScreen({ x: 1, z: 0 }), px = hypot(bx - ax, by - ay);
    if (near[i] < 44) { const g = gripAt(i); drag = { ...drag, kind: 'end', hold: gripAt(1 - i), dx: g.x - p.x, dz: g.z - p.z }; }
    else if (abs(off) * px < 34) drag = { ...drag, kind: 'slide', off };
  }
  try { canvas.setPointerCapture(e.pointerId); } catch {}
});
canvas.addEventListener('pointermove', (e) => {
  if (!drag || e.pointerId !== drag.id || screen !== 'aim') return;
  const p = spot(e); if (!p) return;
  if (drag.kind === 'new') { if (hypot(e.clientX - drag.x, e.clientY - drag.y) > 24) through(drag.from, p); }
  else if (drag.kind === 'end') through(drag.hold, { x: p.x + drag.dx, z: p.z + drag.dz });
  else { line.d = clamp(p.x * line.nx + p.z * line.nz - drag.off, -1.5, 1.5); ready(); }
});
for (const n of ['pointerup', 'pointercancel']) canvas.addEventListener(n, (e) => { if (drag && e.pointerId === drag.id) drag = null; });
canvas.addEventListener('keydown', (e) => {
  if (screen !== 'aim') return;
  const fine = e.shiftKey ? 0.25 : 1, k = e.key;
  if (k === 'Enter') { e.preventDefault(); if (!$('cut').disabled) $('cut').click(); return; }
  if (!k.startsWith('Arrow')) return;
  e.preventDefault();
  if (!line.set) { line.nx = 1; line.nz = 0; line.d = 0; line.set = true; to({ line: 1 }, 160, ease.out); }
  else if (k === 'ArrowLeft' || k === 'ArrowRight') line.d = clamp(line.d + (k === 'ArrowRight' ? 0.02 : -0.02) * fine, -1.5, 1.5);
  else { const a = atan2(line.nz, line.nx) + (k === 'ArrowUp' ? -0.035 : 0.035) * fine; line.nx = cos(a); line.nz = sin(a); }
  ready();
});

// ---------- Food in, food cut ----------
function drop(o) { if (!o) return; scene.remove(o); o.traverse((m) => { if (m.isInstancedMesh) m.dispose(); if (m.geometry && m.geometry !== saltGeo) m.geometry.dispose(); if (m.material && m.material !== saltMat && m.material !== stemMat) { m.material.map?.dispose(); m.material.dispose(); } }); }
function clearTable() {
  drop(whole); whole = null; halves.forEach((h) => drop(h.g)); halves = [];
  scales.forEach((s) => { s.g.visible = false; }); crumbs.count = 0; bits.length = 0;
  mg.clearRect(0, 0, MARK, MARK); markTex.needsUpdate = true; draw();
}
function setFood(i, seed) {
  food = makeFood(FOODS[i], seed);
  whole = new THREE.Group(); whole.add(solid(geometry(food.mesh), skin(food.kind)), trimmings(food, 0)); scene.add(whole);
}
const HOME = { elev: 82, w: 1.88, h: 1.78, x: 0, y: 0, z: 0, dim: 0, sunX: -5, sunY: 6.4, sunZ: -4, sun: 2.5, pool: 0, burstA: 0 };
async function arrive(i, seed) {
  setFood(i, seed);
  const from = table.clone(), goal = new THREE.Color(FOODS[i].table);
  whole.position.y = 9;
  Object.assign(look, { burst: 0, line: 0 }); line.set = false; line.d = 0;
  document.documentElement.style.setProperty('--table', FOODS[i].table);
  document.querySelector('meta[name=theme-color]').content = FOODS[i].table;
  to(HOME, 520);
  await tween(420, (t) => table.copy(from).lerp(goal, t));  // the table clears and waits: anticipation
  await tween(300, (t) => { whole.position.y = 9 * (1 - t); whole.scale.set(1 - 0.06 * t, 1 + 0.12 * t, 1 - 0.06 * t); }, ease.in);
  sfx.land(); look.shake = 0.05;
  await tween(520, (t, k) => { const s = Math.exp(-6 * k) * cos(k * 16) * 0.16; whole.scale.set(1 + s * 0.5, 1 - s, 1 + s * 0.5); }, ease.line);
  whole.scale.set(1, 1, 1);
}

// The painted cut face, shared by both halves.
function face(loops) {
  const ux = -line.nz, uz = line.nx;
  const flat2 = loops.map((l) => l.map((p) => [p[0] * ux + p[2] * uz, p[1]])), all = flat2.flat();
  const x0 = min(...all.map((p) => p[0])) - 0.02, x1 = max(...all.map((p) => p[0])) + 0.02, y0 = min(...all.map((p) => p[1])) - 0.02, y1 = max(...all.map((p) => p[1])) + 0.02;
  const c = document.createElement('canvas'), k = 1024 / max(x1 - x0, y1 - y0);
  c.width = Math.ceil((x1 - x0) * k); c.height = Math.ceil((y1 - y0) * k);
  const g = c.getContext('2d'); g.setTransform(k, 0, 0, -k, -x0 * k, y1 * k);
  const core = food.extras.find((e) => e.kind === 'core'), at = {};
  if (core) { const p = core.pts[0]; at.core = { x: p[0] * ux + p[2] * uz, y: p[1], off: abs(p[0] * line.nx + p[2] * line.nz - line.d) }; }
  food.kind.face(g, flat2, rng(food.seed + 5), at);
  const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8;
  const mat = new THREE.MeshStandardMaterial({ map, roughness: food.kind.capRough, side: THREE.DoubleSide, bumpMap: map, bumpScale: food.kind.wet ? 0.6 : 2.2 });
  return { mat, build(off, sign) {
    const pos = [], uv = [], nor = [], idx = [];
    loops.forEach((l, i) => {
      const base = pos.length / 3, f = flat2[i];
      l.forEach((p, j) => { pos.push(p[0] - off.x, p[1] - off.y, p[2] - off.z); uv.push((f[j][0] - x0) / (x1 - x0), (f[j][1] - y0) / (y1 - y0)); nor.push(-sign * line.nx, 0, -sign * line.nz); });
      for (const t of THREE.ShapeUtils.triangulateShape(f.map((p) => new THREE.Vector2(p[0], p[1])), [])) idx.push(...t.map((v) => v + base));
    });
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setIndex(idx);
    // Wind the triangles to face out of this half, so lighting is right on both.
    const a = geo.attributes.position, n = V(), e1 = V(), e2 = V(), p = V();
    for (let i = 0; i < idx.length; i += 3) {
      p.fromBufferAttribute(a, idx[i]); e1.fromBufferAttribute(a, idx[i + 1]).sub(p); e2.fromBufferAttribute(a, idx[i + 2]).sub(p); n.crossVectors(e1, e2);
      if ((n.x * line.nx + n.z * line.nz) * -sign < 0) [idx[i], idx[i + 1]] = [idx[i + 1], idx[i]];
    }
    geo.setIndex(idx); return geo;
  } };
}
function split() {
  const { sides, loops } = cutMesh(food.mesh, line.nx, line.nz, line.d), cap = face(loops), sum = sides[0].vol + sides[1].vol;
  halves = sides.map((s, i) => {
    const sign = i ? 1 : -1, c = V(), n = s.pos.length / 3;
    for (let j = 0; j < s.pos.length; j += 3) { c.x += s.pos[j] / n; c.y += s.pos[j + 1] / n; c.z += s.pos[j + 2] / n; }
    for (let j = 0; j < s.pos.length; j += 3) { s.pos[j] -= c.x; s.pos[j + 1] -= c.y; s.pos[j + 2] -= c.z; }
    const g = new THREE.Group(); g.add(solid(geometry(s), skin(food.kind)), solid(cap.build(c, sign), cap.mat), trimmings(food, sign, c)); scene.add(g);
    const probe = [], skip = max(1, Math.floor(n / 700)); for (let j = 0; j < n; j += skip) probe.push(V(s.pos[j * 3], s.pos[j * 3 + 1], s.pos[j * 3 + 2]));
    return { g, sign, home: c, probe, share: s.vol / sum, tip: 0, yaw: 0, x: c.x, z: c.z, y: 0 };
  });
  halves.forEach(rest);
  drop(whole); whole = null;
}
// Sets a half down at its spot: turned by yaw, rolled open by tip, resting on whatever is y high.
const q1 = new THREE.Quaternion(), q2 = new THREE.Quaternion(), UP = V(0, 1, 0), tmp = V();
function rest(h) {
  const axis = V(-line.nz, 0, line.nx).applyAxisAngle(UP, h.yaw);
  q1.setFromAxisAngle(axis, -h.sign * h.tip); q2.setFromAxisAngle(UP, h.yaw); h.g.quaternion.copy(q1.multiply(q2));
  let low = 9; for (const p of h.probe) low = min(low, tmp.copy(p).applyQuaternion(h.g.quaternion).y);
  h.g.position.set(h.x, h.y - low, h.z);
}

const VERDICTS = [[100, 'Dead even'], [95, 'Razor close'], [85, 'Nicely cut'], [70, 'Close enough to share'], [45, 'A bit lopsided'], [1, 'Someone’s going hungry'], [0, 'That’s a slice, not a half']];
async function chop() {
  go('busy'); speed = 1; drag = null; document.body.classList.add('dim'); $('say').textContent = '';
  const kind = food.kind, along = atan2(-line.nx, -line.nz);
  // Handle toward the player, blade along the line.
  let rot = along + PI; if (sin(-rot) < 0) rot += PI;
  knife.rotation.set(0, rot, 0); knife.visible = true;
  const cx = line.nx * line.d, cz = line.nz * line.d, over = food.height + 0.5;
  const at = (y, lean = 0) => { knife.position.set(cx, y, cz); knife.rotation.set(0, rot, 0); knife.rotateZ(lean); };
  // Anticipation: lights drop, the knife hangs, then draws back.
  sfx.raise();
  to({ elev: 52, w: 1.75, h: 1.7, y: 0.25, dim: 0.72, pool: 0.2, line: 0.75, sun: 3.1 }, 760);
  await tween(620, (t) => at(mix(over + 5, over, t)), ease.out);
  await tween(330, (t) => at(over + 0.75 * t, 0.16 * t), ease.out);
  await wait(150);
  // Execution.
  await tween(95, (t) => at(mix(over + 0.75, 0.0, t), 0.16 * (1 - t)), ease.in);
  look.line = 0; split();
  let half = 0; for (const h of halves) for (const p of h.probe) half = max(half, abs((p.x + h.home.x) * -line.nz + (p.z + h.home.z) * line.nx));
  look.flash = 0.75; look.shake = 0.2; scar(half + 0.22); spray(kind, half * 0.8, food.height * 0.7); sfx.chop(kind.wet);
  document.body.classList.remove('dim');
  try { navigator.vibrate?.(35); } catch {}
  await wait(80);
  crumbs.userData.busy = true;
  // Recovery: halves roll open, the knife lifts away, the light swings low and stays there.
  to({ dim: 0.06, pool: 0.5, sunX: -6.5, sunY: 4.6, sunZ: 1.5, sun: 2.9 }, 900, ease.out);
  tween(560, (t) => at(mix(0, 6, t), -0.1 * t), ease.in).then(() => { knife.visible = false; });
  await tween(900, (t) => halves.forEach((h) => {
    h.tip = kind.tip * 0.75 * t; h.x = h.home.x + line.nx * h.sign * 0.24 * t; h.z = h.home.z + line.nz * h.sign * 0.24 * t; rest(h);
  }), ease.back);
  await wait(260);
  await weigh();
}

async function weigh() {
  const kind = food.kind, turn = -atan2(-line.nz, line.nx), from = halves.map((h) => ({ x: h.x, z: h.z, tip: h.tip }));
  scales.forEach((s) => { s.g.visible = true; s.show(null); s.plate.position.y = 0.32; s.g.position.set(s.k * 5, 0, 0); });
  document.fonts?.load('700 40px Archivo').catch(() => {});
  // Long pieces sit further back, so they never cover the numbers.
  const back = halves.map((h) => {
    const was = [h.yaw, h.tip]; h.yaw = turn + h.sign * 0.42; h.tip = kind.tip; rest(h);
    const front = max(...h.probe.map((p) => tmp.copy(p).applyQuaternion(h.g.quaternion).z));
    [h.yaw, h.tip] = was; rest(h); return min(-0.24, 0.4 - front);
  });
  // Halves crouch, hop up, and the scales slide in underneath.
  await tween(170, (t) => halves.forEach((h) => { h.g.scale.set(1 + 0.05 * t, 1 - 0.09 * t, 1 + 0.05 * t); }), ease.out);
  to({ elev: 50, w: 2.02, h: 1.75, y: 0.5, z: 0.05, sunX: -1.6, sunY: 6.2, sunZ: 5.2 }, 850);
  tween(620, (t) => scales.forEach((s) => { s.g.position.x = s.k * mix(5, 0.95, t); }), ease.back);
  await tween(800, (t, k) => halves.forEach((h, i) => {
    h.g.scale.setScalar(1); h.x = mix(from[i].x, h.sign * 0.95, t); h.z = mix(from[i].z, back[i], t);
    h.yaw = (turn + h.sign * 0.42) * t; h.tip = mix(from[i].tip, kind.tip, t); h.y = mix(0, PLATE, t) + sin(PI * k) * 1.25; rest(h);
  }), ease.io);
  sfx.tap(); look.shake = 0.03;
  await tween(420, (t, k) => { const dip = Math.exp(-5 * k) * cos(k * 14) * -0.05; scales.forEach((s, i) => { s.plate.position.y = 0.32 + dip; halves[i].y = PLATE + dip; rest(halves[i]); }); }, ease.line);

  const g = [Math.round(food.grams * halves[0].share * 10) / 10, 0]; g[1] = Math.round((food.grams - g[0]) * 10) / 10;
  const off = Math.round(abs(halves[0].share - 0.5) * 1000), score = max(0, 100 - off);   // off is in tenths of a percent
  // Left scale settles first. Then the right one climbs, slows, and makes you wait.
  let beat = 0;
  const ticking = (k, v) => { if (k - beat > mix(0.03, 0.085, k)) { beat = k; sfx.tick(v); } };
  await tween(850, (t, k) => { scales[0].show(max(0, g[0] * t + (1 - k) ** 2 * food.grams * 0.05 * sin(k * 40))); ticking(k, t * 0.5); }, ease.out);
  scales[0].show(g[0], 'lock'); sfx.lock();
  await wait(320); beat = 0;
  to({ dim: 0.34, pool: 0.75, w: 1.92 }, 1700, ease.line);
  await tween(1900, (t, k) => { scales[1].show(max(0, g[1] * (1 - (1 - k) ** 3.6))); ticking(k, k); }, ease.line);
  scales[1].show(g[1], 'lock'); sfx.lock();
  await wait(360);
  await verdict(score, off, g);
}

const results = [];
async function verdict(score, off, g) {
  const good = clamp((score - 45) / 55), l = (halves[0].share * 100).toFixed(1), r = (100 - l).toFixed(1);
  results.push({ name: food.kind.name, score, l, r });
  $('verdict').textContent = VERDICTS.find(([s]) => score >= s)[1];
  $('lp').textContent = l + '%'; $('rp').textContent = r + '%'; $('bar').style.width = l + '%';
  const gap = abs(g[0] - g[1]).toFixed(1);
  $('detail').textContent = `${gap === '0.0' ? 'Both halves weigh the same' : gap + ' g apart'}. ${score} point${score === 1 ? '' : 's'}.`;
  $('next').textContent = results.length < 5 ? 'Next food' : 'See your score';
  $('say').textContent = `${$('verdict').textContent}. ${l}% and ${r}%. ${$('detail').textContent}`;
  const was = results.slice(0, -1).reduce((a, b) => a + b.score, 0);
  tween(500, (t) => { $('total').textContent = Math.round(was + score * t); }, ease.out);
  const crouch = (t) => halves.forEach((h) => h.g.scale.set(1 + 0.06 * t, 1 - 0.1 * t, 1 + 0.06 * t));
  if (score >= 85) {
    // An even cut marks the halves (they leap), the light (warm and bright), and the table (a burst that stays).
    await tween(200, crouch, ease.out);
    if (score >= 95) scales.forEach((s, i) => s.show(g[i], 'good'));
    look.flash = 0.35; look.shake = score >= 95 ? 0.08 : 0.03; sfx.win(good); go('result');
    to({ dim: 0, pool: 0, burstA: 0.2 + 0.3 * good, burst: score >= 95 ? 1 : 0.5, sun: 3.2, sunY: 6.2, w: 2.02 }, 620, ease.back);
    const high = 0.25 + good * 0.45;
    await tween(520, (t, k) => halves.forEach((h) => { h.g.scale.setScalar(1); h.y = PLATE + 4 * k * (1 - k) * high; rest(h); }), ease.line);
    sfx.tap();
    await tween(380, (t, k) => { const s = Math.exp(-5 * k) * cos(k * 14) * 0.09; halves.forEach((h) => { h.g.scale.set(1 + s * 0.6, 1 - s, 1 + s * 0.6); }); }, ease.line);
  } else {
    // A lopsided one: the heavy side sinks, the light cools, the table stays bare.
    const heavy = g[0] > g[1] ? 0 : 1, sag = 0.07 * (1 - good);
    await tween(200, crouch, ease.out); score >= 60 ? sfx.win(0) : sfx.lose(); go('result');
    to({ dim: 0.05, pool: 0.15 + 0.3 * good, sun: 2.2, w: 2.02 }, 500, ease.out);
    await tween(560, (t) => { halves.forEach((h, i) => { h.g.scale.setScalar(1); const y = i === heavy ? -sag * t : 0; scales[i].plate.position.y = 0.32 + y; h.y = PLATE + y; rest(h); }); }, ease.spring);
  }
}

// ---------- Game flow ----------
let seed = 0, rival = null;
const KEY = 'halfandhalf.best';
let best = 0; try { best = Number(localStorage.getItem(KEY)) || 0; } catch {}
const seedFor = (i) => (Math.imul(seed, 2654435761) + i * 7919 + 1) >>> 0;
function go(name) { screen = name; document.body.dataset.screen = name; if (name !== 'end') measure(); if (name === 'result' && document.activeElement === canvas) $('next').focus({ preventScroll: true }); draw(); }
function newSeed() { seed = 1 + Math.floor(Math.random() * 2e6); }
const link = /^([0-9a-z]{1,5})-(\d{1,3})$/.exec(new URLSearchParams(location.search).get('c') || '');
if (link && Number(link[2]) <= 500) { seed = parseInt(link[1], 36); rival = Number(link[2]); } else newSeed();

async function round() {
  go('busy'); speed = 1;
  const i = results.length;
  $('round').textContent = i + 1; $('food').textContent = FOODS[i].name;
  if (whole || halves.length) {                            // sweep the last one off: a lean back, then gone
    const all = [whole, ...halves.map((h) => h.g), ...scales.map((s) => s.g)].filter(Boolean), x = all.map((o) => o.position.x);
    to({ burstA: 0 }, 300);
    const push = (d) => { all.forEach((o, j) => { o.position.x = x[j] + d; }); };
    await tween(140, (t) => push(0.14 * t), ease.out);
    await tween(300, (t) => push(0.14 - 8 * t), ease.in);
  }
  clearTable();
  await arrive(i, seedFor(i));
  speed = 1; go('aim'); ready(); canvas.focus({ preventScroll: true });
  $('say').textContent = `${FOODS[i].name}. ${$('hint').textContent}`;
}
function finale() {
  const sum = results.reduce((a, b) => a + b.score, 0), was = best;
  if (sum > best) { best = sum; try { localStorage.setItem(KEY, best); } catch {} }
  $('compare').textContent = rival !== null ? (sum > rival ? `You beat their ${rival}.` : sum === rival ? `Tied at ${rival}. Half and half.` : `${rival - sum} short of their ${rival}.`)
    : sum > was && was ? `New best. The old one was ${was}.` : was ? `Your best is ${best}.` : '';
  $('list').replaceChildren(...results.map((r) => {
    const li = document.createElement('li');
    for (const [tag, text] of [['span', r.name], ['span', `${r.l} / ${r.r}`], ['b', r.score]]) { const e = document.createElement(tag); e.textContent = text; li.append(e); }
    return li;
  }));
  $('shared').textContent = ''; clearTable(); Object.assign(look, { burst: 1, pool: 0, dim: 0 }); go('end');
  $('sum').textContent = '0';
  to({ burstA: 0.28 }, 700); sfx.win(sum / 500);
  tween(900, (t) => { $('sum').textContent = Math.round(sum * t); }, ease.out);
  $('say').textContent = `Final score ${sum} out of 500. ${$('compare').textContent}`;
  $('again').focus({ preventScroll: true });
}
$('play').onclick = () => { wake(); results.length = 0; $('total').textContent = '0'; round(); };
$('cut').onclick = () => { wake(); if (screen === 'aim' && ready()) chop(); };
$('next').onclick = () => { wake(); if (screen !== 'result') return; results.length < 5 ? round() : finale(); };
$('again').onclick = () => { wake(); if (screen !== 'end') return; newSeed(); rival = null; history.replaceState(null, '', location.pathname); results.length = 0; $('total').textContent = '0'; round(); };
$('share').onclick = async () => {
  const sum = results.reduce((a, b) => a + b.score, 0), url = `${location.origin}${location.pathname}?c=${seed.toString(36)}-${sum}`;
  const text = `I cut five foods in half and scored ${sum} out of 500. Same foods, your turn:`;
  try {
    if (navigator.share) { await navigator.share({ title: 'Half and Half', text, url }); return; }
    await navigator.clipboard.writeText(`${text} ${url}`); $('shared').textContent = 'Link copied.';
  } catch (e) { if (e.name !== 'AbortError') $('shared').textContent = `Couldn’t share. Copy this link: ${url}`; }
};
const soundLabel = () => { $('mute').textContent = soundOn() ? 'Sound on' : 'Sound off'; $('mute').setAttribute('aria-pressed', String(!soundOn())); };
$('mute').onclick = () => { setSound(!soundOn()); soundLabel(); };
soundLabel();

if (rival !== null) $('pitch').textContent = `A friend scored ${rival} out of 500. You get the same five foods. One cut each.`;
$('best').textContent = best ? `Your best: ${best}` : '';
size(); Object.assign(look, HOME, { w: 2.1, h: 1.35 }); document.fonts?.ready.then(size);
setFood(4, 20261231);
requestAnimationFrame(frame);
window.halfAndHalf = { look, line, results, scene, draw, aim(nx, nz, d) { Object.assign(line, { nx, nz, d, set: true }); look.line = 1; ready(); }, get food() { return food; }, get screen() { return screen; } };
