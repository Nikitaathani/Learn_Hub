import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import LoadingState from '../../components/LoadingState';
import Alert from '../../components/Alert';
import { quizzesApi } from '../../api/quizzes';

/**
 * Quiz attempt results. Mirrors quizzes/results.ejs, including the SVG score
 * ring and the question-by-question review section.
 */
export default function QuizResults() {
  const { attemptId } = useParams();

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [quiz, setQuiz] = useState(null);
  const [attempt, setAttempt] = useState(null);
  const [review, setReview] = useState([]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setLoading(true);
      setError(null);
      try {
        const data = await quizzesApi.results(attemptId);
        if (cancelled) return;
        setQuiz(data.quiz);
        setAttempt(data.attempt);
        setReview(data.review || []);
      } catch (err) {
        if (!cancelled) setError(err);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [attemptId]);

  if (loading) return <LoadingState label="Loading results..." />;

  if (error || !attempt) {
    return (
      <main style={{ padding: 'var(--space-40) 0' }}>
        <div className="container" style={{ maxWidth: '820px' }}>
          <Alert variant="error">
            {(error && error.message) || 'This result is not available.'}{' '}
            <Link to="/quizzes" className="link-arrow font-semibold">Back to quizzes</Link>
          </Alert>
        </div>
      </main>
    );
  }

  const pct = Math.round((attempt.score / attempt.total_questions) * 100);
  const circumference = 2 * Math.PI * 52;
  const strokeDashoffset = circumference - (pct / 100) * circumference;

  return (
    <main style={{ padding: 'var(--space-48) 0' }}>
      <div className="container" style={{ maxWidth: '820px' }}>
        {/* Score Summary Card */}
        <div className="card-lift p-8 text-center" style={{ marginBottom: 'var(--space-32)' }}>
          <span className="chip" style={{ marginBottom: 'var(--space-12)' }}>Assessment Score</span>
          <h1 className="card-title text-2xl font-bold" style={{ marginBottom: 'var(--space-20)' }}>{quiz.title}</h1>

          {/* SVG Ring Score Display (Flat Solid Stroke, No Gradient) */}
          <div style={{ display: 'flex', justifyContent: 'center', marginBottom: 'var(--space-20)' }}>
            <div style={{ position: 'relative', width: '140px', height: '140px' }}>
              <svg width="140" height="140" viewBox="0 0 140 140" style={{ transform: 'rotate(-90deg)' }}>
                <circle cx="70" cy="70" r="52" stroke="#e2e8f0" strokeWidth="12" fill="none" />
                <circle
                  cx="70"
                  cy="70"
                  r="52"
                  stroke={pct >= 50 ? '#0d9488' : '#dc2626'}
                  strokeWidth="12"
                  strokeDasharray={circumference}
                  strokeDashoffset={strokeDashoffset}
                  strokeLinecap="round"
                  fill="none"
                />
              </svg>
              <div style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
                <span style={{ fontSize: 'var(--font-size-32)', fontWeight: 800, lineHeight: 1, color: 'var(--color-text-main)' }}>
                  {attempt.score}/{attempt.total_questions}
                </span>
                <span style={{ fontSize: 'var(--font-size-12)', fontWeight: 600, color: 'var(--color-text-muted)', marginTop: '4px' }}>
                  {pct}%
                </span>
              </div>
            </div>
          </div>

          <p style={{ fontSize: 'var(--font-size-16)', color: 'var(--color-text-muted)', marginBottom: 'var(--space-24)' }}>
            Completed on {attempt.completed_at}
          </p>

          <div style={{ display: 'flex', gap: 'var(--space-12)', justifyContent: 'center', flexWrap: 'wrap' }}>
            <Link to={`/quizzes/${quiz.id}/attempt`} className="btn btn-primary">Retry this quiz</Link>
            <Link to="/quizzes/history" className="btn btn-secondary">View all attempts</Link>
            <Link to="/quizzes" className="btn btn-quiet">Back to quizzes</Link>
          </div>
        </div>

        {/* Question by Question Review */}
        {review.length > 0 && (
          <>
            <h2 style={{ fontSize: 'var(--font-size-20)', marginBottom: 'var(--space-16)' }}>Question Review</h2>

            {review.map((item, idx) => (
              <div
                key={idx}
                className="card"
                style={{ marginBottom: 'var(--space-16)', borderLeft: `4px solid ${item.is_correct ? 'var(--color-success)' : 'var(--color-danger)'}` }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 'var(--space-8)' }}>
                  <span style={{ fontWeight: 700, fontSize: 'var(--font-size-14)' }}>Question {idx + 1}</span>
                  {item.is_correct ? (
                    <span className="badge badge-approved">Correct (+1)</span>
                  ) : (
                    <span className="badge badge-rejected">Incorrect (0)</span>
                  )}
                </div>

                <p style={{ fontWeight: 600, color: 'var(--color-text-main)', marginBottom: 'var(--space-12)' }}>
                  {item.question_text}
                </p>

                <div style={{ fontSize: 'var(--font-size-14)', display: 'flex', flexDirection: 'column', gap: '4px' }}>
                  <div>
                    <strong>Your answer:</strong>{' '}
                    <span style={{ color: item.is_correct ? 'var(--color-success)' : 'var(--color-danger)' }}>
                      {item.user_answer}: {item.user_answer_text}
                    </span>
                  </div>
                  {!item.is_correct && (
                    <div style={{ color: 'var(--color-success)' }}>
                      <strong>Correct answer:</strong> {item.correct_option}: {item.correct_answer_text}
                    </div>
                  )}
                </div>
              </div>
            ))}
          </>
        )}
      </div>
    </main>
  );
}
