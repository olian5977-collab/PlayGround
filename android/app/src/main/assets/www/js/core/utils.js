/* Happy Farm: Ultimate Farmer — shared utilities */
(function () {
  'use strict';
  const HF = (window.HF = window.HF || {});

  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const round5 = (n) => Math.round(n / 5) * 5;
  const rand = (a = 1, b) => (b === undefined ? Math.random() * a : a + Math.random() * (b - a));
  const randInt = (a, b) => Math.floor(a + Math.random() * (b - a + 1));
  const choice = (arr) => arr[Math.floor(Math.random() * arr.length)];
  const dist = (x1, y1, x2, y2) => Math.hypot(x2 - x1, y2 - y1);
  const dist2 = (x1, y1, x2, y2) => (x2 - x1) * (x2 - x1) + (y2 - y1) * (y2 - y1);

  function formatTime(sec) {
    sec = Math.max(0, Math.ceil(sec));
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  }
  function fmt(n) {
    n = Math.round(Number(n) || 0);
    return n.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  }
  const fmt1 = (n) => (Math.round(n * 10) / 10).toFixed(1);
  const easeOutCubic = (t) => 1 - Math.pow(1 - Math.max(0, Math.min(1, t)), 3);
  const easeOutBack = (t) => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); };

  let _uid = 0;
  function nextId(prefix) {
    _uid = (_uid + 1) % 100000;
    return `${prefix || 'e'}${Date.now().toString(36).slice(-5)}${_uid.toString(36)}`;
  }

  function deepClone(obj) {
    if (typeof structuredClone === 'function') {
      try { return structuredClone(obj); } catch (e) { /* fall through */ }
    }
    return JSON.parse(JSON.stringify(obj));
  }

  function hash(n) {
    // Deterministic pseudo-random 0..1 for decoration placement.
    let x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
    return x - Math.floor(x);
  }

  /** Prevent accidental double taps from firing an action twice. */
  const _tapLocks = new Map();
  function guardTap(key, ms = 300) {
    const now = performance.now();
    const last = _tapLocks.get(key) || 0;
    if (now - last < ms) return false;
    _tapLocks.set(key, now);
    return true;
  }
  function resetTaps() { _tapLocks.clear(); }

  function haptic(ms = 12) {
    try {
      const s = HF.App && HF.App.profile && HF.App.profile.settings;
      if (s && s.haptics === false) return;
      if (navigator.vibrate) navigator.vibrate(ms);
    } catch (e) { /* optional */ }
  }

  function escapeHtml(str) {
    return String(str).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }

  function qs(sel, root) { return (root || document).querySelector(sel); }
  function qsa(sel, root) { return Array.from((root || document).querySelectorAll(sel)); }

  function isInteractive(el) {
    return !!(el && el.closest && el.closest('button, a, input, select, textarea, label, [data-nocanvas]'));
  }

  function prefersReducedMotion() {
    try { return window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; }
  }

  function shuffle(arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  function softClampNumber(v, fallback, lo, hi) {
    v = Number(v);
    if (!Number.isFinite(v)) return fallback;
    if (lo !== undefined) v = Math.max(lo, v);
    if (hi !== undefined) v = Math.min(hi, v);
    return v;
  }

  HF.Utils = {
    clamp, lerp, round5, rand, randInt, choice, dist, dist2, formatTime, fmt, fmt1, easeOutCubic, easeOutBack,
    nextId, deepClone, hash, guardTap, resetTaps, haptic, escapeHtml, qs, qsa,
    isInteractive, prefersReducedMotion, shuffle, softClampNumber,
  };

  HF.Bus = {
    _m: new Map(),
    on(evt, fn) { (this._m.get(evt) || this._m.set(evt, []).get(evt)).push(fn); return fn; },
    off(evt, fn) { const a = this._m.get(evt); if (a) { const i = a.indexOf(fn); if (i >= 0) a.splice(i, 1); } },
    emit(evt, data) { const a = this._m.get(evt); if (a) a.slice().forEach((fn) => { try { fn(data); } catch (e) { console.error(e); } }); },
  };
})();
