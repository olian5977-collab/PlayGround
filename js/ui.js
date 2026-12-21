// HUD, menus, touch controls, keyboard/mouse bindings.
// All DOM lives in index.html; this module wires behavior and keeps the HUD in sync.
import { MAPS } from './map.js';

const PERK_META = {
  quickrevive: { label: 'QUICK REVIVE', color: '#5ab0ff' },
  speedcola: { label: 'SPEED COLA', color: '#6be87a' },
  doubletap: { label: 'DOUBLE TAP', color: '#ffb45c' },
  juggernog: { label: 'JUGGERNOG', color: '#ff6a5e' }
};

const $ = (id) => document.getElementById(id);

export class UI {
  constructor(game) {
    this.game = game;
    this.app = $('app');

    // panels / overlays
    this.menuEl = $('menu');
    this.recordsEl = $('records');
    this.howtoEl = $('howto');
    this.settingsEl = $('settings');
    this.pauseEl = $('pause');
    this.gameoverEl = $('gameover');
    this.overlays = [this.menuEl, this.recordsEl, this.howtoEl, this.settingsEl, this.pauseEl, this.gameoverEl];
    this.mapSelectEl = $('map-select');
    this.mapDescEl = $('map-desc');
    this.menuKickerEl = this.menuEl.querySelector('.title-kicker');
    this._mapCards = new Map();

    // hud
    this.hudEl = $('hud');
    this.roundEl = $('hud-round');
    this.pointsEl = $('hud-points');
    this.pointsWrap = $('hud-points-wrap');
    this.pointsFeed = $('points-feed');
    this.healthWrap = $('hud-health-wrap');
    this.healthFill = $('hud-health-fill');
    this.healthNum = $('hud-health-num');
    this.perksEl = $('hud-perks');
    this.powerEl = $('hud-powerups');
    this.weaponCard = $('hud-weapon-card');
    this.weaponTypeEl = $('hud-weapon-type');
    this.weaponNameEl = $('hud-weapon-name');
    this.ammoWrap = $('hud-ammo');
    this.ammoMagEl = $('hud-ammo-mag');
    this.ammoReserveEl = $('hud-ammo-reserve');
    this.reloadBar = $('hud-reload-bar');
    this.reloadFill = $('hud-reload-fill');
    this.grenadeWrap = $('hud-grenade-wrap');
    this.grenadeCountEl = $('hud-grenade-count');
    this.bossEl = $('hud-boss');
    this.bossFill = $('hud-boss-fill');
    this.crosshair = $('crosshair');
    this.hitmarkerEl = $('hitmarker');
    this.promptEl = $('hud-prompt');
    this.promptText = $('hud-prompt-text');
    this.promptKey = $('hud-prompt-key');
    this.popupFeed = $('popup-feed');
    this.announceEl = $('announce');
    this.announceTitle = $('announce-title');
    this.announceSub = $('announce-sub');
    this.bannerEl = $('round-banner');
    this.bannerMain = $('round-banner-main');
    this.bannerSub = $('round-banner-sub');
    this.boxRollEl = $('box-roll');
    this.boxRollName = $('box-roll-name');
    this.boxRollHint = $('box-roll-hint');
    this.fpsEl = $('fps');
    this.desktopHint = $('desktop-hint');
    this.fxLow = $('fx-lowhealth');
    this.fxDamage = $('fx-damage');

    // touch controls
    this.touchEl = $('touch-controls');
    this.joystickEl = $('joystick');
    this.knobEl = $('joystick-knob');
    this.btnJump = $('t-jump');
    this.btnCrouch = $('t-crouch');
    this.btnFire = $('t-fire');
    this.btnAds = $('t-ads');
    this.btnReload = $('t-reload');
    this.btnSwitch = $('t-switch');
    this.btnGrenade = $('t-grenade');
    this.btnInteract = $('t-interact');

    // settings inputs
    this.setQuality = $('set-quality');
    this.setSens = $('set-sens');
    this.setSensVal = $('set-sens-val');
    this.setHud = $('set-hud');
    this.setHudVal = $('set-hud-val');
    this.setVol = $('set-vol');
    this.setVolVal = $('set-vol-val');
    this.setAim = $('set-aim');
    this.setLeft = $('set-left');
    this.setFps = $('set-fps');

    this.settingsReturn = 'menu';
    this.keys = new Set();
    this.joyActive = false;
    this.joyPointer = null;
    this.lookPointer = null;
    this.hintTimer = null;
    this.announceTimer = null;
    this.bannerTimer = null;
    this.hitTimer = null;
    this.pointsFlashTimer = null;
    this.boxTimer = null;
    this._perkKey = '';
    this._powerKey = '';
    this._cache = {};

    // touch capability detection (also enabled on first touch)
    this.isTouch = window.matchMedia('(pointer: coarse)').matches ||
      (navigator.maxTouchPoints || 0) > 0 || ('ontouchstart' in window);
    window.addEventListener('touchstart', () => {
      if (!this.isTouch) {
        this.isTouch = true;
        this.applyInputMode();
        if (this.game.state === 'playing') this.touchEl.classList.remove('hidden');
      }
    }, { passive: true });

    this.bindMenu();
    this.bindSettings();
    this.bindKeyboardMouse();
    this.bindTouch();
    this.applyInputMode();
    this.syncSettingsUI();
    this.showMenu(game);
  }

  // ===================== HELPERS =====================
  el(id) { return $(id); }

  setText(el, v) {
    if (el._txt !== v) { el._txt = v; el.textContent = v; }
  }

  hideAllOverlays() {
    for (const o of this.overlays) o.classList.add('hidden');
  }

  resetTransient() {
    clearTimeout(this.announceTimer);
    clearTimeout(this.bannerTimer);
    clearTimeout(this.hitTimer);
    clearTimeout(this.boxTimer);
    this.announceEl.classList.remove('show');
    this.bannerEl.classList.remove('show', 'boss');
    this.hitmarkerEl.classList.remove('show', 'kill', 'head');
    this.fxDamage.classList.remove('hit');
    this.fxLow.classList.remove('low');
    this.boxRollEl.classList.remove('show', 'ready');
    this.popupFeed.innerHTML = '';
    this.pointsFeed.innerHTML = '';
    this.promptEl.classList.add('hidden');
    this.bossEl.classList.add('hidden');
    this.promptKey.textContent = this.isTouch ? 'USE' : 'F';
  }

  applyInputMode() {
    this.promptKey.textContent = this.isTouch ? 'USE' : 'F';
    if (this.game.state === 'playing') {
      this.touchEl.classList.toggle('hidden', !this.isTouch);
      this.desktopHint.classList.toggle('hidden', this.isTouch);
    }
  }

  refreshRecords() {
    const r = this.game.records;
    this.setText($('menu-rec-high'), String(r.highScore));
    this.setText($('menu-rec-round'), String(r.highestRound));
    this.setText($('menu-rec-kills'), String(r.totalKills));
    this.setText($('rec-high'), String(r.highScore));
    this.setText($('rec-round'), String(r.highestRound));
    this.setText($('rec-kills'), String(r.totalKills));
    this.setText($('rec-games'), String(r.gamesPlayed));
    this.setText($('rec-best-kills'), String(r.bestKills));
  }

  // ===================== MENU / PANELS =====================
  renderMapSelect() {
    if (!this.mapSelectEl || this._mapCards.size) return;
    for (const m of MAPS) {
      const card = document.createElement('button');
      card.type = 'button';
      card.className = 'map-card';
      card.dataset.mapId = m.id;
      card.style.setProperty('--map-accent', m.accent);
      card.setAttribute('role', 'radio');
      card.setAttribute('aria-checked', 'false');
      const name = document.createElement('span');
      name.className = 'map-card-name';
      name.textContent = m.name;
      const tag = document.createElement('span');
      tag.className = 'map-card-tag';
      tag.textContent = m.tag;
      card.append(name, tag);
      card.addEventListener('click', () => {
        if (this.game.state !== 'menu') return;
        this.game.selectMap(m.id);
      });
      this.mapSelectEl.appendChild(card);
      this._mapCards.set(m.id, card);
    }
  }

  syncMapSelection(game) {
    this.renderMapSelect();
    const id = (game.world && game.world.id) || (game.settings && game.settings.mapId) || MAPS[0].id;
    for (const [mid, card] of this._mapCards) {
      const active = mid === id;
      card.classList.toggle('active', active);
      card.setAttribute('aria-checked', active ? 'true' : 'false');
    }
    const def = MAPS.find(m => m.id === id) || MAPS[0];
    if (this.mapDescEl) {
      this.mapDescEl.innerHTML = `<b>${def.name}</b> · ${def.difficulty} — ${def.desc}`;
    }
    if (this.menuKickerEl) {
      this.menuKickerEl.textContent = `${def.tag} // ${def.difficulty}`;
    }
  }

  showMenu(game) {
    this.hideAllOverlays();
    this.menuEl.classList.remove('hidden');
    this.hudEl.classList.add('hidden');
    this.touchEl.classList.add('hidden');
    this.desktopHint.classList.add('hidden');
    clearTimeout(this.hintTimer);
    this.resetTransient();
    this.resetInput();
    this.refreshRecords();
    this.syncMapSelection(game);
  }

  onGameStart(game) {
    this.hideAllOverlays();
    this.hudEl.classList.remove('hidden');
    this.resetTransient();
    this.resetInput();
    this.applyInputMode();
    this.touchEl.classList.toggle('hidden', !this.isTouch);
    this.desktopHint.classList.toggle('hidden', this.isTouch);
    clearTimeout(this.hintTimer);
    if (!this.isTouch) {
      this.hintTimer = setTimeout(() => this.desktopHint.classList.add('hidden'), 14000);
    }
    this._perkKey = '';
    this._powerKey = '';
    this._cache = {};
    this.sync(game);
  }

  showPause(game) {
    this.pauseEl.classList.remove('hidden');
    this.settingsEl.classList.add('hidden');
    this.touchEl.classList.add('hidden');
    this.resetInput();
    this.setText($('pause-round'), String(game.round));
    this.setText($('pause-points'), String(game.player.points));
    this.setText($('pause-kills'), String(game.player.kills));
    if (document.pointerLockElement) { try { document.exitPointerLock(); } catch {} }
  }

  hidePause() {
    this.pauseEl.classList.add('hidden');
    this.settingsEl.classList.add('hidden');
    this.resetInput();
    if (this.game.state === 'playing') {
      this.touchEl.classList.toggle('hidden', !this.isTouch);
    }
  }

  showGameOver(stats) {
    this.hideAllOverlays();
    this.hudEl.classList.add('hidden');
    this.touchEl.classList.add('hidden');
    this.desktopHint.classList.add('hidden');
    clearTimeout(this.hintTimer);
    this.resetInput();
    this.resetTransient();
    if (document.pointerLockElement) { try { document.exitPointerLock(); } catch {} }
    this.setText($('go-title'), 'YOU DIED');
    this.setText($('go-score'), String(stats.score));
    this.setText($('go-round'), String(stats.round));
    this.setText($('go-kills'), String(stats.kills));
    this.setText($('go-survived'), String(stats.survived));
    this.setText($('go-high'), String(stats.highScore));
    this.setText($('go-best-kills'), String(stats.bestKills));
    $('go-newhigh').classList.toggle('hidden', !stats.newHigh);
    this.refreshRecords();
    this.gameoverEl.classList.remove('hidden');
  }

  showSettings(from) {
    this.settingsReturn = from;
    this.syncSettingsUI();
    this.settingsEl.classList.remove('hidden');
  }

  closeSettings() {
    this.settingsEl.classList.add('hidden');
    this.refreshRecords();
  }

  // ===================== MENU BINDINGS =====================
  bindMenu() {
    const g = this.game;
    $('btn-play').addEventListener('click', () => { g.startGame(); });
    $('btn-records').addEventListener('click', () => { this.refreshRecords(); this.recordsEl.classList.remove('hidden'); });
    $('btn-records-close').addEventListener('click', () => { this.recordsEl.classList.add('hidden'); });
    $('btn-howto').addEventListener('click', () => { this.howtoEl.classList.remove('hidden'); });
    $('btn-howto-close').addEventListener('click', () => { this.howtoEl.classList.add('hidden'); });
    $('btn-settings').addEventListener('click', () => { this.showSettings('menu'); });
    $('btn-settings-close').addEventListener('click', () => { this.closeSettings(); });
    $('btn-pause').addEventListener('click', () => { g.pause(); });
    $('btn-resume').addEventListener('click', () => { g.resume(); });
    $('btn-pause-settings').addEventListener('click', () => { this.showSettings('pause'); });
    $('btn-restart').addEventListener('click', () => { g.restart(); });
    $('btn-quit').addEventListener('click', () => { g.quitToMenu(); });
    $('btn-retry').addEventListener('click', () => { g.startGame(); });
    $('btn-go-menu').addEventListener('click', () => { g.quitToMenu(); });
  }

  // ===================== SETTINGS =====================
  bindSettings() {
    const g = this.game;
    this.setQuality.addEventListener('change', () => {
      g.setSetting('quality', this.setQuality.value);
      this.syncSettingsUI();
    });
    this.setSens.addEventListener('input', () => {
      g.setSetting('sensitivity', parseFloat(this.setSens.value));
      this.setSensVal.textContent = parseFloat(this.setSens.value).toFixed(2);
    });
    this.setHud.addEventListener('input', () => {
      g.setSetting('hudScale', parseFloat(this.setHud.value));
      this.setHudVal.textContent = Math.round(parseFloat(this.setHud.value) * 100) + '%';
      this.applyVisualSettings();
    });
    this.setVol.addEventListener('input', () => {
      g.setSetting('volume', parseFloat(this.setVol.value));
      this.setVolVal.textContent = Math.round(parseFloat(this.setVol.value) * 100) + '%';
    });
    const toggle = (btn, key) => {
      btn.addEventListener('click', () => {
        const v = !g.settings[key];
        g.setSetting(key, v);
        this.syncSettingsUI();
      });
    };
    toggle(this.setAim, 'aimAssist');
    toggle(this.setLeft, 'leftHanded');
    toggle(this.setFps, 'showFps');
  }

  syncSettingsUI() {
    const s = this.game.settings;
    this.setQuality.value = s.quality;
    this.setSens.value = String(s.sensitivity);
    this.setSensVal.textContent = Number(s.sensitivity).toFixed(2);
    this.setHud.value = String(s.hudScale);
    this.setHudVal.textContent = Math.round(s.hudScale * 100) + '%';
    this.setVol.value = String(s.volume);
    this.setVolVal.textContent = Math.round(s.volume * 100) + '%';
    const setToggle = (btn, v) => {
      btn.setAttribute('aria-pressed', v ? 'true' : 'false');
      btn.textContent = v ? 'ON' : 'OFF';
    };
    setToggle(this.setAim, !!s.aimAssist);
    setToggle(this.setLeft, !!s.leftHanded);
    setToggle(this.setFps, !!s.showFps);
    this.applyVisualSettings();
  }

  applyVisualSettings() {
    const s = this.game.settings;
    document.documentElement.style.setProperty('--hud-scale', String(s.hudScale));
    this.app.classList.toggle('left-handed', !!s.leftHanded);
    this.syncFpsVisibility(this.game);
  }

  syncFpsVisibility(game) {
    const on = !!(game.settings && game.settings.showFps);
    this.fpsEl.classList.toggle('hidden', !on);
  }

  // ===================== HUD SYNC =====================
  sync(game) {
    if (game.state !== 'playing') return;
    const p = game.player;

    // points / round
    this.setText(this.roundEl, String(game.round));
    this.setText(this.pointsEl, String(p.points));

    // health
    const hpPct = Math.max(0, Math.min(100, (p.health / p.maxHealth) * 100));
    const hpStr = hpPct.toFixed(1) + '%';
    if (this._cache.hp !== hpStr) {
      this._cache.hp = hpStr;
      this.healthFill.style.width = hpStr;
      this.healthNum.textContent = String(Math.max(0, Math.ceil(p.health)));
    }
    const low = hpPct <= 32;
    if (this._cache.low !== low) {
      this._cache.low = low;
      this.healthWrap.classList.toggle('low', low);
      this.fxLow.classList.toggle('low', low);
    }

    // perks
    const owned = Object.keys(p.perks).filter(k => p.perks[k]);
    const perkKey = owned.join(',');
    if (perkKey !== this._perkKey) {
      this._perkKey = perkKey;
      this.perksEl.innerHTML = '';
      for (const id of owned) {
        const meta = PERK_META[id];
        if (!meta) continue;
        const chip = document.createElement('div');
        chip.className = 'perk-chip';
        chip.style.setProperty('--chip', meta.color);
        chip.textContent = meta.label;
        this.perksEl.appendChild(chip);
      }
    }

    // power-up timers
    const insta = p.instakillT > 0 ? Math.ceil(p.instakillT) : 0;
    const dbl = p.doublePointsT > 0 ? Math.ceil(p.doublePointsT) : 0;
    const powerKey = insta + '|' + dbl;
    if (powerKey !== this._powerKey) {
      this._powerKey = powerKey;
      this.powerEl.innerHTML = '';
      if (insta > 0) {
        const c = document.createElement('div');
        c.className = 'power-chip';
        c.textContent = 'INSTA-KILL ' + insta + 's';
        this.powerEl.appendChild(c);
      }
      if (dbl > 0) {
        const c = document.createElement('div');
        c.className = 'power-chip double';
        c.textContent = 'DOUBLE POINTS ' + dbl + 's';
        this.powerEl.appendChild(c);
      }
    }

    // weapon + ammo
    const inst = game.getWeapon();
    const def = game.getWeaponDef();
    if (inst && def) {
      this.setText(this.ammoMagEl, String(inst.ammo));
      this.setText(this.ammoReserveEl, String(inst.reserve));
      this.setText(this.weaponNameEl, (inst.upgraded ? '\u2605 ' : '') + def.name);
      this.setText(this.weaponTypeEl, inst.upgraded ? 'PACK-A-PUNCHED' : def.type.toUpperCase());
      const lowAmmo = inst.ammo <= Math.max(1, Math.ceil(def.mag * 0.2));
      if (this._cache.lowAmmo !== lowAmmo) {
        this._cache.lowAmmo = lowAmmo;
        this.ammoWrap.classList.toggle('low', lowAmmo);
      }
      if (this._cache.upg !== inst.upgraded) {
        this._cache.upg = inst.upgraded;
        this.weaponCard.classList.toggle('upgraded', inst.upgraded);
      }
      if (p.reloadT > 0) {
        this.reloadBar.classList.remove('hidden');
        this.reloadFill.style.width = Math.max(0, Math.min(100, (1 - p.reloadT / p.reloadTotal) * 100)) + '%';
      } else {
        this.reloadBar.classList.add('hidden');
      }
    }
    this.setText(this.grenadeCountEl, String(p.grenades));
    const noNade = p.grenades <= 0;
    if (this._cache.noNade !== noNade) {
      this._cache.noNade = noNade;
      this.grenadeWrap.classList.toggle('empty', noNade);
    }

    // crosshair
    const ads = !!p.ads;
    if (this._cache.ads !== ads) {
      this._cache.ads = ads;
      this.crosshair.classList.toggle('ads', ads);
      this.btnAds.classList.toggle('active', ads);
    }
    const reloading = p.reloadT > 0 || !!game.switchAnim;
    if (this._cache.reloading !== reloading) {
      this._cache.reloading = reloading;
      this.crosshair.classList.toggle('reload', reloading);
    }
    const crouch = !!p.crouch;
    if (this._cache.crouch !== crouch) {
      this._cache.crouch = crouch;
      this.btnCrouch.classList.toggle('active', crouch);
    }

    // boss bar
    const boss = game.zombies.boss();
    if (boss) {
      this.bossEl.classList.remove('hidden');
      const bw = Math.max(0, Math.min(100, (boss.hp / boss.maxHp) * 100)).toFixed(1) + '%';
      if (this._cache.bossW !== bw) { this._cache.bossW = bw; this.bossFill.style.width = bw; }
    } else if (this._cache.bossW !== null) {
      this._cache.bossW = null;
      this.bossEl.classList.add('hidden');
    }

    // interaction prompt
    const prompt = game.currentPrompt;
    if (prompt) {
      if (this._cache.prompt !== prompt) {
        this._cache.prompt = prompt;
        this.promptText.textContent = prompt;
        this.promptEl.classList.remove('hidden');
      }
      if (!this.btnInteract.classList.contains('ready')) this.btnInteract.classList.add('ready');
    } else {
      if (this._cache.prompt !== null) {
        this._cache.prompt = null;
        this.promptEl.classList.add('hidden');
        this.btnInteract.classList.remove('ready');
      }
    }

    // fps
    if (game.settings.showFps) {
      this.setText(this.fpsEl, Math.round(game.fps) + ' FPS');
    }
  }

  // ===================== HUD EVENTS =====================
  pointsGain(amt, reason) {
    const span = document.createElement('span');
    span.className = 'points-pop';
    span.textContent = '+' + amt;
    this.pointsFeed.appendChild(span);
    while (this.pointsFeed.children.length > 4) this.pointsFeed.removeChild(this.pointsFeed.firstChild);
    setTimeout(() => { if (span.parentNode) span.parentNode.removeChild(span); }, 800);
  }

  flashPoints() {
    this.pointsWrap.classList.remove('flash');
    void this.pointsWrap.offsetWidth;
    this.pointsWrap.classList.add('flash');
    clearTimeout(this.pointsFlashTimer);
    this.pointsFlashTimer = setTimeout(() => this.pointsWrap.classList.remove('flash'), 380);
  }

  hitMarker(kill, head) {
    const el = this.hitmarkerEl;
    el.classList.remove('show', 'kill', 'head');
    if (kill) el.classList.add('kill');
    if (head) el.classList.add('head');
    void el.offsetWidth;
    el.classList.add('show');
    clearTimeout(this.hitTimer);
    this.hitTimer = setTimeout(() => el.classList.remove('show', 'kill', 'head'), 210);
  }

  damageFlash() {
    this.fxDamage.classList.remove('hit');
    void this.fxDamage.offsetWidth;
    this.fxDamage.classList.add('hit');
  }

  popup(text, kind = 'info') {
    const item = document.createElement('div');
    item.className = 'popup-item ' + kind;
    item.textContent = text;
    this.popupFeed.appendChild(item);
    while (this.popupFeed.children.length > 5) this.popupFeed.removeChild(this.popupFeed.firstChild);
    setTimeout(() => item.classList.add('out'), 2100);
    setTimeout(() => { if (item.parentNode) item.parentNode.removeChild(item); }, 2450);
  }

  announce(title, sub = '') {
    this.announceTitle.textContent = title;
    this.announceSub.textContent = sub || '';
    this.announceEl.classList.remove('show');
    void this.announceEl.offsetWidth;
    this.announceEl.classList.add('show');
    clearTimeout(this.announceTimer);
    this.announceTimer = setTimeout(() => this.announceEl.classList.remove('show'), 2700);
  }

  roundBanner(round, isBoss = false) {
    this.bannerMain.textContent = 'ROUND ' + round;
    this.bannerSub.textContent = isBoss ? 'BOSS ROUND \u2022 ABOMINATION INCOMING' : (round === 1 ? 'SURVIVE THE NIGHT' : '');
    this.bannerEl.classList.toggle('boss', !!isBoss);
    this.bannerEl.classList.remove('show');
    void this.bannerEl.offsetWidth;
    this.bannerEl.classList.add('show');
    clearTimeout(this.bannerTimer);
    this.bannerTimer = setTimeout(() => this.bannerEl.classList.remove('show'), 2300);
  }

  boxRollStart() {
    this.boxRollName.textContent = '???';
    this.boxRollHint.textContent = 'ROLLING...';
    this.boxRollEl.classList.remove('ready');
    this.boxRollEl.classList.add('show');
  }

  boxRollUpdate(name) {
    this.boxRollName.textContent = name;
  }

  boxRollResult(name) {
    this.boxRollName.textContent = name;
    this.boxRollHint.textContent = 'READY \u2022 USE THE BOX TO TAKE IT';
    this.boxRollEl.classList.add('ready');
  }

  boxRollEnd() {
    this.boxRollEl.classList.remove('show', 'ready');
  }

  // ===================== INPUT RESET =====================
  resetInput() {
    const inp = this.game.input;
    inp.moveX = 0; inp.moveY = 0; inp.lookDX = 0; inp.lookDY = 0;
    inp.fire = false; inp.firePressed = false; inp.adsPressed = false; inp.reloadPressed = false;
    inp.jumpPressed = false; inp.crouchPressed = false; inp.switchPressed = false;
    inp.grenadePressed = false; inp.interactPressed = false; inp.interactHeld = false;
    this.keys.clear();
    this.joyActive = false;
    this.joyPointer = null;
    this.lookPointer = null;
    if (this.knobEl) this.knobEl.style.transform = 'translate(0px, 0px)';
    this.touchEl.querySelectorAll('.tbtn.pressed').forEach(b => b.classList.remove('pressed'));
  }

  // ===================== KEYBOARD + MOUSE =====================
  bindKeyboardMouse() {
    const g = this.game;
    const canvas = g.canvas;

    const settingsOpen = () => !this.settingsEl.classList.contains('hidden');
    const recordsOpen = () => !this.recordsEl.classList.contains('hidden');
    const howtoOpen = () => !this.howtoEl.classList.contains('hidden');

    window.addEventListener('keydown', (e) => {
      const tag = e.target && e.target.tagName;
      if (tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA') {
        if (e.code === 'Escape') e.target.blur();
        return;
      }
      if (e.code === 'Escape') {
        if (settingsOpen()) { this.closeSettings(); e.preventDefault(); return; }
        if (recordsOpen()) { this.recordsEl.classList.add('hidden'); e.preventDefault(); return; }
        if (howtoOpen()) { this.howtoEl.classList.add('hidden'); e.preventDefault(); return; }
        if (g.state === 'playing' || g.state === 'paused') { g.togglePause(); e.preventDefault(); }
        return;
      }
      if (g.state !== 'playing') return;
      const code = e.code;
      const inp = g.input;
      if (['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space'].includes(code)) {
        e.preventDefault();
      }
      if (code === 'KeyW' || code === 'KeyA' || code === 'KeyS' || code === 'KeyD' ||
          code === 'ArrowUp' || code === 'ArrowDown' || code === 'ArrowLeft' || code === 'ArrowRight') {
        this.keys.add(code);
        this.updateKeyboardMove();
      }
      if (e.repeat) return;
      if (code === 'Space') inp.jumpPressed = true;
      else if (code === 'KeyR') inp.reloadPressed = true;
      else if (code === 'KeyC' || code === 'ControlLeft' || code === 'ControlRight') inp.crouchPressed = true;
      else if (code === 'KeyQ' || code === 'Tab' || code === 'Digit1' || code === 'Digit2') { inp.switchPressed = true; e.preventDefault(); }
      else if (code === 'KeyG') inp.grenadePressed = true;
      else if (code === 'KeyF' || code === 'KeyE') { inp.interactPressed = true; inp.interactHeld = true; }
    });

    window.addEventListener('keyup', (e) => {
      const code = e.code;
      this.keys.delete(code);
      if (code === 'KeyF' || code === 'KeyE') this.game.input.interactHeld = false;
      this.updateKeyboardMove();
    });

    window.addEventListener('blur', () => {
      this.keys.clear();
      const inp = g.input;
      inp.fire = false;
      inp.interactHeld = false;
      if (!this.joyActive) { inp.moveX = 0; inp.moveY = 0; }
    });

    // mouse look + fire (desktop)
    canvas.addEventListener('mousedown', (e) => {
      if (g.state !== 'playing' || this.isTouch) return;
      e.preventDefault();
      if (document.pointerLockElement !== canvas) {
        this.requestPointerLock();
        return;
      }
      if (e.button === 0) { g.input.fire = true; g.input.firePressed = true; }
      else if (e.button === 2) { g.input.adsPressed = true; }
    });
    window.addEventListener('mouseup', (e) => {
      if (e.button === 0) g.input.fire = false;
    });
    document.addEventListener('mousemove', (e) => {
      if (document.pointerLockElement === canvas && g.state === 'playing') {
        g.input.lookDX += e.movementX || 0;
        g.input.lookDY += e.movementY || 0;
      }
    });
    document.addEventListener('pointerlockchange', () => {
      if (document.pointerLockElement !== canvas && g.state === 'playing' && !this.isTouch) {
        g.pause();
      }
    });
    document.addEventListener('contextmenu', (e) => {
      if (!e.target || !e.target.closest || !e.target.closest('input, select')) e.preventDefault();
    });
  }

  requestPointerLock() {
    const canvas = this.game.canvas;
    try {
      const p = canvas.requestPointerLock && canvas.requestPointerLock();
      if (p && p.catch) p.catch(() => {});
    } catch {}
  }

  updateKeyboardMove() {
    if (this.joyActive) return;
    const inp = this.game.input;
    if (this.game.state !== 'playing') { inp.moveX = 0; inp.moveY = 0; return; }
    const k = this.keys;
    let x = 0, y = 0;
    if (k.has('KeyD') || k.has('ArrowRight')) x += 1;
    if (k.has('KeyA') || k.has('ArrowLeft')) x -= 1;
    if (k.has('KeyW') || k.has('ArrowUp')) y += 1;
    if (k.has('KeyS') || k.has('ArrowDown')) y -= 1;
    const m = Math.hypot(x, y);
    if (m > 1) { x /= m; y /= m; }
    inp.moveX = x;
    inp.moveY = y;
  }

  // ===================== TOUCH CONTROLS =====================
  bindTouch() {
    const g = this.game;
    const canvas = g.canvas;

    // --- drag anywhere on the view to aim ---
    canvas.addEventListener('pointerdown', (e) => {
      if (e.pointerType === 'mouse') return;
      if (g.state !== 'playing') return;
      if (this.lookPointer) return;
      e.preventDefault();
      this.lookPointer = { id: e.pointerId, x: e.clientX, y: e.clientY };
      try { canvas.setPointerCapture(e.pointerId); } catch {}
    });
    canvas.addEventListener('pointermove', (e) => {
      const lp = this.lookPointer;
      if (!lp || e.pointerId !== lp.id) return;
      const dx = e.clientX - lp.x, dy = e.clientY - lp.y;
      lp.x = e.clientX; lp.y = e.clientY;
      g.input.lookDX += dx * 1.25;
      g.input.lookDY += dy * 1.25;
    });
    const endLook = (e) => {
      if (this.lookPointer && e.pointerId === this.lookPointer.id) this.lookPointer = null;
    };
    canvas.addEventListener('pointerup', endLook);
    canvas.addEventListener('pointercancel', endLook);

    // --- virtual joystick ---
    const maxR = 38;
    const updateJoy = (e) => {
      const r = this.joystickEl.getBoundingClientRect();
      const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
      let dx = e.clientX - cx, dy = e.clientY - cy;
      const d = Math.hypot(dx, dy);
      if (d > maxR) { dx = (dx / d) * maxR; dy = (dy / d) * maxR; }
      this.knobEl.style.transform = `translate(${dx}px, ${dy}px)`;
      let nx = dx / maxR, ny = -dy / maxR;
      const mag = Math.hypot(nx, ny);
      if (mag < 0.12) { nx = 0; ny = 0; }
      else if (mag > 1) { nx /= mag; ny /= mag; }
      g.input.moveX = nx;
      g.input.moveY = ny;
    };
    this.joystickEl.addEventListener('pointerdown', (e) => {
      if (g.state !== 'playing') return;
      e.preventDefault(); e.stopPropagation();
      this.joyActive = true; this.joyPointer = e.pointerId;
      try { this.joystickEl.setPointerCapture(e.pointerId); } catch {}
      this.keys.clear();
      updateJoy(e);
    });
    this.joystickEl.addEventListener('pointermove', (e) => {
      if (!this.joyActive || e.pointerId !== this.joyPointer) return;
      e.preventDefault();
      updateJoy(e);
    });
    const endJoy = (e) => {
      if (e.pointerId !== this.joyPointer) return;
      this.joyActive = false; this.joyPointer = null;
      g.input.moveX = 0; g.input.moveY = 0;
      this.knobEl.style.transform = 'translate(0px, 0px)';
    };
    this.joystickEl.addEventListener('pointerup', endJoy);
    this.joystickEl.addEventListener('pointercancel', endJoy);

    // --- action buttons ---
    const hold = (el, onDown, onUp) => {
      el.addEventListener('pointerdown', (e) => {
        if (g.state !== 'playing') return;
        e.preventDefault(); e.stopPropagation();
        try { el.setPointerCapture(e.pointerId); } catch {}
        el.classList.add('pressed');
        if (onDown) onDown();
      });
      const up = (e) => {
        el.classList.remove('pressed');
        if (onUp) onUp(e);
      };
      el.addEventListener('pointerup', up);
      el.addEventListener('pointercancel', up);
      el.addEventListener('lostpointercapture', up);
    };

    hold(this.btnFire,
      () => { g.input.fire = true; g.input.firePressed = true; },
      () => { g.input.fire = false; });
    hold(this.btnAds, () => { g.input.adsPressed = true; });
    hold(this.btnReload, () => { g.input.reloadPressed = true; });
    hold(this.btnJump, () => { g.input.jumpPressed = true; });
    hold(this.btnCrouch, () => { g.input.crouchPressed = true; });
    hold(this.btnSwitch, () => { g.input.switchPressed = true; });
    hold(this.btnGrenade, () => { g.input.grenadePressed = true; });
    hold(this.btnInteract,
      () => { g.input.interactPressed = true; g.input.interactHeld = true; },
      () => { g.input.interactHeld = false; });

    // tapping the prompt itself also interacts (good for rebuilding barricades)
    hold(this.promptEl,
      () => { g.input.interactPressed = true; g.input.interactHeld = true; },
      () => { g.input.interactHeld = false; });
  }
}
