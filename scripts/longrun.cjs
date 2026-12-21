const { chromium } = require('/home/runner/.local/share/omgithub-playwright/node_modules/playwright');

const outDir = '/home/runner/work/PlayGround/PlayGround/screenshots';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function chooseTarget(info, W) {
  const s = info.ship;
  const shipY = s.y;
  const clampX = (x) => Math.max(28, Math.min(W - 28, x));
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
      if (o.y < shipY + 12) orbBonus = Math.max(orbBonus, 1500 - Math.abs(x - o.x) * 4 - Math.max(0, o.y) * 0.3);
    }
    const score = -risk + orbBonus - Math.abs(x - s.targetX) * 0.6;
    if (score > bestScore) { bestScore = score; best = x; }
  }
  return best;
}

(async () => {
  const browser = await chromium.launch({ executablePath: '/usr/bin/chromium', headless: true, args: ['--no-sandbox', '--disable-dev-shm-usage', '--autoplay-policy=no-user-gesture-required'] });
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, colorScheme: 'dark' });
  const page = await context.newPage();
  const logs = [];
  page.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') logs.push(`[console:${m.type()}] ${m.text()}`); });
  page.on('pageerror', (e) => logs.push(`[pageerror] ${e.message}`));
  await page.goto('http://localhost:3000/?debug', { waitUntil: 'networkidle' });
  await page.evaluate(() => localStorage.removeItem('neon-dodge-best'));
  await page.reload({ waitUntil: 'networkidle' });
  await page.waitForTimeout(500);
  await page.tap('#play-btn');
  await page.waitForTimeout(120);
  const box = await page.locator('#game-canvas').boundingBox();
  const W = Math.round(box.width);
  const debug = () => page.evaluate(() => {
    const d = window.__neonDodge;
    return { state: d.state, score: d.score, time: d.time, orbCount: d.orbCount, ship: d.ship, obstacles: d.obstacles, orbs: d.orbs, warning: d.warning, fps: d.fps, particles: d.particles };
  });

  let mouseDown = false;
  let shotWarn = false;
  let shotShard = false;
  let shotGate = false;
  let sawShard = false;
  let sawGate = false;
  let lastLog = 0;
  const started = Date.now();
  while (Date.now() - started < 36000) {
    const d = await debug();
    if (d.state !== 'playing') { console.log('run ended at', d.time.toFixed(2), 'score', d.score, 'orbs', d.orbCount); break; }
    if (d.warning && !shotWarn) {
      const target = chooseTarget(d, W);
      await page.mouse.move(box.x + target, box.y + d.ship.y + 35, { steps: 2 });
      await sleep(120);
      await page.screenshot({ path: `${outDir}/shard-warning-mobile.jpg`, type: 'jpeg', quality: 82 });
      shotWarn = true;
      console.log('warning shot at t=', d.time.toFixed(2), 'warning.x=', d.warning.x.toFixed(0), 'warn.t=', d.warning.t.toFixed(2));
    }
    const shardsOn = d.obstacles.filter((o) => o.kind === 'shard' && o.y > 160 && o.y < d.ship.y - 250);
    if (shardsOn.length && !shotShard) {
      await page.screenshot({ path: `${outDir}/shard-live-mobile.jpg`, type: 'jpeg', quality: 82 });
      shotShard = true;
      sawShard = true;
      console.log('shard shot at t=', d.time.toFixed(2), JSON.stringify(shardsOn.map((o) => ({ x: Math.round(o.x), y: Math.round(o.y), vx: Math.round(o.vx), vy: Math.round(o.vy) }))));
    }
    const gatesOn = d.obstacles.filter((o) => o.kind === 'gate' && o.y > 180 && o.y < d.ship.y - 170);
    if (gatesOn.length >= 2 && !shotGate) {
      const target = chooseTarget(d, W);
      await page.mouse.move(box.x + target, box.y + d.ship.y + 35, { steps: 2 });
      await sleep(60);
      await page.screenshot({ path: `${outDir}/gate-mobile.jpg`, type: 'jpeg', quality: 82 });
      shotGate = true;
      sawGate = true;
      console.log('gate shot at t=', d.time.toFixed(2), JSON.stringify(gatesOn.map((o) => ({ x: Math.round(o.x), y: Math.round(o.y), w: Math.round(o.w), h: Math.round(o.h) }))));
    }
    if (d.obstacles.some((o) => o.kind === 'shard')) sawShard = true;
    if (d.obstacles.some((o) => o.kind === 'gate')) sawGate = true;
    const target = chooseTarget(d, W);
    const px = box.x + target;
    const py = box.y + Math.min(box.height - 100, d.ship.y + 36);
    if (!mouseDown) { await page.mouse.move(px, py); await page.mouse.down(); mouseDown = true; }
    else await page.mouse.move(px, py, { steps: 2 });
    if (Date.now() - lastLog > 4000) {
      lastLog = Date.now();
      console.log(' t', d.time.toFixed(1), 'score', d.score, 'orbs', d.orbCount, 'fps', d.fps.toFixed(1), 'obs', d.obstacles.map((o) => o.kind[0]).join(''), 'parts', d.particles);
    }
    await sleep(32);
  }
  const final = await debug();
  console.log('FINAL', JSON.stringify({ state: final.state, score: final.score, time: +final.time.toFixed(1), orbs: final.orbCount, sawShard, sawGate, fps: +final.fps.toFixed(1) }));
  if (mouseDown) await page.mouse.up();
  if (shotWarn || shotShard || shotGate) {
    await page.waitForTimeout(350);
    await page.screenshot({ path: `${outDir}/longrun-end-mobile.jpg`, type: 'jpeg', quality: 82 });
  }
  console.log(logs.join('\n') || 'no console/page errors');
  await browser.close();
})().catch((e) => { console.error(e); process.exit(1); });
