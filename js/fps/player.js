import * as THREE from '../../vendor/three.module.js';

const UP = new THREE.Vector3(0, 1, 0);

export class Player {
  constructor(camera, colliders, audio) {
    this.camera = camera;
    this.colliders = colliders;
    this.audio = audio;
    this.position = new THREE.Vector3(0, 0, 46);
    this.velocity = new THREE.Vector3();
    this.yaw = 0;
    this.pitch = -0.02;
    this.eyeHeight = 1.68;
    this.radius = 0.38;
    this.height = 1.8;
    this.health = 100;
    this.maxHealth = 100;
    this.grounded = true;
    this.sprinting = false;
    this.sensitivity = 0.00225;
    this.bobTime = 0;
    this.recoilPitch = 0;
    this.recoilYaw = 0;
    this.shake = 0;
    this.lastDamage = -99;
    this.dead = false;
    this.stepDistance = 0;
    this.time = 0;
    this.landDip = 0;
    this.aiming = false;
    this.onDeath = null;
    this._forward = new THREE.Vector3();
    this._right = new THREE.Vector3();
    this._wish = new THREE.Vector3();
    this._tmp = new THREE.Vector3();
    this.camera.rotation.order = 'YXZ';
  }

  reset() {
    this.position.set(0, 0, 46);
    this.velocity.set(0, 0, 0);
    this.yaw = 0;
    this.pitch = -0.02;
    this.health = this.maxHealth;
    this.dead = false;
    this.grounded = true;
    this.sprinting = false;
    this.recoilPitch = 0;
    this.recoilYaw = 0;
    this.shake = 0;
    this.lastDamage = -99;
    this.stepDistance = 0;
    this.time = 0;
    this.landDip = 0;
    this.camera.fov = 72;
    this.camera.updateProjectionMatrix();
    this._syncCamera(0);
  }

  addRecoil(pitch, yaw = 0) {
    this.recoilPitch = Math.min(0.22, this.recoilPitch + pitch);
    this.recoilYaw += yaw;
    this.shake = Math.min(1, this.shake + 0.12);
  }

  damage(amount, sourcePos = null) {
    if (this.dead) return;
    this.health = Math.max(0, this.health - amount);
    this.lastDamage = this.time;
    this.shake = Math.min(1.2, this.shake + 0.45);
    this.audio.damage();
    if (sourcePos) {
      // A small directional kick, mostly for feedback.
      const dx = sourcePos.x - this.position.x;
      const dz = sourcePos.z - this.position.z;
      const len = Math.hypot(dx, dz) || 1;
      this.velocity.x -= (dx / len) * 0.6;
      this.velocity.z -= (dz / len) * 0.6;
    }
    if (this.health <= 0) {
      this.dead = true;
      this.onDeath?.();
    }
  }

  heal(amount) {
    this.health = Math.min(this.maxHealth, this.health + amount);
  }

  get horizontalSpeed() {
    return Math.hypot(this.velocity.x, this.velocity.z);
  }

  get eyePosition() {
    return this.camera.position;
  }

  forward(out = this._forward) {
    const cp = Math.cos(this.pitch);
    return out.set(
      -Math.sin(this.yaw) * cp,
      Math.sin(this.pitch),
      -Math.cos(this.yaw) * cp
    ).normalize();
  }

  update(dt, input) {
    this.time += dt;
    this.aiming = input.aimHeld;

    const lookScale = this.aiming ? 0.68 : 1;
    this.yaw -= input.lookDX * this.sensitivity * lookScale;
    this.pitch -= input.lookDY * this.sensitivity * lookScale;
    this.yaw -= input.gamepadLookX * 2.7 * dt;
    this.pitch -= input.gamepadLookY * 2.0 * dt;
    this.pitch = THREE.MathUtils.clamp(this.pitch, -1.42, 1.42);

    this.recoilPitch *= Math.exp(-10 * dt);
    this.recoilYaw *= Math.exp(-9 * dt);
    if (Math.abs(this.recoilPitch) < 0.0001) this.recoilPitch = 0;
    if (Math.abs(this.recoilYaw) < 0.0001) this.recoilYaw = 0;

    const moving = Math.hypot(input.moveX, input.moveZ) > 0.08;
    this.sprinting =
      input.sprintHeld && input.moveZ > 0.35 && this.grounded && !this.aiming;
    const maxSpeed = this.aiming ? 2.7 : this.sprinting ? 6.35 : 4.55;

    this._forward.set(-Math.sin(this.yaw), 0, -Math.cos(this.yaw));
    this._right.set(Math.cos(this.yaw), 0, -Math.sin(this.yaw));
    this._wish
      .set(0, 0, 0)
      .addScaledVector(this._forward, input.moveZ)
      .addScaledVector(this._right, input.moveX);
    if (this._wish.lengthSq() > 1) this._wish.normalize();

    const accel = this.grounded ? 48 : 13;
    const targetX = this._wish.x * maxSpeed;
    const targetZ = this._wish.z * maxSpeed;
    this.velocity.x += (targetX - this.velocity.x) * Math.min(1, accel * dt);
    this.velocity.z += (targetZ - this.velocity.z) * Math.min(1, accel * dt);

    if (this.grounded && !moving) {
      const friction = Math.exp(-11 * dt);
      this.velocity.x *= friction;
      this.velocity.z *= friction;
    }

    if (this.grounded && input.jumpPressed) {
      this.velocity.y = 7.3;
      this.grounded = false;
      this.landDip = -0.02;
      this.shake = Math.min(1, this.shake + 0.12);
    }

    this.velocity.y -= 21 * dt;
    if (this.velocity.y < -28) this.velocity.y = -28;

    this._moveAxis('x', this.velocity.x * dt);
    this._moveAxis('z', this.velocity.z * dt);
    this._moveVertical(dt);

    if (this.grounded) {
      const speed = this.horizontalSpeed;
      this.bobTime += dt * (2.2 + speed * 1.65);
      this.stepDistance += speed * dt;
      if (speed > 0.9 && this.stepDistance > 2.3) {
        this.stepDistance = 0;
        this.audio.step();
      }
    }

    this.shake = Math.max(0, this.shake - dt * 1.7);
    this.landDip = THREE.MathUtils.damp(this.landDip, 0, 10, dt);

    // Slow emergency recovery keeps a mobile run from becoming unwinnable.
    if (!this.dead && this.time - this.lastDamage > 6.5 && this.health < this.maxHealth) {
      this.health = Math.min(this.maxHealth, this.health + 3.5 * dt);
    }

    this._syncCamera(dt);
  }

  _syncCamera(dt) {
    const speed = Math.min(1, this.horizontalSpeed / 5.2);
    const bob = this.grounded ? Math.sin(this.bobTime) * 0.028 * speed : 0;
    const sideBob = this.grounded ? Math.cos(this.bobTime * 0.5) * 0.018 * speed : 0;
    const trauma = this.shake * this.shake;
    const shakeX = (Math.random() * 2 - 1) * trauma * 0.025;
    const shakeY = (Math.random() * 2 - 1) * trauma * 0.02;
    const shakeZ = (Math.random() * 2 - 1) * trauma * 0.02;

    this.camera.position.set(
      this.position.x,
      this.position.y + this.eyeHeight + bob + this.landDip,
      this.position.z
    );
    this.camera.rotation.set(
      this.pitch + this.recoilPitch + shakeX,
      this.yaw + this.recoilYaw + shakeY,
      -this._right.x * 0.0 + sideBob * 0.25 + shakeZ,
      'YXZ'
    );
    this.camera.updateMatrixWorld();
  }

  _verticalOverlap(c) {
    return this.position.y < c.topY - 0.03 && this.position.y + this.height > c.baseY + 0.02;
  }

  _circleOverlaps(c, radius = this.radius) {
    const cx = THREE.MathUtils.clamp(this.position.x, c.minX, c.maxX);
    const cz = THREE.MathUtils.clamp(this.position.z, c.minZ, c.maxZ);
    const dx = this.position.x - cx;
    const dz = this.position.z - cz;
    return dx * dx + dz * dz < radius * radius;
  }

  _moveAxis(axis, amount) {
    if (!amount) return;
    this.position[axis] += amount;
    for (const c of this.colliders) {
      if (!this._verticalOverlap(c)) continue;
      if (!this._circleOverlaps(c)) continue;
      const step = c.topY - this.position.y;
      if (step > 0.01 && step <= 0.43 && this.velocity.y <= 0.2) continue;
      if (axis === 'x') {
        if (amount > 0) this.position.x = c.minX - this.radius - 0.001;
        else this.position.x = c.maxX + this.radius + 0.001;
      } else {
        if (amount > 0) this.position.z = c.minZ - this.radius - 0.001;
        else this.position.z = c.maxZ + this.radius + 0.001;
      }
    }
  }

  _moveVertical(dt) {
    let ground = 0;
    const feet = this.position.y;
    for (const c of this.colliders) {
      if (c.topY > feet + 0.5) continue;
      if (c.topY <= ground) continue;
      const cx = THREE.MathUtils.clamp(this.position.x, c.minX, c.maxX);
      const cz = THREE.MathUtils.clamp(this.position.z, c.minZ, c.maxZ);
      const dx = this.position.x - cx;
      const dz = this.position.z - cz;
      if (dx * dx + dz * dz < (this.radius * 0.95) ** 2) ground = c.topY;
    }

    this.position.y += this.velocity.y * dt;

    if (this.position.y <= ground + 0.001) {
      if (this.velocity.y < -7) {
        this.shake = Math.min(1, this.shake + 0.22);
        this.landDip = 0.055;
        this.audio.step();
      }
      this.position.y = ground;
      this.velocity.y = 0;
      this.grounded = true;
    } else {
      this.grounded = false;
    }

    // walk up small ledges/steps
    if (this.grounded) {
      let support = 0;
      for (const c of this.colliders) {
        if (c.topY > this.position.y + 0.5) continue;
        if (c.topY <= support) continue;
        const cx = THREE.MathUtils.clamp(this.position.x, c.minX, c.maxX);
        const cz = THREE.MathUtils.clamp(this.position.z, c.minZ, c.maxZ);
        const dx = this.position.x - cx;
        const dz = this.position.z - cz;
        if (dx * dx + dz * dz < (this.radius * 0.9) ** 2) support = c.topY;
      }
      if (support > this.position.y && support - this.position.y <= 0.44) {
        this.position.y = support;
      }
    }
  }

  getLookRay() {
    return {
      origin: this.camera.position.clone(),
      dir: this.forward(new THREE.Vector3()),
    };
  }
}
