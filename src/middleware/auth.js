const db = require('../db/connection');

/**
 * Ensure user is logged in and account is active in the database.
 */
function requireActiveUser(req, res, next) {
  if (!req.session || !req.session.user) {
    if (req.xhr || req.headers['x-requested-with'] === 'XMLHttpRequest') {
      return res.status(401).json({ error: 'Your session expired. Please reload the page and log in again.' });
    }
    const nextUrl = req.originalUrl || req.url;
    return res.redirect('/login?next=' + encodeURIComponent(nextUrl));
  }

  const freshUser = db
    .prepare('SELECT id, name, email, role, is_active FROM users WHERE id = ?')
    .get(req.session.user.id);

  if (!freshUser || freshUser.is_active !== 1) {
    return req.session.destroy(() => {
      if (req.xhr || req.headers['x-requested-with'] === 'XMLHttpRequest') {
        return res.status(403).json({ error: 'Account inactive.' });
      }
      res.redirect('/login');
    });
  }

  req.session.user.name = freshUser.name;
  req.session.user.email = freshUser.email;
  req.session.user.role = freshUser.role;
  res.locals.user = req.session.user;
  next();
}

/**
 * Enforce that the authenticated user has one of the allowed roles.
 * Must be placed after requireActiveUser and BEFORE file upload (multer) middleware.
 * @param  {...string} allowedRoles
 */
function requireRole(...allowedRoles) {
  return function (req, res, next) {
    if (!req.session || !req.session.user) {
      if (req.xhr || req.headers['x-requested-with'] === 'XMLHttpRequest') {
        return res.status(401).json({ error: 'Your session expired. Please reload the page and log in again.' });
      }
      const nextUrl = req.originalUrl || req.url;
      return res.redirect('/login?next=' + encodeURIComponent(nextUrl));
    }

    if (!allowedRoles.includes(req.session.user.role)) {
      if (req.xhr || req.headers['x-requested-with'] === 'XMLHttpRequest') {
        return res.status(403).json({
          error: 'Access forbidden. Only teachers and administrators can perform this action.'
        });
      }

      return res.status(403).render('pages/errors/403', {
        title: 'Access Forbidden',
        message: 'Access forbidden. Your account role does not permit uploading or managing materials.'
      });
    }

    next();
  };
}

module.exports = {
  requireActiveUser,
  requireRole
};
