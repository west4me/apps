import * as THREE from '../timewalk/three.module.min.js';
import { OrbitControls } from './OrbitControls.js?v=1';
import * as C from './cottage.js?v=1';

const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)], { D, ftin } = C;
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, canvas = $('#view');
const V = p => new THREE.Vector3(p[0] - 6, p[2], 6 - p[1]);       // plan feet to scene
let renderer;
try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: false }); }
catch { const r = $('#readout'); r.hidden = false; r.textContent = 'This browser can’t show 3D. The framing plans still open from the download button.'; throw new Error('no webgl'); }
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.localClippingEnabled = true;
const scene = new THREE.Scene(); scene.background = new THREE.Color('#dfe5dc'); scene.fog = new THREE.Fog('#dfe5dc', 70, 150);
const cam = new THREE.PerspectiveCamera(32, 1, .5, 300), ctl = new OrbitControls(cam, canvas);
ctl.enableDamping = !calm; ctl.dampingFactor = .09; ctl.maxPolarAngle = Math.PI * .53; ctl.minDistance = 8; ctl.maxDistance = 90; ctl.target.set(0, 9, 0);
scene.add(new THREE.HemisphereLight('#f3f7ff', '#a9a88e', 2.1));
const fill = new THREE.DirectionalLight('#dfe9ff', 1.1); fill.position.set(-20, 14, -24); scene.add(fill);
const sun = new THREE.DirectionalLight('#fff0d8', 2.6); sun.position.set(18, 32, 22); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -.0006; sun.shadow.normalBias = .03;
Object.assign(sun.shadow.camera, { left: -20, right: 20, top: 24, bottom: -14, near: 5, far: 80 }); scene.add(sun);
const ground = new THREE.Mesh(new THREE.CircleGeometry(140, 64), new THREE.MeshStandardMaterial({ color: '#b9c3ab', roughness: 1 })); ground.rotation.x = -Math.PI / 2; ground.position.y = -1.6; ground.receiveShadow = true; scene.add(ground);

const clip = [new THREE.Plane(new THREE.Vector3(0, -1, 0), 21.5)];
const mat = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: .88, side: THREE.DoubleSide, clippingPlanes: clip, flatShading: true, ...o });

/* ---------- framing ---------- */
const COL = { floor: '#a98a58', walls: '#d9b06c', loft: '#b98d4a', gables: '#e3c48b', roof: '#c9964f', dormer: '#dca77a', tower: '#7fa08a', turret: '#8f9dbb', porch: '#c98f7a', chimney: '#a7a29a' };
const frame = new THREE.Group(), byLayer = {}; scene.add(frame);
const lineMat = new THREE.LineBasicMaterial({ color: '#3b2f1c', transparent: true, opacity: .55, clippingPlanes: clip });
function prism(m) {
  const n = m.pts.length, c = C.corners(m).map(V), pos = [], tri = (a, b, d) => pos.push(...c[a].toArray(), ...c[b].toArray(), ...c[d].toArray());
  for (let i = 1; i < n - 1; i++) { tri(0, i, i + 1); tri(n, n + i + 1, n + i); }
  for (let i = 0; i < n; i++) { const j = (i + 1) % n; tri(i, n + i, n + j); tri(i, n + j, j); }
  const edges = []; for (let i = 0; i < n; i++) { const j = (i + 1) % n; for (const [a, b] of [[i, j], [n + i, n + j], [i, n + i]]) edges.push(...c[a].toArray(), ...c[b].toArray()); }
  return { pos, edges };
}
const geo = (arr, norm = true) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(arr, 3)); if (norm) g.computeVertexNormals(); return g; };
for (const [id] of C.layers) {
  const pos = [], ed = [], own = [];
  for (const m of C.members) if (m.layer === id) { const p = prism(m); for (let i = 0; i < p.pos.length / 9; i++) own.push(m); for (const v of p.pos) pos.push(v); for (const v of p.edges) ed.push(v); }
  if (id === 'floor') for (const [x, y] of C.piers) { const c = V([x, y, 0]), g = new THREE.CylinderGeometry(.42, .42, .6, 16).toNonIndexed(); g.translate(c.x, -1.7, c.z); for (const v of g.attributes.position.array) pos.push(v); for (let i = 0; i < g.attributes.position.count / 3; i++) own.push({ name: 'Pier', size: '10 inch round', len: 0, layer: 'floor' }); }
  const g = new THREE.Group(), me = new THREE.Mesh(geo(pos), mat(COL[id])); me.castShadow = me.receiveShadow = true; me.userData.own = own; g.add(me, new THREE.LineSegments(geo(ed, false), lineMat)); frame.add(g); byLayer[id] = { g, me };
}

/* ---------- outside ---------- */
const skinG = new THREE.Group(); scene.add(skinG);
function tile(draw, w = 256, h = 256) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; }
let seed = 7; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
const shingle = (base, v) => tile((x, w, h) => { const n = 6, r = h / n, s = w / 5; for (let j = 0; j <= n; j++) for (let i = -1; i < 6; i++) { const X = i * s + (j % 2) * s / 2, Y = j * r, k = ((i + 5) % 5 * 7 + (j % n) * 13) % 11 / 11; x.fillStyle = `hsl(${base[0]} ${base[1]}% ${base[2] + (k - .5) * v}%)`; x.fillRect(X, Y - r, s, r); x.fillStyle = 'rgba(0,0,0,.34)'; x.fillRect(X, Y - 3, s, 3); x.fillRect(X, Y - r, 2, r); } });
const plaster = tile((x, w, h) => { x.fillStyle = '#e2d6b9'; x.fillRect(0, 0, w, h); for (let i = 0; i < 900; i++) { x.fillStyle = rnd() > .5 ? 'rgba(255,250,232,.16)' : 'rgba(120,98,60,.07)'; x.fillRect(rnd() * w, rnd() * h, 3 + rnd() * 16, 1 + rnd() * 5); } });
const brick = tile((x, w, h) => { x.fillStyle = '#b9ada0'; x.fillRect(0, 0, w, h); for (let j = 0; j < 8; j++) for (let i = -1; i < 4; i++) { x.fillStyle = `hsl(${12 + rnd() * 10} ${26 + rnd() * 10}% ${36 + rnd() * 12}%)`; x.fillRect(i * 64 + (j % 2) * 32 + 2, j * 32 + 2, 60, 28); } });
const MAT = { roof: mat('#fff', { map: shingle([232, 15, 32], 13) }), pent: mat('#fff', { map: shingle([232, 15, 36], 12) }), onion: mat('#fff', { map: shingle([158, 20, 40], 10) }), wall: mat('#fff', { map: plaster }), chimney: mat('#fff', { map: brick }), door: mat('#8e2f20'), glass: mat('#3d5a61', { roughness: .15, metalness: .25, emissive: '#e3a545', emissiveIntensity: .22 }), cone: mat('#fff', { map: shingle([232, 15, 32], 13), flatShading: false }), round: mat('#fff', { map: plaster, flatShading: false }) };
const trim = mat('#3a3026'), sticks = [];
function flat(s) {
  const P = s.pts.map(V), e1 = P[1].clone().sub(P[0]).normalize(); let n = new THREE.Vector3(); for (let i = 1; i < P.length - 1; i++) n.add(P[i].clone().sub(P[0]).cross(P[i + 1].clone().sub(P[0]))); n.normalize();
  // u runs level, v runs up the slope, so shingle rows stay level
  let u = new THREE.Vector3(0, 1, 0).cross(n); if (u.length() < .05) u = e1; u.normalize(); const v = n.clone().cross(u), O = P[0], to = p => new THREE.Vector2(p.clone().sub(O).dot(u), p.clone().sub(O).dot(v));
  let sh = new THREE.Shape(P.map(to)); for (const h of s.holes || []) sh.holes.push(new THREE.Path(h.map(V).map(to)));
  const thick = { roof: .16, pent: .12, onion: .06, glass: 0, door: 0 }[s.kind] ?? 0, g = new THREE.ShapeGeometry(sh, 1), uv = g.attributes.uv;
  const k = s.kind === 'chimney' ? .5 : s.kind === 'wall' ? .2 : .36; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * k, uv.getY(i) * k);
  const m = new THREE.Matrix4().makeBasis(u, v, n).setPosition(O); g.applyMatrix4(m); const me = new THREE.Mesh(g, MAT[s.kind]); me.castShadow = me.receiveShadow = true; skinG.add(me);
  if (thick) { const ring = P.map((p, i) => [p, P[(i + 1) % P.length]]); for (const [a, b] of ring) sticks.push([a, b, thick * .5]); }
  if (s.kind === 'glass' || s.kind === 'door') P.forEach((p, i) => sticks.push([p, P[(i + 1) % P.length], .11]));
  if (s.kind === 'glass' && P.length === 4) for (const f of (P[0].distanceTo(P[1]) > 6 ? [.25, .5, .75] : P[0].distanceTo(P[1]) > 3 ? [1 / 3, 2 / 3] : [.5])) sticks.push([P[0].clone().lerp(P[1], f), P[3].clone().lerp(P[2], f), .06]);
}
C.skin.forEach(flat);
const rodG = new THREE.CylinderGeometry(1, 1, 1, 6), rods = new THREE.InstancedMesh(rodG, trim, sticks.length), tmp = new THREE.Object3D();
sticks.forEach(([a, b, r], i) => { tmp.position.copy(a).add(b).multiplyScalar(.5); tmp.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize()); tmp.scale.set(r, a.distanceTo(b), r); tmp.updateMatrix(); rods.setMatrixAt(i, tmp.matrix); }); rods.castShadow = true; skinG.add(rods);
{ // round turret, cone, corbel, door tube
  const t = D.tur, c = V([t.x, t.y, 0]), put = (g, m, y) => { const e = new THREE.Mesh(g, m); e.position.set(c.x, y, c.z); e.castShadow = e.receiveShadow = true; skinG.add(e); return e; };
  MAT.cone.map = MAT.roof.map.clone(); MAT.cone.map.repeat.set(6, 3); MAT.round.map = plaster.clone(); MAT.round.map.repeat.set(3, 2);
  put(new THREE.CylinderGeometry(t.r, t.r, t.z1 - t.z0, 40), MAT.round, (t.z0 + t.z1) / 2); put(new THREE.ConeGeometry(t.cone, t.tip - t.z1 + .1, 40), MAT.cone, (t.tip + t.z1) / 2 - .05); put(new THREE.CylinderGeometry(t.r, .25, 1.6, 40), MAT.round, t.z0 - .8);
  for (const [a, z] of [[20, 4], [45, 5.6], [70, 7.2]]) { const w = put(new THREE.BoxGeometry(.06, 1.67, .5), MAT.glass, z + .8), r = a * Math.PI / 180; w.position.x += Math.cos(r) * (t.r + .01); w.position.z -= Math.sin(r) * (t.r + .01); w.rotation.y = r; }
  const sh = new THREE.Shape().absellipse(0, 0, 1.68, 2.27, 0, 7), h = new THREE.Path().absellipse(0, 0, 1.52, 2.1, 0, 7); sh.holes.push(h);
  const tube = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: 1.5, bevelEnabled: false, curveSegments: 40 }), mat('#7a5a38', { flatShading: false })), o = V([D.porch.x, 12, 1.4 + 2.125]); tube.position.set(o.x, o.y, o.z - 1.5 - .0); tube.castShadow = tube.receiveShadow = true; skinG.add(tube);
  const knob = new THREE.Mesh(new THREE.SphereGeometry(.11, 16, 12), mat('#c9a14a', { metalness: .6, roughness: .35 })); knob.position.set(o.x + .95, o.y, o.z - .14); skinG.add(knob);
  const top = new THREE.Mesh(new THREE.BoxGeometry(D.chim.x1 - D.chim.x0 + .3, .25, D.chim.y1 - D.chim.y0 + .3), trim), k = V([(D.chim.x0 + D.chim.x1) / 2, (D.chim.y0 + D.chim.y1) / 2, D.top - .125]); top.position.copy(k); skinG.add(top);
}
/* ---------- person ---------- */
const man = new THREE.Group(); { const m = mat('#2f4a57', { flatShading: false }), a = (g, y, x = 0) => { const e = new THREE.Mesh(g, m); e.position.set(x, y, 0); e.castShadow = true; man.add(e); }; a(new THREE.SphereGeometry(.36, 20, 16), 5.3); a(new THREE.CapsuleGeometry(.5, 1.5, 6, 16), 3.75); a(new THREE.CapsuleGeometry(.22, 2.3, 6, 12), 1.38, -.25); a(new THREE.CapsuleGeometry(.22, 2.3, 6, 12), 1.38, .25); man.position.copy(V([4.5, -4.5, -1.6])); man.visible = false; scene.add(man); }

/* ---------- size labels ---------- */
const labels = $('#labels'), tags = [], dimG = new THREE.Group(); scene.add(dimG);
const red = new THREE.LineBasicMaterial({ color: '#a8321b' });
function tag(text, at, cls = '', sides) { const e = document.createElement('span'); e.textContent = text; e.className = cls; labels.append(e); const t = { e, at, sides }; tags.push(t); return t; }
function dim(a, b, tick, text, sides) {
  const A = V(a), B = V(b), t = V([6 + tick[0], 6 + tick[1], tick[2]]).multiplyScalar(.25), p = [A, B, A.clone().add(t), A.clone().sub(t), B.clone().add(t), B.clone().sub(t)], l = new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(p), red);
  dimG.add(l); const g = tag(text ?? ftin(A.distanceTo(B), 2), A.clone().lerp(B, .5), '', sides); g.line = l;
}
dim([0, -3, 0], [12, -3, 0], [0, 1, 0], null, 'S'); dim([15.6, 0, 0], [15.6, 12, 0], [1, 0, 0], null, 'E'); dim([12, 16.5, 0], [0, 16.5, 0], [0, 1, 0], null, 'N'); dim([-3, 12, 0], [-3, 0, 0], [1, 0, 0], null, 'W');
dim([-3, -3, 0], [-3, -3, D.top], [1, 1, 0], `${ftin(D.top)} chimney`, 'SW'); dim([-1.9, -1.9, 0], [-1.9, -1.9, D.ridge], [1, 1, 0], `${ftin(D.ridge)} ridge`, 'SW');
dim([16.5, 13.5, 0], [16.5, 13.5, D.tur.tip], [1, 1, 0], `${ftin(D.tur.tip)} turret`, 'EN'); dim([15.6, -1, 0], [15.6, -1, D.hex.top + 4 * D.hex.dz], [1, 1, 0], `${ftin(D.hex.top + 4 * D.hex.dz)} onion`, 'S');
dim([-2, 15.6, 0], [-2, 15.6, D.deck2], [1, 1, 0], `${ftin(D.deck2)} loft floor`, 'NW');

/* ---------- state ---------- */
let mode = 'done', dimsOn = true, taping = false, picks = [], tapeObj = [], sel = null, dirty = true;
const redraw = () => { dirty = true; }, press = (b, v) => b.setAttribute('aria-pressed', v);
function setMode(m) {
  mode = m; $$('[data-mode]').forEach(b => press(b, b.dataset.mode === m)); frame.visible = m !== 'done'; skinG.visible = m !== 'frame';
  for (const k in MAT) { const M = MAT[k], g = m === 'both'; M.transparent = g; M.opacity = g ? .2 : 1; M.depthWrite = !g; M.needsUpdate = true; } trim.transparent = m === 'both'; trim.opacity = m === 'both' ? .35 : 1; trim.needsUpdate = true;
  skinG.traverse(o => { if (o.isMesh) o.castShadow = m === 'done'; }); $('#layers').classList.toggle('off', m === 'done'); if (m === 'done') select(null); redraw();
}
const read = h => { const r = $('#readout'); r.hidden = !h; r.replaceChildren(); if (h) { const b = document.createElement('b'); b.textContent = h[0]; r.append(b, h[1]); } };
const hi = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial({ color: '#a8321b', side: THREE.DoubleSide, clippingPlanes: clip, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })); hi.visible = false; scene.add(hi);
function select(m) {
  sel = m; hi.visible = !!m && !!m.pts; if (m?.pts) { hi.geometry.dispose(); hi.geometry = geo(prism(m).pos); }
  if (m) { const base = m.name, n = C.members.filter(k => k.name === base && k.size === m.size && Math.abs(k.len - m.len) < .006).length; read([base, m.pts ? `${m.size}${m.size === 'ply' ? '' : ' lumber'}, ${ftin(m.len)} long at its longest. ${n} like this.` : `${m.size} concrete.`]); } else if (!taping) read(null);
  redraw();
}
function clearTape() { tapeObj.forEach(o => { if (o.e) { o.e.remove(); tags.splice(tags.indexOf(o), 1); } else scene.remove(o); }); tapeObj = []; picks = []; }
const dotG = new THREE.SphereGeometry(.13, 16, 12), dotM = new THREE.MeshBasicMaterial({ color: '#1c2721', depthTest: false });
function tapePoint(p) {
  if (picks.length === 2) clearTape(); picks.push(p); const d = new THREE.Mesh(dotG, dotM); d.position.copy(p); d.renderOrder = 5; scene.add(d); tapeObj.push(d);
  if (picks.length === 1) read(['First point set', 'Now pick the second point.']);
  else {
    const [a, b] = picks, l = new THREE.Line(new THREE.BufferGeometry().setFromPoints(picks), new THREE.LineBasicMaterial({ color: '#1c2721', depthTest: false })); l.renderOrder = 5; scene.add(l); const L = a.distanceTo(b); tapeObj.push(l, tag(ftin(L), a.clone().lerp(b, .5), 'tape'));
    read([ftin(L), `Up ${ftin(Math.abs(a.y - b.y))}, across ${ftin(Math.hypot(a.x - b.x, a.z - b.z))}. On the cardboard model: ${(L / 2).toFixed(2)} inches.`]);
  } redraw();
}
const ray = new THREE.Raycaster();
function hit(ev) {
  const r = canvas.getBoundingClientRect(); ray.setFromCamera(new THREE.Vector2((ev.clientX - r.left) / r.width * 2 - 1, 1 - (ev.clientY - r.top) / r.height * 2), cam);
  const list = []; if (frame.visible) for (const k in byLayer) if (byLayer[k].g.visible) list.push(byLayer[k].me); if (mode === 'done') skinG.children.forEach(o => list.push(o)); if (taping) list.push(ground);
  return ray.intersectObjects(list, false).find(h => h.object === ground || h.point.y <= clip[0].constant + .001);
}
const snaps = [...new Map(C.skin.flatMap(s => s.pts.length < 9 ? s.pts : []).concat(C.members.flatMap(C.corners)).map(p => [p.map(v => v.toFixed(2)).join(), V(p)])).values()];
const skinSnaps = C.skin.flatMap(s => s.pts.length < 9 ? s.pts.map(V) : []);
function snap(p) { let best = null, d = mode === 'done' ? .45 : .3; for (const s of mode === 'done' ? skinSnaps : snaps) { const k = s.distanceTo(p); if (k < d && s.y <= clip[0].constant) { d = k; best = s; } } return (best || p).clone(); }
let down = null; canvas.addEventListener('pointerdown', e => { down = [e.clientX, e.clientY, e.isPrimary]; tween = null; });
canvas.addEventListener('pointerup', e => { if (!down || !e.isPrimary || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 6) return; down = null; const h = hit(e); if (taping) { if (h) tapePoint(snap(h.point)); return; } if (mode === 'done') return; select(h ? h.object.userData.own?.[h.faceIndex] : null); });

/* ---------- controls ---------- */
$$('[data-mode]').forEach(b => b.onclick = () => setMode(b.dataset.mode));
$('#dims').onclick = e => { dimsOn = !dimsOn; press(e.currentTarget, dimsOn); dimG.visible = dimsOn; redraw(); };
$('#tape').onclick = e => { taping = !taping; press(e.currentTarget, taping); document.body.classList.toggle('taping', taping); select(null); clearTape(); read(taping ? ['Tape measure', 'Pick two points. It grabs the nearest corner.'] : null); redraw(); };
$('#person').onclick = e => { man.visible = !man.visible; press(e.currentTarget, man.visible); read(man.visible ? ['Person for scale', '5 feet 8 inches tall, standing on the ground.'] : null); redraw(); };
$('#slice').oninput = e => { const v = +e.target.value; clip[0].constant = v; $('#sliceOut').textContent = v >= 21.5 ? 'full height' : ftin(v); e.target.setAttribute('aria-valuetext', $('#sliceOut').textContent); redraw(); };
for (const [id, name] of C.layers) { const l = document.createElement('label'), i = document.createElement('input'), s = document.createElement('i'), c = document.createElement('small'); i.type = 'checkbox'; i.checked = true; s.style.background = COL[id]; c.textContent = `${C.members.filter(m => m.layer === id).length} pieces`; l.append(i, s, name, c); i.onchange = () => { byLayer[id].g.visible = i.checked; if (sel?.layer === id) select(null); if (mode === 'done') setMode('frame'); redraw(); }; $('#layers').append(l); }
for (const o of [...C.openings].sort((a, b) => a.id.localeCompare(b.id))) { const r = $('#ops tbody').insertRow(); for (const t of [`${o.id} ${o.what}`, `${ftin(o.w, 2)} × ${ftin(o.h, 2)}`, o.from]) r.insertCell().textContent = t; }
const DIR = { corner: [.75, .38, .9], S: [0, .06, 1], N: [0, .06, -1], E: [1, .06, 0], W: [-1, .06, 0], top: [0, 1, .001] }; let tween = null;
const fit = () => { const a = cam.aspect, t = Math.tan(cam.fov * Math.PI / 360); return Math.max(13.4 / t, 11.5 / t / a) + 9; };
function look(v, now) { const d = new THREE.Vector3(...DIR[v]).normalize().multiplyScalar(fit()), to = new THREE.Vector3(0, W < 600 ? 7.4 : 9, 0); ctl.maxPolarAngle = Math.PI * .53; if (now || calm) { cam.position.copy(to).add(d); ctl.target.copy(to); tween = null; } else { const s = new THREE.Spherical().setFromVector3(cam.position.clone().sub(ctl.target)), e = new THREE.Spherical().setFromVector3(d); let dt = e.theta - s.theta; dt -= Math.round(dt / 2 / Math.PI) * 2 * Math.PI; tween = { s, e, dt, from: ctl.target.clone(), to, t: performance.now() }; } redraw(); }
$$('[data-v]').forEach(b => b.onclick = () => look(b.dataset.v));
canvas.addEventListener('keydown', e => { const k = e.key, s = new THREE.Spherical().setFromVector3(cam.position.clone().sub(ctl.target)); if (k === 'ArrowLeft') s.theta -= .12; else if (k === 'ArrowRight') s.theta += .12; else if (k === 'ArrowUp') s.phi -= .08; else if (k === 'ArrowDown') s.phi += .08; else if (k === '+' || k === '=') s.radius *= .92; else if (k === '-') s.radius *= 1.08; else return; e.preventDefault(); tween = null; s.phi = Math.min(Math.max(s.phi, .02), ctl.maxPolarAngle); s.radius = Math.min(Math.max(s.radius, ctl.minDistance), ctl.maxDistance); cam.position.copy(ctl.target).add(new THREE.Vector3().setFromSpherical(s)); redraw(); });

/* ---------- draw ---------- */
let W = 0, H = 0, first = true;
new ResizeObserver(() => { W = canvas.clientWidth; H = canvas.clientHeight; if (!W || !H) return; renderer.setPixelRatio(Math.min(devicePixelRatio, 2)); renderer.setSize(W, H, false); cam.aspect = W / H; cam.updateProjectionMatrix(); if (first) { first = false; look('corner', true); } redraw(); }).observe(canvas);
ctl.addEventListener('change', redraw);
const faces = { S: [0, 1], N: [0, -1], E: [1, 0], W: [-1, 0] }, p3 = new THREE.Vector3();
function place() {
  const dx = cam.position.x - ctl.target.x, dz = cam.position.z - ctl.target.z, l = Math.hypot(dx, dz) || 1, top = cam.position.y - ctl.target.y > l * 6;
  for (const t of tags) {
    let on = !t.sides || dimsOn; if (on && t.sides) { const best = Math.max(...[...t.sides].map(s => (faces[s][0] * dx + faces[s][1] * dz) / l)); on = top ? t.sides.length === 1 : t.sides.length === 1 ? best > (t.line.geometry.attributes.position.getY(1) > 1 ? .9 : .45) : best > .8 || [...t.sides].every(s => (faces[s][0] * dx + faces[s][1] * dz) / l > .2); }
    if (t.line) t.line.visible = on; p3.copy(t.at).project(cam); on = on && p3.z < 1; t.e.hidden = !on; if (on) { const x = (p3.x + 1) / 2 * W, y = (1 - p3.y) / 2 * H, w = t.w || (t.w = t.e.offsetWidth); t.e.style.transform = `translate(${Math.round(Math.min(Math.max(x - w / 2, 4), W - w - 4))}px,${Math.round(y - 11)}px)`; }
  }
}
function tick(now) {
  requestAnimationFrame(tick);
  if (tween) { const k0 = Math.min(1, (now - tween.t) / 700), k = k0 < .5 ? 4 * k0 ** 3 : 1 - (-2 * k0 + 2) ** 3 / 2, { s, e, dt } = tween; ctl.target.lerpVectors(tween.from, tween.to, k); cam.position.setFromSphericalCoords(s.radius + (e.radius - s.radius) * k, Math.max(.002, s.phi + (e.phi - s.phi) * k), s.theta + dt * k).add(ctl.target); if (k0 >= 1) tween = null; dirty = true; }
  ctl.update(); if (dirty && W) { dirty = false; place(); renderer.render(scene, cam); }
}
setMode('done'); requestAnimationFrame(tick);
window.cottage = { look, setMode, cam, ctl, redraw };
