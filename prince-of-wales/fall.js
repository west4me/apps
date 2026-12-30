// Fall at the cabin: the calendar, storms, the smokehouse, deer season and the neighbor. Added to the Camp class in camp.js.
import * as THREE from './three.module.min.js';
import { CABIN, cabinAt } from './world.js?v=10';
import { now } from './gfx.js?v=10';
import { arm, Heap, wrap } from './cabin.js?v=10';
import { SMOKE } from './build.js?v=10';
import { coldOf, dateOf, feet, inYear, lowNext, sunOf, tideAt, yearOf } from './season.js?v=10';
import { Shore, FINDS, LIFE } from './shore.js?v=10';
import { buildDale, TALK, TRADES } from './people.js?v=10';
const $ = id => document.getElementById(id), clamp = (x, a, b) => Math.min(b, Math.max(a, x)), damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt)), sm = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); }, R = Math.random, rr = (a, b) => a + R() * (b - a), el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x !== undefined) e.textContent = x; return e; };
const CS = Math.cos(CABIN.yaw), SN = Math.sin(CABIN.yaw), out = (u, w) => [CABIN.x + u * CS + w * SN, CABIN.z - u * SN + w * CS];
const PELT = { marten: 'marten', mink: 'mink', weasel: 'ermine' }, CURE = 14, PEG = [-1.1, 1.15], HANG = [-1.9, 3.75], DALE = [1.5, 6.3];
export const freshFall = () => ({ cal: 0, alder: 0, smoke: null, rifle: 0, tickets: 4, load: 0, venison: 0, finds: {}, wrack: 0, combed: {}, tide: [], gear: {}, dale: { met: 0, here: 0, next: 3, topic: 0 }, front: '', hung: 0 });
const clock = h => { const m = Math.floor(((h % 24) + 24) % 24 * 60), a = Math.floor(m / 60); return (a % 12 || 12) + ':' + String(m % 60).padStart(2, '0') + (a < 12 ? ' AM' : ' PM'); };

export const AUTUMN = {
  autumn(scene) {
    const m = this.o.mats; this.shore = new Shore(this, scene, m); this.dale = buildDale(m); this.dale.visible = false; scene.add(this.dale); this.huntT = 0;
    // her rifle, and the same one in your hands
    const gun = h => { const S = [.2, .12, .06], K = [.035, .036, .04]; h.box(.045, .11, .3, S, 0, -.045, .36, .12); h.box(.042, .065, .22, S, 0, -.015, .13, .1); h.box(.044, .05, .42, S, 0, 0, -.16); h.box(.034, .05, .2, K, 0, .035, .02); h.put(new THREE.CylinderGeometry(.009, .013, .62, 8), K, 0, .04, -.38, Math.PI / 2); h.put(new THREE.CylinderGeometry(.008, .008, .07, 6), K, .04, .035, .07, 0, 0, 1.2); h.put(new THREE.CylinderGeometry(.015, .015, .26, 10), K, 0, .092, -.02, Math.PI / 2); h.put(new THREE.CylinderGeometry(.021, .016, .06, 10), K, 0, .092, -.17, Math.PI / 2); h.put(new THREE.CylinderGeometry(.019, .016, .05, 10), K, 0, .092, .13, Math.PI / 2); for (const z of [-.08, .06]) h.box(.014, .03, .018, K, 0, .07, z); return h; };
    { const h = gun(new Heap()); arm(h, .01, -.06, .19, .22, -.32, .46); arm(h, -.02, -.04, -.2, -.26, -.36, .16); this.T.rifle = wrap(m)(h); scene.add(this.T.rifle); }
    { const h = gun(new Heap()); for (const z of [-.3, .22]) h.box(.03, .03, .1, [.19, .135, .085], .05, -.05, z); const q = this.wallGun = h.mesh(m.flat); q.position.set(-1.1, 2.13, 1.89); q.rotation.y = Math.PI / 2; q.layers.set(1); this.o.add(q); }
    // glass floats on the porch beam
    this.floats = Array.from({ length: 5 }, (_, i) => { const h = new Heap(); h.put(new THREE.SphereGeometry(.085, 14, 10), [.025, .11, .085]); for (let k = 0; k < 3; k++) h.put(new THREE.TorusGeometry(.087, .004, 4, 18), [.3, .26, .18], 0, 0, 0, k ? Math.PI / 2 : 0, k * 1.05); h.put(new THREE.CylinderGeometry(.004, .004, .22, 4), [.3, .26, .18], 0, .19, 0); const q = h.mesh(m.flat); q.position.set(-2.2 + i * .34, 1.56 - (i % 2) * .07, 3.24); q.visible = false; this.o.add(q); return q; });
  },
  // ---------- the calendar
  get year() { return yearOf(this.s.cal); },
  get today() { return dateOf(this.s.cal); },
  get late() { const h = this.c.hour, S = sunOf(this.s.cal); return h > clamp(S.set + 1.2, 18, 20.5) || h < 5; },
  get wake() { return Math.max(6.5, sunOf(this.s.cal).rise - .5); },
  // days go by: things spoil, the neighbor comes and goes
  pass(n) {
    const s = this.s; this.days(n); const keep = this.fresh1; this.gone = 0; for (const L of ['fish', 'meals']) s[L] = s[L].filter(f => { f.age = (f.age || 0) + n; if (f.age <= keep) return true; this.gone++; return false; });
    const D = s.dale; if (D.here) { D.here = 0; D.next = s.day + 4 + (R() * 5 | 0); } if (s.day >= D.next && now.v < .5) D.here = 1; this.c.date(s.cal);
  },
  // what the weather glass on the wall says before the sky does
  glass() { const s = this.s; if (s.front === 'storm' && s.sky !== 'storm') this.c.tip('The wind is backing around and the glass is falling. A storm is a few hours out.', 6); },
  storm(was) { const s = this.s; if (was === 'storm' && s.sky !== 'storm') { s.wrack++; s.combed = {}; this.c.tip('The storm has blown itself out. There’ll be fresh drift on the beaches.', 6); } if (s.sky === 'storm' && was !== 'storm') this.c.tip('Here it comes. Get under a roof, or put trees between you and the wind.', 6); },
  tideLine() { const l = lowNext(this.s.cal, this.c.hour); return `Tide ${l.falling ? 'falling' : 'rising'}, low at ${clock(l.h)} (${feet(l.y)})`; },
  // enough put by to sit out a week
  larder() { const s = this.s; let n = 0; for (const k in s.pack) n += s.pack[k] * (this.food(k)?.[2] || 0); return n + s.meals.reduce((a, m) => a + m.f, 0); },
  week() {
    const s = this.s, W = Math.round(10 + 8 * coldOf(s.cal)), F = 110, have = this.larder(); if (s.splits < W || have < F) return this.card('Let a week go by?', `A quiet week takes ${W} pieces of firewood and enough food for seven days. You have ${s.splits} pieces, and about ${Math.floor(have / F * 7)} day${Math.floor(have / F * 7) === 1 ? '' : 's'} of food.`, [['Not yet']]);
    this.card('Let a week go by?', `You’ll stay close to home, burn ${W} pieces of firewood and eat about seven days of food.`, [['Settle in', () => { this.modal = 1; this.c.fade(async () => { s.splits -= W; let n = F; while (n > 0 && s.meals.length) n -= s.meals.shift().f; for (const k of ['tips', 'shoot', 'salmonberry', 'blueberry', 'huckleberry', 'smoked', 'jerky', 'beans']) while (n > 0 && s.pack[k]) { s.pack[k]--; n -= this.food(k)[2]; } s.day += 6; this.dawn(6); s.food = 80; s.rest = 95; s.warm = 80; s.wet = 0; if (s.smoke?.on) s.smoke.h = CURE; s.hour = this.wake; this.wh = -99; s.front = ''; this.c.time(s.hour); this.stack(); this.bars(true); this.c.save(); }, () => { this.modal = 0; this.wakeCard('A week of small jobs and early nights.'); }); }], ['Not yet']]);
  },
  wakeCard(t) {
    const s = this.s; if (this.newYear) { this.newYear = 0; return this.card(`Year ${this.year}`, `A whole year around, and it’s mid-August again. The berries are ripe, the pinks are in, and everything you’ve learned and built is still here.`, [['Get up']]); }
    this.card(this.today.long, [t, this.headline, this.gone ? `Some of your food went bad. Fresh food keeps about ${this.fresh1 < 3 ? 'two' : this.fresh1 < 5 ? 'four' : 'seven'} nights right now.` : '', s.dale.here ? 'There’s a voice outside. Somebody’s coming up the path.' : ''].filter(Boolean).join(' '), [['Get up']]);
  },
  // ---------- what you can do, added to the list in camp.js
  autumnActs(L) {
    const s = this.s, c = this.c, p = c.p, [u, w] = cabinAt(p.x, p.z), near = (a, b, r) => Math.hypot(u - a, w - b) < r, home = Math.hypot(u, w) < 40;
    if (home) {
      if (this.indoors && near(...PEG, .85)) L.push(s.rifle ? { t: 'Hang the rifle up', fn: () => { s.rifle = 0; this.fx.hit(700, .3, .1); } } : { t: 'Take her rifle', fn: () => this.takeGun() });
      if (s.load && near(...HANG, 2.6)) L.unshift({ t: 'Hang the venison', fn: () => this.hangMeat() });
      if (this.dale.visible && this.daleD < 2.8) L.unshift({ t: s.dale.met ? 'Talk to Dale' : 'Say hello', fn: () => this.talk() });
      if (this.done('smoke') && near(...SMOKE.spot, 1.5)) this.smokeActs(L);
    }
    const G = this.fallen; if (G && Math.hypot(G.x - p.x, G.z - p.z) < 3.4) L.unshift({ t: 'Dress the deer', fn: () => this.dress(G) });
    if (!home || Math.hypot(u, w) > 9) { this.shore.acts(L); if (this.done('smoke') && s.alder < 4 && L.length < 2) { const t = this.alderBy(); if (t) L.push({ t: `Cut some alder (${s.alder})`, fn: () => this.cutAlder(t) }); } }
    if (s.rifle && !this.under && !(home && Math.hypot(u, w) < 9) && !c.swim) { L.push({ t: 'Raise the rifle', fn: () => this.raise() }); const d = inYear(s.cal); if (d >= 58 && d <= 138 && L.length < 4 && this.t > (this.callT || 0)) L.push({ t: 'Blow the deer call', fn: () => this.blow() }); } return L;
  },
  // ---------- the smokehouse
  smokeActs(L) {
    const s = this.s, S = s.smoke, raw = s.fish.length; if (!S) { if (raw) L.push({ t: `Hang ${raw} to smoke`, fn: () => this.hang() }); else this.hint('The smokehouse is empty. Bring it fresh fish or venison.'); return; }
    if (!S.on && S.h < CURE) { if (s.alder && s.kindling) L.push({ t: 'Light the alder', fn: () => this.lightSmoke() }); else this.hint(s.alder ? 'You need kindling. Splitting a round makes some.' : 'You need alder. Look for pale, spotted trunks along the road and the creeks.'); if (raw && S.L.length < 12) L.push({ t: `Hang ${raw} more`, fn: () => this.hang() }); }
    else if (S.h >= CURE) L.push({ t: 'Take down the smoked strips', fn: () => this.unhang() }); else this.hint(`Smoking. About ${Math.ceil(CURE - S.h)} hours to go.`);
  },
  hang() { const s = this.s, [x, z] = out(SMOKE.u, SMOKE.w + .5), y = CABIN.y + 1.5; this.aim(x, y, z); const at = Array.from({ length: Math.min(5, s.fish.length) }, (_, i) => [.7 + i * .42, () => { this.fx.hit(800 + i * 40, .28, .12, 'bandpass'); this.hangs = i + 1; }]), d = 1.5 + at.length * .42; this.play('hand', d, { at, end: () => { s.smoke ||= { L: [], h: 0, on: 0 }; s.smoke.L.push(...s.fish.splice(0, 12 - s.smoke.L.length)); this.gain('cook', 8); this.c.tip('Split, salted and hung. Now it needs a slow alder fire.', 4); } }); },
  lightSmoke() { const s = this.s, [x, z] = out(SMOKE.u, SMOKE.w + .4), y = CABIN.y + .3; this.aim(x, y, z); this.play('match', 3.1, { where: 'smoke', at: [[.55, () => { this.fx.hit(3200, .5, .18, 'highpass'); this.struck = 1; }], [1.7, () => { s.smoke.on = 1; s.alder--; s.kindling--; this.gain('fire', 15); this.fx.hit(420, .5, .7); for (let i = 0; i < 12; i++) this.fx.puff(x + rr(-.3, .3), y + rr(0, .5), z + rr(-.2, .2), rr(-.2, .2), rr(.3, .8), rr(-.2, .2), .1, .3, .75, 2.4); }], [2.1, () => { this.struck = 0; }]], end: () => this.c.tip('Low and slow. It’ll be ready after a night.', 4) }); },
  unhang() {
    const s = this.s, S = s.smoke, [x, z] = out(SMOKE.u, SMOKE.w + .5), lv = this.lv('cook'); this.aim(x, CABIN.y + 1.5, z); this.play('hand', 2.6, { at: [[.8, () => this.fx.hit(700, .3, .12, 'bandpass')], [1.4, () => { this.fx.hit(900, .3, .12, 'bandpass'); for (let i = 0; i < 8; i++) this.fx.puff(x, CABIN.y + 1.6, z, rr(-.3, .3), .5, rr(-.3, .3), .12, .2, .75, 1.8); }]], end: () => {
      let a = 0, b = 0; for (const f of S.L) if (f.k === 'venison') b += 2; else a += Math.max(2, Math.round(f.n / 5 + lv * .02)); s.smoke = null; this.hangs = 0; if (a) s.pack.smoked = (s.pack.smoked || 0) + a; if (b) s.pack.jerky = (s.pack.jerky || 0) + b; this.gain('cook', 12 * S.L.length + 10); const first = !s.cured; s.cured = 1; c1(this); if (first) this.card('Smoked and put by', `${[a && `${a} strips of smoked fish`, b && `${b} strips of dried venison`].filter(Boolean).join(' and ')}. The skin is shiny and the smell gets into your shirt. These keep for months, so this is how you get ready for winter.`, [['Good']]); else this.c.tip(`${a + b} strips for the shelf. They’ll keep.`, 3.5); } });
    function c1(q) { q.fx.chime(); q.c.save(); }
  },
  // a red alder within reach
  alderBy() { if (this.at2 > this.t) return this.av; this.at2 = this.t + .4; this.av = null; const p = this.c.p, x = p.x - Math.sin(p.yaw) * 1.2, z = p.z - Math.cos(p.yaw) * 1.2; for (const n of this.land.trees.values()) { if (!n.t || x < n.x - 3 || x > n.x + 131 || z < n.z - 3 || z > n.z + 131) continue; const t = n.t; for (let i = 0; i < t.length; i += 7) { const k = t[i + 4]; if (k !== 9 && k !== 10) continue; const a = n.x + t[i], b = n.z + t[i + 2]; if (Math.hypot(a - x, b - z) < (k === 9 ? 1.5 : 2.2)) return this.av = { x: a, z: b, y: t[i + 1] }; } } return null; },
  cutAlder(t) { const s = this.s; this.aim(t.x, t.y + 1, t.z); this.play('saw', 3.6, { at: [.5, .8, 1.1, 1.4, 1.7, 2, 2.3, 2.6].map((q, i) => [q, () => { this.fx.hit(i % 2 ? 2300 : 1700, .26, .22, 'bandpass'); for (let n = 0; n < 3; n++) this.fx.puff(this.sx, this.sy, this.sz, rr(-.4, .4), .3, rr(-.4, .4), .01, .7, 1, .5); }]).concat([[2.95, () => { this.fx.hit(190, .6, .2); s.alder += 2; this.gain('wood', 8); this.c.tip(`Alder for smoking. You have ${s.alder}.`, 2.5); }]]) }); },
  // ---------- deer: optional, legal, and only with a clean shot
  takeGun() { const s = this.s, go = () => { s.rifle = 1; this.fx.hit(600, .4, .12); this.fx.hit(1800, .3, .06, 'bandpass'); }; if (s.gun) return go(); s.gun = 1; this.card('Her rifle', 'An old bolt-action with a plain scope, oiled and put away clean. Deer season runs August through December, four bucks a person. If hunting isn’t for you, leave it on its pegs. You can get by without it.', [['Take it', go], ['Leave it there']]); },
  raise() { this.hunt = { st: 'up', t: 0, air: 1, hold: 0 }; this.c.inp(); this.fx.hit(500, .25, .15); if (!this.s.aimed) { this.s.aimed = 1; this.c.tip('Look around to aim. Hold your breath to steady the scope, and aim just behind the shoulder.', 6); } },
  huntActs() { const h = this.hunt; return h.st !== 'aim' ? [] : [{ t: 'Fire', fn: () => this.fire() }, { t: 'Hold your breath', fn: () => { if (h.air > .6) { h.hold = 4.2; this.fx.hit(500, .12, .4, 'bandpass'); } } }, { t: 'Lower the rifle', fn: () => { h.st = 'down'; h.t = 0; } }]; },
  // what the crosshair is on right now
  sight() {
    const cam = this.cam, org = this.c.org, d = new THREE.Vector3(0, 0, -1).applyQuaternion(cam.quaternion), o = cam.position, v = new THREE.Vector3(), q = new THREE.Vector3(); let best = null; for (const e of this.fx.wild().list) { if (e.sp !== 'deer' || !e.m || e.st === 'fall') continue; const b = e.m.b; b.fuL.getWorldPosition(v); b.fuR.getWorldPosition(q); v.add(q).multiplyScalar(.5); v.y += .03; q.copy(v).sub(o); const t = q.dot(d); if (t < 2) continue; const off = q.addScaledVector(d, -t).length(), body = Math.hypot((e.x - org.x) - o.x - d.x * t, (e.y + .62 * e.size) - o.y - d.y * t, (e.z - org.z) - o.z - d.z * t); if (off < .13 || body < .5) if (!best || t < best.t) best = { e, t, off }; } if (!best) return null;
    const e = best.e, a = Math.abs(Math.cos(e.yaw - Math.atan2(d.x, d.z))); best.no = e.mesh !== 'buck' ? 'That’s a doe. Only bucks are legal here.' : best.t > 160 ? 'Too far for a clean shot. Get closer.' : a > .82 ? 'Bad angle. Wait for it to turn side on.' : best.off > .13 ? 'Not a clean shot. Aim just behind the shoulder.' : '';
    if (!best.no) for (let k = 3; k < best.t - 1; k += 1.2) { const x = o.x + d.x * k, y = o.y + d.y * k, z = o.z + d.z * k; if (this.W.stand(x + org.x, z + org.z).y > y) { best.no = 'The ground is in the way.'; break; } }
    if (!best.no) { const L = Math.hypot(d.x, d.z); out: for (const n of this.land.trees.values()) { if (!n.t || n.far) continue; const t = n.t; for (let i = 0; i < t.length; i += 7) { const x = n.x + t[i] - org.x - o.x, z = n.z + t[i + 2] - org.z - o.z, k = (x * d.x + z * d.z) / L; if (k < .5 || k > best.t * L - .15 || t[i + 4] === 10) continue; const h = t[i + 3], low = t[i + 4] > 5 && t[i + 4] < 9 ? h * .13 * clamp(1 - (o.y + d.y / L * k - t[i + 1]) / h, 0, 1) : 0; if (Math.abs(x * d.z - z * d.x) / L < Math.max(h * .0115, low)) { best.no = 'There’s a tree in the way.'; break out; } } } } return best;
  },
  fire() {
    const h = this.hunt, s = this.s, q = this.sight(); { const d = inYear(s.cal); if (d > 138 && d < 351) return this.c.tip('Deer season is closed. It opens again August 1.', 4); } if (s.tickets < 1) return this.c.tip('You’ve used all four harvest tickets this year.', 4); if (q?.no) return this.c.tip(q.no, 3); this.c.tip('', 0); h.st = 'shot'; h.t = 0; this.k.pitch = .05; this.fx.hit(90, 1.4, .5); this.fx.hit(1400, 1, .16, 'bandpass', 'white'); setTimeout(() => this.fx.hit(260, .35, 1.3), 260); this.flash = 1;
    const p = this.c.p, y = p.yaw, x = p.x - Math.sin(y) * 1.2, z = p.z - Math.cos(y) * 1.2; for (let i = 0; i < 9; i++) this.fx.puff(x, p.y + 1.6, z, -Math.sin(y) * rr(.5, 2) + rr(-.3, .3), rr(0, .5), -Math.cos(y) * rr(.5, 2) + rr(-.3, .3), .06, .3, .8, 1.4); const W = this.fx.wild(); if (q) { s.tickets--; W.set(q.e, 'fall'); q.e.keep = 1; q.e.side = R() < .5 ? -1 : 1; this.fallen = q.e; this.gain('hunt', 70); setTimeout(() => this.c.tip('A clean shot. Go and find it.', 4), 1600); } else this.gain('hunt', 1); W.scare(p.x, p.z, 260);
  },
  blow() { const s = this.s, c = this.c, p = c.p; this.callT = this.t + 26; this.aim(p.x - Math.sin(p.yaw) * 5, p.y + 1.6, p.z - Math.cos(p.yaw) * 5); this.play('hand', 2.4, { at: [[.8, () => this.fx.call('bleat', .7)], [1.7, () => this.fx.call('bleat', .5)]], end: () => { this.gain('hunt', 4); if (!s.blew) { s.blew = 1; c.tip('Bucks come looking in November. Keep still, and keep the wind in your face.', 5); } if (R() < .5 + this.lv('hunt') * .006 && this.W.canopy(p.x, p.z) < 26) for (let i = 0; i < 24; i++) { const a = R() * 6.283, d = rr(65, 105), x = p.x + Math.sin(a) * d, z = p.z + Math.cos(a) * d; if (!this.W.ready(x, z)) continue; const g = this.W.stand(x, z); if (g.depth > 0 || g.sd < 2 || g.wd < 1) continue; this.fx.wild().add('deer', x, z, { mesh: 'buck', lure: [p.x, p.z], size: rr(1, 1.08) }); break; } } }); },
  dress(e) {
    const s = this.s, c = this.c; this.aim(e.x, e.y + .2, e.z); this.modal = 1; this.c.fade(async () => { this.fx.wild().drop(e); this.fallen = null; s.load = 8; s.hour = c.hour + 1; c.time(s.hour % 24); s.rest = Math.max(5, s.rest - 8); this.gain('hunt', 45); this.scar2 = [e.x, e.y, e.z]; c.save(); }, () => { this.modal = 0; this.card('Venison', `You take your time and do it properly. The ticket is notched, and ${s.tickets} ${s.tickets === 1 ? 'is' : 'are'} left this year. Everything goes home in the pack, and it’s heavy. Hang it by the cabin porch.`, [['Shoulder the pack']]); });
  },
  hangMeat() { const s = this.s, [x, z] = out(...HANG); this.aim(x, CABIN.y + 1.6, z); this.play('hand', 2.4, { at: [[.9, () => this.fx.hit(150, .7, .25)], [1.5, () => this.fx.hit(300, .4, .12)]], end: () => { for (let i = 0; i < s.load; i++) s.fish.push({ k: 'venison', n: 13, age: 0 }); s.load = 0; this.c.tip('Eight cuts of venison. Cook some and smoke the rest before it turns.', 5); } }); },
  // ---------- the neighbor
  talk() {
    const s = this.s, D = s.dale, d = this.dale; this.c.inp(); this.fx.hit(300, .15, .2); if (!D.met) { D.met = 1; return this.card('Dale', '“You’d be the family. I’m Dale. I fished out of Craig for forty years and your great-aunt fixed my nets for most of them. I’m over this way now and then. If you need something, trade me for it.”', [['Good to meet you', () => this.talk()]]); }
    const T = TALK.filter(t => (!t.from || inYear(s.cal) >= t.from) && (!t.to || inYear(s.cal) <= t.to) && !(D.said || []).includes(t.id)), t = T[0]; const b = [['Trade', () => this.trade()]]; if (t && !D.told) b.push([t.ask, () => { D.told = 1; (D.said ||= []).push(t.id); if (t.skill) this.gain(t.skill, 20); if (t.lead) { this.lead(t.lead); setTimeout(() => this.c.tip('Marked on your map.', 4), 1200); } this.card('Dale', `“${t.say}”`, [['Thanks', () => this.talk()]]); }]); b.push(['See you, Dale', () => { d.bye = d.bye || this.t; D.bye = 1; }]); this.card('Dale', D.told ? '“Anything else?”' : '“How’s the cabin treating you?”', b);
  },
  trade() {
    const s = this.s, has = k => k in FINDS ? s.finds[k] || 0 : (k in PELT ? s.pelts : s.pack)[k] || 0, L = TRADES.filter(t => !t.gear || !s.gear[t.gear]), name = (k, n) => k in PELT ? `${n} ${PELT[k]} fur${n > 1 ? 's' : ''}` : k in FINDS ? `${n} ${FINDS[k][n > 1 ? 1 : 0]}` : k === 'smoked' ? `${n} strips of smoked fish` : `${n} strips of dried venison`, ok = L.filter(t => has(t.for) >= t.n);
    const list = L.map(t => `${t.give} for ${name(t.for, t.n)}`).join('. '); this.card('Trading with Dale', ok.length ? 'You have what Dale wants for these.' : `“Here’s what I’ve got.” ${list}.`, [...ok.slice(0, 5).map(t => [`${t.give} for ${name(t.for, t.n)}`, () => { if (t.for in FINDS) s.finds[t.for] -= t.n; else (t.for in PELT ? s.pelts : s.pack)[t.for] -= t.n; if (t.gear) s.gear[t.gear] = 1; if (t.food) s.pack[t.food[0]] = (s.pack[t.food[0]] || 0) + t.food[1]; if (t.food2) s.pack[t.food2[0]] = (s.pack[t.food2[0]] || 0) + t.food2[1]; if (t.boards) s.boards += t.boards; this.fx.hit(400, .3, .15); this.gain('comb', 6); this.c.save(); if (t.note) this.card(t.give, t.note, [['Thanks, Dale', () => this.trade()]]); else this.trade(); }]), ['Done', () => this.talk()]]);
  },
  // ---------- every frame
  autumnDraw(dt) {
    const s = this.s, c = this.c, on = this.on, org = c.org, d = Math.hypot(c.p.x - CABIN.x, c.p.z - CABIN.z), S = on && s.smoke; this.wallGun.visible = !(on && s.rifle); this.floats.forEach((q, i) => { q.visible = on && (s.finds.glass || 0) > i; q.rotation.z = Math.sin(this.t * (1.1 + now.v * 2) + i) * (.02 + now.v * .12); }); this.shore.draw(dt, on); if (!on) { this.dale.visible = false; return; }
    if (this.flash) { this.flash = Math.max(0, this.flash - dt * 9); this.lamp.position.set(c.p.x - org.x - Math.sin(c.p.yaw) * 1.4, c.p.y + 1.5, c.p.z - org.z - Math.cos(c.p.yaw) * 1.4); this.lamp.intensity = this.flash * 30; }
    // smoke threads out under the smokehouse roof
    const H = this.h.hang; if (H) { const n = S ? Math.min(6, S.L.length) : this.hangs && this.job ? this.hangs : 0; H.forEach((q, i) => { q.visible = i < n; if (S) q.material.color.setRGB(1 - .45 * S.h / CURE, 1 - .55 * S.h / CURE, 1 - .55 * S.h / CURE); }); if (S?.on && d < 260 && R() < dt * 7) { const [x, z] = out(SMOKE.u + rr(-.5, .5), SMOKE.w + rr(-.5, .5)); this.fx.puff(x, CABIN.y + 2.25, z, .3 + now.v * 2 + rr(-.1, .1), .5, rr(-.1, .1), .15, .19, .75, 5); } }
    this.daleDraw(dt, d, org);
  },
  daleDraw(dt, d, org) {
    const s = this.s, D = s.dale, m = this.dale, c = this.c, P = c.p; m.visible = !!D.here && !D.left && d < 200; if (!m.visible) { m.k = 0; m.bye = 0; if (!D.here) D.left = D.told = D.bye = 0; return; } const T = this.t, [hx, hz] = out(...DALE), [fx, fz] = out(3.5, 34); m.k = m.k || .001; const go = m.bye && T - m.bye > 2.2, A = m.a ||= { x: hx, z: hz, yaw: 0, ph: 0, v: 0 }; if (m.k === .001) { m.k = 1; A.x = hx; A.z = hz; m.wave = 0; }
    if (go) { const [gx, gz] = [CABIN.x + (hx - CABIN.x) * 4.4 + 9, CABIN.z + (hz - CABIN.z) * 1.2 + 16], q = Math.hypot(gx - A.x, gz - A.z); A.v = damp(A.v, 1.25, 3, dt); if (q > .5) { A.yaw += Math.atan2(Math.sin(Math.atan2(gx - A.x, gz - A.z) - A.yaw), Math.cos(Math.atan2(gx - A.x, gz - A.z) - A.yaw)) * Math.min(1, dt * 3); A.x += Math.sin(A.yaw) * A.v * dt; A.z += Math.cos(A.yaw) * A.v * dt; } if (Math.hypot(A.x - P.x, A.z - P.z) > 26 || T - m.bye > 26) { D.left = 1; return; } } else { A.v = damp(A.v, 0, 5, dt); const y = Math.atan2(P.x - A.x, P.z - A.z); A.yaw += Math.atan2(Math.sin(y - A.yaw), Math.cos(y - A.yaw)) * Math.min(1, dt * 2.2); if (c.hour > 13 && !m.bye && this.daleD > 6) m.bye = T; }
    this.daleD = Math.hypot(A.x - P.x, A.z - P.z); if (this.daleD < 13 && !m.wave) m.wave = T; m.position.set(A.x - org.x, this.W.stand(A.x, A.z).y, A.z - org.z); m.rotation.y = A.yaw; m.pose(T, dt, A.v, T - Math.max(m.wave || -99, m.bye || -99), P.y + 1.6 - m.position.y - 1.6);
  },
  // the rifle: bring it up, settle behind the scope, recoil, and lower it again
  huntView(cam, org, dt, set) {
    const h = this.hunt, s = this.s, sc = $('scope'); this.cam = cam; let z = 0; if (h) {
      h.t += dt; const t = h.t, lv = this.lv('hunt'); if (h.st === 'up') { const a = sm(0, .25, t), b = sm(.25, .75, t); set('rifle', .16 - .16 * b, -.34 - .05 * a + .245 * b, -.36 + .04 * a - .06 * b, .35 * (1 - b), .5 * (1 - b), 0); if (t > .85) { h.st = 'aim'; h.t = 0; } } else if (h.st === 'down') { const b = sm(0, .55, t); set('rifle', .16 * b, -.145 - .3 * b, -.42, .4 * b, .5 * b, 0); if (t > .7) this.hunt = null; } else z = 1;
      if (h.st === 'shot' && t > 1.25) { h.st = 'down'; h.t = 0; z = 0; } h.hold = Math.max(0, h.hold - dt); h.air = clamp(h.air + (h.hold ? -dt / 4.2 : dt / 5), 0, 1); h.k = damp(h.k ?? 1, h.hold ? .1 : 1 + (1 - h.air) * .8, h.hold ? 3.5 : 2, dt); const am = .0038 * h.k * (1 - lv * .005) * (s.rest < 25 ? 1.5 : 1) * (1 + (this.k.shiver || 0)) * (1 + now.v * .5) * z; cam.rotateY(am * (Math.sin(this.t * 1.13) + .5 * Math.sin(this.t * 2.37))); cam.rotateX(am * (Math.sin(this.t * 1.41 + 1) + .5 * Math.sin(this.t * 2.9))); if (h.st === 'shot') cam.rotateX(.07 * sm(0, .06, t) * (1 - sm(.12, .9, t))); cam.updateMatrixWorld();
    } this.zoom = z ? 6.5 * Math.max(1, innerHeight / innerWidth) : this.job?.k === 'look' && this.job.t > .35 && this.job.t < this.job.d - .7 ? this.shore.fov : 0; if (sc.hidden !== !z) { sc.hidden = !z; document.body.classList.toggle('aiming', !!z); }
  },
  // ---------- pages in the journal
  dayLine() { return `${this.today.long}, year ${this.year}`; },
  autumnPack(row) {
    const s = this.s; for (const k in FINDS) if (s.finds[k]) row(`${s.finds[k]} ${FINDS[k][s.finds[k] > 1 ? 1 : 0]}`, FINDS[k][2]); if (s.alder) row(`${s.alder} pieces of alder`, 'For the smokehouse'); if (s.load) row('A pack full of venison', 'Heavy. Hang it by the cabin porch'); if (s.gun) row(s.rifle ? 'Her rifle, on your shoulder' : 'Her rifle, on its pegs', `${s.tickets} harvest ticket${s.tickets === 1 ? '' : 's'} left this year`); if (s.gear.rain) row('Rain gear', 'You get wet much more slowly'); if (s.gear.wool) row('Wool jacket', 'Warm, even when it’s damp');
  },
  autumnFinds(L) { const s = this.s; if (!s.tide.length) return; L.push(el('p', '', `Tide pools: ${s.tide.length} of ${Object.keys(LIFE).length} animals seen.`)); for (const k of s.tide) { const e = el('div', 'skill'); e.append(el('h3', '', LIFE[k][0]), el('p', '', LIFE[k][1])); L.push(e); } },
  tidePage() { const s = this.s, p = el('p', '', `${this.tideLine()}. Worked out from tide averages at Craig, so don’t use it as a real tide table.`); return p; },
  tideNow() { return tideAt(this.s.cal, this.c.hour); }
};
