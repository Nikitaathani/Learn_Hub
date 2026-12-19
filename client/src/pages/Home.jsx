import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useConfig } from '../context/ConfigContext';
import { configApi } from '../api/config';
import LoadingState from '../components/LoadingState';

export default function Home() {
  const { user } = useAuth();
  const { departmentName, institutionName, maxFileSizeMb } = useConfig();
  const maxMb = maxFileSizeMb || 500;
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await configApi.getHome();
        if (!cancelled) setData(res);
      } catch (err) {
        if (!cancelled) setError(err.message || 'Unable to load the catalog.');
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  if (loading) return <LoadingState label="Loading catalog..." />;

  const subjects = (data && data.subjects) || [];
  const stats = (data && data.stats) || { materials: 0, subjects: 0, quizzes: 0 };
  const canUpload = user && (user.role === 'teacher' || user.role === 'admin');

  return (
    <main>
      {error && (
        <div className="container" style={{ paddingTop: 'var(--space-16)' }}>
          <div className="alert alert-error" role="alert">
            <div className="alert-content"><span>{error}</span></div>
          </div>
        </div>
      )}

      {/* Section 1: Hero */}
      <section className="section-bg" style={{ borderBottom: '1px solid var(--color-border)', padding: '56px 0' }}>
        <div className="container">
          <div className="hero-grid grid grid-cols-1 lg:grid-cols-2 gap-10 items-center">
            <div>
              <h1 className="hero-headline text-ink mb-6">
                Find, share and download study notes, question papers and assignments <span className="accent-italic">for your semester</span>.
              </h1>
              <p className="text-base sm:text-lg text-bark mb-8 max-w-2xl leading-relaxed">
                Centralized academic resource repository and objective assessments for {departmentName}, {institutionName}.
              </p>
              <div className="hero-actions flex items-center gap-4 flex-wrap">
                <Link to="/browse" className="hero-btn-browse">
                  <span>Browse materials</span>
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <line x1="5" y1="12" x2="19" y2="12" />
                    <polyline points="12 5 19 12 12 19" />
                  </svg>
                </Link>
                {canUpload ? (
                  <Link to="/upload" className="hero-btn-upload">Upload a file</Link>
                ) : (
                  <Link to="/quizzes" className="hero-btn-upload">Explore quizzes</Link>
                )}
              </div>
            </div>

            <div className="w-full flex items-center justify-center py-4">
              <div className="float-slow w-full max-w-md">
                <svg width="420" height="340" viewBox="0 0 420 340" fill="none" xmlns="http://www.w3.org/2000/svg" className="w-full h-auto" aria-hidden="true">
                  <rect x="50" y="275" width="320" height="20" rx="10" fill="#DCD1C7" opacity="0.6" />
                  <path d="M45 105 C45 97 51 91 59 91 L145 91 L172 116 L355 116 C363 116 369 122 369 130 L369 265 C369 273 363 279 355 279 L59 279 C51 279 45 273 45 265 Z" fill="#685C54" />
                  <rect x="85" y="55" width="225" height="195" rx="8" fill="#F7F3EE" stroke="#DCD1C7" strokeWidth="2" />
                  <rect x="105" y="75" width="120" height="8" rx="4" fill="#DCD1C7" />
                  <rect x="105" y="95" width="180" height="6" rx="3" fill="#DCD1C7" />
                  <rect x="105" y="111" width="150" height="6" rx="3" fill="#DCD1C7" />
                  <rect x="105" y="127" width="170" height="6" rx="3" fill="#DCD1C7" />
                  <rect x="102" y="70" width="225" height="195" rx="8" fill="#FFFFFF" stroke="#DCD1C7" strokeWidth="2" />
                  <rect x="122" y="90" width="140" height="8" rx="4" fill="#917E71" />
                  <rect x="122" y="110" width="180" height="6" rx="3" fill="#DCD1C7" />
                  <rect x="122" y="126" width="160" height="6" rx="3" fill="#DCD1C7" />
                  <rect x="122" y="142" width="175" height="6" rx="3" fill="#DCD1C7" />
                  <path d="M280 70 L280 142 L295 130 L310 142 L310 70 Z" fill="#616F84" />
                  <rect x="118" y="85" width="225" height="195" rx="8" fill="#F7F3EE" stroke="#917E71" strokeWidth="2" />
                  <rect x="138" y="105" width="130" height="10" rx="5" fill="#616F84" />
                  <rect x="138" y="127" width="180" height="6" rx="3" fill="#DCD1C7" />
                  <rect x="138" y="143" width="170" height="6" rx="3" fill="#DCD1C7" />
                  <rect x="138" y="159" width="150" height="6" rx="3" fill="#DCD1C7" />
                  <rect x="138" y="175" width="175" height="6" rx="3" fill="#DCD1C7" />
                  <path d="M35 155 C35 147 41 141 49 141 L175 141 L202 166 L375 166 C383 166 389 172 389 180 L389 272 C389 280 383 286 375 286 L49 286 C41 286 35 280 35 272 Z" fill="#4F5B6D" />
                  <rect x="35" y="215" width="354" height="10" fill="#616F84" />
                </svg>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Stats strip (real database counts only) */}
      {(stats.materials > 0 || stats.subjects > 0 || stats.quizzes > 0) && (
        <section className="border-b border-wood/30 bg-white py-8">
          <div className="container">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
              <div className="card-lift p-6 text-center">
                <div className="text-3xl font-extrabold text-dusty-dark mb-1">{stats.materials}</div>
                <div className="text-xs uppercase font-bold tracking-wider text-bark">Approved Study Materials</div>
              </div>
              <div className="card-lift p-6 text-center">
                <div className="text-3xl font-extrabold text-dusty-dark mb-1">{stats.subjects}</div>
                <div className="text-xs uppercase font-bold tracking-wider text-bark">Curriculum Subjects</div>
              </div>
              <div className="card-lift p-6 text-center">
                <div className="text-3xl font-extrabold text-dusty-dark mb-1">{stats.quizzes}</div>
                <div className="text-xs uppercase font-bold tracking-wider text-bark">Active Quizzes</div>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Section 2: Search card */}
      <section className="section-white border-b border-wood/30 py-10">
        <div className="container">
          <div className="card-lift bg-white shadow-card p-6 rounded-card border border-wood/40 reveal" style={{ '--i': 0 }}>
            <form action="/materials/search" method="GET" className="grid grid-cols-1 md:grid-cols-12 gap-4 items-center" role="search">
              <div className="md:col-span-4">
                <select name="subject" className="field" aria-label="Filter by subject">
                  <option value="">All subjects</option>
                  {subjects.map((sub) => (
                    <option key={sub.id} value={sub.id}>{sub.name} ({sub.code})</option>
                  ))}
                </select>
              </div>
              <div className="md:col-span-6">
                <input type="search" name="q" className="field" placeholder="Search notes, previous question papers, topics..." aria-label="Search resources" />
              </div>
              <div className="md:col-span-2">
                <button type="submit" className="btn-primary w-full">Search</button>
              </div>
            </form>
          </div>
        </div>
      </section>

      {/* Section 3: Browse by semester */}
      <section className="section-surface-alt border-b border-wood/30 py-16">
        <div className="container">
          <div className="text-center mb-10 reveal" style={{ '--i': 0 }}>
            <h2 className="text-2xl sm:text-3xl font-bold text-ink mb-2">Browse by semester</h2>
            <p className="text-bark mx-auto max-w-xl">Select your current semester to view curated curriculum materials.</p>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-4">
            {[1, 2, 3, 4, 5, 6, 7, 8].map((sem) => (
              <Link
                key={sem}
                to={`/browse?semester=${sem}`}
                className="tile-wipe text-center reveal"
                style={{ '--i': sem % 6 }}
                aria-label={`Browse Semester ${sem} materials`}
              >
                <span className="tile-num block">{sem}</span>
                <span className="text-xs font-bold block mt-1 uppercase tracking-wider">Sem {sem}</span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Section 4: What you can do */}
      <section className="section-white border-b border-wood/30 py-16">
        <div className="container">
          <div className="text-center mb-10 reveal" style={{ '--i': 0 }}>
            <h2 className="text-2xl sm:text-3xl font-bold text-ink mb-2">What you can do</h2>
            <p className="text-bark mx-auto max-w-xl">Centralized tools built for undergraduate learning and faculty resource sharing.</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="card-lift p-6 flex flex-col justify-between reveal" style={{ '--i': 1 }}>
              <div>
                <div className="icon-tile mb-4" aria-hidden="true">
                  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" />
                    <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z" />
                  </svg>
                </div>
                <h3 className="card-title text-xl font-bold mb-2">Browse and download</h3>
                <p className="text-sm text-bark leading-relaxed mb-4">
                  Access lecture notes, past exam papers, and syllabus assignments organized by semester and subject.
                </p>
              </div>
              <div>
                <Link to="/browse" className="link-arrow">
                  <span>Browse catalog</span>
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <line x1="5" y1="12" x2="19" y2="12" />
                    <polyline points="12 5 19 12 12 19" />
                  </svg>
                </Link>
              </div>
            </div>

            <div className="card-lift p-6 flex flex-col justify-between reveal" style={{ '--i': 2 }}>
              {canUpload ? (
                <>
                  <div>
                    <div className="icon-tile mb-4" aria-hidden="true">
                      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                        <polyline points="17 8 12 3 7 8" />
                        <line x1="12" y1="3" x2="12" y2="15" />
                      </svg>
                    </div>
                    <h3 className="card-title text-xl font-bold mb-2">Upload materials</h3>
                    <p className="text-sm text-bark leading-relaxed mb-4">
                      Share course notes and question papers with your department. Teacher uploads are reviewed by administrators before publishing.
                    </p>
                  </div>
                  <div>
                    <Link to="/upload" className="link-arrow">
                      <span>Submit material</span>
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                        <line x1="5" y1="12" x2="19" y2="12" />
                        <polyline points="12 5 19 12 12 19" />
                      </svg>
                    </Link>
                  </div>
                </>
              ) : (
                <>
                  <div>
                    <div className="icon-tile mb-4" aria-hidden="true">
                      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <circle cx="11" cy="11" r="8" />
                        <line x1="21" y1="21" x2="16.65" y2="16.65" />
                      </svg>
                    </div>
                    <h3 className="card-title text-xl font-bold mb-2">Search approved resources</h3>
                    <p className="text-sm text-bark leading-relaxed mb-4">
                      Quickly search verified lecture notes, past exam question papers, and assignments by topic, subject, or semester.
                    </p>
                  </div>
                  <div>
                    <Link to="/materials/search" className="link-arrow">
                      <span>Search catalog</span>
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                        <line x1="5" y1="12" x2="19" y2="12" />
                        <polyline points="12 5 19 12 12 19" />
                      </svg>
                    </Link>
                  </div>
                </>
              )}
            </div>

            <div className="card-lift p-6 flex flex-col justify-between reveal" style={{ '--i': 3 }}>
              <div>
                <div className="icon-tile mb-4" aria-hidden="true">
                  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <circle cx="12" cy="12" r="10" />
                    <path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3" />
                    <line x1="12" y1="17" x2="12.01" y2="17" />
                  </svg>
                </div>
                <h3 className="card-title text-xl font-bold mb-2">Take quizzes</h3>
                <p className="text-sm text-bark leading-relaxed mb-4">
                  Assess your subject mastery with faculty-authored objective quizzes and immediate automated scoring.
                </p>
              </div>
              <div>
                <Link to="/quizzes" className="link-arrow">
                  <span>Explore quizzes</span>
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <line x1="5" y1="12" x2="19" y2="12" />
                    <polyline points="12 5 19 12 12 19" />
                  </svg>
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Section 6: How it works */}
      <section className="section-white border-b border-wood/30 py-16">
        <div className="container">
          <div className="text-center mb-10 reveal" style={{ '--i': 0 }}>
            <h2 className="text-2xl sm:text-3xl font-bold text-ink mb-2">How it works</h2>
            <p className="text-bark mx-auto max-w-xl">A three-step workflow ensuring syllabus alignment and verified quality.</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 relative">
            <div className="card-lift p-6 relative reveal" style={{ '--i': 1 }}>
              <div className="step-badge mb-4">1</div>
              <h3 className="card-title text-xl font-bold mb-2">1. Find</h3>
              <p className="text-sm text-bark leading-relaxed">
                Search notes, past question papers, and lab manuals organized by course subject and semester.
              </p>
            </div>
            <div className="card-lift p-6 relative reveal" style={{ '--i': 2 }}>
              <div className="step-badge mb-4">2</div>
              <h3 className="card-title text-xl font-bold mb-2">2. Faculty upload and review</h3>
              <p className="text-sm text-bark leading-relaxed">
                Teachers submit study resources for approval. Department administrators review submissions for syllabus relevance before publishing to students.
              </p>
            </div>
            <div className="card-lift p-6 relative reveal" style={{ '--i': 3 }}>
              <div className="step-badge mb-4">3</div>
              <h3 className="card-title text-xl font-bold mb-2">3. Test yourself</h3>
              <p className="text-sm text-bark leading-relaxed">
                Attempt objective topic quizzes authored by faculty, receive immediate scores, and track your progress.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Section 7: Course subjects */}
      <section className="section-surface-alt border-b border-wood/30 py-16">
        <div className="container">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-end mb-8 gap-4 reveal" style={{ '--i': 0 }}>
            <div>
              <h2 className="text-2xl sm:text-3xl font-bold text-ink mb-1">Course subjects</h2>
              <p className="text-bark">Curriculum subjects offered across semesters in the department.</p>
            </div>
            <Link to="/browse" className="btn-secondary text-sm">View full catalog</Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {subjects.length > 0 ? (
              subjects.map((sub, idx) => (
                <Link
                  key={sub.id}
                  to={`/browse?subject=${sub.id}`}
                  className="card-lift p-4 flex items-center gap-4 reveal"
                  style={{ '--i': idx % 6 }}
                >
                  <div className="icon-tile flex-shrink-0" aria-hidden="true">
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" />
                      <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z" />
                    </svg>
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="card-title text-base font-bold truncate">{sub.name}</div>
                    <div className="flex items-center gap-2 mt-1">
                      <span className="chip">{sub.code}</span>
                      {sub.material_count > 0 && (
                        <span className="text-xs text-bark font-medium">
                          {sub.material_count} {sub.material_count === 1 ? 'material' : 'materials'}
                        </span>
                      )}
                    </div>
                  </div>
                </Link>
              ))
            ) : (
              <p className="text-bark">No subjects found in the database catalog.</p>
            )}
          </div>
        </div>
      </section>

      {/* Section 8: FAQ */}
      <section className="section-white border-b border-wood/30 py-16">
        <div className="container max-w-4xl">
          <div className="text-center mb-10 reveal" style={{ '--i': 0 }}>
            <h2 className="text-2xl sm:text-3xl font-bold text-ink mb-2">Frequently asked questions</h2>
            <p className="text-bark mx-auto max-w-xl">Clear policies on uploading, verification, and assessments.</p>
          </div>

          <div className="space-y-4">
            <details className="card-lift p-5 reveal" style={{ '--i': 1 }}>
              <summary className="font-bold text-ink cursor-pointer focus:outline-none">Who can upload materials?</summary>
              <div className="mt-3 text-sm text-bark leading-relaxed">
                Only teachers and administrators can upload study materials. Teacher uploads are reviewed and approved by administrators before they become visible to students, while administrator uploads are published immediately. Students can browse, search, view, and download approved materials.
              </div>
            </details>

            {canUpload ? (
              <>
                <details className="card-lift p-5 reveal" style={{ '--i': 2 }}>
                  <summary className="font-bold text-ink cursor-pointer focus:outline-none">What file formats are accepted?</summary>
                  <div className="mt-3 text-sm text-bark leading-relaxed">
                    LearnHub accepts PDF, DOC &amp; DOCX, PPT &amp; PPTX, JPG &amp; JPEG, PNG, MP4.
                  </div>
                </details>
                <details className="card-lift p-5 reveal" style={{ '--i': 3 }}>
                  <summary className="font-bold text-ink cursor-pointer focus:outline-none">Why are uploaded materials marked pending?</summary>
                  <div className="mt-3 text-sm text-bark leading-relaxed">
                    All teacher submissions are reviewed by department administrators to verify syllabus relevance, accuracy, and file integrity before appearing publicly.
                  </div>
                </details>
                <details className="card-lift p-5 reveal" style={{ '--i': 4 }}>
                  <summary className="font-bold text-ink cursor-pointer focus:outline-none">What is the maximum file size limit?</summary>
                  <div className="mt-3 text-sm text-bark leading-relaxed">
                    The maximum upload size is {terminologyNote()} MB per file. Files exceeding this threshold are blocked during upload validation.
                  </div>
                </details>
              </>
            ) : (
              <>
                <details className="card-lift p-5 reveal" style={{ '--i': 2 }}>
                  <summary className="font-bold text-ink cursor-pointer focus:outline-none">How do I view or download study materials?</summary>
                  <div className="mt-3 text-sm text-bark leading-relaxed">
                    Sign in and open Browse or Search to filter by semester or subject. PDFs and images offer a View button that opens inline in a new browser tab, plus a Download button to save a copy locally.
                  </div>
                </details>
                <details className="card-lift p-5 reveal" style={{ '--i': 3 }}>
                  <summary className="font-bold text-ink cursor-pointer focus:outline-none">Why do some resources show only Download instead of View?</summary>
                  <div className="mt-3 text-sm text-bark leading-relaxed">
                    Document formats such as Word (.docx) or slide decks (.pptx) cannot render natively in a secure browser tab, so only Download is shown for those files.
                  </div>
                </details>
              </>
            )}

            <details className="card-lift p-5 reveal" style={{ '--i': 5 }}>
              <summary className="font-bold text-ink cursor-pointer focus:outline-none">Who can create quizzes?</summary>
              <div className="mt-3 text-sm text-bark leading-relaxed">
                Teachers can create and manage topic-wise objective quizzes with automated scoring. Students can attempt any available quiz.
              </div>
            </details>
          </div>
        </div>
      </section>

      {/* About this project */}
      <section className="section-bg border-b border-wood/30 py-16">
        <div className="container max-w-3xl">
          <div className="card-lift p-8 reveal" style={{ '--i': 0 }}>
            <h2 className="text-2xl font-bold text-ink mb-4">About this project</h2>
            <p className="text-base text-ink mb-3 leading-relaxed">
              LearnHub was built by a four-member student team from the {departmentName} at {institutionName}. The project is developed for a Web Technology Lab review.
            </p>
            <p className="text-base text-bark mb-3 leading-relaxed">
              The platform provides a centralized repository for semester lecture notes, previous question papers, and assignments, combined with faculty moderation for academic quality and topic-wise quizzes for self-assessment.
            </p>
            <p className="text-sm text-bark mb-4 leading-relaxed">
              It supports United Nations Sustainable Development Goal 4 (Quality Education), focusing on Target 4.3 (equal access to affordable technical education), Target 4.4 (relevant technical and vocational skills), and Target 4.5 (eliminating disparities in education).
            </p>
            <div className="p-4 bg-paper rounded border border-wood/40 text-xs text-bark">
              <strong>Disclaimer:</strong> LearnHub is an independent student academic project. It is not an official website, service, or publication of {institutionName}.
            </div>
          </div>
        </div>
      </section>

      {/* Closing band */}
      <section className="bg-bark text-white py-14">
        <div className="container text-center max-w-3xl">
          <h3 className="text-2xl sm:text-3xl font-bold text-white mb-6">
            {canUpload
              ? 'Start sharing and accessing verified department study materials today.'
              : 'Access verified department study materials and quizzes today.'}
          </h3>
          <div>
            {user ? (
              <Link to="/browse" className="btn-primary text-base px-8 py-3.5">
                <span>Browse materials</span>
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <line x1="5" y1="12" x2="19" y2="12" />
                  <polyline points="12 5 19 12 12 19" />
                </svg>
              </Link>
            ) : (
              <Link to="/auth/register" className="btn-primary text-base px-8 py-3.5">
                <span>Create an account</span>
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <line x1="5" y1="12" x2="19" y2="12" />
                  <polyline points="12 5 19 12 12 19" />
                </svg>
              </Link>
            )}
          </div>
        </div>
      </section>
    </main>
  );
}
