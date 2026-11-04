// Game HUD, power dock, mission briefings, pause, victory and defeat flow.
import { state } from './state.js';
import {
  LEVELS, LEVEL_BY_ID, WORLDS, BOSSES, POWERS, GEM_NAMES,
  objectivesText, levelStarsThresh
} from './data.js';
import { ICONS } from './art.js';
import { audio } from './audio.js';

const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

const BOOSTS = {
  moves: { id: 'moves', name: 'Reality Patch', desc: '+5 moves for this attempt.', cost: 150, icon: 'refresh' },
  energy: { id: 'energy', name: 'Surge Capacitor', desc: 'Begin with +40 surge energy.', cost: 100, icon: 'energy' }
};

const GOAL_ICONS = { score: 'star', collect: 'spark', blockers: 'lock', totems: 'artifact', boss: 'eye' };
const ARTIFACT_ICONS = {
  scale: 'flame', crown: 'crown', core: 'reality', fang: 'claw',
  shard: 'artifact', diadem: 'crown', line: 'rune'
};
const artifactIcon = (icon) => ICONS[ARTIFACT_ICONS[icon] || icon] || ICONS.artifact;
const starsRow = (n = 0, cls = '') =>
  `<span class="${cls}">${[0, 1, 2].map(i => `<span class="${i < n ? 'on' : ''}">${ICONS.star}</span>`).join('')}</span>`;

function goalLabel(goal, boss) {
  switch (goal.type) {
    case 'score': return `Reach ${goal.target.toLocaleString()} points`;
    case 'collect': return `Collect ${goal.target} ${GEM_NAMES[goal.color] || ''} crystals`;
    case 'blockers': return `Break ${goal.target} seals & obstacles`;
    case 'totems': return `Destroy ${goal.target} enemy totems`;
    case 'boss': return `Defeat ${boss?.name || 'the guardian'}`;
    default: return goal.type;
  }
}
function goalProgressText(goal) {
  if (goal.type === 'score') return `${Math.min(goal.target, Math.round(goal.progress)).toLocaleString()} / ${goal.target.toLocaleString()}`;
  if (goal.type === 'boss') return `${Math.round((goal.progress / Math.max(1, goal.target)) * 100)}%`;
  return `${Math.min(goal.target, Math.floor(goal.progress))} / ${goal.target}`;
}

export const gameUIMethods = {
  // ── Game entry + HUD ────────────────────────────────────────────
  showGame(game) {
    this.game = game;
    this.hideOverlays();
    this.showScreen('game');
    this.applyWorldTheme(game.world, document.documentElement);
    this.setWeather(game.world.weather, game.world.palette.glow, 38);
    this.lastScore = 0;
    this.comboTimer = null;
    this.selectedLevel = game.level?.id;
    this.updateWallet();

    const worldLabel = $('#game-world-label');
    if (worldLabel) worldLabel.textContent = `${game.world.name} · ${game.world.subtitle}`;
    const levelLabel = $('#game-level-label');
    if (levelLabel) levelLabel.textContent = `LEVEL ${game.level.id} — ${game.level.name}`;
    const status = $('#board-status-text');
    if (status) status.textContent = 'SWAP OR TAP A CRYSTAL';
    $('#score-value') && ($('#score-value').textContent = '0');
    $('#score-gain')?.classList.remove('pop');
    this.setArmedPower(null);

    const backdrop = $('#game-backdrop');
    if (backdrop) {
      backdrop.style.backgroundImage = `radial-gradient(ellipse at 50% 42%, ${game.world.palette.glow}22, transparent 55%),
        radial-gradient(ellipse at 85% 15%, ${game.world.palette.accent}12, transparent 45%)`;
    }
  },

  updateHUD(snapshot) {
    if (!snapshot) return;
    const moves = snapshot.moves ?? 0;
    const movesValue = $('#moves-value');
    if (movesValue) movesValue.textContent = moves;
    $('#moves-orb')?.classList.toggle('low', moves <= 5);

    const scoreValue = $('#score-value');
    if (scoreValue) scoreValue.textContent = (snapshot.score || 0).toLocaleString();

    // Objectives.
    const goalsEl = $('#goals-list');
    if (goalsEl) {
      goalsEl.innerHTML = (snapshot.goals || []).map(goal => {
        const pct = clamp((goal.progress / Math.max(1, goal.target)) * 100, 0, 100);
        const done = goal.progress >= goal.target;
        return `<div class="goal ${done ? 'done' : ''}">
          <span class="goal-icon">${ICONS[GOAL_ICONS[goal.type] || 'spark'] || ICONS.spark}</span>
          <div class="goal-main">
            <div class="goal-label">${goalLabel(goal, snapshot.boss)}</div>
            <div class="goal-sub">
              <span class="goal-bar"><i style="width:${done ? 100 : pct}%"></i></span>
              <span class="goal-count">${goalProgressText(goal)}</span>
            </div>
          </div>
        </div>`;
      }).join('');
    }

    // Energy.
    const energy = clamp(Math.round(snapshot.energy || 0), 0, 100);
    const fill = $('#energy-fill');
    if (fill) fill.style.width = `${energy}%`;
    const energyValue = $('#energy-value');
    if (energyValue) energyValue.textContent = energy;

    this.updatePowerStates(snapshot);

    // Field intel + status.
    const intel = $('#intel-text');
    if (intel) {
      if (snapshot.boss && snapshot.bossHp > 0) {
        const phase = snapshot.boss.phases?.[snapshot.phase || 0];
        intel.textContent = `${snapshot.boss.name} — ${phase?.name || 'phase unknown'}. Every crystal you clear cuts through his hold on this board.`;
      } else {
        intel.textContent = this.game?.world?.tagline || 'The Reality Core is listening. Every match feeds it.';
      }
    }
    const armed = this.game?.board?.armedPower;
    const status = $('#board-status-text');
    if (status && !armed) {
      status.textContent = moves > 0 ? 'SWAP OR TAP A CRYSTAL' : 'NO MOVES REMAIN';
    }
  },

  renderPowers(game = this.game) {
    const html = Object.values(POWERS).map(p => {
      const locked = !(game?.snapshot?.()?.unlockedPowers || state.data.unlockedPowers).includes(p.id);
      return `<button class="power-btn ${p.id === 'reality' ? 'reality-btn' : ''} ${locked ? 'locked' : ''}"
        style="--pw:${p.color}" data-action="arm-power" data-power="${p.id}" title="${p.desc}">
        <span class="pw-icon">${ICONS[p.icon] || ICONS.spark}</span>
        <span class="pw-name">${p.name}</span>
        <span class="pw-short">${p.short}</span>
        <span class="pw-cost"><b>${p.cost}</b> ENERGY</span>
        <span class="pw-lock" ${locked ? '' : 'style="display:none"'}>${ICONS.lock}</span>
      </button>`;
    }).join('');
    const grid = $('#power-grid');
    if (grid) grid.innerHTML = html;
    const mobile = $('#powers-mobile');
    if (mobile) mobile.innerHTML = html;
    this.updatePowerStates(game?.snapshot?.() || this.game?.snapshot?.());
  },

  updatePowerStates(snapshot = this.game?.snapshot?.()) {
    if (!snapshot) return;
    const energy = snapshot.energy || 0;
    const unlocked = snapshot.unlockedPowers || state.data.unlockedPowers;
    const armed = this.game?.board?.armedPower;
    for (const btn of $$('.power-btn')) {
      const id = btn.dataset.power;
      const p = POWERS[id];
      if (!p) continue;
      const locked = !unlocked.includes(id);
      const charges = snapshot.powerCharges?.[id];
      const noCharges = !!p.charges && charges !== undefined && charges <= 0;
      const spent = (id === 'reality' && snapshot.usedReality) || noCharges;
      const affordable = energy >= p.cost && !spent;
      btn.classList.toggle('locked', locked);
      btn.classList.toggle('disabled', !locked && !affordable && armed !== id);
      btn.classList.toggle('ready', !locked && affordable);
      btn.classList.toggle('armed', armed === id);
      const cost = btn.querySelector('.pw-cost');
      if (cost) {
        cost.innerHTML = locked ? `LV ${p.unlock}`
          : noCharges ? 'SPENT'
          : spent ? 'SPENT'
          : p.charges ? `<b>${p.cost}</b> NRG · ${charges ?? p.charges}×`
          : `<b>${p.cost}</b> ENERGY`;
      }
      if (!locked) {
        const chargeNote = p.charges ? ` · ${charges ?? 0} charges left` : '';
        btn.title = `${p.name} — ${p.desc}${chargeNote}`;
      }
      const lock = btn.querySelector('.pw-lock');
      if (lock) lock.style.display = locked ? '' : 'none';
    }
  },

  setArmedPower(type) {
    const armed = !!type;
    for (const btn of $$('.power-btn')) btn.classList.toggle('armed', btn.dataset.power === type);
    $('#board-aim')?.classList.toggle('on', armed);
    const status = $('#board-status-text');
    if (status) {
      status.textContent = armed
        ? `TARGET SELECTED — ${POWERS[type]?.name.toUpperCase() || 'POWER'} READY`
        : 'SWAP OR TAP A CRYSTAL';
    }
    this.updatePowerStates();
  },

  pulsePower(type) {
    const buttons = $$(`.power-btn[data-power="${type}"]`);
    for (const btn of buttons) {
      if (btn.animate) btn.animate(
        [{ transform: 'scale(1)' }, { transform: 'scale(1.08)' }, { transform: 'scale(1)' }],
        { duration: 360, easing: 'ease-out' }
      );
    }
  },

  powerImpact(type, info) {
    if (!info) return;
    const p = POWERS[type];
    const bits = [];
    if (info.gems) bits.push(`${info.gems} crystals`);
    if (info.obstacles) bits.push(`${info.obstacles} obstacles`);
    if (info.totems) bits.push(`${info.totems} totems`);
    if (bits.length) this.gameToast(`${p?.name || 'Power'} — ${bits.join(' · ')}`);
  },

  clearCombo() {
    $('#combo-display')?.classList.remove('on');
    clearTimeout(this.comboTimer);
  },

  showCombo(combo) {
    const el = $('#combo-display');
    if (!el) return;
    el.innerHTML = `×${combo}<small>CHAIN REACTION</small>`;
    el.classList.add('on');
    clearTimeout(this.comboTimer);
    this.comboTimer = setTimeout(() => el.classList.remove('on'), 1200);
  },

  floatScore(points) {
    if (!points) return;
    const anchor = $('#score-value');
    if (!anchor) return;
    const rect = anchor.getBoundingClientRect();
    const el = document.createElement('div');
    el.className = 'float-score';
    el.textContent = `+${Math.round(points).toLocaleString()}`;
    el.style.left = `${rect.left + rect.width / 2 - 22}px`;
    el.style.top = `${rect.top + rect.height}px`;
    document.body.appendChild(el);
    setTimeout(() => el.remove(), 1000);
  },

  // ── Mission briefing ────────────────────────────────────────────
  showBriefing(levelId) {
    const level = LEVEL_BY_ID[levelId];
    if (!level) return;
    if (!state.isLevelUnlocked(levelId)) {
      this.toast(`Complete level ${levelId - 1} first.`, 'lock');
      audio.invalid();
      return;
    }
    if (this.boostLevel !== levelId) {
      this.pendingBoosts = { moves: false, energy: false };
      this.boostLevel = levelId;
    }
    this.selectedLevel = levelId;
    const world = WORLDS[level.world];
    const boss = level.boss ? BOSSES[level.boss] : null;
    const rec = state.levelRecord(levelId);
    const threshold = levelStarsThresh(level);
    const selected = this.pendingBoosts || {};
    const boostRows = Object.values(BOOSTS).map(b => `<div class="boost-item ${selected[b.id] ? 'selected' : ''}">
      <span class="boost-icon">${ICONS[b.icon] || ICONS.spark}</span>
      <div class="boost-copy"><div class="boost-name">${b.name}</div><div class="boost-desc">${b.desc}</div></div>
      <button class="boost-buy ${selected[b.id] ? 'on' : ''}" data-action="toggle-boost" data-boost="${b.id}">
        ${ICONS.coin}${selected[b.id] ? 'SELECTED' : b.cost}
      </button>
    </div>`).join('');
    const objectiveRows = level.goals.map(g =>
      `<div class="brief-objective">${ICONS[GOAL_ICONS[g.type] || 'spark']}<span>${objectivesText({ goals: [g] })}</span></div>`
    ).join('');

    this.openModal({
      type: 'briefing',
      closable: true,
      className: 'wide',
      html: `${this.headerHTML({
        kicker: `DIMENSION ${world.chapter} · ${world.name}`,
        title: level.name,
        sub: boss ? `${boss.name} — ${boss.title}` : world.subtitle
      })}
        <div class="modal-body">
          <div class="brief-hero">
            <div class="brief-num"><small>LEVEL</small><b>${level.id}</b></div>
            <div>
              <div class="brief-world-name">${world.name}</div>
              <div class="brief-level-name">${level.name}</div>
            </div>
            <div class="brief-stars" aria-label="${rec.stars} of 3 stars earned">
              ${[0, 1, 2].map(i => `<span class="${i < rec.stars ? 'on' : ''}">${ICONS.star}</span>`).join('')}
            </div>
          </div>
          <div class="brief-meta">
            <div class="brief-meta-item"><small>MOVES</small><b>${level.moves}</b></div>
            <div class="brief-meta-item"><small>CRYSTAL TYPES</small><b>${level.colors}</b></div>
            <div class="brief-meta-item"><small>1★ SCORE</small><b>${threshold[0].toLocaleString()}</b></div>
          </div>
          ${boss ? `<div class="brief-boss">
            <div class="brief-boss-art"><canvas id="brief-boss-canvas"></canvas></div>
            <div><div class="brief-boss-name">${boss.name}</div><div class="brief-boss-title">${boss.title}</div></div>
            <div class="brief-boss-hp">${level.bossHp.toLocaleString()}<small>HP</small></div>
          </div>` : ''}
          <div class="brief-section-label">Objectives</div>
          <div class="brief-objectives">${objectiveRows}</div>
          <div class="brief-story">${level.intro || world.tagline}</div>
          <div class="brief-section-label">Prepare for the drop</div>
          <div class="boost-shop">${boostRows}</div>
        </div>
        <div class="modal-actions">
          <button class="btn btn-primary" data-action="start-level">${boss ? `FACE ${boss.name}` : 'BEGIN LEVEL'} <span>›</span></button>
          <button class="btn btn-secondary auto" data-action="close-modal">BACK</button>
        </div>`
    });
    if (boss) this.addModalBoss($('#brief-boss-canvas'), boss);
  },

  toggleBoost(key) {
    if (!BOOSTS[key] || !this.selectedLevel) return;
    this.pendingBoosts ||= { moves: false, energy: false };
    const turningOn = !this.pendingBoosts[key];
    if (turningOn && state.coins < BOOSTS[key].cost) {
      this.toast(`Not enough coins for ${BOOSTS[key].name}.`, 'lock');
      audio.invalid();
      return;
    }
    this.pendingBoosts[key] = turningOn;
    audio.click();
    this.showBriefing(this.selectedLevel);
  },

  startSelectedLevel() {
    const id = this.selectedLevel;
    if (!id || !state.isLevelUnlocked(id)) return;
    const selected = this.pendingBoosts || {};
    let coinCost = 0;
    for (const key of Object.keys(BOOSTS)) if (selected[key]) coinCost += BOOSTS[key].cost;
    if (coinCost && state.coins < coinCost) {
      this.toast('Not enough coins for the selected boosts.', 'lock');
      audio.invalid();
      return;
    }
    if (coinCost) {
      state.spendCoins(coinCost);
      state.addStat('boostsBought', 1);
    }
    const opts = {
      extraMoves: selected.moves ? 5 : 0,
      startEnergy: selected.energy ? 40 : 0
    };
    this.pendingBoosts = { moves: false, energy: false };
    this.boostLevel = null;
    this.closeModal(true);
    audio.unlock();
    this.game.startLevel(id, opts).catch(err => {
      console.error('Level start failed', err);
      this.toast('The dimension resisted. Try again.', 'error');
    });
  },

  showTutorialTips(tips, levelId) {
    if (!tips?.length) return;
    state.markTutorial(levelId);
    tips.forEach((tip, i) => {
      setTimeout(() => {
        if (this.screenName === 'game' && !this.game?.finished) this.gameToast(`◈ ${tip}`);
      }, 900 + i * 2600);
    });
  },

  // ── Outcomes ────────────────────────────────────────────────────
  showVictory(result, game) {
    const level = result?.level || game?.level || LEVEL_BY_ID[game?.level?.id];
    if (!level) return;
    const stars = result?.stars ?? 1;
    const gained = result?.starsGained ?? 0;
    const coins = (result?.coins || 0) + (result?.achievements || []).reduce((n, a) => n + (a.reward || 0), 0);
    const nextId = level.id < 50 ? level.id + 1 : null;
    const nextLevel = nextId ? LEVEL_BY_ID[nextId] : null;
    const finalClear = !!level.final;
    const world = WORLDS[level.world];

    const rewardRows = [
      `<div class="victory-reward">${ICONS.coin}<span>Coins earned</span><b>+${coins.toLocaleString()}</b></div>`,
      `<div class="victory-reward">${ICONS.star}<span>Stars gained</span><b>${gained > 0 ? `+${gained}` : '—'}</b></div>`,
      `<div class="victory-reward">${ICONS.star}<span>Best score</span><b>${Math.max(result?.level ? (state.data.levels[level.id]?.best || 0) : 0, game?.score || 0).toLocaleString()}</b></div>`,
      `<div class="victory-reward">${ICONS.eye}<span>Reality status</span><b>${finalClear ? 'SAVED' : 'STABLE'}</b></div>`
    ].join('');

    const unlocks = [];
    if (nextLevel && state.isLevelUnlocked(nextLevel.id)) {
      unlocks.push(`<div class="unlock-banner">${ICONS.map}<span><b>LEVEL ${nextLevel.id}</b> — ${nextLevel.name} unlocked</span></div>`);
    }
    if (result?.worldComplete) {
      unlocks.push(`<div class="unlock-banner">${ICONS.crown}<span><b>${world.name}</b> fully restored · +250 bonus coins</span></div>`);
    }
    for (const pid of result?.newPowers || []) {
      const p = POWERS[pid];
      if (!p) continue;
      unlocks.push(`<div class="unlock-banner">${ICONS[p.icon] || ICONS.spark}<span><b>${p.name}</b> power recovered — ${p.desc}</span></div>`);
    }
    for (const a of result?.achievements || []) {
      unlocks.push(`<div class="unlock-banner">${ICONS.trophy}<span><b>HONOUR: ${a.name}</b> · +${a.reward} coins</span></div>`);
    }
    const artifact = result?.artifact;
    const artifactHTML = artifact ? `<div class="victory-artifact">
      <span class="artifact-glyph">${artifactIcon(artifact.icon)}</span>
      <div><small>WORLD FRAGMENT RECOVERED</small><b>${artifact.name}</b><p>${artifact.desc}</p></div>
    </div>` : '';

    this.openModal({
      type: 'victory',
      closable: false,
      className: 'victory-card',
      html: `<div class="victory-head">
        <div class="victory-kicker">${finalClear ? 'THE LAST REALITY ENDURES' : 'DIMENSION STABILISED'}</div>
        <div class="victory-title">${finalClear ? 'REALITY SAVED' : 'VICTORY'}</div>
        <div class="victory-stars">
          ${[0, 1, 2].map(i => `<div class="victory-star ${i < stars ? 'earned' : ''}">${ICONS.star}</div>`).join('')}
        </div>
        <div class="victory-score">FINAL SCORE <b>${(game?.score || 0).toLocaleString()}</b></div>
        <div class="victory-score" style="margin-top:5px">LEVEL ${level.id} · ${level.name.toUpperCase()}</div>
      </div>
      <div class="modal-body">
        <div class="victory-rewards">${rewardRows}</div>
        ${artifactHTML}
        ${unlocks.length ? `<div class="victory-unlocks">${unlocks.join('')}</div>` : ''}
      </div>
      <div class="modal-actions">
        ${nextLevel ? `<button class="btn btn-primary" data-action="next-level" data-level="${nextLevel.id}">NEXT LEVEL <span>›</span></button>` : ''}
        ${finalClear ? `<button class="btn btn-primary" data-action="sanctuary">RETURN TO THE SANCTUARY</button>` : ''}
        <button class="btn btn-secondary" data-action="replay-level" data-level="${level.id}">REPLAY</button>
        <button class="btn btn-secondary auto" data-action="quit-game">MAP</button>
      </div>`
    });
    audio.star();
    setTimeout(() => { if (stars > 1) audio.star(); }, 260);
    setTimeout(() => { if (stars > 2) audio.star(); }, 520);
  },

  showDefeat(game) {
    const level = game?.level;
    if (!level) return;
    const world = WORLDS[level.world];
    const canContinue = state.coins >= 150;
    this.openModal({
      type: 'defeat',
      closable: false,
      className: 'defeat-card',
      html: `<div class="defeat-head">
        <div class="defeat-mark">✦</div>
        <div class="victory-kicker" style="color:#ff8a8a">DIMENSION LOST</div>
        <div class="defeat-title">OUT OF MOVES</div>
        <div class="defeat-sub">${world.tagline}<br>${game.boss ? `${game.boss.name} is still holding this world together.` : 'The Reality Core dims, but it has not gone out.'}</div>
        <div class="defeat-stats">
          <div><small>SCORE</small><b>${(game.score || 0).toLocaleString()}</b></div>
          <div><small>MOVES LEFT</small><b>${game.moves || 0}</b></div>
          <div><small>LEVEL</small><b>${level.id}</b></div>
        </div>
      </div>
      <div class="modal-body">
        <div class="continue-offer">
          <span class="cont-icon">${ICONS.energy}</span>
          <p><b>Reality Patch</b> — spend <b>150 coins</b> to restore 5 moves and 30 energy.<br>You have ${state.coins.toLocaleString()} coins.</p>
        </div>
      </div>
      <div class="modal-actions">
        <button class="btn btn-primary" data-action="retry-level">${ICONS.refresh} RETRY</button>
        <button class="btn btn-secondary" data-action="continue-run" ${canContinue ? '' : 'disabled'}>${ICONS.coin} CONTINUE — 150</button>
        <button class="btn btn-secondary auto" data-action="quit-game">MAP</button>
      </div>`
    });
  },

  hideDefeat() {
    if (this.modalInfo?.type === 'defeat') this.closeModal(true);
  },

  showPause(game) {
    if (this.modalInfo?.type === 'pause') return;
    const level = game?.level;
    const objective = level ? objectivesText(level).slice(0, 2).join(' · ') : '';
    this.openModal({
      type: 'pause',
      closable: true,
      className: 'slim',
      onClose: () => { if (game?.paused) game.resume(); },
      html: `${this.headerHTML({ kicker: 'HOLD THE LINE', title: 'PAUSED', closable: true })}
        <div class="modal-body">
          <div class="pause-sub">${objective}</div>
          <div class="pause-actions">
            <button class="btn btn-primary" data-action="resume">${ICONS.play} RESUME MISSION</button>
            <button class="btn btn-secondary" data-action="restart-level">${ICONS.refresh} RESTART LEVEL</button>
            <button class="btn btn-secondary" data-action="help">${ICONS.info} HOW TO PLAY</button>
            <button class="btn btn-secondary" data-action="settings">${ICONS.gear} SETTINGS</button>
            <button class="btn btn-ghost" data-action="quit-game">${ICONS.map} QUIT TO MAP</button>
          </div>
        </div>`
    });
  },

  hidePause() {
    if (this.modalInfo?.type === 'pause') this.closeModal(true);
  },

  hideOverlays() {
    this.closeModal(true);
    this.mapBoss = null;
  },

  // ── Navigation ──────────────────────────────────────────────────
  goNextLevel(levelId) {
    if (!levelId || !LEVEL_BY_ID[levelId]) return;
    if (!state.isLevelUnlocked(levelId)) {
      this.toast(`Level ${levelId} is still sealed.`, 'lock');
      return;
    }
    this.showBriefing(levelId);
  },

  replayLevel(levelId) {
    if (!levelId) return;
    this.showBriefing(levelId);
  },

  quitToMap() {
    const world = this.game?.world?.id || state.data.activeWorld || 'inferno';
    this.closeModal(true);
    this.game?.stop();
    this.openMap(world);
  },

  retryLevel() {
    this.closeModal(true);
    this.game?.restart();
  },

  continueRun() {
    this.game?.continueRun();
  },

  restartLevel() {
    this.closeModal(true);
    this.game?.restart();
  }
};
