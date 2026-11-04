import * as THREE from '../../vendor/three.module.js';
import { WAVE } from './config.js';

const CAPACITY = 52;

const SHIRTS = [0x66583f, 0x4f5b47, 0x6b453b, 0x404c53, 0x776848, 0x5a4b3d];
const PANTS = [0x393833, 0x453d31, 0x2d3335, 0x514537];
const SKINS = [0x879478, 0x93927a, 0x7d886b, 0x9a917c];

function rayAABB(ox, oy, oz, dx, dy, dz, minX, minY, minZ, maxX, maxY, maxZ, maxT) {
  let tmin = 0;
  let tmax = maxT;
  if (Math.abs(dx) < 1e-8) {
    if (ox < minX || ox > maxX) return Infinity;
  } else {
    let t1 = (minX - ox) / dx;
    let t2 = (maxX - ox) / dx;
    if (t1 > t2) [t1, t2] = [t2, t1];
    tmin = Math.max(tmin, t1);
    tmax = Math.min(tmax, t2);
    if (tmin > tmax) return Infinity;
  }
  if (Math.abs(dy) < 1e-8) {
    if (oy < minY || oy > maxY) return Infinity;
  } else {
    let t1 = (minY - oy) / dy;
    let t2 = (maxY - oy) / dy;
    if (t1 > t2) [t1, t2] = [t2, t1];
    tmin = Math.max(tmin, t1);
    tmax = Math.min(tmax, t2);
    if (tmin > tmax) return Infinity;
  }
  if (Math.abs(dz) < 1e-8) {
    if (oz < minZ || oz > maxZ) return Infinity;
  } else {
    let t1 = (minZ - oz) / dz;
    let t2 = (maxZ - oz) / dz;
    if (t1 > t2) [t1, t2] = [t2, t1];
    tmin = Math.max(tmin, t1);
    tmax = Math.min(tmax, t2);
    if (tmin > tmax) return Infinity;
  }
  return tmin;
}

export class ZombieManager {
  constructor(scene, nav, colliders, audio, particles, spawnPoints) {
    this.scene = scene;
    this.nav = nav;
    this.colliders = colliders;
    this.audio = audio;
    this.particles = particles;
    this.spawnPoints = spawnPoints;
    this.active = [];
    this.freeSlots = [];
    for (let i = CAPACITY - 1; i >= 0; i--) this.freeSlots.push(i);
    this.growlTimer = 1.5;
    this.onPlayerDamage = null;
    this.onKill = null;
    this.onHit = null;
    this._root = new THREE.Object3D();
    this._root.rotation.order = 'YXZ';
    this._part = new THREE.Object3D();
    this._matrix = new THREE.Matrix4();
    this._hidden = new THREE.Matrix4().makeScale(0, 0, 0);
    this._hidden.setPosition(0, -999, 0);
    this._dummy = new THREE.Object3D();
    this._tmp = new THREE.Vector3();

    this._makeInstances();
  }

  _makeInstances() {
    const mat = new THREE.MeshLambertMaterial({ color: 0xffffff, flatShading: true });
    this.bodyMat = mat;
    const mk = (geo, material, castShadow = true) => {
      const mesh = new THREE.InstancedMesh(geo, material, CAPACITY);
      mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      mesh.castShadow = castShadow;
      mesh.receiveShadow = true;
      mesh.frustumCulled = false;
      mesh.count = CAPACITY;
      for (let i = 0; i < CAPACITY; i++) mesh.setMatrixAt(i, this._hidden);
      mesh.instanceMatrix.needsUpdate = true;
      this.scene.add(mesh);
      return mesh;
    };

    const torsoGeo = new THREE.BoxGeometry(0.62, 0.74, 0.34);
    const headGeo = new THREE.BoxGeometry(0.37, 0.4, 0.36);
    const armGeo = new THREE.BoxGeometry(0.16, 0.68, 0.18);
    armGeo.translate(0, -0.34, 0);
    const legGeo = new THREE.BoxGeometry(0.2, 0.8, 0.22);
    legGeo.translate(0, -0.4, 0);
    const eyeGeo = new THREE.BoxGeometry(0.25, 0.05, 0.035);

    this.torso = mk(torsoGeo, mat);
    this.head = mk(headGeo, mat);
    this.armL = mk(armGeo, mat, false);
    this.armR = mk(armGeo, mat, false);
    this.legL = mk(legGeo, mat, true);
    this.legR = mk(legGeo, mat, true);
    this.eyes = mk(
      eyeGeo,
      new THREE.MeshBasicMaterial({ color: 0xff4030, toneMapped: false }),
      false
    );

    this.parts = [this.torso, this.head, this.armL, this.armR, this.legL, this.legR, this.eyes];
    this._colorSet = false;
  }

  _setColor(mesh, index, color) {
    const c = new THREE.Color(color);
    mesh.setColorAt(index, c);
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  }

  clear() {
    for (const z of this.active) this._hideSlot(z.slot);
    this.active.length = 0;
    this.freeSlots = [];
    for (let i = CAPACITY - 1; i >= 0; i--) this.freeSlots.push(i);
  }

  _hideSlot(slot) {
    for (const p of this.parts) {
      p.setMatrixAt(slot, this._hidden);
      p.instanceMatrix.needsUpdate = true;
    }
  }

  get aliveCount() {
    let n = 0;
    for (const z of this.active) if (!z.dead) n++;
    return n;
  }

  get activeCount() {
    return this.active.length;
  }

  _pickSpawn(playerPos) {
    // Spawn from a gate near the player rather than always the far side of the
    // map. Walking 90m before the first contact makes early waves feel empty.
    const scored = this.spawnPoints.map((p) => {
      const dist = Math.hypot(p.x - playerPos.x, p.z - playerPos.z);
      const tooClose = dist < 13;
      const score = tooClose ? -1000 : -Math.abs(dist - 26) + Math.random() * 16;
      return { p, dist, score };
    }).sort((a, b) => b.score - a.score);
    const pool = scored.slice(0, 3);
    const roll = Math.random();
    const best = (roll < 0.55 ? pool[0] : roll < 0.85 ? pool[1] : pool[2] || pool[0]).p;
    // Jitter inside the gate, then resolve to a walkable cell.
    let x = best.x + (Math.random() - 0.5) * 1.2;
    let z = best.z + (Math.random() - 0.5) * 1.2;
    if (this.nav.isBlockedAt(x, z)) {
      const idx = this.nav.nearestFree(x, z);
      if (idx >= 0) {
        const gx = idx % this.nav.w;
        const gz = (idx / this.nav.w) | 0;
        x = this.nav.origin + (gx + 0.5) * this.nav.cell;
        z = this.nav.origin + (gz + 0.5) * this.nav.cell;
      }
    }
    return { x, z, name: best.name };
  }

  spawn(wave, type, playerPos) {
    if (!this.freeSlots.length) return null;
    const slot = this.freeSlots.pop();
    const point = this._pickSpawn(playerPos);
    const brute = type === 'brute';
    const runner = type === 'runner';
    const baseHealth = WAVE.baseHealth + (wave - 1) * WAVE.healthPerWave + Math.pow(wave, 1.22) * 7;
    let health = baseHealth;
    let speed = Math.min(WAVE.maxSpeed, WAVE.baseSpeed + (wave - 1) * WAVE.speedPerWave);
    let damage = WAVE.baseDamage + (wave - 1) * WAVE.damagePerWave;
    let scale = 0.94 + Math.random() * 0.14;
    if (runner) {
      health *= 0.7;
      speed *= 1.42;
      damage *= 0.82;
      scale *= 0.93;
    }
    if (brute) {
      health *= 3.1;
      speed *= 0.66;
      damage *= 2.25;
      scale = 1.34;
    }

    const z = {
      slot,
      pos: new THREE.Vector3(point.x, 0, point.z),
      yaw: Math.atan2(playerPos.x - point.x, playerPos.z - point.z),
      health,
      maxHealth: health,
      speed,
      damage,
      scale,
      type: brute ? 'brute' : runner ? 'runner' : 'normal',
      state: 'spawn',
      spawnT: 0,
      walkT: Math.random() * Math.PI * 2,
      attackCd: 0.4,
      attackAnim: 0,
      deathT: 0,
      dead: false,
      hitFlash: 0,
      lunge: 0,
      stuckT: 0,
      lastX: point.x,
      lastZ: point.z,
      shirt: brute ? 0x5b2a24 : SHIRTS[(Math.random() * SHIRTS.length) | 0],
      pants: brute ? 0x2f2925 : PANTS[(Math.random() * PANTS.length) | 0],
      skin: brute ? 0x8b8a78 : SKINS[(Math.random() * SKINS.length) | 0],
    };
    if (runner) z.shirt = 0x7a5432;

    this._setColor(this.torso, slot, z.shirt);
    this._setColor(this.head, slot, z.skin);
    this._setColor(this.armL, slot, z.shirt);
    this._setColor(this.armR, slot, z.shirt);
    this._setColor(this.legL, slot, z.pants);
    this._setColor(this.legR, slot, z.pants);
    this._setColor(this.eyes, slot, 0xff4030);

    this.active.push(z);
    this.particles.dust(new THREE.Vector3(point.x, 0.25, point.z), null, true);
    this.audio.zombieGrowl(12, 0);
    return z;
  }

  damage(z, amount, headshot, hitPoint, dir) {
    if (!z || z.dead) return { killed: false, headshot: false };
    z.health -= amount;
    z.hitFlash = 0.11;
    this.particles.blood(hitPoint, dir, headshot);
    this.audio.hit(headshot);
    if (z.health <= 0) {
      z.dead = true;
      z.deathT = 0;
      z.state = 'dead';
      this.audio.kill();
      this.particles.blood(
        new THREE.Vector3(z.pos.x, 1.1 * z.scale, z.pos.z),
        null,
        true
      );
      this.onKill?.(z, headshot);
      return { killed: true, headshot };
    }
    this.onHit?.(z, headshot);
    return { killed: false, headshot };
  }

  raycast(origin, dir, maxDist = 120) {
    let best = null;
    for (const z of this.active) {
      if (z.dead) continue;
      if (z.state === 'spawn' && z.spawnT < 0.22) continue;
      const cos = Math.cos(z.yaw);
      const sin = Math.sin(z.yaw);
      const dx = origin.x - z.pos.x;
      const dz = origin.z - z.pos.z;
      const scale = z.scale;
      const ox = (dx * cos - dz * sin) / scale;
      const oz = (dx * sin + dz * cos) / scale;
      const oy = (origin.y - z.pos.y) / scale;
      const ldx = dir.x * cos - dir.z * sin;
      const ldz = dir.x * sin + dir.z * cos;
      const ldy = dir.y;
      const maxT = maxDist / scale;

      const tHead = rayAABB(ox, oy, oz, ldx, ldy, ldz, -0.24, 1.42, -0.23, 0.24, 1.9, 0.23, maxT);
      const tTorso = rayAABB(ox, oy, oz, ldx, ldy, ldz, -0.47, 0.68, -0.27, 0.47, 1.43, 0.27, maxT);
      const tLegs = rayAABB(ox, oy, oz, ldx, ldy, ldz, -0.32, 0, -0.24, 0.32, 0.7, 0.24, maxT);

      let t = Infinity;
      let headshot = false;
      if (tHead < t) {
        t = tHead;
        headshot = true;
      }
      if (tTorso < t) {
        t = tTorso;
        headshot = false;
      }
      if (tLegs < t) {
        t = tLegs;
        headshot = false;
      }
      if (t === Infinity) continue;
      const worldT = t * scale;
      if (!best || worldT < best.t) {
        best = {
          zombie: z,
          t: worldT,
          headshot,
          point: new THREE.Vector3(
            origin.x + dir.x * worldT,
            origin.y + dir.y * worldT,
            origin.z + dir.z * worldT
          ),
        };
      }
    }
    return best;
  }

  _move(z, dx, dz) {
    const radius = 0.36 * z.scale;
    z.pos.x += dx;
    for (const c of this.colliders) {
      if (z.pos.x + radius > c.minX && z.pos.x - radius < c.maxX &&
          z.pos.z + radius > c.minZ && z.pos.z - radius < c.maxZ) {
        if (dx > 0) z.pos.x = c.minX - radius;
        else if (dx < 0) z.pos.x = c.maxX + radius;
      }
    }
    z.pos.z += dz;
    for (const c of this.colliders) {
      if (z.pos.x + radius > c.minX && z.pos.x - radius < c.maxX &&
          z.pos.z + radius > c.minZ && z.pos.z - radius < c.maxZ) {
        if (dz > 0) z.pos.z = c.minZ - radius;
        else if (dz < 0) z.pos.z = c.maxZ + radius;
      }
    }
  }

  update(dt, player) {
    const playerPos = player.position;
    const playerDead = player.dead;

    for (let i = this.active.length - 1; i >= 0; i--) {
      const z = this.active[i];
      z.hitFlash = Math.max(0, z.hitFlash - dt);
      z.attackAnim = Math.max(0, z.attackAnim - dt);
      z.lunge = Math.max(0, z.lunge - dt);

      if (z.dead) {
        z.deathT += dt;
        if (z.deathT > 1.75) {
          this._hideSlot(z.slot);
          this.freeSlots.push(z.slot);
          this.active.splice(i, 1);
          continue;
        }
        this._updatePose(z);
        continue;
      }

      if (z.state === 'spawn') {
        z.spawnT += dt;
        if (z.spawnT >= 0.85) {
          z.state = 'chase';
          z.spawnT = 0.85;
        }
        this._updatePose(z);
        continue;
      }

      z.attackCd = Math.max(0, z.attackCd - dt);
      const dx = playerPos.x - z.pos.x;
      const dz = playerPos.z - z.pos.z;
      const dist = Math.hypot(dx, dz);

      if (!playerDead && dist < 1.55) {
        // Attack
        z.yaw = this._lerpAngle(z.yaw, Math.atan2(dx, dz), 1 - Math.exp(-10 * dt));
        if (z.attackCd <= 0) {
          z.attackCd = 1.05 + Math.random() * 0.35;
          z.attackAnim = 0.32;
          z.lunge = 0.32;
          this.onPlayerDamage?.(z.damage, z);
        }
        // Don't let the model overlap the camera.
        if (dist < 1.1) {
          const push = (1.1 - dist) * 0.8;
          z.pos.x -= (dx / (dist || 1)) * push;
          z.pos.z -= (dz / (dist || 1)) * push;
        }
        this._updatePose(z);
        continue;
      }

      let dirX = 0;
      let dirZ = 0;
      const los = this.nav.hasLOS(z.pos.x, z.pos.z, playerPos.x, playerPos.z);
      if (los && dist < 18) {
        dirX = dx / (dist || 1);
        dirZ = dz / (dist || 1);
      } else {
        const flow = this.nav.getDirection(z.pos.x, z.pos.z);
        if (flow) {
          dirX = flow.x;
          dirZ = flow.z;
        } else {
          dirX = dx / (dist || 1);
          dirZ = dz / (dist || 1);
        }
      }

      // Separation keeps the horde from collapsing into one point.
      let sepX = 0;
      let sepZ = 0;
      for (const other of this.active) {
        if (other === z || other.dead) continue;
        const ox = z.pos.x - other.pos.x;
        const oz = z.pos.z - other.pos.z;
        const d2 = ox * ox + oz * oz;
        if (d2 < 1.15 * 1.15 && d2 > 0.0001) {
          const d = Math.sqrt(d2);
          sepX += (ox / d) * (1.15 - d);
          sepZ += (oz / d) * (1.15 - d);
        }
      }
      dirX += sepX * 1.4;
      dirZ += sepZ * 1.4;
      const dlen = Math.hypot(dirX, dirZ) || 1;
      dirX /= dlen;
      dirZ /= dlen;

      const speed = z.speed * (z.type === 'runner' ? 1 : 1) * (z.attackAnim > 0 ? 0.35 : 1);
      const step = speed * dt;
      const oldX = z.pos.x;
      const oldZ = z.pos.z;
      this._move(z, dirX * step, dirZ * step);
      const moved = Math.hypot(z.pos.x - oldX, z.pos.z - oldZ);
      if (moved < step * 0.12) {
        z.stuckT += dt;
        if (z.stuckT > 1.2) {
          // sidestep around a corner
          this._move(z, -dirZ * step * 2.2, dirX * step * 2.2);
          z.stuckT = 0;
        }
      } else {
        z.stuckT = 0;
      }

      if (dirX || dirZ) {
        z.yaw = this._lerpAngle(z.yaw, Math.atan2(dirX, dirZ), 1 - Math.exp(-8 * dt));
      }
      z.walkT += dt * (4.8 + speed * 1.4);
      this._updatePose(z);
    }

    // Update every instance matrix once per frame.
    for (const mesh of this.parts) mesh.instanceMatrix.needsUpdate = true;

    this.growlTimer -= dt;
    if (this.growlTimer <= 0) {
      this.growlTimer = 1.8 + Math.random() * 3.5;
      if (this.active.length) {
        const z = this.active[(Math.random() * this.active.length) | 0];
        const dx = z.pos.x - playerPos.x;
        const dz = z.pos.z - playerPos.z;
        const dist = Math.hypot(dx, dz);
        if (dist < 34) {
          const pan = Math.max(-1, Math.min(1, (dx * Math.cos(player.yaw) - dz * Math.sin(player.yaw)) / 20));
          this.audio.zombieGrowl(dist, pan);
        }
      }
    }
  }

  _lerpAngle(a, b, t) {
    let d = b - a;
    while (d > Math.PI) d -= Math.PI * 2;
    while (d < -Math.PI) d += Math.PI * 2;
    return a + d * t;
  }

  _setPart(mesh, z, x, y, zPos, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) {
    this._part.position.set(x, y, zPos);
    this._part.rotation.set(rx, ry, rz);
    this._part.scale.set(sx, sy, sz);
    this._part.updateMatrix();
    this._matrix.multiplyMatrices(this._root.matrix, this._part.matrix);
    mesh.setMatrixAt(z.slot, this._matrix);
  }

  _updatePose(z) {
    const scale = z.scale;
    let rise = 0;
    if (z.state === 'spawn') {
      const t = Math.min(1, z.spawnT / 0.85);
      rise = -1.75 * (1 - t) * (1 - t);
    }

    let deathTilt = 0;
    let deathSink = 0;
    let shrink = 1;
    if (z.dead) {
      const t = Math.min(1, z.deathT / 0.62);
      const e = t * t * (3 - 2 * t);
      deathTilt = -e * 1.35;
      deathSink = e * 0.18;
      if (z.deathT > 1.15) shrink = Math.max(0, 1 - (z.deathT - 1.15) / 0.6);
    }

    const bob = z.dead ? 0 : Math.sin(z.walkT * 2) * 0.018;
    this._root.position.set(
      z.pos.x,
      z.pos.y + rise - deathSink + bob,
      z.pos.z
    );
    this._root.rotation.set(deathTilt, z.yaw, z.dead ? Math.sin(z.deathT * 4) * 0.08 : 0);
    this._root.scale.setScalar(scale * shrink);
    this._root.updateMatrix();

    const walk = z.dead ? 0 : Math.sin(z.walkT);
    const walk2 = z.dead ? 0 : Math.cos(z.walkT * 0.5);
    const attack = z.attackAnim > 0 ? Math.sin((z.attackAnim / 0.32) * Math.PI) : 0;
    const hit = z.hitFlash > 0 ? z.hitFlash * 2.4 : 0;

    // torso, head, limbs
    this._setPart(this.torso, z, 0, 1.12, 0, 0.02 + attack * 0.08, 0, hit * 0.1);
    this._setPart(this.head, z, 0, 1.66, 0.02, -0.05 - attack * 0.12, hit * 0.2, hit * 0.16);

    const armBase = -1.02 - attack * 0.65;
    const armSwing = walk * 0.42;
    this._setPart(this.armL, z, -0.4, 1.43, 0, armBase + armSwing, 0.1, -0.12);
    this._setPart(this.armR, z, 0.4, 1.43, 0, armBase - armSwing, -0.1, 0.12);

    const legSwing = walk * 0.62;
    this._setPart(this.legL, z, -0.16, 0.82, 0, legSwing, 0, 0);
    this._setPart(this.legR, z, 0.16, 0.82, 0, -legSwing, 0, 0);

    const eyeZ = 0.19;
    this._setPart(this.eyes, z, 0, 1.7, eyeZ, 0, 0, 0, 1, 1, 1);
  }
}
