// Fully procedural WebAudio sound engine. No external assets, works offline.
export class AudioEngine {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.sfx = null;
    this.ambient = null;
    this.enabled = true;
    this.volume = 0.75;
    this.last = new Map();
    this.noise = null;
    this.ambientNodes = [];
    this.ready = false;
  }

  init() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
      return;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();
    this.master = this.ctx.createGain();
    this.master.gain.value = this.volume;
    const comp = this.ctx.createDynamicsCompressor();
    comp.threshold.value = -16;
    comp.knee.value = 18;
    comp.ratio.value = 5;
    comp.attack.value = 0.003;
    comp.release.value = 0.22;
    this.master.connect(comp);
    comp.connect(this.ctx.destination);
    this.sfx = this.ctx.createGain();
    this.sfx.gain.value = 0.9;
    this.sfx.connect(this.master);
    this.ambient = this.ctx.createGain();
    this.ambient.gain.value = 0.0;
    this.ambient.connect(this.master);
    // shared noise buffer
    const len = this.ctx.sampleRate * 2;
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    this.noise = buf;
    this.ready = true;
  }

  setVolume(v) {
    this.volume = v;
    if (this.master) this.master.gain.value = v;
  }

  throttled(key, ms) {
    const now = performance.now();
    const last = this.last.get(key) || 0;
    if (now - last < ms) return false;
    this.last.set(key, now);
    return true;
  }

  tone({ freq = 440, end = freq, type = 'sine', dur = 0.2, vol = 0.2, delay = 0, attack = 0.005, dest = null }) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime + delay;
    const o = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(Math.max(20, freq), t);
    o.frequency.exponentialRampToValueAtTime(Math.max(20, end), t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, vol), t + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g);
    g.connect(dest || this.sfx);
    o.start(t);
    o.stop(t + dur + 0.02);
  }

  burst({ dur = 0.15, vol = 0.3, type = 'lowpass', freq = 1200, q = 1, delay = 0, rate = 1 }) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime + delay;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noise;
    src.playbackRate.value = rate;
    const f = this.ctx.createBiquadFilter();
    f.type = type;
    f.frequency.setValueAtTime(freq, t);
    f.Q.value = q;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, vol), t + 0.004);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(f);
    f.connect(g);
    g.connect(this.sfx);
    src.start(t, Math.random() * 1.2);
    src.stop(t + dur + 0.03);
  }

  gunshot(id, upgraded = false) {
    if (!this.ready) return;
    const cfg = {
      m1911: { dur: 0.16, vol: 0.34, freq: 1800, thump: 130, crack: 0.9 },
      mp5: { dur: 0.1, vol: 0.26, freq: 2400, thump: 150, crack: 0.7 },
      ak47: { dur: 0.17, vol: 0.4, freq: 1500, thump: 100, crack: 1.1 },
      m16: { dur: 0.13, vol: 0.32, freq: 1900, thump: 130, crack: 0.95 },
      spas12: { dur: 0.3, vol: 0.55, freq: 900, thump: 72, crack: 1.25 },
      rpd: { dur: 0.13, vol: 0.36, freq: 1300, thump: 95, crack: 1.05 },
      raygun: { dur: 0.32, vol: 0.34, freq: 2600, thump: 420, crack: 0.5 }
    }[id] || { dur: 0.15, vol: 0.3, freq: 1600, thump: 120, crack: 1 };
    if (id === 'raygun') {
      this.tone({ freq: upgraded ? 1250 : 980, end: 120, type: 'sawtooth', dur: 0.32, vol: 0.2 });
      this.tone({ freq: 2100, end: 280, type: 'square', dur: 0.2, vol: 0.06 });
      this.burst({ dur: 0.22, vol: 0.15, type: 'bandpass', freq: 2400, q: 2 });
      return;
    }
    this.burst({ dur: cfg.dur, vol: cfg.vol, type: 'lowpass', freq: cfg.freq, q: 0.7 });
    this.burst({ dur: cfg.dur * 0.55, vol: cfg.vol * 0.6, type: 'highpass', freq: 2600, q: 0.5 });
    this.tone({ freq: cfg.thump * (upgraded ? 1.15 : 1), end: cfg.thump * 0.45, type: 'triangle', dur: cfg.dur * 0.9, vol: cfg.vol * 0.7 });
    if (cfg.crack > 1) this.tone({ freq: 90, end: 40, type: 'sine', dur: 0.32, vol: 0.25 });
  }

  empty() { this.tone({ freq: 2200, end: 900, type: 'square', dur: 0.035, vol: 0.06 }); }

  reload(id, upgraded = false) {
    if (!this.ready) return;
    const s = id === 'rpd' ? 1.6 : id === 'spas12' ? 1.2 : 1;
    this.burst({ dur: 0.05, vol: 0.12, type: 'bandpass', freq: 1800, q: 3, delay: 0.06 });
    this.tone({ freq: 420, end: 280, type: 'square', dur: 0.05, vol: 0.08, delay: 0.28 });
    this.burst({ dur: 0.07, vol: 0.15, type: 'bandpass', freq: 1200, q: 2, delay: 0.48 * s });
    this.tone({ freq: 620, end: 360, type: 'square', dur: 0.05, vol: 0.09, delay: 0.75 * s });
    this.burst({ dur: 0.04, vol: 0.13, type: 'highpass', freq: 2600, delay: 0.95 * s });
    if (upgraded) this.tone({ freq: 1300, end: 2000, type: 'sine', dur: 0.18, vol: 0.05, delay: 1.0 * s });
  }

  hit(head = false) {
    if (!this.ready) return;
    this.tone({ freq: head ? 1600 : 1050, end: head ? 1200 : 800, type: 'square', dur: 0.035, vol: 0.045 });
  }

  kill() {
    if (!this.ready) return;
    this.tone({ freq: 700, end: 1400, type: 'triangle', dur: 0.09, vol: 0.05 });
  }

  groan() {
    if (!this.ready || !this.throttled('groan', 520)) return;
    const base = 58 + Math.random() * 46;
    const t = this.ctx.currentTime;
    const o = this.ctx.createOscillator();
    const o2 = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    const f = this.ctx.createBiquadFilter();
    f.type = 'lowpass'; f.frequency.value = 420 + Math.random() * 300; f.Q.value = 3;
    o.type = 'sawtooth'; o2.type = 'sine';
    o.frequency.setValueAtTime(base * 1.4, t);
    o.frequency.linearRampToValueAtTime(base * 0.75, t + 1.1);
    o2.frequency.setValueAtTime(base * 0.5, t);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.055, t + 0.18);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 1.3);
    o.connect(f); o2.connect(f); f.connect(g); g.connect(this.sfx);
    o.start(t); o2.start(t); o.stop(t + 1.35); o2.stop(t + 1.35);
  }

  zombieHit() {
    if (!this.ready) return;
    this.burst({ dur: 0.08, vol: 0.2, type: 'lowpass', freq: 700, q: 1 });
    this.tone({ freq: 140, end: 60, type: 'sine', dur: 0.09, vol: 0.12 });
  }

  zombieDie() {
    if (!this.ready) return;
    this.tone({ freq: 120, end: 38, type: 'sawtooth', dur: 0.4, vol: 0.1 });
    this.burst({ dur: 0.25, vol: 0.14, type: 'lowpass', freq: 500 });
  }

  zombieAttack() {
    if (!this.ready) return;
    this.burst({ dur: 0.18, vol: 0.22, type: 'bandpass', freq: 900, q: 1.2 });
    this.tone({ freq: 180, end: 70, type: 'sawtooth', dur: 0.18, vol: 0.1 });
  }

  playerHurt() {
    if (!this.ready) return;
    this.burst({ dur: 0.3, vol: 0.26, type: 'lowpass', freq: 600 });
    this.tone({ freq: 110, end: 48, type: 'sine', dur: 0.35, vol: 0.25 });
  }

  jump() { this.burst({ dur: 0.08, vol: 0.08, type: 'lowpass', freq: 500 }); }
  land() { this.burst({ dur: 0.12, vol: 0.16, type: 'lowpass', freq: 300 }); this.tone({ freq: 80, end: 45, type: 'sine', dur: 0.14, vol: 0.14 }); }
  step() { if (this.throttled('step', 330)) this.burst({ dur: 0.055, vol: 0.045, type: 'lowpass', freq: 360 }); }

  purchase() {
    if (!this.ready) return;
    this.tone({ freq: 880, end: 880, type: 'square', dur: 0.06, vol: 0.07 });
    this.tone({ freq: 1320, end: 1320, type: 'square', dur: 0.08, vol: 0.07, delay: 0.08 });
    this.tone({ freq: 1760, end: 1760, type: 'sine', dur: 0.16, vol: 0.06, delay: 0.15 });
  }

  denied() {
    this.tone({ freq: 220, end: 140, type: 'square', dur: 0.16, vol: 0.09 });
    this.tone({ freq: 150, end: 90, type: 'square', dur: 0.2, vol: 0.08, delay: 0.12 });
  }

  door() {
    if (!this.ready) return;
    this.burst({ dur: 0.5, vol: 0.24, type: 'lowpass', freq: 800 });
    this.tone({ freq: 70, end: 42, type: 'sawtooth', dur: 0.8, vol: 0.16 });
    this.tone({ freq: 220, end: 110, type: 'square', dur: 0.35, vol: 0.05, delay: 0.3 });
  }

  repair() {
    if (!this.ready) return;
    this.burst({ dur: 0.1, vol: 0.18, type: 'bandpass', freq: 900, q: 2 });
    this.tone({ freq: 340, end: 520, type: 'triangle', dur: 0.12, vol: 0.08 });
  }

  woodBreak() {
    if (!this.ready) return;
    this.burst({ dur: 0.16, vol: 0.24, type: 'highpass', freq: 900 });
    this.burst({ dur: 0.1, vol: 0.2, type: 'lowpass', freq: 600, delay: 0.03 });
  }

  roundStart(round) {
    if (!this.ready) return;
    this.tone({ freq: 55, end: 42, type: 'sine', dur: 1.8, vol: 0.25 });
    this.tone({ freq: 220, end: 110, type: 'sawtooth', dur: 1.2, vol: 0.05 });
    this.tone({ freq: 660, end: 660, type: 'triangle', dur: 0.5, vol: 0.07, delay: 0.4 });
    this.tone({ freq: 880, end: 880, type: 'triangle', dur: 0.8, vol: 0.06, delay: 0.55 });
    if (round % 10 === 0) {
      this.tone({ freq: 130, end: 60, type: 'sawtooth', dur: 2.4, vol: 0.16, delay: 0.2 });
      this.tone({ freq: 98, end: 49, type: 'square', dur: 2.2, vol: 0.08, delay: 0.5 });
    }
  }

  roundEnd() {
    if (!this.ready) return;
    this.tone({ freq: 523, end: 523, type: 'triangle', dur: 0.3, vol: 0.09 });
    this.tone({ freq: 659, end: 659, type: 'triangle', dur: 0.35, vol: 0.09, delay: 0.18 });
    this.tone({ freq: 784, end: 784, type: 'triangle', dur: 0.5, vol: 0.09, delay: 0.36 });
    this.tone({ freq: 1046, end: 1046, type: 'sine', dur: 0.7, vol: 0.07, delay: 0.54 });
  }

  powerOn() {
    if (!this.ready) return;
    this.tone({ freq: 40, end: 90, type: 'sawtooth', dur: 1.4, vol: 0.14 });
    this.tone({ freq: 200, end: 400, type: 'square', dur: 0.5, vol: 0.05, delay: 0.5 });
    this.burst({ dur: 0.3, vol: 0.18, type: 'bandpass', freq: 2400, q: 1.4, delay: 0.2 });
    this.tone({ freq: 880, end: 1760, type: 'sine', dur: 0.5, vol: 0.07, delay: 0.9 });
  }

  boxTick() {
    if (!this.ready) return;
    this.tone({ freq: 500 + Math.random() * 900, end: 500 + Math.random() * 600, type: 'square', dur: 0.035, vol: 0.035 });
  }

  boxWin() {
    if (!this.ready) return;
    [523, 659, 784, 1046, 1318].forEach((f, i) => this.tone({ freq: f, end: f, type: 'triangle', dur: 0.28, vol: 0.08, delay: i * 0.09 }));
    this.burst({ dur: 0.6, vol: 0.1, type: 'highpass', freq: 3000 });
  }

  boxOpen() {
    this.burst({ dur: 0.3, vol: 0.16, type: 'lowpass', freq: 600 });
    this.tone({ freq: 200, end: 100, type: 'square', dur: 0.2, vol: 0.05 });
  }

  perkJingle() {
    if (!this.ready) return;
    [392, 523, 659, 784, 1046].forEach((f, i) => this.tone({ freq: f, end: f, type: 'triangle', dur: 0.22, vol: 0.07, delay: i * 0.07 }));
  }

  pap() {
    if (!this.ready) return;
    this.tone({ freq: 120, end: 1200, type: 'sawtooth', dur: 1.6, vol: 0.1 });
    this.burst({ dur: 1.2, vol: 0.12, type: 'bandpass', freq: 2600, q: 2 });
    [523, 784, 1046, 1568].forEach((f, i) => this.tone({ freq: f, end: f * 1.2, type: 'sine', dur: 0.35, vol: 0.08, delay: 0.6 + i * 0.16 }));
  }

  explosion() {
    if (!this.ready) return;
    this.burst({ dur: 0.75, vol: 0.55, type: 'lowpass', freq: 1000, q: 0.6 });
    this.burst({ dur: 0.35, vol: 0.35, type: 'highpass', freq: 1800, q: 0.5 });
    this.tone({ freq: 95, end: 28, type: 'sine', dur: 0.9, vol: 0.4 });
  }

  grenadeBounce() {
    if (!this.ready || !this.throttled('gb', 90)) return;
    this.tone({ freq: 900, end: 500, type: 'square', dur: 0.045, vol: 0.035 });
  }

  powerup() {
    if (!this.ready) return;
    [660, 880, 1100, 1320].forEach((f, i) => this.tone({ freq: f, end: f, type: 'sine', dur: 0.22, vol: 0.08, delay: i * 0.05 }));
  }

  roundBell() {
    if (!this.ready) return;
    this.tone({ freq: 180, end: 90, type: 'sine', dur: 2.5, vol: 0.18 });
    this.tone({ freq: 540, end: 270, type: 'sine', dur: 1.8, vol: 0.04, delay: 0.1 });
  }

  elevatorDing() {
    this.tone({ freq: 1046, end: 1046, type: 'sine', dur: 0.4, vol: 0.08 });
    this.tone({ freq: 784, end: 784, type: 'sine', dur: 0.5, vol: 0.06, delay: 0.3 });
  }

  gameOver() {
    if (!this.ready) return;
    this.tone({ freq: 110, end: 32, type: 'sawtooth', dur: 2.6, vol: 0.22 });
    this.tone({ freq: 55, end: 27, type: 'sine', dur: 3.2, vol: 0.28 });
    this.burst({ dur: 2.0, vol: 0.12, type: 'lowpass', freq: 300 });
  }

  startAmbient() {
    if (!this.ready || this.ambientNodes.length) return;
    const t = this.ctx.currentTime;
    // wind noise
    const src = this.ctx.createBufferSource();
    src.buffer = this.noise;
    src.loop = true;
    const f = this.ctx.createBiquadFilter();
    f.type = 'lowpass'; f.frequency.value = 340; f.Q.value = 0.8;
    const g = this.ctx.createGain(); g.gain.value = 0.05;
    src.connect(f); f.connect(g); g.connect(this.ambient);
    src.start(t);
    // low drone
    const o = this.ctx.createOscillator(); o.type = 'sine'; o.frequency.value = 43;
    const og = this.ctx.createGain(); og.gain.value = 0.035;
    o.connect(og); og.connect(this.ambient); o.start(t);
    const o2 = this.ctx.createOscillator(); o2.type = 'triangle'; o2.frequency.value = 64.5;
    const og2 = this.ctx.createGain(); og2.gain.value = 0.012;
    o2.connect(og2); og2.connect(this.ambient); o2.start(t);
    this.ambientNodes = [src, o, o2, g, og, og2, f];
    this.ambient.gain.cancelScheduledValues(t);
    this.ambient.gain.setValueAtTime(0.0001, t);
    this.ambient.gain.exponentialRampToValueAtTime(0.7, t + 2.5);
  }

  stopAmbient() {
    if (!this.ctx || !this.ambientNodes.length) return;
    const t = this.ctx.currentTime;
    this.ambient.gain.cancelScheduledValues(t);
    this.ambient.gain.setValueAtTime(this.ambient.gain.value, t);
    this.ambient.gain.exponentialRampToValueAtTime(0.0001, t + 0.8);
    const nodes = this.ambientNodes;
    this.ambientNodes = [];
    setTimeout(() => { for (const n of nodes) { try { n.stop?.(); n.disconnect?.(); } catch {} } }, 1000);
  }
}

export const audio = new AudioEngine();
