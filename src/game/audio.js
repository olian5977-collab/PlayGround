// Procedural WebAudio SFX — no external assets, low memory, mobile-safe.
export class AudioSystem {
  constructor() {
    this.ctx = null
    this.master = null
    this.enabled = true
    this._noise = null
    this._lastZombie = 0
    this._lastStep = 0
  }

  init() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {})
      return
    }
    const Ctx = window.AudioContext || window.webkitAudioContext
    if (!Ctx) return
    this.ctx = new Ctx()
    this.master = this.ctx.createGain()
    this.master.gain.value = 0.45
    this.master.connect(this.ctx.destination)
    const len = Math.floor(this.ctx.sampleRate * 0.6)
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate)
    const data = buf.getChannelData(0)
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1
    this._noise = buf
  }

  setEnabled(v) {
    this.enabled = Boolean(v)
    if (this.master) this.master.gain.value = this.enabled ? 0.45 : 0
  }

  _tone(freq, dur, type = 'sine', gain = 0.2, slide = 0) {
    if (!this.enabled || !this.ctx) return
    const t = this.ctx.currentTime
    const osc = this.ctx.createOscillator()
    const g = this.ctx.createGain()
    osc.type = type
    osc.frequency.setValueAtTime(freq, t)
    if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(20, freq + slide), t + dur)
    g.gain.setValueAtTime(gain, t)
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur)
    osc.connect(g).connect(this.master)
    osc.start(t)
    osc.stop(t + dur + 0.02)
  }

  _noiseBurst(dur = 0.12, freq = 1200, gain = 0.3, type = 'lowpass') {
    if (!this.enabled || !this.ctx || !this._noise) return
    const t = this.ctx.currentTime
    const src = this.ctx.createBufferSource()
    src.buffer = this._noise
    const filter = this.ctx.createBiquadFilter()
    filter.type = type
    filter.frequency.setValueAtTime(freq, t)
    filter.frequency.exponentialRampToValueAtTime(Math.max(80, freq * 0.35), t + dur)
    const g = this.ctx.createGain()
    g.gain.setValueAtTime(gain, t)
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur)
    src.connect(filter).connect(g).connect(this.master)
    src.start(t)
    src.stop(t + dur + 0.02)
  }

  shot(id) {
    if (!this.enabled) return
    switch (id) {
      case 'pistol': this._noiseBurst(0.11, 1800, 0.42); this._tone(150, 0.1, 'square', 0.16, -80); break
      case 'rifle': this._noiseBurst(0.09, 2400, 0.34); this._tone(120, 0.08, 'square', 0.13, -60); break
      case 'smg': this._noiseBurst(0.06, 2600, 0.24); this._tone(180, 0.05, 'square', 0.09, -90); break
      case 'shotgun': this._noiseBurst(0.24, 900, 0.55); this._tone(80, 0.2, 'sawtooth', 0.2, -40); break
      case 'sniper': this._noiseBurst(0.32, 1500, 0.6); this._tone(70, 0.28, 'sawtooth', 0.24, -40); break
      case 'lmg': this._noiseBurst(0.1, 2000, 0.36); this._tone(110, 0.1, 'square', 0.14, -50); break
      default: this._noiseBurst()
    }
  }

  reload() { this._tone(420, 0.05, 'square', 0.08, -120); setTimeout(() => this._tone(320, 0.06, 'square', 0.07, 80), 120) }
  reloadDone() { this._tone(620, 0.06, 'square', 0.1, 140) }
  dryFire() { this._tone(900, 0.03, 'square', 0.06, -300) }
  hit() { this._tone(1250, 0.04, 'square', 0.1, 300) }
  headshot() { this._tone(1650, 0.07, 'triangle', 0.16, 500) }
  kill() { this._tone(240, 0.12, 'sawtooth', 0.13, -100) }
  hurt() { this._noiseBurst(0.18, 500, 0.35); this._tone(90, 0.18, 'sawtooth', 0.15, -40) }
  purchase() { this._tone(520, 0.07, 'square', 0.12); setTimeout(() => this._tone(780, 0.1, 'square', 0.12), 70) }
  denied() { this._tone(160, 0.12, 'square', 0.14, -40) }
  door() { this._noiseBurst(0.4, 380, 0.3); this._tone(70, 0.4, 'sawtooth', 0.1, 30) }
  waveStart() { this._tone(180, 0.35, 'sawtooth', 0.18, 120); setTimeout(() => this._tone(240, 0.4, 'sawtooth', 0.18, 140), 260) }
  waveComplete() { this._tone(440, 0.16, 'triangle', 0.18, 120); setTimeout(() => this._tone(660, 0.3, 'triangle', 0.18, 100), 150) }
  step() {
    const now = performance.now()
    if (now - this._lastStep < 280) return
    this._lastStep = now
    this._noiseBurst(0.05, 500, 0.06)
  }
  zombieGrowl(force = false) {
    const now = performance.now()
    if (!force && now - this._lastZombie < 1800) return
    this._lastZombie = now
    this._tone(70 + Math.random() * 30, 0.45, 'sawtooth', 0.08, -20)
    this._noiseBurst(0.25, 300, 0.08)
  }
  zombieAttack() { this._tone(120, 0.14, 'sawtooth', 0.16, -50); this._noiseBurst(0.12, 700, 0.2) }
  barricade() { this._noiseBurst(0.12, 420, 0.25) }
  upgrade() { this._tone(330, 0.15, 'triangle', 0.18, 220); setTimeout(() => this._tone(660, 0.35, 'triangle', 0.18, 330), 160) }
  bossRoar() { this._tone(55, 0.9, 'sawtooth', 0.3, 25); this._noiseBurst(0.8, 240, 0.25) }
}
