// Tiny WebAudio synth: no audio files, everything is oscillators + noise.
let ctx = null;
let master = null;
let ambientNodes = null;

export function ensureAudio(G) {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  try {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    master = ctx.createGain();
    master.gain.value = G.muted ? 0 : 0.5;
    master.connect(ctx.destination);
    startAmbient();
  } catch (e) { ctx = null; }
}
export function setMuted(G) {
  if (master) master.gain.value = G.muted ? 0 : 0.5;
}
function tone(freq, dur, type = 'sine', vol = 0.2, slideTo = null, delay = 0) {
  if (!ctx) return;
  const t0 = ctx.currentTime + delay;
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t0);
  if (slideTo) o.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
  g.gain.setValueAtTime(0, t0);
  g.gain.linearRampToValueAtTime(vol, t0 + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  o.connect(g).connect(master);
  o.start(t0); o.stop(t0 + dur + 0.05);
}
function noiseBurst(dur, vol, filterFreq, delay = 0, type = 'lowpass') {
  if (!ctx) return;
  const t0 = ctx.currentTime + delay;
  const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource(); src.buffer = buf;
  const f = ctx.createBiquadFilter(); f.type = type; f.frequency.value = filterFreq;
  const g = ctx.createGain(); g.gain.value = vol;
  src.connect(f).connect(g).connect(master);
  src.start(t0);
}
function startAmbient() {
  if (!ctx || ambientNodes) return;
  // Gentle water: looped filtered noise with a slow swell.
  const len = ctx.sampleRate * 3;
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buf.getChannelData(0);
  let last = 0;
  for (let i = 0; i < len; i++) { const w = Math.random() * 2 - 1; last = (last + 0.02 * w) / 1.02; data[i] = last * 3.2; }
  const src = ctx.createBufferSource(); src.buffer = buf; src.loop = true;
  const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 420;
  const g = ctx.createGain(); g.gain.value = 0.05;
  const lfo = ctx.createOscillator(); lfo.frequency.value = 0.13;
  const lfoGain = ctx.createGain(); lfoGain.gain.value = 0.022;
  lfo.connect(lfoGain).connect(g.gain);
  src.connect(f).connect(g).connect(master);
  src.start(); lfo.start();
  ambientNodes = { src, lfo };
}
export const sfx = {
  cast() { noiseBurst(0.35, 0.16, 1800, 0, 'bandpass'); },
  plop() { tone(320, 0.16, 'sine', 0.22, 90); noiseBurst(0.12, 0.1, 900); },
  nibble() { tone(880, 0.05, 'triangle', 0.1); },
  take() { tone(1180, 0.09, 'square', 0.08); tone(1560, 0.12, 'square', 0.07, null, 0.07); },
  hook() { noiseBurst(0.15, 0.2, 2400, 0, 'bandpass'); tone(520, 0.12, 'triangle', 0.16, 760); },
  reel() { tone(1900 + Math.random() * 500, 0.03, 'square', 0.035); },
  splash() { noiseBurst(0.4, 0.26, 1100); tone(210, 0.25, 'sine', 0.12, 70); },
  snap() { noiseBurst(0.08, 0.3, 3200, 0, 'highpass'); tone(1400, 0.2, 'sawtooth', 0.1, 300); },
  escape() { tone(600, 0.35, 'sine', 0.14, 240); },
  chime(rarity = 0) {
    const base = [523, 587, 659, 784, 1047];
    const n = 3 + Math.min(2, rarity);
    for (let i = 0; i < n; i++) tone(base[i % base.length] * (rarity >= 4 ? 1.5 : 1), 0.5, 'triangle', 0.16, null, i * 0.11);
  },
  coin() { tone(1320, 0.09, 'square', 0.07); tone(1760, 0.16, 'square', 0.07, null, 0.07); },
  quest() { [659, 784, 988].forEach((f, i) => tone(f, 0.4, 'triangle', 0.15, null, i * 0.12)); },
  bird() { const f = 2200 + Math.random() * 900; tone(f, 0.12, 'sine', 0.045, f * 1.35); tone(f * 1.1, 0.1, 'sine', 0.04, f * 0.9, 0.16); },
  click() { tone(740, 0.05, 'triangle', 0.08); },
  surge() { tone(180, 0.3, 'sawtooth', 0.09, 320); },
};
