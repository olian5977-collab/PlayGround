import * as THREE from 'three';

/* ─────────────────────────────────────────────────────────────
   DEADSAND — procedural texture atelier.
   Everything the player sees is generated locally: sand, sandstone,
   stucco, timber, rust, stencils and billboard sprites.
   ───────────────────────────────────────────────────────────── */

let seed = 1337;
function rnd() {
  seed = (seed * 1664525 + 1013904223) >>> 0;
  return seed / 4294967296;
}
function range(a, b) { return a + rnd() * (b - a); }

function canvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  return c;
}
function tex(c, repeat = 1, repeatY = repeat) {
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(repeat, repeatY);
  t.anisotropy = 8;
  return t;
}
function noise(ctx, w, h, count, alpha, size = 1.5, tint = [255, 255, 255]) {
  for (let i = 0; i < count; i++) {
    const a = Math.random() * alpha;
    ctx.fillStyle = `rgba(${tint[0]},${tint[1]},${tint[2]},${a})`;
    const s = Math.random() * size + 0.4;
    ctx.fillRect(Math.random() * w, Math.random() * h, s, s);
  }
}

export function makeSandTexture() {
  const S = 512, c = canvas(S, S), x = c.getContext('2d');
  const g = x.createLinearGradient(0, 0, S, S);
  g.addColorStop(0, '#c9a874'); g.addColorStop(0.45, '#bd9a64'); g.addColorStop(1, '#c6a26c');
  x.fillStyle = g; x.fillRect(0, 0, S, S);
  // wind ripples
  x.globalAlpha = 0.16;
  for (let i = 0; i < 90; i++) {
    x.strokeStyle = i % 3 ? '#8f7043' : '#e0c18d';
    x.lineWidth = range(0.6, 2.2);
    const y0 = range(0, S), amp = range(2, 10), len = range(60, 300), ph = range(0, 6.28);
    x.beginPath();
    for (let px = -20; px < S + 30; px += 8) {
      const py = y0 + Math.sin(px / len * 6.28 + ph) * amp + Math.sin(px * 0.013 + ph * 2) * 2;
      px === -20 ? x.moveTo(px, py) : x.lineTo(px, py);
    }
    x.stroke();
  }
  x.globalAlpha = 1;
  noise(x, S, S, 9000, 0.12, 1.6, [90, 68, 37]);
  noise(x, S, S, 5000, 0.09, 1.4, [255, 234, 196]);
  // pebbles
  for (let i = 0; i < 260; i++) {
    const px = range(0, S), py = range(0, S), r = range(0.6, 2.4);
    x.fillStyle = `rgba(${range(70, 120) | 0},${range(58, 95) | 0},${range(35, 65) | 0},${range(0.12, 0.42)})`;
    x.beginPath(); x.ellipse(px, py, r, r * range(0.6, 1), 0, 0, 6.28); x.fill();
  }
  return tex(c, 26, 30);
}

export function makeStoneTexture(tintA = '#c4ab7c') {
  const W = 512, H = 512, c = canvas(W, H), x = c.getContext('2d');
  x.fillStyle = '#8f7a54'; x.fillRect(0, 0, W, H);
  const rows = 8, rowH = H / rows;
  for (let r = 0; r < rows; r++) {
    const bricks = 4 + (r % 2);
    const off = (r % 2) * (W / bricks) * 0.5;
    for (let b = -1; b < bricks + 1; b++) {
      const bw = W / bricks, bh = rowH;
      const px = b * bw + off + 2, py = r * rowH + 2;
      const v = range(-16, 14);
      const base = new THREE.Color(tintA).offsetHSL(range(-0.012, 0.012), range(-0.04, 0.04), v / 255);
      x.fillStyle = `#${base.getHexString()}`;
      x.fillRect(px, py, bw - 4, bh - 4);
      // per-block grime
      x.fillStyle = `rgba(70,55,34,${range(0.02, 0.12)})`;
      x.fillRect(px, py + bh * range(0.45, 0.8), bw - 4, bh * range(0.1, 0.35));
      x.fillStyle = `rgba(255,240,205,${range(0.02, 0.07)})`;
      x.fillRect(px, py, bw - 4, 2);
      // cracks
      if (rnd() < 0.35) {
        x.strokeStyle = `rgba(60,47,30,${range(0.2, 0.5)})`;
        x.lineWidth = range(0.5, 1.2);
        let cx = px + range(8, bw - 20), cy = py + range(4, bh - 8);
        x.beginPath(); x.moveTo(cx, cy);
        for (let s = 0; s < 4; s++) { cx += range(-8, 12); cy += range(2, 9); x.lineTo(cx, cy); }
        x.stroke();
      }
    }
  }
  noise(x, W, H, 7000, 0.1, 1.8, [65, 50, 30]);
  noise(x, W, H, 2500, 0.08, 1.4, [255, 240, 210]);
  // chalky wear at bottom
  const grad = x.createLinearGradient(0, H * 0.65, 0, H);
  grad.addColorStop(0, 'rgba(90,72,44,0)'); grad.addColorStop(1, 'rgba(80,63,38,.25)');
  x.fillStyle = grad; x.fillRect(0, 0, W, H);
  return tex(c, 1, 1);
}

export function makeStuccoTexture() {
  const S = 256, c = canvas(S, S), x = c.getContext('2d');
  x.fillStyle = '#c9b48d'; x.fillRect(0, 0, S, S);
  for (let i = 0; i < 2400; i++) {
    x.fillStyle = `rgba(${range(120, 175) | 0},${range(100, 145) | 0},${range(70, 105) | 0},${range(0.02, 0.1)})`;
    x.beginPath(); x.arc(range(0, S), range(0, S), range(0.5, 3), 0, 6.28); x.fill();
  }
  // stains
  for (let i = 0; i < 26; i++) {
    const px = range(0, S), py = range(0, S * 0.7);
    const g = x.createRadialGradient(px, py, 0, px, py, range(8, 34));
    g.addColorStop(0, `rgba(92,74,48,${range(0.04, 0.14)})`);
    g.addColorStop(1, 'rgba(92,74,48,0)');
    x.fillStyle = g; x.fillRect(px - 40, py - 40, 80, 80);
  }
  noise(x, S, S, 4000, 0.1, 1.5, [255, 240, 210]);
  return tex(c, 1, 1);
}

export function makeCrateTexture() {
  const S = 256, c = canvas(S, S), x = c.getContext('2d');
  x.fillStyle = '#6e4b27'; x.fillRect(0, 0, S, S);
  const planks = 6, ph = S / planks;
  for (let i = 0; i < planks; i++) {
    const v = range(-18, 18);
    x.fillStyle = `rgb(${112 + v},${76 + v * 0.8},${40 + v * 0.5})`;
    x.fillRect(0, i * ph + 1, S, ph - 2);
    // grain
    for (let g = 0; g < 20; g++) {
      x.strokeStyle = `rgba(${range(45, 75) | 0},${range(28, 48) | 0},${range(12, 25) | 0},${range(0.08, 0.3)})`;
      x.lineWidth = range(0.5, 1.4);
      x.beginPath();
      const gy = i * ph + range(2, ph - 2);
      x.moveTo(0, gy);
      for (let px = 0; px <= S; px += 16) x.lineTo(px, gy + Math.sin(px * 0.05 + g) * 2);
      x.stroke();
    }
    x.fillStyle = 'rgba(40,25,10,.55)'; x.fillRect(0, i * ph, S, 1.5);
  }
  // frame
  x.fillStyle = 'rgba(60,38,16,.85)';
  x.fillRect(0, 0, S, 10); x.fillRect(0, S - 10, S, 10);
  x.fillRect(0, 0, 10, S); x.fillRect(S - 10, 0, 10, S);
  // diagonal brace
  x.save(); x.translate(S / 2, S / 2); x.rotate(-0.7);
  x.fillStyle = 'rgba(74,48,22,.9)'; x.fillRect(-S, -9, S * 2, 18);
  x.fillStyle = 'rgba(150,110,60,.18)'; x.fillRect(-S, -9, S * 2, 3);
  x.restore();
  // nails
  for (const [px, py] of [[18, 18], [S - 18, 18], [18, S - 18], [S - 18, S - 18]]) {
    x.fillStyle = '#332519'; x.beginPath(); x.arc(px, py, 3, 0, 6.28); x.fill();
    x.fillStyle = 'rgba(230,210,170,.25)'; x.beginPath(); x.arc(px - 0.7, py - 0.7, 1.4, 0, 6.28); x.fill();
  }
  noise(x, S, S, 2000, 0.1, 1.2, [30, 18, 8]);
  return tex(c, 1, 1);
}

export function makeMetalTexture(base = '#5b5d55') {
  const S = 256, c = canvas(S, S), x = c.getContext('2d');
  x.fillStyle = base; x.fillRect(0, 0, S, S);
  for (let i = 0; i < 80; i++) {
    x.strokeStyle = `rgba(255,255,255,${range(0.01, 0.06)})`;
    x.lineWidth = range(0.5, 1.5);
    x.beginPath(); const yy = range(0, S); x.moveTo(0, yy); x.lineTo(S, yy + range(-4, 4)); x.stroke();
  }
  for (let i = 0; i < 34; i++) {
    const px = range(0, S), py = range(0, S), r = range(4, 22);
    const g = x.createRadialGradient(px, py, 0, px, py, r);
    g.addColorStop(0, `rgba(${range(90, 130) | 0},${range(52, 70) | 0},${range(25, 40) | 0},${range(0.08, 0.3)})`);
    g.addColorStop(1, 'rgba(90,50,25,0)');
    x.fillStyle = g; x.fillRect(px - r, py - r, r * 2, r * 2);
  }
  noise(x, S, S, 3000, 0.12, 1.4, [20, 22, 18]);
  // rivets
  for (let i = 0; i < 6; i++) {
    x.fillStyle = 'rgba(210,210,190,.2)';
    x.beginPath(); x.arc(range(8, S - 8), range(8, S - 8), 2, 0, 6.28); x.fill();
  }
  return tex(c, 1, 1);
}

export function makeConcreteTexture() {
  const S = 256, c = canvas(S, S), x = c.getContext('2d');
  x.fillStyle = '#9c9484'; x.fillRect(0, 0, S, S);
  noise(x, S, S, 6000, 0.13, 2, [50, 46, 38]);
  noise(x, S, S, 3500, 0.09, 1.5, [255, 250, 235]);
  for (let i = 0; i < 16; i++) {
    x.strokeStyle = `rgba(55,50,42,${range(0.08, 0.25)})`;
    x.lineWidth = range(0.5, 1.4);
    let px = range(0, S), py = range(0, S);
    x.beginPath(); x.moveTo(px, py);
    for (let j = 0; j < 5; j++) { px += range(-18, 18); py += range(4, 20); x.lineTo(px, py); }
    x.stroke();
  }
  return tex(c, 1, 1);
}

export function makeSandbagTexture() {
  const S = 128, c = canvas(S, S), x = c.getContext('2d');
  x.fillStyle = '#b6a077'; x.fillRect(0, 0, S, S);
  noise(x, S, S, 1800, 0.14, 1.6, [60, 48, 28]);
  noise(x, S, S, 800, 0.1, 1.3, [255, 245, 215]);
  // seams
  x.strokeStyle = 'rgba(80,65,40,.35)'; x.lineWidth = 1.4;
  x.beginPath(); x.moveTo(0, S * 0.5); x.lineTo(S, S * 0.5); x.stroke();
  return tex(c, 1, 1);
}

export function makeBombDecal(letter) {
  const S = 512, c = canvas(S, S), x = c.getContext('2d');
  x.clearRect(0, 0, S, S);
  x.save();
  x.translate(S / 2, S / 2);
  x.strokeStyle = 'rgba(225,75,45,.85)';
  x.lineWidth = 15;
  x.beginPath(); x.arc(0, 0, 210, 0, 6.28); x.stroke();
  x.lineWidth = 4; x.strokeStyle = 'rgba(225,75,45,.6)';
  x.beginPath(); x.arc(0, 0, 190, 0, 6.28); x.stroke();
  // hazard ticks
  for (let i = 0; i < 28; i++) {
    const a = i / 28 * 6.283;
    x.save(); x.rotate(a);
    x.fillStyle = i % 2 ? 'rgba(225,75,45,.85)' : 'rgba(240,220,180,.55)';
    x.fillRect(0, -226, 12, 12);
    x.restore();
  }
  x.fillStyle = 'rgba(235,90,55,.95)';
  x.font = '900 250px Arial Narrow, Arial, sans-serif';
  x.textAlign = 'center'; x.textBaseline = 'middle';
  x.fillText(letter, 0, 12);
  x.restore();
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export function makeStencil(text, sub = '', color = 'rgba(235,220,190,.65)') {
  const W = 512, H = 256, c = canvas(W, H), x = c.getContext('2d');
  x.clearRect(0, 0, W, H);
  x.fillStyle = color;
  x.font = '900 86px Arial Narrow, Arial, sans-serif';
  x.textAlign = 'center'; x.textBaseline = 'middle';
  x.fillText(text, W / 2, H / 2 - 12);
  if (sub) {
    x.font = '700 24px monospace';
    x.globalAlpha = 0.65;
    x.fillText(sub, W / 2, H / 2 + 54);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export function makeChalkTexture(name, price, kind = 'rifle') {
  const W = 512, H = 256, c = canvas(W, H), x = c.getContext('2d');
  x.clearRect(0, 0, W, H);
  x.strokeStyle = 'rgba(240,232,212,.75)';
  x.fillStyle = 'rgba(240,232,212,.7)';
  x.lineWidth = 5;
  x.lineCap = 'round'; x.lineJoin = 'round';
  // weapon silhouette
  x.save(); x.translate(60, 120); x.scale(1.15, 1.15);
  if (kind === 'rifle') {
    x.beginPath();
    x.moveTo(0, 10); x.lineTo(230, 10); x.lineTo(240, 4); x.lineTo(292, 4); x.lineTo(292, 16);
    x.lineTo(244, 18); x.lineTo(228, 26); x.lineTo(150, 26); x.lineTo(142, 48); x.lineTo(124, 48);
    x.lineTo(124, 26); x.lineTo(56, 26); x.lineTo(36, 66); x.lineTo(12, 66); x.lineTo(20, 24); x.lineTo(0, 22); x.closePath();
    x.stroke();
    x.strokeRect(88, 26, 34, 44);
    x.beginPath(); x.moveTo(200, 18); x.lineTo(206, 44); x.lineTo(222, 44); x.lineTo(216, 18); x.stroke();
  } else if (kind === 'shotgun') {
    x.beginPath();
    x.moveTo(0, 8); x.lineTo(290, 8); x.lineTo(298, 14); x.lineTo(226, 18); x.lineTo(222, 26); x.lineTo(150, 26);
    x.lineTo(140, 54); x.lineTo(116, 54); x.lineTo(116, 26); x.lineTo(64, 26); x.lineTo(44, 70); x.lineTo(16, 70); x.lineTo(26, 24); x.lineTo(0, 20); x.closePath();
    x.stroke();
    x.strokeRect(150, 26, 70, 16);
  } else if (kind === 'sniper') {
    x.beginPath();
    x.moveTo(0, 10); x.lineTo(320, 10); x.lineTo(330, 15); x.lineTo(330, 21); x.lineTo(200, 24); x.lineTo(190, 28);
    x.lineTo(178, 52); x.lineTo(152, 52); x.lineTo(152, 26); x.lineTo(70, 26); x.lineTo(50, 68); x.lineTo(18, 68); x.lineTo(28, 24); x.lineTo(0, 20); x.closePath();
    x.stroke();
    x.strokeRect(118, 2, 84, 14);
    x.beginPath(); x.moveTo(88, 26); x.lineTo(84, 58); x.lineTo(104, 58); x.lineTo(108, 26); x.stroke();
  } else {
    x.beginPath();
    x.moveTo(0, 12); x.lineTo(190, 12); x.lineTo(200, 8); x.lineTo(202, 26); x.lineTo(170, 28); x.lineTo(160, 60); x.lineTo(136, 60);
    x.lineTo(136, 28); x.lineTo(70, 28); x.lineTo(60, 62); x.lineTo(34, 62); x.lineTo(44, 24); x.lineTo(0, 22); x.closePath();
    x.stroke();
  }
  x.restore();
  // labels
  x.fillStyle = 'rgba(240,232,212,.85)';
  x.font = '900 42px Arial Narrow, Arial, sans-serif';
  x.textAlign = 'center';
  x.fillText(name, 300, 190);
  x.font = '700 26px monospace';
  x.fillStyle = 'rgba(230,185,105,.9)';
  x.fillText(`${price} PTS`, 300, 224);
  x.font = '600 13px monospace';
  x.fillStyle = 'rgba(240,232,212,.45)';
  x.fillText('FIELD ARMORY', 300, 26);
  x.strokeStyle = 'rgba(240,232,212,.25)'; x.lineWidth = 2;
  x.strokeRect(8, 8, W - 16, H - 16);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export function makeSignTexture(text, sub, bg = '#26221a', fg = '#e3b45f') {
  const W = 512, H = 160, c = canvas(W, H), x = c.getContext('2d');
  x.fillStyle = bg; x.fillRect(0, 0, W, H);
  noise(x, W, H, 1200, 0.16, 1.6, [0, 0, 0]);
  x.strokeStyle = 'rgba(230,220,195,.2)'; x.lineWidth = 3; x.strokeRect(7, 7, W - 14, H - 14);
  x.fillStyle = fg;
  x.font = '900 52px Arial Narrow, Arial, sans-serif';
  x.textAlign = 'center';
  x.fillText(text, W / 2, 82);
  if (sub) {
    x.font = '700 18px monospace'; x.fillStyle = 'rgba(235,225,205,.6)';
    x.fillText(sub, W / 2, 116);
  }
  // wear
  for (let i = 0; i < 60; i++) {
    x.fillStyle = `rgba(20,18,12,${range(0.05, 0.25)})`;
    x.fillRect(range(0, W), range(0, H), range(1, 8), range(1, 3));
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export function makeRadialSprite(inner = 'rgba(255,255,255,1)', outer = 'rgba(255,255,255,0)', size = 128) {
  const c = canvas(size, size), x = c.getContext('2d');
  const g = x.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  g.addColorStop(0, inner); g.addColorStop(0.35, inner); g.addColorStop(1, outer);
  x.fillStyle = g; x.fillRect(0, 0, size, size);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export function makeSmokeTexture() {
  const S = 128, c = canvas(S, S), x = c.getContext('2d');
  for (let i = 0; i < 26; i++) {
    const px = S / 2 + range(-26, 26), py = S / 2 + range(-26, 26), r = range(14, 40);
    const g = x.createRadialGradient(px, py, 0, px, py, r);
    g.addColorStop(0, `rgba(220,205,175,${range(0.05, 0.15)})`);
    g.addColorStop(1, 'rgba(220,205,175,0)');
    x.fillStyle = g; x.fillRect(0, 0, S, S);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export function makeFlashTexture() {
  const S = 256, c = canvas(S, S), x = c.getContext('2d');
  x.translate(S / 2, S / 2);
  const g = x.createRadialGradient(0, 0, 0, 0, 0, S / 2);
  g.addColorStop(0, 'rgba(255,255,240,1)');
  g.addColorStop(0.18, 'rgba(255,226,150,.95)');
  g.addColorStop(0.42, 'rgba(255,150,50,.55)');
  g.addColorStop(1, 'rgba(255,90,20,0)');
  x.fillStyle = g;
  x.beginPath(); x.arc(0, 0, S / 2, 0, 6.28); x.fill();
  // star spikes
  x.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 8; i++) {
    x.save(); x.rotate(i / 8 * 6.283 + rnd() * 0.2);
    const grad = x.createLinearGradient(0, 0, 0, -S / 2);
    grad.addColorStop(0, 'rgba(255,245,210,.9)');
    grad.addColorStop(1, 'rgba(255,140,40,0)');
    x.fillStyle = grad;
    x.beginPath(); x.moveTo(-6, 0); x.lineTo(0, -range(50, 120)); x.lineTo(6, 0); x.closePath(); x.fill();
    x.restore();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export function makeZombieEyesTexture() {
  const S = 64, c = canvas(S, S), x = c.getContext('2d');
  x.fillStyle = '#000'; x.fillRect(0, 0, S, S);
  x.fillStyle = '#ffe27a';
  x.beginPath(); x.arc(20, 32, 6, 0, 6.28); x.fill();
  x.beginPath(); x.arc(44, 32, 6, 0, 6.28); x.fill();
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export function makeWeaponSilhouette(kind, w = 148, h = 76) {
  const c = canvas(w, h), x = c.getContext('2d');
  x.clearRect(0, 0, w, h);
  x.save();
  x.translate(w * 0.46, h * 0.5);
  x.scale(w / 300, h / 130);
  x.translate(-150, 0);
  x.fillStyle = 'rgba(232,218,190,.88)';
  x.strokeStyle = 'rgba(232,218,190,.9)';
  x.lineWidth = 5;
  const path = new Path2D();
  if (kind === 'pistol') {
    path.moveTo(40, 26); path.lineTo(160, 26); path.lineTo(176, 32); path.lineTo(176, 46); path.lineTo(112, 48);
    path.lineTo(102, 84); path.lineTo(78, 84); path.lineTo(80, 48); path.lineTo(40, 48); path.closePath();
    x.fill(path);
    x.fillRect(120, 48, 36, 26);
  } else if (kind === 'smg') {
    path.moveTo(18, 30); path.lineTo(172, 30); path.lineTo(184, 36); path.lineTo(184, 46); path.lineTo(140, 50);
    path.lineTo(132, 74); path.lineTo(112, 74); path.lineTo(112, 50); path.lineTo(60, 50); path.lineTo(52, 84);
    path.lineTo(30, 84); path.lineTo(34, 48); path.lineTo(18, 46); path.closePath();
    x.fill(path);
    x.fillRect(88, 50, 26, 38);
    x.fillRect(140, 46, 20, 44);
  } else if (kind === 'shotgun') {
    path.moveTo(16, 26); path.lineTo(268, 26); path.lineTo(280, 34); path.lineTo(280, 42); path.lineTo(190, 44);
    path.lineTo(186, 54); path.lineTo(70, 54); path.lineTo(62, 88); path.lineTo(40, 88); path.lineTo(44, 50); path.lineTo(16, 46); path.closePath();
    x.fill(path);
    x.fillRect(76, 32, 104, 16);
  } else if (kind === 'sniper') {
    path.moveTo(14, 34); path.lineTo(272, 34); path.lineTo(288, 38); path.lineTo(288, 46); path.lineTo(176, 50);
    path.lineTo(168, 64); path.lineTo(146, 64); path.lineTo(148, 50); path.lineTo(70, 50); path.lineTo(62, 88);
    path.lineTo(38, 88); path.lineTo(44, 50); path.lineTo(14, 46); path.closePath();
    x.fill(path);
    x.fillRect(118, 12, 80, 18);
    x.fillRect(92, 50, 24, 40);
  } else if (kind === 'lmg') {
    path.moveTo(12, 28); path.lineTo(186, 28); path.lineTo(198, 34); path.lineTo(198, 46); path.lineTo(150, 50);
    path.lineTo(142, 76); path.lineTo(118, 76); path.lineTo(118, 50); path.lineTo(58, 50); path.lineTo(48, 88);
    path.lineTo(24, 88); path.lineTo(30, 46); path.lineTo(12, 44); path.closePath();
    x.fill(path);
    x.fillRect(80, 50, 58, 52);
    x.fillRect(146, 50, 30, 22);
  } else {
    // ammo box
    x.fillStyle = 'rgba(232,218,190,.88)';
    x.fillRect(64, 40, 150, 64);
    x.fillStyle = 'rgba(20,18,12,.7)';
    x.fillRect(78, 52, 122, 8);
    x.fillRect(78, 70, 122, 8);
    x.fillStyle = 'rgba(232,218,190,.88)';
    x.fillRect(96, 26, 80, 14);
    x.fillRect(88, 104, 100, 10);
  }
  x.restore();
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export function makeMenuNoise() {
  const S = 128, c = canvas(S, S), x = c.getContext('2d');
  x.fillStyle = 'rgba(0,0,0,0)'; x.fillRect(0, 0, S, S);
  noise(x, S, S, 3000, 0.6, 1.4, [220, 205, 175]);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}
