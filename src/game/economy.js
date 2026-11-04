// Economy, inventory and purchase rules. Pure logic, fully unit-tested.

import {
  WEAPON_DEFS, WEAPON_ORDER, PERK_DEFS, UPGRADE_PRICE,
  createWeaponState, refillAmmo, upgradeWeaponState, reserveMax,
} from './weaponCore.js'

export class Economy {
  constructor(points = 1500) {
    this.points = Math.max(0, Math.floor(points))
    this.awardedKeys = new Set()
    this.lifetimeEarned = 0
  }

  award(amount, key = null) {
    const value = Math.floor(Number(amount) || 0)
    if (value <= 0) return 0
    if (key) {
      if (this.awardedKeys.has(key)) return 0
      this.awardedKeys.add(key)
    }
    this.points += value
    this.lifetimeEarned += value
    return value
  }

  spend(amount) {
    const value = Math.floor(Number(amount))
    if (!Number.isFinite(value) || value <= 0) return false
    if (this.points < value) return false
    this.points -= value
    return true
  }

  canAfford(amount) {
    return this.points >= amount
  }

  serialize() {
    return { points: this.points, awarded: [...this.awardedKeys], lifetimeEarned: this.lifetimeEarned }
  }

  restore(data = {}) {
    this.points = Math.max(0, Math.floor(Number(data.points) || 0))
    this.awardedKeys = new Set(Array.isArray(data.awarded) ? data.awarded : [])
    this.lifetimeEarned = Math.max(0, Math.floor(Number(data.lifetimeEarned) || 0))
  }
}

export class Inventory {
  constructor(starting = 'pistol') {
    this.weapons = {}
    this.current = starting
    this.addWeapon(starting)
  }

  owns(id) {
    return Boolean(this.weapons[id])
  }

  addWeapon(id, opts = {}) {
    if (!WEAPON_DEFS[id]) return { ok: false, reason: 'unknown-weapon' }
    if (this.weapons[id]) return { ok: false, reason: 'already-owned' }
    this.weapons[id] = createWeaponState(id, opts)
    return { ok: true, state: this.weapons[id] }
  }

  switchTo(id) {
    if (!this.weapons[id]) return false
    this.current = id
    return true
  }

  currentState() {
    return this.weapons[this.current] || null
  }

  ownedIds() {
    return WEAPON_ORDER.filter(id => this.weapons[id])
  }

  serialize() {
    const weapons = {}
    for (const [id, s] of Object.entries(this.weapons)) {
      weapons[id] = {
        ammo: s.ammo, reserve: s.reserve, upgraded: s.upgraded,
        shotsFired: s.shotsFired,
      }
    }
    return { current: this.current, weapons }
  }

  restore(data = {}) {
    this.weapons = {}
    const weapons = data.weapons && typeof data.weapons === 'object' ? data.weapons : {}
    for (const id of WEAPON_ORDER) {
      const saved = weapons[id]
      if (!saved) continue
      const state = createWeaponState(id, {
        upgraded: Boolean(saved.upgraded),
        ammo: Number(saved.ammo) || 0,
        reserve: Number(saved.reserve) || 0,
      })
      state.shotsFired = Number(saved.shotsFired) || 0
      this.weapons[id] = state
    }
    if (!this.weapons.pistol) this.weapons.pistol = createWeaponState('pistol')
    this.current = this.weapons[data.current] ? data.current : 'pistol'
  }
}

const fail = (reason, extra = {}) => ({ ok: false, reason, ...extra })

export const PurchaseSystem = {
  buyWeapon(inventory, economy, id) {
    const def = WEAPON_DEFS[id]
    if (!def) return fail('unknown-weapon')
    if (inventory.owns(id)) return fail('already-owned')
    if (!economy.canAfford(def.buyPrice)) return fail('insufficient-funds', { cost: def.buyPrice })
    if (!economy.spend(def.buyPrice)) return fail('insufficient-funds', { cost: def.buyPrice })
    inventory.addWeapon(id)
    return { ok: true, cost: def.buyPrice, weapon: id }
  },

  buyAmmo(inventory, economy, id) {
    const def = WEAPON_DEFS[id]
    if (!def) return fail('unknown-weapon')
    if (!inventory.owns(id)) return fail('not-owned')
    const state = inventory.weapons[id]
    const cap = reserveMax(def, state.upgraded)
    if (state.reserve >= cap) return fail('ammo-full')
    if (!economy.canAfford(def.ammoPrice)) return fail('insufficient-funds', { cost: def.ammoPrice })
    if (!economy.spend(def.ammoPrice)) return fail('insufficient-funds', { cost: def.ammoPrice })
    const added = refillAmmo(state, def)
    return { ok: true, cost: def.ammoPrice, added }
  },

  buyPerk(perks, economy, id) {
    const def = PERK_DEFS[id]
    if (!def) return fail('unknown-perk')
    if (perks[id]) return fail('already-owned')
    if (!economy.canAfford(def.price)) return fail('insufficient-funds', { cost: def.price })
    if (!economy.spend(def.price)) return fail('insufficient-funds', { cost: def.price })
    perks[id] = true
    return { ok: true, cost: def.price, perk: id }
  },

  buyDoor(economy, door) {
    if (!door) return fail('unknown-door')
    if (door.open) return fail('already-open')
    const cost = Number(door.cost) || 0
    if (cost > 0) {
      if (!economy.canAfford(cost)) return fail('insufficient-funds', { cost })
      if (!economy.spend(cost)) return fail('insufficient-funds', { cost })
    }
    door.open = true
    return { ok: true, cost, door: door.id }
  },

  buyUpgrade(inventory, economy, id) {
    const def = WEAPON_DEFS[id]
    if (!def) return fail('unknown-weapon')
    if (!inventory.owns(id)) return fail('not-owned')
    const state = inventory.weapons[id]
    if (state.upgraded) return fail('already-upgraded')
    if (!economy.canAfford(UPGRADE_PRICE)) return fail('insufficient-funds', { cost: UPGRADE_PRICE })
    if (!economy.spend(UPGRADE_PRICE)) return fail('insufficient-funds', { cost: UPGRADE_PRICE })
    upgradeWeaponState(state, def)
    return { ok: true, cost: UPGRADE_PRICE, weapon: id }
  },

  repairBarricade(economy, barricade, cost = 100) {
    if (!barricade) return fail('unknown-barricade')
    if (barricade.health >= barricade.maxHealth) return fail('barricade-full')
    if (!economy.canAfford(cost)) return fail('insufficient-funds', { cost })
    if (!economy.spend(cost)) return fail('insufficient-funds', { cost })
    barricade.health = Math.min(barricade.maxHealth, barricade.health + 40)
    return { ok: true, cost, health: barricade.health }
  },
}

export function purchaseCatalog() {
  return {
    weapons: WEAPON_ORDER.filter(id => WEAPON_DEFS[id].buyPrice > 0).map(id => ({
      id, name: WEAPON_DEFS[id].name, price: WEAPON_DEFS[id].buyPrice,
      ammoPrice: WEAPON_DEFS[id].ammoPrice,
    })),
    perks: Object.values(PERK_DEFS),
    upgrade: { price: UPGRADE_PRICE },
  }
}
