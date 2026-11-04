// Procedural 2D art: crystals, specials, obstacles, bosses, weather and UI icons.
import { COLORS } from './data.js';

export const ICONS = {
  rocket: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2c3.5 2.8 5 6.2 5 10l-5 4-5-4c0-3.8 1.5-7.2 5-10Z"/><circle cx="12" cy="8.5" r="1.6"/><path d="M7 12l-2 3 4-1M17 12l2 3-4-1M10 17l2 5 2-5"/></svg>`,
  bomb: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="11" cy="14" r="7"/><path d="M15 8c1-2 2.5-2.5 4-2M17 4l2-2M18 7l3-1"/><circle cx="8.5" cy="11.5" r="1" fill="currentColor" stroke="none"/></svg>`,
  bolt: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="M13 2 4 14h6l-1 8 9-12h-6l1-8Z"/></svg>`,
  hole: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><ellipse cx="12" cy="12" rx="8" ry="4" transform="rotate(-20 12 12)"/><circle cx="12" cy="12" r="3.2" fill="currentColor" stroke="none"/><path d="M3 6c2 0 3 1.2 4 2M21 18c-2 0-3-1.2-4-2"/></svg>`,
  meteor: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M14 3c3 1 5 3 6 6M11 6c2 .7 3.3 2 4 4"/><circle cx="15" cy="14" r="4.2"/><path d="M8 16 2 22M10 19l-3 3M5 12 2 15"/></svg>`,
  reality: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="4.5"/><circle cx="12" cy="12" r="1.6" fill="currentColor" stroke="none"/><path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2 2M16.4 16.4l2 2M18.4 5.6l-2 2M7.6 16.4l-2 2"/></svg>`,
  coin: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><circle cx="12" cy="12" r="9"/><path d="M12 7.5v9M9.5 9.5h3.8a2 2 0 0 1 0 4H10a2 2 0 0 0 0 4h4.5" stroke-linecap="round"/></svg>`,
  star: `<svg viewBox="0 0 24 24" fill="currentColor"><path d="m12 2 2.8 6.2 6.7.8-5 4.6 1.4 6.6L12 17l-5.9 3.2 1.4-6.6-5-4.6 6.7-.8L12 2Z"/></svg>`,
  lock: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="5" y="10.5" width="14" height="10" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/><circle cx="12" cy="15" r="1.4" fill="currentColor" stroke="none"/></svg>`,
  trophy: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><path d="M7 4h10v5a5 5 0 0 1-10 0V4Z"/><path d="M7 6H3v2a4 4 0 0 0 4 4M17 6h4v2a4 4 0 0 1-4 4M12 14v4M8 21h8M9 18h6"/></svg>`,
  calendar: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4M8 14h2M14 14h2M8 17h2M14 17h2"/></svg>`,
  gear: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><circle cx="12" cy="12" r="3.2"/><path d="M12 2v3M12 19v3M4.2 4.2l2.1 2.1M17.7 17.7l2.1 2.1M2 12h3M19 12h3M4.2 19.8l2.1-2.1M17.7 6.3l2.1-2.1"/></svg>`,
  home: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"><path d="m3 11 9-8 9 8"/><path d="M5 10v11h14V10M9 21v-7h6v7"/></svg>`,
  back: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 5 8 12l7 7"/></svg>`,
  close: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M6 6l12 12M18 6 6 18"/></svg>`,
  pause: `<svg viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="5" width="4" height="14" rx="1"/><rect x="14" y="5" width="4" height="14" rx="1"/></svg>`,
  play: `<svg viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7L8 5Z"/></svg>`,
  music: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><path d="M9 18V6l10-2v12"/><circle cx="6" cy="18" r="3"/><circle cx="16" cy="16" r="3"/></svg>`,
  sound: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><path d="M4 9h4l5-4v14l-5-4H4V9Z"/><path d="M16 9a4 4 0 0 1 0 6M19 6a8 8 0 0 1 0 12"/></svg>`,
  flame: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"><path d="M12 22c4 0 7-2.8 7-7 0-3-1.6-5.3-4-8 .2 2-1 3.5-2 4.5.2-4-2-7-4-9 .2 3-1 5-2.5 7C5 11 5 12.5 5 15c0 4.2 3 7 7 7Z"/><path d="M12 18c-1.4 0-2.5-1-2.5-2.5 0-1 .5-2 1.5-3 .1 1 .7 1.6 1.3 2 .5.4 2.2 1.2 2.2 2.8 0 1.5-1.1 2.7-2.5 2.7Z"/></svg>`,
  snowflake: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><path d="M12 2v20M3.3 7l17.4 10M3.3 17 20.7 7M12 5l-2.5-2M12 5l2.5-2M12 19l-2.5 2M12 19l2.5 2M6 9.5 3 8M6 9.5 5 6M18 14.5l3 1.5M18 14.5l1 3.5M6 14.5 3 16M6 14.5 5 18M18 9.5l3-1.5M18 9.5l1-3.5"/></svg>`,
  circuit: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><rect x="7" y="7" width="10" height="10" rx="2"/><path d="M10 3v4M14 3v4M10 17v4M14 17v4M3 10h4M3 14h4M17 10h4M17 14h4"/><circle cx="12" cy="12" r="2"/></svg>`,
  claw: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><path d="M5 4c1 5 2 9 4 14M10 3c.4 6 1.3 10 3.5 15M15 4c-.5 6 .8 10 4 13M3 9c2 .5 3.5 2 4.5 4"/></svg>`,
  eye: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M2 12s3.6-6.5 10-6.5S22 12 22 12s-3.6 6.5-10 6.5S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/><circle cx="12" cy="12" r="1" fill="currentColor"/></svg>`,
  crown: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"><path d="M3 8l4 4 5-7 5 7 4-4v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8Z"/><path d="M5 17h14"/></svg>`,
  rune: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><path d="M12 2v20M5 6l14 12M19 6 5 18"/><circle cx="12" cy="12" r="9"/></svg>`,
  spark: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><path d="M12 2v5M12 17v5M2 12h5M17 12h5M4.9 4.9l3.5 3.5M15.6 15.6l3.5 3.5M19.1 4.9l-3.5 3.5M8.4 15.6l-3.5 3.5"/></svg>`,
  chain: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><path d="M9 15l6-6"/><rect x="2.5" y="12.5" width="7" height="7" rx="3.5" transform="rotate(-45 6 16)"/><rect x="14.5" y="4.5" width="7" height="7" rx="3.5" transform="rotate(-45 18 8)"/></svg>`,
  dragon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"><path d="M4 18c0-4 2-7 5-8l-1-5 4 3 3-4 1 5 4 2-3 2 1 5-4-1-3 3-2-4c-2 .3-3 1-5 2Z"/><path d="M13 9.5h.01"/></svg>`,
  map: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"><path d="m3 6 6-3 6 3 6-3v15l-6 3-6-3-6 3V6Z"/><path d="M9 3v15M15 6v15"/></svg>`,
  artifact: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"><path d="m12 2 7 5v7l-7 8-7-8V7l7-5Z"/><path d="m12 7 3 2.5v4L12 16l-3-2.5v-4L12 7Z"/></svg>`,
  check: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="m4 12 5 5L20 6"/></svg>`,
  refresh: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M20 11a8 8 0 1 0-1.5 5.5"/><path d="M20 4v7h-7"/></svg>`,
  info: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.5"/></svg>`,
  energy: `<svg viewBox="0 0 24 24" fill="currentColor"><path d="M13 2 4 13h6l-1 9 9-12h-6l1-8Z"/></svg>`
};

const norm = (v, a, b) => a + (b - a) * v;

function roundRect(ctx, x, y, w, h, r) {
  const rr = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.arcTo(x + w, y, x + w, y + h, rr);
  ctx.arcTo(x + w, y + h, x, y + h, rr);
  ctx.arcTo(x, y + h, x, y, rr);
  ctx.arcTo(x, y, x + w, y, rr);
  ctx.closePath();
}

function colorShift(hex, amount) {
  const n = parseInt(hex.slice(1), 16);
  const r = Math.max(0, Math.min(255, ((n >> 16) & 255) + amount));
  const g = Math.max(0, Math.min(255, ((n >> 8) & 255) + amount));
  const b = Math.max(0, Math.min(255, (n & 255) + amount));
  return `rgb(${r},${g},${b})`;
}

/** Draw one crystal with a colour-index and optional special overlay. */
export function drawGem(ctx, x, y, size, colorIndex, opts = {}) {
  const {
    special = null, selected = false, scale = 1, alpha = 1, glow = 0,
    frozen = false, locked = false, time = 0, wobble = 0, palette = null
  } = opts;
  const base = palette ? palette[colorIndex % palette.length] : COLORS[colorIndex % 6].hex;
  const c = { hex: base, light: colorShift(base, 85), dark: colorShift(base, -75) };
  const s = size * scale;
  if (alpha <= 0.01 || s <= 0.5) return;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(x, y + Math.sin(time * 2.2 + x * 0.03 + wobble) * size * 0.018);

  if (selected || glow > 0) {
    ctx.shadowColor = c.hex;
    ctx.shadowBlur = selected ? 26 : glow * 16;
  }
  // base shadow
  ctx.fillStyle = 'rgba(0,0,0,.38)';
  ctx.beginPath(); ctx.ellipse(0, s * 0.68, s * 0.62, s * 0.23, 0, 0, Math.PI * 2); ctx.fill();
  ctx.shadowBlur = 0;

  const g = ctx.createLinearGradient(-s, -s, s, s);
  g.addColorStop(0, c.light);
  g.addColorStop(0.38, c.hex);
  g.addColorStop(1, c.dark);
  ctx.fillStyle = g;
  ctx.strokeStyle = 'rgba(255,255,255,.34)';
  ctx.lineWidth = Math.max(1, s * 0.045);
  ctx.lineJoin = 'round';

  const shape = colorIndex % 6;
  ctx.beginPath();
  if (shape === 0) { // faceted crystal
    ctx.moveTo(0, -s); ctx.lineTo(s * 0.8, -s * 0.2); ctx.lineTo(s * 0.52, s * 0.82);
    ctx.lineTo(0, s); ctx.lineTo(-s * 0.52, s * 0.82); ctx.lineTo(-s * 0.8, -s * 0.2); ctx.closePath();
  } else if (shape === 1) { // solar orb with points
    const pts = 12;
    for (let i = 0; i < pts; i++) {
      const a = (i / pts) * Math.PI * 2 - Math.PI / 2;
      const r = i % 2 ? s * 0.72 : s * 1.02;
      const px = Math.cos(a) * r, py = Math.sin(a) * r;
      i ? ctx.lineTo(px, py) : ctx.moveTo(px, py);
    }
    ctx.closePath();
  } else if (shape === 2) { // tide drop
    ctx.moveTo(0, -s * 1.02); ctx.bezierCurveTo(s * 0.9, -s * 0.2, s * 0.8, s * 0.72, 0, s * 0.9);
    ctx.bezierCurveTo(-s * 0.8, s * 0.72, -s * 0.9, -s * 0.2, 0, -s * 1.02); ctx.closePath();
  } else if (shape === 3) { // frost hex
    ctx.moveTo(0, -s); ctx.lineTo(s * 0.88, -s * 0.5); ctx.lineTo(s * 0.88, s * 0.5);
    ctx.lineTo(0, s); ctx.lineTo(-s * 0.88, s * 0.5); ctx.lineTo(-s * 0.88, -s * 0.5); ctx.closePath();
  } else if (shape === 4) { // verdant leaf
    ctx.moveTo(0, -s); ctx.bezierCurveTo(s * 1.05, -s * 0.55, s * 0.9, s * 0.55, 0, s);
    ctx.bezierCurveTo(-s * 0.9, s * 0.55, -s * 1.05, -s * 0.55, 0, -s); ctx.closePath();
  } else { // void star
    const pts = 5;
    for (let i = 0; i < pts * 2; i++) {
      const a = (i / (pts * 2)) * Math.PI * 2 - Math.PI / 2;
      const r = i % 2 ? s * 0.48 : s * 1.05;
      const px = Math.cos(a) * r, py = Math.sin(a) * r;
      i ? ctx.lineTo(px, py) : ctx.moveTo(px, py);
    }
    ctx.closePath();
  }
  ctx.fill(); ctx.stroke();

  // inner facet
  ctx.globalAlpha = alpha * 0.5;
  ctx.fillStyle = 'rgba(255,255,255,.22)';
  ctx.beginPath();
  ctx.moveTo(0, -s * 0.72); ctx.lineTo(s * 0.34, 0); ctx.lineTo(0, s * 0.58); ctx.lineTo(-s * 0.34, 0); ctx.closePath();
  ctx.fill();
  // bright glint
  ctx.globalAlpha = alpha * 0.92;
  ctx.fillStyle = 'rgba(255,255,255,.85)';
  ctx.beginPath(); ctx.ellipse(-s * 0.34, -s * 0.44, s * 0.14, s * 0.08, -0.8, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(s * 0.3, -s * 0.05, s * 0.05, 0, Math.PI * 2); ctx.fill();

  // Special overlay
  if (special) drawSpecial(ctx, special, s, time);

  // frozen / locked overlays
  if (frozen) {
    ctx.globalAlpha = alpha * 0.5;
    ctx.fillStyle = 'rgba(160,235,255,.5)';
    ctx.strokeStyle = 'rgba(235,253,255,.95)';
    ctx.lineWidth = Math.max(1.4, s * 0.07);
    ctx.beginPath();
    ctx.moveTo(-s, -s * 0.7); ctx.lineTo(-s * 0.1, -s * 1.02); ctx.lineTo(s * 0.92, -s * 0.55);
    ctx.lineTo(s * 0.85, s * 0.8); ctx.lineTo(-s * 0.2, s * 1.02); ctx.lineTo(-s * 0.95, s * 0.4); ctx.closePath();
    ctx.fill(); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,.65)'; ctx.lineWidth = Math.max(1, s * 0.035);
    ctx.beginPath(); ctx.moveTo(-s * 0.6, -s * 0.3); ctx.lineTo(0, 0); ctx.lineTo(s * 0.4, -s * 0.6);
    ctx.moveTo(0, 0); ctx.lineTo(s * 0.12, s * 0.7); ctx.moveTo(0, 0); ctx.lineTo(-s * 0.6, s * 0.5); ctx.stroke();
  }
  if (locked) {
    ctx.globalAlpha = alpha;
    ctx.strokeStyle = 'rgba(255,205,118,.95)';
    ctx.lineWidth = Math.max(2, s * 0.13);
    ctx.beginPath(); ctx.arc(0, s * 0.05, s * 0.8, 0.15, Math.PI - 0.15); ctx.stroke();
    ctx.strokeStyle = 'rgba(95,55,25,.95)'; ctx.lineWidth = Math.max(1.5, s * 0.055);
    ctx.beginPath(); ctx.arc(0, s * 0.05, s * 0.8, 0.15, Math.PI - 0.15); ctx.stroke();
  }
  ctx.restore();
}

function drawSpecial(ctx, special, s, time) {
  ctx.save();
  ctx.shadowBlur = 18;
  if (special === 'rocketH' || special === 'rocketV') {
    ctx.rotate(special === 'rocketV' ? -Math.PI / 2 : 0);
    ctx.shadowColor = '#ffb347';
    ctx.fillStyle = '#f7f2e8'; ctx.strokeStyle = '#ff9d3c'; ctx.lineWidth = Math.max(2, s * 0.09);
    ctx.beginPath(); // rocket body
    ctx.moveTo(s * 0.82, 0); ctx.bezierCurveTo(s * 0.35, -s * 0.4, -s * 0.45, -s * 0.32, -s * 0.7, 0);
    ctx.bezierCurveTo(-s * 0.45, s * 0.32, s * 0.35, s * 0.4, s * 0.82, 0); ctx.closePath();
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#ff7a2a';
    ctx.beginPath(); ctx.moveTo(-s * 0.62, 0); ctx.lineTo(-s * 1.05, -s * 0.36); ctx.lineTo(-s * 0.9, 0); ctx.lineTo(-s * 1.05, s * 0.36); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#fff6c8'; ctx.beginPath(); ctx.arc(s * 0.2, 0, s * 0.16, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#ff9d3c'; ctx.beginPath(); ctx.arc(s * 0.2, 0, s * 0.16, 0, Math.PI * 2); ctx.stroke();
  } else if (special === 'bomb') {
    ctx.shadowColor = '#ff4d6d';
    ctx.fillStyle = '#241b24'; ctx.strokeStyle = '#ff6b7f'; ctx.lineWidth = Math.max(2, s * 0.07);
    ctx.beginPath(); ctx.arc(0, s * 0.08, s * 0.62, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = '#ffd27a'; ctx.lineWidth = Math.max(2, s * 0.08);
    ctx.beginPath(); ctx.moveTo(s * 0.3, -s * 0.44); ctx.quadraticCurveTo(s * 0.7, -s * 0.9, s * 0.32, -s * 1.12); ctx.stroke();
    ctx.fillStyle = '#ffe36b'; ctx.shadowColor = '#ffdf5a';
    const fl = 0.7 + Math.sin(time * 12) * 0.3;
    ctx.beginPath(); ctx.arc(s * 0.32, -s * 1.12, s * 0.16 * fl, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.6)'; ctx.beginPath(); ctx.arc(-s * 0.2, -s * 0.1, s * 0.12, 0, Math.PI * 2); ctx.fill();
  } else if (special === 'storm') {
    ctx.shadowColor = '#9fe8ff';
    ctx.strokeStyle = '#d9fbff'; ctx.fillStyle = 'rgba(80,200,255,.35)'; ctx.lineWidth = Math.max(2, s * 0.07);
    ctx.beginPath();
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2 + time * 0.6;
      const r = i % 2 ? s * 0.45 : s * 1.08;
      const px = Math.cos(a) * r, py = Math.sin(a) * r;
      i ? ctx.lineTo(px, py) : ctx.moveTo(px, py);
    }
    ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = '#fff'; ctx.lineWidth = Math.max(1.4, s * 0.055);
    ctx.beginPath(); ctx.moveTo(-s * 0.42, -s * 0.55); ctx.lineTo(0, -s * 0.1); ctx.lineTo(-s * 0.2, s * 0.05); ctx.lineTo(s * 0.45, s * 0.6); ctx.stroke();
  } else if (special === 'reality') {
    ctx.shadowColor = '#fff1a8';
    ctx.rotate(time * 0.7);
    const grad = ctx.createConicGradient ? ctx.createConicGradient(time, 0, 0) : null;
    if (grad) {
      ['#ffe08a', '#ff9a5a', '#ff6fd8', '#9ac8ff', '#9affc8', '#ffe08a'].forEach((c, i) => grad.addColorStop(i / 6, c));
      ctx.fillStyle = grad;
    } else ctx.fillStyle = '#ffe08a';
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const r = i % 2 ? s * 0.42 : s * 1.15;
      const px = Math.cos(a) * r, py = Math.sin(a) * r;
      i ? ctx.lineTo(px, py) : ctx.moveTo(px, py);
    }
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#0b0a12'; ctx.beginPath(); ctx.arc(0, 0, s * 0.34, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(0, 0, s * 0.12, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

/** Board tile. */
export function drawTile(ctx, x, y, size, world, r, c, opts = {}) {
  const p = world?.palette || { deep: '#111', mid: '#222', glow: '#666' };
  const pad = size * 0.035;
  const s = size - pad * 2;
  ctx.save();
  ctx.translate(x + pad, y + pad);
  const g = ctx.createLinearGradient(0, 0, s, s);
  const light = (r + c) % 2 === 0;
  g.addColorStop(0, light ? 'rgba(255,255,255,.075)' : 'rgba(255,255,255,.035)');
  g.addColorStop(0.55, 'rgba(0,0,0,.09)');
  g.addColorStop(1, 'rgba(0,0,0,.22)');
  roundRect(ctx, 0, 0, s, s, size * 0.13);
  ctx.fillStyle = g; ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,.06)';
  ctx.lineWidth = Math.max(1, size * 0.012); ctx.stroke();
  // subtle rune
  ctx.globalAlpha = 0.14;
  ctx.strokeStyle = p.glow;
  ctx.lineWidth = Math.max(1, size * 0.02);
  const m = s * 0.28;
  ctx.beginPath();
  if ((r * 7 + c * 3) % 4 === 0) {
    ctx.moveTo(m, s / 2); ctx.lineTo(s - m, s / 2); ctx.moveTo(s / 2, m); ctx.lineTo(s / 2, s - m);
  } else if ((r + c) % 3 === 0) {
    ctx.arc(s / 2, s / 2, s * 0.18, 0, Math.PI * 2);
  }
  ctx.stroke();
  if (opts.highlight) {
    roundRect(ctx, 0, 0, s, s, size * 0.13);
    ctx.fillStyle = `rgba(255,255,255,${0.05 + Math.sin(opts.time * 4) * 0.03})`; ctx.fill();
  }
  ctx.restore();
}

/** Draw a cell obstacle (crate, totem). */
export function drawObstacle(ctx, x, y, size, kind, hp, maxHp, world, time = 0) {
  const s = size * 0.72;
  ctx.save(); ctx.translate(x, y);
  if (kind === 'crate') {
    const g = ctx.createLinearGradient(-s / 2, -s / 2, s / 2, s / 2);
    g.addColorStop(0, '#8b5a2f'); g.addColorStop(0.5, '#5e3b20'); g.addColorStop(1, '#3a2412');
    ctx.fillStyle = g; ctx.strokeStyle = '#c48b4c'; ctx.lineWidth = Math.max(1.5, size * 0.035);
    roundRect(ctx, -s / 2, -s / 2, s, s, size * 0.09); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,215,150,.45)';
    ctx.beginPath(); ctx.moveTo(-s / 2 + 4, -s / 2 + 4); ctx.lineTo(s / 2 - 4, s / 2 - 4);
    ctx.moveTo(s / 2 - 4, -s / 2 + 4); ctx.lineTo(-s / 2 + 4, s / 2 - 4); ctx.stroke();
    ctx.fillStyle = 'rgba(0,0,0,.35)';
    for (let i = 0; i < 3; i++) ctx.fillRect(-s * 0.38, -s * 0.18 + i * s * 0.22, s * 0.76, s * 0.04);
  } else if (kind === 'totem') {
    const g = ctx.createLinearGradient(0, -s / 2, 0, s / 2);
    g.addColorStop(0, '#3a2a55'); g.addColorStop(0.5, '#1e1730'); g.addColorStop(1, '#0c0914');
    ctx.fillStyle = g; ctx.strokeStyle = world?.palette?.glow || '#a06bff'; ctx.lineWidth = Math.max(1.5, size * 0.035);
    ctx.beginPath();
    ctx.moveTo(0, -s * 0.55); ctx.lineTo(s * 0.34, -s * 0.3); ctx.lineTo(s * 0.28, s * 0.52);
    ctx.lineTo(-s * 0.28, s * 0.52); ctx.lineTo(-s * 0.34, -s * 0.3); ctx.closePath();
    ctx.fill(); ctx.stroke();
    ctx.shadowColor = world?.palette?.glow || '#a06bff'; ctx.shadowBlur = 16 + Math.sin(time * 3) * 6;
    ctx.fillStyle = world?.palette?.glow || '#a06bff';
    ctx.beginPath(); ctx.ellipse(0, -s * 0.05, s * 0.17, s * 0.09, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.beginPath(); ctx.arc(0, -s * 0.05, s * 0.045, 0, Math.PI * 2); ctx.fill();
  }
  // hp pips
  if (maxHp > 1) {
    for (let i = 0; i < maxHp; i++) {
      ctx.fillStyle = i < hp ? '#ffd27a' : 'rgba(255,255,255,.2)';
      ctx.beginPath(); ctx.arc((i - (maxHp - 1) / 2) * size * 0.13, -size * 0.44, size * 0.03, 0, Math.PI * 2); ctx.fill();
    }
  }
  ctx.restore();
}

// ── Boss portraits ─────────────────────────────────────────────────
// Each is drawn in a normalised 400x300 space and scaled to the canvas.
export function drawBoss(ctx, bossId, w, h, time = 0, opts = {}) {
  const t = time;
  const scale = Math.min(w / 420, h / 300);
  ctx.save();
  ctx.clearRect(0, 0, w, h);
  ctx.translate(w / 2, h / 2);
  ctx.scale(scale, scale);
  const breathe = 1 + Math.sin(t * 1.7) * 0.012;
  const hurt = opts.hurt ? Math.sin(t * 60) * 4 : 0;
  const phase = opts.phase || 0;
  const tint = opts.tint || '#ff6a3a';
  ctx.translate(hurt, Math.sin(t * 1.2) * 3);
  ctx.scale(breathe, breathe);

  // aura
  const aura = ctx.createRadialGradient(0, 10, 10, 0, 10, 230);
  aura.addColorStop(0, hexA(tint, 0.3 + phase * 0.06));
  aura.addColorStop(0.55, hexA(tint, 0.1));
  aura.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = aura;
  ctx.beginPath(); ctx.arc(0, 10, 235, 0, Math.PI * 2); ctx.fill();

  const fn = BOSS_ART[bossId] || BOSS_ART.ignar;
  fn(ctx, t, phase, tint, opts);
  ctx.restore();
}

function hexA(hex, a) {
  if (!hex || !hex.startsWith('#')) return `rgba(255,120,80,${a})`;
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
}

function eye(ctx, x, y, r, color, t, intensity = 1) {
  ctx.save();
  ctx.shadowColor = color; ctx.shadowBlur = 22 * intensity;
  ctx.fillStyle = color;
  ctx.beginPath(); ctx.ellipse(x, y, r, r * 0.62, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#0a0508';
  ctx.beginPath(); ctx.ellipse(x, y, r * 0.36, r * 0.48, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.beginPath(); ctx.arc(x - r * 0.13, y - r * 0.13, r * 0.14, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

function horn(ctx, x, y, len, w, color, dir = 1) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.quadraticCurveTo(x + dir * w * 2, y - len * 0.5, x + dir * len * 0.45, y - len);
  ctx.quadraticCurveTo(x + dir * w * 1.1, y - len * 0.35, x + dir * w, y);
  ctx.closePath(); ctx.fill();
}

const BOSS_ART = {
  dragon(ctx, t, phase, tint) {
    // wings behind
    ctx.fillStyle = 'rgba(90,18,10,.8)';
    for (const dir of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(dir * 30, -10);
      ctx.quadraticCurveTo(dir * 170, -120, dir * 210, -20);
      ctx.quadraticCurveTo(dir * 155, -25, dir * 150, 60);
      ctx.quadraticCurveTo(dir * 100, 10, dir * 30, 38);
      ctx.closePath(); ctx.fill();
    }
    // neck
    const ng = ctx.createLinearGradient(0, -40, 0, 130);
    ng.addColorStop(0, '#c8391c'); ng.addColorStop(1, '#4b0e08');
    ctx.fillStyle = ng;
    ctx.beginPath(); ctx.moveTo(-62, 22); ctx.quadraticCurveTo(-72, 120, -42, 165);
    ctx.lineTo(42, 165); ctx.quadraticCurveTo(72, 120, 62, 22); ctx.closePath(); ctx.fill();
    // skull
    const hg = ctx.createRadialGradient(-18, -45, 10, 0, -10, 126);
    hg.addColorStop(0, '#ff8a45'); hg.addColorStop(0.45, '#c93b1c'); hg.addColorStop(1, '#5c110a');
    ctx.fillStyle = hg;
    ctx.beginPath();
    ctx.moveTo(-64, -62); ctx.quadraticCurveTo(-80, 12, -34, 66);
    ctx.lineTo(-12, 108); ctx.lineTo(16, 96); ctx.lineTo(30, 58);
    ctx.quadraticCurveTo(80, 22, 66, -60); ctx.quadraticCurveTo(22, -110, -64, -62);
    ctx.closePath(); ctx.fill();
    // forehead plate
    ctx.fillStyle = 'rgba(60,8,4,.55)';
    ctx.beginPath(); ctx.moveTo(-52, -48); ctx.quadraticCurveTo(0, -92, 54, -48); ctx.quadraticCurveTo(0, -24, -52, -48); ctx.fill();
    horn(ctx, -48, -52, 72, 15, '#2a0b07', -1);
    horn(ctx, 48, -52, 72, 15, '#2a0b07', 1);
    horn(ctx, -20, -72, 40, 9, '#3a140c', -1);
    horn(ctx, 20, -72, 40, 9, '#3a140c', 1);
    // brows
    ctx.fillStyle = '#3d0b06';
    ctx.beginPath(); ctx.moveTo(-52, -18); ctx.lineTo(-12, -3); ctx.lineTo(-16, 8); ctx.lineTo(-55, -1); ctx.fill();
    ctx.beginPath(); ctx.moveTo(52, -18); ctx.lineTo(12, -3); ctx.lineTo(16, 8); ctx.lineTo(55, -1); ctx.fill();
    eye(ctx, -29, 13, 13, '#ffd44a', t, 1.2);
    eye(ctx, 29, 13, 13, '#ffd44a', t, 1.2);
    // snout
    ctx.fillStyle = '#8f2412';
    ctx.beginPath(); ctx.moveTo(-24, 38); ctx.quadraticCurveTo(0, 30, 24, 38); ctx.lineTo(18, 78); ctx.quadraticCurveTo(0, 90, -18, 78); ctx.fill();
    ctx.fillStyle = '#2a0705';
    ctx.beginPath(); ctx.ellipse(-10, 52, 4, 3, 0, 0, Math.PI * 2); ctx.ellipse(10, 52, 4, 3, 0, 0, Math.PI * 2); ctx.fill();
    // teeth
    ctx.fillStyle = '#f7e7c2';
    for (let i = -2; i <= 2; i++) {
      ctx.beginPath(); ctx.moveTo(i * 10 - 4, 74); ctx.lineTo(i * 10, 87); ctx.lineTo(i * 10 + 4, 74); ctx.fill();
    }
    // lava cracks
    ctx.strokeStyle = '#ffb347'; ctx.lineWidth = 2.2; ctx.shadowColor = '#ff7a2a'; ctx.shadowBlur = 12;
    ctx.beginPath(); ctx.moveTo(-46, 44); ctx.lineTo(-38, 70); ctx.lineTo(-46, 94);
    ctx.moveTo(50, 46); ctx.lineTo(41, 78); ctx.stroke();
    ctx.shadowBlur = 0;
    // embers
    for (let i = 0; i < 14; i++) {
      const a = t * (0.5 + i * 0.07) + i;
      const x = Math.sin(a) * (80 + i * 5), y = 80 - ((t * 30 + i * 19) % 160);
      ctx.fillStyle = `rgba(255,${150 + i * 4},60,${0.5 - (y + 80) / 500})`;
      ctx.beginPath(); ctx.arc(x, y, 1.5 + (i % 3), 0, Math.PI * 2); ctx.fill();
    }
  },

  iceking(ctx, t, phase, tint) {
    // ice throne shards
    for (let i = 0; i < 7; i++) {
      const a = (i - 3) * 0.34;
      ctx.save(); ctx.rotate(a * 0.3);
      ctx.fillStyle = `rgba(80,190,255,${0.1 + i * 0.02})`;
      ctx.beginPath(); ctx.moveTo(-160 + i * 50, 140); ctx.lineTo(-130 + i * 50, -80); ctx.lineTo(-100 + i * 50, 140); ctx.fill();
      ctx.restore();
    }
    // cloak
    const cg = ctx.createLinearGradient(0, 20, 0, 160);
    cg.addColorStop(0, '#1b4b78'); cg.addColorStop(1, '#071829');
    ctx.fillStyle = cg;
    ctx.beginPath(); ctx.moveTo(-90, 20); ctx.quadraticCurveTo(-120, 120, -100, 170); ctx.lineTo(100, 170);
    ctx.quadraticCurveTo(120, 120, 90, 20); ctx.closePath(); ctx.fill();
    // face
    const fg = ctx.createLinearGradient(0, -100, 0, 90);
    fg.addColorStop(0, '#e8fbff'); fg.addColorStop(0.6, '#9fd8ed'); fg.addColorStop(1, '#4d8fb8');
    ctx.fillStyle = fg;
    ctx.beginPath(); ctx.moveTo(0, -92); ctx.quadraticCurveTo(66, -70, 58, 10);
    ctx.quadraticCurveTo(52, 72, 0, 102); ctx.quadraticCurveTo(-52, 72, -58, 10);
    ctx.quadraticCurveTo(-66, -70, 0, -92); ctx.fill();
    // brow / eye sockets
    ctx.fillStyle = 'rgba(20,70,110,.6)';
    ctx.beginPath(); ctx.ellipse(-25, -4, 21, 12, -0.15, 0, Math.PI * 2); ctx.ellipse(25, -4, 21, 12, 0.15, 0, Math.PI * 2); ctx.fill();
    eye(ctx, -25, -2, 12, '#7fe8ff', t, 1.4);
    eye(ctx, 25, -2, 12, '#7fe8ff', t, 1.4);
    // crown
    const cw = 92;
    ctx.fillStyle = '#d8f6ff'; ctx.strokeStyle = '#7bd8ff'; ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-cw, -84); ctx.lineTo(-cw + 8, -142); ctx.lineTo(-cw + 38, -110);
    ctx.lineTo(-18, -162); ctx.lineTo(4, -112); ctx.lineTo(42, -150); ctx.lineTo(cw - 8, -112);
    ctx.lineTo(cw, -84); ctx.quadraticCurveTo(0, -62, -cw, -84); ctx.closePath(); ctx.fill(); ctx.stroke();
    // gems in crown
    for (const [gx, gy] of [[-58, -100], [0, -120], [58, -104]]) {
      ctx.fillStyle = '#4bd6ff'; ctx.shadowColor = '#4bd6ff'; ctx.shadowBlur = 15;
      ctx.beginPath(); ctx.arc(gx, gy, 7, 0, Math.PI * 2); ctx.fill(); ctx.shadowBlur = 0;
    }
    // beard icicles
    ctx.fillStyle = 'rgba(210,248,255,.9)';
    for (let i = 0; i < 7; i++) {
      const x = -48 + i * 16, len = 25 + ((i * 17) % 30);
      ctx.beginPath(); ctx.moveTo(x - 7, 60); ctx.lineTo(x, 62 + len); ctx.lineTo(x + 7, 60); ctx.fill();
    }
    // snow
    for (let i = 0; i < 24; i++) {
      const x = (Math.sin(i * 7.3 + t * 0.4) * 190), y = ((i * 23 + t * 16) % 260) - 130;
      ctx.fillStyle = `rgba(230,250,255,${0.25 + (i % 4) * 0.14})`;
      ctx.beginPath(); ctx.arc(x, y, 1.6 + (i % 3), 0, Math.PI * 2); ctx.fill();
    }
  },

  robot(ctx, t, phase, tint) {
    // circuit legs
    ctx.strokeStyle = 'rgba(38,240,208,.35)'; ctx.lineWidth = 2;
    for (let i = -3; i <= 3; i++) {
      ctx.beginPath(); ctx.moveTo(i * 38, 140); ctx.lineTo(i * 38, 75); ctx.stroke();
    }
    // shoulders
    const sg = ctx.createLinearGradient(0, 40, 0, 150);
    sg.addColorStop(0, '#24395e'); sg.addColorStop(1, '#0b1326');
    ctx.fillStyle = sg;
    roundRect(ctx, -130, 55, 260, 100, 26); ctx.fill();
    ctx.strokeStyle = '#26f0d0'; ctx.lineWidth = 2; ctx.stroke();
    // torso core
    ctx.fillStyle = '#0a1a2b';
    roundRect(ctx, -60, 60, 120, 85, 18); ctx.fill();
    ctx.strokeStyle = 'rgba(38,240,208,.8)'; ctx.stroke();
    ctx.fillStyle = '#26f0d0'; ctx.shadowColor = '#26f0d0'; ctx.shadowBlur = 22;
    ctx.beginPath(); ctx.arc(0, 100, 16 + Math.sin(t * 4) * 2, 0, Math.PI * 2); ctx.fill(); ctx.shadowBlur = 0;
    // head
    const hg = ctx.createLinearGradient(0, -120, 0, 58);
    hg.addColorStop(0, '#294768'); hg.addColorStop(0.5, '#101e36'); hg.addColorStop(1, '#070e1a');
    ctx.fillStyle = hg;
    roundRect(ctx, -88, -110, 176, 150, 34); ctx.fill();
    ctx.strokeStyle = '#3e6f9e'; ctx.lineWidth = 2.5; ctx.stroke();
    // visor
    const vg = ctx.createLinearGradient(-70, 0, 70, 0);
    vg.addColorStop(0, '#ff4f9a'); vg.addColorStop(0.5, '#26f0d0'); vg.addColorStop(1, '#7a8cff');
    ctx.fillStyle = vg; ctx.shadowColor = '#26f0d0'; ctx.shadowBlur = 25;
    roundRect(ctx, -66, -48, 132, 34, 16); ctx.fill(); ctx.shadowBlur = 0;
    ctx.fillStyle = 'rgba(3,10,20,.8)';
    ctx.beginPath(); ctx.ellipse(-30, -31, 7, 11, 0, 0, Math.PI * 2); ctx.ellipse(30, -31, 7, 11, 0, 0, Math.PI * 2); ctx.fill();
    // antenna
    ctx.strokeStyle = '#4f8dff'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(0, -110); ctx.lineTo(0, -150); ctx.stroke();
    ctx.fillStyle = '#ff4f9a'; ctx.shadowColor = '#ff4f9a'; ctx.shadowBlur = 15;
    ctx.beginPath(); ctx.arc(0, -154, 6, 0, Math.PI * 2); ctx.fill(); ctx.shadowBlur = 0;
    // ear vents
    ctx.fillStyle = '#1b3253';
    for (const s of [-1, 1]) {
      roundRect(ctx, s * 88 - 7, -58, 14, 67, 5); ctx.fill();
    }
    // jaw grill
    ctx.strokeStyle = 'rgba(122,140,255,.7)'; ctx.lineWidth = 2;
    for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.moveTo(-40 + i * 20, 20); ctx.lineTo(-34 + i * 20, 42); ctx.stroke(); }
    // floating data bits
    ctx.fillStyle = 'rgba(38,240,208,.5)';
    for (let i = 0; i < 10; i++) {
      const x = ((i * 37 + t * 20) % 270) - 135, y = -60 + ((i * 41 + t * 8) % 190);
      ctx.fillRect(x, y, 3, 3);
    }
  },

  rex(ctx, t, phase, tint) {
    // jungle backdrop
    ctx.fillStyle = 'rgba(30,70,28,.35)';
    for (let i = 0; i < 5; i++) ctx.fillRect(-200 + i * 85, 40, 26, 130);
    // neck/crest
    const ng = ctx.createLinearGradient(0, 0, 0, 170);
    ng.addColorStop(0, '#6da33c'); ng.addColorStop(1, '#1d3b18');
    ctx.fillStyle = ng;
    ctx.beginPath(); ctx.moveTo(-58, 18); ctx.quadraticCurveTo(-80, 130, -36, 170);
    ctx.lineTo(42, 170); ctx.quadraticCurveTo(80, 120, 56, 18); ctx.closePath(); ctx.fill();
    // skull
    const hg = ctx.createRadialGradient(-10, -40, 10, 0, 0, 130);
    hg.addColorStop(0, '#b4dc62'); hg.addColorStop(0.55, '#6a9a36'); hg.addColorStop(1, '#28461c');
    ctx.fillStyle = hg;
    ctx.beginPath();
    ctx.moveTo(-72, -50); ctx.quadraticCurveTo(-88, 20, -40, 58); ctx.lineTo(-20, 70);
    ctx.lineTo(44, 64); ctx.quadraticCurveTo(92, 20, 70, -54); ctx.quadraticCurveTo(20, -100, -72, -50);
    ctx.closePath(); ctx.fill();
    // snout
    ctx.fillStyle = '#88b848';
    ctx.beginPath(); ctx.moveTo(10, 6); ctx.quadraticCurveTo(112, -6, 132, 28);
    ctx.quadraticCurveTo(90, 54, 16, 52); ctx.closePath(); ctx.fill();
    // nostril
    ctx.fillStyle = '#203a17'; ctx.beginPath(); ctx.ellipse(96, 20, 5, 4, 0, 0, Math.PI * 2); ctx.fill();
    // teeth
    ctx.fillStyle = '#f3eacd';
    for (let i = 0; i < 7; i++) {
      const x = 22 + i * 15;
      ctx.beginPath(); ctx.moveTo(x, 46); ctx.lineTo(x + 5, 60); ctx.lineTo(x + 10, 46); ctx.fill();
    }
    // eye
    ctx.fillStyle = '#3c2b12';
    ctx.beginPath(); ctx.ellipse(30, -20, 20, 15, -0.2, 0, Math.PI * 2); ctx.fill();
    eye(ctx, 30, -20, 13, '#ffd35c', t, 1.2);
    // brow ridge
    ctx.fillStyle = '#4c7128';
    ctx.beginPath(); ctx.moveTo(0, -42); ctx.lineTo(58, -36); ctx.lineTo(56, -24); ctx.lineTo(4, -30); ctx.fill();
    // crest spikes
    for (let i = 0; i < 4; i++) {
      ctx.fillStyle = i % 2 ? '#c94f3c' : '#e8813a';
      const x = -52 + i * 24;
      ctx.beginPath(); ctx.moveTo(x, -62); ctx.lineTo(x + 6, -98 - i * 4); ctx.lineTo(x + 13, -60); ctx.fill();
    }
    // scars
    ctx.strokeStyle = 'rgba(255,220,150,.4)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(-46, 30); ctx.lineTo(-26, 40); ctx.lineTo(-36, 54); ctx.stroke();
    // floating leaves
    for (let i = 0; i < 12; i++) {
      const x = Math.sin(t * 0.6 + i * 2) * 180, y = -100 + ((i * 37 + t * 12) % 260);
      ctx.fillStyle = `rgba(160,230,90,${0.25 + (i % 3) * 0.15})`;
      ctx.save(); ctx.translate(x, y); ctx.rotate(t + i);
      ctx.beginPath(); ctx.ellipse(0, 0, 5, 2, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore();
    }
  },

  devourer(ctx, t, phase, tint) {
    // accretion rings
    for (let k = 0; k < 4; k++) {
      ctx.save(); ctx.rotate(t * (0.12 + k * 0.03) + k);
      ctx.strokeStyle = `rgba(${170 + k * 15},${90 + k * 20},255,${0.28 - k * 0.05})`;
      ctx.lineWidth = 10 - k * 2;
      ctx.beginPath(); ctx.ellipse(0, 0, 170 - k * 12, 40 + k * 9, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.restore();
    }
    // maw glow
    const mg = ctx.createRadialGradient(0, 10, 8, 0, 10, 150);
    mg.addColorStop(0, 'rgba(255,184,244,.95)'); mg.addColorStop(0.25, 'rgba(181,107,255,.8)');
    mg.addColorStop(0.6, 'rgba(60,20,100,.65)'); mg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = mg;
    ctx.beginPath(); ctx.arc(0, 10, 152, 0, Math.PI * 2); ctx.fill();
    // tendrils
    ctx.strokeStyle = 'rgba(120,50,180,.75)'; ctx.lineCap = 'round';
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + t * 0.15;
      ctx.lineWidth = 12 - i * 0.8;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * 55, Math.sin(a) * 45 + 10);
      ctx.quadraticCurveTo(Math.cos(a + 0.4) * 125, Math.sin(a + 0.4) * 90 + 10, Math.cos(a + 0.2) * 180, Math.sin(a + 0.2) * 120 + 10);
      ctx.stroke();
    }
    // central maw
    ctx.fillStyle = '#08040d';
    ctx.beginPath(); ctx.ellipse(0, 10, 92, 72, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(255,111,216,.6)'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.ellipse(0, 10, 92, 72, 0, 0, Math.PI * 2); ctx.stroke();
    // teeth
    ctx.fillStyle = '#f4e6ff';
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * Math.PI * 2;
      const x = Math.cos(a) * 74, y = Math.sin(a) * 55 + 10;
      ctx.save(); ctx.translate(x, y); ctx.rotate(a + Math.PI / 2);
      ctx.beginPath(); ctx.moveTo(-5, 0); ctx.lineTo(0, 16); ctx.lineTo(5, 0); ctx.fill(); ctx.restore();
    }
    // many eyes
    for (const [x, y, r, ph] of [[-38, -18, 9, 0], [34, -24, 7, 1.2], [6, 44, 6, 2.2], [-34, 46, 5, 3]]) {
      eye(ctx, x, y, r, '#ffb8f4', t + ph, 0.7);
    }
    // swallowed stars
    for (let i = 0; i < 18; i++) {
      const a = t * 0.4 + i * 1.7, rr = 100 + (i % 5) * 22;
      const x = Math.cos(a) * rr, y = Math.sin(a * 1.2) * rr * 0.5;
      ctx.fillStyle = `rgba(255,${190 + i * 3},255,${0.25 + (i % 4) * 0.1})`;
      ctx.beginPath(); ctx.arc(x, y, 1.5, 0, Math.PI * 2); ctx.fill();
    }
  },

  shadow(ctx, t, phase, tint) {
    // cloak
    const cg = ctx.createLinearGradient(0, -150, 0, 170);
    cg.addColorStop(0, '#2a0f41'); cg.addColorStop(0.6, '#150821'); cg.addColorStop(1, '#09040f');
    ctx.fillStyle = cg;
    ctx.beginPath(); ctx.moveTo(0, -120); ctx.quadraticCurveTo(120, -70, 155, 160);
    ctx.quadraticCurveTo(60, 130, 0, 175); ctx.quadraticCurveTo(-60, 130, -155, 160);
    ctx.quadraticCurveTo(-120, -70, 0, -120); ctx.fill();
    // hood
    ctx.fillStyle = '#1b0a2b';
    ctx.beginPath(); ctx.moveTo(0, -130); ctx.quadraticCurveTo(85, -100, 72, 20);
    ctx.quadraticCurveTo(38, 100, 0, 112); ctx.quadraticCurveTo(-38, 100, -72, 20);
    ctx.quadraticCurveTo(-85, -100, 0, -130); ctx.fill();
    ctx.strokeStyle = 'rgba(196,75,255,.5)'; ctx.lineWidth = 2; ctx.stroke();
    // face void
    const fg = ctx.createRadialGradient(0, -15, 4, 0, -15, 62);
    fg.addColorStop(0, '#341447'); fg.addColorStop(1, '#0b0410');
    ctx.fillStyle = fg;
    ctx.beginPath(); ctx.ellipse(0, -12, 52, 64, 0, 0, Math.PI * 2); ctx.fill();
    // eyes
    eye(ctx, -19, -18, 10, '#c44bff', t, 1.3);
    eye(ctx, 19, -18, 10, '#ff5470', t, 1.3);
    // crown
    ctx.fillStyle = '#1a0b25'; ctx.strokeStyle = '#ff5470'; ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(-74, -92); ctx.lineTo(-70, -158); ctx.lineTo(-38, -132); ctx.lineTo(0, -178);
    ctx.lineTo(38, -132); ctx.lineTo(70, -158); ctx.lineTo(74, -92); ctx.quadraticCurveTo(0, -72, -74, -92); ctx.closePath();
    ctx.fill(); ctx.stroke();
    for (const [x, y] of [[-40, -110], [0, -130], [40, -110]]) {
      ctx.fillStyle = '#c44bff'; ctx.shadowColor = '#c44bff'; ctx.shadowBlur = 14;
      ctx.beginPath(); ctx.arc(x, y, 4, 0, Math.PI * 2); ctx.fill(); ctx.shadowBlur = 0;
    }
    // shoulder spikes
    for (const s of [-1, 1]) {
      ctx.fillStyle = '#2b103e'; ctx.strokeStyle = '#8a4bff'; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(s * 60, 20); ctx.lineTo(s * 118, 66); ctx.lineTo(s * 92, 74); ctx.lineTo(s * 55, 58); ctx.fill(); ctx.stroke();
    }
    // floating shadow hands
    for (let i = 0; i < 5; i++) {
      const a = t * 0.5 + i * 1.3;
      const x = Math.cos(a) * 160, y = Math.sin(a * 0.8) * 80;
      ctx.fillStyle = 'rgba(90,40,120,.5)';
      ctx.beginPath(); ctx.ellipse(x, y, 8, 4, a, 0, Math.PI * 2); ctx.fill();
    }
    // embers
    for (let i = 0; i < 12; i++) {
      const x = Math.sin(t * 0.5 + i * 2.7) * 170, y = -140 + ((i * 31 + t * 10) % 300);
      ctx.fillStyle = i % 2 ? 'rgba(196,75,255,.5)' : 'rgba(255,84,112,.4)';
      ctx.beginPath(); ctx.arc(x, y, 1.6, 0, Math.PI * 2); ctx.fill();
    }
  },

  architect(ctx, t, phase, tint) {
    // orbiting geometry
    for (let i = 0; i < 3; i++) {
      ctx.save(); ctx.rotate(t * (0.15 - i * 0.02) + i * 1.1);
      ctx.strokeStyle = `rgba(255,224,138,${0.42 - i * 0.09})`;
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.ellipse(0, 0, 155 - i * 20, 55 + i * 8, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = `rgba(255,255,255,${0.5 - i * 0.1})`;
      const ax = Math.cos(t + i) * (155 - i * 20), ay = Math.sin(t + i) * (55 + i * 8);
      ctx.beginPath(); ctx.arc(ax, ay, 3, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }
    // body: faceted diamond
    const bg = ctx.createLinearGradient(0, -120, 0, 140);
    bg.addColorStop(0, '#fff8e4'); bg.addColorStop(0.45, '#ffe08a'); bg.addColorStop(1, '#8a6120');
    ctx.fillStyle = bg; ctx.strokeStyle = '#fff'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(0, -115); ctx.lineTo(80, -15); ctx.lineTo(52, 105);
    ctx.lineTo(0, 150); ctx.lineTo(-52, 105); ctx.lineTo(-80, -15); ctx.closePath();
    ctx.fill(); ctx.stroke();
    // inner geometry
    ctx.strokeStyle = 'rgba(60,40,10,.5)'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(0, -115); ctx.lineTo(0, 150); ctx.moveTo(-80, -15); ctx.lineTo(80, -15);
    ctx.moveTo(-52, 105); ctx.lineTo(52, 105); ctx.stroke();
    // mask
    ctx.fillStyle = '#fffdf4';
    ctx.beginPath(); ctx.moveTo(0, -76); ctx.lineTo(38, -38); ctx.lineTo(0, 8); ctx.lineTo(-38, -38); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#0b0804';
    ctx.beginPath(); ctx.ellipse(-13, -38, 6, 8, 0, 0, Math.PI * 2); ctx.ellipse(13, -38, 6, 8, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffe08a'; ctx.shadowColor = '#ffe08a'; ctx.shadowBlur = 18;
    ctx.beginPath(); ctx.arc(-13, -38, 2, 0, Math.PI * 2); ctx.arc(13, -38, 2, 0, Math.PI * 2); ctx.fill(); ctx.shadowBlur = 0;
    // arms of light
    ctx.strokeStyle = 'rgba(255,240,190,.8)'; ctx.lineWidth = 3; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-60, -10); ctx.lineTo(-128, -60); ctx.moveTo(60, -10); ctx.lineTo(135, 35); ctx.stroke();
    ctx.fillStyle = 'rgba(255,248,220,.9)';
    ctx.beginPath(); ctx.arc(-130, -61, 5, 0, Math.PI * 2); ctx.arc(137, 36, 5, 0, Math.PI * 2); ctx.fill();
    // orbiting shards
    for (let i = 0; i < 9; i++) {
      const a = t * 0.3 + i * 0.7, r = 120 + (i % 3) * 30;
      const x = Math.cos(a) * r, y = Math.sin(a * 0.8) * r * 0.5;
      ctx.save(); ctx.translate(x, y); ctx.rotate(a);
      ctx.fillStyle = `rgba(255,240,200,${0.25 + (i % 3) * 0.12})`;
      ctx.beginPath(); ctx.moveTo(0, -6); ctx.lineTo(4, 0); ctx.lineTo(0, 8); ctx.lineTo(-4, 0); ctx.fill();
      ctx.restore();
    }
    // glitch lines at final phase
    if (phase >= 2) {
      for (let i = 0; i < 8; i++) {
        const y = Math.sin(t * 2 + i * 3) * 120;
        ctx.fillStyle = `rgba(255,${200 + i * 5},${120 + i * 10},${0.25})`;
        ctx.fillRect(-150, y, 300, 1.5);
      }
    }
  }
};

// ── Weather layer for world atmosphere ─────────────────────────────
export class Weather {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.mode = 'stars';
    this.palette = '#ffd27a';
    this.parts = [];
    this.running = false;
    this.last = 0;
    this.resize();
    window.addEventListener('resize', () => this.resize());
  }

  resize() {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    this.canvas.width = Math.floor(innerWidth * dpr);
    this.canvas.height = Math.floor(innerHeight * dpr);
    this.canvas.style.width = innerWidth + 'px';
    this.canvas.style.height = innerHeight + 'px';
    this.dpr = dpr;
    this.w = innerWidth; this.h = innerHeight;
    this.spawnAll();
  }

  setMode(mode, color, amount = 44) {
    if (this.mode === mode) { this.palette = color; return; }
    this.mode = mode;
    this.palette = color || '#ffd27a';
    this.amount = amount;
    this.spawnAll();
  }

  spawnAll() {
    this.parts = [];
    const count = this.amount || 44;
    for (let i = 0; i < count; i++) {
      this.parts.push(this.makePart(true));
    }
  }

  makePart(init = false) {
    const w = this.w || innerWidth, h = this.h || innerHeight;
    const p = {
      x: Math.random() * w, y: init ? Math.random() * h : -20,
      vx: 0, vy: 0, size: 1 + Math.random() * 3, rot: Math.random() * 6.28,
      vr: (Math.random() - 0.5) * 0.05, alpha: 0.2 + Math.random() * 0.6,
      phase: Math.random() * 6.28
    };
    switch (this.mode) {
      case 'embers': p.vy = -(8 + Math.random() * 24); p.vx = (Math.random() - 0.5) * 12; p.size = 1 + Math.random() * 2.6; break;
      case 'snow': p.vy = 12 + Math.random() * 38; p.vx = (Math.random() - 0.5) * 20; p.size = 1 + Math.random() * 3.2; break;
      case 'circuits': p.vy = 22 + Math.random() * 50; p.size = 2 + Math.random() * 5; p.kind = 'line'; break;
      case 'leaves': p.vy = 12 + Math.random() * 28; p.vx = (Math.random() - 0.5) * 28; p.size = 3 + Math.random() * 4; break;
      case 'stars': p.kind = 'star'; p.vy = 2 + Math.random() * 6; p.vx = (Math.random() - 0.5) * 4; p.twinkle = Math.random() * 6.28; break;
      case 'shadows': p.vy = 10 + Math.random() * 20; p.vx = 6 + Math.random() * 14; p.kind = 'wisp'; p.size = 8 + Math.random() * 20; break;
      case 'shatter': p.vy = 4 + Math.random() * 12; p.vx = 2 + Math.random() * 8; p.kind = 'shard'; p.size = 3 + Math.random() * 8; break;
      default: p.vy = 10; p.vx = 4;
    }
    if (init) p.y = Math.random() * h;
    return p;
  }

  start() {
    if (this.running) return;
    this.running = true;
    this.last = performance.now();
    const loop = (now) => {
      if (!this.running) return;
      const dt = Math.min(50, now - this.last) / 1000;
      this.last = now;
      this.update(dt, now / 1000);
      this.draw(now / 1000);
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
  }

  stop() { this.running = false; }

  update(dt, t) {
    const w = this.w, h = this.h;
    for (let i = 0; i < this.parts.length; i++) {
      const p = this.parts[i];
      p.x += (p.vx + Math.sin(t + p.phase) * 8) * dt;
      p.y += p.vy * dt;
      p.rot += p.vr;
      if (this.mode === 'embers') p.y -= Math.sin(t * 2 + p.phase) * 12 * dt;
      if (p.y < -40 || p.y > h + 60 || p.x < -60 || p.x > w + 60) {
        if (this.mode === 'embers' || this.mode === 'stars') p.y = h + 30;
        else p.y = -30;
        p.x = Math.random() * w;
      }
    }
  }

  draw(t) {
    const ctx = this.ctx;
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    ctx.clearRect(0, 0, this.w, this.h);
    ctx.globalCompositeOperation = 'lighter';
    for (const p of this.parts) {
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      if (this.mode === 'embers') {
        ctx.shadowColor = this.palette; ctx.shadowBlur = 12;
        ctx.fillStyle = `rgba(255,${130 + Math.sin(t + p.phase) * 40},60,${p.alpha * 0.7})`;
        ctx.beginPath(); ctx.arc(0, 0, p.size, 0, Math.PI * 2); ctx.fill();
      } else if (this.mode === 'snow') {
        ctx.fillStyle = `rgba(235,250,255,${p.alpha * 0.7})`;
        ctx.beginPath(); ctx.arc(0, 0, p.size, 0, Math.PI * 2); ctx.fill();
      } else if (this.mode === 'circuits') {
        ctx.fillStyle = `rgba(38,240,208,${p.alpha * 0.5})`;
        ctx.shadowColor = '#26f0d0'; ctx.shadowBlur = 8;
        ctx.fillRect(-p.size / 2, -p.size * 3, 1.5, p.size * 6);
      } else if (this.mode === 'leaves') {
        ctx.fillStyle = `rgba(${150 + Math.sin(p.phase) * 40},${190 + Math.sin(p.phase + 1) * 40},80,${p.alpha * 0.65})`;
        ctx.beginPath(); ctx.ellipse(0, 0, p.size, p.size * 0.4, 0, 0, Math.PI * 2); ctx.fill();
      } else if (this.mode === 'stars') {
        const a = p.alpha * (0.5 + 0.5 * Math.sin(t * 1.4 + p.twinkle));
        ctx.fillStyle = `rgba(255,240,210,${a})`;
        ctx.shadowColor = this.palette; ctx.shadowBlur = 10;
        ctx.beginPath(); ctx.arc(0, 0, p.size * 0.7, 0, Math.PI * 2); ctx.fill();
      } else if (this.mode === 'shadows') {
        const g = ctx.createRadialGradient(0, 0, 0, 0, 0, p.size);
        g.addColorStop(0, `rgba(160,70,220,${p.alpha * 0.18})`);
        g.addColorStop(1, 'rgba(80,20,120,0)');
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, p.size, 0, Math.PI * 2); ctx.fill();
      } else if (this.mode === 'shatter') {
        ctx.strokeStyle = `rgba(255,240,200,${p.alpha * 0.5})`;
        ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(-p.size, 0); ctx.lineTo(0, -p.size * 0.6); ctx.lineTo(p.size, 0); ctx.lineTo(0, p.size * 0.6); ctx.closePath(); ctx.stroke();
      }
      ctx.restore();
    }
    ctx.globalCompositeOperation = 'source-over';
  }
}
