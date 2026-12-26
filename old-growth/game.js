/* Old Growth: movement, cameras, the night's story, and drawing it all. */
import * as T from './three.module.min.js?v=2';
import { gpuTextures, atlas } from './tex.js?v=2';
import { U, setHour, custom, mat } from './mat.js?v=2';
import * as W from './world.js?v=2';
import { Squirrel } from './squirrel.js?v=2';
import { makeAudio } from './audio.js?v=2';
const { lerp, clamp, smooth, surf, height, water, treeR, near, trees, PL } = W, $ = id => document.getElementById(id), V3 = T.Vector3, PI = Math.PI;
const wrap = a => { a = (a + PI) % (2 * PI); return a < 0 ? a + PI : a - PI; }, damp = (k, dt) => 1 - Math.exp(-k * dt), rnd = (a, b) => a + Math.random() * (b - a);
const touchy = matchMedia('(pointer:coarse)').matches, still = matchMedia('(prefers-reduced-motion:reduce)').matches, small = touchy || Math.min(innerWidth, innerHeight) < 500;
if (touchy) document.body.classList.add('touch');

/* ---------- Saved progress ---------- */
const KEY = 'old-growth'; const fresh = () => ({ found: [0, 0, 0, 0], truf: [], notes: [], best: 0, glides: 0, time: 0, done: 0, fp: 0, snd: 1, pos: null });
let save = fresh(); try { save = Object.assign(save, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) { }
const store = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch (e) { } };
const snd = makeAudio(() => !!save.snd);

/* ---------- Drawing ---------- */
const cv = $('cv'), R = new T.WebGLRenderer({ canvas: cv, antialias: false, powerPreference: 'high-performance', alpha: false }); R.outputColorSpace = T.LinearSRGBColorSpace; R.autoClear = false; R.info.autoReset = false;
const scene = new T.Scene(), cam = new T.PerspectiveCamera(58, 1, .035, 260); scene.matrixWorldAutoUpdate = true; T.ColorManagement.enabled = false;
const look = { exp: 1.2, warm: 1, tint: new V3(1, 1, 1) };
let rt, q1, q2, q3, dpr = 1, res = 1, Wd = 0, Hd = 0, HF = T.HalfFloatType;
const fsq = new T.Mesh(new T.PlaneGeometry(2, 2)), fsS = new T.Scene(), fsC = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1); fsS.add(fsq); fsq.frustumCulled = false;
const FV = 'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}', fsm = (f, u) => new T.ShaderMaterial({ vertexShader: FV, fragmentShader: 'varying vec2 vUv;' + f, uniforms: u, depthTest: false, depthWrite: false, blending: T.NoBlending });
const mDown = fsm(`uniform sampler2D t;uniform vec2 px;void main(){vec3 c=min(texture2D(t,vUv+px*vec2(-1,-1)).rgb,3.)+min(texture2D(t,vUv+px*vec2(1,-1)).rgb,3.)+min(texture2D(t,vUv+px*vec2(-1,1)).rgb,3.)+min(texture2D(t,vUv+px).rgb,3.);gl_FragColor=vec4(c*.25,1.);}`, { t: { value: null }, px: { value: new T.Vector2() } });
const mBlur = fsm(`uniform sampler2D t;uniform vec2 d;void main(){vec3 c=texture2D(t,vUv).rgb*.2;for(int i=1;i<5;i++){float w=.16-.03*float(i);c+=(texture2D(t,vUv+d*float(i)*1.6).rgb+texture2D(t,vUv-d*float(i)*1.6).rgb)*w;}gl_FragColor=vec4(c/1.04,1.);}`, { t: { value: null }, d: { value: new T.Vector2() } });
// light shafts: bright gaps between the trunks smeared away from the moon
const mRay = fsm(`uniform sampler2D t;uniform vec2 s;uniform float k;void main(){vec2 d=(s-vUv)*(.62/22.);vec2 p=vUv+d*fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5);float w=1.;vec3 c=vec3(0.);for(int i=0;i<22;i++){vec3 q=texture2D(t,clamp(p,.002,.998)).rgb;float l=dot(q,vec3(.3,.5,.2));c+=min(q,1.2)*smoothstep(.10,.55,l)*(1.-.92*smoothstep(1.25,2.2,q.r/(q.b+.02)))*w;w*=.93;p+=d;}gl_FragColor=vec4(c/12.*k,1.);}`, { t: { value: null }, s: { value: new T.Vector2() }, k: { value: 1 } });
const mOut = fsm(`uniform sampler2D t,b,r;uniform float exp_,warm,time,rush,asp,sharp;uniform vec3 tint;uniform vec2 px;
 vec3 aces(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
 void main(){vec2 u=vUv,q=u-.5;vec3 c;if(rush>.01){c=vec3(0.);for(int i=0;i<6;i++)c+=texture2D(t,.5+q*(1.-rush*.035*float(i)*smoothstep(.12,.6,length(q)))).rgb;c/=6.;}else c=texture2D(t,u).rgb;
  vec3 n=texture2D(t,u+vec2(px.x,0.)).rgb+texture2D(t,u-vec2(px.x,0.)).rgb+texture2D(t,u+vec2(0.,px.y)).rgb+texture2D(t,u-vec2(0.,px.y)).rgb;c=max(c+(c-n*.25)*sharp,0.);
  vec3 bl=texture2D(b,u).rgb,ra=texture2D(r,u).rgb;c=mix(c,bl,.13)+max(bl-.75,0.)*.6+ra;
  c*=exp_*tint;float v=dot(q*vec2(1.,.85),q*vec2(1.,.85));c*=1.-v*1.25;c=aces(c*1.05);
  float l=dot(c,vec3(.3,.59,.11));c=mix(vec3(l),c,1.04);c=mix(c*vec3(.94,1.02,1.05),c,smoothstep(.0,.35,l));c=pow(max(c,0.),vec3(1./2.2));c=c*c*(3.-2.*c)*.28+c*.72;
  float g=fract(sin(dot(gl_FragCoord.xy+fract(time)*91.,vec2(12.9898,78.233)))*43758.5453)-.5;c+=g*.028*(1.-l);gl_FragColor=vec4(c,1.);}`,
  { t: { value: null }, b: { value: null }, r: { value: null }, exp_: { value: 1 }, warm: { value: 1 }, time: { value: 0 }, rush: { value: 0 }, asp: { value: 1 }, sharp: { value: .25 }, tint: { value: look.tint }, px: { value: new T.Vector2() } });
const pass = (m, to) => { fsq.material = m; R.setRenderTarget(to); R.render(fsS, fsC); };
function size() {
  Wd = innerWidth; Hd = innerHeight; dpr = Math.min(devicePixelRatio || 1, small ? 2 : 1.75) * res; const w = Math.max(2, Math.round(Wd * dpr)), h = Math.max(2, Math.round(Hd * dpr)); R.setPixelRatio(1); R.setSize(w, h, false); for (const x of [rt, q1, q2, q3]) x && x.dispose();
  rt = new T.WebGLRenderTarget(w, h, { type: HF, samples: 4, generateMipmaps: false }); const a = Math.max(2, w >> 2), b = Math.max(2, h >> 2), o = { type: HF, depthBuffer: false }; q1 = new T.WebGLRenderTarget(a, b, o); q2 = new T.WebGLRenderTarget(a, b, o); q3 = new T.WebGLRenderTarget(a, b, o);
  mDown.uniforms.px.value.set(1 / w, 1 / h); mOut.uniforms.px.value.set(1 / w, 1 / h); cam.aspect = w / h; cam.updateProjectionMatrix();
}
const sv = new V3();
function draw(t) {
  R.info.reset(); R.setRenderTarget(rt); R.clear(); R.render(scene, cam); const X = q1.width, Y = q1.height;
  mDown.uniforms.t.value = rt.texture; pass(mDown, q1);
  sv.copy(cam.position).addScaledVector(U.uSun.value, 100).project(cam); const fd = cam.getWorldDirection(new V3()).dot(U.uSun.value); mRay.uniforms.t.value = q1.texture; mRay.uniforms.s.value.set(sv.x * .5 + .5, sv.y * .5 + .5); mRay.uniforms.k.value = smooth(.05, .75, fd) * .5; pass(mRay, q3);
  mBlur.uniforms.t.value = q1.texture; mBlur.uniforms.d.value.set(1 / X, 0); pass(mBlur, q2); mBlur.uniforms.t.value = q2.texture; mBlur.uniforms.d.value.set(0, 1 / Y); pass(mBlur, q1);
  mBlur.uniforms.t.value = q3.texture; mBlur.uniforms.d.value.set(.6 / X, .6 / Y); pass(mBlur, q2);
  const o = mOut.uniforms; o.t.value = rt.texture; o.b.value = q1.texture; o.r.value = q2.texture; o.exp_.value = look.exp; o.time.value = t; pass(mOut, null);
}

/* ---------- Things in the air: sky, rain, shafts, mist, scent ---------- */
let world, me, mates = [], tex, scent, owl, salmon = [], shroom, mist;
function sky() {
  const m = custom('varying vec3 vD;void main(){vD=position;vec4 p=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position*100.,1.);gl_Position=p.xyww;}', `varying vec3 vD;void main(){vec3 v=normalize(vD);vec3 c=fogCol(v);vec2 u=v.xz/(abs(v.y)+.35);float n=texture2D(uGobo,u*.11+uTime*.0012).g*.6+texture2D(uGobo,u*.33-uTime*.002).g*.4;c*=.72+.62*smoothstep(.35,.65,n);gl_FragColor=vec4(c,1.);}`, {}, { side: T.BackSide, depthWrite: false, depthFunc: T.LessEqualDepth });
  const s = new T.Mesh(new T.IcosahedronGeometry(1, 3), m); s.frustumCulled = false; s.renderOrder = -1; scene.add(s);
  { // rain, wrapped in a box around the camera
    const n = small ? 420 : 800, p = new Float32Array(n * 6), e = new Float32Array(n * 2); for (let i = 0; i < n; i++) { const a = Math.random(), b = Math.random(), c = Math.random(); p.set([a, b, c, a, b, c], i * 6); e[i * 2 + 1] = 1; } const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(p, 3)); g.setAttribute('e', new T.BufferAttribute(e, 1));
    const l = new T.LineSegments(g, custom('attribute float e;varying float vA;varying vec3 vW;uniform float uTime;void main(){vec3 B=vec3(13.,11.,13.);vec3 p=position*B;p.y-=uTime*(7.+position.x*2.);p.x+=uTime*.6;p=mod(p-cameraPosition,B)-B*.5+cameraPosition;p.y+=e*.22;p.x-=e*.018;vW=p;vA=1.-e;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}', 'varying float vA;varying vec3 vW;void main(){vec3 c=uSky*.5+uSunC*gobo(vW)*.8;gl_FragColor=vec4(c,.05+.16*vA*gobo(vW));}', {}, { transparent: true, depthWrite: false, blending: T.AdditiveBlending })); l.frustumCulled = false; l.renderOrder = 5; scene.add(l);
  }
  { // shafts of light under the bigger gaps
    const g = new T.InstancedBufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); const n = 49, c = new Float32Array(n * 2); for (let i = 0; i < n; i++) c.set([i % 7 - 3, (i / 7 | 0) - 3], i * 2); g.setAttribute('c', new T.InstancedBufferAttribute(c, 2)); g.instanceCount = n;
    const m = new T.Mesh(g, custom('attribute vec2 c;varying vec2 vP;varying float vA;uniform vec3 uSun;uniform float uTime;float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}void main(){float S=9.;vec2 id=floor(cameraPosition.xz/S)+c;float a=h(id),b=h(id+7.),k=h(id+13.);vec3 o=vec3((id.x+a)*S,-3.,(id.y+b)*S);vec3 mid=o+uSun*9.;vec3 side=normalize(cross(uSun,cameraPosition-mid));float w=.5+k*1.5;vec3 p=o+uSun*position.y*42.+side*position.x*w*(1.-position.y*.3);vP=vec2(position.x,position.y);float d=length(cross(cameraPosition-o,uSun));vA=step(.45,h(id+21.))*smoothstep(3.,8.,d)*smoothstep(27.,16.,d)*(.7+.3*sin(uTime*.3+a*9.));gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}', 'varying vec2 vP;varying float vA;void main(){float e=1.-vP.x*vP.x;float a=e*e*smoothstep(.03,.34,vP.y)*smoothstep(1.,.5,vP.y)*vA;gl_FragColor=vec4((uSunC*.4+uFogA*1.6+uFogB*.4)*a*.06,1.);}', {}, { transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide })); m.frustumCulled = false; m.renderOrder = 4; scene.add(m);
  }
  { // mist lying on the creek, the muskeg and in the sinkhole
    const n = 34, g = new T.InstancedBufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); const c = new Float32Array(n * 4); for (let i = 0; i < n; i++) { let x, z, y, s = rnd(4, 8); if (i < 18) { x = -100 + i * 11.5 + rnd(-3, 3); z = W.creekZ(x); y = W.creekY(x) + 1.2; } else if (i < 29) { const a = Math.random() * 7, d = Math.sqrt(Math.random()) * 24; x = PL.bog[0] + Math.sin(a) * d; z = PL.bog[1] + Math.cos(a) * d; y = 1.5; s *= 1.2; } else { x = PL.sink[0] + rnd(-5, 5); z = PL.sink[1] + rnd(-5, 5); y = -4.6; } c.set([x, y, z, s], i * 4); } g.setAttribute('c', new T.InstancedBufferAttribute(c, 4)); g.instanceCount = n;
    const m = new T.Mesh(g, custom('attribute vec4 c;varying vec2 vP;varying vec3 vW;varying float vA;uniform float uTime;void main(){vec3 o=c.xyz+vec3(sin(uTime*.05+c.x)*2.5,0.,cos(uTime*.04+c.z)*2.);vec3 f=normalize(vec3(cameraPosition.x-o.x,0.,cameraPosition.z-o.z));vec3 s=vec3(f.z,0.,-f.x);vec3 p=o+s*position.x*c.w+vec3(0.,1.,0.)*position.y*c.w*.26;vP=position.xy;vW=p;float d=distance(cameraPosition,o);vA=smoothstep(4.,12.,d)*smoothstep(60.,30.,d);gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}', 'varying vec2 vP;varying vec3 vW;varying float vA;void main(){float r=dot(vP,vP);float n=texture2D(uGobo,vP*.17+vW.xz*.01+uTime*.004).g;float a=max(1.-r,0.);a*=a*smoothstep(.3,.62,n)*vA;vec3 d=normalize(vW-cameraPosition);gl_FragColor=vec4(fogCol(d)*1.1+uSunC*gobo(vW)*.06,a*.5);}', {}, { transparent: true, depthWrite: false, side: T.DoubleSide })); m.frustumCulled = false; m.renderOrder = 3; scene.add(m);
  }
  { // scent: gold leads to a den-mate, pale marks a truffle
    const n = 260, g = new T.BufferGeometry(), p = new Float32Array(n * 3).fill(-99), a = new Float32Array(n * 4); g.setAttribute('position', new T.BufferAttribute(p, 3)); g.setAttribute('a', new T.BufferAttribute(a, 4)); const m = new T.Points(g, custom('attribute vec4 a;varying vec4 vA;uniform float uPx;void main(){vA=a;vec4 v=viewMatrix*vec4(position,1.);gl_Position=projectionMatrix*v;gl_PointSize=clamp(uPx*(.02+.05*a.w)/max(-v.z,.15),1.5,uPx*.035);}', 'varying vec4 vA;void main(){float r=length(gl_PointCoord-.5)*2.;float k=exp(-r*r*3.5)-.03;if(k<0.)discard;gl_FragColor=vec4(vA.rgb*k,1.);}', { uPx: { value: 900 } }, { transparent: true, depthWrite: false, blending: T.AdditiveBlending })); m.frustumCulled = false; m.renderOrder = 6; scene.add(m); scent = { n, p, a, i: 0, l: Array.from({ length: n }, () => ({ t: 9, d: 1 })), m };
  }
}
function puff(x, y, z, vx, vy, vz, d, c, s = .5) { const k = scent.i++ % scent.n; Object.assign(scent.l[k], { t: 0, d, x, y, z, vx, vy, vz, c, s, w: Math.random() * 6 }); }
function scentTick(dt) { for (let k = 0; k < scent.n; k++) { const l = scent.l[k]; if (l.t >= l.d) { scent.p[k * 3 + 1] = -99; continue; } l.t += dt; const q = l.t / l.d, e = Math.max(0, Math.sin(PI * Math.min(1, q))); l.x += l.vx * dt; l.y += l.vy * dt; l.z += l.vz * dt; scent.p[k * 3] = l.x + Math.sin(l.w + l.t * 2.4) * .09; scent.p[k * 3 + 1] = l.y + Math.sin(l.w * 2 + l.t * 3) * .06; scent.p[k * 3 + 2] = l.z + Math.cos(l.w + l.t * 2) * .09; scent.a.set([l.c[0] * e, l.c[1] * e, l.c[2] * e, l.s], k * 4); } scent.m.geometry.attributes.position.needsUpdate = scent.m.geometry.attributes.a.needsUpdate = true; }
const GOLD = [1.5, .95, .28], PALE = [.55, .75, .72];

/* ---------- The squirrel's body in the world ---------- */
const P = { pos: new V3(), vel: new V3(), st: 'ground', up: new V3(0, 1, 0), fwd: new V3(0, 0, -1), yaw: PI, sp: 0, tree: null, th: 0, y: 0, hd: 0, air: 0, glide: false, auto: 0, from: null, fromT: 0, flare: 0, idle: 0, bank: 0, start: new V3(), what: 'ground', step: 0, wet: 0 };
const C = { yaw: PI, pitch: -.1, dist: 1.1, pos: new V3(), tgt: new V3(), roll: 0, lookT: 9, fov: 58, shake: 0 };
const I = { x: 0, y: 0, leap: false, act: false, dx: 0, dy: 0 };
let state = 'home', T0 = 0, hour = 0, hourT = 0, trail = [], busy = 0, stepIn = true;
const f3 = new V3(), n3 = new V3(), v3 = new V3(), w3 = new V3();
const camF = o => o.set(Math.sin(C.yaw), 0, Math.cos(C.yaw));
function trunkN(t, th, y, o) { const e = .06, r = treeR(t, y, th), dr = (treeR(t, y, th + e) - treeR(t, y, th - e)) / (2 * e), dy = (treeR(t, y + .1, th) - treeR(t, y - .1, th)) / .2, s = Math.sin(th), c = Math.cos(th); return o.set(s * r - c * dr, -dy * r, c * r + s * dr).normalize(); }
function toTrunk(t, x, y, z, hd = 0) { P.st = 'trunk'; P.tree = t; P.th = Math.atan2(x - t.x, z - t.z); P.y = clamp(y, t.y + .3, t.top - .05); P.hd = hd; P.glide = false; P.vel.set(0, 0, 0); P.sp = 0; }
function leap() {
  if (busy > 0) return; const F = camF(f3);
  if (P.st === 'air') { if (P.glide) { P.glide = false; P.auto = -9; } else if (P.pos.y - surf(P.pos.x, P.pos.z, P.pos.y) > .5) { P.glide = true; P.auto = -9; snd.open(); } return; }
  P.start.copy(P.pos); P.air = 0; P.flare = 0;
  if (P.st === 'trunk') { trunkN(P.tree, P.th, P.y, n3); n3.y = 0; n3.normalize(); const d = F.dot(n3); if (d < .3) F.addScaledVector(n3, .34 - d).normalize(); P.pos.addScaledVector(n3, .07); P.vel.copy(F).multiplyScalar(5.6); P.vel.y = 1.5 + clamp(C.pitch, -.3, .5) * 2; P.from = P.tree; P.fromT = .5; P.auto = .2; }
  else { const h = P.pos.y - height(P.pos.x, P.pos.z), hi = h > 1.6; const m = Math.hypot(I.x, I.y); if (m > .1 && !hi) { F.set(Math.sin(P.yaw), 0, Math.cos(P.yaw)); } P.vel.copy(F).multiplyScalar(hi ? 5.2 : 1.2 + P.sp * .85); P.vel.y = hi ? 2.6 : P.what === 'water' ? 2.3 : 3.2; if (P.what === 'water') splash(6); P.auto = hi ? .24 : -9; P.from = null; P.pos.y += .03; }
  P.st = 'air'; P.glide = false; P.what = 'air'; snd.leap(); puffs(P.pos, 4);
}
function splash(n) { for (let i = 0; i < n; i++) puff(P.pos.x, P.pos.y + .06, P.pos.z, rnd(-.8, .8), rnd(.3, 1.6), rnd(-.8, .8), .55, [.2, .3, .32], .16); }
function puffs(p, n) { for (let i = 0; i < n; i++) puff(p.x, p.y, p.z, rnd(-.5, .5), rnd(-.1, .5), rnd(-.5, .5), rnd(.4, .9), [.12, .14, .12], .1); }
function landed(v) { const d = Math.hypot(P.pos.x - P.start.x, P.pos.z - P.start.z); snd.land(clamp(v / 8, .25, 1)); C.shake = Math.min(.9, v / 9); puffs(P.pos, 8); if (P.glided) { save.glides++; if (d > save.best) { save.best = d; if (d > 12) toast('Longest glide yet: <b>' + ft(d) + '</b>'); } note('self'); store(); } P.glided = false; }
const ft = m => Math.round(m * 3.281) + ' feet';

const RUN = 2.9, CLIMB = 2.6; // top speeds, meters a second
function physics(dt) {
  const m = Math.min(1, Math.hypot(I.x, I.y)), F = camF(f3); P.fromT -= dt; P.air += dt; busy -= dt;
  if (busy > 0) { P.sp = 0; } const mv = busy > 0 ? 0 : m;
  if (P.st === 'ground') {
    const want = mv > .08 ? Math.atan2(F.x * I.y - F.z * I.x, F.z * I.y + F.x * I.x) : P.yaw; const swim = P.what === 'water', tv = mv * (swim ? 1.15 : P.what === 'wade' ? 1.9 : P.what === 'limb' ? 2.1 : RUN); P.sp += (tv - P.sp) * damp(swim ? 2.6 : tv > P.sp ? 5 : 10, dt); if (mv > .08) P.yaw += wrap(want - P.yaw) * damp(swim ? 3.5 : 7.5, dt);
    let nx = P.pos.x + Math.sin(P.yaw) * P.sp * dt, nz = P.pos.z + Math.cos(P.yaw) * P.sp * dt; const R0 = Math.hypot(nx, nz); if (R0 > W.RIM) { nx *= W.RIM / R0; nz *= W.RIM / R0; if (mv > .3) edge(); }
    for (const t of near(nx, nz)) if (t.v && P.pos.y < t.top - .25) { const dx = nx - t.x, dz = nz - t.z, d = Math.hypot(dx, dz), th = Math.atan2(dx, dz), r = treeR(t, P.pos.y + .05, th) + .05; if (d < r) { const into = -(Math.sin(P.yaw) * dx + Math.cos(P.yaw) * dz) / (d || 1); if (mv > .25 && into > .3) { toTrunk(t, nx, P.pos.y + .1, nz); snd.step('bark', 1); return; } nx = t.x + dx / (d || 1) * r; nz = t.z + dz / (d || 1) * r; } }
    const h = surf(nx, nz, P.pos.y), what = surf.what; let dy = h - P.pos.y;
    if (dy < -.4) { P.st = 'air'; P.air = 0; P.glide = false; P.glided = false; P.auto = P.pos.y - height(nx, nz) > 3 ? .3 : -9; P.start.copy(P.pos); P.vel.set(Math.sin(P.yaw) * Math.max(P.sp, 1.4), .3, Math.cos(P.yaw) * Math.max(P.sp, 1.4)); P.from = null; P.pos.x = nx; P.pos.z = nz; return; }
    let steep = 0; if (dy > .3) { P.pos.y += Math.min(dy, 2.8 * dt * Math.max(mv, .35)); P.pos.x = lerp(P.pos.x, nx, .12); P.pos.z = lerp(P.pos.z, nz, .12); steep = 1; } else { P.pos.x = nx; P.pos.z = nz; P.pos.y += dy * damp(dy > 0 ? 26 : 18, dt); }
    P.what = what; const e = .07, hx = surf(P.pos.x + e, P.pos.z, P.pos.y) - surf(P.pos.x - e, P.pos.z, P.pos.y), hz = surf(P.pos.x, P.pos.z + e, P.pos.y) - surf(P.pos.x, P.pos.z - e, P.pos.y); n3.set(-clamp(hx / (2 * e), -2.2, 2.2), 1, -clamp(hz / (2 * e), -2.2, 2.2)); if (steep) n3.set(-Math.sin(P.yaw), .25, -Math.cos(P.yaw)); n3.normalize(); P.up.lerp(n3, damp(12, dt)).normalize(); P.fwd.set(Math.sin(P.yaw), 0, Math.cos(P.yaw));
    P.gait = steep ? .8 : P.sp / RUN; P.dist = (P.dist || 0) + P.sp * dt;
  } else if (P.st === 'trunk') {
    const t = P.tree; trunkN(t, P.th, P.y, n3); const tx = Math.cos(P.th), tz = -Math.sin(P.th); // tangent for growing angle
    let side = (-F.z * tx + F.x * tz); side = Math.abs(side) < .15 ? (F.x * n3.x + F.z * n3.z > 0 ? -1 : 1) * .6 : Math.sign(side); const vx = mv > .08 ? I.x * side : 0, vy = mv > .08 ? I.y : 0, r = treeR(t, P.y, P.th); const tv = mv * CLIMB; P.sp += (tv - P.sp) * damp(7, dt); const L = Math.hypot(vx, vy) || 1;
    if (mv > .08) { P.hd += wrap(Math.atan2(vx, vy) - P.hd) * damp(11, dt); P.y += vy / L * P.sp * dt; P.th += vx / L * P.sp * .75 * dt / Math.max(r, .12); } else if (P.idle > .5) { const out = F.x * n3.x + F.z * n3.z; if (out > .35) P.hd += wrap(PI * (P.hd < 0 ? -1 : 1) - P.hd) * damp(5, dt); }
    for (const l of t.limbs) { const a = wrap(P.th - l.an), top = l.y + l.r * 1.25; if (Math.abs(a) * r < l.r * 1.6 && P.y > top - .22 && P.y < top + .16 && mv > .08 && vy < .55) { P.st = 'ground'; P.pos.set(t.x + l.dx * (r + .12), top + .02, t.z + l.dz * (r + .12)); P.yaw = l.an; P.what = 'limb'; P.sp = 1; return; } }
    const gy = height(t.x + Math.sin(P.th) * (r + .1), t.z + Math.cos(P.th) * (r + .1)); if (P.y < gy + .13 && vy < 0) { P.st = 'ground'; P.pos.set(t.x + Math.sin(P.th) * (r + .14), gy, t.z + Math.cos(P.th) * (r + .14)); P.yaw = P.th; return; } P.y = Math.max(P.y, gy + .1);
    if (P.y > t.top - .06) { if (t.v.flat) { const q = .6 * r; P.st = 'ground'; P.pos.set(t.x + Math.sin(P.th) * q, t.H, t.z + Math.cos(P.th) * q); P.yaw = P.th + PI; P.what = 'top'; return; } P.y = t.top - .06; if (vy > .3) coach('That’s as high as this one will hold you.', 2.5); }
    const r2 = treeR(t, P.y, P.th); P.pos.set(t.x + Math.sin(P.th) * r2, P.y, t.z + Math.cos(P.th) * r2); trunkN(t, P.th, P.y, n3); P.up.lerp(n3, damp(16, dt)).normalize(); const c = Math.cos(P.hd), s = Math.sin(P.hd); P.fwd.set(Math.cos(P.th) * s, c, -Math.sin(P.th) * s); P.gait = P.sp / CLIMB; P.what = 'bark';
    if (P.y - gy > 6) note(t.k === 'cedar' || t.k === 'grand' ? 'cedar' : t.k === 'spruce' ? 'spruce' : 'hair'); if (t.k === 'pine') note('pine');
  } else {
    if (P.auto > -5 && !P.glide) { P.auto -= dt; if (P.auto <= 0) { P.auto = -9; const h = P.pos.y - height(P.pos.x, P.pos.z); if (h > 1.4) { P.glide = true; snd.open(); } } }
    const n = 3, d = dt / n; for (let k = 0; k < n; k++) {
      const v = P.vel, S = v.length();
      if (P.glide) {
        P.glided = true; const hs = Math.hypot(v.x, v.z) || .01, hx = v.x / hs, hz = v.z / hs, c = P.flare > 0 ? -1.5 : clamp(I.y, -1, 1), CL = c > 0 ? lerp(1, .42, c) : lerp(1, 1.62, -c), CD = c > 0 ? lerp(1, .62, c) : lerp(1, 1.95, -c); const Lk = .150 * CL, Dk = .049 * CD; const cg = hs / (S || 1), sg = v.y / (S || 1), Lf = Math.min(24, Lk * S * S), Df = Dk * S * S;
        v.x += (-hx * sg * Lf - v.x / (S || 1) * Df) * d; v.z += (-hz * sg * Lf - v.z / (S || 1) * Df) * d; v.y += (cg * Lf - sg * Df - 9.8) * d;
        const turn = wrap(C.yaw - Math.atan2(v.x, v.z)), rt2 = clamp(turn * 2.6, -1.6, 1.6), a = rt2 * d, co = Math.cos(a), si = Math.sin(a), x = v.x; v.x = x * co + v.z * si; v.z = -x * si + v.z * co; P.bank += (clamp(-rt2 * .42, -.8, .8) - P.bank) * damp(6, d);
      } else { v.y -= 9.8 * d; const F2 = camF(w3); v.x += (-F2.z * I.x + F2.x * I.y) * 3.2 * d; v.z += (F2.x * I.x + F2.z * I.y) * 3.2 * d; const h = Math.hypot(v.x, v.z); if (h > 6) { v.x *= 6 / h; v.z *= 6 / h; } P.bank *= 1 - 4 * d; }
      P.pos.addScaledVector(v, d); const R0 = Math.hypot(P.pos.x, P.pos.z); if (R0 > W.RIM) { P.pos.x *= W.RIM / R0; P.pos.z *= W.RIM / R0; }
      for (const t of near(P.pos.x, P.pos.z)) if (t.v && !(t === P.from && P.fromT > 0) && P.pos.y > t.y - .3 && P.pos.y < t.top + (t.v.flat ? -.12 : .4)) { const dx = P.pos.x - t.x, dz = P.pos.z - t.z, q = Math.hypot(dx, dz), r = treeR(t, P.pos.y, Math.atan2(dx, dz)); if (q < r + .05) { const sp = v.length(); landed(sp); toTrunk(t, P.pos.x, P.pos.y, P.pos.z, 0); trunkN(t, P.th, P.y, P.up); P.bank = 0; return; } }
      const g = surf(P.pos.x, P.pos.z, P.pos.y, .12 + Math.max(0, -v.y) * d); if (P.pos.y <= g + .01 && v.y < 1) { const sp = Math.max(-v.y, S * .4); P.pos.y = g; P.what = surf.what; P.yaw = Math.atan2(v.x, v.z); P.sp = Math.min(surf.what === 'water' ? 1.6 : 3.4, Math.hypot(v.x, v.z)); P.st = 'ground'; P.glide = false; P.bank = 0; P.up.set(0, 1, 0); if (surf.what === 'water') { snd.step('water', 3); splash(16); } landed(sp); return; }
    }
    // see a trunk coming: swing the body up and slow down. No trunk close by: lean gently toward the best one.
    P.flare = 0; if (P.glide) { const v = P.vel, hs = Math.hypot(v.x, v.z), hx = v.x / hs, hz = v.z / hs; let best = null, bs = .30; for (let gx = -2; gx <= 2; gx++) for (let gz = -2; gz <= 2; gz++) for (const t of near(P.pos.x + gx * 8, P.pos.z + gz * 8)) { if (!t.v || t === P.from && P.air < 1.5) continue; const dx = t.x - P.pos.x, dz = t.z - P.pos.z, al = dx * hx + dz * hz; if (al < .3) continue; const la = -dx * hz + dz * hx, r = t.r * 1.1, off = Math.max(0, Math.abs(la) - r * .7); if (off < .12 && al - r < hs * .36 && P.pos.y < t.top) P.flare = 1; const an = Math.atan2(la, al); if (al > 2 && al < 17 && P.pos.y - al * .4 < t.top && Math.abs(an) < bs && t.r > .1) { bs = Math.abs(an); best = an; } } if (best !== null && Math.abs(I.x) < .15 && C.lookT > .35) C.yaw -= clamp(best * 2.6, -.75, .75) * dt; }
    v3.copy(P.vel).normalize(); if (P.glide) { v3.y += P.flare ? 1.5 : .14; v3.normalize(); } else v3.y *= .5; P.fwd.lerp(v3, damp(P.flare ? 14 : 9, dt)).normalize(); n3.set(0, 1, 0).addScaledVector(P.fwd, -P.fwd.y).normalize(); P.up.lerp(n3, damp(10, dt)).normalize(); P.yaw = Math.atan2(P.vel.x, P.vel.z); P.gait = 0; P.what = 'air';
  }
  if (mv < .06 && P.st !== 'air') P.idle += dt; else P.idle = 0;
  if (P.gait > .08 && P.st !== 'air') { P.step -= dt * (2 + P.gait * 5.5); if (P.step < 0) { P.step = 1; snd.step(P.what === 'wade' ? 'water' : P.what === 'log' || P.what === 'limb' || P.what === 'wood' || P.what === 'top' ? 'bark' : P.what, .5 + P.gait * .5); } }
}
let edgeT = 0; function edge() { if (T0 > edgeT) { edgeT = T0 + 9; coach('The ridge gets steep past here. Home is back in the trees.', 4); } }

/* ---------- Camera ---------- */
function camera(dt, snap) {
  const k = snap ? 1 : 0, fp = save.fp && state === 'play'; C.lookT += dt; if (I.dx || I.dy) { C.yaw -= I.dx; C.pitch = clamp(C.pitch - I.dy, -1.25, 1.35); C.lookT = 0; I.dx = I.dy = 0; }
  const m = Math.hypot(I.x, I.y);
  if (P.st === 'air') { C.yaw -= I.x * 1.2 * dt; if (C.lookT > 1) C.pitch += ((P.glide ? clamp(P.vel.y * .05, -.42, .1) - .14 : -.12) - C.pitch) * damp(1.6, dt); }
  else if (P.st === 'trunk') { if (m > .2 && C.lookT > .6) { trunkN(P.tree, P.th, P.y, n3); const w = Math.atan2(-n3.x, -n3.z); C.yaw += wrap(w - C.yaw) * damp(2.6, dt); C.pitch += ((I.y > .2 ? .42 : I.y < -.2 ? -.75 : .05) - C.pitch) * damp(2, dt); } }
  else { if (m > .15) C.yaw -= I.x * .85 * dt * (C.lookT > .5 ? 1 : .3); if (m > .2 && C.lookT > 1.4) C.pitch += (-.1 - C.pitch) * damp(1.2, dt); }
  const cp = Math.cos(C.pitch), F = f3.set(Math.sin(C.yaw) * cp, Math.sin(C.pitch), Math.cos(C.yaw) * cp), spd = P.st === 'air' ? P.vel.length() : P.sp; const tall = cam.aspect < 1, base = tall ? 76 : 57;
  C.fov += (((fp ? 12 : 0) + base + (P.glide ? clamp(spd - 4, 0, 9) * 1.7 : 0)) - C.fov) * (k || damp(3, dt)); cam.fov = C.fov;
  if (fp) {
    v3.copy(me.head); if (P.st === 'trunk') v3.addScaledVector(P.up, .06).addScaledVector(P.fwd, .04); else { v3.y += .012; if (P.st === 'air') v3.addScaledVector(P.fwd, .03); } C.pos.lerp(v3, k || damp(P.st === 'air' ? 60 : 34, dt)); if (C.pos.distanceTo(v3) > .3) C.pos.copy(v3); C.fpY = 1; cam.position.copy(C.pos);
  } else {
    const td = P.st === 'air' ? (P.glide ? 1.0 + clamp(spd, 0, 12) * .03 : .95) : P.st === 'trunk' ? 1.05 : .8 + P.sp * .04; C.dist += (td * (tall ? 1.35 : 1) - C.dist) * (k || damp(3, dt));
    v3.copy(P.pos); if (P.st === 'trunk') { trunkN(P.tree, P.th, P.y, n3); v3.addScaledVector(n3, .16); v3.y += .10; } else v3.y += P.st === 'air' ? .27 : .24; const tk = P.st === 'air' ? 22 : 13; if (k || C.tgt.distanceTo(v3) > 3) C.tgt.copy(v3); else { C.tgt.x += (v3.x - C.tgt.x) * damp(tk, dt); C.tgt.z += (v3.z - C.tgt.z) * damp(tk, dt); C.tgt.y += (v3.y - C.tgt.y) * damp(P.st === 'ground' ? 9 : tk, dt); }
    w3.copy(C.tgt).addScaledVector(F, -C.dist); // keep out of trunks and out of the ground
    for (let it = 0; it < 2; it++) for (const t of near(w3.x, w3.z)) if (t.v && w3.y < t.H && w3.y > t.y - 1) { const dx = w3.x - t.x, dz = w3.z - t.z, d = Math.hypot(dx, dz) || .01, r = treeR(t, w3.y, Math.atan2(dx, dz)) + .17; if (d < r) { if (P.st === 'trunk' && P.tree === t) { const a = P.th, q = treeR(t, w3.y, a) + .34, blend = smooth(0, r, d); const ux = lerp(Math.sin(a), dx / d, blend * .5), uz = lerp(Math.cos(a), dz / d, blend * .5), ul = Math.hypot(ux, uz) || 1; w3.x = t.x + ux / ul * q; w3.z = t.z + uz / ul * q; w3.y = Math.max(w3.y, P.pos.y + .42); } else { w3.x = t.x + dx / d * r; w3.z = t.z + dz / d * r; } } }
    if (P.st === 'ground') { let up = 0; for (let i = 1; i < 5; i++) { const q = i / 5, x = lerp(C.tgt.x, w3.x, q), z = lerp(C.tgt.z, w3.z, q), y = lerp(C.tgt.y, w3.y, q); up = Math.max(up, (surf(x, z, y, .1) + .09 - y) / q); } if (up > 0) w3.y += Math.min(up, 1.4); }
    const g = surf(w3.x, w3.z, w3.y + .1, .1) + .13; if (w3.y < g) w3.y = g; if (k) C.pos.copy(w3); else C.pos.lerp(w3, damp(P.st === 'air' ? 30 : 17, dt)); const g2 = height(C.pos.x, C.pos.z) + .1; if (C.pos.y < g2) C.pos.y = g2; cam.position.copy(C.pos);
  }
  C.shake *= 1 - damp(9, dt); if (C.shake > .01 && !still) cam.position.y += Math.sin(T0 * 70) * C.shake * .018;
  C.roll += ((P.glide && !still ? P.bank * .32 : 0) - C.roll) * damp(4, dt); cam.up.set(0, 1, 0); v3.copy(cam.position).add(F); cam.lookAt(v3); cam.rotateZ(-C.roll); cam.updateProjectionMatrix(); cam.updateMatrixWorld();
  mOut.uniforms.rush.value = still ? 0 : (P.glide ? smooth(7.5, 13, spd) * .5 : 0);
}
let swam = 0; function coachOnce() { if (!swam) { swam = 1; coach('It can swim. Paddle to the bank and climb out.', 4); } }
function body(dt) {
  let st = 'stand', o = {}; const F = f3.set(Math.sin(C.yaw) * Math.cos(C.pitch), Math.sin(C.pitch), Math.cos(C.yaw) * Math.cos(C.pitch));
  if (P.st === 'trunk') { st = 'climb'; o.turn = 16; } else if (P.st === 'air') { st = P.flare ? 'flare' : P.glide ? 'glide' : 'tuck'; o.roll = -P.bank; o.bank = -P.bank; o.turn = 12; } else if (P.what === 'water') { st = 'swim'; o.turn = 8; } else if (P.idle > 2.6 || busy > 0 && !(me.dig > 0)) st = 'sit';
  if (P.idle > .4 || P.st === 'air') { const inv = me.q.clone().invert(); v3.copy(F).applyQuaternion(inv); if (v3.z < -.2) { v3.x = Math.sign(v3.x) * 1; v3.z = .3; } o.look = [Math.atan2(v3.x, Math.max(.05, v3.z)) * .8, Math.asin(clamp(v3.y, -1, 1)) * .7]; }
  me.hide = !!(save.fp && state === 'play'); me.blow.set(0, P.st === 'air' ? .1 : -.15, 0); me.paw = busy > 0 ? 1 : 0; me.update(dt, st, P.gait || 0, P.pos, P.up, P.fwd, o); U.uPl.value.copy(P.pos);
  const swim = st === 'swim'; W.wake.set(P.fwd.x, P.fwd.z, W.wake.z + ((swim ? .35 + P.sp * .55 : P.what === 'wade' ? .4 * P.gait : 0) - W.wake.z) * damp(3, dt)); if (swim) coachOnce();
  const L = trail[trail.length - 1]; if (!L || L.p.distanceToSquared(P.pos) > .004) { trail.push({ p: P.pos.clone(), u: P.up.clone(), f: P.fwd.clone(), st: P.st === 'air' ? (P.glide ? 'glide' : 'tuck') : P.st === 'trunk' ? 'climb' : P.what === 'water' ? 'swim' : 'stand', d: (L ? L.d + L.p.distanceTo(P.pos) : 0), b: P.bank }); if (trail.length > 900) trail.shift(); }
}

/* ---------- Den-mates ---------- */
const MATE = [
  { name: 'the creek log', say: 'One, hiding out on the big log over the creek.' },
  { name: 'the lone pine', say: 'Two trees over from nowhere. Glad you made it across the muskeg.' },
  { name: 'the cabin roof', say: 'Warm roof, good view. Somebody left the lantern on.' },
  { name: 'the sinkhole', say: 'Down in the limestone, where the ferns are taller than you.' }
];
function placeMates() {
  const h = world.hero, b = h.bridge, t = .6 * b.L, cb = W.cabin; const spots = [
    { p: new V3(b.x + b.dx * t, b.y + b.up * t + b.r * .93, b.z + b.dz * t), u: new V3(0, 1, 0), f: new V3(-.5, 0, .8), st: 'sit' },
    (() => { const q = h.pine, y = q.y + 3.7 * q.s, th = 1; return { p: new V3(q.x + Math.sin(th) * treeR(q, y, th), y, q.z + Math.cos(th) * treeR(q, y, th)), u: new V3(Math.sin(th), 0, Math.cos(th)), f: new V3(0, -1, 0), st: 'climb' }; })(),
    { p: new V3(cb.x - 1.2, cb.ridge + .0, cb.z), u: new V3(0, 1, 0), f: new V3(-1, 0, .3), st: 'sit' },
    { p: new V3(h.pillar.x, h.pillar.y + h.pillar.b * .97, h.pillar.z), u: new V3(0, 1, 0), f: new V3(0, 0, 1), st: 'sit' }];
  mates = spots.map((s, i) => { const q = new Squirrel(scene, small ? 6 : 9, i * .25 - .2); q.scale = [1.02, 1.08, .98, 1.05][i]; return { q, home: s, p: s.p.clone(), u: s.u.clone(), f: s.f.clone(), st: s.st, on: !!save.found[i], d: 0, call: rnd(2, 7), i, sp: 0 }; });
}
const count = () => save.found.filter(Boolean).length;
function matesTick(dt) {
  let slot = 0; for (const m of mates) {
    if (state === 'end' && m.seat) { m.p.lerp(m.seat.p, damp(3, dt)); m.f.lerp(m.seat.f, damp(3, dt)); m.u.set(0, 1, 0); m.q.g.visible = true; m.q.update(dt, 'sit', 0, m.p, m.u, m.f, { look: [Math.sin(T0 * .5 + m.i * 2) * .5, .05] }); continue; }
    if (!m.on) {
      const d = m.p.distanceTo(P.pos); m.q.g.visible = d < 60; if (d < 60) { v3.copy(P.pos).sub(m.p).applyQuaternion(m.q.q.clone().invert()); m.q.update(dt, m.st, 0, m.p, m.u, m.f, { look: d < 9 ? [Math.atan2(v3.x, Math.max(.1, v3.z)) * .8, .1] : [Math.sin(T0 * .7 + m.i) * .7, 0] }); }
      m.call -= dt; if (m.call < 0 && state === 'play') { m.call = rnd(5, 9); if (d < 55) snd.chirp(pan(m.p), clamp(1.1 - d / 55, .08, 1)); }
      if (d < 1.7 && state === 'play' && P.st !== 'air' || d < .8) found(m);
    } else {
      slot++; const L = trail[trail.length - 1]; if (!L) continue; const goal = L.d - slot * .52; if (m.d < L.d - 30 || !m.set) { m.d = Math.max(trail[0].d, goal); m.set = 1; } let i = trail.length - 1; while (i > 0 && trail[i].d > m.d) i--; let a = trail[i], b = trail[Math.min(trail.length - 1, i + 1)]; const air = a.st === 'glide' || a.st === 'tuck'; const v = air ? 7.5 : clamp((goal - m.d) * 3.2, 0, 7); m.d = Math.min(L.d - .02, m.d + v * dt); const k = b.d > a.d ? clamp((m.d - a.d) / (b.d - a.d), 0, 1) : 0; v3.copy(a.p).lerp(b.p, k); m.u.lerp(a.u, damp(10, dt)).normalize(); m.f.lerp(a.f, damp(10, dt)).normalize(); w3.crossVectors(m.u, m.f); if (!air) v3.addScaledVector(w3, (slot % 2 ? 1 : -1) * .1); m.p.lerp(v3, damp(m.p.distanceTo(v3) > 4 ? 60 : 18, dt)); m.sp += ((air ? 0 : v / 3.2) - m.sp) * damp(8, dt); m.q.g.visible = true; m.q.update(dt, a.st === 'stand' && m.sp < .05 && P.idle > 3 ? 'sit' : a.st, m.sp, m.p, m.u, m.f, { roll: air ? -a.b : 0, look: m.sp < .05 ? [Math.sin(T0 * .8 + m.i * 2) * .6, 0] : null });
    }
  }
}
const pan = p => { v3.copy(p).sub(cam.position); return clamp((-Math.cos(C.yaw) * v3.x + Math.sin(C.yaw) * v3.z) / (v3.length() + 1), -1, 1); };
function found(m) {
  m.on = true; save.found[m.i] = 1; m.d = trail.length ? trail[trail.length - 1].d - .6 : 0; m.set = 1; const n = count(); hourT = n * .52; store(); snd.find(); snd.chirp(pan(m.p), .8, 1); for (let i = 0; i < 26; i++) puff(m.p.x, m.p.y + .1, m.p.z, rnd(-.6, .6), rnd(.1, .9), rnd(-.6, .6), rnd(.8, 1.8), GOLD, .35);
  hud(); coach(n < 4 ? MATE[m.i].say : 'That’s everybody. Sniff for the big cedar and head north.', 6); say(n + ' of 4 den-mates found');
}

/* ---------- Scent, truffles ---------- */
let truf = [], sniffT = 0, trailOn = 0;
function placeTruffles() { const r = W.rng(42), big = trees.filter(t => (t.k === 'hemlock' || t.k === 'spruce') && Math.hypot(t.x, t.z) < 100); const want = [[4, 62], [-5, 52], [16, 46], [-16, 12], [10, 4], [30, 8], [44, -6], [50, 18], [-30, -8], [-36, 8], [14, -34], [38, -36], [2, -62], [-24, -70]]; want.forEach(([x, z], i) => { let b = null, bd = 1e9; for (const t of big) { const d = Math.hypot(t.x - x, t.z - z); if (d < bd) { bd = d; b = t; } } for (let k = 0; k < 20; k++) { const a = r() * 6.28, q = b.br + .35 + r() * .6, X = b.x + Math.sin(a) * q, Z = b.z + Math.cos(a) * q; if (surf(X, Z, height(X, Z) + .1) - height(X, Z) < .02 && !near(X, Z).some(t => t.v && t !== b && Math.hypot(t.x - X, t.z - Z) < t.br)) { truf.push({ i, p: new V3(X, height(X, Z), Z) }); break; } } });
  const g = new W.Geo(), cap = [.42, .2, .075, .5], st = [.5, .44, .34, .2]; for (const [x, z, s] of [[0, 0, 1], [.05, .03, .7], [-.03, .055, .55]]) { g.tube([[x, -.01, z, .007 * s], [x, .05 * s, z, .0055 * s]], 7, st); g.tube([[x, .043 * s, z, .028 * s], [x, .052 * s, z, .030 * s], [x, .064 * s, z, .022 * s], [x, .070 * s, z, .006 * s], [x, .071 * s, z, .0005]], 10, cap); } shroom = new T.InstancedMesh(g.done(), mat('plain', {}, { trans: .4 }), 20); shroom.frustumCulled = false; shroom.count = 0; scene.add(shroom); save.truf.forEach(sprout); }
function sprout(i) { const t = truf.find(q => q.i === i); if (!t) return; shroom.setMatrixAt(shroom.count++, new T.Matrix4().compose(t.p, new T.Quaternion().setFromAxisAngle(new V3(0, 1, 0), i), new V3(1.5, 1.5, 1.5))); shroom.instanceMatrix.needsUpdate = true; }
const nearTruf = () => P.st === 'ground' && truf.find(t => !save.truf.includes(t.i) && t.p.distanceTo(P.pos) < .55);
function goal() { let b = null, bd = 1e9; for (const m of mates) if (!m.on) { const d = m.p.distanceTo(P.pos); if (d < bd) { bd = d; b = { p: m.p, name: MATE[m.i].name, d }; } } if (!b && !save.done) { const l = world.hero.grand.limbs[0], q = 2.6; b = { p: new V3(l.x + l.dx * q, l.y + .4, l.z + l.dz * q), name: 'the hollow cedar' }; b.d = b.p.distanceTo(P.pos); } return b; }
function act() {
  if (busy > 0 || state !== 'play') return; const t = nearTruf();
  if (t) { busy = 2.1; me.dig = 1; snd.dig(); P.yaw = Math.atan2(t.p.x - P.pos.x, t.p.z - P.pos.z); save.truf.push(t.i); store(); setTimeout(() => { sprout(t.i); snd.find(); for (let i = 0; i < 12; i++) puff(t.p.x, t.p.y + .05, t.p.z, rnd(-.3, .3), rnd(.1, .5), rnd(-.3, .3), 1.2, PALE, .25); toast('Truffle <b>' + save.truf.length + ' of ' + truf.length + '</b>'); note('truffle'); hud(); }, 1100); return; }
  if (P.st === 'air' || T0 < sniffT) return; sniffT = T0 + 1.2; trailOn = 3.2; snd.sniff(); const g = goal(); tut.sniffed = 1;
  if (g) { const up = g.p.y - P.pos.y, a = wrap(Math.atan2(g.p.x - P.pos.x, g.p.z - P.pos.z) - C.yaw), dir = Math.abs(a) < .5 ? 'ahead' : Math.abs(a) > 2.4 ? 'behind you' : a > 0 ? 'to your left' : 'to your right'; coach((g.name[0].toUpperCase() + g.name.slice(1)) + ', ' + ft(g.d) + ' ' + dir + (up > 4 ? ', up high' : up < -4 ? ', down low' : '') + '.', 4); if (Math.abs(a) > .9 && P.st !== 'trunk') C.turn = Math.atan2(g.p.x - P.pos.x, g.p.z - P.pos.z); }
}
function scentGo(dt) {
  if (trailOn > 0) { trailOn -= dt; const g = goal(); if (g) { v3.copy(g.p).sub(P.pos); const L = v3.length(); v3.multiplyScalar(1 / L); for (let i = 0; i < 2; i++) { const q = Math.random() * Math.min(L, 9), x = P.pos.x + v3.x * q, z = P.pos.z + v3.z * q, y = Math.max(P.pos.y + .12 + v3.y * q, height(x, z) + .25); puff(x, y, z, v3.x * 1.6, v3.y * 1.6 + .05, v3.z * 1.6, 1.7, GOLD, rnd(.1, .4)); } } }
  if (T0 < sniffT + 9 && sniffT > 0) for (const t of truf) if (!save.truf.includes(t.i) && t.p.distanceTo(P.pos) < 18 && Math.random() < dt * 14) puff(t.p.x + rnd(-.1, .1), t.p.y + .05, t.p.z + rnd(-.1, .1), 0, rnd(.35, .7), 0, 1.8, PALE, rnd(.1, .35));
  if (C.turn !== undefined && C.lookT > .2) { const a = wrap(C.turn - C.yaw); C.yaw += a * damp(3.5, dt); if (Math.abs(a) < .06) C.turn = undefined; } else C.turn = undefined;
}

/* ---------- Barred owl over the muskeg ---------- */
function makeOwl() {
  const g = new T.Group(), b = new W.Geo(), br = [.085, .066, .05, .05], pa = [.21, .185, .15, .05], ri = [.05, .038, .03, .05]; b.tube([[0, 0, -.3, .02], [0, 0, -.18, .1], [0, .01, 0, .125], [0, .03, .16, .115], [0, .05, .24, .12], [0, .05, .32, .09], [0, .05, .35, .02]], 12, q => q > .62 ? pa : br); for (const s of [-1, 1]) { b.tube([[s * .05, .075, .27, .068], [s * .052, .078, .318, .062], [s * .05, .078, .322, .05]], 12, q => q > .6 ? pa : ri); b.tube([[s * .05, .08, .30, .034], [s * .05, .08, .336, .026], [s * .05, .08, .345, .004]], 10, [.006, .005, .005, .15]); } b.tube([[0, .035, .34, .014], [0, .01, .368, .003]], 5, [.5, .36, .1, .4]); b.box(0, 0, -.42, .16, .015, .3, br); const m = mat('plain', {}, { side: T.DoubleSide, trans: .3 }); g.add(new T.Mesh(b.done(), m)); const wings = [1, -1].map(s => { const w = new W.Geo(), pts = [[0, .16, -.16], [.22, .19, -.2], [.42, .16, -.24], [.6, .04, -.26], [.7, -.1, -.2]]; let p = -1; pts.forEach(([x, a, c], i) => { const k = w.v(s * x, 0, a, 0, 1, 0, x * 3, .1, br), z = w.v(s * x, 0, c, 0, 1, 0, x * 3, 1, [.16, .13, .1, .05]); if (p >= 0) w.i.push(p, p + 1, k, p + 1, z, k); p = k; }); const q = new T.Mesh(w.done(), m); q.position.set(s * .07, .04, .03); g.add(q); return q; }); g.scale.setScalar(1.15); g.visible = false; scene.add(g); owl = { g, wings, t: 0, st: 'off', open: 0, p: new V3(), v: new V3() };
}
const inBog = () => Math.hypot(P.pos.x - PL.bog[0], P.pos.z - PL.bog[1]) < 25;
function owlTick(dt) {
  const o = owl; o.t += dt; const hid = P.st === 'trunk' || P.what === 'limb' || P.what === 'log';
  if (o.st === 'off') { if (state === 'play' && inBog() && P.st === 'ground' && P.what !== 'log') o.open += dt; else o.open = Math.max(0, o.open - dt * .5); if (o.open > 3.2) { o.st = 'call'; o.t = 0; const a = Math.random() * 6.28; o.p.set(P.pos.x + Math.sin(a) * 34, 15, P.pos.z + Math.cos(a) * 34); snd.owl(pan(o.p), 1); coach('Barred owl. Get up a tree.', 4); note('owl'); } }
  else if (o.st === 'call') { if (o.t > 2.6) { o.st = 'dive'; o.t = 0; o.g.visible = true; } }
  else if (o.st === 'dive') { w3.copy(P.pos); w3.y += .15; v3.copy(w3).sub(o.p); const d = v3.length(); if (hid || state !== 'play') { o.st = 'away'; o.t = 0; o.v.y = 2; if (state === 'play') coach('It lost you.', 2.5); } else { v3.normalize().multiplyScalar(Math.min(11, 5 + o.t * 3)); o.v.lerp(v3, damp(3.5, dt)); o.p.addScaledVector(o.v, dt); if (d < .55) { o.st = 'away'; o.t = 0; o.v.set(o.v.x, 4, o.v.z); caught(); } } }
  else if (o.st === 'away') { o.v.y += 1.6 * dt; o.p.addScaledVector(o.v, dt); if (o.t > 6) { o.st = 'off'; o.open = -5; o.g.visible = false; } }
  if (o.g.visible) { o.g.position.copy(o.p); v3.copy(o.v).normalize(); o.g.rotation.set(-Math.asin(clamp(v3.y, -1, 1)) * .8, Math.atan2(o.v.x, o.v.z), 0, 'YXZ'); const f = o.st === 'dive' && o.t > 1 ? .22 + Math.sin(o.t * 5) * .08 : Math.sin(o.t * 9) * .55; o.wings[0].rotation.z = f; o.wings[1].rotation.z = -f; }
}
function caught() { state = 'cut'; snd.land(1); $('fade').classList.remove('clear'); setTimeout(() => { rescue(true); coach('You twisted loose. Stay near the pines out there.', 5); $('fade').classList.add('clear'); state = 'play'; }, 1100); }
function rescue(far) { let b = null, bd = 1e9; for (const t of trees) if (t.v.top > 10 && Math.hypot(t.x, t.z) < 105) { const d = Math.hypot(t.x - P.pos.x, t.z - P.pos.z); if (d < bd && (!far || Math.hypot(t.x - PL.bog[0], t.z - PL.bog[1]) > 27)) { bd = d; b = t; } } const a = Math.atan2(P.pos.x - b.x, P.pos.z - b.z), y = b.y + 3.5; toTrunk(b, b.x + Math.sin(a), y, b.z + Math.cos(a)); C.yaw = a + PI; C.pitch = .1; trunkN(b, a, y, P.up); physics(.001); trail = []; mates.forEach(m => m.set = 0); camera(.016, 1); }

/* ---------- Field notes ---------- */
const NOTES = [
  ['self', 'Flying squirrel', 'Glaucomys sabrinus griseifrons lives on Prince of Wales and a few islands beside it, and nowhere else. It doesn’t fly. It glides on skin stretched from wrist to ankle, then swings upright to land feet first.', 'Make a glide'],
  ['truffle', 'Truffles', 'Truffles are the fruit of fungi that live on tree roots and feed the tree. They can’t shed spores underground, so they smell good instead. A squirrel digs one up, eats it, and plants the next batch wherever it goes.', 'Dig one up'],
  ['hair', 'Western hemlock', 'The tree that fills this forest, happy to wait in the shade for a century. The pale strands hanging off it are witch’s hair lichen. Flying squirrels pack their dens with it, and deer eat it when snow covers the ground.', 'Climb high in a hemlock'],
  ['spruce', 'Sitka spruce', 'The giant of the creek bottoms, with bark like loose gray scales. Creekside spruce grow faster where bears and birds drop salmon in the woods.', 'Climb high in a spruce'],
  ['cedar', 'Western redcedar', 'Stringy bark, a flared base, and often a dead forked top. Old ones go hollow and make the best dens. The species runs out not far north of here.', 'Climb high in a cedar'],
  ['log', 'Nurse log', 'A fallen tree can take centuries to rot. Hemlock and spruce seedlings root along its back, up out of the moss, which is why big trees sometimes stand in a straight line.', 'Run along a fallen log'],
  ['club', 'Devil’s club', 'Leaves the size of dinner plates and spines on everything, even under the leaves. It likes wet ground with moving water. Tlingit and Haida people have long used the bark as medicine.', 'Explore the creek banks'],
  ['skunk', 'Skunk cabbage', 'Huge waxy leaves in the muck. In spring the yellow flowers smell just like the name, and bears dig the roots.', 'Find standing water'],
  ['salmon', 'Pink salmon', 'The last of the run, holding in the pool under the log. They spawn, die, and end up feeding the whole forest.', 'Look into the creek'],
  ['bog', 'Muskeg', 'Peat soaked like a sponge, built up over thousands of years. Trees barely grow here, so there’s nowhere to hide and nothing to glide from.', 'Cross into the open'],
  ['pine', 'Shore pine', 'Twisted and no taller than a shed, but some of these are hundreds of years old. The bog starves them, so they grow about as slowly as a tree can.', 'Climb a little bog tree'],
  ['owl', 'Barred owl', 'Who cooks for you, who cooks for you all. A newcomer to Southeast Alaska that spread in over the last few decades, and it eats squirrels.', 'Stay in the open too long'],
  ['karst', 'Karst', 'Rain has been dissolving this limestone for ages. Streams vanish into sinkholes and come out of caves. The ground drains so well that some of the biggest trees on the island grow on it.', 'Find the sinkhole'],
  ['cabin', 'Forest cabin', 'Plank walls, a woodstove and a lantern in the window. Whoever is in there went to bed early.', 'Follow the warm light'],
  ['thrush', 'Varied thrush', 'One long whistle on a single buzzy note, then a pause, then another at a different pitch. If this forest has a voice, that’s it.', 'Sit still and listen']];
function note(k) { if (save.notes.includes(k) || state !== 'play') return; save.notes.push(k); store(); toast('New field note: <b>' + NOTES.find(n => n[0] === k)[1] + '</b>'); }
let noteT = 0; function noteTick(dt) { noteT -= dt; if (noteT > 0) return; noteT = .5; const { x, z, y } = P.pos, cd = Math.abs(z - W.creekZ(x)), D = p => Math.hypot(x - p[0], z - p[1]), low = y - height(x, z) < 3; let p = 'Old growth'; if (D(PL.bog) < 26) { p = 'Muskeg'; note('bog'); } else if (D(PL.sink) < 12) { p = 'Limestone sinkhole'; if (low) note('karst'); } else if (D(PL.cabin) < 11) { p = 'Forest cabin'; note('cabin'); } else if (D(PL.cedar) < 14) p = 'Big cedar'; else if (cd < 9) { p = 'Creek'; if (low) { note('club'); if (cd < 6) note('skunk'); } } else if (D(PL.snag) < 6) p = 'Broken den tree'; if (P.what === 'log' && surf.ref !== world.hero.bridge && P.sp > 1) note('log'); if (Math.hypot(x - 8, z - W.creekZ(8)) < 5) note('salmon'); if (P.idle > 9 && snd.on) { note('thrush'); } $('hPlace').textContent = p; place = p; }
let place = '';
function notesHTML() { $('notes').innerHTML = NOTES.map(n => save.notes.includes(n[0]) ? `<div><h3>${n[1]}</h3><p>${n[2]}</p></div>` : `<div class="no"><h3>Not yet</h3><p>${n[3]}.</p></div>`).join(''); }

/* ---------- Words on screen ---------- */
let coachT = 0, toastT = 0; const tut = {};
function coach(t, s = 5) { $('coach').textContent = t; $('coach').hidden = false; coachT = s; say(t); }
function toast(h, s = 4.5) { $('toast').innerHTML = h; $('toast').hidden = false; toastT = s; }
const say = t => { $('live').textContent = t; };
function hud() { const n = count(); $('hMates').textContent = save.done ? 'Everyone’s home' : n < 4 ? n + ' of 4 found' : 'Lead them home'; const v = $('bView'); v.innerHTML = `<svg class="ic" aria-hidden="true"><use href="#i-${save.fp ? 'behind' : 'eye'}"/></svg>`; v.title = save.fp ? 'See from behind' : 'See through its eyes'; v.setAttribute('aria-label', v.title); document.querySelectorAll('.snd').forEach(b => { b.innerHTML = `<svg class="ic" aria-hidden="true"><use href="#i-${save.snd ? 'snd' : 'mute'}"/></svg><span>${save.snd ? 'Sound on' : 'Sound off'}</span>`; }); }
let digOn = null; function hudTick(dt) {
  if (coachT > 0 && (coachT -= dt) <= 0) $('coach').hidden = true; if (toastT > 0 && (toastT -= dt) <= 0) $('toast').hidden = true; const d = !!nearTruf(); if (d !== digOn) { digOn = d; const b = $('aSniff'); b.classList.toggle('dig', d); b.innerHTML = `<svg class="ic" aria-hidden="true"><use href="#i-${d ? 'dig' : 'sniff'}"/></svg><span>${d ? 'Dig' : 'Sniff'}</span>`; if (d) coach(touchy ? 'Something’s buried here. Tap Dig.' : 'Something’s buried here. Press E to dig.', 4); }
  // one hint at a time, each only until it's been done
  if (coachT > 0 || save.done) return; tut.t = (tut.t || 0) + dt;
  if (!tut.leapt) { if (P.st === 'air' && P.air > .4) { tut.leapt = 1; tut.t = 0; } else if (tut.t > 1.2 && place === 'Broken den tree') { coach(touchy ? 'Look across the creek and tap Leap.' : 'Look across the creek and press Space to leap.', 7); tut.t = -5; } }
  else if (!tut.steer && P.glide) { tut.steer = 1; coach(touchy ? 'Steer with your left thumb. Forward dives, back floats.' : 'A and D steer. W dives, S floats.', 5); }
  else if (!tut.sniffed && tut.steer && P.st !== 'air' && tut.t > 3) { coach(touchy ? 'Tap Sniff to catch their scent.' : 'Press E to sniff for the others.', 6); tut.t = -6; }
  else if (!tut.climb && P.st === 'ground' && tut.sniffed && tut.t > 4) { coach('Run straight at a trunk to climb it. High is where glides start.', 6); tut.climb = 1; }
}

/* ---------- Home at last ---------- */
let endT = 0; function endCheck() { if (save.done || count() < 4 || state !== 'play') return; const l = world.hero.grand.limbs[0]; if (P.st === 'ground' && P.what === 'limb' && surf.ref === l || P.st === 'trunk' && P.tree === world.hero.grand && Math.abs(P.y - l.y) < .7 && Math.abs(wrap(P.th - l.an)) < .5) finish(); }
function finish() {
  state = 'end'; endT = 0; save.done = 1; hourT = 3; store(); snd.end(); $('hud').hidden = $('acts').hidden = $('pad').hidden = $('coach').hidden = $('toast').hidden = true; if (document.pointerLockElement) document.exitPointerLock(); const l = world.hero.grand.limbs[0]; const at = q => { const r = l.r * (1.25 - q / l.L * .55); return new V3(l.x + l.dx * q, l.y + l.up * q + r * .97, l.z + l.dz * q); }; const sf = new V3(-l.dz, 0, l.dx); if (sf.dot(U.uSun.value) > 0) sf.negate(); // face away from the light so it rims the fur
  P.st = 'ground'; P.sp = P.gait = 0; P.seat = at(2.72); P.face = sf; [2.42, 2.56, 2.88, 3.03].forEach((q, i) => { mates[i].seat = { p: at(q), f: sf.clone().applyAxisAngle(new V3(0, 1, 0), rnd(-.4, .4)) }; }); P.glide = false;
}
function endTick(dt) {
  endT += dt; P.pos.lerp(P.seat, damp(3, dt)); P.up.set(0, 1, 0); P.fwd.lerp(P.face, damp(3, dt)); P.gait = 0; P.what = 'limb'; me.hide = false; me.update(dt, 'sit', 0, P.pos, P.up, P.fwd, { look: [Math.sin(T0 * .4) * .5, .1] }); U.uPl.value.copy(P.pos);
  const a = Math.atan2(P.face.x, P.face.z) + lerp(-.55, .35, smooth(0, 16, endT)), d = lerp(.85, 1.9, smooth(1, 15, endT)) * (cam.aspect < 1 ? 1.5 : 1); w3.set(P.seat.x + Math.sin(a) * d, P.seat.y + .16 + d * .06, P.seat.z + Math.cos(a) * d); C.pos.lerp(w3, endT < .1 ? .3 : damp(2.5, dt)); cam.position.copy(C.pos); v3.copy(P.seat); v3.y += .12 + d * .1; C.tgt.lerp(v3, damp(4, dt)); cam.up.set(0, 1, 0); cam.lookAt(C.tgt); C.fov += (46 - C.fov) * damp(2, dt); cam.fov = C.fov; cam.updateProjectionMatrix(); cam.updateMatrixWorld(); mOut.uniforms.rush.value = 0;
  if (endT > 12 && !$('dEnd').open) { $('eText').textContent = 'Flying squirrels den together when it’s cold, packed in with lichen and each other. It’s getting light. Everybody made it.'; $('eStats').innerHTML = [[mmss(save.time), 'Out all night'], [ft(save.best), 'Longest glide'], [save.truf.length + ' of ' + truf.length, 'Truffles']].map(([b, a]) => `<dd>${b}</dd><dt>${a}</dt>`).join(''); $('dEnd').showModal(); }
}
const mmss = s => { s |= 0; const m = s / 60 | 0; return m ? m + ' min' : s + ' sec'; };

/* ---------- Input ---------- */
const keys = {}; const KM = { KeyW: 'u', ArrowUp: 'u', KeyS: 'd', ArrowDown: 'd', KeyA: 'l', ArrowLeft: 'l', KeyD: 'r', ArrowRight: 'r' };
addEventListener('keydown', e => { if (document.querySelector('dialog[open]') || state !== 'play') return; if (e.target.closest && e.target.closest('button') && (e.code === 'Space' || e.code === 'Enter')) { if (e.target.closest('#acts')) e.preventDefault(); else return; } if (KM[e.code]) { keys[KM[e.code]] = 1; e.preventDefault(); } else if (e.repeat) { if (e.code === 'Space') e.preventDefault(); } else if (e.code === 'Space') { leap(); e.preventDefault(); } else if (e.code === 'KeyE' || e.code === 'KeyF') act(); else if (e.code === 'KeyV' || e.code === 'KeyC') view(); else if (e.code === 'KeyM') sound(); else if (e.code === 'Escape' || e.code === 'KeyP') { menu(); e.preventDefault(); } });
addEventListener('keyup', e => { if (KM[e.code]) keys[KM[e.code]] = 0; }); addEventListener('blur', () => { for (const k in keys) keys[k] = 0; st.id = lk.id = null; st.x = st.y = 0; });
const st = { id: null, x: 0, y: 0, ox: 0, oy: 0 }, lk = { id: null, x: 0, y: 0 };
cv.addEventListener('pointerdown', e => { if (state !== 'play') return; snd.resume(); if (e.pointerType === 'mouse') { cv.focus({ preventScroll: true }); lk.id = e.pointerId; lk.x = e.clientX; lk.y = e.clientY; lk.moved = 0; cv.setPointerCapture(e.pointerId); return; } if (e.clientX < innerWidth * .45 && st.id === null) { st.id = e.pointerId; st.ox = clamp(e.clientX, 62, innerWidth); st.oy = clamp(e.clientY, 62, innerHeight - 62); stickAt(); } else if (lk.id === null) { lk.id = e.pointerId; lk.x = e.clientX; lk.y = e.clientY; } try { cv.setPointerCapture(e.pointerId); } catch (x) { } e.preventDefault(); });
cv.addEventListener('pointermove', e => { if (e.pointerId === st.id) { let dx = (e.clientX - st.ox) / 58, dy = (e.clientY - st.oy) / 58; const l = Math.hypot(dx, dy); { const q = l < .12 ? 0 : Math.pow(Math.min(1, (l - .12) / .88), 1.35) / l; dx *= q; dy *= q; } st.x = dx; st.y = dy; // a small push creeps, a full push runs
    stickAt(); } else if (e.pointerId === lk.id && !document.pointerLockElement) { const k = e.pointerType === 'mouse' ? .0030 : .0040, dx = e.clientX - lk.x, dy = e.clientY - lk.y; I.dx += dx * k; I.dy += dy * k * .8; lk.x = e.clientX; lk.y = e.clientY; lk.moved = (lk.moved || 0) + Math.abs(dx) + Math.abs(dy); } });
const up = e => { if (e.pointerId === st.id) { st.id = null; st.x = st.y = 0; stickAt(); } if (e.pointerId === lk.id) { lk.id = null; if (e.type === 'pointerup' && e.pointerType === 'mouse' && lk.moved < 4 && !document.pointerLockElement && cv.requestPointerLock) { try { const p = cv.requestPointerLock(); p && p.catch && p.catch(() => { }); } catch (x) { } } } }; cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up); cv.addEventListener('contextmenu', e => e.preventDefault());
document.addEventListener('mousemove', e => { if (document.pointerLockElement === cv && state === 'play') { I.dx += clamp(e.movementX, -120, 120) * .0017; I.dy += clamp(e.movementY, -120, 120) * .0015; } });
function stickAt() { const s = $('stick'); if (st.id === null) { s.className = 'rest'; s.style.cssText = ''; s.firstElementChild.style.transform = ''; } else { s.className = ''; s.style.left = st.ox + 'px'; s.style.top = st.oy + 'px'; s.style.bottom = 'auto'; s.firstElementChild.style.transform = `translate(${st.x * 40}px,${st.y * 40}px)`; } }
for (const [id, f] of [['aLeap', () => leap()], ['aSniff', () => act()]]) { const b = $(id); b.addEventListener('pointerdown', e => { e.preventDefault(); snd.resume(); b.classList.add('down'); f(); }); for (const n of ['pointerup', 'pointercancel', 'pointerleave']) b.addEventListener(n, () => b.classList.remove('down')); b.addEventListener('click', e => { if (e.detail === 0) f(); }); }
const gp = {}; function pads() { const g = navigator.getGamepads && [...navigator.getGamepads()].find(Boolean); if (!g) return [0, 0]; const dz = v => Math.abs(v) < .16 ? 0 : v; I.dx += dz(g.axes[2] || 0) * .030; I.dy += dz(g.axes[3] || 0) * .023; const b = i => g.buttons[i] && g.buttons[i].pressed; for (const [i, f] of [[0, leap], [2, act], [3, view], [9, menu]]) { if (b(i) && !gp[i]) f(); gp[i] = b(i); } return [dz(g.axes[0]), -dz(g.axes[1])]; }
function read() { const p = state === 'play' ? pads() : [0, 0]; I.x = clamp((keys.r ? 1 : 0) - (keys.l ? 1 : 0) + st.x + p[0], -1, 1); I.y = clamp((keys.u ? 1 : 0) - (keys.d ? 1 : 0) - st.y + p[1], -1, 1); }
function view() { save.fp = save.fp ? 0 : 1; store(); hud(); if (save.fp) C.pos.copy(me.head); say(save.fp ? 'Through its eyes' : 'From behind'); }
function sound() { save.snd = save.snd ? 0 : 1; store(); save.snd ? snd.resume() : snd.stop(); hud(); }
function menu() { if (state !== 'play') return; for (const k in keys) keys[k] = 0; if (document.pointerLockElement) document.exitPointerLock(); $('mSum').textContent = `${count()} of 4 den-mates, ${save.truf.length} of ${truf.length} truffles, ${save.notes.length} of ${NOTES.length} field notes.`; $('dMenu').showModal(); }
document.querySelectorAll('[data-close]').forEach(b => b.onclick = () => b.closest('dialog').close()); document.querySelectorAll('dialog').forEach(d => d.addEventListener('click', e => { if (e.target === d && d.id !== 'dEnd') d.close(); }));
document.querySelectorAll('.snd').forEach(b => b.onclick = sound); $('bView').onclick = view; $('bMenu').onclick = menu; const openNotes = () => { notesHTML(); $('dNotes').showModal(); }; $('mNotes').onclick = $('hNotes').onclick = openNotes; $('mHow').onclick = $('goHow').onclick = () => $('dHow').showModal(); $('mUn').onclick = () => { $('dMenu').close(); rescue(); }; $('mFull').onclick = () => { const e = document.documentElement; if (document.fullscreenElement) document.exitFullscreen(); else if (e.requestFullscreen) e.requestFullscreen().catch(() => { }); }; $('mFull').hidden = !document.documentElement.requestFullscreen; $('bUpright').onclick = () => { document.body.classList.add('upright'); size(); };
const again = () => { const k = { fp: save.fp, snd: save.snd, notes: save.notes }; save = Object.assign(fresh(), k); store(); document.querySelectorAll('dialog[open]').forEach(d => d.close()); shroom.count = 0; for (const q in tut) delete tut[q]; mates.forEach(m => { m.on = false; m.seat = null; m.set = 0; m.p.copy(m.home.p); m.u.copy(m.home.u); m.f.copy(m.home.f); m.q.first = true; }); hourT = 0; hour = 0; begin(); }; $('mAgain').onclick = $('eAgain').onclick = again;
$('dEnd').addEventListener('close', () => { if (state !== 'end') return; state = 'play'; mates.forEach(m => { m.seat = null; m.set = 0; }); trail = []; C.yaw = Math.atan2(-P.face.x, -P.face.z); P.yaw = C.yaw; P.sp = 0; C.pitch = -.1; ui(); });

/* ---------- Start and loop ---------- */
function ui() { document.body.classList.remove('home'); $('home').hidden = true; $('hud').hidden = $('acts').hidden = false; $('pad').hidden = !touchy; stickAt(); hud(); }
function perch() { const t = world.hero.snag, l = t.limbs[0]; l0 = l; const q = l.L * .8; P.pos.set(l.x + l.dx * q, l.y + l.up * q + l.r * .8, l.z + l.dz * q); P.st = 'ground'; P.what = 'limb'; P.yaw = l.an; P.up.set(0, 1, 0); P.fwd.set(l.dx, 0, l.dz); P.sp = P.gait = 0; P.idle = 3; P.vel.set(0, 0, 0); P.glide = false; P.bank = 0; busy = 0; me.first = true; trail = []; } let l0;
function begin() {
  snd.resume(); state = 'play'; document.body.classList.remove('home'); if (save.pos && count() && !save.done) { P.pos.fromArray(save.pos); rescue(); } else { perch(); C.yaw = PI; C.pitch = -.08; } ui(); camera(.016, 1); T0 = 0; edgeT = sniffT = 0; owl.st = 'off'; owl.open = 0; owl.g.visible = false; $('coach').hidden = $('toast').hidden = true; coachT = toastT = 0; cv.focus({ preventScroll: true }); if (touchy) try { screen.orientation.lock('landscape').catch(() => { }); } catch (e) { }
}
$('goPlay').onclick = begin;
function homeCam(dt) { // low on the limb, squirrel lit from behind
  const a = P.yaw + PI + .95 + Math.sin(T0 * .09) * .22, d = cam.aspect < 1 ? 1.25 : 1.0; cam.position.set(P.pos.x + Math.sin(a) * d, P.pos.y + .22 + Math.sin(T0 * .13) * .04, P.pos.z + Math.cos(a) * d); const y2 = a + PI + (cam.aspect < 1 ? 0 : .26 * cam.aspect); C.fov = 50; cam.fov = 50; cam.up.set(0, 1, 0); v3.set(cam.position.x + Math.sin(y2), cam.position.y + (cam.aspect < 1 ? -.32 : .04), cam.position.z + Math.cos(y2)); cam.lookAt(v3); cam.updateProjectionMatrix(); cam.updateMatrixWorld(); C.yaw = PI; C.pitch = -.05; mOut.uniforms.rush.value = 0; }
function ambience(dt) {
  hour += clamp(hourT - hour, -dt * .12, dt * (state === 'end' ? .2 : .05)); setHour(hour, look); U.uTime.value = T0; U.uWind.value = .7 + .5 * Math.sin(T0 * .23) * Math.sin(T0 * .071) + smooth(5, 25, P.pos.y - 2) * .8; const f = 1 + .05 * Math.sin(T0 * 11) + .04 * Math.sin(T0 * 17.3), w = look.warm, c = W.cabin; U.uLP.value[0].set(c.x - 1.1, c.y + 1.1, c.z + 3); U.uLP.value[1].set(c.x - 3.5, c.y + 1.2, c.z + .1); U.uLC.value[0].set(5.2 * w * f, 2.1 * w * f, .55 * w * f); U.uLC.value[1].set(3.6 * w * f, 1.45 * w * f, .38 * w * f); const g = world.hero.grand, l = g.limbs[0], k = count() === 4 || save.done ? 1 : .35; U.uLP.value[2].set(g.x + l.dx * 2.35, l.y + .75, g.z + l.dz * 2.35); U.uLC.value[2].set(1.5 * k * f, .72 * k * f, .22 * k * f);
  for (const s of salmon) { const t = T0 * .5 + s.w; s.m.position.set(s.x + Math.sin(t * .6) * .25, s.y + Math.sin(t) * .02, s.z + Math.sin(t * .43) * .16); s.m.rotation.y = s.r + Math.sin(T0 * 3.6 + s.w) * .10; } scent.m.material.uniforms.uPx.value = Hd * dpr * 1.1;
  if (count() >= 4 && !save.done && Math.random() < dt * 5) { const q = U.uLP.value[2]; puff(q.x, q.y, q.z, rnd(-.2, .2), rnd(.1, .4), rnd(-.2, .2), 3, GOLD, .3); }
}
function step(dt) {
  T0 += dt; read(); if (state === 'home') { me.update(dt, T0 % 14 < 8 ? 'stand' : 'sit', 0, P.pos, P.up, P.fwd, { look: [Math.sin(T0 * .45) * .75 + .25, .12 + Math.sin(T0 * .31) * .15] }); U.uPl.value.copy(P.pos); homeCam(dt); }
  else if (state === 'end') endTick(dt); else { if (state === 'play') { physics(dt); save.time += dt; } camera(dt); body(dt); hudTick(dt); noteTick(dt); scentGo(dt); endCheck(); }
  matesTick(dt); owlTick(dt); scentTick(dt); ambience(dt); snd.tick(dt, { glide: P.glide ? clamp(P.vel.length() / 11, .2, 1) : 0, creek: clamp(1 - (Math.abs(P.pos.z - W.creekZ(P.pos.x)) + Math.max(0, P.pos.y) * .5) / 30, 0, 1), h: P.pos.y, hour });
}
let last = 0, slow = 0, fast = 0, saveT = 0, vk = 1; const HK = {};
function frame(now) {
  requestAnimationFrame(frame); if (HK.stop) return; const raw = (now - last) / 1000; last = now; if (document.hidden) return; const dt = clamp(raw, .001, .05), paused = document.querySelector('dialog[open]') && state !== 'end' && state !== 'home'; if (!paused) step(dt); world.update(cam, P.pos.x, P.pos.z); draw(T0);
  if (raw < .25) { if (raw > .0265) slow++; else slow = Math.max(0, slow - .6); if (raw < .0175) fast++; else fast = 0; } // drop sharpness before smoothness
  if (slow > 45) { slow = 0; if (res > .52) { res = Math.max(.5, res * .85); size(); } else if (vk > .62) { vk -= .15; world.setView(vk); me.shells(9); } }
  saveT += dt; if (saveT > 5) { saveT = 0; if (state === 'play') { save.pos = P.pos.toArray(); store(); } }
}
const wait = () => new Promise(r => setTimeout(r, 20));
async function boot() {
  if (!R.capabilities.isWebGL2) throw 0; await wait(); setHour(0, look); hourT = save.done ? 3 : count() * .52; hour = hourT; tex = gpuTextures(R, small); U.uGobo.value = tex.gobo; $('load').textContent = 'Painting the leaves'; await wait(); const at = atlas(small); $('load').textContent = 'Growing the trees'; await wait(); world = W.build(scene, tex, at.tex, { small }); sky(); me = new Squirrel(scene, small ? 12 : 16); placeMates(); placeTruffles(); makeOwl();
  { // the den: a dark hollow in the big cedar, and its pale rim of worn bark
    const g = world.hero.grand, l = g.limbs[0], y = l.y + .95, r = treeR(g, y, l.an), b = new W.Geo(), h = new T.Mesh(new T.SphereGeometry(1, 24, 16), custom('varying vec3 vW;varying vec3 vP;void main(){vP=position;vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}', 'varying vec3 vW,vP;void main(){float e=length(vP.xy);vec3 c=mix(vec3(.004,.003,.002)+uLC[2]*.022*smoothstep(.5,-.9,vP.y),vec3(.05,.03,.02)*uSky,smoothstep(.8,1.,e));gl_FragColor=vec4(fogged(c,vW),1.);}', {})); h.position.set(g.x + l.dx * (r - .1), y, g.z + l.dz * (r - .1)); h.rotation.y = l.an; h.scale.set(.27, .5, .2); scene.add(h); }
  { const g = new W.Geo(), bk = [.075, .085, .07, .9], be = [.3, .28, .24, .9]; g.tube([[0, 0, .3, .008], [0, .005, .25, .035], [0, .035, .12, .06], [0, .03, 0, .062], [0, 0, -.14, .036], [0, 0, -.22, .018]], 9, bk); g.tube([[0, -.03, .22, .02], [0, -.032, .08, .045], [0, -.028, -.06, .04], [0, -.01, -.16, .016]], 8, be); g.box(0, 0, -.27, .008, .12, .11, bk); g.box(0, .09, .02, .006, .07, .09, bk); const ge = g.done(), m = mat('plain', {}); for (let i = 0; i < 11; i++) { const x = 5 + (i % 6) * 1.15 + rnd(-.3, .3), z = W.creekZ(x) + rnd(-.9, .9), s = new T.Mesh(ge, m); if (W.creekY(x) - height(x, z) < .28) continue; s.scale.set(1.05, 1.1, 1.15); scene.add(s); salmon.push({ m: s, x, z, y: lerp(height(x, z) + .11, W.creekY(x) - .1, .6), w: i * 1.7, r: PI / 2 + rnd(-.15, .15) }); } }
  size(); perch(); hud(); $('load').textContent = 'Letting the mist in'; await wait(); homeCam(0); step(.016); world.update(cam, P.pos.x, P.pos.z); draw(0); $('load').hidden = true; $('homeActs').hidden = $('homeLinks').hidden = false; $('home').removeAttribute('aria-busy'); $('goPlay').textContent = count() && !save.done ? 'Keep going' : 'Start'; $('fade').classList.add('clear'); addEventListener('resize', size); addEventListener('orientationchange', () => setTimeout(size, 250)); requestAnimationFrame(t => { last = t; frame(t); });
}
Object.defineProperties(HK, Object.getOwnPropertyDescriptors({ P, C, I, U, R, cam, step, size, draw: () => { world.update(cam, P.pos.x, P.pos.z); draw(T0); }, begin, leap, act, view, camera, toTrunk, rescue, finish, found, keys, get world() { return world; }, get mates() { return mates; }, get me() { return me; }, get save() { return save; }, get truf() { return truf; }, get state() { return state; }, set hour(h) { hour = hourT = h; }, get hour() { return hour; }, W, owl: () => owl, trail: () => trail }));
if (/[#&]test/.test(location.hash)) window.__og = HK;
boot().catch(e => { console.error(e); $('fade').classList.add('clear'); $('load').hidden = false; $('load').textContent = 'This browser couldn’t start the 3D graphics. Try updating it, or open the game in Chrome or Safari.'; });
