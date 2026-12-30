// Every sound is made here in the browser; there are no recordings.
let A, out, N = {}, on = true, bird = 6;
const buf = (sec, f) => { const b = A.createBuffer(1, sec * A.sampleRate, A.sampleRate), d = b.getChannelData(0); f(d); return b; };
export function start() {
  if (A) { A.resume(); return; } const C = window.AudioContext || window.webkitAudioContext; if (!C) return; A = new C(); out = A.createGain(); out.gain.value = .7; out.connect(A.destination);
  N.white = buf(3, d => { for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }); N.pink = buf(4, d => { let b = 0, c = 0; for (let i = 0; i < d.length; i++) { const w = Math.random() * 2 - 1; b = .985 * b + .05 * w; c = .9 * c + .1 * w; d[i] = b * 2.2 + c * .5; } });
  const loop = (b, type, f, q = .7) => { const s = A.createBufferSource(), g = A.createGain(), l = A.createBiquadFilter(); s.buffer = b; s.loop = true; l.type = type; l.frequency.value = f; l.Q.value = q; g.gain.value = 0; s.connect(l).connect(g).connect(out); s.start(0, Math.random() * 2); return { g, l, s }; };
  N.wind = loop(N.pink, 'lowpass', 380); N.brook = loop(N.pink, 'bandpass', 900, .5); N.lap = loop(N.pink, 'bandpass', 420, 1); N.rain = loop(N.white, 'highpass', 2600, .3); N.tire = loop(N.pink, 'bandpass', 620, .6); N.rush = loop(N.pink, 'lowpass', 900);
  const g = A.createGain(), l = A.createBiquadFilter(), sh = A.createWaveShaper(), cv = new Float32Array(257); for (let i = 0; i < 257; i++) { const x = i / 128 - 1; cv[i] = Math.tanh(x * 2.4); } sh.curve = cv; l.type = 'lowpass'; l.frequency.value = 300; g.gain.value = 0; N.eng = { g, l, o: [1, .5, 1.5, 2.01].map((m, i) => { const o = A.createOscillator(), v = A.createGain(); o.type = i ? 'sawtooth' : 'square'; v.gain.value = [.3, .5, .14, .1][i]; o.connect(v).connect(sh); o.start(); return [o, m]; }) }; sh.connect(l).connect(g).connect(out);
}
export function mute(m) { on = !m; if (A) out.gain.setTargetAtTime(on ? .7 : 0, A.currentTime, .1); }
export const muted = () => !on;
const set = (p, v, t = .15) => p.setTargetAtTime(v, A.currentTime, t);
export function hit(f = 200, g = .4, d = .15, type = 'lowpass', b = 'pink') { if (!A) return; const s = A.createBufferSource(), v = A.createGain(), l = A.createBiquadFilter(); s.buffer = N[b]; l.type = type; l.frequency.value = f; v.gain.setValueAtTime(g, A.currentTime); v.gain.exponentialRampToValueAtTime(.001, A.currentTime + d); s.connect(l).connect(v).connect(out); s.start(0, Math.random() * 2, d + .05); }
function tone(f, t, d, g, wob = 0, f2 = f) { const o = A.createOscillator(), v = A.createGain(), m = A.createOscillator(), mg = A.createGain(), T = A.currentTime + t; o.frequency.setValueAtTime(f, T); o.frequency.linearRampToValueAtTime(f2, T + d); m.frequency.value = wob; mg.gain.value = wob ? f * .012 : 0; m.connect(mg).connect(o.frequency); v.gain.setValueAtTime(0, T); v.gain.linearRampToValueAtTime(g, T + d * .25); v.gain.linearRampToValueAtTime(0, T + d); o.connect(v).connect(out); o.start(T); m.start(T); o.stop(T + d); m.stop(T + d); }
// Calls of the island's animals. g is loudness here, late is how long the sound takes to arrive, pan is left to right
export function call(k, g, late = 0, pan = 0) {
  if (!A || !on || g < .015) return; const keep = out, p = A.createStereoPanner ? A.createStereoPanner() : A.createGain(), v = A.createGain(), l = A.createBiquadFilter(); if (p.pan) p.pan.value = pan * .75; l.type = 'lowpass'; l.frequency.value = 900 + 9000 * Math.min(1, g); v.gain.value = Math.min(1.2, g); v.connect(l).connect(p).connect(keep); const q = A.currentTime + late;
  const n = (f, t, d, a, type = 'bandpass', Q = 2, b = 'white') => { const s = A.createBufferSource(), e = A.createGain(), w = A.createBiquadFilter(); s.buffer = N[b]; w.type = type; w.frequency.value = f; w.Q.value = Q; e.gain.setValueAtTime(.0001, q + t); e.gain.linearRampToValueAtTime(a, q + t + d * .2); e.gain.exponentialRampToValueAtTime(.0005, q + t + d); s.connect(w).connect(e).connect(v); s.start(q + t, Math.random() * 2, d + .05); };
  const rasp = (f, t, d, a, f2 = f, form = 1400) => { const o = A.createOscillator(), e = A.createGain(), w = A.createBiquadFilter(), m = A.createOscillator(), mg = A.createGain(); o.type = 'sawtooth'; o.frequency.setValueAtTime(f, q + t); o.frequency.linearRampToValueAtTime(f2, q + t + d); m.frequency.value = 74; mg.gain.value = f * .22; m.connect(mg).connect(o.frequency); w.type = 'bandpass'; w.frequency.value = form; w.Q.value = 1.6; e.gain.setValueAtTime(0, q + t); e.gain.linearRampToValueAtTime(a, q + t + d * .15); e.gain.linearRampToValueAtTime(0, q + t + d); o.connect(w).connect(e).connect(v); o.start(q + t); m.start(q + t); o.stop(q + t + d); m.stop(q + t + d); };
  out = v; const T = (f, t, d, a, wob, f2) => tone(f, late + t, d, a, wob, f2);
  switch (k) {
    case 'eagle': for (let i = 0; i < 7; i++) T(2500 + 500 * Math.sin(i * 1.3), i * (.17 - i * .008), .13, .22, 0, 2050 - i * 60); break;
    case 'raven': { const r = Math.random(); if (r < .7) for (let i = 0; i < 2 + r * 3; i++) rasp(300, i * .42, .27, .8, 250, 1300); else for (let i = 0; i < 2; i++) { T(760, i * .5, .06, .5, 0, 420); T(1300, i * .5 + .05, .1, .18, 0, 600); } break; }
    case 'jay': for (let i = 0; i < 6; i++) rasp(900, i * .15, .1, .7, 700, 2900); break;
    case 'gull': for (let i = 0; i < 5; i++) rasp(780 - i * 30, i * .3, .24, .4, 560, 1700); break;
    case 'heron': rasp(210, 0, .45, 1, 150, 900); break;
    case 'loon': T(560, 0, .6, .3, 0, 590); T(590, .55, .3, .32, 0, 900); T(900, .8, 1.3, .36, 5, 880); T(880, 2.05, .5, .22, 0, 600); break;
    case 'sapsucker': [0, .07, .14, .24, .42, .7, 1.05].forEach(t => n(1500, t, .035, 1.2, 'bandpass', 4)); break;
    case 'blow': n(700, 0, 1.1, 1.3, 'bandpass', .6, 'pink'); n(300, .1, 1.6, .9, 'lowpass', .5, 'pink'); break;
    case 'snort': n(1900, 0, .28, 1.4, 'bandpass', .8); break;
    case 'huff': n(420, 0, .3, 1.6, 'bandpass', .8, 'pink'); n(380, .5, .34, 1.4, 'bandpass', .8, 'pink'); break;
    case 'splash': n(900, 0, .7, 1.2, 'bandpass', .5, 'pink'); n(2600, .05, .5, .35, 'highpass', .5); break;
    case 'slap': n(240, 0, .16, 3, 'lowpass', .7, 'pink'); n(1200, .02, .5, 1, 'bandpass', .5); break;
    case 'bleat': for (let i = 0; i < 3; i++) rasp(330, i * .34, .26, .55, 290, 1500); break;
    case 'plip': n(1000, 0, .3, .8, 'bandpass', .7, 'pink'); break;
  } out = keep;
}
export function chime() { if (!A || !on) return; [392, 523, 659].forEach((f, i) => { tone(f, i * .13, .9, .05); tone(f * 2, i * .13, .5, .012); }); }
export function tick(s, dt) {
  if (!A || !on) return; { const b = (s.blow || 0) * (.75 + .25 * Math.sin(s.t * .53) + .2 * Math.sin(s.t * 1.31 + 1)) * (s.cab ? .5 : 1); set(N.wind.g.gain, .10 + s.high * .16 + s.gray * .06 + b * .3); set(N.wind.l.frequency, 280 + s.high * 300 + b * 420); } set(N.brook.g.gain, s.brook * .5); set(N.lap.g.gain, s.lap * (.09 + .05 * Math.sin(s.t * .8))); set(N.rain.g.gain, s.rain * (s.cab ? .05 : .10)); set(N.rush.g.gain, Math.min(.22, s.hull * .07)); set(N.tire.g.gain, s.drive ? Math.min(.5, s.speed * (s.road === 0 ? .011 : .024)) : 0, .06); set(N.tire.l.frequency, s.road === 0 ? 900 : 420);
  set(N.eng.g.gain, s.drive ? (s.cab ? .10 : .13) * (.6 + s.gas * .6) : 0, .08); if (s.drive) { const f = 26 + s.rpm * 92; for (const [o, m] of N.eng.o) set(o.frequency, f * m, .05); set(N.eng.l.frequency, 160 + s.rpm * 620 + s.gas * 350, .06); }
  bird -= dt; if (bird < 0) { bird = 6 + Math.random() * 14; if (s.day > .4 && s.rain < .5 && s.forest > .3) { const r = Math.random(); if (r < .6) { const f = 2300 + Math.random() * 1800; tone(f, 0, 1.4, .02, 55); if (r < .3) tone(f * .8, 2.4, 1.4, .016, 55); } else if (r < .8) for (let i = 0; i < 3; i++) tone(620, i * .42, .16, .03, 28, 430); else for (let i = 0; i < 9; i++) tone(5200 + Math.random() * 1600, i * .09, .07, .012, 0, 4300 + Math.random() * 1500); } }
}
