const { query } = require('../db/pool');

/**
 * All SQL touching the `attempts` table.
 */
async function create({ quizId, userId, score, totalQuestions }) {
  const result = await query(
    'INSERT INTO attempts (quiz_id, user_id, score, total_questions) VALUES (?, ?, ?, ?)',
    [quizId, userId, score, totalQuestions]
  );
  return result.insertId;
}

async function findById(id) {
  const rows = await query('SELECT * FROM attempts WHERE id = ?', [id]);
  return rows[0] || null;
}

async function listByUser(userId) {
  return query(
    `SELECT a.id, a.quiz_id, a.score, a.total_questions, a.completed_at,
            q.title AS quiz_title, q.topic AS quiz_topic, q.semester,
            s.name AS subject_name, s.code AS subject_code
     FROM attempts a
     JOIN quizzes q ON a.quiz_id = q.id
     JOIN subjects s ON q.subject_id = s.id
     WHERE a.user_id = ?
     ORDER BY a.completed_at DESC`,
    [userId]
  );
}

async function recentByUser(userId, limit = 5) {
  return query(
    `SELECT a.id, a.quiz_id, a.score, a.total_questions, a.completed_at,
            q.title AS quiz_title, q.topic AS quiz_topic, s.name AS subject_name
     FROM attempts a
     JOIN quizzes q ON a.quiz_id = q.id
     JOIN subjects s ON q.subject_id = s.id
     WHERE a.user_id = ?
     ORDER BY a.completed_at DESC
     LIMIT ?`,
    [userId, limit]
  );
}

module.exports = {
  create,
  findById,
  listByUser,
  recentByUser
};
