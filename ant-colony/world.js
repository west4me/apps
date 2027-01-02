// The nest: where the ground, tunnels and chambers are. Units are centimetres; x right, y up, z toward you.
export const HW = 45, BOT = -50, TOPY = 7;
export function rng(seed) { let s = seed >>> 0; return () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const R = rng(77), clamp = (v, a, b) => v < a ? a : v > b ? b : v;

// ---------- ground surface ----------
export const ENT = [{ n: 'E1', x: -3, r: .95 }, { n: 'E2', x: 13, r: .85 }, { n: 'E3', x: -15, r: .75 }];
export const DUMP = { x: -25, z: -5 };
export const trailZ = x => -2.5 + .7 * Math.sin(x * .19) + .25 * Math.sin(x * .6);
export function G(x, z = 0) {
  let y = .3 * Math.sin(x * .21 + 1) + .14 * Math.sin(x * .57 + z * .3) - .24 * z + .22 * Math.sin(z * .5 + x * .33);
  y += 2 * Math.exp(-(((x - 1) / 13) ** 2) - ((z + 1) / 9) ** 2);
  for (const e of ENT) { const r = Math.hypot(x - e.x, z); y += .75 * Math.exp(-(((r - e.r - 1.2) / .8) ** 2)) - .35 * Math.exp(-((r / e.r) ** 2)); }
  y += 2.3 * Math.exp(-(((x - DUMP.x) / 3.4) ** 2) - (((z - DUMP.z) / 2.9) ** 2));
  return y;
}

// ---------- chambers ----------
const C = (x, y, rx, ry, kind) => ({ x, y, rx, ry, kind, dm: 1.7 + rx * .26, sd: R() * 9 });
export const CH = [
  C(-6.5, -9, 3.3, 2.2, 'garden'), C(5.8, -10.5, 3.5, 2.4, 'garden'), C(-.3, -18.8, 4.4, 3, 'queen'),
  C(-11, -18.5, 3.1, 2.2, 'garden'), C(11, -20.5, 3.3, 2.3, 'garden'), C(-5.5, -27.5, 3.5, 2, 'nursery'),
  C(5.5, -29, 3.4, 2.3, 'garden'), C(-17.5, -10.5, 2.9, 2, 'garden'), C(17.5, -12, 3, 2.1, 'garden'),
  C(-16.5, -27, 3.2, 2.2, 'garden'), C(18, -29, 3.1, 2.2, 'garden'), C(-27.5, -18, 3, 2.1, 'garden'),
  C(28, -20, 3, 2.1, 'garden'), C(-4.5, -37, 3, 1.8, 'rest'), C(13.5, -37.5, 2.9, 1.8, 'nursery'),
  C(-37, -13, 2.9, 2, 'garden'), C(37.5, -13, 2.9, 2, 'garden'), C(-30.5, -32, 3, 2, 'garden'), C(31, -33.5, 3, 2, 'rest')];
CH.forEach((c, i) => c.i = i);

// ---------- tunnel network ----------
export const NODES = {}, EDGES = [];
CH.forEach((c, i) => { for (const [s, k] of [['L', -1], ['R', 1]]) NODES[i + s] = { x: c.x + k * c.rx * .9, y: c.y - c.ry * .4, c: i }; });
ENT.forEach(e => NODES[e.n] = { x: e.x, y: G(e.x) - .2, ent: e });
Object.entries({ J1: [-1.2, -5.2], J2: [.5, -11.5], J3: [4.9, -15.6], J4: [-13, -13.6], J5: [12.6, -15.2], J6: [1.6, -24.4], J7: [-12.6, -5.8], J8: [13.5, -6] })
  .forEach(([k, [x, y]]) => NODES[k] = { x, y });
function edge(a, b, bend = 0, r = .66) {
  const A = NODES[a], B = NODES[b], dx = B.x - A.x, dy = B.y - A.y, L = Math.hypot(dx, dy), nx = -dy / L, ny = dx / L, p1 = R() * 6, p2 = R() * 6, amp = Math.min(.45, L * .06);
  const n = Math.max(4, Math.round(L / .25)), pts = [];
  for (let i = 0; i <= n; i++) { const t = i / n, w = Math.sin(t * Math.PI), o = bend * w + amp * w * Math.sin(t * L * .8 + p1); pts.push([A.x + dx * t + nx * o, A.y + dy * t + ny * o, r * (1 + .09 * Math.sin(t * L * 1.9 + p2)) + (A.ent ? .25 * (1 - t) ** 4 : 0)]); }
  const s = [0]; for (let i = 1; i <= n; i++) s.push(s[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  const e = { i: EDGES.length, a, b, pts, s, L: s[n], r }; EDGES.push(e); return e;
}
edge('E1', 'J1', .5, .8); edge('J1', '0R', .5); edge('J1', '1L', -.3); edge('J1', 'J2', .4, .74); edge('J2', 'J3', -.5); edge('J3', '2R', .5);
edge('J2', '3R', -1.4, .6); edge('0L', 'J4', .3); edge('J4', '7R', .4); edge('J4', '3L', -.4); edge('3R', '2L', -.5, .7);
edge('E2', 'J8', -.3, .72); edge('J8', '8L', .4); edge('J8', '1R', .5); edge('1R', 'J5', .3); edge('J5', '8L', -.3); edge('J5', '4R', 1); edge('4L', '2R', .4, .7);
edge('E3', 'J7', .4, .66); edge('J7', '7R', .3); edge('J7', '0L', -.3, .58);
edge('2R', 'J6', -.5, .7); edge('J6', '6L', .5); edge('J6', '5R', -.4); edge('5L', '9R', -.5); edge('6R', '10L', .6); edge('5R', '13R', 1.1); edge('6R', '14L', .5);
edge('7L', '11R', .7); edge('8R', '12L', -.7); edge('11L', '15R', .6); edge('12R', '16L', -.6); edge('9L', '17R', -.6); edge('10R', '18L', .5);

// ---------- where the colony digs next ----------
export const DIGS = [['13R', 3.6, -44, 2.7, 1.5], ['14R', 23.5, -42.5, 2.8, 1.6], ['13L', -15.5, -41, 2.8, 1.6], ['17R', -25, -42.5, 2.6, 1.5], ['12L', 24, -28.3, 2.2, 1.4]].map(([from, x, y, rx, ry], i) => {
  const f = NODES[from], k = x > f.x ? -1 : 1, n = 'D' + i; NODES[n] = { x: x + k * rx * .8, y: y - ry * .2 };
  const e = edge(from, n, .5, .6); e.dig = i; return { i, from, edge: e, ch: C(x, y, rx, ry, 'new'), prog: 0, stamped: 0 };
});

// shortest routes between every pair of junctions
const names = Object.keys(NODES), id = Object.fromEntries(names.map((n, i) => [n, i])), N = names.length;
const dist = Array.from({ length: N }, (_, i) => Array.from({ length: N }, (_, j) => i === j ? 0 : 1e9)), next = Array.from({ length: N }, () => Array(N).fill(null));
const link = (a, b, L, s) => { const i = id[a], j = id[b]; if (L < dist[i][j]) { dist[i][j] = L; next[i][j] = s; } };
EDGES.forEach(e => { if (e.dig != null) return; link(e.a, e.b, e.L, { e, d: 1, to: e.b }); link(e.b, e.a, e.L, { e, d: -1, to: e.a }); });
CH.forEach((c, i) => { link(i + 'L', i + 'R', c.rx * 2, { c: i, to: i + 'R' }); link(i + 'R', i + 'L', c.rx * 2, { c: i, to: i + 'L' }); });
for (let k = 0; k < N; k++) for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) if (dist[i][k] + dist[k][j] < dist[i][j]) { dist[i][j] = dist[i][k] + dist[k][j]; next[i][j] = next[i][k]; }
export const hop = (a, b) => next[id[a]][id[b]], far = (a, b) => dist[id[a]][id[b]];

// ---------- how deep the soil is carved at each spot ----------
export const CELL = .08, FW = Math.round(HW * 2 / CELL) + 64, FH = Math.round((TOPY - BOT) / CELL), FX = -FW * CELL / 2, FY = BOT;
export const D = new Float32Array(FW * FH);
function stampCircle(x, y, r) {
  const i0 = Math.max(0, Math.floor((x - r - FX) / CELL)), i1 = Math.min(FW - 1, Math.ceil((x + r - FX) / CELL)), j0 = Math.max(0, Math.floor((y - r - FY) / CELL)), j1 = Math.min(FH - 1, Math.ceil((y + r - FY) / CELL));
  for (let j = j0; j <= j1; j++) { const dy = FY + (j + .5) * CELL - y; for (let i = i0; i <= i1; i++) { const dx = FX + (i + .5) * CELL - x, q = r * r - dx * dx - dy * dy; if (q > 0) { const d = Math.sqrt(q), k = j * FW + i; if (d > D[k]) D[k] = d; } } }
}
export function stampEdge(e, upto = 1) { const n = e.pts.length - 1; for (let i = 0; i < n * upto; i++) for (let k = 0; k < 3; k++) { const a = e.pts[i], b = e.pts[i + 1], t = k / 3; stampCircle(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + .045 * Math.sin(i * 1.7 + k)); } }
export function stampChamber(c, s = 1) {
  const rx = c.rx * s, ry = c.ry * s, m = 1.25, i0 = Math.floor((c.x - rx * m - FX) / CELL), i1 = Math.ceil((c.x + rx * m - FX) / CELL), j0 = Math.max(0, Math.floor((c.y - ry * m - FY) / CELL)), j1 = Math.ceil((c.y + ry * m - FY) / CELL);
  for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
    let u = (FX + (i + .5) * CELL - c.x) / rx, v = (FY + (j + .5) * CELL - c.y) / ry; if (v < 0) v *= 1.22;
    const a = Math.atan2(v, u), q = Math.hypot(u, v) * (1 + .035 * Math.sin(a * 3 + c.sd) + .025 * Math.sin(a * 7 + c.sd * 2) + .012 * Math.sin(a * 15 + c.sd));
    if (q < 1) { const d = c.dm * Math.min(1, s + .2) * Math.pow(1 - q ** 3.2, .55), k = j * FW + i; if (d > D[k]) D[k] = d; }
  }
}
EDGES.forEach(e => e.dig == null && stampEdge(e)); CH.forEach(c => stampChamber(c));
export function carveDig(d) { stampEdge(d.edge, clamp(d.prog * 2, .06, 1)); if (d.prog > .5) stampChamber(d.ch, .35 + .65 * (d.prog - .5) * 2); d.stamped = d.prog; }
export const scar = (x, y, r) => stampCircle(x, y, r);
export function depth(x, y) {
  const u = clamp((x - FX) / CELL - .5, 0, FW - 1.01), v = clamp((y - FY) / CELL - .5, 0, FH - 1.01), i = u | 0, j = v | 0, a = u - i, b = v - j, k = j * FW + i;
  return (D[k] * (1 - a) + D[k + 1] * a) * (1 - b) + (D[k + FW] * (1 - a) + D[k + FW + 1] * a) * b;
}

// ---------- fungus gardens ----------
export const GARDENS = CH.filter(c => c.kind === 'garden' || c.kind === 'queen').map((c, i) => (c.g = { i, c, size: .8 + R() * .25, fresh: .3, sick: 0, sx: 0, sy: 0 }));
// A garden is a spongy comb: a flat-bottomed dome with a lumpy outline, full of pits.
const hh = (a, b) => { const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return v - Math.floor(v); };
const pits = (x, y) => { let a = 9, b = 9; const i = Math.floor(x), j = Math.floor(y); for (let q = -1; q < 2; q++) for (let r = -1; r < 2; r++) { const u = i + q + .5 + (hh(i + q, j + r) - .5) * .9 - x, v = j + r + .5 + (hh(j + r, i + q + 7) - .5) * .9 - y, d = Math.hypot(u, v); if (d < a) { b = a; a = d; } else if (d < b) b = d; } return [a, b - a]; };
const gcy = g => g.c.y - g.c.ry * (.66 - .12 * g.size);
export function rim(g, t) { const c = Math.abs(Math.cos(t)), s = Math.sin(t), lo = s < 0, n = lo ? 3 : 2, sd = g.c.sd; return Math.pow(c ** n + Math.abs(s) ** n, -1 / n) * (1 + (lo ? .25 : 1) * (.07 * Math.sin(t * 3 + sd) + .05 * Math.sin(t * 7 + sd * 2) + .03 * Math.sin(t * 13 + sd))); }
export const gardenAt = (g, t, q) => { const r = rim(g, t) * q, s = Math.sin(t); return [g.c.x + Math.cos(t) * r * g.c.rx * .86 * g.size, gcy(g) + s * r * g.c.ry * (s < 0 ? .3 : 1.36 * g.size)]; };
export function gardenZ(g, x, y, out) {
  const c = g.c, wx = x + .2 * Math.sin(y * 2.7 + c.sd) + .1 * Math.sin(y * 6.1 + x * 2), wy = y + .2 * Math.sin(x * 2.3 + c.sd * 2) + .1 * Math.sin(x * 5.7 - y), v0 = y - gcy(g), u = (x - c.x) / (c.rx * .86 * g.size), v = v0 / (c.ry * (v0 < 0 ? .3 : 1.36 * g.size)), q = Math.hypot(u, v) / rim(g, Math.atan2(v, u));
  if (q >= 1) return -99; const e = (1 - q ** 3) ** .55, X = wx * 1.75 + c.sd, Y = wy * 1.75, [a] = pits(X, Y), [b] = pits(wx * 3.6 + 9, wy * 3.6 + c.sd);
  const big = Math.min(1, Math.max(0, (a - .12) / .3)), sm = Math.min(1, Math.max(0, (b - .1) / .32)), h = big * big * (3 - 2 * big) * .72 + sm * .28; // hollows sunk between rounded lumps
  if (out) { out[0] = 1 - h; out[1] = e; }
  return -c.dm + c.dm * .62 * e + (h - .55) * .75 * Math.min(1, e * 1.5) + .14 * Math.sin(x * 1.6 + c.sd) * e;
}
export function wallZ(c, x, y) { let z = -depth(x, y); if (c && c.g) { const g = gardenZ(c.g, x, y); if (g > z) z = g; } return z; }
export function edgeAt(e, t, out) { // t in cm along the tunnel; gives centre, direction, radius
  const s = e.s, n = s.length - 1; let i = Math.min(n - 1, Math.max(0, Math.floor(t / e.L * n))); while (i > 0 && s[i] > t) i--; while (i < n - 1 && s[i + 1] < t) i++;
  const a = e.pts[i], b = e.pts[i + 1], L = s[i + 1] - s[i], k = clamp((t - s[i]) / L, 0, 1);
  out.x = a[0] + (b[0] - a[0]) * k; out.y = a[1] + (b[1] - a[1]) * k; out.r = a[2] + (b[2] - a[2]) * k; out.dx = (b[0] - a[0]) / L; out.dy = (b[1] - a[1]) / L; return out;
}
export { R as rand, clamp };
