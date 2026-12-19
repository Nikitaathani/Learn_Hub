import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import MaterialCard from '../../components/MaterialCard';
import LoadingState from '../../components/LoadingState';
import Alert from '../../components/Alert';
import { materialsApi } from '../../api/materials';

/**
 * Search materials across subjects, topics and semesters. Mirrors materials/search.ejs.
 */
export default function Search() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const qParam = searchParams.get('q') || '';
  const subjectParam = searchParams.get('subject') || '';
  const semesterParam = searchParams.get('semester') || '';

  const [q, setQ] = useState(qParam);
  const [subject, setSubject] = useState(subjectParam);
  const [semester, setSemester] = useState(semesterParam);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [materials, setMaterials] = useState([]);
  const [subjects, setSubjects] = useState([]);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await materialsApi.list({ q: qParam, subject: subjectParam, semester: semesterParam });
      setMaterials(data.materials || []);
      setSubjects(data.subjects || []);
    } catch (err) {
      setError(err);
      setMaterials([]);
    } finally {
      setLoading(false);
    }
  }, [qParam, subjectParam, semesterParam]);

  useEffect(() => {
    setQ(qParam);
    setSubject(subjectParam);
    setSemester(semesterParam);
    load();
  }, [qParam, subjectParam, semesterParam, load]);

  function onSubmit(e) {
    e.preventDefault();
    const params = new URLSearchParams();
    if (q.trim()) params.set('q', q.trim());
    if (subject) params.set('subject', subject);
    if (semester) params.set('semester', semester);
    const qs = params.toString();
    navigate(`/materials/search${qs ? `?${qs}` : ''}`);
  }

  if (loading) return <LoadingState label="Searching materials..." />;

  return (
    <main style={{ padding: 'var(--space-40) 0' }}>
      <div className="container">
        <div style={{ marginBottom: 'var(--space-24)' }}>
          <h1 style={{ fontSize: 'var(--font-size-32)', marginBottom: 'var(--space-8)' }}>Search study resources</h1>
          <p style={{ color: 'var(--color-text-muted)', margin: 0 }}>
            Filter curriculum materials across subjects, topics, and semesters.
          </p>
        </div>

        <div className="card-lift" style={{ padding: 'var(--space-20)', marginBottom: 'var(--space-32)' }}>
          <form
            onSubmit={onSubmit}
            style={{ display: 'grid', gridTemplateColumns: '2fr 1.5fr 1fr auto', gap: 'var(--space-12)', alignItems: 'flex-end' }}
            role="search"
          >
            <div>
              <label htmlFor="search-q" className="form-label">Keyword or topic</label>
              <input
                type="search"
                id="search-q"
                name="q"
                className="form-control field"
                placeholder="E.g. Operating Systems, pointers..."
                value={q}
                onChange={(e) => setQ(e.target.value)}
                aria-label="Search keywords"
              />
            </div>

            <div>
              <label htmlFor="search-subject" className="form-label">Subject</label>
              <select
                id="search-subject"
                name="subject"
                className="form-control field"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                aria-label="Filter by subject"
              >
                <option value="">All subjects</option>
                {subjects.map((sub) => (
                  <option key={sub.id} value={sub.id}>
                    {sub.name} ({sub.code})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="search-semester" className="form-label">Semester</label>
              <select
                id="search-semester"
                name="semester"
                className="form-control field"
                value={semester}
                onChange={(e) => setSemester(e.target.value)}
                aria-label="Filter by semester"
              >
                <option value="">All semesters</option>
                {[1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
                  <option key={i} value={i}>Semester {i}</option>
                ))}
              </select>
            </div>

            <div>
              <button type="submit" className="btn-primary" style={{ padding: '10px 24px', minHeight: '44px' }}>
                Search
              </button>
            </div>
          </form>
        </div>

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 'var(--space-20)' }}>
          <div style={{ fontSize: 'var(--font-size-16)', fontWeight: 700, color: 'var(--color-text-main)' }}>
            {materials.length > 0 ? `Found ${materials.length} ${materials.length === 1 ? 'material' : 'materials'}` : 'Search results'}
          </div>
          <Link
            to="/materials/search"
            className="inline-flex items-center justify-center rounded-lg min-h-[40px] px-4 text-sm font-medium border border-wood/40 bg-white text-ink no-underline hover:bg-sand hover:text-ink hover:border-dusty hover:underline underline-offset-4 active:scale-[0.98] transition-all duration-200 ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-dusty focus-visible:ring-offset-2"
          >
            Reset filters
          </Link>
        </div>

        {error && (
          <div className="mb-6">
            <Alert variant="error">{error.message || 'Could not run the search. Please try again.'}</Alert>
          </div>
        )}

        {!error && materials.length > 0 && (
          <div className="materials-grid">
            {materials.map((item) => (
              <MaterialCard key={item.id} material={item} variant="search" />
            ))}
          </div>
        )}

        {!error && materials.length === 0 && (
          <div className="empty-state">
            <div className="empty-state-svg">
              <svg width="72" height="72" viewBox="0 0 72 72" fill="none" aria-hidden="true">
                <rect x="14" y="10" width="44" height="52" rx="4" fill="#f8fafc" stroke="#cbd5e1" strokeWidth="2" />
                <line x1="22" y1="22" x2="50" y2="22" stroke="#94a3b8" strokeWidth="2" strokeLinecap="round" />
                <line x1="22" y1="30" x2="42" y2="30" stroke="#94a3b8" strokeWidth="2" strokeLinecap="round" />
                <line x1="22" y1="38" x2="34" y2="38" stroke="#94a3b8" strokeWidth="2" strokeLinecap="round" />
                <circle cx="50" cy="50" r="12" fill="#ffffff" stroke="#0d9488" strokeWidth="2.5" />
                <line x1="58.5" y1="58.5" x2="66" y2="66" stroke="#0d9488" strokeWidth="2.5" strokeLinecap="round" />
              </svg>
            </div>
            <h3 className="empty-state-title">No search results found</h3>
            <p className="empty-state-text">
              We could not find any approved resources matching your criteria. Try adjusting your search term, clearing semester filters, or check spelling.
            </p>
            <div>
              <Link
                to="/materials/search"
                className="inline-flex items-center justify-center rounded-lg min-h-[40px] px-4 text-sm font-medium border border-wood/40 bg-white text-ink no-underline hover:bg-sand hover:text-ink hover:border-dusty hover:underline underline-offset-4 active:scale-[0.98] transition-all duration-200 ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-dusty focus-visible:ring-offset-2"
              >
                Clear all filters
              </Link>
            </div>
          </div>
        )}
      </div>
    </main>
  );
}
