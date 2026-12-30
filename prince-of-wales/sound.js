// Every sound is a recording: rain, creeks, wind, birds, footsteps. Sources and credits are in the README. tools/sounds.py cut them to size.
// Nothing here is made up by the computer. A thing with no recording stays quiet.
let A, out, S = null, L = {}, on = true, bird = 9, eng = null, last = {};
const V = '?v=2';
const load = async n => { const r = await fetch(`snd/${n}.mp3${V}`); if (!r.ok) throw 0; const b = await r.arrayBuffer(); return new Promise((ok, no) => A.decodeAudioData(b, ok, no)); };
export function start() {
  if (A) { A.resume(); return; } const C = window.AudioContext || window.webkitAudioContext; if (!C) return; A = new C(); out = A.createGain(); out.gain.value = on ? .8 : 0; out.connect(A.destination);
  // loops wrap a little past both ends, so the seam falls inside the sound
  fetch('snd/list.json' + V).then(r => r.json()).then(l => {
    for (const k in l.loops) load(k).then(b => { const s = A.createBufferSource(), g = A.createGain(), f = A.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 18000; s.buffer = b; s.loop = true; s.loopStart = .15; s.loopEnd = .15 + l.loops[k]; g.gain.value = 0; s.connect(f).connect(g).connect(out); s.start(0, .15 + Math.random() * l.loops[k]); L[k] = { s, g, f }; }).catch(() => {});
    load('shots').then(b => { const d = b.getChannelData(0), sr = b.sampleRate; for (const k in l.shots) l.shots[k] = l.shots[k].map(([a, n]) => { let i = Math.max(0, (a - .06) * sr | 0); const e = i + (.2 * sr | 0); while (i < e && Math.abs(d[i]) < .012) i++; return [Math.max(0, i / sr - .004), n]; }); S = { b, l: l.shots }; }).catch(() => {});
  }).catch(() => {});
}
export function mute(m) { on = !m; if (A) out.gain.setTargetAtTime(on ? .8 : 0, A.currentTime, .1); }
export const muted = () => !on;
const set = (p, v, t = .15) => p.setTargetAtTime(v, A.currentTime, t);
// one recorded sound from a group, never the same one twice in a row
function play(k, g, rate = 1, late = 0, pan = 0, cut = 0, dull = 0) {
  const q = S?.l[k]; if (!A || !on || !q || g < .004) return; let i = Math.random() * q.length | 0; if (i === last[k] && q.length > 1) i = (i + 1) % q.length; last[k] = i; const [at, n] = q[i], s = A.createBufferSource(), v = A.createGain(), t = A.currentTime + late, len = cut ? Math.min(cut, n / rate) : n / rate; let e = v;
  s.buffer = S.b; s.playbackRate.value = rate; v.gain.setValueAtTime(g, t); v.gain.setValueAtTime(g, t + len * .7); v.gain.linearRampToValueAtTime(0, t + len); if (dull) { const l = A.createBiquadFilter(); l.type = 'lowpass'; l.frequency.value = dull; v.connect(l); e = l; } if (pan && A.createStereoPanner) { const p = A.createStereoPanner(); p.pan.value = pan; e.connect(p); e = p; } s.connect(v); e.connect(out); s.start(t, at, len * rate + .02);
}
// f, d and type say what kind of touch it was: low and short is a thud, higher is a knock, longer is a brush or a pour. kind names the recording outright.
export function hit(f = 200, g = .4, d = .15, type = 'lowpass', kind) {
  const j = .92 + Math.random() * .16; if (kind && kind !== 'white') return play(kind, g, j * (kind === 'thud' ? Math.min(1.2, .6 + f / 400) : 1));
  if (type === 'lowpass') return f < 330 ? play('thud', g * 1.1, j * (.6 + f / 420)) : d > .25 ? play('rustle', g * .7, j * .85) : play('knock', g * .9, j * (.7 + f / 1400));
  if (type === 'highpass') return play('rustle', g * .5, j * 1.15, 0, 0, d + .2); if (d <= .12) return f < 1000 ? play('knock', g * .7, j) : play('snap', g * .7, j * (.8 + f / 9000)); return play('rustle', g * .8, j * (.8 + f / 9000), 0, 0, d + .25);
}
// Animals. g is loudness here, late is how long the sound takes to arrive, pan is left to right.
const CALLS = { eagle: ['eagle', .8], raven: ['raven', .8], jay: ['jay', .7], gull: ['gull', .7], loon: ['loon', .8], blow: ['blow', 1], splash: ['splash', .9], slap: ['splash', 1.2, .7], plip: ['splash', .45, 1.35] };
export function call(k, g, late = 0, pan = 0) { const c = CALLS[k]; if (c && g >= .015) play(c[0], Math.min(1.1, g) * c[1], c[2] || .97 + Math.random() * .06, late, pan * .75, 0, 1200 + 14000 * Math.min(1, g)); }
// level-ups used to ring a chime; the banner says it well enough
export const chime = () => {};
export function tick(s, dt) {
  if (!A || !on) return; const lv = (k, v, t, f) => { const l = L[k]; if (l) { set(l.g.gain, v, t); if (f) set(l.f.frequency, f, t); } };
  { const b = (s.blow || 0) * (.75 + .25 * Math.sin(s.t * .53) + .2 * Math.sin(s.t * 1.31 + 1)) * (s.cab ? .5 : 1); lv('wind', Math.min(1, .22 + s.high * .35 + s.gray * .08 + b * .8), .3, 900 + s.high * 1500 + b * 6000); }
  lv('brook', s.brook * .75); lv('lap', Math.max(s.lap * .4, Math.min(.5, s.hull * .16))); lv('rain', s.rain * (s.cab ? .3 : .55), .4, s.cab ? 1500 : 16000);
  // the truck: a recorded engine, faster and brighter as it works, with gravel under the tires
  lv('engine', s.drive ? (s.cab ? .3 : .42) * (.6 + s.gas * .5) : 0, .08, 500 + s.rpm * 2600 + s.gas * 1500); if (L.engine && s.drive) set(L.engine.s.playbackRate, .85 + s.rpm * 1.25, .06); lv('gravel', s.drive ? Math.min(.6, s.speed * (s.road === 0 ? .008 : .035)) : 0, .06, s.road === 0 ? 1200 : 9000);
  // the chainsaw: one recording, slow and low while it idles, up to speed on the trigger, and down a little as the chain bites
  { const w = s.saw; lv('saw', w ? .1 + .42 * w.rev : 0, w ? .05 : .12, w ? 900 + 8500 * w.rev : 900); if (w && L.saw) set(L.saw.s.playbackRate, .4 + .66 * w.rev - .13 * w.load, .07); }
  bird -= dt; if (bird < 0) { bird = 14 + Math.random() * 30; if (s.day > .35 && s.rain < .6 && s.forest > .3) { const r = Math.random(), p = Math.random() * 1.4 - .7; if (s.song && r < .55) play('thrush', .16 + .14 * Math.random(), 1, 0, p, 0, 7000); else if (r < .8) play('raven', .1 + .12 * Math.random(), 1, 0, p, 0, 2600); else play('jay', .1 + .1 * Math.random(), 1, 0, p, 0, 5000); } }
}
