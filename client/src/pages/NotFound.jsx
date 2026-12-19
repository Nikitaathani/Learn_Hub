import { Link } from 'react-router-dom';

export default function NotFound() {
  return (
    <main style={{ padding: 'var(--space-64) 0' }}>
      <div className="container">
        <div style={{ maxWidth: '580px', margin: '0 auto', textAlign: 'center' }}>
          <div className="card" style={{ padding: 'var(--space-48) var(--space-24)' }}>
            <div style={{ display: 'flex', justifyContent: 'center', marginBottom: 'var(--space-20)' }}>
              <svg width="120" height="120" viewBox="0 0 120 120" fill="none" aria-hidden="true">
                <rect x="25" y="15" width="70" height="90" rx="6" fill="#f8fafc" stroke="#cbd5e1" strokeWidth="2" />
                <line x1="38" y1="35" x2="82" y2="35" stroke="#94a3b8" strokeWidth="2" strokeLinecap="round" />
                <line x1="38" y1="47" x2="70" y2="47" stroke="#94a3b8" strokeWidth="2" strokeLinecap="round" />
                <text x="60" y="76" fontFamily="system-ui, sans-serif" fontSize="20" fontWeight="800" fill="#0f172a" textAnchor="middle">404</text>
                <circle cx="85" cy="85" r="16" fill="#ffffff" stroke="#0d9488" strokeWidth="3" />
                <line x1="97" y1="97" x2="108" y2="108" stroke="#0d9488" strokeWidth="3" strokeLinecap="round" />
              </svg>
            </div>

            <span className="badge badge-neutral" style={{ marginBottom: 'var(--space-12)' }}>Error 404</span>
            <h1 style={{ fontSize: 'var(--font-size-24)', marginBottom: 'var(--space-12)' }}>Page not found</h1>
            <p style={{ color: 'var(--color-text-muted)', marginBottom: 'var(--space-24)', fontSize: 'var(--font-size-16)' }}>
              The academic resource, syllabus note, or page you requested does not exist or may have been relocated.
            </p>

            <div style={{ display: 'flex', gap: 'var(--space-12)', justifyContent: 'center', flexWrap: 'wrap' }}>
              <Link to="/" className="btn btn-primary">Return to home</Link>
              <Link to="/browse" className="btn btn-secondary">Browse catalog</Link>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
