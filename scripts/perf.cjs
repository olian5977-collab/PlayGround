const { chromium } = require('/home/runner/.local/share/omgithub-playwright/node_modules/playwright');
(async () => {
  const browser = await chromium.launch({ executablePath: '/usr/bin/chromium', headless: true, args: ['--no-sandbox', '--disable-dev-shm-usage', '--autoplay-policy=no-user-gesture-required'] });
  for (const cfg of [
    { name: 'mobile-dpr2', viewport: { width: 390, height: 844 }, dpr: 2, mobile: true },
    { name: 'desktop-dpr1', viewport: { width: 1280, height: 800 }, dpr: 1, mobile: false },
  ]) {
    const ctx = await browser.newContext({ viewport: cfg.viewport, deviceScaleFactor: cfg.dpr, isMobile: cfg.mobile, hasTouch: cfg.mobile });
    const page = await ctx.newPage();
    await page.goto('http://localhost:3000/?debug', { waitUntil: 'networkidle' });
    await page.waitForTimeout(600);
    const menu = await page.evaluate(async () => {
      const fpsBefore = window.__neonDodge.fps;
      let frames = 0; const start = performance.now();
      await new Promise((res) => { function tick(t) { frames++; if (t - start < 1500) requestAnimationFrame(tick); else res(); } requestAnimationFrame(tick); });
      return { measuredFps: +(frames / ((performance.now() - start) / 1000)).toFixed(1), gameFps: +window.__neonDodge.fps.toFixed(1), before: +fpsBefore.toFixed(1) };
    });
    await page.click('#play-btn');
    // move away from first center block via keyboard + pointer to avoid dying
    const box = await page.locator('#game-canvas').boundingBox();
    await page.mouse.move(box.x + box.width * 0.2, box.y + box.height * 0.7);
    await page.mouse.down();
    await page.waitForTimeout(200);
    await page.mouse.move(box.x + box.width * 0.82, box.y + box.height * 0.72, { steps: 10 });
    await page.waitForTimeout(300);
    const play = await page.evaluate(async () => {
      let frames = 0; const start = performance.now();
      await new Promise((res) => { function tick(t) { frames++; if (t - start < 2000) requestAnimationFrame(tick); else res(); } requestAnimationFrame(tick); });
      return { measuredFps: +(frames / ((performance.now() - start) / 1000)).toFixed(1), gameFps: +window.__neonDodge.fps.toFixed(1), state: window.__neonDodge.state, particles: window.__neonDodge.particles, size: window.__neonDodge.size };
    });
    await page.mouse.up();
    console.log(cfg.name, JSON.stringify({ menu, play }));
    await ctx.close();
  }
  await browser.close();
})().catch((e) => { console.error(e); process.exit(1); });
