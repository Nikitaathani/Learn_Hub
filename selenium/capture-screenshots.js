'use strict';

/**
 * Capture the documentation screenshots for LearnHub.
 *
 * Run it from the repository root:
 *
 *   npm run docs:screenshots
 *
 * Configuration (environment variables):
 *
 *   BASE_URL           the site to capture (default http://localhost:5173)
 *   STUDENT_EMAIL      / STUDENT_PASSWORD
 *   TEACHER_EMAIL      / TEACHER_PASSWORD
 *   ADMIN_EMAIL        / ADMIN_PASSWORD
 *
 * The script opens a visible Chrome window at 1440x900, signs in with the
 * accounts above and writes PNG files into docs/screenshots/. The credentials
 * are only typed into the login form: they are never printed, logged, echoed in
 * the console output or written into any file or screenshot.
 *
 * Note: it signs in with real accounts and, for the quiz result, submits one
 * quiz attempt. Run it against a local or dedicated demo environment, never
 * against production data you cannot lose.
 *
 * The PNGs do not exist in the repository yet; this command is provided for the
 * maintainer to generate them with their own logins.
 */

const fs = require('fs');
const os = require('os');
const path = require('path');
const { Builder, By } = require('selenium-webdriver');
const chrome = require('selenium-webdriver/chrome');

const BASE = (process.env.BASE_URL || 'http://localhost:5173').replace(/\/+$/, '');
const OUT_DIR = path.join(__dirname, '..', 'docs', 'screenshots');

const CREDENTIALS = {
  student: { email: process.env.STUDENT_EMAIL, password: process.env.STUDENT_PASSWORD },
  teacher: { email: process.env.TEACHER_EMAIL, password: process.env.TEACHER_PASSWORD },
  admin: { email: process.env.ADMIN_EMAIL, password: process.env.ADMIN_PASSWORD }
};

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/** Launch a visible Chrome window sized for the screenshots. */
function buildDriver() {
  const opts = new chrome.Options();
  opts.addArguments(
    '--no-sandbox',
    '--disable-dev-shm-usage',
    '--disable-gpu',
    '--no-first-run',
    '--no-default-browser-check',
    '--window-size=1440,900',
    `--user-data-dir=${fs.mkdtempSync(path.join(os.tmpdir(), 'learnhub-shot-'))}`
  );
  return new Builder().forBrowser('chrome').setChromeOptions(opts).build();
}

/** Write the current viewport as a PNG. */
async function capture(driver, name) {
  const file = path.join(OUT_DIR, `${name}.png`);
  fs.writeFileSync(file, await driver.takeScreenshot(), 'base64');
  console.log(`Saved docs/screenshots/${name}.png`);
}

/** Navigate and wait for the page (and client-side render) to settle. */
async function goto(driver, urlPath) {
  await driver.get(BASE + urlPath);
  await driver.wait(async () => (await driver.executeScript('return document.readyState')) === 'complete', 15000);
  await sleep(900);
}

/** Read a GET JSON endpoint through the browser session (cookies included). */
function apiGet(driver, apiPath) {
  return driver.executeAsyncScript(function (p, cb) {
    fetch(p, { credentials: 'include' })
      .then((r) => r.json())
      .then((payload) => cb(payload && payload.data ? payload.data : null))
      .catch((e) => cb({ error: String(e) }));
  }, apiPath);
}

/** Sign in with a role's credentials (never logs the values). */
async function login(driver, role) {
  const cred = CREDENTIALS[role];
  if (!cred.email || !cred.password) {
    throw new Error(`Set ${role.toUpperCase()}_EMAIL and ${role.toUpperCase()}_PASSWORD to capture the ${role} screens.`);
  }
  // Start from a clean session so switching roles is a real login.
  await driver.manage().deleteAllCookies();
  await goto(driver, '/login');
  await driver.findElement(By.name('email')).sendKeys(cred.email);
  await driver.findElement(By.name('password')).sendKeys(cred.password);
  await driver.findElement(By.css("button[type='submit']")).click();
  await driver.wait(async () => !(await driver.getCurrentUrl()).includes('/login'), 10000);
  await sleep(900);
}

/**
 * Pick a semester and subject that already hold approved material, plus one
 * material to open, so the Browse screenshots are not empty.
 */
function pickBrowseData(materials, subjects) {
  const semCounts = {};
  const subCounts = {};
  for (const m of materials) {
    semCounts[m.semester] = (semCounts[m.semester] || 0) + 1;
    subCounts[m.subject_id] = (subCounts[m.subject_id] || 0) + 1;
  }
  const topSemester = Object.entries(semCounts).sort((a, b) => b[1] - a[1])[0];
  const topSubject = Object.entries(subCounts).sort((a, b) => b[1] - a[1])[0];
  return {
    semester: topSemester ? Number(topSemester[0]) : null,
    subjectId: topSubject ? Number(topSubject[0]) : (subjects[0] ? subjects[0].id : null),
    material: materials.find((m) => (m.file_extension || '').toLowerCase() === 'pdf') || materials[0] || null
  };
}

/** Find the first quiz that actually has questions, so it can be attempted. */
async function pickQuiz(driver, quizzes) {
  for (const q of quizzes) {
    const detail = await apiGet(driver, `/api/quizzes/${q.id}`);
    if (detail && Array.isArray(detail.questions) && detail.questions.length > 0) {
      return { quiz: q, questions: detail.questions };
    }
  }
  return null;
}

/** Answer every question with option A and submit, landing on the result page. */
async function attemptQuiz(driver, quizId, questions) {
  await goto(driver, `/quizzes/${quizId}/attempt`);
  await driver.findElement(By.css('#quizAttemptForm'));
  for (const question of questions) {
    const option = await driver.findElement(By.css(`input[name="answers[${question.id}]"][value="A"]`));
    await option.click();
  }
  await driver.findElement(By.css("#quizAttemptForm button[type='submit']")).click();
  await driver.wait(async () => (await driver.getCurrentUrl()).includes('/results'), 15000);
  await sleep(1000);
}

async function main() {
  fs.mkdirSync(OUT_DIR, { recursive: true });
  console.log(`Capturing screenshots from ${BASE} into docs/screenshots/ ...`);

  const driver = await buildDriver();
  try {
    await driver.manage().window().setRect({ width: 1440, height: 900 });

    // --- Logged out: login page and public home page ---
    await goto(driver, '/login');
    await capture(driver, 'login');
    await goto(driver, '/');
    await capture(driver, 'home');

    // --- Student ---
    await login(driver, 'student');

    const browseData = await apiGet(driver, '/api/materials');
    const materials = (browseData && browseData.materials) || [];
    const subjects = (browseData && browseData.subjects) || [];
    const picks = pickBrowseData(materials, subjects);

    if (picks.semester) {
      await goto(driver, `/browse?semester=${picks.semester}`);
      await capture(driver, 'browse-semester');
    } else {
      console.warn('No approved material found; skipping browse-semester.png.');
    }

    if (picks.subjectId) {
      await goto(driver, `/browse?subject=${picks.subjectId}`);
      await capture(driver, 'browse-subject');
    } else {
      console.warn('No subject found; skipping browse-subject.png.');
    }

    if (picks.material) {
      await goto(driver, `/materials/${picks.material.id}`);
      await capture(driver, 'material-view');
    } else {
      console.warn('No material found to open; skipping material-view.png.');
    }

    await goto(driver, '/quizzes');
    await capture(driver, 'quizzes');

    const quizzesData = await apiGet(driver, '/api/quizzes');
    const found = await pickQuiz(driver, (quizzesData && quizzesData.quizzes) || []);
    if (found) {
      await goto(driver, `/quizzes/${found.quiz.id}/attempt`);
      await capture(driver, 'quiz-attempt');
      await attemptQuiz(driver, found.quiz.id, found.questions);
      await capture(driver, 'quiz-result');
    } else {
      console.warn('No quiz with questions found; skipping quiz-attempt.png and quiz-result.png.');
    }

    // --- Teacher ---
    await login(driver, 'teacher');
    await goto(driver, '/upload');
    await capture(driver, 'upload-form');
    await goto(driver, '/my-uploads');
    await capture(driver, 'my-uploads');

    // --- Admin ---
    await login(driver, 'admin');
    await goto(driver, '/admin');
    await capture(driver, 'admin-dashboard');

    console.log('Done.');
  } finally {
    await driver.quit();
  }
}

main().catch((err) => {
  console.error('Screenshot capture failed:', err.message);
  process.exitCode = 1;
});
