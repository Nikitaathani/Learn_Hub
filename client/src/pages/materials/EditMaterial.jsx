import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import LoadingState from '../../components/LoadingState';
import Alert from '../../components/Alert';
import { materialsApi } from '../../api/materials';
import { useAuth } from '../../context/AuthContext';

/**
 * Edit material metadata. Mirrors materials/edit.ejs. Used for both the teacher
 * route (/materials/:id/edit) and the admin route (/admin/materials/:id/edit).
 */
export default function EditMaterial() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);
  const [material, setMaterial] = useState(null);
  const [subjects, setSubjects] = useState([]);
  const [values, setValues] = useState({ title: '', subject_id: '', semester: '', topic: '', description: '' });
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setLoading(true);
      setLoadError(null);
      try {
        const data = await materialsApi.getEdit(id);
        if (cancelled) return;
        setMaterial(data.material);
        setSubjects(data.subjects || []);
        setValues({
          title: data.material.title || '',
          subject_id: data.material.subject_id != null ? String(data.material.subject_id) : '',
          semester: data.material.semester != null ? String(data.material.semester) : '',
          topic: data.material.topic || '',
          description: data.material.description || ''
        });
      } catch (err) {
        if (!cancelled) setLoadError(err);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [id]);

  if (loading) return <LoadingState label="Loading material..." />;

  if (loadError || !material) {
    return (
      <main style={{ padding: '48px 0' }}>
        <div className="container upload-container-card">
          <div className="card p-8 text-center">
            <h1 style={{ fontSize: 'var(--font-size-24)', marginBottom: 'var(--space-8)' }}>Material not available</h1>
            <p style={{ color: 'var(--color-text-muted)' }}>
              {(loadError && loadError.message) || 'You cannot edit this material.'}
            </p>
            <Link to="/my-uploads" className="btn btn-primary" style={{ marginTop: 'var(--space-16)' }}>Back</Link>
          </div>
        </div>
      </main>
    );
  }

  const cancelUrl = user && user.role === 'admin' ? '/admin?tab=all' : '/my-uploads';

  function setField(name, value) {
    setValues((v) => ({ ...v, [name]: value }));
    setErrors((e) => (e[name] ? { ...e, [name]: undefined } : e));
  }

  async function onSubmit(e) {
    e.preventDefault();
    const next = {};
    if (!values.title.trim() || values.title.trim().length < 3 || values.title.trim().length > 120) {
      next.title = 'Title must be between 3 and 120 characters.';
    }
    if (!values.subject_id) next.subject_id = 'Select a subject.';
    if (!values.semester) next.semester = 'Select a semester (1 to 8).';
    if (!values.topic.trim() || values.topic.trim().length < 2 || values.topic.trim().length > 100) {
      next.topic = 'Topic must be between 2 and 100 characters.';
    }
    if (Object.keys(next).length > 0) {
      setErrors(next);
      return;
    }

    setSaving(true);
    setErrors({});
    try {
      const data = await materialsApi.update(id, {
        title: values.title.trim(),
        subject_id: values.subject_id,
        semester: values.semester,
        topic: values.topic.trim(),
        description: values.description
      });
      navigate(data.redirect || cancelUrl);
    } catch (err) {
      setErrors(err.fields || {});
      setSaving(false);
    }
  }

  const fieldError = (name) =>
    errors[name] ? (
      <span className="field-error" role="alert" style={{ display: 'block' }}>{errors[name]}</span>
    ) : null;

  return (
    <main style={{ padding: '48px 0' }}>
      <div className="container upload-container-card">
        <div style={{ marginBottom: '32px' }}>
          <h1 style={{ fontFamily: 'var(--font-serif)', fontSize: '32px', fontWeight: 500, lineHeight: 1.2, letterSpacing: '-0.02em', marginBottom: '8px', color: 'var(--color-text)' }}>
            Edit material
          </h1>
          <p style={{ fontFamily: 'var(--font-sans)', fontSize: '15px', color: 'var(--color-text-muted)', margin: 0 }}>
            Update metadata for <strong>{material.original_filename}</strong>.
          </p>
        </div>

        {user && user.role === 'teacher' && (
          <div className="alert alert-info" style={{ marginBottom: '28px' }}>
            <div className="alert-content">
              <span>
                <strong>Moderation Notice:</strong> Editing a material sets its status to pending for admin re-approval before it appears to students.
              </span>
            </div>
          </div>
        )}

        <form onSubmit={onSubmit} className="card" style={{ padding: '36px' }} noValidate>
          <div className="auth-form-group">
            <label htmlFor="title" className="form-label">Resource title <span className="required">*</span></label>
            <input
              type="text"
              id="title"
              name="title"
              className="form-control field auth-input-tall"
              value={values.title}
              minLength={3}
              maxLength={120}
              required
              onChange={(e) => setField('title', e.target.value)}
              disabled={saving}
            />
            {fieldError('title')}
          </div>

          <div className="upload-grid-row">
            <div className="auth-form-group" style={{ marginBottom: 0 }}>
              <label htmlFor="subject_id" className="form-label">Subject <span className="required">*</span></label>
              <select
                id="subject_id"
                name="subject_id"
                className="form-control field auth-input-tall"
                required
                value={values.subject_id}
                onChange={(e) => setField('subject_id', e.target.value)}
                disabled={saving}
              >
                <option value="">Select course subject...</option>
                {subjects.map((sub) => (
                  <option key={sub.id} value={sub.id}>{sub.name} ({sub.code})</option>
                ))}
              </select>
              {fieldError('subject_id')}
            </div>

            <div className="auth-form-group" style={{ marginBottom: 0 }}>
              <label htmlFor="semester" className="form-label">Semester <span className="required">*</span></label>
              <select
                id="semester"
                name="semester"
                className="form-control field auth-input-tall"
                required
                value={values.semester}
                onChange={(e) => setField('semester', e.target.value)}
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

          <div className="auth-form-group" style={{ marginTop: '20px' }}>
            <label htmlFor="topic" className="form-label">Topic / Unit / Module <span className="required">*</span></label>
            <input
              type="text"
              id="topic"
              name="topic"
              className="form-control field auth-input-tall"
              value={values.topic}
              minLength={2}
              maxLength={100}
              required
              onChange={(e) => setField('topic', e.target.value)}
              disabled={saving}
            />
            {fieldError('topic')}
          </div>

          <div className="auth-form-group" style={{ marginBottom: 0 }}>
            <label htmlFor="description" className="form-label" style={{ marginBottom: '8px' }}>Description (Optional)</label>
            <textarea
              id="description"
              name="description"
              className="form-control field"
              style={{ minHeight: '100px', padding: '12px 16px', fontSize: '15px' }}
              maxLength={500}
              value={values.description}
              onChange={(e) => setField('description', e.target.value)}
              disabled={saving}
            />
            {fieldError('description')}
          </div>

          <div style={{ marginTop: '32px', display: 'flex', justifyContent: 'flex-end', gap: '12px', flexWrap: 'wrap' }}>
            <Link to={cancelUrl} className="btn btn-secondary" style={{ minHeight: '48px', borderRadius: '9999px', padding: '12px 24px', fontSize: '15px' }}>
              Cancel
            </Link>
            <button
              type="submit"
              className="btn btn-primary"
              style={{ minHeight: '48px', borderRadius: '9999px', padding: '12px 32px', fontSize: '16px', fontWeight: 600 }}
              disabled={saving}
            >
              {saving ? 'Saving...' : 'Save changes'}
            </button>
          </div>
        </form>
      </div>
    </main>
  );
}
