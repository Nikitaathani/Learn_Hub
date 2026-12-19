import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useConfig } from '../../context/ConfigContext';
import Alert from '../../components/Alert';

const KLE_PATTERN = /^[a-z0-9._%+-]+@kletech\.ac\.in$/;

export default function Login() {
  const { login } = useAuth();
  const { institutionName } = useConfig();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const next = searchParams.get('next') || '';

  const [form, setForm] = useState({ email: '', password: '' });
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState({});
  const [banner, setBanner] = useState('');
  const [submitting, setSubmitting] = useState(false);

  function validateEmail(value) {
    const val = value.trim().toLowerCase();
    if (!val) return 'Email address is required.';
    const isSeededAdmin = val === 'admin@learnhub.edu';
    if (!isSeededAdmin && !KLE_PATTERN.test(val)) {
      return 'This site is only for @kletech.ac.in email addresses.';
    }
    return '';
  }

  function validatePassword(value) {
    if (!value) return 'Password is required.';
    return '';
  }

  async function onSubmit(e) {
    e.preventDefault();
    const emailError = validateEmail(form.email);
    const passwordError = validatePassword(form.password);
    const nextErrors = {};
    if (emailError) nextErrors.email = emailError;
    if (passwordError) nextErrors.password = passwordError;
    setErrors(nextErrors);

    if (Object.keys(nextErrors).length > 0) {
      setBanner('Please enter your email and password.');
      return;
    }

    setSubmitting(true);
    setBanner('');
    try {
      const data = await login({ email: form.email.trim().toLowerCase(), password: form.password, next });
      navigate(data.next || '/');
    } catch (err) {
      setBanner(err.message || 'Unable to sign in. Please try again.');
      setSubmitting(false);
    }
  }

  return (
    <main className="auth-page-wrapper">
      <div className="auth-card-centered login-card">
        <div>
          <h1 className="auth-card-title">Sign in to LearnHub</h1>
          <p className="auth-card-subtitle">
            Access verified study materials and academic quizzes for {institutionName}.
          </p>
        </div>

        {banner && (
          <Alert variant="error" className="mb-5" style={{ display: 'flex' }}>{banner}</Alert>
        )}

        <form id="loginForm" onSubmit={onSubmit} noValidate>
          <div className="auth-form-group">
            <label htmlFor="email" className="form-label">Email address <span className="required">*</span></label>
            <input
              type="email"
              id="email"
              name="email"
              className="form-control field auth-input-tall"
              placeholder="name@kletech.ac.in"
              value={form.email}
              required
              aria-required="true"
              aria-describedby="email-error"
              aria-invalid={errors.email ? 'true' : 'false'}
              autoComplete="email"
              onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
            />
            <span id="email-error" className="field-error" role="alert" style={{ display: errors.email ? 'block' : 'none' }}>
              {errors.email || ''}
            </span>
          </div>

          <div className="auth-form-group">
            <label htmlFor="password" className="form-label">Password <span className="required">*</span></label>
            <div className="password-toggle-wrapper">
              <input
                type={showPassword ? 'text' : 'password'}
                id="password"
                name="password"
                className="form-control field auth-input-tall"
                placeholder="Enter your password"
                value={form.password}
                required
                aria-required="true"
                aria-describedby="password-error"
                aria-invalid={errors.password ? 'true' : 'false'}
                autoComplete="current-password"
                style={{ paddingRight: '65px' }}
                onChange={(e) => setForm((f) => ({ ...f, password: e.target.value }))}
              />
              <button
                type="button"
                className="password-toggle-btn"
                onClick={() => setShowPassword((v) => !v)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword ? 'Hide' : 'Show'}
              </button>
            </div>
            <span id="password-error" className="field-error" role="alert" style={{ display: errors.password ? 'block' : 'none' }}>
              {errors.password || ''}
            </span>
          </div>

          <button type="submit" id="loginSubmitBtn" className="btn-primary auth-submit-btn" disabled={submitting}>
            <span>{submitting ? 'Signing in...' : 'Sign in'}</span>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <line x1="5" y1="12" x2="19" y2="12" />
              <polyline points="12 5 19 12 12 19" />
            </svg>
          </button>
        </form>

        <div className="auth-secondary-link">
          Do not have an account yet? <Link to="/auth/register">Register here</Link>
        </div>
      </div>
    </main>
  );
}
