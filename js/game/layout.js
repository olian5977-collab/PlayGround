/* Happy Farm: Ultimate Farmer — world layout & shared geometry (1600 × 900 logical units) */
(function () {
  'use strict';
  const HF = (window.HF = window.HF || {});

  const WORLD = { w: 1600, h: 900 };

  const PLOTS = {
    x: 46, y: 356, cols: 3, rows: 4, tw: 96, th: 74, gx: 10, gy: 10,
    kinds: ['grass', 'grass', 'grass', 'grass', 'grass', 'grass', 'grass', 'grass', 'wheat', 'wheat', 'wheat', 'wheat'],
  };
  function plotRect(i) {
    const col = i % PLOTS.cols;
    const row = Math.floor(i / PLOTS.cols);
    return { x: PLOTS.x + col * (PLOTS.tw + PLOTS.gx), y: PLOTS.y + row * (PLOTS.th + PLOTS.gy), w: PLOTS.tw, h: PLOTS.th };
  }
  function plotCenter(i) { const r = plotRect(i); return { x: r.x + r.w / 2, y: r.y + r.h / 2 }; }

  const MEADOW = { x1: 492, y1: 352, x2: 1158, y2: 708 };
  function randomMeadowPoint(margin) {
    const m = margin === undefined ? 34 : margin;
    return {
      x: MEADOW.x1 + m + Math.random() * (MEADOW.x2 - MEADOW.x1 - m * 2),
      y: MEADOW.y1 + m + Math.random() * (MEADOW.y2 - MEADOW.y1 - m * 2),
    };
  }

  const FACTORY_SLOTS = [
    { key: 'mill', cx: 400, baseY: 304, w: 180, h: 146 },
    { key: 'bakery', cx: 600, baseY: 304, w: 180, h: 146 },
    { key: 'cheese', cx: 800, baseY: 304, w: 180, h: 146 },
    { key: 'textile', cx: 1000, baseY: 304, w: 180, h: 146 },
    { key: 'packaging', cx: 1200, baseY: 304, w: 180, h: 146 },
  ];
  const SLOT_BY_KEY = {};
  FACTORY_SLOTS.forEach((s) => { SLOT_BY_KEY[s.key] = s; });

  const BARN = { cx: 162, cy: 214, x: 38, y: 126, w: 256, h: 184 };
  const WELL = { cx: 420, cy: 598, rx: 48, ry: 44 };
  const CAGE = { x: 1336, y: 132, w: 222, h: 106, cx: 1447, cy: 188 };
  const TRUCK = { x: 1308, y: 584, w: 260, h: 164, cx: 1438, by: 704, parkX: 1436, parkY: 676 };
  const SPAWN_EDGES = { right: 1640, left: -40 };

  // Regions used to reject taps on empty space / resolve overlapping hit tests.
  const HIT_PRIORITY = ['product', 'bear', 'animal', 'cage', 'truck', 'barn', 'well', 'plot', 'factory'];

  HF.Layout = {
    WORLD, PLOTS, plotRect, plotCenter, MEADOW, randomMeadowPoint,
    FACTORY_SLOTS, SLOT_BY_KEY, BARN, WELL, CAGE, TRUCK, SPAWN_EDGES, HIT_PRIORITY,
  };
})();
