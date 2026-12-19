const { query } = require('../db/pool');

/**
 * All SQL touching the `users` table. Parameterized (?) queries only.
 */
async function findByEmail(email) {
  const rows = await query(
    'SELECT id, name, email, password_hash, role, is_active FROM users WHERE email = ?',
    [email]
  );
  return rows[0] || null;
}

async function findById(id) {
  const rows = await query(
    'SELECT id, name, email, role, is_active, created_at FROM users WHERE id = ?',
    [id]
  );
  return rows[0] || null;
}

async function findIdByEmail(email) {
  const rows = await query('SELECT id FROM users WHERE email = ?', [email]);
  return rows[0] || null;
}

async function create({ name, email, passwordHash, role }) {
  const result = await query(
    'INSERT INTO users (name, email, password_hash, role, is_active) VALUES (?, ?, ?, ?, 1)',
    [name, email, passwordHash, role]
  );
  return result.insertId;
}

async function listAll() {
  return query(
    'SELECT id, name, email, role, is_active, created_at FROM users ORDER BY created_at DESC'
  );
}

async function setActiveStatus(id, isActive) {
  await query('UPDATE users SET is_active = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?', [isActive, id]);
}

async function upsertAdmin({ name, email, passwordHash }) {
  await query(
    `INSERT INTO users (name, email, password_hash, role, is_active)
     VALUES (?, ?, ?, 'admin', 1)
     ON DUPLICATE KEY UPDATE
       password_hash = VALUES(password_hash),
       role = 'admin',
       is_active = 1,
       updated_at = CURRENT_TIMESTAMP`,
    [name, email, passwordHash]
  );
}

async function findAdminByEmail(email) {
  const rows = await query(
    "SELECT id, email FROM users WHERE LOWER(email) = ? AND role = 'admin'",
    [email]
  );
  return rows[0] || null;
}

module.exports = {
  findByEmail,
  findById,
  findIdByEmail,
  create,
  listAll,
  setActiveStatus,
  upsertAdmin,
  findAdminByEmail
};
