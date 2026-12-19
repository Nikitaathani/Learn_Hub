const fs = require('fs');
const path = require('path');
const { pool } = require('./pool');
const { runMigrations } = require('./migrate');
const config = require('../config/env');

/**
 * Optional, idempotent, one-way migration of existing data from the legacy SQLite
 * database (database.sqlite) into MySQL, preserving IDs and relationships.
 *
 * If database.sqlite does not exist this script is a no-op. Existing MySQL rows with
 * the same primary key are left untouched (INSERT ... ON DUPLICATE KEY UPDATE no-op),
 * so the script can be run repeatedly.
 *
 * better-sqlite3 is used only here and only as a dev dependency.
 */
async function migrateSqlite() {
  const sqlitePath = config.sqlitePath;

  if (!fs.existsSync(sqlitePath)) {
    console.log(`No legacy SQLite database found at ${sqlitePath}. Nothing to migrate.`);
    return { skipped: true };
  }

  let Database;
  try {
    Database = require('better-sqlite3');
  } catch (err) {
    throw new Error('better-sqlite3 is required for the SQLite migration. Run "npm install" in server/ first.');
  }

  const sqlite = new Database(sqlitePath, { readonly: true });

  await runMigrations();

  const summary = {};

  const copyTable = async (table, columns, sqliteQuery) => {
    let rows;
    try {
      rows = sqlite.prepare(sqliteQuery).all();
    } catch (err) {
      // Table may not exist in an older SQLite file.
      console.log(`Skipping ${table}: ${err.message}`);
      summary[table] = 'skipped';
      return;
    }

    if (rows.length === 0) {
      summary[table] = 0;
      return;
    }

    const placeholders = columns.map(() => '?').join(', ');
    const updateClause = columns
      .filter((c) => c !== 'id')
      .map((c) => `${c} = VALUES(${c})`)
      .join(', ');
    const sql = `INSERT INTO ${table} (${columns.join(', ')}) VALUES (${placeholders})
                 ON DUPLICATE KEY UPDATE ${updateClause}`;

    const connection = await pool.getConnection();
    try {
      await connection.beginTransaction();
      let count = 0;
      for (const row of rows) {
        const values = columns.map((c) => (row[c] === undefined ? null : row[c]));
        await connection.query(sql, values);
        count++;
      }
      await connection.commit();
      summary[table] = count;
    } catch (err) {
      await connection.rollback();
      throw err;
    } finally {
      connection.release();
    }
  };

  // Order matters: parents before children.
  await copyTable('users', ['id', 'name', 'email', 'password_hash', 'role', 'is_active', 'created_at', 'updated_at'],
    'SELECT id, name, email, password_hash, role, is_active, created_at, updated_at FROM users');

  await copyTable('subjects', ['id', 'code', 'name', 'created_at'],
    'SELECT id, code, name, created_at FROM subjects');

  await copyTable('materials', [
    'id', 'title', 'description', 'subject_id', 'topic', 'semester',
    'file_path', 'original_filename', 'file_size', 'mime_type', 'file_extension',
    'material_type', 'content_hash', 'status', 'rejection_reason',
    'uploaded_by', 'reviewed_by', 'reviewed_at', 'created_at', 'updated_at'
  ], `SELECT id, title, description, subject_id, topic, semester,
             file_path, original_filename, file_size, mime_type, file_extension,
             material_type, content_hash, status, rejection_reason,
             uploaded_by, reviewed_by, reviewed_at, created_at, updated_at FROM materials`);

  await copyTable('quizzes', ['id', 'title', 'subject_id', 'topic', 'semester', 'created_by', 'created_at', 'updated_at'],
    'SELECT id, title, subject_id, topic, semester, created_by, created_at, updated_at FROM quizzes');

  await copyTable('questions', ['id', 'quiz_id', 'question_text', 'option_a', 'option_b', 'option_c', 'option_d', 'correct_option'],
    'SELECT id, quiz_id, question_text, option_a, option_b, option_c, option_d, correct_option FROM questions');

  await copyTable('attempts', ['id', 'quiz_id', 'user_id', 'score', 'total_questions', 'completed_at'],
    'SELECT id, quiz_id, user_id, score, total_questions, completed_at FROM attempts');

  sqlite.close();

  console.log('\n--- SQLite to MySQL Migration Summary ---');
  for (const [table, count] of Object.entries(summary)) {
    console.log(`${table.padEnd(12)} ${count}`);
  }

  return summary;
}

if (require.main === module) {
  migrateSqlite()
    .then(async () => {
      console.log('Migration finished.');
      await pool.end();
      process.exit(0);
    })
    .catch(async (err) => {
      console.error('Migration failed:', err.message);
      await pool.end().catch(() => {});
      process.exit(1);
    });
}

module.exports = { migrateSqlite };
