const crypto = require('crypto');

/**
 * CSRF protection for the JSON API.
 *
 * A persistent token is stored in the session and returned to the client via
 * GET /api/auth/csrf. Every state-changing request must supply it in the
 * X-CSRF-Token header (or a `_csrf` body field). multipart/form-data bodies are
 * parsed downstream by multer, so multipart routes verify the token afterwards
 * using validateCsrfToken().
 */
function csrfProtection(req, res, next) {
  if (!req.session) {
    return next(new Error('Session is required for CSRF protection'));
  }

  if (!req.session.csrfToken) {
    req.session.csrfToken = crypto.randomBytes(32).toString('hex');
  }

  const safeMethods = ['GET', 'HEAD', 'OPTIONS'];
  if (safeMethods.includes(req.method)) {
    return next();
  }

  // multipart/form-data is parsed downstream by multer; verify after parsing.
  if (req.is && req.is('multipart/form-data')) {
    return next();
  }

  const submittedToken = extractSubmittedToken(req);

  if (!submittedToken || typeof submittedToken !== 'string') {
    return res.status(403).json({
      error: {
        code: 'CSRF_MISSING',
        message: 'The request was rejected because the CSRF security token was missing. Please refresh and try again.'
      }
    });
  }

  const sessionBuffer = Buffer.from(req.session.csrfToken, 'utf8');
  const submittedBuffer = Buffer.from(submittedToken, 'utf8');

  if (sessionBuffer.length !== submittedBuffer.length || !crypto.timingSafeEqual(sessionBuffer, submittedBuffer)) {
    return res.status(403).json({
      error: {
        code: 'CSRF_INVALID',
        message: 'The request was rejected because the CSRF security token was invalid or expired. Please refresh and try again.'
      }
    });
  }

  return next();
}

function extractSubmittedToken(req) {
  return (
    (req.body && req.body._csrf) ||
    req.headers['x-csrf-token'] ||
    req.headers['csrf-token'] ||
    null
  );
}

/**
 * Verify the CSRF token manually (used after multer parses multipart bodies and
 * inside controllers that need an explicit check).
 */
function validateCsrfToken(req) {
  if (!req.session || !req.session.csrfToken) {
    return false;
  }
  const submittedToken = extractSubmittedToken(req);
  if (!submittedToken || typeof submittedToken !== 'string') {
    return false;
  }
  const sessionBuffer = Buffer.from(req.session.csrfToken, 'utf8');
  const submittedBuffer = Buffer.from(submittedToken, 'utf8');
  if (sessionBuffer.length !== submittedBuffer.length) {
    return false;
  }
  return crypto.timingSafeEqual(sessionBuffer, submittedBuffer);
}

module.exports = { csrfProtection, validateCsrfToken };
