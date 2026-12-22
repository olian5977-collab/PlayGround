/* Happy Farm: Ultimate Farmer — HUD updater and in-game panels (shop, barn, truck, cages, factory, animal) */
(function () {
  'use strict';
  const HF = (window.HF = window.HF || {});
  const UI = (HF.UI = HF.UI || {});
  const C = HF.Catalog;
  const U = HF.Utils;
  const Inv = HF.Inv;
  const t = (s, v) => HF.t(s, v);
  const esc = UI.esc;

  function cssEsc(v) { return String(v).replace(/[^a-zA-Z0-9_-]/g, ''); }
  function coin(n) { return UI.coinTag(n); }
  function modal(cls, inner) {
    return `<div class="modal ${cls}" role="dialog" aria-modal="true">${inner}</div>`;
  }
  function pill(text, cls) { return `<span class="pill ${cls || ''}">${text}</span>`; }
  function bar(pct, cls) {
    const p = Math.max(0, Math.min(100, pct || 0));
    return `<span class="progress-track ${cls || ''}"><i style="width:${p}%"></i></span>`;
  }

  /* ───────────────────────── HUD ───────────────────────── */
  let lastObjSig = '';
  let lastBadge = {};

  function setText(id, text) {
    const el = document.getElementById(id);
    if (el && el.textContent !== text) el.textContent = text;
  }

  UI.updateHUD = function (app) {
    const p = app.profile;
    const rt = p && p.activeLevel;
    const lvl = rt ? HF.Levels.getLevel(p.activeLevelId) : null;
    if (!p || !rt || !lvl) return;
    const farm = p.farm;
    const up = farm.upgrades;

    setText('hud-lv', `Lv ${lvl.id}`);
    setText('hud-level-name', C.loc(lvl, 'name'));
    setText('hud-coins-val', U.fmt(p.wallet || 0));
    setText('hud-timer', U.formatTime(rt.timeLeft));
    const wrap = document.getElementById('hud-timer-wrap');
    if (wrap) wrap.classList.toggle('low', rt.timeLeft <= Math.min(30, rt.timeLimit * 0.18));
    const fill = document.getElementById('hud-timer-fill');
    if (fill) fill.style.width = `${Math.max(0, Math.min(100, (rt.timeLeft / Math.max(1, rt.timeLimit)) * 100))}%`;

    // Objectives
    const sig = lvl.objectives.map((o, i) => {
      const v = HF.Objectives.value(o, p);
      return `${i}:${Math.min(v, o.target)}:${rt.objectiveDone[i] ? 1 : 0}`;
    }).join('|') + '|' + HF.I18n.lang();
    if (sig !== lastObjSig) {
      lastObjSig = sig;
      const list = document.getElementById('objectives-list');
      if (list) {
        list.innerHTML = lvl.objectives.map((o, i) => {
          const val = Math.min(o.target, HF.Objectives.value(o, p));
          const done = !!rt.objectiveDone[i];
          const pct = Math.min(100, (val / Math.max(1, o.target)) * 100);
          return `<li class="objective ${done ? 'done' : ''}">
            <span class="obj-ico">${done ? '✅' : HF.Objectives.icon(o)}</span>
            <span class="obj-main">
              <span class="obj-text">${esc(HF.Objectives.text(o))}</span>
              <span class="obj-bar"><i style="width:${pct}%"></i></span>
            </span>
            <span class="obj-count">${done ? '✔' : `${esc(U.fmt(val))}/${esc(U.fmt(o.target))}`}</span>
          </li>`;
        }).join('');
      }
    }

    // Badges
    const used = Inv.used(farm);
    const cap = C.storageCapacity(up.storage || 0);
    const tr = farm.truck;
    const tcap = C.truckCapacity(up.truckCap || 0);
    const cageCap = C.cageCapacity(up.cages || 0);
    const hungry = farm.animals.filter((a) => a.state === 'hungry').length;

    setText('badge-barn', `${used}/${cap}`);
    setText('badge-truck', `${tr.cargo.length}/${tcap}`);
    setText('badge-cages', `${farm.cageBears.length}/${cageCap}`);
    const bh = document.getElementById('badge-hungry');
    if (bh) {
      bh.textContent = String(hungry);
      bh.classList.toggle('is-hidden', hungry <= 0);
    }
    const barnBadge = document.getElementById('badge-barn');
    if (barnBadge) barnBadge.classList.toggle('full', used >= cap);
    const truckBadge = document.getElementById('badge-truck');
    if (truckBadge) truckBadge.classList.toggle('busy', tr.status !== 'idle');

    // Auto / status chip
    const chip = document.getElementById('auto-chip');
    if (chip) {
      let text = '';
      if (tr.loadQueue && tr.loadQueue.length) text = `📦 ${t('Auto-loading {n} items…', { n: tr.loadQueue.length })}`;
      else if (tr.status === 'outbound') text = `🚚 ${t('Heading to market')} · ${Math.ceil(Math.max(0, tr.timer))}s`;
      else if (tr.status === 'returning') text = `🏠 ${t('Returning home')} · ${Math.ceil(Math.max(0, tr.timer))}s`;
      if (chip.dataset.text !== text) {
        chip.dataset.text = text;
        chip.textContent = text;
      }
      chip.classList.toggle('is-hidden', !text);
    }

    const pausedChip = document.getElementById('paused-chip');
    if (pausedChip) pausedChip.classList.toggle('is-hidden', !(app.isGamePaused && app.isGamePaused()));
  };

  /* ───────────────────────── overlay dispatcher ───────────────────────── */
  UI.overlayVolatile = function (ov) {
    if (!ov) return false;
    if (ov.kind === 'factory' || ov.kind === 'animal' || ov.kind === 'truck') return true;
    if (ov.kind === 'pause' || ov.kind === 'confirm') return false;
    return false;
  };

  UI.renderOverlay = function (app) {
    const ov = app.overlay;
    if (!ov) return '';
    switch (ov.kind) {
      case 'shop': return UI.renderShop(app);
      case 'barn': return UI.renderBarn(app);
      case 'truck': return UI.renderTruck(app);
      case 'cages': return UI.renderCages(app);
      case 'factory': return UI.renderFactory(app, ov);
      case 'animal': return UI.renderAnimal(app, ov);
      case 'briefing': return UI.renderBriefing(ov);
      case 'pause': return UI.renderPause(app);
      case 'settings': return UI.renderSettings(app);
      case 'help': return UI.renderHelp(app);
      case 'confirm': return UI.renderConfirm(app);
      case 'victory': return app.lastResult ? UI.renderVictory(app.lastResult, app) : '';
      case 'defeat': return app.lastResult ? UI.renderDefeat(app.lastResult, app) : '';
      default: return '';
    }
  };

  /* ───────────────────────── shop ───────────────────────── */
  function shopTabContent(app, tab) {
    const p = app.profile;
    const farm = p.farm;
    const up = farm.upgrades;
    const lvlId = p.activeLevelId || p.currentLevel || 1;

    if (tab === 'animals') {
      return `<div class="card-grid">${C.ANIMAL_ORDER.map((key) => {
        const def = C.ANIMALS[key];
        const owned = farm.animals.filter((a) => a.type === key).length;
        const locked = def.unlockLevel > lvlId;
        const prod = C.PRODUCTS[def.product];
        const feed = C.PRODUCTS[def.feed];
        return `<article class="shop-card ${locked ? 'locked' : ''} ${owned ? 'owned' : ''}">
          <div class="shop-card-top">
            <span class="shop-ico" style="--tint:${def.accent}">${def.icon}</span>
            <div class="shop-card-title">
              <h3>${esc(C.animalName(key))} ${owned ? `<span class="owned-tag">×${owned}</span>` : ''}</h3>
              <div class="shop-sub">${esc(C.loc(def, 'desc'))}</div>
            </div>
          </div>
          <div class="shop-facts">
            <span class="fact-chip">${UI.orb(def.product)} ${esc(C.productName(def.product))}</span>
            <span class="fact-chip">${UI.orb(def.feed)} ${esc(C.productName(def.feed))}</span>
            <span class="fact-chip">⏱ ${C.ANIMAL_MAX_LEVEL ? Math.round(def.interval) : def.interval}s</span>
            <span class="fact-chip">🪙 ${U.fmt(prod.price)}</span>
          </div>
          <div class="shop-card-foot">
            ${locked
    ? `<span class="lock-note">🔒 ${esc(t('Unlocks at Level {n}', { n: def.unlockLevel }))}</span>`
    : `<span class="price-tag">${coin(def.price)}</span>`}
            <button type="button" class="btn btn-buy ${locked ? 'is-locked' : ''}" data-act="buy-animal" data-type="${key}">
              ${locked ? '🔒 ' + esc(t('Locked')) : '＋ ' + esc(t('Buy'))}
            </button>
          </div>
        </article>`;
      }).join('')}</div>`;
    }

    if (tab === 'buildings') {
      return `<div class="card-grid">${C.BUILDING_ORDER.map((key) => {
        const def = C.BUILDINGS[key];
        const b = farm.buildings[key];
        const locked = !b && def.unlockLevel > lvlId;
        return `<article class="shop-card ${locked ? 'locked' : ''} ${b ? 'owned' : ''}">
          <div class="shop-card-top">
            <span class="shop-ico" style="--tint:${def.accent}">${def.icon === '🌬️' ? '🏭' : def.icon}</span>
            <div class="shop-card-title">
              <h3>${esc(C.loc(def, 'name'))} ${b ? `<span class="lvl-tag">Lv ${b.level}</span>` : ''}</h3>
              <div class="shop-sub">${esc(C.loc(def, 'desc'))}</div>
            </div>
          </div>
          <div class="shop-facts">
            ${(def.recipes || []).map((rid) => {
    const out = C.RECIPES[rid].output;
    return `<span class="fact-chip">${UI.orb(out)} ${esc(C.productName(out))}</span>`;
  }).join('')}
          </div>
          <div class="shop-card-foot">
            ${b
    ? `<span class="owned-label">✔ ${esc(t('Owned'))}</span>
                 <button type="button" class="btn btn-soft btn-buy" data-act="open-factory" data-key="${key}">🔧 ${esc(t('Production'))}</button>`
    : locked
      ? `<span class="lock-note">🔒 ${esc(t('Unlocks at Level {n}', { n: def.unlockLevel }))}</span>
               <button type="button" class="btn btn-buy is-locked" data-act="buy-building" data-key="${key}">🔒 ${esc(t('Locked'))}</button>`
      : `<span class="price-tag">${coin(def.price)}</span>
               <button type="button" class="btn btn-buy" data-act="buy-building" data-key="${key}">＋ ${esc(t('Buy'))}</button>`}
          </div>
        </article>`;
      }).join('')}</div>`;
    }

    // Upgrade tabs: farm / truck / storage / cages
    const keys = C.UPGRADE_ORDER.filter((k) => C.UPGRADES[k].cat === tab);
    let summary = '';
    if (tab === 'truck') {
      summary = `<div class="summary-strip">
        <span>📦 ${esc(t('Cargo'))}: <b>${C.truckCapacity(up.truckCap || 0)}</b></span>
        <span>⏱ ${esc(t('Delivery time'))}: <b>${C.truckTravelTime(up.truckSpeed || 0).toFixed(1)}s</b></span>
        <span>🛠️ ${esc(t('Loading speed'))}: <b>${C.truckLoadInterval(up.truckLoad || 0).toFixed(2)}s</b></span>
      </div>`;
    } else if (tab === 'storage') {
      summary = `<div class="summary-strip">
        <span>📦 ${esc(t('Storage'))}: <b>${Inv.used(farm)} / ${C.storageCapacity(up.storage || 0)}</b></span>
      </div>`;
    } else if (tab === 'cages') {
      summary = `<div class="summary-strip">
        <span>🧺 ${esc(t('Cages'))}: <b>${farm.cageBears.length} / ${C.cageCapacity(up.cages || 0)}</b></span>
      </div>`;
    } else if (tab === 'farm') {
      summary = `<div class="summary-strip">
        <span>💧 ${esc(t('Crops'))}: <b>+${12 * (up.sprinkler || 0)}%</b></span>
        <span>🌾 ${esc(t('Animals'))}: <b>+${10 * (up.hay || 0)}%</b></span>
        <span>📈 ${esc(t('Sell'))}: <b>+${6 * (up.market || 0)}%</b></span>
      </div>`;
    }
    return `${summary}<div class="card-grid two">${keys.map((key) => upgradeCard(app, key)).join('')}</div>`;
  }

  function upgradeCard(app, key) {
    const def = C.UPGRADES[key];
    const up = app.profile.farm.upgrades;
    const cur = up[key] || 0;
    const maxed = cur >= def.max;
    const cost = C.upgradeCost(key, cur);
    const nowVal = C.upgradeValue(key, cur);
    const nextVal = maxed ? '' : C.upgradeValue(key, cur + 1);
    return `<article class="shop-card upgrade-card ${maxed ? 'maxed' : ''}">
      <div class="shop-card-top">
        <span class="shop-ico" style="--tint:#f4e0b4">${def.icon}</span>
        <div class="shop-card-title">
          <h3>${esc(C.loc(def, 'name'))}</h3>
          <div class="shop-sub">${esc(C.loc(def, 'desc'))}</div>
        </div>
      </div>
      <div class="upgrade-meter">
        ${UI.pips(cur, def.max)}
        <span class="upgrade-value">${esc(t('Lv {n}', { n: cur }))}</span>
      </div>
      <div class="upgrade-values">
        <span class="fact-chip">${esc(t('Now'))}: <b>${esc(nowVal)}</b></span>
        ${nextVal ? `<span class="fact-chip next">${esc(t('Next'))}: <b>${esc(nextVal)}</b></span>` : ''}
      </div>
      <div class="shop-card-foot">
        ${maxed ? `<span class="owned-label">⭐ ${esc(t('Maxed'))}</span>` : `<span class="price-tag">${coin(cost)}</span>`}
        <button type="button" class="btn btn-buy ${maxed ? 'is-locked' : ''}" data-act="buy-upgrade" data-key="${key}" ${maxed ? 'disabled' : ''}>
          ${maxed ? '⭐ ' + esc(t('Maxed')) : '⬆ ' + esc(t('Upgrade'))}
        </button>
      </div>
    </article>`;
  }

  UI.renderShop = function (app) {
    const p = app.profile;
    const inGame = !!p.activeLevel;
    const tabs = C.SHOP_TABS.map((tab) => {
      const active = UI.shopTab === tab.id ? 'active' : '';
      return `<button type="button" class="shop-tab ${active}" data-act="shop-tab" data-tab="${cssEsc(tab.id)}">
        <span class="shop-tab-ico">${tab.icon}</span><span>${esc(t(tab.label))}</span>
      </button>`;
    }).join('');
    const content = shopTabContent(app, UI.shopTab || 'animals');
    return modal('panel-shop', `
      ${UI.pageHead(t('Farm Store'), '🛒 ' + t('Shop'), '', {
    extra: `<span class="wallet-pill">🪙 <b>${esc(U.fmt(p.wallet || 0))}</b></span>`,
  })}
      ${!inGame ? `<div class="panel-banner">💡 ${esc(t('Shop is available during a level. Start a level to buy.'))}</div>` : ''}
      <div class="shop-tabs" role="tablist">${tabs}</div>
      <div class="panel-body" data-scroll="shop">${content}</div>`);
  };

  /* ───────────────────────── barn ───────────────────────── */
  UI.renderBarn = function (app) {
    const p = app.profile;
    const farm = p.farm;
    const inv = farm.inventory;
    const used = Inv.used(farm);
    const cap = Inv.capacity(p);
    const value = Inv.barnValue(p);
    const up = farm.upgrades;
    const entries = Object.keys(C.PRODUCTS).filter((k) => (inv[k] || 0) > 0)
      .sort((a, b) => C.PRODUCTS[b].price - C.PRODUCTS[a].price);
    const storageKey = C.UPGRADES.storage;
    const maxed = (up.storage || 0) >= storageKey.max;
    const cost = C.upgradeCost('storage', up.storage || 0);

    let content;
    if (!entries.length) {
      content = `<div class="empty-state">
        <div class="empty-emoji">📦</div>
        <div class="empty-title">${esc(t('Empty! Collect grass, crops and animal products.'))}</div>
        <div class="empty-sub">${esc(t('Send goods to market using the truck for coins.'))}</div>
      </div>`;
    } else {
      content = `<div class="inv-grid">${entries.map((k) => {
        const def = C.PRODUCTS[k];
        const unit = C.salePrice(k, up.market || 0);
        return `<div class="inv-row">
          <span class="inv-ico">${UI.orb(k)}</span>
          <span class="inv-main">
            <b>${esc(C.productName(k))}</b>
            <small>${esc(t('Sell value'))}: ${coin(unit)} · ${esc(C.loc(def, 'desc'))}</small>
          </span>
          <span class="inv-count">×${esc(U.fmt(inv[k]))}</span>
          <span class="inv-total">${coin(unit * inv[k])}</span>
        </div>`;
      }).join('')}</div>`;
    }

    const feedGrass = inv.grass || 0;
    const feedGrain = inv.grain || 0;

    return modal('panel-barn', `
      ${UI.pageHead(t('Storage Barn'), '🏠 ' + t('Barn'), '', {
    extra: `<span class="wallet-pill">📦 ${used}/${cap}</span>`,
  })}
      <div class="panel-body" data-scroll="barn">
        <div class="summary-strip">
          <span>📦 ${esc(t('Total items'))}: <b>${used} / ${cap}</b></span>
          <span>🪙 ${esc(t('Barn value'))}: <b>${esc(U.fmt(value))}</b></span>
          <span>🌿 ${esc(t('Feed stock'))}: <b>${feedGrass} ${esc(t('Grass'))} · ${feedGrain} ${esc(t('Grain'))}</b></span>
        </div>
        ${bar(cap ? (used / cap) * 100 : 0, used >= cap ? 'full' : '')}
        <p class="panel-note">💡 ${esc(t('Your harvested goods and animal products wait here.'))} ${esc(t('Send goods to market using the truck for coins.'))}</p>
        ${content}
      </div>
      <div class="panel-foot">
        <button type="button" class="btn btn-soft" data-act="buy-upgrade" data-key="storage" ${maxed ? 'disabled' : ''}>
          ${maxed ? '⭐ ' + esc(t('Maxed')) : `⬆ ${esc(t('Upgrade Storage'))} · 🪙 ${esc(U.fmt(cost))}`}
        </button>
        <button type="button" class="btn btn-primary" data-act="open-truck">🚚 ${esc(t('Open Truck'))}</button>
      </div>`);
  };

  /* ───────────────────────── truck ───────────────────────── */
  UI.renderTruck = function (app) {
    const p = app.profile;
    const farm = p.farm;
    const up = farm.upgrades;
    const tr = farm.truck;
    const cap = C.truckCapacity(up.truckCap || 0);
    const market = up.market || 0;
    const cargo = tr.cargo || [];
    const queue = tr.loadQueue || [];
    const cargoValue = cargo.reduce((sum, prod) => sum + C.salePrice(prod, market), 0);
    const idle = tr.status === 'idle';
    const statusText = tr.status === 'outbound' ? t('Heading to market') : tr.status === 'returning' ? t('Returning home') : t('Parked at the farm');
    const statusIco = tr.status === 'outbound' ? '🏪' : tr.status === 'returning' ? '🏠' : '🅿️';
    const total = Math.max(0.5, tr.total || 1);
    const prog = tr.status === 'idle' ? 0 : Math.max(0, Math.min(100, (1 - tr.timer / total) * 100));

    const slots = [];
    for (let i = 0; i < cap; i++) {
      if (i < cargo.length) slots.push(`<span class="cargo-slot filled" title="${esc(C.productName(cargo[i]))}">${UI.orb(cargo[i])}</span>`);
      else slots.push('<span class="cargo-slot"></span>');
    }

    const goods = Object.keys(C.PRODUCTS).filter((k) => (farm.inventory[k] || 0) > 0)
      .sort((a, b) => C.salePrice(b, market) - C.salePrice(a, market));
    const goodsHtml = goods.length
      ? `<div class="inv-grid">${goods.map((k) => `<div class="inv-row compact">
          <span class="inv-ico">${UI.orb(k)}</span>
          <span class="inv-main"><b>${esc(C.productName(k))}</b><small>${coin(C.salePrice(k, market))} × ${farm.inventory[k]}</small></span>
          <button type="button" class="btn btn-mini btn-green" data-act="truck-load" data-product="${k}" ${!idle || tr.cargo.length >= cap ? 'disabled' : ''}>＋ ${esc(t('Load'))}</button>
        </div>`).join('')}</div>`
      : `<div class="empty-state small"><div class="empty-emoji">🌾</div><div class="empty-title">${esc(t('No goods to load yet.'))}</div></div>`;

    return modal('panel-truck', `
      ${UI.pageHead(t('Market Truck'), '🚚 ' + t('Truck'), '', {
    extra: `<span class="wallet-pill">📦 ${t('Cargo {a}/{b}', { a: cargo.length, b: cap })}</span>`,
  })}
      <div class="panel-body" data-scroll="truck">
        <div class="truck-status ${tr.status}">
          <div class="truck-status-ico">${statusIco}</div>
          <div class="truck-status-main">
            <b>${esc(statusText)}</b>
            ${tr.status === 'idle'
    ? `<small>${queue.length ? esc(t('Next item in {t}s', { t: Math.max(0, tr.loadTimer || 0).toFixed(1) })) : esc(t('Every item fills one cargo slot. Auto-load picks the most valuable goods first.'))}</small>`
    : `<small>${esc(tr.status === 'outbound' ? t('Delivery arrives in {t}', { t: U.formatTime(tr.timer) }) : t('Truck returns in {t}', { t: U.formatTime(tr.timer) }))}</small>`}
            ${bar(prog, 'truck-bar')}
          </div>
          <div class="truck-status-side">
            <span class="fact-chip">⏱ ${C.truckTravelTime(up.truckSpeed || 0).toFixed(1)}s</span>
            <span class="fact-chip">🛠️ ${C.truckLoadInterval(up.truckLoad || 0).toFixed(2)}s</span>
          </div>
        </div>

        <div class="cargo-box">
          <div class="cargo-head">
            <b>📦 ${esc(t('Cargo'))}</b>
            <span>${esc(t('Delivery value'))}: ${coin(cargoValue)}</span>
            ${queue.length ? `<span class="queue-note">⏳ ${esc(t('Auto-loading {n} items…', { n: queue.length }))}</span>` : ''}
          </div>
          <div class="cargo-grid">${slots.join('')}</div>
          <div class="truck-actions">
            <button type="button" class="btn btn-soft" data-act="truck-unload" ${!idle || !cargo.length ? 'disabled' : ''}>📥 ${esc(t('Unload'))}</button>
            <button type="button" class="btn btn-soft" data-act="truck-autoload" ${!idle ? 'disabled' : ''}>⚡ ${esc(t('Auto Load Best'))}</button>
            ${queue.length ? `<button type="button" class="btn btn-ghost btn-warn" data-act="truck-stop-auto">⏹ ${esc(t('Stop Auto Load'))}</button>` : ''}
            <button type="button" class="btn btn-primary" data-act="truck-send" ${!idle || !cargo.length ? 'disabled' : ''}>🏪 ${esc(t('Send to Market'))}</button>
          </div>
        </div>

        <div class="section-head">
          <h3>🏠 ${esc(t('Goods in barn'))}</h3>
          <button type="button" class="btn btn-mini btn-soft" data-act="open-shop-tab" data-tab="truck">⬆ ${esc(t('Upgrade Truck in Shop'))}</button>
        </div>
        ${goodsHtml}
      </div>`);
  };

  /* ───────────────────────── cages ───────────────────────── */
  UI.renderCages = function (app) {
    const p = app.profile;
    const farm = p.farm;
    const up = farm.upgrades;
    const cap = C.cageCapacity(up.cages || 0);
    const bears = farm.cageBears || [];
    const maxed = (up.cages || 0) >= C.UPGRADES.cages.max;
    const cost = C.upgradeCost('cages', up.cages || 0);
    const total = bears.reduce((s, b) => s + (b.reward || C.BEAR_SELL_PRICE), 0);

    let content;
    if (!bears.length) {
      content = `<div class="empty-state">
        <div class="empty-emoji">🐻</div>
        <div class="empty-title">${esc(t('No captured bears yet. Tap a bear on the farm to trap it!'))}</div>
      </div>`;
    } else {
      content = `<div class="bear-grid">${bears.map((b, i) => `<div class="bear-card">
        <div class="bear-art">🐻</div>
        <div class="bear-info">
          <b>${esc(t('captured'))}</b>
          <span class="price-tag">${coin(b.reward || C.BEAR_SELL_PRICE)}</span>
        </div>
        <button type="button" class="btn btn-mini btn-green" data-act="cage-sell" data-index="${i}">${esc(t('Sell Bear ({n})', { n: U.fmt(b.reward || C.BEAR_SELL_PRICE) }))}</button>
      </div>`).join('')}</div>`;
    }

    return modal('panel-cages', `
      ${UI.pageHead(t('Bear Cages'), '🐻 ' + t('Cages'), '', {
    extra: `<span class="wallet-pill">${t('Cages {a}/{b}', { a: bears.length, b: cap })}</span>`,
  })}
      <div class="panel-body" data-scroll="cages">
        <p class="panel-note">💡 ${esc(t('Captured bears wait here. Sell them for a bounty!'))}</p>
        <div class="cage-row">
          ${bar(cap ? (bears.length / cap) * 100 : 0, 'cage-bar')}
          <span>🧺 ${bears.length} / ${cap}</span>
        </div>
        ${content}
      </div>
      <div class="panel-foot">
        <button type="button" class="btn btn-soft" data-act="buy-upgrade" data-key="cages" ${maxed ? 'disabled' : ''}>
          ${maxed ? '⭐ ' + esc(t('Maxed')) : `⬆ ${esc(t('Upgrade Cages'))} · 🪙 ${esc(U.fmt(cost))}`}
        </button>
        <button type="button" class="btn btn-primary" data-act="cage-sell-all" ${!bears.length ? 'disabled' : ''}>💰 ${esc(t('Sell All'))} · 🪙 ${esc(U.fmt(total))}</button>
      </div>`);
  };

  /* ───────────────────────── factory ───────────────────────── */
  UI.renderFactory = function (app, ov) {
    const key = ov && ov.key;
    const def = C.BUILDINGS[key];
    const p = app.profile;
    const farm = p.farm;
    if (!def) return '';
    const b = farm.buildings[key];
    if (!b) {
      const locked = def.unlockLevel > (p.activeLevelId || p.currentLevel || 1);
      return modal('panel-factory', `
        ${UI.pageHead(C.loc(def, 'name'), '🏭 ' + t('Production'), C.loc(def, 'name'), {})}
        <div class="panel-body">
          <div class="empty-state">
            <div class="empty-emoji">${def.icon === '🌬️' ? '🏭' : def.icon}</div>
            <div class="empty-title">${locked ? esc(t('Unlocks at Level {n}', { n: def.unlockLevel })) : esc(t('Build factories to turn raw goods into premium products.'))}</div>
            <div class="empty-sub">${coin(def.price)}</div>
          </div>
        </div>
        <div class="panel-foot">
          <button type="button" class="btn btn-soft" data-act="close-overlay">${esc(t('Back'))}</button>
          <button type="button" class="btn btn-primary" data-act="buy-building" data-key="${key}" ${locked ? 'disabled' : ''}>${locked ? '🔒 ' + esc(t('Locked')) : `＋ ${esc(t('Buy'))} · 🪙 ${esc(U.fmt(def.price))}`}</button>
        </div>`);
    }

    const level = b.level || 1;
    const cap = C.factoryCapacity(level);
    const jobs = b.jobs || [];
    const output = b.output || [];
    const used = jobs.length + output.length;
    const maxed = level >= C.BUILDING_MAX_LEVEL;
    const upCost = C.buildingUpgradeCost(key, level);
    const working = jobs.length > 0;

    const jobsHtml = jobs.length
      ? jobs.map((j) => {
        const pct = j.total > 0 ? Math.max(0, Math.min(100, (1 - j.remaining / j.total) * 100)) : 0;
        return `<div class="job-row">
          <span class="job-ico">${UI.orb(j.output)}</span>
          <span class="job-main">
            <b>${esc(C.productName(j.output))}</b>
            ${bar(pct, 'job-bar')}
          </span>
          <span class="job-time">⏳ ${Math.ceil(Math.max(0, j.remaining))}s</span>
        </div>`;
      }).join('')
      : `<div class="muted-line">${esc(working ? t('Working…') : t('Idle — choose a recipe'))}</div>`;

    const outputHtml = output.length
      ? `<div class="output-grid">${output.map((prod) => `<span class="output-orb" title="${esc(C.productName(prod))}">${UI.orb(prod)}</span>`).join('')}</div>
         <button type="button" class="btn btn-primary btn-wide" data-act="factory-collect" data-key="${key}">📦 ${esc(t('Collect All'))} (${output.length})</button>`
      : `<div class="muted-line">${esc(t('Ready to collect'))}: —</div>`;

    const recipesHtml = (def.recipes || []).map((rid) => {
      const r = C.RECIPES[rid];
      const out = C.PRODUCTS[r.output];
      const inputs = Object.keys(r.inputs).map((ing) => {
        const have = farm.inventory[ing] || 0;
        const need = r.inputs[ing];
        return `<span class="ing-chip ${have >= need ? 'ok' : 'missing'}">${UI.orb(ing)} ${esc(C.productName(ing))} <b>${have}/${need}</b></span>`;
      }).join('');
      const duration = C.factoryDuration(rid, level);
      return `<div class="recipe-row">
        <div class="recipe-out">
          <span class="recipe-orb">${UI.orb(r.output)}</span>
          <span><b>${esc(t('Make {name}', { name: C.productName(r.output) }))}</b><small>${esc(t('{n}s cycle', { n: duration.toFixed(1) }))} · ${coin(C.salePrice(r.output, farm.upgrades.market || 0))}</small></span>
        </div>
        <div class="recipe-ing">${inputs} <span class="recipe-arrow">➜</span> <span class="recipe-result">${out.icon} ×${r.qty}</span></div>
        <button type="button" class="btn btn-green btn-make" data-act="factory-start" data-key="${key}" data-recipe="${rid}">▶ ${esc(t('Make {name}', { name: C.productName(r.output) }))}</button>
      </div>`;
    }).join('');

    return modal('panel-factory', `
      ${UI.pageHead(C.loc(def, 'name'), '🏭 ' + t('Production'), def.icon === '🌬️' ? '🏭' : def.icon, {
    extra: `<span class="wallet-pill">Lv ${level} · ${used}/${cap} ${esc(t('Capacity'))}</span>`,
  })}
      <div class="panel-body" data-scroll="factory">
        <div class="factory-columns">
          <section class="factory-col">
            <h3 class="section-title">📦 ${esc(t('Output'))}</h3>
            <div class="factory-box">${outputHtml}</div>
            <h3 class="section-title">⚙️ ${esc(t('Production'))}</h3>
            <div class="factory-box">${jobsHtml}</div>
            <div class="factory-upgrade">
              <div>
                <b>⬆ ${esc(t('Upgrade Building'))}</b>
                <small>${esc(t('+{n}% speed per level', { n: 10 }))} · +1 ${esc(t('Capacity'))}</small>
              </div>
              <button type="button" class="btn btn-soft" data-act="factory-upgrade" data-key="${key}" ${maxed ? 'disabled' : ''}>
                ${maxed ? '⭐ ' + esc(t('Maxed')) : `⬆ ${esc(t('Upgrade'))} · 🪙 ${esc(U.fmt(upCost))}`}
              </button>
            </div>
          </section>
          <section class="factory-col">
            <h3 class="section-title">📖 ${esc(t('Recipes'))}</h3>
            <div class="recipe-list">${recipesHtml}</div>
          </section>
        </div>
      </div>`);
  };

  /* ───────────────────────── animal ───────────────────────── */
  UI.renderAnimal = function (app, ov) {
    const p = app.profile;
    const farm = p.farm;
    const a = ov && farm.animals.find((x) => x.id === ov.id);
    if (!a) return '';
    const def = C.ANIMALS[a.type];
    if (!def) return '';
    const up = farm.upgrades;
    const hay = up.hay || 0;
    const market = up.market || 0;
    const feed = C.PRODUCTS[def.feed];
    const prod = C.PRODUCTS[def.product];
    const interval = C.animalInterval(a.type, a.level, hay);
    const sellVal = C.animalSellValue(a.type, a.level, market);
    const prodVal = C.animalProductValue(a.type, a.level, market);
    const maxed = a.level >= C.ANIMAL_MAX_LEVEL;
    const upCost = C.animalUpgradeCost(a.type, a.level);

    let statusLine = t('Happy and full');
    let statusIco = '😊';
    if (a.state === 'hungry') { statusLine = t('Hungry — needs {feed}', { feed: C.productName(def.feed) }); statusIco = '😋'; }
    else if (a.state === 'eating') { statusLine = t('Eating {feed}…', { feed: C.productName(def.feed) }); statusIco = '🌿'; }
    else if (a.state === 'producing') { statusLine = `${t('Working on {product}', { product: C.productName(def.product) })} · ${Math.ceil(Math.max(0, a.timer))}s`; statusIco = '⏳'; }
    else if (a.state === 'waiting') { statusLine = t('Waiting for space to put {product}', { product: C.productName(def.product) }); statusIco = '⏸️'; }
    else if (a.state === 'carried') { statusLine = t('Being carried by a bear!'); statusIco = '😱'; }

    const nextBits = maxed ? '' : `<div class="next-level-line">🔜 ${esc(t('Next level: {t}s cycle, {v} coin product value', {
      t: C.animalInterval(a.type, a.level + 1, hay).toFixed(1), v: C.animalProductValue(a.type, a.level + 1, market),
    }))}</div>`;
    const prog = a.state === 'producing' ? Math.max(0, Math.min(100, (1 - a.timer / Math.max(0.1, interval)) * 100)) : 0;

    return modal('panel-animal', `
      ${UI.pageHead(C.animalName(a.type), '🐾 ' + t('Animal Care'), def.icon, {
    extra: `<span class="wallet-pill">Lv ${a.level} / ${C.ANIMAL_MAX_LEVEL}</span>`,
  })}
      <div class="panel-body" data-scroll="animal">
        <div class="animal-hero" style="--tint:${def.accent}">
          <div class="animal-big-emoji">${def.icon}</div>
          <div class="animal-hero-info">
            <div class="animal-state">${statusIco} ${esc(statusLine)}</div>
            ${a.state === 'producing' ? bar(prog, 'animal-bar') : ''}
            <div class="animal-chips">
              <span class="fact-chip">${UI.orb(def.product)} ${esc(C.productName(def.product))} · 🪙 ${prodVal}</span>
              <span class="fact-chip">${UI.orb(def.feed)} ${esc(t('Feed cost'))} · ${coin(feed.price)}</span>
              <span class="fact-chip">⏱ ${esc(t('Production time'))}: ${interval.toFixed(1)}s</span>
              <span class="fact-chip">💰 ${esc(t('Sell value'))}: ${coin(sellVal)}</span>
            </div>
            ${nextBits}
          </div>
        </div>
        <div class="info-line">${esc(C.loc(def, 'desc'))}</div>
      </div>
      <div class="panel-foot animal-foot">
        <button type="button" class="btn btn-primary" data-act="animal-feed" data-id="${a.id}" ${a.state === 'hungry' ? '' : 'disabled'}>🌿 ${esc(t('Feed now'))}</button>
        <button type="button" class="btn btn-green" data-act="animal-upgrade" data-id="${a.id}" ${maxed ? 'disabled' : ''}>
          ${maxed ? '⭐ ' + esc(t('Maxed')) : `⬆ ${esc(t('Upgrade Animal'))} · 🪙 ${esc(U.fmt(upCost))}`}
        </button>
        <button type="button" class="btn btn-danger-soft" data-act="animal-sell-ask" data-id="${a.id}">💰 ${esc(t('Sell Animal'))} · ${esc(U.fmt(sellVal))}</button>
      </div>`);
  };
})();
