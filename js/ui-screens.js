// Meta screens: home, world map, sanctuary, daily rewards, honours, settings and help.
import { state } from './state.js';
import {
  WORLDS, LEVELS, LEVEL_BY_ID, BOSSES, POWERS, ACHIEVEMENTS,
  DAILY_REWARDS, SANCTUARY, objectivesText, GEM_NAMES
} from './data.js';
import { ICONS } from './art.js';
import { audio } from './audio.js';

const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

const ROOM_ICONS = { hall: 'home', forge: 'flame', archive: 'map', lab: 'spark', core: 'reality' };
const ARTIFACT_ICONS = {
  scale: 'flame', crown: 'crown', core: 'reality', fang: 'claw',
  shard: 'artifact', diadem: 'crown', line: 'rune'
};
const ROOM_HOTSPOTS = {
  hall: { x: 50, y: 61, r: 25 },
  forge: { x: 31, y: 55, r: 21 },
  archive: { x: 72, y: 60, r: 21 },
  core: { x: 50, y: 37, r: 21 },
  lab: { x: 50, y: 24, r: 19 }
};

const roomIcon = (id) => ICONS[ROOM_ICONS[id] || 'home'] || ICONS.info;
const artifactIcon = (icon) => ICONS[ARTIFACT_ICONS[icon] || icon] || ICONS.artifact;
const worldIcon = (world) => ICONS[world.emblem] || ICONS.rune;
const starsHTML = (n = 0) =>
  `<span class="brief-stars">${[0, 1, 2].map(i => `<span class="${i < n ? 'on' : ''}">${ICONS.star}</span>`).join('')}</span>`;

export const screenMethods = {
  // ── Home ─────────────────────────────────────────────────────────
  refreshHome() {
    if (!state?.data) return;
    const rank = state.computeRank();
    const unlocked = state.unlockedLevel;
    const totalStars = state.data.totalStars || 0;
    const levelCount = Object.keys(state.data.levels || {}).length;

    const rankEl = $('#home-rank');
    if (rankEl) rankEl.textContent = rank.name;
    const levelEl = $('#home-level');
    if (levelEl) levelEl.textContent = `LEVEL ${unlocked} / 50`;
    const fill = $('#home-progress-fill');
    if (fill) fill.style.width = `${clamp((totalStars / 150) * 100, 0, 100)}%`;
    const starsEl = $('#home-stars');
    if (starsEl) starsEl.textContent = totalStars;
    const playLabel = $('#home-play-label');
    if (playLabel) {
      if (levelCount >= 50) playLabel.textContent = 'REPLAY THE FINALE';
      else if (unlocked > 1) playLabel.textContent = `CONTINUE — LEVEL ${unlocked}`;
      else playLabel.textContent = 'ENTER THE CAMPAIGN';
    }

    const mid = $('#topbar-mid');
    if (mid) {
      mid.innerHTML = `<div class="rank-pill"><span>${ICONS.crown}</span>${rank.name}<b>· ${totalStars} ★</b></div>`;
    }
    const dot = $('#daily-dot');
    if (dot) dot.classList.toggle('on', state.dailyStatus().claimable);
  },

  // ── World map ───────────────────────────────────────────────────
  renderMap(worldId) {
    const world = WORLDS[worldId] || WORLDS[this.currentMapWorld] || WORLDS.inferno;
    this.currentMapWorld = world.id;
    this.applyWorldTheme(world, document.documentElement);
    this.setWeather(world.weather, world.palette.glow, 52);
    audio.playMusic(world.music, 0);

    const chapter = $('#map-chapter');
    if (chapter) chapter.textContent = world.chapter;
    const nameEl = $('#map-world-name');
    if (nameEl) nameEl.textContent = world.name;
    const subEl = $('#map-world-sub');
    if (subEl) subEl.textContent = world.subtitle;

    const worldLevels = LEVELS.filter(l => l.world === world.id);
    const worldStars = worldLevels.reduce((n, l) => n + (state.data.levels[l.id]?.stars || 0), 0);
    const mapStars = $('#map-stars');
    if (mapStars) mapStars.textContent = worldStars;

    // World tabs.
    const tabs = $('#world-tabs');
    if (tabs) {
      tabs.innerHTML = Object.values(WORLDS).map(w => {
        const locked = !state.isWorldUnlocked(w.id);
        return `<button class="world-tab ${w.id === world.id ? 'active' : ''} ${locked ? 'locked' : ''}"
          style="--wt-glow:${w.palette.glow}" data-action="select-world" data-world="${w.id}"
          ${locked ? 'aria-disabled="true"' : ''} role="tab" aria-selected="${w.id === world.id}">
          <span class="wt-num">${w.chapter}</span>${worldIcon(w)}<span class="wt-name">${w.name}</span>
        </button>`;
      }).join('');
    }

    // Emblem + scenery.
    const emblem = $('#map-emblem');
    if (emblem) emblem.innerHTML = worldIcon(world);
    const starsBg = $('#map-stars-bg');
    if (starsBg) {
      const rng = mulberry(79 + world.index * 131);
      starsBg.innerHTML = Array.from({ length: 46 }, () => {
        const x = (rng() * 100).toFixed(2), y = (rng() * 100).toFixed(2);
        const s = (rng() * 1.8 + 0.7).toFixed(2), o = (rng() * 0.55 + 0.2).toFixed(2);
        return `<i style="position:absolute;left:${x}%;top:${y}%;width:${s}px;height:${s}px;border-radius:50%;background:${rng() > 0.7 ? world.palette.accent : '#fff'};opacity:${o};box-shadow:0 0 ${s * 3}px currentColor"></i>`;
      }).join('');
    }

    // Boss card.
    const boss = BOSSES[world.boss];
    this.mapBoss = boss || null;
    const defeated = !!state.data.bosses[world.boss];
    const card = $('#map-boss-card');
    if (card) card.classList.toggle('defeated', defeated);
    const bossName = $('#map-boss-name');
    if (bossName) bossName.textContent = boss?.name || 'UNKNOWN';
    const bossTitle = $('#map-boss-title');
    if (bossTitle) bossTitle.textContent = boss?.title || '';
    const bossStatus = $('#map-boss-status');
    if (bossStatus) bossStatus.textContent = defeated ? 'FRAGMENT RECOVERED' : 'AWAITING CHALLENGE';

    // Lore / progress.
    const lore = $('#map-lore');
    if (lore) lore.textContent = `“${world.tagline}”`;
    const progLabel = $('#map-world-progress-label');
    if (progLabel) progLabel.textContent = `${worldLevels.filter(l => state.data.levels[l.id]).length} / ${worldLevels.length}`;
    const prog = $('#map-world-progress');
    if (prog) prog.style.width = `${(worldLevels.filter(l => state.data.levels[l.id]).length / worldLevels.length) * 100}%`;

    // Nodes.
    const positions = this.mapNodePositions(worldLevels.length);
    const nodes = $('#map-nodes');
    if (nodes) {
      nodes.innerHTML = worldLevels.map((level, i) => {
        const rec = state.levelRecord(level.id);
        const locked = !state.isLevelUnlocked(level.id);
        const current = level.id === state.unlockedLevel;
        const complete = rec.stars > 0;
        const pos = positions[i];
        const isBoss = !!level.boss;
        return `<button class="map-node ${complete ? 'completed' : ''} ${current ? 'current' : ''} ${locked ? 'locked' : ''} ${isBoss ? 'boss-node' : ''}"
          style="left:${pos.x}%;top:${pos.y}%"
          data-action="open-level" data-level="${level.id}"
          aria-label="Level ${level.id}: ${level.name}${locked ? ' (locked)' : ''}">
          ${isBoss ? `<span class="boss-glyph">${ICONS.crown}</span>` : ''}
          <span class="node-num">${locked ? ICONS.lock : level.id}</span>
          <span class="node-stars">${[0, 1, 2].map(s => `<span class="${s < rec.stars ? 'on' : ''}">${ICONS.star}</span>`).join('')}</span>
          ${isBoss ? `<span class="node-badge">${complete ? 'CLEARED' : 'BOSS'}</span>` : ''}
          <span class="node-label">${level.name}</span>
        </button>`;
      }).join('');
    }
    this.mapPositions = positions;
    this.positionMapNodes();
  },

  mapNodePositions(count) {
    const perRow = count > 6 ? 4 : 3;
    const rows = Math.ceil(count / perRow);
    const top = 18, bottom = 74;
    const positions = [];
    for (let i = 0; i < count; i++) {
      const row = Math.floor(i / perRow);
      const col = i % perRow;
      const inRow = Math.min(perRow, count - row * perRow);
      const forward = row % 2 === 0;
      const slot = forward ? col : (inRow - 1 - col);
      const x = inRow === 1 ? 50 : 13 + slot * (74 / (inRow - 1));
      const y = rows === 1 ? 46 : bottom - row * ((bottom - top) / (rows - 1));
      positions.push({ x: clamp(x, 7, 93), y: clamp(y, 12, 82) });
    }
    return positions;
  },

  positionMapNodes() {
    const positions = this.mapPositions;
    const line = $('#map-path-line'), shadow = $('#map-path-shadow');
    if (!positions?.length || !line) return;
    const d = positions.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(2)} ${p.y.toFixed(2)}`).join(' ');
    line.setAttribute('d', d);
    shadow?.setAttribute('d', d);
  },

  selectWorld(worldId) {
    const world = WORLDS[worldId];
    if (!world) return;
    if (!state.isWorldUnlocked(worldId)) {
      const range = world.levelRange;
      this.toast(`Reach level ${range[0]} to open ${world.name}.`, 'lock');
      audio.invalid();
      return;
    }
    audio.click();
    this.renderMap(worldId);
    state.data.activeWorld = worldId;
    state.save();
  },

  // ── Sanctuary ───────────────────────────────────────────────────
  renderSanctuary(roomId) {
    const rooms = SANCTUARY.rooms;
    const room = rooms.find(r => r.id === roomId) || rooms.find(r => r.id === this.selectedRoomId) || rooms[0];
    this.selectedRoomId = room.id;

    this.applyWorldTheme(WORLDS.reality, document.documentElement);
    this.setWeather('stars', '#ffe08a', 52);
    audio.playMusic('reality', 0);

    const locked = state.data.totalStars < room.requiredStars;
    const progress = state.roomProgress(room);
    const roomIndex = rooms.findIndex(r => r.id === room.id);

    const icon = $('#sanc-room-icon');
    if (icon) icon.innerHTML = roomIcon(room.id);
    const kicker = $('#sanc-room-kicker');
    if (kicker) kicker.textContent = `ROOM ${roman(roomIndex + 1)}`;
    const name = $('#sanc-room-name');
    if (name) name.textContent = room.name;
    const sub = $('#sanc-room-sub');
    if (sub) sub.textContent = room.subtitle;
    const progLabel = $('#sanc-room-progress-label');
    if (progLabel) progLabel.textContent = `${progress.done} / ${progress.total}`;
    const prog = $('#sanc-room-progress');
    if (prog) prog.style.width = `${(progress.done / progress.total) * 100}%`;

    // Hotspots.
    const hotspots = $('#room-hotspots');
    if (hotspots) {
      hotspots.innerHTML = rooms.map((r, i) => {
        const spot = ROOM_HOTSPOTS[r.id] || { x: 50, y: 50, r: 22 };
        const sealed = state.data.totalStars < r.requiredStars;
        const p = state.roomProgress(r);
        const active = r.id === room.id;
        return `<g data-action="open-room" data-room="${r.id}" role="button" aria-label="${r.name}">
          <circle class="room-hotspot-ring ${active ? 'active' : ''} ${sealed ? '' : 'pulse'}"
            cx="${spot.x * 7.6}" cy="${spot.y * 5.4}" r="${spot.r + 6}"></circle>
          <text class="room-hotspot-label" x="${spot.x * 7.6}" y="${spot.y * 5.4 + 3}">${sealed ? 'LOCKED' : r.name.split(' ').slice(-1)[0]}</text>
          ${p.complete ? `<text class="room-hotspot-check" x="${spot.x * 7.6}" y="${spot.y * 5.4 - 17}">✓</text>` : ''}
          <title>${r.name}${sealed ? ` — requires ${r.requiredStars} stars` : ''}</title>
        </g>`;
      }).join('');
    }

    // Restoration list.
    const list = $('#restore-list');
    if (list) {
      list.innerHTML = room.tasks.map((task, i) => {
        const done = !!state.data.sanctuary.tasks[task.id];
        const canAfford = state.stars >= task.cost && state.coins >= task.coins;
        const stateClass = done ? 'done' : locked ? 'locked' : canAfford ? 'available' : '';
        return `<div class="sanc-task ${stateClass}">
          <div class="sanc-task-index">${done ? ICONS.check : roman(i + 1)}</div>
          <div class="sanc-task-main">
            <div class="sanc-task-name">${task.name}</div>
            <div class="sanc-task-desc">${task.desc}</div>
            <div class="sanc-task-cost">
              <span class="cost-chip stars">${ICONS.star}${task.cost}</span>
              <span class="cost-chip coins">${ICONS.coin}${task.coins}</span>
            </div>
          </div>
          ${done ? `<span class="task-done-mark">${ICONS.check}</span>` :
            `<button class="btn btn-secondary btn-restore" data-action="restore-task" data-room="${room.id}" data-task="${task.id}"
              ${locked || !canAfford ? 'disabled' : ''}>${locked ? 'SEALED' : 'RESTORE'}</button>`}
        </div>`;
      }).join('');
    }

    // Room tabs.
    const tabs = $('#sanc-room-tabs');
    if (tabs) {
      tabs.innerHTML = rooms.map(r => {
        const sealed = state.data.totalStars < r.requiredStars;
        const p = state.roomProgress(r);
        return `<button class="room-tab ${r.id === room.id ? 'active' : ''} ${sealed ? 'locked' : ''} ${p.complete ? 'complete' : ''}"
          data-action="open-room" data-room="${r.id}" ${sealed ? 'title="Requires ' + r.requiredStars + ' lifetime stars"' : ''}>
          ${roomIcon(r.id)}<span>${r.name.replace('The ', '')}</span>
        </button>`;
      }).join('');
    }

    // Artifacts.
    const artifactRow = $('#artifact-row');
    if (artifactRow) {
      artifactRow.innerHTML = Object.entries(SANCTUARY.artifacts).map(([id, art]) => {
        const got = state.data.artifacts.includes(id);
        return `<div class="artifact-slot ${got ? 'got' : ''}" title="${got ? art.name + ' — ' + art.desc : 'Recover this fragment from its world guardian'}">
          ${artifactIcon(art.icon)}
        </div>`;
      }).join('');
    }
    const artCount = $('#artifact-count');
    if (artCount) artCount.textContent = `${state.data.artifacts.length} / 7`;

    // Restored visuals.
    for (const r of rooms) {
      const complete = state.roomProgress(r).complete;
      $$(`.sanc-window[data-window="${r.id}"]`).forEach(el => el.classList.toggle('won', complete));
    }
    toggleClass('.sanc-lamp[data-lamp="hall"]', 'on', !!state.data.sanctuary.tasks['hall-lights']);
    setOpacity('.sanc-garden', state.data.sanctuary.tasks['hall-garden'] ? 1 : 0);
    setOpacity('.sanc-core', state.data.sanctuary.tasks['core-cradle'] ? 1 : 0);
    setOpacity('.sanc-lab', state.data.sanctuary.tasks['lab-door'] ? 1 : 0);

    const caption = $('#sanc-caption-text');
    if (caption) caption.textContent = progress.complete ? 'RESTORED' : locked ? `${room.requiredStars} STARS REQUIRED` : progress.done ? 'AWAKENING' : 'DORMANT';
    const lore = $('#sanc-lore');
    if (lore) lore.textContent = progress.complete ? room.story : SANCTUARY.intro;
    const restored = $('#sanc-restored');
    if (restored) restored.textContent = state.data.restoredTasks || 0;
    const roomsDone = $('#sanc-rooms');
    if (roomsDone) roomsDone.textContent = rooms.filter(r => state.roomProgress(r).complete).length;

    this.updateWallet();
  },

  selectRoom(roomId) {
    if (!SANCTUARY.rooms.some(r => r.id === roomId)) return;
    audio.click();
    this.selectedRoomId = roomId;
    this.renderSanctuary(roomId);
  },

  restoreTask(roomId, taskId) {
    const room = SANCTUARY.rooms.find(r => r.id === roomId);
    const task = room?.tasks.find(t => t.id === taskId);
    if (!task) return;
    const result = state.restoreTask(roomId, taskId);
    if (!result.ok) {
      audio.invalid();
      if (result.need === 'stars') this.toast(`You need ${task.cost - state.stars} more stars.`, 'lock');
      else if (result.need === 'coins') this.toast(`You need ${(task.coins - state.coins).toLocaleString()} more coins.`, 'lock');
      else this.toast(result.reason, 'error');
      return;
    }
    audio.unlock();
    state.addStat('restored', 1);
    this.renderSanctuary(roomId);
    this.updateWallet();
    for (const a of result.achievements || []) {
      this.toast(`Honour unlocked — ${a.name} (+${a.reward} coins)`, 'success', 'trophy');
    }
    if (result.roomComplete) {
      this.toast(`${room.name} fully restored.`, 'success', 'home');
      setTimeout(() => this.cinematic({
        speaker: 'MIRA',
        title: `${room.name.toUpperCase()} RESTORED`,
        text: room.story,
        color: '#ffe08a',
        duration: 3400,
        kind: 'story'
      }), 400);
    } else {
      this.toast(`${task.name} restored.`, 'success');
    }
  },

  // ── Daily rewards ───────────────────────────────────────────────
  openDaily() {
    const st = state.dailyStatus();
    const days = DAILY_REWARDS.map((r, i) => {
      const claimed = i < st.streak && !(i === st.dayIndex && st.claimable);
      const today = st.claimable && i === st.dayIndex;
      return `<div class="daily-day ${claimed ? 'claimed' : ''} ${today ? 'today' : ''}">
        <span class="dd-label">DAY ${i + 1}</span>
        <span class="dd-icon">${ICONS[r.icon] || ICONS.coin}</span>
        <span class="dd-coins">+${r.coins}${r.stars ? ` · ${r.stars}★` : ''}</span>
        ${claimed ? `<span class="dd-check">${ICONS.check}</span>` : ''}
      </div>`;
    }).join('');
    this.openModal({
      type: 'daily',
      closable: true,
      html: `${this.headerHTML({ kicker: 'THE CORE PROVIDES', title: 'DAILY REWARDS', sub: 'Return each day to keep the Sanctuary lights burning.' })}
        <div class="modal-body">
          <div class="daily-grid">${days}</div>
          <div class="daily-streak"><span>Current streak</span><b>${st.streak} DAY${st.streak === 1 ? '' : 'S'}</b></div>
          <div class="daily-note">${st.claimable ? 'Your reward is ready. Claim it to continue the streak.' : 'Already claimed today. The next reward arrives at midnight.'}</div>
        </div>
        <div class="modal-actions">
          <button class="btn btn-primary" data-action="claim-daily" ${st.claimable ? '' : 'disabled'}>
            ${ICONS.calendar} ${st.claimable ? `CLAIM ${st.reward.label.toUpperCase()}` : 'CLAIMED TODAY'}
          </button>
          <button class="btn btn-secondary auto" data-action="close-modal">CLOSE</button>
        </div>`
    });
  },

  claimDaily() {
    const reward = state.claimDaily();
    if (!reward) { audio.invalid(); this.toast('Daily reward already claimed.', 'lock'); return; }
    audio.coin();
    this.toast(`+${reward.coins} coins${reward.stars ? ` · +${reward.stars} star` : ''}`, 'success', 'calendar');
    for (const a of reward.achievements || []) {
      this.toast(`Honour unlocked — ${a.name} (+${a.reward} coins)`, 'success', 'trophy');
    }
    this.updateWallet();
    this.refreshHome();
    this.renderSanctuary(this.selectedRoomId || 'hall');
    this.openDaily();
  },

  // ── Honours ─────────────────────────────────────────────────────
  openAchievements() {
    const list = ACHIEVEMENTS.map(a => {
      const done = !!state.data.achievements[a.id];
      const [cur, target] = state.sanitizeAchievementProgress(a);
      const pct = clamp((cur / Math.max(1, target)) * 100, 0, 100);
      return `<div class="ach-item ${done ? 'done' : ''}">
        <div class="ach-icon">${ICONS[a.icon] || ICONS.trophy}</div>
        <div class="ach-main">
          <div class="ach-name">${a.name}</div>
          <div class="ach-desc">${a.desc}</div>
          <div class="ach-progress"><i style="width:${done ? 100 : pct}%"></i></div>
        </div>
        <div class="ach-reward">${done ? `<span class="ach-done">${ICONS.check} CLAIMED</span>` : `<b>+${a.reward}</b><span>COINS</span>`}</div>
      </div>`;
    }).join('');
    const earned = Object.keys(state.data.achievements).length;
    this.openModal({
      type: 'achievements',
      closable: true,
      html: `${this.headerHTML({ kicker: 'DEEDS OF THE LAST ENGINEER', title: 'HONOURS', sub: `${earned} of ${ACHIEVEMENTS.length} honours earned · ${state.data.totalStars} lifetime stars` })}
        <div class="modal-body"><div class="ach-list">${list}</div></div>
        <div class="modal-actions"><button class="btn btn-secondary auto" data-action="close-modal">CLOSE</button></div>`
    });
  },

  // ── Settings ────────────────────────────────────────────────────
  openSettings() {
    const s = state.data.settings;
    const pausedGame = this.game?.paused ? this.game : null;
    const row = (key, name, desc) => `<div class="setting-row">
      <div class="setting-copy"><div class="setting-name">${name}</div><div class="setting-desc">${desc}</div></div>
      <button class="switch ${s[key] ? 'on' : ''}" data-action="toggle-setting" data-setting="${key}" aria-label="Toggle ${name}" aria-pressed="${!!s[key]}"></button>
    </div>`;
    this.openModal({
      type: 'settings',
      closable: true,
      onClose: () => { if (pausedGame?.paused) this.showPause(pausedGame); },
      html: `${this.headerHTML({ kicker: 'CORE CALIBRATION', title: 'SETTINGS', sub: 'Tune the signal of seven dimensions.' })}
        <div class="modal-body">
          <div class="settings-list">
            ${row('music', 'Procedural score', 'Original music generated for every dimension.')}
            ${row('sfx', 'Sound effects', 'Crystal impacts, powers and boss roars.')}
            ${row('shake', 'Screen shake', 'Impact feedback during matches and attacks.')}
            <div class="setting-row">
              <div class="setting-copy"><div class="setting-name">Master volume</div><div class="setting-desc">Overall loudness of music and effects.</div></div>
              <div class="volume-row" style="width:150px">
                <input id="volume-slider" type="range" min="0" max="100" value="${Math.round((s.volume ?? 0.7) * 100)}"
                  style="background:linear-gradient(90deg,var(--gold) ${(s.volume ?? 0.7) * 100}%,rgba(255,255,255,.1) ${(s.volume ?? 0.7) * 100}%)">
                <span id="volume-label">${Math.round((s.volume ?? 0.7) * 100)}%</span>
              </div>
            </div>
          </div>
          <div class="danger-zone">
            <button class="danger-btn" data-action="reset-progress">Erase all campaign progress</button>
          </div>
          <div class="settings-credit">CHAOSSCAPES · THE LAST REALITY<br>50 levels · 7 dimensions · one last engineer</div>
        </div>
        <div class="modal-actions"><button class="btn btn-secondary auto" data-action="close-modal">CLOSE</button></div>`
    });
  },

  toggleSetting(key) {
    const s = state.data.settings;
    state.setSetting(key, !s[key]);
    audio.setSettings(state.data.settings);
    if (key === 'music' && !state.data.settings.music) audio.stopMusic();
    if (key === 'music' && state.data.settings.music) {
      const world = this.screenName === 'game' ? this.game?.world : WORLDS[this.currentMapWorld];
      audio.playMusic(world?.music || 'menu', this.game?.phase || 0);
    }
    if (this.modalInfo?.type === 'settings') this.openSettings();
    this.toast(`${key === 'music' ? 'Music' : key === 'sfx' ? 'Sound effects' : 'Screen shake'} ${state.data.settings[key] ? 'on' : 'off'}.`, 'info');
  },

  confirmReset() {
    this.openModal({
      type: 'confirm',
      closable: true,
      className: 'slim',
      html: `${this.headerHTML({ kicker: 'POINT OF NO RETURN', title: 'ERASE PROGRESS?', sub: 'This cannot be undone.' })}
        <div class="modal-body">
          <div class="defeat-sub">Every level, star, artifact, restoration and honour will be returned to the void. Your audio settings will survive.</div>
        </div>
        <div class="modal-actions">
          <button class="btn btn-danger" data-action="confirm-reset">ERASE EVERYTHING</button>
          <button class="btn btn-secondary auto" data-action="close-modal">KEEP PLAYING</button>
        </div>`
    });
  },

  doReset() {
    state.reset();
    this.closeModal(true);
    this.selectedRoomId = 'hall';
    this.selectedLevel = null;
    this.pendingBoosts = { moves: false, energy: false };
    this.boostLevel = null;
    this.mapBoss = null;
    this.goHome();
    this.toast('Reality reset. The campaign is yours to rebuild.', 'success', 'refresh');
  },

  // ── Help ────────────────────────────────────────────────────────
  openHelp() {
    const pausedGame = this.game?.paused ? this.game : null;
    const specials = [
      ['rocket', 'Rocket — match 4 in a line. Clears a row or column.'],
      ['bomb', 'Mega Bomb — match in an L or T shape. Blasts a 3×3 crater.'],
      ['bolt', 'Lightning Storm — match 5 in a line. Strikes 7 scattered crystals.'],
      ['reality', 'Reality Breaker — match 6+ or 9 in a block. Clears the board.']
    ];
    this.openModal({
      type: 'help',
      closable: true,
      onClose: () => { if (pausedGame?.paused) this.showPause(pausedGame); },
      html: `${this.headerHTML({ kicker: 'FIELD MANUAL', title: 'HOW TO PLAY', sub: 'Match crystals. Break reality. Bring the worlds home.' })}
        <div class="modal-body">
          <div class="help-list">
            <div class="help-item"><span class="help-num">1</span><div class="help-copy"><b>Swap neighbouring crystals</b> to make a line of three or more. Drag across two crystals, or tap one then the other.</div></div>
            <div class="help-item"><span class="help-num">2</span><div class="help-copy"><b>Matches damage bosses and charge Surge Energy.</b> Power hits refund only a fraction, so save energy for the right moment. Bosses resist raw explosions.</div></div>
            <div class="help-item"><span class="help-num">3</span><div class="help-copy"><b>Ice, locks, crates and totems</b> block the board. Match adjacent to them, or hit them directly with powers.</div></div>
            <div class="help-item"><span class="help-num">4</span><div class="help-copy"><b>Tap a special crystal</b> to detonate it, or swap two specials together for a larger reaction. Chains stop after two specials, and Meteor Strike has two charges per level.</div></div>
            <div class="help-item"><span class="help-num">5</span><div class="help-copy"><b>Complete the objectives</b> before your moves run out. Stars are awarded by score; lifetime stars rebuild the Sanctuary.</div></div>
          </div>
          <div class="help-specials">${specials.map(([icon, text]) => `<div class="help-special">${ICONS[icon] || ICONS.spark}<span>${text}</span></div>`).join('')}</div>
        </div>
        <div class="modal-actions"><button class="btn btn-primary auto" data-action="close-modal">UNDERSTOOD</button></div>`
    });
  }
};

// ── Helpers ────────────────────────────────────────────────────────
function roman(n) {
  return ['0', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII'][n] || String(n);
}
function setOpacity(sel, value) {
  const el = $(sel);
  if (el) el.style.opacity = String(value);
}
function toggleClass(sel, cls, on) {
  $$(sel).forEach(el => el.classList.toggle(cls, on));
}
function mulberry(a) {
  return function () {
    a |= 0; a = a + 0x6D2B79F5 | 0;
    let t = Math.imul(a ^ a >>> 15, 1 | a);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}
