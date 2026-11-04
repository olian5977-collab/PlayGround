// DOM interface, menus, and panels for Farm Frenzy 2.
import {
  ANIMALS, PRODUCTS, PRODUCT_ORDER, RECIPES, UPGRADES, FEED_PRICE, FEED_BAG,
  LEVELS, levelById, nextLevelId, formatTime, STAR_TIME_RATIO,
} from './data.js';

const $ = (id) => document.getElementById(id);
const clamp = (v, min, max) => Math.max(min, Math.min(max, v));
const money = (n) => Math.round(n).toLocaleString('en-US');
const icon = (name, cls = 'icon') => `<svg class="${cls}"><use href="#${name}"/></svg>`;
const esc = (str) => String(str).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

export const ui = {
  initUI() {
    this.ui = {
      hud: $('hud'), objectives: $('objectives'), toolbar: $('toolbar'),
      coins: $('coins'), feed: $('feed'), store: $('store'), timer: $('timer'),
      timerChip: $('timer-chip'), levelLabel: $('level-label'), levelName: $('level-name'),
      coinChip: $('coin-chip'), feedChip: $('feed-chip'), storeChip: $('store-chip'),
      goalList: $('goal-list'), marketPulse: $('market-pulse'),
      tutorial: $('tutorial'), tutorialTitle: $('tutorial-title'), tutorialText: $('tutorial-text'),
      tutorialDismiss: $('tutorial-dismiss'),
      bearBanner: $('bear-banner'),
      titleScreen: $('title-screen'), playBtn: $('btn-play'), playLabel: $('play-label'), playSub: $('play-sub'),
      shopPanel: $('shop-panel'), marketPanel: $('market-panel'), kitchenPanel: $('kitchen-panel'),
      scrim: $('scrim'), modalLayer: $('modal-layer'), modalCard: $('modal-card'),
      animalShop: $('animal-shop'), upgradeShop: $('upgrade-shop'), buyFeed: $('buy-feed'),
      shopCoins: $('shop-coins'), marketCoins: $('market-coins'), marketList: $('market-list'),
      sellAll: $('sell-all'), stockValue: $('stock-value'), priceNote: $('price-note'),
      recipeList: $('recipe-list'), craftStatus: $('craft-status'),
      marketBadge: $('market-badge'), kitchenBadge: $('kitchen-badge'),
      toasts: $('toasts'), flash: $('screen-flash'),
      shopBtn: $('btn-shop'), marketBtn: $('btn-market'), kitchenBtn: $('btn-kitchen'),
      helpBtn: $('btn-help'), pauseBtn: $('btn-pause'), soundBtn: $('btn-sound'),
      titleSound: $('btn-title-sound'), titleHelp: $('btn-title-help'), levelsBtn: $('btn-levels'),
      levelChip: $('level-chip'),
    };
    this.bindUI();
    this.updateSoundUI();
  },

  bindUI() {
    const u = this.ui;
    u.playBtn.addEventListener('click', () => this.resumeTitlePlay());
    u.levelsBtn.addEventListener('click', () => this.showLevelSelect());
    u.titleHelp.addEventListener('click', () => this.showHelp('title'));
    u.titleSound.addEventListener('click', () => this.toggleSound());
    u.shopBtn.addEventListener('click', () => this.openDrawer('shop-panel'));
    u.marketBtn.addEventListener('click', () => this.openDrawer('market-panel'));
    u.kitchenBtn.addEventListener('click', () => {
      if (this.state?.workshop.done) this.collectWorkshop();
      else this.openDrawer('kitchen-panel');
    });
    u.helpBtn.addEventListener('click', () => this.showHelp('game'));
    u.pauseBtn.addEventListener('click', () => this.showPause());
    u.soundBtn.addEventListener('click', () => this.toggleSound());
    u.scrim.addEventListener('click', () => this.closeDrawer());
    u.tutorialDismiss.addEventListener('click', () => {
      if (!this.state) return;
      this.state.tutorialDismissed = true;
      this.state.tipUntil = null;
      this.updateTutorialUI();
      this.audio.play('click');
    });
    u.levelChip.addEventListener('click', () => this.showLevelBrief());
    u.buyFeed.addEventListener('click', () => this.buyFeed());
    u.sellAll.addEventListener('click', () => this.sellAll());
    document.querySelectorAll('[data-close]').forEach((button) => {
      button.addEventListener('click', () => this.closeDrawer());
    });
    u.modalCard.addEventListener('click', (event) => {
      const target = event.target.closest('[data-action]');
      if (!target || target.disabled) return;
      event.stopPropagation();
      this.handleAction(target.dataset.action, target.dataset);
    });
    document.addEventListener('click', (event) => {
      const target = event.target.closest('[data-action]');
      if (!target || target.disabled) return;
      if (u.modalCard.contains(target)) return;
      this.handleAction(target.dataset.action, target.dataset);
    });
    window.addEventListener('resize', () => {
      this.renderer.resize();
      if (this.activeDrawer === 'shop-panel') this.renderShop();
    });
  },

  enterLevelUI(level) {
    const u = this.ui;
    if (!u.titleScreen.classList.contains('hidden')) {
      u.titleScreen.classList.add('leaving');
      setTimeout(() => {
        if (this.screen === 'playing') u.titleScreen.classList.add('hidden');
        u.titleScreen.classList.remove('leaving');
      }, 360);
    } else {
      u.titleScreen.classList.remove('leaving');
    }
    u.hud.classList.remove('hidden');
    u.objectives.classList.remove('hidden');
    u.toolbar.classList.remove('hidden');
    u.bearBanner.classList.add('hidden');
    u.levelLabel.textContent = level.freeplay ? 'Dream Farm' : `Level ${level.id}`;
    u.levelName.textContent = level.name;
    const objectivesEyebrow = u.objectives.querySelector('.eyebrow');
    if (objectivesEyebrow) objectivesEyebrow.textContent = level.freeplay ? 'SANDBOX MODE' : "TODAY'S ORDER";
    u.timerChip.classList.toggle('warning', false);
    u.marketPulse.classList.toggle('hidden', level.freeplay);
    u.tutorial.classList.add('hidden');
    this.activeDrawer = null;
    this.closeDrawer();
    this.closeModal(true);
    this.updateSoundUI();
    document.body.dataset.screen = 'playing';
    if (level.tutorial) {
      setTimeout(() => this.updateTutorialUI(), 700);
    }
  },

  showTitle() {
    this.screen = 'title';
    this.state = null;
    this.level = null;
    this.renderer.preview = true;
    this.renderer.setPointer(null);
    this.closeDrawer();
    this.closeModal(true);
    this.hideBearBanner();
    this.audio.stopMusic();
    this.audio.stopAmbient();
    this.ui.hud.classList.add('hidden');
    this.ui.objectives.classList.add('hidden');
    this.ui.toolbar.classList.add('hidden');
    this.ui.tutorial.classList.add('hidden');
    this.ui.bearBanner.classList.add('hidden');
    this.ui.titleScreen.classList.remove('hidden', 'leaving');
    this.ui.modalLayer.classList.add('hidden');
    document.body.dataset.screen = 'title';
    this.updateTitle();
    this.updateSoundUI();
  },

  updateTitle() {
    const u = this.ui;
    if (!u) return;
    let target = this.save.lastLevel ?? 1;
    if (target > 4) target = 4;
    if (target < 0) target = 1;
    if (target !== 0 && target > this.save.unlocked) target = this.save.unlocked;
    const level = levelById(target);
    const hasPlayed = this.save.lastLevel != null || this.save.unlocked > 1 || this.save.freeplay;
    u.playLabel.textContent = hasPlayed ? 'Continue' : 'Play';
    u.playSub.textContent = target === 0 ? 'Dream Farm · no clock' : `Level ${level.id} · ${level.name}`;
    const base = this.save.stars[target] || 0;
    if (base >= 3) u.playSub.textContent += ' · ★★★';
    this.updateSoundUI();
  },

  resumeTitlePlay() {
    let target = this.save.lastLevel ?? 1;
    if (target === 0 && !this.save.freeplay) target = this.save.unlocked;
    if (target > 4) target = 4;
    if (target < 1 && target !== 0) target = 1;
    if (target !== 0 && target > this.save.unlocked) target = this.save.unlocked;
    this.audio.ensure();
    this.audio.setMuted(this.save.muted);
    this.startLevel(target);
  },

  showLevelSelect() {
    const cards = LEVELS.map((level) => {
      const locked = level.id > this.save.unlocked;
      const stars = this.save.stars[level.id] || 0;
      const starHtml = [0, 1, 2].map((i) => icon('i-star', `icon${i < stars ? ' earned' : ''}`)).join('');
      return `
        <button class="level-card${locked ? ' locked' : ''}${this.save.lastLevel === level.id ? ' current' : ''}" type="button"
          ${locked ? 'disabled' : `data-action="start-level" data-level="${level.id}"`}>
          <span class="level-num">Day ${level.id} · ${formatTime(level.time)}</span>
          <b>${esc(level.name)}</b>
          <small>${esc(level.goals.map((g) => g.label).join(' · '))}</small>
          <span class="level-stars">${starHtml}</span>
          ${locked ? '<span class="level-lock">🔒</span>' : ''}
        </button>`;
    }).join('');
    const freeLocked = !this.save.freeplay;
    const free = `
      <button class="level-card freeplay${freeLocked ? ' locked' : ''}${this.save.lastLevel === 0 ? ' current' : ''}" type="button" ${freeLocked ? 'disabled' : 'data-action="start-level" data-level="0"'}>
        <span class="level-num">SANDBOX MODE</span>
        <b>Dream Farm</b>
        <small>No timer, no order. Start with all three animals and build a beautiful little farm.</small>
        <span class="level-stars">${freeLocked ? 'Finish all four days to unlock' : 'Relaxed free play'}</span>
        ${freeLocked ? '<span class="level-lock">🔒</span>' : ''}
      </button>`;
    const html = `
      <div class="modal-kicker">SUNNY ACRES ALMANAC</div>
      <h2>Choose a day</h2>
      <p class="modal-sub">Each day is a fresh order. Beat the clock, keep every animal safe, and earn up to three stars.</p>
      <div class="level-grid">${cards}${free}</div>
      <div class="modal-actions">
        <button class="secondary-btn" type="button" data-action="close-modal">Back</button>
      </div>`;
    this.showModal(html, { context: 'levels' });
    this.audio.play('click');
  },

  showHelp(source = 'game') {
    if (source === 'game') this.closeDrawer();
    const html = `
      <div class="close-row"><button class="icon-btn" type="button" data-action="close-modal" aria-label="Close help">${icon('i-close')}</button></div>
      <div class="modal-kicker">OLD MAC'S NOTEBOOK</div>
      <h2>How to run a happy farm</h2>
      <p class="modal-sub">Keep the animals fed, turn their goods into treats, and sell before the sun goes down.</p>
      <div class="help-grid">
        <div class="help-item"><div class="help-icon">${icon('i-water')}</div><b>Well + soil</b><p>Tap the well to fill the tank, water a dry patch, and harvest the tall grass for feed.</p></div>
        <div class="help-item"><div class="help-icon">${icon('i-feed')}</div><b>Keep them fed</b><p>Animals eat feed automatically each cycle. Hungry animals stop working — a feed bubble is your warning.</p></div>
        <div class="help-item"><div class="help-icon">${icon('i-egg')}</div><b>Collect goods</b><p>Tap a glowing animal or its bubble to move eggs, milk, and wool into the warehouse.</p></div>
        <div class="help-item"><div class="help-icon">${icon('i-kitchen')}</div><b>Use the kitchen</b><p>Combine raw goods into cakes, cheese, and yarn. Crafted goods sell for much more.</p></div>
        <div class="help-item"><div class="help-icon">${icon('i-truck')}</div><b>Play the market</b><p>Prices drift every 18 seconds. Sell raw goods for quick coins or craft first for bigger profits.</p></div>
        <div class="help-item"><div class="help-icon">${icon('i-bear')}</div><b>Watch for bears</b><p>Tap a bear three times to shoo it away. A guard dog will chase bears off by himself.</p></div>
      </div>
      <div class="help-tip"><b>Tip:</b> Opening the shop, market, or kitchen pauses the farm clock. Use those moments to plan your next move.</div>
      <div class="modal-actions">
        <button class="primary-btn" type="button" data-action="close-modal">Got it</button>
      </div>`;
    this.showModal(html, { context: 'help' });
    this.audio.play('click');
  },

  showPause() {
    if (this.screen !== 'playing' || this.modalOpen) return;
    this.closeDrawer();
    this.paused = true;
    const s = this.state;
    const html = `
      <div class="modal-kicker">TAKE A BREATHER</div>
      <h2>The farm is paused</h2>
      <p class="modal-sub">${esc(this.level.name)} · ${s ? formatTime(s.timeLeft) : ''} remaining</p>
      <div class="pause-list">
        <button class="pause-option" type="button" data-action="resume">${icon('i-play')} Resume the day</button>
        <button class="pause-option" type="button" data-action="toggle-sound">${icon(this.save.muted ? 'i-mute' : 'i-sound')} <span data-sound-label>${this.save.muted ? 'Sound is off' : 'Sound is on'}</span></button>
        <button class="pause-option" type="button" data-action="restart">${icon('i-arrow')} Restart this day</button>
      </div>
      <div class="modal-actions">
        <button class="primary-btn" type="button" data-action="resume">Keep farming</button>
        <button class="secondary-btn" type="button" data-action="menu">Main menu</button>
      </div>`;
    this.showModal(html, { narrow: true, context: 'pause' });
    this.audio.play('click');
  },

  showLevelBrief() {
    if (this.screen !== 'playing' || !this.level) return;
    this.closeDrawer();
    const s = this.state;
    const goals = this.level.freeplay
      ? '<div class="help-tip">No clock and no order. Grow a dream farm at your own pace.</div>'
      : this.level.goals.map((goal) => {
        const p = this.goalProgress(goal);
        return `<div class="help-item" style="margin-bottom:6px"><b>${p.done ? '✓ ' : ''}${esc(goal.label)}</b><p>${money(p.current)} / ${money(p.target)}</p></div>`;
      }).join('');
    const html = `
      <div class="modal-kicker">${this.level.freeplay ? 'DREAM FARM' : `DAY ${this.level.id}`}</div>
      <h2>${esc(this.level.name)}</h2>
      <p class="modal-sub">${esc(this.level.place)} · ${Number.isFinite(s.timeLeft) ? formatTime(s.timeLeft) + ' remaining' : 'No timer'}</p>
      <div class="help-grid" style="grid-template-columns:1fr">${goals}</div>
      <div class="help-tip"><b>Old Mac says:</b> ${esc(this.level.tip)}</div>
      <div class="modal-actions">
        <button class="primary-btn" type="button" data-action="close-modal">Back to the farm</button>
      </div>`;
    this.showModal(html, { narrow: true, context: 'brief' });
  },

  showCompleteModal(stars) {
    const s = this.state;
    const level = this.level;
    const next = nextLevelId(level.id);
    const starHtml = [0, 1, 2].map((i) => icon('i-star', `icon${i < stars ? ' earned' : ''}`)).join('');
    let note = 'Every order delivered. The market is very happy with Sunny Acres.';
    if (stars < 3) {
      if (s.animalsLost > 0) note = 'A bear got into the paddock. Protect every animal next time for a third star.';
      else note = 'Finish with more time on the clock to earn all three stars.';
    }
    let nextButton = '';
    if (next) nextButton = `<button class="primary-btn" type="button" data-action="next-day">Next day ${icon('i-arrow')}</button>`;
    else if (level.id === 4) nextButton = `<button class="primary-btn" type="button" data-action="freeplay">Open Dream Farm ${icon('i-arrow')}</button>`;
    const html = `
      <div class="result-hero">
        <div class="result-emblem">${icon('i-check')}</div>
        <div>
          <div class="modal-kicker">ORDER COMPLETE</div>
          <h1>${level.id === 4 ? 'The gala is saved!' : 'Beautiful work!'}</h1>
          <p class="modal-sub">${esc(level.name)} · ${esc(level.place)}</p>
        </div>
      </div>
      <div class="stars">${starHtml}</div>
      <div class="result-stats">
        <div class="stat-box"><span>Coins earned</span><b>${money(s.totalEarned)}</b></div>
        <div class="stat-box"><span>Time left</span><b>${Number.isFinite(s.timeLeft) ? formatTime(s.timeLeft) : '∞'}</b></div>
        <div class="stat-box"><span>Animals lost</span><b>${s.animalsLost}</b></div>
      </div>
      <div class="result-note">${note}</div>
      <div class="modal-actions">
        ${nextButton}
        <button class="secondary-btn" type="button" data-action="replay">Play again</button>
        <button class="ghost-btn" type="button" data-action="menu">Main menu</button>
      </div>`;
    this.showModal(html, { context: 'complete' });
  },

  showFailModal() {
    const s = this.state;
    const level = this.level;
    const goals = level.goals.map((g) => {
      const p = this.goalProgress(g);
      return `<div class="stat-box" style="text-align:left"><span>${p.done ? 'Done' : 'Still needed'}</span><b style="font-size:11px">${esc(g.label)}</b><small style="font-size:8px;color:#9a8964">${money(p.current)} / ${money(p.target)}</small></div>`;
    }).join('');
    const html = `
      <div class="result-hero">
        <div class="result-emblem lose">${icon('i-clock')}</div>
        <div>
          <div class="modal-kicker">THE SUN HAS SET</div>
          <h1>Not quite there</h1>
          <p class="modal-sub">The order was a little too ambitious for one day.</p>
        </div>
      </div>
      <div class="result-stats" style="grid-template-columns:1fr;margin-top:6px">${goals}</div>
      <div class="result-note"><b>Old Mac's advice:</b> ${esc(level.tip)}</div>
      <div class="modal-actions">
        <button class="primary-btn" type="button" data-action="replay">Try again ${icon('i-arrow')}</button>
        <button class="secondary-btn" type="button" data-action="menu">Main menu</button>
      </div>`;
    this.showModal(html, { context: 'failed' });
  },

  showModal(html, options = {}) {
    if (this.activeDrawer) this.closeDrawer();
    this.modalOpen = true;
    this.modalContext = options.context || 'generic';
    this.ui.modalCard.className = `modal-card${options.narrow ? ' narrow' : ''}`;
    this.ui.modalCard.innerHTML = html;
    this.ui.modalLayer.classList.remove('hidden');
    this.ui.modalCard.scrollTop = 0;
  },

  closeModal(force = false) {
    if (!this.modalOpen && !force) return;
    if (!force && (this.modalContext === 'complete' || this.modalContext === 'failed')) return;
    this.ui.modalLayer.classList.add('hidden');
    this.ui.modalCard.innerHTML = '';
    if (this.modalContext === 'pause') this.paused = false;
    this.modalContext = null;
    this.modalOpen = false;
  },

  handleAction(action, data) {
    switch (action) {
      case 'close-modal':
        this.closeModal();
        this.audio.play('click');
        break;
      case 'resume':
        this.paused = false;
        this.closeModal();
        if (!this.save.muted) this.audio.startMusic();
        this.audio.play('click');
        break;
      case 'restart':
      case 'replay':
        this.closeModal(true);
        this.startLevel(this.level.id);
        break;
      case 'menu':
        this.closeModal(true);
        this.showTitle();
        break;
      case 'next-day': {
        const next = nextLevelId(this.level.id);
        this.closeModal(true);
        if (next) this.startLevel(next);
        else this.showTitle();
        break;
      }
      case 'freeplay':
        this.closeModal(true);
        this.startLevel(0);
        break;
      case 'start-level':
        this.closeModal(true);
        this.startLevel(Number(data.level));
        break;
      case 'toggle-sound':
        this.toggleSound();
        document.querySelectorAll('[data-sound-label]').forEach((el) => {
          el.textContent = this.save.muted ? 'Sound is off' : 'Sound is on';
          const use = el.parentElement?.querySelector('use');
          if (use) use.setAttribute('href', this.save.muted ? '#i-mute' : '#i-sound');
        });
        break;
      case 'buy-animal':
        this.buyAnimal(data.type);
        break;
      case 'buy-upgrade':
        this.buyUpgrade(data.key);
        break;
      case 'sell-item':
        this.sellItem(data.item);
        break;
      case 'craft':
        this.craftRecipe(data.recipe);
        break;
      case 'collect-craft':
        this.collectWorkshop();
        break;
      default:
        break;
    }
  },

  openDrawer(id) {
    if (this.screen !== 'playing' || this.modalOpen) return;
    if (this.activeDrawer === id) {
      this.closeDrawer();
      return;
    }
    this.closeDrawer();
    this.activeDrawer = id;
    const panel = $(id);
    if (!panel) return;
    panel.classList.remove('hidden');
    this.ui.scrim.classList.remove('hidden');
    if (id === 'shop-panel') this.renderShop();
    else if (id === 'market-panel') this.renderMarket();
    else if (id === 'kitchen-panel') this.renderKitchen();
    this.audio.play('click');
  },

  closeDrawer() {
    if (!this.ui) return;
    this.activeDrawer = null;
    ['shop-panel', 'market-panel', 'kitchen-panel'].forEach((id) => {
      const panel = $(id);
      if (panel) panel.classList.add('hidden');
    });
    this.ui.scrim.classList.add('hidden');
  },

  toggleSound() {
    this.save.muted = !this.save.muted;
    this.audio.setMuted(this.save.muted);
    if (!this.save.muted) {
      this.audio.ensure();
      this.audio.play('click');
      if (this.screen === 'playing') this.audio.startMusic();
    }
    this.persistSave();
    this.updateSoundUI();
    this.audio.play('click');
  },

  updateSoundUI() {
    if (!this.ui) return;
    const muted = this.save.muted;
    const u = this.ui;
    if (u.soundBtn) {
      const use = u.soundBtn.querySelector('use');
      if (use) use.setAttribute('href', muted ? '#i-mute' : '#i-sound');
      const label = u.soundBtn.querySelector('span:last-child');
      if (label) label.textContent = muted ? 'Muted' : 'Sound';
      u.soundBtn.classList.toggle('muted', muted);
      u.soundBtn.setAttribute('aria-label', muted ? 'Unmute sound' : 'Mute sound');
    }
    if (u.titleSound) {
      u.titleSound.innerHTML = `${icon(muted ? 'i-mute' : 'i-sound')} ${muted ? 'Sound off' : 'Sound on'}`;
    }
  },

  updateHUD(force = false) {
    if (!this.state || !this.ui) return;
    const s = this.state;
    const u = this.ui;
    const previous = this.prevCoins;
    u.coins.textContent = money(s.coins);
    u.feed.textContent = `${s.feed}`;
    u.store.textContent = `${this.invTotal()}/${s.capacity}`;
    u.timer.textContent = formatTime(s.timeLeft);
    u.timerChip.classList.toggle('warning', Number.isFinite(s.timeLeft) && s.timeLeft <= 30);
    u.feedChip.title = `Feed ${s.feed} / ${s.feedCap}`;
    u.storeChip.title = `Warehouse ${this.invTotal()} / ${s.capacity}`;
    if (u.shopCoins) u.shopCoins.textContent = money(s.coins);
    if (u.marketCoins) u.marketCoins.textContent = money(s.coins);
    const stock = this.invTotal();
    u.marketBadge.classList.toggle('hidden', stock <= 0);
    if (stock > 0) u.marketBadge.textContent = stock > 99 ? '99+' : stock;
    const kitchenBusy = Boolean(s.workshop.done);
    u.kitchenBadge.classList.toggle('hidden', !kitchenBusy);
    if (kitchenBusy) u.kitchenBadge.textContent = '!';
    if (force || previous == null) this.prevCoins = s.coins;
    if (previous != null && s.coins > previous) {
      u.coinChip.classList.remove('bump');
      void u.coinChip.offsetWidth;
      u.coinChip.classList.add('bump');
      setTimeout(() => u.coinChip.classList.remove('bump'), 430);
    }
    this.prevCoins = s.coins;
  },

  renderGoals() {
    if (!this.state || !this.ui) return;
    const s = this.state;
    const u = this.ui;
    if (s.level.freeplay) {
      u.goalList.innerHTML = `<div class="goal-row freeplay-goal"><span class="goal-check" style="background:#6a9b52;border-color:#4b733a">${icon('i-star', 'icon')}</span><span class="goal-label">No clock, no order. Build your dream farm.</span></div>`;
      this.updateGoals();
      return;
    }
    u.goalList.innerHTML = s.level.goals.map((goal, index) => `
      <div class="goal-row" data-goal="${index}">
        <span class="goal-check">${icon('i-check', 'icon')}</span>
        <span class="goal-label">${esc(goal.label)}</span>
        <span class="goal-count">0</span>
        <span class="goal-bar"><i style="width:0%"></i></span>
      </div>`).join('');
    this.updateGoals();
  },

  updateGoals() {
    if (!this.state || !this.ui || !this.level) return;
    if (this.level.freeplay) return;
    this.level.goals.forEach((goal, index) => {
      const row = this.ui.goalList.querySelector(`[data-goal="${index}"]`);
      if (!row) return;
      const p = this.goalProgress(goal);
      row.classList.toggle('done', p.done);
      row.querySelector('.goal-count').textContent = `${money(Math.min(p.current, p.target))}/${money(p.target)}`;
      row.querySelector('.goal-bar i').style.width = `${clamp((p.current / p.target) * 100, 0, 100)}%`;
    });
  },

  updateTutorialUI() {
    if (!this.ui) return;
    const s = this.state;
    const u = this.ui;
    document.querySelectorAll('.tool-btn.attention').forEach((el) => el.classList.remove('attention'));
    if (!s || this.screen !== 'playing' || this.isGameplayPaused()) {
      u.tutorial.classList.add('hidden');
      return;
    }
    let visible = false;
    let title = "Old Mac's tip";
    let text = '';
    if (s.level.tutorial) {
      if (!s.tutorialDismissed) {
        visible = true;
        text = this.tutorialText();
        if (s.tutorialStep >= 5) title = "You're a natural";
      }
    } else if (s.tipUntil != null) {
      visible = true;
      title = 'Today on the farm';
      text = s.level.tip;
    }
    if (!visible) {
      u.tutorial.classList.add('hidden');
      return;
    }
    u.tutorial.classList.remove('hidden');
    u.tutorialTitle.textContent = title;
    u.tutorialText.textContent = text;
    if (s.level.tutorial && s.tutorialStep === 4) u.marketBtn.classList.add('attention');
    else if (s.level.tutorial && s.tutorialStep === 0) u.toolbar.classList.remove('attention');
  },

  renderShop() {
    if (!this.state || !this.ui) return;
    const s = this.state;
    const u = this.ui;
    u.shopCoins.textContent = money(s.coins);
    u.animalShop.innerHTML = ['chicken', 'cow', 'sheep'].map((type) => {
      const def = ANIMALS[type];
      const max = s.level.maxAnimals[type] || 0;
      const have = s.animals[type].length;
      const locked = max <= 0;
      const full = have >= max && !locked;
      const poor = s.coins < def.price;
      let button = '';
      if (locked) button = `<button class="buy-btn" type="button" disabled>Lv ${def.unlock}</button>`;
      else if (full) button = `<button class="buy-btn maxed" type="button" disabled>Full</button>`;
      else button = `<button class="buy-btn" type="button" data-action="buy-animal" data-type="${type}" ${poor ? 'disabled' : ''}>${icon('i-coin')}${money(def.price)}</button>`;
      return `
        <div class="animal-card${locked ? ' locked' : ''}">
          <div class="animal-portrait"><canvas data-animal="${type}" width="136" height="112" aria-hidden="true"></canvas></div>
          <div class="animal-info">
            <b>${esc(def.name)} <em>${def.yield}× ${PRODUCTS[def.product].name.toLowerCase()}</em></b>
            <small>${esc(def.blurb)}</small>
            <div class="animal-count">${locked ? `Unlocks day ${def.unlock}` : `${have} / ${max} in the paddock`}</div>
          </div>
          ${button}
        </div>`;
    }).join('');
    u.upgradeShop.innerHTML = Object.values(UPGRADES).map((def) => {
      const owned = s.upgrades[def.key] || 0;
      const maxed = owned >= def.max;
      const locked = def.key === 'dog' && s.level.id < 2 && !s.level.freeplay;
      const poor = s.coins < def.price;
      let button = '';
      if (locked) button = `<button class="buy-btn" type="button" disabled>Lv 2</button>`;
      else if (maxed) button = `<button class="buy-btn maxed" type="button" disabled>Owned</button>`;
      else button = `<button class="buy-btn" type="button" data-action="buy-upgrade" data-key="${def.key}" ${poor ? 'disabled' : ''}>${icon('i-coin')}${money(def.price)}</button>`;
      return `
        <div class="upgrade-card">
          <span class="upgrade-icon">${icon(def.icon)}</span>
          <div class="upgrade-info"><b>${esc(def.name)} <i>${owned}/${def.max}</i></b><small>${esc(def.desc)}</small></div>
          ${button}
        </div>`;
    }).join('');
    u.buyFeed.disabled = s.coins < FEED_PRICE || s.feed + FEED_BAG > s.feedCap;
    this.drawShopPortraits();
  },

  drawShopPortraits() {
    if (!this.ui) return;
    const canvases = this.ui.animalShop.querySelectorAll('canvas[data-animal]');
    canvases.forEach((canvas) => {
      const type = canvas.dataset.animal;
      const ctx = canvas.getContext('2d');
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      const oldCtx = this.renderer.ctx;
      const oldTime = this.renderer.time;
      this.renderer.ctx = ctx;
      this.renderer.time = performance.now() / 1000 + 4;
      ctx.save();
      ctx.scale(2, 2);
      const grad = ctx.createRadialGradient(34, 34, 4, 34, 34, 30);
      grad.addColorStop(0, 'rgba(255,255,255,.5)');
      grad.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 68, 56);
      this.renderer.drawAnimal(type, 34, 48, type === 'chicken' ? 0.68 : 0.65, 3, 'idle', 1);
      ctx.restore();
      this.renderer.ctx = oldCtx;
      this.renderer.time = oldTime;
    });
  },

  renderMarket() {
    if (!this.state || !this.ui) return;
    const s = this.state;
    const u = this.ui;
    u.marketCoins.textContent = money(s.coins);
    let total = 0;
    u.marketList.innerHTML = PRODUCT_ORDER.map((key) => {
      const product = PRODUCTS[key];
      const qty = s.inv[key];
      const price = this.priceOf(key);
      total += qty * price;
      const pct = Math.round((s.marketMult[key] - 1) * 100);
      const trend = pct > 1 ? 'up' : pct < -1 ? 'down' : 'flat';
      const arrow = trend === 'up' ? '▲' : trend === 'down' ? '▼' : '•';
      return `
        <div class="market-row">
          <span class="product-icon">${icon(product.icon)}</span>
          <div class="product-meta"><b>${esc(product.name)} <span class="stock-pill">${qty}</span></b><small>${esc(product.blurb)}</small></div>
          <div class="price-cell"><b>${icon('i-coin')}${money(price)}</b><span class="trend ${trend}">${arrow} ${pct > 0 ? '+' : ''}${pct}%</span></div>
          <button class="sell-btn" type="button" data-action="sell-item" data-item="${key}" ${qty ? '' : 'disabled'}>Sell</button>
        </div>`;
    }).join('');
    u.stockValue.textContent = money(total);
    u.sellAll.disabled = total === 0;
    u.priceNote.textContent = `Values refresh in ${Math.ceil(s.marketTimer)}s`;
  },

  renderKitchen() {
    if (!this.state || !this.ui) return;
    const s = this.state;
    const u = this.ui;
    const workshop = s.workshop;
    if (workshop.job) {
      const job = workshop.job;
      const pct = clamp((job.progress / job.duration) * 100, 0, 100);
      u.craftStatus.innerHTML = `
        <div class="crafting">
          <div class="crafting-head"><span>${esc(job.name)} is cooking</span><span>${Math.ceil(job.duration - job.progress)}s</span></div>
          <div class="progress-track"><i style="width:${pct}%"></i></div>
        </div>`;
    } else if (workshop.done) {
      const product = PRODUCTS[workshop.done];
      u.craftStatus.innerHTML = `
        <div class="craft-done">
          ${icon(product.icon)} <span>${esc(product.name)} is ready!</span>
          <button class="craft-btn" type="button" data-action="collect-craft" style="margin-left:auto">Collect</button>
        </div>`;
    } else {
      u.craftStatus.innerHTML = '<div class="craft-empty">The kitchen is free. Pick a recipe below — time pauses while this panel is open.</div>';
    }
    u.recipeList.innerHTML = RECIPES.map((recipe) => {
      const output = PRODUCTS[recipe.output];
      const missing = Object.entries(recipe.inputs).some(([item, amount]) => s.inv[item] < amount);
      const disabled = Boolean(workshop.job || workshop.done || missing);
      const inputs = Object.entries(recipe.inputs).map(([item, amount]) => {
        const have = s.inv[item];
        return `<span class="input-pill${have < amount ? ' missing' : ''}">${icon(PRODUCTS[item].icon)}${have}/${amount}</span>`;
      }).join('');
      return `
        <div class="recipe-card">
          <span class="recipe-portrait">${icon(output.icon)}</span>
          <div class="recipe-info">
            <b>${esc(recipe.name)} <span>sells ~${money(output.base)}</span></b>
            <div class="recipe-inputs">${inputs}</div>
            <small>${esc(recipe.blurb)} · ${recipe.duration}s</small>
          </div>
          <button class="craft-btn" type="button" data-action="craft" data-recipe="${recipe.key}" ${disabled ? 'disabled' : ''}>Make</button>
        </div>`;
    }).join('');
  },

  updateTutorialButton() {
    this.updateTutorialUI();
  },

  showBearBanner() {
    if (!this.ui) return;
    this.ui.bearBanner.classList.remove('hidden');
    this.updateBearBanner();
  },

  hideBearBanner() {
    if (!this.ui) return;
    this.ui.bearBanner.classList.add('hidden');
  },

  updateBearBanner() {
    if (!this.ui || !this.state) return;
    const active = this.state.bears.some((b) => b.state === 'active' || b.state === 'enter');
    if (!active) {
      this.ui.bearBanner.classList.add('hidden');
      return;
    }
    this.ui.bearBanner.classList.remove('hidden');
    const span = this.ui.bearBanner.querySelector('span');
    if (span) {
      span.innerHTML = this.state.dogOwned
        ? '<b>Bear alert!</b> Biscuit is chasing it — tap the bear to help.'
        : '<b>Bear alert!</b> Tap the bear 3 times to shoo it away.';
    }
  },

  toast(text, type = '', iconName = '') {
    if (!this.ui) return;
    const el = document.createElement('div');
    el.className = `toast ${type}`.trim();
    el.innerHTML = `${iconName ? icon(iconName) : ''}<span>${esc(text)}</span>`;
    this.ui.toasts.appendChild(el);
    while (this.ui.toasts.children.length > 4) this.ui.toasts.firstElementChild.remove();
    setTimeout(() => {
      if (el.parentElement) el.remove();
    }, 2900);
  },

  flash(danger = false) {
    if (!this.ui) return;
    const el = this.ui.flash;
    el.classList.remove('flash', 'danger');
    void el.offsetWidth;
    el.classList.add(danger ? 'danger' : 'flash');
    setTimeout(() => el.classList.remove('flash', 'danger'), 700);
  },
};
