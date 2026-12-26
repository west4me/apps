/* How the squirrel gets around: it grips whatever it touches, so floor, trunk and root are all the same to it. In the air it falls or glides. */
import * as T from './three.module.min.js?v=4';
import { V3, clamp, lerp, damp, smooth } from './gfx.js?v=4';
const Y = new V3(0, 1, 0), v = () => new V3(), a = v(), b = v(), c = v(), d = v(), o = v(), n = v(), q = new T.Quaternion(), wish = v(), hor = v();
export const PACE = { walk: 1.05, run: 2.55, glide: 6.1, sink: 1.35 };
export class Mover {
  constructor() { this.pos = v(); this.up = new V3(0, 1, 0); this.fwd = new V3(0, 0, -1); this.vel = v(); this.mode = 'air'; this.speed = 0; this.air = 0; this.glide = false; this.bank = 0; this.turn = 0; this.safe = v(); this.safeF = new V3(0, 0, -1); this.pr = new V3(.5, .3, .1); this.hits = {}; this.coy = 0; this.buf = 0; this.idle = 0; this.kind = 0; this.water = null; this.still = 0; }
  put(p, yaw, hull) { this.hull = hull || this.hull; this.pos.set(...p); this.fwd.set(Math.sin(yaw), 0, Math.cos(yaw)); this.up.set(0, 1, 0); this.vel.set(0, 0, 0); this.mode = 'air'; this.glide = false; this.speed = 0; this.air = 0; o.copy(this.pos).y += .4; const h = this.hull.ray(o, c.set(0, -1, 0), 3); if (h) { this.pos.copy(h.p); this.up.copy(h.n); this.mode = 'ground'; } this.safe.copy(this.pos); this.safeF.copy(this.fwd); }
  /* in: {x,y} stick, yaw of the camera, leap pressed this frame, hold */
  step(dt, I, yaw, aim) {
    const H = this.hull; this.landed = 0; this.leapt = false; this.buf = I.leap ? .14 : Math.max(0, this.buf - dt); const L = Math.min(1, Math.hypot(I.x, I.y)); hor.set(Math.sin(yaw) * I.y - Math.cos(yaw) * I.x, 0, Math.cos(yaw) * I.y + Math.sin(yaw) * I.x); // camera looks along +yaw; right is -x there
    if (this.mode === 'ground') this.ground(dt, hor, L, I, yaw, H, aim); else if (this.mode === 'swim') this.swim(dt, hor, L, I, H); else this.fly(dt, I, yaw, H, aim);
    this.idle = L > .05 || this.mode === 'air' ? 0 : this.idle + dt;
    // what light falls here
    this.lt = (this.lt || 0) - dt; if (this.lt <= 0) { this.lt = .08; o.copy(this.pos).addScaledVector(this.up, .12); const h = H.ray(o, c.copy(this.mode === 'ground' ? this.up : Y).negate(), 6); if (h) H.light(h, this.prT || (this.prT = v())); } if (this.prT) this.pr.lerp(this.prT, damp(7, dt));
  }
  ground(dt, hor, L, I, yaw, H, aim) {
    const N = this.up; let sp = 0; if (L > .06) { q.setFromUnitVectors(Y, N); wish.copy(hor).multiplyScalar(1 / Math.max(L, 1e-4)).applyQuaternion(q); wish.addScaledVector(N, -wish.dot(N)).normalize(); sp = L < .55 ? lerp(.25, PACE.walk, L / .55) : lerp(PACE.walk, PACE.run, (L - .55) / .45); if (N.y < .5) sp *= .84; const t = this.fwd.dot(wish); this.turn = clamp(c.crossVectors(this.fwd, wish).dot(N) * 2.2, -1, 1); if (t < -.98) this.fwd.addScaledVector(c.crossVectors(N, this.fwd), .2); this.fwd.lerp(wish, damp(lerp(13, 9, L), dt)).addScaledVector(N, -this.fwd.dot(N)).normalize(); sp *= clamp(.35 + .65 * t, .15, 1); } else this.turn *= Math.exp(-8 * dt);
    if (this.hold) sp *= this.hold; this.speed += (sp - this.speed) * damp(sp > this.speed ? 7 : 11, dt); const mv = this.speed * dt;
    if (this.buf > 0) { this.leap(I, yaw, L, aim); return; }
    // three feelers: a wall ahead, the surface under the next step, and around the edge
    let hit = null; if (mv > 1e-5) { o.copy(this.pos).addScaledVector(N, .045); hit = H.ray(o, this.fwd, .055 + mv); if (hit && N.y > .6 && hit.n.y < .1 && L > .5 && this.vault(hit, H)) return; if (hit && hit.n.y > -.86 && (hit.n.dot(N) < .82 || hit.t < .02 + mv)) { this.take(hit, .5, dt); this.vel.copy(this.fwd).multiplyScalar(this.speed); this.coy = .1; return; } }
    a.copy(this.pos).addScaledVector(this.fwd, mv); o.copy(a).addScaledVector(N, .10); hit = H.ray(o, c.copy(N).negate(), .24);
    if (!hit && mv > 1e-5) { o.copy(a).addScaledVector(this.fwd, .03).addScaledVector(N, -.07); hit = H.ray(o, c.copy(this.fwd).negate(), .20); if (hit && hit.n.y < -.86) hit = null; if (hit) { this.take(hit, .4, dt); return; } }
    if (!hit) { this.coy -= dt; if (this.coy < 0) { this.mode = 'air'; this.air = 0; this.vel.copy(this.fwd).multiplyScalar(this.speed); this.glide = false; } else this.pos.copy(a); return; }
    this.coy = .07; this.pos.copy(hit.p); n.copy(hit.n); this.tri = hit.tri; // feel a little way round for a steady normal
    for (const [f, s] of FEEL) { o.copy(hit.p).addScaledVector(N, .10).addScaledVector(this.fwd, f).addScaledVector(c.crossVectors(N, this.fwd), s); const k = H.ray(o, c.copy(N).negate(), .26, this.r2 || (this.r2 = { t: 0, p: v(), n: v(), tri: 0, u: 0, v: 0 })); if (k && k.n.dot(N) > .1) n.add(k.n); } n.normalize(); if (n.y < -.9) { this.mode = 'air'; this.air = 0; this.vel.copy(n).multiplyScalar(.6); return; } this.up.lerp(n, damp(13, dt)).normalize(); this.fwd.addScaledVector(this.up, -this.fwd.dot(this.up)).normalize(); this.vel.copy(this.fwd).multiplyScalar(this.speed);
    if (this.up.y > .75) { this.still += dt; if (this.still > .4 && !this.noSafe) { this.still = 0; this.safe.copy(this.pos); this.safeF.copy(this.fwd).setY(0).normalize(); } }
    if (this.water !== null && this.pos.y < this.water - .05) { this.mode = 'swim'; this.speed *= .5; this.splash = 1; }
  }
  /* something undercut in the way, a log or a ledge: hop onto it if the top is within reach */
  vault(hit, H) { const t = hit.t, up = hit.n.y; for (const k of [.16, .34, .55]) { o.copy(this.pos).addScaledVector(this.fwd, t + k); o.y = this.pos.y + 1.15; const h = H.ray(o, c.set(0, -1, 0), 1.1, this.r3 || (this.r3 = { t: 0, p: v(), n: v(), tri: 0, u: 0, v: 0 })); if (!h || h.n.y < .45) continue; const y = h.p.y - this.pos.y; if (y < .12 || y > 1.05) continue; if (up > -.15 && y < .3) return false; b.copy(this.pos); b.y += .06; if (H.ray(b, c.set(0, 1, 0), y + .12)) return false; const vy = Math.sqrt(2 * 8.2 * (y + .16)), T = vy / 8.2 + Math.sqrt(2 * .16 / 8.2); d.copy(this.fwd).setY(0).normalize(); this.vel.copy(d).multiplyScalar((t + k) / T).setY(vy); this.pos.y += .05; this.mode = 'air'; this.air = 0; this.glide = false; this.hop = T; this.leapt = true; return true; } return false; }
  take(h, k) { const N = c.copy(this.up); this.pos.copy(h.p); this.tri = h.tri; q.setFromUnitVectors(N, h.n); this.fwd.applyQuaternion(q); this.up.lerp(h.n, .85).normalize(); this.fwd.addScaledVector(this.up, -this.fwd.dot(this.up)).normalize(); }
  leap(I, yaw, L, aim) {
    this.buf = 0; const N = this.up, wall = N.y < .55; if (L > .15) d.copy(hor).normalize(); else d.copy(this.fwd).setY(0); if (d.lengthSq() < .05) d.set(Math.sin(yaw), 0, Math.cos(yaw)); d.normalize();
    if (wall) { a.copy(N).setY(0).normalize(); const k = d.dot(a); if (k < .25) d.addScaledVector(a, .35 - k * 1.6).normalize(); }
    if (aim) { b.copy(aim).sub(this.pos).setY(0); if (b.length() > 1 && b.normalize().dot(d) > .72) d.lerp(b, .6).normalize(); }
    this.vel.copy(d).multiplyScalar(2.5 + .5 * this.speed / PACE.run).setY(wall ? 2.4 : 2.75); this.pos.addScaledVector(N, .05); this.fwd.copy(d); this.mode = 'air'; this.air = 0; this.glide = false; this.leapt = true; this.from = this.pos.y;
  }
  fly(dt, I, yaw, H, aim) {
    this.air += dt; if (this.hop) { this.vel.y -= 8.2 * dt; a.copy(this.pos).addScaledVector(this.vel, dt); o.copy(this.pos); c.copy(this.vel).normalize(); if (!H.ray(o, c, this.vel.length() * dt + .05)) { this.pos.copy(a); this.speed = 1; if (this.air > this.hop + .3) this.hop = 0; return; } this.hop = 0; } const V = this.vel, g0 = this.glide; this.glide = I.hold && this.air > .20 && !this.noGlide; if (this.glide && !g0) this.opened = true;
    let hs = Math.hypot(V.x, V.z), h = Math.atan2(V.x, V.z); if (hs < .05) h = Math.atan2(this.fwd.x, this.fwd.z);
    if (this.glide) {
      let tr = -I.x * 1.75; if (aim) { b.copy(aim).sub(this.pos); const k = Math.hypot(b.x, b.z); if (k > .8) { let e = Math.atan2(b.x, b.z) - h; e = Math.atan2(Math.sin(e), Math.cos(e)); if (Math.abs(e) < .9) tr += clamp(e * 2.4, -1, 1) * (1 - .6 * Math.abs(I.x)); } }
      this.tr = (this.tr || 0) + (tr - (this.tr || 0)) * damp(5, dt); h += this.tr * dt; const ts = PACE.glide + I.y * 1.1, sk = -(PACE.sink + Math.max(0, I.y) * .7 - Math.min(0, I.y) * -.55 + Math.abs(this.tr) * .25) + (this.lift || 0); hs += (ts - hs) * damp(1.7, dt); V.y += (sk - V.y) * damp(V.y > 0 ? 2.0 : 3.4, dt); this.bank = lerp(this.bank, this.tr * .42, damp(6, dt));
    } else { this.tr = 0; V.y -= 8.2 * dt; if (V.y < -9) V.y = -9; const k = damp(2.2, dt); hs += (clamp(hs + I.y * 1.2, 0, 3.2) - hs) * k; h += -I.x * 1.1 * dt; this.bank *= Math.exp(-6 * dt); }
    V.x = Math.sin(h) * hs; V.z = Math.cos(h) * hs; const st = V.length() * dt; c.copy(V).normalize(); o.copy(this.pos); const hit = H.ray(o, c, st + .05); this.speed = V.length(); this.flare = false; if (this.glide) { const f = H.ray(o, c, 1.0, this.r2 || (this.r2 = { t: 0, p: v(), n: v(), tri: 0, u: 0, v: 0 })); this.flare = !!f && f.n.y < .6; }
    if (hit && this.air > .04) { if (hit.n.y < -.4) { V.y = Math.min(V.y, -.5); V.x *= .5; V.z *= .5; this.pos.addScaledVector(hit.n, .02); return; } this.pos.copy(hit.p); this.landed = clamp(-V.dot(hit.n) / 5, .1, 1.4); this.up.copy(hit.n); const wall = hit.n.y < .5; if (wall) { this.fwd.set(0, 1, 0); } else this.fwd.set(Math.sin(h), 0, Math.cos(h)); this.fwd.addScaledVector(this.up, -this.fwd.dot(this.up)).normalize(); this.mode = 'ground'; this.speed = wall ? .3 : Math.min(hs, PACE.run) * .7; this.glide = false; this.coy = .1; this.bank = 0; this.tri = hit.tri; return; }
    this.pos.addScaledVector(V, dt); this.up.lerp(Y, damp(7, dt)).normalize(); d.set(Math.sin(h), clamp(V.y * (this.glide ? .05 : .09), -.6, .5), Math.cos(h)).normalize(); this.fwd.lerp(d, damp(10, dt)).normalize();
    if (this.water !== null && this.pos.y < this.water - .03) { this.mode = 'swim'; this.speed = 1; this.splash = 2; this.glide = false; V.set(0, 0, 0); }
  }
  swim(dt, hor, L, I, H) {
    this.up.lerp(Y, damp(8, dt)); if (L > .08) { this.fwd.lerp(c.copy(hor).normalize(), damp(4, dt)).setY(0).normalize(); } const sp = L * .95; this.speed += (sp - this.speed) * damp(3, dt); const mv = this.speed * dt; this.pos.addScaledVector(this.fwd, mv); this.pos.y += (this.water - .045 - this.pos.y) * damp(6, dt); if (this.flow) this.pos.addScaledVector(this.flow, dt);
    o.copy(this.pos).y += .05; let h = H.ray(o, this.fwd, .10 + mv); if (!h) { o.y += .1; h = H.ray(o, c.set(0, -1, 0), .20); if (h && h.p.y < this.water - .045) h = null; } if (h && h.n.y > -.3) { this.pos.copy(h.p); this.up.copy(h.n); this.fwd.addScaledVector(h.n, -this.fwd.dot(h.n)).normalize(); this.pos.y = Math.max(this.pos.y, this.water - .02); this.mode = 'ground'; this.coy = .2; this.shook = true; } if (this.buf > 0 && this.speed > .1) { this.buf = 0; this.vel.copy(this.fwd).multiplyScalar(1.5).setY(2.2); this.pos.y = this.water + .02; this.mode = 'air'; this.air = 0; }
  }
}
const FEEL = [[.07, 0], [-.07, 0], [0, .05], [0, -.05]];
/* The camera: low, close, always a little behind */
export class Eye {
  constructor(cam) { this.cam = cam; this.yaw = Math.PI; this.pitch = .10; this.dist = .70; this.at = v(); this.p = v(); this.d = .7; this.free = 0; this.shake = 0; this.fov = 58; this.first = true; this.up = 0; this.base = { dist: .70, h: .155, fov: 58, pitch: .10 }; }
  step(dt, m, I, t) {
    const B = this.base; this.yaw -= I.dx * .0052; this.pitch = clamp(this.pitch + I.dy * .0040, -.75, 1.05); if (Math.abs(I.dx) + Math.abs(I.dy) > .3) this.free = 1.3; else this.free -= dt;
    const sp = m.speed, air = m.mode === 'air'; if (this.free < 0 && (sp > .25 || air)) { a.copy(air ? m.vel : m.fwd); const hl = Math.hypot(a.x, a.z); if (hl > .25 * (air ? 1 : 1)) { let e = Math.atan2(a.x, a.z) - this.yaw; e = Math.atan2(Math.sin(e), Math.cos(e)); const w = Math.abs(e) > 2.4 ? .15 : 1; this.yaw += e * damp((air ? 2.6 : 1.55) * w * Math.min(1, hl * 1.2), dt); } const tp = air ? (m.glide ? .20 : .16) : B.pitch + (m.up.y < .5 ? -.42 : 0) * 1; this.pitch += (tp - this.pitch) * damp(1.1, dt); }
    if (this.toward) { let e = this.toward - this.yaw; e = Math.atan2(Math.sin(e), Math.cos(e)); this.yaw += e * damp(1.6, dt); }
    const rush = m.glide ? 1 : 0, D = B.dist * (1 + rush * .45), run = smooth(1.2, 2.5, sp) * (air ? 0 : 1); this.dist += (D + run * .10 - this.dist) * damp(3, dt); const fv = B.fov + run * 5 + rush * 13; this.fov += (fv - this.fov) * damp(2.8, dt);
    b.copy(m.pos).addScaledVector(m.up, .05).y += B.h * (.6 + .4 * clamp(m.up.y, 0, 1)); if (this.first) { this.at.copy(b); this.d = this.dist; } else { const k = damp(air ? 14 : 11, dt); this.at.x += (b.x - this.at.x) * k; this.at.z += (b.z - this.at.z) * k; this.at.y += (b.y - this.at.y) * damp(air ? 11 : 7, dt); }
    const cp = Math.cos(this.pitch); d.set(-Math.sin(this.yaw) * cp, Math.sin(this.pitch), -Math.cos(this.yaw) * cp); o.copy(m.pos).addScaledVector(m.up, .09); a.copy(this.at).sub(o); const al = a.length(); let at = this.at; if (al > .02) { const h = m.hull.ray(o, a.multiplyScalar(1 / al), al + .05); if (h) at = o.addScaledVector(a, Math.max(0, h.t - .06)); } let D2 = this.dist; let h = m.hull.ray(at, d, D2 + .12); if (h) D2 = Math.max(.16, h.t - .10); this.d += (D2 - this.d) * (D2 < this.d ? damp(26, dt) : damp(2.6, dt)); if (this.d > D2 + .05) this.d = D2 + .05;
    this.p.copy(at).addScaledVector(d, this.d); if (this.floor !== undefined && this.p.y < this.floor + .07) this.p.y = this.floor + .07; const s = this.shake * .02; this.shake *= Math.exp(-2.2 * dt); this.cam.position.copy(this.p); if (s > 1e-4) this.cam.position.add(c.set(Math.sin(t * 47) * s, Math.sin(t * 61 + 1) * s, Math.sin(t * 53 + 2) * s)); c.copy(at).addScaledVector(d, -1.2); this.cam.up.set(0, 1, 0); this.cam.lookAt(c); if (m.glide) this.cam.rotateZ((m.bank || 0) * -.22); if (Math.abs(this.cam.fov - this.fov) > .01) { this.cam.fov = this.fov; this.cam.updateProjectionMatrix(); } this.first = false; this.cam.updateMatrixWorld();
  }
}
