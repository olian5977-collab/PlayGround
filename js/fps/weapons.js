import * as THREE from '../../vendor/three.module.js';
import { WEAPONS, WEAPON_ORDER } from './config.js';

function damp(current, target, lambda, dt) {
  return THREE.MathUtils.lerp(current, target, 1 - Math.exp(-lambda * dt));
}

function makeFlashTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const ctx = c.getContext('2d');
  ctx.translate(64, 64);
  const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 64);
  g.addColorStop(0, 'rgba(255,255,230,1)');
  g.addColorStop(0.18, 'rgba(255,224,150,0.95)');
  g.addColorStop(0.42, 'rgba(255,150,50,0.45)');
  g.addColorStop(1, 'rgba(255,100,20,0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(0, 0, 64, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,246,210,0.9)';
  for (let i = 0; i < 6; i++) {
    ctx.save();
    ctx.rotate((i / 6) * Math.PI * 2);
    ctx.beginPath();
    ctx.moveTo(0, -4);
    ctx.lineTo(62, 0);
    ctx.lineTo(0, 4);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export class WeaponSystem {
  constructor(camera, viewScene, audio, particles) {
    this.camera = camera;
    this.viewScene = viewScene;
    this.audio = audio;
    this.particles = particles;
    this.current = 'pistol';
    this.inventory = {};
    this.models = {};
    this.muzzle = {};
    this.reloading = false;
    this.reloadT = 0;
    this.fireCd = 0;
    this.ads = 0;
    this.kick = 0;
    this.kickRot = 0;
    this.bobT = 0;
    this.swayX = 0;
    this.swayY = 0;
    this.flashT = 0;
    this.emptyClickCd = 0;
    this.baseFov = 72;
    this.lastFire = -99;
    this.visible = true;
    this._muzzleWorld = new THREE.Vector3();
    this._localMuzzle = new THREE.Vector3();

    this._materials = {
      metal: new THREE.MeshStandardMaterial({ color: 0x555b5e, metalness: 0.35, roughness: 0.48, flatShading: true }),
      dark: new THREE.MeshStandardMaterial({ color: 0x2b2d2f, metalness: 0.22, roughness: 0.68, flatShading: true }),
      steel: new THREE.MeshStandardMaterial({ color: 0x8c9396, metalness: 0.45, roughness: 0.36, flatShading: true }),
      wood: new THREE.MeshStandardMaterial({ color: 0x7b4a29, metalness: 0.05, roughness: 0.7, flatShading: true }),
      woodLight: new THREE.MeshStandardMaterial({ color: 0x9a6338, metalness: 0.05, roughness: 0.68, flatShading: true }),
      glove: new THREE.MeshStandardMaterial({ color: 0x6a563c, metalness: 0.05, roughness: 0.9, flatShading: true }),
      sleeve: new THREE.MeshStandardMaterial({ color: 0x666c50, metalness: 0.05, roughness: 0.95, flatShading: true }),
      accent: new THREE.MeshStandardMaterial({ color: 0xb07a3c, metalness: 0.3, roughness: 0.55, flatShading: true }),
    };

    this.flashTexture = makeFlashTexture();
    this.flashMaterial = new THREE.SpriteMaterial({
      map: this.flashTexture,
      color: 0xffe0a0,
      blending: THREE.AdditiveBlending,
      transparent: true,
      depthWrite: false,
      depthTest: false,
      toneMapped: false,
    });

    this.viewScene.add(new THREE.AmbientLight(0xffe1b0, 1.2));
    const key = new THREE.DirectionalLight(0xfff0d0, 2.1);
    key.position.set(1.2, 2.2, 1.5);
    this.viewScene.add(key);
    const rim = new THREE.DirectionalLight(0x8fb6d8, 1.1);
    rim.position.set(-1.8, 0.4, -1.4);
    this.viewScene.add(rim);

    this._buildModels();
    this.reset();
  }

  _box(parent, w, h, d, mat, x, y, z, rx = 0, ry = 0, rz = 0) {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), this._materials[mat]);
    mesh.position.set(x, y, z);
    mesh.rotation.set(rx, ry, rz);
    parent.add(mesh);
    return mesh;
  }

  _cyl(parent, r1, r2, h, mat, x, y, z, rx = Math.PI / 2, segments = 10) {
    const mesh = new THREE.Mesh(
      new THREE.CylinderGeometry(r1, r2, h, segments),
      this._materials[mat]
    );
    mesh.position.set(x, y, z);
    mesh.rotation.x = rx;
    parent.add(mesh);
    return mesh;
  }

  _hands(parent, leftAt, rightAt, scale = 1) {
    // gloves + forearms
    const [lx, ly, lz] = leftAt;
    const [rx, ry, rz] = rightAt;
    this._box(parent, 0.105 * scale, 0.12 * scale, 0.14 * scale, 'glove', lx, ly, lz, -0.12, 0, 0.06);
    this._box(parent, 0.13 * scale, 0.12 * scale, 0.3 * scale, 'sleeve', lx - 0.015, ly - 0.06, lz + 0.2, -0.15, 0, 0.04);
    this._box(parent, 0.105 * scale, 0.12 * scale, 0.14 * scale, 'glove', rx, ry, rz, -0.12, 0, -0.06);
    this._box(parent, 0.13 * scale, 0.12 * scale, 0.3 * scale, 'sleeve', rx + 0.015, ry - 0.06, rz + 0.2, -0.15, 0, -0.04);
  }

  _addMuzzle(group, x, y, z) {
    const obj = new THREE.Object3D();
    obj.position.set(x, y, z);
    const flash = new THREE.Sprite(this.flashMaterial.clone());
    flash.material.opacity = 0;
    flash.scale.set(0.36, 0.36, 1);
    obj.add(flash);
    group.add(obj);
    return { obj, flash };
  }

  _finishModel(group, muzzle) {
    group.visible = false;
    group.traverse((o) => {
      if (o.isMesh) {
        o.castShadow = false;
        o.receiveShadow = false;
      }
    });
    return { group, muzzle: muzzle.obj, flash: muzzle.flash };
  }

  _buildModels() {
    this.models.pistol = this._makePistol();
    this.models.smg = this._makeSmg();
    this.models.shotgun = this._makeShotgun();
    this.models.rifle = this._makeRifle();
    this.models.lmg = this._makeLmg();
    for (const id of WEAPON_ORDER) this.viewScene.add(this.models[id].group);
  }

  _makePistol() {
    const g = new THREE.Group();
    this._box(g, 0.075, 0.072, 0.27, 'metal', 0, 0.035, -0.08);
    this._box(g, 0.082, 0.016, 0.24, 'steel', 0, 0.077, -0.08);
    this._cyl(g, 0.012, 0.012, 0.09, 'dark', 0, 0.035, -0.25);
    this._box(g, 0.06, 0.16, 0.085, 'dark', 0, -0.075, 0.015, -0.17);
    this._box(g, 0.05, 0.022, 0.06, 'metal', 0, -0.09, -0.055, -0.1);
    this._box(g, 0.012, 0.02, 0.02, 'steel', 0, 0.092, -0.2);
    this._box(g, 0.03, 0.018, 0.02, 'steel', 0, 0.092, 0.01);
    this._hands(g, [-0.02, -0.1, 0.0], [0.045, -0.11, 0.02], 0.88);
    const m = this._addMuzzle(g, 0, 0.035, -0.3);
    return this._finishModel(g, m);
  }

  _makeSmg() {
    const g = new THREE.Group();
    this._box(g, 0.1, 0.11, 0.38, 'metal', 0, 0.0, -0.08);
    this._box(g, 0.08, 0.045, 0.34, 'dark', 0, 0.075, -0.06);
    this._cyl(g, 0.014, 0.014, 0.2, 'dark', 0, 0.012, -0.35);
    this._cyl(g, 0.026, 0.026, 0.08, 'metal', 0, 0.012, -0.43);
    this._box(g, 0.05, 0.19, 0.075, 'dark', 0, -0.14, -0.07, 0.2);
    this._box(g, 0.05, 0.12, 0.055, 'dark', 0, -0.09, -0.23, -0.22);
    this._box(g, 0.045, 0.07, 0.17, 'metal', 0, -0.005, 0.19);
    this._box(g, 0.025, 0.04, 0.16, 'dark', 0, 0.0, 0.3);
    this._box(g, 0.012, 0.02, 0.02, 'steel', 0, 0.105, -0.2);
    this._hands(g, [-0.03, -0.11, -0.21], [0.045, -0.13, -0.02], 0.92);
    const m = this._addMuzzle(g, 0, 0.012, -0.49);
    return this._finishModel(g, m);
  }

  _makeShotgun() {
    const g = new THREE.Group();
    this._cyl(g, 0.019, 0.019, 0.56, 'dark', -0.023, 0.04, -0.27);
    this._cyl(g, 0.019, 0.019, 0.56, 'dark', 0.023, 0.04, -0.27);
    this._box(g, 0.1, 0.095, 0.22, 'metal', 0, 0.0, -0.02);
    this._box(g, 0.11, 0.055, 0.3, 'wood', 0, 0.055, -0.22);
    this._box(g, 0.07, 0.08, 0.2, 'woodLight', 0, -0.04, 0.16, -0.13);
    this._box(g, 0.075, 0.19, 0.1, 'wood', 0, -0.1, 0.26, -0.23);
    this._box(g, 0.012, 0.02, 0.02, 'steel', 0, 0.075, -0.38);
    this._hands(g, [-0.04, -0.08, -0.25], [0.05, -0.13, 0.1], 0.95);
    const m = this._addMuzzle(g, 0, 0.04, -0.58);
    return this._finishModel(g, m);
  }

  _makeRifle() {
    const g = new THREE.Group();
    this._box(g, 0.1, 0.12, 0.46, 'metal', 0, 0.0, -0.06);
    this._box(g, 0.075, 0.075, 0.28, 'woodLight', 0, 0.015, -0.33);
    this._cyl(g, 0.014, 0.014, 0.26, 'dark', 0, 0.025, -0.55);
    this._cyl(g, 0.025, 0.025, 0.09, 'metal', 0, 0.025, -0.67);
    this._box(g, 0.055, 0.2, 0.09, 'dark', 0, -0.15, -0.08, 0.32);
    this._box(g, 0.05, 0.12, 0.08, 'dark', 0, -0.1, 0.08, -0.2);
    this._box(g, 0.075, 0.12, 0.25, 'wood', 0, -0.02, 0.22);
    this._box(g, 0.065, 0.05, 0.16, 'wood', 0, 0.0, 0.34);
    this._box(g, 0.012, 0.02, 0.02, 'steel', 0, 0.085, -0.38);
    this._box(g, 0.03, 0.03, 0.05, 'steel', 0, 0.085, -0.02);
    this._hands(g, [-0.04, -0.09, -0.32], [0.05, -0.13, 0.04], 0.94);
    const m = this._addMuzzle(g, 0, 0.025, -0.73);
    return this._finishModel(g, m);
  }

  _makeLmg() {
    const g = new THREE.Group();
    this._box(g, 0.14, 0.16, 0.52, 'metal', 0, 0.0, -0.08);
    this._box(g, 0.11, 0.06, 0.36, 'dark', 0, 0.1, -0.05);
    this._cyl(g, 0.018, 0.018, 0.36, 'dark', 0, 0.03, -0.47);
    this._cyl(g, 0.032, 0.032, 0.12, 'metal', 0, 0.03, -0.64);
    this._box(g, 0.16, 0.16, 0.15, 'dark', 0.0, -0.15, -0.03);
    this._box(g, 0.055, 0.13, 0.08, 'dark', 0, -0.12, 0.13, -0.2);
    this._box(g, 0.08, 0.11, 0.25, 'wood', 0, -0.02, 0.28);
    this._box(g, 0.012, 0.1, 0.012, 'dark', -0.12, -0.12, -0.5, 0, 0, 0.5);
    this._box(g, 0.012, 0.1, 0.012, 'dark', 0.12, -0.12, -0.5, 0, 0, -0.5);
    this._box(g, 0.14, 0.03, 0.03, 'metal', 0, 0.13, -0.03);
    this._hands(g, [-0.05, -0.1, -0.34], [0.055, -0.14, 0.08], 1.0);
    const m = this._addMuzzle(g, 0, 0.03, -0.73);
    return this._finishModel(g, m);
  }

  reset() {
    this.inventory = {};
    for (const id of WEAPON_ORDER) {
      const def = WEAPONS[id];
      this.inventory[id] = {
        unlocked: id === 'pistol',
        ammo: id === 'pistol' ? def.mag : 0,
        reserve: id === 'pistol' ? def.reserve : 0,
      };
    }
    this.current = 'pistol';
    this.reloading = false;
    this.reloadT = 0;
    this.fireCd = 0;
    this.ads = 0;
    this.kick = 0;
    this.flashT = 0;
    this._showCurrent();
    this.camera.fov = this.baseFov;
    this.camera.updateProjectionMatrix();
  }

  setVisible(visible) {
    this.visible = visible;
    this._showCurrent();
  }

  _showCurrent() {
    for (const id of WEAPON_ORDER) {
      if (this.models[id]) this.models[id].group.visible = this.visible && id === this.current;
    }
    const m = this.models[this.current];
    if (m) {
      m.group.position.set(...WEAPONS[this.current].hipPos);
      m.group.rotation.set(0, 0, 0);
    }
  }

  get def() {
    return WEAPONS[this.current];
  }

  get ammo() {
    return this.inventory[this.current].ammo;
  }

  get reserve() {
    return this.inventory[this.current].reserve;
  }

  get isReloading() {
    return this.reloading;
  }

  unlock(id) {
    const inv = this.inventory[id];
    if (!inv) return false;
    const def = WEAPONS[id];
    inv.unlocked = true;
    inv.ammo = def.mag;
    inv.reserve = def.reserve;
    this.switchWeapon(id);
    return true;
  }

  refill(id = this.current, free = false) {
    const inv = this.inventory[id];
    const def = WEAPONS[id];
    if (!inv || !def) return false;
    if (inv.reserve >= def.maxReserve) return false;
    inv.reserve = def.maxReserve;
    return true;
  }

  addAmmo(id, amount) {
    const inv = this.inventory[id];
    if (!inv) return;
    inv.reserve = Math.min(WEAPONS[id].maxReserve, inv.reserve + amount);
  }

  switchWeapon(id) {
    if (!WEAPONS[id] || !this.inventory[id]?.unlocked) return false;
    if (this.current === id && !this.reloading) return false;
    this.current = id;
    this.reloading = false;
    this.reloadT = 0;
    this.fireCd = Math.max(this.fireCd, 0.22);
    this.ads = 0;
    this._showCurrent();
    return true;
  }

  cycle(direction = 1) {
    const unlocked = WEAPON_ORDER.filter((id) => this.inventory[id].unlocked);
    if (unlocked.length <= 1) return false;
    const idx = unlocked.indexOf(this.current);
    const next = unlocked[(idx + direction + unlocked.length) % unlocked.length];
    return this.switchWeapon(next);
  }

  switchToIndex(index) {
    const id = WEAPON_ORDER[index];
    if (id && this.inventory[id].unlocked) return this.switchWeapon(id);
    return false;
  }

  startReload() {
    if (this.reloading) return false;
    const inv = this.inventory[this.current];
    const def = this.def;
    if (inv.ammo >= def.mag || inv.reserve <= 0) return false;
    this.reloading = true;
    this.reloadT = 0;
    this.audio.reload();
    return true;
  }

  _finishReload() {
    const inv = this.inventory[this.current];
    const def = this.def;
    const need = def.mag - inv.ammo;
    const take = Math.min(need, inv.reserve);
    inv.ammo += take;
    inv.reserve -= take;
    this.reloading = false;
    this.reloadT = 0;
  }

  canFire() {
    return !this.reloading && this.fireCd <= 0;
  }

  fire() {
    if (this.reloading || this.fireCd > 0) return null;
    const inv = this.inventory[this.current];
    const def = this.def;
    if (inv.ammo <= 0) {
      if (this.emptyClickCd <= 0) {
        this.audio.dryFire();
        this.emptyClickCd = 0.28;
        if (inv.reserve > 0) this.startReload();
      }
      return null;
    }
    inv.ammo--;
    this.fireCd = 60 / def.rpm;
    this.lastFire = performance.now() / 1000;
    this.kick = Math.min(1.4, this.kick + 1);
    this.kickRot = Math.min(1.2, this.kickRot + def.recoil * 11);
    this.flashT = 0.055;
    this.audio.gunshot(def.sound);
    return {
      def,
      spread: THREE.MathUtils.lerp(def.spreadHip, def.spreadAds, this.ads),
      pellets: def.pellets,
    };
  }

  muzzleWorld(camera) {
    const model = this.models[this.current];
    if (!model) return this._muzzleWorld.set(0, 0, 0);
    model.group.updateWorldMatrix(true, true);
    this.viewScene.updateMatrixWorld(true);
    model.muzzle.getWorldPosition(this._localMuzzle);
    // viewScene has an identity camera at the origin, so this is camera-space.
    return camera.localToWorld(this._muzzleWorld.copy(this._localMuzzle));
  }

  update(dt, player, input) {
    this.fireCd = Math.max(0, this.fireCd - dt);
    this.emptyClickCd = Math.max(0, this.emptyClickCd - dt);
    if (this.reloading) {
      this.reloadT += dt;
      if (this.reloadT >= this.def.reloadTime) this._finishReload();
    }

    const wantAds = input.aimHeld && !this.reloading && !player.sprinting;
    this.ads = damp(this.ads, wantAds ? 1 : 0, 13, dt);
    this.kick = damp(this.kick, 0, 15, dt);
    this.kickRot = damp(this.kickRot, 0, 13, dt);

    const speed = Math.min(1, Math.hypot(player.velocity.x, player.velocity.z) / 5);
    this.bobT += dt * (1.5 + speed * 9);
    const bob = speed * (player.grounded ? 1 : 0.25);
    const bobX = Math.sin(this.bobT) * 0.011 * bob;
    const bobY = Math.abs(Math.cos(this.bobT)) * 0.009 * bob;

    const swayTargetX = THREE.MathUtils.clamp(-input.lookDX * 0.00055, -0.035, 0.035);
    const swayTargetY = THREE.MathUtils.clamp(-input.lookDY * 0.00045, -0.03, 0.03);
    this.swayX = damp(this.swayX, swayTargetX, 12, dt);
    this.swayY = damp(this.swayY, swayTargetY, 12, dt);

    const def = this.def;
    const model = this.models[this.current];
    if (!model) return;
    const hip = def.hipPos;
    const adsP = def.adsPos;
    const bx = THREE.MathUtils.lerp(hip[0], adsP[0], this.ads) + bobX + this.swayX * (1 - this.ads * 0.6);
    const by = THREE.MathUtils.lerp(hip[1], adsP[1], this.ads) + bobY + this.swayY * (1 - this.ads * 0.6);
    const bz = THREE.MathUtils.lerp(hip[2], adsP[2], this.ads) + this.kick * 0.045;

    let reloadDip = 0;
    let reloadTilt = 0;
    if (this.reloading) {
      const t = Math.min(1, this.reloadT / def.reloadTime);
      const s = Math.sin(t * Math.PI);
      reloadDip = s * 0.17;
      reloadTilt = s * 0.42;
    }

    model.group.position.set(bx, by - reloadDip, bz);
    model.group.rotation.set(
      -this.kickRot * 0.035 + reloadTilt * 0.4,
      this.swayX * 1.2 + this.ads * 0.0,
      reloadTilt + this.swayX * 1.8
    );

    this.flashT = Math.max(0, this.flashT - dt);
    const flash = model.flash;
    if (flash) {
      const on = this.flashT > 0;
      flash.material.opacity = on ? 1 : 0;
      flash.visible = on;
      if (on) {
        const s = 0.26 + Math.random() * 0.16;
        flash.scale.set(s, s, 1);
        flash.material.rotation = Math.random() * Math.PI * 2;
      }
    }

    const targetFov = this.baseFov - this.ads * 20 - (player.sprinting ? -3 : 0);
    if (Math.abs(this.camera.fov - targetFov) > 0.01) {
      this.camera.fov = damp(this.camera.fov, targetFov, 12, dt);
      this.camera.updateProjectionMatrix();
    }
  }
}
