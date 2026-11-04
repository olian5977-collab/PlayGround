import * as THREE from 'three'

export const ZOMBIE_TYPES = {
  walker: {
    id: 'walker', name: 'WALKER', hp: 150, speed: 1.35, damage: 14,
    attackRange: 1.7, attackCooldown: 1.15, radius: 0.38, scale: 1,
    color: 0x6f7d4b, eye: 0xd7ff6a, score: 50, armor: 0, poison: false,
  },
  runner: {
    id: 'runner', name: 'RUNNER', hp: 95, speed: 3.25, damage: 9,
    attackRange: 1.55, attackCooldown: 0.8, radius: 0.34, scale: 0.94,
    color: 0x8a6738, eye: 0xffb23e, score: 60, armor: 0, poison: false,
  },
  toxic: {
    id: 'toxic', name: 'TOXIC', hp: 135, speed: 1.55, damage: 11,
    attackRange: 1.85, attackCooldown: 1.35, radius: 0.4, scale: 1.02,
    color: 0x5f9c3f, eye: 0x9dff3a, score: 70, armor: 0, poison: true,
  },
  brute: {
    id: 'brute', name: 'ARMORED BRUTE', hp: 850, speed: 1.0, damage: 38,
    attackRange: 2.05, attackCooldown: 1.5, radius: 0.55, scale: 1.28,
    color: 0x4b5458, eye: 0xff4a3a, score: 200, armor: 0.45, poison: false,
  },
  boss: {
    id: 'boss', name: 'ARMORED BRUTE', hp: 3200, speed: 1.05, damage: 48,
    attackRange: 2.3, attackCooldown: 1.25, radius: 0.62, scale: 1.55,
    color: 0x3e464a, eye: 0xff2a1a, score: 500, armor: 0.35, poison: false, boss: true,
  },
}

const POOL_SIZE = 56

function makeZombieRig(materials) {
  const group = new THREE.Group()
  const bodyMat = new THREE.MeshStandardMaterial({ color: 0x6f7d4b, roughness: 0.92, metalness: 0.03 })
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x3b4330, roughness: 0.95 })
  const armorMat = new THREE.MeshStandardMaterial({ color: 0x59636a, roughness: 0.45, metalness: 0.55 })
  const eyeMat = new THREE.MeshBasicMaterial({ color: 0xd7ff6a })

  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.82, 0.36), bodyMat)
  torso.position.y = 1.08
  torso.castShadow = true
  group.add(torso)
  const head = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.34, 0.34), bodyMat)
  head.position.set(0, 1.68, 0.02)
  head.castShadow = true
  group.add(head)
  const jaw = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.1, 0.2), darkMat)
  jaw.position.set(0, 1.55, 0.15)
  group.add(jaw)
  const eyeGeo = new THREE.BoxGeometry(0.075, 0.045, 0.03)
  const eyeL = new THREE.Mesh(eyeGeo, eyeMat)
  eyeL.position.set(-0.09, 1.72, 0.2)
  const eyeR = eyeL.clone()
  eyeR.position.x = 0.09
  group.add(eyeL, eyeR)

  const armGeo = new THREE.BoxGeometry(0.17, 0.68, 0.17)
  const armL = new THREE.Mesh(armGeo, bodyMat)
  armL.position.set(-0.42, 1.05, 0.16)
  armL.rotation.x = -0.55
  armL.castShadow = true
  const armR = armL.clone()
  armR.position.x = 0.42
  group.add(armL, armR)
  const handGeo = new THREE.BoxGeometry(0.18, 0.18, 0.22)
  const handL = new THREE.Mesh(handGeo, darkMat)
  handL.position.set(-0.42, 0.68, 0.36)
  const handR = handL.clone()
  handR.position.x = 0.42
  group.add(handL, handR)

  const legGeo = new THREE.BoxGeometry(0.2, 0.78, 0.22)
  const legL = new THREE.Mesh(legGeo, darkMat)
  legL.position.set(-0.17, 0.4, 0)
  legL.castShadow = true
  const legR = legL.clone()
  legR.position.x = 0.17
  group.add(legL, legR)

  const armor = new THREE.Group()
  const chest = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.5, 0.44), armorMat)
  chest.position.y = 1.14
  const shoulderL = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.26, 0.3), armorMat)
  shoulderL.position.set(-0.47, 1.38, 0)
  const shoulderR = shoulderL.clone()
  shoulderR.position.x = 0.47
  armor.add(chest, shoulderL, shoulderR)
  armor.visible = false
  group.add(armor)

  const glow = new THREE.Mesh(new THREE.SphereGeometry(0.06, 6, 6), new THREE.MeshBasicMaterial({ color: 0x9dff3a, transparent: true, opacity: 0.85 }))
  glow.position.set(0, 1.35, 0.22)
  glow.visible = false
  group.add(glow)

  group.visible = false
  return {
    group, torso, head, jaw, armL, armR, handL, handR, legL, legR,
    armor, glow, bodyMat, darkMat, armorMat, eyeMat,
  }
}

function raySphere(ox, oy, oz, dx, dy, dz, cx, cy, cz, radius) {
  const lx = cx - ox, ly = cy - oy, lz = cz - oz
  const tca = lx * dx + ly * dy + lz * dz
  if (tca < 0) return -1
  const d2 = lx * lx + ly * ly + lz * lz - tca * tca
  const r2 = radius * radius
  if (d2 > r2) return -1
  const thc = Math.sqrt(r2 - d2)
  const t0 = tca - thc
  return t0 >= 0 ? t0 : tca + thc
}

function rayAABB(ox, oy, oz, dx, dy, dz, minX, minY, minZ, maxX, maxY, maxZ) {
  let tmin = -Infinity, tmax = Infinity
  for (const [o, d, mn, mx] of [[ox, dx, minX, maxX], [oy, dy, minY, maxY], [oz, dz, minZ, maxZ]]) {
    if (Math.abs(d) < 1e-8) {
      if (o < mn || o > mx) return -1
    } else {
      let t1 = (mn - o) / d, t2 = (mx - o) / d
      if (t1 > t2) [t1, t2] = [t2, t1]
      tmin = Math.max(tmin, t1)
      tmax = Math.min(tmax, t2)
      if (tmin > tmax) return -1
    }
  }
  if (tmax < 0) return -1
  return tmin >= 0 ? tmin : tmax
}

export class ZombieManager {
  constructor(scene, map, audio, callbacks = {}) {
    this.scene = scene
    this.map = map
    this.audio = audio
    this.onKill = callbacks.onKill || (() => {})
    this.onPlayerDamage = callbacks.onPlayerDamage || (() => {})
    this.onPoison = callbacks.onPoison || (() => {})
    this.onBarricadeDamage = callbacks.onBarricadeDamage || ((amount) => map.damageBarricade(amount))
    this.onBossSpawn = callbacks.onBossSpawn || (() => {})
    this.zombies = []
    this.pool = []
    this._id = 0
    this._tmpVec = new THREE.Vector3()
    this._buildPool()
  }

  _buildPool() {
    for (let i = 0; i < POOL_SIZE; i++) {
      const rig = makeZombieRig()
      this.scene.add(rig.group)
      const z = {
        id: ++this._id, active: false, rig, group: rig.group,
        type: 'walker', def: ZOMBIE_TYPES.walker, boss: false,
        position: new THREE.Vector3(), yaw: 0,
        hp: 0, maxHp: 0, speed: 0, damage: 0, attackRange: 0, attackCooldown: 0,
        state: 'idle', path: null, pathIndex: 0, repathTimer: 0,
        attackTimer: 0, stagger: 0, deathTimer: 0, walkPhase: Math.random() * Math.PI * 2,
        lastProgress: new THREE.Vector3(), stuckTimer: 0, targetDoor: null,
        lodTimer: Math.random() * 0.1, scale: 1, poison: false, armor: 0, score: 0,
        barricadeMode: false, repathAttempts: 0, hitFlash: 0,
      }
      this.pool.push(z)
      this.zombies.push(z)
    }
  }

  get activeCount() {
    let n = 0
    for (const z of this.zombies) if (z.active && z.state !== 'dead') n++
    return n
  }

  get boss() {
    return this.zombies.find(z => z.active && z.boss && z.state !== 'dead') || null
  }

  _free() {
    return this.pool.find(z => !z.active) || null
  }

  spawn(type, x, z, wave = 1, difficulty = null) {
    const def = ZOMBIE_TYPES[type] || ZOMBIE_TYPES.walker
    const slot = this._free()
    if (!slot) return null
    const diff = difficulty || { healthScale: 1, speedScale: 1, damageScale: 1 }
    slot.active = true
    slot.type = def.id
    slot.def = def
    slot.boss = Boolean(def.boss)
    slot.position.set(x, 0, z)
    slot.group.position.set(x, 0, z)
    slot.group.visible = true
    slot.group.scale.setScalar(def.scale)
    slot.group.rotation.set(0, 0, 0)
    slot.group.position.y = 0
    slot.scale = def.scale
    slot.maxHp = Math.round(def.hp * diff.healthScale * (def.boss ? 1 : 1))
    slot.hp = slot.maxHp
    slot.speed = def.speed * (diff.speedScale || 1)
    slot.damage = Math.round(def.damage * (diff.damageScale || 1))
    slot.attackRange = def.attackRange
    slot.attackCooldown = def.attackCooldown
    slot.armor = def.armor
    slot.poison = def.poison
    slot.score = def.score
    slot.state = 'chase'
    slot.path = null
    slot.pathIndex = 0
    slot.repathTimer = 0.1 + Math.random() * 0.25
    slot.attackTimer = 0
    slot.stagger = 0
    slot.deathTimer = 0
    slot.walkPhase = Math.random() * Math.PI * 2
    slot.stuckTimer = 0
    slot.repathAttempts = 0
    slot.targetDoor = null
    slot.barricadeMode = false
    slot.hitFlash = 0
    slot.lastProgress.copy(slot.position)
    slot.rig.bodyMat.color.setHex(def.color)
    slot.rig.darkMat.color.setHex(def.id === 'toxic' ? 0x2e4a20 : 0x3b4330)
    slot.rig.eyeMat.color.setHex(def.eye)
    slot.rig.armor.visible = def.id === 'brute' || def.id === 'boss'
    slot.rig.glow.visible = def.id === 'toxic'
    slot.rig.group.traverse(o => { if (o.isMesh) o.material.opacity = 1 })
    if (slot.boss) this.onBossSpawn(slot)
    return slot
  }

  /** Raycast against all living zombies. Returns sorted hits { zombie, distance, zone, point }. */
  hitScan(origin, dir, maxDist = 100, maxHits = 6) {
    const hits = []
    for (const z of this.zombies) {
      if (!z.active || z.state === 'dead') continue
      const s = z.scale
      const px = z.position.x, pz = z.position.z
      const headY = 1.7 * s
      const headR = (z.boss ? 0.3 : 0.22) * s
      const th = raySphere(origin.x, origin.y, origin.z, dir.x, dir.y, dir.z, px, headY, pz, headR)
      const tw = rayAABB(
        origin.x, origin.y, origin.z, dir.x, dir.y, dir.z,
        px - 0.36 * s, 0.1, pz - 0.3 * s,
        px + 0.36 * s, 1.55 * s, pz + 0.3 * s,
      )
      let best = -1, zone = null
      if (th >= 0 && th <= maxDist) { best = th; zone = 'head' }
      if (tw >= 0 && tw <= maxDist && (best < 0 || tw < best)) { best = tw; zone = 'body' }
      if (best >= 0) {
        hits.push({
          zombie: z,
          distance: best,
          zone,
          point: {
            x: origin.x + dir.x * best,
            y: origin.y + dir.y * best,
            z: origin.z + dir.z * best,
          },
        })
      }
    }
    hits.sort((a, b) => a.distance - b.distance)
    return hits.slice(0, maxHits)
  }

  /** Apply already-multiplied damage. Returns { killed, actual, headshot }. */
  damage(z, amount, zone, hitDir = null) {
    if (!z || !z.active || z.state === 'dead') return { killed: false, actual: 0, headshot: zone === 'head' }
    let actual = amount
    if (z.armor > 0) {
      const reduction = zone === 'head' ? z.armor * 0.4 : z.armor
      actual = amount * (1 - reduction)
    }
    actual = Math.max(1, Math.round(actual))
    z.hp -= actual
    z.hitFlash = 0.12
    z.stagger = Math.max(z.stagger, zone === 'head' ? 0.28 : z.boss ? 0.04 : 0.14)
    if (hitDir) {
      const push = z.boss ? 0.03 : 0.12
      const nx = z.position.x - hitDir.x * push
      const nz = z.position.z - hitDir.z * push
      const c = this.map.collideCircle(nx, nz, z.def.radius)
      z.position.x = c.x; z.position.z = c.z
    }
    if (z.hp <= 0) {
      this._kill(z, zone === 'head')
      return { killed: true, actual, headshot: zone === 'head' }
    }
    return { killed: false, actual, headshot: zone === 'head' }
  }

  _kill(z, headshot) {
    if (z.state === 'dead') return
    z.state = 'dead'
    z.deathTimer = 2.1
    z.path = null
    z.stagger = 0
    z.hp = 0
    this.onKill(z, headshot)
  }

  _repath(z, player) {
    const path = this.map.nav.findPath(z.position.x, z.position.z, player.position.x, player.position.z)
    if (path && path.length) {
      z.path = path
      z.pathIndex = 0
      z.barricadeMode = false
      z.repathAttempts = 0
      return true
    }
    // The player is behind a closed door: walk to the barricade / door and bang.
    if (z.position.z > 19.8 && this.map.barricade && this.map.barricade.health > 0) {
      const bp = this.map.nav.findPath(z.position.x, z.position.z, 0, 21.8)
      if (bp) { z.path = bp; z.pathIndex = 0; z.barricadeMode = true; return true }
    }
    let nearest = null, nd = Infinity
    for (const d of this.map.doors) {
      if (d.open) continue
      const dist = Math.hypot(d.x - z.position.x, d.z - z.position.z)
      if (dist < nd) { nd = dist; nearest = d }
    }
    if (nearest && nd < 14) {
      const p = this.map.nav.findPath(z.position.x, z.position.z, nearest.x, nearest.z)
      if (p) { z.path = p; z.pathIndex = 0; z.targetDoor = nearest; z.barricadeMode = false; return true }
    }
    z.path = null
    z.repathAttempts += 1
    return false
  }

  _canSeePlayer(z, player) {
    return this.map.nav.worldLineOfSight(z.position.x, z.position.z, player.position.x, player.position.z)
  }

  update(dt, player, time) {
    const px = player.position.x, pz = player.position.z
    const py = player.position.y
    for (const z of this.zombies) {
      if (!z.active) continue
      if (z.state === 'dead') {
        z.deathTimer -= dt
        const t = Math.max(0, 1 - z.deathTimer / 2.1)
        z.group.rotation.x = Math.min(Math.PI / 2, t * 3)
        z.group.position.y = -Math.max(0, (t - 0.55)) * 0.9
        if (t > 0.85) z.group.scale.setScalar(z.scale * Math.max(0.01, 1 - (t - 0.85) / 0.15))
        if (z.deathTimer <= 0) this._deactivate(z)
        continue
      }

      const dist = Math.hypot(px - z.position.x, pz - z.position.z)
      z.lodTimer -= dt
      const throttled = dist > 30
      if (throttled && z.lodTimer > 0) { this._animate(z, dt, 0); continue }
      if (throttled) z.lodTimer = 0.09
      else z.lodTimer = 0

      if (z.hitFlash > 0) {
        z.hitFlash -= dt
        z.rig.bodyMat.emissive.setHex(z.hitFlash > 0 ? 0x552211 : 0x000000)
      }

      if (z.stagger > 0) {
        z.stagger -= dt
        this._animate(z, dt, 0)
        continue
      }

      // Attack
      if (z.attackTimer > 0) z.attackTimer -= dt
      const attackRange = z.attackRange
      if (dist <= attackRange && Math.abs(py) < 2.4 && z.attackTimer <= 0 && this._canSeePlayer(z, player)) {
        z.attackTimer = z.attackCooldown
        z.state = 'attack'
        z.walkPhase += 0.8
        this.audio.zombieAttack()
        if (z.poison) this.onPoison(z)
        this.onPlayerDamage(z.damage, z)
      } else if (dist > attackRange * 1.15) {
        z.state = 'chase'
      }

      // Repath / movement
      if (z.state !== 'attack' || dist > attackRange * 0.85) {
        z.repathTimer -= dt
        if (z.repathTimer <= 0 || !z.path) {
          this._repath(z, player)
          z.repathTimer = 0.55 + Math.random() * 0.35
        }
        let target = null
        if (z.path && z.pathIndex < z.path.length) target = z.path[z.pathIndex]
        else if (!z.path) target = { x: px, z: pz }
        if (target) {
          const dx = target.x - z.position.x
          const dz = target.z - z.position.z
          const td = Math.hypot(dx, dz)
          if (td < 0.45 && z.path && z.pathIndex < z.path.length - 1) {
            z.pathIndex += 1
          } else if (td > 0.05) {
            let speed = z.speed
            if (z.state === 'attack') speed *= 0.15
            const nx = z.position.x + (dx / td) * speed * dt
            const nz = z.position.z + (dz / td) * speed * dt
            const c = this.map.collideCircle(nx, nz, z.def.radius)
            z.position.x = c.x
            z.position.z = c.z
            const wantYaw = Math.atan2(dx, dz)
            let diff = wantYaw - z.yaw
            while (diff > Math.PI) diff -= Math.PI * 2
            while (diff < -Math.PI) diff += Math.PI * 2
            z.yaw += diff * Math.min(1, dt * 8)
            z.walkPhase += dt * (4.5 + speed * 1.5)
            z.state = z.state === 'attack' ? 'attack' : 'chase'
          }
        }
        // separation
        for (const other of this.zombies) {
          if (other === z || !other.active || other.state === 'dead') continue
          const sx = z.position.x - other.position.x
          const sz = z.position.z - other.position.z
          const rr = z.def.radius + other.def.radius
          const d2 = sx * sx + sz * sz
          if (d2 > 0.0001 && d2 < rr * rr) {
            const d = Math.sqrt(d2)
            const push = (rr - d) * 0.5
            z.position.x += (sx / d) * push
            z.position.z += (sz / d) * push
          }
        }
        // barricade banging
        if (z.barricadeMode && this.map.barricade && this.map.barricade.health > 0) {
          if (Math.hypot(z.position.x - 0, z.position.z - 20.2) < 1.8 && z.attackTimer <= 0) {
            z.attackTimer = 1.2
            this.onBarricadeDamage(8)
            this.audio.barricade()
          }
        } else if (z.targetDoor && !z.targetDoor.open) {
          if (Math.hypot(z.position.x - z.targetDoor.x, z.position.z - z.targetDoor.z) < 1.6 && z.attackTimer <= 0) {
            z.attackTimer = 1.4
            this.audio.barricade()
          }
        }
        // stuck detection
        z.stuckTimer += dt
        if (z.stuckTimer > 1.6) {
          if (z.position.distanceTo(z.lastProgress) < 0.15) {
            z.repathAttempts += 1
            z.path = null
            z.repathTimer = 0
            if (z.repathAttempts > 4) {
              const np = this.map.nav.nearestWalkable(
                this.map.nav.worldToCell(z.position.x, z.position.z).ix,
                this.map.nav.worldToCell(z.position.x, z.position.z).iz,
                4,
              )
              if (np) {
                const w = this.map.nav.cellToWorld(np.ix, np.iz)
                z.position.set(w.x, 0, w.z)
                z.repathAttempts = 0
              }
            }
          } else {
            z.repathAttempts = 0
          }
          z.lastProgress.copy(z.position)
          z.stuckTimer = 0
        }
      }

      z.group.position.x = z.position.x
      z.group.position.z = z.position.z
      z.group.rotation.y = z.yaw
      this._animate(z, dt, z.state === 'attack' ? 0.15 : 1)
    }
  }

  _animate(z, dt, moveFactor) {
    const rig = z.rig
    const p = z.walkPhase
    const swing = Math.sin(p) * 0.65 * moveFactor
    rig.legL.rotation.x = swing
    rig.legR.rotation.x = -swing
    rig.armL.rotation.x = -0.55 - swing * 0.8
    rig.armR.rotation.x = -0.55 + swing * 0.8
    rig.handL.position.z = 0.36 + Math.cos(p) * 0.08 * moveFactor
    rig.handR.position.z = 0.36 - Math.cos(p) * 0.08 * moveFactor
    rig.torso.position.y = 1.08 + Math.abs(Math.sin(p)) * 0.025 * moveFactor
    rig.head.position.y = 1.68 + Math.abs(Math.sin(p)) * 0.02 * moveFactor
    if (z.state === 'attack') {
      rig.armL.rotation.x = -1.45
      rig.armR.rotation.x = -1.45
      rig.torso.rotation.x = 0.14
    } else {
      rig.torso.rotation.x = 0.04
    }
    if (z.rig.glow.visible) {
      z.rig.glow.scale.setScalar(1 + Math.sin(performance.now() * 0.006) * 0.25)
    }
  }

  _deactivate(z) {
    z.active = false
    z.state = 'idle'
    z.group.visible = false
    z.group.position.y = 0
    z.group.rotation.set(0, 0, 0)
    z.group.scale.setScalar(z.scale)
    z.path = null
  }

  clearAll() {
    for (const z of this.zombies) if (z.active) this._deactivate(z)
  }

  getState() {
    return this.zombies.filter(z => z.active).map(z => ({
      id: z.id, type: z.type, hp: z.hp, maxHp: z.maxHp,
      x: z.position.x, z: z.position.z, state: z.state, boss: z.boss,
    }))
  }
}
