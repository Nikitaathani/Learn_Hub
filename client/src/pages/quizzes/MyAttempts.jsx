import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import LoadingState from '../../components/LoadingState';
import Alert from '../../components/Alert';
import { quizzesApi } from '../../api/quizzes';

/**
 * Historical quiz attempts table. Mirrors quizzes/attemptsList.ejs.
 */
export default function MyAttempts() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [attempts, setAttempts] = useState([]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setLoading(true);
      setError(null);
      try {
        const data = await quizzesApi.myAttempts();
        if (!cancelled) setAttempts(data.attempts || []);
      } catch (err) {
        if (!cancelled) setError(err);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  if (loading) return <LoadingState label="Loading your attempts..." />;

  return (
    <main className="py-10">
      <div className="container max-w-5xl">
        {/* Header */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-8">
          <div>
            <h1 className="text-3xl font-extrabold text-ink tracking-tight mb-1">My Quiz Attempts</h1>
            <p className="text-bark text-sm">Review your historical assessment scores and self-test records.</p>
          </div>
          <Link to="/quizzes" className="btn-secondary text-sm">
            Back to all quizzes
          </Link>
        </div>

        {error && (
          <div className="mb-6">
            <Alert variant="error">{error.message || 'Could not load your attempts.'}</Alert>
          </div>
        )}

        {attempts.length > 0 ? (
          <div className="card-lift bg-white shadow-card rounded-card border border-wood/30 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-paper border-b border-wood/30 text-xs uppercase font-bold text-bark tracking-wider">
                  <tr>
                    <th className="p-4">Quiz Title &amp; Topic</th>
                    <th className="p-4">Subject</th>
                    <th className="p-4 text-center">Semester</th>
                    <th className="p-4 text-center">Score</th>
                    <th className="p-4 text-center">Percentage</th>
                    <th className="p-4">Date Completed</th>
                    <th className="p-4 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-wood/20">
                  {attempts.map((att) => {
                    const pct = Math.round((att.score / att.total_questions) * 100);
                    return (
                      <tr key={att.id} className="hover:bg-sand/30 transition duration-150">
                        <td className="p-4">
                          <div className="font-bold text-ink">{att.quiz_title}</div>
                          <div className="text-xs text-bark/80">{att.quiz_topic}</div>
                        </td>
                        <td className="p-4">
                          <span className="chip">{att.subject_name}</span>
                        </td>
                        <td className="p-4 text-center text-bark font-medium">
                          Sem {att.semester}
                        </td>
                        <td className="p-4 text-center font-bold text-ink">
                          {att.score} / {att.total_questions}
                        </td>
                        <td className="p-4 text-center">
                          <span className={`font-bold ${pct >= 50 ? 'text-dusty-dark' : 'text-bark'}`}>{pct}%</span>
                        </td>
                        <td className="p-4 text-bark text-xs">
                          {att.completed_at}
                        </td>
                        <td className="p-4 text-right">
                          <Link to={`/quizzes/attempt/${att.id}/results`} className="link-arrow text-xs font-semibold">
                            View result
                          </Link>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        ) : (
          <div className="card-lift bg-white shadow-card p-12 text-center rounded-card border border-wood/30">
            <div className="w-16 h-16 mx-auto mb-4 text-dusty">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className="w-full h-full" aria-hidden="true">
                <circle cx="12" cy="12" r="10"></circle>
                <polyline points="12 6 12 12 14 14"></polyline>
              </svg>
            </div>
            <h3 className="text-lg font-bold text-ink mb-2">No quiz attempts recorded</h3>
            <p className="text-sm text-bark max-w-md mx-auto mb-6">You have not completed any self-assessment quizzes yet. Test your knowledge by taking a quiz.</p>
            <Link to="/quizzes" className="btn-primary">Browse available quizzes</Link>
          </div>
        )}
      </div>
    </main>
  );
}
