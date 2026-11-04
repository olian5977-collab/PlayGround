/* Harvest Hustle — original procedural canvas art */

export const TAU = Math.PI * 2;

export function rr(ctx, x, y, w, h, r) {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
}

export function ellipse(ctx, x, y, rx, ry) {
  ctx.beginPath();
  ctx.ellipse(x, y, Math.max(0.1, rx), Math.max(0.1, ry), 0, 0, TAU);
}

export function text(ctx, str, x, y, opts = {}) {
  const { size = 16, weight = 700, color = '#3b2a19', align = 'center', baseline = 'middle', stroke = null, alpha = 1, family = 'Trebuchet MS, Segoe UI, sans-serif' } = opts;
  ctx.save();
  ctx.globalAlpha *= alpha;
  ctx.font = `${weight} ${size}px ${family}`;
  ctx.textAlign = align;
  ctx.textBaseline = baseline;
  if (stroke) {
    ctx.lineJoin = 'round';
    ctx.strokeStyle = stroke;
    ctx.lineWidth = Math.max(2, size * 0.16);
    ctx.strokeText(str, x, y);
  }
  ctx.fillStyle = color;
  ctx.fillText(str, x, y);
  ctx.restore();
}

function shadow(ctx, x, y, rx, ry, a = 0.18) {
  ctx.save();
  ctx.globalAlpha = a;
  ctx.fillStyle = '#25351b';
  ellipse(ctx, x, y, rx, ry);
  ctx.fill();
  ctx.restore();
}

function woodGrain(ctx, x, y, w, h, color = 'rgba(80,45,18,.16)') {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = 1;
  for (let i = 0; i < 4; i++) {
    ctx.beginPath();
    ctx.moveTo(x + 4, y + 6 + i * (h / 4));
    ctx.bezierCurveTo(x + w * 0.3, y + 2 + i * (h / 4), x + w * 0.7, y + 9 + i * (h / 4), x + w - 4, y + 6 + i * (h / 4));
    ctx.stroke();
  }
  ctx.restore();
}

/* ---------------------------------------------------------------- ground */

export function drawGround(ctx, layout, decor, time) {
  const { W, H, zones } = layout;
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#a9d97d');
  g.addColorStop(0.55, '#8ec865');
  g.addColorStop(1, '#77b354');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);

  // Mown stripes
  ctx.save();
  ctx.globalAlpha = 0.09;
  for (let i = 0; i < W + H; i += 90) {
    ctx.fillStyle = i % 180 === 0 ? '#ffffff' : '#3d7329';
    ctx.beginPath();
    ctx.moveTo(i, 0); ctx.lineTo(i + 46, 0); ctx.lineTo(i + 46 - H * 0.45, H); ctx.lineTo(i - H * 0.45, H);
    ctx.closePath(); ctx.fill();
  }
  ctx.restore();

  // Soft green patches
  for (let i = 0; i < 18; i++) {
    const px = ((i * 761) % W);
    const py = ((i * 431) % H);
    ctx.save();
    ctx.globalAlpha = 0.05;
    ctx.fillStyle = i % 2 ? '#2f6b25' : '#efffdc';
    ellipse(ctx, px, py, 60 + (i % 4) * 20, 26 + (i % 3) * 12);
    ctx.fill();
    ctx.restore();
  }

  drawPaths(ctx, layout);

  // Scattered tufts, flowers and rocks
  if (decor) {
    for (const d of decor) drawDecor(ctx, d, time);
  }

  // Edge vignette
  const v = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.36, W / 2, H / 2, Math.max(W, H) * 0.75);
  v.addColorStop(0, 'rgba(25,50,18,0)');
  v.addColorStop(1, 'rgba(21,43,15,.28)');
  ctx.fillStyle = v;
  ctx.fillRect(0, 0, W, H);
}

function drawPaths(ctx, layout) {
  const { W, H, zones, portrait } = layout;
  const roadY = zones.dock.y + zones.dock.h * 0.55;
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  const pathA = () => {
    ctx.beginPath();
    if (portrait) {
      ctx.moveTo(46, zones.pasture.y + zones.pasture.h * 0.4);
      ctx.bezierCurveTo(90, zones.field.y + 20, 115, zones.field.y + zones.field.h, 300, zones.factories.y + 60);
      ctx.lineTo(zones.dock.x + zones.dock.w * 0.5, zones.dock.y - 20);
    } else {
      const px = zones.pasture.x + zones.pasture.w * 0.72;
      const py = zones.pasture.y + zones.pasture.h - 6;
      ctx.moveTo(px, py);
      ctx.bezierCurveTo(px + 18, py + 46, zones.dock.x + 54, roadY - 92, zones.dock.x + 116, roadY - 44);
      ctx.moveTo(zones.field.x + zones.field.w * 0.48, zones.field.y + zones.field.h - 6);
      ctx.bezierCurveTo(zones.field.x + zones.field.w * 0.55, roadY - 96, zones.dock.x + 286, roadY - 104, zones.dock.x + zones.dock.w * 0.63, roadY - 48);
    }
    ctx.stroke();
  };

  ctx.strokeStyle = '#c9a871';
  ctx.lineWidth = portrait ? 46 : 54;
  pathA();

  ctx.strokeStyle = 'rgba(238,214,163,.5)';
  ctx.lineWidth = portrait ? 26 : 30;
  pathA();
  ctx.restore();

  // Dock road
  const d = zones.dock;
  ctx.save();
  ctx.fillStyle = '#b9a27b';
  rr(ctx, d.x - 6, roadY - 42, d.w + 12, 116, 16); ctx.fill();
  ctx.fillStyle = '#a48e69';
  rr(ctx, d.x - 6, roadY - 42, d.w + 12, 16, 8); ctx.fill();
  ctx.strokeStyle = 'rgba(97,78,53,.25)';
  ctx.lineWidth = 2;
  ctx.setLineDash([16, 16]);
  ctx.beginPath(); ctx.moveTo(d.x + 20, roadY + 16); ctx.lineTo(d.x + d.w - 20, roadY + 16); ctx.stroke();
  ctx.restore();
}

function drawDecor(ctx, d, time) {
  const { type, x, y, s = 1, seed = 0 } = d;
  if (type === 'tree') drawTree(ctx, x, y, s, time + seed);
  else if (type === 'bush') drawBush(ctx, x, y, s, time + seed);
  else if (type === 'rock') {
    shadow(ctx, x, y + 2, 13 * s, 5 * s, 0.16);
    ctx.save(); ctx.translate(x, y);
    ctx.fillStyle = '#b9b7a4'; ellipse(ctx, 0, -7 * s, 13 * s, 9 * s); ctx.fill();
    ctx.fillStyle = '#d3d1bf'; ellipse(ctx, -3 * s, -10 * s, 7 * s, 4 * s); ctx.fill();
    ctx.restore();
  } else if (type === 'flower') {
    const sway = Math.sin(time * 1.4 + seed) * 1.2;
    ctx.save(); ctx.translate(x, y);
    ctx.strokeStyle = '#4b8235'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(1, -7, sway, -13); ctx.stroke();
    const colors = ['#fff4d2', '#f7c5d7', '#f2df74', '#e7f4ff'];
    ctx.fillStyle = colors[Math.floor(seed) % colors.length];
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * TAU;
      ellipse(ctx, sway + Math.cos(a) * 3.2, -13 + Math.sin(a) * 3.2, 2.5, 2.5); ctx.fill();
    }
    ctx.fillStyle = '#efb63f'; ellipse(ctx, sway, -13, 1.7, 1.7); ctx.fill();
    ctx.restore();
  } else {
    // grass tuft
    const sway = Math.sin(time * 1.8 + seed) * 1;
    ctx.save(); ctx.translate(x, y);
    ctx.strokeStyle = d.dark ? '#4a802f' : '#5e9a3f';
    ctx.lineWidth = 1.6; ctx.lineCap = 'round';
    for (let i = -1; i <= 1; i++) {
      ctx.beginPath();
      ctx.moveTo(i * 3, 0);
      ctx.quadraticCurveTo(i * 4 + sway, -6, i * 6 + sway, -11 - (i === 0 ? 3 : 0));
      ctx.stroke();
    }
    ctx.restore();
  }
}

export function drawTree(ctx, x, y, s = 1, time = 0) {
  const sway = Math.sin(time * 0.7 + x * 0.02) * 2 * s;
  shadow(ctx, x + 5 * s, y + 2, 34 * s, 11 * s, 0.18);
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = '#7a4e2c';
  rr(ctx, -5 * s, -36 * s, 10 * s, 38 * s, 4 * s); ctx.fill();
  ctx.fillStyle = '#96643b';
  rr(ctx, -2 * s, -34 * s, 4 * s, 32 * s, 2 * s); ctx.fill();
  const blobs = [
    [-24, -48, 24, '#3f7c32'], [22, -50, 25, '#3f7c32'], [0, -68, 27, '#4b8c39'],
    [-10, -84, 20, '#5b9f43'], [16, -82, 17, '#4d913b'], [2, -54, 26, '#478736'],
  ];
  for (const [bx, by, r, c] of blobs) {
    ctx.fillStyle = c;
    ellipse(ctx, bx * s + sway, by * s, r * s, r * 0.86 * s); ctx.fill();
  }
  ctx.fillStyle = 'rgba(255,255,210,.18)';
  ellipse(ctx, -6 * s + sway, -92 * s, 14 * s, 8 * s); ctx.fill();
  ellipse(ctx, 24 * s + sway, -58 * s, 9 * s, 5 * s); ctx.fill();
  ctx.restore();
}

export function drawBush(ctx, x, y, s = 1, time = 0) {
  const sway = Math.sin(time + x) * 0.6;
  shadow(ctx, x, y + 1, 24 * s, 7 * s, 0.15);
  ctx.save(); ctx.translate(x, y);
  const blobs = [[-14, -12, 13], [13, -13, 14], [0, -20, 16], [-2, -9, 12]];
  for (const [bx, by, r] of blobs) {
    ctx.fillStyle = by === -20 ? '#4f913c' : '#3f7c32';
    ellipse(ctx, bx * s + sway, by * s, r * s, r * 0.8 * s); ctx.fill();
  }
  ctx.fillStyle = 'rgba(240,255,200,.25)'; ellipse(ctx, -6 * s + sway, -25 * s, 7 * s, 4 * s); ctx.fill();
  ctx.fillStyle = '#e6748d';
  ellipse(ctx, 10 * s, -16 * s, 2.5 * s, 2.5 * s); ctx.fill();
  ctx.restore();
}

export function drawHay(ctx, x, y, s = 1) {
  shadow(ctx, x, y, 28 * s, 8 * s, 0.16);
  ctx.save(); ctx.translate(x, y);
  ctx.fillStyle = '#d8ab4d'; rr(ctx, -26 * s, -32 * s, 52 * s, 32 * s, 7 * s); ctx.fill();
  ctx.fillStyle = '#c2943b';
  for (let i = -3; i <= 3; i++) { rr(ctx, i * 7 * s - 1, -30 * s, 2 * s, 28 * s, 1 * s); ctx.fill(); }
  ctx.strokeStyle = '#8a6628'; ctx.lineWidth = 2 * s;
  ctx.beginPath(); ctx.moveTo(-13 * s, -33 * s); ctx.lineTo(-13 * s, 0); ctx.moveTo(13 * s, -33 * s); ctx.lineTo(13 * s, 0); ctx.stroke();
  ctx.restore();
}

export function drawCoop(ctx, x, y, s = 1) {
  shadow(ctx, x, y + 2, 34 * s, 9 * s, 0.17);
  ctx.save(); ctx.translate(x, y);
  ctx.fillStyle = '#e8d6ae'; rr(ctx, -28 * s, -40 * s, 56 * s, 40 * s, 4 * s); ctx.fill();
  ctx.fillStyle = '#b5493d';
  ctx.beginPath(); ctx.moveTo(-34 * s, -38 * s); ctx.lineTo(0, -62 * s); ctx.lineTo(34 * s, -38 * s); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#7a3a2c'; rr(ctx, -9 * s, -30 * s, 18 * s, 30 * s, 2 * s); ctx.fill();
  ctx.fillStyle = '#f5c453'; ellipse(ctx, 0, -33 * s, 3 * s, 3 * s); ctx.fill();
  ctx.strokeStyle = '#b99d6d'; ctx.lineWidth = 1.5 * s;
  for (let i = -2; i <= 2; i++) { ctx.beginPath(); ctx.moveTo(i * 10 * s, -38 * s); ctx.lineTo(i * 10 * s, -4 * s); ctx.stroke(); }
  ctx.fillStyle = '#f6efe0'; rr(ctx, 7 * s, -20 * s, 7 * s, 6 * s, 1); ctx.fill();
  ctx.restore();
}

export function drawTrough(ctx, x, y, s = 1) {
  shadow(ctx, x, y + 2, 30 * s, 7 * s, 0.13);
  ctx.save(); ctx.translate(x, y);
  ctx.fillStyle = '#8a5c34'; rr(ctx, -28 * s, -16 * s, 56 * s, 16 * s, 4 * s); ctx.fill();
  ctx.fillStyle = '#5e3c20'; rr(ctx, -25 * s, -13 * s, 50 * s, 7 * s, 3 * s); ctx.fill();
  ctx.fillStyle = '#73b8d1'; rr(ctx, -24 * s, -12 * s, 48 * s, 4 * s, 2 * s); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,.3)'; rr(ctx, -20 * s, -12 * s, 18 * s, 1.5 * s, 1); ctx.fill();
  ctx.restore();
}

export function drawSign(ctx, x, y, label, s = 1, color = '#8a5c34') {
  shadow(ctx, x, y + 2, 22 * s, 5 * s, 0.14);
  ctx.save(); ctx.translate(x, y);
  ctx.fillStyle = '#7a4e2c'; rr(ctx, -2.5 * s, -28 * s, 5 * s, 28 * s, 2 * s); ctx.fill();
  ctx.fillStyle = color; rr(ctx, -24 * s, -46 * s, 48 * s, 22 * s, 4 * s); ctx.fill();
  ctx.strokeStyle = 'rgba(255,245,219,.5)'; ctx.lineWidth = 1.5 * s; rr(ctx, -21 * s, -43 * s, 42 * s, 16 * s, 2 * s); ctx.stroke();
  text(ctx, label, 0, -34 * s, { size: 8.5 * s, color: '#fff5dc', weight: 800 });
  ctx.restore();
}

/* ---------------------------------------------------------------- pasture */

export function drawPastureBase(ctx, zone, time) {
  const { x, y, w, h } = zone;
  ctx.save();
  shadow(ctx, x + w / 2, y + h - 4, w * 0.46, 18, 0.14);
  ctx.fillStyle = '#99d274';
  rr(ctx, x, y, w, h, 20); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,225,.12)';
  rr(ctx, x + 8, y + 7, w - 16, h * 0.4, 15); ctx.fill();
  // faint dirt trails
  ctx.strokeStyle = 'rgba(146,108,66,.18)'; ctx.lineWidth = 11; ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x + w * 0.2, y + h * 0.75);
  ctx.bezierCurveTo(x + w * 0.4, y + h * 0.4, x + w * 0.62, y + h * 0.55, x + w * 0.82, y + h * 0.28);
  ctx.stroke();
  ctx.restore();
  drawFence(ctx, x, y, w, h, false);
  // coop and trough are decorative anchors
  const ps = Math.min(w, h) / 300;
  drawCoop(ctx, x + w * 0.9, y + h * 0.12, 0.82 * ps);
  drawTrough(ctx, x + w * 0.13, y + h * 0.86, 0.85 * ps);
  drawHay(ctx, x + w * 0.82, y + h * 0.87, 0.78 * ps);
  drawSign(ctx, x + 22, y + 18, 'PASTURE', 0.8 * ps);
}

export function drawPastureFront(ctx, zone) {
  drawFence(ctx, zone.x, zone.y, zone.w, zone.h, true);
}

function drawFence(ctx, x, y, w, h, front) {
  const post = (px, py, hgt = 26) => {
    ctx.fillStyle = '#6f4828'; rr(ctx, px - 3, py - hgt, 6, hgt + 3, 2); ctx.fill();
    ctx.fillStyle = '#a97443'; rr(ctx, px - 2, py - hgt + 2, 3, hgt - 2, 1); ctx.fill();
    ctx.fillStyle = '#c28e56'; ellipse(ctx, px, py - hgt, 4, 3); ctx.fill();
  };
  const rail = (x1, y1, x2, y2) => {
    ctx.strokeStyle = '#8a5a32'; ctx.lineWidth = 5; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
    ctx.strokeStyle = '#c18b53'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(x1, y1 - 1); ctx.lineTo(x2, y2 - 1); ctx.stroke();
  };
  ctx.save();
  if (!front) {
    // back and sides
    for (let i = 0; i <= 10; i++) post(x + (w / 10) * i, y + 4);
    rail(x + 3, y + 1, x + w - 3, y + 1);
    rail(x + 3, y + 11, x + w - 3, y + 11);
    for (let i = 0; i <= 4; i++) { post(x + 4, y + (h / 4) * i + 4); post(x + w - 4, y + (h / 4) * i + 4); }
    rail(x + 2, y + 6, x + 2, y + h - 8);
    rail(x + w - 2, y + 6, x + w - 2, y + h - 8);
  } else {
    // front edge only, lower so animals read well
    for (let i = 0; i <= 10; i++) post(x + (w / 10) * i, y + h + 8, 24);
    rail(x + 2, y + h + 2, x + w - 2, y + h + 2);
    rail(x + 2, y + h + 12, x + w - 2, y + h + 12);
  }
  ctx.restore();
}

/* ------------------------------------------------------------------ field */

export function drawFieldBase(ctx, zone) {
  const { x, y, w, h } = zone;
  ctx.save();
  shadow(ctx, x + w / 2, y + h - 2, w * 0.47, 16, 0.14);
  ctx.fillStyle = '#7d5536';
  rr(ctx, x, y, w, h, 18); ctx.fill();
  ctx.fillStyle = '#8d6240';
  rr(ctx, x + 7, y + 7, w - 14, h - 14, 14); ctx.fill();
  ctx.strokeStyle = 'rgba(74,45,24,.22)'; ctx.lineWidth = 3;
  for (let i = 1; i < 4; i++) {
    ctx.beginPath(); ctx.moveTo(x + 14, y + (h / 4) * i); ctx.lineTo(x + w - 14, y + (h / 4) * i); ctx.stroke();
  }
  ctx.restore();
  drawSign(ctx, x + 24, y + 16, 'FIELDS', 0.85);
}

export function plotRect(zone, index) {
  const pad = Math.max(10, zone.w * 0.03);
  const gap = Math.max(8, zone.w * 0.025);
  const cw = (zone.w - pad * 2 - gap * 2) / 3;
  const ch = (zone.h - pad * 2 - gap * 2) / 3;
  const col = index % 3, row = Math.floor(index / 3);
  return { x: zone.x + pad + col * (cw + gap), y: zone.y + pad + row * (ch + gap), w: cw, h: ch };
}

export function drawPlot(ctx, rect, plot, time, hovered, selectedTool) {
  const { x, y, w, h } = rect;
  ctx.save();
  const soil = ctx.createLinearGradient(x, y, x, y + h);
  soil.addColorStop(0, plot.planted ? (plot.watered ? '#62412a' : '#795036') : '#8a6242');
  soil.addColorStop(1, plot.planted ? '#4e3220' : '#69482f');
  ctx.fillStyle = soil;
  rr(ctx, x, y, w, h, 10); ctx.fill();
  ctx.strokeStyle = hovered ? 'rgba(255,240,170,.85)' : 'rgba(61,38,20,.4)';
  ctx.lineWidth = hovered ? 3 : 2;
  rr(ctx, x + 1, y + 1, w - 2, h - 2, 9); ctx.stroke();

  // Furrows
  ctx.strokeStyle = 'rgba(45,27,14,.32)'; ctx.lineWidth = 3; ctx.lineCap = 'round';
  const rows = Math.max(3, Math.floor(h / 18));
  for (let i = 1; i < rows; i++) {
    const yy = y + (h / rows) * i;
    ctx.beginPath(); ctx.moveTo(x + 9, yy); ctx.lineTo(x + w - 9, yy); ctx.stroke();
  }
  // planted moisture speckles
  if (plot.planted) {
    ctx.fillStyle = plot.watered ? 'rgba(82,50,30,.5)' : 'rgba(112,77,49,.28)';
    for (let i = 0; i < 9; i++) {
      ellipse(ctx, x + 12 + ((i * 37) % (w - 24)), y + 10 + ((i * 53) % (h - 20)), 2, 1.2); ctx.fill();
    }
  }
  ctx.restore();
}

export function drawCrop(ctx, type, growth, x, baseY, time, watered) {
  if (!type) return;
  const g = Math.min(1, growth);
  const sway = Math.sin(time * 1.6 + x * 0.03) * (1 + g * 2);
  ctx.save();
  if (type === 'grass') {
    const blades = 7;
    const tall = 10 + g * 34;
    for (let i = 0; i < blades; i++) {
      const ox = (i - blades / 2) * (2 + g * 2.2);
      const hh = tall * (0.65 + ((i * 17) % 10) / 24);
      const lean = ((i - blades / 2) * 2.6) + sway;
      const hue = i % 3 === 0 ? '#79b94f' : '#5c9e3c';
      ctx.strokeStyle = hue; ctx.lineWidth = 2.4; ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(x + ox, baseY);
      ctx.quadraticCurveTo(x + ox * 0.6 + lean * 0.4, baseY - hh * 0.6, x + ox + lean, baseY - hh);
      ctx.stroke();
      if (g > 0.9 && i % 2 === 0) {
        ctx.fillStyle = '#c9df7b';
        ellipse(ctx, x + ox + lean, baseY - hh, 2.2, 4.5); ctx.fill();
      }
    }
    if (g > 0.55) {
      ctx.fillStyle = 'rgba(255,255,180,.14)';
      ellipse(ctx, x, baseY - tall * 0.5, 16, 10); ctx.fill();
    }
  } else {
    const stalks = 6;
    const tall = 12 + g * 38;
    const gold = g > 0.75;
    for (let i = 0; i < stalks; i++) {
      const ox = (i - stalks / 2) * (3.2 + g * 1.5);
      const hh = tall * (0.72 + ((i * 13) % 8) / 22);
      const lean = (i - stalks / 2) * 2 + sway;
      ctx.strokeStyle = gold ? '#c89a3a' : '#7eaa45'; ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(x + ox, baseY);
      ctx.quadraticCurveTo(x + ox + lean * 0.3, baseY - hh * 0.5, x + ox + lean, baseY - hh);
      ctx.stroke();
      if (g > 0.45) {
        ctx.fillStyle = gold ? '#e7bb54' : '#a4c65a';
        for (let k = 0; k < 3; k++) {
          ellipse(ctx, x + ox + lean + (k - 1) * 2, baseY - hh + k * 3.2, 2.8, 4.2); ctx.fill();
        }
        ctx.strokeStyle = gold ? '#f3d883' : '#c3da84'; ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(x + ox + lean, baseY - hh - 3); ctx.lineTo(x + ox + lean + 3, baseY - hh - 8); ctx.stroke();
      }
    }
  }
  ctx.restore();
}

/* ----------------------------------------------------------------- animals */

export function drawAnimal(ctx, type, x, y, opts = {}) {
  const { time = 0, state = 'hungry', facing = 1, phase = 0, scale = 1, walk = 0 } = opts;
  const bob = Math.sin(time * (state === 'producing' ? 7 : 3) + phase) * (state === 'producing' ? 1.6 : 1.1);
  const chew = state === 'producing' ? Math.max(0, Math.sin(time * 9 + phase)) : 0;
  const leg = Math.sin(walk * 9 + phase) * 2;
  shadow(ctx, x, y + 1, (type === 'cow' ? 34 : type === 'sheep' ? 27 : 20) * scale, (type === 'cow' ? 10 : 7) * scale, 0.2);
  ctx.save();
  ctx.translate(x, y + bob);
  ctx.scale(facing * scale, scale);

  if (type === 'chicken') {
    const peck = state === 'producing' ? Math.max(0, Math.sin(time * 8 + phase)) * 4 : 0;
    // legs
    ctx.strokeStyle = '#d98b2b'; ctx.lineWidth = 2.2; ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-4, -4); ctx.lineTo(-6, 0); ctx.moveTo(4 + leg * 0.3, -4); ctx.lineTo(5, 0);
    ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-9, 0); ctx.lineTo(-4, 0); ctx.moveTo(3, 0); ctx.lineTo(8, 0); ctx.stroke();
    // tail
    ctx.fillStyle = '#e7e2ce';
    ctx.beginPath(); ctx.moveTo(-12, -16); ctx.lineTo(-22, -26); ctx.lineTo(-17, -13); ctx.closePath(); ctx.fill();
    // body
    const bg = ctx.createLinearGradient(0, -26, 0, -6);
    bg.addColorStop(0, '#fffdf4'); bg.addColorStop(1, '#ddd6c0');
    ctx.fillStyle = bg;
    ellipse(ctx, -1, -15, 15, 11); ctx.fill();
    // wing
    ctx.fillStyle = '#efe9d8'; ellipse(ctx, -4, -14, 8, 6); ctx.fill();
    ctx.strokeStyle = '#c9c0a7'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(-9, -14); ctx.quadraticCurveTo(-4, -16, 1, -13); ctx.stroke();
    // head
    ctx.save();
    ctx.translate(10, -25 + peck * 0.5); ctx.rotate(peck * 0.03);
    ctx.fillStyle = '#f7f3e4'; ellipse(ctx, 0, 0, 7.5, 7); ctx.fill();
    ctx.fillStyle = '#d8413d';
    for (let i = 0; i < 3; i++) { ellipse(ctx, -3 + i * 3, -7 + (i === 1 ? -2 : 0), 2.4, 3); ctx.fill(); }
    ctx.fillStyle = '#e8564c'; ellipse(ctx, 3, 5.5, 2.2, 3); ctx.fill();
    ctx.fillStyle = '#efab3c';
    ctx.beginPath(); ctx.moveTo(6, -1); ctx.lineTo(13, 2); ctx.lineTo(6, 4); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#33261a'; ellipse(ctx, 2.4, -2, 1.4, 1.6); ctx.fill();
    ctx.fillStyle = '#fff'; ellipse(ctx, 2, -2.6, 0.5, 0.5); ctx.fill();
    ctx.restore();
    // little comb tail highlight
    ctx.fillStyle = 'rgba(255,255,255,.55)'; ellipse(ctx, -3, -21, 6, 3); ctx.fill();
  } else if (type === 'cow') {
    // legs
    ctx.strokeStyle = '#4e4038'; ctx.lineWidth = 4; ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-16, -16); ctx.lineTo(-18, -2); ctx.moveTo(-7, -14); ctx.lineTo(-7, -1);
    ctx.moveTo(9, -14); ctx.lineTo(10, -1); ctx.moveTo(18, -16); ctx.lineTo(21, -2);
    ctx.stroke();
    ctx.fillStyle = '#f0e8d8';
    ellipse(ctx, -18, 0, 5, 3); ctx.fill(); ellipse(ctx, -7, 0, 5, 3); ctx.fill();
    ellipse(ctx, 10, 0, 5, 3); ctx.fill(); ellipse(ctx, 21, 0, 5, 3); ctx.fill();
    // tail
    ctx.strokeStyle = '#5c4b3e'; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.moveTo(-24, -28); ctx.quadraticCurveTo(-32, -18 + Math.sin(time * 2 + phase) * 3, -29, -6); ctx.stroke();
    ctx.fillStyle = '#3f3329'; ellipse(ctx, -29, -5, 2.5, 3.5); ctx.fill();
    // body
    const bg = ctx.createLinearGradient(0, -44, 0, -16);
    bg.addColorStop(0, '#fffdf8'); bg.addColorStop(1, '#ddd4c3');
    ctx.fillStyle = bg;
    ellipse(ctx, -1, -30, 28, 17); ctx.fill();
    // patches
    ctx.fillStyle = '#3f3832';
    ellipse(ctx, -12, -35, 9, 7); ctx.fill();
    ellipse(ctx, 6, -24, 7, 5); ctx.fill();
    ellipse(ctx, 16, -38, 6, 4); ctx.fill();
    ellipse(ctx, -22, -24, 5, 4); ctx.fill();
    // udder
    ctx.fillStyle = '#e8b7b0'; ellipse(ctx, 2, -17, 7, 4); ctx.fill();
    // head
    ctx.save();
    ctx.translate(21, -34); ctx.rotate(chew * 0.03);
    ctx.fillStyle = '#f1e9d9'; ellipse(ctx, 4, 0, 12, 10); ctx.fill();
    ctx.fillStyle = '#4a3f37';
    ellipse(ctx, -6, -8, 3.5, 2); ctx.fill(); ellipse(ctx, 13, -8, 3.5, 2); ctx.fill();
    // horns
    ctx.fillStyle = '#e6d5a8';
    ctx.beginPath(); ctx.moveTo(-2, -10); ctx.quadraticCurveTo(-4, -16, 0, -17); ctx.quadraticCurveTo(0, -12, 2, -9); ctx.fill();
    ctx.beginPath(); ctx.moveTo(10, -10); ctx.quadraticCurveTo(14, -15, 16, -13); ctx.quadraticCurveTo(12, -10, 12, -8); ctx.fill();
    // ears
    ctx.fillStyle = '#d8cbb8';
    ellipse(ctx, -7, -4, 4.5, 2.5); ctx.fill(); ellipse(ctx, 15, -4, 4.5, 2.5); ctx.fill();
    // snout
    ctx.fillStyle = '#e7b3ab'; ellipse(ctx, 7, 4, 8, 5.5); ctx.fill();
    ctx.fillStyle = '#b97872'; ellipse(ctx, 4, 4, 1.2, 1.5); ctx.fill(); ellipse(ctx, 10, 4, 1.2, 1.5); ctx.fill();
    ctx.fillStyle = '#2f271f'; ellipse(ctx, 7, -3, 1.8, 2); ctx.fill();
    ctx.fillStyle = '#fff'; ellipse(ctx, 6.4, -3.6, 0.6, 0.7); ctx.fill();
    // forelock
    ctx.fillStyle = '#4b4138'; ellipse(ctx, 4, -9, 3.4, 2); ctx.fill();
    ctx.restore();
  } else if (type === 'sheep') {
    // legs
    ctx.strokeStyle = '#4b443c'; ctx.lineWidth = 3.2; ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-11, -12); ctx.lineTo(-12, -1); ctx.moveTo(-3, -11); ctx.lineTo(-3, 0);
    ctx.moveTo(7, -11); ctx.lineTo(7, 0); ctx.moveTo(15, -12); ctx.lineTo(16, -1);
    ctx.stroke();
    // fluffy body
    const fluff = [[-16, -26, 12], [-6, -30, 13], [6, -29, 13], [16, -25, 12], [-11, -18, 12], [1, -18, 13], [12, -18, 11], [0, -36, 10]];
    for (const [fx, fy, r] of fluff) {
      ctx.fillStyle = fy < -30 ? '#fffdf4' : '#eee8d8';
      ellipse(ctx, fx, fy, r, r * 0.84); ctx.fill();
    }
    ctx.fillStyle = 'rgba(255,255,255,.6)'; ellipse(ctx, -2, -38, 9, 5); ctx.fill();
    // head
    ctx.save(); ctx.translate(21, -31);
    ctx.fillStyle = '#4d4640'; ellipse(ctx, 3, 1, 9, 8); ctx.fill();
    ctx.fillStyle = '#6b635a'; ellipse(ctx, 4, 3, 7, 5); ctx.fill();
    // ears
    ctx.fillStyle = '#4d4640'; ellipse(ctx, -5, -2, 5, 2.5); ctx.fill(); ellipse(ctx, 11, -3, 5, 2.5); ctx.fill();
    // wool cap
    ctx.fillStyle = '#f6f1e4'; ellipse(ctx, 2, -6, 8, 5); ctx.fill();
    ctx.fillStyle = '#2c251f'; ellipse(ctx, 6, 1, 1.5, 1.7); ctx.fill();
    ctx.fillStyle = '#fff'; ellipse(ctx, 5.5, 0.4, 0.5, 0.6); ctx.fill();
    ctx.restore();
  } else {
    // pig
    // legs
    ctx.strokeStyle = '#c27278'; ctx.lineWidth = 3.4; ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-13, -10); ctx.lineTo(-14, 0); ctx.moveTo(-4, -9); ctx.lineTo(-4, 0);
    ctx.moveTo(6, -9); ctx.lineTo(6, 0); ctx.moveTo(14, -10); ctx.lineTo(15, 0);
    ctx.stroke();
    // curly tail
    ctx.strokeStyle = '#d88b90'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(-20, -25, 4, Math.PI * 0.2, Math.PI * 1.9); ctx.stroke();
    // body
    const bg = ctx.createLinearGradient(0, -34, 0, -8);
    bg.addColorStop(0, '#f9b7bb'); bg.addColorStop(1, '#e29399');
    ctx.fillStyle = bg;
    ellipse(ctx, -1, -21, 22, 15); ctx.fill();
    // head
    ctx.save(); ctx.translate(17, -24);
    ctx.fillStyle = '#f7aeb3'; ellipse(ctx, 2, 0, 12, 10); ctx.fill();
    // ears
    ctx.fillStyle = '#dc8389';
    ctx.beginPath(); ctx.moveTo(-6, -8); ctx.lineTo(-9, -17); ctx.lineTo(0, -11); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(9, -8); ctx.lineTo(12, -16); ctx.lineTo(15, -8); ctx.closePath(); ctx.fill();
    // snout
    ctx.fillStyle = '#ea9aa0'; ellipse(ctx, 9, 4, 6.5, 4.5); ctx.fill();
    ctx.fillStyle = '#b5666d'; ellipse(ctx, 7, 4, 1.1, 1.5); ctx.fill(); ellipse(ctx, 11, 4, 1.1, 1.5); ctx.fill();
    ctx.fillStyle = '#3b2a24'; ellipse(ctx, 4, -3, 1.6, 1.9); ctx.fill();
    ctx.fillStyle = '#fff'; ellipse(ctx, 3.4, -3.6, 0.55, 0.6); ctx.fill();
    ctx.restore();
    // spot
    ctx.fillStyle = 'rgba(210,112,120,.45)'; ellipse(ctx, -9, -28, 7, 5); ctx.fill();
  }
  ctx.restore();
}

export function drawProduct(ctx, type, x, y, scale = 1, time = 0, opts = {}) {
  const { bob = true, dim = false } = opts;
  const t = time + x * 0.01;
  const float = bob ? Math.sin(t * 2.4) * 2 : 0;
  if (!dim) shadow(ctx, x, y + 2, 12 * scale, 4.5 * scale, 0.18);
  ctx.save();
  ctx.translate(x, y - 4 + float);
  ctx.scale(scale, scale);
  if (dim) ctx.globalAlpha = 0.65;
  if (type === 'eggs') {
    const g = ctx.createLinearGradient(-8, -16, 8, 2);
    g.addColorStop(0, '#fffdf0'); g.addColorStop(1, '#e6d5a6');
    ctx.fillStyle = g;
    ellipse(ctx, 0, -7, 8.5, 11); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.75)'; ellipse(ctx, -2.5, -11, 2.6, 4); ctx.fill();
    ctx.fillStyle = '#cdb57a';
    for (let i = 0; i < 5; i++) { ellipse(ctx, -5 + (i * 4) % 11, -4 - (i * 3) % 8, 0.8, 0.8); ctx.fill(); }
  } else if (type === 'milk') {
    // pail
    ctx.strokeStyle = '#8d99a0'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(0, -16, 9, Math.PI * 0.05, Math.PI * 0.95, true); ctx.stroke();
    const g = ctx.createLinearGradient(-9, 0, 9, 0);
    g.addColorStop(0, '#cfd9dd'); g.addColorStop(0.45, '#f4f8f8'); g.addColorStop(1, '#a8b6bc');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.moveTo(-8, -15); ctx.lineTo(8, -15); ctx.lineTo(6, 0); ctx.lineTo(-6, 0); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#fdf7e4'; ellipse(ctx, 0, -15, 8, 3); ctx.fill();
    ctx.fillStyle = '#fff'; ellipse(ctx, -4, -9, 2, 4); ctx.fill();
    ctx.strokeStyle = '#9aa7ad'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(-8, -13); ctx.lineTo(8, -13); ctx.stroke();
  } else if (type === 'wool') {
    for (let i = 0; i < 5; i++) {
      ctx.fillStyle = i % 2 ? '#f8f3e7' : '#e9e1d0';
      ellipse(ctx, -5 + (i % 3) * 5, -9 - Math.floor(i / 3) * 5, 7, 5.5); ctx.fill();
    }
    ctx.strokeStyle = '#b48a4d'; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.moveTo(-8, -7); ctx.lineTo(7, -7); ctx.stroke();
    ctx.fillStyle = '#f4c453'; ellipse(ctx, 0, -7, 2, 2); ctx.fill();
  } else if (type === 'truffles') {
    ctx.fillStyle = '#4a2f1e'; ellipse(ctx, -4, -5, 7, 6); ctx.fill();
    ctx.fillStyle = '#63402a'; ellipse(ctx, 4, -7, 6, 5); ctx.fill();
    ctx.fillStyle = '#7d5537'; ellipse(ctx, -2, -8, 3.5, 3); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.15)';
    for (let i = 0; i < 5; i++) { ellipse(ctx, -6 + i * 3, -6 + (i % 2) * 3, 0.7, 0.7); ctx.fill(); }
    ctx.fillStyle = '#5f9a3e';
    ctx.beginPath(); ctx.ellipse(7, -12, 5, 2.5, -0.6, 0, TAU); ctx.fill();
  } else if (type === 'wheat') {
    ctx.strokeStyle = '#b98b32'; ctx.lineWidth = 2.4;
    for (let i = -1; i <= 1; i++) {
      ctx.beginPath(); ctx.moveTo(i * 3, 0); ctx.quadraticCurveTo(i * 5, -10, i * 4, -18); ctx.stroke();
      ctx.fillStyle = '#e7bb54';
      for (let k = 0; k < 3; k++) { ellipse(ctx, i * 4 + (k % 2 ? 2 : -2), -18 + k * 3, 2.4, 3.2); ctx.fill(); }
    }
    ctx.strokeStyle = '#d2a542'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(-8, -5); ctx.quadraticCurveTo(0, -2, 8, -5); ctx.stroke();
  } else if (type === 'bread') {
    const g = ctx.createLinearGradient(0, -14, 0, 1);
    g.addColorStop(0, '#e5a95c'); g.addColorStop(1, '#b7732f');
    ctx.fillStyle = g;
    rr(ctx, -12, -13, 24, 14, 7); ctx.fill();
    ctx.fillStyle = '#f2c17b'; rr(ctx, -9, -11, 18, 5, 3); ctx.fill();
    ctx.strokeStyle = '#8f5723'; ctx.lineWidth = 2;
    for (let i = -1; i <= 1; i++) { ctx.beginPath(); ctx.moveTo(i * 6 - 2, -9); ctx.lineTo(i * 6 + 2, -5); ctx.stroke(); }
  } else if (type === 'cheese') {
    ctx.fillStyle = '#f4c752';
    ctx.beginPath(); ctx.moveTo(-12, 0); ctx.lineTo(12, 0); ctx.lineTo(10, -9); ctx.lineTo(-6, -14); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ffe28b';
    ctx.beginPath(); ctx.moveTo(-6, -14); ctx.lineTo(10, -9); ctx.lineTo(12, -12); ctx.lineTo(-2, -17); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#f4c752';
    ctx.beginPath(); ctx.moveTo(-12, 0); ctx.lineTo(-6, -14); ctx.lineTo(-2, -17); ctx.lineTo(-5, 0); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#d39c23'; ellipse(ctx, 1, -4, 2, 2.5); ctx.fill(); ellipse(ctx, 7, -5, 1.5, 2); ctx.fill();
  } else if (type === 'cloth') {
    const g = ctx.createLinearGradient(-12, -12, 12, 0);
    g.addColorStop(0, '#a9d2e8'); g.addColorStop(1, '#6e9fbe');
    ctx.fillStyle = g; rr(ctx, -12, -11, 24, 11, 5); ctx.fill();
    ctx.fillStyle = '#c6e4f3'; ellipse(ctx, -12, -5.5, 3.5, 5.5); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,.5)'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(-7, -10); ctx.lineTo(-7, -1); ctx.moveTo(0, -10); ctx.lineTo(0, -1); ctx.moveTo(7, -10); ctx.lineTo(7, -1); ctx.stroke();
    ctx.strokeStyle = '#527c99'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(-12, -7); ctx.lineTo(12, -7); ctx.stroke();
  } else if (type === 'oil') {
    ctx.fillStyle = '#6d8f5b'; rr(ctx, -3, -20, 6, 5, 2); ctx.fill();
    ctx.fillStyle = '#c89a3a'; rr(ctx, -2.5, -23, 5, 4, 1.5); ctx.fill();
    const g = ctx.createLinearGradient(-8, 0, 8, 0);
    g.addColorStop(0, '#d1a53b'); g.addColorStop(0.4, '#f4d36d'); g.addColorStop(1, '#a87d17');
    ctx.fillStyle = g; rr(ctx, -8, -16, 16, 16, 5); ctx.fill();
    ctx.fillStyle = '#fdf1c5'; rr(ctx, -6, -11, 12, 7, 2); ctx.fill();
    ctx.fillStyle = '#7b5a12'; text(ctx, 'OIL', 0, -7.5, { size: 5, weight: 800, color: '#7b5a12' });
    ctx.fillStyle = 'rgba(255,255,255,.5)'; rr(ctx, -6, -15, 2, 10, 1); ctx.fill();
  } else if (type === 'feed') {
    ctx.strokeStyle = '#4f913b'; ctx.lineWidth = 2.5;
    for (let i = -1; i <= 1; i++) {
      ctx.beginPath(); ctx.moveTo(i * 4, 0); ctx.quadraticCurveTo(i * 6, -9, i * 4, -16); ctx.stroke();
    }
    ctx.fillStyle = '#7dbb52'; ellipse(ctx, -3, -11, 2, 4); ctx.fill();
    ellipse(ctx, 4, -8, 2, 4); ctx.fill();
  }
  ctx.restore();
}

/* --------------------------------------------------------------- buildings */

export function drawBarn(ctx, x, y, w, h, time, fill = 0, goods = null) {
  const s = Math.min(w / 280, h / 250);
  ctx.save();
  ctx.translate(x + w / 2, y + h - 6);
  shadow(ctx, 0, 0, w * 0.43, 14 * s, 0.2);

  // Silo behind
  ctx.fillStyle = '#c9c5b2'; rr(ctx, -w * 0.4, -h * 0.78, 34 * s, h * 0.76, 12 * s); ctx.fill();
  ctx.fillStyle = '#ddd9c7'; rr(ctx, -w * 0.4 + 5 * s, -h * 0.75, 9 * s, h * 0.7, 5 * s); ctx.fill();
  ctx.fillStyle = '#8f8b79'; ellipse(ctx, -w * 0.4 + 17 * s, -h * 0.78, 17 * s, 8 * s); ctx.fill();
  ctx.fillStyle = '#a8a491'; rr(ctx, -w * 0.4, -h * 0.5, 34 * s, 3 * s, 1); ctx.fill();

  // Main barn body
  const bw = w * 0.62, bh = h * 0.64;
  const bx = -bw / 2 + 8 * s, by = -bh;
  ctx.fillStyle = '#b8483c'; rr(ctx, bx, by, bw, bh, 5 * s); ctx.fill();
  ctx.fillStyle = '#a23c32'; rr(ctx, bx + bw * 0.72, by, bw * 0.28, bh, 4 * s); ctx.fill();
  // siding
  ctx.strokeStyle = 'rgba(92,30,24,.28)'; ctx.lineWidth = 1.5 * s;
  for (let i = 1; i < 9; i++) {
    const xx = bx + (bw / 9) * i;
    ctx.beginPath(); ctx.moveTo(xx, by + 3 * s); ctx.lineTo(xx, by + bh); ctx.stroke();
  }
  // roof
  ctx.fillStyle = '#7a332b';
  ctx.beginPath();
  ctx.moveTo(bx - 16 * s, by + 4 * s);
  ctx.lineTo(bx + bw * 0.5, by - h * 0.2);
  ctx.lineTo(bx + bw + 16 * s, by + 4 * s);
  ctx.lineTo(bx + bw + 8 * s, by + 18 * s);
  ctx.lineTo(bx - 8 * s, by + 18 * s);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,.13)';
  ctx.beginPath();
  ctx.moveTo(bx + bw * 0.5, by - h * 0.2);
  ctx.lineTo(bx + bw + 16 * s, by + 4 * s);
  ctx.lineTo(bx + bw + 10 * s, by + 9 * s);
  ctx.lineTo(bx + bw * 0.5, by - h * 0.12);
  ctx.closePath(); ctx.fill();
  // loft
  ctx.fillStyle = '#6e2c25'; rr(ctx, bx + bw * 0.5 - 15 * s, by - h * 0.09, 30 * s, 20 * s, 3 * s); ctx.fill();
  ctx.fillStyle = '#f3d27d'; rr(ctx, bx + bw * 0.5 - 11 * s, by - h * 0.09 + 4 * s, 22 * s, 12 * s, 2 * s); ctx.fill();
  ctx.fillStyle = '#8c6a2a'; ctx.fillRect(bx + bw * 0.5 - 1, by - h * 0.09 + 4 * s, 2, 12 * s);
  // doors
  const dw = bw * 0.44, dh = bh * 0.62;
  const dx = bx + bw * 0.5 - dw / 2, dy = by + bh - dh;
  ctx.fillStyle = '#6f2b24'; rr(ctx, dx - 3 * s, dy - 3 * s, dw + 6 * s, dh + 5 * s, 3 * s); ctx.fill();
  ctx.fillStyle = '#f0e6ce'; rr(ctx, dx, dy, dw, dh, 2 * s); ctx.fill();
  ctx.fillStyle = '#b8483c'; ctx.fillRect(dx + dw / 2 - 1.5 * s, dy, 3 * s, dh);
  ctx.strokeStyle = '#8f372d'; ctx.lineWidth = 3 * s;
  ctx.beginPath(); ctx.moveTo(dx + 2 * s, dy + 2 * s); ctx.lineTo(dx + dw - 2 * s, dy + dh - 2 * s);
  ctx.moveTo(dx + dw - 2 * s, dy + 2 * s); ctx.lineTo(dx + 2 * s, dy + dh - 2 * s); ctx.stroke();
  ctx.fillStyle = '#e9bb4e'; ellipse(ctx, dx + dw * 0.42, dy + dh * 0.55, 2.8 * s, 2.8 * s); ctx.fill();
  ctx.fillStyle = '#e9bb4e'; ellipse(ctx, dx + dw * 0.58, dy + dh * 0.55, 2.8 * s, 2.8 * s); ctx.fill();
  // white trim
  ctx.strokeStyle = '#f5ecd7'; ctx.lineWidth = 4 * s;
  ctx.strokeRect(bx + 2 * s, by + 2 * s, bw - 4 * s, bh - 4 * s);
  // sign
  ctx.fillStyle = '#f4e6c3'; rr(ctx, bx + bw * 0.5 - 42 * s, by + 17 * s, 84 * s, 22 * s, 4 * s); ctx.fill();
  ctx.strokeStyle = '#8e382f'; ctx.lineWidth = 2 * s; rr(ctx, bx + bw * 0.5 - 40 * s, by + 19 * s, 80 * s, 18 * s, 3 * s); ctx.stroke();
  text(ctx, 'STORAGE', bx + bw * 0.5, by + 28 * s, { size: 9.5 * s, color: '#7b3229', weight: 800 });

  // Some crates by the barn
  drawCrate(ctx, bx - 26 * s, by + bh - 2 * s, 0.8 * s);
  drawCrate(ctx, bx + bw + 18 * s, by + bh - 2 * s, 0.7 * s);

  // Fill gauge
  const gw = w * 0.66, gx = -gw / 2, gy = 8;
  ctx.fillStyle = 'rgba(39,51,26,.4)'; rr(ctx, gx, gy, gw, 10, 5); ctx.fill();
  ctx.fillStyle = fill > 0.85 ? '#e0784d' : '#8bc94e'; rr(ctx, gx + 1.5, gy + 1.5, (gw - 3) * Math.min(1, fill), 7, 4); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,.45)'; ctx.lineWidth = 1; rr(ctx, gx, gy, gw, 10, 5); ctx.stroke();
  // The gauge sits just below the barn; individual goods counts live in the HUD.
  void goods;
  ctx.restore();
}

function drawCrate(ctx, x, y, s = 1) {
  ctx.fillStyle = '#a9793f'; rr(ctx, x - 12 * s, y - 18 * s, 24 * s, 18 * s, 2 * s); ctx.fill();
  ctx.strokeStyle = '#79522a'; ctx.lineWidth = 1.5 * s;
  rr(ctx, x - 12 * s, y - 18 * s, 24 * s, 18 * s, 2 * s); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x - 10 * s, y - 17 * s); ctx.lineTo(x + 10 * s, y - 1 * s); ctx.moveTo(x + 10 * s, y - 17 * s); ctx.lineTo(x - 10 * s, y - 1 * s); ctx.stroke();
}

export function drawMarket(ctx, x, y, w, h, time, hasGoods) {
  const s = Math.min(w / 270, h / 160);
  ctx.save();
  ctx.translate(x + w / 2, y + h - 8);
  shadow(ctx, 0, 0, w * 0.42, 13 * s, 0.18);
  const sw = 220 * s, sh = 110 * s;
  // posts
  ctx.fillStyle = '#7d532e';
  ctx.fillRect(-sw / 2, -sh, 8 * s, sh); ctx.fillRect(sw / 2 - 8 * s, -sh, 8 * s, sh);
  // counter
  ctx.fillStyle = '#a5753f'; rr(ctx, -sw * 0.52, -44 * s, sw * 1.04, 44 * s, 5 * s); ctx.fill();
  ctx.fillStyle = '#c19155'; rr(ctx, -sw * 0.52, -44 * s, sw * 1.04, 8 * s, 4 * s); ctx.fill();
  // striped awning
  const n = 8;
  for (let i = 0; i < n; i++) {
    ctx.fillStyle = i % 2 ? '#f4e9d2' : '#c74b3f';
    ctx.beginPath();
    const x0 = -sw * 0.58 + (i / n) * sw * 1.16;
    const x1 = -sw * 0.58 + ((i + 1) / n) * sw * 1.16;
    ctx.moveTo(x0, -sh);
    ctx.lineTo(x1, -sh);
    ctx.lineTo(x1 + 3 * s, -sh + 23 * s);
    ctx.quadraticCurveTo((x0 + x1) / 2, -sh + 34 * s, x0 - 3 * s, -sh + 23 * s);
    ctx.closePath(); ctx.fill();
  }
  ctx.fillStyle = 'rgba(80,30,24,.18)'; ctx.fillRect(-sw * 0.58, -sh, sw * 1.16, 7 * s);
  // sign
  ctx.fillStyle = '#f6e9c8'; rr(ctx, -48 * s, -sh - 24 * s, 96 * s, 24 * s, 5 * s); ctx.fill();
  ctx.strokeStyle = '#9a3a31'; ctx.lineWidth = 2.5 * s; rr(ctx, -45 * s, -sh - 21 * s, 90 * s, 18 * s, 3 * s); ctx.stroke();
  text(ctx, 'MARKET', 0, -sh - 12 * s, { size: 11 * s, color: '#8b352c', weight: 800 });
  // produce boxes
  for (let i = 0; i < 3; i++) {
    const bx = -60 * s + i * 46 * s;
    ctx.fillStyle = '#8d5e31'; rr(ctx, bx - 17 * s, -58 * s, 34 * s, 16 * s, 3 * s); ctx.fill();
    ctx.fillStyle = i === 0 ? '#e9b64b' : i === 1 ? '#d9694f' : '#76a84c';
    for (let k = 0; k < 4; k++) { ellipse(ctx, bx - 11 * s + k * 7 * s, -60 * s, 4 * s, 3.5 * s); ctx.fill(); }
  }
  // scale / register
  ctx.fillStyle = '#5f6b63'; rr(ctx, 56 * s, -42 * s, 24 * s, 18 * s, 3 * s); ctx.fill();
  ctx.fillStyle = '#f1d37d'; rr(ctx, 59 * s, -39 * s, 18 * s, 9 * s, 2 * s); ctx.fill();
  // coin bubble
  if (hasGoods) {
    const bob = Math.sin(time * 3) * 2;
    ctx.fillStyle = 'rgba(255,250,222,.95)'; ellipse(ctx, sw * 0.44, -sh - 46 * s + bob, 17 * s, 17 * s); ctx.fill();
    ctx.strokeStyle = '#c89d36'; ctx.lineWidth = 2; ellipse(ctx, sw * 0.44, -sh - 46 * s + bob, 17 * s, 17 * s); ctx.stroke();
    text(ctx, '$', sw * 0.44, -sh - 45 * s + bob, { size: 20 * s, color: '#9b7318' });
  }
  ctx.restore();
}

export function drawFactory(ctx, id, x, y, w, h, state, time) {
  const s = Math.min(w / 190, h / 155);
  const col = { bakery: ['#e7b271', '#a8583d'], dairy: ['#b7d7e7', '#577f93'], loom: ['#cfb2db', '#755287'], press: ['#c2bd82', '#6f6a37'] }[id] || ['#ddd', '#888'];
  const icons = { bakery: 'bread', dairy: 'cheese', loom: 'cloth', press: 'oil' };
  ctx.save();
  ctx.translate(x, y);
  // card base
  ctx.fillStyle = state.unlocked ? 'rgba(255,248,225,.13)' : 'rgba(52,44,30,.22)';
  rr(ctx, 0, 0, w, h, 12); ctx.fill();
  ctx.strokeStyle = state.unlocked ? 'rgba(255,248,225,.3)' : 'rgba(255,248,225,.12)';
  ctx.lineWidth = 1.5; rr(ctx, 0.75, 0.75, w - 1.5, h - 1.5, 12); ctx.stroke();

  ctx.translate(w / 2, h - 16);
  const bw = Math.min(w * 0.78, 156 * s), bh = Math.min(h * 0.58, 90 * s);
  shadow(ctx, 0, 4, bw * 0.45, 8 * s, 0.18);
  // building body
  ctx.fillStyle = col[0]; rr(ctx, -bw / 2, -bh, bw, bh, 4 * s); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,.22)'; rr(ctx, -bw / 2, -bh, bw, 7 * s, 4 * s); ctx.fill();
  // roof
  ctx.fillStyle = col[1];
  ctx.beginPath();
  ctx.moveTo(-bw / 2 - 9 * s, -bh + 2 * s);
  ctx.lineTo(0, -bh - 28 * s);
  ctx.lineTo(bw / 2 + 9 * s, -bh + 2 * s);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,.14)';
  ctx.beginPath(); ctx.moveTo(0, -bh - 28 * s); ctx.lineTo(bw / 2 + 9 * s, -bh + 2 * s); ctx.lineTo(bw * 0.22, -bh + 2 * s); ctx.closePath(); ctx.fill();
  // chimney
  ctx.fillStyle = '#8d6f57'; rr(ctx, bw * 0.2, -bh - 30 * s, 10 * s, 24 * s, 2 * s); ctx.fill();
  if (state.unlocked && state.enabled && state.active) {
    for (let i = 0; i < 3; i++) {
      const t = (time * 0.6 + i * 0.33) % 1;
      ctx.globalAlpha = (1 - t) * 0.35;
      ctx.fillStyle = '#f3f0e8';
      ellipse(ctx, bw * 0.2 + 5 * s + Math.sin(t * 9 + i) * 5 * s, -bh - 36 * s - t * 38 * s, (4 + t * 8) * s, (4 + t * 7) * s);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
  // door
  ctx.fillStyle = '#5f4630'; rr(ctx, -12 * s, -30 * s, 24 * s, 30 * s, 3 * s); ctx.fill();
  ctx.fillStyle = '#e3c47a'; ellipse(ctx, 6 * s, -15 * s, 1.6 * s, 1.6 * s); ctx.fill();
  // windows
  ctx.fillStyle = '#f9e5a7';
  rr(ctx, -bw * 0.34, -bh * 0.7, 16 * s, 13 * s, 2 * s); ctx.fill();
  rr(ctx, bw * 0.16, -bh * 0.7, 16 * s, 13 * s, 2 * s); ctx.fill();
  ctx.strokeStyle = 'rgba(75,55,35,.55)'; ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(-bw * 0.34 + 8 * s, -bh * 0.7); ctx.lineTo(-bw * 0.34 + 8 * s, -bh * 0.7 + 13 * s);
  ctx.moveTo(bw * 0.16 + 8 * s, -bh * 0.7); ctx.lineTo(bw * 0.16 + 8 * s, -bh * 0.7 + 13 * s);
  ctx.stroke();
  // sign
  ctx.fillStyle = '#f7ecd1'; rr(ctx, -34 * s, -bh - 17 * s, 68 * s, 20 * s, 4 * s); ctx.fill();
  ctx.strokeStyle = col[1]; ctx.lineWidth = 2; rr(ctx, -32 * s, -bh - 15 * s, 64 * s, 16 * s, 3 * s); ctx.stroke();
  text(ctx, { bakery: 'BAKERY', dairy: 'DAIRY', loom: 'LOOM', press: 'OIL PRESS' }[id] || 'FACTORY', 0, -bh - 6 * s, { size: 7.5 * s, color: '#5a3d28', weight: 800 });

  // progress bar
  if (state.unlocked) {
    const gw = bw, gy = 8;
    ctx.fillStyle = 'rgba(45,37,24,.38)'; rr(ctx, -gw / 2, gy, gw, 8, 4); ctx.fill();
    const prog = state.blocked ? 1 : Math.min(1, state.progress / Math.max(0.001, state.duration));
    if (prog > 0) {
      const g = ctx.createLinearGradient(-gw / 2, 0, gw / 2, 0);
      g.addColorStop(0, state.blocked ? '#d67b5a' : '#a6d86c'); g.addColorStop(1, state.blocked ? '#e6a34e' : '#6fbb3f');
      ctx.fillStyle = g; rr(ctx, -gw / 2 + 1, gy + 1, (gw - 2) * prog, 6, 3); ctx.fill();
    }
    ctx.strokeStyle = 'rgba(255,255,255,.28)'; ctx.lineWidth = 1; rr(ctx, -gw / 2, gy, gw, 8, 4); ctx.stroke();
    // status badge
    if (!state.enabled) {
      ctx.fillStyle = 'rgba(45,37,24,.72)'; rr(ctx, -34 * s, -bh - 48 * s, 68 * s, 17 * s, 8 * s); ctx.fill();
      text(ctx, 'PAUSED', 0, -bh - 39.5 * s, { size: 7.5 * s, color: '#ffe9ba', weight: 800 });
    } else if (state.blocked) {
      ctx.fillStyle = 'rgba(120,58,32,.8)'; rr(ctx, -42 * s, -bh - 48 * s, 84 * s, 17 * s, 8 * s); ctx.fill();
      text(ctx, 'STORAGE FULL', 0, -bh - 39.5 * s, { size: 7.5 * s, color: '#ffe9ba', weight: 800 });
    } else if (state.active) {
      const spin = time * 5;
      ctx.save(); ctx.translate(bw * 0.32, -bh - 40 * s); ctx.rotate(spin);
      ctx.strokeStyle = '#f4d37b'; ctx.lineWidth = 2 * s;
      for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.arc(0, 0, 6 * s, i * 2.1, i * 2.1 + 1); ctx.stroke(); }
      ctx.restore();
    }
  } else {
    // locked overlay — the building was drawn from the card's bottom-centre,
    // so translate the card-space overlay back to its true bounds.
    const cx = 0, cy = -(h - 16) + h / 2;
    ctx.fillStyle = 'rgba(40,34,24,.62)'; rr(ctx, -w / 2, -(h - 16), w, h, 12); ctx.fill();
    ctx.fillStyle = '#e9d9b3'; rr(ctx, cx - 14, cy - 32, 28, 24, 5); ctx.fill();
    ctx.strokeStyle = '#e9d9b3'; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(cx, cy - 32, 9, Math.PI, 0); ctx.stroke();
    text(ctx, `LEVEL ${state.unlockLevel}`, cx, cy + 8, { size: 11, color: '#f6e9c8', weight: 800, stroke: 'rgba(30,25,15,.6)' });
    text(ctx, 'Locked', cx, cy + 24, { size: 9, color: '#d6c399', weight: 600 });
  }
  ctx.restore();
}

export function drawDock(ctx, zone, time, status, goodsValue) {
  const { x, y, w, h } = zone;
  ctx.save();
  // sign post
  const sx = x + w * 0.16, sy = y + h * 0.52;
  ctx.fillStyle = '#6e4728'; rr(ctx, sx - 3, sy - 66, 6, 66, 2); ctx.fill();
  ctx.fillStyle = '#f3e3bd'; rr(ctx, sx - 54, sy - 82, 108, 42, 5); ctx.fill();
  ctx.strokeStyle = '#8d5b33'; ctx.lineWidth = 3; rr(ctx, sx - 51, sy - 79, 102, 36, 4); ctx.stroke();
  text(ctx, 'MARKET TRUCK', sx, sy - 69, { size: 9, color: '#7a4e2a', weight: 800 });
  text(ctx, status, sx, sy - 54, { size: 8.5, color: status.startsWith('Truck waiting') ? '#3f7d2e' : '#7a5a3d', weight: 700 });
  // parked pallet
  ctx.fillStyle = '#b68a52'; rr(ctx, x + w * 0.76, y + h * 0.58, 68, 14, 3); ctx.fill();
  ctx.fillStyle = '#966c3a'; for (let i = 0; i < 4; i++) rr(ctx, x + w * 0.76 + 5 + i * 17, y + h * 0.58 + 4, 10, 7, 1); ctx.fill();
  // little crates
  ctx.fillStyle = '#a57a43'; rr(ctx, x + w * 0.78, y + h * 0.58 - 22, 22, 20, 2); ctx.fill();
  rr(ctx, x + w * 0.78 + 26, y + h * 0.58 - 18, 18, 16, 2); ctx.fill();
  ctx.strokeStyle = '#7b552a'; ctx.lineWidth = 1.4;
  rr(ctx, x + w * 0.78, y + h * 0.58 - 22, 22, 20, 2); ctx.stroke();
  if (goodsValue > 0) {
    const bob = Math.sin(time * 2.5) * 2;
    ctx.fillStyle = 'rgba(255,250,222,.9)'; ellipse(ctx, x + w * 0.88, y + h * 0.58 - 46 + bob, 15, 15); ctx.fill();
    text(ctx, '$', x + w * 0.88, y + h * 0.58 - 45 + bob, { size: 18, color: '#8f6a12' });
  }
  ctx.restore();
}

export function drawTruck(ctx, x, y, scale, time, opts = {}) {
  const { moving = 0, waiting = false, flash = 0 } = opts;
  const s = scale;
  const bounce = moving ? Math.sin(time * 18) * 1.2 : Math.sin(time * 2.2) * 0.5;
  ctx.save();
  ctx.translate(x, y + bounce);
  shadow(ctx, 4, 10, 92 * s, 15 * s, 0.24);
  ctx.scale(s, s);
  // bed
  ctx.fillStyle = '#9d3d31'; rr(ctx, -20, -46, 100, 42, 6); ctx.fill();
  ctx.fillStyle = '#b84a3b'; rr(ctx, -18, -44, 94, 30, 5); ctx.fill();
  ctx.strokeStyle = '#7c2f26'; ctx.lineWidth = 2;
  for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.moveTo(-12 + i * 24, -43); ctx.lineTo(-12 + i * 24, -15); ctx.stroke(); }
  // produce in bed
  if (!opts.empty) {
    ctx.fillStyle = '#caa05b'; rr(ctx, -6, -58, 26, 15, 3); ctx.fill();
    rr(ctx, 22, -56, 24, 13, 3); ctx.fill();
    drawProduct(ctx, 'cheese', -2, -55, 0.55, time);
    drawProduct(ctx, 'bread', 28, -53, 0.55, time);
    drawProduct(ctx, 'eggs', 50, -54, 0.55, time);
  }
  // cab
  ctx.fillStyle = '#c14e3e'; rr(ctx, -88, -62, 70, 58, 12); ctx.fill();
  ctx.fillStyle = '#a53c31'; rr(ctx, -88, -22, 70, 18, 8); ctx.fill();
  // windshield
  const wg = ctx.createLinearGradient(-80, -58, -30, -30);
  wg.addColorStop(0, '#cfe7ec'); wg.addColorStop(1, '#7ea6b6');
  ctx.fillStyle = wg; rr(ctx, -78, -54, 34, 24, 5); ctx.fill();
  ctx.strokeStyle = '#e8f4f5'; ctx.lineWidth = 2; rr(ctx, -77, -53, 32, 22, 4); ctx.stroke();
  // door & handle
  ctx.strokeStyle = '#8c3027'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-38, -54); ctx.lineTo(-38, -8); ctx.stroke();
  ctx.fillStyle = '#e9c25f'; rr(ctx, -46, -34, 5, 3, 1); ctx.fill();
  // headlight
  ctx.fillStyle = '#ffe9a1'; ellipse(ctx, -88, -18, 5, 7); ctx.fill();
  ctx.fillStyle = '#f3d37c'; rr(ctx, -88, -46, 4, 12, 2); ctx.fill();
  // bumper
  ctx.fillStyle = '#8d8d84'; rr(ctx, -94, -12, 188, 7, 3); ctx.fill();
  // wheels
  const wheel = (wx, r) => {
    ctx.fillStyle = '#2f2f2c'; ellipse(ctx, wx, 4, r, r); ctx.fill();
    ctx.fillStyle = '#5c5c55'; ellipse(ctx, wx, 4, r * 0.55, r * 0.55); ctx.fill();
    ctx.strokeStyle = '#b6b4a5'; ctx.lineWidth = 2;
    const a = time * (moving ? 12 : 2);
    for (let i = 0; i < 4; i++) {
      ctx.beginPath(); ctx.moveTo(wx, 4); ctx.lineTo(wx + Math.cos(a + i * Math.PI / 2) * r * 0.5, 4 + Math.sin(a + i * Math.PI / 2) * r * 0.5); ctx.stroke();
    }
  };
  wheel(-62, 17); wheel(52, 17);
  // market sign on side
  ctx.fillStyle = '#f0dfb5'; rr(ctx, -6, -38, 66, 18, 3); ctx.fill();
  text(ctx, 'FRESH GOODS', 27, -29, { size: 7, color: '#8a3b2c', weight: 800 });
  // waiting glow
  if (waiting) {
    ctx.strokeStyle = `rgba(255,229,120,${0.4 + Math.sin(time * 4) * 0.25 + flash})`;
    ctx.lineWidth = 4;
    rr(ctx, -96, -68, 198, 90, 16); ctx.stroke();
  }
  ctx.restore();
}

export function drawCrow(ctx, x, y, s, time, state = 'warn', alpha = 1) {
  const flap = Math.sin(time * (state === 'dive' ? 24 : 10)) * 0.7;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  ctx.globalAlpha = alpha;
  ctx.fillStyle = '#26262c';
  // body
  ellipse(ctx, 0, 0, 13, 8); ctx.fill();
  // wings
  ctx.beginPath();
  ctx.moveTo(-4, -2);
  ctx.quadraticCurveTo(-22, -14 - flap * 9, -30, 2 - flap * 3);
  ctx.quadraticCurveTo(-16, 3, -4, 5);
  ctx.closePath(); ctx.fill();
  ctx.beginPath();
  ctx.moveTo(4, -2);
  ctx.quadraticCurveTo(22, -14 - flap * 9, 30, 2 - flap * 3);
  ctx.quadraticCurveTo(16, 3, 4, 5);
  ctx.closePath(); ctx.fill();
  // tail
  ctx.beginPath(); ctx.moveTo(-11, 2); ctx.lineTo(-24, 8); ctx.lineTo(-10, 7); ctx.closePath(); ctx.fill();
  // head + beak
  ctx.fillStyle = '#1e1e24'; ellipse(ctx, 10, -5, 6, 5.5); ctx.fill();
  ctx.fillStyle = '#e0a63c';
  ctx.beginPath(); ctx.moveTo(15, -6); ctx.lineTo(24, -3); ctx.lineTo(15, -1); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#f3e9d0'; ellipse(ctx, 12, -6, 1.5, 1.5); ctx.fill();
  ctx.fillStyle = '#111'; ellipse(ctx, 12.4, -6, 0.7, 0.7); ctx.fill();
  ctx.restore();
}

export function drawChimneySmoke(ctx, x, y, time, scale = 1) {
  for (let i = 0; i < 4; i++) {
    const t = (time * 0.35 + i * 0.25) % 1;
    ctx.globalAlpha = (1 - t) * 0.25;
    ctx.fillStyle = '#f6f1e4';
    ellipse(ctx, x + Math.sin(t * 8 + i) * 8 * scale, y - t * 46 * scale, (5 + t * 10) * scale, (5 + t * 9) * scale);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

/* ------------------------------------------------------------------ menu */

export function drawMenuScene(ctx, W, H, time) {
  const sky = ctx.createLinearGradient(0, 0, 0, H * 0.72);
  sky.addColorStop(0, '#8ed3e8');
  sky.addColorStop(0.55, '#cde9db');
  sky.addColorStop(1, '#f7e8b8');
  ctx.fillStyle = sky; ctx.fillRect(0, 0, W, H);

  // sun
  const sx = W * 0.78, sy = H * 0.16;
  const glow = ctx.createRadialGradient(sx, sy, 8, sx, sy, 150);
  glow.addColorStop(0, 'rgba(255,244,180,.9)'); glow.addColorStop(1, 'rgba(255,230,150,0)');
  ctx.fillStyle = glow; ellipse(ctx, sx, sy, 150, 150); ctx.fill();
  ctx.fillStyle = '#ffe9a0'; ellipse(ctx, sx, sy, 44, 44); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,.45)'; ellipse(ctx, sx - 9, sy - 10, 20, 14); ctx.fill();

  // clouds
  for (let i = 0; i < 5; i++) {
    const cx = ((i * 337 + time * (7 + i * 2.5)) % (W + 320)) - 160;
    const cy = H * (0.1 + (i % 3) * 0.075);
    const cs = 0.8 + (i % 3) * 0.25;
    ctx.fillStyle = 'rgba(255,255,250,.82)';
    ellipse(ctx, cx, cy, 58 * cs, 22 * cs); ctx.fill();
    ellipse(ctx, cx - 34 * cs, cy + 5 * cs, 36 * cs, 16 * cs); ctx.fill();
    ellipse(ctx, cx + 38 * cs, cy + 4 * cs, 40 * cs, 17 * cs); ctx.fill();
    ellipse(ctx, cx + 4 * cs, cy - 12 * cs, 32 * cs, 18 * cs); ctx.fill();
  }

  // birds
  ctx.strokeStyle = 'rgba(70,80,70,.5)'; ctx.lineWidth = 2;
  for (let i = 0; i < 4; i++) {
    const bx = (W * 0.18 + i * 60 + time * 12) % W;
    const by = H * 0.14 + Math.sin(time + i) * 7 + i * 12;
    ctx.beginPath(); ctx.moveTo(bx - 5, by); ctx.quadraticCurveTo(bx, by - 4, bx + 5, by); ctx.stroke();
  }

  // distant hills
  ctx.fillStyle = '#9fcb87';
  ctx.beginPath(); ctx.moveTo(0, H * 0.62);
  ctx.quadraticCurveTo(W * 0.25, H * 0.5, W * 0.52, H * 0.61);
  ctx.quadraticCurveTo(W * 0.76, H * 0.7, W, H * 0.57);
  ctx.lineTo(W, H); ctx.lineTo(0, H); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#86ba6b';
  ctx.beginPath(); ctx.moveTo(0, H * 0.72);
  ctx.quadraticCurveTo(W * 0.3, H * 0.62, W * 0.58, H * 0.72);
  ctx.quadraticCurveTo(W * 0.82, H * 0.8, W, H * 0.69);
  ctx.lineTo(W, H); ctx.lineTo(0, H); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#77b25a';
  ctx.beginPath(); ctx.moveTo(0, H * 0.8);
  ctx.quadraticCurveTo(W * 0.3, H * 0.73, W * 0.6, H * 0.81);
  ctx.quadraticCurveTo(W * 0.85, H * 0.87, W, H * 0.79);
  ctx.lineTo(W, H); ctx.lineTo(0, H); ctx.closePath(); ctx.fill();

  // Windmill
  const wx = W * 0.9, wy = H * 0.735;
  const ws = Math.min(W, H) / 800;
  ctx.fillStyle = '#d8c9a6'; rr(ctx, wx - 24 * ws, wy - 130 * ws, 48 * ws, 130 * ws, 6 * ws); ctx.fill();
  ctx.fillStyle = '#c2ae86'; rr(ctx, wx + 8 * ws, wy - 128 * ws, 15 * ws, 128 * ws, 4 * ws); ctx.fill();
  ctx.fillStyle = '#9e4d3d';
  ctx.beginPath(); ctx.moveTo(wx - 34 * ws, wy - 128 * ws); ctx.lineTo(wx, wy - 164 * ws); ctx.lineTo(wx + 34 * ws, wy - 128 * ws); ctx.closePath(); ctx.fill();
  ctx.save();
  ctx.translate(wx, wy - 142 * ws);
  ctx.rotate(time * 0.45);
  for (let i = 0; i < 4; i++) {
    ctx.rotate(Math.PI / 2);
    ctx.fillStyle = '#f0e3c4'; ctx.fillRect(4 * ws, -5 * ws, 56 * ws, 10 * ws);
    ctx.strokeStyle = '#8a6a43'; ctx.lineWidth = 1.5; ctx.strokeRect(4 * ws, -5 * ws, 56 * ws, 10 * ws);
  }
  ctx.fillStyle = '#7a4b2a'; ellipse(ctx, 0, 0, 7 * ws, 7 * ws); ctx.fill();
  ctx.restore();
  ctx.fillStyle = '#5c4126'; rr(ctx, wx - 8 * ws, wy - 24 * ws, 16 * ws, 24 * ws, 3 * ws); ctx.fill();

  // Barn
  const bx = W * 0.665, by = H * 0.765;
  const bs = Math.min(W, H) / 760;
  drawBarn(ctx, bx - 150 * bs, by - 185 * bs, 300 * bs, 200 * bs, time, 0, null);

  // fields
  ctx.save();
  ctx.translate(W * 0.07, H * 0.845);
  for (let row = 0; row < 3; row++) {
    for (let col = 0; col < 5; col++) {
      const px = col * 42 * ws;
      const py = row * 26 * ws;
      ctx.strokeStyle = 'rgba(94,63,34,.35)'; ctx.lineWidth = 3 * ws;
      ctx.beginPath(); ctx.moveTo(px - 14 * ws, py); ctx.lineTo(px + 18 * ws, py); ctx.stroke();
      for (let i = 0; i < 3; i++) {
        ctx.strokeStyle = '#d1a544'; ctx.lineWidth = 2 * ws;
        ctx.beginPath(); ctx.moveTo(px + i * 4 * ws, py);
        ctx.quadraticCurveTo(px + i * 4 * ws - 2 * ws, py - 14 * ws, px + i * 4 * ws - 4 * ws, py - 24 * ws);
        ctx.stroke();
      }
    }
  }
  ctx.restore();

  // fence foreground
  const fy = H * 0.875;
  ctx.strokeStyle = '#8a5a32'; ctx.lineWidth = 5;
  for (let i = 0; i <= 12; i++) {
    const fx = (W / 12) * i;
    ctx.fillStyle = '#7a4e2c'; ctx.fillRect(fx - 3, fy - 26, 6, 30);
    ctx.fillStyle = '#c28e56'; ellipse(ctx, fx, fy - 26, 4, 3); ctx.fill();
  }
  ctx.strokeStyle = '#b98550'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(0, fy - 22); ctx.lineTo(W, fy - 22); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(0, fy - 9); ctx.lineTo(W, fy - 9); ctx.stroke();

  // foreground animals
  drawAnimal(ctx, 'chicken', W * 0.16, H * 0.94, { time, state: 'hungry', phase: 1, scale: 1.15 });
  drawAnimal(ctx, 'chicken', W * 0.22, H * 0.955, { time, state: 'hungry', phase: 3, scale: 0.95, facing: -1 });
  drawAnimal(ctx, 'cow', W * 0.55, H * 0.955, { time, state: 'hungry', phase: 2, scale: 1.05, facing: -1 });
  drawAnimal(ctx, 'sheep', W * 0.66, H * 0.942, { time, state: 'hungry', phase: 4, scale: 0.9 });
  drawAnimal(ctx, 'pig', W * 0.3, H * 0.95, { time, state: 'hungry', phase: 5, scale: 0.95, facing: 1 });

  // flowers foreground
  for (let i = 0; i < 34; i++) {
    const fx = (i * 157 + 40) % W;
    const fy = H * 0.9 + ((i * 71) % (H * 0.075));
    drawDecor(ctx, { type: i % 5 === 0 ? 'flower' : 'tuft', x: fx, y: fy, s: 1.3, seed: i }, time);
  }
}
