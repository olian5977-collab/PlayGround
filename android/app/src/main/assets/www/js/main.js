/* Happy Farm: Ultimate Farmer — application controller, game loop, input routing and saves */
(function () {
  'use strict';
  const HF = (window.HF = window.HF || {});
  const U = HF.Utils;
  const C = HF.Catalog;
  const UI = HF.UI;
  const State = HF.State;
  const Save = HF.Save;
  const t = (s, v) => HF.t(s, v);

  const app = {
    profile: null,
    audio: null,
    canvas: null,
    ctx: null,
    screen: 'boot',
    overlay: null,
    pendingConfirm: null,
    lastResult: null,
    floats: [],
    bgCanvas: null,
    lastFrame: 0,
    lastHud: 0,
    lastOverlayRefresh: 0,
    lastSavedAt: 0,
    pointerHeld: false,
    pointerReleaseAt: 0,
    saveTimer: null,
  };
  HF.App = app;

  let sim = null;
  let stage = null;
  let hud = null;
  let screenMenu = null;
  let screenMap = null;
  let overlayHost = null;
  let bootEl = null;
  let resizeObserver = null;

  /* ───────────────────────── saving ───────────────────────── */
  function saveNow() {
    if (!app.profile) return false;
    const ok = Save.save(app.profile);
    if (ok) app.lastSavedAt = Date.now();
    return ok;
  }
  function scheduleSave(ms) {
    if (app.saveTimer) clearTimeout(app.saveTimer);
    app.saveTimer = setTimeout(() => { app.saveTimer = null; saveNow(); }, ms === undefined ? 180 : ms);
  }

  /* ───────────────────────── overlay helpers ───────────────────────── */
  function scrollState() {
    if (!overlayHost) return null;
    const el = overlayHost.querySelector('[data-scroll]');
    return el ? { key: el.dataset.scroll, top: el.scrollTop } : null;
  }

  function refreshOverlay(resetScroll) {
    if (!overlayHost) return;
    const prev = scrollState();
    if (!app.overlay) {
      overlayHost.classList.add('is-hidden');
      overlayHost.classList.remove('show');
      overlayHost.innerHTML = '';
      overlayHost.setAttribute('aria-hidden', 'true');
      if (stage) stage.dataset.overlayKind = '';
      return;
    }
    const ov = app.overlay;
    if (stage) stage.dataset.overlayKind = ov.kind || '';
    const html = UI.renderOverlay(app);
    if (!html) {
      // overlay became invalid (e.g. animal no longer exists)
      if (ov.back) { app.overlay = ov.back; refreshOverlay(resetScroll); }
      else { app.overlay = null; refreshOverlay(); }
      return;
    }
    overlayHost.innerHTML = html;
    overlayHost.classList.remove('is-hidden');
    overlayHost.classList.add('show');
    overlayHost.setAttribute('aria-hidden', 'false');
    const sc = overlayHost.querySelector('[data-scroll]');
    if (sc) {
      let top = 0;
      if (resetScroll) top = (typeof ov._scrollTop === 'number') ? ov._scrollTop : 0;
      else if (prev && prev.key === sc.dataset.scroll) top = prev.top;
      else if (typeof ov._scrollTop === 'number') top = ov._scrollTop;
      sc.scrollTop = top;
    }
    UI.updateHUD(app);
  }

  app.openOverlay = function (kind, data, opts) {
    opts = opts || {};
    if (app.overlay && overlayHost) {
      const s = scrollState();
      if (s) app.overlay._scrollTop = s.top;
    }
    const ov = Object.assign({ kind }, data || {});
    if (opts.back) ov.back = opts.back;
    app.overlay = ov;
    refreshOverlay(true);
  };

  app.closeOverlay = function () {
    if (!app.overlay) return;
    if (app.overlay.back) {
      app.overlay = app.overlay.back;
      refreshOverlay(true);
    } else {
      app.overlay = null;
      refreshOverlay();
    }
  };

  app.openConfirm = function (opts, onConfirm) {
    app.pendingConfirm = Object.assign({}, opts || {}, { onConfirm });
    app.openOverlay('confirm', {}, { back: app.overlay || undefined });
  };

  app.isGamePaused = function () {
    let ov = app.overlay;
    while (ov) {
      if (ov.kind === 'pause') return true;
      ov = ov.back;
    }
    return false;
  };

  app.toast = function (msg, opts) { UI.toast(msg, opts); };
  app.float = function (x, y, text, opts) { UI.float(x, y, text, opts); };
  app.requestSave = function () { saveNow(); };

  /* Android hardware back / app backgrounding hooks (also used by the Escape key). */
  app.handleBack = function () {
    if (app.overlay) {
      const kind = app.overlay.kind;
      if (kind === 'victory' || kind === 'defeat') return false;
      if (kind === 'confirm') { app.pendingConfirm = null; app.closeOverlay(); }
      else app.closeOverlay();
      return true;
    }
    if (app.screen === 'game' && app.profile && app.profile.activeLevel) {
      app.openOverlay('pause');
      UI.updateHUD(app);
      return true;
    }
    if (app.screen === 'map') {
      app.setScreen('menu');
      return true;
    }
    return false;
  };

  app.handleBackground = function () {
    if (app.screen === 'game' && app.profile && app.profile.activeLevel && !app.overlay) {
      app.openOverlay('pause');
      UI.updateHUD(app);
    }
    saveNow();
  };

  /* ───────────────────────── screens ───────────────────────── */
  function renderMenu() {
    if (!screenMenu) return;
    UI.renderMenu();
    HF.I18n.translateDom(screenMenu);
  }
  function renderMap() {
    if (!screenMap) return;
    UI.renderMap();
    HF.I18n.translateDom(screenMap);
  }

  app.setScreen = function (name) {
    app.screen = name;
    if (stage) stage.dataset.screen = name;
    if (hud) {
      hud.classList.toggle('is-hidden', name !== 'game');
      hud.setAttribute('aria-hidden', name === 'game' ? 'false' : 'true');
    }
    if (screenMenu) {
      screenMenu.classList.toggle('is-hidden', name !== 'menu');
      screenMenu.setAttribute('aria-hidden', name === 'menu' ? 'false' : 'true');
    }
    if (screenMap) {
      screenMap.classList.toggle('is-hidden', name !== 'map');
      screenMap.setAttribute('aria-hidden', name === 'map' ? 'false' : 'true');
    }
    if (name === 'menu') renderMenu();
    else if (name === 'map') renderMap();
    else if (name === 'game') UI.updateHUD(app);
  };

  function refreshUnderlyingScreen() {
    if (app.screen === 'menu') renderMenu();
    else if (app.screen === 'map') renderMap();
    else if (app.screen === 'game') UI.updateHUD(app);
  }

  /* ───────────────────────── level flow ───────────────────────── */
  function startLevel(id) {
    id = Number(id);
    const lvl = HF.Levels.getLevel(id);
    if (!lvl) return false;
    const lock = UI.lockReason(app.profile, id);
    if (lock) {
      app.audio.sfx('error');
      UI.toast(lock, { icon: '🔒', tone: 'warn' });
      return false;
    }
    if (!sim.startLevel(id)) return false;
    app.pendingConfirm = null;
    app.lastResult = null;
    app.overlay = null;
    refreshOverlay();
    app.setScreen('game');
    if (app.audio) { app.audio.unlock(); app.audio.sfx('click'); }
    saveNow();
    const world = HF.Levels.getWorld(lvl.world);
    UI.toast(t('Level {n}: {name}', { n: lvl.id, name: C.loc(lvl, 'name') }), { icon: world.icon, tone: 'good', ms: 2200 });
    return true;
  }

  app.onVictory = function (res) {
    app.lastResult = res;
    saveNow();
    if (app.audio) {
      app.audio.sfx('victory');
      setTimeout(() => { if (app.audio) app.audio.sfx('star'); }, 420);
    }
    app.setScreen('menu');
    app.openOverlay('victory');
    UI.updateHUD(app);
  };

  app.onDefeat = function (res) {
    app.lastResult = res;
    saveNow();
    if (app.audio) app.audio.sfx('defeat');
    app.setScreen('menu');
    app.openOverlay('defeat');
    UI.updateHUD(app);
  };

  function newGame() {
    const settings = State.sanitizeSettings(app.profile ? app.profile.settings : {});
    Save.clear();
    app.profile = State.createProfile(settings);
    UI.mapWorld = null;
    UI.resetOverlayState && UI.resetOverlayState();
    app.overlay = null;
    app.pendingConfirm = null;
    app.lastResult = null;
    startLevel(1);
    saveNow();
    setTimeout(() => {
      UI.toast(t('Welcome! Tap the soil to plant grass for your chickens.'), { icon: '🌻', tone: 'good', ms: 4200 });
    }, 900);
  }

  function resetProgress() {
    const settings = State.sanitizeSettings(app.profile ? app.profile.settings : {});
    Save.clear();
    app.profile = State.createProfile(settings);
    UI.mapWorld = null;
    app.overlay = null;
    app.pendingConfirm = null;
    app.lastResult = null;
    refreshOverlay();
    app.setScreen('menu');
    saveNow();
    if (app.audio) app.audio.sfx('click');
    UI.toast(t('Progress reset. A fresh farm awaits!'), { icon: '🌱', tone: 'good' });
  }

  /* ───────────────────────── scene input ───────────────────────── */
  app.onSceneTap = function (hit, point) {
    if (!hit || app.screen !== 'game' || !app.profile.activeLevel) return;
    const farm = app.profile.farm;
    switch (hit.type) {
      case 'plot':
        sim.tapPlot(hit.index);
        break;
      case 'product':
        sim.collectGround(hit.id);
        break;
      case 'animal':
        app.openOverlay('animal', { id: hit.id });
        if (app.audio) app.audio.sfx('click');
        break;
      case 'bear':
        sim.captureBear(hit.id);
        break;
      case 'well':
        sim.waterAll();
        break;
      case 'barn':
        app.openOverlay('barn');
        if (app.audio) app.audio.sfx('click');
        break;
      case 'truck':
        app.openOverlay('truck');
        if (app.audio) app.audio.sfx('click');
        break;
      case 'cage':
        app.openOverlay('cages');
        if (app.audio) app.audio.sfx('click');
        break;
      case 'factory': {
        const key = hit.key;
        if (farm.buildings[key]) {
          app.openOverlay('factory', { key });
        } else {
          UI.shopTab = 'buildings';
          app.openOverlay('shop');
        }
        if (app.audio) app.audio.sfx('click');
        break;
      }
      default:
        break;
    }
    UI.updateHUD(app);
  };

  /* ───────────────────────── actions ───────────────────────── */
  function requireLevel(action) {
    if (!app.profile.activeLevel || !app.profile.activeLevelId) {
      UI.toast(t('Shop is available during a level. Start a level to buy.'), { icon: '💡', tone: 'info' });
      if (app.audio) app.audio.sfx('error');
      return false;
    }
    return true;
  }

  function handleAction(act, ds, el, ev) {
    if (!act) return;
    const p = app.profile;
    if (app.audio) app.audio.unlock();
    const clickSfx = () => { if (app.audio) app.audio.sfx('click'); };

    switch (act) {
      /* menu / map */
      case 'menu-continue':
        if (p.activeLevel && p.activeLevelId) {
          clickSfx();
          app.overlay = null;
          refreshOverlay();
          app.setScreen('game');
          saveNow();
        } else {
          renderMenu();
        }
        break;
      case 'menu-play': {
        const id = Math.min(60, Math.max(1, p.currentLevel || 1));
        startLevel(id);
        break;
      }
      case 'menu-new-game':
        clickSfx();
        app.openConfirm({
          icon: '🌱', tone: 'danger', title: t('Start a new farm?'),
          body: t('This will erase your saved farm, all 60 levels of progress, coins and upgrades.'),
          confirmLabel: t('Yes, Start New Game'), cancelLabel: t('Cancel'),
        }, newGame);
        break;
      case 'menu-shop':
        clickSfx();
        UI.shopTab = 'animals';
        app.openOverlay('shop');
        break;
      case 'go-map':
        clickSfx();
        if (!UI.mapWorld) UI.mapWorld = Math.ceil((p.currentLevel || 1) / 10);
        app.setScreen('map');
        break;
      case 'go-menu':
        clickSfx();
        app.setScreen('menu');
        break;
      case 'select-world':
        clickSfx();
        UI.mapWorld = Number(ds.world) || 1;
        renderMap();
        break;
      case 'open-briefing':
        UI.openBriefingFor(Number(ds.id));
        break;
      case 'briefing-current': {
        const cid = Math.min(60, Math.max(1, p.currentLevel || 1));
        UI.openBriefingFor(cid);
        break;
      }
      case 'start-level': {
        const id = Number(ds.id);
        const ov = app.overlay;
        if (ov && ov.kind === 'briefing') {
          app.overlay = ov.back || null;
        }
        startLevel(id);
        break;
      }

      /* overlay generic */
      case 'close-overlay':
        clickSfx();
        app.closeOverlay();
        break;
      case 'confirm-no':
        clickSfx();
        app.pendingConfirm = null;
        app.closeOverlay();
        break;
      case 'confirm-yes': {
        const c = app.pendingConfirm;
        app.pendingConfirm = null;
        app.overlay = null;
        refreshOverlay();
        if (c && typeof c.onConfirm === 'function') c.onConfirm();
        else refreshOverlay();
        break;
      }

      /* pause */
      case 'pause':
        clickSfx();
        app.openOverlay('pause');
        UI.updateHUD(app);
        break;
      case 'resume-game':
        clickSfx();
        app.closeOverlay();
        break;
      case 'pause-restart':
        clickSfx();
        app.openConfirm({
          icon: '↻', tone: 'danger', title: t('Restart Level'),
          body: t('Restart this level from the beginning?'),
          confirmLabel: t('Restart Level'), cancelLabel: t('Cancel'),
        }, () => {
          const id = p.activeLevelId || p.currentLevel || 1;
          startLevel(id);
        });
        break;
      case 'quit-to-menu':
        clickSfx();
        app.overlay = null;
        refreshOverlay();
        saveNow();
        app.setScreen('menu');
        UI.toast(t('Saved!'), { icon: '💾', tone: 'info' });
        break;

      /* settings / help */
      case 'open-settings':
        clickSfx();
        app.openOverlay('settings', {}, { back: app.overlay || undefined });
        break;
      case 'open-help':
        clickSfx();
        app.openOverlay('help', {}, { back: app.overlay || undefined });
        break;
      case 'set-lang': {
        const lang = ds.lang === 'es' ? 'es' : 'en';
        p.settings.lang = lang;
        HF.I18n.setLang(lang);
        HF.I18n.translateDom(document);
        if (app.audio) app.audio.applySettings(p.settings);
        saveNow();
        refreshUnderlyingScreen();
        refreshOverlay();
        break;
      }
      case 'set-quality': {
        const q = ['low', 'medium', 'high'].includes(ds.q) ? ds.q : 'high';
        p.settings.quality = q;
        HF.Scene.resizeBacking();
        saveNow();
        refreshOverlay();
        break;
      }
      case 'toggle-haptics':
        p.settings.haptics = !p.settings.haptics;
        saveNow();
        refreshOverlay();
        U.haptic(10);
        break;
      case 'reset-progress':
        clickSfx();
        app.openConfirm({
          icon: '⚠️', tone: 'danger', title: t('Reset progress?'),
          body: t('This permanently deletes your farm, coins, levels, stars and upgrades. This cannot be undone.'),
          confirmLabel: t('Yes, Reset Everything'), cancelLabel: t('Cancel'),
        }, resetProgress);
        break;

      /* dock */
      case 'open-shop':
        clickSfx();
        app.openOverlay('shop');
        break;
      case 'open-barn':
        clickSfx();
        app.openOverlay('barn');
        break;
      case 'open-truck':
        clickSfx();
        app.openOverlay('truck');
        break;
      case 'open-cages':
        clickSfx();
        app.openOverlay('cages');
        break;
      case 'water-all':
        if (requireLevel()) sim.waterAll();
        break;
      case 'feed-all':
        if (requireLevel()) sim.feedAll();
        break;

      /* shop */
      case 'shop-tab':
        clickSfx();
        UI.shopTab = ds.tab || 'animals';
        refreshOverlay();
        break;
      case 'buy-animal':
        if (!requireLevel()) break;
        if (sim.buyAnimal(ds.type)) { refreshOverlay(); UI.updateHUD(app); }
        break;
      case 'buy-building':
        if (!requireLevel()) break;
        if (sim.buyBuilding(ds.key)) { refreshOverlay(); UI.updateHUD(app); }
        break;
      case 'buy-upgrade':
        if (!requireLevel()) break;
        if (sim.upgrade(ds.key)) { refreshOverlay(); UI.updateHUD(app); }
        break;
      case 'open-factory':
        clickSfx();
        app.openOverlay('factory', { key: ds.key });
        break;
      case 'open-shop-tab':
        clickSfx();
        UI.shopTab = ds.tab || 'animals';
        app.openOverlay('shop');
        break;

      /* truck */
      case 'truck-load':
        sim.loadCargo(ds.product);
        refreshOverlay();
        UI.updateHUD(app);
        break;
      case 'truck-autoload':
        sim.autoLoad();
        refreshOverlay();
        UI.updateHUD(app);
        break;
      case 'truck-stop-auto':
        sim.stopAutoLoad();
        refreshOverlay();
        UI.updateHUD(app);
        break;
      case 'truck-unload':
        sim.unloadTruck();
        refreshOverlay();
        UI.updateHUD(app);
        break;
      case 'truck-send':
        sim.sendTruck();
        refreshOverlay();
        UI.updateHUD(app);
        break;

      /* cages */
      case 'cage-sell':
        sim.sellBear(Number(ds.index));
        refreshOverlay();
        UI.updateHUD(app);
        break;
      case 'cage-sell-all':
        sim.sellAllBears();
        refreshOverlay();
        UI.updateHUD(app);
        break;

      /* factory */
      case 'factory-start':
        sim.startRecipe(ds.key, ds.recipe);
        refreshOverlay();
        UI.updateHUD(app);
        break;
      case 'factory-collect':
        sim.collectFactory(ds.key);
        refreshOverlay();
        UI.updateHUD(app);
        break;
      case 'factory-upgrade':
        sim.upgradeFactory(ds.key);
        refreshOverlay();
        UI.updateHUD(app);
        break;

      /* animal */
      case 'animal-feed':
        sim.feedAnimal(ds.id);
        refreshOverlay();
        UI.updateHUD(app);
        break;
      case 'animal-upgrade':
        sim.upgradeAnimal(ds.id);
        refreshOverlay();
        UI.updateHUD(app);
        break;
      case 'animal-sell-ask': {
        const a = p.farm.animals.find((x) => x.id === ds.id);
        if (!a) { app.closeOverlay(); break; }
        const coins = C.animalSellValue(a.type, a.level, p.farm.upgrades.market || 0);
        clickSfx();
        app.openConfirm({
          icon: '💰', title: t('Confirm sell'),
          body: t('Sell {name} for {n} coins?', { name: C.animalName(a.type), n: U.fmt(coins) }),
          confirmLabel: t('Sell'), cancelLabel: t('Cancel'),
        }, () => {
          sim.sellAnimal(ds.id);
          UI.updateHUD(app);
        });
        break;
      }

      /* victory / defeat */
      case 'next-level':
        startLevel(Number(ds.id));
        break;
      case 'replay-level':
      case 'retry-level':
        startLevel(Number(ds.id));
        break;
      case 'go-map-after': {
        const id = Number(ds.id);
        app.overlay = null;
        refreshOverlay();
        if (id) UI.mapWorld = Math.ceil(id / 10);
        app.setScreen('map');
        clickSfx();
        break;
      }
      case 'go-menu-after':
        app.overlay = null;
        refreshOverlay();
        app.setScreen('menu');
        clickSfx();
        break;
      default:
        break;
    }
    UI.updateHUD(app);
  }

  function onDocumentClick(e) {
    const target = e.target;
    if (!target || !target.closest) return;
    const btn = target.closest('[data-act]');
    if (btn) {
      if (btn.disabled) return;
      e.preventDefault();
      handleAction(btn.dataset.act, btn.dataset, btn, e);
      return;
    }
    // backdrop tap closes dismissible overlays
    if (target === overlayHost && app.overlay) {
      const kind = app.overlay.kind;
      if (kind !== 'victory' && kind !== 'defeat' && kind !== 'confirm' && kind !== 'briefing') {
        app.closeOverlay();
      }
    }
  }

  function onDocumentInput(e) {
    const el = e.target;
    if (!el || !el.matches || !el.matches('[data-slider]')) return;
    const key = el.dataset.slider;
    if (key !== 'music' && key !== 'sfx') return;
    const val = Math.max(0, Math.min(100, Number(el.value) || 0)) / 100;
    app.profile.settings[key] = val;
    if (app.audio) app.audio.applySettings(app.profile.settings);
    const out = document.getElementById(`out-${key}`);
    if (out) out.textContent = `${Math.round(val * 100)}%`;
    scheduleSave(160);
  }

  function onKeyDown(e) {
    if (app.audio) app.audio.unlock();
    if (e.key === 'Escape') {
      if (app.handleBack()) e.preventDefault();
    }
  }

  function onPointerDown() {
    if (app.audio) app.audio.unlock();
    app.pointerHeld = true;
  }
  function onPointerUp() {
    app.pointerHeld = false;
    app.pointerReleaseAt = performance.now();
  }

  function onVisibility() {
    if (document.hidden) {
      saveNow();
      if (app.audio) app.audio.setHidden(true);
    } else {
      app.lastFrame = 0;
      if (app.audio) app.audio.setHidden(false);
      UI.updateHUD(app);
    }
  }

  function onResize() {
    if (HF.Scene && HF.Scene.resizeBacking) HF.Scene.resizeBacking();
  }

  /* ───────────────────────── frame loop ───────────────────────── */
  function frame(now) {
    requestAnimationFrame(frame);
    if (!app.lastFrame) app.lastFrame = now;
    let dt = (now - app.lastFrame) / 1000;
    app.lastFrame = now;
    if (dt > 0.5) dt = 0.5;
    if (dt < 0) dt = 0;

    if (app.screen === 'game' && app.profile && app.profile.activeLevel && !app.isGamePaused() && !document.hidden) {
      sim.update(dt);
    }
    if (HF.Scene && app.bgCanvas) HF.Scene.render(now / 1000);

    if (app.screen === 'game') {
      if (now - app.lastHud > 100) {
        UI.updateHUD(app);
        app.lastHud = now;
      }
      if (app.overlay && UI.overlayVolatile(app.overlay) && now - app.lastOverlayRefresh > 450
        && !app.pointerHeld && now - app.pointerReleaseAt > 220) {
        refreshOverlay();
        app.lastOverlayRefresh = now;
      }
      if (now - app.lastSavedAt > 5000) saveNow();
    }
  }

  /* ───────────────────────── init ───────────────────────── */
  function init() {
    stage = document.getElementById('stage');
    hud = document.getElementById('hud');
    screenMenu = document.getElementById('screen-menu');
    screenMap = document.getElementById('screen-map');
    overlayHost = document.getElementById('overlay');
    bootEl = document.getElementById('boot');
    app.canvas = document.getElementById('game-canvas');
    app.ctx = app.canvas ? app.canvas.getContext('2d') : null;

    // Profile load with recovery messaging
    const loaded = Save.load();
    if (loaded.profile) {
      app.profile = loaded.profile;
    } else {
      app.profile = State.createProfile();
      saveNow();
    }
    app.profile.settings = State.sanitizeSettings(app.profile.settings);
    HF.I18n.setLang(app.profile.settings.lang);
    HF.I18n.translateDom(document);
    if (app.profile.settings.lang === 'es') {
      // ensure dynamic menu/map labels use the stored language on first paint
      HF.I18n.translateDom(document);
    }

    app.audio = new HF.AudioEngine();
    app.audio.applySettings(app.profile.settings);

    sim = new HF.Sim(app);
    app.sim = sim;

    if (HF.Scene) HF.Scene.init(app);
    HF.Scene.resizeBacking();

    // events
    document.addEventListener('click', onDocumentClick);
    document.addEventListener('input', onDocumentInput);
    document.addEventListener('keydown', onKeyDown);
    document.addEventListener('pointerdown', onPointerDown, { passive: true });
    document.addEventListener('pointerup', onPointerUp, { passive: true });
    document.addEventListener('pointercancel', onPointerUp, { passive: true });
    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('resize', onResize);
    window.addEventListener('orientationchange', () => setTimeout(onResize, 150));
    window.addEventListener('pagehide', saveNow);
    window.addEventListener('beforeunload', saveNow);
    if (typeof ResizeObserver === 'function' && stage) {
      resizeObserver = new ResizeObserver(() => onResize());
      resizeObserver.observe(stage);
    }

    // start screen
    app.setScreen('menu');
    requestAnimationFrame(frame);

    // hide boot splash
    setTimeout(() => {
      if (bootEl) {
        bootEl.classList.add('hide');
        setTimeout(() => { if (bootEl && bootEl.parentNode) bootEl.parentNode.removeChild(bootEl); }, 700);
      }
    }, 380);

    // recovery / repair toasts
    if (loaded.status === 'recovered') {
      UI.toast(t('Save data was corrupted — restored from the last backup.'), { icon: '🛠️', tone: 'warn', ms: 4200 });
    } else if (loaded.status === 'repaired') {
      UI.toast(t('Save data was repaired automatically.'), { icon: '🛠️', tone: 'info', ms: 3600 });
    } else if (loaded.status === 'corrupt') {
      UI.toast(t('Save data could not be read. A fresh farm has been prepared.'), { icon: '⚠️', tone: 'warn', ms: 4200 });
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
