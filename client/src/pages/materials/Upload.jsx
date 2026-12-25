import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import AcceptedFileTypes from '../../components/AcceptedFileTypes';
import Alert from '../../components/Alert';
import { materialsApi } from '../../api/materials';
import { useConfig } from '../../context/ConfigContext';
import { useAuth } from '../../context/AuthContext';

const FALLBACK_EXTS = ['pdf', 'doc', 'docx', 'ppt', 'pptx', 'jpg', 'jpeg', 'png', 'mp4'];

/**
 * Upload form (teacher and admin only). Mirrors materials/upload.ejs and the
 * behaviours of public/js/upload.js (dropzone, counter, validation, progress).
 */
export default function Upload() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { institutionName, maxFileSizeMb, allowedExtensions } = useConfig();

  const maxMb = maxFileSizeMb || 50;
  const exts = Array.isArray(allowedExtensions) && allowedExtensions.length ? allowedExtensions : FALLBACK_EXTS;
  const extsUpper = exts.map((e) => e.toUpperCase());
  const accept = exts.map((e) => `.${e}`).join(',');

  const fileInputRef = useRef(null);
  const alertRef = useRef(null);

  const [subjects, setSubjects] = useState([]);
  const [values, setValues] = useState({ title: '', subject_id: '', semester: '', topic: '', description: '' });
  const [file, setFile] = useState(null);
  const [errors, setErrors] = useState({});
  const [alertMessage, setAlertMessage] = useState('');
  const [dragover, setDragover] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const data = await materialsApi.list({});
        if (!cancelled) setSubjects(data.subjects || []);
      } catch (err) {
        // Subject list is non-critical; the form still renders.
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const isAdmin = user && user.role === 'admin';

  function setField(name, value) {
    setValues((v) => ({ ...v, [name]: value }));
    setErrors((e) => (e[name] ? { ...e, [name]: undefined } : e));
  }

  function validate() {
    const next = {};
    const title = values.title.trim();
    if (!title) next.title = 'Resource title is required.';
    else if (title.length < 3 || title.length > 120) next.title = 'Title must be between 3 and 120 characters.';

    if (!values.subject_id) next.subject_id = 'Select a subject.';
    if (!values.semester) next.semester = 'Select a semester (1 to 8).';

    const topic = values.topic.trim();
    if (!topic) next.topic = 'Topic or unit name is required.';
    else if (topic.length < 2 || topic.length > 100) next.topic = 'Topic must be between 2 and 100 characters.';

    if (!file) {
      next.file = 'Please attach a file to upload.';
    } else {
      if (file.size > maxMb * 1024 * 1024) next.file = `File is larger than the limit of ${maxMb} MB.`;
      else {
        const parts = file.name.split('.');
        const ext = parts.length > 1 ? parts[parts.length - 1].toLowerCase() : '';
        if (!exts.includes(ext)) {
          next.file = `File type not allowed. Use ${extsUpper.join(', ')}.`;
        }
      }
    }
    return next;
  }

  function onDrop(e) {
    e.preventDefault();
    e.stopPropagation();
    setDragover(false);
    const dt = e.dataTransfer;
    if (dt && dt.files && dt.files.length > 0) {
      setFile(dt.files[0]);
      setErrors((prev) => ({ ...prev, file: undefined }));
    }
  }

  function clearFile() {
    setFile(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  }

  async function onSubmit(e) {
    e.preventDefault();
    const nextErrors = validate();
    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      setAlertMessage('Please fill out all required fields with valid information.');
      requestAnimationFrame(() => alertRef.current && alertRef.current.focus());
      return;
    }

    const formData = new FormData();
    formData.append('title', values.title.trim());
    formData.append('subject_id', values.subject_id);
    formData.append('semester', values.semester);
    formData.append('topic', values.topic.trim());
    formData.append('description', values.description);
    formData.append('file', file);

    setErrors({});
    setAlertMessage('');
    setUploading(true);
    setProgress(0);

    try {
      const data = await materialsApi.upload(formData, (pct) => setProgress(Math.min(99, pct)));
      setProgress(100);
      navigate(data.redirect || '/my-uploads');
    } catch (err) {
      setUploading(false);
      setProgress(0);
      const fieldErrors = err.fields || {};
      setErrors(fieldErrors);

      let msg = err.message || 'Server could not process the upload. Please check the highlighted fields.';
      if (err.status === 401) msg = 'Your session expired. Please reload the page and log in again.';
      else if (err.status === 413) msg = `File is larger than the limit of ${maxMb} MB.`;
      else if (err.status === 403) msg = 'Permission denied or your session security token expired. Please reload the page and try again.';
      setAlertMessage(msg);
      requestAnimationFrame(() => alertRef.current && alertRef.current.focus());
    }
  }

  const fieldError = (name) =>
    errors[name] ? (
      <span className="field-error" role="alert" style={{ display: 'block' }}>
        {errors[name]}
      </span>
    ) : null;

  return (
    <main style={{ padding: '48px 0' }}>
      <div className="container upload-container-card">
        <div style={{ marginBottom: '32px' }}>
          <h1 style={{ fontFamily: 'var(--font-serif)', fontSize: '32px', fontWeight: 500, lineHeight: 1.2, letterSpacing: '-0.02em', marginBottom: '8px', color: 'var(--color-text)' }}>
            Upload academic resource
          </h1>
          <p style={{ fontFamily: 'var(--font-sans)', fontSize: '15px', color: 'var(--color-text-muted)', margin: 0 }}>
            Share verified study notes, previous exam question papers, and assignments for {institutionName}.
          </p>
        </div>

        {alertMessage && (
          <div ref={alertRef} tabIndex={-1} style={{ marginBottom: '24px' }}>
            <Alert variant="error">{alertMessage}</Alert>
          </div>
        )}

        <div className="alert alert-info" style={{ marginBottom: '28px' }}>
          <div className="alert-content">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink: 0, marginTop: '2px' }} aria-hidden="true">
              <circle cx="12" cy="12" r="10" />
              <line x1="12" y1="16" x2="12" y2="12" />
              <line x1="12" y1="8" x2="12.01" y2="8" />
            </svg>
            <span>
              {isAdmin ? (
                <><strong>Publishing Notice:</strong> As an administrator, your upload will be published immediately to students.</>
              ) : (
                <><strong>Quality Notice:</strong> Your upload will be visible to students after admin approval.</>
              )}
            </span>
          </div>
        </div>

        <form onSubmit={onSubmit} className="card" style={{ padding: '36px' }} noValidate>
          <div className="upload-section-block">
            <h2 className="upload-section-title">1. Details</h2>

            <div className="auth-form-group">
              <label htmlFor="title" className="form-label">Resource title <span className="required">*</span></label>
              <input
                type="text"
                id="title"
                name="title"
                className="form-control field auth-input-tall"
                placeholder="E.g. Unit 2: Process Synchronization Notes"
                value={values.title}
                minLength={3}
                maxLength={120}
                required
                aria-required="true"
                aria-describedby="title-hint"
                aria-invalid={errors.title ? 'true' : 'false'}
                onChange={(e) => setField('title', e.target.value)}
                disabled={uploading}
              />
              <div id="title-hint" className="form-hint" style={{ marginTop: '6px', fontSize: '13px', color: 'var(--color-text-muted)' }}>
                Enter a descriptive title between 3 and 120 characters.
              </div>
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
                  aria-required="true"
                  aria-invalid={errors.subject_id ? 'true' : 'false'}
                  value={values.subject_id}
                  onChange={(e) => setField('subject_id', e.target.value)}
                  disabled={uploading}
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
                  aria-required="true"
                  aria-invalid={errors.semester ? 'true' : 'false'}
                  value={values.semester}
                  onChange={(e) => setField('semester', e.target.value)}
                  disabled={uploading}
                >
                  <option value="">Select semester...</option>
                  {[1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
                    <option key={i} value={i}>Semester {i}</option>
                  ))}
                </select>
                {fieldError('semester')}
              </div>
            </div>

            <div className="auth-form-group" style={{ marginTop: '20px', marginBottom: 0 }}>
              <label htmlFor="topic" className="form-label">Topic / Unit / Module <span className="required">*</span></label>
              <input
                type="text"
                id="topic"
                name="topic"
                className="form-control field auth-input-tall"
                placeholder="E.g. Deadlocks, Semaphore Implementation, Petri Nets"
                value={values.topic}
                minLength={2}
                maxLength={100}
                required
                aria-required="true"
                aria-describedby="topic-hint"
                aria-invalid={errors.topic ? 'true' : 'false'}
                onChange={(e) => setField('topic', e.target.value)}
                disabled={uploading}
              />
              <div id="topic-hint" className="form-hint" style={{ marginTop: '6px', fontSize: '13px', color: 'var(--color-text-muted)' }}>
                Syllabus topic or unit name (2 to 100 characters).
              </div>
              {fieldError('topic')}
            </div>
          </div>

          <div className="upload-section-block">
            <h2 className="upload-section-title">2. Description</h2>
            <div className="auth-form-group" style={{ marginBottom: 0 }}>
              <label htmlFor="description" className="form-label" style={{ marginBottom: '8px' }}>Description (Optional)</label>
              <textarea
                id="description"
                name="description"
                className="form-control field"
                style={{ minHeight: '100px', padding: '12px 16px', fontSize: '15px' }}
                placeholder="Add details such as textbook references, problem sets included, or lab instructions..."
                maxLength={500}
                aria-describedby="desc-counter"
                aria-invalid={errors.description ? 'true' : 'false'}
                value={values.description}
                onChange={(e) => setField('description', e.target.value)}
                disabled={uploading}
              />
              <div id="desc-counter" className="char-counter" style={{ marginTop: '6px', fontSize: '13px', color: 'var(--color-text-muted)' }}>
                {values.description.length} / 500 characters
              </div>
              {fieldError('description')}
            </div>
          </div>

          <div className="upload-section-block" style={{ marginBottom: 0 }}>
            <h2 className="upload-section-title">3. File Attachment</h2>
            <div className="auth-form-group" style={{ marginBottom: 0 }}>
              <label htmlFor="material_file" className="form-label">Select academic file <span className="required">*</span></label>

              {!file && (
                <div
                  id="fileDropzone"
                  className={`file-dropzone-modern${dragover ? ' dragover' : ''}`}
                  tabIndex={0}
                  role="button"
                  aria-label="Upload file drop area"
                  onClick={() => fileInputRef.current && fileInputRef.current.click()}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      fileInputRef.current && fileInputRef.current.click();
                    }
                  }}
                  onDragEnter={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    setDragover(true);
                  }}
                  onDragOver={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    setDragover(true);
                  }}
                  onDragLeave={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    setDragover(false);
                  }}
                  onDrop={onDrop}
                >
                  <div id="dropzonePrompt" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', width: '100%' }}>
                    <div className="dropzone-icon-wrapper">
                      <svg width="44" height="44" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                        <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                        <polyline points="17 8 12 3 7 8" />
                        <line x1="12" y1="3" x2="12" y2="15" />
                      </svg>
                    </div>
                    <div id="dropzoneMainText" className="dropzone-main-text">
                      {dragover ? 'Drop the file here' : 'Drag and drop your file here, or click to browse'}
                    </div>
                    <div id="dropzoneSubtext" className="dropzone-subtext">
                      Supported: {extsUpper.join(', ')} (max {maxMb} MB)
                    </div>
                    <div className="chip-container" aria-label="Allowed file extensions">
                      {extsUpper.map((extLabel) => (
                        <span key={extLabel} className="chip-item">{extLabel}</span>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              <input
                ref={fileInputRef}
                type="file"
                id="material_file"
                name="file"
                accept={accept}
                required
                data-max-mb={maxMb}
                aria-required="true"
                aria-invalid={errors.file ? 'true' : 'false'}
                style={{ position: 'absolute', width: '1px', height: '1px', padding: 0, margin: '-1px', overflow: 'hidden', clip: 'rect(0,0,0,0)', border: 0 }}
                onChange={(e) => {
                  const f = e.target.files && e.target.files[0];
                  if (f) {
                    setFile(f);
                    setErrors((prev) => ({ ...prev, file: undefined }));
                  } else {
                    setFile(null);
                  }
                }}
                disabled={uploading}
              />

              {file && (
                <div id="selectedFileRow" className="selected-file-row is-visible" style={{ display: 'flex' }}>
                  <div className="selected-file-info">
                    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ color: 'var(--color-primary)', flexShrink: 0 }} aria-hidden="true">
                      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                      <polyline points="14 2 14 8 20 8" />
                      <line x1="16" y1="13" x2="8" y2="13" />
                      <line x1="16" y1="17" x2="8" y2="17" />
                      <polyline points="10 9 9 9 8 9" />
                    </svg>
                    <div style={{ minWidth: 0 }}>
                      <div id="selectedFileName" className="selected-file-name">{file.name}</div>
                      <div id="selectedFileSize" className="selected-file-size">{(file.size / (1024 * 1024)).toFixed(1)} MB</div>
                    </div>
                  </div>
                  <button type="button" id="removeFileBtn" className="file-remove-btn" aria-label="Remove selected file" onClick={clearFile} disabled={uploading}>
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <line x1="18" y1="6" x2="6" y2="18" />
                      <line x1="6" y1="6" x2="18" y2="18" />
                    </svg>
                    <span>Remove</span>
                  </button>
                </div>
              )}

              {uploading && (
                <div id="uploadProgressContainer" className="upload-progress-container is-active">
                  <div className="upload-progress-track">
                    <div id="uploadProgressBar" className="upload-progress-bar" style={{ width: `${progress}%` }} />
                  </div>
                  <div className="upload-progress-text">
                    <span id="uploadProgressPercentage">Uploading... {progress}%</span>
                    <span>Please do not close this window.</span>
                  </div>
                </div>
              )}

              <div style={{ marginTop: '8px' }}>{fieldError('file')}</div>
            </div>
          </div>

          <div className="upload-submit-row">
            <button
              type="submit"
              id="uploadSubmitBtn"
              className="btn btn-primary"
              style={{ minHeight: '48px', borderRadius: '9999px', padding: '12px 32px', fontSize: '16px', fontWeight: 600 }}
              disabled={uploading}
            >
              <span>{uploading ? 'Uploading, please wait' : isAdmin ? 'Publish material' : 'Upload for review'}</span>
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={{ marginLeft: '8px' }}>
                <line x1="5" y1="12" x2="19" y2="12" />
                <polyline points="12 5 19 12 12 19" />
              </svg>
            </button>
          </div>
        </form>

        <section className="mt-10" aria-labelledby="upload-accepted-types-heading">
          <div className="mb-5">
            <h2 id="upload-accepted-types-heading" className="text-xl sm:text-2xl text-ink mb-1">Accepted file types</h2>
            <p className="text-sm text-bark m-0">Files are verified by extension, MIME header, and binary signature up to {maxMb} MB per upload.</p>
          </div>
          <AcceptedFileTypes />
        </section>
      </div>
    </main>
  );
}
