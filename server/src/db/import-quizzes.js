'use strict';

/**
 * Idempotent quiz importer.
 *
 *   npm run import:quizzes -- sem1
 *
 * Reads every *.json file in quiz-data/<sem>/ and inserts its quizzes together
 * with their questions in a single transaction.
 *
 * Guarantees:
 *  - Validates each file before touching the database (subject code, semester,
 *    non-empty titles/topics, at least 5 questions per quiz, exactly 4 options
 *    per question, exactly one correct option, no empty text).
 *  - Rejects duplicate quiz titles within a subject and duplicate question text
 *    within a subject.
 *  - Skips any quiz whose (subject_id, title) already exists, so re-running the
 *    command never creates duplicates.
 *  - Attributes every imported quiz to the seeded admin account.
 *
 * Exit code 0 on success, 1 on any validation or database error.
 */

const fs = require('fs');
const path = require('path');
const { pool, withTransaction } = require('./pool');
const config = require('../config/env');

const DATA_DIR = path.resolve(__dirname, '../../../quiz-data');
const LETTERS = ['A', 'B', 'C', 'D'];
const MIN_OPTIONS = 4;
const MIN_QUESTIONS = 5;

class ValidationError extends Error {}

function fail(message) {
  throw new ValidationError(message);
}

function readString(value, where, label) {
  const text = typeof value === 'string' ? value.trim() : '';
  if (!text) fail(`${where}: ${label} must be a non-empty string`);
  return text;
}

function validateQuestion(raw, where) {
  if (!raw || typeof raw !== 'object') fail(`${where}: question must be an object`);
  const text = readString(raw.question, where, 'question text');
  if (!Array.isArray(raw.options) || raw.options.length !== MIN_OPTIONS) {
    fail(`${where} ("${text}"): must have exactly ${MIN_OPTIONS} options`);
  }
  const options = raw.options.map((opt, i) => readString(opt, `${where} ("${text}")`, `option ${LETTERS[i]}`));
  if (!LETTERS.includes(raw.correct)) {
    fail(`${where} ("${text}"): correct must be one of A, B, C, D`);
  }
  return { question_text: text, option_a: options[0], option_b: options[1], option_c: options[2], option_d: options[3], correct_option: raw.correct };
}

function validateFile(raw, filename) {
  if (!raw || typeof raw !== 'object') fail(`${filename}: JSON root must be an object`);
  const subject = readString(raw.subject, filename, 'subject code').toUpperCase();
  const semester = Number(raw.semester);
  if (!Number.isInteger(semester) || semester < 1 || semester > 8) {
    fail(`${filename}: semester must be an integer from 1 to 8`);
  }
  if (!Array.isArray(raw.quizzes) || raw.quizzes.length === 0) {
    fail(`${filename}: quizzes must be a non-empty array`);
  }
  const quizzes = raw.quizzes.map((quiz, i) => {
    const where = `${filename} quiz #${i + 1}`;
    if (!quiz || typeof quiz !== 'object') fail(`${where}: quiz must be an object`);
    const title = readString(quiz.title, where, 'title');
    const topic = readString(quiz.topic, where, 'topic');
    if (!Array.isArray(quiz.questions) || quiz.questions.length < MIN_QUESTIONS) {
      fail(`${where} ("${title}"): must have at least ${MIN_QUESTIONS} questions`);
    }
    const questions = quiz.questions.map((q, j) => validateQuestion(q, `${where} ("${title}") Q${j + 1}`));
    return { title, topic, questions };
  });
  return { subject, semester, quizzes, filename };
}

function loadDocuments(semesterArg) {
  const dir = path.join(DATA_DIR, semesterArg);
  if (!fs.existsSync(dir)) fail(`data directory not found: ${dir}`);
  const files = fs.readdirSync(dir).filter((f) => f.toLowerCase().endsWith('.json')).sort();
  if (files.length === 0) fail(`no .json files found in ${dir}`);
  return files.map((file) => {
    let parsed;
    try {
      parsed = JSON.parse(fs.readFileSync(path.join(dir, file), 'utf8'));
    } catch (err) {
      fail(`${file}: invalid JSON (${err.message})`);
    }
    return validateFile(parsed, file);
  });
}

function checkSubjectUniqueness(documents) {
  const titlesBySubject = new Map();
  const questionsBySubject = new Map();
  const dupTitles = [];
  const dupQuestions = [];

  for (const doc of documents) {
    if (!titlesBySubject.has(doc.subject)) titlesBySubject.set(doc.subject, new Set());
    if (!questionsBySubject.has(doc.subject)) questionsBySubject.set(doc.subject, new Map());
    const titles = titlesBySubject.get(doc.subject);
    const questions = questionsBySubject.get(doc.subject);
    for (const quiz of doc.quizzes) {
      if (titles.has(quiz.title)) dupTitles.push(`${doc.subject}: "${quiz.title}"`);
      titles.add(quiz.title);
      for (const q of quiz.questions) {
        const key = q.question_text.toLowerCase();
        if (questions.has(key)) dupQuestions.push(`${doc.subject}: "${q.question_text}"`);
        else questions.set(key, true);
      }
    }
  }

  if (dupTitles.length > 0) fail(`duplicate quiz titles within a subject:\n  ${dupTitles.join('\n  ')}`);
  if (dupQuestions.length > 0) fail(`duplicate question text within a subject:\n  ${dupQuestions.join('\n  ')}`);
}

async function importSemester(semesterArg) {
  const documents = loadDocuments(semesterArg);
  checkSubjectUniqueness(documents);

  const adminRows = await pool.query('SELECT id FROM users WHERE email = ?', [config.adminEmail]);
  const admin = adminRows[0][0];
  if (!admin) fail(`admin account not found for ${config.adminEmail}`);

  const totalQuizzes = documents.reduce((sum, d) => sum + d.quizzes.length, 0);
  const perSubject = new Map();

  const result = await withTransaction(async (conn) => {
    let insertedQuizzes = 0;
    let skippedQuizzes = 0;
    let insertedQuestions = 0;

    for (const doc of documents) {
      const [subjectRows] = await conn.query('SELECT id FROM subjects WHERE UPPER(code) = UPPER(?)', [doc.subject]);
      if (!subjectRows[0]) fail(`subject not found for code ${doc.subject}`);
      const subjectId = subjectRows[0].id;
      if (!perSubject.has(doc.subject)) perSubject.set(doc.subject, { inserted: 0, skipped: 0, questions: 0 });
      const stats = perSubject.get(doc.subject);

      for (const quiz of doc.quizzes) {
        const [existing] = await conn.query('SELECT id FROM quizzes WHERE subject_id = ? AND title = ?', [subjectId, quiz.title]);
        if (existing.length > 0) {
          skippedQuizzes += 1;
          stats.skipped += 1;
          continue;
        }
        const [insert] = await conn.query(
          'INSERT INTO quizzes (title, subject_id, topic, semester, created_by) VALUES (?, ?, ?, ?, ?)',
          [quiz.title, subjectId, quiz.topic, doc.semester, admin.id]
        );
        const quizId = insert.insertId;
        for (const q of quiz.questions) {
          await conn.query(
            `INSERT INTO questions (quiz_id, question_text, option_a, option_b, option_c, option_d, correct_option)
             VALUES (?, ?, ?, ?, ?, ?, ?)`,
            [quizId, q.question_text, q.option_a, q.option_b, q.option_c, q.option_d, q.correct_option]
          );
          insertedQuestions += 1;
        }
        insertedQuizzes += 1;
        stats.inserted += 1;
        stats.questions += quiz.questions.length;
      }
    }

    return { insertedQuizzes, skippedQuizzes, insertedQuestions };
  });

  return { documents, totalQuizzes, perSubject, ...result };
}

async function main() {
  const semesterArg = (process.argv[2] || '').trim();
  if (!/^sem[1-8]$/.test(semesterArg)) {
    console.error('Usage: npm run import:quizzes -- sem1');
    process.exit(1);
  }

  const outcome = await importSemester(semesterArg);

  console.log(`Import ${semesterArg} complete.`);
  console.log(`Files processed : ${outcome.documents.length}`);
  console.log(`Quizzes planned : ${outcome.totalQuizzes}`);
  console.log(`Quizzes inserted: ${outcome.insertedQuizzes}`);
  console.log(`Quizzes skipped : ${outcome.skippedQuizzes} (already present)`);
  console.log(`Questions added : ${outcome.insertedQuestions}`);
  console.log('Per subject:');
  for (const [subject, stats] of [...outcome.perSubject.entries()].sort()) {
    console.log(`  ${subject.padEnd(8)} inserted ${stats.inserted}, skipped ${stats.skipped}, questions added ${stats.questions}`);
  }
}

if (require.main === module) {
  main()
    .then(async () => {
      await pool.end();
      process.exit(0);
    })
    .catch(async (err) => {
      if (err instanceof ValidationError) console.error(`Validation failed: ${err.message}`);
      else console.error('Import failed:', err && err.message);
      try { await pool.end(); } catch (_) { /* ignore */ }
      process.exit(1);
    });
}

module.exports = { importSemester, validateFile, checkSubjectUniqueness, ValidationError };
