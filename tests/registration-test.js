const { EventEmitter } = require('events');
const config = require('../src/config/env');
const db = require('../src/db/connection');
const app = require('../src/app');

function executeMockRequest(method, url, body = {}, session = {}) {
  return new Promise((resolve, reject) => {
    const req = new EventEmitter();
    req.method = method;
    req.url = url;
    req.originalUrl = url;
    req.path = url.split('?')[0];
    req.headers = { host: 'localhost:3000', 'content-type': 'application/x-www-form-urlencoded' };
    req.ip = '127.0.0.1';
    req.query = {};
    if (url.includes('?')) {
      const qs = url.split('?')[1];
      const params = new URLSearchParams(qs);
      for (const [key, val] of params.entries()) {
        req.query[key] = val;
      }
    }
    req.session = Object.assign({ csrfToken: 'test_csrf_token_12345' }, session);
    req.body = Object.assign({ _csrf: req.session.csrfToken }, body);

    let statusCode = 200;
    const headers = {};
    let responseBody = '';

    const res = new EventEmitter();
    res.statusCode = 200;
    res.locals = {};
    res.status = function (code) {
      statusCode = code;
      res.statusCode = code;
      return res;
    };
    res.setHeader = function (name, val) {
      headers[name.toLowerCase()] = val;
    };
    res.getHeader = function (name) {
      return headers[name.toLowerCase()];
    };
    res.removeHeader = function (name) {
      delete headers[name.toLowerCase()];
    };
    res.redirect = function (redirectUrl) {
      statusCode = 302;
      headers['location'] = redirectUrl;
      resolve({ statusCode, headers, body: `Redirecting to ${redirectUrl}`, session: req.session });
    };
    res.send = function (chunk) {
      responseBody += (chunk || '');
      resolve({ statusCode, headers, body: responseBody, session: req.session });
    };
    res.write = function (chunk) {
      responseBody += (chunk || '');
    };
    res.end = function (chunk) {
      if (chunk) responseBody += chunk;
      resolve({ statusCode, headers, body: responseBody, session: req.session });
    };
    res.render = function (view, locals) {
      const mergedLocals = Object.assign({}, app.locals, res.locals, locals);
      app.render(view, mergedLocals, (err, html) => {
        if (err) return reject(err);
        res.setHeader('content-type', 'text/html; charset=utf-8');
        res.send(html);
      });
    };

    try {
      app.handle(req, res, (err) => {
        if (err) return reject(err);
        resolve({ statusCode, headers, body: responseBody, session: req.session });
      });
    } catch (e) {
      reject(e);
    }
  });
}

async function runRegistrationTests() {
  console.log('Testing Registration, Validation & Admin Role in-process...');

  // 1. GET /auth/register
  console.log('\n--- 1. Testing GET /auth/register ---');
  const regPage = await executeMockRequest('GET', '/auth/register');
  if (regPage.statusCode !== 200) throw new Error('GET /auth/register failed');
  if (!regPage.body.includes('Create your account')) throw new Error('Heading missing on register page');
  if (!regPage.body.includes('Use your college email if you have one')) throw new Error('College email hint missing');
  if (!regPage.body.includes('Terms and Privacy Policy')) throw new Error('Terms and Privacy text missing');
  console.log('PASS: GET /auth/register rendered successfully.');

  // 2. Empty fields
  console.log('\n--- 2. Testing Empty Fields ---');
  const emptyRes = await executeMockRequest('POST', '/auth/register', {});
  if (emptyRes.statusCode !== 400) throw new Error(`Expected 400 for empty fields, got ${emptyRes.statusCode}`);
  if (!emptyRes.body.includes('Full name is required')) throw new Error('Empty name error missing');
  console.log('PASS: Empty fields rejected with status 400.');

  // 3. Weak password
  console.log('\n--- 3. Testing Weak Password (all lowercase, no special, no number) ---');
  const weakRes = await executeMockRequest('POST', '/auth/register', {
    name: 'Test Student',
    email: 'test_weak@kletech.ac.in',
    role: 'student',
    password: 'password',
    confirm_password: 'password',
    terms: 'on'
  });
  if (weakRes.statusCode !== 400) throw new Error(`Expected 400 for weak password, got ${weakRes.statusCode}`);
  if (!weakRes.body.includes('uppercase') && !weakRes.body.includes('special') && !weakRes.body.includes('number')) {
    throw new Error('Weak password requirement message missing');
  }
  console.log('PASS: Weak password rejected with status 400.');

  // 4. Mismatched passwords
  console.log('\n--- 4. Testing Mismatched Passwords ---');
  const mismatchRes = await executeMockRequest('POST', '/auth/register', {
    name: 'Test Student',
    email: 'test_mismatch@kletech.ac.in',
    role: 'student',
    password: 'ValidPassword123!',
    confirm_password: 'DifferentPassword123!',
    terms: 'on'
  });
  if (mismatchRes.statusCode !== 400) throw new Error(`Expected 400 for mismatched passwords, got ${mismatchRes.statusCode}`);
  if (!mismatchRes.body.includes('Passwords do not match')) throw new Error('Mismatch error message missing');
  console.log('PASS: Mismatched passwords rejected with status 400.');

  // 5. Unchecked terms checkbox
  console.log('\n--- 5. Testing Unchecked Terms Checkbox ---');
  const termsRes = await executeMockRequest('POST', '/auth/register', {
    name: 'Test Student',
    email: 'test_noterms@kletech.ac.in',
    role: 'student',
    password: 'ValidPassword123!',
    confirm_password: 'ValidPassword123!'
  });
  if (termsRes.statusCode !== 400) throw new Error(`Expected 400 for unchecked terms, got ${termsRes.statusCode}`);
  if (!termsRes.body.includes('Terms and Privacy Policy')) throw new Error('Terms error message missing');
  console.log('PASS: Unchecked terms rejected with status 400.');

  // 6. Valid student registration
  console.log('\n--- 6. Testing Valid Student Registration ---');
  const studentEmail = `student_${Date.now()}@kletech.ac.in`;
  const studentRes = await executeMockRequest('POST', '/auth/register', {
    name: 'Jane Student',
    email: studentEmail,
    role: 'student',
    password: 'ValidPassword123!',
    confirm_password: 'ValidPassword123!',
    terms: 'on'
  });
  if (studentRes.statusCode !== 302 || studentRes.headers['location'] !== '/' || !studentRes.session.user || studentRes.session.user.email !== studentEmail) {
    throw new Error(`Student registration failed. Status: ${studentRes.statusCode}, Location: ${studentRes.headers['location']}`);
  }
  console.log('PASS: Student registered and logged in directly.');

  // 7. Duplicate email
  console.log('\n--- 7. Testing Duplicate Email ---');
  const dupRes = await executeMockRequest('POST', '/auth/register', {
    name: 'Jane Clone',
    email: studentEmail,
    role: 'student',
    password: 'ValidPassword123!',
    confirm_password: 'ValidPassword123!',
    terms: 'on'
  });
  if (dupRes.statusCode !== 400) throw new Error(`Expected 400 for duplicate email, got ${dupRes.statusCode}`);
  if (!dupRes.body.includes('This email is already registered. Log in instead.')) {
    throw new Error('Duplicate email message exact text missing');
  }
  console.log('PASS: Duplicate email correctly blocked.');

  // 8. Valid teacher registration
  console.log('\n--- 8. Testing Valid Teacher Registration ---');
  const teacherEmail = `teacher_${Date.now()}@kletech.ac.in`;
  const teacherRes = await executeMockRequest('POST', '/auth/register', {
    name: 'Prof. Donald Knuth',
    email: teacherEmail,
    role: 'teacher',
    password: 'ValidPassword123!',
    confirm_password: 'ValidPassword123!',
    terms: 'on'
  });
  if (teacherRes.statusCode !== 302 || teacherRes.headers['location'] !== '/' || !teacherRes.session.user || teacherRes.session.user.email !== teacherEmail) {
    throw new Error(`Teacher registration failed. Status: ${teacherRes.statusCode}, Location: ${teacherRes.headers['location']}`);
  }
  console.log('PASS: Teacher registered and logged in directly.');

  // 9. Admin registration with wrong code
  console.log('\n--- 9. Testing Admin Registration With Wrong Code ---');
  const adminWrongEmail = `admin_wrong_${Date.now()}@kletech.ac.in`;
  const adminWrongRes = await executeMockRequest('POST', '/auth/register', {
    name: 'Wrong Admin',
    email: adminWrongEmail,
    role: 'admin',
    admin_code: 'completely_incorrect_code_123',
    password: 'AdminPassword123!',
    confirm_password: 'AdminPassword123!',
    terms: 'on'
  });
  if (adminWrongRes.statusCode !== 400) throw new Error(`Expected 400 for wrong admin code, got ${adminWrongRes.statusCode}`);
  if (!adminWrongRes.body.includes('Invalid admin access code')) {
    throw new Error('Invalid admin code message missing');
  }
  console.log('PASS: Admin with wrong code rejected.');

  // 10. Admin registration with right code
  console.log('\n--- 10. Testing Admin Registration With Right Code ---');
  const adminRightEmail = `admin_right_${Date.now()}@kletech.ac.in`;
  const adminRightRes = await executeMockRequest('POST', '/auth/register', {
    name: 'Faculty Dean',
    email: adminRightEmail,
    role: 'admin',
    admin_code: config.adminRegistrationCode,
    password: 'AdminPassword123!',
    confirm_password: 'AdminPassword123!',
    terms: 'on'
  });
  if (adminRightRes.statusCode !== 302 || adminRightRes.headers['location'] !== '/' || !adminRightRes.session.user || adminRightRes.session.user.email !== adminRightEmail) {
    throw new Error(`Admin registration with right code failed. Status: ${adminRightRes.statusCode}, Location: ${adminRightRes.headers['location']}`);
  }
  console.log('PASS: Admin registered and logged in directly with correct code.');

  console.log('\n--- 11. Testing Server-side Validation with JS Disabled Simulation ---');
  // Simulating direct submission without any client-side JS executing
  const badDataRes = await executeMockRequest('POST', '/auth/register', {
    name: '123 Invalid!',
    email: 'not-an-email',
    role: 'superhero',
    password: 'short',
    confirm_password: 'wrong',
    terms: ''
  });
  if (badDataRes.statusCode !== 400) throw new Error('Server validation failed to catch invalid submission');
  console.log('PASS: Server validation completely blocks invalid submission without client JS.');

  console.log('\n=============================================');
  console.log('ALL REGISTRATION AND VALIDATION TESTS PASSED!');
  console.log('=============================================');
}

runRegistrationTests().catch((err) => {
  console.error('Test run FAILED:', err);
  process.exit(1);
});