import { Link } from 'react-router-dom';

export default function Forbidden() {
  return (
    <main style={{ padding: 'var(--space-64) 0' }}>
      <div className="container">
        <div style={{ maxWidth: '580px', margin: '0 auto', textAlign: 'center' }}>
          <div className="card" style={{ padding: 'var(--space-48) var(--space-24)' }}>
            <div style={{ display: 'flex', justifyContent: 'center', marginBottom: 'var(--space-20)' }}>
              <svg width="120" height="120" viewBox="0 0 120 120" fill="none" aria-hidden="true">
                <rect x="25" y="20" width="70" height="85" rx="6" fill="#f8fafc" stroke="#cbd5e1" strokeWidth="2" />
                <rect x="42" y="60" width="36" height="28" rx="4" fill="#0f172a" />
                <path d="M48 60 V48 C48 41.5 72 41.5 72 48 V60" stroke="#0f172a" strokeWidth="3" fill="none" />
                <circle cx="60" cy="72" r="3" fill="#2dd4bf" />
                <line x1="60" y1="75" x2="60" y2="80" stroke="#2dd4bf" strokeWidth="2" />
              </svg>
            </div>

            <span className="badge badge-rejected" style={{ marginBottom: 'var(--space-12)' }}>Security Notice 403</span>
            <h1 style={{ fontSize: 'var(--font-size-24)', marginBottom: 'var(--space-12)' }}>Access forbidden</h1>
            <p style={{ color: 'var(--color-text-muted)', marginBottom: 'var(--space-24)', fontSize: 'var(--font-size-16)' }}>
              You do not have the required role or security token to access this resource.
            </p>

            <div style={{ display: 'flex', gap: 'var(--space-12)', justifyContent: 'center', flexWrap: 'wrap' }}>
              <Link to="/" className="btn btn-primary">Return to home</Link>
              <Link to="/auth/login" className="btn btn-secondary">Sign in</Link>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
