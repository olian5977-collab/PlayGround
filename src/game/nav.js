// Grid navigation with A*, line-of-sight smoothing and dynamic blockers (doors / barricades).

class MinHeap {
  constructor() { this.items = [] }
  get size() { return this.items.length }
  push(node) {
    const a = this.items
    a.push(node)
    let i = a.length - 1
    while (i > 0) {
      const p = (i - 1) >> 1
      if (a[p].f <= a[i].f) break
      ;[a[p], a[i]] = [a[i], a[p]]
      i = p
    }
  }
  pop() {
    const a = this.items
    if (!a.length) return null
    const top = a[0]
    const last = a.pop()
    if (a.length) {
      a[0] = last
      let i = 0
      for (;;) {
        const l = i * 2 + 1, r = l + 1
        let best = i
        if (l < a.length && a[l].f < a[best].f) best = l
        if (r < a.length && a[r].f < a[best].f) best = r
        if (best === i) break
        ;[a[i], a[best]] = [a[best], a[i]]
        i = best
      }
    }
    return top
  }
}

export class NavGrid {
  constructor({ minX, minZ, maxX, maxZ, cell = 0.5 }) {
    this.minX = minX
    this.minZ = minZ
    this.maxX = maxX
    this.maxZ = maxZ
    this.cell = cell
    this.w = Math.ceil((maxX - minX) / cell)
    this.h = Math.ceil((maxZ - minZ) / cell)
    this.blocked = new Uint8Array(this.w * this.h)      // static walls
    this.dynamic = new Uint8Array(this.w * this.h)      // doors / barricades
    this._stamp = 0
    this._g = new Float32Array(this.w * this.h)
    this._f = new Float32Array(this.w * this.h)
    this._came = new Int32Array(this.w * this.h)
    this._seen = new Uint32Array(this.w * this.h)
    this._closed = new Uint32Array(this.w * this.h)
  }

  idx(ix, iz) { return iz * this.w + ix }

  inBounds(ix, iz) { return ix >= 0 && iz >= 0 && ix < this.w && iz < this.h }

  worldToCell(x, z) {
    return {
      ix: Math.max(0, Math.min(this.w - 1, Math.floor((x - this.minX) / this.cell))),
      iz: Math.max(0, Math.min(this.h - 1, Math.floor((z - this.minZ) / this.cell))),
    }
  }

  cellToWorld(ix, iz) {
    return { x: this.minX + (ix + 0.5) * this.cell, z: this.minZ + (iz + 0.5) * this.cell }
  }

  isWalkable(ix, iz) {
    if (!this.inBounds(ix, iz)) return false
    const i = this.idx(ix, iz)
    return this.blocked[i] === 0 && this.dynamic[i] === 0
  }

  isWorldWalkable(x, z) {
    const { ix, iz } = this.worldToCell(x, z)
    return this.isWalkable(ix, iz)
  }

  blockRect(minX, minZ, maxX, maxZ, layer = 'static') {
    const arr = layer === 'dynamic' ? this.dynamic : this.blocked
    const a = this.worldToCell(Math.min(minX, maxX), Math.min(minZ, maxZ))
    const b = this.worldToCell(Math.max(minX, maxX), Math.max(minZ, maxZ))
    for (let z = a.iz; z <= b.iz; z++) {
      for (let x = a.ix; x <= b.ix; x++) {
        if (this.inBounds(x, z)) arr[this.idx(x, z)] = 1
      }
    }
  }

  clearDynamic() { this.dynamic.fill(0) }

  blockCircle(x, z, radius, layer = 'static') {
    this.blockRect(x - radius, z - radius, x + radius, z + radius, layer)
  }

  nearestWalkable(ix, iz, maxRadius = 8) {
    if (this.isWalkable(ix, iz)) return { ix, iz }
    for (let r = 1; r <= maxRadius; r++) {
      for (let dz = -r; dz <= r; dz++) {
        for (let dx = -r; dx <= r; dx++) {
          if (Math.abs(dx) !== r && Math.abs(dz) !== r) continue
          const x = ix + dx, z = iz + dz
          if (this.isWalkable(x, z)) return { ix: x, iz: z }
        }
      }
    }
    return null
  }

  lineOfSight(ax, az, bx, bz) {
    let x0 = ax, z0 = az
    const x1 = bx, z1 = bz
    const dx = Math.abs(x1 - x0), dz = Math.abs(z1 - z0)
    const sx = x0 < x1 ? 1 : -1, sz = z0 < z1 ? 1 : -1
    let err = dx - dz
    let guard = 0
    while (guard++ < 512) {
      if (!this.isWalkable(x0, z0)) return false
      if (x0 === x1 && z0 === z1) return true
      const e2 = 2 * err
      if (e2 > -dz) { err -= dz; x0 += sx }
      if (e2 < dx) { err += dx; z0 += sz }
    }
    return false
  }

  worldLineOfSight(ax, az, bx, bz) {
    const a = this.worldToCell(ax, az)
    const b = this.worldToCell(bx, bz)
    return this.lineOfSight(a.ix, a.iz, b.ix, b.iz)
  }

  findPath(startX, startZ, goalX, goalZ, maxNodes = 20000) {
    const s = this.worldToCell(startX, startZ)
    const g = this.worldToCell(goalX, goalZ)
    const start = this.nearestWalkable(s.ix, s.iz, 6)
    const goal = this.nearestWalkable(g.ix, g.iz, 8)
    if (!start || !goal) return null
    if (start.ix === goal.ix && start.iz === goal.iz) {
      const p = this.cellToWorld(goal.ix, goal.iz)
      return [{ x: goalX, z: goalZ }]
    }
    const stamp = ++this._stamp
    const startI = this.idx(start.ix, start.iz)
    const goalI = this.idx(goal.ix, goal.iz)
    const open = new MinHeap()
    this._g[startI] = 0
    this._f[startI] = this._heuristic(start.ix, start.iz, goal.ix, goal.iz)
    this._came[startI] = -1
    this._seen[startI] = stamp
    open.push({ i: startI, x: start.ix, z: start.iz, f: this._f[startI] })
    const dirs = [
      [1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1],
      [1, 1, 1.41421356], [1, -1, 1.41421356], [-1, 1, 1.41421356], [-1, -1, 1.41421356],
    ]
    let visited = 0
    while (open.size && visited++ < maxNodes) {
      const cur = open.pop()
      if (this._closed[cur.i] === stamp) continue
      this._closed[cur.i] = stamp
      if (cur.i === goalI) return this._reconstruct(cur.i, startI, goal, goalX, goalZ)
      for (const [dx, dz, cost] of dirs) {
        const nx = cur.x + dx, nz = cur.z + dz
        if (!this.isWalkable(nx, nz)) continue
        if (dx !== 0 && dz !== 0) {
          if (!this.isWalkable(cur.x + dx, cur.z) || !this.isWalkable(cur.x, cur.z + dz)) continue
        }
        const ni = this.idx(nx, nz)
        if (this._closed[ni] === stamp) continue
        const tentative = this._g[cur.i] + cost
        if (this._seen[ni] !== stamp || tentative < this._g[ni]) {
          this._seen[ni] = stamp
          this._g[ni] = tentative
          this._f[ni] = tentative + this._heuristic(nx, nz, goal.ix, goal.iz)
          this._came[ni] = cur.i
          open.push({ i: ni, x: nx, z: nz, f: this._f[ni] })
        }
      }
    }
    return null
  }

  _heuristic(ax, az, bx, bz) {
    const dx = Math.abs(ax - bx), dz = Math.abs(az - bz)
    return (dx + dz) + (1.41421356 - 2) * Math.min(dx, dz)
  }

  _reconstruct(endI, startI, goal, goalX, goalZ) {
    const cells = []
    let i = endI
    let guard = 0
    while (i !== -1 && guard++ < 10000) {
      cells.push(i)
      if (i === startI) break
      i = this._came[i]
    }
    cells.reverse()
    // String-pull: skip intermediate points that are in direct line of sight.
    const pts = cells.map(i => this.cellToWorld(i % this.w, Math.floor(i / this.w)))
    const out = []
    let anchor = 0
    for (let k = 1; k < pts.length; k++) {
      const next = pts[k]
      const a = pts[anchor]
      if (!this.worldLineOfSight(a.x, a.z, next.x, next.z)) {
        out.push(pts[k - 1])
        anchor = k - 1
      }
    }
    out.push(pts[pts.length - 1])
    if (out.length) {
      const last = out[out.length - 1]
      if (Math.abs(last.x - goalX) + Math.abs(last.z - goalZ) < 3) {
        out[out.length - 1] = { x: goalX, z: goalZ }
      }
    }
    return out
  }
}
