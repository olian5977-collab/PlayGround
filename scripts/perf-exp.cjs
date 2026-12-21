const { chromium } = require('/home/runner/.local/share/omgithub-playwright/node_modules/playwright');
(async () => {
  const browser = await chromium.launch({ executablePath: '/usr/bin/chromium', headless: true, args: ['--no-sandbox', '--disable-dev-shm-usage'] });
  async function test(name, opts, extraCss = '') {
    const ctx = await browser.newContext(opts);
    const page = await ctx.newPage();
    await page.goto('http://localhost:3000/?debug', { waitUntil: 'networkidle' });
    if (extraCss) await page.addStyleTag({ content: extraCss });
    await page.waitForTimeout(700);
    const result = await page.evaluate(async () => {
      let frames = 0; const start = performance.now();
      await new Promise((res) => { function tick(t) { frames++; if (t - start < 1500) requestAnimationFrame(tick); else res(); } requestAnimationFrame(tick); });
      return { fps: +(frames / ((performance.now() - start) / 1000)).toFixed(1), game: +window.__neonDodge.fps.toFixed(1), dpr: devicePixelRatio, vw: innerWidth };
    });
    console.log(name.padEnd(34), JSON.stringify(result));
    await ctx.close();
  }
  const base = { viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 };
  await test('1280 non-mobile', { ...base, isMobile: false, hasTouch: false });
  await test('1280 mobile', { ...base, isMobile: true, hasTouch: true });
  await test('390x844 non-mobile', { viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, isMobile: false, hasTouch: false });
  await test('1280 no ambient css', { ...base, isMobile: false, hasTouch: false }, '.ambient{display:none!important}');
  await test('1280 no blur/filter', { ...base, isMobile: false, hasTouch: false }, '.ambient__orb,.screen,.sound-btn,.play-hint,.emblem{filter:none!important;-webkit-backdrop-filter:none!important;backdrop-filter:none!important}');
  await test('1280 no canvas', { ...base, isMobile: false, hasTouch: false }, '#game-canvas{display:none!important}');
  await browser.close();
})().catch((e) => { console.error(e); process.exit(1); });
