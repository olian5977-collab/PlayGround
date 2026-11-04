import * as THREE from 'three';

/* ─────────────────────────────────────────────────────────────
   THE DEAD — low-poly walkers, runners and brutes.
   Navigation-grid pathfinding, wall sliding, separation steering,
   procedural limb animation and a proper death fall.
   ───────────────────────────────────────────────────────────── */

const GEO = {
  torso: new THREE.BoxGeometry(0.52, 0.62, 0.3),
  chest: new THREE.BoxGeometry(0.46, 0.3, 0.33),
  hips: new THREE.BoxGeometry(0.42, 0.22, 0.28),
  head: new THREE.BoxGeometry(0.27, 0.3, 0.27),
  jaw: new THREE.BoxGeometry(0.19, 0.09, 0.22),
  arm: new THREE.BoxGeometry(0.135, 0.68, 0.145),
  forearm: new THREE.BoxGeometry(0.12, 0.44, 0.13),
  leg: new THREE.BoxGeometry(0.17, 0.82, 0.19),
  foot: new THREE.BoxGeometry(0.18, 0.12, 0.32),
  eye: new THREE.BoxGeometry(0.045, 0.032, 0.025),
  patch: new THREE.BoxGeometry(0.14, 0.1, 0.012),
  helmet: new THREE.BoxGeometry(0.31, 0.13, 0.32),
  pad: new THREE.BoxGeometry(0.16, 0.12, 0.22),
  vest: new THREE.BoxGeometry(0.56, 0.38, 0.34),
};

const MATS = {
  skin: [
    new THREE.MeshStandardMaterial({ color: 0x8c9572, roughness: 0.95 }),
    new THREE.MeshStandardMaterial({ color: 0x9a916e, roughness: 0.95 }),
    new THREE.MeshStandardMaterial({ color: 0x7c8a6c, roughness: 0.95 }),
  ],
  skinPale: new THREE.MeshStandardMaterial({ color: 0xa7a184, roughness: 0.95 }),
  cloth: [
    new THREE.MeshStandardMaterial({ color: 0x4d4f3b, roughness: 1 }),
    new THREE.MeshStandardMaterial({ color: 0x5d4b39, roughness: 1 }),
    new THREE.MeshStandardMaterial({ color: 0x413f33, roughness: 1 }),
  ],
  pants: [
    new THREE.MeshStandardMaterial({ color: 0x37352a, roughness: 1 }),
    new THREE.MeshStandardMaterial({ color: 0x2e2f26, roughness: 1 }),
  ],
  runner: new THREE.MeshStandardMaterial({ color: 0x6a4438, roughness: 1 }),
  bruteSkin: new THREE.MeshStandardMaterial({ color: 0x6b7a51, roughness: 0.92 }),
  bruteVest: new THREE.MeshStandardMaterial({ color: 0x30362a, roughness: 0.85, metalness: 0.1 }),
  brutePad: new THREE.MeshStandardMaterial({ color: 0x54584a, roughness: 0.6, metalness: 0.4 }),
  hair: new THREE.MeshStandardMaterial({ color: 0x2a251b, roughness: 1 }),
  blood: new THREE.MeshStandardMaterial({ color: 0x5e1c16, roughness: 0.75 }),
  mouth: new THREE.MeshStandardMaterial({ color: 0x2a0e0c, roughness: 1 }),
  eye: new THREE.MeshStandardMaterial({ color: 0x3a2a0a, emissive: 0xffc14e, emissiveIntensity: 2.6 }),
  eyeBrute: new THREE.MeshStandardMaterial({ color: 0x3a0a06, emissive: 0xff4b2e, emissiveIntensity: 3.4 }),
  shoe: new THREE.MeshStandardMaterial({ color: 0x211f19, roughness: 1 }),
  barBg: new THREE.MeshBasicMaterial({ color: 0x0c0b08, transparent: true, opacity: 0.7, depthWrite: false }),
  barFill: new THREE.MeshBasicMaterial({ color: 0xc8543a, depthWrite: false }),
};

function mesh(geo, mat, x, y, z) {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z);
  return m;
}

function buildModel(type, variant) {
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);
  const brute = type === 'brute';
  const runner = type === 'runner';
  const sk = brute ? MATS.bruteSkin : (runner ? MATS.skinPale : MATS.skin[variant % 3]);
  const cloth = brute ? MATS.bruteVest : (runner ? MATS.runner : MATS.cloth[variant % 3]);
  const pants = MATS.pants[variant % 2];
  const eyeMat = brute ? MATS.eyeBrute : MATS.eye;

  const hips = mesh(GEO.hips, pants, 0, 0.98, 0);
  body.add(hips);

  const torso = new THREE.Group();
  torso.position.y = 1.0;
  body.add(torso);
  const chest = mesh(GEO.torso, cloth, 0, 0.35, 0);
  chest.rotation.x = brute ? 0.08 : 0.02;
  torso.add(chest);
  if (brute) {
    const vest = mesh(GEO.vest, MATS.bruteVest, 0, 0.38, 0);
    torso.add(vest);
    const belt = mesh(new THREE.BoxGeometry(0.6, 0.07, 0.38), MATS.brutePad, 0, 0.16, 0);
    torso.add(belt);
  } else {
    const patch = mesh(GEO.patch, MATS.blood, 0.1, 0.4, 0.157);
    torso.add(patch);
    const patch2 = mesh(new THREE.BoxGeometry(0.09, 0.13, 0.012), MATS.blood, -0.14, 0.25, 0.158);
    torso.add(patch2);
  }

  // neck + head
  const headPivot = new THREE.Group();
  headPivot.position.y = 0.68;
  torso.add(headPivot);
  const head = mesh(GEO.head, sk, 0, 0.14, 0);
  headPivot.add(head);
  const jaw = mesh(GEO.jaw, MATS.mouth, 0, 0.02, 0.04);
  headPivot.add(jaw);
  headPivot.add(mesh(new THREE.BoxGeometry(0.2, 0.035, 0.04), MATS.blood, 0, 0.04, 0.16));
  const e1 = mesh(GEO.eye, eyeMat, -0.07, 0.17, 0.138);
  const e2 = mesh(GEO.eye, eyeMat, 0.07, 0.17, 0.138);
  headPivot.add(e1, e2);
  if (brute) {
    const helmet = mesh(GEO.helmet, MATS.brutePad, 0, 0.28, 0);
    headPivot.add(helmet);
    const rim = mesh(new THREE.BoxGeometry(0.34, 0.04, 0.35), MATS.bruteVest, 0, 0.22, 0.01);
    headPivot.add(rim);
  } else if (variant % 3 === 0) {
    const hair = mesh(new THREE.BoxGeometry(0.28, 0.06, 0.28), MATS.hair, 0, 0.3, 0);
    headPivot.add(hair);
  }

  // arms
  const armL = new THREE.Group(), armR = new THREE.Group();
  armL.position.set(-0.33, 0.56, 0);
  armR.position.set(0.33, 0.56, 0);
  torso.add(armL, armR);
  const upperL = mesh(GEO.arm, cloth, 0, -0.34, 0);
  const upperR = mesh(GEO.arm, cloth, 0, -0.34, 0);
  armL.add(upperL); armR.add(upperR);
  const foreL = mesh(GEO.forearm, sk, 0, -0.78, 0.02);
  const foreR = mesh(GEO.forearm, sk, 0, -0.78, 0.02);
  armL.add(foreL); armR.add(foreR);
  if (brute) {
    armL.add(mesh(GEO.pad, MATS.brutePad, 0, -0.08, 0));
    armR.add(mesh(GEO.pad, MATS.brutePad, 0, -0.08, 0));
  }

  // legs
  const legL = new THREE.Group(), legR = new THREE.Group();
  legL.position.set(-0.17, 0.94, 0);
  legR.position.set(0.17, 0.94, 0);
  body.add(legL, legR);
  legL.add(mesh(GEO.leg, pants, 0, -0.4, 0));
  legR.add(mesh(GEO.leg, pants, 0, -0.4, 0));
  legL.add(mesh(GEO.foot, MATS.shoe, 0, -0.84, 0.05));
  legR.add(mesh(GEO.foot, MATS.shoe, 0, -0.84, 0.05));

  // health bar
  const bar = new THREE.Group();
  bar.position.y = brute ? 2.45 : 2.14;
  bar.visible = false;
  const bg = mesh(new THREE.PlaneGeometry(0.82, 0.085), MATS.barBg, 0, 0, 0);
  const fill = mesh(new THREE.PlaneGeometry(0.78, 0.055), MATS.barFill, 0, 0, 0.002);
  bar.add(bg, fill);
  root.add(bar);

  const scale = brute ? 1.32 : (runner ? 0.92 : 0.98 + (variant % 3) * 0.045);
  root.scale.setScalar(scale);
  // random limp / hunch
  torso.rotation.x = brute ? 0.12 : 0.06 + (variant % 2) * 0.05;
  headPivot.rotation.z = (variant % 3 - 1) * 0.08;

  return { root, body, torso, headPivot, armL, armR, foreL, foreR, legL, legR, bar, fill, scale, e1, e2 };
}

export class Zombie {
  constructor(game, type, x, z, wave) {
    this.game = game;
    this.world = game.world;
    this.type = type;
    const variant = Math.floor(Math.random() * 9);
    const model = buildModel(type, variant);
    this.root = model.root;
    this.model = model;
    this.root.position.set(x, 0, z);
    this.root.rotation.y = Math.random() * Math.PI * 2;
    game.scene.add(this.root);

    this.wave = wave;
    this.alive = true;
    this.dying = false;
    this.deathT = 0;
    this.headshot = false;
    this.phase = Math.random() * 10;
    this.path = null;
    this.pathIndex = 0;
    this.pathTimer = Math.random() * 0.4;
    this.attackCD = 0.25;
    this.attackAnim = 0;
    this.growlTimer = 2 + Math.random() * 8;
    this.footTimer = 0;
    this.stuck = 0;
    this.lastX = x;
    this.lastZ = z;
    this.hitFlash = 0;
    this.knockX = 0; this.knockZ = 0;

    const waveScale = 1 + Math.max(0, wave - 1) * 0.055;
    if (type === 'brute') {
      this.maxHealth = Math.round(620 * waveScale);
      this.health = this.maxHealth;
      this.speed = 1.02 + wave * 0.025;
      this.damage = 20 + wave * 1.6;
      this.attackRange = 1.9;
      this.rad = 0.46;
      this.attackInterval = 1.45;
    } else if (type === 'runner') {
      this.maxHealth = Math.round(105 * waveScale);
      this.health = this.maxHealth;
      this.speed = 2.55 + Math.min(1.1, wave * 0.055);
      this.damage = 8 + wave * 0.9;
      this.attackRange = 1.35;
      this.rad = 0.32;
      this.attackInterval = 0.95;
    } else {
      this.maxHealth = Math.round(155 * waveScale);
      this.health = this.maxHealth;
      this.speed = 1.28 + Math.min(0.7, wave * 0.04);
      this.damage = 10 + wave * 1.05;
      this.attackRange = 1.45;
      this.rad = 0.35;
      this.attackInterval = 1.15;
    }
    this.spawnT = 0.45;
    this.root.scale.setScalar(0.6 * model.scale);
    this.root.position.y = 0.4;
  }

  takeDamage(amount, head, dirX = 0, dirZ = 0) {
    if (!this.alive) return false;
    const dmg = Math.round(amount * (head ? 1 : 1));
    this.health -= dmg;
    this.hitFlash = 0.08;
    this.model.bar.visible = true;
    this.knockX += dirX * (head ? 1.6 : 0.9);
    this.knockZ += dirZ * (head ? 1.6 : 0.9);
    this.game.audio.zombieHit();
    if (this.health <= 0) {
      this.die(head, dirX, dirZ);
      return true;
    }
    return false;
  }

  die(head, dirX, dirZ) {
    this.alive = false;
    this.dying = true;
    this.deathT = 0;
    this.deathDir = Math.random() < 0.5 ? 1 : -1;
    this.fallX = 0;
    this.knockX += dirX * 2.2;
    this.knockZ += dirZ * 2.2;
    this.game.audio.zombieDie();
    this.game.effects.bloodBurst(this.root.position.x, 1.2 * this.model.scale, this.root.position.z, 18);
    this.game.onZombieKilled(this, head);
    this.model.bar.visible = false;
  }

  update(dt, player, camera) {
    if (this.dying) {
      this.deathT += dt;
      const t = Math.min(1, this.deathT / 0.65);
      const e = 1 - Math.pow(1 - t, 3);
      this.root.rotation.z = this.deathDir * e * Math.PI / 2;
      this.root.position.y = -e * 0.1 + Math.max(0, this.deathT - 1.6) * -0.25;
      this.root.position.x += this.knockX * dt;
      this.root.position.z += this.knockZ * dt;
      this.knockX *= 0.9; this.knockZ *= 0.9;
      if (this.deathT > 2.6) {
        this.game.removeZombie(this);
        return;
      }
      return;
    }
    if (!this.alive) return;

    const px = player.x, pz = player.z;
    const dx = px - this.root.position.x;
    const dz = pz - this.root.position.z;
    const dist = Math.hypot(dx, dz);

    // spawn rise
    if (this.spawnT > 0) {
      this.spawnT -= dt;
      const t = 1 - Math.max(0, this.spawnT / 0.45);
      this.root.scale.setScalar(this.model.scale * (0.6 + t * 0.4));
      this.root.position.y = 0.4 * (1 - t);
      if (this.spawnT <= 0) {
        this.root.scale.setScalar(this.model.scale);
        this.root.position.y = 0;
        this.game.effects.dustBurst(this.root.position.x, 0.2, this.root.position.z, 8);
      }
      return;
    }

    this.attackCD -= dt;
    this.attackAnim = Math.max(0, this.attackAnim - dt);
    this.hitFlash = Math.max(0, this.hitFlash - dt);

    // growl / ambient
    this.growlTimer -= dt;
    if (this.growlTimer <= 0) {
      this.growlTimer = 4 + Math.random() * 8;
      if (dist < 34) {
        const ang = Math.atan2(dx, dz) - this.game.player.yaw;
        const pan = Math.sin(-ang);
        this.game.audio.growl(pan, dist, this.type === 'brute');
      }
    }

    // knockback
    if (Math.abs(this.knockX) > 0.01 || Math.abs(this.knockZ) > 0.01) {
      this._move(this.knockX * dt, this.knockZ * dt);
      this.knockX *= 0.82; this.knockZ *= 0.82;
    }

    let tx = px, tz = pz;
    const clear = this.world.lineClear(this.root.position.x, this.root.position.z, px, pz, 0.22);
    const direct = clear && dist < 28;

    this.pathTimer -= dt;
    if (!direct && this.pathTimer <= 0) {
      this.pathTimer = 0.65 + Math.random() * 0.5;
      this.path = this.world.findPath(this.root.position.x, this.root.position.z, px, pz);
      this.pathIndex = 0;
    }
    if (!direct && this.path && this.path.length) {
      while (this.pathIndex < this.path.length) {
        const n = this.path[this.pathIndex];
        if (Math.hypot(n.x - this.root.position.x, n.z - this.root.position.z) < 0.75) this.pathIndex++;
        else break;
      }
      if (this.pathIndex < this.path.length) {
        tx = this.path[this.pathIndex].x;
        tz = this.path[this.pathIndex].z;
      }
    }
    if (clear) { tx = px; tz = pz; }

    const mdx = tx - this.root.position.x;
    const mdz = tz - this.root.position.z;
    const mlen = Math.hypot(mdx, mdz) || 1;
    let vx = mdx / mlen;
    let vz = mdz / mlen;

    // separation
    let sepX = 0, sepZ = 0, near = 0;
    for (const z of this.game.zombies) {
      if (z === this || !z.alive) continue;
      const sx = this.root.position.x - z.root.position.x;
      const sz = this.root.position.z - z.root.position.z;
      const d2 = sx * sx + sz * sz;
      const minD = (this.rad + z.rad) * 1.1;
      if (d2 < minD * minD && d2 > 0.0001) {
        const d = Math.sqrt(d2);
        sepX += (sx / d) * (1 - d / minD);
        sepZ += (sz / d) * (1 - d / minD);
        near++;
      }
    }
    if (near && dist > 1.3) {
      vx += sepX * 1.4; vz += sepZ * 1.4;
      const l = Math.hypot(vx, vz) || 1; vx /= l; vz /= l;
    }

    // attack
    if (dist < this.attackRange + this.rad && clear) {
      this.root.rotation.y = Math.atan2(dx, dz);
      if (this.attackCD <= 0) {
        this.attackCD = this.attackInterval;
        this.attackAnim = 0.35;
        this.game.damagePlayer(this.damage, this);
      }
      vx *= 0.2; vz *= 0.2;
    } else if (!this.game.dead && !this.game.shopOpen) {
      this._move(vx * this.speed * dt, vz * this.speed * dt);
      const face = Math.atan2(vx, vz);
      this.root.rotation.y = this._lerpAngle(this.root.rotation.y, face, Math.min(1, dt * 8));
    }

    // footsteps
    this.footTimer -= dt;
    if (this.footTimer <= 0) {
      this.footTimer = this.type === 'brute' ? 0.62 : 0.42;
      if (dist < 15) this.game.audio.footstepZombie(dist, Math.sin(Math.atan2(dx, dz) - this.game.player.yaw));
      if (Math.random() < 0.4) this.game.effects.dustBurst(this.root.position.x, 0.08, this.root.position.z, 1);
    }

    this._animate(dt, dist);

    // stuck detection
    this.stuck += dt;
    if (this.stuck > 2) {
      const moved = Math.hypot(this.root.position.x - this.lastX, this.root.position.z - this.lastZ);
      if (moved < 0.35 && !direct) {
        this.path = null;
        this.pathTimer = 0;
        this.root.position.x += (Math.random() - 0.5) * 0.15;
        this.root.position.z += (Math.random() - 0.5) * 0.15;
      }
      this.lastX = this.root.position.x; this.lastZ = this.root.position.z;
      this.stuck = 0;
    }

    // health bar billboard + fill
    if (this.model.bar.visible) {
      // The bar is parented to the rotating root; cancel the parent yaw
      // before copying the camera orientation so it faces the player.
      this.model.bar.quaternion.copy(this.root.quaternion).invert().multiply(camera.quaternion);
      const frac = Math.max(0, this.health / this.maxHealth);
      this.model.fill.scale.x = Math.max(0.001, frac);
      this.model.fill.position.x = -(1 - frac) * 0.39;
      this.model.fill.material = frac > 0.55 ? MATS.barFill : MATS.barFill;
    }
  }

  _animate(dt, dist) {
    const sp = this.speed;
    this.phase += dt * sp * (this.type === 'runner' ? 4.6 : 3.2);
    const sw = Math.sin(this.phase);
    const m = this.model;
    m.legL.rotation.x = sw * (this.type === 'runner' ? 0.95 : 0.55);
    m.legR.rotation.x = -sw * (this.type === 'runner' ? 0.95 : 0.55);
    const attack = this.attackAnim > 0 ? -1.7 : 0;
    const armBase = this.type === 'runner' ? -0.5 : -1.18;
    m.armL.rotation.x = armBase + sw * 0.18 + attack;
    m.armR.rotation.x = armBase - sw * 0.18 + attack;
    m.armL.rotation.z = -0.1;
    m.armR.rotation.z = 0.1;
    m.torso.rotation.z = sw * 0.035;
    m.headPivot.rotation.y = Math.sin(this.phase * 0.5) * 0.08;
    const bob = Math.abs(Math.sin(this.phase)) * 0.035;
    m.body.position.y = bob;
    if (this.attackAnim > 0) m.torso.rotation.x = 0.2 - this.attackAnim * 0.3;
    else m.torso.rotation.x = 0.06;
    // jaw idle
    m.headPivot.rotation.x = Math.sin(this.phase * 0.7) * 0.04;
  }

  _move(dx, dz) {
    const r = this.rad;
    const x = this.root.position.x, z = this.root.position.z;
    if (!this.world.isBlocked(x + dx, z, r)) this.root.position.x += dx;
    if (!this.world.isBlocked(this.root.position.x, z + dz, r)) this.root.position.z += dz;
  }

  _lerpAngle(a, b, t) {
    let d = ((b - a + Math.PI) % (Math.PI * 2)) - Math.PI;
    if (d < -Math.PI) d += Math.PI * 2;
    return a + d * t;
  }

  dispose() {
    this.game.scene.remove(this.root);
    this.root.traverse(o => { if (o.isMesh) o.geometry = o.geometry; });
  }
}
