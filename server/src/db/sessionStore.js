const session = require('express-session');
const { pool } = require('./pool');

/**
 * MySQL-backed express-session store.
 *
 * Mirrors the original SqliteSessionStore interface (get/set/destroy/touch plus a
 * periodic cleanup of expired rows). `expired` stores the absolute expiry time as
 * Unix milliseconds, matching the old Date.now() + maxAge semantics.
 */
class MysqlSessionStore extends session.Store {
  constructor(options = {}) {
    super();
    this.cleanupInterval = options.cleanupInterval || 15 * 60 * 1000; // 15 minutes
    this.intervalId = setInterval(() => this.cleanupExpired(), this.cleanupInterval);
    if (this.intervalId.unref) {
      this.intervalId.unref();
    }
  }

  get(sid, callback) {
    const now = Date.now();
    pool
      .query('SELECT sess FROM sessions WHERE sid = ? AND expired > ?', [sid, now])
      .then(([rows]) => {
        if (!rows.length) return callback(null, null);
        let data;
        try {
          data = JSON.parse(rows[0].sess);
        } catch (parseErr) {
          return callback(null, null);
        }
        return callback(null, data);
      })
      .catch((err) => callback(err));
  }

  set(sid, sess, callback) {
    const maxAge = sess && sess.cookie && sess.cookie.maxAge ? sess.cookie.maxAge : 24 * 60 * 60 * 1000;
    const expired = Date.now() + maxAge;
    let json;
    try {
      json = JSON.stringify(sess);
    } catch (err) {
      return callback(err);
    }

    pool
      .query(
        `INSERT INTO sessions (sid, sess, expired)
         VALUES (?, ?, ?)
         ON DUPLICATE KEY UPDATE sess = VALUES(sess), expired = VALUES(expired)`,
        [sid, json, expired]
      )
      .then(() => callback(null))
      .catch((err) => callback(err));
  }

  destroy(sid, callback) {
    pool
      .query('DELETE FROM sessions WHERE sid = ?', [sid])
      .then(() => callback(null))
      .catch((err) => callback(err));
  }

  touch(sid, sess, callback) {
    const maxAge = sess && sess.cookie && sess.cookie.maxAge ? sess.cookie.maxAge : 24 * 60 * 60 * 1000;
    const expired = Date.now() + maxAge;
    pool
      .query('UPDATE sessions SET expired = ? WHERE sid = ?', [expired, sid])
      .then(() => callback(null))
      .catch((err) => callback(err));
  }

  cleanupExpired() {
    const now = Date.now();
    pool
      .query('DELETE FROM sessions WHERE expired <= ?', [now])
      .catch((err) => console.error('Session cleanup error:', err.message));
  }
}

module.exports = MysqlSessionStore;
