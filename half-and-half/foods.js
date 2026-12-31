// The five foods: shape, skin color and what the inside looks like.
// Every one is a bent, lumpy tube, built fresh from a seed so no two are alike.

export function rng(seed) {                                // mulberry32
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const { PI, sin, cos, abs, min, max, pow, sqrt, hypot, floor } = Math;
const clamp = (v, a = 0, b = 1) => min(b, max(a, v));
const mix = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
const blend = (a, b, t) => [0, 1, 2].map((i) => mix(a[i], b[i], clamp(t)));
const linear = (c) => (c <= 0.04045 ? c / 12.92 : pow((c + 0.055) / 1.055, 2.4));
const css = (c) => `rgb(${c.map((v) => Math.round(v * 255)).join()})`;

function noise3(seed) {
  const h = (x, y, z) => {
    let n = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(z, 1274126177) ^ seed;
    n = Math.imul(n ^ (n >>> 13), 1274126177);
    return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
  };
  return (x, y, z) => {                                    // -1..1
    const X = floor(x), Y = floor(y), Z = floor(z);
    const f = [x - X, y - Y, z - Z].map((t) => t * t * (3 - 2 * t));
    const e = (dy, dz) => mix(h(X, Y + dy, Z + dz), h(X + 1, Y + dy, Z + dz), f[0]);
    return mix(mix(e(0, 0), e(1, 0), f[1]), mix(e(0, 1), e(1, 1), f[1]), f[2]) * 2 - 1;
  };
}

// at(u, a) gives a surface point; u runs along the food, a around it. tint gives its color.
function tube(nu, nv, at, tint) {
  const pos = [], col = [], idx = [];
  const put = (p, c) => { pos.push(...p); col.push(...c.map(linear)); };
  for (let i = 1; i < nu; i++) for (let j = 0; j < nv; j++) {
    const u = i / nu, a = (j / nv) * PI * 2, p = at(u, a);
    put(p, tint(u, a, p));
  }
  const ring = (i, j) => (i - 1) * nv + (j % nv);
  for (let i = 1; i < nu - 1; i++) for (let j = 0; j < nv; j++) {
    idx.push(ring(i, j), ring(i + 1, j), ring(i, j + 1), ring(i, j + 1), ring(i + 1, j), ring(i + 1, j + 1));
  }
  for (const end of [0, 1]) {
    const p = at(end, 0), tip = pos.length / 3, r = end ? nu - 1 : 1;
    put(p, tint(end, 0, p));
    for (let j = 0; j < nv; j++) idx.push(...(end ? [tip, ring(r, j + 1), ring(r, j)] : [tip, ring(r, j), ring(r, j + 1)]));
  }
  return { pos: new Float32Array(pos), col: new Float32Array(col), idx: new Uint32Array(idx) };
}

function volume({ pos: p, idx }) {
  let v = 0;
  for (let i = 0; i < idx.length; i += 3) {
    const [a, b, c] = [idx[i] * 3, idx[i + 1] * 3, idx[i + 2] * 3];
    v += p[a] * (p[b + 1] * p[c + 2] - p[b + 2] * p[c + 1]) + p[a + 1] * (p[b + 2] * p[c] - p[b] * p[c + 2]) + p[a + 2] * (p[b] * p[c + 1] - p[b + 1] * p[c]);
  }
  return v / 6;
}

// Turn it on the table, center it, rest it on the table, point the faces outward, add normals.
function finish(mesh, extras, yaw) {
  const { pos: p, idx } = mesh, cy = cos(yaw), sy = sin(yaw);
  const turn = (a, i) => { const x = a[i], z = a[i + 2]; a[i] = x * cy + z * sy; a[i + 2] = z * cy - x * sy; };
  const lo = [9, 9, 9], hi = [-9, -9, -9];
  for (let i = 0; i < p.length; i += 3) {
    turn(p, i);
    for (let k = 0; k < 3; k++) { lo[k] = min(lo[k], p[i + k]); hi[k] = max(hi[k], p[i + k]); }
  }
  const off = [(lo[0] + hi[0]) / 2, lo[1], (lo[2] + hi[2]) / 2];
  for (let i = 0; i < p.length; i++) p[i] -= off[i % 3];
  for (const e of extras) for (const q of e.pts) { turn(q, 0); for (let k = 0; k < 3; k++) q[k] -= off[k]; }
  if (volume(mesh) < 0) for (let i = 0; i < idx.length; i += 3) [idx[i], idx[i + 1]] = [idx[i + 1], idx[i]];
  const n = (mesh.nor = new Float32Array(p.length));
  for (let i = 0; i < idx.length; i += 3) {
    const [a, b, c] = [idx[i] * 3, idx[i + 1] * 3, idx[i + 2] * 3];
    const e = [0, 1, 2].map((k) => p[b + k] - p[a + k]), f = [0, 1, 2].map((k) => p[c + k] - p[a + k]);
    const m = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]];
    for (const v of [a, b, c]) for (let k = 0; k < 3; k++) n[v + k] += m[k];
  }
  for (let i = 0; i < n.length; i += 3) { const l = hypot(n[i], n[i + 1], n[i + 2]) || 1; n[i] /= l; n[i + 1] /= l; n[i + 2] /= l; }
  return { mesh, extras, volume: volume(mesh), height: hi[1] - lo[1] };
}

// ---------- Drawing the cut face ----------
const trace = (g, loop) => { g.beginPath(); loop.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); };
const middle = (loop) => loop.reduce((m, p) => [m[0] + p[0] / loop.length, m[1] + p[1] / loop.length], [0, 0]);
// Bands that follow the outline inward: [depth, color] from the deepest to the skin.
function bands(g, loop, list) {
  g.save(); trace(g, loop); g.clip(); g.lineJoin = 'round';
  for (const [w, c] of list) { g.strokeStyle = c; g.lineWidth = w * 2; trace(g, loop); g.stroke(); }
  g.restore();
}
function fade(from, to, deep, thin, n = 14) {
  return Array.from({ length: n }, (_, i) => [mix(deep, thin, i / (n - 1)), css(blend(hex(from), hex(to), i / (n - 1)))]);
}
function crumb(g, loop, r, size, n, cream, shade) {
  g.save(); trace(g, loop); g.fillStyle = cream; g.fill(); g.clip();
  const xs = loop.map((p) => p[0]), ys = loop.map((p) => p[1]);
  const x0 = min(...xs), x1 = max(...xs), y0 = min(...ys), y1 = max(...ys);
  const total = n * (x1 - x0) * (y1 - y0);
  for (let i = 0; i < total; i++) {
    const s = size * (0.25 + pow(r(), 4) * 1.5), x = mix(x0, x1, r()), y = mix(y0, y1, r()), t = r() * PI;
    g.globalAlpha = 0.35 + r() * 0.5;
    g.fillStyle = shade;
    g.beginPath(); g.ellipse(x, y, s * 1.35, s * 0.8, t, 0, 7); g.fill();
    g.globalAlpha = 0.6; g.fillStyle = '#fffaf0';
    g.beginPath(); g.ellipse(x + s * 0.15, y - s * 0.55, s * 1.1, s * 0.28, t, 0, 7); g.fill();
  }
  g.restore();
}
const seedShape = (g, x, y, a, s, c) => {
  g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = c;
  g.beginPath(); g.moveTo(-s, 0); g.quadraticCurveTo(0, s * 0.75, s * 0.8, s * 0.3); g.quadraticCurveTo(s * 1.05, 0, s * 0.8, -s * 0.3); g.quadraticCurveTo(0, -s * 0.75, -s, 0); g.fill();
  g.globalAlpha = 0.45; g.fillStyle = '#fff'; g.beginPath(); g.ellipse(s * 0.25, s * 0.16, s * 0.3, s * 0.08, 0, 0, 7); g.fill();
  g.restore();
};

export const FOODS = [
  {
    id: 'watermelon', name: 'Watermelon', table: '#f59fb0', wet: true, bits: ['#e8323c', '#f2606a', '#d9242f'], tip: 0.95,
    grams: [3900, 5600], rough: 0.36, bump: 0.05, grain: 0.05, capRough: 0.32,
    build(r, n) {
      const k = mix(0.12, 0.24, r()) * (r() < 0.5 ? -1 : 1), a = mix(1.1, 1.2, r()), b = mix(0.74, 0.8, r());
      const dark = hex('#1d5a2c'), light = hex('#8fbf57'), pale = hex('#d9d68c'), spot = r() * 6;
      return {
        mesh: tube(150, 176, (u, t) => {
          const w = u * PI, R = b * pow(sin(w) || 0, 0.92) * (1 + k * cos(w)) * (1 + 0.012 * sin(t * 9));
          const x = -a * cos(w), y = R * sin(t), z = R * cos(t), l = 1 + 0.07 * n(x * 1.1 + 9, y * 1.1, z * 1.1);
          return [x * (1 + 0.02 * n(3, y, z)), y * l * 0.97, z * l];
        }, (u, t, p) => {
          const wob = n(p[0] * 5, cos(t) * 5, sin(t) * 5) * 0.3 + n(p[0] * 14, cos(t) * 12, sin(t) * 12) * 0.22;
          const s = cos(t * 9 + wob * 3.2) * 0.5 + 0.5, c = blend(light, dark, smooth(0.36, 0.62, s + wob * 0.25));
          const patch = smooth(0.9, 0.98, cos(t - spot) + n(p[0] * 3, 1, 2) * 0.03) * smooth(0, 0.35, u) * smooth(1, 0.65, u);
          return blend(blend(c, pale, patch * 0.7), hex('#6f5a34'), smooth(0.03, 0.008, min(u, 1 - u)));
        }), extras: [],
      };
    },
    face(g, loops, r) {
      for (const loop of loops) {
        const [cx, cy] = middle(loop), far = max(...loop.map((p) => hypot(p[0] - cx, p[1] - cy)));
        trace(g, loop);
        const c = g.createRadialGradient(cx, cy, 0, cx, cy, far);
        c.addColorStop(0, '#ff6d6b'); c.addColorStop(0.5, '#f23c44'); c.addColorStop(1, '#e42a36');
        g.fillStyle = c; g.fill();
        g.save(); g.clip();
        for (let i = 0; i < 900; i++) {                    // sugary grain running outward
          const a = r() * 7, d = sqrt(r()) * far, l = 0.02 + r() * 0.05;
          g.strokeStyle = r() < 0.5 ? 'rgba(255,190,180,.28)' : 'rgba(176,10,30,.16)'; g.lineWidth = 0.006;
          g.beginPath(); g.moveTo(cx + cos(a) * d, cy + sin(a) * d); g.lineTo(cx + cos(a) * (d + l), cy + sin(a) * (d + l)); g.stroke();
        }
        g.restore();
        bands(g, loop, [...fade('#f04a50', '#f6e9c6', 0.15, 0.085), ...fade('#eef0c0', '#8fc169', 0.08, 0.035), [0.024, '#1d5a2c']]);
        if (far < 0.3) continue;
        for (let i = 0; i < 30; i++) {
          const q = loop[floor(r() * loop.length)], t = 0.5 + r() * 0.24, x = mix(cx, q[0], t), y = mix(cy, q[1], t);
          seedShape(g, x, y, Math.atan2(y - cy, x - cx), 0.03 + r() * 0.01, r() < 0.12 ? '#f3dcae' : '#20130f');
        }
      }
    },
  },
  {
    id: 'pear', name: 'Pear', table: '#f4866c', wet: true, bits: ['#f6eecb', '#fff8dd', '#dfe0a0'], tip: 0.95,
    grams: [176, 238], rough: 0.5, bump: 0.05, grain: 0.1, capRough: 0.4,
    build(r, n) {
      const fat = mix(0.68, 0.76, r()), neck = mix(0.3, 0.38, r()), bend = mix(0.1, 0.24, r()) * (r() < 0.5 ? -1 : 1), blush = r() * 6;
      const R = (u) => sqrt(clamp(1 - pow(abs(2 * u - 1), 3.2))) * mix(fat, neck, smooth(0.34, 0.86, u));
      const X = (u) => mix(-1.02, 1.12, u), Z = (u) => bend * pow(max(0, u - 0.3) / 0.7, 2) * 1.4;
      const Y = (u) => mix(fat, neck, smooth(0.34, 0.86, u)) * 0.55 + fat * 0.45;
      const tipY = Y(1), stem = [];
      for (let i = 0; i <= 8; i++) stem.push([1.02 + i * 0.045, tipY + i * i * 0.0045, Z(1) + i * i * 0.004 * (bend > 0 ? 1 : -1)]);
      return {
        mesh: tube(150, 128, (u, t) => {
          const q = R(u), l = 1 + 0.09 * n(u * 2.6 + 4, cos(t) * 0.9, sin(t) * 0.9);
          const dent = 0.09 * smooth(0.05, 0, u) + 0;
          return [X(u) + dent, Y(u) + q * l * sin(t), Z(u) + q * l * cos(t)];
        }, (u, t, p) => {
          const v = n(p[0] * 2, p[1] * 2, p[2] * 2) * 0.5 + 0.5;
          let c = blend(hex('#a9bd3c'), hex('#dccb4e'), v);
          c = blend(c, hex('#c8542f'), smooth(0.1, 1, cos(t - blush)) * 0.62 * smooth(0.95, 0.4, u));
          if (n(p[0] * 34, p[1] * 34, p[2] * 34) > 0.62) c = blend(c, hex('#7b6a2c'), 0.5);
          return blend(c, hex('#6a5426'), max(smooth(0.05, 0.012, u) * 0.95, smooth(0.955, 0.995, u) * 0.75));
        }),
        extras: [{ kind: 'stem', pts: stem }, { kind: 'core', pts: [[-0.38, Y(0.3), 0]] }],
      };
    },
    face(g, loops, r, at) {
      for (const loop of loops) {
        trace(g, loop); g.fillStyle = '#fbf3cf'; g.fill();
        g.save(); g.clip();
        const [cx, cy] = middle(loop), far = max(...loop.map((p) => hypot(p[0] - cx, p[1] - cy)));
        for (let i = 0; i < 1400; i++) {
          g.fillStyle = r() < 0.5 ? 'rgba(206,186,112,.3)' : 'rgba(255,255,255,.5)';
          g.fillRect(cx + (r() - 0.5) * far * 2, cy + (r() - 0.5) * far * 2, 0.008, 0.008);
        }
        g.restore();
        bands(g, loop, [...fade('#fbf3cf', '#e6e39b', 0.07, 0.03), [0.014, '#a9ae3a']]);
      }
      const core = at.core;                                // seeds only show if the blade went near the core
      if (core && core.off < 0.26) {
        const s = sqrt(1 - pow(core.off / 0.26, 2));
        g.strokeStyle = 'rgba(178,156,82,.75)'; g.lineWidth = 0.012;
        g.beginPath(); g.ellipse(core.x, core.y, 0.27 * s, 0.24 * s, 0, 0, 7); g.stroke();
        for (const k of [-1, 1]) {
          g.fillStyle = '#e9dba2'; g.beginPath(); g.ellipse(core.x, core.y + k * 0.09 * s, 0.13 * s, 0.055 * s, 0, 0, 7); g.fill();
          seedShape(g, core.x, core.y + k * 0.09 * s, 0, 0.09 * s, '#3a2114');
        }
      }
    },
  },
  {
    id: 'bread', name: 'Loaf of bread', table: '#7cbbe8', wet: false, bits: ['#e9cf9f', '#b8712f', '#f4e4c0'], tip: 0.95,
    grams: [640, 880], rough: 0.86, bump: 0.35, grain: 0.22, capRough: 0.95,
    build(r, n) {
      const k = mix(0.1, 0.22, r()) * (r() < 0.5 ? -1 : 1), bow = mix(-0.16, 0.16, r()), len = mix(1.22, 1.3, r());
      const slash = (u, t) => {                            // the baker's cuts, slanted across the top
        const s = u * 5.2 + cos(t) * 0.42 - 0.1, i = Math.round(s), on = i >= 1 && i <= 4 ? 1 : 0;
        return { d: abs(s - i), on: on * smooth(0.1, 0.62, sin(t)) };
      };
      return {
        mesh: tube(210, 140, (u, t) => {
          const w = u * PI, q = pow(sin(w) || 0, 0.62) * (1 + k * cos(w));
          const s = sin(t), c = cos(t), up = s > 0 ? 0.74 * pow(s, 0.9) : -0.2 * pow(-s, 0.55);
          const cut = slash(u, t), lift = cut.on * (0.07 * smooth(0.3, 0.2, cut.d) * smooth(0.08, 0.2, cut.d) - 0.05 * smooth(0.14, 0.02, cut.d));
          const l = 1 + 0.08 * n(u * 3.2 + 2, c * 1.2, s * 1.2) + 0.018 * n(u * 14, c * 5, s * 5) + lift;
          const x = -len * cos(w);
          return [x, 0.2 + up * mix(1, q, 0.8) * (q > 0 ? pow(q, 0.35) : 0) * l, bow * (1 - x * x) + 0.62 * q * l * Math.sign(c) * pow(abs(c), 0.86)];
        }, (u, t, p) => {
          const cut = slash(u, t), v = n(p[0] * 4, p[1] * 4, p[2] * 4) * 0.5 + 0.5, top = smooth(-0.3, 0.9, sin(t));
          let c = blend(hex('#c98a44'), hex('#9a531f'), top * 0.6 + v * 0.45);
          const flour = smooth(0.0, 0.7, n(p[0] * 9, p[1] * 9, p[2] * 9) * 0.6 + n(p[0] * 26, p[1] * 26, p[2] * 26) * 0.5 + 0.2);
          c = blend(c, hex('#f3e6cf'), flour * 0.6 * top);
          c = blend(c, hex('#6e3412'), cut.on * smooth(0.34, 0.24, cut.d) * smooth(0.15, 0.22, cut.d) * 0.85);
          return blend(c, hex('#efcf95'), cut.on * smooth(0.2, 0.1, cut.d) * 0.95);
        }), extras: [],
      };
    },
    face(g, loops, r) {
      for (const loop of loops) {
        crumb(g, loop, r, 0.034, 420, '#f6e7c4', '#d2ab6c');
        bands(g, loop, [...fade('#f1dcb0', '#cf974f', 0.075, 0.045, 8).map(([w, c]) => [w, c.replace('rgb', 'rgba').replace(')', ',.45)')]), [0.036, '#a9642a'], [0.018, '#7d431a']]);
      }
    },
  },
  {
    id: 'banana', name: 'Banana', table: '#a3aaf2', wet: false, bits: ['#fbf0c4', '#fff8dc', '#f0dc92'], tip: 0.5,
    grams: [128, 186], rough: 0.5, bump: 0.05, grain: 0.07, capRough: 0.55,
    build(r, n) {
      const arc = mix(1.75, 2.15, r()), rad = 2.75 / arc, k = mix(0.1, 0.2, r()) * (r() < 0.5 ? -1 : 1), fat = mix(0.29, 0.33, r());
      const R = (u) => {
        const body = smooth(0, 0.2, u) * smooth(1, 0.72, u) * (1 + k * (u - 0.5) * 2);
        return (mix(0.115, 1, body) * fat + 0.02 * smooth(0.965, 1, u)) * sqrt(clamp(min(u, 1 - u) / 0.012));
      };
      return {
        mesh: tube(230, 80, (u, t) => {
          const a = (u - 0.5) * arc, ridge = 1 + 0.045 * pow(abs(cos(t * 2.5 + 0.4)), 3) - 0.03, q = R(u) * ridge * (1 + 0.05 * n(u * 5, cos(t), sin(t)));
          const d = rad + q * cos(t);
          return [sin(a) * d, 0.32 + q * sin(t), cos(a) * d];
        }, (u, t, p) => {
          let c = blend(hex('#f7cf2d'), hex('#fbdf55'), n(p[0] * 3, p[1] * 3, p[2] * 3) * 0.5 + 0.5);
          c = blend(c, hex('#d9a821'), pow(abs(cos(t * 2.5 + 0.4)), 10) * 0.55);
          c = blend(c, hex('#a7b63a'), smooth(0.8, 0.93, u) * 0.7 + smooth(0.16, 0.06, u) * 0.35);
          const f = n(p[0] * 13, p[1] * 13, p[2] * 13) + 0.45 * n(p[0] * 31, p[1] * 31, p[2] * 31);
          c = blend(c, hex('#6b4016'), smooth(0.72, 0.88, f) * 0.85);
          return blend(c, hex('#3b2716'), max(smooth(0.035, 0.015, u), smooth(0.975, 0.99, u)));
        }), extras: [],
      };
    },
    face(g, loops, r) {
      for (const loop of loops) {
        trace(g, loop); g.fillStyle = '#fbf0c6'; g.fill();
        const [cx, cy] = middle(loop), wide = max(...loop.map((p) => abs(p[0] - cx))), tall = max(...loop.map((p) => abs(p[1] - cy)));
        g.save(); g.clip();
        g.strokeStyle = 'rgba(214,184,108,.35)'; g.lineWidth = 0.006;
        for (let i = 0; i < 70; i++) { const a = r() * 7; g.beginPath(); g.moveTo(cx + cos(a) * wide * 0.3, cy + sin(a) * tall * 0.3); g.lineTo(cx + cos(a) * wide * 0.72, cy + sin(a) * tall * 0.72); g.stroke(); }
        const n = wide > tall * 1.9 ? 14 : 1;
        for (let i = 0; i < n; i++) for (let j = 0; j < 3; j++) {
          const a = j * 2.09 + 0.5, x = n > 1 ? mix(-0.7, 0.7, i / (n - 1)) * wide : 0;
          g.fillStyle = 'rgba(92,60,26,.8)'; g.beginPath(); g.ellipse(cx + x + cos(a) * tall * 0.16, cy + sin(a) * tall * 0.16, 0.014, 0.009, a, 0, 7); g.fill();
        }
        g.restore();
        bands(g, loop, [[0.056, '#f2dd98'], [0.046, '#fff6d6'], [0.022, '#f0cb3a']]);
      }
    },
  },
  {
    id: 'pretzel', name: 'Pretzel', table: '#83d2bd', wet: false, bits: ['#f2dcae', '#8a4417', '#ffffff'], tip: 0.35,
    grams: [84, 122], rough: 0.34, bump: 0.05, grain: 0.1, capRough: 0.95,
    build(r, n) {
      const j = (s) => (r() - 0.5) * s, half = [[1.0, 0.24], [1.06, -0.26], [0.72, -0.7], [0.28, -0.56], [0.03, -0.18], [-0.24, 0.24], [-0.52, 0.72]];
      const grow = mix(0.9, 1.06, r()), other = mix(0.9, 1.06, r());
      const R = half.map(([x, z]) => [x * grow + j(0.13), z * grow + j(0.13)]), L = half.map(([x, z]) => [-x * other + j(0.13), z * other + j(0.13)]);
      const mid = [[0.55, 0.72 + j(0.06)], [j(0.2), 0.86], [-0.55, 0.72 + j(0.06)]];
      const path = [...R.reverse(), ...mid, ...L], N = path.length - 1;
      const at = (u) => {                                  // Catmull-Rom through the points
        const s = clamp(u) * N, i = min(N - 1, floor(s)), t = s - i, P = (q) => path[clamp(q, 0, N)];
        return [0, 1].map((c) => { const [a, b, d, e] = [P(i - 1)[c], P(i)[c], P(i + 1)[c], P(i + 2)[c]]; return b + 0.5 * t * (d - a + t * (2 * a - 5 * b + 4 * d - e + t * (3 * (b - d) + e - a))); });
      };
      const belly = mix(-0.05, 0.05, r());
      const rad = (u) => mix(0.115, 0.235, pow(smooth(0.02, 0.5, 0.5 - abs(u - 0.5 - belly * smooth(0.5, 0.2, abs(u - 0.5)))), 0.85)) * (1 + 0.07 * n(u * 11, 3, 1));
      const high = (u) => {
        const ends = max(smooth(0.09, 0.015, u), smooth(0.91, 0.985, u)) * 0.24;
        return rad(u) * 0.9 + ends + 0.2 * smooth(0.085, 0.0, abs(u - 2 / N));     // one arm goes over the other
      };
      const at3 = (u, t) => {
        const e = 0.002, [x, z] = at(u), [x2, z2] = at(min(1, u + e)), [x1, z1] = at(max(0, u - e)), l = hypot(x2 - x1, z2 - z1) || 1;
        const q = rad(u) * sqrt(clamp(min(u, 1 - u) / 0.022)) * (1 + 0.035 * n(u * 40, cos(t), sin(t)));
        const slit = smooth(0.13, 0.08, abs(u - 0.5)) * smooth(0.93, 1, sin(t)) * 0.04;
        const s = sin(t);
        return [x - ((z2 - z1) / l) * q * cos(t), high(u) + (s < 0 ? s * 0.8 : s) * q - slit, z + ((x2 - x1) / l) * q * cos(t)];
      };
      const salt = [];
      for (let i = 0; i < 74; i++) {
        const u = r() < 0.7 ? mix(0.3, 0.7, r()) : mix(0.06, 0.94, r()), t = PI / 2 + (r() - 0.5) * 1.5;
        if (abs(u - 0.5) < 0.12 && abs(t - PI / 2) < 0.4) continue;
        salt.push(at3(u, t));
      }
      return {
        mesh: tube(420, 40, at3, (u, t, p) => {
          const v = n(p[0] * 5, p[1] * 5, p[2] * 5) * 0.5 + 0.5;
          let c = blend(hex('#9c4d17'), hex('#6d2c0c'), smooth(-0.4, 1, sin(t)) * 0.75 + v * 0.35);
          c = blend(c, hex('#c88743'), smooth(-0.35, -0.95, sin(t)));
          return blend(c, hex('#f1d6a0'), smooth(0.13, 0.095, abs(u - 0.5)) * smooth(0.9, 0.97, sin(t) + n(p[0] * 20, 1, p[2] * 20) * 0.03));
        }),
        extras: [{ kind: 'salt', pts: salt }],
      };
    },
    face(g, loops, r) {
      for (const loop of loops) {
        crumb(g, loop, r, 0.013, 1700, '#f7e6bf', '#d9b67a');
        bands(g, loop, [[0.03, '#c98a45'], [0.02, '#7a3510']]);
      }
    },
  },
];

export function makeFood(kind, seed) {
  const r = rng(seed), n = noise3(floor(r() * 1e9)), made = kind.build(r, n);
  const yaw = kind.id === 'pretzel' ? (r() - 0.5) * 1.6 : r() * PI * 2;
  return { kind, seed, grams: mix(kind.grams[0], kind.grams[1], r()), ...finish(made.mesh, made.extras, yaw) };
}
