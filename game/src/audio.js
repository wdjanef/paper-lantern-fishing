// Synthesised audio: no assets, everything is WebAudio oscillators
// and filtered noise. Created lazily on the first user gesture so the
// browser autoplay policy never blocks the title screen.

let ctx = null;
let master = null;
let ambientOn = false;
let muted = false;

export function toggleMute() {
  muted = !muted;
  if (master) master.gain.value = muted ? 0 : 0.5;
  return muted;
}
export function isMuted() { return muted; }

export function ensureAudio() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  try {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    master = ctx.createGain();
    master.gain.value = muted ? 0 : 0.5;
    master.connect(ctx.destination);
    startAmbient();
  } catch (e) { ctx = null; }
}

function tone(freq, dur, type, vol, slideTo, delay) {
  if (!ctx) return;
  const t = ctx.currentTime + (delay || 0);
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type || 'sine';
  osc.frequency.setValueAtTime(freq, t);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t + dur);
  gain.gain.setValueAtTime(vol || 0.2, t);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(gain); gain.connect(master);
  osc.start(t); osc.stop(t + dur + 0.05);
}

function noise(dur, vol, filterFreq, delay) {
  if (!ctx) return;
  const t = ctx.currentTime + (delay || 0);
  const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = filterFreq || 900;
  const gain = ctx.createGain();
  gain.gain.value = vol || 0.25;
  src.connect(filter); filter.connect(gain); gain.connect(master);
  src.start(t);
}

function startAmbient() {
  if (!ctx || ambientOn) return;
  ambientOn = true;
  // Gentle water: looped filtered noise with a slow breathing LFO.
  const len = ctx.sampleRate * 3;
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  let last = 0;
  for (let i = 0; i < len; i++) {
    const white = Math.random() * 2 - 1;
    last = last * 0.97 + white * 0.03;
    data[i] = last * 3.2;
  }
  const src = ctx.createBufferSource();
  src.buffer = buffer; src.loop = true;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass'; filter.frequency.value = 520;
  const gain = ctx.createGain(); gain.gain.value = 0.055;
  const lfo = ctx.createOscillator(); lfo.frequency.value = 0.11;
  const lfoGain = ctx.createGain(); lfoGain.gain.value = 0.025;
  lfo.connect(lfoGain); lfoGain.connect(gain.gain);
  src.connect(filter); filter.connect(gain); gain.connect(master);
  src.start(); lfo.start();
}

export const sfx = {
  cast()   { noise(0.35, 0.12, 2400); tone(520, 0.3, 'sine', 0.05, 180); },
  splash() { noise(0.28, 0.3, 1100); tone(210, 0.18, 'sine', 0.1, 90); },
  nibble() { tone(880, 0.07, 'sine', 0.08); },
  bite()   { tone(1320, 0.12, 'square', 0.1); tone(1760, 0.16, 'square', 0.09, null, 0.09); noise(0.2, 0.22, 1400); },
  hook()   { tone(300, 0.15, 'triangle', 0.22, 640); noise(0.25, 0.25, 1600); },
  reel()   { tone(1900 + Math.random() * 500, 0.03, 'square', 0.025); },
  run()    { noise(0.4, 0.14, 3000); },
  snap()   { tone(1500, 0.25, 'sawtooth', 0.16, 160); noise(0.3, 0.3, 2600); },
  escape() { tone(500, 0.4, 'sine', 0.12, 170); noise(0.35, 0.18, 900); },
  caught(rarity) {
    const base = [523, 659, 784, 1047];
    base.forEach((f, i) => tone(f, 0.32, 'triangle', 0.16, null, i * 0.09));
    if (rarity >= 4) [1319, 1568, 2093].forEach((f, i) => tone(f, 0.5, 'sine', 0.14, null, 0.36 + i * 0.11));
    noise(0.4, 0.2, 1200);
  },
  coin()   { tone(1568, 0.1, 'square', 0.08); tone(2093, 0.22, 'square', 0.08, null, 0.07); },
  buy()    { tone(784, 0.12, 'triangle', 0.16); tone(1175, 0.25, 'triangle', 0.16, null, 0.09); },
  denied() { tone(220, 0.2, 'square', 0.1, 180); },
  click()  { tone(990, 0.05, 'sine', 0.07); },
  dayEnd() { [392, 523, 659, 784].forEach((f, i) => tone(f, 0.45, 'triangle', 0.14, null, i * 0.13)); },
  win()    { [523, 659, 784, 1047, 1319, 1568].forEach((f, i) => tone(f, 0.6, 'triangle', 0.16, null, i * 0.14)); },
  lose()   { [440, 392, 330, 262].forEach((f, i) => tone(f, 0.55, 'triangle', 0.14, null, i * 0.16)); },
};
