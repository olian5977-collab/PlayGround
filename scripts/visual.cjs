const { chromium } = require('/home/runner/.local/share/omgithub-playwright/node_modules/playwright');
const fs = require('fs');

(async () => {
  const browser = await chromium.launch({
    executablePath: '/usr/bin/chromium',
    headless: true,
    args: ['--no-sandbox', '--disable-dev-shm-usage', '--autoplay-policy=no-user-gesture-required'],
  });
  const outDir = '/home/runner/work/PlayGround/PlayGround/screenshots';
  fs.mkdirSync(outDir, { recursive: true });
  const logs = [];

  async function makePage(viewport, mobile) {
    const context = await browser.newContext({
      viewport,
      screen: viewport,
      deviceScaleFactor: mobile ? 2 : 1,
      isMobile: mobile,
      hasTouch: mobile,
      colorScheme: 'dark',
    });
    const page = await context.newPage();
    page.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') logs.push(`[${viewport.width}x${viewport.height} console:${m.type()}] ${m.text()}`); });
    page.on('pageerror', (e) => logs.push(`[${viewport.width}x${viewport.height} pageerror] ${e.message}`));
    return { context, page };
  }

  // Desktop start
  {
    const { context, page } = await makePage({ width: 1280, height: 800 }, false);
    await page.goto('http://localhost:3000/?debug', { waitUntil: 'networkidle' });
    await page.waitForTimeout(1500);
    await page.screenshot({ path: `${outDir}/start-desktop.jpg`, type: 'jpeg', quality: 80 });
    await context.close();
  }

  // Desktop playing mid-run
  {
    const { context, page } = await makePage({ width: 1280, height: 800 }, false);
    await page.goto('http://localhost:3000/?debug', { waitUntil: 'networkidle' });
    await page.waitForTimeout(400);
    await page.click('#play-btn');
    await page.waitForTimeout(2500);
    // Steer away from the center lane
    await page.mouse.move(345, 660);
    await page.mouse.down();
    await page.waitForTimeout(900);
    await page.screenshot({ path: `${outDir}/playing-desktop.jpg`, type: 'jpeg', quality: 80 });
    const info = await page.evaluate(() => ({
      state: window.__neonDodge.state,
      score: window.__neonDodge.score,
      time: +window.__neonDodge.time.toFixed(2),
      fps: +window.__neonDodge.fps.toFixed(1),
      ship: window.__neonDodge.ship,
      obstacles: window.__neonDodge.obstacles,
      orbs: window.__neonDodge.orbs,
      size: window.__neonDodge.size,
    }));
    console.log('desktop playing:', JSON.stringify(info));
    await page.mouse.up();
    await context.close();
  }

  // Short mobile start
  {
    const { context, page } = await makePage({ width: 320, height: 568 }, true);
    await page.goto('http://localhost:3000/?debug', { waitUntil: 'networkidle' });
    await page.waitForTimeout(1100);
    await page.screenshot({ path: `${outDir}/start-small.jpg`, type: 'jpeg', quality: 82 });
    const fit = await page.evaluate(() => {
      const r = (s) => { const b = document.querySelector(s).getBoundingClientRect(); return { t: +b.top.toFixed(1), b: +b.bottom.toFixed(1), h: +b.height.toFixed(1) }; };
      return { h: innerHeight, scrollH: document.documentElement.scrollHeight, top: r('.start-top'), emblem: r('.emblem'), logo: r('.logo'), best: r('.best-card'), play: r('#play-btn'), note: r('.control-note') };
    });
    console.log('small fit:', JSON.stringify(fit));
    await context.close();
  }

  console.log(logs.join('\n') || 'no console issues');
  await browser.close();
})().catch((err) => { console.error(err); process.exit(1); });
