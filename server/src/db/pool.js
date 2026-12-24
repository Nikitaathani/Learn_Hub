const mysql = require('mysql2/promise');
const config = require('../config/env');

/**
 * Shared MySQL connection pool (mysql2/promise).
 * All repository code uses parameterized (?) queries only.
 */
const pool = mysql.createPool({
  host: config.db.host,
  port: config.db.port,
  user: config.db.user,
  password: config.db.password,
  database: config.db.database,
  ssl: config.db.ssl,
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
  charset: 'utf8mb4_unicode_ci',
  dateStrings: true,
  timezone: 'Z',
  // MySQL 8 uses caching_sha2_password by default. Over a plain local TCP
  // connection the client must fetch the server public key to encrypt the
  // password; this is a normal local-development setting and does not bypass
  // authentication.
  allowPublicKeyRetrieval: true
});

// Force every physical connection to work in UTC so timestamps stay consistent.
pool.on('connection', (connection) => {
  connection.query("SET time_zone = '+00:00'");
});

async function query(sql, params = []) {
  const [rows] = await pool.query(sql, params);
  return rows;
}

/**
 * Run a callback inside a single transaction. Commits on success, rolls back on error.
 */
async function withTransaction(work) {
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const result = await work(connection);
    await connection.commit();
    return result;
  } catch (err) {
    await connection.rollback();
    throw err;
  } finally {
    connection.release();
  }
}

module.exports = { pool, query, withTransaction };
