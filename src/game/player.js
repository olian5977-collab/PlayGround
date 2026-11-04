import * as THREE from 'three'
import { getModifiers } from './weaponCore.js'

export class Player {
  constructor({ camera, map, audio, callbacks = {} }) {
    this.camera = camera
    this.map = map
    this.audio = audio
    this.callbacks = callbacks
    this.position = new THREE.Vector3(0, 0, 14)
    this.velocity = new THREE.Vector3()
    this.yaw = Math.PI
    this.pitch = 0
    this.recoilPitch = 0
    this.recoilYaw = 0
    this.baseHealth = 100
    this.maxHealth = 100
    this.health = 100
    this.perks = {}
    this.crouching = false
    this.sprinting = false
    this.aiming = false
    this.grounded = true
    this.eyeHeight = 1.68
    this.currentEye = 1.68
    this.bobPhase = 0
    this.bobAmount = 0
    this.moveAmount = 0
    this.dead = false
    this.poisonTimer = 0
    this.poisonTick = 0
    this.hurtFlash = 0
    this.footstep = 0
    this._look = { x: 0, y: 0 }
    this.camera.rotation.order = 'YXZ'
    this.camera.position.set(this.position.x, this.currentEye, this.position.z)
    this.camera.fov = 76
    this.camera.updateProjectionMatrix()
  }

  get mods() { return getModifiers(this.perks) }

  applyPerks(perks) {
    this.perks = perks
    const newMax = this.baseHealth + (perks.jugg ? 100 : 0)
    const diff = newMax - this.maxHealth
    this.maxHealth = newMax
    if (diff > 0) this.health = Math.min(newMax, this.health + diff)
    else this.health = Math.min(this.health, newMax)
    this.callbacks.onHealthChange?.(this.health, this.maxHealth)
  }

  addRecoil(pitch, yaw) {
    this.recoilPitch += pitch
    this.recoilYaw += yaw
    this.recoilPitch = Math.max(-0.12, Math.min(0.22, this.recoilPitch))
  }

  setLook(dx, dy) {
    this._look.x += dx
    this._look.y += dy
  }

  update(dt, input, opts = {}) {
    if (this.dead) return
    const look = this._look
    this._look = { x: 0, y: 0 }
    this.yaw -= look.x
    this.pitch -= look.y
    this.pitch = Math.max(-1.45, Math.min(1.45, this.pitch))

    this.crouching = input.crouch
    this.aiming = Boolean(opts.aiming)
    const wantSprint = input.sprint && !this.crouching && !this.aiming
    this.sprinting = wantSprint

    const move = input.movement
    const mag = Math.hypot(move.x, move.z)
    const moving = mag > 0.08
    this.moveAmount += ((moving ? 1 : 0) - this.moveAmount) * Math.min(1, dt * 10)

    let speed = 4.35
    if (this.crouching) speed = 2.25
    else if (this.sprinting && moving) speed = 7.0
    else if (this.aiming) speed = 3.0
    speed *= this.mods.speedMult

    const cos = Math.cos(this.yaw), sin = Math.sin(this.yaw)
    const wishX = cos * move.x + sin * move.z
    const wishZ = -sin * move.x + cos * move.z
    const targetX = wishX * speed
    const targetZ = wishZ * speed
    const accel = this.grounded ? 14 : 3.5
    this.velocity.x += (targetX - this.velocity.x) * Math.min(1, dt * accel)
    this.velocity.z += (targetZ - this.velocity.z) * Math.min(1, dt * accel)
    if (!moving && this.grounded) {
      const damp = Math.max(0, 1 - dt * 12)
      this.velocity.x *= damp
      this.velocity.z *= damp
    }

    // Jump / gravity
    if (input.consume('jump') && this.grounded) {
      this.velocity.y = 5.6
      this.grounded = false
      this.callbacks.onJump?.()
    }
    if (!this.grounded) {
      this.velocity.y -= 18 * dt
      this.position.y += this.velocity.y * dt
      if (this.position.y <= 0) {
        this.position.y = 0
        this.velocity.y = 0
        this.grounded = true
        this.callbacks.onLand?.()
      }
    }

    // Horizontal move with wall collision (sub-stepped for high speed)
    const dx = this.velocity.x * dt
    const dz = this.velocity.z * dt
    const steps = Math.max(1, Math.ceil(Math.hypot(dx, dz) / 0.2))
    for (let i = 0; i < steps; i++) {
      const nx = this.position.x + dx / steps
      const nz = this.position.z + dz / steps
      const c = this.map.collideCircle(nx, nz, 0.35)
      this.position.x = c.x
      this.position.z = c.z
      if (c.hit) {
        this.velocity.x *= 0.4
        this.velocity.z *= 0.4
      }
    }

    // Hard map bounds guard
    this.position.x = Math.max(-25.2, Math.min(25.2, this.position.x))
    this.position.z = Math.max(-37.2, Math.min(23.0, this.position.z))

    // Camera height / bob / FOV
    const targetEye = this.crouching ? 1.02 : 1.68
    this.currentEye += (targetEye - this.currentEye) * Math.min(1, dt * 10)
    const speedNow = Math.hypot(this.velocity.x, this.velocity.z)
    if (this.grounded && speedNow > 0.4) {
      this.bobPhase += dt * (5.2 + speedNow * 0.85)
      this.bobAmount += (Math.min(1, speedNow / 5) - this.bobAmount) * Math.min(1, dt * 8)
    } else {
      this.bobAmount += (0 - this.bobAmount) * Math.min(1, dt * 8)
    }
    const bobY = Math.sin(this.bobPhase * 2) * 0.028 * this.bobAmount
    const bobX = Math.cos(this.bobPhase) * 0.018 * this.bobAmount
    const recoilDecay = Math.exp(-dt * 7.5)
    this.recoilPitch *= recoilDecay
    this.recoilYaw *= recoilDecay

    this.camera.position.set(this.position.x + bobX, this.position.y + this.currentEye + bobY, this.position.z)
    this.camera.rotation.set(this.pitch + this.recoilPitch, this.yaw + this.recoilYaw, 0)

    const targetFov = this.aiming ? 58 : this.sprinting ? 83 : 76
    this.camera.fov += (targetFov - this.camera.fov) * Math.min(1, dt * 9)
    this.camera.updateProjectionMatrix()

    // footsteps
    if (this.grounded && speedNow > 1.2) {
      this.footstep += dt * speedNow
      if (this.footstep > 2.3) {
        this.footstep = 0
        this.audio.step()
      }
    }

    // poison DoT
    if (this.poisonTimer > 0) {
      this.poisonTimer -= dt
      this.poisonTick += dt
      if (this.poisonTick >= 0.5) {
        this.poisonTick -= 0.5
        this.damage(3, null, true)
      }
    }
    if (this.hurtFlash > 0) this.hurtFlash -= dt
  }

  damage(amount, source = null, poison = false) {
    if (this.dead) return
    const dmg = Math.max(1, Math.round(amount))
    this.health = Math.max(0, this.health - dmg)
    this.hurtFlash = 0.35
    if (!poison) this.audio.hurt()
    this.callbacks.onDamage?.(dmg, this.health, source)
    this.callbacks.onHealthChange?.(this.health, this.maxHealth)
    if (this.health <= 0) {
      this.dead = true
      this.callbacks.onDeath?.()
    }
  }

  applyPoison(duration = 4.5) {
    this.poisonTimer = Math.max(this.poisonTimer, duration)
    this.callbacks.onPoison?.(duration)
  }

  heal(amount) {
    this.health = Math.min(this.maxHealth, this.health + amount)
    this.callbacks.onHealthChange?.(this.health, this.maxHealth)
  }

  get isMoving() { return this.moveAmount > 0.15 }

  teleport(x, z, yaw = this.yaw) {
    this.position.set(x, 0, z)
    this.velocity.set(0, 0, 0)
    this.yaw = yaw
    this.pitch = 0
    this.camera.position.set(x, this.currentEye, z)
  }

  reset(x = 0, z = 14) {
    this.position.set(x, 0, z)
    this.velocity.set(0, 0, 0)
    this.yaw = Math.PI
    this.pitch = 0
    this.health = this.maxHealth
    this.dead = false
    this.poisonTimer = 0
    this.poisonTick = 0
    this.recoilPitch = 0
    this.recoilYaw = 0
    this.camera.position.set(x, this.currentEye, z)
    this.callbacks.onHealthChange?.(this.health, this.maxHealth)
  }
}
