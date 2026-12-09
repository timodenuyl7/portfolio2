import { isSoundMuted } from "./gameData.js";

class ClickerSound {
  constructor() {
    this.ctx = null;
    this.noiseBuffer = null;
    this.lastClickAt = 0;
  }

  ensureContext() {
    if (isSoundMuted() || typeof window === "undefined") return null;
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
      const buffer = this.ctx.createBuffer(1, Math.floor(sampleRate * 0.25), sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < data.length; i += 1) {
        data[i] = Math.random() * 2 - 1;
      }
      this.noiseBuffer = buffer;
    }
    return this.ctx;
  }

  tone(freq, duration, { type = "sine", volume = 0.08, endFreq = null, delay = 0 } = {}) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const start = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, start);
    if (endFreq !== null) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), start + duration);
    }
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(volume, start + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(start);
    osc.stop(start + duration + 0.02);
  }

  fizz(duration = 0.08, volume = 0.032, delay = 0, filterFreq = 2400) {
    const ctx = this.ensureContext();
    if (!ctx || !this.noiseBuffer) return;
    const start = ctx.currentTime + delay;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.setValueAtTime(filterFreq, start);
    filter.Q.setValueAtTime(1.2, start);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(volume, start + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    src.start(start);
    src.stop(start + duration + 0.02);
  }

  playBeerClick(combo = 0, feverActive = false) {
    const now = performance.now();
    if (now - this.lastClickAt < 35) return;
    this.lastClickAt = now;
    const pentatonicSteps = [1, 1.122, 1.26, 1.498, 1.682, 2, 2.245, 2.52];
    const step = pentatonicSteps[Math.min(pentatonicSteps.length - 1, Math.floor(combo / 3))];
    const base = (feverActive ? 540 : 440) * step + Math.random() * 24;
    this.tone(base, 0.075, { type: "triangle", volume: feverActive ? 0.085 : 0.07, endFreq: base * 1.28 });
    if (feverActive) {
      this.tone(base * 1.5, 0.06, { type: "sine", volume: 0.035, delay: 0.015 });
    }
    this.fizz(0.065, feverActive ? 0.036 : 0.025);
  }

  playFeverStart() {
    this.tone(523.25, 0.09, { type: "triangle", volume: 0.085 });
    this.tone(659.25, 0.09, { type: "triangle", volume: 0.085, delay: 0.06 });
    this.tone(783.99, 0.1, { type: "triangle", volume: 0.09, delay: 0.12 });
    this.tone(1046.5, 0.22, { type: "triangle", volume: 0.095, delay: 0.18 });
  }

  playCarnivalStart() {
    const notes = [523.25, 659.25, 783.99, 659.25, 783.99, 1046.5];
    notes.forEach((freq, idx) => {
      this.tone(freq, idx === notes.length - 1 ? 0.28 : 0.1, {
        type: "triangle",
        volume: 0.095,
        delay: idx * 0.075
      });
    });
  }

  playCelebrate1989() {
    [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((freq, idx) => {
      this.tone(freq, 0.22, { type: "triangle", volume: 0.09, delay: idx * 0.065 });
    });
  }

  playGoldenKeg() {
    this.tone(783.99, 0.08, { type: "sine", volume: 0.09 });
    this.tone(987.77, 0.08, { type: "sine", volume: 0.09, delay: 0.05 });
    this.tone(1318.51, 0.18, { type: "triangle", volume: 0.1, delay: 0.1 });
  }

  playWhip() {
    this.tone(240, 0.08, { type: "sawtooth", volume: 0.06, endFreq: 1400 });
    this.fizz(0.09, 0.085, 0.065, 3200);
    this.tone(1100, 0.06, { type: "triangle", volume: 0.075, endFreq: 280, delay: 0.07 });
  }

  playBuyUnit() {
    this.tone(392, 0.08, { type: "triangle", volume: 0.08, endFreq: 523.25 });
    this.tone(659.25, 0.11, { type: "triangle", volume: 0.075, delay: 0.045 });
  }

  playUpgrade(isSpecial = false) {
    if (isSpecial) {
      this.tone(587.33, 0.08, { type: "triangle", volume: 0.085 });
      this.tone(880, 0.09, { type: "triangle", volume: 0.085, delay: 0.06 });
      this.tone(1174.66, 0.18, { type: "triangle", volume: 0.095, delay: 0.12 });
      return;
    }
    this.tone(587.33, 0.08, { type: "triangle", volume: 0.08 });
    this.tone(739.99, 0.08, { type: "triangle", volume: 0.08, delay: 0.06 });
    this.tone(880, 0.16, { type: "triangle", volume: 0.09, delay: 0.12 });
  }

  playError() {
    this.tone(190, 0.1, { type: "sawtooth", volume: 0.045, endFreq: 135 });
  }
}

export const clickerSound = new ClickerSound();
