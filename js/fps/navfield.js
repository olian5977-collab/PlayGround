// Grid flow-field navigation. One Dijkstra pass is shared by every zombie,
// which keeps pathfinding cheap even with a full wave on-screen.

class MinHeap {
  constructor(capacity = 1024) {
    this.items = [];
    this.capacity = capacity;
  }
  clear() {
    this.items.length = 0;
  }
  push(node, priority) {
    const items = this.items;
    items.push({ node, priority });
    let i = items.length - 1;
    while (i > 0) {
      const p = (i - 1) >> 1;
      if (items[p].priority <= items[i].priority) break;
      [items[p], items[i]] = [items[i], items[p]];
      i = p;
    }
  }
  pop() {
    const items = this.items;
    if (!items.length) return null;
    const top = items[0];
    const last = items.pop();
    if (items.length) {
      items[0] = last;
      let i = 0;
      for (;;) {
        const l = i * 2 + 1;
        const r = l + 1;
        let smallest = i;
        if (l < items.length && items[l].priority < items[smallest].priority) smallest = l;
        if (r < items.length && items[r].priority < items[smallest].priority) smallest = r;
        if (smallest === i) break;
        [items[smallest], items[i]] = [items[i], items[smallest]];
        i = smallest;
      }
    }
    return top;
  }
}

// Integer costs (10 straight / 14 diagonal) keep Dijkstra exact and fast.
// Floating-point costs cause repeated re-relaxations from float32 rounding.
const DIRS = [
  [1, 0, 10],
  [-1, 0, 10],
  [0, 1, 10],
  [0, -1, 10],
  [1, 1, 14],
  [1, -1, 14],
  [-1, 1, 14],
  [-1, -1, 14],
];

export class NavField {
  constructor(colliders, options = {}) {
    this.cell = options.cell || 1.25;
    this.origin = options.origin ?? -60;
    this.size = options.size || 120;
    this.w = Math.ceil(this.size / this.cell);
    this.h = this.w;
    this.radius = options.radius || 0.48;
    this.blocked = new Uint8Array(this.w * this.h);
    this.dist = new Uint32Array(this.w * this.h);
    this.dirX = new Int8Array(this.w * this.h);
    this.dirZ = new Int8Array(this.w * this.h);
    this.heap = new MinHeap();
    this.targetCell = -1;
    this.lastTarget = { x: 999, z: 999 };
    this._build(colliders);
  }

  _build(colliders) {
    const r = this.radius;
    for (let gz = 0; gz < this.h; gz++) {
      const z = this.origin + (gz + 0.5) * this.cell;
      for (let gx = 0; gx < this.w; gx++) {
        const x = this.origin + (gx + 0.5) * this.cell;
        let blocked = 0;
        if (
          x < this.origin + this.cell * 1.5 ||
          z < this.origin + this.cell * 1.5 ||
          x > this.origin + this.size - this.cell * 1.5 ||
          z > this.origin + this.size - this.cell * 1.5
        ) {
          blocked = 1;
        } else {
          for (const c of colliders) {
            if (
              x > c.minX - r &&
              x < c.maxX + r &&
              z > c.minZ - r &&
              z < c.maxZ + r
            ) {
              blocked = 1;
              break;
            }
          }
        }
        this.blocked[gz * this.w + gx] = blocked;
      }
    }
  }

  cellIndex(x, z) {
    const gx = Math.floor((x - this.origin) / this.cell);
    const gz = Math.floor((z - this.origin) / this.cell);
    if (gx < 0 || gz < 0 || gx >= this.w || gz >= this.h) return -1;
    return gz * this.w + gx;
  }

  isBlockedAt(x, z) {
    const i = this.cellIndex(x, z);
    return i < 0 ? true : this.blocked[i] === 1;
  }

  nearestFree(x, z) {
    let i = this.cellIndex(x, z);
    if (i >= 0 && !this.blocked[i]) return i;
    const gx0 = Math.floor((x - this.origin) / this.cell);
    const gz0 = Math.floor((z - this.origin) / this.cell);
    for (let radius = 1; radius <= 8; radius++) {
      for (let dz = -radius; dz <= radius; dz++) {
        for (let dx = -radius; dx <= radius; dx++) {
          if (Math.max(Math.abs(dx), Math.abs(dz)) !== radius) continue;
          const gx = gx0 + dx;
          const gz = gz0 + dz;
          if (gx < 0 || gz < 0 || gx >= this.w || gz >= this.h) continue;
          const ni = gz * this.w + gx;
          if (!this.blocked[ni]) return ni;
        }
      }
    }
    return -1;
  }

  compute(targetX, targetZ) {
    if (
      Math.abs(targetX - this.lastTarget.x) < this.cell * 0.55 &&
      Math.abs(targetZ - this.lastTarget.z) < this.cell * 0.55 &&
      this.targetCell >= 0
    ) {
      return;
    }
    this.lastTarget.x = targetX;
    this.lastTarget.z = targetZ;

    const target = this.nearestFree(targetX, targetZ);
    if (target < 0) return;
    this.targetCell = target;

    this.dist.fill(0xffffffff);
    this.dirX.fill(0);
    this.dirZ.fill(0);
    this.heap.clear();
    this.dist[target] = 0;
    this.heap.push(target, 0);

    while (this.heap.items.length) {
      const top = this.heap.pop();
      const current = top.node;
      const currentDist = top.priority;
      if (currentDist > this.dist[current]) continue;
      const cx = current % this.w;
      const cz = (current / this.w) | 0;

      for (const [dx, dz, cost] of DIRS) {
        const nx = cx + dx;
        const nz = cz + dz;
        if (nx < 0 || nz < 0 || nx >= this.w || nz >= this.h) continue;
        const ni = nz * this.w + nx;
        if (this.blocked[ni]) continue;
        if (dx !== 0 && dz !== 0) {
          if (this.blocked[cz * this.w + nx] || this.blocked[nz * this.w + cx]) continue;
        }
        const nd = currentDist + cost;
        if (nd < this.dist[ni]) {
          this.dist[ni] = nd;
          // Point from the neighbour back toward the target cell.
          this.dirX[ni] = Math.sign(cx - nx);
          this.dirZ[ni] = Math.sign(cz - nz);
          this.heap.push(ni, nd);
        }
      }
    }
  }

  getDirection(x, z) {
    const i = this.cellIndex(x, z);
    if (i < 0 || this.blocked[i]) return null;
    const dx = this.dirX[i];
    const dz = this.dirZ[i];
    if (!dx && !dz) return null;
    const len = Math.hypot(dx, dz) || 1;
    return { x: dx / len, z: dz / len };
  }

  // Line-of-sight across the navigation grid, used for zombie target selection.
  hasLOS(x1, z1, x2, z2) {
    const dx = x2 - x1;
    const dz = z2 - z1;
    const dist = Math.hypot(dx, dz);
    if (dist < 0.001) return true;
    const steps = Math.ceil(dist / (this.cell * 0.42));
    for (let i = 1; i <= steps; i++) {
      const t = i / steps;
      if (this.isBlockedAt(x1 + dx * t, z1 + dz * t)) return false;
    }
    return true;
  }
}
