import * as THREE from '../vendor/three.module.min.js';
import { buildWorld, disposeWorld, setWorldAudioHooks, MAP } from './map.js';
import { WEAPONS, getDef, makeWeaponInstance, buildWeaponModel } from './weapons.js';
import { ZombieManager } from './zombies.js';
import { Effects } from './effects.js';
import { audio } from './audio.js';
import { glowTexture } from './textures.js';

const SAVE_KEY = 'vertigo_deadfloor_v1';
const DEFAULT_SETTINGS = {
  quality: 'medium', sensitivity: 1.0, hudScale: 1.0, leftHanded: false,
  aimAssist: true, volume: 0.75, showFps: false, mapId: 'rooftop'
};
const PERK_INFO = {
  quickrevive: { name: 'Quick Revive', color: '#5ab0ff' },
  speedcola: { name: 'Speed Cola', color: '#6be87a' },
  doubletap: { name: 'Double Tap', color: '#ffb45c' },
  juggernog: { name: 'Juggernog', color: '#ff6a5e' }
};
const POWERUP_INFO = {
  maxammo: { color: 0x7dff9a, label: 'MAX AMMO' },
  instakill: { color: 0xff5a4f, label: 'INSTA-KILL' },
  double: { color: 0xffd24a, label: 'DOUBLE POINTS' }
};

function loadSave() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (raw) return JSON.parse(raw);
  } catch {}
  return {};
}
function writeSave(data) {
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(data)); } catch {}
}

export class Game {
  constructor(canvas) {
    this.canvas = canvas;
    const saved = loadSave();
    this.settings = { ...DEFAULT_SETTINGS, ...(saved.settings || {}) };
    this.records = { highScore: 0, highestRound: 0, totalKills: 0, gamesPlayed: 0, bestKills: 0, ...(saved.records || {}) };
    this.ui = null;
    this.audio = audio;

    // renderer
    const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', alpha: false, stencil: false, depth: true });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.22;
    renderer.shadowMap.enabled = false;
    renderer.shadowMap.type = THREE.PCFShadowMap;
    this.renderer = renderer;

    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(75, 1, 0.05, 240);
    this.camera.rotation.order = 'YXZ';
    this.scene.add(this.camera);

    // view model root attached to camera
    this.viewRoot = new THREE.Group();
    this.camera.add(this.viewRoot);
    this.weaponGroup = null;
    this.switchAnim = null;
    this.switchLower = 0;
    this.muzzleT = 0;
    this.viewKickZ = 0;
    this.viewKickRot = 0;
    this.viewSwayX = 0;
    this.viewSwayY = 0;
    this.adsT = 0;

    // viewmodel fill light (subtle, only lights nearby geometry)
    this.viewLight = new THREE.PointLight(0xbfd4ff, 2.4, 3.2, 2);
    this.viewLight.position.set(0.25, 0.25, 0.15);
    this.camera.add(this.viewLight);

    // flashlight
    this.flashlight = new THREE.SpotLight(0xfff0d8, 56, 38, 0.6, 0.62, 1.45);
    this.flashlight.position.set(0, 0, 0);
    this.flashlight.target.position.set(0, 0, -1);
    this.camera.add(this.flashlight);
    this.camera.add(this.flashlight.target);

    this.world = buildWorld(this.scene, this.settings.quality, this.settings.mapId || 'rooftop');
    setWorldAudioHooks({ powerOn: () => {} });
    this.effects = new Effects(this);
    this.zombies = new ZombieManager(this);

    this.state = 'menu';
    this.time = 0;
    this.menuT = 0;
    this.round = 0;
    this.roundActive = false;
    this.zombiesToSpawn = 0;
    this.spawnTimer = 0;
    this.spawnInterval = 1.5;
    this.bossPending = 0;
    this.bossTimer = 0;
    this.bossTier = 1;
    this.intermission = 0;
    this.lastBarrierIdx = -1;
    this.roundSpawnCount = 0;
    this.grenades = [];
    this.grenadeCd = 0;
    this.powerups = [];
    this.currentInteract = null;
    this.currentPrompt = null;
    this.gameOverT = 0;
    this.fps = 60;
    this.frameCount = 0;
    this.fpsAccum = 0;
    this.resScale = 1;

    this.input = {
      moveX: 0, moveY: 0, lookDX: 0, lookDY: 0,
      fire: false, firePressed: false, adsPressed: false, reloadPressed: false,
      jumpPressed: false, crouchPressed: false, switchPressed: false,
      grenadePressed: false, interactPressed: false, interactHeld: false
    };

    this.player = this.makePlayer();
    this.camPos = new THREE.Vector3();
    this.tmpV = new THREE.Vector3();
    this.tmpV2 = new THREE.Vector3();
    this.tmpQ = new THREE.Quaternion();

    this.applyQuality(this.settings.quality, true);
    this.resize();
    audio.setVolume(this.settings.volume);
    this.enterMenu();
  }

  makePlayer() {
    const sp = (this.world && this.world.spawn) || MAP.SPAWN;
    return {
      x: sp.x, y: sp.y || 0, z: sp.z, yaw: sp.yaw || 0, pitch: 0,
      vy: 0, grounded: true, crouch: false, eyeY: 1.7, bobPhase: 0, bobAmt: 0, moveAmt: 0, stepT: 0,
      health: 100, maxHealth: 100, points: 500, score: 0,
      weapons: [makeWeaponInstance('m1911')], current: 0,
      perks: { quickrevive: false, speedcola: false, doubletap: false, juggernog: false },
      qrBought: 0, grenades: 2, ads: false, kills: 0, roundsSurvived: 0,
      recoilPitch: 0, recoilYaw: 0, fov: 75, lastDamageT: -99, invulnT: 0,
      fireCooldown: 0, reloadT: 0, reloadTotal: 0, dryFired: false,
      repairCd: 0, papTimer: 0, shake: 0, instakillT: 0, doublePointsT: 0,
      dead: false, killedByBoss: false, hitFlash: 0
    };
  }

  save() {
    writeSave({ settings: this.settings, records: this.records });
  }

  // ===================== SETTINGS / RENDERER =====================
  applyQuality(q, initial = false) {
    this.settings.quality = q;
    this.world.setQuality(q);
    const high = q === 'high';
    this.renderer.shadowMap.enabled = high;
    this.world.dirLight.castShadow = high;
    if (this.world.dirLight.shadow.map) { this.world.dirLight.shadow.map.dispose(); this.world.dirLight.shadow.map = null; }
    this.scene.traverse(o => { if (o.isMesh && o.material) { const mats = Array.isArray(o.material) ? o.material : [o.material]; for (const m of mats) m.needsUpdate = true; } });
    this.resScale = 1;
    this.applyPixelRatio();
    if (!initial) this.save();
  }

  qualityDpr() {
    const dpr = window.devicePixelRatio || 1;
    const q = this.settings.quality;
    const cap = q === 'low' ? 1.0 : q === 'medium' ? 1.4 : 2.0;
    return Math.min(dpr, cap);
  }

  applyPixelRatio() {
    const base = this.qualityDpr() * this.resScale;
    this.renderer.setPixelRatio(Math.max(0.6, base));
    this.renderer.setSize(window.innerWidth, window.innerHeight, false);
  }

  resize() {
    const w = window.innerWidth, h = window.innerHeight;
    this.camera.aspect = w / h;
    // slightly wider vertical FOV on narrow portrait screens so the view is usable
    this.portrait = h > w * 1.15;
    this.camera.updateProjectionMatrix();
    this.applyPixelRatio();
  }

  setSetting(key, value) {
    if (key === 'quality') { this.settings.quality = value; this.applyQuality(value); return; }
    this.settings[key] = value;
    if (key === 'volume') audio.setVolume(value);
    if (key === 'showFps' && this.ui) this.ui.syncFpsVisibility(this);
    this.save();
  }

  zombieCap() {
    const q = this.settings.quality;
    return q === 'low' ? 12 : q === 'medium' ? 18 : 24;
  }

  // ===================== MENU / GAME FLOW =====================
  enterMenu() {
    this.state = 'menu';
    this.menuT = 0;
    if (this.weaponGroup) { this.viewRoot.remove(this.weaponGroup); this.weaponGroup = null; }
    this.viewRoot.visible = false;
    for (const g of this.grenades) this.scene.remove(g.mesh);
    this.grenades.length = 0;
    for (const p of this.powerups) this.scene.remove(p.group);
    this.powerups.length = 0;
    this.world.reset();
    this.zombies.reset();
    this.effects.reset();
    audio.stopAmbient();
    this.camera.fov = 58;
    this.camera.updateProjectionMatrix();
    this.positionMenuCamera(0);
    this.flashlight.intensity = 0;
    this.input.fire = false; this.input.moveX = 0; this.input.moveY = 0; this.input.interactHeld = false;
    if (this.ui) this.ui.showMenu(this);
  }

  selectMap(id) {
    if (this.state !== 'menu' || !id || (this.world && this.world.id === id)) return;
    for (const g of this.grenades) this.scene.remove(g.mesh);
    this.grenades.length = 0;
    for (const p of this.powerups) this.scene.remove(p.group);
    this.powerups.length = 0;
    this.zombies.reset();
    this.effects.reset();
    disposeWorld(this.scene, this.world);
    this.settings.mapId = id;
    this.world = buildWorld(this.scene, this.settings.quality, id);
    setWorldAudioHooks({ powerOn: () => {} });
    this.player = this.makePlayer();
    this.world.reset();
    this.menuT = 0;
    this.positionMenuCamera(0);
    this.save();
    if (this.ui) this.ui.syncMapSelection(this);
  }

  positionMenuCamera(t = this.menuT) {
    const mc = (this.world && this.world.menuCamera) || { radius: 27, height: 12.5, target: [0, 1.2, 2] };
    const a = t * 0.09 + 0.6;
    const r = mc.radius;
    const x = mc.target[0] + Math.sin(a) * r;
    const z = mc.target[2] + Math.cos(a) * r * 0.72;
    this.camera.position.set(x, mc.height + Math.sin(a * 1.7) * 1.5, z);
    this.camera.lookAt(mc.target[0], mc.target[1], mc.target[2]);
    this.camera.rotation.z = 0;
  }

  startGame() {
    audio.init();
    audio.startAmbient();
    this.world.reset();
    this.zombies.reset();
    this.effects.reset();
    for (const g of this.grenades) this.scene.remove(g.mesh);
    this.grenades.length = 0;
    for (const p of this.powerups) this.scene.remove(p.group);
    this.powerups.length = 0;
    this.player = this.makePlayer();
    this.player.grenades = 2;
    this.time = 0;
    this.gameOverT = 0;
    this.lastBarrierIdx = -1;
    this.currentInteract = null; this.currentPrompt = null;
    this.switchAnim = null; this.switchLower = 0;
    this.muzzleT = 0; this.viewKickZ = 0; this.viewKickRot = 0;
    this.adsT = 0;
    this.flashlight.intensity = 56;
    this.setViewmodel();
    this.state = 'playing';
    this.input.fire = false; this.input.firePressed = false; this.input.interactHeld = false;
    if (this.ui) this.ui.onGameStart(this);
    this.startRound(1);
  }

  startRound(r) {
    this.round = r;
    this.roundActive = true;
    this.zombiesToSpawn = this.zombiesForRound(r);
    this.spawnTimer = 2.0;
    this.spawnInterval = Math.max(0.55, 2.0 - r * 0.11);
    this.bossTier = Math.floor(r / 10);
    this.bossPending = (r % 10 === 0) ? (r % 20 === 0 ? 2 : 1) : 0;
    this.bossTimer = 2.6;
    this.roundSpawnCount = 0;
    audio.roundStart(r);
    if (r > 1 && r % 5 === 0) {
      if (this.player.grenades < 2) {
        this.player.grenades = Math.min(2, this.player.grenades + 1);
        this.popup('GRENADE RESUPPLY +1', 'info');
      }
    }
    if (r > this.records.highestRound) { this.records.highestRound = r; this.save(); }
    if (this.ui) this.ui.roundBanner(r, this.bossPending > 0);
  }

  zombiesForRound(r) {
    let n = Math.round(5 + r * 2.2);
    if (r > 10) n += (r - 10) * 2;
    return Math.min(95, n);
  }

  endRound() {
    this.roundActive = false;
    this.intermission = 4.6;
    this.player.roundsSurvived = Math.max(this.player.roundsSurvived, this.round);
    this.addPoints(100, 'round');
    audio.roundEnd();
    if (this.ui) this.ui.announce(`ROUND ${this.round} SURVIVED`, `+100 POINTS  •  NEXT: ROUND ${this.round + 1}`);
  }

  gameOver() {
    if (this.state === 'gameover') return;
    this.state = 'gameover';
    this.gameOverT = 0;
    const p = this.player;
    p.dead = true;
    p.ads = false;
    this.records.gamesPlayed++;
    const newHigh = p.score > this.records.highScore;
    if (newHigh) this.records.highScore = p.score;
    if (this.round > this.records.highestRound) this.records.highestRound = this.round;
    this.records.totalKills += p.kills;
    if (p.kills > this.records.bestKills) this.records.bestKills = p.kills;
    this.save();
    audio.gameOver();
    audio.stopAmbient();
    this.input.fire = false;
    if (this.ui) this.ui.showGameOver({
      score: p.score, kills: p.kills, round: this.round, survived: p.roundsSurvived,
      highScore: this.records.highScore, newHigh, bestKills: this.records.bestKills
    });
  }

  // ===================== HELPERS =====================
  getWeapon() { return this.player.weapons[this.player.current]; }
  getWeaponDef() { return getDef(this.getWeapon()); }

  addPoints(n, reason = '') {
    if (n <= 0) return 0;
    let amt = n;
    if (this.player.doublePointsT > 0) amt *= 2;
    amt = Math.round(amt);
    this.player.points += amt;
    this.player.score += amt;
    if (this.ui) this.ui.pointsGain(amt, reason);
    return amt;
  }

  spendPoints(cost) {
    if (this.player.points < cost) return false;
    this.player.points -= cost;
    return true;
  }

  popup(text, kind = 'info') {
    if (this.ui) this.ui.popup(text, kind);
  }

  announce(title, sub = '') {
    if (this.ui) this.ui.announce(title, sub);
  }

  shakeCamera(amount) {
    this.player.shake = Math.min(1.0, Math.max(this.player.shake, amount));
  }

  // ===================== MAIN UPDATE =====================
  tick(dt) {
    if (this.state === 'paused') return;
    dt = Math.min(dt, 0.05);
    if (this.state === 'playing') {
      this.time += dt;
      this.handleInput(dt);
      this.updatePlayer(dt);
      this.applyAimAssist(dt);
      this.updateCamera(dt);
      this.updateWeapon(dt);
      this.updateInteractions(dt);
      this.updateRound(dt);
      this.zombies.update(dt);
      this.updateBox(dt);
      this.updateGrenades(dt);
      this.updatePowerups(dt);
      this.world.update(dt, this);
      this.effects.update(dt);
      if (this.world.elevator && this.world.elevator.justArrived) audio.elevatorDing();
      this.updateViewModel(dt);
      this.updatePerformance(dt);
    } else if (this.state === 'menu') {
      this.menuT += dt;
      this.updateMenuCamera(dt);
      this.world.update(dt, this);
      this.effects.update(dt);
      this.camera.updateMatrixWorld();
    } else if (this.state === 'gameover') {
      this.gameOverT += dt;
      this.world.update(dt, this);
      this.effects.update(dt);
      const p = this.player;
      // camera sinks and rolls during game over
      const k = Math.min(1, this.gameOverT / 1.4);
      this.camera.position.y = p.y + p.eyeY * (1 - k * 0.82);
      this.camera.rotation.z = k * 0.55;
      this.camera.rotation.x = p.pitch * (1 - k) + 0.12 * k;
      this.viewRoot.visible = false;
    }
    // consume look + pressed flags
    this.input.lookDX = 0; this.input.lookDY = 0;
    this.input.firePressed = false; this.input.adsPressed = false; this.input.reloadPressed = false;
    this.input.jumpPressed = false; this.input.crouchPressed = false; this.input.switchPressed = false;
    this.input.grenadePressed = false; this.input.interactPressed = false;
    if (this.ui) this.ui.sync(this);
    this.renderer.render(this.scene, this.camera);
  }

  updateMenuCamera(dt) {
    this.positionMenuCamera(this.menuT);
  }

  updatePerformance(dt) {
    this.frameCount++;
    this.fpsAccum += dt;
    if (this.fpsAccum >= 1.0) {
      this.fps = this.frameCount / this.fpsAccum;
      this.frameCount = 0; this.fpsAccum = 0;
      // adaptive resolution when the device struggles
      if (this.fps < 42 && this.resScale > 0.62 && !document.hidden) {
        this.resScale = Math.max(0.6, this.resScale - 0.12);
        this.applyPixelRatio();
      }
    }
  }

  // ===================== INPUT / PLAYER =====================
  handleInput(dt) {
    const p = this.player, inp = this.input;
    const sens = 0.0052 * this.settings.sensitivity * (p.ads ? 0.62 : 1);
    p.yaw -= inp.lookDX * sens;
    p.pitch -= inp.lookDY * sens;
    p.pitch = Math.max(-1.35, Math.min(1.35, p.pitch));
    if (inp.adsPressed && p.papTimer <= 0 && !this.switchAnim) {
      p.ads = !p.ads;
    }
    if (inp.crouchPressed) p.crouch = !p.crouch;
    if (inp.jumpPressed && p.grounded) {
      p.crouch = false;
      p.grounded = false;
      p.vy = 5.2;
      p.y += 0.03;
      audio.jump();
    }
    if (inp.switchPressed) this.switchWeapon();
    if (inp.reloadPressed) this.startReload();
    if (inp.grenadePressed) this.throwGrenade();
  }

  updatePlayer(dt) {
    const p = this.player, inp = this.input, world = this.world;
    p.fireCooldown = Math.max(0, p.fireCooldown - dt);
    p.repairCd = Math.max(0, p.repairCd - dt);
    p.invulnT = Math.max(0, p.invulnT - dt);
    p.instakillT = Math.max(0, p.instakillT - dt);
    p.doublePointsT = Math.max(0, p.doublePointsT - dt);
    this.grenadeCd = Math.max(0, this.grenadeCd - dt);
    p.hitFlash = Math.max(0, p.hitFlash - dt);
    // health regeneration after a few seconds without damage
    if (this.time - p.lastDamageT > 3.5 && p.health < p.maxHealth) {
      p.health = Math.min(p.maxHealth, p.health + 32 * dt);
    }
    // crouch eye height
    const targetEye = p.crouch ? 1.08 : 1.7;
    p.eyeY += (targetEye - p.eyeY) * Math.min(1, dt * 11);

    let mx = inp.moveX, my = inp.moveY;
    let mag = Math.hypot(mx, my);
    if (mag > 1) { mx /= mag; my /= mag; mag = 1; }
    p.moveAmt += (mag - p.moveAmt) * Math.min(1, dt * 10);

    let speed = 4.6;
    if (p.crouch) speed = 2.5;
    if (p.ads) speed = Math.min(speed, 2.9);
    if (mag > 0.9 && my > 0.45 && !p.ads && !p.crouch) speed = 5.5;
    if (p.reloadT > 0) speed *= 0.92;

    const sy = Math.sin(p.yaw), cy = Math.cos(p.yaw);
    const dx = (-sy * my + cy * mx) * speed * dt;
    const dz = (-cy * my - sy * mx) * speed * dt;
    const bodyH = p.crouch ? 1.28 : 1.7;
    const tryAxis = (nx, nz) => {
      if (world.collidesAt(nx, nz, p.y, 0.36, bodyH)) return false;
      if (p.grounded && world.floorAt(nx, nz, p.y, 0.55) === null) return false;
      return true;
    };
    if (mag > 0.01) {
      if (dx !== 0 && tryAxis(p.x + dx, p.z)) p.x += dx;
      if (dz !== 0 && tryAxis(p.x, p.z + dz)) p.z += dz;
    }

    // vertical motion
    if (p.grounded) {
      const support = world.floorAt(p.x, p.z, p.y, 0.55);
      if (support === null || p.y - support > 0.55) { p.grounded = false; p.vy = 0; }
      else p.y = support;
    } else {
      p.vy -= 15.5 * dt;
      p.y += p.vy * dt;
      const ground = world.floorBelow(p.x, p.z, p.y);
      if (ground !== null && p.y <= ground + 0.001 && p.vy <= 0) {
        const fallV = p.vy;
        p.y = ground; p.vy = 0; p.grounded = true;
        audio.land();
        if (fallV < -7) this.shakeCamera(0.18);
      }
    }

    // head bob & footsteps
    if (p.grounded && mag > 0.1) {
      p.bobPhase += dt * (5.5 + speed * 1.05);
      p.stepT -= dt * (speed / 4.6);
      if (p.stepT <= 0) { p.stepT = 0.43; audio.step(); }
    } else {
      p.stepT = 0;
    }
  }

  applyAimAssist(dt) {
    if (!this.settings.aimAssist) return;
    const p = this.player, inp = this.input;
    if (!(p.ads || inp.fire || inp.firePressed)) return;
    if (Math.abs(inp.lookDX) + Math.abs(inp.lookDY) > 1.5) return;
    const eyeX = p.x, eyeY = p.y + p.eyeY, eyeZ = p.z;
    const cp = Math.cos(p.pitch), sp = Math.sin(p.pitch), sy = Math.sin(p.yaw), cy = Math.cos(p.yaw);
    const fx = -sy * cp, fy = sp, fz = -cy * cp;
    let best = null, bestAng = 0.075, bestYaw = 0, bestPitch = 0;
    for (const z of this.zombies.zombies) {
      if (z.dead) continue;
      const tx = z.x - eyeX, ty = z.y + z.height * 0.62 - eyeY, tz = z.z - eyeZ;
      const d = Math.hypot(tx, ty, tz);
      if (d > 34 || d < 1.2) continue;
      const dot = (tx * fx + ty * fy + tz * fz) / d;
      if (dot < 0.85) continue;
      const ang = Math.acos(Math.min(1, dot));
      if (ang < bestAng) {
        bestAng = ang; best = z;
        bestYaw = Math.atan2(-tx, -tz);
        bestPitch = Math.atan2(ty, Math.hypot(tx, tz));
      }
    }
    if (best) {
      const k = Math.min(1, dt * 3.4 * (1 - (bestAng / 0.075) * 0.5));
      let dy = bestYaw - p.yaw;
      while (dy > Math.PI) dy -= Math.PI * 2;
      while (dy < -Math.PI) dy += Math.PI * 2;
      p.yaw += dy * k;
      p.pitch += (bestPitch - p.pitch) * k;
    }
  }

  updateCamera(dt) {
    const p = this.player;
    p.recoilPitch *= Math.exp(-dt * 7.5);
    p.recoilYaw *= Math.exp(-dt * 7.5);
    p.shake *= Math.exp(-dt * 6.5);
    if (p.shake < 0.001) p.shake = 0;
    const sh = p.shake;
    const shPitch = (Math.random() - 0.5) * 0.065 * sh;
    const shYaw = (Math.random() - 0.5) * 0.065 * sh;
    const shRoll = (Math.random() - 0.5) * 0.04 * sh;
    const bobY = p.grounded ? Math.sin(p.bobPhase * 2) * 0.028 * p.moveAmt : 0;
    this.camera.position.set(p.x, p.y + p.eyeY + bobY, p.z);
    const strafeRoll = -(this.input.moveX || 0) * 0.012;
    this.camera.rotation.set(
      p.pitch + p.recoilPitch + shPitch,
      p.yaw + p.recoilYaw + shYaw,
      strafeRoll + Math.sin(p.bobPhase) * 0.004 * p.moveAmt + shRoll
    );
    const baseFov = this.portrait ? 80 : 75;
    const targetFov = p.ads ? 52 : baseFov;
    p.fov += (targetFov - p.fov) * Math.min(1, dt * 13);
    this.camera.fov = p.fov;
    this.camera.updateProjectionMatrix();
    this.camera.updateMatrixWorld(true);
  }

  setViewmodel() {
    if (this.weaponGroup) { this.viewRoot.remove(this.weaponGroup); this.weaponGroup = null; }
    const inst = this.getWeapon();
    if (!inst) return;
    const g = buildWeaponModel(inst.id, inst.upgraded);
    const mag = g.userData.mag;
    if (mag) mag.userData.basePos = mag.position.clone();
    this.weaponGroup = g;
    this.viewRoot.add(g);
    this.viewRoot.visible = true;
  }

  updateViewModel(dt) {
    if (!this.weaponGroup) return;
    const p = this.player, def = this.getWeaponDef();
    const targetAds = (p.ads && p.reloadT <= 0 && !this.switchAnim && p.papTimer <= 0) ? 1 : 0;
    this.adsT += (targetAds - this.adsT) * Math.min(1, dt * 12);
    const lx = this.input.lookDX, ly = this.input.lookDY;
    const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
    this.viewSwayX += (clamp(-lx * 0.0007, -0.03, 0.03) - this.viewSwayX) * Math.min(1, dt * 9);
    this.viewSwayY += (clamp(ly * 0.0007, -0.03, 0.03) - this.viewSwayY) * Math.min(1, dt * 9);
    this.viewKickZ += (-this.viewKickZ) * Math.min(1, dt * 14);
    this.viewKickRot += (-this.viewKickRot) * Math.min(1, dt * 14);

    let hx = 0.27, hy = -0.25, hz = -0.46, ax = 0.0, ay = -0.15, az = -0.34;
    if (def.id === 'm1911') { hx = 0.24; hy = -0.225; hz = -0.42; ay = -0.13; az = -0.34; }
    else if (def.id === 'rpd') { hx = 0.26; hy = -0.275; hz = -0.44; ay = -0.16; az = -0.3; }
    else if (def.id === 'raygun') { hx = 0.25; hy = -0.235; hz = -0.42; ay = -0.14; az = -0.32; }
    else if (def.id === 'spas12') { ay = -0.145; az = -0.32; }

    const k = this.adsT;
    const adsK = k * k * (3 - 2 * k);
    let x = hx + (ax - hx) * adsK + this.viewSwayX * (1 - adsK * 0.6) + Math.sin(p.bobPhase) * 0.012 * p.moveAmt * (1 - adsK * 0.75);
    let y = hy + (ay - hy) * adsK + this.viewSwayY * (1 - adsK * 0.6) - Math.abs(Math.cos(p.bobPhase)) * 0.011 * p.moveAmt * (1 - adsK * 0.75);
    let z = hz + (az - hz) * adsK + this.viewKickZ;
    let rx = this.viewKickRot + this.viewSwayY * 1.2;
    let ry = -this.viewSwayX * 1.2;
    let rz = 0;

    if (p.reloadT > 0) {
      const rk = 1 - p.reloadT / p.reloadTotal;
      const s = Math.sin(Math.PI * Math.min(1, rk));
      y -= s * 0.13; rx -= s * 0.55; rz += s * 0.45;
      const mag = this.weaponGroup.userData.mag;
      if (mag && mag.userData.basePos) {
        mag.position.y = mag.userData.basePos.y - Math.sin(Math.PI * Math.min(1, rk * 1.3)) * 0.14;
        mag.visible = !(rk > 0.28 && rk < 0.62);
      }
    }
    if (this.switchLower > 0) {
      const s = this.switchLower;
      y -= s * 0.42; rx -= s * 0.85; z -= s * 0.05;
    }
    if (p.papTimer > 0) {
      const s = Math.min(1, (2.2 - p.papTimer) / 0.28, p.papTimer / 0.28);
      y -= s * 0.5; rx -= s * 0.9;
    }
    this.viewRoot.position.set(x, y, z);
    this.viewRoot.rotation.set(rx, ry, rz);

    const ud = this.weaponGroup.userData;
    if (this.muzzleT > 0) {
      ud.flash.visible = true;
      ud.flash.rotation.z = Math.random() * 6.28;
      const sc = (def.id === 'spas12' ? 1.9 : def.id === 'rpd' ? 1.45 : def.id === 'raygun' ? 1.3 : 1) * (0.8 + Math.random() * 0.45);
      ud.flash.scale.setScalar(sc);
      ud.flashMat.opacity = 1;
      if (def.id === 'raygun') ud.flashMat.color.setHex(0x9dffb8);
      else ud.flashMat.color.setHex(0xffffff);
    } else {
      ud.flash.visible = false;
    }
  }

  // ===================== WEAPONS =====================
  updateWeapon(dt) {
    const p = this.player, inp = this.input;
    this.muzzleT = Math.max(0, this.muzzleT - dt);
    if (this.switchAnim) this.updateSwitch(dt);
    if (p.papTimer > 0) {
      p.papTimer -= dt;
      if (p.papTimer <= 0) this.finishPap();
      return;
    }
    if (p.reloadT > 0) {
      p.reloadT -= dt;
      if (p.reloadT <= 0) this.finishReload();
      return;
    }
    if (this.switchAnim) return;
    const inst = this.getWeapon(), def = this.getWeaponDef();
    const wantFire = def.auto ? (inp.fire || inp.firePressed) : inp.firePressed;
    if (wantFire && p.fireCooldown <= 0) {
      if (inst.ammo > 0) this.shoot();
      else {
        if (!p.dryFired) { audio.empty(); p.dryFired = true; }
        this.startReload();
      }
    }
    if (!inp.fire && !inp.firePressed) p.dryFired = false;
  }

  startReload() {
    const p = this.player;
    if (p.reloadT > 0 || this.switchAnim || p.papTimer > 0) return;
    const inst = this.getWeapon(), def = this.getWeaponDef();
    if (inst.ammo >= def.mag || inst.reserve <= 0) return;
    p.reloadTotal = def.reload * (p.perks.speedcola ? 0.55 : 1);
    p.reloadT = p.reloadTotal;
    p.ads = false;
    audio.reload(inst.id, inst.upgraded);
  }

  finishReload() {
    const p = this.player, inst = this.getWeapon(), def = this.getWeaponDef();
    const need = def.mag - inst.ammo;
    const take = Math.min(need, inst.reserve);
    inst.ammo += take; inst.reserve -= take;
    p.reloadT = 0;
    this.resetMag();
  }

  resetMag() {
    if (!this.weaponGroup) return;
    const mag = this.weaponGroup.userData.mag;
    if (mag && mag.userData.basePos) {
      mag.position.copy(mag.userData.basePos);
      mag.visible = true;
    }
  }

  switchWeapon() {
    const p = this.player;
    if (this.switchAnim || p.papTimer > 0) return;
    if (p.weapons.length < 2) {
      this.popup('NO SECOND WEAPON', 'warn');
      audio.denied();
      return;
    }
    if (p.reloadT > 0) { p.reloadT = 0; this.resetMag(); }
    p.ads = false;
    this.switchAnim = { phase: 'down', t: 0, target: 1 - p.current };
  }

  updateSwitch(dt) {
    const p = this.player, sw = this.switchAnim;
    if (!sw) return;
    if (sw.phase === 'down') {
      sw.t += dt / 0.2;
      this.switchLower = Math.min(1, sw.t);
      if (sw.t >= 1) {
        if (sw.target !== null && sw.target !== undefined) p.current = sw.target;
        this.setViewmodel();
        sw.phase = 'up'; sw.t = 1;
      }
    } else {
      sw.t -= dt / 0.24;
      this.switchLower = Math.max(0, sw.t);
      if (sw.t <= 0) { this.switchLower = 0; this.switchAnim = null; }
    }
  }

  equipWeapon(id, upgraded = false) {
    const p = this.player;
    const inst = makeWeaponInstance(id, upgraded);
    if (p.weapons.length < 2) {
      p.weapons.push(inst);
      p.current = p.weapons.length - 1;
    } else {
      p.weapons[p.current] = inst;
    }
    p.reloadT = 0; p.ads = false; p.fireCooldown = 0.15;
    this.setViewmodel();
    this.switchLower = 1;
    this.switchAnim = { phase: 'up', t: 1, target: null };
  }

  rayZombie(origin, dir, z, maxDist) {
    const r = z.radius * 1.08;
    const ox = origin.x - z.x, oz = origin.z - z.z;
    const a = dir.x * dir.x + dir.z * dir.z;
    if (a < 1e-7) return null;
    const b = ox * dir.x + oz * dir.z;
    const c = ox * ox + oz * oz - r * r;
    let t;
    if (c < 0) t = 0.01;
    else {
      const disc = b * b - a * c;
      if (disc < 0) return null;
      t = (-b - Math.sqrt(disc)) / a;
      if (t < 0) return null;
    }
    if (t > maxDist) return null;
    const y = origin.y + dir.y * t;
    if (y < z.y + 0.05 || y > z.y + z.height) return null;
    return { t, point: new THREE.Vector3(origin.x + dir.x * t, y, origin.z + dir.z * t) };
  }

  shoot() {
    const p = this.player, inst = this.getWeapon(), def = this.getWeaponDef();
    const rateMul = p.perks.doubletap ? 1.33 : 1;
    p.fireCooldown = 60 / (def.rpm * rateMul);
    inst.ammo--;
    this.muzzleT = 0.055;
    audio.gunshot(def.id, inst.upgraded);

    const yawEff = p.yaw + p.recoilYaw, pitchEff = p.pitch + p.recoilPitch;
    const cp = Math.cos(pitchEff), sp = Math.sin(pitchEff), sy = Math.sin(yawEff), cy = Math.cos(yawEff);
    const fwd = new THREE.Vector3(-sy * cp, sp, -cy * cp);
    const right = new THREE.Vector3(cy, 0, -sy);
    const up = new THREE.Vector3().crossVectors(right, fwd).normalize();
    const origin = new THREE.Vector3(p.x, p.y + p.eyeY, p.z);
    const muzzle = new THREE.Vector3();
    if (this.weaponGroup && this.weaponGroup.userData.muzzle) this.weaponGroup.userData.muzzle.getWorldPosition(muzzle);
    else muzzle.copy(origin).addScaledVector(fwd, 0.5);

    let spread = p.ads ? def.adsSpread : def.spread;
    if (p.moveAmt > 0.2) spread *= 1 + p.moveAmt * (p.ads ? 0.35 : 0.85);
    if (p.crouch) spread *= 0.75;
    if (!p.grounded) spread *= 1.6;

    this.effects.muzzleFlash(muzzle, def.id === 'spas12' ? 38 : def.id === 'raygun' ? 30 : 24);
    const dmgBase = def.damage * (p.perks.doubletap ? 1.12 : 1);
    let anyHit = false, anyKill = false, anyHead = false, directSplash = null;
    const tracerColor = def.id === 'raygun' ? 0x66ffa0 : inst.upgraded ? 0x9ff0ff : 0xffe08a;

    for (let i = 0; i < def.pellets; i++) {
      const ang = Math.random() * Math.PI * 2;
      const rad = Math.sqrt(Math.random()) * spread;
      const dir = new THREE.Vector3().copy(fwd).addScaledVector(right, Math.cos(ang) * rad).addScaledVector(up, Math.sin(ang) * rad).normalize();
      const wall = this.world.raycast(origin, dir, def.range);
      let bestZ = null, bestT = wall.dist, bestHit = null;
      for (const z of this.zombies.zombies) {
        if (z.dead) continue;
        const hit = this.rayZombie(origin, dir, z, bestT);
        if (hit) { bestZ = z; bestT = hit.t; bestHit = hit.point; }
      }
      if (bestZ) {
        anyHit = true;
        let dmg = dmgBase;
        if (p.instakillT > 0) dmg = 99999;
        const res = this.hurtZombie(bestZ, dmg, bestHit, dir, { source: 'bullet', hitPoints: true });
        if (res) { if (res.killed) anyKill = true; if (res.head) anyHead = true; }
        this.effects.blood(bestHit, dir, def.id === 'spas12' ? 5 : 8, !!(res && res.killed));
        if (def.splash && !directSplash) directSplash = bestHit.clone();
        if (i < 4 || def.pellets === 1) this.effects.tracer(muzzle, bestHit, tracerColor);
      } else {
        const hp = new THREE.Vector3().copy(origin).addScaledVector(dir, wall.dist);
        if (wall.collider && i < 3) this.effects.sparks(hp, 3, [0.8, 0.8, 0.9], 1.6);
        if (def.splash && !directSplash) directSplash = hp.clone();
        if (i < 3 || def.pellets === 1) this.effects.tracer(muzzle, hp, tracerColor);
      }
    }

    if (def.splash && directSplash) this.raygunSplash(directSplash, def);

    // recoil & feel
    const rk = def.recoil * (p.ads ? 0.72 : 1) * (p.crouch ? 0.82 : 1);
    p.recoilPitch = Math.min(0.5, p.recoilPitch + rk);
    p.recoilYaw += (Math.random() - 0.5) * rk * 0.7;
    this.viewKickZ += def.id === 'spas12' ? 0.085 : def.id === 'rpd' ? 0.04 : 0.05;
    this.viewKickRot += rk * 1.5;
    p.fov = Math.min(p.fov + (def.id === 'spas12' ? 2.6 : def.id === 'raygun' ? 1.8 : 0.7), 92);
    if (def.id === 'spas12' || def.id === 'raygun') this.shakeCamera(def.id === 'spas12' ? 0.16 : 0.1);
    if (anyHit) {
      audio.hit(anyHead);
      if (anyKill) audio.kill();
      if (this.ui) this.ui.hitMarker(anyKill, anyHead);
    }
  }

  hurtZombie(z, dmg, hitPoint, dir, opts = {}) {
    if (!z || z.dead) return null;
    if (this.player.instakillT > 0) dmg = Math.max(dmg, 99999);
    const res = this.zombies.damageZombie(z, dmg, hitPoint, dir, opts);
    if (!res) return null;
    if (opts.hitPoints) this.addPoints(10, 'hit');
    if (opts.source === 'splash') {
      audio.zombieHit();
      if (res.killed) { audio.kill(); if (this.ui) this.ui.hitMarker(true, res.head); }
    }
    return res;
  }

  raygunSplash(point, def) {
    this.effects.explosion(point, 0.8);
    audio.explosion();
    this.shakeCamera(0.16);
    const R = def.splashRadius;
    const base = def.splash * (this.player.perks.doubletap ? 1.1 : 1);
    for (const z of this.zombies.zombies) {
      if (z.dead) continue;
      const cy = z.y + z.height * 0.55;
      const d = Math.hypot(z.x - point.x, cy - point.y, z.z - point.z);
      if (d > R) continue;
      const fall = Math.max(0.25, 1 - (d / R) * 0.7);
      const dir = new THREE.Vector3(z.x - point.x, 0, z.z - point.z);
      if (dir.lengthSq() < 1e-4) dir.set(0, 0, 1); else dir.normalize();
      const hit = new THREE.Vector3(z.x, cy, z.z);
      this.hurtZombie(z, base * fall, hit, dir, { source: 'splash', hitPoints: false });
      this.effects.blood(hit, dir, 6);
    }
  }

  // ===================== GRENADES =====================
  throwGrenade() {
    const p = this.player;
    if (p.grenades <= 0 || this.grenadeCd > 0) return;
    p.grenades--;
    this.grenadeCd = 0.8;
    const fwd = new THREE.Vector3();
    this.camera.getWorldDirection(fwd);
    const pos = new THREE.Vector3(p.x, p.y + p.eyeY, p.z).addScaledVector(fwd, 0.5);
    pos.y -= 0.06;
    const vel = fwd.clone().multiplyScalar(14.5);
    vel.y += 3.9;
    const grp = new THREE.Group();
    const ball = new THREE.Mesh(new THREE.SphereGeometry(0.085, 8, 6), new THREE.MeshStandardMaterial({ color: 0x34412f, metalness: 0.4, roughness: 0.6 }));
    grp.add(ball);
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.089, 0.089, 0.035, 8), new THREE.MeshBasicMaterial({ color: 0xffc24a, toneMapped: false }));
    grp.add(band);
    grp.position.copy(pos);
    this.scene.add(grp);
    this.grenades.push({ mesh: grp, pos, vel, fuse: 2.1, spin: new THREE.Vector3((Math.random() - 0.5) * 9, (Math.random() - 0.5) * 9, (Math.random() - 0.5) * 9) });
    audio.jump();
  }

  updateGrenades(dt) {
    for (let i = this.grenades.length - 1; i >= 0; i--) {
      const g = this.grenades[i];
      g.fuse -= dt;
      g.vel.y -= 15 * dt;
      let nx = g.pos.x + g.vel.x * dt, ny = g.pos.y + g.vel.y * dt, nz = g.pos.z + g.vel.z * dt;
      const r = 0.12, fy = g.pos.y - 0.55, bh = 0.8;
      if (this.world.collidesAt(nx, g.pos.z, fy, r, bh)) { g.vel.x *= -0.42; nx = g.pos.x; audio.grenadeBounce(); }
      if (this.world.collidesAt(g.pos.x, nz, fy, r, bh)) { g.vel.z *= -0.42; nz = g.pos.z; audio.grenadeBounce(); }
      const ground = this.world.floorBelow(nx, nz, ny + 0.15);
      if (ground !== null && ny < ground + 0.09) {
        ny = ground + 0.09;
        if (g.vel.y < -1.3) { g.vel.y = -g.vel.y * 0.36; audio.grenadeBounce(); g.vel.x *= 0.72; g.vel.z *= 0.72; }
        else { g.vel.y = 0; g.vel.x *= 0.8; g.vel.z *= 0.8; }
      }
      g.pos.set(nx, ny, nz);
      g.mesh.position.copy(g.pos);
      g.mesh.rotation.x += g.spin.x * dt;
      g.mesh.rotation.y += g.spin.y * dt;
      if (g.fuse <= 0) {
        this.explodeGrenade(g.pos.clone());
        this.scene.remove(g.mesh);
        this.grenades.splice(i, 1);
      }
    }
  }

  explodeGrenade(pos) {
    this.effects.explosion(pos, 1.7);
    audio.explosion();
    const p = this.player;
    const dPlayer = Math.hypot(pos.x - p.x, pos.y - (p.y + 1), pos.z - p.z);
    this.shakeCamera(Math.max(0.15, 0.85 - dPlayer / 24));
    const R = 6.6;
    for (const z of this.zombies.zombies) {
      if (z.dead) continue;
      const cy = z.y + z.height * 0.55;
      const d = Math.hypot(z.x - pos.x, cy - pos.y, z.z - pos.z);
      if (d > R) continue;
      const fall = Math.max(0.25, 1 - (d / R) * 0.72);
      const dir = new THREE.Vector3(z.x - pos.x, 0, z.z - pos.z);
      if (dir.lengthSq() < 1e-4) dir.set(0, 0, 1); else dir.normalize();
      this.hurtZombie(z, 720 * fall, new THREE.Vector3(z.x, cy, z.z), dir, { source: 'splash', hitPoints: false });
      this.effects.blood(new THREE.Vector3(z.x, cy, z.z), dir, 8);
    }
  }

  // ===================== INTERACTION / ECONOMY =====================
  deny() {
    audio.denied();
    this.popup('NOT ENOUGH POINTS', 'warn');
    if (this.ui) this.ui.flashPoints();
  }

  updateInteractions(dt) {
    const p = this.player, world = this.world;
    let best = null, bestPrompt = null, bestScore = 1e9;
    const fx = -Math.sin(p.yaw), fz = -Math.cos(p.yaw);
    for (const it of world.interactables) {
      const dx = it.position.x - p.x, dz = it.position.z - p.z;
      const dist = Math.hypot(dx, dz);
      if (dist > it.radius) continue;
      const vdiff = Math.abs((p.y + 1.2) - it.position.y);
      if (vdiff > 2.3) continue;
      const prompt = it.getPrompt(this);
      if (!prompt) continue;
      const dot = dist > 0.01 ? (dx * fx + dz * fz) / dist : 1;
      if (dot < 0.05 && dist > 1.4) continue;
      const score = dist - dot * 1.2;
      if (score < bestScore) { bestScore = score; best = it; bestPrompt = prompt; }
    }
    this.currentInteract = best;
    this.currentPrompt = bestPrompt;
    if (best) {
      const heldRepair = best.kind === 'barrier' && this.input.interactHeld;
      if (this.input.interactPressed || heldRepair) {
        if (best.kind === 'barrier' && p.repairCd > 0) return;
        best.use(this);
        if (best.kind === 'barrier') p.repairCd = 0.3;
      }
    }
  }

  openDoor(door) {
    if (door.open) return;
    if (!this.spendPoints(door.cost)) { this.deny(); return; }
    door.open = true;
    if (this.world) this.world.gateVersion++;
    audio.door();
    this.popup(`OPENED: ${door.label}`, 'buy');
  }

  repairBarrier(barrier) {
    if (barrier.planks >= barrier.maxPlanks) return;
    if (!this.world.barrierRepair(barrier, 1)) return;
    this.addPoints(10, 'repair');
    audio.repair();
    this.effects.chips(barrier.center, 3);
  }

  onBarrierHit(barrier, zombie) {
    this.effects.chips(barrier.center, 5);
    if (audio.throttled('barrierHit', 170)) audio.zombieAttack();
    const d = Math.hypot(barrier.center.x - this.player.x, barrier.center.z - this.player.z);
    if (d < 7) this.shakeCamera(0.06);
  }

  onBarrierBroken(barrier) {
    audio.woodBreak();
    this.effects.chips(barrier.center, 18);
    this.popup('BARRICADE BREACHED', 'warn');
    const d = Math.hypot(barrier.center.x - this.player.x, barrier.center.z - this.player.z);
    if (d < 9) this.shakeCamera(0.14);
  }

  buyPerk(perk) {
    const p = this.player;
    if (perk.owned) return;
    if (perk.id === 'quickrevive' && p.qrBought >= 3) return;
    if (!this.spendPoints(perk.cost)) { this.deny(); return; }
    perk.owned = true;
    p.perks[perk.id] = true;
    if (perk.id === 'juggernog') { p.maxHealth = 250; p.health = 250; }
    if (perk.id === 'quickrevive') p.qrBought++;
    audio.perkJingle();
    this.popup(`${perk.name} ACQUIRED`, 'perk');
    const c = new THREE.Color(perk.hex);
    this.effects.sparks(new THREE.Vector3(perk.position.x, perk.position.y + 0.3, perk.position.z), 18, [c.r, c.g, c.b], 2.6);
  }

  activatePower() {
    if (this.world.powered) return;
    this.world.setPowered(true);
    audio.powerOn();
    this.popup('POWER ACTIVATED', 'power');
    this.announce('POWER RESTORED', 'PACK-A-PUNCH  •  ELEVATOR  •  LIGHTS ONLINE');
    const ps = this.world.powerSwitch.position;
    this.effects.sparks(new THREE.Vector3(ps.x, 1.8, ps.z - 0.4), 34, [1, 0.85, 0.4], 3.2);
    this.shakeCamera(0.15);
  }

  getWallBuyPrompt(id, cost) {
    const owned = this.player.weapons.find(w => w.id === id);
    if (owned) {
      const def = getDef(owned);
      if (owned.ammo < def.mag || owned.reserve < def.reserve) return `Buy Ammo ${def.name}  •  $${Math.ceil(cost / 2)}`;
      return null;
    }
    return `Buy ${WEAPONS[id].name}  •  $${cost}`;
  }

  buyWallWeapon(id, cost) {
    const p = this.player;
    const owned = p.weapons.find(w => w.id === id);
    if (owned) {
      const def = getDef(owned);
      if (owned.ammo >= def.mag && owned.reserve >= def.reserve) return;
      const half = Math.ceil(cost / 2);
      if (!this.spendPoints(half)) { this.deny(); return; }
      owned.ammo = def.mag; owned.reserve = def.reserve;
      audio.purchase();
      this.popup(`AMMO REFILLED: ${def.name}`, 'buy');
      return;
    }
    if (this.switchAnim || p.papTimer > 0) return;
    if (!this.spendPoints(cost)) { this.deny(); return; }
    const replaced = p.weapons.length >= 2 ? this.getWeaponDef().name : null;
    this.equipWeapon(id, false);
    audio.purchase();
    this.popup(replaced ? `ACQUIRED ${WEAPONS[id].name} (replaced ${replaced})` : `ACQUIRED ${WEAPONS[id].name}`, 'buy');
  }

  getBoxPrompt() {
    const b = this.world.box;
    if (b.state === 'idle') return 'Open Mystery Box  •  $950';
    if (b.state === 'ready' && b.weaponId) return `Take ${WEAPONS[b.weaponId].name}`;
    return null;
  }

  useMysteryBox() {
    const b = this.world.box;
    if (b.state === 'idle') {
      if (!this.spendPoints(950)) { this.deny(); return; }
      b.state = 'rolling'; b.timer = 2.7; b.cycleT = 0; b.weaponId = null;
      audio.boxOpen();
      if (this.ui) this.ui.boxRollStart();
      return;
    }
    if (b.state === 'ready' && b.weaponId) {
      const id = b.weaponId;
      const def = WEAPONS[id];
      this.equipWeapon(id, false);
      audio.purchase();
      this.popup(`MYSTERY BOX: ${def.name}`, 'buy');
      this.announce('MYSTERY BOX', def.name.toUpperCase());
      b.state = 'cooldown'; b.cooldown = 1.4; b.uses++; b.weaponId = null;
      this.world.setBoxWeapon(null);
      if (this.ui) this.ui.boxRollEnd();
    }
  }

  updateBox(dt) {
    const b = this.world.box;
    if (b.state === 'rolling') {
      b.timer -= dt; b.cycleT -= dt;
      if (b.cycleT <= 0) {
        b.cycleT = 0.085;
        const id = BOX_POOL[(Math.random() * BOX_POOL.length) | 0];
        b.displayId = id;
        audio.boxTick();
        if (this.ui) this.ui.boxRollUpdate(WEAPONS[id].name);
      }
      if (b.timer <= 0) {
        const r = Math.random();
        const id = r < 0.14 ? 'raygun' : BOX_POOL[(Math.random() * BOX_POOL.length) | 0];
        b.weaponId = id; b.state = 'ready';
        this.world.setBoxWeapon(id);
        audio.boxWin();
        if (this.ui) this.ui.boxRollResult(WEAPONS[id].name);
      }
    }
  }

  getPapPrompt() {
    const p = this.player;
    if (p.papTimer > 0 || this.switchAnim) return null;
    if (!this.world.powered) return 'Pack-a-Punch  •  Requires Power';
    if (this.getWeapon().upgraded) return null;
    return `Pack-a-Punch ${this.getWeaponDef().name}  •  $5000`;
  }

  packAPunch() {
    const p = this.player;
    if (p.papTimer > 0 || this.switchAnim) return;
    if (!this.world.powered) { audio.denied(); this.popup('POWER REQUIRED', 'warn'); return; }
    if (this.getWeapon().upgraded) { audio.denied(); return; }
    if (!this.spendPoints(5000)) { this.deny(); return; }
    p.papTimer = 2.2; p.reloadT = 0; this.resetMag(); p.ads = false;
    audio.pap();
    this.world.pap.active = 2.2;
    this.popup('PACK-A-PUNCHING...', 'power');
  }

  finishPap() {
    const p = this.player, inst = this.getWeapon();
    inst.upgraded = true;
    const def = getDef(inst);
    inst.ammo = def.mag; inst.reserve = def.reserve;
    this.setViewmodel();
    this.adsT = 0;
    audio.boxWin();
    this.announce('WEAPON UPGRADED', def.name.toUpperCase());
    this.effects.sparks(new THREE.Vector3(p.x, p.y + 1.2, p.z), 28, [0.4, 1, 0.9], 3.2);
    this.effects.muzzleFlash(new THREE.Vector3(p.x, p.y + 1.4, p.z), 20);
  }

  getElevatorPrompt() {
    const e = this.world.elevator;
    if (!this.world.powered) return 'Elevator  •  Requires Power';
    if (e.moving) return null;
    return e.y < 1.6 ? 'Elevator  •  Go Up' : 'Elevator  •  Call Down';
  }

  useElevator() {
    const e = this.world.elevator;
    if (!this.world.powered) { audio.denied(); this.popup('POWER REQUIRED', 'warn'); return; }
    if (e.moving) return;
    e.target = e.y < 1.6 ? 3.2 : 0;
    e.moving = true;
    audio.elevatorDing();
  }

  // ===================== ROUNDS / SPAWNING =====================
  chooseSpawnBarrier() {
    const world = this.world, p = this.player;
    const spawnDoor = world.spawnDoor || world.gates.door_spawn;
    const spawnOpen = spawnDoor ? spawnDoor.open : true;
    let pool;
    if (!spawnOpen) {
      pool = (world.spawnBarriers && world.spawnBarriers.length)
        ? world.spawnBarriers
        : [world.gates.B_spawn_w, world.gates.B_spawn_e].filter(Boolean);
    } else pool = world.barriers.filter(b => Math.hypot(b.center.x - p.x, b.center.z - p.z) > 5.5);
    if (!pool.length) pool = world.barriers.slice();
    let cand = pool.filter(b => b !== this.lastBarrier);
    if (!cand.length) cand = pool;
    let total = 0;
    const weights = cand.map(b => {
      let w = b.isOpen() ? 0.75 : 1.0;
      if (spawnOpen) {
        const d = Math.hypot(b.center.x - p.x, b.center.z - p.z);
        w *= d < 13 ? 0.55 : 1.0;
      }
      total += w;
      return w;
    });
    let r = Math.random() * total;
    let chosen = cand[cand.length - 1];
    for (let i = 0; i < cand.length; i++) { r -= weights[i]; if (r <= 0) { chosen = cand[i]; break; } }
    this.lastBarrier = chosen;
    return chosen;
  }

  spawnOne() {
    const round = this.round;
    const barrier = this.chooseSpawnBarrier();
    let type = 'walker';
    const runnerChance = round >= 4 ? Math.min(0.42, 0.05 + (round - 4) * 0.035) : 0;
    if (Math.random() < runnerChance) type = 'runner';
    this.zombies.spawn({ type, barrier, round });
    this.zombiesToSpawn--;
    this.roundSpawnCount++;
  }

  spawnBoss() {
    const barrier = this.chooseSpawnBarrier();
    this.zombies.spawn({ type: 'boss', barrier, round: this.round, bossTier: this.bossTier });
    this.bossPending--;
    audio.roundBell();
    this.popup('BOSS INCOMING', 'boss');
    this.announce('ABOMINATION', 'BOSS ZOMBIE HAS ENTERED THE FLOOR');
  }

  updateRound(dt) {
    if (!this.roundActive) {
      this.intermission -= dt;
      if (this.intermission <= 0) this.startRound(this.round + 1);
      return;
    }
    if (this.bossPending > 0) {
      this.bossTimer -= dt;
      if (this.bossTimer <= 0) { this.bossTimer = 1.8; this.spawnBoss(); }
    }
    if (this.zombiesToSpawn > 0) {
      this.spawnTimer -= dt;
      if (this.spawnTimer <= 0 && this.zombies.count() < this.zombieCap()) {
        this.spawnOne();
        this.spawnTimer = this.spawnInterval * (0.85 + Math.random() * 0.3);
      }
    }
    if (this.zombiesToSpawn === 0 && this.bossPending === 0 && this.zombies.count() === 0) {
      this.endRound();
    }
  }

  onZombieKilled(z, head, opts = {}) {
    const p = this.player;
    p.kills++;
    const center = new THREE.Vector3(z.x, z.y + 1.15 * z.scale, z.z);
    this.effects.blood(center, { x: 0, z: 0 }, z.type === 'boss' ? 26 : 16, true);
    this.effects.decal(z.x, z.z, z.y, z.type === 'boss' ? 2.6 : 1.25);
    audio.zombieDie();
    if (z.type === 'boss') {
      this.effects.explosion(center, 1.35);
      this.shakeCamera(0.6);
      this.addPoints(500, 'kill');
      this.announce('BOSS ELIMINATED', '+500 BONUS  •  MAX AMMO DROP');
      this.spawnPowerup('maxammo', z.x, z.y, z.z);
    } else {
      const pts = opts.source === 'nuke' ? 0 : opts.source === 'splash' ? 50 : 60 + (head ? 50 : 0);
      if (pts > 0) this.addPoints(pts, 'kill');
      const chance = this.round >= 3 ? 0.045 : 0.018;
      if (Math.random() < chance) {
        const types = ['maxammo', 'instakill', 'double', 'nuke'];
        this.spawnPowerup(types[(Math.random() * types.length) | 0], z.x, z.y, z.z);
      }
    }
  }

  // ===================== POWER-UPS =====================
  spawnPowerup(type, x, y, z) {
    if (type === 'nuke') { this.nuke(); return; }
    const info = POWERUP_INFO[type];
    if (!info) return;
    const grp = new THREE.Group();
    const orb = new THREE.Mesh(new THREE.SphereGeometry(0.2, 10, 8), new THREE.MeshBasicMaterial({ color: info.color, toneMapped: false }));
    grp.add(orb);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.03, 5, 16), new THREE.MeshBasicMaterial({ color: info.color, toneMapped: false, transparent: true, opacity: 0.8 }));
    ring.rotation.x = Math.PI / 2;
    grp.add(ring);
    const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture('#ffffff'), color: info.color, transparent: true, opacity: 0.75, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }));
    halo.scale.setScalar(1.9);
    grp.add(halo);
    grp.position.set(x, y + 0.75, z);
    this.scene.add(grp);
    this.powerups.push({ type, group: grp, orb, ring, halo, x, z, baseY: y + 0.75, life: 24, t: Math.random() * 5 });
  }

  applyPowerup(type) {
    const p = this.player, info = POWERUP_INFO[type];
    audio.powerup();
    if (type === 'maxammo') {
      for (const w of p.weapons) { const def = getDef(w); w.ammo = def.mag; w.reserve = def.reserve; }
      this.popup('MAX AMMO!', 'powerup');
      this.announce('MAX AMMO', 'ALL WEAPONS REFILLED');
    } else if (type === 'instakill') {
      p.instakillT = 25;
      this.popup('INSTA-KILL!', 'powerup');
      this.announce('INSTA-KILL', '25 SECONDS');
    } else if (type === 'double') {
      p.doublePointsT = 30;
      this.popup('DOUBLE POINTS!', 'powerup');
      this.announce('DOUBLE POINTS', '30 SECONDS');
    }
  }

  nuke() {
    const p = this.player;
    audio.explosion(); audio.powerup();
    this.shakeCamera(0.85);
    this.effects.explosion(new THREE.Vector3(p.x, p.y + 1.5, p.z), 3.0);
    this.addPoints(400, 'nuke');
    this.popup('NUKE!', 'powerup');
    this.announce('NUKE', 'ALL HOSTILES ELIMINATED');
    for (const z of this.zombies.zombies) {
      if (z.dead) continue;
      this.hurtZombie(z, 99999, null, { x: 0, z: 1 }, { source: 'nuke', hitPoints: false });
    }
  }

  updatePowerups(dt) {
    const p = this.player;
    for (let i = this.powerups.length - 1; i >= 0; i--) {
      const u = this.powerups[i];
      u.life -= dt; u.t += dt;
      u.group.position.y = u.baseY + Math.sin(u.t * 2.6) * 0.14;
      u.ring.rotation.z += dt * 2.4;
      u.halo.material.opacity = 0.55 + 0.3 * Math.sin(u.t * 6);
      const d = Math.hypot(u.x - p.x, u.z - p.z);
      const dy = Math.abs(u.baseY - (p.y + 1.0));
      let remove = false;
      if (u.life <= 0) remove = true;
      else if (d < 1.75 && dy < 2.4) { this.applyPowerup(u.type); remove = true; }
      if (remove) { this.scene.remove(u.group); this.powerups.splice(i, 1); }
    }
  }

  // ===================== PLAYER DAMAGE =====================
  damagePlayer(amount, zombie) {
    const p = this.player;
    if (this.state !== 'playing' || p.dead || p.invulnT > 0) return;
    p.health -= amount;
    p.lastDamageT = this.time;
    p.invulnT = 0.28;
    p.hitFlash = 0.4;
    this.shakeCamera(0.32);
    audio.playerHurt();
    if (this.ui) this.ui.damageFlash();
    if (p.health <= 0) {
      if (p.perks.quickrevive) { this.selfRevive(); return; }
      p.health = 0;
      p.killedByBoss = !!(zombie && zombie.type === 'boss');
      this.gameOver();
    }
  }

  selfRevive() {
    const p = this.player;
    p.perks.quickrevive = false;
    const perk = this.world.perks.find(x => x.id === 'quickrevive');
    if (perk) perk.owned = false;
    p.health = p.maxHealth;
    p.invulnT = 2.8;
    p.lastDamageT = this.time;
    p.ads = false;
    audio.powerup(); audio.perkJingle();
    this.effects.explosion(new THREE.Vector3(p.x, p.y + 1, p.z), 1.9);
    this.shakeCamera(0.65);
    for (const z of this.zombies.zombies) {
      if (z.dead) continue;
      const d = Math.hypot(z.x - p.x, z.z - p.z);
      if (d < 6 && Math.abs(z.y - p.y) < 2.5) {
        this.hurtZombie(z, 99999, null, { x: 0, z: 1 }, { source: 'splash', hitPoints: false, revive: true });
      }
    }
    this.announce('SELF REVIVED', `QUICK REVIVE USED  •  ${3 - p.qrBought} REMAINING`);
  }

  // ===================== FLOW / PAUSE =====================
  get quickReviveAvailable() { return this.player.qrBought < 3; }

  pause() {
    if (this.state !== 'playing') return;
    this.state = 'paused';
    this.input.fire = false; this.input.moveX = 0; this.input.moveY = 0;
    this.input.interactHeld = false; this.input.interactPressed = false;
    if (this.ui) this.ui.showPause(this);
  }

  resume() {
    if (this.state !== 'paused') return;
    this.state = 'playing';
    if (this.ui) this.ui.hidePause(this);
  }

  togglePause() {
    if (this.state === 'playing') this.pause();
    else if (this.state === 'paused') this.resume();
  }

  restart() {
    if (this.ui) this.ui.hidePause(this);
    this.startGame();
  }

  quitToMenu() {
    if (this.ui) this.ui.hidePause(this);
    this.enterMenu();
  }
}

const BOX_POOL = ['mp5', 'ak47', 'm16', 'spas12', 'rpd'];

export { SAVE_KEY, DEFAULT_SETTINGS, PERK_INFO, POWERUP_INFO };
