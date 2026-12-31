// Builds scenery off the main thread: ground, water, roads, trails, streams, trees and undergrowth.
import { spotsIn } from './spots.js?v=20';
import { cabinAt, World, VEG as E, noise, hash, ss, T, X0, Z0, NX, NY } from './world.js?v=20';
let W, ready;
const NV = 64;
function rng(a, b, c) { let s = (Math.imul(a, 73856093) ^ Math.imul(b, 19349663) ^ Math.imul(c, 83492791)) >>> 0; return () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

async function chunk({ x, z, size, n = NV }) {
  const st = size / n, far = size > 2048, shell = st >= 16; if (!far) await W.need(x - 48, z - 48, x + size + 48, z + size + 48);
  const m = n + 3, H = new Float32Array(m * m), Wt = new Float32Array(m * m).fill(-1e4), A = new Uint8Array(m * m * 4), O = W.over, g = {}, K = [0, 0, 0, 0, 0]; let lo = 1e9, hi = -1e9, wet = false;
  for (let j = 0, i = 0; j < m; j++) for (let k = 0; k < m; k++, i++) {
    const px = x + (k - 1) * st, pz = z + (j - 1) * st; let h, can = 0, type = 0;
    if (far) {
      const u = Math.max(0, Math.min(O.w - 1.01, (px - X0) / 64)), v = Math.max(0, Math.min(O.h - 1.01, (pz - Z0) / 64)), a = u | 0, b = v | 0, s = u - a, t = v - b, q = b * O.w + a;
      h = (O.z[q] * (1 - s) + O.z[q + 1] * s) * (1 - t) + (O.z[q + O.w] * (1 - s) + O.z[q + O.w + 1] * s) * t - 10;
      const c = O.c[Math.round(v) * O.w + Math.round(u)]; if (c < 32) can = c * 1.5; else type = c - 32;
      if (c === 62) { Wt[i] = 0; h = -12; wet = true; } else if (c === 63) { Wt[i] = h; h -= 6; wet = true; } else h = Math.max(h, 1);
      if (h > 0) h += can * .8;
    } else {
      W.ground(px, pz, st <= 4, g); h = g.h; can = W.canopy(px, pz); W.open(px, pz, K);
      if (g.sd < st * 1.5 && g.lvl === g.lvl) { Wt[i] = g.lvl; wet = true; }
      if (shell && g.sd > 0) h += can * (.7 + .3 * noise(px * .05, pz * .05));
      A[i * 4 + 2] = 255 * Math.max(1 - ss(0, 3.5, g.sd + noise(px * .2, pz * .2) * 2 - 1), 1 - ss(.2, 2.2, g.wd), 1 - ss(.3, 2.6, g.rd + noise(px * .4, pz * .4) - .5));
    }
    H[i] = h; A[i * 4] = Math.min(255, can * 26); if (far) { A[i * 4 + 1] = type === 2 || type === 3 ? 255 : type === 1 ? 70 : 0; A[i * 4 + 3] = type === 4 ? 130 : type === 5 ? 255 : 0; } else { A[i * 4 + 1] = 255 * (K[0] + K[2] * .5 + K[1] * .27); A[i * 4 + 3] = 255 * Math.min(1, K[3] * .5 + K[4]); }
  }
  const e = n + 1, tot = e * e + e * 4, P = new Float32Array(tot * 3), Nn = new Int8Array(tot * 4), C = new Uint8Array(tot * 4);
  const put = (d, j, k, drop) => {
    const i = (j + 1) * m + k + 1, h = H[i]; P[d * 3] = k * st; P[d * 3 + 1] = h - drop; P[d * 3 + 2] = j * st; const a = H[i - 1] - H[i + 1], b = H[i - m] - H[i + m], l = 127 / Math.hypot(a, b, 2 * st);
    Nn[d * 4] = a * l; Nn[d * 4 + 1] = 2 * st * l; Nn[d * 4 + 2] = b * l; C.set(A.subarray(i * 4, i * 4 + 4), d * 4); if (!drop) { if (h < lo) lo = h; if (h > hi) hi = h; }
  };
  for (let j = 0, d = 0; j < e; j++) for (let k = 0; k < e; k++) put(d++, j, k, 0);
  const sk = Math.max(1, st * 1.6); for (let k = 0; k < e; k++) { put(e * e + k, 0, k, sk); put(e * e + e + k, n, k, sk); put(e * e + 2 * e + k, k, 0, sk); put(e * e + 3 * e + k, k, n, sk); }
  const out = { P, N: Nn, C, lo: lo - sk, hi };
  if (wet) {                                    // water surface with the depth below each corner
    const id = new Int32Array(e * e).fill(-1), wp = [], wi = [];
    const vert = (j, k) => {
      const d = j * e + k; if (id[d] >= 0) return id[d]; const i = (j + 1) * m + k + 1; let l = Wt[i];
      if (l < -999) for (const o of [1, -1, m, -m, m + 1, m - 1, -m - 1, 1 - m]) if (Wt[i + o] > -999) { l = Wt[i + o]; break; }
      if (l < -999) l = H[i] - 2; wp.push(k * st, l, j * st, l - H[i]); return id[d] = wp.length / 4 - 1;
    };
    for (let j = 0; j < n; j++) for (let k = 0; k < n; k++) {
      let w = false, l = -1e4; for (const [a, b] of [[0, 0], [1, 0], [0, 1], [1, 1]]) { const i = (j + b + 1) * m + k + a + 1; if (Wt[i] > -999) { l = Wt[i]; if (H[i] < l + .35) w = true; } }
      if (w) { const a = vert(j, k), b = vert(j, k + 1), c = vert(j + 1, k), d = vert(j + 1, k + 1); wi.push(a, c, b, b, c, d); }
    }
    if (wi.length) { out.WP = new Float32Array(wp); out.WI = new Uint16Array(wi); }
  }
  return out;
}

// Roads, trails and streams as strips laid over the ground
async function strips({ x, z, size }) {
  await W.need(x - 48, z - 48, x + size + 48, z + size + 48); const R = { p: [], a: [], i: [] }, S = { p: [], a: [], i: [] }, B = { p: [], i: [] }, g = {};
  const strip = (O, run, tx, tz, cols, fn) => {
    const q = run.p, n = run.n; let s = 0, prev = -1;
    for (let i = 0; i < n; i++) {
      const X = q[i * 3] + tx, Z = q[i * 3 + 2] + tz; if (i) s += Math.hypot(X - tx - q[i * 3 - 3], Z - tz - q[i * 3 - 1]);
      const i0 = Math.max(0, i - 1), i1 = Math.min(n - 1, i + 1); let dx = q[i1 * 3] - q[i0 * 3], dz = q[i1 * 3 + 2] - q[i0 * 3 + 2]; const l = Math.hypot(dx, dz) || 1; dx /= l; dz /= l;
      const inside = k => { const a = (q[k * 3] + q[k * 3 + 3]) / 2 + tx, b = (q[k * 3 + 2] + q[k * 3 + 5]) / 2 + tz; return a >= x && a < x + size && b >= z && b < z + size; };
      const L = i > 0 && inside(i - 1), N = i < n - 1 && inside(i); if (!L && !N) { prev = -1; continue; }
      const b = O.p.length / 3; fn(X, Z, q[i * 3 + 1], dx, dz, s, i / (n - 1), n);
      if (L && prev >= 0) for (let c = 0; c < cols - 1; c++) O.i.push(prev + c, prev + c + 1, b + c, prev + c + 1, b + c + 1, b + c); prev = b;
    }
  };
  const box = (cx, cy, cz, dx, dz, L, H, D) => { const b = B.p.length / 3; for (const [u, v, w] of [[-1, 0, -1], [1, 0, -1], [1, 0, 1], [-1, 0, 1], [-1, 1, -1], [1, 1, -1], [1, 1, 1], [-1, 1, 1]]) B.p.push(cx - x + dx * u * L / 2 - dz * w * D / 2, cy + v * H, cz - z + dz * u * L / 2 + dx * w * D / 2); for (const f of [[0, 1, 5, 4], [2, 3, 7, 6], [1, 2, 6, 5], [3, 0, 4, 7], [4, 5, 6, 7], [3, 2, 1, 0]]) B.i.push(b + f[0], b + f[2], b + f[1], b + f[0], b + f[3], b + f[2]); };
  const done = new Set();
  for (let tj = Math.floor((z - Z0) / T); tj <= Math.floor((z + size - 1 - Z0) / T); tj++) for (let ti = Math.floor((x - X0) / T); ti <= Math.floor((x + size - 1 - X0) / T); ti++) {
    const t = W.tiles.get(ti + '_' + tj); if (!t || done.has(t)) continue; done.add(t);
    for (const r of t.roads.runs) {
      const h = r.hw, C = [[-h - .8, 0, -.3], [-h, 1, -.03], [0, 1, .06], [h, 1, -.03], [h + .8, 0, -.3]]; let last = null;
      strip(R, r, t.x, t.z, 5, (X, Z, y, dx, dz, s) => {
        for (const [o, a, d] of C) { R.p.push(X - x - dz * o, y + d, Z - z + dx * o); R.a.push(o, s, r.cls, a); }
        W.ground(X, Z, false, g); const br = g.br || g.h < y - 1.3;
        if (br || last?.br) if (last) { const L = Math.hypot(X - last.X, Z - last.Z), mx = (X + last.X) / 2, mz = (Z + last.Z) / 2, my = (y + last.y) / 2; if (L < 30) { box(mx, my - .75, mz, dx, dz, L + .3, .65, h * 2 + .9); for (const e of [-1, 1]) { box(mx - dz * e * (h + .3), my + .45, mz + dx * e * (h + .3), dx, dz, L + .3, .28, .12); box(mx - dz * e * (h + .35), my - .5, mz + dx * e * (h + .35), dx, dz, .2, 1.2, .2); } } }
        last = { X, Z, y, br };
      });
    }
    for (const r of t.trails.runs) {            // trails hug the ground; boardwalk across the bogs
      const q = r.p, p = []; for (let i = 0; i < r.n - 1; i++) { const L = Math.hypot(q[i * 3 + 3] - q[i * 3], q[i * 3 + 5] - q[i * 3 + 2]), k = Math.max(1, Math.round(L / 2)); for (let c = 0; c < k; c++) p.push(q[i * 3] + (q[i * 3 + 3] - q[i * 3]) * c / k, 0, q[i * 3 + 2] + (q[i * 3 + 5] - q[i * 3 + 2]) * c / k); }
      p.push(...q.slice(-3));
      strip(R, { p, n: p.length / 3 }, t.x, t.z, 3, (X, Z, y, dx, dz, s) => {
        const c = W.ground(X, Z, true, g); const road = c.rd < .5 || c.sd < -1.5, wetgap = c.wd < 1 || c.sd < 0, base = Math.max(c.h, wetgap ? (c.wd < 1 ? c.wy : c.lvl) + .3 : -1e9), bog = (W.canopy(X, Z) < 4 && W.cover(X, Z) === 34) || wetgap;
        if (wetgap && !road) box(X, base + .1, Z, dx, dz, 2.3, .1, 1.1);   // planks, solid so water can't paint over them
        for (const o of [-1, 0, 1]) { const w = o * (bog ? .55 : .8), hh = bog ? base + .2 : W.ground(X - dz * w, Z + dx * w, true, g).h + .05; R.p.push(X - x - dz * w, hh, Z - z + dx * w); R.a.push(w, s, bog ? 4 : 3, road ? 0 : bog ? 1 : o ? 0 : 1); }
      });
    }
    for (const r of t.streams.runs) { const h = r.hw + .7; strip(S, r, t.x, t.z, 3, (X, Z, y, dx, dz, s, f, n) => { const i = Math.round(f * (n - 1)), a = Math.max(0, i - 1), b = Math.min(n - 1, i + 1), sl = Math.min(1, Math.abs(r.p[a * 3 + 1] - r.p[b * 3 + 1]) / (Math.hypot(r.p[a * 3] - r.p[b * 3], r.p[a * 3 + 2] - r.p[b * 3 + 2]) + .1) * 6); for (const o of [-1, 0, 1]) { S.p.push(X - x - dz * h * o, y, Z - z + dx * h * o); S.a.push(o * h, s, r.hw, sl); } }); }
  }
  const f = o => ({ p: new Float32Array(o.p), a: o.a && new Float32Array(o.a), i: new Uint32Array(o.i) }); return { R: f(R), S: f(S), B: f(B) };
}

// Tree kinds are listed in forest.js. Each stand type has its own mix:
//            hemlock spruce redcedar yellow mtn.h pine r.alder s.alder snag
const MIX = {
  [E.WH]: [80, 9, 4, 1, 2, 0, 0, 0, 4], [E.SS]: [25, 64, 2, 0, 1, 0, 5, 0, 3], [E.SH]: [45, 45, 4, 1, 1, 0, 1, 0, 3], [E.CE]: [26, 4, 58, 0, 3, 3, 0, 0, 6], [E.MC]: [33, 4, 37, 0, 8, 14, 0, 0, 4], [E.MH]: [8, 5, 0, 14, 70, 0, 0, 0, 3], [E.DC]: [4, 1, 16, 0, 9, 67, 0, 0, 3],
  [E.MS]: [50, 33, 14, 0, 1, 0, 2, 0, 0], [E.RA]: [6, 12, 0, 0, 0, 0, 80, 2, 0], [E.SR]: [12, 45, 2, 0, 0, 0, 40, 0, 1], [E.AS]: [0, 2, 0, 0, 4, 0, 0, 94, 0], [E.TS]: [8, 12, 4, 2, 6, 0, 8, 60, 0], [E.LS]: [0, 0, 0, 10, 35, 55, 0, 0, 0], [E.WHB]: [5, 45, 0, 0, 5, 40, 5, 0, 0]
};
const OLD = [0, 1, 2, 3, 4, 5, 9, 10, 11];
async function trees({ x, z, size, gap, far }) {
  await W.need(x - 48, z - 48, x + size + 48, z + size + 48); const out = [], n = Math.round(size / gap), g = {}, r = rng(x, z, far ? 7 : 1);
  const SP = spotsIn(x, z, n * gap, 32);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const a = r(), b = r(), c = r(), d = r(), e = r(), px = x + (i + a) * gap, pz = z + (j + b) * gap, can = W.canopy(px, pz), v = W.veg(px, pz); let h, p;
    if (can > 8) { p = far ? .96 : .74 + Math.min(.24, can * .012); h = can * (.62 + .66 * c * c + .1 * d); if (!far && d < .2) h = 2 + 7 * c; }   // young hemlocks wait in the shade
    else if (can > 2) { p = v === E.DC ? .55 : .8; h = can * (.7 + .7 * c); }
    else if (v === E.DC) { p = .4; h = 1.1 + 4.2 * c * c; }                    // stunted pines scattered over muskeg
    else if (v === E.AS || v === E.TS) { p = v === E.AS ? .75 : .28; h = 1.6 + 2.6 * c; }
    else if (v === E.MS || v === E.RA) { p = .55; h = 1 + 3 * c; }
    else if (v === E.LS || v === E.WHB) { p = .05; h = .9 + 2.4 * c * c; }
    else if (v === E.MC || v === E.CE) { p = .5; h = 1.2 + 4 * c * c; }
    else if (v && v < 11) { p = .5; h = 1.2 + 4 * c; } else continue;
    if (e > p) continue; W.ground(px, pz, !far, g); if (g.sd < 1.5 || g.wd < .8 || g.rd < (far ? 0 : 2 + h * .03) || g.td < 1) continue;
    let q = d * 100, k = 0; const M = MIX[v] || MIX[E.SH]; for (; k < 8 && (q -= M[k]) >= 0; k++); k = OLD[k];
    if (k === 2 && c * .999 < ss(60, 520, g.h + 90 * noise(px * .01, pz * .01))) k = 3;    // redcedar gives way to yellow-cedar uphill
    if (g.rd < 9 && !far && e < p * .5 && g.h < 400) { k = v === E.DC ? 5 : 9; h = Math.min(Math.max(h, 2.5), 4 + 6 * c); }     // alder lines the roads
    if (g.sd < 22 && g.h < 12 && g.lvl < 1 && k !== 9 && d > .35) k = 1;                 // salt spray favours spruce along the beach
    if (h < 14 && k < 3) k = k === 0 ? 6 : k === 1 ? 7 : 8; if (k === 11 && h < 7) k = 6; if (k === 5) h = Math.min(h, 11); if (k === 10) h = Math.min(h, 5); if (k === 9) h = Math.min(h, 24);
    { const [u, w] = cabinAt(px, pz), d = Math.hypot(u, w); if (d < 9 || Math.abs(u) < 7 && w > 0 && w < 30) continue; }          // the cabin's clearing and its view of the lake
    let bad = SP.some(s => (s.x - px) ** 2 + (s.z - pz) ** 2 < s.clear * s.clear); const t = W.tile(px, pz); if (t && t.houses.length) for (const q of t.houses) if (Math.hypot(q.x - px, q.z - pz) < q.l * .5 + 4) { bad = true; break; } if (bad) continue;
    if (far && h < 6) continue; out.push(px - x, g.h - .15, pz - z, h, k, c * 6.28, .82 + e * .36 / p * .55);
  }
  return { t: new Float32Array(out) };
}
// What grows underneath. Kinds: 0 wood and lady fern, 1 deer and sword fern, 2 blueberry, 3 salmonberry, 4 devil's club, 5 skunk cabbage,
// 6 bunchberry mat, 7 bog sedge, 8 cottongrass, 9 Labrador tea and heath, 10 beach ryegrass, 11 cow parsnip, 12 fireweed, 13 red huckleberry and salal,
// 14 pond lily, 15 elderberry, 16 rock, 17 log, 18 stump, 9.5 bog blueberry (a number under 16, because 16 and up are solid things).
// Anything with a showy flower is rare on purpose: this is green country. Lists are [kind, share, smallest, extra height].
const OLDF = [[2, 30, .75, .95], [6, 18, .32, .3], [1, 12, .45, .4], [0, 14, .55, .5], [13, 10, .8, .9], [5, 5, .5, .6], [4, 8, 1.1, .9]], FEW = [[6, 22, .32, .25], [0, 16, .4, .45], [1, 14, .4, .35], [2, 14, .6, .7]], SIDE = [[3, 34, 1.15, 1.1], [2, 22, .85, .9], [4, 12, 1.1, .9], [0, 22, .6, .5], [13, 6, .8, .7], [15, 4, 1.3, .8]];
const UNDER = {
  [E.WH]: OLDF, [E.SH]: OLDF, [E.SS]: [[4, 20, 1, 1], [3, 16, .9, .8], [0, 16, .5, .5], [6, 16, .3, .28], [2, 12, .6, .7], [5, 5, .5, .5], [15, 3, 1.2, .8]], [E.CE]: [[2, 22, .5, .7], [13, 20, .45, .6], [6, 20, .3, .28], [1, 14, .32, .3], [5, 12, .5, .6], [9, 3, .35, .3], [9.5, 5, .3, .25]],
  [E.MC]: [[2, 14, .45, .6], [9.5, 9, .3, .25], [6, 18, .3, .25], [5, 14, .45, .6], [9, 14, .35, .3], [13, 10, .4, .5], [1, 9, .3, .25], [7, 9, .22, .25]], [E.MH]: [[2, 26, .4, .5], [9, 15, .22, .2], [9.5, 6, .24, .2], [6, 12, .28, .2], [1, 8, .3, .2]], [E.DC]: [[7, 64, .24, .26], [9, 15, .25, .28], [9.5, 9, .28, .28], [8, .8, .28, .25], [6, 5, .25, .1], [5, 2, .3, .3]],
  [E.MS]: [[3, 24, .8, .8], [2, 24, .6, .7], [15, 4, 1, 1], [0, 14, .4, .5], [12, .4, .6, .6], [13, 6, .5, .6], [6, 8, .3, .2]], [E.RA]: [[3, 34, .9, .9], [0, 24, .5, .5], [15, 6, 1.1, 1], [4, 9, 1, .8], [11, .7, .8, .5], [5, 6, .5, .5]], [E.AS]: [[0, 34, .5, .5], [3, 28, .7, .7], [11, 1.5, .7, .5], [4, 6, .8, .6]],
  [E.TS]: [[3, 28, .8, .8], [2, 24, .5, .7], [0, 20, .4, .5], [15, 3, 1, .9], [12, .8, .6, .5], [11, .8, .7, .5]], [E.LS]: [[9, 34, .16, .22], [9.5, 8, .2, .16], [7, 36, .14, .2], [8, .4, .2, .2]], [E.WHB]: [[7, 56, .3, .4], [7, 10, .4, .3], [8, 2, .3, .3], [12, .3, .5, .4]]
};
UNDER[E.SR] = UNDER[E.RA];
const BEACH = [[10, 66, .5, .5], [11, 1.2, .8, .6], [12, .5, .6, .5], [3, 8, .7, .6]], ROADSIDE = [[3, 36, .8, .9], [12, .7, .6, .6], [11, 1, .7, .6], [10, 12, .25, .25], [15, 6, 1, .8], [0, 8, .4, .3], [2, 8, .5, .5]], ALPINE = [[9, 28, .1, .12], [9.5, 8, .14, .12], [7, 28, .1, .14]];
// Lay a fallen log to fit the slope, or not at all if any of it would cross a road, a trail, water or a sharp dip.
const LG = {};
function lay(x, z, s, yaw) {
  const e = 13 * s, c = Math.cos(yaw), d = -Math.sin(yaw), n = Math.ceil(e / .8), H = []; for (let i = -n; i <= n; i++) { const u = i / n * e, a = x + c * u, b = z + d * u; W.ground(a, b, true, LG); if (LG.rd < 2.2 + s || LG.td < 1.3 + s || LG.wd < .3 || LG.sd < .3) return null; const [p, q] = cabinAt(a, b); if (Math.abs(p) < 5.6 && q > -3.6 && q < 7.6 || Math.abs(p) < 1.6 && q > 0 && q < 22) return null; H.push(LG.h); }
  let t = 0, m = 0; H.forEach((h, i) => { const u = (i / n - 1) * e; t += u * h; m += u * u; }); t /= m; const y = H.reduce((a, b) => a + b) / H.length; if (Math.abs(t) > .6 || H.some((h, i) => { const g = y + t * (i / n - 1) * e - h; return g > .45 * s + .1 || g < -1.5 * s; })) return null;
  return [yaw + 10 * (Math.round(Math.atan(t) / .02) + 40), y - .04];
}
// how strong the patchiness has to be here before lilies grow (0: none). A 2013 survey of the island's wetlands found floating plants, pondweed included, on 3 to 11% of the water where it looked.
const LILY = new Map();
async function lily(x, z, lvl) {
  const k = Math.floor(x / 12) + ',' + Math.floor(z / 12); if (LILY.has(k)) return LILY.get(k); if (LILY.size > 6000) LILY.clear(); await W.need(x - 130, z - 130, x + 130, z + 130);
  const q = {}, wet = R => { let n = 0; for (let i = 0; i < 12; i++) { W.ground(x + Math.cos(i * .5236) * R, z + Math.sin(i * .5236) * R, false, q); if (q.sd < 0) n++; } return n; }, luck = Math.abs(Math.sin(Math.round(lvl * 2) * 12.9898) * 43758.5453) % 1, in1 = wet(55), in2 = wet(115);
  const w = in2 <= 1 && in1 <= 4 ? (luck < .75 ? .42 : 0) : luck < .45 && in1 <= 4 ? .72 : 0; LILY.set(k, w); return w;
}
async function plants({ x, z, size, dens, far }) {
  await W.need(x - 48, z - 48, x + size + 48, z + size + 48); const out = [], g = {}, r = rng(x, z, far ? 9 : 3), n = size * size * (far ? .3 : dens * 1.7), SP = spotsIn(x, z, size, 24);
  for (let q = 0; q < n; q++) {
    const px = x + r() * size, pz = z + r() * size, a = r(), b = r(), c = r(), can = W.canopy(px, pz), v = W.veg(px, pz), patch = noise(px * .11, pz * .11), damp = noise(px * .05 + 30, pz * .05); W.ground(px, pz, true, g); if (g.rd < .5 || g.td < .25) continue; if (SP.some(s => (s.x - px) ** 2 + (s.z - pz) ** 2 < s.low * s.low)) continue; { const [u, w] = cabinAt(px, pz); if (Math.abs(u) < 5.6 && w > -3.6 && w < 7.6 || Math.abs(u) < 1.1 && w > 0 && w < 22) continue; } let k = -1, s;
    const bank = Math.min(g.sd, g.wd), sea = g.lvl < 1;
    if (g.sd < -1 && !sea && g.sd > -34) {                                      // pond lilies: common in small bog ponds, sparse and only in coves on some lakes, none on the rest
      const dep = g.lvl - g.h; if (far || a > .16 || dep < .25 || dep > 2.4) continue; const w = await lily(px, pz, g.lvl); if (w && noise(px * .045, pz * .045 + 9) > w) out.push(px - x, g.lvl, pz - z, .4 + b * .55, 14, c * 6.28, .85 + b * .25); continue; }
    if (bank < 1.5) { if (bank > .2 && !sea && g.sd < 1.5 && a < .5) { k = 7; s = .35 + b * .4; } else { if (bank < -1.6 || a > .1) continue; k = 16; s = .15 + b * b * .9; } }
    else {
      let L = UNDER[v] || OLDF, cut = 1;
      if (can > 5 && v !== E.DC && (g.td < 3.2 || g.rd > 1.2 && g.rd < 5)) { L = SIDE; cut = 1; }                  // light reaches the edges of trails and roads, so brush walls them in
      else if (g.rd < 4.5) { L = v === E.DC ? UNDER[E.DC] : ROADSIDE; cut = .85; }
      else if (sea && g.h < 6 && g.sd < 26 && can < 5) { L = BEACH; cut = .9; }
      else if (g.h > 560 && can < 2) L = ALPINE;
      else if (v === E.MS && can > 6 || can > 9 && patch < .3 && v !== E.CE) L = FEW;      // deep shade, little but moss
      else if (v === E.BR) { if (a > .15) continue; L = ROADSIDE; }
      if (can > 5) { if (a < .0026) { k = 17; s = .2 + b * .4; } else if (a < .0055) { k = 16; s = .3 + b * .8; } else if (a < .045) { k = 19; s = .45 + b * .9; } } else if (v === E.MS && a < .012) { k = a < .008 ? 18 : 17; s = .3 + b * .25; }
      if (k < 0) { let t = ((a * 7919) % 1) * 100 / cut; for (const [i, w, lo, ex] of L) { let u = w; if (i === 5) u *= damp > .55 ? 2.4 : .3; else if (i === 2 || i === 3 || i === 4) u *= .45 + patch * 1.2; else if (i === 9) u *= 1.5 - damp; else if (i === 9.5) u *= patch > .52 ? 2 : .25; if ((t -= u) < 0) { k = i; s = lo + b * b * ex; break; } } if (k < 0) continue; }
    }
    if (k < 6 && k !== 5 || k === 13 || k === 15) { if (g.td < .4 + s * .34 || g.rd < .3 + s * .45) continue; }          // keep the way itself open
    if (far) { if (k === 4) k = 3; if (k !== 0 && k !== 2 && k !== 3 && k !== 13 && k !== 15) continue; s *= 1.45; }
    let yaw = c * 6.28, y = g.h - .04; if (k > 15) { if (k === 17) { const l = lay(px, pz, s, yaw); if (!l) continue; yaw = l[0]; y = l[1]; } else if (g.rd < s + 1.2 || g.td < s + .8) continue; if (k !== 17) { let lo = g.h; for (const [i, j] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) lo = Math.min(lo, W.ground(px + i * s * 1.3, pz + j * s * 1.3).h); if (g.h - lo > s * .45) continue; y -= (g.h - lo) * .6; } }  // nothing solid hangs out over a bank
    out.push(px - x, y, pz - z, s, k, yaw, .78 + c * .36);
    if (k > 6 && k < 11) for (let i = 0; i < (k === 9.5 ? 3 : k === 8 ? 1 : v === E.DC && dens > .5 ? 4 : 2); i++) {                            // sedge, heath and grass grow in drifts, not single tufts, and bog blueberry in carpets
      const u = px + (r() - .5) * 2.6, w = pz + (r() - .5) * 2.6; W.ground(u, w, true, g); if (g.rd > .5 && g.td > .3 && g.sd > .3 && g.wd > .3) out.push(u - x, g.h - .04, w - z, s * (.6 + .5 * r()), k, r() * 6.28, .75 + r() * .4); }
  }
  return { t: new Float32Array(out) };
}
const jobs = { chunk, strips, trees, plants };
onmessage = async ({ data: m }) => {
  if (m.type === 'init') { W = new World(m.base); W.have = new Set(m.tiles); ready = W.overview(); ready.then(() => postMessage({ up: 1 }), e => postMessage({ up: 0, err: String(e) })); return; }
  if (m.type === 'forget') { W.forget(m.x, m.z, m.r); return; }
  try { await ready; const o = await jobs[m.type](m), tr = []; const walk = v => { if (ArrayBuffer.isView(v)) tr.push(v.buffer); else if (v && typeof v === 'object') Object.values(v).forEach(walk); }; walk(o); postMessage({ id: m.id, o }, [...new Set(tr)]); }
  catch (e) { postMessage({ id: m.id, err: String(e && e.stack || e) }); }
};
