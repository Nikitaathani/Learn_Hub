const { query, withTransaction } = require('../db/pool');

/**
 * All SQL touching the `quizzes` and `questions` tables.
 */

async function list({ subjectId = null, semester = null } = {}) {
  let sql = `
    SELECT q.id, q.title, q.topic, q.semester, q.created_at, q.created_by,
           s.name AS subject_name, s.code AS subject_code,
           u.name AS creator_name,
           (SELECT COUNT(*) FROM questions WHERE quiz_id = q.id) AS question_count
    FROM quizzes q
    JOIN subjects s ON q.subject_id = s.id
    JOIN users u ON q.created_by = u.id
    WHERE 1 = 1
  `;
  const params = [];
  if (subjectId) {
    sql += ' AND q.subject_id = ?';
    params.push(subjectId);
  }
  if (semester) {
    sql += ' AND q.semester = ?';
    params.push(semester);
  }
  sql += ' ORDER BY q.created_at DESC';
  return query(sql, params);
}

async function listByCreator(userId) {
  return query(
    `SELECT q.id, q.title, q.topic, q.semester, q.created_at,
            s.name AS subject_name, s.code AS subject_code,
            (SELECT COUNT(*) FROM questions WHERE quiz_id = q.id) AS question_count
     FROM quizzes q
     JOIN subjects s ON q.subject_id = s.id
     WHERE q.created_by = ?
     ORDER BY q.created_at DESC`,
    [userId]
  );
}

async function findById(id) {
  const rows = await query('SELECT * FROM quizzes WHERE id = ?', [id]);
  return rows[0] || null;
}

async function findDetailById(id) {
  const rows = await query(
    `SELECT q.*, s.name AS subject_name, s.code AS subject_code
     FROM quizzes q
     JOIN subjects s ON q.subject_id = s.id
     WHERE q.id = ?`,
    [id]
  );
  return rows[0] || null;
}

async function listQuestions(quizId) {
  return query('SELECT * FROM questions WHERE quiz_id = ? ORDER BY id ASC', [quizId]);
}

async function listQuestionsForAttempt(quizId) {
  return query(
    `SELECT id, quiz_id, question_text, option_a, option_b, option_c, option_d
     FROM questions WHERE quiz_id = ? ORDER BY id ASC`,
    [quizId]
  );
}

async function listAnswerKey(quizId) {
  return query('SELECT id, correct_option FROM questions WHERE quiz_id = ?', [quizId]);
}

async function count() {
  const rows = await query('SELECT COUNT(*) AS count FROM quizzes');
  return rows[0].count || 0;
}

/**
 * Create a quiz plus its questions in a single transaction. Returns the quiz id.
 */
async function create({ title, subjectId, topic, semester, createdBy, questions }) {
  return withTransaction(async (conn) => {
    const [quizResult] = await conn.query(
      'INSERT INTO quizzes (title, subject_id, topic, semester, created_by) VALUES (?, ?, ?, ?, ?)',
      [title, subjectId, topic, semester, createdBy]
    );
    const quizId = quizResult.insertId;
    await insertQuestions(conn, quizId, questions);
    return quizId;
  });
}

async function insertQuestions(conn, quizId, questions) {
  const sql = `
    INSERT INTO questions (quiz_id, question_text, option_a, option_b, option_c, option_d, correct_option)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `;
  for (const q of questions) {
    const correctOpt = ['A', 'B', 'C', 'D'].includes(q.correct_option) ? q.correct_option : 'A';
    await conn.query(sql, [
      quizId,
      (q.question_text || '').trim(),
      (q.option_a || '').trim(),
      (q.option_b || '').trim(),
      (q.option_c || '').trim(),
      (q.option_d || '').trim(),
      correctOpt
    ]);
  }
}

/**
 * Update a quiz. When questions are supplied, existing questions are replaced.
 */
async function update({ id, title, subjectId, topic, semester, questions }) {
  return withTransaction(async (conn) => {
    await conn.query(
      `UPDATE quizzes SET title = ?, subject_id = ?, topic = ?, semester = ?, updated_at = CURRENT_TIMESTAMP
       WHERE id = ?`,
      [title, subjectId, topic, semester, id]
    );
    if (questions && questions.length > 0) {
      await conn.query('DELETE FROM questions WHERE quiz_id = ?', [id]);
      await insertQuestions(conn, id, questions);
    }
  });
}

async function remove(id) {
  await query('DELETE FROM quizzes WHERE id = ?', [id]);
}

module.exports = {
  list,
  listByCreator,
  findById,
  findDetailById,
  listQuestions,
  listQuestionsForAttempt,
  listAnswerKey,
  count,
  create,
  update,
  remove
};
