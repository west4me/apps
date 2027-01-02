// The cottage itself: every size and every stick of lumber. Used by the 3D page and by the plan sheets.
// Units are feet. x = east, y = north, z = up from the top of the floor deck. South-west corner is 0,0.
export const IN = 1 / 12;
export const D = {
  size: 12, top: 21, ridge: 19, pitch: 27 / 12, rx: 4.5, ry: 7.5, half: 4.5, eave: 1.2,
  over: { S: 1.5, W: 1.5, N: 2.75, E: 3 },
  skinDrop: .31,                       // boards + shingles, measured straight down the 27:12 slope
  deck2: 7 + 8 * IN, plate: 7 + 1.75 * IN,
  hex: { x: 10.25, y: 2.6, r: 3.6, top: 6 + 5 * IN, dz: 2.2 },
  tur: { x: 12, y: 12, r: 2, z0: 1.9, z1: 10.3, cone: 2.75, tip: 17 },
  porch: { x: 2 + 7 * IN, out: 3, ridge: 9, foot: 1.75, half: 4.1 },
  dorm: { y: 2.75, top: 17, x: 1, a: .85, b: 3.7, n: 20 / 12, s: 30 / 12 },
  chim: { x0: 5.5, x1: 7.33, y0: 5.5, y1: 7.1 },
  cap: 15.3,                           // flat roof between the onion tip and the main roof
};
const B = 1.5 * IN, W4 = 3.5 * IN, W6 = 5.5 * IN, W8 = 7.25 * IN, W10 = 9.25 * IN;
const T = D.ridge - D.skinDrop;        // top of rafters at the ridge line
const K = Math.hypot(1, D.pitch);      // slope length for each foot of run
export const members = [];
const add = (layer, name, size, pts, ext, len) => members.push({ layer, name, size, pts, ext, len });
const sub = (a, b) => a.map((v, i) => v - b[i]), plus = (a, b, k = 1) => a.map((v, i) => v + b[i] * k);
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], mag = a => Math.hypot(...a), unit = a => a.map(v => v / mag(a));
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
/** Straight stick from a to b (centre line); `w` is the thin side, `d` the deep side, deep side facing `up`. */
function bar(layer, name, size, a, b, w, d, up = [0, 0, 1]) {
  const ax = unit(sub(b, a)); let u = plus(up, ax, -dot(up, ax)); u = unit(u); const s = cross(ax, u);
  const c = (p, i, j) => plus(plus(p, s, i * w / 2), u, j * d / 2);
  add(layer, name, size, [c(a, -1, -1), c(b, -1, -1), c(b, -1, 1), c(a, -1, 1)], s.map(v => v * w), mag(sub(b, a)));
}
const post = (layer, name, size, x, y, z0, z1, w) => bar(layer, name, size, [x, y, z0], [x, y, z1], w, w, [1, 0, 0]);

/* ---------- ground and floor ---------- */
export const piers = [];
const floorBeamZ = -.75 * IN - W8 - W10 / 2;
for (const y of [.6, 7.5, 11.4]) {
  for (const x of [.5, 4.5, 8.2, 11.5]) piers.push([x, y]);
  for (const o of [-B / 2, B / 2]) bar('floor', 'Floor beam', '2x10', [0, y + o, floorBeamZ], [12, y + o, floorBeamZ], B, W10);
}
const hx = D.hex, hv = [0, 60, 120, 180, 240, 300].map(a => [hx.x + hx.r * Math.cos(a * Math.PI / 180), hx.y + hx.r * Math.sin(a * Math.PI / 180)]);
export const hexPts = hv;
piers.push(...hv);
export const porchPosts = [[-.9, 14.75], [6.07, 14.75]]; piers.push(...porchPosts);
const fz = -.75 * IN - W8 / 2;
for (const y of [B / 2, 12 - B / 2]) bar('floor', 'Rim joist', '2x8', [0, y, fz], [12, y, fz], B, W8);
for (let i = 0; i <= 9; i++) { const x = i === 0 ? B / 2 : i === 9 ? 12 - B / 2 : i * 4 / 3; bar('floor', 'Floor joist', '2x8', [x, B, fz], [x, 12 - B, fz], B, W8); }
for (const [a, b] of [[4, 5], [5, 0], [0, 1]]) bar('floor', 'Bay rim', '2x8', [...hv[a], fz], [...hv[b], fz], B, W8);
for (const x of [28 / 3, 32 / 3]) bar('floor', 'Bay joist', '2x8', [x, hv[4][1] + .06, fz], [x, 0, fz], B, W8);
for (const y of [.3, 1.45, 2.6, 3.75, 4.9]) { const e = hx.x + hx.r - Math.abs(y - hx.y) / Math.sqrt(3); bar('floor', 'Bay joist', '2x8', [12, y, fz], [e - .05, y, fz], B, W8); }

/* ---------- stud walls ---------- */
export const openings = [];
/** o = origin, dir = unit vector along the wall, n = unit vector into the building. Openings: {u0,u1,z0,z1}. */
function wall(layer, label, o, dir, n, u0, u1, z0, topFn, ops = [], dbl = true, lay = 4 / 3) {
  const at = (u, z) => [o[0] + dir[0] * u, o[1] + dir[1] * u, z], ext = [n[0] * W4, n[1] * W4, 0];
  const t = dbl ? 2 * B : 0, top = u => topFn(u) - t;
  const box = (name, size, a, b, za, zb, ta, tb) => {
    if ((tb ?? zb) - za < .08 && zb - za < .08) return;
    const len = name.includes('late') || name.includes('ill') || name.includes('eader') ? b - a : Math.max(ta ?? zb, tb ?? zb) - za;
    add(layer, `${label}: ${name}`, size, [at(a, za), at(b, za), at(b, tb ?? zb), at(a, ta ?? zb)], ext, len);
  };
  const cuts = ops.filter(p => p.z0 <= z0 + .01).sort((a, b) => a.u0 - b.u0); let s = u0;
  for (const c of cuts) { box('bottom plate', '2x4', s, c.u0, z0, z0 + B); s = c.u1; }
  box('bottom plate', '2x4', s, u1, z0, z0 + B);
  if (dbl) for (const k of [0, 1]) box('top plate', '2x4', u0, u1, topFn(u0) - (k + 1) * B, topFn(u0) - k * B);
  const stud = u => box('stud', '2x4', u, u + B, z0 + B, 0, top(u), top(u + B));
  const us = [u0, u1 - B]; for (let u = Math.ceil((u0 + .25) / lay) * lay; u < u1 - .3; u += lay) us.push(u);
  const blocked = u => ops.some(p => u + B > p.u0 - 2 * B + 1e-3 && u < p.u1 + 2 * B - 1e-3);
  us.filter(u => !blocked(u)).forEach(stud);
  for (const p of ops) {
    const hd = p.hd ?? W6, hs = p.hs ?? '4x6';
    for (const u of [p.u0 - 2 * B, p.u1 + B]) if (top(u) > p.z1 && top(u + B) > p.z1 - 1 && u >= u0 - .01 && u < u1) stud(u);
    for (const u of [p.u0 - B, p.u1]) box('jack stud', '2x4', u, u + B, z0 + (p.z0 <= z0 + .01 ? 0 : B), p.z1);
    box('header', hs, p.u0 - B, p.u1 + B, p.z1, p.z1 + hd);
    if (p.z0 > z0 + B + .05) box('sill', '2x4', p.u0, p.u1, p.z0 - B, p.z0);
    for (const u of us) if (u + B > p.u0 && u < p.u1) {
      if (p.z0 > z0 + .35) box('cripple', '2x4', Math.max(u, p.u0), Math.max(u, p.u0) + B, z0 + B, p.z0 - B);
      if (top(u) > p.z1 + hd + .1) box('cripple', '2x4', u, u + B, p.z1 + hd, 0, top(u), top(u + B));
    }
    openings.push({ ...p, wall: label });
  }
}
const q = .5 * IN;                     // gap left all round each window
const flat = () => D.plate;
// Lower windows and door (x or y centre, width, height, sill)
const lowS = { id: 'W1', what: 'South window', from: 'Written on the model: 6.5 x 4.5', u0: 1.55 - q, u1: 8.05 + q, z0: 1.25 - q, z1: 5.75 + q, w: 6.5, h: 4.5, hs: '4x8', hd: W8 };
const lowE = { id: 'O2', what: 'Lower east oval', from: 'Pencil sketch, measured', u0: 6.58, u1: 9.42, z0: .67, z1: 4.33, w: 2.83, h: 3.67, oval: true };
const door = { id: 'D1', what: 'Oval door', from: 'Measured', u0: D.porch.x - 1.67, u1: D.porch.x + 1.67, z0: 0, z1: 6 + 1 * IN, w: 3 + 1 * IN, h: 4.25, oval: true, oz: 1.4 };
export const doorZ = 1.4;
wall('walls', 'South wall', [0, 0], [1, 0], [0, 1], 0, hv[4][0] - .15, 0, flat, [lowS]);
wall('walls', 'West wall', [0, 0], [0, 1], [1, 0], W4, 12 - W4, 0, flat);
wall('walls', 'North wall', [0, 12], [1, 0], [0, -1], 0, 12 - .23, 0, flat, [door]);
wall('walls', 'East wall', [12, 0], [0, 1], [-1, 0], hv[1][1] + .15, 12 - .23, 0, flat, [lowE]);

/* ---------- loft ---------- */
const lz = D.deck2 - .75 * IN - W6 / 2, mb = D.deck2 - .75 * IN - W10 / 2;
bar('loft', 'Main beam', '4x10', [W4, 7.5, mb], [12 - W4, 7.5, mb], W4, W10);
post('loft', 'Centre post', '6x6', 4.5, 7.5, 0, mb - W10 / 2, W6);
for (const y of [B / 2, 12 - B / 2]) bar('loft', 'Loft rim', '2x6', [0, y, lz], [y < 1 ? 6.5 : 12, y, lz], B, W6);
for (let i = 0; i <= 9; i++) {
  const x = i === 0 ? B / 2 : i === 9 ? 12 - B / 2 : i * 4 / 3;
  bar('loft', 'Loft joist', '2x6', [x, 7.5 + W4 / 2, lz], [x, 12 - B, lz], B, W6);
  bar('loft', 'Loft joist', '2x6', [x, x < 6.5 ? B : 5.85, lz], [x, 7.5 - W4 / 2, lz], B, W6);
}
for (const o of [0, B]) bar('loft', 'Loft trimmer', '2x6', [6.5 + o, B, lz], [6.5 + o, 7.5 - W4 / 2, lz], B, W6);
for (const o of [0, B]) bar('loft', 'Loft header', '2x6', [6.5 + 2 * B, 5.72 + o, lz], [12, 5.72 + o, lz], B, W6);

/* ---------- gable walls ---------- */
const rakeTop = c => u => T - D.pitch * Math.abs(u - c);
const rp = B * K;                      // rake plate, measured plumb
const gz0 = D.deck2;
const upS = (c, id, what, from) => ({ id, what, from, u0: c - 2 - q, u1: c + 2 + q, z0: gz0 + B, z1: gz0 + B + 5 + 2 * q, w: 4, h: 5 });
function gable(label, o, dir, n, c, u0, u1, ops) {
  const f = rakeTop(c);
  wall('gables', label, o, dir, n, u0, u1, gz0, u => Math.max(gz0 + B, Math.min(f(u), T - .33) - rp), ops, false);
  for (const s of [-1, 1]) {
    const e = s < 0 ? u0 : u1, at = (u, z) => [o[0] + dir[0] * u, o[1] + dir[1] * u, z], z = u => f(u);
    add('gables', `${label}: rake plate`, '2x4', [at(c, z(c)), at(e, z(e)), at(e, z(e) - rp), at(c, z(c) - rp)], [n[0] * W4, n[1] * W4, 0], Math.abs(e - c) * K);
  }
}
gable('South gable', [0, 0], [1, 0], [0, 1], 4.5, .25, 8.4, [upS(4.5, 'W2', 'Upper south window', 'Written on the model: 4 x 5')]);
gable('West gable', [0, 0], [0, 1], [1, 0], 7.5, 3.25, 11.75, [upS(7.5, 'W3', 'Upper west window', 'Written on the model: 4 x 5')]);
gable('North gable', [0, 12], [1, 0], [0, -1], 4.5, .25, 8.75, []);
gable('East gable', [12, 0], [0, 1], [-1, 0], 7.5, hv[1][1] + .1, 10.6, [{ id: 'O1', what: 'Upper east oval', from: 'Pencil sketch, measured', u0: 6.1, u1: 8.9, z0: 10.1, z1: 14.1, w: 2.75, h: 4, oval: true }]);

/* ---------- main roof ---------- */
const rb = T - W4 / 2 * D.pitch - W10 / 2; // ridge beam centre
bar('roof', 'Ridge beam', '4x10', [4.5, -D.over.S, rb], [4.5, 12 + D.over.N, rb], W4, W10);
bar('roof', 'Ridge beam', '4x10', [-D.over.W, 7.5, rb], [4.5 - W4 / 2, 7.5, rb], W4, W10);
bar('roof', 'Ridge beam', '4x10', [4.5 + W4 / 2, 7.5, rb], [12 + D.over.E, 7.5, rb], W4, W10);
post('roof', 'Ridge post', '6x6', 4.5, 7.5, D.deck2 - .0625, rb - W10 / 2, W6);
const w2top = gz0 + B + 5 + 2 * q + W6;
post('gables', 'Ridge post in gable', '4x4', 4.5, W4 / 2, w2top, rb - W10 / 2, W4); post('gables', 'Ridge post in gable', '4x4', W4 / 2, 7.5, w2top, rb - W10 / 2, W4);
post('gables', 'Ridge post in gable', '4x4', 4.5, 12 - W4 / 2, gz0 + B, rb - W10 / 2, W4); post('gables', 'Ridge post in gable', '4x4', 12 - W4 / 2, 7.5, 14.1 + W6, rb - W10 / 2, W4);
/** One rafter. wing 'NS' runs its ridge north-south; side is -1 or +1; `a` is the position along the ridge. */
function rafter(wing, side, a, h1, h0 = W4 / 2, name = 'Rafter', layer = 'roof', size = '2x6', dp = W6) {
  if (h1 - h0 < .15) return;
  const v = dp * K, f = (h, z) => wing === 'NS' ? [4.5 + side * h, a - B / 2, z] : [a - B / 2, 7.5 + side * h, z];
  const z = h => T - D.pitch * h;
  add(layer, name, size, [f(h0, z(h0)), f(h1, z(h1)), f(h1, z(h1) - v), f(h0, z(h0) - v)], wing === 'NS' ? [0, B, 0] : [B, 0, 0], (h1 - h0) * K + dp * D.pitch);
}
const E1 = D.half + D.eave, HD = 3, vg = .12;   // HD: run from the ridge to the header beside the onion tower
const lay = [W4 + B / 2, 4 / 3, 8 / 3, 4, 16 / 3, 20 / 3];
for (const y of lay) {
  const val = 7.5 - y;                          // run to the valley at this spot
  const cut = y > 1 && y < 3;                   // opening for the dormer
  if (cut) { rafter('NS', -1, y, 1.0, undefined, 'Rafter above dormer'); rafter('NS', -1, y, E1, 3.5, 'Rafter below dormer'); }
  else rafter('NS', -1, y, y <= 3 ? E1 : val - vg, undefined, y <= 3 ? 'Rafter' : 'Valley jack');
  rafter('NS', 1, y, Math.min(HD, val - vg), undefined, val < HD ? 'Valley jack' : 'Short rafter at tower');
}
rafter('NS', -1, lay[0] + B, E1, undefined, 'Rafter (doubled at dormer)'); rafter('NS', -1, 4 + B, 3.5 - B - vg, undefined, 'Valley jack (doubled at dormer)');
for (const y of [8 + 1 / 3, 9 + 2 / 3, 11]) for (const s of [-1, 1]) rafter('NS', s, y, y - 7.5 - vg, undefined, 'Valley jack');
for (const s of [-1, 1]) rafter('NS', s, 12 - W4 - B / 2, 4.5 - W4 - .05, undefined, 'Valley jack');
for (const x of [W4 + B / 2, 4 / 3, 8 / 3, 11 / 3]) for (const s of [-1, 1]) rafter('EW', s, x, 4.5 - x - vg, undefined, 'Valley jack');
for (const x of [16 / 3, 20 / 3, 8, 28 / 3, 32 / 3, 12 - W4 - B / 2]) {
  rafter('EW', 1, x, x < 9 ? x - 4.5 - vg : x > 11 ? 4.4 : E1, undefined, x < 9 ? 'Valley jack' : 'Rafter');
  rafter('EW', -1, x, Math.min(HD, x - 4.5 - vg), undefined, x - 4.5 < HD ? 'Valley jack' : 'Short rafter at tower');
}
// Flying rafters at the overhangs
for (const s of [-1, 1]) {
  rafter('NS', s, -D.over.S + B / 2, s < 0 ? E1 : 3.75, undefined, 'Fly rafter'); rafter('NS', s, 12 + D.over.N - B / 2, E1, undefined, 'Fly rafter');
  rafter('EW', s, -D.over.W + B / 2, E1, undefined, 'Fly rafter'); rafter('EW', s, 12 + D.over.E - B / 2, s < 0 ? 3.5 : 2.5, undefined, 'Fly rafter');
}
for (const [wing, s, h, a, b] of [['NS', -1, 1.5, -1.5, .3], ['NS', -1, 3, -1.5, .3], ['NS', -1, 4.5, -1.5, .3], ['NS', 1, 1.5, -1.5, .3], ['NS', 1, 3, -1.5, .3],
  ['NS', -1, 1.5, 11.6, 14.75], ['NS', -1, 3, 11.6, 14.75], ['NS', -1, 4.5, 11.6, 14.75], ['NS', 1, 1.5, 11.6, 14.75], ['NS', 1, 3, 11.6, 14.75], ['NS', 1, 4.5, 11.6, 14.75],
  ['EW', -1, 1.5, -1.5, .3], ['EW', -1, 3, -1.5, .3], ['EW', -1, 4.5, -1.5, .3], ['EW', 1, 1.5, -1.5, .3], ['EW', 1, 3, -1.5, .3], ['EW', 1, 4.5, -1.5, .3],
  ['EW', -1, 1.5, 9.4, 15], ['EW', -1, 3, 9.4, 15], ['EW', 1, 1.5, 9.4, 15], ['EW', 1, 2.3, 9.4, 15]]) {
  const z = T - D.pitch * h - .06, p = u => wing === 'NS' ? [4.5 + s * h, u, z] : [u, 7.5 + s * h, z];
  const up = wing === 'NS' ? [s * D.pitch, 0, 1] : [0, s * D.pitch, 1];
  bar('roof', 'Lookout', '2x4', p(a), p(b), W4, B, up);
}
// Valley rafters, set on the 45 in plan
const vd = W8 * Math.hypot(1, D.pitch / Math.SQRT2);
for (const [sx, sy, h1] of [[-1, 1, 4.5], [-1, -1, 4.5], [1, 1, 4.5], [1, -1, HD + .1]]) {
  const h0 = .2, n = [sy * B / 2 / Math.SQRT2, -sx * B / 2 / Math.SQRT2, 0], f = (h, dz) => [4.5 + sx * h - n[0], 7.5 + sy * h - n[1], T - D.pitch * h - dz];
  add('roof', 'Valley rafter', '2x8', [f(h0, 0), f(h1, 0), f(h1, vd), f(h0, vd)], n.map(v => 2 * v), (h1 - h0) * Math.hypot(Math.SQRT2, D.pitch) + W8 * D.pitch / Math.SQRT2);
}
const hz = T - D.pitch * HD - .55;
for (const o of [0, B]) { bar('roof', 'Tower header', '2x8', [7.5 + o, 0, hz], [7.5 + o, 4.45, hz], B, W8); bar('roof', 'Tower header', '2x8', [7.6, 4.5 - o, hz], [12, 4.5 - o, hz], B, W8); }
post('roof', 'Header post', '4x4', 7.72, 4.42, hx.top, hz - W8 / 2, W4);
bar('roof', 'Rafter plate', '2x4', [W4 / 2, .25, D.deck2 + B / 2], [W4 / 2, 3.25, D.deck2 + B / 2], W4, B);
bar('roof', 'Rafter plate', '2x4', [8.75, 12 - W4 / 2, D.deck2 + B / 2], [11.75, 12 - W4 / 2, D.deck2 + B / 2], W4, B);
// Flat roof behind the onion tip
for (const x of [6.3, 7.3, 8.3, 9.3, 10.17]) bar('roof', 'Cap joist', '2x4', [x, 2.6, D.cap - .25], [x, x < 7.4 ? 5.45 : 5.8, D.cap - .25], B, W4);
bar('roof', 'Cap rim', '2x4', [6.2, 2.6, D.cap - .25], [10.25, 2.6, D.cap - .25], B, W4);

/* ---------- dormer ---------- */
{
  const d = D.dorm, tp = d.top - .25, f = y => tp - (y > d.y ? d.n * (y - d.y) : d.s * (d.y - y));
  const roofX = z => 4.5 - (T - z) / D.pitch, sill = T - D.pitch * (4.5 - d.x);
  const mk = (y, nm) => add('dormer', nm, '2x4', [[d.x, y, sill], [d.x, y + B, sill], [d.x, y + B, f(y + B) - .25], [d.x, y, f(y) - .25]], [W4, 0, 0], f(y) - sill);
  for (const y of [d.a, d.a + 2 * B, 1.55 + .05, 2.2, d.b - 3 * B, d.b - B]) if (y !== 2.2) mk(y, 'Dormer stud');
  bar('dormer', 'Dormer ridge', '2x6', [-.3, d.y, tp - .3], [roofX(tp - .2), d.y, tp - .3], B, W6);
  for (const x of [-.25, 1.1, 2.2]) for (const [s, run, p] of [[1, 2.05, d.n], [-1, x < 1 ? 2.5 : 1.9, d.s]]) {
    const k = Math.hypot(1, p), lim = Math.max(.4, x < 0 ? run : Math.min(run, (tp - .3 - (T - D.pitch * (4.5 - x - .1))) / p)), g = (h, z) => [x, d.y + s * h, z];
    add('dormer', 'Dormer rafter', '2x4', [g(B / 2, tp - p * B / 2), g(lim, tp - p * lim), g(lim, tp - p * lim - W4 * k), g(B / 2, tp - p * B / 2 - W4 * k)], [B, 0, 0], (lim - B / 2) * k + W4 * p);
  }
  bar('dormer', 'Dormer sill', '2x4', [d.x + W4 / 2, d.a, sill + B / 2], [d.x + W4 / 2, d.b, sill + B / 2], W4, B);
  for (const h of [1.0, 3.5]) for (const o of [0, B]) bar('dormer', 'Dormer header', '2x6', [4.5 - h - o, lay[0] + 1.5 * B, T - D.pitch * h - .56], [4.5 - h - o, 4, T - D.pitch * h - .56], B, W6);
}

/* ---------- hex tower and onion ---------- */
const ringBeam = hx.top - W6 / 2;
hv.forEach((p, i) => {
  post('tower', 'Tower post', '4x4', p[0], p[1], 0, hx.top - W6, W4);
  const n = hv[(i + 1) % 6]; bar('tower', 'Ring beam', '4x6', [...p, ringBeam], [...n, ringBeam], W4, W6);
});
for (const [a, b] of [[4, 5], [5, 0], [0, 1]]) {
  const A = hv[a], V = [...sub(hv[b], A), 0], at = (t, z) => [A[0] + V[0] * t, A[1] + V[1] * t, z], m = t => t / hx.r;
  bar('tower', 'Bay plate', '2x4', at(m(.15), B / 2), at(m(3.45), B / 2), W4, B); bar('tower', 'Bay sill', '2x4', at(m(.3), .69), at(m(3.3), .69), W4, B);
  for (const t of [.38, 3.22]) bar('tower', 'Bay stud', '2x4', at(m(t), B), at(m(t), hx.top - W6), W4, B, V);
  for (const t of [1.3, 2.3]) bar('tower', 'Bay cripple', '2x4', at(m(t), B), at(m(t), .63), W4, B, V);
}
openings.push({ id: 'W4', what: 'Tower windows (3)', wall: 'Hex tower', from: 'Pencil outline, measured', w: 2.67, h: 5, z0: .75, z1: hx.top - W6, ow: 2.71 });
const s0 = hx.r / Math.sqrt(3), ring = (r, k, off) => [0, 1, 2, 3, 4, 5].map(i => { const a = (i * 60 + off) * Math.PI / 180; return [hx.x + r * Math.cos(a), hx.y + r * Math.sin(a), hx.top + k * hx.dz]; });
export const zome = { D: ring(hx.r, 0, 0), C: ring(2 * s0, 1, 30), B: ring(hx.r, 2, 0), A: ring(s0, 3, 30), tip: [hx.x, hx.y, hx.top + 4 * hx.dz], strut: Math.hypot(s0, hx.dz) };
const strut = (a, b) => { const m = [(a[0] + b[0]) / 2 - hx.x, (a[1] + b[1]) / 2 - hx.y, .6]; bar('tower', 'Onion strut', '2x4', a, b, B, W4, m); };
for (let i = 0; i < 6; i++) { const j = (i + 1) % 6, z = zome; strut(z.D[i], z.C[i]); strut(z.D[j], z.C[i]); strut(z.C[i], z.B[i]); strut(z.C[i], z.B[j]); strut(z.B[i], z.A[i]); strut(z.B[j], z.A[i]); strut(z.A[i], z.tip); }

/* ---------- round turret ---------- */
{
  const t = D.tur, A = a => a * Math.PI / 180, at = (r, a, z) => [t.x + r * Math.cos(A(a)), t.y + r * Math.sin(A(a)), z];
  post('turret', 'Corner mast', '6x6', 12, 12, -.67, t.tip - .25, W6);
  for (let a = -90; a <= 180; a += 30) {
    const rad = [Math.cos(A(a)), Math.sin(A(a)), 0], r = t.r - W4 / 2;
    bar('turret', 'Turret stud', '2x4', at(r, a, t.z0 + .125), at(r, a, t.z1 - .125), B, W4, rad);
    bar('turret', 'Cone rafter', '2x4', at(.28, a, t.tip - .9), at(t.cone, a, t.z1 - .1), B, W4);
    if (a % 60 === 0 || a === -90 || a === 180) bar('turret', 'Turret bracket', '2x4', at(.25, a, .3), at(t.r - .15, a, t.z0 - .1), B, W4);
    bar('turret', 'Turret floor joist', '2x4', at(.23, a, t.z0 - .15), at(t.r, a, t.z0 - .15), B, W4);
    if (a < 180) for (const z of [t.z0 + .06, t.z1 - .06]) bar('turret', 'Curved plate (cut from 3/4 ply, doubled)', 'ply', at(r, a, z), at(r, a + 30, z), W4, B);
  }
}

/* ---------- porch and pent roofs ---------- */
{
  const p = D.porch, k = (p.ridge - p.foot) / p.half, kk = Math.hypot(1, k);
  bar('porch', 'Porch ridge', '2x8', [p.x, 12, p.ridge - .55], [p.x, 12 + p.out, p.ridge - .55], B, W8);
  for (const y of [12.06, 13, 14, 15 - B]) for (const s of [-1, 1]) {
    const g = (h, z) => [p.x + s * h, y, z], z = h => p.ridge - .15 - k * h;
    add('porch', 'Porch rafter', '2x6', [g(B / 2, z(B / 2)), g(p.half, z(p.half)), g(p.half, z(p.half) - W6 * kk), g(B / 2, z(B / 2) - W6 * kk)], [0, B, 0], (p.half - B / 2) * kk + W6 * k);
  }
  const bz = p.ridge - .15 - k * 3.48 - W6 * kk - .2;
  for (const q of porchPosts) { post('porch', 'Porch post', '4x4', q[0], q[1], -1.4, bz + .1, W4); bar('porch', 'Porch beam', '4x4', [q[0], 12, bz + .1], [q[0], 15, bz + .1], W4, W4); }
}
export const pents = [
  { side: 'S', o: [0, 0], d: [1, 0], n: [0, -1], a: -1.2, b: 8.35 }, { side: 'W', o: [0, 0], d: [0, 1], n: [-1, 0], a: 1.5, b: 12.3 },
  { side: 'N', o: [0, 12], d: [1, 0], n: [0, 1], a: 5.1, b: 9.9 }, { side: 'N', o: [0, 12], d: [1, 0], n: [0, 1], a: -1, b: .1 }];
for (const p of pents) {
  const at = (u, o, z) => [p.o[0] + p.d[0] * u + p.n[0] * o, p.o[1] + p.d[1] * u + p.n[1] * o, z];
  bar('porch', 'Pent ledger', '2x4', at(p.a, .06, 7.1), at(p.b, .06, 7.1), B, W4);
  bar('porch', 'Pent fascia', '2x4', at(p.a, 1.1, 6.2), at(p.b, 1.1, 6.2), B, W4);
  const n = Math.max(1, Math.round((p.b - p.a) / 2)); for (let i = 0; i <= n; i++) { const u = p.a + .07 + (p.b - p.a - .14) * i / n; bar('porch', 'Pent rafter', '2x4', at(u, .12, 7.1), at(u, 1.04, 6.28), B, W4); }
}

/* ---------- chimney ---------- */
{
  const c = D.chim;
  for (const x of [c.x0 + .1, c.x1 - .1]) for (const y of [c.y0 + .1, c.y1 - .1]) {
    const z = T - D.pitch * Math.min(Math.abs(x - 4.5), Math.abs(y - 7.5)); bar('chimney', 'Chimney stud', '2x4', [x, y, z], [x, y, D.top - .1], B, W4, [1, 0, 0]);
  }
  for (const z of [D.top - .15, 18.9]) {
    for (const y of [c.y0 + .1, c.y1 - .1]) bar('chimney', 'Chimney plate', '2x4', [c.x0, y, z], [c.x1, y, z], W4, B);
  }
}

/* ---------- outside surfaces ---------- */
export const skin = []; // {kind, pts, holes?}
const sk = (kind, pts, holes) => skin.push({ kind, pts, holes });
{
  const R = D.ridge, NS = (h, y) => [4.5 + h, y, R - D.pitch * Math.abs(h)], EW = (x, h) => [x, 7.5 + h, R - D.pitch * Math.abs(h)], e = E1, o = D.over;
  sk('roof', [NS(0, -o.S), NS(0, 7.5), NS(-e, 7.5 - e), NS(-e, -o.S)]); sk('roof', [NS(0, -o.S), NS(0, 7.5), NS(3.75, 3.75), NS(3.75, -o.S)]);
  sk('roof', [NS(0, 7.5), NS(0, 12 + o.N), NS(-e, 12 + o.N), NS(-e, 7.5 + e)]); sk('roof', [NS(0, 7.5), NS(0, 12 + o.N), NS(e, 12 + o.N), NS(e, 7.5 + e)]);
  sk('roof', [EW(-o.W, 0), EW(4.5, 0), EW(4.5 - e, -e), EW(-o.W, -e)]); sk('roof', [EW(-o.W, 0), EW(4.5, 0), EW(4.5 - e, e), EW(-o.W, e)]);
  sk('roof', [EW(4.5, 0), EW(12 + o.E, 0), EW(12 + o.E, -3.5), EW(8, -3.5)]);
  sk('roof', [EW(4.5, 0), EW(12 + o.E, 0), EW(12 + o.E, 2.5), EW(12, 2.5), EW(12, e), EW(4.5 + e, e)]);
  const z0 = -.8, rect = (f, p, pad = 0) => p.oval
    ? Array.from({ length: 28 }, (_, i) => { const a = i / 28 * 2 * Math.PI, cz = p.oz ? p.oz + p.h / 2 : (p.z0 + p.z1) / 2; return f((p.u0 + p.u1) / 2 + p.w / 2 * Math.cos(a), cz + p.h / 2 * Math.sin(a)); })
    : [f(p.u0 + pad, p.z0 + pad), f(p.u1 - pad, p.z0 + pad), f(p.u1 - pad, p.z1 - pad), f(p.u0 + pad, p.z1 - pad)];
  const face = (f, out, name, up) => {
    const hs = openings.filter(p => name.includes(p.wall)).map(p => ({ p, pts: rect(f, p, q) }));
    sk('wall', out, hs.map(h => h.pts)); hs.forEach(h => sk(h.p.id === 'D1' ? 'door' : 'glass', h.pts));
  };
  const sk5 = .06, S = (u, z) => [u, -sk5, z], N = (u, z) => [u, 12 + sk5, z], W = (u, z) => [-sk5, u, z], EE = (u, z) => [12 + sk5, u, z];
  const g = (c, u) => R - .2 - D.pitch * Math.abs(u - c);
  face(S, [S(0, z0), S(8.45, z0), S(8.45, g(4.5, 8.45)), S(4.5, g(4.5, 4.5)), S(0, g(4.5, 0))], ['South wall', 'South gable']);
  face(N, [N(0, z0), N(12, z0), N(12, 8.6), N(9, g(4.5, 9)), N(4.5, g(4.5, 4.5)), N(0, g(4.5, 0))], ['North wall', 'North gable']);
  face(W, [W(0, z0), W(12, z0), W(12, g(7.5, 12)), W(7.5, g(7.5, 7.5)), W(3, g(7.5, 3)), W(0, 8.5)], ['West wall', 'West gable']);
  face(EE, [EE(5.7, z0), EE(12, z0), EE(12, g(7.5, 12)), EE(7.5, g(7.5, 7.5)), EE(5.7, g(7.5, 5.7))], ['East wall', 'East gable']);
  for (const [a, b] of [[4, 5], [5, 0], [0, 1]]) {
    const A = hv[a], V = [...sub(hv[b], A), 0], cx = .05, nrm = unit([V[1], -V[0], 0]), f = (u, z) => [A[0] + V[0] * u / hx.r + nrm[0] * cx, A[1] + V[1] * u / hx.r + nrm[1] * cx, z];
    const hole = [f(.47, .75), f(3.13, .75), f(3.13, 5.75), f(.47, 5.75)]; sk('wall', [f(0, z0), f(3.6, z0), f(3.6, hx.top), f(0, hx.top)], [hole]); sk('glass', hole);
  }
  const Z = zome;
  for (let i = 0; i < 6; i++) { const j = (i + 1) % 6, p = (i + 5) % 6; sk('onion', [Z.D[i], Z.D[j], Z.C[i]]); sk('onion', [Z.D[i], Z.C[i], Z.B[i], Z.C[p]]); sk('onion', [Z.C[i], Z.B[j], Z.A[i], Z.B[i]]); sk('onion', [Z.B[i], Z.A[i], Z.tip, Z.A[p]]); }
  sk('roof', [[6.14, 2.55, D.cap], [10.3, 2.55, D.cap], [10.3, 5.86, D.cap], [6.14, 5.86, D.cap]]);
  sk('wall', [[6.14, 2.6, D.cap], [10.25, 2.6, D.cap], [7.5, 2.6, 12.0]]); sk('wall', [[10.25, 5.86, D.cap], [10.25, 2.6, D.cap], [10.25, 4.5, 12.25]]);
  const d = D.dorm, mx = (z) => 4.5 - (R - z) / D.pitch, zn = d.top - d.n * 2.15, zs = d.top - d.s * 2.6;
  sk('roof', [[-.3, d.y, d.top], [mx(d.top), d.y, d.top], [mx(zn), d.y + 2.15, zn], [-.3, d.y + 2.15, zn]]);
  sk('roof', [[-.3, d.y, d.top], [mx(d.top), d.y, d.top], [mx(zs), d.y - 2.6, zs], [-.3, d.y - 2.6, zs]]);
  const ds = R - D.pitch * (4.5 - d.x), dw = [[d.x, 1.6, ds + .5], [d.x, 3.1, ds + .5], [d.x, 3.1, ds + 3], [d.x, 1.6, ds + 3]];
  sk('wall', [[d.x, .35, ds], [d.x, 4.6, ds], [d.x, 4.6, d.top - d.n * 1.85], [d.x, d.y, d.top - .05], [d.x, .35, d.top - d.s * 2.4]], [dw]); sk('glass', dw);
  const p = D.porch; for (const s of [-1, 1]) sk('roof', [[p.x, 12, p.ridge], [p.x, 12 + p.out, p.ridge], [p.x + s * p.half, 12 + p.out, p.foot], [p.x + s * p.half, 12, p.foot]]);
  for (const t of pents) { const at = (u, o2, z) => [t.o[0] + t.d[0] * u + t.n[0] * o2, t.o[1] + t.d[1] * u + t.n[1] * o2, z]; sk('pent', [at(t.a, 0, 7.4), at(t.b, 0, 7.4), at(t.b, 1.2, 6.2), at(t.a, 1.2, 6.2)]); }
  const c = D.chim, cz = 14.5, v = [[c.x0, c.y0], [c.x1, c.y0], [c.x1, c.y1], [c.x0, c.y1]];
  v.forEach((a, i) => { const b = v[(i + 1) % 4]; sk('chimney', [[...a, cz], [...b, cz], [...b, D.top], [...a, D.top]]); });
}
openings.push({ id: 'W5', what: 'Dormer window', wall: 'Dormer', from: 'No size on the model; space shown', w: 1.5, h: 2.5, ow: 1.54 });
openings.push({ id: 'W6', what: 'Turret slits (3)', wall: 'Turret', from: 'Pencil sketch; fits between studs', w: .5, h: 1.67, ow: .67 });

/* ---------- words and numbers ---------- */
export function ftin(v, frac = 8) {
  let n = Math.round(Math.abs(v) * 12 * frac), f = Math.floor(n / (12 * frac)); n -= f * 12 * frac; const i = Math.floor(n / frac); let r = n % frac, d = frac;
  while (r && r % 2 === 0) { r /= 2; d /= 2; }
  return `${v < 0 ? '-' : ''}${f}'-${i}${r ? ` ${r}/${d}` : ''}"`;
}
export const layers = [['floor', 'Floor and piers'], ['walls', 'Lower walls'], ['loft', 'Loft floor'], ['gables', 'Gable walls'], ['roof', 'Main roof'], ['dormer', 'Dormer'], ['tower', 'Hex tower and onion'], ['turret', 'Round turret'], ['porch', 'Porch and pent roofs'], ['chimney', 'Chimney']];
/** All the corner points of a stick. */
export const corners = m => [...m.pts, ...m.pts.map(p => plus(p, m.ext))];
