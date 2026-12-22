import * as THREE from '../vendor/three.module.min.js';

const GEO = {
  torso: new THREE.BoxGeometry(0.58, 0.72, 0.32),
  hips: new THREE.BoxGeometry(0.5, 0.24, 0.3),
  head: new THREE.BoxGeometry(0.32, 0.34, 0.3),
  jaw: new THREE.BoxGeometry(0.24, 0.09, 0.22),
  eye: new THREE.SphereGeometry(0.048, 6, 5),
  arm: new THREE.BoxGeometry(0.16, 0.64, 0.17),
  hand: new THREE.BoxGeometry(0.18, 0.16, 0.2),
  leg: new THREE.BoxGeometry(0.19, 0.74, 0.21),
  foot: new THREE.BoxGeometry(0.2, 0.12, 0.32),
  plate: new THREE.BoxGeometry(0.3, 0.14, 0.34),
  spike: new THREE.ConeGeometry(0.07, 0.3, 5)
};

const PALETTES = {
  walker: {
    skin: new THREE.MeshLambertMaterial({ color: 0x74836a }),
    shirt: new THREE.MeshLambertMaterial({ color: 0x3c4048 }),
    pants: new THREE.MeshLambertMaterial({ color: 0x262b33 }),
    blood: new THREE.MeshLambertMaterial({ color: 0x5d1616 }),
    eye: new THREE.MeshBasicMaterial({ color: 0xffd24a, toneMapped: false })
  },
  runner: {
    skin: new THREE.MeshLambertMaterial({ color: 0x8a8f7a }),
    shirt: new THREE.MeshLambertMaterial({ color: 0x5a2e2c }),
    pants: new THREE.MeshLambertMaterial({ color: 0x2b2a2e }),
    blood: new THREE.MeshLambertMaterial({ color: 0x6f1a1a }),
    eye: new THREE.MeshBasicMaterial({ color: 0xff8a2a, toneMapped: false })
  },
  boss: {
    skin: new THREE.MeshLambertMaterial({ color: 0x56604f }),
    shirt: new THREE.MeshLambertMaterial({ color: 0x2a2d30 }),
    pants: new THREE.MeshLambertMaterial({ color: 0x1b1d20 }),
    blood: new THREE.MeshLambertMaterial({ color: 0x741515 }),
    eye: new THREE.MeshBasicMaterial({ color: 0xff2a1e, toneMapped: false }),
    metal: new THREE.MeshLambertMaterial({ color: 0x4a4f55 })
  }
};

function part(parent, geo, mat, x, y, z) {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z);
  m.castShadow = true;
  parent.add(m);
  return m;
}

function buildModel(type) {
  const P = PALETTES[type] || PALETTES.walker;
  const g = new THREE.Group();
  const body = new THREE.Group();
  g.add(body);

  part(body, GEO.hips, P.pants, 0, 0.82, 0);
  const torso = part(body, GEO.torso, P.shirt, 0, 1.24, 0);
  torso.rotation.x = 0.12;
  // torn shirt / blood stain
  part(body, GEO.torso, P.blood, 0.12, 1.18, -0.17).scale.set(0.42, 0.5, 0.08);
  part(body, GEO.head, P.skin, 0, 1.76, -0.04);
  part(body, GEO.jaw, P.skin, 0, 1.58, -0.15);
  part(body, GEO.jaw, P.blood, 0, 1.615, -0.17).scale.set(0.8, 0.5, 0.7);
  part(body, GEO.eye, P.eye, -0.085, 1.8, -0.185);
  part(body, GEO.eye, P.eye, 0.085, 1.8, -0.185);

  const arms = [];
  for (const s of [-1, 1]) {
    const pivot = new THREE.Group();
    pivot.position.set(s * 0.39, 1.47, 0);
    pivot.rotation.x = 1.25;
    body.add(pivot);
    part(pivot, GEO.arm, P.shirt, 0, -0.26, 0);
    part(pivot, GEO.arm, P.skin, 0, -0.68, 0).scale.set(0.9, 0.45, 0.9);
    part(pivot, GEO.hand, P.skin, 0, -0.86, 0);
    arms.push(pivot);
  }
  const legs = [];
  for (const s of [-1, 1]) {
    const pivot = new THREE.Group();
    pivot.position.set(s * 0.16, 0.8, 0);
    g.add(pivot);
    part(pivot, GEO.leg, P.pants, 0, -0.37, 0);
    part(pivot, GEO.foot, P.skin, 0, -0.74, -0.05);
    legs.push(pivot);
  }

  if (type === 'runner') {
    torso.scale.set(0.9, 0.95, 0.9);
    part(body, GEO.head, P.blood, 0.06, 1.86, -0.1).scale.set(0.5, 0.35, 0.6);
  }
  if (type === 'boss') {
    // riot gear & spikes
    part(body, GEO.plate, P.metal, -0.42, 1.56, 0);
    part(body, GEO.plate, P.metal, 0.42, 1.56, 0);
    part(body, GEO.plate, P.metal, 0, 1.3, -0.18).scale.set(1.05, 1.4, 0.5);
    part(body, GEO.plate, P.metal, 0, 1.95, -0.02).scale.set(1.15, 0.7, 1.15);
    const sp1 = part(body, GEO.spike, P.metal, -0.46, 1.78, 0); sp1.rotation.z = 0.5;
    const sp2 = part(body, GEO.spike, P.metal, 0.46, 1.78, 0); sp2.rotation.z = -0.5;
    part(body, GEO.jaw, P.metal, 0, 1.55, -0.17).scale.set(0.9, 0.7, 0.5);
  }

  g.userData = { body, torso, head: null, arms, legs, type };
  return g;
}

export class ZombieManager {
  constructor(game) {
    this.game = game;
    this.zombies = [];
    this.nextId = 1;
    this.collisionChecks = 0;
    this._cellSize = 1.6;
    this._grid = new Map();
    this.pathBudget = 4;
    this._nearScratch = [];
    this._tmpColliders = [];
  }

  reset() {
    for (const z of this.zombies) if (z.group) this.game.scene.remove(z.group);
    this.zombies.length = 0;
    this.nextId = 1;
    this._grid.clear();
  }

  alive() { return this.zombies.filter(z => !z.dead); }
  count() { let n = 0; for (const z of this.zombies) if (!z.dead) n++; return n; }
  boss() { return this.zombies.find(z => !z.dead && z.type === 'boss') || null; }

  spawn({ type = 'walker', barrier, round = 1, bossTier = 1 }) {
    const world = this.game.world;
    const rnd = (a, b) => a + Math.random() * (b - a);
    const tangent = new THREE.Vector3(-barrier.out.z, 0, barrier.out.x);
    // outside spawn position
    let sx = barrier.outsidePos.x + barrier.out.x * rnd(0.4, 1.6) + tangent.x * rnd(-1.8, 1.8);
    let sz = barrier.outsidePos.z + barrier.out.z * rnd(0.4, 1.6) + tangent.z * rnd(-1.8, 1.8);

    const hpMul = type === 'runner' ? 0.8 : 1;
    let hp, speed, damage, scale, radius;
    if (type === 'boss') {
      hp = 1100 + (bossTier - 1) * 550;
      speed = 1.25 + Math.min(0.45, round * 0.015);
      damage = 68 + bossTier * 6;
      scale = 1.48;
      radius = 0.62;
    } else {
      hp = (90 + (round - 1) * 50) * hpMul;
      if (type === 'runner') {
        speed = 2.0 + Math.min(1.25, round * 0.05) + Math.random() * 0.3;
        damage = Math.min(60, 20 + round * 1.3) + Math.random() * 3;
        scale = 0.94 + Math.random() * 0.06;
        radius = 0.38;
      } else {
        speed = 1.2 + Math.min(1.45, round * 0.055) + Math.random() * 0.28;
        damage = Math.min(70, 24 + round * 1.45) + Math.random() * 4;
        scale = 0.95 + Math.random() * 0.12;
        radius = 0.4;
      }
    }

    // Find a collision-free standing spot on the exterior ledge.
    const spotFree = (x, z) => {
      const fl = world.floorAt(x, z, 0, 0.8);
      if (fl === null) return null;
      if (world.collidesAt(x, z, fl, radius * 0.95, 1.7)) return null;
      return fl;
    };
    let sy = spotFree(sx, sz);
    if (sy === null) {
      for (let i = 0; i < 14; i++) {
        const a = (i / 14) * Math.PI * 2;
        const r = 0.6 + (i % 3) * 0.45;
        const px = barrier.outsidePos.x + Math.cos(a) * r;
        const pz = barrier.outsidePos.z + Math.sin(a) * r;
        const fl = spotFree(px, pz);
        if (fl !== null) { sx = px; sz = pz; sy = fl; break; }
      }
    }
    if (sy === null) sy = 0;

    const group = buildModel(type);
    group.scale.setScalar(scale);
    group.position.set(sx, sy, sz);
    group.traverse(o => { if (o.isMesh) o.frustumCulled = true; });
    this.game.scene.add(group);

    const z = {
      id: this.nextId++, type, group, parts: group.userData,
      x: sx, y: sy, z: sz, yaw: 0, hp, maxHp: hp, speed, damage, scale, radius,
      height: 1.92 * scale,
      state: 'toBarrier', barrier, approachPos: barrier.outsidePos.clone(), exitPos: barrier.insidePos.clone(),
      path: null, pathIdx: 0, repathT: 0, targetNodeId: -1,
      dirX: 0, dirZ: -1, vel: 0, animSpeed: 0,
      flank: Math.random() < 0.5 ? -1 : 1,
      avoidSide: Math.random() < 0.5 ? -1 : 1,
      goalX: sx, goalZ: sz, pathGate: -1,
      attackTimer: 0, attackDone: false, attackHit: false,
      barrierTimer: 0.25, walkPhase: Math.random() * 6.28, hitFlash: 0, dead: false, deadT: 0,
      groanT: 1.5 + Math.random() * 4,
      stuckT: 0, stuckCount: 0, lastX: sx, lastZ: sz,
      recoverT: 0, recoverTarget: null, recoveryFails: 0,
      targetDist: 0, bossTier,
      fallDir: Math.random() > 0.5 ? 1 : -1
    };
    // if the barrier is already broken, walk straight through
    if (barrier.isOpen()) z.state = 'entering';
    this.zombies.push(z);
    return z;
  }

  // ===================== SPATIAL HASH =====================
  _buildGrid() {
    const grid = this._grid;
    grid.clear();
    const cs = this._cellSize;
    for (const z of this.zombies) {
      if (z.dead) continue;
      const key = Math.floor(z.x / cs) + ':' + Math.floor(z.z / cs);
      let list = grid.get(key);
      if (!list) { list = []; grid.set(key, list); }
      list.push(z);
    }
  }

  _neighbors(z) {
    const out = this._nearScratch;
    out.length = 0;
    const cs = this._cellSize;
    const ix = Math.floor(z.x / cs), iz = Math.floor(z.z / cs);
    for (let dx = -1; dx <= 1; dx++) {
      for (let dz = -1; dz <= 1; dz++) {
        const list = this._grid.get((ix + dx) + ':' + (iz + dz));
        if (!list) continue;
        for (const o of list) {
          if (o !== z && !o.dead && Math.abs(o.y - z.y) < 1.2) out.push(o);
        }
      }
    }
    return out;
  }

  update(dt) {
    const game = this.game;
    const arr = this.zombies;
    // remove dead bodies
    for (let i = arr.length - 1; i >= 0; i--) {
      const z = arr[i];
      if (!z.dead) continue;
      z.deadT += dt;
      const t = Math.min(1, z.deadT / 0.55);
      z.group.rotation.x = -z.fallDir * (Math.PI / 2) * (t * t * (3 - 2 * t));
      if (z.deadT > 1.2) z.group.position.y -= dt * 0.75 * z.scale;
      if (z.deadT > 2.4) {
        game.scene.remove(z.group);
        arr.splice(i, 1);
      }
    }

    this._buildGrid();
    this.pathBudget = 4;
    for (const z of arr) {
      if (z.dead) continue;
      this.updateZombie(z, dt);
    }
    this._separate(dt);
    for (const z of arr) {
      if (!z.dead) z.group.position.set(z.x, z.y, z.z);
    }
  }

  // ===================== PER-ZOMBIE UPDATE =====================
  updateZombie(z, dt) {
    const game = this.game, world = game.world, p = game.player;
    const distXZ = Math.hypot(p.x - z.x, p.z - z.z);
    const dy = Math.abs(p.y - z.y);

    // groans
    z.groanT -= dt;
    if (z.groanT <= 0) {
      z.groanT = (z.type === 'boss' ? 2.2 : 3.5) + Math.random() * 4;
      if (distXZ < 26) game.audio.groan();
    }

    this.depenetrate(z);

    let moving = false;
    z.targetDist = 0;

    if (z.recoverT > 0) {
      moving = this.recoveryStep(z, dt);
    } else {
      switch (z.state) {
        case 'toBarrier': {
          const b = z.barrier;
          if (b.isOpen()) { z.state = 'entering'; z.path = null; break; }
          const d = Math.hypot(z.approachPos.x - z.x, z.approachPos.z - z.z);
          z.targetDist = d;
          if (d > 0.55) {
            this.steerTo(z, z.approachPos.x, z.approachPos.z, dt, 1.0);
            moving = true;
          } else {
            z.state = 'attackingBarrier';
            z.barrierTimer = 0.25;
            this.face(z, b.center.x, b.center.z, dt);
          }
          break;
        }
        case 'attackingBarrier': {
          const b = z.barrier;
          this.face(z, b.center.x, b.center.z, dt);
          z.vel *= Math.max(0, 1 - dt * 8);
          if (b.isOpen()) { z.state = 'entering'; z.path = null; break; }
          z.barrierTimer -= dt;
          if (z.barrierTimer <= 0) {
            z.barrierTimer = 0.72 + Math.random() * 0.2;
            z.attackTimer = 0.34;
            if (world.barrierDamage(b, 1)) {
              game.onBarrierHit(b, z);
              if (b.planks <= 0) {
                game.onBarrierBroken(b);
                z.state = 'entering';
                z.path = null;
              }
            }
          }
          break;
        }
        case 'entering': {
          const d = Math.hypot(z.exitPos.x - z.x, z.exitPos.z - z.z);
          z.targetDist = d;
          if (d > 0.5) {
            this.steerTo(z, z.exitPos.x, z.exitPos.z, dt, 1.05);
            moving = true;
          } else {
            z.state = 'chase';
            z.path = null;
            z.repathT = 0;
          }
          break;
        }
        case 'chase': {
          z.targetDist = distXZ;
          if (distXZ < 1.55 && dy < 1.5) {
            z.state = 'attack';
            z.attackTimer = 0; z.attackHit = false;
            z.vel *= 0.4;
            break;
          }
          const tried = this.updateChasePath(z, p, dt);
          let pathMoved = false;
          if (z.path && z.pathIdx < z.path.length) {
            pathMoved = this.followPath(z, dt);
          }
          if (pathMoved) {
            moving = true;
            break;
          }
          const canSee = world.nav.walkClear(z.x, z.z, z.y, p.x, p.z, p.y, Math.max(0.3, z.radius * 0.8));
          if (canSee) {
            let tx = p.x, tz = p.z;
            // Spread out: approach from slightly different angles in open areas.
            if (distXZ > 2.2 && distXZ < 9.5) {
              const ang = Math.atan2(p.z - z.z, p.x - z.x) + z.flank * 0.55;
              const off = Math.min(1.15, (distXZ - 2.2) * 0.18);
              const fx = p.x + Math.cos(ang) * off;
              const fz = p.z + Math.sin(ang) * off;
              if (world.nav.walkClear(z.x, z.z, z.y, fx, fz, p.y, Math.max(0.3, z.radius * 0.8))) {
                tx = fx; tz = fz;
              }
            }
            this.steerTo(z, tx, tz, dt, 1.0);
            moving = true;
          } else if (tried && (!z.path || z.pathIdx >= z.path.length)) {
            // Path finished or needs a new search, but this frame's path budget
            // went to other zombies: wait for the next tick instead of falling
            // back to a barricade or walking blindly at the player.
            z.repathT = Math.min(z.repathT, 0.02);
            z.vel *= Math.max(0, 1 - dt * 8);
          } else if (!z.path) {
            if (!this.tryFallbackBarrier(z, p)) {
              this.steerTo(z, p.x, p.z, dt, 0.85);
              moving = true;
            }
          }
          break;
        }
        case 'attack': {
          z.targetDist = distXZ;
          z.vel *= Math.max(0, 1 - dt * 9);
          this.face(z, p.x, p.z, dt, 12);
          if (distXZ > 2.35 || dy > 1.7) {
            z.state = 'chase'; z.path = null; z.repathT = 0;
            break;
          }
          z.attackTimer += dt;
          if (!z.attackHit && z.attackTimer >= 0.46) {
            z.attackHit = true;
            if (distXZ < 2.15 && dy < 1.75) {
              game.damagePlayer(z.damage, z);
              if (z.type === 'boss') game.shakeCamera(0.35);
            }
          }
          if (z.attackTimer >= 1.08) {
            z.attackTimer = 0; z.attackHit = false;
          }
          break;
        }
      }
    }

    // Keep feet on the surface (ramps included) and update the model.
    this.setYFromFloor(z, dt);
    z.group.position.set(z.x, z.y, z.z);
    if (z.recoverT <= 0) this.trackStuck(z, dt);
    this.animate(z, dt, moving);
  }

  // ===================== PATHING =====================
  updateChasePath(z, p, dt) {
    z.repathT -= dt;
    const world = this.game.world;
    const gateV = world.gateVersion || 0;
    const goalMoved = Math.hypot(p.x - z.goalX, p.z - z.goalZ);
    const pathDone = z.path && z.pathIdx >= z.path.length;
    const need = !z.path || pathDone || z.repathT <= 0 || z.pathGate !== gateV || goalMoved > 1.5;
    if (!need || this.pathBudget <= 0) return false;
    this.pathBudget--;
    z.repathT = 0.55 + Math.random() * 0.35;
    z.goalX = p.x; z.goalZ = p.z; z.pathGate = gateV;
    const path = world.nav.findPath(z.x, z.z, z.y, p.x, p.z, p.y);
    if (path && path.length) {
      z.path = path;
      z.pathIdx = 0;
      if (path.length > 1 && Math.hypot(path[0].x - z.x, path[0].z - z.z) < 0.55) z.pathIdx = 1;
      z.stuckCount = 0;
    } else {
      z.path = null;
      this.tryFallbackBarrier(z, p);
    }
    return true;
  }

  followPath(z, dt) {
    const world = this.game.world;
    const path = z.path;
    // Consume reached waypoints.
    while (z.pathIdx < path.length) {
      const n = path[z.pathIdx];
      const d = Math.hypot(n.x - z.x, n.z - z.z);
      if (d < 0.42 && Math.abs(n.y - z.y) < 0.9) z.pathIdx++;
      else break;
    }
    if (z.pathIdx >= path.length) return false;
    const node = path[z.pathIdx];
    const scale = node.layer === 'stair' ? 0.92 : 1.0;
    const moved = this.steerTo(z, node.x, node.z, dt, scale);
    // If the node is blocked and we have not moved, force a repath next tick.
    if (!moved) z.repathT = Math.min(z.repathT, 0.05);
    return moved;
  }

  tryFallbackBarrier(z, p) {
    const best = this.pickFallbackBarrier(z, p);
    if (!best) return false;
    z.barrier = best.b;
    z.approachPos = best.approach.clone();
    z.exitPos = best.exit.clone();
    z.state = 'toBarrier';
    z.barrierTimer = 0.2;
    z.path = null;
    z.repathT = 0;
    return true;
  }

  // ===================== STEERING =====================
  steerTo(z, tx, tz, dt, speedScale = 1) {
    const world = this.game.world;
    let dx = tx - z.x, dz = tz - z.z;
    const d = Math.hypot(dx, dz);
    if (d < 1e-4) {
      z.vel *= Math.max(0, 1 - dt * 7);
      return false;
    }
    dx /= d; dz /= d;

    const av = this.avoidance(z, dx, dz);
    let sx = dx + av.x, sz = dz + av.z;
    const sl = Math.hypot(sx, sz);
    if (sl > 1e-4) { sx /= sl; sz /= sl; } else { sx = dx; sz = dz; }

    // Smooth acceleration / turning instead of snapping the velocity.
    const blend = Math.min(1, dt * 7.5);
    z.dirX += (sx - z.dirX) * blend;
    z.dirZ += (sz - z.dirZ) * blend;
    const dl = Math.hypot(z.dirX, z.dirZ);
    if (dl > 1e-4) { z.dirX /= dl; z.dirZ /= dl; }
    else { z.dirX = dx; z.dirZ = dz; }

    const align = z.dirX * dx + z.dirZ * dz;
    let targetSpeed = z.speed * speedScale;
    if (align < 0.15) targetSpeed *= 0.45;
    else if (align < 0.65) targetSpeed *= 0.78;
    if (d < 0.9) targetSpeed *= Math.max(0.3, d / 0.9);
    if (av.strength > 0.6) targetSpeed *= 0.82;
    z.vel += (targetSpeed - z.vel) * Math.min(1, dt * 7);
    if (z.vel < 0) z.vel = 0;

    const step = z.vel * dt;
    const moved = this.moveWithSlide(z, z.dirX * step, z.dirZ * step);
    if (!moved) z.vel *= 0.35;
    this.faceDir(z, z.dirX, z.dirZ, dt);
    return moved;
  }

  avoidance(z, dx, dz) {
    const world = this.game.world;
    const r = z.radius;
    const reach = r + 0.9;
    const lo = z.y + 0.25, hi = z.y + 1.65;
    const near = world.collidersNear
      ? world.collidersNear(z.x, z.z, reach + 0.5)
      : world.colliders;
    let ax = 0, az = 0, strength = 0;

    for (const c of near) {
      if (c.floor) continue;
      if (c.gate && c.gate.isOpen()) continue;
      if (c.y2 <= lo || c.y1 >= hi) continue;
      const cx = Math.max(c.x1, Math.min(z.x, c.x2));
      const cz = Math.max(c.z1, Math.min(z.z, c.z2));
      let ox = z.x - cx, oz = z.z - cz;
      let dist = Math.hypot(ox, oz);
      if (dist > reach) continue;
      if (dist < 1e-4) {
        // Deep overlap: pick the shortest way out.
        const px1 = z.x - c.x1, px2 = c.x2 - z.x;
        const pz1 = z.z - c.z1, pz2 = c.z2 - z.z;
        const m = Math.min(px1, px2, pz1, pz2);
        if (m === px1) { ox = -1; oz = 0; }
        else if (m === px2) { ox = 1; oz = 0; }
        else if (m === pz1) { ox = 0; oz = -1; }
        else { ox = 0; oz = 1; }
        dist = 0.001;
      } else {
        ox /= dist; oz /= dist;
      }
      const w = 1 - dist / reach;
      const ahead = -(ox * dx + oz * dz);
      const weight = (ahead > 0 ? 1.45 : 0.5) * w;
      ax += ox * weight; az += oz * weight;
      // Tangential component slides around corners instead of pushing straight.
      let tx = -oz, tz = ox;
      if (tx * dx + tz * dz < 0) { tx = -tx; tz = -tz; }
      ax += tx * weight * 0.75;
      az += tz * weight * 0.75;
      strength = Math.max(strength, weight);
    }

    // Forward probe: if the next step is blocked, commit to a side.
    const probe = r + 0.58;
    if (!this.canMoveTo(z, z.x + dx * probe, z.z + dz * probe)) {
      const left = this.canMoveTo(z, z.x - dz * probe, z.z + dx * probe);
      const right = this.canMoveTo(z, z.x + dz * probe, z.z - dx * probe);
      const side = left && !right ? 1 : (right && !left ? -1 : z.avoidSide);
      if (left || right) {
        ax += -dz * side * 1.5;
        az += dx * side * 1.5;
        strength = Math.max(strength, 1.2);
      } else {
        ax -= dx * 0.9;
        az -= dz * 0.9;
        strength = Math.max(strength, 0.8);
      }
    }

    // Keep personal space between zombies.
    for (const o of this._neighbors(z)) {
      const ox = z.x - o.x, oz = z.z - o.z;
      const d = Math.hypot(ox, oz);
      const minD = z.radius + o.radius + 0.5;
      if (d < minD && d > 1e-4) {
        const w = (minD - d) / minD * 0.75;
        ax += (ox / d) * w;
        az += (oz / d) * w;
        strength = Math.max(strength, w);
      }
    }

    const al = Math.hypot(ax, az);
    if (al > 1.65) { ax = ax / al * 1.65; az = az / al * 1.65; }
    return { x: ax, z: az, strength };
  }

  canMoveTo(z, nx, nz) {
    const world = this.game.world;
    const b = world.bounds;
    if (nx < b.xMin + 0.15 || nx > b.xMax - 0.15 || nz < b.zMin + 0.15 || nz > b.zMax - 0.15) return false;
    if (world.collidesAt(nx, nz, z.y, z.radius * 0.88, 1.62)) return false;
    const fl = world.floorAt(nx, nz, z.y, 0.8);
    if (fl === null) return false;
    const dy = fl - z.y;
    if (dy > 0.8 || dy < -1.05) return false; // no falling off decks, no impossible steps
    // Never walk into the space beneath an elevated stair ramp: it is not a
    // route and leaves zombies trapped below the stair chain.
    for (const st of (world.stairs || [])) {
      if (Math.abs(nx - st.x) > 1.5 + z.radius * 0.4) continue;
      if (nz <= st.zTop || nz >= st.zBottom) continue;
      const span = st.zBottom - st.zTop;
      const rampY = (st.yTop ?? world.deckY ?? 3.2) * ((st.zBottom - nz) / span);
      if (rampY > z.y + 0.85) return false;
    }
    return true;
  }

  moveWithSlide(z, dx, dz) {
    if (!dx && !dz) return false;
    if (this._step(z, dx, dz)) return true;
    let moved = false;
    if (Math.abs(dx) > 1e-5 && this._step(z, dx, 0)) moved = true;
    if (Math.abs(dz) > 1e-5 && this._step(z, 0, dz)) moved = true;
    return moved;
  }

  _step(z, dx, dz) {
    const nx = z.x + dx, nz = z.z + dz;
    if (!this.canMoveTo(z, nx, nz)) return false;
    z.x = nx; z.z = nz;
    const fl = this.game.world.floorAt(nx, nz, z.y, 0.85);
    if (fl !== null) {
      const dy = fl - z.y;
      if (Math.abs(dy) < 1.0) z.y += Math.max(-0.3, Math.min(0.3, dy * 0.75));
    }
    return true;
  }

  setYFromFloor(z, dt) {
    const fl = this.game.world.floorAt(z.x, z.z, z.y, 0.9);
    if (fl === null) return;
    const dy = fl - z.y;
    if (dy > -1.0 && dy < 1.0) {
      z.y += Math.max(-0.28, Math.min(0.28, dy * Math.min(1, dt * 14)));
    }
  }

  depenetrate(z) {
    const world = this.game.world;
    if (!world.collidesAt(z.x, z.z, z.y, z.radius * 0.88, 1.62)) return;
    const near = world.collidersNear
      ? world.collidersNear(z.x, z.z, z.radius + 0.6)
      : world.colliders;
    const lo = z.y + 0.25, hi = z.y + 1.65;
    const r = z.radius * 0.88;
    for (const c of near) {
      if (c.floor || (c.gate && c.gate.isOpen())) continue;
      if (c.y2 <= lo || c.y1 >= hi) continue;
      if (!(z.x > c.x1 - r && z.x < c.x2 + r && z.z > c.z1 - r && z.z < c.z2 + r)) continue;
      const px1 = z.x - (c.x1 - r), px2 = (c.x2 + r) - z.x;
      const pz1 = z.z - (c.z1 - r), pz2 = (c.z2 + r) - z.z;
      const options = [
        { d: px1, x: c.x1 - r - 0.012, z: z.z },
        { d: px2, x: c.x2 + r + 0.012, z: z.z },
        { d: pz1, x: z.x, z: c.z1 - r - 0.012 },
        { d: pz2, x: z.x, z: c.z2 + r + 0.012 }
      ].sort((a, b) => a.d - b.d);
      for (const o of options) {
        if (!world.collidesAt(o.x, o.z, z.y, r, 1.62)) {
          z.x = o.x; z.z = o.z;
          return;
        }
      }
    }
  }

  faceDir(z, dx, dz, dt, rate = 10) {
    if (Math.abs(dx) + Math.abs(dz) < 1e-5) return;
    const targetYaw = Math.atan2(-dx, -dz);
    let diff = targetYaw - z.yaw;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    z.yaw += diff * Math.min(1, dt * rate);
    z.group.rotation.y = z.yaw;
  }

  face(z, tx, tz, dt, rate = 9) {
    this.faceDir(z, tx - z.x, tz - z.z, dt, rate);
  }

  // ===================== STUCK DETECTION / RECOVERY =====================
  trackStuck(z, dt) {
    if (z.state !== 'chase' && z.state !== 'toBarrier' && z.state !== 'entering') return;
    z.stuckT += dt;
    if (z.stuckT < 0.6) return;
    const moved = Math.hypot(z.x - z.lastX, z.z - z.lastZ);
    z.lastX = z.x; z.lastZ = z.z; z.stuckT = 0;
    if (z.targetDist > 0.75 && moved < 0.06) {
      z.stuckCount++;
      if (z.stuckCount >= 2) this.startRecovery(z);
    } else if (moved > 0.2) {
      z.stuckCount = Math.max(0, z.stuckCount - 1);
    }
  }

  startRecovery(z) {
    const p = this.game.player;
    const nav = this.game.world.nav;
    z.path = null;
    z.repathT = 0;
    z.stuckCount = 0;
    z.recoveryFails = (z.recoveryFails || 0) + 1;
    if (z.recoveryFails >= 3 && this.safeRelocate(z)) return;
    const pt = nav.nearestFree(z.x, z.z, z.y, { maxDist: 1.9, awayFrom: p, radius: z.radius });
    if (pt) {
      z.recoverTarget = pt;
      z.recoverT = 1.15;
    } else {
      z.avoidSide *= -1;
      z.dirX = 0; z.dirZ = 0;
      z.vel = 0;
    }
  }

  recoveryStep(z, dt) {
    z.recoverT -= dt;
    const t = z.recoverTarget;
    if (!t) { z.recoverT = 0; return false; }
    const d = Math.hypot(t.x - z.x, t.z - z.z);
    if (d < 0.35 || z.recoverT <= 0) {
      z.recoverT = 0;
      z.recoverTarget = null;
      z.path = null;
      z.repathT = 0;
      return false;
    }
    return this.steerTo(z, t.x, t.z, dt, 0.8);
  }

  safeRelocate(z) {
    const p = this.game.player;
    const nav = this.game.world.nav;
    const pt = nav.nearestFree(z.x, z.z, z.y, { maxDist: 1.4, awayFrom: p, radius: z.radius });
    if (!pt) return false;
    const curD = Math.hypot(z.x - p.x, z.z - p.z);
    const newD = Math.hypot(pt.x - p.x, pt.z - p.z);
    if (newD < curD - 0.1 || newD < 4.0) return false;
    if (this.playerCanSee(pt, p)) return false;
    z.x = pt.x; z.z = pt.z; z.y = pt.y;
    z.path = null; z.repathT = 0;
    z.recoverT = 0; z.recoverTarget = null;
    z.recoveryFails = 0;
    z.lastX = z.x; z.lastZ = z.z;
    return true;
  }

  // True when the player has unobstructed line of sight to the point.
  playerCanSee(pt, p) {
    const eye = new THREE.Vector3(p.x, p.y + 1.6, p.z);
    const target = new THREE.Vector3(pt.x, pt.y + 1.0, pt.z);
    const dir = target.clone().sub(eye);
    const dist = dir.length();
    if (dist < 0.2) return true;
    dir.divideScalar(dist);
    const hit = this.game.world.raycast(eye, dir, dist);
    const blocked = hit.collider !== null && hit.dist < dist - 0.15;
    return !blocked;
  }

  // ===================== SEPARATION =====================
  _separate(dt) {
    const arr = this.zombies;
    for (let i = 0; i < arr.length; i++) {
      const a = arr[i];
      if (a.dead) continue;
      const mates = this._neighbors(a);
      for (const b of mates) {
        if (b.id <= a.id || b.dead) continue;
        const dx = b.x - a.x, dz = b.z - a.z;
        const minD = (a.radius + b.radius) * 0.95;
        const d2 = dx * dx + dz * dz;
        if (d2 < minD * minD) {
          if (d2 > 1e-6) {
            const d = Math.sqrt(d2);
            const push = (minD - d) * 0.5;
            const nx = dx / d, nz = dz / d;
            this.moveWithSlide(a, -nx * push, -nz * push);
            this.moveWithSlide(b, nx * push, nz * push);
          } else {
            const ang = a.id * 2.399;
            this.moveWithSlide(a, Math.cos(ang) * 0.05, Math.sin(ang) * 0.05);
            this.moveWithSlide(b, -Math.cos(ang) * 0.05, -Math.sin(ang) * 0.05);
          }
        }
      }
    }
  }

  // ===================== BARRIER FALLBACK =====================
  pickFallbackBarrier(z, p) {
    let best = null, bs = 1e9;
    for (const b of this.game.world.barriers) {
      if (b.isOpen()) continue;
      const dIn = Math.hypot(b.insidePos.x - z.x, b.insidePos.z - z.z);
      const dOut = Math.hypot(b.outsidePos.x - z.x, b.outsidePos.z - z.z);
      const approach = dIn < dOut ? b.insidePos : b.outsidePos;
      const exit = dIn < dOut ? b.outsidePos : b.insidePos;
      const da = Math.min(dIn, dOut);
      const dp = Math.hypot(exit.x - p.x, exit.z - p.z);
      const pa = Math.hypot(approach.x - p.x, approach.z - p.z);
      if (dp > pa - 0.5) continue;
      const s = da + dp * 0.6;
      if (s < bs) { bs = s; best = { b, approach, exit }; }
    }
    return best;
  }

  // ===================== ANIMATION =====================
  animate(z, dt, moving) {
    const parts = z.parts;
    const targetAnim = moving ? Math.max(0.4, z.vel) : 0;
    z.animSpeed += (targetAnim - z.animSpeed) * Math.min(1, dt * 9);
    const speedK = Math.min(1.35, z.animSpeed / 1.4);
    z.walkPhase += dt * (z.animSpeed * 3.6 + (moving ? 1.2 : 0.7));
    const sw = Math.sin(z.walkPhase);
    const amp = moving ? (0.28 + speedK * 0.45) : 0.1;
    for (let i = 0; i < 2; i++) {
      parts.legs[i].rotation.x = sw * (i === 0 ? amp : -amp);
      let armTarget = 1.22 + Math.sin(z.walkPhase + (i === 0 ? Math.PI : 0)) * (moving ? (0.1 + speedK * 0.16) : 0.04);
      if (z.state === 'attack') {
        const t = z.attackTimer;
        if (t < 0.38) armTarget = 2.15 + t * 0.6;
        else if (t < 0.62) armTarget = 0.55;
        else armTarget = 0.55 + (t - 0.62) * 1.6;
      } else if (z.state === 'attackingBarrier') {
        const k = Math.max(0, z.attackTimer);
        armTarget = k > 0 ? (k > 0.2 ? 1.75 : 0.8) : 1.2;
        if (z.attackTimer > 0) z.attackTimer -= dt;
      }
      parts.arms[i].rotation.x += (armTarget - parts.arms[i].rotation.x) * Math.min(1, dt * 14);
      parts.arms[i].rotation.z = (i === 0 ? -0.12 : 0.12);
    }
    if (z.hitFlash > 0) z.hitFlash = Math.max(0, z.hitFlash - dt);
    const b = 1 + z.hitFlash * 0.7;
    z.group.scale.set(z.scale / Math.sqrt(b), z.scale * (0.94 + 0.06 * b), z.scale / Math.sqrt(b));
    parts.body.rotation.z = Math.sin(z.walkPhase * 0.5) * (z.type === 'boss' ? 0.06 : 0.03) + (moving ? sw * 0.012 * speedK : 0);
    parts.body.position.y = moving ? Math.abs(Math.cos(z.walkPhase)) * 0.02 * speedK : 0;
    parts.torso.rotation.x = 0.14 + (z.type === 'runner' ? 0.16 : 0) + speedK * 0.05;
  }

  // returns { killed, head, damage } info for scoring
  damageZombie(z, damage, hitPoint, dir, opts = {}) {
    if (!z || z.dead) return null;
    const head = hitPoint ? (hitPoint.y > z.y + z.height * 0.8) : false;
    let dmg = damage * (head ? (z.type === 'boss' ? 1.5 : 2) : 1);
    if (z.type === 'boss') dmg *= 0.92;
    z.hp -= dmg;
    z.hitFlash = 0.16;
    // small knockback
    if (dir && z.type !== 'boss' && z.state !== 'attackingBarrier' && z.state !== 'toBarrier') {
      const kb = Math.min(0.25, dmg * 0.002);
      this.moveWithSlide(z, dir.x * kb, dir.z * kb);
    }
    const killed = z.hp <= 0;
    if (killed) this.kill(z, head, opts);
    return { killed, head, damage: dmg };
  }

  kill(z, head = false, opts = {}) {
    if (z.dead) return;
    z.dead = true; z.deadT = 0; z.state = 'dead';
    z.hp = 0;
    this.game.onZombieKilled(z, head, opts);
  }
}
