const { chromium } = require('/home/runner/.local/share/omgithub-playwright/node_modules/playwright');
const fs = require('fs');

const outDir = '/home/runner/work/PlayGround/PlayGround/screenshots';
fs.mkdirSync(outDir, { recursive: true });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function chooseTarget(info, W) {
  const s = info.ship;
  const shipY = s.y;
  const clampX = (x) => Math.max(28, Math.min(W - 28, x));

  // If a gate row is approaching, line up with its opening early.
  const gates = info.obstacles.filter((o) => o.kind === 'gate' && (shipY - o.y) / o.vy > -0.15 && (shipY + 40 - o.y) / o.vy < 1.15);
  if (gates.length >= 2) {
    const left = gates.reduce((a, b) => (a.x < b.x ? a : b));
    const right = gates.reduce((a, b) => (a.x > b.x ? a : b));
    return clampX(((left.x + left.w / 2) + (right.x - right.w / 2)) / 2);
  }

  const candidates = [];
  for (let x = 28; x <= W - 28; x += 12) candidates.push(x);
  for (const o of info.orbs) candidates.push(clampX(o.x));
  let best = s.targetX;
  let bestScore = -Infinity;
  for (const x of candidates) {
    let risk = 0;
    for (const o of info.obstacles) {
      const vy = o.vy || 200;
      const t = (shipY - o.y) / vy;
      if (t < -0.3) continue;
      const px = o.x + (o.vx || 0) * Math.max(t, 0);
      let half;
      if (o.kind === 'gate') half = o.w / 2;
      else if (o.kind === 'shard') half = o.w * 0.5;
      else half = Math.max(o.w, o.h) * 0.52;
      const need = half + s.halfW + 11;
      const dist = Math.abs(x - px);
      if (t <= 1.3) {
        if (dist < need) risk += (t < 0.65 ? 12000 : 6000) * (1 - dist / need + 0.2);
        else if (dist < need + 28) risk += 220 * (1 - (dist - need) / 28);
      }
      if (o.y > shipY - 120) {
        const dx = Math.abs(x - o.x);
        if (dx < half + s.halfW * 0.9 + 16) risk += 9000;
      }
    }
    let orbBonus = 0;
    for (const o of info.orbs) {
      if (o.y < shipY + 12) {
        orbBonus = Math.max(orbBonus, 1500 - Math.abs(x - o.x) * 4 - Math.max(0, o.y) * 0.3);
      }
    }
    const score = -risk + orbBonus - Math.abs(x - s.targetX) * 0.6;
    if (score > bestScore) { bestScore = score; best = x; }
  }
  return best;
}

(async () => {
  const browser = await chromium.launch({
    executablePath: '/usr/bin/chromium',
    headless: true,
    args: ['--no-sandbox', '--disable-dev-shm-usage', '--autoplay-policy=no-user-gesture-required'],
  });
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    screen: { width: 390, height: 844 },
    deviceScaleFactor: 2,
    isMobile: true,
    hasTouch: true,
    colorScheme: 'dark',
  });
  const page = await context.newPage();
  const logs = [];
  page.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') logs.push(`[console:${m.type()}] ${m.text()}`); });
  page.on('pageerror', (e) => logs.push(`[pageerror] ${e.message}`));
  page.on('requestfailed', (r) => logs.push(`[requestfailed] ${r.url()} ${r.failure()?.errorText}`));

  const debug = () => page.evaluate(() => {
    const d = window.__neonDodge;
    return d ? {
      state: d.state, score: d.score, time: d.time, best: d.best, muted: d.muted, fps: d.fps,
      orbCount: d.orbCount, ship: d.ship, obstacles: d.obstacles, orbs: d.orbs, warning: d.warning, particles: d.particles, size: d.size,
    } : null;
  });

  await page.goto('http://localhost:3000/?debug', { waitUntil: 'networkidle' });
  await page.waitForTimeout(1000);
  const cdp = await context.newCDPSession(page);

  // ---- Start -> playing
  await page.tap('#play-btn');
  await page.waitForTimeout(120);
  console.log('after PLAY:', JSON.stringify(await page.evaluate(() => ({ state: document.querySelector('#game').dataset.state, startHidden: document.querySelector('#start-screen').hidden, startClass: document.querySelector('#start-screen').className, scoreText: document.querySelector('#score-value').textContent, hint: document.querySelector('#play-hint').className }))));
  await page.waitForTimeout(980);
  await page.screenshot({ path: `${outDir}/playing-mobile.jpg`, type: 'jpeg', quality: 82 });
  let d = await debug();
  console.log('t~1.1s:', JSON.stringify({ state: d.state, score: d.score, time: +d.time.toFixed(2), shipX: +d.ship.x.toFixed(1), obstacles: d.obstacles.length, fps: +d.fps.toFixed(1) }));

  // ---- Real touch hold on left side
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: 48, y: 690, id: 1 }] });
  await page.waitForTimeout(220);
  d = await debug();
  const holdLeft = { x: +d.ship.x.toFixed(1), targetX: +d.ship.targetX.toFixed(1) };
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: 330, y: 700, id: 1 }] });
  await page.waitForTimeout(240);
  d = await debug();
  const dragRight = { x: +d.ship.x.toFixed(1), targetX: +d.ship.targetX.toFixed(1) };
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await page.waitForTimeout(160);
  d = await debug();
  console.log('touch hold left:', JSON.stringify(holdLeft), 'drag right:', JSON.stringify(dragRight), 'settled:', +d.ship.x.toFixed(1), 'hint:', await page.evaluate(() => document.querySelector('#play-hint').className));

  // Move back toward left-center so the first center block misses, then grab a scenic play shot
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: 112, y: 700, id: 2 }] });
  await page.waitForTimeout(80);
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await page.waitForTimeout(650);
  await page.screenshot({ path: `${outDir}/playing-mobile-2.jpg`, type: 'jpeg', quality: 82 });
  d = await debug();
  console.log('scenic play shot:', JSON.stringify({ state: d.state, score: d.score, time: +d.time.toFixed(2), shipX: +d.ship.x.toFixed(1), obstacles: d.obstacles.map((o) => ({ k: o.kind, x: Math.round(o.x), y: Math.round(o.y) })), orbs: d.orbs.map((o) => ({ x: Math.round(o.x), y: Math.round(o.y) })) }));

  // ---- Autopilot: avoid hazards and collect the first orb
  const box = await page.locator('#game-canvas').boundingBox();
  const W = Math.round(box.width);
  let mouseDown = false;
  const started = Date.now();
  let collected = false;
  let screenshotTaken = false;
  let lastLog = 0;
  while (Date.now() - started < 15000) {
    d = await debug();
    if (!d || d.state !== 'playing') { console.log('autopilot: run ended early', JSON.stringify({ state: d && d.state, score: d && d.score, time: d && +d.time.toFixed(2) })); break; }
    if (d.orbCount > 0) {
      collected = true;
      if (!screenshotTaken) {
        await sleep(70);
        await page.screenshot({ path: `${outDir}/orb-collect-mobile.jpg`, type: 'jpeg', quality: 82 });
        console.log('orb collected:', JSON.stringify({ score: d.score, orbCount: d.orbCount, time: +d.time.toFixed(2), hud: await page.locator('#score-value').textContent() }));
        screenshotTaken = true;
      }
      break;
    }
    const target = chooseTarget(d, W);
    const px = box.x + target;
    const py = box.y + Math.min(box.height - 110, d.ship.y + 35);
    if (!mouseDown) { await page.mouse.move(px, py); await page.mouse.down(); mouseDown = true; }
    else await page.mouse.move(px, py, { steps: 2 });
    if (Date.now() - lastLog > 1500) {
      lastLog = Date.now();
      console.log('  ..autopilot', JSON.stringify({ t: +d.time.toFixed(1), score: d.score, shipX: +d.ship.x.toFixed(0), target: +target.toFixed(0), orbs: d.orbs.map((o) => ({ x: Math.round(o.x), y: Math.round(o.y) })), obs: d.obstacles.length }));
    }
    await sleep(36);
  }
  if (!collected) {
    console.log('autopilot did not collect an orb, continuing manually may be needed; state=', (await debug()).state);
  }

  // ---- Deliberately steer into the nearest hazard to trigger GAME OVER
  if ((await debug()).state === 'playing') {
    const crashStart = Date.now();
    while (Date.now() - crashStart < 9000) {
      d = await debug();
      if (d.state !== 'playing') break;
      const near = d.obstacles.filter((o) => o.y < d.ship.y + 20).sort((a, b) => b.y - a.y)[0];
      if (near) {
        let target = near.x;
        if (near.kind === 'gate') target = near.x; // slab centre
        else if (near.kind === 'shard') target = near.x + (near.vx || 0) * Math.max(0, (d.ship.y - near.y) / near.vy);
        const px = box.x + Math.max(30, Math.min(W - 30, target));
        if (!mouseDown) { await page.mouse.move(px, box.y + d.ship.y + 35); await page.mouse.down(); mouseDown = true; }
        else await page.mouse.move(px, box.y + d.ship.y + 35, { steps: 2 });
      }
      await sleep(30);
    }
  }
  if (mouseDown) { await page.mouse.up(); mouseDown = false; }
  await page.waitForTimeout(280);
  await page.screenshot({ path: `${outDir}/gameover-mobile.jpg`, type: 'jpeg', quality: 82 });
  const overInfo = await page.evaluate(() => {
    const q = (s) => document.querySelector(s);
    return {
      state: q('#game').dataset.state,
      overHidden: q('#over-screen').hidden,
      final: q('#final-score').textContent,
      best: q('#over-best').textContent,
      stats: q('#over-stats').textContent,
      newBestHidden: q('#new-best').hidden,
      storedBest: localStorage.getItem('neon-dodge-best'),
      retryRect: (() => { const b = q('#retry-btn').getBoundingClientRect(); return { x: Math.round(b.x), y: Math.round(b.y), w: Math.round(b.width), h: Math.round(b.height) }; })(),
      debug: window.__neonDodge ? { state: window.__neonDodge.state, score: window.__neonDodge.score, time: +window.__neonDodge.time.toFixed(2), best: window.__neonDodge.best, fps: +window.__neonDodge.fps.toFixed(1) } : null,
    };
  });
  console.log('GAME OVER:', JSON.stringify(overInfo));
  await page.screenshot({ path: `${outDir}/gameover-mobile.jpg`, type: 'jpeg', quality: 82 });

  // ---- Instant RETRY
  const clickAt = Date.now();
  await page.tap('#retry-btn');
  const retryInfo = await page.evaluate(() => ({ state: window.__neonDodge.state, score: window.__neonDodge.score, time: +window.__neonDodge.time.toFixed(3), overHidden: document.querySelector('#over-screen').hidden, scoreText: document.querySelector('#score-value').textContent, hint: document.querySelector('#play-hint').className }));
  console.log('RETRY after', Date.now() - clickAt, 'ms:', JSON.stringify(retryInfo));
  await page.waitForTimeout(420);
  await page.screenshot({ path: `${outDir}/retry-mobile.jpg`, type: 'jpeg', quality: 82 });

  // ---- Mute toggle while playing
  await page.tap('#sound-btn');
  let muteInfo = await page.evaluate(() => ({ label: document.querySelector('#sound-btn').getAttribute('aria-label'), pressed: document.querySelector('#sound-btn').getAttribute('aria-pressed'), cls: document.querySelector('#sound-btn').className, stored: localStorage.getItem('neon-dodge-muted'), muted: window.__neonDodge.muted }));
  console.log('muted:', JSON.stringify(muteInfo));
  await page.tap('#sound-btn');
  muteInfo = await page.evaluate(() => ({ label: document.querySelector('#sound-btn').getAttribute('aria-label'), pressed: document.querySelector('#sound-btn').getAttribute('aria-pressed'), cls: document.querySelector('#sound-btn').className, stored: localStorage.getItem('neon-dodge-muted'), muted: window.__neonDodge.muted }));
  console.log('unmuted:', JSON.stringify(muteInfo));

  // ---- Reload: best score persisted + start screen restored
  const expectedBest = overInfo.best;
  await page.reload({ waitUntil: 'networkidle' });
  await page.waitForTimeout(900);
  const reloadInfo = await page.evaluate(() => ({
    state: document.querySelector('#game').dataset.state,
    startBest: document.querySelector('#start-best').textContent,
    storedBest: localStorage.getItem('neon-dodge-best'),
    overHidden: document.querySelector('#over-screen').hidden,
    startHidden: document.querySelector('#start-screen').hidden,
    muted: document.querySelector('#sound-btn').className,
    debug: window.__neonDodge ? { state: window.__neonDodge.state, best: window.__neonDodge.best } : null,
  }));
  console.log('RELOAD (expected best ' + expectedBest + '):', JSON.stringify(reloadInfo));
  await page.screenshot({ path: `${outDir}/start-best-mobile.jpg`, type: 'jpeg', quality: 82 });

  console.log(logs.join('\n') || 'no console/page errors');
  await browser.close();
})().catch((err) => { console.error(err); process.exit(1); });
