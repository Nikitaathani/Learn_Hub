const { By } = require('selenium-webdriver');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const demo = require('./helpers/demo');

const BASE = process.env.BASE_URL || 'http://localhost:5173';
const BROWSE_PATH = '/browse';
const UPLOAD_PATH = '/upload';
const ADMIN_PATH = '/admin';
const EMAIL = process.env.TEACHER_EMAIL;
const PASSWORD = process.env.TEACHER_PASSWORD;

const OUT = path.join(__dirname, 'results');
fs.mkdirSync(OUT, { recursive: true });
const bodyText = (d) => d.findElement(By.css('body')).getText();

// Launch a visible, maximized Chrome window. The visible pacing and the
// on-screen banners come from the demo helper.
function buildDriver() {
  return demo.buildDriver().then((d) => demo.decorate(d));
}

async function isDenied(d, urlPath) {
  await d.get(BASE + urlPath);
  await d.sleep(1500);
  const url = await d.getCurrentUrl();
  const body = await bodyText(d);
  return /403|not allowed|forbidden|access denied|not authorized/i.test(body) || !url.includes(urlPath);
}

const checks = [
  ['Teacher logs in', async (d) => {
    await d.get(`${BASE}/login`);
    await d.sleep(2000);
    await d.findElement(By.name('email')).sendKeys(EMAIL);
    await d.findElement(By.name('password')).sendKeys(PASSWORD);
    await d.sleep(500);
    await d.findElement(By.css("button[type='submit']")).click();
    await d.wait(async () => !(await d.getCurrentUrl()).includes('/login'), 8000);
  }],
  ['Teacher sees the Upload link', async (d) => {
    assert.ok((await d.findElements(By.linkText('Upload'))).length > 0, 'no Upload link');
  }],
  ['Teacher can open the upload form', async (d) => {
    await d.get(BASE + UPLOAD_PATH);
    // The route guard shows a loading state until the auth bootstrap finishes,
    // so wait for the form field instead of a fixed delay (throws if missing).
    await d.wait(
      async () => {
        const found = await d.findElements(By.name('title'));
        return found.length ? found[0] : false;
      },
      8000,
      'the upload form (name="title") did not appear on /upload'
    );
  }],
  ['Teacher is denied the moderation page', async (d) => {
    assert.ok(await isDenied(d, ADMIN_PATH), 'moderation page was NOT denied');
  }],
  ['Teacher sees materials with View and Download', async (d) => {
    await d.get(BASE + BROWSE_PATH);
    await d.sleep(2000);
    const body = await bodyText(d);
    assert.ok(body.includes('View') && body.includes('Download'), 'no View/Download found');
  }],
];

(async () => {
  if (!EMAIL || !PASSWORD) {
    console.log('Set TEACHER_EMAIL and TEACHER_PASSWORD first.');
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
      await demo.step(d, `TEACHER-${n}: ${name}`);
      try {
        await fn(d);
      } catch (e) {
        status = 'FAIL';
        let url = '';
        let pageText = '';
        try { url = await d.getCurrentUrl(); } catch (_) { url = '(url unavailable)'; }
        try { pageText = await bodyText(d); } catch (_) { pageText = '(page text unavailable)'; }
        detail = `${e.message} | url=${url} | page="${pageText.slice(0, 120)}"`.slice(0, 350);
      }
      await demo.result(d, status === 'PASS', `TEACHER-${n}: ${name}`);
      fs.writeFileSync(path.join(OUT, `teacher-${n}.png`), await d.takeScreenshot(), 'base64');
      console.log(`${status}  TEACHER-${n}  ${name}  ${detail}`);
    }
  } finally {
    await d.sleep(3000);
    await d.quit();
  }
})();