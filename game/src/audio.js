// Tiny WebAudio synth for sound effects. No audio files, works offline.
// The context is created lazily on the first user gesture.

export class SoundFX {
  constructor() {
    this.ctx = null;
    this.muted = false;
  }

  ensure() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) this.ctx = new AC();
    }
    if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume();
    return this.ctx;
  }

  tone(freq, dur = 0.12, type = 'sine', vol = 0.12, slideTo = null, delay = 0) {
    if (this.muted) return;
    const ctx = this.ensure();
    if (!ctx) return;
    const t0 = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), t0 + dur);
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(gain).connect(ctx.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  noise(dur = 0.15, vol = 0.1, delay = 0) {
    if (this.muted) return;
    const ctx = this.ensure();
    if (!ctx) return;
    const t0 = ctx.currentTime + delay;
    const len = Math.floor(ctx.sampleRate * dur);
    const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 900;
    const gain = ctx.createGain();
    gain.gain.value = vol;
    src.connect(filter).connect(gain).connect(ctx.destination);
    src.start(t0);
  }

  select() { this.tone(660, 0.06, 'sine', 0.06); }
  move() { this.noise(0.12, 0.05); this.tone(220, 0.1, 'triangle', 0.05, 160); }
  attack() { this.noise(0.1, 0.12); this.tone(320, 0.12, 'sawtooth', 0.06, 90); }
  hit() { this.tone(140, 0.16, 'square', 0.1, 60); this.noise(0.14, 0.1); }
  crit() { this.tone(880, 0.2, 'square', 0.09, 220); this.noise(0.2, 0.14); }
  miss() { this.tone(500, 0.14, 'sine', 0.06, 900); }
  heal() { [523, 659, 784].forEach((f, i) => this.tone(f, 0.16, 'sine', 0.07, null, i * 0.07)); }
  ability() { this.tone(440, 0.25, 'triangle', 0.1, 880); this.tone(880, 0.2, 'sine', 0.06, 1320, 0.08); }
  death() { this.tone(220, 0.4, 'triangle', 0.1, 55); }
  turn() { this.tone(392, 0.09, 'triangle', 0.06); this.tone(587, 0.1, 'triangle', 0.06, null, 0.08); }
  victory() { [523, 659, 784, 1047].forEach((f, i) => this.tone(f, 0.28, 'triangle', 0.1, null, i * 0.13)); }
  defeat() { [392, 330, 262, 196].forEach((f, i) => this.tone(f, 0.32, 'triangle', 0.1, null, i * 0.16)); }
  error() { this.tone(160, 0.12, 'square', 0.06); }

  toggleMute() {
    this.muted = !this.muted;
    return this.muted;
  }
}
