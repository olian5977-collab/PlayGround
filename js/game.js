// Level flow, objectives, boss battles, power economy and reward calculation.
import { Board } from './board.js';
import { state } from './state.js';
import { audio } from './audio.js';
import {
  LEVEL_BY_ID, WORLDS, BOSSES, POWERS, TUTORIAL_TIPS, GEM_NAMES,
  levelStarsThresh, starsForScore, objectivesText
} from './data.js';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

const BOSS_ATTACKS = {
  ignar: [
    { name: 'MAGMA ERUPTION', line: 'Burn, little engineer. Burn brightly.', ops: { freeze: 4, crate: 1 } },
    { name: 'CINDER WALL', line: 'My kingdom rises to swallow your board.', ops: { crate: 4, freeze: 2 } },
    { name: 'WINGSTORM', line: 'Every ember remembers a wing.', ops: { consume: 6, freeze: 3 } }
  ],
  iceking: [
    { name: 'DEEP FREEZE', line: 'Be still. Forever, if you prefer.', ops: { freeze: 6 } },
    { name: 'GLACIER TOMB', line: 'A throne for every one of you.', ops: { lock: 4, freeze: 2 } },
    { name: 'SHATTERGLASS', line: 'The court applauds your fragility.', ops: { drain: 1, freeze: 2 } }
  ],
  titanx: [
    { name: 'GRID LOCK', line: 'INPUT REJECTED. COMPLIANCE ENFORCED.', ops: { lock: 5 } },
    { name: 'SYSTEM PURGE', line: 'DELETING UNREGISTERED REALITY.', ops: { consume: 7 } },
    { name: 'FIREWALL', line: 'YOU SHALL NOT PASS. PROBABILITY 99.7%.', ops: { crate: 5, lock: 2 } }
  ],
  kingrex: [
    { name: 'STAMPEDE', line: 'The ground remembers my name.', ops: { consume: 8, crate: 2 } },
    { name: 'FOSSILIZE', line: 'You will make a beautiful exhibit.', ops: { lock: 4, freeze: 2 } },
    { name: 'AMBER TRAP', line: 'Stay. Become part of the jungle.', ops: { crate: 4, totem: 1 } }
  ],
  devourer: [
    { name: 'EVENT HORIZON', line: 'I eat the space where your moves used to be.', ops: { consume: 8, shuffle: true } },
    { name: 'GRAVITY CRUSH', line: 'Even light kneels here.', ops: { freeze: 4, lock: 3 } },
    { name: 'STAR FEED', line: 'Your stars taste like almost-nothing.', ops: { drain: 1, consume: 4 } }
  ],
  shadowemperor: [
    { name: 'NIGHTFALL', line: 'Close your eyes. You are home now.', ops: { lock: 5, freeze: 3 } },
    { name: 'DREAD KNIGHTS', line: 'My court has been waiting to meet you.', ops: { totem: 2, crate: 2 } },
    { name: 'ECLIPSE', line: 'I am the shape the dark makes when it dreams.', ops: { drain: 1, lock: 3 } }
  ],
  architect: [
    { name: 'REWRITE', line: 'I am simplifying the composition.', ops: { freeze: 4, lock: 4 } },
    { name: 'ERASURE', line: 'This part was never essential.', ops: { consume: 10, drain: 1 } },
    { name: 'FINAL DRAFT', line: 'One clean line. Then silence.', ops: { crate: 3, totem: 2, lock: 3 } }
  ]
};

const ABILITY_BOSS_DAMAGE = {
  rocket: 38, mega: 70, lightning: 22, blackhole: 55, meteor: 90, reality: 180
};

const POWER_IDS = new Set(Object.keys(POWERS));

// Bosses shrug off raw detonations. Matching crystals remains the reliable
// source of damage; powers are precision tools, not instant-win buttons.
const BOSS_EXPLOSION_RESIST = 0.42;
const BOSS_SPECIAL_RESIST = 0.62;
const BOSS_COMBO_RESIST = 0.8;

export class Game {
  constructor(canvas, ui) {
    this.ui = ui;
    this.board = new Board(canvas, this);
    this.level = null;
    this.world = null;
    this.boss = null;
    this.bossHp = 0;
    this.bossMaxHp = 0;
    this.phase = 0;
    this.moves = 0;
    this.score = 0;
    this.energy = 0;
    this.goals = [];
    this.collect = {};
    this.finished = true;
    this.paused = false;
    this.processing = false;
    this.introActive = false;
    this.turnCount = 0;
    this.nextBossAttack = 0;
    this.attackIndex = 0;
    this.pendingPhase = false;
    this.pendingVictory = false;
    this.usedReality = false;
    this.powerCharges = {};
    this.levelCoinsStart = 0;
    this.boosts = { energy: 0, moves: 0 };
    this._afterClear = null;
    this.continueCount = 0;
    this.blitz = false;
  }

  // ── Lifecycle ───────────────────────────────────────────────────
  async startLevel(levelId, opts = {}) {
    const level = LEVEL_BY_ID[levelId];
    if (!level) return;
    this.level = level;
    this.world = WORLDS[level.world];
    this.moves = level.moves + (opts.extraMoves || 0);
    this.baseMoves = this.moves;
    this.score = 0;
    this.energy = 40 + (opts.startEnergy || 0);
    this.turnCount = 0;
    this.attackIndex = 0;
    this.nextBossAttack = level.attackEvery || 0;
    this.phase = 0;
    this.pendingPhase = false;
    this.pendingVictory = false;
    this.finished = false;
    this.paused = false;
    this.processing = false;
    this.introActive = true;
    this.usedReality = false;
    this.powerCharges = {};
    for (const p of Object.values(POWERS)) if (p.charges) this.powerCharges[p.id] = p.charges;
    this.boosts = { energy: opts.startEnergy || 0, moves: opts.extraMoves || 0 };
    this.continueCount = 0;
    this.goals = level.goals.map(g => ({ ...g, progress: 0, done: false }));
    this.collect = {};
    if (level.boss) {
      this.boss = BOSSES[level.boss];
      this.bossMaxHp = level.bossHp;
      this.bossHp = level.bossHp;
    } else {
      this.boss = null; this.bossHp = 0; this.bossMaxHp = 0;
    }
    this.levelCoinsStart = state.coins;

    this.ui.showGame(this);
    this.ui.setBoss(this.boss, this.bossHp, this.bossMaxHp, this.phase);
    this.ui.updateHUD(this.snapshot());
    this.ui.renderPowers(this);
    audio.playMusic(level.world, this.phase);
    audio.setIntensity(this.phase);

    await this.board.setup(level, this.world);
    this.introActive = false;
    this.ui.updateHUD(this.snapshot());
    this.board.scheduleIdleHint();

    // Opening cinematics / tutorial.
    if (level.bossIntro) {
      await this.ui.cinematic({
        speaker: this.boss.name,
        title: this.boss.title,
        text: level.intro,
        color: this.boss.tint,
        art: this.boss,
        duration: 3200,
        kind: 'boss'
      });
      await this.ui.cinematic({
        speaker: 'MIRA',
        title: 'REALITY LIAISON',
        text: 'His armor is threaded through the board. Every crystal you clear cuts him. Keep matching, Axel.',
        color: '#ffe08a',
        duration: 2600,
        kind: 'mira'
      });
    } else if (level.intro) {
      this.ui.missionFeed(level.intro);
    }
    const tips = TUTORIAL_TIPS[level.id];
    if (tips) this.ui.showTutorialTips(tips, level.id);
    this.ui.setBossPhase(this.phase);
    this.processing = false;
    this.board.scheduleIdleHint();
  }

  stop() {
    this.finished = true;
    this.processing = false;
    this.board.clearHint();
    this.board.stop();
    audio.setIntensity(0);
  }

  pause() {
    if (this.finished) return;
    this.paused = true;
    this.ui.showPause(this);
  }

  resume() {
    this.paused = false;
    this.ui.hidePause();
  }

  allowInput() {
    return !this.finished && !this.paused && !this.processing && !this.introActive && !this.ui.modalOpen;
  }

  // ── Turn handling ───────────────────────────────────────────────
  onIntent(type) {
    if (this.finished) return;
    if (type === 'swap' || type === 'special') {
      this.moves = Math.max(0, this.moves - 1);
      this.turnCount++;
      state.addStat('moves', 1);
      this.ui.updateHUD(this.snapshot());
    }
  }

  onMatchStart() {
    this.ui.clearCombo();
  }

  onCascade(combo) {
    if (combo >= 2) this.ui.showCombo(combo);
    state.setStatMax('bestCascade', combo);
  }

  onSpecialTriggered(special) {
    state.addStat('matches', 1);
    this.addScore(80);
    this.ui.pulsePower?.(special);
  }

  onClear(info) {
    if (!info) return;
    const { gems = 0, obstacles = 0, totems = 0, colors = [], specials = 0, combo = 1, points = 0, source = '' } = info;
    state.addStat('gems', gems);
    state.addStat('matches', 1);
    let gained = points + obstacles * 120 + totems * 400;
    if (source !== 'match') gained += 60;
    this.addScore(gained);

    // Collection goals
    for (const color of colors) {
      this.collect[color] = (this.collect[color] || 0) + 1;
    }
    for (const goal of this.goals) {
      if (goal.type === 'collect') {
        goal.progress = Math.min(goal.target, this.collect[goal.color] || 0);
      }
    }
    // Energy is earned by matching crystals. Power hits refund only a small
    // amount so one ability cannot immediately pay for the next.
    const isPowerClear = POWER_IDS.has(source);
    const energyGain = isPowerClear
      ? Math.round(gems * 0.5 + obstacles * 1 + totems * 3)
      : gems * 2 + obstacles * 4 + combo * 2 + (totems ? 10 : 0);
    this.energy = clamp(this.energy + energyGain, 0, 100);

    // Boss damage
    if (this.boss && this.bossHp > 0 && !this.pendingVictory) {
      const perGem = 7 + this.level.id * 0.32;
      let dmg = gems * perGem + obstacles * 18 + totems * 90 + specials * 28 + (combo > 1 ? combo * 12 : 0);
      if (source === 'match') dmg *= 1;
      else if (source === 'combo') dmg *= BOSS_COMBO_RESIST;
      else if (source === 'tap-special') dmg *= BOSS_SPECIAL_RESIST;
      else if (isPowerClear) dmg *= BOSS_EXPLOSION_RESIST;
      else dmg *= BOSS_SPECIAL_RESIST;
      this.dealBossDamage(dmg);
    }

    this.updateProgress();
    this.ui.updateHUD(this.snapshot());
    this.ui.floatScore(gained);
  }

  onObstacleBreak(count, totems = 0) {
    for (const goal of this.goals) {
      if (goal.type === 'blockers') goal.progress = Math.min(goal.target, goal.progress + count);
      if (goal.type === 'totems') goal.progress = Math.min(goal.target, goal.progress + totems);
    }
    this.addScore(count * 100 + totems * 250);
    this.updateProgress();
    this.ui.updateHUD(this.snapshot());
  }

  onTotemDestroyed(count) {
    for (const goal of this.goals) {
      if (goal.type === 'totems') goal.progress = Math.min(goal.target, goal.progress + count);
    }
    this.updateProgress();
  }

  onBossAbilityDamage(type, count) {
    if (!this.boss || this.bossHp <= 0) return;
    const base = ABILITY_BOSS_DAMAGE[type] || 30;
    // Tile count gives a small bonus but is capped so one ability can never
    // erase a late-game boss in a single cast.
    const scale = 1 + Math.min(12, Math.max(0, count - 1)) * 0.025;
    this.dealBossDamage(base * scale);
  }

  onPowerImpact(type, info) {
    this.ui.powerImpact(type, info);
  }

  async onActionComplete(type, powerId) {
    if (this.finished) return;
    this.processing = true;
    // Phase transitions are deferred until the cascade settles so the board does not mutate mid-animation.
    if (this.pendingPhase && !this.pendingVictory) {
      this.pendingPhase = false;
      await this.runPhaseTransition();
    }
    // Boss counter-attack.
    if (this.boss && this.bossHp > 0 && !this.pendingVictory &&
        this.nextBossAttack > 0 && this.turnCount >= this.nextBossAttack) {
      this.nextBossAttack += this.level.attackEvery;
      await this.runBossAttack();
    }
    this.processing = false;
    if (this.pendingVictory || this.goalsComplete()) {
      await this.winLevel();
      return;
    }
    if (this.moves <= 0) {
      this.loseLevel();
      return;
    }
    this.ui.updateHUD(this.snapshot());
    this.board.scheduleIdleHint();
  }

  // ── Bosses ──────────────────────────────────────────────────────
  dealBossDamage(amount) {
    if (!this.boss || this.bossHp <= 0) return;
    amount = Math.round(amount);
    if (amount <= 0) return;
    this.bossHp = Math.max(0, this.bossHp - amount);
    const goal = this.goals.find(g => g.type === 'boss');
    if (goal) goal.progress = this.bossMaxHp - this.bossHp;
    const ratio = this.bossHp / this.bossMaxHp;
    const targetPhase = ratio > 0.6 ? 0 : ratio > 0.28 ? 1 : 2;
    if (targetPhase > this.phase) {
      this.phase = targetPhase;
      this.pendingPhase = true;
      audio.setIntensity(this.phase);
    }
    if (this.bossHp <= 0) this.pendingVictory = true;
    this.ui.setBoss(this.boss, this.bossHp, this.bossMaxHp, this.phase, amount);
    this.ui.bossDamage(amount);
    this.updateProgress();
  }

  async runPhaseTransition() {
    const p = this.boss.phases?.[this.phase];
    if (!p) return;
    audio.bossRoar();
    await this.ui.cinematic({
      speaker: this.boss.name,
      title: `PHASE ${this.phase + 1} — ${p.name}`,
      text: p.line,
      color: this.boss.tint,
      art: this.boss,
      duration: 2900,
      kind: 'phase'
    });
    this.ui.setBossPhase(this.phase);
    const extra = this.phase === 2 ? 2 : this.phase === 1 ? 1 : 0;
    const ops = this.phase === 2 ? { lock: 2 + extra, crate: 1 } : { freeze: 2 + extra };
    await this.board.attack(ops, p.name.toUpperCase());
    this.ui.updateHUD(this.snapshot());
  }

  async runBossAttack() {
    const pool = BOSS_ATTACKS[this.boss.id] || BOSS_ATTACKS.ignar;
    const attack = pool[this.attackIndex % pool.length];
    this.attackIndex++;
    audio.bossRoar();
    this.ui.bossAttack(attack.name, attack.line);
    await this.ui.cinematic({
      speaker: this.boss.name,
      title: attack.name,
      text: attack.line,
      color: this.boss.tint,
      art: this.boss,
      duration: 1900,
      kind: 'attack'
    });
    const scale = 1 + this.phase * 0.35;
    const ops = {};
    for (const [k, v] of Object.entries(attack.ops)) {
      if (typeof v === 'number') ops[k] = Math.max(1, Math.round(v * scale));
      else ops[k] = v;
    }
    this.ui.shakeScreen(1);
    await this.board.attack(ops, attack.name);
    this.ui.updateHUD(this.snapshot());
    this.ui.bossAttackEnd();
    audio.setIntensity(this.phase);
  }

  // ── Powers ──────────────────────────────────────────────────────
  armPower(type) {
    if (this.finished || this.paused || this.processing) return;
    if (this.board.busy) return;
    if (!state.data.unlockedPowers.includes(type)) {
      this.ui.toast(`${POWERS[type].name} unlocks at level ${POWERS[type].unlock}.`, 'lock');
      audio.invalid();
      return;
    }
    const power = POWERS[type];
    if (type === 'reality' && this.usedReality) {
      this.ui.toast('Reality Breaker can only be used once per level.', 'error');
      audio.invalid();
      return;
    }
    if (power.charges && (this.powerCharges[type] || 0) <= 0) {
      this.ui.toast(`${power.name} is spent for this level.`, 'energy');
      audio.invalid();
      return;
    }
    if (this.energy < power.cost) {
      this.ui.toast(`Not enough surge energy — need ${power.cost}.`, 'energy');
      audio.invalid();
      return;
    }
    if (this.board.armedPower === type) {
      this.board.armedPower = null;
      this.ui.setArmedPower(null);
      return;
    }
    if (!this.board.findHint() && false) return;
    this.board.armedPower = type;
    this.ui.setArmedPower(type);
    audio.click();
  }

  async firePower(type, r, c) {
    const power = POWERS[type];
    if (!power) return;
    if (power.charges && (this.powerCharges[type] || 0) <= 0) {
      this.ui.toast(`${power.name} is spent for this level.`, 'energy');
      audio.invalid();
      return;
    }
    if (this.energy < power.cost) { this.ui.toast('Not enough surge energy.', 'energy'); return; }
    if (type === 'reality' && this.usedReality) return;
    this.energy -= power.cost;
    if (type === 'reality') this.usedReality = true;
    if (power.charges) this.powerCharges[type] = Math.max(0, (this.powerCharges[type] || 0) - 1);
    state.addStat('powersUsed', 1);
    this.processing = true;
    this.board.armedPower = null;
    this.ui.setArmedPower(null);
    this.ui.updateHUD(this.snapshot());
    audio.energy();
    await this.board.usePower(type, r, c);
    this.processing = false;
    // Board calls onActionComplete itself.
  }

  // ── Objectives ──────────────────────────────────────────────────
  addScore(n) {
    this.score += Math.round(n);
  }

  updateProgress() {
    for (const goal of this.goals) {
      if (goal.type === 'score') goal.progress = Math.min(goal.target, this.score);
      if (goal.type === 'boss') goal.progress = this.bossMaxHp - this.bossHp;
      if (goal.type === 'collect') goal.progress = Math.min(goal.target, this.collect[goal.color] || 0);
      goal.done = goal.progress >= goal.target;
    }
  }

  goalsComplete() {
    return this.goals.every(g => g.progress >= g.target);
  }

  snapshot() {
    return {
      level: this.level,
      world: this.world,
      moves: this.moves,
      score: this.score,
      energy: this.energy,
      goals: this.goals,
      boss: this.boss,
      bossHp: this.bossHp,
      bossMaxHp: this.bossMaxHp,
      phase: this.phase,
      usedReality: this.usedReality,
      powerCharges: { ...this.powerCharges },
      unlockedPowers: state.data.unlockedPowers,
      turnCount: this.turnCount
    };
  }

  // ── Outcomes ────────────────────────────────────────────────────
  async winLevel() {
    if (this.finished) return;
    this.finished = true;
    this.board.clearHint();
    this.moves = Math.max(0, this.moves);
    // Remaining moves and leftover energy convert into score.
    const bonus = this.moves * 75 + Math.round(this.energy * 4) + this.continueCount * 0;
    this.score += bonus;
    this.addScore(0);
    this.updateProgress();
    const stars = starsForScore(this.level, this.score);
    const result = state.completeLevel(this.level.id, { stars, score: this.score });
    state.setStatMax('bestCascade', this.board.combo || 0);
    audio.victory();
    this.ui.screenFlash();
    this.ui.updateHUD(this.snapshot());
    this.ui.setBoss(this.boss, Math.max(0, this.bossHp), this.bossMaxHp, this.phase);
    await this.wait(500);
    if (this.boss && this.bossHp <= 0 && !state.data.seenStories.includes('boss_' + this.boss.id)) {
      state.markStory('boss_' + this.boss.id);
      await this.ui.cinematic({
        speaker: 'MIRA',
        title: `${this.boss.name} DEFEATED`,
        text: `${this.boss.lore} The fragment is secure. The Sanctuary can grow again.`,
        color: this.boss.tint,
        art: this.boss,
        duration: 2800,
        kind: 'victoryBoss'
      });
    }
    if (this.level.final && !state.data.seenStories.includes('ending')) {
      state.markStory('ending');
      await this.ui.cinematic({
        speaker: 'AXEL',
        title: 'THE LAST REALITY',
        text: 'The white room fills with colour. Seven worlds breathe at once. Somewhere, Mira is laughing — and for the first time, the future is not a draft. It is ours.',
        color: '#ffe08a',
        duration: 4200,
        kind: 'ending'
      });
    }
    this.ui.showVictory(result, this);
    audio.playMusic('menu');
  }

  loseLevel() {
    if (this.finished) return;
    this.finished = true;
    this.board.clearHint();
    audio.defeat();
    this.ui.showDefeat(this);
  }

  async continueRun() {
    if (!this.finished || this.moves > 0) return;
    if (state.coins < 150) { this.ui.toast('Not enough coins for a Reality Patch.', 'error'); return; }
    state.spendCoins(150);
    this.continueCount++;
    this.finished = false;
    this.paused = false;
    this.moves = 5;
    this.energy = Math.max(this.energy, 30);
    this.ui.hideDefeat();
    this.ui.updateHUD(this.snapshot());
    this.ui.toast('Reality Patch used — +5 moves restored.', 'success');
    audio.unlock();
    this.board.scheduleIdleHint();
  }

  async restart() {
    const id = this.level.id;
    this.ui.hideOverlays();
    this.board.stop();
    await this.startLevel(id);
  }

  unlockAllForDebug() {
    state.data.unlockedPowers = ['rocket', 'mega', 'lightning', 'blackhole', 'meteor', 'reality'];
    state.commit();
    this.ui.renderPowers(this);
  }

  async debugWin() {
    for (const g of this.goals) g.progress = g.target;
    if (this.boss) { this.bossHp = 0; this.pendingVictory = true; }
    await this.onActionComplete('swap');
  }

  debugDamageBoss(n) { this.dealBossDamage(n); }

  debugSetMoves(n) { this.moves = n; this.ui.updateHUD(this.snapshot()); }

  wait(ms) { return new Promise(r => setTimeout(r, ms)); }
}
