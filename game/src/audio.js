// audio.js — synthesized WebAudio sound for TIDEBOUND. Every effect is an
// oscillator or a burst of filtered noise made on the spot; the game ships
// no audio files and makes no network requests.

let ctx = null;
let muted = false;

function ensureContext() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

export function setMuted(value) {
  muted = !!value;
}

export function isMuted() {
  return muted;
}

function tone(freq, duration, type = 'sine', gain = 0.12, slideTo = null, delay = 0) {
  const audio = ensureContext();
  if (!audio || muted) return;
  const start = audio.currentTime + delay;
  const osc = audio.createOscillator();
  const amp = audio.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, start);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, start + duration);
  amp.gain.setValueAtTime(gain, start);
  amp.gain.exponentialRampToValueAtTime(0.001, start + duration);
  osc.connect(amp).connect(audio.destination);
  osc.start(start);
  osc.stop(start + duration + 0.02);
}

function splash(duration = 0.25, gain = 0.1) {
  const audio = ensureContext();
  if (!audio || muted) return;
  const buffer = audio.createBuffer(1, audio.sampleRate * duration, audio.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length);
  const source = audio.createBufferSource();
  source.buffer = buffer;
  const filter = audio.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = 900;
  const amp = audio.createGain();
  amp.gain.value = gain;
  source.connect(filter).connect(amp).connect(audio.destination);
  source.start();
}

export const sfx = {
  playCard() { tone(420, 0.12, 'triangle', 0.1, 660); splash(0.12, 0.05); },
  hit() { tone(180, 0.1, 'square', 0.08, 90); },
  bigHit() { tone(120, 0.22, 'sawtooth', 0.12, 60); splash(0.2, 0.08); },
  block() { tone(240, 0.09, 'sine', 0.09, 180); },
  flood() { splash(0.3, 0.09); tone(140, 0.3, 'sine', 0.05, 220); },
  drain() { splash(0.25, 0.06); tone(320, 0.25, 'sine', 0.05, 160); },
  hurt() { tone(200, 0.15, 'sawtooth', 0.1, 110); },
  kill() { tone(500, 0.25, 'triangle', 0.1, 120); splash(0.35, 0.1); },
  draw() { tone(560, 0.06, 'sine', 0.05, 720); },
  gold() { tone(880, 0.08, 'sine', 0.07); tone(1320, 0.12, 'sine', 0.06, null, 0.07); },
  heal() { tone(520, 0.2, 'sine', 0.07, 780); },
  victory() { [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.25, 'triangle', 0.1, null, i * 0.12)); },
  defeat() { [392, 330, 262, 196].forEach((f, i) => tone(f, 0.3, 'sine', 0.1, null, i * 0.16)); },
  click() { tone(700, 0.05, 'sine', 0.04); },
};
