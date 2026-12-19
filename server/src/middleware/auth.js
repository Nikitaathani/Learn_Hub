const { query } = require('../db/pool');

/**
 * Ensure user is logged in and account is still active in the database.
 * JSON API variant: responds with 401/403 JSON instead of redirects/renders.
 */
async function requireActiveUser(req, res, next) {
  if (!req.session || !req.session.user) {
    return res.status(401).json({ error: { code: 'UNAUTHENTICATED', message: 'Your session expired. Please log in again.' } });
  }

  try {
    const rows = await query('SELECT id, name, email, role, is_active FROM users WHERE id = ?', [req.session.user.id]);
    const freshUser = rows[0];

    if (!freshUser || freshUser.is_active !== 1) {
      return req.session.destroy(() => {
        res.status(403).json({ error: { code: 'ACCOUNT_INACTIVE', message: 'Account inactive.' } });
      });
    }

    req.session.user.name = freshUser.name;
    req.session.user.email = freshUser.email;
    req.session.user.role = freshUser.role;
    req.user = req.session.user;
    return next();
  } catch (err) {
    return next(err);
  }
}

/**
 * Enforce that the authenticated user has one of the allowed roles.
 * Must be placed after requireActiveUser and BEFORE file upload (multer) middleware.
 * @param  {...string} allowedRoles
 */
function requireRole(...allowedRoles) {
  return function (req, res, next) {
    if (!req.session || !req.session.user) {
      return res.status(401).json({ error: { code: 'UNAUTHENTICATED', message: 'Your session expired. Please log in again.' } });
    }

    if (!allowedRoles.includes(req.session.user.role)) {
      return res.status(403).json({
        error: {
          code: 'FORBIDDEN',
          message: 'Access forbidden. Your account role does not permit this action.'
        }
      });
    }

    return next();
  };
}

/**
 * Role check used as a pre-multer guard for uploads. Runs before multer so no file
 * is ever written to disk for an unauthorized request. Identical rule to the original
 * controller-level defense-in-depth check.
 */
function requireUploadRole(req, res, next) {
  if (!req.session || !req.session.user) {
    return res.status(401).json({ error: { code: 'UNAUTHENTICATED', message: 'Authentication required.' } });
  }
  if (!['teacher', 'admin'].includes(req.session.user.role)) {
    return res.status(403).json({
      error: { code: 'FORBIDDEN', message: 'Only teachers and administrators can upload materials.' }
    });
  }
  return next();
}

module.exports = {
  requireActiveUser,
  requireRole,
  requireUploadRole
};
