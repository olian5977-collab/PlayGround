// Pure weapon math shared by the game and the automated tests.
// No Three.js / DOM dependencies: every rule below is deterministic.

export const WEAPON_ORDER = ['pistol', 'rifle', 'smg', 'shotgun', 'sniper', 'lmg']

export const WEAPON_DEFS = {
  pistol: {
    id: 'pistol', name: 'M1911', short: 'M1911', slot: 'SIDEARM',
    damage: 46, headMult: 2.0, rpm: 300, magSize: 8, reserveMax: 96,
    reloadTime: 1.25, spread: 0.85, recoil: 1.0, pellets: 1, auto: false,
    range: 70, falloffStart: 24, minDamageMult: 0.55, penetration: 0,
    buyPrice: 0, ammoPrice: 220, tracer: 0xffd27a, sound: 'pistol',
  },
  rifle: {
    id: 'rifle', name: 'AR-15', short: 'AR-15', slot: 'ASSAULT',
    damage: 33, headMult: 2.0, rpm: 700, magSize: 30, reserveMax: 240,
    reloadTime: 1.9, spread: 1.15, recoil: 0.55, pellets: 1, auto: true,
    range: 95, falloffStart: 38, minDamageMult: 0.6, penetration: 1,
    buyPrice: 1200, ammoPrice: 400, tracer: 0xfff0a8, sound: 'rifle',
  },
  smg: {
    id: 'smg', name: 'MP5', short: 'MP5', slot: 'SMG',
    damage: 24, headMult: 2.0, rpm: 900, magSize: 30, reserveMax: 300,
    reloadTime: 1.65, spread: 1.9, recoil: 0.38, pellets: 1, auto: true,
    range: 58, falloffStart: 20, minDamageMult: 0.5, penetration: 0,
    buyPrice: 1000, ammoPrice: 320, tracer: 0xbfe8ff, sound: 'smg',
  },
  shotgun: {
    id: 'shotgun', name: 'SPAS-12', short: 'SPAS', slot: 'SHOTGUN',
    damage: 19, headMult: 1.6, rpm: 78, magSize: 6, reserveMax: 54,
    reloadTime: 2.6, spread: 5.8, recoil: 2.4, pellets: 8, auto: false,
    range: 32, falloffStart: 9, minDamageMult: 0.25, penetration: 0,
    buyPrice: 1500, ammoPrice: 480, tracer: 0xffc06a, sound: 'shotgun',
  },
  sniper: {
    id: 'sniper', name: 'R700', short: 'R700', slot: 'SNIPER',
    damage: 185, headMult: 2.5, rpm: 48, magSize: 5, reserveMax: 40,
    reloadTime: 2.9, spread: 0.06, recoil: 2.9, pellets: 1, auto: false,
    range: 160, falloffStart: 80, minDamageMult: 0.9, penetration: 2,
    buyPrice: 2000, ammoPrice: 600, tracer: 0xd9f7ff, sound: 'sniper',
  },
  lmg: {
    id: 'lmg', name: 'M249', short: 'M249', slot: 'LMG',
    damage: 31, headMult: 1.8, rpm: 650, magSize: 100, reserveMax: 400,
    reloadTime: 4.4, spread: 2.3, recoil: 0.5, pellets: 1, auto: true,
    range: 105, falloffStart: 45, minDamageMult: 0.55, penetration: 1,
    buyPrice: 2600, ammoPrice: 700, tracer: 0xffd9a0, sound: 'lmg',
  },
}

export const PERK_DEFS = {
  jugg: { id: 'jugg', name: 'JUGGERNOG', price: 2500, color: 'jugg', desc: '+100 max health' },
  speed: { id: 'speed', name: 'SPEED COLA', price: 3000, color: 'speed', desc: '-35% reload time' },
  tap: { id: 'tap', name: 'DOUBLE TAP', price: 2000, color: 'tap', desc: '+25% damage, +15% fire rate' },
  stam: { id: 'stam', name: 'STAMIN-UP', price: 2000, color: 'stam', desc: '+18% move speed' },
}

export const UPGRADE_PRICE = 5000
export const UPGRADE_MULT = 1.6
export const UPGRADE_MAG_MULT = 1.5

export function magSize(def, upgraded = false) {
  return Math.ceil(def.magSize * (upgraded ? UPGRADE_MAG_MULT : 1))
}

export function reserveMax(def, upgraded = false) {
  return Math.ceil(def.reserveMax * (upgraded ? UPGRADE_MAG_MULT : 1))
}

export function createWeaponState(id, opts = {}) {
  const def = WEAPON_DEFS[id]
  if (!def) throw new Error(`Unknown weapon: ${id}`)
  const upgraded = Boolean(opts.upgraded)
  return {
    id,
    upgraded,
    ammo: opts.ammo ?? magSize(def, upgraded),
    reserve: opts.reserve ?? reserveMax(def, upgraded),
    reloading: false,
    reloadStart: 0,
    reloadEnd: 0,
    nextFireAt: 0,
    shotsFired: 0,
  }
}

export function getModifiers(perks = {}) {
  return {
    damageMult: perks.tap ? 1.25 : 1,
    reloadMult: perks.speed ? 0.65 : 1,
    fireRateMult: perks.tap ? 1.15 : 1,
    speedMult: perks.stam ? 1.18 : 1,
    healthBonus: perks.jugg ? 100 : 0,
  }
}

export function effectiveSpread(def, { aiming = false, moving = false } = {}) {
  return def.spread * (aiming ? 0.42 : 1) * (moving ? 1.28 : 1)
}

export function fireInterval(def, mods = {}) {
  return 60 / (def.rpm * (mods.fireRateMult || 1))
}

/**
 * Attempt a shot. Returns { ok, reason?, pellets, damage, spread, nextFireAt }.
 * `now` is a monotonically increasing time in seconds.
 */
export function tryFire(state, def, now, mods = {}, opts = {}) {
  if (!state) return { ok: false, reason: 'no-weapon' }
  if (state.reloading) return { ok: false, reason: 'reloading' }
  if (state.ammo <= 0) return { ok: false, reason: 'empty' }
  if (now < state.nextFireAt) return { ok: false, reason: 'rate-limit' }
  state.ammo -= 1
  state.shotsFired += 1
  state.nextFireAt = now + fireInterval(def, mods)
  return {
    ok: true,
    pellets: def.pellets,
    damage: def.damage * (mods.damageMult || 1),
    spread: effectiveSpread(def, opts),
    headMult: def.headMult,
    range: def.range,
    penetration: def.penetration,
    nextFireAt: state.nextFireAt,
  }
}

export function canReload(state, def, mods = {}) {
  if (!state || state.reloading) return false
  if (state.ammo >= magSize(def, state.upgraded)) return false
  return state.reserve > 0
}

export function startReload(state, def, now, mods = {}) {
  if (!canReload(state, def, mods)) return false
  state.reloading = true
  state.reloadStart = now
  state.reloadEnd = now + def.reloadTime * (mods.reloadMult || 1)
  return true
}

export function reloadProgress(state, now) {
  if (!state?.reloading) return 0
  const span = state.reloadEnd - state.reloadStart
  if (span <= 0) return 1
  return Math.max(0, Math.min(1, (now - state.reloadStart) / span))
}

/** Complete the reload if its timer elapsed. Returns rounds loaded (0 when not done). */
export function tickReload(state, def, now) {
  if (!state?.reloading) return 0
  if (now < state.reloadEnd) return 0
  const cap = magSize(def, state.upgraded)
  const needed = cap - state.ammo
  const loaded = Math.min(needed, state.reserve)
  state.ammo += loaded
  state.reserve -= loaded
  state.reloading = false
  state.reloadStart = 0
  state.reloadEnd = 0
  return loaded
}

export function addAmmo(state, def, amount) {
  if (!state || amount <= 0) return 0
  const cap = reserveMax(def, state.upgraded)
  const added = Math.min(amount, cap - state.reserve)
  if (added <= 0) return 0
  state.reserve += added
  return added
}

export function refillAmmo(state, def) {
  const cap = reserveMax(def, state.upgraded)
  const added = Math.max(0, cap - state.reserve)
  state.reserve = cap
  return added
}

export function upgradeWeaponState(state, def) {
  if (!state || state.upgraded) return false
  state.upgraded = true
  const newMag = magSize(def, true)
  state.ammo = Math.min(newMag, state.ammo + Math.ceil(def.magSize * 0.5))
  state.reserve = reserveMax(def, true)
  return true
}

/** Damage after distance falloff, hit zone and modifiers. */
export function computeDamage(def, distance, zone = 'body', mods = {}, upgraded = false) {
  const start = def.falloffStart
  let falloff = 1
  if (distance > start) {
    const t = Math.min(1, (distance - start) / Math.max(0.001, def.range - start))
    falloff = 1 - t * (1 - def.minDamageMult)
  }
  const zoneMult = zone === 'head' ? def.headMult : zone === 'limb' ? 0.72 : 1
  const upgradeMult = upgraded ? UPGRADE_MULT : 1
  return Math.max(1, Math.round(def.damage * falloff * zoneMult * (mods.damageMult || 1) * upgradeMult))
}

export function upgradedName(def, upgraded) {
  return upgraded ? `${def.name} +P` : def.name
}

export function weaponSummary(id) {
  const def = WEAPON_DEFS[id]
  return {
    id, name: def.name, damage: def.damage, rpm: def.rpm, mag: def.magSize,
    reserve: def.reserveMax, reload: def.reloadTime, pellets: def.pellets,
    auto: def.auto, headMult: def.headMult,
  }
}
