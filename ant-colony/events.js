// The occasional happenings. Each has a build-up, the moment itself, and an aftermath.
import * as W from './world.js?v=1';
import { random as R, pick, rr } from './colony.js?v=1';
import { norm } from './scene.js?v=1';
const { G, ENT, CH, clamp } = W;
export class Events {
  constructor(col, sc, say) { Object.assign(this, { col, sc, say, on: null, parts: [], t: 0, next: rr(35, 60), last: [], dim: 0, shake: 0, clods: [], petals: [], swarm: null }); }
  choices() { const c = this.col, day = c.light > .25, dry = c.rain < .2; return [['collapse', 3], ['sick', 2.4], ['egg', 3], ['funeral', 3], ...(dry ? [['bloom', day ? 4 : 1.5], ['raid', 1.3]] : []), ...(dry && day ? [['phorids', 2.6]] : [])]; }
  step(dt, cam) {
    this.t += dt; this.cam = cam; this.dim = Math.max(0, this.dim - dt * .12); this.shake = Math.max(0, this.shake - dt * 1.4);
    for (let i = this.parts.length; i--;) { const p = this.parts[i]; p.vy -= 26 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.life -= dt; if (p.y < p.floor) { p.y = p.floor; p.vy *= -.25; p.vx *= .5; p.vz *= .5; } if (p.life <= 0) this.parts.splice(i, 1); }
    if (this.on) { this.on.t += dt; if (this.on.run(dt, this.on.t) === true) this.end(); return; }
    if ((this.next -= dt) <= 0) this.start();
  }
  end() { this.on = null; this.next = rr(70, 190); }
  start(name) {
    if (this.on) return; if (!name) { const l = this.choices().filter(c => !this.last.includes(c[0])); let r = R() * l.reduce((s, c) => s + c[1], 0); name = l.find(c => (r -= c[1]) <= 0)?.[0] || l[0][0]; }
    this.last = [name, ...this.last].slice(0, 3); this.on = { name, t: 0, ...this[name]() };
  }
  spray(x, y, z, n, v, floor, col) { for (let i = 0; i < n; i++) { const a = R() * 6.28, s = R() * v; this.parts.push({ x, y, z, vx: Math.cos(a) * s, vy: Math.abs(Math.sin(a)) * s, vz: (R() - .5) * s, r: rr(.02, .06), floor: floor + R() * .05, life: rr(1, 3.5), seed: R(), col }); } }

  // A blossom drops from the canopy
  bloom() {
    const c = this.col, x = clamp(this.cam.x + rr(-3, 5), 3.5, 30), z = W.trailZ(x) + .2, hue = 3, gy = G(x, z); const b = { x, z, y: 24, down: false, taken: 0, n: 5 }; let sh = 0, vy = 0, hit = 0;
    this.petals = Array.from({ length: 5 }, (_, i) => ({ a: i / 5 * 6.28, seed: R(), r: rr(.62, .76) })); c.bloom = b; let spin = 0;
    return { at: [x, gy + 1], run: (dt, t) => {
      if (t < 2.2) { b.y = 24; sh += dt; if (sh > .35) { sh = 0; this.parts.push({ x: x + rr(-1.5, 1.5), y: 17, z, vx: 0, vy: -4, vz: 0, r: .05, floor: gy, life: 2.5, seed: R(), col: [.7, .3, .35] }); } return; }
      if (!b.down) { vy -= 14 * dt; vy = Math.max(vy, -11); b.y += vy * dt; spin += dt * 4; b.ox = Math.sin(t * 5) * .5; if (b.y <= .25) { b.y = .25; b.down = true; hit = t; this.shake = .25; this.spray(x, gy + .1, z, 26, 6, gy, [.15, .07, .035]); this.sc.puffs.add(x, gy + .5, z + .6, 2.6, .5, 1); this.scare(x, z, 3.2); this.say('A blossom just dropped onto the trail. Foragers are cutting it up.', this.on.at); } b.spin = spin; return; }
      b.ox = 0; b.y = .25 + .35 * Math.exp(-(t - hit) * 4) * Math.abs(Math.sin((t - hit) * 9)); if (t - hit > 4) c.scent.bloom = Math.max(c.scent.bloom, .9);
      const left = clamp(1 - b.taken / 34, 0, 1); this.petals.length = Math.min(this.petals.length, Math.ceil(left * 5)); if (this.petals.length) this.petals[this.petals.length - 1].k = .45 + .55 * (left * 5 % 1 || 1);
      if (!this.petals.length || t > 260) { c.bloom = null; this.petals = []; c.scent.bloom = 0; return true; }
    } };
  }
  scare(x, z, r) { for (const a of this.col.ants) if (a.loc.s && Math.hypot(a.p[0] - x, a.p[2] - z) < r) { a.pause = 0; a.sx += Math.sign(a.p[0] - x || 1) * .5; a.sz = Math.min(-.3, a.sz + Math.sign(a.p[2] - z || 1) * .5); a.fast = 1.7; setTimeout(() => a.fast = 1, 3500); } }

  // A tunnel roof gives way
  collapse() {
    const c = this.col, E = W.EDGES.filter(e => e.dig == null && e.a[0] !== 'E' && e.L > 4), e = E.sort((a, b) => dd(a, this.cam) - dd(b, this.cam))[R() * 4 | 0], k = Math.floor(e.pts.length * rr(.4, .6)), p = e.pts[k], x = p[0], y = p[1], r = p[2]; let fell = 0, gang = []; const near = () => c.ants.filter(a => !a.dead && !a.queen && Math.hypot(a.p[0] - x, a.p[1] - y) < 3.4);
    return { at: [x, y], run: (dt, t) => {
      if (t < 3) { if (R() < dt * 16) this.parts.push({ x: x + rr(-.6, .6), y: y + r * .8, z: -rr(.1, .5), vx: 0, vy: 0, vz: 0, r: rr(.02, .05), floor: y - r * .85, life: 2, seed: R(), col: [.16, .075, .035] }); if (t > 1.6) near().forEach(a => a.pause = .2); return; }
      if (!fell) { fell = t; this.shake = .6; this.dim = 1; W.scar(x - .3, y + r * .8, .5); W.scar(x + .35, y + r * .7, .55); W.scar(x, y + r * 1.15, .38); this.sc.upload(); for (let i = 0; i < 26; i++) this.clods.push({ x: x + rr(-.85, .85), y: y + r * .9 + R() * .5, z: -rr(.02, .6), vy: -R(), r: rr(.1, .25), fl: y - r * .78 + R() * .75 * (1 - i / 40), seed: R(), by: null }); this.spray(x, y + r * .5, -.3, 44, 5, y - r * .8, [.16, .075, .035]); for (let i = 0; i < 4; i++) this.sc.puffs.add(x + rr(-1, 1), y + rr(-.3, .5), .5, rr(1.6, 3), .75); near().forEach(a => { a.pause = rr(.3, 1); a.fast = 1.6; }); this.say('Cave-in! A tunnel roof just came down. Diggers are on their way.', this.on.at);
        gang = c.ants.filter(a => ['dig', 'rest', 'waste'].includes(a.job) && !a.loc.s && !a.carry).sort((a, b) => Math.hypot(a.p[0] - x, a.p[1] - y) - Math.hypot(b.p[0] - x, b.p[1] - y)).slice(0, 12); }
      for (const q of this.clods) if (!q.by && q.y > q.fl) { q.vy -= 30 * dt; q.y = Math.max(q.fl, q.y + q.vy * dt); }
      for (const a of c.ants) a.slow = a.mode === 'E' && a.e === e && Math.abs(a.t / e.L - k / e.pts.length) < .22 && this.clods.length > 4 ? .3 : 1;
      if (t - fell > 2) for (const a of gang) if (!a.busy) { const free = this.clods.find(q => !q.by && !q.mine); if (!free) break; free.mine = a; a.busy = true; const to = pick([e.a, e.b]), n = W.NODES[to], ch = n.c != null ? n.c : 13; a.q.length = 0; a.cur = null; a.carry = null; a.fast = 1.5; a.q.push({ k: 'go', n: e.a }, { k: 'dig', d: { from: e.a, edge: e, prog: clamp(k / e.pts.length * .5 + rr(-.03, .03), .05, .48) } }, { k: 'w', s: rr(1, 2.5), f: 2 }, { k: 'do', f: () => { free.by = a; a.carry = { k: 'clod' }; } }, { k: 'undig', d: { from: e.a, edge: e } }); c.toCh(a, ch); a.q.push({ k: 'do', f: () => { this.clods.splice(this.clods.indexOf(free), 1); a.carry = null; a.busy = false; } }); }
      if (!this.clods.length || t > 200) { gang.forEach(a => { a.busy = false; if (a.carry?.k === 'clod') a.carry = null; }); this.clods = []; c.ants.forEach(a => a.slow = 1); return true; }
    } };
  }

  // A patch of garden turns bad and gets weeded out
  sick() {
    const c = this.col, g = W.GARDENS.filter(g => g.c.kind === 'garden').sort((a, b) => Math.hypot(a.c.x - this.cam.x, a.c.y - this.cam.y) - Math.hypot(b.c.x - this.cam.x, b.c.y - this.cam.y))[R() * 3 | 0]; g.sx = g.c.x + rr(-1, 1); g.sy = g.c.y + rr(-.5, .3); let told = 0, crew = null, hauled = 0;
    return { at: [g.sx, g.sy], run: (dt, t) => {
      if (t < 9) { g.sick = t / 9; return; } if (!told) { told = 1; this.say('A rival fungus is spreading in one of the gardens. Workers are tearing it out.', this.on.at); crew = c.ants.filter(a => ['garden', 'waste', 'rest'].includes(a.job) && !a.loc.s && !a.carry).sort((a, b) => Math.hypot(a.p[0] - g.sx, a.p[1] - g.sy) - Math.hypot(b.p[0] - g.sx, b.p[1] - g.sy)).slice(0, 15); }
      for (const a of crew) if (!a.busy && g.sick > .05) { a.busy = true; a.q.length = 0; a.cur = null; a.fast = 1.3; const q = R() * 6.28; a.q.push({ k: 'ch', c: g.c.i, x: g.sx + Math.cos(q) * rr(.2, .9), y: g.sy + Math.sin(q) * rr(.1, .5) }, { k: 'w', s: rr(3, 8), f: 2 }, { k: 'do', f: () => { g.sick = Math.max(0, g.sick - .045); hauled++; if (a.job === 'waste' || R() < .25) a.carry = { k: 'waste', r: .1, seed: R() }; } }); if (a.job === 'waste' && c.rain < .3) { a.ent = 'E3'; a.q.push({ k: 'su', x: W.DUMP.x + rr(-2, 2), z: W.DUMP.z + rr(-1, 2) }, { k: 'do', f: () => { c.onDrop(a, 'waste'); a.carry = null; } }, { k: 'in' }); } else { a.q.push({ k: 'ch', c: g.c.i, x: g.c.x + rr(-2, 2), y: g.c.y - 1 }, { k: 'do', f: () => a.carry = null }); } a.q.push({ k: 'do', f: () => a.busy = false }); }
      if (g.sick <= .05 || t > 190) { g.sick = 0; g.size = Math.max(.76, g.size - .04); crew.forEach(a => a.busy = false); return true; }
    } };
  }

  egg() {
    const c = this.col, q = c.queen; let n = 0, told = 0; return { at: [q.p[0], q.p[1]], run: (dt, t) => { q.gs = 1.62 + .05 * Math.sin(t * 3) * (t < 20 ? 1 : 0); if (t > 3 && !told) { told = 1; this.say('The queen is laying. Attendants are collecting the eggs.', [q.p[0], q.p[1]]); } if (t > 4 + n * 2.6 && n < 6) { n++; const x = q.p[0] - q.f[0] * 1.25 + rr(-.15, .15), y = q.p[1] - q.f[1] * 1.25 + rr(-.12, .12), b = { c: 2, x, y, type: 0, r: .055, a: R() * 6, seed: R(), by: null }; c.brood.push(b); const a = c.ants.filter(a => (a.job === 'court' || a.job === 'nurse' && a.home === 2) && !a.carry).sort((m, o) => Math.hypot(m.p[0] - x, m.p[1] - y) - Math.hypot(o.p[0] - x, o.p[1] - y))[0]; if (a) { a.q.length = 0; a.cur = null; a.look = null; const h = CH[2]; a.q.push({ k: 'ch', c: 2, x, y }, { k: 'w', s: 1.5, f: 1 }, { k: 'do', f: () => { b.by = a; a.carry = { k: 'brood', b }; } }, { k: 'ch', c: 2, x: h.x + 1.7 + rr(-.6, .6), y: h.y - .3 + rr(-.3, .3) }, { k: 'do', f: () => { b.by = null; b.x = a.cx; b.y = a.cy; a.carry = null; } }); } } if (t > 26) { q.gs = 1.62; while (c.brood.length > 80) { const i = c.brood.findIndex(b => !b.by); c.brood.splice(i, 1); } return true; } } };
  }

  funeral() {
    const c = this.col, v = c.ants.filter(a => ['rest', 'forage', 'garden'].includes(a.job) && a.loc.c != null && !a.carry && a.cur?.k === 'w').sort((a, b) => Math.hypot(a.p[0] - this.cam.x, a.p[1] - this.cam.y) - Math.hypot(b.p[0] - this.cam.x, b.p[1] - this.cam.y))[0]; if (!v) return { run: () => true }; let u = null; v.q.length = 0; v.cur = null; v.manual = true; v.trip = false;
    return { at: [v.p[0], v.p[1]], run: (dt, t) => {
      if (t < 4) { v.pause = 0; v.ant = 0; v.slow = 1; return; } if (!v.dead) { v.dead = 1; }
      if (t > 12 && !u) { u = c.ants.filter(a => ['waste', 'dig', 'rest'].includes(a.job) && !a.loc.s && !a.carry && a !== v).sort((a, b) => Math.hypot(a.p[0] - v.p[0], a.p[1] - v.p[1]) - Math.hypot(b.p[0] - v.p[0], b.p[1] - v.p[1]))[0]; this.say('A worker has died. An undertaker is taking the body to the refuse pile.', () => [u.p[0], u.p[1]]); u.old = u.job; u.job = 'bury'; u.q.length = 0; u.cur = null; u.ent = 'E3'; u.q.push({ k: 'ch', c: v.loc.c, x: v.cx, y: v.cy }, { k: 'w', s: 2, f: 1 }, { k: 'do', f: () => { v.by = u; u.carry = { k: 'corpse' }; } }, { k: 'su', x: W.DUMP.x + rr(-2, 2), z: W.DUMP.z + 1.5 }, { k: 'w', s: 1, f: 1 }, { k: 'do', f: () => { v.by = null; v.mode = 'S'; v.sx = u.sx; v.sz = u.sz; u.carry = null; u.job = u.old; v.done = 1; } }, { k: 'in' }); }
      if (u && !v.done && u.q.length === 0 && !u.cur) { u.job = u.old; u.carry = null; v.done = 1; }
      if (v.done || t > 260) { if (!v.gone) v.gone = t; if (t - v.gone > 25) { c.remove(v); const s = c.spawn(v.job, v.s, v.hs, pick([5, 14])); s.home = v.home; if (u) { u.job = u.old; } return true; } }
    } };
  }

  // Army ants probe the nest
  raid() {
    const c = this.col, side = R() < .5 ? -1 : 1, e = side < 0 ? ENT[2] : ENT[1], foes = [], N = 20; let sent = 0, told = 0, over = 0; const reset = a => { a.fight = null; a.look = null; a.manual = false; a.q.length = 0; a.cur = null; a.fast = 1; };
    return { at: [e.x + side * 3, G(e.x) + .5], run: (dt, t) => {
      if (foes.length < N && sent < t * 1.1 && !over) { sent++; const f = c.spawn('army', rr(.75, 1.15), 1.1, 0); f.tint = -1; f.manual = true; f.loc = { s: 1 }; f.mode = 'S'; f.sx = e.x + side * 26; f.sz = -2.2 + rr(-.7, .7); f.fast = 1.55; f.hp = rr(18, 38); f.off = [side * rr(2.4, 9), -rr(.4, 4.2)]; f.q.push({ k: 'su', x: e.x + f.off[0], z: f.off[1], free: true }); c.pose(f, 1e9); foes.push(f); }
      const lead = foes.some(f => Math.abs(f.sx - e.x) < 14); if (lead && !told) { told = t; this.say('Army ants! Raiders are closing in and soldiers are coming out to meet them.', this.on.at); for (const a of c.ants) if (a.loc.s && a.job !== 'guard' && a.job !== 'army' && !a.dead && Math.abs(a.sx - e.x) < 9 && !a.manual) { const k = a.carry; c.home(a, 1.8); a.carry = k; } }
      if (told && !over) for (const f of foes) { if (f.dead) continue;
        if (!f.foe) { const a = c.ants.filter(a => a.job === 'guard' && !a.fight && !a.dead)[0]; if (a && !f.cur) { f.foe = a; a.fight = f; a.manual = true; a.q.length = 0; a.cur = null; a.ent = e.n; a.fast = 1.9; a.q.push({ k: 'su', x: f.sx - side * .7, z: f.sz, free: true }); } }
        else { const a = f.foe; if (a.loc.s && !a.cur) { const d = Math.hypot(a.sx - f.sx, a.sz - f.sz); if (d > 1.25) a.q.push({ k: 'su', x: f.sx - side * .9, z: f.sz, free: true }); else { a.look = f; f.look = a; if (f.cur) { f.q.length = 0; f.cur = null; } const j = Math.sin(this.t * 9 + f.id) * .9 * dt; a.sx += j; f.sx += j * .9; a.phase += dt * 2; a.amp = f.amp = .8; a.ant = f.ant = 1; f.hp -= dt; if (!f.help && f.hp < 15) { f.help = c.ants.filter(h => ['scout', 'waste', 'rest', 'dig'].includes(h.job) && !h.manual && !h.carry && !h.dead && !h.busy).slice(0, 2); f.help.forEach((h, i) => { h.manual = true; h.q.length = 0; h.cur = null; h.ent = e.n; h.fast = 1.9; h.q.push({ k: 'su', x: f.sx + side * .3, z: f.sz + (i ? .35 : -.35), free: true }, { k: 'do', f: () => h.look = f }, { k: 'w', s: 30, f: 1 }); }); } if (f.hp <= 0) { f.dead = 1; f.look = null; reset(a); (f.help || []).forEach(reset); } } } } }
      const dead = foes.filter(f => f.dead).length; if (told && !over && (dead >= 9 || t > 130)) { over = t; this.say('The raid is over. The army ants are pulling back.', this.on.at); for (const f of foes) { if (f.foe) reset(f.foe); (f.help || []).forEach(reset); if (!f.dead) { f.look = null; f.q.length = 0; f.cur = null; f.fast = 1.7; f.q.push({ k: 'su', x: e.x + side * 48, z: -2.4, free: true }); } } }
      if (over && t - over > 4) for (const f of foes) if (f.dead && !f.by && !f.claimed) { const u = c.ants.find(a => ['waste', 'dig'].includes(a.job) && !a.carry && !a.manual && !a.busy && !a.dead && a.cur?.k === 'w'); if (!u) break; f.claimed = u; u.busy = true; u.q.length = 0; u.cur = null; u.ent = e.n; u.q.push({ k: 'su', x: f.sx, z: f.sz, free: true }, { k: 'w', s: 1, f: 1 }, { k: 'do', f: () => { f.by = u; u.carry = { k: 'corpse' }; } }, { k: 'su', x: W.DUMP.x + rr(-2, 2), z: W.DUMP.z + 1 }, { k: 'do', f: () => { u.carry = null; u.busy = false; c.remove(f); foes.splice(foes.indexOf(f), 1); } }, { k: 'in' }); }
      if (over) for (const f of [...foes]) if (!f.dead && !f.cur) { c.remove(f); foes.splice(foes.indexOf(f), 1); }
      if (over && (!foes.length || t - over > 170)) { foes.forEach(f => { if (f.claimed) { f.claimed.busy = false; f.claimed.carry = null; } c.remove(f); }); return true; }
    } };
  }
}
const dd = (e, c) => { const p = e.pts[e.pts.length >> 1]; return Math.hypot(p[0] - c.x, p[1] - c.y); };
// Parasitic flies hunt the leaf carriers
Events.prototype.phorids = function () {
  const c = this.col, x0 = clamp(this.cam.x + 4, 2, 30); this.swarm = Array.from({ length: 5 }, () => ({ x: x0 + rr(-8, 8), y: 14, z: -2, tx: 0, ty: 0, tz: 0, t: 0, f: 1, seed: R() })); c.flies = true; let told = 0;
  return { at: [x0, G(x0) + 1.5], run: (dt, t) => { const load = c.ants.filter(a => a.loc.s && a.carry?.k === 'leaf' && Math.abs(a.p[0] - x0) < 12); if (t > 3 && !told) { told = 1; this.say('Phorid flies are after the leaf carriers. Small guards ride the leaves to fend them off.', this.on.at); }
    for (const f of this.swarm) { if ((f.t -= dt) <= 0) { f.t = rr(.5, 1.6); const a = R() < .6 && pick(load); if (t > 60) { f.ty = 30; f.tx = f.x + rr(-9, 9); } else if (a) { f.tx = a.p[0] + a.f[0] * 1.2; f.ty = a.p[1] + rr(.7, 1.3); f.tz = a.p[2]; if (R() < .4) { a.pause = .35; } } else { f.tx = x0 + rr(-9, 9); f.ty = G(f.tx, -2) + rr(1, 2.6); f.tz = rr(-3, -.8); } } const k = Math.min(1, dt * 3.4); f.f = f.tx > f.x ? 1 : -1; f.x += (f.tx - f.x) * k + rr(-1, 1) * dt * 3; f.y += (f.ty - f.y) * k + rr(-1, 1) * dt * 3; f.z += (f.tz - f.z) * k; }
    if (t > 64) { this.swarm = null; c.flies = false; return true; } } };
};
