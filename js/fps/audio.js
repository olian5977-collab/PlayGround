/* DEADSAND — procedural Web Audio soundscape.
   No sample files: gunshots, groans, impacts and wind are synthesized. */

export class Sound {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.wind = null;
    this.volume = 0.8;
    this.muted = false;
    this.noise = null;
  }

  ensure() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume();
      return;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();
    this.master = this.ctx.createGain();
    this.master.gain.value = this.muted ? 0 : this.volume;
    this.master.connect(this.ctx.destination);

    // reusable white noise
    const len = this.ctx.sampleRate * 2;
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    this.noise = buf;

    this.startWind();
  }

  setVolume(v) {
    this.volume = Math.max(0, Math.min(1, v));
    if (this.master) this.master.gain.setTargetAtTime(this.muted ? 0 : this.volume, this.ctx.currentTime, 0.05);
  }
  setMuted(m) {
    this.muted = m;
    if (this.master) this.master.gain.setTargetAtTime(m ? 0 : this.volume, this.ctx.currentTime, 0.05);
  }

  startWind() {
    if (!this.ctx || this.wind) return;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noise; src.loop = true;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass'; filter.frequency.value = 420; filter.Q.value = 0.6;
    const gain = this.ctx.createGain(); gain.gain.value = 0.028;
    const lfo = this.ctx.createOscillator(); lfo.frequency.value = 0.08;
    const lfoGain = this.ctx.createGain(); lfoGain.gain.value = 160;
    lfo.connect(lfoGain); lfoGain.connect(filter.frequency);
    src.connect(filter); filter.connect(gain); gain.connect(this.master);
    src.start(); lfo.start();
    this.wind = { src, gain, filter };
  }

  noiseBurst(dur = 0.1, gain = 0.2, filterType = 'bandpass', freq = 1200, q = 0.8, when = 0) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime + when;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noise;
    const f = this.ctx.createBiquadFilter();
    f.type = filterType; f.frequency.value = freq; f.Q.value = q;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(gain, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(f); f.connect(g); g.connect(this.master);
    src.start(t); src.stop(t + dur + 0.02);
  }

  tone(freq, dur, type = 'sine', gain = 0.1, slide = 0, when = 0) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime + when;
    const o = this.ctx.createOscillator();
    o.type = type; o.frequency.setValueAtTime(freq, t);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(20, freq + slide), t + dur);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(gain, t + 0.006);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(this.master);
    o.start(t); o.stop(t + dur + 0.02);
  }

  shot(id = 'pistol') {
    if (!this.ctx) return;
    const profiles = {
      pistol: [0.09, 0.32, 1500, 240, 0.032],
      smg: [0.07, 0.24, 1900, 320, 0.022],
      shotgun: [0.22, 0.55, 900, 120, 0.05],
      rifle: [0.12, 0.42, 1100, 170, 0.04],
      sniper: [0.3, 0.6, 780, 90, 0.07],
      lmg: [0.11, 0.38, 950, 140, 0.045],
    };
    const [dur, vol, freq, low, thump] = profiles[id] || profiles.pistol;
    this.noiseBurst(dur, vol, 'lowpass', freq, 0.7);
    this.noiseBurst(dur * 0.45, vol * 0.35, 'highpass', freq * 2.2, 0.8, 0.006);
    this.tone(low, dur * 1.4, 'triangle', vol * 0.6, -low * 0.7);
    this.tone(72, thump, 'sine', vol * 0.7, -30);
  }

  empty() { this.noiseBurst(0.035, 0.14, 'highpass', 2800, 1.5); this.tone(180, 0.04, 'square', 0.04); }
  reloadStart() {
    this.noiseBurst(0.05, 0.16, 'highpass', 2200, 1);
    this.tone(330, 0.06, 'square', 0.035, -60, 0.02);
  }
  reloadEnd() {
    this.noiseBurst(0.045, 0.2, 'highpass', 1800, 1, 0);
    this.tone(240, 0.07, 'square', 0.045, 90, 0.035);
  }
  hit(head = false) {
    this.tone(head ? 1500 : 900, 0.055, 'square', head ? 0.07 : 0.045, -200);
    if (head) this.tone(2100, 0.06, 'sine', 0.05, 300, 0.01);
  }
  kill() {
    this.tone(300, 0.12, 'triangle', 0.07, -120);
    this.tone(150, 0.18, 'sine', 0.06, -60, 0.02);
  }
  hurt() {
    this.noiseBurst(0.2, 0.3, 'lowpass', 500, 0.7);
    this.tone(90, 0.25, 'sawtooth', 0.1, -40);
  }
  footstep(soft = 1) {
    this.noiseBurst(0.055, 0.035 * soft, 'lowpass', 520, 0.6);
    this.tone(96, 0.05, 'sine', 0.025 * soft);
  }
  jump() { this.noiseBurst(0.08, 0.05, 'lowpass', 700, 0.6); }
  land() { this.noiseBurst(0.12, 0.09, 'lowpass', 380, 0.8); this.tone(70, 0.1, 'sine', 0.06, -20); }
  purchase() {
    this.tone(660, 0.08, 'sine', 0.06);
    this.tone(990, 0.1, 'sine', 0.05, 0, 0.08);
    this.tone(1320, 0.14, 'sine', 0.035, 0, 0.16);
  }
  error() {
    this.tone(180, 0.09, 'square', 0.06, -30);
    this.tone(140, 0.12, 'square', 0.05, -20, 0.09);
  }
  pickup() { this.tone(520, 0.07, 'sine', 0.055); this.tone(780, 0.09, 'sine', 0.05, 0, 0.06); }
  waveStart(n = 1) {
    if (!this.ctx) return;
    const base = 110;
    [0, 0.32, 0.64].forEach((w, i) => {
      const o = this.ctx.createOscillator();
      o.type = 'sawtooth';
      o.frequency.setValueAtTime(base * (1 + i * 0.12), this.ctx.currentTime + w);
      o.frequency.exponentialRampToValueAtTime(base * (1.7 + i * 0.15), this.ctx.currentTime + w + 0.9);
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.0001, this.ctx.currentTime + w);
      g.gain.linearRampToValueAtTime(0.055, this.ctx.currentTime + w + 0.18);
      g.gain.exponentialRampToValueAtTime(0.0001, this.ctx.currentTime + w + 0.95);
      const f = this.ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 700;
      o.connect(f); f.connect(g); g.connect(this.master);
      o.start(this.ctx.currentTime + w); o.stop(this.ctx.currentTime + w + 1);
    });
    this.noiseBurst(1.4, 0.05, 'lowpass', 300, 0.5, 0.1);
  }
  waveClear() {
    [523, 659, 784, 1046].forEach((f, i) => this.tone(f, 0.16, 'triangle', 0.05, 0, i * 0.11));
  }
  growl(pan = 0, dist = 10, big = false) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const vol = Math.max(0.006, 0.085 * (1 - Math.min(1, dist / 30)));
    const o = this.ctx.createOscillator();
    o.type = 'sawtooth';
    const f0 = (big ? 55 : 78) + Math.random() * 22;
    o.frequency.setValueAtTime(f0, t);
    o.frequency.exponentialRampToValueAtTime(f0 * (big ? 0.6 : 0.72), t + 0.6);
    const f = this.ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 340; f.Q.value = 4;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.08);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.65);
    const p = this.ctx.createStereoPanner ? this.ctx.createStereoPanner() : null;
    o.connect(f); f.connect(g);
    if (p) { p.pan.value = Math.max(-1, Math.min(1, pan)); g.connect(p); p.connect(this.master); }
    else g.connect(this.master);
    o.start(t); o.stop(t + 0.7);
    // breath
    const src = this.ctx.createBufferSource(); src.buffer = this.noise;
    const nf = this.ctx.createBiquadFilter(); nf.type = 'bandpass'; nf.frequency.value = 700 + Math.random() * 400; nf.Q.value = 2;
    const ng = this.ctx.createGain(); ng.gain.setValueAtTime(vol * 0.5, t);
    ng.gain.exponentialRampToValueAtTime(0.0001, t + 0.45);
    src.connect(nf); nf.connect(ng); ng.connect(this.master);
    src.start(t); src.stop(t + 0.5);
  }
  zombieHit() {
    this.noiseBurst(0.08, 0.1, 'lowpass', 360, 0.9);
  }
  zombieDie() {
    this.noiseBurst(0.16, 0.09, 'lowpass', 300, 0.7);
    this.tone(120, 0.2, 'sawtooth', 0.04, -60);
  }
  footstepZombie(dist, pan = 0) {
    if (dist > 16) return;
    const v = 0.03 * (1 - dist / 16);
    this.noiseBurst(0.06, v, 'lowpass', 300, 0.7);
  }
  shellDrop() {
    if (!this.ctx) return;
    const t = this.ctx.currentTime + 0.18;
    const o = this.ctx.createOscillator();
    o.type = 'sine'; o.frequency.setValueAtTime(2100 + Math.random() * 500, t);
    const g = this.ctx.createGain(); g.gain.setValueAtTime(0.018, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.15);
    o.connect(g); g.connect(this.master); o.start(t); o.stop(t + 0.2);
  }
}
