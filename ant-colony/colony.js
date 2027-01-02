// The colony. Each ant has a job and a queue of steps (walk here, wait, pick up, drop). Nobody directs traffic:
// foragers follow a scent trail that returning ants strengthen and that fades on its own.
import * as W from './world.js?v=1';
import { norm } from './scene.js?v=1';
const { rng, clamp, G, CH, NODES, ENT } = W, R = rng(Date.now() & 0xffffff), pick = a => a[R() * a.length | 0], rr = (a, b) => a + R() * (b - a);
const gardens = W.GARDENS, near = gardens.filter(g => W.far('E1', g.c.i + 'L') < 34);
const tmp = {};
export { R as random, pick, rr };

const JOBS = {
  forage: 'Forager', garden: 'Gardener', nurse: 'Nurse', waste: 'Waste hauler', dig: 'Digger', guard: 'Soldier', rest: 'Off duty', scout: 'Scout', queen: 'The queen', court: 'Queen’s attendant', bury: 'Undertaker', army: 'Army ant'
};
export class Colony {
  constructor() {
    this.ants = []; this.brood = []; this.dropped = []; this.scent = { tree: 1, leaf: .7, bloom: 0 }; this.t = 0; this.act = .5; this.temp = 27; this.rain = 0; this.light = 1; this.stats = { leaves: 0, trash: 0, soil: 0 }; this.alarm = null; this.leaf = { x: 20.5, z: -2.2, cut: 0, max: 9, seed: green(), y: 0, fall: 0 }; this.bloom = null; this.onDrop = () => { }; this.nid = 1;
    const add = (n, job, s0, s1, hs = 1, home) => { for (let i = 0; i < n; i++) this.spawn(job, rr(s0, s1), hs, home ? home(i) : null); };
    this.queen = this.spawn('queen', 2.35, .82, 2, true);
    add(11, 'court', .34, .5, 1, () => 2); add(74, 'garden', .3, .55, 1, i => gardens[i % gardens.length].c.i); add(30, 'nurse', .3, .46, 1, i => [5, 5, 14, 2][i % 4]);
    add(150, 'forage', .66, .95, 1.06); add(24, 'waste', .5, .66); add(22, 'dig', .55, .8); add(19, 'guard', 1.1, 1.42, 1.42); add(8, 'scout', .5, .72); add(46, 'rest', .4, .95, 1, () => pick([13, 18, 13, 3, 4, 11, 12]));
    for (let i = 0; i < 64; i++) { const c = CH[[5, 5, 14, 14, 2][i % 5]], big = c.i !== 2; const a = R() * 6.28, q = Math.sqrt(R()); this.brood.push({ c: c.i, x: c.x + (big ? (i % 2 ? .9 : -.9) : 1.7) + Math.cos(a) * q * (big ? 1.25 : .7), y: c.y - c.ry * (big ? .42 : .1) + Math.sin(a) * q * (big ? .42 : .35), type: big ? (R() < .3 ? 2 : 1) : 0, r: 0, a: R() * 6.28, seed: R(), by: null }); }
    for (const b of this.brood) b.r = b.type === 0 ? .05 : rr(.09, .15);
  }
  spawn(job, s, hs = 1, home = null, queen = false) {
    const c = home != null ? home : pick(CH).i, h = CH[c], a = { id: this.nid++, job, s, hs, home: c, queen, loc: { c }, q: [], cur: null, mode: 'C', cx: h.x + rr(-.5, .5) * h.rx, cy: h.y + rr(-.6, .2) * h.ry, sx: 0, sz: 0, e: null, t: 0, d: 1, gx: 0, gy: 0, lane: rr(-1, 1), push: 0, pause: 0, wait: 0, v: 0, phase: R(), amp: 0, ant: 0, tint: R() * .9, gs: queen ? 1.62 : 1, carry: null, rider: false, p: [h.x, h.y, 0], f: [1, 0, 0], u: [0, 1, 0], day: 0, occ: 1, ent: 'E1', dead: 0, fast: 1, trip: false };
    a.gx = a.cx; a.gy = a.cy; this.pose(a, 1e9); this.ants.push(a); return a;
  }
  remove(a) { const i = this.ants.indexOf(a); if (i >= 0) this.ants.splice(i, 1); }

  // ---------- decisions ----------
  spot(c, hi) { const k = CH[c]; if (k.g && hi) return [k.x + rr(-.6, .6) * k.rx, k.y + rr(-.45, .32) * k.ry]; const a = R() * 6.28, q = Math.sqrt(R()) * .74; return [k.x + Math.cos(a) * q * k.rx, k.y - .12 * k.ry + Math.sin(a) * q * k.ry * .8]; }
  toCh(a, c, hi) { const [x, y] = this.spot(c, hi); a.q.push({ k: 'ch', c, x, y }); }
  think(a) {
    a.trip = false; a.fast = 1;
    const w = (s, f) => a.q.push({ k: 'w', s, f }), act = f => a.q.push({ k: 'do', f });
    switch (a.job) {
      case 'queen': { const c = CH[2]; a.q.push({ k: 'ch', c: 2, x: c.x + rr(-.7, .7), y: c.y - rr(.25, .65) }); w(rr(14, 30)); break; }
      case 'court': { const q = this.queen, k = R() * 6.28; a.q.push({ k: 'ch', c: 2, x: q.cx + Math.cos(k) * rr(1, 1.45), y: q.cy + Math.sin(k) * rr(.45, .8) }); act(() => a.look = q); w(rr(5, 16), 1); act(() => a.look = null); break; }
      case 'garden': {
        if (R() < .06) a.home = pick(gardens).c.i; const g = CH[a.home].g; this.toCh(a, a.home, true);
        if (R() < .14) { w(1.5, 1); act(() => a.carry = { k: 'fungus', r: .05, seed: R() }); this.toCh(a, a.home, true); w(1, 1); act(() => { a.carry = null; if (g) g.size = Math.min(1.04, g.size + .0004); }); } else w(rr(2, 9), 1); break;
      }
      case 'nurse': {
        const mine = this.brood.filter(b => b.c === a.home && !b.by);
        if (mine.length && R() < .5) { const b = pick(mine); a.q.push({ k: 'ch', c: a.home, x: b.x, y: b.y }); w(rr(1, 3), 1); if (R() < .45) { act(() => { if (!b.by) { b.by = a; a.carry = { k: 'brood', b }; } }); const eg = b.type === 0 && R() < .6, c = eg ? CH[5] : CH[a.home], x = c.x + (R() < .5 ? .9 : -.9) + rr(-1, 1), y = c.y - c.ry * .42 + rr(-.35, .35); a.q.push({ k: 'ch', c: c.i, x, y }); w(.8, 1); act(() => { if (b.by === a) { b.by = null; b.x = a.cx; b.y = a.cy; b.c = c.i; if (eg) { b.type = 1; b.r = .09; } } a.carry = null; }); } }
        else { this.toCh(a, a.home); w(rr(2, 7), 1); } break;
      }
      case 'forage': {
        const out = this.ants.reduce((n, b) => n + (b.trip && b.job === 'forage'), 0), sc = this.scent, want = 130 * this.act * clamp(.35 + sc.tree * .5 + sc.leaf * .2 + sc.bloom * .4, 0, 1.1);
        if (out >= want || this.rain > .3) { this.toCh(a, R() < .6 ? pick([0, 1, 3, 4, 7, 8]) : pick([13, 18, 11, 12])); w(rr(6, 22)); break; }
        const p = { tree: sc.tree ** 2, leaf: this.leaf.fall || this.light < .15 ? 0 : sc.leaf ** 2 * 1.4, bloom: this.bloom?.down ? sc.bloom ** 2 * 1.4 + .1 : 0 }; let r = R() * (p.tree + p.leaf + p.bloom), src = 'tree'; for (const k in p) { if ((r -= p[k]) <= 0) { src = k; break; } }
        a.trip = true; a.src = src; a.ent = R() < .66 ? 'E1' : 'E2'; a.fast = rr(.9, 1.15);
        const L = this.leaf, B = this.bloom, x = src === 'tree' ? 50 : src === 'leaf' ? L.x + rr(-1.6, 1.6) : B.x + rr(-1, 1), z = src === 'tree' ? W.trailZ(50) : src === 'leaf' ? L.z + rr(-.3, .9) : B.z + rr(-.2, .8);
        a.q.push({ k: 'su', x, z }); w(src === 'tree' ? rr(3, 14) : rr(5, 11), 2);
        act(() => {
          if (src === 'bloom' && !this.bloom) { a.carry = null; return; } const night = this.light < .15;
          const kind = src === 'bloom' ? 3 : src === 'leaf' ? 0 : night ? 2 : R() < this.dry * .5 ? pick([1, 2, 2]) : 0; a.carry = { k: 'leaf', kind, r: rr(.25, .36) * a.s / .8 * (kind === 2 ? .6 : 1), seed: src === 'leaf' ? L.seed : R(), brown: kind ? 2 : R() < .07 ? .5 : 0 };
          a.rider = kind === 0 && !night && R() < (this.flies ? .7 : .16); a.fast *= .86; if (src === 'leaf') L.cut += .09; if (src === 'bloom') this.bloom.taken++; this.scent[src] = Math.min(1.5, this.scent[src] + .02);
        });
        a.q.push({ k: 'in' }); act(() => a.trip = false); const g = pick(R() < .75 ? near : gardens); this.toCh(a, g.c.i, true); w(rr(1, 2.4), 1);
        act(() => { if (a.carry) { const c = a.carry; g.fresh = Math.min(1, g.fresh + .035); g.size = Math.min(1.05, g.size + .0012); this.stats.leaves++; this.dropped.push({ g, x: a.p[0], y: a.p[1], z: a.p[2], kind: c.kind, r: c.r, seed: c.seed, life: rr(35, 70), age: 0, ang: R() * 6.28, brown: c.brown }); a.carry = null; a.rider = false; } }); break;
      }
      case 'waste': {
        const g = gardens.find(g => g.sick > .2) || pick(near); this.toCh(a, g.c.i, true); w(rr(2, 6), 1);
        if (this.rain > .3) break; act(() => a.carry = { k: 'waste', r: rr(.08, .12), seed: R() }); a.ent = R() < .6 ? 'E3' : 'E1'; const q = R() * 6.28, m = rr(.3, 3.1); a.q.push({ k: 'su', x: W.DUMP.x + Math.cos(q) * m, z: W.DUMP.z + Math.sin(q) * m * .8 + .6 }); w(.8, 1);
        act(() => { if (a.carry) { this.onDrop(a, 'waste'); this.stats.trash++; a.carry = null; } }); a.q.push({ k: 'in' }); break;
      }
      case 'dig': {
        const d = this.site; if (!d || this.rain > .3) { this.toCh(a, pick([13, 14, 18])); w(rr(8, 20)); break; }
        a.q.push({ k: 'dig', d }); w(rr(3, 7), 2); act(() => a.carry = { k: 'soil', r: rr(.07, .11), seed: R() }); a.q.push({ k: 'undig', d }); a.ent = pick(['E1', 'E2', 'E2', 'E3']); const e = ENT.find(e => e.n === a.ent), q = rr(.15, 2.99), m = e.r + rr(.7, 2.6); a.q.push({ k: 'su', x: e.x + Math.cos(q) * m, z: -Math.sin(q) * m }); w(.6, 1);
        act(() => { if (a.carry) { this.onDrop(a, 'soil'); this.stats.soil++; a.carry = null; } }); a.q.push({ k: 'in' }); break;
      }
      case 'guard': {
        a.ent = pick(['E1', 'E1', 'E2', 'E3']); const e = ENT.find(e => e.n === a.ent), out = (this.light > .1 || R() < .5) && this.rain < .3 && R() < .7;
        if (out) { const q = rr(.1, 3.04), m = e.r + rr(.5, 2.4); a.q.push({ k: 'su', x: e.x + Math.cos(q) * m, z: -.25 - Math.sin(q) * m }); w(rr(8, 26), 1); } else { this.toCh(a, pick([0, 1, 7, 8])); w(rr(10, 30)); } break;
      }
      case 'scout': {
        if (this.rain > .3 || this.act < .05) { this.toCh(a, pick([0, 1, 7])); w(rr(10, 30)); break; } a.ent = pick(['E1', 'E2', 'E3']); let x = ENT.find(e => e.n === a.ent).x;
        for (let i = 0; i < 5; i++) { x = clamp(x + rr(-7, 7), -43, 43); a.q.push({ k: 'su', x, z: rr(-.5, -7), free: true }); w(rr(.3, 2), 1); } a.q.push({ k: 'in' }); break;
      }
      default: if (R() < .12) a.home = pick([13, 18, 3, 4, 11, 12, 0]); this.toCh(a, a.home); w(rr(20, 70));
    }
  }

  // ---------- carrying out steps ----------
  begin(a, s) {
    const need = pre => { a.q.unshift(s); a.cur = null; this.begin(a, a.cur = pre); };
    switch (s.k) {
      case 'do': s.f(); a.cur = null; break;
      case 'w': a.wait = s.s; a.ant = s.f ? .9 : .12; break;
      case 'ch': if (a.loc.c === s.c) { a.mode = 'C'; a.gx = s.x; a.gy = s.y; } else if (a.loc.s) need({ k: 'in' }); else { const f = n => a.loc.n ? W.far(a.loc.n, n) : Math.min(W.far(a.loc.c + 'L', n), W.far(a.loc.c + 'R', n)), l = s.c + 'L', r = s.c + 'R', n = f(l) < f(r) ? l : r; if (a.loc.n === n) { a.loc = { c: s.c }; a.mode = 'C'; a.cx = NODES[n].x; a.cy = NODES[n].y; a.gx = s.x; a.gy = s.y; } else need({ k: 'go', n }); } break;
      case 'go': if (a.loc.n === s.n) { a.cur = null; } else if (a.loc.s) need({ k: 'in' }); else if (a.loc.c != null) { const c = a.loc.c, d = n => Math.hypot(NODES[n].x - a.cx, NODES[n].y - a.cy) + W.far(n, s.n), n = d(c + 'L') < d(c + 'R') ? c + 'L' : c + 'R'; need({ k: 'door', n }); } else this.hop(a, s.n); break;
      case 'door': a.mode = 'C'; a.gx = NODES[s.n].x; a.gy = NODES[s.n].y; break;
      case 'in': { if (!a.loc.s) { a.cur = null; break; } const e = ENT.find(e => e.n === a.ent); a.mode = 'S'; a.gx = e.x + rr(-.25, .25); a.gz = -.35; break; }
      case 'su': if (a.loc.s) { a.mode = 'S'; a.gx = s.x; a.gz = s.z; } else if (a.loc.n && NODES[a.loc.n].ent) { a.sx = NODES[a.loc.n].x + rr(-.3, .3); a.sz = -.4; a.loc = { s: 1 }; a.mode = 'S'; a.gx = s.x; a.gz = s.z; } else need({ k: 'go', n: a.ent }); break;
      case 'dig': if (a.loc.n !== s.d.from) need({ k: 'go', n: s.d.from }); else { a.mode = 'E'; a.e = s.d.edge; a.d = 1; a.t = 0; a.stop = a.e.L * clamp(s.d.prog * 2, .05, .97) - .2; } break;
      case 'undig': a.mode = 'E'; a.e = s.d.edge; a.d = -1; a.stop = null; break;
    }
  }
  hop(a, dest) { const h = W.hop(a.loc.n, dest); if (!h) { a.cur = null; return; } a.to = h.to; a.stop = null; if (h.e) { a.mode = 'E'; a.e = h.e; a.d = h.d; a.t = h.d > 0 ? 0 : h.e.L; } else { a.mode = 'C'; a.cx = NODES[a.loc.n].x; a.cy = NODES[a.loc.n].y; a.gx = NODES[h.to].x; a.gy = NODES[h.to].y; } }
  arrive(a) {
    const s = a.cur; a.v = 0;
    switch (s.k) { case 'ch': a.cur = null; break; case 'door': a.loc = { n: s.n }; a.cur = null; break; case 'go': a.loc = { n: a.to }; if (a.to === s.n) a.cur = null; else this.hop(a, s.n); break; case 'in': a.loc = { n: a.ent }; a.cur = null; break; case 'su': case 'dig': a.cur = null; break; case 'undig': a.loc = { n: s.d.from }; a.cur = null; break; }
  }
  home(a, fast = 1.6) { a.q.length = 0; a.cur = null; a.wait = 0; a.look = null; a.pause = 0; if (a.loc.s) { let b = 'E1', m = 1e9; for (const e of ENT) { const d = Math.abs(e.x - a.sx); if (d < m) { m = d; b = e.n; } } a.ent = b; a.q.push({ k: 'in' }); } a.fast = fast; }

  step(dt) {
    this.t += dt; const sc = this.scent, cold = clamp((this.temp - 12) / 14, .25, 1.12);
    sc.tree = Math.max(.25, sc.tree - dt * .012); sc.leaf = Math.max(.5, sc.leaf - dt * .016); sc.bloom = Math.max(0, sc.bloom - dt * .016);
    for (const g of gardens) g.fresh = Math.max(.12, g.fresh - dt * .0022);
    for (let i = this.dropped.length; i--;) { const d = this.dropped[i]; d.age += dt; if (d.age > d.life) this.dropped.splice(i, 1); }
    const L = this.leaf; if (L.cut > L.max - .5 && !L.fall) { L.fall = .001; } if (L.fall) { L.fall += dt; if (L.fall > 45) { L.fall = 0; L.cut = 0; L.seed = green(); L.y = 16; L.x = 19 + R() * 4; sc.leaf = .5; } } if (L.y > 0) L.y = Math.max(0, L.y - dt * 3.2);
    if (this.ground) this.ground.forEach(d => d.life -= dt), this.ground = this.ground.filter(d => d.life > 0);
    this.crowd(dt);
    for (const a of this.ants) {
      if (a.dead) { this.pose(a, dt); continue; }
      if (a.pause > 0) { a.pause -= dt; a.v = 0; a.ant = 1; this.pose(a, dt); continue; }
      let guard = 6; while (!a.cur && guard--) { if (!a.q.length) { if (a.manual) break; this.think(a); } a.cur = a.q.shift(); this.begin(a, a.cur); }
      const s = a.cur; if (!s) { a.v = 0; this.pose(a, dt); continue; }
      if (s.k === 'w') { a.v = 0; if ((a.wait -= dt) <= 0) a.cur = null; }
      else if (s.k !== 'do') {
        a.ant = .35; const v = (a.queen ? .12 : (.75 + .75 * Math.min(1, a.s)) * cold * a.fast * (a.slow || 1)) * (a.mode === 'C' ? .72 : 1); a.v = v; const m = v * dt;
        if (a.mode === 'E') { a.t += a.d * m; if (a.stop != null ? a.t >= a.stop : a.d > 0 ? a.t >= a.e.L : a.t <= 0) this.arrive(a); }
        else if (a.mode === 'C') { const dx = a.gx - a.cx, dy = a.gy - a.cy, d = Math.hypot(dx, dy); if (d < m + .03) { a.cx = a.gx; a.cy = a.gy; this.arrive(a); } else { const w = Math.sin(this.t * 1.7 + a.id) * .45 * Math.min(1, d); a.cx += (dx / d - dy / d * w) * m; a.cy += (dy / d + dx / d * w) * m; } }
        else { let gx = a.gx, gz = a.gz, dx = gx - a.sx; if (!s.free && Math.abs(dx) > 2.5) { const d = Math.sign(dx), px = a.sx + d * 1.4; gx = px; gz = (px > -1 ? W.trailZ(px) : -1.5 + Math.min(0, (px + 4) * .13)) + (d > 0 ? .33 : -.33) + a.lane * .42 + a.push; if (Math.abs(dx) < 5) gz += (a.gz - gz) * (5 - Math.abs(dx)) / 2.5; } dx = gx - a.sx; const dz = gz - a.sz, d = Math.hypot(dx, dz); if (Math.hypot(a.gx - a.sx, a.gz - a.sz) < m + .06) { this.arrive(a); } else { a.sx += dx / d * m; a.sz += dz / d * m; } }
      }
      this.pose(a, dt);
    }
  }
  // ants that meet head on touch antennae for a moment; ants side by side make room
  crowd(dt) {
    if ((this.ct = (this.ct || 0) - dt) > 0) return; this.ct = .14; const B = new Map();
    for (const a of this.ants) { a.push *= .9; if (a.dead || !a.v && a.mode !== 'C') continue; const k = (Math.round(a.p[0]) + 500) * 1000 + Math.round(a.p[1]) + 200, l = B.get(k); if (l) l.push(a); else B.set(k, [a]); }
    for (const l of B.values()) for (let i = 0; i < l.length; i++) for (let j = i + 1; j < l.length; j++) { const a = l[i], b = l[j], dx = a.p[0] - b.p[0], dy = a.p[1] - b.p[1], dz = a.p[2] - b.p[2], d = dx * dx + dy * dy + dz * dz, m = .5 * (a.s + b.s); if (d > m * m * .8) continue; if (a.mode === 'C' && b.mode === 'C' && a.loc.c != null && !a.queen && !b.queen) { const q = .09 / (Math.sqrt(d) + .1); a.cx += dx * q; a.cy += dy * q; b.cx -= dx * q; b.cy -= dy * q; } const k = a.f[0] * b.f[0] + a.f[1] * b.f[1] + a.f[2] * b.f[2], o = a.mode === 'S' ? Math.sign(dz || 1) : Math.sign(a.lane - b.lane || 1); a.push = clamp(a.push + o * .12, -.6, .6); b.push = clamp(b.push - o * .12, -.6, .6); if (k < -.5 && !a.met && !b.met && R() < .1 && !this.hush) { a.pause = b.pause = rr(.3, .8); a.met = b.met = 1; setMet(a); setMet(b); } }
    for (const a of this.ants) if (a.met > 0) a.met = Math.max(0, a.met - .06);
  }

  // ---------- where the body actually is ----------
  pose(a, dt) {
    let x, y, z, ux, uy, uz, day = 0;
    if (a.by) return;
    if (a.mode === 'E') { const o = W.edgeAt(a.e, a.t, tmp), nx = -o.dy, ny = o.dx, th = Math.PI / 2 + 1.12 * ny + (a.lane * .32 + a.push * .5) + (a.d > 0 ? .12 : -.12), c = Math.cos(th), s = Math.sin(th), r = o.r * .97; x = o.x + c * nx * r; y = o.y + c * ny * r; z = -s * r; ux = -c * nx; uy = -c * ny; uz = s; const e = a.e.a[0] === 'E' ? G(o.x) - y : 9; day = e < 7 ? Math.exp(-Math.max(0, e) * .8) * .9 : 0; }
    else if (a.mode === 'C') { const c = CH[a.loc.c != null ? a.loc.c : NODES[a.loc.n]?.c]; x = a.cx; y = a.cy; const h = .17; z = W.wallZ(c, x, y); const zx = (W.wallZ(c, x + h, y) - W.wallZ(c, x - h, y)) / (2 * h), zy = (W.wallZ(c, x, y + h) - W.wallZ(c, x, y - h)) / (2 * h); ux = -clamp(zx, -2, 2); uy = -clamp(zy, -2, 2) + (a.queen ? .75 : .3); uz = 1; }
    else { x = a.sx; z = Math.min(-.08, a.sz); y = G(x, z); const h = .25; ux = -(G(x + h, z) - G(x - h, z)) / (2 * h); uz = -(G(x, z + h) - G(x, z - h)) / (2 * h); uy = 1; day = 1; }
    const l = Math.hypot(ux, uy, uz), k = Math.min(1, dt * 9), p = a.p, px = p[0], py = p[1], pz = p[2], snap = dt > 9; if (snap) { p[0] = x; p[1] = y; p[2] = z; } else { p[0] += (x - px) * k; p[1] += (y - py) * k; p[2] += (z - pz) * k; }
    const ku = snap ? 1 : Math.min(1, dt * 6), u = a.u; u[0] += (ux / l - u[0]) * ku; u[1] += (uy / l - u[1]) * ku; u[2] += (uz / l - u[2]) * ku; const ul = Math.hypot(u[0], u[1], u[2]) || 1; u[0] /= ul; u[1] /= ul; u[2] /= ul;
    let dx = p[0] - px, dy = p[1] - py, dz = p[2] - pz, m = Math.hypot(dx, dy, dz); const f = a.f; if (snap) m = 0;
    const face = a.look; if (face) { dx = face.p[0] - p[0]; dy = face.p[1] - p[1]; dz = face.p[2] - p[2]; const q = Math.hypot(dx, dy, dz) || 1; dx /= q; dy /= q; dz /= q; } else if (m > .0004) { dx /= m; dy /= m; dz /= m; } else { dx = f[0]; dy = f[1]; dz = f[2]; }
    const kf = Math.min(1, (snap ? 0 : dt) * (a.queen ? .5 : 8)); f[0] += (dx - f[0]) * kf; f[1] += (dy - f[1]) * kf; f[2] += (dz - f[2]) * kf; const q = f[0] * u[0] + f[1] * u[1] + f[2] * u[2]; f[0] -= q * u[0]; f[1] -= q * u[1]; f[2] -= q * u[2]; let fl = Math.hypot(f[0], f[1], f[2]); if (fl < .05) { f[0] = u[1]; f[1] = -u[0]; f[2] = .2; fl = Math.hypot(f[0], f[1], f[2]) || 1; } f[0] /= fl; f[1] /= fl; f[2] /= fl;
    a.phase = (a.phase + m / (a.s * .355)) % 1; const mv = snap ? 0 : Math.min(1, m / Math.max(dt, .001) / (a.s * .35)); a.amp += (mv - a.amp) * Math.min(1, dt * 10); a.day += (day - a.day) * (snap ? 1 : Math.min(1, dt * 5)); a.occ = clamp(1.02 + p[2] * .13, .55, 1);
  }

  // rain has started: drop heavy loads and run for the nest
  shelter() { this.ground = this.ground || []; for (const a of this.ants) if (a.loc.s && !a.manual && !a.dead) { if (a.carry?.k === 'leaf' && R() < .65) { this.ground.push({ x: a.p[0], y: a.p[1], z: a.p[2], kind: a.carry.kind, r: a.carry.r, seed: a.carry.seed, ang: R() * 6.28, brown: a.carry.brown, life: rr(60, 240) }); a.carry = null; } a.rider = false; if (a.sx > 46) a.sx = 46; const c = a.carry; this.home(a, 1.75); if (c?.k === 'leaf') { const g = pick(near); this.toCh(a, g.c.i, true); a.q.push({ k: 'do', f: () => { a.carry = null; this.stats.leaves++; } }); } else if (c) a.q.push({ k: 'do', f: () => a.carry = null }); } }
  describe(a) {
    const c = a.carry, s = a.cur?.k, out = a.loc.s; let d;
    if (a.dead) d = 'Dead. Someone will carry it to the refuse pile.'; else if (a.queen) d = 'Mother of everyone here. She can live more than ten years.';
    else if (a.job === 'army') d = 'Nomamyrmex, a raider that hunts leafcutter brood.';
    else if (c?.k === 'leaf') d = ['Carrying a leaf piece', 'Carrying a flower piece', 'Carrying a bit of fruit', 'Carrying a petal'][c.kind] + (a.rider ? ', with a small guard riding on top' : '') + (out ? '.' : '. It will feed the fungus, not the ants.');
    else if (c?.k === 'waste') d = 'Taking spent fungus to the refuse pile outside.'; else if (c?.k === 'soil') d = 'Hauling a pellet of soil out of the new tunnel.'; else if (c?.k === 'brood') d = 'Moving one of the brood.'; else if (c?.k === 'clod') d = 'Clearing the cave-in.'; else if (c?.k === 'corpse') d = 'Carrying a dead nestmate to the refuse pile.'; else if (c?.k === 'fungus') d = 'Planting a tuft of fungus in a new spot.';
    else d = { forage: a.trip ? (s === 'w' ? 'Cutting.' : 'Following the scent trail out.') : 'Waiting for the trail to pick up.', garden: 'Cleaning and tending the fungus garden.', nurse: 'Looking after the brood.', waste: 'Looking for spent fungus to remove.', dig: 'Heading to the dig.', guard: a.fight ? 'Fighting off raiders.' : 'Standing watch.', rest: 'Resting. At any moment, a lot of the colony is.', scout: 'Searching for new food.', court: 'Feeding and grooming the queen.' }[a.job] || '';
    return { title: JOBS[a.job] || 'Worker', text: d, size: Math.round(a.s * 10) };
  }
}
const green = () => { let s; do s = R(); while (s * 13.7 % 1 < .36); return s; }; // skip the yellowed leaves in the picture
const setMet = a => a.met = 1;
