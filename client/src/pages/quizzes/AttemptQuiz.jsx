import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import Breadcrumb from '../../components/Breadcrumb';
import LoadingState from '../../components/LoadingState';
import Alert from '../../components/Alert';
import { quizzesApi } from '../../api/quizzes';

/**
 * Take a quiz. Mirrors quizzes/attempt.ejs and quiz-attempt.js selected styling.
 */
export default function AttemptQuiz() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [quiz, setQuiz] = useState(null);
  const [questions, setQuestions] = useState([]);
  const [answers, setAnswers] = useState({});
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setLoading(true);
      setError(null);
      try {
        const data = await quizzesApi.get(id);
        if (cancelled) return;
        setQuiz(data.quiz);
        setQuestions(data.questions || []);
      } catch (err) {
        if (!cancelled) setError(err);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [id]);

  async function onSubmit(e) {
    e.preventDefault();
    const unanswered = questions.some((q) => !answers[q.id]);
    if (unanswered) {
      setMessage('Please answer all questions before submitting.');
      return;
    }
    setMessage('');
    setSubmitting(true);
    try {
      const data = await quizzesApi.attempt(id, { answers });
      navigate(data.redirect || `/quizzes/attempt/${data.attemptId}/results`);
    } catch (err) {
      setMessage(err.message || 'Could not submit the quiz. Please try again.');
      setSubmitting(false);
    }
  }

  if (loading) return <LoadingState label="Loading quiz..." />;

  if (error || !quiz) {
    return (
      <main style={{ padding: 'var(--space-40) 0' }}>
        <div className="container" style={{ maxWidth: '820px' }}>
          <Alert variant="error">
            {(error && error.message) || 'This quiz is not available.'}{' '}
            <Link to="/quizzes" className="link-arrow font-semibold">Back to quizzes</Link>
          </Alert>
        </div>
      </main>
    );
  }

  return (
    <main style={{ padding: 'var(--space-40) 0 0 0' }}>
      <div className="container" style={{ maxWidth: '820px' }}>
        <Breadcrumb
          items={[
            { label: 'Home', href: '/' },
            { label: 'Quizzes', href: '/quizzes' },
            { label: quiz.title }
          ]}
        />

        <div style={{ marginBottom: 'var(--space-24)' }}>
          <div style={{ display: 'flex', gap: 'var(--space-8)', marginBottom: 'var(--space-8)' }}>
            <span className="badge badge-info">Semester {quiz.semester}</span>
            <span className="badge badge-neutral">{quiz.subject_name}</span>
          </div>
          <h1 style={{ fontSize: 'var(--font-size-32)', marginBottom: 'var(--space-8)' }}>{quiz.title}</h1>
          <p style={{ color: 'var(--color-text-muted)', margin: 0 }}>
            Topic: {quiz.topic} &bull; {questions.length} objective questions
          </p>
        </div>

        <div className="quiz-progress-bar-wrap" aria-label="Quiz completion indicator">
          <div className="quiz-progress-bar" style={{ width: '100%' }} />
        </div>

        {message && (
          <div style={{ marginBottom: 'var(--space-16)' }}>
            <Alert variant="error">{message}</Alert>
          </div>
        )}

        <form onSubmit={onSubmit} id="quizAttemptForm">
          {questions.map((q, index) => (
            <fieldset key={q.id} className="card" style={{ marginBottom: 'var(--space-24)', border: '1px solid var(--color-border)' }}>
              <legend style={{ float: 'left', width: '100%', fontSize: 'var(--font-size-16)', fontWeight: 700, color: 'var(--color-text-main)', marginBottom: 'var(--space-16)' }}>
                <span style={{ display: 'inline-block', width: '26px', height: '26px', backgroundColor: 'var(--color-primary-light)', color: 'var(--color-primary)', borderRadius: '4px', textAlign: 'center', lineHeight: '26px', fontSize: '13px', marginRight: '8px' }}>
                  {index + 1}
                </span>
                {q.question_text}
              </legend>

              <div style={{ clear: 'both', marginTop: 'var(--space-16)' }}>
                {['A', 'B', 'C', 'D'].map((letter) => {
                  const field = `option_${letter.toLowerCase()}`;
                  const selected = answers[q.id] === letter;
                  return (
                    <label key={letter} className={`quiz-option-card${selected ? ' is-selected' : ''}`}>
                      <input
                        type="radio"
                        name={`answers[${q.id}]`}
                        value={letter}
                        checked={selected}
                        required
                        onChange={() => setAnswers((a) => ({ ...a, [q.id]: letter }))}
                        disabled={submitting}
                      />
                      <span><strong>{letter}.</strong> {q[field]}</span>
                    </label>
                  );
                })}
              </div>
            </fieldset>
          ))}

          <div className="sticky-submit-bar">
            <div className="container" style={{ maxWidth: '820px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div style={{ fontSize: 'var(--font-size-14)', color: 'var(--color-text-muted)' }}>
                Answer all {questions.length} questions before submitting.
              </div>
              <div style={{ display: 'flex', gap: 'var(--space-12)' }}>
                <Link to="/quizzes" className="btn btn-secondary">Exit quiz</Link>
                <button type="submit" className="btn btn-primary" style={{ padding: '10px 28px' }} disabled={submitting}>
                  {submitting ? 'Submitting...' : 'Submit quiz'}
                </button>
              </div>
            </div>
          </div>
        </form>
      </div>
    </main>
  );
}
