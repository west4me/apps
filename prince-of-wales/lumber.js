// Cutting wood, the shapes: the saw, the maul, trees part cut, stumps, rounds, split wood and sawdust. The rules are in timber.js.
import * as THREE from './three.module.min.js';
import { arm, Heap, wrap } from './cabin.js?v=19';
import { patch } from './gfx.js?v=19';
export const GRIP = [[-.02, .1, -.045], [0, .005, .29]];
const UP = new THREE.Vector3(0, 1, 0), V = (x, y, z) => new THREE.Vector3(x, y, z), rnd = (a, b = 0) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };
export const RL = .42;                                    // how long a round is: about 16 inches, to fit the stove
const WOOD = [[.8, .62, .42], [.84, .67, .45], [.68, .36, .2], [.86, .7, .36], [.78, .6, .42], [.8, .6, .36], [.8, .62, .42], [.84, .67, .45], [.68, .36, .2], [.82, .45, .22], [1, 1, 1], [.62, .5, .38]];     // fresh wood: hemlock, spruce, redcedar, yellow-cedar, mountain hemlock, pine, the young ones, alder, dead cedar

// the saw: orange on top, pale grey below, black handles, a 20-inch bar. Origin at the front handle, bar toward -z, up is +y.
function stihl(w) {
  const h = new Heap(), OR = [.78, .15, .015], WH = [.56, .56, .53], BK = [.02, .02, .022], ST = [.42, .43, .44], DK = [.07, .07, .075], tube = (p, r, c) => h.put(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p.map(q => V(...q))), 18, r, 8), c);
  h.box(.115, .075, .27, WH, 0, -.075, .1); h.box(.11, .06, .2, OR, 0, -.012, .075); h.box(.09, .035, .15, OR, 0, .035, .08); h.box(.085, .03, .05, OR, 0, .02, -.02, -.4); h.box(.1, .012, .2, BK, 0, -.043, .09);
  h.box(.02, .1, .13, OR, .066, -.05, .02); h.box(.012, .05, .06, BK, .074, -.055, .03); for (let i = 0; i < 5; i++) h.box(.006, .055, .006, BK, -.06, -.02, .04 + i * .022);
  h.put(new THREE.CylinderGeometry(.045, .045, .014, 20), WH, -.064, -.06, .1, 0, 0, Math.PI / 2); for (const [x, z] of [[-.062, .0], [-.062, .19]]) h.put(new THREE.CylinderGeometry(.018, .018, .014, 14), BK, x, -.075, z, 0, 0, Math.PI / 2);   // starter, oil and gas caps
  tube([[-.075, -.09, -.02], [-.09, .02, -.035], [-.055, .098, -.045], [.02, .105, -.045], [.075, .06, -.04], [.08, -.02, -.03]], .0125, BK); tube([[0, .02, .17], [0, .03, .25], [0, -.01, .33], [0, -.09, .34], [0, -.115, .25]], .0145, BK); h.box(.014, .03, .045, BK, 0, -.02, .27); h.box(.13, .075, .008, BK, 0, .09, -.095, -.35);
  // bar with a round nose, and a chain of cutters round it
  const L = .52, y = -.055, x = .058; h.box(.005, .062, L - .03, ST, x, y, -.06 - (L - .03) / 2); h.put(new THREE.CylinderGeometry(.031, .031, .005, 18), ST, x, y, -.06 - L + .03, 0, 0, Math.PI / 2); h.box(.006, .012, .2, OR, x + .001, y, -.3);
  for (let i = 0; i < 26; i++) for (const e of [-1, 1]) h.box(.0085, .011, .013, i % 2 ? DK : ST, x, y + e * .035, -.07 - i * .0185); for (let i = 0; i < 6; i++) { const a = -1.3 + i * .52; h.box(.0085, .011, .013, i % 2 ? DK : ST, x, y + Math.sin(a) * .036, -.06 - L + .03 - Math.cos(a) * .036, a); }
  for (const [x, y, z] of GRIP) h.put(new THREE.SphereGeometry(.041, 12, 10).scale(1, 1.15, .85), [.36, .2, .13], x, y, z); return w(h);
}
const tools = w => {
  const T = { stihl: stihl(w) }, ASH = [.36, .24, .12], ST = [.3, .31, .32];
  { const h = new Heap(); h.put(new THREE.CylinderGeometry(.018, .021, .84, 8), ASH, 0, .42, 0); h.box(.062, .075, .1, [.5, .1, .03], 0, .8, .03); h.box(.045, .1, .07, ST, 0, .8, -.05); h.box(.02, .11, .05, ST, 0, .8, -.1); h.box(.007, .115, .03, [.55, .56, .57], 0, .8, -.135); arm(h, 0, .1, .01, .13, -.17, .16); arm(h, -.01, .32, .02, -.17, .04, .2); T.maul8 = w(h); }
  // sleeves for the saw, one metre long and stretched from each hand to its shoulder
  for (const k of ['slvL', 'slvR']) { const h = new Heap(); h.put(new THREE.CylinderGeometry(.062, .036, 1, 12, 1).translate(0, .5, 0), [.068, .078, .058], 0, 0, 0); T[k] = w(h); }
  // round file in a wooden handle, laid across the chain
  { const h = new Heap(); h.put(new THREE.CylinderGeometry(.0028, .0028, .2, 8), ST, 0, 0, -.1, Math.PI / 2); h.box(.02, .002, .11, [.5, .51, .52], 0, .004, -.1); h.put(new THREE.CylinderGeometry(.011, .014, .1, 10), ASH, 0, 0, .05, Math.PI / 2); arm(h, 0, 0, .05, .16, -.2, .45); T.file = w(h); }
  { const h = new Heap(); h.box(.13, .2, .2, [.55, .035, .02], 0, -.1, 0); h.box(.02, .025, .13, [.4, .025, .015], 0, .02, 0); h.put(new THREE.CylinderGeometry(.012, .017, .16, 10), [.65, .5, .06], 0, .045, -.13, -1); arm(h, 0, .03, 0, .16, -.02, .45); T.gascan = w(h); }
  { const h = new Heap(); h.box(.09, .19, .07, [.75, .72, .66], 0, -.1, 0); h.put(new THREE.CylinderGeometry(.014, .02, .06, 10), [.6, .12, .02], 0, .02, 0); h.box(.092, .06, .072, [.7, .14, .015], 0, -.1, 0); arm(h, .02, -.08, .03, .18, -.16, .45); T.jug = w(h); }
  return T;
};
// the end of a log: rings, a few checks, and a dark edge of bark
function grain() {
  const c = document.createElement('canvas'), n = c.width = c.height = 256, g = c.getContext('2d'); g.fillStyle = '#5b4531'; g.fillRect(0, 0, n, n); g.translate(n / 2, n / 2);
  const ring = (r, col, w) => { g.beginPath(); for (let i = 0; i <= 72; i++) { const a = i / 72 * 6.2832, q = r * (1 + .018 * Math.sin(a * 3 + 1) + .012 * Math.sin(a * 7)); g[i ? 'lineTo' : 'moveTo'](Math.cos(a) * q, Math.sin(a) * q); } if (w) { g.lineWidth = w; g.strokeStyle = col; g.stroke(); } else { g.fillStyle = col; g.fill(); } };
  ring(121, '#f3e6cf'); ring(84, '#e9d3b2'); for (let r = 118, i = 0; r > 3; r -= 2 + 4 * rnd(i, 3), i++) ring(r, `rgba(120,72,30,${.16 + .3 * rnd(i, 1)})`, .8 + 1.1 * rnd(i, 2)); for (let i = 0; i < 9; i++) { const a = rnd(i, 5) * 6.28, r = 40 + 70 * rnd(i, 6); g.strokeStyle = 'rgba(70,42,20,.4)'; g.lineWidth = 1; g.beginPath(); g.moveTo(Math.cos(a) * r * .3, Math.sin(a) * r * .3); g.lineTo(Math.cos(a) * r, Math.sin(a) * r); g.stroke(); }
  for (let i = 0; i < 90; i++) { g.strokeStyle = `rgba(255,248,230,${.12 * rnd(i, 7)})`; const y = (rnd(i, 8) - .5) * 240; g.beginPath(); g.moveTo(-128, y); g.lineTo(128, y + 14); g.stroke(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
function dustTex() { const c = document.createElement('canvas'), n = c.width = c.height = 256, g = c.getContext('2d'); for (let i = 0; i < 5200; i++) { const a = rnd(i, 1) * 6.28, r = Math.pow(rnd(i, 2), .62) * 122, s = 1 + 2.6 * rnd(i, 3), v = 150 + 90 * rnd(i, 4) | 0; if (rnd(i, 5) < r / 150) continue; g.fillStyle = `rgba(${v},${v * .76 | 0},${v * .48 | 0},.9)`; g.fillRect(128 + Math.cos(a) * r, 128 + Math.sin(a) * r, s, s * .7); } const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }

export class Lumber {
  constructor(scene, forest, mats, splitGeo, W) {
    this.scene = scene; this.f = forest; this.W = W; this.T = tools(wrap(mats)); const map = grain(); this.grain = WOOD.map(c => patch(new THREE.MeshLambertMaterial({ map, color: new THREE.Color().setRGB(...c).multiplyScalar(.82), side: THREE.DoubleSide }), null, 'grain')); this.round = forest.barkOf(); this.stumpM = forest.barkOf('position.y*hS'); this.m = new THREE.Matrix4(); this.live = new Map();
    this.disc = new THREE.CircleGeometry(1, 28).rotateX(-Math.PI / 2); this.dustM = patch(new THREE.MeshLambertMaterial({ map: dustTex(), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8 }), null, 'sawdust');
    const cy = new THREE.CylinderGeometry(1, 1, 1, 18, 1, true), n = cy.attributes.position.count, col = new Float32Array(n * 3); for (let i = 0; i < n; i++) col.set([1, .5, 0], i * 3); cy.setAttribute('color', new THREE.BufferAttribute(col, 3)); const end = new THREE.BufferGeometry(), A = this.disc.clone().translate(0, .5, 0).toNonIndexed(), B = this.disc.clone().rotateX(Math.PI).translate(0, -.5, 0).toNonIndexed(); for (const k of ['position', 'normal', 'uv']) end.setAttribute(k, new THREE.BufferAttribute(new Float32Array([...A.attributes[k].array, ...B.attributes[k].array]), A.attributes[k].itemSize));
    const inst = (g, m, n) => { const q = new THREE.InstancedMesh(g, m, n); q.count = 0; q.castShadow = q.receiveShadow = true; q.frustumCulled = false; q.layers.set(1); scene.add(q); return q; };
    this.R0 = inst(cy, this.round, 70); this.R0.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(210).fill(1), 3); this.R1 = inst(end, patch(new THREE.MeshLambertMaterial({ map, side: THREE.DoubleSide }), null, 'grainends'), 70); this.R1.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(210).fill(1), 3); this.S = inst(splitGeo, mats.flat, 420); this.at = [0, 0];
    this.arms = inst(splitGeo, mats.flat, 14); this.bedS = new THREE.InstancedMesh(splitGeo, mats.flat, 120); this.bedR = new THREE.InstancedMesh(cy, this.round, 20); this.bedE = new THREE.InstancedMesh(end, this.R1.material, 20); for (const q of [this.bedS, this.bedR, this.bedE]) { q.count = 0; q.castShadow = q.receiveShadow = true; q.frustumCulled = false; } for (const q of [this.bedR, this.bedE]) { q.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(60).fill(1), 3); }
    this.fly = Array.from({ length: 6 }, () => { const m = new THREE.Mesh(splitGeo, mats.flat); m.visible = false; m.castShadow = true; scene.add(m); return { m, t: 9 }; });
    { const h = new Heap(); h.box(1, .5, .5, [.42, .29, .15], 0, 0, 0); this.wedge = h.mesh(mats.flat); this.wedge.visible = false; scene.add(this.wedge); this.wd = { t: 9 }; }
  }
  tint(k) { return WOOD[k]; }
  // ---- the pose of a tree: P is where its cut end is, th how far it has tipped toward a (0 upright), all in metres
  pose(d, P, th) { const f = V(Math.sin(d.a || 0), 0, Math.cos(d.a || 0)), ax = V().crossVectors(UP, f).normalize(), q = new THREE.Quaternion().setFromAxisAngle(ax, th).multiply(new THREE.Quaternion().setFromAxisAngle(UP, d.yaw)); return new THREE.Matrix4().compose(V(P[0] - d.x, P[1], P[2] - d.z), q, V(d.h, d.h, d.h)).multiply(new THREE.Matrix4().makeTranslation(0, -d.cut / d.h, 0)); }
  loc(d, x, z) { const c = Math.cos(d.yaw), s = Math.sin(d.yaw); return [c * x - s * z, s * x + c * z]; }
  // everything drawn for one tree
  get(d) {
    let o = this.live.get(d); if (o) return o; o = { g: new THREE.Group() }; this.scene.add(o.g); this.live.set(d, o); const T = (this.tints ||= {})[d.k] ||= [[.92, .96, .9], [.94, .96, .9], [.78, .82, .82], [.95, .97, .95], [.9, .95, .95], [.98, .98, .9], [1, 1.05, .95], [1, 1.02, .94], [.8, .86, .82], [.95, 1, .95], [.95, 1, .92], [.95, .95, .95]][d.k];
    if (!d.old) { o.t = this.f.hero(d.k); o.g.add(o.t); o.t.instanceColor.setXYZ(0, T[0] * d.v, T[1] * d.v, T[2] * d.v); o.cut = new THREE.Mesh(new THREE.BufferGeometry(), this.grain[d.k]); o.cut.matrixAutoUpdate = false; o.cut.visible = false; o.cut.layers.set(1); o.cut.receiveShadow = true; o.cut.frustumCulled = false; o.g.add(o.cut); o.e = [0, 1].map(() => { const q = new THREE.Mesh(this.disc, this.grain[d.k]); q.visible = false; q.layers.set(1); q.receiveShadow = true; q.matrixAutoUpdate = false; o.g.add(q); return q; }); }
    this.sync(d); return o;
  }
  drop(d) { const o = this.live.get(d); if (!o) return; this.scene.remove(o.g); o.g.traverse(q => { if (q.isInstancedMesh) { q.dispose(); for (const m of [q.material].flat()) if (m !== this.stumpM) m.dispose(); } else if (q.geometry && q.geometry !== this.disc) q.geometry.dispose(); }); for (const q of [o.t, o.s]) if (q) { this.scene.remove(q); } this.live.delete(d); }
  // put a tree's shape in step with what has been cut
  sync(d, P, th) {
    const o = this.live.get(d); if (!o) return this.get(d); if (d.st === 'd' && !o.stump) this.stump(d, o); if (!o.t) return; const h = d.h, u = o.t.u, down = d.st === 'd', M = this.pose(d, P || (down ? d.p : [d.x, d.y + d.cut, d.z]), th ?? (down ? d.p[3] : 0)); o.M = M; o.t.setMatrixAt(0, M); o.t.instanceMatrix.needsUpdate = true;
    const y0 = d.st === 'n' && !d.loose ? 0 : (d.cut + (d.but || 0)) / h, gone = down && d.but > d.top - RL; u.uCut.value.set(y0, 9, d.limb ? (d.cut + d.limb) / h : 0, 0); const [fx, fz] = this.loc(d, Math.sin(d.a || 0), Math.cos(d.a || 0));
    if (!down) { u.uNo.value.set(fx, fz, d.cut / h, d.st === 'n' ? d.no / h : 9); u.uKe.value.z = .006 / h; } else { u.uNo.value.set(-fx, -fz, (d.cut + d.but + RL) / h, 9); u.uKe.value.set(9, -9, .006 / h, 9); }
    if (d.st === 'n' && o.no !== d.no + d.cut) { o.no = d.no + d.cut; this.notch(d, o, fx, fz); } o.cut.visible = d.st === 'n'; o.cut.matrix.copy(M); o.e[0].visible = down && !d.loose; o.e[1].visible = false;
    { const [q] = this.f.stemAt(d.k, y0); o.e[0].matrix.copy(M).multiply(this.m.compose(V(q[0], y0 + .0002, q[1]), new THREE.Quaternion(), V(q[2] * 1.02, 1, q[2] * 1.02))); }
    // limbs that have come off lie flat where they dropped
    if (down && d.limb) { if (!o.s) { o.s = this.f.hero(d.k, 1); o.g.add(o.s); o.s.instanceColor.copy(o.t.instanceColor); } o.s.u.uCut.value.set(.0, 9, (d.cut + d.limb) / h, 1); const t = Math.PI / 2 - d.p[3], a = d.a, n = V(-Math.sin(a) * Math.sin(t), Math.cos(t), -Math.cos(a) * Math.sin(t)), k = .86, S = new THREE.Matrix4().set(1 - k * n.x * n.x, -k * n.x * n.y, -k * n.x * n.z, 0, -k * n.x * n.y, 1 - k * n.y * n.y, -k * n.y * n.z, 0, -k * n.x * n.z, -k * n.y * n.z, 1 - k * n.z * n.z, 0, 0, 0, 0, 1), q = V(d.p[0] - d.x, d.p[1] - d.r * .8, d.p[2] - d.z); o.s.setMatrixAt(0, new THREE.Matrix4().makeTranslation(q.x, q.y, q.z).multiply(S).multiply(new THREE.Matrix4().makeTranslation(-q.x, -q.y, -q.z)).multiply(M)); o.s.instanceMatrix.needsUpdate = true; }
  }
  // raw wood showing down in the slot the saw is making, u metres up from the cut end
  kerf(d, u) { const o = this.get(d), y = (d.cut + u) / d.h, [q] = this.f.stemAt(d.k, y), k = q[2] * .985; o.e[1].visible = true; o.e[1].matrix.copy(o.M).multiply(this.m.compose(V(q[0], y, q[1]), new THREE.Quaternion(), V(k, 1, k))); return o; }
  // the two faces of the notch: flat below, sloping above
  notch(d, o, fx, fz) {
    const h = d.h, y = d.cut / h, c = d.no / h, p = [], uv = [], ix = []; for (const [cx, cz, r] of this.f.stemAt(d.k, y)) for (const s of [0, 1]) { const b = p.length / 3, k0 = cx * fx + cz * fz, R = r * 1.01, k = Math.min(.999, Math.max(-.999, (c - k0) / R)), A = Math.acos(k), n = 14; for (let i = 0; i <= n; i++) { const a = -A + 2 * A * i / n, i1 = Math.cos(a) * R, j = Math.sin(a) * R, u = i1 + k0; p.push(cx + fx * i1 - fz * j, y + (s ? Math.max(0, u - c) * .9 : .00005), cz + fz * i1 + fx * j); uv.push(.5 + Math.cos(a) * .47, .5 + Math.sin(a) * .47); if (i > 1) ix.push(b, b + i - 1, b + i); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); g.computeVertexNormals(); o.cut.geometry.dispose(); o.cut.geometry = g;
  }
  // what stays in the ground: the foot of the same trunk, a step where the two cuts met, and torn fibre along the hinge
  stump(d, o) {
    const h = d.h, top = d.cut / h, S = new THREE.Group(), [fx, fz] = this.loc(d, Math.sin(d.a), Math.cos(d.a)), c = d.no / h, step = .03 / h; o.stump = S; const P = [], C = [], U1 = [], ix = [], lay = [2, 3, 8, 11].includes(d.k) ? 1 : d.k === 9 ? 2 : 0; const E = { p: [], uv: [], ix: [] };
    for (const s of this.f.geos[d.k].stems) {
      const at = v => { let i = 1; while (i < s.length - 1 && s[i][1] < v) i++; const a = s[i - 1], b = s[i], t = Math.min(1, Math.max(0, (v - a[1]) / (b[1] - a[1]))), q = j => (a[j] || 0) + ((b[j] || 0) - (a[j] || 0)) * t; return [q(0), q(2), q(3), q(5), q(4) || 1]; }, N = 22, R = Math.max(...s.map(q => q[3])), Y = [0, .3, .65, 1].map(t => t * top), k1 = at(top), k0 = k1[0] * fx + k1[1] * fz, hi = (x, z) => x * fx + z * fz > c ? 0 : step;
      Y.forEach((y, j) => { const q = at(y), b = P.length / 3; for (let i = 0; i <= N; i++) { const a = i / N * 6.2832, w = 1 + (q[3] || 0) * Math.cos(a * 5), x = q[0] + Math.cos(a) * q[2] * w, z = q[1] + Math.sin(a) * q[2] * w; P.push(x, y + (j === 3 ? hi(x, z) : 0), z); C.push(q[4], R, lay); U1.push(i / N, y); if (j && i < N) { const e = b - N - 1 + i; ix.push(e, b + i, e + 1, e + 1, b + i, b + i + 1); } } });
      for (const up of [0, 1]) { const b = E.p.length / 3, A = Math.acos(Math.min(.99, Math.max(-.99, (c - k0) / k1[2]))), n = 18, a0 = up ? A : -A, a1 = up ? 6.2832 - A : A, y = top + (up ? step : 0); for (let i = 0; i <= n; i++) { const a = a0 + (a1 - a0) * i / n, i1 = Math.cos(a) * k1[2], j = Math.sin(a) * k1[2]; E.p.push(k1[0] + fx * i1 - fz * j, y, k1[1] + fz * i1 + fx * j); E.uv.push(.5 + Math.cos(a) * .47, .5 + Math.sin(a) * .47); if (i > 1) E.ix.push(b, b + i, b + i - 1); } }
      { const n = 26, w = Math.sqrt(Math.max(0, k1[2] ** 2 - (c - k0) ** 2)), b = E.p.length / 3; for (let i = 0; i <= n; i++) { const j = (i / n * 2 - 1) * w * .95, H = (.012 + .075 * Math.pow(rnd(i, d.h), 2)) / h, i0 = c - k0 - .02 / h; for (const [q, y] of [[i0, top], [i0 + .01 / h * rnd(i, 2), top + step + H]]) { E.p.push(k1[0] + fx * q - fz * j, y, k1[1] + fz * q + fx * j); E.uv.push(.5 + i * .01, .3 + (y - top) * h); } if (i) { const e = b + i * 2; E.ix.push(e - 2, e - 1, e, e, e - 1, e + 1); } } }
    }
    const mk = (p, u, x, c) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); if (c) g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.setIndex(x); g.computeVertexNormals(); return g; }, M = this.pose({ ...d, a: 0 }, [d.x, d.y + d.cut, d.z], 0);
    const a = new THREE.InstancedMesh(mk(P, U1, ix, C), this.stumpM, 1); a.setMatrixAt(0, M); a.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array([.9, .9, .88]), 3); const b = new THREE.Mesh(mk(E.p, E.uv, E.ix), this.grain[d.k]); b.matrixAutoUpdate = false; b.matrix.copy(M); for (const q of [a, b]) { q.layers.set(1); q.castShadow = q.receiveShadow = true; q.frustumCulled = false; S.add(q); } S.add(this.dust(d, d.x, d.z, 1.5 + d.r, 1.5 + d.r, 0)); o.g.add(S);
  }
  // sawdust and chips, draped over the ground
  dust(d, x, z, w, l, a) {
    const n = 7, p = [], uv = [], ix = [], c = Math.cos(a), s = Math.sin(a); for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) { const u = (i / n - .5) * 2 * w, v = (j / n - .5) * 2 * l, X = x + c * u + s * v, Z = z - s * u + c * v; p.push(X - d.x, this.W.stand(X, Z).y + .035, Z - d.z); uv.push(i / n, j / n); if (i < n && j < n) { const e = j * (n + 1) + i; ix.push(e, e + n + 1, e + 1, e + 1, e + n + 1, e + n + 2); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); g.computeVertexNormals(); const m = new THREE.Mesh(g, this.dustM); m.receiveShadow = true; m.renderOrder = 1; m.layers.set(1); return m;
  }
  // rounds and split wood on the ground, for the trees near you. L: { rounds: [{ x, y, z, r, a, up, k }], splits: [{ x, y, z, a, e }] }
  lay(L, x, z) {
    this.at = [x, z]; const m = this.m, q = new THREE.Quaternion(), e = new THREE.Euler(), p = V(), s = V(1, 1, 1), n = Math.min(70, L.rounds.length); for (let i = 0; i < n; i++) { const o = L.rounds[i]; m.compose(p.set(o.x - x, o.y, o.z - z), q.setFromEuler(e.set((1 - o.up) * Math.PI / 2, o.a, 0, 'YXZ')), s.set(o.r, RL, o.r)); this.R0.setMatrixAt(i, m); this.R1.setMatrixAt(i, m); const c = WOOD[o.k]; this.R1.instanceColor.setXYZ(i, c[0] * .82, c[1] * .82, c[2] * .82); }
    s.set(1, 1, 1); const k = Math.min(420, L.splits.length); for (let i = 0; i < k; i++) { const o = L.splits[i]; this.S.setMatrixAt(i, m.compose(p.set(o.x - x, o.y, o.z - z), q.setFromEuler(e.set(Math.PI / 2, o.a, o.e, 'YXZ')), s)); } this.R0.count = this.R1.count = n; this.S.count = k; for (const o of [this.R0, this.R1, this.S]) o.instanceMatrix.needsUpdate = true; this.R1.instanceColor.needsUpdate = true;
  }
  // the truck's bed: split wood from the cab back, rounds from the tailgate forward
  bed(truck, b) {
    if (!this.bedS.parent) truck.body.add(this.bedS, this.bedR, this.bedE); const m = this.m, q = new THREE.Quaternion(), e = new THREE.Euler(), p = V(), s = V(1, 1, 1), at = i => [(i % 4 - 1.5) * .4, -.97 - (i / 4 | 0) * .365]; for (let i = 0; i < b.s; i++) { const [x, z] = at(i / 6 | 0), j = i % 6; this.bedS.setMatrixAt(i, m.compose(p.set(x + (rnd(i, 1) - .5) * .03, 1.3 + (j / 2 | 0) * .125, z + (j % 2 - .5) * .175), q.setFromEuler(e.set(rnd(i, 2) * .1, (rnd(i, 3) - .5) * .12, Math.PI / 2 + (j % 2 ? Math.PI : 0) * 0 + (rnd(i, 4) > .5 ? Math.PI : 0), 'YXZ')), s.set(1, .95, 1))); }
    b.r.forEach((r, i) => { const [x, z] = at(19 - i), w = Math.min(.19, r); m.compose(p.set(x, 1.235 + RL / 2, z), q.setFromEuler(e.set(0, i * 2.4, 0)), s.set(w, RL, w)); this.bedR.setMatrixAt(i, m); this.bedE.setMatrixAt(i, m); this.bedE.instanceColor.setXYZ(i, .68, .54, .36); }); this.bedS.count = b.s; this.bedR.count = this.bedE.count = b.r.length; for (const o of [this.bedS, this.bedR, this.bedE]) o.instanceMatrix.needsUpdate = true; this.bedE.instanceColor.needsUpdate = true; truck.load = Math.min(1, b.s / 120 + b.r.length / 20);
  }
  toss(from, to, d = .6) { const f = this.fly.reduce((a, b) => b.t - (b.d || 0) > a.t - (a.d || 0) ? b : a); Object.assign(f, { t: 0, d, from, to, w: 3 + 5 * Math.random() }); f.m.visible = true; }
  // things in the air, and keeping every piece where it belongs as the world shifts
  draw(dt, org, me) {
    for (const [d, o] of this.live) { o.g.position.set(d.x - org.x, 0, d.z - org.z); const D = Math.hypot(d.x - me.x, d.z - me.z); o.g.visible = D < 420; if (o.stump) o.stump.visible = D < 110; } for (const q of [this.R0, this.R1, this.S]) q.position.set(this.at[0] - org.x, 0, this.at[1] - org.z);
    for (const f of this.fly) { if (!f.m.visible) continue; f.t += dt; const t = f.t / f.d; if (t >= 1) { f.m.visible = false; continue; } const k = i => f.from[i] + (f.to[i] - f.from[i]) * t; f.m.position.set(k(0) - org.x, k(1) + Math.sin(t * Math.PI) * .7, k(2) - org.z); f.m.rotation.set(f.t * f.w, f.w, Math.PI / 2); }
    const w = this.wd; if (w.t < 1.6) { w.t += dt; w.vy -= 9.8 * dt; w.x += w.vx * dt; w.z += w.vz * dt; w.y += w.vy * dt; if (w.y < w.g) { w.y = w.g; w.vy *= -.25; w.vx *= .5; w.vz *= .5; w.s *= .4; } w.r += w.s * dt; this.wedge.visible = true; this.wedge.position.set(w.x - org.x, w.y, w.z - org.z); this.wedge.rotation.set(w.r, w.a, .2); this.wedge.scale.setScalar(w.k).multiplyScalar(Math.min(1, (1.6 - w.t) * 3)); } else this.wedge.visible = false;
  }
}
