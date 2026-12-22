/* Happy Farm: Ultimate Farmer — shared DOM / UI helpers */
(function () {
  'use strict';
  const HF = (window.HF = window.HF || {});
  const C = HF.Catalog;
  const U = HF.Utils;
  const t = (s, v) => HF.t(s, v);

  const UI = (HF.UI = HF.UI || {});
  UI.shopTab = 'animals';
  UI.mapWorld = null;
  UI.lastOverlayRefresh = 0;

  function esc(str) {
    return String(str === undefined || str === null ? '' : str).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }

  function orb(product, cls) {
    const p = C.PRODUCTS[product];
    if (!p) return '';
    return `<span class="orb ${cls || ''}" style="--orb-color:${p.color}">${p.icon}</span>`;
  }

  function iconOrb(icon, color, cls) {
    return `<span class="orb ${cls || ''}" style="--orb-color:${color || '#ffe2a6'}">${icon}</span>`;
  }

  function orbStack(product, count, cls) {
    return `<span class="orb-wrap ${cls || ''}">${orb(product)}${count > 1 ? `<i class="orb-count">${count}</i>` : ''}</span>`;
  }

  function stars(n, max, cls) {
    const total = max || 3;
    let out = '';
    for (let i = 0; i < total; i++) out += `<span class="star ${i < n ? 'on' : ''}">★</span>`;
    return `<span class="stars ${cls || ''}">${out}</span>`;
  }

  function pips(cur, max) {
    let out = '<span class="pips">';
    for (let i = 0; i < max; i++) out += `<i class="${i < cur ? 'on' : ''}"></i>`;
    return out + '</span>';
  }

  function productList(map, sep) {
    const parts = Object.keys(map || {}).filter((k) => map[k] > 0).map((k) => {
      const p = C.PRODUCTS[k];
      return `${p ? p.icon : '📦'} ${esc(C.productName(k))} ×${map[k]}`;
    });
    return parts.join(sep || ', ');
  }

  function starsTotal(profile) {
    let n = 0;
    Object.keys(profile.completed || {}).forEach((k) => { n += (profile.completed[k] && profile.completed[k].stars) || 0; });
    return n;
  }

  function levelsWon(profile) {
    return Object.keys(profile.completed || {}).length;
  }

  function levelUnlocked(profile, id) {
    if (id <= 1) return true;
    if (profile.completed && profile.completed[id]) return true;
    if (profile.completed && profile.completed[id - 1]) return true;
    return id <= (profile.currentLevel || 1);
  }

  function worldUnlocked(profile, world) {
    return world.unlockLevel <= (profile.currentLevel || 1);
  }

  function worldStars(profile, world) {
    let n = 0;
    world.levels.forEach((l) => { if (profile.completed[l.id]) n += profile.completed[l.id].stars || 0; });
    return n;
  }

  /* ───────────── toasts ───────────── */
  function dismissToast(el) {
    if (!el || !el.isConnected) return;
    const left = Number(el.dataset.exp || 0) - Date.now();
    if (left > 60) { setTimeout(() => dismissToast(el), left); return; }
    el.classList.remove('show');
    el.classList.add('hide');
    setTimeout(() => { if (el.isConnected) el.remove(); }, 280);
  }

  function toast(msg, opts) {
    opts = opts || {};
    const host = document.getElementById('toasts');
    if (!host) return;
    const text = String(msg);
    const icon = opts.icon || '';
    const tone = opts.tone || 'info';
    const ms = opts.ms || 2400;
    // Merge identical messages that are still on screen.
    const existing = Array.from(host.children).find((el) => el.dataset.msg === text);
    if (existing) {
      existing.dataset.exp = String(Date.now() + ms);
      if (tone === 'bad' || tone === 'warn') {
        existing.classList.remove('toast-info', 'toast-good', 'toast-warn', 'toast-bad');
        existing.classList.add(`toast-${tone}`);
      }
      return;
    }
    while (host.children.length >= 4) host.removeChild(host.firstElementChild);
    const el = document.createElement('div');
    el.className = `toast toast-${tone}`;
    el.dataset.msg = text;
    el.dataset.exp = String(Date.now() + ms);
    el.innerHTML = `${icon ? `<span class="toast-ico">${icon}</span>` : ''}<span class="toast-text">${esc(text)}</span>`;
    host.appendChild(el);
    // next frame so the entrance transition plays
    requestAnimationFrame(() => el.classList.add('show'));
    setTimeout(() => dismissToast(el), ms);
  }

  /* ───────────── floating labels on canvas ───────────── */
  function float(x, y, text, opts) {
    const app = HF.App;
    if (!app) return;
    opts = opts || {};
    const now = performance.now() / 1000;
    app.floats.push({
      x, y, text: String(text), icon: opts.icon || '', color: opts.color || '#4b341e',
      life: opts.life || 1.15, start: now, size: opts.size || 16, bg: opts.bg,
    });
    if (app.floats.length > 26) app.floats.shift();
  }

  function coinTag(n) {
    return `<span class="coin-tag"><span class="coin-ico">🪙</span>${esc(U.fmt(n))}</span>`;
  }

  function pageHead(title, kicker, icon, opts) {
    opts = opts || {};
    return `
      <header class="panel-head ${opts.cls || ''}">
        <div class="panel-head-main">
          ${icon ? `<span class="panel-head-icon">${icon}</span>` : ''}
          <div class="panel-head-text">
            ${kicker ? `<div class="kicker">${esc(kicker)}</div>` : ''}
            <h2 class="panel-title">${esc(title)}</h2>
          </div>
        </div>
        <div class="panel-head-side">
          ${opts.extra || ''}
          <button type="button" class="icon-btn close-btn" data-act="${opts.closeAct || 'close-overlay'}" aria-label="${esc(t('Close'))}" title="${esc(t('Close'))}">✕</button>
        </div>
      </header>`;
  }

  UI.esc = esc;
  UI.orb = orb;
  UI.iconOrb = iconOrb;
  UI.orbStack = orbStack;
  UI.stars = stars;
  UI.pips = pips;
  UI.productList = productList;
  UI.starsTotal = starsTotal;
  UI.levelsWon = levelsWon;
  UI.levelUnlocked = levelUnlocked;
  UI.worldUnlocked = worldUnlocked;
  UI.worldStars = worldStars;
  UI.toast = toast;
  UI.float = float;
  UI.coinTag = coinTag;
  UI.pageHead = pageHead;
})();
