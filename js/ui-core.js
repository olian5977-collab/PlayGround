// UI core: screen navigation, modal framework, cinematic overlays, boss rendering.
import { state } from './state.js';
import { WORLDS } from './data.js';
import { ICONS, drawBoss } from './art.js';
import { audio } from './audio.js';
import { screenMethods } from './ui-screens.js';
import { gameUIMethods } from './ui-game.js';

const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII'];

export class UI {
  constructor(weather) {
    this.weather = weather;
    this.game = null;
    this.screenName = 'home';
    this.modalOpen = false;
    this.modalInfo = null;
    this.cin = null;
    this.currentMapWorld = 'inferno';
    this.mapBoss = null;
    this.modalBoss = null;
    this.bossHurtUntil = 0;
    this.lastBossDamageAt = 0;
    this.toastCount = 0;
    this.screenEls = {
      home: $('#screen-home'),
      map: $('#screen-map'),
      game: $('#screen-game'),
      sanctuary: $('#screen-sanctuary')
    };
    this.modalRoot = $('#modal-root');
    this.topbar = $('#topbar');
    this.hydrateIcons();
    this.bindGlobal();
    this.updateWallet();
    this.refreshHome();
    this.setWeather('stars', '#ffd27a');
    audio.setSettings(state.data.settings);
    this.tick = this.tick.bind(this);
    this.time = 0;
    requestAnimationFrame(this.tick);
    this.showScreen('home');
    setTimeout(() => $('#loading')?.classList.add('done'), 700);
    state.on(() => { this.updateWallet(); this.refreshHome(); });
    document.addEventListener('visibilitychange', () => {
      if (document.hidden && this.game && this.screenName === 'game' && !this.game.finished && !this.game.paused) {
        this.game.pause();
      }
      state.save();
    });
  }

  setGame(game) { this.game = game; }

  hydrateIcons(root = document) {
    for (const el of $$('[data-icon]', root)) {
      const name = el.getAttribute('data-icon');
      if (ICONS[name] && !el.dataset.iconDone) {
        el.innerHTML = ICONS[name];
        el.dataset.iconDone = '1';
      }
    }
  }

  bindGlobal() {
    const unlockAudio = () => { audio.init(); };
    document.addEventListener('pointerdown', unlockAudio, { once: true });
    document.addEventListener('keydown', unlockAudio, { once: true });
    document.addEventListener('click', (e) => {
      const el = e.target.closest('[data-action]');
      if (!el) return;
      const action = el.dataset.action;
      if (action === 'close-modal') {
        if (this.modalInfo?.closable !== false) this.closeModal();
        return;
      }
      this.handleAction(action, el.dataset, e, el);
    });
    document.addEventListener('keydown', (e) => {
      if (e.key !== 'Escape') return;
      if (this.cin?.active) { this.endCinematic(); return; }
      if (this.modalOpen && this.modalInfo?.closable !== false) { this.closeModal(); return; }
      if (this.screenName === 'game' && this.game && !this.game.finished && !this.game.paused) this.game.pause();
    });
    // Volume sliders use live input.
    document.addEventListener('input', (e) => {
      if (e.target.id === 'volume-slider') {
        const val = Number(e.target.value) / 100;
        state.setSetting('volume', val);
        audio.setSettings({ volume: val });
        const label = $('#volume-label');
        if (label) label.textContent = Math.round(val * 100) + '%';
        e.target.style.background = `linear-gradient(90deg, var(--gold) ${val * 100}%, rgba(255,255,255,.1) ${val * 100}%)`;
      }
    });
    window.addEventListener('resize', () => {
      if (this.screenName === 'map') this.positionMapNodes?.();
    });
  }

  handleAction(action, data, event, el) {
    switch (action) {
      case 'play': this.openMap(); break;
      case 'home': this.goHome(); break;
      case 'map': this.openMap(); break;
      case 'sanctuary': this.openSanctuary(); break;
      case 'daily': this.openDaily(); break;
      case 'achievements': this.openAchievements(); break;
      case 'settings': this.openSettings(); break;
      case 'help': this.openHelp(); break;
      case 'select-world': this.selectWorld(data.world); break;
      case 'open-level': this.showBriefing(Number(data.level)); break;
      case 'start-level': this.startSelectedLevel(); break;
      case 'toggle-boost': this.toggleBoost(data.boost); break;
      case 'next-level': this.goNextLevel(Number(data.level)); break;
      case 'replay-level': this.replayLevel(Number(data.level)); break;
      case 'quit-game': this.quitToMap(); break;
      case 'retry-level': this.retryLevel(); break;
      case 'continue-run': this.continueRun(); break;
      case 'pause': this.game?.pause(); break;
      case 'resume': this.game?.resume(); break;
      case 'restart-level': this.restartLevel(); break;
      case 'hint': this.game?.board?.showHint(); break;
      case 'arm-power': this.game?.armPower(data.power); break;
      case 'open-room': this.selectRoom(data.room); break;
      case 'restore-task': this.restoreTask(data.room, data.task); break;
      case 'claim-daily': this.claimDaily(); break;
      case 'toggle-setting': this.toggleSetting(data.setting); break;
      case 'reset-progress': this.confirmReset(); break;
      case 'confirm-reset': this.doReset(); break;
      default: break;
    }
    this.hydrateIcons();
  }

  // ── Screens ─────────────────────────────────────────────────────
  showScreen(name) {
    for (const [key, el] of Object.entries(this.screenEls)) {
      if (el) el.classList.toggle('active', key === name);
    }
    this.screenName = name;
    document.body.dataset.screen = name;
    this.topbar.classList.toggle('hidden', name === 'game');
    if (name !== 'game') this.setScreenTheme(name);
  }

  setScreenTheme(name) {
    let world = null;
    if (name === 'map') world = WORLDS[this.currentMapWorld];
    else if (name === 'sanctuary') world = null;
    else world = null;
    if (world) {
      this.applyWorldTheme(world, document.documentElement);
      this.setWeather(world.weather, world.palette.glow);
      audio.playMusic(world.music, 0);
    } else if (name === 'home') {
      this.applyWorldTheme(WORLDS.inferno, document.documentElement, true);
      this.setWeather('stars', '#ffd27a');
      audio.playMusic('menu', 0);
    } else if (name === 'sanctuary') {
      this.applyWorldTheme(WORLDS.reality, document.documentElement);
      this.setWeather('stars', '#ffe08a');
      audio.playMusic('reality', 0);
    }
  }

  applyWorldTheme(world, root = document.documentElement, home = false) {
    const p = world.palette;
    root.style.setProperty('--glow', home ? '#ff9a4a' : p.glow);
    root.style.setProperty('--deep', p.deep);
    root.style.setProperty('--mid', p.mid);
    root.style.setProperty('--accent', p.accent);
    root.style.setProperty('--tint', p.tint);
    root.style.setProperty('--star', p.star);
    root.style.setProperty('--world', world.id);
  }

  setWeather(mode, color) {
    if (this.weather) this.weather.setMode(mode, color);
  }

  goHome() {
    if (this.game && this.screenName === 'game') this.game.stop();
    this.closeModal(true);
    this.showScreen('home');
    this.refreshHome();
  }

  openMap(worldId) {
    if (this.game && this.screenName === 'game') this.game.stop();
    // Accept a world id, a world object, or a numeric index (used by debug/tests).
    let requested = null;
    if (typeof worldId === 'string') requested = WORLDS[worldId] || Object.values(WORLDS).find(w => w.id === worldId) || null;
    else if (typeof worldId === 'number') requested = Object.values(WORLDS)[worldId] || null;
    else if (worldId && typeof worldId === 'object') requested = worldId;
    const target = requested
      || WORLDS[state.data.activeWorld]
      || Object.values(WORLDS).find(w => state.unlockedLevel >= w.levelRange[0] && state.unlockedLevel <= w.levelRange[1])
      || WORLDS.inferno;
    if (target?.levelRange && state.unlockedLevel >= target.levelRange[0]) this.currentMapWorld = target.id;
    else {
      const w = Object.values(WORLDS).find(w => state.unlockedLevel >= w.levelRange[0] && state.unlockedLevel <= w.levelRange[1]);
      this.currentMapWorld = w ? w.id : 'inferno';
    }
    this.showScreen('map');
    this.renderMap(this.currentMapWorld);
    this.updateWallet();
  }

  openSanctuary(roomId) {
    if (this.game && this.screenName === 'game') this.game.stop();
    this.closeModal(true);
    this.showScreen('sanctuary');
    this.renderSanctuary(roomId || this.selectedRoomId || 'hall');
  }

  // ── Wallet / meta ───────────────────────────────────────────────
  updateWallet() {
    const coin = $('#coin-value'), star = $('#star-value');
    if (coin) coin.textContent = state.coins.toLocaleString();
    if (star) star.textContent = state.stars.toLocaleString();
    const sancStars = $('#sanc-stars'), sancCoins = $('#sanc-coins');
    if (sancStars) sancStars.textContent = state.stars.toLocaleString();
    if (sancCoins) sancCoins.textContent = state.coins.toLocaleString();
    const dailyDot = $('#daily-dot');
    if (dailyDot) dailyDot.classList.toggle('on', state.dailyStatus().claimable);
  }

  // ── Toasts ──────────────────────────────────────────────────────
  toast(message, kind = 'info', icon = null) {
    const root = $('#toast-root');
    if (!root) return;
    while (root.children.length >= 3) root.removeChild(root.firstElementChild);
    const el = document.createElement('div');
    el.className = `toast ${kind}`;
    const iconName = icon || (kind === 'success' ? 'check' : kind === 'error' || kind === 'lock' ? 'lock' : kind === 'energy' ? 'energy' : 'info');
    el.innerHTML = `<span class="toast-icon">${ICONS[iconName] || ICONS.info}</span><span>${message}</span>`;
    root.appendChild(el);
    setTimeout(() => {
      el.classList.add('out');
      setTimeout(() => el.remove(), 320);
    }, 3200);
  }

  gameToast(message) {
    const feed = $('#game-toast-feed');
    if (!feed) return;
    const el = document.createElement('div');
    el.className = 'game-toast';
    el.textContent = message;
    feed.appendChild(el);
    setTimeout(() => el.remove(), 2800);
  }

  missionFeed(text) {
    this.gameToast(text);
  }

  // ── Modal framework ─────────────────────────────────────────────
  openModal({ html, className = '', closable = true, type = 'generic', onClose = null }) {
    this.modalRoot.innerHTML = `
      <div class="modal-backdrop" ${closable ? 'data-action="close-modal"' : ''}></div>
      <div class="modal-card ${className}" role="dialog" aria-modal="true">
        ${html}
      </div>`;
    this.modalRoot.classList.add('open');
    this.modalOpen = true;
    this.modalInfo = { closable, onClose, type };
    this.hydrateIcons(this.modalRoot);
  }

  closeModal(force = false) {
    if (!this.modalOpen && !this.modalRoot.classList.contains('open')) return;
    // Ignore cinematic locks.
    if (this.cin?.active && !force) return;
    const info = this.modalInfo;
    this.modalRoot.classList.remove('open');
    this.modalRoot.innerHTML = '';
    this.modalOpen = false;
    this.modalInfo = null;
    this.modalBoss = null;
    if (info?.onClose && !force) info.onClose();
  }

  headerHTML({ kicker, title, sub, closable = true }) {
    return `<div class="modal-header">
      <div class="modal-header-copy">
        <div class="modal-kicker">${kicker || ''}</div>
        <div class="modal-title">${title}</div>
        ${sub ? `<div class="modal-sub">${sub}</div>` : ''}
      </div>
      ${closable ? `<button class="modal-close" data-action="close-modal" aria-label="Close">${ICONS.close}</button>` : ''}
    </div>`;
  }

  // ── Boss rendering + HUD ────────────────────────────────────────
  setBoss(boss, hp, maxHp, phase = 0, damage = 0) {
    const zone = $('#boss-zone');
    if (!zone) return;
    if (!boss) { zone.hidden = true; this.modalBoss = null; return; }
    zone.hidden = false;
    const pct = Math.max(0, Math.min(100, (hp / maxHp) * 100));
    $('#boss-name').textContent = boss.name;
    $('#boss-title').textContent = boss.title;
    $('#boss-hp-text').textContent = Math.max(0, Math.ceil(hp)).toLocaleString();
    $('#boss-hp-fill').style.width = pct + '%';
    $('#boss-hp-ghost').style.width = pct + '%';
    $('#boss-phase').textContent = `PHASE ${ROMAN[phase] || 'I'}`;
    const pips = $$('#boss-phase-pips i');
    pips.forEach((p, i) => p.classList.toggle('on', i <= phase));
    if (phase >= 0 && boss.phases?.[phase]) {
      const quote = $('#boss-quote');
      if (quote && !quote.dataset.locked) quote.textContent = `“${boss.phases[phase].line}”`;
    }
    if (damage > 0) this.bossDamage(damage);
  }

  setBossPhase(phase) {
    const game = this.game;
    if (!game?.boss) return;
    const pips = $$('#boss-phase-pips i');
    pips.forEach((p, i) => p.classList.toggle('on', i <= phase));
    const quote = $('#boss-quote');
    const line = game.boss.phases?.[phase]?.line;
    if (quote && line) {
      quote.dataset.locked = '1';
      quote.textContent = `“${line}”`;
      setTimeout(() => { if (quote) delete quote.dataset.locked; }, 5000);
    }
    $('#boss-phase').textContent = `PHASE ${ROMAN[phase] || 'I'}`;
  }

  bossAttack(name, line) {
    $('#boss-zone')?.classList.add('attacking');
    const q = $('#boss-quote');
    if (q) q.textContent = `“${line}”`;
    this.gameToast(`⚡ ${name}`);
    this.shakeScreen(1);
  }

  bossAttackEnd() {
    $('#boss-zone')?.classList.remove('attacking');
  }

  bossDamage(amount) {
    const now = performance.now();
    this.bossHurtUntil = now + 260;
    if (now - this.lastBossDamageAt < 240) return;
    this.lastBossDamageAt = now;
    const zone = $('#boss-zone');
    if (!zone) return;
    const el = document.createElement('div');
    el.className = 'boss-damage pop';
    el.textContent = `−${Math.round(amount)}`;
    zone.appendChild(el);
    setTimeout(() => el.remove(), 950);
    const track = $('.boss-hp-track');
    if (track) { track.classList.remove('hurt'); void track.offsetWidth; track.classList.add('hurt'); }
  }

  tick(now) {
    const t = now / 1000;
    this.time = t;
    const hurt = now < this.bossHurtUntil;
    if (this.screenName === 'game' && this.game?.boss && this.game.bossHp > 0) {
      this.drawBossCanvas($('#boss-canvas'), this.game.boss, t, { phase: this.game.phase, hurt });
    }
    if (this.screenName === 'map' && this.mapBoss) {
      this.drawBossCanvas($('#map-boss-canvas'), this.mapBoss, t, { phase: 0, hurt: false });
    }
    if (this.cin?.active) {
      if (this.cin.boss) this.drawBossCanvas($('#cin-canvas'), this.cin.boss, t, { phase: this.cin.phase || 0, hurt: false });
      else this.drawSigil($('#cin-canvas'), t);
    }
    if (this.modalBoss?.canvas?.isConnected) {
      this.drawBossCanvas(this.modalBoss.canvas, this.modalBoss.boss, t, { phase: 0, hurt: false });
    }
    requestAnimationFrame(this.tick);
  }

  drawBossCanvas(canvas, boss, t, opts = {}) {
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    if (rect.width < 4 || rect.height < 4) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const w = Math.round(rect.width * dpr), h = Math.round(rect.height * dpr);
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
    const ctx = canvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    drawBoss(ctx, boss.art || boss.id, rect.width, rect.height, t, {
      phase: opts.phase || 0,
      hurt: opts.hurt,
      tint: boss.tint
    });
  }

  drawSigil(canvas, t) {
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    if (rect.width < 4) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    if (canvas.width !== Math.round(rect.width * dpr)) {
      canvas.width = Math.round(rect.width * dpr);
      canvas.height = Math.round(rect.height * dpr);
    }
    const ctx = canvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, rect.width, rect.height);
    const cx = rect.width / 2, cy = rect.height / 2, r = Math.min(rect.width, rect.height) * 0.4;
    const grad = ctx.createRadialGradient(cx, cy, 2, cx, cy, r);
    grad.addColorStop(0, 'rgba(255,250,230,.95)');
    grad.addColorStop(0.25, 'rgba(255,220,140,.8)');
    grad.addColorStop(0.7, 'rgba(255,140,60,.2)');
    grad.addColorStop(1, 'rgba(255,140,60,0)');
    ctx.fillStyle = grad;
    ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(255,224,138,.5)';
    ctx.lineWidth = 1;
    for (let i = 0; i < 3; i++) {
      ctx.save(); ctx.translate(cx, cy); ctx.rotate(t * (0.3 + i * 0.14) + i);
      ctx.beginPath(); ctx.ellipse(0, 0, r * (0.55 + i * 0.2), r * (0.2 + i * 0.08), 0, 0, Math.PI * 2); ctx.stroke();
      ctx.restore();
    }
    ctx.fillStyle = '#fff9e8';
    ctx.beginPath(); ctx.arc(cx, cy, r * 0.12 + Math.sin(t * 3) * 2, 0, Math.PI * 2); ctx.fill();
  }

  addModalBoss(canvas, boss) {
    this.modalBoss = { canvas, boss };
    this.hydrateIcons();
  }

  shakeScreen(intensity = 1) {
    if (!state.data.settings.shake) return;
    const el = this.screenName === 'game' ? this.screenEls.game : this.screenEls[this.screenName];
    if (!el) return;
    el.classList.remove('screen-shake');
    void el.offsetWidth;
    el.classList.add('screen-shake');
    setTimeout(() => el.classList.remove('screen-shake'), 600);
  }

  screenFlash() {
    const el = $('#screen-flash');
    if (!el) return;
    el.classList.remove('on');
    void el.offsetWidth;
    el.classList.add('on');
    setTimeout(() => el.classList.remove('on'), 600);
  }

  // ── Cinematics ──────────────────────────────────────────────────
  cinematic({ speaker, title, text, color = '#ffb347', art = null, duration = 2800, kind = 'story' }) {
    return new Promise((resolve) => {
      const el = $('#cinematic');
      if (!el) { resolve(); return; }
      const prevModal = this.modalOpen;
      this.cin = { active: true, boss: art, phase: 0, prevModal, resolve, kind };
      this.modalOpen = true;
      this.hydrateIcons();
      $('#cin-eyebrow').textContent = kind === 'phase' || kind === 'attack'
        ? 'BOSS ENGAGEMENT'
        : kind === 'ending' ? 'THE LAST REALITY' : 'TRANSMISSION';
      $('#cin-speaker').textContent = speaker || '';
      $('#cin-title').textContent = title || '';
      $('#cin-text').textContent = text || '';
      el.style.setProperty('--glow', color);
      el.hidden = false;
      $('#cin-art-wrap').classList.toggle('no-art', !art);
      const finish = () => this.endCinematic();
      this.cin.finish = finish;
      el.addEventListener('pointerdown', finish, { once: true });
      clearTimeout(this.cin.timer);
      this.cin.timer = setTimeout(finish, duration);
      audio.click();
    });
  }

  endCinematic() {
    if (!this.cin?.active) return;
    const cin = this.cin;
    cin.active = false;
    clearTimeout(cin.timer);
    const el = $('#cinematic');
    if (el) el.hidden = true;
    this.modalOpen = cin.prevModal;
    const resolve = cin.resolve;
    this.cin = null;
    if (resolve) resolve();
  }
}

Object.assign(UI.prototype, screenMethods, gameUIMethods);
