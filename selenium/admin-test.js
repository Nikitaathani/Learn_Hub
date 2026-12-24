const { By } = require('selenium-webdriver');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const demo = require('./helpers/demo');

const BASE = process.env.BASE_URL || 'http://localhost:5173';
const BROWSE_PATH = '/browse';
const ADMIN_PATH = '/admin';
const EMAIL = process.env.ADMIN_EMAIL;
const PASSWORD = process.env.ADMIN_PASSWORD;

const OUT = path.join(__dirname, 'results');
fs.mkdirSync(OUT, { recursive: true });
const bodyText = (d) => d.findElement(By.css('body')).getText();

// Launch a visible, maximized Chrome window. The visible pacing and the
// on-screen banners come from the demo helper.
function buildDriver() {
  return demo.buildDriver().then((d) => demo.decorate(d));
}

const checks = [
  ['Admin logs in', async (d) => {
    await d.get(`${BASE}/login`);
    await d.sleep(2000);
    await d.findElement(By.name('email')).sendKeys(EMAIL);
    await d.findElement(By.name('password')).sendKeys(PASSWORD);
    await d.sleep(500);
    await d.findElement(By.css("button[type='submit']")).click();
    await d.wait(async () => !(await d.getCurrentUrl()).includes('/login'), 8000);
  }],
  ['Admin sees the Upload link', async (d) => {
    assert.ok((await d.findElements(By.linkText('Upload'))).length > 0, 'no Upload link');
  }],
  ['Admin can open the moderation page', async (d) => {
    await d.get(BASE + ADMIN_PATH);
    await d.sleep(2000);
    assert.match(await bodyText(d), /moderation|pending|approve|reject/i);
  }],
  ['Admin sees materials with View and Download', async (d) => {
    await d.get(BASE + BROWSE_PATH);
    await d.sleep(2000);
    const body = await bodyText(d);
    assert.ok(body.includes('View') && body.includes('Download'), 'no View/Download found');
  }],
];

(async () => {
  if (!EMAIL || !PASSWORD) {
    console.log('Set ADMIN_EMAIL and ADMIN_PASSWORD first.');
    return;
  }
  const d = await buildDriver();
  try {
    await demo.maximize(d);
    let n = 0;
    for (const [name, fn] of checks) {
      n += 1;
      let status = 'PASS';
      let detail = '';
      await demo.step(d, `ADMIN-${n}: ${name}`);
      try { await fn(d); } catch (e) { status = 'FAIL'; detail = e.message.slice(0, 150); }
      await demo.result(d, status === 'PASS', `ADMIN-${n}: ${name}`);
      fs.writeFileSync(path.join(OUT, `admin-${n}.png`), await d.takeScreenshot(), 'base64');
      console.log(`${status}  ADMIN-${n}  ${name}  ${detail}`);
    }
  } finally {
    await d.sleep(3000);
    await d.quit();
  }
})();