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
  page.on('console', (m) => logs.push(`[console:${m.type()}] ${m.text()}`));
  page.on('pageerror', (e) => logs.push(`[pageerror] ${e.message}`));
  page.on('requestfailed', (r) => logs.push(`[requestfailed] ${r.url()} ${r.failure()?.errorText}`));

  await page.goto('http://localhost:3000/?debug', { waitUntil: 'networkidle' });
  await page.waitForTimeout(1600);
  await page.screenshot({ path: `${outDir}/start-mobile.jpg`, type: 'jpeg', quality: 82 });

  const info = await page.evaluate(() => {
    const q = (s) => document.querySelector(s);
    const r = (s) => { const b = q(s).getBoundingClientRect(); return { x: +b.x.toFixed(1), y: +b.y.toFixed(1), w: +b.width.toFixed(1), h: +b.height.toFixed(1) }; };
    return {
      viewport: { w: innerWidth, h: innerHeight, dpr: devicePixelRatio },
      doc: { scrollW: document.documentElement.scrollWidth, scrollH: document.documentElement.scrollHeight },
      state: q('#game').dataset.state,
      game: r('#game'),
      playBtn: r('#play-btn'),
      emblem: r('.emblem'),
      title: r('.logo'),
      best: r('.best-card'),
      note: r('.control-note'),
      foot: r('.start-foot'),
      debug: window.__neonDodge ? { size: window.__neonDodge.size, state: window.__neonDodge.state } : null,
    };
  });
  console.log(JSON.stringify(info, null, 2));
  console.log(logs.join('\n') || 'no console issues');
  await browser.close();
})().catch((err) => { console.error(err); process.exit(1); });
