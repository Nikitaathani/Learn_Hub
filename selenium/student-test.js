const { By, Select } = require('selenium-webdriver');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const demo = require('./helpers/demo');

const BASE = process.env.BASE_URL || 'http://localhost:5173';   // your site's address
const BROWSE_PATH = '/browse';
const QUIZZES_PATH = '/quizzes';
const UPLOAD_PATH = '/upload';
const ADMIN_PATH = '/admin';
const EMAIL = process.env.STUDENT_EMAIL;
const PASSWORD = process.env.STUDENT_PASSWORD;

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

/**
 * Reads the real subject/material data through the logged-in browser session so
 * the checks below can pick a subject that has approved materials and one that
 * has none. Returns { withMaterials, withoutMaterials } or { error }.
 */
function fetchSubjectData(d) {
  return d.executeAsyncScript(function (cb) {
    fetch('/api/materials', { credentials: 'include' })
      .then((r) => r.json())
      .then((payload) => {
        const data = payload && payload.data;
        if (!data || !Array.isArray(data.materials) || !Array.isArray(data.subjects)) {
          cb({ error: 'unexpected /api/materials payload' });
          return;
        }
        const counts = {};
        data.materials.forEach((m) => {
          counts[m.subject_id] = (counts[m.subject_id] || 0) + 1;
        });
        cb({
          withMaterials: data.subjects.find((s) => counts[s.id] > 0) || null,
          withoutMaterials: data.subjects.find((s) => !counts[s.id]) || null
        });
      })
      .catch((e) => cb({ error: String(e) }));
  });
}

const checks = [
  ['Student logs in', async (d) => {
    await d.get(`${BASE}/login`);
    await d.sleep(2000);
    await d.findElement(By.name('email')).sendKeys(EMAIL);
    await d.findElement(By.name('password')).sendKeys(PASSWORD);
    await d.sleep(500);
    await d.findElement(By.css("button[type='submit']")).click();
    await d.wait(async () => !(await d.getCurrentUrl()).includes('/login'), 8000);
  }],
  ['Student sees no Upload link', async (d) => {
    assert.equal((await d.findElements(By.linkText('Upload'))).length, 0);
  }],
  ['Student is denied the upload page', async (d) => {
    assert.ok(await isDenied(d, UPLOAD_PATH), 'upload page was NOT denied');
  }],
  ['Student is denied the moderation page', async (d) => {
    assert.ok(await isDenied(d, ADMIN_PATH), 'moderation page was NOT denied');
  }],
  ['Student sees materials with View and Download', async (d) => {
    await d.get(BASE + BROWSE_PATH);
    await d.sleep(2000);
    const body = await bodyText(d);
    assert.ok(body.includes('View') && body.includes('Download'), 'no View/Download found');
  }],
  ['Student browses materials by subject', async (d) => {
    const info = await fetchSubjectData(d);
    assert.ok(info && !info.error, `could not read subjects from the API: ${JSON.stringify(info)}`);
    assert.ok(info.withMaterials, 'no subject with approved materials was found to test subject browsing');

    await d.get(BASE + BROWSE_PATH);
    await d.sleep(1500);

    // The subject filter must be offered on the page and clicking it must filter.
    const link = await d.wait(
      async () => {
        const found = await d.findElements(By.css(`a[aria-label="Subject ${info.withMaterials.name}"]`));
        return found.length ? found[0] : false;
      },
      8000,
      `subject filter link for "${info.withMaterials.name}" not found on /browse`
    );
    await link.click();
    await d.wait(
      async () => (await d.getCurrentUrl()).includes(`subject=${info.withMaterials.id}`),
      8000,
      'URL did not carry the chosen subject after clicking'
    );

    const cards = await d.wait(
      async () => {
        const found = await d.findElements(By.css('main article'));
        return found.length ? found : false;
      },
      8000,
      'no material cards appeared after selecting a subject'
    );

    // Every card shown must belong to the selected subject.
    for (const card of cards) {
      const text = await card.getText();
      assert.ok(
        text.includes(info.withMaterials.name),
        `a material card does not belong to ${info.withMaterials.name}: "${text.slice(0, 120)}"`
      );
    }

    const heading = await d.findElement(By.css('main h2')).getText();
    assert.ok(
      heading.includes(info.withMaterials.name),
      `heading does not show the selected subject name: "${heading.slice(0, 120)}"`
    );
  }],
  ['Student sees the empty state for a subject with no materials', async (d) => {
    const info = await fetchSubjectData(d);
    assert.ok(info && !info.error, `could not read subjects from the API: ${JSON.stringify(info)}`);
    assert.ok(info.withoutMaterials, 'no subject without approved materials was found to test the empty state');

    await d.get(`${BASE}${BROWSE_PATH}?subject=${info.withoutMaterials.id}`);
    await d.sleep(1500);

    const body = await bodyText(d);
    assert.match(body, /No approved materials found/i, 'the empty state was not shown for a subject with no materials');
    assert.equal((await d.findElements(By.css('main article'))).length, 0, 'material cards were shown for a subject with no materials');
  }],
  ['Student filters quizzes by subject', async (d) => {
    // Read the quiz subject catalog through the logged-in session so the check
    // can pick a subject that actually has quizzes.
    const info = await d.executeAsyncScript(function (cb) {
      fetch('/api/quizzes', { credentials: 'include' })
        .then((r) => r.json())
        .then((payload) => {
          const data = payload && payload.data;
          if (!data || !Array.isArray(data.subjects) || !Array.isArray(data.quizzes)) {
            cb({ error: 'unexpected /api/quizzes payload' });
            return;
          }
          const counts = {};
          data.quizzes.forEach((q) => {
            counts[q.subject_name] = (counts[q.subject_name] || 0) + 1;
          });
          cb({ withQuizzes: data.subjects.find((s) => counts[s.name] > 0) || null });
        })
        .catch((e) => cb({ error: String(e) }));
    });
    assert.ok(info && !info.error, `could not read quiz subjects from the API: ${JSON.stringify(info)}`);
    assert.ok(info.withQuizzes, 'no subject with quizzes was found to test quiz filtering');

    await d.get(BASE + QUIZZES_PATH);
    await d.sleep(1500);

    // Choosing a subject from the drop-down must filter the quiz list.
    const subjectSelect = await d.findElement(By.css("select[name='subject']"));
    await new Select(subjectSelect).selectByValue(String(info.withQuizzes.id));
    await d.wait(
      async () => (await d.getCurrentUrl()).includes(`subject=${info.withQuizzes.id}`),
      8000,
      'URL did not carry the chosen subject after selecting it on /quizzes'
    );

    const cards = await d.wait(
      async () => {
        const found = await d.findElements(By.css('main a[href$="/attempt"]'));
        return found.length ? found : false;
      },
      8000,
      'no quiz cards appeared after selecting a subject'
    );

    // Every quiz card shown must belong to the selected subject.
    for (const link of cards) {
      const card = await link.findElement(By.xpath('./ancestor::div[contains(@class,"card-lift")][1]'));
      const text = await card.getText();
      assert.ok(
        text.includes(info.withQuizzes.name),
        `a quiz card does not belong to ${info.withQuizzes.name}: "${text.slice(0, 120)}"`
      );
    }
  }],
];

(async () => {
  if (!EMAIL || !PASSWORD) {
    console.log('Set STUDENT_EMAIL and STUDENT_PASSWORD first.');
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
      await demo.step(d, `STUDENT-${n}: ${name}`);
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
      await demo.result(d, status === 'PASS', `STUDENT-${n}: ${name}`);
      fs.writeFileSync(path.join(OUT, `student-${n}.png`), await d.takeScreenshot(), 'base64');
      console.log(`${status}  STUDENT-${n}  ${name}  ${detail}`);
    }
  } finally {
    await d.sleep(3000);
    await d.quit();
  }
})();
