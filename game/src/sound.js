// Synthesized rink sounds: granite clicks, ice rumble, broom swishes,
// crowd swells and little fanfares. No audio files, everything is generated.
let ctx = null, muted = false;
export function toggleMute() { muted = !muted; return muted; }
export const isMuted = () => muted;
function audio() {
  if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}
function tone(freq, dur, gain, type = 'sine', slideTo = null, delay = 0) {
  if (muted) return;
  const c = audio(), o = c.createOscillator(), g = c.createGain();
  const t = c.currentTime + delay;
  o.type = type; o.frequency.setValueAtTime(freq, t);
  if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
  g.gain.setValueAtTime(gain, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(c.destination); o.start(t); o.stop(t + dur);
}
function noise(dur, gain, filterFreq, type = 'bandpass', delay = 0) {
  if (muted) return;
  const c = audio(), t = c.currentTime + delay;
  const buf = c.createBuffer(1, Math.max(1, c.sampleRate * dur), c.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  const src = c.createBufferSource(); src.buffer = buf;
  const f = c.createBiquadFilter(); f.type = type; f.frequency.value = filterFreq;
  const g = c.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(gain, t + dur * 0.25);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  src.connect(f).connect(g).connect(c.destination); src.start(t);
}
export const click = (v) => {
  tone(1900 + v * 900, 0.09, 0.05 + v * 0.16, 'triangle');
  tone(420, 0.07, 0.05 * v);
  noise(0.05, 0.05 * v, 5200, 'highpass');
};
export const release = () => { tone(240, 0.16, 0.05, 'sawtooth', 150); noise(0.35, 0.035, 700); };
export const sweep = () => noise(0.22, 0.05, 2600);
export const chime = () => { tone(880, 0.25, 0.07); tone(1318, 0.35, 0.07, 'sine', null, 0.14); };
export const fanfare = () => {
  [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.32, 0.08, 'triangle', null, i * 0.13));
  noise(1.1, 0.06, 1100); // crowd swell
};
export const cheer = () => noise(0.9, 0.055, 1000);
export const thud = () => tone(120, 0.14, 0.08, 'sine', 70);
export const uiTap = () => tone(660, 0.07, 0.05, 'triangle');
