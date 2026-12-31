// Tiny synthesized rink sounds: stone clicks, sweeping swishes, a soft chime.
let ctx = null, muted = false;
export function toggleMute() { muted = !muted; return muted; }
function audio() {
  if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}
function tone(freq, dur, gain, type = 'sine') {
  if (muted) return;
  const c = audio(), o = c.createOscillator(), g = c.createGain();
  o.type = type; o.frequency.value = freq;
  g.gain.setValueAtTime(gain, c.currentTime);
  g.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + dur);
  o.connect(g).connect(c.destination); o.start(); o.stop(c.currentTime + dur);
}
export const click = (v) => { tone(1900 + v * 900, 0.09, 0.05 + v * 0.16, 'triangle'); tone(420, 0.07, 0.05 * v); };
export const release = () => tone(240, 0.16, 0.05, 'sawtooth');
export const chime = () => { tone(880, 0.25, 0.07); setTimeout(() => tone(1318, 0.35, 0.07), 140); };
export const thud = () => tone(120, 0.14, 0.08);
