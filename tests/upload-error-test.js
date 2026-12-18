const assert = require('assert');
const fs = require('fs');
const http = require('http');
const path = require('path');
const config = require('../src/config/env');
const db = require('../src/db/connection');

class SessionClient {
  constructor() {
    this.cookies = {};
  }

  saveCookies(headers) {
    const raw = headers['set-cookie'];
    if (!raw) return;
    const arr = Array.isArray(raw) ? raw : [raw];
    for (const item of arr) {
      const [kv] = item.split(';');
      const idx = kv.indexOf('=');
      if (idx > 0) this.cookies[kv.slice(0, idx).trim()] = kv.slice(idx + 1).trim();
    }
  }

  cookieHeader() {
    return Object.entries(this.cookies).map(([k, v]) => `${k}=${v}`).join('; ');
  }

  request(method, reqPath, headers = {}, body = null) {
    return new Promise((resolve, reject) => {
      const hdrs = { ...headers };
      const c = this.cookieHeader();
      if (c) hdrs['cookie'] = c;

      const req = http.request({
        hostname: '127.0.0.1',
        port: 3000,
        path: reqPath,
        method,
        headers: hdrs
      }, (res) => {
        this.saveCookies(res.headers);
        const chunks = [];
        res.on('data', chunk => chunks.push(chunk));
        res.on('end', () => resolve({
          statusCode: res.statusCode,
          headers: res.headers,
          body: Buffer.concat(chunks).toString('utf8')
        }));
      });
      req.on('error', reject);
      if (body) req.write(body);
      req.end();
    });
  }

  get(reqPath) {
    return this.request('GET', reqPath);
  }

  postForm(reqPath, fields) {
    const payload = new URLSearchParams(fields).toString();
    return this.request('POST', reqPath, {
      'Content-Type': 'application/x-www-form-urlencoded',
      'Content-Length': Buffer.byteLength(payload)
    }, Buffer.from(payload));
  }

  postMultipart(reqPath, fields, fileSpec, extraHeaders = {}) {
    const boundary = '----LearnHubErrTest' + Date.now() + Math.floor(Math.random() * 1000);
    const parts = [];
    for (const [k, v] of Object.entries(fields)) {
      parts.push(Buffer.from(
        `--${boundary}\r\nContent-Disposition: form-data; name="${k}"\r\n\r\n${v}\r\n`
      ));
    }
    if (fileSpec) {
      parts.push(Buffer.from(
        `--${boundary}\r\nContent-Disposition: form-data; name="${fileSpec.fieldname || 'file'}"; filename="${fileSpec.filename}"\r\nContent-Type: ${fileSpec.mimetype}\r\n\r\n`
      ));
      parts.push(fileSpec.buffer);
      parts.push(Buffer.from('\r\n'));
    }
    parts.push(Buffer.from(`--${boundary}--\r\n`));
    const payload = Buffer.concat(parts);

    return this.request('POST', reqPath, {
      ...extraHeaders,
      'Content-Type': `multipart/form-data; boundary=${boundary}`,
      'Content-Length': payload.length
    }, payload);
  }

  postOversizedStream(reqPath, fields, filePath, filename) {
    return new Promise((resolve, reject) => {
      const boundary = '----LearnHubBigStream' + Date.now();
      let pre = '';
      for (const [k, v] of Object.entries(fields)) {
        pre += `--${boundary}\r\nContent-Disposition: form-data; name="${k}"\r\n\r\n${v}\r\n`;
      }
      pre += `--${boundary}\r\nContent-Disposition: form-data; name="file"; filename="${filename}"\r\nContent-Type: application/pdf\r\n\r\n`;
      const post = `\r\n--${boundary}--\r\n`;
      const stat = fs.statSync(filePath);
      const totalLength = Buffer.byteLength(pre) + stat.size + Buffer.byteLength(post);

      const req = http.request({
        hostname: '127.0.0.1',
        port: 3000,
        path: reqPath,
        method: 'POST',
        headers: {
          cookie: this.cookieHeader(),
          'X-Requested-With': 'XMLHttpRequest',
          'Content-Type': `multipart/form-data; boundary=${boundary}`,
          'Content-Length': totalLength
        }
      }, (res) => {
        const chunks = [];
        res.on('data', c => chunks.push(c));
        res.on('end', () => resolve({
          statusCode: res.statusCode,
          headers: res.headers,
          body: Buffer.concat(chunks).toString('utf8')
        }));
      });
      req.on('error', reject);
      req.write(pre);
      const rs = fs.createReadStream(filePath);
      rs.on('data', chunk => {
        if (!req.write(chunk)) {
          rs.pause();
          req.once('drain', () => rs.resume());
        }
      });
      rs.on('end', () => {
        req.write(post);
        req.end();
      });
    });
  }

  extractCsrf(html) {
    const m = html.match(/name="_csrf"\s+value="([^"]+)"/);
    if (!m) throw new Error('CSRF token missing in HTML');
    return m[1];
  }
}

async function run() {
  console.log('=== RUNNING UPLOAD ERROR & XHR REGRESSION SUITE ===\n');

  // 1. Static verification of public/js/upload.js FormData timing fix
  const uploadJsSrc = fs.readFileSync(path.resolve(__dirname, '../public/js/upload.js'), 'utf8');
  const formDataPos = uploadJsSrc.indexOf('new FormData(form)');
  const disabledPos = uploadJsSrc.indexOf('el.disabled = true');
  assert.ok(formDataPos > 0 && disabledPos > formDataPos, 'new FormData(form) MUST run BEFORE disabling form controls!');
  assert.ok(!uploadJsSrc.includes('Upload failed. Please check your form and try again.'), 'Generic fallback message should not exist');
  console.log('PASS: upload.js constructs FormData before disabling form controls.');

  const subject = db.prepare('SELECT id, name FROM subjects LIMIT 1').get();
  assert.ok(subject, 'Subject required in DB');

  const uploadsBefore = new Set(fs.readdirSync(config.uploadDir));
  const maxIdBefore = db.prepare('SELECT MAX(id) AS m FROM materials').get().m || 0;

  const teacher = new SessionClient();
  const student = new SessionClient();
  const admin = new SessionClient();

  try {
    // Register Teacher ("prachi" scenario)
    const tRegPage = await teacher.get('/auth/register');
    const tEmail = `prachi_test_${Date.now()}@kletech.ac.in`;
    await teacher.postForm('/auth/register', {
      _csrf: teacher.extractCsrf(tRegPage.body),
      name: 'Prachi Upload Test',
      email: tEmail,
      role: 'teacher',
      password: 'TeacherPass2026!',
      confirm_password: 'TeacherPass2026!',
      terms: 'on'
    });

    // Register Student
    const sRegPage = await student.get('/auth/register');
    const sEmail = `student_errtest_${Date.now()}@kletech.ac.in`;
    await student.postForm('/auth/register', {
      _csrf: student.extractCsrf(sRegPage.body),
      name: 'Student Upload Guard',
      email: sEmail,
      role: 'student',
      password: 'StudentPass2026!',
      confirm_password: 'StudentPass2026!',
      terms: 'on'
    });

    // Login Admin
    const aLoginPage = await admin.get('/auth/login');
    await admin.postForm('/auth/login', {
      _csrf: admin.extractCsrf(aLoginPage.body),
      email: config.adminEmail,
      password: config.adminPassword
    });

    const uploadPage = await teacher.get('/upload');
    assert.strictEqual(uploadPage.statusCode, 200);
    const csrf = teacher.extractCsrf(uploadPage.body);

    const smallPdf = Buffer.concat([Buffer.from('%PDF-1.4\n'), Buffer.alloc(180 * 1024, 'P'), Buffer.from('\n%%EOF\n')]);

    // 2. Valid XHR teacher upload matching prompt scenario
    const okRes = await teacher.postMultipart('/upload', {
      _csrf: csrf,
      title: 'process synchronization',
      subject_id: String(subject.id),
      semester: '4',
      topic: 'Semaphores',
      description: 'qwsert'
    }, {
      fieldname: 'file',
      filename: 'OSPP_SEE_Certificate.pdf',
      mimetype: 'application/pdf',
      buffer: smallPdf
    }, { 'X-Requested-With': 'XMLHttpRequest' });

    assert.strictEqual(okRes.statusCode, 200, `Expected 200 for valid XHR upload, got ${okRes.statusCode}: ${okRes.body}`);
    const okJson = JSON.parse(okRes.body);
    assert.strictEqual(okJson.success, true);
    assert.strictEqual(okJson.redirect, '/my-uploads');

    const inserted = db.prepare('SELECT * FROM materials WHERE id > ? ORDER BY id DESC LIMIT 1').get(maxIdBefore);
    assert.ok(inserted, 'Uploaded material row not inserted');
    assert.strictEqual(inserted.title, 'process synchronization');
    assert.strictEqual(inserted.status, 'pending');
    assert.ok(fs.existsSync(path.join(config.uploadDir, inserted.file_path)), 'Uploaded PDF file missing in uploads/');

    const myUploads = await teacher.get('/my-uploads');
    assert.strictEqual(myUploads.statusCode, 200);
    assert.ok(myUploads.body.includes('Uploaded. It will be visible to students after admin approval.'));
    assert.ok(myUploads.body.includes('process synchronization'));
    assert.ok(myUploads.body.includes('Pending'));
    console.log('PASS: Valid teacher upload saved as pending, stored in uploads/, and visible in My uploads.');

    // 3. Missing CSRF token -> specific 403 JSON & non-orphan file check
    const filesPreCsrf = fs.readdirSync(config.uploadDir).length;
    const missingCsrfRes = await teacher.postMultipart('/upload', {
      title: 'Missing CSRF Check',
      subject_id: String(subject.id),
      semester: '4',
      topic: 'Locks',
      description: 'desc'
    }, {
      fieldname: 'file',
      filename: 'test.pdf',
      mimetype: 'application/pdf',
      buffer: smallPdf
    }, { 'X-Requested-With': 'XMLHttpRequest' });
    assert.strictEqual(missingCsrfRes.statusCode, 403);
    const csrfJson = JSON.parse(missingCsrfRes.body);
    assert.ok(csrfJson.error.includes('security token'), `Unexpected CSRF error: ${csrfJson.error}`);
    assert.strictEqual(fs.readdirSync(config.uploadDir).length, filesPreCsrf, 'Orphan file left after CSRF failure!');
    console.log('PASS: Missing CSRF token returned 403 JSON with specific message and zero orphan files.');

    // 4. Missing subject -> specific 400 JSON & preserved values on form POST
    const missingSubXhr = await teacher.postMultipart('/upload', {
      _csrf: csrf,
      title: 'Missing Subject Title',
      subject_id: '',
      semester: '4',
      topic: 'Memory',
      description: 'keep me typed'
    }, {
      fieldname: 'file',
      filename: 'test.pdf',
      mimetype: 'application/pdf',
      buffer: smallPdf
    }, { 'X-Requested-With': 'XMLHttpRequest' });
    assert.strictEqual(missingSubXhr.statusCode, 400);
    const subJson = JSON.parse(missingSubXhr.body);
    assert.strictEqual(subJson.errors.subject_id, 'Select a subject.');
    assert.strictEqual(fs.readdirSync(config.uploadDir).length, filesPreCsrf, 'Orphan file left after missing subject!');

    const missingSubForm = await teacher.postMultipart('/upload', {
      _csrf: csrf,
      title: 'Preserved Title On Error',
      subject_id: '',
      semester: '4',
      topic: 'Memory',
      description: 'keep description text'
    }, {
      fieldname: 'file',
      filename: 'test.pdf',
      mimetype: 'application/pdf',
      buffer: smallPdf
    });
    assert.strictEqual(missingSubForm.statusCode, 400);
    assert.ok(missingSubForm.body.includes('Select a subject.'));
    assert.ok(missingSubForm.body.includes('Preserved Title On Error'));
    assert.ok(missingSubForm.body.includes('keep description text'));
    assert.ok(missingSubForm.body.includes('Please reattach your file before submitting again.'));
    assert.strictEqual(fs.readdirSync(config.uploadDir).length, filesPreCsrf, 'Orphan file left after form validation failure!');
    console.log('PASS: Missing subject returned specific field error, preserved typed inputs, and left no orphan file.');

    // 5. Disallowed file type -> specific error & zero orphan
    const badTypeRes = await teacher.postMultipart('/upload', {
      _csrf: csrf,
      title: 'Script Attachment',
      subject_id: String(subject.id),
      semester: '4',
      topic: 'Shell',
      description: 'bad type'
    }, {
      fieldname: 'file',
      filename: 'script.sh',
      mimetype: 'text/x-sh',
      buffer: Buffer.from('#!/bin/sh\necho hi\n')
    }, { 'X-Requested-With': 'XMLHttpRequest' });
    assert.strictEqual(badTypeRes.statusCode, 400);
    const badTypeJson = JSON.parse(badTypeRes.body);
    assert.ok(badTypeJson.errors.file.includes('File type not allowed'), `Unexpected bad-type message: ${badTypeJson.errors.file}`);
    assert.strictEqual(fs.readdirSync(config.uploadDir).length, filesPreCsrf, 'Orphan file left after disallowed type!');
    console.log('PASS: Disallowed file type rejected with specific message and zero orphan files.');

    // 6. Fake PDF (non-PDF bytes) -> magic-byte rejection & zero orphan
    const fakePdfRes = await teacher.postMultipart('/upload', {
      _csrf: csrf,
      title: 'Fake PDF Payload',
      subject_id: String(subject.id),
      semester: '4',
      topic: 'Security',
      description: 'mz header'
    }, {
      fieldname: 'file',
      filename: 'malicious.pdf',
      mimetype: 'application/pdf',
      buffer: Buffer.from('MZ\x90\x00\x03\x00\x00\x00not a real pdf binary')
    }, { 'X-Requested-With': 'XMLHttpRequest' });
    assert.strictEqual(fakePdfRes.statusCode, 400);
    const fakePdfJson = JSON.parse(fakePdfRes.body);
    assert.ok(fakePdfJson.errors.file.includes('File content signature does not match'), `Unexpected magic error: ${fakePdfJson.errors.file}`);
    assert.strictEqual(fs.readdirSync(config.uploadDir).length, filesPreCsrf, 'Orphan file left after fake PDF!');
    console.log('PASS: Fake .pdf with non-PDF bytes rejected cleanly with zero orphan files.');

    // 7. Oversized file (>500 MB) -> LIMIT_FILE_SIZE & zero orphan
    const scratchDir = path.resolve(__dirname, '../scratch');
    fs.mkdirSync(scratchDir, { recursive: true });
    const bigPath = path.join(scratchDir, 'oversized_errtest.pdf');
    {
      const fd = fs.openSync(bigPath, 'w');
      fs.writeSync(fd, Buffer.from('%PDF-1.4\n'), 0, 9, 0);
      fs.writeSync(fd, Buffer.from('\n%%EOF\n'), 0, 7, 501 * 1024 * 1024);
      fs.closeSync(fd);
    }
    try {
      const bigRes = await teacher.postOversizedStream('/upload', {
        _csrf: csrf,
        title: 'Oversized Upload Check',
        subject_id: String(subject.id),
        semester: '4',
        topic: 'Storage'
      }, bigPath, 'huge.pdf');
      assert.strictEqual(bigRes.statusCode, 400);
      const bigJson = JSON.parse(bigRes.body);
      assert.ok(bigJson.errors.file.includes('File is larger than'), `Unexpected size error: ${bigJson.errors.file}`);
      assert.strictEqual(fs.readdirSync(config.uploadDir).length, filesPreCsrf, 'Orphan file left after oversized upload!');
      console.log('PASS: Oversized file rejected cleanly with specific message and zero orphan files.');
    } finally {
      if (fs.existsSync(bigPath)) fs.unlinkSync(bigPath);
    }

    // 8. Student 403 on GET & POST /upload
    assert.strictEqual((await student.get('/upload')).statusCode, 403);
    const studentPost = await student.postMultipart('/upload', {
      _csrf: student.extractCsrf((await student.get('/browse')).body || '<input name="_csrf" value="x">'),
      title: 'Unauthorized',
      subject_id: String(subject.id),
      semester: '4',
      topic: 'Forbidden'
    }, {
      fieldname: 'file',
      filename: 'denied.pdf',
      mimetype: 'application/pdf',
      buffer: smallPdf
    });
    assert.strictEqual(studentPost.statusCode, 403);
    assert.strictEqual(fs.readdirSync(config.uploadDir).length, filesPreCsrf, 'Student POST left file in uploads!');
    console.log('PASS: Student blocked with 403 on GET and POST /upload with zero files written.');

    // 9. Admin sees item in moderation queue, approves it, and student sees it on /browse
    const adminPending = await admin.get('/admin?tab=pending');
    assert.strictEqual(adminPending.statusCode, 200);
    assert.ok(adminPending.body.includes('process synchronization'), 'Teacher upload missing from Admin moderation queue');

    const approveRes = await admin.postForm(`/admin/materials/${inserted.id}/approve`, {
      _csrf: admin.extractCsrf(adminPending.body)
    });
    assert.strictEqual(approveRes.statusCode, 302);

    const studentBrowse = await student.get('/browse?semester=4');
    assert.strictEqual(studentBrowse.statusCode, 200);
    assert.ok(studentBrowse.body.includes('process synchronization'), 'Approved material missing from student /browse');
    console.log('PASS: Admin moderated & approved pending upload, making it visible to students.');
  } finally {
    // Cleanup rows & files added during this test
    const addedRows = db.prepare('SELECT id, file_path FROM materials WHERE id > ?').all(maxIdBefore);
    for (const r of addedRows) {
      db.prepare('DELETE FROM materials WHERE id = ?').run(r.id);
      const p = path.join(config.uploadDir, path.basename(r.file_path || ''));
      if (r.file_path && fs.existsSync(p)) fs.unlinkSync(p);
    }
    const uploadsAfter = fs.readdirSync(config.uploadDir);
    for (const f of uploadsAfter) {
      if (!uploadsBefore.has(f)) {
        const p = path.join(config.uploadDir, f);
        if (fs.existsSync(p)) fs.unlinkSync(p);
      }
    }
  }

  console.log('\n======================================================');
  console.log('ALL UPLOAD ERROR & REGRESSION TESTS PASSED!');
  console.log('======================================================');
}

run().catch((err) => {
  console.error('\nUPLOAD ERROR TEST FAILED:', err);
  process.exit(1);
});
