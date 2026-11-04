// Canvas art for Farm Frenzy 2. Everything is drawn procedurally.
import { ANIMALS, PRODUCTS } from './data.js';

const TAU = Math.PI * 2;
const clamp = (v, min, max) => Math.max(min, Math.min(max, v));
const lerp = (a, b, t) => a + (b - a) * t;

function roundRect(ctx, x, y, w, h, r) {
  const radius = Math.min(r, Math.abs(w) / 2, Math.abs(h) / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function ellipse(ctx, x, y, rx, ry, fill, stroke = null, lineWidth = 1) {
  ctx.beginPath();
  ctx.ellipse(x, y, Math.max(0.1, rx), Math.max(0.1, ry), 0, 0, TAU);
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lineWidth; ctx.stroke(); }
}

function shadow(ctx, x, y, rx, ry, alpha = 0.16) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ellipse(ctx, x, y, rx, ry, '#1e4127');
  ctx.restore();
}

function seeded(seed) {
  let value = seed;
  return () => {
    value = (value * 16807) % 2147483647;
    return (value - 1) / 2147483646;
  };
}

export class FarmRenderer {
  constructor(canvas, game) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.game = game;
    this.w = 1;
    this.h = 1;
    this.dpr = 1;
    this.layout = null;
    this.hits = [];
    this.pointer = null;
    this.hoverHit = null;
    this.time = 0;
    this.grass = [];
    this.flowers = [];
    this.clouds = [];
    this.preview = true;
    this.previewPhase = 0;
    this.resize();
  }

  resize() {
    const rect = this.canvas.getBoundingClientRect();
    this.w = Math.max(1, rect.width || window.innerWidth);
    this.h = Math.max(1, rect.height || window.innerHeight);
    this.dpr = Math.min(2, window.devicePixelRatio || 1);
    this.canvas.width = Math.round(this.w * this.dpr);
    this.canvas.height = Math.round(this.h * this.dpr);
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    this.buildLayout();
    this.buildScenery();
  }

  buildLayout() {
    const w = this.w;
    const h = this.h;
    const portrait = w < 700 || h > w * 1.25;
    this.portrait = portrait;
    const scale = clamp(Math.min(w / 980, h / 690), 0.62, 1.18) * (portrait ? 1.02 : 1);
    const anchors = portrait
      ? {
          barn: { x: 0.14, y: 0.225, s: 0.9 },
          workshop: { x: 0.82, y: 0.235, s: 0.86 },
          well: { x: 0.525, y: 0.345, s: 0.82 },
          market: { x: 0.755, y: 0.755, s: 0.94 },
          doghouse: { x: 0.9, y: 0.64, s: 0.72 },
          patches: [
            { x: 0.42, y: 0.475, s: 0.76 },
            { x: 0.495, y: 0.535, s: 0.8 },
            { x: 0.57, y: 0.475, s: 0.76 },
          ],
          zones: {
            chicken: { x: 0.2, y: 0.38, rx: 0.165, ry: 0.09, s: 0.98 },
            cow: { x: 0.8, y: 0.45, rx: 0.165, ry: 0.095, s: 1.04 },
            sheep: { x: 0.24, y: 0.62, rx: 0.18, ry: 0.1, s: 1 },
          },
          trees: [
            { x: 0.055, y: 0.53, s: 0.88, v: 0 },
            { x: 0.94, y: 0.33, s: 0.72, v: 1 },
            { x: 0.92, y: 0.86, s: 0.8, v: 2 },
            { x: 0.07, y: 0.82, s: 0.9, v: 1 },
          ],
        }
      : {
          barn: { x: 0.095, y: 0.475, s: 1 },
          workshop: { x: 0.38, y: 0.285, s: 1 },
          well: { x: 0.3, y: 0.43, s: 0.95 },
          market: { x: 0.855, y: 0.735, s: 1.02 },
          doghouse: { x: 0.075, y: 0.73, s: 0.78 },
          patches: [
            { x: 0.145, y: 0.575, s: 0.94 },
            { x: 0.235, y: 0.645, s: 1 },
            { x: 0.325, y: 0.575, s: 0.94 },
          ],
          zones: {
            chicken: { x: 0.675, y: 0.325, rx: 0.175, ry: 0.095, s: 1 },
            cow: { x: 0.52, y: 0.575, rx: 0.15, ry: 0.09, s: 1.02 },
            sheep: { x: 0.825, y: 0.545, rx: 0.15, ry: 0.085, s: 1 },
          },
          trees: [
            { x: 0.02, y: 0.34, s: 0.9, v: 0 },
            { x: 0.045, y: 0.72, s: 1.05, v: 2 },
            { x: 0.94, y: 0.34, s: 0.9, v: 1 },
            { x: 0.965, y: 0.5, s: 0.8, v: 0 },
            { x: 0.14, y: 0.87, s: 0.72, v: 2 },
            { x: 0.68, y: 0.87, s: 0.66, v: 1 },
          ],
        };
    this.layout = { ...anchors, scale, portrait };
  }

  buildScenery() {
    const rand = seeded(this.portrait ? 8221 : 5417);
    this.grass = [];
    const count = Math.round((this.w * this.h) / 9000);
    for (let i = 0; i < count; i += 1) {
      const x = rand() * this.w;
      const y = this.h * 0.34 + rand() * this.h * 0.66;
      this.grass.push({ x, y, s: 0.55 + rand() * 0.8, a: 0.15 + rand() * 0.26, type: rand() > 0.75 ? 1 : 0 });
    }
    this.flowers = [];
    for (let i = 0; i < 24; i += 1) {
      this.flowers.push({
        x: rand() * this.w,
        y: this.h * 0.4 + rand() * this.h * 0.58,
        s: 0.7 + rand() * 0.8,
        color: ['#fff4b5', '#f7b7c2', '#d4b8f2', '#ffd7a1'][Math.floor(rand() * 4)],
      });
    }
    this.clouds = [
      { x: 0.08, y: 0.13, s: 1.2, speed: 0.0014 },
      { x: 0.37, y: 0.075, s: 0.8, speed: 0.0009 },
      { x: 0.66, y: 0.16, s: 1.05, speed: 0.0011 },
      { x: 0.89, y: 0.08, s: 0.65, speed: 0.0016 },
    ];
  }

  px(anchor) { return { x: anchor.x * this.w, y: anchor.y * this.h, s: this.layout.scale * (anchor.s || 1) }; }
  zonePx(zone) { return { x: zone.x * this.w, y: zone.y * this.h, rx: zone.rx * this.w, ry: zone.ry * this.h, s: this.layout.scale * (zone.s || 1) }; }

  animalPos(animal) {
    const zone = this.layout.zones[animal.type];
    const z = this.zonePx(zone);
    return {
      x: z.x + animal.ox * z.rx * 0.72,
      y: z.y + animal.oy * z.ry * 0.58,
      s: z.s * (animal.type === 'cow' ? 1.04 : animal.type === 'sheep' ? 0.95 : 0.82),
      zone: z,
    };
  }

  patchPos(index) {
    const p = this.px(this.layout.patches[index]);
    return p;
  }

  resetHits() { this.hits = []; }
  addHit(hit) { this.hits.push(hit); return hit; }

  contains(hit, x, y) {
    if (hit.shape === 'ellipse') {
      const dx = (x - hit.x) / hit.rx;
      const dy = (y - hit.y) / hit.ry;
      return dx * dx + dy * dy <= 1;
    }
    return Math.hypot(x - hit.x, y - hit.y) <= hit.r;
  }

  pick(x, y) {
    for (let i = this.hits.length - 1; i >= 0; i -= 1) {
      if (this.contains(this.hits[i], x, y)) return this.hits[i];
    }
    return null;
  }

  setPointer(x, y) {
    this.pointer = x == null ? null : { x, y };
    const hit = x == null ? null : this.pick(x, y);
    this.hoverHit = hit;
    return hit;
  }

  render(now) {
    const state = this.game.state;
    this.time = now / 1000;
    this.resetHits();
    const ctx = this.ctx;
    ctx.clearRect(0, 0, this.w, this.h);
    this.drawBackground();
    const sorting = [];
    this.drawGroundZones(sorting);
    this.addSceneryProps(sorting);
    this.drawBuildings(sorting);
    this.drawPatches();
    this.drawMarket(sorting);
    this.drawDoghouse(sorting);
    this.drawWell(sorting);
    this.drawZoneHouses(sorting);
    if (this.preview) this.drawPreviewAnimals(sorting);
    else if (state) this.drawAnimals(sorting);
    if (!this.preview && state) {
      this.drawDog(sorting);
      this.drawBears(sorting);
    }
    sorting.sort((a, b) => a.y - b.y);
    sorting.forEach((item) => item.draw());
    if (!this.preview && state) {
      this.drawParticles();
      this.drawBearHaze();
    }
    this.drawForeground();
    this.drawTutorialHighlight();
    this.drawHover();
  }

  // ---------- background ----------
  drawBackground() {
    const { ctx, w, h } = this;
    const sky = ctx.createLinearGradient(0, 0, 0, h * 0.72);
    sky.addColorStop(0, '#8bd5e8');
    sky.addColorStop(0.36, '#bde7e1');
    sky.addColorStop(0.72, '#f7e7a8');
    sky.addColorStop(1, '#f6d58d');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h);

    // sun
    const sunX = w * 0.86;
    const sunY = h * 0.11;
    const sunR = Math.min(w, h) * 0.052;
    const glow = ctx.createRadialGradient(sunX, sunY, sunR * 0.2, sunX, sunY, sunR * 2.8);
    glow.addColorStop(0, 'rgba(255,250,197,.8)');
    glow.addColorStop(0.35, 'rgba(255,238,152,.26)');
    glow.addColorStop(1, 'rgba(255,230,120,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(sunX - sunR * 2.8, sunY - sunR * 2.8, sunR * 5.6, sunR * 5.6);
    ctx.fillStyle = '#fff2ae';
    ctx.beginPath();
    ctx.arc(sunX, sunY, sunR, 0, TAU);
    ctx.fill();
    ctx.save();
    ctx.globalAlpha = 0.12;
    ctx.strokeStyle = '#fff9d1';
    ctx.lineWidth = 2;
    for (let i = 0; i < 12; i += 1) {
      const a = i / 12 * TAU + this.time * 0.025;
      ctx.beginPath();
      ctx.moveTo(sunX + Math.cos(a) * sunR * 1.25, sunY + Math.sin(a) * sunR * 1.25);
      ctx.lineTo(sunX + Math.cos(a) * sunR * 1.8, sunY + Math.sin(a) * sunR * 1.8);
      ctx.stroke();
    }
    ctx.restore();

    // clouds
    this.clouds.forEach((cloud) => {
      const cx = ((cloud.x + this.time * cloud.speed) % 1.2 - 0.1) * w;
      this.drawCloud(cx, cloud.y * h, cloud.s * Math.max(0.7, w / 1100), 0.78);
    });

    // distant hills
    ctx.fillStyle = '#8dbd78';
    ctx.beginPath();
    ctx.moveTo(0, h * 0.37);
    ctx.bezierCurveTo(w * 0.18, h * 0.29, w * 0.32, h * 0.4, w * 0.5, h * 0.33);
    ctx.bezierCurveTo(w * 0.68, h * 0.26, w * 0.84, h * 0.38, w, h * 0.31);
    ctx.lineTo(w, h * 0.52);
    ctx.lineTo(0, h * 0.52);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#6ca35e';
    ctx.beginPath();
    ctx.moveTo(0, h * 0.44);
    ctx.bezierCurveTo(w * 0.16, h * 0.36, w * 0.34, h * 0.46, w * 0.52, h * 0.4);
    ctx.bezierCurveTo(w * 0.7, h * 0.34, w * 0.85, h * 0.44, w, h * 0.38);
    ctx.lineTo(w, h * 0.58);
    ctx.lineTo(0, h * 0.58);
    ctx.closePath();
    ctx.fill();

    // farm ground
    const ground = ctx.createLinearGradient(0, h * 0.33, 0, h);
    ground.addColorStop(0, '#8dc96c');
    ground.addColorStop(0.45, '#76b95a');
    ground.addColorStop(1, '#579b47');
    ctx.fillStyle = ground;
    ctx.beginPath();
    ctx.moveTo(0, h * 0.42);
    ctx.bezierCurveTo(w * 0.2, h * 0.36, w * 0.34, h * 0.41, w * 0.5, h * 0.39);
    ctx.bezierCurveTo(w * 0.68, h * 0.37, w * 0.82, h * 0.42, w, h * 0.36);
    ctx.lineTo(w, h);
    ctx.lineTo(0, h);
    ctx.closePath();
    ctx.fill();

    // soft field bands
    ctx.save();
    ctx.globalAlpha = 0.12;
    ctx.strokeStyle = '#c9e58c';
    ctx.lineWidth = Math.max(2, w * 0.006);
    for (let i = 0; i < 5; i += 1) {
      const y = h * (0.53 + i * 0.095);
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.bezierCurveTo(w * 0.3, y - h * 0.025, w * 0.68, y + h * 0.02, w, y - h * 0.01);
      ctx.stroke();
    }
    ctx.restore();

    this.drawPath();
    this.drawHillsideFence();
    this.drawGrass();
  }

  drawCloud(x, y, s, alpha) {
    const ctx = this.ctx;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.fillStyle = '#fffdf3';
    const puffs = [
      [0, 0, 22], [24, -8, 28], [55, -3, 22], [81, 4, 17], [40, 8, 30], [-16, 7, 15],
    ];
    puffs.forEach(([dx, dy, r]) => {
      ctx.beginPath();
      ctx.arc(x + dx * s, y + dy * s, r * s, 0, TAU);
      ctx.fill();
    });
    ctx.restore();
  }

  drawPath() {
    const ctx = this.ctx;
    const { w, h, layout } = this;
    const market = this.px(layout.market);
    const p0 = this.portrait
      ? { x: -w * 0.04, y: h * 0.8 }
      : { x: -w * 0.02, y: h * 0.79 };
    const p1 = this.portrait
      ? { x: w * 0.16, y: h * 0.86 }
      : { x: w * 0.23, y: h * 0.845 };
    const p2 = this.portrait
      ? { x: w * 0.46, y: h * 0.885 }
      : { x: w * 0.6, y: h * 0.855 };
    const p3 = { x: market.x - w * 0.015, y: market.y + h * 0.035 };
    ctx.save();
    ctx.lineCap = 'round';
    ctx.strokeStyle = 'rgba(87, 116, 62, .22)';
    ctx.lineWidth = Math.max(22, w * 0.026);
    ctx.beginPath();
    ctx.moveTo(p0.x, p0.y + 5);
    ctx.bezierCurveTo(p1.x, p1.y + 5, p2.x, p2.y + 5, p3.x, p3.y + 5);
    ctx.stroke();
    ctx.strokeStyle = '#dfc083';
    ctx.lineWidth = Math.max(17, w * 0.021);
    ctx.beginPath();
    ctx.moveTo(p0.x, p0.y);
    ctx.bezierCurveTo(p1.x, p1.y, p2.x, p2.y, p3.x, p3.y);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255, 239, 188, .35)';
    ctx.lineWidth = Math.max(2, w * 0.003);
    ctx.setLineDash([w * 0.012, w * 0.018]);
    ctx.beginPath();
    ctx.moveTo(p0.x, p0.y);
    ctx.bezierCurveTo(p1.x, p1.y, p2.x, p2.y, p3.x, p3.y);
    ctx.stroke();
    ctx.restore();
  }

  drawHillsideFence() {
    const ctx = this.ctx;
    const { w, h } = this;
    ctx.save();
    ctx.strokeStyle = 'rgba(255, 247, 220, .55)';
    ctx.lineWidth = 1.4;
    const start = h * 0.385;
    ctx.beginPath();
    ctx.moveTo(0, start);
    ctx.bezierCurveTo(w * 0.25, start - 10, w * 0.73, start + 8, w, start - 4);
    ctx.stroke();
    for (let i = 0; i < 40; i += 1) {
      const x = (i / 39) * w;
      const y = start + Math.sin(i * 0.8) * 3;
      ctx.beginPath();
      ctx.moveTo(x, y - 3);
      ctx.lineTo(x, y + 6);
      ctx.stroke();
    }
    ctx.restore();
  }

  drawGrass() {
    const ctx = this.ctx;
    this.grass.forEach((g) => {
      if (g.y < this.h * 0.4) return;
      ctx.save();
      ctx.globalAlpha = g.a;
      ctx.strokeStyle = g.type ? '#cbe890' : '#3e7f3a';
      ctx.lineWidth = 1.1 + g.s;
      const sway = Math.sin(this.time * 1.3 + g.x) * 1.6;
      ctx.beginPath();
      ctx.moveTo(g.x, g.y);
      ctx.quadraticCurveTo(g.x + sway, g.y - 5 * g.s, g.x + 2 + sway, g.y - 9 * g.s);
      ctx.moveTo(g.x, g.y);
      ctx.quadraticCurveTo(g.x - 3 + sway, g.y - 3 * g.s, g.x - 4 + sway, g.y - 7 * g.s);
      ctx.stroke();
      ctx.restore();
    });
    this.flowers.forEach((f) => {
      if (f.y < this.h * 0.4) return;
      const sway = Math.sin(this.time * 1.1 + f.x) * 1.2;
      ctx.strokeStyle = 'rgba(55, 106, 47, .4)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(f.x, f.y);
      ctx.lineTo(f.x + sway, f.y - 5 * f.s);
      ctx.stroke();
      ctx.fillStyle = f.color;
      for (let i = 0; i < 5; i += 1) {
        const a = i / 5 * TAU;
        ctx.beginPath();
        ctx.arc(f.x + sway + Math.cos(a) * 2.2 * f.s, f.y - 5 * f.s + Math.sin(a) * 2.2 * f.s, 1.5 * f.s, 0, TAU);
        ctx.fill();
      }
      ctx.fillStyle = '#f2b53b';
      ctx.beginPath();
      ctx.arc(f.x + sway, f.y - 5 * f.s, 1.3 * f.s, 0, TAU);
      ctx.fill();
    });
  }

  // ---------- terrain and scenery ----------
  drawGroundZones(sorting) {
    const ctx = this.ctx;
    Object.entries(this.layout.zones).forEach(([type, zone]) => {
      const z = this.zonePx(zone);
      ctx.save();
      // pen ground
      const grd = ctx.createRadialGradient(z.x, z.y - z.ry * 0.2, 5, z.x, z.y, z.rx * 1.1);
      grd.addColorStop(0, 'rgba(206,235,147,.52)');
      grd.addColorStop(0.72, 'rgba(157,207,102,.16)');
      grd.addColorStop(1, 'rgba(78,138,64,0)');
      ctx.fillStyle = grd;
      ellipse(ctx, z.x, z.y, z.rx * 1.04, z.ry * 1.04);
      // dirt patch in pen
      ctx.globalAlpha = 0.26;
      ellipse(ctx, z.x + z.rx * 0.08, z.y + z.ry * 0.08, z.rx * 0.65, z.ry * 0.5, '#a97b4b');
      ctx.globalAlpha = 1;
      this.drawFence(z, type);
      // little hay/details
      if (type === 'cow') {
        this.drawHayBale(z.x + z.rx * 0.66, z.y + z.ry * 0.25, z.s * 0.44);
      } else if (type === 'sheep') {
        this.drawHayBale(z.x - z.rx * 0.68, z.y + z.ry * 0.04, z.s * 0.33);
      } else {
        this.drawFeedTrough(z.x + z.rx * 0.58, z.y + z.ry * 0.34, z.s * 0.38);
      }
      const state = this.game.state;
      if (state && (state.level.maxAnimals[type] || 0) === 0) {
        ctx.save();
        ctx.globalAlpha = 0.84;
        this.drawLabel(z.x, z.y + z.ry * 0.18, `OPENS DAY ${ANIMALS[type].unlock}`, z.s * 0.9);
        ctx.restore();
      }
      ctx.restore();
    });
  }

  drawFence(z, type) {
    const ctx = this.ctx;
    const count = 18;
    const posts = [];
    for (let i = 0; i < count; i += 1) {
      const a = i / count * TAU;
      posts.push({ x: z.x + Math.cos(a) * z.rx, y: z.y + Math.sin(a) * z.ry * 0.8, back: Math.sin(a) < 0 });
    }
    // back rail behind
    ctx.save();
    ctx.strokeStyle = '#b77d42';
    ctx.lineWidth = Math.max(1.4, 2.1 * z.s);
    ctx.beginPath();
    posts.filter((p) => p.back).forEach((p, i) => { if (i === 0) ctx.moveTo(p.x, p.y - 4 * z.s); else ctx.lineTo(p.x, p.y - 4 * z.s); });
    ctx.stroke();
    ctx.restore();
    const drawPost = (p) => {
      const hh = 12 * z.s;
      shadow(ctx, p.x + 1, p.y + 1, 3.5 * z.s, 1.5 * z.s, 0.11);
      ctx.fillStyle = '#c98c4c';
      roundRect(ctx, p.x - 1.7 * z.s, p.y - hh, 3.4 * z.s, hh, 1.4 * z.s);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,229,175,.45)';
      ctx.fillRect(p.x - 1.1 * z.s, p.y - hh + 1, 1.1 * z.s, hh - 2);
    };
    posts.filter((p) => p.back).forEach(drawPost);
    // front rail
    ctx.save();
    ctx.strokeStyle = '#c68a4a';
    ctx.lineWidth = Math.max(1.5, 2.2 * z.s);
    const front = posts.filter((p) => !p.back);
    front.forEach((p, i) => {
      if (i === 0) ctx.beginPath();
      ctx.moveTo(p.x, p.y - 5 * z.s);
      if (i > 0) ctx.lineTo(p.x, p.y - 5 * z.s);
    });
    ctx.stroke();
    ctx.globalAlpha = 0.55;
    ctx.beginPath();
    front.forEach((p, i) => { if (i === 0) ctx.moveTo(p.x, p.y + 1); else ctx.lineTo(p.x, p.y + 1); });
    ctx.stroke();
    ctx.restore();
    front.forEach(drawPost);
    // sign
    const label = type === 'chicken' ? 'HENS' : type === 'cow' ? 'COWS' : 'SHEEP';
    this.drawLabel(z.x - z.rx * 0.72, z.y + z.ry * 0.95, label, z.s * 0.88);
  }

  drawHayBale(x, y, s) {
    const ctx = this.ctx;
    shadow(ctx, x, y + 2 * s, 12 * s, 4 * s, 0.13);
    ctx.fillStyle = '#d7ad54';
    roundRect(ctx, x - 11 * s, y - 13 * s, 22 * s, 14 * s, 4 * s);
    ctx.fill();
    ctx.strokeStyle = '#b48939';
    ctx.lineWidth = 1 * s;
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255,235,161,.55)';
    for (let i = 0; i < 3; i += 1) {
      ctx.beginPath();
      ctx.moveTo(x - 7 * s + i * 6 * s, y - 11 * s);
      ctx.lineTo(x - 8 * s + i * 6 * s, y - 2 * s);
      ctx.stroke();
    }
  }

  drawFeedTrough(x, y, s) {
    const ctx = this.ctx;
    shadow(ctx, x, y + 1, 11 * s, 3 * s, 0.12);
    ctx.fillStyle = '#9e6938';
    roundRect(ctx, x - 10 * s, y - 6 * s, 20 * s, 8 * s, 2 * s);
    ctx.fill();
    ctx.fillStyle = '#d2a559';
    ctx.fillRect(x - 8 * s, y - 5 * s, 16 * s, 2.2 * s);
    ctx.fillStyle = '#7b9d40';
    for (let i = 0; i < 4; i += 1) {
      ctx.beginPath();
      ctx.arc(x - 6 * s + i * 4 * s, y - 4 * s, 1.5 * s, 0, TAU);
      ctx.fill();
    }
  }

  addSceneryProps(sorting) {
    this.layout.trees.forEach((tree, i) => {
      const p = this.px(tree);
      sorting.push({ y: p.y, draw: () => this.drawTree(p.x, p.y, p.s, tree.v, i) });
    });
    // foreground bushes
    sorting.push({ y: this.h * 0.94, draw: () => this.drawBush(this.w * 0.02, this.h * 0.94, 1.2) });
    sorting.push({ y: this.h * 0.9, draw: () => this.drawBush(this.w * 0.43, this.h * 0.92, 0.8) });
    sorting.push({ y: this.h * 0.89, draw: () => this.drawBush(this.w * 0.975, this.h * 0.88, 0.95) });
  }

  drawTree(x, y, s, variant, seed) {
    const ctx = this.ctx;
    const sway = Math.sin(this.time * 0.7 + seed) * 1.3 * s;
    shadow(ctx, x, y, 22 * s, 7 * s, 0.15);
    ctx.fillStyle = '#8b5b34';
    roundRect(ctx, x - 4 * s, y - 34 * s, 8 * s, 35 * s, 3 * s);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,215,160,.3)';
    ctx.lineWidth = 1.2 * s;
    ctx.beginPath();
    ctx.moveTo(x - 1 * s, y - 31 * s);
    ctx.lineTo(x - 1 * s, y - 4 * s);
    ctx.stroke();
    const greens = variant === 0 ? ['#4b8e45', '#67ae53', '#8cc867'] : variant === 2 ? ['#3f8447', '#5aa051', '#7bbd58'] : ['#5a9844', '#79b955', '#a6d06b'];
    const blobs = variant === 2
      ? [[0, -42, 15], [-12, -34, 13], [12, -35, 14], [-5, -52, 13], [9, -50, 12]]
      : [[0, -40, 18], [-14, -33, 13], [14, -34, 13], [-4, -53, 14], [12, -49, 10]];
    blobs.forEach(([dx, dy, r], i) => {
      ctx.fillStyle = greens[i % greens.length];
      ctx.beginPath();
      ctx.arc(x + dx * s + sway * (i % 2 ? 0.5 : 1), y + dy * s, r * s, 0, TAU);
      ctx.fill();
    });
    ctx.fillStyle = 'rgba(255,255,210,.25)';
    ctx.beginPath();
    ctx.arc(x - 7 * s + sway, y - 47 * s, 5 * s, 0, TAU);
    ctx.fill();
    ctx.fillStyle = variant === 1 ? '#f2b04a' : 'rgba(249,196,76,.8)';
    for (let i = 0; i < 3; i += 1) {
      ctx.beginPath();
      ctx.arc(x + (i * 7 - 6) * s + sway, y - (34 + (i % 2) * 8) * s, 1.6 * s, 0, TAU);
      ctx.fill();
    }
  }

  drawBush(x, y, s) {
    const ctx = this.ctx;
    ctx.save();
    ctx.globalAlpha = 0.9;
    const blobs = [[-11, 0, 10], [2, -4, 12], [14, 1, 9], [-2, 5, 11]];
    blobs.forEach(([dx, dy, r], i) => {
      ctx.fillStyle = ['#4f8e45', '#63a551', '#7cb85d'][i % 3];
      ctx.beginPath();
      ctx.arc(x + dx * s, y + dy * s, r * s, 0, TAU);
      ctx.fill();
    });
    ctx.fillStyle = '#e7a342';
    ctx.beginPath();
    ctx.arc(x - 5 * s, y - 5 * s, 2 * s, 0, TAU);
    ctx.fill();
    ctx.restore();
  }

  // ---------- buildings ----------
  drawBuildings(sorting) {
    const barn = this.px(this.layout.barn);
    sorting.push({ y: barn.y, draw: () => this.drawBarn(barn.x, barn.y, barn.s) });
    const shop = this.px(this.layout.workshop);
    sorting.push({ y: shop.y, draw: () => this.drawWorkshop(shop.x, shop.y, shop.s) });
  }

  drawBarn(x, y, s) {
    const ctx = this.ctx;
    shadow(ctx, x + 2, y + 7, 70 * s, 15 * s, 0.18);
    // main body
    ctx.fillStyle = '#c84d43';
    roundRect(ctx, x - 55 * s, y - 88 * s, 110 * s, 94 * s, 5 * s);
    ctx.fill();
    ctx.strokeStyle = '#88352f';
    ctx.lineWidth = 2 * s;
    ctx.stroke();
    // roof
    ctx.fillStyle = '#8d3c35';
    ctx.beginPath();
    ctx.moveTo(x - 65 * s, y - 84 * s);
    ctx.quadraticCurveTo(x - 40 * s, y - 128 * s, x - 4 * s, y - 130 * s);
    ctx.quadraticCurveTo(x + 36 * s, y - 129 * s, x + 65 * s, y - 84 * s);
    ctx.quadraticCurveTo(x + 28 * s, y - 74 * s, x - 65 * s, y - 84 * s);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#6e2c27';
    ctx.stroke();
    // roof highlight and shingles
    ctx.save();
    ctx.strokeStyle = 'rgba(255,190,155,.22)';
    ctx.lineWidth = 1.5 * s;
    for (let i = 0; i < 3; i += 1) {
      ctx.beginPath();
      ctx.moveTo(x - (50 - i * 12) * s, y - (89 + i * 6) * s);
      ctx.quadraticCurveTo(x, y - (118 - i * 5) * s, x + (50 - i * 12) * s, y - (89 + i * 6) * s);
      ctx.stroke();
    }
    ctx.restore();
    // white trim
    ctx.strokeStyle = '#fff0cb';
    ctx.lineWidth = 3.5 * s;
    ctx.beginPath();
    ctx.moveTo(x - 55 * s, y - 80 * s);
    ctx.lineTo(x - 55 * s, y + 6 * s);
    ctx.moveTo(x + 55 * s, y - 80 * s);
    ctx.lineTo(x + 55 * s, y + 6 * s);
    ctx.stroke();
    // door
    ctx.fillStyle = '#fff0cb';
    roundRect(ctx, x - 22 * s, y - 48 * s, 44 * s, 48 * s, 4 * s);
    ctx.fill();
    ctx.fillStyle = '#8b5730';
    roundRect(ctx, x - 17 * s, y - 43 * s, 34 * s, 43 * s, 2 * s);
    ctx.fill();
    ctx.strokeStyle = '#6a3d20';
    ctx.lineWidth = 1.8 * s;
    for (let i = -1; i <= 1; i += 1) {
      ctx.beginPath();
      ctx.moveTo(x + i * 10 * s, y - 40 * s);
      ctx.lineTo(x + i * 10 * s, y);
      ctx.stroke();
    }
    // loft
    ctx.fillStyle = '#ffe9b9';
    ctx.fillRect(x - 13 * s, y - 72 * s, 26 * s, 18 * s);
    ctx.fillStyle = '#7d3a2a';
    ctx.fillRect(x - 11 * s, y - 70 * s, 22 * s, 14 * s);
    ctx.strokeStyle = '#ffe9b9';
    ctx.lineWidth = 1.5 * s;
    ctx.beginPath();
    ctx.moveTo(x - 11 * s, y - 70 * s);
    ctx.lineTo(x + 11 * s, y - 56 * s);
    ctx.moveTo(x + 11 * s, y - 70 * s);
    ctx.lineTo(x - 11 * s, y - 56 * s);
    ctx.stroke();
    // weather vane
    ctx.strokeStyle = '#6b4b2a';
    ctx.lineWidth = 1.5 * s;
    ctx.beginPath();
    ctx.moveTo(x, y - 128 * s);
    ctx.lineTo(x, y - 142 * s);
    ctx.stroke();
    ctx.fillStyle = '#ffd45c';
    ctx.beginPath();
    ctx.moveTo(x, y - 142 * s);
    ctx.lineTo(x + 15 * s, y - 137 * s);
    ctx.lineTo(x, y - 132 * s);
    ctx.closePath();
    ctx.fill();
    this.drawLabel(x, y + 17 * s, 'FARMHOUSE', s * 0.9);
  }

  drawWorkshop(x, y, s) {
    const ctx = this.ctx;
    shadow(ctx, x, y + 4, 50 * s, 11 * s, 0.17);
    // body
    ctx.fillStyle = '#efd394';
    roundRect(ctx, x - 42 * s, y - 55 * s, 84 * s, 58 * s, 5 * s);
    ctx.fill();
    ctx.strokeStyle = '#a97b3b';
    ctx.lineWidth = 2 * s;
    ctx.stroke();
    // roof
    ctx.fillStyle = '#d3763e';
    ctx.beginPath();
    ctx.moveTo(x - 51 * s, y - 52 * s);
    ctx.quadraticCurveTo(x - 24 * s, y - 88 * s, x, y - 88 * s);
    ctx.quadraticCurveTo(x + 24 * s, y - 88 * s, x + 51 * s, y - 52 * s);
    ctx.quadraticCurveTo(x, y - 42 * s, x - 51 * s, y - 52 * s);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#9a4c26';
    ctx.stroke();
    // chimney
    ctx.fillStyle = '#b8663b';
    roundRect(ctx, x + 22 * s, y - 97 * s, 13 * s, 26 * s, 2 * s);
    ctx.fill();
    ctx.fillStyle = '#9a4c26';
    ctx.fillRect(x + 20 * s, y - 99 * s, 17 * s, 4 * s);
    // smoke
    ctx.save();
    ctx.globalAlpha = 0.22;
    for (let i = 0; i < 3; i += 1) {
      const phase = (this.time * 0.28 + i * 0.44) % 1;
      ctx.fillStyle = '#fff8dc';
      ctx.beginPath();
      ctx.arc(x + (29 + Math.sin(phase * 5) * 4) * s, y - (103 + phase * 31) * s, (4 + phase * 8) * s, 0, TAU);
      ctx.fill();
    }
    ctx.restore();
    // window
    ctx.fillStyle = '#9cd7d0';
    roundRect(ctx, x - 30 * s, y - 39 * s, 19 * s, 19 * s, 2 * s);
    ctx.fill();
    ctx.strokeStyle = '#fff4d2';
    ctx.lineWidth = 2 * s;
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x - 20.5 * s, y - 38 * s);
    ctx.lineTo(x - 20.5 * s, y - 21 * s);
    ctx.moveTo(x - 29 * s, y - 29.5 * s);
    ctx.lineTo(x - 12 * s, y - 29.5 * s);
    ctx.stroke();
    // door
    ctx.fillStyle = '#8d5c32';
    roundRect(ctx, x - 2 * s, y - 27 * s, 20 * s, 29 * s, 2 * s);
    ctx.fill();
    ctx.fillStyle = '#ffd45c';
    ctx.beginPath();
    ctx.arc(x + 13 * s, y - 12 * s, 1.4 * s, 0, TAU);
    ctx.fill();
    // sign / whisk
    ctx.fillStyle = '#fff8df';
    roundRect(ctx, x - 28 * s, y - 57 * s, 32 * s, 10 * s, 4 * s);
    ctx.fill();
    ctx.strokeStyle = '#a87a3d';
    ctx.lineWidth = 1 * s;
    ctx.stroke();
    ctx.fillStyle = '#8b6533';
    ctx.font = `900 ${7 * s}px "Trebuchet MS", sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('KITCHEN', x - 12 * s, y - 51.7 * s);
    if (this.game.state && this.game.state.workshop.job) {
      const job = this.game.state.workshop.job;
      const pct = clamp(job.progress / job.duration, 0, 1);
      ctx.save();
      ctx.strokeStyle = 'rgba(44,72,40,.25)';
      ctx.lineWidth = 4 * s;
      ctx.beginPath();
      ctx.arc(x, y + 10 * s, 30 * s, Math.PI * 0.08, Math.PI * 0.92);
      ctx.stroke();
      ctx.strokeStyle = '#7bb64c';
      ctx.beginPath();
      ctx.arc(x, y + 10 * s, 30 * s, Math.PI * 0.08, Math.PI * (0.08 + 0.84 * pct));
      ctx.stroke();
      ctx.restore();
    }
    if (this.game.state && this.game.state.workshop.done) {
      this.drawProductBubble(x + 38 * s, y - 72 * s, this.game.state.workshop.done, s * 0.9, this.time, true);
    }
    this.drawLabel(x, y + 15 * s, 'KITCHEN', s * 0.92);
    this.addHit({ kind: 'workshop', x, y: y - 30 * s, r: Math.max(36, 47 * s), action: 'Open the kitchen' });
  }

  drawWell(sorting) {
    const p = this.px(this.layout.well);
    sorting.push({ y: p.y, draw: () => this.drawWellArt(p.x, p.y, p.s) });
  }

  drawWellArt(x, y, s) {
    const ctx = this.ctx;
    const state = this.game.state;
    const waterRatio = state ? state.water / state.waterCap : 0.6;
    const pumping = state ? state.wellAnim > 0 : false;
    shadow(ctx, x, y + 4, 30 * s, 9 * s, 0.16);
    // stone base
    ctx.fillStyle = '#79857f';
    ctx.beginPath();
    ctx.ellipse(x, y, 31 * s, 13 * s, 0, 0, TAU);
    ctx.fill();
    ctx.fillStyle = '#8a9690';
    roundRect(ctx, x - 27 * s, y - 19 * s, 54 * s, 22 * s, 5 * s);
    ctx.fill();
    ctx.strokeStyle = '#626e69';
    ctx.lineWidth = 1.5 * s;
    ctx.stroke();
    // stones
    ctx.strokeStyle = 'rgba(220,230,220,.38)';
    ctx.lineWidth = 1 * s;
    for (let i = 0; i < 4; i += 1) {
      ctx.beginPath();
      ctx.moveTo(x - 24 * s + i * 14 * s, y - 18 * s);
      ctx.lineTo(x - 21 * s + i * 14 * s, y - 1 * s);
      ctx.stroke();
    }
    // water opening
    ctx.fillStyle = '#4a8e9c';
    ctx.beginPath();
    ctx.ellipse(x, y - 17 * s, 19 * s, 7 * s, 0, 0, TAU);
    ctx.fill();
    ctx.fillStyle = '#7ec1c7';
    ctx.beginPath();
    ctx.ellipse(x, y - 18 * s, 15 * s, 5 * s, 0, 0, TAU);
    ctx.fill();
    ctx.globalAlpha = 0.4 + Math.sin(this.time * 2) * 0.12;
    ctx.fillStyle = '#d2f3ed';
    ctx.beginPath();
    ctx.ellipse(x - 5 * s, y - 19 * s, 5 * s, 1.5 * s, -0.3, 0, TAU);
    ctx.fill();
    ctx.globalAlpha = 1;
    // posts
    ctx.strokeStyle = '#80532f';
    ctx.lineWidth = 4 * s;
    ctx.beginPath();
    ctx.moveTo(x - 23 * s, y - 17 * s);
    ctx.lineTo(x - 23 * s, y - 61 * s);
    ctx.moveTo(x + 23 * s, y - 17 * s);
    ctx.lineTo(x + 23 * s, y - 61 * s);
    ctx.stroke();
    // roof
    ctx.fillStyle = '#c25d45';
    ctx.beginPath();
    ctx.moveTo(x - 35 * s, y - 58 * s);
    ctx.lineTo(x, y - 79 * s);
    ctx.lineTo(x + 35 * s, y - 58 * s);
    ctx.lineTo(x + 27 * s, y - 52 * s);
    ctx.lineTo(x, y - 67 * s);
    ctx.lineTo(x - 27 * s, y - 52 * s);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#8f3c2d';
    ctx.lineWidth = 1.5 * s;
    ctx.stroke();
    // bucket
    const bob = Math.sin(this.time * (pumping ? 9 : 1.5)) * (pumping ? 3 : 1) * s;
    ctx.strokeStyle = '#6f4b2b';
    ctx.lineWidth = 1.5 * s;
    ctx.beginPath();
    ctx.moveTo(x, y - 67 * s);
    ctx.lineTo(x, y - 40 * s + bob);
    ctx.stroke();
    ctx.fillStyle = '#a56a36';
    roundRect(ctx, x - 6 * s, y - 40 * s + bob, 12 * s, 10 * s, 2 * s);
    ctx.fill();
    ctx.strokeStyle = '#6f4527';
    ctx.stroke();
    ctx.fillStyle = '#6fc5d1';
    ctx.fillRect(x - 4.5 * s, y - 38 * s + bob, 9 * s, 2.5 * s);
    // water level badge
    const bx = x + 30 * s;
    const by = y - 27 * s;
    ctx.fillStyle = 'rgba(255,250,235,.94)';
    roundRect(ctx, bx - 3 * s, by - 10 * s, 23 * s, 20 * s, 7 * s);
    ctx.fill();
    ctx.strokeStyle = 'rgba(62,86,57,.38)';
    ctx.lineWidth = 1;
    ctx.stroke();
    this.drawProductIcon('water', bx + 8.5 * s, by, 13 * s);
    ctx.fillStyle = '#39523a';
    ctx.font = `900 ${8 * s}px "Trebuchet MS", sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(`${state ? state.water : 0}`, bx + 8.5 * s, by + 8 * s);
    this.drawLabel(x, y + 17 * s, 'WELL', s * 0.88);
    this.addHit({ kind: 'well', x, y: y - 30 * s, r: Math.max(32, 39 * s), action: 'Pump water' });
  }

  drawDoghouse(sorting) {
    const p = this.px(this.layout.doghouse);
    const state = this.game.state;
    if (!state || !state.dogOwned) return;
    sorting.push({ y: p.y, draw: () => this.drawDoghouseArt(p.x, p.y, p.s) });
  }

  drawDoghouseArt(x, y, s) {
    const ctx = this.ctx;
    shadow(ctx, x, y + 2, 25 * s, 6 * s, 0.15);
    ctx.fillStyle = '#b46f3e';
    roundRect(ctx, x - 21 * s, y - 32 * s, 42 * s, 34 * s, 3 * s);
    ctx.fill();
    ctx.strokeStyle = '#7d4b28';
    ctx.lineWidth = 1.7 * s;
    ctx.stroke();
    ctx.fillStyle = '#8f5130';
    ctx.beginPath();
    ctx.moveTo(x - 28 * s, y - 29 * s);
    ctx.lineTo(x, y - 51 * s);
    ctx.lineTo(x + 28 * s, y - 29 * s);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#34271c';
    ctx.beginPath();
    ctx.arc(x, y - 13 * s, 10 * s, Math.PI, TAU);
    ctx.lineTo(x + 10 * s, y + 2 * s);
    ctx.lineTo(x - 10 * s, y + 2 * s);
    ctx.closePath();
    ctx.fill();
    this.drawLabel(x, y + 11 * s, 'BISCUIT', s * 0.76);
  }

  drawMarket(sorting) {
    const p = this.px(this.layout.market);
    sorting.push({ y: p.y, draw: () => this.drawMarketArt(p.x, p.y, p.s) });
  }

  drawMarketArt(x, y, s) {
    const ctx = this.ctx;
    const bob = Math.sin(this.time * 1.6) * 1.2 * s;
    shadow(ctx, x, y + 4, 55 * s, 12 * s, 0.18);
    // truck bed
    ctx.save();
    ctx.translate(0, bob);
    ctx.fillStyle = '#e57a5e';
    roundRect(ctx, x - 49 * s, y - 55 * s, 60 * s, 44 * s, 7 * s);
    ctx.fill();
    ctx.strokeStyle = '#9f4536';
    ctx.lineWidth = 2 * s;
    ctx.stroke();
    // cab
    ctx.fillStyle = '#f3c359';
    roundRect(ctx, x + 8 * s, y - 44 * s, 36 * s, 34 * s, 6 * s);
    ctx.fill();
    ctx.strokeStyle = '#a87528';
    ctx.stroke();
    ctx.fillStyle = '#bde4df';
    roundRect(ctx, x + 16 * s, y - 39 * s, 19 * s, 14 * s, 3 * s);
    ctx.fill();
    ctx.strokeStyle = '#fff8e7';
    ctx.lineWidth = 2 * s;
    ctx.beginPath();
    ctx.moveTo(x + 26 * s, y - 38 * s);
    ctx.lineTo(x + 26 * s, y - 26 * s);
    ctx.stroke();
    // wheels
    const wheel = (wx, wy) => {
      ctx.fillStyle = '#433329';
      ctx.beginPath();
      ctx.arc(wx, wy, 8 * s, 0, TAU);
      ctx.fill();
      ctx.fillStyle = '#a49783';
      ctx.beginPath();
      ctx.arc(wx, wy, 3.6 * s, 0, TAU);
      ctx.fill();
      ctx.fillStyle = '#5f5140';
      ctx.beginPath();
      ctx.arc(wx, wy, 1.5 * s, 0, TAU);
      ctx.fill();
    };
    wheel(x - 31 * s, y - 9 * s);
    wheel(x + 26 * s, y - 9 * s);
    // crates / produce
    ctx.fillStyle = '#c99a51';
    roundRect(ctx, x - 44 * s, y - 68 * s, 20 * s, 15 * s, 3 * s);
    ctx.fill();
    ctx.strokeStyle = '#8f6630';
    ctx.lineWidth = 1.2 * s;
    ctx.stroke();
    ctx.fillStyle = '#d9684d';
    roundRect(ctx, x - 20 * s, y - 65 * s, 16 * s, 12 * s, 3 * s);
    ctx.fill();
    // leafy top
    ctx.fillStyle = '#6eae4d';
    ctx.beginPath();
    ctx.arc(x - 13 * s, y - 67 * s, 4 * s, 0, TAU);
    ctx.arc(x - 22 * s, y - 67 * s, 3.5 * s, 0, TAU);
    ctx.fill();
    // awning stripe over bed
    ctx.fillStyle = '#fff4d0';
    roundRect(ctx, x - 51 * s, y - 68 * s, 45 * s, 5 * s, 2 * s);
    ctx.fill();
    ctx.fillStyle = '#d9574f';
    for (let i = 0; i < 4; i += 1) ctx.fillRect(x - 49 * s + i * 11 * s, y - 68 * s, 5.5 * s, 5 * s);
    // dollar sign panel
    ctx.fillStyle = '#fff8e7';
    roundRect(ctx, x - 38 * s, y - 49 * s, 37 * s, 23 * s, 4 * s);
    ctx.fill();
    ctx.fillStyle = '#4e7d45';
    ctx.font = `900 ${20 * s}px "Trebuchet MS", sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('$', x - 19.5 * s, y - 38 * s);
    ctx.restore();
    this.drawLabel(x - 3 * s, y + 14 * s, 'MARKET', s * 0.94);
    this.addHit({ kind: 'market', x, y: y - 28 * s, r: Math.max(42, 54 * s), action: 'Open the market' });
  }

  drawZoneHouses(sorting) {
    Object.entries(this.layout.zones).forEach(([type, zone]) => {
      const z = this.zonePx(zone);
      const x = z.x - z.rx * 0.52;
      const y = z.y - z.ry * 0.3;
      if (type === 'chicken') {
        sorting.push({ y, draw: () => this.drawCoop(x, y, z.s) });
      } else if (type === 'cow') {
        sorting.push({ y, draw: () => this.drawCowShelter(x - 6 * z.s, y, z.s) });
      } else {
        sorting.push({ y, draw: () => this.drawSheepHut(x, y, z.s) });
      }
    });
  }

  drawCoop(x, y, s) {
    const ctx = this.ctx;
    shadow(ctx, x, y + 1, 25 * s, 6 * s, 0.14);
    ctx.fillStyle = '#a55538';
    roundRect(ctx, x - 20 * s, y - 30 * s, 40 * s, 31 * s, 3 * s);
    ctx.fill();
    ctx.strokeStyle = '#6d3425';
    ctx.lineWidth = 1.6 * s;
    ctx.stroke();
    ctx.fillStyle = '#7e3c2d';
    ctx.beginPath();
    ctx.moveTo(x - 26 * s, y - 27 * s);
    ctx.lineTo(x, y - 47 * s);
    ctx.lineTo(x + 26 * s, y - 27 * s);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#f6e1ac';
    ctx.beginPath();
    ctx.arc(x, y - 13 * s, 7 * s, 0, TAU);
    ctx.fill();
    ctx.strokeStyle = '#b49558';
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.fillStyle = '#d9574f';
    ctx.fillRect(x - 3 * s, y - 45 * s, 6 * s, 7 * s);
    // little perch
    ctx.strokeStyle = '#8a5b30';
    ctx.lineWidth = 2 * s;
    ctx.beginPath();
    ctx.moveTo(x + 14 * s, y - 9 * s);
    ctx.lineTo(x + 28 * s, y + 0 * s);
    ctx.stroke();
  }

  drawCowShelter(x, y, s) {
    const ctx = this.ctx;
    shadow(ctx, x, y + 2, 30 * s, 7 * s, 0.13);
    ctx.strokeStyle = '#8d5c31';
    ctx.lineWidth = 3.2 * s;
    ctx.beginPath();
    ctx.moveTo(x - 23 * s, y);
    ctx.lineTo(x - 23 * s, y - 35 * s);
    ctx.moveTo(x + 20 * s, y);
    ctx.lineTo(x + 20 * s, y - 35 * s);
    ctx.stroke();
    ctx.fillStyle = '#d2a55a';
    ctx.beginPath();
    ctx.moveTo(x - 28 * s, y - 32 * s);
    ctx.lineTo(x, y - 45 * s);
    ctx.lineTo(x + 28 * s, y - 32 * s);
    ctx.lineTo(x + 21 * s, y - 27 * s);
    ctx.lineTo(x, y - 36 * s);
    ctx.lineTo(x - 21 * s, y - 27 * s);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#a6783b';
    ctx.lineWidth = 1.4 * s;
    ctx.stroke();
    // hay under shelter
    ctx.fillStyle = '#dbb75c';
    roundRect(ctx, x - 16 * s, y - 10 * s, 30 * s, 9 * s, 4 * s);
    ctx.fill();
  }

  drawSheepHut(x, y, s) {
    const ctx = this.ctx;
    shadow(ctx, x, y + 1, 21 * s, 5 * s, 0.12);
    ctx.fillStyle = '#d7c6a3';
    roundRect(ctx, x - 17 * s, y - 25 * s, 34 * s, 26 * s, 4 * s);
    ctx.fill();
    ctx.strokeStyle = '#a18d6c';
    ctx.lineWidth = 1.4 * s;
    ctx.stroke();
    ctx.fillStyle = '#b7a075';
    ctx.beginPath();
    ctx.moveTo(x - 23 * s, y - 23 * s);
    ctx.lineTo(x, y - 39 * s);
    ctx.lineTo(x + 23 * s, y - 23 * s);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#6e604c';
    ctx.beginPath();
    ctx.arc(x, y - 10 * s, 6 * s, Math.PI, TAU);
    ctx.lineTo(x + 6 * s, y + 1 * s);
    ctx.lineTo(x - 6 * s, y + 1 * s);
    ctx.closePath();
    ctx.fill();
  }

  drawPatches() {
    const ctx = this.ctx;
    const state = this.game.state;
    this.layout.patches.forEach((p, index) => {
      const point = this.px(p);
      const s = point.s;
      const patch = state ? state.patches[index] : { state: index === 1 ? 'ready' : 'growing', progress: 0.7 + index * 0.1 };
      shadow(ctx, point.x, point.y + 5 * s, 37 * s, 9 * s, 0.15);
      ctx.fillStyle = '#6f4c2d';
      ellipse(ctx, point.x, point.y + 2 * s, 36 * s, 16 * s, '#75512f');
      ctx.fillStyle = '#a97c4b';
      ellipse(ctx, point.x, point.y, 32 * s, 13 * s, '#b18555', '#845f37', 1.4 * s);
      ctx.strokeStyle = 'rgba(78,52,29,.38)';
      ctx.lineWidth = 1 * s;
      for (let row = -1; row <= 1; row += 1) {
        ctx.beginPath();
        ctx.ellipse(point.x, point.y + row * 4.5 * s, 25 * s, 6.5 * s, 0, 0.12, Math.PI - 0.12);
        ctx.stroke();
      }
      if (patch.state === 'growing') {
        const pct = clamp(patch.progress, 0, 1);
        const count = Math.ceil(pct * 7);
        for (let i = 0; i < count; i += 1) {
          const px = point.x + (i - 3) * 7 * s;
          const h = (4 + pct * 10) * s;
          ctx.strokeStyle = '#5c9b3c';
          ctx.lineWidth = 1.8 * s;
          ctx.beginPath();
          ctx.moveTo(px, point.y + 4 * s);
          ctx.quadraticCurveTo(px - 2 * s, point.y - h * 0.5, px - 4 * s, point.y - h);
          ctx.moveTo(px, point.y + 4 * s);
          ctx.quadraticCurveTo(px + 2 * s, point.y - h * 0.4, px + 4 * s, point.y - h * 0.75);
          ctx.stroke();
        }
        // water drops
        ctx.fillStyle = 'rgba(114,199,230,.65)';
        for (let i = 0; i < 3; i += 1) {
          ctx.beginPath();
          ctx.arc(point.x - 16 * s + i * 14 * s, point.y + 8 * s, 1.5 * s, 0, TAU);
          ctx.fill();
        }
      } else if (patch.state === 'ready') {
        const bob = Math.sin(this.time * 2.4 + index) * 1.2 * s;
        for (let i = 0; i < 9; i += 1) {
          const px = point.x + (i % 5 - 2) * 8 * s + (i > 4 ? 4 * s : 0);
          const h = (12 + (i % 3) * 5) * s;
          ctx.strokeStyle = i % 3 === 0 ? '#82bf4d' : '#5aa13b';
          ctx.lineWidth = 2 * s;
          ctx.beginPath();
          ctx.moveTo(px, point.y + 3 * s);
          ctx.quadraticCurveTo(px - 3 * s, point.y - h * 0.55, px + (i % 2 ? 4 : -4) * s, point.y - h + bob);
          ctx.stroke();
        }
        ctx.save();
        ctx.globalAlpha = 0.65 + Math.sin(this.time * 4) * 0.15;
        ctx.fillStyle = '#eaf7a0';
        for (let i = 0; i < 3; i += 1) {
          ctx.beginPath();
          ctx.arc(point.x - 14 * s + i * 14 * s, point.y - 16 * s, 1.6 * s, 0, TAU);
          ctx.fill();
        }
        ctx.restore();
      } else if (patch.state === 'dry') {
        ctx.strokeStyle = '#6f5538';
        ctx.lineWidth = 1.4 * s;
        ctx.beginPath();
        ctx.moveTo(point.x - 10 * s, point.y - 1 * s);
        ctx.lineTo(point.x - 4 * s, point.y + 2 * s);
        ctx.moveTo(point.x + 3 * s, point.y - 2 * s);
        ctx.lineTo(point.x + 10 * s, point.y + 1 * s);
        ctx.stroke();
      }
      const label = patch.state === 'ready' ? 'HARVEST' : patch.state === 'growing' ? 'GROWING' : 'WATER';
      const by = point.y + 20 * s;
      ctx.save();
      ctx.globalAlpha = patch.state === 'ready' ? 1 : 0.72;
      this.drawLabel(point.x, by, label, s * 0.8);
      ctx.restore();
      this.addHit({
        kind: 'patch',
        index,
        x: point.x,
        y: point.y,
        rx: Math.max(30, 36 * s),
        ry: Math.max(20, 21 * s),
        shape: 'ellipse',
        action: patch.state === 'ready' ? 'Harvest feed' : patch.state === 'growing' ? 'Growing feed…' : 'Water this patch',
      });
    });
  }

  // ---------- animals ----------
  drawPreviewAnimals(sorting) {
    const previews = [
      { type: 'chicken', ox: -0.2, oy: 0.2, seed: 1 },
      { type: 'chicken', ox: 0.5, oy: 0.45, seed: 2 },
      { type: 'cow', ox: -0.4, oy: 0.15, seed: 3 },
      { type: 'sheep', ox: 0.3, oy: 0.3, seed: 4 },
    ];
    previews.forEach((animal) => {
      const pos = this.animalPos(animal);
      const bob = Math.sin(this.time * 1.8 + animal.seed) * 1.2;
      sorting.push({ y: pos.y, draw: () => this.drawAnimal(animal.type, pos.x, pos.y + bob, pos.s, animal.seed, 'idle', 1) });
    });
  }

  drawAnimals(sorting) {
    const state = this.game.state;
    ['chicken', 'cow', 'sheep'].forEach((type) => {
      state.animals[type].forEach((animal) => {
        const pos = this.animalPos(animal);
        const bob = Math.sin(this.time * (animal.state === 'ready' ? 3.1 : 1.8) + animal.seed) * (animal.state === 'ready' ? 1.6 : 0.8);
        sorting.push({
          y: pos.y,
          draw: () => {
            this.drawAnimal(type, pos.x, pos.y + bob, pos.s, animal.seed, animal.state, animal.progress / ANIMALS[type].duration, animal);
            if (animal.state === 'ready') this.drawProductBubble(pos.x + 21 * pos.s, pos.y - 45 * pos.s, ANIMALS[type].product, Math.max(0.98, pos.s * 0.86), this.time, true);
            else if (animal.state === 'hungry') this.drawProductBubble(pos.x + 21 * pos.s, pos.y - 45 * pos.s, 'feed', Math.max(0.86, pos.s * 0.76), this.time, false);
            else if (animal.state === 'producing') this.drawProgressRing(pos.x + 21 * pos.s, pos.y - 44 * pos.s, Math.max(0.7, pos.s * 0.62), animal.progress / ANIMALS[type].duration);
          },
        });
        const r = Math.max(28, (type === 'cow' ? 36 : type === 'sheep' ? 31 : 24) * pos.s);
        this.addHit({
          kind: 'animal',
          id: animal.id,
          type,
          x: pos.x,
          y: pos.y - 20 * pos.s,
          r,
          action: animal.state === 'ready' ? `Collect ${ANIMALS[type].productName.toLowerCase()}` : animal.state === 'hungry' ? 'Needs feed' : 'Say hello',
        });
        // Product bubble is easier to tap than the animal itself.
        if (animal.state === 'ready' || animal.state === 'hungry') {
          this.addHit({
            kind: 'animal',
            id: animal.id,
            type,
            x: pos.x + 21 * pos.s,
            y: pos.y - 45 * pos.s,
            r: Math.max(26, 24 * pos.s),
            action: animal.state === 'ready' ? `Collect ${ANIMALS[type].productName.toLowerCase()}` : 'Needs feed',
          });
        }
      });
    });
  }

  drawAnimal(type, x, y, s, seed, state, progress, animal) {
    if (type === 'chicken') this.drawChicken(x, y, s, seed, state);
    else if (type === 'cow') this.drawCow(x, y, s, seed, state);
    else this.drawSheep(x, y, s, seed, state);
  }

  drawChicken(x, y, s, seed, state) {
    const ctx = this.ctx;
    const t = this.time + seed;
    const peck = state === 'producing' ? Math.max(0, Math.sin(t * 2.2)) * 2.2 : 0;
    shadow(ctx, x, y + 1, 13 * s, 3.4 * s, 0.17);
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(s, s);
    const legY = -2;
    ctx.strokeStyle = '#df8b38';
    ctx.lineWidth = 1.7;
    ctx.beginPath();
    ctx.moveTo(-4, legY - 5);
    ctx.lineTo(-5, legY + 2);
    ctx.moveTo(4, legY - 5);
    ctx.lineTo(5, legY + 2);
    ctx.stroke();
    // tail
    ctx.fillStyle = '#f9ebc8';
    ctx.beginPath();
    ctx.ellipse(-19, -22, 8, 11, -0.55, 0, TAU);
    ctx.ellipse(-23, -17, 5, 8, -0.8, 0, TAU);
    ctx.fill();
    // body
    ctx.fillStyle = '#fff7e0';
    ctx.strokeStyle = '#d8c699';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.ellipse(0, -18, 18, 15, -0.06, 0, TAU);
    ctx.fill();
    ctx.stroke();
    // wing
    ctx.fillStyle = '#f2e1b8';
    ctx.beginPath();
    ctx.ellipse(-2, -17, 10, 8, 0.2, 0, TAU);
    ctx.fill();
    ctx.strokeStyle = '#ddcda4';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(-3, -17, 7, 0.1, 2.7);
    ctx.stroke();
    // head
    const headY = -37 + peck;
    ctx.strokeStyle = '#e0cfa5';
    ctx.beginPath();
    ctx.moveTo(11, -31);
    ctx.lineTo(14, headY + 9);
    ctx.stroke();
    ctx.fillStyle = '#fff9e9';
    ctx.beginPath();
    ctx.arc(15, headY, 10, 0, TAU);
    ctx.fill();
    ctx.strokeStyle = '#d8c699';
    ctx.stroke();
    // comb
    ctx.fillStyle = '#db4f45';
    ctx.beginPath();
    ctx.arc(11, headY - 10, 3.3, 0, TAU);
    ctx.arc(15.5, headY - 12, 3.8, 0, TAU);
    ctx.arc(20, headY - 9, 2.8, 0, TAU);
    ctx.fill();
    // beak
    ctx.fillStyle = '#e9a638';
    ctx.beginPath();
    ctx.moveTo(24, headY + 1);
    ctx.lineTo(30, headY + 3.5);
    ctx.lineTo(24, headY + 6);
    ctx.closePath();
    ctx.fill();
    // wattle
    ctx.fillStyle = '#d9574f';
    ctx.beginPath();
    ctx.ellipse(22, headY + 9, 2.3, 3.4, 0.2, 0, TAU);
    ctx.fill();
    // eye
    ctx.fillStyle = '#2b2a21';
    ctx.beginPath();
    ctx.arc(19, headY - 2, 1.5, 0, TAU);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(19.6, headY - 2.6, 0.6, 0, TAU);
    ctx.fill();
    ctx.restore();
    if (state === 'hungry') this.drawMood(x + 20 * s, y - 48 * s, '!', s);
  }

  drawCow(x, y, s, seed, state) {
    const ctx = this.ctx;
    const t = this.time + seed;
    const chew = state === 'producing' ? Math.sin(t * 4) * 1.2 : 0;
    shadow(ctx, x, y + 1, 27 * s, 6 * s, 0.17);
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(s, s);
    // legs
    ctx.strokeStyle = '#ded6c2';
    ctx.lineWidth = 4.2;
    ctx.lineCap = 'round';
    const legShift = Math.sin(t * 1.2) * 0.8;
    [[-14, 0], [-8, 1], [9, 0], [15, 1]].forEach(([lx, ph]) => {
      ctx.beginPath();
      ctx.moveTo(lx, -18);
      ctx.lineTo(lx + legShift * ph, -1);
      ctx.stroke();
    });
    ctx.fillStyle = '#5e4c3b';
    [[-14, 0], [-8, 1], [9, 0], [15, 1]].forEach(([lx, ph]) => {
      ctx.beginPath();
      ctx.ellipse(lx + legShift * ph, 0, 3, 1.7, 0, 0, TAU);
      ctx.fill();
    });
    // tail
    ctx.strokeStyle = '#d7cdb6';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-23, -31);
    ctx.quadraticCurveTo(-32, -27, -30, -18 + Math.sin(t * 1.7) * 2);
    ctx.stroke();
    ctx.fillStyle = '#5b4b3b';
    ctx.beginPath();
    ctx.ellipse(-30, -16 + Math.sin(t * 1.7) * 2, 3, 5, 0.2, 0, TAU);
    ctx.fill();
    // body
    ctx.fillStyle = '#fffbf0';
    ctx.strokeStyle = '#d5ccb9';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.ellipse(0, -31, 27, 19, -0.03, 0, TAU);
    ctx.fill();
    ctx.stroke();
    // patches
    ctx.fillStyle = '#54473b';
    ctx.beginPath();
    ctx.ellipse(-10, -35, 8, 6, -0.4, 0, TAU);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(7, -24, 6, 4, 0.2, 0, TAU);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(15, -39, 4, 5, -0.1, 0, TAU);
    ctx.fill();
    // udder
    ctx.fillStyle = '#f2a8a0';
    ctx.beginPath();
    ctx.ellipse(5, -15, 7, 4, 0, 0, TAU);
    ctx.fill();
    // neck/head
    ctx.fillStyle = '#fffbf0';
    ctx.strokeStyle = '#d5ccb9';
    ctx.beginPath();
    ctx.ellipse(25, -45, 14, 12, 0.2, 0, TAU);
    ctx.fill();
    ctx.stroke();
    // ears
    ctx.fillStyle = '#e7d9c3';
    ctx.beginPath();
    ctx.ellipse(15, -53, 5, 3, -0.5, 0, TAU);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(34, -55, 5, 3, 0.5, 0, TAU);
    ctx.fill();
    // horns
    ctx.strokeStyle = '#c8ae7f';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(20, -59, 3.5, 3.5, 6.1);
    ctx.arc(30, -60, 3.5, 3.5, 6.1);
    ctx.stroke();
    // snout
    ctx.fillStyle = '#e8b1a6';
    ctx.beginPath();
    ctx.ellipse(31, -40 + chew, 8, 5.4, 0.1, 0, TAU);
    ctx.fill();
    ctx.fillStyle = '#b96a62';
    ctx.beginPath();
    ctx.arc(29, -41 + chew, 1, 0, TAU);
    ctx.arc(33, -40 + chew, 1, 0, TAU);
    ctx.fill();
    // eye
    ctx.fillStyle = '#312b23';
    ctx.beginPath();
    ctx.arc(24, -49, 1.7, 0, TAU);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(24.6, -49.5, 0.6, 0, TAU);
    ctx.fill();
    ctx.restore();
  }

  drawSheep(x, y, s, seed, state) {
    const ctx = this.ctx;
    const t = this.time + seed;
    shadow(ctx, x, y + 1, 23 * s, 5 * s, 0.15);
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(s, s);
    // legs
    ctx.strokeStyle = '#5f584a';
    ctx.lineWidth = 3.2;
    ctx.lineCap = 'round';
    const shift = Math.sin(t * 1.1) * 0.7;
    [[-9, 0], [-4, 1], [7, 0], [12, 1]].forEach(([lx, ph]) => {
      ctx.beginPath();
      ctx.moveTo(lx, -16);
      ctx.lineTo(lx + shift * ph, -1);
      ctx.stroke();
    });
    // wool body
    const wool = [[-15, -27, 10], [-6, -34, 11], [5, -33, 12], [15, -27, 10], [1, -25, 13], [-12, -20, 9], [12, -20, 9]];
    wool.forEach(([dx, dy, r], i) => {
      ctx.fillStyle = i % 2 ? '#fffdf2' : '#f8f1dc';
      ctx.beginPath();
      ctx.arc(dx, dy, r, 0, TAU);
      ctx.fill();
    });
    // head
    ctx.fillStyle = '#4f4a3f';
    ctx.beginPath();
    ctx.ellipse(22, -39, 9, 8, 0.18, 0, TAU);
    ctx.fill();
    // ears
    ctx.fillStyle = '#625b4c';
    ctx.beginPath();
    ctx.ellipse(15, -45, 4.5, 2.5, -0.45, 0, TAU);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(28, -46, 4.5, 2.5, 0.45, 0, TAU);
    ctx.fill();
    // face fluff
    ctx.fillStyle = '#fff9e8';
    ctx.beginPath();
    ctx.arc(18, -42, 3.2, 0, TAU);
    ctx.arc(22, -45, 3, 0, TAU);
    ctx.fill();
    // eyes
    ctx.fillStyle = '#f8ebc4';
    ctx.beginPath();
    ctx.arc(22, -40, 1.8, 0, TAU);
    ctx.fill();
    ctx.fillStyle = '#2f2a23';
    ctx.beginPath();
    ctx.arc(22.6, -40, 1, 0, TAU);
    ctx.fill();
    // snout
    ctx.fillStyle = '#756c5b';
    ctx.beginPath();
    ctx.ellipse(27, -34, 4.6, 3.2, 0.1, 0, TAU);
    ctx.fill();
    ctx.fillStyle = '#37322b';
    ctx.beginPath();
    ctx.arc(26, -35, 0.6, 0, TAU);
    ctx.arc(28.5, -35, 0.6, 0, TAU);
    ctx.fill();
    ctx.restore();
    if (state === 'hungry') this.drawMood(x + 16 * s, y - 50 * s, '!', s);
  }

  drawProgressRing(x, y, s, progress) {
    if (progress == null) return;
    const ctx = this.ctx;
    const pct = clamp(progress, 0, 1);
    ctx.save();
    ctx.globalAlpha = 0.85;
    ctx.fillStyle = 'rgba(255,250,235,.84)';
    ctx.beginPath();
    ctx.arc(x, y, 9 * s, 0, TAU);
    ctx.fill();
    ctx.strokeStyle = 'rgba(70,100,60,.18)';
    ctx.lineWidth = 2.4 * s;
    ctx.beginPath();
    ctx.arc(x, y, 7 * s, 0, TAU);
    ctx.stroke();
    ctx.strokeStyle = '#77b04d';
    ctx.beginPath();
    ctx.arc(x, y, 7 * s, -Math.PI / 2, -Math.PI / 2 + TAU * pct);
    ctx.stroke();
    ctx.restore();
  }

  drawProductBubble(x, y, product, s, time, glow) {
    const ctx = this.ctx;
    const bounce = Math.sin(time * 3.2 + x * 0.02) * 2 * s;
    ctx.save();
    ctx.translate(x, y + bounce);
    if (glow) {
      const grd = ctx.createRadialGradient(0, 0, 2, 0, 0, 24 * s);
      grd.addColorStop(0, 'rgba(255, 240, 158, .62)');
      grd.addColorStop(1, 'rgba(255, 240, 158, 0)');
      ctx.fillStyle = grd;
      ctx.fillRect(-26 * s, -26 * s, 52 * s, 52 * s);
    }
    ctx.fillStyle = '#fffaf0';
    ctx.strokeStyle = '#4b6f44';
    ctx.lineWidth = 1.7 * s;
    ctx.beginPath();
    ctx.arc(0, 0, 16 * s, 0, TAU);
    ctx.fill();
    ctx.stroke();
    // triangle tail
    ctx.beginPath();
    ctx.moveTo(-4 * s, 14 * s);
    ctx.lineTo(1 * s, 22 * s);
    ctx.lineTo(5 * s, 14 * s);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    this.drawProductIcon(product, 0, 0, 22 * s);
    if (glow) {
      ctx.fillStyle = '#ffd45c';
      ctx.beginPath();
      ctx.arc(13 * s, -12 * s, 2.6 * s, 0, TAU);
      ctx.fill();
    }
    ctx.restore();
  }

  drawMood(x, y, text, s) {
    const ctx = this.ctx;
    ctx.save();
    ctx.fillStyle = '#fff5df';
    ctx.strokeStyle = '#a03f35';
    ctx.lineWidth = 1.6 * s;
    ctx.beginPath();
    ctx.arc(x, y, 8 * s, 0, TAU);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#b84338';
    ctx.font = `900 ${12 * s}px "Trebuchet MS", sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, x, y + 0.5 * s);
    ctx.restore();
  }

  drawProductIcon(product, x, y, s) {
    const ctx = this.ctx;
    ctx.save();
    ctx.translate(x, y);
    if (product === 'egg') {
      ctx.fillStyle = '#fff4d8';
      ctx.strokeStyle = '#b8925c';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.ellipse(0, 0, s * 0.36, s * 0.47, 0, 0, TAU);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,.8)';
      ctx.beginPath();
      ctx.ellipse(-s * 0.1, -s * 0.12, s * 0.07, s * 0.12, -0.4, 0, TAU);
      ctx.fill();
    } else if (product === 'milk') {
      ctx.fillStyle = '#f9fdff';
      ctx.strokeStyle = '#68808c';
      ctx.lineWidth = 1.2;
      roundRect(ctx, -s * 0.25, -s * 0.36, s * 0.5, s * 0.72, s * 0.09);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#b7d8e5';
      ctx.fillRect(-s * 0.25, -s * 0.35, s * 0.5, s * 0.16);
      ctx.fillStyle = '#7195a2';
      ctx.fillRect(-s * 0.14, -s * 0.46, s * 0.28, s * 0.12);
      ctx.strokeStyle = '#9bbdca';
      ctx.beginPath();
      ctx.moveTo(-s * 0.17, -s * 0.12);
      ctx.lineTo(s * 0.17, -s * 0.12);
      ctx.stroke();
    } else if (product === 'wool') {
      ctx.fillStyle = '#fffdf2';
      ctx.strokeStyle = '#95866d';
      ctx.lineWidth = 1.1;
      [[-0.2, 0.02, .21], [0.03, -0.14, .24], [0.2, 0.05, .2], [-0.04, 0.16, .22]].forEach(([dx, dy, r]) => {
        ctx.beginPath();
        ctx.arc(dx * s, dy * s, r * s, 0, TAU);
        ctx.fill();
        ctx.stroke();
      });
    } else if (product === 'cake') {
      ctx.fillStyle = '#f7e5b6';
      ctx.strokeStyle = '#7e4b37';
      ctx.lineWidth = 1.1;
      roundRect(ctx, -s * 0.34, -s * 0.12, s * 0.68, s * 0.38, s * 0.06);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#eaa39b';
      roundRect(ctx, -s * 0.31, -s * 0.4, s * 0.62, s * 0.28, s * 0.08);
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = '#fff7e9';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(-s * 0.27, -s * 0.12);
      ctx.quadraticCurveTo(-s * 0.05, -s * 0.02, s * 0.25, -s * 0.13);
      ctx.stroke();
      ctx.fillStyle = '#d94a4a';
      ctx.beginPath();
      ctx.arc(0, -s * 0.47, s * 0.09, 0, TAU);
      ctx.fill();
    } else if (product === 'cheese') {
      ctx.fillStyle = '#ffd663';
      ctx.strokeStyle = '#8f641d';
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(-s * 0.4, s * 0.23);
      ctx.lineTo(-s * 0.2, -s * 0.3);
      ctx.lineTo(s * 0.38, -s * 0.05);
      ctx.lineTo(s * 0.38, s * 0.23);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#d9a62d';
      [[-0.06, 0.05, .06], [0.15, 0.1, .07], [0.27, 0.02, .04]].forEach(([dx, dy, r]) => {
        ctx.beginPath();
        ctx.arc(dx * s, dy * s, r * s, 0, TAU);
        ctx.fill();
      });
    } else if (product === 'yarn') {
      ctx.fillStyle = '#cf8cb8';
      ctx.strokeStyle = '#764365';
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.arc(0, 0, s * 0.38, 0, TAU);
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = '#f5d5e9';
      ctx.lineWidth = 1.2;
      for (let i = -1; i <= 1; i += 1) {
        ctx.beginPath();
        ctx.arc(0, 0, s * 0.26, 0.2 + i * 0.4, 2.5 + i * 0.4);
        ctx.stroke();
      }
    } else if (product === 'water') {
      ctx.fillStyle = '#6dcbe8';
      ctx.strokeStyle = '#2f7e98';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(0, -s * 0.45);
      ctx.bezierCurveTo(-s * 0.28, -s * 0.1, -s * 0.34, s * 0.05, -s * 0.3, s * 0.2);
      ctx.bezierCurveTo(-s * 0.24, s * 0.48, s * 0.24, s * 0.48, s * 0.3, s * 0.2);
      ctx.bezierCurveTo(s * 0.34, s * 0.05, s * 0.28, -s * 0.1, 0, -s * 0.45);
      ctx.fill();
      ctx.stroke();
    } else if (product === 'feed') {
      ctx.strokeStyle = '#5b913e';
      ctx.lineWidth = 1.8;
      ctx.lineCap = 'round';
      for (let i = -1; i <= 1; i += 1) {
        ctx.beginPath();
        ctx.moveTo(i * s * 0.18, s * 0.3);
        ctx.quadraticCurveTo(i * s * 0.28, -s * 0.1, i * s * 0.38, -s * 0.34);
        ctx.stroke();
      }
      ctx.strokeStyle = '#9b6a33';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-s * 0.35, s * 0.31);
      ctx.lineTo(s * 0.35, s * 0.31);
      ctx.stroke();
    } else if (product === 'coin') {
      ctx.fillStyle = '#ffd45c';
      ctx.strokeStyle = '#a96514';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(0, 0, s * 0.38, 0, TAU);
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = '#a96514';
      ctx.lineWidth = 1;

      ctx.beginPath();
      ctx.moveTo(0, -s * 0.2);
      ctx.lineTo(0, s * 0.2);
      ctx.moveTo(-s * 0.12, -s * 0.09);
      ctx.quadraticCurveTo(-s * 0.17, -s * 0.2, 0, -s * 0.19);
      ctx.quadraticCurveTo(s * 0.15, -s * 0.16, 0, 0);
      ctx.quadraticCurveTo(-s * 0.15, s * 0.1, 0, s * 0.19);
      ctx.quadraticCurveTo(s * 0.15, s * 0.18, s * 0.13, s * 0.1);
      ctx.stroke();
    }
    ctx.restore();
  }

  // ---------- dog and bears ----------
  drawDog(sorting) {
    const state = this.game.state;
    if (!state.dogOwned || !state.dog) return;
    const d = state.dog;
    const x = d.x * this.w;
    const y = d.y * this.h;
    const s = this.layout.scale * 0.82;
    sorting.push({ y, draw: () => this.drawDogArt(x, y, s, state.bears.some((b) => b.state === 'active')) });
  }

  drawDogArt(x, y, s, alert) {
    const ctx = this.ctx;
    const t = this.time;
    shadow(ctx, x, y + 1, 15 * s, 3.5 * s, 0.17);
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(s, s);
    const bounce = Math.abs(Math.sin(t * 6)) * (alert ? 3 : 0);
    ctx.translate(0, -bounce);
    // tail
    ctx.strokeStyle = '#a66b34';
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-13, -12);
    ctx.quadraticCurveTo(-24, -19 + Math.sin(t * 10) * 4, -20, -27);
    ctx.stroke();
    // legs
    ctx.strokeStyle = '#bb7b3e';
    ctx.lineWidth = 3;
    [[-8, 0], [6, 1]].forEach(([lx, p]) => {
      ctx.beginPath();
      ctx.moveTo(lx, -8);
      ctx.lineTo(lx + Math.sin(t * 5 + p) * 2, 0);
      ctx.stroke();
    });
    // body
    ctx.fillStyle = '#c98b4c';
    ctx.beginPath();
    ctx.ellipse(0, -16, 14, 9, 0, 0, TAU);
    ctx.fill();
    ctx.fillStyle = '#e4b477';
    ctx.beginPath();
    ctx.ellipse(-1, -12, 9, 4, 0, 0, TAU);
    ctx.fill();
    // head
    ctx.fillStyle = '#c98b4c';
    ctx.beginPath();
    ctx.ellipse(12, -27, 9, 8, 0.15, 0, TAU);
    ctx.fill();
    // ears
    ctx.fillStyle = '#9b6330';
    ctx.beginPath();
    ctx.ellipse(7, -33, 3, 5, -0.4, 0, TAU);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(18, -33, 3, 5, 0.4, 0, TAU);
    ctx.fill();
    // muzzle
    ctx.fillStyle = '#e8c18b';
    ctx.beginPath();
    ctx.ellipse(18, -24, 5, 4, 0, 0, TAU);
    ctx.fill();
    ctx.fillStyle = '#3b2b1d';
    ctx.beginPath();
    ctx.arc(20, -25, 1.2, 0, TAU);
    ctx.fill();
    // eye
    ctx.beginPath();
    ctx.arc(12, -28, 1.2, 0, TAU);
    ctx.fill();
    // tongue
    if (alert) {
      ctx.fillStyle = '#e57c7b';
      ctx.beginPath();
      ctx.ellipse(20, -20, 2.4, 2, 0.2, 0, TAU);
      ctx.fill();
    }
    ctx.restore();
  }

  drawBears(sorting) {
    const state = this.game.state;
    state.bears.forEach((bear) => {
      if (bear.state === 'gone') return;
      const x = bear.x * this.w;
      const y = bear.y * this.h;
      const s = this.layout.scale * 1.03;
      sorting.push({ y, draw: () => this.drawBearArt(x, y, s, bear) });
      this.addHit({ kind: 'bear', id: bear.id, x, y: y - 30 * s, r: Math.max(42, 47 * s), action: 'Tap the bear!' });
    });
  }

  drawBearArt(x, y, s, bear) {
    const ctx = this.ctx;
    const t = this.time;
    const moving = bear.state === 'active' || bear.state === 'enter' || bear.state === 'flee';
    const sway = moving ? Math.sin(t * 8 + bear.seed) : Math.sin(t * 2) * 0.4;
    const hurt = Math.max(0, bear.hitFlash || 0);
    shadow(ctx, x, y + 2, 31 * s, 8 * s, 0.25);
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(s, s);
    if (bear.state === 'flee') ctx.rotate(-0.08);
    // legs
    ctx.fillStyle = '#74432a';
    [[-15, -4], [13, -4]].forEach(([lx, off], i) => {
      ctx.beginPath();
      ctx.ellipse(lx + sway * 3 * (i ? 1 : -1), -4 + off, 7, 5, 0, 0, TAU);
      ctx.fill();
    });
    // body
    ctx.fillStyle = hurt > 0 ? '#b8744c' : '#845131';
    ctx.beginPath();
    ctx.ellipse(0, -30, 24, 28, 0, 0, TAU);
    ctx.fill();
    ctx.fillStyle = '#b98254';
    ctx.beginPath();
    ctx.ellipse(0, -23, 13, 17, 0, 0, TAU);
    ctx.fill();
    // arms
    ctx.fillStyle = '#78472c';
    ctx.beginPath();
    ctx.ellipse(-21, -33 + sway * 2, 8, 14, 0.25, 0, TAU);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(21, -33 - sway * 2, 8, 14, -0.25, 0, TAU);
    ctx.fill();
    // head
    ctx.fillStyle = hurt > 0 ? '#bd7a51' : '#8d5734';
    ctx.beginPath();
    ctx.ellipse(0, -62, 22, 20, 0, 0, TAU);
    ctx.fill();
    // ears
    ctx.fillStyle = '#74432a';
    ctx.beginPath();
    ctx.arc(-17, -77, 7, 0, TAU);
    ctx.arc(17, -77, 7, 0, TAU);
    ctx.fill();
    ctx.fillStyle = '#c59268';
    ctx.beginPath();
    ctx.arc(-17, -77, 3.4, 0, TAU);
    ctx.arc(17, -77, 3.4, 0, TAU);
    ctx.fill();
    // muzzle
    ctx.fillStyle = '#d5a171';
    ctx.beginPath();
    ctx.ellipse(0, -54, 12, 9, 0, 0, TAU);
    ctx.fill();
    ctx.fillStyle = '#3a2418';
    ctx.beginPath();
    ctx.ellipse(0, -57, 4, 3, 0, 0, TAU);
    ctx.fill();
    // eyes
    ctx.fillStyle = '#2b1a11';
    ctx.beginPath();
    ctx.arc(-8, -65, 2.1, 0, TAU);
    ctx.arc(8, -65, 2.1, 0, TAU);
    ctx.fill();
    // angry brows
    ctx.strokeStyle = '#452718';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(-13, -71);
    ctx.lineTo(-4, -68);
    ctx.moveTo(13, -71);
    ctx.lineTo(4, -68);
    ctx.stroke();
    // teeth
    ctx.fillStyle = '#fff8e5';
    ctx.beginPath();
    ctx.moveTo(-5, -52);
    ctx.lineTo(-2, -47);
    ctx.lineTo(1, -52);
    ctx.closePath();
    ctx.moveTo(2, -52);
    ctx.lineTo(5, -47);
    ctx.lineTo(8, -52);
    ctx.closePath();
    ctx.fill();
    // claws
    ctx.strokeStyle = '#f1dfbd';
    ctx.lineWidth = 1.2;
    for (let i = 0; i < 3; i += 1) {
      ctx.beginPath();
      ctx.moveTo(-24 + i * 3, -20);
      ctx.lineTo(-24 + i * 3, -16);
      ctx.moveTo(18 + i * 3, -20);
      ctx.lineTo(18 + i * 3, -16);
      ctx.stroke();
    }
    ctx.restore();
    // health pips
    if (bear.state === 'active' || bear.state === 'enter') {
      const max = bear.maxHp || 3;
      for (let i = 0; i < max; i += 1) {
        ctx.fillStyle = i < bear.hp ? '#e35b4b' : 'rgba(255,248,231,.55)';
        ctx.strokeStyle = 'rgba(88,42,30,.5)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(x + (i - (max - 1) / 2) * 14 * s, y - 95 * s, 4.8 * s, 0, TAU);
        ctx.fill();
        ctx.stroke();
      }
    }
  }

  drawBearHaze() {
    const state = this.game.state;
    if (!state || !state.bears.some((b) => b.state === 'active')) return;
    const ctx = this.ctx;
    const grad = ctx.createRadialGradient(this.w / 2, this.h / 2, this.h * 0.2, this.w / 2, this.h / 2, this.h * 0.75);
    grad.addColorStop(0, 'rgba(150,40,30,0)');
    grad.addColorStop(1, `rgba(150,40,30,${0.12 + Math.sin(this.time * 3) * 0.04})`);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, this.w, this.h);
  }

  // ---------- particles and labels ----------
  drawParticles() {
    const state = this.game.state;
    if (!state) return;
    const ctx = this.ctx;
    state.particles.forEach((p) => {
      const life = clamp(p.life / p.maxLife, 0, 1);
      const x = p.x * this.w;
      const y = p.y * this.h;
      ctx.save();
      ctx.globalAlpha = p.type === 'text' ? Math.min(1, life * 2) : life;
      if (p.type === 'text') {
        ctx.font = `900 ${p.size || 13}px "Trebuchet MS", sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.lineWidth = 3;
        ctx.strokeStyle = 'rgba(37,60,33,.65)';
        ctx.strokeText(p.text, x, y);
        ctx.fillStyle = p.color || '#fff8e7';
        ctx.fillText(p.text, x, y);
      } else if (p.type === 'spark') {
        ctx.translate(x, y);
        ctx.rotate(p.rot || 0);
        ctx.fillStyle = p.color || '#ffe27a';
        const size = (p.size || 4) * (0.5 + life * 0.8);
        ctx.beginPath();
        ctx.moveTo(0, -size);
        ctx.lineTo(size * 0.35, -size * 0.35);
        ctx.lineTo(size, 0);
        ctx.lineTo(size * 0.35, size * 0.35);
        ctx.lineTo(0, size);
        ctx.lineTo(-size * 0.35, size * 0.35);
        ctx.lineTo(-size, 0);
        ctx.lineTo(-size * 0.35, -size * 0.35);
        ctx.closePath();
        ctx.fill();
      } else if (p.type === 'water') {
        ctx.fillStyle = p.color || 'rgba(103,194,225,.9)';
        ctx.beginPath();
        ctx.arc(x, y, (p.size || 3) * life, 0, TAU);
        ctx.fill();
      } else if (p.type === 'coin') {
        this.drawProductIcon('coin', x, y, (p.size || 16) * (0.7 + life * 0.4));
      } else if (p.type === 'leaf') {
        ctx.fillStyle = p.color || '#77b34a';
        ctx.translate(x, y);
        ctx.rotate(p.rot || 0);
        ctx.beginPath();
        ctx.ellipse(0, 0, (p.size || 4) * life, (p.size || 4) * 0.45 * life, 0, 0, TAU);
        ctx.fill();
      } else if (p.type === 'heart') {
        ctx.fillStyle = p.color || '#e57070';
        ctx.translate(x, y);
        const sc = (p.size || 5) * (0.6 + life * 0.4);
        ctx.beginPath();
        ctx.moveTo(0, sc * 0.7);
        ctx.bezierCurveTo(-sc * 1.4, -sc * 0.2, -sc * 0.6, -sc * 1.1, 0, -sc * 0.4);
        ctx.bezierCurveTo(sc * 0.6, -sc * 1.1, sc * 1.4, -sc * 0.2, 0, sc * 0.7);
        ctx.fill();
      } else if (p.type === 'poof') {
        ctx.fillStyle = p.color || 'rgba(240,231,207,.8)';
        ctx.beginPath();
        ctx.arc(x, y, (p.size || 8) * (1.2 - life * 0.4), 0, TAU);
        ctx.fill();
      } else if (p.type === 'ring') {
        ctx.strokeStyle = p.color || 'rgba(255,225,120,.9)';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(x, y, (p.size || 20) * (1.5 - life), 0, TAU);
        ctx.stroke();
      }
      ctx.restore();
    });
  }

  drawLabel(x, y, text, s = 1) {
    const ctx = this.ctx;
    ctx.save();
    ctx.font = `900 ${Math.max(7, 8.5 * s)}px "Trebuchet MS", sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const textWidth = ctx.measureText(text).width;
    const w = textWidth + 13 * s;
    const h = 15 * s;
    ctx.fillStyle = 'rgba(255, 249, 229, .92)';
    roundRect(ctx, x - w / 2, y - h / 2, w, h, h / 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(72, 91, 58, .46)';
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.fillStyle = '#4d6244';
    ctx.fillText(text, x, y + 0.5);
    ctx.restore();
  }

  drawForeground() {
    const ctx = this.ctx;
    // soft vignette
    const v = ctx.createRadialGradient(this.w / 2, this.h * 0.55, this.h * 0.25, this.w / 2, this.h * 0.55, this.h * 0.95);
    v.addColorStop(0, 'rgba(24, 53, 31, 0)');
    v.addColorStop(1, 'rgba(24, 53, 31, .16)');
    ctx.fillStyle = v;
    ctx.fillRect(0, 0, this.w, this.h);
    // pollen
    ctx.save();
    ctx.globalAlpha = 0.5;
    ctx.fillStyle = '#fff3b5';
    for (let i = 0; i < 12; i += 1) {
      const x = ((i * 0.137 + this.time * 0.005 * (1 + i % 3)) % 1) * this.w;
      const y = (0.24 + ((i * 0.197 + this.time * 0.009) % 0.65)) * this.h;
      const r = 1.2 + (i % 3) * 0.7;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, TAU);
      ctx.fill();
    }
    ctx.restore();
  }

  drawTutorialHighlight() {
    if (this.preview) return;
    const highlight = this.game.getTutorialHighlight();
    if (!highlight) return;
    let targets = [];
    if (highlight.kind === 'well') {
      const p = this.px(this.layout.well);
      targets = [{ x: p.x, y: p.y - 22 * p.s, r: 48 * p.s }];
    } else if (highlight.kind === 'patch') {
      const p = this.patchPos(highlight.index ?? 0);
      targets = [{ x: p.x, y: p.y, r: 40 * p.s }];
    } else if (highlight.kind === 'animal') {
      const state = this.game.state;
      const type = highlight.type || 'chicken';
      const animal = state.animals[type]?.[0];
      if (animal) {
        const pos = this.animalPos(animal);
        targets = [{ x: pos.x + 8 * pos.s, y: pos.y - 25 * pos.s, r: 45 * pos.s }];
      }
    } else if (highlight.kind === 'market' || highlight.kind === 'workshop') {
      const p = highlight.kind === 'market' ? this.px(this.layout.market) : this.px(this.layout.workshop);
      targets = [{ x: p.x, y: p.y - 25 * p.s, r: 58 * p.s }];
    }
    const ctx = this.ctx;
    const pulse = (Math.sin(this.time * 4) + 1) / 2;
    ctx.save();
    targets.forEach((t) => {
      ctx.strokeStyle = `rgba(255, 226, 111, ${0.6 + pulse * 0.35})`;
      ctx.lineWidth = 3;
      ctx.setLineDash([7, 6]);
      ctx.lineDashOffset = -this.time * 22;
      ctx.beginPath();
      ctx.arc(t.x, t.y, t.r + pulse * 5, 0, TAU);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = '#ffe06b';
      const ay = t.y - t.r - 24 - Math.sin(this.time * 5) * 5;
      ctx.beginPath();
      ctx.moveTo(t.x - 8, ay);
      ctx.lineTo(t.x + 8, ay);
      ctx.lineTo(t.x, ay + 12);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = 'rgba(108,70,14,.45)';
      ctx.lineWidth = 1.5;
      ctx.stroke();
    });
    ctx.restore();
  }

  drawHover() {
    if (!this.hoverHit || this.preview) return;
    const hit = this.hoverHit;
    const ctx = this.ctx;
    ctx.save();
    ctx.strokeStyle = 'rgba(255, 248, 217, .8)';
    ctx.lineWidth = 2;
    ctx.setLineDash([3, 4]);
    if (hit.shape === 'ellipse') {
      ctx.beginPath();
      ctx.ellipse(hit.x, hit.y, hit.rx + 3, hit.ry + 3, 0, 0, TAU);
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.arc(hit.x, hit.y, hit.r + 2, 0, TAU);
      ctx.stroke();
    }
    ctx.setLineDash([]);
    if (this.pointer && hit.action) {
      const text = hit.action;
      ctx.font = '800 11px "Trebuchet MS", sans-serif';
      const tw = ctx.measureText(text).width;
      const tx = clamp(this.pointer.x + 14, tw / 2 + 12, this.w - tw / 2 - 12);
      const ty = clamp(this.pointer.y - 7, 28, this.h - 24);
      ctx.fillStyle = 'rgba(37, 61, 35, .92)';
      roundRect(ctx, tx - tw / 2 - 8, ty - 20, tw + 16, 22, 8);
      ctx.fill();
      ctx.fillStyle = '#fff7df';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(text, tx, ty - 9);
    }
    ctx.restore();
  }
}
