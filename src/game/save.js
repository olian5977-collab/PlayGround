// Save/load with validation. Storage is injectable so it can be unit-tested.

export const SAVE_KEY = 'laststand_outbreak_save_v1'
export const SAVE_VERSION = 1

export function buildSave(state) {
  return {
    version: SAVE_VERSION,
    savedAt: Date.now(),
    wave: Math.max(1, Math.floor(state.wave || 1)),
    points: Math.max(0, Math.floor(state.points || 0)),
    kills: Math.max(0, Math.floor(state.kills || 0)),
    headshots: Math.max(0, Math.floor(state.headshots || 0)),
    health: Math.max(1, Math.floor(state.health || 100)),
    inventory: state.inventory,
    perks: state.perks || {},
    doors: state.doors || {},
    barricade: state.barricade || { health: 100 },
    economy: state.economy,
    settings: state.settings || {},
    stats: state.stats || {},
  }
}

export function validateSave(data) {
  if (!data || typeof data !== 'object') return { ok: false, reason: 'invalid-data' }
  if (data.version !== SAVE_VERSION) return { ok: false, reason: 'version-mismatch' }
  if (!Number.isFinite(data.points) || data.points < 0) return { ok: false, reason: 'invalid-points' }
  if (!data.inventory || typeof data.inventory !== 'object') return { ok: false, reason: 'invalid-inventory' }
  if (!data.inventory.weapons || typeof data.inventory.weapons !== 'object') return { ok: false, reason: 'invalid-weapons' }
  return { ok: true }
}

export function saveGame(storage, state) {
  try {
    const payload = buildSave(state)
    storage.setItem(SAVE_KEY, JSON.stringify(payload))
    return { ok: true, savedAt: payload.savedAt }
  } catch (error) {
    return { ok: false, reason: error?.name === 'QuotaExceededError' ? 'storage-full' : 'write-failed' }
  }
}

export function loadGame(storage) {
  try {
    const raw = storage.getItem(SAVE_KEY)
    if (!raw) return { ok: false, reason: 'no-save' }
    let data
    try { data = JSON.parse(raw) } catch { return { ok: false, reason: 'corrupt-save' } }
    const check = validateSave(data)
    if (!check.ok) return check
    return { ok: true, data }
  } catch {
    return { ok: false, reason: 'read-failed' }
  }
}

export function clearSave(storage) {
  try { storage.removeItem(SAVE_KEY); return { ok: true } } catch { return { ok: false, reason: 'write-failed' } }
}
