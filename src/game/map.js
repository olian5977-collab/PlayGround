import * as THREE from 'three'
import { NavGrid } from './nav.js'
import { PERK_DEFS } from './weaponCore.js'

export const MAP_BOUNDS = { minX: -26, minZ: -38, maxX: 26, maxZ: 24 }

export const ROOMS = {
  start: { id: 'start', name: 'RECEPTION', x1: -8, x2: 8, z1: 8, z2: 20, color: 0x333a30, accent: 0xb7f34a },
  storage: { id: 'storage', name: 'STORAGE', x1: -8, x2: 8, z1: -4, z2: 8, color: 0x30362c, accent: 0xd9a441 },
  armory: { id: 'armory', name: 'ARMORY', x1: 8, x2: 20, z1: -4, z2: 8, color: 0x2d3330, accent: 0x58e6ff },
  courtyard: { id: 'courtyard', name: 'COURTYARD', x1: -12, x2: 12, z1: -24, z2: -4, color: 0x262b28, accent: 0x9fd44a },
  power: { id: 'power', name: 'POWER ROOM', x1: -24, x2: -12, z1: -20, z2: -8, color: 0x2c2a25, accent: 0xffb23e },
  lab: { id: 'lab', name: 'LABORATORY', x1: 12, x2: 24, z1: -24, z2: -8, color: 0x293234, accent: 0x58e6ff },
  secret: { id: 'secret', name: 'SECRET LAB', x1: 8, x2: 20, z1: -36, z2: -24, color: 0x262a2d, accent: 0xff3b30 },
}

export const DOOR_DEFS = [
  { id: 'D1', label: 'BLAST DOOR A1', dest: 'STORAGE', orientation: 'h', x: 0, z: 8, width: 2.6, cost: 0, open: true },
  { id: 'D2', label: 'ARMORY DOOR', dest: 'ARMORY', orientation: 'v', x: 8, z: 2.2, width: 2.4, cost: 750, open: false },
  { id: 'D3', label: 'COURTYARD GATE', dest: 'COURTYARD', orientation: 'h', x: 0, z: -4, width: 2.6, cost: 1000, open: false },
  { id: 'D4', label: 'POWER DOOR', dest: 'POWER ROOM', orientation: 'v', x: -12, z: -14.8, width: 2.4, cost: 1250, open: false },
  { id: 'D5', label: 'LAB DOOR', dest: 'LABORATORY', orientation: 'v', x: 12, z: -16.8, width: 2.4, cost: 1500, open: false },
  { id: 'D6', label: 'CLASSIFIED DOOR', dest: 'SECRET LAB', orientation: 'h', x: 15.2, z: -24, width: 2.4, cost: 2500, open: false },
]

export const WALL_BUYS = [
  { id: 'wb-rifle', weapon: 'rifle', x: 19.35, z: 6.4, orientation: 'v', room: 'armory' },
  { id: 'wb-smg', weapon: 'smg', x: 19.35, z: 4.0, orientation: 'v', room: 'armory' },
  { id: 'wb-shotgun', weapon: 'shotgun', x: 19.35, z: 1.2, orientation: 'v', room: 'armory' },
  { id: 'wb-sniper', weapon: 'sniper', x: 19.35, z: -1.6, orientation: 'v', room: 'armory' },
  { id: 'wb-lmg', weapon: 'lmg', x: 16.0, z: -3.55, orientation: 'h', room: 'armory' },
]

export const MACHINE_DEFS = [
  { id: 'jugg', type: 'perk', perk: 'jugg', x: -7.15, z: 4.6, rot: Math.PI / 2, room: 'storage' },
  { id: 'speed', type: 'perk', perk: 'speed', x: 18.8, z: 7.1, rot: Math.PI, room: 'armory' },
  { id: 'tap', type: 'perk', perk: 'tap', x: -22.6, z: -18.4, rot: Math.PI / 2, room: 'power' },
  { id: 'stam', type: 'perk', perk: 'stam', x: 22.7, z: -10.0, rot: -Math.PI / 2, room: 'lab' },
  { id: 'upgrade', type: 'upgrade', x: 10.2, z: -34.6, rot: 0, room: 'secret' },
]

export const SPAWN_POINTS = [
  { room: 'start', x: 0, z: 11 }, { room: 'start', x: -5, z: 10.5 }, { room: 'start', x: 5, z: 10.5 },
  { room: 'start', x: 0, z: 16.5 },
  { room: 'storage', x: 0, z: 0 }, { room: 'storage', x: -5, z: -1 }, { room: 'storage', x: 5, z: 5 },
  { room: 'armory', x: 16, z: 2 }, { room: 'armory', x: 12, z: 6 },
  { room: 'courtyard', x: -8, z: -20 }, { room: 'courtyard', x: 8, z: -20 }, { room: 'courtyard', x: 0, z: -10 },
  { room: 'courtyard', x: 10, z: -8 }, { room: 'courtyard', x: -10, z: -8 },
  { room: 'power', x: -20, z: -12 }, { room: 'power', x: -16, z: -18 },
  { room: 'lab', x: 20, z: -12 }, { room: 'lab', x: 16, z: -20 },
  { room: 'secret', x: 12, z: -28 }, { room: 'secret', x: 17, z: -33 },
  { room: 'outside', x: 0, z: 22 }, { room: 'outside', x: -2, z: 22.5 }, { room: 'outside', x: 2, z: 22.5 },
]

const wallMat = new THREE.MeshStandardMaterial({ color: 0x3b4238, roughness: 0.92, metalness: 0.06 })
const wallDarkMat = new THREE.MeshStandardMaterial({ color: 0x242a24, roughness: 0.95, metalness: 0.04 })
const trimMat = new THREE.MeshStandardMaterial({ color: 0x161c17, roughness: 0.8, metalness: 0.2 })
const crateMat = new THREE.MeshStandardMaterial({ color: 0x5a4b2e, roughness: 0.9, metalness: 0.05 })
const metalMat = new THREE.MeshStandardMaterial({ color: 0x4b5350, roughness: 0.55, metalness: 0.55 })
const darkMetalMat = new THREE.MeshStandardMaterial({ color: 0x232927, roughness: 0.6, metalness: 0.5 })
const glowGreen = new THREE.MeshBasicMaterial({ color: 0xb7f34a })
const glowRed = new THREE.MeshBasicMaterial({ color: 0xff3b30 })
const glowCyan = new THREE.MeshBasicMaterial({ color: 0x58e6ff })

function makeConcreteTexture(size = 256, tint = '#5a6252') {
  const c = document.createElement('canvas')
  c.width = c.height = size
  const ctx = c.getContext('2d')
  ctx.fillStyle = tint
  ctx.fillRect(0, 0, size, size)
  for (let i = 0; i < size * 8; i++) {
    const v = 20 + Math.random() * 45
    ctx.fillStyle = `rgba(${v},${v + 4},${v - 2},${0.05 + Math.random() * 0.12})`
    ctx.fillRect(Math.random() * size, Math.random() * size, 1 + Math.random() * 3, 1 + Math.random() * 3)
  }
  ctx.strokeStyle = 'rgba(0,0,0,0.22)'
  ctx.lineWidth = 1
  for (let i = 0; i < size; i += size / 4) {
    ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i, size); ctx.stroke()
    ctx.beginPath(); ctx.moveTo(0, i); ctx.lineTo(size, i); ctx.stroke()
  }
  ctx.strokeStyle = 'rgba(255,255,255,0.05)'
  ctx.strokeRect(2, 2, size - 4, size - 4)
  const tex = new THREE.CanvasTexture(c)
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping
  tex.anisotropy = 2
  return tex
}

function makeLabelTexture(text, sub = '', color = '#b7f34a') {
  const c = document.createElement('canvas')
  c.width = 512; c.height = 128
  const ctx = c.getContext('2d')
  ctx.clearRect(0, 0, 512, 128)
  ctx.fillStyle = 'rgba(4,8,6,0.72)'
  ctx.fillRect(0, 0, 512, 128)
  ctx.strokeStyle = color
  ctx.lineWidth = 4
  ctx.strokeRect(2, 2, 508, 124)
  ctx.fillStyle = color
  ctx.font = 'bold 46px "Arial Narrow", sans-serif'
  ctx.textAlign = 'center'
  ctx.fillText(text, 256, sub ? 62 : 80)
  if (sub) {
    ctx.fillStyle = '#cfd9c4'
    ctx.font = '24px "Arial Narrow", sans-serif'
    ctx.fillText(sub, 256, 102)
  }
  const tex = new THREE.CanvasTexture(c)
  tex.anisotropy = 2
  return tex
}

export class GameMap {
  constructor(scene, quality = 'medium') {
    this.scene = scene
    this.quality = quality
    this.walls = []
    this.props = []
    this.doors = []
    this.machines = []
    this.wallBuys = []
    this.lights = []
    this.animated = []
    this.spawnPoints = SPAWN_POINTS.map(s => ({ ...s }))
    this.group = new THREE.Group()
    scene.add(this.group)
    this.nav = new NavGrid({ ...MAP_BOUNDS, cell: 0.5 })
    this.barricade = null
    this.texture = makeConcreteTexture(quality === 'low' ? 128 : 256)
    this._buildFloors()
    this._buildWalls()
    this._buildDoors()
    this._buildBarricade()
    this._buildProps()
    this._buildMachines()
    this._buildWallBuys()
    this._buildOutside()
    this._buildLights()
    this.rebuildDynamicNav()
  }

  _buildFloors() {
    for (const room of Object.values(ROOMS)) {
      const w = room.x2 - room.x1
      const d = room.z2 - room.z1
      const mat = new THREE.MeshStandardMaterial({
        map: this.texture, color: room.color, roughness: 0.96, metalness: 0.02,
      })
      const floor = new THREE.Mesh(new THREE.BoxGeometry(w, 0.2, d), mat)
      floor.position.set((room.x1 + room.x2) / 2, -0.1, (room.z1 + room.z2) / 2)
      floor.receiveShadow = true
      this.group.add(floor)

      const ceil = new THREE.Mesh(new THREE.BoxGeometry(w, 0.12, d), wallDarkMat)
      ceil.position.set((room.x1 + room.x2) / 2, 3.62, (room.z1 + room.z2) / 2)
      this.group.add(ceil)

      // ceiling strip lights
      const strip = new THREE.Mesh(new THREE.BoxGeometry(Math.min(5, w * 0.45), 0.06, 0.18), glowGreen)
      strip.position.set((room.x1 + room.x2) / 2, 3.5, (room.z1 + room.z2) / 2)
      this.group.add(strip)

      const label = new THREE.Mesh(
        new THREE.PlaneGeometry(2.6, 0.65),
        new THREE.MeshBasicMaterial({ map: makeLabelTexture(room.name, 'BLACKSITE-09'), transparent: true, side: THREE.DoubleSide }),
      )
      label.position.set((room.x1 + room.x2) / 2, 2.7, room.z1 + 0.2)
      label.rotation.y = 0
      this.group.add(label)
    }
  }

  _addWallH(z, x1, x2, h = 3.6, mat = wallMat) {
    const w = Math.abs(x2 - x1)
    if (w < 0.01) return
    const cx = (x1 + x2) / 2
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.35), mat)
    mesh.position.set(cx, h / 2, z)
    mesh.castShadow = true
    mesh.receiveShadow = true
    this.group.add(mesh)
    const box = { minX: Math.min(x1, x2), maxX: Math.max(x1, x2), minZ: z - 0.175, maxZ: z + 0.175, h, mesh }
    this.walls.push(box)
    this.nav.blockRect(box.minX - 0.1, box.minZ - 0.1, box.maxX + 0.1, box.maxZ + 0.1)
    return mesh
  }

  _addWallV(x, z1, z2, h = 3.6, mat = wallMat) {
    const d = Math.abs(z2 - z1)
    if (d < 0.01) return
    const cz = (z1 + z2) / 2
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(0.35, h, d), mat)
    mesh.position.set(x, h / 2, cz)
    mesh.castShadow = true
    mesh.receiveShadow = true
    this.group.add(mesh)
    const box = { minX: x - 0.175, maxX: x + 0.175, minZ: Math.min(z1, z2), maxZ: Math.max(z1, z2), h, mesh }
    this.walls.push(box)
    this.nav.blockRect(box.minX - 0.1, box.minZ - 0.1, box.maxX + 0.1, box.maxZ + 0.1)
    return mesh
  }

  _buildWalls() {
    // Reception
    this._addWallH(20, -8, -1.6)
    this._addWallH(20, 1.6, 8)
    this._addWallV(-8, 8, 20)
    this._addWallV(8, 8, 20)
    this._addWallH(8, -8, -1.3)
    this._addWallH(8, 1.3, 8)
    // Storage
    this._addWallV(-8, -4, 8)
    this._addWallV(8, -4, 1.0)
    this._addWallV(8, 3.4, 8)
    this._addWallH(-4, -8, -1.3)
    this._addWallH(-4, 1.3, 8)
    // Armory
    this._addWallV(20, -4, 8)
    this._addWallH(8, 8, 20)
    this._addWallH(-4, 8, 20)
    // Courtyard
    this._addWallV(-12, -24, -16)
    this._addWallV(-12, -13.6, -4)
    this._addWallV(12, -24, -18)
    this._addWallV(12, -15.6, -4)
    this._addWallH(-24, -12, 12)
    // Power room
    this._addWallV(-24, -20, -8)
    this._addWallH(-8, -24, -12)
    this._addWallH(-20, -24, -12)
    // Laboratory
    this._addWallV(24, -24, -8)
    this._addWallH(-8, 12, 24)
    this._addWallH(-24, 12, 14)
    this._addWallH(-24, 16.4, 24)
    // Secret lab
    this._addWallV(8, -36, -24)
    this._addWallV(20, -36, -24)
    this._addWallH(-36, 8, 20)
    this._addWallH(-24, 8, 12)
    this._addWallH(-24, 16.4, 20)

    // Trim strips along key walls
    for (const z of [20, 8, -4, -24, -36]) {
      const x1 = z === 20 ? -8 : z === 8 ? -8 : z === -4 ? -12 : z === -24 ? -12 : 8
      const x2 = z === 20 ? 8 : z === 8 ? 20 : z === -4 ? 12 : z === -24 ? 24 : 20
      const trim = new THREE.Mesh(new THREE.BoxGeometry(x2 - x1, 0.09, 0.05), trimMat)
      trim.position.set((x1 + x2) / 2, 0.45, z - 0.19)
      this.group.add(trim)
    }
  }

  _buildDoors() {
    for (const def of DOOR_DEFS) {
      const door = {
        ...def,
        openAmount: def.open ? 1 : 0,
        targetOpen: def.open ? 1 : 0,
        navRect: null,
        mesh: null,
        panel: null,
      }
      const frameMat = darkMetalMat
      const group = new THREE.Group()
      const horizontal = def.orientation === 'h'
      const w = def.width
      const frameGeo = horizontal
        ? new THREE.BoxGeometry(0.18, 3.3, 0.5)
        : new THREE.BoxGeometry(0.5, 3.3, 0.18)
      for (const s of [-1, 1]) {
        const post = new THREE.Mesh(frameGeo, frameMat)
        if (horizontal) post.position.set(def.x + s * (w / 2 + 0.09), 1.65, def.z)
        else post.position.set(def.x, 1.65, def.z + s * (w / 2 + 0.09))
        group.add(post)
      }
      const top = new THREE.Mesh(
        horizontal ? new THREE.BoxGeometry(w + 0.36, 0.22, 0.5) : new THREE.BoxGeometry(0.5, 0.22, w + 0.36),
        frameMat,
      )
      top.position.set(def.x, 3.25, def.z)
      group.add(top)

      const panel = new THREE.Mesh(
        horizontal ? new THREE.BoxGeometry(w, 3.0, 0.16) : new THREE.BoxGeometry(0.16, 3.0, w),
        new THREE.MeshStandardMaterial({ color: 0x3c4640, roughness: 0.6, metalness: 0.55 }),
      )
      panel.position.set(def.x, 1.5, def.z)
      panel.castShadow = true
      group.add(panel)

      const stripe = new THREE.Mesh(
        horizontal ? new THREE.BoxGeometry(w * 0.84, 0.06, 0.19) : new THREE.BoxGeometry(0.19, 0.06, w * 0.84),
        def.open ? glowGreen : glowRed,
      )
      stripe.position.set(def.x, 2.2, def.z)
      group.add(stripe)

      const label = new THREE.Mesh(
        new THREE.PlaneGeometry(Math.min(1.8, w * 0.9), 0.42),
        new THREE.MeshBasicMaterial({ map: makeLabelTexture(def.label, def.open ? 'OPEN' : `LOCKED — ${def.cost}`, def.open ? '#b7f34a' : '#ff6b5e'), transparent: true, side: THREE.DoubleSide }),
      )
      label.position.set(def.x, 1.15, def.z + (horizontal ? 0.12 : 0))
      if (!horizontal) { label.rotation.y = Math.PI / 2; label.position.set(def.x + 0.12, 1.15, def.z) }
      group.add(label)

      door.group = group
      door.panel = panel
      door.stripe = stripe
      door.labelMesh = label
      if (def.open) {
        panel.position.y = 4.65
        panel.visible = false
      }
      door.navRect = horizontal
        ? { minX: def.x - w / 2, maxX: def.x + w / 2, minZ: def.z - 0.3, maxZ: def.z + 0.3 }
        : { minX: def.x - 0.3, maxX: def.x + 0.3, minZ: def.z - w / 2, maxZ: def.z + w / 2 }
      this.group.add(group)
      this.doors.push(door)
      if (!def.open) {
        // closed doors are solid for the player until purchased
        this.props.push({ ...door.navRect, door })
      }
    }
  }

  _buildBarricade() {
    const barricade = {
      id: 'barricade', label: 'WINDOW BARRICADE',
      x: 0, z: 20, width: 3.2, maxHealth: 100, health: 100,
      navRect: { minX: -1.7, maxX: 1.7, minZ: 19.7, maxZ: 20.3 },
      planks: [], group: null,
    }
    const group = new THREE.Group()
    const frame = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.18, 0.3), darkMetalMat)
    frame.position.set(0, 2.75, 20)
    group.add(frame)
    for (let i = 0; i < 6; i++) {
      const plank = new THREE.Mesh(new THREE.BoxGeometry(3.0, 0.28, 0.14), crateMat)
      plank.position.set((Math.random() - 0.5) * 0.12, 0.45 + i * 0.38, 19.9)
      plank.rotation.z = (Math.random() - 0.5) * 0.06
      plank.castShadow = true
      group.add(plank)
      barricade.planks.push(plank)
    }
    const light = new THREE.PointLight(0xff3b30, 0.7, 6)
    light.position.set(0, 2.4, 19.4)
    group.add(light)
    barricade.group = group
    this.group.add(group)
    this.barricade = barricade
  }

  _addCrate(x, z, w = 1.1, h = 1.1, d = 1.1, y = 0) {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), crateMat)
    mesh.position.set(x, h / 2 + y, z)
    mesh.rotation.y = (Math.random() - 0.5) * 0.15
    mesh.castShadow = true
    mesh.receiveShadow = true
    this.group.add(mesh)
    const box = { minX: x - w / 2 - 0.05, maxX: x + w / 2 + 0.05, minZ: z - d / 2 - 0.05, maxZ: z + d / 2 + 0.05, h, mesh }
    this.props.push(box)
    this.nav.blockRect(box.minX, box.minZ, box.maxX, box.maxZ)
    return mesh
  }

  _buildProps() {
    // Reception cover
    this._addCrate(-5.6, 12.2, 1.2, 0.9, 1.2)
    this._addCrate(-5.6, 12.2, 0.9, 0.7, 0.9, 0.9)
    this._addCrate(5.4, 14.5, 1.0, 1.0, 1.0)
    // Storage shelves / crates
    this._addCrate(-6.3, -1.2, 1.4, 1.6, 0.8)
    this._addCrate(-6.3, 1.0, 1.4, 1.3, 0.8)
    this._addCrate(6.2, -2.4, 1.1, 1.1, 1.1)
    this._addCrate(6.2, -1.0, 1.1, 0.8, 1.1, 1.1)
    // Armory racks
    this._addCrate(11.0, 6.8, 2.2, 1.9, 0.7)
    this._addCrate(15.0, 6.8, 2.2, 1.9, 0.7)
    // Courtyard cover
    this._addCrate(-6.5, -13.5, 1.5, 1.1, 1.5)
    this._addCrate(6.5, -13.5, 1.5, 1.1, 1.5)
    this._addCrate(0, -20.5, 2.2, 1.0, 1.2)
    this._addCrate(-9.5, -19.5, 1.0, 0.8, 1.0)
    // Power room generator
    const gen = new THREE.Mesh(new THREE.BoxGeometry(3.2, 2.0, 2.2), metalMat)
    gen.position.set(-20.5, 1.0, -10.4)
    gen.castShadow = true
    this.group.add(gen)
    const genBox = { minX: -22.1, maxX: -18.9, minZ: -11.5, maxZ: -9.3, h: 2, mesh: gen }
    this.props.push(genBox)
    this.nav.blockRect(genBox.minX, genBox.minZ, genBox.maxX, genBox.maxZ)
    const coil = new THREE.Mesh(new THREE.TorusGeometry(0.5, 0.08, 8, 20), glowCyan)
    coil.position.set(-20.5, 2.4, -10.4)
    coil.rotation.x = Math.PI / 2
    this.group.add(coil)
    this.animated.push({ type: 'spin', mesh: coil, speed: 1.2 })
    // Lab benches
    this._addCrate(15.0, -10.5, 3.0, 0.9, 1.0)
    this._addCrate(21.0, -20.5, 1.2, 1.1, 2.4)
    const tank = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 2.2, 10), new THREE.MeshStandardMaterial({ color: 0x3c5a52, roughness: 0.35, metalness: 0.4, transparent: true, opacity: 0.85 }))
    tank.position.set(14.0, 1.1, -22.0)
    this.group.add(tank)
    this.nav.blockCircle(14.0, -22.0, 0.75)
    // Secret lab central containment ring
    const ring = new THREE.Mesh(new THREE.TorusGeometry(1.6, 0.12, 8, 24), glowRed)
    ring.position.set(14, 1.5, -30)
    ring.rotation.x = Math.PI / 2
    this.group.add(ring)
    this.animated.push({ type: 'spin', mesh: ring, speed: 0.4 })
    this._addCrate(10.5, -30.5, 1.0, 1.2, 1.0)
  }

  _makeMachineMesh(def) {
    const group = new THREE.Group()
    const perk = def.perk ? PERK_DEFS[def.perk] : null
    const color = def.type === 'upgrade' ? 0xffd36b : perk?.id === 'jugg' ? 0xff6b5e : perk?.id === 'speed' ? 0x8ff0b0 : perk?.id === 'tap' ? 0xffd36b : 0x6bd6ff
    const body = new THREE.Mesh(new THREE.BoxGeometry(1.35, 2.15, 0.75), new THREE.MeshStandardMaterial({ color: 0x2c3430, roughness: 0.6, metalness: 0.4 }))
    body.position.y = 1.08
    body.castShadow = true
    group.add(body)
    const panel = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 0.72), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.82 }))
    panel.position.set(0, 1.5, 0.39)
    group.add(panel)
    const label = new THREE.Mesh(
      new THREE.PlaneGeometry(1.2, 0.3),
      new THREE.MeshBasicMaterial({ map: makeLabelTexture(def.type === 'upgrade' ? 'PACK-A-PUNCH' : perk?.name || 'MACHINE', def.type === 'upgrade' ? '5000' : `${perk?.price}`, `#${color.toString(16).padStart(6, '0')}`), transparent: true }),
    )
    label.position.set(0, 2.35, 0.39)
    group.add(label)
    const glow = new THREE.PointLight(color, 0.65, 4.5)
    glow.position.set(0, 1.5, 0.9)
    group.add(glow)
    group.position.set(def.x, 0, def.z)
    group.rotation.y = def.rot
    this.group.add(group)
    return group
  }

  _buildMachines() {
    for (const def of MACHINE_DEFS) {
      const mesh = this._makeMachineMesh(def)
      const machine = {
        ...def, mesh,
        interaction: { x: def.x + Math.sin(def.rot) * 1.2, z: def.z + Math.cos(def.rot) * 1.2 },
      }
      const w = def.rot % Math.PI === 0 ? 1.35 : 0.75
      const d = def.rot % Math.PI === 0 ? 0.75 : 1.35
      this.props.push({ minX: def.x - w / 2, maxX: def.x + w / 2, minZ: def.z - d / 2, maxZ: def.z + d / 2, h: 2.15, mesh })
      this.nav.blockRect(def.x - w / 2, def.z - d / 2, def.x + w / 2, def.z + d / 2)
      this.machines.push(machine)
    }
  }

  _buildWallBuys() {
    for (const def of WALL_BUYS) {
      const group = new THREE.Group()
      const weaponName = def.weapon.toUpperCase()
      const panel = new THREE.Mesh(new THREE.BoxGeometry(1.5, 1.15, 0.08), new THREE.MeshStandardMaterial({ color: 0x1b2320, roughness: 0.7, metalness: 0.3 }))
      group.add(panel)
      const label = new THREE.Mesh(
        new THREE.PlaneGeometry(1.35, 0.95),
        new THREE.MeshBasicMaterial({ map: makeLabelTexture(weaponName, 'BUY WEAPON / AMMO', '#ffd36b'), transparent: true }),
      )
      label.position.z = 0.06
      group.add(label)
      const bar = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.05, 0.05), glowGreen)
      bar.position.set(0, 0.62, 0.07)
      group.add(bar)
      group.position.set(def.x, 1.55, def.z)
      if (def.orientation === 'v') group.rotation.y = -Math.PI / 2
      this.group.add(group)
      this.wallBuys.push({ ...def, group, interaction: { x: def.x - (def.orientation === 'v' ? 1.1 : 0), z: def.z + (def.orientation === 'v' ? 0 : 1.1) } })
    }
  }

  _buildOutside() {
    const floor = new THREE.Mesh(new THREE.BoxGeometry(7, 0.2, 3.2), new THREE.MeshStandardMaterial({ color: 0x1a211b, roughness: 1 }))
    floor.position.set(0, -0.1, 21.6)
    this.group.add(floor)
    const fence = new THREE.Mesh(new THREE.BoxGeometry(7, 1.4, 0.12), darkMetalMat)
    fence.position.set(0, 0.7, 23.2)
    this.group.add(fence)
    this.nav.blockRect(-3.6, 23.0, 3.6, 23.4)
    const haze = new THREE.PointLight(0xff3b30, 0.5, 8)
    haze.position.set(0, 2.5, 22.4)
    this.group.add(haze)
    this.lights.push(haze)
  }

  _buildLights() {
    const hemi = new THREE.HemisphereLight(0x9fb08f, 0x121811, 1.15)
    this.scene.add(hemi)
    const key = new THREE.DirectionalLight(0xd9ffb0, 0.55)
    key.position.set(-12, 18, 10)
    this.scene.add(key)
    this.keyLight = key
    const positions = [
      [0, 16, 0xb7f34a], [0, 0, 0xd9a441], [14, 2, 0x58e6ff],
      [0, -14, 0x9fd44a], [-18, -14, 0xffb23e], [18, -16, 0x58e6ff],
      [14, -30, 0xff3b30],
    ]
    for (const [x, z, color] of positions) {
      const light = new THREE.PointLight(color, 0.9, 13, 1.8)
      light.position.set(x, 3.1, z)
      this.scene.add(light)
      this.lights.push(light)
    }
  }

  rebuildDynamicNav() {
    this.nav.clearDynamic()
    for (const door of this.doors) {
      if (!door.open) {
        const r = door.navRect
        this.nav.blockRect(r.minX, r.minZ, r.maxX, r.maxZ, 'dynamic')
      }
    }
    if (this.barricade && this.barricade.health > 0) {
      const r = this.barricade.navRect
      this.nav.blockRect(r.minX, r.minZ, r.maxX, r.maxZ, 'dynamic')
    }
  }

  openDoor(door, immediate = false) {
    if (!door || door.open) return false
    door.open = true
    door.targetOpen = 1
    door.stripe.material = glowGreen
    door.labelMesh.material.map = makeLabelTexture(door.label, 'OPEN', '#b7f34a')
    door.labelMesh.material.needsUpdate = true
    if (immediate) door.openAmount = 1
    this.rebuildDynamicNav()
    return true
  }

  damageBarricade(amount) {
    const b = this.barricade
    if (!b) return
    b.health = Math.max(0, b.health - Math.max(0, amount))
    this._updateBarricadeVisual()
    if (b.health <= 0) this.rebuildDynamicNav()
  }

  repairBarricade(amount) {
    const b = this.barricade
    if (!b) return
    b.health = Math.min(b.maxHealth, b.health + Math.max(0, amount))
    this._updateBarricadeVisual()
    this.rebuildDynamicNav()
  }

  _updateBarricadeVisual() {
    const b = this.barricade
    if (!b) return
    const count = Math.ceil((b.health / b.maxHealth) * b.planks.length)
    b.planks.forEach((p, i) => { p.visible = i < count })
  }

  update(dt, time) {
    for (const door of this.doors) {
      const target = door.open ? 1 : 0
      if (door.openAmount !== target) {
        door.openAmount += Math.sign(target - door.openAmount) * Math.min(Math.abs(target - door.openAmount), dt * 2.6)
        door.panel.position.y = 1.5 + door.openAmount * 3.15
        door.panel.visible = door.openAmount < 0.98
      }
    }
    for (const a of this.animated) {
      if (a.type === 'spin') a.mesh.rotation.z += dt * a.speed
    }
    // emergency light pulse
    if (this.barricade) {
      const l = this.barricade.group.children.find(c => c.isPointLight)
      if (l) l.intensity = 0.45 + Math.sin(time * 3.4) * 0.25
    }
  }

  /** Resolve a circle against all solid map boxes. Returns corrected position. */
  collideCircle(x, z, radius) {
    let px = x, pz = z, hit = false
    const boxes = this.solidBoxes()
    for (let pass = 0; pass < 2; pass++) {
      for (const b of boxes) {
        const minX = b.minX - radius, maxX = b.maxX + radius
        const minZ = b.minZ - radius, maxZ = b.maxZ + radius
        if (px <= minX || px >= maxX || pz <= minZ || pz >= maxZ) continue
        hit = true
        const cx = Math.max(b.minX, Math.min(px, b.maxX))
        const cz = Math.max(b.minZ, Math.min(pz, b.maxZ))
        const dx = px - cx, dz = pz - cz
        const d2 = dx * dx + dz * dz
        if (d2 > 0.000001) {
          const d = Math.sqrt(d2)
          px = cx + (dx / d) * radius
          pz = cz + (dz / d) * radius
        } else {
          // center inside box: push out along the smallest overlap
          const left = px - b.minX, right = b.maxX - px
          const up = pz - b.minZ, down = b.maxZ - pz
          const m = Math.min(left, right, up, down)
          if (m === left) px = b.minX - radius
          else if (m === right) px = b.maxX + radius
          else if (m === up) pz = b.minZ - radius
          else pz = b.maxZ + radius
        }
      }
    }
    return { x: px, z: pz, hit }
  }

  solidBoxes() {
    const out = this.walls.slice()
    for (const p of this.props) if (!p.door || !p.door.open) out.push(p)
    if (this.barricade && this.barricade.health > 0) {
      out.push({ ...this.barricade.navRect })
    }
    return out
  }

  isBlocked(x, z, radius = 0.35) {
    const boxes = this.solidBoxes()
    for (const b of boxes) {
      const cx = Math.max(b.minX, Math.min(x, b.maxX))
      const cz = Math.max(b.minZ, Math.min(z, b.maxZ))
      const dx = x - cx, dz = z - cz
      if (dx * dx + dz * dz < radius * radius) return true
    }
    return false
  }

  getInteractable(player) {
    const px = player.position.x, pz = player.position.z
    const candidates = []
    for (const door of this.doors) {
      if (door.open) continue
      const d = Math.hypot(px - door.x, pz - door.z)
      if (d < 3.2) candidates.push({
        type: 'door', target: door, dist: d,
        label: `OPEN ${door.dest}`, cost: door.cost,
        position: { x: door.x, z: door.z },
      })
    }
    for (const wb of this.wallBuys) {
      const d = Math.hypot(px - wb.x, pz - wb.z)
      if (d < 3.0) candidates.push({
        type: 'wallbuy', target: wb, dist: d,
        label: `BUY ${wb.weapon.toUpperCase()} / AMMO`, cost: 0,
        position: { x: wb.x, z: wb.z },
      })
    }
    for (const m of this.machines) {
      const d = Math.hypot(px - m.interaction.x, pz - m.interaction.z)
      if (d < 2.8) candidates.push({
        type: 'machine', target: m, dist: d,
        label: m.type === 'upgrade' ? 'PACK-A-PUNCH' : PERK_DEFS[m.perk]?.name || 'MACHINE',
        cost: m.type === 'upgrade' ? 5000 : PERK_DEFS[m.perk]?.price || 0,
        position: m.interaction,
      })
    }
    if (this.barricade) {
      const b = this.barricade
      const d = Math.hypot(px - b.x, pz - (b.z - 1.3))
      if (d < 3.4 && b.health < b.maxHealth) candidates.push({
        type: 'barricade', target: b, dist: d,
        label: 'REPAIR BARRICADE', cost: 100,
        position: { x: b.x, z: b.z - 1 },
      })
    }
    candidates.sort((a, b) => a.dist - b.dist)
    return candidates[0] || null
  }

  roomAt(x, z) {
    for (const room of Object.values(ROOMS)) {
      if (x >= room.x1 && x <= room.x2 && z >= room.z1 && z <= room.z2) return room
    }
    if (x > -3.5 && x < 3.5 && z > 20 && z < 23) return { id: 'outside', name: 'PERIMETER' }
    return null
  }

  /** Ray vs walls/props/floor for bullet impacts. Returns null when nothing is hit. */
  raycastWorld(origin, dir, maxDist = 120) {
    let best = null
    const boxes = this.solidBoxes()
    for (const b of boxes) {
      const h = b.h || 3.6
      const minX = b.minX, maxX = b.maxX, minZ = b.minZ, maxZ = b.maxZ
      let tmin = 0, tmax = maxDist
      let axis = -1, sign = 1
      const axes = [
        [origin.x, dir.x, minX, maxX],
        [origin.y, dir.y, 0, h],
        [origin.z, dir.z, minZ, maxZ],
      ]
      let hit = true
      for (let a = 0; a < 3; a++) {
        const [o, d, mn, mx] = axes[a]
        if (Math.abs(d) < 1e-7) {
          if (o < mn || o > mx) { hit = false; break }
        } else {
          let t1 = (mn - o) / d, t2 = (mx - o) / d
          let s = -1
          if (t1 > t2) { [t1, t2] = [t2, t1]; s = 1 }
          if (t1 > tmin) { tmin = t1; axis = a; sign = s }
          if (t2 < tmax) tmax = t2
          if (tmin > tmax) { hit = false; break }
        }
      }
      if (!hit || tmin < 0 || tmin > maxDist) continue
      if (!best || tmin < best.distance) {
        best = {
          distance: tmin,
          point: { x: origin.x + dir.x * tmin, y: origin.y + dir.y * tmin, z: origin.z + dir.z * tmin },
          normal: axis === 0 ? { x: sign, y: 0, z: 0 } : axis === 1 ? { x: 0, y: sign, z: 0 } : { x: 0, y: 0, z: sign },
        }
      }
    }
    if (!best && dir.y < -0.001) {
      const t = -origin.y / dir.y
      if (t >= 0 && t <= maxDist) {
        best = {
          distance: t,
          point: { x: origin.x + dir.x * t, y: 0, z: origin.z + dir.z * t },
          normal: { x: 0, y: 1, z: 0 },
        }
      }
    }
    return best
  }

  getSpawnPointsReachable(playerX, playerZ, nav = this.nav) {
    return this.spawnPoints.filter(s => {
      if (!nav.isWorldWalkable(s.x, s.z)) return false
      if (Math.hypot(s.x - playerX, s.z - playerZ) < 7) return false
      return Boolean(nav.findPath(s.x, s.z, playerX, playerZ))
    })
  }

  setQuality(quality) {
    this.quality = quality
    const shadows = quality === 'high'
    this.keyLight.castShadow = shadows
    if (shadows) {
      this.keyLight.shadow.mapSize.set(1024, 1024)
      this.keyLight.shadow.camera.left = -28
      this.keyLight.shadow.camera.right = 28
      this.keyLight.shadow.camera.top = 28
      this.keyLight.shadow.camera.bottom = -28
      this.keyLight.shadow.bias = -0.0005
    }
    for (const light of this.lights) light.castShadow = false
    this.group.traverse(o => { if (o.isMesh) o.castShadow = shadows && o.geometry?.type === 'BoxGeometry' })
  }

  dispose() {
    this.scene.remove(this.group)
    this.group.traverse(o => {
      if (o.geometry) o.geometry.dispose()
      if (o.material) {
        const mats = Array.isArray(o.material) ? o.material : [o.material]
        for (const m of mats) { if (m.map) m.map.dispose(); m.dispose() }
      }
    })
  }
}
