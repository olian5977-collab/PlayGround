import { IS_TOUCH } from './config.js';

const $ = (id) => document.getElementById(id);

export class UI {
  constructor() {
    this.el = {
      hud: $('hud'),
      start: $('start-screen'),
      pause: $('pause-screen'),
      gameover: $('gameover-screen'),
      boot: $('boot-screen'),
      healthBlock: $('health-block'),
      healthNum: $('health-num'),
      healthFill: $('health-fill'),
      healthState: $('health-state'),
      points: $('points'),
      waveNumber: $('wave-number'),
      waveStatus: $('wave-status'),
      zombiesLeft: $('zombies-left'),
      weaponClass: $('weapon-class'),
      weaponName: $('weapon-name'),
      ammoMag: $('ammo-mag'),
      ammoReserve: $('ammo-reserve'),
      ammoBlock: $('ammo-block'),
      reloadLabel: $('reload-label'),
      reloadFill: $('reload-fill'),
      buy: $('btn-buy'),
      buyLabel: $('buy-label'),
      buyPrice: $('buy-price'),
      buyHint: $('buy-hint'),
      banner: $('wave-banner'),
      bannerKicker: $('banner-kicker'),
      bannerTitle: $('banner-title'),
      bannerSub: $('banner-sub'),
      killfeed: $('killfeed'),
      crosshair: $('crosshair'),
      hitmarker: $('hitmarker'),
      damage: $('damage-flash'),
      controller: $('controller-indicator'),
      controllerName: $('controller-name'),
      pauseWave: $('pause-wave'),
      pausePoints: $('pause-points'),
      pauseKills: $('pause-kills'),
      finalWave: $('final-wave'),
      finalKills: $('final-kills'),
      finalHeadshots: $('final-headshots'),
      finalPoints: $('final-points'),
      finalAccuracy: $('final-accuracy'),
    };
    this.last = {};
    this.bannerTimer = null;
    this.hitTimer = null;
    this.damageTimer = null;
    this.feedTimers = new Set();
    if (IS_TOUCH) document.body.classList.add('touch');
  }

  boot() {
    this.el.boot.classList.remove('gone');
  }

  ready() {
    this.el.boot.classList.add('gone');
    setTimeout(() => this.el.boot.classList.add('hidden'), 600);
  }

  showHUD() {
    this.el.hud.classList.remove('hidden');
  }

  hideHUD() {
    this.el.hud.classList.add('hidden');
  }

  showStart() {
    this.el.start.classList.remove('hidden');
    this.hideHUD();
  }

  hideStart() {
    this.el.start.classList.add('hidden');
    this.showHUD();
  }

  showPause(stats) {
    this.el.pauseWave.textContent = stats.wave;
    this.el.pausePoints.textContent = stats.points;
    this.el.pauseKills.textContent = stats.kills;
    this.el.pause.classList.remove('hidden');
  }

  hidePause() {
    this.el.pause.classList.add('hidden');
  }

  showGameOver(stats) {
    this.el.finalWave.textContent = stats.wave;
    this.el.finalKills.textContent = stats.kills;
    this.el.finalHeadshots.textContent = stats.headshots;
    this.el.finalPoints.textContent = stats.points;
    const acc = stats.shots > 0 ? Math.round((stats.hits / stats.shots) * 100) : 0;
    this.el.finalAccuracy.textContent = `${acc}%`;
    this.el.gameover.classList.remove('hidden');
  }

  hideGameOver() {
    this.el.gameover.classList.add('hidden');
  }

  update(state) {
    const e = this.el;
    const health = Math.ceil(state.health);
    if (this.last.health !== health) {
      this.last.health = health;
      e.healthNum.textContent = health;
      e.healthFill.style.width = `${Math.max(0, Math.min(100, state.health))}%`;
      e.healthBlock.classList.toggle('low', state.health <= 35);
      e.healthState.textContent =
        state.health <= 0 ? 'DOWN' : state.health <= 35 ? 'CRITICAL' : state.health <= 70 ? 'WOUNDED' : 'STABLE';
    }
    if (this.last.points !== state.points) {
      this.last.points = state.points;
      e.points.textContent = state.points.toLocaleString('en-US');
    }
    if (this.last.wave !== state.wave) {
      this.last.wave = state.wave;
      e.waveNumber.textContent = state.wave;
    }
    if (this.last.waveStatus !== state.waveStatus) {
      this.last.waveStatus = state.waveStatus;
      e.waveStatus.textContent = state.waveStatus;
    }
    if (this.last.zombies !== state.zombies) {
      this.last.zombies = state.zombies;
      e.zombiesLeft.textContent = `${state.zombies} HOSTILE${state.zombies === 1 ? '' : 'S'}`;
    }
    if (this.last.weapon !== state.weapon) {
      this.last.weapon = state.weapon;
      e.weaponName.textContent = state.weapon;
      e.weaponClass.textContent = state.weaponClass;
    }
    if (this.last.ammo !== state.ammo || this.last.reserve !== state.reserve) {
      this.last.ammo = state.ammo;
      this.last.reserve = state.reserve;
      e.ammoMag.textContent = state.ammo;
      e.ammoReserve.textContent = state.reserve;
      e.ammoMag.style.color = state.ammo === 0 ? 'var(--red)' : '';
    }
    if (this.last.reloading !== state.reloading) {
      this.last.reloading = state.reloading;
      e.ammoBlock.classList.toggle('reloading', state.reloading);
      e.reloadLabel.textContent = state.reloading ? 'RELOADING' : 'READY';
    }
    e.reloadFill.style.width = state.reloading ? `${Math.round(state.reloadProgress * 100)}%` : '0%';

    const spread = state.spread ?? 10;
    if (Math.abs((this.last.spread || 0) - spread) > 0.4) {
      this.last.spread = spread;
      e.crosshair.style.setProperty('--gap', `${spread.toFixed(1)}px`);
    }
  }

  setBuyPrompt(prompt) {
    const e = this.el;
    if (!prompt) {
      e.buy.classList.add('hidden');
      return;
    }
    e.buy.classList.remove('hidden');
    e.buy.classList.toggle('deny', !prompt.affordable);
    if (this.last.buyLabel !== prompt.label) {
      this.last.buyLabel = prompt.label;
      e.buyLabel.textContent = prompt.label;
    }
    if (this.last.buyPrice !== prompt.price) {
      this.last.buyPrice = prompt.price;
      e.buyPrice.textContent = prompt.price === 0 ? 'FREE' : prompt.price.toLocaleString('en-US');
    }
    const hint = prompt.hint || (prompt.affordable
      ? (IS_TOUCH ? 'TAP TO BUY' : 'PRESS E')
      : 'NOT ENOUGH POINTS');
    if (this.last.buyHint !== hint) {
      this.last.buyHint = hint;
      e.buyHint.textContent = hint;
    }
  }

  hit(headshot) {
    this.el.hitmarker.classList.toggle('headshot', !!headshot);
    this.el.hitmarker.classList.add('show');
    clearTimeout(this.hitTimer);
    this.hitTimer = setTimeout(() => this.el.hitmarker.classList.remove('show'), 90);
  }

  damage() {
    const d = this.el.damage;
    d.style.transition = 'none';
    d.style.opacity = '0.9';
    clearTimeout(this.damageTimer);
    this.damageTimer = setTimeout(() => {
      d.style.transition = 'opacity 0.35s ease-out';
      d.style.opacity = '0';
    }, 50);
  }

  banner(kicker, title, sub, danger = false, duration = 2600) {
    const b = this.el.banner;
    this.el.bannerKicker.textContent = kicker;
    this.el.bannerTitle.textContent = title;
    this.el.bannerSub.textContent = sub;
    b.classList.toggle('danger', danger);
    b.classList.remove('hidden');
    b.style.animation = 'none';
    void b.offsetWidth;
    b.style.animation = '';
    clearTimeout(this.bannerTimer);
    this.bannerTimer = setTimeout(() => b.classList.add('hidden'), duration);
  }

  feed(text, headshot = false) {
    const div = document.createElement('div');
    div.className = `feed-item${headshot ? ' head' : ''}`;
    div.innerHTML = text;
    this.el.killfeed.appendChild(div);
    while (this.el.killfeed.children.length > 4) {
      this.el.killfeed.removeChild(this.el.killfeed.firstChild);
    }
    const t = setTimeout(() => {
      div.style.opacity = '0';
      div.style.transition = 'opacity 0.3s';
      setTimeout(() => div.remove(), 320);
      this.feedTimers.delete(t);
    }, 2800);
    this.feedTimers.add(t);
  }

  setController(name) {
    if (name) {
      this.el.controller.classList.remove('hidden');
      this.el.controllerName.textContent = name.replace(/\(.*?\)/g, '').trim().slice(0, 34) || 'CONTROLLER';
    } else {
      this.el.controller.classList.add('hidden');
    }
  }

  clearFeed() {
    this.el.killfeed.innerHTML = '';
  }
}
