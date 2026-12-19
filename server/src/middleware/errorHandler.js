/**
 * Central error handler and 404 handler for the JSON API.
 * Never leaks stack traces or file paths to the client.
 */
function errorHandler(err, req, res, next) {
  if (res.headersSent) {
    return next(err);
  }

  // Multer-specific errors are surfaced as clean 400 responses where relevant.
  if (err && err.code === 'LIMIT_FILE_SIZE') {
    const { maxFileSizeMb } = require('../config/env');
    return res.status(400).json({
      error: { code: 'FILE_TOO_LARGE', message: `File is larger than ${maxFileSizeMb || 500} MB limit.`, fields: { file: `File is larger than ${maxFileSizeMb || 500} MB limit.` } }
    });
  }
  if (err && err.code === 'INVALID_FILE_TYPE') {
    return res.status(400).json({ error: { code: 'INVALID_FILE_TYPE', message: err.message, fields: { file: err.message } } });
  }
  if (err && err.code === 'LIMIT_UNEXPECTED_FILE') {
    return res.status(400).json({ error: { code: 'UNEXPECTED_FILE', message: 'Only one file can be uploaded per submission.' } });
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
