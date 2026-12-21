import { Game } from './game.js';
import { UI } from './ui.js';

const boot = document.getElementById('boot');

function fail(err) {
  console.error(err);
  if (boot) {
    boot.classList.add('error');
    boot.textContent = 'FAILED TO START: ' + (err && err.message ? err.message : String(err));
    boot.style.display = 'flex';
  }
}

try {
  const canvas = document.getElementById('game');
  const game = new Game(canvas);
  const ui = new UI(game);
  game.ui = ui;

  // Expose for debugging / automated smoke tests.
  window.__game = game;
  window.__ui = ui;

  window.addEventListener('resize', () => game.resize());
  window.addEventListener('orientationchange', () => setTimeout(() => game.resize(), 180));

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && game.state === 'playing') game.pause();
  });

  let last = performance.now();
  function frame(now) {
    let dt = (now - last) / 1000;
    last = now;
    if (!(dt > 0)) dt = 1 / 60;
    try {
      game.tick(dt);
    } catch (err) {
      console.error('tick error', err);
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);

  if (boot) boot.remove();
} catch (err) {
  fail(err);
}
