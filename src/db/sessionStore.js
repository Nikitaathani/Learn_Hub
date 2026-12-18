const session = require('express-session');
const db = require('./connection');

class SqliteSessionStore extends session.Store {
  constructor(options = {}) {
    super();
    this.cleanupInterval = options.cleanupInterval || 15 * 60 * 1000; // 15 minutes
    this.intervalId = setInterval(() => this.cleanupExpired(), this.cleanupInterval);
    if (this.intervalId.unref) {
      this.intervalId.unref();
    }
  }

  get(sid, callback) {
    try {
      const now = Date.now();
      const row = db.prepare('SELECT sess FROM sessions WHERE sid = ? AND expired > ?').get(sid, now);
      if (!row) {
        return callback(null, null);
      }
      const data = JSON.parse(row.sess);
      return callback(null, data);
    } catch (err) {
      return callback(err);
    }
  }

  set(sid, sess, callback) {
    try {
      const maxAge = (sess && sess.cookie && sess.cookie.maxAge) ? sess.cookie.maxAge : 24 * 60 * 60 * 1000;
      const expired = Date.now() + maxAge;
      const json = JSON.stringify(sess);

      const stmt = db.prepare(`
        INSERT INTO sessions (sid, sess, expired)
        VALUES (?, ?, ?)
        ON CONFLICT(sid) DO UPDATE SET
          sess = excluded.sess,
          expired = excluded.expired
      `);
      stmt.run(sid, json, expired);
      return callback(null);
    } catch (err) {
      return callback(err);
    }
  }

  destroy(sid, callback) {
    try {
      db.prepare('DELETE FROM sessions WHERE sid = ?').run(sid);
      return callback(null);
    } catch (err) {
      return callback(err);
    }
  }

  touch(sid, sess, callback) {
    try {
      const maxAge = (sess && sess.cookie && sess.cookie.maxAge) ? sess.cookie.maxAge : 24 * 60 * 60 * 1000;
      const expired = Date.now() + maxAge;
      db.prepare('UPDATE sessions SET expired = ? WHERE sid = ?').run(expired, sid);
      return callback(null);
    } catch (err) {
      return callback(err);
    }
  }

  cleanupExpired() {
    try {
      const now = Date.now();
      db.prepare('DELETE FROM sessions WHERE expired <= ?').run(now);
    } catch (err) {
      console.error('Session cleanup error:', err.message);
    }
  }
}

module.exports = SqliteSessionStore;
