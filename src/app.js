const path = require('path');
const crypto = require('crypto');
const express = require('express');
const helmet = require('helmet');
const session = require('express-session');
const bcrypt = require('bcrypt');
const rateLimit = require('express-rate-limit');
const config = require('./config/env');
const db = require('./db/connection');
const SqliteSessionStore = require('./db/sessionStore');
const { csrfProtection } = require('./middleware/csrf');
const { requireActiveUser, requireRole } = require('./middleware/auth');
const { getAllowedExtensions, getAcceptedFileTypeGroups } = require('./middleware/upload');
const pageController = require('./controllers/pageController');
const materialsController = require('./controllers/materialsController');
const adminController = require('./controllers/adminController');
const quizController = require('./controllers/quizController');

const app = express();

// View engine setup
app.set('views', path.join(__dirname, 'views'));
app.set('view engine', 'ejs');

// App-level default template locals (available across all renders)
app.locals.siteUrl = config.siteUrl;
app.locals.currentPath = '/';
app.locals.user = null;
app.locals.csrfToken = '';
app.locals.hasAdminCode = Boolean(config.adminRegistrationCode && config.adminRegistrationCode.length > 0);
app.locals.maxFileSizeMb = config.maxFileSizeMb;

// Institution context locals
app.locals.institutionName = config.institutionName;
app.locals.departmentName = config.departmentName;
app.locals.departmentShort = config.departmentShort;
app.locals.institutionCity = config.institutionCity;
app.locals.contactEmail = config.contactEmail;
app.locals.allowedEmailDomain = config.allowedEmailDomain;

// Security headers with Helmet
app.use(
  helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        scriptSrc: ["'self'"],
        styleSrc: ["'self'"],
        imgSrc: ["'self'", 'data:'],
        connectSrc: ["'self'"],
        fontSrc: ["'self'"],
        objectSrc: ["'none'"],
        upgradeInsecureRequests: config.nodeEnv === 'production' ? [] : null
      }
    }
  })
);

// Body parsing
app.use(express.urlencoded({ extended: false }));
app.use(express.json());

// Static file serving from public/
app.use(express.static(path.join(__dirname, '../public')));

// SQLite session store
const sessionStore = new SqliteSessionStore();
app.use(
  session({
    store: sessionStore,
    secret: config.sessionSecret,
    resave: false,
    saveUninitialized: false,
    name: 'learnhub_sid',
    cookie: {
      httpOnly: true,
      maxAge: 24 * 60 * 60 * 1000,
      sameSite: 'lax',
      secure: config.nodeEnv === 'production'
    }
  })
);

// CSRF protection for all requests
app.use(csrfProtection);

// Global view variables per request
app.use((req, res, next) => {
  res.locals.siteUrl = config.siteUrl;
  res.locals.currentPath = req.path;
  res.locals.user = (req.session && req.session.user) ? req.session.user : null;

  // Institution context values on res.locals
  res.locals.institutionName = config.institutionName;
  res.locals.departmentName = config.departmentName;
  res.locals.departmentShort = config.departmentShort;
  res.locals.institutionCity = config.institutionCity;
  res.locals.contactEmail = config.contactEmail;
  res.locals.allowedEmailDomain = config.allowedEmailDomain;
  res.locals.hasAdminCode = Boolean(config.adminRegistrationCode && config.adminRegistrationCode.length > 0);
  res.locals.maxFileSizeMb = config.maxFileSizeMb || 500;
  res.locals.allowedExtensions = getAllowedExtensions();
  res.locals.acceptedFileTypeGroups = getAcceptedFileTypeGroups();
  next();
});

// Re-check active status from DB for any authenticated session on every request
app.use((req, res, next) => {
  if (req.session && req.session.user) {
    const freshUser = db.prepare('SELECT id, name, email, role, is_active FROM users WHERE id = ?').get(req.session.user.id);
    if (!freshUser || freshUser.is_active !== 1) {
      return req.session.destroy(() => {
        res.redirect('/login');
      });
    }
    req.session.user.name = freshUser.name;
    req.session.user.email = freshUser.email;
    req.session.user.role = freshUser.role;
    res.locals.user = req.session.user;
  }
  next();
});

// Strict email regex for KLE Tech university addresses
const KLETECH_EMAIL_REGEX = /^[a-z0-9._%+-]+@kletech\.ac\.in$/;

// Rate limiting on registration: 25 requests per 15 minutes per IP
const registerLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 25,
  standardHeaders: true,
  legacyHeaders: false,
  handler: (req, res) => {
    res.status(429).render('pages/auth/register', {
      title: 'Create Account',
      currentPath: '/auth/register',
      values: { name: req.body.name || '', email: req.body.email || '', role: req.body.role || '' },
      errors: {},
      error: 'Too many registration requests from this network. Please wait 15 minutes before trying again.'
    });
  }
});

// Stricter tracking for failed admin code attempts: max 3 attempts per 15 minutes per IP
const failedAdminAttempts = new Map();

function checkAdminFailedAttempts(ip) {
  const now = Date.now();
  const windowMs = 15 * 60 * 1000;
  const entry = failedAdminAttempts.get(ip);
  if (!entry) return true;
  if (now - entry.firstAttempt > windowMs) {
    failedAdminAttempts.delete(ip);
    return true;
  }
  return entry.count < 3;
}

function recordAdminFailedAttempt(ip) {
  const now = Date.now();
  const windowMs = 15 * 60 * 1000;
  const entry = failedAdminAttempts.get(ip);
  if (!entry || now - entry.firstAttempt > windowMs) {
    failedAdminAttempts.set(ip, { count: 1, firstAttempt: now });
  } else {
    entry.count += 1;
  }
}

function timingSafeCompare(provided, expected) {
  if (typeof provided !== 'string' || typeof expected !== 'string') return false;
  const bufA = Buffer.from(provided);
  const bufB = Buffer.from(expected);
  if (bufA.length !== bufB.length) {
    crypto.timingSafeEqual(bufA, bufA);
    return false;
  }
  return crypto.timingSafeEqual(bufA, bufB);
}

// Primary Page Routes
app.get('/', pageController.getHome);
app.get('/privacy-policy', pageController.getPrivacyPolicy);
app.get('/terms', pageController.getTerms);

// Browse Materials Route
app.get('/browse', requireActiveUser, (req, res) => {
  const semester = req.query.semester ? parseInt(req.query.semester, 10) : null;
  const subjectId = req.query.subject ? parseInt(req.query.subject, 10) : null;

  let query = `
    SELECT m.*, s.name as subject_name, s.code as subject_code, u.name as uploader_name
    FROM materials m
    JOIN subjects s ON m.subject_id = s.id
    JOIN users u ON m.uploaded_by = u.id
    WHERE m.status = 'approved'
  `;
  const params = [];

  if (semester) {
    query += ' AND m.semester = ?';
    params.push(semester);
  }
  if (subjectId) {
    query += ' AND m.subject_id = ?';
    params.push(subjectId);
  }
  query += ' ORDER BY m.created_at DESC';

  const materials = db.prepare(query).all(...params);
  const subjects = db.prepare('SELECT id, code, name FROM subjects ORDER BY name ASC').all();
  const selectedSubject = subjectId ? subjects.find(s => s.id === subjectId) : null;

  res.render('pages/materials/browse', {
    title: 'Browse Materials',
    currentPath: '/browse',
    materials,
    subjects,
    selectedSemester: semester,
    selectedSubject
  });
});

// Material upload and management routes (teachers and admins only)
app.get('/upload', requireActiveUser, requireRole('teacher', 'admin'), materialsController.getUpload);
app.post('/upload', requireActiveUser, requireRole('teacher', 'admin'), materialsController.postUpload);
app.get('/materials/upload', requireActiveUser, requireRole('teacher', 'admin'), (req, res) => res.redirect('/upload'));
app.post('/materials/upload', requireActiveUser, requireRole('teacher', 'admin'), (req, res) => res.redirect(307, '/upload'));
app.get('/my-uploads', requireActiveUser, requireRole('teacher', 'admin'), materialsController.getMyUploads);
app.get('/materials/search', requireActiveUser, materialsController.getSearchMaterials);
app.get('/materials/:id/edit', requireActiveUser, requireRole('teacher', 'admin'), materialsController.getEditMaterial);
app.post('/materials/:id/edit', requireActiveUser, requireRole('teacher', 'admin'), materialsController.postEditMaterial);
app.post('/materials/:id/delete', requireActiveUser, requireRole('teacher', 'admin'), materialsController.postDeleteMaterial);
app.get('/materials/:id/view', requireActiveUser, materialsController.viewMaterial);
app.get('/materials/:id/download', requireActiveUser, materialsController.downloadMaterial);
app.get('/materials/:id', requireActiveUser, materialsController.getMaterialDetail);

// Authentication Handlers
function renderLogin(req, res) {
  const nextParam = req.query.next;
  if (req.session && req.session.user) {
    if (nextParam && nextParam.startsWith('/') && !nextParam.startsWith('//')) {
      return res.redirect(nextParam);
    }
    return res.redirect('/');
  }
  res.render('pages/auth/login', {
    title: 'Sign In',
    currentPath: '/auth/login',
    error: null,
    success: null,
    email: '',
    next: nextParam || ''
  });
}

async function handleLogin(req, res) {
  const { email, password, next: nextParam } = req.body;
  const emailLower = (email || '').trim().toLowerCase();

  if (!emailLower || !password) {
    return res.status(400).render('pages/auth/login', {
      title: 'Sign In',
      currentPath: '/auth/login',
      error: 'Email and password are required.',
      success: null,
      email: emailLower,
      next: nextParam || ''
    });
  }

  // Domain check: seeded admin from .env is exempt; all others must be @kletech.ac.in
  const isSeededAdmin = (config.adminEmail && emailLower === config.adminEmail.toLowerCase().trim());
  if (!isSeededAdmin && !KLETECH_EMAIL_REGEX.test(emailLower)) {
    return res.status(400).render('pages/auth/login', {
      title: 'Sign In',
      currentPath: '/auth/login',
      error: 'This site is only for @kletech.ac.in email addresses.',
      success: null,
      email: emailLower,
      next: nextParam || ''
    });
  }

  const user = db.prepare('SELECT id, name, email, password_hash, role, is_active FROM users WHERE email = ?').get(emailLower);
  if (!user) {
    return res.status(400).render('pages/auth/login', {
      title: 'Sign In',
      currentPath: '/auth/login',
      error: 'Invalid email address or password.',
      success: null,
      email: emailLower,
      next: nextParam || ''
    });
  }

  if (user.is_active !== 1) {
    return res.status(403).render('pages/auth/login', {
      title: 'Sign In',
      currentPath: '/auth/login',
      error: 'Your account has been deactivated. Please contact an administrator.',
      success: null,
      email: emailLower,
      next: nextParam || ''
    });
  }

  const match = await bcrypt.compare(password, user.password_hash);
  if (!match) {
    return res.status(400).render('pages/auth/login', {
      title: 'Sign In',
      currentPath: '/auth/login',
      error: 'Invalid email address or password.',
      success: null,
      email: emailLower,
      next: nextParam || ''
    });
  }

  req.session.user = {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role
  };

  const targetUrl = nextParam || req.query.next;
  if (targetUrl && targetUrl.startsWith('/') && !targetUrl.startsWith('//')) {
    return res.redirect(targetUrl);
  }

  res.redirect('/');
}

// Authentication Routes
app.get('/login', renderLogin);
app.post('/login', handleLogin);
app.get('/auth/login', renderLogin);
app.post('/auth/login', handleLogin);

app.get('/register', (req, res) => res.redirect('/auth/register'));

app.get('/auth/register', (req, res) => {
  if (req.session && req.session.user) {
    return res.redirect('/');
  }
  res.render('pages/auth/register', {
    title: 'Create Account',
    currentPath: '/auth/register',
    values: {},
    errors: {},
    error: null
  });
});

app.post('/auth/register', registerLimiter, async (req, res) => {
  const { name, email, password, confirm_password, role, admin_code, terms } = req.body;
  const rawRole = (role || '').trim().toLowerCase();
  const values = {
    name: (name || '').trim(),
    email: (email || '').trim(),
    role: rawRole
  };
  const errors = {};

  // 1. Full name validation: required, 2 to 60 characters, letters, spaces, dots, apostrophes, hyphens
  if (!values.name) {
    errors.name = 'Full name is required.';
  } else if (values.name.length < 2 || values.name.length > 60) {
    errors.name = 'Full name must be between 2 and 60 characters.';
  } else if (!/^[a-zA-Z\s.'-]+$/.test(values.name)) {
    errors.name = 'Full name can only contain letters, spaces, dots, apostrophes, and hyphens.';
  }

  // 2. Email validation: required, valid format, max 254 chars, exactly ^[a-z0-9._%+-]+@kletech\.ac\.in$
  const emailLower = values.email.toLowerCase().trim();
  if (!emailLower) {
    errors.email = 'Email address is required.';
  } else if (emailLower.length > 254) {
    errors.email = 'Email address cannot exceed 254 characters.';
  } else if (!KLETECH_EMAIL_REGEX.test(emailLower)) {
    errors.email = 'Enter your @kletech.ac.in email address.';
  } else {
    const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(emailLower);
    if (existing) {
      errors.email = 'This email is already registered. Log in instead.';
    }
  }

  // 3. Role validation: student, teacher, or admin (if code configured)
  const allowedRoles = ['student', 'teacher'];
  if (config.adminRegistrationCode) {
    allowedRoles.push('admin');
  }

  if (!rawRole) {
    errors.role = 'Please select an account role.';
  } else if (!allowedRoles.includes(rawRole)) {
    errors.role = 'Select a valid role (Student, Teacher, or Admin).';
  }

  // 4. Admin Code verification
  if (rawRole === 'admin') {
    if (!config.adminRegistrationCode) {
      errors.role = 'Administrator registration is currently disabled.';
    } else if (!checkAdminFailedAttempts(req.ip)) {
      return res.status(429).render('pages/auth/register', {
        title: 'Create Account',
        currentPath: '/auth/register',
        values,
        errors: { admin_code: 'Too many failed administrator code attempts. Access temporarily locked for 15 minutes.' },
        error: 'Too many failed administrator code attempts. Access temporarily locked for 15 minutes.'
      });
    } else if (!admin_code || !admin_code.trim()) {
      errors.admin_code = 'Admin access code is required for the Administrator role.';
    } else if (!timingSafeCompare(admin_code.trim(), config.adminRegistrationCode)) {
      recordAdminFailedAttempt(req.ip);
      errors.admin_code = 'Invalid admin access code.';
    }
  }

  // 5. Password validation: 8 to 64 chars, uppercase, lowercase, number, special char, no leading/trailing spaces
  if (!password) {
    errors.password = 'Password is required.';
  } else if (password.length < 8 || password.length > 64) {
    errors.password = 'Password must be between 8 and 64 characters long.';
  } else if (password !== password.trim()) {
    errors.password = 'Password must not contain leading or trailing spaces.';
  } else if (!/[A-Z]/.test(password)) {
    errors.password = 'Password must contain at least one uppercase letter.';
  } else if (!/[a-z]/.test(password)) {
    errors.password = 'Password must contain at least one lowercase letter.';
  } else if (!/[0-9]/.test(password)) {
    errors.password = 'Password must contain at least one number.';
  } else if (!/[!@#$%^&*()_+\-=[\]{};':"\\|,.<>/?~`]/.test(password)) {
    errors.password = 'Password must contain at least one special character.';
  }

  // 6. Confirm password
  if (!confirm_password) {
    errors.confirm_password = 'Please confirm your password.';
  } else if (password !== confirm_password) {
    errors.confirm_password = 'Passwords do not match.';
  }

  // 7. Terms checkbox
  if (!terms || (terms !== 'on' && terms !== 'true' && terms !== '1')) {
    errors.terms = 'You must agree to the Terms and Privacy Policy.';
  }

  if (Object.keys(errors).length > 0) {
    const firstErrorMessage = Object.values(errors)[0];
    return res.status(400).render('pages/auth/register', {
      title: 'Create Account',
      currentPath: '/auth/register',
      values,
      errors,
      error: firstErrorMessage
    });
  }

  const hash = await bcrypt.hash(password, 12);
  const stmt = db.prepare(`
    INSERT INTO users (name, email, password_hash, role, is_active)
    VALUES (?, ?, ?, ?, 1)
  `);
  const result = stmt.run(values.name, emailLower, hash, rawRole);

  // Directly log in after registration
  req.session.user = {
    id: result.lastInsertRowid,
    name: values.name,
    email: emailLower,
    role: rawRole
  };

  return res.redirect('/');
});

app.post('/auth/logout', (req, res) => {
  req.session.destroy(() => {
    res.redirect('/');
  });
});

// Admin moderation and management routes (Admin only)
app.get('/admin', requireActiveUser, requireRole('admin'), adminController.getDashboard);
app.post('/admin/materials/:id/approve', requireActiveUser, requireRole('admin'), adminController.approveMaterial);
app.post('/admin/materials/:id/reject', requireActiveUser, requireRole('admin'), adminController.rejectMaterial);
app.get('/admin/materials/:id/edit', requireActiveUser, requireRole('admin'), materialsController.getEditMaterial);
app.post('/admin/materials/:id/edit', requireActiveUser, requireRole('admin'), materialsController.postEditMaterial);
app.post('/admin/materials/:id/delete', requireActiveUser, requireRole('admin'), materialsController.postDeleteMaterial);
app.post('/admin/users/:id/toggle-status', requireActiveUser, requireRole('admin'), adminController.toggleUserStatus);

// Quiz routes (Protected)
app.get('/quizzes', requireActiveUser, quizController.getQuizzes);
app.get('/quizzes/create', requireActiveUser, quizController.getCreateQuiz);
app.post('/quizzes/create', requireActiveUser, quizController.postCreateQuiz);
app.get('/quizzes/:id/edit', requireActiveUser, quizController.getEditQuiz);
app.post('/quizzes/:id/edit', requireActiveUser, quizController.postEditQuiz);
app.post('/quizzes/:id/delete', requireActiveUser, quizController.postDeleteQuiz);
app.get('/quizzes/:id/attempt', requireActiveUser, quizController.getAttemptQuiz);
app.post('/quizzes/:id/attempt', requireActiveUser, quizController.postAttemptQuiz);
app.get('/quizzes/attempt/:attemptId/results', requireActiveUser, quizController.getAttemptResults);
app.get('/my-attempts', requireActiveUser, quizController.getMyAttempts);
app.get('/quizzes/history', requireActiveUser, quizController.getMyAttempts);

// 404 handler
app.use(pageController.getNotFound);

// Internal server error handler
app.use((err, req, res, next) => {
  console.error('Unhandled server error:', err);
  if (res.headersSent) {
    return next(err);
  }
  res.status(500).render('pages/errors/403', {
    title: 'Server Error',
    message: 'An unexpected internal error occurred. Please try again later.'
  });
});

module.exports = app;
