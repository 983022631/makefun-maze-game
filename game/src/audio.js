// Tiny WebAudio synth: footsteps, pickups, the key, alarms and the win
// chime. No audio files, nothing loaded; M mutes.

export class SoundBank {
  constructor() {
    this.ctx = null;
    this.muted = false;
  }

  wake() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) this.ctx = new AC();
    }
    if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume();
  }

  tone(freq, seconds, type = 'sine', gain = 0.08, slideTo = null, delay = 0) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const amp = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + seconds);
    amp.gain.setValueAtTime(gain, t0);
    amp.gain.exponentialRampToValueAtTime(0.0001, t0 + seconds);
    osc.connect(amp).connect(this.ctx.destination);
    osc.start(t0);
    osc.stop(t0 + seconds + 0.02);
  }

  step() { this.tone(180 + Math.random() * 40, 0.05, 'triangle', 0.018); }
  bump() { this.tone(90, 0.09, 'square', 0.03, 60); }
  gem() { this.tone(1180, 0.12, 'sine', 0.06); this.tone(1760, 0.16, 'sine', 0.045, null, 0.05); }
  key() { [660, 880, 1320].forEach((f, i) => this.tone(f, 0.18, 'triangle', 0.07, null, i * 0.09)); }
  hurt() { this.tone(320, 0.25, 'sawtooth', 0.07, 110); }
  flare() { this.tone(420, 0.5, 'sine', 0.06, 1500); }
  hint() { this.tone(990, 0.14, 'sine', 0.05); }
  locked() { this.tone(140, 0.16, 'square', 0.05); this.tone(120, 0.2, 'square', 0.05, null, 0.12); }
  win() { [523, 659, 784, 1046].forEach((f, i) => this.tone(f, 0.34, 'triangle', 0.08, null, i * 0.13)); }
  lose() { [392, 330, 262, 196].forEach((f, i) => this.tone(f, 0.36, 'triangle', 0.07, null, i * 0.16)); }
  tick() { this.tone(1500, 0.04, 'square', 0.025); }
}
