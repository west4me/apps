import * as THREE from '../timewalk/three.module.min.js';
import * as W from './world.js?v=1';
import { U, buildScene, norm } from './scene.js?v=1';
import { antSystem, MAXA } from './ants.js?v=1';
import { Colony } from './colony.js?v=1';
import { Events } from './events.js?v=1';
import { wx, refresh, sky, hour, local, now } from './weather.js?v=1';

const $ = s => document.querySelector(s), { clamp, G } = W, Q = new URLSearchParams(location.search), calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const lerp = (a, b, k) => a + (b - a) * k, ss = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const canvas = $('#view'), FOV = 22, TAN = Math.tan(FOV / 2 * Math.PI / 180);
let renderer, ants, sc, col, ev, scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(FOV, 1, 1, 400), dpr = Math.min(devicePixelRatio || 1, 2.5), W2 = 1, H2 = 1;

// ---------- camera ----------
const view = { x: 0, y: -7, h: 38, vx: 0, vy: 0, to: null, follow: null };
const maxH = () => Math.min(66, (W.HW - 1) * 2 / (W2 / H2));
function limit() { view.h = clamp(view.h, 3.2, maxH()); const hw = view.h * W2 / H2 / 2, m = Math.max(0, W.HW - .6 - hw); view.x = clamp(view.x, -m, m); const lo = W.BOT + 2 + view.h / 2, hi = Math.max(lo, 15 - view.h * .22); view.y = clamp(view.y, Math.min(lo, hi), hi); }
function fly(x, y, h) { view.follow = null; card(null); view.vx = view.vy = 0; const s = { x: view.x, y: view.y, h: view.h, t: 0 }, d = Math.hypot(x - view.x, y - view.y); view.to = { s, x, y, h, T: calm ? .01 : clamp(.7 + d / 30, .9, 2.1) }; }
const HOME = () => ({ x: W2 < H2 ? 1 : 1.5, y: W2 < H2 ? -8.5 : -7.5, h: Math.min(maxH(), W2 < H2 ? 42 : 38) });
function resize() { W2 = canvas.clientWidth || innerWidth; H2 = canvas.clientHeight || innerHeight; renderer.setPixelRatio(dpr); renderer.setSize(W2, H2, false); cam.aspect = W2 / H2; limit(); }
const toWorld = (px, py) => [view.x + (px / W2 - .5) * view.h * W2 / H2, view.y - (py / H2 - .5) * view.h];
function moveCam(dt) {
  if (view.to) { const o = view.to, s = o.s; s.t += dt / o.T; const k = ss(0, 1, s.t); view.x = lerp(s.x, o.x, k); view.y = lerp(s.y, o.y, k); view.h = Math.exp(lerp(Math.log(s.h), Math.log(o.h), k)) * (1 + .12 * Math.sin(k * Math.PI)); if (s.t >= 1) view.to = null; }
  else if (view.follow) { const a = view.follow, k = 1 - Math.exp(-dt * 3.5); if (!col.ants.includes(a)) { view.follow = null; card(null); } else { view.x = lerp(view.x, a.p[0], k); view.y = lerp(view.y, a.p[1] + view.h * .06, k); if (view.fh) { view.h = lerp(view.h, view.fh, k * .6); if (Math.abs(view.h - view.fh) < .1) view.fh = 0; } } }
  else if (!ptr.size) { view.x += view.vx * dt; view.y += view.vy * dt; const k = Math.exp(-dt * 4); view.vx *= k; view.vy *= k; }
  limit(); const d = view.h / 2 / TAN, sh = calm ? 0 : ev.shake * .12; cam.position.set(view.x + Math.sin(U.uTime.value * 61) * sh, view.y + Math.sin(U.uTime.value * 47) * sh, d); cam.near = Math.max(.5, d - 4); cam.far = d + 110; cam.updateProjectionMatrix();
}

// ---------- touch, mouse, wheel, keys ----------
const ptr = new Map(); let moved = 0, pinch = 0;
canvas.addEventListener('pointerdown', e => { canvas.setPointerCapture(e.pointerId); ptr.set(e.pointerId, [e.clientX, e.clientY, performance.now()]); if (ptr.size === 1) moved = 0; else moved = 99; pinch = 0; view.to = null; view.vx = view.vy = 0; });
canvas.addEventListener('pointermove', e => {
  const p = ptr.get(e.pointerId); if (!p) return; const u = view.h / H2, t = performance.now(), dx = e.clientX - p[0], dy = e.clientY - p[1]; moved += Math.hypot(dx, dy);
  if (ptr.size === 1) { if (moved > 6) { if (view.follow) { view.follow = null; card(null); } view.x -= dx * u; view.y += dy * u; const q = Math.max(8, t - p[2]) / 1000; view.vx = lerp(view.vx, -dx * u / q, .4); view.vy = lerp(view.vy, dy * u / q, .4); } p[0] = e.clientX; p[1] = e.clientY; p[2] = t; }
  else { p[0] = e.clientX; p[1] = e.clientY; const [a, b] = [...ptr.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]), mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2; if (pinch) { zoom(pinch.d / d, mx, my); if (!view.follow) { view.x -= (mx - pinch.x) * u; view.y += (my - pinch.y) * u; } } pinch = { d, x: mx, y: my }; }
});
const up = e => { if (!ptr.delete(e.pointerId)) return; pinch = 0; if (e.type === 'pointerup' && moved < 7 && !ptr.size) tap(e.clientX, e.clientY); if (ptr.size) view.vx = view.vy = 0; };
canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);
function zoom(k, px = W2 / 2, py = H2 / 2) { view.fh = 0; const a = toWorld(px, py); view.h = clamp(view.h * k, 3.2, maxH()); if (!view.follow) { const b = toWorld(px, py); view.x += a[0] - b[0]; view.y += a[1] - b[1]; } }
canvas.addEventListener('wheel', e => { e.preventDefault(); view.to = null; zoom(Math.exp(clamp(e.deltaY, -120, 120) * (e.ctrlKey ? .009 : .0016)), e.clientX, e.clientY); }, { passive: false });
canvas.addEventListener('keydown', e => { const s = view.h * .12, k = { ArrowLeft: [-s, 0], ArrowRight: [s, 0], ArrowUp: [0, s], ArrowDown: [0, -s] }[e.key]; if (k) { view.follow = null; view.to = null; card(null); view.x += k[0]; view.y += k[1]; } else if (e.key === '+' || e.key === '=') zoom(.85); else if (e.key === '-') zoom(1.18); else if (e.key === 'Escape' && view.follow) { view.follow = null; card(null); } else return; e.preventDefault(); });
function tap(px, py) {
  let best = null, m = 34; const v = new THREE.Vector3(); for (const a of col.ants) { v.set(a.p[0], a.p[1], a.p[2]).project(cam); const d = Math.hypot((v.x * .5 + .5) * W2 - px, (.5 - v.y * .5) * H2 - py) - a.s * H2 / view.h * .3; if (d < m) { m = d; best = a; } }
  if (best) follow(best); else if (view.follow) { view.follow = null; card(null); }
}
function follow(a) { view.to = null; view.follow = a; view.fh = Math.min(view.h, a.queen ? 9 : 8); card(a); }

// ---------- words on screen ----------
let cardT = 0;
function card(a) { const c = $('#card'); if (!a) { c.hidden = true; $('#follow').setAttribute('aria-pressed', 'false'); return; } const d = col.describe(a); $('#cardT').textContent = d.title; $('#cardS').textContent = d.size + ' mm'; $('#cardP').textContent = d.text; c.hidden = false; $('#news').hidden = true; $('#follow').setAttribute('aria-pressed', 'true'); }
let newsT = 0, newsAt = null; function say(text, at) { newsAt = at; $('#newsP').textContent = text; $('#news').hidden = false; $('#watch').hidden = !at; newsT = 26; }
$('#watch').onclick = () => { const p = typeof newsAt === 'function' ? newsAt() : newsAt; $('#news').hidden = true; if (p) fly(p[0], p[1], Math.min(maxH(), W2 < H2 ? 19 : 14)); };
$('#newsX').onclick = () => $('#news').hidden = true; $('#cardX').onclick = () => { view.follow = null; card(null); canvas.focus(); };
$('#all').onclick = () => { const o = HOME(); fly(o.x, o.y, o.h); };
$('#queen').onclick = () => { const q = col.queen.p; fly(q[0], q[1], W2 < H2 ? 13 : 10); };
$('#top').onclick = () => fly(W2 < H2 ? 6 : 5, W2 < H2 ? 2.5 : 1.5, W2 < H2 ? 24 : 15);
$('#follow').onclick = () => { if (view.follow) { view.follow = null; card(null); return; } const l = col.ants.filter(a => a.carry?.k === 'leaf'), m = l.length ? l : col.ants.filter(a => a.v > 0); follow(m.sort((a, b) => Math.hypot(a.p[0] - view.x, a.p[1] - view.y) - Math.hypot(b.p[0] - view.x, b.p[1] - view.y))[Math.random() * Math.min(5, m.length) | 0]); };
$('#in').onclick = () => zoom(.72); $('#out').onclick = () => zoom(1.38);
$('#about').onclick = () => $('#info').showModal(); $('#infoX').onclick = () => $('#info').close(); $('#info').onclick = e => { if (e.target === $('#info')) $('#info').close(); };
const F = c => Math.round(c * 9 / 5 + 32);
function hud() {
  const d = local(), h = d.getUTCHours(); $('#time').textContent = `${h % 12 || 12}:${String(d.getUTCMinutes()).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}`;
  const age = Math.round((Date.now() - wx.at) / 6e4); $('#wx').textContent = `${F(wx.temp)}°F, ${wx.text.toLowerCase()}`;
  $('#wxs').textContent = wx.preview ? 'Preview weather, not live' : wx.live ? (age > 25 ? `Live weather, checked ${age} min ago` : 'Live weather') : wx.cached ? `Last weather received ${age} min ago` : 'Live weather is unreachable. Showing a typical day.'; $('#wxs').classList.toggle('off', !wx.live);
  const out = col.ants.filter(a => a.trip).length; $('#busy').textContent = wx.rain > .3 ? 'Rain: foragers are sheltering' : `${out} foragers out, ${col.stats.leaves} piece${col.stats.leaves === 1 ? '' : 's'} brought in`;
  if (view.follow) card(view.follow);
}

// ---------- light from the real sun, moon and clouds ----------
const S = { rain: 0, cloud: .4, wind: 7, wet: .3, fog: 0 }; let flash = 0, nextBolt = 4, skyT = 0, sk = sky(), raining = false;
function light(dt, snap) {
  const k = snap ? 1 : 1 - Math.exp(-dt / 6), fog = wx.code === 45 || wx.code === 48 ? 1 : 0; S.rain = lerp(S.rain, wx.rain, k); S.cloud = lerp(S.cloud, wx.cloud / 100, k); S.wind = lerp(S.wind, wx.wind, k); S.wet = lerp(S.wet, clamp(wx.wet, 0, 1), k * .5); S.fog = lerp(S.fog, fog, k);
  if ((skyT -= dt) <= 0) { sk = sky(); skyT = 5; }
  const e = sk.sun[1], day = ss(-.13, .22, e), direct = ss(-.01, .16, e) * (1 - .9 * S.cloud ** 1.7) * (1 - ss(.5, 4, S.rain) * .7), gold = 1 - ss(.02, .42, e), moon = Math.max(0, sk.moon[1]) * sk.lit * (1 - day) * (1 - S.cloud * .75);
  const night = 1 - day, v = U; const sd = e > -.06 ? sk.sun : sk.moon[1] > .05 ? sk.moon : [.3, .8, .5]; v.uSunDir.value.set(sd[0], Math.max(.16, sd[1]), sd[2]).normalize();
  const s = 3 * direct; v.uSunCol.value.set(s * (1 - .02 * gold) + moon * .3, s * lerp(.93, .6, gold) + moon * .37, s * lerp(.82, .28, gold) + moon * .5);
  const c = S.cloud, dim = 1 - .42 * ss(1, 9, S.rain); v.uSkyCol.value.set((lerp(.5, .78, c) * day + .05 * gold * day) * dim + (1 - day) * .075 + moon * .07, (lerp(.62, .8, c) * day) * dim + (1 - day) * .095 + moon * .09, (lerp(.8, .82, c) * day) * dim + (1 - day) * .135 + moon * .13);
  const z = sc.SK.uZen.value, o = sc.SK.uHor.value, g = gold * ss(-.2, .02, e); z.set(lerp(.006, lerp(.1, .42, c * .8), day), lerp(.01, lerp(.26, .46, c * .8), day), lerp(.03, lerp(.62, .52, c * .8), day)).multiplyScalar(dim); o.set(lerp(.02, .5, day) + g * .42 * (1 - c * .6), lerp(.028, .62, day) + g * .03, lerp(.06, .72, day) - g * .28 * day).multiplyScalar(dim);
  sc.SK.uNight.value = night; sc.SK.uCloud.value = c; sc.SK.uRain.value = clamp(S.rain / 6, 0, 1); sc.SK.uCloudT.value += dt * (.0015 + S.wind * .00035); sc.SK.uMoon.value.set(sk.moon[0], sk.moon[2] > -.95 ? sk.moon[1] : -1, 0, sk.lit); sc.SK.uWax.value = sk.waxing ? 1 : -1;
  v.uShade.value = .1 + .42 * clamp(direct * 1.3, 0, 1); v.uWind.value = calm ? .15 : clamp(S.wind / 9 * (1 + .5 * Math.sin(v.uTime.value * .31) * Math.sin(v.uTime.value * .13)), .12, 4.5); v.uWet.value = clamp(Math.max(S.wet, S.rain * .6), 0, 1); v.uHaze.value = clamp(S.fog * .9 + S.rain * .055 + (wx.rh > 92 ? .12 : 0), 0, 1);
  const lamp = lerp(.8, 1, day) * (1 - .38 * ev.dim); v.uLampCol.value.set(1.02 * lamp, .93 * lamp, .8 * lamp); v.uDay.value.copy(v.uSkyCol.value).multiplyScalar(.5).addScaledVector(v.uSunCol.value, .1);
  if (wx.code >= 95) { if ((nextBolt -= dt) <= 0) { flash = 1; nextBolt = 6 + Math.random() * 22; } } flash = Math.max(0, flash - dt * 2.1); const fl = flash > 0 ? (flash > .8 || flash < .62 && flash > .5 ? 1 : flash * .4) * (calm ? .12 : .8) : 0; v.uFlash.value = fl; if (fl) v.uSkyCol.value.addScalar(fl * .9);
  sc.rain.set(S.rain < .05 ? 0 : .12 + S.rain / 7, view.x, view.h * W2 / H2);
  col.temp = wx.temp; col.rain = wx.rain; col.light = day; const H = hour(), leaf = ss(5.9, 8.5, H) * (.55 + .45 * ss(9, 13.5, H)) * (1 - ss(15.5, 19, H) * .97), heat = clamp(1 - Math.abs(wx.temp - 28) / 16, .2, 1); col.act = Math.max(.09, leaf * heat); col.dry = [1, 1, 1, .8, .3, .1, .1, .1, .1, .1, .2, .7][local().getUTCMonth()];
  if (wx.rain > .3 !== raining) { raining = !raining; if (!snap) { if (raining) { col.shelter(); say('Rain has started in Gamboa. Foragers are dropping their loads and running for the nest.', [0, 2]); } else say('The rain has let up. Foragers will be heading back out.', [0, 2]); } }
}

// ---------- digging goes on for real, day after day ----------
let start = now(); try { start = +localStorage.getItem('antcolony.start') || start; localStorage.setItem('antcolony.start', start); } catch { }
function dig(first) { const p = .32 + (now() - start) / 864e5 / 5; let ch = false; W.DIGS.forEach(d => { d.prog = clamp(p - d.i, 0, 1); if (d.prog > 0 && (first || d.prog - d.stamped > .004)) { W.carveDig(d); ch = true; } }); col.site = W.DIGS.find(d => d.prog < 1 && d.prog > 0) || null; if (ch) sc.upload(); }

// ---------- hand everything to the graphics card ----------
const hue = { soil: [.17, .077, .034], waste: [.11, .085, .055], fungus: [.5, .48, .4], clod: [.16, .075, .035] };
function put(n, p, f, u, s, ph, hs, amp, tint, an, gs, day, occ) { const b = ants.buf; b.P.setXYZW(n, p[0], p[1], p[2], s); b.F.setXYZW(n, f[0], f[1], f[2], ph); b.U.setXYZW(n, u[0], u[1], u[2], hs); b.M.setXYZW(n, amp, tint, an, gs); b.L.setXY(n, day, occ); }
function draw(time) {
  const hw = view.h * W2 / H2 / 2 + 3, hh = view.h / 2 + 4, seen = (x, y) => Math.abs(x - view.x) < hw * 1.15 && Math.abs(y - view.y) < hh * 1.15; let n = 0; const P = sc.pieces, B = sc.loose; P.begin(); B.begin();
  for (const a of col.ants) {
    if (a.by) { const c = a.by, p = c.p; a.p[0] = p[0] + c.f[0] * .75 * c.s + c.u[0] * .12; a.p[1] = p[1] + c.f[1] * .75 * c.s + c.u[1] * .12; a.p[2] = p[2] + c.f[2] * .75 * c.s + c.u[2] * .12; a.f = [...c.f]; a.u = [...c.u]; a.day = c.day; a.occ = c.occ; }
    const { p, f, u, s } = a; if (!seen(p[0], p[1]) || n > MAXA - 3) continue; put(n++, p, f, u, s, a.phase, a.hs, a.amp, a.dead ? 2 : a.tint, a.ant, a.gs, a.day, a.occ);
    const c = a.carry; if (!c) continue; const mx = p[0] + f[0] * .47 * s + u[0] * .17 * s, my = p[1] + f[1] * .47 * s + u[1] * .17 * s, mz = p[2] + f[2] * .47 * s + u[2] * .17 * s;
    if (c.k === 'leaf') { const w = Math.sin(time * 5 + a.id) * .12 * a.amp, l = norm([u[0] - f[0] * .5, u[1] - f[1] * .5, u[2] - f[2] * .5 + w]); P.add(mx, my, mz, c.r, f, l, c.kind, c.seed, a.day, c.brown, 0, a.occ); if (a.rider) put(n++, [mx + l[0] * c.r * 1.72, my + l[1] * c.r * 1.72, mz + l[2] * c.r * 1.72], f, l, .27, 0, 1, .05, .9, .9, 1, a.day, a.occ); }
    else if (c.k === 'brood') { const b = c.b; b.x = a.cx; b.y = a.cy; B.add(mx + f[0] * .05, my + f[1] * .05, mz + .03, b.r, u[0], u[1], u[2], b.type ? 1.9 : 1.3, [.78, .72, .58], 0, b.seed, .05, a.occ, 1); }
    else if (c.k !== 'corpse') B.add(mx + f[0] * .05, my + f[1] * .05, mz + f[2] * .05, c.r || .14, 1, 0, 0, 1, hue[c.k], a.day, c.seed || .3, .85, a.occ);
  }
  if (ev.swarm) for (const f of ev.swarm) { put(n++, [f.x, f.y, f.z], [f.f, 0, 0], [0, 1, 0], .4, 0, .9, 0, -1, .2, 1, 1, 1); P.add(f.x, f.y + .08, f.z, .27, [0, 0, 1], norm([-f.f, .6, .3]), 5, f.seed, 1, 2, 0, 1); }
  ants.draw(n, H2 * dpr / view.h);
  for (const b of col.brood) if (!b.by && seen(b.x, b.y)) { const z = W.wallZ(W.CH[b.c], b.x, b.y); B.add(b.x, b.y, z + b.r * .6, b.r, Math.cos(b.a), Math.sin(b.a), 0, b.type ? 1.95 : 1.35, b.type === 2 ? [.66, .55, .36] : [.8, .75, .62], 0, b.seed, .05, .8, b.type ? 1 : 0); }
  for (const d of col.dropped) if (seen(d.x, d.y)) { const k = 1 - d.age / d.life; P.add(d.x, d.y, d.z + .03, d.r * (.3 + .7 * k), [Math.cos(d.ang), Math.sin(d.ang), .3], norm([-Math.sin(d.ang), Math.cos(d.ang), .5]), d.kind, d.seed, 0, d.brown, 0, .85 * (.5 + .5 * k)); }
  for (const d of col.ground || []) P.add(d.x, d.y + .03, d.z, d.r, [Math.cos(d.ang), .05, Math.sin(d.ang)], norm([-Math.sin(d.ang), .2, Math.cos(d.ang)]), d.kind, d.seed, 1, d.brown, 0, 1);
  const b = col.bloom; if (b) { const gy = G(b.x, b.z) + b.y; for (const q of ev.petals) { const t = q.a + (b.spin || 0), r = q.r * (q.k || 1); P.add(b.x + (b.ox || 0), gy, b.z, r, norm([-Math.sin(t), 0, Math.cos(t)]), norm([Math.cos(t), .55, Math.sin(t)]), 3, q.seed, 1, 2, 0, 1); } if (ev.petals.length) B.add(b.x + (b.ox || 0), gy + .12, b.z, .2, 0, 1, 0, 1.5, [.75, .6, .2], 1, .4, .6); }
  for (const q of ev.parts) B.add(q.x, q.y, q.z, q.r, 1, 0, 0, 1, q.col, q.y > -1 ? 1 : 0, q.seed, .8); for (const q of ev.clods) if (!q.by) B.add(q.x, q.y, q.z, q.r, 1, 0, 0, 1.1, hue.clod, 0, q.seed, .9, .9);
  P.end(); B.end(); const L = sc.bigLeaf, l = col.leaf, fall = l.y > 0 ? Math.sin(l.y * 1.1) : 0; L.begin(); if (!l.fall || l.y > 0) L.add(l.x + fall * 1.5, G(l.x, l.z) + 1.15 + l.y, l.z - .5, 2.3, norm([.18, .95, -.3 + fall * .5]), norm([.96, .08 + fall * .4, .1]), 0, l.seed, 1, 0, Math.floor(Math.min(9, l.cut)), 1); L.end();
  for (const g of sc.gardens) { g.m.visible = seen(g.g.c.x, g.g.c.y); g.update(); }
}

// ---------- go ----------
let last = 0, acc = 0, slow = 0, hudT = 0, digT = 60, wxT = 600, running = true;
function frame(t) {
  requestAnimationFrame(frame); if (!running) return; const raw = Math.min(.5, (t - last) / 1000 || .016); last = t; const dt = Math.min(.05, raw); U.uTime.value = (U.uTime.value + dt) % 3600;
  col.step(dt); ev.step(dt, view); sc.puffs.step(dt); light(dt); moveCam(dt); draw(U.uTime.value); renderer.render(scene, cam);
  if ((hudT -= raw) <= 0) { hudT = .5; hud(); } if (newsT > 0 && (newsT -= raw) <= 0) $('#news').hidden = true; if ((digT -= raw) <= 0) { digT = 120; dig(); } if ((wxT -= raw) <= 0) { wxT = 600; refresh(); }
  slow = lerp(slow, raw > .03 ? 1 : 0, .02); if (slow > .6 && dpr > 1 && !Q.has('test')) { dpr = Math.max(1, dpr * .8); slow = 0; resize(); }
}
async function main() {
  renderer = new THREE.WebGLRenderer({ canvas, antialias: true, stencil: true, powerPreference: 'high-performance' }); resize();
  const wait = refresh(); sc = await buildScene(scene); ants = antSystem(scene, U); col = new Colony(); col.onDrop = (a, k) => sc.settle(a.p[0] + a.f[0] * .5 * a.s, G(a.p[0] + a.f[0] * .5 * a.s, Math.min(-.1, a.p[2])) + .04, Math.min(-.1, a.p[2] + a.f[2] * .5 * a.s), a.carry?.r || .08, k);
  ev = new Events(col, sc, say); await Promise.race([wait, new Promise(r => setTimeout(r, 3500))]); dig(true); raining = wx.rain > .3; light(0, true); col.hush = true; for (let i = 0; i < 1100; i++) col.step(.12); col.hush = false; col.stats = { leaves: 0, trash: 0, soil: 0 };
  Object.assign(view, HOME()); if (Q.has('event')) { const n = Q.get('event'); ev.next = 2; const s = ev.start.bind(ev); ev.start = k => { ev.start = s; s(ev[n] ? n : k); }; }
  addEventListener('resize', resize); document.addEventListener('visibilitychange', () => { running = !document.hidden; last = performance.now(); if (running && Date.now() - wx.at > 6e5) refresh(); }); canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); location.reload(); });
  if (Q.has('test')) window.T = { view, col, ev, sc, wx, W, U, ants, fly, follow, renderer, step(s) { for (let t = 0; t < s; t += .05) { col.step(.05); ev.step(.05, view); sc.puffs.step(.05); } } };
  hud(); requestAnimationFrame(t => { last = t; frame(t); requestAnimationFrame(() => { $('#load').classList.add('gone'); document.body.classList.add('ready'); }); });
}
main().catch(e => { console.error(e); $('#load').innerHTML = '<p>The colony couldn’t load. Check your connection and reload the page.</p>'; });
