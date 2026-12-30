// What you can't walk through: tree trunks at their real width, logs, boulders, stumps, walls, the truck and the canoe.
// Low things don't stop you. You step up on them, and jump onto the ones above your knee.
const STEP = .38;
export class Solid {
  constructor(o) { this.o = o; this.at = [1e9, 1e9]; this.low = []; this.n = 0; }                 // o: { W, forest, land, truck, canoe, camp }
  // logs, boulders and stumps within reach, listed again as you move
  near(x, z) { if (Math.hypot(x - this.at[0], z - this.at[1]) < 3 && ++this.n < 40) return; this.n = 0; this.at = [x, z]; this.low = this.o.land.lows(x, z, 9); }
  // how high a log, boulder or stump stands at x, z, or null when it isn't there
  static top(q, x, z) {
    const a = x - q.x, b = z - q.z; if (q.half) { const u = a * q.dx + b * q.dz; if (Math.abs(u) > q.half) return null; const v = -a * q.dz + b * q.dx - q.sway(u), k = 1 - v * v / (q.r * q.r); return k > 0 ? q.y + u * q.rise + q.r * Math.sqrt(k) : null; }
    const k = 1 - (a * a + b * b) / (q.r * q.r); return k > 0 ? q.y + q.tall * (q.flat ? 1 : Math.sqrt(k)) : null;
  }
  // the ground, or whatever low thing you are standing on
  stand(x, z, y, g) { for (const q of this.low) { const t = Solid.top(q, x, z); if (t !== null && t > g.y && t < y + STEP) { g.y = t; g.depth = Math.max(0, g.water - t); g.on = q.wood ? 'log' : 'rock'; } } return g; }
  // move p out of everything. body is how wide you are, ease the most a low thing may shove you at once. Returns the way you were pushed.
  push(p, body, ease) {
    const X = p.x, Z = p.z, round = (x, z, r, most = 9) => { const a = p.x - x, b = p.z - z, d = Math.hypot(a, b); if (d >= r) return; const m = Math.min(most, r - d), k = d > 1e-4 ? m / d : 0; p.x += k ? a * k : m; p.z += b * k; };
    const box = (x, z, c, s, L, D) => { const i = p.x - x, j = p.z - z, u = c * i + s * j, v = -s * i + c * j, a = L - Math.abs(u), b = D - Math.abs(v); if (a <= 0 || b <= 0) return; const e = a < b ? (Math.sign(u) || 1) * a : 0, f = a < b ? 0 : (Math.sign(v) || 1) * b; p.x += c * e - s * f; p.z += s * e + c * f; };
    const { W, forest, truck, canoe, camp } = this.o; for (const q of forest.solid) if (q[2] > .018) round(q[0], q[1], q[2] + body);
    for (const q of this.low) {
      if (q.half) { const a = p.x - q.x, b = p.z - q.z, u = Math.max(-q.half, Math.min(q.half, a * q.dx + b * q.dz)), t = q.y + u * q.rise + q.r; if (t < p.y + STEP || t - q.r * 2 > p.y + 1.7) continue; const w = q.sway(u); round(q.x + q.dx * u - q.dz * w, q.z + q.dz * u + q.dx * w, q.r + body, ease); }
      else if (q.y + q.tall > p.y + STEP) round(q.x, q.z, q.r + body, ease);
    }
    box(truck.x, truck.z, Math.cos(truck.yaw), -Math.sin(truck.yaw), 1 + body, 2.75 + body);
    if (canoe.out && canoe.y < p.y + 1) box(canoe.x, canoe.z, Math.cos(canoe.yaw), -Math.sin(canoe.yaw), .4 + body, 2.3 + body);
    for (const [i, j] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) { const t = W.tile(p.x + i * 25, p.z + j * 25); if (!t || i | j && t === W.tile(p.x, p.z)) continue; for (const h of t.houses) if (Math.abs(h.x - p.x) < 60 && Math.abs(h.z - p.z) < 60) box(h.x, h.z, Math.cos(h.r), -Math.sin(h.r), h.l / 2 + .05 + body, h.w / 2 + .05 + body); }
    camp.collide(p); return [p.x - X, p.z - Z];
  }
  // walk p along by its speed in short steps, sliding along whatever it meets. Returns how hard it ran into something.
  move(p, dt, body) {
    this.near(p.x, p.z); const v = Math.hypot(p.vx, p.vz), n = Math.max(1, Math.ceil(v * dt / .07)), d = dt / n; let hard = 0;
    for (let i = 0; i < n; i++) {
      const x = p.x, z = p.z; p.x += p.vx * d; p.z += p.vz * d; let left = 0;
      for (let k = 0; k < 6; k++) { const [a, b] = this.push(p, body, 8 * d), l = left = Math.hypot(a, b); if (l < 1e-4) break; const s = (p.vx * a + p.vz * b) / l; if (s < 0) { hard = Math.max(hard, -s); p.vx -= a / l * s; p.vz -= b / l * s; } }
      if (left > .02 && v > .01) { p.x = x; p.z = z; p.vx *= .5; p.vz *= .5; }        // wedged between two things: stay put
    }
    return hard;
  }
}
