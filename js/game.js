/* Harvest Hustle — core game engine and renderer */

import {
  PRODUCTS, PRODUCT_ORDER, ANIMALS, CROPS, FACTORIES, FACTORY_ORDER,
  UPGRADES, UPGRADE_ORDER, LEVELS, TRUCK_BASE, STAR_TIMES, goalText, goalIcon,
} from './data.js';
import {
  drawGround, drawPastureBase, drawPastureFront, drawFieldBase, plotRect,
  drawPlot, drawCrop, drawAnimal, drawProduct, drawBarn, drawMarket,
  drawFactory, drawDock, drawTruck, drawCrow, drawMenuScene, rr, ellipse, text,
} from './art.js';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const easeOut = t => 1 - Math.pow(1 - t, 3);
const easeIn = t => t * t * t;
const easeInOut = t => t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
const TAU = Math.PI * 2;

function mulberry32(a) {
  return function () {
    a |= 0; a = a + 0x6D2B79F5 | 0;
    let t = Math.imul(a ^ a >>> 15, 1 | a);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}

let UID = 1;
const uid = () => UID++;

export function formatTime(seconds) {
  const s = Math.max(0, Math.ceil(seconds));
  const m = Math.floor(s / 60);
  return `${m}:${String(s % 60).padStart(2, '0')}`;
}

export function makeLayout(portrait) {
  if (portrait) {
    return {
      portrait: true, W: 720, H: 1200,
      zones: {
        pasture: { x: 16, y: 16, w: 688, h: 265 },
        field: { x: 16, y: 297, w: 688, h: 278 },
        factories: { x: 16, y: 591, w: 688, h: 283 },
        storage: { x: 16, y: 890, w: 316, h: 156 },
        dock: { x: 348, y: 890, w: 356, h: 156 },
        market: { x: 16, y: 1062, w: 688, h: 122 },
      },
      animalScale: 1.15,
      truckScale: 0.6,
      plotScale: 1.15,
    };
  }
  return {
    portrait: false, W: 1280, H: 800,
    zones: {
      pasture: { x: 32, y: 24, w: 420, h: 392 },
      field: { x: 482, y: 24, w: 340, h: 392 },
      factories: { x: 852, y: 20, w: 396, h: 396 },
      storage: { x: 32, y: 438, w: 300, h: 332 },
      dock: { x: 360, y: 448, w: 530, h: 324 },
      market: { x: 914, y: 450, w: 334, h: 300 },
    },
    animalScale: 1.2,
    truckScale: 0.95,
    plotScale: 1.25,
  };
}

function factoryRects(layout) {
  const z = layout.zones.factories;
  const pad = layout.portrait ? 14 : 10;
  const gap = layout.portrait ? 10 : 8;
  const w = (z.w - pad * 2 - gap) / 2;
  const h = (z.h - pad * 2 - gap) / 2;
  const out = [];
  for (let i = 0; i < 4; i++) {
    const col = i % 2, row = Math.floor(i / 2);
    out.push({ x: z.x + pad + col * (w + gap), y: z.y + pad + row * (h + gap), w, h });
  }
  return out;
}

export class Game {
  constructor(canvas, stage, audio, callbacks = {}) {
    this.canvas = canvas;
    this.stage = stage;
    this.ctx = canvas.getContext('2d');
    this.audio = audio;
    this.cb = callbacks;
    this.screen = 'menu';
    this.paused = false;
    this.speed = 1;
    this.menuTime = 0;
    this.animTime = 0;
    this.hudTimer = 0;
    this.lastTick = 0;
    this.last = 0;
    this.hover = null;
    this.pointer = { x: 0, y: 0 };
    this.decor = [];
    this.levelIndex = 0;
    this.def = LEVELS[0];
    this.layout = makeLayout(false);
    this.dpr = Math.min(2.5, window.devicePixelRatio || 1);
    this.worldScale = 1;
    this.offsetX = 0;
    this.offsetY = 0;
    this.stageW = 1;
    this.stageH = 1;
    this.resize();
    this.ro = new ResizeObserver(() => this.resize());
    this.ro.observe(stage);
    this.bindInput();
    this.raf = requestAnimationFrame(this.loop.bind(this));
    this.setupDemo();
  }

  setupDemo() {
    this.timeLeft = 0;
    this.money = 0;
    this.feed = 0;
  }

  /* -------------------------------------------------------------- layout */

  resize() {
    const box = this.stage.getBoundingClientRect();
    this.stageW = Math.max(1, box.width);
    this.stageH = Math.max(1, box.height);
    this.dpr = Math.min(2.5, window.devicePixelRatio || 1);
    const pw = Math.round(this.stageW * this.dpr);
    const ph = Math.round(this.stageH * this.dpr);
    if (this.canvas.width !== pw || this.canvas.height !== ph) {
      this.canvas.width = pw;
      this.canvas.height = ph;
    }
    const portrait = this.stageH > this.stageW * 1.04;
    const old = this.layout;
    this.layout = makeLayout(portrait);
    if (this.screen === 'playing' || this.screen === 'ended') {
      if (this.animals) {
        for (const a of this.animals) {
          const p = this.slotPos(a.slot);
          a.baseX = p.x; a.baseY = p.y; a.x = p.x; a.y = p.y;
        }
      }
      if (this.drops && old) {
        const sx = this.layout.W / old.W, sy = this.layout.H / old.H;
        for (const d of this.drops) { d.x *= sx; d.y *= sy; }
        for (const p of this.particles) { p.x *= sx; p.y *= sy; }
      }
      if (this.crows && old) {
        const sx = this.layout.W / old.W, sy = this.layout.H / old.H;
        for (const c of this.crows) { c.x *= sx; c.y *= sy; }
      }
      if (this.truck) {
        this.truck.y = this.dockY();
        this.truck.targetX = this.truckTargetX();
        if (this.truck.state === 'waiting') this.truck.x = this.truck.targetX;
      }
      this.factoryRects = factoryRects(this.layout);
      this.decor = this.makeDecor();
    }
    const pad = 4;
    const fit = Math.min((this.stageW - pad * 2) / this.layout.W, (this.stageH - pad * 2) / this.layout.H);
    this.worldScale = Math.max(0.05, fit);
    this.offsetX = (this.stageW - this.layout.W * this.worldScale) / 2;
    this.offsetY = (this.stageH - this.layout.H * this.worldScale) / 2;
  }

  slotPos(slot) {
    const z = this.layout.zones.pasture;
    const col = slot % 4, row = Math.floor(slot / 4);
    return {
      x: z.x + z.w * (0.16 + col * 0.225),
      y: z.y + z.h * (0.31 + row * 0.205),
    };
  }

  plotRects() {
    const z = this.layout.zones.field;
    return Array.from({ length: 9 }, (_, i) => plotRect(z, i));
  }

  dockY() {
    const z = this.layout.zones.dock;
    return z.y + z.h * 0.55 + 16;
  }

  truckTargetX() {
    const z = this.layout.zones.dock;
    return z.x + z.w * 0.56;
  }

  makeDecor() {
    const rnd = mulberry32(1337 + this.levelIndex * 91 + (this.layout.portrait ? 7 : 0));
    const { W, H, zones } = this.layout;
    const out = [];
    const inside = (x, y, pad = 6) => Object.values(zones).some(z => x > z.x - pad && x < z.x + z.w + pad && y > z.y - pad && y < z.y + z.h + pad);
    // corner trees
    const corners = [
      [W - 16, 22, 0.85], [W - 44, H - 18, 0.7], [18, H - 22, 0.62],
    ];
    if (this.layout.portrait) {
      corners.push([W - 24, 350, 0.62], [22, 1000, 0.55]);
    } else {
      corners.push([466, 424, 0.55], [842, 426, 0.6]);
    }
    for (const [x, y, s] of corners) out.push({ type: 'tree', x, y, s, seed: rnd() * 10 });
    // tufts and flowers in the margins
    let tries = 0;
    while (out.length < 70 && tries < 900) {
      tries++;
      const x = 8 + rnd() * (W - 16);
      const y = 8 + rnd() * (H - 16);
      if (inside(x, y, 2)) continue;
      const r = rnd();
      const type = r < 0.12 ? 'flower' : r < 0.22 ? 'bush' : r < 0.26 ? 'rock' : 'tuft';
      out.push({ type, x, y, s: type === 'bush' ? 0.55 + rnd() * 0.25 : 0.8 + rnd() * 0.7, seed: rnd() * 10, dark: rnd() > 0.5 });
    }
    // a few harmless tufts inside pasture for texture
    const p = zones.pasture;
    for (let i = 0; i < 14; i++) {
      out.push({ type: rnd() < 0.18 ? 'flower' : 'tuft', x: p.x + 16 + rnd() * (p.w - 32), y: p.y + 30 + rnd() * (p.h - 44), s: 0.7 + rnd() * 0.5, seed: rnd() * 10, dark: rnd() > 0.5 });
    }
    return out;
  }

  /* -------------------------------------------------------------- levels */

  startLevel(index) {
    const def = LEVELS[index];
    if (!def) return;
    this.levelIndex = index;
    this.def = def;
    this.screen = 'playing';
    this.paused = false;
    this.speed = 1;
    this.timeLeft = def.time;
    this.totalTime = def.time;
    this.elapsed = 0;
    this.money = def.money;
    this.feed = def.feed;
    this.upgrades = {};
    for (const k of UPGRADE_ORDER) this.upgrades[k] = 0;
    this.stats = { earned: 0, sold: 0, collected: {}, produced: {}, fed: 0, harvested: 0 };
    for (const k of PRODUCT_ORDER) { this.stats.collected[k] = 0; this.stats.produced[k] = 0; }
    this.warehouse = {};
    for (const k of PRODUCT_ORDER) this.warehouse[k] = 0;
    this.animals = [];
    this.drops = [];
    this.crows = [];
    this.particles = [];
    this.crowTimer = def.crows ? 11 : Infinity;
    this.truck = {
      state: 'away', timer: TRUCK_BASE.first, wait: 0, x: this.layout.W + 220,
      targetX: this.truckTargetX(), y: this.dockY(), progress: 0, trip: 0,
    };
    this.selectedTool = 'grass';
    this.seeds = [...def.seeds];
    this.plots = Array.from({ length: 9 }, (_, i) => ({
      i, planted: false, type: null, growth: 0, watered: false, mature: false, sparkle: 0,
    }));
    const startCrops = def.crops || [];
    for (let i = 0; i < 9; i++) {
      const t = startCrops[i];
      if (t && CROPS[t]) {
        this.plots[i].planted = true;
        this.plots[i].type = t;
        this.plots[i].growth = 0.28 + ((i * 37) % 40) / 100;
      }
    }
    const counts = {};
    for (const type of def.animals) counts[type] = (counts[type] || 0) + 1;
    let slot = 0;
    for (const [type, n] of Object.entries(counts)) {
      for (let i = 0; i < n; i++) this.addAnimal(type, slot++, true);
    }
    this.factoryStates = {};
    for (const id of FACTORY_ORDER) {
      this.factoryStates[id] = {
        id, unlocked: def.factories.includes(id), enabled: true,
        active: false, progress: 0, duration: 1, blocked: false, cooldown: 0,
      };
    }
    this.goalsDone = def.goals.map(() => false);
    this.completeAnnounced = false;
    this.ending = null;
    this.hudTimer = 1;
    this.lastTick = 0;
    this.factoryRects = factoryRects(this.layout);
    this.decor = this.makeDecor();
    this.hover = null;
    this.emitHud(true);
  }

  addAnimal(type, slot, free = false) {
    const cfg = ANIMALS[type];
    if (!cfg) return null;
    const p = this.slotPos(slot);
    const a = {
      uid: uid(), type, slot,
      baseX: p.x, baseY: p.y, x: p.x, y: p.y,
      state: 'hungry', timer: 0, total: cfg.time, phase: Math.random() * 6,
      facing: Math.random() > 0.5 ? 1 : -1, movePhase: Math.random() * 6,
    };
    this.animals.push(a);
    return a;
  }

  get animalCount() { return this.animals.length; }
  get feedCap() { return 24 + this.upgrades.silo * 12; }
  get storeCap() { return 40 + this.upgrades.warehouse * 20; }
  get pastureSlots() { return 8 + this.upgrades.pasture * 2; }
  get animalTimeMul() { return 1 - this.upgrades.husbandry * 0.12; }
  get factoryTimeMul() { return 1 - this.upgrades.factory * 0.12; }
  get cropTimeMul() { return 1 - this.upgrades.irrigation * 0.15; }
  get truckCap() { return TRUCK_BASE.capacity + this.upgrades.truck * 8; }
  get truckInterval() { return TRUCK_BASE.interval * (1 - this.upgrades.truck * 0.12); }

  storageUsed() {
    let n = 0;
    for (const k of PRODUCT_ORDER) n += this.warehouse[k] || 0;
    return n;
  }

  /* ------------------------------------------------------------- updating */

  loop(t) {
    this.raf = requestAnimationFrame(this.loop.bind(this));
    if (!this.last) this.last = t;
    let dt = (t - this.last) / 1000;
    this.last = t;
    dt = clamp(dt, 0, 0.06);
    this.animTime += dt;
    if (this.screen === 'menu') this.menuTime += dt;
    this.update(dt);
    this.render();
  }

  update(dt) {
    if (this.screen === 'playing') {
      if (!this.paused) {
        const g = dt * this.speed;
        this.elapsed += g;
        this.timeLeft -= g;
        this.updateAnimals(g);
        this.updateCrops(g);
        this.updateFactories(g);
        this.updateDrops(g);
        this.updateTruck(g);
        this.updateCrows(g);
        this.updateGoals();
        this.updateTimerFx();
        if (this.timeLeft <= 0) {
          this.timeLeft = 0;
          if (this.allGoalsDone()) this.endLevel(true, 1);
          else this.endLevel(false, 0);
        }
        this.hudTimer -= g;
        if (this.hudTimer <= 0) {
          this.hudTimer = 0.1;
          this.emitHud();
        }
      }
      this.updateParticles(dt * (this.paused ? 0.15 : 1));
    } else if (this.screen === 'ended') {
      this.updateParticles(dt);
    }
  }

  updateTimerFx() {
    if (this.timeLeft < 15 && this.timeLeft > 0) {
      const sec = Math.ceil(this.timeLeft);
      if (sec !== this.lastTick) {
        this.lastTick = sec;
        this.audio.play('tick');
      }
    }
  }

  updateAnimals(dt) {
    for (const a of this.animals) {
      a.movePhase += dt;
      a.x = a.baseX + Math.sin(a.movePhase * 0.55 + a.phase) * 7;
      a.y = a.baseY + Math.cos(a.movePhase * 0.42 + a.phase * 1.7) * 3;
      a.facing = Math.cos(a.movePhase * 0.55 + a.phase) >= 0 ? 1 : -1;
      if (a.state === 'producing') {
        a.timer -= dt;
        if (a.timer <= 0) {
          a.state = 'hungry';
          a.timer = 0;
          this.spawnDrop(a);
          this.audio.play('animal', a.type);
        }
      }
    }
  }

  spawnDrop(a) {
    const cfg = ANIMALS[a.type];
    const z = this.layout.zones.pasture;
    let x = a.x + (Math.random() - 0.5) * 54;
    let y = a.y + 4 + Math.random() * 12;
    x = clamp(x, z.x + 30, z.x + z.w - 30);
    y = clamp(y, z.y + 50, z.y + z.h - 18);
    this.drops.push({
      uid: uid(), type: cfg.product, x, y, age: 0, life: 70, phase: Math.random() * 6,
      pop: 0,
    });
    this.spawnParticles(x, y - 16, 'sparkle', 5, { color: cfg.product === 'eggs' ? '#fff6c9' : '#ffe9a3' });
  }

  updateCrops(dt) {
    for (const p of this.plots) {
      if (!p.planted || p.mature) continue;
      const cfg = CROPS[p.type];
      const water = p.watered ? 1.4 : 1;
      p.growth += (dt / cfg.grow) * water / this.cropTimeMul;
      if (p.growth >= 1) {
        p.growth = 1;
        p.mature = true;
        p.sparkle = 1;
        const r = this.plotRects()[p.i];
        this.spawnParticles(r.x + r.w / 2, r.y + r.h / 2, 'sparkle', 7, { color: '#fff2a8' });
      }
    }
  }

  updateFactories(dt) {
    for (const id of FACTORY_ORDER) {
      const f = this.factoryStates[id];
      if (!f.unlocked) continue;
      const rec = FACTORIES[id];
      if (f.cooldown > 0) f.cooldown -= dt;
      if (!f.enabled) continue;
      if (!f.active) {
        if (f.cooldown > 0) continue;
        if (!this.canStartFactory(id)) { f.blocked = false; continue; }
        if (this.storageUsed() + rec.out > this.storeCap) { f.blocked = true; continue; }
        for (const [k, n] of Object.entries(rec.inputs)) this.warehouse[k] -= n;
        f.active = true;
        f.blocked = false;
        f.progress = 0;
        f.duration = rec.time * this.factoryTimeMul;
        this.audio.play('click');
        const r = this.factoryRects[FACTORY_ORDER.indexOf(id)];
        this.spawnParticles(r.x + r.w / 2, r.y + r.h * 0.35, 'smoke', 3, {});
      } else {
        if (this.storageUsed() + rec.out > this.storeCap && f.progress >= f.duration) {
          f.blocked = true;
          continue;
        }
        f.blocked = false;
        f.progress += dt;
        if (f.progress >= f.duration) {
          if (this.storageUsed() + rec.out > this.storeCap) {
            f.progress = f.duration;
            f.blocked = true;
            continue;
          }
          this.warehouse[rec.product] += rec.out;
          this.stats.produced[rec.product] += rec.out;
          f.active = false;
          f.progress = 0;
          f.cooldown = 0.45;
          const r = this.factoryRects[FACTORY_ORDER.indexOf(id)];
          this.spawnParticles(r.x + r.w / 2, r.y + r.h * 0.25, 'sparkle', 8, { color: '#ffe9a8' });
          this.audio.play('craft');
          this.spawnFloat(`+${rec.out} ${PRODUCTS[rec.product].short}`, r.x + r.w / 2, r.y + 20, '#fff1b8', 16);
        }
      }
    }
  }

  canStartFactory(id) {
    const rec = FACTORIES[id];
    for (const [k, n] of Object.entries(rec.inputs)) {
      if ((this.warehouse[k] || 0) < n) return false;
    }
    return true;
  }

  updateDrops(dt) {
    const auto = this.upgrades.farmhand > 0;
    for (const d of this.drops) {
      d.age += dt;
      d.pop = Math.min(1, d.pop + dt * 5);
      if (auto && d.age > 3.2) {
        if (this.storageUsed() < this.storeCap) this.collectDrop(d, true);
      }
      if (d.age > d.life) d.dead = true;
      if (d.dead) this.spawnParticles(d.x, d.y - 10, 'puff', 4, { color: '#d7cbb2' });
    }
    if (this.drops.some(d => d.dead)) this.drops = this.drops.filter(d => !d.dead);
  }

  updateTruck(dt) {
    const t = this.truck;
    if (!t) return;
    if (t.state === 'away') {
      t.timer -= dt;
      if (t.timer <= 0) {
        t.state = 'arriving';
        t.progress = 0;
        t.x = this.layout.W + 220;
        this.audio.play('truck');
      }
    } else if (t.state === 'arriving') {
      t.progress += dt / 1.7;
      const p = clamp(t.progress, 0, 1);
      t.x = lerp(this.layout.W + 220, this.truckTargetX(), easeOut(p));
      if (p >= 1) {
        t.state = 'waiting';
        t.wait = TRUCK_BASE.stay;
        t.x = this.truckTargetX();
        this.audio.play('horn');
        this.toast('The market truck has arrived! Click it to sell for full price.', 'good');
      }
    } else if (t.state === 'waiting') {
      t.wait -= dt;
      if (t.wait <= 0) {
        t.state = 'leaving';
        t.progress = 0;
        t.trip = 0;
      }
    } else if (t.state === 'leaving') {
      t.progress += dt / 1.5;
      t.x = lerp(this.truckTargetX(), this.layout.W + 240, easeInOut(clamp(t.progress, 0, 1)));
      if (t.progress >= 1) {
        t.state = 'away';
        t.timer = this.truckInterval;
        t.trip = 0;
        t.x = this.layout.W + 220;
      }
    }
  }

  updateCrows(dt) {
    if (!this.def.crows) return;
    if (this.drops.length > 0) {
      this.crowTimer -= dt;
      if (this.crowTimer <= 0 && this.crows.length === 0) {
        const candidates = this.drops.filter(d => d.age > 1.5);
        if (candidates.length) {
          const target = candidates[Math.floor(Math.random() * candidates.length)];
          this.crows.push({
            uid: uid(), state: 'warn', t: 0, x: target.x + 75, y: -50,
            targetId: target.uid, shadowX: target.x, shadowY: target.y,
            side: Math.random() > 0.5 ? 1 : -1, alpha: 1,
          });
          this.crowTimer = 15 + Math.random() * 8;
        } else {
          this.crowTimer = 3;
        }
      }
    }
    for (const c of this.crows) {
      c.t += dt;
      const target = this.drops.find(d => d.uid === c.targetId);
      if (c.state === 'warn') {
        c.x += Math.sin(c.t * 6) * 0.6;
        // Hover just inside the top edge so the incoming crow is visible and clickable.
        c.y = 28 + Math.sin(c.t * 2.5) * 8;
        if (!target) c.state = 'flee';
        if (c.t > 1.9) { c.state = 'dive'; c.t = 0; c.diveFrom = { x: c.x, y: c.y }; }
      } else if (c.state === 'dive') {
        if (!target) { c.state = 'flee'; continue; }
        c.shadowX = target.x; c.shadowY = target.y;
        const p = clamp(c.t / 0.72, 0, 1);
        c.x = lerp(c.diveFrom.x, target.x, easeIn(p));
        c.y = lerp(c.diveFrom.y, target.y - 6, easeIn(p));
        if (p >= 1) {
          target.dead = true;
          const i = this.drops.indexOf(target);
          if (i >= 0) this.drops.splice(i, 1);
          this.spawnParticles(target.x, target.y - 12, 'feather', 9, {});
          this.toast(`A crow stole your ${PRODUCTS[target.type].short.toLowerCase()}!`, 'bad');
          this.audio.play('crow');
          c.state = 'flee'; c.t = 0; c.vx = (Math.random() > 0.5 ? 1 : -1) * 90; c.vy = -140;
        }
      } else if (c.state === 'flee') {
        c.x += (c.vx || 40) * dt;
        c.y += (c.vy || -80) * dt;
        c.alpha -= dt * 0.8;
        if (c.alpha <= 0) c.dead = true;
      }
    }
    this.crows = this.crows.filter(c => !c.dead);
  }

  updateParticles(dt) {
    for (const p of this.particles) {
      p.life -= dt;
      p.x += (p.vx || 0) * dt;
      p.y += (p.vy || 0) * dt;
      if (p.gravity) p.vy = (p.vy || 0) + p.gravity * dt;
      if (p.drag) { p.vx *= (1 - p.drag * dt); p.vy *= (1 - p.drag * dt); }
      if (p.rot !== undefined) p.rot += (p.spin || 0) * dt;
    }
    this.particles = this.particles.filter(p => p.life > 0);
  }

  updateGoals() {
    let all = true;
    this.def.goals.forEach((g, i) => {
      const done = this.goalProgress(g) >= this.goalTarget(g);
      if (done && !this.goalsDone[i]) {
        this.goalsDone[i] = true;
        this.audio.play('goal');
        this.toast(`Objective complete: ${goalText(g)}`, 'good');
      }
      if (!done) all = false;
    });
    if (all && !this.completeAnnounced) {
      this.completeAnnounced = true;
      this.audio.play('goal');
      this.toast('All objectives complete! Hit the Finish button when you are ready.', 'good');
    }
  }

  /* --------------------------------------------------------------- actions */

  feedAnimal(a, quiet = false) {
    if (!a || a.state !== 'hungry') return false;
    if (this.feed < 1) {
      if (!quiet) { this.toast('No grass! Sow grass in the field and harvest it.', 'bad'); this.audio.play('error'); }
      return false;
    }
    this.feed -= 1;
    a.state = 'producing';
    a.total = ANIMALS[a.type].time * this.animalTimeMul;
    a.timer = a.total;
    this.stats.fed++;
    this.spawnParticles(a.x, a.y - 24, 'heart', 4, {});
    this.spawnFloat('-1 feed', a.x, a.y - 46, '#d9f5b0', 13);
    if (!quiet) { this.audio.play('feed'); this.audio.play('animal', a.type); }
    return true;
  }

  feedAll() {
    let n = 0;
    for (const a of this.animals) {
      if (a.state === 'hungry' && this.feed > 0) {
        if (this.feedAnimal(a, true)) n++;
      }
    }
    if (n > 0) {
      this.audio.play('feed');
      this.audio.play('animal', this.animals[0]?.type || 'chicken');
      this.toast(`Fed ${n} animal${n > 1 ? 's' : ''}.`, 'good');
      this.emitHud(true);
    } else {
      const hungry = this.animals.filter(a => a.state === 'hungry').length;
      this.toast(hungry ? 'No grass in the silo! Harvest grass first.' : 'Every animal is already busy producing.', 'bad');
      this.audio.play('error');
    }
  }

  collectDrop(d, auto = false) {
    if (this.storageUsed() >= this.storeCap) {
      if (!auto) {
        this.toast('Storage is full! Sell goods or buy a Warehouse upgrade.', 'bad');
        this.audio.play('error');
      }
      return false;
    }
    this.warehouse[d.type] += 1;
    this.stats.collected[d.type] += 1;
    d.dead = true;
    this.spawnParticles(d.x, d.y - 8, 'coin', 3, {});
    this.spawnFloat(`+1 ${PRODUCTS[d.type].short}`, d.x, d.y - 26, '#fff3b0', 16);
    if (!auto) this.audio.play('collect');
    return true;
  }

  collectAll() {
    let n = 0;
    for (const d of [...this.drops]) {
      if (this.storageUsed() >= this.storeCap) break;
      if (this.collectDrop(d, true)) n++;
    }
    this.drops = this.drops.filter(d => !d.dead);
    if (n > 0) {
      this.audio.play('collect');
      this.audio.play('coin');
      this.toast(`Collected ${n} item${n > 1 ? 's' : ''}.`, 'good');
      this.emitHud(true);
    } else {
      this.toast(this.drops.length ? 'Storage is full! Sell goods first.' : 'Nothing on the ground to collect.', 'bad');
      this.audio.play('error');
    }
  }

  plantPlot(index, type, quiet = false) {
    const p = this.plots[index];
    if (!p || p.planted) return false;
    const cfg = CROPS[type];
    if (!cfg) return false;
    if (!this.seeds.includes(type)) {
      if (!quiet) this.toast(`${cfg.name} is not available in this level.`, 'bad');
      return false;
    }
    if (this.money < cfg.cost) {
      if (!quiet) { this.toast(`Need $${cfg.cost} for ${cfg.name} seed.`, 'bad'); this.audio.play('error'); }
      return false;
    }
    this.money -= cfg.cost;
    p.planted = true;
    p.type = type;
    p.growth = 0;
    p.watered = false;
    p.mature = false;
    if (!quiet) {
      this.audio.play('plant');
      const r = this.plotRects()[index];
      this.spawnParticles(r.x + r.w / 2, r.y + r.h / 2, 'leaf', 5, {});
    }
    return true;
  }

  waterPlot(index) {
    const p = this.plots[index];
    if (!p || !p.planted || p.mature) {
      this.toast('Only growing crops can be watered.', 'bad');
      this.audio.play('error');
      return false;
    }
    if (p.watered) {
      this.toast('This crop is already watered.', 'bad');
      this.audio.play('error');
      return false;
    }
    p.watered = true;
    this.audio.play('water');
    const r = this.plotRects()[index];
    this.spawnParticles(r.x + r.w / 2, r.y + r.h * 0.4, 'water', 10, {});
    this.spawnFloat('Watered +40%', r.x + r.w / 2, r.y + 18, '#c8ecff', 13);
    this.emitHud(true);
    return true;
  }

  harvestPlot(index) {
    const p = this.plots[index];
    if (!p || !p.planted || !p.mature) return false;
    const cfg = CROPS[p.type];
    const r = this.plotRects()[index];
    if (cfg.gives === 'feed') {
      if (this.feedCap - this.feed < cfg.yield) {
        this.toast('Feed silo is full! Feed animals or buy a silo upgrade.', 'bad');
        this.audio.play('error');
        return false;
      }
      this.feed += cfg.yield;
      this.spawnFloat(`+${cfg.yield} feed`, r.x + r.w / 2, r.y + 20, '#dbffac', 16);
    } else {
      if (this.storageUsed() + cfg.yield > this.storeCap) {
        this.toast('Storage is full! Sell goods or buy a warehouse upgrade.', 'bad');
        this.audio.play('error');
        return false;
      }
      this.warehouse[cfg.gives] += cfg.yield;
      this.stats.collected[cfg.gives] += cfg.yield;
      this.spawnFloat(`+${cfg.yield} wheat`, r.x + r.w / 2, r.y + 20, '#ffe9a8', 16);
    }
    this.stats.harvested++;
    this.audio.play('harvest');
    this.spawnParticles(r.x + r.w / 2, r.y + r.h * 0.6, 'leaf', 9, {});
    p.planted = false;
    p.type = null;
    p.growth = 0;
    p.watered = false;
    p.mature = false;
    this.emitHud(true);
    return true;
  }

  clickPlot(index) {
    const p = this.plots[index];
    if (!p) return;
    if (this.selectedTool === 'water') {
      if (p.mature) { this.harvestPlot(index); return; }
      this.waterPlot(index);
      return;
    }
    if (p.planted && p.mature) { this.harvestPlot(index); return; }
    if (p.planted) {
      const cfg = CROPS[p.type];
      this.toast(`${cfg.name} is ${Math.floor(p.growth * 100)}% grown${p.watered ? ' (watered)' : ''}.`, 'info');
      return;
    }
    this.plantPlot(index, this.selectedTool);
  }

  sowAll() {
    if (!['grass', 'wheat'].includes(this.selectedTool)) {
      this.toast('Pick a seed first, then use Sow All.', 'bad');
      return;
    }
    const cfg = CROPS[this.selectedTool];
    let n = 0;
    for (let i = 0; i < 9; i++) {
      if (!this.plots[i].planted) {
        if (this.money < cfg.cost) break;
        if (this.plantPlot(i, this.selectedTool, true)) n++;
      }
    }
    if (n > 0) {
      this.audio.play('plant');
      this.toast(`Sowed ${n} ${cfg.name.toLowerCase()} plot${n > 1 ? 's' : ''}${cfg.cost ? ` for $${n * cfg.cost}` : ' for free'}.`, 'good');
      this.emitHud(true);
    } else {
      this.toast(this.money < cfg.cost ? `Not enough money for ${cfg.name} seed.` : 'No empty plots to sow.', 'bad');
      this.audio.play('error');
    }
  }

  buyAnimal(type) {
    const cfg = ANIMALS[type];
    if (!cfg) return { ok: false, msg: 'Unknown animal.' };
    if (cfg.unlock > this.levelIndex + 1) return { ok: false, msg: `${cfg.name}s are not available yet.` };
    if (this.animals.length >= this.pastureSlots) {
      return { ok: false, msg: 'Pasture is full! Buy Pasture Land in the upgrades tab.' };
    }
    if (this.money < cfg.cost) return { ok: false, msg: `Need $${cfg.cost} to buy a ${cfg.name}.` };
    this.money -= cfg.cost;
    this.addAnimal(type, this.animals.length);
    this.audio.play('animal', type);
    this.audio.play('coin');
    this.toast(`Bought a ${cfg.name}!`, 'good');
    this.emitHud(true);
    return { ok: true, msg: `Bought a ${cfg.name}.` };
  }

  upgradeCost(key) {
    const cfg = UPGRADES[key];
    const lv = this.upgrades[key] || 0;
    if (lv >= cfg.max) return null;
    return cfg.costs[lv];
  }

  buyUpgrade(key) {
    const cfg = UPGRADES[key];
    if (!cfg) return { ok: false, msg: 'Unknown upgrade.' };
    const lv = this.upgrades[key] || 0;
    if (lv >= cfg.max) return { ok: false, msg: 'Already fully upgraded.' };
    const cost = cfg.costs[lv];
    if (this.money < cost) return { ok: false, msg: `Need $${cost} for ${cfg.name}.` };
    this.money -= cost;
    this.upgrades[key] = lv + 1;
    this.audio.play('upgrade');
    this.toast(`${cfg.name} upgraded to level ${lv + 1}! ${cfg.effect}`, 'good');
    this.emitHud(true);
    return { ok: true, msg: `${cfg.name} upgraded.` };
  }

  toggleFactory(id) {
    const f = this.factoryStates[id];
    if (!f) return;
    if (!f.unlocked) {
      this.toast(`${FACTORIES[id].name} unlocks later in the campaign.`, 'bad');
      return;
    }
    f.enabled = !f.enabled;
    this.audio.play('click');
    this.toast(`${FACTORIES[id].name} ${f.enabled ? 'resumed' : 'paused'}.`, f.enabled ? 'good' : 'info');
    this.emitHud(true);
  }

  sellPlan(mult, cap) {
    let remaining = cap;
    let total = 0, units = 0;
    const entries = PRODUCT_ORDER
      .filter(k => this.warehouse[k] > 0)
      .map(k => ({ k, qty: this.warehouse[k], price: PRODUCTS[k].price }))
      .sort((a, b) => b.price - a.price);
    for (const e of entries) {
      if (remaining <= 0) break;
      const q = Math.min(e.qty, remaining);
      total += q * e.price * mult;
      units += q;
      remaining -= q;
    }
    return { total, units };
  }

  quickSell() {
    const plan = this.sellPlan(0.65, Infinity);
    if (plan.units <= 0) {
      this.toast('No goods to sell. Gather products first.', 'bad');
      this.audio.play('error');
      return;
    }
    for (const k of PRODUCT_ORDER) this.warehouse[k] = 0;
    this.money += plan.total;
    this.stats.earned += plan.total;
    this.stats.sold += plan.units;
    const z = this.layout.zones.market;
    this.spawnParticles(z.x + z.w / 2, z.y + z.h * 0.4, 'coin', 12, {});
    this.spawnFloat(`+$${Math.round(plan.total)}`, z.x + z.w / 2, z.y + z.h * 0.3, '#ffe582', 22);
    this.audio.play('coin');
    this.toast(`Quick sale: ${plan.units} goods for $${Math.round(plan.total)} (65% price).`, 'good');
    this.emitHud(true);
  }

  sellTruck() {
    const t = this.truck;
    if (!t || t.state !== 'waiting') {
      if (t && t.state === 'away') this.toast(`The truck arrives in ${Math.ceil(t.timer)} seconds.`, 'info');
      else this.toast('The truck is not ready yet.', 'info');
      return;
    }
    const plan = this.sellPlan(1, this.truckCap);
    if (plan.units <= 0) {
      this.toast('The truck is here, but you have no goods to sell.', 'bad');
      this.audio.play('error');
      return;
    }
    // Remove the sold units, most valuable first.
    let remaining = this.truckCap;
    const entries = PRODUCT_ORDER
      .filter(k => this.warehouse[k] > 0)
      .sort((a, b) => PRODUCTS[b].price - PRODUCTS[a].price);
    for (const k of entries) {
      if (remaining <= 0) break;
      const q = Math.min(this.warehouse[k], remaining);
      this.warehouse[k] -= q;
      remaining -= q;
    }
    this.money += plan.total;
    this.stats.earned += plan.total;
    this.stats.sold += plan.units;
    t.trip = plan.units;
    t.state = 'leaving';
    t.progress = 0;
    this.audio.play('horn');
    this.audio.play('coin');
    this.spawnParticles(t.x, t.y - 40, 'coin', 18, {});
    this.spawnFloat(`+$${Math.round(plan.total)}`, t.x, t.y - 92, '#ffe582', 24);
    this.toast(`Truck loaded: ${plan.units} goods for $${Math.round(plan.total)}!`, 'good');
    this.emitHud(true);
  }

  scareCrow(c) {
    if (!c || c.state === 'flee') return;
    c.state = 'flee';
    c.t = 0;
    c.vx = (Math.random() > 0.5 ? 1 : -1) * 130;
    c.vy = -170;
    c.alpha = 1;
    this.audio.play('scare');
    this.spawnParticles(c.x, c.y, 'feather', 8, {});
    this.toast('You scared the crow away!', 'good');
    this.emitHud(true);
  }

  finishLevel() {
    if (this.screen !== 'playing') return;
    if (!this.allGoalsDone()) {
      this.toast('Complete every objective before finishing.', 'bad');
      this.audio.play('error');
      return;
    }
    const ratio = this.timeLeft / this.totalTime;
    const stars = ratio >= STAR_TIMES.three ? 3 : ratio >= STAR_TIMES.two ? 2 : 1;
    this.endLevel(true, stars);
  }

  endLevel(win, stars) {
    if (this.screen !== 'playing') return;
    this.screen = 'ended';
    this.paused = false;
    this.ending = { win, stars };
    if (win) {
      this.audio.play('win');
      const W = this.layout.W, H = this.layout.H;
      for (let i = 0; i < 90; i++) {
        this.spawnParticle({
          type: 'confetti',
          x: W / 2 + (Math.random() - 0.5) * W * 0.8,
          y: H * 0.2 + Math.random() * H * 0.5,
          vx: (Math.random() - 0.5) * 140,
          vy: -60 - Math.random() * 150,
          gravity: 150,
          drag: 0.2,
          life: 2.4 + Math.random() * 2,
          maxLife: 4.5,
          size: 4 + Math.random() * 5,
          color: ['#f6c453', '#e86b5d', '#7fd06b', '#6fc3e8', '#f4e4b5'][Math.floor(Math.random() * 5)],
          rot: Math.random() * TAU,
          spin: (Math.random() - 0.5) * 10,
        });
      }
    } else {
      this.audio.play('lose');
    }
    this.emitHud(true);
    const payload = {
      win, stars,
      levelIndex: this.levelIndex,
      level: this.def,
      money: this.money,
      earned: this.stats.earned,
      sold: this.stats.sold,
      collected: { ...this.stats.collected },
      produced: { ...this.stats.produced },
      timeLeft: this.timeLeft,
      totalTime: this.totalTime,
    };
    setTimeout(() => this.cb.onEnd?.(payload), win ? 850 : 450);
  }

  allGoalsDone() {
    return this.def.goals.every(g => this.goalProgress(g) >= this.goalTarget(g));
  }

  goalTarget(g) {
    return g.type === 'earn' ? g.amount : g.count;
  }

  goalProgress(g) {
    switch (g.type) {
      case 'collect': return this.stats.collected[g.product] || 0;
      case 'produce': return this.stats.produced[g.product] || 0;
      case 'earn': return this.stats.earned;
      case 'sell': return this.stats.sold;
      default: return 0;
    }
  }

  selectTool(tool) {
    if (tool === 'water') { this.selectedTool = 'water'; this.audio.play('click'); this.emitHud(true); return; }
    if (!this.seeds.includes(tool)) {
      this.toast(`${CROPS[tool]?.name || 'That seed'} is not available in this level.`, 'bad');
      this.audio.play('error');
      return;
    }
    this.selectedTool = tool;
    this.audio.play('click');
    this.emitHud(true);
  }

  cycleTool() {
    const tools = [...this.seeds, 'water'];
    const i = tools.indexOf(this.selectedTool);
    this.selectTool(tools[(i + 1) % tools.length]);
  }

  setPaused(p) {
    if (this.screen !== 'playing') return;
    this.paused = p;
    this.emitHud(true);
  }

  togglePause() {
    this.setPaused(!this.paused);
  }

  setSpeed(s) {
    this.speed = s;
    this.emitHud(true);
  }

  enterMenu() {
    this.screen = 'menu';
    this.paused = false;
    this.menuTime = 0;
    this.cb.onHud?.(null);
  }

  toast(msg, tone = 'info') {
    this.cb.onToast?.(msg, tone);
  }

  computeTip() {
    if (this.def.crows && this.crows.some(c => c.state === 'warn' || c.state === 'dive')) {
      return 'A crow is diving! Click the crow to scare it before it steals a product.';
    }
    if (this.truck.state === 'waiting') {
      return 'The market truck is waiting. Click it (or the Sell button) for full-price sales.';
    }
    const hungry = this.animals.filter(a => a.state === 'hungry').length;
    if (this.feed === 0 && hungry > 0) return 'No feed! Click an empty field plot with Grass selected, then harvest it.';
    if (this.drops.length > 0) return 'Goods are on the ground. Click them — or use Collect All — before crows arrive.';
    if (this.storageUsed() >= this.storeCap * 0.9) return 'Storage nearly full. Sell at the truck or use the 65% quick sale.';
    if (this.levelIndex === 0 && this.stats.collected.eggs === 0) {
      return 'Pick Grass in the toolbar, click a plot, then harvest it when it sparkles.';
    }
    if (hungry > 0 && this.feed > 0) return 'Hungry animals are waiting. Click them or press Feed All.';
    const empty = this.plots.filter(p => !p.planted).length;
    if (empty > 0) return `${empty} empty plot${empty > 1 ? 's' : ''}. Sowing more grass keeps the animals fed.`;
    if (this.factoryStates && Object.values(this.factoryStates).some(f => f.unlocked && !f.enabled)) {
      return 'A factory is paused. Click it to resume production.';
    }
    if (this.completeAnnounced) return 'Objectives complete! Finish the level to bank your stars.';
    return 'Feed animals, harvest crops, and keep the factories supplied. The truck pays the best prices.';
  }

  emitHud(force = false) {
    if (!this.cb.onHud) return;
    if (this.screen !== 'playing' && this.screen !== 'ended') return;
    const goals = this.def.goals.map((g, i) => {
      const cur = Math.min(this.goalProgress(g), this.goalTarget(g));
      return {
        text: goalText(g), current: cur, target: this.goalTarget(g),
        done: this.goalsDone ? this.goalsDone[i] : false, icon: goalIcon(g),
      };
    });
    const goods = PRODUCT_ORDER.filter(k => this.warehouse[k] > 0).map(k => ({
      key: k, name: PRODUCTS[k].name, short: PRODUCTS[k].short, count: this.warehouse[k],
      price: PRODUCTS[k].price, value: this.warehouse[k] * PRODUCTS[k].price,
    }));
    const quick = this.sellPlan(0.65, Infinity);
    const truckPlan = this.sellPlan(1, this.truckCap);
    const truck = this.truck;
    let truckLabel = '';
    let truckReady = false;
    if (truck.state === 'away') truckLabel = `Arrives in ${Math.ceil(truck.timer)}s`;
    else if (truck.state === 'arriving') truckLabel = 'Truck arriving…';
    else if (truck.state === 'waiting') { truckLabel = `Waiting ${Math.ceil(truck.wait)}s`; truckReady = true; }
    else truckLabel = 'Departing…';
    const hud = {
      money: Math.floor(this.money),
      feed: this.feed, feedCap: this.feedCap,
      storage: this.storageUsed(), storageCap: this.storeCap,
      timeLeft: this.timeLeft, totalTime: this.totalTime,
      timer: formatTime(this.timeLeft),
      timeRatio: this.timeLeft / this.totalTime,
      levelN: this.def.n, levelTitle: this.def.title, levelIndex: this.levelIndex,
      goals, completed: this.allGoalsDone(),
      truck: {
        state: truck.state, label: truckLabel, ready: truckReady,
        value: Math.round(truckPlan.total), units: truckPlan.units,
        cap: this.truckCap, wait: truck.wait, timer: truck.timer,
      },
      goods, quickValue: Math.round(quick.total), quickUnits: quick.units,
      selectedTool: this.selectedTool, seeds: this.seeds,
      animals: this.animals.length, animalSlots: this.pastureSlots,
      upgrades: { ...this.upgrades }, moneyFloor: Math.floor(this.money),
      paused: this.paused, speed: this.speed,
      tip: this.computeTip(), ended: this.screen === 'ended',
      starsPreview: (this.timeLeft / this.totalTime >= STAR_TIMES.three ? 3 : this.timeLeft / this.totalTime >= STAR_TIMES.two ? 2 : 1),
    };
    this.cb.onHud(hud);
  }

  /* --------------------------------------------------------------- input */

  bindInput() {
    const toWorld = (e) => {
      const r = this.canvas.getBoundingClientRect();
      const cx = e.clientX - r.left;
      const cy = e.clientY - r.top;
      return {
        cx, cy,
        x: (cx - this.offsetX) / this.worldScale,
        y: (cy - this.offsetY) / this.worldScale,
      };
    };
    this._toWorld = toWorld;
    this.canvas.addEventListener('pointermove', (e) => {
      if (e.pointerType !== 'mouse' && e.pointerType !== 'pen') return;
      const p = toWorld(e);
      this.pointer = p;
      const h = this.hitTest(p.x, p.y);
      this.hover = h;
      this.canvas.style.cursor = h ? 'pointer' : 'default';
      if (h) this.cb.onHover?.(h.tip, e.clientX, e.clientY);
      else this.cb.onHover?.(null);
    });
    this.canvas.addEventListener('pointerleave', () => {
      this.hover = null;
      this.canvas.style.cursor = 'default';
      this.cb.onHover?.(null);
    });
    this.canvas.addEventListener('pointerdown', (e) => {
      if (this.screen !== 'playing' || this.paused) return;
      if (e.pointerType !== 'mouse') e.preventDefault();
      this.audio.unlock();
      const p = toWorld(e);
      this.pointer = p;
      const h = this.hitTest(p.x, p.y);
      if (h) this.handleHit(h);
      if (e.pointerType !== 'mouse') {
        this.hover = null;
        this.cb.onHover?.(null);
      }
    });
  }

  hitTest(x, y) {
    if (x < 0 || y < 0 || x > this.layout.W || y > this.layout.H) return null;
    // crows
    for (const c of this.crows) {
      if (c.state === 'flee') continue;
      const dx = x - c.x, dy = y - c.y;
      if (dx * dx + dy * dy < 34 * 34) {
        return { kind: 'crow', obj: c, tip: { title: 'Crow!', desc: 'Click to scare it away and save your goods.', icon: 'crow' } };
      }
    }
    // drops
    for (let i = this.drops.length - 1; i >= 0; i--) {
      const d = this.drops[i];
      const dx = x - d.x, dy = y - (d.y - 8);
      if (dx * dx + dy * dy < 28 * 28) {
        return {
          kind: 'drop', obj: d,
          tip: { title: PRODUCTS[d.type].name, desc: `Click to collect • sells for $${PRODUCTS[d.type].price}`, icon: d.type },
        };
      }
    }
    // animals
    for (let i = this.animals.length - 1; i >= 0; i--) {
      const a = this.animals[i];
      const r = (a.type === 'cow' ? 48 : a.type === 'sheep' ? 40 : a.type === 'pig' ? 39 : 30) * this.layout.animalScale;
      const dx = x - a.x, dy = y - (a.y - 22 * this.layout.animalScale);
      if (dx * dx + dy * dy < r * r) {
        const cfg = ANIMALS[a.type];
        let desc;
        if (a.state === 'producing') desc = `Producing ${PRODUCTS[cfg.product].short.toLowerCase()}… ${Math.ceil((1 - a.timer / a.total) * 100)}%`;
        else if (this.feed > 0) desc = `Hungry — click to feed 1 grass and start ${PRODUCTS[cfg.product].short.toLowerCase()} production.`;
        else desc = 'Hungry — but your feed silo is empty!';
        return { kind: 'animal', obj: a, tip: { title: cfg.name, desc, icon: a.type } };
      }
    }
    // truck
    const t = this.truck;
    if (t && (t.state === 'waiting' || t.state === 'arriving')) {
      const tr = this.layout.truckScale;
      const hw = 105 * tr, hh = 45 * tr;
      if (Math.abs(x - t.x) < hw && Math.abs(y - (t.y - 20 * tr)) < hh) {
        return {
          kind: 'truck', obj: t,
          tip: { title: 'Market Truck', desc: t.state === 'waiting' ? `Click to sell up to ${this.truckCap} goods at full price.` : 'The truck is pulling in…', icon: 'truck' },
        };
      }
    }
    // plots
    const plots = this.plotRects();
    for (let i = 0; i < 9; i++) {
      const r = plots[i], p = this.plots[i];
      if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) {
        let title = 'Field Plot', desc = '';
        if (p.planted && p.mature) {
          const cfg = CROPS[p.type];
          title = `${cfg.name} ready!`;
          desc = `Click to harvest ${cfg.yield} ${cfg.gives === 'feed' ? 'feed' : 'wheat'}.`;
        } else if (p.planted) {
          const cfg = CROPS[p.type];
          title = cfg.name;
          desc = `${Math.floor(p.growth * 100)}% grown${p.watered ? ' • watered' : ''}. ${this.selectedTool === 'water' ? (p.watered ? 'Already watered.' : 'Click to water (+40% growth).') : 'Pick the watering can to speed it up.'}`;
        } else if (this.selectedTool === 'water') {
          title = 'Empty plot';
          desc = 'Select a seed in the toolbar to sow here.';
        } else {
          const cfg = CROPS[this.selectedTool];
          title = 'Empty plot';
          desc = `Click to sow ${cfg.name}${cfg.cost ? ` for $${cfg.cost}` : ' for free'}.`;
        }
        return { kind: 'plot', obj: p, index: i, tip: { title, desc, icon: p.type || this.selectedTool } };
      }
    }
    // factories
    for (let i = 0; i < 4; i++) {
      const r = this.factoryRects[i], id = FACTORY_ORDER[i], f = this.factoryStates[id];
      if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) {
        const rec = FACTORIES[id];
        if (!f.unlocked) {
          return { kind: 'factory', obj: f, id, tip: { title: `${rec.name} (locked)`, desc: `Unlocks in level ${FACTORY_ORDER.indexOf(id) >= 0 ? rec.unlock : '?'}.`, icon: rec.product } };
        }
        const ins = Object.entries(rec.inputs).map(([k, n]) => `${n} ${PRODUCTS[k].short.toLowerCase()}`).join(' + ');
        let status;
        if (!f.enabled) status = 'Paused — click to resume.';
        else if (f.blocked) status = 'Storage full — sell goods to make room.';
        else if (f.active) status = `Processing… ${Math.floor((f.progress / f.duration) * 100)}%`;
        else if (this.canStartFactory(id)) status = 'Ready to start.';
        else status = 'Waiting for ingredients.';
        return {
          kind: 'factory', obj: f, id,
          tip: { title: rec.name, desc: `${ins} → ${rec.out} ${PRODUCTS[rec.product].short.toLowerCase()}. ${status} Click to pause/resume.`, icon: rec.product },
        };
      }
    }
    // market
    const mz = this.layout.zones.market;
    if (x >= mz.x && x <= mz.x + mz.w && y >= mz.y && y <= mz.y + mz.h) {
      const quick = this.sellPlan(0.65, Infinity);
      return { kind: 'market', obj: mz, tip: { title: 'Market Stall', desc: `Quick-sell all goods at 65% price${quick.units ? ` for $${Math.round(quick.total)}` : ' — nothing to sell yet'}.`, icon: 'coin' } };
    }
    // warehouse
    const sz = this.layout.zones.storage;
    if (x >= sz.x && x <= sz.x + sz.w && y >= sz.y && y <= sz.y + sz.h) {
      return { kind: 'warehouse', obj: sz, tip: { title: 'Storage Barn', desc: `${this.storageUsed()} / ${this.storeCap} units stored. Buy Warehouse upgrades to expand.`, icon: 'crate' } };
    }
    // dock sign
    const dz = this.layout.zones.dock;
    if (x >= dz.x && x <= dz.x + dz.w && y >= dz.y && y <= dz.y + dz.h) {
      const status = t.state === 'waiting' ? `Truck waiting — click to sell $${Math.round(this.sellPlan(1, this.truckCap).total)}.` : t.state === 'away' ? `Next truck in ${Math.ceil(t.timer)} seconds.` : 'Truck on the road.';
      return { kind: 'dock', obj: dz, tip: { title: 'Truck Stop', desc: status, icon: 'truck' } };
    }
    return null;
  }

  handleHit(h) {
    switch (h.kind) {
      case 'crow':
        this.scareCrow(h.obj);
        break;
      case 'drop':
        this.collectDrop(h.obj);
        this.drops = this.drops.filter(d => !d.dead);
        this.emitHud(true);
        break;
      case 'animal':
        if (h.obj.state === 'hungry') { this.feedAnimal(h.obj); this.emitHud(true); }
        else this.toast(`${ANIMALS[h.obj.type].name} is busy producing. ${Math.ceil((1 - h.obj.timer / h.obj.total) * 100)}%.`, 'info');
        break;
      case 'truck':
        this.sellTruck();
        break;
      case 'plot':
        this.clickPlot(h.index);
        break;
      case 'factory':
        this.toggleFactory(h.id);
        break;
      case 'market':
        this.quickSell();
        break;
      case 'warehouse':
        this.toast(`Storage: ${this.storageUsed()} / ${this.storeCap} units. ${this.sellPlan(1, Infinity).units} goods ready to sell.`, 'info');
        break;
      case 'dock':
        if (this.truck.state === 'away') this.toast(`The truck arrives in ${Math.ceil(this.truck.timer)} seconds.`, 'info');
        else if (this.truck.state === 'waiting') this.sellTruck();
        else this.toast('The truck is on the road.', 'info');
        break;
    }
  }

  /* ------------------------------------------------------------- particles */

  spawnParticle(p) {
    this.particles.push({
      life: p.life ?? 0.8, maxLife: p.maxLife ?? p.life ?? 0.8,
      gravity: 0, drag: 0, ...p,
    });
  }

  spawnParticles(x, y, type, n, opts = {}) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * TAU;
      const sp = 20 + Math.random() * 70;
      const base = { x, y, type, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 20, life: 0.6 + Math.random() * 0.5 };
      if (type === 'coin') {
        this.spawnParticle({ ...base, vy: -80 - Math.random() * 100, gravity: 260, life: 0.7 + Math.random() * 0.4, size: 3 + Math.random() * 3, color: '#f6c453' });
      } else if (type === 'sparkle') {
        this.spawnParticle({ ...base, size: 2 + Math.random() * 3.5, color: opts.color || '#ffe9a3', life: 0.4 + Math.random() * 0.4 });
      } else if (type === 'heart') {
        this.spawnParticle({ ...base, vy: -40 - Math.random() * 40, size: 3 + Math.random() * 3, color: '#f48a96', life: 0.8 + Math.random() * 0.4 });
      } else if (type === 'leaf') {
        this.spawnParticle({ ...base, gravity: 100, size: 3 + Math.random() * 3, color: Math.random() > 0.5 ? '#78b64a' : '#abd55d', life: 0.8 + Math.random() * 0.6, rot: Math.random() * TAU, spin: (Math.random() - 0.5) * 8 });
      } else if (type === 'water') {
        this.spawnParticle({ ...base, vy: -60 - Math.random() * 80, gravity: 500, size: 1.5 + Math.random() * 2, color: '#9fdcff', life: 0.5 + Math.random() * 0.4 });
      } else if (type === 'feather') {
        this.spawnParticle({ ...base, gravity: 90, drag: 0.7, size: 3 + Math.random() * 3, color: '#33333a', life: 1 + Math.random() * 0.8, rot: Math.random() * TAU, spin: (Math.random() - 0.5) * 9 });
      } else if (type === 'puff') {
        this.spawnParticle({ ...base, vy: -20 - Math.random() * 20, size: 4 + Math.random() * 5, color: opts.color || '#f0eadb', life: 0.6 + Math.random() * 0.5 });
      } else if (type === 'smoke') {
        this.spawnParticle({ x, y, type: 'smoke', vx: (Math.random() - 0.5) * 12, vy: -20 - Math.random() * 16, size: 4 + Math.random() * 4, color: '#f0eadb', life: 1 + Math.random() * 0.6 });
      }
    }
  }

  spawnFloat(str, x, y, color = '#fff3b0', size = 16) {
    this.spawnParticle({ type: 'text', text: str, x, y, vx: 0, vy: -38, life: 1.15, maxLife: 1.15, color, size });
  }

  /* ---------------------------------------------------------------- render */

  render() {
    const ctx = this.ctx;
    if (this.screen === 'menu') {
      ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
      ctx.clearRect(0, 0, this.stageW, this.stageH);
      drawMenuScene(ctx, this.stageW, this.stageH, this.menuTime);
      return;
    }
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = '#22371c';
    ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
    ctx.setTransform(this.dpr * this.worldScale, 0, 0, this.dpr * this.worldScale, this.dpr * this.offsetX, this.dpr * this.offsetY);
    this.renderWorld();
  }

  renderWorld() {
    const ctx = this.ctx;
    const L = this.layout;
    const time = this.animTime;
    drawGround(ctx, L, this.decor, time);
    drawPastureBase(ctx, L.zones.pasture, time);
    drawFieldBase(ctx, L.zones.field);
    const plots = this.plotRects();
    for (let i = 0; i < 9; i++) this.renderPlot(i, plots[i], time);
    // storage, market, dock
    drawBarn(ctx, L.zones.storage.x, L.zones.storage.y, L.zones.storage.w, L.zones.storage.h, time,
      this.storageUsed() / this.storeCap, this.warehouse);
    drawMarket(ctx, L.zones.market.x, L.zones.market.y, L.zones.market.w, L.zones.market.h, time, this.sellPlan(1, Infinity).units > 0);
    const t = this.truck;
    const dockStatus = t.state === 'waiting'
      ? 'Truck waiting — click to sell!'
      : t.state === 'away' ? `Next truck in ${Math.ceil(t.timer)}s`
        : t.state === 'arriving' ? 'Truck arriving…' : 'Truck departing…';
    drawDock(ctx, L.zones.dock, time, dockStatus, this.sellPlan(1, this.truckCap).total);
    // factories
    for (let i = 0; i < 4; i++) {
      const id = FACTORY_ORDER[i], f = this.factoryStates[id], r = this.factoryRects[i];
      drawFactory(ctx, id, r.x, r.y, r.w, r.h, { ...f, unlockLevel: FACTORIES[id].unlock }, time);
    }
    // truck
    if (t.state !== 'away') {
      const scale = L.truckScale;
      drawTruck(ctx, t.x, t.y, scale, time, { moving: t.state === 'arriving' || t.state === 'leaving', waiting: t.state === 'waiting', empty: this.sellPlan(1, this.truckCap).units === 0 });
    }
    // animals sorted by feet
    const sorted = [...this.animals].sort((a, b) => a.y - b.y);
    for (const a of sorted) this.renderAnimal(a, time);
    // drops
    for (const d of this.drops) this.renderDrop(d, time);
    drawPastureFront(ctx, L.zones.pasture);
    // crows
    for (const c of this.crows) {
      if (c.state === 'warn' || c.state === 'dive') {
        ctx.save();
        ctx.globalAlpha = 0.22;
        ctx.fillStyle = '#24301e';
        ellipse(ctx, c.shadowX, c.shadowY, 18 + Math.sin(time * 8) * 2, 7); ctx.fill();
        ctx.restore();
      }
      drawCrow(ctx, c.x, c.y, (L.portrait ? 1.35 : 1.1), time, c.state === 'dive' ? 'dive' : c.state === 'flee' ? 'dive' : 'warn', c.alpha);
    }
    // particles
    this.renderParticles(time);
    // truck callout
    if (t.state === 'waiting') this.renderTruckCallout(t, time);
    // hover highlight
    if (this.hover) this.renderHighlight(this.hover, time);
    // level end dim and star flourish is handled by DOM modal, but dim world gently
    if (this.screen === 'ended') {
      ctx.fillStyle = 'rgba(26,40,18,.28)';
      ctx.fillRect(0, 0, L.W, L.H);
    }
    // subtle top/bottom edge shadow
    const vg = ctx.createLinearGradient(0, 0, 0, L.H);
    vg.addColorStop(0, 'rgba(28,45,20,.22)');
    vg.addColorStop(0.06, 'rgba(28,45,20,0)');
    vg.addColorStop(0.94, 'rgba(28,45,20,0)');
    vg.addColorStop(1, 'rgba(28,45,20,.25)');
    ctx.fillStyle = vg; ctx.fillRect(0, 0, L.W, L.H);
  }

  renderPlot(i, r, time) {
    const ctx = this.ctx;
    const p = this.plots[i];
    const hovered = this.hover?.kind === 'plot' && this.hover.index === i;
    drawPlot(ctx, r, p, time, hovered, this.selectedTool);
    if (p.planted) {
      const cx = r.x + r.w / 2;
      const baseY = r.y + r.h - 12;
      const cs = this.layout.plotScale || 1;
      ctx.save();
      ctx.translate(cx, baseY);
      ctx.scale(cs, cs);
      drawCrop(ctx, p.type, p.growth, 0, 0, time, p.watered);
      ctx.restore();
      if (p.mature) {
        const pulse = 0.5 + Math.sin(time * 4 + i) * 0.5;
        ctx.save();
        ctx.globalAlpha = 0.4 + pulse * 0.35;
        ctx.strokeStyle = '#ffe897'; ctx.lineWidth = 2.5;
        rr(ctx, r.x + 3, r.y + 3, r.w - 6, r.h - 6, 8); ctx.stroke();
        ctx.restore();
        const sx = r.x + r.w - 14, sy = r.y + 14 + Math.sin(time * 3 + i) * 3;
        ctx.save();
        ctx.translate(sx, sy); ctx.rotate(time * 0.8);
        ctx.fillStyle = '#fff3ae';
        for (let k = 0; k < 4; k++) {
          ctx.rotate(Math.PI / 2);
          ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(5, -2); ctx.lineTo(5, 2); ctx.closePath(); ctx.fill();
        }
        ctx.restore();
      } else if (p.watered) {
        ctx.fillStyle = 'rgba(130,205,245,.75)';
        for (let k = 0; k < 3; k++) {
          const dy = ((time * 14 + k * 9) % 24);
          ellipse(ctx, r.x + r.w * 0.72 + k * 7, r.y + 9 + dy, 1.6, 2.4); ctx.fill();
        }
      }
      // growth bar
      if (!p.mature) {
        const gw = r.w - 18;
        ctx.fillStyle = 'rgba(40,28,16,.32)';
        rr(ctx, r.x + 9, r.y + r.h - 6, gw, 4, 2); ctx.fill();
        ctx.fillStyle = p.watered ? '#93d5ef' : '#b9db74';
        rr(ctx, r.x + 9, r.y + r.h - 6, gw * p.growth, 4, 2); ctx.fill();
      }
    } else {
      // faint plus for empty
      ctx.save();
      ctx.globalAlpha = hovered ? 0.8 : 0.28;
      ctx.strokeStyle = '#f7eccd'; ctx.lineWidth = 2; ctx.lineCap = 'round';
      const cx = r.x + r.w / 2, cy = r.y + r.h / 2;
      ctx.beginPath(); ctx.moveTo(cx - 7, cy); ctx.lineTo(cx + 7, cy); ctx.moveTo(cx, cy - 7); ctx.lineTo(cx, cy + 7); ctx.stroke();
      ctx.restore();
    }
  }

  renderAnimal(a, time) {
    const ctx = this.ctx;
    const cfg = ANIMALS[a.type];
    drawAnimal(ctx, a.type, a.x, a.y, {
      time, state: a.state, facing: a.facing, phase: a.phase, scale: this.layout.animalScale,
    });
    const sc = this.layout.animalScale;
    if (a.state === 'hungry') {
      const bob = Math.sin(time * 3 + a.phase) * 2;
      const bx = a.x, by = a.y - 58 * sc + bob;
      ctx.save();
      ctx.fillStyle = 'rgba(255,250,230,.95)';
      rr(ctx, bx - 15, by - 13, 30, 25, 9); ctx.fill();
      ctx.fillStyle = 'rgba(255,250,230,.95)';
      ctx.beginPath(); ctx.moveTo(bx - 4, by + 11); ctx.lineTo(bx + 2, by + 19); ctx.lineTo(bx + 6, by + 10); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#c9a95d'; ctx.lineWidth = 1.4; rr(ctx, bx - 15, by - 13, 30, 25, 9); ctx.stroke();
      // leaf icon
      ctx.fillStyle = '#6ea94a';
      ctx.beginPath(); ctx.ellipse(bx - 3, by, 6, 3.6, -0.6, 0, TAU); ctx.fill();
      ctx.strokeStyle = '#4b7d33'; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(bx - 7, by + 4); ctx.quadraticCurveTo(bx - 2, by, bx + 2, by - 4); ctx.stroke();
      text(ctx, '!', bx + 7, by - 1, { size: 13, color: '#b26a32', weight: 800 });
      ctx.restore();
    } else if (a.state === 'producing') {
      const p = 1 - a.timer / a.total;
      const bx = a.x - 20, by = a.y - 62 * sc;
      ctx.fillStyle = 'rgba(38,45,25,.45)';
      rr(ctx, bx, by, 40, 7, 3.5); ctx.fill();
      const g = ctx.createLinearGradient(bx, 0, bx + 40, 0);
      g.addColorStop(0, '#aee276'); g.addColorStop(1, '#f4d15e');
      ctx.fillStyle = g;
      rr(ctx, bx + 1, by + 1, 38 * p, 5, 2.5); ctx.fill();
      // small thought bubble icon of product
      ctx.save();
      ctx.globalAlpha = 0.85;
      drawProduct(ctx, cfg.product, a.x + 27 * sc, a.y - 56 * sc, 0.42, time, { bob: false });
      ctx.restore();
    }
    if (this.hover?.kind === 'animal' && this.hover.obj === a) {
      ctx.save();
      ctx.strokeStyle = 'rgba(255,247,205,.85)'; ctx.lineWidth = 2;
      ctx.setLineDash([6, 5]); ellipse(ctx, a.x, a.y + 1, 28 * sc, 10 * sc); ctx.stroke();
      ctx.restore();
    }
  }

  renderDrop(d, time) {
    const ctx = this.ctx;
    const hovered = this.hover?.kind === 'drop' && this.hover.obj === d;
    const pop = d.pop < 1 ? 0.5 + 0.5 * easeOut(d.pop) : 1;
    drawProduct(ctx, d.type, d.x, d.y, pop * (hovered ? 1.12 : 1), time);
    if (hovered || d.age > 55) {
      ctx.save();
      ctx.strokeStyle = `rgba(255,240,170,${0.35 + Math.sin(time * 5) * 0.2})`;
      ctx.lineWidth = 2;
      ellipse(ctx, d.x, d.y + 1, 16, 6); ctx.stroke();
      ctx.restore();
    }
  }

  renderParticles(time) {
    const ctx = this.ctx;
    for (const p of this.particles) {
      const k = clamp(p.life / p.maxLife, 0, 1);
      ctx.save();
      ctx.globalAlpha = k;
      if (p.type === 'text') {
        text(ctx, p.text, p.x, p.y, { size: p.size || 15, color: p.color || '#fff', weight: 800, stroke: 'rgba(45,32,18,.55)', baseline: 'middle' });
      } else if (p.type === 'coin') {
        ctx.fillStyle = p.color || '#f6c453';
        ctx.beginPath(); ctx.ellipse(p.x, p.y, p.size || 4, (p.size || 4) * 0.75, 0, 0, TAU); ctx.fill();
        ctx.fillStyle = '#c68f22';
        ctx.beginPath(); ctx.ellipse(p.x, p.y, (p.size || 4) * 0.45, (p.size || 4) * 0.35, 0, 0, TAU); ctx.fill();
      } else if (p.type === 'sparkle') {
        ctx.translate(p.x, p.y);
        ctx.rotate(time * 3 + (p.x % 5));
        ctx.fillStyle = p.color || '#fff2b0';
        ctx.beginPath();
        for (let i = 0; i < 4; i++) {
          ctx.rotate(Math.PI / 2);
          ctx.moveTo(0, 0); ctx.lineTo(p.size, -p.size * 0.35); ctx.lineTo(p.size * 0.4, 0);
        }
        ctx.fill();
      } else if (p.type === 'heart') {
        ctx.fillStyle = p.color || '#f48a96';
        const s = p.size || 4;
        ctx.beginPath(); ctx.arc(p.x - s * 0.5, p.y, s * 0.55, 0, TAU); ctx.arc(p.x + s * 0.5, p.y, s * 0.55, 0, TAU); ctx.fill();
        ctx.beginPath(); ctx.moveTo(p.x - s * 1.05, p.y + s * 0.15); ctx.lineTo(p.x, p.y + s * 1.2); ctx.lineTo(p.x + s * 1.05, p.y + s * 0.15); ctx.closePath(); ctx.fill();
      } else if (p.type === 'leaf' || p.type === 'feather' || p.type === 'confetti') {
        ctx.translate(p.x, p.y); ctx.rotate(p.rot || 0);
        ctx.fillStyle = p.color;
        if (p.type === 'confetti') ctx.fillRect(-p.size / 2, -p.size / 4, p.size, p.size / 2);
        else { ctx.beginPath(); ctx.ellipse(0, 0, p.size, p.size * 0.45, 0, 0, TAU); ctx.fill(); }
      } else if (p.type === 'water') {
        ctx.fillStyle = p.color || '#9fdcff';
        ctx.beginPath(); ctx.arc(p.x, p.y, p.size || 2, 0, TAU); ctx.fill();
      } else {
        ctx.fillStyle = p.color || '#f0eadb';
        ctx.globalAlpha = k * 0.45;
        ctx.beginPath(); ctx.arc(p.x, p.y, p.size || 4, 0, TAU); ctx.fill();
      }
      ctx.restore();
    }
  }

  renderTruckCallout(t, time) {
    const ctx = this.ctx;
    const scale = this.layout.truckScale;
    const val = this.sellPlan(1, this.truckCap);
    const y = t.y - 95 * scale - 16;
    const pulse = 0.5 + Math.sin(time * 4) * 0.5;
    const w = 172, h = val.units ? 50 : 38;
    ctx.save();
    ctx.globalAlpha = 0.95;
    ctx.fillStyle = 'rgba(38,49,25,.9)';
    rr(ctx, t.x - w / 2, y, w, h, 10); ctx.fill();
    ctx.strokeStyle = `rgba(246,196,83,${0.55 + pulse * 0.4})`;
    ctx.lineWidth = 2.5; rr(ctx, t.x - w / 2, y, w, h, 10); ctx.stroke();
    text(ctx, 'TRUCK WAITING', t.x, y + 14, { size: 12, color: '#ffe6a1', weight: 800 });
    if (val.units) {
      text(ctx, `Click to sell ${val.units} goods`, t.x, y + 29, { size: 10, color: '#f6f0dd', weight: 600 });
      text(ctx, `$${Math.round(val.total)}`, t.x, y + 42, { size: 12, color: '#a9e57d', weight: 800 });
    } else {
      text(ctx, 'You have no goods to sell', t.x, y + 28, { size: 9.5, color: '#e3d7bd', weight: 600 });
    }
    // little pointer
    ctx.fillStyle = 'rgba(38,49,25,.9)';
    ctx.beginPath(); ctx.moveTo(t.x - 7, y + h); ctx.lineTo(t.x, y + h + 9); ctx.lineTo(t.x + 7, y + h); ctx.closePath(); ctx.fill();
    ctx.restore();
  }

  renderHighlight(h, time) {
    const ctx = this.ctx;
    ctx.save();
    ctx.strokeStyle = `rgba(255,243,190,${0.55 + Math.sin(time * 5) * 0.2})`;
    ctx.lineWidth = 2.5;
    if (h.kind === 'plot') {
      const r = this.plotRects()[h.index];
      rr(ctx, r.x - 1, r.y - 1, r.w + 2, r.h + 2, 11); ctx.stroke();
    } else if (h.kind === 'animal') {
      const a = h.obj;
      ellipse(ctx, a.x, a.y + 1, 30 * this.layout.animalScale, 11 * this.layout.animalScale); ctx.stroke();
    } else if (h.kind === 'drop') {
      ellipse(ctx, h.obj.x, h.obj.y + 1, 17, 7); ctx.stroke();
    } else if (h.kind === 'factory') {
      const r = this.factoryRects[FACTORY_ORDER.indexOf(h.id)];
      rr(ctx, r.x + 1, r.y + 1, r.w - 2, r.h - 2, 12); ctx.stroke();
    } else if (h.kind === 'truck') {
      const tr = this.layout.truckScale;
      rr(ctx, h.obj.x - 100 * tr, h.obj.y - 72 * tr, 196 * tr, 90 * tr, 13); ctx.stroke();
    } else if (h.kind === 'market') {
      const mz = this.layout.zones.market;
      rr(ctx, mz.x + 2, mz.y + 2, mz.w - 4, mz.h - 4, 14); ctx.stroke();
    } else if (h.kind === 'warehouse') {
      const sz = this.layout.zones.storage;
      rr(ctx, sz.x + 2, sz.y + 2, sz.w - 4, sz.h - 4, 14); ctx.stroke();
    } else if (h.kind === 'crow') {
      ellipse(ctx, h.obj.x, h.obj.y, 28, 20); ctx.stroke();
    }
    ctx.restore();
  }
}
