/* Happy Farm: Ultimate Farmer — gameplay simulation (crops, animals, factories, bears, truck, objectives) */
(function () {
  'use strict';
  const HF = (window.HF = window.HF || {});
  const U = HF.Utils;
  const C = HF.Catalog;
  const Ly = HF.Layout;
  const Inv = HF.Inv;
  const State = HF.State;
  const t = (s, v) => HF.t(s, v);

  class Sim {
    constructor(app) {
      this.app = app;
      this.wellCd = 0;
      this.hintGround = false;
      this.hintPlanted = false;
      this.hintTruck = false;
    }

    /* ───────────── shortcuts ───────────── */
    get profile() { return this.app.profile; }
    get farm() { return this.app.profile.farm; }
    get rt() { return this.app.profile.activeLevel; }
    get level() { return HF.Levels.getLevel(this.app.profile.activeLevelId); }
    get upgrades() { return this.farm.upgrades; }
    get audio() { return this.app.audio; }

    notify(msg, opts) { this.app.toast(msg, opts); }
    sfx(name) { if (this.audio) this.audio.sfx(name); }
    haptic(ms) { U.haptic(ms); }
    float(x, y, text, opts) { this.app.float(x, y, text, opts); }
    save() { this.app.requestSave(); }

    /* ───────────── level bootstrap ───────────── */
    startLevel(id) {
      const lvl = HF.Levels.getLevel(id);
      if (!lvl) return false;
      const p = this.profile;
      p.wallet = lvl.startMoney;
      const farm = State.createFarm();
      p.farm = farm;
      Object.keys(lvl.startAnimals || {}).forEach((type) => {
        if (!C.ANIMALS[type]) return;
        const n = Math.max(0, lvl.startAnimals[type] | 0);
        for (let i = 0; i < n && farm.animals.length < C.MAX_ANIMALS; i++) {
          const a = State.makeAnimal(farm, type);
          a.state = 'hungry';
          a.timer = 1.1 + Math.random() * 1.2;
          a.moveTimer = 0.8 + Math.random() * 2.2;
          farm.animals.push(a);
        }
      });
      (lvl.startBuildings || []).forEach((key) => {
        if (C.BUILDINGS[key]) farm.buildings[key] = State.makeBuilding(key);
      });
      Object.keys(lvl.startItems || {}).forEach((prod) => {
        if (C.PRODUCTS[prod]) Inv.add(farm, prod, Math.max(0, lvl.startItems[prod] | 0));
      });
      p.activeLevelId = lvl.id;
      p.activeLevel = State.newRuntime(lvl);
      p.grantedLevels[lvl.id] = true;
      this.wellCd = 0;
      this.hintGround = false;
      this.hintPlanted = false;
      this.hintTruck = false;
      return true;
    }

    /* ───────────── main tick ───────────── */
    update(dt) {
      const rt = this.rt;
      if (!rt || rt.finished || !this.level) return;
      dt = Math.min(Math.max(dt, 0), 0.25);
      if (dt <= 0) return;
      rt.elapsed += dt;
      this.profile.stats.playSeconds = (this.profile.stats.playSeconds || 0) + dt;
      rt.timeLeft = Math.max(0, rt.timeLeft - dt);
      this.wellCd = Math.max(0, this.wellCd - dt);

      this.updatePlots(dt);
      this.updateAnimals(dt);
      this.updateBuildings(dt);
      this.updateBearSpawns(dt);
      this.updateBears(dt);
      this.updateTruck(dt);

      this.checkObjectives();
      if (rt.finished) return;
      if (rt.timeLeft <= 0) this.finish(false);
    }

    /* ───────────── crops ───────────── */
    updatePlots(dt) {
      const sprinkler = this.upgrades.sprinkler || 0;
      for (const plot of this.farm.plots) {
        if (plot.state !== 'growing') continue;
        const gt = C.growTime(plot.kind, sprinkler);
        if (plot.waterCd > 0) plot.waterCd = Math.max(0, plot.waterCd - dt);
        const rate = plot.waterCd > 0 ? 1 / gt : 0.32 / gt;
        plot.progress = Math.min(1, (plot.progress || 0) + rate * dt);
        if (plot.progress >= 1) {
          plot.progress = 1;
          plot.state = 'ready';
          plot.waterCd = 0;
        }
      }
    }

    tapPlot(i) {
      const rt = this.rt;
      const plot = this.farm.plots[i];
      if (!rt || !plot || rt.finished) return false;
      const center = Ly.plotCenter(i);
      const sprinkler = this.upgrades.sprinkler || 0;
      if (plot.state === 'empty') {
        plot.state = 'growing';
        plot.progress = 0;
        plot.waterCd = C.growTime(plot.kind, sprinkler);
        this.sfx('plant');
        this.haptic(6);
        this.float(center.x, center.y - 30, '🌱');
        if (!this.hintPlanted) {
          this.hintPlanted = true;
          this.notify(t('Planted and watered!'), { icon: '🌱', tone: 'good' });
        }
        this.save();
        return true;
      }
      if (plot.state === 'growing') {
        const gt = C.growTime(plot.kind, sprinkler);
        const wasDry = plot.waterCd <= 0.05;
        plot.waterCd = gt;
        plot.progress = Math.min(0.99, (plot.progress || 0) + 0.035);
        this.sfx('water');
        this.float(center.x, center.y - 30, '💧');
        if (wasDry) this.notify(t('Watered! Crops are growing.'), { icon: '💧', tone: 'info' });
        this.save();
        return true;
      }
      if (plot.state === 'ready') {
        const crop = plot.kind === 'wheat' ? 'grain' : 'grass';
        const yieldN = 3 + (sprinkler >= 3 ? 1 : 0);
        const added = Inv.addUpTo(this.profile, crop, yieldN);
        if (added <= 0) {
          this.notify(t('Storage is full! Sell goods to make room.'), { icon: '📦', tone: 'warn' });
          this.sfx('error');
          return false;
        }
        plot.state = 'empty';
        plot.progress = 0;
        plot.waterCd = 0;
        rt.progress.harvest[crop] = (rt.progress.harvest[crop] || 0) + added;
        rt.stats.harvested += added;
        this.sfx('harvest');
        this.float(center.x, center.y - 28, `+${added}`, { icon: C.PRODUCTS[crop].icon, color: '#fff2bd' });
        this.notify(t('Harvested {n} × {name}!', { n: added, name: C.productName(crop) }), { icon: C.PRODUCTS[crop].icon, tone: 'good' });
        this.checkObjectives();
        this.save();
        return true;
      }
      return false;
    }

    waterAll() {
      const rt = this.rt;
      if (!rt || rt.finished) return 0;
      if (this.wellCd > 0) return 0;
      this.wellCd = 0.65;
      const sprinkler = this.upgrades.sprinkler || 0;
      let watered = 0;
      for (const plot of this.farm.plots) {
        if (plot.state === 'growing') {
          plot.waterCd = C.growTime(plot.kind, sprinkler);
          watered++;
        }
      }
      if (watered > 0) {
        this.sfx('water');
        this.haptic(8);
        this.float(Ly.WELL.cx, Ly.WELL.cy - 120, '💧');
        this.notify(t('Watered the crops!'), { icon: '💧', tone: 'info' });
      } else {
        this.sfx('error');
        this.notify(t('Everything is already watered!'), { icon: '💧', tone: 'info' });
      }
      this.save();
      return watered;
    }

    /* ───────────── animals ───────────── */
    updateAnimals(dt) {
      const rt = this.rt;
      const hay = this.upgrades.hay || 0;
      // Older saves could leave an animal in the internal "idle" state; treat it as hungry.
      for (const a of this.farm.animals) {
        if (a.state === 'carried') continue;
        if (a.state === 'idle') { a.state = 'hungry'; a.timer = 0; }
        if (a.state === 'eating') {
          a.timer -= dt;
          a.phase += dt * 2.0;
          if (a.timer <= 0) {
            a.state = 'producing';
            a.timer = C.animalInterval(a.type, a.level, hay);
          }
          continue;
        }
        if (a.state === 'producing') {
          a.timer -= dt;
          a.phase += dt * 1.5;
          if (a.timer <= 0) {
            if (rt.groundProducts.length < C.MAX_GROUND_PRODUCTS) this.spawnGroundProduct(a);
            else { a.state = 'waiting'; a.timer = 0.8; }
          }
          continue;
        }
        if (a.state === 'waiting') {
          a.timer -= dt;
          a.phase += dt * 1.1;
          if (a.timer <= 0) {
            if (rt.groundProducts.length < C.MAX_GROUND_PRODUCTS) this.spawnGroundProduct(a);
            else a.timer = 0.8;
          }
          continue;
        }
        // hungry / idle animals stroll around the meadow
        a.phase += dt * 1.85;
        a.moveTimer -= dt;
        if (a.moveTimer <= 0) {
          const p = Ly.randomMeadowPoint(46);
          a.targetX = p.x;
          a.targetY = p.y;
          a.moveTimer = 1.6 + Math.random() * 3.4;
        }
        const dx = a.targetX - a.x;
        const dy = a.targetY - a.y;
        const d = Math.hypot(dx, dy);
        if (d > 3) {
          const sp = (a.speed || 24) * 0.55;
          const step = Math.min(d, sp * dt);
          a.x += (dx / d) * step;
          a.y += (dy / d) * step;
          if (Math.abs(dx) > 0.8) a.dir = dx < 0 ? -1 : 1;
        }
      }
    }

    spawnGroundProduct(a) {
      const rt = this.rt;
      const def = C.ANIMALS[a.type];
      if (!rt || !def) return;
      const x = U.clamp(a.x + U.rand(-18, 18), Ly.MEADOW.x1 + 34, Ly.MEADOW.x2 - 34);
      const y = U.clamp(a.y + U.rand(-8, 12), Ly.MEADOW.y1 + 52, Ly.MEADOW.y2 - 26);
      rt.groundProducts.push({
        id: U.nextId('gp'), product: def.product, x, y, born: rt.elapsed, phase: Math.random() * 6.28,
      });
      a.state = 'hungry';
      a.timer = 1;
      a.moveTimer = 0.7 + Math.random() * 1.2;
      a.dir = Math.random() < 0.5 ? -1 : 1;
      this.float(x, y - 34, '✨', { life: 0.7 });
      if (!this.hintGround) {
        this.hintGround = true;
        this.notify(t('Tap the blinking product to collect it!'), { icon: '💡', tone: 'info' });
      }
    }

    collectGround(id) {
      const rt = this.rt;
      if (!rt || rt.finished) return false;
      const idx = rt.groundProducts.findIndex((g) => g.id === id);
      if (idx < 0) return false;
      const g = rt.groundProducts[idx];
      if (Inv.free(this.profile) <= 0) {
        this.notify(t('Storage is full! Sell goods to make room.'), { icon: '📦', tone: 'warn' });
        this.sfx('error');
        return false;
      }
      Inv.add(this.profile.farm, g.product, 1);
      rt.groundProducts.splice(idx, 1);
      rt.progress.collected[g.product] = (rt.progress.collected[g.product] || 0) + 1;
      rt.progress.collectedAny += 1;
      rt.stats.collected += 1;
      this.sfx('collect');
      this.float(g.x, g.y - 26, '+1', { icon: C.PRODUCTS[g.product].icon, color: '#fff7d6' });
      this.checkObjectives();
      this.save();
      return true;
    }

    _findAnimal(id) { return this.farm.animals.find((a) => a.id === id) || null; }

    feedAnimal(id) {
      const a = this._findAnimal(id);
      if (!a) return false;
      if (a.state === 'carried') {
        this.notify(t('Animal is busy right now.'), { icon: '🚫', tone: 'warn' });
        this.sfx('error');
        return false;
      }
      if (a.state !== 'hungry') {
        this.notify(t('Animal is busy right now.'), { icon: '⏳', tone: 'info' });
        this.sfx('error');
        return false;
      }
      const def = C.ANIMALS[a.type];
      const feed = def.feed;
      if ((this.farm.inventory[feed] || 0) <= 0) {
        this.notify(t('No {feed} left! Harvest some first.', { feed: C.productName(feed).toLowerCase() }), { icon: C.PRODUCTS[feed].icon, tone: 'warn' });
        this.sfx('error');
        return false;
      }
      Inv.remove(this.farm, feed, 1);
      a.state = 'eating';
      a.timer = 1.0;
      a.phase = 0;
      this.sfx('feed');
      this.haptic(8);
      this.float(a.x, a.y - 58, '💛');
      this.save();
      return true;
    }

    feedAll() {
      const rt = this.rt;
      if (!rt || rt.finished) return 0;
      const hungry = this.farm.animals.filter((a) => a.state === 'hungry');
      if (!hungry.length) {
        this.sfx('error');
        this.notify(t('All animals are busy or full.'), { icon: '🌿', tone: 'info' });
        return 0;
      }
      let fed = 0;
      for (const a of hungry) {
        const feed = C.ANIMALS[a.type].feed;
        if ((this.farm.inventory[feed] || 0) > 0) {
          Inv.remove(this.farm, feed, 1);
          a.state = 'eating';
          a.timer = 1.0;
          a.phase = 0;
          fed++;
        }
      }
      if (fed > 0) {
        this.sfx('feed');
        this.haptic(8);
        this.notify(t('Fed {n} animals!', { n: fed }), { icon: '🌾', tone: 'good' });
        this.save();
      } else {
        this.sfx('error');
        this.notify(t('No grass or grain left! Harvest crops first.'), { icon: '🌾', tone: 'warn' });
      }
      return fed;
    }

    upgradeAnimal(id) {
      const a = this._findAnimal(id);
      if (!a) return false;
      if (a.state === 'carried') {
        this.notify(t('Animal is busy right now.'), { icon: '🚫', tone: 'warn' });
        this.sfx('error');
        return false;
      }
      if (a.level >= C.ANIMAL_MAX_LEVEL) {
        this.notify(t('Max level reached'), { icon: '⭐', tone: 'info' });
        this.sfx('error');
        return false;
      }
      const cost = C.animalUpgradeCost(a.type, a.level);
      if (this.profile.wallet < cost) {
        this.notify(t('Not enough coins! You need {n} more.', { n: U.fmt(cost - this.profile.wallet) }), { icon: '🪙', tone: 'warn' });
        this.sfx('error');
        return false;
      }
      this.profile.wallet -= cost;
      a.level += 1;
      if (a.state === 'producing') a.timer = Math.min(a.timer, C.animalInterval(a.type, a.level, this.upgrades.hay || 0));
      this.rt.progress.upgrades += 1;
      this.sfx('upgrade');
      this.haptic(12);
      this.notify(t('Animal upgraded to Lv {n}!', { n: a.level }), { icon: '⬆️', tone: 'good' });
      this.float(a.x, a.y - 66, '⬆️', { life: 1 });
      this.checkObjectives();
      this.save();
      return true;
    }

    sellAnimal(id) {
      const rt = this.rt;
      const a = this._findAnimal(id);
      if (!rt || !a) return 0;
      if (a.state === 'carried') {
        this.notify(t('Animal is busy right now.'), { icon: '🚫', tone: 'warn' });
        this.sfx('error');
        return 0;
      }
      const coins = C.animalSellValue(a.type, a.level, this.upgrades.market || 0);
      this.farm.animals = this.farm.animals.filter((x) => x.id !== id);
      this.profile.wallet += coins;
      rt.progress.earned += coins;
      this.profile.stats.totalEarned = (this.profile.stats.totalEarned || 0) + coins;
      this.sfx('cash');
      this.haptic(10);
      this.notify(t('Sold {name} for {m} coins.', { name: C.animalName(a.type), m: U.fmt(coins) }), { icon: '🪙', tone: 'good' });
      this.float(a.x, a.y - 56, `+${U.fmt(coins)}`, { icon: '🪙', color: '#ffe27a' });
      this.checkObjectives();
      this.save();
      return coins;
    }

    /* ───────────── factories ───────────── */
    updateBuildings(dt) {
      let completed = false;
      for (const key of C.BUILDING_ORDER) {
        const b = this.farm.buildings[key];
        if (!b) continue;
        b.anim = (b.anim || 0) + dt;
        if (!b.jobs || !b.jobs.length) continue;
        for (let i = 0; i < b.jobs.length;) {
          const job = b.jobs[i];
          job.remaining -= dt;
          if (job.remaining <= 0) {
            b.jobs.splice(i, 1);
            if (!b.output) b.output = [];
            if (b.output.length < C.factoryCapacity(b.level)) b.output.push(job.output);
            completed = true;
          } else {
            i++;
          }
        }
      }
      if (completed) this.sfx('pop');
    }

    startRecipe(key, recipeId) {
      const rt = this.rt;
      if (!rt || rt.finished) return false;
      const b = this.farm.buildings[key];
      const recipe = C.RECIPES[recipeId];
      if (!b || !recipe || recipe.building !== key) return false;
      const cap = C.factoryCapacity(b.level);
      const used = (b.jobs ? b.jobs.length : 0) + (b.output ? b.output.length : 0);
      if (used >= cap) {
        this.notify(t('Production full! Collect finished goods first.'), { icon: '🏭', tone: 'warn' });
        this.sfx('error');
        return false;
      }
      const missing = [];
      Object.keys(recipe.inputs).forEach((ing) => {
        const need = recipe.inputs[ing];
        const have = this.farm.inventory[ing] || 0;
        if (have < need) missing.push(`${C.productName(ing)} ${have}/${need}`);
      });
      if (missing.length) {
        this.notify(t('Missing ingredients: {list}', { list: missing.join(', ') }), { icon: '🧺', tone: 'warn' });
        this.sfx('error');
        return false;
      }
      Object.keys(recipe.inputs).forEach((ing) => Inv.remove(this.farm, ing, recipe.inputs[ing]));
      const duration = C.factoryDuration(recipeId, b.level);
      b.jobs.push({ recipe: recipeId, output: recipe.output, total: duration, remaining: duration });
      this.sfx('factory');
      this.haptic(8);
      const slot = Ly.SLOT_BY_KEY[key];
      if (slot) this.float(slot.cx, slot.baseY - 150, C.PRODUCTS[recipe.output].icon);
      this.notify(t('Started making {name}!', { name: C.productName(recipe.output) }), { icon: C.PRODUCTS[recipe.output].icon, tone: 'info' });
      this.save();
      return true;
    }

    collectFactory(key) {
      const rt = this.rt;
      if (!rt || rt.finished) return 0;
      const b = this.farm.buildings[key];
      if (!b || !b.output || !b.output.length) return 0;
      const free = Inv.free(this.profile);
      if (free <= 0) {
        this.notify(t('Storage is full! Upgrade your barn.'), { icon: '📦', tone: 'warn' });
        this.sfx('error');
        return 0;
      }
      const n = Math.min(free, b.output.length);
      const taken = b.output.splice(0, n);
      const counts = {};
      taken.forEach((p) => {
        Inv.add(this.farm, p, 1);
        counts[p] = (counts[p] || 0) + 1;
      });
      const names = Object.keys(counts);
      let first = names[0];
      names.forEach((p) => {
        const c = counts[p];
        rt.progress.produced[p] = (rt.progress.produced[p] || 0) + c;
        rt.progress.producedAny += c;
        rt.stats.produced += c;
      });
      this.sfx('collect');
      this.haptic(8);
      const slot = Ly.SLOT_BY_KEY[key];
      if (slot) this.float(slot.cx, slot.baseY - 150, `+${n}`, { icon: C.PRODUCTS[first].icon, color: '#fff7d6' });
      this.notify(t('Collected {n} × {name}', { n, name: names.length === 1 ? C.productName(first) : C.productPlural(first).toLowerCase() }), { icon: C.PRODUCTS[first].icon, tone: 'good' });
      this.checkObjectives();
      this.save();
      return n;
    }

    upgradeFactory(key) {
      const rt = this.rt;
      const b = this.farm.buildings[key];
      const def = C.BUILDINGS[key];
      if (!rt || !b || !def) return false;
      if (b.level >= C.BUILDING_MAX_LEVEL) {
        this.notify(t('Max level reached'), { icon: '⭐', tone: 'info' });
        this.sfx('error');
        return false;
      }
      const cost = C.buildingUpgradeCost(key, b.level);
      if (this.profile.wallet < cost) {
        this.notify(t('Not enough coins! You need {n} more.', { n: U.fmt(cost - this.profile.wallet) }), { icon: '🪙', tone: 'warn' });
        this.sfx('error');
        return false;
      }
      this.profile.wallet -= cost;
      b.level += 1;
      rt.progress.upgrades += 1;
      this.sfx('upgrade');
      this.haptic(12);
      const slot = Ly.SLOT_BY_KEY[key];
      if (slot) this.float(slot.cx, slot.baseY - 130, '⬆️', { life: 1 });
      this.notify(t('Factory upgraded to Lv {n}!', { n: b.level }), { icon: '🏭', tone: 'good' });
      this.checkObjectives();
      this.save();
      return true;
    }

    /* ───────────── shop ───────────── */
    buyAnimal(type) {
      const rt = this.rt;
      const def = C.ANIMALS[type];
      if (!rt || rt.finished || !def) return false;
      const lvlId = this.level ? this.level.id : 1;
      if (def.unlockLevel > lvlId) {
        this.notify(t('Unlocks at Level {n}', { n: def.unlockLevel }), { icon: '🔒', tone: 'warn' });
        this.sfx('error');
        return false;
      }
      if (this.farm.animals.length >= C.MAX_ANIMALS) {
        this.notify(t('Farm is full! Sell an animal or upgrade your farm.'), { icon: '🚫', tone: 'warn' });
        this.sfx('error');
        return false;
      }
      if (this.profile.wallet < def.price) {
        this.notify(t('Not enough coins! You need {n} more.', { n: U.fmt(def.price - this.profile.wallet) }), { icon: '🪙', tone: 'warn' });
        this.sfx('error');
        return false;
      }
      this.profile.wallet -= def.price;
      const a = State.makeAnimal(this.farm, type);
      a.state = 'hungry';
      a.timer = 1;
      a.moveTimer = 0.6 + Math.random() * 1.6;
      this.farm.animals.push(a);
      this.profile.stats.animalsBought = (this.profile.stats.animalsBought || 0) + 1;
      this.sfx('buy');
      this.haptic(10);
      this.notify(t('Purchased {name}!', { name: C.animalName(type) }), { icon: def.icon, tone: 'good' });
      this.checkObjectives();
      this.save();
      return true;
    }

    buyBuilding(key) {
      const rt = this.rt;
      const def = C.BUILDINGS[key];
      if (!rt || rt.finished || !def) return false;
      if (this.farm.buildings[key]) {
        this.sfx('error');
        return false;
      }
      const lvlId = this.level ? this.level.id : 1;
      if (def.unlockLevel > lvlId) {
        this.notify(t('Unlocks at Level {n}', { n: def.unlockLevel }), { icon: '🔒', tone: 'warn' });
        this.sfx('error');
        return false;
      }
      if (this.profile.wallet < def.price) {
        this.notify(t('Not enough coins! You need {n} more.', { n: U.fmt(def.price - this.profile.wallet) }), { icon: '🪙', tone: 'warn' });
        this.sfx('error');
        return false;
      }
      this.profile.wallet -= def.price;
      this.farm.buildings[key] = State.makeBuilding(key);
      this.sfx('buy');
      this.haptic(10);
      this.notify(t('New factory built!') + ' ' + C.loc(def, 'name'), { icon: '🏭', tone: 'good' });
      const slot = Ly.SLOT_BY_KEY[key];
      if (slot) this.float(slot.cx, slot.baseY - 120, '🏭', { life: 1.2 });
      this.checkObjectives();
      this.save();
      return true;
    }

    upgrade(key) {
      const rt = this.rt;
      const def = C.UPGRADES[key];
      if (!rt || rt.finished || !def) return false;
      const cur = this.farm.upgrades[key] || 0;
      if (cur >= def.max) {
        this.sfx('error');
        return false;
      }
      const cost = C.upgradeCost(key, cur);
      if (this.profile.wallet < cost) {
        this.notify(t('Not enough coins! You need {n} more.', { n: U.fmt(cost - this.profile.wallet) }), { icon: '🪙', tone: 'warn' });
        this.sfx('error');
        return false;
      }
      this.profile.wallet -= cost;
      this.farm.upgrades[key] = cur + 1;
      rt.progress.upgrades += 1;
      this.sfx('upgrade');
      this.haptic(12);
      this.notify(`${C.loc(def, 'name')}: ${t('Upgraded to Lv {n}!', { n: cur + 1 })}`, { icon: def.icon, tone: 'good' });
      if (key === 'storage' || key === 'cages' || key === 'truckCap' || key === 'truckSpeed') {
        this.float(800, 400, def.icon, { life: 0.9 });
      }
      this.checkObjectives();
      this.save();
      return true;
    }

    /* ───────────── truck ───────────── */
    _loadOne(p) {
      const tr = this.farm.truck;
      const cap = C.truckCapacity(this.upgrades.truckCap || 0);
      if (tr.status !== 'idle') return false;
      if (tr.cargo.length >= cap) return false;
      if ((this.farm.inventory[p] || 0) <= 0) return false;
      Inv.remove(this.farm, p, 1);
      tr.cargo.push(p);
      return true;
    }

    loadCargo(product) {
      const rt = this.rt;
      if (!rt || rt.finished) return false;
      const tr = this.farm.truck;
      if (tr.status !== 'idle') {
        this.notify(t('Truck is on the road!'), { icon: '🚚', tone: 'info' });
        return false;
      }
      const cap = C.truckCapacity(this.upgrades.truckCap || 0);
      if (tr.cargo.length >= cap) {
        this.sfx('error');
        this.notify(t('Truck is full!'), { icon: '📦', tone: 'warn' });
        return false;
      }
      if ((this.farm.inventory[product] || 0) <= 0) {
        this.sfx('error');
        this.notify(t('No goods to load yet.'), { icon: '📦', tone: 'info' });
        return false;
      }
      this._loadOne(product);
      this.sfx('pop');
      this.haptic(6);
      this.save();
      return true;
    }

    autoLoad() {
      const rt = this.rt;
      if (!rt || rt.finished) return 0;
      const tr = this.farm.truck;
      if (tr.status !== 'idle') {
        this.notify(t('Truck is on the road!'), { icon: '🚚', tone: 'info' });
        return 0;
      }
      const cap = C.truckCapacity(this.upgrades.truckCap || 0);
      if (tr.loadQueue && tr.loadQueue.length) {
        tr.loadQueue = [];
        tr.loadTimer = 0;
        this.sfx('click');
        this.save();
        return 0;
      }
      const free = cap - tr.cargo.length;
      if (free <= 0) {
        this.sfx('error');
        this.notify(t('Truck is full!'), { icon: '📦', tone: 'warn' });
        return 0;
      }
      const market = this.upgrades.market || 0;
      const entries = Object.keys(this.farm.inventory)
        .filter((p) => C.PRODUCTS[p] && (this.farm.inventory[p] || 0) > 0)
        .sort((a, b) => C.salePrice(b, market) - C.salePrice(a, market));
      if (!entries.length) {
        this.sfx('error');
        this.notify(t('No goods to load yet.'), { icon: '📦', tone: 'info' });
        return 0;
      }
      const q = [];
      for (const p of entries) {
        let n = Math.min(this.farm.inventory[p] || 0, free - q.length);
        for (let i = 0; i < n; i++) q.push(p);
        if (q.length >= free) break;
      }
      tr.loadQueue = q;
      tr.loadTimer = 0;
      this.sfx('click');
      this.notify(t('Auto-loading {n} items…', { n: q.length }), { icon: '📦', tone: 'info' });
      this.save();
      return q.length;
    }

    stopAutoLoad() {
      const tr = this.farm.truck;
      if (tr.loadQueue && tr.loadQueue.length) {
        tr.loadQueue = [];
        tr.loadTimer = 0;
        this.sfx('click');
        this.save();
      }
    }

    unloadTruck() {
      const tr = this.farm.truck;
      if (tr.status !== 'idle') {
        this.notify(t('Truck is on the road!'), { icon: '🚚', tone: 'info' });
        return 0;
      }
      if (!tr.cargo.length) {
        this.notify(t('Cargo is empty. Load goods from the barn.'), { icon: '📦', tone: 'info' });
        return 0;
      }
      let moved = 0;
      while (tr.cargo.length) {
        if (Inv.free(this.profile) <= 0) break;
        const p = tr.cargo.pop();
        Inv.add(this.farm, p, 1);
        moved++;
      }
      if (moved > 0) {
        this.sfx('pop');
        this.haptic(6);
      }
      if (tr.cargo.length) this.notify(t('Storage is full! Sell goods to make room.'), { icon: '📦', tone: 'warn' });
      this.save();
      return moved;
    }

    sendTruck() {
      const rt = this.rt;
      if (!rt || rt.finished) return false;
      const tr = this.farm.truck;
      if (tr.status !== 'idle') return false;
      if (!tr.cargo.length) {
        this.sfx('error');
        this.notify(t('Load at least one product first.'), { icon: '📦', tone: 'warn' });
        return false;
      }
      tr.status = 'outbound';
      tr.total = C.truckTravelTime(this.upgrades.truckSpeed || 0);
      tr.timer = tr.total;
      tr.loadQueue = [];
      tr.loadTimer = 0;
      this.sfx('truckStart');
      this.haptic(14);
      this.notify(t('Truck is on the road!'), { icon: '🚚', tone: 'good' });
      this.save();
      return true;
    }

    updateTruck(dt) {
      const rt = this.rt;
      const tr = this.farm.truck;
      if (!rt || !tr) return;
      const cap = C.truckCapacity(this.upgrades.truckCap || 0);
      if (tr.status === 'idle') {
        if (tr.loadQueue && tr.loadQueue.length) {
          if (tr.cargo.length >= cap) {
            tr.loadQueue = [];
            tr.loadTimer = 0;
            return;
          }
          // prune items no longer in the barn
          tr.loadQueue = tr.loadQueue.filter((p) => (this.farm.inventory[p] || 0) > 0);
          if (!tr.loadQueue.length) {
            tr.loadTimer = 0;
            return;
          }
          tr.loadTimer -= dt;
          if (tr.loadTimer <= 0) {
            const p = tr.loadQueue.shift();
            Inv.remove(this.farm, p, 1);
            tr.cargo.push(p);
            tr.loadTimer = Math.max(0.08, C.truckLoadInterval(this.upgrades.truckLoad || 0));
            this.sfx('pop');
            this.save();
          }
        } else if (tr.loadTimer) {
          tr.loadTimer = 0;
        }
        return;
      }
      if (tr.status === 'outbound') {
        tr.timer -= dt;
        if (tr.timer <= 0) {
          if (tr.cargo.length) {
            const market = this.upgrades.market || 0;
            const counts = {};
            let value = 0;
            tr.cargo.forEach((p) => {
              counts[p] = (counts[p] || 0) + 1;
              value += C.salePrice(p, market);
            });
            const n = tr.cargo.length;
            tr.cargo = [];
            this.profile.wallet += value;
            rt.progress.earned += value;
            rt.progress.deliveredAny += n;
            rt.progress.deliveredAny = rt.progress.deliveredAny || 0;
            Object.keys(counts).forEach((p) => {
              rt.progress.delivered[p] = (rt.progress.delivered[p] || 0) + counts[p];
            });
            rt.stats.delivered = (rt.stats.delivered || 0) + n;
            this.profile.stats.totalDelivered = (this.profile.stats.totalDelivered || 0) + n;
            this.profile.stats.totalEarned = (this.profile.stats.totalEarned || 0) + value;
            this.float(Ly.TRUCK.parkX + 10, Ly.TRUCK.parkY - 140, `+${U.fmt(value)}`, { icon: '🪙', color: '#ffe27a', life: 1.8 });
            this.notify(t('Truck sold {n} goods for {m} coins!', { n, m: U.fmt(value) }), { icon: '🪙', tone: 'good' });
            this.sfx('cash');
            this.haptic(20);
            tr.status = 'returning';
            tr.total = C.truckReturnTime(this.upgrades.truckSpeed || 0);
            tr.timer = tr.total;
            this.checkObjectives();
            if (rt.finished) return;
          } else {
            tr.status = 'returning';
            tr.total = C.truckReturnTime(this.upgrades.truckSpeed || 0);
            tr.timer = tr.total;
          }
          this.save();
        }
        return;
      }
      if (tr.status === 'returning') {
        tr.timer -= dt;
        if (tr.timer <= 0) {
          tr.status = 'idle';
          tr.timer = 0;
          tr.total = 0;
          this.notify(t('Truck is back at the farm!'), { icon: '🚚', tone: 'info' });
          this.save();
        }
      }
    }

    /* ───────────── bears & cages ───────────── */
    updateBearSpawns(dt) {
      const lvl = this.level;
      const rt = this.rt;
      if (!lvl || !rt || !lvl.bears || !lvl.bears.count) return;
      const bs = rt.bearSpawn;
      const def = lvl.bears;
      if (bs.spawned >= def.count) return;
      bs.timer -= dt;
      if (bs.timer > 0) return;
      if (rt.bears.length >= def.max) {
        bs.timer = 1.6;
        return;
      }
      this.spawnBear();
      bs.spawned += 1;
      bs.timer = def.gap;
    }

    spawnBear() {
      const rt = this.rt;
      const def = this.level.bears;
      const side = Math.random() < 0.5 ? 'left' : 'right';
      const bear = {
        id: U.nextId('bear'),
        x: side === 'right' ? 1688 : -68,
        y: 440 + Math.random() * 210,
        dir: side === 'right' ? -1 : 1,
        state: 'roam',
        variant: U.randInt(0, 3),
        speed: def.speed || 54,
        targetAnimalId: null,
        carryAnimalId: null,
        targetX: side === 'right' ? 1120 : 480,
        targetY: 500 + Math.random() * 100,
        moveTimer: 0.35,
        phase: Math.random() * 6.28,
        grabTimer: 0,
        exitSide: side,
      };
      rt.bears.push(bear);
      this.sfx('bearAlert');
      this.haptic(35);
      this.notify(t('Bear alert! Tap the bear to trap it before it grabs an animal!'), { icon: '🐻', tone: 'bad', ms: 3600 });
      this.save();
    }

    updateBears(dt) {
      const rt = this.rt;
      if (!rt || !rt.bears.length) return;
      const animals = this.farm.animals;
      const findAnimal = (id) => animals.find((a) => a.id === id) || null;

      for (let i = rt.bears.length - 1; i >= 0; i--) {
        const b = rt.bears[i];
        if (b.grabTimer > 0) b.grabTimer = Math.max(0, b.grabTimer - dt);

        if (b.state === 'carrying') {
          const a = findAnimal(b.carryAnimalId);
          if (!a) {
            b.state = 'roam';
            b.carryAnimalId = null;
            b.moveTimer = 0;
            continue;
          }
          const tx = b.exitSide === 'right' ? 1710 : -110;
          const dx = tx - b.x;
          // drift gently toward the lane while escaping
          const laneY = b.exitSide === 'right' ? 690 : 700;
          const dy = laneY - b.y;
          const d = Math.hypot(dx, dy) || 1;
          const sp = (b.speed || 54) * 1.18;
          if (Math.abs(dx) < 70 && b.x > -110 && b.x < 1710) {
            // escaped off the farm with the animal
            this.farm.animals = animals.filter((x) => x.id !== a.id);
            rt.bears.splice(i, 1);
            rt.stats.bearsLost = (rt.stats.bearsLost || 0) + 1;
            this.sfx('bearGrab');
            this.haptic(45);
            this.float(U.clamp(b.x, 80, 1520), b.y - 110, '💔', { life: 1.4 });
            this.notify(t('A bear escaped with your {name}!', { name: C.animalName(a.type) }), { icon: '💔', tone: 'bad' });
            this.save();
            continue;
          }
          b.x += (dx / d) * sp * dt;
          b.y += (dy / d) * sp * dt;
          b.y = U.clamp(b.y, 400, 700);
          b.dir = dx >= 0 ? 1 : -1;
          b.phase += dt * 2.4;
          a.x = b.x;
          a.y = b.y;
          continue;
        }

        let target = b.targetAnimalId ? findAnimal(b.targetAnimalId) : null;
        if (target && target.state === 'carried') {
          target = null;
          b.targetAnimalId = null;
        }

        if (!target) {
          b.state = 'roam';
          b.targetAnimalId = null;
          b.moveTimer -= dt;
          const inside = b.x > 24 && b.x < 1576;
          if (b.moveTimer <= 0) {
            if (inside) {
              const candidates = animals.filter((a) => a.state !== 'carried');
              if (candidates.length) {
                let best = null;
                let bd = Infinity;
                for (const a of candidates) {
                  const d = U.dist2(a.x, a.y, b.x, b.y);
                  if (d < bd) { bd = d; best = a; }
                }
                b.targetAnimalId = best.id;
                b.state = 'chase';
              } else {
                b.targetX = 560 + Math.random() * 560;
                b.targetY = 430 + Math.random() * 220;
                b.moveTimer = 2.2 + Math.random() * 2.2;
              }
            } else {
              b.targetX = 900 + (Math.random() * 200 - 100);
              b.targetY = 470 + Math.random() * 160;
              b.moveTimer = 2.5;
            }
          }
          const dx = b.targetX - b.x;
          const dy = b.targetY - b.y;
          const d = Math.hypot(dx, dy);
          if (d > 4) {
            const sp = (b.speed || 54) * (inside ? 0.58 : 1);
            b.x += (dx / d) * sp * dt;
            b.y += (dy / d) * sp * dt;
            if (Math.abs(dx) > 0.8) b.dir = dx < 0 ? -1 : 1;
            b.phase += dt * 1.9;
          }
          b.x = U.clamp(b.x, -70, 1690);
          b.y = U.clamp(b.y, 400, 700);
          continue;
        }

        // chase the target animal
        b.state = 'chase';
        b.targetX = target.x;
        b.targetY = target.y;
        const dx = target.x - b.x;
        const dy = target.y - b.y;
        const d = Math.hypot(dx, dy) || 1;
        const sp = b.speed || 54;
        if (d > 3) {
          b.x += (dx / d) * sp * dt;
          b.y += (dy / d) * sp * dt;
          b.dir = dx < 0 ? -1 : 1;
          b.phase += dt * 2.3;
        }
        if (d < 42 && b.grabTimer <= 0) {
          b.state = 'carrying';
          b.carryAnimalId = target.id;
          b.targetAnimalId = null;
          b.grabTimer = 1;
          target.state = 'carried';
          target.carriedBy = b.id;
          target.timer = 0;
          this.sfx('bearGrab');
          this.haptic(45);
          this.float(b.x, b.y - 122, '😱', { life: 1.2 });
          this.notify(t('A bear grabbed your {name}! Tap the bear to rescue it!', { name: C.animalName(target.type) }), { icon: '😱', tone: 'bad', ms: 3200 });
          this.save();
        }
        b.x = U.clamp(b.x, -70, 1690);
        b.y = U.clamp(b.y, 400, 700);
      }
    }

    captureBear(bearId) {
      const rt = this.rt;
      if (!rt || rt.finished) return false;
      const idx = rt.bears.findIndex((b) => b.id === bearId);
      if (idx < 0) return false;
      const capacity = C.cageCapacity(this.upgrades.cages || 0);
      if (this.farm.cageBears.length >= capacity) {
        this.sfx('error');
        this.haptic(20);
        this.notify(t('Capture failed! No empty cages.'), { icon: '🚫', tone: 'warn' });
        return false;
      }
      const b = rt.bears[idx];
      rt.bears.splice(idx, 1);
      const lvlId = this.level ? this.level.id : 1;
      const reward = C.BEAR_SELL_PRICE + Math.floor((lvlId - 1) / 3) * 10;
      this.farm.cageBears.push({ id: U.nextId('b'), reward, variant: b.variant || 0, at: Date.now() });
      rt.progress.captures += 1;
      rt.stats.bearsCaptured = (rt.stats.bearsCaptured || 0) + 1;
      this.profile.stats.bearsCaptured = (this.profile.stats.bearsCaptured || 0) + 1;
      let rescued = false;
      if (b.carryAnimalId) {
        const a = this.farm.animals.find((x) => x.id === b.carryAnimalId);
        if (a) {
          a.carriedBy = null;
          a.state = 'hungry';
          a.timer = 1.2;
          a.x = U.clamp(b.x, Ly.MEADOW.x1 + 34, Ly.MEADOW.x2 - 34);
          a.y = U.clamp(b.y, Ly.MEADOW.y1 + 60, Ly.MEADOW.y2 - 30);
          a.targetX = a.x;
          a.targetY = a.y;
          a.moveTimer = 0.8 + Math.random() * 1.4;
          rescued = true;
        }
      }
      this.sfx('capture');
      this.haptic(30);
      this.float(b.x, b.y - 108, '✨', { life: 1.1 });
      if (rescued) this.notify(t('Bear captured and your animal is safe!'), { icon: '🎉', tone: 'good' });
      else this.notify(t('Bear captured! Sell it from the cage for {n} coins.', { n: U.fmt(reward) }), { icon: '🐻', tone: 'good' });
      this.checkObjectives();
      this.save();
      return true;
    }

    sellBear(index) {
      const rt = this.rt;
      if (!rt || rt.finished) return 0;
      const bears = this.farm.cageBears;
      if (index < 0 || index >= bears.length) return 0;
      const b = bears.splice(index, 1)[0];
      const reward = b.reward || C.BEAR_SELL_PRICE;
      this.profile.wallet += reward;
      rt.progress.earned += reward;
      rt.progress.soldBears += 1;
      this.profile.stats.totalEarned = (this.profile.stats.totalEarned || 0) + reward;
      this.sfx('cash');
      this.haptic(10);
      this.notify(t('Bear sold for {n} coins!', { n: U.fmt(reward) }), { icon: '🪙', tone: 'good' });
      this.checkObjectives();
      this.save();
      return reward;
    }

    sellAllBears() {
      const rt = this.rt;
      if (!rt || rt.finished) return 0;
      const bears = this.farm.cageBears;
      if (!bears.length) return 0;
      const n = bears.length;
      let total = 0;
      for (const b of bears) total += b.reward || C.BEAR_SELL_PRICE;
      this.farm.cageBears = [];
      this.profile.wallet += total;
      rt.progress.earned += total;
      rt.progress.soldBears += n;
      this.profile.stats.totalEarned = (this.profile.stats.totalEarned || 0) + total;
      this.sfx('cash');
      this.haptic(14);
      this.notify(t('Sold {n} bears for {m} coins!', { n, m: U.fmt(total) }), { icon: '🪙', tone: 'good' });
      this.checkObjectives();
      this.save();
      return total;
    }

    /* ───────────── objectives & finishing ───────────── */
    checkObjectives() {
      const rt = this.rt;
      const lvl = this.level;
      if (!rt || rt.finished || !lvl) return;
      let changed = false;
      for (let i = 0; i < lvl.objectives.length; i++) {
        if (rt.objectiveDone[i]) continue;
        const obj = lvl.objectives[i];
        if (HF.Objectives.done(obj, this.profile)) {
          rt.objectiveDone[i] = true;
          changed = true;
          this.sfx('reward');
          this.notify(t('Objective complete: {text}', { text: HF.Objectives.text(obj) }), { icon: HF.Objectives.icon(obj), tone: 'good', ms: 2800 });
        }
      }
      if (changed) this.save();
      if (!rt.finished && lvl.objectives.every((o, i) => rt.objectiveDone[i])) this.finish(true);
    }

    finish(win) {
      const rt = this.rt;
      const lvl = this.level;
      const profile = this.profile;
      if (!rt || rt.finished || !lvl) return;
      rt.finished = true;
      const objectiveValues = lvl.objectives.map((o, i) => ({
        text: HF.Objectives.text(o), icon: HF.Objectives.icon(o), value: HF.Objectives.value(o, profile), target: o.target, done: !!rt.objectiveDone[i],
      }));
      const baseStats = {
        levelId: lvl.id,
        levelName: C.loc(lvl, 'name'),
        worldId: lvl.world,
        elapsed: rt.elapsed,
        timeLeft: rt.timeLeft,
        earned: rt.progress.earned,
        delivered: rt.progress.deliveredAny,
        captured: rt.progress.captures,
        collected: rt.progress.collectedAny,
        produced: rt.progress.producedAny,
      };

      if (win) {
        const stars = rt.elapsed <= lvl.par[0] ? 3 : rt.elapsed <= lvl.par[1] ? 2 : 1;
        const prev = profile.completed[lvl.id] || null;
        const firstClear = !prev;
        const prevStars = prev ? prev.stars : 0;
        const newRecord = !prev || stars > prev.stars || rt.elapsed < prev.bestTime;
        const bestTime = prev ? Math.min(prev.bestTime, rt.elapsed) : rt.elapsed;
        profile.completed[lvl.id] = { stars: Math.max(prevStars, stars), bestTime };
        profile.grantedLevels[lvl.id] = true;
        if (lvl.id < 60) profile.grantedLevels[lvl.id + 1] = true;
        profile.currentLevel = Math.max(profile.currentLevel || 1, Math.min(60, lvl.id + 1));
        const baseReward = firstClear ? lvl.reward : 0;
        const starBonus = firstClear ? stars * C.STAR_BONUS : 0;
        const totalReward = baseReward + starBonus;
        profile.wallet += totalReward;
        profile.stats.totalEarned = (profile.stats.totalEarned || 0) + totalReward;
        if (firstClear) profile.stats.levelsWon = (profile.stats.levelsWon || 0) + 1;
        const unlockedWorld = (firstClear && lvl.id % 10 === 0 && lvl.id < 60) ? HF.Levels.getWorld(lvl.world + 1) : null;
        const result = Object.assign({}, baseStats, {
          win: true, stars, firstClear, baseReward, starBonus, totalReward,
          prevStars, prevBest: prev ? prev.bestTime : null, bestTime, newRecord,
          unlockedWorld, campaignComplete: lvl.id === 60,
          remaining: [], objectives: objectiveValues,
        });
        profile.activeLevelId = null;
        profile.activeLevel = null;
        if (this.app && this.app.onVictory) this.app.onVictory(result);
      } else {
        const remaining = objectiveValues.filter((o) => !o.done);
        const result = Object.assign({}, baseStats, {
          win: false, stars: 0, firstClear: false, baseReward: 0, starBonus: 0, totalReward: 0,
          remaining, objectives: objectiveValues,
        });
        profile.activeLevelId = null;
        profile.activeLevel = null;
        if (this.app && this.app.onDefeat) this.app.onDefeat(result);
      }
    }
  }

  HF.Sim = Sim;
})();
