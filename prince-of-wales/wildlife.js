// The island's animals: what lives here, where it can be met, and how it behaves.
// Habitats follow Alaska Fish and Game species notes; the salmon, bears and antlers follow the time of year.
import * as THREE from './three.module.min.js';
import { gunzip, VEG as E, V as VER } from './world.js?v=12';
import { patch } from './gfx.js?v=12';
import { bearsOf, pinksOf } from './season.js?v=12';
const TAU = Math.PI * 2, R = Math.random, rr = (a, b) => a + (b - a) * R(), clamp = (x, a, b) => Math.min(b, Math.max(a, x)), damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt)), sm = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
const turn = (a, b, m) => { let d = (b - a) % TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; return a + clamp(d, -m, m); }, face = (e, x, z) => Math.atan2(x - e.x, z - e.z);
// Four-legged animals. walk/run in m/s, see = distance at which they notice a person, flee = distance at which they leave
const LEGS = {
  deer: { walk: .8, run: 7.5, stride: 1.05, see: 48, flee: 24, meshes: ['doe', 'doe', 'buck'], head: 1.15, stot: 1, legs: .55 },
  bear: { walk: .9, run: 6, stride: 1.2, see: 60, flee: 26, meshes: ['bear'], head: .75, legs: .48 },
  wolf: { walk: 1.7, run: 7, stride: 1.15, see: 95, flee: 70, meshes: ['wolf'], head: .5, legs: .52 },
  marten: { walk: 1.3, run: 4.5, stride: .4, see: 22, flee: 13, meshes: ['marten', 'marten', 'mink'], head: .3, lope: 1, legs: .1 },
  otter: { walk: 1, run: 3.6, stride: .55, see: 30, flee: 17, meshes: ['otter'], head: .3, lope: 1, legs: .17 }
};
const SPOTS = { seal: [34, .5, .1], pink: [150, .7, .1], sockeye: [150, 0, 0], loonP: [46, -.85, .07, .13], slug: [120, .6, .008], humpback: [1.3, .25, -9] };
export class Wildlife {
  constructor(scene, world, land, forest, fx) {
    this.scene = scene; this.W = world; this.land = land; this.forest = forest; this.fx = fx; this.list = []; this.kinds = {}; this.pool = {}; this.g = {}; this.t = 0; this.think = 0; this.quiet = 0; this.jump = 4; this.org = { x: 0, z: 0 }; this.mats = {};
    // rings that spread over the water where something broke the surface
    this.rings = []; const rg = new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2); for (let i = 0; i < 12; i++) { const m = new THREE.Mesh(rg, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { a: { value: 0 }, w: { value: .1 } }, vertexShader: 'varying vec2 q;void main(){q=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec2 q;uniform float a,w;void main(){float r=length(q),b=smoothstep(w,0.,abs(r-.9))+.6*smoothstep(w,0.,abs(r-.62))+.35*smoothstep(w,0.,abs(r-.36));gl_FragColor=vec4(vec3(.78,.84,.86),b*a);if(r>1.)discard;}' })); m.visible = false; m.renderOrder = 4; m.layers.set(1); scene.add(m); this.rings.push({ m, t: 9, d: 1, s: 1, x: 0, y: 0, z: 0 }); }
  }
  async load(base) {
    const B = (await gunzip(base + 'data/animals.bin' + VER)), u8 = B instanceof Uint8Array ? B : new Uint8Array(B), buf = u8.buffer, o0 = u8.byteOffset, n = new DataView(buf, o0).getUint32(0, true), H = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, o0 + 4, n))), o = o0 + 4 + n;
    for (const h of H) {
      const g = new THREE.BufferGeometry(), p = Float32Array.from(new Int16Array(buf, o + h.p, h.nv * 3), v => v / 32767 * h.s), k = new Uint8Array(buf, o + h.k, h.nv * 3), si = new Uint16Array(h.nv * 4), sw = new Float32Array(h.nv * 4); for (let i = 0; i < h.nv; i++) { si[i * 4] = k[i * 3]; si[i * 4 + 1] = k[i * 3 + 1]; sw[i * 4] = k[i * 3 + 2] / 255; sw[i * 4 + 1] = 1 - sw[i * 4]; }
      g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Int8Array(buf, o + h.r, h.nv * 3), 3, true)); g.setAttribute('color', new THREE.BufferAttribute(Float32Array.from(new Uint8Array(buf, o + h.c, h.nv * 3), v => Math.pow(v / 255, 2.1)), 3)); g.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4)); g.setIndex(new THREE.BufferAttribute(new Uint16Array(buf, o + h.i, h.ni), 1)); this.kinds[h.n] = { g, b: h.b };
    }
    this.up = true;
  }
  mat(n, wet) {
    const s = SPOTS[n], key = (s ? n : 'plain') + (wet ? 'wet' : ''); if (this.mats[key]) return this.mats[key]; const m = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide, transparent: !!wet, opacity: wet ? .6 : 1 });
    return this.mats[key] = patch(m, h => { h.vertexShader = h.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vO;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvO=position;'); h.fragmentShader = h.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vO;float h3(vec3 p){return fract(sin(dot(p,vec3(12.9,78.2,37.7)))*43758.5);}').replace('#include <color_fragment>', '#include <color_fragment>\n' + (s ? `{vec3 c=vO*${s[0].toFixed(2)},i=floor(c),f=fract(c)-.5;float d=smoothstep(.42,.22,length(f+.25*(vec3(h3(i),h3(i+3.),h3(i+7.))-.5)))*step(.35,h3(i+11.))*smoothstep(${s[2].toFixed(3)},${(s[2] + .01).toFixed(3)},vO.y)*step(vO.z,${(s[3] ?? 99).toFixed(2)});diffuseColor.rgb=mix(diffuseColor.rgb,vec3(${s[1] < 0 ? '.8' : '.03'}),d*${Math.abs(s[1]).toFixed(2)});}` : '{float q=h3(floor(vO*vec3(260.,120.,60.)));diffuseColor.rgb*=.86+.28*q;}')); }, 'wild' + key);
  }
  body(n) {
    const p = (this.pool[n] ||= []).pop(); if (p) { p.visible = true; p.material = this.mat(n); p.renderOrder = 0; for (const b of p.B) { b.rotation.set(0, 0, 0); b.position.copy(b.userData.p); } return p; }
    const K = this.kinds[n], B = K.b.map(([name, par, at]) => { const b = new THREE.Bone(); b.name = name; const q = par < 0 ? [0, 0, 0] : K.b[par][2]; b.position.set(at[0] - q[0], at[1] - q[1], at[2] - q[2]); b.userData.p = b.position.clone(); return b; }); K.b.forEach(([, par], i) => { if (par >= 0) B[par].add(B[i]); });
    const m = new THREE.SkinnedMesh(K.g, this.mat(n)); m.add(B[0]); m.updateMatrixWorld(true); m.bind(new THREE.Skeleton(B)); m.B = B; m.b = Object.fromEntries(B.map(b => [b.name, b])); m.frustumCulled = false; m.rotation.order = 'YXZ'; m.castShadow = true; m.layers.set(1); m.kind = n; this.scene.add(m); return m;
  }
  wear(e, n) { if (e.m?.kind === n) return e.m; if (e.m) this.shed(e.m); return e.m = this.body(n); }
  shed(m) { m.visible = false; (this.pool[m.kind] ||= []).push(m); }
  add(sp, x, z, o = {}) { const e = { sp, x, z, y: 0, yaw: R() * TAU, t: 0, st: 'new', v: 0, ph: R() * 9, near: 1e9, seed: R(), pitch: 0, roll: 0, size: rr(.93, 1.07), ...o }; this.list.push(e); return e; }
  drop(e) { e.dead = true; if (e.m) this.shed(e.m); if (e.fish) this.shed(e.fish); e.m = e.fish = null; }
  clear() { for (const e of this.list) this.drop(e); this.list = []; this.fresh = 1; }
  ring(x, y, z, s = 1.5, d = 2.2) { const r = this.rings.reduce((a, b) => b.t / b.d > a.t / a.d ? b : a); Object.assign(r, { x, y: y + .03, z, s, d, t: 0 }); }
  call(k, e, g = 1) { const d = Math.hypot(e.x - this.P.x, (e.y || 0) - this.P.y, e.z - this.P.z); if (d < 700) this.fx.call(k, g / (1 + d / 22), d / 340, Math.sin(Math.atan2(e.x - this.P.x, e.z - this.P.z) - this.P.yaw + Math.PI)); }
  at(x, z) { return this.W.ground(x, z, true, this.g); }
  set(e, st) { e.st = st; e.t = 0; e.k = 0; }
  count(sp) { let n = 0; for (const e of this.list) if (e.sp === sp) n++; return n; }
  // ---------- who turns up where
  spawn(P, fresh) {
    const W = this.W, near = fresh ? 26 : 85, dawn = Math.abs(P.hour - 6) < 2.5 || Math.abs(P.hour - 20) < 2.5 ? 1.7 : 1, night = P.day < .15;
    for (let q = 0; q < (fresh ? 46 : 5); q++) {
      if (P.ice) for (const e of [...this.list]) if ((e.sp === 'loon' || e.sp === 'beaver') && this.at(e.x, e.z).lvl > 1) this.drop(e);
      const a = R() * TAU, far = R() < .4, d = rr(near, far ? 330 : 170), x = P.x + Math.sin(a) * d, z = P.z + Math.cos(a) * d; if (!W.ready(x, z)) continue; const g = { ...this.at(x, z) }, v = W.veg(x, z), can = W.canopy(x, z), sea = g.lvl < 1, wet = g.sd < -1, p = R(), n = s => this.count(s), rate = fresh ? 1 : .35, dry = !wet && g.wd > 1 && g.rd > 1.5;
      const flat = dry && Math.abs(this.at(x + 3, z).h - g.h) < 2.2 && Math.abs(this.at(x, z + 3).h - g.h) < 2.2;
      if (flat && n('deer') < 5 && p < .5 * rate * dawn && ((can < 5 && v !== E.BR && v !== E.AHB) || v === E.WH || v === E.SH || g.rd < 14)) { const k = R() < .5 ? 1 : R() < .7 ? 2 : 3; for (let i = 0; i < k; i++) this.add('deer', x + rr(-7, 7) * !!i, z + rr(-7, 7) * !!i, { mesh: i === 1 && R() < .7 ? 'doe' : P.cal > 145 && P.cal < 312 ? 'doe' : R() < (P.cal > 70 && P.cal < 140 ? .5 : .36) ? 'buck' : 'doe', size: i === 2 ? .62 : rr(.94, 1.06) }); continue; }
      if (!wet && g.wd < 9 && g.wd > .3 && g.sr?.hw > 1.1 && g.h < 140 && n('bear') < (pinksOf(P.cal) > .4 ? 2 : 1) && d > 45 && p < .55 * rate * bearsOf(P.cal) * (.15 + .85 * pinksOf(P.cal))) { this.add('bear', x, z, { creek: 1 }); continue; }
      if (flat && n('bear') < 1 && d > 70 && p < .06 * rate * bearsOf(P.cal) && (v === E.MS || v === E.TS || v === E.DC || v === E.WHB || g.rd < 18)) { this.add('bear', x, z); continue; }
      if (flat && n('wolf') < 1 && d > 120 && p > .985 && !this.wolfed) { this.wolfed = 1; const k = R() < .5 ? 1 : 2; for (let i = 0; i < k; i++) this.add('wolf', x + i * 5, z + i * 4); continue; }
      if (flat && n('marten') < 1 && can > 9 && d < 120 && p > .94) { this.add('marten', x, z); continue; }
      if (!wet && g.sd < 7 && g.sd > .5 && n('otter') < 3 && d > 40 && p > .955) { const k = 2 + (R() < .4); for (let i = 0; i < k; i++) this.add('otter', x + i * 1.6, z + i, { mesh: 'otter' }); continue; }
      if (wet) {
        const dep = g.lvl - g.h; if (dep < .5) continue;
        if (!sea) { if (n('loon') < 2 && !P.ice && g.sd < -14 && p < .3 * rate) { this.add('loon', x, z); if (R() < .5) this.add('loon', x + 5, z + 3); } else if (n('beaver') < 1 && !P.ice && g.sd > -26 && (dawn > 1 || p < .02) && p < .2) this.add('beaver', x, z); }
        else if (dep > 14 && d > 150 && n('humpback') < 1 && p < .10 * rate) this.add('humpback', x, z); else if (dep > 14 && d > 170 && n('orca') < 1 && p > .992) for (let i = 0; i < 4; i++) this.add('orca', x + i * 7, z + rr(-9, 9), { yaw: a, lag: i * 1.3, size: i ? rr(.72, .85) : 1 });
        else if (n('sotter') < 4 && g.sd < -16 && p < .3 * rate) { const k = 3 + (R() * 3 | 0); for (let i = 0; i < k; i++) this.add('sotter', x + rr(-4, 4), z + rr(-4, 4)); } else if (n('seal') < 3 && p < .5 * rate) this.add('seal', x, z);
      }
      if (sea && g.sd < 9 && g.sd > 1.5 && n('gull') < 6 && !night && p < .6) { const k = 2 + (R() * 3 | 0); for (let i = 0; i < k; i++) this.add('gull', x + rr(-5, 5), z + rr(-5, 5)); continue; }
      if ((g.sd > .3 && g.sd < 2.6 || g.sd > -3 && g.sd < 0 && g.lvl - g.h < .35) && n('heron') < 1 && !night && p < .2) { this.add('heron', x, z); continue; }
      if (!night && dry && n('raven') < 2 && p > .9) this.bird('raven', x, z); else if (!night && dry && can > 4 && n('jay') < 3 && p > .82 && d < 110) this.bird('jay', x, z); else if (!night && dry && can > 5 && n('sapsucker') < 1 && p > .78 && d < 90) this.bird('sapsucker', x, z);
      if (!night && n('eagle') < (g.sd < 130 && sea ? 3 : 1) && (g.sd < 160 || g.wd < 60) && p > .4) this.bird('eagle', x, z);
    }
    // small things only matter close by
    for (let q = 0; q < (fresh ? 30 : 6); q++) {
      const a = R() * TAU, d = rr(fresh ? 1.5 : 5, 34), x = P.x + Math.sin(a) * d, z = P.z + Math.cos(a) * d; if (!W.ready(x, z)) continue; const g = this.at(x, z);
      if (g.wd < -.8 && g.sd > 0 && g.sr.hw > 1 && g.h < 140 && this.count('pink') < 14 && (R() < pinksOf(P.cal) || P.cal > 308 && P.cal < 352 && g.wy > 25)) { const s = g.sr.hw, k = 5, L = Math.hypot(g.sx, g.sz), up = this.at(x + g.sx / L * 6, z + g.sz / L * 6).h > this.at(x - g.sx / L * 6, z - g.sz / L * 6).h ? 1 : -1, ya = Math.atan2(this.sxz(x, z).sx * up, this.g.sz * up); for (let i = 0; i < k; i++) this.add('pink', x + rr(-1, 1) * s * .5, z + rr(-1, 1) * s * .5, { yaw: ya, home: ya, kind: g.wy > 25 && (P.cal > 308 && P.cal < 336 || this.seed(g.sr) < .12) ? 'sockeye' : 'pink' }); }
      else if (d < 12 && W.canopy(x, z) > 7 && g.wd > 1 && g.rd > 1 && (P.cal < 85 || P.cal > 235) && this.count('slug') < 3 && R() < .2) this.add('slug', x, z);
    }
  }
  sxz(x, z) { return this.at(x, z); }
  seed(r) { return (Math.abs(Math.sin(r.p[0] * 12.9)) * 437.5) % 1; }
  bird(sp, x, z) { const p = this.perch(x, z, 60, sp === 'eagle' ? 14 : 5); if (!p) return; const e = this.add(sp, p[0], p[2], { y: p[1] }); this.set(e, 'perch'); }
  // a real tree top (or, for small birds, part way up) from the trees planted around here
  perch(x, z, r, minH, avoid) {
    let best = null, bs = -1; for (const c of this.land.trees.values()) { const t = c.t; if (!t || c.far) continue; if (Math.abs(c.x + 64 - x) > r + 95 || Math.abs(c.z + 64 - z) > r + 95) continue; for (let i = 0; i < t.length; i += 7) { const wx = c.x + t[i], wz = c.z + t[i + 2], d = Math.hypot(wx - x, wz - z); if (d > r || t[i + 3] < minH) continue; if (avoid && Math.hypot(wx - avoid.x, wz - avoid.z) < 45) continue; const s = t[i + 3] * (minH > 10 ? 1 : .1) + R() * 12; if (s > bs) { bs = s; best = [wx, t[i + 1] + t[i + 3] * (minH > 10 ? .955 : .9) + .05, wz]; } } } return best;
  }
  // ---------- every frame
  update(dt, P, org) {
    if (!this.up) return; this.P = P; this.org = org; this.t += dt; dt = Math.min(dt, .05);
    if ((this.think -= dt) < 0) { this.think = .8; const f = this.fresh; this.fresh = 0; this.spawn(P, f); }
    for (const e of this.list) { e.t += dt; e.near = Math.hypot(e.x - P.x, e.z - P.z); const far = e.sp === 'humpback' || e.sp === 'orca' ? 900 : e.sp === 'pink' || e.sp === 'slug' ? 48 : 430; if (e.near > far && !e.keep) { this.drop(e); continue; } (LEGS[e.sp] ? this.legs : this[e.sp] || this.fly).call(this, e, dt, P); if (e.dead) continue; const m = e.m; if (m) { m.position.set(e.x - org.x, e.y, e.z - org.z); m.rotation.set(e.pitch, e.yaw, e.roll); m.scale.setScalar(e.size); m.castShadow = e.near < 45; m.visible = !e.hide; } if (e.fish && m) { const h = e.carry || [0, 0, 0]; e.fish.visible = !e.hide; v.set(...h); m.updateMatrixWorld(); (m.b[e.grip || 'head'] || m).localToWorld(v); e.fish.position.copy(v); e.fish.rotation.set(Math.sin(this.t * 11) * .15 * (e.flop || 0), e.yaw + (e.side ?? 1.5), 0); } }
    this.list = this.list.filter(e => !e.dead);
    if ((this.jump -= dt) < 0) { this.jump = rr(5, 16); this.leap(P); } if (this.lp) this.leaping(dt);
    for (const r of this.rings) { r.t += dt; const k = r.t / r.d, m = r.m; m.visible = k < 1; if (k < 1) { m.position.set(r.x - org.x, r.y, r.z - org.z); m.scale.setScalar(r.s * (.15 + .85 * Math.sqrt(k))); m.material.uniforms.a.value = .34 * (1 - k) * Math.min(1, k * 12) * (.25 + .75 * P.day); m.material.uniforms.w.value = .05 + .1 * (1 - k); } }
  }
  ok(x, z, e) { if (!this.W.ready(x, z, 2)) return false; const g = this.at(x, z); return g.sd > 1 && (g.wd > -.2 || e.creek || g.sr?.hw < 1.4) && Math.abs(g.h - e.y) < 3.4; }
  // deer, bear, wolf, marten, otter
  legs(e, dt, P) {
    const S = LEGS[e.sp], m = this.wear(e, e.mesh ||= S.meshes[R() * S.meshes.length | 0]), b = m.b, scent = (e.sp === 'deer' || e.sp === 'bear') && P.mode === 'walk' ? 1 + .3 * (e.x - P.x) / (e.near + 1) : 1, noisy = (P.v > 2.6 ? 1.35 : P.v < .3 ? .7 : 1) * scent * (P.quiet || 1), see = S.see * noisy * (P.mode === 'truck' ? .8 : 1), flee = S.flee * noisy * (P.mode === 'truck' ? .6 : 1); let want = 0, neck = 0, head = 0, look = 0, crouch = 0, hop = 0, tail = 0; if (e.st === 'fall') return this.fall(e, dt, S);
    if (e.st === 'new') { e.y = this.at(e.x, e.z).h; e.size *= e.sp === 'bear' ? 1.04 : 1; this.set(e, 'feed'); e.dur = rr(3, 9); if (e.lure) { this.set(e, 'go'); [e.tx, e.tz] = e.lure; e.yaw = face(e, e.tx, e.tz); } }
    const spook = () => { this.set(e, 'crouch'); e.run = Math.atan2(e.x - P.x, e.z - P.z) + rr(-.5, .5); if (e.sp === 'deer') this.call('snort', e); if (e.sp === 'bear') this.call('huff', e); };
    switch (e.st) {
      case 'feed': // head down, small steps between mouthfuls
        neck = S.head + .10 * Math.sin(this.t * 1.7 + e.ph); head = .35 + .06 * Math.sin(this.t * 7 + e.ph) * (Math.sin(this.t * .9 + e.ph) > 0); if (e.creek && e.t > e.dur * .5) { this.set(e, 'tocreek'); break; }
        if (e.t > e.dur) { this.set(e, 'go'); e.dur = rr(3, 8); for (let i = 0; i < 8; i++) { const a = e.yaw + rr(-1.4, 1.4) * (1 + i * .3), d = rr(4, 13); e.tx = e.x + Math.sin(a) * d; e.tz = e.z + Math.cos(a) * d; if (this.ok(e.tx, e.tz, e)) break; } } if (e.near < see) { this.set(e, 'alert'); e.dur = rr(1.6, 3.4); } break;
      case 'go': { const d = Math.hypot(e.tx - e.x, e.tz - e.z); want = S.walk; neck = S.head * .28; e.yaw = turn(e.yaw, face(e, e.tx, e.tz), 1.6 * dt); if (e.lure) { e.dur = 99; if (d < 24) { e.lure = 0; this.set(e, 'alert'); e.dur = rr(6, 11); break; } } else if (d < .7 || e.t > e.dur * 2) { this.set(e, 'feed'); e.dur = rr(4, 12); } if (e.near < see * (e.lure ? .55 : 1)) { this.set(e, 'alert'); e.dur = rr(1.6, 3.4); } break; }
      case 'alert': // freeze, head up, ears on you; then either settle or go
        neck = -.12; head = -.05; look = 1; tail = Math.sin(this.t * 9) > .7 ? .5 : 0; if (e.near < flee || (e.near < flee * 1.6 && P.v > 4)) { spook(); break; } if (e.t > e.dur + (e.near < see * .8 ? 4 : 0)) { if (e.near < see * .7 && R() < .6) { this.set(e, 'go'); const a = Math.atan2(e.x - P.x, e.z - P.z); e.tx = e.x + Math.sin(a) * 14; e.tz = e.z + Math.cos(a) * 14; e.dur = 9; e.near = 99; } else { this.set(e, 'feed'); e.dur = rr(5, 10); e.calm = 1; } } break;
      case 'crouch': // gather the legs under before the first leap
        crouch = sm(0, .16, e.t); neck = .15; e.yaw = turn(e.yaw, e.run, 9 * dt); if (e.t > .24) { this.set(e, 'flee'); e.dur = rr(4.5, 8); this.fx.thump(e.near); } break;
      case 'flee': {
        want = S.run; neck = S.stot ? -.05 : .2; tail = S.stot ? -1.1 : 0; if ((e.k = (e.k || 0) - dt) < 0) { e.k = .28; let bst = e.run, bs = -9; for (const o of [0, .4, -.4, .9, -.9, 1.6, -1.6]) { const a = e.run + o, s = (this.ok(e.x + Math.sin(a) * 5, e.z + Math.cos(a) * 5, e) ? 2 : 0) + (this.ok(e.x + Math.sin(a) * 11, e.z + Math.cos(a) * 11, e) ? 1 : 0) - Math.abs(o) * .4; if (s > bs) { bs = s; bst = a; } } e.run = bst; }
        e.yaw = turn(e.yaw, e.run, 3.4 * dt); if (e.t > e.dur && e.near > flee * 1.7) { this.set(e, 'slow'); } break; }
      case 'slow': want = S.walk * 1.8 * (1 - sm(.4, 1.6, e.t)); neck = -.05; if (e.t > 1.6) { this.set(e, 'back'); e.dur = rr(1.8, 3.2); } break; // pull up...
      case 'back': look = 1; neck = -.12; if (e.near < flee) { spook(); break; } if (e.t > e.dur) { this.set(e, 'go'); e.tx = e.x + Math.sin(e.run) * 12; e.tz = e.z + Math.cos(e.run) * 12; e.dur = 8; } break; // ...and look back
      // black bears at a salmon creek
      case 'tocreek': { const g = { ...this.at(e.x, e.z) }; if (g.wd > 14 || !g.sr) { e.creek = 0; this.set(e, 'feed'); break; } if (e.near < flee) { spook(); break; } if (g.wd < -.35) { this.set(e, 'watch'); e.dur = rr(2.5, 6); break; } let bx = 0, bd = 9e9; for (let a = 0; a < 6.28; a += .52) { const d = this.at(e.x + Math.sin(a) * 1.5, e.z + Math.cos(a) * 1.5).wd; if (d < bd) { bd = d; bx = a; } } e.yaw = turn(e.yaw, bx, 1.8 * dt); want = S.walk; neck = .35; if (e.t > 25) { e.creek = 0; this.set(e, 'feed'); } break; }
      case 'watch': neck = .62 + .04 * Math.sin(this.t * 2); head = .3; look = .0; if (e.t < 1) { const g = this.at(e.x, e.z); if (g.sx !== undefined) e.yaw = turn(e.yaw, Math.atan2(-g.sx, -g.sz), 1.5 * dt); } if (e.near < flee) { spook(); break; } if (e.t > e.dur) this.set(e, 'ready'); break;
      case 'ready': crouch = sm(0, .5, e.t); neck = .75; head = .1; if (e.t > .65) { this.set(e, 'pounce'); } break;
      case 'pounce': { const k = clamp(e.t / .32, 0, 1); hop = Math.sin(k * Math.PI) * .32; want = 3.4 * (1 - sm(.24, .4, e.t)); neck = .75 + .5 * k; if (k >= 1 && !e.k) { e.k = 1; const w = this.at(e.x, e.z), x = e.x + Math.sin(e.yaw) * .9, z = e.z + Math.cos(e.yaw) * .9, y = w.wd < 0 ? w.wy : w.h; this.fx.splash(x, y, z, 30, 1.7); this.ring(x, y, z, 3.4, 2.4); this.ring(x, y, z, 2, 1.6); this.call('splash', e, 1.4); if (R() < .6 && !e.fish) { e.fish = this.body('pink'); e.carry = [0, -.06, .30]; e.side = Math.PI / 2; e.flop = 3; e.grip = 'head'; } } if (e.t > .8) { this.set(e, e.fish ? 'eat' : 'watch'); e.dur = rr(3, 7); } break; }
      case 'eat': neck = e.t < 1.2 ? .1 - .25 * sm(0, .5, e.t) : .9; head = .12 * Math.sin(this.t * 5); e.flop = Math.max(0, 3 - e.t * 1.1); if (e.t > 9) { this.shed(e.fish); e.fish = null; this.set(e, 'watch'); e.dur = rr(4, 9); } else if (e.near < flee) { this.shed(e.fish); e.fish = null; spook(); } break;
    }
    e.v = damp(e.v, want, e.st === 'flee' ? 9 : 4, dt); let nx = e.x + Math.sin(e.yaw) * e.v * dt, nz = e.z + Math.cos(e.yaw) * e.v * dt;
    if (e.near < 40) for (const q of this.forest.solid) { const dx = nx - q[0], dz = nz - q[1], d = Math.hypot(dx, dz), r = q[2] + .35; if (d < r && d > .001) { nx = q[0] + dx / d * r; nz = q[1] + dz / d * r; } }
    const g = this.at(nx, nz); if (want && g.sd < .4 && e.sp !== 'otter') { e.run = e.yaw = e.yaw + Math.PI * .6; e.tx = e.x; e.tz = e.z; } else { e.x = nx; e.z = nz; } if (e.sp === 'otter' && g.sd < -1.2) { e.y = damp(e.y, g.lvl - .28, 5, dt); if (R() < dt * 1.5) this.ring(e.x, g.lvl, e.z, .9, 1.4); }
    else { const L = .45 * e.size, s = Math.sin(e.yaw), c = Math.cos(e.yaw), h = this.at(e.x, e.z).h, f = this.at(e.x + s * L, e.z + c * L).h, k = this.at(e.x - s * L, e.z - c * L).h; const w = this.at(e.x, e.z), fl = w.wd < 0 ? w.wy - S.legs * 1.05 : -1e9; e.y = damp(e.y, Math.max(h, (f + k) / 2, fl), 14, dt); e.pitch = damp(e.pitch, -Math.atan2(f - k, 2 * L) * .8, 7, dt); }
    // legs: a walk moves one foot at a time, a run gathers and stretches
    const run = sm(S.walk * 1.6, S.run * .7, e.v), str = S.stride * (1 + run * (S.stot ? 2.2 : 1.6)), old = e.ph; e.ph += e.v * dt / str * TAU; const amp = clamp(e.v / S.walk, 0, 1) * (.42 + .38 * run), gait = S.lope ? 1 : run, bob = Math.sin(e.ph) * run;
    for (const [u, l, ph, fr] of [['fuL', 'flL', 0, 1], ['fuR', 'flR', Math.PI, 1], ['huL', 'hlL', 1.4, 0], ['huR', 'hlR', 1.4 + Math.PI, 0]]) { const q = e.ph + ph * (1 - gait) + gait * (fr ? 0 : S.stot ? .5 : 2.6) + (fr && u === 'fuR' || u === 'huR' ? .35 * gait : 0), sw = Math.sin(q), li = Math.max(0, Math.cos(q)); b[u].rotation.x = -sw * amp - crouch * (fr ? .5 : -.6); b[l].rotation.x = (fr ? 1 : -1) * li * amp * 1.5 + crouch * (fr ? 1 : -1.1); }
    if (run > .5 && Math.floor(old / TAU) !== Math.floor(e.ph / TAU)) { this.fx.thump(e.near); if (e.near < 60) this.fx.puff(e.x, e.y + .05, e.z, 0, .25, 0, .1, .22, 0, .7); }
    const lift = S.stot ? Math.max(0, Math.sin(e.ph * .5 * 2 + 1.2)) * .42 * run : Math.max(0, bob) * .14; e.lift = damp(e.lift || 0, lift + hop, 30, dt); b.body.position.y = b.body.userData.p.y + e.lift - crouch * S.legs * .28 + Math.abs(Math.sin(e.ph)) * .012 * (1 - run); b.body.rotation.x = -bob * .16 + (S.lope ? Math.sin(e.ph) * .16 * clamp(e.v, 0, 1) : 0);
    e.nk = damp(e.nk || 0, neck, e.st === 'alert' || e.st === 'crouch' ? 11 : 3.2, dt); e.hd = damp(e.hd || 0, head, 5, dt); let lk = 0; if (look) { lk = clamp(((face(e, P.x, P.z) - e.yaw + Math.PI * 3) % TAU) - Math.PI, -1.35, 1.35); if (Math.abs(lk) > 1.3 && e.st === 'alert') e.yaw = turn(e.yaw, face(e, P.x, P.z), .8 * dt); } e.lk = damp(e.lk || 0, lk, 7, dt); b.neck.rotation.set(e.nk, e.lk * .5, 0); b.head.rotation.set(e.hd - e.nk * .25, e.lk * .5, 0); if (b.tail) { e.tl = damp(e.tl || 0, tail, 10, dt); b.tail.rotation.x = -e.tl; b.tail.rotation.z = Math.sin(this.t * 2.2 + e.seed * 9) * .12; }
  }
  // hit cleanly: a flinch, the legs go, and it settles on its side
  fall(e, dt, S) {
    const m = this.wear(e, e.mesh), b = m.b, t = e.t, a = sm(0, .16, t), k = sm(.2, .95, t), g = this.at(e.x, e.z).h, set = .05 * Math.exp(-Math.max(0, t - .95) * 5) * Math.sin(Math.max(0, t - .95) * 16); e.v = damp(e.v, 0, 6, dt); e.pitch = damp(e.pitch, 0, 5, dt); e.roll = e.side * (1.46 * k + set); e.y = g - .1 * a * (1 - k) + .15 * k * e.size; b.body.position.y = b.body.userData.p.y - .12 * a * (1 - k); b.body.rotation.x = 0; b.neck.rotation.set(-.25 * a * (1 - k) + .5 * k, 0, 0); b.head.rotation.set(.1 * k, 0, 0); for (const [u, l, f] of [['fuL', 'flL', 1], ['fuR', 'flR', 1], ['huL', 'hlL', -1], ['huR', 'hlR', -1]]) { b[u].rotation.x = f * (.5 * a - .75 * k); b[l].rotation.x = f * (-.6 * a + .5 * k); }
    if (t > .8 && !e.k) { e.k = 1; this.fx.thump(e.near); for (let i = 0; i < 9; i++) this.fx.puff(e.x + rr(-.6, .6), g + .08, e.z + rr(-.6, .6), rr(-.8, .8), rr(.2, .7), rr(-.8, .8), .1, .22, .1, 1); }
  }
  // birds in trees and in the air
  fly(e, dt, P) {
    const B = { eagle: { v: 11, flap: 2.7, amp: .62, soar: .8, wake: 34, stay: [25, 70], min: 14 }, raven: { v: 10, flap: 3.6, amp: .7, soar: .35, wake: 20, stay: [12, 40], min: 8 }, jay: { v: 7, flap: 8, amp: .9, soar: .15, wake: 9, stay: [5, 16], min: 4 }, sapsucker: { v: 7, flap: 9, amp: .9, soar: .4, wake: 8, stay: [14, 40], min: 6 }, gull: { v: 8.5, flap: 3.2, amp: .6, soar: .55, wake: 13, stay: [14, 50] }, heron: { v: 8, flap: 1.9, amp: .62, soar: .1, wake: 26, stay: [40, 120] } }[e.sp];
    if (e.st === 'new') { const g = this.W.stand(e.x, e.z); e.y = Math.max(g.y, e.sp === 'heron' ? g.y : g.water); this.set(e, 'perch'); }
    const sit = e.st === 'perch' || e.st === 'gather' || e.st === 'strike', m = this.wear(e, e.sp + (sit ? 'P' : 'F')), b = m.b;
    if (sit) {
      e.dur ||= rr(...B.stay); e.pitch = damp(e.pitch, e.sp === 'gull' ? .32 : 0, 6, dt); e.roll = damp(e.roll, 0, 6, dt); if ((e.hk = (e.hk || 0) - dt) < 0) { e.hk = rr(.5, 3); e.hy = e.near < B.wake * 2 ? clamp(((face(e, P.x, P.z) - e.yaw + Math.PI * 3) % TAU) - Math.PI, -1.4, 1.4) : rr(-1.2, 1.2); } let nk = 0, cr = 0;
      if (R() < dt * .035) this.call(e.sp, e, 1);
      if (e.st === 'perch' && (e.near < B.wake && Math.abs(e.y - P.y) < 30 || e.t > e.dur)) this.set(e, 'gather'); if (e.st === 'perch' && e.sp === 'heron' && R() < dt * .08) { this.set(e, 'strike'); }
      if (e.st === 'strike') { nk = e.t < 1.1 ? -.35 * sm(0, 1, e.t) : e.t < 1.3 ? 1.9 : 1.9 * (1 - sm(1.5, 2.3, e.t)); if (e.t > 1.2 && !e.k) { e.k = 1; const g = this.W.stand(e.x + Math.sin(e.yaw) * .7, e.z + Math.cos(e.yaw) * .7); if (g.water > -1e8) { this.fx.splash(e.x + Math.sin(e.yaw) * .7, g.water, e.z + Math.cos(e.yaw) * .7, 6, .5); this.ring(e.x + Math.sin(e.yaw) * .7, g.water, e.z + Math.cos(e.yaw) * .7, 1.1); } } if (e.t > 2.4) this.set(e, 'perch'); }
      if (e.st === 'gather') { cr = sm(0, .28, e.t); if (e.t > .38) { this.leave(e, B, P); return; } } // dip before the jump
      e.hq = damp(e.hq || 0, e.hy || 0, 12, dt); b.head.rotation.set(nk + cr * .4, e.hq, 0); m.scale.y = e.size; e.pitch += cr * .02; b.body.position.y = b.body.userData.p.y - cr * .05; if (e.sp === 'sapsucker') { const k = Math.sin(this.t * 1.3 + e.seed * 9) > .3; b.head.rotation.x = k ? Math.max(0, Math.sin(this.t * 34)) * .5 : 0; } return;
    }
    // flight: steer toward the goal, bank into turns, flap or glide
    const G = e.goal, d = Math.hypot(G[0] - e.x, G[2] - e.z); let sp = B.v, flap = Math.sin(this.t * .7 + e.seed * 20) > B.soar * 2 - 1 || e.t < 2.2 ? 1 : 0, vy = clamp((G[1] - e.y) * 1.2, -4, 2.6);
    if (e.st === 'soar') { e.ang += dt * B.v / e.rad * e.dir; G[0] = e.cx + Math.sin(e.ang) * e.rad; G[2] = e.cz + Math.cos(e.ang) * e.rad; if (e.t > e.dur) { const w = e.sp === 'eagle' && !e.fish && R() < .7 && this.water(e); if (w) { this.set(e, 'aim'); e.goal = w; } else this.home(e, B); } if (R() < dt * .03) this.call(e.sp, e, 1.2); }
    if (e.st === 'aim') { sp = 9; flap = 0; vy = .2; if (e.t > 1.1) this.set(e, 'stoop'); } // hang and tilt
    if (e.st === 'stoop') { sp = 17; flap = 0; const tt = Math.max(.12, d / sp); vy = (G[1] + .25 - e.y) / tt; if (d < 1.6 || e.t > 9) { this.fx.splash(e.x, G[1], e.z, 26, 1.5); this.ring(e.x, G[1], e.z, 3.6, 2.8); this.ring(e.x, G[1], e.z, 2.1, 1.9); this.call('splash', e, 1.2); if (R() < .75) { e.fish = this.body('pink'); e.carry = [0, -.24, -.02]; e.grip = 'body'; e.side = 0; e.flop = 1; } this.home(e, B); e.t = 0; return; } }
    if (e.st === 'land') { if (d < 10) sp = clamp(d * .9, 1.4, B.v); if (d < 14) { flap = d < 6 ? 1 : 0; vy = (G[1] - e.y) / Math.max(.3, d / sp); } if (d < .5 || e.t > 60) { e.x = G[0]; e.y = G[1]; e.z = G[2]; if (e.fish) { this.shed(e.fish); e.fish = null; } this.set(e, 'perch'); e.dur = rr(...B.stay); e.v = 0; if (R() < .4) this.call(e.sp, e); return; } }
    const lo = this.W.ready(e.x, e.z, 2) ? this.W.stand(e.x, e.z) : null; if (lo && e.st !== 'stoop' && d > 12) { const fl = Math.max(lo.y, lo.water) + this.W.canopy(e.x, e.z) * 1.1 + 2.5; if (e.y < fl) vy = 3.4; }
    const want = face(e, G[0], G[2]), oy = e.yaw; e.yaw = turn(e.yaw, want, (d < 14 ? 3.4 : 1.1) * dt); const tr = (e.yaw - oy) / Math.max(dt, .001); e.v = damp(e.v || 2, sp, 1.8, dt); e.vy = damp(e.vy || 0, vy, 2.4, dt); e.x += Math.sin(e.yaw) * e.v * dt; e.z += Math.cos(e.yaw) * e.v * dt; e.y += e.vy * dt;
    e.roll = damp(e.roll, clamp(-tr * .8, -.9, .9), 3, dt); e.pitch = damp(e.pitch, clamp(-e.vy / Math.max(4, e.v) * .8, -.6, 1.1) - (e.st === 'land' && d < 6 ? .5 : 0), 4, dt); e.fl = damp(e.fl || 1, flap, 3, dt); e.wp = (e.wp || 0) + dt * TAU * B.flap * (e.vy > 1 ? 1.15 : 1); const f = Math.sin(e.wp) * B.amp * e.fl, f2 = Math.sin(e.wp - .9) * B.amp * .75 * e.fl, tuck = e.st === 'stoop' ? .75 * sm(0, .4, e.t) : 0, dih = e.sp === 'eagle' ? .02 : .12;
    for (const [w, v2, s] of [['waL', 'wbL', 1], ['waR', 'wbR', -1]]) { b[w].rotation.set(0, s * tuck * .8, s * (f + dih)); b[v2].rotation.set(0, s * tuck * 1.2, s * (f2 - dih * .4)); } b.tail.rotation.set(e.st === 'land' && d < 6 ? .5 : 0, 0, clamp(tr, -.4, .4)); b.head.rotation.x = e.sp === 'eagle' && e.st === 'soar' ? .35 : 0; if (e.t > 90) this.drop(e);
  }
  leave(e, B, P) {
    this.wear(e, e.sp + 'F'); e.v = 2.5; e.vy = 2.2; e.wp = 1.2; e.fl = 1; e.yaw = e.near < B.wake * 1.5 ? Math.atan2(e.x - P.x, e.z - P.z) : e.yaw; if (e.near < 60) this.call(e.sp, e, 1.3); if (e.near < 25) this.fx.whoosh(e.near);
    if (e.sp === 'eagle' || (e.sp === 'gull' && R() < .7) || (e.sp === 'raven' && R() < .4)) { this.set(e, 'soar'); e.rad = rr(26, 60); e.dir = R() < .5 ? 1 : -1; e.cx = e.x + Math.sin(e.yaw) * e.rad; e.cz = e.z + Math.cos(e.yaw) * e.rad; e.ang = Math.atan2(e.x - e.cx, e.z - e.cz); e.goal = [e.x, e.y + (e.sp === 'gull' ? rr(6, 16) : rr(14, 40)), e.z]; e.dur = rr(16, 38); } else this.home(e, B);
  }
  home(e, B) {
    this.set(e, 'land'); let p = null; if (e.sp === 'gull' || e.sp === 'heron') { for (let i = 0; i < 60 && !p; i++) { const a = R() * TAU, d = rr(35, 170), x = e.x + Math.sin(a) * d, z = e.z + Math.cos(a) * d; if (!this.W.ready(x, z)) continue; const g = this.W.stand(x, z); if (g.sd < (e.sp === 'gull' ? 7 : 1.8) && g.depth < .3 && Math.hypot(x - this.P.x, z - this.P.z) > 40) p = [x, g.y, z]; } } else p = this.perch(e.x, e.z, e.sp === 'jay' ? 55 : 130, B.min, this.P);
    if (p) e.goal = p; else { const a = e.yaw + rr(-.6, .6); e.goal = [e.x + Math.sin(a) * 700, e.y + 30, e.z + Math.cos(a) * 700]; }
  }
  water(e) { for (let i = 0; i < 26; i++) { const a = R() * TAU, d = rr(25, 110), x = e.x + Math.sin(a) * d, z = e.z + Math.cos(a) * d; if (!this.W.ready(x, z)) continue; const g = this.at(x, z); if (g.sd < -9) return [x, g.lvl, z]; } return null; }
  // ---------- on and under the water
  swimTo(e, dt, sp, tr = .7) { if ((e.wt = (e.wt || 0) - dt) < 0) { e.wt = rr(3, 9); e.wy = e.yaw + rr(-1.2, 1.2); } const a = this.at(e.x + Math.sin(e.yaw) * 6, e.z + Math.cos(e.yaw) * 6); if (a.sd > -2.5) { e.wy = e.yaw + 2.4; e.wt = 2.5; } e.yaw = turn(e.yaw, e.wy, tr * dt); e.x += Math.sin(e.yaw) * sp * dt; e.z += Math.cos(e.yaw) * sp * dt; const g = this.at(e.x, e.z); e.lv = g.lvl === g.lvl ? g.lvl : e.lv || 0; e.dep = e.lv - g.h; if (g.sd > .5) { if ((e.beach = (e.beach || 0) + dt) > 3) this.drop(e); } else e.beach = 0; }
  loon(e, dt, P) {
    const m = this.wear(e, 'loonP'); if (e.st === 'new') { this.set(e, 'float'); e.dur = rr(12, 30); } const f = e.near < 26 ? .9 : .28; this.swimTo(e, dt, e.st === 'under' ? 1.6 : f); let dy = Math.sin(this.t * 1.4 + e.ph) * .015, p = 0; e.hide = false; if (e.dead) return;
    if (e.st === 'float') { m.b.head.rotation.y = Math.sin(this.t * .5 + e.ph) * .7; if (R() < dt * .025) this.call('loon', e, 1.8); if (e.t > e.dur || e.near < 11) this.set(e, 'duck'); if (R() < dt * .5) this.ring(e.x, e.lv, e.z, .8, 1.8); }
    if (e.st === 'duck') { const k = e.t; p = -.25 * sm(0, .25, k) * (1 - sm(.25, .4, k)) + 1.2 * sm(.28, .7, k); dy += .06 * sm(0, .3, k) - .5 * sm(.45, 1, k); if (k > .5 && !e.k) { e.k = 1; this.ring(e.x, e.lv, e.z, 1.6, 2.4); this.fx.splash(e.x, e.lv, e.z, 4, .4); } if (k > 1) { this.set(e, 'under'); e.dur = rr(9, 20); } }
    if (e.st === 'under') { e.hide = true; if (e.t > e.dur) { this.set(e, 'float'); e.dur = rr(14, 40); this.ring(e.x, e.lv, e.z, 1.4, 2.2); } } else if (e.st === 'float' && e.t < .6 && e.k !== undefined) dy -= .3 * (1 - sm(0, .6, e.t)); e.y = e.lv - .035 + dy; e.pitch = damp(e.pitch, p, 14, dt);
  }
  beaver(e, dt, P) {
    const m = this.wear(e, 'beaver'); if (e.st === 'new') this.set(e, 'swim'); e.hide = false; this.swimTo(e, dt, e.st === 'swim' ? .7 : 1.2); if (e.dead) return; e.y = e.lv - .27; m.b.tail.rotation.y = Math.sin(this.t * 3) * .2; if (e.st === 'swim') { e.pitch = -.06; if (R() < dt * 1.6) this.ring(e.x - Math.sin(e.yaw) * .4, e.lv, e.z - Math.cos(e.yaw) * .4, 1.3, 2); if (e.near < 20) this.set(e, 'slap'); }
    if (e.st === 'slap') { m.b.tail.rotation.x = e.t < .3 ? 1.1 * sm(0, .3, e.t) : 1.1 - 1.6 * sm(.3, .38, e.t); e.pitch = .5 * sm(.3, .7, e.t); e.y -= .5 * sm(.4, 1, e.t); if (e.t > .37 && !e.k) { e.k = 1; const x = e.x - Math.sin(e.yaw) * .5, z = e.z - Math.cos(e.yaw) * .5; this.fx.splash(x, e.lv, z, 22, 1.3); this.ring(x, e.lv, z, 3, 2.4); this.call('slap', e, 2); } if (e.t > 1) { this.set(e, 'under'); e.dur = rr(14, 26); } } if (e.st === 'under') { e.hide = true; if (e.t > e.dur) this.set(e, 'swim'); }
  }
  seal(e, dt, P) {
    const m = this.wear(e, 'seal'); if (e.st === 'new') { this.set(e, 'up'); e.dur = rr(8, 20); } this.swimTo(e, dt, e.st === 'under' ? 1.4 : .1); if (e.dead) return; e.hide = false; const k = e.st === 'up' ? sm(0, 1.6, e.t) : e.st === 'sink' ? 1 - sm(.3, 1.5, e.t) : 0; e.pitch = -1.0; e.y = e.lv - .88 + .30 * k + Math.sin(this.t * 1.6 + e.ph) * .02 + (e.st === 'sink' ? .05 * Math.sin(clamp(e.t / .4, 0, 1) * Math.PI) : 0) - .35 * (1 - k); m.b.head.rotation.x = .85; m.b.neck.rotation.x = .25; if (e.st === 'up') { e.yaw = turn(e.yaw, face(e, P.x, P.z), .5 * dt); m.b.head.rotation.y = Math.sin(this.t * .4 + e.ph) * .5; if (e.t > .3 && !e.k) { e.k = 1; this.ring(e.x, e.lv, e.z, 1.7, 2.6); } if (e.t > e.dur || e.near < 14) this.set(e, 'sink'); } if (e.st === 'sink' && e.t > 1.5) { this.ring(e.x, e.lv, e.z, 1.3, 2); this.set(e, 'under'); e.dur = rr(8, 26); } if (e.st === 'under') { e.hide = true; if (e.t > e.dur) { this.set(e, 'up'); e.dur = rr(8, 22); } }
  }
  sotter(e, dt, P) {
    const m = this.wear(e, 'sotter'), b = m.b; if (e.st === 'new') this.set(e, 'rest'); this.swimTo(e, dt, e.st === 'away' ? .9 : .06, .2); if (e.dead) return; e.y = e.lv - .035 + Math.sin(this.t * 1.1 + e.x * .4) * .035; e.pitch = Math.sin(this.t * .9 + e.z * .4) * .05; const r = (this.t * .5 + e.seed * 40) % 40; e.roll = r < 2.2 ? sm(0, 2.2, r) * TAU : Math.sin(this.t * .7 + e.ph) * .07; if (r > 1 && r < 1.05) this.ring(e.x, e.lv, e.z, 1.5, 2); // now and then a full roll to rinse the fur
    const rub = Math.sin(this.t * .23 + e.ph) > 0 ? 1 : 0; for (const [n, s] of [['armL', 1], ['armR', -1]]) { b[n].rotation.x = Math.sin(this.t * 7 + s) * .35 * rub; b[n].rotation.z = s * .2 * rub; } b.head.rotation.set(e.near < 40 ? -.35 : 0, Math.sin(this.t * .5 + e.ph) * .5, 0); b.tail.rotation.x = Math.sin(this.t * 1.3 + e.ph) * .12; if (e.near < 24 && e.st === 'rest') this.set(e, 'away'); if (e.st === 'away') { e.wy = Math.atan2(e.x - P.x, e.z - P.z); if (R() < dt * 2) this.ring(e.x, e.lv, e.z, 1.2, 1.8); if (e.near > 42) this.set(e, 'rest'); }
  }
  // a surfacing: blow, roll of the back, and on the last one the flukes
  whale(e, dt, S) {
    const m = this.wear(e, S.n), b = m.b; if (e.st === 'new') { this.set(e, 'down'); e.dur = rr(2, 9) + (e.lag || 0); e.left = S.blows; } this.swimTo(e, dt, S.v, .12); if (e.dead || e.dep < 4 && (e.wy = e.yaw + 2)) { if (e.dead) return; } e.hide = e.st === 'down'; if (e.st === 'down') { e.y = e.lv - 12; if (e.t > e.dur) this.set(e, 'rise'); return; }
    const D = S.time, k = e.t / D, last = e.left <= 1 && S.fluke, arc = Math.sin(clamp(k, 0, 1) * Math.PI); e.y = e.lv - S.deep + S.up * arc; e.pitch = -.30 * Math.cos(clamp(k, 0, 1) * Math.PI) * (last ? 1.6 : 1); b.mid.rotation.x = -.12 * Math.cos(k * 3.1) + (last ? .25 : 0) * sm(.5, 1, k);
    if (k > S.puff && !e.k) { e.k = 1; const x = e.x + Math.sin(e.yaw) * S.nose, z = e.z + Math.cos(e.yaw) * S.nose, n = S.n === 'humpback' ? 34 : 16; for (let i = 0; i < n; i++) this.fx.puff(x + rr(-.2, .2), e.lv + .7, z + rr(-.2, .2), rr(-.5, .5), rr(2.4, 6.4) * S.h, rr(-.5, .5), rr(.25, .5) * S.h, .34, .9, rr(1.4, 2.6), 1); this.ring(x, e.lv, z, S.r, 3.4); this.call('blow', e, S.n === 'humpback' ? 5 : 3); }
    if (last && k > .62) { const q = sm(.62, 1.1, k); e.pitch = .48 + .75 * q; e.y = e.lv - S.deep + S.up * .55 + 1.2 * Math.sin(q * Math.PI * .5) - 6.5 * sm(1.25, 1.9, k); b.tail.rotation.x = -.5 * q + 1.1 * sm(1, 1.6, k); if (k > 1.5 && e.k < 2) { e.k = 2; const x = e.x - Math.sin(e.yaw) * 2, z = e.z - Math.cos(e.yaw) * 2; this.fx.splash(x, e.lv, z, 34, 2.4); this.ring(x, e.lv, z, S.r * 1.8, 4.5); this.ring(x, e.lv, z, S.r, 3); } } else b.tail.rotation.x = .1 * Math.sin(this.t * 1.3);
    if (k > (last ? 1.95 : 1)) { this.set(e, 'down'); e.left--; if (e.left <= 0) { e.left = S.blows + (R() * 2 | 0); e.dur = rr(...S.dive); } else e.dur = rr(...S.gap); }
  }
  humpback(e, dt) { this.whale(e, dt, { n: 'humpback', v: 1.5, blows: 3, time: 5.2, deep: 2.6, up: 2.1, puff: .3, nose: 3, h: 1, r: 7, fluke: 1, gap: [6, 12], dive: [45, 110] }); }
  orca(e, dt) { this.whale(e, dt, { n: 'orca', v: 2.8, blows: 4, time: 3, deep: 1.9, up: 1.6, puff: .32, nose: 1.8, h: .55, r: 3.5, gap: [4, 8], dive: [25, 60] }); }
  // pink salmon holding in the current, nosing upstream
  pink(e, dt, P) {
    const m = this.wear(e, e.kind ||= 'pink'); if (e.st === 'new') { m.material = this.mat(e.kind, 1); m.renderOrder = 4; // seen through the water
      e.size = rr(.85, 1.12); this.set(e, 'hold'); e.v = 0; } if (e.near < 4 && e.st === 'hold' && P.mode !== 'fly') { this.set(e, 'dart'); e.yaw = e.home + rr(-.3, .3) + (R() < .4 ? Math.PI : 0); } if (e.st === 'dart') { e.v = damp(e.v, 3.4 * (1 - sm(.3, 1.1, e.t)), 9, dt); if (e.t > 1.2) this.set(e, 'hold'); } else { e.v = damp(e.v, Math.sin(this.t * .6 + e.ph) * .22, 2, dt); e.yaw = turn(e.yaw, e.home + Math.sin(this.t * .8 + e.ph) * .15, 1.4 * dt); }
    const nx = e.x + Math.sin(e.yaw) * e.v * dt, nz = e.z + Math.cos(e.yaw) * e.v * dt, g = this.at(nx, nz); if (g.wd < -.4 && g.sd > -20) { e.x = nx; e.z = nz; } else e.yaw = e.home + rr(-.5, .5); const q = this.at(e.x, e.z); if (q.wd > 0) return this.drop(e); e.y = damp(e.y || q.wy - .2, Math.max(q.h + .07, q.wy - .1 - e.seed * .14), 5, dt); const w = 4 + Math.abs(e.v) * 6; e.wp = (e.wp || e.ph) + dt * w; m.b.mid.rotation.y = Math.sin(e.wp) * .16; m.b.tail.rotation.y = Math.sin(e.wp - 1) * .38; m.b.body.rotation.y = -Math.sin(e.wp) * .05; if (q.wy - e.y < .16 && R() < dt * .12) { this.ring(e.x, q.wy, e.z, .7, 1.2); this.fx.splash(e.x, q.wy, e.z, 5, .5); this.call('plip', e, .7); }
  }
  slug(e, dt) { const m = this.wear(e, 'slug'); if (e.st === 'new') { this.set(e, 'go'); e.size = rr(.8, 1.35); } e.yaw += Math.sin(this.t * .1 + e.ph) * .05 * dt; e.x += Math.sin(e.yaw) * .003 * dt; e.z += Math.cos(e.yaw) * .003 * dt; e.y = this.at(e.x, e.z).h - .002; m.scale.z = 1 + .04 * Math.sin(this.t * 1.2); m.b.head.rotation.y = Math.sin(this.t * .4 + e.ph) * .4; }
  // pinks jump in the bays as they wait to run up the creeks
  // a shot: everything nearby leaves in a hurry
  scare(x, z, r) { for (const e of this.list) { const d = Math.hypot(e.x - x, e.z - z); if (d > r || e.st === 'fall') continue; if (LEGS[e.sp] && !['crouch', 'flee'].includes(e.st)) { this.set(e, 'crouch'); e.t = -.02 - R() * .25; e.run = Math.atan2(e.x - x, e.z - z) + rr(-.4, .4); e.lure = 0; } else if (e.st === 'perch') e.dur = Math.min(e.dur ?? 0, e.t + R() * .8); } }
  leap(P) { if (this.lp || pinksOf(P.cal) < .3) return; for (let i = 0; i < 14; i++) { const a = R() * TAU, d = rr(14, 95), x = P.x + Math.sin(a) * d, z = P.z + Math.cos(a) * d; if (!this.W.ready(x, z)) continue; const g = this.at(x, z); if (g.sd < -3 && g.lvl < 1 && g.sd > -70) { this.lp = { x, z, y: g.lvl, yaw: R() * TAU, t: 0, m: this.body('pink'), n: 0 }; this.ring(x, g.lvl, z, .8, 1); return; } } }
  leaping(dt) { const l = this.lp, m = l.m; l.t += dt; const k = (l.t - .45) / .75, x = l.x + Math.sin(l.yaw) * 1.6 * clamp(k, 0, 1), z = l.z + Math.cos(l.yaw) * 1.6 * clamp(k, 0, 1); m.visible = k > 0 && k < 1; m.scale.setScalar(1.1); m.position.set(x - this.org.x, l.y - .15 + 3 * k * (1 - k) * .95, z - this.org.z); m.rotation.set(-1.1 + 2.2 * k, l.yaw, .9 * k); m.b.tail.rotation.y = Math.sin(l.t * 30) * .5; m.b.mid.rotation.y = Math.sin(l.t * 30) * .25; if (k > 0 && !l.n) { l.n = 1; this.fx.splash(x, l.y, z, 8, .8); } if (k >= 1) { this.fx.splash(x, l.y, z, 20, 1.2); this.ring(x, l.y, z, 2.6, 2.6); this.ring(x, l.y, z, 1.5, 1.8); this.call('plip', { x, y: l.y, z }, 1.6); this.shed(m); this.lp = null; } }
}
const v = new THREE.Vector3();
