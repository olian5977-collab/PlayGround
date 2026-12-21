/* Neon Dodge — gameplay, input, particles and canvas rendering */
(() => {
  'use strict';

  // -------------------------------------------------------------------------
  // DOM + helpers
  // -------------------------------------------------------------------------
  const $ = (id) => document.getElementById(id);
  const gameEl = $('game');
  const canvas = $('game-canvas');
  const ctx = canvas.getContext('2d', { alpha: false });
  const bgLayer = document.createElement('canvas');

  const ui = {
    startScreen: $('start-screen'),
    overScreen: $('over-screen'),
    startBest: $('start-best'),
    playBtn: $('play-btn'),
    retryBtn: $('retry-btn'),
    soundBtn: $('sound-btn'),
    scoreWrap: $('hud-score'),
    scoreValue: $('score-value'),
    hudBestWrap: $('hud-best'),
    hudBestValue: $('hud-best-value'),
    hudBestLabel: document.querySelector('.hud__best-label'),
    playHint: $('play-hint'),
    finalScore: $('final-score'),
    overBest: $('over-best'),
    overStats: $('over-stats'),
    newBest: $('new-best'),
  };

  const TAU = Math.PI * 2;
  const MONO = 'ui-monospace, "SFMono-Regular", "Cascadia Mono", "Liberation Mono", Menlo, Consolas, monospace';
  const REDUCED_MOTION = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  const STORE_BEST = 'neon-dodge-best';
  const STORE_MUTED = 'neon-dodge-muted';

  const clamp = (v, min, max) => (v < min ? min : v > max ? max : v);
  const lerp = (a, b, t) => a + (b - a) * t;
  const rand = (min, max) => min + Math.random() * (max - min);
  const pick = (arr) => arr[(Math.random() * arr.length) | 0];
  const expEase = (dt, speed) => 1 - Math.exp(-speed * dt);

  function readItem(key, fallback) {
    try {
      const value = window.localStorage.getItem(key);
      return value === null ? fallback : value;
    } catch (_) {
      return fallback;
    }
  }
  function writeItem(key, value) {
    try { window.localStorage.setItem(key, String(value)); } catch (_) { /* private mode */ }
  }

  let best = Math.max(0, Math.floor(Number(readItem(STORE_BEST, '0')) || 0));
  let muted = readItem(STORE_MUTED, '0') === '1';
  const audio = new window.NeonAudio(muted);

  // -------------------------------------------------------------------------
  // World state
  // -------------------------------------------------------------------------
  let W = 0;
  let H = 0;
  let dpr = 1;
  let state = 'menu'; // menu | playing | over
  let time = 0;
  let score = 0;
  let orbCount = 0;
  let secondsAwarded = 0;
  let bestAtRunStart = best;
  let shipAlive = true;
  let visualT = 0;
  let bgScroll = 0;
  let bgVelocity = 18;
  let shake = 0;
  let pointerId = null;
  let pointerX = 0;
  let keyLeft = false;
  let keyRight = false;
  let shardWarning = null;
  let nextBlockAt = 0;
  let nextShardAt = 0;
  let nextOrbAt = 0;
  let gateCooldownUntil = 0;
  let lastLane = -1;
  let trailAcc = 0;
  let hintTimer = 0;
  let goldTimer = 0;
  let startLeaveTimer = 0;
  let lastFrameTs = 0;
  let fpsEstimate = 60;
  let fpsFrames = 0;
  let fpsAccum = 0;

  const ship = { x: 0, y: 0, targetX: 0, halfW: 17, height: 35, bank: 0, vx: 0 };
  const obstacles = [];
  const orbs = [];
  const particles = [];
  const rings = [];
  const popups = [];

  const stars = Array.from({ length: 44 }, () => ({
    x: Math.random(),
    y: Math.random(),
    r: rand(0.55, 1.6),
    a: rand(0.14, 0.5),
    speed: rand(0.45, 1.5),
    phase: rand(0, TAU),
  }));

  const RGB = {
    red: ['255, 59, 92', '255, 84, 116', '255, 140, 160', '255, 196, 208'],
    blue: ['86, 214, 255', '50, 150, 255', '185, 244, 255', '255, 255, 255'],
    gold: ['255, 210, 100', '255, 236, 175', '255, 171, 48', '255, 255, 255'],
    crash: ['105, 222, 255', '62, 165, 255', '255, 86, 114', '255, 224, 230', '255, 255, 255'],
  };

  // -------------------------------------------------------------------------
  // Sizing
  // -------------------------------------------------------------------------
  function shipMinX() { return ship.halfW + 10; }
  function shipMaxX() { return W - ship.halfW - 10; }
  function shipY() { return H - clamp(H * 0.13, 78, 108); }
  function laneCount() { return W < 360 ? 4 : 5; }

  function updateShipMetrics() {
    ship.halfW = clamp(W * 0.044, 15, 20);
    ship.height = ship.halfW * 2.04;
    ship.y = shipY();
  }

  function setShipTarget(x) {
    ship.targetX = clamp(x, shipMinX(), shipMaxX());
  }

  function resizeCanvas() {
    const rect = gameEl.getBoundingClientRect();
    const newW = Math.max(1, rect.width);
    const newH = Math.max(1, rect.height);
    const newDpr = Math.min(window.devicePixelRatio || 1, 2);
    const bw = Math.round(newW * newDpr);
    const bh = Math.round(newH * newDpr);
    if (newW === W && newH === H && newDpr === dpr && canvas.width === bw && canvas.height === bh) return;

    const oldW = W;
    const oldH = H;
    W = newW;
    H = newH;
    dpr = newDpr;
    canvas.width = bw;
    canvas.height = bh;
    updateShipMetrics();

    if (oldW > 0 && oldH > 0) {
      const sx = W / oldW;
      const sy = H / oldH;
      ship.x = clamp(ship.x * sx, 0, W);
      ship.targetX = clamp(ship.targetX * sx, 0, W);
      obstacles.forEach((o) => { o.x *= sx; o.y *= sy; });
      orbs.forEach((o) => { o.baseX *= sx; o.x *= sx; o.y *= sy; });
      particles.forEach((p) => { p.x *= sx; p.y *= sy; });
      rings.forEach((r) => { r.x *= sx; r.y *= sy; });
      popups.forEach((p) => { p.x *= sx; p.y *= sy; });
      if (shardWarning) shardWarning.x *= sx;
      if (pointerId !== null) setShipTarget(pointerX * sx);
    } else {
      ship.x = W * 0.5;
      ship.targetX = W * 0.5;
    }
    setShipTarget(ship.targetX);
    ship.x = clamp(ship.x, shipMinX(), shipMaxX());
    buildBackdrop();
  }

  // -------------------------------------------------------------------------
  // UI + state transitions
  // -------------------------------------------------------------------------
  function refreshBestLabels() {
    ui.startBest.textContent = String(best);
    ui.hudBestValue.textContent = String(Math.max(bestAtRunStart, score));
  }

  function updateHud() {
    ui.scoreValue.textContent = String(score);
    const record = score > bestAtRunStart;
    ui.hudBestValue.textContent = String(Math.max(bestAtRunStart, score));
    ui.hudBestWrap.classList.toggle('is-record', record);
    ui.hudBestLabel.textContent = record ? 'New best' : 'Best';
  }

  function applyMuteUi() {
    ui.soundBtn.classList.toggle('is-muted', muted);
    ui.soundBtn.setAttribute('aria-pressed', String(muted));
    const label = muted ? 'Unmute sound' : 'Mute sound';
    ui.soundBtn.setAttribute('aria-label', label);
    ui.soundBtn.title = label;
  }

  function toggleMute() {
    muted = !muted;
    writeItem(STORE_MUTED, muted ? '1' : '0');
    audio.setMuted(muted);
    applyMuteUi();
    if (!muted) audio.ui();
  }

  function pulseScore(gold) {
    ui.scoreWrap.classList.remove('is-popping');
    if (gold) {
      ui.scoreWrap.classList.add('is-gold');
      clearTimeout(goldTimer);
      goldTimer = window.setTimeout(() => ui.scoreWrap.classList.remove('is-gold'), 620);
    } else {
      clearTimeout(goldTimer);
      ui.scoreWrap.classList.remove('is-gold');
    }
    void ui.scoreWrap.offsetWidth;
    ui.scoreWrap.classList.add('is-popping');
  }

  function showControlHint() {
    clearTimeout(hintTimer);
    ui.playHint.classList.add('is-visible');
    hintTimer = window.setTimeout(hideControlHint, 5400);
  }

  function hideControlHint() {
    clearTimeout(hintTimer);
    ui.playHint.classList.remove('is-visible');
  }

  function resetRun() {
    obstacles.length = 0;
    orbs.length = 0;
    particles.length = 0;
    rings.length = 0;
    popups.length = 0;
    shardWarning = null;
    time = 0;
    score = 0;
    orbCount = 0;
    secondsAwarded = 0;
    bestAtRunStart = best;
    shipAlive = true;
    nextBlockAt = 0.42;
    nextShardAt = 9.4;
    nextOrbAt = 2.1;
    gateCooldownUntil = 0;
    lastLane = -1;
    trailAcc = 0;
    shake = 0;
    bgVelocity = 18;
    pointerId = null;
    keyLeft = false;
    keyRight = false;
    clearTimeout(goldTimer);
    clearTimeout(hintTimer);
    ui.scoreWrap.classList.remove('is-popping', 'is-gold');
    updateShipMetrics();
    ship.x = W * 0.5;
    ship.targetX = W * 0.5;
    ship.vx = 0;
    ship.bank = 0;
    updateHud();
  }

  function startRun() {
    if (state === 'playing') return;
    const fromMenu = state === 'menu';
    if (!fromMenu) ui.overScreen.hidden = true;
    resetRun();
    state = 'playing';
    gameEl.dataset.state = 'playing';
    if (fromMenu) {
      ui.startScreen.classList.add('is-leaving');
      ui.startScreen.setAttribute('aria-hidden', 'true');
      clearTimeout(startLeaveTimer);
      startLeaveTimer = window.setTimeout(() => {
        ui.startScreen.hidden = true;
        ui.startScreen.classList.remove('is-leaving');
        ui.startScreen.removeAttribute('aria-hidden');
      }, 340);
      audio.start();
    } else {
      audio.retry();
    }
    showControlHint();
  }

  function endRun() {
    if (state !== 'playing') return;
    state = 'over';
    gameEl.dataset.state = 'over';
    pointerId = null;
    keyLeft = false;
    keyRight = false;
    hideControlHint();
    shipAlive = false;

    const final = score;
    const runSeconds = Math.floor(time);
    const isNewBest = final > best;
    if (isNewBest) {
      best = final;
      writeItem(STORE_BEST, best);
      refreshBestLabels();
    }

    // Explosion burst + dual shockwave
    burst(ship.x, ship.y, 38, RGB.crash, {
      speedMin: 70, speedMax: 390, lifeMin: 0.42, lifeMax: 1.05,
      sizeMin: 1.5, sizeMax: 4.4, gravity: 150, drag: 2.1,
      shapes: ['dot', 'dot', 'spark', 'square'],
    });
    burst(ship.x, ship.y, 12, RGB.red, {
      speedMin: 140, speedMax: 330, angle: -Math.PI / 2, spread: 0.7,
      lifeMin: 0.35, lifeMax: 0.75, sizeMin: 1.5, sizeMax: 3.2, gravity: 120, drag: 2.4,
      shapes: ['spark'],
    });
    spawnRing({ x: ship.x, y: ship.y, r: 12, vr: 310, life: 0.55, maxLife: 0.55, width: 3, rgb: '90, 216, 255', alpha: 0.95 });
    spawnRing({ x: ship.x, y: ship.y, r: 8, vr: 190, life: 0.48, maxLife: 0.48, width: 2.2, rgb: '255, 76, 106', alpha: 0.9 });
    shake = REDUCED_MOTION ? 4 : 12;

    audio.collide();
    if (isNewBest) audio.chime();

    ui.finalScore.textContent = String(final);
    ui.overBest.textContent = String(best);
    ui.overStats.textContent = `Time ${runSeconds}s · Orbs ${orbCount}`;
    ui.newBest.hidden = !isNewBest;
    ui.overScreen.hidden = false;
  }

  // -------------------------------------------------------------------------
  // Input — direct steering, so drag and tap-hold both work naturally
  // -------------------------------------------------------------------------
  function localPointerX(event) {
    const rect = canvas.getBoundingClientRect();
    return clamp(event.clientX - rect.left, 0, rect.width);
  }

  function onPointerDown(event) {
    if (state !== 'playing' || pointerId !== null) return;
    if (event.pointerType === 'mouse' && event.button !== 0) return;
    pointerId = event.pointerId;
    pointerX = localPointerX(event);
    setShipTarget(pointerX);
    hideControlHint();
    try { canvas.setPointerCapture(event.pointerId); } catch (_) { /* noop */ }
    event.preventDefault();
  }

  function onPointerMove(event) {
    if (event.pointerId !== pointerId) return;
    pointerX = localPointerX(event);
    setShipTarget(pointerX);
    event.preventDefault();
  }

  function onPointerEnd(event) {
    if (event.pointerId !== pointerId) return;
    pointerId = null;
  }

  function clearInputs() {
    pointerId = null;
    keyLeft = false;
    keyRight = false;
  }

  function onKeyDown(event) {
    const key = event.key;
    const lower = key.length === 1 ? key.toLowerCase() : key;
    if (event.ctrlKey || event.metaKey || event.altKey) return;

    if (state === 'playing') {
      if (lower === 'arrowleft' || lower === 'a') {
        keyLeft = true;
        hideControlHint();
        event.preventDefault();
      } else if (lower === 'arrowright' || lower === 'd') {
        keyRight = true;
        hideControlHint();
        event.preventDefault();
      } else if (lower === ' ' && document.activeElement !== ui.soundBtn) {
        event.preventDefault();
      }
      if (lower === 'm') toggleMute();
      return;
    }

    if (lower === 'm') {
      toggleMute();
      return;
    }

    const activation = lower === 'enter' || lower === ' ' || lower === 'r';
    if (!activation || event.repeat) return;
    if (document.activeElement === ui.soundBtn) return;
    if (lower === 'r' && state !== 'over') return;
    if (state === 'menu' || state === 'over') {
      event.preventDefault();
      startRun();
    }
  }

  function onKeyUp(event) {
    const lower = event.key.length === 1 ? event.key.toLowerCase() : event.key;
    if (lower === 'arrowleft' || lower === 'a') keyLeft = false;
    if (lower === 'arrowright' || lower === 'd') keyRight = false;
  }

  // -------------------------------------------------------------------------
  // Particles, rings, popups
  // -------------------------------------------------------------------------
  function addParticle(p) {
    if (particles.length >= 300) particles.shift();
    p.maxLife = p.life;
    p.rot = p.rot || 0;
    p.spin = p.spin || 0;
    p.gravity = p.gravity || 0;
    p.drag = p.drag === undefined ? 2.2 : p.drag;
    p.alpha = p.alpha === undefined ? 1 : p.alpha;
    p.shape = p.shape || 'dot';
    particles.push(p);
  }

  function burst(x, y, count, colors, opts = {}) {
    const speedMin = opts.speedMin ?? 60;
    const speedMax = opts.speedMax ?? 240;
    const lifeMin = opts.lifeMin ?? 0.35;
    const lifeMax = opts.lifeMax ?? 0.8;
    const sizeMin = opts.sizeMin ?? 1.4;
    const sizeMax = opts.sizeMax ?? 3.6;
    const gravity = opts.gravity ?? 90;
    const drag = opts.drag ?? 2.4;
    const hasAngle = opts.angle !== undefined;
    const spread = opts.spread ?? Math.PI;
    for (let i = 0; i < count; i++) {
      const angle = hasAngle ? opts.angle + rand(-spread, spread) : rand(0, TAU);
      const speed = rand(speedMin, speedMax);
      let shape = 'dot';
      if (opts.shapes) shape = pick(opts.shapes);
      else if (Math.random() < 0.26) shape = 'spark';
      else if (Math.random() < 0.24) shape = 'square';
      addParticle({
        x: x + rand(-3, 3),
        y: y + rand(-3, 3),
        vx: Math.cos(angle) * speed + (opts.vx || 0),
        vy: Math.sin(angle) * speed + (opts.vy || 0),
        life: rand(lifeMin, lifeMax),
        size: rand(sizeMin, sizeMax),
        rgb: pick(colors),
        gravity,
        drag,
        shape,
        rot: rand(0, TAU),
        spin: rand(-8, 8),
        alpha: opts.alpha ?? 1,
      });
    }
  }

  function spawnRing({ x, y, r, vr, life, maxLife, width, rgb, alpha = 0.9 }) {
    rings.push({ x, y, r, vr, life, maxLife: maxLife ?? life, width, rgb, alpha });
  }

  function spawnPopup(x, y, text, rgb, size, life, rise = 42) {
    popups.push({ x, y, text, rgb, size, life, maxLife: life, rise });
  }

  function updateEffects(dt) {
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.life -= dt;
      if (p.life <= 0) { particles.splice(i, 1); continue; }
      const damp = Math.exp(-p.drag * dt);
      p.vx *= damp;
      p.vy = p.vy * damp + p.gravity * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.rot += p.spin * dt;
    }
    for (let i = rings.length - 1; i >= 0; i--) {
      const r = rings[i];
      r.life -= dt;
      if (r.life <= 0) { rings.splice(i, 1); continue; }
      r.r += r.vr * dt;
    }
    for (let i = popups.length - 1; i >= 0; i--) {
      const p = popups[i];
      p.life -= dt;
      if (p.life <= 0) { popups.splice(i, 1); continue; }
      const k = p.life / p.maxLife;
      p.y -= p.rise * dt * (0.35 + 0.65 * k);
    }
  }

  // -------------------------------------------------------------------------
  // Gameplay helpers
  // -------------------------------------------------------------------------
  function fallSpeed(t = time, height = H) {
    const progress = 1 - Math.exp(-Math.max(0, t) / 42);
    return height * (0.235 + 0.42 * progress);
  }

  function blockInterval(t = time) {
    const progress = 1 - Math.exp(-Math.max(0, t) / 42);
    return lerp(0.94, 0.43, progress);
  }

  function localToShip(lx, ly) {
    const c = Math.cos(ship.bank);
    const s = Math.sin(ship.bank);
    return { x: ship.x + lx * c - ly * s, y: ship.y + lx * s + ly * c };
  }

  function emitEngineTrail() {
    const side = Math.random() < 0.5 ? -1 : 1;
    const p = localToShip(side * ship.halfW * 0.36, ship.height * 0.46);
    addParticle({
      x: p.x + rand(-1, 1),
      y: p.y + rand(0, 2),
      vx: rand(-16, 16) - ship.vx * 0.05,
      vy: rand(52, 122),
      life: rand(0.2, 0.42),
      size: rand(1.1, 2.5),
      rgb: Math.random() < 0.35 ? '190, 245, 255' : '58, 180, 255',
      gravity: 0,
      drag: 2.8,
      alpha: 0.8,
    });
  }

  function spawnBlock(forceCenter = false) {
    const base = clamp(W * 0.096, 30, 40);
    const roll = forceCenter ? 0.5 : Math.random();
    let w;
    let h;
    if (!forceCenter && roll > 0.8) { w = base * 0.86; h = base * 1.23; }
    else if (!forceCenter && roll < 0.22) { w = base * 1.13; h = base * 0.82; }
    else { w = h = base * rand(0.94, 1.06); }

    const cols = laneCount();
    let lane;
    if (forceCenter) {
      lane = Math.floor(cols / 2);
    } else {
      lane = Math.floor(Math.random() * cols);
      if (lane === lastLane && Math.random() < 0.72) {
        lane = (lane + 1 + Math.floor(Math.random() * (cols - 1))) % cols;
      }
    }
    const margin = 14;
    let x;
    if (forceCenter) {
      x = W * 0.5;
    } else {
      const cell = (W - margin * 2) / cols;
      x = margin + cell * (lane + 0.5) + rand(-cell * 0.22, cell * 0.22);
      x = clamp(x, margin + w / 2 + 2, W - margin - w / 2 - 2);
    }
    const speed = fallSpeed() * (forceCenter ? 1 : rand(0.94, 1.06));
    const spin = forceCenter ? 0 : rand(0.35, 1.0) * (Math.random() < 0.5 ? -1 : 1) * (h > w * 1.15 ? 0.45 : 1);
    const rot = forceCenter ? 0 : rand(-0.55, 0.55);
    obstacles.push({
      kind: 'block', x, y: -h / 2 - 8, vx: 0, vy: speed,
      rot, rotSpeed: spin, w, h, r: Math.hypot(w, h) / 2,
      verts: [[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]],
      style: Math.floor(Math.random() * 3), phase: rand(0, TAU),
    });
    lastLane = lane;
  }

  function spawnGate() {
    const edgePad = rand(5, 8);
    const gap = clamp(W * 0.245, 84, 108);
    const gapCenter = rand(W * 0.31, W * 0.69);
    const h = clamp(W * 0.072, 24, 32) * rand(0.95, 1.05);
    const vy = fallSpeed() * 0.94;
    const gapL = gapCenter - gap / 2;
    const gapR = gapCenter + gap / 2;
    const leftW = gapL - edgePad;
    const rightW = (W - edgePad) - gapR;
    if (leftW < 26 || rightW < 26) return;
    const make = (x, w, style) => ({
      kind: 'gate', x, y: -h / 2 - 10, vx: 0, vy, rot: 0, rotSpeed: 0, w, h,
      r: Math.hypot(w, h) / 2,
      verts: [[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]],
      style, phase: rand(0, TAU),
    });
    obstacles.push(make(edgePad + leftW / 2, leftW, 0));
    obstacles.push(make(gapR + rightW / 2, rightW, 1));
  }

  function gateOnField() {
    return obstacles.some((o) => o.kind === 'gate' && o.y < H * 0.9);
  }

  function scheduleShard() {
    const angle = rand(-0.15, 0.15);
    const tan = Math.tan(angle);
    const shift = tan * (ship.y + 46);
    const margin = 18;
    let xMin = margin;
    let xMax = W - margin;
    if (shift > 0) xMax = Math.min(xMax, W - margin - shift);
    else if (shift < 0) xMin = Math.max(xMin, margin - shift);
    if (xMax < xMin + 30) { xMin = W * 0.36; xMax = W * 0.64; }
    shardWarning = {
      x: rand(xMin, xMax), angle, tan, t: 0.62, max: 0.62,
      speed: fallSpeed(time + 0.62) * 1.72,
      phase: rand(0, TAU),
    };
  }

  function spawnShard(warning) {
    const len = clamp(W * 0.125, 42, 54);
    const width = clamp(W * 0.043, 14, 18);
    const vx = warning.tan * warning.speed;
    const vy = warning.speed;
    obstacles.push({
      kind: 'shard', x: warning.x, y: -len * 0.62, vx, vy,
      rot: -Math.atan2(vx, vy), rotSpeed: 0, w: width, h: len, r: len * 0.55,
      verts: [[0, len * 0.58], [-width * 0.5, -len * 0.06], [0, -len * 0.46], [width * 0.5, -len * 0.06]],
      style: 0, phase: rand(0, TAU),
    });
  }

  function spawnOrb() {
    const r = clamp(W * 0.031, 10.5, 13);
    const sway = rand(9, 15);
    const minX = r * 2 + 22 + sway * 2;
    const maxX = W - r * 2 - 22 - sway * 2;
    let bestX = (minX + maxX) / 2;
    let bestScore = -Infinity;
    for (let i = 0; i < 7; i++) {
      const cx = rand(minX, Math.max(minX + 1, maxX));
      let clearance = 999;
      for (const o of obstacles) {
        if (o.y < H * 0.6) clearance = Math.min(clearance, Math.abs(o.x - cx) - o.r * 0.35);
      }
      clearance = Math.min(clearance, 130);
      const shipDist = Math.abs(cx - ship.x);
      const value = clearance + rand(0, 34) + (shipDist < 40 ? -26 : 0);
      if (value > bestScore) { bestScore = value; bestX = cx; }
    }
    orbs.push({
      baseX: bestX, x: bestX, y: -r * 2.2, vy: fallSpeed() * 0.62, r,
      age: 0, sway, swaySpeed: rand(1.05, 1.7), phase: rand(0, TAU), sparkAcc: rand(0, 0.08),
    });
  }

  function collectOrb(index, o) {
    orbCount += 1;
    score += 5;
    updateHud();
    pulseScore(true);
    audio.orb();
    burst(o.x, o.y, 22, RGB.gold, {
      speedMin: 55, speedMax: 230, lifeMin: 0.38, lifeMax: 0.85,
      sizeMin: 1.3, sizeMax: 3.5, gravity: 70, drag: 2.2,
    });
    spawnRing({ x: o.x, y: o.y, r: o.r * 1.15, vr: 220, life: 0.46, maxLife: 0.46, width: 2.4, rgb: '255, 205, 96', alpha: 0.95 });
    spawnRing({ x: o.x, y: o.y, r: o.r * 0.5, vr: 110, life: 0.55, maxLife: 0.55, width: 1.2, rgb: '255, 246, 214', alpha: 0.8 });
    spawnPopup(o.x, o.y - o.r - 8, '+5', '255, 216, 112', 28, 0.95, 44);
    orbs.splice(index, 1);
  }

  function awardSurvivalPoints() {
    const whole = Math.floor(time + 1e-9);
    while (secondsAwarded < whole) {
      secondsAwarded += 1;
      score += 1;
      updateHud();
      pulseScore(false);
      audio.tick();
      spawnPopup(ship.x + rand(-5, 5), ship.y - ship.height * 0.86, '+1', '151, 224, 255', 21, 0.72, 40);
    }
  }

  function updateShip(dt) {
    if (keyLeft !== keyRight && pointerId === null) {
      const dir = keyLeft ? -1 : 1;
      setShipTarget(ship.targetX + dir * W * 1.55 * dt);
    }
    const prevX = ship.x;
    ship.x += (ship.targetX - ship.x) * expEase(dt, 22);
    ship.x = clamp(ship.x, shipMinX(), shipMaxX());
    const rawVx = dt > 0 ? (ship.x - prevX) / dt : 0;
    ship.vx += (rawVx - ship.vx) * expEase(dt, 18);
    const targetBank = clamp(ship.vx / 520, -1, 1) * 0.3;
    ship.bank += (targetBank - ship.bank) * expEase(dt, 15);

    trailAcc += dt;
    while (trailAcc >= 0.03) {
      trailAcc -= 0.03;
      emitEngineTrail();
    }
  }

  function updateObstacles(dt) {
    for (let i = obstacles.length - 1; i >= 0; i--) {
      const o = obstacles[i];
      o.x += (o.vx || 0) * dt;
      o.y += o.vy * dt;
      if (o.rotSpeed) o.rot += o.rotSpeed * dt;
      if (o.y - o.r > H + 24 || o.x + o.r < -40 || o.x - o.r > W + 40) obstacles.splice(i, 1);
    }
  }

  function updateOrbs(dt) {
    for (let i = orbs.length - 1; i >= 0; i--) {
      const o = orbs[i];
      o.age += dt;
      o.y += o.vy * dt;
      o.x = o.baseX + (Math.sin(o.age * o.swaySpeed + o.phase) - Math.sin(o.phase)) * o.sway;
      o.sparkAcc -= dt;
      if (o.sparkAcc <= 0) {
        o.sparkAcc += 0.11;
        addParticle({
          x: o.x + rand(-o.r, o.r), y: o.y + rand(-o.r, o.r),
          vx: rand(-18, 18), vy: rand(-28, 4), life: rand(0.3, 0.58),
          size: rand(0.9, 1.9), rgb: Math.random() < 0.5 ? '255, 214, 110' : '255, 244, 200',
          gravity: -10, drag: 1.6, alpha: 0.75,
        });
      }
      if (shipAlive) {
        const dx = o.x - ship.x;
        const dy = o.y - (ship.y + ship.height * 0.02);
        const reach = ship.halfW + o.r * 0.85 + 3;
        if (dx * dx + dy * dy <= reach * reach) {
          collectOrb(i, o);
          continue;
        }
      }
      if (o.y - o.r > H + 30) orbs.splice(i, 1);
    }
  }

  // Separating-axis test for two convex polygons (ship triangle vs hazards)
  function obstaclePoly(o, shrink) {
    const c = Math.cos(o.rot);
    const s = Math.sin(o.rot);
    const out = [];
    for (const v of o.verts) {
      const lx = v[0] * shrink;
      const ly = v[1] * shrink;
      out.push([o.x + lx * c - ly * s, o.y + lx * s + ly * c]);
    }
    return out;
  }

  function polysIntersect(a, b) {
    for (let side = 0; side < 2; side++) {
      const poly = side === 0 ? a : b;
      for (let i = 0; i < poly.length; i++) {
        const p1 = poly[i];
        const p2 = poly[(i + 1) % poly.length];
        const nx = -(p2[1] - p1[1]);
        const ny = p2[0] - p1[0];
        let minA = Infinity, maxA = -Infinity, minB = Infinity, maxB = -Infinity;
        for (const p of a) { const d = p[0] * nx + p[1] * ny; if (d < minA) minA = d; if (d > maxA) maxA = d; }
        for (const p of b) { const d = p[0] * nx + p[1] * ny; if (d < minB) minB = d; if (d > maxB) maxB = d; }
        if (maxA < minB || maxB < minA) return false;
      }
    }
    return true;
  }

  function shipPoly() {
    const c = Math.cos(ship.bank);
    const s = Math.sin(ship.bank);
    const k = 0.82;
    const local = [[0, -ship.height * 0.55 * k], [ship.halfW * k, ship.height * 0.45 * k], [-ship.halfW * k, ship.height * 0.45 * k]];
    return local.map(([lx, ly]) => [ship.x + lx * c - ly * s, ship.y + lx * s + ly * c]);
  }

  function hitsShip(poly) {
    for (const o of obstacles) {
      if (Math.abs(o.x - ship.x) > o.r + ship.halfW * 1.2) continue;
      if (Math.abs(o.y - ship.y) > o.r + ship.height * 0.7) continue;
      const shrink = o.kind === 'shard' ? 0.84 : o.kind === 'gate' ? 0.975 : 0.92;
      if (polysIntersect(poly, obstaclePoly(o, shrink))) return true;
    }
    return false;
  }

  function updatePlaying(dt) {
    time += dt;
    bgVelocity += (fallSpeed() * 0.3 - bgVelocity) * expEase(dt, 2.2);
    awardSurvivalPoints();
    updateShip(dt);

    // Falling blocks + occasional gate rows with a guaranteed opening
    if (time >= nextBlockAt) {
      let delayMul = 1;
      const first = lastLane === -1;
      if (first) {
        spawnBlock(true);
      } else if (!shardWarning && time < nextShardAt - 2.4 && time > 17 && time >= gateCooldownUntil && Math.random() < 0.26) {
        const before = obstacles.length;
        spawnGate();
        if (obstacles.length > before) {
          gateCooldownUntil = time + rand(8, 11);
          delayMul = 1.45;
        }
      } else {
        spawnBlock(false);
      }
      nextBlockAt = time + blockInterval() * rand(0.88, 1.14) * delayMul;
    }

    // Fast shards announce their lane briefly before entering
    if (!shardWarning && time >= nextShardAt) {
      if (gateOnField()) {
        nextShardAt = time + 0.7;
      } else {
        scheduleShard();
        nextShardAt = time + lerp(7.4, 4.0, 1 - Math.exp(-time / 55)) * rand(0.86, 1.16);
      }
    }
    if (shardWarning) {
      shardWarning.t -= dt;
      if (shardWarning.t <= 0) {
        spawnShard(shardWarning);
        shardWarning = null;
      }
    }

    // Golden energy orbs
    if (time >= nextOrbAt) {
      spawnOrb();
      nextOrbAt = time + lerp(5.4, 3.3, 1 - Math.exp(-time / 50)) * rand(0.9, 1.12);
    }

    updateObstacles(dt);
    updateOrbs(dt);
    updateEffects(dt);

    if (shipAlive && hitsShip(shipPoly())) {
      endRun();
      return;
    }
    if (shake > 0.04) shake *= Math.exp(-6 * dt);
    else shake = 0;
  }

  function updateOver(dt) {
    bgVelocity += -bgVelocity * expEase(dt, 1.5);
    updateEffects(dt);
    if (shake > 0.04) shake *= Math.exp(-5 * dt);
    else shake = 0;
  }

  function updateMenu(dt) {
    bgVelocity += (18 - bgVelocity) * expEase(dt, 2);
    shake = 0;
  }

  // -------------------------------------------------------------------------
  // Canvas rendering — backdrop, grid, dust
  // -------------------------------------------------------------------------
  function buildBackdrop() {
    if (W <= 0 || H <= 0) return;
    bgLayer.width = canvas.width;
    bgLayer.height = canvas.height;
    const b = bgLayer.getContext('2d');
    if (!b) return;
    b.setTransform(bgLayer.width / W, 0, 0, bgLayer.height / H, 0, 0);

    const base = b.createLinearGradient(0, 0, 0, H);
    base.addColorStop(0, '#0a0f1e');
    base.addColorStop(0.46, '#0b0f19');
    base.addColorStop(1, '#070b14');
    b.fillStyle = base;
    b.fillRect(0, 0, W, H);

    let g = b.createRadialGradient(W * 0.5, H * 0.04, 0, W * 0.5, H * 0.04, H * 0.64);
    g.addColorStop(0, 'rgba(35, 102, 255, 0.21)');
    g.addColorStop(0.42, 'rgba(27, 82, 205, 0.075)');
    g.addColorStop(1, 'rgba(11, 15, 25, 0)');
    b.fillStyle = g;
    b.fillRect(0, 0, W, H * 0.76);

    g = b.createRadialGradient(W * 0.08, H * 0.84, 0, W * 0.08, H * 0.84, W * 0.95);
    g.addColorStop(0, 'rgba(25, 146, 255, 0.1)');
    g.addColorStop(1, 'rgba(11, 15, 25, 0)');
    b.fillStyle = g;
    b.fillRect(0, H * 0.36, W, H * 0.64);

    g = b.createRadialGradient(W * 0.98, H * 0.94, 0, W * 0.98, H * 0.94, W * 0.8);
    g.addColorStop(0, 'rgba(255, 59, 92, 0.07)');
    g.addColorStop(1, 'rgba(11, 15, 25, 0)');
    b.fillStyle = g;
    b.fillRect(0, H * 0.48, W, H * 0.52);

    // Soft top edge highlight
    const topLine = b.createLinearGradient(0, 0, W, 0);
    topLine.addColorStop(0, 'rgba(116, 190, 255, 0)');
    topLine.addColorStop(0.5, 'rgba(116, 190, 255, 0.22)');
    topLine.addColorStop(1, 'rgba(116, 190, 255, 0)');
    b.fillStyle = topLine;
    b.fillRect(0, 0, W, 1);
  }

  function drawGrid() {
    const cols = 6;
    const cellW = W / cols;
    const cellH = clamp(H / 9, 68, 96);
    ctx.lineWidth = 1;

    const vg = ctx.createLinearGradient(0, 0, 0, H);
    vg.addColorStop(0, 'rgba(118, 164, 255, 0.025)');
    vg.addColorStop(0.18, 'rgba(118, 164, 255, 0.07)');
    vg.addColorStop(0.8, 'rgba(118, 164, 255, 0.058)');
    vg.addColorStop(1, 'rgba(118, 164, 255, 0.012)');
    ctx.strokeStyle = vg;
    ctx.beginPath();
    for (let i = 0; i <= cols; i++) {
      const x = i * cellW;
      ctx.moveTo(x, 0);
      ctx.lineTo(x, H);
    }
    ctx.stroke();

    // Center guide is a touch brighter
    ctx.strokeStyle = 'rgba(90, 170, 255, 0.05)';
    ctx.beginPath();
    ctx.moveTo(W * 0.5, 0);
    ctx.lineTo(W * 0.5, H);
    ctx.stroke();

    const offset = ((bgScroll % cellH) + cellH) % cellH;
    ctx.strokeStyle = 'rgba(112, 160, 255, 0.062)';
    ctx.beginPath();
    for (let y = offset - cellH; y < H + cellH; y += cellH) {
      ctx.moveTo(0, y);
      ctx.lineTo(W, y);
    }
    ctx.stroke();
  }

  function drawDust() {
    for (const s of stars) {
      const y = ((s.y * H + bgScroll * 0.24 * s.speed) % H + H) % H;
      const x = s.x * W + Math.sin(visualT * 0.35 + s.phase) * 5;
      const twinkle = 0.62 + 0.38 * Math.sin(visualT * s.speed + s.phase);
      ctx.fillStyle = `rgba(170, 208, 255, ${(s.a * twinkle).toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(x, y, s.r, 0, TAU);
      ctx.fill();
    }
  }

  function polyPath(points) {
    ctx.beginPath();
    ctx.moveTo(points[0][0], points[0][1]);
    for (let i = 1; i < points.length; i++) ctx.lineTo(points[i][0], points[i][1]);
    ctx.closePath();
  }

  function drawRectHazard(o) {
    const w = o.w;
    const h = o.h;
    const isGate = o.kind === 'gate';
    ctx.save();
    ctx.translate(o.x, o.y);
    ctx.rotate(o.rot);
    ctx.lineJoin = 'miter';

    ctx.beginPath();
    ctx.rect(-w / 2, -h / 2, w, h);

    const fill = ctx.createLinearGradient(-w / 2, -h / 2, w / 2, h / 2);
    fill.addColorStop(0, 'rgba(83, 19, 42, 0.94)');
    fill.addColorStop(0.55, 'rgba(43, 13, 30, 0.95)');
    fill.addColorStop(1, 'rgba(27, 10, 23, 0.96)');
    ctx.fillStyle = fill;
    ctx.fill();

    // Inner detail, clipped to the block
    ctx.save();
    ctx.clip();
    if (isGate) {
      ctx.strokeStyle = 'rgba(255, 84, 116, 0.17)';
      ctx.lineWidth = 5;
      ctx.beginPath();
      for (let x = -w / 2 - h; x < w / 2 + h; x += 18) {
        ctx.moveTo(x, h / 2 + 1);
        ctx.lineTo(x + h, -h / 2 - 1);
      }
      ctx.stroke();
      ctx.fillStyle = 'rgba(255, 70, 104, 0.16)';
      ctx.fillRect(-w / 2, -h / 2, w, 3);
    } else if (o.style === 0) {
      const inset = Math.min(w, h) * 0.25;
      ctx.strokeStyle = 'rgba(255, 150, 170, 0.48)';
      ctx.lineWidth = 1;
      ctx.strokeRect(-w / 2 + inset, -h / 2 + inset, w - inset * 2, h - inset * 2);
      ctx.fillStyle = 'rgba(255, 170, 188, 0.75)';
      ctx.beginPath();
      ctx.arc(0, 0, Math.max(1.4, Math.min(w, h) * 0.055), 0, TAU);
      ctx.fill();
    } else if (o.style === 1) {
      ctx.strokeStyle = 'rgba(255, 92, 124, 0.3)';
      ctx.lineWidth = Math.max(2, Math.min(w, h) * 0.11);
      ctx.beginPath();
      ctx.moveTo(-w / 2, h * 0.18);
      ctx.lineTo(w * 0.18, -h / 2);
      ctx.moveTo(-w * 0.18, h / 2);
      ctx.lineTo(w / 2, -h * 0.18);
      ctx.stroke();
    } else {
      ctx.fillStyle = 'rgba(255, 72, 108, 0.22)';
      ctx.fillRect(-w / 2, -h * 0.1, w, h * 0.2);
      ctx.fillStyle = 'rgba(255, 150, 172, 0.55)';
      ctx.fillRect(-w * 0.24, -1, w * 0.48, 2);
    }
    ctx.restore();

    // Layered glow + crisp stroke (cheaper than shadowBlur)
    ctx.lineWidth = isGate ? 8 : 7;
    ctx.strokeStyle = 'rgba(255, 45, 88, 0.11)';
    ctx.stroke();
    ctx.lineWidth = isGate ? 3.6 : 3.2;
    ctx.strokeStyle = 'rgba(255, 58, 96, 0.19)';
    ctx.stroke();
    ctx.lineWidth = isGate ? 1.5 : 1.6;
    ctx.strokeStyle = '#ff5b79';
    ctx.stroke();

    if (isGate) {
      ctx.strokeStyle = 'rgba(255, 188, 202, 0.42)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(-w / 2 + 1.5, -h / 2 + h * 0.3);
      ctx.lineTo(w / 2 - 1.5, -h / 2 + h * 0.3);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawShardHazard(o) {
    const len = o.h;
    ctx.save();
    ctx.translate(o.x, o.y);
    ctx.rotate(o.rot);

    // Speed streak behind the shard
    const trail = ctx.createLinearGradient(0, -len * 1.75, 0, -len * 0.35);
    trail.addColorStop(0, 'rgba(255, 59, 92, 0)');
    trail.addColorStop(1, 'rgba(255, 59, 92, 0.38)');
    ctx.strokeStyle = trail;
    ctx.lineWidth = Math.max(2, o.w * 0.2);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(0, -len * 0.35);
    ctx.lineTo(0, -len * 1.75);
    ctx.stroke();

    polyPath(o.verts);
    const fill = ctx.createLinearGradient(0, -len * 0.46, 0, len * 0.58);
    fill.addColorStop(0, 'rgba(103, 22, 48, 0.96)');
    fill.addColorStop(0.58, 'rgba(255, 48, 86, 0.96)');
    fill.addColorStop(1, 'rgba(255, 128, 150, 0.98)');
    ctx.fillStyle = fill;
    ctx.fill();

    ctx.lineJoin = 'miter';
    ctx.lineWidth = 9;
    ctx.strokeStyle = 'rgba(255, 45, 88, 0.12)';
    ctx.stroke();
    ctx.lineWidth = 4;
    ctx.strokeStyle = 'rgba(255, 58, 96, 0.22)';
    ctx.stroke();
    ctx.lineWidth = 1.35;
    ctx.strokeStyle = '#ffd0d9';
    ctx.stroke();

    ctx.strokeStyle = 'rgba(255, 236, 240, 0.72)';
    ctx.lineWidth = 1.1;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(0, -len * 0.24);
    ctx.lineTo(0, len * 0.3);
    ctx.stroke();
    ctx.restore();
  }

  function drawObstacles() {
    for (const o of obstacles) {
      if (o.kind === 'shard') drawShardHazard(o);
      else drawRectHazard(o);
    }
  }

  function drawShardWarning() {
    const w = shardWarning;
    if (!w) return;
    const progress = 1 - w.t / w.max;
    const pulse = 0.58 + 0.42 * Math.sin(visualT * 34 + w.phase);
    const yTop = 68;
    const yBottom = yTop + 88;
    const xAt = (y) => w.x + w.tan * (y + 40);
    const x1 = xAt(yTop);
    const x2 = xAt(yBottom);

    const g = ctx.createLinearGradient(0, yTop, 0, yBottom);
    g.addColorStop(0, `rgba(255, 82, 114, ${(0.25 + 0.55 * pulse).toFixed(3)})`);
    g.addColorStop(0.65, `rgba(255, 82, 114, ${(0.12 + 0.16 * pulse).toFixed(3)})`);
    g.addColorStop(1, 'rgba(255, 82, 114, 0)');
    ctx.save();
    ctx.strokeStyle = g;
    ctx.lineWidth = 1.4;
    ctx.setLineDash([4, 5]);
    ctx.lineDashOffset = -visualT * 38;
    ctx.beginPath();
    ctx.moveTo(x1, yTop);
    ctx.lineTo(x2, yBottom);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.translate(x1, yTop);
    ctx.globalAlpha = 0.55 + 0.45 * pulse;
    ctx.fillStyle = '#ff5a7a';
    ctx.beginPath();
    ctx.moveTo(-7, -6);
    ctx.lineTo(7, -6);
    ctx.lineTo(0, 7);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 200, 212, 0.85)';
    ctx.beginPath();
    ctx.moveTo(-2.2, -3.5);
    ctx.lineTo(2.2, -3.5);
    ctx.lineTo(0, 2.5);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = `rgba(255, 82, 114, ${(0.35 + 0.45 * pulse).toFixed(3)})`;
    ctx.fillRect(-13, -11, 26, 2);
    // Progress pip showing time left before launch
    ctx.fillStyle = 'rgba(255, 182, 196, 0.9)';
    ctx.fillRect(-13, -11, 26 * progress, 2);
    ctx.restore();
  }

  // -------------------------------------------------------------------------
  // Canvas rendering — orbs, ship, particles, popups
  // -------------------------------------------------------------------------
  function hexPath(radius, rotation = 0) {
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      const a = rotation + i * (TAU / 6) - Math.PI / 2;
      const x = Math.cos(a) * radius;
      const y = Math.sin(a) * radius;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
  }

  function drawOrbAt(o) {
    const r = o.r;
    const pulse = 1 + 0.065 * Math.sin(visualT * 5.2 + o.phase);
    ctx.save();
    ctx.translate(o.x, o.y);

    const halo = ctx.createRadialGradient(0, 0, r * 0.25, 0, 0, r * 4.5);
    halo.addColorStop(0, 'rgba(255, 208, 96, 0.26)');
    halo.addColorStop(0.45, 'rgba(255, 188, 68, 0.085)');
    halo.addColorStop(1, 'rgba(255, 188, 68, 0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(0, 0, r * 4.5, 0, TAU);
    ctx.fill();

    ctx.scale(pulse, pulse);

    // Counter-rotating diamond ring
    ctx.save();
    ctx.rotate(visualT * 0.8 + o.phase);
    const d = r * 1.62;
    ctx.beginPath();
    ctx.moveTo(0, -d);
    ctx.lineTo(d, 0);
    ctx.lineTo(0, d);
    ctx.lineTo(-d, 0);
    ctx.closePath();
    ctx.lineWidth = 4;
    ctx.strokeStyle = 'rgba(255, 191, 74, 0.15)';
    ctx.stroke();
    ctx.lineWidth = 1.25;
    ctx.strokeStyle = 'rgba(255, 211, 112, 0.84)';
    ctx.stroke();
    ctx.fillStyle = '#fff2c5';
    for (let i = 0; i < 4; i++) {
      const a = i * Math.PI / 2;
      ctx.beginPath();
      ctx.arc(Math.cos(a) * d, Math.sin(a) * d, 1.35, 0, TAU);
      ctx.fill();
    }
    ctx.restore();

    // Hex crystal core
    ctx.save();
    ctx.rotate(-visualT * 0.45 + o.phase * 0.5);
    hexPath(r * 0.9);
    ctx.lineJoin = 'round';
    ctx.lineWidth = 6;
    ctx.strokeStyle = 'rgba(255, 188, 66, 0.16)';
    ctx.stroke();
    ctx.lineWidth = 3;
    ctx.strokeStyle = 'rgba(255, 203, 92, 0.24)';
    ctx.stroke();
    const core = ctx.createLinearGradient(0, -r, 0, r);
    core.addColorStop(0, '#fff4c8');
    core.addColorStop(0.42, '#ffd15f');
    core.addColorStop(1, '#ff9f2e');
    ctx.fillStyle = core;
    ctx.fill();
    ctx.lineWidth = 1.3;
    ctx.strokeStyle = '#fff6dd';
    ctx.stroke();

    hexPath(r * 0.46);
    ctx.fillStyle = 'rgba(255, 250, 231, 0.82)';
    ctx.fill();
    ctx.restore();

    // Four-point glint
    ctx.save();
    ctx.rotate(visualT * 0.25);
    ctx.strokeStyle = 'rgba(255, 251, 235, 0.72)';
    ctx.lineWidth = 1.1;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-r * 0.3, 0);
    ctx.lineTo(r * 0.3, 0);
    ctx.moveTo(0, -r * 0.3);
    ctx.lineTo(0, r * 0.3);
    ctx.stroke();
    ctx.restore();

    ctx.restore();
  }

  function drawOrbs() {
    for (const o of orbs) drawOrbAt(o);
  }

  function drawShipShape(cx, cy, bank, hw, hh, moving) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(bank);

    // Ambient blue aura
    const halo = ctx.createRadialGradient(0, hh * 0.12, 0, 0, hh * 0.12, hw * 4.4);
    halo.addColorStop(0, 'rgba(48, 177, 255, 0.25)');
    halo.addColorStop(0.42, 'rgba(42, 146, 255, 0.085)');
    halo.addColorStop(1, 'rgba(42, 146, 255, 0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(0, hh * 0.12, hw * 4.4, 0, TAU);
    ctx.fill();

    // Twin engine flames
    const flicker = 0.5 + 0.5 * Math.sin(visualT * 37);
    for (const side of [-1, 1]) {
      const ex = side * hw * 0.4;
      const ey = hh * 0.44;
      const flameLen = hh * (0.28 + 0.11 * moving + 0.08 * flicker + 0.03 * (side > 0 ? 1 : 0));
      const fg = ctx.createLinearGradient(0, ey, 0, ey + flameLen);
      fg.addColorStop(0, 'rgba(214, 250, 255, 0.98)');
      fg.addColorStop(0.32, 'rgba(72, 207, 255, 0.86)');
      fg.addColorStop(1, 'rgba(42, 112, 255, 0)');
      ctx.fillStyle = fg;
      ctx.beginPath();
      ctx.moveTo(ex - hw * 0.17, ey - 1);
      ctx.lineTo(ex + hw * 0.17, ey - 1);
      ctx.lineTo(ex, ey + flameLen);
      ctx.closePath();
      ctx.fill();
    }

    // Triangle hull
    ctx.beginPath();
    ctx.moveTo(0, -hh * 0.55);
    ctx.lineTo(hw, hh * 0.45);
    ctx.lineTo(-hw, hh * 0.45);
    ctx.closePath();
    ctx.lineJoin = 'round';
    ctx.lineWidth = 13;
    ctx.strokeStyle = 'rgba(42, 168, 255, 0.11)';
    ctx.stroke();
    ctx.lineWidth = 6.5;
    ctx.strokeStyle = 'rgba(54, 190, 255, 0.22)';
    ctx.stroke();

    const body = ctx.createLinearGradient(0, -hh * 0.55, 0, hh * 0.45);
    body.addColorStop(0, '#ccf8ff');
    body.addColorStop(0.26, '#52d6ff');
    body.addColorStop(0.62, '#2b8cff');
    body.addColorStop(1, '#1748c9');
    ctx.fillStyle = body;
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = '#d2f8ff';
    ctx.stroke();

    // Inner canopy
    ctx.beginPath();
    ctx.moveTo(0, -hh * 0.22);
    ctx.lineTo(hw * 0.48, hh * 0.3);
    ctx.lineTo(-hw * 0.48, hh * 0.3);
    ctx.closePath();
    const glass = ctx.createLinearGradient(0, -hh * 0.22, 0, hh * 0.3);
    glass.addColorStop(0, 'rgba(10, 32, 74, 0.42)');
    glass.addColorStop(1, 'rgba(4, 16, 42, 0.8)');
    ctx.fillStyle = glass;
    ctx.fill();
    ctx.lineWidth = 1.1;
    ctx.strokeStyle = 'rgba(221, 249, 255, 0.5)';
    ctx.stroke();

    // Reactor core
    const glow = ctx.createRadialGradient(0, hh * 0.06, 0, 0, hh * 0.06, hw * 0.5);
    glow.addColorStop(0, 'rgba(190, 248, 255, 0.55)');
    glow.addColorStop(0.5, 'rgba(80, 206, 255, 0.18)');
    glow.addColorStop(1, 'rgba(80, 206, 255, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, hh * 0.06, hw * 0.5, 0, TAU);
    ctx.fill();
    ctx.fillStyle = '#effdff';
    ctx.beginPath();
    ctx.arc(0, hh * 0.05, Math.max(1.8, hw * 0.135), 0, TAU);
    ctx.fill();

    ctx.restore();
  }

  function drawShip() {
    const moving = clamp(Math.abs(ship.vx) / 420, 0, 1);
    drawShipShape(ship.x, ship.y, ship.bank, ship.halfW, ship.height, moving);
  }

  function drawParticles() {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (const p of particles) {
      const k = clamp(p.life / p.maxLife, 0, 1);
      const alpha = p.alpha * Math.pow(k, 1.25);
      if (alpha <= 0.003) continue;
      if (p.shape === 'spark') {
        ctx.strokeStyle = `rgba(${p.rgb}, ${alpha.toFixed(3)})`;
        ctx.lineWidth = Math.max(0.7, p.size * 0.72);
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(p.x, p.y);
        ctx.lineTo(p.x - p.vx * 0.026, p.y - p.vy * 0.026);
        ctx.stroke();
      } else if (p.shape === 'square') {
        const sz = p.size * (0.5 + 0.5 * k);
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.fillStyle = `rgba(${p.rgb}, ${(alpha * 0.9).toFixed(3)})`;
        ctx.fillRect(-sz / 2, -sz / 2, sz, sz);
        ctx.restore();
      } else {
        const r = p.size * (0.45 + 0.55 * k);
        if (p.size > 2.1) {
          ctx.fillStyle = `rgba(${p.rgb}, ${(alpha * 0.16).toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(p.x, p.y, r * 2.3, 0, TAU);
          ctx.fill();
        }
        ctx.fillStyle = `rgba(${p.rgb}, ${alpha.toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(p.x, p.y, r, 0, TAU);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  function drawRings() {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (const r of rings) {
      const k = clamp(r.life / r.maxLife, 0, 1);
      const alpha = r.alpha * Math.pow(k, 1.3);
      if (alpha <= 0.003) continue;
      ctx.strokeStyle = `rgba(${r.rgb}, ${(alpha * 0.2).toFixed(3)})`;
      ctx.lineWidth = r.width * 2.8 + 2;
      ctx.beginPath();
      ctx.arc(r.x, r.y, r.r, 0, TAU);
      ctx.stroke();
      ctx.strokeStyle = `rgba(${r.rgb}, ${alpha.toFixed(3)})`;
      ctx.lineWidth = r.width * k + 0.5;
      ctx.beginPath();
      ctx.arc(r.x, r.y, r.r, 0, TAU);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawPopups() {
    for (const p of popups) {
      const k = clamp(p.life / p.maxLife, 0, 1);
      const elapsed = 1 - k;
      const alpha = Math.min(1, k * 2.4);
      const pop = 1 - Math.pow(1 - Math.min(1, elapsed * 7), 3);
      const scale = 0.72 + 0.28 * pop;
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.scale(scale, scale);
      ctx.font = `800 ${p.size}px ${MONO}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.shadowColor = `rgba(${p.rgb}, 0.85)`;
      ctx.shadowBlur = 14;
      ctx.fillStyle = `rgba(${p.rgb}, ${alpha.toFixed(3)})`;
      ctx.fillText(p.text, 0, 0);
      ctx.shadowBlur = 0;
      ctx.fillStyle = `rgba(255, 255, 255, ${(alpha * 0.42).toFixed(3)})`;
      ctx.fillText(p.text, 0, 0);
      ctx.restore();
    }
  }

  // -------------------------------------------------------------------------
  // Attract-mode decoration behind the start screen
  // -------------------------------------------------------------------------
  function drawMenuScene() {
    const total = H + 180;
    const decor = [
      { type: 'block', xf: 0.085, off: 0.06, speed: 0.021, scale: 0.86, shape: 'square', rot: 0.35, spin: 0.12, style: 0, alpha: 0.66 },
      { type: 'block', xf: 0.915, off: 0.28, speed: 0.018, scale: 0.94, shape: 'tall', rot: -0.4, spin: -0.1, style: 1, alpha: 0.6 },
      { type: 'block', xf: 0.08, off: 0.72, speed: 0.025, scale: 0.72, shape: 'wide', rot: 0.2, spin: 0.18, style: 2, alpha: 0.56 },
      { type: 'block', xf: 0.925, off: 0.84, speed: 0.023, scale: 0.8, shape: 'square', rot: -0.25, spin: -0.14, style: 0, alpha: 0.58 },
      { type: 'shard', xf: 0.91, off: 0.46, speed: 0.032, scale: 0.82, angle: 0.16, alpha: 0.62 },
      { type: 'shard', xf: 0.09, off: 0.36, speed: 0.035, scale: 0.74, angle: -0.14, alpha: 0.58 },
      { type: 'shard', xf: 0.9, off: 0.98, speed: 0.03, scale: 0.66, angle: 0.06, alpha: 0.52 },
    ];

    for (const d of decor) {
      const y = ((d.off * total + visualT * d.speed * total) % total) - 90;
      const prog = clamp((y + 90) / total, 0, 1);
      const fade = Math.sin(Math.PI * prog);
      const alpha = d.alpha * (0.28 + 0.72 * fade);
      if (alpha <= 0.02) continue;
      const x = d.xf * W + Math.sin(visualT * 0.36 + d.off * 19) * 10;
      ctx.save();
      ctx.globalAlpha = alpha;
      if (d.type === 'shard') {
        const len = clamp(W * 0.125, 42, 54) * d.scale;
        const width = clamp(W * 0.043, 14, 18) * d.scale;
        drawShardHazard({
          x, y, rot: d.angle, w: width, h: len,
          verts: [[0, len * 0.58], [-width * 0.5, -len * 0.06], [0, -len * 0.46], [width * 0.5, -len * 0.06]],
        });
      } else {
        const size = clamp(W * 0.096, 30, 40) * d.scale;
        let w = size;
        let h = size;
        if (d.shape === 'tall') { w = size * 0.86; h = size * 1.23; }
        if (d.shape === 'wide') { w = size * 1.13; h = size * 0.82; }
        drawRectHazard({ kind: 'block', x, y, rot: d.rot + visualT * d.spin, w, h, style: d.style });
      }
      ctx.restore();
    }

    const ghostOrbs = [
      { xf: 0.875, off: 0.24, speed: 0.016, scale: 1, phase: 0.4 },
      { xf: 0.12, off: 0.58, speed: 0.018, scale: 0.82, phase: 2.1 },
      { xf: 0.86, off: 0.8, speed: 0.013, scale: 0.72, phase: 4 },
    ];
    for (const o of ghostOrbs) {
      const y = ((o.off * total + visualT * o.speed * total) % total) - 80;
      const prog = clamp((y + 80) / total, 0, 1);
      const fade = Math.sin(Math.PI * prog);
      const alpha = 0.26 + 0.52 * fade;
      ctx.save();
      ctx.globalAlpha = alpha;
      drawOrbAt({
        x: o.xf * W + Math.sin(visualT * 0.45 + o.phase) * 14,
        y,
        r: clamp(W * 0.031, 10.5, 13) * o.scale,
        phase: o.phase,
      });
      ctx.restore();
    }

    // Attract-mode ship drifting lazily near its play position
    const sway = Math.sin(visualT * 0.52);
    ctx.save();
    ctx.globalAlpha = 0.96;
    drawShipShape(W * 0.5 + sway * W * 0.23, shipY(), Math.cos(visualT * 0.52) * 0.2, ship.halfW, ship.height, 0.3);
    ctx.restore();
  }

  // -------------------------------------------------------------------------
  // Frame composition + main loop
  // -------------------------------------------------------------------------
  function drawFrame() {
    if (W <= 0 || H <= 0) return;
    ctx.setTransform(canvas.width / W, 0, 0, canvas.height / H, 0, 0);
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
    ctx.drawImage(bgLayer, 0, 0, W, H);

    let ox = 0;
    let oy = 0;
    if (shake > 0.05) {
      const amp = REDUCED_MOTION ? shake * 0.35 : shake;
      ox = Math.sin(visualT * 141) * amp;
      oy = Math.cos(visualT * 117) * amp * 0.65;
    }

    ctx.save();
    ctx.translate(ox, oy);
    drawGrid();
    drawDust();

    if (state === 'menu') {
      drawMenuScene();
    } else {
      if (state === 'playing' && shardWarning) drawShardWarning();
      drawOrbs();
      drawObstacles();
      drawParticles();
      if (shipAlive) drawShip();
      drawRings();
      drawPopups();
    }
    ctx.restore();
  }

  function update(dt) {
    visualT += dt;
    bgScroll += bgVelocity * dt;
    if (state === 'menu') updateMenu(dt);
    else if (state === 'playing') updatePlaying(dt);
    else updateOver(dt);
  }

  function frame(ts) {
    if (!lastFrameTs) lastFrameTs = ts;
    let rawDt = (ts - lastFrameTs) / 1000;
    lastFrameTs = ts;
    if (rawDt < 0) rawDt = 0;
    const dt = Math.min(rawDt, 0.05);
    if (dt > 0) update(dt);
    drawFrame();

    fpsFrames += 1;
    fpsAccum += rawDt;
    if (fpsAccum >= 0.5) {
      if (fpsAccum < 2) fpsEstimate = fpsFrames / fpsAccum;
      fpsFrames = 0;
      fpsAccum = 0;
    }
    window.requestAnimationFrame(frame);
  }

  // -------------------------------------------------------------------------
  // Wiring + boot
  // -------------------------------------------------------------------------
  ui.playBtn.addEventListener('click', startRun);
  ui.retryBtn.addEventListener('click', startRun);
  ui.soundBtn.addEventListener('click', (event) => {
    event.stopPropagation();
    toggleMute();
  });

  canvas.addEventListener('pointerdown', onPointerDown);
  window.addEventListener('pointermove', onPointerMove, { passive: false });
  window.addEventListener('pointerup', onPointerEnd);
  window.addEventListener('pointercancel', onPointerEnd);
  canvas.addEventListener('lostpointercapture', onPointerEnd);
  canvas.addEventListener('contextmenu', (event) => event.preventDefault());
  gameEl.addEventListener('touchmove', (event) => { if (event.cancelable) event.preventDefault(); }, { passive: false });
  document.addEventListener('gesturestart', (event) => event.preventDefault(), { passive: false });
  document.addEventListener('dblclick', (event) => event.preventDefault(), { passive: false });

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  window.addEventListener('blur', clearInputs);

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) clearInputs();
    lastFrameTs = 0;
    fpsFrames = 0;
    fpsAccum = 0;
  });

  if ('ResizeObserver' in window) {
    const ro = new ResizeObserver(resizeCanvas);
    ro.observe(gameEl);
  }
  window.addEventListener('resize', resizeCanvas);
  window.addEventListener('orientationchange', () => window.setTimeout(resizeCanvas, 120));

  refreshBestLabels();
  applyMuteUi();
  resizeCanvas();
  window.requestAnimationFrame(frame);

  // Optional read-only inspection hook for automated checks (?debug)
  if (new URLSearchParams(window.location.search).has('debug')) {
    window.__neonDodge = {
      get state() { return state; },
      get score() { return score; },
      get time() { return time; },
      get best() { return best; },
      get muted() { return muted; },
      get orbCount() { return orbCount; },
      get fps() { return fpsEstimate; },
      get ship() { return { x: ship.x, y: ship.y, targetX: ship.targetX, halfW: ship.halfW, height: ship.height, bank: ship.bank }; },
      get obstacles() { return obstacles.map((o) => ({ kind: o.kind, x: o.x, y: o.y, w: o.w, h: o.h, vx: o.vx || 0, vy: o.vy })); },
      get orbs() { return orbs.map((o) => ({ x: o.x, y: o.y, r: o.r })); },
      get warning() { return shardWarning ? { x: shardWarning.x, t: shardWarning.t, speed: shardWarning.speed } : null; },
      get particles() { return particles.length; },
      get size() { return { w: W, h: H, dpr, canvasW: canvas.width, canvasH: canvas.height }; },
    };
  }
})();
