import * as THREE from 'three'

function sparkTexture() {
  const c = document.createElement('canvas')
  c.width = c.height = 64
  const ctx = c.getContext('2d')
  const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32)
  g.addColorStop(0, 'rgba(255,255,255,1)')
  g.addColorStop(0.25, 'rgba(255,220,130,0.95)')
  g.addColorStop(0.6, 'rgba(255,120,40,0.4)')
  g.addColorStop(1, 'rgba(0,0,0,0)')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, 64, 64)
  return new THREE.CanvasTexture(c)
}

export class EffectsSystem {
  constructor(scene) {
    this.scene = scene
    this.tex = sparkTexture()
    this.tracers = []
    this.impacts = []
    this._buildPools()
  }

  _buildPools() {
    for (let i = 0; i < 28; i++) {
      const geo = new THREE.BufferGeometry()
      const pos = new Float32Array(6)
      geo.setAttribute('position', new THREE.BufferAttribute(pos, 3))
      const mat = new THREE.LineBasicMaterial({ color: 0xffd27a, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false })
      const line = new THREE.Line(geo, mat)
      line.frustumCulled = false
      line.visible = false
      this.scene.add(line)
      this.tracers.push({ line, life: 0, maxLife: 0.08 })
    }
    for (let i = 0; i < 36; i++) {
      const mat = new THREE.SpriteMaterial({ map: this.tex, color: 0xffb060, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false })
      const sprite = new THREE.Sprite(mat)
      sprite.visible = false
      sprite.scale.setScalar(0.2)
      this.scene.add(sprite)
      this.impacts.push({ sprite, life: 0, maxLife: 0.25, baseScale: 0.2, gravity: 0 })
    }
  }

  spawnTracer(from, to, color = 0xffd27a) {
    const t = this.tracers.find(x => x.life <= 0) || this.tracers[0]
    const pos = t.line.geometry.attributes.position.array
    pos[0] = from.x; pos[1] = from.y; pos[2] = from.z
    pos[3] = to.x; pos[4] = to.y; pos[5] = to.z
    t.line.geometry.attributes.position.needsUpdate = true
    t.line.material.color.setHex(color)
    t.line.material.opacity = 0.85
    t.line.visible = true
    t.life = t.maxLife
  }

  spawnImpact(point, color = 0xffb060, scale = 0.22, gravity = 0) {
    const i = this.impacts.find(x => x.life <= 0) || this.impacts[0]
    i.sprite.position.set(point.x, point.y, point.z)
    i.sprite.material.color.setHex(color)
    i.sprite.material.opacity = 0.95
    i.sprite.visible = true
    i.sprite.scale.setScalar(scale)
    i.baseScale = scale
    i.life = i.maxLife
    i.gravity = gravity
    i.vy = 0.2
  }

  spawnBlood(point, headshot = false) {
    this.spawnImpact(point, headshot ? 0xff4040 : 0x9a1f16, headshot ? 0.3 : 0.2, 0.8)
    for (let k = 0; k < (headshot ? 4 : 2); k++) {
      const p = {
        x: point.x + (Math.random() - 0.5) * 0.2,
        y: point.y + (Math.random() - 0.5) * 0.2,
        z: point.z + (Math.random() - 0.5) * 0.2,
      }
      this.spawnImpact(p, 0x7d140d, 0.1 + Math.random() * 0.08, 1.2)
    }
  }

  spawnMuzzle(point, color = 0xffd27a) {
    this.spawnImpact(point, color, 0.42)
  }

  update(dt) {
    for (const t of this.tracers) {
      if (t.life <= 0) continue
      t.life -= dt
      t.line.material.opacity = Math.max(0, t.life / t.maxLife) * 0.85
      if (t.life <= 0) t.line.visible = false
    }
    for (const i of this.impacts) {
      if (i.life <= 0) continue
      i.life -= dt
      const k = Math.max(0, i.life / i.maxLife)
      i.sprite.material.opacity = k * 0.95
      i.sprite.scale.setScalar(i.baseScale * (0.6 + (1 - k) * 0.8))
      if (i.gravity) {
        i.vy -= dt * 4 * i.gravity
        i.sprite.position.y += i.vy * dt
      }
      if (i.life <= 0) i.sprite.visible = false
    }
  }

  dispose() {
    for (const t of this.tracers) { this.scene.remove(t.line); t.line.geometry.dispose(); t.line.material.dispose() }
    for (const i of this.impacts) { this.scene.remove(i.sprite); i.sprite.material.dispose() }
    this.tex.dispose()
  }
}
