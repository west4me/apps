/* Old Growth: the ground, the trees and everything growing between them.
   Units are meters at real scale. North is -z. The same formulas shape what you see and what the squirrel can stand on. */
import * as T from './three.module.min.js?v=3';
import { mat, custom, U } from './mat.js?v=3';
import { CELL } from './tex.js?v=3';

export const lerp = (a, b, t) => a + (b - a) * t, clamp = (x, a, b) => x < a ? a : x > b ? b : x, smooth = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
export function rng(s) { return () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function h2(x, z) { let h = Math.imul(x, 374761393) + Math.imul(z, 668265263); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; }
function vn(x, z) { const i = Math.floor(x), j = Math.floor(z); let f = x - i, g = z - j; f = f * f * (3 - 2 * f); g = g * g * (3 - 2 * g); return lerp(lerp(h2(i, j), h2(i + 1, j), f), lerp(h2(i, j + 1), h2(i + 1, j + 1), f), g); }
function fbm(x, z, n) { let s = 0, a = .5; for (let i = 0; i < n; i++) { s += a * vn(x, z); x = x * 2.03 + 11.3; z = z * 2.03 + 5.7; a *= .5; } return s; }

/* ---------- Places ---------- */
export const PL = { snag: [0, 66], bog: [-58, -20], sink: [30, -50], cabin: [62, 0], cedar: [-10, -88], pool: [10, 30] }, RIM = 112;
export const creekZ = x => 29 + 9 * Math.sin(x * .045 + .4) + 3.5 * Math.sin(x * .12 + 1), creekY = x => -2.2 + x * .013, BOGY = .5;
const creekD = (x, z) => { const s = .405 * Math.cos(x * .045 + .4) + .42 * Math.cos(x * .12 + 1); return Math.abs(z - creekZ(x)) / Math.sqrt(1 + s * s); };
// June's trail: porch, footbridge, then north toward the limestone
const PATH = [[62, 7], [55, 5.5], [51, -4], [47, -13], [41, -21], [36, -30], [32, -38]], GULLY = [51.5, -2.5, 5];
export function pathD(x, z) { let m = 99; for (let i = 1; i < PATH.length; i++) { const [a, b] = PATH[i - 1], [c, d] = PATH[i], dx = c - a, dz = d - b, t = clamp(((x - a) * dx + (z - b) * dz) / (dx * dx + dz * dz), 0, 1); m = Math.min(m, Math.hypot(x - a - dx * t, z - b - dz * t)); } return m; }
export const flood = { y: 0, y0: 0, rise: .5, mesh: null };
const dist = (x, z, p) => Math.hypot(x - p[0], z - p[1]);
function rawH(x, z) {
  let h = fbm(x * .021 + 3, z * .021, 4) * 11 - 4.6 + fbm(x * .12 + 9, z * .12, 3) * 1.9 + (vn(x * .6, z * .6) - .5) * .42 + Math.pow(vn(x * .95 + 7, z * .95), 2) * .5 + (vn(x * 1.9, z * 1.9) - .5) * .16; // moss-covered hummocks
  let d = dist(x, z, PL.bog), w = smooth(34, 21, d); if (w) h = lerp(h, BOGY - .13 + (fbm(x * .17, z * .17, 3) - .43) * 1.5, w);
  w = smooth(21.5, 25.5, d) * smooth(50, 34, d); if (w) h = lerp(h, Math.max(h, BOGY + .3), w); // a raised rim, so the ponds stay in the muskeg
  d = dist(x, z, PL.sink); w = smooth(15, 4.5, d + (vn(x * .3, z * .3) - .5) * 4); if (w) h = lerp(h, -6.5 + vn(x * .5, z * .5) * .7, w);
  d = dist(x, z, PL.cabin); w = smooth(13, 6, d); if (w) h = lerp(h, 1.2, w);
  d = dist(x, z, PL.cedar); w = smooth(16, 5, d); if (w) h = lerp(h, 2.6, w * .8);
  d = creekD(x, z); w = smooth(30, 16, d); if (w) h = lerp(h, Math.max(h, creekY(x) + .45), w); // nothing beside the creek sits lower than its water
  w = smooth(15, 3.4, d); if (w) { h = lerp(h, creekY(x) + .42 + (vn(x * .4, z * .4) - .5) * .35, w); h -= 1.05 * smooth(3.3, 1.1, d + (vn(x * .5, z * .5) - .5) * 1.6); }
  { const e = [-.406, -.914], a = x - GULLY[0], b = z - GULLY[1], al = a * e[0] + b * e[1], ac = Math.abs(a * e[1] - b * e[0]); h -= .85 * smooth(1.5, .5, Math.abs(al)) * smooth(9, 4, ac); } // a wet gully under the footbridge
  d = Math.hypot(x, z); if (d > 104) h += Math.pow((d - 104) / 30, 1.6) * 13;
  return h;
}
const HN = 640, HS = .5, HO = -160; let HG = null;
export function height(x, z) { const u = clamp((x - HO) / HS, 0, HN - 1.001), v = clamp((z - HO) / HS, 0, HN - 1.001), i = u | 0, j = v | 0, f = u - i, g = v - j, k = j * (HN + 1) + i; return lerp(lerp(HG[k], HG[k + 1], f), lerp(HG[k + HN + 1], HG[k + HN + 2], f), g); }
export function water(x, z) { if (creekD(x, z) < 6 && height(x, z) < creekY(x)) return creekY(x); if (dist(x, z, PL.bog) < 27 && height(x, z) < BOGY - .1) return BOGY - .1; if (dist(x, z, PL.sink) < 12 && height(x, z) < flood.y) return flood.y; return -99; }

/* ---------- Geometry helper ---------- */
class Geo {
  constructor() { this.p = []; this.n = []; this.u = []; this.c = []; this.i = []; }
  v(x, y, z, nx, ny, nz, u, v, c) { this.p.push(x, y, z); this.n.push(nx, ny, nz); this.u.push(u, v); this.c.push(c[0], c[1], c[2], c[3]); return this.p.length / 3 - 1; }
  // a leaf strip along a curve. pts: [x,y,z,width]; side = across-direction; base c -> tip c2
  strip(pts, sx, sy, sz, cell, c, c2, flip) {
    const cu = cell % 4 / 4, cv = (cell / 4 | 0) / 4, e = .004, n = pts.length; let prev = -1;
    for (let i = 0; i < n; i++) {
      const q = i / (n - 1), a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)], P = pts[i], tx = b[0] - a[0], ty = b[1] - a[1], tz = b[2] - a[2];
      let nx = sy * tz - sz * ty, ny = sz * tx - sx * tz, nz = sx * ty - sy * tx; const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l; if (ny < 0) { nx = -nx; ny = -ny; nz = -nz; }
      const w = P[3] / 2, C = [lerp(c[0], c2[0], q), lerp(c[1], c2[1], q), lerp(c[2], c2[2], q), lerp(c[3], c2[3], q)], v = cv + (flip ? q : 1 - q) * (.25 - 2 * e) + e;
      const k = this.v(P[0] - sx * w, P[1] - sy * w, P[2] - sz * w, nx, ny, nz, cu + e, v, C); this.v(P[0] + sx * w, P[1] + sy * w, P[2] + sz * w, nx, ny, nz, cu + .25 - e, v, C);
      if (prev >= 0) this.i.push(prev, prev + 1, k, prev + 1, k + 1, k); prev = k;
    }
  }
  // a tube along points [x,y,z,r]
  tube(pts, seg, col, us = 1, vs = 1, cap) {
    let base = -1, len = 0; const n = pts.length;
    for (let i = 0; i < n; i++) {
      const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)], P = pts[i]; let t = [b[0] - a[0], b[1] - a[1], b[2] - a[2]]; const l = Math.hypot(...t) || 1; t = t.map(x => x / l);
      let r = Math.abs(t[1]) > .9 ? [1, 0, 0] : [0, 1, 0], s = [t[1] * r[2] - t[2] * r[1], t[2] * r[0] - t[0] * r[2], t[0] * r[1] - t[1] * r[0]]; const sl = Math.hypot(...s); s = s.map(x => x / sl); const w = [s[1] * t[2] - s[2] * t[1], s[2] * t[0] - s[0] * t[2], s[0] * t[1] - s[1] * t[0]];
      if (i) len += Math.hypot(P[0] - pts[i - 1][0], P[1] - pts[i - 1][1], P[2] - pts[i - 1][2]);
      const st = this.p.length / 3, C = typeof col === 'function' ? col(i / (n - 1)) : col;
      for (let k = 0; k <= seg; k++) { const an = k / seg * 6.2832, c = Math.cos(an), d = Math.sin(an), x = s[0] * c + w[0] * d, y = s[1] * c + w[1] * d, z = s[2] * c + w[2] * d; this.v(P[0] + x * P[3], P[1] + y * P[3], P[2] + z * P[3], x, y, z, k / seg * us, len * vs, C); }
      if (base >= 0) for (let k = 0; k < seg; k++) this.i.push(base + k, st + k, base + k + 1, base + k + 1, st + k, st + k + 1); base = st;
    }
    if (cap) { const P = pts[n - 1], C = typeof col === 'function' ? col(1) : col, m = this.v(P[0], P[1], P[2], 0, 1, 0, .5, .5, C); for (let k = 0; k < seg; k++) this.i.push(base + k, m, base + k + 1); }
  }
  box(cx, cy, cz, sx, sy, sz, c, ry = 0) {
    const co = Math.cos(ry), si = Math.sin(ry); for (const [n, a, b] of [[[1, 0, 0], [0, 0, -1], [0, 1, 0]], [[-1, 0, 0], [0, 0, 1], [0, 1, 0]], [[0, 1, 0], [1, 0, 0], [0, 0, -1]], [[0, -1, 0], [1, 0, 0], [0, 0, 1]], [[0, 0, 1], [1, 0, 0], [0, 1, 0]], [[0, 0, -1], [-1, 0, 0], [0, 1, 0]]]) {
      const s = this.p.length / 3; for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const x = (n[0] + a[0] * u + b[0] * v) * sx / 2, y = (n[1] + a[1] * u + b[1] * v) * sy / 2, z = (n[2] + a[2] * u + b[2] * v) * sz / 2; this.v(cx + x * co + z * si, cy + y, cz - x * si + z * co, n[0] * co + n[2] * si, n[1], -n[0] * si + n[2] * co, (sx > sz ? x : z) + cx, y + z + cy * .7, c); } this.i.push(s, s + 1, s + 2, s, s + 2, s + 3);
    }
  }
  done() { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(this.n, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(this.u, 2)); g.setAttribute('aC', new T.Float32BufferAttribute(this.c, 4)); g.setIndex(this.i); return g; }
}
export { Geo };

/* ---------- Trees ---------- */
export const V = {
  hemlock: { R: .55, H: 40, fl: .75, lob: .8, ex: .82, crown: 11, cell: CELL.hemlock, bark: 0, top: 30 },
  spruce: { R: .95, H: 50, fl: .95, lob: 1, ex: .9, crown: 17, cell: CELL.spruce, bark: 0, top: 38 },
  cedar: { R: .8, H: 36, fl: 1.15, lob: 1.5, ex: .85, crown: 9, cell: CELL.cedar, bark: 1, top: 27 },
  pole: { R: .13, H: 13, fl: .3, lob: 0, ex: .9, crown: 1.2, cell: CELL.hemlock, bark: 0, top: 8.5 },
  snag: { R: .6, H: 13, fl: .8, lob: .9, ex: .42, crown: 99, cell: 0, bark: 0, top: 13, flat: 1 },
  pine: { R: .13, H: 5.5, fl: .4, lob: 0, ex: .75, crown: 1.1, cell: CELL.spruce, bark: 0, top: 4.4 },
  den: { R: .7, H: 17, fl: .9, lob: 1, ex: .38, crown: 99, cell: 0, bark: 0, top: 17, flat: 1 },
  stump: { R: 1.15, H: 2.6, fl: .5, lob: .7, ex: .1, crown: 99, cell: 0, bark: 1, top: 2.6, flat: 1 },
  grand: { R: 2.1, H: 40, fl: .85, lob: 1.3, ex: .8, crown: 12, cell: CELL.cedar, bark: 1, top: 30 }
};
function radius(v, y, th) { const t = clamp(y / v.H, 0, 1), f = Math.exp(-Math.max(y, 0) * (v === V.pole || v === V.pine ? 4 : 1.05 / Math.sqrt(v.R + .2))); return v.R * (1 - v.ex * t) * (1 + v.fl * f) + v.R * v.lob * (.05 + f * .55) * (.42 * Math.cos(3 * th + 1) + .34 * Math.cos(5 * th + 2.2) + .2 * Math.cos(8 * th)); }
const LIMBS = {}; // the few limbs per kind that are big enough to stand on: [height, angle, length, radius, rise]
{ const r = rng(5); const mk = (n, y0, y1, l0, l1, rr) => Array.from({ length: n }, (_, i) => [lerp(y0, y1, (i + r() * .6) / n), i * 2.4 + r(), lerp(l0, l1, r()), rr * (.8 + r() * .4), .02 + r() * .12]);
  LIMBS.hemlock = mk(4, 7, 22, 2.2, 3.6, .11); LIMBS.spruce = mk(5, 9, 28, 2.6, 4.4, .15); LIMBS.cedar = mk(4, 6, 20, 2.2, 3.8, .14); LIMBS.snag = mk(2, 5, 10, 1.4, 2.2, .1); LIMBS.den = [[13.6, .06, 2.6, .15, .02], [7.5, 2.2, 1.9, .1, .1], [10.4, 4.1, 1.7, .1, .08]]; LIMBS.pole = []; LIMBS.pine = []; LIMBS.stump = [];
  LIMBS.grand = [[9.2, .3, 4.6, .3, .02], [13, 2.6, 4.2, .24, .06], [17, 4.4, 4, .22, .05], [22, 1.5, 3.6, .2, .08]]; }
for (const k in V) V[k].limbs = LIMBS[k];

function trunkGeo(k, far) {
  const v = V[k], g = new Geo(), seg = far ? 7 : k === 'grand' ? 48 : v.R > .3 ? 22 : 8, rows = far ? 6 : v.R > .3 ? 26 : 10, r = rng(k.length * 31), us = Math.max(1, Math.round(v.R * 6.28 / 1.5)), vs = 1 / 1.7; let b0 = -1;
  const mossy = y => clamp(.86 * Math.exp(-y / 3.4) + .20, 0, 1) * (v.flat ? 1.5 : 1);
  for (let i = 0; i <= rows; i++) {
    const q = i / rows, y = i === 0 ? -2.2 : v.H * Math.pow(q, 1.9), st = g.p.length / 3;
    for (let j = 0; j <= seg; j++) { const th = j / seg * 6.2832, R = radius(v, y, th), e = .05, dr = (radius(v, y, th + e) - radius(v, y, th - e)) / (2 * e), dy = (radius(v, y + .1, th) - radius(v, y - .1, th)) / .2; const s = Math.sin(th), c = Math.cos(th); let nx = s * R - c * dr, nz = c * R + s * dr, l = Math.hypot(nx, nz) || 1; let jag = v.flat && i === rows ? (k === 'stump' ? 0 : r() * 1.6) : 0; g.v(s * R, y + jag, c * R, nx / l, -dy, nz / l, j / seg * us, y * vs, [clamp(.42 + y * .3, .42, 1), mossy(y), v.bark, 0]); }
    if (b0 >= 0) for (let j = 0; j < seg; j++) g.i.push(b0 + j, b0 + j + 1, st + j, b0 + j + 1, st + j + 1, st + j); b0 = st;
  }
  if (v.flat) { const m = g.v(0, v.H - (k === 'stump' ? 0 : .1), 0, 0, 1, 0, .5, v.H * vs, [.8, 1, 0, 0]); const s2 = g.p.length / 3; for (let j = 0; j <= seg; j++) { const th = j / seg * 6.2832, R = radius(v, v.H, th); g.v(Math.sin(th) * R, v.H, Math.cos(th) * R, 0, 1, 0, .5 + Math.sin(th), v.H * vs + Math.cos(th), [.8, 1, 0, 0]); } for (let j = 0; j < seg; j++) g.i.push(m, s2 + j, s2 + j + 1); }
  for (const [y, a, L, R, up] of v.limbs) { const s = Math.sin(a), c = Math.cos(a), p = []; const n = far ? 2 : 14; for (let i = 0; i <= n; i++) { const q = i / n, wb = far ? 0 : (r() - .5) * R * .16; p.push([s * L * q + c * wb, y + up * L * q, c * L * q - s * wb, R * (1.25 - q * .55) * (far ? 1 : .94 + r() * .1)]); } p.push([s * L * 1.25, y + up * L * 1.25 + .12, c * L * 1.25, R * .2]); g.tube(p, far ? 4 : 11, [.9, .95, v.bark, 0], 1, .6); }
  if (!far && v.R > .4) for (let i = 0; i < 16; i++) { const y = lerp(3, v.flat ? v.H * .9 : v.crown + 4, r()), a = r() * 6.28, L = lerp(.35, 1.8, r()), s = Math.sin(a), c = Math.cos(a), R = radius(v, y, a) * .9; g.tube([[s * R, y, c * R, .035], [s * (R + L * .6), y - L * .08, c * (R + L * .6), .022], [s * (R + L), y - L * .3, c * (R + L), .006]], 4, [.8, .5, 0, 0], 1, 1); }
  // surface roots, gripping the ground and running off under the moss
  if (!far && v.R > .4 && !(v.flat && k !== 'snag' && k !== 'stump')) for (let i = 0; i < (k === 'grand' ? 13 : 8); i++) { let a = i / (k === 'grand' ? 13 : 8) * 6.283 + r() * .5; const R = radius(v, 0, a), L = R * lerp(.8, 1.9, r()), w = v.R * lerp(.16, .30, r()), p = []; for (let j = 0; j <= 6; j++) { const q = j / 6, d = R * .72 + L * q; a += (r() - .5) * .16; p.push([Math.sin(a) * d, .62 * Math.pow(1 - q, 2.2) * (v.R + .5) - .02 - q * .34, Math.cos(a) * d, w * (1.15 - q * .85)]); } g.tube(p, 8, [.75, .75, v.bark, 0], 1, .7); }
  if (k === 'grand') for (const [a, y, L] of [[1, 31, 9], [3.3, 28, 10], [5, 33, 7]]) { const s = Math.sin(a), c = Math.cos(a); g.tube([[s * .4, y, c * .4, .4], [s * 1.7, y + 1.6, c * 1.7, .34], [s * 2.1, y + L * .6, c * 2.1, .22], [s * 2.2, y + L, c * 2.2, .04]], 6, [1, .2, 1, 0], 1, .6); }
  return g.done();
}
function crownGeo(k, far) {
  const v = V[k], g = new Geo(), r = rng(k.charCodeAt(0) * 97 + 3), big = v.R > .3, ce = v.cell;
  const n = k === 'grand' ? 230 : big ? (far ? 44 : 120) : k === 'pine' ? (far ? 12 : 30) : (far ? 20 : 54), droop = k === 'spruce' ? .3 : k === 'pine' ? -.1 : .55, spread = big ? (k === 'grand' ? 6.5 : k === 'spruce' ? 5.4 : 4.6) : k === 'pine' ? 1.3 : 2.5;
  if (!v.flat) for (let i = 0; i < n; i++) {
    const q = Math.pow((i + r()) / n, big ? .85 : 1), y = lerp(v.crown, v.H * .985, q), a = i * 2.39996 + r() * .6, s = Math.sin(a), c = Math.cos(a), L = spread * Math.pow(1 - q, .62) * lerp(.7, 1.15, r()) * (q < .12 && big ? .75 : 1) + .35, w = L * (far ? .78 : k === 'grand' ? .42 : .56), shade = lerp(.62, 1.1, q), c1 = [shade * .75, shade * .75, shade * .75, .1], c2 = [shade * 1.15, shade * 1.15, shade * 1.05, 1.6 * (big ? 1 : .6)], P = []; const m = far ? 2 : 4;
    for (let j = 0; j <= m; j++) { const t = j / m, d = L * t; P.push([s * d, y + L * (.12 * t - droop * t * t), c * d, w * (ce === CELL.cedar ? .95 : 1) * (t < .01 ? .7 : 1)]); }
    g.strip(P, c, 0, -s, ce, c1, c2);
    if (!far) { const tl = .36 * (r() < .5 ? 1 : -1); g.strip(P.map((p, j) => [p[0], p[1] - .05 - .12 * L * (j / m), p[2], p[3] * .8]), c * .8, tl + .5 * Math.sign(tl), -s * .8, ce, c1, c2); }
    if (big && !far && q < .5 && r() < .4) { const d = L * lerp(.25, .7, r()), b = lerp(.6, 1.7, r()), yy = y + L * (.12 * d / L - droop * d * d / L / L); g.strip([[s * d, yy, c * d, b * .55], [s * d, yy - b * .5, c * d, b * .55], [s * d, yy - b, c * d, b * .5]], s, 0, c, CELL.beard, [.8, .8, .7, .3], [1.15, 1.15, .95, 2.2]); }
  }
  // lichen and dead spray on the bare lower trunk
  if (big && !far) { for (let i = 0; i < (k === 'grand' ? 26 : 13); i++) { const y = lerp(2.2, Math.min(v.H, v.crown + 3), r()), a = r() * 6.28, s = Math.sin(a), c = Math.cos(a), R = radius(v, y, a), L = lerp(.7, 2.1, r()); g.strip([[s * R * .9, y, c * R * .9, L * .7], [s * (R + L * .5), y - .05 * L, c * (R + L * .5), L * .7], [s * (R + L), y - .3 * L, c * (R + L), L * .6]], c, 0, -s, CELL.dead, [.8, .8, .8, .1], [.9, .9, .9, .7]); const b = lerp(.35, 1.1, r()), d = R + L * lerp(.2, .7, r()); g.strip([[s * d, y - .02, c * d, b * .6], [s * d, y - b * .5, c * d, b * .6], [s * d, y - b, c * d, b * .5]], s, 0, c, CELL.beard, [.8, .8, .7, .2], [1.15, 1.15, .95, 1.8]); } }
  for (const [y, a, L, R, up] of v.limbs) { const s = Math.sin(a), c = Math.cos(a); for (let i = 0; i < (far ? 2 : 6); i++) { const d = lerp(.7, L * 1.1, (i + r()) / (far ? 2 : 6)), b = lerp(.4, 1.15, r()); g.strip([[s * d, y + up * d - R * .5, c * d, b * .6], [s * d, y + up * d - R - b * .5, c * d, b * .6], [s * d, y + up * d - R - b, c * d, b * .5]], s, 0, c, CELL.beard, [.8, .8, .7, .1], [1.2, 1.2, 1, 1.8]); } if (v.crown < 90) for (const e of [-.5, 0, .5]) { const a2 = a + e, s2 = Math.sin(a2), c2 = Math.cos(a2), x = s * L, z = c * L, yy = y + up * L; g.strip([[x, yy, z, 1.1], [x + s2 * 1, yy - .05, z + c2 * 1, 1.3], [x + s2 * 2, yy - .55, z + c2 * 2, 1.1]], c2, 0, -s2, ce, [.7, .7, .7, .2], [1.1, 1.1, 1, 1.4]); } }
  return g.done();
}

/* ---------- Understory ---------- */
function plants() {
  const r = rng(77), out = {}, W = (a, b) => lerp(a, b, r());
  const make = f => { const g = new Geo(); f(g); return g.done(); };
  const radial = (g, n, len, wid, rise, droop, cell, seg, sh = [.55, 1.1], sw = .8) => { for (let i = 0; i < n; i++) { const a = i / n * 6.283 + W(-.3, .3), s = Math.sin(a), c = Math.cos(a), L = len * W(.78, 1.12), P = []; for (let j = 0; j <= seg; j++) { const t = j / seg; P.push([s * L * t * .85, L * (rise * t - droop * t * t), c * L * t * .85, wid * L]); } g.strip(P, c, 0, -s, cell, [sh[0], sh[0], sh[0], 0], [sh[1], sh[1], sh[1], sw]); } };
  out.fern = make(g => { radial(g, 11, 1.0, .50, 1.05, .90, CELL.fern, 6); radial(g, 6, .72, .48, 1.4, .8, CELL.fern, 4, [.6, 1.2]); });
  out.oakfern = make(g => { for (let i = 0; i < 5; i++) { const x = W(-.3, .3), z = W(-.3, .3), a = W(0, 6.28), s = Math.sin(a), c = Math.cos(a), h = W(.12, .26), L = W(.26, .42); g.strip([[x, h * .8, z, L * .9], [x + s * L * .5, h, z + c * L * .5, L * .95], [x + s * L, h * .82, z + c * L, L * .8]], c, 0, -s, CELL.trio, [.8, .85, .7, .3], [1.2, 1.25, .95, .6]); } });
  out.club = make(g => { for (let i = 0; i < 4; i++) { const a = W(0, 6.28), h = W(1.1, 2.3), lx = Math.sin(a) * h * .35, lz = Math.cos(a) * h * .35, x0 = W(-.2, .2), z0 = W(-.2, .2); g.tube([[x0, -.1, z0, .02], [x0 + lx * .6, h * .45, z0 + lz * .6, .019], [x0 + lx, h, z0 + lz, .013]], 5, [1, 1, 1, .1], .1, .1); } });
  out.clubTop = make(g => { const r2 = rng(77); const w = (a, b) => lerp(a, b, r2()); for (let i = 0; i < 9 * 5 + 14 * 2; i++) r(); let s0 = 4; for (let i = 0; i < s0; i++) { const a = i * 1.7 + .4, h = 1.2 + i * .33, lx = Math.sin(a) * h * .35, lz = Math.cos(a) * h * .35; for (let j = 0; j < 7; j++) { const b = j * 2.4 + i, q = .12 + .4 * (1 - j / 9), d = w(.16, .42), x = lx + Math.sin(b) * d, z = lz + Math.cos(b) * d, y = h - .05 + w(-.06, .16) + (j > 5 ? .12 : 0), L = w(.40, .62), s = Math.sin(b), c = Math.cos(b); g.strip([[x - s * L * .55, y + .02, z - c * L * .55, L * 1.1], [x, y + .05, z, L * 1.15], [x + s * L * .6, y - .09, z + c * L * .6, L * 1.1]], c, 0, -s, CELL.club, [.85, .9, .8, .5], [1.2, 1.15, .9, 1]); } g.strip([[0, -.1, 0, .09], [lx * .6, h * .45, lz * .6, .08], [lx, h, lz, .06]], 1, 0, 0, CELL.dead, [1.1, 1, .8, 0], [1.1, 1, .8, .4]); g.strip([[0, -.1, 0, .09], [lx * .6, h * .45, lz * .6, .08], [lx, h, lz, .06]], 0, 0, 1, CELL.dead, [1.1, 1, .8, 0], [1.1, 1, .8, .4]); } });
  out.skunk = make(g => radial(g, 8, .85, .5, 1.25, .5, CELL.skunk, 4, [.5, 1.15], .3));
  out.berry = make(g => { for (let i = 0; i < 9; i++) { const a = i * 2.4, s = Math.sin(a), c = Math.cos(a), L = W(.7, 1.25), o = W(.2, .6); const P = []; for (let j = 0; j <= 3; j++) { const t = j / 3; P.push([s * o * L * t * (1 + t * .5), L * (t - .12 * t * t), c * o * L * t * (1 + t * .5), L * .85]); } g.strip(P, c, 0, -s, CELL.berry, [.6, .6, .6, 0], [1.15, 1.15, 1.05, 1]); } });
  out.salmon = make(g => { for (let i = 0; i < 8; i++) { const a = i * 2.4, s = Math.sin(a), c = Math.cos(a), L = W(.8, 1.5), P = []; for (let j = 0; j <= 4; j++) { const t = j / 4; P.push([s * L * .5 * t * t, L * (t - .2 * t * t), c * L * .5 * t * t, L * .6]); } g.strip(P, c, 0, -s, CELL.salmon, [.6, .6, .6, 0], [1.15, 1.15, 1.05, 1]); } });
  out.bunch = make(g => { for (let i = 0; i < 5; i++) { const x = W(-.2, .2), z = W(-.2, .2), y = W(.05, .1), L = W(.1, .15), a = W(0, 6.28), s = Math.sin(a), c = Math.cos(a); g.strip([[x - s * L / 2, y, z - c * L / 2, L], [x, y + .012, z, L], [x + s * L / 2, y, z + c * L / 2, L]], c, 0, -s, CELL.bunch, [1, 1, 1, .1], [1.1, 1.1, 1.05, .1]); } });
  out.moss = make(g => { for (let i = 0; i < 3; i++) { const a = i * 1.05 + .2, s = Math.sin(a), c = Math.cos(a), x = W(-.05, .05), z = W(-.05, .05); g.strip([[x, -.015, z, .24], [x + W(-.02, .02), .085, z + W(-.02, .02), .25]], c, 0, s, CELL.moss, [.42, .42, .4, 0], [1.05, 1.05, .9, .1]); } });
  out.sedge = make(g => { for (let i = 0; i < 4; i++) { const a = i * .8, s = Math.sin(a), c = Math.cos(a); g.strip([[0, -.03, 0, .5], [0, .3, 0, .55], [.04, .58, .03, .6]], c, 0, s, i === 3 ? CELL.cotton : CELL.sedge, [.5, .45, .4, 0], [1.2, 1.1, .9, .7]); } });
  out.seedling = make(g => { for (let i = 0; i < 9; i++) { const q = i / 9, a = i * 2.4, s = Math.sin(a), c = Math.cos(a), y = .1 + q * .75, L = .42 * (1 - q * .7); g.strip([[0, y, 0, L * .8], [s * L * .5, y + .02, c * L * .5, L * .9], [s * L, y - .07, c * L, L * .7]], c, 0, -s, CELL.hemlock, [.8, .8, .8, 0], [1.3, 1.3, 1.1, .4]); } g.strip([[0, 0, 0, .1], [0, .9, 0, .16]], 1, 0, 0, CELL.hemlock, [.7, .6, .5, 0], [1.2, 1.2, 1, .4]); });
  return out;
}
function rockGeo(seed) { const g = new T.IcosahedronGeometry(1, 4), p = g.attributes.position, n = p.count, c = new Float32Array(n * 4); for (let i = 0; i < n; i++) { let x = p.getX(i), y = p.getY(i), z = p.getZ(i); const d = 1 + (vn(x * 1.6 + seed, z * 1.6 + y * 1.3) - .5) * .42 + (vn(x * 4 + y * 3, z * 4 + seed) - .5) * .13; p.setXYZ(i, x * d, y * d, z * d); c[i * 4] = 1; } g.setAttribute('aC', new T.BufferAttribute(c, 4)); // weld normals by direction
  g.computeVertexNormals(); const N = g.attributes.normal, map = new Map(); for (let i = 0; i < n; i++) { const k = p.getX(i).toFixed(3) + p.getY(i).toFixed(3) + p.getZ(i).toFixed(3); let a = map.get(k); if (!a) map.set(k, a = [0, 0, 0]); a[0] += N.getX(i); a[1] += N.getY(i); a[2] += N.getZ(i); } for (let i = 0; i < n; i++) { const a = map.get(p.getX(i).toFixed(3) + p.getY(i).toFixed(3) + p.getZ(i).toFixed(3)), l = Math.hypot(...a); N.setXYZ(i, a[0] / l, a[1] / l, a[2] / l); } return g; }

/* ---------- Draw only what's near and in view ---------- */
const CS = 9;
class Pool {
  constructor(scene, geo, material, near, far, cap) { this.l = []; this.near = near; this.far = far; this.geo = geo; this.mat = material; this.scene = scene; this.cap = cap; }
  add(m, x, y, z, r) { this.l.push([m, x, y, z, r, Math.floor(x / CS) * 4096 + Math.floor(z / CS)]); }
  build() {
    const l = this.l.sort((a, b) => a[5] - b[5]), n = l.length; this.m = new Float32Array(n * 16); this.s = new Float32Array(n * 4); this.cells = []; let c = null;
    l.forEach((e, i) => { e[0].toArray(this.m, i * 16); this.s.set([e[1], e[2], e[3], e[4]], i * 4); if (!c || c.k !== e[5]) this.cells.push(c = { k: e[5], a: i, b: i, lo: [1e9, 1e9, 1e9], hi: [-1e9, -1e9, -1e9] }); c.b = i + 1; for (let k = 0; k < 3; k++) { c.lo[k] = Math.min(c.lo[k], e[1 + k] - e[4]); c.hi[k] = Math.max(c.hi[k], e[1 + k] + e[4]); } });
    for (const q of this.cells) { q.x = (q.lo[0] + q.hi[0]) / 2; q.y = (q.lo[1] + q.hi[1]) / 2; q.z = (q.lo[2] + q.hi[2]) / 2; q.r = Math.hypot(q.hi[0] - q.lo[0], q.hi[1] - q.lo[1], q.hi[2] - q.lo[2]) / 2; }
    this.l = null; const me = this.mesh = new T.InstancedMesh(this.geo, this.mat, Math.max(1, Math.min(n, this.cap || n))); me.instanceMatrix.setUsage(T.DynamicDrawUsage); me.frustumCulled = false; me.count = 0; this.scene.add(me); return this;
  }
  update(cx, cy, cz, P, k) {
    const out = this.mesh.instanceMatrix.array, far = this.far * k, near = this.near * k, max = this.mesh.instanceMatrix.count, s = this.s, m = this.m; let n = 0;
    for (const c of this.cells) {
      const dx = c.x - cx, dz = c.z - cz, d = Math.sqrt(dx * dx + dz * dz); if (d - c.r > far || d + c.r < near) continue; let ok = true; for (let i = 0; i < 5; i++) { const p = P[i]; if (p.normal.x * c.x + p.normal.y * c.y + p.normal.z * c.z + p.constant < -c.r) { ok = false; break; } } if (!ok) continue;
      for (let i = c.a; i < c.b && n < max; i++) {
        const o = i * 4, x = s[o], y = s[o + 1], z = s[o + 2], r = s[o + 3], ex = m[i * 16 + 12] - cx, ez = m[i * 16 + 14] - cz, q = ex * ex + ez * ez; if (q > far * far || q < near * near) continue;
        ok = true; for (let j = 0; j < 5; j++) { const p = P[j]; if (p.normal.x * x + p.normal.y * y + p.normal.z * z + p.constant < -r) { ok = false; break; } } if (!ok) continue;
        const a = i * 16, b = n * 16; for (let j = 0; j < 16; j++) out[b + j] = m[a + j]; n++;
      }
    }
    this.mesh.count = n; this.mesh.visible = n > 0; const at = this.mesh.instanceMatrix; at.clearUpdateRanges(); at.addUpdateRange(0, n * 16); at.needsUpdate = true; return n;
  }
}

/* ---------- Build it ---------- */
const GC = 8, grid = new Map(), gk = (x, z) => Math.floor(x / GC) * 4096 + Math.floor(z / GC);
function put(x0, z0, x1, z1, o) { for (let i = Math.floor(x0 / GC); i <= Math.floor(x1 / GC); i++) for (let j = Math.floor(z0 / GC); j <= Math.floor(z1 / GC); j++) { const k = i * 4096 + j; let a = grid.get(k); if (!a) grid.set(k, a = []); a.push(o); } }
const EMPTY = []; export const near = (x, z) => grid.get(gk(x, z)) || EMPTY;
export const trees = [], logs = [], rocks = [], wake = new T.Vector3();
export let cabin = null;
export const treeR = (t, y, th) => radius(t.v, (y - t.y) / t.s, th - t.yaw) * t.s;

export function build(scene, tex, atlasTex, opt) {
  const R = rng(1907), rr = (a, b) => lerp(a, b, R()), pools = [], M = new T.Matrix4(), Q = new T.Quaternion(), P = new T.Vector3(), Sc = new T.Vector3(), E = new T.Euler();
  HG = new Float32Array((HN + 1) * (HN + 1)); for (let j = 0; j <= HN; j++) for (let i = 0; i <= HN; i++) HG[j * (HN + 1) + i] = rawH(HO + i * HS, HO + j * HS);
  const TA = { tA: tex.scaly, tAn: tex.scalyN, tB: tex.moss, tBn: tex.mossN }, TC = { tA: tex.cedar, tAn: tex.cedarN, tB: tex.moss, tBn: tex.mossN };
  const wood = [mat('wood', TA), mat('wood', TC)], bough = mat('leaf', { tA: atlasTex }, { sway: 1, trans: .75, ao: .85, gloss: .25 }), herb = far => mat('leaf', { tA: atlasTex }, { sway: 1, push: 1, trans: .7, ao: .9, gloss: .55, far });

  /* trees */
  const occ = new Map(), free = (x, z, d) => { const c = 6; for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) { const a = occ.get((Math.floor(x / c) + i) * 4096 + Math.floor(z / c) + j); if (a) for (const o of a) if (Math.hypot(o[0] - x, o[1] - z) < Math.max(d, o[2])) return false; } return true; }, take = (x, z, d) => { const k = Math.floor(x / 6) * 4096 + Math.floor(z / 6); (occ.get(k) || occ.set(k, []).get(k)).push([x, z, d]); };
  const plant = (k, x, z, s, yaw, dy = 0) => { const v = V[k], t = { k, v, x, z, y: Math.min(...[0, 1, 2, 3, 4, 5].map(i => height(x + Math.sin(i * 1.047) * v.R * s * 1.5, z + Math.cos(i * 1.047) * v.R * s * 1.5)), height(x, z)) - .1 + dy, s, yaw, r: v.R * s, top: 0, limbs: [] }; t.top = t.y + v.top * s; t.H = t.y + v.H * s; t.br = radius(v, 0, 0) * s * 1.6 + .2; trees.push(t); for (const [y, a, L, r, up] of v.limbs) { const an = a + yaw, sx = Math.sin(an), cz = Math.cos(an); const l = { x, z, dx: sx, dz: cz, L: L * s, y: t.y + y * s, up, r: r * s, an, t, limb: 1 }; t.limbs.push(l); logs.push(l); } take(x, z, k === 'pole' || k === 'pine' ? 1.6 : 4.6); return t; };
  const hero = {}; hero.snag = plant('den', ...PL.snag, 1, Math.PI); hero.grand = plant('grand', ...PL.cedar, 1, 2.8); 
  hero.stump = plant('stump', 54, 11, 1, 1); hero.nest = plant('spruce', -29, 3, 1, .4); hero.pine = plant('pine', PL.bog[0], PL.bog[1], 1.35, 0); plant('spruce', PL.cabin[0] - 7.5, PL.cabin[1] - 4, 1.05, 1); plant('hemlock', PL.cabin[0] + 6.5, PL.cabin[1] + 3.5, 1, 2); plant('hemlock', PL.sink[0] - 8, PL.sink[1] + 5, 1, 4);
  const ok = (x, z, big) => { const d = Math.hypot(x, z); if (d > 148) return false; if (creekD(x, z) < (big ? 4.8 : 3.8)) return false; const b = dist(x, z, PL.bog); if (b < (big ? 27 : 24)) return false; if (dist(x, z, PL.sink) < 7.5 || dist(x, z, PL.cabin) < 7 || dist(x, z, PL.cedar) < (big ? 9.5 : 6) || big && Math.hypot(x - 42, z + 31.5) < 7 || pathD(x, z) < (big ? 2.2 : 1.4)) return false; if (Math.abs(x - (66 - z) * .08) < 4.4 && z < 64 && z > 32) return false; return true; };
  for (let i = 0, n = 0; i < 9000 && n < 780; i++) { const x = rr(-148, 148), z = rr(-148, 148); if (!ok(x, z, 1) || !free(x, z, 4.6)) continue; const wet = creekD(x, z) < 14, q = R(); const nb = dist(x, z, PL.bog) < 42; const k = nb ? (q < .7 ? 'cedar' : 'hemlock') : wet ? (q < .55 ? 'spruce' : q < .92 ? 'hemlock' : 'snag') : q < .55 ? 'hemlock' : q < .73 ? 'spruce' : q < .91 ? 'cedar' : 'snag'; plant(k, x, z, (nb ? .72 : 1) * rr(.72, 1.18) * (k === 'snag' ? rr(.6, 1.15) : 1), R() * 6.28); n++; }
  for (let i = 0, n = 0; i < 5000 && n < 420; i++) { const x = rr(-140, 140), z = rr(-140, 140); if (!ok(x, z, 0) || !free(x, z, 1.7)) continue; plant('pole', x, z, rr(.4, 1.15), R() * 6.28); n++; }
  for (let i = 0, n = 0; i < 900 && n < 44; i++) { const a = R() * 6.28, d = Math.sqrt(R()) * 28, x = PL.bog[0] + Math.sin(a) * d, z = PL.bog[1] + Math.cos(a) * d; if (d < 5 || height(x, z) < BOGY + .02 || !free(x, z, 2.6)) continue; plant('pine', x, z, rr(.5, 1.1), R() * 6.28); n++; }
  const tm = t => { E.set(0, t.yaw, 0); return new T.Matrix4().compose(P.set(t.x, t.y, t.z), Q.setFromEuler(E), Sc.set(t.s, t.s, t.s)); };
  const FAR = 96, LOD = 26;
  for (const k in V) { const v = V[k], list = trees.filter(t => t.k === k), one = k === 'grand' || k === 'den', A = new Pool(scene, trunkGeo(k), wood[v.bark], 0, one ? FAR : LOD), B = one ? null : new Pool(scene, trunkGeo(k, 1), wood[v.bark], LOD, FAR), C = new Pool(scene, crownGeo(k), bough, 0, one ? FAR : LOD), D = one ? null : new Pool(scene, crownGeo(k, 1), bough, LOD, FAR); for (const t of list) { const m = tm(t), h = v.H * t.s / 2, r = Math.hypot(h, 5.5 * t.s) + 1; for (const p of [A, B, C, D]) p && p.add(m, t.x, t.y + h, t.z, r); put(t.x - t.br, t.z - t.br, t.x + t.br, t.z + t.br, t); } pools.push(...[A, B, C, D].filter(Boolean)); }

  /* fallen logs: some are nurse logs with a row of seedlings on their backs */
  const LG = new Geo(), logTops = [];
  const fell = (x, z, yaw, L, r, y0, y1) => { const dx = Math.sin(yaw), dz = Math.cos(yaw); y0 = y0 ?? height(x, z) + r * .45; y1 = y1 ?? height(x + dx * L, z + dz * L) + r * .3; let sag = 0; for (let i = 1; i < 8; i++) { const q = i / 8, g = height(x + dx * L * q, z + dz * L * q) - r * .35 - lerp(y0, y1, q); sag = Math.max(sag, g); } y0 += sag * .8; y1 += sag * .8; const l = { x, z, dx, dz, L, y: y0, up: (y1 - y0) / L, r, an: yaw, t: null }; logs.push(l); const n = 14, p = []; for (let i = 0; i <= n; i++) { const q = i / n; p.push([x + dx * L * q, y0 + (y1 - y0) * q, z + dz * L * q, r * (1.04 - q * .18) * (1 + (h2(i, x * 9 | 0) - .5) * .07)]); } LG.tube(p, 18, [.85, .62, 0, 0], Math.max(1, Math.round(r * 4)), .55, 1); { const s = LG.p.length / 3, a = p[0]; const m = LG.v(a[0], a[1], a[2], -dx, 0, -dz, .5, .5, [.35, .1, 0, 0]); const st = s - 1; LG.tube([[a[0] + dx * .01, a[1], a[2] + dz * .01, r * 1.04], [a[0] + dx * .5, a[1], a[2] + dz * .5, r * .75], [a[0] + dx * .52, a[1], a[2] + dz * .52, .01]], 14, [.22, .1, 0, 0], 2, 1); }
    // root wad
    if (r > .42 && L > 9) { for (let i = 0; i < 13; i++) { const a = i / 13 * 6.283 + R() * .3, q = r * rr(1.7, 3.1), sx = dz, sz = -dx, c = Math.cos(a), s = Math.sin(a), X = x - dx * .15, Z = z - dz * .15; LG.tube([[X, y0, Z, r * .5], [X + sx * c * q * .5 - dx * .25, y0 + s * q * .5, Z + sz * c * q * .5 - dz * .25, r * .26], [X + sx * c * q - dx * rr(0, .5), y0 + s * q + rr(-.2, .2), Z + sz * c * q - dz * rr(0, .5), .025]], 6, [.6, .55, 0, 0], 1, .7); } } return l; };
  hero.bridge = fell(6.5, 41, Math.PI + .08, 25, .68, height(6.5, 41) + .75, height(4.5, 16) + .45);
  hero.guide = fell(38.5, -28.5, 2.2, 11, .42);
  const seeds = [];
  for (let i = 0, n = 0; i < 900 && n < 66; i++) { const x = rr(-112, 112), z = rr(-112, 112), yaw = R() * 6.28, L = rr(6, 21), r = rr(.2, .62), x1 = x + Math.sin(yaw) * L, z1 = z + Math.cos(yaw) * L; if (Math.abs(height(x, z) - height(x1, z1)) > 4) continue; let bad = 0; for (let k = 0; k <= 5; k++) { const a = lerp(x, x1, k / 5), b = lerp(z, z1, k / 5); if (!free(a, b, 0) || !ok(a, b, 0)) { bad = 1; break; } for (const t of near(a, b)) if (Math.hypot(t.x - a, t.z - b) < t.br + r) bad = 1; if (dist(a, b, PL.snag) < 5) bad = 1; } if (bad) continue; const l = fell(x, z, yaw, L, r); n++; if (r > .32) for (let k = 0; k < L * .9; k++) if (R() < .5) seeds.push([l, R()]); }
  for (const l of logs) { const x1 = l.x + l.dx * l.L, z1 = l.z + l.dz * l.L, p = l.r + .1; put(Math.min(l.x, x1) - p, Math.min(l.z, z1) - p, Math.max(l.x, x1) + p, Math.max(l.z, z1) + p, l); }
  const lm = new T.Mesh(LG.done(), wood[0]); lm.frustumCulled = false; scene.add(lm);

  /* rocks: creek boulders, forest boulders, pale limestone at the sinkhole */
  const RK = [0, 1].map(s => new Pool(scene, rockGeo(s * 7 + 2), mat('rock', { tB: tex.moss, tBn: tex.mossN, tC: tex.rock, tCn: tex.rockN }), 0, 80)); pools.push(...RK);
  const rock = (x, z, a, b, c, dy = 0) => { const y = height(x, z) + b * dy, yaw = R() * 6.28, o = { x, y, z, a, b, c, co: Math.cos(yaw), si: Math.sin(yaw), rock: 1 }; rocks.push(o); E.set(0, yaw, 0); RK[R() < .5 ? 0 : 1].add(new T.Matrix4().compose(P.set(x, y, z), Q.setFromEuler(E), Sc.set(a, b, c)), x, y, z, Math.max(a, b, c) * 1.3); const m = Math.max(a, c) * 1.2; put(x - m, z - m, x + m, z + m, o); return o; };
  for (let i = 0; i < 240; i++) { const x = rr(-118, 118), z = creekZ(x) + rr(-4.4, 4.4), s = Math.pow(R(), 2.4) * .8 + .12; if (Math.abs(x - 6) < 1.6) continue; rock(x, z, s * rr(.9, 1.4), s * rr(.55, .85), s, .1); }
  for (let i = 0; i < 80; i++) { const x = rr(-110, 110), z = rr(-110, 110), s = Math.pow(R(), 2) * 1.2 + .25; if (!ok(x, z, 0) || !free(x, z, 1)) continue; rock(x, z, s * rr(1, 1.5), s * rr(.6, .9), s, .05); }
  for (let i = 0; i < 40; i++) { const a = i / 40 * 6.283 + rr(-.1, .1), d = rr(5.4, 11), x = PL.sink[0] + Math.sin(a) * d, z = PL.sink[1] + Math.cos(a) * d, s = rr(.7, 1.9); rock(x, z, s * 1.1, s * rr(.8, 1.3), s, .15); }
  hero.pillar = rock(PL.sink[0], PL.sink[1], 1.25, 3.1, 1.15, .2); hero.ledge = rock(PL.sink[0] + 2.5, PL.sink[1] + 1.6, 1.5, .85, 1.25, 0); flood.y0 = flood.y = height(hero.ledge.x, hero.ledge.z) + .22; flood.rise = .52;

  /* cabin: a small Forest Service style cabin with somebody's lantern lit */
  { const [cx, cz] = PL.cabin, y = height(cx, cz) + .35, g = new Geo(), wd = [.105, .07, .046, .25], dk = [.05, .036, .028, .3], tin = [.10, .125, .13, .9], W2 = 2.4, D2 = 2, wall = 2.3, ridge = 3.9, lamp = [3.2, 1.35, .38, 2.6];
    g.box(cx, y - .3, cz + .7, 5, .3, 5.8, dk); for (let i = 0; i < 11; i++) { const yy = y + .1 + i * .21; for (const s of [-1, 1]) { g.box(cx, yy, cz + s * D2, 4.9, .2, .16, wd); g.box(cx + s * W2, yy, cz, .16, .2, 4.1, wd); } }
    for (const s of [-1, 1]) for (let i = 0; i < 8; i++) g.box(cx + s * W2, y + wall + .08 + i * .2, cz, .1, .2, 4 * (1 - (i + .5) / 8), wd);
    const sl = Math.hypot(2.9, 1.75); { const s0 = g.p.length / 3; for (const s of [-1, 1]) { const st = g.p.length / 3, ny = 2.9 / sl, nz = s * 1.75 / sl; const zz = s > 0 ? 3.6 : 2.7, yy = ridge - zz * 1.75 / 2.9; for (const [a, b] of [[-1, 0], [1, 0], [1, 1], [-1, 1]]) g.v(cx + a * 3, y + (b ? yy : ridge) + .06, cz + s * b * zz, 0, ny, nz, a * 1.5, b * 1.7, tin); if (s > 0) g.i.push(st, st + 2, st + 1, st, st + 3, st + 2); else g.i.push(st, st + 1, st + 2, st, st + 2, st + 3); } }
    for (const s of [-1, 1]) g.box(cx + s * 2.6, y + .7, cz + 3.3, .12, 2, .12, dk);
    // window and door on the porch side (south), window on the west side facing the creek trail
    g.box(cx - 1.1, y + 1.25, cz + D2 + .07, .95, .85, .06, lamp); g.box(cx - 1.1, y + 1.25, cz + D2 + .11, .05, .85, .05, dk); g.box(cx - 1.1, y + 1.25, cz + D2 + .11, .95, .05, .05, dk); g.box(cx + .9, y + .95, cz + D2 + .09, .85, 1.8, .06, [.13, .1, .07, .3]);
    g.box(cx - W2 - .07, y + 1.25, cz + .1, .06, .8, .95, lamp); g.box(cx - W2 - .11, y + 1.25, cz + .1, .05, .8, .05, dk); g.box(cx - W2 - .11, y + 1.25, cz + .1, .05, .05, .95, dk);
    g.tube([[cx + 1.4, y + 2.8, cz - .9, .09], [cx + 1.4, y + 4.7, cz - .9, .09]], 8, tin); for (let i = 0; i < 24; i++) g.tube([[cx + W2 + .15, y + .05 + (i / 6 | 0) * .19, cz - 1.4 + (i % 6) * .2, .085], [cx + W2 + .62, y + .05 + (i / 6 | 0) * .19, cz - 1.4 + (i % 6) * .2, .085]], 7, [.16, .11, .07, .1], 1, 1, 1);
    const m = new T.Mesh(g.done(), mat('plain', {}, { side: T.DoubleSide })); scene.add(m); cabin = { x: cx, z: cz, y, W: 3, ridge: y + ridge + .1, slope: 1.75 / 2.9, zf: 3.6, zb: 2.7, bx: W2 + .1, bz: D2 + .1, floor: y - .15 }; put(cx - 4, cz - 4, cx + 4, cz + 5, { cabin: 1 }); }

  /* footbridge over the gully: planks, moss and one log rail */
  { const g = new Geo(), e = [-.406, -.914], y0 = Math.max(rawH(GULLY[0] - e[0] * 2.3, GULLY[1] - e[1] * 2.3), rawH(GULLY[0] + e[0] * 2.3, GULLY[1] + e[1] * 2.3)) + .10, ry = Math.atan2(e[0], e[1]), nx = e[1], nz = -e[0]; for (let i = 0; i < 17; i++) { const a = (i - 8) * .29; g.box(GULLY[0] + e[0] * a, y0 - .03 + (h2(i, 3) - .5) * .012, GULLY[1] + e[1] * a, 1.15, .06, .27, i % 5 === 2 ? [.10, .115, .05, .1] : [.15, .125, .10, .1], ry); } for (const s of [-1, 1]) g.tube([[GULLY[0] - e[0] * 2.6 + nx * s * .4, y0 - .17, GULLY[1] - e[1] * 2.6 + nz * s * .4, .11], [GULLY[0] + e[0] * 2.6 + nx * s * .4, y0 - .17, GULLY[1] + e[1] * 2.6 + nz * s * .4, .11]], 9, [.08, .06, .045, .1], 1, 1, 1);
    for (let i = 0; i < 5; i++) { const a = -2.2 + i * 1.1, X = GULLY[0] + e[0] * a + nx * .56, Z = GULLY[1] + e[1] * a + nz * .56; g.tube([[X, y0 - .2, Z, .055], [X, y0 + .82, Z, .050]], 8, [.16, .12, .085, .1], 1, 1, 1); } g.tube([[GULLY[0] - e[0] * 2.5 + nx * .56, y0 + .86, GULLY[1] - e[1] * 2.5 + nz * .56, .07], [GULLY[0] + e[0] * 2.5 + nx * .56, y0 + .86, GULLY[1] + e[1] * 2.5 + nz * .56, .062]], 10, [.17, .13, .09, .1], 1, 1, 1); scene.add(new T.Mesh(g.done(), mat('plain', {}, { side: T.DoubleSide }))); put(GULLY[0] - 3, GULLY[1] - 3, GULLY[0] + 3, GULLY[1] + 3, { deck: 1, x: GULLY[0], z: GULLY[1], ex: e[0], ez: e[1], y: y0, hl: 2.47, hw: .58 }); }

  /* terrain in chunks, fine near, coarse far, with skirts to hide the joins */
  const gm = mat('ground', { tA: tex.moss, tAn: tex.mossN, tB: tex.duff, tBn: tex.duffN, tC: tex.gravel, tCn: tex.gravelN }), chunks = [], CN = 32;
  const nearT = new Float32Array((HN + 1) * (HN + 1)); for (const t of trees) { const rad = t.br * 1.9 + .5, a = Math.floor((t.x - rad - HO) / HS), b = Math.ceil((t.x + rad - HO) / HS), c = Math.floor((t.z - rad - HO) / HS), d = Math.ceil((t.z + rad - HO) / HS); for (let j = Math.max(0, c); j <= Math.min(HN, d); j++) for (let i = Math.max(0, a); i <= Math.min(HN, b); i++) { const q = Math.hypot(HO + i * HS - t.x, HO + j * HS - t.z), k = j * (HN + 1) + i; nearT[k] = Math.max(nearT[k], smooth(rad, t.br * .5, q)); } }
  const mk = (i0, j0, st) => { const n = CN / st, g = new Geo(), idx = (i, j) => (j + 1) * (n + 3) + i + 1; for (let j = -1; j <= n + 1; j++) for (let i = -1; i <= n + 1; i++) { const sk = i < 0 || j < 0 || i > n || j > n, a = clamp(i0 + clamp(i, 0, n) * st, 0, HN), b = clamp(j0 + clamp(j, 0, n) * st, 0, HN), k = b * (HN + 1) + a, x = HO + a * HS, z = HO + b * HS, h = HG[k], hx = HG[k + (a < HN ? 1 : 0)] - HG[k - (a > 0 ? 1 : 0)], hz = HG[b < HN ? k + HN + 1 : k] - HG[b > 0 ? k - HN - 1 : k]; const l = Math.hypot(hx, 1, hz), cd = creekD(x, z), wet = smooth(4.2, 2.4, cd) + smooth(9, 6, dist(x, z, PL.sink)) * .5, bog = smooth(27, 21, dist(x, z, PL.bog)); g.v(x, h - (sk ? .7 : 0), z, -hx / l, 1 / l, -hz / l, 0, 0, [clamp(nearT[k] * .8 - bog * .6 + (vn(x * .09, z * .09) - .5) * .5 + 1.5 * smooth(1.05, .35, pathD(x, z) + (vn(x * 1.3, z * 1.3) - .5) * .5), -1, 1), clamp(wet, 0, 1), nearT[k] * .85, bog]); }
    for (let j = 0; j < n + 2; j++) for (let i = 0; i < n + 2; i++) { const a = j * (n + 3) + i; g.i.push(a, a + n + 3, a + 1, a + 1, a + n + 3, a + n + 4); } return g.done(); };
  for (let j = 0; j < HN; j += CN) for (let i = 0; i < HN; i += CN) { const x = HO + (i + CN / 2) * HS, z = HO + (j + CN / 2) * HS; if (Math.hypot(x, z) > 158) continue; const a = new T.Mesh(mk(i, j, 1), gm), b = new T.Mesh(mk(i, j, 4), gm); scene.add(a, b); chunks.push({ x, z, a, b }); }

  /* water */
  { const g = new Geo(); let p = -1; for (let i = 0; i <= 260; i++) { const x = -150 + i * 300 / 260, z = creekZ(x), s = .405 * Math.cos(x * .045 + .4) + .42 * Math.cos(x * .12 + 1), l = Math.hypot(1, s), nx = -s / l, nz = 1 / l; for (let k = 0; k <= 4; k++) { const d = (k / 4 - .5) * 9.5; const q = g.v(x + nx * d, creekY(x), z + nz * d, 0, 1, 0, x, k / 4, [1, 0, 0, 0]); if (i && k) g.i.push(q - 6, q - 1, q - 5, q - 5 + 0, q - 1, q); } }
    const c = [PL.bog[0], BOGY - .1, PL.bog[1]], m = g.v(c[0], c[1], c[2], 0, 1, 0, 0, 0, [0, 0, 0, 0]); for (let i = 0; i <= 40; i++) { const a = i / 40 * 6.283; g.v(c[0] + Math.sin(a) * 27, c[1], c[2] + Math.cos(a) * 27, 0, 1, 0, 0, 0, [0, 0, 0, 0]); if (i) g.i.push(m, m + i, m + i + 1); }
    const wm = custom(`varying vec3 vW;varying vec4 vC;varying vec2 vUv;attribute vec4 aC;void main(){vC=aC;vUv=uv;vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`,
      `varying vec3 vW;varying vec4 vC;varying vec2 vUv;uniform sampler2D tN,tH;uniform vec3 uWake;void main(){float fl=vC.r;float dep=vW.y-(texture2D(tH,(vW.xz+160.)/320.5).r);
       vec2 f=vec2(1.,0.)*fl;float t=uTime*.55;vec2 p=vW.xz*vec2(.32,.62);vec3 a=texture2D(tN,p+f*t).xyz-.5,b=texture2D(tN,p*1.9+vec2(.3)+f*t*1.5).xyz-.5;vec2 r=(a.xy+b.xy)*(.5*fl+.03);
       {vec2 d=vW.xz-uPl.xz;float l=length(d);float b=dot(d,uWake.xy),a=abs(dot(d,vec2(-uWake.y,uWake.x)));float ring=sin(l*40.-uTime*9.)*exp(-l*5.)*smoothstep(.02,.12,l);float vee=exp(-pow((a+b*.42-.03)*16.,2.))*smoothstep(.05,-.1,b)*exp(b*1.1);r+=d/max(l,.02)*(ring*.38+vee*.9)*uWake.z;}
       float rain=0.;{vec2 q=vW.xz*2.2;vec2 i=floor(q);float h=fract(sin(dot(i,vec2(12.9,78.2)))*43758.);float tt=fract(uTime*.7+h);vec2 c=fract(q)-.5-.25*(vec2(h,fract(h*7.))-.5);float d=length(c);rain=sin((d-tt*.5)*44.)*smoothstep(.09,.0,abs(d-tt*.5))*(1.-tt);r+=c/max(d,.01)*rain*.10*uWet;}
       vec3 n=normalize(vec3(r.x,1.,r.y));vec3 V=normalize(cameraPosition-vW);float fr=.04+.96*pow(1.-max(dot(n,V),0.),4.);
       vec3 R=reflect(-V,n);R.y=abs(R.y);float trees=texture2D(uGobo,vec2(atan(R.x,R.z)*1.3,R.y*.35)+r*.4).g;vec3 sky=fogCol(R)*mix(.18,1.,smoothstep(.35,.62,trees+R.y*.35));
       vec3 deep=mix(vec3(.045,.032,.012),vec3(.012,.013,.009),smoothstep(.1,.8,dep))*(uSky*1.4+uSunC*gobo(vW)*.8);vec3 c=mix(deep,sky,fr);
       vec3 H=normalize(V+uSun);c+=uSunC*gobo(vW)*pow(max(dot(n,H),0.),160.)*1.6;
       float foam=smoothstep(.62,.8,texture2D(uGobo,p*.8+f*t*.5).b+smoothstep(.16,.0,dep)*.28+a.x*.4)*fl;c=mix(c,(uSky*.6+uSunC*gobo(vW)*.3)*.75,foam*.55);
       for(int i=0;i<3;i++){vec3 d=uLP[i]-vW;float l2=dot(d,d);c+=uLC[i]*pow(max(dot(n,normalize(V+normalize(d))),0.),60.)/(1.+l2*.1);}
       gl_FragColor=vec4(fogged(c,vW),clamp(smoothstep(0.,.12,dep)*(.5+dep*1.4)+fr*.5+foam*.4,0.,1.)*smoothstep(-.02,.03,dep));}`,
      { uWake: { value: wake }, tN: { value: tex.mossN }, tH: { value: (() => { const f = new Uint16Array((HN + 1) * (HN + 1)); for (let i = 0; i < f.length; i++) f[i] = T.DataUtils.toHalfFloat(HG[i]); const t = new T.DataTexture(f, HN + 1, HN + 1, T.RedFormat, T.HalfFloatType); t.magFilter = t.minFilter = T.LinearFilter; t.needsUpdate = true; return t; })() } }, { transparent: true, depthWrite: false, side: T.DoubleSide });
    const w = new T.Mesh(g.done(), wm); w.frustumCulled = false; w.renderOrder = 2; scene.add(w);
    const g2 = new Geo(), m2 = g2.v(0, 0, 0, 0, 1, 0, 0, 0, [0, 0, 0, 0]); for (let i = 0; i <= 40; i++) { const a = i / 40 * 6.283; g2.v(Math.sin(a) * 12, 0, Math.cos(a) * 12, 0, 1, 0, 0, 0, [0, 0, 0, 0]); if (i) g2.i.push(m2, m2 + i, m2 + i + 1); } const fm = flood.mesh = new T.Mesh(g2.done(), wm); fm.position.set(PL.sink[0], flood.y, PL.sink[1]); fm.renderOrder = 2; scene.add(fm); }

  /* understory */
  const PG = plants(), reg = {}, dens = opt.small ? .75 : 1;
  const pl = (k, far, cap, r) => reg[k] = { p: new Pool(scene, PG[k], herb(far), 0, far, cap), r }; pl('fern', 34, 0, 1); pl('oakfern', 17, 1300, .5); pl('clubTop', 46, 0, 2.2); pl('skunk', 40, 0, 1); pl('berry', 40, 0, 1.5); pl('salmon', 38, 0, 1.5); pl('bunch', 13, 900, .3); pl('sedge', 34, 0, .7); pl('seedling', 34, 0, 1); pl('moss', 6.5, opt.small ? 1500 : 2600, .2);
  const pp = (k, x, z, s, y) => { E.set(rr(-.12, .12), R() * 6.28, rr(-.12, .12)); y = y ?? height(x, z); reg[k].p.add(new T.Matrix4().compose(P.set(x, y - .02, z), Q.setFromEuler(E), Sc.set(s, s * rr(.85, 1.15), s)), x, y + .4 * s, z, reg[k].r * s); };
  const clear = (x, z) => { for (const t of near(x, z)) if (t.v && Math.hypot(t.x - x, t.z - z) < t.br * .8) return false; return dist(x, z, PL.cabin) > 4 && pathD(x, z) > .75; };
  for (let i = 0; i < 40000 * dens; i++) { const x = rr(-118, 118), z = rr(-118, 118); if (x * x + z * z > 118 * 118 || !clear(x, z)) continue; const cd = creekD(x, z), h = height(x, z), bg = dist(x, z, PL.bog), sk = dist(x, z, PL.sink), pat = vn(x * .11 + 40, z * .11), pat2 = vn(x * .16, z * .16 + 70), q = R(), wa = cd < 6 ? creekY(x) : -99; if (h < wa + .06) continue;
    if (bg < 27) { if (h > BOGY - .1 && q < .55) pp('sedge', x, z, rr(.5, 1.05)); continue; }
    if (sk < 13) { if (q < .6 && sk > 3.4 && h > flood.y + .1) pp('fern', x, z, rr(.5, 1.15)); continue; }
    if (cd < 9) { if (q < .22) pp('clubTop', x, z, rr(.6, 1.1)); else if (q < .33 && cd < 6.5) pp('skunk', x, z, rr(.6, 1.15)); else if (q < .46) pp('salmon', x, z, rr(.7, 1.2)); else if (q < .80) pp('fern', x, z, rr(.5, 1.05)); continue; }
    if (h < -1.2 && pat > .52) { if (q < .34) pp('skunk', x, z, rr(.6, 1.2)); else if (q < .54) pp('clubTop', x, z, rr(.6, 1.15)); else if (q < .80) pp('fern', x, z, rr(.5, 1)); continue; }
    if (pat > .55) { if (q < .26) pp('berry', x, z, rr(.6, 1.35)); else if (q < .33) pp('seedling', x, z, rr(.6, 1.7)); else if (q < .52) pp('fern', x, z, rr(.4, .9)); } else if (pat2 > .55) { if (q < .46) pp('fern', x, z, rr(.4, 1)); else if (q < .51) pp('clubTop', x, z, rr(.5, .9)); } else if (q < .035) pp('seedling', x, z, rr(.5, 1.5)); }
  for (let i = 0; i < 24000 * dens; i++) { const x = rr(-114, 114), z = rr(-114, 114); if (!clear(x, z) || creekD(x, z) < 4 || dist(x, z, PL.bog) < 26) continue; const p = vn(x * .3, z * .3); if (p > .47) pp('oakfern', x, z, rr(.7, 1.3)); else if (p < .34) pp('bunch', x, z, rr(.8, 1.3)); }
  for (const [l, q] of seeds) { const s = rr(.4, 1.5) * (q > .8 ? 1.6 : 1); pp(R() < .75 ? 'seedling' : 'fern', l.x + l.dx * l.L * q, l.z + l.dz * l.L * q, R() < .75 ? s : s * .5, l.y + l.up * l.L * q + l.r * .86); }
  for (const l of logs) if (!l.limb) for (let i = 0; i < l.L * 9; i++) { const q = R(), a = rr(-1, 1), rad = l.r * (1.04 - q * .18); pp('moss', l.x + l.dx * l.L * q + l.dz * Math.sin(a) * rad, l.z + l.dz * l.L * q - l.dx * Math.sin(a) * rad, rr(.5, .9), l.y + l.up * l.L * q + Math.cos(a) * rad); } else for (let i = 0; i < l.L * 11; i++) { const q = R(), a = rr(-.9, .9), rad = l.r * (1.25 - q * .55); pp('moss', l.x + l.dx * l.L * q + l.dz * Math.sin(a) * rad, l.z + l.dz * l.L * q - l.dx * Math.sin(a) * rad, rr(.4, .8), l.y + l.up * l.L * q + Math.cos(a) * rad); }
  for (const k in reg) pools.push(reg[k].p); for (const p of pools) p.build();

  /* endless moss sprigs and litter around the squirrel, placed by a repeating hash so they never move */
  const carpet = new T.InstancedMesh(PG.moss, herb(5.2), opt.small ? 1500 : 2400); carpet.frustumCulled = false; scene.add(carpet); let cx0 = 1e9, cz0 = 1e9;
  const carpetAt = (x, z) => { const st = opt.small ? .27 : .215, n = 5.2 / st | 0, i0 = Math.round(x / st), j0 = Math.round(z / st); if (Math.abs(i0 - cx0) < 3 && Math.abs(j0 - cz0) < 3) return; cx0 = i0; cz0 = j0; let k = 0; const a = carpet.instanceMatrix.array, max = carpet.instanceMatrix.count; for (let j = -n; j <= n; j++) for (let i = -n; i <= n; i++) { if (i * i + j * j > n * n || k >= max) continue; const I = i0 + i, J = j0 + j, h = h2(I, J), h3 = h2(J + 77, I); const X = (I + h - .5) * st, Z = (J + h3 - .5) * st; const p = vn(X * .8 + 3, Z * .8); if (p < .36 || creekD(X, Z) < 3.2 || !clear(X, Z)) continue; const s = .35 + h * .65 * p * 1.5, an = h3 * 6.28, c = Math.cos(an) * s, d = Math.sin(an) * s, o = k * 16; a[o] = c; a[o + 1] = 0; a[o + 2] = -d; a[o + 3] = 0; a[o + 4] = 0; a[o + 5] = s; a[o + 6] = 0; a[o + 7] = 0; a[o + 8] = d; a[o + 9] = 0; a[o + 10] = c; a[o + 11] = 0; a[o + 12] = X; a[o + 13] = height(X, Z); a[o + 14] = Z; a[o + 15] = 1; k++; } carpet.count = k; carpet.instanceMatrix.needsUpdate = true; };

  const fr = new T.Frustum(), pm = new T.Matrix4(); let view = 1;
  return { pools, hero, atlasGeo: PG, herb, wood, bough, setView(v) { view = v; }, update(cam, px, pz) {
    pm.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); fr.setFromProjectionMatrix(pm); const P5 = fr.planes, c = cam.position; let n = 0; for (const p of pools) n += p.update(c.x, c.y, c.z, P5, p.near || p.far > 60 ? view : 1); carpetAt(px, pz);
    for (const k of chunks) { const d = Math.hypot(k.x - c.x, k.z - c.z), f = d < 26 * view; k.a.visible = f; k.b.visible = !f && d < 108 * view; } return n; } };
}

/* ---------- What's underfoot ---------- */
const SWIM = .062; // how deep it floats: back and head above the water
export function surf(x, z, y, slack = .42) {
  let h = height(x, z), what = 'ground', ref = null; const w = water(x, z); if (w > h) { if (w - h > SWIM) { h = w - SWIM; what = 'water'; } else what = 'wade'; }
  for (const o of near(x, z)) {
    if (o.L) { const ax = x - o.x, az = z - o.z, t = ax * o.dx + az * o.dz; if (t < -.02 || t > o.L) continue; const d = Math.abs(ax * o.dz - az * o.dx), q = t / o.L, r = o.r * (o.limb ? 1.25 - q * .55 : 1.04 - q * .18); if (d >= r) continue; const c = o.y + o.up * t, e = Math.sqrt(r * r - d * d); if (c - e > y + slack) continue; if (c + e > h) { h = c + e; what = o.limb ? 'limb' : 'log'; ref = o; } }
    else if (o.rock) { const ax = x - o.x, az = z - o.z, u = (ax * o.co - az * o.si) / o.a, v = (ax * o.si + az * o.co) / o.c, q = u * u + v * v; if (q < 1) { const t = o.y + o.b * Math.sqrt(1 - q) * .97; if (t > h) { h = t; what = 'rock'; ref = o; } } }
    else if (o.cabin) { const c = cabin, ax = x - c.x, az = z - c.z; if (Math.abs(ax) < c.W && az < c.zf && az > -c.zb) { const t = c.ridge - Math.abs(az) * c.slope; if (y > t - .5 || (Math.abs(ax) < c.bx && Math.abs(az) < c.bz)) { if (t > h) { h = t; what = 'roof'; } } else if (c.floor > h) { h = c.floor; what = 'wood'; } } }
    else if (o.deck) { const ax = x - o.x, az = z - o.z; if (Math.abs(ax * o.ex + az * o.ez) < o.hl && Math.abs(ax * o.ez - az * o.ex) < o.hw && y > o.y - slack && o.y > h) { h = o.y; what = 'wood'; } }
    else if (o.v && o.v.flat) { const d = Math.hypot(x - o.x, z - o.z); if (y > o.H - .5 && d < radius(o.v, o.v.H, Math.atan2(x - o.x, z - o.z) - o.yaw) * o.s && o.H > h) { h = o.H; what = 'top'; ref = o; } }
  }
  surf.what = what; surf.ref = ref; return h;
}
