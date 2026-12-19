import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useConfig } from '../context/ConfigContext';

export default function Footer() {
  const { user } = useAuth();
  const config = useConfig();
  const {
    departmentShort,
    institutionName,
    institutionCity,
    departmentName
  } = config;

  return (
    <footer className="site-footer">
      <div className="container">
        <div className="footer-inner">
          <div className="footer-columns">
            <div className="footer-brand">
              <div className="footer-brand-logos" style={{ display: 'flex', alignItems: 'center', gap: '16px', marginBottom: '12px', flexWrap: 'wrap' }}>
                <Link to="/" aria-label="LearnHub Home">
                  <img src="/img/learnhub-logo-white.svg" alt="LearnHub" className="footer-brand-logo" width="160" height="38" />
                </Link>
                <div className="footer-kle-tile" style={{ backgroundColor: '#FFFFFF', borderRadius: '6px', padding: '8px', display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}>
                  <img src="/img/kle-tech-logo.png" alt="KLE Technological University logo" style={{ height: '40px', width: 'auto', display: 'block' }} height="40" />
                </div>
              </div>
              <div style={{ fontSize: 'var(--font-size-12)', fontWeight: 700, color: '#F7F3EE', textTransform: 'uppercase', letterSpacing: '0.05em', marginTop: 'var(--space-8)' }}>
                {departmentShort}, {institutionName}, {institutionCity}
              </div>
              <p>
                Centralized academic resource management system for students and teachers of the {departmentName}, {institutionName}.
              </p>
              <div style={{ marginTop: '12px', padding: '10px', backgroundColor: 'var(--color-primary-dark)', border: '1px solid var(--color-border)', borderRadius: 'var(--radius)', fontSize: 'var(--font-size-12)', color: '#FFFFFF', lineHeight: 1.5 }}>
                LearnHub is a student project and is not an official website of {institutionName}.
              </div>
              <div style={{ marginTop: '12px', fontSize: 'var(--font-size-12)', color: '#F7F3EE' }}>
                Supporting UN SDG 4: Quality Education (Targets 4.3, 4.4, 4.5).
              </div>
            </div>

            <div>
              <div className="footer-heading">Browse Catalog</div>
              <ul className="footer-link-list">
                <li><Link to="/browse" className="footer-link">All Subjects</Link></li>
                <li><Link to="/browse?semester=1" className="footer-link">Semester 1</Link></li>
                <li><Link to="/browse?semester=3" className="footer-link">Semester 3</Link></li>
                <li><Link to="/browse?semester=5" className="footer-link">Semester 5</Link></li>
                <li><Link to="/browse?semester=7" className="footer-link">Semester 7</Link></li>
                <li><Link to="/quizzes" className="footer-link">Self-Assessment Quizzes</Link></li>
              </ul>
            </div>

            <div>
              <div className="footer-heading">Account</div>
              <ul className="footer-link-list">
                {user ? (
                  <>
                    {user.role === 'teacher' && (
                      <>
                        <li><Link to="/upload" className="footer-link">Upload material</Link></li>
                        <li><Link to="/my-uploads" className="footer-link">My uploads</Link></li>
                      </>
                    )}
                    {user.role === 'admin' && (
                      <>
                        <li><Link to="/admin" className="footer-link">Admin Dashboard</Link></li>
                        <li><Link to="/upload" className="footer-link">Upload material</Link></li>
                      </>
                    )}
                    {user.role === 'student' && (
                      <>
                        <li><Link to="/browse" className="footer-link">Browse Catalog</Link></li>
                        <li><Link to="/quizzes/history" className="footer-link">My Quiz Attempts</Link></li>
                      </>
                    )}
                  </>
                ) : (
                  <>
                    <li><Link to="/auth/login" className="footer-link">Student / Faculty Login</Link></li>
                    <li><Link to="/auth/register" className="footer-link">Create Account</Link></li>
                  </>
                )}
              </ul>
            </div>

            <div>
              <div className="footer-heading">Legal &amp; Support</div>
              <ul className="footer-link-list">
                <li><Link to="/privacy-policy" className="footer-link">Privacy Policy</Link></li>
                <li><Link to="/terms" className="footer-link">Terms and Conditions</Link></li>
                <li><a href="mailto:contact@example.com" className="footer-link">Contact: contact@example.com</a></li>
                <li><a href="mailto:contact@example.com" className="footer-link">Privacy: contact@example.com</a></li>
              </ul>
            </div>
          </div>

          <div className="footer-bottom">
            <span>LearnHub for {departmentShort}, {institutionName}, {institutionCity}. Built for undergraduate semester curriculum.</span>
            <span>All timestamps UTC.</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
