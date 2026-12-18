const assert = require('assert');
const http = require('http');
const db = require('../src/db/connection');
const config = require('../src/config/env');
const { getAllowedExtensions, getAcceptedFileTypeGroups } = require('../src/middleware/upload');

function request(method, reqPath, headers = {}, formBody = null) {
  return new Promise((resolve, reject) => {
    let payload = '';
    const hdrs = { ...headers };
    if (formBody && typeof formBody === 'object') {
      payload = new URLSearchParams(formBody).toString();
      hdrs['Content-Type'] = 'application/x-www-form-urlencoded';
      hdrs['Content-Length'] = Buffer.byteLength(payload);
    }
    const req = http.request({
      hostname: '127.0.0.1',
      port: 3000,
      path: reqPath,
      method,
      headers: hdrs
    }, (res) => {
      const chunks = [];
      res.on('data', c => chunks.push(c));
      res.on('end', () => {
        const rawSetCookie = res.headers['set-cookie'] || [];
        const cookies = {};
        for (const item of rawSetCookie) {
          const [kv] = item.split(';');
          const idx = kv.indexOf('=');
          if (idx > 0) cookies[kv.slice(0, idx).trim()] = kv.slice(idx + 1).trim();
        }
        resolve({
          statusCode: res.statusCode,
          headers: res.headers,
          cookies,
          body: Buffer.concat(chunks).toString('utf8')
        });
      });
    });
    req.on('error', reject);
    if (payload) req.write(payload);
    req.end();
  });
}

function cookieHeader(cookies) {
  return Object.entries(cookies).map(([k, v]) => `${k}=${v}`).join('; ');
}

function extractCsrf(html) {
  const m = html.match(/name="_csrf"\s+value="([^"]+)"/i);
  if (!m) throw new Error('Missing CSRF token');
  return m[1];
}

async function registerUser(role) {
  const regPage = await request('GET', '/auth/register');
  const email = `ui_${role}_${Date.now()}_${Math.floor(Math.random() * 1000)}@kletech.ac.in`;
  const res = await request(
    'POST',
    '/auth/register',
    { Cookie: cookieHeader(regPage.cookies) },
    {
      _csrf: extractCsrf(regPage.body),
      name: `UI Check ${role}`,
      email,
      role,
      password: 'UiVerifyPass2026!',
      confirm_password: 'UiVerifyPass2026!',
      terms: 'on'
    }
  );
  assert.strictEqual(res.statusCode, 302, `Register ${role} failed with ${res.statusCode}`);
  return { ...regPage.cookies, ...res.cookies };
}

async function run() {
  console.log('=== VERIFYING STUDENT-FACING UI CLEANUP ===\n');

  // 1. Guest Home: No Accepted file types section
  const guestHome = await request('GET', '/');
  assert.strictEqual(guestHome.statusCode, 200);
  assert.ok(!guestHome.body.includes('Accepted file types'), 'Guest Home must NOT show Accepted file types');
  assert.ok(!guestHome.body.includes('Start sharing and accessing'), 'Guest Home should not show upload-oriented closing CTA');

  // 2. Register student & check Home + Browse + Detail
  const studentCookies = await registerUser('student');

  const studentHome = await request('GET', '/', { Cookie: cookieHeader(studentCookies) });
  assert.strictEqual(studentHome.statusCode, 200);
  assert.ok(!studentHome.body.includes('Accepted file types'), 'Student Home must NOT show Accepted file types');
  assert.ok(!studentHome.body.includes('What is the maximum file size limit?'), 'Student Home should hide upload max size FAQ');
  assert.ok(!studentHome.body.includes('Start sharing and accessing'), 'Student Home should not show sharing CTA');

  const studentBrowse = await request('GET', '/browse?semester=1', { Cookie: cookieHeader(studentCookies) });
  assert.strictEqual(studentBrowse.statusCode, 200);
  assert.ok(!studentBrowse.body.includes('Accepted file types'), 'Student Browse must NOT show Accepted file types');
  assert.ok(studentBrowse.body.includes('aria-label="Breadcrumb"'), 'Browse missing breadcrumb nav');
  assert.ok(studentBrowse.body.includes('breadcrumb-list flex flex-wrap items-center gap-2'), 'Breadcrumb must use single-line horizontal list');
  assert.ok(studentBrowse.body.includes('Filter by semester'), 'Browse missing Filter by semester label');
  assert.ok(studentBrowse.body.includes('grid grid-cols-4 lg:grid-cols-8'), 'Browse missing responsive 4/8-col semester grid');
  assert.ok(studentBrowse.body.includes('Available resources ('), 'Browse missing Available resources heading');
  assert.ok(studentBrowse.body.includes('Clear filters'), 'Browse missing Clear filters button');
  assert.ok(!studentBrowse.body.includes('Published directly by admin.'), 'Browse cards must NOT repeat Published directly by admin.');
  assert.ok(!studentBrowse.body.includes('Official Department Syllabus Handbook'), 'Old duplicate Official Department title must not appear');
  assert.ok(studentBrowse.body.includes('rounded-lg min-h-[40px]'), 'Browse action buttons must use non-pill rounded-lg >=40px height');
  assert.ok(studentBrowse.body.includes('motion-safe:hover:-translate-y-0.5'), 'Browse cards/tiles must respect prefers-reduced-motion');

  const sem1Mat = db.prepare("SELECT id FROM materials WHERE semester = 1 AND status = 'approved' LIMIT 1").get();
  const detailRes = await request('GET', `/materials/${sem1Mat.id}`, { Cookie: cookieHeader(studentCookies) });
  assert.strictEqual(detailRes.statusCode, 200);
  assert.ok(detailRes.body.includes('breadcrumb-list flex flex-wrap items-center gap-2'), 'Material detail must use shared horizontal breadcrumb');

  console.log('PASS: Student Home, Browse, and Material Detail UI verified cleanly.');

  // 3. Teacher Home & Upload: Accepted file types ONLY on Upload using real config
  const teacherCookies = await registerUser('teacher');
  const teacherHome = await request('GET', '/', { Cookie: cookieHeader(teacherCookies) });
  assert.ok(!teacherHome.body.includes('Accepted file types'), 'Home must not show Accepted file types even for teachers');

  const teacherUpload = await request('GET', '/upload', { Cookie: cookieHeader(teacherCookies) });
  assert.strictEqual(teacherUpload.statusCode, 200);
  assert.ok(teacherUpload.body.includes('Accepted file types'), 'Teacher /upload must show Accepted file types');

  const expectedMaxMb = String(config.maxFileSizeMb || 500);
  assert.ok(teacherUpload.body.includes(`Up to ${expectedMaxMb} MB`), `Upload cards must show real config max ${expectedMaxMb} MB`);
  for (const grp of getAcceptedFileTypeGroups()) {
    assert.ok(teacherUpload.body.includes(grp.label.replace('&', '&amp;')) || teacherUpload.body.includes(grp.label), `Missing accepted group ${grp.label} on /upload`);
  }
  const extsCsv = getAllowedExtensions().map(e => `.${e}`).join(',');
  assert.ok(teacherUpload.body.includes(`accept="${extsCsv}"`), 'File input accept attribute must come from real ALLOWED_MIME_TYPES');

  console.log('PASS: Teacher Home hides Accepted file types while /upload shows config-driven types & limit.');

  // 4. Admin login & /upload check
  const adminLoginPage = await request('GET', '/auth/login');
  const adminLoginRes = await request(
    'POST',
    '/auth/login',
    { Cookie: cookieHeader(adminLoginPage.cookies) },
    {
      _csrf: extractCsrf(adminLoginPage.body),
      email: config.adminEmail,
      password: config.adminPassword
    }
  );
  assert.strictEqual(adminLoginRes.statusCode, 302);
  const adminCookies = { ...adminLoginPage.cookies, ...adminLoginRes.cookies };
  const adminHome = await request('GET', '/', { Cookie: cookieHeader(adminCookies) });
  assert.ok(!adminHome.body.includes('Accepted file types'), 'Admin Home must not show Accepted file types');
  const adminUpload = await request('GET', '/upload', { Cookie: cookieHeader(adminCookies) });
  assert.strictEqual(adminUpload.statusCode, 200);
  assert.ok(adminUpload.body.includes('Accepted file types'), 'Admin /upload must show Accepted file types');
  console.log('PASS: Admin Home hides Accepted file types while Admin /upload displays it cleanly.');

  // 5. Duplicate DB check
  const dupCount = db.prepare('SELECT COUNT(*) AS c FROM (SELECT content_hash FROM materials WHERE content_hash IS NOT NULL GROUP BY content_hash HAVING COUNT(*) > 1)').get().c;
  assert.strictEqual(dupCount, 0, `Expected 0 duplicate content hashes in materials, found ${dupCount}`);
  const officialCount = db.prepare("SELECT COUNT(*) AS c FROM materials WHERE title LIKE '%Official%'").get().c;
  assert.strictEqual(officialCount, 0, `Expected 0 "Official" material titles, found ${officialCount}`);
  console.log('PASS: Zero duplicate hashes and zero misleading "Official" titles in DB.');

  console.log('\n======================================================');
  console.log('ALL UI CLEANUP VERIFICATION CHECKS PASSED!');
  console.log('======================================================');
}

run().catch((err) => {
  console.error('\nUI CLEANUP TEST FAILED:', err);
  process.exit(1);
});
