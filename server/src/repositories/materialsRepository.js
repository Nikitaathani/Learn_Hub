const { query, withTransaction } = require('../db/pool');

const DETAIL_SELECT = `
  SELECT m.*, s.name AS subject_name, s.code AS subject_code, u.name AS uploader_name
  FROM materials m
  JOIN subjects s ON m.subject_id = s.id
  JOIN users u ON m.uploaded_by = u.id
`;

/**
 * All SQL touching the `materials` table.
 */

/**
 * List approved materials with optional semester + subject filters.
 */
async function listApproved({ semester = null, subjectId = null } = {}) {
  let sql = `${DETAIL_SELECT} WHERE m.status = 'approved'`;
  const params = [];

  if (semester) {
    sql += ' AND m.semester = ?';
    params.push(semester);
  }
  if (subjectId) {
    sql += ' AND m.subject_id = ?';
    params.push(subjectId);
  }
  sql += ' ORDER BY m.created_at DESC';
  return query(sql, params);
}

/**
 * Search approved materials by free-text query plus optional filters.
 */
async function searchApproved({ text = '', subjectId = null, semester = null } = {}) {
  let sql = `${DETAIL_SELECT} WHERE m.status = 'approved'`;
  const params = [];

  if (text) {
    const pattern = `%${text.toLowerCase()}%`;
    sql += " AND (LOWER(m.title) LIKE ? OR LOWER(m.topic) LIKE ? OR LOWER(COALESCE(m.description, '')) LIKE ? OR LOWER(s.name) LIKE ?)";
    params.push(pattern, pattern, pattern, pattern);
  }
  if (subjectId) {
    sql += ' AND m.subject_id = ?';
    params.push(subjectId);
  }
  if (semester) {
    sql += ' AND m.semester = ?';
    params.push(semester);
  }
  sql += ' ORDER BY m.created_at DESC';
  return query(sql, params);
}

async function findById(id) {
  const rows = await query('SELECT * FROM materials WHERE id = ?', [id]);
  return rows[0] || null;
}

async function findDetailById(id) {
  const rows = await query(`${DETAIL_SELECT} WHERE m.id = ?`, [id]);
  return rows[0] || null;
}

async function listByUploader(userId) {
  return query(
    `SELECT m.*, s.name AS subject_name, s.code AS subject_code
     FROM materials m
     JOIN subjects s ON m.subject_id = s.id
     WHERE m.uploaded_by = ?
     ORDER BY m.created_at DESC`,
    [userId]
  );
}

async function listByStatus(status) {
  return query(
    `SELECT m.*, s.name AS subject_name, s.code AS subject_code,
            u.name AS uploader_name, u.email AS uploader_email, u.role AS uploader_role
     FROM materials m
     JOIN subjects s ON m.subject_id = s.id
     JOIN users u ON m.uploaded_by = u.id
     WHERE m.status = ?
     ORDER BY m.created_at DESC`,
    [status]
  );
}

async function listAllWithUploader() {
  return query(
    `SELECT m.*, s.name AS subject_name, s.code AS subject_code,
            u.name AS uploader_name, u.email AS uploader_email, u.role AS uploader_role
     FROM materials m
     JOIN subjects s ON m.subject_id = s.id
     JOIN users u ON m.uploaded_by = u.id
     ORDER BY m.created_at DESC`
  );
}

async function findByHash(contentHash) {
  const rows = await query('SELECT id FROM materials WHERE content_hash = ?', [contentHash]);
  return rows[0] || null;
}

async function countApproved() {
  const rows = await query("SELECT COUNT(*) AS count FROM materials WHERE status = 'approved'");
  return rows[0].count || 0;
}

/**
 * Insert a material record. Allowed fields only; values are parameterized.
 */
async function create(fields) {
  const result = await query(
    `INSERT INTO materials (
       title, description, subject_id, topic, semester,
       file_path, original_filename, file_size, mime_type, file_extension,
       material_type, content_hash, status, uploaded_by, reviewed_by, reviewed_at
     ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      fields.title,
      fields.description,
      fields.subject_id,
      fields.topic,
      fields.semester,
      fields.file_path,
      fields.original_filename,
      fields.file_size,
      fields.mime_type,
      fields.file_extension,
      fields.material_type || 'notes',
      fields.content_hash || null,
      fields.status,
      fields.uploaded_by,
      fields.reviewed_by || null,
      fields.reviewed_at || null
    ]
  );
  return result.insertId;
}

/**
 * Update editable metadata. `resetToPending` mirrors the teacher-edit rule
 * (status returns to pending and review fields are cleared).
 */
async function updateMetadata(id, fields, { resetToPending = false } = {}) {
  if (resetToPending) {
    await query(
      `UPDATE materials
       SET title = ?, description = ?, subject_id = ?, topic = ?, semester = ?,
           status = 'pending', rejection_reason = NULL, reviewed_by = NULL, reviewed_at = NULL,
           updated_at = CURRENT_TIMESTAMP
       WHERE id = ?`,
      [fields.title, fields.description, fields.subject_id, fields.topic, fields.semester, id]
    );
    return;
  }

  await query(
    `UPDATE materials
     SET title = ?, description = ?, subject_id = ?, topic = ?, semester = ?,
         updated_at = CURRENT_TIMESTAMP
     WHERE id = ?`,
    [fields.title, fields.description, fields.subject_id, fields.topic, fields.semester, id]
  );
}

async function setApproved(id, reviewerId) {
  await query(
    `UPDATE materials
     SET status = 'approved', rejection_reason = NULL, reviewed_by = ?, reviewed_at = CURRENT_TIMESTAMP,
         updated_at = CURRENT_TIMESTAMP
     WHERE id = ?`,
    [reviewerId, id]
  );
}

async function setRejected(id, reviewerId, reason) {
  await query(
    `UPDATE materials
     SET status = 'rejected', rejection_reason = ?, reviewed_by = ?, reviewed_at = CURRENT_TIMESTAMP,
         updated_at = CURRENT_TIMESTAMP
     WHERE id = ?`,
    [reason, reviewerId, id]
  );
}

async function remove(id) {
  await query('DELETE FROM materials WHERE id = ?', [id]);
}

module.exports = {
  listApproved,
  searchApproved,
  findById,
  findDetailById,
  listByUploader,
  listByStatus,
  listAllWithUploader,
  findByHash,
  countApproved,
  create,
  updateMetadata,
  setApproved,
  setRejected,
  remove,
  withTransaction
};
