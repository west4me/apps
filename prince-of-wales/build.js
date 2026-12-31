// Things you build, the leaky roof, her stakes and the tarp camp: shapes only. The rules are in home.js.
import * as THREE from './three.module.min.js';
import { Heap, flameMat } from './cabin.js?v=20';
import { patch } from './gfx.js?v=20';
import { sign } from './aunt.js?v=20';
const rnd = (s => () => (s = Math.imul(s, 1664525) + 1013904223 | 0, (s >>> 0) / 4294967296))(41), NEW = [.27, .165, .08], POLE = [.17, .125, .08], tone = (c, v = .25) => { const k = 1 - v / 2 + rnd() * v; return c.map(x => x * k); };
const RISE = 1.25 / 2.75, TOP = 3.55, ANG = Math.atan(RISE);                      // the cabin roof: ridge height and pitch, from cabin.js
export const roofY = z => TOP - Math.abs(z) * RISE;
export const HOLES = [[-1.35, -1.45], [.35, -1.3], [1.35, 1.25]];                 // where the roof leaks: over the bunk, by the stove, over the table
export const SMOKE = { u: -5.5, w: .7, spot: [-5.5, 2.35] };                       // the smokehouse: its middle, and where you stand
export const DOCK = { u: -1.6, half: .78, a: 13.7, b: 23.2, y: -1.12 };
// boards needed, level needed, where you stand (right of the door, out from the door), what it does for you
export const PROJECTS = {
  shed: ['Woodshed', 12, 2, [4.35, -.2], 'A roof over the woodpile. Dry wood lights more easily and burns longer.'],
  rack: ['Drying rack', 5, 1, [.95, -1.05], 'Hang wet clothes behind the stove. You dry out twice as fast indoors.'],
  smoke: ['Smokehouse', 16, 3, SMOKE.spot, 'Smoke fish and venison over alder. Smoked food keeps all fall, and fresh food only lasts a couple of nights.'],
  bench: ['Porch bench', 6, 3, [1.95, 3], 'Somewhere to sit and look at the lake. A sit gives you back some energy.'],
  dock: ['Dock', 24, 4, [-1.6, 12.6], 'Walk out over the water and cast to deeper fish with dry feet.']
};

// one mesh made of numbered pieces, so it can be shown part-built
function staged(mat, layer, make) { const h = new Heap(), cut = [0]; make(f => { f(h); cut.push(h.p.length / 3); }); const m = h.mesh(mat); m.cut = cut; m.layers.set(layer); m.show = n => { m.visible = n > 0; m.geometry.setDrawRange(0, cut[Math.min(cut.length - 1, Math.max(0, Math.round(n)))]); }; m.show(0); return m; }
const plank = (h, w, t, l, x, y, z, rx, ry, rz) => h.box(w, t, l, tone(NEW), x, y, z, rx, ry, rz);

export function buildHome(mats) {
  const G = new THREE.Group(), flat = mats.flat, add = m => (G.add(m), m), B = G.parts = {};
  // ---- the roof: a hole you can see daylight through, then four fresh shakes over it
  G.holes = HOLES.map(([x, z], i) => {
    const s = Math.sign(z), y = roofY(z), q = new THREE.Group(), blob = (r, e) => { const p = new THREE.Shape(); for (let k = 0; k <= 11; k++) { const a = k / 11 * 6.283, d = r * (k % 11 ? .72 + .5 * Math.abs(Math.sin(k * 2.3 + i * 1.7)) : .9); p[k ? 'lineTo' : 'moveTo'](Math.cos(a) * d * 1.15, Math.sin(a) * d); } return new THREE.ShapeGeometry(p).rotateX(e * Math.PI / 2); };
    const top = new THREE.Mesh(blob(.25, -1), new THREE.MeshBasicMaterial({ color: 0x050606, fog: false })); top.position.set(x, y + .062, z); top.rotation.x = s * ANG; top.layers.set(0); q.add(top);
    const sky = q.sky = new THREE.Mesh(blob(.17, 1), new THREE.MeshBasicMaterial({ color: 0xffffff, fog: false })); sky.position.set(x, y - .125, z); sky.rotation.x = s * ANG; sky.layers.set(1); q.add(sky);
    const ray = q.ray = new THREE.Mesh(new THREE.CylinderGeometry(.13, .34, y - .16, 12, 1, true).translate(0, -(y - .16) / 2, 0), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { a: { value: 0 } }, vertexShader: 'varying vec3 n,v;varying float h;void main(){vec4 p=modelViewMatrix*vec4(position,1.);n=normalMatrix*normal;v=-p.xyz;h=uv.y;gl_Position=projectionMatrix*p;}', fragmentShader: 'varying vec3 n,v;varying float h;uniform float a;void main(){float e=abs(dot(normalize(n),normalize(v)));gl_FragColor=vec4(vec3(.8,.9,1.)*e*e*a*(.25+.75*h),1.);}' })); ray.position.set(x, y - .13, z); ray.layers.set(1); ray.renderOrder = 5; q.add(ray);
    const pool = q.pool = new THREE.Mesh(blob(.3, -1), new THREE.MeshBasicMaterial({ color: 0x1c140c, fog: false, transparent: true, opacity: 0, depthWrite: false })); pool.position.set(x, .034, z); pool.layers.set(1); pool.renderOrder = 2; q.add(pool); G.add(q);
    q.fix = add(staged(flat, 0, u => { for (const [a, b] of [[-.17, .17], [.13, .15], [-.11, -.13], [.18, -.14]]) u(h => plank(h, .3, .026, .44, x + a, y + .085 + .028 * (b < 0), z + b * 1, s * (ANG + .05), rnd() * .08 - .04, 0)); }));
    q.under = add(staged(flat, 1, u => u(h => { plank(h, .62, .025, .22, x, y - .15, z - .1, s * ANG); plank(h, .62, .025, .22, x, y - .15 , z + .13, s * ANG); }))); return q;
  });
  // ---- ladder: leans on the eave below the next hole
  { const h = new Heap(); for (const e of [-.22, .22]) h.box(.055, 3, .055, tone(POLE), e, 1.5, 0); for (let i = 0; i < 9; i++) h.box(.44, .04, .045, tone(NEW), 0, .28 + i * .32, 0); G.ladder = add(h.mesh(flat)); }
  // ---- lantern: hung on the porch when the roof is sound
  { const h = new Heap(); h.put(new THREE.CylinderGeometry(.055, .065, .03, 12), [.04, .06, .05], 0, -.2, 0).put(new THREE.CylinderGeometry(.03, .06, .05, 12), [.04, .06, .05], 0, -.03, 0).put(new THREE.TorusGeometry(.05, .005, 6, 16), [.03, .03, .03], 0, .03, 0); G.lantern = add(h.mesh(flat)); const g = G.glow = new THREE.Mesh(new THREE.CylinderGeometry(.04, .045, .13, 12), new THREE.MeshBasicMaterial({ color: 0, fog: false })); g.position.y = -.12; G.lantern.add(g); G.lantern.position.set(-.35, 1.78, 3.2); }
  // ---- woodshed against the side wall
  B.shed = add(staged(flat, 0, u => {
    for (const z of [-1.85, 1.5]) u(h => { h.box(.09, 1.72, .09, tone(POLE), 4.02, .84, z); h.box(1.3, .07, .07, tone(POLE), 3.45, 1.78, z, 0, 0, -.27); }); u(h => h.box(.08, .08, 3.6, tone(POLE), 4.02, 1.7, -.17)); u(h => h.box(.08, .08, 3.6, tone(POLE), 2.9, 1.99, -.17));
    for (let i = 0; i < 8; i++) u(h => { for (let k = 0; k < 2; k++) plank(h, 1.42, .025, .245, 3.48, 1.9 + rnd() * .012, -1.93 + (i * 2 + k) * .234, 0, 0, -.27); });
  }));
  // ---- drying rack behind the stove, with a shirt and socks once it is done
  B.rack = add(staged(flat, 1, u => { u(h => h.box(.05, 1.6, .05, tone(NEW), .55, .8, -1.8)); u(h => h.box(.05, 1.6, .05, tone(NEW), 1.4, .8, -1.8)); for (const y of [1.55, 1.2]) u(h => h.box(1.05, .035, .035, tone(NEW), .97, y, -1.76)); u(h => { h.box(1, .035, .035, tone(NEW), .97, .8, -1.74); h.box(.42, .5, .02, [.16, .05, .035], .82, 1.29, -1.735, .03); h.box(.13, .3, .02, [.16, .05, .035], .56, 1.37, -1.735, .03, 0, -.25); h.box(.13, .3, .02, [.16, .05, .035], 1.08, 1.37, -1.735, .03, 0, .25); for (const x of [.72, .9]) h.box(.08, .24, .02, [.3, .28, .22], x + .4, 1.07, -1.735); }); }));
  B.bench = add(staged(flat, 0, u => { for (const x of [1.42, 2.4]) u(h => { h.box(.08, .42, .36, tone(POLE), x, .22, 2.55); h.box(.06, .85, .06, tone(POLE), x, .45, 2.36, -.12); }); u(h => plank(h, 1.24, .035, .17, 1.91, .45, 2.47)); u(h => plank(h, 1.24, .035, .17, 1.91, .45, 2.655)); u(h => plank(h, 1.24, .13, .03, 1.91, .68, 2.345, -.12)); u(h => plank(h, 1.24, .13, .03, 1.91, .84, 2.325, -.12)); }));
  B.dock = add(staged(flat, 0, u => { const D = DOCK, n = PROJECTS.dock[1], L = (D.b - D.a) / n; for (let i = 0; i < n; i++) u(h => { const z = D.a + (i + .5) * L; if (i % 6 === 0) { const w = Math.min(6 * L, D.b - D.a - i * L); for (const e of [-.62, .62]) { h.box(.09, .12, w, tone(POLE), D.u + e, D.y - .1, z - L / 2 + w / 2); } } if (i % 6 === 4) for (const e of [-.72, .72]) h.put(new THREE.CylinderGeometry(.07, .08, 3.4, 8), tone(POLE), D.u + e, D.y - 1.5 + (i > 20 ? .55 : 0), z); for (let k = 0; k < 2; k++) plank(h, D.half * 2 + rnd() * .06, .04, L / 2 - .012, D.u + rnd() * .03, D.y - .02, z + (k - .5) * L / 2); }); }));
  // ---------- smokehouse: board and batten, the door standing ajar, racks inside
  B.smoke = add(staged(flat, 0, u => {
    const X = SMOKE.u, Z = SMOKE.w, S = .62, side = (h, y0, y1, e) => { for (let i = 0; i < 5; i++) h.box(.025, y1 - y0, .236, tone(NEW), X + e * (S + .03), (y0 + y1) / 2, Z - .5 + i * .25); };
    for (const [a, b] of [[-S, -S], [S, -S], [-S, S], [S, S]]) u(h => h.box(.085, b > 0 ? 2.05 : 1.85, .085, tone(POLE), X + a, b > 0 ? 1.02 : .92, Z + b)); u(h => { for (const b of [-S, S]) h.box(1.3, .07, .07, tone(POLE), X, .2, Z + b); for (const a of [-S, S]) h.box(.07, .07, 1.3, tone(POLE), X + a, .2, Z); }); u(h => { for (const y of [1.5, 1.72]) for (const a of [-.3, 0, .3]) h.box(.024, .024, 1.24, tone(POLE), X + a, y, Z); });
    u(h => { for (let i = 0; i < 3; i++) plank(h, .236, 1.72, .025, X - .5 + i * .25, .96, Z - S - .03); }); u(h => { for (let i = 3; i < 5; i++) plank(h, .236, 1.72, .025, X - .5 + i * .25, .96, Z - S - .03); }); u(h => side(h, .1, 1.02, -1)); u(h => side(h, 1.02, 1.86, -1)); u(h => side(h, .1, 1.02, 1)); u(h => side(h, 1.02, 1.86, 1));
    u(h => { plank(h, .2, 1.94, .025, X - .53, 1.03, Z + S + .03); plank(h, .2, 1.94, .025, X + .53, 1.03, Z + S + .03); }); u(h => plank(h, .9, .2, .025, X, 1.9, Z + S + .03)); u(h => { for (let i = 0; i < 4; i++) plank(h, .212, 1.66, .025, X - .42 - (i + .5) * .03, .98, Z + S + .06 + (i + .5) * .21, 0, Math.PI / 2 - .15); }); for (const e of [0, 1]) u(h => { for (let i = 0; i < 3; i++) plank(h, .27, .025, 1.66, X - .68 + (e * 3 + i) * .272, 2.09 + i % 2 * .012, Z + .02, -.13); });
  }));
  { const g = new Heap(); g.box(.13, .34, .018, [.42, .15, .07], 0, -.17, 0, .05); g.box(.09, .1, .014, [.36, .12, .055], .008, -.36, .002, .05); G.hang = Array.from({ length: 6 }, (_, i) => { const m = new THREE.Mesh(g.mesh(flat).geometry, patch(new THREE.MeshLambertMaterial({ vertexColors: true }), null, 'cflat')); m.position.set(SMOKE.u - .3 + (i % 3) * .3, i < 3 ? 1.5 : 1.72, SMOKE.w + (i < 3 ? .36 : .02)); m.rotation.y = (i * 7 % 5 - 2) * .12; m.visible = false; return add(m); }); }
  // four pegs and string where something could go
  G.pegs = {}; const pegs = (k, x0, x1, z0, z1, y) => { const h = new Heap(); for (const x of [x0, x1]) for (const z of [z0, z1]) h.box(.035, .34, .035, tone(NEW), x, y + .12, z); for (const z of [z0, z1]) h.box(x1 - x0, .008, .008, [.5, .47, .38], (x0 + x1) / 2, y + .25, z); for (const x of [x0, x1]) h.box(.008, .008, z1 - z0, [.5, .47, .38], x, y + .25, (z0 + z1) / 2); G.pegs[k] = add(h.mesh(flat)); }; pegs('shed', 2.95, 4.05, -1.9, 1.55, 0); pegs('smoke', SMOKE.u - .65, SMOKE.u + .65, SMOKE.w - .65, SMOKE.w + .65, 0); pegs('bench', 1.4, 2.42, 2.38, 2.75, .02); pegs('dock', -2.35, -.85, 13.2, 14.4, -1);
  return G;
}

// ---- her stake: a split cedar post with a sign burned into it and a strip of faded cloth
export function buildStake(mats) {
  const G = new THREE.Group(), h = new Heap(); h.box(.1, 1.45, .07, [.3, .27, .23], 0, .6, 0, 0, 0, .03); h.box(.34, .34, .035, [.4, .35, .28], 0, 1.18, .045, 0, 0, .03); for (let i = 0; i < 3; i++) h.box(.05, .26 + i * .07, .006, [.5, .1, .05], -.09 + i * .035, .82 - i * .03, .05 + i * .012, .1 * i, .3, .25 - i * .2); G.add(h.mesh(mats.flat)); G.faces = {};
  const p = G.face = new THREE.Mesh(new THREE.PlaneGeometry(.3, .3), new THREE.MeshBasicMaterial({ fog: false, transparent: true, depthWrite: false })); p.position.set(0, 1.18, .066); p.rotation.z = .03; G.add(p); G.traverse(o => o.layers.set(0)); G.visible = false;
  G.wear = k => { if (G.k === k) return; G.k = k; G.faces[k] ||= (() => { const c = document.createElement('canvas'); c.width = c.height = 96; sign(c.getContext('2d'), k, 48, 48, 32, '#120b06', 9); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })(); p.material.map = G.faces[k]; p.material.needsUpdate = true; }; return G;
}

// ---- tarp camp: opens toward +z, with a small fire in front
export const TARP = { half: 1.55, back: -1.45, front: 1.15, fire: 2.25 };
// burnt ground with grey flecks, ragged at the edge
function ashes() {
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'), dot = (x, y, r, col) => { const q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, `rgba(${col},.55)`); q.addColorStop(1, `rgba(${col},0)`); g.fillStyle = q; g.fillRect(x - r, y - r, r * 2, r * 2); };
  for (let i = 0; i < 46; i++) { const a = rnd() * 6.283, d = Math.sqrt(rnd()) * 36; dot(64 + Math.cos(a) * d, 64 + Math.sin(a) * d, 9 + rnd() * 13, '9,8,7'); } for (let i = 0; i < 90; i++) { const a = rnd() * 6.283, d = Math.sqrt(rnd()) * 30; dot(64 + Math.cos(a) * d, 64 + Math.sin(a) * d, 1 + rnd() * 3.4, '88,84,78'); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
export function buildTarp(mats) {
  const G = new THREE.Group(), N = 14, M = 10, g = new THREE.PlaneGeometry(1, 1, N, M), P = g.attributes.position; for (let i = 0; i < P.count; i++) { const u = P.getX(i), v = P.getY(i) + .5, sag = Math.sin(v * Math.PI) * (.13 + .05 * Math.cos(u * 6.28)), edge = .1 * Math.cos(u * Math.PI * 2) * v; P.setXYZ(i, u * TARP.half * 2 * (1 - .06 * Math.sin(v * Math.PI)), .12 + 1.62 * Math.pow(v, .82) - sag + .02 * Math.sin(u * 19 + v * 7) + edge * .4, TARP.back + (TARP.front - TARP.back) * v); } g.computeVertexNormals(); const c = new Float32Array(P.count * 3); for (let i = 0; i < P.count; i++) c.set([.045, .13, .24].map(q => q * (.85 + rnd() * .3)), i * 3); g.setAttribute('color', new THREE.BufferAttribute(c, 3));
  const m = mats.flat.clone(); m.onBeforeCompile = mats.flat.onBeforeCompile; m.customProgramCacheKey = mats.flat.customProgramCacheKey; m.side = THREE.DoubleSide; const cloth = G.cloth = new THREE.Mesh(g, m); cloth.castShadow = cloth.receiveShadow = true; G.add(cloth);
  const h = new Heap(), rope = (a, b) => { const A = new THREE.Vector3(...a), d = new THREE.Vector3(...b).sub(A), L = d.length(), e = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize()), 'YXZ'), c = A.addScaledVector(d, .5); h.put(new THREE.CylinderGeometry(.005, .005, L, 4), [.5, .47, .4], c.x, c.y, c.z, e.x, e.y, e.z); };
  for (const e of [-1, 1]) { h.put(new THREE.CylinderGeometry(.025, .032, 1.95, 7), tone(POLE), e * 1.56, .93, TARP.front + .03, .03, 0, e * .04); rope([e * 1.55, 1.76, TARP.front], [e * 2.25, .02, TARP.front + .95]); h.box(.035, .26, .035, tone(NEW), e * 2.25, .06, TARP.front + .95, -.3); h.box(.035, .22, .035, tone(NEW), e * 1.5, .06, TARP.back - .06, .3); }
  h.box(1.95, .1, .66, [.09, .1, .07], 0, .06, -.45); h.box(1.3, .05, .7, [.2, .045, .03], .25, .13, -.45); h.put(new THREE.CapsuleGeometry(.1, .3, 4, 10), [.12, .13, .1], -.84, .17, -.45, Math.PI / 2); h.put(new THREE.CapsuleGeometry(.15, .22, 4, 10), [.14, .1, .05], 1.2, .2, .1, .25, .6); const gear = G.gear = h.mesh(mats.flat); G.add(gear);
  const r = new Heap(); for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283; r.put(new THREE.IcosahedronGeometry(.09 + rnd() * .04, 1), tone([.105, .096, .085], .4), Math.cos(a) * .34, .04, Math.sin(a) * .34, 0, rnd() * 6); } for (let i = 0; i < 5; i++) r.put(new THREE.CylinderGeometry(.018, .024, .5, 6), [.035, .028, .022], (rnd() - .5) * .2, .08, (rnd() - .5) * .2, 1.25, i * 1.3); G.hearth = r.mesh(mats.flat); G.ash = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 1.5).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: ashes(), fog: false, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8 }));
  const f = G.flame = new THREE.Group(); f.mat = flameMat(); for (let i = 0; i < 4; i++) { const q = new THREE.Mesh(new THREE.PlaneGeometry(.6, .8).translate(0, .4, 0), f.mat); q.rotation.y = i / 4 * Math.PI; q.renderOrder = 5; f.add(q); } G.hearth.add(f); G.traverse(o => o.layers.set(0)); G.hearth.traverse(o => o.layers.set(0)); G.visible = G.hearth.visible = G.ash.visible = false; return G;
}
// hammer and froe for the hand
export function homeTools(arm, wrap) {
  const T = {}, ASH = [.36, .24, .12], STEEL = [.3, .31, .32];
  { const h = new Heap(); h.put(new THREE.CylinderGeometry(.013, .016, .36, 8), ASH, 0, .16, 0); h.put(new THREE.CylinderGeometry(.018, .018, .11, 10), STEEL, 0, .35, -.01, Math.PI / 2); h.box(.02, .012, .07, STEEL, 0, .355, .07, .35); arm(h, 0, .03, .01, .13, -.2, .3); T.hammer = wrap(h); }
  { const h = new Heap(); h.box(.36, .07, .012, STEEL, -.12, 0, 0); h.put(new THREE.CylinderGeometry(.018, .02, .42, 8), ASH, .09, .2, 0); arm(h, .09, .32, .01, .3, .3, 1.05); T.froe = wrap(h); }
  { const h = new Heap(); h.put(new THREE.SphereGeometry(.075, 12, 8).scale(1.1, .22, .75), [.2, .05, .035]); h.put(new THREE.SphereGeometry(.07, 12, 8).scale(1.1, .2, .7), [.13, .06, .03], 0, .004, 0); T.steak = wrap(h); }
  { const h = new Heap(); h.put(new THREE.CylinderGeometry(.055, .05, .24, 10), [.25, .17, .09], 0, .3, 0); h.put(new THREE.CylinderGeometry(.02, .024, .26, 8), ASH, 0, .08, 0); arm(h, 0, .05, .01, -.1, -.8, .12); T.maul = wrap(h); } return T;
}

