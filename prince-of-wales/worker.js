// Builds scenery off the main thread: ground, water, roads, trails, streams, trees and undergrowth.
import { World, noise, hash, ss, T, X0, Z0, NX, NY } from './world.js?v=1';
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

// kinds: 0 old hemlock, 1 old spruce, 2 cedar, 3 snag, 4 young hemlock, 5 young spruce, 6 shore pine, 7 alder
async function trees({ x, z, size, gap, far }) {
  await W.need(x - 48, z - 48, x + size + 48, z + size + 48); const out = [], n = Math.round(size / gap), g = {}, r = rng(x, z, far ? 7 : 1);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const a = r(), b = r(), c = r(), d = r(), e = r(), px = x + (i + a) * gap, pz = z + (j + b) * gap, can = W.canopy(px, pz), cv = W.cover(px, pz); let k, h, p;
    if (can > 8) { p = far ? .95 : .55 + Math.min(.35, can * .012); h = can * (.62 + .66 * c * c + .1 * d); k = d < .46 ? 0 : d < .72 ? 1 : d < .95 ? 2 : 3; if (h < 14 && k < 3) k = d < .6 ? 4 : 5; }
    else if (can > 2) { p = .75; h = can * (.7 + .7 * c); k = d < .4 ? 4 : d < .8 ? 5 : d < .88 ? 2 : 7; }
    else if (cv === 33) { p = .5; h = 1 + 2.5 * c; k = d < .75 ? 5 : 7; }
    else if (cv === 34) { p = .13; h = 1.5 + 5 * c * c; k = d < .7 ? 6 : 2; }
    else if (cv === 36) { p = .05; h = 1 + 2 * c; k = 4; } else continue;
    if (e > p) continue;
    W.ground(px, pz, !far, g); if (g.sd < 1.5 || g.wd < .8 || g.rd < (far ? 0 : 2 + h * .03) || g.td < 1) continue;
    if (g.rd < 9 && d > .55 && !far) { k = 7; h = Math.min(h, 5 + 6 * c); }
    let bad = false; const t = W.tile(px, pz); if (t && t.houses.length) for (const q of t.houses) if (Math.hypot(q.x - px, q.z - pz) < q.l * .5 + 4) { bad = true; break; } if (bad) continue;
    if (far && h < 7) continue; out.push(px - x, g.h - .15, pz - z, h, k, c * 6.28, .78 + e * .4 / p * .55);
  }
  return { t: new Float32Array(out) };
}
// kinds: 0 fern, 3 devil's club, 4 huckleberry, 6 sedge, 7 dead twig, 8 rock, 9 log, 10 stump
async function plants({ x, z, size, dens }) {
  await W.need(x - 48, z - 48, x + size + 48, z + size + 48); const out = [], g = {}, r = rng(x, z, 3), n = size * size * dens * 1.7;
  for (let q = 0; q < n; q++) {
    const px = x + r() * size, pz = z + r() * size, a = r(), b = r(), c = r(), can = W.canopy(px, pz), cv = W.cover(px, pz), patch = noise(px * .11, pz * .11); W.ground(px, pz, true, g); if (g.rd < .5 || g.td < .25) continue; let k, s;
    const bank = Math.min(g.sd, g.wd);
    if (bank < 1.5) { if (bank < -1.6 || a > .1) continue; k = 8; s = .15 + b * b * .9; }
    else if (g.rd < 4) { if (a > .7) continue; k = a < .5 ? 6 : 4; s = k === 6 ? .2 + b * .3 : .35 + b * .5; }
    else if (can > 4) { if (a < .004) { k = 9; s = .3 + b * .5; } else if (a < .008) { k = 8; s = .3 + b * .8; } else if (patch < .35) { if (a > .3) continue; k = 0; s = .32 + b * .4; } else { if (a > .85) continue; k = c < .5 ? 0 : c < .66 ? 3 : c < .95 ? 4 : 7; s = k === 3 ? .5 + b * .7 : k === 4 ? .6 + b * .8 : .35 + b * .45; } }
    else if (cv === 34 || cv === 35) { k = a < .93 ? 6 : 4; s = (cv === 35 ? .5 : .16) + b * .24; }
    else if (cv === 33 || can > 0) { k = a < .008 ? 10 : a < .012 ? 9 : a < .35 ? 4 : a < .55 ? 0 : a < .95 ? 6 : 7; s = k > 8 ? .22 + b * .2 : k === 6 ? .22 + b * .3 : k === 0 ? .3 + b * .35 : .5 + b * .7; }
    else if (cv === 36) { k = a < .02 ? 8 : 6; s = .15 + b * .2; } else continue;
    out.push(px - x, g.h - .04, pz - z, s, k, c * 6.28, .75 + a * .4);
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
