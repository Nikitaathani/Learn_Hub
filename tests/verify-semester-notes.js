const assert = require('assert');
const fs = require('fs');
const http = require('http');
const path = require('path');
const db = require('../src/db/connection');
const { importNotes } = require('../src/db/import-notes');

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
        const buffer = Buffer.concat(chunks);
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
          buffer,
          body: buffer.toString('utf8')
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
  const m = html.match(/name="_csrf"\s+value="([^"]+)"/i) || html.match(/name="csrf-token"\s+content="([^"]+)"/i);
  if (!m) throw new Error('CSRF token not found in HTML');
  return m[1];
}

async function run() {
  const semArg = parseInt(process.argv[2], 10);
  const expectedFiles = parseInt(process.argv[3], 10);
  const codesArg = (process.argv[4] || '').split(',').map(s => s.trim()).filter(Boolean);

  if (!semArg || semArg < 1 || semArg > 8 || !expectedFiles || codesArg.length === 0) {
    console.error('Usage: node tests/verify-semester-notes.js <semester> <expectedCount> <CODE1,CODE2,...>');
    process.exit(1);
  }

  const semLabel = `sem${semArg}`;
  console.log(`\n=== VERIFYING SEMESTER ${semArg} NOTES & ACCESS CONTROL ===`);

  // 1. Verify idempotent re-import produces 0 imported, expectedFiles skippedDuplicate, 0 failed
  const rerun = await importNotes({ semesterFilter: semLabel, quiet: true });
  assert.strictEqual(rerun.imported, 0, `Expected 0 new imports on re-run for ${semLabel}, got ${rerun.imported}`);
  assert.strictEqual(rerun.skippedDuplicate, expectedFiles, `Expected ${expectedFiles} duplicates on re-run for ${semLabel}, got ${rerun.skippedDuplicate}`);
  assert.strictEqual(rerun.skippedUnknownSubject.length, 0, `Unexpected unknown codes: ${rerun.skippedUnknownSubject.join(', ')}`);
  assert.strictEqual(rerun.failed.length, 0, `Unexpected failures: ${JSON.stringify(rerun.failed)}`);
  console.log(`PASS: Re-running import for ${semLabel} skipped all ${expectedFiles} duplicates cleanly.`);

  // 2. Spot-check PDFs on disk inside notes/semN/<CODE>/
  const semRoot = path.resolve(__dirname, `../notes/${semLabel}`);
  const diskPdfs = [];
  for (const code of codesArg) {
    const codeDir = path.join(semRoot, code);
    assert.ok(fs.existsSync(codeDir), `Missing directory: ${codeDir}`);
    const pdfs = fs.readdirSync(codeDir).filter(f => f.endsWith('.pdf'));
    assert.ok(pdfs.length >= 4, `Expected at least 4 PDFs for ${semLabel}/${code}, found ${pdfs.length}`);
    for (const f of pdfs) {
      diskPdfs.push(path.join(codeDir, f));
    }
  }
  assert.strictEqual(diskPdfs.length, expectedFiles, `Expected ${expectedFiles} PDFs on disk under notes/${semLabel}, found ${diskPdfs.length}`);

  // Spot-check first, middle, and last PDFs on disk for %PDF header, page tree, and size > 1500 bytes
  const spotIndices = [0, Math.floor(diskPdfs.length / 2), diskPdfs.length - 1];
  for (const idx of spotIndices) {
    const filePath = diskPdfs[idx];
    const buf = fs.readFileSync(filePath);
    assert.ok(buf.length > 1500, `Spot-check PDF too small (${buf.length} bytes): ${filePath}`);
    assert.strictEqual(buf.subarray(0, 4).toString('utf8'), '%PDF', `Invalid PDF magic header in ${filePath}`);
    assert.ok(buf.includes('/Type /Pages'), `Missing PDF page catalog in ${filePath}`);
    assert.ok(buf.includes('%%EOF'), `Missing PDF EOF marker in ${filePath}`);
    console.log(`SPOT-CHECK PASS: ${path.relative(process.cwd(), filePath)} (${buf.length} bytes, valid PDF)`);
  }

  // 3. Check DB approved materials for semester N cover all expected subject codes
  const rows = db.prepare(`
    SELECT m.*, s.code AS subject_code
    FROM materials m
    JOIN subjects s ON m.subject_id = s.id
    WHERE m.semester = ? AND m.status = 'approved' AND m.material_type = 'notes' AND m.content_hash IS NOT NULL
    ORDER BY m.id ASC
  `).all(semArg);
  const dbCodes = new Set(rows.map(r => r.subject_code));
  for (const code of codesArg) {
    assert.ok(dbCodes.has(code), `Missing approved DB materials for ${semLabel} subject ${code}`);
  }
  assert.ok(rows.length >= expectedFiles, `Expected at least ${expectedFiles} approved DB materials for semester ${semArg}, found ${rows.length}`);

  const sampleRow = rows[0];

  // 4. Guest checks
  for (const p of [`/browse?semester=${semArg}`, `/materials/${sampleRow.id}`, `/materials/${sampleRow.id}/view`, `/materials/${sampleRow.id}/download`]) {
    const guestRes = await request('GET', p);
    assert.strictEqual(guestRes.statusCode, 302, `Expected 302 redirect for guest on ${p}, got ${guestRes.statusCode}`);
  }

  // 5. Register a student and test browse, detail, view, download
  const regPage = await request('GET', '/auth/register');
  const studentEmail = `student_sem${semArg}_${Date.now()}@kletech.ac.in`;
  const regRes = await request(
    'POST',
    '/auth/register',
    { Cookie: cookieHeader(regPage.cookies) },
    {
      _csrf: extractCsrf(regPage.body),
      name: 'Semester Note Verifier',
      email: studentEmail,
      role: 'student',
      password: 'StudentPass2026!',
      confirm_password: 'StudentPass2026!',
      terms: 'on'
    }
  );
  assert.strictEqual(regRes.statusCode, 302, `Register expected 302, got ${regRes.statusCode}`);
  const cookies = { ...regPage.cookies, ...regRes.cookies };

  const browseRes = await request('GET', `/browse?semester=${semArg}`, { Cookie: cookieHeader(cookies) });
  assert.strictEqual(browseRes.statusCode, 200);
  const subjectNames = db.prepare(`
    SELECT code, name FROM subjects WHERE code IN (${codesArg.map(() => '?').join(',')})
  `).all(...codesArg);
  for (const sub of subjectNames) {
    assert.ok(browseRes.body.includes(sub.name), `Browse page for sem ${semArg} missing subject ${sub.code} (${sub.name})`);
  }
  assert.ok(browseRes.body.includes(`/materials/${sampleRow.id}/view`), 'Browse card missing View button');
  assert.ok(browseRes.body.includes(`/materials/${sampleRow.id}/download`), 'Browse card missing Download button');

  const viewRes = await request('GET', `/materials/${sampleRow.id}/view`, { Cookie: cookieHeader(cookies) });
  assert.strictEqual(viewRes.statusCode, 200);
  assert.ok((viewRes.headers['content-disposition'] || '').startsWith('inline'), 'View must send inline disposition');
  assert.strictEqual(viewRes.headers['x-content-type-options'], 'nosniff', 'View must send nosniff');
  assert.strictEqual(viewRes.buffer.subarray(0, 4).toString('utf8'), '%PDF');

  const dlRes = await request('GET', `/materials/${sampleRow.id}/download`, { Cookie: cookieHeader(cookies) });
  assert.strictEqual(dlRes.statusCode, 200);
  assert.ok((dlRes.headers['content-disposition'] || '').startsWith('attachment; filename="'), 'Download must send attachment disposition');
  assert.strictEqual(dlRes.headers['x-content-type-options'], 'nosniff', 'Download must send nosniff');
  assert.strictEqual(dlRes.buffer.subarray(0, 4).toString('utf8'), '%PDF');

  console.log(`PASS: Semester ${semArg} browse, View (inline), and Download (attachment) verified as logged-in student.`);
}

run().catch((err) => {
  console.error('\nSEMESTER VERIFICATION FAILED:', err);
  process.exit(1);
});
