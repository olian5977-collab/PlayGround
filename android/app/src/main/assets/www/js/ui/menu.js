/* Happy Farm: Ultimate Farmer — main menu, campaign map and level briefing */
(function () {
  'use strict';
  const HF = (window.HF = window.HF || {});
  const UI = (HF.UI = HF.UI || {});
  const C = HF.Catalog;
  const U = HF.Utils;
  const t = (s, v) => HF.t(s, v);
  const esc = UI.esc;

  /* ───────────── main menu ───────────── */
  UI.renderMenu = function () {
    const app = HF.App;
    const p = app.profile;
    const host = document.getElementById('screen-menu');
    if (!host) return;
    const won = UI.levelsWon(p);
    const stars = UI.starsTotal(p);
    const activeId = p.activeLevelId && p.activeLevel ? p.activeLevelId : null;
    const activeLvl = activeId ? HF.Levels.getLevel(activeId) : null;
    const nextId = Math.min(60, Math.max(1, p.currentLevel || 1));
    const nextLvl = HF.Levels.getLevel(nextId);
    const hasSave = !!activeId || won > 0 || nextId > 1 || (p.stats && p.stats.totalEarned > 0);
    const allDone = won >= 60;

    let primary;
    if (activeId && activeLvl) {
      primary = `
        <button type="button" class="btn btn-primary btn-hero" data-act="menu-continue">
          <span class="btn-hero-ico">▶</span>
          <span class="btn-hero-text">
            <b>${esc(t('Continue'))}</b>
            <small>${esc(t('Level {n} • World {w}', { n: activeId, w: activeLvl.world }))} · ${esc(C.loc(activeLvl, 'name'))}</small>
          </span>
        </button>
        <div class="hero-sub">${esc(t('Tap to continue your farm'))}</div>`;
    } else if (allDone) {
      primary = `
        <button type="button" class="btn btn-primary btn-hero" data-act="go-map">
          <span class="btn-hero-ico">🏆</span>
          <span class="btn-hero-text">
            <b>${esc(t('Campaign complete!'))}</b>
            <small>${esc(t('All 60 levels cleared — you are the Ultimate Farmer!'))}</small>
          </span>
        </button>`;
    } else {
      primary = `
        <button type="button" class="btn btn-primary btn-hero" data-act="menu-play">
          <span class="btn-hero-ico">▶</span>
          <span class="btn-hero-text">
            <b>${esc(t('Play'))}</b>
            <small>${esc(t('Level {n}: {name}', { n: nextId, name: nextLvl ? C.loc(nextLvl, 'name') : '' }))} · ${esc(t('Start your farming adventure'))}</small>
          </span>
        </button>`;
    }

    const tiles = [
      { act: 'go-map', icon: '🗺️', label: t('Level Map'), desc: t('Pick a level and chase 3 stars'), cls: 'tile-map' },
      { act: 'menu-shop', icon: '🛒', label: t('Farm Shop'), desc: t('Buy animals, factories & perks'), cls: 'tile-shop' },
      { act: 'open-settings', icon: '⚙️', label: t('Settings'), desc: t('Music, language, graphics & more'), cls: 'tile-settings' },
      { act: 'open-help', icon: '📖', label: t('How to Play'), desc: t('Everything you need to farm like a pro'), cls: 'tile-help' },
    ];

    host.innerHTML = `
      <div class="menu-layout">
        <section class="menu-hero">
          <div class="hero-kicker"><span class="hk-sun">🌻</span><span>${esc(t('Welcome to'))}</span></div>
          <div class="hero-logo" aria-label="Happy Farm">
            <span class="logo-happy">Happy</span><span class="logo-farm">Farm</span>
          </div>
          <h1 class="hero-title">${esc(t('ULTIMATE FARMER'))}</h1>
          <p class="hero-tagline">${esc(t('Grow it. Feed it. Make it. Sell it!'))}</p>

          <div class="menu-cta">
            ${primary}
            ${hasSave ? `<button type="button" class="btn btn-ghost btn-newgame" data-act="menu-new-game">＋ ${esc(t('New Game'))}</button>` : ''}
          </div>

          <div class="menu-tiles">
            ${tiles.map((x) => `
              <button type="button" class="menu-tile ${x.cls}" data-act="${x.act}">
                <span class="tile-ico">${x.icon}</span>
                <span class="tile-text"><b>${esc(x.label)}</b><small>${esc(x.desc)}</small></span>
                <span class="tile-arrow">›</span>
              </button>`).join('')}
          </div>

          <div class="menu-meta">
            <div class="meta-stats">
              <span class="meta-chip"><span class="star on">★</span> <b>${stars}</b>/${HF.Levels.LEVELS.length * 3}</span>
              <span class="meta-chip">🏆 <b>${won}</b>/60</span>
              <span class="meta-chip">🪙 <b>${esc(U.fmt(p.wallet || 0))}</b></span>
            </div>
            <div class="meta-note">💾 ${esc(t('All progress is saved automatically on this device.'))}</div>
          </div>
        </section>

        <aside class="menu-side" aria-hidden="true">
          <div class="side-badge"><span class="pulse-dot"></span>🌤️ ${esc(t('Offline Farm Adventure'))}</div>
          <div class="side-tip"><span class="tip-ico">💡</span><span>${esc(t('Tap any building, animal or product to interact'))}</span></div>
        </aside>
      </div>`;
  };

  /* ───────────── lock helpers ───────────── */
  UI.lockReason = function (profile, id) {
    const lvl = HF.Levels.getLevel(id);
    if (!lvl) return '';
    const world = HF.Levels.getWorld(lvl.world);
    if (!UI.worldUnlocked(profile, world)) {
      return t('Complete Level {n} to unlock this world.', { n: world.unlockLevel - 1 });
    }
    if (!UI.levelUnlocked(profile, id)) {
      return id > 1 ? t('Complete Level {n} to unlock this level.', { n: id - 1 }) : t('Level is locked.');
    }
    return '';
  };

  /* ───────────── campaign map ───────────── */
  UI.renderMap = function () {
    const app = HF.App;
    const p = app.profile;
    const host = document.getElementById('screen-map');
    if (!host) return;

    const curId = Math.min(60, Math.max(1, p.currentLevel || 1));
    if (!UI.mapWorld) UI.mapWorld = Math.ceil(curId / 10);
    let sel = HF.Levels.getWorld(UI.mapWorld);
    if (!sel) { UI.mapWorld = 1; sel = HF.Levels.getWorld(1); }
    const selLocked = !UI.worldUnlocked(p, sel);
    const totalStars = UI.starsTotal(p);
    const totalMax = HF.Levels.LEVELS.length * 3;
    const won = UI.levelsWon(p);

    const worldCards = HF.Levels.worlds.map((w) => {
      const locked = !UI.worldUnlocked(p, w);
      const ws = UI.worldStars(p, w);
      const done = w.levels.every((l) => p.completed[l.id]);
      return `
        <button type="button" class="world-card ${UI.mapWorld === w.id ? 'active' : ''} ${locked ? 'locked' : ''} ${done ? 'done' : ''}"
                data-act="select-world" data-world="${w.id}">
          <span class="world-ico">${locked ? '🔒' : w.icon}</span>
          <span class="world-info">
            <span class="world-num">${esc(t('World {n}', { n: w.id }))}</span>
            <span class="world-name">${esc(C.loc(w, 'name'))}</span>
            <span class="world-range">${esc(t('Levels'))} ${w.from}–${w.to}</span>
          </span>
          <span class="world-side">
            ${locked
    ? `<span class="world-lock">${esc(t('Locked'))}</span>`
    : `<span class="world-stars"><span class="star on">★</span> ${ws}<small>/30</small></span>${done ? '<span class="world-done">✔</span>' : ''}`}
          </span>
        </button>`;
    }).join('');

    const levelCards = sel.levels.map((l) => {
      const rec = p.completed[l.id];
      const lockMsg = UI.lockReason(p, l.id);
      const locked = !!lockMsg;
      const isNext = !locked && !rec && l.id === curId;
      const state = locked ? 'locked' : rec ? 'done' : isNext ? 'next' : 'open';
      return `
        <button type="button" class="level-card ${state}" data-act="open-briefing" data-id="${l.id}">
          <span class="level-num">${locked ? '🔒' : String(l.id).padStart(2, '0')}</span>
          <span class="level-info">
            <span class="level-name">${esc(C.loc(l, 'name'))}</span>
            <span class="level-meta">
              ${rec ? UI.stars(rec.stars) + `<small>${esc(t('Best'))} ${esc(U.formatTime(rec.bestTime))}</small>` : `<small>${locked ? esc(t('Locked')) : '⏱ ' + esc(U.formatTime(l.time))}</small>`}
            </span>
          </span>
          <span class="level-state">
            ${locked ? '<span class="lv-lock">🔒</span>' : rec ? `<span class="lv-replay">↻</span>` : isNext ? `<span class="lv-play">▶</span>` : `<span class="lv-open">›</span>`}
          </span>
          ${isNext ? `<span class="level-next-tag">${esc(t('Next up'))}</span>` : ''}
        </button>`;
    }).join('');

    const checkpoints = [
      { at: 1, icon: '🌱' }, { at: 11, icon: '🐇' }, { at: 21, icon: '🧀' },
      { at: 31, icon: '🐑' }, { at: 41, icon: '🏭' }, { at: 51, icon: '👑' },
    ];

    host.innerHTML = `
      <div class="map-layout">
        <header class="map-top">
          <button type="button" class="btn btn-ghost btn-back" data-act="go-menu">← <span>${esc(t('Back'))}</span></button>
          <div class="map-title">
            <div class="kicker">🗺️ ${esc(t('Campaign Map'))}</div>
            <h2>${esc(t('Choose a world and tap a level to see its mission.'))}</h2>
          </div>
          <div class="map-summary">
            <span class="summary-chip"><span class="star on">★</span> <b>${totalStars}</b>/${totalMax}</span>
            <span class="summary-chip">🏆 <b>${won}</b>/60</span>
            <span class="summary-chip">🪙 <b>${esc(U.fmt(p.wallet || 0))}</b></span>
          </div>
        </header>

        <div class="map-body">
          <aside class="world-list" aria-label="Worlds">
            ${worldCards}
          </aside>

          <section class="world-detail">
            <div class="world-hero">
              <div class="world-hero-ico">${sel.icon}</div>
              <div class="world-hero-text">
                <div class="kicker">${esc(t('World {n}', { n: sel.id }))} · ${esc(t('Levels'))} ${sel.from}–${sel.to}</div>
                <h3>${esc(C.loc(sel, 'name'))}</h3>
                <div class="world-sub">${esc(C.loc(sel, 'subtitle'))}</div>
                <p class="world-desc">${esc(C.loc(sel, 'desc'))}</p>
              </div>
              <div class="world-progress">
                <div class="wp-top"><span>${esc(t('World progress'))}</span><b><span class="star on">★</span> ${UI.worldStars(p, sel)}/30</b></div>
                <div class="wp-bar"><i style="width:${Math.round((UI.worldStars(p, sel) / 30) * 100)}%"></i></div>
              </div>
            </div>

            ${selLocked ? `
              <div class="lock-banner">🔒 ${esc(t('Complete Level {n} to unlock this world.', { n: sel.unlockLevel - 1 }))}</div>` : ''}

            <div class="level-grid">${levelCards}</div>

            <footer class="world-foot">
              <span class="foot-tip">💡 ${esc(t('Choose a world and tap a level to see its mission.'))}</span>
              ${curId <= 60 && !selLocked && !p.completed[curId] ? `<button type="button" class="btn btn-green btn-nextup" data-act="briefing-current">▶ ${esc(t('Next up'))}: ${esc(t('Level {n}', { n: curId }))}</button>` : ''}
            </footer>
          </section>
        </div>
      </div>`;
  };

  /* ───────────── briefing modal ───────────── */
  UI.renderBriefing = function (opts) {
    const p = HF.App.profile;
    const lvl = HF.Levels.getLevel(opts.levelId);
    if (!lvl) return '';
    const rec = p.completed[lvl.id];
    const world = HF.Levels.getWorld(lvl.world);
    const lockMsg = UI.lockReason(p, lvl.id);
    const activeOther = p.activeLevelId && p.activeLevelId !== lvl.id && p.activeLevel;

    const starters = [];
    Object.keys(lvl.startAnimals || {}).forEach((type) => {
      const a = C.ANIMALS[type];
      if (a && lvl.startAnimals[type] > 0) starters.push(`<span class="chip">${a.icon} ${esc(C.animalName(type))} ×${lvl.startAnimals[type]}</span>`);
    });
    (lvl.startBuildings || []).forEach((key) => {
      const b = C.BUILDINGS[key];
      if (b) starters.push(`<span class="chip">${b.icon} ${esc(C.loc(b, 'name'))}</span>`);
    });
    Object.keys(lvl.startItems || {}).forEach((prod) => {
      const pr = C.PRODUCTS[prod];
      if (pr && lvl.startItems[prod] > 0) starters.push(`<span class="chip">${pr.icon} ${esc(C.productName(prod))} ×${lvl.startItems[prod]}</span>`);
    });

    const objs = lvl.objectives.map((o) => `
      <li class="brief-obj">
        <span class="brief-obj-ico">${HF.Objectives.icon(o)}</span>
        <span class="brief-obj-text">${esc(HF.Objectives.text(o))}</span>
      </li>`).join('');

    const starsLine = `<span class="par-chip"><b class="stars-inline">★★★</b> ${esc(U.formatTime(lvl.par[0]))}</span>
      <span class="par-chip"><b class="stars-inline dim">★★</b> ${esc(U.formatTime(lvl.par[1]))}</span>`;

    return `
      <div class="modal modal-briefing" role="dialog" aria-modal="true">
        <div class="brief-head">
          <div class="brief-head-ico">${world.icon}</div>
          <div class="brief-head-text">
            <div class="kicker">${esc(t('Level Briefing'))} · ${esc(t('World {n}', { n: lvl.world }))} · ${esc(C.loc(world, 'name'))}</div>
            <h2>${esc(t('Level {n}: {name}', { n: lvl.id, name: C.loc(lvl, 'name') }))}</h2>
          </div>
          <button type="button" class="icon-btn close-btn" data-act="close-overlay" aria-label="${esc(t('Close'))}">✕</button>
        </div>

        <div class="brief-body">
          <div class="brief-col">
            <h3 class="brief-h">🎯 ${esc(t('Mission objectives'))}</h3>
            <ul class="brief-objs">${objs}</ul>

            <h3 class="brief-h">🎁 ${esc(t('First-visit bonus'))}</h3>
            <div class="brief-reward">
              <span class="reward-coin">🪙 <b>${esc(U.fmt(lvl.reward))}</b></span>
              <span class="reward-plus">+</span>
              <span class="reward-star"><span class="star on">★</span> × 3 <small>(${C.STAR_BONUS} ${esc(t('each'))})</small></span>
            </div>
            ${rec ? `<div class="note-line">✔ ${esc(t('Already cleared — replay for a better star record (no coin reward).'))}</div>` : ''}
            ${activeOther ? `<div class="note-line warn">⚠ ${esc(t('Replaces your current unfinished level attempt.'))}</div>` : ''}
          </div>

          <div class="brief-col">
            <h3 class="brief-h">⏱️ ${esc(t('Time limit'))}</h3>
            <div class="brief-timer">
              <span class="timer-big">${esc(U.formatTime(lvl.time))}</span>
              <div class="brief-par">
                <div class="par-label">${esc(t('3-star time'))}</div>
                <div class="par-chips">${starsLine}</div>
              </div>
            </div>

            <h3 class="brief-h">${lvl.bears && lvl.bears.count ? '🐻' : '🌿'} ${esc(t('Bear threat'))}</h3>
            <div class="brief-bears ${lvl.bears && lvl.bears.count ? 'danger' : ''}">
              ${lvl.bears && lvl.bears.count
    ? `${'🐻'.repeat(Math.min(5, lvl.bears.count))} <span>${esc(t('{n} bear(s) may appear', { n: lvl.bears.count }))}</span>`
    : `<span>${esc(t('No bears in this level'))}</span>`}
            </div>

            <h3 class="brief-h">🧺 ${esc(t('Starter supplies'))}</h3>
            <div class="brief-chips">
              ${starters.length ? starters.join('') : `<span class="chip muted">${esc(t('None'))}</span>`}
            </div>
          </div>
        </div>

        <div class="brief-foot">
          <button type="button" class="btn btn-ghost" data-act="close-overlay">${esc(t('Cancel'))}</button>
          ${lockMsg
    ? `<div class="brief-locked">🔒 ${esc(lockMsg)}</div>`
    : `<button type="button" class="btn btn-primary btn-start" data-act="start-level" data-id="${lvl.id}">▶ ${esc(t('Start Level'))}</button>`}
        </div>
      </div>`;
  };

  /** Renders the next-up briefing for the current campaign level. */
  UI.openBriefingFor = function (id) {
    const app = HF.App;
    const lvl = HF.Levels.getLevel(id);
    if (!lvl) return;
    const lockMsg = UI.lockReason(app.profile, id);
    if (lockMsg) {
      app.audio.sfx('error');
      UI.toast(lockMsg, { icon: '🔒', tone: 'warn' });
      return;
    }
    app.openOverlay('briefing', { levelId: id });
  };
})();
