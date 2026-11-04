// Procedural Web Audio soundscape — no external audio files.

export class AudioEngine {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.sfx = null;
    this.ambient = null;
    this.noiseBuffer = null;
    this.enabled = true;
    this.volume = 0.7;
    this._growlTimer = 0;
  }

  init() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume();
      return;
    }
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return;
    this.ctx = new Ctx();
    this.master = this.ctx.createGain();
    this.master.gain.value = this.volume;
    this.master.connect(this.ctx.destination);

    this.sfx = this.ctx.createGain();
    this.sfx.gain.value = 0.85;
    this.sfx.connect(this.master);

    this.ambient = this.ctx.createGain();
    this.ambient.gain.value = 0.5;
    this.ambient.connect(this.master);

    const len = this.ctx.sampleRate * 2;
    const buffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    this.noiseBuffer = buffer;

    this._startAmbient();
  }

  setVolume(v) {
    this.volume = Math.max(0, Math.min(1, v));
    if (this.master) this.master.gain.value = this.enabled ? this.volume : 0;
  }

  setEnabled(on) {
    this.enabled = on;
    if (this.master) this.master.gain.value = on ? this.volume : 0;
  }

  _noise(duration, filterType, frequency, q, gain, when = 0) {
    if (!this.ctx || !this.noiseBuffer) return;
    const t = this.ctx.currentTime + when;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    src.loop = true;
    const filter = this.ctx.createBiquadFilter();
    filter.type = filterType;
    filter.frequency.setValueAtTime(frequency, t);
    filter.Q.value = q;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(gain, t + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t + duration);
    src.connect(filter).connect(g).connect(this.sfx);
    src.start(t);
    src.stop(t + duration + 0.02);
  }

  _tone(freq, endFreq, duration, gain, type = 'sine', when = 0, dest = null) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime + when;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    if (endFreq !== freq) osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), t + duration);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(gain, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + duration);
    osc.connect(g).connect(dest || this.sfx);
    osc.start(t);
    osc.stop(t + duration + 0.02);
  }

  _startAmbient() {
    if (!this.ctx || !this.noiseBuffer) return;
    const wind = this.ctx.createBufferSource();
    wind.buffer = this.noiseBuffer;
    wind.loop = true;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 420;
    filter.Q.value = 0.7;
    const gain = this.ctx.createGain();
    gain.gain.value = 0.055;
    const lfo = this.ctx.createOscillator();
    lfo.frequency.value = 0.08;
    const lfoGain = this.ctx.createGain();
    lfoGain.gain.value = 0.025;
    lfo.connect(lfoGain).connect(gain.gain);
    wind.connect(filter).connect(gain).connect(this.ambient);
    wind.start();
    lfo.start();

    const drone = this.ctx.createOscillator();
    drone.type = 'sawtooth';
    drone.frequency.value = 42;
    const droneFilter = this.ctx.createBiquadFilter();
    droneFilter.type = 'lowpass';
    droneFilter.frequency.value = 120;
    const droneGain = this.ctx.createGain();
    droneGain.gain.value = 0.025;
    drone.connect(droneFilter).connect(droneGain).connect(this.ambient);
    drone.start();
  }

  gunshot(kind) {
    if (!this.ctx) return;
    const map = {
      pistol: { noise: 0.16, freq: 1100, gain: 0.42, thump: 140, thumpGain: 0.5 },
      smg: { noise: 0.1, freq: 1600, gain: 0.3, thump: 170, thumpGain: 0.35 },
      shotgun: { noise: 0.28, freq: 700, gain: 0.58, thump: 85, thumpGain: 0.75 },
      rifle: { noise: 0.18, freq: 900, gain: 0.5, thump: 110, thumpGain: 0.6 },
      lmg: { noise: 0.2, freq: 800, gain: 0.48, thump: 95, thumpGain: 0.6 },
    };
    const p = map[kind] || map.pistol;
    const jitter = 0.92 + Math.random() * 0.16;
    this._noise(p.noise, 'lowpass', p.freq * jitter, 0.9, p.gain);
    this._noise(0.055, 'highpass', 2400, 0.6, p.gain * 0.28);
    this._tone(p.thump * jitter, 40, 0.16, p.thumpGain, 'sine');
  }

  dryFire() {
    this._noise(0.035, 'highpass', 2600, 1, 0.12);
    this._tone(900, 700, 0.025, 0.06, 'square');
  }

  reload() {
    this._noise(0.045, 'highpass', 2100, 1, 0.16);
    this._noise(0.05, 'bandpass', 800, 2, 0.14, 0.32);
    this._noise(0.06, 'highpass', 1800, 1, 0.18, 0.72);
    this._tone(300, 180, 0.06, 0.05, 'square', 0.72);
  }

  hit(headshot) {
    const now = performance.now();
    if (this._lastHit && now - this._lastHit < 32) return;
    this._lastHit = now;
    if (headshot) {
      this._tone(1500, 1250, 0.055, 0.09, 'sine');
      this._tone(2200, 2000, 0.045, 0.04, 'sine', 0.02);
    } else {
      this._tone(720, 620, 0.028, 0.045, 'square');
    }
  }

  kill() {
    this._noise(0.1, 'lowpass', 420, 1, 0.14);
    this._tone(150, 60, 0.16, 0.12, 'sine');
  }

  zombieGrowl(distance = 10, pan = 0) {
    if (!this.ctx || this.ctx.state !== 'running') return;
    const volume = Math.max(0, 1 - distance / 34) * 0.1;
    if (volume <= 0.003) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    osc.type = 'sawtooth';
    const base = 58 + Math.random() * 42;
    osc.frequency.setValueAtTime(base, t);
    osc.frequency.linearRampToValueAtTime(base * 0.62, t + 0.45);
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 320 + Math.random() * 240;
    filter.Q.value = 4;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(volume, t + 0.04);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.55);
    const panner = this.ctx.createStereoPanner ? this.ctx.createStereoPanner() : null;
    if (panner) {
      panner.pan.value = Math.max(-1, Math.min(1, pan));
      osc.connect(filter).connect(g).connect(panner).connect(this.sfx);
    } else {
      osc.connect(filter).connect(g).connect(this.sfx);
    }
    osc.start(t);
    osc.stop(t + 0.58);
    this._noise(0.25, 'bandpass', 240, 1.5, volume * 0.45);
  }

  damage() {
    this._noise(0.12, 'lowpass', 300, 1, 0.3);
    this._tone(90, 45, 0.28, 0.25, 'sine');
    this._tone(1200, 900, 0.16, 0.04, 'sine');
  }

  buy() {
    this._tone(660, 660, 0.08, 0.09, 'sine');
    this._tone(990, 990, 0.1, 0.09, 'sine', 0.09);
    this._tone(1320, 1320, 0.14, 0.06, 'sine', 0.18);
  }

  deny() {
    this._tone(180, 130, 0.16, 0.08, 'square');
  }

  waveStart() {
    this._tone(220, 440, 0.55, 0.07, 'sawtooth');
    this._tone(330, 660, 0.55, 0.05, 'sawtooth', 0.05);
    this._noise(0.6, 'lowpass', 600, 1, 0.09);
  }

  waveClear() {
    this._tone(440, 440, 0.16, 0.07, 'sine');
    this._tone(660, 660, 0.16, 0.07, 'sine', 0.15);
    this._tone(880, 880, 0.3, 0.07, 'sine', 0.3);
  }

  gameOver() {
    this._tone(180, 90, 1.4, 0.14, 'sawtooth');
    this._tone(120, 55, 1.8, 0.12, 'sine', 0.2);
    this._noise(1.5, 'lowpass', 320, 1, 0.1);
  }

  step() {
    this._noise(0.045, 'lowpass', 280, 1, 0.045);
  }
}
