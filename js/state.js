// Persistent player state, economy, achievements, daily rewards and restoration.
import { LEVELS, LEVEL_BY_ID, POWERS, ACHIEVEMENTS, DAILY_REWARDS, SANCTUARY, WORLDS } from './data.js';

const KEY = 'chaosscapes.save.v2';

const DEFAULTS = () => ({
  version: 2,
  coins: 260,
  stars: 0,
  totalStars: 0,
  unlockedLevel: 1,
  levels: {},
  bosses: {},
  artifacts: [],
  unlockedPowers: ['rocket', 'mega'],
  sanctuary: { tasks: {}, rooms: {} },
  restoredTasks: 0,
  achievements: {},
  stats: {
    matches: 0, gems: 0, bestCascade: 0, dailyClaims: 0, powersUsed: 0,
    levelsWon: 0, score: 0, moves: 0, bossesDefeated: 0, boostsBought: 0
  },
  daily: { streak: 0, lastClaim: null },
  settings: { music: true, sfx: true, shake: true, volume: 0.7 },
  seenTutorial: [],
  seenStories: [],
  activeWorld: 'inferno',
  createdAt: Date.now()
});

function deepMerge(base, extra) {
  if (Array.isArray(base)) return Array.isArray(extra) ? extra : base;
  if (base && typeof base === 'object') {
    const out = { ...base };
    for (const [k, v] of Object.entries(extra || {})) {
      out[k] = k in base ? deepMerge(base[k], v) : v;
    }
    return out;
  }
  return extra === undefined ? base : extra;
}

function dayKey(d = new Date()) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
function dayDiff(a, b) {
  if (!a) return 999;
  const [y1, m1, d1] = a.split('-').map(Number);
  const [y2, m2, d2] = b.split('-').map(Number);
  const t1 = Date.UTC(y1, m1 - 1, d1), t2 = Date.UTC(y2, m2 - 1, d2);
  return Math.round((t2 - t1) / 86400000);
}

class GameState {
  constructor() {
    this.data = this.load();
    this.listeners = new Set();
    this._normalize();
  }

  load() {
    try {
      const raw = localStorage.getItem(KEY);
      if (!raw) return DEFAULTS();
      return deepMerge(DEFAULTS(), JSON.parse(raw));
    } catch { return DEFAULTS(); }
  }

  save() {
    try { localStorage.setItem(KEY, JSON.stringify(this.data)); } catch (e) { console.warn('Save failed', e); }
  }

  reset() {
    const settings = this.data.settings;
    this.data = DEFAULTS();
    this.data.settings = settings;
    this.save();
    this.emit();
  }

  on(fn) { this.listeners.add(fn); return () => this.listeners.delete(fn); }
  emit() { for (const fn of this.listeners) fn(this.data); }
  commit() { this.save(); this.emit(); }

  _normalize() {
    const d = this.data;
    d.unlockedLevel = Math.max(1, Math.min(50, d.unlockedLevel || 1));
    // Guarantee all progression thresholds for already-completed content.
    for (const p of Object.values(POWERS)) {
      const should = Object.keys(d.levels).length >= p.unlock - 1 || p.unlock <= 1;
      if (should && !d.unlockedPowers.includes(p.id)) d.unlockedPowers.push(p.id);
    }
    // Keep lifetime stars honest.
    let total = 0;
    for (const [id, lv] of Object.entries(d.levels)) {
      total += Math.max(0, Math.min(3, lv.stars || 0));
      delete d.levels[id].pending;
    }
    d.totalStars = Math.max(d.totalStars || 0, total);
    if (d.totalStars > 150) d.totalStars = 150;
  }

  get levels() { return this.data.levels; }
  get coins() { return this.data.coins; }
  get stars() { return this.data.stars; }
  get unlockedLevel() { return this.data.unlockedLevel; }

  levelRecord(id) {
    return this.data.levels[id] || { stars: 0, score: 0, best: 0 };
  }

  isLevelUnlocked(id) {
    return id <= this.data.unlockedLevel;
  }

  isWorldUnlocked(worldId) {
    const w = WORLDS[worldId];
    return !!w && w.levelRange[0] <= this.data.unlockedLevel;
  }

  addCoins(n, reason = '') {
    this.data.coins = Math.max(0, this.data.coins + Math.round(n));
    this.commit();
    return this.data.coins;
  }

  spendCoins(n) {
    if (this.data.coins < n) return false;
    this.data.coins -= n;
    this.commit();
    return true;
  }

  spendStars(n) {
    if (this.data.stars < n) return false;
    this.data.stars -= n;
    this.commit();
    return true;
  }

  addStars(n) {
    this.data.stars += n;
    this.data.totalStars += n;
    this.commit();
  }

  addStat(key, amount = 1) {
    this.data.stats[key] = (this.data.stats[key] || 0) + amount;
    this.save();
  }

  setStatMax(key, value) {
    if (value > (this.data.stats[key] || 0)) {
      this.data.stats[key] = value;
      this.save();
    }
  }

  /** Award a finished level. Returns starsDelta, coins, firstClear, newPowers, artifact. */
  completeLevel(levelId, { stars, score }) {
    const level = LEVEL_BY_ID[levelId];
    if (!level) return null;
    const prev = this.levelRecord(levelId);
    const prevStars = prev.stars || 0;
    const gained = Math.max(0, stars - prevStars);
    const firstClear = prevStars === 0;
    const isNewBest = score > (prev.best || 0);

    this.data.levels[levelId] = {
      stars: Math.max(prevStars, stars),
      score: Math.max(prev.score || 0, score),
      best: Math.max(prev.best || 0, score)
    };
    this.data.totalStars = Math.min(150, this.data.totalStars + gained);
    this.data.stars += gained;
    this.data.unlockedLevel = Math.max(this.data.unlockedLevel, Math.min(50, levelId + 1));

    let coins = 0;
    if (firstClear) coins += 40 + levelId * 6 + stars * 20;
    else if (gained > 0) coins += gained * 15;
    if (isNewBest && !firstClear) coins += 10;
    this.data.coins += coins;

    // Power unlocks.
    const newPowers = [];
    for (const p of Object.values(POWERS)) {
      if (levelId >= p.unlock && !this.data.unlockedPowers.includes(p.id)) {
        this.data.unlockedPowers.push(p.id);
        newPowers.push(p.id);
      }
    }

    // Boss rewards.
    let artifact = null;
    let worldComplete = false;
    if (level.boss) {
      if (!this.data.bosses[level.boss]) {
        this.data.bosses[level.boss] = true;
        this.data.stats.bossesDefeated = Object.keys(this.data.bosses).length;
        const art = SANCTUARY.artifacts[level.boss];
        if (art && !this.data.artifacts.includes(level.boss)) {
          this.data.artifacts.push(level.boss);
          artifact = { id: level.boss, ...art };
        }
        this.data.coins += 150;
        coins += 150;
      }
      const w = WORLDS[level.world];
      if (firstClear && w && levelId === w.levelRange[1]) {
        worldComplete = true;
        this.data.coins += 250;
        coins += 250;
      }
    }

    this.data.stats.levelsWon += 1;
    this.data.stats.score = (this.data.stats.score || 0) + score;
    this.data.activeWorld = level.world;

    this.save();
    const ach = this.checkAchievements();
    this.emit();
    return {
      stars: Math.max(prevStars, stars), starsGained: gained, coins, firstClear,
      newPowers, artifact, worldComplete, achievements: ach, level
    };
  }

  unlockWorld(worldId) {
    this.data.activeWorld = worldId;
    this.commit();
  }

  checkAchievements() {
    const unlocked = [];
    for (const a of ACHIEVEMENTS) {
      if (this.data.achievements[a.id]) continue;
      try {
        if (a.test(this.data)) {
          this.data.achievements[a.id] = { at: Date.now() };
          this.data.coins += a.reward;
          unlocked.push(a);
        }
      } catch { /* ignore malformed stats */ }
    }
    if (unlocked.length) { this.save(); this.emit(); }
    return unlocked;
  }

  dailyStatus() {
    const today = dayKey();
    const last = this.data.daily.lastClaim;
    const diff = dayDiff(last, today);
    const claimable = !last || diff >= 1;
    let streak = this.data.daily.streak || 0;
    if (claimable && last && diff > 1) streak = 0;
    const dayIndex = claimable ? (streak % 7) : (Math.max(0, streak - 1) % 7);
    return { claimable, dayIndex, streak, reward: DAILY_REWARDS[dayIndex], last };
  }

  claimDaily() {
    const st = this.dailyStatus();
    if (!st.claimable) return null;
    const reward = st.reward;
    this.data.daily.lastClaim = dayKey();
    this.data.daily.streak = Math.min(99, (this.data.daily.streak || 0) + 1);
    this.data.coins += reward.coins || 0;
    if (reward.stars) {
      this.data.stars += reward.stars;
      this.data.totalStars = Math.min(150, this.data.totalStars + reward.stars);
    }
    this.data.stats.dailyClaims = (this.data.stats.dailyClaims || 0) + 1;
    this.save();
    const ach = this.checkAchievements();
    this.emit();
    return { ...reward, achievements: ach, streak: this.data.daily.streak };
  }

  /** Buy a restoration task using banked stars + coins. */
  restoreTask(roomId, taskId) {
    const room = SANCTUARY.rooms.find(r => r.id === roomId);
    const task = room?.tasks.find(t => t.id === taskId);
    if (!task) return { ok: false, reason: 'Unknown task' };
    if (this.data.sanctuary.tasks[taskId]) return { ok: false, reason: 'Already restored' };
    if (this.data.totalStars < room.requiredStars) return { ok: false, reason: 'Room still sealed' };
    if (this.data.stars < task.cost) return { ok: false, reason: 'Not enough stars', need: 'stars' };
    if (this.data.coins < task.coins) return { ok: false, reason: 'Not enough coins', need: 'coins' };
    this.data.stars -= task.cost;
    this.data.coins -= task.coins;
    this.data.sanctuary.tasks[taskId] = true;
    this.data.restoredTasks = Object.keys(this.data.sanctuary.tasks).length;
    const done = room.tasks.every(t => this.data.sanctuary.tasks[t.id]);
    if (done) this.data.sanctuary.rooms[roomId] = true;
    this.save();
    const ach = this.checkAchievements();
    this.emit();
    return { ok: true, task, roomComplete: done, achievements: ach };
  }

  roomProgress(room) {
    const done = room.tasks.filter(t => this.data.sanctuary.tasks[t.id]).length;
    return { done, total: room.tasks.length, complete: done === room.tasks.length };
  }

  markTutorial(id) {
    if (!this.data.seenTutorial.includes(id)) {
      this.data.seenTutorial.push(id);
      this.save();
    }
  }

  markStory(id) {
    if (!this.data.seenStories.includes(id)) {
      this.data.seenStories.push(id);
      this.save();
    }
  }

  markCelebrated(key) {
    this.data.seenStories.push(key);
    this.save();
  }

  setSetting(key, value) {
    this.data.settings[key] = value;
    this.commit();
  }

  dailyRewardLabel() { return this.dailyStatus().reward.label; }

  sanitizeAchievementProgress(a) {
    try { return a.prog(this.data); } catch { return [0, 1]; }
  }

  computeRank() {
    const s = this.data.totalStars;
    if (s >= 130) return { name: 'REALITY ARCHITECT', tier: 6 };
    if (s >= 100) return { name: 'DIMENSION WARDEN', tier: 5 };
    if (s >= 70) return { name: 'MASTER ENGINEER', tier: 4 };
    if (s >= 45) return { name: 'RIFT MENDER', tier: 3 };
    if (s >= 20) return { name: 'FIELD ENGINEER', tier: 2 };
    if (s >= 5) return { name: 'APPRENTICE', tier: 1 };
    return { name: 'LAST ENGINEER', tier: 0 };
  }

  getAllLevelStars() {
    return LEVELS.reduce((n, l) => n + (this.data.levels[l.id]?.stars || 0), 0);
  }
}

export const state = new GameState();
export { dayKey };
