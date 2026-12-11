// audio.js — tiny WebAudio bleeps, synthesized in code (no audio files).

let ctx = null;
let muted = false;

function ensureCtx() {
  if (!ctx) {
    try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { ctx = null; }
  }
  if (ctx && ctx.state === 'suspended') ctx.resume();
  return ctx;
}

export function setMuted(value) { muted = value; }
export function isMuted() { return muted; }

function tone(freq, dur, type = 'sine', gain = 0.08, slideTo = null, delay = 0) {
  if (muted) return;
  const ac = ensureCtx();
  if (!ac) return;
  const t0 = ac.currentTime + delay;
  const osc = ac.createOscillator();
  const amp = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  amp.gain.setValueAtTime(gain, t0);
  amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(amp).connect(ac.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
}

function noise(dur, gain = 0.05, delay = 0) {
  if (muted) return;
  const ac = ensureCtx();
  if (!ac) return;
  const t0 = ac.currentTime + delay;
  const len = Math.floor(ac.sampleRate * dur);
  const buffer = ac.createBuffer(1, len, ac.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ac.createBufferSource();
  src.buffer = buffer;
  const filter = ac.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = 900;
  const amp = ac.createGain();
  amp.gain.setValueAtTime(gain, t0);
  amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  src.connect(filter).connect(amp).connect(ac.destination);
  src.start(t0);
}

export const sfx = {
  play() { tone(520, 0.09, 'triangle', 0.07, 760); noise(0.08, 0.03); },
  hit() { noise(0.12, 0.09); tone(140, 0.12, 'square', 0.05, 70); },
  block() { tone(300, 0.08, 'sine', 0.06, 220); },
  hurt() { tone(200, 0.18, 'sawtooth', 0.06, 90); },
  flood() { noise(0.35, 0.06); tone(180, 0.3, 'sine', 0.04, 320); },
  drain() { noise(0.25, 0.04); tone(320, 0.25, 'sine', 0.04, 150); },
  draw() { tone(700, 0.05, 'triangle', 0.04, 900); },
  turn() { tone(440, 0.07, 'triangle', 0.05); tone(660, 0.07, 'triangle', 0.04, null, 0.07); },
  gold() { tone(990, 0.08, 'square', 0.04); tone(1320, 0.1, 'square', 0.04, null, 0.06); },
  heal() { tone(523, 0.12, 'sine', 0.05); tone(784, 0.16, 'sine', 0.05, null, 0.08); },
  victory() { [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.22, 'triangle', 0.07, null, i * 0.12)); },
  defeat() { [392, 330, 262, 196].forEach((f, i) => tone(f, 0.3, 'sine', 0.07, null, i * 0.16)); },
  click() { tone(600, 0.04, 'triangle', 0.04); },
};
