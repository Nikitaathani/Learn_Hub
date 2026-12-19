import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import LoadingState from '../../components/LoadingState';
import Alert from '../../components/Alert';
import { materialsApi } from '../../api/materials';

function StatusBadge({ status }) {
  if (status === 'approved') {
    return (
      <span className="badge badge-approved" style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <polyline points="20 6 9 17 4 12" />
        </svg>
        <span>Approved</span>
      </span>
    );
  }
  if (status === 'pending') {
    return (
      <span className="badge badge-pending" style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <circle cx="12" cy="12" r="10" />
          <polyline points="12 6 12 12 14 14" />
        </svg>
        <span>Pending</span>
      </span>
    );
  }
  return (
    <span className="badge badge-rejected" style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
      <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <line x1="18" y1="6" x2="6" y2="18" />
        <line x1="6" y1="6" x2="18" y2="18" />
      </svg>
      <span>Rejected</span>
    </span>
  );
}

/**
 * Teacher/admin list of own uploads. Mirrors materials/myUploads.ejs.
 */
export default function MyUploads() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [materials, setMaterials] = useState([]);
  const [message, setMessage] = useState('');
  const [deletingId, setDeletingId] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await materialsApi.mine();
      setMaterials(data.materials || []);
    } catch (err) {
      setError(err);
      setMaterials([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function onDelete(item) {
    if (!window.confirm('Permanently delete this material and its file?')) return;
    setDeletingId(item.id);
    try {
      const data = await materialsApi.remove(item.id);
      setMessage(data.message || 'Material deleted.');
      await load();
    } catch (err) {
      setError(err);
    } finally {
      setDeletingId(null);
    }
  }

  if (loading) return <LoadingState label="Loading your uploads..." />;

  return (
    <main style={{ padding: 'var(--space-40) 0' }}>
      <div className="container">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', marginBottom: 'var(--space-32)', flexWrap: 'wrap', gap: 'var(--space-16)' }}>
          <div>
            <h1 style={{ fontSize: 'var(--font-size-32)', marginBottom: 'var(--space-8)' }}>My uploaded materials</h1>
            <p style={{ color: 'var(--color-text-muted)', margin: 0 }}>
              Track the moderation status and feedback on your shared academic resources.
            </p>
          </div>
          <Link to="/upload" className="btn-primary text-sm px-4 py-2.5">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <line x1="12" y1="5" x2="12" y2="19" />
              <line x1="5" y1="12" x2="19" y2="12" />
            </svg>
            <span>Upload new resource</span>
          </Link>
        </div>

        {message && (
          <div style={{ marginBottom: 'var(--space-20)' }}>
            <Alert variant="success">{message}</Alert>
          </div>
        )}

        {error && (
          <div style={{ marginBottom: 'var(--space-20)' }}>
            <Alert variant="error">{error.message || 'Could not load your uploads.'}</Alert>
          </div>
        )}

        {materials.length > 0 ? (
          <div className="table-wrapper">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Status</th>
                  <th>Resource Title</th>
                  <th>Subject</th>
                  <th>Semester</th>
                  <th>File Type &amp; Size</th>
                  <th>Date</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {materials.map((item) => (
                  <tr key={item.id} className="table-row-hover">
                    <td><StatusBadge status={item.status} /></td>
                    <td>
                      <Link to={`/materials/${item.id}`} style={{ fontWeight: 600, color: 'var(--color-text-main)' }}>
                        {item.title}
                      </Link>
                      <div style={{ fontSize: 'var(--font-size-12)', color: 'var(--color-text-muted)' }}>
                        Topic: {item.topic} &bull; {item.original_filename}
                      </div>
                      {item.status === 'rejected' && item.rejection_reason && (
                        <div style={{ marginTop: '6px', padding: '6px 10px', backgroundColor: 'var(--color-danger-bg)', border: '1px solid var(--color-danger-border)', borderRadius: '4px', fontSize: 'var(--font-size-12)', color: '#991b1b' }}>
                          <strong>Rejection reason:</strong> {item.rejection_reason}
                        </div>
                      )}
                    </td>
                    <td>{item.subject_name || item.subject_code}</td>
                    <td>Semester {item.semester}</td>
                    <td style={{ fontSize: 'var(--font-size-12)' }}>
                      <span className="chip">{(item.file_extension || '').toUpperCase()}</span>
                      <div style={{ color: 'var(--color-text-muted)', marginTop: '2px' }}>
                        {(item.file_size / (1024 * 1024)).toFixed(2)} MB
                      </div>
                    </td>
                    <td style={{ fontSize: 'var(--font-size-12)', color: 'var(--color-text-muted)' }}>{item.created_at}</td>
                    <td>
                      <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                        <Link to={`/materials/${item.id}`} className="btn btn-secondary btn-sm">View</Link>
                        <Link to={`/materials/${item.id}/edit`} className="btn btn-secondary btn-sm">Edit</Link>
                        <button
                          type="button"
                          className="btn btn-danger btn-sm"
                          onClick={() => onDelete(item)}
                          disabled={deletingId === item.id}
                        >
                          {deletingId === item.id ? 'Deleting...' : 'Delete'}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="empty-state">
            <div className="empty-state-svg">
              <svg width="64" height="64" viewBox="0 0 64 64" fill="none" aria-hidden="true">
                <rect x="12" y="10" width="40" height="44" rx="4" fill="#f8fafc" stroke="#cbd5e1" strokeWidth="2" />
                <line x1="20" y1="20" x2="44" y2="20" stroke="#94a3b8" strokeWidth="2" strokeLinecap="round" />
                <line x1="20" y1="28" x2="36" y2="28" stroke="#94a3b8" strokeWidth="2" strokeLinecap="round" />
                <circle cx="32" cy="40" r="8" fill="#f0fdfa" stroke="#0d9488" strokeWidth="2" />
                <line x1="32" y1="36" x2="32" y2="44" stroke="#0d9488" strokeWidth="2" strokeLinecap="round" />
                <line x1="28" y1="40" x2="36" y2="40" stroke="#0d9488" strokeWidth="2" strokeLinecap="round" />
              </svg>
            </div>
            <h3 className="empty-state-title">No submissions yet</h3>
            <p className="empty-state-text">You have not submitted any study notes or exam resources. Upload materials to share approved resources with students.</p>
            <Link to="/upload" className="btn-primary text-sm px-4 py-2">Upload your first note</Link>
          </div>
        )}
      </div>
    </main>
  );
}
