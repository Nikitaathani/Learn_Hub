const fs = require('fs');
const path = require('path');
const mysql = require('mysql2/promise');
const config = require('../config/env');

/**
 * Create every table from schema.sql. Idempotent (CREATE TABLE IF NOT EXISTS),
 * so it is safe to run repeatedly and preserves existing rows.
 *
 * Uses a dedicated short-lived connection with multipleStatements enabled so the
 * full schema file can run in one call. The shared application pool never enables
 * multipleStatements (all app SQL is parameterized single-statement queries).
 */
async function runMigrations() {
  const schemaPath = path.resolve(__dirname, 'schema.sql');
  const schemaSql = fs.readFileSync(schemaPath, 'utf8');

  const connection = await mysql.createConnection({
    host: config.db.host,
    port: config.db.port,
    user: config.db.user,
    password: config.db.password,
    database: config.db.database,
    ssl: config.db.ssl,
    charset: 'utf8mb4_unicode_ci',
    multipleStatements: true,
    allowPublicKeyRetrieval: true
  });

  try {
    await connection.query(schemaSql);
  } finally {
    await connection.end();
  }
}

module.exports = { runMigrations };

if (require.main === module) {
  runMigrations()
    .then(() => {
      console.log('Database migrations executed successfully.');
      process.exit(0);
    })
    .catch((err) => {
      console.error('Migration failed:', err.message);
      process.exit(1);
    });
}
