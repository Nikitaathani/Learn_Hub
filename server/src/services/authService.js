const crypto = require('crypto');
const bcrypt = require('bcrypt');
const config = require('../config/env');
const usersRepository = require('../repositories/usersRepository');

// Strict email regex for KLE Tech university addresses
const KLETECH_EMAIL_REGEX = /^[a-z0-9._%+-]+@kletech\.ac\.in$/;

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

/**
 * Validate a login attempt. Returns { ok, status, error, user } where user is a
 * session-shaped object on success.
 */
async function login({ email, password }) {
  const emailLower = (email || '').trim().toLowerCase();

  if (!emailLower || !password) {
    return { ok: false, status: 400, error: 'Email and password are required.' };
  }

  // Domain check: seeded admin from .env is exempt; all others must be @kletech.ac.in
  const isSeededAdmin = config.adminEmail && emailLower === config.adminEmail.toLowerCase().trim();
  if (!isSeededAdmin && !KLETECH_EMAIL_REGEX.test(emailLower)) {
    return { ok: false, status: 400, error: 'This site is only for @kletech.ac.in email addresses.' };
  }

  const user = await usersRepository.findByEmail(emailLower);
  if (!user) {
    return { ok: false, status: 400, error: 'Invalid email address or password.' };
  }

  if (user.is_active !== 1) {
    return { ok: false, status: 403, error: 'Your account has been deactivated. Please contact an administrator.' };
  }

  const match = await bcrypt.compare(password, user.password_hash);
  if (!match) {
    return { ok: false, status: 400, error: 'Invalid email address or password.' };
  }

  return {
    ok: true,
    user: { id: user.id, name: user.name, email: user.email, role: user.role }
  };
}

/**
 * Validate and create a new user account.
 * Returns { ok: true, user } on success, or { ok: false, status, errors, error }.
 */
async function register(body, ip) {
  const { name, email, password, confirm_password, role, admin_code, terms } = body || {};
  const rawRole = (role || '').trim().toLowerCase();
  const values = {
    name: (name || '').trim(),
    email: (email || '').trim(),
    role: rawRole
  };
  const errors = {};

  // 1. Full name validation
  if (!values.name) {
    errors.name = 'Full name is required.';
  } else if (values.name.length < 2 || values.name.length > 60) {
    errors.name = 'Full name must be between 2 and 60 characters.';
  } else if (!/^[a-zA-Z\s.'-]+$/.test(values.name)) {
    errors.name = 'Full name can only contain letters, spaces, dots, apostrophes, and hyphens.';
  }

  // 2. Email validation
  const emailLower = values.email.toLowerCase().trim();
  if (!emailLower) {
    errors.email = 'Email address is required.';
  } else if (emailLower.length > 254) {
    errors.email = 'Email address cannot exceed 254 characters.';
  } else if (!KLETECH_EMAIL_REGEX.test(emailLower)) {
    errors.email = 'Enter your @kletech.ac.in email address.';
  } else {
    const existing = await usersRepository.findIdByEmail(emailLower);
    if (existing) {
      errors.email = 'This email is already registered. Log in instead.';
    }
  }

  // 3. Role validation
  const allowedRoles = ['student', 'teacher'];
  if (config.adminRegistrationCode) {
    allowedRoles.push('admin');
  }
  if (!rawRole) {
    errors.role = 'Please select an account role.';
  } else if (!allowedRoles.includes(rawRole)) {
    errors.role = 'Select a valid role (Student, Teacher, or Admin).';
  }

  // 4. Admin code verification (timing-safe, 3-attempt lockout)
  if (rawRole === 'admin') {
    if (!config.adminRegistrationCode) {
      errors.role = 'Administrator registration is currently disabled.';
    } else if (!checkAdminFailedAttempts(ip)) {
      return {
        ok: false,
        status: 429,
        values,
        errors: { admin_code: 'Too many failed administrator code attempts. Access temporarily locked for 15 minutes.' },
        error: 'Too many failed administrator code attempts. Access temporarily locked for 15 minutes.'
      };
    } else if (!admin_code || !admin_code.trim()) {
      errors.admin_code = 'Admin access code is required for the Administrator role.';
    } else if (!timingSafeCompare(admin_code.trim(), config.adminRegistrationCode)) {
      recordAdminFailedAttempt(ip);
      errors.admin_code = 'Invalid admin access code.';
    }
  }

  // 5. Password validation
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
  if (!terms || (terms !== 'on' && terms !== 'true' && terms !== '1' && terms !== true)) {
    errors.terms = 'You must agree to the Terms and Privacy Policy.';
  }

  if (Object.keys(errors).length > 0) {
    return { ok: false, status: 400, values, errors, error: Object.values(errors)[0] };
  }

  const hash = await bcrypt.hash(password, 12);
  const id = await usersRepository.create({ name: values.name, email: emailLower, passwordHash: hash, role: rawRole });

  return {
    ok: true,
    user: { id, name: values.name, email: emailLower, role: rawRole }
  };
}

module.exports = {
  KLETECH_EMAIL_REGEX,
  login,
  register,
  timingSafeCompare,
  checkAdminFailedAttempts,
  recordAdminFailedAttempt
};
