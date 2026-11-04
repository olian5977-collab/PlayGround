import { WEAPON_DEFS, WEAPON_ORDER, PERK_DEFS } from './weaponCore.js'

const $ = id => document.getElementById(id)

export class HUD {
  constructor() {
    this.el = {
      boot: $('boot-screen'), hud: $('hud'), pause: $('pause-menu'), gameover: $('gameover-screen'),
      rotate: $('rotate-overlay'), saveStatus: $('save-status'), menuStatus: $('menu-status'),
      healthFill: $('health-fill'), healthText: $('health-text'), perkList: $('perk-list'),
      poison: $('poison-badge'), waveLabel: $('wave-label'), waveSub: $('wave-sub'),
      waveProgress: $('wave-progress'), startWave: $('btn-start-wave'), bossWrap: $('boss-wrap'),
      bossFill: $('boss-fill'), points: $('points-text'), crosshair: $('crosshair'),
      hitmarker: $('hitmarker'), prompt: $('interact-prompt'), promptText: $('interact-text'),
      promptCost: $('interact-cost'), promptKey: $('interact-key'), notify: $('notify-stack'),
      weaponName: $('weapon-name'), weaponSlots: $('weapon-slots'), ammoMag: $('ammo-mag'),
      ammoReserve: $('ammo-reserve'), reloadTrack: $('reload-track'), reloadFill: $('reload-fill'),
      upgradeBadge: $('upgrade-badge'), vignette: $('damage-vignette'), fps: $('fps-badge'),
      pauseWave: $('pause-wave'), pausePoints: $('pause-points'), pauseKills: $('pause-kills'),
      goWave: $('go-wave'), goKills: $('go-kills'), goHeadshots: $('go-headshots'), goPoints: $('go-points'),
      qualityNote: $('quality-note'), sens: $('sensitivity'), sensValue: $('sens-value'),
      audioToggle: $('btn-audio-toggle'), hapticsToggle: $('btn-haptics-toggle'),
      bootQuality: $('boot-quality-label'),
    }
    this.notifyTimers = []
    this._lastHud = {}
    this._acc = 0
    this._slots = []
    this.haptics = true
    this._buildSlots()
  }

  _buildSlots() {
    this.el.weaponSlots.innerHTML = ''
    for (const id of WEAPON_ORDER) {
      const b = document.createElement('button')
      b.className = 'wslot'
      b.dataset.weapon = id
      b.textContent = WEAPON_DEFS[id].short
      b.title = WEAPON_DEFS[id].name
      this.el.weaponSlots.appendChild(b)
      this._slots.push(b)
    }
  }

  bind(handlers) {
    this.handlers = handlers
    const on = (id, fn) => { const el = $(id); if (el) el.addEventListener('click', fn) }
    on('btn-deploy', () => handlers.onStart?.(false))
    on('btn-load-save', () => handlers.onStart?.(true))
    on('btn-start-wave', () => handlers.onStartWave?.())
    on('btn-pause', () => handlers.onPause?.())
    on('btn-resume', () => handlers.onResume?.())
    on('btn-save', () => handlers.onSave?.())
    on('btn-restart', () => handlers.onRestart?.())
    on('btn-quit', () => handlers.onQuit?.())
    on('btn-retry', () => handlers.onRestart?.())
    on('btn-go-menu', () => handlers.onQuit?.())
    on('btn-sound', () => handlers.onToggleSound?.())
    on('btn-audio-toggle', () => handlers.onToggleSound?.())
    on('btn-haptics-toggle', () => handlers.onToggleHaptics?.())
    on('btn-settings-boot', () => handlers.onOpenSettings?.())
    for (const b of document.querySelectorAll('.quality-btn')) {
      b.addEventListener('click', () => handlers.onQuality?.(b.dataset.quality))
    }
    this.el.sens.addEventListener('input', () => {
      const v = Number(this.el.sens.value)
      this.el.sensValue.textContent = v.toFixed(1)
      handlers.onSensitivity?.(v)
    })
    for (const b of this._slots) {
      b.addEventListener('click', () => handlers.onWeaponSlot?.(b.dataset.weapon))
    }
  }

  setQuality(quality) {
    for (const b of document.querySelectorAll('.quality-btn')) b.classList.toggle('active', b.dataset.quality === quality)
    const notes = {
      low: 'Low: 0.75x resolution, no shadows, reduced effects. Best for older phones.',
      medium: 'Medium: adaptive resolution, minimal shadows. Recommended for mid-range.',
      high: 'High: full resolution, shadows, extra effects. 60 FPS on strong devices.',
    }
    this.el.qualityNote.textContent = notes[quality] || notes.medium
    this.el.bootQuality.textContent = `${quality.toUpperCase()} QUALITY`
  }

  setSensitivity(v) {
    this.el.sens.value = String(v)
    this.el.sensValue.textContent = Number(v).toFixed(1)
  }

  setSound(on) {
    this.el.audioToggle.textContent = `SOUND: ${on ? 'ON' : 'OFF'}`
    $('btn-sound').textContent = on ? '♪' : '×'
  }

  setHaptics(on) {
    this.el.hapticsToggle.textContent = `HAPTICS: ${on ? 'ON' : 'OFF'}`
  }

  showBoot(show) { this.el.boot.classList.toggle('hidden', !show) }
  showHud(show) { this.el.hud.classList.toggle('hidden', !show) }
  showPause(show) { this.el.pause.classList.toggle('hidden', !show) }
  showGameOver(show) { this.el.gameover.classList.toggle('hidden', !show) }
  showRotate(show) { this.el.rotate.classList.toggle('hidden', !show) }

  status(text, type = '') {
    this.el.saveStatus.textContent = text
    this.el.saveStatus.className = `save-status ${type}`
  }

  menuStatus(text, type = '') {
    this.el.menuStatus.textContent = text
    this.el.menuStatus.className = `save-status ${type}`
  }

  notify(text, type = '') {
    const div = document.createElement('div')
    div.className = `notify ${type}`
    div.textContent = text
    this.el.notify.appendChild(div)
    while (this.el.notify.children.length > 4) this.el.notify.firstChild.remove()
    const t = setTimeout(() => div.remove(), 2600)
    this.notifyTimers.push(t)
  }

  hitmarker(kill = false, headshot = false) {
    const h = this.el.hitmarker
    h.classList.toggle('kill', kill)
    h.classList.add('show')
    clearTimeout(this._hmTimer)
    this._hmTimer = setTimeout(() => h.classList.remove('show'), kill ? 160 : 90)
    if (navigator.vibrate && this.haptics) navigator.vibrate(kill ? 24 : 10)
  }

  update(state, dt) {
    this._acc += dt
    if (this._acc < 0.08) {
      this.el.vignette.style.opacity = String(Math.max(0, Math.min(0.9, state.hurtFlash * 2.2)))
      return
    }
    this._acc = 0
    const { player, weapon, wave, points, boss, interactable } = state
    const hp = Math.round(player.health)
    const hpPct = Math.max(0, Math.min(100, (player.health / player.maxHealth) * 100))
    this.el.healthFill.style.width = `${hpPct}%`
    this.el.healthFill.classList.toggle('low', hpPct < 30)
    this.el.healthText.textContent = String(hp)
    this.el.points.textContent = String(points)
    this.el.poison.classList.toggle('hidden', player.poisonTimer <= 0)
    this.el.vignette.style.opacity = String(Math.max(0, Math.min(0.9, player.hurtFlash * 2.2)))

    const perkKey = Object.keys(player.perks).filter(k => player.perks[k]).sort().join(',')
    if (perkKey !== this._lastHud.perkKey) {
      this._lastHud.perkKey = perkKey
      this.el.perkList.innerHTML = ''
      for (const k of Object.keys(PERK_DEFS)) {
        if (!player.perks[k]) continue
        const chip = document.createElement('span')
        chip.className = `perk-chip ${PERK_DEFS[k].color}`
        chip.textContent = PERK_DEFS[k].name.split(' ')[0]
        this.el.perkList.appendChild(chip)
      }
    }

    this.el.waveLabel.textContent = `WAVE ${Math.max(1, wave.wave || 1)}`
    this.el.waveSub.textContent = wave.sub || ''
    this.el.waveProgress.style.width = `${Math.round(wave.progress * 100)}%`
    this.el.startWave.classList.toggle('hidden', !wave.canStart)
    this.el.bossWrap.classList.toggle('hidden', !boss)
    if (boss) this.el.bossFill.style.width = `${Math.max(0, (boss.hp / boss.maxHp) * 100)}%`

    this.el.weaponName.textContent = weapon.name
    this.el.ammoMag.textContent = String(weapon.ammo)
    this.el.ammoReserve.textContent = String(weapon.reserve)
    this.el.ammoMag.style.color = weapon.ammo === 0 ? '#ff5b4a' : weapon.ammo <= weapon.magSize * 0.25 ? '#ffb23e' : '#fff'
    this.el.reloadTrack.classList.toggle('hidden', !weapon.reloading)
    if (weapon.reloading) this.el.reloadFill.style.width = `${Math.round(weapon.reloadProgress * 100)}%`
    this.el.upgradeBadge.classList.toggle('hidden', !weapon.upgraded)
    for (const b of this._slots) {
      const owned = weapon.owned.includes(b.dataset.weapon)
      b.classList.toggle('owned', owned)
      b.classList.toggle('current', b.dataset.weapon === weapon.id)
    }

    if (interactable) {
      this.el.prompt.classList.remove('hidden')
      this.el.promptText.textContent = interactable.label
      this.el.promptCost.textContent = interactable.cost > 0 ? `◆ ${interactable.cost}` : 'FREE'
      this.el.promptCost.classList.toggle('free', interactable.cost <= 0)
      this.el.promptKey.textContent = state.isTouch ? 'USE' : 'E'
    } else {
      this.el.prompt.classList.add('hidden')
    }
    this.el.crosshair.classList.toggle('aim', Boolean(state.aiming))
    this.el.fps.textContent = `${Math.round(state.fps || 0)} FPS`
    this.el.fps.style.color = state.fps < 24 ? '#ff6b5e' : state.fps < 45 ? '#ffb23e' : 'rgba(183,243,74,0.55)'
  }

  updatePauseStats(stats) {
    this.el.pauseWave.textContent = String(stats.wave)
    this.el.pausePoints.textContent = String(stats.points)
    this.el.pauseKills.textContent = String(stats.kills)
  }

  updateGameOver(stats) {
    this.el.goWave.textContent = String(stats.wave)
    this.el.goKills.textContent = String(stats.kills)
    this.el.goHeadshots.textContent = String(stats.headshots)
    this.el.goPoints.textContent = String(stats.pointsEarned)
  }
}
