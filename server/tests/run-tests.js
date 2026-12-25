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
const express = require('express');

// Pin a small upload limit for the test run so the oversize-upload case below
// can be exercised without building a 50 MB request body. This must happen
// before the app (and its upload middleware) is required, and dotenv never
// overrides an already-set variable, so it wins over .env. Override with
// TEST_MAX_FILE_SIZE_MB if needed.
process.env.MAX_FILE_SIZE_MB = process.env.TEST_MAX_FILE_SIZE_MB || '1';

const app = require('../src/app');
const { pool } = require('../src/db/pool');
const config = require('../src/config/env');
const materialsService = require('../src/services/materialsService');
const { errorHandler } = require('../src/middleware/errorHandler');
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

/**
 * Build a multipart body whose file is larger than the (small) test limit, with
 * valid PDF magic bytes so it is only rejected for its size.
 */
function buildOversizeUploadBody(fields, megabytes) {
  const fd = new FormData();
  for (const [key, value] of Object.entries(fields)) {
    fd.append(key, String(value));
  }
  const bytes = Buffer.concat([
    Buffer.from('%PDF-1.4\n'),
    Buffer.alloc(Math.ceil(megabytes * 1024 * 1024), 0x20),
    Buffer.from('\n%%EOF\n')
  ]);
  fd.append('file', new Blob([bytes], { type: 'application/pdf' }), 'huge.pdf');
  return fd;
}

// The suite writes and deletes rows, so it must never touch a non-local database
// by accident. Only localhost/127.0.0.1 are allowed unless the operator
// explicitly opts in with ALLOW_NON_LOCAL_TESTS=1.
const LOCAL_DB_HOSTS = new Set(['localhost', '127.0.0.1', '::1']);

function assertLocalDatabase() {
  const host = ((config.db && config.db.host) || process.env.DB_HOST || '').trim().toLowerCase();
  if (LOCAL_DB_HOSTS.has(host)) return;
  if (process.env.ALLOW_NON_LOCAL_TESTS === '1') return;
  console.error(
    `Refusing to run tests against a non-local database host (${host || 'unset'}).\n` +
      'This suite creates and deletes rows, so it must only target local MySQL (localhost / 127.0.0.1).\n' +
      'To run against a non-local database on purpose, set ALLOW_NON_LOCAL_TESTS=1.'
  );
  process.exit(1);
}

async function main() {
  assertLocalDatabase();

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
    // ---------- Home page endpoint (behind the reported "Request failed (500)" banner) ----------
    const anon = new TestClient(baseUrl);
    const home = await anon.get('/api/home');
    check('GET /api/home returns the catalog (200)', home.status === 200, home.status);
    check(
      'GET /api/home returns the seeded subjects with material counts',
      Boolean(home.body && home.body.data) &&
        Array.isArray(home.body.data.subjects) &&
        home.body.data.subjects.length > 0 &&
        typeof home.body.data.subjects[0].material_count === 'number'
    );
    check(
      'GET /api/home returns numeric stats',
      Boolean(home.body && home.body.data && home.body.data.stats) &&
        typeof home.body.data.stats.materials === 'number' &&
        typeof home.body.data.stats.subjects === 'number' &&
        typeof home.body.data.stats.quizzes === 'number'
    );

    // ---------- Error case: the database is unreachable ----------
    // A database outage used to surface as a bare "Request failed (500)": the
    // same /api/home request now has to return a clear 503 DATABASE_UNAVAILABLE
    // (and a schema/query failure a 500 DATABASE_ERROR) instead of a generic
    // internal error. The routes below feed the production error handler the
    // exact error shapes mysql2 produces.
    const failureApp = express();
    failureApp.get('/api/home', (req, res, next) => {
      const refused = Object.assign(new Error('connect ECONNREFUSED 127.0.0.1:3399'), { code: 'ECONNREFUSED', errno: -4078 });
      next(new AggregateError([refused], 'Failed to acquire a database connection'));
    });
    failureApp.get('/api/broken', (req, res, next) => {
      next(
        Object.assign(new Error("Table 'learnhub.subjects' doesn't exist"), {
          code: 'ER_NO_SUCH_TABLE',
          errno: 1146,
          sqlState: '42S02',
          sqlMessage: "Table 'learnhub.subjects' doesn't exist"
        })
      );
    });
    failureApp.use(errorHandler);

    const failureServer = await new Promise((resolve) => {
      const s = failureApp.listen(0, '127.0.0.1', () => resolve(s));
    });
    try {
      const failureClient = new TestClient(`http://127.0.0.1:${failureServer.address().port}`);

      const down = await failureClient.get('/api/home');
      check('an unreachable database returns 503, not a generic 500', down.status === 503, down.status);
      check(
        'an unreachable database returns DATABASE_UNAVAILABLE with a helpful message',
        Boolean(down.body && down.body.error) &&
          down.body.error.code === 'DATABASE_UNAVAILABLE' &&
          typeof down.body.error.message === 'string' &&
          down.body.error.message.length > 0,
        JSON.stringify(down.body)
      );

      const broken = await failureClient.get('/api/broken');
      check(
        'a failing database query returns 500 DATABASE_ERROR with a helpful message',
        broken.status === 500 && broken.body.error.code === 'DATABASE_ERROR' && typeof broken.body.error.message === 'string',
        `${broken.status} ${JSON.stringify(broken.body)}`
      );
    } finally {
      await new Promise((resolve) => failureServer.close(resolve));
    }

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

    // ---------- Oversize upload is rejected with a clear 413 ----------
    const beforeOversize = countUploadFiles();
    let oversize;
    try {
      oversize = await teacher.postForm(
        '/api/materials',
        buildOversizeUploadBody({ title: `Oversize ${stamp}`, subject_id: subjectId, semester: 1, topic: 'Unit 1' }, 3)
      );
    } catch (err) {
      // Some HTTP clients surface the aborted request as a transport error when
      // the server stops reading an oversized body. Treat a failed connection
      // as a rejection, then assert no file was persisted below.
      oversize = { status: 0, body: null, transportError: err };
    }
    check(
      'oversize upload is rejected with 413',
      oversize.status === 413,
      oversize.transportError ? `transport error: ${oversize.transportError.message}` : oversize.status
    );
    check(
      'oversize upload error names the size limit',
      Boolean(oversize.body && oversize.body.error && /larger than the limit of \d+ MB/.test(oversize.body.error.message)),
      oversize.body && oversize.body.error && oversize.body.error.message
    );
    check('oversize upload leaves no file on disk', countUploadFiles() === beforeOversize);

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

    // ---------- Teachers can browse, view and download approved material (FR7) ----------
    const teacherBrowseAfter = await teacher.get('/api/materials');
    const teacherEntry = teacherBrowseAfter.body.data.materials.find((m) => m.id === pendingId);
    check('teacher browse list includes the approved material', Boolean(teacherEntry));
    check(
      'teacher browse entry exposes fields needed for View/Download',
      Boolean(teacherEntry) && typeof teacherEntry.file_extension === 'string' && Boolean(teacherEntry.title) && teacherEntry.status === 'approved'
    );
    const teacherViewPdf = await teacher.get(`/api/materials/${pendingId}/view`);
    check('teacher can view an approved PDF inline (200)', teacherViewPdf.status === 200, teacherViewPdf.status);
    const teacherDownload = await teacher.get(`/api/materials/${pendingId}/download`);
    check('teacher can download an approved material (200)', teacherDownload.status === 200, teacherDownload.status);

    // ---------- Browse by subject: subject / subject+semester filters (student view) ----------
    // Regression for "Browse by subject does not work": the subject filter must
    // return only that subject's approved materials, combine with the semester
    // filter, tolerate unknown subjects and never leak pending materials.
    const subjectOnly = await student.get(`/api/materials?subject=${subjectId}`);
    check(
      'GET /api/materials?subject=<id> returns 200 with a materials array',
      subjectOnly.status === 200 && Array.isArray(subjectOnly.body.data.materials),
      subjectOnly.status
    );
    check(
      'subject filter returns only materials of the requested subject',
      subjectOnly.body.data.materials.length > 0 && subjectOnly.body.data.materials.every((m) => m.subject_id === subjectId),
      `materials=${subjectOnly.body.data.materials.length}`
    );
    check(
      'subject filter resolves and echoes the selectedSubject',
      Boolean(subjectOnly.body.data.selectedSubject) &&
        subjectOnly.body.data.selectedSubject.id === subjectId &&
        subjectOnly.body.data.selectedSubject.name ===
          subjectOnly.body.data.subjects.find((s) => s.id === subjectId).name,
      JSON.stringify(subjectOnly.body.data.selectedSubject)
    );
    check(
      'subject filter includes an approved material known to belong to that subject',
      subjectOnly.body.data.materials.some((m) => m.id === pendingId)
    );

    const subjectSemesterIds = subjectOnly.body.data.materials
      .filter((m) => m.semester === 1)
      .map((m) => m.id)
      .sort((a, b) => a - b);
    const semesterOnly = await student.get('/api/materials?semester=1');
    const semesterIds = semesterOnly.body.data.materials
      .filter((m) => m.subject_id === subjectId)
      .map((m) => m.id)
      .sort((a, b) => a - b);
    const combined = await student.get(`/api/materials?subject=${subjectId}&semester=1`);
    const combinedIds = combined.body.data.materials.map((m) => m.id).sort((a, b) => a - b);
    check(
      'subject+semester filter equals the intersection of subject-only and semester-only',
      JSON.stringify(combinedIds) === JSON.stringify(subjectSemesterIds) &&
        JSON.stringify(combinedIds) === JSON.stringify(semesterIds),
      `combined=${JSON.stringify(combinedIds)} subject&semester==${JSON.stringify(subjectSemesterIds)} semester&subject==${JSON.stringify(semesterIds)}`
    );
    check(
      'every subject+semester result matches both filters',
      combined.body.data.materials.every((m) => m.subject_id === subjectId && m.semester === 1)
    );

    const unknownSubject = await student.get('/api/materials?subject=999999');
    check(
      'an unknown subject returns 200 with an empty list (not an error)',
      unknownSubject.status === 200 && Array.isArray(unknownSubject.body.data.materials) && unknownSubject.body.data.materials.length === 0,
      `${unknownSubject.status} count=${unknownSubject.body && unknownSubject.body.data ? unknownSubject.body.data.materials.length : 'n/a'}`
    );
    check('an unknown subject resolves no selectedSubject', unknownSubject.body.data.selectedSubject === null);

    const pendingForSubject = await teacher.postForm(
      '/api/materials',
      buildUploadBody('pdf', { title: `Subject filter pending ${stamp}`, subject_id: subjectId, semester: 1, topic: 'Unit 5' })
    );
    check(
      'subject-filter pending fixture upload is pending (201)',
      pendingForSubject.status === 201 && pendingForSubject.body.data.status === 'pending',
      pendingForSubject.status
    );
    const pendingSubjectId = pendingForSubject.body.data.id;
    createdMaterialIds.push(pendingSubjectId);
    const subjectAfterPending = await student.get(`/api/materials?subject=${subjectId}`);
    check(
      'a pending material never appears in a subject-filtered student list',
      !subjectAfterPending.body.data.materials.some((m) => m.id === pendingSubjectId)
    );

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

    // ---------- Scoring integrity: all-correct = full marks, all-wrong = 0 ----------
    const [answerRows] = await pool.query('SELECT id, correct_option FROM questions WHERE quiz_id = ?', [quizId]);
    const answerKeyMap = new Map(answerRows.map((r) => [r.id, r.correct_option]));
    const allCorrectAnswers = {};
    const allWrongAnswers = {};
    for (const [qId, correct] of answerKeyMap) {
      allCorrectAnswers[qId] = correct;
      allWrongAnswers[qId] = correct === 'A' ? 'B' : 'A';
    }

    const fullAttempt = await student.postJson(`/api/quizzes/${quizId}/attempt`, { answers: allCorrectAnswers });
    check('all-correct attempt is accepted (200)', fullAttempt.status === 200, fullAttempt.status);
    const fullResults = await student.get(`/api/attempts/${fullAttempt.body.data.attemptId}/results`);
    check(
      'all-correct answers score full marks',
      fullResults.body.data.attempt.score === fullResults.body.data.attempt.total_questions &&
        fullResults.body.data.attempt.total_questions === answerRows.length,
      JSON.stringify(fullResults.body.data.attempt)
    );

    const zeroAttempt = await student.postJson(`/api/quizzes/${quizId}/attempt`, { answers: allWrongAnswers });
    check('all-wrong attempt is accepted (200)', zeroAttempt.status === 200, zeroAttempt.status);
    const zeroResults = await student.get(`/api/attempts/${zeroAttempt.body.data.attemptId}/results`);
    check('all-wrong answers score zero', zeroResults.body.data.attempt.score === 0, JSON.stringify(zeroResults.body.data.attempt));

    // ---------- Quiz list is available to every role and honours filters ----------
    const studentList = await student.get(`/api/quizzes?subject=${subjectId}&semester=1`);
    check(
      'student can list quizzes filtered by subject and semester (200)',
      studentList.status === 200 && Array.isArray(studentList.body.data.quizzes),
      studentList.status
    );
    check(
      'filtered quiz list only returns quizzes for the requested semester',
      studentList.body.data.quizzes.every((q) => q.semester === 1)
    );
    const teacherList = await teacher.get('/api/quizzes');
    check(
      'teacher quiz list includes their own quizzes',
      teacherList.status === 200 && Array.isArray(teacherList.body.data.myQuizzes),
      teacherList.status
    );
    const adminList = await admin.get('/api/quizzes');
    check('admin can list quizzes (200)', adminList.status === 200 && Array.isArray(adminList.body.data.quizzes), adminList.status);

    // ---------- Quiz list subject / semester filters (student view) ----------
    // Regression for "filtering quizzes by subject does not work": the subject
    // filter must return only that subject's quizzes, the semester filter only
    // that semester's quizzes, the two must combine as an intersection, and an
    // unknown subject must yield an empty list rather than the whole catalog.
    const quizSubjectName = browse.body.data.subjects.find((s) => s.id === subjectId).name;

    const quizSubjectOnly = await student.get(`/api/quizzes?subject=${subjectId}`);
    check(
      'GET /api/quizzes?subject=<id> returns 200 with a quizzes array',
      quizSubjectOnly.status === 200 && Array.isArray(quizSubjectOnly.body.data.quizzes),
      quizSubjectOnly.status
    );
    check(
      'subject-only quiz filter returns only quizzes of the requested subject',
      quizSubjectOnly.body.data.quizzes.length > 0 &&
        quizSubjectOnly.body.data.quizzes.every((q) => q.subject_name === quizSubjectName),
      `quizzes=${quizSubjectOnly.body.data.quizzes.length}`
    );
    check(
      'subject-only quiz filter includes the quiz authored for that subject',
      quizSubjectOnly.body.data.quizzes.some((q) => q.id === quizId)
    );
    check(
      'the quiz subject filter still returns the full subject dropdown',
      Array.isArray(quizSubjectOnly.body.data.subjects) && quizSubjectOnly.body.data.subjects.length > 0
    );

    const quizSemesterOnly = await student.get('/api/quizzes?semester=1');
    check(
      'semester-only quiz filter returns only quizzes of the requested semester',
      quizSemesterOnly.status === 200 &&
        quizSemesterOnly.body.data.quizzes.length > 0 &&
        quizSemesterOnly.body.data.quizzes.every((q) => q.semester === 1),
      `quizzes=${quizSemesterOnly.body.data.quizzes.length}`
    );

    const quizSemesterIdSet = new Set(quizSemesterOnly.body.data.quizzes.map((q) => q.id));
    const quizIntersection = quizSubjectOnly.body.data.quizzes
      .map((q) => q.id)
      .filter((id) => quizSemesterIdSet.has(id))
      .sort((a, b) => a - b);
    const quizCombined = await student.get(`/api/quizzes?subject=${subjectId}&semester=1`);
    const quizCombinedIds = quizCombined.body.data.quizzes.map((q) => q.id).sort((a, b) => a - b);
    check(
      'subject+semester quiz filter equals the intersection of the subject-only and semester-only results',
      JSON.stringify(quizCombinedIds) === JSON.stringify(quizIntersection) &&
        quizCombined.body.data.quizzes.every((q) => q.subject_name === quizSubjectName && q.semester === 1),
      `combined=${JSON.stringify(quizCombinedIds)} intersection=${JSON.stringify(quizIntersection)}`
    );

    const unknownQuizSubject = await student.get('/api/quizzes?subject=999999');
    check(
      'an unknown quiz subject returns 200 with an empty list (not an error)',
      unknownQuizSubject.status === 200 &&
        Array.isArray(unknownQuizSubject.body.data.quizzes) &&
        unknownQuizSubject.body.data.quizzes.length === 0,
      `${unknownQuizSubject.status} count=${unknownQuizSubject.body && unknownQuizSubject.body.data ? unknownQuizSubject.body.data.quizzes.length : 'n/a'}`
    );
    check(
      'an unknown quiz subject still returns the subject dropdown (so the filter is never silently ignored)',
      Array.isArray(unknownQuizSubject.body.data.subjects) && unknownQuizSubject.body.data.subjects.length > 0
    );

    // ---------- Import validation guard rails (quiz-data JSON) ----------
    const { validateFile, checkSubjectUniqueness, ValidationError } = require('../src/db/import-quizzes');
    const fiveQuestions = [
      { question: 'q1', options: ['a', 'b', 'c', 'd'], correct: 'A' },
      { question: 'q2', options: ['a', 'b', 'c', 'd'], correct: 'B' },
      { question: 'q3', options: ['a', 'b', 'c', 'd'], correct: 'C' },
      { question: 'q4', options: ['a', 'b', 'c', 'd'], correct: 'D' },
      { question: 'q5', options: ['a', 'b', 'c', 'd'], correct: 'A' }
    ];
    const goodDoc = { subject: 'MATH', semester: 1, quizzes: [{ title: 'Sample', topic: 'Sample', questions: fiveQuestions }] };

    let goodAccepted = true;
    try {
      validateFile(goodDoc, 'good.json');
    } catch (err) {
      goodAccepted = false;
    }
    check('import validation accepts a well-formed file', goodAccepted);

    const invalidDocs = [
      ['a question with fewer than 4 options', { ...goodDoc, quizzes: [{ ...goodDoc.quizzes[0], questions: fiveQuestions.map((q) => ({ ...q, options: ['a', 'b', 'c'] })) }] }],
      ['an out-of-range correct option', { ...goodDoc, quizzes: [{ ...goodDoc.quizzes[0], questions: fiveQuestions.map((q) => ({ ...q, correct: 'E' })) }] }],
      ['fewer than 5 questions in a quiz', { ...goodDoc, quizzes: [{ ...goodDoc.quizzes[0], questions: fiveQuestions.slice(0, 4) }] }],
      ['an out-of-range semester', { ...goodDoc, semester: 9 }]
    ];
    for (const [label, doc] of invalidDocs) {
      let threw = false;
      try {
        validateFile(doc, 'bad.json');
      } catch (err) {
        threw = err instanceof ValidationError;
      }
      check(`import validation rejects ${label}`, threw);
    }

    const dupTitleDocs = [
      validateFile(goodDoc, 'a.json'),
      validateFile({ ...goodDoc, quizzes: [{ ...goodDoc.quizzes[0] }] }, 'b.json')
    ];
    let dupTitleThrew = false;
    try {
      checkSubjectUniqueness(dupTitleDocs);
    } catch (err) {
      dupTitleThrew = err instanceof ValidationError;
    }
    check('import validation rejects duplicate quiz titles within a subject', dupTitleThrew);

    const dupQuestionDocs = [
      validateFile(goodDoc, 'a.json'),
      validateFile({ ...goodDoc, quizzes: [{ ...goodDoc.quizzes[0], title: 'A different title' }] }, 'b.json')
    ];
    let dupQuestionThrew = false;
    try {
      checkSubjectUniqueness(dupQuestionDocs);
    } catch (err) {
      dupQuestionThrew = err instanceof ValidationError;
    }
    check('import validation rejects duplicate question text within a subject', dupQuestionThrew);

    // ---------- Admin-only endpoints: non-admins get 403, the admin gets 200 ----------
    // Fresh pending fixtures so these checks don't disturb the assertions above.
    const gateA = await teacher.postForm('/api/materials', buildUploadBody('pdf', { title: `Admin gate A ${stamp}`, subject_id: subjectId, semester: 1, topic: 'Unit 4' }));
    const gateAId = gateA.body.data.id;
    createdMaterialIds.push(gateAId);

    const gateB = await teacher.postForm('/api/materials', buildUploadBody('pdf', { title: `Admin gate B ${stamp}`, subject_id: subjectId, semester: 1, topic: 'Unit 4' }));
    const gateBId = gateB.body.data.id;
    createdMaterialIds.push(gateBId);

    const gateC = await teacher.postForm('/api/materials', buildUploadBody('pdf', { title: `Admin gate C ${stamp}`, subject_id: subjectId, semester: 1, topic: 'Unit 4' }));
    const gateCId = gateC.body.data.id;
    createdMaterialIds.push(gateCId);

    const [studentRows] = await pool.query('SELECT id FROM users WHERE email = ?', [student2Email]);
    const studentId = studentRows[0].id;

    const adminEndpoints = [
      ['GET', '/api/admin/dashboard', undefined],
      ['GET', `/api/admin/materials/${gateAId}/edit`, undefined],
      ['POST', `/api/admin/materials/${gateAId}/edit`, { title: 'Edited by admin', subject_id: subjectId, semester: 1, topic: 'Unit 4' }],
      ['POST', `/api/admin/materials/${gateAId}/approve`, {}],
      ['POST', `/api/admin/materials/${gateBId}/reject`, { rejection_reason: 'Not in the current syllabus.' }],
      ['POST', `/api/admin/materials/${gateCId}/delete`, {}],
      ['POST', `/api/admin/users/${studentId}/toggle-status`, {}]
    ];

    for (const [method, path, body] of adminEndpoints) {
      const asTeacher = method === 'GET' ? await teacher.get(path) : await teacher.postJson(path, body === undefined ? {} : body);
      check(`teacher is forbidden from ${method} ${path} (403)`, asTeacher.status === 403 && asTeacher.body.error.code === 'FORBIDDEN', asTeacher.status);

      const asStudent = method === 'GET' ? await student.get(path) : await student.postJson(path, body === undefined ? {} : body);
      check(`student is forbidden from ${method} ${path} (403)`, asStudent.status === 403 && asStudent.body.error.code === 'FORBIDDEN', asStudent.status);

      const asAdmin = method === 'GET' ? await admin.get(path) : await admin.postJson(path, body === undefined ? {} : body);
      check(`admin is allowed ${method} ${path} (200)`, asAdmin.status === 200, asAdmin.status);
    }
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
