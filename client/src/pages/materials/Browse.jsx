import { useCallback, useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import Breadcrumb from '../../components/Breadcrumb';
import MaterialCard from '../../components/MaterialCard';
import LoadingState from '../../components/LoadingState';
import Alert from '../../components/Alert';
import { materialsApi } from '../../api/materials';
import { useAuth } from '../../context/AuthContext';

/**
 * Browse materials by semester and subject. Mirrors materials/browse.ejs.
 */
export default function Browse() {
  const [searchParams] = useSearchParams();
  const { user } = useAuth();

  const semParam = searchParams.get('semester') || '';
  const subParam = searchParams.get('subject') || '';

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [materials, setMaterials] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [selectedSemester, setSelectedSemester] = useState(null);
  const [selectedSubject, setSelectedSubject] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await materialsApi.list({ semester: semParam, subject: subParam });
      setMaterials(data.materials || []);
      setSubjects(data.subjects || []);
      setSelectedSemester(data.selectedSemester);
      setSelectedSubject(data.selectedSubject || null);
    } catch (err) {
      setError(err);
      setMaterials([]);
    } finally {
      setLoading(false);
    }
  }, [semParam, subParam]);

  useEffect(() => {
    load();
  }, [load]);

  if (loading) return <LoadingState label="Loading materials..." />;

  const hasSub = Boolean(selectedSubject);
  const hasSem = Boolean(selectedSemester);

  const breadcrumbItems = [{ label: 'Home', href: '/' }];
  if (hasSub && hasSem) {
    breadcrumbItems.push({ label: 'Subjects', href: '/browse' });
    breadcrumbItems.push({ label: selectedSubject.name, href: `/browse?subject=${selectedSubject.id}` });
    breadcrumbItems.push({ label: `Semester ${selectedSemester}` });
  } else if (hasSub) {
    breadcrumbItems.push({ label: 'Subjects', href: '/browse' });
    breadcrumbItems.push({ label: selectedSubject.name });
  } else if (hasSem) {
    breadcrumbItems.push({ label: 'Subjects', href: '/browse' });
    breadcrumbItems.push({ label: `Semester ${selectedSemester}` });
  } else {
    breadcrumbItems.push({ label: 'Subjects' });
  }

  return (
    <main className="py-8 md:py-12">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        <Breadcrumb items={breadcrumbItems} />

        <header className="mb-6">
          <h1 className="font-serif font-normal text-3xl sm:text-4xl text-ink tracking-tight mb-2">
            Browse study materials
          </h1>
          <p className="text-base text-bark m-0">
            Verified notes, question papers, and assignments cataloged by semester and subject.
          </p>
        </header>

        <section className="mb-8" aria-labelledby="semester-filter-label">
          <span id="semester-filter-label" className="block text-sm font-semibold text-ink mb-3">
            Filter by semester
          </span>
          <div className="grid grid-cols-4 lg:grid-cols-8 gap-3 sm:gap-4">
            {[1, 2, 3, 4, 5, 6, 7, 8].map((sem) => {
              const isSelected = hasSem && Number(selectedSemester) === sem;
              const href = `/browse?semester=${sem}${hasSub ? `&subject=${selectedSubject.id}` : ''}`;
              return (
                <Link
                  key={sem}
                  to={href}
                  className={`group p-4 flex flex-col items-center justify-center text-center rounded-card border no-underline hover:no-underline transition-all duration-200 ease-out motion-safe:hover:-translate-y-0.5 hover:shadow-lift focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-dusty focus-visible:ring-offset-2 active:scale-[0.98] ${
                    isSelected
                      ? 'bg-dusty border-dusty text-white shadow-card hover:border-dusty-dark'
                      : 'bg-white border-wood/40 text-ink shadow-card hover:border-dusty'
                  }`}
                  aria-label={`Semester ${sem}`}
                  aria-current={isSelected ? 'true' : undefined}
                >
                  <span
                    className={`text-2xl sm:text-3xl font-bold leading-none transition-colors duration-200 ${
                      isSelected ? 'text-white' : 'text-ink group-hover:text-dusty'
                    }`}
                  >
                    {sem}
                  </span>
                  <span
                    className={`text-[11px] font-semibold uppercase tracking-wider mt-1.5 leading-tight transition-colors duration-200 ${
                      isSelected ? 'text-white/95' : 'text-bark group-hover:text-ink'
                    }`}
                  >
                    Semester {sem}
                  </span>
                </Link>
              );
            })}
          </div>
        </section>

        {subjects.length > 0 && (
          <section className="mb-8" aria-labelledby="subject-filter-label">
            <span id="subject-filter-label" className="block text-sm font-semibold text-ink mb-3">
              Filter by subject
            </span>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4">
              {subjects.map((sub) => {
                const isSelected = hasSub && Number(selectedSubject.id) === sub.id;
                const href = `/browse?subject=${sub.id}${hasSem ? `&semester=${selectedSemester}` : ''}`;
                return (
                  <Link
                    key={sub.id}
                    to={href}
                    className={`group p-3 flex items-center justify-between gap-2 rounded-card border no-underline hover:no-underline transition-all duration-200 ease-out motion-safe:hover:-translate-y-0.5 hover:shadow-lift focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-dusty focus-visible:ring-offset-2 active:scale-[0.98] ${
                      isSelected
                        ? 'bg-dusty border-dusty text-white shadow-card hover:border-dusty-dark'
                        : 'bg-white border-wood/40 text-ink shadow-card hover:border-dusty'
                    }`}
                    aria-label={`Subject ${sub.name}`}
                    aria-current={isSelected ? 'true' : undefined}
                  >
                    <span className="min-w-0">
                      <span
                        className={`block text-sm font-semibold leading-snug truncate transition-colors duration-200 ${
                          isSelected ? 'text-white' : 'text-ink group-hover:text-dusty'
                        }`}
                      >
                        {sub.name}
                      </span>
                      <span
                        className={`block text-[11px] font-semibold uppercase tracking-wider mt-0.5 transition-colors duration-200 ${
                          isSelected ? 'text-white/90' : 'text-bark'
                        }`}
                      >
                        {sub.code}
                      </span>
                    </span>
                    {isSelected && (
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="shrink-0">
                        <polyline points="20 6 9 17 4 12" />
                      </svg>
                    )}
                  </Link>
                );
              })}
            </div>
          </section>
        )}

        <div className="flex flex-wrap justify-between items-center gap-4 mb-6">
          <h2 className="font-serif font-normal text-xl sm:text-2xl text-ink m-0">
            {hasSub ? `${selectedSubject.name} — available resources (${materials.length})` : `Available resources (${materials.length})`}
          </h2>
          {(hasSem || hasSub) && (
            <Link
              to="/browse"
              className="inline-flex items-center justify-center rounded-lg min-h-[40px] px-4 text-sm font-medium border border-wood/40 bg-white text-ink no-underline hover:bg-sand hover:text-ink hover:border-dusty hover:underline underline-offset-4 active:scale-[0.98] transition-all duration-200 ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-dusty focus-visible:ring-offset-2"
            >
              Clear filters
            </Link>
          )}
        </div>

        {error && (
          <div className="mb-6">
            <Alert variant="error">{error.message || 'Could not load materials. Please try again.'}</Alert>
          </div>
        )}

        {!error && materials.length > 0 && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 md:gap-6 items-stretch">
            {materials.map((item) => (
              <MaterialCard key={item.id} material={item} variant="browse" />
            ))}
          </div>
        )}

        {!error && materials.length === 0 && (
          <div className="bg-white border border-wood/40 rounded-card shadow-card p-8 sm:p-10 text-center max-w-lg mx-auto my-4">
            <div className="flex justify-center mb-4">
              <svg width="64" height="64" viewBox="0 0 64 64" fill="none" aria-hidden="true">
                <rect x="12" y="8" width="40" height="48" rx="4" fill="#F7F3EE" stroke="#DCD1C7" strokeWidth="2" />
                <line x1="20" y1="20" x2="44" y2="20" stroke="#917E71" strokeWidth="2" strokeLinecap="round" />
                <line x1="20" y1="28" x2="36" y2="28" stroke="#917E71" strokeWidth="2" strokeLinecap="round" />
                <circle cx="44" cy="44" r="10" fill="#FFFFFF" stroke="#616F84" strokeWidth="2" />
                <line x1="51" y1="51" x2="58" y2="58" stroke="#616F84" strokeWidth="2" strokeLinecap="round" />
              </svg>
            </div>
            <h3 className="text-lg font-semibold text-ink mb-2">No approved materials found</h3>
            <p className="text-sm text-bark mb-6 mx-auto">
              There are currently no approved study materials matching this semester or subject filter.
            </p>
            <div className="flex flex-wrap items-center justify-center gap-3">
              <Link
                to="/browse"
                className="inline-flex items-center justify-center rounded-lg min-h-[40px] px-4 text-sm font-medium border border-wood/40 bg-white text-ink no-underline hover:bg-sand hover:text-ink hover:border-dusty hover:underline underline-offset-4 active:scale-[0.98] transition-all duration-200 ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-dusty focus-visible:ring-offset-2"
              >
                Clear filters
              </Link>
              {user && (user.role === 'teacher' || user.role === 'admin') && (
                <Link
                  to="/upload"
                  className="inline-flex items-center justify-center rounded-lg min-h-[40px] px-4 text-sm font-medium bg-dusty text-white no-underline hover:bg-dusty-dark hover:text-white active:scale-[0.98] transition-all duration-200 ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-dusty focus-visible:ring-offset-2"
                >
                  Upload first note
                </Link>
              )}
            </div>
          </div>
        )}
      </div>
    </main>
  );
}
