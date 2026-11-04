import * as THREE from 'three';
import { World } from './world.js';
import { Sound } from './audio.js';
import { WEAPONS, WEAPON_ORDER, WEAPON_RIG, buildWeaponModel } from './weapons.js';
import { Zombie } from './zombies.js';
import { makeWeaponSilhouette, makeSmokeTexture, makeRadialSprite } from './textures.js';

/* ─────────────────────────────────────────────────────────────
   DEADSAND — game controller
   First-person movement, hitscan gunplay, wave director,
   zombie squad, economy, HUD, touch and Xbox controller input.
   ───────────────────────────────────────────────────────────── */

const EYE = 1.66;
const GRAVITY = 21;
const PLAYER_R = 0.34;
const STORAGE = 'deadsand.save.v1';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;

/* ── gpu point particles ─────────────────────────────────────── */
const PART_VERT = `
attribute float aSize;
attribute float aAlpha;
varying float vAlpha;
void main(){
  vAlpha = aAlpha;
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  gl_PointSize = aSize * (330.0 / max(1.0, -mv.z));
  gl_Position = projectionMatrix * mv;
}`;
const PART_FRAG = `
uniform vec3 uColor;
varying float vAlpha;
void main(){
  float d = length(gl_PointCoord - 0.5);
  if (d > 0.5) discard;
  float a = smoothstep(0.5, 0.06, d) * vAlpha;
  if (a < 0.008) discard;
  gl_FragColor = vec4(uColor, a);
}`;

class ParticleSystem {
  constructor(scene, max, color, size, gravity, drag, blending = THREE.NormalBlending) {
    this.max = max;
    this.gravity = gravity;
    this.drag = drag;
    this.cursor = 0;
    this.parts = [];
    const pos = new Float32Array(max * 3);
    const sizes = new Float32Array(max);
    const alphas = new Float32Array(max);
    for (let i = 0; i < max; i++) {
      this.parts.push({ x: 0, y: -999, z: 0, vx: 0, vy: 0, vz: 0, life: 0, max: 1, size });
      pos[i * 3 + 1] = -999;
      sizes[i] = size;
      alphas[i] = 0;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
    geo.setAttribute('aAlpha', new THREE.BufferAttribute(alphas, 1));
    geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 500);
    const mat = new THREE.ShaderMaterial({
      uniforms: { uColor: { value: new THREE.Color(color) } },
      vertexShader: PART_VERT,
      fragmentShader: PART_FRAG,
      transparent: true,
      depthWrite: false,
      blending,
    });
    this.points = new THREE.Points(geo, mat);
    this.points.frustumCulled = false;
    scene.add(this.points);
    this.geo = geo;
    this.size = size;
  }

  spawn(x, y, z, vx, vy, vz, size, life) {
    const i = this.cursor;
    this.cursor = (this.cursor + 1) % this.max;
    const p = this.parts[i];
    p.x = x; p.y = y; p.z = z;
    p.vx = vx; p.vy = vy; p.vz = vz;
    p.life = life; p.max = life; p.size = size;
  }

  burst(x, y, z, count, speed, up, size, life) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const b = Math.random() * Math.PI - Math.PI / 2;
      const s = speed * (0.35 + Math.random() * 0.9);
      this.spawn(
        x + (Math.random() - 0.5) * 0.15, y + (Math.random() - 0.5) * 0.2, z + (Math.random() - 0.5) * 0.15,
        Math.cos(a) * Math.cos(b) * s, Math.abs(Math.sin(b)) * s + up, Math.sin(a) * Math.cos(b) * s,
        size * (0.55 + Math.random() * 0.9), life * (0.55 + Math.random() * 0.8)
      );
    }
  }

  update(dt) {
    const pos = this.geo.attributes.position.array;
    const alpha = this.geo.attributes.aAlpha.array;
    const sizes = this.geo.attributes.aSize.array;
    const drag = Math.max(0, 1 - this.drag * dt);
    for (let i = 0; i < this.max; i++) {
      const p = this.parts[i];
      if (p.life <= 0) { alpha[i] = 0; continue; }
      p.life -= dt;
      if (p.life <= 0) { alpha[i] = 0; continue; }
      p.vy -= this.gravity * dt;
      p.vx *= drag; p.vy *= drag; p.vz *= drag;
      p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
      if (p.y < 0.02 && this.gravity > 0) { p.y = 0.02; p.vy *= -0.22; p.vx *= 0.6; p.vz *= 0.6; }
      pos[i * 3] = p.x; pos[i * 3 + 1] = p.y; pos[i * 3 + 2] = p.z;
      const t = p.life / p.max;
      alpha[i] = Math.min(1, t * 1.7);
      sizes[i] = p.size * (0.65 + t * 0.5);
    }
    this.geo.attributes.position.needsUpdate = true;
    this.geo.attributes.aAlpha.needsUpdate = true;
    this.geo.attributes.aSize.needsUpdate = true;
  }
}

class TracerPool {
  constructor(scene, count = 16) {
    this.items = [];
    for (let i = 0; i < count; i++) {
      const g = new THREE.BufferGeometry();
      const pos = new Float32Array(6);
      g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 500);
      const m = new THREE.LineBasicMaterial({
        color: 0xffdfa0, transparent: true, opacity: 0,
        blending: THREE.AdditiveBlending, depthWrite: false,
      });
      const line = new THREE.Line(g, m);
      line.visible = false;
      line.frustumCulled = false;
      scene.add(line);
      this.items.push({ line, life: 0 });
    }
    this.cursor = 0;
  }

  fire(a, b, color = 0xffdfa0) {
    const it = this.items[this.cursor];
    this.cursor = (this.cursor + 1) % this.items.length;
    const pos = it.line.geometry.attributes.position.array;
    pos[0] = a.x; pos[1] = a.y; pos[2] = a.z;
    pos[3] = b.x; pos[4] = b.y; pos[5] = b.z;
    it.line.geometry.attributes.position.needsUpdate = true;
    it.line.material.color.setHex(color);
    it.line.material.opacity = 0.8;
    it.line.visible = true;
    it.life = 0.075;
  }

  update(dt) {
    for (const it of this.items) {
      if (it.life <= 0) continue;
      it.life -= dt;
      if (it.life <= 0) { it.line.visible = false; continue; }
      it.line.material.opacity = (it.life / 0.075) * 0.8;
    }
  }
}

class Effects {
  constructor(scene) {
    this.scene = scene;
    this.blood = new ParticleSystem(scene, 240, 0x7e1a11, 0.11, 15, 0.4);
    this.dust = new ParticleSystem(scene, 220, 0xd6bb8b, 0.2, 0.3, 1.2);
    this.spark = new ParticleSystem(scene, 140, 0xffc46a, 0.075, 10, 0.5, THREE.AdditiveBlending);
    this.tracers = new TracerPool(scene);
    this.smokeTex = makeSmokeTexture();
    this.smokes = [];
    for (let i = 0; i < 14; i++) {
      const mat = new THREE.SpriteMaterial({
        map: this.smokeTex, color: 0xcbb58d, transparent: true, opacity: 0, depthWrite: false,
      });
      const s = new THREE.Sprite(mat);
      s.visible = false; s.scale.setScalar(0.25);
      scene.add(s);
      this.smokes.push({ s, life: 0, max: 0.4, vx: 0, vy: 0, vz: 0 });
    }
    this.smokeCursor = 0;
  }

  bloodBurst(x, y, z, count = 10) {
    this.blood.burst(x, y, z, count, 3.5, 1.8, 0.13, 0.8);
  }

  dustBurst(x, y, z, count = 6) {
    this.dust.burst(x, y, z, count, 1.4, 0.55, 0.2, 0.9);
  }

  sparks(x, y, z, count = 6) {
    this.spark.burst(x, y, z, count, 5.5, 1.2, 0.07, 0.45);
  }

  impact(x, y, z, blood = false) {
    if (blood) this.bloodBurst(x, y, z, 10);
    else { this.dustBurst(x, y, z, 5); this.sparks(x, y, z, 3); }
  }

  muzzleSmoke(pos) {
    const it = this.smokes[this.smokeCursor];
    this.smokeCursor = (this.smokeCursor + 1) % this.smokes.length;
    it.s.position.copy(pos);
    it.s.visible = true;
    it.s.material.opacity = 0.34;
    it.s.scale.setScalar(0.22);
    it.life = 0.5; it.max = 0.5;
    it.vx = (Math.random() - 0.5) * 0.3;
    it.vy = 0.4 + Math.random() * 0.3;
    it.vz = (Math.random() - 0.5) * 0.3;
  }

  update(dt, camera) {
    this.blood.update(dt);
    this.dust.update(dt);
    this.spark.update(dt);
    this.tracers.update(dt);
    for (const it of this.smokes) {
      if (it.life <= 0) { it.s.visible = false; continue; }
      it.life -= dt;
      it.s.position.x += it.vx * dt;
      it.s.position.y += it.vy * dt;
      it.s.position.z += it.vz * dt;
      it.s.scale.setScalar(0.22 + (1 - it.life / it.max) * 0.5);
      it.s.material.opacity = 0.34 * (it.life / it.max);
      if (it.life <= 0) it.s.visible = false;
    }
  }

  reset() {
    for (const sys of [this.blood, this.dust, this.spark]) {
      for (const p of sys.parts) p.life = 0;
    }
    for (const it of this.smokes) { it.life = 0; it.s.visible = false; }
    for (const t of this.tracers.items) { t.life = 0; t.line.visible = false; }
  }
}

/* ── helpers ─────────────────────────────────────────────────── */
function $(id) { return document.getElementById(id); }
function loadSave() {
  try { return JSON.parse(localStorage.getItem(STORAGE)) || {}; } catch { return {}; }
}
function writeSave(data) {
  try { localStorage.setItem(STORAGE, JSON.stringify(data)); } catch { /* private mode */ }
}
function fmt(n) { return Math.max(0, Math.round(n)).toLocaleString('en-US'); }

const SUPPLY_ICONS = {};
function supplyIcon(kind) {
  if (SUPPLY_ICONS[kind]) return SUPPLY_ICONS[kind];
  const W = 148, H = 76, c = document.createElement('canvas');
  c.width = W; c.height = H;
  const x = c.getContext('2d');
  x.strokeStyle = 'rgba(232,218,190,.85)';
  x.fillStyle = 'rgba(232,218,190,.85)';
  x.lineWidth = 5; x.lineJoin = 'round';
  if (kind === 'medkit') {
    x.fillRect(36, 20, 78, 44);
    x.fillStyle = '#20180f';
    x.fillRect(62, 30, 26, 26); x.fillRect(50, 42, 50, 10);
  } else if (kind === 'armor') {
    x.beginPath(); x.moveTo(74, 10); x.lineTo(120, 26); x.lineTo(112, 56); x.lineTo(74, 70); x.lineTo(36, 56); x.lineTo(28, 26); x.closePath(); x.stroke();
    x.font = '700 22px monospace'; x.textAlign = 'center'; x.fillText('+', 74, 48);
  } else if (kind === 'ammo') {
    x.fillRect(40, 30, 74, 36);
    x.fillRect(52, 18, 50, 14);
    x.fillStyle = '#20180f'; x.fillRect(50, 38, 54, 6); x.fillRect(50, 50, 54, 6);
  } else if (kind === 'fullammo') {
    for (let i = 0; i < 3; i++) { x.fillRect(28 + i * 36, 26, 20, 38); x.fillStyle = '#20180f'; x.fillRect(32 + i * 36, 20, 12, 8); x.fillStyle = 'rgba(232,218,190,.85)'; }
  }
  const url = c.toDataURL();
  SUPPLY_ICONS[kind] = url;
  return url;
}

export class Game {
  constructor(renderer) {
    this.renderer = renderer;
    this.scene = new THREE.Scene();
    this.scene.fog = new THREE.Fog(0xd7bf96, 34, 165);
    this.camera = new THREE.PerspectiveCamera(78, 1, 0.045, 430);
    this.camera.rotation.order = 'YXZ';
    this.scene.add(this.camera);

    this.audio = new Sound();
    this.world = new World(this.scene);
    this.effects = new Effects(this.scene);

    this.player = {
      x: 0, z: 32, feetY: 0, velY: 0, onGround: true,
      yaw: 0, pitch: 0, health: 100, armor: 0, speed: 0,
    };
    this.velX = 0; this.velZ = 0;
    this.moveF = 0; this.moveS = 0; this.inputMag = 0;
    this.sprinting = false; this.padSprint = false;
    this.dead = false;
    this.state = 'menu';
    this.shopOpen = false;
    this.shopFromPause = false;
    this.menuT = 0;
    this.elapsed = 0;
    this.last = performance.now();
    this.lastHud = 0;
    this.lastMap = 0;
    this.lastFps = 0;
    this.frames = 0;
    this.fps = 60;
    this.bannerTimer = 0;
    this.toastTimer = 0;
    this.damageTimer = 0;

    this.save = loadSave();
    this.settings = {
      sens: this.save.sens ?? 1,
      invert: !!this.save.invert,
      volume: this.save.volume ?? 0.8,
    };

    this.points = 500;
    this.kills = 0;
    this.headshots = 0;
    this.shots = 0;
    this.hits = 0;
    this.wave = 0;
    this.waveActive = false;
    this.spawnQueue = 0;
    this.spawnTimer = 0;
    this.spawnInterval = 1;
    this.maxAlive = 8;
    this.waveTotal = 0;
    this.waveKilled = 0;
    this.intermission = 0;
    this.nextWave = 1;
    this.zombies = [];
    this.best = {
      wave: this.save.bestWave ?? 0,
      score: this.save.bestScore ?? 0,
      kills: this.save.bestKills ?? 0,
    };

    this.slots = { primary: null, secondary: 'pistol' };
    this.currentSlot = 'secondary';
    this.ammo = { pistol: { mag: 15, res: 90 } };
    this.reloading = false;
    this.reloadT = 0;
    this.reloadDur = 1;
    this.fireCD = 0;
    this.trigger = false;
    this.triggerEdge = false;
    this.aimHeld = false;
    this.ads = 0;
    this.bloom = 0;
    this.gunKick = 0;
    this.swapT = 0;
    this.muzzleT = 0;
    this.viewKick = { x: 0, y: 0 };
    this.swayX = 0; this.swayY = 0;
    this.shake = 0;
    this.bob = 0;
    this.stepTimer = 0;
    this.lookDX = 0; this.lookDY = 0;
    this.lastDamage = -10;

    this.isTouch = window.matchMedia('(pointer: coarse)').matches || ('ontouchstart' in window);
    this.joy = { x: 0, y: 0, active: false, id: null };
    this.lookTouch = { id: null, x: 0, y: 0 };
    this.padPrev = [];
    this.padConnected = false;
    this.padAim = false;
    this.padFire = false;
    this.padFirePrev = false;

    this.ui = this._cacheUI();
    this._setupRenderer();
    this._setupGun();
    if (this.isTouch) document.body.classList.add('touch-mode');
    this._applySettings();
    this._bindUI();
    this._bindInput();
    this._refreshMenu();
    this.resize();
    window.addEventListener('resize', () => this.resize());
    window.addEventListener('orientationchange', () => setTimeout(() => this.resize(), 250));
    this.renderer.setAnimationLoop((t) => this._loop(t));
  }

  _cacheUI() {
    const ids = [
      'wave-value', 'enemy-count', 'wave-progress', 'points-value', 'points-gain',
      'health-value', 'health-fill', 'health-ghost', 'armor-value', 'armor-fill',
      'minimap', 'weapon-slots', 'weapon-name', 'weapon-type', 'ammo-mag', 'ammo-reserve',
      'fire-mode', 'weapon-hint', 'reload-fill', 'reload-ring-fill', 'crosshair', 'hitmarker',
      'hit-flash', 'prompt', 'prompt-text', 'wave-banner', 'banner-kicker', 'banner-title', 'banner-sub',
      'feed', 'damage-flash', 'low-health', 'scope-overlay', 'pause-btn', 'center-toast',
      'fps-readout', 'pad-status', 'menu', 'howto', 'pause', 'shop', 'gameover', 'boot',
      'toast-root', 'deploy-btn', 'menu-howto', 'menu-clock', 'best-wave', 'best-score',
      'best-kills', 'pause-wave', 'pause-points', 'pause-kills', 'resume-btn', 'restart-btn',
      'pause-shop', 'sens-slider', 'sens-out', 'invert-toggle', 'invert-out',
      'audio-slider', 'audio-out', 'shop-grid', 'shop-points', 'shop-wave', 'shop-kills',
      'shop-accuracy', 'shop-headshots', 'shop-toast', 'shop-close', 'shop-done',
      'over-wave', 'over-kills', 'over-headshots', 'over-score', 'over-best', 'over-sub',
      'redeploy-btn', 'over-menu-btn', 'joystick', 'joystick-knob', 'menu-wave-bar',
      'rotate',
    ];
    const o = {};
    for (const id of ids) o[id] = $(id);
    o.joy = $('joystick');
    o.knob = $('joystick-knob');
    o.actionButtons = [...document.querySelectorAll('[data-act]')];
    o.shopTabs = [...document.querySelectorAll('.shop-tabs button')];
    return o;
  }

  _setupRenderer() {
    const r = this.renderer;
    r.outputColorSpace = THREE.SRGBColorSpace;
    r.toneMapping = THREE.ACESFilmicToneMapping;
    r.toneMappingExposure = 1.03;
    r.shadowMap.enabled = false;
    r.setClearColor(0xcdb488, 1);
    const mobile = window.matchMedia('(pointer: coarse)').matches;
    r.setPixelRatio(Math.min(window.devicePixelRatio || 1, mobile ? 1.35 : 1.8));
  }

  _setupGun() {
    this.gunRig = new THREE.Group();
    this.gunRig.scale.setScalar(0.64);
    this.camera.add(this.gunRig);
    const camLight = new THREE.PointLight(0xffdcb0, 1.15, 3.2, 2);
    camLight.position.set(0.18, 0.3, 0.15);
    this.camera.add(camLight);
    this.gunModels = {};
    for (const id of Object.keys(WEAPONS)) {
      const m = buildWeaponModel(id);
      m.visible = false;
      m.position.set(0, 0, 0);
      this.gunRig.add(m);
      this.gunModels[id] = m;
    }
    this.gunRig.position.copy(WEAPON_RIG.hip);
    this.equip('secondary', true);
  }

  _applySettings() {
    this.ui['sens-slider'].value = this.settings.sens;
    this.ui['sens-out'].textContent = Number(this.settings.sens).toFixed(2);
    this.ui['invert-toggle'].classList.toggle('on', this.settings.invert);
    this.ui['invert-toggle'].setAttribute('aria-checked', String(this.settings.invert));
    this.ui['invert-out'].textContent = this.settings.invert ? 'ON' : 'OFF';
    this.ui['audio-slider'].value = this.settings.volume;
    this.ui['audio-out'].textContent = `${Math.round(this.settings.volume * 100)}%`;
    this.audio.setVolume(this.settings.volume);
  }

  _bindUI() {
    const u = this.ui;
    u['deploy-btn'].addEventListener('click', () => this.startRun());
    u['menu-howto'].addEventListener('click', () => { u.howto.hidden = false; });
    for (const el of document.querySelectorAll('[data-close]')) {
      el.addEventListener('click', () => { const t = $(el.dataset.close); if (t) t.hidden = true; });
    }
    u['pause-btn'].addEventListener('click', () => this.togglePause());
    u['resume-btn'].addEventListener('click', () => this.resume());
    u['restart-btn'].addEventListener('click', () => { u.pause.hidden = true; this.startRun(); });
    u['pause-shop'].addEventListener('click', () => { u.pause.hidden = true; this.openShop(true); });
    u['redeploy-btn'].addEventListener('click', () => { u.gameover.hidden = true; this.startRun(); });
    u['over-menu-btn'].addEventListener('click', () => this.toMenu());
    u['shop-close'].addEventListener('click', () => this.closeShop());
    u['shop-done'].addEventListener('click', () => this.closeShop());
    u['sens-slider'].addEventListener('input', (e) => {
      this.settings.sens = Number(e.target.value);
      u['sens-out'].textContent = this.settings.sens.toFixed(2);
      this._persist();
    });
    u['audio-slider'].addEventListener('input', (e) => {
      this.settings.volume = Number(e.target.value);
      u['audio-out'].textContent = `${Math.round(this.settings.volume * 100)}%`;
      this.audio.setVolume(this.settings.volume);
      this._persist();
    });
    u['invert-toggle'].addEventListener('click', () => {
      this.settings.invert = !this.settings.invert;
      u['invert-toggle'].classList.toggle('on', this.settings.invert);
      u['invert-toggle'].setAttribute('aria-checked', String(this.settings.invert));
      u['invert-out'].textContent = this.settings.invert ? 'ON' : 'OFF';
      this._persist();
    });
    for (const tab of u.shopTabs) {
      tab.addEventListener('click', () => {
        this.shopTab = tab.dataset.tab;
        for (const t of u.shopTabs) t.classList.toggle('active', t === tab);
        this._renderShop();
      });
    }
    u['shop-grid'].addEventListener('click', (e) => {
      const btn = e.target.closest('[data-buy]');
      if (btn) this._buy(btn.dataset.buy);
    });
    u['prompt'].addEventListener('click', () => { if (this.state === 'playing') this.openShop(); });
    u['prompt'].style.pointerEvents = 'auto';
    this._updateMenuClock();
    setInterval(() => this._updateMenuClock(), 30000);
  }

  _updateMenuClock() {
    const d = new Date();
    this.ui['menu-clock'].textContent = `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')} LOCAL`;
  }

  _refreshMenu() {
    this.ui['best-wave'].textContent = String(this.best.wave).padStart(2, '0');
    this.ui['best-score'].textContent = fmt(this.best.score);
    this.ui['best-kills'].textContent = fmt(this.best.kills);
  }

  _persist() {
    this.save = {
      ...this.save,
      sens: this.settings.sens,
      invert: this.settings.invert,
      volume: this.settings.volume,
      bestWave: this.best.wave,
      bestScore: this.best.score,
      bestKills: this.best.kills,
    };
    writeSave(this.save);
  }

  resize() {
    const w = window.innerWidth, h = window.innerHeight;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h, false);
    this.baseFov = w / h < 1.2 ? 82 : 78;
  }

  /* ── input ─────────────────────────────────────────────────── */
  _bindInput() {
    const c = this.renderer.domElement;
    this.keys = new Set();

    document.addEventListener('keydown', (e) => {
      if (e.code === 'Tab') e.preventDefault();
      if (e.code === 'Escape') {
        if (this.shopOpen) { this.closeShop(); return; }
        if (this.state === 'playing') this.pause();
        else if (this.state === 'paused' && this.ui.pause.hidden === false) this.resume();
        else if (!this.ui.howto.hidden) this.ui.howto.hidden = true;
        return;
      }
      if (this.state !== 'playing' || this.shopOpen) return;
      this.keys.add(e.code);
      if (['Space', 'KeyW', 'KeyA', 'KeyS', 'KeyD', 'ShiftLeft', 'ShiftRight', 'KeyR', 'KeyB', 'KeyQ', 'KeyE'].includes(e.code)) e.preventDefault();
      if (e.repeat) return;
      if (e.code === 'KeyR') this.startReload();
      if (e.code === 'KeyQ') this.swapWeapon();
      if (e.code === 'KeyB') this.openShop();
      if (e.code === 'KeyE' && this.nearStation) this.openShop();
      if (e.code === 'Space') this.tryJump();
      if (e.code === 'Digit1' && this.slots.primary) this.equip('primary');
      if (e.code === 'Digit2') this.equip('secondary');
    });
    document.addEventListener('keyup', (e) => this.keys.delete(e.code));
    window.addEventListener('blur', () => { this.keys.clear(); this.trigger = false; this.aimHeld = false; });

    c.addEventListener('click', () => {
      if (this.state === 'playing' && !this.isTouch && document.pointerLockElement !== c) this._lockPointer();
    });
    document.addEventListener('mousemove', (e) => {
      if (document.pointerLockElement !== c || this.state !== 'playing') return;
      const adsScale = this.ads > 0.5 ? 0.62 : 1;
      const s = 0.00215 * this.settings.sens * adsScale;
      const dy = e.movementY * s * (this.settings.invert ? -1 : 1);
      this.player.yaw -= e.movementX * s;
      this.player.pitch = clamp(this.player.pitch - dy, -1.48, 1.42);
      this.lookDX += e.movementX;
      this.lookDY += e.movementY;
    });
    c.addEventListener('mousedown', (e) => {
      if (this.state !== 'playing') return;
      if (!this.isTouch && document.pointerLockElement !== c) { this._lockPointer(); return; }
      if (e.button === 0) { this.trigger = true; this.triggerEdge = true; }
      if (e.button === 2) this.aimHeld = true;
    });
    document.addEventListener('mouseup', (e) => {
      if (e.button === 0) this.trigger = false;
      if (e.button === 2) this.aimHeld = false;
    });
    c.addEventListener('contextmenu', (e) => e.preventDefault());
    c.addEventListener('wheel', (e) => {
      if (this.state === 'playing') { e.preventDefault(); this.swapWeapon(); }
    }, { passive: false });

    document.addEventListener('pointerlockchange', () => {
      if (document.pointerLockElement !== c && this.state === 'playing' && !this.isTouch && !this.shopOpen) {
        this.pause();
      }
    });
    document.addEventListener('visibilitychange', () => {
      if (document.hidden && this.state === 'playing') this.pause();
    });

    this._bindTouch(c);
    window.addEventListener('gamepadconnected', (e) => {
      this.padConnected = true;
      document.body.classList.add('pad-on');
      this.ui['pad-status'].querySelector('span').textContent = `GAMEPAD · ${e.gamepad.id.slice(0, 18).toUpperCase()}`;
      this.toast('XBOX CONTROLLER CONNECTED');
    });
    window.addEventListener('gamepaddisconnected', () => {
      this.padConnected = false;
      document.body.classList.remove('pad-on');
    });
  }

  _lockPointer() {
    const c = this.renderer.domElement;
    if (this.isTouch) return;
    const p = c.requestPointerLock?.();
    if (p && p.catch) p.catch(() => {});
  }

  _bindTouch(c) {
    // look drag anywhere on the canvas
    c.addEventListener('pointerdown', (e) => {
      if (e.pointerType !== 'touch' || this.state !== 'playing') return;
      this.lookTouch.id = e.pointerId;
      this.lookTouch.x = e.clientX; this.lookTouch.y = e.clientY;
      c.setPointerCapture?.(e.pointerId);
    });
    c.addEventListener('pointermove', (e) => {
      if (this.lookTouch.id !== e.pointerId || this.state !== 'playing') return;
      const dx = e.clientX - this.lookTouch.x;
      const dy = e.clientY - this.lookTouch.y;
      this.lookTouch.x = e.clientX; this.lookTouch.y = e.clientY;
      const sens = 0.0042 * this.settings.sens * (this.ads > 0.5 ? 0.62 : 1);
      this.player.yaw -= dx * sens;
      this.player.pitch = clamp(this.player.pitch - dy * sens * (this.settings.invert ? -1 : 1), -1.48, 1.42);
      this.lookDX += dx; this.lookDY += dy;
    });
    const endLook = (e) => { if (this.lookTouch.id === e.pointerId) this.lookTouch.id = null; };
    c.addEventListener('pointerup', endLook);
    c.addEventListener('pointercancel', endLook);

    // joystick
    const joy = this.ui.joy;
    const knob = this.ui.knob;
    const moveJoy = (e) => {
      const rect = joy.getBoundingClientRect();
      const cx = rect.left + rect.width / 2, cy = rect.top + rect.height / 2;
      let dx = (e.clientX - cx) / (rect.width * 0.36);
      let dy = (e.clientY - cy) / (rect.height * 0.36);
      const len = Math.hypot(dx, dy);
      if (len > 1) { dx /= len; dy /= len; }
      this.joy.x = dx; this.joy.y = dy;
      knob.style.transform = `translate(${dx * 44}px, ${dy * 44}px)`;
    };
    joy.addEventListener('pointerdown', (e) => {
      if (e.pointerType !== 'touch') return;
      e.preventDefault(); e.stopPropagation();
      this.joy.active = true; this.joy.id = e.pointerId;
      joy.classList.add('active');
      joy.setPointerCapture(e.pointerId);
      moveJoy(e);
    });
    joy.addEventListener('pointermove', (e) => {
      if (this.joy.id !== e.pointerId) return;
      e.preventDefault(); e.stopPropagation();
      moveJoy(e);
    });
    const endJoy = (e) => {
      if (this.joy.id !== e.pointerId) return;
      this.joy.active = false; this.joy.id = null; this.joy.x = 0; this.joy.y = 0;
      knob.style.transform = '';
      joy.classList.remove('active');
    };
    joy.addEventListener('pointerup', endJoy);
    joy.addEventListener('pointercancel', endJoy);

    for (const btn of this.ui.actionButtons) {
      const act = btn.dataset.act;
      btn.addEventListener('pointerdown', (e) => {
        if (e.pointerType !== 'touch') return;
        e.preventDefault(); e.stopPropagation();
        btn.classList.add('on');
        btn.setPointerCapture?.(e.pointerId);
        if (this.state !== 'playing') return;
        if (act === 'fire') { this.trigger = true; this.triggerEdge = true; }
        else if (act === 'aim') this.aimHeld = true;
        else if (act === 'reload') this.startReload();
        else if (act === 'jump') this.tryJump();
        else if (act === 'swap') this.swapWeapon();
        else if (act === 'buy') this.openShop();
      });
      const release = (e) => {
        if (e.pointerType !== 'touch') return;
        btn.classList.remove('on');
        if (act === 'fire') this.trigger = false;
        if (act === 'aim') this.aimHeld = false;
      };
      btn.addEventListener('pointerup', release);
      btn.addEventListener('pointercancel', release);
      btn.addEventListener('lostpointercapture', release);
    }
  }

  /* ── lifecycle ─────────────────────────────────────────────── */
  _loop(now) {
    const dt = Math.min(0.05, Math.max(0.0005, (now - this.last) / 1000));
    this.last = now;
    this.frames++;
    if (now - this.lastFps > 500) {
      this.fps = Math.round(this.frames * 1000 / (now - this.lastFps));
      this.frames = 0; this.lastFps = now;
      if (this.ui['fps-readout']) this.ui['fps-readout'].textContent = `${this.fps} FPS`;
    }
    if (this.state === 'menu') this._updateMenu(dt);
    else if (this.state === 'playing') this._update(dt);
    else this._updateIdle(dt);

    this.world.update(dt, { x: this.camera.position.x, z: this.camera.position.z });
    this.effects.update(dt, this.camera);
    this.renderer.render(this.scene, this.camera);
  }

  _updateIdle(dt) {
    // gun settles while paused / dead
    this.gunKick *= Math.exp(-dt * 9);
    this.viewKick.x *= Math.exp(-dt * 6);
    this.viewKick.y *= Math.exp(-dt * 6);
    this.shake *= Math.exp(-dt * 5);
    this._updateGamepad(dt);
    if (this.shopOpen) return;
    if (this.state === 'paused') {
      this._updateCamera(dt, true);
      this._updateWeaponVisual(dt);
    }
  }

  _updateMenu(dt) {
    this.menuT += dt;
    this._updateGamepad(dt);
    const a = this.menuT * 0.045 + 0.6;
    const r = 38;
    this.camera.position.set(Math.cos(a) * r, 19 + Math.sin(a * 0.7) * 1.8, Math.sin(a) * r + 2);
    this.camera.lookAt(0, 1.4, -3);
    const fov = 64;
    if (Math.abs(this.camera.fov - fov) > 0.1) { this.camera.fov = fov; this.camera.updateProjectionMatrix(); }
    this.camera.rotation.z = 0;
    this.gunRig.visible = false;
    this.world.time += 0;
    // menu wave indicator breathes
    if (this.ui['menu-wave-bar']) this.ui['menu-wave-bar'].style.width = `${38 + Math.sin(this.menuT * 0.8) * 4}%`;
  }

  startRun() {
    this.audio.ensure();
    this.audio.setVolume(this.settings.volume);
    this.ui.menu.hidden = true;
    this.ui.howto.hidden = true;
    this.ui.pause.hidden = true;
    this.ui.gameover.hidden = true;
    this.ui.shop.hidden = true;
    this.ui.boot?.classList.add('done');
    this.shopOpen = false; this.shopFromPause = false;
    this.dead = false;
    this.trigger = false; this.triggerEdge = false; this.aimHeld = false;
    this.padAim = false; this.padFire = false;

    for (const z of this.zombies) this.scene.remove(z.root);
    this.zombies.length = 0;
    this.effects.reset();

    this.player.x = 0; this.player.z = 32; this.player.feetY = 0;
    this.player.velY = 0; this.player.onGround = true;
    this.player.yaw = 0; this.player.pitch = 0;
    this.player.health = 100; this.player.armor = 0;
    this.velX = 0; this.velZ = 0;
    this.moveF = 0; this.moveS = 0; this.inputMag = 0;
    this.sprinting = false; this.padSprint = false;
    this.bob = 0; this.stepTimer = 0; this.elapsed = 0;

    this.points = 500;
    this.kills = 0; this.headshots = 0; this.shots = 0; this.hits = 0;
    this.wave = 0; this.waveActive = false; this.waveTotal = 0; this.waveKilled = 0;
    this.spawnQueue = 0; this.spawnTimer = 0; this.nextWave = 1; this.intermission = 2.2;
    this.slots.primary = null; this.slots.secondary = 'pistol';
    this.ammo = { pistol: { mag: 15, res: 90 } };
    this.reloading = false; this.reloadT = 0;
    this.ads = 0; this.bloom = 0; this.gunKick = 0; this.muzzleT = 0;
    this.currentSlot = 'secondary';
    this.equip('secondary', true);
    this.gunRig.visible = true;
    this.shake = 0; this.viewKick.x = 0; this.viewKick.y = 0;
    this.ui.feed.innerHTML = '';
    this.ui['points-gain'].classList.remove('on');
    this.ui['low-health'].classList.remove('on');
    this.ui['damage-flash'].classList.remove('hit');
    this.ui['scope-overlay'].classList.remove('on');
    this.ui['wave-banner'].classList.remove('show');
    this.crosshairHide(false);
    this.shopTab = 'weapons';

    this.state = 'playing';
    document.body.classList.add('playing');
    this.camera.fov = this.baseFov;
    this.camera.updateProjectionMatrix();
    this._updateCamera(0, true);
    this._updateHud(true);
    this._showBanner('DEPLOYMENT', 'BLACKSITE 07', 'WAVE 01 INBOUND — HOLD THE OUTPOST', '', 3.6);
    this.audio.waveStart(1);
    this._enterImmersive();
  }

  _enterImmersive() {
    if (!this.isTouch) this._lockPointer();
    try {
      if (this.isTouch && document.documentElement.requestFullscreen && !document.fullscreenElement) {
        document.documentElement.requestFullscreen().catch(() => {});
      }
      if (screen.orientation?.lock) screen.orientation.lock('landscape').catch(() => {});
    } catch { /* browser policy */ }
  }

  pause() {
    if (this.state !== 'playing') return;
    this.state = 'paused';
    this.trigger = false; this.aimHeld = false; this.padAim = false; this.padFire = false;
    this.ui['pause-wave'].textContent = String(Math.max(1, this.wave)).padStart(2, '0');
    this.ui['pause-points'].textContent = fmt(this.points);
    this.ui['pause-kills'].textContent = fmt(this.kills);
    this.ui.pause.hidden = false;
    this.ui['prompt'].classList.remove('on');
    if (document.pointerLockElement) document.exitPointerLock();
  }

  resume() {
    if (this.state !== 'paused' || this.shopOpen) return;
    this.ui.pause.hidden = true;
    this.state = 'playing';
    this.last = performance.now();
    if (!this.isTouch) this._lockPointer();
  }

  togglePause() {
    if (this.state === 'playing') this.pause();
    else if (this.state === 'paused' && !this.shopOpen) this.resume();
  }

  toMenu() {
    this.state = 'menu';
    this.dead = false;
    this.trigger = false; this.aimHeld = false;
    this.shopOpen = false;
    this.ui.menu.hidden = false;
    this.ui.pause.hidden = true;
    this.ui.gameover.hidden = true;
    this.ui.shop.hidden = true;
    this.ui.howto.hidden = true;
    document.body.classList.remove('playing');
    this.gunRig.visible = false;
    this.crosshairHide(true);
    for (const z of this.zombies) this.scene.remove(z.root);
    this.zombies.length = 0;
    this.menuT = 0;
    this._refreshMenu();
    if (document.pointerLockElement) document.exitPointerLock();
    this.camera.fov = 64;
    this.camera.updateProjectionMatrix();
  }

  _update(dt) {
    this.elapsed += dt;
    this.fireCD = Math.max(0, this.fireCD - dt);
    this._updateGamepad(dt);
    this._readMoveInput();
    this._updatePlayer(dt);
    this._updateCamera(dt);
    this._updateWeapon(dt);
    this._updateZombies(dt);
    this._updateWaves(dt);
    this._updatePrompt();

    const now = performance.now();
    if (now - this.lastHud > 90) { this._updateHud(); this.lastHud = now; }
    if (now - this.lastMap > 110) { this._updateMinimap(); this.lastMap = now; }
  }

  /* ── input & movement ──────────────────────────────────────── */
  _readMoveInput() {
    const k = this.keys;
    let f = 0, s = 0;
    if (k.has('KeyW') || k.has('ArrowUp')) f += 1;
    if (k.has('KeyS') || k.has('ArrowDown')) f -= 1;
    if (k.has('KeyD') || k.has('ArrowRight')) s += 1;
    if (k.has('KeyA') || k.has('ArrowLeft')) s -= 1;
    f -= this.joy.y;
    s += this.joy.x;
    this.padSprint = false;
    if (this.padConnected && this.pad) {
      const ax = this.pad.axes[0] || 0, ay = this.pad.axes[1] || 0;
      const dz = 0.16;
      if (Math.abs(ax) > dz) s += ax;
      if (Math.abs(ay) > dz) f -= ay;
      if (this.pad.buttons[10]?.pressed || Math.hypot(ax, ay) > 0.93) this.padSprint = true;
    }
    const len = Math.hypot(f, s);
    if (len > 1) { f /= len; s /= len; }
    this.moveF = f; this.moveS = s;
    this.inputMag = Math.min(1, len);
    this.sprinting = (k.has('ShiftLeft') || k.has('ShiftRight') || this.padSprint || (this.joy.active && Math.hypot(this.joy.x, this.joy.y) > 0.93)) && this.inputMag > 0.25;
  }

  _updatePlayer(dt) {
    const w = this._currentWeapon();
    const air = !this.player.onGround;
    let speed = 5.35 * w.speed;
    if (this.sprinting && this.ads < 0.4) speed *= 1.48;
    if (this.ads > 0.5) speed *= 0.6;
    if (air) speed *= 0.92;

    const sin = Math.sin(this.player.yaw), cos = Math.cos(this.player.yaw);
    const fx = -sin, fz = -cos;
    const rx = cos, rz = -sin;
    const dx = fx * this.moveF + rx * this.moveS;
    const dz = fz * this.moveF + rz * this.moveS;
    const mag = Math.hypot(dx, dz) || 1;
    const targetVX = (dx / mag) * speed * Math.min(1, this.inputMag * 1.25);
    const targetVZ = (dz / mag) * speed * Math.min(1, this.inputMag * 1.25);
    const accel = air ? 2.2 : 13;
    this.velX = lerp(this.velX, targetVX, Math.min(1, accel * dt));
    this.velZ = lerp(this.velZ, targetVZ, Math.min(1, accel * dt));

    const feet = this.player.feetY;
    const nx = this.player.x + this.velX * dt;
    if (!this._collides(nx, this.player.z, feet)) this.player.x = nx;
    else this.velX *= 0.2;
    const nz = this.player.z + this.velZ * dt;
    if (!this._collides(this.player.x, nz, feet)) this.player.z = nz;
    else this.velZ *= 0.2;
    this.player.x = clamp(this.player.x, -31.3, 35.3);
    this.player.z = clamp(this.player.z, -35.3, 37.3);

    // gravity & standing on crates
    const prevFeet = this.player.feetY;
    this.player.velY -= GRAVITY * dt;
    let nextFeet = this.player.feetY + this.player.velY * dt;
    let support = 0;
    for (const c of this.world.colliders) {
      if (c.maxY <= prevFeet + 0.56 && c.maxY > support) {
        const cx = clamp(this.player.x, c.minX, c.maxX);
        const cz = clamp(this.player.z, c.minZ, c.maxZ);
        if ((this.player.x - cx) ** 2 + (this.player.z - cz) ** 2 < (PLAYER_R * 0.82) ** 2) support = c.maxY;
      }
    }
    if (nextFeet <= support) {
      if (!this.player.onGround && this.player.velY < -5) { this.audio.land(); this.shake = Math.max(this.shake, 0.035); this.effects.dustBurst(this.player.x, 0.05, this.player.z, 4); }
      nextFeet = support;
      this.player.velY = 0;
      this.player.onGround = true;
    } else {
      this.player.onGround = false;
    }
    this.player.feetY = nextFeet;
    if (this.player.feetY < -5) { this.player.feetY = 0; this.player.x = 0; this.player.z = 32; }

    const hspeed = Math.hypot(this.velX, this.velZ);
    this.player.speed = hspeed;
    if (this.player.onGround && hspeed > 0.7) {
      this.stepTimer -= dt;
      if (this.stepTimer <= 0) {
        this.stepTimer = this.sprinting ? 0.32 : 0.45;
        this.audio.footstep(this.sprinting ? 1.3 : 1);
        if (Math.random() < 0.25) this.effects.dustBurst(this.player.x, 0.03, this.player.z, 1);
      }
    }
  }

  _collides(x, z, feet) {
    const r = PLAYER_R;
    for (const c of this.world.colliders) {
      if (c.maxY <= feet + 0.36) continue;
      if (c.minY >= feet + 1.68) continue;
      const nx = clamp(x, c.minX, c.maxX);
      const nz = clamp(z, c.minZ, c.maxZ);
      if ((x - nx) ** 2 + (z - nz) ** 2 < r * r) return true;
    }
    return false;
  }

  tryJump() {
    if (this.state !== 'playing' || !this.player.onGround) return;
    this.player.velY = 7.1;
    this.player.onGround = false;
    this.audio.jump();
    this.effects.dustBurst(this.player.x, 0.05, this.player.z, 3);
  }

  _updateCamera(dt, idle = false) {
    const mag = this.player.speed;
    if (this.player.onGround && mag > 0.5 && !idle) {
      this.bobPhase = (this.bobPhase || 0) + dt * mag * 1.65;
      const amp = Math.min(1, mag / 5) * (this.ads > 0.5 ? 0.35 : 1);
      this.bob = Math.sin(this.bobPhase * 2) * 0.026 * amp;
    } else {
      this.bob = lerp(this.bob, 0, Math.min(1, dt * 8));
    }
    this.viewKick.x *= Math.exp(-dt * 7.5);
    this.viewKick.y *= Math.exp(-dt * 7.5);
    this.shake *= Math.exp(-dt * 6.5);
    const sh = this.shake;
    const jx = (Math.random() - 0.5) * sh * 0.5;
    const jy = (Math.random() - 0.5) * sh * 0.5;
    const jz = (Math.random() - 0.5) * sh * 0.5;
    this.camera.position.set(
      this.player.x + jx,
      this.player.feetY + EYE + this.bob + jy,
      this.player.z + jz
    );
    this.camera.rotation.set(
      this.player.pitch + this.viewKick.x + (Math.random() - 0.5) * sh * 0.06,
      this.player.yaw + this.viewKick.y + (Math.random() - 0.5) * sh * 0.06,
      -this.moveS * 0.008 * (1 - this.ads * 0.7)
    );
  }

  _updateGamepad(dt) {
    const pads = navigator.getGamepads ? navigator.getGamepads() : [];
    let pad = null;
    for (const p of pads) if (p && p.connected) { pad = p; break; }
    this.pad = pad;
    if (!pad) { this.padFire = false; this.padFirePrev = false; this.padAim = false; return; }
    if (!this.padConnected) {
      this.padConnected = true;
      document.body.classList.add('pad-on');
      this.toast('CONTROLLER CONNECTED');
    }
    const b = pad.buttons;
    const pressed = (i) => !!b[i]?.pressed;
    const edge = (i) => pressed(i) && !this.padPrev[i];
    const lx = pad.axes[2] || 0, ly = pad.axes[3] || 0;
    if (this.state === 'playing' && (Math.abs(lx) > 0.16 || Math.abs(ly) > 0.16)) {
      const sens = 2.5 * this.settings.sens * dt * (this.ads > 0.5 ? 0.6 : 1);
      this.player.yaw -= lx * sens;
      this.player.pitch = clamp(this.player.pitch - ly * sens * (this.settings.invert ? -1 : 1), -1.48, 1.42);
      this.lookDX += lx * 8; this.lookDY += ly * 8;
    }
    this.padAim = (b[6]?.value || 0) > 0.3 || pressed(6);
    this.padFire = (b[7]?.value || 0) > 0.3 || pressed(7);
    if (this.padFire && !this.padFirePrev) this.triggerEdge = true;
    this.padFirePrev = this.padFire;
    if (this.state === 'playing') {
      if (edge(0)) this.tryJump();
      if (edge(2)) this.startReload();
      if (edge(3)) this.swapWeapon();
      if (edge(8)) this.openShop();
      if (edge(9)) this.pause();
    } else if (this.state === 'paused' && !this.shopOpen) {
      if (edge(9)) this.resume();
    } else if (this.state === 'menu') {
      if (edge(9) || edge(0)) this.startRun();
    }
    this.padPrev = b.map(x => x.pressed);
  }

  /* ── weapons & shooting ────────────────────────────────────── */
  _currentWeapon() { return WEAPONS[this.currentSlot === 'primary' ? this.slots.primary : this.slots.secondary]; }
  _currentAmmo() { return this.ammo[this._currentWeapon().id]; }

  equip(slot, silent = false) {
    if (slot === 'primary' && !this.slots.primary) return;
    this.currentSlot = slot;
    const id = slot === 'primary' ? this.slots.primary : this.slots.secondary;
    if (!this.ammo[id]) this.ammo[id] = { mag: WEAPONS[id].mag, res: WEAPONS[id].reserveMax };
    for (const [wid, m] of Object.entries(this.gunModels)) m.visible = wid === id;
    this.reloading = false;
    this.reloadT = 0;
    this.ui['reload-fill'].style.width = '0%';
    this.ui['reload-ring-fill'].style.strokeDashoffset = '113';
    this.ui['reload-ring-fill'].parentElement.parentElement.classList.remove('on');
    if (!silent) { this.swapT = 0.34; this.audio.reloadStart(); }
    this._renderWeaponSlots();
    this._updateHud(true);
  }

  swapWeapon() {
    if (this.state !== 'playing') return;
    if (!this.slots.primary) { this.toast('SIDEARM ONLY — VISIT THE ARMORY'); this.audio.error(); return; }
    this.reloading = false;
    this.equip(this.currentSlot === 'primary' ? 'secondary' : 'primary');
  }

  startReload() {
    if (this.state !== 'playing' || this.reloading) return;
    const w = this._currentWeapon();
    const a = this._currentAmmo();
    if (a.mag >= w.mag || a.res <= 0) {
      if (a.res <= 0 && a.mag < w.mag) this.toast('NO RESERVE AMMO — BUY MORE');
      return;
    }
    this.reloading = true;
    this.reloadDur = w.reload;
    this.reloadT = w.reload;
    this.audio.reloadStart();
    this.ui['reload-ring-fill'].parentElement.parentElement.classList.add('on');
    this.ui['reload-fill'].parentElement.classList.add('on');
  }

  _finishReload() {
    const w = this._currentWeapon();
    const a = this._currentAmmo();
    const need = w.mag - a.mag;
    const take = Math.min(need, a.res);
    a.mag += take; a.res -= take;
    this.reloading = false;
    this.audio.reloadEnd();
    this.ui['reload-ring-fill'].parentElement.parentElement.classList.remove('on');
    this.ui['reload-fill'].parentElement.classList.remove('on');
    this.ui['reload-fill'].style.width = '0%';
    this._updateHud(true);
  }

  _updateWeapon(dt) {
    const w = this._currentWeapon();
    const a = this._currentAmmo();
    const p = this.player;

    if (this.reloading) {
      this.reloadT -= dt;
      const prog = clamp(1 - this.reloadT / this.reloadDur, 0, 1);
      this.ui['reload-fill'].style.width = `${prog * 100}%`;
      this.ui['reload-ring-fill'].style.strokeDashoffset = String(113 - prog * 113);
      if (this.reloadT <= 0) this._finishReload();
    }

    this.fireCD = Math.max(0, this.fireCD - dt);
    const wantsFire = this.trigger || this.padFire;
    if (wantsFire) {
      if (w.auto || this.triggerEdge) this.tryFire();
    }
    this.triggerEdge = false;

    const aiming = (this.aimHeld || this.padAim) && !this.dead;
    this.ads = clamp(this.ads + (aiming ? 1 : -1) * dt * 8.5, 0, 1);
    this.bloom = Math.max(0, this.bloom - dt * 2.4);

    const fovTarget = this.baseFov - (this.baseFov - w.adsFov) * this.ads + (this.sprinting && this.ads < 0.3 ? 1.6 : 0);
    if (Math.abs(this.camera.fov - fovTarget) > 0.03) {
      this.camera.fov = lerp(this.camera.fov, fovTarget, Math.min(1, dt * 12));
      this.camera.updateProjectionMatrix();
    }
    const scoped = w.scoped && this.ads > 0.72;
    this.ui['scope-overlay'].classList.toggle('on', scoped);
    this.ui.crosshair.classList.toggle('hidden', scoped);
    this.gunRig.visible = !scoped;
    this.ui.crosshair.classList.toggle('wide', !scoped && (this.bloom > 0.35 || this.inputMag > 0.7 || w.spread > 0.05));

    this._updateWeaponVisual(dt);

    if (this.muzzleT > 0) {
      this.muzzleT -= dt;
      const m = this.gunModels[w.id];
      if (m) {
        const f = m.userData.flash;
        f.material.opacity = clamp(this.muzzleT / 0.05, 0, 1);
        m.userData.flashLight.intensity = this.muzzleT > 0 ? 4.2 : 0;
        if (this.muzzleT <= 0) f.visible = false;
      }
    }
    this.ui['ammo-mag'].textContent = a.mag;
    this.ui['ammo-reserve'].textContent = a.res;
    this.ui['ammo-mag'].parentElement.classList.toggle('low', a.mag <= Math.ceil(w.mag * 0.2));
  }

  _updateWeaponVisual(dt) {
    if (!this.gunRig) return;
    const w = this._currentWeapon();
    const targetSwayX = clamp(-this.lookDX * 0.00045, -0.025, 0.025);
    const targetSwayY = clamp(this.lookDY * 0.00035, -0.02, 0.02);
    this.swayX = lerp(this.swayX, targetSwayX, Math.min(1, dt * 8));
    this.swayY = lerp(this.swayY, targetSwayY, Math.min(1, dt * 8));
    this.lookDX = 0; this.lookDY = 0;

    const ads = this.ads;
    const hip = WEAPON_RIG.hip, ad = WEAPON_RIG.ads;
    let px = lerp(hip.x, ad.x, ads) + this.swayX * (1 - ads * 0.7);
    let py = lerp(hip.y, ad.y, ads) + this.swayY * (1 - ads * 0.7);
    let pz = lerp(hip.z, ad.z, ads);
    const mag = this.player.speed;
    const bobScale = (1 - ads * 0.78) * Math.min(1, mag / 5);
    px += Math.sin((this.bobPhase || 0)) * 0.011 * bobScale;
    py += Math.abs(Math.cos((this.bobPhase || 0))) * 0.009 * bobScale;
    let roll = 0;
    if (this.reloading) {
      const prog = clamp(1 - this.reloadT / this.reloadDur, 0, 1);
      const s = Math.sin(prog * Math.PI);
      py -= 0.14 * s; roll += 0.55 * s;
    }
    if (this.swapT > 0) {
      this.swapT = Math.max(0, this.swapT - dt);
      const prog = 1 - this.swapT / 0.34;
      const s = Math.sin(prog * Math.PI);
      py -= 0.2 * s; roll -= 0.35 * s;
    }
    if (this.sprinting && this.ads < 0.3 && this.inputMag > 0.25) {
      py -= 0.035; roll += 0.12;
      px += Math.sin((this.bobPhase || 0) * 2) * 0.008;
    }
    pz += this.gunKick * 0.065;
    py += this.gunKick * 0.018;
    this.gunRig.position.set(px, py, pz);
    this.gunRig.rotation.set(-this.gunKick * 0.16 + this.swayY * 0.8, 0.3 * (1 - this.ads) + this.swayX * 1.2, roll - this.swayX * 0.8);
    this.gunKick *= Math.exp(-dt * 11);

    const model = this.gunModels[w.id];
    if (model) {
      const m = model.userData.mag;
      if (m) m.position.y = m.userData.baseY ?? (m.userData.baseY = m.position.y);
      if (m && this.reloading) {
        const prog = clamp(1 - this.reloadT / this.reloadDur, 0, 1);
        m.position.y = (m.userData.baseY ?? 0) - Math.sin(prog * Math.PI) * 0.16;
        m.position.z = (m.userData.baseZ ?? (m.userData.baseZ = m.position.z)) + Math.sin(prog * Math.PI) * 0.03;
      }
    }
  }

  tryFire() {
    if (this.state !== 'playing' || this.dead || this.shopOpen) return;
    if (this.fireCD > 0 || this.reloading) return;
    const w = this._currentWeapon();
    const a = this._currentAmmo();
    if (a.mag <= 0) {
      this.audio.empty();
      this.fireCD = 0.28;
      this.startReload();
      return;
    }
    a.mag--;
    this.shots++;
    this.fireCD = 60 / w.rpm;
    this.gunKick = Math.min(1.5, this.gunKick + 1);
    this.muzzleT = 0.055;
    this.audio.shot(w.id);
    this.audio.shellDrop();
    this.shake = Math.max(this.shake, w.shake);

    const model = this.gunModels[w.id];
    const muzzle = new THREE.Vector3();
    if (model) {
      model.userData.flash.visible = true;
      model.userData.flash.material.opacity = 1;
      model.userData.flash.material.rotation = Math.random() * Math.PI;
      model.userData.flash.scale.setScalar(0.28 + Math.random() * 0.18);
      model.userData.flashLight.intensity = 4.2;
      model.userData.flash.getWorldPosition(muzzle);
    }
    this.effects.muzzleSmoke(muzzle);

    const origin = new THREE.Vector3(this.player.x, this.player.feetY + EYE + this.bob, this.player.z);
    const baseDir = this._aimDir();
    const spread = (this.ads > 0.55 ? w.adsSpread : w.spread) * (1 + this.bloom * 0.55) * (this.player.onGround ? 1 : 1.7) * (1 + this.inputMag * 0.28);
    let anyHit = false, anyHead = false;
    const hitSet = new Set();
    const pellets = w.pellets || 1;

    for (let i = 0; i < pellets; i++) {
      let dir = this._spreadDir(baseDir, spread);
      if (this.isTouch) dir = this._aimAssist(dir);
      const hit = this._castRay(origin, dir, w.range);
      if (hit) {
        this.effects.tracers.fire(muzzle, hit.point, w.tracer);
        if (hit.type === 'zombie') {
          const z = hit.zombie;
          const head = hit.head;
          const dist = hit.dist;
          let dmg = w.damage * (head ? w.head : 1);
          if (w.id === 'shotgun') dmg *= clamp(1 - dist / 48, 0.38, 1);
          z.takeDamage(dmg, head, dir.x, dir.z);
          anyHit = true;
          if (head) anyHead = true;
          if (!hitSet.has(z)) {
            hitSet.add(z);
            this.addPoints(head ? 15 : 10, false);
          }
          this.effects.bloodBurst(hit.point.x, hit.point.y, hit.point.z, head ? 12 : 7);
        } else if (hit.type === 'wall') {
          this.effects.impact(hit.point.x, hit.point.y, hit.point.z, false);
        } else {
          this.effects.dustBurst(hit.point.x, 0.04, hit.point.z, 4);
        }
      } else {
        const far = origin.clone().addScaledVector(dir, w.range);
        this.effects.tracers.fire(muzzle, far, w.tracer);
      }
      if (pellets > 4 && i >= 4) continue;
    }

    if (this.isTouch) this._burstAtCrosshair = true;
    if (anyHit) {
      this.hits++;
      this.audio.hit(anyHead);
      this._showHitmarker(anyHead);
      this.ui['hit-flash'].classList.remove('on');
      void this.ui['hit-flash'].offsetWidth;
      this.ui['hit-flash'].classList.add('on');
    }

    this.viewKick.x += w.recoil * (this.ads > 0.5 ? 0.65 : 1) * (0.8 + Math.random() * 0.4);
    this.viewKick.y += (Math.random() - 0.5) * w.recoil * 0.6;
    this.viewKick.x = clamp(this.viewKick.x, -0.16, 0.16);
    this.bloom = Math.min(2.4, this.bloom + w.recoil * 9 + 0.05);
    this._updateHud(true);
    if (a.mag === 0 && a.res > 0) setTimeout(() => { if (this.state === 'playing' && !this.reloading && this._currentAmmo().mag === 0) this.startReload(); }, 260);
  }

  _aimDir() {
    const e = new THREE.Euler(this.player.pitch, this.player.yaw, 0, 'YXZ');
    return new THREE.Vector3(0, 0, -1).applyEuler(e);
  }

  _spreadDir(dir, spread) {
    const right = new THREE.Vector3().crossVectors(dir, new THREE.Vector3(0, 1, 0));
    if (right.lengthSq() < 0.0001) right.set(1, 0, 0);
    right.normalize();
    const up = new THREE.Vector3().crossVectors(right, dir).normalize();
    const a = Math.random() * Math.PI * 2;
    const r = Math.sqrt(Math.random()) * spread;
    return dir.clone().addScaledVector(right, Math.cos(a) * r).addScaledVector(up, Math.sin(a) * r).normalize();
  }

  _aimAssist(dir) {
    let best = null, bestDot = Math.cos(0.055), bestDist = 55;
    for (const z of this.zombies) {
      if (!z.alive) continue;
      const tx = z.root.position.x - this.player.x;
      const ty = 1.3 * z.root.scale.x + this.player.feetY - (this.player.feetY + EYE);
      const tz = z.root.position.z - this.player.z;
      const d = Math.hypot(tx, ty, tz);
      if (d > 55 || d < 1) continue;
      const dot = (tx * dir.x + ty * dir.y + tz * dir.z) / d;
      if (dot > bestDot) { bestDot = dot; best = { x: tx / d, y: ty / d, z: tz / d }; bestDist = d; }
    }
    if (best && bestDist < 55) {
      return dir.clone().lerp(new THREE.Vector3(best.x, best.y, best.z), 0.42).normalize();
    }
    return dir;
  }

  _castRay(origin, dir, maxDist) {
    let bestT = maxDist, type = null, zombie = null, head = false;
    for (const c of this.world.colliders) {
      const t = this._rayAABB(origin, dir, c);
      if (t !== null && t > 0.05 && t < bestT) { bestT = t; type = 'wall'; zombie = null; }
    }
    if (dir.y < -0.0001) {
      const t = -origin.y / dir.y;
      if (t > 0.05 && t < bestT) { bestT = t; type = 'ground'; zombie = null; }
    }
    for (const z of this.zombies) {
      if (!z.alive) continue;
      const s = z.root.scale.x;
      const px = z.root.position.x, py = z.root.position.y, pz = z.root.position.z;
      const torso = this._raySphere(origin, dir, px, py + 1.35 * s, pz, 0.38 * s);
      const headT = this._raySphere(origin, dir, px, py + 1.82 * s, pz, 0.21 * s);
      let t = null, isHead = false;
      if (headT !== null && (torso === null || headT <= torso)) { t = headT; isHead = true; }
      else if (torso !== null) { t = torso; isHead = false; }
      if (t !== null && t > 0.05 && t < bestT) { bestT = t; type = 'zombie'; zombie = z; head = isHead; }
    }
    if (!type) return null;
    const point = origin.clone().addScaledVector(dir, bestT);
    return { type, point, dist: bestT, zombie, head };
  }

  _raySphere(o, d, cx, cy, cz, r) {
    const ox = o.x - cx, oy = o.y - cy, oz = o.z - cz;
    const b = ox * d.x + oy * d.y + oz * d.z;
    const c = ox * ox + oy * oy + oz * oz - r * r;
    const h = b * b - c;
    if (h < 0) return null;
    const t = -b - Math.sqrt(h);
    return t >= 0 ? t : null;
  }

  _rayAABB(o, d, c) {
    let tmin = 0, tmax = 220;
    for (const axis of ['x', 'y', 'z']) {
      const min = c['min' + axis.toUpperCase()], max = c['max' + axis.toUpperCase()];
      const od = o[axis], dd = d[axis];
      if (Math.abs(dd) < 1e-8) {
        if (od < min || od > max) return null;
      } else {
        let t1 = (min - od) / dd, t2 = (max - od) / dd;
        if (t1 > t2) { const tmp = t1; t1 = t2; t2 = tmp; }
        tmin = Math.max(tmin, t1); tmax = Math.min(tmax, t2);
        if (tmin > tmax) return null;
      }
    }
    return tmin;
  }

  addPoints(n, show) {
    this.points += n;
    if (show && this.ui['points-gain']) {
      this.ui['points-gain'].textContent = `+${n}`;
      this.ui['points-gain'].classList.remove('on');
      void this.ui['points-gain'].offsetWidth;
      this.ui['points-gain'].classList.add('on');
    }
  }

  /* ── damage & death ────────────────────────────────────────── */
  damagePlayer(amount, zombie) {
    if (this.state !== 'playing' || this.dead) return;
    let dmg = amount;
    if (this.player.armor > 0) {
      const absorbed = Math.min(this.player.armor, dmg * 0.5);
      this.player.armor -= absorbed;
      dmg -= absorbed;
    }
    this.player.health = Math.max(0, this.player.health - dmg);
    this.lastDamage = this.elapsed;
    this.shake = Math.max(this.shake, 0.16);
    this.audio.hurt();
    this.ui['damage-flash'].classList.remove('hit');
    void this.ui['damage-flash'].offsetWidth;
    this.ui['damage-flash'].classList.add('hit');
    clearTimeout(this._dmgTO);
    this._dmgTO = setTimeout(() => this.ui['damage-flash'].classList.remove('hit'), 170);
    this.ui['low-health'].classList.toggle('on', this.player.health < 35);
    this._updateHud(true);
    if (this.player.health <= 0) this.die();
  }

  die() {
    if (this.state === 'dead') return;
    this.state = 'dead';
    this.dead = true;
    this.trigger = false; this.aimHeld = false;
    this.ui['scope-overlay'].classList.remove('on');
    this.ui['wave-banner'].classList.remove('show');
    this.ui['prompt'].classList.remove('on');
    this.crosshairHide(true);
    if (document.pointerLockElement) document.exitPointerLock();
    const score = this.points + this.kills * 75 + this.wave * 150 + this.headshots * 25;
    this.runScore = score;
    const newBest = this.wave > this.best.wave;
    this.best.wave = Math.max(this.best.wave, this.wave);
    this.best.score = Math.max(this.best.score, score);
    this.best.kills = Math.max(this.best.kills, this.kills);
    this._persist();
    this.ui['over-wave'].textContent = String(this.wave).padStart(2, '0');
    this.ui['over-kills'].textContent = fmt(this.kills);
    this.ui['over-headshots'].textContent = fmt(this.headshots);
    this.ui['over-score'].textContent = fmt(score);
    this.ui['over-best'].textContent = newBest ? `NEW PERSONAL BEST — WAVE ${String(this.wave).padStart(2, '0')}` : `PERSONAL BEST — WAVE ${String(this.best.wave).padStart(2, '0')}`;
    this.ui['over-sub'].textContent = this.wave >= 8 ? 'A good stand. The basin still belongs to the dead.' : 'The outpost belongs to the dead.';
    this.ui.gameover.hidden = false;
    this._refreshMenu();
    this.audio.waveClear();
  }

  crosshairHide(v) {
    this.ui.crosshair.classList.toggle('hidden', v);
  }

  /* ── zombies & waves ───────────────────────────────────────── */
  _updateZombies(dt) {
    for (let i = this.zombies.length - 1; i >= 0; i--) {
      const z = this.zombies[i];
      z.update(dt, this.player, this.camera);
      if (z.removed) this.zombies.splice(i, 1);
    }
  }

  removeZombie(z) {
    z.removed = true;
    this.scene.remove(z.root);
  }

  onZombieKilled(z, head) {
    this.kills++;
    this.waveKilled++;
    if (head) this.headshots++;
    const bonus = (z.type === 'brute' ? 100 : 0) + (head ? 50 : 0);
    this.addPoints(100 + bonus, true);
    this.audio.kill();
    const label = z.type === 'brute' ? 'BRUTE' : z.type === 'runner' ? 'RUNNER' : 'WALKER';
    this.feed(`${head ? 'HEADSHOT' : 'ELIMINATED'} · ${label} <b>+${100 + bonus}</b>`, head);
    this._updateHud(true);
  }

  _updateWaves(dt) {
    if (this.intermission > 0) {
      this.intermission -= dt;
      if (this.intermission <= 0) this.beginWave(this.nextWave);
      return;
    }
    if (!this.waveActive) return;
    const alive = this.zombies.reduce((n, z) => n + (z.alive ? 1 : 0), 0);
    if (this.spawnQueue > 0) {
      this.spawnTimer -= dt;
      if (this.spawnTimer <= 0 && alive < this.maxAlive) {
        this._spawnZombie();
        this.spawnQueue--;
        this.spawnTimer = Math.max(0.28, this.spawnInterval - Math.random() * 0.15);
      }
    } else if (alive === 0) {
      this._waveCleared();
    }
  }

  beginWave(n) {
    this.wave = n;
    this.waveActive = true;
    this.waveKilled = 0;
    this.spawnQueue = 5 + n * 3;
    this.waveTotal = this.spawnQueue;
    this.maxAlive = Math.min(this.isTouch ? 12 : 20, 5 + n * 2);
    this.spawnInterval = Math.max(0.32, 1.2 - n * 0.045);
    this.spawnTimer = 0.8;
    this.intermission = 0;
    this._showBanner('INCOMING', `WAVE ${String(n).padStart(2, '0')}`, n % 5 === 0 ? 'BRUTE SIGNATURE DETECTED — HOLD THE LINE' : 'HOLD THE OUTPOST — THEY ARE COMING', n % 5 === 0 ? 'danger' : '', 3.2);
    this.audio.waveStart(n);
    this.feed(`<b>WAVE ${String(n).padStart(2, '0')}</b> · ${this.waveTotal} HOSTILES INBOUND`);
    if (n > 1) this.toast(`WAVE ${String(n).padStart(2, '0')} — DIFFICULTY INCREASED`);
  }

  _spawnZombie() {
    let spawn = null;
    for (let i = 0; i < 10; i++) {
      const p = this.world.getSpawnPoint(this.player);
      if (p && !this.world.isBlocked(p.x + (Math.random() - 0.5) * 2, p.z + (Math.random() - 0.5) * 2, 0.5)) {
        spawn = p; break;
      }
    }
    if (!spawn) spawn = { x: -24, z: -26 };
    const x = clamp(spawn.x + (Math.random() - 0.5) * 2.4, -31, 35);
    const z = clamp(spawn.z + (Math.random() - 0.5) * 2.4, -35, 37);
    let type = 'walker';
    const bruteChance = this.wave >= 5 ? Math.min(0.19, 0.05 + (this.wave - 5) * 0.016) : 0;
    const runnerChance = this.wave >= 2 ? Math.min(0.5, 0.14 + this.wave * 0.035) : 0;
    if (Math.random() < bruteChance) type = 'brute';
    else if (Math.random() < runnerChance) type = 'runner';
    const zombie = new Zombie(this, type, x, z, this.wave);
    this.zombies.push(zombie);
    this.effects.dustBurst(x, 0.1, z, 7);
    if (type === 'brute') {
      this.feed('⚠ <b>BRUTE</b> HAS ENTERED THE BASIN');
      this.toast('BRUTE INBOUND — FOCUS FIRE');
      this.shake = Math.max(this.shake, 0.05);
    }
  }

  _waveCleared() {
    this.waveActive = false;
    const bonus = 200 + this.wave * 50;
    this.addPoints(bonus, true);
    this.intermission = 8.5;
    this.nextWave = this.wave + 1;
    this._showBanner('SITE SECURED', `WAVE ${String(this.wave).padStart(2, '0')} CLEARED`, `SURVIVAL BONUS +${bonus} PTS — REARM BEFORE THE NEXT WAVE`, 'clear', 4.2);
    this.audio.waveClear();
    this.feed(`<b>WAVE ${String(this.wave).padStart(2, '0')} CLEARED</b> · +${bonus} PTS`);
    this.toast('ARMORY UPLINK AVAILABLE — PRESS B');
    this._updateHud(true);
  }

  /* ── HUD / feedback ────────────────────────────────────────── */
  _updateHud(force = false) {
    const w = this._currentWeapon();
    const a = this._currentAmmo();
    const alive = this.zombies.reduce((n, z) => n + (z.alive ? 1 : 0), 0);
    const remaining = alive + this.spawnQueue;
    const u = this.ui;
    u['wave-value'].textContent = String(Math.max(1, this.wave)).padStart(2, '0');
    u['points-value'].textContent = fmt(this.points);
    u['health-value'].textContent = Math.ceil(this.player.health);
    u['armor-value'].textContent = Math.ceil(this.player.armor);
    const hp = clamp(this.player.health / 100, 0, 1);
    u['health-fill'].style.transform = `scaleX(${hp})`;
    u['health-ghost'].style.transform = `scaleX(${hp})`;
    u['armor-fill'].style.transform = `scaleX(${clamp(this.player.armor / 100, 0, 1)})`;
    u['health-fill'].closest('.vital').classList.toggle('low', this.player.health < 35);
    u['low-health'].classList.toggle('on', this.player.health < 35 && this.state === 'playing');
    if (this.intermission > 0 && this.waveActive === false) {
      u['enemy-count'].innerHTML = `<i></i> NEXT WAVE IN ${Math.ceil(this.intermission)}s — REARM`;
      u['wave-progress'].style.width = '100%';
    } else {
      u['enemy-count'].innerHTML = `<i></i> ${remaining} HOSTILES REMAINING`;
      const prog = this.waveTotal ? clamp(this.waveKilled / this.waveTotal, 0, 1) : 0;
      u['wave-progress'].style.width = `${prog * 100}%`;
    }
    u['weapon-name'].textContent = this.isTouch ? w.short : w.name;
    u['weapon-type'].textContent = w.type;
    u['fire-mode'].textContent = w.scoped ? 'BOLT · SCOPED' : (w.auto ? 'FULL AUTO' : 'SEMI AUTO');
    u['weapon-hint'].textContent = this.isTouch ? 'HOLD FIRE · TAP AIM' : 'LMB FIRE · RMB AIM · B ARMORY';
    u['ammo-mag'].textContent = a.mag;
    u['ammo-reserve'].textContent = a.res;
    u['ammo-mag'].parentElement.classList.toggle('low', a.mag <= Math.ceil(w.mag * 0.2));
    u['low-health'].classList.toggle('on', this.player.health < 35 && this.state === 'playing');
    if (this.padConnected) u['pad-status'].classList.add('on');
    if (force) this._renderWeaponSlots();
  }

  _renderWeaponSlots() {
    const u = this.ui;
    if (!u['weapon-slots']) return;
    const parts = [];
    if (this.slots.primary) {
      const w = WEAPONS[this.slots.primary];
      parts.push(`<span class="wslot ${this.currentSlot === 'primary' ? 'active' : ''}">1 · ${w.short}</span>`);
    }
    parts.push(`<span class="wslot ${this.currentSlot === 'secondary' ? 'active' : ''}">2 · M9</span>`);
    u['weapon-slots'].innerHTML = parts.join('');
  }

  _updateMinimap() {
    if (!this.mapCtx) this.mapCtx = this.ui.minimap.getContext('2d');
    this.world.drawMinimap(this.mapCtx, this.player, this.zombies, this.player.yaw);
  }

  _showBanner(kicker, title, sub, type = '', duration = 3) {
    const b = this.ui['wave-banner'];
    this.ui['banner-kicker'].textContent = kicker;
    this.ui['banner-title'].textContent = title;
    this.ui['banner-sub'].textContent = sub;
    b.className = `wave-banner show ${type}`;
    clearTimeout(this._bannerTO);
    this._bannerTO = setTimeout(() => b.classList.remove('show'), duration * 1000);
  }

  _showHitmarker(head) {
    const hm = this.ui.hitmarker;
    hm.classList.remove('on', 'head');
    void hm.offsetWidth;
    hm.classList.add('on');
    hm.classList.toggle('head', !!head);
    clearTimeout(this._hmTO);
    this._hmTO = setTimeout(() => hm.classList.remove('on', 'head'), 240);
  }

  feed(html, head = false) {
    const el = document.createElement('div');
    el.className = `feed-item${head ? ' head' : ''}`;
    el.innerHTML = html;
    this.ui.feed.prepend(el);
    while (this.ui.feed.children.length > 5) this.ui.feed.lastElementChild.remove();
    setTimeout(() => { el.classList.add('out'); setTimeout(() => el.remove(), 600); }, 3600);
  }

  toast(text, duration = 2.4) {
    const el = this.ui['center-toast'];
    el.textContent = text;
    el.classList.add('on');
    clearTimeout(this._toastTO);
    this._toastTO = setTimeout(() => el.classList.remove('on'), duration * 1000);
  }

  shopToast(text) {
    const el = this.ui['shop-toast'];
    el.textContent = text;
    el.classList.add('on');
    clearTimeout(this._shopToastTO);
    this._shopToastTO = setTimeout(() => el.classList.remove('on'), 2200);
  }

  _updatePrompt() {
    let near = null, nd = 4.4;
    for (const st of this.world.buyStations) {
      const d = Math.hypot(st.worldX - this.player.x, st.worldZ - this.player.z);
      if (d < nd) { nd = d; near = st; }
    }
    this.nearStation = near;
    const el = this.ui['prompt'];
    if (near && this.state === 'playing' && !this.shopOpen) {
      this.ui['prompt-text'].textContent = this.isTouch
        ? `TAP TO OPEN ARMORY · ${near.label}`
        : `FIELD ARMORY · ${near.label} — PRESS E`;
      el.classList.add('on');
    } else {
      el.classList.remove('on');
    }
  }

  /* ── armory ────────────────────────────────────────────────── */
  openShop(fromPause = false) {
    if (this.state === 'dead' || this.state === 'menu' || this.shopOpen) return;
    this.shopFromPause = !!fromPause;
    this.shopOpen = true;
    this.state = 'paused';
    this.trigger = false; this.aimHeld = false;
    this.ui.pause.hidden = true;
    this.ui.shop.hidden = false;
    this.ui['prompt'].classList.remove('on');
    if (document.pointerLockElement) document.exitPointerLock();
    this.shopTab = this.shopTab || 'weapons';
    for (const t of this.ui.shopTabs) t.classList.toggle('active', t.dataset.tab === this.shopTab);
    this._renderShop();
  }

  closeShop() {
    if (!this.shopOpen) return;
    this.shopOpen = false;
    this.ui.shop.hidden = true;
    if (this.shopFromPause) {
      this.state = 'paused';
      this.ui.pause.hidden = false;
    } else {
      this.state = 'playing';
      this.last = performance.now();
      if (!this.isTouch) this._lockPointer();
    }
    this.shopFromPause = false;
  }

  _iconFor(kind) {
    this._icons = this._icons || {};
    if (this._icons[kind]) return this._icons[kind];
    const t = makeWeaponSilhouette(kind);
    const url = t.image.toDataURL();
    this._icons[kind] = url;
    return url;
  }

  _renderShop() {
    const tab = this.shopTab || 'weapons';
    const u = this.ui;
    const primary = this.slots.primary;
    u['shop-points'].textContent = fmt(this.points);
    u['shop-wave'].textContent = String(Math.max(1, this.wave)).padStart(2, '0');
    u['shop-kills'].textContent = fmt(this.kills);
    u['shop-accuracy'].textContent = `${this.shots ? Math.round(this.hits / this.shots * 100) : 0}%`;
    u['shop-headshots'].textContent = fmt(this.headshots);
    const cards = [];

    if (tab === 'weapons') {
      for (const id of WEAPON_ORDER) {
        const w = WEAPONS[id];
        const owned = primary === id;
        const can = this.points >= w.price;
        cards.push(`
          <div class="shop-item ${owned ? 'owned' : ''}">
            <div class="gun-art"><img src="${this._iconFor(w.kind)}" alt=""></div>
            <div class="shop-copy">
              <span class="cat">${w.type} · ${w.damage}${w.pellets > 1 ? '×' + w.pellets : ''} DMG</span>
              <b>${w.name}</b>
              <small>${w.mag} MAG · ${w.rpm} RPM · ${w.auto ? 'AUTO' : 'SEMI'}${w.scoped ? ' · SCOPED' : ''}</small>
            </div>
            <div class="shop-price"><b class="${owned ? 'free' : ''}">${owned ? 'OWNED' : fmt(w.price)}</b><span>${owned ? 'EQUIPPED' : 'PTS'}</span></div>
            <button class="shop-buy" data-buy="weapon:${id}" ${owned || !can ? 'disabled' : ''}>${owned ? 'ACTIVE' : 'BUY'}</button>
          </div>`);
      }
    } else {
      const ownedIds = ['pistol', ...(primary ? [primary] : [])];
      for (const id of ownedIds) {
        const w = WEAPONS[id];
        const am = this.ammo[id] || { mag: 0, res: 0 };
        const full = am.res >= w.reserveMax;
        cards.push(`
          <div class="shop-item ${full ? 'locked' : ''}">
            <div class="gun-art"><img src="${this._iconFor('ammo')}" alt=""></div>
            <div class="shop-copy">
              <span class="cat">AMMUNITION · ${w.type}</span>
              <b>${w.short} RESERVE ×${w.reserveMax}</b>
              <small>${am.res} IN RESERVE · ${full ? 'FULL' : 'REFILLS TO MAX'}</small>
            </div>
            <div class="shop-price"><b>${full ? 'FULL' : fmt(w.ammoPrice)}</b><span>${full ? 'STOCKED' : 'PTS'}</span></div>
            <button class="shop-buy" data-buy="ammo:${id}" ${full || this.points < w.ammoPrice ? 'disabled' : ''}>${full ? 'MAX' : 'BUY'}</button>
          </div>`);
      }
      const missing = ownedIds.reduce((n, id) => n + Math.max(0, WEAPONS[id].reserveMax - (this.ammo[id]?.res || 0)), 0);
      cards.push(`
        <div class="shop-item">
          <div class="gun-art"><img src="${this._iconFor('fullammo')}" alt=""></div>
          <div class="shop-copy"><span class="cat">SUPPLY DROP</span><b>FULL AMMO RESUPPLY</b><small>${missing ? `REFILLS ALL ${ownedIds.length} WEAPONS` : 'ALL RESERVES STOCKED'}</small></div>
          <div class="shop-price"><b>900</b><span>PTS</span></div>
          <button class="shop-buy" data-buy="fullammo" ${!missing || this.points < 900 ? 'disabled' : ''}>${!missing ? 'FULL' : 'BUY'}</button>
        </div>`);
      cards.push(`
        <div class="shop-item">
          <div class="gun-art"><img src="${supplyIcon('medkit')}" alt=""></div>
          <div class="shop-copy"><span class="cat">MEDICAL</span><b>FIELD MEDKIT</b><small>RESTORES 50 HEALTH</small></div>
          <div class="shop-price"><b>300</b><span>PTS</span></div>
          <button class="shop-buy" data-buy="medkit" ${this.player.health >= 100 || this.points < 300 ? 'disabled' : ''}>${this.player.health >= 100 ? 'FULL' : 'BUY'}</button>
        </div>`);
      cards.push(`
        <div class="shop-item">
          <div class="gun-art"><img src="${supplyIcon('armor')}" alt=""></div>
          <div class="shop-copy"><span class="cat">PROTECTION</span><b>BALLISTIC ARMOR</b><small>ABSORBS 50% OF DAMAGE · 100 ARMOR</small></div>
          <div class="shop-price"><b>600</b><span>PTS</span></div>
          <button class="shop-buy" data-buy="armor" ${this.player.armor >= 100 || this.points < 600 ? 'disabled' : ''}>${this.player.armor >= 100 ? 'FULL' : 'BUY'}</button>
        </div>`);
    }
    u['shop-grid'].innerHTML = cards.join('');
  }

  _buy(key) {
    if (this.state === 'dead' || this.state === 'menu') return;
    const [type, id] = key.split(':');
    if (type === 'weapon') {
      const w = WEAPONS[id];
      if (this.slots.primary === id) { this.equip('primary'); this.closeShop(); return; }
      if (this.points < w.price) { this.audio.error(); this.shopToast('INSUFFICIENT POINTS'); return; }
      this.points -= w.price;
      this.slots.primary = id;
      this.ammo[id] = { mag: w.mag, res: w.reserveMax };
      this.equip('primary', true);
      this.audio.purchase();
      this.shopToast(`${w.short} ACQUIRED — EQUIPPED`);
      this.feed(`<b>${w.short}</b> ACQUIRED · −${fmt(w.price)} PTS`);
      this.toast(`${w.short} EQUIPPED`);
    } else if (type === 'ammo') {
      const w = WEAPONS[id];
      const am = this.ammo[id];
      if (!am || am.res >= w.reserveMax) { this.audio.error(); this.shopToast('RESERVE ALREADY FULL'); return; }
      if (this.points < w.ammoPrice) { this.audio.error(); this.shopToast('INSUFFICIENT POINTS'); return; }
      this.points -= w.ammoPrice;
      am.res = w.reserveMax;
      this.audio.purchase();
      this.shopToast(`${w.short} AMMO RESUPPLIED`);
      this.feed(`<b>${w.short}</b> AMMO RESUPPLIED · −${fmt(w.ammoPrice)} PTS`);
    } else if (type === 'fullammo') {
      if (this.points < 900) { this.audio.error(); this.shopToast('INSUFFICIENT POINTS'); return; }
      this.points -= 900;
      for (const id2 of Object.keys(this.ammo)) this.ammo[id2].res = WEAPONS[id2].reserveMax;
      this.audio.purchase();
      this.shopToast('FULL AMMO RESUPPLY COMPLETE');
      this.feed('<b>FULL AMMO</b> RESUPPLY DELIVERED · −900 PTS');
    } else if (type === 'medkit') {
      if (this.player.health >= 100) { this.audio.error(); return; }
      if (this.points < 300) { this.audio.error(); this.shopToast('INSUFFICIENT POINTS'); return; }
      this.points -= 300;
      this.player.health = Math.min(100, this.player.health + 50);
      this.audio.pickup();
      this.shopToast('MEDKIT USED · +50 HEALTH');
      this.feed('<b>MEDKIT</b> USED · +50 HEALTH');
    } else if (type === 'armor') {
      if (this.player.armor >= 100) { this.audio.error(); return; }
      if (this.points < 600) { this.audio.error(); this.shopToast('INSUFFICIENT POINTS'); return; }
      this.points -= 600;
      this.player.armor = 100;
      this.audio.purchase();
      this.shopToast('BALLISTIC ARMOR EQUIPPED');
      this.feed('<b>ARMOR</b> EQUIPPED · 100 ARMOR');
    }
    this.ui['low-health'].classList.toggle('on', this.player.health < 35);
    this._updateHud(true);
    this._renderShop();
  }
}

