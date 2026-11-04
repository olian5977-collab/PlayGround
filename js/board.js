// CHAOSSCAPES — Match-3 engine, board simulation, specials and Canvas renderer.
import { drawGem, drawTile, drawObstacle } from './art.js';
import { FX } from './effects.js';
import { audio } from './audio.js';

export const ROWS = 8;
export const COLS = 8;
const ease = (t) => 1 - Math.pow(1 - t, 3);
const easeOutBack = (t) => 1 + 2.2 * Math.pow(t - 1, 3) + 1.1 * Math.pow(t - 1, 2);
const key = (r, c) => r * COLS + c;
const parseKey = (k) => [Math.floor(k / COLS), k % COLS];
const adjacent = (a, b) => Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) === 1;
// A single action may set off at most two specials. Further specials in the
// blast are shattered harmlessly instead of starting an endless chain.
const MAX_CHAIN_SPECIALS = 2;

function mulberry32(a) {
  return function () {
    a |= 0; a = a + 0x6D2B79F5 | 0;
    let t = Math.imul(a ^ a >>> 15, 1 | a);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}

function shuffle(arr, rng = Math.random) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

let gemId = 1;

export class Board {
  constructor(canvas, game) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.game = game;
    this.fx = new FX();
    this.grid = [];
    this.busy = false;
    this.selection = null;
    this.armedPower = null;
    this.level = null;
    this.world = null;
    this.combo = 0;
    this.time = 0;
    this.last = 0;
    this.running = false;
    this.hint = null;
    this.hintUntil = 0;
    this.pointerStart = null;
    this.destroyed = false;
    this.tile = 0;
    this.origin = { x: 0, y: 0 };
    this.w = 0; this.h = 0; this.dpr = 1;
    this.startTime = 0;
    this.idleTimer = null;
    this.renderLoop = this.renderLoop.bind(this);
    this.bindInput();
    this.resizeObs = new ResizeObserver(() => this.resize());
    this.resizeObs.observe(canvas.parentElement || canvas);
    window.addEventListener('resize', () => this.resize());
    this.resize();
  }

  // ── Setup ────────────────────────────────────────────────────────
  async setup(level, world) {
    this.level = level;
    this.world = world;
    this.busy = true;
    this.selection = null;
    this.armedPower = null;
    this.combo = 0;
    this.hint = null;
    this.grid = Array.from({ length: ROWS }, () => Array.from({ length: COLS }, () => ({
      gem: null, cover: null, blocker: null
    })));
    this.colors = level.colors || 6;
    this.rng = mulberry32(level.seed || level.id * 977);
    this.fillInitial();
    this.applyLayout(level.layout);
    // Guarantee there is at least one valid move and no starting matches.
    if (!this.findHint()) this.reshuffleColors();
    // Remove any accidental starting matches.
    let guard = 0;
    while (this.findClusters().length && guard++ < 12) this.reshuffleColors();
    this.resize();
    this.start();
    this.fx = new FX();
    // Entrance animation.
    for (const row of this.grid) for (const cell of row) {
      if (cell.gem) { cell.gem.scale = 0; cell.gem.alpha = 0; }
    }
    const gems = this.allGems();
    for (let i = 0; i < gems.length; i++) {
      const g = gems[i];
      setTimeout(() => {
        if (!this.destroyed) {
          g.scale = 0.001; g.alpha = 1;
          this.tween(260, t => { g.scale = easeOutBack(Math.min(1, t)); }).catch(() => {});
          audio.unlock && this.fx.ring(this.cx(g.c + 0.5), this.cy(g.r + 0.5), 16, '#ffdf9a', 0.3, 1);
        }
      }, Math.min(600, (g.r + g.c) * 22));
    }
    await this.wait(360);
    this.busy = false;
    this.startTime = performance.now();
    this.scheduleIdleHint();
  }

  fillInitial() {
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        let color;
        let tries = 0;
        do {
          color = Math.floor(this.rng() * this.colors);
          tries++;
        } while (tries < 30 && this.wouldMatch(r, c, color));
        this.grid[r][c].gem = this.makeGem(color, r, c);
      }
    }
  }

  wouldMatch(r, c, color) {
    const g = (rr, cc) => this.grid[rr]?.[cc]?.gem;
    const a = g(r, c - 1), b = g(r, c - 2);
    if (a && b && a.color === color && b.color === color) return true;
    const d = g(r - 1, c), e = g(r - 2, c);
    if (d && e && d.color === color && e.color === color) return true;
    return false;
  }

  applyLayout(layout) {
    if (!layout || layout === 'none') return;
    const rng = this.rng;
    const cells = [];
    for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) cells.push([r, c]);
    const shuffled = shuffle([...cells], rng);
    const edge = shuffled.filter(([r, c]) => r === 0 || c === 0 || r === ROWS - 1 || c === COLS - 1);
    const centerSafe = shuffled.filter(([r, c]) => r > 1 && r < ROWS - 2 && c > 1 && c < COLS - 2);
    const used = new Set();

    const encase = (rtype, count, pool = shuffled, hp = 1) => {
      let n = 0;
      for (const [r, c] of pool) {
        if (n >= count) break;
        const id = key(r, c);
        if (used.has(id)) continue;
        const cell = this.grid[r][c];
        if (!cell.gem || cell.cover || cell.blocker) continue;
        // Leave a clear central cross for the player.
        if (r === 3 || r === 4 || c === 3 || c === 4) {
          if (rng() < 0.75) continue;
        }
        cell.cover = { kind: rtype, hp, maxHp: hp };
        used.add(id); n++;
      }
      return n;
    };
    const blocker = (kind, count, pool = shuffled, hp = 1) => {
      let n = 0;
      for (const [r, c] of pool) {
        if (n >= count) break;
        const id = key(r, c);
        if (used.has(id)) continue;
        const cell = this.grid[r][c];
        if (cell.cover || cell.blocker) continue;
        cell.gem = null;
        cell.blocker = { kind, hp, maxHp: hp };
        used.add(id); n++;
      }
      return n;
    };

    switch (layout) {
      case 'scatterIce': encase('ice', 8, shuffled); break;
      case 'iceCorners':
        encase('ice', 4, edge);
        encase('ice', 4, shuffled);
        break;
      case 'iceField': encase('ice', 16, shuffled); break;
      case 'crates': {
        blocker('crate', 6, shuffled);
        blocker('crate', 2, edge);
        break;
      }
      case 'locks':
        encase('lock', 8, shuffled, 2);
        break;
      case 'mixed':
        encase('ice', 5, shuffled);
        blocker('crate', 4, shuffled);
        encase('lock', 2, shuffled, 2);
        break;
      case 'totems':
        blocker('totem', 3, centerSafe.length ? centerSafe : shuffled, 2);
        blocker('totem', 2, edge, 2);
        encase('ice', 3, shuffled);
        break;
      case 'bossfort':
        blocker('totem', 3, centerSafe.length ? centerSafe : shuffled, 2);
        blocker('crate', 3, shuffled);
        encase('ice', 5, shuffled);
        encase('lock', 2, shuffled, 2);
        break;
      default: break;
    }
  }

  makeGem(color, r, c, special = null) {
    return { id: gemId++, color, special, r, c, rx: c, ry: r, scale: 1, alpha: 1, removing: false, spin: 0 };
  }

  allGems() {
    const list = [];
    for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
      if (this.grid[r][c].gem) list.push(this.grid[r][c].gem);
    }
    return list;
  }

  fixed(r, c) {
    const cell = this.grid[r][c];
    return !!(cell.blocker || cell.cover);
  }

  canSwap(r, c) {
    const cell = this.grid[r]?.[c];
    return !!(cell && cell.gem && !cell.cover && !cell.blocker);
  }

  // ── Rendering ────────────────────────────────────────────────────
  resize() {
    if (!this.canvas) return;
    const parent = this.canvas.parentElement;
    const rect = parent.getBoundingClientRect();
    const size = Math.max(120, Math.min(rect.width, rect.height || rect.width));
    this.dpr = Math.min(2, window.devicePixelRatio || 1);
    this.canvas.width = Math.floor(size * this.dpr);
    this.canvas.height = Math.floor(size * this.dpr);
    this.canvas.style.width = Math.floor(size) + 'px';
    this.canvas.style.height = Math.floor(size) + 'px';
    this.w = size; this.h = size;
    this.tile = size / COLS;
    this.origin = { x: 0, y: 0 };
  }

  cx(coord) { return this.origin.x + coord * this.tile; }
  cy(coord) { return this.origin.y + coord * this.tile; }
  cellCenter(r, c) { return { x: this.cx(c + 0.5), y: this.cy(r + 0.5) }; }

  start() {
    if (this.running) return;
    this.running = true;
    this.last = performance.now();
    requestAnimationFrame(this.renderLoop);
  }

  stop() { this.running = false; }

  renderLoop(now) {
    if (!this.running) return;
    const dt = Math.min(50, now - this.last) / 1000;
    this.last = now;
    this.time += dt;
    this.fx.update(dt);
    this.draw();
    requestAnimationFrame(this.renderLoop);
  }

  draw() {
    const ctx = this.ctx;
    if (!ctx) return;
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    ctx.clearRect(0, 0, this.w, this.h);
    ctx.save();
    ctx.translate(this.fx.offset.x, this.fx.offset.y);

    // Board inner glow
    const glow = ctx.createRadialGradient(this.w / 2, this.h / 2, this.w * 0.2, this.w / 2, this.h / 2, this.w * 0.7);
    glow.addColorStop(0, 'rgba(255,255,255,0)');
    glow.addColorStop(1, this.world ? this.world.palette.glow + '18' : 'rgba(255,255,255,.02)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, this.w, this.h);

    const tile = this.tile;
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        const cell = this.grid[r][c];
        const x = this.origin.x + c * tile, y = this.origin.y + r * tile;
        drawTile(ctx, x, y, tile, this.world, r, c, { time: this.time });
        if (cell.blocker) {
          this.drawBlockedTile(ctx, r, c);
          drawObstacle(ctx, x + tile / 2, y + tile / 2, tile, cell.blocker.kind, cell.blocker.hp, cell.blocker.maxHp, this.world, this.time);
          continue;
        }
        if (cell.gem) {
          const g = cell.gem;
          const cx = this.cx(g.rx + 0.5), cy = this.cy(g.ry + 0.5);
          const selected = this.selection && this.selection[0] === r && this.selection[1] === c;
          const hinted = this.hint && ((this.hint.a[0] === r && this.hint.a[1] === c) || (this.hint.b[0] === r && this.hint.b[1] === c));
          if (hinted && this.time < this.hintUntil) {
            this.fx.ring(cx, cy, tile * 0.46, '#ffe8a8', 0.1, 2);
          }
          drawGem(ctx, cx, cy, tile * 0.39, g.color, {
            special: g.special, selected, scale: g.scale, alpha: g.alpha, time: this.time,
            wobble: g.r * 0.7 + g.c,
            glow: selected ? 1 : (g.special ? 0.5 : 0),
            frozen: !!cell.cover && cell.cover.kind === 'ice',
            locked: !!cell.cover && cell.cover.kind === 'lock',
            palette: this.world ? this.world.colors : null
          });
          // remove animation shards
          if (g.removing) {
            ctx.save();
            ctx.globalAlpha = 0.35;
            ctx.strokeStyle = '#fff';
            ctx.lineWidth = 1;
            ctx.beginPath(); ctx.arc(cx, cy, tile * 0.3, 0, Math.PI * 2); ctx.stroke();
            ctx.restore();
          }
        }
      }
    }

    // Armed power targeting
    if (this.armedPower) {
      ctx.save();
      const pulse = 0.18 + Math.sin(this.time * 5) * 0.08;
      ctx.strokeStyle = `rgba(255,225,150,${0.4 + pulse})`;
      ctx.lineWidth = 2;
      ctx.setLineDash([8, 6]);
      ctx.lineDashOffset = -this.time * 30;
      ctx.strokeRect(2, 2, this.w - 4, this.h - 4);
      ctx.restore();
    }

    // Combo label rendered in DOM; FX drawn on top.
    this.fx.draw(ctx, this.w, this.h);
    ctx.restore();
  }

  drawBlockedTile(ctx, r, c) {
    const tile = this.tile;
    const x = this.origin.x + c * tile, y = this.origin.y + r * tile;
    ctx.save();
    ctx.fillStyle = 'rgba(0,0,0,.24)';
    ctx.beginPath(); ctx.roundRect ? ctx.roundRect(x + 3, y + 3, tile - 6, tile - 6, tile * 0.11) : ctx.rect(x + 3, y + 3, tile - 6, tile - 6); ctx.fill();
    ctx.restore();
  }

  // ── Interaction ─────────────────────────────────────────────────
  bindInput() {
    const toCell = (e) => {
      const rect = this.canvas.getBoundingClientRect();
      const x = (e.clientX - rect.left) * (this.w / rect.width);
      const y = (e.clientY - rect.top) * (this.h / rect.height);
      const c = Math.floor((x - this.origin.x) / this.tile);
      const r = Math.floor((y - this.origin.y) / this.tile);
      if (r < 0 || r >= ROWS || c < 0 || c >= COLS) return null;
      return [r, c];
    };
    this.canvas.addEventListener('pointerdown', (e) => {
      if (e.button !== undefined && e.button !== 0) return;
      const cell = toCell(e);
      this.pointerStart = cell;
      this.canvas.setPointerCapture?.(e.pointerId);
    });
    this.canvas.addEventListener('pointerup', (e) => {
      const end = toCell(e);
      const start = this.pointerStart;
      this.pointerStart = null;
      if (!end || this.busy || !this.game.allowInput()) return;
      if (start && (start[0] !== end[0] || start[1] !== end[1]) && adjacent(start, end)) {
        this.trySwap(start[0], start[1], end[0], end[1]);
        return;
      }
      this.handleTap(end[0], end[1]);
    });
    this.canvas.addEventListener('pointercancel', () => { this.pointerStart = null; });
    this.canvas.addEventListener('contextmenu', e => e.preventDefault());
  }

  async handleTap(r, c) {
    if (this.busy || !this.game.allowInput()) return;
    if (this.armedPower) {
      const power = this.armedPower;
      this.armedPower = null;
      this.game.firePower(power, r, c);
      return;
    }
    const cell = this.grid[r][c];
    if (!cell.gem || cell.cover || cell.blocker) {
      this.selection = null;
      audio.invalid();
      return;
    }
    // Tapping a special directly activates it.
    if (cell.gem.special && !this.selection) {
      await this.activateSpecial(r, c);
      return;
    }
    if (!this.selection) {
      this.selection = [r, c];
      audio.click();
      return;
    }
    const [sr, sc] = this.selection;
    if (sr === r && sc === c) {
      this.selection = null;
      audio.click();
      return;
    }
    if (adjacent([sr, sc], [r, c])) {
      this.selection = null;
      await this.trySwap(sr, sc, r, c);
    } else {
      this.selection = [r, c];
      audio.click();
    }
  }

  // ── Swap + cascades ─────────────────────────────────────────────
  async trySwap(r1, c1, r2, c2) {
    if (this.busy || !this.game.allowInput()) return false;
    if (!adjacent([r1, c1], [r2, c2])) return false;
    if (!this.canSwap(r1, c1) || !this.canSwap(r2, c2)) {
      audio.invalid();
      return false;
    }
    this.busy = true;
    this.clearHint();
    const cellA = this.grid[r1][c1], cellB = this.grid[r2][c2];
    const gemA = cellA.gem, gemB = cellB.gem;
    cellA.gem = gemB; cellB.gem = gemA;
    gemA.r = r2; gemA.c = c2; gemB.r = r1; gemB.c = c1;
    audio.swap();
    await Promise.all([
      this.moveGemTo(gemA, r2, c2, 160),
      this.moveGemTo(gemB, r1, c1, 160)
    ]);
    const hasSpecial = gemA.special || gemB.special;
    const matches = this.findClusters();
    if (!matches.length && !hasSpecial) {
      // Bounce back.
      cellA.gem = gemA; cellB.gem = gemB;
      gemA.r = r1; gemA.c = c1; gemB.r = r2; gemB.c = c2;
      audio.invalid();
      await Promise.all([
        this.moveGemTo(gemA, r1, c1, 160),
        this.moveGemTo(gemB, r2, c2, 160)
      ]);
      this.fx.text(this.cx(c1 + 0.5), this.cy(r1), 'No match', '#ff9c9c', 14);
      this.busy = false;
      this.scheduleIdleHint();
      return false;
    }
    this.game.onIntent('swap');
    this.game.onMatchStart();
    if (hasSpecial) {
      // Let detonate() trigger each swapped special exactly once. Adding their
      // effects here as well would double the blast and fuel runaway chains.
      const cells = new Set([key(gemA.r, gemA.c), key(gemB.r, gemB.c)]);
      await this.detonate(cells, { source: 'combo', power: 1.35, maxSpecials: MAX_CHAIN_SPECIALS });
    }
    await this.resolveCascades();
    this.busy = false;
    await this.game.onActionComplete('swap');
    return true;
  }

  addSpecialEffect(cells, special, r, c) {
    const add = (rr, cc) => {
      if (rr >= 0 && rr < ROWS && cc >= 0 && cc < COLS) cells.add(key(rr, cc));
    };
    if (special === 'rocketH') { for (let cc = 0; cc < COLS; cc++) add(r, cc); }
    else if (special === 'rocketV') { for (let rr = 0; rr < ROWS; rr++) add(rr, c); }
    else if (special === 'bomb') { for (let rr = r - 1; rr <= r + 1; rr++) for (let cc = c - 1; cc <= c + 1; cc++) add(rr, cc); }
    else if (special === 'storm') {
      add(r, c);
      const gems = this.allGems().filter(g => !(g.r === r && g.c === c));
      shuffle(gems).slice(0, 7).forEach(g => add(g.r, g.c));
    } else if (special === 'reality') {
      for (let rr = 0; rr < ROWS; rr++) for (let cc = 0; cc < COLS; cc++) add(rr, cc);
    }
  }

  findClusters() {
    const runs = [];
    // Horizontal
    for (let r = 0; r < ROWS; r++) {
      let start = 0;
      while (start < COLS) {
        const g = this.grid[r][start].gem;
        const valid = g && !this.grid[r][start].cover && !this.grid[r][start].blocker;
        if (!valid) { start++; continue; }
        let end = start + 1;
        while (end < COLS) {
          const h = this.grid[r][end].gem;
          if (!h || this.grid[r][end].cover || this.grid[r][end].blocker || h.color !== g.color) break;
          end++;
        }
        if (end - start >= 3) runs.push({ dir: 'h', r, c: start, len: end - start, color: g.color });
        start = end;
      }
    }
    // Vertical
    for (let c = 0; c < COLS; c++) {
      let start = 0;
      while (start < ROWS) {
        const g = this.grid[start][c].gem;
        const valid = g && !this.grid[start][c].cover && !this.grid[start][c].blocker;
        if (!valid) { start++; continue; }
        let end = start + 1;
        while (end < ROWS) {
          const h = this.grid[end][c].gem;
          if (!h || this.grid[end][c].cover || this.grid[end][c].blocker || h.color !== g.color) break;
          end++;
        }
        if (end - start >= 3) runs.push({ dir: 'v', r: start, c, len: end - start, color: g.color });
        start = end;
      }
    }
    if (!runs.length) return [];
    // Union runs that share a cell.
    const parent = runs.map((_, i) => i);
    const find = (i) => parent[i] === i ? i : (parent[i] = find(parent[i]));
    const union = (a, b) => { a = find(a); b = find(b); if (a !== b) parent[b] = a; };
    const runCells = runs.map(run => {
      const arr = [];
      for (let i = 0; i < run.len; i++) arr.push(run.dir === 'h' ? key(run.r, run.c + i) : key(run.r + i, run.c));
      return arr;
    });
    for (let i = 0; i < runs.length; i++) {
      for (let j = i + 1; j < runs.length; j++) {
        if (runs[i].color !== runs[j].color) continue;
        if (runs[i].dir === runs[j].dir) continue;
        if (runCells[i].some(k => runCells[j].includes(k))) union(i, j);
      }
    }
    const groups = new Map();
    runs.forEach((run, i) => {
      const root = find(i);
      if (!groups.has(root)) groups.set(root, { runs: [], cells: new Set(), color: run.color });
      const grp = groups.get(root);
      grp.runs.push(run);
      runCells[i].forEach(k => grp.cells.add(k));
    });
    return [...groups.values()].map(grp => {
      let maxH = 0, maxV = 0;
      for (const run of grp.runs) { if (run.dir === 'h') maxH = Math.max(maxH, run.len); else maxV = Math.max(maxV, run.len); }
      return { ...grp, maxH, maxV, size: grp.cells.size };
    });
  }

  specialForCluster(cluster) {
    if (cluster.maxH >= 6 || cluster.maxV >= 6 || cluster.size >= 9) return 'reality';
    if (cluster.maxH >= 5 || cluster.maxV >= 5) return 'storm';
    if (cluster.maxH >= 4 && cluster.maxV >= 4) return 'bomb';
    if (cluster.maxH >= 4) return 'rocketH';
    if (cluster.maxV >= 4) return 'rocketV';
    if (cluster.maxH >= 3 && cluster.maxV >= 3) return 'bomb';
    return null;
  }

  async resolveCascades(initialSwap = null) {
    let combo = 0;
    let guard = 0;
    while (guard++ < 30) {
      const clusters = this.findClusters();
      if (!clusters.length) break;
      combo++;
      this.combo = combo;
      this.game.onCascade(combo);
      const cellsToClear = new Set();
      const spawns = [];
      for (const cluster of clusters) {
        cluster.cells.forEach(k => cellsToClear.add(k));
        const special = this.specialForCluster(cluster);
        if (special) {
          let spawn = null;
          if (initialSwap) {
            const [r1, c1] = initialSwap;
            if (this.grid[r1]?.[c1]?.gem && cluster.cells.has(key(r1, c1))) spawn = { r: r1, c: c1 };
          }
          if (!spawn) {
            const positions = [...cluster.cells].map(parseKey);
            positions.sort((a, b) => (Math.abs(a[0] - 3.5) + Math.abs(a[1] - 3.5)) - (Math.abs(b[0] - 3.5) + Math.abs(b[1] - 3.5)));
            spawn = { r: positions[0][0], c: positions[0][1] };
          }
          spawns.push({ r: spawn.r, c: spawn.c, special, color: cluster.color });
          cellsToClear.delete(key(spawn.r, spawn.c));
        }
      }
      // Trigger any specials caught in the match.
      const triggered = await this.triggerClusterSpecials(cellsToClear, clusters);
      const info = await this.clearAndAnimate(cellsToClear, { combo, direct: false });
      this.game.onClear({ ...info, combo, triggered, source: 'match' });
      // Create specials.
      for (const spawn of spawns) this.createSpecial(spawn);
      await this.gravityAndRefill();
      this.fx.text(this.w / 2, this.h * 0.42, combo > 1 ? `CASCADE ×${combo}` : `+${info.points}`, combo > 1 ? '#ffe08a' : '#fff4d0', combo > 1 ? 24 : 18);
      await this.wait(80);
    }
    this.combo = 0;
    await this.ensurePlayable();
    return combo;
  }

  async triggerClusterSpecials(cells, clusters) {
    const triggered = [];
    const queue = [...cells];
    const processed = new Set();
    while (queue.length) {
      const k = queue.shift();
      if (processed.has(k)) continue;
      processed.add(k);
      const [r, c] = parseKey(k);
      const cell = this.grid[r]?.[c];
      const gem = cell?.gem;
      if (!gem || !gem.special) continue;
      if (triggered.length >= MAX_CHAIN_SPECIALS) continue;
      triggered.push(gem.special);
      const color = gem.color;
      const before = new Set(cells);
      this.addSpecialEffect(cells, gem.special, r, c);
      this.playSpecialEffect(gem.special, r, c, color);
      for (const nk of cells) if (!before.has(nk)) queue.push(nk);
      this.game.onSpecialTriggered(gem.special);
      await this.wait(70);
    }
    return triggered;
  }

  playSpecialEffect(special, r, c, color) {
    const { x, y } = this.cellCenter(r, c);
    const palette = this.world ? this.world.colors : ['#fff'];
    const col = palette[color % palette.length];
    if (special === 'rocketH') {
      this.fx.beam(0, y, this.w, y, '#ffb347', 13, 0.38);
      this.fx.ring(x, y, this.w * 0.4, '#ffb347', 0.4, 3);
      this.fx.shake(9, 0.28); audio.rocket();
      for (let i = 0; i < 24; i++) this.fx.burst(x, y, '#ffcf7a', 1, 1.6);
    } else if (special === 'rocketV') {
      this.fx.beam(x, 0, x, this.h, '#ffb347', 13, 0.38);
      this.fx.ring(x, y, this.h * 0.4, '#ffb347', 0.4, 3);
      this.fx.shake(9, 0.28); audio.rocket();
    } else if (special === 'bomb') {
      this.fx.burst(x, y, '#ff7a5a', 32, 2.2);
      this.fx.ring(x, y, this.tile * 3, '#ffb347', 0.5, 4);
      this.fx.smoke(x, y, 'rgba(80,30,20,.5)', 10, this.tile * 0.6);
      this.fx.shake(13, 0.35); audio.explosion(1.2);
    } else if (special === 'storm') {
      for (let i = 0; i < 7; i++) {
        const rr = Math.floor(Math.random() * ROWS), cc = Math.floor(Math.random() * COLS);
        const p = this.cellCenter(rr, cc);
        this.fx.lightning(p.x, -10, p.x, p.y, '#b9f2ff');
      }
      this.fx.shake(8, 0.35); audio.lightning();
    } else if (special === 'reality') {
      this.fx.ring(x, y, this.w * 0.7, '#fff3b0', 0.8, 5);
      this.fx.screenFlash('#fff4cc', 0.5);
      this.fx.shake(20, 0.6); audio.reality();
    }
  }

  createSpecial({ r, c, special, color }) {
    const cell = this.grid[r][c];
    if (!cell || cell.blocker) return;
    if (cell.cover) { cell.cover = null; this.game.onObstacleBreak(1, 0); }
    if (!cell.gem) cell.gem = this.makeGem(color, r, c, special);
    else { cell.gem.color = color; cell.gem.special = special; }
    cell.gem.r = r; cell.gem.c = c; cell.gem.rx = c; cell.gem.ry = r;
    cell.gem.scale = 0.3; cell.gem.alpha = 1;
    this.tween(320, t => { cell.gem.scale = easeOutBack(t); }).catch(() => {});
    const { x, y } = this.cellCenter(r, c);
    this.fx.ring(x, y, this.tile * 0.5, '#ffe8a8', 0.45, 2);
    this.fx.text(x, y - this.tile * 0.2, special.toUpperCase(), '#ffe8a8', 12);
    audio.star();
  }

  // ── Clearing ────────────────────────────────────────────────────
  async clearAndAnimate(cells, { combo = 0, direct = false, power = 1 } = {}) {
    const hitObstacles = new Set();
    let gems = 0, obstacleCount = 0, totems = 0, specials = 0, points = 0;
    const colors = [];
    const tilesToBurst = [];
    const adjacentHit = new Set();
    const removedGems = [];

    for (const k of cells) {
      const [r, c] = parseKey(k);
      const cell = this.grid[r]?.[c];
      if (!cell) continue;
      if (cell.cover) {
        if (hitObstacles.has(k)) continue;
        hitObstacles.add(k);
        cell.cover.hp -= direct ? 2 : 1;
        const { x, y } = this.cellCenter(r, c);
        this.fx.shard(x, y, '#bfefff', 5);
        if (cell.cover.hp <= 0) {
          cell.cover = null; obstacleCount++; audio.breakIce();
          this.fx.burst(x, y, '#d8f8ff', 14, 1.2);
          this.fx.shake(3, 0.15);
        } else { audio.breakIce(); }
        continue;
      }
      if (cell.blocker) {
        if (hitObstacles.has(k)) continue;
        hitObstacles.add(k);
        cell.blocker.hp -= direct ? 2 : 1;
        const { x, y } = this.cellCenter(r, c);
        this.fx.shake(4, 0.16); audio.crack();
        this.fx.shard(x, y, cell.blocker.kind === 'totem' ? (this.world?.palette.glow || '#c48bff') : '#b07a45', 7);
        if (cell.blocker.hp <= 0) {
          const wasTotem = cell.blocker.kind === 'totem';
          if (wasTotem) totems++;
          cell.blocker = null; obstacleCount++;
          this.fx.burst(x, y, wasTotem ? (this.world?.palette.glow || '#d06bff') : '#b07a45', 22, 1.6);
          this.fx.smoke(x, y, 'rgba(40,28,20,.5)', 6, this.tile * 0.4);
          audio.explosion(0.8);
        }
        continue;
      }
      const gem = cell.gem;
      if (!gem) continue;
      if (gem.removing) continue;
      gems++;
      colors.push(gem.color);
      if (gem.special) specials++;
      points += 60 + combo * 25;
      gem.removing = true;
      removedGems.push({ gem, r, c });
      const { x, y } = this.cellCenter(gem.rx + 0.5, gem.ry + 0.5);
      tilesToBurst.push([x, y, gem.color]);
      // Adjacent obstacles crack too.
      for (const [dr, dc] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const rr = r + dr, cc = c + dc;
        if (rr < 0 || rr >= ROWS || cc < 0 || cc >= COLS) continue;
        const other = this.grid[rr][cc];
        if ((other.cover || other.blocker) && !hitObstacles.has(key(rr, cc))) {
          adjacentHit.add(key(rr, cc));
        }
      }
    }

    // Apply adjacent obstacle damage after counting direct hits.
    for (const k of adjacentHit) {
      if (hitObstacles.has(k)) continue;
      const [r, c] = parseKey(k);
      const cell = this.grid[r][c];
      if (!cell) continue;
      const { x, y } = this.cellCenter(r, c);
      if (cell.cover) {
        cell.cover.hp -= 1; hitObstacles.add(k);
        this.fx.shard(x, y, '#bfefff', 4);
        if (cell.cover.hp <= 0) {
          cell.cover = null; obstacleCount++;
          this.fx.burst(x, y, '#d8f8ff', 10, 1.1); audio.breakIce(); this.fx.shake(2, 0.12);
        } else audio.breakIce();
      } else if (cell.blocker) {
        cell.blocker.hp -= 1; hitObstacles.add(k);
        this.fx.shard(x, y, '#b07a45', 5); audio.crack();
        if (cell.blocker.hp <= 0) {
          const wasTotem = cell.blocker.kind === 'totem';
          if (wasTotem) totems++;
          cell.blocker = null; obstacleCount++;
          this.fx.burst(x, y, wasTotem ? '#d06bff' : '#b07a45', 18, 1.4);
          audio.explosion(0.7);
        }
      }
    }

    if (gems === 0 && obstacleCount === 0) return { gems: 0, obstacles: 0, totems: 0, points: 0, colors, specials };

    // Burst visuals and sound.
    for (const [x, y, color] of tilesToBurst) {
      const palette = this.world ? this.world.colors : null;
      const col = palette ? palette[color % palette.length] : '#fff';
      this.fx.burst(x, y, col, 12 + combo * 2, 1 + combo * 0.08);
      this.fx.shard(x, y, col, 2);
    }
    const palette = this.world ? this.world.colors : ['#fff'];
    if (gems) {
      audio.match(combo);
      const first = palette[colors[0] % palette.length];
      this.fx.ring(this.w / 2, this.h / 2, this.w * 0.25, first, 0.3, 1.5);
    }
    if (obstacleCount) this.game.onObstacleBreak(obstacleCount, totems);
    else if (totems) this.game.onTotemDestroyed(totems);

    // Shrink out
    await this.tween(190, t => {
      for (const { gem } of removedGems) {
        gem.scale = 1 - ease(t) * 1.01;
        gem.alpha = 1 - t * 0.7;
        gem.spin = t * 0.8;
      }
    });
    for (const { gem } of removedGems) gem.alpha = 0;
    for (const k of cells) {
      const [r, c] = parseKey(k);
      const cell = this.grid[r]?.[c];
      if (cell?.gem?.removing) { cell.gem.removing = false; cell.gem = null; }
    }
    // Obstacles in cell set destroyed fully remain removed above.
    return { gems, obstacles: obstacleCount, totems, points, colors, specials };
  }

  createSpecialFromCell(r, c, special, color) { this.createSpecial({ r, c, special, color }); }

  async detonate(cells, { source = 'special', power = 1, delay = 0, maxSpecials = MAX_CHAIN_SPECIALS } = {}) {
    if (delay) await this.wait(delay);
    const triggered = [];
    const queue = [...cells];
    const processed = new Set();
    while (queue.length) {
      const k = queue.shift();
      if (processed.has(k)) continue;
      processed.add(k);
      const [r, c] = parseKey(k);
      const gem = this.grid[r]?.[c]?.gem;
      if (gem?.special && triggered.length < maxSpecials) {
        triggered.push(gem.special);
        const before = new Set(cells);
        this.addSpecialEffect(cells, gem.special, r, c);
        this.playSpecialEffect(gem.special, r, c, gem.color);
        for (const nk of cells) if (!before.has(nk)) queue.push(nk);
        this.game.onSpecialTriggered(gem.special);
      }
    }
    const info = await this.clearAndAnimate(cells, { direct: true, power });
    this.game.onClear({ ...info, combo: 1, triggered, source });
    return info;
  }

  async gravityAndRefill() {
    const movements = [];
    const fresh = [];
    for (let c = 0; c < COLS; c++) {
      let top = 0;
      while (top < ROWS) {
        // find segment [top, bottom] of non-fixed cells
        while (top < ROWS && this.fixed(top, c)) top++;
        if (top >= ROWS) break;
        let bottom = top;
        while (bottom + 1 < ROWS && !this.fixed(bottom + 1, c)) bottom++;
        // collect gems in segment
        const gems = [];
        for (let r = bottom; r >= top; r--) {
          const g = this.grid[r][c].gem;
          if (g) { gems.push({ gem: g, from: r }); this.grid[r][c].gem = null; }
        }
        let write = bottom;
        for (const { gem, from } of gems) {
          const cell = this.grid[write][c];
          cell.gem = gem;
          gem.r = write; gem.c = c;
          if (from !== write) movements.push({ gem, from, to: write });
          else { gem.ry = write; gem.rx = c; }
          write--;
        }
        const empties = [];
        for (let r = write; r >= top; r--) empties.push(r);
        for (const r of empties) {
          const gem = this.makeGem(Math.floor(Math.random() * this.colors), r, c);
          gem.ry = top - 1 - (empties.length - (r - top));
          gem.rx = c;
          gem.scale = 0.6;
          this.grid[r][c].gem = gem;
          fresh.push({ gem, to: r });
        }
        top = bottom + 1;
      }
    }
    // Animate movers.
    if (movements.length || fresh.length) {
      const start = new Map();
      for (const m of movements) start.set(m.gem, m.gem.ry);
      for (const f of fresh) start.set(f.gem, f.gem.ry);
      for (const m of movements) m.gem.ry = start.get(m.gem);
      await this.tween(250, t => {
        for (const m of movements) m.gem.ry = start.get(m.gem) + (m.to - start.get(m.gem)) * ease(t);
        for (const f of fresh) {
          f.gem.ry = start.get(f.gem) + (f.to - start.get(f.gem)) * ease(t);
          f.gem.scale = 0.6 + 0.4 * ease(t);
        }
      });
      for (const m of movements) { m.gem.ry = m.to; m.gem.rx = m.gem.c; }
      for (const f of fresh) { f.gem.ry = f.to; f.gem.scale = 1; f.gem.rx = f.gem.c; }
    }
  }

  async ensurePlayable() {
    if (this.findHint()) return;
    this.fx.text(this.w / 2, this.h / 2, 'NO MOVES — RESHUFFLE', '#ffe7a6', 22);
    await this.wait(450);
    this.reshuffleColors(true);
    await this.wait(300);
    const clusters = this.findClusters();
    if (clusters.length) await this.resolveCascades();
    if (!this.findHint()) this.reshuffleColors(true);
  }

  reshuffleColors(animated = false) {
    const gems = [];
    for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
      const cell = this.grid[r][c];
      if (cell.gem && !cell.cover && !cell.blocker) gems.push({ cell, r, c });
    }
    const data = gems.map(g => ({ color: g.cell.gem.color, special: g.cell.gem.special }));
    shuffle(data);
    for (let i = 0; i < gems.length; i++) {
      const g = gems[i].cell.gem;
      g.color = data[i].color;
      g.special = data[i].special;
      if (animated) {
        g.scale = 0.2;
        this.tween(300 + Math.random() * 200, t => { g.scale = 0.2 + 0.8 * easeOutBack(t); }).catch(() => {});
      }
    }
    const { x, y } = { x: this.w / 2, y: this.h / 2 };
    this.fx.ring(x, y, this.w * 0.55, '#ffe8a8', 0.6, 3);
    this.fx.shake(5, 0.3);
    audio.shock = true;
  }

  // ── Public actions ──────────────────────────────────────────────
  async activateSpecial(r, c) {
    const cell = this.grid[r]?.[c];
    if (!cell?.gem?.special || cell.cover || cell.blocker || this.busy) return;
    if (!this.game.allowInput()) return;
    this.busy = true;
    this.game.onIntent('special');
    this.game.onMatchStart();
    const special = cell.gem.special;
    const color = cell.gem.color;
    const cells = new Set([key(r, c)]);
    this.addSpecialEffect(cells, special, r, c);
    this.playSpecialEffect(special, r, c, color);
    this.game.onSpecialTriggered(special);
    await this.wait(120);
    const info = await this.clearAndAnimate(cells, { direct: true, power: 1.2 });
    this.game.onClear({ ...info, combo: 1, triggered: [special], source: 'tap-special' });
    await this.gravityAndRefill();
    await this.resolveCascades();
    this.busy = false;
    await this.game.onActionComplete('special');
  }

  async usePower(type, r, c) {
    if (this.busy) return false;
    this.busy = true;
    this.selection = null;
    this.clearHint();
    this.game.onMatchStart();
    const cells = new Set();
    const add = (rr, cc) => { if (rr >= 0 && rr < ROWS && cc >= 0 && cc < COLS) cells.add(key(rr, cc)); };
    const addArea = (rr, cc, radius = 1) => {
      for (let a = rr - radius; a <= rr + radius; a++) {
        for (let b = cc - radius; b <= cc + radius; b++) add(a, b);
      }
    };
    const center = this.cellCenter(r, c);

    if (type === 'rocket') {
      // One row only. The rocket is a precision tool, not a chain starter.
      for (let cc = 0; cc < COLS; cc++) add(r, cc);
      this.fx.beam(0, center.y, this.w, center.y, '#ffb347', 20, 0.6);
      this.fx.ring(center.x, center.y, this.w * 0.6, '#ffb347', 0.55, 4);
      this.fx.shake(12, 0.4); this.fx.screenFlash('#ffb347', 0.2);
      audio.rocket();
    } else if (type === 'mega') {
      // Compact 3x3 crater. Big visuals, but position decides what it hits.
      addArea(r, c, 1);
      this.fx.burst(center.x, center.y, '#ff7a5a', 48, 2.6);
      this.fx.ring(center.x, center.y, this.tile * 2.5, '#ff4d6d', 0.8, 6);
      this.fx.ring(center.x, center.y, this.tile * 4.2, '#ffb347', 0.7, 2);
      this.fx.smoke(center.x, center.y, 'rgba(70,20,20,.55)', 14, this.tile * 0.8);
      this.fx.shake(18, 0.6); this.fx.screenFlash('#ff8a5a', 0.32);
      audio.explosion(1.6);
    } else if (type === 'lightning') {
      // Six targets total: the aimed tile plus five scattered bolts.
      const targets = this.allGems().filter(g => !(g.r === r && g.c === c));
      shuffle(targets);
      const chosen = targets.slice(0, 5);
      add(r, c);
      for (const g of chosen) add(g.r, g.c);
      for (const [rr, cc] of [[r, c], ...chosen.map(g => [g.r, g.c])]) {
        const p = this.cellCenter(rr, cc);
        this.fx.lightning(p.x, -20, p.x, p.y, '#b9f2ff');
        this.fx.burst(p.x, p.y, '#9fe8ff', 8, 1.3);
      }
      this.fx.shake(12, 0.55); this.fx.screenFlash('#bfefff', 0.28);
      audio.lightning();
    } else if (type === 'blackhole') {
      // A 3x3 collapse with a wider visual pull. Nothing beyond the well is cleared.
      addArea(r, c, 1);
      for (const g of this.allGems()) {
        const d = Math.hypot(g.r - r, g.c - c);
        if (d > 0.5 && d < 3.2) {
          const p = this.cellCenter(g.r, g.c);
          this.fx.ring(p.x, p.y, this.tile * 0.4, '#b48cff', 0.3, 1);
        }
      }
      this.fx.ring(center.x, center.y, this.tile * 3.5, '#b48cff', 1.1, 5);
      this.fx.ring(center.x, center.y, this.tile * 2.2, '#ff6fd8', 0.9, 3);
      this.fx.screenFlash('#b48cff', 0.38);
      this.fx.shake(14, 0.7);
      audio.blackhole();
      await this.wait(320);
    } else if (type === 'meteor') {
      // One heavy 3x3 impact plus two stray single-tile impacts nearby.
      const impacts = [{ r, c, radius: 1 }];
      const used = new Set([key(r, c)]);
      const nearby = this.allGems().filter(g => {
        if (Math.abs(g.r - r) <= 1 && Math.abs(g.c - c) <= 1) return false;
        return Math.max(Math.abs(g.r - r), Math.abs(g.c - c)) <= 2;
      });
      shuffle(nearby);
      for (const g of nearby) {
        if (impacts.length >= 3) break;
        impacts.push({ r: g.r, c: g.c, radius: 0 });
        used.add(key(g.r, g.c));
      }
      if (impacts.length < 3) {
        const free = this.allGems().filter(g => !used.has(key(g.r, g.c)) &&
          !(Math.abs(g.r - r) <= 1 && Math.abs(g.c - c) <= 1));
        shuffle(free);
        for (const g of free) {
          if (impacts.length >= 3) break;
          impacts.push({ r: g.r, c: g.c, radius: 0 });
          used.add(key(g.r, g.c));
        }
      }
      for (const imp of impacts) addArea(imp.r, imp.c, imp.radius);
      impacts.forEach((imp, i) => {
        const p = this.cellCenter(imp.r, imp.c);
        this.fx.beam(p.x + 80, -80, p.x, p.y, '#ff7a3c', 10, 0.5);
        setTimeout(() => {
          if (this.destroyed) return;
          this.fx.burst(p.x, p.y, '#ff9a5a', imp.radius ? 34 : 20, imp.radius ? 2.4 : 1.8);
          this.fx.ring(p.x, p.y, this.tile * (imp.radius ? 2.8 : 1.6), '#ff7a3c', 0.6, imp.radius ? 5 : 3);
          this.fx.shake(imp.radius ? 14 : 8, 0.35);
          audio.meteor();
        }, i * 160);
      });
      this.fx.screenFlash('#ffbf8a', 0.3);
      await this.wait(520);
    } else if (type === 'reality') {
      for (let rr = 0; rr < ROWS; rr++) for (let cc = 0; cc < COLS; cc++) add(rr, cc);
      for (let i = 0; i < 5; i++) this.fx.ring(this.w / 2, this.h / 2, this.w * (0.25 + i * 0.15), i % 2 ? '#ffe08a' : '#ffffff', 0.9 + i * 0.08, 4);
      this.fx.burst(this.w / 2, this.h / 2, '#fff3b0', 90, 3);
      this.fx.screenFlash('#fff8dd', 0.75);
      this.fx.shake(26, 1);
      audio.reality();
      await this.wait(650);
    }

    // Direct impact damage is intentionally modest. Bosses take most of their
    // damage from sustained matching, not from one button press.
    this.game.onBossAbilityDamage(type, cells.size);

    const info = await this.clearAndAnimate(cells, { direct: true, power: { rocket: 1.2, mega: 2, lightning: 1, blackhole: 2, meteor: 2.4, reality: 4 }[type] || 1 });
    this.game.onClear({ ...info, combo: 1, triggered: [], source: type });
    this.game.onPowerImpact(type, info);
    await this.gravityAndRefill();
    await this.resolveCascades();
    this.busy = false;
    await this.game.onActionComplete('power', type);
    return true;
  }

  // ── Boss board attacks ──────────────────────────────────────────
  async attack(ops, label = '') {
    if (this.busy) return;
    this.busy = true;
    const affected = [];
    // Freeze / lock existing gems.
    const coverCells = (kind, count, hp = 1) => {
      const cands = this.allGems()
        .filter(g => !this.grid[g.r][g.c].cover && !this.grid[g.r][g.c].blocker && !g.removing)
        .sort(() => Math.random() - 0.5);
      let n = 0;
      for (const g of cands) {
        if (n >= count) break;
        this.grid[g.r][g.c].cover = { kind, hp, maxHp: hp };
        const p = this.cellCenter(g.r, g.c);
        this.fx.shard(p.x, p.y, kind === 'ice' ? '#bff4ff' : '#ffcf6b', 7);
        this.fx.ring(p.x, p.y, this.tile * 0.45, kind === 'ice' ? '#7fdcff' : '#ffcf6b', 0.4, 2);
        affected.push([g.r, g.c]);
        n++;
      }
      if (n) { audio.freeze(); this.fx.shake(6, 0.35); }
    };
    const spawnBlockers = (kind, count, hp = 1) => {
      const cands = [];
      for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
        const cell = this.grid[r][c];
        if (!cell.cover && !cell.blocker && (!cell.gem || Math.random() < 0.35)) cands.push([r, c]);
      }
      shuffle(cands);
      let n = 0;
      for (const [r, c] of cands) {
        if (n >= count) break;
        const cell = this.grid[r][c];
        if (cell.blocker) continue;
        cell.gem = null; cell.cover = null;
        cell.blocker = { kind, hp, maxHp: hp };
        const p = this.cellCenter(r, c);
        this.fx.burst(p.x, p.y, kind === 'totem' ? (this.world?.palette.glow || '#c48bff') : '#b07a45', 16, 1.4);
        this.fx.ring(p.x, p.y, this.tile * 0.5, '#ffde9a', 0.4, 2);
        affected.push([r, c]); n++;
      }
      if (n) { audio.crack(); this.fx.shake(7, 0.35); }
    };

    if (ops.freeze) coverCells('ice', ops.freeze, 1);
    if (ops.lock) coverCells('lock', ops.lock, 2);
    if (ops.crate) spawnBlockers('crate', ops.crate, 1);
    if (ops.totem) spawnBlockers('totem', ops.totem, 2);
    if (ops.consume) {
      const gems = shuffle(this.allGems().filter(g => !this.grid[g.r][g.c].cover));
      const chosen = gems.slice(0, ops.consume);
      for (const g of chosen) {
        const p = this.cellCenter(g.r, g.c);
        this.fx.burst(p.x, p.y, '#c78bff', 12, 1.3);
        this.fx.ring(p.x, p.y, this.tile * 0.5, '#b56bff', 0.4, 2);
        this.grid[g.r][g.c].gem = null;
      }
      if (chosen.length) { audio.blackhole(); this.fx.screenFlash('#b56bff', 0.22); }
      await this.wait(260);
    }
    if (ops.drain) {
      const palette = this.world?.colors || [];
      const colors = [...new Set(this.allGems().map(g => g.color))];
      const color = colors[Math.floor(Math.random() * colors.length)];
      const chosen = this.allGems().filter(g => g.color === color && !this.grid[g.r][g.c].cover);
      for (const g of chosen) {
        const p = this.cellCenter(g.r, g.c);
        this.fx.burst(p.x, p.y, palette[color] || '#fff', 9, 1.2);
        this.grid[g.r][g.c].gem = null;
      }
      if (chosen.length) { audio.lightning(); this.fx.screenFlash(palette[color] || '#fff', 0.25); }
      await this.wait(300);
    }
    if (ops.shuffle) {
      this.reshuffleColors(true);
      audio.blackhole();
      await this.wait(500);
    }
    await this.gravityAndRefill();
    if (ops.consume || ops.drain) await this.resolveCascades();
    // Never leave the player without a move after an attack.
    if (!this.findHint()) this.reshuffleColors(true);
    if (label) this.fx.banner(this.w / 2, this.h * 0.2, label, '#ffb3b3', 20);
    this.fx.shake(8, 0.4);
    this.busy = false;
    await this.wait(200);
  }

  // ── Utility ─────────────────────────────────────────────────────
  findHint() {
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        for (const [dr, dc] of [[1, 0], [0, 1]]) {
          const rr = r + dr, cc = c + dc;
          if (rr >= ROWS || cc >= COLS) continue;
          if (!this.canSwap(r, c) || !this.canSwap(rr, cc)) continue;
          const a = this.grid[r][c].gem, b = this.grid[rr][cc].gem;
          if (a.special || b.special) return { a: [r, c], b: [rr, cc] };
          // swap colors quickly
          const ac = a.color, bc = b.color;
          a.color = bc; b.color = ac;
          const has = this.findClusters().length > 0;
          a.color = ac; b.color = bc;
          if (has) return { a: [r, c], b: [rr, cc] };
        }
      }
    }
    return null;
  }

  showHint() {
    const hint = this.findHint();
    if (!hint) { this.reshuffleColors(true); return; }
    this.hint = hint;
    this.hintUntil = this.time + 2.8;
    const p = this.cellCenter(hint.a[0], hint.a[1]);
    this.fx.text(p.x, p.y - this.tile * 0.45, 'TRY HERE', '#ffe8a8', 12);
    audio.click();
  }

  scheduleIdleHint() {
    clearTimeout(this.idleTimer);
    this.idleTimer = setTimeout(() => {
      if (!this.busy && this.game?.allowInput?.() && !this.hint) {
        this.hint = this.findHint();
        this.hintUntil = this.time + 3;
      }
    }, 7000);
  }

  clearHint() { this.hint = null; clearTimeout(this.idleTimer); }

  countObstacles() {
    let n = 0;
    for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
      const cell = this.grid[r][c];
      if (cell.cover) n++;
      if (cell.blocker) n++;
    }
    return n;
  }

  countTotems() {
    let n = 0;
    for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
      if (this.grid[r][c].blocker?.kind === 'totem') n++;
    }
    return n;
  }

  tween(duration, fn) {
    return new Promise((resolve) => {
      const start = performance.now();
      const step = (now) => {
        const t = Math.min(1, (now - start) / duration);
        try { fn(t); } catch (e) { console.warn(e); }
        if (t < 1) requestAnimationFrame(step);
        else resolve();
      };
      requestAnimationFrame(step);
    });
  }

  wait(ms) { return new Promise(r => setTimeout(r, ms)); }

  moveGemTo(gem, r, c, ms = 180) {
    const fromX = gem.rx, fromY = gem.ry;
    return this.tween(ms, t => {
      gem.rx = fromX + (c - fromX) * ease(t);
      gem.ry = fromY + (r - fromY) * ease(t);
    }).then(() => { gem.rx = c; gem.ry = r; });
  }

  /** Used by automated tests. */
  debugState() {
    return {
      busy: this.busy,
      moves: this.game?.moves,
      score: this.game?.score,
      obstacles: this.countObstacles(),
      totems: this.countTotems(),
      hint: this.findHint(),
      grid: this.grid.map(row => row.map(cell => ({
        color: cell.gem?.color ?? null,
        special: cell.gem?.special ?? null,
        cover: cell.cover?.kind ?? null,
        blocker: cell.blocker?.kind ?? null
      })))
    };
  }
}
