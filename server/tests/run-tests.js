'use strict';

/**
 * LearnHub API test suite.
 *
 * Starts the Express app on an ephemeral port and exercises the JSON API end to
 * end against the configured MySQL database. Requires that `npm run seed` has
 * been executed so subjects and the admin account exist.
 */

const fs = require('fs');
const path = require('path');
const app = require('../src/app');
const { pool } = require('../src/db/pool');
const config = require('../src/config/env');
const materialsService = require('../src/services/materialsService');
const { TestClient, buildUploadBody } = require('./helpers');

let passed = 0;
let failed = 0;
const createdMaterialIds = [];
const createdEmails = [];

function check(name, condition, detail) {
  if (condition) {
    passed++;
    console.log(`  PASS  ${name}`);
  } else {
    failed++;
    console.error(`  FAIL  ${name}${detail !== undefined ? ` (${detail})` : ''}`);
  }
}

function countUploadFiles() {
  try {
    return fs.readdirSync(config.uploadDir).filter((f) => f !== '.gitkeep').length;
  } catch (err) {
    return 0;
  }
}

async function main() {
  // Fail fast with a clear message if MySQL is not reachable.
  try {
    await pool.query('SELECT 1');
  } catch (err) {
    console.error('Cannot reach MySQL. Configure .env (DB_HOST, DB_USER, DB_PASSWORD, DB_NAME) and run "npm run seed" first.');
    console.error(err.message);
    process.exit(1);
  }

  const server = await new Promise((resolve) => {
    const s = app.listen(0, '127.0.0.1', () => resolve(s));
  });
  const baseUrl = `http://127.0.0.1:${server.address().port}`;
  const stamp = Date.now();

  console.log(`LearnHub API tests running against ${baseUrl}\n`);

  try {
    // ---------- Auth + subjects setup ----------
    const student = new TestClient(baseUrl);
    await student.getCsrf();

    const studentEmail = `test.student.${stamp}@kletech.ac.in`;
    createdEmails.push(studentEmail);
    const regStudent = await student.postJson('/api/auth/register', {
      name: 'Test Student',
      email: studentEmail,
      password: 'StudentPass1!',
      confirm_password: 'StudentPass1!',
      role: 'student',
      terms: 'on'
    });
    check('POST /api/auth/register creates a student (201)', regStudent.status === 201, regStudent.status);

    const me1 = await student.get('/api/auth/me');
    check('GET /api/auth/me returns the registered student', me1.body && me1.body.data && me1.body.data.user && me1.body.data.user.role === 'student');

    // Session survives across requests, and logout clears it.
    await student.postJson('/api/auth/logout', {});
    const meLoggedOut = await student.get('/api/auth/me');
    check('session cleared after logout', meLoggedOut.body.data.user === null);

    // Re-login and confirm a fresh session.
    await student.getCsrf();
    const loginStudent = await student.postJson('/api/auth/login', { email: studentEmail, password: 'StudentPass1!' });
    check('POST /api/auth/login succeeds for the student', loginStudent.status === 200 && loginStudent.body.data.user.email === studentEmail);

    // ---------- CSRF token lifecycle on login ----------
    // Regression for "CSRF security token was invalid or expired": logout
    // destroys the session, so a client that keeps sending the old token is
    // rejected until it re-fetches a token bound to the new session.
    const csrfClient = new TestClient(baseUrl);
    const issued = await csrfClient.getCsrf();
    check('a CSRF token is issued before the first submit', typeof issued === 'string' && issued.length === 64, issued && issued.length);

    const loginWithToken = await csrfClient.postJson('/api/auth/login', { email: studentEmail, password: 'StudentPass1!' });
    check('login with an explicit CSRF token succeeds (200)', loginWithToken.status === 200 && loginWithToken.body.data.user.email === studentEmail, loginWithToken.status);

    await csrfClient.postJson('/api/auth/logout', {});
    const loginWithStaleToken = await csrfClient.postJson('/api/auth/login', { email: studentEmail, password: 'StudentPass1!' });
    check('login with a stale token after logout is rejected (403 CSRF_INVALID)', loginWithStaleToken.status === 403 && loginWithStaleToken.body.error.code === 'CSRF_INVALID', loginWithStaleToken.status);

    const refreshed = await csrfClient.getCsrf();
    check('a fresh CSRF token differs from the stale one', typeof refreshed === 'string' && refreshed !== issued);
    const loginWithFreshToken = await csrfClient.postJson('/api/auth/login', { email: studentEmail, password: 'StudentPass1!' });
    check('login succeeds after refreshing the CSRF token (200)', loginWithFreshToken.status === 200 && loginWithFreshToken.body.data.user.email === studentEmail, loginWithFreshToken.status);

    // A second student for cross-account access checks.
    const student2 = new TestClient(baseUrl);
    await student2.getCsrf();
    const student2Email = `test.student2.${stamp}@kletech.ac.in`;
    createdEmails.push(student2Email);
    await student2.postJson('/api/auth/register', {
      name: 'Test Student Two',
      email: student2Email,
      password: 'StudentPass2!',
      confirm_password: 'StudentPass2!',
      role: 'student',
      terms: 'on'
    });

    // Teacher account.
    const teacher = new TestClient(baseUrl);
    await teacher.getCsrf();
    const teacherEmail = `test.teacher.${stamp}@kletech.ac.in`;
    createdEmails.push(teacherEmail);
    const regTeacher = await teacher.postJson('/api/auth/register', {
      name: 'Test Teacher',
      email: teacherEmail,
      password: 'TeacherPass1!',
      confirm_password: 'TeacherPass1!',
      role: 'teacher',
      terms: 'on'
    });
    check('register creates a teacher (201)', regTeacher.status === 201, regTeacher.status);

    // Admin (seeded) account.
    const admin = new TestClient(baseUrl);
    await admin.getCsrf();
    const loginAdmin = await admin.postJson('/api/auth/login', { email: config.adminEmail, password: config.adminPassword });
    if (loginAdmin.status !== 200) {
      throw new Error(`Seeded admin login failed (status ${loginAdmin.status}). Run "npm run seed" and check ADMIN_EMAIL / ADMIN_PASSWORD in .env.`);
    }
    check('seeded admin can log in', loginAdmin.body.data.user.role === 'admin');

    // A valid subject id from the seeded catalog.
    const browse = await student.get('/api/materials');
    const subjectId = browse.body.data.subjects[0].id;
    check('seeded subjects are available', typeof subjectId === 'number');

    // ---------- CSRF on multipart ----------
    const beforeCsrf = countUploadFiles();
    const noCsrf = await teacher.postForm(
      '/api/materials',
      buildUploadBody('pdf', { title: 'No csrf upload', subject_id: subjectId, semester: 1, topic: 'Unit 1' }),
      { withCsrf: false }
    );
    check('multipart upload without CSRF token is rejected (403)', noCsrf.status === 403 && noCsrf.body.error.code === 'CSRF_INVALID', noCsrf.status);
    check('rejected multipart upload leaves no orphan file', countUploadFiles() === beforeCsrf);

    // ---------- Student is blocked from uploading before any file is written ----------
    const beforeStudent = countUploadFiles();
    const studentUpload = await student.postForm(
      '/api/materials',
      buildUploadBody('pdf', { title: 'Student upload', subject_id: subjectId, semester: 1, topic: 'Unit 1' })
    );
    check('student upload is forbidden (403)', studentUpload.status === 403, studentUpload.status);
    check('no file is written for a forbidden student upload', countUploadFiles() === beforeStudent);

    // ---------- Teacher upload is pending and hidden from students ----------
    const teacherUpload = await teacher.postForm(
      '/api/materials',
      buildUploadBody('pdf', { title: `Pending note ${stamp}`, subject_id: subjectId, semester: 1, topic: 'Unit 1', description: 'Test upload' })
    );
    check('teacher upload succeeds (201)', teacherUpload.status === 201, teacherUpload.status);
    check('teacher upload starts as pending', teacherUpload.body.data.status === 'pending');
    const pendingId = teacherUpload.body.data.id;
    createdMaterialIds.push(pendingId);

    const studentViewPending = await student.get(`/api/materials/${pendingId}`);
    check('student cannot view a pending material (404)', studentViewPending.status === 404, studentViewPending.status);

    const teacherViewPending = await teacher.get(`/api/materials/${pendingId}`);
    check('teacher can view their own pending material', teacherViewPending.status === 200);

    const studentBrowse = await student.get('/api/materials');
    check('pending material is hidden from the student browse list', !studentBrowse.body.data.materials.some((m) => m.id === pendingId));

    // ---------- Admin approval publishes the material ----------
    const approve = await admin.postJson(`/api/admin/materials/${pendingId}/approve`, {});
    check('admin can approve a pending material', approve.status === 200, approve.status);

    const studentViewApproved = await student.get(`/api/materials/${pendingId}`);
    check('approved material becomes visible to students', studentViewApproved.status === 200, studentViewApproved.status);

    const studentBrowseAfter = await student.get('/api/materials');
    check('approved material now appears in the student browse list', studentBrowseAfter.body.data.materials.some((m) => m.id === pendingId));

    // ---------- View is inline only for PDFs and images ----------
    const pdfView = await student.get(`/api/materials/${pendingId}/view`);
    check('approved PDF can be viewed inline (200)', pdfView.status === 200, pdfView.status);
    check('inline view uses Content-Disposition: inline', String(pdfView.headers.get('content-disposition') || '').startsWith('inline'));
    check('inline view sets nosniff', pdfView.headers.get('x-content-type-options') === 'nosniff');

    const adminDocx = await admin.postForm(
      '/api/materials',
      buildUploadBody('docx', { title: `Docx note ${stamp}`, subject_id: subjectId, semester: 1, topic: 'Unit 2' })
    );
    check('admin upload publishes immediately (approved)', adminDocx.status === 201 && adminDocx.body.data.status === 'approved', adminDocx.status);
    const docxId = adminDocx.body.data.id;
    createdMaterialIds.push(docxId);

    const docxView = await student.get(`/api/materials/${docxId}/view`);
    check('DOCX inline view is rejected (400 PREVIEW_UNSUPPORTED)', docxView.status === 400 && docxView.body.error.code === 'PREVIEW_UNSUPPORTED', docxView.status);

    const docxDownload = await student.get(`/api/materials/${docxId}/download`);
    check('DOCX download is offered as an attachment', docxDownload.status === 200 && String(docxDownload.headers.get('content-disposition') || '').startsWith('attachment'), docxDownload.status);

    // ---------- Path traversal ----------
    check('resolveSafeUploadPath rejects a traversal path', materialsService.resolveSafeUploadPath('../secret.txt') === null);
    check('resolveSafeUploadPath rejects an absolute path outside uploads', materialsService.resolveSafeUploadPath('/etc/passwd') === null);
    const traversalRequest = await student.get('/api/materials/999999/view');
    check('view of an unknown id returns 404', traversalRequest.status === 404, traversalRequest.status);

    // ---------- Quiz scoring and role access ----------
    const studentCreateQuiz = await student.postJson('/api/quizzes', {
      title: 'Forbidden quiz',
      subject_id: subjectId,
      semester: 1,
      topic: 'Unit 1',
      questions: [{ question_text: 'Q', option_a: 'a', option_b: 'b', option_c: 'c', option_d: 'd', correct_option: 'A' }]
    });
    check('student cannot create a quiz (403)', studentCreateQuiz.status === 403, studentCreateQuiz.status);

    const createQuiz = await teacher.postJson('/api/quizzes', {
      title: `Assessment ${stamp}`,
      subject_id: subjectId,
      semester: 1,
      topic: 'Unit 1',
      questions: [
        { question_text: 'Question one', option_a: 'a', option_b: 'b', option_c: 'c', option_d: 'd', correct_option: 'A' },
        { question_text: 'Question two', option_a: 'a', option_b: 'b', option_c: 'c', option_d: 'd', correct_option: 'B' }
      ]
    });
    check('teacher can create a quiz (201)', createQuiz.status === 201, createQuiz.status);
    const quizId = createQuiz.body.data.id;

    const studentGetQuiz = await student.get(`/api/quizzes/${quizId}`);
    check('student can fetch a quiz with its questions', studentGetQuiz.status === 200 && studentGetQuiz.body.data.questions.length === 2);
    check('student views do not expose the answer key', studentGetQuiz.body.data.questions.every((q) => q.correct_option === undefined));

    const questionIds = studentGetQuiz.body.data.questions.map((q) => q.id);
    const attempt = await student.postJson(`/api/quizzes/${quizId}/attempt`, {
      answers: { [questionIds[0]]: 'A', [questionIds[1]]: 'C' }
    });
    check('student can submit an attempt', attempt.status === 200, attempt.status);
    const attemptId = attempt.body.data.attemptId;

    const results = await student.get(`/api/attempts/${attemptId}/results`);
    check('attempt is scored correctly (1 of 2)', results.body.data.attempt.score === 1 && results.body.data.attempt.total_questions === 2);

    const otherResults = await student2.get(`/api/attempts/${attemptId}/results`);
    check('another user cannot read someone else\'s result (403)', otherResults.status === 403, otherResults.status);

    const history = await student.get('/api/attempts');
    check('attempt history lists the new attempt', history.body.data.attempts.some((a) => a.id === attemptId));
  } finally {
    // ---------- Cleanup ----------
    try {
      if (createdMaterialIds.length > 0) {
        const [rows] = await pool.query('SELECT file_path FROM materials WHERE id IN (?)', [createdMaterialIds]);
        for (const row of rows) {
          const abs = path.resolve(config.uploadDir, row.file_path);
          if (abs.startsWith(path.resolve(config.uploadDir) + path.sep) && fs.existsSync(abs)) {
            fs.unlinkSync(abs);
          }
        }
        await pool.query('DELETE FROM materials WHERE id IN (?)', [createdMaterialIds]);
      }
      if (createdEmails.length > 0) {
        await pool.query('DELETE FROM users WHERE email IN (?)', [createdEmails]);
      }
    } catch (cleanupErr) {
      console.error('Cleanup warning:', cleanupErr.message);
    }

    await new Promise((resolve) => server.close(resolve));
    await pool.end().catch(() => {});
  }

  console.log(`\n${passed} passed, ${failed} failed.`);
  process.exit(failed > 0 ? 1 : 0);
}

main().catch((err) => {
  console.error('Test run crashed:', err);
  process.exit(1);
});
