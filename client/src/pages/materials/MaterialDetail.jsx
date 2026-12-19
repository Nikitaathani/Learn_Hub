import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import Breadcrumb from '../../components/Breadcrumb';
import LoadingState from '../../components/LoadingState';
import Alert from '../../components/Alert';
import { materialsApi } from '../../api/materials';
import { useAuth } from '../../context/AuthContext';

const STATUS_BADGE = {
  approved: { className: 'badge badge-approved', label: 'Approved' },
  pending: { className: 'badge badge-pending', label: 'Pending Review' },
  rejected: { className: 'badge badge-rejected', label: 'Rejected' }
};

/**
 * Material detail with a sticky file panel. Mirrors materials/detail.ejs.
 */
export default function MaterialDetail() {
  const { id } = useParams();
  const { user } = useAuth();

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [status, setStatus] = useState(null);
  const [material, setMaterial] = useState(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setLoading(true);
      setError(null);
      try {
        const data = await materialsApi.get(id);
        if (!cancelled) setMaterial(data.material);
      } catch (err) {
        if (!cancelled) {
          setStatus(err.status || null);
          setError(err);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [id]);

  if (loading) return <LoadingState label="Loading material..." />;

  if (error || !material) {
    const notFound = status === 404;
    return (
      <main style={{ padding: 'var(--space-40) 0' }}>
        <div className="container" style={{ maxWidth: '640px' }}>
          <div className="card p-8 text-center">
            <h1 style={{ fontSize: 'var(--font-size-24)', marginBottom: 'var(--space-8)' }}>
              {notFound ? 'Material not found' : 'Something went wrong'}
            </h1>
            <p style={{ color: 'var(--color-text-muted)' }}>
              {notFound
                ? 'This material does not exist or is not available to you.'
                : (error && error.message) || 'Could not load this material. Please try again.'}
            </p>
            <Link to="/browse" className="btn btn-primary" style={{ marginTop: 'var(--space-16)' }}>
              Back to browse
            </Link>
          </div>
        </div>
      </main>
    );
  }

  const ext = (material.file_extension || '').toLowerCase();
  const inlinable = ['pdf', 'jpg', 'jpeg', 'png'].includes(ext);
  const canAccess =
    material.status === 'approved' ||
    (user && (user.role === 'admin' || (user.role === 'teacher' && user.id === material.uploaded_by)));

  const badge = STATUS_BADGE[material.status];
  const sizeMb = (material.file_size / (1024 * 1024)).toFixed(2);

  return (
    <main style={{ padding: 'var(--space-40) 0' }}>
      <div className="container">
        <Breadcrumb
          items={[
            { label: 'Home', href: '/' },
            { label: 'Materials', href: '/browse' },
            { label: material.title }
          ]}
        />

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
          <div className="lg:col-span-2 min-w-0">
            <div style={{ display: 'flex', gap: 'var(--space-8)', marginBottom: 'var(--space-12)', flexWrap: 'wrap' }}>
              {badge && <span className={badge.className}>{badge.label}</span>}
              <span className="badge badge-info">Semester {material.semester}</span>
              <span className="badge badge-neutral">{(material.file_extension || '').toUpperCase()}</span>
            </div>

            <h1 style={{ fontSize: 'var(--font-size-32)', marginBottom: 'var(--space-16)', lineHeight: 1.25 }}>
              {material.title}
            </h1>

            {material.status === 'rejected' && material.rejection_reason && (
              <div className="alert alert-error" style={{ marginBottom: 'var(--space-24)' }}>
                <div className="alert-content">
                  <strong>Administrative Rejection Reason:</strong>
                  <div>{material.rejection_reason}</div>
                </div>
              </div>
            )}

            <div className="card-lift p-6" style={{ marginBottom: 'var(--space-24)' }}>
              <h2
                className="card-title"
                style={{
                  fontSize: 'var(--font-size-18)',
                  marginBottom: 'var(--space-16)',
                  borderBottom: '1px solid var(--color-border)',
                  paddingBottom: 'var(--space-8)'
                }}
              >
                Curriculum Metadata
              </h2>
              <dl style={{ display: 'grid', gridTemplateColumns: '140px 1fr', gap: 'var(--space-12)', fontSize: 'var(--font-size-14)', margin: 0 }}>
                <dt style={{ fontWeight: 600, color: 'var(--color-text-muted)' }}>Subject:</dt>
                <dd style={{ margin: 0, color: 'var(--color-text-main)' }}>{material.subject_name} ({material.subject_code})</dd>

                <dt style={{ fontWeight: 600, color: 'var(--color-text-muted)' }}>Topic / Module:</dt>
                <dd style={{ margin: 0, color: 'var(--color-text-main)' }}>{material.topic}</dd>

                <dt style={{ fontWeight: 600, color: 'var(--color-text-muted)' }}>Semester:</dt>
                <dd style={{ margin: 0, color: 'var(--color-text-main)' }}>Semester {material.semester}</dd>

                <dt style={{ fontWeight: 600, color: 'var(--color-text-muted)' }}>Submitted By:</dt>
                <dd style={{ margin: 0, color: 'var(--color-text-main)' }}>{material.uploader_name || 'Academic contributor'}</dd>

                <dt style={{ fontWeight: 600, color: 'var(--color-text-muted)' }}>Upload Date:</dt>
                <dd style={{ margin: 0, color: 'var(--color-text-main)' }}>{material.created_at}</dd>
              </dl>
            </div>

            <div className="card-lift p-6">
              <h2 className="card-title" style={{ fontSize: 'var(--font-size-18)', marginBottom: 'var(--space-12)' }}>
                Description &amp; Notes
              </h2>
              {material.description ? (
                <p style={{ fontSize: 'var(--font-size-16)', color: 'var(--color-text-main)', lineHeight: 1.6, whiteSpace: 'pre-wrap' }}>
                  {material.description}
                </p>
              ) : (
                <p style={{ color: 'var(--color-text-muted)', fontStyle: 'italic' }}>
                  No additional notes provided for this submission.
                </p>
              )}
            </div>
          </div>

          <aside className="lg:sticky lg:top-24">
            <div className="card-lift p-6" style={{ boxShadow: 'var(--shadow-md)' }}>
              <h2 className="card-title" style={{ fontSize: 'var(--font-size-18)', marginBottom: 'var(--space-16)' }}>
                File Information
              </h2>

              <div
                style={{
                  backgroundColor: 'var(--color-bg)',
                  border: '1px solid var(--color-border)',
                  borderRadius: 'var(--radius-sm)',
                  padding: 'var(--space-16)',
                  marginBottom: 'var(--space-20)'
                }}
              >
                <div style={{ fontWeight: 600, fontSize: 'var(--font-size-14)', wordBreak: 'break-all', marginBottom: 'var(--space-8)', color: 'var(--color-text-main)' }}>
                  {material.original_filename}
                </div>
                <div style={{ fontSize: 'var(--font-size-12)', color: 'var(--color-text-muted)', display: 'flex', flexDirection: 'column', gap: '4px' }}>
                  <span><strong>Format:</strong> {(material.file_extension || '').toUpperCase()} ({material.mime_type})</span>
                  <span><strong>File Size:</strong> {sizeMb} MB</span>
                </div>
              </div>

              {canAccess ? (
                <>
                  {inlinable && (
                    <a
                      href={materialsApi.viewUrl(material.id)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center justify-center rounded-lg w-full min-h-[44px] px-4 text-base font-medium border border-wood/50 bg-white text-ink no-underline hover:bg-sand hover:text-ink hover:border-dusty hover:no-underline active:scale-[0.98] transition-all duration-200 ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-dusty focus-visible:ring-offset-2 mb-3"
                    >
                      <span>View resource</span>
                    </a>
                  )}
                  <a
                    href={materialsApi.downloadUrl(material.id)}
                    className="group/dl inline-flex items-center justify-center gap-2 rounded-lg w-full min-h-[44px] px-4 text-base font-medium bg-dusty text-white no-underline hover:bg-dusty-dark hover:text-white hover:no-underline active:scale-[0.98] transition-all duration-200 ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-dusty focus-visible:ring-offset-2 mb-3"
                  >
                    <span>Download resource</span>
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="shrink-0 transition-transform duration-200 ease-out motion-safe:group-hover/dl:translate-y-0.5">
                      <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                      <polyline points="7 10 12 15 17 10" />
                      <line x1="12" y1="15" x2="12" y2="3" />
                    </svg>
                  </a>
                </>
              ) : (
                <div className="alert alert-warning" style={{ fontSize: 'var(--font-size-12)', marginBottom: 'var(--space-12)' }}>
                  This document is pending admin quality approval and cannot be downloaded by the general public yet.
                </div>
              )}

              <div style={{ fontSize: 'var(--font-size-12)', color: 'var(--color-text-muted)', textAlign: 'center' }}>
                Downloads run through secure, authenticated routing.
              </div>
            </div>
          </aside>
        </div>
      </div>
    </main>
  );
}
