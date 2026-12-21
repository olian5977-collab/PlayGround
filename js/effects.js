import * as THREE from '../vendor/three.module.min.js';
import { bloodTexture, glowTexture } from './textures.js';

export class Effects {
  constructor(game) {
    this.game = game;
    this.scene = game.scene;
    this.group = new THREE.Group();
    this.scene.add(this.group);

    // ---------- particle pool (points with vertex colors) ----------
    this.maxParticles = 220;
    this.pPos = new Float32Array(this.maxParticles * 3);
    this.pCol = new Float32Array(this.maxParticles * 3);
    this.pVel = new Float32Array(this.maxParticles * 3);
    this.pLife = new Float32Array(this.maxParticles);
    this.pMax = new Float32Array(this.maxParticles);
    this.pGrav = new Float32Array(this.maxParticles);
    this.pCursor = 0;
    for (let i = 0; i < this.maxParticles; i++) { this.pPos[i * 3 + 1] = -999; this.pCol[i * 3] = 1; }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(this.pPos, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(this.pCol, 3));
    this.points = new THREE.Points(geo, new THREE.PointsMaterial({
      size: 0.1, vertexColors: true, transparent: true, opacity: 0.95, depthWrite: false, sizeAttenuation: true
    }));
    this.points.frustumCulled = false;
    this.group.add(this.points);

    // ---------- tracers ----------
    this.tracers = [];
    const tGeo = new THREE.BoxGeometry(1, 1, 1);
    for (let i = 0; i < 16; i++) {
      const mat = new THREE.MeshBasicMaterial({ color: 0xffe08a, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
      const m = new THREE.Mesh(tGeo, mat);
      m.visible = false;
      m.frustumCulled = false;
      this.group.add(m);
      this.tracers.push({ mesh: m, mat, life: 0, max: 0.08 });
    }
    this.tCursor = 0;

    // ---------- blood decals ----------
    this.decals = [];
    const dGeo = new THREE.PlaneGeometry(1, 1);
    const dTex = bloodTexture();
    for (let i = 0; i < 34; i++) {
      const mat = new THREE.MeshBasicMaterial({ map: dTex, transparent: true, opacity: 0, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, toneMapped: true });
      const m = new THREE.Mesh(dGeo, mat);
      m.rotation.x = -Math.PI / 2;
      m.visible = false;
      this.group.add(m);
      this.decals.push({ mesh: m, mat, life: 0, max: 26 });
    }
    this.dCursor = 0;

    // ---------- explosion flashes ----------
    this.flashes = [];
    for (let i = 0; i < 4; i++) {
      const mat = new THREE.SpriteMaterial({ map: glowTexture('#ffd9a0'), color: 0xffc070, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, toneMapped: false });
      const s = new THREE.Sprite(mat);
      s.visible = false;
      this.group.add(s);
      this.flashes.push({ sprite: s, mat, life: 0, max: 0.45, size: 4 });
    }
    this.fCursor = 0;

    // ---------- muzzle light ----------
    this.muzzleLight = new THREE.PointLight(0xffc070, 0, 16, 1.8);
    this.scene.add(this.muzzleLight);
    this.muzzleLightT = 0;
    this.muzzlePower = 0;

    // ---------- explosion light ----------
    this.boomLight = new THREE.PointLight(0xffa040, 0, 26, 1.6);
    this.scene.add(this.boomLight);
    this.boomT = 0;
  }

  reset() {
    for (let i = 0; i < this.maxParticles; i++) { this.pLife[i] = 0; this.pPos[i * 3 + 1] = -999; }
    for (const t of this.tracers) { t.life = 0; t.mesh.visible = false; }
    for (const d of this.decals) { d.life = 0; d.mesh.visible = false; }
    for (const f of this.flashes) { f.life = 0; f.sprite.visible = false; }
    this.muzzleLight.intensity = 0; this.boomLight.intensity = 0;
    this.points.geometry.attributes.position.needsUpdate = true;
  }

  spawnParticle(x, y, z, vx, vy, vz, r, g, b, life, grav = 9) {
    const i = this.pCursor;
    this.pCursor = (this.pCursor + 1) % this.maxParticles;
    this.pPos[i * 3] = x; this.pPos[i * 3 + 1] = y; this.pPos[i * 3 + 2] = z;
    this.pVel[i * 3] = vx; this.pVel[i * 3 + 1] = vy; this.pVel[i * 3 + 2] = vz;
    this.pCol[i * 3] = r; this.pCol[i * 3 + 1] = g; this.pCol[i * 3 + 2] = b;
    this.pLife[i] = life; this.pMax[i] = life; this.pGrav[i] = grav;
  }

  blood(pos, dir, count = 8, big = false) {
    const n = this.game.world.quality === 'low' ? Math.ceil(count * 0.5) : count;
    for (let i = 0; i < n; i++) {
      const sp = 1.2 + Math.random() * 2.6;
      const vx = (dir.x * 0.8 + (Math.random() - 0.5) * 1.6) * sp;
      const vy = (0.5 + Math.random() * 1.4) * sp * 0.6;
      const vz = (dir.z * 0.8 + (Math.random() - 0.5) * 1.6) * sp;
      const c = 0.45 + Math.random() * 0.35;
      this.spawnParticle(pos.x, pos.y, pos.z, vx, vy, vz, c, 0.02, 0.02, 0.45 + Math.random() * 0.35, 10);
    }
    if (big) {
      for (let i = 0; i < 6; i++) {
        this.spawnParticle(pos.x, pos.y, pos.z, (Math.random() - 0.5) * 2, Math.random() * 1.6, (Math.random() - 0.5) * 2, 0.4, 0.05, 0.05, 0.5, 8);
      }
    }
  }

  chips(pos, count = 6) {
    const n = this.game.world.quality === 'low' ? Math.ceil(count * 0.5) : count;
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, sp = 0.8 + Math.random() * 2;
      const c = 0.45 + Math.random() * 0.3;
      this.spawnParticle(pos.x, pos.y + (Math.random() - 0.5) * 1.2, pos.z, Math.cos(a) * sp, 0.6 + Math.random() * 1.8, Math.sin(a) * sp, c, c * 0.72, c * 0.42, 0.5 + Math.random() * 0.4, 9);
    }
  }

  sparks(pos, count = 14, color = [1, 0.6, 0.2], speed = 4) {
    const n = this.game.world.quality === 'low' ? Math.ceil(count * 0.5) : count;
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, el = Math.random() * 1.2, sp = speed * (0.3 + Math.random() * 0.8);
      this.spawnParticle(pos.x, pos.y, pos.z, Math.cos(a) * Math.cos(el) * sp, Math.sin(el) * sp + 1, Math.sin(a) * Math.cos(el) * sp, color[0], color[1], color[2], 0.35 + Math.random() * 0.45, 6);
    }
  }

  tracer(from, to, color = 0xffe08a) {
    const t = this.tracers[this.tCursor];
    this.tCursor = (this.tCursor + 1) % this.tracers.length;
    const dx = to.x - from.x, dy = to.y - from.y, dz = to.z - from.z;
    const len = Math.hypot(dx, dy, dz);
    if (len < 0.2) return;
    const m = t.mesh;
    m.position.set((from.x + to.x) / 2, (from.y + to.y) / 2, (from.z + to.z) / 2);
    m.lookAt(to.x, to.y, to.z);
    m.scale.set(color === 0x66ffa0 ? 0.035 : 0.016, color === 0x66ffa0 ? 0.035 : 0.016, len);
    t.mat.color.setHex(color);
    t.mat.opacity = 0.85;
    t.life = t.max = color === 0x66ffa0 ? 0.14 : 0.075;
    m.visible = true;
  }

  decal(x, z, y, size = 1.2) {
    const d = this.decals[this.dCursor];
    this.dCursor = (this.dCursor + 1) % this.decals.length;
    d.mesh.position.set(x, y + 0.015, z);
    d.mesh.rotation.z = Math.random() * Math.PI * 2;
    d.mesh.scale.setScalar(size * (0.7 + Math.random() * 0.6));
    d.mat.opacity = 0.85;
    d.life = d.max = 30;
    d.mesh.visible = true;
  }

  explosion(pos, size = 1) {
    const f = this.flashes[this.fCursor];
    this.fCursor = (this.fCursor + 1) % this.flashes.length;
    f.sprite.position.copy(pos);
    f.sprite.position.y += 0.4;
    f.size = 4.5 * size;
    f.sprite.scale.setScalar(f.size * 0.4);
    f.mat.opacity = 1;
    f.life = f.max = 0.42;
    f.sprite.visible = true;
    this.boomLight.position.copy(pos);
    this.boomLight.position.y += 1.0;
    this.boomLight.intensity = 60 * size;
    this.boomT = 0.4;
    this.sparks(pos, 22, [1, 0.55, 0.15], 5.5 * size);
  }

  muzzleFlash(pos, power = 30) {
    this.muzzleLight.position.copy(pos);
    this.muzzleLight.intensity = power;
    this.muzzleLightT = 0.055;
  }

  update(dt) {
    // particles
    const pos = this.pPos, vel = this.pVel;
    let any = false;
    for (let i = 0; i < this.maxParticles; i++) {
      if (this.pLife[i] <= 0) continue;
      any = true;
      this.pLife[i] -= dt;
      if (this.pLife[i] <= 0) { pos[i * 3 + 1] = -999; continue; }
      vel[i * 3 + 1] -= this.pGrav[i] * dt;
      pos[i * 3] += vel[i * 3] * dt;
      pos[i * 3 + 1] += vel[i * 3 + 1] * dt;
      pos[i * 3 + 2] += vel[i * 3 + 2] * dt;
      if (pos[i * 3 + 1] < 0.02) { pos[i * 3 + 1] = 0.02; vel[i * 3] *= 0.5; vel[i * 3 + 1] = 0; vel[i * 3 + 2] *= 0.5; }
    }
    if (any || this._wasAny) this.points.geometry.attributes.position.needsUpdate = true;
    this._wasAny = any;

    // tracers
    for (const t of this.tracers) {
      if (t.life > 0) {
        t.life -= dt;
        t.mat.opacity = Math.max(0, t.life / t.max) * 0.85;
        if (t.life <= 0) t.mesh.visible = false;
      }
    }
    // decals
    for (const d of this.decals) {
      if (d.life > 0) {
        d.life -= dt;
        const k = Math.min(1, d.life / 4);
        d.mat.opacity = 0.85 * k;
        if (d.life <= 0) d.mesh.visible = false;
      }
    }
    // flashes
    for (const f of this.flashes) {
      if (f.life > 0) {
        f.life -= dt;
        const k = Math.max(0, f.life / f.max);
        f.mat.opacity = k;
        f.sprite.scale.setScalar(f.size * (1.4 - k * 0.9));
        if (f.life <= 0) f.sprite.visible = false;
      }
    }
    // lights
    if (this.muzzleLightT > 0) {
      this.muzzleLightT -= dt;
      if (this.muzzleLightT <= 0) this.muzzleLight.intensity = 0;
    }
    if (this.boomT > 0) {
      this.boomT -= dt;
      this.boomLight.intensity = Math.max(0, this.boomT / 0.4) * 60;
      if (this.boomT <= 0) this.boomLight.intensity = 0;
    }
  }
}
