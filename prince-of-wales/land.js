// Streams the island in around the player: ground squares (finer up close), roads, water, forest, houses.
import * as THREE from './three.module.min.js';
import { patch, groundMat, stripMat, waterMat, streamMat } from './gfx.js?v=10';
export class Land {
  constructor(scene, base, tiles, q, forest, world) {
    this.scene = scene; this.q = q; this.forest = forest; this.world = world; this.org = { x: 0, z: 0 }; this.id = 0; this.cb = new Map(); this.busy = []; this.queue = []; this.sets = {}; this.err = null;
    this.gm = groundMat(); this.rm = stripMat(); this.wm = waterMat(); this.sm = streamMat(); this.bm = patch(new THREE.MeshLambertMaterial({ color: 0x5d5a54, flatShading: true }));
    const n = q.cells, ix = [], e = n + 1; for (let j = 0; j < n; j++) for (let k = 0; k < n; k++) { const a = j * e + k; ix.push(a, a + e, a + 1, a + 1, a + e, a + e + 1); }
    for (let s = 0; s < 4; s++) for (let k = 0; k < n; k++) { const b = e * e + s * e + k, a = s === 0 ? k : s === 1 ? n * e + k : s === 2 ? k * e : k * e + n, d = s < 2 ? 1 : e; if (s === 0 || s === 3) ix.push(a, a + d, b, a + d, b + 1, b); else ix.push(a, b, a + d, a + d, b, b + 1); } this.ix = new THREE.BufferAttribute(new Uint16Array(ix), 1);
    this.ws = []; this.up = Promise.all(Array.from({ length: q.workers }, () => new Promise((ok, no) => { const w = new Worker(new URL('./worker.js?v=10', import.meta.url), { type: 'module' }); w.n = 0; w.onerror = e => no(new Error('Scenery worker failed: ' + (e.message || 'unknown'))); w.onmessage = ({ data: d }) => { if ('up' in d) return d.up ? ok() : no(new Error(d.err)); w.n--; const j = this.cb.get(d.id); this.cb.delete(d.id); if (d.err && (j.n = (j.n || 0) + 1) < 5) { console.warn('Retrying:', d.err); setTimeout(() => { this.queue.push(j); this.pump(); }, 900 * j.n); } else { if (d.err) this.err = 'Part of the island would not load.'; j?.done(d.o); } this.pump(); }; w.postMessage({ type: 'init', base, tiles }); this.ws.push(w); })));
    this.nodes = new Map(); this.trees = new Map(); this.far = new Map(); this.ribs = new Map(); this.plants = new Map(); this.homes = new Map(); this.last = [1e9, 1e9];
  }
  pump() { if (this.queue.length > 1) this.queue.sort((a, b) => a.pri - b.pri); for (const w of this.ws) while (w.n < 2 && this.queue.length) { const j = this.queue.shift(); if (j.dead?.()) continue; j.msg.id = ++this.id; this.cb.set(j.msg.id, j); w.n++; w.postMessage(j.msg); } }
  get pending() { return this.queue.length + this.cb.size; }
  // ground: a quadtree of squares, each split while it is close compared with its size
  wanted(x, z) {
    const out = [], S = this.q.split, go = (cx, cz, s) => { const dx = Math.max(cx - x, 0, x - cx - s), dz = Math.max(cz - z, 0, z - cz - s), d = Math.hypot(dx, dz); if (s > 128 && d < s * S) { const h = s / 2; go(cx, cz, h); go(cx + h, cz, h); go(cx, cz + h, h); go(cx + h, cz + h, h); } else if (d < this.q.view) out.push([cx, cz, s, d]); }, R = 16384;
    for (let j = Math.floor((z - this.q.view) / R); j <= Math.floor((z + this.q.view) / R); j++) for (let i = Math.floor((x - this.q.view) / R); i <= Math.floor((x + this.q.view) / R); i++) go(i * R, j * R, R); return out;
  }
  place(o, x, z) { o.position.set(x - this.org.x, 0, z - this.org.z); o.userData.w = [x, z]; o.updateMatrixWorld(true); o.matrixAutoUpdate = false; }
  rebase(org) { this.org = org; for (const m of [this.nodes, this.trees, this.far, this.ribs, this.plants, this.homes]) for (const n of m.values()) if (n.o) { n.o.matrixAutoUpdate = true; n.o.position.set(n.x - org.x, 0, n.z - org.z); n.o.updateMatrix(); n.o.updateMatrixWorld(true); n.o.matrixAutoUpdate = false; } this.forest.at = [1e9, 1e9]; }
  add(n, o) { n.o = o; this.place(o, n.x, n.z); this.scene.add(o); }
  drop(n) { n.dead = true; if (n.o) { this.scene.remove(n.o); n.o.traverse(c => { if (c.isInstancedMesh) c.dispose(); else if (c.geometry) { const g = c.geometry; if (g.index === this.ix) g.setIndex(null); g.dispose(); } }); } }
  groundNode(n, r) {
    const G = new THREE.Group(), g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(r.P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(r.N, 4, true)); g.setAttribute('aC', new THREE.BufferAttribute(r.C, 4, true)); g.setIndex(this.ix); g.attributes.normal.itemSize = 4;
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(n.size / 2, (r.lo + r.hi) / 2, n.size / 2), Math.hypot(n.size * .7072, (r.hi - r.lo) / 2)); const m = new THREE.Mesh(g, this.gm); m.receiveShadow = n.size <= 256; G.add(m);
    if (r.WP) { const w = new THREE.BufferGeometry(); w.setAttribute('aW', new THREE.BufferAttribute(r.WP, 4)); w.setAttribute('position', new THREE.InterleavedBufferAttribute(new THREE.InterleavedBuffer(r.WP, 4), 3, 0)); w.setIndex(new THREE.BufferAttribute(r.WI, 1)); w.boundingSphere = g.boundingSphere; const q = new THREE.Mesh(w, this.wm); q.renderOrder = 2; q.layers.set(2); G.add(q); }
    return G;
  }
  // which squares are needed now; keep the old ones up until their replacements arrive
  update(x, z, force) {
    if (!force && Math.hypot(x - this.last[0], z - this.last[1]) < 16) return this.pump(); this.last = [x, z];
    const want = new Map(); for (const [cx, cz, s, d] of this.wanted(x, z)) want.set(cx + ',' + cz + ',' + s, [cx, cz, s, d]);
    for (const [k, [cx, cz, s, d]] of want) if (!this.nodes.has(k)) { const n = { x: cx, z: cz, size: s }; this.nodes.set(k, n); this.queue.push({ msg: { type: 'chunk', x: cx, z: cz, size: s, n: this.q.cells }, pri: d + (s > 4096 ? -500 : 0), dead: () => n.dead, done: r => { if (n.dead) return; if (r) this.add(n, this.groundNode(n, r)); n.ok = true; this.sweep(); } }); }
    this.want = want; this.sweep();
    const grid = (map, size, R, keep, make) => { const seen = new Set(); for (let j = Math.floor((z - R) / size); j <= Math.floor((z + R) / size); j++) for (let i = Math.floor((x - R) / size); i <= Math.floor((x + R) / size); i++) { const cx = i * size, cz = j * size, d = Math.hypot(Math.max(cx - x, 0, x - cx - size), Math.max(cz - z, 0, z - cz - size)); if (d > R) continue; const k = i + ',' + j; seen.add(k); if (!map.has(k)) { const n = { x: cx, z: cz, size }; map.set(k, n); make(n, d); } } for (const [k, n] of map) if (!seen.has(k) && Math.hypot(n.x + size / 2 - x, n.z + size / 2 - z) > R + size + keep) { this.drop(n); map.delete(k); } }, q = this.q;
    const job = (n, msg, pri, fn) => this.queue.push({ msg: { ...msg, x: n.x, z: n.z, size: n.size }, pri, dead: () => n.dead, done: r => { if (r && !n.dead) fn(r); } });
    grid(this.trees, 128, q.cardR, 60, (n, d) => job(n, { type: 'trees', gap: q.gap }, d * 1.1 + 20, r => { n.t = r.t; if (r.t.length) this.add(n, this.forest.cards(r.t, 128)); this.fresh = true; }));
    grid(this.far, 512, q.farR, 200, (n, d) => job(n, { type: 'trees', gap: q.farGap, far: 1 }, d * 1.3 + 300, r => { if (r.t.length) this.add(n, this.forest.cards(r.t, 512, true)); }));
    grid(this.plants, 32, q.plantR, 8, (n, d) => job(n, { type: 'plants', dens: q.dens }, d + 40, r => { n.t = r.t; if (r.t.length) this.add(n, this.forest.plants(r.t)); }));
    grid(this.ribs, 512, q.roadR, 200, (n, d) => { job(n, { type: 'strips' }, d * .8, r => { const G = new THREE.Group(), mk = (o, m, w, l) => { if (!o.i.length) return; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(o.p, 3)); if (o.a) g.setAttribute('aA', new THREE.BufferAttribute(o.a, 4)); g.setIndex(new THREE.BufferAttribute(o.i, 1)); if (!w) { g.computeVertexNormals(); } g.computeBoundingSphere(); const q = new THREE.Mesh(g, m); q.renderOrder = w; q.layers.set(l); q.receiveShadow = true; G.add(q); }; mk(r.R, this.rm, 1, 1); mk(r.S, this.sm, 3, 1); mk(r.B, this.bm, 0, 0); this.add(n, G); }); });
    for (const [k, n] of this.homes) if (Math.abs(n.x + 2048 - x) > 7000 || Math.abs(n.z + 2048 - z) > 7000) { this.drop(n); this.homes.delete(k); } this.pump(); this.world.forget(x, z, 9000); if (Math.random() < .1) for (const w of this.ws) w.postMessage({ type: 'forget', x, z, r: 12000 });
  }
  // big things on the ground nearby (boulders, fallen logs, stumps) as circles [x, z, radius]
  lying(x, z) {
    const L = []; for (const n of this.plants.values()) { if (!n.t || Math.abs(n.x + 16 - x) > 36 || Math.abs(n.z + 16 - z) > 36) continue; const t = n.t; for (let i = 0; i < t.length; i += 7) { const k = t[i + 4], h = t[i + 3]; if (k < 16) continue; const a = n.x + t[i], b = n.z + t[i + 2]; if (k !== 17) { L.push([a, b, h * 1.2]); continue; } const e = 13 * h, c = Math.cos(t[i + 5]), s = Math.sin(t[i + 5]); for (let q = -e; q <= e; q += 1) L.push([a + c * q, b - s * q, h]); } }
    return L;
  }
  sweep() {
    const gone = []; for (const [k, n] of this.nodes) { if (this.want.has(k)) continue; if (!n.o) { this.drop(n); gone.push(k); continue; }
      // an old square goes once everything wanted on top of it is ready
      let ok = true; for (const [w, [cx, cz, s]] of this.want) if (cx < n.x + n.size && cx + s > n.x && cz < n.z + n.size && cz + s > n.z && !this.nodes.get(w)?.ok) { ok = false; break; } if (ok) { this.drop(n); gone.push(k); } }
    for (const k of gone) this.nodes.delete(k); const olds = [...this.nodes].filter(([k, n]) => !this.want.has(k) && n.o);
    for (const [k, n] of this.nodes) if (n.o) n.o.visible = !(this.want.has(k) && olds.some(([, o]) => n.x < o.x + o.size && n.x + n.size > o.x && n.z < o.z + o.size && n.z + n.size > o.z));
  }
  // simple houses on the real building footprints
  houses(t, key) {
    if (this.homes.has(key)) return; const n = { x: t.x, z: t.z }; this.homes.set(key, n); if (!t.houses.length) return; const P = [], C = [], I = [], cols = [[.36, .35, .32], [.22, .27, .3], [.42, .36, .27], [.3, .2, .15], [.45, .45, .44], [.2, .26, .2]], roof = [[.12, .13, .14], [.2, .08, .06], [.08, .14, .1]];
    t.houses.forEach((b, q) => { const y = Math.max(this.world.ground(b.x, b.z, false).h, 1.5), h = b.l * b.w > 300 ? 5.5 : 3.1 + (q * 7 % 3) * .9, rh = Math.min(3, b.w * .28), c = Math.cos(b.r), s = -Math.sin(b.r), col = cols[q * 5 % 6], rc = roof[q % 3], v = (u, yy, w, k) => { P.push(b.x - t.x + c * u - s * w, y + yy, b.z - t.z + s * u + c * w); C.push(...k); return P.length / 3 - 1; }, L = b.l / 2, W = b.w / 2, f = (...a) => { const m = a.length === 3 ? [0, 1, 2] : [0, 1, 2, 0, 2, 3]; for (const i of m) I.push(a[i]); };
      for (const [a, e, d, g] of [[-L, -W, L, -W], [L, -W, L, W], [L, W, -L, W], [-L, W, -L, -W]]) { f(v(a, -1.5, e, col), v(d, -1.5, g, col), v(d, h, g, col), v(a, h, e, col)); const n = Math.max(1, Math.floor(Math.hypot(d - a, g - e) / 3.4)); for (let i = 0; i < n; i++) { const m = (i + .5) / n, o = .52 / Math.hypot(d - a, g - e), nx = Math.sign(a + d) * (Math.abs(g - e) > .1 ? 1 : 0) * .04, nz = Math.sign(e + g) * (Math.abs(d - a) > .1 ? 1 : 0) * .04, P2 = (t, yy) => v(a + (d - a) * t + nx, yy, e + (g - e) * t + nz, [.035, .045, .05]); f(P2(m - o, 1), P2(m + o, 1), P2(m + o, 2.1), P2(m - o, 2.1)); } }
      for (const e of [-1, 1]) { f(v(e * L, h, -W, col), v(e * L, h, W, col), v(e * L, h + rh, 0, col)); f(v(-L - .4, h - .15, e * (W + .4), rc), v(L + .4, h - .15, e * (W + .4), rc), v(L + .4, h + rh + .08, 0, rc), v(-L - .4, h + rh + .08, 0, rc)); } });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I); const m = new THREE.Mesh(g, this.hm ||= patch(new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true, side: THREE.DoubleSide }), null, 'house')); m.castShadow = m.receiveShadow = true; this.add(n, m);
  }
}
