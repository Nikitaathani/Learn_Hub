const fs = require('fs');
const path = require('path');
const db = require('./connection');

/**
 * Idempotent database schema migration.
 * Preserves all existing data and material statuses (including legacy student-uploaded
 * pending submissions, which stay visible to admins only until moderated).
 */
function runMigrations() {
  const schemaPath = path.resolve(__dirname, 'schema.sql');
  const schemaSql = fs.readFileSync(schemaPath, 'utf8');
  db.exec(schemaSql);

  // Safe migration for existing materials table: add material_type and content_hash if absent
  const materialCols = db.prepare('PRAGMA table_info(materials)').all().map(c => c.name);
  if (!materialCols.includes('material_type')) {
    db.prepare("ALTER TABLE materials ADD COLUMN material_type TEXT NOT NULL DEFAULT 'notes'").run();
  }
  if (!materialCols.includes('content_hash')) {
    db.prepare('ALTER TABLE materials ADD COLUMN content_hash TEXT').run();
  }
  db.prepare('CREATE INDEX IF NOT EXISTS idx_materials_content_hash ON materials(content_hash)').run();
}

module.exports = { runMigrations };

if (require.main === module) {
  runMigrations();
  console.log('Database migrations executed successfully.');
}
