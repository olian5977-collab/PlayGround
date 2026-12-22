/* Happy Farm: Ultimate Farmer — persistent state schema, factories and validation */
(function () {
  'use strict';
  const HF = (window.HF = window.HF || {});
  const U = HF.Utils;
  const C = HF.Catalog;
  const Ly = HF.Layout;

  const VERSION = 3;
  const SAVE_KEY = 'happyfarm.ultimate.save.v3';
  const BACKUP_KEY = 'happyfarm.ultimate.backup.v3';
  const DEFAULT_SETTINGS = { music: 0.45, sfx: 0.7, lang: 'en', quality: 'high', haptics: true };

  function createPlots() {
    return Ly.PLOTS.kinds.map((kind, i) => ({ kind, progress: 0, state: 'empty', waterCd: 0 }));
  }

  function createFarm() {
    const upgrades = {};
    C.UPGRADE_ORDER.forEach((k) => { upgrades[k] = 0; });
    return {
      animals: [],
      buildings: {},
      inventory: {},
      plots: createPlots(),
      upgrades,
      truck: { status: 'idle', cargo: [], loadQueue: [], timer: 0, total: 0, loadTimer: 0 },
      cageBears: [],
      nextId: 1,
    };
  }

  function createProfile(settings) {
    return {
      v: VERSION,
      createdAt: Date.now(),
      updatedAt: Date.now(),
      wallet: 0,
      currentLevel: 1,
      completed: {},
      grantedLevels: {},
      settings: Object.assign({}, DEFAULT_SETTINGS, settings || {}),
      stats: { totalEarned: 0, totalDelivered: 0, bearsCaptured: 0, playSeconds: 0, levelsWon: 0, animalsBought: 0 },
      farm: createFarm(),
      activeLevelId: null,
      activeLevel: null,
    };
  }

  function nextId(farm, prefix) {
    let id = farm.nextId || 1;
    // Ensure uniqueness even if save data was hand-edited.
    const used = new Set();
    (farm.animals || []).forEach((a) => used.add(a.id));
    (farm.cageBears || []).forEach((b) => used.add(b.id));
    let guard = 0;
    let candidate;
    do {
      candidate = `${prefix || 'e'}${id}`;
      id++;
      guard++;
    } while (used.has(candidate) && guard < 10000);
    farm.nextId = id;
    return candidate;
  }

  function makeAnimal(farm, type, x, y, level) {
    const def = C.ANIMALS[type];
    const p = (x === undefined || y === undefined) ? Ly.randomMeadowPoint(44) : { x, y };
    return {
      id: nextId(farm, 'a'),
      type,
      level: U.clamp(Math.round(level || 1), 1, C.ANIMAL_MAX_LEVEL),
      x: p.x,
      y: p.y,
      dir: Math.random() < 0.5 ? -1 : 1,
      state: 'idle',
      timer: 0.5 + Math.random() * 1.0,
      total: 0,
      phase: Math.random() * Math.PI * 2,
      targetX: p.x,
      targetY: p.y,
      moveTimer: 0.5 + Math.random() * 1.5,
      carriedBy: null,
      hop: 0,
      speed: def.speed,
    };
  }

  function makeBuilding(type) {
    return { type, level: 1, jobs: [], output: [], anim: Math.random() * 10 };
  }

  /* ───────────────────────── sanitize / recovery ───────────────────────── */

  function num(v, fallback, lo, hi) { return U.softClampNumber(v, fallback, lo, hi); }
  function int(v, fallback, lo, hi) { return Math.round(num(v, fallback, lo, hi)); }
  function sanitizeSettings(raw) {
    const s = Object.assign({}, DEFAULT_SETTINGS, (raw && typeof raw === 'object') ? raw : {});
    s.music = U.clamp(num(s.music, DEFAULT_SETTINGS.music, 0, 1), 0, 1);
    s.sfx = U.clamp(num(s.sfx, DEFAULT_SETTINGS.sfx, 0, 1), 0, 1);
    s.lang = s.lang === 'es' ? 'es' : 'en';
    s.quality = ['low', 'medium', 'high'].includes(s.quality) ? s.quality : 'high';
    s.haptics = s.haptics !== false;
    return s;
  }

  function sanitizeInventory(raw) {
    const inv = {};
    if (!raw || typeof raw !== 'object') return inv;
    Object.keys(raw).forEach((k) => {
      if (!C.PRODUCTS[k]) return;
      const n = int(raw[k], 0, 0, 9999);
      if (n > 0) inv[k] = n;
    });
    return inv;
  }

  const ANIMAL_STATES = ['idle', 'eating', 'producing', 'hungry', 'waiting', 'carried'];

  function sanitizeAnimal(raw) {
    if (!raw || typeof raw !== 'object' || !C.ANIMALS[raw.type]) return null;
    const a = raw;
    const def = C.ANIMALS[a.type];
    const x = num(a.x, Ly.MEADOW.x1 + 100, Ly.MEADOW.x1 + 12, Ly.MEADOW.x2 - 12);
    const y = num(a.y, Ly.MEADOW.y1 + 100, Ly.MEADOW.y1 + 12, Ly.MEADOW.y2 - 12);
    return {
      id: typeof a.id === 'string' && a.id ? a.id : `a${Math.floor(Math.random() * 1e8)}`,
      type: a.type,
      level: int(a.level, 1, 1, C.ANIMAL_MAX_LEVEL),
      x, y,
      dir: a.dir === -1 ? -1 : 1,
      state: ANIMAL_STATES.includes(a.state) ? a.state : 'idle',
      timer: num(a.timer, 0.8, 0, 3600),
      total: num(a.total, 0, 0, 3600),
      phase: num(a.phase, 0, 0, 1000),
      targetX: num(a.targetX, x, Ly.MEADOW.x1 + 12, Ly.MEADOW.x2 - 12),
      targetY: num(a.targetY, y, Ly.MEADOW.y1 + 12, Ly.MEADOW.y2 - 12),
      moveTimer: num(a.moveTimer, 1, 0, 60),
      carriedBy: typeof a.carriedBy === 'string' ? a.carriedBy : null,
      hop: num(a.hop, 0, 0, 2),
      speed: num(a.speed, def.speed, 5, 80),
    };
  }

  function sanitizeAnimals(raw) {
    const out = [];
    const seen = new Set();
    if (!Array.isArray(raw)) return out;
    for (const a of raw) {
      if (out.length >= C.MAX_ANIMALS) break;
      const s = sanitizeAnimal(a);
      if (!s) continue;
      if (seen.has(s.id)) s.id = `${s.id}_${out.length}`;
      seen.add(s.id);
      out.push(s);
    }
    return out;
  }

  function sanitizeBuilding(type, raw, key) {
    if (!C.BUILDINGS[type]) return null;
    if (!raw || typeof raw !== 'object') return null;
    const def = C.BUILDINGS[type];
    const level = int(raw.level, 1, 1, C.BUILDING_MAX_LEVEL);
    const cap = C.factoryCapacity(level);
    const validOutputs = new Set(def.recipes.map((r) => C.RECIPES[r].output));
    const outputs = [];
    if (Array.isArray(raw.output)) {
      for (const p of raw.output) {
        if (outputs.length >= cap) break;
        if (validOutputs.has(p)) outputs.push(p);
      }
    }
    const jobs = [];
    if (Array.isArray(raw.jobs)) {
      for (const j of raw.jobs) {
        if (jobs.length + outputs.length >= cap) break;
        if (!j || !C.RECIPES[j.recipe] || C.RECIPES[j.recipe].building !== type) continue;
        const total = Math.max(0.5, num(j.total, C.RECIPES[j.recipe].time, 0.5, 120));
        jobs.push({ recipe: j.recipe, output: C.RECIPES[j.recipe].output, total, remaining: num(j.remaining, total, 0, 120) });
      }
    }
    return { type, level, jobs, output: outputs, anim: num(raw.anim, 0, 0, 1000) };
  }

  function sanitizeBuildings(raw) {
    const out = {};
    if (!raw || typeof raw !== 'object') return out;
    C.BUILDING_ORDER.forEach((type) => {
      if (!raw[type]) return;
      const b = sanitizeBuilding(type, raw[type], type);
      if (b) out[type] = b;
    });
    return out;
  }

  function sanitizePlots(raw) {
    const plots = createPlots();
    if (!Array.isArray(raw)) return plots;
    for (let i = 0; i < plots.length; i++) {
      const r = raw[i];
      if (!r || typeof r !== 'object') continue;
      const kind = Ly.PLOTS.kinds[i];
      if (!['empty', 'growing', 'ready'].includes(r.state)) continue;
      let progress = r.state === 'ready' ? 1 : r.state === 'empty' ? 0 : num(r.progress, 0, 0, 1);
      const state = r.state === 'empty' ? 'empty' : progress >= 1 ? 'ready' : 'growing';
      plots[i] = { kind, progress: state === 'empty' ? 0 : state === 'ready' ? 1 : progress, state, waterCd: num(r.waterCd, 0, 0, 30) };
    }
    return plots;
  }

  function sanitizeUpgrades(raw) {
    const up = {};
    C.UPGRADE_ORDER.forEach((k) => {
      up[k] = int(raw && raw[k], 0, 0, C.UPGRADES[k].max);
    });
    return up;
  }

  function sanitizeTruck(raw, inventory) {
    const truck = { status: 'idle', cargo: [], loadQueue: [], timer: 0, total: 0, loadTimer: 0 };
    if (!raw || typeof raw !== 'object') return truck;
    const status = ['idle', 'outbound', 'returning'].includes(raw.status) ? raw.status : 'idle';
    const cargo = Array.isArray(raw.cargo) ? raw.cargo.filter((p) => typeof p === 'string' && C.PRODUCTS[p]).slice(0, 40) : [];
    const queue = Array.isArray(raw.loadQueue) ? raw.loadQueue.filter((p) => typeof p === 'string' && C.PRODUCTS[p]).slice(0, 60) : [];
    if (status === 'idle') {
      truck.cargo = cargo;
      truck.loadQueue = queue;
      return truck;
    }
    // Travel states cannot be queued in an invalid way.
    if (status === 'outbound' && cargo.length > 0) {
      truck.status = 'outbound';
      truck.cargo = cargo;
      truck.timer = num(raw.timer, 1, 0, 120);
      truck.total = Math.max(truck.timer, num(raw.total, truck.timer, 0, 120));
      truck.loadQueue = [];
    } else if (status === 'returning') {
      truck.status = 'returning';
      truck.cargo = [];
      truck.timer = num(raw.timer, 1, 0, 120);
      truck.total = Math.max(truck.timer, num(raw.total, truck.timer, 0, 120));
    }
    return truck;
  }

  function sanitizeCageBears(raw, capacity) {
    const out = [];
    if (!Array.isArray(raw)) return out;
    for (const b of raw) {
      if (out.length >= capacity) break;
      if (!b || typeof b !== 'object') continue;
      out.push({
        id: typeof b.id === 'string' && b.id ? b.id : `b${Math.floor(Math.random() * 1e8)}`,
        reward: int(b.reward, C.BEAR_SELL_PRICE, 10, 10000),
        variant: int(b.variant, 0, 0, 3),
        at: num(b.at, Date.now(), 0, Date.now() + 1e9),
      });
    }
    return out;
  }

  function sanitizeFarm(raw) {
    const base = createFarm();
    if (!raw || typeof raw !== 'object') return base;
    const upgrades = sanitizeUpgrades(raw.upgrades);
    const inventory = sanitizeInventory(raw.inventory);
    // Never allow corrupted data to exceed storage capacity.
    let cap = C.storageCapacity(upgrades.storage);
    let used = Object.values(inventory).reduce((a, b) => a + b, 0);
    if (used > cap) {
      for (const k of Object.keys(inventory)) {
        if (used <= cap) break;
        const cut = Math.min(inventory[k], used - cap);
        inventory[k] -= cut;
        used -= cut;
        if (inventory[k] <= 0) delete inventory[k];
      }
    }
    const farm = {
      animals: sanitizeAnimals(raw.animals),
      buildings: sanitizeBuildings(raw.buildings),
      inventory,
      plots: sanitizePlots(raw.plots),
      upgrades,
      truck: sanitizeTruck(raw.truck, inventory),
      cageBears: sanitizeCageBears(raw.cageBears, C.cageCapacity(upgrades.cages)),
      nextId: Math.max(1, int(raw.nextId, 1, 1, 1e9)),
    };
    // Animals marked as carried must reference a live bear in the runtime later; drop stale flags.
    farm.animals.forEach((a) => { if (a.state === 'carried') { a.state = 'hungry'; a.timer = 1; a.carriedBy = null; } });
    // Recompute nextId above any loaded numeric IDs to avoid duplicates.
    let highest = 0;
    const scan = (id) => { const m = /^[ab](\d+)$/.exec(id || ''); if (m) highest = Math.max(highest, Number(m[1])); };
    farm.animals.forEach((a) => scan(a.id));
    farm.cageBears.forEach((b) => scan(b.id));
    farm.nextId = Math.max(farm.nextId, highest + 1);
    return farm;
  }

  const BEAR_STATES = ['roam', 'chase', 'carrying'];

  function sanitizeRuntime(raw, levelId) {
    const lvl = HF.Levels.getLevel(levelId);
    if (!lvl || !raw || typeof raw !== 'object' || raw.finished) return null;
    const timeLimit = num(raw.timeLimit, lvl.time, 30, 3600);
    const progress = raw.progress && typeof raw.progress === 'object' ? raw.progress : {};
    const mapNums = (m, max) => {
      const out = {};
      if (m && typeof m === 'object') Object.keys(m).forEach((k) => { if (C.PRODUCTS[k] || k === 'grass' || k === 'grain') { const v = int(m[k], 0, 0, 100000); if (v > 0) out[k] = v; } });
      return out;
    };
    const ground = [];
    if (Array.isArray(raw.groundProducts)) {
      for (const p of raw.groundProducts) {
        if (ground.length >= C.MAX_GROUND_PRODUCTS + 6) break;
        if (!p || !C.PRODUCTS[p.product]) continue;
        ground.push({
          id: typeof p.id === 'string' ? p.id : `gp${ground.length}`,
          product: p.product,
          x: num(p.x, 800, 60, 1560),
          y: num(p.y, 500, 330, 730),
          born: num(p.born, 0, 0, 1e9),
          phase: num(p.phase, Math.random() * 6.28, 0, 100),
        });
      }
    }
    const bears = [];
    if (Array.isArray(raw.bears)) {
      for (const b of raw.bears) {
        if (bears.length >= 8 || !b || typeof b !== 'object') continue;
        bears.push({
          id: typeof b.id === 'string' ? b.id : `bear${bears.length}`,
          x: num(b.x, 1200, 20, 1660),
          y: num(b.y, 520, 300, 760),
          dir: b.dir === -1 ? -1 : 1,
          state: BEAR_STATES.includes(b.state) ? b.state : 'roam',
          variant: int(b.variant, 0, 0, 3),
          speed: num(b.speed, 56, 20, 120),
          targetAnimalId: typeof b.targetAnimalId === 'string' ? b.targetAnimalId : null,
          carryAnimalId: typeof b.carryAnimalId === 'string' ? b.carryAnimalId : null,
          targetX: num(b.targetX, 1100, 400, 1600),
          targetY: num(b.targetY, 520, 340, 720),
          moveTimer: num(b.moveTimer, 2, 0, 60),
          phase: num(b.phase, 0, 0, 1000),
          grabTimer: num(b.grabTimer, 0, 0, 10),
          exitSide: b.exitSide === 'left' ? 'left' : 'right',
        });
      }
    }
    const bearSpawn = raw.bearSpawn && typeof raw.bearSpawn === 'object'
      ? { timer: num(raw.bearSpawn.timer, lvl.bears.first || 0, 0, 3600), spawned: int(raw.bearSpawn.spawned, 0, 0, lvl.bears.count) }
      : { timer: lvl.bears.count ? lvl.bears.first : 0, spawned: 0 };
    const objectiveDone = Array.isArray(raw.objectiveDone) ? raw.objectiveDone.map(Boolean).slice(0, lvl.objectives.length) : [];
    while (objectiveDone.length < lvl.objectives.length) objectiveDone.push(false);
    return {
      id: lvl.id,
      timeLimit,
      timeLeft: num(raw.timeLeft, lvl.time, 0.1, timeLimit),
      elapsed: num(raw.elapsed, 0, 0, 1e6),
      progress: {
        collected: mapNums(progress.collected),
        collectedAny: int(progress.collectedAny, 0, 0, 100000),
        produced: mapNums(progress.produced),
        producedAny: int(progress.producedAny, 0, 0, 100000),
        delivered: mapNums(progress.delivered),
        deliveredAny: int(progress.deliveredAny, 0, 0, 100000),
        earned: int(progress.earned, 0, 0, 100000000),
        captures: int(progress.captures, 0, 0, 10000),
        soldBears: int(progress.soldBears, 0, 0, 10000),
        harvest: { grass: int(progress.harvest && progress.harvest.grass, 0, 0, 100000), grain: int(progress.harvest && progress.harvest.grain, 0, 0, 100000) },
        upgrades: int(progress.upgrades, 0, 0, 10000),
      },
      stats: {
        collected: int(raw.stats && raw.stats.collected, 0, 0, 100000),
        harvested: int(raw.stats && raw.stats.harvested, 0, 0, 100000),
        produced: int(raw.stats && raw.stats.produced, 0, 0, 100000),
        bearsCaptured: int(raw.stats && raw.stats.bearsCaptured, 0, 0, 10000),
        bearsLost: int(raw.stats && raw.stats.bearsLost, 0, 0, 10000),
      },
      bears,
      bearSpawn,
      groundProducts: ground,
      objectiveDone,
      finished: false,
    };
  }

  function sanitizeProfile(raw) {
    if (!raw || typeof raw !== 'object') return null;
    // Version check: refuse unknown future formats, accept missing/older v2/v3 best effort.
    if (raw.v !== undefined && (typeof raw.v !== 'number' || raw.v > VERSION)) return null;
    const settings = sanitizeSettings(raw.settings);
    const farm = sanitizeFarm(raw.farm);
    const p = {
      v: VERSION,
      createdAt: num(raw.createdAt, Date.now(), 0, Date.now() + 1e9),
      updatedAt: num(raw.updatedAt, Date.now(), 0, Date.now() + 1e9),
      wallet: int(raw.wallet, 0, 0, 1e9),
      currentLevel: 1,
      completed: {},
      grantedLevels: {},
      settings,
      stats: {
        totalEarned: int(raw.stats && raw.stats.totalEarned, 0, 0, 1e10),
        totalDelivered: int(raw.stats && raw.stats.totalDelivered, 0, 0, 1e10),
        bearsCaptured: int(raw.stats && raw.stats.bearsCaptured, 0, 0, 1e10),
        playSeconds: int(raw.stats && raw.stats.playSeconds, 0, 0, 1e10),
        levelsWon: int(raw.stats && raw.stats.levelsWon, 0, 0, 1000),
        animalsBought: int(raw.stats && raw.stats.animalsBought, 0, 0, 1e6),
      },
      farm,
      activeLevelId: null,
      activeLevel: null,
    };
    if (raw.completed && typeof raw.completed === 'object') {
      for (const k of Object.keys(raw.completed)) {
        const id = Number(k);
        if (!Number.isInteger(id) || id < 1 || id > 60) continue;
        const rec = raw.completed[k];
        if (!rec || typeof rec !== 'object') continue;
        p.completed[id] = { stars: int(rec.stars, 1, 1, 3), bestTime: num(rec.bestTime, 9999, 0, 100000) };
      }
    }
    if (raw.grantedLevels && typeof raw.grantedLevels === 'object') {
      for (const k of Object.keys(raw.grantedLevels)) {
        const id = Number(k);
        if (Number.isInteger(id) && id >= 1 && id <= 60 && raw.grantedLevels[k]) p.grantedLevels[id] = true;
      }
    }
    let highestDone = 0;
    Object.keys(p.completed).forEach((k) => { highestDone = Math.max(highestDone, Number(k)); });
    const computedNext = Math.min(60, highestDone + 1);
    p.currentLevel = Math.max(computedNext, int(raw.currentLevel, 1, 1, 60));
    // Completed levels must have been granted (defensive).
    Object.keys(p.completed).forEach((k) => { p.grantedLevels[Number(k)] = true; });
    const activeId = int(raw.activeLevelId, 0, 0, 60);
    if (activeId >= 1 && raw.activeLevel) {
      const isUnlocked = activeId === 1 || !!p.completed[activeId - 1] || activeId <= p.currentLevel;
      const rt = sanitizeRuntime(raw.activeLevel, activeId);
      if (rt && isUnlocked) {
        p.activeLevelId = activeId;
        p.activeLevel = rt;
        // A bear that claims to carry an animal must actually exist; otherwise release captured animals.
        const liveBearIds = new Set(rt.bears.filter((b) => b.carryAnimalId).map((b) => b.id));
        farm.animals.forEach((a) => {
          if (a.state === 'carried' || a.carriedBy) {
            if (!a.carriedBy || !liveBearIds.has(a.carriedBy)) {
              a.carriedBy = null; a.state = 'hungry'; a.timer = 1;
            }
          } else if (a.state === 'idle') {
            a.state = 'hungry'; a.timer = 1;
          }
        });
        rt.bears.forEach((b) => {
          if (b.carryAnimalId) {
            const a = farm.animals.find((x) => x.id === b.carryAnimalId);
            if (!a) { b.carryAnimalId = null; b.state = 'roam'; }
            else { a.carriedBy = b.id; a.state = 'carried'; b.state = 'carrying'; }
          } else if (b.state === 'carrying') {
            b.state = 'roam';
          }
          if (b.state === 'chase' && b.targetAnimalId) {
            if (!farm.animals.some((x) => x.id === b.targetAnimalId)) { b.state = 'roam'; b.targetAnimalId = null; }
          }
        });
      }
    }
    return p;
  }

  /** Strip non-persistent / finished runtime data before serialization. */
  function serialize(profile) {
    profile.updatedAt = Date.now();
    const copy = Object.assign({}, profile);
    if (!copy.activeLevelId || !copy.activeLevel || copy.activeLevel.finished) {
      copy.activeLevelId = null;
      copy.activeLevel = null;
    } else {
      const rt = copy.activeLevel;
      copy.activeLevel = {
        id: rt.id, timeLimit: rt.timeLimit, timeLeft: rt.timeLeft, elapsed: rt.elapsed,
        progress: rt.progress, stats: rt.stats, bears: rt.bears, bearSpawn: rt.bearSpawn,
        groundProducts: rt.groundProducts, objectiveDone: rt.objectiveDone, finished: false,
      };
    }
    return copy;
  }

  function newRuntime(level) {
    return {
      id: level.id,
      timeLimit: level.time,
      timeLeft: level.time,
      elapsed: 0,
      progress: {
        collected: {}, collectedAny: 0, produced: {}, producedAny: 0, delivered: {}, deliveredAny: 0,
        earned: 0, captures: 0, soldBears: 0, harvest: { grass: 0, grain: 0 }, upgrades: 0,
      },
      stats: { collected: 0, harvested: 0, produced: 0, bearsCaptured: 0, bearsLost: 0 },
      bears: [],
      bearSpawn: { timer: level.bears.count ? level.bears.first : 0, spawned: 0 },
      groundProducts: [],
      objectiveDone: level.objectives.map(() => false),
      finished: false,
    };
  }

  HF.State = {
    VERSION, SAVE_KEY, BACKUP_KEY, DEFAULT_SETTINGS,
    createProfile, createFarm, createPlots, newRuntime, makeAnimal, makeBuilding, nextId,
    sanitizeProfile, sanitizeSettings, sanitizeInventory, serialize,
  };
})();
