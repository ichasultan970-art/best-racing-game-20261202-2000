// Procedural Web Audio API sound synthesizer (zero external audio files).

export class RaceAudioEngine {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.engineOsc = null;
    this.engineSub = null;
    this.engineGain = null;
    this.initialized = false;
  }

  ensureContext() {
    if (this.muted || this.initialized) return;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    try {
      this.ctx = new AudioCtx();
      this.engineGain = this.ctx.createGain();
      this.engineGain.gain.value = 0;
      this.engineGain.connect(this.ctx.destination);

      this.engineOsc = this.ctx.createOscillator();
      this.engineOsc.type = 'sawtooth';
      this.engineOsc.frequency.value = 80;

      this.engineSub = this.ctx.createOscillator();
      this.engineSub.type = 'triangle';
      this.engineSub.frequency.value = 40;

      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 540;

      this.engineOsc.connect(filter);
      this.engineSub.connect(filter);
      filter.connect(this.engineGain);

      this.engineOsc.start();
      this.engineSub.start();
      this.initialized = true;
    } catch {
      this.ctx = null;
    }
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.engineGain && this.ctx) {
      this.engineGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.04);
    }
    return this.muted;
  }

  updateEngine(rpm, baseFreq, active) {
    if (!this.initialized || !this.ctx || !this.engineGain) return;
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    const targetGain = !active || this.muted ? 0 : 0.04 + rpm * 0.05;
    const freq = baseFreq * (0.75 + rpm * 1.85);
    this.engineOsc.frequency.setTargetAtTime(freq, this.ctx.currentTime, 0.03);
    this.engineSub.frequency.setTargetAtTime(freq * 0.5, this.ctx.currentTime, 0.03);
    this.engineGain.gain.setTargetAtTime(targetGain, this.ctx.currentTime, 0.05);
  }

  playBeep(freq, duration = 0.14, gainPeak = 0.09) {
    if (this.muted) return;
    this.ensureContext();
    if (!this.ctx) return;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.value = freq;
    g.gain.setValueAtTime(gainPeak, this.ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + duration);
    osc.connect(g);
    g.connect(this.ctx.destination);
    osc.start();
    osc.stop(this.ctx.currentTime + duration);
  }

  playLaunchHorn() {
    this.playBeep(660, 0.32, 0.11);
  }

  playBoostChime() {
    this.playBeep(523.25, 0.12, 0.08);
    setTimeout(() => this.playBeep(783.99, 0.18, 0.08), 70);
  }
}
