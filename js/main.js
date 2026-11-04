/* Harvest Hustle — UI controller, progression, and screen flow */

import { Game, formatTime } from './game.js';
import { AudioEngine } from './audio.js';
import {
  LEVELS, PRODUCTS, PRODUCT_ORDER, ANIMALS, FACTORIES, FACTORY_ORDER,
  UPGRADES, UPGRADE_ORDER, SAVE_KEY, STAR_TIMES, goalText, goalIcon, CROPS,
} from './data.js';
import { drawAnimal, drawProduct } from './art.js';

const $ = (sel) => document.querySelector(sel);
const $$ = (sel) => [...document.querySelectorAll(sel)];

const DEFAULT_SAVE = {
  stars: {}, best: {}, unlocked: 1, sound: true, music: true, seenHelp: false,
};

function loadSave() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return { ...DEFAULT_SAVE, stars: {}, best: {} };
    const s = JSON.parse(raw);
    return {
      ...DEFAULT_SAVE,
      ...s,
      stars: s.stars || {},
      best: s.best || {},
    };
  } catch {
    return { ...DEFAULT_SAVE, stars: {}, best: {} };
  }
}

let save = loadSave();
function persist() {
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch { /* storage may be unavailable */ }
}
function totalStars() {
  return Object.values(save.stars).reduce((a, b) => a + (b || 0), 0);
}

const audio = new AudioEngine();
audio.soundOn = save.sound !== false;
audio.musicOn = save.music !== false;

const canvas = $('#game');
const stage = $('#stage');
const game = new Game(canvas, stage, audio, {
  onToast: showToast,
  onHud: updateHud,
  onEnd: handleEnd,
  onHover: showHoverTip,
});

/* ------------------------------------------------------------------ screens */

const menuScreen = $('#menuScreen');
const levelScreen = $('#levelScreen');
const levelGrid = $('#levelGrid');
const briefing = $('#briefing');
const shopModal = $('#shopModal');
const pauseModal = $('#pauseModal');
const helpModal = $('#helpModal');
const endModal = $('#endModal');
const toasts = $('#toasts');
const hoverTip = $('#hoverTip');
const sidebar = $('#sidebar');

let shopOpen = false;
let pauseOpen = false;
let helpOpen = false;
let helpFrom = 'menu';
let briefingOpen = false;
let endOpen = false;
let shopTab = 'animals';
let briefingLevel = 1;
let briefingReturn = 'levels';
let lastHud = null;

function hideAllScreens() {
  menuScreen.classList.add('hidden');
  levelScreen.classList.add('hidden');
}
function closeAllModals() {
  shopOpen = false; pauseOpen = false; helpOpen = false; briefingOpen = false;
  shopModal.classList.add('hidden');
  pauseModal.classList.add('hidden');
  helpModal.classList.add('hidden');
  briefing.classList.add('hidden');
  endModal.classList.add('hidden');
  endOpen = false;
  hideTip();
  syncPause();
}
function showMenu() {
  closeAllModals();
  hideAllScreens();
  game.enterMenu();
  document.body.classList.add('menu-mode');
  document.body.classList.remove('sidebar-open');
  menuScreen.classList.remove('hidden');
  updateMenu();
}
function showLevelSelect() {
  closeAllModals();
  hideAllScreens();
  game.enterMenu();
  document.body.classList.add('menu-mode');
  document.body.classList.remove('sidebar-open');
  levelScreen.classList.remove('hidden');
  renderLevelGrid();
  window.scrollTo(0, 0);
}
function startLevel(n) {
  const idx = n - 1;
  if (!LEVELS[idx]) return;
  closeAllModals();
  hideAllScreens();
  document.body.classList.remove('menu-mode');
  document.body.classList.remove('sidebar-open');
  game.resize();
  game.startLevel(idx);
  game.setPaused(false);
  hideTip();
  window.scrollTo(0, 0);
}

function updateMenu() {
  const stars = totalStars();
  const completed = LEVELS.filter(l => (save.stars[l.n] || 0) > 0).length;
  const any = completed > 0;
  const label = $('#continueLabel');
  if (any) {
    const next = LEVELS.find(l => !save.stars[l.n]) || LEVELS[LEVELS.length - 1];
    label.textContent = `Continue · Level ${next.n}`;
    $('#btnContinue').dataset.level = String(next.n);
  } else {
    label.textContent = 'Start Farming';
    $('#btnContinue').dataset.level = '1';
  }
  const starsEl = $('#menuStars');
  starsEl.innerHTML = LEVELS.map(l => {
    const on = (save.stars[l.n] || 0) > 0;
    return `<svg class="${on ? 'on' : ''}"><use href="#i-star"/></svg>`;
  }).join('');
  $('#menuProgressText').textContent = completed
    ? `${stars} / 24 stars · ${completed} of 8 levels harvested`
    : 'No levels completed yet — your farm is waiting.';
  updateSoundUI();
}

/* --------------------------------------------------------------- level select */

const ACCENTS = ['#7aa84f', '#c9a14a', '#79a6b9', '#a17fb5', '#a28756', '#cf8d53', '#659a70', '#c56b52'];

function renderLevelGrid() {
  const total = totalStars();
  $('#totalStars').textContent = String(total);
  levelGrid.innerHTML = LEVELS.map(l => {
    const stars = save.stars[l.n] || 0;
    const locked = l.n > save.unlocked;
    const starHtml = [1, 2, 3].map(i => `<svg class="${i <= stars ? 'on' : ''}"><use href="#i-star"/></svg>`).join('');
    const best = save.best[l.n] || 0;
    const legend = l.n === 8 && stars > 0;
    return `
      <button class="level-card ${locked ? 'locked' : ''} ${legend ? 'legend' : ''}" data-level="${l.n}"
        style="--accent:${ACCENTS[(l.n - 1) % ACCENTS.length]}" ${locked ? 'disabled' : ''}>
        <div class="lc-top">
          <span class="level-num">LEVEL ${String(l.n).padStart(2, '0')}</span>
          <span class="level-stars">${starHtml}</span>
        </div>
        <h3>${l.title}</h3>
        <p class="lc-sub">${l.subtitle}</p>
        <div class="lc-meta">
          <span><svg><use href="#i-clock"/></svg>${formatTime(l.time)}</span>
          <span><svg><use href="#i-trophy"/></svg>${l.goals.length} objectives</span>
          ${best ? `<span><svg><use href="#i-coin"/></svg>Best $${best.toLocaleString('en-US')}</span>` : ''}
        </div>
        ${locked ? `<div class="lc-lock"><svg><use href="#i-lock"/></svg>Finish level ${l.n - 1}</div>` : ''}
      </button>`;
  }).join('');
}

levelGrid.addEventListener('click', (e) => {
  const card = e.target.closest('.level-card');
  if (!card || card.disabled) return;
  const n = Number(card.dataset.level);
  audio.unlock();
  audio.play('click');
  showBriefing(n, 'levels');
});
$('#btnLevelBack').addEventListener('click', showMenu);
$('#btnLevelSelect').addEventListener('click', () => { audio.unlock(); audio.play('click'); showLevelSelect(); });
$('#btnLevelMenu').addEventListener('click', showMenu);

/* ------------------------------------------------------------------ briefing */

function showBriefing(n, returnTo = 'levels') {
  const level = LEVELS[n - 1];
  if (!level) return;
  briefingLevel = n;
  briefingReturn = returnTo;
  $('#briefLevel').textContent = `LEVEL ${level.n}`;
  $('#briefTitle').textContent = level.title;
  $('#briefSub').textContent = level.subtitle;
  $('#briefTime').textContent = formatTime(level.time);
  $('#briefMoney').textContent = `$${level.money}`;
  $('#briefFeed').textContent = String(level.feed);
  $('#briefTip').textContent = level.tip;

  const ul = $('#briefGoals');
  ul.innerHTML = '';
  for (const g of level.goals) {
    const li = document.createElement('li');
    const icon = document.createElement('span');
    icon.className = 'brief-goal-ico';
    const gi = goalIcon(g);
    if (PRODUCTS[gi]) {
      icon.appendChild(makeCanvas(22, 22, (ctx, w, h) => drawProductThumb(ctx, gi, w, h, 0.74)));
    } else {
      icon.innerHTML = `<svg><use href="#i-${gi === 'coin' ? 'coin' : gi}"/></svg>`;
    }
    li.appendChild(icon);
    const span = document.createElement('span');
    span.textContent = goalText(g);
    li.appendChild(span);
    ul.appendChild(li);
  }
  const unlocks = $('#briefUnlocks');
  unlocks.innerHTML = (level.unlocks || []).map(u => `<span class="unlock-chip"><svg><use href="#i-check"/></svg>${u}</span>`).join('');

  briefingOpen = true;
  hideTip();
  briefing.classList.remove('hidden');
  syncPause();
  audio.play('click');
}
function closeBriefing() {
  briefing.classList.add('hidden');
  briefingOpen = false;
  if (briefingReturn === 'menu' && levelScreen.classList.contains('hidden') === false) {
    // no-op; keep the map visible
  }
  syncPause();
}

$('#btnBriefStart').addEventListener('click', () => { audio.unlock(); audio.play('click'); startLevel(briefingLevel); });
$('#btnBriefBack').addEventListener('click', closeBriefing);
$('#btnBriefClose').addEventListener('click', closeBriefing);

/* ---------------------------------------------------------------------- HUD */

const goalRows = [];
let goalLevel = 0;
const goodsTiles = new Map();
let tipText = '';
let lastGoodsTag = '';

function moneyText(n) {
  return `$${Math.max(0, Math.floor(n)).toLocaleString('en-US')}`;
}

function updateHud(h) {
  if (!h) { lastHud = null; return; }
  lastHud = h;
  $('#moneyVal').textContent = moneyText(h.money);
  $('#feedVal').textContent = `${h.feed} / ${h.feedCap}`;
  $('#storeVal').textContent = `${h.storage} / ${h.storageCap}`;
  $('#levelBadge').textContent = `LEVEL ${h.levelN}`;
  $('#levelName').textContent = h.levelTitle;
  $('#timerVal').textContent = h.timer;
  $('#timerFill').style.width = `${Math.max(0, Math.min(1, h.timeRatio)) * 100}%`;
  $('#timerVal').parentElement.parentElement.classList.toggle('timer-danger', h.timeLeft <= 15);

  const done = h.goals.filter(g => g.done).length;
  $('#goalCount').textContent = `${done}/${h.goals.length}`;
  $('#goalCount').classList.toggle('ready', done === h.goals.length);

  updateGoals(h);

  // finish
  const finish = $('#btnFinish');
  finish.disabled = !h.completed;
  finish.classList.toggle('ready', h.completed);
  finish.title = h.completed ? 'Finish level and bank your stars (Enter)' : 'Complete all objectives to finish';

  // speed
  const speed = $('#btnSpeed');
  speed.textContent = `${h.speed}×`;
  speed.classList.toggle('fast', h.speed > 1);

  // truck panel
  const badge = $('#truckBadge');
  badge.textContent = h.truck.ready ? 'HERE' : h.truck.state === 'away' ? 'AWAY' : h.truck.state === 'arriving' ? 'ARRIVING' : 'LEAVING';
  badge.classList.toggle('ready', h.truck.ready);
  badge.classList.toggle('waiting', h.truck.ready);
  $('#truckStatus').textContent = h.truck.ready ? `Waiting — ${h.truck.label.replace('Waiting ', '')} left` : h.truck.label;
  $('#truckMeta').textContent = h.truck.ready
    ? `${h.truck.units} goods · capacity ${h.truck.cap}`
    : `Capacity ${h.truck.cap} goods · full price`;
  const truckBtn = $('#btnTruckSell');
  truckBtn.disabled = !h.truck.ready;
  truckBtn.classList.toggle('ready', h.truck.ready && h.truck.units > 0);
  $('#truckValue').textContent = h.truck.ready ? moneyText(h.truck.value) : '—';
  truckBtn.querySelector('span').textContent = h.truck.ready && h.truck.units === 0 ? 'No goods to sell' : 'Sell truckload';

  // storage + goods
  $('#goodsTag').textContent = `${h.storage}/${h.storageCap}`;
  updateGoods(h);

  const quick = $('#btnQuickSale');
  quick.disabled = h.quickUnits <= 0;
  $('#quickValue').textContent = moneyText(h.quickValue);

  // tip
  if (h.tip !== tipText) {
    tipText = h.tip;
    $('#tipBox').querySelector('p').textContent = h.tip;
  }

  // tools
  $$('.tool-btn').forEach(b => {
    const t = b.dataset.tool;
    b.classList.toggle('active', h.selectedTool === t);
    const locked = t !== 'water' && !h.seeds.includes(t);
    b.classList.toggle('locked', locked);
    b.disabled = locked;
    if (t === 'wheat') b.title = locked ? 'Wheat unlocks in level 2' : 'Wheat seed (2)';
  });

  // sound / shop state
  updateSoundUI();
  if (shopOpen) updateShopMoney(h.money);
  if (pauseOpen) renderPauseStats();
}

function updateGoals(h) {
  const list = $('#goalList');
  if (goalLevel !== h.levelN || goalRows.length !== h.goals.length) {
    goalLevel = h.levelN;
    goalRows.length = 0;
    list.innerHTML = '';
    for (const g of h.goals) {
      const row = document.createElement('div');
      row.className = 'goal-row';
      const icon = document.createElement('div');
      icon.className = 'goal-icon';
      if (PRODUCTS[g.icon]) {
        icon.appendChild(makeCanvas(28, 28, (ctx, w, hh) => drawProductThumb(ctx, g.icon, w, hh, 0.82)));
      } else {
        icon.innerHTML = `<svg><use href="#i-${g.icon === 'coin' ? 'coin' : g.icon}"/></svg>`;
      }
      const main = document.createElement('div');
      main.className = 'goal-main';
      const txt = document.createElement('span');
      txt.className = 'goal-text';
      txt.textContent = g.text;
      const bar = document.createElement('div');
      bar.className = 'goal-bar';
      const fill = document.createElement('i');
      bar.appendChild(fill);
      main.append(txt, bar);
      const cnt = document.createElement('span');
      cnt.className = 'goal-count';
      row.append(icon, main, cnt);
      list.appendChild(row);
      goalRows.push({ row, txt, fill, cnt, text: g.text });
    }
  }
  h.goals.forEach((g, i) => {
    const r = goalRows[i];
    if (!r) return;
    if (r.text !== g.text) { r.txt.textContent = g.text; r.text = g.text; }
    const shown = g.current >= 1000 ? moneyText(g.current) : Math.floor(g.current);
    const target = g.target >= 1000 ? moneyText(g.target) : g.target;
    r.cnt.textContent = g.icon === 'coin' ? `${shown}/${target}` : `${Math.min(g.current, g.target)}/${g.target}`;
    r.fill.style.width = `${Math.min(100, (g.current / g.target) * 100)}%`;
    r.row.classList.toggle('done', g.done);
  });
}

function updateGoods(h) {
  const grid = $('#goodsGrid');
  let empty = grid.querySelector('.empty-goods');
  const present = new Set(h.goods.map(g => g.key));
  // remove stale tiles for a new level or sale
  for (const [key, tile] of goodsTiles) {
    if (!present.has(key) && tile.parentElement) {
      tile.remove();
      goodsTiles.delete(key);
    }
  }
  if (h.goods.length === 0) {
    if (!empty) {
      empty = document.createElement('div');
      empty.className = 'empty-goods';
      empty.textContent = 'Harvest and collect goods to fill the barn.';
      grid.appendChild(empty);
    }
    return;
  }
  if (empty) { empty.remove(); }
  for (const g of h.goods) {
    let tile = goodsTiles.get(g.key);
    if (!tile) {
      tile = document.createElement('div');
      tile.className = 'good-tile';
      tile.title = PRODUCTS[g.key].name;
      tile.appendChild(makeCanvas(24, 24, (ctx, w, hh) => drawProductThumb(ctx, g.key, w, hh, 0.68)));
      const b = document.createElement('b');
      tile.appendChild(b);
      grid.appendChild(tile);
      goodsTiles.set(g.key, tile);
    }
    const b = tile.querySelector('b');
    if (b.textContent !== String(g.count)) b.textContent = String(g.count);
  }
  // keep empty message if it somehow remains
  if (grid.querySelector('.empty-goods') && h.goods.length) grid.querySelector('.empty-goods').remove();
}

/* ------------------------------------------------------------------ tooltips */

function showHoverTip(info, clientX, clientY) {
  if (!info) { hideTip(); return; }
  if (window.matchMedia('(hover: none)').matches) { hideTip(); return; }
  hoverTip.innerHTML = '';
  const b = document.createElement('b');
  b.textContent = info.title;
  const s = document.createElement('span');
  s.textContent = info.desc;
  hoverTip.append(b, s);
  const x = Math.max(136, Math.min(window.innerWidth - 136, clientX));
  const below = clientY < 110;
  hoverTip.style.left = `${x}px`;
  hoverTip.style.top = `${clientY}px`;
  hoverTip.classList.toggle('below', below);
  hoverTip.classList.remove('hidden');
}
function hideTip() { hoverTip.classList.add('hidden'); }

/* -------------------------------------------------------------------- toasts */

let lastToast = { msg: '', at: 0 };
function showToast(msg, tone = 'info') {
  if (!msg) return;
  const now = performance.now();
  if (lastToast.msg === msg && now - lastToast.at < 800) return;
  lastToast = { msg, at: now };
  const el = document.createElement('div');
  el.className = `toast ${tone}`;
  el.textContent = msg;
  toasts.appendChild(el);
  while (toasts.children.length > 4) toasts.firstElementChild.remove();
  setTimeout(() => {
    el.classList.add('out');
    setTimeout(() => el.remove(), 280);
  }, 3200);
}

/* ---------------------------------------------------------------------- shop */

function openShop(tab = 'animals') {
  if (game.screen !== 'playing') return;
  if (endOpen) return;
  shopTab = tab;
  shopOpen = true;
  hideTip();
  shopModal.classList.remove('hidden');
  renderShop();
  syncPause();
  audio.play('click');
}
function closeShop() {
  shopOpen = false;
  shopModal.classList.add('hidden');
  syncPause();
}
function updateShopMoney(money) {
  const el = $('#shopMoney');
  if (el) el.textContent = moneyText(money);
}
function renderShop() {
  const money = game.money || 0;
  updateShopMoney(money);
  $$('#shopTabs button').forEach(b => b.classList.toggle('active', b.dataset.tab === shopTab));
  const body = $('#shopBody');
  if (shopTab === 'animals') renderAnimalsTab(body);
  else if (shopTab === 'upgrades') renderUpgradesTab(body);
  else renderRecipesTab(body);
  $('#shopFootInfo').textContent = `Pasture ${game.animals.length}/${game.pastureSlots} · Storage ${game.storageUsed()}/${game.storeCap} · Feed ${game.feed}/${game.feedCap}`;
}
function renderAnimalsTab(body) {
  const maxLevel = game.levelIndex + 1;
  const slotsFull = game.animals.length >= game.pastureSlots;
  body.innerHTML = `<div class="shop-grid">${Object.entries(ANIMALS).map(([type, cfg]) => {
    const locked = cfg.unlock > maxLevel;
    const owned = game.animals.filter(a => a.type === type).length;
    const canBuy = !locked && !slotsFull;
    return `
      <article class="shop-animal ${locked ? 'locked' : ''}" data-animal="${type}">
        <div class="shop-thumb" data-thumb="${type}"></div>
        <div class="shop-animal-body">
          <h4>${cfg.name} ${owned ? `<span class="owned-badge">${owned} owned</span>` : ''}</h4>
          <p>${cfg.desc}</p>
          <div class="buy-row">
            <span class="price-tag"><svg><use href="#i-coin"/></svg>${cfg.cost}</span>
            ${locked
              ? `<span class="shop-lock-note"><svg style="width:11px;height:11px;display:inline;vertical-align:-1px"><use href="#i-lock"/></svg> Unlocks level ${cfg.unlock}</span>`
              : `<button class="buy-btn" data-buy-animal="${type}" ${canBuy ? '' : 'disabled'}>${slotsFull ? 'Pasture full' : 'Buy animal'}</button>`}
          </div>
        </div>
      </article>`;
  }).join('')}</div>`;
  $$('#shopBody [data-thumb]').forEach(el => {
    const type = el.dataset.thumb;
    el.appendChild(makeCanvas(90, 64, (ctx, w, h) => drawAnimalThumb(ctx, type, w, h)));
  });
}
function renderUpgradesTab(body) {
  body.innerHTML = `<div class="upgrade-list">${UPGRADE_ORDER.map(key => {
    const cfg = UPGRADES[key];
    const lv = game.upgrades[key] || 0;
    const maxed = lv >= cfg.max;
    const cost = maxed ? 0 : cfg.costs[lv];
    const pips = Array.from({ length: cfg.max }, (_, i) => `<i class="${i < lv ? 'on' : ''}"></i>`).join('');
    return `
      <div class="upgrade-row">
        <div class="upg-ico"><svg><use href="#i-${cfg.icon}"/></svg></div>
        <div class="upg-body">
          <h4>${cfg.name}<span class="pips">${pips}</span></h4>
          <p>${cfg.desc} <b>${cfg.effect}</b></p>
        </div>
        <div class="upg-action">
          ${maxed ? '<span class="maxed">MAXED</span>' : `<small>Level ${lv + 1}</small><button class="buy-btn" data-buy-upgrade="${key}">$${cost}</button>`}
        </div>
      </div>`;
  }).join('')}</div>`;
}
function renderRecipesTab(body) {
  const maxLevel = game.levelIndex + 1;
  body.innerHTML = `<div class="recipe-list">${FACTORY_ORDER.map(id => {
    const f = FACTORIES[id];
    const locked = f.unlock > maxLevel;
    const inputs = Object.entries(f.inputs).map(([k, n]) => `${n} ${PRODUCTS[k].short.toLowerCase()}`).join(' + ');
    const total = f.out * PRODUCTS[f.product].price;
    return `
      <div class="recipe-row ${locked ? 'locked' : ''}" data-recipe="${id}">
        <div class="recipe-ico" data-recipe-thumb="${f.product}"></div>
        <div class="recipe-body">
          <h4>${f.name} <span style="font-size:8.5px;color:#9a7951;font-weight:600">${locked ? `(unlocks level ${f.unlock})` : ''}</span></h4>
          <p>${inputs} → <b>${f.out} ${PRODUCTS[f.product].name.toLowerCase()}</b> · ${f.time}s</p>
        </div>
        <div class="recipe-value">$${total}<small>per batch</small></div>
      </div>`;
  }).join('')}</div>
  <div style="margin-top:12px;padding:10px 12px;border-radius:10px;background:rgba(140,104,60,.08);border:1px solid rgba(140,104,60,.14);font-size:9.5px;line-height:1.5;color:#755938">
    <b style="color:#4b341c">Market prices:</b> ${PRODUCT_ORDER.map(k => `${PRODUCTS[k].short} $${PRODUCTS[k].price}`).join(' · ')}
  </div>`;
  $$('#shopBody [data-recipe-thumb]').forEach(el => {
    const key = el.dataset.recipeThumb;
    el.appendChild(makeCanvas(34, 34, (ctx, w, h) => drawProductThumb(ctx, key, w, h, 0.82)));
  });
}

$('#shopTabs').addEventListener('click', (e) => {
  const b = e.target.closest('button[data-tab]');
  if (!b) return;
  shopTab = b.dataset.tab;
  audio.play('click');
  renderShop();
});
$('#shopBody').addEventListener('click', (e) => {
  const animalBtn = e.target.closest('[data-buy-animal]');
  if (animalBtn) {
    const r = game.buyAnimal(animalBtn.dataset.buyAnimal);
    renderShop();
    updateHudFromGame();
    return;
  }
  const upBtn = e.target.closest('[data-buy-upgrade]');
  if (upBtn) {
    const r = game.buyUpgrade(upBtn.dataset.buyUpgrade);
    renderShop();
    updateHudFromGame();
  }
});
$('#btnShopClose').addEventListener('click', closeShop);
$('#btnShop').addEventListener('click', () => openShop('animals'));
$('#btnShopSide').addEventListener('click', () => openShop('animals'));

function updateHudFromGame() {
  game.emitHud(true);
}

/* -------------------------------------------------------------------- pause */

function openPause() {
  if (game.screen !== 'playing' || endOpen) return;
  if (shopOpen) closeShop();
  pauseOpen = true;
  hideTip();
  renderPauseStats();
  pauseModal.classList.remove('hidden');
  syncPause();
  audio.play('click');
}
function closePause() {
  pauseOpen = false;
  pauseModal.classList.add('hidden');
  syncPause();
}
function renderPauseStats() {
  const box = $('#pauseStats');
  if (!box) return;
  const time = lastHud ? lastHud.timer : formatTime(game.timeLeft || 0);
  const goods = lastHud ? lastHud.storage : game.storageUsed();
  const earned = lastHud ? lastHud.money : game.money;
  box.innerHTML = `
    <div>Time left<b>${time}</b></div>
    <div>In the barn<b>${goods}</b></div>
    <div>Cash<b>${moneyText(earned)}</b></div>`;
}
$('#btnPause').addEventListener('click', () => { if (pauseOpen) closePause(); else openPause(); });
$('#btnResume').addEventListener('click', closePause);
$('#btnPauseRestart').addEventListener('click', () => {
  const n = game.levelIndex + 1;
  closePause();
  startLevel(n);
});
$('#btnPauseQuit').addEventListener('click', () => {
  closePause();
  showLevelSelect();
});
$('#btnPauseHelp').addEventListener('click', () => openHelp('pause'));

/* --------------------------------------------------------------------- help */

function openHelp(from = 'menu') {
  helpFrom = from;
  helpOpen = true;
  hideTip();
  helpModal.classList.remove('hidden');
  syncPause();
  audio.play('click');
}
function closeHelp() {
  helpOpen = false;
  helpModal.classList.add('hidden');
  syncPause();
}
$('#btnHelp').addEventListener('click', () => openHelp('toolbar'));
$('#btnHelpMenu').addEventListener('click', () => openHelp('menu'));
$('#btnHelpClose').addEventListener('click', closeHelp);
$('#btnHelpDone').addEventListener('click', closeHelp);

/* -------------------------------------------------------------------- sound */

function updateSoundUI() {
  const b = $('#btnSound');
  if (b) {
    b.innerHTML = `<svg><use href="#i-${save.sound ? 'sound' : 'mute'}"/></svg>`;
    b.title = save.sound ? 'Mute sound (M)' : 'Unmute sound (M)';
    b.style.opacity = save.sound ? '1' : '.62';
  }
  const ts = $('#btnToggleSound .toggle-state');
  if (ts) { ts.textContent = save.sound ? 'ON' : 'OFF'; ts.classList.toggle('off', !save.sound); }
  const tm = $('#btnToggleMusic .toggle-state');
  if (tm) { tm.textContent = save.music ? 'ON' : 'OFF'; tm.classList.toggle('off', !save.music); }
}
function toggleSound() {
  audio.unlock();
  save.sound = !save.sound;
  audio.setSound(save.sound);
  updateSoundUI();
  persist();
  if (save.sound) audio.play('click');
}
function toggleMusic() {
  audio.unlock();
  save.music = !save.music;
  audio.setMusic(save.music);
  updateSoundUI();
  persist();
}
$('#btnSound').addEventListener('click', toggleSound);
$('#btnToggleSound').addEventListener('click', toggleSound);
$('#btnToggleMusic').addEventListener('click', toggleMusic);

/* ------------------------------------------------------------------ sync pause */

function syncPause() {
  if (game.screen !== 'playing') return;
  const shouldPause = shopOpen || pauseOpen || helpOpen;
  if (game.paused !== shouldPause) game.setPaused(shouldPause);
}

/* ------------------------------------------------------------------- toolbar */

$$('.tool-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    if (game.screen !== 'playing' || game.paused) return;
    audio.unlock();
    game.selectTool(btn.dataset.tool);
  });
});
$('#btnSow').addEventListener('click', () => { if (!game.paused) game.sowAll(); });
$('#btnFeed').addEventListener('click', () => { if (!game.paused) game.feedAll(); });
$('#btnCollect').addEventListener('click', () => { if (!game.paused) game.collectAll(); });
$('#btnMarket').addEventListener('click', () => { if (!game.paused) game.quickSell(); });
$('#btnQuickSale').addEventListener('click', () => { if (!game.paused) game.quickSell(); });
$('#btnTruckSell').addEventListener('click', () => { if (!game.paused) game.sellTruck(); });
$('#btnFinish').addEventListener('click', () => { if (!game.paused) game.finishLevel(); });
$('#btnSpeed').addEventListener('click', () => {
  audio.play('click');
  game.setSpeed(game.speed === 1 ? 2 : 1);
});
$('#btnGoals').addEventListener('click', () => {
  document.body.classList.toggle('sidebar-open');
  audio.play('click');
});
$('#btnSidebarClose').addEventListener('click', () => {
  document.body.classList.remove('sidebar-open');
  audio.play('click');
});
stage.addEventListener('pointerdown', () => {
  if (window.innerWidth <= 820) document.body.classList.remove('sidebar-open');
}, { passive: true });

/* -------------------------------------------------------------------- level end */

function recordWin(result) {
  const n = result.level.n;
  save.stars[n] = Math.max(save.stars[n] || 0, result.stars);
  save.best[n] = Math.max(save.best[n] || 0, Math.floor(result.earned || 0));
  save.unlocked = Math.max(save.unlocked || 1, Math.min(LEVELS.length, n + 1));
  persist();
}
function handleEnd(result) {
  if (result.win) recordWin(result);
  endOpen = true;
  renderEnd(result);
  endModal.classList.remove('hidden');
  hideTip();
}
function renderEnd(result) {
  const card = $('#endCard');
  const n = result.level.n;
  const next = LEVELS[n]; // next level (index n)
  if (result.win) {
    card.className = 'modal end-modal win';
    const stars = [1, 2, 3].map(i => `<span class="end-star ${i <= result.stars ? 'on' : 'star-empty'}"><svg><use href="#i-star"/></svg></span>`).join('');
    const threshold = result.stars === 1
      ? 'Finish with more time left to earn extra stars.'
      : result.stars === 2
        ? `Leave ${Math.round(STAR_TIMES.three * 100)}% of the timer on the clock for three stars.`
        : 'Perfect pacing — three stars!';
    const complete = n === LEVELS.length;
    const allDone = totalStars() >= LEVELS.length * 3;
    card.innerHTML = `
      <span class="end-kicker">${complete ? (allDone ? 'Valley legend' : 'Final harvest') : `Level ${n} complete`}</span>
      <h2>${complete ? (allDone ? 'The valley is yours!' : 'Grand Harvest saved!') : 'Beautiful harvest!'}</h2>
      <p class="end-sub">${complete ? 'You finished the campaign. Replay levels for three stars and bigger paydays.' : 'The truck is loaded and the barn is proud. Your next farm adventure awaits.'}</p>
      <div class="end-stars">${stars}</div>
      <div class="end-results">
        <div>Earned<b>${moneyText(result.earned)}</b></div>
        <div>Goods sold<b>${result.sold}</b></div>
        <div>Time left<b>${formatTime(result.timeLeft)}</b></div>
      </div>
      <div class="end-actions">
        ${complete
          ? `<button class="btn btn-primary" id="btnEndReplay">Replay Grand Harvest <svg><use href="#i-arrow"/></svg></button>`
          : `<button class="btn btn-primary" id="btnEndNext">Next: ${next.title} <svg><use href="#i-arrow"/></svg></button>`}
        <div class="row">
          <button class="btn btn-ghost" id="btnEndReplaySmall"><svg><use href="#i-arrow"/></svg> Replay level</button>
          <button class="btn btn-ghost" id="btnEndMap"><svg><use href="#i-trophy"/></svg> Level map</button>
        </div>
      </div>
      <p class="end-note">${threshold} ${result.stars < 3 ? 'Stars are based on time remaining.' : ''}</p>`;
    const nextBtn = $('#btnEndNext');
    if (nextBtn) nextBtn.addEventListener('click', () => {
      endOpen = false;
      endModal.classList.add('hidden');
      showBriefing(n + 1, 'levels');
    });
    const replay = $('#btnEndReplay') || $('#btnEndReplaySmall');
    if (replay) replay.addEventListener('click', () => {
      endOpen = false;
      endModal.classList.add('hidden');
      startLevel(n);
    });
    const small = $('#btnEndReplaySmall');
    if (small) small.addEventListener('click', () => {
      endOpen = false;
      endModal.classList.add('hidden');
      startLevel(n);
    });
    $('#btnEndMap').addEventListener('click', () => {
      endOpen = false;
      endModal.classList.add('hidden');
      showLevelSelect();
    });
  } else {
    card.className = 'modal end-modal lose';
    const goals = result.level.goals.map(g => {
      const current = g.type === 'earn' ? result.earned : g.type === 'sell' ? result.sold : g.type === 'collect' ? (result.collected[g.product] || 0) : (result.produced[g.product] || 0);
      const target = g.type === 'earn' ? g.amount : g.count;
      const done = current >= target;
      return `<div class="end-goal ${done ? 'done' : ''}"><span>${goalText(g)}</span><b>${Math.min(current, target)}/${target}</b></div>`;
    }).join('');
    card.innerHTML = `
      <span class="end-kicker">Time's up</span>
      <h2>The sun has set</h2>
      <p class="end-sub">The truck has gone home, but your farm is still standing. Try a different mix of animals, crops, and upgrades.</p>
      <div class="end-goals">${goals}</div>
      <div class="end-results">
        <div>Earned<b>${moneyText(result.earned)}</b></div>
        <div>Goods sold<b>${result.sold}</b></div>
        <div>Money<b>${moneyText(result.money)}</b></div>
      </div>
      <div class="end-actions">
        <button class="btn btn-primary" id="btnEndRetry">Try again <svg><use href="#i-arrow"/></svg></button>
        <div class="row">
          <button class="btn btn-ghost" id="btnEndMap"><svg><use href="#i-trophy"/></svg> Level map</button>
          <button class="btn btn-ghost" id="btnEndMenu"><svg><use href="#i-back"/></svg> Main menu</button>
        </div>
      </div>
      <p class="end-note">Tip: buy animals early and keep factories supplied. The market truck pays full price — the quick sale only pays 65%.</p>`;
    $('#btnEndRetry').addEventListener('click', () => {
      endOpen = false;
      endModal.classList.add('hidden');
      startLevel(n);
    });
    $('#btnEndMap').addEventListener('click', () => {
      endOpen = false;
      endModal.classList.add('hidden');
      showLevelSelect();
    });
    $('#btnEndMenu').addEventListener('click', () => {
      endOpen = false;
      endModal.classList.add('hidden');
      showMenu();
    });
  }
}

/* ------------------------------------------------------------------- keyboard */

document.addEventListener('keydown', (e) => {
  if (e.repeat) return;
  if (e.key === 'Escape') {
    if (helpOpen) { closeHelp(); e.preventDefault(); return; }
    if (shopOpen) { closeShop(); e.preventDefault(); return; }
    if (pauseOpen) { closePause(); e.preventDefault(); return; }
    if (briefingOpen) { closeBriefing(); e.preventDefault(); return; }
    if (!levelScreen.classList.contains('hidden')) { showMenu(); e.preventDefault(); return; }
    if (document.body.classList.contains('sidebar-open')) { document.body.classList.remove('sidebar-open'); return; }
    if (game.screen === 'playing' && !game.paused) { openPause(); e.preventDefault(); }
    return;
  }
  if (endOpen) return;
  if (e.key === ' ' || e.code === 'Space') {
    if (game.screen === 'playing' && !shopOpen && !helpOpen) {
      if (pauseOpen) closePause(); else openPause();
      e.preventDefault();
    }
    return;
  }
  if (briefingOpen && e.key === 'Enter') { startLevel(briefingLevel); return; }
  if (game.screen !== 'playing' || game.paused || shopOpen || helpOpen) return;
  const k = e.key.toLowerCase();
  if (k === '1') game.selectTool('grass');
  else if (k === '2') game.selectTool('wheat');
  else if (k === '3') game.selectTool('water');
  else if (k === 'a') game.sowAll();
  else if (k === 'f') game.feedAll();
  else if (k === 'c') game.collectAll();
  else if (k === 's') openShop('animals');
  else if (k === 'q') game.quickSell();
  else if (k === 't') game.sellTruck();
  else if (k === 'm') toggleSound();
  else if (e.key === 'Enter') game.finishLevel();
  else return;
  e.preventDefault();
});

/* ------------------------------------------------------------------ thumbnail */

function makeCanvas(w, h, draw) {
  const c = document.createElement('canvas');
  const scale = 2;
  c.width = Math.round(w * scale);
  c.height = Math.round(h * scale);
  const ctx = c.getContext('2d');
  ctx.scale(scale, scale);
  draw(ctx, w, h);
  return c;
}
function drawProductThumb(ctx, key, w, h, scale = 0.8) {
  const cfg = PRODUCTS[key];
  const s = key === 'oil' ? scale * 0.78 : scale;
  drawProduct(ctx, key, w / 2, h * 0.78, s, 0, { bob: false });
}
function drawAnimalThumb(ctx, type, w, h) {
  const s = { chicken: 1.05, cow: 0.68, sheep: 0.8, pig: 0.82 }[type] || 0.8;
  drawAnimal(ctx, type, w / 2, h * 0.9, { time: 0, state: 'hungry', phase: 0, scale: s });
}

/* --------------------------------------------------------------------- boot */

document.addEventListener('pointerdown', () => audio.unlock(), { once: true, passive: true });
document.addEventListener('pointerdown', hideTip, { passive: true });

$('#btnContinue').addEventListener('click', () => {
  audio.unlock(); audio.play('click');
  const n = Number($('#btnContinue').dataset.level || 1);
  showBriefing(n, 'menu');
});

// Keep the continue target fresh
setInterval(() => {
  if (document.body.classList.contains('menu-mode') && !menuScreen.classList.contains('hidden')) updateMenu();
}, 1500);

updateMenu();
updateSoundUI();
// seed the menu with the saved settings before any audio starts
audio.soundOn = save.sound !== false;
audio.musicOn = save.music !== false;
showMenu();

// Expose a small debug/automation surface for testing and curious players.
window.__harvest = {
  game,
  save,
  get hud() { return lastHud; },
  startLevel: (n) => startLevel(n),
  showLevelSelect,
  showMenu,
  openShop,
  closeShop,
  get shopOpen() { return shopOpen; },
  get saveData() { return save; },
};
