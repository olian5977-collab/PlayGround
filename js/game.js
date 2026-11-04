// Farm Frenzy 2 — Sunny Acres. Boot, input, and shared plumbing.
import { AudioEngine } from './audio.js';
import { FarmRenderer } from './render.js';
import { mechanics } from './mechanics.js';
import { ui } from './ui.js';

const $ = (id) => document.getElementById(id);
const SAVE_KEY = 'farm-frenzy-2-sunny-acres-v1';
const clamp = (v, min, max) => Math.max(min, Math.min(max, v));

class FarmGame {
  constructor() {
    this.canvas = $('game');
    this.save = this.loadSave();
    this.audio = new AudioEngine();
    this.audio.muted = Boolean(this.save.muted);
    this.renderer = new FarmRenderer(this.canvas, this);
    this.state = null;
    this.level = null;
    this.screen = 'title';
    this.paused = false;
    this.modalOpen = false;
    this.modalContext = null;
    this.activeDrawer = null;
    this.animalSeq = 1;
    this.prevCoins = null;
    this.lastFrame = performance.now();
    this.pointer = null;
    this.uiTimer = 0;
    this.goalTimer = 0;
    this.initUI();
    this.bindInput();
    this.updateTitle();
    this.updateSoundUI();
    this.renderer.preview = true;
    document.body.dataset.screen = 'title';
    requestAnimationFrame((now) => this.loop(now));
    // Small debug hook for browser verification and curious tinkerers.
    window.__FF2__ = this;
  }

  loadSave() {
    const defaults = {
      unlocked: 1,
      lastLevel: null,
      stars: {},
      freeplay: false,
      muted: false,
    };
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (!raw) return defaults;
      const parsed = JSON.parse(raw);
      return {
        unlocked: clamp(Number(parsed.unlocked) || 1, 1, 4),
        lastLevel: parsed.lastLevel == null ? null : clamp(Number(parsed.lastLevel) || 0, 0, 4),
        stars: parsed.stars && typeof parsed.stars === 'object' ? parsed.stars : {},
        freeplay: Boolean(parsed.freeplay),
        muted: Boolean(parsed.muted),
      };
    } catch {
      return defaults;
    }
  }

  persistSave() {
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify(this.save));
    } catch {
      // Storage can be unavailable in private windows; the game still works.
    }
  }

  isGameplayPaused() {
    if (this.screen !== 'playing') return true;
    if (this.paused || this.modalOpen || this.activeDrawer) return true;
    return false;
  }

  bindInput() {
    const canvas = this.canvas;
    canvas.addEventListener('pointermove', (event) => {
      if (this.screen !== 'playing' || this.isGameplayPaused()) return;
      const point = this.pointFromEvent(event);
      const hit = this.renderer.setPointer(point.x, point.y);
      canvas.style.cursor = hit ? 'pointer' : 'default';
    });
    canvas.addEventListener('pointerleave', () => {
      this.renderer.setPointer(null);
      canvas.style.cursor = 'default';
    });
    canvas.addEventListener('pointerdown', (event) => {
      if (this.screen !== 'playing' || this.isGameplayPaused()) return;
      event.preventDefault();
      const point = this.pointFromEvent(event);
      const hit = this.renderer.setPointer(point.x, point.y);
      if (hit) this.handleHit(hit);
    });
    canvas.addEventListener('contextmenu', (event) => event.preventDefault());

    document.addEventListener('keydown', (event) => this.onKeyDown(event));
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        this.audio.suspend();
      } else {
        this.audio.resume();
        this.lastFrame = performance.now();
      }
    });
  }

  pointFromEvent(event) {
    const rect = this.canvas.getBoundingClientRect();
    return { x: event.clientX - rect.left, y: event.clientY - rect.top };
  }

  handleHit(hit) {
    switch (hit.kind) {
      case 'well':
        this.pumpWell();
        break;
      case 'patch':
        this.usePatch(hit.index);
        break;
      case 'animal':
        this.collectAnimal(hit.id);
        break;
      case 'workshop':
        if (this.state.workshop.done) this.collectWorkshop();
        else this.openDrawer('kitchen-panel');
        break;
      case 'market':
        this.openDrawer('market-panel');
        break;
      case 'bear':
        this.tapBear(hit.id);
        break;
      default:
        break;
    }
  }

  onKeyDown(event) {
    if (event.repeat) return;
    const key = event.key.toLowerCase();
    if (key === 'escape') {
      if (this.modalOpen) {
        if (this.modalContext === 'pause') {
          this.paused = false;
          this.closeModal();
        } else if (this.modalContext !== 'complete' && this.modalContext !== 'failed') {
          this.closeModal();
        }
      } else if (this.activeDrawer) {
        this.closeDrawer();
      } else if (this.screen === 'playing') {
        this.showPause();
      }
      return;
    }
    if (this.screen !== 'playing') return;
    if (this.modalOpen) return;
    if (key === ' ' || key === 'p') {
      event.preventDefault();
      if (this.activeDrawer) this.closeDrawer();
      if (this.paused) {
        this.paused = false;
        this.closeModal();
        if (!this.save.muted) this.audio.startMusic();
      } else {
        this.showPause();
      }
      return;
    }
    if (this.activeDrawer && key !== 'm' && key !== 's' && key !== 'k') return;
    if (key === 'm') {
      event.preventDefault();
      this.openDrawer('market-panel');
    } else if (key === 's') {
      event.preventDefault();
      this.openDrawer('shop-panel');
    } else if (key === 'k') {
      event.preventDefault();
      if (this.state?.workshop.done) this.collectWorkshop();
      else this.openDrawer('kitchen-panel');
    } else if (key === 'h') {
      event.preventDefault();
      this.showHelp('game');
    }
  }

  loop(now) {
    const dt = clamp((now - this.lastFrame) / 1000, 0, 0.055);
    this.lastFrame = now;
    this.update(dt);
    this.renderer.render(now);
    requestAnimationFrame((next) => this.loop(next));
  }
}

Object.assign(FarmGame.prototype, mechanics);
Object.assign(FarmGame.prototype, ui);

const game = new FarmGame();
window.farmFrenzy2 = game;

// Keep the page from scrolling or zooming when someone tries to pan the farm.
window.addEventListener('touchmove', (event) => {
  if (event.target.closest('#game')) event.preventDefault();
}, { passive: false });

export default game;
