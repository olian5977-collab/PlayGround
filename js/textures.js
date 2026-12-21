import * as THREE from '../vendor/three.module.min.js';

const texCache = new Map();

function rng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function makeCanvas(size = 256) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  return c;
}

function finish(canvas, repeatX = 1, repeatY = 1, key = '') {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 2;
  tex.needsUpdate = true;
  if (key) texCache.set(key, tex);
  return tex;
}

function noise(ctx, size, count, alpha, colors) {
  for (let i = 0; i < count; i++) {
    ctx.globalAlpha = alpha * (0.35 + Math.random());
    ctx.fillStyle = colors[(Math.random() * colors.length) | 0];
    const s = 1 + Math.random() * 3;
    ctx.fillRect(Math.random() * size, Math.random() * size, s, s);
  }
  ctx.globalAlpha = 1;
}

export function concreteTexture(seed = 7, base = '#42454a', repeatX = 2, repeatY = 2) {
  const key = `conc-${seed}-${base}-${repeatX}-${repeatY}`;
  if (texCache.has(key)) return texCache.get(key);
  const size = 256;
  const c = makeCanvas(size);
  const ctx = c.getContext('2d');
  const r = rng(seed);
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, size, size);
  // soft stains
  for (let i = 0; i < 26; i++) {
    const x = r() * size, y = r() * size, rad = 8 + r() * 46;
    const g = ctx.createRadialGradient(x, y, 0, x, y, rad);
    const dark = r() > 0.45;
    g.addColorStop(0, dark ? 'rgba(12,14,16,0.20)' : 'rgba(160,165,170,0.09)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(x - rad, y - rad, rad * 2, rad * 2);
  }
  noise(ctx, size, 5200, 0.20, ['#22262a', '#585c60', '#171a1d', '#6b6f73']);
  // cracks
  ctx.strokeStyle = 'rgba(10,12,14,0.65)';
  for (let i = 0; i < 7; i++) {
    ctx.lineWidth = 0.6 + r() * 1.4;
    ctx.beginPath();
    let x = r() * size, y = r() * size;
    ctx.moveTo(x, y);
    for (let j = 0; j < 8; j++) {
      x += (r() - 0.5) * 34;
      y += (r() - 0.2) * 28;
      ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
  // grime along bottom
  const grime = ctx.createLinearGradient(0, size * 0.72, 0, size);
  grime.addColorStop(0, 'rgba(0,0,0,0)');
  grime.addColorStop(1, 'rgba(5,7,8,0.42)');
  ctx.fillStyle = grime;
  ctx.fillRect(0, 0, size, size);
  return finish(c, repeatX, repeatY, key);
}

export function floorTexture(seed = 13) {
  const key = `floor-${seed}`;
  if (texCache.has(key)) return texCache.get(key);
  const size = 256;
  const c = makeCanvas(size);
  const ctx = c.getContext('2d');
  const r = rng(seed);
  ctx.fillStyle = '#303338';
  ctx.fillRect(0, 0, size, size);
  for (let i = 0; i < 30; i++) {
    const x = r() * size, y = r() * size, rad = 10 + r() * 55;
    const g = ctx.createRadialGradient(x, y, 0, x, y, rad);
    g.addColorStop(0, r() > 0.5 ? 'rgba(8,10,12,0.22)' : 'rgba(90,96,100,0.08)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(x - rad, y - rad, rad * 2, rad * 2);
  }
  // expansion joints
  ctx.strokeStyle = 'rgba(9,11,13,0.8)';
  ctx.lineWidth = 2;
  ctx.strokeRect(0, 0, size, size);
  ctx.beginPath(); ctx.moveTo(size / 2, 0); ctx.lineTo(size / 2, size); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(0, size / 2); ctx.lineTo(size, size / 2); ctx.stroke();
  noise(ctx, size, 6200, 0.24, ['#1b1e21', '#4a4e52', '#101214', '#5c6064']);
  return finish(c, 3, 3, key);
}

export function metalTexture(seed = 3, base = '#343a42') {
  const key = `metal-${seed}-${base}`;
  if (texCache.has(key)) return texCache.get(key);
  const size = 256;
  const c = makeCanvas(size);
  const ctx = c.getContext('2d');
  const r = rng(seed);
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, size, size);
  // panels
  ctx.strokeStyle = 'rgba(8,10,12,0.75)';
  ctx.lineWidth = 2;
  for (let x = 0; x <= size; x += 64) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, size); ctx.stroke(); }
  for (let y = 0; y <= size; y += 86) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(size, y); ctx.stroke(); }
  // rivets
  ctx.fillStyle = 'rgba(150,155,160,0.35)';
  for (let x = 8; x < size; x += 64) for (let y = 8; y < size; y += 86) {
    ctx.beginPath(); ctx.arc(x, y, 1.8, 0, 7); ctx.fill();
  }
  // rust streaks
  for (let i = 0; i < 18; i++) {
    const x = r() * size, y = r() * size, h = 10 + r() * 60;
    const g = ctx.createLinearGradient(x, y, x, y + h);
    g.addColorStop(0, 'rgba(106,62,32,0.35)');
    g.addColorStop(1, 'rgba(70,40,20,0)');
    ctx.fillStyle = g;
    ctx.fillRect(x, y, 1 + r() * 3, h);
  }
  noise(ctx, size, 2600, 0.18, ['#111417', '#565d64', '#22262a']);
  return finish(c, 2, 2, key);
}

export function woodTexture(seed = 5, base = '#5a4329') {
  const key = `wood-${seed}-${base}`;
  if (texCache.has(key)) return texCache.get(key);
  const size = 256;
  const c = makeCanvas(size);
  const ctx = c.getContext('2d');
  const r = rng(seed);
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, size, size);
  const planks = 5;
  const h = size / planks;
  for (let i = 0; i < planks; i++) {
    ctx.fillStyle = `rgba(${30 + r() * 40 | 0},${22 + r() * 28 | 0},${12 + r() * 18 | 0},0.28)`;
    ctx.fillRect(0, i * h, size, h);
    ctx.strokeStyle = 'rgba(18,13,8,0.7)';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(0, i * h); ctx.lineTo(size, i * h); ctx.stroke();
    // grain
    ctx.strokeStyle = 'rgba(30,20,10,0.28)';
    for (let g = 0; g < 7; g++) {
      ctx.beginPath();
      const y = i * h + 4 + r() * (h - 8);
      ctx.moveTo(0, y);
      for (let x = 0; x < size; x += 32) ctx.lineTo(x, y + Math.sin(x * 0.07 + r()) * 2);
      ctx.stroke();
    }
    // nails
    ctx.fillStyle = 'rgba(20,20,22,0.8)';
    ctx.beginPath(); ctx.arc(14, i * h + h / 2, 2, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.arc(size - 14, i * h + h / 2, 2, 0, 7); ctx.fill();
  }
  noise(ctx, size, 1600, 0.14, ['#2b1e10', '#7a5a33', '#1a1209']);
  return finish(c, 2, 1, key);
}

export function hazardTexture() {
  const key = 'hazard';
  if (texCache.has(key)) return texCache.get(key);
  const size = 256;
  const c = makeCanvas(size);
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#c8a227';
  ctx.fillRect(0, 0, size, size);
  ctx.fillStyle = '#1b1c1e';
  ctx.save();
  ctx.translate(size / 2, size / 2);
  ctx.rotate(-Math.PI / 4);
  for (let x = -size; x < size; x += 48) ctx.fillRect(x, -size, 24, size * 2);
  ctx.restore();
  // grime
  noise(ctx, size, 1600, 0.22, ['#111', '#6b5a18', '#2b2c2e']);
  return finish(c, 2, 1, key);
}

export function brickTexture() {
  const key = 'brick';
  if (texCache.has(key)) return texCache.get(key);
  const size = 256;
  const c = makeCanvas(size);
  const ctx = c.getContext('2d');
  const r = rng(22);
  ctx.fillStyle = '#3a2a27';
  ctx.fillRect(0, 0, size, size);
  const bw = 42, bh = 21;
  for (let y = 0, row = 0; y < size; y += bh, row++) {
    for (let x = (row % 2 ? -bw / 2 : 0); x < size; x += bw) {
      const v = 0.75 + r() * 0.5;
      ctx.fillStyle = `rgb(${78 * v | 0},${54 * v | 0},${48 * v | 0})`;
      ctx.fillRect(x + 1, y + 1, bw - 2, bh - 2);
    }
  }
  noise(ctx, size, 2500, 0.18, ['#1b1210', '#6d4a41', '#0d0807']);
  return finish(c, 2, 2, key);
}

export function bloodTexture() {
  const key = 'blood';
  if (texCache.has(key)) return texCache.get(key);
  const size = 128;
  const c = makeCanvas(size);
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, size, size);
  const r = rng(91);
  for (let i = 0; i < 26; i++) {
    const x = size / 2 + (r() - 0.5) * 62;
    const y = size / 2 + (r() - 0.5) * 62;
    const rad = 2 + r() * 16;
    const g = ctx.createRadialGradient(x, y, 0, x, y, rad);
    g.addColorStop(0, 'rgba(78,6,6,0.95)');
    g.addColorStop(0.6, 'rgba(56,3,3,0.7)');
    g.addColorStop(1, 'rgba(35,0,0,0)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(x, y, rad, 0, 7); ctx.fill();
  }
  for (let i = 0; i < 14; i++) {
    ctx.strokeStyle = 'rgba(64,4,4,0.75)';
    ctx.lineWidth = 1 + r() * 2;
    ctx.beginPath();
    const x = size / 2 + (r() - 0.5) * 50, y = size / 2 + (r() - 0.5) * 50;
    ctx.moveTo(x, y);
    ctx.lineTo(x + (r() - 0.5) * 30, y + (r() - 0.5) * 30);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  texCache.set(key, tex);
  return tex;
}

export function glowTexture(color = '#ffffff') {
  const key = `glow-${color}`;
  if (texCache.has(key)) return texCache.get(key);
  const size = 64;
  const c = makeCanvas(size);
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  g.addColorStop(0, color);
  g.addColorStop(0.25, color);
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  texCache.set(key, tex);
  return tex;
}

export function labelTexture(lines, opts = {}) {
  const {
    w = 512, h = 256, bg = '#121417', fg = '#d8d2c4', accent = '#a32b23',
    border = true, font = 'Impact, "Arial Narrow", sans-serif', sub = '', key = ''
  } = opts;
  const cacheKey = key || `label-${lines}-${sub}-${bg}-${fg}-${accent}-${w}-${h}`;
  if (texCache.has(cacheKey)) return texCache.get(cacheKey);
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const ctx = c.getContext('2d');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);
  // grunge
  const r = rng(lines.length * 31 + w);
  for (let i = 0; i < 120; i++) {
    ctx.fillStyle = `rgba(255,255,255,${r() * 0.03})`;
    ctx.fillRect(r() * w, r() * h, r() * 40, r() * 12);
  }
  if (border) {
    ctx.strokeStyle = accent;
    ctx.lineWidth = Math.max(4, h * 0.035);
    ctx.strokeRect(h * 0.04, h * 0.04, w - h * 0.08, h - h * 0.08);
  }
  const arr = Array.isArray(lines) ? lines : [lines];
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const main = arr[0] || '';
  const subText = sub || arr[1] || '';
  ctx.fillStyle = fg;
  let size = Math.min(h * (subText ? 0.34 : 0.44), 100);
  ctx.font = `${size}px ${font}`;
  const maxW = w * 0.84;
  const tw = ctx.measureText(main).width;
  if (tw > maxW) { size *= maxW / tw; ctx.font = `${size}px ${font}`; }
  ctx.shadowColor = 'rgba(0,0,0,0.8)';
  ctx.shadowBlur = 6;
  ctx.fillText(main, w / 2, h * (subText ? 0.41 : 0.52));
  if (subText) {
    ctx.fillStyle = accent;
    let s2 = Math.min(h * 0.14, 48);
    ctx.font = `${s2}px "Arial Narrow", Arial, sans-serif`;
    const tw2 = ctx.measureText(subText).width;
    if (tw2 > w * 0.82) { s2 *= (w * 0.82) / tw2; ctx.font = `${s2}px "Arial Narrow", Arial, sans-serif`; }
    ctx.fillText(subText, w / 2, h * 0.72);
  }
  ctx.shadowBlur = 0;
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  texCache.set(cacheKey, tex);
  return tex;
}

export function questionTexture() {
  const key = 'question';
  if (texCache.has(key)) return texCache.get(key);
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const ctx = c.getContext('2d');
  ctx.fillStyle = 'rgba(8,12,8,0.0)';
  ctx.fillRect(0, 0, 128, 128);
  ctx.font = '104px Impact, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#b8f5a8';
  ctx.shadowColor = '#54ff7a';
  ctx.shadowBlur = 18;
  ctx.fillText('?', 64, 68);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  texCache.set(key, tex);
  return tex;
}

export function makeMat(tex, color = 0xffffff, opts = {}) {
  return new THREE.MeshLambertMaterial({ map: tex, color, ...opts });
}

export function clearTextureCache() {
  for (const t of texCache.values()) t.dispose();
  texCache.clear();
}
