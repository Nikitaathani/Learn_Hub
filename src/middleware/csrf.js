const crypto = require('crypto');

function csrfProtection(req, res, next) {
  if (!req.session) {
    return next(new Error('Session is required for CSRF protection'));
  }

  // Ensure a persistent CSRF token in the session
  if (!req.session.csrfToken) {
    req.session.csrfToken = crypto.randomBytes(32).toString('hex');
  }

  // Expose token to all views through res.locals
  res.locals.csrfToken = req.session.csrfToken;

  // Safe HTTP methods do not require token verification
  const safeMethods = ['GET', 'HEAD', 'OPTIONS'];
  if (safeMethods.includes(req.method)) {
    return next();
  }

  // If request is multipart/form-data, body is parsed downstream by multer.
  // Downstream multipart route handlers must verify CSRF after multer parses req.body.
  if (req.is('multipart/form-data')) {
    return next();
  }

  // For POST, PUT, DELETE, verify the token
  const submittedToken = (req.body && req.body._csrf) ||
    req.headers['x-csrf-token'] ||
    req.headers['csrf-token'];

  if (!submittedToken || typeof submittedToken !== 'string') {
    return res.status(403).render('pages/errors/403', {
      title: 'Action Forbidden: CSRF Token Missing',
      message: 'The form submission was rejected because the CSRF security token was missing. Please refresh and try again.'
    });
  }

  const sessionBuffer = Buffer.from(req.session.csrfToken, 'utf8');
  const submittedBuffer = Buffer.from(submittedToken, 'utf8');

  if (sessionBuffer.length !== submittedBuffer.length || !crypto.timingSafeEqual(sessionBuffer, submittedBuffer)) {
    return res.status(403).render('pages/errors/403', {
      title: 'Action Forbidden: Invalid CSRF Token',
      message: 'The form submission was rejected because the CSRF security token was invalid or expired. Please refresh and try again.'
    });
  }

  next();
}

function validateCsrfToken(req) {
  if (!req.session || !req.session.csrfToken) {
    return false;
  }
  const submittedToken = (req.body && req.body._csrf) ||
    req.headers['x-csrf-token'] ||
    req.headers['csrf-token'];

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
