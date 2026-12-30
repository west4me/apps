// You, seen from behind: the body, its clothes and pack, and how it moves. Where the camera goes is in main.js.
import * as THREE from './three.module.min.js';
import { patch } from './gfx.js?v=15';
import { Heap } from './cabin.js?v=15';
const PI = Math.PI, V = (x, y, z) => new THREE.Vector3(x, y, z), clamp = (x, a, b) => Math.min(b, Math.max(a, x)), damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt)), sm = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); }, mix = (a, b, t) => a + (b - a) * t;
// colors are linear light. The canoe paddler in rigs.js wears the same clothes.
const JACKET = [.068, .078, .058], SEAM = [.045, .053, .04], PANT = [.075, .068, .055], BOOT = [.12, .062, .03], SOLE = [.2, .135, .07], CAP = [.2, .04, .024], SKIN = [.36, .2, .13], HAIR = [.055, .033, .02], PACK = [.2, .115, .042], LID = [.155, .086, .03], LEATHER = [.085, .04, .018], ROLL = [.09, .1, .075], STEEL = [.32, .33, .33], DARK = [.02, .02, .02];
const THIGH = .43, SHIN = .41, HIP = .93, ANKLE = .09;
// joints at rest: name, parent, position. +z is ahead, +x is your left.
const JOINTS = [['hips', -1, 0, .96, 0], ['spine', 0, 0, 1.09, 0], ['chest', 1, 0, 1.27, 0], ['head', 2, 0, 1.53, .005], ['pack', 2, 0, 1.4, -.12],
  ['armL', 2, .18, 1.425, -.01], ['foreL', 5, .215, 1.145, -.015], ['handL', 6, .232, .9, .005], ['armR', 2, -.18, 1.425, -.01], ['foreR', 8, -.215, 1.145, -.015], ['handR', 9, -.232, .9, .005],
  ['legL', -1, .095, HIP, 0], ['shinL', 11, .095, HIP - THIGH, 0], ['footL', 12, .095, ANKLE, 0], ['legR', -1, -.095, HIP, 0], ['shinR', 14, -.095, HIP - THIGH, 0], ['footR', 15, -.095, ANKLE, 0]];
const B = Object.fromEntries(JOINTS.map((j, i) => [j[0], i]));

// a tube of rounded cross sections: each ring is [y, x, z, half width, half depth, squareness]
function loft(rings, seg = 20, sub = 4, fold) {
  rings = rings.map(r => r.length > 5 ? r : [...r, 2]); const p = [], ix = [], R = [], cr = (a, b, c, d, t) => .5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);
  for (let i = 0; i < rings.length - 1; i++) for (let k = 0; k < sub; k++) { const g = n => rings[clamp(n, 0, rings.length - 1)]; R.push(rings[i].map((_, c) => cr(g(i - 1)[c], g(i)[c], g(i + 1)[c], g(i + 2)[c], k / sub))); } R.push(rings.at(-1));
  for (const [y, x, z, a, b, n = 2] of R) for (let j = 0; j < seg; j++) { const t = j / seg * 2 * PI, c = Math.cos(t), s = Math.sin(t), q = Math.pow(Math.pow(Math.abs(c), n) + Math.pow(Math.abs(s), n), -1 / n), f = fold ? 1 + fold(t, y) : 1; p.push(x + c * q * Math.max(a, .001) * f, y, z + s * q * Math.max(b, .001) * f); }
  const up = R.at(-1)[0] > R[0][0]; for (let i = 0; i < R.length - 1; i++) for (let j = 0; j < seg; j++) { const a = i * seg + j, b = i * seg + (j + 1) % seg, c = a + seg, d = b + seg; up ? ix.push(a, c, b, b, c, d) : ix.push(a, b, c, b, d, c); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix); g.computeVertexNormals(); return g;
}
// everything goes in one mesh; every point remembers which joints move it
class Suit extends Heap {
  constructor() { super(); this.i = []; this.w = []; }
  on(b) { this.b = b; return this; }     // a joint number, or (x, y, z) => [joint, joint, share of the second]
  put(...a) { const n = this.p.length; super.put(...a); for (let i = n; i < this.p.length; i += 3) { const [q, r, t] = typeof this.b === 'function' ? this.b(this.p[i], this.p[i + 1], this.p[i + 2]) : [this.b, 0, 0]; this.i.push(q, r, 0, 0); this.w.push(1 - t, t, 0, 0); } return this; }
}
function dress() {
  const h = new Suit(), cyl = (a, b, l, n = 14) => new THREE.CylinderGeometry(a, b, l, n), ball = (r, x = 1, y = 1, z = 1) => new THREE.SphereGeometry(r, 18, 14).scale(x, y, z), tube = (P, r, n = 24) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(P.map(q => V(...q))), n, r, 8);
  const body = (x, y) => y < 1.12 ? [B.hips, B.spine, sm(.99, 1.12, y)] : [B.spine, B.chest, sm(1.14, 1.3, y)];
  // jacket: hem, waist, shoulders, collar
  const crease = (t, y) => .018 * Math.sin(y * 46 + Math.sin(t * 2) * 2.2) * sm(1.3, 1.05, y) + .012 * Math.sin(t * 5 + y * 20);
  h.on(body).put(loft([[.86, 0, 0, .15, .108, 2.2], [.862, 0, 0, .187, .132, 2.3], [.9, 0, 0, .188, .134, 2.3], [1, 0, 0, .18, .128, 2.3], [1.08, 0, 0, .172, .122, 2.3], [1.2, 0, 0, .186, .13, 2.4], [1.32, 0, -.002, .2, .134, 2.5], [1.41, 0, -.006, .192, .122, 2.4], [1.462, 0, -.008, .135, .096, 2.1], [1.5, 0, -.002, .078, .078]], 28, 4, crease), JACKET);
  h.on(body).put(loft([[.858, 0, 0, .189, .134, 2.3], [.888, 0, 0, .191, .137, 2.3]], 28, 2), SEAM); h.on(B.chest).put(loft([[1.475, 0, .004, .083, .082], [1.52, 0, .008, .076, .077], [1.56, 0, .012, .075, .076], [1.552, 0, .012, .064, .064]], 20, 3), SEAM);
  h.on(body); for (let i = 0; i < 9; i++) h.box(.014, .064, .008, SEAM, 0, .9 + i * .064, .134 - (i > 7 ? .014 : i > 6 ? .004 : i < 2 ? -.002 : .002)); for (const e of [-1, 1]) h.box(.1, .012, .012, SEAM, e * .095, 1.02, .122, 0, e * .3);
  for (const [e, A, F, H] of [[1, B.armL, B.foreL, B.handL], [-1, B.armR, B.foreR, B.handR]]) {
    const wr = (t, y) => .035 * Math.sin(y * 70 + Math.sin(t + e) * 2.4) * (sm(1.28, 1.15, y) * sm(1.0, 1.12, y) + .35) + .012 * Math.sin(t * 3 + y * 33);
    h.on((x, y) => y > 1.3 ? [B.chest, A, sm(1.485, 1.4, y) * sm(.12, .175, Math.abs(x)) * .98 + .02] : [A, F, sm(1.2, 1.09, y)]).put(loft([[1.475, e * .125, -.008, .02, .02], [1.462, e * .155, -.008, .055, .06], [1.42, e * .18, -.009, .068, .074], [1.35, e * .193, -.011, .064, .07], [1.25, e * .204, -.014, .057, .062], [1.145, e * .215, -.015, .054, .058], [1.05, e * .222, -.01, .05, .053], [.95, e * .229, -.002, .043, .046], [.905, e * .231, .003, .041, .044], [.9, e * .231, .003, .034, .036]], 16, 4, wr), JACKET);
    h.on(F).put(loft([[.932, e * .23, .001, .044, .047], [.904, e * .231, .003, .044, .047]], 16, 2), SEAM);
    // hands, a little curled
    h.on(H).put(ball(.041, .52, 1.12, .95), SKIN, e * .234, .862, .01); h.put(cyl(.026, .028, .05), SKIN, e * .232, .895, .005); for (let i = 0; i < 4; i++) { h.put(new THREE.CapsuleGeometry(.0092, .03, 3, 8), SKIN, e * .234, .815 + Math.abs(i - 1.4) * .004, -.016 + i * .0185, -.12, 0, e * -.12); h.put(new THREE.CapsuleGeometry(.0086, .022, 3, 8), SKIN, e * .226, .784 + Math.abs(i - 1.4) * .005, -.012 + i * .0185, -.2, 0, e * -.6); } h.put(new THREE.CapsuleGeometry(.0105, .034, 3, 8), SKIN, e * .222, .848, .048, -.55, 0, e * -.25);
  }
  // work pants tucked into brown rubber boots, the kind everyone here wears
  for (const [e, L, S, F] of [[1, B.legL, B.shinL, B.footL], [-1, B.legR, B.shinR, B.footR]]) {
    const X = e * .095, wr = (t, y) => .03 * Math.sin(y * 58 + Math.sin(t * 2 + e) * 2) * (sm(.64, .52, y) * sm(.38, .48, y) + .25) + .012 * Math.sin(t * 4 + y * 25);
    h.on((x, y) => y > .84 ? [B.hips, L, sm(1.0, .86, y)] : [L, S, sm(.56, .44, y)]).put(loft([[.99, X * .8, 0, .06, .09], [.95, X * .9, -.004, .088, .114], [.86, X, -.004, .096, .108], [.75, X, 0, .087, .095], [.62, X, .004, .073, .08], [.5, X, .006, .066, .073], [.42, X, -.004, .066, .074], [.34, X, -.008, .068, .076], [.325, X, -.008, .058, .064]], 18, 4, wr), PANT);
    h.on((x, y) => [S, F, sm(.17, .08, y) * .85]).put(loft([[.352, X, -.008, .062, .07], [.356, X, -.008, .073, .081], [.33, X, -.008, .072, .08], [.24, X, -.006, .063, .07], [.15, X, -.002, .054, .064], [.1, X, .006, .053, .07], [.05, X, .012, .05, .08], [.02, X, .012, .048, .08]], 18, 3, (t, y) => .02 * Math.sin(y * 90 + t) * sm(.2, .1, y)), BOOT); h.on(S).put(loft([[.357, X, -.008, .0745, .0825], [.335, X, -.008, .074, .082]], 18, 2), SOLE);
    const foot = (y, a, b, n, z) => [y, X, z, a, b, n]; h.on(F).put(loft([foot(.018, .047, .13, 2.5, .052), foot(.045, .05, .135, 2.5, .052), foot(.075, .047, .125, 2.4, .045), foot(.105, .038, .09, 2.2, .025), foot(.13, .03, .05, 2, .005)], 22, 3), BOOT); h.put(loft([foot(0, .046, .13, 2.6, .053), foot(.002, .052, .139, 2.6, .053), foot(.024, .053, .14, 2.6, .053), foot(.027, .045, .13, 2.6, .053)], 22, 2), SOLE); h.box(.09, .02, .07, SOLE, X, .004, -.045);
  }
  // head: jaw, face, hair at the neck, and a red wool cap
  h.on(B.head).put(cyl(.05, .056, .1), SKIN, 0, 1.55, .008); h.put(loft([[1.555, 0, .05, .02, .02], [1.565, 0, .042, .046, .046], [1.6, 0, .03, .064, .072], [1.65, 0, .02, .074, .09], [1.7, 0, .012, .077, .096], [1.75, 0, .008, .071, .088], [1.78, 0, .004, .04, .05]], 22, 3), SKIN);
  h.put(ball(.0125, .85, 1.9, .8), SKIN, 0, 1.668, .106, -.2); h.put(ball(.0125, 1.25, .85, 1), SKIN, 0, 1.65, .111); h.box(.04, .005, .006, [.22, .085, .065], 0, 1.612, .0985); for (const e of [-1, 1]) { h.put(ball(.0125, 1.25, .8, .7), [.55, .53, .5], e * .031, 1.682, .097); h.put(ball(.0062), [.035, .028, .02], e * .031, 1.682, .1062); h.box(.032, .007, .009, HAIR, e * .032, 1.703, .1035, 0, 0, e * -.1); h.put(ball(.019, .45, 1.2, .8), SKIN, e * .078, 1.66, .008); }
  h.put(loft([[1.548, 0, -.022, .045, .045], [1.575, 0, -.018, .064, .066], [1.64, 0, -.012, .079, .084], [1.7, 0, -.008, .081, .09]], 20, 3), HAIR);
  const rib = (t, y) => .012 * Math.sin(t * 26), knit = (t, y) => .012 * Math.sin(t * 26) + .006 * Math.sin(y * 420); h.put(loft([[1.712, 0, .006, .07, .088], [1.7, 0, .006, .089, .107], [1.72, 0, .006, .091, .109], [1.75, 0, .005, .0895, .107], [1.755, 0, .005, .083, .1]], 52, 2, rib), CAP.map(v => v * .72)); h.put(loft([[1.745, 0, .005, .084, .101], [1.78, 0, .001, .081, .096], [1.812, 0, -.006, .062, .074], [1.83, 0, -.012, .033, .038], [1.834, 0, -.014, .001, .001]], 52, 5, knit), CAP);
  // canvas pack: body, lid, front pocket, straps, bedroll, bottle, and a rod tube down the side
  h.on(B.pack); const bulge = (t, y) => .014 * Math.sin(y * 31 + Math.sin(t) * 1.7) + .012 * Math.sin(t * 3 + y * 14); h.put(loft([[1.02, 0, -.235, .11, .075, 3], [1.03, 0, -.238, .145, .1, 3.2], [1.1, 0, -.245, .156, .112, 3.4], [1.28, 0, -.248, .162, .116, 3.4], [1.45, 0, -.24, .16, .11, 3.2], [1.56, 0, -.232, .146, .1, 3], [1.6, 0, -.23, .11, .08, 2.6]], 30, 4, bulge), PACK);
  h.put(loft([[1.545, 0, -.238, .15, .11, 3], [1.548, 0, -.24, .172, .128, 3.2], [1.6, 0, -.24, .17, .126, 3], [1.645, 0, -.234, .14, .1, 2.6], [1.662, 0, -.23, .08, .055, 2.2], [1.664, 0, -.23, .001, .001]], 30, 3, bulge), LID); h.put(loft([[1.09, 0, -.355, .08, .02, 3], [1.1, 0, -.36, .112, .042, 3.2], [1.2, 0, -.366, .118, .05, 3.2], [1.32, 0, -.362, .114, .044, 3], [1.345, 0, -.354, .09, .02, 2.6]], 24, 3, bulge), PACK.map(v => v * .88)); h.box(.21, .07, .012, LID, 0, 1.325, -.406, .14); h.put(ball(.012, 1, 1, .5), STEEL, 0, 1.302, -.418);
  for (const e of [-1, 1]) { h.put(tube([[e * .075, 1.6, -.36], [e * .076, 1.5, -.366], [e * .076, 1.43, -.366], [e * .076, 1.36, -.364]], .0085, 10), LEATHER); h.box(.03, .026, .012, STEEL, e * .076, 1.47, -.372); h.put(tube([[e * .1, 1.03, -.16], [e * .163, 1.14, -.2], [e * .17, 1.14, -.29], [e * .1, 1.14, -.365]], .007, 14), LEATHER);
    h.on(B.chest).put(tube([[e * .085, 1.5, -.14], [e * .1, 1.5, -.05], [e * .104, 1.468, .06], [e * .106, 1.39, .125], [e * .112, 1.28, .137], [e * .135, 1.17, .115], [e * .185, 1.1, .02], [e * .17, 1.07, -.14]], .0175, 34), LEATHER.map(v => v * 1.15)); h.on(B.pack); }
  h.put(tube([[-.106, 1.345, .134], [0, 1.34, .15], [.106, 1.345, .134]], .007, 10), LEATHER); h.on(B.hips).put(loft([[1.0, 0, 0, .186, .134, 2.3], [1.002, 0, 0, .194, .142, 2.3], [1.038, 0, 0, .192, .14, 2.3], [1.04, 0, 0, .182, .13, 2.3]], 28, 2), LEATHER); h.box(.05, .034, .014, STEEL, 0, 1.02, .143);
  h.on(B.pack); h.put(new THREE.CapsuleGeometry(.072, .3, 8, 20), ROLL, 0, .965, -.255, 0, 0, PI / 2); for (const e of [-1, 1]) { h.put(new THREE.TorusGeometry(.0735, .0065, 6, 22), LEATHER, e * .095, .965, -.255, 0, PI / 2); h.put(new THREE.TorusGeometry(.04, .006, 5, 14), ROLL.map(v => v * .7), e * .222, .965, -.255, 0, PI / 2); }
  h.put(cyl(.036, .036, .19, 16), STEEL, .192, 1.19, -.245); h.put(cyl(.02, .034, .03, 14), STEEL, .192, 1.3, -.245); h.put(cyl(.019, .019, .03, 12), DARK, .192, 1.328, -.245); h.put(loft([[1.08, .188, -.245, .036, .06, 2.6], [1.2, .19, -.245, .043, .066, 2.6]], 16, 3), LID);
  h.put(cyl(.022, .022, .74, 14), [.045, .075, .05], -.196, 1.42, -.255, .05, 0, -.03); for (const y of [1.05, 1.79]) h.put(cyl(.0245, .0245, .03, 14), [.42, .29, .1], -.196 + (y - 1.42) * .03, y, -.255 + (y - 1.42) * .05, .05, 0, -.03); for (const y of [1.2, 1.5]) h.put(new THREE.TorusGeometry(.0245, .005, 6, 16), LEATHER, -.196 + (y - 1.42) * .03, y, -.255 + (y - 1.42) * .05, PI / 2);
  return h;
}
const mat = () => patch(new THREE.MeshLambertMaterial({ vertexColors: true }), s => {
  s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vB;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvB=position;');
  s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vB;uniform sampler2D uNoise;uniform float uWet;')
    .replace('#include <color_fragment>', '#include <color_fragment>\nvec2 cq=vec2(vB.x+vB.z*.7,vB.y);float wv=texture2D(uNoise,cq*9.).r,wr=texture2D(uNoise,cq*2.3).g;diffuseColor.rgb*=(.7+.36*wv+.26*wr)*(1.-.22*uWet);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.06,.047,.032),smoothstep(.34,.02,vB.y)*smoothstep(.4,.7,wr)*.55);');
}, 'player');

export class Player {
  constructor(scene) {
    const h = dress(), m = h.mesh(null), g = m.geometry; g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(h.i, 4)); g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(h.w, 4)); const G = this.o = new THREE.Group(), s = this.m = new THREE.SkinnedMesh(g, mat()), at = JOINTS.map(j => V(j[2], j[3], j[4]));
    const bones = this.b = JOINTS.map(() => new THREE.Bone()); JOINTS.forEach((j, i) => { bones[i].position.copy(at[i]); if (j[1] >= 0) { bones[i].position.sub(at[j[1]]); bones[j[1]].add(bones[i]); } else s.add(bones[i]); }); G.add(s); s.updateMatrixWorld(true); s.bind(new THREE.Skeleton(bones)); s.castShadow = s.receiveShadow = true; s.frustumCulled = false; G.rotation.order = 'YXZ'; G.visible = false; scene.add(G);
    this.lean = this.side = this.pk = this.pv = this.hy = this.hp = 0; this.dh = [0, 0]; this.swim = 0; this.air = 0; this.cl = 0; this.v0 = 0; this.f0 = 0; this.turn = 0;
  }
  // how far one step reaches at this speed, so the feet stay put on the ground
  static step(v) { return clamp(.41 + .195 * v, .45, 1.55); }
  // s: x y z, yaw (body), v, ph (steps, pi each), ground (x, z) => height, look yaw and pitch relative to the body, dip, air, vy, swim
  draw(org, t, dt, s) {
    const b = this.b, G = this.o, v = s.v, R = (n, x, y = 0, z = 0) => b[n].rotation.set(x, y, z), k = sm(.05, .9, v), run = sm(2.7, 4.3, v), ph = s.ph / (2 * PI), D = mix(.6, .37, run), reach = Player.step(v) * 2 * D * k, sw = this.swim = damp(this.swim, s.swim ? 1 : 0, 4, dt), air = this.air = damp(this.air, s.air ? 1 : 0, s.air ? 14 : 20, dt), c = Math.cos(s.ph), n = Math.sin(s.ph), cl = this.cl = damp(this.cl, s.climb ? 1 : 0, 16, dt);
    G.position.set(s.x - org.x, s.y, s.z - org.z); G.rotation.set(0, s.yaw, 0); const S = Math.sin(s.yaw), C = Math.cos(s.yaw), tr = clamp(Math.atan2(Math.sin(s.yaw - this.f0), Math.cos(s.yaw - this.f0)) / Math.max(dt, .004), -6, 6); this.f0 = s.yaw; this.turn = damp(this.turn, tr, 8, dt); const spin = (1 - k) * clamp(Math.abs(this.turn) / 2.5, 0, 1);
    // the body tips into a start and back against a stop, and leans into hills and turns
    const acc = clamp((v - this.v0) / Math.max(dt, .004), -9, 9); this.v0 = v; const rise = s.ground ? clamp(s.ground(s.x + S * .45, s.z + C * .45) - s.ground(s.x - S * .45, s.z - C * .45), -.8, .8) / .9 : 0; this.lean = damp(this.lean, acc * .032 + (.045 + rise * .28) * k + run * .13, 7, dt); this.side = damp(this.side, -this.turn * .035 * k * Math.min(2, v), 6, dt);
    // feet: heel lands ahead, the foot stays put while you pass over it, then pushes off and swings
    const feet = [0, 1].map(i => { const q = ((ph + (i ? 0 : .5)) % 1 + 1) % 1, e = i ? -1 : 1; let z, y = 0, a; if (q < D) { const u = q / D; z = reach * (.5 - u); a = -.32 * (1 - sm(0, .2, u)) * (1 - run * .6) + .85 * sm(.6, 1, u); } else { const u = (q - D) / (1 - D), w = u * u * (3 - 2 * u); z = reach * (w - .5); y = Math.sin(PI * Math.pow(u, .85)) * mix(.075, .27, run) * (1 - .3 * u); a = mix(.85, -.32 * (1 - run * .6), sm(0, .8, u)) + run * .35 * Math.sin(PI * u); } a *= k; y = y * k + Math.max(0, Math.sin(a)) * .13 + (q >= D ? Math.sin((q - D) / (1 - D) * PI) * .07 * spin : 0); return { e, z: z + (1 - k) * (i ? .045 : -.05), y, a, x: e * mix(.112, .075, k) }; });
    let low = 0; feet.forEach((f, i) => { const g = s.ground && !s.air && !s.swim && !s.climb ? clamp(s.ground(s.x + S * f.z + C * f.x, s.z + C * f.z - S * f.x) - s.y, -.42, .42) : 0; this.dh[i] = damp(this.dh[i], g, 18, dt); low = Math.min(low, this.dh[i]); });
    const beat = Math.cos((ph - D / 2) * 4 * PI), bounce = k * mix(.018 * beat - .022, -.045 * beat - .035, run), br = Math.sin(t * 1.55), shift = Math.sin(t * .31) * (1 - k); this.hy = damp(this.hy, low * .92, 14, dt);
    const hy = HIP + .03 + bounce + this.hy - (s.dip || 0) * 1.25 - (s.crouch || 0) * .24, crouch = clamp((HIP - hy) * 1.1, 0, .5), hips = b[B.hips]; hips.position.set(shift * .018 + n * -.014 * k, mix(hy, 1.3, sw), mix(-crouch * .16, -.25, sw)); hips.rotation.set(mix(this.lean * .55 + crouch * .5, 1.12 + Math.sin(t * 2.6) * .05, sw), -c * .1 * k, this.side + n * .035 * k + shift * .02);
    // legs, solved from the hip to wherever the foot is
    const hq = this.hq ||= V(); feet.forEach((f, i) => { const L = i ? B.legR : B.legL, leg = b[L]; hq.set(f.e * .095, -.03, 0).applyEuler(hips.rotation).add(hips.position); leg.position.copy(hq); const ty = ANKLE + f.y + this.dh[i], dy = hq.y - ty, dz = f.z - hq.z, d = clamp(Math.hypot(dy, dz), .3, THIGH + SHIN - .003), al = Math.acos(clamp((THIGH * THIGH + d * d - SHIN * SHIN) / (2 * THIGH * d), -1, 1)), kn = PI - Math.acos(clamp((THIGH * THIGH + SHIN * SHIN - d * d) / (2 * THIGH * SHIN), -1, 1)); let th = -Math.atan2(dz, dy) - al, sh = kn, ft = f.a - th - sh - clamp(rise, -.6, .6) * .7 * (1 - Math.min(1, f.y * 9));
      if (cl > .01) { const lead = i ? sm(.2, .5, s.climb) * (1 - sm(.62, .9, s.climb)) : sm(.42, .7, s.climb) * (1 - sm(.8, 1, s.climb)); th = mix(th, i ? -1.75 : -1.05, lead * cl); sh = mix(sh, i ? 1.9 : 1.7, lead * cl); ft = mix(ft, .25, lead * cl); }
      if (air > .01) { const up = i ? -.75 : -.3; th = mix(th, up, air); sh = mix(sh, i ? 1.1 : .7, air); ft = mix(ft, .35, air); } if (sw > .01) { const q = (t * .55 + .1) % 1, dr = sm(0, .4, q) * (1 - sm(.45, .68, q)); th = mix(th, .95 - dr * 1.15, sw); sh = mix(sh, .15 + dr * 1.55, sw); ft = mix(ft, .7 - dr * .7, sw); }
      leg.rotation.set(th, 0, Math.atan2(f.x - hq.x, Math.max(.3, dy)) * (1 - sw)); R(L + 1, sh); R(L + 2, clamp(ft, -.9, 1.1)); });
    // back, head and the pack, which lags a little and settles
    R(B.spine, this.lean * .3 + crouch * .25 + cl * .42 * Math.sin(PI * clamp((s.climb || 0) * 1.15, 0, 1)), c * .05 * k); R(B.chest, this.lean * .2 + br * .012 * (1 - k) + .02 - sw * .2, c * .11 * k * (1 + run * .4), -n * .025 * k); this.pv += ((-this.pk) * 190 - this.pv * 13 - acc * 1.1 + beat * k * mix(1.6, 5, run) + (s.dip || 0) * 60) * dt; this.pk = clamp(this.pk + this.pv * dt, -.09, .09); b[B.pack].rotation.set(this.pk, 0, n * .022 * k); b[B.pack].scale.setScalar(1);
    let ly = s.look ?? 0; if (Math.abs(ly) > 2.1) ly = 0; this.hp = damp(this.hp, clamp(ly, -1, 1), 5, dt); R(B.head, clamp(-(s.pitch || 0) * .55, -.45, .5) - this.lean * .75 - crouch * .5 - sw * .75 + br * .008, this.hp * .85 - c * .06 * k + Math.sin(t * .43) * .05 * (1 - k), this.hp * .06);
    // arms swing against the legs; elbows fold for a run
    for (const [e, A] of [[1, B.armL], [-1, B.armR]]) { const q = c * e, fw = mix(.34, .72, run) * k; let ax = q * -fw + .05 + this.lean * -.6 + br * .012, ay = 0, az = e * (.1 + .05 * run), fx = -.2 - .16 * k - 1.25 * run - (q > 0 ? q * .28 * k : 0), fz = -e * .05 - e * .28 * run;
      ax = mix(ax, -.35 - (s.vy || 0) * .05, air); az = mix(az, e * .55, air); fx = mix(fx, -.8, air); if (s.crouch) { ax += s.crouch * .8; fx -= s.crouch * .3; }
      // climbing: both hands go up onto the wood and stay there while the body comes up past them
      if (cl > .01) { const g = clamp((s.high - .45) / .8, -.6, 1), hold = cl * (1 - sm(.72, .95, s.climb || 1)); ax = mix(ax, -.75 - g * .9, hold); az = mix(az, e * .1, hold); fx = mix(fx, -.55 + g * .3, hold); }
      if (sw > .01) { const q2 = (t * .55) % 1, out = sm(.05, .4, q2) * (1 - sm(.5, .85, q2)); ax = mix(ax, -2.5 + out * .7, sw); az = mix(az, e * (.12 + out * 1.0), sw); fx = mix(fx, -.25 - out * .7, sw); }
      R(A, ax, ay, az); R(A + 1, fx, 0, fz); R(A + 2, -.05, 0, 0); }
    this.o.updateMatrixWorld(true);
  }
}
