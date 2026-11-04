// Core simulation and game rules for Farm Frenzy 2.
import {
  ANIMALS, PRODUCTS, PRODUCT_ORDER, RECIPES, UPGRADES, FEED_PRICE, FEED_BAG,
  STAR_TIME_RATIO, levelById, nextLevelId,
} from './data.js';

const clamp = (v, min, max) => Math.max(min, Math.min(max, v));
const rand = (min, max) => min + Math.random() * (max - min);
const TAU = Math.PI * 2;

const TUTORIAL_INDEX = { pump: 0, water: 1, harvest: 2, collect: 3, sale: 4 };

export const mechanics = {
  createState(level) {
    const marketMult = {};
    const marketTrend = {};
    PRODUCT_ORDER.forEach((key) => {
      marketMult[key] = rand(0.9, 1.1);
      marketTrend[key] = 0;
    });
    const state = {
      level,
      coins: level.startCoins,
      feed: level.startFeed,
      feedCap: level.feedCap,
      water: Math.min(3, level.waterCap),
      waterCap: level.waterCap,
      capacity: level.capacity,
      inv: Object.fromEntries(PRODUCT_ORDER.map((key) => [key, 0])),
      shipped: Object.fromEntries(PRODUCT_ORDER.map((key) => [key, 0])),
      totalEarned: 0,
      animals: { chicken: [], cow: [], sheep: [] },
      patches: [
        { state: 'dry', progress: 0 },
        { state: 'dry', progress: 0 },
        { state: 'dry', progress: 0 },
      ],
      animalsLost: 0,
      bearsScared: 0,
      bears: [],
      bearQueue: [...(level.bearTimes || [])],
      dogOwned: false,
      dog: null,
      upgrades: { well: 0, silo: 0, warehouse: 0, dog: 0 },
      workshop: { job: null, done: null },
      marketMult,
      marketTrend,
      marketTimer: 18,
      marketRefresh: 18,
      particles: [],
      elapsed: 0,
      timeLeft: level.time,
      wellCooldown: 0,
      wellAnim: 0,
      tutorialStep: 0,
      tutorialDismissed: false,
      tutorialHideAt: null,
      tipUntil: level.tutorial ? null : 8,
      feedWarnTimer: 0,
      lastReadySound: -10,
      finished: false,
      goalsDone: false,
    };
    Object.entries(level.startAnimals).forEach(([type, count]) => {
      for (let i = 0; i < count; i += 1) this.createAnimal(type, state, true);
    });
    return state;
  },

  createAnimal(type, targetState = this.state, free = false) {
    const state = targetState;
    if (!state) return null;
    const level = state.level;
    const max = level.maxAnimals[type] || 0;
    if (!free && state.animals[type].length >= max) return null;
    const def = ANIMALS[type];
    const animal = {
      id: this.animalSeq++,
      type,
      ox: rand(-0.08, 0.55),
      oy: rand(0.15, 0.68),
      tx: rand(-0.1, 0.6),
      ty: rand(0.2, 0.65),
      seed: rand(0, 100),
      state: 'idle',
      progress: 0,
      duration: def.duration,
      startDelay: rand(0.35, 1.1),
      wanderTimer: rand(0.5, 2.2),
      petTimer: 0,
    };
    state.animals[type].push(animal);
    return animal;
  },

  startLevel(id) {
    const level = levelById(id);
    if (!level) return;
    this.closeDrawer();
    this.closeModal(true);
    this.animalSeq = 1;
    this.level = level;
    this.state = this.createState(level);
    this.screen = 'playing';
    this.paused = false;
    this.finished = false;
    this.activeDrawer = null;
    this.modalOpen = false;
    this.pointer = null;
    this.renderer.preview = false;
    this.renderer.setPointer(null);
    this.save.lastLevel = level.id;
    this.persistSave();
    this.enterLevelUI(level);
    this.renderGoals();
    this.updateHUD(true);
    this.updateTutorialUI();
    this.audio.ensure();
    this.audio.setMuted(this.save.muted);
    if (!this.save.muted) this.audio.startMusic();
    this.flash(false);
    this.toast(`${level.name} · ${level.place}`, 'gold', 'i-star');
    if (level.tutorial) {
      setTimeout(() => {
        if (this.level?.tutorial && this.state?.tutorialStep === 0) this.updateTutorialUI();
      }, 900);
    }
  },

  restartLevel() {
    if (!this.level) return;
    this.startLevel(this.level.id);
  },

  update(dt) {
    const s = this.state;
    if (!s || this.screen !== 'playing' || this.isGameplayPaused()) return;
    s.elapsed += dt;
    s.feedWarnTimer = Math.max(0, s.feedWarnTimer - dt);
    s.wellCooldown = Math.max(0, s.wellCooldown - dt);
    s.wellAnim = Math.max(0, s.wellAnim - dt);
    s.marketTimer -= dt;
    if (s.marketTimer <= 0) this.tickMarket();

    if (Number.isFinite(s.timeLeft)) {
      s.timeLeft = Math.max(0, s.timeLeft - dt);
      if (s.timeLeft <= 0) {
        this.failLevel();
        return;
      }
    }

    this.updatePatches(dt);
    this.updateAnimals(dt);
    this.updateWorkshop(dt);
    this.updateBears(dt);
    this.updateDog(dt);
    this.updateParticles(dt);
    this.updateTutorialTimer();

    this.goalTimer = (this.goalTimer || 0) - dt;
    if (this.goalTimer <= 0) {
      this.goalTimer = 0.5;
      this.checkGoals();
    }
    this.uiTimer = (this.uiTimer || 0) - dt;
    if (this.uiTimer <= 0) {
      this.uiTimer = 0.12;
      this.updateHUD();
      this.updateGoals();
      this.updateTutorialUI();
    }
  },

  updatePatches(dt) {
    const s = this.state;
    s.patches.forEach((patch, index) => {
      if (patch.state !== 'growing') return;
      patch.progress = Math.min(1, patch.progress + dt / 5.5);
      if (patch.progress >= 1) {
        patch.state = 'ready';
        const p = this.renderer.patchPos(index);
        this.burst(p.x / this.renderer.w, p.y / this.renderer.h, {
          type: 'spark', count: 5, color: '#e6f497', speed: 0.035, size: 3.5,
        });
      }
    });
  },

  updateAnimals(dt) {
    const s = this.state;
    const types = ['chicken', 'cow', 'sheep'];
    types.forEach((type) => {
      s.animals[type].forEach((animal) => {
        const def = ANIMALS[type];
        animal.petTimer = Math.max(0, animal.petTimer - dt);
        if (animal.state === 'producing') {
          animal.progress += dt;
          if (animal.progress >= def.duration) {
            animal.progress = def.duration;
            animal.state = 'ready';
            const pos = this.animalScreenNorm(animal);
            this.burst(pos.x, pos.y, { type: 'spark', count: 4, color: '#ffe98a', speed: 0.025, size: 3 });
            if (s.elapsed - s.lastReadySound > 2.5) {
              s.lastReadySound = s.elapsed;
              this.audio.play('ready');
            }
          }
        } else if (animal.state === 'idle' || animal.state === 'hungry') {
          animal.startDelay -= dt;
          if (animal.startDelay <= 0) this.startProduction(animal);
        }
        // gentle wandering around the paddock
        animal.wanderTimer -= dt;
        if (animal.wanderTimer <= 0) {
          animal.wanderTimer = rand(1.7, 4.2);
          animal.tx = rand(-0.05, 0.62);
          animal.ty = rand(0.12, 0.72);
        }
        const dx = animal.tx - animal.ox;
        const dy = animal.ty - animal.oy;
        const dist = Math.hypot(dx, dy);
        if (dist > 0.015) {
          const speed = (animal.state === 'ready' ? 0.035 : 0.06) * (animal.type === 'cow' ? 0.72 : 1);
          const step = Math.min(dist, speed * dt);
          animal.ox += (dx / dist) * step;
          animal.oy += (dy / dist) * step;
        }
      });
    });
  },

  startProduction(animal) {
    const s = this.state;
    const def = ANIMALS[animal.type];
    if (s.feed < def.feed) {
      animal.state = 'hungry';
      animal.startDelay = 1.2;
      this.warnHungry();
      return;
    }
    s.feed -= def.feed;
    animal.state = 'producing';
    animal.progress = 0;
    animal.startDelay = 0;
    this.updateHUD();
  },

  warnHungry() {
    const s = this.state;
    if (s.feedWarnTimer > 0) return;
    s.feedWarnTimer = 12;
    this.toast('Your animals are hungry! Harvest feed or buy a bag.', 'warn', 'i-feed');
  },

  animalById(id) {
    if (!this.state) return null;
    for (const type of ['chicken', 'cow', 'sheep']) {
      const found = this.state.animals[type].find((a) => a.id === id);
      if (found) return found;
    }
    return null;
  },

  collectAnimal(id) {
    const s = this.state;
    const animal = this.animalById(id);
    if (!animal) return;
    const def = ANIMALS[animal.type];
    const pos = this.animalScreenNorm(animal);
    if (animal.state !== 'ready') {
      if (animal.state === 'hungry') {
        this.toast('This animal needs feed. Pump water and grow some!', 'warn', 'i-feed');
        this.audio.play('error');
      } else if (animal.petTimer <= 0) {
        animal.petTimer = 1.2;
        this.burst(pos.x, pos.y - 0.04, { type: 'heart', count: 2, color: '#e57070', speed: 0.03, size: 4 });
        this.audio.play('pop');
      }
      return;
    }
    if (this.invTotal() + def.yield > s.capacity) {
      this.toast('Warehouse is full! Sell something at the Market.', 'bad', 'i-crate');
      this.audio.play('error');
      return;
    }
    s.inv[def.product] += def.yield;
    animal.state = 'idle';
    animal.startDelay = 0.35;
    this.floatText(pos.x, pos.y - 0.08, `+${def.yield} ${PRODUCTS[def.product].name.toLowerCase()}`, '#fff5c1', 12);
    this.burst(pos.x, pos.y - 0.02, { type: 'spark', count: 5, color: '#ffe27a', speed: 0.035, size: 3.5 });
    this.audio.play('collect');
    this.advanceTutorial('collect');
    this.updateHUD();
    this.updateGoals();
  },

  pumpWell() {
    const s = this.state;
    if (!s || s.wellCooldown > 0) return;
    if (s.water >= s.waterCap) {
      this.toast('The well tank is already full.', 'warn', 'i-water');
      this.audio.play('error');
      return;
    }
    s.water = Math.min(s.waterCap, s.water + 2);
    s.wellCooldown = 0.32;
    s.wellAnim = 0.55;
    this.audio.play('pump');
    this.audio.play('water');
    const well = this.renderer.px(this.renderer.layout.well);
    this.burst(well.x / this.renderer.w, (well.y - 20) / this.renderer.h, {
      type: 'water', count: 7, color: 'rgba(113,204,232,.9)', speed: 0.06, size: 3.3,
    });
    this.advanceTutorial('pump');
    this.updateHUD();
  },

  usePatch(index) {
    const s = this.state;
    const patch = s.patches[index];
    if (!patch) return;
    const p = this.renderer.patchPos(index);
    const nx = p.x / this.renderer.w;
    const ny = p.y / this.renderer.h;
    if (patch.state === 'dry') {
      if (s.water <= 0) {
        this.toast('No water in the tank. Pump the well first!', 'warn', 'i-water');
        this.audio.play('error');
        return;
      }
      s.water -= 1;
      patch.state = 'growing';
      patch.progress = 0;
      this.audio.play('water');
      this.burst(nx, ny, { type: 'water', count: 8, color: 'rgba(113,204,232,.9)', speed: 0.05, size: 3 });
      this.advanceTutorial('water');
      this.updateHUD();
      return;
    }
    if (patch.state === 'growing') {
      const remaining = Math.ceil((1 - patch.progress) * 5.5);
      this.toast(`The feed is sprouting — ${remaining}s to go.`, '', 'i-feed');
      return;
    }
    if (patch.state === 'ready') {
      if (s.feed + 3 > s.feedCap) {
        this.toast('Feed silo is full. Feed the animals first!', 'warn', 'i-crate');
        this.audio.play('error');
        return;
      }
      s.feed += 3;
      patch.state = 'dry';
      patch.progress = 0;
      this.audio.play('harvest');
      this.burst(nx, ny, { type: 'leaf', count: 9, color: '#7cbc4a', speed: 0.05, size: 3.5 });
      this.floatText(nx, ny - 0.05, '+3 feed', '#e9ffc4', 12);
      this.advanceTutorial('harvest');
      this.updateHUD();
    }
  },

  buyAnimal(type) {
    const s = this.state;
    const def = ANIMALS[type];
    const max = s.level.maxAnimals[type] || 0;
    const have = s.animals[type].length;
    if (max <= 0) {
      this.toast(`${def.name}s unlock in level ${def.unlock}.`, 'warn', 'i-shop');
      return;
    }
    if (have >= max) {
      this.toast(`Your ${def.plural.toLowerCase()} pen is full.`, 'warn', 'i-shop');
      return;
    }
    if (s.coins < def.price) {
      this.toast('Not enough coins yet. Sell some goods!', 'bad', 'i-coin');
      this.audio.play('error');
      return;
    }
    s.coins -= def.price;
    this.createAnimal(type);
    this.audio.play('upgrade');
    const zone = this.renderer.layout.zones[type];
    this.burst(zone.x, zone.y, { type: 'heart', count: 5, color: '#ef8c8c', speed: 0.04, size: 4 });
    this.toast(`${def.name} joined the farm!`, 'good', 'i-star');
    this.updateHUD();
    this.renderShop();
  },

  buyUpgrade(key) {
    const s = this.state;
    const def = UPGRADES[key];
    if (!def) return;
    const owned = s.upgrades[key] || 0;
    if (owned >= def.max) return;
    if (key === 'dog' && s.level.id < 2 && !s.level.freeplay) {
      this.toast('Guard dogs unlock in level 2.', 'warn', 'i-dog');
      return;
    }
    if (s.coins < def.price) {
      this.toast('Not enough coins for that upgrade.', 'bad', 'i-coin');
      this.audio.play('error');
      return;
    }
    s.coins -= def.price;
    s.upgrades[key] = owned + 1;
    if (key === 'well') {
      s.waterCap += def.amount;
      s.water = Math.min(s.waterCap, s.water + 1);
    } else if (key === 'silo') {
      s.feedCap += def.amount;
    } else if (key === 'warehouse') {
      s.capacity += def.amount;
    } else if (key === 'dog') {
      s.dogOwned = true;
      const home = this.renderer.layout.doghouse;
      s.dog = { x: home.x, y: home.y, cooldown: 0 };
      setTimeout(() => this.audio.play('bark'), 220);
    }
    this.audio.play('upgrade');
    this.toast(`${def.name} purchased!`, 'good', key === 'dog' ? 'i-dog' : def.icon);
    this.updateHUD();
    this.renderShop();
  },

  buyFeed() {
    const s = this.state;
    if (s.coins < FEED_PRICE) {
      this.toast('Not enough coins for feed.', 'bad', 'i-coin');
      this.audio.play('error');
      return;
    }
    if (s.feed + FEED_BAG > s.feedCap) {
      this.toast('The feed silo is nearly full.', 'warn', 'i-feed');
      return;
    }
    s.coins -= FEED_PRICE;
    s.feed += FEED_BAG;
    this.audio.play('feed');
    this.toast(`+${FEED_BAG} feed delivered to the silo.`, 'good', 'i-feed');
    this.updateHUD();
    this.renderShop();
  },

  craftRecipe(key) {
    const s = this.state;
    const recipe = RECIPES.find((r) => r.key === key);
    if (!recipe) return;
    if (s.workshop.job) {
      this.toast('The kitchen is already busy.', 'warn', 'i-kitchen');
      return;
    }
    if (s.workshop.done) {
      this.toast('Collect your finished dish first!', 'warn', 'i-kitchen');
      return;
    }
    const missing = Object.entries(recipe.inputs).filter(([item, amount]) => s.inv[item] < amount);
    if (missing.length) {
      this.toast(`You need ${Object.entries(recipe.inputs).map(([item, n]) => `${n} ${PRODUCTS[item].name.toLowerCase()}`).join(' + ')}.`, 'warn', 'i-kitchen');
      this.audio.play('error');
      return;
    }
    Object.entries(recipe.inputs).forEach(([item, amount]) => { s.inv[item] -= amount; });
    s.workshop.job = {
      key: recipe.key,
      name: recipe.name,
      output: recipe.output,
      progress: 0,
      duration: recipe.duration,
    };
    this.audio.play('craft');
    this.updateHUD();
    this.closeDrawer();
    this.toast(`The kitchen is making ${recipe.name.toLowerCase()}…`, '', 'i-kitchen');
  },

  updateWorkshop(dt) {
    const s = this.state;
    const job = s.workshop.job;
    if (!job) return;
    job.progress += dt;
    if (job.progress >= job.duration) {
      s.workshop.job = null;
      s.workshop.done = job.output;
      this.audio.play('ready');
      this.toast(`${PRODUCTS[job.output].name} is ready at the kitchen!`, 'good', 'i-kitchen');
      const p = this.renderer.px(this.renderer.layout.workshop);
      this.burst(p.x / this.renderer.w, (p.y - 40) / this.renderer.h, {
        type: 'spark', count: 8, color: '#ffe27a', speed: 0.045, size: 3.5,
      });
      this.updateHUD();
    }
  },

  collectWorkshop() {
    const s = this.state;
    if (!s.workshop.done) {
      this.openDrawer('kitchen-panel');
      return;
    }
    if (this.invTotal() >= s.capacity) {
      this.toast('Warehouse full — sell something before collecting.', 'bad', 'i-crate');
      this.audio.play('error');
      return;
    }
    const item = s.workshop.done;
    s.inv[item] += 1;
    s.workshop.done = null;
    const p = this.renderer.px(this.renderer.layout.workshop);
    this.floatText(p.x / this.renderer.w, p.y / this.renderer.h, `+1 ${PRODUCTS[item].name.toLowerCase()}`, '#fff2ba', 12);
    this.audio.play('collect');
    this.toast(`${PRODUCTS[item].name} collected.`, 'good', PRODUCTS[item].icon);
    this.updateHUD();
    this.updateGoals();
    if (this.activeDrawer === 'kitchen-panel') this.renderKitchen();
  },

  tickMarket() {
    const s = this.state;
    s.marketTimer = s.marketRefresh;
    PRODUCT_ORDER.forEach((key) => {
      const old = s.marketMult[key];
      const next = rand(0.84, 1.2);
      s.marketMult[key] = next;
      s.marketTrend[key] = next > old + 0.005 ? 1 : next < old - 0.005 ? -1 : 0;
    });
    if (this.activeDrawer === 'market-panel') this.renderMarket();
  },

  priceOf(item) {
    return Math.max(1, Math.round(PRODUCTS[item].base * (this.state?.marketMult[item] ?? 1)));
  },

  invTotal() {
    if (!this.state) return 0;
    return PRODUCT_ORDER.reduce((sum, key) => sum + this.state.inv[key], 0);
  },

  sellItem(item) {
    const s = this.state;
    const qty = s.inv[item];
    if (!qty) return;
    const revenue = this.priceOf(item) * qty;
    s.inv[item] = 0;
    s.shipped[item] += qty;
    s.coins += revenue;
    s.totalEarned += revenue;
    const market = this.renderer.px(this.renderer.layout.market);
    this.floatText(market.x / this.renderer.w, (market.y - 55) / this.renderer.h, `+${revenue} coins`, '#fff0a3', 14);
    this.burst(market.x / this.renderer.w, (market.y - 20) / this.renderer.h, {
      type: 'coin', count: 7, speed: 0.06, size: 13,
    });
    this.audio.play('sale');
    this.advanceTutorial('sale');
    this.updateHUD(true);
    this.updateGoals();
    if (this.activeDrawer === 'market-panel') this.renderMarket();
    this.checkGoals();
  },

  sellAll() {
    const s = this.state;
    const totalQty = this.invTotal();
    if (!totalQty) {
      this.toast('Nothing to sell yet. Collect some goods!', '', 'i-crate');
      return;
    }
    let revenue = 0;
    PRODUCT_ORDER.forEach((item) => {
      const qty = s.inv[item];
      if (!qty) return;
      revenue += this.priceOf(item) * qty;
      s.shipped[item] += qty;
      s.inv[item] = 0;
    });
    s.coins += revenue;
    s.totalEarned += revenue;
    const market = this.renderer.px(this.renderer.layout.market);
    this.floatText(market.x / this.renderer.w, (market.y - 55) / this.renderer.h, `+${revenue} coins`, '#fff0a3', 15);
    this.burst(market.x / this.renderer.w, (market.y - 20) / this.renderer.h, {
      type: 'coin', count: 13, speed: 0.07, size: 14,
    });
    this.audio.play('sale');
    this.advanceTutorial('sale');
    this.toast(`Sold ${totalQty} goods for ${revenue} coins.`, 'good', 'i-coin');
    this.updateHUD(true);
    this.updateGoals();
    if (this.activeDrawer === 'market-panel') this.renderMarket();
    this.checkGoals();
  },

  goalProgress(goal) {
    const s = this.state;
    if (!s) return { current: 0, target: 1, done: false };
    if (goal.type === 'ship') {
      const current = s.shipped[goal.item] || 0;
      return { current, target: goal.count, done: current >= goal.count };
    }
    if (goal.type === 'revenue') {
      return { current: s.totalEarned, target: goal.amount, done: s.totalEarned >= goal.amount };
    }
    if (goal.type === 'bears') {
      return { current: s.bearsScared, target: goal.count, done: s.bearsScared >= goal.count };
    }
    return { current: 0, target: 1, done: true };
  },

  checkGoals() {
    if (!this.state || this.screen !== 'playing' || this.finished) return;
    if (this.level.freeplay) return;
    const all = this.level.goals.every((goal) => this.goalProgress(goal).done);
    if (all) this.completeLevel();
  },

  evaluateStars() {
    const s = this.state;
    if (!s || this.level.freeplay) return 0;
    let stars = 1;
    if (Number.isFinite(s.timeLeft) && s.timeLeft / this.level.time >= STAR_TIME_RATIO) stars += 1;
    if (s.animalsLost === 0) stars += 1;
    return clamp(stars, 1, 3);
  },

  completeLevel() {
    if (this.finished) return;
    const s = this.state;
    this.finished = true;
    this.screen = 'complete';
    const stars = this.evaluateStars();
    const level = this.level;
    if (level.id > 0) {
      this.save.stars[level.id] = Math.max(this.save.stars[level.id] || 0, stars);
      if (level.id === 4) {
        this.save.freeplay = true;
        this.save.unlocked = 4;
        this.save.lastLevel = 0;
      } else {
        this.save.unlocked = Math.max(this.save.unlocked, level.id + 1);
        this.save.lastLevel = level.id + 1;
      }
      this.persistSave();
    }
    this.closeDrawer();
    this.closeModal(true);
    this.hideBearBanner();
    this.audio.stopAmbient();
    this.audio.play('win');
    this.flash(false);
    this.burst(0.5, 0.42, { type: 'spark', count: 22, color: '#ffe06b', speed: 0.12, size: 5 });
    this.toast('Order complete!', 'gold', 'i-star');
    setTimeout(() => {
      if (this.screen === 'complete') this.showCompleteModal(stars);
    }, 650);
  },

  failLevel() {
    if (!this.state || this.screen !== 'playing') return;
    this.finished = true;
    this.screen = 'failed';
    this.state.timeLeft = 0;
    this.closeDrawer();
    this.hideBearBanner();
    this.audio.stopAmbient();
    this.audio.play('lose');
    this.flash(true);
    setTimeout(() => {
      if (this.screen === 'failed') this.showFailModal();
    }, 600);
  },

  spawnBear() {
    const s = this.state;
    const targets = ['chicken', 'cow', 'sheep'].flatMap((type) => s.animals[type]);
    const target = targets.length ? targets[Math.floor(Math.random() * targets.length)] : null;
    const bear = {
      id: `bear-${Date.now()}-${Math.floor(Math.random() * 999)}`,
      x: 1.06,
      y: rand(0.34, 0.48),
      state: 'enter',
      enterTimer: 1.05,
      hp: 3,
      maxHp: 3,
      seed: rand(0, 50),
      hitFlash: 0,
      targetId: target?.id || null,
    };
    s.bears.push(bear);
    this.audio.play('bear');
    this.flash(true);
    this.showBearBanner();
    this.toast('A bear is after your animals! Tap it three times.', 'bad', 'i-bear');
  },

  updateBears(dt) {
    const s = this.state;
    if (s.bearQueue.length) {
      const activeExists = s.bears.some((b) => b.state === 'active' || b.state === 'enter');
      if (!activeExists && s.elapsed >= s.bearQueue[0]) {
        s.bearQueue.shift();
        this.spawnBear();
      }
    }
    s.bears.forEach((bear) => {
      bear.hitFlash = Math.max(0, bear.hitFlash - dt);
      if (bear.state === 'enter') {
        bear.enterTimer -= dt;
        bear.y += Math.sin(s.elapsed * 7 + bear.seed) * 0.0005;
        if (bear.enterTimer <= 0) bear.state = 'active';
        return;
      }
      if (bear.state === 'flee') {
        bear.x += dt * 0.16;
        bear.y -= dt * 0.01;
        if (bear.x > 1.16) bear.state = 'gone';
        return;
      }
      if (bear.state !== 'active') return;
      let target = bear.targetId ? this.animalById(bear.targetId) : null;
      if (!target) {
        const targets = ['chicken', 'cow', 'sheep'].flatMap((type) => s.animals[type]);
        target = targets.length ? targets[Math.floor(Math.random() * targets.length)] : null;
        bear.targetId = target?.id || null;
      }
      let targetPos;
      if (target) {
        targetPos = this.animalScreenNorm(target);
      } else {
        const market = this.renderer.px(this.renderer.layout.market);
        targetPos = { x: market.x / this.renderer.w, y: (market.y - 25) / this.renderer.h };
      }
      const dx = targetPos.x - bear.x;
      const dy = targetPos.y - bear.y;
      const dist = Math.hypot(dx, dy);
      const speed = 0.068;
      if (dist > 0.028) {
        const step = Math.min(dist, speed * dt);
        bear.x += (dx / dist) * step;
        bear.y += (dy / dist) * step;
      } else {
        this.bearSteal(bear, target);
      }
    });
    // remove bears that have fully departed
    s.bears = s.bears.filter((b) => !(b.state === 'gone' && b.x > 1.2));
    this.updateBearBanner();
  },

  tapBear(id) {
    const bear = this.state?.bears.find((b) => b.id === id);
    if (!bear || (bear.state !== 'active' && bear.state !== 'enter')) return;
    bear.hitFlash = 0.25;
    bear.hp -= 1;
    this.audio.play('bearHit');
    this.burst(bear.x, bear.y - 0.06, {
      type: 'spark', count: 6, color: '#ffd074', speed: 0.06, size: 4,
    });
    this.floatText(bear.x, bear.y - 0.12, bear.hp > 0 ? 'SHOO!' : 'GOT IT!', '#ffe5a1', 13);
    this.flash(true);
    if (bear.hp <= 0) this.scareBear(bear, false);
  },

  scareBear(bear, byDog = false) {
    if (!bear || bear.state === 'flee' || bear.state === 'gone') return;
    bear.state = 'flee';
    this.state.bearsScared += 1;
    this.state.coins += 25;
    const msg = byDog ? 'Biscuit chased the bear away! +25 coins' : 'Bear shooed! +25 coins';
    this.toast(msg, 'good', 'i-bear');
    this.audio.play(byDog ? 'bark' : 'coin');
    const p = this.renderer.px(this.renderer.layout.market);
    this.floatText(clamp(bear.x, 0.2, 0.8), clamp(bear.y - 0.08, 0.2, 0.75), '+25', '#ffe06b', 14);
    this.burst(p.x / this.renderer.w, (p.y - 30) / this.renderer.h, {
      type: 'coin', count: 4, speed: 0.05, size: 13,
    });
    this.updateHUD(true);
    this.updateBearBanner();
    this.checkGoals();
  },

  bearSteal(bear, target) {
    const s = this.state;
    let stolen = false;
    if (target) {
      const list = s.animals[target.type];
      const index = list.findIndex((a) => a.id === target.id);
      if (index >= 0) {
        list.splice(index, 1);
        s.animalsLost += 1;
        stolen = true;
        this.toast(`Oh no! The bear stole a ${ANIMALS[target.type].name.toLowerCase()}.`, 'bad', 'i-bear');
        this.floatText(target.ox ? clamp(this.renderer.layout.zones[target.type].x + target.ox * 0.1, 0.2, 0.8) : 0.6, 0.4, 'STOLEN!', '#ffc2b5', 15);
      }
    }
    if (!stolen) {
      const loss = Math.min(s.coins, 60);
      s.coins -= loss;
      this.toast(`The bear raided the market and took ${loss} coins!`, 'bad', 'i-coin');
      this.updateHUD(true);
    } else {
      this.updateHUD();
    }
    this.audio.play('bear');
    this.flash(true);
    bear.state = 'flee';
    bear.targetId = null;
    this.updateBearBanner();
    this.checkGoals();
  },

  updateDog(dt) {
    const s = this.state;
    if (!s.dogOwned) return;
    if (!s.dog) {
      const home = this.renderer.layout.doghouse;
      s.dog = { x: home.x, y: home.y, cooldown: 0 };
    }
    const dog = s.dog;
    const bear = s.bears.find((b) => b.state === 'active' || b.state === 'enter');
    dog.cooldown = Math.max(0, dog.cooldown - dt);
    if (!bear) {
      const home = this.renderer.layout.doghouse;
      const dx = home.x - dog.x;
      const dy = home.y - dog.y;
      const dist = Math.hypot(dx, dy);
      if (dist > 0.01) {
        const step = Math.min(dist, 0.15 * dt);
        dog.x += (dx / dist) * step;
        dog.y += (dy / dist) * step;
      }
      return;
    }
    const dx = bear.x - dog.x;
    const dy = bear.y - dog.y;
    const dist = Math.hypot(dx, dy);
    if (dist > 0.09) {
      const step = Math.min(dist, 0.19 * dt);
      dog.x += (dx / dist) * step;
      dog.y += (dy / dist) * step;
    } else if (dog.cooldown <= 0 && bear.hp > 0) {
      dog.cooldown = 0.9;
      this.audio.play('bark');
      bear.hitFlash = 0.2;
      bear.hp -= 1;
      this.burst(bear.x, bear.y - 0.05, { type: 'spark', count: 4, color: '#ffd074', speed: 0.05, size: 3 });
      if (bear.hp <= 0) this.scareBear(bear, true);
    }
  },

  animalScreenNorm(animal) {
    const pos = this.renderer.animalPos(animal);
    return { x: pos.x / this.renderer.w, y: pos.y / this.renderer.h };
  },

  addParticle(type, x, y, options = {}) {
    const s = this.state;
    if (!s) return;
    if (s.particles.length > 240) s.particles.shift();
    const angle = options.angle ?? Math.random() * TAU;
    const speed = options.speed ?? 0.04;
    const life = options.life ?? rand(0.55, 1.15);
    s.particles.push({
      type,
      x,
      y,
      vx: options.vx ?? Math.cos(angle) * speed,
      vy: options.vy ?? Math.sin(angle) * speed - 0.02,
      gravity: options.gravity ?? 0.09,
      life,
      maxLife: life,
      size: options.size ?? 4,
      color: options.color,
      text: options.text,
      rot: options.rot ?? rand(-2, 2),
      vr: options.vr ?? rand(-3, 3),
    });
  },

  burst(x, y, options = {}) {
    const count = options.count ?? 6;
    for (let i = 0; i < count; i += 1) {
      this.addParticle(options.type || 'spark', x, y, {
        ...options,
        angle: rand(0, TAU),
        speed: (options.speed || 0.04) * rand(0.55, 1.35),
        life: rand(0.5, 1.15),
        size: (options.size || 4) * rand(0.7, 1.25),
        rot: rand(0, TAU),
      });
    }
  },

  floatText(x, y, text, color = '#fff8e7', size = 12) {
    this.addParticle('text', x, y, {
      text,
      color,
      size,
      vx: rand(-0.004, 0.004),
      vy: -0.035,
      gravity: 0.02,
      life: 1.3,
    });
  },

  updateParticles(dt) {
    const s = this.state;
    s.particles.forEach((p) => {
      p.life -= dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += p.gravity * dt;
      p.rot += p.vr * dt;
    });
    s.particles = s.particles.filter((p) => p.life > 0);
  },

  advanceTutorial(action) {
    if (!this.state?.level.tutorial || this.state.tutorialDismissed) return;
    const index = TUTORIAL_INDEX[action];
    if (index == null) return;
    if (this.state.tutorialStep <= index) {
      this.state.tutorialStep = Math.min(index + 1, 5);
      this.state.tutorialHideAt = this.state.tutorialStep >= 5 ? this.state.elapsed + 10 : null;
      this.updateTutorialUI();
    }
  },

  updateTutorialTimer() {
    const s = this.state;
    if (!s) return;
    if (s.tutorialStep >= 5 && s.tutorialHideAt != null && s.elapsed >= s.tutorialHideAt) {
      s.tutorialDismissed = true;
      this.updateTutorialUI();
    }
    if (s.tipUntil != null && s.elapsed >= s.tipUntil) {
      s.tipUntil = null;
      this.updateTutorialUI();
    }
  },

  getTutorialHighlight() {
    const s = this.state;
    if (!s || this.screen !== 'playing' || this.paused || this.modalOpen || s.tutorialDismissed) return null;
    if (!s.level.tutorial) return null;
    if (s.tutorialStep >= 5 || s.tipUntil != null) return null;
    const step = s.tutorialStep;
    if (step === 0) return { kind: 'well' };
    if (step === 1) {
      let index = s.patches.findIndex((p) => p.state === 'dry');
      if (index < 0) index = s.patches.findIndex((p) => p.state === 'growing');
      return { kind: 'patch', index: Math.max(0, index) };
    }
    if (step === 2) {
      let index = s.patches.findIndex((p) => p.state === 'ready');
      if (index < 0) index = s.patches.findIndex((p) => p.state === 'growing');
      return { kind: 'patch', index: Math.max(0, index) };
    }
    if (step === 3) return { kind: 'animal', type: 'chicken' };
    if (step === 4) return { kind: 'market' };
    return null;
  },

  tutorialText() {
    const s = this.state;
    if (!s) return '';
    if (!s.level.tutorial) return s.level.tip;
    const step = s.tutorialStep;
    const anyReadyPatch = s.patches.some((p) => p.state === 'ready');
    const anyGrowing = s.patches.some((p) => p.state === 'growing');
    const chickenReady = s.animals.chicken.some((a) => a.state === 'ready');
    if (step === 0) return 'Tap the WELL to pump fresh water. Each pump fills the tank.';
    if (step === 1) {
      if (s.water <= 0) return 'The tank is empty — tap the well to pump more water.';
      return 'Tap a dry soil patch to water the feed. It will sprout in a few seconds.';
    }
    if (step === 2) {
      if (!anyReadyPatch && anyGrowing) return 'The feed is sprouting. Tap it when the grass is tall.';
      if (!anyReadyPatch && !anyGrowing) return 'Water a patch of soil first, then harvest the feed.';
      return 'Tap the tall green feed to harvest it. Each harvest fills the silo with 3 feed.';
    }
    if (step === 3) {
      if (!chickenReady) return 'Your chicken is busy laying. Tap the egg when it pops up above her.';
      return 'A fresh egg! Tap the glowing egg above your chicken to collect it.';
    }
    if (step === 4) {
      if (this.invTotal() === 0) return 'Collect a few goods first, then open the Market to sell them.';
      return 'Open the MARKET and sell your goods. Prices shift throughout the day!';
    }
    return 'Keep your animals fed, collect goods, and reach the order goals!';
  },

  addCoins(amount) {
    if (!this.state) return;
    this.state.coins += amount;
    this.updateHUD(true);
  },

  shiftMarket() {
    this.tickMarket();
  },
};
