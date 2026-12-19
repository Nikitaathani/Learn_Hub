const { query } = require('../db/pool');

/**
 * All SQL touching the `subjects` table.
 */
async function listAll() {
  return query('SELECT id, code, name FROM subjects ORDER BY name ASC');
}

async function listWithMaterialCounts() {
  return query(
    `SELECT s.id, s.code, s.name, COUNT(m.id) AS material_count
     FROM subjects s
     LEFT JOIN materials m ON s.id = m.subject_id AND m.status = 'approved'
     GROUP BY s.id, s.code, s.name
     ORDER BY s.name ASC`
  );
}

async function findById(id) {
  const rows = await query('SELECT id, code, name FROM subjects WHERE id = ?', [id]);
  return rows[0] || null;
}

async function findByCode(code) {
  const rows = await query('SELECT id, code, name FROM subjects WHERE UPPER(code) = UPPER(?)', [code]);
  return rows[0] || null;
}

async function count() {
  const rows = await query('SELECT COUNT(*) AS count FROM subjects');
  return rows[0].count || 0;
}

async function upsertMany(subjects) {
  for (const sub of subjects) {
    await query(
      'INSERT INTO subjects (code, name) VALUES (?, ?) ON DUPLICATE KEY UPDATE name = VALUES(name)',
      [sub.code, sub.name]
    );
  }
}

async function deleteUnreferenced() {
  await query(
    `DELETE FROM subjects
     WHERE id NOT IN (SELECT DISTINCT subject_id FROM materials)
       AND id NOT IN (SELECT DISTINCT subject_id FROM quizzes)`
  );
}

module.exports = {
  listAll,
  listWithMaterialCounts,
  findById,
  findByCode,
  count,
  upsertMany,
  deleteUnreferenced
};
