// Wave composition, difficulty scaling and the wave state machine.
// Deterministic and independent from rendering so waves 1-10 can be tested headlessly.

export const WAVE_COUNTDOWN = 8
export const FIRST_WAVE_DELAY = 4

export function isBossWave(wave) {
  return wave > 0 && wave % 5 === 0
}

export function waveComposition(wave) {
  const n = Math.max(1, Math.floor(wave))
  const boss = isBossWave(n)
  const total = 6 + (n - 1) * 3 + Math.floor(n * n * 0.12) + (boss ? 1 : 0)
  const types = []
  for (let i = 0; i < total; i++) {
    if (boss && i === 0) { types.push('boss'); continue }
    if (n >= 7 && i % 11 === 0) { types.push('brute'); continue }
    if (n >= 4 && i % 7 === 0) { types.push('toxic'); continue }
    if (n >= 2 && i % 3 === 0) { types.push('runner'); continue }
    types.push('walker')
  }
  return {
    wave: n,
    boss,
    total,
    types,
    counts: types.reduce((acc, t) => { acc[t] = (acc[t] || 0) + 1; return acc }, {}),
  }
}

export function difficultyFor(wave) {
  const n = Math.max(1, wave)
  return {
    healthScale: 1 + (n - 1) * 0.13,
    speedScale: Math.min(1.35, 1 + (n - 1) * 0.022),
    damageScale: 1 + (n - 1) * 0.055,
    spawnInterval: Math.max(0.32, 1.15 - n * 0.055),
    reward: 100 + n * 25,
  }
}

export class WaveManager {
  constructor(callbacks = {}) {
    this.onSpawn = callbacks.onSpawn || (() => {})
    this.onWaveStart = callbacks.onWaveStart || (() => {})
    this.onWaveComplete = callbacks.onWaveComplete || (() => {})
    this.onCountdown = callbacks.onCountdown || (() => {})
    this.reset()
  }

  reset() {
    this.wave = 0
    this.state = 'ready'
    this.queue = []
    this.spawned = 0
    this.killed = 0
    this.alive = 0
    this.countdown = 0
    this.spawnTimer = 0
    this.spawnInterval = 1
    this.completed = new Set()
    this.rewarded = new Set()
    this.bossSpawned = false
    this.bossAlive = false
    this.total = 0
  }

  get isActive() {
    return this.state === 'spawning' || this.state === 'active'
  }

  /** Player-initiated start or skip. Returns false when a wave is already running. */
  beginWave() {
    if (this.isActive) return false
    if (this.state === 'countdown') return this._launch()
    if (this.wave >= 1 && !this.completed.has(this.wave)) return false
    return this._launch()
  }

  _launch() {
    this.wave += 1
    const comp = waveComposition(this.wave)
    this.queue = comp.types.slice()
    this.total = comp.total
    this.spawned = 0
    this.killed = 0
    this.alive = 0
    this.spawnInterval = difficultyFor(this.wave).spawnInterval
    this.spawnTimer = 0.25
    this.state = 'spawning'
    this.bossSpawned = false
    this.bossAlive = false
    this.onWaveStart(this.wave, comp, difficultyFor(this.wave))
    return true
  }

  update(dt) {
    if (!Number.isFinite(dt) || dt <= 0) return
    if (this.state === 'countdown') {
      this.countdown = Math.max(0, this.countdown - dt)
      this.onCountdown(this.countdown)
      if (this.countdown <= 0) this._launch()
      return
    }
    if (this.state === 'spawning') {
      this.spawnTimer -= dt
      while (this.spawnTimer <= 0 && this.queue.length) {
        const type = this.queue.shift()
        this.spawned += 1
        this.alive += 1
        if (type === 'boss') { this.bossSpawned = true; this.bossAlive = true }
        this.onSpawn(type, this.wave, this.spawned, this.total)
        this.spawnTimer += this.spawnInterval
      }
      if (!this.queue.length) this.state = 'active'
    }
    if ((this.state === 'active' || this.state === 'spawning') &&
        this.spawned > 0 && this.queue.length === 0 && this.alive <= 0) {
      this._complete()
    }
  }

  _complete() {
    if (this.rewarded.has(this.wave)) return
    this.rewarded.add(this.wave)
    this.completed.add(this.wave)
    const diff = difficultyFor(this.wave)
    this.state = 'countdown'
    this.countdown = WAVE_COUNTDOWN
    this.onWaveComplete(this.wave, diff.reward, this.wave === 5 || this.wave === 10)
  }

  /** Called by the game whenever a zombie spawns outside of update (e.g. debug). */
  registerSpawn() {
    this.spawned += 1
    this.alive += 1
    this.total = Math.max(this.total, this.spawned)
  }

  registerKill(isBoss = false) {
    this.killed += 1
    this.alive = Math.max(0, this.alive - 1)
    if (isBoss) this.bossAlive = false
    if ((this.state === 'active' || this.state === 'spawning') &&
        this.spawned > 0 && this.queue.length === 0 && this.alive <= 0) {
      this._complete()
    }
  }

  get progress() {
    if (!this.total) return 0
    return Math.min(1, this.killed / this.total)
  }

  serialize() {
    return {
      wave: this.wave, state: this.state, completed: [...this.completed],
      countdown: this.countdown,
    }
  }
}
