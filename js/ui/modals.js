/* Happy Farm: Ultimate Farmer — modal flows: pause, settings, help, confirm, victory, defeat */
(function () {
  'use strict';
  const HF = (window.HF = window.HF || {});
  const UI = (HF.UI = HF.UI || {});
  const C = HF.Catalog;
  const U = HF.Utils;
  const t = (s, v) => HF.t(s, v);
  const esc = UI.esc;

  /* ───────────── pause ───────────── */
  UI.renderPause = function () {
    return `
      <div class="modal modal-pause" role="dialog" aria-modal="true">
        <div class="pause-art"><span class="pause-art-emoji">🧑‍🌾</span><span class="pause-art-badge">⏸️</span></div>
        <div class="kicker">⏸️ ${esc(t('Paused'))}</div>
        <h2>${esc(t('Farm is paused'))}</h2>
        <p class="modal-sub">${esc(t('Your animals are waiting for you.'))}</p>
        <div class="pause-actions">
          <button type="button" class="btn btn-primary btn-wide btn-big" data-act="resume-game">▶ ${esc(t('Resume'))}</button>
          <div class="pause-grid">
            <button type="button" class="btn btn-soft" data-act="pause-restart">↻ ${esc(t('Restart Level'))}</button>
            <button type="button" class="btn btn-soft" data-act="open-settings">⚙️ ${esc(t('Settings'))}</button>
            <button type="button" class="btn btn-soft" data-act="open-help">📖 ${esc(t('How to Play'))}</button>
            <button type="button" class="btn btn-soft btn-danger-soft" data-act="quit-to-menu">🏠 ${esc(t('Main Menu'))}</button>
          </div>
        </div>
        <div class="pause-note">💾 ${esc(t('Automatic saves are ON'))}</div>
      </div>`;
  };

  /* ───────────── settings ───────────── */
  UI.renderSettings = function () {
    const app = HF.App;
    const s = app.profile.settings;
    const musicPct = Math.round(s.music * 100);
    const sfxPct = Math.round(s.sfx * 100);

    const qual = ['low', 'medium', 'high'].map((q) => {
      const label = q === 'low' ? t('Low') : q === 'medium' ? t('Medium') : t('High');
      return `<button type="button" class="seg-btn ${s.quality === q ? 'active' : ''}" data-act="set-quality" data-q="${q}">${esc(label)}</button>`;
    }).join('');

    const langs = [
      { code: 'en', flag: '🇬🇧', label: 'English' },
      { code: 'es', flag: '🇪🇸', label: 'Español' },
    ].map((l) => `<button type="button" class="seg-btn lang-btn ${s.lang === l.code ? 'active' : ''}" data-act="set-lang" data-lang="${l.code}"><span>${l.flag}</span> ${esc(l.label)}</button>`).join('');

    return `
      <div class="modal modal-settings" role="dialog" aria-modal="true">
        ${UI.pageHead(t('Settings'), '⚙️ ' + t('Settings'), '', {})}
        <div class="settings-body" data-scroll="settings">
          <section class="set-section">
            <h3 class="set-h">🎵 ${esc(t('Music Volume'))} &amp; 🔊 ${esc(t('SFX Volume'))}</h3>
            <div class="set-card">
              <label class="slider-row">
                <span class="slider-ico">🎵</span>
                <span class="slider-label">${esc(t('Music Volume'))}</span>
                <input type="range" min="0" max="100" step="1" value="${musicPct}" data-slider="music" aria-label="${esc(t('Music Volume'))}">
                <output class="slider-out" id="out-music">${musicPct}%</output>
              </label>
              <label class="slider-row">
                <span class="slider-ico">🔊</span>
                <span class="slider-label">${esc(t('SFX Volume'))}</span>
                <input type="range" min="0" max="100" step="1" value="${sfxPct}" data-slider="sfx" aria-label="${esc(t('SFX Volume'))}">
                <output class="slider-out" id="out-sfx">${sfxPct}%</output>
              </label>
            </div>
          </section>

          <section class="set-section">
            <h3 class="set-h">🌍 ${esc(t('Language'))}</h3>
            <div class="seg-row">${langs}</div>
          </section>

          <section class="set-section">
            <h3 class="set-h">🎨 ${esc(t('Graphics'))}</h3>
            <div class="seg-row">${qual}</div>
            <p class="set-note">${esc(t('High quality uses sharper sprites and extra effects. Lower it if your device feels warm.'))}</p>
          </section>

          <section class="set-section">
            <h3 class="set-h">📳 ${esc(t('Haptics'))}</h3>
            <button type="button" class="toggle-btn ${s.haptics ? 'on' : ''}" data-act="toggle-haptics" role="switch" aria-checked="${s.haptics ? 'true' : 'false'}">
              <span class="toggle-knob"></span>
              <span class="toggle-text">${esc(s.haptics ? t('On') : t('Off'))}</span>
            </button>
          </section>

          <section class="set-section">
            <h3 class="set-h">💾 ${esc(t('Automatic saves are ON'))}</h3>
            <p class="set-note">💾 ${esc(t('Settings saved automatically.'))}</p>
          </section>

          <section class="set-section danger-zone">
            <h3 class="set-h">⚠️ ${esc(t('Reset Game Progress'))}</h3>
            <p class="set-note">${esc(t('This permanently deletes your farm, coins, levels, stars and upgrades. This cannot be undone.'))}</p>
            <button type="button" class="btn btn-danger btn-soft-danger" data-act="reset-progress">🗑️ ${esc(t('Reset Game Progress'))}</button>
          </section>
        </div>
        <div class="modal-actions">
          <button type="button" class="btn btn-primary" data-act="close-overlay">✔ ${esc(t('Back'))}</button>
        </div>
      </div>`;
  };

  /* ───────────── how to play ───────────── */
  UI.renderHelp = function () {
    const sections = [
      { icon: '🌱', title: t('Crops'), text: t('Tap empty soil plots to plant and water them. Tap growing crops to give them a splash of water, or tap the well to water every plot at once. Tap golden, ready crops to harvest.') },
      { icon: '🐔', title: t('Animals'), text: t('Feed animals with grass (or grain for pigs), and they will happily produce eggs, milk, wool and more. Tap an animal to feed, upgrade or sell it. Tap products on the ground to collect them.') },
      { icon: '🏭', title: t('Factories'), text: t('Tap a factory to choose a recipe, start production and collect finished goods. Factories need ingredients from your barn and have limited capacity.') },
      { icon: '🚚', title: t('Truck & Market'), text: t('Open the truck, load goods from your barn and send it to market. Better truck upgrades mean bigger loads and faster deliveries.') },
      { icon: '🐻', title: t('Bears & Cages'), text: t('Bears sneak in to grab animals! Tap a bear to trap it in an empty cage, then sell it from the cage for coins. Full cages mean no capture — sell bears or buy more cages.') },
      { icon: '⭐', title: t('Levels & Stars'), text: t('Complete every objective before the timer runs out. Finish faster to earn up to three stars. Stars and rewards unlock new worlds, animals and factories.') },
    ];
    return `
      <div class="modal modal-help" role="dialog" aria-modal="true">
        ${UI.pageHead(t('How to Play'), '📖 ' + t('How to Play'), '', {})}
        <div class="help-body" data-scroll="help">
          <div class="help-intro">👋 <b>${esc(t('Welcome, farmer!'))}</b> ${esc(t('Tap any building, animal or product to interact'))}.</div>
          <div class="help-grid">
            ${sections.map((s) => `
              <section class="help-card">
                <div class="help-ico">${s.icon}</div>
                <div class="help-text"><h3>${esc(s.title)}</h3><p>${esc(s.text)}</p></div>
              </section>`).join('')}
          </div>
        </div>
        <div class="modal-actions">
          <button type="button" class="btn btn-primary btn-wide" data-act="close-overlay">👍 ${esc(t('Got it — let\'s farm!'))}</button>
        </div>
      </div>`;
  };

  /* ───────────── confirm ───────────── */
  UI.renderConfirm = function () {
    const c = HF.App.pendingConfirm || {};
    const danger = c.tone === 'danger';
    return `
      <div class="modal modal-confirm" role="alertdialog" aria-modal="true">
        <div class="confirm-ico ${danger ? 'danger' : ''}">${c.icon || (danger ? '⚠️' : '❓')}</div>
        <h2>${esc(c.title || '')}</h2>
        <p class="modal-sub">${esc(c.body || '')}</p>
        <div class="modal-actions">
          <button type="button" class="btn btn-ghost" data-act="confirm-no">${esc(c.cancelLabel || t('Cancel'))}</button>
          <button type="button" class="btn ${danger ? 'btn-danger' : 'btn-primary'}" data-act="confirm-yes">${esc(c.confirmLabel || t('Confirm'))}</button>
        </div>
      </div>`;
  };

  /* ───────────── victory ───────────── */
  function confettiHtml() {
    const cols = ['#ffd34d', '#ff8c3a', '#ef5d6a', '#6cc35f', '#63b8f0', '#b895f4', '#fff1b8'];
    let out = '';
    for (let i = 0; i < 26; i++) {
      const left = Math.round(U.hash(i * 3.1 + 1) * 100);
      const delay = (U.hash(i * 5.7 + 2) * 1.2).toFixed(2);
      const dur = (1.8 + U.hash(i * 2.3 + 4) * 1.4).toFixed(2);
      const col = cols[i % cols.length];
      const rot = Math.round(U.hash(i * 7.7) * 360);
      out += `<i style="left:${left}%;--c:${col};--d:${delay}s;--t:${dur}s;--r:${rot}deg"></i>`;
    }
    return `<div class="confetti" aria-hidden="true">${out}</div>`;
  }

  UI.renderVictory = function (res) {
    if (!res) return '';
    const profile = HF.App.profile;
    const starHtml = [0, 1, 2].map((i) => `<span class="big-star ${i < res.stars ? 'on' : ''}" style="--i:${i}">★</span>`).join('');
    const rewardRows = res.firstClear
      ? `<div class="reward-row"><span>${esc(t('Level reward'))}</span><b>${UI.coinTag(res.baseReward)}</b></div>
         <div class="reward-row"><span>${esc(t('Star bonus'))} <small>(${res.stars} ★ × ${C.STAR_BONUS})</small></span><b>${UI.coinTag(res.starBonus)}</b></div>`
      : `<div class="reward-row muted"><span colspan="2">${esc(t('Already cleared — replay for a better star record (no coin reward).'))}</span></div>`;

    return `
      <div class="modal modal-result modal-victory" role="dialog" aria-modal="true">
        ${confettiHtml()}
        <div class="result-head">
          <div class="result-medal">${res.campaignComplete ? '👑' : '🏆'}</div>
          <div class="kicker">✨ ${esc(t('Victory!'))}</div>
          <h2>${esc(res.campaignComplete ? t('Campaign Complete!') : t('Level Complete!'))}</h2>
          <div class="result-level">${esc(t('Level {n}: {name}', { n: res.levelId, name: res.levelName }))}</div>
          <div class="result-stars">${starHtml}</div>
          ${res.newRecord ? `<div class="record-badge">🏅 ${esc(t('New record!'))}</div>` : ''}
        </div>

        ${res.unlockedWorld ? `<div class="unlock-banner">🎉 ${esc(t('You unlocked World {n}: {name}!', { n: res.unlockedWorld.id, name: C.loc(res.unlockedWorld, 'name') }))}</div>` : ''}
        ${res.campaignComplete ? `<div class="unlock-banner golden">👑 ${esc(t('You are the Ultimate Farmer! All 60 levels conquered.'))}</div>` : ''}

        <div class="result-body">
          <div class="result-card rewards-card">
            <h3>🎁 ${esc(t('Reward earned'))}</h3>
            ${rewardRows}
            <div class="reward-row total"><span>${esc(t('Reward earned'))}</span><b>${UI.coinTag(res.totalReward)}</b></div>
          </div>
          <div class="result-card stats-card">
            <h3>📊 ${esc(t('Earned this level'))}</h3>
            <div class="stat-row"><span>⏱️ ${esc(t('Time used'))}</span><b>${esc(U.formatTime(res.elapsed))}</b></div>
            <div class="stat-row"><span>🪙 ${esc(t('Earned this level'))}</span><b>${esc(U.fmt(res.earned))}</b></div>
            <div class="stat-row"><span>🚚 ${esc(t('Delivered'))}</span><b>${esc(U.fmt(res.delivered))}</b></div>
            <div class="stat-row"><span>🐻 ${esc(t('Bears captured'))}</span><b>${esc(U.fmt(res.captured))}</b></div>
          </div>
        </div>

        <div class="wallet-line">🪙 ${esc(t('Coins'))}: <b>${esc(U.fmt(profile.wallet || 0))}</b></div>

        <div class="result-actions">
          ${res.levelId < 60 ? `<button type="button" class="btn btn-primary btn-wide btn-big" data-act="next-level" data-id="${res.levelId + 1}">▶ ${esc(t('Next Level'))}</button>` : ''}
          <div class="result-grid">
            <button type="button" class="btn btn-soft" data-act="replay-level" data-id="${res.levelId}">↻ ${esc(t('Replay'))}</button>
            <button type="button" class="btn btn-soft" data-act="go-map-after" data-id="${res.levelId}">🗺️ ${esc(t('View Level Map'))}</button>
            <button type="button" class="btn btn-soft" data-act="go-menu-after">🏠 ${esc(t('Main Menu'))}</button>
          </div>
        </div>
      </div>`;
  };

  /* ───────────── defeat ───────────── */
  UI.renderDefeat = function (res) {
    if (!res) return '';
    const remaining = res.remaining || [];
    const rows = remaining.map((o) => {
      const pct = Math.max(0, Math.min(1, o.value / Math.max(1, o.target)));
      return `
        <li class="remain-row">
          <span class="remain-ico">${o.icon}</span>
          <span class="remain-main">
            <span class="remain-text">${esc(o.text)}</span>
            <span class="remain-bar"><i style="width:${Math.round(pct * 100)}%"></i></span>
          </span>
          <b class="remain-count">${esc(U.fmt(Math.min(o.value, o.target)))}/${esc(U.fmt(o.target))}</b>
        </li>`;
    }).join('');

    return `
      <div class="modal modal-result modal-defeat" role="dialog" aria-modal="true">
        <div class="result-head">
          <div class="result-medal defeat-medal">⏰</div>
          <div class="kicker">😵 ${esc(t('Out of Time!'))}</div>
          <h2>${esc(t('Out of Time!'))}</h2>
          <div class="result-level">${esc(t('Level {n}: {name}', { n: res.levelId, name: res.levelName }))}</div>
          <p class="defeat-sub">${esc(t('Time\'s up before all objectives were complete.'))}<br>${esc(t('The farm needs a little more care. Try again!'))}</p>
        </div>

        <div class="result-body single">
          <div class="result-card remains-card">
            <h3>🎯 ${esc(t('Still to do'))}</h3>
            ${rows.length ? `<ul class="remain-list">${rows}</ul>` : `<div class="note-line">${esc(t('All objectives complete!'))}</div>`}
          </div>
        </div>

        <div class="defeat-stats">
          <span>⏱️ ${esc(t('Time used'))}: <b>${esc(U.formatTime(res.elapsed))}</b></span>
          <span>🪙 ${esc(t('Earned this level'))}: <b>${esc(U.fmt(res.earned))}</b></span>
          <span>🚚 ${esc(t('Delivered'))}: <b>${esc(U.fmt(res.delivered))}</b></span>
          <span>🐻 ${esc(t('Bears captured'))}: <b>${esc(U.fmt(res.captured))}</b></span>
        </div>

        <div class="result-actions">
          <button type="button" class="btn btn-primary btn-wide btn-big" data-act="retry-level" data-id="${res.levelId}">↻ ${esc(t('Try Again'))}</button>
          <div class="result-grid">
            <button type="button" class="btn btn-soft" data-act="go-map-after" data-id="${res.levelId}">🗺️ ${esc(t('View Level Map'))}</button>
            <button type="button" class="btn btn-soft" data-act="go-menu-after">🏠 ${esc(t('Main Menu'))}</button>
          </div>
        </div>
      </div>`;
  };
})();
