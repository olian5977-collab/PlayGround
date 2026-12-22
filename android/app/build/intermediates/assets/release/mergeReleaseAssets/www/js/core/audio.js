/* Happy Farm: Ultimate Farmer — original synthesized music & sound effects (Web Audio, no assets) */
(function () {
  'use strict';
  const HF = (window.HF = window.HF || {});

  const NOTE = { C: 0, 'C#': 1, D: 2, 'D#': 3, E: 4, F: 5, 'F#': 6, G: 7, 'G#': 8, A: 9, 'A#': 10, B: 11 };
  function freq(name) {
    const m = /^([A-G]#?)(-?\d)$/.exec(name);
    if (!m) return 440;
    const midi = 12 * (Number(m[2]) + 1) + NOTE[m[1]];
    return 440 * Math.pow(2, (midi - 69) / 12);
  }

  // 8-bar cheerful original melody (eighth-note grid, 64 steps)
  const _ = null;
  const MELODY = [
    'E5', _, 'G5', _, 'C6', _, 'B5', 'A5',
    'G5', _, 'E5', 'D5', 'C5', _, _, _,
    'F5', _, 'A5', _, 'C6', _, 'A5', 'G5',
    'F5', _, 'D5', _, 'G5', _, 'B4', 'D5',
    'E5', _, 'G5', _, 'C6', _, 'D6', 'C6',
    'B5', _, 'G5', _, 'A5', _, 'B5', _,
    'C6', _, 'A5', _, 'F5', _, 'A5', 'C6',
    'B5', _, 'G5', _, 'C5', _, _, _,
  ];
  const BASS = ['C3', 'C3', 'F2', 'G2', 'C3', 'A2', 'F2', 'G2'];
  const CHORDS = [
    ['C4', 'E4', 'G4'], ['C4', 'E4', 'G4'], ['F3', 'A3', 'C4'], ['G3', 'B3', 'D4'],
    ['C4', 'E4', 'G4'], ['A3', 'C4', 'E4'], ['F3', 'A3', 'C4'], ['G3', 'B3', 'D4'],
  ];

  class AudioEngine {
    constructor() {
      this.ctx = null;
      this.musicGain = null;
      this.sfxGain = null;
      this.musicVol = 0.45;
      this.sfxVol = 0.7;
      this.musicOn = false;
      this.hidden = false;
      this.step = 0;
      this.nextStepTime = 0;
      this.timer = null;
      this.stepDur = 60 / 112 / 2;
      this._lastSfx = {};
      this._noiseBuf = null;
      this.unlocked = false;
    }

    init() {
      if (this.ctx) return true;
      try {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return false;
        this.ctx = new AC();
        this.musicGain = this.ctx.createGain();
        this.sfxGain = this.ctx.createGain();
        this.musicGain.gain.value = this.musicVol * 0.34;
        this.sfxGain.gain.value = this.sfxVol * 0.8;
        this.musicGain.connect(this.ctx.destination);
        this.sfxGain.connect(this.ctx.destination);
        this._makeNoise();
        return true;
      } catch (e) { this.ctx = null; return false; }
    }

    _makeNoise() {
      const len = Math.floor(this.ctx.sampleRate * 0.8);
      const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const d = buf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
      this._noiseBuf = buf;
    }

    unlock() {
      if (!this.init()) return;
      if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
      this.unlocked = true;
      if (this.shouldPlayMusic()) this.startMusic();
    }

    applySettings(settings) {
      this.musicVol = Math.max(0, Math.min(1, Number(settings.music) || 0));
      this.sfxVol = Math.max(0, Math.min(1, Number(settings.sfx) || 0));
      if (this.musicGain) this.musicGain.gain.value = this.musicVol * 0.34;
      if (this.sfxGain) this.sfxGain.gain.value = this.sfxVol * 0.8;
      if (!this.shouldPlayMusic()) this.stopMusic();
      else if (this.unlocked) this.startMusic();
    }

    shouldPlayMusic() { return this.unlocked && !this.hidden && this.musicVol > 0.005; }

    setHidden(hidden) {
      this.hidden = !!hidden;
      if (this.hidden) {
        this.stopMusic();
        try { if (this.ctx && this.ctx.state === 'running') this.ctx.suspend(); } catch (e) { /* ignore */ }
      } else if (this.ctx) {
        try { this.ctx.resume(); } catch (e) { /* ignore */ }
        if (this.shouldPlayMusic()) this.startMusic();
      }
    }

    startMusic() {
      if (!this.ctx || !this.shouldPlayMusic() || this.timer) return;
      this.nextStepTime = Math.max(this.ctx.currentTime + 0.08, this.nextStepTime || 0);
      if (this.nextStepTime < this.ctx.currentTime) this.nextStepTime = this.ctx.currentTime + 0.08;
      if (this.step === 0) this.nextStepTime = this.ctx.currentTime + 0.08;
      this.timer = setInterval(() => this._tick(), 70);
      this._tick();
    }

    stopMusic() {
      if (this.timer) { clearInterval(this.timer); this.timer = null; }
    }

    _tick() {
      if (!this.ctx || !this.shouldPlayMusic()) { this.stopMusic(); return; }
      const now = this.ctx.currentTime;
      if (this.nextStepTime < now - 0.5) this.nextStepTime = now + 0.05;
      let guard = 0;
      while (this.nextStepTime < now + 0.16 && guard++ < 8) {
        this._scheduleStep(this.step, this.nextStepTime - now);
        this.nextStepTime += this.stepDur;
        this.step = (this.step + 1) % 64;
      }
    }

    _scheduleStep(step, delay) {
      const bar = Math.floor(step / 8) % 8;
      const inBar = step % 8;
      // Melody pluck
      const note = MELODY[step];
      if (note) {
        this._musicTone(freq(note), 0.42, 'triangle', 0.22, delay);
        this._musicTone(freq(note) * 2, 0.22, 'sine', 0.06, delay);
      }
      // Bass on beats 1 and 3
      if (inBar === 0 || inBar === 4) {
        this._musicTone(freq(BASS[bar]), 0.65, 'triangle', 0.25, delay);
      }
      // Soft chord pad on beat 1
      if (inBar === 0) {
        for (const n of CHORDS[bar]) this._musicTone(freq(n), 1.5, 'sine', 0.045, delay);
      }
      // Gentle shaker on off-beats
      if (inBar === 2 || inBar === 6) this._shaker(delay, 0.035);
    }

    _musicTone(f, dur, type, vol, delay) {
      if (!this.ctx || vol <= 0) return;
      const t0 = this.ctx.currentTime + Math.max(0, delay);
      const o = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      o.type = type;
      o.frequency.setValueAtTime(f, t0);
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(vol, t0 + 0.025);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      o.connect(g); g.connect(this.musicGain);
      o.start(t0); o.stop(t0 + dur + 0.05);
    }

    _shaker(delay, vol) {
      if (!this.ctx || !this._noiseBuf) return;
      const t0 = this.ctx.currentTime + Math.max(0, delay);
      const src = this.ctx.createBufferSource();
      src.buffer = this._noiseBuf;
      const hp = this.ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 6000;
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(vol, t0);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.06);
      src.connect(hp); hp.connect(g); g.connect(this.musicGain);
      src.start(t0, Math.random() * 0.5, 0.08);
    }

    /* ───────────── Sound effects ───────────── */
    _tone(f, f2, dur, type, vol, delay, dest) {
      if (!this.ctx) return;
      const t0 = this.ctx.currentTime + (delay || 0);
      const o = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      o.type = type || 'sine';
      o.frequency.setValueAtTime(Math.max(20, f), t0);
      if (f2 && f2 !== f) o.frequency.exponentialRampToValueAtTime(Math.max(20, f2), t0 + dur);
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(Math.max(0.0002, vol), t0 + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      o.connect(g); g.connect(dest || this.sfxGain);
      o.start(t0); o.stop(t0 + dur + 0.03);
    }
    _noise(dur, vol, freqHp, freqLp, delay) {
      if (!this.ctx || !this._noiseBuf) return;
      const t0 = this.ctx.currentTime + (delay || 0);
      const src = this.ctx.createBufferSource();
      src.buffer = this._noiseBuf;
      const filt = this.ctx.createBiquadFilter();
      filt.type = freqHp ? 'highpass' : 'lowpass';
      filt.frequency.setValueAtTime(freqHp || freqLp || 1200, t0);
      if (freqLp && freqHp) filt.frequency.exponentialRampToValueAtTime(freqLp, t0 + dur);
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(Math.max(0.0002, vol), t0 + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      src.connect(filt); filt.connect(g); g.connect(this.sfxGain);
      src.start(t0, Math.random() * 0.2, dur + 0.05);
    }

    sfx(name) {
      if (!this.ctx || this.sfxVol <= 0.005 || this.hidden) return;
      const now = performance.now();
      const minGap = (name === 'collect' || name === 'pop') ? 45 : 30;
      if (now - (this._lastSfx[name] || 0) < minGap) return;
      this._lastSfx[name] = now;
      const T = (f, f2, d, ty, v, dl) => this._tone(f, f2, d, ty || 'sine', v === undefined ? 0.18 : v, dl || 0);
      const N = (d, v, hp, lp, dl) => this._noise(d, v, hp, lp, dl || 0);
      switch (name) {
        case 'click': T(620, 760, 0.06, 'triangle', 0.13); break;
        case 'collect':
          T(880, 1320, 0.09, 'sine', 0.17); T(1320, 1760, 0.11, 'triangle', 0.11, 0.055); break;
        case 'pop': T(420, 760, 0.09, 'sine', 0.12); break;
        case 'plant': N(0.14, 0.1, 1800, 500); T(330, 500, 0.1, 'sine', 0.08, 0.03); break;
        case 'water':
          N(0.24, 0.1, 2400, 600); for (let i = 0; i < 3; i++) T(900 + i * 160, 1500 + i * 120, 0.07, 'sine', 0.05, i * 0.045); break;
        case 'harvest':
          N(0.1, 0.08, 2000, 900); T(523, 523, 0.09, 'triangle', 0.13, 0.02); T(659, 659, 0.09, 'triangle', 0.13, 0.09); T(784, 1046, 0.14, 'triangle', 0.12, 0.16); break;
        case 'feed': T(240, 170, 0.09, 'sawtooth', 0.06); T(220, 150, 0.08, 'sawtooth', 0.05, 0.1); break;
        case 'coin': T(1320, 1320, 0.07, 'square', 0.08); T(1760, 1760, 0.16, 'square', 0.08, 0.065); break;
        case 'cash':
          T(1200, 1200, 0.06, 'triangle', 0.14); T(1500, 1500, 0.06, 'triangle', 0.14, 0.06); T(1800, 2100, 0.22, 'triangle', 0.15, 0.12); N(0.12, 0.05, 5000, null, 0.02); break;
        case 'buy': T(660, 660, 0.08, 'triangle', 0.14); T(880, 880, 0.08, 'triangle', 0.14, 0.07); T(1320, 1320, 0.18, 'sine', 0.14, 0.14); break;
        case 'error': T(190, 140, 0.12, 'sawtooth', 0.1); T(150, 110, 0.17, 'sawtooth', 0.1, 0.11); break;
        case 'upgrade':
          [523, 659, 784, 1046].forEach((f, i) => T(f, f, 0.13, 'triangle', 0.14, i * 0.07)); N(0.25, 0.035, 4000, null, 0); break;
        case 'factory': T(300, 420, 0.13, 'square', 0.065); T(420, 520, 0.14, 'square', 0.06, 0.1); break;
        case 'bearAlert':
          T(140, 90, 0.35, 'sawtooth', 0.16); T(110, 70, 0.4, 'sawtooth', 0.14, 0.22);
          T(740, 740, 0.13, 'square', 0.08, 0.04); T(740, 740, 0.13, 'square', 0.08, 0.3); break;
        case 'bearGrab': T(160, 80, 0.3, 'sawtooth', 0.15); N(0.15, 0.08, 400, 150); break;
        case 'capture':
          N(0.2, 0.13, 2400, 500); T(520, 780, 0.14, 'triangle', 0.17, 0.05); T(784, 1046, 0.2, 'sine', 0.15, 0.16); break;
        case 'reward':
          [659, 784, 1046, 1318, 1568].forEach((f, i) => T(f, f, 0.2, 'triangle', 0.15, i * 0.085)); N(0.3, 0.035, 5000, null, 0.1); break;
        case 'truckStart':
          T(220, 330, 0.35, 'sawtooth', 0.11); T(330, 392, 0.3, 'sawtooth', 0.1, 0.2);
          T(440, 440, 0.16, 'square', 0.09, 0.46); T(554, 554, 0.26, 'square', 0.09, 0.46); break;
        case 'truckArrive':
          T(392, 392, 0.2, 'square', 0.09); T(494, 494, 0.3, 'square', 0.09, 0.16);
          T(587, 587, 0.35, 'triangle', 0.1, 0.32); break;
        case 'star':
          T(1046, 1046, 0.12, 'triangle', 0.16); T(1568, 1568, 0.28, 'triangle', 0.15, 0.08); break;
        case 'victory':
          [523, 659, 784, 1046, 1318, 1568].forEach((f, i) => { T(f, f, 0.28, 'triangle', 0.17, i * 0.11); T(f / 2, f / 2, 0.28, 'sine', 0.09, i * 0.11); });
          N(0.5, 0.05, 4500, null, 0.1); break;
        case 'defeat':
          [523, 466, 392, 311, 262].forEach((f, i) => T(f, f * 0.97, 0.3, 'triangle', 0.14, i * 0.16)); break;
        default: T(600, 720, 0.06, 'triangle', 0.12);
      }
    }
  }

  HF.AudioEngine = AudioEngine;
})();
