// Trees and undergrowth. Near trees are full models; past that, each tree is a card
// photographed from the same model at load time, so the forest keeps its shape into the distance.
import * as THREE from './three.module.min.js';
import { U, patch, FOG } from './gfx.js?v=1';
const rngOf = s => () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const CELLUV = k => [(k % 4) / 4, k < 4 ? .5 : 0];     // cell of leaf.webp
class Geo {
  constructor() { this.p = []; this.n = []; this.u = []; this.c = []; this.bark = []; this.leaf = []; }
  v(x, y, z, nx, ny, nz, u, v, c) { this.p.push(x, y, z); this.n.push(nx, ny, nz); this.u.push(u, v); this.c.push(c, c, c); return this.p.length / 3 - 1; }
  tube(pts, sides, u0, vs = 14) {                        // pts: [x,y,z,r]
    let prev = -1, s = 0; pts.forEach((q, i) => { const b = this.p.length / 3; if (i) s += Math.hypot(q[0] - pts[i - 1][0], q[1] - pts[i - 1][1], q[2] - pts[i - 1][2]); for (let k = 0; k <= sides; k++) { const a = k / sides * 6.2832, c = Math.cos(a), d = Math.sin(a); this.v(q[0] + c * q[3], q[1], q[2] + d * q[3], c, .1, d, u0 + k / sides * .48 + .01, s * vs, q[4] ?? 1); } if (prev >= 0) for (let k = 0; k < sides; k++) this.bark.push(prev + k, b + k, prev + k + 1, prev + k + 1, b + k, b + k + 1); prev = b; });
  }
  bough(o, a, L, w, up, droop, cell, ao, roll = 0) {     // a drooping spray, stem at o heading out along angle a
    const ca = Math.cos(a), sa = Math.sin(a), [cu, cv] = CELLUV(cell), seg = 2; let last = null; const cr = Math.cos(roll), sr = Math.sin(roll);
    for (let i = 0; i <= seg; i++) {
      const t = i / seg, r = L * t, y = o[1] + up * L * t - droop * L * t * t, x = o[0] + ca * r, z = o[2] + sa * r, ww = w * .5, nx = ca * .55, nz = sa * .55, sh = ao * (.45 + .55 * t); const b = this.p.length / 3;
      for (const e of [-1, 1]) this.v(x - sa * ww * e * cr, y + ww * e * sr - ww * .12, z + ca * ww * e * cr, nx - sa * e * .25, .75, nz + ca * e * .25, cu + (.5 + e * .46) * .25, cv + (.02 + t * .96) * .5, sh);
      if (last !== null) this.leaf.push(last, last + 1, b, last + 1, b + 1, b); last = b;
    }
  }
  done() {
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(this.u, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3));
    g.setIndex([...this.bark, ...this.leaf]); g.addGroup(0, this.bark.length, 0); g.addGroup(this.bark.length, this.leaf.length, 1); return g;
  }
}
// one unit tall; scaled to the measured canopy height when planted
function conifer(o) {
  const G = new Geo(), r = rngOf(o.seed), lean = (r() - .5) * .02, tr = o.r, pts = [];
  for (let i = 0; i <= 8; i++) { const t = i / 8, fl = Math.exp(-t * 26) * o.flare; pts.push([lean * t * t + Math.sin(t * 9 + o.seed) * .0016, t * .985, Math.cos(t * 7 + o.seed) * .0016, tr * (1 - t * .94) * (1 + fl), .7 + .3 * t]); }
  G.tube(pts, 7, o.bark ? .5 : 0); const at = t => [lean * t * t, t, 0];
  if (o.snag) { for (let i = 0; i < 16; i++) { const t = .3 + r() * .65, a = r() * 6.28, L = (.02 + .05 * r()) * (1.2 - t), p = at(t); G.tube([[p[0], p[1], 0, .0022, .8], [p[0] + Math.cos(a) * L, p[1] + L * .1, Math.sin(a) * L, .0007, .8]], 3, .5); } for (let i = 0; i < 7; i++) G.bough(at(.45 + r() * .5), r() * 6.28, .06, .05, 0, .5, 7, 1); return G.done(); }
  let ang = r() * 6; const N = o.n;
  for (let i = 0; i < N; i++) {
    const f = i / (N - 1), t = o.c0 + (1 - o.c0) * Math.pow(f, .92) * .985, prof = o.shape(f), k = f > .93 ? 3 : o.k;
    for (let q = 0; q < k; q++) {
      ang += 2.399 + r() * .5; const L = Math.max(.012, prof * (.68 + .5 * r())); if (r() < o.gap) continue;
      G.bough(at(t + (r() - .5) * .012), ang, L, Math.min(L * o.wide, .12) * (.85 + .3 * r()), o.up * (.7 + .6 * r()) + f * .25, o.droop * (.8 + .4 * r()), o.cell, (.62 + .38 * f) * (.85 + .3 * r()), (r() - .5) * 1.1);
    }
  }
  if (!o.nodtop) G.bough([lean, .955, 0], ang, .022, .02, 2, 0, o.cell, 1);
  if (o.moss) for (let i = 0; i < 16; i++) { const f = r() * .5, t = o.c0 + (1 - o.c0) * f, a = r() * 6.28, L = o.shape(f) * .5, [cu, cv] = CELLUV(5), x = Math.cos(a) * L, z = Math.sin(a) * L, w = .012 + r() * .012, h = .03 + r() * .03, b = G.p.length / 3; for (const [e, y] of [[-1, 0], [1, 0], [-1, -h], [1, -h]]) G.v(x - Math.sin(a) * w * e, t + y - L * .15, z + Math.cos(a) * w * e, Math.cos(a), .5, Math.sin(a), cu + (.5 + e * .4) * .25, cv + (y ? .02 : .98) * .5, .8); G.leaf.push(b, b + 1, b + 2, b + 1, b + 3, b + 2); }
  return G.done();
}
function alder() {
  const G = new Geo(), r = rngOf(77);
  for (let s = 0; s < 3; s++) { const a = s * 2.1 + r(), lx = Math.cos(a) * .13, lz = Math.sin(a) * .13, P = t => [lx * t * t * 1.4, t * .9, lz * t * t * 1.4]; G.tube([0, .25, .5, .75, 1].map(t => [...P(t), .011 * (1 - t * .85), 1.25]), 5, 0, 8);
    for (let i = 0; i < 34; i++) { const t = .25 + .75 * r(), a2 = r() * 6.28, L = .16 * (1.25 - t * .7) * (.6 + .6 * r()); G.bough(P(t), a2, L, L * 1.1, .55, .3, 4, .7 + .4 * r(), (r() - .5) * 1.6); } }
  return G.done();
}
const old = f => (.045 + .10 * Math.pow(1 - f, .75)) * Math.min(1, .55 + f * 3), young = f => .015 + .17 * Math.pow(1 - f, .9);
export const KINDS = [
  { g: () => conifer({ seed: 3, r: .0105, flare: .5, c0: .3, n: 44, k: 5, shape: old, wide: .8, up: .12, droop: .5, cell: 1, gap: .12, moss: 1 }), tint: [.62, .72, .52] },
  { g: () => conifer({ seed: 8, r: .0115, flare: .7, c0: .36, n: 40, k: 5, shape: f => old(f) * 1.02, wide: .75, up: .16, droop: .3, cell: 2, gap: .16, moss: 1 }), tint: [.62, .7, .6] },
  { g: () => conifer({ seed: 5, r: .014, flare: 1.1, c0: .26, n: 40, k: 4, shape: f => old(f) * .95, wide: .9, up: .2, droop: .75, cell: 1, gap: .1, bark: 1 }), tint: [.78, .76, .42] },
  { g: () => conifer({ seed: 11, r: .013, flare: .8, snag: 1 }), tint: [.9, .9, .9] },
  { g: () => conifer({ seed: 21, r: .010, flare: .2, c0: .05, n: 34, k: 5, shape: young, wide: .75, up: .15, droop: .45, cell: 1, gap: .05 }), tint: [.7, .82, .55] },
  { g: () => conifer({ seed: 27, r: .011, flare: .2, c0: .04, n: 32, k: 5, shape: f => young(f) * 1.08, wide: .7, up: .3, droop: .3, cell: 2, gap: .05 }), tint: [.68, .78, .6] },
  { g: () => conifer({ seed: 33, r: .02, flare: .3, c0: .18, n: 20, k: 4, shape: f => (.10 + .10 * Math.sin(f * 11)) * (1.1 - f * .7), wide: .9, up: .5, droop: .2, cell: 1, gap: .25, bark: 1 }), tint: [.72, .74, .42] },
  { g: alder, tint: [.58, .66, .42] }
];
const VIEWS = 8, UNDER = 1.02;                            // each card covers half as much width as height
export class Forest {
  constructor(renderer, scene, T, q) {
    this.scene = scene; this.q = q; this.geos = KINDS.map(k => k.g()); const wind = `float ph=dot(instanceMatrix[3].xz,vec2(.13,.17));float hh=position.y*instanceMatrix[1].y;transformed.xz+=vec2(sin(uTime*1.1+ph)+.5*sin(uTime*2.7+ph*3.),cos(uTime*.9+ph))*uWind*hh*hh*.00016/max(instanceMatrix[1].y,1.)*1.6;`;
    const tw = s => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uTime,uWind;').replace('#include <begin_vertex>', '#include <begin_vertex>\n#ifdef USE_INSTANCING\n' + wind + '\n#endif'); };
    const soft = s => { tw(s); s.fragmentShader = s.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\nvec2 tx=vMapUv*vec2(2048.,1024.);float lod=max(0.,.5*log2(max(dot(dFdx(tx),dFdx(tx)),dot(dFdy(tx),dFdy(tx)))));diffuseColor.a*=1.+lod*.17;').replace('#include <normal_fragment_begin>', 'vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;'); };
    this.bark = patch(new THREE.MeshLambertMaterial({ map: T.bark, vertexColors: true, color: 0xd6cfc2 }), tw, 'bark'); this.leaf = patch(new THREE.MeshLambertMaterial({ map: T.leaf, vertexColors: true, alphaTest: .42, side: THREE.DoubleSide }), soft, 'leaf');
    this.depth = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: T.leaf, alphaTest: .4, side: THREE.DoubleSide });
    this.max = q.nearTrees; this.near = this.geos.map((g, i) => { const m = new THREE.InstancedMesh(g, [this.bark, this.leaf], this.max); m.count = 0; m.frustumCulled = false; m.castShadow = m.receiveShadow = true; m.customDepthMaterial = this.depth; m.layers.set(1); m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(this.max * 3), 3); scene.add(m); return m; });
    this.bake(renderer, T, q.card); this.cardMat(); this.plantInit(T); this.at = [1e9, 1e9];
  }
  bake(R, T, w) {
    const h = w * 2, rt = this.rt = new THREE.WebGLRenderTarget(w * VIEWS, h * 8, { generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, anisotropy: 4 }), sc = new THREE.Scene(), cam = new THREE.OrthographicCamera(-.255, .255, UNDER, 0, -3, 3), G = new THREE.Group(); sc.add(G);
    const mk = (map, at) => new THREE.ShaderMaterial({ uniforms: { map: { value: map }, t: { value: new THREE.Color() }, at: { value: at } }, side: THREE.DoubleSide, vertexShader: 'attribute vec3 color;varying vec2 vu;varying float c;void main(){vu=uv;c=color.r;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'uniform sampler2D map;uniform vec3 t;uniform float at;varying vec2 vu;varying float c;void main(){vec4 q=texture2D(map,vu,-1.);if(q.a<at)discard;gl_FragColor=vec4(sqrt(q.rgb*t*c),1.);}' });
    const mb = mk(T.bark, -1), ml = mk(T.leaf, .35), pc = R.getClearColor(new THREE.Color()), pa = R.getClearAlpha(), ac = R.autoClear; R.setRenderTarget(rt); R.setClearColor(new THREE.Color().setRGB(.25, .33, .19), 0); R.clear(); R.autoClear = false; const bg = new THREE.Mesh(new THREE.PlaneGeometry(4, 4), new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, blending: THREE.NoBlending, vertexShader: 'void main(){gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: 'void main(){gl_FragColor=vec4(.25,.33,.19,0.);}' })); bg.frustumCulled = false; bg.renderOrder = -1; sc.add(bg); rt.scissorTest = true;
    this.geos.forEach((g, i) => { const m = new THREE.Mesh(g, [mb, ml]); m.frustumCulled = false; G.add(m); const t = KINDS[i].tint; ml.uniforms.t.value.setRGB(...t); mb.uniforms.t.value.setRGB(.62, .58, .52); if (i === 7) m.scale.set(.75, 1, .75); for (let v = 0; v < VIEWS; v++) { G.rotation.y = v / VIEWS * Math.PI * 2; rt.viewport.set(v * w, i * h, w, h); rt.scissor.set(v * w, i * h, w, h); R.setRenderTarget(rt); R.render(sc, cam); } G.remove(m); });
    rt.scissorTest = false; R.setRenderTarget(null); R.setClearColor(pc, pa); R.autoClear = ac;
  }
  cardMat() {
    U.uCards = { value: this.rt.texture }; const mk = (a, b) => new THREE.ShaderMaterial({
      uniforms: { ...U, uCardR: { value: new THREE.Vector2(a, b) } }, vertexShader: `attribute vec4 iP;attribute vec3 iK;varying vec2 vU;varying vec3 vN,vFogW,vT;varying float vH;uniform float uNearR,uFarR,uTime,uWind;uniform vec2 uCardR;
      void main(){vec3 o=(modelMatrix*vec4(iP.xyz,1.)).xyz;vec3 e=o-cameraPosition;float d=length(e.xz);vec2 f=e.xz/max(d,.01);vec3 r=vec3(-f.y,0.,f.x);float h=iP.w;if(d<uCardR.x||d>uCardR.y)h=0.;
      float a=atan(f.x,f.y)-iK.y+3.14159;float vw=mod(floor(a/6.28318*8.+.5),8.);vU=vec2((vw+position.x+.5)/8.,(iK.x+position.y)/8.);float yy=position.y*1.02;vH=yy;
      float tilt=clamp(-e.y/max(d,1.),-.2,1.2);vec3 up=normalize(vec3(-f.x*tilt*.35,1.,-f.y*tilt*.35));vec3 p=o+r*position.x*h*.51+up*yy*h;p.xz+=vec2(sin(uTime*1.1+o.x*.13))*uWind*yy*yy*.02*min(h,20.)*.1;
      vN=normalize(r*position.x*1.7-vec3(f.x,0.,f.y)*.65+vec3(0.,.35+yy*.5,0.));vT=vec3(iK.z);vFogW=p-cameraPosition;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
      fragmentShader: FOG + `uniform sampler2D uCards;uniform vec3 uSunCol,uAmb;varying vec2 vU;varying vec3 vN,vFogW,vT;varying float vH;void main(){vec4 c=texture2D(uCards,vU);vec2 tx=vU*vec2(textureSize(uCards,0));float lod=max(0.,.5*log2(max(dot(dFdx(tx),dFdx(tx)),dot(dFdy(tx),dFdy(tx)))));if(c.a*(1.+lod*.35)<.45)discard;
      vec3 al=c.rgb*c.rgb*vT,N=normalize(vN);float l=max(dot(N,uSun),0.)*.8+.12*max(uSun.y,0.),bk=pow(max(dot(normalize(vFogW),uSun),0.),4.)*.25;vec3 col=al*(uSunCol*1.75*(l*(.5+.5*vH)+bk)/3.14159*1.05+uAmb*(.55+.75*vH)*1.0);gl_FragColor=vec4(mix(col,fogCol(normalize(vFogW)),fogAmt(vFogW)),1.);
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
  // hand the closest trees to the full models
  refresh(cells, x, z, org, force) {
    if (!force && Math.hypot(x - this.at[0], z - this.at[1]) < 5) return; this.at = [x, z]; const R = this.q.nearR + 1, n = new Array(8).fill(0), m = new THREE.Matrix4(), Q = new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0), p = new THREE.Vector3(), s = new THREE.Vector3(); this.solid = [];
    for (const c of cells) { if (!c.t || x < c.x - R || x > c.x + c.size + R || z < c.z - R || z > c.z + c.size + R) continue; const t = c.t;
      for (let i = 0; i < t.length; i += 7) { const wx = c.x + t[i], wz = c.z + t[i + 2], d = Math.hypot(wx - x, wz - z); if (d > R) continue; const k = t[i + 4], h = t[i + 3]; if (d < 30) this.solid.push([wx, wz, Math.max(.08, h * .0125)]); const M = this.near[k]; if (n[k] >= this.max) continue;
        m.compose(p.set(wx - org.x, t[i + 1], wz - org.z), Q.setFromAxisAngle(Y, t[i + 5]), s.set(h, h, h)); if (k === 7) m.scale(s.set(.75, 1, .75)); M.setMatrixAt(n[k], m); const T = KINDS[k].tint, v = t[i + 6]; M.instanceColor.setXYZ(n[k]++, T[0] * v, T[1] * v, T[2] * v); } }
    this.near.forEach((M, k) => { M.count = n[k]; M.instanceMatrix.needsUpdate = true; M.instanceColor.needsUpdate = true; });
  }
  plantInit(T) {
    const kinds = {}, r = rngOf(5); const cross = (cell, n, w, h, tilt) => { const G = new Geo(), [cu, cv] = CELLUV(cell); for (let i = 0; i < n; i++) { const a = i / n * 6.2832 + r() * .5, ca = Math.cos(a), sa = Math.sin(a), b = G.p.length / 3, t = tilt; for (const [e, y] of [[-1, 0], [1, 0], [-1, 1], [1, 1]]) G.v(-sa * e * w / 2 + ca * y * t * h, y * h * (1 - t * .35), ca * e * w / 2 + sa * y * t * h, ca * .3, .9, sa * .3, cu + (.5 + e * .47) * .25, cv + (.015 + y * .965) * .5, .45 + .6 * y); G.leaf.push(b, b + 1, b + 2, b + 1, b + 3, b + 2); } return G.done(); };
    kinds[0] = cross(0, 6, .5, 1.05, .75); kinds[4] = cross(4, 4, 1, 1.1, .25); kinds[6] = cross(6, 4, 1.35, 1, .2); kinds[7] = cross(7, 2, .9, 1.2, .1);
    { const G = new Geo(), [cu, cv] = CELLUV(3); G.tube([[0, 0, 0, .016, .7], [.05, .5, .02, .013, .8], [.02, 1, 0, .008, 1]], 5, 0, 3); for (let i = 0; i < 7; i++) { const a = i * 2.4, y = .6 + i * .065, L = .28, x = Math.cos(a) * L, z = Math.sin(a) * L, w = .34, b = G.p.length / 3; for (const [e, f] of [[-1, 0], [1, 0], [-1, 1], [1, 1]]) G.v(x + Math.cos(a) * (f - .5) * w * 1.6 - Math.sin(a) * e * w, y + .12 - f * .13, z + Math.sin(a) * (f - .5) * w * 1.6 + Math.cos(a) * e * w, 0, 1, 0, cu + (.5 + e * .45) * .25, cv + (.3 + f * .64) * .5, .8 + .25 * f); G.leaf.push(b, b + 1, b + 2, b + 1, b + 3, b + 2); } kinds[3] = G.done(); }
    const solid = (g, f) => { const p = g.attributes.position, c = [], u = g.attributes.uv; for (let i = 0; i < p.count; i++) { f(p, i); c.push(1, 1, 1); } g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.computeVertexNormals(); g.clearGroups(); g.addGroup(0, Infinity, 0); return g; };
    kinds[8] = solid(new THREE.SphereGeometry(1, 11, 8), (p, i) => { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), n = 1 + .16 * Math.sin(x * 4 + 1) * Math.cos(z * 5) + .12 * Math.sin(y * 7 + x * 3); p.setXYZ(i, x * n * 1.1, y * n * .62, z * n * .85); });
    kinds[9] = solid(new THREE.CylinderGeometry(.8, 1, 26, 9, 5).rotateZ(Math.PI / 2), (p, i) => { const x = p.getX(i); p.setXYZ(i, x, p.getY(i) * (1 + .08 * Math.sin(x * 2)) + .75, p.getZ(i) + Math.sin(x * .2) * .5); });
    kinds[10] = solid(new THREE.CylinderGeometry(.85, 1.35, 2.6, 10, 3), (p, i) => { const a = Math.atan2(p.getZ(i), p.getX(i)); p.setY(i, p.getY(i) + 1.1 + (p.getY(i) > 1 ? .25 * Math.sin(a * 3) : 0)); });
    const fade = s => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uTime,uWind;uniform float uPR;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvec3 io=(modelMatrix*vec4(instanceMatrix[3].xyz,1.)).xyz;transformed*=1.-smoothstep(uPR*.72,uPR,distance(io.xz,cameraPosition.xz));float ph=dot(io.xz,vec2(1.3,1.7));transformed.xz+=vec2(sin(uTime*1.7+ph),cos(uTime*1.3+ph))*.035*uWind*position.y*SWAY;'); s.uniforms.uPR = { value: this.q.plantR }; };
    const mk = (map, o, sway, key) => patch(new THREE.MeshLambertMaterial({ map, vertexColors: true, ...o }), s => { fade(s); s.vertexShader = s.vertexShader.replace('SWAY', sway); if (sway === '1.') s.fragmentShader = s.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\nvec2 tx=vMapUv*vec2(2048.,1024.);float lod=max(0.,.5*log2(max(dot(dFdx(tx),dFdx(tx)),dot(dFdy(tx),dFdy(tx)))));diffuseColor.a*=1.+lod*.03;').replace('#include <normal_fragment_begin>', 'vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;'); }, key);
    const stem = mk(T.bark, { color: 0x8f9a6a }, '0.', 'pstem'), leafy = mk(T.leaf, { alphaTest: .5, side: THREE.DoubleSide }, '1.', 'pleaf'), rock = mk(T.bark, { color: 0x8b8d8a }, '0.', 'prock'), log = mk(T.bark, { color: 0x8d8a62 }, '0.', 'plog'); this.pk = {}; for (const k in kinds) this.pk[k] = { g: kinds[k], m: k == 8 ? [rock] : k > 8 ? [log] : [stem, leafy] };
    this.ptint = { 0: [.75, .85, .55], 3: [.8, .9, .6], 4: [.6, .66, .48], 6: [.95, .82, .5], 7: [.8, .8, .8], 8: [1, 1, 1], 9: [1, 1, 1], 10: [1, 1, 1] };
  }
  plants(t) {
    const G = new THREE.Group(), by = {}; for (let i = 0; i < t.length; i += 7) (by[t[i + 4]] ||= []).push(i); const m = new THREE.Matrix4(), Q = new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0), p = new THREE.Vector3(), s = new THREE.Vector3(), c = new THREE.Color();
    for (const k in by) { const K = this.pk[k], L = by[k], M = new THREE.InstancedMesh(K.g, K.m, L.length); L.forEach((i, n) => { const h = t[i + 3]; m.compose(p.set(t[i], t[i + 1], t[i + 2]), Q.setFromAxisAngle(Y, t[i + 5]), s.set(h, h, h)); M.setMatrixAt(n, m); const T = this.ptint[k], v = t[i + 6]; M.setColorAt(n, c.setRGB(T[0] * v, T[1] * v, T[2] * v)); }); M.receiveShadow = true; M.castShadow = k >= 8; M.layers.set(1); M.computeBoundingSphere(); G.add(M); }
    return G;
  }
}
