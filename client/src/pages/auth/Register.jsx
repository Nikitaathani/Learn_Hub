import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useConfig } from '../../context/ConfigContext';
import Alert from '../../components/Alert';

const SPECIAL_CHARS = /[!@#$%^&*()_+\-=[\]{};':"\\|,.<>/?~`]/;
const KLE_EMAIL = /^[a-z0-9._%+-]+@kletech\.ac\.in$/;
const NAME_PATTERN = /^[a-zA-Z\s.'-]+$/;

const CHECKLIST = [
  { id: 'length', label: '8 to 64 characters', test: (v) => v.length >= 8 && v.length <= 64 },
  { id: 'uppercase', label: 'At least one uppercase letter (A-Z)', test: (v) => /[A-Z]/.test(v) },
  { id: 'lowercase', label: 'At least one lowercase letter (a-z)', test: (v) => /[a-z]/.test(v) },
  { id: 'number', label: 'At least one number (0-9)', test: (v) => /[0-9]/.test(v) },
  { id: 'special', label: 'At least one special character (!@#$%^&*)', test: (v) => SPECIAL_CHARS.test(v) },
  { id: 'spaces', label: 'No leading or trailing spaces', test: (v) => v.length > 0 && v === v.trim() }
];

const INITIAL = {
  name: '',
  role: '',
  admin_code: '',
  email: '',
  password: '',
  confirm_password: '',
  terms: false
};

export default function Register() {
  const { register } = useAuth();
  const { hasAdminCode } = useConfig();
  const navigate = useNavigate();

  const [form, setForm] = useState(INITIAL);
  const [show, setShow] = useState({ admin_code: false, password: false, confirm_password: false });
  const [errors, setErrors] = useState({});
  const [banner, setBanner] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const isAdmin = form.role.toLowerCase() === 'admin';

  function set(key, value) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  function validate() {
    const next = {};
    const name = form.name.trim();
    if (!name) next.name = 'Full name is required.';
    else if (name.length < 2 || name.length > 60) next.name = 'Enter between 2 and 60 characters.';
    else if (!NAME_PATTERN.test(name)) next.name = 'Full name can only contain letters, spaces, dots, apostrophes, and hyphens.';

    const email = form.email.trim().toLowerCase();
    if (!email) next.email = 'Email address is required.';
    else if (email.length > 254) next.email = 'Email address cannot exceed 254 characters.';
    else if (!KLE_EMAIL.test(email)) next.email = 'Enter your @kletech.ac.in email address.';

    const role = form.role.trim().toLowerCase();
    if (!role) next.role = 'Please select an account role.';
    else if (!['student', 'teacher', 'admin'].includes(role)) next.role = 'Select a valid role (Student, Teacher, or Admin).';

    if (role === 'admin' && !form.admin_code.trim()) {
      next.admin_code = 'Admin access code is required for the Administrator role.';
    }

    const password = form.password;
    if (!password) next.password = 'Password is required.';
    else if (password.length < 8) next.password = 'Enter at least 8 characters (up to 64).';
    else if (password.length > 64) next.password = 'Password cannot exceed 64 characters.';
    else if (password !== password.trim()) next.password = 'Password must not contain leading or trailing spaces.';
    else if (!/[A-Z]/.test(password)) next.password = 'Include at least one uppercase letter.';
    else if (!/[a-z]/.test(password)) next.password = 'Include at least one lowercase letter.';
    else if (!/[0-9]/.test(password)) next.password = 'Include at least one number.';
    else if (!SPECIAL_CHARS.test(password)) next.password = 'Include at least one special character.';

    if (!form.confirm_password) next.confirm_password = 'Please confirm your password.';
    else if (form.password !== form.confirm_password) next.confirm_password = 'Passwords do not match.';

    if (!form.terms) next.terms = 'You must agree to the Terms and Privacy Policy.';

    return next;
  }

  async function onSubmit(e) {
    e.preventDefault();
    const next = validate();
    setErrors(next);
    if (Object.keys(next).length > 0) {
      setBanner('Please correct the highlighted errors before creating your account.');
      return;
    }

    setSubmitting(true);
    setBanner('');
    try {
      await register({
        name: form.name.trim(),
        email: form.email.trim().toLowerCase(),
        role: form.role.trim().toLowerCase(),
        admin_code: form.admin_code,
        password: form.password,
        confirm_password: form.confirm_password,
        terms: form.terms ? 'on' : ''
      });
      navigate('/');
    } catch (err) {
      setBanner(err.message || 'Registration failed. Please try again.');
      if (err.fields) setErrors(err.fields);
      setSubmitting(false);
    }
  }

  return (
    <main className="auth-page-wrapper">
      <div className="auth-card-centered register-card">
        <div>
          <h1 className="auth-card-title">Create your account</h1>
          <p className="auth-card-subtitle">Register with your official KLE Tech university email.</p>
        </div>

        {banner && (
          <Alert variant="error" className="mb-5" style={{ display: 'flex' }}>{banner}</Alert>
        )}

        <form id="registerForm" onSubmit={onSubmit} noValidate>
          <div className="register-row">
            <div className="auth-form-group" style={{ marginBottom: 0 }}>
              <label htmlFor="name" className="form-label">Full name <span className="required">*</span></label>
              <input
                type="text"
                id="name"
                name="name"
                className="form-control field auth-input-tall"
                placeholder="Alex Morgan"
                value={form.name}
                autoComplete="name"
                required
                aria-required="true"
                aria-describedby="name-hint name-error"
                aria-invalid={errors.name ? 'true' : 'false'}
                onChange={(e) => set('name', e.target.value)}
              />
              <span id="name-error" className="field-error" role="alert" style={{ display: errors.name ? 'block' : 'none' }}>
                {errors.name || ''}
              </span>
            </div>

            <div className="auth-form-group" style={{ marginBottom: 0 }}>
              <label htmlFor="role" className="form-label">Role <span className="required">*</span></label>
              <select
                id="role"
                name="role"
                className="form-control field auth-input-tall"
                required
                aria-required="true"
                aria-describedby="role-error"
                aria-invalid={errors.role ? 'true' : 'false'}
                value={form.role}
                onChange={(e) => set('role', e.target.value)}
              >
                <option value="">Select your role...</option>
                <option value="student">Student</option>
                <option value="teacher">Teacher</option>
                {hasAdminCode && <option value="admin">Admin</option>}
              </select>
              <span id="role-error" className="field-error" role="alert" style={{ display: errors.role ? 'block' : 'none' }}>
                {errors.role || ''}
              </span>
            </div>
          </div>

          <div className="auth-form-group" id="adminCodeGroup" style={{ display: isAdmin ? 'block' : 'none' }}>
            <label htmlFor="admin_code" className="form-label">Admin access code <span className="required">*</span></label>
            <div className="password-toggle-wrapper">
              <input
                type={show.admin_code ? 'text' : 'password'}
                id="admin_code"
                name="admin_code"
                className="form-control field auth-input-tall"
                placeholder="Enter departmental admin access code"
                autoComplete="off"
                aria-describedby="admin_code-hint admin_code-error"
                aria-invalid={errors.admin_code ? 'true' : 'false'}
                style={{ paddingRight: '65px' }}
                value={form.admin_code}
                onChange={(e) => set('admin_code', e.target.value)}
              />
              <button
                type="button"
                className="password-toggle-btn"
                onClick={() => setShow((s) => ({ ...s, admin_code: !s.admin_code }))}
                aria-label="Toggle admin access code visibility"
              >
                {show.admin_code ? 'Hide' : 'Show'}
              </button>
            </div>
            <div id="admin_code-hint" className="form-hint" style={{ marginTop: '6px' }}>
              Required for administrator accounts. Kept confidential by department chairs.
            </div>
            <span id="admin_code-error" className="field-error" role="alert" style={{ display: errors.admin_code ? 'block' : 'none' }}>
              {errors.admin_code || ''}
            </span>
          </div>

          <div className="auth-form-group">
            <label htmlFor="email" className="form-label">College email <span className="required">*</span></label>
            <input
              type="email"
              id="email"
              name="email"
              className="form-control field auth-input-tall"
              placeholder="name@kletech.ac.in"
              value={form.email}
              autoComplete="email"
              required
              aria-required="true"
              aria-describedby="email-hint email-error"
              aria-invalid={errors.email ? 'true' : 'false'}
              onChange={(e) => set('email', e.target.value)}
            />
            <div id="email-hint" className="form-hint" style={{ marginTop: '6px', fontSize: '13px', color: 'var(--color-text-muted)' }}>
              Use your college email if you have one (@kletech.ac.in).
            </div>
            <span id="email-error" className="field-error" role="alert" style={{ display: errors.email ? 'block' : 'none' }}>
              {errors.email || ''}
            </span>
          </div>

          <div className="auth-form-group">
            <label htmlFor="password" className="form-label">Password <span className="required">*</span></label>
            <div className="password-toggle-wrapper">
              <input
                type={show.password ? 'text' : 'password'}
                id="password"
                name="password"
                className="form-control field auth-input-tall"
                placeholder="Create a strong password"
                autoComplete="new-password"
                required
                aria-required="true"
                aria-describedby="password-checklist password-error"
                aria-invalid={errors.password ? 'true' : 'false'}
                style={{ paddingRight: '65px' }}
                value={form.password}
                onChange={(e) => set('password', e.target.value)}
              />
              <button
                type="button"
                className="password-toggle-btn"
                onClick={() => setShow((s) => ({ ...s, password: !s.password }))}
                aria-label="Toggle password visibility"
              >
                {show.password ? 'Hide' : 'Show'}
              </button>
            </div>

            <div className="password-checklist-block">
              <div style={{ fontSize: '12px', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em', color: 'var(--color-text-muted)', marginBottom: '8px' }}>
                Password Requirements
              </div>
              <ul id="passwordChecklist" className="password-checklist" aria-label="Password requirement checklist">
                {CHECKLIST.map((item) => {
                  const met = item.test(form.password);
                  return (
                    <li key={item.id} id={`req-${item.id}`} className={`checklist-item${met ? ' is-met' : ''}`}>
                      <span className="checklist-icon" aria-hidden="true">{met ? '\u2713' : '\u25CB'}</span>
                      <span className="checklist-status">{met ? 'Met' : 'Unmet'}</span>
                      <span>{item.label}</span>
                    </li>
                  );
                })}
              </ul>
            </div>

            <span id="password-error" className="field-error" role="alert" style={{ display: errors.password ? 'block' : 'none' }}>
              {errors.password || ''}
            </span>
          </div>

          <div className="auth-form-group">
            <label htmlFor="confirm_password" className="form-label">Confirm password <span className="required">*</span></label>
            <div className="password-toggle-wrapper">
              <input
                type={show.confirm_password ? 'text' : 'password'}
                id="confirm_password"
                name="confirm_password"
                className="form-control field auth-input-tall"
                placeholder="Re-enter your password"
                autoComplete="new-password"
                required
                aria-required="true"
                aria-describedby="confirm_password-error"
                aria-invalid={errors.confirm_password ? 'true' : 'false'}
                style={{ paddingRight: '65px' }}
                value={form.confirm_password}
                onChange={(e) => set('confirm_password', e.target.value)}
              />
              <button
                type="button"
                className="password-toggle-btn"
                onClick={() => setShow((s) => ({ ...s, confirm_password: !s.confirm_password }))}
                aria-label="Toggle confirm password visibility"
              >
                {show.confirm_password ? 'Hide' : 'Show'}
              </button>
            </div>
            <span id="confirm_password-error" className="field-error" role="alert" style={{ display: errors.confirm_password ? 'block' : 'none' }}>
              {errors.confirm_password || ''}
            </span>
          </div>

          <div className="auth-form-group">
            <div className="form-check">
              <input
                type="checkbox"
                id="terms"
                name="terms"
                className="form-check-input"
                required
                aria-required="true"
                aria-describedby="terms-error"
                aria-invalid={errors.terms ? 'true' : 'false'}
                checked={form.terms}
                onChange={(e) => set('terms', e.target.checked)}
              />
              <label htmlFor="terms" className="form-check-label" style={{ fontSize: '14px' }}>
                I agree to the <Link to="/terms" target="_blank" rel="noopener">Terms</Link> and <Link to="/privacy-policy" target="_blank" rel="noopener">Privacy Policy</Link>. <span className="required">*</span>
              </label>
            </div>
            <span id="terms-error" className="field-error" role="alert" style={{ display: errors.terms ? 'block' : 'none' }}>
              {errors.terms || ''}
            </span>
          </div>

          <button type="submit" id="submitBtn" className="btn-primary auth-submit-btn" disabled={submitting}>
            <span>{submitting ? 'Creating account...' : 'Create account'}</span>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <line x1="5" y1="12" x2="19" y2="12" />
              <polyline points="12 5 19 12 12 19" />
            </svg>
          </button>
        </form>

        <div className="auth-secondary-link">
          Already registered? <Link to="/auth/login">Sign in here</Link>
        </div>
      </div>
    </main>
  );
}
