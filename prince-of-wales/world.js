// The real island: loads map tiles and answers "what is the ground like here?"
// Shared by the page (walking, driving, paddling) and by the workers that build scenery.
// World axes: x is east, y is up, z is south, all in metres from 55.55 N, 132.90 W.
export const T = 4096, NX = 34, NY = 48, X0 = -69632, Z0 = -98304, V = '?v=2';
const N = 257, CELL = 64, CN = T / CELL;
// stand types in the vegetation map
export const VEG = { WH: 1, SS: 2, SH: 3, CE: 4, MC: 5, MH: 6, DC: 7, MS: 8, RA: 9, SR: 10, AS: 11, TS: 12, LS: 13, WHB: 14, AHB: 15, BR: 16, DEV: 17, WA: 18 };
export const ROADW = [3.5, 2.7, 1.9];           // half widths: paved highway, main gravel, logging spur
// The great-aunt's cabin, on a grassy point at Balls Lake. yaw is the way the door faces; y is its floor.
import { spotsIn } from './spots.js?v=16';
export const CABIN = { x: 3765, z: -17164, yaw: 4.3, y: 106.72 };
export const cabinAt = (x, z) => { const a = x - CABIN.x, b = z - CABIN.z, c = Math.cos(CABIN.yaw), s = Math.sin(CABIN.yaw); return [a * c - b * s, a * s + b * c]; };   // right of the door, out from the door
const REACH = 18;                               // how far a road or stream shapes the ground

export async function gunzip(url) {
  const r = await fetch(url).catch(e => { throw new Error(navigator.onLine === false ? 'You have no signal, and this part of the island isn’t saved on your phone.' : 'Could not load the island.', { cause: e }); });
  if (!r.ok) throw new Error('Could not load ' + url + ' (' + r.status + ')');
  const b = new Uint8Array(await r.arrayBuffer());
  // some servers unpack .gz files on the way out
  if (b[0] !== 31 || b[1] !== 139) return b.buffer;
  return new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
}
function un16(buf, off, w, h) {                 // undo the plane predictor used by the packer
  const n = w * h, lo = new Uint8Array(buf, off, n), hi = new Uint8Array(buf, off + n, n), a = new Int16Array(n);
  for (let j = 0, i = 0; j < h; j++) for (let k = 0; k < w; k++, i++) {
    const u = lo[i] | hi[i] << 8; let r = (u >>> 1) ^ -(u & 1);
    if (j && k) r += a[i - 1] + a[i - w] - a[i - w - 1]; else if (k) r += a[i - 1]; else if (j) r += a[i - w];
    a[i] = r;
  }
  return a;
}
export function hash(x, z) {
  let h = Math.imul(x | 0, 374761393) + Math.imul(z | 0, 668265263) | 0;
  h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296;
}
export function noise(x, z) {
  const i = Math.floor(x), j = Math.floor(z); let u = x - i, v = z - j; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v);
  return (hash(i, j) * (1 - u) + hash(i + 1, j) * u) * (1 - v) + (hash(i, j + 1) * (1 - u) + hash(i + 1, j + 1) * u) * v;
}
const ss = (a, b, x) => { x = (x - a) / (b - a); x = x < 0 ? 0 : x > 1 ? 1 : x; return x * x * (3 - 2 * x); };
export { ss };

// One hash grid of short straight pieces (road, trail or stream)
class Segs {
  constructor() { this.d = []; this.cells = new Map(); this.runs = []; }
  run(p, hw, cls, name) {                       // p: delta-coded decimetres
    const n = p.length / 3, q = new Float32Array(p.length); let x = 0, z = 0, y = 0;
    for (let i = 0; i < n; i++) { x += p[i * 3]; z += p[i * 3 + 1]; y += p[i * 3 + 2]; q[i * 3] = x / 10; q[i * 3 + 1] = y / 10; q[i * 3 + 2] = z / 10; }
    const r = { p: q, n, hw, cls, name, i0: this.d.length / 6 }; this.runs.push(r); const id = this.runs.length - 1;
    for (let i = 0; i < n - 1; i++) {
      const s = this.d.length / 6, a = i * 3, m = hw + REACH;
      this.d.push(q[a], q[a + 1], q[a + 2], q[a + 3], q[a + 4], q[a + 5]); this.ids ||= []; this.ids.push(id);
      const x0 = Math.floor((Math.min(q[a], q[a + 3]) - m) / CELL), x1 = Math.floor((Math.max(q[a], q[a + 3]) + m) / CELL), z0 = Math.floor((Math.min(q[a + 2], q[a + 5]) - m) / CELL), z1 = Math.floor((Math.max(q[a + 2], q[a + 5]) + m) / CELL);
      for (let cz = Math.max(0, z0); cz <= Math.min(CN - 1, z1); cz++) for (let cx = Math.max(0, x0); cx <= Math.min(CN - 1, x1); cx++) { const k = cz * CN + cx; let c = this.cells.get(k); if (!c) this.cells.set(k, c = []); c.push(s); }
    }
  }
  near(x, z, o) {                               // nearest piece, measured from its edge
    o.d = 1e9; const c = this.cells.get(((z / CELL) | 0) * CN + ((x / CELL) | 0)); if (!c) return o; const D = this.d;
    for (const s of c) {
      const i = s * 6, ax = D[i], az = D[i + 2], bx = D[i + 3] - ax, bz = D[i + 5] - az; let t = ((x - ax) * bx + (z - az) * bz) / (bx * bx + bz * bz + 1e-9); t = t < 0 ? 0 : t > 1 ? 1 : t;
      const r = this.runs[this.ids[s]], d = Math.hypot(x - ax - bx * t, z - az - bz * t) - r.hw;
      if (d < o.d) { o.d = d; o.y = D[i + 1] + (D[i + 4] - D[i + 1]) * t; o.r = r; o.s = s; o.t = t; o.dx = bx; o.dz = bz; }
    }
    return o;
  }
}
const mk = () => ({ d: 1e9, y: 0, r: null, s: 0, t: 0, dx: 0, dz: 0 });

export class World {
  constructor(base) { this.base = base; this.tiles = new Map(); this.wait = new Map(); this.have = null; this.over = null; this.R = mk(); this.S = mk(); this.Q = mk(); this.g = {}; this.tide = 0; }     // tide: how far the sea stands above or below its mapped level
  async overview() {
    const w = NX * 64 + 1, h = NY * 64 + 1, b = await gunzip(this.base + 'data/over.bin' + V);
    this.over = { w, h, z: un16(b, 0, w, h), c: new Uint8Array(b, w * h * 2, w * h) };
  }
  load(i, j) {
    const k = i + '_' + j; if (this.tiles.has(k)) return null; if (this.wait.has(k)) return this.wait.get(k);
    if (i < 0 || j < 0 || i >= NX || j >= NY || !this.have.has(k)) { this.tiles.set(k, null); this.lk = null; return null; }
    const p = gunzip(this.base + 'data/t/' + k + '.bin' + V).then(b => { this.tiles.set(k, this.parse(b, i, j)); this.wait.delete(k); this.lk = null; }, e => { this.wait.delete(k); throw e; });
    this.wait.set(k, p); return p;
  }
  // make sure every tile touching this box is in memory
  async need(x0, z0, x1, z1) {
    const w = []; for (let j = Math.floor((z0 - Z0) / T); j <= Math.floor((z1 - Z0) / T); j++) for (let i = Math.floor((x0 - X0) / T); i <= Math.floor((x1 - X0) / T); i++) { const p = this.load(i, j); if (p) w.push(p); }
    if (w.length) await Promise.all(w);
  }
  // keep the map loaded well ahead of someone on the move; a square that fails is asked for again next time
  keep(x, z, r) { return this.need(x - r, z - r, x + r, z + r).catch(() => { }); }
  ready(x, z, m = 40) { for (const [a, b] of [[-m, -m], [m, -m], [-m, m], [m, m]]) if (!this.tiles.has(Math.floor((x + a - X0) / T) + '_' + Math.floor((z + b - Z0) / T))) return false; return true; }
  forget(x, z, r) { for (const k of this.tiles.keys()) { const [i, j] = k.split('_'); if (Math.abs(X0 + (+i + .5) * T - x) > r || Math.abs(Z0 + (+j + .5) * T - z) > r) this.tiles.delete(k); } this.lk = null; }
  parse(b, i, j) {
    const [hl, sl, cl, vl] = new Uint32Array(b, 0, 4), t = { x: X0 + i * T, z: Z0 + j * T }; let o = 16;
    const q = un16(b, o, N, N); t.h = new Float32Array(N * N); for (let k = 0; k < q.length; k++) t.h[k] = q[k] / 5 - 10; o += hl;
    const s = new Uint8Array(b, o, sl); t.s = new Int8Array(N * N); for (let r = 0, k = 0; r < N; r++) for (let c = 0, a = 0; c < N; c++, k++) { a = (a + s[k]) & 255; t.s[k] = a; } o += sl;
    t.c = new Uint8Array(b, o, cl).slice(); o += cl; t.v = new Uint8Array(b, o, cl).slice(); o += cl;
    const v = JSON.parse(new TextDecoder().decode(new Uint8Array(b, o, vl)));
    t.roads = new Segs(); for (const [c, n, p] of v.r) t.roads.run(p, ROADW[c], c, n);
    t.trails = new Segs(); for (const [n, p] of v.t) t.trails.run(p, .7, 3, n);
    t.streams = new Segs(); for (const [w, n, p] of v.s) t.streams.run(p, w / 20, 0, n);
    t.houses = v.b.map(a => { const [x, z, l, w, r] = a; return { x: t.x + x, z: t.z + z, l, w, r }; });
    t.pads = spotsIn(t.x, t.z, T, 12).filter(s => s.pad);
    return t;
  }
  tile(x, z) {
    const i = Math.floor((x - X0) / T), j = Math.floor((z - Z0) / T), k = i * 64 + j; if (this.lk === k) return this.lt;
    this.lk = k; return this.lt = this.tiles.get(i + '_' + j) || null;
  }
  at(gx, gz) { const t = this.tile(X0 + gx * 16, Z0 + gz * 16); if (!t) { this.li = -1; return this.li; } this.li = (gz & 255) * N + (gx & 255); return this.li; }
  H(gx, gz) { const i = this.at(gx, gz); return i < 0 ? 0 : this.lt.h[i]; }
  // height of the canopy here in metres, and the raw cover code of the nearest sample
  canopy(x, z) {
    const u = (x - X0) / 16, v = (z - Z0) / 16, i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j;
    const f = (p, q) => { const k = this.at(p, q); if (k < 0) return 0; const c = this.lt.c[k]; return c < 32 ? c * 1.5 : 0; };
    return (f(i, j) * (1 - a) + f(i + 1, j) * a) * (1 - b) + (f(i, j + 1) * (1 - a) + f(i + 1, j + 1) * a) * b;
  }
  cover(x, z) { const k = this.at(Math.round((x - X0) / 16), Math.round((z - Z0) / 16)); return k < 0 ? 32 : this.lt.c[k]; }
  // Forest Service stand type here (see VEG), with ragged edges between stands
  veg(x, z) { const k = this.at(Math.round((x - X0) / 16 + (noise(x * .09, z * .09 + 5) - .5) * 1.5), Math.round((z - Z0) / 16 + (noise(x * .09 + 60, z * .09) - .5) * 1.5)); return k < 0 ? 0 : this.lt.v[k] & 31; }
  // soft-edged amounts of each open-ground type: [bog, brush, tide meadow, alpine, bare]
  open(x, z, o) {
    const u = (x - X0) / 16 + (noise(x * .07, z * .07) - .5) * 1.3, v = (z - Z0) / 16 + (noise(x * .07 + 40, z * .07) - .5) * 1.3, i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j; o[0] = o[1] = o[2] = o[3] = o[4] = 0;
    for (let q = 0; q < 2; q++) for (let p = 0; p < 2; p++) { const k = this.at(i + p, j + q); if (k < 0) continue; const c = this.lt.c[k] - 32, w = (p ? a : 1 - a) * (q ? b : 1 - b); if (c === 2) o[0] += w; else if (c === 1) o[1] += w; else if (c === 3) o[2] += w; else if (c === 4) o[3] += w; else if (c === 5) o[4] += w; } return o;
  }
  // Everything about one spot. fine=false skips small bumps (used far away).
  ground(x, z, fine = true, g = this.g) {
    const u = (x - X0) / 16, v = (z - Z0) / 16, i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j;
    const w = (t, o) => { const t2 = t * t, t3 = t2 * t; o[0] = (1 - 3 * t + 3 * t2 - t3) / 6; o[1] = (4 - 6 * t2 + 3 * t3) / 6; o[2] = (1 + 3 * t + 3 * t2 - 3 * t3) / 6; o[3] = t3 / 6; return o; };
    const A = w(a, this.wa ||= [0, 0, 0, 0]), B = w(b, this.wb ||= [0, 0, 0, 0]); let h = 0, sd = 0, lvl = NaN, ld = 9;
    for (let q = 0; q < 4; q++) for (let p = 0; p < 4; p++) {
      const k = this.at(i + p - 1, j + q - 1); let y = 0, s = -70; if (k >= 0) { y = this.lt.h[k]; s = this.lt.s[k]; }
      h += y * A[p] * B[q];
      if (p > 0 && p < 3 && q > 0 && q < 3) sd += s * (p === 1 ? 1 - a : a) * (q === 1 ? 1 - b : b);
      if (s <= 0) { const e = (p - 1 - a) ** 2 + (q - 1 - b) ** 2; if (e < ld) { ld = e; lvl = y; } }
    }
    g.sd = sd; g.lvl = lvl; g.br = 0;
    if (lvl === lvl) {
      if (sd < 0) h = lvl - Math.min(lvl < .4 ? 40 : 14, .12 - sd * (.16 + .1 * noise(x * .02, z * .02)));
      else if (sd < 12) h = lvl + .08 + sd * .05 + Math.max(0, h - lvl) * ss(0, 12, sd);
    }
    if (lvl < .4) g.lvl = lvl + this.tide;
    const t = this.tile(x, z); g.rd = g.wd = g.td = 1e9; if (!t) { g.h = h; return g; }
    const lx = x - t.x, lz = z - t.z, S = t.streams.near(lx, lz, this.S), R = t.roads.near(lx, lz, this.R);
    if (fine) {
      const k = Math.min(1, Math.max(0, sd - 1) / 8) * ss(0, 5, R.d) * ss(0, 5, S.d);
      if (k > 0) h += k * ((noise(x * .13, z * .13) - .5) * .9 + (noise(x * .41 + 9, z * .41) - .5) * .34 + (noise(x * .045, z * .045 + 7) - .5) * 1.6);
    }
    if (S.d < REACH && sd > -4) {
      const hw = S.r.hw, y = S.y, e = S.d; let k;
      if (e < 0) { const c = 1 + e / hw; k = y - .12 - Math.min(1.5, .22 + hw * .13) * (1 - c * c); }
      else k = Math.min(h, y + .1 + e * .62 + e * e * .04);
      if (e >= 0 && e < 5) k = Math.max(k, y + .1 + .1 * e);
      h = h + (k - h) * (1 - ss(REACH - 7, REACH, e)); g.wd = e; g.wy = y; g.sr = S.r; g.sx = S.dx; g.sz = S.dz;
    }
    if (R.d < REACH) {
      const e = R.d, y = R.y; g.rd = e; g.ry = y; g.rr = R.r; g.rx = R.dx; g.rz = R.dz;
      if ((g.wd < 1.6 && S.r.hw > 1.4) || sd < -1) g.br = 1;
      else {
        const f = Math.max(0, e - .7), k = e < .7 ? y - .16 : Math.min(Math.max(h, y - .3 - f * .75), y - .3 + f * 1.05);
        h = h + (k - h) * (1 - ss(REACH - 6, REACH, e));
      }
    }
    const Q = t.trails.near(lx, lz, this.Q); g.td = Q.d; g.tr = Q.r; if (Q.d < 1 && g.rd > 1) h -= .1 * (1 - ss(0, 1, Q.d));
    { const a = x - CABIN.x, b = z - CABIN.z, d = a * a + b * b; if (d < 225) h = CABIN.y - .04 + (h - CABIN.y + .04) * ss(8.5, 15, Math.sqrt(d)); }      // level ground under the cabin
    if (t.pads.length) for (const s of t.pads) { const a = x - s.x, b = z - s.z, d = a * a + b * b, e = s.pad + 4.5; if (d < e * e) h = s.y - .04 + (h - s.y + .04) * Math.max(ss(s.pad, e, Math.sqrt(d)), 1 - ss(1, 5, R.d)); }      // and under the buildings in the towns
    g.h = h; return g;
  }
  // what a boot, tire or hull would touch
  stand(x, z) {
    const g = this.ground(x, z); let w = -1e9; if (g.sd < 1 && g.lvl === g.lvl) w = g.lvl; if (g.wd < 0 && g.wy > w && g.sd > -4) w = g.wy;
    g.water = w; g.y = g.rd < .4 ? Math.max(g.h, g.ry + .02) : g.h; g.depth = Math.max(0, w - g.y); return g;
  }
}
