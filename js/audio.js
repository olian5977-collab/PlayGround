// Tiny WebAudio sound engine — no external assets.

const NOTE = (name) => {
  const map = { C: 0, 'C#': 1, D: 2, 'D#': 3, E: 4, F: 5, 'F#': 6, G: 7, 'G#': 8, A: 9, 'A#': 10, B: 11 };
  const match = /^([A-G]#?)(-?\d)$/.exec(name);
  if (!match) return 440;
  const semitone = map[match[1]] + (Number(match[2]) + 1) * 12;
  return 440 * 2 ** ((semitone - 69) / 12);
};

export class AudioEngine {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.musicGain = null;
    this.sfxGain = null;
    this.muted = false;
    this.musicTimer = null;
    this.step = 0;
    this.ambientTimer = null;
    this.started = false;
  }

  ensure() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume();
      return this.ctx;
    }
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return null;
    this.ctx = new Ctx();
    this.master = this.ctx.createGain();
    this.master.gain.value = this.muted ? 0 : 0.75;
    this.master.connect(this.ctx.destination);
    this.sfxGain = this.ctx.createGain();
    this.sfxGain.gain.value = 0.5;
    this.sfxGain.connect(this.master);
    this.musicGain = this.ctx.createGain();
    this.musicGain.gain.value = 0.26;
    this.musicGain.connect(this.master);
    this.started = true;
    return this.ctx;
  }

  setMuted(muted) {
    this.muted = muted;
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    this.master.gain.cancelScheduledValues(t);
    this.master.gain.setTargetAtTime(muted ? 0 : 0.75, t, 0.04);
    if (muted) this.stopAmbient();
    else if (this.started) this.startAmbient();
  }

  tone(freq, duration, options = {}) {
    const ctx = this.ensure();
    if (!ctx || this.muted) return;
    const {
      type = 'sine',
      volume = 0.14,
      attack = 0.008,
      decay = duration,
      destination = this.sfxGain,
      slide = null,
      detune = 0,
      delay = 0,
    } = options;
    const start = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, start);
    if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slide), start + decay);
    if (detune) osc.detune.value = detune;
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(volume, start + attack);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    osc.connect(gain);
    gain.connect(destination);
    osc.start(start);
    osc.stop(start + duration + 0.03);
  }

  noise(duration = 0.2, volume = 0.08, filterFreq = 900, delay = 0) {
    const ctx = this.ensure();
    if (!ctx || this.muted) return;
    const sampleRate = ctx.sampleRate;
    const buffer = ctx.createBuffer(1, sampleRate * duration, sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i += 1) data[i] = Math.random() * 2 - 1;
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = filterFreq;
    filter.Q.value = 0.7;
    const gain = ctx.createGain();
    const start = ctx.currentTime + delay;
    gain.gain.setValueAtTime(volume, start);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    source.connect(filter);
    filter.connect(gain);
    gain.connect(this.sfxGain);
    source.start(start);
  }

  play(name) {
    if (this.muted) return;
    switch (name) {
      case 'click':
        this.tone(NOTE('E5'), 0.06, { type: 'triangle', volume: 0.09 });
        break;
      case 'pop':
        this.tone(NOTE('C6'), 0.1, { type: 'sine', volume: 0.12, slide: NOTE('G6') });
        break;
      case 'pump':
        this.tone(NOTE('D3'), 0.16, { type: 'triangle', volume: 0.15, slide: NOTE('A2') });
        this.noise(0.19, 0.06, 740, 0.02);
        break;
      case 'water':
        this.tone(NOTE('A5'), 0.14, { type: 'sine', volume: 0.08, slide: NOTE('E5') });
        this.noise(0.22, 0.045, 1600, 0.015);
        break;
      case 'plant':
        this.tone(NOTE('G4'), 0.12, { type: 'triangle', volume: 0.09, slide: NOTE('C5') });
        break;
      case 'harvest':
        this.tone(NOTE('C5'), 0.09, { type: 'square', volume: 0.05 });
        this.tone(NOTE('E5'), 0.15, { type: 'triangle', volume: 0.11, delay: 0.05 });
        this.noise(0.1, 0.04, 1300);
        break;
      case 'collect':
        this.tone(NOTE('E5'), 0.12, { type: 'sine', volume: 0.1 });
        this.tone(NOTE('A5'), 0.18, { type: 'sine', volume: 0.1, delay: 0.065 });
        break;
      case 'feed':
        this.noise(0.12, 0.04, 500);
        this.tone(NOTE('F4'), 0.1, { type: 'triangle', volume: 0.07 });
        break;
      case 'coin':
        this.tone(NOTE('B5'), 0.08, { type: 'triangle', volume: 0.1 });
        this.tone(NOTE('E6'), 0.24, { type: 'sine', volume: 0.1, delay: 0.065 });
        break;
      case 'sale':
        this.tone(NOTE('G5'), 0.09, { type: 'triangle', volume: 0.09 });
        this.tone(NOTE('B5'), 0.11, { type: 'triangle', volume: 0.09, delay: 0.06 });
        this.tone(NOTE('E6'), 0.2, { type: 'sine', volume: 0.09, delay: 0.12 });
        break;
      case 'craft':
        this.tone(NOTE('C4'), 0.25, { type: 'triangle', volume: 0.07, slide: NOTE('G4') });
        this.noise(0.28, 0.025, 380);
        break;
      case 'ready':
        [0, 0.09, 0.18].forEach((delay, i) => this.tone(NOTE(['C6', 'E6', 'G6'][i]), 0.17, { type: 'sine', volume: 0.09, delay }));
        break;
      case 'error':
        this.tone(NOTE('A3'), 0.14, { type: 'square', volume: 0.055, slide: NOTE('E3') });
        break;
      case 'upgrade':
        [0, 0.09, 0.18, 0.3].forEach((delay, i) => this.tone(NOTE(['C5', 'E5', 'G5', 'C6'][i]), 0.22, { type: 'triangle', volume: 0.1, delay }));
        break;
      case 'bark':
        this.tone(NOTE('C4'), 0.07, { type: 'sawtooth', volume: 0.08, slide: NOTE('E3') });
        this.tone(NOTE('D4'), 0.08, { type: 'sawtooth', volume: 0.07, slide: NOTE('F3'), delay: 0.12 });
        break;
      case 'bear':
        this.tone(NOTE('C2'), 0.65, { type: 'sawtooth', volume: 0.13, slide: NOTE('F1') });
        this.tone(NOTE('G2'), 0.5, { type: 'square', volume: 0.05, slide: NOTE('C2'), delay: 0.1 });
        this.noise(0.4, 0.07, 280);
        break;
      case 'bearHit':
        this.tone(NOTE('E3'), 0.1, { type: 'square', volume: 0.11, slide: NOTE('C3') });
        this.noise(0.12, 0.06, 520);
        break;
      case 'win':
        [0, 0.13, 0.26, 0.42, 0.58].forEach((delay, i) => this.tone(NOTE(['C5', 'E5', 'G5', 'C6', 'E6'][i]), 0.55, { type: 'triangle', volume: 0.11, delay }));
        [0, 0.13, 0.26].forEach((delay, i) => this.tone(NOTE(['C4', 'F4', 'G4'][i]), 0.7, { type: 'sine', volume: 0.06, delay }));
        break;
      case 'lose':
        [0, 0.16, 0.32, 0.5].forEach((delay, i) => this.tone(NOTE(['G4', 'F4', 'D4', 'C4'][i]), 0.42, { type: 'triangle', volume: 0.1, delay }));
        break;
      default:
        break;
    }
  }

  startAmbient() {
    if (this.ambientTimer || this.muted || !this.started) return;
    this.ambientTimer = window.setInterval(() => {
      if (!this.ctx || this.muted || document.hidden) return;
      if (Math.random() < 0.45) {
        const base = Math.random() < 0.5 ? NOTE('E6') : NOTE('G6');
        this.tone(base, 0.1, { type: 'sine', volume: 0.018, delay: 0.02, destination: this.musicGain });
        this.tone(base * 1.25, 0.08, { type: 'sine', volume: 0.012, delay: 0.11, destination: this.musicGain });
      }
    }, 5200);
  }

  stopAmbient() {
    if (this.ambientTimer) {
      clearInterval(this.ambientTimer);
      this.ambientTimer = null;
    }
    this.stopMusic();
  }

  startMusic() {
    if (this.musicTimer || this.muted || !this.started) return;
    const melody = [
      'C5', 'E5', 'G5', 'E5', 'A4', 'C5', 'E5', 'D5',
      'F4', 'A4', 'C5', 'A4', 'G4', 'B4', 'D5', 'G4',
      'C5', 'E5', 'G5', 'A5', 'G5', 'E5', 'D5', 'C5',
      'F4', 'A4', 'G4', 'B4', 'C5', 'G4', 'E4', 'G4',
    ];
    const bass = ['C3', 'C3', 'F3', 'G3', 'C3', 'A3', 'F3', 'G3'];
    this.step = 0;
    this.musicTimer = window.setInterval(() => {
      if (!this.ctx || this.muted || document.hidden) return;
      const t = this.ctx.currentTime;
      const idx = this.step % melody.length;
      const bar = Math.floor(idx / 8);
      const note = melody[idx];
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.value = NOTE(note);
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.exponentialRampToValueAtTime(0.04, t + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.34);
      osc.connect(gain);
      gain.connect(this.musicGain);
      osc.start(t);
      osc.stop(t + 0.37);
      if (idx % 8 === 0) {
        const b = this.ctx.createOscillator();
        const bg = this.ctx.createGain();
        b.type = 'sine';
        b.frequency.value = NOTE(bass[bar % bass.length]);
        bg.gain.setValueAtTime(0.0001, t);
        bg.gain.exponentialRampToValueAtTime(0.025, t + 0.05);
        bg.gain.exponentialRampToValueAtTime(0.0001, t + 0.8);
        b.connect(bg);
        bg.connect(this.musicGain);
        b.start(t);
        b.stop(t + 0.85);
      }
      if (idx % 8 === 4) {
        const chord = ['C4', 'E4', 'G4'];
        chord.forEach((n) => {
          const o = this.ctx.createOscillator();
          const g = this.ctx.createGain();
          o.type = 'sine';
          o.frequency.value = NOTE(n);
          g.gain.setValueAtTime(0.0001, t);
          g.gain.exponentialRampToValueAtTime(0.012, t + 0.12);
          g.gain.exponentialRampToValueAtTime(0.0001, t + 1.1);
          o.connect(g);
          g.connect(this.musicGain);
          o.start(t);
          o.stop(t + 1.15);
        });
      }
      this.step += 1;
    }, 430);
    this.startAmbient();
  }

  stopMusic() {
    if (this.musicTimer) {
      clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
  }

  suspend() {
    if (this.ctx && this.ctx.state === 'running') this.ctx.suspend();
  }

  resume() {
    if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume();
  }
}
