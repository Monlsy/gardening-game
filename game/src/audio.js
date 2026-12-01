// audio.js — all sound is synthesised with WebAudio: no audio files, no network.
// One tiny synth per effect: a filtered noise burst for water, short blips for
// sow/harvest/coin, a soft chime when the season changes.

let ctx = null;
let muted = false;

function audioCtx() {
  if (ctx) return ctx;
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  } catch {
    return null;
  }
  return ctx;
}

/** Call from the first user gesture so the browser lets sound play. */
export function unlockAudio() {
  const c = audioCtx();
  if (c && c.state === 'suspended') c.resume().catch(() => {});
}

export function setMuted(m) { muted = m; }
export function isMuted() { return muted; }

function tone(freq, dur, type, gain, slideTo) {
  if (muted) return;
  const c = audioCtx();
  if (!c) return;
  const t0 = c.currentTime;
  const osc = c.createOscillator();
  const g = c.createGain();
  osc.type = type || 'sine';
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(gain || 0.12, t0 + 0.015);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(g).connect(c.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.05);
}

function noiseBurst(dur, filterFreq, gain) {
  if (muted) return;
  const c = audioCtx();
  if (!c) return;
  const t0 = c.currentTime;
  const len = Math.max(1, Math.floor(c.sampleRate * dur));
  const buf = c.createBuffer(1, len, c.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = c.createBufferSource();
  src.buffer = buf;
  const filter = c.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = filterFreq || 1800;
  filter.Q.value = 0.8;
  const g = c.createGain();
  g.gain.setValueAtTime(gain || 0.15, t0);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  src.connect(filter).connect(g).connect(c.destination);
  src.start(t0);
}

export const sfx = {
  sow() { tone(420, 0.09, 'triangle', 0.1, 300); noiseBurst(0.06, 2400, 0.05); },
  water() { noiseBurst(0.35, 1400, 0.16); tone(520, 0.25, 'sine', 0.04, 260); },
  harvest() { tone(660, 0.08, 'triangle', 0.12, 880); tone(880, 0.1, 'triangle', 0.1, 990); },
  coin() { tone(1320, 0.09, 'sine', 0.1); setTimeout(() => tone(1760, 0.14, 'sine', 0.1), 70); },
  chime() { tone(523, 0.5, 'sine', 0.08); tone(784, 0.5, 'sine', 0.07); tone(1046, 0.7, 'sine', 0.06); },
  click() { tone(700, 0.05, 'square', 0.05); },
  error() { tone(180, 0.16, 'sawtooth', 0.07, 120); },
  squash() { noiseBurst(0.12, 700, 0.18); tone(220, 0.1, 'square', 0.06, 90); },
  till() { noiseBurst(0.14, 500, 0.14); },
  dayEnd() { tone(392, 0.3, 'triangle', 0.08); tone(523, 0.4, 'triangle', 0.08); },
};
