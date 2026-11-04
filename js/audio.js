// Original procedural music + SFX. No external audio assets; every sound is synthesised.
const NOTE = (n) => 440 * Math.pow(2, (n - 69) / 12);
const SCALES = {
  phrygian: [0, 1, 3, 5, 7, 8, 10],
  aeolian: [0, 2, 3, 5, 7, 8, 10],
  dorian: [0, 2, 3, 5, 7, 9, 10],
  pentatonic: [0, 2, 4, 7, 9],
  wholetone: [0, 2, 4, 6, 8, 10],
  harmonic: [0, 2, 3, 5, 7, 8, 11],
  lydian: [0, 2, 4, 6, 7, 9, 11],
  cosmic: [0, 2, 5, 7, 9]
};

const MUSIC = {
  menu: {
    bpm: 66, root: 50, scale: 'cosmic', wave: 'sine', padWave: 'triangle', arp: [0, 2, 4, 2, 4, 5, 4, 2],
    chords: [[0, 2, 4], [3, 5, 0], [4, 6, 1], [0, 2, 4]], bass: [0, 3, 4, 0], drums: 0.12, sparkle: 0.45
  },
  inferno: {
    bpm: 96, root: 41, scale: 'phrygian', wave: 'sawtooth', padWave: 'sawtooth', arp: [0, 1, 2, 4, 3, 2, 1, 0],
    chords: [[0, 2, 4], [1, 3, 5], [0, 2, 4], [4, 6, 1]], bass: [0, 0, 1, 4], drums: 0.8, sparkle: 0.22, grit: 900
  },
  frostbite: {
    bpm: 72, root: 57, scale: 'aeolian', wave: 'sine', padWave: 'triangle', arp: [0, 2, 4, 6, 4, 2, 0, 4],
    chords: [[0, 2, 4], [5, 0, 2], [3, 5, 0], [4, 6, 1]], bass: [0, 5, 3, 4], drums: 0.22, sparkle: 0.6, glass: true
  },
  cyberwar: {
    bpm: 124, root: 45, scale: 'dorian', wave: 'square', padWave: 'sawtooth', arp: [0, 3, 2, 4, 1, 4, 2, 3],
    chords: [[0, 2, 4], [3, 5, 0], [5, 0, 2], [4, 6, 1]], bass: [0, 0, 3, 5], drums: 0.9, sparkle: 0.18, grit: 1400
  },
  losteden: {
    bpm: 88, root: 48, scale: 'pentatonic', wave: 'triangle', padWave: 'sine', arp: [0, 2, 4, 2, 3, 4, 2, 0],
    chords: [[0, 2, 4], [2, 4, 0], [3, 0, 2], [4, 1, 3]], bass: [0, 0, 2, 3], drums: 0.62, sparkle: 0.3, wood: true
  },
  void: {
    bpm: 58, root: 38, scale: 'wholetone', wave: 'sine', padWave: 'sawtooth', arp: [0, 2, 4, 5, 3, 1, 4, 2],
    chords: [[0, 2, 4], [1, 3, 5], [2, 4, 0], [4, 0, 2]], bass: [0, 1, 2, 4], drums: 0.28, sparkle: 0.5, dark: true
  },
  shadow: {
    bpm: 78, root: 44, scale: 'harmonic', wave: 'triangle', padWave: 'sawtooth', arp: [0, 2, 4, 6, 5, 4, 2, 1],
    chords: [[0, 2, 4], [5, 0, 2], [3, 5, 0], [6, 1, 3]], bass: [0, 0, 5, 3], drums: 0.48, sparkle: 0.34, dark: true
  },
  reality: {
    bpm: 68, root: 53, scale: 'lydian', wave: 'sine', padWave: 'triangle', arp: [0, 2, 4, 6, 5, 4, 2, 6],
    chords: [[0, 2, 4], [2, 4, 6], [3, 5, 0], [4, 6, 1]], bass: [0, 2, 3, 4], drums: 0.34, sparkle: 0.7, glass: true
  }
};

class AudioEngine {
  constructor() {
    this.ctx = null;
    this.ready = false;
    this.musicOn = true;
    this.sfxOn = true;
    this.volume = 0.7;
    this.world = null;
    this.step = 0;
    this.nextTime = 0;
    this.timer = null;
    this.intensity = 0;
    this.noise = null;
    this.activeNodes = new Set();
  }

  init() {
    if (this.ready) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = this.volume;
      const comp = this.ctx.createDynamicsCompressor();
      comp.threshold.value = -18; comp.knee.value = 20; comp.ratio.value = 4; comp.attack.value = 0.003; comp.release.value = 0.25;
      this.master.connect(comp).connect(this.ctx.destination);
      this.musicGain = this.ctx.createGain();
      this.musicGain.gain.value = 0.34;
      this.musicGain.connect(this.master);
      this.sfxGain = this.ctx.createGain();
      this.sfxGain.gain.value = 0.7;
      this.sfxGain.connect(this.master);
      this.delay = this.ctx.createDelay(1.2);
      this.delay.delayTime.value = 0.34;
      this.feedback = this.ctx.createGain();
      this.feedback.gain.value = 0.28;
      this.delay.connect(this.feedback).connect(this.delay);
      this.delay.connect(this.musicGain);
      this.musicSend = this.ctx.createGain();
      this.musicSend.gain.value = 0.22;
      this.musicSend.connect(this.delay);
      this.noise = this.makeNoise();
      this.ready = true;
      this.applySettings();
      if (this.world) this.startScheduler();
    } catch (e) { console.warn('Audio unavailable', e); }
  }

  makeNoise() {
    const len = this.ctx.sampleRate * 2;
    const buffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let last = 0;
    for (let i = 0; i < len; i++) {
      const white = Math.random() * 2 - 1;
      last = (last + 0.02 * white) / 1.02;
      data[i] = last * 3.2;
    }
    return buffer;
  }

  applySettings() {
    if (!this.ready) return;
    this.master.gain.setTargetAtTime(this.sfxOn || this.musicOn ? this.volume : 0, this.ctx.currentTime, 0.05);
    this.musicGain.gain.setTargetAtTime(this.musicOn ? 0.32 : 0, this.ctx.currentTime, 0.1);
    this.sfxGain.gain.setTargetAtTime(this.sfxOn ? 0.7 : 0, this.ctx.currentTime, 0.05);
  }

  setSettings({ music, sfx, volume }) {
    if (music !== undefined) this.musicOn = music;
    if (sfx !== undefined) this.sfxOn = sfx;
    if (volume !== undefined) this.volume = volume;
    this.applySettings();
  }

  playMusic(worldId, intensity = 0) {
    this.init();
    if (!this.ready) return;
    this.intensity = intensity;
    if (this.world === worldId) return;
    this.world = worldId;
    this.step = 0;
    this.nextTime = this.ctx.currentTime + 0.12;
    this.startScheduler();
  }

  setIntensity(level) {
    this.intensity = Math.max(0, Math.min(2, level));
  }

  startScheduler() {
    if (this.timer) clearInterval(this.timer);
    this.timer = setInterval(() => this.schedule(), 90);
  }

  stopMusic() {
    if (this.timer) clearInterval(this.timer);
    this.timer = null;
    this.world = null;
  }

  schedule() {
    if (!this.ready || !this.world || !this.musicOn) return;
    const cfg = MUSIC[this.world] || MUSIC.menu;
    const beat = 60 / cfg.bpm;
    const now = this.ctx.currentTime;
    while (this.nextTime < now + 0.35) {
      this.playStep(cfg, this.step, this.nextTime, beat);
      this.step++;
      this.nextTime += beat / 2;
    }
  }

  playStep(cfg, step, t, beat) {
    const scale = SCALES[cfg.scale];
    const bar = Math.floor(step / 8) % cfg.chords.length;
    const half = step % 8;
    const chord = cfg.chords[bar];
    const root = cfg.root;
    const glass = cfg.glass;
    const dark = cfg.dark;
    const intensity = this.intensity;

    // Pad / chord on bar start
    if (half === 0) {
      chord.forEach((deg, i) => {
        const n = root + 12 + scale[(deg + (bar % 3)) % scale.length] + (i === 1 ? 12 : 0);
        this.musicTone(NOTE(n), t, beat * 3.4, cfg.padWave, 0.045 + (i === 0 ? 0.02 : 0), true);
      });
    }
    // Bass
    if (half === 0 || half === 4) {
      const bassDeg = cfg.bass[bar] ?? 0;
      const n = root - 12 + scale[bassDeg % scale.length];
      this.musicTone(NOTE(n), t, beat * 0.9, dark ? 'sine' : 'triangle', 0.12, false);
    }
    // Arpeggio
    const arpIndex = cfg.arp[(step + bar) % cfg.arp.length];
    const arpNote = root + 12 + scale[(arpIndex + chord[0]) % scale.length];
    if (step % 2 === 0 || Math.random() < 0.55 + cfg.sparkle * 0.3) {
      this.musicTone(NOTE(arpNote + (glass ? 12 : 0)), t, glass ? 1.1 : 0.32, glass ? 'sine' : cfg.wave,
        glass ? 0.05 : 0.035, true);
      if (glass && step % 4 === 0) {
        this.musicTone(NOTE(arpNote + 19), t + 0.03, 0.9, 'sine', 0.018, true);
      }
    }
    // Sparse high sparkle
    if (cfg.sparkle > 0.4 && step % 8 === 5) {
      this.musicTone(NOTE(root + 24 + scale[(bar * 2 + 3) % scale.length]), t, 1.6, 'sine', 0.03, true);
    }
    // Percussion
    const d = cfg.drums + intensity * 0.12;
    if (half === 0 || half === 4 || (intensity > 0 && half === 6)) {
      this.kick(t, half === 0 ? 0.22 : 0.16);
    }
    if (cfg.wood && (half === 2 || half === 6)) this.woodTick(t);
    if (d > 0.15 && (half % 2 === 1)) {
      this.hat(t, 0.02 + d * 0.02, half === 7 ? 0.14 : 0.05);
    }
    if (intensity > 0 && half === 3) this.snare(t, 0.03 + intensity * 0.02);
    if (cfg.dark && step % 16 === 0) {
      this.musicTone(NOTE(root - 5), t, beat * 6, 'sawtooth', 0.03, true);
    }
  }

  musicTone(freq, t, dur, type, gain, send) {
    if (!this.ready) return;
    const o = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    const f = this.ctx.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.value = type === 'sawtooth' ? 1200 : 4200;
    o.type = type; o.frequency.value = freq;
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(gain, t + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(f).connect(g);
    g.connect(this.musicGain);
    if (send) g.connect(this.musicSend);
    o.start(t); o.stop(t + dur + 0.05);
    this.track(o);
  }

  kick(t, gain) {
    const o = this.ctx.createOscillator(), g = this.ctx.createGain();
    o.type = 'sine'; o.frequency.setValueAtTime(130, t); o.frequency.exponentialRampToValueAtTime(42, t + 0.15);
    g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.28);
    o.connect(g).connect(this.musicGain); o.start(t); o.stop(t + 0.3); this.track(o);
  }

  hat(t, gain, dur = 0.05) {
    const s = this.ctx.createBufferSource(); s.buffer = this.noise;
    const f = this.ctx.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = 7000;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    s.connect(f).connect(g).connect(this.musicGain); s.start(t); s.stop(t + dur); this.track(s);
  }

  snare(t, gain) {
    const s = this.ctx.createBufferSource(); s.buffer = this.noise;
    const f = this.ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 1800; f.Q.value = 1.2;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.18);
    s.connect(f).connect(g).connect(this.musicGain); s.start(t); s.stop(t + 0.2); this.track(s);
  }

  woodTick(t) {
    const o = this.ctx.createOscillator(), g = this.ctx.createGain();
    o.type = 'triangle'; o.frequency.value = 660;
    g.gain.setValueAtTime(0.04, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.07);
    o.connect(g).connect(this.musicGain); o.start(t); o.stop(t + 0.08); this.track(o);
  }

  track(node) {
    this.activeNodes.add(node);
    node.onended = () => this.activeNodes.delete(node);
    if (this.activeNodes.size > 200) {
      const first = this.activeNodes.values().next().value;
      try { first.stop(); } catch {}
      this.activeNodes.delete(first);
    }
  }

  tone(freq, { dur = 0.2, type = 'sine', gain = 0.15, slide = 0, when = 0, filter = 0, send = 0 } = {}) {
    if (!this.ready || !this.sfxOn) return;
    const t = this.ctx.currentTime + when;
    const o = this.ctx.createOscillator(), g = this.ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, t);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(20, freq + slide), t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(gain, t + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    let node = o;
    if (filter) {
      const f = this.ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = filter;
      node = o.connect(f); node.connect(g);
    } else o.connect(g);
    g.connect(this.sfxGain);
    if (send) {
      const sendGain = this.ctx.createGain(); sendGain.gain.value = send;
      g.connect(sendGain).connect(this.delay);
    }
    o.start(t); o.stop(t + dur + 0.05); this.track(o);
  }

  burst({ dur = 0.3, gain = 0.2, freq = 1200, q = 0.8, type = 'lowpass', when = 0, slide = 0, send = 0 } = {}) {
    if (!this.ready || !this.sfxOn) return;
    const t = this.ctx.currentTime + when;
    const s = this.ctx.createBufferSource(); s.buffer = this.noise;
    const f = this.ctx.createBiquadFilter(); f.type = type; f.frequency.setValueAtTime(freq, t);
    if (slide) f.frequency.exponentialRampToValueAtTime(Math.max(40, freq + slide), t + dur);
    f.Q.value = q;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(gain, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f).connect(g).connect(this.sfxGain);
    if (send) {
      const sg = this.ctx.createGain(); sg.gain.value = send; g.connect(sg).connect(this.delay);
    }
    s.start(t); s.stop(t + dur + 0.02); this.track(s);
  }

  click() { this.tone(720, { dur: 0.06, type: 'triangle', gain: 0.08, slide: 120 }); }
  hover() { this.tone(520, { dur: 0.03, type: 'sine', gain: 0.025 }); }

  match(combo = 0) {
    const base = 523 * Math.pow(1.06, Math.min(combo, 8) * 2);
    this.tone(base, { dur: 0.14, type: 'triangle', gain: 0.11, slide: 120, send: 0.25 });
    this.tone(base * 1.5, { dur: 0.1, type: 'sine', gain: 0.06, when: 0.02, send: 0.2 });
  }

  swap() { this.tone(260, { dur: 0.09, type: 'sine', gain: 0.06, slide: 220 }); }
  invalid() { this.tone(160, { dur: 0.18, type: 'square', gain: 0.07, slide: -50, filter: 700 }); }
  breakIce() { this.burst({ dur: 0.2, gain: 0.12, freq: 3200, type: 'highpass' }); this.tone(1400, { dur: 0.12, gain: 0.05, slide: -600 }); }
  crack() { this.burst({ dur: 0.24, gain: 0.16, freq: 900, slide: -600 }); }
  explosion(size = 1) {
    this.burst({ dur: 0.45 * size, gain: 0.3, freq: 900, slide: -700, send: 0.3 });
    this.tone(120, { dur: 0.4 * size, type: 'sine', gain: 0.22, slide: -60 });
  }
  rocket() {
    this.burst({ dur: 0.4, gain: 0.22, freq: 2400, slide: -2000 });
    this.tone(220, { dur: 0.3, type: 'sawtooth', gain: 0.1, slide: 600, filter: 1000 });
  }
  lightning() {
    this.burst({ dur: 0.22, gain: 0.2, freq: 8000, type: 'highpass' });
    this.tone(1900, { dur: 0.18, type: 'square', gain: 0.06, slide: -1400 });
  }
  blackhole() {
    this.tone(320, { dur: 0.9, type: 'sawtooth', gain: 0.12, slide: -280, filter: 800, send: 0.4 });
    this.burst({ dur: 0.8, gain: 0.12, freq: 400, slide: 500, type: 'bandpass' });
  }
  meteor() {
    this.burst({ dur: 0.6, gain: 0.28, freq: 3000, slide: -2600 });
    this.tone(70, { dur: 0.7, type: 'sine', gain: 0.3, slide: -40 });
  }
  reality() {
    this.tone(880, { dur: 1.4, type: 'sine', gain: 0.1, slide: 900, send: 0.6 });
    this.tone(1320, { dur: 1.1, type: 'triangle', gain: 0.05, when: 0.1, send: 0.6 });
    this.explosion(1.5);
  }
  freeze() { this.tone(1800, { dur: 0.35, type: 'sine', gain: 0.06, slide: 500, send: 0.4 }); this.burst({ dur: 0.4, gain: 0.05, freq: 6000, type: 'highpass' }); }
  bossRoar() {
    this.tone(65, { dur: 1.1, type: 'sawtooth', gain: 0.22, slide: -18, filter: 380, send: 0.35 });
    this.burst({ dur: 0.9, gain: 0.22, freq: 500, slide: -300, type: 'lowpass' });
  }
  damage() { this.tone(180, { dur: 0.18, type: 'square', gain: 0.06, slide: -80, filter: 900 }); }
  shield() { this.tone(440, { dur: 0.35, type: 'sine', gain: 0.08, slide: 440, send: 0.4 }); }
  victory() {
    const notes = [60, 64, 67, 72, 76, 79, 84];
    notes.forEach((n, i) => {
      this.tone(NOTE(n), { dur: 0.5, type: 'triangle', gain: 0.11, when: i * 0.11, send: 0.4 });
      this.tone(NOTE(n + 12), { dur: 0.3, type: 'sine', gain: 0.04, when: i * 0.11 + 0.02, send: 0.3 });
    });
    this.tone(NOTE(48), { dur: 1.2, type: 'sine', gain: 0.12, when: 0.1 });
  }
  defeat() {
    [48, 46, 44, 41].forEach((n, i) => this.tone(NOTE(n), { dur: 0.8, type: 'triangle', gain: 0.1, when: i * 0.22, send: 0.4 }));
  }
  coin() { this.tone(1046, { dur: 0.08, type: 'square', gain: 0.05 }); this.tone(1568, { dur: 0.12, type: 'sine', gain: 0.05, when: 0.06 }); }
  star() { this.tone(1318, { dur: 0.35, type: 'sine', gain: 0.08, slide: 500, send: 0.4 }); }
  unlock() {
    [60, 67, 72, 79].forEach((n, i) => this.tone(NOTE(n), { dur: 0.5, type: 'triangle', gain: 0.09, when: i * 0.12, send: 0.35 }));
  }
  energy() { this.tone(660, { dur: 0.18, type: 'sine', gain: 0.05, slide: 440 }); }
  error() { this.tone(120, { dur: 0.2, type: 'square', gain: 0.07, filter: 500 }); }
}

export const audio = new AudioEngine();
