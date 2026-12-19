import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import LoadingState from '../../components/LoadingState';
import Alert from '../../components/Alert';
import { quizzesApi } from '../../api/quizzes';
import { useAuth } from '../../context/AuthContext';

/**
 * Quiz listing with filters, recent attempts and (for teachers) own quizzes.
 * Mirrors quizzes/list.ejs.
 */
export default function Quizzes() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { user } = useAuth();

  const subjectParam = searchParams.get('subject') || '';
  const semesterParam = searchParams.get('semester') || '';

  const [subject, setSubject] = useState(subjectParam);
  const [semester, setSemester] = useState(semesterParam);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [quizzes, setQuizzes] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [myQuizzes, setMyQuizzes] = useState([]);
  const [recentAttempts, setRecentAttempts] = useState([]);
  const [deletingId, setDeletingId] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await quizzesApi.list({ subject: subjectParam, semester: semesterParam });
      setQuizzes(data.quizzes || []);
      setSubjects(data.subjects || []);
      setMyQuizzes(data.myQuizzes || []);
      setRecentAttempts(data.recentAttempts || []);
    } catch (err) {
      setError(err);
      setQuizzes([]);
    } finally {
      setLoading(false);
    }
  }, [subjectParam, semesterParam]);

  useEffect(() => {
    setSubject(subjectParam);
    setSemester(semesterParam);
    load();
  }, [subjectParam, semesterParam, load]);

  const isTeacher = user && user.role === 'teacher';
  const hasFilter = Boolean(subjectParam) || Boolean(semesterParam);

  function applyFilters(e) {
    e.preventDefault();
    const params = new URLSearchParams();
    if (subject) params.set('subject', subject);
    if (semester) params.set('semester', semester);
    const qs = params.toString();
    navigate(`/quizzes${qs ? `?${qs}` : ''}`);
  }

  function onFilterChange(name, value) {
    const nextSubject = name === 'subject' ? value : subject;
    const nextSemester = name === 'semester' ? value : semester;
    if (name === 'subject') setSubject(value);
    if (name === 'semester') setSemester(value);
    const params = new URLSearchParams();
    if (nextSubject) params.set('subject', nextSubject);
    if (nextSemester) params.set('semester', nextSemester);
    const qs = params.toString();
    navigate(`/quizzes${qs ? `?${qs}` : ''}`);
  }

  async function onDeleteQuiz(quiz) {
    if (!window.confirm('Are you sure you want to delete this quiz?')) return;
    setDeletingId(quiz.id);
    try {
      await quizzesApi.remove(quiz.id);
      await load();
    } catch (err) {
      setError(err);
    } finally {
      setDeletingId(null);
    }
  }

  if (loading) return <LoadingState label="Loading quizzes..." />;

  return (
    <main className="py-10">
      <div className="container max-w-6xl">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-end gap-4 mb-8">
          <div>
            <h1 className="text-3xl sm:text-4xl font-extrabold text-ink tracking-tight mb-2">Self-Assessment Quizzes</h1>
            <p className="text-base text-bark max-w-2xl">Practice syllabus concepts and test your understanding with faculty-authored objective questions.</p>
          </div>
          <div className="flex items-center gap-3">
            <Link to="/my-attempts" className="btn-secondary text-sm">My attempts</Link>
            {isTeacher && (
              <Link to="/quizzes/create" className="btn-primary text-sm">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <line x1="12" y1="5" x2="12" y2="19" />
                  <line x1="5" y1="12" x2="19" y2="12" />
                </svg>
                <span>Create quiz</span>
              </Link>
            )}
          </div>
        </div>

        {error && (
          <div className="mb-6">
            <Alert variant="error">{error.message || 'Could not load quizzes.'}</Alert>
          </div>
        )}

        {recentAttempts.length > 0 && (
          <section className="card-lift p-5 bg-white shadow-card rounded-card border border-wood/30 mb-8" aria-label="Recent Quiz Attempts">
            <div className="flex items-center justify-between mb-3 border-b border-wood/20 pb-2">
              <div className="flex items-center gap-2">
                <span className="chip">Recent Activity</span>
                <h2 className="text-sm font-bold text-ink uppercase tracking-wider">Your Latest Attempts</h2>
              </div>
              <Link to="/my-attempts" className="link-arrow text-xs font-semibold">View all attempts</Link>
            </div>
            <div className="divide-y divide-wood/20">
              {recentAttempts.map((att) => {
                const pct = Math.round((att.score / att.total_questions) * 100);
                return (
                  <div key={att.id} className="py-2.5 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2 text-sm">
                    <div>
                      <span className="font-bold text-ink">{att.quiz_title}</span>
                      <span className="text-xs text-bark/80 ml-2">({att.quiz_topic} &bull; {att.subject_name})</span>
                    </div>
                    <div className="flex items-center gap-4 text-xs">
                      <span className="font-bold text-dusty-dark text-sm">{att.score} / {att.total_questions} ({pct}%)</span>
                      <span className="text-bark">{att.completed_at}</span>
                      <Link to={`/quizzes/attempt/${att.id}/results`} className="link-arrow font-semibold">Review</Link>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {isTeacher && (
          <section className="card-lift p-5 bg-white shadow-card rounded-card border border-wood/30 mb-8" aria-label="My Authored Quizzes">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-3 border-b border-wood/20 pb-2">
              <div>
                <h2 className="text-base font-bold text-ink">My Quizzes</h2>
                <p className="text-xs text-bark">Manage and edit question sets you published for students.</p>
              </div>
              <Link to="/quizzes/create" className="btn-primary text-xs px-3.5 py-2">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <line x1="12" y1="5" x2="12" y2="19" />
                  <line x1="5" y1="12" x2="19" y2="12" />
                </svg>
                <span>Create quiz</span>
              </Link>
            </div>
            {myQuizzes.length > 0 ? (
              <div className="divide-y divide-wood/20">
                {myQuizzes.map((mq) => (
                  <div key={mq.id} className="py-3 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
                    <div>
                      <div className="font-bold text-ink text-sm">{mq.title}</div>
                      <div className="text-xs text-bark">
                        {mq.subject_name} &bull; Sem {mq.semester} &bull; {mq.topic} &bull; {mq.question_count} Questions
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <Link to={`/quizzes/${mq.id}/edit`} className="btn-secondary text-xs px-3 py-1">Edit</Link>
                      <button
                        type="button"
                        onClick={() => onDeleteQuiz(mq)}
                        className="px-3 py-1 text-xs font-semibold rounded bg-sand/50 text-ink hover:bg-sand transition"
                        disabled={deletingId === mq.id}
                      >
                        {deletingId === mq.id ? 'Deleting...' : 'Delete'}
                      </button>
                      <Link to={`/quizzes/${mq.id}/attempt`} className="link-arrow text-xs font-semibold ml-2">Preview</Link>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-bark py-2">You have not authored any quizzes yet. Click "Create quiz" to author your first assessment.</p>
            )}
          </section>
        )}

        <div className="bg-white shadow-card rounded-card border border-wood/30 p-4 mb-8">
          <form onSubmit={applyFilters} className="flex flex-col sm:flex-row items-stretch sm:items-center gap-4">
            <div className="flex-1">
              <select
                name="subject"
                className="field text-sm w-full"
                aria-label="Filter by subject"
                value={subject}
                onChange={(e) => onFilterChange('subject', e.target.value)}
              >
                <option value="">All subjects</option>
                {subjects.map((sub) => (
                  <option key={sub.id} value={sub.id}>{sub.name} ({sub.code})</option>
                ))}
              </select>
            </div>
            <div className="w-full sm:w-48">
              <select
                name="semester"
                className="field text-sm w-full"
                aria-label="Filter by semester"
                value={semester}
                onChange={(e) => onFilterChange('semester', e.target.value)}
              >
                <option value="">All semesters</option>
                {[1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
                  <option key={i} value={i}>Semester {i}</option>
                ))}
              </select>
            </div>
            <div className="flex items-center gap-3">
              <button type="submit" className="btn-primary text-xs px-4 py-2.5">Filter</button>
              {hasFilter && (
                <Link to="/quizzes" className="text-xs font-semibold text-bark hover:text-ink underline">Clear filters</Link>
              )}
            </div>
          </form>
        </div>

        {quizzes.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {quizzes.map((quiz) => (
              <div key={quiz.id} className="card-lift p-5 bg-white shadow-card rounded-card border border-wood/30 flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <span className="chip">{quiz.subject_name}</span>
                    <span className="text-xs font-bold text-dusty-dark">Sem {quiz.semester}</span>
                  </div>
                  <h3 className="card-title text-base font-bold text-ink mb-1">{quiz.topic}</h3>
                  <p className="text-xs text-bark mb-3 line-clamp-2">{quiz.title}</p>
                  <div className="text-xs text-bark/90 flex items-center justify-between py-2 border-t border-wood/20 mb-4">
                    <span>{quiz.question_count} Questions</span>
                    <span>By {quiz.creator_name || 'Faculty'}</span>
                  </div>
                </div>
                <Link to={`/quizzes/${quiz.id}/attempt`} className="btn-primary w-full text-xs py-2.5">
                  <span>Start quiz</span>
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <line x1="5" y1="12" x2="19" y2="12" />
                    <polyline points="12 5 19 12 12 19" />
                  </svg>
                </Link>
              </div>
            ))}
          </div>
        ) : (
          <div className="card-lift bg-white shadow-card p-12 text-center rounded-card border border-wood/30">
            <div className="w-20 h-20 mx-auto mb-4 text-dusty">
              <svg viewBox="0 0 80 80" fill="none" xmlns="http://www.w3.org/2000/svg" className="w-full h-full" aria-hidden="true">
                <rect x="18" y="14" width="44" height="52" rx="4" fill="#F7F3EE" stroke="#DCD1C7" strokeWidth="2" />
                <rect x="26" y="24" width="28" height="4" rx="2" fill="#DCD1C7" />
                <rect x="26" y="32" width="22" height="4" rx="2" fill="#DCD1C7" />
                <rect x="26" y="40" width="25" height="4" rx="2" fill="#DCD1C7" />
                <circle cx="50" cy="52" r="14" fill="#616F84" />
                <path d="M46 52 L49 55 L55 49" stroke="#FFFFFF" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </div>
            <h3 className="text-lg font-bold text-ink mb-2">No quizzes available</h3>
            <p className="text-sm text-bark max-w-md mx-auto mb-6">
              There are currently no quizzes matching your selected criteria. Check back later or choose another filter.
            </p>
            {isTeacher && (
              <Link to="/quizzes/create" className="btn-primary">Create quiz</Link>
            )}
          </div>
        )}
      </div>
    </main>
  );
}
