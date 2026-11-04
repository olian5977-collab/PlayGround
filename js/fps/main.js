import * as THREE from 'three';
import { Game } from './game.js';
import { Zombie } from './zombies.js';

/* ─────────────────────────────────────────────────────────────
   DEADSAND — bootstrap
   Builds the WebGL context, boots the Dust Basin and exposes a
   small test surface for automated playthrough checks.
   ───────────────────────────────────────────────────────────── */

const canvas = document.getElementById('scene');
const boot = document.getElementById('boot');
const bar = document.getElementById('boot-bar-fill');
const stage = document.getElementById('boot-stage');

function bootStep(pct, label) {
  if (bar) bar.style.width = `${pct}%`;
  if (stage && label) stage.textContent = label;
}

function fail(err) {
  console.error('[DEADSAND] boot failure', err);
  if (stage) stage.textContent = 'BOOT FAILURE — WEBGL UNAVAILABLE';
  if (bar) bar.style.background = '#e2503c';
  window.__DEADSAND_ERROR = String(err && err.stack ? err.stack : err);
}

try {
  bootStep(12, 'ESTABLISHING WEBGL CONTEXT');

  const mobile = window.matchMedia('(pointer: coarse)').matches;
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: !mobile,
    powerPreference: 'high-performance',
    alpha: false,
    stencil: false,
  });
  renderer.setSize(window.innerWidth, window.innerHeight, false);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, mobile ? 1.35 : 1.8));

  bootStep(38, 'GENERATING DUST BASIN');
  const game = new Game(renderer);

  bootStep(82, 'ARMING BLACKSITE 07');
  game.resize();

  // Let the first frames render behind the boot card before we fade it.
  let frames = 0;
  const warm = () => {
    frames++;
    if (frames < 3) {
      requestAnimationFrame(warm);
      return;
    }
    bootStep(100, 'INSERTION READY');
    setTimeout(() => {
      boot?.classList.add('done');
      setTimeout(() => boot?.remove(), 700);
    }, 260);
  };
  requestAnimationFrame(warm);

  /* ── test / automation surface ─────────────────────────────── */
  window.__DEADSAND = {
    game,
    renderer,
    THREE,
    start: () => game.startRun(),
    menu: () => game.toMenu(),
    spawn: (n = 1, type) => {
      for (let i = 0; i < n; i++) {
        if (type) {
          const p = game.world.getSpawnPoint(game.player) || { x: -24, z: -26 };
          game.zombies.push(new Zombie(game, type, p.x, p.z, Math.max(1, game.wave)));
        } else {
          game._spawnZombie();
        }
      }
      return game.zombies.length;
    },
    state: () => ({
      state: game.state,
      wave: game.wave,
      waveActive: game.waveActive,
      intermission: game.intermission,
      spawnQueue: game.spawnQueue,
      alive: game.zombies.filter(z => z.alive).length,
      zombies: game.zombies.length,
      points: game.points,
      kills: game.kills,
      headshots: game.headshots,
      shots: game.shots,
      hits: game.hits,
      health: game.player.health,
      armor: game.player.armor,
      weapon: game._currentWeapon().id,
      ammo: game._currentAmmo(),
      shopOpen: game.shopOpen,
      player: { x: game.player.x, y: game.player.feetY, z: game.player.z, yaw: game.player.yaw, pitch: game.player.pitch },
      zombieList: game.zombies.filter(z => z.alive).map(z => ({
        type: z.type, x: +z.root.position.x.toFixed(2), z: +z.root.position.z.toFixed(2), hp: z.health,
      })),
    }),
    spawnAt: (type, x, z) => {
      const zed = new Zombie(game, type, x, z, Math.max(1, game.wave));
      game.zombies.push(zed);
      return game.zombies.length;
    },
    fire: () => game.tryFire(),
    reload: () => game.startReload(),
    buy: (key) => game._buy(key),
    shop: (open = true) => (open ? game.openShop() : game.closeShop()),
    wave: (n) => game.beginWave(n),
    damage: (n = 20) => game.damagePlayer(n),
    killAll: () => {
      for (const z of [...game.zombies]) {
        if (z.alive) z.takeDamage(99999, true, 0, 0);
      }
    },
    heal: () => { game.player.health = 100; game.player.armor = 0; game._updateHud(true); },
    teleport: (x, z) => { game.player.x = x; game.player.z = z; game.player.feetY = 0; game.player.velY = 0; },
    look: (yaw, pitch = 0) => { game.player.yaw = yaw; game.player.pitch = pitch; },
  };

  console.log('[DEADSAND] READY', `three r${THREE.REVISION}`);
} catch (err) {
  fail(err);
}
