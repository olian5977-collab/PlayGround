/* Harvest Valley — a complete pocket farming sim.
   Vanilla canvas 2D. No external assets or network dependencies. */
(() => {
  'use strict';

  // ─────────────────────────────────────────────────────────────
  // Constants & content
  // ─────────────────────────────────────────────────────────────
  const SAVE_KEY = 'harvest-valley-save-v1';
  const SOUND_KEY = 'harvest-valley-sound';
  const DEBUG = new URLSearchParams(location.search).has('debug');
  const DEADLINE_DAYS = 20;
  const GOAL = 2000;
  const COLS = 4;
  const ROWS = 3;
  const TILE = 112;
  const FARM_W = COLS * TILE;
  const FARM_H = ROWS * TILE;
  const TAU = Math.PI * 2;

  const CROPS = {
    wheat:      { name: 'Wheat',      emoji: '🌾', cost: 8,  price: 11,  days: 2, xp: 7,  yield: [2, 3], unlock: 1, color: '#d8aa3b' },
    carrot:     { name: 'Carrot',     emoji: '🥕', cost: 12, price: 18,  days: 2, xp: 8,  yield: [2, 3], unlock: 1, color: '#e8763c' },
    tomato:     { name: 'Tomato',     emoji: '🍅', cost: 22, price: 27,  days: 3, xp: 12, yield: [2, 3], unlock: 2, color: '#d64c3d' },
    corn:       { name: 'Corn',       emoji: '🌽', cost: 34, price: 42,  days: 3, xp: 15, yield: [2, 3], unlock: 2, color: '#e8bb47' },
    strawberry: { name: 'Strawberry', emoji: '🍓', cost: 48, price: 36,  days: 3, xp: 19, yield: [3, 4], unlock: 3, regrow: 2, color: '#d94c50' },
    pumpkin:    { name: 'Pumpkin',    emoji: '🎃', cost: 70, price: 105, days: 4, xp: 26, yield: [2, 3], unlock: 4, color: '#e58a2e' },
  };
  const SEED_ORDER = ['wheat', 'carrot', 'tomato', 'corn', 'strawberry', 'pumpkin'];
  const LEVEL_XP = [0, 0, 45, 120, 235, 390, 580, 820, 1120];
  const TOOLS = ['hoe', 'seed', 'water', 'harvest'];

  const UPGRADES = {
    sprinkler: { name: 'Morning sprinkler', icon: '💦', cost: 450, desc: 'Waters every plot at dawn, so thirsty crops never stall.' },
    fertilizer: { name: 'Rich compost', icon: '🌱', cost: 280, desc: 'Every harvest yields one extra crop. Stacks with good weather.' },
    boots: { name: 'Sturdy boots', icon: '🥾', cost: 220, desc: 'Walk 25% faster and spend one less energy on every farm action.' },
    stall: { name: 'Market stall', icon: '🏪', cost: 360, desc: 'Sell everything for 25% more at the valley market.' },
  };

  const WEATHER = {
    sunny:  { name: 'Sunny',  icon: '#i-sun',   cls: '',       blurb: 'Warm sun and a soft breeze.' },
    cloudy: { name: 'Cloudy', icon: '#i-cloud', cls: 'cloudy', blurb: 'A grey, gentle day.' },
    rain:   { name: 'Rainy',  icon: '#i-rain',  cls: 'rain',   blurb: 'Rain soaked every plot.' },
    storm:  { name: 'Stormy', icon: '#i-storm', cls: 'storm',  blurb: 'A storm watered everything.' },
  };

  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const rand = (a, b) => a + Math.random() * (b - a);
  const randInt = (a, b) => Math.floor(rand(a, b + 1));
  const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
  const money = (n) => Math.floor(n).toLocaleString('en-US');
  const roundTo = (n, step) => Math.round(n / step) * step;

  function mulberry32(seed) {
    let a = seed >>> 0;
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function levelForXp(xp) {
    let level = 1;
    for (let i = 2; i < LEVEL_XP.length; i++) if (xp >= LEVEL_XP[i]) level = i;
    return level;
  }
  function xpForNext(level) {
    return LEVEL_XP[level + 1] || 0;
  }
  function energyMax(level = levelForXp(state ? state.xp : 0)) {
    return 100 + (Math.max(1, level) - 1) * 10;
  }

  function rr(ctx, x, y, w, h, r) {
    r = Math.min(r, Math.abs(w) / 2, Math.abs(h) / 2);
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }
  function shadowEllipse(ctx, x, y, rx, ry, alpha = 0.2) {
    ctx.save();
    ctx.fillStyle = `rgba(38, 53, 25, ${alpha})`;
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, 0, 0, TAU);
    ctx.fill();
    ctx.restore();
  }

  // ─────────────────────────────────────────────────────────────
  // DOM
  // ─────────────────────────────────────────────────────────────
  const $ = (id) => document.getElementById(id);
  const el = {
    canvas: $('game'),
    hud: $('hud'),
    title: $('titleScreen'),
    startBtn: $('startBtn'),
    howBtnTop: $('howBtnTop'),
    saveHint: $('saveHint'),
    money: $('money'),
    dayNum: $('dayNum'),
    weatherChip: $('weatherChip'),
    weatherIcon: $('weatherIcon'),
    weatherName: $('weatherName'),
    goalLabel: document.querySelector('.goal-label'),
    goalValue: $('goalValue'),
    goalFill: $('goalFill'),
    tipText: $('tipText'),
    seedBtn: $('seedBtn'),
    seedEmoji: $('seedEmoji'),
    seedName: $('seedName'),
    seedCost: $('seedCost'),
    energyFill: $('energyFill'),
    energyText: $('energyText'),
    toolButtons: [...document.querySelectorAll('.tool')],
    sleepBtn: $('sleepBtn'),
    marketBtn: $('marketBtn'),
    menuBtn: $('menuBtn'),
    orderBadge: $('orderBadge'),
    joystick: $('joystick'),
    joystickKnob: document.querySelector('#joystick i'),
    moveHint: $('moveHint'),
    toasts: $('toasts'),
    floaters: $('floaters'),
    nightOverlay: $('nightOverlay'),
    nightTitle: $('nightTitle'),
    nightSub: $('nightSub'),
    modalRoot: $('modalRoot'),
    modalEyebrow: $('modalEyebrow'),
    modalTitle: $('modalTitle'),
    modalBody: $('modalBody'),
  };
  const mainCtx = el.canvas.getContext('2d');
  let ctx = mainCtx;
  const bgCanvas = document.createElement('canvas');
  const bgCtx = bgCanvas.getContext('2d');
  let bgDirty = true;
  let bgWeather = '';
  const spriteCache = new Map();
  const overlayCache = new Map();
  const tooltip = document.createElement('div');
  tooltip.className = 'plot-tooltip';
  tooltip.style.display = 'none';
  document.getElementById('app').appendChild(tooltip);

  // ─────────────────────────────────────────────────────────────
  // Game state
  // ─────────────────────────────────────────────────────────────
  let state = null;
  let demo = null;
  let running = false;
  let titleVisible = true;
  let sleeping = false;
  let modalOpen = false;
  let modalTab = 'sell';
  let resetArmed = false;
  let wonShown = false;
  let lostShown = false;
  let soundOn = readSoundPref();
  let toastTop = null;

  const player = { x: 0, y: 300, target: null, facing: 1, walk: 0, moving: false };
  const cam = { x: 0, y: 24, scale: 1 };
  let hoverPlot = null;
  let pendingPlot = null;
  let tooltipTimer = 0;
  let time = 0;
  let grassTufts = [];
  let flowers = [];
  let particles = [];
  let rainDrops = [];
  let pollen = [];
  let lastFrame = performance.now();
  let renderQuality = 1;
  let perfFrames = 0;
  let perfStart = performance.now();

  function makePlot(id) {
    return {
      id,
      col: id % COLS,
      row: Math.floor(id / COLS),
      x: -FARM_W / 2 + TILE / 2 + (id % COLS) * TILE,
      y: -FARM_H / 2 + TILE / 2 + Math.floor(id / COLS) * TILE,
      tilled: false,
      crop: null,
      growth: 0,
      moisture: 0,
    };
  }

  function baseState() {
    return {
      version: 1,
      money: 150,
      totalEarned: 0,
      day: 1,
      energy: 100,
      xp: 0,
      inventory: {},
      upgrades: { sprinkler: false, fertilizer: false, boots: false, stall: false },
      plots: Array.from({ length: COLS * ROWS }, (_, i) => makePlot(i)),
      selectedSeed: 'wheat',
      tool: 'hoe',
      weather: 'sunny',
      prices: Object.fromEntries(SEED_ORDER.map((k) => [k, 1])),
      orders: [],
      stats: { harvests: 0, sold: 0, orders: 0, days: 1 },
      flags: { tilled: false, planted: false, watered: false, harvested: false, sold: false },
      won: false,
      lost: false,
      player: { x: 0, y: 300 },
    };
  }

  function newState() {
    const s = baseState();
    // The farm you inherit already has a few beds turned over.
    [0, 1, 2, 3, 4, 5, 6, 7].forEach((i) => { s.plots[i].tilled = true; });
    Object.assign(s.plots[0], { crop: 'wheat', growth: 1, moisture: 1 });
    Object.assign(s.plots[1], { crop: 'carrot', growth: 2, moisture: 1 });
    Object.assign(s.plots[2], { crop: 'tomato', growth: 1, moisture: 1 });
    Object.assign(s.plots[5], { crop: 'wheat', growth: 0, moisture: 2 });
    Object.assign(s.plots[6], { crop: 'carrot', growth: 0, moisture: 2 });
    s.prices = rollPrices(1, true);
    s.orders = [makeOrder(s, 1), makeOrder(s, 1)];
    return s;
  }

  function makeDemo() {
    const s = baseState();
    s.day = 12;
    s.money = 640;
    s.totalEarned = 1240;
    s.xp = 250;
    s.energy = 120;
    s.plots.forEach((p, i) => { p.tilled = true; p.moisture = 1; });
    const layout = [
      ['wheat', 2], ['carrot', 2], ['tomato', 3], ['corn', 3],
      ['pumpkin', 4], ['strawberry', 3], ['wheat', 1], ['carrot', 1],
      ['tomato', 2], ['corn', 2], ['pumpkin', 3], ['strawberry', 2],
    ];
    s.plots.forEach((p, i) => {
      const [crop, growth] = layout[i];
      p.crop = crop;
      p.growth = growth;
    });
    return s;
  }

  function loadSave() {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (!raw) return null;
      const s = JSON.parse(raw);
      if (!s || !Array.isArray(s.plots) || s.plots.length !== COLS * ROWS) return null;
      const merged = Object.assign(baseState(), s);
      merged.upgrades = Object.assign(baseState().upgrades, s.upgrades || {});
      merged.stats = Object.assign(baseState().stats, s.stats || {});
      merged.flags = Object.assign(baseState().flags, s.flags || {});
      merged.inventory = s.inventory || {};
      merged.prices = Object.assign(rollPrices(s.day || 1, true), s.prices || {});
      merged.orders = Array.isArray(s.orders) ? s.orders : [];
      merged.plots = s.plots.map((p, i) => {
        const base = makePlot(i);
        const plot = Object.assign(base, p, { id: i, x: base.x, y: base.y, col: base.col, row: base.row });
        if (plot.crop && !CROPS[plot.crop]) { plot.crop = null; plot.growth = 0; }
        plot.growth = clamp(Number(plot.growth) || 0, 0, 20);
        plot.moisture = clamp(Number(plot.moisture) || 0, 0, 3);
        return plot;
      });
      merged.xp = Math.max(0, Number(merged.xp) || 0);
      merged.money = Math.max(0, Number(merged.money) || 0);
      merged.totalEarned = Math.max(0, Number(merged.totalEarned) || 0);
      merged.day = clamp(Number(merged.day) || 1, 1, 999);
      const savedEnergy = Number(merged.energy);
      merged.energy = clamp(Number.isFinite(savedEnergy) ? savedEnergy : 100, 0, energyMax(levelForXp(merged.xp)));
      merged.lost = false;
      if (!merged.selectedSeed || !CROPS[merged.selectedSeed]) merged.selectedSeed = 'wheat';
      if (!TOOLS.includes(merged.tool)) merged.tool = 'hoe';
      return merged;
    } catch {
      return null;
    }
  }

  function saveGame() {
    if (!state || state.lost) return;
    state.player = { x: player.x, y: player.y };
    try { localStorage.setItem(SAVE_KEY, JSON.stringify(state)); } catch { /* storage may be blocked */ }
  }

  function clearSave() {
    try { localStorage.removeItem(SAVE_KEY); } catch { /* ignore */ }
  }

  function readSoundPref() {
    try { return localStorage.getItem(SOUND_KEY) !== 'off'; } catch { return true; }
  }
  function writeSoundPref() {
    try { localStorage.setItem(SOUND_KEY, soundOn ? 'on' : 'off'); } catch { /* ignore */ }
  }

  // ─────────────────────────────────────────────────────────────
  // Audio — tiny synthesized farm sounds
  // ─────────────────────────────────────────────────────────────
  const audio = { ctx: null, master: null, wind: null, nextBird: 4 };

  function initAudio() {
    if (audio.ctx) {
      if (audio.ctx.state === 'suspended') audio.ctx.resume().catch(() => {});
      return;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    try {
      const ac = new AC();
      const master = ac.createGain();
      master.gain.value = soundOn ? 0.75 : 0;
      master.connect(ac.destination);
      audio.ctx = ac;
      audio.master = master;

      // Soft wind bed.
      const len = Math.floor(ac.sampleRate * 2);
      const buffer = ac.createBuffer(1, len, ac.sampleRate);
      const data = buffer.getChannelData(0);
      let last = 0;
      for (let i = 0; i < len; i++) {
        const white = Math.random() * 2 - 1;
        last = last * 0.985 + white * 0.015;
        data[i] = last * 2.2;
      }
      const src = ac.createBufferSource();
      src.buffer = buffer;
      src.loop = true;
      const filter = ac.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 520;
      const gain = ac.createGain();
      gain.gain.value = 0.045;
      src.connect(filter).connect(gain).connect(master);
      src.start();
      audio.wind = gain;
    } catch { /* audio is optional */ }
  }

  function audioTone(freq, dur, { type = 'sine', gain = 0.06, slide = 0, delay = 0 } = {}) {
    if (!audio.ctx || !soundOn) return;
    const ac = audio.ctx;
    const t = ac.currentTime + delay;
    const osc = ac.createOscillator();
    const g = ac.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(gain, t + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(g).connect(audio.master);
    osc.start(t);
    osc.stop(t + dur + 0.03);
  }

  function audioNoise(dur, { gain = 0.04, freq = 900, delay = 0 } = {}) {
    if (!audio.ctx || !soundOn) return;
    const ac = audio.ctx;
    const t = ac.currentTime + delay;
    const len = Math.max(1, Math.floor(ac.sampleRate * dur));
    const buffer = ac.createBuffer(1, len, ac.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ac.createBufferSource();
    src.buffer = buffer;
    const filter = ac.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = freq;
    filter.Q.value = 0.8;
    const g = ac.createGain();
    g.gain.value = gain;
    src.connect(filter).connect(g).connect(audio.master);
    src.start(t);
  }

  function sfx(name) {
    if (!soundOn) return;
    switch (name) {
      case 'click': audioTone(520, 0.05, { type: 'triangle', gain: 0.035 }); break;
      case 'till':
        audioTone(95, 0.13, { type: 'square', gain: 0.04, slide: -35 });
        audioNoise(0.13, { gain: 0.04, freq: 600 });
        break;
      case 'plant': audioTone(430, 0.1, { type: 'sine', gain: 0.045, slide: 190 }); break;
      case 'water': audioNoise(0.28, { gain: 0.035, freq: 1800 }); break;
      case 'harvest':
        audioTone(523, 0.1, { type: 'triangle', gain: 0.045 });
        audioTone(659, 0.12, { type: 'triangle', gain: 0.04, delay: 0.07 });
        audioTone(784, 0.16, { type: 'triangle', gain: 0.035, delay: 0.14 });
        break;
      case 'coin':
        audioTone(880, 0.08, { type: 'square', gain: 0.03 });
        audioTone(1320, 0.12, { type: 'square', gain: 0.025, delay: 0.06 });
        break;
      case 'order':
        audioTone(660, 0.1, { type: 'triangle', gain: 0.04 });
        audioTone(990, 0.17, { type: 'triangle', gain: 0.035, delay: 0.09 });
        break;
      case 'level':
        [523, 659, 784, 1046].forEach((f, i) => audioTone(f, 0.2, { type: 'triangle', gain: 0.045, delay: i * 0.08 }));
        break;
      case 'sleep':
        audioTone(420, 0.32, { type: 'sine', gain: 0.035, slide: -200 });
        break;
      case 'error': audioTone(150, 0.13, { type: 'square', gain: 0.03 }); break;
      case 'chirp':
        audioTone(rand(1700, 2300), 0.06, { type: 'sine', gain: 0.012 });
        audioTone(rand(2100, 2700), 0.05, { type: 'sine', gain: 0.009, delay: 0.09 });
        break;
      default: break;
    }
  }

  function setSound(on) {
    soundOn = on;
    writeSoundPref();
    if (audio.master) audio.master.gain.setTargetAtTime(on ? 0.75 : 0, audio.ctx.currentTime, 0.03);
    if (on) { initAudio(); sfx('click'); }
  }

  // ─────────────────────────────────────────────────────────────
  // Weather, prices & orders
  // ─────────────────────────────────────────────────────────────
  function rollWeather(day) {
    if (day === 1) return 'sunny';
    if (day === 2) return 'sunny';
    const r = Math.random();
    if (r < 0.22) return 'rain';
    if (r < 0.29) return 'storm';
    if (r < 0.46) return 'cloudy';
    return 'sunny';
  }

  function rollPrices(day, seeded = false) {
    const rng = mulberry32(day * 1733 + 91);
    const out = {};
    SEED_ORDER.forEach((key) => {
      out[key] = Math.round((0.86 + rng() * 0.34) * 1000) / 1000;
    });
    return out;
  }

  function makeOrder(s, day) {
    const level = levelForXp(s.xp || 0);
    const choices = SEED_ORDER.filter((k) => CROPS[k].unlock <= level);
    const crop = pick(choices.length ? choices : ['wheat', 'carrot']);
    const qty = randInt(3, 6);
    const multiplier = 1.55 + Math.random() * 0.35;
    return {
      id: `o${Date.now().toString(36)}${Math.floor(Math.random() * 9999)}`,
      crop,
      qty,
      reward: roundTo(qty * CROPS[crop].price * multiplier, 5),
      expires: day + randInt(3, 4),
    };
  }

  function refreshOrders() {
    if (!state) return;
    state.orders = (state.orders || []).filter((o) => o && o.expires >= state.day && CROPS[o.crop]);
    while (state.orders.length < 2) state.orders.push(makeOrder(state, state.day));
  }

  function priceFor(crop) {
    const dayMod = (state && state.prices && state.prices[crop]) || 1;
    const stall = state && state.upgrades.stall ? 1.25 : 1;
    return Math.max(1, Math.round(CROPS[crop].price * dayMod * stall));
  }

  function rawPriceMod(crop) {
    return (state && state.prices && state.prices[crop]) || 1;
  }

  function inventoryTotal() {
    if (!state) return 0;
    return SEED_ORDER.reduce((sum, k) => sum + (state.inventory[k] || 0), 0);
  }

  function matureCount() {
    if (!state) return 0;
    return state.plots.filter((p) => p.crop && p.growth >= CROPS[p.crop].days).length;
  }

  function deliverableCount() {
    if (!state) return 0;
    return state.orders.filter((o) => (state.inventory[o.crop] || 0) >= o.qty).length;
  }

  function level() {
    return state ? levelForXp(state.xp) : 1;
  }

  // ─────────────────────────────────────────────────────────────
  // Feedback helpers
  // ─────────────────────────────────────────────────────────────
  function toast(text, kind = '') {
    const div = document.createElement('div');
    div.className = `toast ${kind}`.trim();
    div.textContent = text;
    el.toasts.appendChild(div);
    while (el.toasts.children.length > 3) el.toasts.firstElementChild.remove();
    setTimeout(() => {
      div.classList.add('out');
      setTimeout(() => div.remove(), 320);
    }, 2700);
  }

  function clearTransientUi() {
    el.toasts.innerHTML = '';
    el.floaters.innerHTML = '';
    tooltip.style.display = 'none';
    particles.length = 0;
    const app = document.getElementById('app');
    if (app) { app.scrollLeft = 0; app.scrollTop = 0; }
  }

  function worldToScreen(x, y) {
    return {
      x: window.innerWidth / 2 + (x - cam.x) * cam.scale,
      y: window.innerHeight / 2 + (y - cam.y) * cam.scale,
    };
  }

  function floatingText(text, wx, wy, cls = '') {
    const p = worldToScreen(wx, wy);
    const div = document.createElement('div');
    div.className = `floater ${cls}`.trim();
    div.textContent = text;
    div.style.left = `${p.x}px`;
    div.style.top = `${p.y}px`;
    el.floaters.appendChild(div);
    setTimeout(() => div.remove(), 1250);
  }

  function spawnParticles(kind, wx, wy, count = 10) {
    for (let i = 0; i < count; i++) {
      const angle = rand(-Math.PI, 0);
      const speed = rand(30, 120);
      const p = {
        x: wx + rand(-24, 24),
        y: wy + rand(-16, 16),
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        g: 210,
        life: rand(0.4, 0.9),
        max: 0.9,
        size: rand(2, 5),
        kind,
        color: '#7a5433',
      };
      if (kind === 'water') { p.vy = rand(-140, -50); p.vx = rand(-45, 45); p.g = 260; p.color = '#9fd9ef'; p.size = rand(2, 4); }
      if (kind === 'spark') { p.g = -25; p.color = pick(['#ffe18a', '#fff3bc', '#b8e287']); p.size = rand(2, 4); }
      if (kind === 'leaf') { p.g = 60; p.color = pick(['#78a953', '#a6c96c']); p.size = rand(3, 6); }
      if (kind === 'dirt') { p.color = pick(['#7a5433', '#946a43', '#5a3e27']); }
      particles.push(p);
    }
  }

  function updateParticles(dt) {
    particles = particles.filter((p) => {
      p.life -= dt;
      if (p.life <= 0) return false;
      p.vy += p.g * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (kindIsSquare(p.kind)) p.rot = (p.rot || 0) + dt * 6;
      return true;
    });
  }
  const kindIsSquare = (kind) => kind === 'dirt' || kind === 'leaf' || kind === 'spark';

  function drawParticles() {
    particles.forEach((p) => {
      const a = clamp(p.life / p.max, 0, 1);
      ctx.save();
      ctx.globalAlpha = a;
      ctx.fillStyle = p.color;
      if (kindIsSquare(p.kind)) {
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot || 0);
        ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size);
      } else {
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, TAU);
        ctx.fill();
      }
      ctx.restore();
    });
  }

  // ─────────────────────────────────────────────────────────────
  // HUD
  // ─────────────────────────────────────────────────────────────
  function updateHUD() {
    if (!state) return;
    const lvl = level();
    el.money.textContent = money(state.money);
    el.dayNum.textContent = Math.min(state.day, DEADLINE_DAYS);
    el.goalLabel.textContent = state.won ? 'Season goal · complete' : `Season goal · Lv ${lvl}`;
    el.goalValue.innerHTML = `$${money(state.totalEarned)} <span>/ $${money(GOAL)}</span>`;
    el.goalFill.style.width = `${clamp(state.totalEarned / GOAL, 0, 1) * 100}%`;
    el.tipText.textContent = getTip();
    positionToasts();
    el.seedEmoji.textContent = CROPS[state.selectedSeed].emoji;
    el.seedName.textContent = CROPS[state.selectedSeed].name;
    el.seedCost.textContent = `$${CROPS[state.selectedSeed].cost}`;
    const maxE = energyMax(lvl);
    el.energyFill.style.width = `${clamp(state.energy / maxE, 0, 1) * 100}%`;
    el.energyText.textContent = Math.round(state.energy);

    const w = WEATHER[state.weather] || WEATHER.sunny;
    el.weatherIcon.querySelector('use').setAttribute('href', w.icon);
    el.weatherName.textContent = w.name;
    el.weatherChip.className = `weather-chip ${w.cls}`.trim();
    const readyOrders = deliverableCount();
    el.orderBadge.textContent = readyOrders;
    el.orderBadge.classList.toggle('is-hidden', readyOrders === 0);
    el.toolButtons.forEach((b) => {
      const active = b.dataset.tool === state.tool;
      b.classList.toggle('is-active', active);
      b.setAttribute('aria-pressed', active ? 'true' : 'false');
    });

    const ready = deliverableCount();
    el.orderBadge.textContent = ready;
    el.orderBadge.classList.toggle('is-hidden', ready === 0);
  }

  function getTip() {
    if (!state) return '';
    if (state.won) return 'Farm saved! Keep growing for the joy of it — the valley is yours.';
    const mature = matureCount();
    const planted = state.plots.filter((p) => p.crop);
    const dry = planted.filter((p) => p.moisture <= 0 && p.growth < CROPS[p.crop].days);
    const tilledEmpty = state.plots.filter((p) => p.tilled && !p.crop);
    const inv = inventoryTotal();

    if (mature > 0) return `${mature === 1 ? 'A crop is' : `${mature} crops are`} ripe — select the basket and tap to harvest.`;
    if (!planted.length) {
      if (tilledEmpty.length) return 'Choose Plant, tap a tilled bed, then water it before you sleep.';
      return 'Select the hoe, then tap a grassy plot to break ground.';
    }
    if (dry.length) return `${dry.length === 1 ? 'A crop is' : `${dry.length} crops are`} thirsty. Water them so they grow overnight.`;
    if (inv > 0 && !state.flags.sold) return 'Your barn has produce — open the market and sell it.';
    if (deliverableCount() > 0) return 'A town order is ready to fill! Tap the basket to deliver it.';
    if (state.day >= DEADLINE_DAYS - 2) return 'The final days are here. Harvest and sell everything you can!';
    if (state.upgrades.sprinkler && state.upgrades.fertilizer) return 'Your farm is humming. Fill orders for the best prices.';
    if (state.day % 3 === 0) return 'Tap Sleep when your work is done. Watered crops grow overnight.';
    return 'Great work — keep the soil watered and orders flowing.';
  }

  // ─────────────────────────────────────────────────────────────
  // Core farm actions
  // ─────────────────────────────────────────────────────────────
  function energyCost(base) {
    return Math.max(1, base - (state.upgrades.boots ? 1 : 0));
  }

  function spendEnergy(base) {
    const cost = energyCost(base);
    if (state.energy < cost) {
      toast('Too tired — tap Sleep to restore your energy.', 'warn');
      sfx('error');
      return false;
    }
    state.energy = Math.max(0, state.energy - cost);
    return true;
  }

  function addXp(amount) {
    const before = levelForXp(state.xp);
    state.xp += amount;
    const after = levelForXp(state.xp);
    if (after > before) {
      state.money += 20 * (after - before);
      state.energy = Math.min(energyMax(after), state.energy + 10);
      sfx('level');
      toast(`Level ${after}! ${after >= 2 ? 'New crops are available in the seed drawer.' : 'Your farm is growing.'}`, 'good');
    }
  }

  function selectTool(tool) {
    if (!state || !TOOLS.includes(tool)) return;
    if (tool === state.tool && tool === 'seed') {
      openMarket('seeds');
      return;
    }
    state.tool = tool;
    sfx('click');
    updateHUD();
    saveGame();
  }

  function selectSeed(key) {
    if (!state || !CROPS[key]) return false;
    const c = CROPS[key];
    if (level() < c.unlock) {
      toast(`${c.name} unlocks at level ${c.unlock}. Keep harvesting to earn XP.`, 'warn');
      sfx('error');
      return false;
    }
    state.selectedSeed = key;
    state.tool = 'seed';
    sfx('click');
    updateHUD();
    saveGame();
    return true;
  }

  function applyTool(plot) {
    if (!state || !running || modalOpen || sleeping || state.lost) return false;
    if (!plot) return false;
    const crop = plot.crop ? CROPS[plot.crop] : null;
    const seed = CROPS[state.selectedSeed];

    if (state.tool === 'hoe') {
      if (crop) { toast('Harvest the crop before tilling this bed.', 'warn'); sfx('error'); return false; }
      if (plot.tilled) { toast('This bed is already tilled and ready.', 'warn'); sfx('error'); return false; }
      if (!spendEnergy(2)) return false;
      plot.tilled = true;
      plot.moisture = 0;
      state.flags.tilled = true;
      spawnParticles('dirt', plot.x, plot.y + 20, 14);
      floatingText('+ soil', plot.x, plot.y - 20, 'green');
      sfx('till');
    } else if (state.tool === 'seed') {
      if (!plot.tilled) { toast('Till this plot with the hoe first.', 'warn'); sfx('error'); return false; }
      if (plot.crop) { toast('Something is already growing in this bed.', 'warn'); sfx('error'); return false; }
      if (level() < seed.unlock) { toast(`${seed.name} unlocks at level ${seed.unlock}.`, 'warn'); sfx('error'); return false; }
      if (state.money < seed.cost) { toast(`You need $${seed.cost} for ${seed.name} seeds.`, 'warn'); sfx('error'); return false; }
      if (!spendEnergy(2)) return false;
      state.money -= seed.cost;
      plot.crop = state.selectedSeed;
      plot.growth = 0;
      state.flags.planted = true;
      spawnParticles('leaf', plot.x, plot.y + 20, 8);
      floatingText(`-$${seed.cost}`, plot.x, plot.y - 16, 'gold');
      sfx('plant');
      addXp(2);
    } else if (state.tool === 'water') {
      if (!plot.tilled) { toast('Till the soil before watering it.', 'warn'); sfx('error'); return false; }
      if (plot.moisture >= 2) { toast('This soil is already nicely soaked.', 'warn'); sfx('error'); return false; }
      if (!spendEnergy(1)) return false;
      plot.moisture = 2;
      state.flags.watered = true;
      spawnParticles('water', plot.x, plot.y, 14);
      sfx('water');
    } else if (state.tool === 'harvest') {
      if (!crop) { toast('Nothing to harvest here yet. Plant a seed first.', 'warn'); sfx('error'); return false; }
      if (plot.growth < crop.days) {
        const left = crop.days - plot.growth;
        toast(`${crop.name} needs ${left} more watered night${left === 1 ? '' : 's'}.`, 'warn');
        sfx('error');
        return false;
      }
      if (!spendEnergy(2)) return false;
      const extra = state.upgrades.fertilizer ? 1 : 0;
      const qty = randInt(crop.yield[0], crop.yield[1]) + extra;
      state.inventory[plot.crop] = (state.inventory[plot.crop] || 0) + qty;
      state.stats.harvests += qty;
      state.flags.harvested = true;
      addXp(crop.xp);
      spawnParticles('spark', plot.x, plot.y, 16);
      floatingText(`+${qty} ${crop.emoji}`, plot.x, plot.y - 30, 'gold');
      sfx('harvest');
      if (crop.regrow) {
        plot.growth = Math.max(1, crop.days - 1);
        plot.moisture = Math.max(1, plot.moisture);
      } else {
        plot.crop = null;
        plot.growth = 0;
      }
    }

    updateHUD();
    saveGame();
    return true;
  }

  function closestPointDistance(plot) {
    const hx = TILE / 2;
    const dx = Math.max(Math.abs(player.x - plot.x) - hx, 0);
    const dy = Math.max(Math.abs(player.y - plot.y) - hx, 0);
    return Math.hypot(dx, dy);
  }

  function inReach(plot) {
    return plot && closestPointDistance(plot) < 36;
  }

  function nearestPlot(maxDist = 56) {
    let best = null;
    let bestD = Infinity;
    state.plots.forEach((p) => {
      const d = closestPointDistance(p);
      if (d < bestD) { bestD = d; best = p; }
    });
    return bestD <= maxDist ? best : null;
  }

  function stopPointFor(plot) {
    const dx = player.x - plot.x;
    const dy = player.y - plot.y;
    const len = Math.hypot(dx, dy) || 1;
    const offset = TILE * 0.61;
    return { x: plot.x + (dx / len) * offset, y: plot.y + (dy / len) * offset };
  }

  function interactWithPlot(plot) {
    if (!plot) return;
    if (inReach(plot)) {
      applyTool(plot);
      return;
    }
    const stop = stopPointFor(plot);
    player.target = { x: stop.x, y: stop.y, plot };
    pendingPlot = plot;
    hoverPlot = plot;
  }

  function actNearest() {
    if (!state || !running || modalOpen || sleeping) return;
    const near = nearestPlot(36);
    if (near) { applyTool(near); return; }
    const closest = nearestPlot(230);
    if (closest) {
      interactWithPlot(closest);
      toast(`Walking to the ${closest.crop ? CROPS[closest.crop].name.toLowerCase() : 'plot'}…`);
    } else {
      toast('No plot close by — walk toward the fenced garden.', 'warn');
    }
  }

  // ─────────────────────────────────────────────────────────────
  // Economy
  // ─────────────────────────────────────────────────────────────
  function sellCrop(crop, all = false) {
    if (!state || !CROPS[crop]) return;
    const have = state.inventory[crop] || 0;
    if (have <= 0) { toast('None of that in the barn yet.', 'warn'); return; }
    const qty = all ? have : 1;
    const unit = priceFor(crop);
    const gain = unit * qty;
    state.inventory[crop] = have - qty;
    if (state.inventory[crop] <= 0) delete state.inventory[crop];
    state.money += gain;
    state.totalEarned += gain;
    state.stats.sold += qty;
    state.flags.sold = true;
    floatingText(`+$${money(gain)}`, player.x, player.y - 70, 'gold');
    sfx('coin');
    toast(`Sold ${qty} ${CROPS[crop].name.toLowerCase()} for $${money(gain)}.`, 'good');
    updateHUD();
    saveGame();
    if (modalOpen) renderMarket();
    checkWin();
  }

  function deliverOrder(orderId) {
    const order = state.orders.find((o) => o.id === orderId);
    if (!order) return;
    const have = state.inventory[order.crop] || 0;
    if (have < order.qty) { toast('Not enough of that crop yet.', 'warn'); sfx('error'); return; }
    state.inventory[order.crop] = have - order.qty;
    if (state.inventory[order.crop] <= 0) delete state.inventory[order.crop];
    state.money += order.reward;
    state.totalEarned += order.reward;
    state.stats.orders += 1;
    state.flags.sold = true;
    addXp(12 + order.qty * 3);
    state.orders = state.orders.filter((o) => o.id !== orderId);
    toast(`Order delivered! +$${money(order.reward)}`, 'good');
    sfx('order');
    spawnParticles('spark', player.x, player.y - 20, 14);
    updateHUD();
    saveGame();
    if (modalOpen) renderMarket();
    checkWin();
  }

  function buyUpgrade(key) {
    const up = UPGRADES[key];
    if (!state || !up) return;
    if (state.upgrades[key]) { toast('You already own that upgrade.', 'warn'); return; }
    if (state.money < up.cost) { toast(`You need $${up.cost} for the ${up.name.toLowerCase()}.`, 'warn'); sfx('error'); return; }
    state.money -= up.cost;
    state.upgrades[key] = true;
    sfx('order');
    spawnParticles('spark', player.x, player.y - 20, 18);
    toast(`${up.name} installed!`, 'good');
    updateHUD();
    saveGame();
    renderMarket();
  }

  function checkWin() {
    if (!state || state.won || state.lost) return;
    if (state.totalEarned >= GOAL) {
      state.won = true;
      saveGame();
      sfx('level');
      setTimeout(() => {
        if (running && !lostShown) openWin();
      }, 550);
    }
  }

  function advanceDay() {
    if (!state) return { text: '', grew: 0 };
    state.day += 1;
    state.stats.days += 1;
    state.weather = rollWeather(state.day);
    bgDirty = true;
    const weather = WEATHER[state.weather];
    const rain = state.weather === 'rain' || state.weather === 'storm';

    if (rain) {
      state.plots.forEach((p) => { if (p.tilled) p.moisture = 2; });
    }
    if (state.upgrades.sprinkler) {
      state.plots.forEach((p) => { if (p.tilled) p.moisture = Math.max(p.moisture, 2); });
    }

    let grew = 0;
    state.plots.forEach((p) => {
      if (p.crop && p.moisture > 0 && p.growth < CROPS[p.crop].days) {
        p.growth += 1;
        grew += 1;
      }
      p.moisture = Math.max(0, p.moisture - 1);
    });

    state.energy = energyMax();
    state.prices = rollPrices(state.day);
    refreshOrders();
    saveGame();
    updateHUD();

    let text = weather.blurb;
    if (rain) text = `${weather.blurb} Every bed is watered.`;
    if (grew) text += ` ${grew} crop${grew === 1 ? '' : 's'} grew overnight.`;
    return { text, grew, weather };
  }

  function sleepNow() {
    if (!state || !running || sleeping || modalOpen || state.lost) return;
    sleeping = true;
    player.target = null;
    pendingPlot = null;
    el.nightTitle.textContent = 'Good night, farmer';
    el.nightSub.textContent = 'Crops grow while you rest…';
    el.nightOverlay.classList.remove('is-hidden');
    el.nightOverlay.classList.add('is-visible');
    sfx('sleep');
    setTimeout(() => {
      const summary = advanceDay();
      el.nightTitle.textContent = `Day ${state.day} · ${WEATHER[state.weather].name}`;
      el.nightSub.textContent = summary.text;
      updateHUD();
      setTimeout(() => {
        el.nightOverlay.classList.remove('is-visible');
        setTimeout(() => {
          el.nightOverlay.classList.add('is-hidden');
          sleeping = false;
        }, 520);
        if (state.day > DEADLINE_DAYS && !state.won) openLose();
      }, 1250);
    }, 850);
  }

  // ─────────────────────────────────────────────────────────────
  // Flow: start, title, new farm
  // ─────────────────────────────────────────────────────────────
  function titleSaveExists() {
    try { return Boolean(localStorage.getItem(SAVE_KEY)); } catch { return false; }
  }

  function updateSaveHint() {
    el.saveHint.classList.toggle('is-hidden', !titleSaveExists());
  }

  function resetPlayer() {
    const pos = state && state.player ? state.player : { x: 0, y: 300 };
    const sx = Number(pos.x);
    const sy = Number(pos.y);
    player.x = clamp(Number.isFinite(sx) ? sx : 0, -500, 500);
    player.y = clamp(Number.isFinite(sy) ? sy : 300, -390, 500);
    player.target = null;
    player.moving = false;
    player.walk = 0;
    pendingPlot = null;
    hoverPlot = null;
  }

  function startGame() {
    initAudio();
    sfx('click');
    clearTransientUi();
    const saved = loadSave();
    state = saved || newState();
    wonShown = Boolean(state.won);
    lostShown = false;
    running = true;
    titleVisible = false;
    el.title.classList.add('is-leaving');
    setTimeout(() => el.title.classList.add('is-hidden'), 760);
    el.hud.classList.remove('is-hidden');
    el.hud.setAttribute('aria-hidden', 'false');
    resetPlayer();
    updateHUD();
    saveGame();
    setTimeout(() => {
      if (!running) return;
      if (saved) toast('Welcome back to Harvest Valley.', 'good');
      else toast('Tap a plot to use the selected tool. The ripe carrot is ready to harvest!', 'good');
    }, 950);
  }

  function returnToTitle() {
    saveGame();
    running = false;
    state = null;
    titleVisible = true;
    sleeping = false;
    closeModal();
    pendingPlot = null;
    hoverPlot = null;
    player.target = null;
    clearTransientUi();
    el.hud.classList.add('is-hidden');
    el.hud.setAttribute('aria-hidden', 'true');
    el.title.classList.remove('is-hidden', 'is-leaving');
    el.nightOverlay.classList.add('is-hidden');
    el.nightOverlay.classList.remove('is-visible');
    updateSaveHint();
    positionToasts();
    sfx('click');
  }

  function newFarm() {
    clearSave();
    clearTransientUi();
    state = newState();
    running = true;
    titleVisible = false;
    wonShown = false;
    lostShown = false;
    resetArmed = false;
    closeModal();
    el.title.classList.add('is-hidden');
    el.title.classList.remove('is-leaving');
    el.hud.classList.remove('is-hidden');
    el.hud.setAttribute('aria-hidden', 'false');
    resetPlayer();
    updateHUD();
    saveGame();
    toast('A fresh season begins. You have $150 and a few tilled beds.', 'good');
    sfx('order');
  }

  // ─────────────────────────────────────────────────────────────
  // Sheets: market, menu, help, endings
  // ─────────────────────────────────────────────────────────────
  function openSheet(eyebrow, title, html, keepScroll = false) {
    const scroll = keepScroll ? el.modalBody.scrollTop : 0;
    el.modalEyebrow.textContent = eyebrow;
    el.modalTitle.textContent = title;
    el.modalBody.innerHTML = html;
    el.modalRoot.classList.remove('is-hidden');
    modalOpen = true;
    player.target = null;
    pendingPlot = null;
    hoverPlot = null;
    tooltip.style.display = 'none';
    if (keepScroll) requestAnimationFrame(() => { el.modalBody.scrollTop = scroll; });
    else el.modalBody.scrollTop = 0;
  }

  function closeModal() {
    const leaveSeason = running && state && state.lost;
    el.modalRoot.classList.add('is-hidden');
    modalOpen = false;
    resetArmed = false;
    if (leaveSeason) { returnToTitle(); return; }
    updateHUDIfReady();
  }

  function updateHUDIfReady() {
    if (running && state) updateHUD();
  }

  // Keep toasts clear of the season-goal card on narrow screens.
  function positionToasts() {
    let top = '';
    if (running && !titleVisible && window.innerWidth <= 1150) {
      const goal = document.querySelector('.goal-card');
      if (goal) top = `${Math.round(goal.getBoundingClientRect().bottom + 8)}px`;
    }
    if (top !== toastTop) {
      toastTop = top;
      el.toasts.style.top = top;
    }
  }

  function openMarket(tab = modalTab) {
    if (!running || !state) return;
    modalTab = tab;
    renderMarket();
  }

  function renderMarket() {
    if (!state) return;
    const tabs = [
      ['sell', 'Sell', inventoryTotal()],
      ['seeds', 'Seeds', ''],
      ['orders', 'Orders', state.orders.length],
      ['upgrades', 'Upgrades', ''],
    ];
    const tabHTML = tabs.map(([key, label, count]) => `
      <button class="tab ${modalTab === key ? 'is-active' : ''}" data-tab="${key}">
        ${label}${count !== '' ? `<small>${count}</small>` : ''}
      </button>`).join('');

    let body = '';
    if (modalTab === 'sell') body = sellTabHTML();
    else if (modalTab === 'seeds') body = seedsTabHTML();
    else if (modalTab === 'orders') body = ordersTabHTML();
    else body = upgradesTabHTML();

    openSheet('Buy, sell & grow', 'Valley Market', `<div class="market-tabs">${tabHTML}</div>${body}`, true);
  }

  function priceClass(crop) {
    const mod = rawPriceMod(crop);
    if (mod > 1.03) return 'up';
    if (mod < 0.97) return 'down';
    return '';
  }
  function priceArrow(crop) {
    const mod = rawPriceMod(crop);
    if (mod > 1.03) return '▲';
    if (mod < 0.97) return '▼';
    return '•';
  }

  function sellTabHTML() {
    const items = SEED_ORDER.filter((k) => (state.inventory[k] || 0) > 0);
    if (!items.length) {
      return `<div class="empty-state"><span class="empty-emoji">🧺</span><strong>Your barn is empty</strong>Harvest ripe crops, then bring them here to sell. Prices shift every morning.</div>`;
    }
    const total = items.reduce((sum, k) => sum + priceFor(k) * (state.inventory[k] || 0), 0);
    const rows = items.map((k) => {
      const c = CROPS[k];
      const qty = state.inventory[k];
      const unit = priceFor(k);
      const mod = Math.round((rawPriceMod(k) - 1) * 100);
      return `
        <div class="item-row">
          <div class="item-emoji">${c.emoji}</div>
          <div class="item-copy"><b>${c.name}</b><small>${qty} in barn · ${c.days} day${c.days === 1 ? '' : 's'} to grow</small></div>
          <div class="item-actions">
            <span class="price-tag ${priceClass(k)}">$${unit} ${priceArrow(k)}${mod === 0 ? '' : `${Math.abs(mod)}%`}</span>
            <div class="item-actions">
              <button class="btn btn-small btn-soft" data-sell="${k}" data-qty="1">1</button>
              <button class="btn btn-small btn-primary" data-sell="${k}" data-qty="all">All</button>
            </div>
          </div>
        </div>`;
    }).join('');
    return `
      <div class="section-note"><span>Today's prices · stall bonus included</span>
        <button class="btn btn-small btn-primary" data-sell-all="true">Sell all · $${money(total)}</button>
      </div>
      <div class="items-grid">${rows}</div>`;
  }

  function seedsTabHTML() {
    const lvl = level();
    const next = xpForNext(lvl);
    const prev = LEVEL_XP[lvl] || 0;
    const pct = next > prev ? clamp((state.xp - prev) / (next - prev), 0, 1) * 100 : 100;
    const cards = SEED_ORDER.map((k) => {
      const c = CROPS[k];
      const locked = lvl < c.unlock;
      const selected = state.selectedSeed === k;
      const profit = Math.round(((c.yield[0] + c.yield[1]) / 2) * c.price - c.cost);
      return `
        <button class="seed-card ${selected ? 'is-selected' : ''} ${locked ? 'is-locked' : ''}" data-seed="${k}" aria-pressed="${selected}">
          <span class="item-emoji">${c.emoji}</span>
          <span>
            <b>${c.name}</b>
            <small>$${c.cost} seed · ${c.days}d · +$${profit} est.</small>
            <small class="${locked ? 'seed-lock' : ''}">${locked ? `Unlocks at level ${c.unlock}` : `${c.yield[0]}–${c.yield[1]} per harvest`}</small>
          </span>
          <span class="check">${selected ? '✓' : ''}</span>
        </button>`;
    }).join('');
    return `
      <div class="section-note"><span><b>Level ${lvl}</b> · ${state.xp}${next ? ` / ${next}` : ''} XP</span><span>Tap a seed to select it</span></div>
      <div class="mini-track" style="margin:-4px 0 14px"><i style="width:${pct}%"></i></div>
      <div class="seed-grid">${cards}</div>
      <p class="section-note" style="margin-top:14px"><span>Seeds are bought automatically when you plant. Higher levels unlock new crops.</span></p>`;
  }

  function ordersTabHTML() {
    if (!state.orders.length) {
      return `<div class="empty-state"><span class="empty-emoji">📋</span><strong>No open orders</strong>New town orders arrive as the season moves on. Sleep to bring the next day.</div>`;
    }
    const cards = state.orders.map((o) => {
      const c = CROPS[o.crop];
      const have = state.inventory[o.crop] || 0;
      const can = have >= o.qty;
      const left = Math.max(0, o.expires - state.day);
      const pct = clamp(have / o.qty, 0, 1) * 100;
      return `
        <div class="order-card">
          <div class="order-top">
            <div class="item-emoji">${c.emoji}</div>
            <div class="order-copy"><b>${o.qty} ${c.name}</b><small>${left === 0 ? 'Last day' : `${left} day${left === 1 ? '' : 's'} left`} · town pantry order</small></div>
            <div class="order-reward"><b>$${money(o.reward)}</b><small>+${12 + o.qty * 3} XP</small></div>
          </div>
          <div class="order-bottom">
            <div class="mini-track"><i style="width:${pct}%"></i></div>
            <small>${Math.min(have, o.qty)}/${o.qty}</small>
            <button class="btn btn-small btn-primary" data-deliver="${o.id}" ${can ? '' : 'disabled'}>Deliver</button>
          </div>
        </div>`;
    }).join('');
    return `<div class="section-note"><span>Town orders pay more than the market.</span><span>${deliverableCount()} ready</span></div>${cards}`;
  }

  function upgradesTabHTML() {
    const cards = Object.entries(UPGRADES).map(([key, up]) => {
      const owned = state.upgrades[key];
      return `
        <div class="upgrade-card ${owned ? 'is-owned' : ''}">
          <div class="upgrade-icon">${up.icon}</div>
          <div class="upgrade-copy">
            <b>${up.name} ${owned ? '<span class="owned-tag">· owned</span>' : ''}</b>
            <small>${up.desc}</small>
          </div>
          ${owned
            ? '<span class="owned-tag">✓</span>'
            : `<button class="btn btn-small ${state.money >= up.cost ? 'btn-primary' : 'btn-soft'}" data-upgrade="${key}">$${up.cost}</button>`}
        </div>`;
    }).join('');
    return `
      <div class="section-note"><span>Upgrades last the whole season.</span><span>Cash: $${money(state.money)}</span></div>
      ${cards}`;
  }

  function openMenu() {
    if (!state) return;
    const lvl = level();
    const next = xpForNext(lvl);
    const totalCrops = state.stats.harvests;
    openSheet('Farm journal', 'Menu', `
      <div class="summary-grid">
        <div class="summary-cell"><b>$${money(state.money)}</b><small>Cash</small></div>
        <div class="summary-cell"><b>$${money(state.totalEarned)}</b><small>Earned</small></div>
        <div class="summary-cell"><b>${totalCrops}</b><small>Harvested</small></div>
        <div class="summary-cell"><b>${state.stats.orders}</b><small>Orders</small></div>
        <div class="summary-cell"><b>${lvl}</b><small>Level</small></div>
        <div class="summary-cell"><b>${Math.min(state.day, DEADLINE_DAYS)}</b><small>Day</small></div>
      </div>
      <div class="section-note"><span>Level ${lvl} · ${state.xp}${next ? ` / ${next}` : ''} XP</span><span>${state.won ? 'Goal complete' : `Goal $${money(GOAL)}`}</span></div>
      <div class="settings-list">
        <div class="settings-row">
          <div><b>Sound & birdsong</b><small>Synthesized farm ambience and effects</small></div>
          <button class="switch ${soundOn ? 'is-on' : ''}" data-toggle-sound="true" aria-label="Toggle sound" aria-pressed="${soundOn}"></button>
        </div>
        <button class="btn btn-soft" data-how="true">📖 How to play</button>
        <button class="btn btn-soft" data-quit="true">💾 Save & return to title</button>
      </div>
      <div class="danger-zone">
        <button class="btn btn-small ${resetArmed ? 'btn-danger' : 'btn-ghost'}" data-reset="true">${resetArmed ? 'Tap again to erase this farm' : 'Reset farm'}</button>
        <span style="font-size:10.5px;color:#9a8a6a;align-self:center">Saving is automatic after every action and each new day.</span>
      </div>
    `);
  }

  function openHowTo() {
    openSheet('Field guide', 'How to play', `
      <div class="how-grid">
        <div class="how-step"><b><i>1</i> Walk & work</b><p>Drag on the left side (or use WASD) to walk. Tap any plot to walk over and use your selected tool.</p></div>
        <div class="how-step"><b><i>2</i> Till & plant</b><p>Use the hoe on grass, then Plant a seed. Seeds cost coins and are bought as you plant.</p></div>
        <div class="how-step"><b><i>3</i> Water & sleep</b><p>Watered crops grow one stage overnight. Tap Sleep to end the day and refill your energy.</p></div>
        <div class="how-step"><b><i>4</i> Harvest & sell</b><p>Ripe crops sparkle. Harvest with the basket, then sell at the market or fill town orders.</p></div>
      </div>
      <div class="summary-grid">
        <div class="summary-cell"><b>$${money(GOAL)}</b><small>Season goal</small></div>
        <div class="summary-cell"><b>${DEADLINE_DAYS}</b><small>Days</small></div>
        <div class="summary-cell"><b>6</b><small>Crops</small></div>
      </div>
      <p class="section-note"><span><b>Win:</b> earn $${money(GOAL)} before Day ${DEADLINE_DAYS} ends. Spending coins on upgrades does not reduce your earnings progress.</span></p>
      <div class="key-list">
        <div><span>Move</span><kbd>WASD / arrows / drag</kbd></div>
        <div><span>Use tool on nearest plot</span><kbd>E / Space</kbd></div>
        <div><span>Choose tool</span><kbd>1 – 4</kbd></div>
        <div><span>Market</span><kbd>M</kbd></div>
        <div><span>Sleep / next day</span><kbd>N</kbd></div>
        <div><span>Menu / close</span><kbd>Esc</kbd></div>
      </div>
      <div class="win-actions"><button class="btn btn-primary" data-close="true">Let's farm</button></div>
    `);
  }

  function openWin() {
    if (wonShown || !running || !state || !state.won) return;
    wonShown = true;
    openSheet('Season complete', 'The farm is saved!', `
      <div class="win-sheet">
        <div class="win-badge">🏆</div>
        <h2>Harvest Valley is yours</h2>
        <p class="lede">You earned <b>$${money(state.totalEarned)}</b> by Day ${Math.min(state.day, DEADLINE_DAYS)} — enough to save the family farm and then some.</p>
        <div class="summary-grid">
          <div class="summary-cell"><b>$${money(state.totalEarned)}</b><small>Earned</small></div>
          <div class="summary-cell"><b>${state.stats.harvests}</b><small>Crops</small></div>
          <div class="summary-cell"><b>${state.stats.orders}</b><small>Orders</small></div>
        </div>
        <div class="win-actions">
          <button class="btn btn-primary" data-continue="true">Keep farming</button>
          <button class="btn btn-soft" data-newfarm="true">Start a new farm</button>
        </div>
      </div>
    `);
    confetti();
  }

  function openLose() {
    if (lostShown || !state) return;
    lostShown = true;
    state.lost = true;
    clearSave();
    openSheet('Season over', 'The season slipped away', `
      <div class="win-sheet">
        <div class="win-badge" style="background:linear-gradient(160deg,#efe2c4,#d7c29d)">🌾</div>
        <h2>So close to the harvest</h2>
        <p class="lede">You earned <b>$${money(state.totalEarned)}</b> of the $${money(GOAL)} goal before the season ended. The valley will remember what you grew.</p>
        <div class="summary-grid">
          <div class="summary-cell"><b>$${money(state.totalEarned)}</b><small>Earned</small></div>
          <div class="summary-cell"><b>${state.stats.harvests}</b><small>Crops</small></div>
          <div class="summary-cell"><b>${state.stats.orders}</b><small>Orders</small></div>
        </div>
        <div class="win-actions"><button class="btn btn-primary" data-newfarm="true">Try a fresh season</button><button class="btn btn-soft" data-title="true">Back to title</button></div>
      </div>
    `);
  }

  function confetti() {
    const colors = ['#f2b63d', '#7cb65c', '#e4694c', '#ffe08b', '#9ed3e2', '#f4d7e0'];
    for (let i = 0; i < 44; i++) {
      const c = document.createElement('span');
      c.className = 'confetti';
      c.style.left = `${rand(4, 96)}%`;
      c.style.top = `${rand(-10, 10)}%`;
      c.style.background = pick(colors);
      c.style.animationDelay = `${rand(0, 0.7)}s`;
      c.style.setProperty('--dx', `${rand(-90, 90)}px`);
      el.modalRoot.appendChild(c);
      setTimeout(() => c.remove(), 3800);
    }
  }

  function sellAllCrops() {
    const items = SEED_ORDER.filter((k) => (state.inventory[k] || 0) > 0);
    if (!items.length) { toast('Nothing in the barn to sell.', 'warn'); return; }
    let gain = 0;
    let count = 0;
    items.forEach((k) => {
      const qty = state.inventory[k] || 0;
      gain += priceFor(k) * qty;
      count += qty;
      delete state.inventory[k];
    });
    state.money += gain;
    state.totalEarned += gain;
    state.stats.sold += count;
    state.flags.sold = true;
    sfx('coin');
    toast(`Sold ${count} crops for $${money(gain)}.`, 'good');
    floatingText(`+$${money(gain)}`, player.x, player.y - 70, 'gold');
    updateHUD();
    saveGame();
    renderMarket();
    checkWin();
  }

  // ─────────────────────────────────────────────────────────────
  // Modal events
  // ─────────────────────────────────────────────────────────────
  function handleModalClick(event) {
    const target = event.target.closest('button, [data-close]');
    if (!target) return;
    if (target.dataset.reset === undefined) resetArmed = false;
    if (target.dataset.close !== undefined) { closeModal(); return; }
    const tab = target.dataset.tab;
    if (tab) { modalTab = tab; sfx('click'); renderMarket(); return; }
    const sell = target.dataset.sell;
    if (sell) { sellCrop(sell, target.dataset.qty === 'all'); return; }
    if (target.dataset.sellAll) { sellAllCrops(); return; }
    const seed = target.dataset.seed;
    if (seed) { if (selectSeed(seed)) renderMarket(); return; }
    const order = target.dataset.deliver;
    if (order) { deliverOrder(order); return; }
    const upgrade = target.dataset.upgrade;
    if (upgrade) { buyUpgrade(upgrade); return; }
    if (target.dataset.toggleSound !== undefined) {
      setSound(!soundOn);
      openMenu();
      return;
    }
    if (target.dataset.how !== undefined) { openHowTo(); return; }
    if (target.dataset.quit !== undefined) { returnToTitle(); return; }
    if (target.dataset.reset !== undefined) {
      if (resetArmed) { newFarm(); return; }
      resetArmed = true;
      openMenu();
      return;
    }
    if (target.dataset.newfarm !== undefined) { newFarm(); return; }
    if (target.dataset.title !== undefined) { returnToTitle(); return; }
    if (target.dataset.continue !== undefined) { closeModal(); wonShown = true; return; }
  }

  // ─────────────────────────────────────────────────────────────
  // Camera, input & movement
  // ─────────────────────────────────────────────────────────────
  function resize() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    const dpr = Math.min(window.devicePixelRatio || 1, 2) * renderQuality;
    el.canvas.width = Math.round(w * dpr);
    el.canvas.height = Math.round(h * dpr);
    const focusW = w < 720 ? 560 : 1000;
    const focusH = h < 560 ? 650 : (w < 720 ? 780 : 930);
    cam.scale = clamp(Math.min(w / focusW, h / focusH), 0.38, 1.7);
    cam.x = 0;
    cam.y = h < 560 ? 30 : (w < 720 ? 22 : 0);
    buildRain();
    bgDirty = true;
    if (running && state) positionToasts();
  }

  function buildRain() {
    rainDrops = Array.from({ length: 130 }, () => ({
      x: Math.random(),
      y: Math.random(),
      speed: rand(0.45, 0.9),
      len: rand(9, 22),
      alpha: rand(0.18, 0.45),
    }));
  }

  function buildDecor() {
    const rng = mulberry32(918273);
    grassTufts = [];
    for (let i = 0; i < 260; i++) {
      grassTufts.push({
        x: rand(-760, 760),
        y: rand(-620, 660),
        h: 3 + rng() * 8,
        lean: (rng() - 0.5) * 6,
        shade: rng(),
      });
    }
    flowers = [];
    const palettes = ['#fff5d1', '#ffe08b', '#f4b7c0', '#dcebc0'];
    for (let i = 0; i < 95; i++) {
      flowers.push({ x: rand(-740, 740), y: rand(-600, 650), color: pick(palettes), size: 1.4 + rng() * 2 });
    }
    pollen = Array.from({ length: 24 }, () => ({
      x: rand(-560, 560),
      y: rand(-360, 500),
      phase: rand(0, TAU),
      speed: rand(3, 9),
      size: rand(1.2, 2.4),
    }));
  }

  const keys = new Set();
  const joy = { active: false, x: 0, y: 0 };
  const pointer = { active: false, id: null, startX: 0, startY: 0, x: 0, y: 0, joy: false, start: 0, moved: 0 };

  function plotAt(wx, wy) {
    if (!state) return null;
    for (const p of state.plots) {
      if (Math.abs(wx - p.x) <= TILE / 2 && Math.abs(wy - p.y) <= TILE / 2) return p;
    }
    return null;
  }

  function screenToWorld(clientX, clientY) {
    const rect = el.canvas.getBoundingClientRect();
    const w = window.innerWidth;
    const h = window.innerHeight;
    return {
      x: (clientX - rect.left - w / 2) / cam.scale + cam.x,
      y: (clientY - rect.top - h / 2) / cam.scale + cam.y,
    };
  }

  function updateHoverFromEvent(e) {
    if (!running || modalOpen || sleeping) { hoverPlot = null; return; }
    const w = screenToWorld(e.clientX, e.clientY);
    hoverPlot = plotAt(w.x, w.y);
  }

  function startJoystick(e) {
    joy.active = true;
    pointer.joy = true;
    pointer.baseX = e.clientX;
    pointer.baseY = e.clientY;
    joy.x = 0; joy.y = 0;
    el.joystick.style.left = `${e.clientX}px`;
    el.joystick.style.top = `${e.clientY}px`;
    el.joystickKnob.style.transform = 'translate(0px, 0px)';
    el.joystick.classList.remove('is-hidden');
    el.moveHint.classList.add('is-hidden');
  }

  function moveJoystick(e) {
    const max = 42;
    let dx = e.clientX - pointer.baseX;
    let dy = e.clientY - pointer.baseY;
    const len = Math.hypot(dx, dy);
    if (len > max) { dx = (dx / len) * max; dy = (dy / len) * max; }
    joy.x = dx / max;
    joy.y = dy / max;
    el.joystickKnob.style.transform = `translate(${dx}px, ${dy}px)`;
  }

  function endJoystick() {
    joy.active = false;
    joy.x = 0; joy.y = 0;
    el.joystick.classList.add('is-hidden');
  }

  function onPointerDown(e) {
    if (!running || modalOpen || sleeping || !state || state.lost) return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    if (pointer.active) return;
    pointer.active = true;
    pointer.id = e.pointerId;
    pointer.startX = e.clientX;
    pointer.startY = e.clientY;
    pointer.x = e.clientX;
    pointer.y = e.clientY;
    pointer.moved = 0;
    pointer.start = performance.now();
    pointer.joy = false;
    try { el.canvas.setPointerCapture(e.pointerId); } catch { /* ignore */ }

    const touch = e.pointerType === 'touch';
    const inJoyZone = touch && e.clientX < window.innerWidth * 0.58 && e.clientY > 110 && e.clientY < window.innerHeight - 145;
    if (inJoyZone) startJoystick(e);
    if (e.pointerType === 'mouse') updateHoverFromEvent(e);
    e.preventDefault();
  }

  function onPointerMove(e) {
    if (pointer.active && e.pointerId === pointer.id) {
      const dx = e.clientX - pointer.startX;
      const dy = e.clientY - pointer.startY;
      pointer.x = e.clientX;
      pointer.y = e.clientY;
      pointer.moved = Math.max(pointer.moved, Math.hypot(dx, dy));
      if (pointer.joy) moveJoystick(e);
      e.preventDefault();
    } else if (e.pointerType === 'mouse') {
      updateHoverFromEvent(e);
    }
  }

  function onPointerUp(e) {
    if (!pointer.active || e.pointerId !== pointer.id) return;
    const duration = performance.now() - pointer.start;
    pointer.active = false;
    pointer.id = null;
    endJoystick();
    if (pointer.moved < 11 && duration < 700) {
      handleTap(pointer.startX, pointer.startY);
    }
    e.preventDefault();
  }

  function onPointerCancel() {
    pointer.active = false;
    pointer.id = null;
    endJoystick();
  }

  function handleTap(clientX, clientY) {
    if (!running || modalOpen || sleeping || !state || state.lost) return;
    el.moveHint.classList.add('is-hidden');
    const w = screenToWorld(clientX, clientY);
    const plot = plotAt(w.x, w.y);
    if (plot) {
      hoverPlot = plot;
      tooltipTimer = performance.now();
      interactWithPlot(plot);
    } else {
      player.target = {
        x: clamp(w.x, -520, 520),
        y: clamp(w.y, -400, 505),
        plot: null,
      };
      pendingPlot = null;
      hoverPlot = null;
    }
  }

  function handleKeyDown(e) {
    const tag = (e.target && e.target.tagName) || '';
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
    if (e.key === 'Escape') {
      if (modalOpen) closeModal();
      else if (running) openMenu();
      return;
    }
    if (modalOpen) return;
    if (titleVisible) {
      if (e.key === 'Enter') startGame();
      return;
    }
    if (sleeping) return;
    const k = e.key.toLowerCase();
    if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', 'w', 'a', 's', 'd'].includes(k)) {
      keys.add(k);
      e.preventDefault();
      return;
    }
    if (['1', '2', '3', '4'].includes(k)) { selectTool(TOOLS[Number(k) - 1]); return; }
    if (k === 'q') {
      const i = TOOLS.indexOf(state.tool);
      selectTool(TOOLS[(i - 1 + TOOLS.length) % TOOLS.length]);
      return;
    }
    if (k === 'e' || k === ' ' || k === 'enter') {
      e.preventDefault();
      if (running) actNearest();
      return;
    }
    if (k === 'n') { if (running) sleepNow(); return; }
    if (k === 'm') { if (running) openMarket(); return; }
    if (k === 'p') { if (running) openMenu(); }
  }

  function handleKeyUp(e) { keys.delete(e.key.toLowerCase()); }

  function resolveCollisions() {
    player.x = clamp(player.x, -520, 520);
    player.y = clamp(player.y, -400, 505);
    const solids = [
      { x: -320, y: -230, hw: 104, hh: 42 },
      { x: 300, y: -268, hw: 94, hh: 40 },
      { x: 330, y: 252, hw: 58, hh: 28 },
      { x: -300, y: 58, hw: 40, hh: 24 },
    ];
    solids.forEach((s) => {
      const dx = player.x - s.x;
      const dy = player.y - s.y;
      const px = s.hw + 14 - Math.abs(dx);
      const py = s.hh + 14 - Math.abs(dy);
      if (px > 0 && py > 0) {
        if (px < py) player.x = s.x + Math.sign(dx || 1) * (s.hw + 14);
        else player.y = s.y + Math.sign(dy || 1) * (s.hh + 14);
      }
    });
    // Keep the farmer out of the pond.
    const px = (player.x + 370) / 112;
    const py = (player.y - 252) / 72;
    const d = Math.hypot(px, py);
    if (d < 1) {
      const angle = Math.atan2(py || 0.1, px || 0.1);
      player.x = -370 + Math.cos(angle) * 112;
      player.y = 252 + Math.sin(angle) * 72;
    }
  }

  function updatePlayer(dt) {
    if (!state) return;
    let kx = 0;
    let ky = 0;
    if (keys.has('a') || keys.has('arrowleft')) kx -= 1;
    if (keys.has('d') || keys.has('arrowright')) kx += 1;
    if (keys.has('w') || keys.has('arrowup')) ky -= 1;
    if (keys.has('s') || keys.has('arrowdown')) ky += 1;
    const kl = Math.hypot(kx, ky);
    if (kl > 0) { kx /= kl; ky /= kl; }

    let mx = kx + (joy.active ? joy.x : 0);
    let my = ky + (joy.active ? joy.y : 0);
    const ml = Math.hypot(mx, my);
    if (ml > 1) { mx /= ml; my /= ml; }

    const manual = ml > 0.12;
    if (manual) {
      player.target = null;
      pendingPlot = null;
      const speed = 248 * (state.upgrades.boots ? 1.25 : 1);
      player.x += mx * speed * dt;
      player.y += my * speed * dt;
      if (Math.abs(mx) > 0.08) player.facing = mx > 0 ? 1 : -1;
      player.moving = true;
      player.walk += dt * 9.5;
    } else if (player.target) {
      const dx = player.target.x - player.x;
      const dy = player.target.y - player.y;
      const dist = Math.hypot(dx, dy);
      if (dist < 7) {
        player.x = player.target.x;
        player.y = player.target.y;
        const plot = player.target.plot;
        player.target = null;
        player.moving = false;
        if (plot) {
          pendingPlot = null;
          applyTool(plot);
        }
      } else {
        const speed = 248 * (state.upgrades.boots ? 1.25 : 1);
        player.x += (dx / dist) * speed * dt;
        player.y += (dy / dist) * speed * dt;
        if (Math.abs(dx) > 2) player.facing = dx > 0 ? 1 : -1;
        player.moving = true;
        player.walk += dt * 9.5;
      }
    } else {
      player.moving = false;
    }
    resolveCollisions();
  }

  // ─────────────────────────────────────────────────────────────
  // Boot
  // ─────────────────────────────────────────────────────────────
  function setupEvents() {
    el.startBtn.addEventListener('click', startGame);
    el.howBtnTop.addEventListener('click', openHowTo);
    el.toolButtons.forEach((b) => b.addEventListener('click', () => selectTool(b.dataset.tool)));
    el.seedBtn.addEventListener('click', () => { if (running && state) openMarket('seeds'); });
    el.sleepBtn.addEventListener('click', sleepNow);
    el.marketBtn.addEventListener('click', () => openMarket('sell'));
    el.menuBtn.addEventListener('click', openMenu);
    el.modalRoot.addEventListener('click', handleModalClick);
    el.canvas.addEventListener('pointerdown', onPointerDown, { passive: false });
    el.canvas.addEventListener('pointermove', onPointerMove, { passive: false });
    el.canvas.addEventListener('pointerup', onPointerUp, { passive: false });
    el.canvas.addEventListener('pointercancel', onPointerCancel);
    el.canvas.addEventListener('contextmenu', (e) => e.preventDefault());
    window.addEventListener('resize', resize);
    window.addEventListener('orientationchange', () => setTimeout(resize, 120));
    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    window.addEventListener('blur', () => { keys.clear(); if (pointer.active) onPointerCancel(); });
    document.addEventListener('visibilitychange', () => { if (document.hidden && running) saveGame(); });
    window.addEventListener('beforeunload', () => { if (running) saveGame(); });
    document.addEventListener('gesturestart', (e) => e.preventDefault());
    document.addEventListener('dblclick', (e) => e.preventDefault(), { passive: false });
  }

  function init() {
    demo = makeDemo();
    buildDecor();
    resize();
    setupEvents();
    if (window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
      if (el.moveHint.lastChild) el.moveHint.lastChild.nodeValue = ' Click grass to walk · WASD';
      const footer = [...document.querySelectorAll('.title-footer span')];
      if (footer[0]) footer[0].textContent = 'WASD to walk';
      if (footer[1]) footer[1].textContent = 'Click a plot to work';
    }
    updateSaveHint();
    render(0);
    lastFrame = performance.now();
    requestAnimationFrame(loop);
    if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
      navigator.serviceWorker.register('sw.js').catch(() => {});
    }
  }

  function loop(now) {
    const dt = clamp((now - lastFrame) / 1000, 0, 0.05);
    lastFrame = now;
    time += dt;

    // Adaptive render resolution keeps slow phones (and software renderers) playable.
    if (running && !modalOpen && !sleeping) {
      perfFrames++;
      const span = now - perfStart;
      if (span > 2500) {
        const fps = (perfFrames * 1000) / span;
        perfFrames = 0;
        perfStart = now;
        if (fps < 26 && renderQuality > 0.51) {
          renderQuality = Math.max(0.5, renderQuality - 0.2);
          resize();
        } else if (fps > 52 && renderQuality < 1) {
          renderQuality = Math.min(1, renderQuality + 0.1);
          resize();
        }
      }
    } else {
      perfFrames = 0;
      perfStart = now;
    }

    if (running && !modalOpen && !sleeping && state && !state.lost) updatePlayer(dt);
    updateParticles(dt);

    if (running && soundOn && time > audio.nextBird) {
      audio.nextBird = time + rand(4.5, 11);
      if (state && (state.weather === 'sunny' || state.weather === 'cloudy')) sfx('chirp');
    }

    // Let a tapped plot tooltip linger briefly, then fade.
    if (tooltipTimer && performance.now() - tooltipTimer > 1800) {
      tooltipTimer = 0;
      hoverPlot = null;
      if (!player.target) pendingPlot = null;
    }

    render(time);
    requestAnimationFrame(loop);
  }

  // ─────────────────────────────────────────────────────────────
  // Rendering: world
  // ─────────────────────────────────────────────────────────────
  function activeState() {
    return running && state ? state : demo;
  }

  function buildBackground() {
    const s = activeState();
    const weather = (s && s.weather) || 'sunny';
    const w = window.innerWidth;
    const h = window.innerHeight;
    if (bgCanvas.width !== el.canvas.width || bgCanvas.height !== el.canvas.height) {
      bgCanvas.width = el.canvas.width;
      bgCanvas.height = el.canvas.height;
    }
    const prev = ctx;
    ctx = bgCtx;
    ctx.setTransform(el.canvas.width / w, 0, 0, el.canvas.height / h, 0, 0);
    ctx.clearRect(0, 0, w, h);
    ctx.save();
    ctx.translate(w / 2, h / 2);
    ctx.scale(cam.scale, cam.scale);
    ctx.translate(-cam.x, -cam.y);
    drawGround(0, s);
    drawPath();
    drawPond(0);
    drawFarmBase();
    drawFenceBack(s);
    ctx.restore();
    ctx = prev;
    bgWeather = weather;
    bgDirty = false;
  }

  function sprite(key, w, h, ox, oy, drawFn, scale = 2) {
    if (spriteCache.has(key)) return spriteCache.get(key);
    const c = document.createElement('canvas');
    c.width = Math.ceil(w * scale);
    c.height = Math.ceil(h * scale);
    const prev = ctx;
    const c2 = c.getContext('2d');
    ctx = c2;
    ctx.scale(scale, scale);
    ctx.translate(ox, oy);
    drawFn();
    ctx = prev;
    const out = { canvas: c, w, h, ox, oy };
    spriteCache.set(key, out);
    return out;
  }

  function blit(sp, x, y) {
    ctx.drawImage(sp.canvas, x - sp.ox, y - sp.oy, sp.w, sp.h);
  }

  function render(t) {
    const w = window.innerWidth;
    const h = window.innerHeight;
    const sx = el.canvas.width / w;
    const sy = el.canvas.height / h;
    const weather = (activeState() && activeState().weather) || 'sunny';
    if (bgDirty || bgWeather !== weather) buildBackground();
    const skip = DEBUG ? (window.__skip || {}) : {};

    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, el.canvas.width, el.canvas.height);
    ctx.drawImage(bgCanvas, 0, 0);

    ctx.setTransform(sx, 0, 0, sy, 0, 0);
    ctx.save();
    ctx.translate(w / 2, h / 2);
    ctx.scale(cam.scale, cam.scale);
    ctx.translate(-cam.x, -cam.y);
    if (!skip.world) drawWorld(t);
    ctx.restore();

    if (!skip.screen) drawScreenEffects(t, w, h);
    updatePlotTooltip();
  }

  function drawWorld(t) {
    const s = activeState();
    const skip = DEBUG ? (window.__skip || {}) : {};
    if (!skip.cloud) drawCloudShadows(t);
    if (!skip.plots) drawPlots(t, s);
    if (!skip.crops) drawCrops(t, s);
    if (!skip.objects) {
      const objects = sceneObjects(t, s);
      if (!skip.fence) objects.push({ y: 202, draw: drawFenceFront });
      if (running && state) {
        objects.push({ y: player.y, draw: () => drawPlayer(t) });
      }
      objects.sort((a, b) => a.y - b.y);
      objects.forEach((o) => o.draw());
    }
    if (!skip.ambient) drawAmbientBugs(t);
    if (!skip.particles) drawParticles();
  }

  function drawGround(t, s) {
    const weather = (s && s.weather) || 'sunny';
    const colors = {
      sunny: ['#86b65f', '#78aa54'],
      cloudy: ['#7fa963', '#74a258'],
      rain: ['#709c63', '#699459'],
      storm: ['#678f5c', '#5f8755'],
    };
    const [top, bottom] = colors[weather] || colors.sunny;
    const g = ctx.createLinearGradient(0, -700, 0, 700);
    g.addColorStop(0, top);
    g.addColorStop(1, bottom);
    ctx.fillStyle = g;
    ctx.fillRect(-1600, -1100, 3200, 2300);

    ctx.save();
    ctx.globalAlpha = 0.06;
    ctx.fillStyle = '#eaf5c8';
    for (let y = -1050; y < 1100; y += 150) ctx.fillRect(-1600, y, 3200, 58);
    ctx.restore();

    // Grass tufts
    ctx.save();
    ctx.lineCap = 'round';
    grassTufts.forEach((g2) => {
      const shade = g2.shade > 0.55 ? 'rgba(63,110,44,.42)' : 'rgba(168,205,111,.44)';
      ctx.strokeStyle = shade;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(g2.x, g2.y);
      ctx.quadraticCurveTo(g2.x + g2.lean * 0.5, g2.y - g2.h * 0.6, g2.x + g2.lean, g2.y - g2.h);
      ctx.stroke();
    });
    ctx.restore();

    flowers.forEach((f) => {
      ctx.save();
      ctx.globalAlpha = 0.82;
      ctx.fillStyle = f.color;
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * TAU;
        ctx.beginPath();
        ctx.arc(f.x + Math.cos(a) * f.size, f.y + Math.sin(a) * f.size, f.size * 0.9, 0, TAU);
        ctx.fill();
      }
      ctx.fillStyle = '#e7b944';
      ctx.beginPath();
      ctx.arc(f.x, f.y, f.size * 0.65, 0, TAU);
      ctx.fill();
      ctx.restore();
    });
  }

  function drawCloudShadows(t) {
    const cloud = sprite('cloud-shadow', 640, 400, 320, 200, () => {
      const g = ctx.createRadialGradient(0, 0, 10, 0, 0, 280);
      g.addColorStop(0, 'rgba(34,64,31,.10)');
      g.addColorStop(1, 'rgba(34,64,31,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.ellipse(0, 0, 300, 180, -0.15, 0, TAU);
      ctx.fill();
    }, 1);
    for (let i = 0; i < 3; i++) {
      const x = ((t * (7 + i * 2) + i * 680) % 2200) - 1100;
      const y = -340 + i * 250;
      blit(cloud, x, y);
    }
  }

  function drawPath() {
    ctx.save();
    ctx.lineCap = 'round';
    ctx.strokeStyle = 'rgba(68,82,35,.16)';
    ctx.lineWidth = 92;
    ctx.beginPath();
    ctx.moveTo(4, 188);
    ctx.bezierCurveTo(34, 295, -30, 405, 10, 590);
    ctx.stroke();
    ctx.strokeStyle = '#b89764';
    ctx.lineWidth = 80;
    ctx.beginPath();
    ctx.moveTo(4, 188);
    ctx.bezierCurveTo(34, 295, -30, 405, 10, 590);
    ctx.stroke();
    ctx.strokeStyle = '#c9ac7a';
    ctx.lineWidth = 66;
    ctx.beginPath();
    ctx.moveTo(4, 188);
    ctx.bezierCurveTo(34, 295, -30, 405, 10, 590);
    ctx.stroke();

    // Little stones and worn patches.
    const stones = [
      [-12, 252, 3], [17, 278, 2.4], [-17, 326, 2], [20, 360, 3.2],
      [-8, 404, 2.2], [18, 438, 2.8], [-14, 486, 2], [4, 526, 2.6],
    ];
    ctx.fillStyle = 'rgba(120,96,62,.35)';
    stones.forEach(([x, y, r]) => {
      ctx.beginPath(); ctx.ellipse(x, y, r, r * 0.7, 0.3, 0, TAU); ctx.fill();
    });
    ctx.restore();
  }

  function drawPond(t) {
    const x = -372;
    const y = 255;
    ctx.save();
    ctx.fillStyle = 'rgba(41,63,28,.2)';
    ctx.beginPath(); ctx.ellipse(x + 4, y + 8, 112, 72, -0.08, 0, TAU); ctx.fill();

    ctx.beginPath();
    ctx.ellipse(x, y, 108, 69, -0.08, 0, TAU);
    ctx.save();
    ctx.clip();
    const g = ctx.createLinearGradient(x, y - 70, x, y + 70);
    g.addColorStop(0, '#78bdcb');
    g.addColorStop(0.55, '#5ca3b7');
    g.addColorStop(1, '#43839b');
    ctx.fillStyle = g;
    ctx.fillRect(x - 120, y - 80, 240, 160);
    for (let i = 0; i < 3; i++) {
      const phase = (t * 12 + i * 30) % 92;
      ctx.strokeStyle = `rgba(232,250,255,${0.25 - i * 0.06})`;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.ellipse(x, y + 4, 10 + phase, 5 + phase * 0.4, 0, 0, TAU);
      ctx.stroke();
    }
    ctx.restore();

    ctx.strokeStyle = '#6f8c4e';
    ctx.lineWidth = 4;
    ctx.beginPath(); ctx.ellipse(x, y, 110, 71, -0.08, 0, TAU); ctx.stroke();

    // Lily pads
    [[-28, 16, 15], [24, -18, 12], [38, 26, 9], [-46, -26, 8]].forEach(([ox, oy, r]) => {
      ctx.fillStyle = '#6c9d51';
      ctx.beginPath(); ctx.ellipse(x + ox, y + oy, r, r * 0.62, 0.3, 0.35, TAU); ctx.fill();
      ctx.fillStyle = 'rgba(47,89,39,.45)';
      ctx.beginPath(); ctx.ellipse(x + ox, y + oy, r * 0.7, r * 0.4, 0.3, 0.35, TAU); ctx.fill();
      if (r > 10) {
        ctx.fillStyle = '#f7dce9';
        ctx.beginPath(); ctx.arc(x + ox + 3, y + oy - 3, 2.6, 0, TAU); ctx.fill();
      }
    });

    // Reeds and rocks
    ctx.strokeStyle = '#6b8b42';
    ctx.lineWidth = 2.2;
    [[-92, 12], [-82, 28], [-98, 31], [88, -20], [98, 12]].forEach(([ox, oy], i) => {
      const sway = Math.sin(t * 1.2 + i) * 4;
      ctx.beginPath();
      ctx.moveTo(x + ox, y + oy);
      ctx.quadraticCurveTo(x + ox + sway, y + oy - 18, x + ox + sway * 1.6, y + oy - 34);
      ctx.stroke();
    });
    ctx.fillStyle = '#9c9d85';
    [[-76, 48, 7], [68, 44, 5], [95, -34, 4]].forEach(([ox, oy, r]) => {
      ctx.beginPath(); ctx.ellipse(x + ox, y + oy, r, r * 0.65, 0.2, 0, TAU); ctx.fill();
    });
    ctx.restore();
  }

  function drawFarmBase() {
    const x = -252;
    const y = -208;
    const w = 504;
    const h = 416;
    shadowEllipse(ctx, 0, 210, 274, 24, 0.18);
    rr(ctx, x, y, w, h, 22);
    ctx.fillStyle = '#5f8342';
    ctx.fill();
    rr(ctx, x + 5, y + 5, w - 10, h - 10, 18);
    ctx.fillStyle = '#7ba657';
    ctx.fill();

    // Worn grass paths between rows
    ctx.save();
    ctx.globalAlpha = 0.16;
    ctx.fillStyle = '#4f7839';
    for (let i = 1; i < COLS; i++) ctx.fillRect(x + 8 + i * TILE - 4, y + 8, 8, h - 16);
    for (let i = 1; i < ROWS; i++) ctx.fillRect(x + 8, y + 8 + i * TILE - 4, w - 16, 8);
    ctx.restore();
  }

  function drawFenceBack() {
    drawFenceSegment(-248, -202, 248, -202);
    drawFenceSegment(-248, -202, -248, 202);
    drawFenceSegment(248, -202, 248, 202);
  }

  function drawFenceFront() {
    const sp = sprite('fence-front', 520, 76, 260, 48, () => {
      ctx.translate(0, -202);
      drawFenceSegment(-248, 202, -48, 202);
      drawFenceSegment(48, 202, 248, 202);
      gatePost(-48, 202);
      gatePost(48, 202);
    });
    blit(sp, 0, 202);
  }

  function drawFenceSegment(x1, y1, x2, y2) {
    const dx = x2 - x1;
    const dy = y2 - y1;
    const len = Math.hypot(dx, dy);
    const steps = Math.max(1, Math.round(len / 50));
    ctx.save();
    ctx.lineCap = 'round';
    // Two rails, slightly offset for a hand-built look.
    [-5, 8].forEach((offset) => {
      ctx.strokeStyle = '#875f38';
      ctx.lineWidth = 10;
      ctx.beginPath();
      ctx.moveTo(x1 + (dy / len) * offset, y1 - (dx / len) * offset);
      ctx.lineTo(x2 + (dy / len) * offset, y2 - (dx / len) * offset);
      ctx.stroke();
      ctx.strokeStyle = '#c69a62';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(x1 + (dy / len) * offset, y1 - (dx / len) * offset);
      ctx.lineTo(x2 + (dy / len) * offset, y2 - (dx / len) * offset);
      ctx.stroke();
    });
    for (let i = 0; i <= steps; i++) {
      const px = x1 + (dx * i) / steps;
      const py = y1 + (dy * i) / steps;
      ctx.fillStyle = 'rgba(58,47,26,.18)';
      ctx.beginPath(); ctx.ellipse(px + 3, py + 3, 9, 4, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = '#8b613a';
      ctx.fillRect(px - 5, py - 26, 10, 29);
      ctx.fillStyle = '#c79b62';
      ctx.fillRect(px - 3.5, py - 24, 6, 24);
      ctx.fillStyle = 'rgba(255,240,200,.25)';
      ctx.fillRect(px - 3.5, py - 24, 2, 22);
    }
    ctx.restore();
  }

  function gatePost(x, y) {
    ctx.save();
    ctx.fillStyle = 'rgba(58,47,26,.2)';
    ctx.beginPath(); ctx.ellipse(x + 3, y + 4, 12, 5, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = '#7b5432';
    ctx.fillRect(x - 7, y - 40, 14, 44);
    ctx.fillStyle = '#c89a60';
    ctx.fillRect(x - 5, y - 37, 9, 36);
    ctx.fillStyle = '#e0b97f';
    ctx.beginPath(); ctx.arc(x, y - 40, 8, 0, TAU); ctx.fill();
    ctx.restore();
  }

  function drawPlots(t, s) {
    if (!s) return;
    s.plots.forEach((p) => {
      blit(plotSprite(p), p.x, p.y);

      // Interaction highlight stays dynamic so it can pulse.
      if (running && (p === hoverPlot || p === pendingPlot)) {
        const x = p.x - TILE / 2 + 4;
        const y = p.y - TILE / 2 + 4;
        const size = TILE - 8;
        const pulse = 0.5 + Math.sin(t * 5) * 0.5;
        ctx.save();
        ctx.strokeStyle = p === pendingPlot ? '#ffd66f' : `rgba(255,222,125,${0.55 + pulse * 0.4})`;
        ctx.lineWidth = 3.2;
        ctx.setLineDash(p === pendingPlot ? [8, 6] : []);
        ctx.lineDashOffset = -t * 24;
        rr(ctx, x, y, size, size, 15);
        ctx.stroke();
        ctx.restore();
      }
    });
  }

  function plotSprite(p) {
    const wet = p.moisture > 0;
    const key = `plot-${p.id}-${p.tilled ? 1 : 0}-${wet ? 1 : 0}`;
    const w = TILE + 24;
    const h = TILE + 24;
    return sprite(key, w, h, w / 2, h / 2, () => drawPlotBase(p, wet), 1.5);
  }

  function drawPlotBase(p, wet) {
    const x = -TILE / 2 + 6;
    const y = -TILE / 2 + 6;
    const size = TILE - 12;
    shadowEllipse(ctx, 2, 8, size * 0.42, 8, 0.12);
    rr(ctx, x, y, size, size, 13);
    if (p.tilled) {
      const g = ctx.createLinearGradient(x, y, x, y + size);
      g.addColorStop(0, wet ? '#6d4a2c' : '#8a5c36');
      g.addColorStop(1, wet ? '#4d331e' : '#714a2b');
      ctx.fillStyle = g;
      ctx.fill();
      ctx.strokeStyle = wet ? '#3f2a18' : '#5a3a22';
      ctx.lineWidth = 2;
      ctx.stroke();
      // Furrows
      ctx.save();
      ctx.beginPath(); rr(ctx, x + 2, y + 2, size - 4, size - 4, 11); ctx.clip();
      ctx.strokeStyle = wet ? 'rgba(28,18,10,.34)' : 'rgba(70,44,24,.35)';
      ctx.lineWidth = 2.3;
      for (let i = 1; i < 5; i++) {
        const yy = y + (size * i) / 5;
        ctx.beginPath();
        ctx.moveTo(x + 4, yy);
        ctx.quadraticCurveTo(0, yy + 3, x + size - 4, yy);
        ctx.stroke();
      }
      // Crumbs & moisture glints
      ctx.fillStyle = wet ? 'rgba(168,221,238,.34)' : 'rgba(236,206,155,.18)';
      for (let i = 0; i < 7; i++) {
        const rx = x + ((p.id * 37 + i * 53) % 100) / 100 * size;
        const ry = y + ((p.id * 61 + i * 29) % 100) / 100 * size;
        ctx.beginPath(); ctx.arc(rx, ry, 1.2 + (i % 3) * 0.5, 0, TAU); ctx.fill();
      }
      ctx.restore();
    } else {
      const g = ctx.createLinearGradient(x, y, x, y + size);
      g.addColorStop(0, '#82ac5c');
      g.addColorStop(1, '#709b4e');
      ctx.fillStyle = g;
      ctx.fill();
      ctx.strokeStyle = 'rgba(73,102,47,.55)';
      ctx.lineWidth = 1.6;
      ctx.stroke();
      // Weeds
      ctx.save();
      ctx.strokeStyle = 'rgba(53,85,38,.52)';
      ctx.lineWidth = 1.7;
      for (let i = 0; i < 5; i++) {
        const wx = x + 14 + ((p.id * 19 + i * 31) % 78);
        const wy = y + 18 + ((p.id * 13 + i * 37) % 72);
        ctx.beginPath();
        ctx.moveTo(wx, wy);
        ctx.quadraticCurveTo(wx + 5, wy - 7, wx + 2, wy - 13);
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  function mixColor(a, b, t) {
    const pa = [parseInt(a.slice(1, 3), 16), parseInt(a.slice(3, 5), 16), parseInt(a.slice(5, 7), 16)];
    const pb = [parseInt(b.slice(1, 3), 16), parseInt(b.slice(3, 5), 16), parseInt(b.slice(5, 7), 16)];
    return `rgb(${Math.round(lerp(pa[0], pb[0], t))},${Math.round(lerp(pa[1], pb[1], t))},${Math.round(lerp(pa[2], pb[2], t))})`;
  }

  function drawCrops(t, s) {
    if (!s) return;
    s.plots.forEach((p) => {
      if (p.crop) drawCrop(p, t);
    });
  }

  function drawCrop(p, t) {
    const c = CROPS[p.crop];
    const ratio = clamp(p.growth / c.days, 0, 1);
    const mature = p.growth >= c.days;
    const baseX = p.x;
    const baseY = p.y + 30;

    ctx.save();
    if (mature) {
      const g = ctx.createRadialGradient(baseX, baseY - 28, 4, baseX, baseY - 28, 54);
      g.addColorStop(0, 'rgba(255,224,120,.19)');
      g.addColorStop(1, 'rgba(255,224,120,0)');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(baseX, baseY - 28, 55, 0, TAU); ctx.fill();
    }
    ctx.restore();

    const sp = cropSprite(p, ratio, mature);
    ctx.save();
    ctx.translate(baseX, baseY);
    ctx.rotate(Math.sin(t * 1.4 + p.id * 1.7) * 0.02);
    blit(sp, 0, 0);
    ctx.restore();

    // Moisture glints (dynamic so watered beds read clearly).
    if (p.moisture > 0) {
      ctx.fillStyle = 'rgba(173,227,244,.55)';
      [[-32, 12], [31, 32], [-10, 38]].forEach(([ox, oy]) => {
        ctx.beginPath(); ctx.arc(baseX + ox, baseY + oy, 1.8, 0, TAU); ctx.fill();
      });
    }

    if (mature) {
      const tw = 0.55 + Math.sin(t * 4 + p.id) * 0.45;
      ctx.save();
      ctx.globalAlpha = 0.5 + tw * 0.5;
      drawSparkle(baseX + 28, baseY - 54, 4 + tw * 2, '#ffe68a');
      drawSparkle(baseX - 31, baseY - 38, 3, '#fff3ba');
      ctx.restore();
    }
  }

  function cropSprite(p, ratio, mature) {
    const bucket = Math.round(ratio * 12);
    const key = `crop-${p.crop}-${bucket}-${mature ? 1 : 0}`;
    return sprite(key, 140, 170, 70, 126, () => drawCropCluster(p.crop, bucket / 12, mature), 1.5);
  }

  function drawCropCluster(crop, ratio, mature) {
    const spots = [[-25, 13], [22, 19], [0, -7], [30, 29]];
    const count = crop === 'pumpkin' ? 2 : 3;
    for (let i = 0; i < count; i++) {
      const [ox, oy] = spots[i];
      ctx.save();
      ctx.translate(ox, oy);
      ctx.rotate(Math.sin(i * 1.3) * 0.02);
      if (ratio < 0.16) drawSprout(ratio);
      else if (crop === 'wheat') drawWheat(ratio, mature);
      else if (crop === 'carrot') drawCarrot(ratio, mature);
      else if (crop === 'tomato') drawTomato(ratio, mature);
      else if (crop === 'corn') drawCorn(ratio, mature);
      else if (crop === 'strawberry') drawStrawberry(ratio, mature);
      else if (crop === 'pumpkin') drawPumpkin(ratio, mature);
      ctx.restore();
    }
  }

  function drawSparkle(x, y, r, color) {
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(0, -r * 1.8);
    ctx.quadraticCurveTo(r * 0.28, -r * 0.28, r * 1.8, 0);
    ctx.quadraticCurveTo(r * 0.28, r * 0.28, 0, r * 1.8);
    ctx.quadraticCurveTo(-r * 0.28, r * 0.28, -r * 1.8, 0);
    ctx.quadraticCurveTo(-r * 0.28, -r * 0.28, 0, -r * 1.8);
    ctx.fill();
    ctx.restore();
  }

  function drawSprout(ratio) {
    const h = 8 + ratio * 70;
    ctx.strokeStyle = '#6f9a4a';
    ctx.lineWidth = 1.8;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(2, -h * 0.5, 0, -h); ctx.stroke();
    ctx.fillStyle = '#7eb35a';
    ctx.beginPath(); ctx.ellipse(-4, -h, 5, 2.8, -0.5, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.ellipse(4, -h + 2, 5, 2.8, 0.5, 0, TAU); ctx.fill();
    ctx.fillStyle = '#a6cf74';
    ctx.beginPath(); ctx.ellipse(0, -h - 2, 2.6, 4.2, 0, 0, TAU); ctx.fill();
  }

  function drawWheat(ratio, mature) {
    const h = 12 + ratio * 52;
    const stemColor = mature ? '#b58e32' : mixColor('#6f9a48', '#b6973d', ratio);
    for (let j = -1; j <= 1; j++) {
      const lean = j * 5;
      ctx.strokeStyle = stemColor;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(lean * 0.4, 0);
      ctx.quadraticCurveTo(lean * 0.9, -h * 0.55, lean + j * 2, -h + Math.abs(j) * 4);
      ctx.stroke();
      if (ratio > 0.55) {
        const gx = lean + j * 2;
        const gy = -h + Math.abs(j) * 4;
        ctx.save();
        ctx.translate(gx, gy);
        ctx.rotate(j * 0.12);
        ctx.fillStyle = mature ? '#e7bf4d' : '#c9b355';
        ctx.beginPath();
        ctx.ellipse(0, -5, 3.4 + ratio * 1.2, 8 + ratio * 3, 0, 0, TAU);
        ctx.fill();
        ctx.strokeStyle = 'rgba(166,129,43,.55)';
        ctx.lineWidth = 1;
        for (let k = -1; k <= 1; k++) {
          ctx.beginPath(); ctx.moveTo(0, k * 4 - 4); ctx.lineTo(4, k * 4 - 7); ctx.stroke();
        }
        ctx.restore();
      }
      ctx.strokeStyle = mature ? '#b99b47' : '#7fa552';
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.moveTo(lean * 0.5, -h * 0.33);
      ctx.quadraticCurveTo(lean + j * 7, -h * 0.44, lean + j * 9, -h * 0.38);
      ctx.stroke();
    }
  }

  function drawCarrot(ratio, mature) {
    const h = 12 + ratio * 32;
    const leaf = mixColor('#6f9c49', '#4f823a', ratio);
    for (let j = 0; j < 5; j++) {
      const a = -Math.PI / 2 + (j - 2) * 0.32;
      const ex = Math.cos(a) * (10 + ratio * 7);
      const ey = Math.sin(a) * h * 0.5 - h * 0.42;
      ctx.strokeStyle = leaf;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(ex * 0.5, ey * 0.65, ex, ey);
      ctx.stroke();
      ctx.fillStyle = j % 2 ? '#7cae5c' : '#8fbf68';
      ctx.beginPath(); ctx.ellipse(ex, ey, 2.6, 6 + ratio * 2, a + Math.PI / 2, 0, TAU); ctx.fill();
    }
    if (ratio > 0.68) {
      ctx.fillStyle = '#e8753c';
      ctx.beginPath();
      ctx.ellipse(0, 3, 5 + ratio * 4, 3.4 + ratio * 2.6, 0, 0, TAU);
      ctx.fill();
      ctx.strokeStyle = 'rgba(166,73,31,.6)';
      ctx.lineWidth = 1;
      for (let k = -1; k <= 1; k++) {
        ctx.beginPath(); ctx.moveTo(k * 3, 1); ctx.lineTo(k * 3, 6); ctx.stroke();
      }
    }
  }

  function drawTomato(ratio, mature) {
    const h = 18 + ratio * 30;
    ctx.strokeStyle = '#5f8b3f';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(2, -h * 0.5, 0, -h); ctx.stroke();
    const leaves = [[-9, -h * 0.42, 8], [9, -h * 0.52, 9], [0, -h * 0.8, 10], [-8, -h * 0.76, 7], [8, -h * 0.9, 6]];
    leaves.forEach(([lx, ly, r]) => {
      ctx.fillStyle = mature ? '#4d803b' : mixColor('#5f9444', '#4d803b', ratio);
      ctx.beginPath(); ctx.arc(lx, ly, r * (0.55 + ratio * 0.45), 0, TAU); ctx.fill();
      ctx.fillStyle = 'rgba(157,199,98,.35)';
      ctx.beginPath(); ctx.arc(lx - 2, ly - 2, r * 0.32, 0, TAU); ctx.fill();
    });
    if (ratio > 0.62) {
      const berries = [[-11, -h * 0.46], [12, -h * 0.6], [2, -h * 0.3], [-3, -h * 0.82]];
      berries.forEach(([bx, by], i) => {
        if (i === 3 && ratio < 0.9) return;
        ctx.fillStyle = mature ? '#d73f32' : '#d7663e';
        ctx.beginPath(); ctx.arc(bx, by, 3.4 + ratio * 1.6, 0, TAU); ctx.fill();
        ctx.fillStyle = 'rgba(255,246,214,.62)';
        ctx.beginPath(); ctx.arc(bx - 1.2, by - 1.2, 1, 0, TAU); ctx.fill();
      });
    }
  }

  function drawCorn(ratio, mature) {
    const h = 18 + ratio * 58;
    ctx.strokeStyle = '#6c9c43';
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(3, -h * 0.5, 0, -h); ctx.stroke();
    ctx.strokeStyle = mature ? '#83ad4b' : '#6f9f46';
    ctx.lineWidth = 2;
    for (let i = 0; i < 4; i++) {
      const side = i % 2 ? 1 : -1;
      const yy = -h * (0.24 + i * 0.16);
      ctx.beginPath();
      ctx.moveTo(0, yy);
      ctx.quadraticCurveTo(side * 14, yy - 6, side * (20 + ratio * 8), yy - 17);
      ctx.stroke();
      ctx.fillStyle = i % 2 ? '#84b456' : '#78a94e';
      ctx.beginPath(); ctx.ellipse(side * (19 + ratio * 7), yy - 15, 8, 2.8, side * 0.5, 0, TAU); ctx.fill();
    }
    if (ratio > 0.55) {
      const cy = -h * 0.56;
      ctx.fillStyle = '#e9c14a';
      ctx.beginPath(); ctx.ellipse(-7, cy, 4.4, 10 + ratio * 2, -0.22, 0, TAU); ctx.fill();
      ctx.strokeStyle = 'rgba(179,136,35,.55)';
      ctx.lineWidth = 0.9;
      for (let i = -2; i <= 2; i++) {
        ctx.beginPath(); ctx.moveTo(-10, cy + i * 4); ctx.lineTo(-4, cy + i * 4); ctx.stroke();
      }
      ctx.fillStyle = '#7cac52';
      ctx.beginPath(); ctx.ellipse(-3, cy - 8, 2.6, 8, 0.4, 0, TAU); ctx.fill();
    }
    if (ratio > 0.8) {
      ctx.fillStyle = '#ecd06b';
      ctx.beginPath(); ctx.ellipse(1, -h, 2.6, 6, 0, 0, TAU); ctx.fill();
    }
  }

  function drawStrawberry(ratio, mature) {
    const spread = 10 + ratio * 8;
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * TAU + 0.3;
      const lx = Math.cos(a) * spread;
      const ly = Math.sin(a) * spread * 0.45 - 5 - ratio * 7;
      ctx.fillStyle = i % 2 ? '#78a94e' : '#699b44';
      ctx.beginPath(); ctx.ellipse(lx, ly, 8, 4.4, a * 0.6, 0, TAU); ctx.fill();
      ctx.strokeStyle = 'rgba(205,232,152,.4)';
      ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(lx - 5, ly); ctx.lineTo(lx + 5, ly); ctx.stroke();
    }
    if (ratio > 0.55) {
      const berries = [[-7, 0], [8, 1], [0, 6]];
      berries.forEach(([bx, by], i) => {
        if (i === 2 && ratio < 0.8) return;
        ctx.fillStyle = mature ? '#d83843' : '#df6b54';
        ctx.beginPath(); ctx.ellipse(bx, by - ratio * 3, 3.8, 4.6, 0, 0, TAU); ctx.fill();
        ctx.fillStyle = '#f4d96a';
        ctx.beginPath(); ctx.arc(bx - 1, by - 4, 1.4, 0, TAU); ctx.fill();
        ctx.fillStyle = 'rgba(255,240,220,.7)';
        [[-1, -1], [1, 2], [2, -2]].forEach(([sx, sy]) => {
          ctx.beginPath(); ctx.arc(bx + sx, by - 3 + sy, 0.55, 0, TAU); ctx.fill();
        });
      });
    } else if (ratio > 0.3) {
      ctx.fillStyle = '#fff4da';
      [[-4, -8], [9, -6], [2, 2]].forEach(([bx, by]) => {
        ctx.beginPath(); ctx.arc(bx, by, 2.4, 0, TAU); ctx.fill();
      });
    }
  }

  function drawPumpkin(ratio, mature) {
    const r = 3 + ratio * 11;
    ctx.strokeStyle = '#5c8c3e';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-15, 3);
    ctx.quadraticCurveTo(-6, -8, 0, -2);
    ctx.quadraticCurveTo(9, 4, 17, -3);
    ctx.stroke();
    ctx.fillStyle = '#79a94e';
    [[-12, -4, 7], [12, -7, 6], [3, 6, 5]].forEach(([lx, ly, lr]) => {
      ctx.beginPath(); ctx.ellipse(lx, ly, lr, lr * 0.62, 0.4, 0, TAU); ctx.fill();
    });
    if (ratio > 0.48) {
      const py = 2;
      ctx.fillStyle = mature ? '#e4832c' : '#dc9a45';
      ctx.beginPath(); ctx.ellipse(0, py, r, r * 0.72, 0, 0, TAU); ctx.fill();
      ctx.strokeStyle = 'rgba(160,82,23,.45)';
      ctx.lineWidth = 1.1;
      for (let i = -2; i <= 2; i++) {
        ctx.beginPath();
        ctx.ellipse(0, py, Math.max(1, r - Math.abs(i) * 2.4), r * 0.66, 0, 0, TAU);
        ctx.stroke();
      }
      ctx.fillStyle = '#6c8f3e';
      ctx.beginPath();
      ctx.ellipse(0, py - r * 0.68, 2.4, 4.2, 0.1, 0, TAU);
      ctx.fill();
    }
  }

  // ─────────────────────────────────────────────────────────────
  // Rendering: buildings, trees & farmer
  // ─────────────────────────────────────────────────────────────
  function sceneObjects(t, s) {
    const objects = [];
    const add = (y, draw) => objects.push({ y, draw });

    const silo = sprite('silo', 80, 192, 40, 176, () => drawSilo(0, 0));
    const barn = sprite('barn', 230, 222, 115, 212, () => drawBarn(0, 0, 0));
    const house = sprite('house', 212, 188, 106, 168, () => drawHouse(0, 0, 0));
    const well = sprite('well', 100, 102, 50, 90, () => drawWell(0, 0));
    const scarecrow = sprite('scarecrow', 72, 114, 36, 104, () => drawScarecrow(0, 0, 0));
    const coop = sprite('coop', 132, 162, 66, 100, () => drawCoop(0, 0, 0));
    const sign = sprite('sign', 100, 78, 50, 70, () => drawSign(0, 0));

    add(-304, () => blit(silo, -186, -304));
    add(-230, () => blit(barn, -322, -230));
    add(-268, () => blit(house, 298, -268));

    const hay1 = sprite('hay-09', 60 * 0.9, 44 * 0.9, 30 * 0.9, 36 * 0.9, () => drawHay(0, 0, 0.9));
    const hay2 = sprite('hay-07', 60 * 0.72, 44 * 0.72, 30 * 0.72, 36 * 0.72, () => drawHay(0, 0, 0.72));
    add(-184, () => blit(hay1, -448, -184));
    add(-158, () => blit(hay2, -422, -158));

    const trees = [
      [-472, -142, 0.98, false], [-476, 42, 1.06, false], [-452, 238, 0.92, true],
      [-312, 424, 1.02, true], [432, -176, 0.94, false], [476, 12, 1.04, true],
      [454, 202, 0.9, false], [318, 436, 1.06, true], [-92, -384, 0.88, false],
      [164, -394, 0.78, false], [540, 338, 1.1, false], [-552, 362, 1.0, true],
    ];
    trees.forEach(([x, y, sc, fruit], i) => {
      const w = 112 * sc;
      const h = 146 * sc;
      const sp = sprite(`tree-${i}`, w, h, w / 2, h - 8, () => drawTree(0, 0, sc, fruit, 0, i));
      add(y, () => blit(sp, x, y));
    });

    add(58, () => blit(well, -300, 58));
    add(-38, () => blit(scarecrow, 292, -38));
    add(252, () => blit(coop, 334, 252));
    add(318, () => blit(sign, 122, 318));
    return objects;
  }

  function drawSilo(x, y) {
    ctx.save();
    ctx.translate(x, y);
    shadowEllipse(ctx, 4, 4, 48, 12, 0.16);
    const g = ctx.createLinearGradient(-30, 0, 30, 0);
    g.addColorStop(0, '#aeb8b8');
    g.addColorStop(0.45, '#e3e8e2');
    g.addColorStop(1, '#9ba6a4');
    ctx.fillStyle = g;
    rr(ctx, -30, -138, 60, 138, 6);
    ctx.fill();
    ctx.strokeStyle = '#7d8a87';
    ctx.lineWidth = 2;
    for (let i = 0; i < 4; i++) {
      const yy = -118 + i * 34;
      ctx.beginPath(); ctx.moveTo(-30, yy); ctx.lineTo(30, yy); ctx.stroke();
    }
    ctx.fillStyle = '#93a09e';
    ctx.beginPath();
    ctx.ellipse(0, -138, 30, 13, 0, Math.PI, TAU);
    ctx.fill();
    ctx.fillStyle = '#7e8c88';
    ctx.beginPath(); ctx.ellipse(0, -138, 30, 10, 0, 0, Math.PI); ctx.fill();
    ctx.fillStyle = '#d6dbd2';
    ctx.beginPath(); ctx.arc(0, -152, 5, 0, TAU); ctx.fill();
    ctx.restore();
  }

  function drawBarn(x, y, t) {
    ctx.save();
    ctx.translate(x, y);
    shadowEllipse(ctx, 4, 4, 108, 20, 0.22);
    // Body
    const wall = ctx.createLinearGradient(0, -112, 0, 0);
    wall.addColorStop(0, '#c24f3b');
    wall.addColorStop(1, '#9b3a2c');
    ctx.fillStyle = wall;
    rr(ctx, -90, -112, 180, 112, 4);
    ctx.fill();
    ctx.strokeStyle = '#6f2f26';
    ctx.lineWidth = 2;
    ctx.stroke();
    // Vertical board seams
    ctx.strokeStyle = 'rgba(100,35,27,.25)';
    ctx.lineWidth = 1.2;
    for (let i = -70; i < 90; i += 18) {
      ctx.beginPath(); ctx.moveTo(i, -110); ctx.lineTo(i, -2); ctx.stroke();
    }
    // Roof
    ctx.fillStyle = '#663a31';
    ctx.beginPath();
    ctx.moveTo(-104, -110);
    ctx.lineTo(-64, -160);
    ctx.lineTo(-20, -181);
    ctx.lineTo(0, -186);
    ctx.lineTo(20, -181);
    ctx.lineTo(64, -160);
    ctx.lineTo(104, -110);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#4b2a24';
    ctx.lineWidth = 2.4;
    ctx.stroke();
    ctx.strokeStyle = 'rgba(246,232,201,.5)';
    ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(-64, -160); ctx.lineTo(64, -160); ctx.stroke();
    // Trims
    ctx.strokeStyle = '#f2e1bd';
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(-90, -110); ctx.lineTo(90, -110); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-90, -108); ctx.lineTo(-90, -2); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(90, -108); ctx.lineTo(90, -2); ctx.stroke();
    // Hayloft
    ctx.fillStyle = '#59352a';
    rr(ctx, -27, -152, 54, 38, 3);
    ctx.fill();
    ctx.fillStyle = '#d8b05d';
    ctx.beginPath(); ctx.moveTo(-22, -118); ctx.lineTo(22, -118); ctx.lineTo(15, -140); ctx.lineTo(-15, -140); ctx.closePath(); ctx.fill();
    // Doors
    ctx.fillStyle = '#5d3a2a';
    rr(ctx, -36, -78, 72, 76, 3);
    ctx.fill();
    ctx.strokeStyle = '#3e251c';
    ctx.lineWidth = 2;
    rr(ctx, -36, -78, 72, 76, 3);
    ctx.stroke();
    ctx.strokeStyle = '#f4e6c3';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(-33, -75); ctx.lineTo(33, -5);
    ctx.moveTo(33, -75); ctx.lineTo(-33, -5);
    ctx.stroke();
    ctx.strokeStyle = '#3e251c';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(0, -76); ctx.lineTo(0, -3); ctx.stroke();
    // Little window
    ctx.fillStyle = '#f6d16c';
    rr(ctx, -66, -82, 20, 18, 2);
    ctx.fill();
    ctx.strokeStyle = '#f2e1bd';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    // Weather vane
    ctx.strokeStyle = '#4b3c2b';
    ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(0, -186); ctx.lineTo(0, -202); ctx.stroke();
    ctx.fillStyle = '#4b3c2b';
    ctx.beginPath();
    ctx.moveTo(0, -202); ctx.lineTo(13, -198); ctx.lineTo(0, -194); ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function drawHouse(x, y, t) {
    ctx.save();
    ctx.translate(x, y);
    shadowEllipse(ctx, 4, 4, 96, 18, 0.18);
    // Body
    const wall = ctx.createLinearGradient(0, -84, 0, 0);
    wall.addColorStop(0, '#f6e9c9');
    wall.addColorStop(1, '#e4d0a6');
    ctx.fillStyle = wall;
    rr(ctx, -82, -84, 164, 84, 4);
    ctx.fill();
    ctx.strokeStyle = '#bfa578';
    ctx.lineWidth = 2;
    ctx.stroke();
    // Roof
    ctx.fillStyle = '#5f7f4b';
    ctx.beginPath();
    ctx.moveTo(-98, -82);
    ctx.lineTo(0, -158);
    ctx.lineTo(98, -82);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#3f5d35';
    ctx.lineWidth = 2.4;
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,.22)';
    ctx.lineWidth = 1.2;
    for (let i = 0; i < 4; i++) {
      ctx.beginPath();
      ctx.moveTo(-22 - i * 16, -100 - i * 10);
      ctx.lineTo(22 + i * 16, -100 - i * 10);
      ctx.stroke();
    }
    // Chimney
    ctx.fillStyle = '#9a7357';
    ctx.fillRect(44, -145, 16, 48);
    ctx.fillStyle = '#7d5a43';
    ctx.fillRect(41, -148, 22, 8);
    // Door
    ctx.fillStyle = '#8b5e38';
    rr(ctx, -18, -56, 36, 56, 3);
    ctx.fill();
    ctx.strokeStyle = '#6c4528';
    ctx.lineWidth = 1.6;
    ctx.stroke();
    ctx.fillStyle = '#f0c96b';
    ctx.beginPath(); ctx.arc(8, -28, 2, 0, TAU); ctx.fill();
    // Windows
    [[-56, -58], [38, -58]].forEach(([wx, wy]) => {
      ctx.fillStyle = '#ffdf8d';
      rr(ctx, wx, wy, 24, 22, 3);
      ctx.fill();
      ctx.strokeStyle = '#a58251';
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.strokeStyle = '#a58251';
      ctx.beginPath();
      ctx.moveTo(wx + 12, wy);
      ctx.lineTo(wx + 12, wy + 22);
      ctx.moveTo(wx, wy + 11);
      ctx.lineTo(wx + 24, wy + 11);
      ctx.stroke();
      // Flower box
      ctx.fillStyle = '#7a4a2c';
      ctx.fillRect(wx - 3, wy + 23, 30, 5);
      ctx.fillStyle = '#e17b83';
      for (let i = 0; i < 4; i++) {
        ctx.beginPath(); ctx.arc(wx + 2 + i * 6, wy + 21, 2.4, 0, TAU); ctx.fill();
      }
    });
    // Porch
    ctx.fillStyle = '#c0a274';
    ctx.fillRect(-24, -2, 48, 7);
    ctx.strokeStyle = '#8f744e';
    ctx.lineWidth = 1.4;
    ctx.strokeRect(-24, -2, 48, 7);
    // Chimney smoke
    ctx.save();
    ctx.globalAlpha = 0.22;
    for (let i = 0; i < 3; i++) {
      const yy = -168 - i * 16 - ((t * 8 + i * 8) % 16);
      ctx.fillStyle = '#f1eee4';
      ctx.beginPath(); ctx.arc(52 + Math.sin(t * 0.7 + i) * 5, yy, 5 + i * 1.4, 0, TAU); ctx.fill();
    }
    ctx.restore();
    ctx.restore();
  }

  function drawTree(x, y, scale, fruit, t, seed) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);
    const sway = Math.sin(t * 0.7 + seed) * 1.6;
    shadowEllipse(ctx, 5, 4, 44, 12, 0.18);
    // Trunk
    ctx.fillStyle = '#79502f';
    ctx.beginPath();
    ctx.moveTo(-7, 0);
    ctx.quadraticCurveTo(-4, -34, -6 + sway * 0.3, -57);
    ctx.lineTo(6 + sway * 0.3, -57);
    ctx.quadraticCurveTo(4, -34, 7, 0);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#5d3c22';
    ctx.lineWidth = 1.2;
    ctx.stroke();
    // Canopy
    const canopy = [
      [-28, -68, 24], [27, -70, 23], [0, -88, 29], [-18, -92, 19],
      [20, -94, 20], [0, -68, 25], [-30, -84, 16], [31, -84, 15],
    ];
    canopy.forEach(([cx, cy, r], i) => {
      const greens = ['#4f8039', '#5e9145', '#6ca04f', '#467434'];
      ctx.fillStyle = greens[i % greens.length];
      ctx.beginPath();
      ctx.arc(cx + sway * (1 - i * 0.08), cy, r, 0, TAU);
      ctx.fill();
    });
    // Highlights
    ctx.save();
    ctx.globalAlpha = 0.3;
    ctx.fillStyle = '#a9cf72';
    ctx.beginPath(); ctx.arc(-10 + sway, -96, 13, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.arc(15 + sway, -86, 8, 0, TAU); ctx.fill();
    ctx.restore();
    if (fruit) {
      ctx.fillStyle = '#d95b3e';
      const dots = [[-24, -74], [17, -82], [30, -62], [-9, -98], [3, -62], [-31, -58], [24, -98]];
      dots.forEach(([fx, fy]) => {
        ctx.beginPath(); ctx.arc(fx + sway, fy, 3.1, 0, TAU); ctx.fill();
        ctx.fillStyle = 'rgba(255,221,159,.55)';
        ctx.beginPath(); ctx.arc(fx - 1 + sway, fy - 1, 0.9, 0, TAU); ctx.fill();
        ctx.fillStyle = '#d95b3e';
      });
    }
    ctx.restore();
  }

  function drawHay(x, y, scale) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);
    shadowEllipse(ctx, 4, 5, 27, 7, 0.16);
    ctx.fillStyle = '#cdab57';
    rr(ctx, -25, -28, 50, 29, 3);
    ctx.fill();
    ctx.strokeStyle = '#a5843b';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.strokeStyle = 'rgba(250,231,163,.5)';
    ctx.lineWidth = 1;
    for (let i = -18; i < 20; i += 6) {
      ctx.beginPath(); ctx.moveTo(i, -26); ctx.lineTo(i + 3, -2); ctx.stroke();
    }
    ctx.strokeStyle = '#7f5d2c';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(-15, -28); ctx.lineTo(-15, 0); ctx.moveTo(15, -28); ctx.lineTo(15, 0); ctx.stroke();
    ctx.restore();
  }

  function drawWell(x, y) {
    ctx.save();
    ctx.translate(x, y);
    shadowEllipse(ctx, 3, 4, 44, 10, 0.16);
    ctx.fillStyle = '#9b9b86';
    ctx.beginPath(); ctx.ellipse(0, 0, 40, 14, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = '#b8b7a0';
    ctx.beginPath(); ctx.ellipse(0, -4, 38, 13, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = '#7e8a90';
    ctx.beginPath(); ctx.ellipse(0, -4, 28, 8, 0, 0, TAU); ctx.fill();
    // Posts & roof
    ctx.fillStyle = '#7b5834';
    ctx.fillRect(-31, -56, 6, 54);
    ctx.fillRect(25, -56, 6, 54);
    ctx.fillStyle = '#916943';
    ctx.beginPath();
    ctx.moveTo(-42, -58); ctx.lineTo(0, -82); ctx.lineTo(42, -58);
    ctx.lineTo(34, -50); ctx.lineTo(0, -69); ctx.lineTo(-34, -50);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#5e4127';
    ctx.lineWidth = 1.4;
    ctx.stroke();
    ctx.strokeStyle = '#d3b57e';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(-26, -54); ctx.lineTo(26, -54); ctx.stroke();
    ctx.fillStyle = '#8a6a45';
    ctx.fillRect(-7, -52, 14, 13);
    ctx.strokeStyle = '#5e4127';
    ctx.strokeRect(-7, -52, 14, 13);
    ctx.restore();
  }

  function drawScarecrow(x, y, t) {
    ctx.save();
    ctx.translate(x, y);
    const sway = Math.sin(t * 1.1) * 1.2;
    shadowEllipse(ctx, 4, 3, 27, 7, 0.18);
    ctx.strokeStyle = '#72512f';
    ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(sway * 0.3, -62); ctx.stroke();
    ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(-25, -47); ctx.lineTo(25, -47); ctx.stroke();
    // Shirt
    ctx.fillStyle = '#b5523f';
    ctx.beginPath();
    ctx.moveTo(-16 + sway * 0.4, -60);
    ctx.lineTo(16 + sway * 0.4, -60);
    ctx.lineTo(22, -30);
    ctx.lineTo(-22, -30);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#7f3528';
    ctx.lineWidth = 1.4;
    ctx.stroke();
    ctx.fillStyle = '#e5c76d';
    ctx.beginPath(); ctx.arc(-23, -47, 3, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.arc(23, -47, 3, 0, TAU); ctx.fill();
    // Head
    ctx.fillStyle = '#e8cf9a';
    ctx.beginPath(); ctx.arc(sway * 0.5, -72, 13, 0, TAU); ctx.fill();
    ctx.fillStyle = '#43372a';
    ctx.beginPath(); ctx.arc(-4 + sway * 0.5, -74, 1.6, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.arc(5 + sway * 0.5, -74, 1.6, 0, TAU); ctx.fill();
    ctx.strokeStyle = '#43372a';
    ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.arc(sway * 0.5, -68, 5, 0.2, Math.PI - 0.2); ctx.stroke();
    // Hat
    ctx.fillStyle = '#c9a45a';
    ctx.beginPath(); ctx.ellipse(sway * 0.5, -83, 22, 5, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = '#b78f46';
    rr(ctx, -11 + sway * 0.5, -96, 22, 14, 3);
    ctx.fill();
    ctx.restore();
  }

  function drawCoop(x, y, t) {
    ctx.save();
    ctx.translate(x, y);
    shadowEllipse(ctx, 4, 4, 66, 14, 0.17);
    ctx.fillStyle = '#e8d8b4';
    rr(ctx, -48, -46, 96, 47, 4);
    ctx.fill();
    ctx.strokeStyle = '#b69767';
    ctx.lineWidth = 1.8;
    ctx.stroke();
    ctx.fillStyle = '#a84f3b';
    ctx.beginPath();
    ctx.moveTo(-58, -44); ctx.lineTo(0, -88); ctx.lineTo(58, -44); ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#7d3325';
    ctx.stroke();
    ctx.fillStyle = '#6b4a30';
    rr(ctx, -13, -31, 26, 31, 2);
    ctx.fill();
    ctx.fillStyle = '#8a5d3a';
    ctx.fillRect(-20, -2, 40, 3);
    // Chickens
    const chicks = [[-34, 33, 0.9], [48, 19, 0.8], [19, 48, 1.0]];
    chicks.forEach(([cx, cy, sc], i) => {
      const peck = Math.sin(t * 3 + i * 2) * 2;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.scale(sc, sc);
      ctx.fillStyle = 'rgba(60,54,30,.16)';
      ctx.beginPath(); ctx.ellipse(1, 4, 12, 4, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = '#f7f2e3';
      ctx.beginPath(); ctx.ellipse(0, -2, 9, 7, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = '#fffaf0';
      ctx.beginPath(); ctx.arc(7, -8 + peck * 0.3, 5, 0, TAU); ctx.fill();
      ctx.fillStyle = '#d24b3a';
      ctx.beginPath(); ctx.arc(7, -13 + peck * 0.3, 2.1, 0, TAU); ctx.fill();
      ctx.fillStyle = '#e5a33e';
      ctx.beginPath();
      ctx.moveTo(12, -8 + peck * 0.3); ctx.lineTo(16, -6 + peck * 0.3); ctx.lineTo(12, -4 + peck * 0.3);
      ctx.fill();
      ctx.fillStyle = '#4b3a28';
      ctx.beginPath(); ctx.arc(9, -9 + peck * 0.3, 0.9, 0, TAU); ctx.fill();
      ctx.strokeStyle = '#caa14e';
      ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.moveTo(-2, 4); ctx.lineTo(-2, 8); ctx.moveTo(3, 4); ctx.lineTo(3, 8); ctx.stroke();
      ctx.restore();
    });
    ctx.restore();
  }

  function drawSign(x, y) {
    ctx.save();
    ctx.translate(x, y);
    shadowEllipse(ctx, 3, 3, 38, 7, 0.15);
    ctx.fillStyle = '#7b5632';
    ctx.fillRect(-34, -50, 5, 52);
    ctx.fillRect(29, -50, 5, 52);
    ctx.fillStyle = '#b8874e';
    rr(ctx, -45, -62, 90, 30, 4);
    ctx.fill();
    ctx.strokeStyle = '#7a532c';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = '#fff2cf';
    ctx.font = '800 9px "Trebuchet MS", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('HARVEST', 0, -53);
    ctx.fillStyle = '#ffe3a1';
    ctx.font = 'italic 700 8px Georgia, serif';
    ctx.fillText('valley', 0, -44);
    ctx.restore();
  }

  function drawPlayer(t) {
    const x = player.x;
    const y = player.y;
    const moving = player.moving;
    const step = Math.sin(player.walk * 2);
    const bob = moving ? Math.abs(Math.sin(player.walk)) * 2.2 : Math.sin(t * 1.8) * 0.8;
    const active = activeState();
    const tool = active ? active.tool : 'hoe';

    ctx.save();
    ctx.translate(x, y - bob);
    shadowEllipse(ctx, 0, bob + 2, 19, 7, 0.22);
    ctx.scale(player.facing, 1);

    // Legs
    const legSwing = moving ? step * 4.5 : 0;
    ctx.fillStyle = '#42506a';
    rr(ctx, -10, -22 + Math.max(0, legSwing), 8, 20, 3);
    ctx.fill();
    rr(ctx, 2, -22 + Math.max(0, -legSwing), 8, 20, 3);
    ctx.fill();
    ctx.fillStyle = '#6d4a2e';
    rr(ctx, -11, -4 + Math.max(0, legSwing), 10, 5, 2);
    ctx.fill();
    rr(ctx, 1, -4 + Math.max(0, -legSwing), 10, 5, 2);
    ctx.fill();

    // Torso / overalls
    const body = ctx.createLinearGradient(0, -52, 0, -18);
    body.addColorStop(0, '#567fa7');
    body.addColorStop(1, '#3f6389');
    ctx.fillStyle = body;
    rr(ctx, -13, -47, 26, 29, 7);
    ctx.fill();
    // Shirt collar & sleeves
    ctx.fillStyle = '#e8d8b0';
    rr(ctx, -13, -49, 26, 9, 5);
    ctx.fill();
    ctx.fillStyle = '#4f779c';
    rr(ctx, -17, -46, 7, 18, 3);
    ctx.fill();
    rr(ctx, 10, -46, 7, 18, 3);
    ctx.fill();
    // Overall bib
    ctx.fillStyle = '#547fa8';
    rr(ctx, -8, -42, 16, 19, 3);
    ctx.fill();
    ctx.strokeStyle = '#d7c28e';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(-7, -42); ctx.lineTo(-9, -47);
    ctx.moveTo(7, -42); ctx.lineTo(9, -47);
    ctx.stroke();
    ctx.fillStyle = '#e9cb75';
    ctx.beginPath(); ctx.arc(-3, -36, 1.1, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.arc(3, -36, 1.1, 0, TAU); ctx.fill();

    // Head
    ctx.fillStyle = '#efb98a';
    ctx.beginPath(); ctx.arc(0, -59, 11.5, 0, TAU); ctx.fill();
    // Hair sides
    ctx.fillStyle = '#8b5b34';
    ctx.beginPath(); ctx.arc(-8, -58, 4.5, 1.2, 4.2); ctx.fill();
    ctx.beginPath(); ctx.arc(8, -58, 4.5, -1, 2.2); ctx.fill();
    // Face
    ctx.fillStyle = '#46301f';
    ctx.beginPath(); ctx.arc(3.8, -61, 1.15, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.arc(8.4, -61, 1.15, 0, TAU); ctx.fill();
    ctx.strokeStyle = '#b36b4a';
    ctx.lineWidth = 1.1;
    ctx.beginPath(); ctx.arc(6, -56, 3.4, 0.25, Math.PI - 0.3); ctx.stroke();
    ctx.fillStyle = 'rgba(217,112,93,.4)';
    ctx.beginPath(); ctx.arc(10, -57, 2, 0, TAU); ctx.fill();
    // Straw hat
    ctx.fillStyle = '#d8ad55';
    ctx.beginPath(); ctx.ellipse(0, -68, 20, 5.5, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = '#e8c574';
    ctx.beginPath(); ctx.ellipse(0, -73, 12, 8, 0, Math.PI, TAU); ctx.fill();
    ctx.strokeStyle = '#b9873b';
    ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.ellipse(0, -69, 12, 3.4, 0, 0, TAU); ctx.stroke();
    ctx.fillStyle = '#7fa65b';
    ctx.beginPath(); ctx.arc(0, -76, 2.2, 0, TAU); ctx.fill();

    // Held tool
    drawHeldTool(tool);

    ctx.restore();
  }

  function drawHeldTool(tool) {
    ctx.save();
    ctx.translate(14, -38);
    ctx.rotate(-0.18);
    if (tool === 'hoe') {
      ctx.strokeStyle = '#9a693c';
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, 26); ctx.stroke();
      ctx.fillStyle = '#9aa6ad';
      ctx.beginPath();
      ctx.moveTo(-1, 26); ctx.lineTo(9, 29); ctx.lineTo(8, 34); ctx.lineTo(-3, 30);
      ctx.closePath(); ctx.fill();
    } else if (tool === 'water') {
      ctx.fillStyle = '#6f9fb4';
      rr(ctx, -5, 2, 14, 12, 3); ctx.fill();
      ctx.strokeStyle = '#557f92';
      ctx.lineWidth = 1.3;
      rr(ctx, -5, 2, 14, 12, 3); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-4, 5); ctx.lineTo(-10, 0); ctx.stroke();
      ctx.fillStyle = '#91bccb';
      ctx.beginPath(); ctx.ellipse(6, 2, 3, 1.5, 0, 0, TAU); ctx.fill();
    } else if (tool === 'harvest') {
      ctx.fillStyle = '#c08a4d';
      ctx.beginPath();
      ctx.moveTo(-7, 4); ctx.lineTo(9, 4); ctx.lineTo(6, 15); ctx.lineTo(-4, 15); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#8a5d2e';
      ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.arc(1, 2, 7, Math.PI + 0.15, TAU - 0.2); ctx.stroke();
    } else {
      ctx.fillStyle = '#e0c48d';
      rr(ctx, -4, 3, 11, 12, 3); ctx.fill();
      ctx.fillStyle = '#78a354';
      ctx.beginPath(); ctx.arc(2, 1, 3.2, 0, TAU); ctx.fill();
    }
    ctx.restore();
  }

  function drawAmbientBugs(t) {
    // Pollen motes
    ctx.save();
    pollen.forEach((p, i) => {
      const x = p.x + Math.sin(t * 0.25 + p.phase) * 34;
      const y = p.y + Math.cos(t * 0.18 + p.phase) * 18 - ((t * p.speed) % 46);
      ctx.globalAlpha = 0.35 + Math.sin(t * 1.4 + i) * 0.18;
      ctx.fillStyle = '#fff3bd';
      ctx.beginPath(); ctx.arc(x, y, p.size, 0, TAU); ctx.fill();
    });
    ctx.restore();

    // Butterflies
    if (!activeState() || activeState().weather === 'sunny' || activeState().weather === 'cloudy') {
      ctx.save();
      const positions = [[-120, 80], [160, 150], [40, -120]];
      positions.forEach(([x, y], i) => {
        const bx = x + Math.sin(t * 0.5 + i * 2.1) * 34;
        const by = y + Math.cos(t * 0.7 + i * 1.4) * 18;
        const flap = Math.abs(Math.sin(t * 9 + i));
        ctx.save();
        ctx.translate(bx, by);
        ctx.globalAlpha = 0.85;
        ctx.fillStyle = i === 1 ? '#f0c659' : '#f3e7c6';
        ctx.beginPath(); ctx.ellipse(-4, 0, 5, 4 * flap + 1, -0.4, 0, TAU); ctx.fill();
        ctx.beginPath(); ctx.ellipse(4, 0, 5, 4 * flap + 1, 0.4, 0, TAU); ctx.fill();
        ctx.fillStyle = '#6b5a3c';
        ctx.beginPath(); ctx.ellipse(0, 0, 1.2, 3.2, 0, 0, TAU); ctx.fill();
        ctx.restore();
      });
      ctx.restore();
    }
  }

  // ─────────────────────────────────────────────────────────────
  // Rendering: weather & screen
  // ─────────────────────────────────────────────────────────────
  function screenOverlay(w, h, weather) {
    const key = `overlay-${weather}-${w}-${h}`;
    const cached = overlayCache.get(key);
    if (cached) return cached;
    const c = document.createElement('canvas');
    c.width = Math.max(1, w);
    c.height = Math.max(1, h);
    const g = c.getContext('2d');

    if (weather === 'sunny') {
      const grad = g.createRadialGradient(w * 0.06, -h * 0.08, 20, w * 0.06, -h * 0.08, Math.max(w, h) * 0.85);
      grad.addColorStop(0, 'rgba(255,240,171,.22)');
      grad.addColorStop(0.5, 'rgba(255,240,171,.04)');
      grad.addColorStop(1, 'rgba(255,240,171,0)');
      g.fillStyle = grad;
      g.fillRect(0, 0, w, h);
    } else if (weather === 'cloudy') {
      g.fillStyle = 'rgba(104,127,133,.08)';
      g.fillRect(0, 0, w, h);
    } else if (weather === 'rain') {
      g.fillStyle = 'rgba(57,91,116,.14)';
      g.fillRect(0, 0, w, h);
    } else if (weather === 'storm') {
      g.fillStyle = 'rgba(43,63,84,.23)';
      g.fillRect(0, 0, w, h);
    }

    // Soft vignette for focus.
    const v = g.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.25, w / 2, h / 2, Math.max(w, h) * 0.75);
    v.addColorStop(0, 'rgba(28,43,22,0)');
    v.addColorStop(1, 'rgba(28,43,22,.2)');
    g.fillStyle = v;
    g.fillRect(0, 0, w, h);

    if (overlayCache.size > 6) overlayCache.clear();
    overlayCache.set(key, c);
    return c;
  }

  function drawScreenEffects(t, w, h) {
    const s = activeState();
    const weather = (s && s.weather) || 'sunny';

    ctx.drawImage(screenOverlay(w, h, weather), 0, 0, w, h);

    if (weather === 'rain' || weather === 'storm') {
      const intensity = weather === 'storm' ? 1.5 : 1;
      ctx.save();
      ctx.lineCap = 'round';
      rainDrops.forEach((d) => {
        const y = ((d.y + t * d.speed * 0.38) % 1) * (h + 60) - 30;
        const x = d.x * (w + 40) - 20;
        ctx.globalAlpha = d.alpha * intensity;
        ctx.strokeStyle = weather === 'storm' ? '#d8edf5' : '#e2f3f8';
        ctx.lineWidth = weather === 'storm' ? 1.7 : 1.2;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x - 3.5, y + d.len * intensity);
        ctx.stroke();
      });
      ctx.restore();
    }
  }

  function updatePlotTooltip() {
    const p = pendingPlot || hoverPlot;
    if (!p || !running || !state || modalOpen || sleeping || titleVisible || state.lost) {
      tooltip.style.display = 'none';
      return;
    }
    const scr = worldToScreen(p.x, p.y - TILE * 0.58);
    const maxX = window.innerWidth - 70;
    if (scr.x < 40 || scr.x > maxX || scr.y < 30 || scr.y > window.innerHeight - 130) {
      tooltip.style.display = 'none';
      return;
    }
    let html = '';
    if (p.crop) {
      const c = CROPS[p.crop];
      const mature = p.growth >= c.days;
      const water = p.moisture > 0 ? 'watered' : 'thirsty';
      html = `${c.emoji} <b>${c.name}</b> · ${mature ? 'ready!' : `growing ${p.growth}/${c.days}`} · ${water}`;
    } else if (p.tilled) {
      html = `🌱 <b>Tilled bed</b> · plant or water`;
    } else {
      html = `🪏 <b>Grass</b> · till with the hoe`;
    }
    if (tooltip.innerHTML !== html) tooltip.innerHTML = html;
    tooltip.style.display = 'block';
    tooltip.style.left = `${scr.x}px`;
    tooltip.style.top = `${scr.y}px`;
  }

  init();
  if (DEBUG) {
    window.__hv = {
      get state() { return state; },
      get player() { return player; },
      get cam() { return cam; },
      screenToWorld,
      plotAt,
      handleTap,
    };
  }
})();
