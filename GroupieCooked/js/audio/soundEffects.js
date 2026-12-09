import { isSoundMuted } from "../data/upgrades.js";

class SoundEffects {
  constructor() {
    this.ctx = null;
    this.noiseBuffer = null;
    this.lastTapTick = 0;
  }

  ensureContext() {
    if (isSoundMuted()) return null;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;
    if (!this.ctx) {
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === "suspended") {
      this.ctx.resume().catch(() => {});
    }
    if (!this.noiseBuffer) {
      const sampleRate = this.ctx.sampleRate;
      const buffer = this.ctx.createBuffer(1, sampleRate * 0.5, sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < data.length; i += 1) {
        data[i] = Math.random() * 2 - 1;
      }
      this.noiseBuffer = buffer;
    }
    return this.ctx;
  }

  tone(freq, duration, { type = "sine", volume = 0.1, endFreq = null, delay = 0 } = {}) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const start = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, start);
    if (endFreq !== null) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(30, endFreq), start + duration);
    }
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(volume, start + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(start);
    osc.stop(start + duration + 0.02);
  }

  noiseBurst(duration, { filterFreq = 1800, q = 1.4, volume = 0.06, delay = 0 } = {}) {
    const ctx = this.ensureContext();
    if (!ctx || !this.noiseBuffer) return;
    const start = ctx.currentTime + delay;
    const source = ctx.createBufferSource();
    source.buffer = this.noiseBuffer;
    const filter = ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.setValueAtTime(filterFreq, start);
    filter.Q.setValueAtTime(q, start);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(volume, start + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    source.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    source.start(start);
    source.stop(start + duration + 0.02);
  }

  playGlassPickup() {
    this.tone(1280, 0.07, { type: "triangle", volume: 0.07, endFreq: 1620 });
    this.tone(1760, 0.06, { type: "sine", volume: 0.05, delay: 0.03 });
  }

  playTapStart() {
    this.noiseBurst(0.18, { filterFreq: 2400, q: 1.1, volume: 0.055 });
    this.tone(240, 0.14, { type: "sine", volume: 0.05, endFreq: 420 });
  }

  playTapFizz(progress = 0) {
    const now = performance.now();
    if (now - this.lastTapTick < 130) return;
    this.lastTapTick = now;
    this.noiseBurst(0.11, { filterFreq: 1900 + progress * 1400, q: 1.5, volume: 0.04 });
  }

  playTapComplete() {
    this.tone(523.25, 0.09, { type: "triangle", volume: 0.08 });
    this.tone(783.99, 0.14, { type: "triangle", volume: 0.09, delay: 0.06 });
  }

  playPop() {
    this.tone(330, 0.06, { type: "sine", volume: 0.08, endFreq: 520 });
  }

  playOrderBell() {
    this.tone(1046.5, 0.16, { type: "sine", volume: 0.08 });
    this.tone(1318.5, 0.2, { type: "sine", volume: 0.07, delay: 0.07 });
  }

  playServe() {
    this.tone(587.33, 0.09, { type: "triangle", volume: 0.08 });
    this.tone(880, 0.14, { type: "triangle", volume: 0.08, delay: 0.05 });
  }

  playPuzzlePiece() {
    this.tone(523.25, 0.08, { type: "triangle", volume: 0.09 });
    this.tone(659.25, 0.08, { type: "triangle", volume: 0.09, delay: 0.06 });
    this.tone(783.99, 0.14, { type: "triangle", volume: 0.1, delay: 0.12 });
  }

  playFryerStart() {
    this.noiseBurst(0.28, { filterFreq: 3200, q: 0.9, volume: 0.065 });
  }

  playFryerReady() {
    this.tone(880, 0.11, { type: "square", volume: 0.045 });
    this.tone(1174.66, 0.14, { type: "square", volume: 0.045, delay: 0.09 });
  }

  playError() {
    this.tone(210, 0.12, { type: "sawtooth", volume: 0.055, endFreq: 145 });
  }

  playBin() {
    this.tone(180, 0.09, { type: "triangle", volume: 0.07, endFreq: 95 });
    this.noiseBurst(0.08, { filterFreq: 800, q: 1, volume: 0.04 });
  }

  playCheers() {
    this.tone(440, 0.14, { type: "triangle", volume: 0.09 });
    this.tone(554.37, 0.14, { type: "triangle", volume: 0.08, delay: 0.06 });
    this.tone(659.25, 0.18, { type: "triangle", volume: 0.09, delay: 0.12 });
    this.tone(880, 0.25, { type: "triangle", volume: 0.09, delay: 0.18 });
  }

  playUpgrade() {
    this.tone(587.33, 0.09, { type: "triangle", volume: 0.09 });
    this.tone(739.99, 0.09, { type: "triangle", volume: 0.09, delay: 0.07 });
    this.tone(880, 0.12, { type: "triangle", volume: 0.1, delay: 0.14 });
    this.tone(1174.66, 0.22, { type: "triangle", volume: 0.1, delay: 0.21 });
  }

  playLevelComplete() {
    [523.25, 659.25, 783.99, 1046.5].forEach((freq, index) => {
      this.tone(freq, 0.2, { type: "triangle", volume: 0.09, delay: index * 0.09 });
    });
  }

  playPhoneRing() {
    [0, 0.14].forEach((offset) => {
      this.tone(1320, 0.06, { type: "triangle", volume: 0.075, delay: offset });
      this.tone(1660, 0.06, { type: "triangle", volume: 0.075, delay: offset + 0.04 });
    });
  }

  playPush() {
    this.tone(155, 0.09, { type: "triangle", volume: 0.09, endFreq: 85 });
    this.noiseBurst(0.08, { filterFreq: 650, q: 1.1, volume: 0.06 });
  }

  playSprint() {
    this.tone(360, 0.09, { type: "sine", volume: 0.065, endFreq: 720 });
    this.noiseBurst(0.1, { filterFreq: 2200, q: 1.2, volume: 0.04 });
  }

  playExplosion() {
    this.tone(130, 0.34, { type: "sawtooth", volume: 0.14, endFreq: 38 });
    this.tone(85, 0.38, { type: "triangle", volume: 0.14, endFreq: 32, delay: 0.02 });
    this.noiseBurst(0.32, { filterFreq: 520, q: 0.7, volume: 0.14 });
    this.noiseBurst(0.2, { filterFreq: 1400, q: 1.0, volume: 0.09, delay: 0.04 });
  }

  playDance() {
    this.tone(440, 0.08, { type: "triangle", volume: 0.08 });
    this.tone(554.37, 0.08, { type: "triangle", volume: 0.08, delay: 0.06 });
    this.tone(659.25, 0.12, { type: "triangle", volume: 0.09, delay: 0.12 });
  }
}

export const soundEffects = new SoundEffects();
