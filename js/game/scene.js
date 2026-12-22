/* Happy Farm: Ultimate Farmer — canvas scene: rendering, menu diorama, hit-testing & pointer input */
(function () {
  'use strict';
  const HF = (window.HF = window.HF || {});
  const A = HF.Art;
  const U = HF.Utils;
  const C = HF.Catalog;
  const Ly = HF.Layout;
  const t = (s, v) => HF.t(s, v);

  const W = Ly.WORLD.w, H = Ly.WORLD.h;

  let app = null;
  let canvas = null;
  let ctx = null;
  let bg = null;
  const ripples = [];
  let hover = null;

  const MENU_ANIMALS = [
    { type: 'chicken', ax: 1010, ay: 476, rx: 44, ry: 16, speed: 0.42, ph: 0.3 },
    { type: 'duck', ax: 1082, ay: 548, rx: 34, ry: 14, speed: -0.34, ph: 1.2 },
    { type: 'rabbit', ax: 1040, ay: 662, rx: 40, ry: 14, speed: 0.5, ph: 2.3 },
    { type: 'cow', ax: 1110, ay: 606, rx: 24, ry: 10, speed: 0.22, ph: 3.0 },
    { type: 'sheep', ax: 1052, ay: 416, rx: 44, ry: 14, speed: -0.3, ph: 4.1 },
    { type: 'pig', ax: 960, ay: 610, rx: 22, ry: 8, speed: 0.28, ph: 5.2 },
  ];

  let menuMocks = null;

  function buildMenuMocks() {
    const buildings = {};
    const jobsByKey = {
      mill: { recipe: 'flour', output: 'flour', total: 8, remaining: 5.2 },
      bakery: { recipe: 'bread', output: 'bread', total: 10, remaining: 4.5 },
      cheese: { recipe: 'cheese', output: 'cheese', total: 10, remaining: 6.8 },
      textile: { recipe: 'fabric', output: 'fabric', total: 10, remaining: 3.4 },
      packaging: { recipe: 'gift_box', output: 'gift_box', total: 16, remaining: 9.2 },
    };
    C.BUILDING_ORDER.forEach((key, i) => {
      const working = i !== 1;
      buildings[key] = {
        type: key,
        level: 2 + (i % 3),
        jobs: working ? [jobsByKey[key]] : [],
        output: i === 1 ? ['bread', 'bread'] : (i === 3 ? ['fabric'] : []),
        anim: i * 1.37,
      };
    });
    menuMocks = {
      buildings,
      state: {
        currentLevel: 60,
        farm: {
          upgrades: { cages: 2, storage: 3, market: 2, sprinkler: 2, hay: 2 },
          cageBears: [{ variant: 0, id: 'mb1' }, { variant: 2, id: 'mb2' }, { variant: 1, id: 'mb3' }],
          inventory: { bread: 3, cheese: 2, egg: 4, milk: 2 },
          animals: [],
          buildings,
        },
      },
      truck: { status: 'idle', cargo: ['bread', 'egg', 'egg', 'cheese'], loadQueue: [], loadTimer: 0, timer: 0, total: 0 },
    };
  }

  /* ───────────── init / sizing ───────────── */
  function init(application) {
    app = application;
    canvas = app.canvas;
    ctx = app.ctx;
    bg = A.buildBackground();
    app.bgCanvas = bg;
    buildMenuMocks();
    app.floats = app.floats || [];

    canvas.addEventListener('pointerdown', onPointerDown);
    canvas.addEventListener('pointermove', onPointerMove);
    canvas.addEventListener('pointerleave', () => { hover = null; if (canvas) canvas.style.cursor = 'default'; });
    canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  }

  function resizeBacking() {
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const q = app.profile ? app.profile.settings.quality : 'high';
    const dprCap = q === 'low' ? 1 : q === 'medium' ? 1.35 : 2;
    let dpr = Math.min(window.devicePixelRatio || 1, dprCap);
    // Cap the backing store so low-end devices stay smooth on very large canvases.
    if (rect.width > 0) dpr = Math.min(dpr, 2560 / rect.width);
    dpr = Math.max(0.75, dpr);
    const bw = Math.max(320, Math.round(rect.width * dpr) || 1600);
    const bh = Math.max(180, Math.round(rect.height * dpr) || 900);
    if (canvas.width !== bw || canvas.height !== bh) {
      canvas.width = bw;
      canvas.height = bh;
    }
  }

  function logicalPoint(e) {
    const r = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - r.left) / Math.max(1, r.width)) * W,
      y: ((e.clientY - r.top) / Math.max(1, r.height)) * H,
    };
  }

  function onPointerDown(e) {
    if (e.button !== undefined && e.button !== 0) return;
    if (app.screen !== 'game') return;
    e.preventDefault();
    const p = logicalPoint(e);
    ripples.push({ x: p.x, y: p.y, start: performance.now() / 1000 });
    if (ripples.length > 6) ripples.shift();
    if (app.audio) app.audio.unlock();
    const hit = hitTest(p.x, p.y);
    if (hit) app.onSceneTap(hit, p);
  }

  function onPointerMove(e) {
    if (app.screen !== 'game' || e.pointerType === 'touch') return;
    const p = logicalPoint(e);
    hover = hitTest(p.x, p.y);
    canvas.style.cursor = hover ? 'pointer' : 'default';
  }

  /* ───────────── hit testing ───────────── */
  function pointInRect(x, y, rx, ry, rw, rh) {
    return x >= rx && x <= rx + rw && y >= ry && y <= ry + rh;
  }

  function hitTest(x, y) {
    const st = app.profile;
    const rt = st && st.activeLevel;
    if (!rt) return null;
    const farm = st.farm;
    let best = null;
    let bd = Infinity;

    // 1. Ground products (nearest wins)
    for (const g of rt.groundProducts) {
      const cx = g.x, cy = g.y - 12;
      const d = Math.hypot(x - cx, y - cy);
      if (d < 34 && d < bd) { bd = d; best = { type: 'product', id: g.id }; }
    }
    if (best) return best;

    // 2. Bears (ellipse around the body)
    for (const b of rt.bears) {
      const cx = b.x, cy = b.y - 54;
      const nx = (x - cx) / 58, ny = (y - cy) / 70;
      const d = nx * nx + ny * ny;
      if (d <= 1 && d < bd) {
        bd = d;
        best = { type: 'bear', id: b.id };
      }
    }
    if (best) return best;

    // 3. Animals (skip carried ones — they are rescued by tapping the bear)
    for (const a of farm.animals) {
      if (a.state === 'carried') continue;
      const cx = a.x, cy = a.y - 28;
      const nx = (x - cx) / 42, ny = (y - cy) / 46;
      const d = nx * nx + ny * ny;
      if (d <= 1 && d < bd) {
        bd = d;
        best = { type: 'animal', id: a.id };
      }
    }
    if (best) return best;

    // 4. Crop plots
    for (let i = 0; i < farm.plots.length; i++) {
      const r = Ly.plotRect(i);
      if (pointInRect(x, y, r.x - 3, r.y - 3, r.w + 6, r.h + 6)) {
        return { type: 'plot', index: i };
      }
    }

    // 5. Factory slots + 6. Cage pen (drawn in front near the top)
    for (const s of Ly.FACTORY_SLOTS) {
      if (pointInRect(x, y, s.cx - 88, s.baseY - 152, 176, 166)) return { type: 'factory', key: s.key };
    }
    if (pointInRect(x, y, Ly.CAGE.x - 8, Ly.CAGE.y - 16, Ly.CAGE.w + 16, Ly.CAGE.h + 16)) return { type: 'cage' };

    // 7. Truck pad
    if (pointInRect(x, y, Ly.TRUCK.x - 4, Ly.TRUCK.y - 8, Ly.TRUCK.w + 12, Ly.TRUCK.h + 8)) return { type: 'truck' };

    // 8. Well
    if (pointInRect(x, y, Ly.WELL.cx - 60, Ly.WELL.cy - 122, 120, 162)) return { type: 'well' };

    // 9. Barn
    if (pointInRect(x, y, Ly.BARN.x, Ly.BARN.y, Ly.BARN.w, Ly.BARN.h)) return { type: 'barn' };

    return null;
  }

  /* ───────────── shared overlays ───────────── */
  function drawHover(ctx, h, time) {
    if (!h || app.screen !== 'game') return;
    ctx.save();
    ctx.globalAlpha = 0.55 + Math.sin(time * 5) * 0.12;
    ctx.strokeStyle = '#fff6cf';
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    if (h.type === 'plot') {
      const r = Ly.plotRect(h.index);
      A.rr(ctx, r.x + 2, r.y + 2, r.w - 4, r.h - 4, 11);
      ctx.stroke();
    } else if (h.type === 'factory') {
      const s = Ly.SLOT_BY_KEY[h.key];
      A.rr(ctx, s.cx - 84, s.baseY - 136, 168, 136, 16);
      ctx.stroke();
    } else if (h.type === 'cage') {
      A.rr(ctx, Ly.CAGE.x - 4, Ly.CAGE.y - 2, Ly.CAGE.w + 8, Ly.CAGE.h + 2, 14);
      ctx.stroke();
    } else {
      let cx = 800, cy = 450, rx = 46, ry = 46;
      if (h.type === 'well') { cx = Ly.WELL.cx; cy = Ly.WELL.cy - 30; rx = 62; ry = 86; }
      else if (h.type === 'truck') { cx = Ly.TRUCK.cx; cy = Ly.TRUCK.y + Ly.TRUCK.h / 2; rx = 130; ry = 84; rx = 129; A.rr(ctx, Ly.TRUCK.x - 2, Ly.TRUCK.y - 2, Ly.TRUCK.w + 4, Ly.TRUCK.h + 4, 20); ctx.stroke(); ctx.restore(); return; }
      else if (h.type === 'barn') { cx = Ly.BARN.x + Ly.BARN.w / 2; cy = Ly.BARN.y + Ly.BARN.h / 2; rx = Ly.BARN.w / 2; ry = Ly.BARN.h / 2; A.rr(ctx, Ly.BARN.x + 2, Ly.BARN.y + 2, Ly.BARN.w - 4, Ly.BARN.h - 4, 18); ctx.stroke(); ctx.restore(); return; }
      A.ell(ctx, cx, cy, rx, ry);
      ctx.stroke();
    }
    ctx.restore();
  }

  /* ───────────── menu diorama ───────────── */
  function drawMenuScene(time) {
    // built factories
    for (const slot of Ly.FACTORY_SLOTS) {
      const b = menuMocks.buildings[slot.key];
      A.drawFactorySlot(ctx, slot, b, time, menuMocks.state);
    }
    for (const slot of Ly.FACTORY_SLOTS) {
      const b = menuMocks.buildings[slot.key];
      if (b) A.drawFactoryBubble(ctx, slot, b, time);
    }
    // cage pen with bears
    A.drawCagePen(ctx, menuMocks.state, time);
    // parked delivery truck
    A.drawTruck(ctx, Ly.TRUCK.parkX, Ly.TRUCK.parkY, time, menuMocks.truck, {
      capacity: C.truckCapacity(menuMocks.state.farm.upgrades.truckCap || 0), moving: false, dir: 1, puff: true,
    });
    // strolling animals on the sunny meadow side
    const list = MENU_ANIMALS.map((m, i) => {
      const a = time * m.speed + m.ph;
      return Object.assign({}, m, {
        x: m.ax + Math.sin(a) * m.rx,
        y: m.ay + Math.cos(a * 1.6) * m.ry,
        dir: Math.cos(a) * m.speed >= 0 ? 1 : -1,
        phase: time * 1.5 + i * 1.7,
      });
    }).sort((p, q) => p.y - q.y);
    for (const a of list) {
      A.drawAnimal(ctx, a.type, { x: a.x, y: a.y, dir: a.dir, scale: 0.86, state: 'hungry', phase: a.phase, moving: true });
      // feed cue bubble to make the diorama feel alive
      const feed = C.ANIMALS[a.type].feed;
      ctx.save();
      ctx.globalAlpha = 0.92;
      A.fillCirc(ctx, a.x + 20, a.y - 62 + Math.sin(time * 2 + a.phase) * 2, 10.5, 'rgba(255,250,232,.96)');
      ctx.strokeStyle = 'rgba(122,90,50,.55)';
      ctx.lineWidth = 2;
      A.circ(ctx, a.x + 20, a.y - 62 + Math.sin(time * 2 + a.phase) * 2, 10.5);
      ctx.stroke();
      A.emoji(ctx, C.PRODUCTS[feed].icon, a.x + 20, a.y - 62 + Math.sin(time * 2 + a.phase) * 2, 13);
      ctx.restore();
    }
  }

  /* ───────────── game scene ───────────── */
  function drawDryBadge(ctx, r, time) {
    const x = r.x + r.w - 15, y = r.y + 15;
    const p = 0.5 + Math.sin(time * 5 + r.x) * 0.5;
    ctx.save();
    ctx.globalAlpha = 0.72 + p * 0.28;
    A.fillCirc(ctx, x, y, 11, '#fff8e6');
    ctx.strokeStyle = p > 0.5 ? '#e78b2f' : '#c9b48f';
    ctx.lineWidth = 2.2;
    A.circ(ctx, x, y, 11);
    ctx.stroke();
    A.emoji(ctx, '💧', x, y, 13);
    ctx.restore();
  }

  function drawAnimalBadges(ctx, a, time) {
    if (a.state === 'hungry') {
      // little feed bubble to make hunger readable at a glance
      const feed = C.ANIMALS[a.type].feed;
      const bx = a.x + 22, by = a.y - 56 + Math.sin(time * 2.2 + a.phase) * 1.8;
      ctx.save();
      ctx.globalAlpha = 0.94;
      A.fillCirc(ctx, bx, by, 11.5, 'rgba(255,251,236,.96)');
      ctx.strokeStyle = 'rgba(130,95,50,.55)';
      ctx.lineWidth = 2;
      A.circ(ctx, bx, by, 11.5);
      ctx.stroke();
      A.emoji(ctx, C.PRODUCTS[feed].icon, bx, by, 14);
      ctx.restore();
    } else if (a.state === 'producing') {
      const total = C.animalInterval(a.type, a.level, app.profile.farm.upgrades.hay || 0);
      const p = U.clamp(1 - a.timer / Math.max(0.1, total), 0, 1);
      const bw = 34, bx = a.x - bw / 2, by = a.y - 64;
      A.fillRR(ctx, bx - 2, by - 2, bw + 4, 10, 5, 'rgba(62,42,24,.5)');
      A.fillRR(ctx, bx, by, Math.max(3, bw * p), 6, 3, '#ffd45e');
    } else if (a.state === 'waiting') {
      const bx = a.x + 22, by = a.y - 58;
      A.fillCirc(ctx, bx, by, 12, 'rgba(255,251,236,.96)');
      ctx.strokeStyle = 'rgba(130,95,50,.55)';
      ctx.lineWidth = 2;
      A.circ(ctx, bx, by, 12);
      ctx.stroke();
      A.text(ctx, '…', bx, by - 1, { size: 16, color: '#6a4a2a' });
    }
  }

  function drawGroundProduct(ctx, g, time) {
    const p = C.PRODUCTS[g.product];
    if (!p) return;
    const age = time; // bob phase
    const bob = Math.sin(age * 3.1 + g.phase) * 2.6;
    const pulse = 1 + Math.sin(age * 5.6 + g.phase) * 0.07;
    // soft glow halo
    ctx.save();
    ctx.globalAlpha = 0.26 + 0.12 * Math.sin(age * 4.4 + g.phase);
    A.fillCirc(ctx, g.x, g.y - 12, 26, p.color);
    ctx.globalAlpha = 0.22;
    A.fillCirc(ctx, g.x, g.y - 12, 21, '#fff7cf');
    ctx.restore();
    A.shadow(ctx, g.x, g.y + 7, 14, 4.5, 0.22);
    ctx.save();
    ctx.translate(g.x, g.y - 12 + bob);
    ctx.scale(pulse, pulse);
    A.productOrb(ctx, g.product, 0, 0, 17, { noShadow: true, ring: '#fffdf4' });
    ctx.restore();
    // sparkle hints
    const tw = 0.5 + 0.5 * Math.sin(age * 5 + g.phase * 2);
    ctx.save();
    ctx.globalAlpha = 0.35 + tw * 0.5;
    A.fillCirc(ctx, g.x + 17, g.y - 28, 2.3, '#fffbe0');
    A.fillCirc(ctx, g.x - 18, g.y - 18, 1.7, '#fffbe0');
    ctx.restore();
  }

  function drawBearEntity(ctx, b, time) {
    const rt = app.profile.activeLevel;
    const farm = app.profile.farm;
    A.drawBear(ctx, b, time, { scale: 0.84, moving: true });
    // carried animal riding on the bear's shoulder
    if (b.carryAnimalId) {
      const a = farm.animals.find((x) => x.id === b.carryAnimalId);
      if (a) {
        A.drawAnimal(ctx, a.type, {
          x: b.x + 2 * (b.dir || 1), y: b.y - 80, dir: b.dir || 1, scale: 0.5,
          state: 'hungry', phase: b.phase, moving: false, rot: 0.22 * (b.dir || 1), shadow: false,
        });
      }
    }
    // alert marker
    const pulse = 1 + 0.14 * Math.sin(time * 6 + b.phase);
    const ay = b.y - (b.carryAnimalId ? 138 : 130);
    ctx.save();
    ctx.translate(b.x, ay);
    ctx.scale(pulse, pulse);
    A.fillCirc(ctx, 0, 2, 16, 'rgba(50,25,15,.28)');
    A.fillCirc(ctx, 0, 0, 16, b.carryAnimalId ? '#ff5f57' : '#ff8a3c');
    ctx.strokeStyle = '#fff7e2';
    ctx.lineWidth = 3;
    A.circ(ctx, 0, 0, 16);
    ctx.stroke();
    A.text(ctx, b.carryAnimalId ? '!' : '!', 0, 1, { size: 23, color: '#fff', weight: 700 });
    ctx.restore();
  }

  function truckX(tr, total) {
    const PARK = Ly.TRUCK.parkX;
    const OFF = 1810;
    const frac = 0.2;
    const remaining = Math.max(0, tr.timer);
    const totalT = Math.max(0.5, total || tr.total || 1);
    const p = U.clamp(1 - remaining / totalT, 0, 1);
    if (tr.status === 'outbound') {
      if (p >= frac) return null;
      const k = U.easeOutCubic(p / frac);
      return { x: PARK + k * (OFF - PARK), y: Ly.TRUCK.parkY, moving: true, dir: 1 };
    }
    if (tr.status === 'returning') {
      if (p <= 1 - frac) return null;
      const k = U.easeOutCubic((p - (1 - frac)) / frac);
      return { x: OFF - k * (OFF - PARK), y: Ly.TRUCK.parkY, moving: true, dir: -1 };
    }
    return { x: PARK, y: Ly.TRUCK.parkY, moving: false, dir: 1 };
  }

  function drawTruckEntity(ctx, state, rt, time) {
    const tr = state.farm.truck;
    const cap = C.truckCapacity(state.farm.upgrades.truckCap || 0);
    const pos = truckX(tr, tr.total);
    if (pos) {
      A.drawTruck(ctx, pos.x, pos.y, time, tr, { capacity: cap, moving: pos.moving, dir: pos.dir, puff: true });
    }
    // status bubble over the pad (keeps countdown visible even while the truck is away)
    const bx = Ly.TRUCK.parkX, by = Ly.TRUCK.parkY - 150;
    if (tr.status === 'idle') {
      const txt = `${tr.cargo.length}/${cap}`;
      const loading = tr.loadQueue && tr.loadQueue.length;
      A.drawTruckBubble(ctx, bx, by, txt, loading ? '⏳' : '📦', tr.cargo.length >= cap ? 'warn' : 'ok');
    } else {
      const txt = `${Math.ceil(Math.max(0, tr.timer))}s`;
      A.drawTruckBubble(ctx, bx, by, txt, tr.status === 'outbound' ? '🏪' : '🏠', 'ok');
    }
  }

  function drawGameScene(time) {
    const st = app.profile;
    const rt = st.activeLevel;
    const lvl = HF.Levels.getLevel(st.activeLevelId);
    const farm = st.farm;
    if (!rt || !lvl) return;

    // buildings behind everything (factory pads sit along the back edge)
    const viewState = { currentLevel: lvl.id, farm };
    for (const slot of Ly.FACTORY_SLOTS) {
      const b = farm.buildings[slot.key] || null;
      A.drawFactorySlot(ctx, slot, b, time, viewState);
    }
    // delivered truck lives on the pad at the right
    drawTruckEntity(ctx, st, rt, time);
    // cage pen
    A.drawCagePen(ctx, st, time);
    // well
    A.drawWell(ctx, time);
    // crop plots
    for (let i = 0; i < farm.plots.length; i++) {
      const plot = farm.plots[i];
      A.drawCrop(ctx, plot, i, time);
      if (plot.state === 'growing' && !(plot.waterCd > 0)) drawDryBadge(ctx, Ly.plotRect(i), time);
    }
    // factory bubbles above roofs
    for (const slot of Ly.FACTORY_SLOTS) {
      const b = farm.buildings[slot.key];
      if (b) A.drawFactoryBubble(ctx, slot, b, time);
    }

    // hovered entity ring (under sprites)
    drawHover(ctx, hover, time);

    // y-sorted animals, bears and ground products
    const ents = [];
    for (const a of farm.animals) {
      if (a.state === 'carried') continue;
      ents.push({ y: a.y, kind: 'animal', ref: a });
    }
    for (const b of rt.bears) ents.push({ y: b.y, kind: 'bear', ref: b });
    for (const g of rt.groundProducts) ents.push({ y: g.y + 2, kind: 'product', ref: g });
    ents.sort((p, q) => p.y - q.y);

    for (const e of ents) {
      if (e.kind === 'animal') {
        const a = e.ref;
        const moving = (a.state === 'hungry' || a.state === 'idle') && U.dist2(a.x, a.y, a.targetX, a.targetY) > 12;
        A.drawAnimal(ctx, a.type, {
          x: a.x, y: a.y, dir: a.dir, scale: 0.86, state: a.state, phase: a.phase, moving,
        });
        drawAnimalBadges(ctx, a, time);
      } else if (e.kind === 'bear') {
        drawBearEntity(ctx, e.ref, time);
      } else {
        drawGroundProduct(ctx, e.ref, time);
      }
    }

    // subtle bear-escape warning glow when a bear is carrying an animal
    for (const b of rt.bears) {
      if (!b.carryAnimalId) continue;
      const p = 0.5 + 0.5 * Math.sin(time * 8);
      ctx.save();
      ctx.globalAlpha = 0.16 + 0.12 * p;
      const g = ctx.createRadialGradient(b.x, b.y - 50, 30, b.x, b.y - 50, 150);
      g.addColorStop(0, 'rgba(255,80,60,.55)');
      g.addColorStop(1, 'rgba(255,80,60,0)');
      ctx.fillStyle = g;
      ctx.fillRect(b.x - 160, b.y - 210, 320, 320);
      ctx.restore();
    }
  }

  /* ───────────── floating labels & tap ripples ───────────── */
  function drawFloats(time) {
    const floats = app.floats || [];
    for (let i = floats.length - 1; i >= 0; i--) {
      const f = floats[i];
      const age = time - f.start;
      if (age < 0) continue;
      if (age > f.life) { floats.splice(i, 1); continue; }
      const p = age / f.life;
      const rise = U.easeOutCubic(p) * 38;
      const y = f.y - rise;
      const alpha = p < 0.78 ? 1 : Math.max(0, 1 - (p - 0.78) / 0.22);
      ctx.save();
      ctx.globalAlpha = alpha;
      const size = f.size || (f.text && /\p{Emoji}/u.test(f.text) && f.text.length <= 3 && !f.icon ? 26 : 16);
      const icon = f.icon;
      const rawText = String(f.text || '');
      const tmpW = measureLabel(rawText, size, icon);
      A.fillRR(ctx, f.x - tmpW / 2, y - 15, tmpW, 30, 15, f.bg || 'rgba(255,250,233,.97)');
      A.strokeRR(ctx, f.x - tmpW / 2, y - 15, tmpW, 30, 15, f.border || 'rgba(122,84,44,.55)', 2);
      let tx = f.x;
      if (icon) {
        A.emoji(ctx, icon, f.x - tmpW / 2 + 19, y, 18);
        tx = f.x + 11;
      }
      A.text(ctx, rawText, tx, y + 1, { size, color: f.color || '#4b341e' });
      ctx.restore();
    }
  }

  function measureLabel(text, size, icon) {
    ctx.save();
    ctx.font = `700 ${size}px ${A.UI_FONT}`;
    const tw = ctx.measureText(text).width;
    ctx.restore();
    return Math.max(40, tw + (icon ? 58 : 28));
  }

  function drawRipples(time) {
    for (let i = ripples.length - 1; i >= 0; i--) {
      const r = ripples[i];
      const age = time - r.start;
      if (age > 0.38) { ripples.splice(i, 1); continue; }
      const p = age / 0.38;
      ctx.save();
      ctx.globalAlpha = (1 - p) * 0.65;
      ctx.strokeStyle = '#fff8d6';
      ctx.lineWidth = 3.5;
      A.circ(ctx, r.x, r.y, 8 + p * 30);
      ctx.stroke();
      ctx.restore();
    }
  }

  /* ───────────── frame entry ───────────── */
  function render(time) {
    if (!ctx || !bg) return;
    const sx = canvas.width / W;
    const sy = canvas.height / H;
    ctx.setTransform(sx, 0, 0, sy, 0, 0);
    ctx.globalAlpha = 1;
    ctx.drawImage(bg, 0, 0, W, H);
    if (app.screen === 'game' && app.profile && app.profile.activeLevel) {
      drawGameScene(time);
    } else {
      drawMenuScene(time);
    }
    drawFloats(time);
    drawRipples(time);
  }

  HF.Scene = { init, render, resizeBacking, hitTest, get hover() { return hover; } };
})();
