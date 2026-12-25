/**
 * Central error handler and 404 handler for the JSON API.
 * Never leaks stack traces or file paths to the client.
 */

// Node/MySQL error codes that mean the database could not be reached at all.
// These are expected operational failures (MySQL stopped, wrong DB_PORT, the
// server dropping the connection) and deserve a clear 503 rather than a
// generic 500.
const DB_CONNECTIVITY_CODES = new Set([
  'ECONNREFUSED',
  'ECONNRESET',
  'EPIPE',
  'ETIMEDOUT',
  'ENOTFOUND',
  'EHOSTUNREACH',
  'ENETUNREACH',
  'EAI_AGAIN',
  'PROTOCOL_CONNECTION_LOST',
  'PROTOCOL_ENQUEUE_AFTER_FATAL_ERROR'
]);

/**
 * Collect the `code` values of an error and any nested errors. A failed MySQL
 * connection surfaces as an AggregateError wrapping the real ECONNREFUSED, so
 * the nested errors have to be inspected too.
 */
function collectErrorCodes(err) {
  const codes = new Set();
  const seen = new Set();
  const visit = (node, depth) => {
    if (!node || typeof node !== 'object' || depth > 5 || seen.has(node)) return;
    seen.add(node);
    if (typeof node.code === 'string') codes.add(node.code);
    if (Array.isArray(node.errors)) {
      for (const inner of node.errors) visit(inner, depth + 1);
    }
  };
  visit(err, 0);
  return codes;
}

/** True when the error means the database is unreachable or unusable. */
function isDatabaseUnavailable(err) {
  if (!err) return false;
  if (err.fatal === true) return true;
  for (const code of collectErrorCodes(err)) {
    if (DB_CONNECTIVITY_CODES.has(code)) return true;
  }
  return false;
}

/** True for MySQL errors (`ER_*`) such as a missing table or column. */
function isDatabaseError(err) {
  if (!err) return false;
  for (const code of collectErrorCodes(err)) {
    if (code.startsWith('ER_')) return true;
  }
  return false;
}

function errorHandler(err, req, res, next) {
  if (res.headersSent) {
    return next(err);
  }

  // Requests rejected by multer because the upload exceeded MAX_FILE_SIZE_MB are
  // surfaced as a clear 413 (Payload Too Large) rather than a generic error.
  if (err && err.code === 'LIMIT_FILE_SIZE') {
    const { maxFileSizeMb } = require('../config/env');
    const message = `File is larger than the limit of ${maxFileSizeMb || 50} MB.`;
    return res.status(413).json({
      error: { code: 'FILE_TOO_LARGE', message, fields: { file: message } }
    });
  }
  if (err && err.code === 'INVALID_FILE_TYPE') {
    return res.status(400).json({ error: { code: 'INVALID_FILE_TYPE', message: err.message, fields: { file: err.message } } });
  }
  if (err && err.code === 'LIMIT_UNEXPECTED_FILE') {
    return res.status(400).json({ error: { code: 'UNEXPECTED_FILE', message: 'Only one file can be uploaded per submission.' } });
  }

  // The database is unreachable (MySQL stopped, wrong DB_* host/port, dropped
  // connection). This is an expected operational failure: report it clearly
  // instead of masking it as a generic 500.
  if (isDatabaseUnavailable(err)) {
    console.error('Database unavailable:', err && err.message ? err.message : err);
    return res.status(503).json({
      error: {
        code: 'DATABASE_UNAVAILABLE',
        message: 'The service cannot reach its database right now. Please try again in a moment.'
      }
    });
  }

  // The database was reached but the query failed (missing table/column, bad
  // data). Surface a clear server error rather than a bare internal error.
  if (isDatabaseError(err)) {
    console.error('Database query error:', err && err.message ? err.message : err);
    return res.status(500).json({
      error: {
        code: 'DATABASE_ERROR',
        message: 'The service could not complete the request because of a database problem. Please try again later.'
      }
    });
  }

  console.error('Unhandled server error:', err && err.message ? err.message : err);
  return res.status(500).json({
    error: { code: 'INTERNAL_ERROR', message: 'An unexpected internal error occurred. Please try again later.' }
  });
}

function notFound(req, res) {
  res.status(404).json({ error: { code: 'NOT_FOUND', message: 'The requested resource does not exist.' } });
}

module.exports = { errorHandler, notFound };
