// CHAOSSCAPES bootstrap: weather, UI shell and the match-3 game controller.
import { Weather } from './art.js';
import { state } from './state.js';
import { UI } from './ui-core.js';
import { Game } from './game.js';
import { LEVELS, WORLDS } from './data.js';

const weatherCanvas = document.getElementById('weather-canvas');
const boardCanvas = document.getElementById('board-canvas');

const weather = new Weather(weatherCanvas);
const ui = new UI(weather);
const game = new Game(boardCanvas, ui);
ui.setGame(game);
weather.start();

// The first frame of campaign data should already be visible before any input.
ui.refreshHome();
ui.updateWallet();

// Debug / test surface. Harmless to leave in the shipped build: it exposes no secrets,
// only the same actions the player can trigger through the UI.
window.__CHAOS = {
  state,
  ui,
  game,
  levels: LEVELS,
  worlds: WORLDS,
  get snapshot() { return game.snapshot?.(); },
  get board() { return game.board; },
  start: (levelId, opts = {}) => game.startLevel(Number(levelId), opts),
  stop: () => game.stop(),
  win: () => game.debugWin(),
  lose: () => game.loseLevel(),
  damage: (n) => game.debugDamageBoss(Number(n) || 100),
  setMoves: (n) => game.debugSetMoves(Number(n) || 0),
  unlockAll: () => game.unlockAllForDebug(),
  arm: (power) => game.armPower(power),
  power: (power, r = 3, c = 3) => game.firePower(power, Number(r), Number(c)),
  pause: () => game.pause(),
  resume: () => game.resume(),
  brief: (levelId) => ui.showBriefing(Number(levelId)),
  map: (worldId) => ui.openMap(worldId),
  sanctuary: () => ui.openSanctuary(),
  save: () => state.save(),
  resetSave: () => {
    state.reset();
    ui.goHome();
  }
};

console.info('%cCHAOSSCAPES%c — the last reality is online.',
  'color:#ffd27a;font-weight:700;letter-spacing:.1em',
  'color:#b9ae9c');
