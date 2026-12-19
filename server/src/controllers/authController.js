const authService = require('../services/authService');
const usersRepository = require('../repositories/usersRepository');

function safeNext(next) {
  if (typeof next === 'string' && next.startsWith('/') && !next.startsWith('//')) {
    return next;
  }
  return null;
}

async function postRegister(req, res, next) {
  try {
    const result = await authService.register(req.body, req.ip);
    if (!result.ok) {
      return res.status(result.status).json({
        error: { code: 'REGISTRATION_FAILED', message: result.error, fields: result.errors },
        values: result.values
      });
    }
    req.session.user = result.user;
    return res.status(201).json({ data: { user: result.user } });
  } catch (err) {
    return next(err);
  }
}

async function postLogin(req, res, next) {
  try {
    const result = await authService.login(req.body);
    if (!result.ok) {
      return res.status(result.status).json({
        error: { code: 'LOGIN_FAILED', message: result.error }
      });
    }
    req.session.user = result.user;
    const nextUrl = safeNext((req.body && req.body.next) || req.query.next);
    return res.json({ data: { user: result.user, next: nextUrl } });
  } catch (err) {
    return next(err);
  }
}

function postLogout(req, res) {
  req.session.destroy(() => {
    res.clearCookie('learnhub_sid');
    res.json({ data: { success: true } });
  });
}

async function getMe(req, res, next) {
  try {
    if (!req.session || !req.session.user) {
      return res.json({ data: { user: null } });
    }
    const fresh = await usersRepository.findById(req.session.user.id);
    if (!fresh || fresh.is_active !== 1) {
      return req.session.destroy(() => {
        res.json({ data: { user: null } });
      });
    }
    const user = { id: fresh.id, name: fresh.name, email: fresh.email, role: fresh.role };
    req.session.user = user;
    return res.json({ data: { user } });
  } catch (err) {
    return next(err);
  }
}

/**
 * Return the current CSRF token (creating one via csrfProtection if needed).
 */
function getCsrf(req, res) {
  res.json({ data: { csrfToken: req.session.csrfToken } });
}

module.exports = { postRegister, postLogin, postLogout, getMe, getCsrf };
