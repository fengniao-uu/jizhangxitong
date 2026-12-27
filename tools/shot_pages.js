const { chromium } = require('playwright');
(async () => {
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 }, ignoreHTTPSErrors: true });
  const page = await ctx.newPage();
  await page.goto('https://127.0.0.1:5050/', { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(800);
  // Login if login form present
  const user = await page.$('#login-username');
  if (user) {
    await user.fill('100000');
    await page.fill('#login-password', '123456');
    await page.click('#login-btn');
    await page.waitForTimeout(1500);
  }
  // Go to home
  await page.goto('https://127.0.0.1:5050/#/dashboard/home', { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(1200);
  await page.screenshot({ path: 'tools/shot_home.png', fullPage: false });
  console.log('home captured');
  // Go to recycle bin
  await page.goto('https://127.0.0.1:5050/#/dashboard/recycle', { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(1200);
  await page.screenshot({ path: 'tools/shot_recycle.png', fullPage: false });
  console.log('recycle captured');
  await browser.close();
})().catch(e => { console.error(e); process.exit(1); });
