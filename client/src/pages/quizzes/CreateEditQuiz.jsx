import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import LoadingState from '../../components/LoadingState';
import Alert from '../../components/Alert';
import { quizzesApi } from '../../api/quizzes';

function emptyQuestion() {
  return { question_text: '', option_a: '', option_b: '', option_c: '', option_d: '', correct_option: 'A' };
}

/**
 * Create or edit a quiz. Mirrors quizzes/createEdit.ejs and the question block
 * add/remove behaviour of public/js/quiz-editor.js.
 */
export default function CreateEditQuiz() {
  const { id } = useParams();
  const navigate = useNavigate();
  const isEdit = Boolean(id);

  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);
  const [subjects, setSubjects] = useState([]);
  const [meta, setMeta] = useState({ title: '', subject_id: '', semester: '', topic: '' });
  const [questions, setQuestions] = useState([emptyQuestion()]);
  const [errors, setErrors] = useState({});
  const [errorMessage, setErrorMessage] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setLoading(true);
      setLoadError(null);
      try {
        const list = await quizzesApi.list({});
        if (cancelled) return;
        setSubjects(list.subjects || []);

        if (isEdit) {
          const data = await quizzesApi.get(id);
          if (cancelled) return;
          const quiz = data.quiz;
          setMeta({
            title: quiz.title || '',
            subject_id: quiz.subject_id != null ? String(quiz.subject_id) : '',
            semester: quiz.semester != null ? String(quiz.semester) : '',
            topic: quiz.topic || ''
          });
          const loaded = (data.questions || []).map((q) => ({
            question_text: q.question_text || '',
            option_a: q.option_a || '',
            option_b: q.option_b || '',
            option_c: q.option_c || '',
            option_d: q.option_d || '',
            correct_option: q.correct_option || 'A'
          }));
          setQuestions(loaded.length ? loaded : [emptyQuestion()]);
        }
      } catch (err) {
        if (!cancelled) setLoadError(err);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [id, isEdit]);

  function setMetaField(name, value) {
    setMeta((m) => ({ ...m, [name]: value }));
    setErrors((e) => (e[name] ? { ...e, [name]: undefined } : e));
  }

  function updateQuestion(index, field, value) {
    setQuestions((qs) => qs.map((q, i) => (i === index ? { ...q, [field]: value } : q)));
  }

  function addQuestion() {
    setQuestions((qs) => [...qs, emptyQuestion()]);
  }

  function removeQuestion(index) {
    setQuestions((qs) => (qs.length > 1 ? qs.filter((_, i) => i !== index) : qs));
  }

  async function onSubmit(e) {
    e.preventDefault();
    setErrorMessage('');
    const nextErrors = {};
    if (!meta.title.trim() || meta.title.trim().length < 3) nextErrors.title = 'Quiz title must be at least 3 characters long.';
    if (!meta.subject_id) nextErrors.subject_id = 'Please select a valid curriculum subject.';
    if (!meta.semester) nextErrors.semester = 'Semester must be between 1 and 8.';
    if (!meta.topic.trim() || meta.topic.trim().length < 2) nextErrors.topic = 'Topic or syllabus unit is required.';
    if (questions.some((q) => !q.question_text.trim() || !q.option_a.trim() || !q.option_b.trim() || !q.option_c.trim() || !q.option_d.trim())) {
      nextErrors.questions = 'Each question needs text and all four options.';
    }
    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      setErrorMessage(nextErrors.questions || Object.values(nextErrors)[0]);
      return;
    }

    const payload = {
      title: meta.title.trim(),
      subject_id: meta.subject_id,
      semester: meta.semester,
      topic: meta.topic.trim(),
      questions: questions.map((q) => ({
        question_text: q.question_text.trim(),
        option_a: q.option_a.trim(),
        option_b: q.option_b.trim(),
        option_c: q.option_c.trim(),
        option_d: q.option_d.trim(),
        correct_option: q.correct_option
      }))
    };

    setSaving(true);
    setErrors({});
    try {
      const data = isEdit ? await quizzesApi.update(id, payload) : await quizzesApi.create(payload);
      navigate(data.redirect || '/quizzes');
    } catch (err) {
      setErrors(err.fields || {});
      setErrorMessage(err.message || 'Could not save the quiz. Please check the fields.');
      setSaving(false);
    }
  }

  if (loading) return <LoadingState label="Loading quiz..." />;

  if (loadError) {
    return (
      <main style={{ padding: 'var(--space-40) 0' }}>
        <div className="container" style={{ maxWidth: '820px' }}>
          <Alert variant="error">{loadError.message || 'Could not load the quiz.'}</Alert>
        </div>
      </main>
    );
  }

  const fieldError = (name) =>
    errors[name] ? (
      <span className="field-error" role="alert" style={{ display: 'block' }}>{errors[name]}</span>
    ) : null;

  return (
    <main style={{ padding: 'var(--space-40) 0' }}>
      <div className="container" style={{ maxWidth: '820px' }}>
        <div style={{ marginBottom: 'var(--space-32)' }}>
          <h1 style={{ fontSize: 'var(--font-size-32)', marginBottom: 'var(--space-8)' }}>
            {isEdit ? 'Edit quiz' : 'Create new quiz'}
          </h1>
          <p style={{ color: 'var(--color-text-muted)', margin: 0 }}>
            Author multiple-choice curriculum questions for student self-testing.
          </p>
        </div>

        {errorMessage && (
          <div style={{ marginBottom: 'var(--space-16)' }}>
            <Alert variant="error">{errorMessage}</Alert>
          </div>
        )}

        <form onSubmit={onSubmit} noValidate>
          <div className="card" style={{ marginBottom: 'var(--space-24)' }}>
            <h2 style={{ fontSize: 'var(--font-size-18)', marginBottom: 'var(--space-16)', borderBottom: '1px solid var(--color-border)', paddingBottom: 'var(--space-8)' }}>
              Quiz Information
            </h2>

            <div className="form-group">
              <label htmlFor="title" className="form-label">Quiz title <span className="required">*</span></label>
              <input
                type="text"
                id="title"
                name="title"
                className="form-control field"
                placeholder="E.g. Operating Systems Synchronization Quiz"
                value={meta.title}
                required
                onChange={(e) => setMetaField('title', e.target.value)}
                disabled={saving}
              />
              {fieldError('title')}
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 'var(--space-16)' }}>
              <div className="form-group">
                <label htmlFor="subject_id" className="form-label">Course subject <span className="required">*</span></label>
                <select
                  id="subject_id"
                  name="subject_id"
                  className="form-control field"
                  required
                  value={meta.subject_id}
                  onChange={(e) => setMetaField('subject_id', e.target.value)}
                  disabled={saving}
                >
                  <option value="">Select subject...</option>
                  {subjects.map((sub) => (
                    <option key={sub.id} value={sub.id}>{sub.name} ({sub.code})</option>
                  ))}
                </select>
                {fieldError('subject_id')}
              </div>

              <div className="form-group">
                <label htmlFor="semester" className="form-label">Semester <span className="required">*</span></label>
                <select
                  id="semester"
                  name="semester"
                  className="form-control field"
                  required
                  value={meta.semester}
                  onChange={(e) => setMetaField('semester', e.target.value)}
                  disabled={saving}
                >
                  <option value="">Select semester...</option>
                  {[1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
                    <option key={i} value={i}>Semester {i}</option>
                  ))}
                </select>
                {fieldError('semester')}
              </div>
            </div>

            <div className="form-group">
              <label htmlFor="topic" className="form-label">Topic / Unit <span className="required">*</span></label>
              <input
                type="text"
                id="topic"
                name="topic"
                className="form-control field"
                placeholder="E.g. Critical Section &amp; Semaphores"
                value={meta.topic}
                required
                onChange={(e) => setMetaField('topic', e.target.value)}
                disabled={saving}
              />
              {fieldError('topic')}
            </div>
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 'var(--space-16)' }}>
            <h2 style={{ fontSize: 'var(--font-size-20)', margin: 0 }}>Questions</h2>
            <button type="button" id="addQuestionBtn" className="btn btn-secondary btn-sm" style={{ minHeight: '38px' }} onClick={addQuestion} disabled={saving}>
              + Add another question
            </button>
          </div>

          <div id="questionsContainer">
            {questions.map((q, index) => (
              <div key={index} className="card question-block" style={{ marginBottom: 'var(--space-20)' }} data-question-index={index}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 'var(--space-12)' }}>
                  <strong style={{ fontSize: 'var(--font-size-14)' }}>
                    Question <span className="q-number">{index + 1}</span>
                  </strong>
                  <button
                    type="button"
                    className="btn btn-danger btn-sm remove-question-btn"
                    style={{ padding: '4px 8px', display: questions.length > 1 ? 'inline-block' : 'none' }}
                    onClick={() => removeQuestion(index)}
                    disabled={saving}
                  >
                    Remove
                  </button>
                </div>

                <div className="form-group">
                  <label className="form-label">Question text <span className="required">*</span></label>
                  <textarea
                    name={`questions[${index}][question_text]`}
                    className="form-control"
                    style={{ minHeight: '80px' }}
                    placeholder="Enter the multiple choice question statement..."
                    value={q.question_text}
                    required
                    onChange={(e) => updateQuestion(index, 'question_text', e.target.value)}
                    disabled={saving}
                  />
                </div>

                <div style={{ fontSize: 'var(--font-size-12)', fontWeight: 700, color: 'var(--color-text-muted)', textTransform: 'uppercase', marginBottom: 'var(--space-8)' }}>
                  Options &amp; Correct Answer Mark:
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-8)' }}>
                  {['A', 'B', 'C', 'D'].map((letter) => {
                    const field = `option_${letter.toLowerCase()}`;
                    return (
                      <div key={letter} style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-8)' }}>
                        <input
                          type="radio"
                          name={`questions[${index}][correct_option]`}
                          value={letter}
                          checked={q.correct_option === letter}
                          required
                          title={`Mark Option ${letter} as correct`}
                          onChange={() => updateQuestion(index, 'correct_option', letter)}
                          disabled={saving}
                        />
                        <span style={{ fontWeight: 700, width: '20px' }}>{letter}:</span>
                        <input
                          type="text"
                          name={`questions[${index}][${field}]`}
                          className="form-control"
                          placeholder={`Option ${letter} text`}
                          value={q[field]}
                          required
                          onChange={(e) => updateQuestion(index, field, e.target.value)}
                          disabled={saving}
                        />
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>

          {fieldError('questions')}

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 'var(--space-12)', marginTop: 'var(--space-24)' }}>
            <Link to="/quizzes" className="btn btn-secondary">Cancel</Link>
            <button type="submit" className="btn btn-primary" style={{ padding: '12px 28px' }} disabled={saving}>
              {saving ? 'Saving...' : 'Save and publish quiz'}
            </button>
          </div>
        </form>
      </div>
    </main>
  );
}
