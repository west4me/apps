// Every sound is made on the spot with Web Audio, so there is nothing to download.
let ac, out, noise, on = true;
try { on = localStorage.getItem('halfandhalf.sound') !== 'off'; } catch {}
export const soundOn = () => on;
export function setSound(v) { on = v; try { localStorage.setItem('halfandhalf.sound', v ? 'on' : 'off'); } catch {} if (v) wake(); }
export function wake() {                                   // must run inside a tap or key press
  if (!on) return;
  if (!ac) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ac = new AC();
    out = ac.createDynamicsCompressor(); out.connect(ac.destination);
    noise = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
    const d = noise.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  if (ac.state !== 'running') ac.resume().catch(() => {});
}
function env(at, peak, attack, decay) {
  const g = ac.createGain(), t = ac.currentTime + at;
  g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(peak, t + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, t + attack + decay);
  g.connect(out);
  return [g, t, t + attack + decay + 0.05];
}
function tone(f0, f1, peak, decay, at = 0, type = 'sine', attack = 0.004) {
  if (!on || !ac) return;
  const [g, t, end] = env(at, peak, attack, decay), o = ac.createOscillator();
  o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + attack + decay);
  o.connect(g); o.start(t); o.stop(end);
}
function hiss(type, f0, f1, q, peak, decay, at = 0, attack = 0.003) {
  if (!on || !ac) return;
  const [g, t, end] = env(at, peak, attack, decay), s = ac.createBufferSource(), f = ac.createBiquadFilter();
  s.buffer = noise; f.type = type; f.Q.value = q;
  f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + attack + decay);
  s.connect(f).connect(g); s.start(t, Math.random() * 0.5); s.stop(end);
}
export const sfx = {
  land() { tone(150, 55, 0.5, 0.16); hiss('lowpass', 900, 200, 1, 0.25, 0.09); },
  raise() { hiss('bandpass', 1800, 5200, 5, 0.09, 0.5, 0, 0.25); },
  chop(wet) {
    hiss('highpass', 5200, 2400, 1, 0.4, 0.05);
    if (wet) { hiss('bandpass', 1500, 320, 2, 0.75, 0.2); hiss('lowpass', 700, 160, 6, 0.5, 0.26, 0.05); }
    else for (let i = 0; i < 9; i++) hiss('bandpass', 1500 + Math.random() * 3500, 900, 4, 0.35, 0.025, i * 0.014 + Math.random() * 0.01);
    tone(210, 62, 0.9, 0.2, 0.03, 'triangle'); hiss('lowpass', 1400, 220, 1, 0.6, 0.08, 0.03);
  },
  tap() { tone(190, 90, 0.35, 0.1); hiss('bandpass', 2600, 1300, 3, 0.16, 0.05); },
  tick(k) { tone(720 + 520 * k, 700 + 520 * k, 0.07, 0.03, 0, 'square', 0.001); },
  lock() { tone(1320, 1310, 0.13, 0.12, 0, 'square', 0.001); },
  win(k) { [523, 659, 784, 1047, 1319].slice(0, 2 + Math.round(k * 3)).forEach((f, i) => { tone(f, f, 0.24, 0.55, i * 0.075, 'triangle'); tone(f * 2, f * 2, 0.05, 0.3, i * 0.075); }); },
  lose() { tone(233, 220, 0.3, 0.26, 0, 'triangle'); tone(175, 147, 0.34, 0.5, 0.2, 'triangle'); },
};
