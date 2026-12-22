/* Happy Farm: Ultimate Farmer — shared canvas drawing helpers */
(function () {
  'use strict';
  const HF = (window.HF = window.HF || {});
  const Art = (HF.Art = HF.Art || {});
  const EMOJI_FONT = '"Noto Color Emoji","Apple Color Emoji","Segoe UI Emoji","Twemoji Mozilla",sans-serif';
  const UI_FONT = '"Fredoka","Nunito","Trebuchet MS",sans-serif';

  function makeCanvas(w, h) {
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    return c;
  }

  function rr(ctx, x, y, w, h, r) {
    const rad = Math.min(r === undefined ? 10 : r, Math.abs(w) / 2, Math.abs(h) / 2);
    ctx.beginPath();
    ctx.moveTo(x + rad, y);
    ctx.arcTo(x + w, y, x + w, y + h, rad);
    ctx.arcTo(x + w, y + h, x, y + h, rad);
    ctx.arcTo(x, y + h, x, y, rad);
    ctx.arcTo(x, y, x + w, y, rad);
    ctx.closePath();
  }

  function ell(ctx, x, y, rx, ry, rot) {
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, rot || 0, 0, Math.PI * 2);
  }

  function circ(ctx, x, y, r) {
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
  }

  function fillEll(ctx, x, y, rx, ry, color, rot) {
    ell(ctx, x, y, rx, ry, rot);
    ctx.fillStyle = color;
    ctx.fill();
  }

  function fillCirc(ctx, x, y, r, color) {
    circ(ctx, x, y, r);
    ctx.fillStyle = color;
    ctx.fill();
  }

  function fillRR(ctx, x, y, w, h, r, color) {
    rr(ctx, x, y, w, h, r);
    ctx.fillStyle = color;
    ctx.fill();
  }

  function strokeRR(ctx, x, y, w, h, r, color, width) {
    rr(ctx, x, y, w, h, r);
    ctx.strokeStyle = color;
    ctx.lineWidth = width || 2;
    ctx.stroke();
  }

  function line(ctx, x1, y1, x2, y2, color, width, cap) {
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.strokeStyle = color;
    ctx.lineWidth = width || 2;
    ctx.lineCap = cap || 'round';
    ctx.stroke();
  }

  function emoji(ctx, ch, x, y, size) {
    ctx.save();
    ctx.font = `${Math.round(size)}px ${EMOJI_FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(ch, x, y + size * 0.04);
    ctx.restore();
  }

  function text(ctx, str, x, y, opts) {
    opts = opts || {};
    ctx.save();
    ctx.font = `${opts.weight || 700} ${opts.size || 16}px ${opts.font || UI_FONT}`;
    ctx.textAlign = opts.align || 'center';
    ctx.textBaseline = opts.baseline || 'middle';
    if (opts.stroke) {
      ctx.lineJoin = 'round';
      ctx.strokeStyle = opts.stroke;
      ctx.lineWidth = opts.strokeWidth || 4;
      ctx.strokeText(str, x, y);
    }
    ctx.fillStyle = opts.color || '#3b2a1a';
    ctx.fillText(str, x, y);
    ctx.restore();
  }

  function shadow(ctx, x, y, rx, ry, alpha) {
    ctx.save();
    ctx.globalAlpha = alpha === undefined ? 0.18 : alpha;
    ctx.fillStyle = '#173d20';
    ell(ctx, x, y, rx, ry);
    ctx.fill();
    ctx.restore();
  }

  /** Rounded speech bubble centered above (x,y) with a little tail. */
  function bubble(ctx, x, y, w, h, opts) {
    opts = opts || {};
    ctx.save();
    ctx.globalAlpha = opts.alpha === undefined ? 1 : opts.alpha;
    ctx.shadowColor = 'rgba(30,40,10,.25)';
    ctx.shadowBlur = 8;
    ctx.shadowOffsetY = 3;
    fillRR(ctx, x - w / 2, y - h, w, h, opts.radius || 12, opts.bg || 'rgba(255,252,238,.96)');
    ctx.shadowColor = 'transparent';
    // Tail
    ctx.beginPath();
    ctx.moveTo(x - 7, y - 1);
    ctx.lineTo(x, y + 8);
    ctx.lineTo(x + 7, y - 1);
    ctx.closePath();
    ctx.fillStyle = opts.bg || 'rgba(255,252,238,.96)';
    ctx.fill();
    strokeRR(ctx, x - w / 2, y - h, w, h, opts.radius || 12, opts.border || '#6b4a2a', opts.borderWidth || 2.5);
    ctx.restore();
  }

  /** Glossy round icon orb used for products, recipe icons, UI canvas visuals. */
  function productOrb(ctx, productId, x, y, r, opts) {
    opts = opts || {};
    const p = HF.Catalog.PRODUCTS[productId];
    if (!p) return;
    ctx.save();
    if (!opts.noShadow) shadow(ctx, x, y + r * 0.9, r * 0.85, r * 0.32, 0.2);
    const g = ctx.createRadialGradient(x - r * 0.3, y - r * 0.4, r * 0.15, x, y, r);
    g.addColorStop(0, '#ffffff');
    g.addColorStop(0.55, '#fff7df');
    g.addColorStop(1, '#f2dfb6');
    circ(ctx, x, y, r);
    ctx.fillStyle = g; ctx.fill();
    ctx.lineWidth = Math.max(2, r * 0.11); ctx.strokeStyle = opts.ring || '#ffffff'; ctx.stroke();
    // colored inner ring
    circ(ctx, x, y, r * 0.86);
    ctx.lineWidth = Math.max(1.5, r * 0.07); ctx.strokeStyle = p.color; ctx.globalAlpha = 0.85; ctx.stroke(); ctx.globalAlpha = 1;
    emoji(ctx, p.icon, x, y + r * 0.02, r * 1.22);
    if (opts.badge) {
      fillCirc(ctx, x + r * 0.72, y + r * 0.72, r * 0.44, '#3b2a1a');
      text(ctx, String(opts.badge), x + r * 0.72, y + r * 0.74, { size: r * 0.58, color: '#fff' });
    }
    ctx.restore();
  }

  function easeOutCubic(t) { return 1 - Math.pow(1 - t, 3); }
  function easeOutBack(t) { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); }

  Object.assign(Art, {
    EMOJI_FONT, UI_FONT, makeCanvas, rr, ell, circ, fillEll, fillCirc, fillRR, strokeRR, line, emoji, text, shadow, bubble,
    productOrb, easeOutCubic, easeOutBack, fillCircle: fillCirc,
  });
})();
