import * as THREE from 'three'
import {
  WEAPON_DEFS, WEAPON_ORDER, getModifiers, tryFire, startReload, tickReload,
  reloadProgress, canReload, computeDamage, magSize, upgradedName,
} from './weaponCore.js'

function mat(color, metalness = 0.55, roughness = 0.5, emissive = 0x000000) {
  return new THREE.MeshStandardMaterial({
    color, metalness, roughness, emissive, emissiveIntensity: 1,
    depthTest: false, depthWrite: false,
  })
}

const M = {
  metal: mat(0x4a5350, 0.7, 0.35),
  dark: mat(0x202724, 0.6, 0.5),
  polymer: mat(0x2f3631, 0.15, 0.8),
  accent: mat(0xb7f34a, 0.3, 0.4, 0x2d4a08),
  wood: mat(0x6b4a2c, 0.1, 0.85),
  glass: mat(0x77d9ff, 0.9, 0.1, 0x0a3040),
}

function box(g, w, h, d, x, y, z, material = M.metal, rx = 0, ry = 0, rz = 0) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material)
  m.position.set(x, y, z)
  m.rotation.set(rx, ry, rz)
  m.renderOrder = 999
  m.frustumCulled = false
  g.add(m)
  return m
}

function cyl(g, r, len, x, y, z, material = M.dark, axis = 'z') {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, len, 8), material)
  m.position.set(x, y, z)
  if (axis === 'z') m.rotation.x = Math.PI / 2
  m.renderOrder = 999
  m.frustumCulled = false
  g.add(m)
  return m
}

function makeViewmodel(id) {
  const g = new THREE.Group()
  let muzzleZ = -0.4
  if (id === 'pistol') {
    box(g, 0.16, 0.13, 0.48, 0, 0, -0.16, M.metal)
    box(g, 0.13, 0.09, 0.2, 0, -0.02, 0.1, M.dark)
    box(g, 0.12, 0.3, 0.15, 0, -0.2, 0.04, M.polymer, 0.16)
    cyl(g, 0.045, 0.14, 0, 0.01, -0.42, M.dark)
    box(g, 0.03, 0.05, 0.08, 0, 0.09, -0.32, M.accent)
    muzzleZ = -0.5
  } else if (id === 'rifle') {
    box(g, 0.18, 0.17, 0.72, 0, 0, -0.16, M.dark)
    box(g, 0.14, 0.1, 0.3, 0, 0.01, 0.28, M.polymer)
    box(g, 0.12, 0.2, 0.16, 0, -0.18, 0.12, M.polymer, 0.18)
    box(g, 0.1, 0.3, 0.17, 0, -0.22, -0.16, M.dark, -0.22)
    cyl(g, 0.035, 0.48, 0, 0.02, -0.7, M.metal)
    box(g, 0.08, 0.06, 0.16, 0, 0.12, -0.18, M.metal)
    box(g, 0.03, 0.04, 0.03, 0, 0.16, -0.22, M.accent)
    box(g, 0.02, 0.02, 0.22, 0, 0.1, 0.12, M.accent)
    muzzleZ = -0.95
  } else if (id === 'smg') {
    box(g, 0.16, 0.19, 0.5, 0, 0, -0.12, M.dark)
    box(g, 0.12, 0.1, 0.26, 0, 0.01, 0.24, M.polymer)
    box(g, 0.1, 0.28, 0.14, 0, -0.2, -0.05, M.polymer, -0.1)
    cyl(g, 0.04, 0.3, 0, 0.02, -0.5, M.metal)
    box(g, 0.03, 0.04, 0.2, 0, 0.12, -0.1, M.accent)
    muzzleZ = -0.66
  } else if (id === 'shotgun') {
    box(g, 0.18, 0.16, 0.55, 0, 0, -0.12, M.dark)
    cyl(g, 0.055, 0.6, 0, 0.03, -0.62, M.metal)
    cyl(g, 0.035, 0.5, 0, -0.06, -0.58, M.metal)
    box(g, 0.16, 0.14, 0.24, 0, -0.05, -0.42, M.wood)
    box(g, 0.14, 0.18, 0.32, 0, -0.02, 0.32, M.wood)
    box(g, 0.03, 0.04, 0.1, 0, 0.1, -0.28, M.accent)
    muzzleZ = -0.95
  } else if (id === 'sniper') {
    box(g, 0.16, 0.15, 0.85, 0, 0, -0.2, M.dark)
    cyl(g, 0.038, 0.7, 0, 0.02, -0.9, M.metal)
    box(g, 0.13, 0.16, 0.3, 0, -0.02, 0.36, M.polymer)
    box(g, 0.11, 0.24, 0.14, 0, -0.18, 0.02, M.polymer)
    cyl(g, 0.065, 0.3, 0, 0.16, -0.22, M.dark)
    box(g, 0.1, 0.04, 0.1, 0, 0.1, -0.22, M.metal)
    box(g, 0.03, 0.05, 0.12, 0, 0.2, -0.5, M.glass)
    muzzleZ = -1.25
  } else if (id === 'lmg') {
    box(g, 0.22, 0.22, 0.68, 0, 0, -0.14, M.dark)
    box(g, 0.15, 0.16, 0.3, 0, 0.01, 0.32, M.polymer)
    box(g, 0.2, 0.28, 0.3, 0, -0.24, -0.05, M.polymer)
    cyl(g, 0.04, 0.5, 0, 0.03, -0.72, M.metal)
    box(g, 0.12, 0.08, 0.16, 0, 0.16, -0.15, M.metal)
    box(g, 0.04, 0.04, 0.26, 0, 0.12, -0.3, M.accent)
    box(g, 0.14, 0.05, 0.1, 0, -0.08, -0.5, M.metal)
    muzzleZ = -0.98
  }
  g.userData.muzzleZ = muzzleZ
  return g
}

export class WeaponSystem {
  constructor({ camera, scene, audio, zombies, map, effects, player, inventory, perks, callbacks = {} }) {
    this.camera = camera
    this.scene = scene
    this.audio = audio
    this.zombies = zombies
    this.map = map
    this.effects = effects
    this.player = player
    this.inventory = inventory
    this.perks = perks
    this.callbacks = callbacks
    this.now = 0
    this.triggerPrev = false
    this.aiming = false
    this.moving = false
    this.switchTimer = 0
    this.recoilKick = 0
    this.muzzleTimer = 0
    this.dryTimer = 0
    this.lastShot = null
    this._tmp = new THREE.Vector3()
    this._tmp2 = new THREE.Vector3()
    this._muzzleWorld = new THREE.Vector3()
    this._buildViewmodels()
    this.switchTo(inventory.current, true)
  }

  _buildViewmodels() {
    this.viewRoot = new THREE.Group()
    this.viewRoot.position.set(0.26, -0.24, -0.5)
    this.viewRoot.scale.setScalar(0.62)
    this.camera.add(this.viewRoot)
    this.models = {}
    for (const id of WEAPON_ORDER) {
      const g = makeViewmodel(id)
      g.visible = false
      this.viewRoot.add(g)
      this.models[id] = g
    }
    const flashMat = new THREE.SpriteMaterial({ color: 0xffd27a, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthTest: false, depthWrite: false })
    this.flash = new THREE.Sprite(flashMat)
    this.flash.scale.setScalar(0.5)
    this.flash.renderOrder = 1000
    this.flash.visible = false
    this.viewRoot.add(this.flash)
    this.flashLight = new THREE.PointLight(0xffb060, 0, 5, 2)
    this.flashLight.position.set(0, 0, -0.6)
    this.viewRoot.add(this.flashLight)
  }

  get currentId() { return this.inventory.current }
  get currentDef() { return WEAPON_DEFS[this.inventory.current] }
  get currentState() { return this.inventory.currentState() }

  get mods() { return getModifiers(this.perks) }

  switchTo(id, immediate = false) {
    if (!this.inventory.owns(id)) return false
    if (!immediate && id === this.inventory.current) return false
    const prev = this.inventory.current
    if (prev && this.models[prev]) this.models[prev].visible = false
    this.inventory.switchTo(id)
    const model = this.models[id]
    model.visible = true
    this.switchTimer = immediate ? 0 : 0.35
    this.recoilKick = 0
    this.muzzleTimer = 0
    this.flash.visible = false
    this.flashLight.intensity = 0
    this.callbacks.onSwitch?.(id)
    return true
  }

  cycleWeapon() {
    const owned = this.inventory.ownedIds()
    if (owned.length <= 1) return false
    const i = owned.indexOf(this.inventory.current)
    return this.switchTo(owned[(i + 1) % owned.length])
  }

  giveWeapon(id, autoSwitch = true) {
    const res = this.inventory.addWeapon(id)
    if (res.ok && autoSwitch) this.switchTo(id)
    return res
  }

  reload(now = this.now) {
    const def = this.currentDef
    const state = this.currentState
    if (!startReload(state, def, now, this.mods)) {
      if (state.ammo >= magSize(def, state.upgraded)) this.callbacks.onNotify?.('MAGAZINE FULL', 'warn')
      else if (state.reserve <= 0) this.callbacks.onNotify?.('NO RESERVE AMMO', 'bad')
      return false
    }
    this.audio.reload()
    this.callbacks.onReload?.(state, def)
    return true
  }

  update(dt, now, trigger, opts = {}) {
    this.now = now
    this.aiming = Boolean(opts.aiming)
    this.moving = Boolean(opts.moving)
    const def = this.currentDef
    const state = this.currentState
    if (!state) return

    const loaded = tickReload(state, def, now)
    if (loaded > 0) {
      this.audio.reloadDone()
      this.callbacks.onReloadDone?.(state, def, loaded)
    }

    if (this.switchTimer > 0) this.switchTimer = Math.max(0, this.switchTimer - dt)
    if (this.muzzleTimer > 0) {
      this.muzzleTimer -= dt
      if (this.muzzleTimer <= 0) {
        this.flash.visible = false
        this.flashLight.intensity = 0
        this.flash.material.opacity = 0
      }
    }
    if (this.dryTimer > 0) this.dryTimer -= dt

    if (trigger && (def.auto || !this.triggerPrev)) {
      if (this.switchTimer > 0.12) {
        // still raising the weapon
      } else if (state.reloading) {
        // wait
      } else if (state.ammo <= 0) {
        if (this.dryTimer <= 0) {
          this.audio.dryFire()
          this.dryTimer = 0.4
          this.callbacks.onEmpty?.(state, def)
        }
        if (state.reserve > 0) this.reload(now)
      } else {
        this.performShot(now)
      }
    }
    this.triggerPrev = trigger

    this._updateViewmodel(dt)
    this.callbacks.onAmmo?.(state, def, reloadProgress(state, now))
  }

  performShot(now = this.now, overrideDir = null) {
    const def = this.currentDef
    const state = this.currentState
    const mods = this.mods
    const shot = tryFire(state, def, now, mods, { aiming: this.aiming, moving: this.moving })
    if (!shot.ok) return shot
    const origin = this.camera.getWorldPosition(this._tmp).clone()
    const forward = overrideDir
      ? overrideDir.clone().normalize()
      : this.camera.getWorldDirection(this._tmp2).clone()
    const right = new THREE.Vector3(1, 0, 0).applyQuaternion(this.camera.quaternion)
    const up = new THREE.Vector3(0, 1, 0).applyQuaternion(this.camera.quaternion)
    const spreadRad = shot.spread * Math.PI / 180
    const result = { ok: true, pellets: shot.pellets, hits: 0, kills: 0, headshots: 0, damage: 0, hitZones: [], weapon: def.id }

    for (let p = 0; p < shot.pellets; p++) {
      let dir
      if (overrideDir) {
        dir = forward
      } else {
        const r = Math.tan(spreadRad) * Math.sqrt(Math.random())
        const theta = Math.random() * Math.PI * 2
        dir = forward.clone()
          .addScaledVector(right, Math.cos(theta) * r)
          .addScaledVector(up, Math.sin(theta) * r)
          .normalize()
      }
      const worldHit = this.map.raycastWorld(origin, dir, def.range + 4)
      const maxDist = worldHit ? Math.min(worldHit.distance, def.range) : def.range
      const hits = this.zombies.hitScan(origin, dir, maxDist, def.penetration + 2)
      let endPoint = worldHit ? worldHit.point : {
        x: origin.x + dir.x * def.range,
        y: origin.y + dir.y * def.range,
        z: origin.z + dir.z * def.range,
      }
      if (hits.length) {
        endPoint = hits[0].point
        let applied = 0
        const seen = new Set()
        for (const hit of hits) {
          if (seen.has(hit.zombie.id)) continue
          seen.add(hit.zombie.id)
          if (applied > def.penetration) break
          const falloff = applied > 0 ? Math.pow(0.72, applied) : 1
          const dmg = Math.round(computeDamage(def, hit.distance, hit.zone, mods, state.upgraded) * falloff)
          const res = this.zombies.damage(hit.zombie, dmg, hit.zone, dir)
          result.hits += 1
          result.damage += res.actual
          result.hitZones.push(hit.zone)
          if (hit.zone === 'head') result.headshots += 1
          this.effects.spawnBlood(hit.point, hit.zone === 'head')
          if (res.killed) result.kills += 1
          this.callbacks.onHit?.(hit.zombie, res, hit, def)
          applied += 1
          if (p === 0) endPoint = hit.point
        }
      } else if (worldHit) {
        this.effects.spawnImpact(worldHit.point, 0xffc070, 0.16)
        if (Math.random() < 0.35) {
          this.effects.spawnImpact({
            x: worldHit.point.x + worldHit.normal.x * 0.05,
            y: worldHit.point.y + 0.06,
            z: worldHit.point.z + worldHit.normal.z * 0.05,
          }, 0x8b8f7a, 0.12, 0.5)
        }
      }
      if (p < 4) {
        this._muzzleWorld.set(0, 0, this.models[def.id].userData.muzzleZ)
        this.models[def.id].localToWorld(this._muzzleWorld)
        this.effects.spawnTracer(this._muzzleWorld, endPoint, def.tracer)
      }
    }

    // camera recoil + viewmodel kick
    const kick = def.recoil * (this.aiming ? 0.7 : 1)
    this.player.addRecoil?.(kick * 0.011, (Math.random() - 0.5) * kick * 0.0035)
    this.recoilKick = Math.min(0.14, this.recoilKick + def.recoil * 0.035)
    this.muzzleTimer = 0.055
    this.flash.visible = true
    this.flash.material.opacity = 1
    this.flash.material.color.setHex(def.tracer)
    this.flash.scale.setScalar(def.pellets > 1 ? 0.72 : 0.48)
    this.flash.position.set(0, 0.02, this.models[def.id].userData.muzzleZ)
    this.flashLight.color.setHex(def.tracer)
    this.flashLight.intensity = 3.2
    this.audio.shot(def.sound)
    this.callbacks.onShot?.(def, state, result)
    this.lastShot = result
    return result
  }

  /** Debug helper: consumes real ammo/rate limits and fires exactly at a zombie zone. */
  debugShootAt(zombie, zone = 'head') {
    if (!zombie || !zombie.active) return { ok: false, reason: 'no-target' }
    const def = this.currentDef
    const state = this.currentState
    const mods = this.mods
    const check = tryFire(state, def, this.now, mods, { aiming: false, moving: false })
    if (!check.ok) return check
    // Refund the ammo consumed by tryFire; performShot will consume it once.
    state.ammo += 1
    state.nextFireAt = this.now - 0.001
    const origin = this.camera.getWorldPosition(new THREE.Vector3())
    const target = new THREE.Vector3(
      zombie.position.x,
      zone === 'head' ? 1.7 * zombie.scale : 1.05 * zombie.scale,
      zombie.position.z,
    )
    const dir = target.sub(origin).normalize()
    return this.performShot(this.now, dir)
  }

  _updateViewmodel(dt) {
    const def = this.currentDef
    const state = this.currentState
    const model = this.models[def.id]
    if (!model) return
    const aimT = this.aiming ? 1 : 0
    this.aimLerp = (this.aimLerp ?? 0) + (aimT - (this.aimLerp ?? 0)) * Math.min(1, dt * 14)
    const bob = this.player.bobPhase || 0
    const moving = this.moving ? 1 : 0
    const baseX = 0.26 - this.aimLerp * 0.26
    const baseY = -0.24 + this.aimLerp * 0.11
    const baseZ = -0.5 + this.aimLerp * 0.08
    const switchOffset = this.switchTimer > 0 ? -(this.switchTimer / 0.35) * 0.45 : 0
    const rp = reloadProgress(state, this.now)
    const reloadT = state.reloading ? Math.sin(rp * Math.PI) : 0
    this.recoilKick = Math.max(0, this.recoilKick - dt * 0.9)
    this.viewRoot.position.set(
      baseX + Math.sin(bob) * 0.012 * moving,
      baseY + Math.abs(Math.cos(bob)) * 0.009 * moving + switchOffset - reloadT * 0.18,
      baseZ + this.recoilKick,
    )
    this.viewRoot.rotation.set(
      this.recoilKick * 2.4 + reloadT * 0.25,
      Math.sin(bob * 0.5) * 0.01 * moving,
      reloadT * 0.45,
    )
    this.flash.position.set(0, 0.02, model.userData.muzzleZ)
  }

  getHudState() {
    const def = this.currentDef
    const state = this.currentState
    return {
      id: def.id, name: upgradedName(def, state.upgraded), ammo: state.ammo,
      reserve: state.reserve, reloading: state.reloading,
      reloadProgress: reloadProgress(state, this.now),
      upgraded: state.upgraded, owned: this.inventory.ownedIds(),
      magSize: magSize(def, state.upgraded),
    }
  }
}
