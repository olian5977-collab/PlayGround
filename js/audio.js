/* Harvest Hustle — procedural sound and music (WebAudio, no external files) */

export class AudioEngine {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.sfxGain = null;
    this.musicGain = null;
    this.soundOn = true;
    this.musicOn = true;
    this.musicTimer = null;
    this.nextNote = 0;
    this.step = 0;
    this.started = false;
    this.noiseBuffer = null;
  }

  init() {
    if (this.ctx) return;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();
    this.master = this.ctx.createGain();
    this.master.gain.value = 0.55;
    this.master.connect(this.ctx.destination);
    this.sfxGain = this.ctx.createGain();
    this.sfxGain.gain.value = this.soundOn ? 0.7 : 0;
    this.sfxGain.connect(this.master);
    this.musicGain = this.ctx.createGain();
    this.musicGain.gain.value = this.musicOn ? 0.12 : 0;
    this.musicGain.connect(this.master);
    this.makeNoise();
  }

  unlock() {
    this.init();
    if (!this.ctx) return;
    if (this.ctx.state === 'suspended') this.ctx.resume();
    this.started = true;
    this.startMusic();
  }

  makeNoise() {
    const len = this.ctx.sampleRate * 1.2;
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    this.noiseBuffer = buf;
  }

  setSound(on) {
    this.soundOn = on;
    if (this.sfxGain) this.sfxGain.gain.setTargetAtTime(on ? 0.7 : 0, this.ctx.currentTime, 0.03);
  }

  setMusic(on) {
    this.musicOn = on;
    if (this.musicGain) this.musicGain.gain.setTargetAtTime(on ? 0.12 : 0, this.ctx.currentTime, 0.05);
    if (on) this.startMusic();
    else if (this.musicTimer) { clearInterval(this.musicTimer); this.musicTimer = null; }
  }

  startMusic() {
    if (!this.ctx || !this.musicOn || this.musicTimer) return;
    this.nextNote = this.ctx.currentTime + 0.15;
    this.step = 0;
    this.musicTimer = setInterval(() => this.scheduleMusic(), 120);
  }

  scheduleMusic() {
    if (!this.ctx || !this.musicOn) return;
    const beat = 0.31;
    while (this.nextNote < this.ctx.currentTime + 0.45) {
      this.playStep(this.step, this.nextNote);
      this.nextNote += beat / 2;
      this.step = (this.step + 1) % 64;
    }
  }

  playStep(step, t) {
    // Gentle 8-bar farm loop in C major, 64 eighth-notes.
    const chords = [
      [48, 55, 60, 64], [43, 55, 59, 62], [45, 57, 60, 64], [41, 53, 57, 60],
      [48, 55, 60, 64], [43, 55, 59, 62], [41, 53, 57, 60], [48, 55, 60, 64],
    ];
    const bar = Math.floor(step / 8);
    const inBar = step % 8;
    const chord = chords[bar];
    // Bass on the first and fifth eighth note.
    if (inBar === 0 || inBar === 4) {
      this.note(this.midi(chord[0] - 12), t, 0.42, 'triangle', 0.16, this.musicGain);
    }
    // Soft chord stab every bar.
    if (inBar === 0) {
      for (let i = 1; i < 4; i++) this.note(this.midi(chord[i]), t, 0.75, 'sine', 0.032, this.musicGain);
    }
    // Pentatonic melody with rests.
    const melody = [72, null, 76, 79, null, 76, 74, null, 72, null, 69, 72, null, 74, 76, null,
      79, null, 76, 74, null, 72, 69, null, 67, null, 69, 72, null, 74, 72, null,
      76, null, 79, 81, null, 79, 76, null, 74, null, 72, 69, null, 72, 74, null,
      76, null, 74, 72, null, 69, 67, null, 69, null, 72, null, 74, 76, null, null];
    const m = melody[step];
    if (m) {
      const gain = (inBar === 0 ? 0.13 : 0.085);
      this.note(this.midi(m), t, 0.5, 'triangle', gain, this.musicGain, 0.01);
      if (step % 8 === 0) this.note(this.midi(m + 12), t, 0.3, 'sine', gain * 0.25, this.musicGain);
    }
    // Soft shaker.
    if (inBar % 2 === 1) this.noise(0.045, 3800, 0.018, t, this.musicGain);
  }

  midi(n) { return 440 * Math.pow(2, (n - 69) / 12); }

  note(freq, time, dur, type = 'sine', gain = 0.2, dest = null, attack = 0.005) {
    if (!this.ctx) return;
    const o = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, time);
    g.gain.setValueAtTime(0.0001, time);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, gain), time + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, time + dur);
    o.connect(g); g.connect(dest || this.sfxGain);
    o.start(time); o.stop(time + dur + 0.05);
  }

  slide(freqA, freqB, time, dur, type = 'sine', gain = 0.2, dest = null) {
    if (!this.ctx) return;
    const o = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freqA, time);
    o.frequency.exponentialRampToValueAtTime(Math.max(30, freqB), time + dur);
    g.gain.setValueAtTime(0.0001, time);
    g.gain.exponentialRampToValueAtTime(gain, time + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, time + dur);
    o.connect(g); g.connect(dest || this.sfxGain);
    o.start(time); o.stop(time + dur + 0.05);
  }

  noise(dur, freq, gain, time = null, dest = null) {
    if (!this.ctx || !this.noiseBuffer) return;
    const t = time ?? this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const f = this.ctx.createBiquadFilter();
    f.type = 'bandpass';
    f.frequency.value = freq;
    f.Q.value = 0.9;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(gain, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(f); f.connect(g); g.connect(dest || this.sfxGain);
    src.start(t); src.stop(t + dur + 0.02);
  }

  play(name, arg) {
    if (!this.ctx || !this.soundOn) return;
    const t = this.ctx.currentTime;
    switch (name) {
      case 'click':
        this.note(660, t, 0.055, 'triangle', 0.12);
        break;
      case 'pop':
        this.note(520, t, 0.08, 'sine', 0.17);
        this.note(780, t + 0.03, 0.08, 'sine', 0.1);
        break;
      case 'coin':
        this.note(988, t, 0.09, 'square', 0.07);
        this.note(1319, t + 0.06, 0.16, 'square', 0.06);
        break;
      case 'collect':
        this.note(740 + Math.random() * 120, t, 0.09, 'sine', 0.16);
        this.note(1180, t + 0.04, 0.07, 'triangle', 0.07);
        break;
      case 'feed':
        this.noise(0.1, 700, 0.22);
        this.noise(0.09, 1100, 0.16, t + 0.11);
        break;
      case 'animal': {
        const type = arg || 'chicken';
        if (type === 'chicken') { this.slide(900, 1250, t, 0.08, 'sawtooth', 0.055); this.slide(1150, 850, t + 0.1, 0.09, 'sawtooth', 0.045); }
        else if (type === 'cow') { this.slide(190, 120, t, 0.42, 'sawtooth', 0.07); }
        else if (type === 'sheep') { this.slide(520, 400, t, 0.24, 'sawtooth', 0.05); this.slide(470, 360, t + 0.2, 0.18, 'sawtooth', 0.035); }
        else if (type === 'pig') { this.slide(240, 160, t, 0.14, 'square', 0.06); this.slide(220, 150, t + 0.16, 0.13, 'square', 0.045); }
        break;
      }
      case 'plant':
        this.noise(0.16, 420, 0.16);
        this.note(240, t + 0.02, 0.08, 'triangle', 0.06);
        break;
      case 'harvest':
        this.noise(0.18, 1800, 0.14);
        this.note(640, t + 0.02, 0.12, 'triangle', 0.08);
        break;
      case 'water':
        this.noise(0.26, 2600, 0.11);
        this.slide(700, 1300, t, 0.2, 'sine', 0.04);
        break;
      case 'craft':
        this.note(880, t, 0.12, 'sine', 0.08);
        this.note(1108, t + 0.07, 0.12, 'sine', 0.06);
        this.note(1318, t + 0.14, 0.2, 'sine', 0.04);
        break;
      case 'truck':
        this.slide(105, 80, t, 0.45, 'sawtooth', 0.1);
        this.slide(78, 60, t + 0.3, 0.5, 'sawtooth', 0.07);
        break;
      case 'horn':
        this.note(392, t, 0.22, 'sawtooth', 0.1);
        this.note(494, t, 0.22, 'sawtooth', 0.08);
        this.note(392, t + 0.26, 0.3, 'sawtooth', 0.08);
        this.note(494, t + 0.26, 0.3, 'sawtooth', 0.065);
        break;
      case 'error':
        this.note(180, t, 0.12, 'square', 0.08);
        this.note(150, t + 0.1, 0.16, 'square', 0.07);
        break;
      case 'upgrade':
        [523, 659, 784, 1047].forEach((f, i) => this.note(f, t + i * 0.075, 0.2, 'triangle', 0.11));
        break;
      case 'crow':
        this.slide(1200, 500, t, 0.16, 'sawtooth', 0.11);
        this.slide(900, 380, t + 0.17, 0.2, 'sawtooth', 0.09);
        break;
      case 'scare':
        this.noise(0.18, 3000, 0.2);
        this.slide(1400, 300, t, 0.2, 'sawtooth', 0.08);
        break;
      case 'goal':
        [659, 784, 988].forEach((f, i) => this.note(f, t + i * 0.08, 0.26, 'triangle', 0.1));
        break;
      case 'win':
        [523, 659, 784, 1047, 1319, 1568].forEach((f, i) => this.note(f, t + i * 0.11, 0.42, 'triangle', 0.13));
        [262, 330, 392, 523].forEach((f, i) => this.note(f, t + i * 0.11, 0.5, 'sine', 0.1));
        break;
      case 'lose':
        [392, 349, 294, 220].forEach((f, i) => this.note(f, t + i * 0.16, 0.34, 'triangle', 0.11));
        break;
      case 'tick':
        this.note(1100, t, 0.04, 'square', 0.035);
        break;
      default:
        break;
    }
  }
}
