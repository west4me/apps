// Making the cabin a home: the leaky roof, building, her journal and marks, and camping out. Added to the Camp class in camp.js.
import { CABIN, cabinAt } from './world.js?v=10';
import { U, now } from './gfx.js?v=10';
import { buildHome, buildStake, buildTarp, PROJECTS, HOLES, DOCK, TARP, roofY } from './build.js?v=10';
import { SIGNS, MARKS, FIRST, sign } from './aunt.js?v=10';
const clamp = (x, a, b) => Math.min(b, Math.max(a, x)), sm = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); }, R = Math.random, rr = (a, b) => a + R() * (b - a), el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x !== undefined) e.textContent = x; return e; };
const CS = Math.cos(CABIN.yaw), SN = Math.sin(CABIN.yaw), out = (u, w) => [CABIN.x + u * CS + w * SN, CABIN.z - u * SN + w * CS], ladder = i => [HOLES[i][0], HOLES[i][1] < 0 ? -3.55 : 4.2];
const PATCH = 4;                                                                  // boards for one hole
export const freshHome = () => ({ boards: 0, roof: [0, 0, 0], built: {}, book: 0, signs: [], seen: [], tent: null, sticks: 0, scar: null });

export const HOME = {
  home(scene) { this.h = buildHome(this.o.mats); this.o.add(this.h); this.stake = buildStake(this.o.mats); this.tarp = buildTarp(this.o.mats); scene.add(this.stake, this.tarp, this.tarp.hearth, this.tarp.ash); this.placed = {}; this.tentK = 1; },
  done(k) { return (this.s.built[k] || 0) >= PROJECTS[k][1]; },
  get holes() { return this.on ? this.s.roof.filter(q => !q).length : 0; },
  // where a fire is, in the world
  at(k) { if (k === 'tarp') { const t = this.s.tent; return t ? [...this.tentAt(0, TARP.fire), t.fy] : [1e7, 1e7, 0]; } const q = k === 'stove' ? [2, -1.35] : [-3.7, 6.2]; return [...out(...q), CABIN.y]; },
  tentAt(u, w) { const t = this.s.tent, c = Math.cos(t.yaw), s = Math.sin(t.yaw); return [t.x + u * c + w * s, t.z - u * s + w * c]; },
  tentIn(x, z) { const t = this.s.tent; if (!t || Math.abs(x - t.x) > 4 || Math.abs(z - t.z) > 4) return false; const a = x - t.x, b = z - t.z, c = Math.cos(t.yaw), s = Math.sin(t.yaw), u = a * c - b * s, w = a * s + b * c; return Math.abs(u) < TARP.half && w > TARP.back && w < TARP.front + .25; },
  // walking out over the water
  onDock(x, z) { const n = this.s.built.dock; if (!n) return false; const [u, w] = cabinAt(x, z); return Math.abs(u - DOCK.u) < DOCK.half + .1 && w > DOCK.a + 3 && w < DOCK.a + (DOCK.b - DOCK.a) * n / PROJECTS.dock[1] + .3; },
  deck(x, z, g) { g = this.floor2(x, z, g); const n = this.on && this.s.built.dock; if (!n || Math.abs(x - CABIN.x) > 30 || Math.abs(z - CABIN.z) > 30) return g; const [u, w] = cabinAt(x, z), y = CABIN.y + DOCK.y; if (Math.abs(u - DOCK.u) > DOCK.half + .05 || w < DOCK.a || w > DOCK.a + (DOCK.b - DOCK.a) * n / PROJECTS.dock[1] || g.y > y) return g; g.y = y; g.depth = 0; g.planks = 1; return g; },
  fend(c) { const n = this.on && this.s.built.dock; if (!n || !c.out) return; const [u, w] = cabinAt(c.x, c.z), e = u - DOCK.u, W = DOCK.half + .75, end = DOCK.a + (DOCK.b - DOCK.a) * n / PROJECTS.dock[1] + .6; if (Math.abs(e) > W || w < DOCK.a - 2 || w > end) return; if (end - w < W - Math.abs(e)) [c.x, c.z] = out(u, end); else [c.x, c.z] = out(DOCK.u + Math.sign(e || 1) * W, w); c.v *= .9; },
  nearMark(sign, r) { const p = this.c.p; return MARKS.some(m => m.sign === sign && this.s.seen.includes(m.id) && Math.hypot(m.x - p.x, m.z - p.z) < r); },
  // what a project still needs, or nothing if you can work on it now
  lack(k) { const [, n, lv] = PROJECTS[k], s = this.s; if (this.lv('build') < lv) return `Needs Building level ${lv}`; if (k !== 'rack' && this.holes && k !== 'shed') return 'Fix the roof first'; if (!s.boards) return 'Needs boards. Split some at the chopping block.'; return ''; },
  spot(k) { return PROJECTS[k][3]; },
  // ---------- what you can do, added to the list in camp.js
  homeActs(L) {
    const s = this.s, c = this.c, p = c.p, [u, w] = cabinAt(p.x, p.z), near = (a, b, r) => Math.hypot(u - a, w - b) < r, home = Math.hypot(u, w) < 40;
    if (home) {
      if (this.indoors && near(1.4, .95, 1.15)) L.push({ t: s.book ? 'Read her journal' : 'Open the old journal', fn: () => this.read() });
      if (near(4.6, 3.6, 1.75) && s.rounds) L.push({ t: 'Split boards', fn: () => this.rive() });
      if (!this.indoors) for (let i = 0; i < 3; i++) if (!s.roof[i] && near(...ladder(i), 1.7)) { if (s.boards >= PATCH) L.push({ t: 'Climb up and patch the roof', fn: () => this.patchRoof(i) }); else this.hint(`A patch takes ${PATCH} boards. You have ${s.boards}. Split some at the chopping block.`); break; }
      for (const k in PROJECTS) { if (this.done(k) || !near(...this.spot(k), 1.5) || (k === 'rack') !== this.indoors) continue; const no = this.lack(k), P = PROJECTS[k], n = s.built[k] || 0; if (no) { if (near(...this.spot(k), 1.1) && !L.length) this.hint(`${P[0]}: ${no[0].toLowerCase() + no.slice(1)}`); } else L.push({ t: `${n ? 'Work on' : 'Start'} the ${P[0].toLowerCase()} (${n}/${P[1]})`, fn: () => this.build(k) }); }
      if (this.done('bench') && near(1.95, 3, 1)) L.push({ t: 'Sit a while', fn: () => this.sit() });
    }
    const m = this.mk; if (m && this.mkd < 2.4 && !s.seen.includes(m.id)) L.unshift({ t: 'Read her stake', fn: () => this.solve(m) });
    if (s.tent) {
      const d = Math.hypot(p.x - s.tent.x, p.z - s.tent.z); if (d < 3.2) { const late = this.late; if (late || s.rest < 45) L.push({ t: late ? 'Sleep under the tarp' : 'Take a nap', fn: () => this.sleep(late, 'tarp') }); }
      if (d < 45 && s.sticks < 10 && L.length < 3 && this.W.canopy(p.x, p.z) > 4 && !this.tentIn(p.x, p.z)) L.push({ t: `Gather dead branches (${s.sticks})`, fn: () => this.gather() }); if (d < 3.2) L.push({ t: 'Pack up camp', fn: () => this.strike() });
    } else if (!home && !this.under && L.length < 2 && c.v < .6 && (c.hour > 17 || c.hour < 5 || now.w > .5 || s.rest < 45 || s.warm < 40)) L.push({ t: 'Set up the tarp', fn: () => this.pitch() });
    return L;
  },
  dust(x, y, z, n, k = 1) { for (let i = 0; i < n; i++) this.fx.puff(x + rr(-.1, .1), y, z + rr(-.1, .1), rr(-.9, .9) * k, rr(.4, 1.6) * k, rr(-.9, .9) * k, rr(.007, .013), .9, 1, .55); },
  // ---------- boards: lift the maul, drive the froe through, lever the board off
  rive() {
    const s = this.s, [x, z] = out(4.6, 3.6), y = CABIN.y, lv = this.lv('build'), p = this.c.p, a = Math.atan2(p.x - x, p.z - z); p.x = x + Math.sin(a) * 1.2; p.z = z + Math.cos(a) * 1.2; this.aim(x, y + .72, z); this.stand.visible = true; this.stand.position.set(x, y + .67, z);
    const knock = i => () => { this.fx.hit(420 - i * 60, .9, .13); this.fx.hit(1500, .3, .05, 'bandpass'); this.k.pitch = -.018; this.stand.position.y -= .006; this.dust(x, y + .88, z, 4, .7); };
    this.play('froe', 3.4, { at: [[.7, knock(0)], [1.35, knock(1)], [2, knock(2)], [2.5, () => { this.fx.hit(900, .7, .3, 'bandpass'); this.fx.hit(240, .6, .2); this.stand.visible = false; s.rounds--; const n = 4 + (R() < lv * .02 ? 1 : 0); s.boards += n; s.split++; s.kindling++; this.gain('build', 5 + n); this.dust(x, y + .8, z, 9); this.toss(x, y + .68, z); this.stack(); this.c.tip(`${n} cedar boards. You have ${s.boards}.`, 2.5); }]] });
  },
  toss(x, y, z) { const a = this.c.p.yaw; this.bits.forEach((b, i) => { const e = i ? 1 : -1; Object.assign(b, { x, y, z, vx: Math.cos(a) * e * 1.2, vy: 1, vz: -Math.sin(a) * e * 1.2, r: 0, w: e * -5, yaw: a + (i ? 0 : Math.PI), life: 2.2 }); }); },
  // ---------- hammering: raise, drive, let it settle
  nail(d, first, n, x, y, z, more, end, climb) { this.aim(x, y, z); const at = []; for (let i = 0; i < n; i++) at.push([first + i * .62, () => { this.fx.hit(1250 + rr(-120, 120), .8, .07, 'bandpass'); this.fx.hit(300, .6, .12); this.k.pitch = -.016; this.dust(x, y + .05, z, 4, .6); more(i + 1); }]); this.play('hammer', d, { at, end, first, hits: n, climb }); if (climb) this.aim(x - climb[0], y - climb[1], z - climb[2]); },
  patchRoof(i) {
    const s = this.s, [hx, hz] = HOLES[i], [x, z] = out(hx, hz), y = CABIN.y + roofY(hz) + .1, q = this.h.holes[i], e = hz < 0 ? 1 : -1, [ax, az] = out(0, e * .75), last = this.holes === 1; const [lx, lz] = out(...ladder(i)); this.c.p.x = lx; this.c.p.z = lz; this.fx.hit(500, .3, .1);
    this.nail(5.6, 1.7, 4, x, y, z, n => { q.fix.show(n); this.fixing = i; }, () => { s.roof[i] = 1; s.boards -= PATCH; this.fixing = undefined; this.gain('build', 32); this.stack(); if (last) { this.fx.chime(); this.card('The roof is sound', 'No more drips. You hang her old lantern on the porch, and it looks like somebody lives here.', [['Good']]); } else this.c.tip(this.holes === 1 ? 'One more hole to go.' : 'Two more holes to go.', 3.5); }, [ax - CABIN.x, 1.55, az - CABIN.z]);
    for (const t of [.25, .5, .75]) this.job.at.push([t, () => this.fx.hit(330, .4, .08)]); this.job.at.sort((a, b) => a[0] - b[0]);
  },
  build(k) {
    const s = this.s, P = PROJECTS[k], from = s.built[k] || 0, use = Math.min(4, P[1] - from, s.boards), m = this.h.parts[k], first = !from, box = m.geometry.boundingBox || (m.geometry.computeBoundingBox(), m.geometry.boundingBox); let u, w, y;
    if (k === 'dock') { u = DOCK.u; w = DOCK.a + (DOCK.b - DOCK.a) * (from + use * .6) / P[1]; y = DOCK.y; } else { const f = (from + use * .5) / P[1]; u = (box.min.x + box.max.x) / 2; w = box.min.z + (box.max.z - box.min.z) * (.25 + .5 * f); y = clamp(box.min.y + (box.max.y - box.min.y) * (.35 + .6 * f), .3, 1.7); } const [x, z] = out(u, w);
    if (first) this.h.pegs[k].visible = false; this.nail(1 + use * .62 + .9, .85, use, x, CABIN.y + y, z, n => { s.built[k] = from + n; s.boards--; m.show(from + n); this.stack(); }, () => {
      this.gain('build', use * 8); if (this.done(k)) { this.fx.chime(); const [a, b] = out(u, w); for (let i = 0; i < 26; i++) this.dust(a + rr(-1, 1), CABIN.y + y, b + rr(-1, 1), 1); if (k === 'dock') for (let i = 0; i < 3; i++) { const [q, r] = out(DOCK.u + rr(-1, 1), DOCK.b - i * 1.5); this.fx.ring(q, 104.98, r, 3, 3); } this.card(`${P[0]} finished`, P[4], [['Good']]); } else this.c.tip(s.boards ? `${P[1] - from - use} boards to go.` : `Out of boards. It needs ${P[1] - from - use} more.`, 3); });
  },
  sit() { const c = this.c, [x, z] = out(1.91, 2.86), [ax, az] = out(0, -.42), [lx, lz] = out(1, 40); c.p.x = x; c.p.z = z; this.aim(lx, CABIN.y - 1, lz); const up = { t: 'Stand up', fn: () => { const j = this.job; if (j.t < j.d - .7) j.t = j.d - .7; } }; this.fx.hit(260, .3, .2); this.play('sit', 14, { climb: [ax - CABIN.x, -.62, az - CABIN.z], acts: [up], tick: dt => { c.time((c.hour + dt * .045) % 24); this.s.rest = Math.min(100, this.s.rest + dt * .9); } }); },
  // ---------- her journal and her marks
  read() { const s = this.s; this.fx.hit(2400, .2, .3, 'bandpass'); if (s.book) return this.journal('notes'); s.book = 1; this.gain('way', 10); this.card(FIRST[0], `“${FIRST[1]}”`, [['Look at her map', () => this.c.map()], ['Close it']]); },
  solve(m) {
    const s = this.s; this.aim(m.sx, m.sy + 1.15, m.sz); this.play('hand', 1.7, { at: [[.75, () => this.fx.hit(700, .25, .12, 'bandpass')]], end: () => {
      const S = SIGNS[m.sign], isNew = !s.signs.includes(m.sign); s.seen.push(m.id); s.book = 1; if (isNew) s.signs.push(m.sign); this.gain('way', (isNew ? 60 : 35) * (m.sign === 'peak' ? 2 : 1)); this.fx.chime(); for (let i = 0; i < 14; i++) this.fx.puff(m.sx + rr(-.3, .3), m.sy + rr(.1, .4), m.sz + rr(-.3, .3), rr(-.5, .5), rr(.2, .8), rr(-.5, .5), .012, .5, 1, .8);
      const note = () => this.card(m.title, `“${m.note}”`, [['Keep going']]); if (isNew) this.card(`${S[1]}: ${S[0].toLowerCase()}`, `${S[2]} ${S[3]}`, [['Read what she wrote', note]]); else note();
    } });
  },
  // the nearest stake stands in the world; dry ground is found for it once the land is there
  findMark() {
    const s = this.s, p = this.c.p; let b = null, d = 1e9; for (const m of MARKS) { const e = Math.hypot(m.x - p.x, m.z - p.z); if (e < d) { d = e; b = m; } } if (d > 220 || !this.W.ready(b.x, b.z)) { this.mk = null; this.stake.visible = false; return; }
    if (b.sx === undefined) { for (let r = 0; r < 26 && b.sx === undefined; r += 1.5) for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283, x = b.x + Math.sin(a) * r, z = b.z + Math.cos(a) * r, g = this.W.stand(x, z); if (g.depth > 0 || g.rd < 3 || g.wd < 1.2 || g.sd < 1.2 || (d < 28 && this.fx.solid().some(q => Math.hypot(q[0] - x, q[1] - z) < q[2] + .55))) continue; if (d >= 28) break; b.sx = x; b.sz = z; b.sy = g.y; break; } if (b.sx === undefined) { this.mk = null; this.stake.visible = false; return; } }
    this.mk = b; this.stake.wear(b.sign); this.stake.visible = true; if (this.told2 !== b.id && s.book && !s.seen.includes(b.id)) { this.told2 = b.id; this.c.tip('One of her marks should be right around here. Look for a cedar stake with red cloth.', 6); }
  },
  // ---------- camping out
  flat(x, z) { const g = this.W.stand(x, z), y = g.y; if (g.depth > 0 || g.rd < 2.5 || g.sd < 2 || g.wd < 2) return null; let lo = y, hi = y; for (const [a, b] of [[1.7, 0], [-1.7, 0], [0, 1.7], [0, -1.7]]) { const h = this.W.stand(x + a, z + b).y; lo = Math.min(lo, h); hi = Math.max(hi, h); } return hi - lo < 1 ? y : null; },
  pitch() {
    const s = this.s, c = this.c, p = c.p; let b = null; if (s.tent) return c.tip('Your tarp is still up at your last camp. It’s marked on the map.', 4); if (Math.hypot(p.x - CABIN.x, p.z - CABIN.z) < 40) return c.tip('You have a roof right here. Save the tarp for farther out.', 4); if (c.mode !== 'walk') return c.tip('Get out and find some level ground first.', 3);
    const S = this.fx.solid(); for (let d = 2.6; d < 9 && !b; d += 1.1) for (const a of [0, .5, -.5, 1, -1, 1.7, -1.7]) { const f = p.yaw + a, x = p.x - Math.sin(f) * d, z = p.z - Math.cos(f) * d, y = this.flat(x, z); if (y === null || S.some(q => Math.hypot(q[0] - x, q[1] - z) < q[2] + 1.75)) continue; const [fx, fz] = [x + Math.sin(f) * TARP.fire, z + Math.cos(f) * TARP.fire], fy = this.flat(fx, fz); if (fy === null || Math.abs(fy - y) > .6 || S.some(q => Math.hypot(q[0] - fx, q[1] - fz) < q[2] + .6 || [.35, .7].some(k => Math.hypot(q[0] - p.x - (x - p.x) * k, q[1] - p.z - (z - p.z) * k) < q[2] + .2)) || this.mk && Math.hypot(this.mk.sx - x, this.mk.sz - z) < 3.6) continue; b = { x, z, y, yaw: f, fy, day: s.day }; break; }
    if (!b) return c.tip('It’s too steep, wet or crowded here. Try a few steps over.', 3.5); this.aim(b.x, b.y + .8, b.z); this.tentK = 0; s.tent = null; const flap = v => () => { this.fx.hit(700, v, .3, 'bandpass'); this.fx.hit(260, v * .8, .25); };
    this.play('hand', 3.4, { at: [[.3, flap(.25)], [.9, () => { s.tent = b; s.scar = null; flap(.7)(); this.tentT = 0; for (let i = 0; i < 12; i++) { const a = R() * 6.283; this.fx.puff(b.x + Math.sin(a) * 1.3, b.y + .1, b.z + Math.cos(a) * 1.3, Math.sin(a) * .8, .3, Math.cos(a) * .8, .05, .16, .2, 1); } }], [1.7, () => this.fx.hit(1500, .35, .08, 'bandpass')], [2.2, () => this.fx.hit(1500, .35, .08, 'bandpass')]], end: () => { this.gain('build', 14); this.gain('way', 8); c.save(); c.tip('Camp’s up. Gather dead branches from under the trees for a fire.', 5); } });
  },
  strike() { const s = this.s, c = this.c; this.aim(s.tent.x, s.tent.y + .7, s.tent.z); this.play('hand', 2.2, { at: [[.4, () => this.fx.hit(600, .5, .35, 'bandpass')], [1.1, () => { const F = s.fires.tarp, [x, z, y] = this.at('tarp'); if (s.used.camp || F.h > .05 || F.lit) s.scar = [x, y, z]; if (F.lit) for (let i = 0; i < 10; i++) this.fx.puff(x, y + .1, z, rr(-.3, .3), rr(.4, 1), rr(-.3, .3), .1, .3, .7, 2); Object.assign(F, { fuel: 0, lit: 0, h: 0 }); s.tent = null; s.sticks = 0; this.fx.hit(300, .4, .3); }]], end: () => { c.save(); c.tip(s.scar ? 'Packed up. Only the ashes show you were here.' : 'Packed up, and you left no trace.', 3.5); } }); },
  gather() { const s = this.s, p = this.c.p, x = p.x - Math.sin(p.yaw), z = p.z - Math.cos(p.yaw); this.aim(x, p.y + .5, z); this.play('hand', 1.9, { at: [[.6, () => this.fx.hit(2100, .4, .06, 'bandpass')], [.95, () => { this.fx.hit(1700, .6, .08, 'bandpass'); this.dust(x, p.y + .6, z, 5, .6); }], [1.3, () => { s.sticks += 2 + (R() < this.lv('wood') * .02 ? 1 : 0); this.gain('wood', 5); }]] }); },
  // wood for a fire: split firewood at the cabin, dead branches at a camp
  fuel(k) { return k === 'tarp' ? this.s.sticks : this.s.splits; },
  burn(k, n) { if (k === 'tarp') this.s.sticks -= n; else this.s.splits -= n; },
  // lie flat on sloping ground
  lay(o, x, z) { const org = this.c.org; if (o.at !== x + z) { if (!this.W.ready(x, z)) return void (o.visible = false); const y = (a, b) => this.W.stand(x + a, z + b).y, X = (y(.6, 0) - y(-.6, 0)) / 1.2, Z = (y(0, .6) - y(0, -.6)) / 1.2; o.quaternion.setFromUnitVectors(o.up, o.position.set(-X, 1, -Z).normalize().clone()); o.at = x + z; o.gy = Math.max(y(0, 0), (y(.6, 0) + y(-.6, 0)) / 2) + .035; } o.position.set(x - org.x, o.gy, z - org.z); },
  // ---------- every frame
  homeDraw(dt, d) {
    const s = this.s, h = this.h, c = this.c, org = c.org, rain = now.w > .5, day = c.day ?? 1, T = this.tarp; if ((this.mt = (this.mt || 0) - dt) < 0) { this.mt = .5; if (this.on) this.findMark(); else { this.mk = null; this.stake.visible = false; } } const m = this.mk; if (m) { this.mkd = Math.hypot(m.sx - c.p.x, m.sz - c.p.z); this.stake.position.set(m.sx - org.x, m.sy, m.sz - org.z); this.stake.rotation.y = m.ry ??= Math.atan2(c.p.x - m.sx, c.p.z - m.sz); }
    const t = this.on && s.tent; T.visible = T.hearth.visible = !!t && Math.hypot(t.x - c.p.x, t.z - c.p.z) < 500; T.ash.visible = !!(this.on && s.scar) || T.visible && !!s.used.camp; if (T.visible) { this.tentT = (this.tentT ?? 9) + dt; const q = this.tentT, k = q > 2.5 ? 1 : sm(0, .55, q) + .2 * Math.exp(-q * 2.6) * Math.sin(q * 9); T.position.set(t.x - org.x, t.y, t.z - org.z); T.rotation.y = t.yaw; T.cloth.scale.set(.4 + .6 * sm(0, .45, q), Math.max(.06, k), .3 + .7 * sm(0, .5, q)); T.gear.visible = q > .5; const [x, z] = this.at('tarp'); T.hearth.position.set(x - org.x, t.fy, z - org.z); const G = s.fires.tarp.h; T.flame.visible = G > .02; T.flame.mat.uniforms.a.value = G * (.8 + (this.flare || 0) * .5); if (G > .1) { if (R() < dt * 6) this.fx.puff(x, t.fy + .8, z, rr(-.15, .15) + .35, .75, rr(-.1, .1), .13, .16 * G, .62, 5); if (Math.hypot(x - c.p.x, z - c.p.z) < 12 && R() < dt * 5) this.fx.hit(rr(1500, 4200), rr(.03, .13), rr(.02, .06), 'bandpass', 'white'); } this.lay(T.ash, x, z); U.uFlat.value.set(t.x - org.x, t.z - org.z, 3.4); } else { U.uFlat.value.z = 0; if (T.ash.visible) this.lay(T.ash, s.scar[0], s.scar[2]); }
    if (T.visible && Math.hypot(t.x - c.p.x, t.z - c.p.z) < 40) { U.uCab.value.set(T.position.x, T.position.z, Math.cos(t.yaw), Math.sin(t.yaw)); U.uRoof.value.set(TARP.half, TARP.back, TARP.front + .15); } else U.uRoof.value.set(3.2, -2.75, 3.4);
    if (d > 300) return; let next = -1; const up = this.on; h.holes.forEach((q, i) => { const open = !up || !s.roof[i]; q.visible = open; if (this.fixing !== i) q.fix.show(open ? 0 : 4); q.under.show(open ? 0 : 1); if (!open) return; if (next < 0) next = i; const l = (rain ? .55 : .9) * day + .012; q.sky.material.color.setRGB(l * .85, l * .95, l); q.ray.material.uniforms.a.value = day * (rain ? .05 : .11); q.wet = clamp((q.wet || 0) + dt * (rain ? .12 : -.02), 0, 1); q.pool.material.opacity = q.wet * .6; q.pool.scale.setScalar(.4 + .6 * q.wet);
      if (rain && d < 14 && R() < dt * 3) { const [x, z] = out(...HOLES[i]); this.fx.puff(x + rr(-.05, .05), CABIN.y + roofY(HOLES[i][1]) - .2, z + rr(-.05, .05), 0, 0, 0, .011, .8, 1, .62); if (this.indoors) setTimeout(() => this.fx.hit(rr(1700, 2600), .13, .05, 'bandpass'), 620); } });
    if (this.fixing !== undefined) next = this.fixing; const L = h.ladder; if (next >= 0) { const [x, w] = ladder(next), e = w < 0 ? 1 : -1; L.position.set(x, 0, w - e * .1); L.rotation.set(e * .24, 0, 0); } else { L.position.set(-3.05, .06, 1.6); L.rotation.set(-Math.PI / 2, 0, 0); }
    const solid = up && next < 0, dark = 1 - clamp(day * 1.6, 0, 1), g = solid ? dark * (.93 + .07 * Math.sin(this.t * 9)) : 0; h.lantern.visible = solid; h.glow.material.color.setRGB(1.5 * g + .05, .75 * g + .045, .22 * g + .03); this.lantern = g;
    for (const k in h.parts) { if (this.job?.k !== 'hammer') h.parts[k].show(up ? s.built[k] || 0 : 0); if (h.pegs[k]) h.pegs[k].visible = up && !s.built[k] && !this.lack(k).startsWith('Needs Building') && this.lack(k) !== 'Fix the roof first'; }
  },
  // ---------- journal pages
  buildPage(L) {
    const s = this.s, row = (t, d) => { const e = el('div', 'item'), x = el('div'); x.append(el('b', '', t), el('span', '', d)); e.append(x); L.push(e); }; L.push(el('p', '', `You have ${s.boards} board${s.boards === 1 ? '' : 's'}. Split them from rounds at the chopping block.`)); const n = this.holes; row(n ? `Patch the roof (${3 - n} of 3)` : 'The roof is sound', n ? `${PATCH} boards a hole. Stand by the ladder. Until it’s fixed, rain drips in and soaks you while you sleep.` : 'Heavy rain can work a patch loose, so listen for drips.');
    for (const k in PROJECTS) { const P = PROJECTS[k], b = s.built[k] || 0, no = this.lack(k); row(P[0] + (this.done(k) ? ', finished' : b ? ` (${b} of ${P[1]} boards)` : ` (${P[1]} boards)`), P[4] + (this.done(k) ? '' : (no ? ' ' + no.replace(/\.$/, '') + '.' : k === 'rack' ? '' : ' Look for the four pegs.'))); }
  },
  notesPage(L) {
    const s = this.s; if (!s.book) { L.push(el('p', '', 'There’s an old journal on the table in the cabin. You haven’t opened it yet.')); return; } const pic = k => { const c = el('canvas'); c.width = c.height = 72; c.className = 'sign'; sign(c.getContext('2d'), k, 36, 36, 24, '#f2c14e', 6); return c; };
    for (const k in SIGNS) { const S = SIGNS[k], know = s.signs.includes(k), all = MARKS.filter(m => m.sign === k), got = all.filter(m => s.seen.includes(m.id)), e = el('div', 'note'), x = el('div'); x.append(el('b', '', know ? S[0] : S[1]), el('span', '', know ? `Found ${got.length} of ${all.length}. ${S[3]}` : `${all.length} on her map. Go and see what’s there.`)); for (const m of got) x.append(el('p', '', `“${m.note}”`)); e.append(pic(k), x); L.push(e); } L.push(el('p', '', `“${FIRST[1]}”`));
  },
  // what the island map should draw
  marks() { const s = this.s; if (!this.on) return this.placeMarks().filter(m => m.pin === '#f3f1e8'); const a = s.book ? MARKS.map(m => { const know = s.signs.includes(m.sign), seen = s.seen.includes(m.id); return { x: m.x, z: m.z, sign: m.sign, know, seen, name: seen ? m.title : know ? SIGNS[m.sign][0] : `${SIGNS[m.sign][1]}. You don’t know what it means yet.` }; }) : []; if (s.tent) a.push({ x: s.tent.x, z: s.tent.z, tent: 1, name: 'Your camp' }); return a.concat(this.winterMarks(), this.placeMarks()); }
};
