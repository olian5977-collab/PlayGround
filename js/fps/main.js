import * as THREE from '../../vendor/three.module.js';
import { WEAPONS, WAVE, IS_TOUCH } from './config.js';
import { DesertMap } from './map.js';
import { NavField } from './navfield.js';
import { ParticleSystem, TracerPool, createDustMotes } from './particles.js';
import { AudioEngine } from './audio.js';
import { InputManager } from './input.js';
import { Player } from './player.js';
import { WeaponSystem } from './weapons.js';
import { ZombieManager } from './zombies.js';
import { UI } from './ui.js';

const $ = (id) => document.getElementById(id);
const SETTINGS_KEY = 'dustfall.settings.v1';
const clamp = THREE.MathUtils.clamp;

// ── renderer / scene ───────────────────────────────────────────
const canvas = $('game-canvas');
let renderer;
try {
  renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: !IS_TOUCH,
    powerPreference: 'high-performance',
    alpha: false,
    stencil: false,
  });
} catch (err) {
  document.getElementById('boot-screen').innerHTML =
    '<b>WEBGL REQUIRED</b><span>This device could not create a WebGL context.</span>';
  throw err;
}
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, IS_TOUCH ? 1.35 : 2));
renderer.setSize(window.innerWidth, window.innerHeight, false);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.08;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.autoClear = false;
renderer.setClearColor(0xd6bd92, 1);

const scene = new THREE.Scene();
scene.background = new THREE.Color(0xd6bd92);

const camera = new THREE.PerspectiveCamera(72, window.innerWidth / window.innerHeight, 0.06, 760);
camera.rotation.order = 'YXZ';
scene.add(camera);

const viewScene = new THREE.Scene();
const viewCamera = new THREE.PerspectiveCamera(72, window.innerWidth / window.innerHeight, 0.01, 8);
viewCamera.position.set(0, 0, 0);

const ui = new UI();
ui.boot();

const map = new DesertMap(scene, renderer);
if (IS_TOUCH) {
  map.sunLight.shadow.mapSize.set(1024, 1024);
  map.sunLight.shadow.map?.dispose();
  map.sunLight.shadow.map = null;
}

const nav = new NavField(map.colliders, { cell: 1.25, origin: -60, size: 120, radius: 0.5 });
const particles = new ParticleSystem(scene);
const tracers = new TracerPool(scene, 24);
const dust = createDustMotes(scene);
const audio = new AudioEngine();
const player = new Player(camera, map.colliders, audio);
const weapons = new WeaponSystem(camera, viewScene, audio, particles);
const zombies = new ZombieManager(scene, nav, map.colliders, audio, particles, map.spawnPoints);

const input = new InputManager({
  canvas,
  lookZone: $('look-zone'),
  joystick: $('joystick'),
  joystickKnob: $('joystick-knob'),
  fireBtn: $('btn-fire'),
  aimBtn: $('btn-aim'),
  reloadBtn: $('btn-reload'),
  jumpBtn: $('btn-jump'),
  buyBtn: $('btn-buy'),
  switchBtn: $('btn-switch'),
  pauseBtn: $('pause-btn'),
});

// ── game state ─────────────────────────────────────────────────
const state = {
  mode: 'title', // title | playing | paused | gameover
  points: 500,
  kills: 0,
  headshots: 0,
  shots: 0,
  hits: 0,
  wave: 1,
  waveState: 'intermission',
  nextWave: 1,
  toSpawn: 0,
  maxAlive: 0,
  spawnTimer: 0,
  spawnInterval: 1.6,
  intermission: WAVE.firstDelay,
  waveStatus: 'INCOMING',
  bruteSpawned: false,
  nearbyStation: null,
  nearbyPrompt: null,
  titleAngle: 0.7,
  time: 0,
};

const pickups = [];
const pickupGroup = new THREE.Group();
pickupGroup.name = 'pickups';
scene.add(pickupGroup);
let pickupGeo = null;
let pickupMaterials = null;

const _v1 = new THREE.Vector3();
const _v2 = new THREE.Vector3();
const _up = new THREE.Vector3(0, 1, 0);
const _right = new THREE.Vector3();
const _up2 = new THREE.Vector3();
const _dir = new THREE.Vector3();

let navTimer = 0;
let perfAccum = 0;
let perfFrames = 0;

// ── settings ──────────────────────────────────────────────────
function loadSettings() {
  let data = {};
  try {
    data = JSON.parse(localStorage.getItem(SETTINGS_KEY) || '{}');
  } catch {
    data = {};
  }
  const sens = clamp(Number(data.sens) || 1, 0.5, 2);
  const vol = clamp(Number(data.vol ?? 0.7), 0, 1);
  player.sensitivity = 0.00225 * sens;
  audio.volume = vol;
  const sensEl = $('sens-slider');
  const volEl = $('vol-slider');
  if (sensEl) sensEl.value = sens;
  if (volEl) volEl.value = vol;
  $('sens-value').textContent = sens.toFixed(2);
  $('vol-value').textContent = Math.round(vol * 100);
}

function saveSettings() {
  try {
    localStorage.setItem(
      SETTINGS_KEY,
      JSON.stringify({
        sens: Number($('sens-slider').value),
        vol: Number($('vol-slider').value),
      })
    );
  } catch {
    /* storage can be unavailable in embedded webviews */
  }
}

loadSettings();

$('sens-slider').addEventListener('input', (e) => {
  const v = Number(e.target.value);
  player.sensitivity = 0.00225 * v;
  $('sens-value').textContent = v.toFixed(2);
  saveSettings();
});
$('vol-slider').addEventListener('input', (e) => {
  const v = Number(e.target.value);
  audio.setVolume(v);
  $('vol-value').textContent = Math.round(v * 100);
  saveSettings();
});

// ── utility ───────────────────────────────────────────────────
function requestLock() {
  if (IS_TOUCH) return;
  try {
    const p = canvas.requestPointerLock?.();
    if (p && p.catch) p.catch(() => {});
  } catch {
    /* pointer lock is optional */
  }
}

function releaseLock() {
  try {
    document.exitPointerLock?.();
  } catch {
    /* noop */
  }
}

function tryFullscreen() {
  if (!IS_TOUCH) return;
  try {
    const el = document.documentElement;
    const p = el.requestFullscreen?.();
    if (p && p.then) {
      p.then(() => {
        try {
          screen.orientation?.lock?.('landscape')?.catch?.(() => {});
        } catch {
          /* orientation lock is best-effort */
        }
      }).catch(() => {});
    }
  } catch {
    /* fullscreen is best-effort */
  }
}

function rayAABB(origin, dir, c, maxT) {
  let tmin = 0;
  let tmax = maxT;
  if (Math.abs(dir.x) < 1e-8) {
    if (origin.x < c.minX || origin.x > c.maxX) return Infinity;
  } else {
    let t1 = (c.minX - origin.x) / dir.x;
    let t2 = (c.maxX - origin.x) / dir.x;
    if (t1 > t2) [t1, t2] = [t2, t1];
    tmin = Math.max(tmin, t1);
    tmax = Math.min(tmax, t2);
    if (tmin > tmax) return Infinity;
  }
  if (Math.abs(dir.y) < 1e-8) {
    if (origin.y < c.baseY || origin.y > c.topY) return Infinity;
  } else {
    let t1 = (c.baseY - origin.y) / dir.y;
    let t2 = (c.topY - origin.y) / dir.y;
    if (t1 > t2) [t1, t2] = [t2, t1];
    tmin = Math.max(tmin, t1);
    tmax = Math.min(tmax, t2);
    if (tmin > tmax) return Infinity;
  }
  if (Math.abs(dir.z) < 1e-8) {
    if (origin.z < c.minZ || origin.z > c.maxZ) return Infinity;
  } else {
    let t1 = (c.minZ - origin.z) / dir.z;
    let t2 = (c.maxZ - origin.z) / dir.z;
    if (t1 > t2) [t1, t2] = [t2, t1];
    tmin = Math.max(tmin, t1);
    tmax = Math.min(tmax, t2);
    if (tmin > tmax) return Infinity;
  }
  return tmin;
}

function raycastWorld(origin, dir, maxDist) {
  let bestT = maxDist;
  let hit = null;
  for (const c of map.colliders) {
    const t = rayAABB(origin, dir, c, bestT);
    if (t < bestT && t > 0.04) {
      bestT = t;
      hit = { t, ground: false };
    }
  }
  if (dir.y < -0.0001) {
    const t = -origin.y / dir.y;
    if (t > 0.04 && t < bestT) {
      bestT = t;
      hit = { t, ground: true };
    }
  }
  if (!hit) return { t: maxDist, point: null, ground: false };
  return {
    t: bestT,
    point: new THREE.Vector3(
      origin.x + dir.x * bestT,
      origin.y + dir.y * bestT,
      origin.z + dir.z * bestT
    ),
    ground: hit.ground,
  };
}

function spreadDirection(base, spread) {
  if (spread <= 0) return base.clone();
  _right.crossVectors(base, _up);
  if (_right.lengthSq() < 0.0001) _right.set(1, 0, 0);
  _right.normalize();
  _up2.crossVectors(_right, base).normalize();
  const angle = Math.random() * Math.PI * 2;
  const radius = Math.sqrt(Math.random()) * spread;
  return base
    .clone()
    .addScaledVector(_right, Math.cos(angle) * radius)
    .addScaledVector(_up2, Math.sin(angle) * radius)
    .normalize();
}

// ── wave flow ─────────────────────────────────────────────────
function startRun() {
  if (state.mode === 'playing') return;
  audio.init();
  ui.hideStart();
  ui.hideGameOver();
  ui.hidePause();
  ui.clearFeed();
  ui.showHUD();
  state.mode = 'playing';
  state.points = 500;
  state.kills = 0;
  state.headshots = 0;
  state.shots = 0;
  state.hits = 0;
  state.wave = 1;
  state.waveState = 'intermission';
  state.nextWave = 1;
  state.toSpawn = 0;
  state.intermission = WAVE.firstDelay;
  state.spawnTimer = 0;
  state.waveStatus = 'INCOMING';
  state.bruteSpawned = false;
  state.nearbyStation = null;
  state.nearbyPrompt = null;
  player.reset();
  weapons.reset();
  weapons.setVisible(true);
  zombies.clear();
  clearPickups();
  input.setEnabled(true);
  nav.compute(player.position.x, player.position.z);
  ui.banner('DEPLOYMENT', 'WAVE 1', 'HOLD THE LINE', false, 2200);
  ui.update(thisState());
  tryFullscreen();
  requestLock();
}

function beginWave(n) {
  state.wave = n;
  state.waveState = 'active';
  state.toSpawn = WAVE.baseCount + (n - 1) * WAVE.countPerWave;
  state.maxAlive = Math.min(WAVE.maxAliveCap, Math.round(WAVE.baseMaxAlive + (n - 1) * WAVE.maxAlivePerWave));
  state.spawnInterval = Math.max(
    WAVE.spawnIntervalMin,
    WAVE.spawnIntervalBase - (n - 1) * WAVE.spawnIntervalPerWave
  );
  state.spawnTimer = 0.2;
  state.bruteSpawned = false;
  state.waveStatus = 'ACTIVE';
  const danger = n % WAVE.bruteEvery === 0;
  ui.banner('INCOMING', `WAVE ${n}`, danger ? 'HEAVY HOSTILES DETECTED' : 'THE DEAD ARE MOVING', danger, 2500);
  audio.waveStart();
}

function completeWave() {
  const bonus = 100 + state.wave * 30;
  state.points += bonus;
  state.waveState = 'intermission';
  state.intermission = WAVE.intermission;
  state.nextWave = state.wave + 1;
  state.toSpawn = 0;
  state.waveStatus = `NEXT ${Math.ceil(state.intermission)}s`;
  ui.banner('WAVE CLEARED', `+${bonus}`, 'REGROUP · RELOAD · BUY', false, 2800);
  audio.waveClear();
}

function pickSpawnType() {
  if (state.wave % WAVE.bruteEvery === 0 && !state.bruteSpawned) {
    if (state.toSpawn <= 1 || Math.random() < 0.24) {
      state.bruteSpawned = true;
      return 'brute';
    }
  }
  if (state.wave >= WAVE.runnerFromWave) {
    const chance = Math.min(0.4, 0.1 + state.wave * 0.018);
    if (Math.random() < chance) return 'runner';
  }
  return 'normal';
}

function updateWaves(dt) {
  if (state.waveState === 'intermission') {
    state.intermission -= dt;
    state.waveStatus = `NEXT ${Math.max(1, Math.ceil(state.intermission))}s`;
    if (state.intermission <= 0) beginWave(state.nextWave);
    return;
  }

  if (state.waveState === 'active') {
    state.waveStatus = 'ACTIVE';
    if (state.toSpawn > 0) {
      state.spawnTimer -= dt;
      if (state.spawnTimer <= 0 && zombies.aliveCount < state.maxAlive) {
        const type = pickSpawnType();
        const z = zombies.spawn(state.wave, type, player.position);
        if (z) {
          state.toSpawn--;
          state.spawnTimer = state.spawnInterval * (0.7 + Math.random() * 0.55);
          if (type === 'brute') ui.banner('SPECIAL', 'BRUTE', 'HEAVY HOSTILE', true, 1800);
        }
      }
    }
    if (state.toSpawn <= 0 && zombies.aliveCount === 0) completeWave();
  }
}

// ── shooting ──────────────────────────────────────────────────
function handleWeaponInput(dt) {
  if (state.mode !== 'playing' || player.dead) return;

  if (input.reloadPressed) weapons.startReload();
  if (input.switchTo >= 0) weapons.switchToIndex(input.switchTo);
  else if (input.switchTo === -2) weapons.cycle(-1);
  else if (input.switchTo === -3 || input.switchPressed) weapons.cycle(1);

  const def = weapons.def;
  // Automatic weapons normally read fireHeld, but also honor a very short tap
  // that begins and ends between two frames on a low-FPS device.
  const wantFire = def.auto ? input.fireHeld || input.firePressed : input.firePressed;
  if (!wantFire) return;

  const shot = weapons.fire();
  if (!shot) return;

  state.shots++;
  player.addRecoil(def.recoil * (1 - weapons.ads * 0.35), (Math.random() - 0.5) * def.recoil * 0.7);
  camera.updateMatrixWorld();
  const muzzle = weapons.muzzleWorld(camera).clone();
  const origin = camera.position.clone();
  // Use the actual camera aim (includes recoil and shake) so shots land where
  // the crosshair points instead of at the un-kicked base yaw/pitch.
  const baseDir = camera.getWorldDirection(new THREE.Vector3());
  const moveSpread = (1 - weapons.ads) * Math.min(0.028, player.horizontalSpeed * 0.0045);
  const airSpread = player.grounded ? 0 : 0.012;
  const spread = shot.spread + moveSpread + airSpread;
  const worldHit = raycastWorld(origin, baseDir, 130);
  let anyHit = false;
  let anyHead = false;

  for (let p = 0; p < shot.pellets; p++) {
    const dir = spreadDirection(baseDir, spread);
    const wall = p === 0 ? worldHit : raycastWorld(origin, dir, 130);
    const zHit = zombies.raycast(origin, dir, wall.t);
    let endPoint;

    if (zHit) {
      endPoint = zHit.point;
      const dmg = def.damage * (zHit.headshot ? def.headMult : 1);
      const res = zombies.damage(zHit.zombie, dmg, zHit.headshot, zHit.point, dir);
      anyHit = true;
      if (zHit.headshot) anyHead = true;
      state.points += 10;
      if (res.killed) {
        state.kills++;
        if (zHit.headshot) {
          state.headshots++;
          state.points += 100;
          ui.feed(`<b>HEADSHOT</b> +100`);
        } else {
          state.points += 60;
          ui.feed(`<b>KILL</b> +60`);
        }
        maybeDropPickup(zHit.zombie);
      }
    } else if (wall.point) {
      endPoint = wall.point;
      if (wall.ground) {
        particles.dust(wall.point, dir, true);
      } else {
        particles.dust(wall.point, dir, false);
        if (Math.random() < 0.28) particles.sparks(wall.point, dir);
      }
    } else {
      endPoint = _v1.copy(origin).addScaledVector(dir, 130).clone();
    }

    tracers.spawn(muzzle, endPoint, def.sound === 'shotgun' ? 0xffc070 : 0xffe0a0);
  }

  particles.muzzle(muzzle, baseDir);
  if (anyHit) {
    state.hits++;
    ui.hit(anyHead);
  }
}

// ── pickups ───────────────────────────────────────────────────
function ensurePickupAssets() {
  if (pickupGeo) return;
  pickupGeo = new THREE.IcosahedronGeometry(0.24, 0);
  pickupMaterials = {
    health: new THREE.MeshBasicMaterial({ color: 0x8bdc91, toneMapped: false }),
    ammo: new THREE.MeshBasicMaterial({ color: 0xffb648, toneMapped: false }),
    points: new THREE.MeshBasicMaterial({ color: 0x7fd6ff, toneMapped: false }),
  };
}

function maybeDropPickup(z) {
  if (Math.random() > 0.075) return;
  ensurePickupAssets();
  const roll = Math.random();
  const type = roll < 0.4 ? 'health' : roll < 0.78 ? 'ammo' : 'points';
  const mesh = new THREE.Mesh(pickupGeo, pickupMaterials[type]);
  mesh.position.set(z.pos.x, 0.7, z.pos.z);
  mesh.scale.setScalar(1);
  pickupGroup.add(mesh);
  pickups.push({ mesh, type, life: 26, baseY: 0.7, spin: Math.random() * 6 });
}

function clearPickups() {
  for (const p of pickups) {
    pickupGroup.remove(p.mesh);
  }
  pickups.length = 0;
}

function updatePickups(dt) {
  for (let i = pickups.length - 1; i >= 0; i--) {
    const p = pickups[i];
    p.life -= dt;
    p.spin += dt * 2.4;
    p.mesh.rotation.y = p.spin;
    p.mesh.rotation.x = Math.sin(p.spin * 0.7) * 0.4;
    p.mesh.position.y = p.baseY + Math.sin(p.spin * 1.7) * 0.13;
    const dx = p.mesh.position.x - player.position.x;
    const dz = p.mesh.position.z - player.position.z;
    if (dx * dx + dz * dz < 1.55 * 1.55) {
      if (p.type === 'health') {
        player.heal(35);
        ui.feed('<b>MEDKIT</b> +35 HP');
      } else if (p.type === 'ammo') {
        const def = weapons.def;
        weapons.addAmmo(weapons.current, def.mag * 2);
        ui.feed('<b>AMMO DROP</b>');
      } else {
        state.points += 150;
        ui.feed('<b>SALVAGE</b> +150');
      }
      audio.buy();
      pickupGroup.remove(p.mesh);
      pickups.splice(i, 1);
      continue;
    }
    if (p.life <= 0) {
      pickupGroup.remove(p.mesh);
      pickups.splice(i, 1);
    }
  }
}

// ── buying ────────────────────────────────────────────────────
function nearestStation() {
  let best = null;
  let bestD = Infinity;
  for (const s of map.buyStations) {
    const dx = s.x - player.position.x;
    const dz = s.z - player.position.z;
    const d = Math.hypot(dx, dz);
    if (d < s.radius && d < bestD) {
      bestD = d;
      best = s;
    }
  }
  return best;
}

function stationPrompt(s) {
  if (!s) return null;
  if (s.type === 'health') {
    const full = player.health >= player.maxHealth;
    return {
      label: 'FIELD MEDIC',
      price: s.price,
      affordable: !full && state.points >= s.price,
      hint: full ? 'HEALTH FULL' : state.points < s.price ? 'NOT ENOUGH POINTS' : undefined,
    };
  }
  if (s.type === 'ammo') {
    const def = weapons.def;
    const inv = weapons.inventory[weapons.current];
    const full = inv.reserve >= def.maxReserve;
    return {
      label: 'AMMO CACHE',
      price: s.price,
      affordable: !full && state.points >= s.price,
      hint: full ? 'RESERVE FULL' : state.points < s.price ? 'NOT ENOUGH POINTS' : undefined,
    };
  }
  const def = WEAPONS[s.weapon];
  const inv = weapons.inventory[s.weapon];
  if (!inv.unlocked) {
    return {
      label: `${def.name} // ${def.className}`,
      price: def.cost,
      affordable: state.points >= def.cost,
      hint: state.points < def.cost ? 'NOT ENOUGH POINTS' : undefined,
    };
  }
  const full = inv.reserve >= def.maxReserve;
  return {
    label: `${def.name} AMMO`,
    price: def.ammoCost,
    affordable: !full && state.points >= def.ammoCost,
    hint: full ? 'RESERVE FULL' : state.points < def.ammoCost ? 'NOT ENOUGH POINTS' : undefined,
  };
}

function attemptBuy(station) {
  if (!station) return;
  const prompt = stationPrompt(station);
  if (!prompt) return;
  if (!prompt.affordable) {
    audio.deny();
    return;
  }
  if (station.type === 'health') {
    state.points -= station.price;
    player.heal(100);
    audio.buy();
    ui.feed('<b>FIELD MEDIC</b> +100 HP');
    return;
  }
  if (station.type === 'ammo') {
    state.points -= station.price;
    weapons.refill(weapons.current);
    audio.buy();
    ui.feed('<b>AMMO</b> RESTOCKED');
    return;
  }
  const def = WEAPONS[station.weapon];
  const inv = weapons.inventory[station.weapon];
  if (!inv.unlocked) {
    state.points -= def.cost;
    weapons.unlock(station.weapon);
    audio.buy();
    ui.feed(`<b>${def.name}</b> ACQUIRED`);
  } else {
    state.points -= def.ammoCost;
    weapons.refill(station.weapon);
    audio.buy();
    ui.feed(`<b>${def.name}</b> AMMO`);
  }
}

function updateInteraction() {
  state.nearbyStation = nearestStation();
  state.nearbyPrompt = stationPrompt(state.nearbyStation);
  ui.setBuyPrompt(state.nearbyPrompt);
  if (input.buyPressed && state.nearbyStation) attemptBuy(state.nearbyStation);
}

// ── pause / end ───────────────────────────────────────────────
function togglePause(force = null) {
  const wantPause = force === null ? state.mode === 'playing' : force;
  if (wantPause && state.mode === 'playing') {
    state.mode = 'paused';
    input.setEnabled(false);
    ui.setBuyPrompt(null);
    ui.showPause({
      wave: state.wave,
      points: state.points,
      kills: state.kills,
    });
    releaseLock();
  } else if (!wantPause && state.mode === 'paused') {
    state.mode = 'playing';
    ui.hidePause();
    input.setEnabled(true);
    requestLock();
  }
}

function endRun() {
  if (state.mode === 'gameover') return;
  state.mode = 'gameover';
  input.setEnabled(false);
  ui.setBuyPrompt(null);
  ui.showGameOver({
    wave: state.wave,
    kills: state.kills,
    headshots: state.headshots,
    points: state.points,
    shots: state.shots,
    hits: state.hits,
  });
  releaseLock();
  audio.gameOver();
}

function returnToMenu() {
  state.mode = 'title';
  input.setEnabled(false);
  ui.hideGameOver();
  ui.hidePause();
  ui.showStart();
  ui.setBuyPrompt(null);
  zombies.clear();
  clearPickups();
  weapons.setVisible(false);
  player.reset();
  releaseLock();
  state.titleAngle = 0.7;
}

// ── callbacks ─────────────────────────────────────────────────
player.onDeath = () => endRun();
zombies.onPlayerDamage = (amount, z) => {
  if (state.mode !== 'playing' || player.dead) return;
  player.damage(amount, z.pos);
  ui.damage();
};
zombies.onKill = () => {
  // Points and feed messages are awarded by the shot handler.
};
input.onGamepadChange = (name) => ui.setController(name);
input.onPointerLockChange = (locked) => {
  if (!locked && !IS_TOUCH && state.mode === 'playing') togglePause(true);
};

// ── UI bindings ───────────────────────────────────────────────
$('deploy-btn').addEventListener('click', startRun);
$('resume-btn').addEventListener('click', () => togglePause(false));
$('restart-btn').addEventListener('click', () => {
  ui.hidePause();
  startRun();
});
$('retry-btn').addEventListener('click', startRun);
$('menu-btn').addEventListener('click', returnToMenu);
$('pause-btn').addEventListener('click', () => togglePause(true));

window.addEventListener('keydown', (e) => {
  if (state.mode === 'title' && (e.code === 'Enter' || e.code === 'Space')) {
    e.preventDefault();
    startRun();
  }
});

document.addEventListener('visibilitychange', () => {
  if (document.hidden && state.mode === 'playing') togglePause(true);
});

// ── resize ────────────────────────────────────────────────────
function resize() {
  const w = window.innerWidth;
  const h = window.innerHeight;
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  viewCamera.aspect = w / h;
  viewCamera.updateProjectionMatrix();
}
window.addEventListener('resize', resize);
window.addEventListener('orientationchange', () => setTimeout(resize, 250));

// ── per-frame update ──────────────────────────────────────────
function thisState() {
  const inv = weapons.inventory[weapons.current];
  const def = weapons.def;
  return {
    health: player.health,
    points: state.points,
    wave: state.wave,
    waveStatus: state.waveStatus,
    zombies: zombies.aliveCount + state.toSpawn,
    weapon: def.name,
    weaponClass: def.className,
    ammo: inv.ammo,
    reserve: inv.reserve,
    reloading: weapons.isReloading,
    reloadProgress: weapons.isReloading ? weapons.reloadT / def.reloadTime : 0,
    spread: 8 + (1 - weapons.ads) * 5 + Math.min(6, player.horizontalSpeed * 1.15) + weapons.kick * 4,
  };
}

function updateTitle(dt) {
  state.titleAngle += dt * 0.045;
  const a = state.titleAngle;
  const radius = 47;
  camera.position.set(Math.cos(a) * radius, 19 + Math.sin(a * 0.7) * 3, Math.sin(a) * radius);
  camera.lookAt(0, 2.2, -4);
  if (camera.fov !== 55) {
    camera.fov = 55;
    camera.updateProjectionMatrix();
  }
}

function updatePlaying(dt) {
  player.update(dt, input);
  weapons.update(dt, player, input);

  navTimer -= dt;
  if (navTimer <= 0) {
    nav.compute(player.position.x, player.position.z);
    navTimer = 0.42;
  }

  handleWeaponInput(dt);

  if (state.mode !== 'playing') return;

  zombies.update(dt, player);
  if (state.mode !== 'playing') return;

  updateWaves(dt);
  updateInteraction();
  updatePickups(dt);
  ui.update(thisState());
}

// ── main loop ─────────────────────────────────────────────────
const clock = new THREE.Clock();
let firstFrame = true;

function frame() {
  requestAnimationFrame(frame);
  const dt = Math.min(0.05, clock.getDelta());
  state.time += dt;

  input.update(dt);

  if (state.mode === 'title') {
    updateTitle(dt);
  } else if (state.mode === 'playing') {
    updatePlaying(dt);
  } else if (state.mode === 'paused' || state.mode === 'gameover') {
    // keep the world visible, but do not simulate
  }

  if (input.pausePressed) {
    if (state.mode === 'playing') togglePause(true);
    else if (state.mode === 'paused') togglePause(false);
  }

  particles.update(dt);
  tracers.update(dt);
  dust.update(state.time);

  if (IS_TOUCH) {
    perfAccum += dt;
    perfFrames++;
    if (perfAccum > 3) {
      const avg = perfAccum / perfFrames;
      if (avg > 0.03 && renderer.getPixelRatio() > 1) {
        renderer.setPixelRatio(Math.max(1, renderer.getPixelRatio() - 0.15));
        resize();
      }
      perfAccum = 0;
      perfFrames = 0;
    }
  }

  renderer.clear();
  renderer.render(scene, camera);

  if (state.mode === 'playing' || state.mode === 'paused') {
    viewCamera.fov = 72;
    viewCamera.updateProjectionMatrix();
    renderer.clearDepth();
    renderer.render(viewScene, viewCamera);
  }

  input.endFrame();

  if (firstFrame) {
    firstFrame = false;
    setTimeout(() => ui.ready(), 280);
  }
}

// ── boot ──────────────────────────────────────────────────────
resize();
nav.compute(0, 46);
weapons.setVisible(false);
ui.update(thisState());
requestAnimationFrame(frame);

const params = new URLSearchParams(window.location.search);
if (params.get('autostart') === '1' || params.get('play') === '1') {
  setTimeout(() => startRun(), 120);
}

// Debug / verification hooks used by the capture harness.
window.__game = {
  state,
  player,
  weapons,
  zombies,
  map,
  nav,
  scene,
  camera,
  renderer,
  ui,
  audio,
  input,
  startRun,
  beginWave,
  completeWave,
  spawnTestZombies(n = 5, radius = 9) {
    for (let i = 0; i < n; i++) {
      const ang = (i / n) * Math.PI * 2;
      const x = player.position.x + Math.cos(ang) * radius;
      const z = player.position.z + Math.sin(ang) * radius;
      const zz = zombies.spawn(state.wave, i === 0 ? 'brute' : 'normal', player.position);
      if (zz) {
        zz.pos.set(x, 0, z);
        zz.state = 'chase';
        zz.spawnT = 0.85;
      }
    }
  },
  spawnZombieAt(x, z, type = 'normal') {
    const zz = zombies.spawn(state.wave, type, player.position);
    if (zz) {
      zz.pos.set(x, 0, z);
      zz.state = 'chase';
      zz.spawnT = 0.85;
    }
    return zz;
  },
  teleport(x, z, yaw = 0) {
    player.position.set(x, 0, z);
    player.velocity.set(0, 0, 0);
    player.yaw = yaw;
    player.pitch = 0;
    player._syncCamera(0);
    nav.compute(x, z);
  },
  setWave(n) {
    zombies.clear();
    state.toSpawn = 0;
    state.wave = n;
    state.waveState = 'intermission';
    state.nextWave = n;
    state.intermission = 0.1;
    state.waveStatus = 'INCOMING';
  },
  buy(id) {
    const s = map.buyStations.find((x) => x.id === id);
    if (s) {
      player.position.set(s.x, 0, s.z);
      attemptBuy(s);
    }
  },
  fireOnce() {
    input.firePressed = true;
    // Automatic weapons read fireHeld, so pulse it briefly as well.
    input.mouseFire = true;
    setTimeout(() => {
      input.mouseFire = false;
    }, 150);
  },
  ready: true,
};
