const http = require('http');
const bcrypt = require('bcrypt');
const db = require('../src/db/connection');
const config = require('../src/config/env');

const BASE_URL = 'http://localhost:3000';

function request(method, path, headers = {}, body = null) {
  return new Promise((resolve, reject) => {
    const url = new URL(path, BASE_URL);
    const reqHeaders = { ...headers };
    let postData = body;
    if (body && typeof body === 'object' && !(body instanceof Buffer)) {
      postData = new URLSearchParams(body).toString();
      reqHeaders['Content-Type'] = 'application/x-www-form-urlencoded';
      reqHeaders['Content-Length'] = Buffer.byteLength(postData);
    }

    const req = http.request(
      url,
      {
        method,
        headers: reqHeaders
      },
      (res) => {
        let chunks = [];
        res.on('data', (c) => chunks.push(c));
        res.on('end', () => {
          const resBody = Buffer.concat(chunks).toString('utf8');
          const setCookie = res.headers['set-cookie'];
          let cookies = {};
          if (setCookie) {
            setCookie.forEach((c) => {
              const parts = c.split(';')[0].split('=');
              cookies[parts[0]] = parts[1];
            });
          }
          resolve({
            statusCode: res.statusCode,
            headers: res.headers,
            cookies,
            body: resBody
          });
        });
      }
    );

    req.on('error', reject);
    if (postData) req.write(postData);
    req.end();
  });
}

function extractCsrf(html) {
  const match = html.match(/name="_csrf"\s+value="([^"]+)"/) || html.match(/value="([^"]+)"\s+name="_csrf"/);
  return match ? match[1] : '';
}

function cookieHeader(cookies) {
  return Object.entries(cookies)
    .map(([k, v]) => `${k}=${v}`)
    .join('; ');
}

async function runTests() {
  console.log('--- Starting LearnHub Direct Auth & Upload Verification ---\n');

  // TEST 1: Public Routes
  console.log('1. Checking Public Routes...');
  const home = await request('GET', '/');
  if (home.statusCode !== 200) throw new Error(`Home returned ${home.statusCode}`);
  const privacy = await request('GET', '/privacy-policy');
  if (privacy.statusCode !== 200) throw new Error(`Privacy returned ${privacy.statusCode}`);
  if (privacy.body.includes('Email Verification Data')) {
    throw new Error('Privacy policy still contains removed Email Verification Data text');
  }
  const terms = await request('GET', '/terms');
  if (terms.statusCode !== 200) throw new Error(`Terms returned ${terms.statusCode}`);
  if (!terms.body.includes('@kletech.ac.in')) {
    throw new Error('Terms missing @kletech.ac.in restriction notice');
  }
  const notFound = await request('GET', '/some-nonexistent-unmapped-page-123');
  if (notFound.statusCode !== 404) throw new Error(`Expected 404 for unmapped page, got ${notFound.statusCode}`);
  console.log('PASS: Public routes and 404 handling verified.');

  // TEST 2: Route Protection (Unauthenticated users redirected to /login?next=...)
  console.log('\n2. Checking Route Protection for Unauthenticated Guests...');
  const protectedPaths = ['/browse', '/upload', '/quizzes', '/my-uploads', '/my-attempts'];
  for (const path of protectedPaths) {
    const res = await request('GET', path);
    if (res.statusCode !== 302) throw new Error(`Expected 302 for ${path}, got ${res.statusCode}`);
    const location = res.headers['location'];
    if (!location.startsWith('/login?next=')) {
      throw new Error(`Expected redirect to /login?next=... for ${path}, got ${location}`);
    }
  }
  console.log('PASS: All protected pages require login and redirect with next parameter.');

  // TEST 3: Domain & Password Validation on Registration
  console.log('\n3. Checking Registration Domain & Strong Password Restrictions...');
  const regPage = await request('GET', '/auth/register');
  const regCsrf = extractCsrf(regPage.body);
  const regCookies = regPage.cookies;

  const invalidEmails = [
    'student@gmail.com',
    'student@kletech.ac.in.evil.com',
    'student@evilkletech.ac.in',
    'student@subdomain.kletech.ac.in'
  ];

  for (const email of invalidEmails) {
    const res = await request(
      'POST',
      '/auth/register',
      { Cookie: cookieHeader(regCookies) },
      {
        _csrf: regCsrf,
        name: 'Test Student',
        email,
        role: 'student',
        password: 'ValidPassword123!',
        confirm_password: 'ValidPassword123!',
        terms: 'on'
      }
    );
    if (res.statusCode !== 400) {
      throw new Error(`Expected 400 for invalid email ${email}, got ${res.statusCode}`);
    }
    if (!res.body.includes('Enter your @kletech.ac.in email address')) {
      throw new Error(`Expected message "Enter your @kletech.ac.in email address", got: ${res.body.substring(0, 300)}`);
    }
  }

  const weakPassRes = await request(
    'POST',
    '/auth/register',
    { Cookie: cookieHeader(regCookies) },
    {
      _csrf: regCsrf,
      name: 'Weak Pass Student',
      email: `weak_${Date.now()}@kletech.ac.in`,
      role: 'student',
      password: 'weak',
      confirm_password: 'weak',
      terms: 'on'
    }
  );
  if (weakPassRes.statusCode !== 400) {
    throw new Error(`Expected 400 for weak password, got ${weakPassRes.statusCode}`);
  }
  console.log('PASS: Invalid email domains and weak passwords strictly rejected.');

  // TEST 4: Valid Registration Directly Logs In (No Check-Inbox / Mail Step)
  console.log('\n4. Testing Registration Direct Login (No Mail Verification)...');
  const testEmail = `student_${Date.now()}@kletech.ac.in`;
  const regSuccess = await request(
    'POST',
    '/auth/register',
    { Cookie: cookieHeader(regCookies) },
    {
      _csrf: regCsrf,
      name: 'Valid Student',
      email: testEmail,
      role: 'student',
      password: 'StrongPassword123!',
      confirm_password: 'StrongPassword123!',
      terms: 'on'
    }
  );

  if (regSuccess.statusCode !== 302) {
    throw new Error(`Expected 302 redirect after valid registration, got ${regSuccess.statusCode}`);
  }
  if (regSuccess.headers['location'] !== '/') {
    throw new Error(`Expected direct redirect to /, got ${regSuccess.headers['location']}`);
  }

  const directSessionCookies = { ...regCookies, ...regSuccess.cookies };
  const directBrowse = await request('GET', '/browse', { Cookie: cookieHeader(directSessionCookies) });
  if (directBrowse.statusCode !== 200) {
    throw new Error(`Expected immediate 200 on /browse after registration, got ${directBrowse.statusCode}`);
  }

  const dbUser = db.prepare('SELECT id, name, email, is_active FROM users WHERE email = ?').get(testEmail);
  if (!dbUser || dbUser.is_active !== 1) throw new Error('Registered user not active in database');
  console.log('PASS: Valid registration immediately logged user in and granted access to protected routes.');

  // TEST 5: Direct Login with Credentials
  console.log('\n5. Testing Direct Login with Registered Credentials...');
  const loginPage = await request('GET', '/auth/login');
  const loginCsrf = extractCsrf(loginPage.body);
  const loginCookies = loginPage.cookies;

  const directLogin = await request(
    'POST',
    '/auth/login',
    { Cookie: cookieHeader(loginCookies) },
    {
      _csrf: loginCsrf,
      email: testEmail,
      password: 'StrongPassword123!'
    }
  );
  if (directLogin.statusCode !== 302 || directLogin.headers['location'] !== '/') {
    throw new Error(`Expected 302 redirect to / for direct login, got ${directLogin.statusCode}`);
  }
  const userSessionCookies = { ...loginCookies, ...directLogin.cookies };

  const browseRes = await request('GET', '/browse', { Cookie: cookieHeader(userSessionCookies) });
  if (browseRes.statusCode !== 200) {
    throw new Error(`Expected 200 on /browse with active session, got ${browseRes.statusCode}`);
  }
  console.log('PASS: Direct login succeeds immediately without any mail check.');

  // TEST 6: Domain Restriction on Login
  console.log('\n6. Testing Login Domain Restriction...');
  const wrongDomainLogin = await request(
    'POST',
    '/auth/login',
    { Cookie: cookieHeader(loginCookies) },
    {
      _csrf: loginCsrf,
      email: 'outsider@gmail.com',
      password: 'AnyPassword123!'
    }
  );
  if (wrongDomainLogin.statusCode !== 400) {
    throw new Error(`Expected 400 for non-kletech login, got ${wrongDomainLogin.statusCode}`);
  }
  if (!wrongDomainLogin.body.includes('This site is only for @kletech.ac.in email addresses.')) {
    throw new Error('Domain error message missing on login');
  }
  console.log('PASS: Non-kletech login rejected with proper domain restriction message.');

  // TEST 7: Seeded Admin Login Exemption
  console.log('\n7. Testing Seeded Admin Login Exemption...');
  const adminPage = await request('GET', '/auth/login');
  const adminCsrf = extractCsrf(adminPage.body);
  const adminLogin = await request(
    'POST',
    '/auth/login',
    { Cookie: cookieHeader(adminPage.cookies) },
    {
      _csrf: adminCsrf,
      email: config.adminEmail,
      password: config.adminPassword
    }
  );
  if (adminLogin.statusCode !== 302) {
    throw new Error(`Expected 302 for seeded admin login, got ${adminLogin.statusCode}`);
  }
  console.log('PASS: Seeded admin can log in successfully.');

  // TEST 8: Immediate Session Revocation on Account Deactivation
  console.log('\n8. Testing Immediate Session Revocation on Account Deactivation...');
  db.prepare('UPDATE users SET is_active = 0 WHERE id = ?').run(dbUser.id);
  const browseDeactivated = await request('GET', '/browse', { Cookie: cookieHeader(userSessionCookies) });
  if (browseDeactivated.statusCode !== 302 || !browseDeactivated.headers['location'].includes('/login')) {
    throw new Error(`Expected redirect to /login for deactivated user, got ${browseDeactivated.statusCode}`);
  }
  db.prepare('UPDATE users SET is_active = 1 WHERE id = ?').run(dbUser.id);
  console.log('PASS: Deactivated session immediately revoked on subsequent request.');

  // TEST 9: Removed Mail Verification Routes Return 404
  console.log('\n9. Confirming Mail Verification Routes Are Removed...');
  for (const removedRoute of ['/check-inbox', '/verify-email', '/resend-verification']) {
    const r = await request('GET', removedRoute);
    if (r.statusCode !== 404) {
      throw new Error(`Expected 404 for removed route ${removedRoute}, got ${r.statusCode}`);
    }
  }
  console.log('PASS: Removed mail verification routes return 404.');

  // TEST 10: Student blocked from /upload & legacy student pending materials remain hidden from students
  console.log('\n10. Checking Student 403 on /upload and Legacy Pending Visibility...');
  const sLoginPage = await request('GET', '/auth/login');
  const sLoginRes = await request(
    'POST',
    '/auth/login',
    { Cookie: cookieHeader(sLoginPage.cookies) },
    { _csrf: extractCsrf(sLoginPage.body), email: testEmail, password: 'StrongPassword123!' }
  );
  const activeStudentCookies = { ...sLoginPage.cookies, ...sLoginRes.cookies };

  const studentGetUpload = await request('GET', '/upload', { Cookie: cookieHeader(activeStudentCookies) });
  if (studentGetUpload.statusCode !== 403) {
    throw new Error(`Expected 403 for student on GET /upload, got ${studentGetUpload.statusCode}`);
  }
  const legacyStudentPending = db.prepare(`
    SELECT m.id FROM materials m
    JOIN users u ON m.uploaded_by = u.id
    WHERE u.role = 'student' AND m.status = 'pending'
    LIMIT 1
  `).get();
  if (legacyStudentPending) {
    const legacyRes = await request('GET', `/materials/${legacyStudentPending.id}`, { Cookie: cookieHeader(activeStudentCookies) });
    if (legacyRes.statusCode !== 404) {
      throw new Error(`Legacy student pending material ${legacyStudentPending.id} must be hidden from students (404), got ${legacyRes.statusCode}`);
    }
  }
  console.log('PASS: Student blocked from /upload with 403 and legacy student pending items remain hidden.');

  // TEST 11: Verify Upload Form Structure and Elements
  console.log('\n11. Verifying Upload Page Structure and Drag/Drop Features...');
  const teacherEmail = `teacher_${Date.now()}@kletech.ac.in`;
  const teacherHash = await bcrypt.hash('TeacherPassword123!', 10);
  db.prepare('INSERT INTO users (name, email, password_hash, role, is_active) VALUES (?, ?, ?, ?, 1)').run('Professor Smith', teacherEmail, teacherHash, 'teacher');

  const freshLoginPage = await request('GET', '/auth/login');
  const freshCsrf = extractCsrf(freshLoginPage.body);
  const freshCookies = freshLoginPage.cookies;

  const teacherLogin = await request(
    'POST',
    '/auth/login',
    { Cookie: cookieHeader(freshCookies) },
    { _csrf: freshCsrf, email: teacherEmail, password: 'TeacherPassword123!' }
  );
  if (teacherLogin.statusCode !== 302) {
    throw new Error(`Expected 302 for teacher login, got ${teacherLogin.statusCode}`);
  }
  const teacherCookies = { ...freshCookies, ...teacherLogin.cookies };

  const uploadPage = await request('GET', '/upload', { Cookie: cookieHeader(teacherCookies) });
  if (uploadPage.statusCode !== 200) throw new Error(`Upload page returned ${uploadPage.statusCode}`);

  if (!uploadPage.body.includes('1. Details')) throw new Error('Missing "1. Details" section title');
  if (!uploadPage.body.includes('2. Description')) throw new Error('Missing "2. Description" section title');
  if (!uploadPage.body.includes('3. File Attachment')) throw new Error('Missing "3. File Attachment" section title');
  if (!uploadPage.body.includes('file-dropzone-modern')) throw new Error('Missing file-dropzone-modern class');
  if (!uploadPage.body.includes('Drag and drop your file here, or click to browse')) throw new Error('Missing dropzone main prompt');
  if (!uploadPage.body.includes('selected-file-row')) throw new Error('Missing selected-file-row container');
  if (!uploadPage.body.includes('upload-progress-container')) throw new Error('Missing upload-progress-container');
  if (!uploadPage.body.includes('upload-progress-bar')) throw new Error('Missing upload-progress-bar');
  if (!uploadPage.body.includes('Please do not close this window.')) throw new Error('Missing upload progress instructions');
  if (!uploadPage.body.includes('chip-item')) throw new Error('Missing chip-item elements');

  console.log('PASS: Upload page conforms to 3-block structure, dropzone, chips, preview, and progress bar.');

  console.log('\n======================================================');
  console.log('ALL VERIFICATION CHECKS PASSED PERFECTLY!');
  console.log('======================================================\n');
}

runTests().catch((err) => {
  console.error('\nFAIL:', err);
  process.exit(1);
});
