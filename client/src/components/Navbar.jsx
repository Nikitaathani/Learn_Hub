import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

function Chevron() {
  return (
    <svg className="dropdown-chevron" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <polyline points="6 9 12 15 18 9" />
    </svg>
  );
}

/**
 * A nav dropdown that mirrors the original click-to-open behaviour (Escape and
 * outside-click close, only one open at a time).
 */
function NavDropdown({ label, children }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    function onDocClick(e) {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false);
    }
    function onKey(e) {
      if (e.key === 'Escape') setOpen(false);
    }
    document.addEventListener('click', onDocClick);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('click', onDocClick);
      document.removeEventListener('keydown', onKey);
    };
  }, []);

  return (
    <li className="nav-dropdown" ref={ref}>
      <button
        type="button"
        className="nav-dropdown-btn nav-link"
        aria-expanded={open}
        aria-haspopup="true"
        onClick={(e) => {
          e.stopPropagation();
          setOpen((v) => !v);
        }}
      >
        <span>{label}</span>
        <Chevron />
      </button>
      <div className={`nav-dropdown-panel${open ? ' is-open' : ''}`} role="menu">
        {children}
      </div>
    </li>
  );
}

function DropdownItem({ to, title, description, icon }) {
  return (
    <Link to={to} className="dropdown-item" role="menuitem" onClick={() => {}}>
      <div className="dropdown-item-icon" aria-hidden="true">{icon}</div>
      <div className="dropdown-item-content">
        <span className="dropdown-item-title">{title}</span>
        <span className="dropdown-item-desc">{description}</span>
      </div>
    </Link>
  );
}

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [search, setSearch] = useState('');
  const userMenuRef = useRef(null);

  useEffect(() => {
    function onDocClick(e) {
      if (userMenuRef.current && !userMenuRef.current.contains(e.target)) setUserMenuOpen(false);
    }
    function onKey(e) {
      if (e.key === 'Escape') setUserMenuOpen(false);
    }
    document.addEventListener('click', onDocClick);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('click', onDocClick);
      document.removeEventListener('keydown', onKey);
    };
  }, []);

  useEffect(() => {
    if (user) setUserMenuOpen(false);
  }, [user]);

  function onSearchSubmit(e) {
    e.preventDefault();
    const q = search.trim();
    navigate(`/materials/search${q ? `?q=${encodeURIComponent(q)}` : ''}`);
  }

  async function onLogout() {
    await logout();
    navigate('/');
  }

  const initials = user && user.name ? user.name.charAt(0).toUpperCase() : 'U';

  return (
    <header className="site-header">
      <div className="container">
        <div className="header-inner">
          <div className="header-brand-group">
            <Link to="/" className="header-brand-link" aria-label="LearnHub Home">
              <img src="/img/learnhub-logo.svg" alt="LearnHub" className="header-brand-logo" width="208" height="50" />
            </Link>
            <div className="header-brand-divider" aria-hidden="true" />
            <div className="header-college-group" aria-label="KLE Technological University, CS">
              <img src="/img/kle-tech-logo.png" alt="KLE Technological University logo" className="header-college-logo" width="44" height="42" />
              <div className="header-college-text">
                <span className="header-college-name">KLE Technological University</span>
                <span className="header-college-dept">CS</span>
              </div>
            </div>
          </div>

          <button
            id="mobileNavToggle"
            className="mobile-toggle"
            aria-expanded={mobileOpen}
            aria-controls="primaryNavMenu"
            aria-label="Toggle navigation menu"
            onClick={() => setMobileOpen((v) => !v)}
          >
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <line x1="3" y1="12" x2="21" y2="12" />
              <line x1="3" y1="6" x2="21" y2="6" />
              <line x1="3" y1="18" x2="21" y2="18" />
            </svg>
          </button>

          <nav id="primaryNavMenu" className={`nav-menu${mobileOpen ? ' is-open' : ''}`} aria-label="Primary navigation">
            <ul className="nav-links">
              <NavDropdown label="Browse">
                <DropdownItem
                  to="/browse"
                  title="By subject"
                  description="Browse syllabus courses across all semesters"
                  icon={<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" /><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z" /></svg>}
                />
                <DropdownItem
                  to="/browse?semester=1"
                  title="By semester"
                  description="Select Semester 1 through 8 directly"
                  icon={<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="4" width="18" height="18" rx="2" ry="2" /><line x1="16" y1="2" x2="16" y2="6" /><line x1="8" y1="2" x2="8" y2="6" /><line x1="3" y1="10" x2="21" y2="10" /></svg>}
                />
                <DropdownItem
                  to="/materials/search"
                  title="Search materials"
                  description="Find notes, question papers, and assignments"
                  icon={<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="11" cy="11" r="8" /><line x1="21" y1="21" x2="16.65" y2="16.65" /></svg>}
                />
              </NavDropdown>

              <NavDropdown label="Quizzes">
                <DropdownItem
                  to="/quizzes"
                  title="All quizzes"
                  description="Browse topic-wise objective assessments"
                  icon={<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10" /><path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3" /><line x1="12" y1="17" x2="12.01" y2="17" /></svg>}
                />
                {user && (
                  <DropdownItem
                    to="/quizzes/history"
                    title="My attempts"
                    description="Review your quiz scores and history"
                    icon={<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10" /><polyline points="12 6 12 12 14 14" /></svg>}
                  />
                )}
                {user && user.role === 'teacher' && (
                  <DropdownItem
                    to="/quizzes/create"
                    title="Create quiz"
                    description="Author a new 4-choice objective quiz"
                    icon={<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10" /><line x1="12" y1="8" x2="12" y2="16" /><line x1="8" y1="12" x2="16" y2="12" /></svg>}
                  />
                )}
              </NavDropdown>

              {user && user.role === 'teacher' && (
                <>
                  <li>
                    <Link to="/upload" className="nav-link font-semibold px-2">Upload</Link>
                  </li>
                  <NavDropdown label="My account">
                    <DropdownItem
                      to="/my-uploads"
                      title="My uploads"
                      description="Check status and manage your submitted resources"
                      icon={<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" /><polyline points="14 2 14 8 20 8" /><line x1="16" y1="13" x2="8" y2="13" /><line x1="16" y1="17" x2="8" y2="17" /></svg>}
                    />
                    <DropdownItem
                      to="/upload"
                      title="Upload material"
                      description="Submit notes, question papers, or assignments"
                      icon={<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" /><polyline points="17 8 12 3 7 8" /><line x1="12" y1="3" x2="12" y2="15" /></svg>}
                    />
                  </NavDropdown>
                </>
              )}

              {user && user.role === 'admin' && (
                <>
                  <li>
                    <Link to="/upload" className="nav-link font-semibold px-2">Upload</Link>
                  </li>
                  <NavDropdown label="Admin">
                    <DropdownItem
                      to="/admin"
                      title="Dashboard"
                      description="System overview and all materials"
                      icon={<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="3" width="7" height="7" /><rect x="14" y="3" width="7" height="7" /><rect x="14" y="14" width="7" height="7" /><rect x="3" y="14" width="7" height="7" /></svg>}
                    />
                    <DropdownItem
                      to="/admin?tab=pending"
                      title="Pending queue"
                      description="Review and approve submitted materials"
                      icon={<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10" /><polyline points="12 6 12 12 14 14" /></svg>}
                    />
                    <DropdownItem
                      to="/admin?tab=users"
                      title="Manage users"
                      description="View registered students and faculty"
                      icon={<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" /><circle cx="9" cy="7" r="4" /><path d="M23 21v-2a4 4 0 0 0-3-3.87" /><path d="M16 3.13a4 4 0 0 1 0 7.75" /></svg>}
                    />
                  </NavDropdown>
                </>
              )}
            </ul>

            <div className="header-right">
              <form className="header-search" role="search" onSubmit={onSearchSubmit}>
                <svg className="header-search-icon" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <circle cx="11" cy="11" r="8" />
                  <line x1="21" y1="21" x2="16.65" y2="16.65" />
                </svg>
                <input
                  type="search"
                  name="q"
                  placeholder="Search notes..."
                  aria-label="Search resources"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
              </form>

              <div className="header-auth-group">
                {user ? (
                  <div className="user-menu-wrapper" id="userMenuWrapper" ref={userMenuRef}>
                    <button
                      type="button"
                      className="user-menu-btn"
                      id="userMenuToggle"
                      aria-expanded={userMenuOpen}
                      aria-haspopup="true"
                      aria-label="User menu"
                      onClick={(e) => {
                        e.stopPropagation();
                        setUserMenuOpen((v) => !v);
                      }}
                    >
                      <span className="user-avatar-initials">{initials}</span>
                      <span className="user-name-text">{user.name}</span>
                      <Chevron />
                    </button>
                    <div className={`user-menu-panel${userMenuOpen ? ' is-open' : ''}`} id="userMenuPanel" role="menu">
                      <div className="user-menu-header">
                        <div className="user-menu-name">{user.name}</div>
                        <div className="user-menu-role">{user.role} &bull; {user.email}</div>
                      </div>
                      <div className="user-menu-divider" />
                      {user.role === 'teacher' && (
                        <>
                          <Link to="/my-uploads" className="user-menu-link" role="menuitem">My uploads</Link>
                          <Link to="/upload" className="user-menu-link" role="menuitem">Upload material</Link>
                          <Link to="/quizzes/history" className="user-menu-link" role="menuitem">Quiz history</Link>
                        </>
                      )}
                      {user.role === 'admin' && (
                        <>
                          <Link to="/admin" className="user-menu-link" role="menuitem">Admin dashboard</Link>
                          <Link to="/admin?tab=pending" className="user-menu-link" role="menuitem">Pending queue</Link>
                          <Link to="/upload" className="user-menu-link" role="menuitem">Upload material</Link>
                        </>
                      )}
                      {user.role === 'student' && (
                        <>
                          <Link to="/browse" className="user-menu-link" role="menuitem">Browse materials</Link>
                          <Link to="/quizzes/history" className="user-menu-link" role="menuitem">Quiz history</Link>
                        </>
                      )}
                      <div className="user-menu-divider" />
                      <form onSubmit={(e) => { e.preventDefault(); onLogout(); }} style={{ margin: 0, padding: '4px' }}>
                        <button type="submit" className="btn-secondary text-sm w-full py-1.5">Log out</button>
                      </form>
                    </div>
                  </div>
                ) : (
                  <>
                    <Link to="/auth/login" className="header-btn-login">Log in</Link>
                    <Link to="/auth/register" className="header-btn-register">
                      <span>Register</span>
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                        <line x1="5" y1="12" x2="19" y2="12" />
                        <polyline points="12 5 19 12 12 19" />
                      </svg>
                    </Link>
                  </>
                )}
              </div>
            </div>
          </nav>
        </div>
      </div>
    </header>
  );
}
