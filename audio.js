/* Neon Dodge — tiny Web Audio synthesizer (no audio files) */
(() => {
  'use strict';

  class NeonAudio {
    constructor(muted) {
      this.muted = Boolean(muted);
      this.ac = null;
      this.master = null;
      this.noiseBuffer = null;
      this.volume = 0.9;
    }

    ensure() {
      if (this.ac) {
        if (this.ac.state === 'suspended') this.ac.resume().catch(() => {});
        return this.ac;
      }
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      try {
        this.ac = new AC();
        this.master = this.ac.createGain();
        this.master.gain.value = this.muted ? 0 : this.volume;
        this.master.connect(this.ac.destination);
      } catch (_) {
        this.ac = null;
        this.master = null;
      }
      return this.ac;
    }

    unlock() {
      const ac = this.ensure();
      if (ac && ac.state === 'suspended') ac.resume().catch(() => {});
    }

    setMuted(muted) {
      this.muted = Boolean(muted);
      if (this.ac && this.master) {
        const now = this.ac.currentTime;
        this.master.gain.cancelScheduledValues(now);
        this.master.gain.setTargetAtTime(this.muted ? 0 : this.volume, now, 0.015);
      }
    }

    tone({ freq, end, dur = 0.12, type = 'sine', vol = 0.08, when = 0, attack = 0.01 }) {
      if (!this.ac || this.muted) return;
      try {
        const t0 = this.ac.currentTime + when;
        const osc = this.ac.createOscillator();
        const gain = this.ac.createGain();
        osc.type = type;
        osc.frequency.setValueAtTime(freq, t0);
        if (end) osc.frequency.exponentialRampToValueAtTime(Math.max(20, end), t0 + dur);
        gain.gain.setValueAtTime(0.0001, t0);
        gain.gain.exponentialRampToValueAtTime(Math.max(0.0002, vol), t0 + attack);
        gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
        osc.connect(gain);
        gain.connect(this.master);
        osc.start(t0);
        osc.stop(t0 + dur + 0.04);
      } catch (_) { /* audio is a progressive enhancement */ }
    }

    noise({ dur = 0.2, vol = 0.08, cutoff = 1600, when = 0 }) {
      if (!this.ac || this.muted) return;
      try {
        if (!this.noiseBuffer) {
          const length = Math.floor(this.ac.sampleRate * 0.5);
          const buffer = this.ac.createBuffer(1, length, this.ac.sampleRate);
          const data = buffer.getChannelData(0);
          for (let i = 0; i < length; i++) data[i] = Math.random() * 2 - 1;
          this.noiseBuffer = buffer;
        }
        const t0 = this.ac.currentTime + when;
        const src = this.ac.createBufferSource();
        const filter = this.ac.createBiquadFilter();
        const gain = this.ac.createGain();
        src.buffer = this.noiseBuffer;
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(cutoff, t0);
        filter.frequency.exponentialRampToValueAtTime(Math.max(120, cutoff * 0.3), t0 + dur);
        gain.gain.setValueAtTime(Math.max(0.0002, vol), t0);
        gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
        src.connect(filter);
        filter.connect(gain);
        gain.connect(this.master);
        src.start(t0);
        src.stop(t0 + dur + 0.03);
      } catch (_) { /* noop */ }
    }

    start() {
      this.unlock();
      this.tone({ freq: 392, end: 587.33, dur: 0.13, type: 'triangle', vol: 0.1, when: 0.01, attack: 0.006 });
      this.tone({ freq: 587.33, dur: 0.16, type: 'sine', vol: 0.09, when: 0.09, attack: 0.006 });
      this.tone({ freq: 880, dur: 0.18, type: 'sine', vol: 0.07, when: 0.14, attack: 0.006 });
    }

    tick() {
      this.tone({ freq: 880, end: 932, dur: 0.045, type: 'sine', vol: 0.026, attack: 0.004 });
    }

    orb() {
      this.tone({ freq: 1046.5, dur: 0.11, type: 'triangle', vol: 0.1, when: 0, attack: 0.004 });
      this.tone({ freq: 1318.5, dur: 0.12, type: 'triangle', vol: 0.09, when: 0.055, attack: 0.004 });
      this.tone({ freq: 1568, dur: 0.2, type: 'sine', vol: 0.08, when: 0.11, attack: 0.004 });
      this.tone({ freq: 2093, dur: 0.16, type: 'sine', vol: 0.035, when: 0.15, attack: 0.004 });
    }

    collide() {
      this.noise({ dur: 0.32, vol: 0.14, cutoff: 1800 });
      this.tone({ freq: 240, end: 52, dur: 0.4, type: 'sawtooth', vol: 0.1, attack: 0.004 });
      this.tone({ freq: 105, end: 38, dur: 0.46, type: 'triangle', vol: 0.16, attack: 0.006 });
      this.tone({ freq: 64, end: 30, dur: 0.5, type: 'sine', vol: 0.16, attack: 0.008, when: 0.04 });
    }

    retry() {
      this.tone({ freq: 523.25, end: 783.99, dur: 0.12, type: 'triangle', vol: 0.085, attack: 0.004 });
      this.tone({ freq: 1046.5, dur: 0.13, type: 'sine', vol: 0.055, when: 0.07, attack: 0.004 });
    }

    chime() {
      this.tone({ freq: 659.25, dur: 0.22, type: 'sine', vol: 0.07, when: 0.28, attack: 0.02 });
      this.tone({ freq: 987.77, dur: 0.3, type: 'sine', vol: 0.06, when: 0.36, attack: 0.02 });
    }

    ui() {
      this.tone({ freq: 660, dur: 0.055, type: 'sine', vol: 0.05, attack: 0.004 });
    }
  }

  window.NeonAudio = NeonAudio;
})();
