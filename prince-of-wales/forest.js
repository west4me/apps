// Trees and undergrowth. Near trees are full models; past that, each tree is a card
// photographed from the same model at load time, so the forest keeps its shape into the distance.
import * as THREE from './three.module.min.js';
import { U, patch, FOG, seeThrough, BRUSH, barkMat, rockMat, logMat } from './gfx.js?v=12';
const rngOf = s => () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const CELLUV = k => [(k % 4) / 4, k < 4 ? .5 : 0];     // cell of trees.webp: 0 hemlock 1 spruce 2 redcedar 3 yellow-cedar 4 pine 5 mountain hemlock 6 alder 7 lichen
const PLANTUV = k => [(k % 4) / 4, .75 - (k >> 2) * .25];
const sm = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
class Geo {
  constructor() { this.stems = []; this.p = []; this.n = []; this.u = []; this.c = []; this.bark = []; this.leaf = []; }
  v(x, y, z, nx, ny, nz, u, v, c) { this.p.push(x, y, z); this.n.push(nx, ny, nz); this.u.push(u, v); c.length ? this.c.push(...c) : this.c.push(c, c, c); return this.p.length / 3 - 1; }
  tube(pts, sides, layer = 0) {                          // pts: [x,y,z,r,shade]. layer: 0 furrowed bark, 1 stringy, 2 pale. Color carries shade, thickness and layer.
    let prev = -1, s = 0; const R = Math.max(...pts.map(q => q[3])), L = this.layer ?? layer; pts.forEach((q, i) => { const b = this.p.length / 3; if (i) s += Math.hypot(q[0] - pts[i - 1][0], q[1] - pts[i - 1][1], q[2] - pts[i - 1][2]); for (let k = 0; k <= sides; k++) { const a = k / sides * 6.2832, c = Math.cos(a), d = Math.sin(a), w = q[5] ? 1 + q[5] * Math.cos(a * 5) : 1; this.v(q[0] + c * q[3] * w, q[1], q[2] + d * q[3] * w, c, .1, d, k / sides, s, [q[4] ?? 1, R, L]); } if (prev >= 0) for (let k = 0; k < sides; k++) this.bark.push(prev + k, b + k, prev + k + 1, prev + k + 1, b + k, b + k + 1); prev = b; });
  }
  // one leafy limb: leaves the trunk at o along angle a, sags by droop, then lifts again at the tip by hook
  bough(o, a, L, w, up, droop, cell, ao, roll = 0, hook = 0) {
    const ca = Math.cos(a), sa = Math.sin(a), [cu, cv] = CELLUV(cell), seg = 3; let last = null; const cr = Math.cos(roll), sr = Math.sin(roll);
    for (let i = 0; i <= seg; i++) {
      const t = i / seg, r = L * t * (1 - .12 * droop * t), y = o[1] + L * (up * t - droop * t * t + hook * t * t * t), x = o[0] + ca * r, z = o[2] + sa * r, ww = w * .5, nx = ca * .5, nz = sa * .5, sh = ao * (.42 + .62 * t); const b = this.p.length / 3;
      for (const e of [-1, 1]) this.v(x - sa * ww * e * cr, y + ww * e * sr - ww * .16, z + ca * ww * e * cr, nx - sa * e * .3, .8, nz + ca * e * .3, cu + (.5 + e * .47) * .25, cv + (.02 + t * .96) * .5, sh);
      if (last !== null) this.leaf.push(last, last + 1, b, last + 1, b + 1, b); last = b;
    }
  }
  // foliage or lichen hanging straight down from a limb
  curtain(o, a, r0, r1, y, h, cell, c, flip) {
    const ca = Math.cos(a), sa = Math.sin(a), [cu, cv] = CELLUV(cell), b = this.p.length / 3; for (const [r, d, e] of [[r0, 0, 0], [r1, 0, 1], [r0, 1, 0], [r1, 1, 1]]) this.v(o[0] + ca * r, y - d * h - (r - r0) * .12, o[2] + sa * r, -sa * .6, .5, ca * .6, cu + (.06 + e * .88) * .25, cv + ((flip ? 1 - d : d) * .96 + .02) * .5, c * (1 - .25 * d)); this.leaf.push(b, b + 1, b + 2, b + 1, b + 3, b + 2);
  }
  done() {
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(this.u, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3));
    g.setIndex([...this.bark, ...this.leaf]); g.addGroup(0, this.bark.length, 0); g.addGroup(this.bark.length, this.leaf.length, 1); g.stems = this.stems; return g;
  }
}
// one unit tall; scaled to the measured canopy height when planted
function conifer(o) {
  const G = new Geo(), r = rngOf(o.seed), lean = (r() - .5) * .02, bend = o.bend || 0, nod = o.nod || 0, top = o.top || .985, sh = o.shade || 1, pts = [];
  // the trunk line: a slight sweep, crooked for bog pines, and a leader that nods over on hemlocks and yellow-cedar
  const at = t => { const q = sm(.93, 1, t); return [lean * t * t + bend * Math.sin(t * 5 + o.seed) * t + Math.sin(t * 9 + o.seed) * .0014 + q * nod, t * top - q * nod * .55, bend * Math.cos(t * 4.2 + o.seed) * t + Math.cos(t * 7 + o.seed) * .0014]; };
  for (let i = 0; i <= 11; i++) { const t = i < 3 ? i * .025 : .05 + (i - 2) / 9 * .95, p = at(t), fl = Math.exp(-t * 30) * o.flare; pts.push([...p, o.r * (1 - t * .95) * (1 + fl), sh * (.72 + .3 * t), o.flute ? o.flute * Math.exp(-t * 16) : 0]); }
  G.tube(pts, o.flute ? 13 : 9, o.bark ? 1 : 0); G.stems.push(pts);
  const stick = (t, a, L, w, up, c) => { const p = at(t); G.tube([[p[0], p[1], p[2], w, c], [p[0] + Math.cos(a) * L, p[1] + L * up, p[2] + Math.sin(a) * L, w * .3, c]], 3, 1); };
  if (o.snag) { for (let i = 0; i < 26; i++) stick(.3 + r() * .66, r() * 6.28, (.015 + .055 * r()) * (1.15 - i / 40), .0022, (r() - .4) * .8, sh); for (let i = 0; i < 5; i++) { const t = .35 + r() * .4, a = r() * 6.28; G.curtain(at(t), a, .006, .03, at(t)[1], .03 + r() * .03, 7, .85, 1); } return G.done(); }
  // bare spikes standing above a living redcedar crown
  for (let i = 0; i < (o.spikes || 0); i++) { const a = i * 2.3 + 1, p = at(.74 + i * .05), L = .03 + .02 * r(); G.tube([[p[0], p[1], p[2], .006, 1.5], [p[0] + Math.cos(a) * L, p[1] + .05, p[2] + Math.sin(a) * L, .005, 1.7], [p[0] + Math.cos(a) * L * 1.15, .97 + i * .022, p[2] + Math.sin(a) * L * 1.15, .0012, 1.8]], 4, 1); }
  for (let i = 0; i < (o.dead || 0); i++) stick(o.c0 * (.45 + .6 * r()), r() * 6.28, .02 + .045 * r(), .0016, -.15 - .3 * r(), .8);
  let ang = r() * 6; const N = o.n;
  for (let i = 0; i < N; i++) {
    const f = i / (N - 1), t = o.c0 + (1 - o.c0) * Math.pow(f, .92) * .985, prof = o.shape(f), k = f > .95 ? 3 : o.k;
    for (let q = 0; q < k; q++) {
      ang += 2.399 + r() * .5; const L = Math.max(.01, prof * (.62 + .56 * r())); if (r() < o.gap) continue; const p = at(Math.min(1, t + (r() - .5) * .014)), ao = (.6 + .42 * f) * (.84 + .32 * r()) * (o.lit || 1);
      G.bough(p, ang, L, Math.min(L * o.wide, o.mw || .11) * (.85 + .3 * r()), o.up * (.7 + .6 * r()) + f * (o.rise ?? .25), o.droop * (.75 + .5 * r()), o.cell, ao, (r() - .5) * 1.1, o.hook || 0);
      if (o.drape && r() < o.drape && f < .9) G.curtain(p, ang + (r() - .5) * .3, L * .25, L * .85, p[1] + L * (o.up * .5 - o.droop * .3), Math.min(.075, L * .8) * (.7 + .5 * r()), o.cell, ao * .9, 1);
      if (o.lichen && f < .55 && r() < o.lichen) G.curtain(p, ang, L * .15, L * .6, p[1] + L * (o.up * .35 - o.droop * .14), .02 + r() * .04, 7, .9, 1);
    }
  }
  { const p = at(1); if (nod) G.bough(at(.955), Math.atan2(0, nod), .035, .022, .35, 1.5, o.cell, 1.05); else if (!o.spikes) { G.bough([p[0], .95, p[2]], ang, .024, .016, 2, 0, o.cell, 1); G.bough([p[0], .95, p[2]], ang + 1.6, .024, .016, 2, 0, o.cell, 1); } }
  return G.done();
}
function redAlder() {                                    // pale trunk, clear of branches low down, an open rounded crown
  const G = new Geo(), r = rngOf(77);
  for (let s = 0; s < 2; s++) { const a = s * 3 + .4, lx = Math.cos(a) * .05, lz = Math.sin(a) * .05, hh = s ? .84 : .95, P = t => [lx * (s ? 1 : .3) * (.2 + t * 2.4 * t), t * hh, lz * (s ? 1 : .3) * (.2 + t * 2.4 * t)]; { const T = [0, .03, .25, .5, .75, 1].map((t, i) => [...P(t), .0115 * (1 - t * .88) * (i ? 1 : 1.5), 1.05 - t * .2]); G.tube(T, 9, 2); G.stems.push(T); }
    for (let i = 0; i < 21; i++) { const t = .36 + .62 * i / 21, a2 = i * 2.4 + r(), L = (.05 + .17 * Math.sin(Math.min(1, (1 - t) * 1.5 + .12) * 2.6)) * (.75 + .5 * r()), p = P(t), up = .35 + .5 * t, e = [p[0] + Math.cos(a2) * L, p[1] + L * up, p[2] + Math.sin(a2) * L]; G.tube([[...p, .0032, .9], [...e, .0009, .8]], 3, 2);
      for (let q = 0; q < 6; q++) { const f = .35 + .65 * r(), o = [p[0] + (e[0] - p[0]) * f, p[1] + (e[1] - p[1]) * f, p[2] + (e[2] - p[2]) * f], l = .075 * (.75 + .6 * r()); G.bough(o, a2 + (r() - .5) * 2.6, l, l * .9, .35 * r(), .45, 6, .62 + .5 * r(), (r() - .5) * 1.8); } } }
  return G.done();
}
function shorePine() {                                   // muskeg pine: grey crooked trunk, dead lower limbs, a ragged flat crown of needle tufts
  const G = new Geo(), r = rngOf(33), P = t => [.05 * Math.sin(t * 4.2) * t, t * .93, .045 * Math.cos(t * 3.3 + 1) * t];
  { const T = [0, .04, .2, .38, .56, .74, .9, 1].map((t, i) => [...P(t), .019 * (1 - t * .86) * (i ? 1 : 1.35), 1.25]); G.tube(T, 7, 0); G.stems.push(T); }
  for (let i = 0; i < 34; i++) {
    const t = .16 + .83 * Math.pow(i / 33, .8), a = i * 2.4 + r() * .8, p = P(t), dead = t < .42 && r() < .8, L = (dead ? .1 : .06 + .17 * Math.sin(Math.min(1, (1 - t) * 1.6 + .2) * 2.2)) * (.6 + .7 * r()), up = dead ? -.1 : .1 + .55 * t, e = [p[0] + Math.cos(a) * L, p[1] + L * up, p[2] + Math.sin(a) * L];
    G.tube([[...p, .0045, 1.1], [(p[0] + e[0]) / 2, (p[1] + e[1]) / 2 - L * .1, (p[2] + e[2]) / 2, .003, 1.2], [...e, .001, 1.2]], 3, 0); if (dead) continue;
    for (let q = 0; q < 5; q++) { const f = q ? .4 + .6 * r() : 1, l = .085 * (.75 + .6 * r()); G.bough([p[0] + (e[0] - p[0]) * f, p[1] + (e[1] - p[1]) * f - .012, p[2] + (e[2] - p[2]) * f], a + (r() - .5) * 2.4, l, l * .8, .5 + .8 * r(), .1, 4, (.62 + .4 * t) * (.8 + .4 * r()), (r() - .5) * 2); }
  }
  return G.done();
}
function sitkaAlder() {                                  // a thicket of arching stems, as wide as it is tall
  const G = new Geo(), r = rngOf(31);
  for (let s = 0; s < 8; s++) { const a = s * .785 + r() * .5, R = .28 + .2 * r(), H = .72 + .28 * r(), P = t => [Math.cos(a) * R * (.1 + t * (1.6 - .6 * t)), H * t * (1.35 - .35 * t), Math.sin(a) * R * (.1 + t * (1.6 - .6 * t))]; G.tube([0, .3, .65, 1].map(t => [...P(t), .013 * (1 - t * .8), .7]), 4, 2);
    for (let i = 0; i < 13; i++) { const t = .22 + .78 * r(), l = .2 * (.7 + .6 * r()); G.bough(P(t), a + (r() - .5) * 4, l, l * .95, .4 * r() + .1, .5, 6, (.45 + .6 * t) * (.8 + .35 * r()), (r() - .5) * 1.8); } }
  return G.done();
}
const old = f => (.035 + .10 * Math.pow(1 - f, .7)) * Math.min(1, .5 + f * 3.2), young = f => .012 + .165 * Math.pow(1 - f, .92);
const wob = (f, a, b) => 1 + a * Math.sin(f * 23 + b) * Math.sin(f * 11 + b * 2);
// The trees that make up this forest, from the Forest Service stand map
export const KINDS = [
  { name: 'western hemlock', g: () => conifer({ seed: 3, r: .0105, flare: .7, c0: .3, n: 50, k: 5, shape: f => old(f) * wob(f, .22, 1), wide: .82, up: .1, droop: .62, cell: 0, gap: .1, nod: .03, lichen: .16, dead: 10 }), tint: [.92, .96, .9] },
  { name: 'Sitka spruce', g: () => conifer({ seed: 8, r: .0125, flare: 1.1, c0: .33, n: 42, k: 5, shape: f => old(f) * 1.1 * wob(f, .28, 3), wide: .72, up: .2, droop: .42, cell: 1, gap: .16, hook: .12, drape: .22, lichen: .3, dead: 14 }), tint: [.94, .96, .9] },
  { name: 'western redcedar', g: () => conifer({ seed: 5, r: .0155, flare: 1.9, flute: .16, c0: .2, n: 46, k: 5, top: .93, shape: f => (.05 + .095 * Math.pow(1 - f, .6)) * Math.min(1, .55 + f * 3) * wob(f, .25, 2), wide: .85, up: -.06, droop: .72, hook: .5, cell: 2, gap: .12, bark: 1, spikes: 2, drape: .5, shade: 1.15, dead: 5 }), tint: [.78, .82, .82] },
  { name: 'yellow-cedar', g: () => conifer({ seed: 15, r: .0135, flare: 1, flute: .07, c0: .22, n: 40, k: 4, shape: f => (.03 + .085 * Math.pow(1 - f, .75)) * wob(f, .3, 4), wide: .7, up: .05, droop: .95, hook: .25, cell: 3, gap: .16, bark: 1, nod: .02, drape: .85, shade: 1.35, dead: 8 }), tint: [.95, .97, .95] },
  { name: 'mountain hemlock', g: () => conifer({ seed: 19, r: .0145, flare: .5, c0: .08, n: 50, k: 5, shape: f => (.025 + .11 * Math.pow(1 - f, .8)) * wob(f, .25, 5), wide: .95, up: .02, droop: .55, hook: .4, cell: 5, gap: .1, nod: .012 }), tint: [.9, .95, .95] },
  { name: 'shore pine', g: shorePine, tint: [.98, .98, .9] },
  { name: 'young hemlock', g: () => conifer({ seed: 21, r: .010, flare: .2, c0: .04, n: 38, k: 5, shape: f => young(f) * wob(f, .1, 1), wide: .8, up: .12, droop: .6, cell: 0, gap: .05, nod: .035 }), tint: [1, 1.05, .95] },
  { name: 'young spruce', g: () => conifer({ seed: 27, r: .011, flare: .2, c0: .03, n: 34, k: 5, shape: f => young(f) * 1.1, wide: .7, up: .38, droop: .3, cell: 1, gap: .05 }), tint: [1, 1.02, .94] },
  { name: 'young redcedar', g: () => conifer({ seed: 29, r: .012, flare: .5, c0: .02, n: 36, k: 5, shape: f => .012 + .15 * Math.pow(1 - f, .85), wide: .85, up: .1, droop: .8, hook: .5, cell: 2, gap: .06, bark: 1, nod: .02, drape: .3 }), tint: [.8, .86, .82] },
  { name: 'red alder', g: redAlder, tint: [.95, 1, .95], wide: 1.25 },
  { name: 'Sitka alder', g: sitkaAlder, tint: [.95, 1, .92], wide: 2.6 },
  { name: 'standing dead cedar', g: () => conifer({ seed: 11, r: .0125, flare: 1, flute: .1, snag: 1, bark: 1, shade: 1.9 }), tint: [.95, .95, .95] }
];
const KN = KINDS.length;
// what each plant does in fall: its colour, then how much it lets go (above 0 drops its leaves, below 0 dies back to the ground). Evergreens are left out.
const FALL = { 0: [.42, .29, .1, -1], 2: [.36, .125, .06, .85], 3: [.4, .28, .09, .88], 4: [.55, .42, .05, .95], 5: [.34, .25, .06, -1], 6: [.4, .085, .055, 0], 7: [.42, .23, .07, 0], 8: [.4, .19, .055, 0], 10: [.42, .34, .16, 0], 11: [.3, .2, .08, -1], 12: [.44, .1, .07, -.9], 13: [.46, .2, .06, .75], 14: [.4, .3, .07, -2], 15: [.46, .38, .1, .9] }, ALDER = [.3, .2, .075, .9];
const TURN = `uniform float uFall,uSnow,uFresh;uniform sampler2D uNoise;varying vec4 vF;varying float vS;
void turnLeaf(inout vec4 d,vec2 u){if(vF.r>0.){float c=smoothstep(.1+vS*.12,.42+vS*.12,uFall),l=dot(d.rgb,vec3(.3,.6,.1));vec4 tn=texture2D(uNoise,u*.37+vS*7.);vec3 fc=vF.rgb/dot(vF.rgb,vec3(.3,.6,.1));fc=mix(fc,vec3(1.35,.95,.4),(tn.g-.35)*.9+vS*.25);fc=mix(fc,vec3(.72,1.3,.3),uFresh);d.rgb=mix(d.rgb,fc*l*.86,c*clamp(.5+tn.b*.7,0.,.92));d.rgb*=1.-.3*smoothstep(.6,1.,uFall)*(1.-uFresh);d.rgb=mix(d.rgb,vec3(.72,1.3,.3)*l*.95,uFresh*(1.-c)*.45);if(vF.a>0.)d.a*=step(smoothstep(.45+vS*.12,.78+vS*.12,uFall)*vF.a,.12+texture2D(uNoise,u).r);}}`;
// a log's direction and its tilt to fit the slope travel in one number: direction plus ten for each step of tilt
export const lean = v => { const n = Math.floor(v / 10); return [v - n * 10, n ? (n - 40) * .02 : 0]; };
const VIEWS = 8, UNDER = 1.02;                            // each card covers half as much width as height
const fallAttr = (g, f) => { const n = g.attributes.position.count, a = new Float32Array(n * 4); if (f) for (let i = 0; i < n; i++) a.set(f, i * 4); g.setAttribute('aF', new THREE.BufferAttribute(a, 4)); };
export class Forest {
  constructor(renderer, scene, T, q) {
    this.scene = scene; this.q = q; this.geos = KINDS.map(k => k.g()); const wind = `float ph=dot(instanceMatrix[3].xz,vec2(.13,.17));float hh=position.y*instanceMatrix[1].y;transformed.xz+=vec2(sin(uTime*1.1+ph)+.5*sin(uTime*2.7+ph*3.),cos(uTime*.9+ph))*uWind*hh*hh*.00016/max(instanceMatrix[1].y,1.)*1.6;`;
    // the farther out from the trunk, the more a limb gives
    const push = `{float hs=instanceMatrix[1].y;vec3 pv=shove((modelMatrix*instanceMatrix*vec4(transformed,1.)).xyz,1.15);if(pv.y!=0.)transformed+=pv*mat3(instanceMatrix)/(hs*hs)*smoothstep(.02*hs+.05,.02*hs+.95,length(position.xz)*hs);}`;
    const tw = s => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uTime,uWind;' + BRUSH).replace('#include <begin_vertex>', '#include <begin_vertex>\n#ifdef USE_INSTANCING\n' + wind + push + '\n#endif'); };
    this.geos.forEach((g, i) => fallAttr(g, i === 9 || i === 10 ? ALDER : null));
    const soft = s => { tw(s); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aF;varying vec4 vF;varying float vS,vA;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvF=aF;vS=0.;vA=0.;\n#ifdef USE_INSTANCING\nvS=fract(dot(instanceMatrix[3].xz,vec2(.37,.71)));vA=instanceMatrix[3].y;\n#endif'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vA;uniform vec3 uSunCol;' + TURN).replace('#include <map_fragment>', '#include <map_fragment>\nturnLeaf(diffuseColor,vMapUv*3.);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.6,.64,.7),.6*smoothstep(uSnow-30.,uSnow+90.,vA));vec2 tx=vMapUv*vec2(2048.,1024.);float lod=max(0.,.5*log2(max(dot(dFdx(tx),dFdx(tx)),dot(dFdy(tx),dFdy(tx)))));diffuseColor.a*=1.+lod*.1;diffuseColor.rgb*=mix(.5,1.22,smoothstep(.015,.15,dot(diffuseColor.rgb,vec3(.3,.6,.1))));').replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\nreflectedLight.directDiffuse+=diffuseColor.rgb*vec3(1.05,1.2,.45)*uSunCol*.3*pow(max(dot(normalize(vFogW),uSun),0.),3.);').replace('#include <normal_fragment_begin>', 'vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;'); };
    this.bark = barkMat('\n#ifdef USE_INSTANCING\n' + wind + push + '\n#endif\n'); this.leaf = patch(new THREE.MeshLambertMaterial({ map: T.leaf, vertexColors: true, alphaTest: .42, side: THREE.DoubleSide }), s => { soft(s); seeThrough(s); }, 'leaf');
    this.depth = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: T.leaf, alphaTest: .4, side: THREE.DoubleSide }); this.depthA = this.depth.clone();
    this.max = q.nearTrees; this.near = this.geos.map((g, i) => { const m = new THREE.InstancedMesh(g, [this.bark, this.leaf], this.max); m.count = 0; m.frustumCulled = false; m.castShadow = m.receiveShadow = true; m.customDepthMaterial = i === 9 || i === 10 ? this.depthA : this.depth; m.layers.set(1); m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(this.max * 3), 3); scene.add(m); return m; });
    this.bake(renderer, T, q.card); this.cardMat(); this.plantInit(T); this.at = [1e9, 1e9]; this.solid = [];
  }
  bake(R, T, w) {
    const h = w * 2, rt = this.rt = new THREE.WebGLRenderTarget(w * VIEWS, h * KN, { generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, anisotropy: 4 }), sc = new THREE.Scene(), cam = new THREE.OrthographicCamera(-.255, .255, UNDER, 0, -3, 3), G = new THREE.Group(); sc.add(G);
    const mk = (map, at) => new THREE.ShaderMaterial({ uniforms: { map: { value: map }, t: { value: new THREE.Color() }, at: { value: at } }, side: THREE.DoubleSide, vertexShader: 'attribute vec3 color;varying vec2 vu;varying float c;void main(){vu=uv;c=color.r;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'uniform sampler2D map;uniform vec3 t;uniform float at;varying vec2 vu;varying float c;void main(){vec4 q=texture2D(map,vu,-1.);if(q.a<at)discard;gl_FragColor=vec4(sqrt(q.rgb*t*c),1.);}' });
    const mb = new THREE.ShaderMaterial({ uniforms: { uGC: U.uGC, t: { value: new THREE.Color() } }, side: THREE.DoubleSide, vertexShader: 'attribute vec3 color;varying vec4 b;void main(){b=vec4(uv.x*max(1.,floor(color.g*142.+.5)),uv.y*22.,color.b,color.r);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'precision highp sampler2DArray;uniform sampler2DArray uGC;uniform vec3 t;varying vec4 b;void main(){gl_FragColor=vec4(sqrt(texture(uGC,vec3(b.xy,9.+floor(b.z+.5)),1.).rgb*t*b.w),1.);}' }), ml = mk(T.leaf, .35), pc = R.getClearColor(new THREE.Color()), pa = R.getClearAlpha(), ac = R.autoClear; R.setRenderTarget(rt); R.setClearColor(new THREE.Color().setRGB(.25, .33, .19), 0); R.clear(); R.autoClear = false; const bg = new THREE.Mesh(new THREE.PlaneGeometry(4, 4), new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, blending: THREE.NoBlending, vertexShader: 'void main(){gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: 'void main(){gl_FragColor=vec4(.25,.33,.19,0.);}' })); bg.frustumCulled = false; bg.renderOrder = -1; sc.add(bg); rt.scissorTest = true;
    this.geos.forEach((g, i) => { const m = new THREE.Mesh(g, [mb, ml]); m.frustumCulled = false; G.add(m); const t = KINDS[i].tint; ml.uniforms.t.value.setRGB(...t); mb.uniforms.t.value.setRGB(.9, .88, .84); { const w = 1 / (KINDS[i].wide || 1); m.scale.set(w, 1, w); } for (let v = 0; v < VIEWS; v++) { G.rotation.y = v / VIEWS * Math.PI * 2; rt.viewport.set(v * w, i * h, w, h); rt.scissor.set(v * w, i * h, w, h); R.setRenderTarget(rt); R.render(sc, cam); } G.remove(m); });
    rt.scissorTest = false; R.setRenderTarget(null); R.setClearColor(pc, pa); R.autoClear = ac;
  }
  cardMat() {
    U.uCards = { value: this.rt.texture }; const mk = (a, b) => new THREE.ShaderMaterial({
      uniforms: { ...U, uCardR: { value: new THREE.Vector2(a, b) } }, vertexShader: `attribute vec4 iP;attribute vec3 iK;varying vec2 vU,vQ;varying vec3 vN,vFogW,vT;varying float vH;uniform float uNearR,uFarR,uTime,uWind;uniform vec2 uCardR;
      void main(){vec3 o=(modelMatrix*vec4(iP.xyz,1.)).xyz;vec3 e=o-cameraPosition;float d=length(e.xz);vec2 f=e.xz/max(d,.01);vec3 r=vec3(-f.y,0.,f.x);float h=iP.w;if(d<uCardR.x||d>uCardR.y)h=0.;
      float a=atan(f.x,f.y)-iK.y+3.14159;float vw=mod(floor(a/6.28318*8.+.5),8.);vU=vec2((vw+position.x+.5)/8.,(iK.x+position.y)/${KN}.);float yy=position.y*1.02;vH=yy;
      float tilt=clamp(-e.y/max(d,1.),-.2,1.2);vec3 up=normalize(vec3(-f.x*tilt*.35,1.,-f.y*tilt*.35));float wd=iK.x==10.?1.326:iK.x==9.?.6375:.51;vec3 p=o+r*position.x*h*wd+up*yy*h;p.xz+=vec2(sin(uTime*1.1+o.x*.13))*uWind*yy*yy*.02*min(h,20.)*.1;
      vN=normalize(r*position.x*1.7-vec3(f.x,0.,f.y)*.65+vec3(0.,.35+yy*.5,0.));vT=vec3(iK.z);vQ=vec2(iK.x==9.||iK.x==10.?1.+fract(o.x*.37+o.z*.71):0.,iP.y);vFogW=p-cameraPosition;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
      fragmentShader: FOG + `uniform sampler2D uCards,uNoise;uniform float uFall,uSnow,uFresh;uniform vec3 uSunCol,uAmb;varying vec2 vU,vQ;varying vec3 vN,vFogW,vT;varying float vH;void main(){vec4 c=texture2D(uCards,vU);vec2 tx=vU*vec2(textureSize(uCards,0));float lod=max(0.,.5*log2(max(dot(dFdx(tx),dFdx(tx)),dot(dFdy(tx),dFdy(tx)))));if(c.a*(1.+lod*.35)<.45)discard;
      vec3 al=c.rgb*c.rgb*vT,N=normalize(vN);if(vQ.x>0.){float s=(vQ.x-1.)*.12,g=smoothstep(.0,.05,c.g-max(c.r,c.b)*.98);if(g>.3&&texture2D(uNoise,vU*vec2(9.,14.)).r+.12<smoothstep(.45+s,.78+s,uFall)*.9)discard;al=mix(al,mix(vec3(1.36,.91,.34),vec3(.75,1.3,.32),uFresh)*dot(al,vec3(.3,.6,.1))*1.1,g*.88*smoothstep(.1+s,.42+s,uFall));}
      al=mix(al,vec3(.5,.54,.6),.62*smoothstep(uSnow-30.,uSnow+90.,vQ.y)*(.35+.65*vH));float l=max(dot(N,uSun),0.)*.8+.12*max(uSun.y,0.),bk=pow(max(dot(normalize(vFogW),uSun),0.),4.)*.25;vec3 col=al*(uSunCol*1.75*(l*(.5+.5*vH)+bk)/3.14159*1.05+uAmb*(.55+.75*vH)*1.0);gl_FragColor=vec4(mix(col,fogCol(normalize(vFogW)),fogAmt(vFogW)),1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      }` });
    this.mats = [mk(this.q.nearR, this.q.cardR), mk(this.q.cardR - 60, this.q.farR)]; this.quad = new THREE.PlaneGeometry(1, 1).translate(0, .5, 0);
  }
  // cards for one square of forest
  cards(t, size, far) {
    const n = t.length / 7, P = new Float32Array(n * 4), K = new Float32Array(n * 3); let lo = 1e9, hi = -1e9;
    for (let i = 0; i < n; i++) { const a = i * 7; P.set(t.subarray(a, a + 4), i * 4); if (far) P[i * 4 + 3] *= 1.22; K[i * 3] = t[a + 4]; K[i * 3 + 1] = t[a + 5]; K[i * 3 + 2] = t[a + 6]; lo = Math.min(lo, t[a + 1]); hi = Math.max(hi, t[a + 1] + t[a + 3]); }
    const g = new THREE.InstancedBufferGeometry(); g.index = this.quad.index; g.setAttribute('position', this.quad.attributes.position); g.setAttribute('iP', new THREE.InstancedBufferAttribute(P, 4)); g.setAttribute('iK', new THREE.InstancedBufferAttribute(K, 3)); g.instanceCount = n;
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(size / 2, (lo + hi) / 2, size / 2), Math.hypot(size * .72, (hi - lo) / 2) + 12);
    return new THREE.Mesh(g, this.mats[far ? 1 : 0]);
  }
  // bare alders cast thinner shadows
  season(fall) { this.depthA.alphaTest = .4 + .55 * sm(.5, .85, fall); }
  // where a tree's trunks stand and how thick they are between shin and chest, measured on the model you see
  trunk(L, k, x, z, h, yaw) {
    const c = Math.cos(yaw), s = Math.sin(yaw); for (const P of this.geos[k].stems) {
      const at = y => { const v = y / h; let i = 1; while (i < P.length - 1 && P[i][1] < v) i++; const a = P[i - 1], b = P[i], t = Math.min(1, Math.max(0, (v - a[1]) / (b[1] - a[1]))), q = j => (a[j] || 0) + ((b[j] || 0) - (a[j] || 0)) * t; return [q(0) * h, q(2) * h, q(3) * h * (1 + q(5))]; };
      const Y = [.35, .9, 1.5].filter(y => y < h * .9).map(at), m = Y[Y.length >> 1] || [0, 0, h * .01]; let r = m[2]; for (const q of Y) r = Math.max(r, q[2] + Math.hypot(q[0] - m[0], q[1] - m[1])); L.push([x + c * m[0] + s * m[1], z - s * m[0] + c * m[1], r]);
    }
  }
  // hand the closest trees to the full models
  refresh(cells, x, z, org, force) {
    if (!force && Math.hypot(x - this.at[0], z - this.at[1]) < 5) return; this.at = [x, z]; const R = this.q.nearR + 1, n = new Array(KN).fill(0), m = new THREE.Matrix4(), Q = new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0), p = new THREE.Vector3(), s = new THREE.Vector3(); this.solid = [];
    for (const c of cells) { if (!c.t || x < c.x - R || x > c.x + c.size + R || z < c.z - R || z > c.z + c.size + R) continue; const t = c.t;
      for (let i = 0; i < t.length; i += 7) { const wx = c.x + t[i], wz = c.z + t[i + 2], d = Math.hypot(wx - x, wz - z); if (d > R) continue; const k = t[i + 4], h = t[i + 3]; if (d < 30 && k !== 10) this.trunk(this.solid, k, wx, wz, h, t[i + 5]); const M = this.near[k]; if (n[k] >= this.max) continue;
        m.compose(p.set(wx - org.x, t[i + 1], wz - org.z), Q.setFromAxisAngle(Y, t[i + 5]), s.set(h, h, h)); M.setMatrixAt(n[k], m); const T = KINDS[k].tint, v = t[i + 6]; M.instanceColor.setXYZ(n[k]++, T[0] * v, T[1] * v, T[2] * v); } }
    this.near.forEach((M, k) => { M.count = n[k]; M.instanceMatrix.needsUpdate = true; M.instanceColor.needsUpdate = true; });
  }
  plantInit(T) {
    const kinds = {}, r = rngOf(5), quad = (G, P, cell, sh = [.5, 1], v0 = .015, v1 = .985) => { const [cu, cv] = PLANTUV(cell), b = G.p.length / 3; P.forEach(([x, y, z, nx, ny, nz], i) => { const e = i & 1 ? 1 : -1, t = i >> 1; G.v(x, y, z, nx, ny, nz, cu + (.5 + e * .485) * .25, cv + (t ? v1 : v0) * .25, sh[t]); }); G.leaf.push(b, b + 1, b + 2, b + 1, b + 3, b + 2); };
    // upright pictures crossed over each other, for bushes and tufts
    const cross = (cell, n, w, h, tilt) => { const G = new Geo(); for (let i = 0; i < n; i++) { const a = i / n * (n < 4 ? 3.1416 : 6.2832) + r() * .4, ca = Math.cos(a), sa = Math.sin(a), o = [[-1, 0], [1, 0], [-1, 1], [1, 1]].map(([e, y]) => [-sa * e * w / 2 + ca * y * tilt * h, y * h * (1 - tilt * .35), ca * e * w / 2 + sa * y * tilt * h, ca * .3, .9, sa * .3]); quad(G, o, cell, [.42, 1.05]); } return G.done(); };
    // a bush: sprays leaning out from the middle at every angle, so it is round and has depth from any side
    const bush = (cell, w, h) => { const G = new Geo(); for (let i = 0; i < 8; i++) { const a = i * 2.399 + r() * .5, ca = Math.cos(a), sa = Math.sin(a), out = i < 3 ? .06 : .17 + .12 * r(), ti = i < 3 ? .12 : .3 + .3 * r(), H = h * (i < 3 ? .8 + .2 * r() : .5 + .25 * r()), W = w * (.5 + .16 * r()); quad(G, [[-1, 0], [1, 0], [-1, 1], [1, 1]].map(([e, y]) => [ca * (out + y * ti * H) - sa * e * W / 2, y * H * (1 - ti * .3) - (y ? 0 : .04), sa * (out + y * ti * H) + ca * e * W / 2, ca * .7 - sa * e * .3, .55 + y * .4, sa * .7 + ca * e * .3]), cell, [.32, 1.02 + .12 * (r() - .5)]); } return G.done(); };
    // arching fronds or leaves around a crown
    const crown = (cell, n, L, w, up, sag, seg = 3, from = 0) => { const G = new Geo(), [cu, cv] = PLANTUV(cell); for (let i = 0; i < n; i++) { const a = i * 2.399 + r() * .3, l = L * (.75 + .4 * r()), u = up * (.75 + .5 * r()), ca = Math.cos(a), sa = Math.sin(a); let last = -1; for (let j = 0; j <= seg; j++) { const t = j / seg, d = from + l * t * (1 - .25 * u), y = l * (u * t - sag * t * t), b = G.p.length / 3; for (const e of [-1, 1]) G.v(ca * d - sa * e * w / 2, y + .02, sa * d + ca * e * w / 2, ca * .3 - sa * e * .25, .9, sa * .3 + ca * e * .25, cu + (.5 + e * .485) * .25, cv + (.015 + t * .97) * .25, .5 + .55 * t); if (last >= 0) G.leaf.push(last, last + 1, b, last + 1, b + 1, b); last = b; } } return G.done(); };
    kinds[0] = crown(0, 7, 1, .62, .95, .62); kinds[1] = crown(1, 11, .85, .5, .75, .62); kinds[2] = bush(2, 1.1, 1.05); kinds[3] = bush(3, 1.2, 1.05); kinds[5] = crown(5, 7, 1, .5, 1.25, .5); kinds[7] = cross(7, 3, 1.2, 1, .08); kinds[8] = bush(8, 1.15, 1.05); kinds[9] = cross(9, 3, 1.25, .9, .06); kinds[10] = cross(10, 3, 1.1, 1.05, .08); kinds[11] = cross(11, 3, .95, 1.05, .04); kinds[12] = cross(12, 3, .75, 1.05, .05); kinds[13] = bush(13, 1.15, 1.05); kinds[15] = cross(15, 4, 1.15, 1.02, .1);
    // devil's club: crooked spiny canes held up by a flat roof of huge leaves
    { const G = new Geo(), [cu, cv] = PLANTUV(4); for (let c = 0; c < 3; c++) { const a0 = c * 2.1, x0 = Math.cos(a0) * .3, z0 = Math.sin(a0) * .3, H = .75 + .25 * r(); G.tube([[x0 * .2, 0, z0 * .2, .016, .8], [x0 * .7, H * .45, z0 * .5, .014, .9], [x0, H * .9, z0, .009, 1]], 5, 0); for (let i = 0; i < 6; i++) { const a = i * 2.4 + c, y = H * (.66 + i * .055), L = .56 * (1.1 - i * .06), ca = Math.cos(a), sa = Math.sin(a), b = G.p.length / 3; for (const [e, t] of [[-1, 0], [1, 0], [-1, .5], [1, .5], [-1, 1], [1, 1]]) G.v(x0 + ca * t * L - sa * e * L * .5, y + .2 * t * L - .34 * L * t * t - (e ? .05 * L : 0), z0 + sa * t * L + ca * e * L * .5, -sa * e * .2, 1, ca * e * .2, cu + (.5 + e * .485) * .25, cv + (.02 + t * .96) * .25, .72 + .3 * t); G.leaf.push(b, b + 1, b + 2, b + 1, b + 3, b + 2, b + 2, b + 3, b + 4, b + 3, b + 5, b + 4); } } kinds[4] = G.done(); }
    // low mats: bunchberry and its neighbours on the forest floor, lily pads on ponds
    for (const [k, cell, dome] of [[6, 6, .13], [14, 14, 0]]) { const G = new Geo(), [cu, cv] = PLANTUV(cell), n = dome ? 4 : 1, b = 0; for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) { const x = i / n - .5, z = j / n - .5; G.v(x * 2, dome * (1 - 5 * (x * x + z * z)) + (dome ? .03 : .012), z * 2, x * .6, 1, z * .6, cu + (.01 + i / n * .98) * .25, cv + (.01 + j / n * .98) * .25, 1); } for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const a = b + j * (n + 1) + i; G.leaf.push(a, a + n + 1, a + 1, a + 1, a + n + 1, a + n + 2); } kinds[k] = G.done(); }
    // share the light across triangles that touch
    const smooth = g => { const p = g.attributes.position, n = g.attributes.normal, m = new Map(), key = i => [p.getX(i), p.getY(i), p.getZ(i)].map(v => Math.round(v * 1e3)).join(); for (let i = 0; i < p.count; i++) { const k = key(i), q = m.get(k) || [0, 0, 0]; q[0] += n.getX(i); q[1] += n.getY(i); q[2] += n.getZ(i); m.set(k, q); } for (let i = 0; i < p.count; i++) { const q = m.get(key(i)), l = Math.hypot(...q) || 1; n.setXYZ(i, q[0] / l, q[1] / l, q[2] / l); } };
    const solid = (g, f) => { const p = g.attributes.position, c = [], u = g.attributes.uv; for (let i = 0; i < p.count; i++) { f(p, i); c.push(1, 1, 1); } g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.computeVertexNormals(); g.clearGroups(); g.addGroup(0, Infinity, 0); return g; };
    kinds[16] = solid(new THREE.IcosahedronGeometry(1, 5), (p, i) => { let x = p.getX(i), y = p.getY(i), z = p.getZ(i), n = 1; for (const [a, b, c, d] of [[.8, .5, .3, .86], [-.7, .6, .4, .84], [.1, .95, -.3, .88], [-.3, .3, -.9, .82], [.5, .1, -.85, .85], [-.9, -.1, -.3, .87], [.2, .2, .96, .84]]) { const l = Math.hypot(a, b, c), q = (x * a + y * b + z * c) / l; if (q > d) n = Math.min(n, d / q); } n *= 1.08 + .07 * Math.sin(x * 5 + y * 3) * Math.cos(z * 6 + 1) + .035 * Math.sin(x * 13 + z * 7) * Math.sin(y * 11 + 2); p.setXYZ(i, x * n * 1.08, y * n * .66, z * n * .9); }); smooth(kinds[16]);
    // a windthrown tree: root end flared, trunk tapering and a little crooked, stubs of limbs, the far end snapped off
    const wood = (at, rings, sides, caps, stubs) => { const G = new Geo(); rings.forEach(([u, r], j) => { for (let k = 0; k <= sides; k++) { const a = k % sides / sides * 6.2832, [x, y, z, w] = at(u, a, r, j); G.v(x, y, z, 0, 1, 0, k / sides, u, [w ?? 1, r, 0]); } if (j) for (let k = 0; k < sides; k++) { const a = (j - 1) * (sides + 1) + k, b = a + sides + 1; G.bark.push(a, b, a + 1, a + 1, b, b + 1); } });
      for (const [j, s] of caps) { const o = j * (sides + 1), [u, r] = rings[j], b = G.p.length / 3; let X = 0, Y = 0, Z = 0; for (let k = 0; k < sides; k++) { X += G.p[(o + k) * 3] / sides; Y += G.p[(o + k) * 3 + 1] / sides; Z += G.p[(o + k) * 3 + 2] / sides; } G.v(X - s * .25, Y, Z, 0, 0, 0, .5, .5, [.55, 1, 5]); for (let k = 0; k <= sides; k++) { const a = k / sides * 6.2832; G.v(G.p[(o + k) * 3], G.p[(o + k) * 3 + 1], G.p[(o + k) * 3 + 2], 0, 0, 0, .5 + Math.cos(a) * .12, .5 + Math.sin(a) * .7, [1, 1, 5]); } for (let k = 0; k < sides; k++) s > 0 ? G.bark.push(b, b + 2 + k, b + 1 + k) : G.bark.push(b, b + 1 + k, b + 2 + k); }
      for (const [x, a, l, w] of stubs) { const b = G.p.length / 3, r0 = w, d = [.35, Math.sin(a), Math.cos(a)], y0 = .55 + Math.sin(a) * .7, z0 = Math.sin(x * .2) * .5 + Math.cos(a) * .7; for (let j = 0; j < 3; j++) for (let k = 0; k <= 5; k++) { const q = k % 5 / 5 * 6.2832, r = [r0, r0 * .7, r0 * .25][j], t = [0, .6, 1][j] * l; G.v(x + d[0] * t + Math.cos(q) * r, y0 + d[1] * t - Math.cos(a) * Math.sin(q) * r, z0 + d[2] * t + Math.sin(a) * Math.sin(q) * r, 0, 0, 0, k / 5, t, [.8, w, 1]); if (j < 2 && k < 5) { const e = b + j * 6 + k; G.bark.push(e, e + 6, e + 1, e + 1, e + 6, e + 7); } } }
      const g = G.done(); g.computeVertexNormals(); { const n = g.attributes.normal, w = sides + 1; for (let j = 0; j < rings.length; j++) for (const c of [0, 1, 2]) { const m = (n.array[j * w * 3 + c] + n.array[(j * w + sides) * 3 + c]) / 2; n.array[j * w * 3 + c] = n.array[(j * w + sides) * 3 + c] = m; } } g.clearGroups(); g.addGroup(0, Infinity, 0); return g; };
    kinds[17] = wood((u, a, r, j) => { const e = j === 0 ? .55 * Math.sin(a * 3 + 1) : j === 14 ? -.9 * Math.abs(Math.sin(a * 2.5)) - .3 * Math.sin(a * 7) : 0, k = j < 2 ? 1 + .22 * Math.cos(a * 5) : 1 + .05 * Math.sin(a * 3 + u); return [u + e, .55 + Math.sin(a) * r * k * .96, Math.sin(u * .2) * .5 + Math.cos(a) * r * k, 1 - .15 * (j % 2)]; }, [[-13, 1.32], [-12.2, 1.12], [-11, 1.02], [-9, .98], [-7, .97], [-5, .95], [-3, .93], [-1, .92], [1, .9], [3, .88], [5, .86], [7, .84], [9, .81], [11, .78], [13, .74]], 12, [[0, -1], [14, 1]], [[-4, 1.1, 1.1, .17], [1.5, 2.3, .8, .14], [5.5, .7, 1.4, .13], [8.5, 1.9, 1, .11], [10.8, .4, .7, .1]]);
    { const R = 13, g = wood((u, a, r, j) => { const jag = j === 5 ? .22 * Math.sin(a * 3) + .16 * Math.sin(a * 7 + 1) : 0, k = j < 3 ? 1 + .17 * Math.cos(a * 5 + .5) * (1 - j * .3) : 1; return [Math.cos(a) * r * k, u + jag, Math.sin(a) * r * k]; }, [[-.5, 1.75], [.05, 1.38], [.5, 1.1], [1.1, .96], [1.8, .9], [2.35, .86]], R, [], []); const P = g.attributes.position.array, b = 5 * (R + 1); const G2 = new Geo(); G2.v(0, 1.95, 0, 0, 1, 0, .5, .5, [.6, 1, 5]); for (let k = 0; k <= R; k++) G2.v(P[(b + k) * 3], P[(b + k) * 3 + 1], P[(b + k) * 3 + 2], 0, 1, 0, .5 + Math.cos(k / R * 6.2832) * .5, .5 + Math.sin(k / R * 6.2832) * .5, [1, 1, 5]); const n0 = P.length / 3, m = (q, w) => new THREE.Float32BufferAttribute([...g.attributes[q].array, ...G2[w]], g.attributes[q].itemSize), ix = [...g.index.array]; for (let k = 0; k < R; k++) ix.push(n0, n0 + 2 + k, n0 + 1 + k); const N = m('normal', 'n'); g.setAttribute('position', m('position', 'p')); g.setAttribute('normal', N); g.setAttribute('uv', m('uv', 'u')); g.setAttribute('color', m('color', 'c')); g.setIndex(ix); kinds[18] = g; }
    const fade = s => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + BRUSH + 'uniform float uTime,uWind;uniform float uPR,uFall;uniform vec3 uFlat;attribute vec4 aF;varying vec4 vF;varying float vS,vA;uniform float uSnow;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvF=aF;vA=smoothstep(uSnow-40.,uSnow+60.,instanceMatrix[3].y);transformed.y*=1.-.45*vA;transformed.y-=clamp((instanceMatrix[3].y-uSnow+50.)/600.,0.,.4)/max(.05,length(instanceMatrix[1].xyz));vS=fract(dot(instanceMatrix[3].xz,vec2(.37,.71)));if(aF.a<0.){float sk=smoothstep(.42+vS*.15,.8+vS*.15,uFall)*-aF.a;transformed.y*=1.-min(1.,.86*sk);transformed.xz*=max(0.,1.-.25*sk*(aF.a<-1.5?3.:1.));}vec3 io=(modelMatrix*vec4(instanceMatrix[3].xyz,1.)).xyz;transformed*=1.-smoothstep(uPR*.72,uPR,distance(io.xz,cameraPosition.xz));if(uFlat.z>0.)transformed*=.02+.98*smoothstep(uFlat.z*.7,uFlat.z,distance(io.xz,uFlat.xy));float ph=dot(io.xz,vec2(1.3,1.7));transformed.xz+=vec2(sin(uTime*1.7+ph),cos(uTime*1.3+ph))*.035*uWind*position.y*SWAY;if(GIVE){float hs=instanceMatrix[1].y;vec3 pw=(modelMatrix*instanceMatrix*vec4(transformed,1.)).xyz,pv=shove(pw,.85);if(pv.y!=0.)transformed+=pv*mat3(instanceMatrix)/(hs*hs)*smoothstep(.03,.75,pw.y-io.y);}'); s.uniforms.uPR = { value: this.q.plantR }; };
    const mk = (map, o, sway, key) => patch(new THREE.MeshLambertMaterial({ map, vertexColors: true, ...o }), s => { fade(s); if (!map) s.vertexShader = s.vertexShader.replace('#include <color_vertex>', 'vColor=vec3(color.r);\n#ifdef USE_INSTANCING_COLOR\nvColor*=instanceColor;\n#endif'); s.vertexShader = s.vertexShader.replace('SWAY', sway).replace('GIVE', key === 'pleaf' || key === 'pstem' ? 'true' : 'false'); if (key === 'pleaf' || key === 'pstem') seeThrough(s); if (sway === '1.') s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vA;' + TURN).replace('#include <map_fragment>', '#include <map_fragment>\nturnLeaf(diffuseColor,vMapUv*9.);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.6,.64,.7),vA*.78);vec2 tx=vMapUv*vec2(2048.);float lod=max(0.,.5*log2(max(dot(dFdx(tx),dFdx(tx)),dot(dFdy(tx),dFdy(tx)))));diffuseColor.a*=1.+lod*.03;').replace('#include <normal_fragment_begin>', 'vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;'); }, key);
    const stem = mk(null, { color: 0x6e6a48 }, '0.', 'pstem'), leafy = mk(T.plants, { alphaTest: .5, side: THREE.DoubleSide }, '1.', 'pleaf'), rock = rockMat(), log = logMat(); this.pk = {}; for (const k in kinds) this.pk[k] = { g: kinds[k], m: k == 16 ? [rock] : k > 16 ? [log] : [stem, leafy] };
    for (const k in kinds) fallAttr(kinds[k], FALL[k]); this.ptint = {}; for (const k in kinds) this.ptint[k] = k > 15 ? [1, 1, 1] : k == 7 || k == 8 || k == 10 ? [.74, .82, .72] : [.7, .74, .66];
  }
  plants(t) {
    const G = new THREE.Group(), by = {}; for (let i = 0; i < t.length; i += 7) (by[t[i + 4]] ||= []).push(i); const m = new THREE.Matrix4(), Q = new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0), p = new THREE.Vector3(), s = new THREE.Vector3(), c = new THREE.Color(), E = new THREE.Euler();
    for (const k in by) { const K = this.pk[k], L = by[k], M = new THREE.InstancedMesh(K.g, K.m, L.length); L.forEach((i, n) => { const h = t[i + 3]; m.compose(p.set(t[i], t[i + 1], t[i + 2]), (k == 17 ? Q.setFromEuler(E.set(0, ...lean(t[i + 5]), 'YZX')) : Q.setFromAxisAngle(Y, t[i + 5])), s.set(h, h, h)); M.setMatrixAt(n, m); const T = this.ptint[k], v = t[i + 6]; M.setColorAt(n, c.setRGB(T[0] * v, T[1] * v, T[2] * v)); }); M.receiveShadow = true; M.castShadow = k >= 16; M.layers.set(1); M.computeBoundingSphere(); G.add(M); }
    return G;
  }
}
