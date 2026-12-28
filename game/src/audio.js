// Synthesized arena audio: granite clack, brush hiss, crowd swell.
// No audio files, no network — WebAudio oscillators and filtered noise only.

let ctx = null;
let muted = false;

export function toggleMute() { muted = !muted; return muted; }
export function isMuted() { return muted; }

function ensure() {
  if (!ctx) {
    try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { ctx = null; }
  }
  if (ctx && ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function noiseBuffer(c, seconds) {
  const buf = c.createBuffer(1, Math.max(1, c.sampleRate * seconds), c.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  return buf;
}

export function clack(strength = 0.5) {
  if (muted) return;
  const c = ensure(); if (!c) return;
  const t = c.currentTime;
  // Granite ring: two detuned partials with a fast decay.
  for (const [freq, gain] of [[1180, 0.20], [1760, 0.12], [2630, 0.06]]) {
    const o = c.createOscillator(), g = c.createGain();
    o.type = 'sine'; o.frequency.value = freq * (0.97 + Math.random() * 0.06);
    g.gain.setValueAtTime(gain * strength, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.22);
    o.connect(g).connect(c.destination);
    o.start(t); o.stop(t + 0.25);
  }
  const src = c.createBufferSource(); src.buffer = noiseBuffer(c, 0.05);
  const f = c.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 2400;
  const g = c.createGain();
  g.gain.setValueAtTime(0.25 * strength, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + 0.05);
  src.connect(f).connect(g).connect(c.destination);
  src.start(t);
}

export function brush(intensity = 0.5) {
  if (muted) return;
  const c = ensure(); if (!c) return;
  const t = c.currentTime;
  const src = c.createBufferSource(); src.buffer = noiseBuffer(c, 0.16);
  const f = c.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = 3200;
  const g = c.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(0.05 + intensity * 0.09, t + 0.05);
  g.gain.linearRampToValueAtTime(0.0001, t + 0.16);
  src.connect(f).connect(g).connect(c.destination);
  src.start(t);
}

export function slideStart() {
  if (muted) return;
  const c = ensure(); if (!c) return;
  const t = c.currentTime;
  const src = c.createBufferSource(); src.buffer = noiseBuffer(c, 1.4);
  const f = c.createBiquadFilter(); f.type = 'lowpass';
  f.frequency.setValueAtTime(900, t);
  f.frequency.linearRampToValueAtTime(320, t + 1.3);
  const g = c.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(0.055, t + 0.25);
  g.gain.linearRampToValueAtTime(0.0001, t + 1.4);
  src.connect(f).connect(g).connect(c.destination);
  src.start(t);
}

export function cheer(big = false) {
  if (muted) return;
  const c = ensure(); if (!c) return;
  const t = c.currentTime;
  const src = c.createBufferSource(); src.buffer = noiseBuffer(c, big ? 2.2 : 1.1);
  const f = c.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 1100; f.Q.value = 0.6;
  const g = c.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(big ? 0.16 : 0.08, t + 0.3);
  g.gain.linearRampToValueAtTime(0.0001, t + (big ? 2.2 : 1.1));
  src.connect(f).connect(g).connect(c.destination);
  src.start(t);
  if (big) {
    for (const [i, freq] of [523, 659, 784, 1047].entries()) {
      const o = c.createOscillator(), og = c.createGain();
      o.type = 'triangle'; o.frequency.value = freq;
      og.gain.setValueAtTime(0.0001, t + i * 0.13);
      og.gain.linearRampToValueAtTime(0.09, t + i * 0.13 + 0.04);
      og.gain.exponentialRampToValueAtTime(0.0001, t + i * 0.13 + 0.7);
      o.connect(og).connect(c.destination);
      o.start(t + i * 0.13); o.stop(t + i * 0.13 + 0.75);
    }
  }
}

export function uiClick() {
  if (muted) return;
  const c = ensure(); if (!c) return;
  const t = c.currentTime;
  const o = c.createOscillator(), g = c.createGain();
  o.type = 'sine'; o.frequency.value = 880;
  g.gain.setValueAtTime(0.06, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + 0.09);
  o.connect(g).connect(c.destination);
  o.start(t); o.stop(t + 0.1);
}
