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
  }

  reset() {
    for (const z of this.zombies) if (z.group) this.game.scene.remove(z.group);
    this.zombies.length = 0;
    this.nextId = 1;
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
    if (world.collidesAt(sx, sz, 0, radius * 0.8)) { sx = barrier.outsidePos.x; sz = barrier.outsidePos.z; }

    const group = buildModel(type);
    group.scale.setScalar(scale);
    group.position.set(sx, 0, sz);
    group.traverse(o => { if (o.isMesh) o.frustumCulled = true; });
    this.game.scene.add(group);

    const z = {
      id: this.nextId++, type, group, parts: group.userData,
      x: sx, y: 0, z: sz, yaw: 0, hp, maxHp: hp, speed, damage, scale, radius,
      height: 1.92 * scale,
      state: 'toBarrier', barrier, approachPos: barrier.outsidePos.clone(), exitPos: barrier.insidePos.clone(),
      path: null, pathIdx: 0, repathT: 0, targetNodeId: -1,
      attackTimer: 0, attackDone: false, attackHit: false,
      barrierTimer: 0.25, walkPhase: Math.random() * 6.28, hitFlash: 0, dead: false, deadT: 0,
      groanT: 1.5 + Math.random() * 4, stuckT: 0, lastX: sx, lastZ: sz, bossTier,
      fallDir: Math.random() > 0.5 ? 1 : -1
    };
    // if the barrier is already broken, walk straight through
    if (barrier.isOpen()) z.state = 'entering';
    this.zombies.push(z);
    return z;
  }

  update(dt) {
    const game = this.game, world = game.world, p = game.player;
    const arr = this.zombies;
    // update all zombies
    for (let i = arr.length - 1; i >= 0; i--) {
      const z = arr[i];
      if (z.dead) {
        z.deadT += dt;
        const t = Math.min(1, z.deadT / 0.55);
        z.group.rotation.x = -z.fallDir * (Math.PI / 2) * (t * t * (3 - 2 * t));
        if (z.deadT > 1.2) z.group.position.y -= dt * 0.75 * z.scale;
        if (z.deadT > 2.4) {
          game.scene.remove(z.group);
          arr.splice(i, 1);
        }
        continue;
      }
      this.updateZombie(z, dt);
    }
    // separation between zombies
    for (let i = 0; i < arr.length; i++) {
      const a = arr[i];
      if (a.dead) continue;
      for (let j = i + 1; j < arr.length; j++) {
        const b = arr[j];
        if (b.dead) continue;
        const dx = b.x - a.x, dz = b.z - a.z;
        const minD = (a.radius + b.radius) * 0.92;
        const d2 = dx * dx + dz * dz;
        if (d2 < minD * minD && d2 > 1e-5) {
          const d = Math.sqrt(d2);
          const push = (minD - d) * 0.5;
          const nx = dx / d, nz = dz / d;
          this.tryMove(a, -nx * push, -nz * push);
          this.tryMove(b, nx * push, nz * push);
        }
      }
    }
  }

  tryMove(z, dx, dz) {
    if (!dx && !dz) return;
    const world = this.game.world;
    const nx = z.x + dx, nz = z.z + dz;
    if (!world.collidesAt(nx, nz, z.y, z.radius * 0.72, 1.7)) {
      const fl = world.floorAt(nx, nz, z.y, 0.65);
      if (fl !== null && Math.abs(fl - z.y) < 0.7) { z.x = nx; z.z = nz; }
    }
  }

  moveToward(z, tx, tz, speed, dt, faceTarget = null) {
    const dx = tx - z.x, dz = tz - z.z;
    const d = Math.hypot(dx, dz);
    if (d < 1e-4) return 0;
    const step = Math.min(d, speed * dt);
    this.tryMove(z, (dx / d) * step, (dz / d) * step);
    if (faceTarget) this.face(z, faceTarget.x, faceTarget.z, dt);
    else this.face(z, tx, tz, dt);
    return d;
  }

  face(z, tx, tz, dt, rate = 9) {
    const dx = tx - z.x, dz = tz - z.z;
    if (dx * dx + dz * dz < 1e-6) return;
    const targetYaw = Math.atan2(-dx, -dz);
    let diff = targetYaw - z.yaw;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    z.yaw += diff * Math.min(1, dt * rate);
    z.group.rotation.y = z.yaw;
  }

  updateZombie(z, dt) {
    const game = this.game, world = game.world, p = game.player;
    const playerFeetY = p.y;
    const distXZ = Math.hypot(p.x - z.x, p.z - z.z);
    const dy = Math.abs(playerFeetY - z.y);

    // groans
    z.groanT -= dt;
    if (z.groanT <= 0) {
      z.groanT = (z.type === 'boss' ? 2.2 : 3.5) + Math.random() * 4;
      if (distXZ < 26) game.audio.groan();
    }

    let moving = false;
    switch (z.state) {
      case 'toBarrier': {
        const d = Math.hypot(z.approachPos.x - z.x, z.approachPos.z - z.z);
        if (d > 0.45) {
          this.moveToward(z, z.approachPos.x, z.approachPos.z, z.speed, dt);
          moving = true;
          // if barrier broke while approaching, go through
          if (z.barrier.isOpen()) z.state = 'entering';
        } else {
          z.state = 'attackingBarrier';
          z.barrierTimer = 0.25;
          this.face(z, z.barrier.center.x, z.barrier.center.z, dt);
        }
        break;
      }
      case 'attackingBarrier': {
        const b = z.barrier;
        this.face(z, b.center.x, b.center.z, dt);
        if (b.isOpen()) { z.state = 'entering'; break; }
        z.barrierTimer -= dt;
        if (z.barrierTimer <= 0) {
          z.barrierTimer = 0.72 + Math.random() * 0.2;
          z.attackTimer = 0.34; // trigger swipe animation
          if (world.barrierDamage(b, 1)) {
            game.onBarrierHit(b, z);
            if (b.planks <= 0) {
              game.onBarrierBroken(b);
              z.state = 'entering';
            }
          }
        }
        break;
      }
      case 'entering': {
        const d = Math.hypot(z.exitPos.x - z.x, z.exitPos.z - z.z);
        if (d > 0.45) {
          this.moveToward(z, z.exitPos.x, z.exitPos.z, z.speed * 1.15, dt);
          moving = true;
        } else {
          z.state = 'chase';
          z.path = null; z.repathT = 0;
        }
        break;
      }
      case 'chase': {
        // close enough to attack (same level)
        if (distXZ < 1.55 && dy < 1.5) {
          z.state = 'attack';
          z.attackTimer = 0; z.attackHit = false;
          break;
        }
        z.repathT -= dt;
        if (!z.path || z.repathT <= 0) {
          z.repathT = 0.45 + Math.random() * 0.25;
          const path = world.nav.findPath(z.x, z.z, z.y, p.x, p.z, p.y);
          if (path && path.length) {
            z.path = path; z.pathIdx = 0;
          } else {
            z.path = null;
            // blocked by a closed gate: break through the nearest barricade between us and the player
            const fb = this.pickFallbackBarrier(z, p);
            if (fb) {
              z.barrier = fb.b;
              z.approachPos = fb.approach.clone();
              z.exitPos = fb.exit.clone();
              z.state = 'toBarrier';
              z.barrierTimer = 0.2;
              break;
            }
          }
        }
        if (z.path && z.pathIdx < z.path.length) {
          const node = z.path[z.pathIdx];
          const dx = node.x - z.x, dz = node.z - z.z;
          const d = Math.hypot(dx, dz);
          if (d < 0.5) {
            z.pathIdx++;
            // move y toward node level
          } else {
            const sp = z.speed * (node.layer === 'stair' ? 0.95 : 1);
            this.tryMove(z, (dx / d) * Math.min(d, sp * dt), (dz / d) * Math.min(d, sp * dt));
            this.face(z, node.x, node.z, dt);
            moving = true;
          }
          const ny = node.y;
          if (Math.abs(ny - z.y) > 0.02) z.y += Math.sign(ny - z.y) * Math.min(Math.abs(ny - z.y), dt * 2.4);
        } else {
          // direct approach when path exhausted
          if (distXZ > 1.2) {
            this.moveToward(z, p.x, p.z, z.speed, dt, p);
            moving = true;
          }
          const fl = world.floorAt(z.x, z.z, z.y, 0.7);
          if (fl !== null && Math.abs(fl - z.y) < 1.2) z.y += (fl - z.y) * Math.min(1, dt * 10);
        }
        break;
      }
      case 'attack': {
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

    // keep y on floor when grounded
    if (z.state === 'chase' || z.state === 'attack') {
      if (dy < 1.2) {
        const fl = world.floorAt(z.x, z.z, z.y, 0.7);
        if (fl !== null) z.y += (fl - z.y) * Math.min(1, dt * 12);
      }
    }
    z.group.position.set(z.x, z.y, z.z);

    // stuck detection while chasing
    if (z.state === 'chase') {
      z.stuckT += dt;
      if (z.stuckT > 1.2) {
        if (Math.hypot(z.x - z.lastX, z.z - z.lastZ) < 0.25) {
          z.repathT = 0; z.path = null;
          z.x += (Math.random() - 0.5) * 0.25; z.z += (Math.random() - 0.5) * 0.25;
        }
        z.lastX = z.x; z.lastZ = z.z; z.stuckT = 0;
      }
    }

    this.animate(z, dt, moving);
  }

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

  animate(z, dt, moving) {
    const parts = z.parts;
    z.walkPhase += dt * (moving ? z.speed * 3.6 + 1.5 : 1.2);
    const sw = Math.sin(z.walkPhase);
    const amp = moving ? 0.62 : 0.12;
    for (let i = 0; i < 2; i++) {
      parts.legs[i].rotation.x = sw * (i === 0 ? amp : -amp);
      let armTarget = 1.22 + Math.sin(z.walkPhase + (i === 0 ? Math.PI : 0)) * (moving ? 0.1 : 0.04);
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
    parts.body.rotation.z = Math.sin(z.walkPhase * 0.5) * (z.type === 'boss' ? 0.07 : 0.035);
    parts.torso.rotation.x = 0.14 + (z.type === 'runner' ? 0.16 : 0);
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
      this.tryMove(z, dir.x * kb, dir.z * kb);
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
