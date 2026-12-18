const fs = require('fs');
const path = require('path');
const http = require('http');
const assert = require('assert');
const db = require('../src/db/connection');
const config = require('../src/config/env');
const { importNotes } = require('../src/db/import-notes');
const { safeDeleteFile } = require('../src/middleware/upload');

const BASE_URL = 'http://localhost:3000';

function request(method, reqPath, headers = {}, body = null) {
  return new Promise((resolve, reject) => {
    const url = new URL(reqPath, BASE_URL);
    const reqHeaders = { ...headers };
    let postData = body;
    if (body && typeof body === 'object' && !(body instanceof Buffer)) {
      postData = new URLSearchParams(body).toString();
      reqHeaders['Content-Type'] = 'application/x-www-form-urlencoded';
      reqHeaders['Content-Length'] = Buffer.byteLength(postData);
    }

    const req = http.request(url, { method, headers: reqHeaders }, (res) => {
      const chunks = [];
      res.on('data', (c) => chunks.push(c));
      res.on('end', () => {
        const buf = Buffer.concat(chunks);
        const cookies = {};
        const setCookie = res.headers['set-cookie'];
        if (setCookie) {
          setCookie.forEach((c) => {
            const parts = c.split(';')[0].split('=');
            cookies[parts[0]] = parts.slice(1).join('=');
          });
        }
        resolve({
          statusCode: res.statusCode,
          headers: res.headers,
          cookies,
          buffer: buf,
          body: buf.toString('utf8')
        });
      });
    });
    req.on('error', reject);
    if (postData) req.write(postData);
    req.end();
  });
}

function cookieHeader(cookies) {
  return Object.entries(cookies).map(([k, v]) => `${k}=${v}`).join('; ');
}

function extractCsrf(html) {
  const m = html.match(/name="_csrf"\s+value="([^"]+)"/) || html.match(/value="([^"]+)"\s+name="_csrf"/);
  return m ? m[1] : '';
}

async function run() {
  console.log('=== STARTING NOTES IMPORT & SEMESTER 1 ACCESS TESTS ===\n');

  // 1. Test idempotency and unknown subject skipping on isolated temp notes dir
  console.log('1. Testing importNotes idempotency, unknown subject skipping & validation...');
  const tempRoot = path.resolve(__dirname, '../scratch/test-import-notes');
  fs.rmSync(tempRoot, { recursive: true, force: true });
  fs.mkdirSync(path.join(tempRoot, 'sem1/UNKNOWN_SUBJ'), { recursive: true });
  fs.mkdirSync(path.join(tempRoot, 'sem1/MATH'), { recursive: true });

  // Unknown subject file
  fs.writeFileSync(
    path.join(tempRoot, 'sem1/UNKNOWN_SUBJ/01-ignored.pdf'),
    Buffer.from('%PDF-1.4\nIgnored unknown subject')
  );

  // Bad magic-byte file disguised as PDF
  fs.writeFileSync(
    path.join(tempRoot, 'sem1/MATH/01-fake-binary.pdf'),
    Buffer.from('MZ\x90\x00This is not a valid PDF')
  );

  // Unique valid PDF so hash does not collide with real sem1 notes
  const uniquePdf = Buffer.from(`%PDF-1.4\nUnique import test payload ${Date.now()}`);
  const testSlug = `99-temp-import-test-${Date.now()}.pdf`;
  fs.writeFileSync(path.join(tempRoot, 'sem1/MATH', testSlug), uniquePdf);

  const uploadsBefore = fs.readdirSync(config.uploadDir).length;
  const run1 = await importNotes({ notesRoot: tempRoot, semesterFilter: 'sem1', quiet: true });

  assert.strictEqual(run1.imported, 1, `Expected 1 imported, got ${run1.imported}`);
  assert.strictEqual(run1.skippedDuplicate, 0, `Expected 0 duplicates, got ${run1.skippedDuplicate}`);
  assert.ok(run1.skippedUnknownSubject.includes('sem1/UNKNOWN_SUBJ'), 'Expected sem1/UNKNOWN_SUBJ in skippedUnknownSubject');
  assert.strictEqual(run1.failed.length, 1, 'Expected fake binary PDF to fail validation');

  const uploadsAfter1 = fs.readdirSync(config.uploadDir).length;
  assert.strictEqual(uploadsAfter1, uploadsBefore + 1, 'Only 1 valid file should be copied into uploads/');

  // Check inserted DB row metadata
  const insertedRow = db.prepare('SELECT * FROM materials WHERE original_filename = ?').get(testSlug);
  assert.ok(insertedRow, 'Imported material row missing in DB');
  assert.strictEqual(insertedRow.status, 'approved', 'Imported note must be approved');
  assert.strictEqual(insertedRow.material_type, 'notes', 'material_type must be notes');
  assert.strictEqual(insertedRow.semester, 1, 'semester must be 1');
  const adminRow = db.prepare('SELECT id FROM users WHERE LOWER(email) = LOWER(?)').get(config.adminEmail);
  assert.strictEqual(insertedRow.uploaded_by, adminRow.id, 'uploaded_by must match ADMIN_EMAIL user');

  // Re-run import: must be idempotent
  const run2 = await importNotes({ notesRoot: tempRoot, semesterFilter: 'sem1', quiet: true });
  assert.strictEqual(run2.imported, 0, 'Re-run must not import duplicates');
  assert.strictEqual(run2.skippedDuplicate, 1, 'Re-run must count 1 skipped duplicate');
  assert.strictEqual(fs.readdirSync(config.uploadDir).length, uploadsAfter1, 'Re-run must not write duplicate file to uploads/');

  // Clean up test temp artifacts
  safeDeleteFile(path.join(config.uploadDir, insertedRow.file_path));
  db.prepare('DELETE FROM materials WHERE id = ?').run(insertedRow.id);
  fs.rmSync(tempRoot, { recursive: true, force: true });
  console.log('PASS: importNotes skipped unknown subjects, rejected bad magic bytes, and enforced idempotency.');

  // 2. Test real sem1 imported notes & student access control via HTTP
  console.log('\n2. Testing real Semester 1 notes visibility, view & download access control...');
  const sem1Notes = db.prepare(`
    SELECT m.*, s.code AS subject_code
    FROM materials m
    JOIN subjects s ON m.subject_id = s.id
    WHERE m.semester = 1 AND m.status = 'approved' AND m.material_type = 'notes' AND m.content_hash IS NOT NULL
    ORDER BY m.id ASC
  `).all();
  assert.ok(sem1Notes.length >= 14, `Expected at least 14 approved Semester 1 notes, found ${sem1Notes.length}`);

  const sampleNote = sem1Notes[0];

  // Guest access checks (must redirect to login)
  for (const guestPath of ['/browse?semester=1', '/materials/search?q=Calculus', `/materials/${sampleNote.id}`, `/materials/${sampleNote.id}/view`, `/materials/${sampleNote.id}/download`]) {
    const guestRes = await request('GET', guestPath);
    assert.strictEqual(guestRes.statusCode, 302, `Guest on ${guestPath} expected 302, got ${guestRes.statusCode}`);
    assert.ok(guestRes.headers['location'].startsWith('/login?next='), `Guest on ${guestPath} must redirect to /login?next=...`);
  }
  console.log('PASS: Guests are redirected to login for browse, search, detail, view, and download.');

  // Register a student (logs in directly)
  const regPage = await request('GET', '/auth/register');
  const studentEmail = `student_notes_${Date.now()}@kletech.ac.in`;
  const regRes = await request(
    'POST',
    '/auth/register',
    { Cookie: cookieHeader(regPage.cookies) },
    {
      _csrf: extractCsrf(regPage.body),
      name: 'Semester One Student',
      email: studentEmail,
      role: 'student',
      password: 'StudentPass2026!',
      confirm_password: 'StudentPass2026!',
      terms: 'on'
    }
  );
  assert.strictEqual(regRes.statusCode, 302);
  const studentCookies = { ...regPage.cookies, ...regRes.cookies };

  // Browse Semester 1 as student (View button appears before Download button)
  const browseSem1 = await request('GET', '/browse?semester=1', { Cookie: cookieHeader(studentCookies) });
  assert.strictEqual(browseSem1.statusCode, 200);
  assert.ok(browseSem1.body.includes('Differential Calculus and Limits'), 'MATH unit missing on /browse?semester=1');
  assert.ok(browseSem1.body.includes('Number Systems and Binary Arithmetic'), 'DDCO unit missing on /browse?semester=1');
  assert.ok(browseSem1.body.includes('Programming Basics and Control Flow'), 'OOP unit missing on /browse?semester=1');
  const viewIdx = browseSem1.body.indexOf(`/materials/${sampleNote.id}/view`);
  const dlIdx = browseSem1.body.indexOf(`/materials/${sampleNote.id}/download`);
  assert.ok(viewIdx !== -1 && dlIdx !== -1 && viewIdx < dlIdx, 'View option must appear first, beside Download');

  // Search as student
  const searchRes = await request('GET', '/materials/search?q=Karnaugh', { Cookie: cookieHeader(studentCookies) });
  assert.strictEqual(searchRes.statusCode, 200);
  assert.ok(searchRes.body.includes('Karnaugh Maps and Simplification'), 'Search failed to return approved DDCO note');
  assert.ok(searchRes.body.includes('/view'), 'Search card missing View button');

  // View inline as student
  const viewRes = await request('GET', `/materials/${sampleNote.id}/view`, { Cookie: cookieHeader(studentCookies) });
  assert.strictEqual(viewRes.statusCode, 200, `Expected 200 viewing note ${sampleNote.id}, got ${viewRes.statusCode}`);
  assert.ok((viewRes.headers['content-disposition'] || '').startsWith('inline'), 'View route must serve inline');
  assert.strictEqual(viewRes.headers['x-content-type-options'], 'nosniff', 'View route must set nosniff');
  assert.strictEqual(viewRes.headers['content-type'], 'application/pdf', 'View route must set application/pdf');
  assert.strictEqual(viewRes.buffer.subarray(0, 4).toString('utf8'), '%PDF', 'Viewed file is not a valid PDF');

  // Download as student
  const downloadRes = await request('GET', `/materials/${sampleNote.id}/download`, { Cookie: cookieHeader(studentCookies) });
  assert.strictEqual(downloadRes.statusCode, 200, `Expected 200 downloading note ${sampleNote.id}, got ${downloadRes.statusCode}`);
  assert.ok((downloadRes.headers['content-disposition'] || '').startsWith('attachment; filename="'), 'Download route must serve attachment');
  assert.strictEqual(downloadRes.headers['x-content-type-options'], 'nosniff', 'Download route must set nosniff');
  assert.strictEqual(downloadRes.buffer.subarray(0, 4).toString('utf8'), '%PDF', 'Downloaded file is not a valid PDF');
  console.log('PASS: Student can browse, search, view inline, and download all Semester 1 notes cleanly.');

  // 3. Test real Semester 2 notes, idempotency, pending access block, non-inline .docx handling & traversal protection
  console.log('\n3. Testing Semester 2 notes, importer idempotency, view/download headers, and security...');
  const sem2Res = await importNotes({ semesterFilter: 'sem2', quiet: true });
  assert.strictEqual(sem2Res.imported, 0, 'sem2 re-import must not create duplicates');
  assert.strictEqual(sem2Res.skippedDuplicate, 20, `Expected 20 skipped sem2 duplicates, got ${sem2Res.skippedDuplicate}`);
  assert.strictEqual(sem2Res.failed.length, 0, 'sem2 re-import must have 0 failures');

  const sem2Notes = db.prepare(`
    SELECT m.*, s.code AS subject_code
    FROM materials m
    JOIN subjects s ON m.subject_id = s.id
    WHERE m.semester = 2 AND m.status = 'approved' AND m.material_type = 'notes' AND m.content_hash IS NOT NULL
    ORDER BY m.id ASC
  `).all();
  assert.ok(sem2Notes.length >= 20, `Expected at least 20 approved Semester 2 notes, found ${sem2Notes.length}`);

  const browseSem2 = await request('GET', '/browse?semester=2', { Cookie: cookieHeader(studentCookies) });
  assert.strictEqual(browseSem2.statusCode, 200);
  for (const titleCheck of [
    'Second Order Linear Odes',
    'Quantum Mechanics and Matter Waves',
    'Asymptotic Analysis and Arrays',
    'Dc Circuits Ohms and Kirchhoff Laws',
    'Principles of Technical Writing'
  ]) {
    assert.ok(browseSem2.body.includes(titleCheck), `Missing Semester 2 note on /browse?semester=2: ${titleCheck}`);
  }
  const sem2Note = sem2Notes[0];
  const sem2Detail = await request('GET', `/materials/${sem2Note.id}`, { Cookie: cookieHeader(studentCookies) });
  assert.strictEqual(sem2Detail.statusCode, 200);
  const dViewIdx = sem2Detail.body.indexOf(`/materials/${sem2Note.id}/view`);
  const dDlIdx = sem2Detail.body.indexOf(`/materials/${sem2Note.id}/download`);
  assert.ok(dViewIdx !== -1 && dDlIdx !== -1 && dViewIdx < dDlIdx, 'Detail page must show View beside Download');

  const sem2View = await request('GET', `/materials/${sem2Note.id}/view`, { Cookie: cookieHeader(studentCookies) });
  assert.strictEqual(sem2View.statusCode, 200);
  assert.ok((sem2View.headers['content-disposition'] || '').startsWith('inline'), 'Sem 2 View must be inline');
  assert.strictEqual(sem2View.buffer.subarray(0, 4).toString('utf8'), '%PDF');

  const sem2Dl = await request('GET', `/materials/${sem2Note.id}/download`, { Cookie: cookieHeader(studentCookies) });
  assert.strictEqual(sem2Dl.statusCode, 200);
  assert.ok((sem2Dl.headers['content-disposition'] || '').startsWith('attachment; filename="'), 'Sem 2 Download must be attachment');

  // Create temp pending PDF & approved DOCX to verify student blocks & hidden View button
  const tempDocxName = `test-docx-${Date.now()}.docx`;
  const tempPendingName = `test-pending-${Date.now()}.pdf`;
  fs.writeFileSync(path.join(config.uploadDir, tempDocxName), Buffer.from([0x50, 0x4b, 0x03, 0x04, 0x00, 0x00]));
  fs.writeFileSync(path.join(config.uploadDir, tempPendingName), Buffer.from('%PDF-1.4\n'));
  const subjId = sem2Note.subject_id;
  const docxInsert = db.prepare(`
    INSERT INTO materials (title, subject_id, topic, semester, description, file_path, original_filename, file_extension, mime_type, file_size, material_type, status, uploaded_by, reviewed_by)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'notes', 'approved', ?, ?)
  `).run('Temp Sem2 Docx Check', subjId, 'Docx Check', 2, 'Testing docx non-viewable', tempDocxName, 'temp-check.docx', 'docx', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', 6, adminRow.id, adminRow.id);
  const pendingInsert = db.prepare(`
    INSERT INTO materials (title, subject_id, topic, semester, description, file_path, original_filename, file_extension, mime_type, file_size, material_type, status, uploaded_by)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'notes', 'pending', ?)
  `).run('Temp Pending Secret Note', subjId, 'Pending Check', 2, 'Hidden pending material', tempPendingName, 'pending-secret.pdf', 'pdf', 'application/pdf', 9, adminRow.id);
  const rejectedInsert = db.prepare(`
    INSERT INTO materials (title, subject_id, topic, semester, description, file_path, original_filename, file_extension, mime_type, file_size, material_type, status, rejection_reason, uploaded_by, reviewed_by)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'notes', 'rejected', 'Out of date', ?, ?)
  `).run('Temp Rejected Secret Note', subjId, 'Rejected Check', 2, 'Hidden rejected material', tempPendingName, 'rejected-secret.pdf', 'pdf', 'application/pdf', 9, adminRow.id, adminRow.id);

  try {
    const docxDetail = await request('GET', `/materials/${docxInsert.lastInsertRowid}`, { Cookie: cookieHeader(studentCookies) });
    assert.strictEqual(docxDetail.statusCode, 200);
    assert.ok(!docxDetail.body.includes(`/materials/${docxInsert.lastInsertRowid}/view`), 'View button must be hidden for .docx');
    assert.ok(docxDetail.body.includes(`/materials/${docxInsert.lastInsertRowid}/download`), 'Download button must be visible for .docx');

    const docxBrowse = await request('GET', '/browse?semester=2&q=Temp+Sem2+Docx+Check', { Cookie: cookieHeader(studentCookies) });
    assert.strictEqual(docxBrowse.statusCode, 200);
    assert.ok(!docxBrowse.body.includes(`/materials/${docxInsert.lastInsertRowid}/view`), 'Browse card must hide View button for .docx');

    const docxViewRes = await request('GET', `/materials/${docxInsert.lastInsertRowid}/view`, { Cookie: cookieHeader(studentCookies) });
    assert.strictEqual(docxViewRes.statusCode, 400, 'Direct /view on .docx must return 400');

    const docxDlRes = await request('GET', `/materials/${docxInsert.lastInsertRowid}/download`, { Cookie: cookieHeader(studentCookies) });
    assert.strictEqual(docxDlRes.statusCode, 200, 'Direct /download on approved .docx must succeed');

    const pendingViewRes = await request('GET', `/materials/${pendingInsert.lastInsertRowid}/view`, { Cookie: cookieHeader(studentCookies) });
    assert.strictEqual(pendingViewRes.statusCode, 404, 'Student must get 404 viewing pending material');
    const pendingDlRes = await request('GET', `/materials/${pendingInsert.lastInsertRowid}/download`, { Cookie: cookieHeader(studentCookies) });
    assert.strictEqual(pendingDlRes.statusCode, 404, 'Student must get 404 downloading pending material');

    const rejBrowse = await request('GET', '/browse?semester=2', { Cookie: cookieHeader(studentCookies) });
    assert.ok(!rejBrowse.body.includes('Temp Pending Secret Note'), 'Pending material leaked onto /browse');
    assert.ok(!rejBrowse.body.includes('Temp Rejected Secret Note'), 'Rejected material leaked onto /browse');
    const rejDetail = await request('GET', `/materials/${rejectedInsert.lastInsertRowid}`, { Cookie: cookieHeader(studentCookies) });
    assert.strictEqual(rejDetail.statusCode, 404, 'Student must get 404 on rejected material detail');
    const rejView = await request('GET', `/materials/${rejectedInsert.lastInsertRowid}/view`, { Cookie: cookieHeader(studentCookies) });
    assert.strictEqual(rejView.statusCode, 404, 'Student must get 404 viewing rejected material');
    const rejDl = await request('GET', `/materials/${rejectedInsert.lastInsertRowid}/download`, { Cookie: cookieHeader(studentCookies) });
    assert.strictEqual(rejDl.statusCode, 404, 'Student must get 404 downloading rejected material');

    const traversalView = await request('GET', '/materials/..%2F..%2Fpackage.json/view', { Cookie: cookieHeader(studentCookies) });
    assert.strictEqual(traversalView.statusCode, 404, 'Path traversal ID on /view must fail with 404');
    const traversalDl = await request('GET', '/materials/..%2F..%2Fpackage.json/download', { Cookie: cookieHeader(studentCookies) });
    assert.strictEqual(traversalDl.statusCode, 404, 'Path traversal ID on /download must fail with 404');

    const allSemRun = await importNotes({ quiet: true });
    assert.strictEqual(allSemRun.imported, 0, 'Full sem1..sem8 re-run must import 0 duplicates');
    assert.ok(allSemRun.skippedDuplicate >= 150, `Expected >= 150 skipped duplicates across sem1..sem8, got ${allSemRun.skippedDuplicate}`);
    assert.strictEqual(allSemRun.failed.length, 0, 'Full sem1..sem8 import scan must report 0 failures');
  } finally {
    db.prepare('DELETE FROM materials WHERE id IN (?, ?, ?)').run(docxInsert.lastInsertRowid, pendingInsert.lastInsertRowid, rejectedInsert.lastInsertRowid);
    safeDeleteFile(path.join(config.uploadDir, tempDocxName));
    safeDeleteFile(path.join(config.uploadDir, tempPendingName));
  }
  console.log('PASS: Semester 2..8 notes, inline/attachment headers, .docx restrictions, pending/rejected blocks, and traversal checks passed.');

  console.log('\n======================================================');
  console.log('ALL NOTES IMPORT & ACCESS CONTROL TESTS PASSED!');
  console.log('======================================================');
}

run().catch((err) => {
  console.error('\nTEST FAILED:', err);
  process.exit(1);
});
