import { useCallback, useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import LoadingState from '../../components/LoadingState';
import Alert from '../../components/Alert';
import { adminApi } from '../../api/admin';
import { materialsApi } from '../../api/materials';

const STATUS_BADGE = {
  approved: 'badge badge-approved',
  pending: 'badge badge-pending',
  rejected: 'badge badge-rejected'
};

const STATUS_LABEL = { approved: 'Approved', pending: 'Pending', rejected: 'Rejected' };

/**
 * Administrator control panel. Mirrors admin/dashboard.ejs with three tabs
 * (pending queue, all content, users) and client-side status/role filters.
 */
export default function AdminDashboard() {
  const [searchParams, setSearchParams] = useSearchParams();
  const tabParam = searchParams.get('tab') || 'pending';

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState('');
  const [data, setData] = useState(null);

  const [statusFilter, setStatusFilter] = useState('all');
  const [roleFilter, setRoleFilter] = useState('all');
  const [openRejectId, setOpenRejectId] = useState(null);
  const [rejectReason, setRejectReason] = useState('');
  const [busyId, setBusyId] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await adminApi.dashboard(tabParam);
      setData(res);
    } catch (err) {
      setError(err);
      setData(null);
    } finally {
      setLoading(false);
    }
  }, [tabParam]);

  useEffect(() => {
    load();
  }, [load]);

  // Reset client-side filters when switching tabs.
  useEffect(() => {
    setStatusFilter('all');
    setRoleFilter('all');
    setOpenRejectId(null);
    setRejectReason('');
  }, [tabParam]);

  function goTab(tab) {
    setSuccess('');
    setError(null);
    setSearchParams({ tab });
  }

  async function onApprove(item) {
    setBusyId(item.id);
    setSuccess('');
    setError(null);
    try {
      const res = await adminApi.approve(item.id);
      setSuccess(res.message);
      await load();
    } catch (err) {
      setError(err);
    } finally {
      setBusyId(null);
    }
  }

  async function onReject(e, item) {
    e.preventDefault();
    if (!rejectReason.trim()) return;
    setBusyId(item.id);
    setSuccess('');
    setError(null);
    try {
      const res = await adminApi.reject(item.id, rejectReason.trim());
      setSuccess(res.message);
      setOpenRejectId(null);
      setRejectReason('');
      await load();
    } catch (err) {
      setError(err);
    } finally {
      setBusyId(null);
    }
  }

  async function onDelete(item) {
    if (!window.confirm('Permanently delete this material and its file?')) return;
    setBusyId(item.id);
    setSuccess('');
    setError(null);
    try {
      await materialsApi.remove(item.id);
      await load();
    } catch (err) {
      setError(err);
    } finally {
      setBusyId(null);
    }
  }

  async function onToggleUser(u) {
    setBusyId(u.id);
    setSuccess('');
    setError(null);
    try {
      const res = await adminApi.toggleUser(u.id);
      setSuccess(res.message);
      await load();
    } catch (err) {
      setError(err);
    } finally {
      setBusyId(null);
    }
  }

  if (loading) return <LoadingState label="Loading administration panel..." />;

  const activeTab = data ? data.currentTab : tabParam;
  const pendingMaterials = (data && data.pendingMaterials) || [];
  const allMaterials = (data && data.allMaterials) || [];
  const usersList = (data && data.usersList) || [];
  const pendingCount = data ? data.pendingCount : 0;
  const allMaterialsCount = data ? data.allMaterialsCount : 0;
  const usersCount = data ? data.usersCount : 0;

  const tabStyle = (tab) => ({
    boxShadow: 'none',
    borderRadius: '4px 4px 0 0',
    marginBottom: '-2px',
    ...(activeTab === tab
      ? {
          backgroundColor: 'var(--color-surface)',
          border: '2px solid var(--color-border)',
          borderBottomColor: 'var(--color-surface)',
          fontWeight: 700,
          color: 'var(--color-primary)'
        }
      : { background: 'none', color: 'var(--color-text-muted)' })
  });

  const visibleAll =
    statusFilter === 'all' ? allMaterials : allMaterials.filter((m) => m.status === statusFilter);
  const visibleUsers =
    roleFilter === 'all' ? usersList : usersList.filter((u) => u.role === roleFilter);

  return (
    <main style={{ padding: 'var(--space-40) 0' }}>
      <div className="container">
        <div style={{ marginBottom: 'var(--space-32)' }}>
          <div style={{ display: 'inline-block', marginBottom: 'var(--space-8)' }}>
            <span className="badge badge-info">Administrator Control Panel</span>
          </div>
          <h1 style={{ fontSize: 'var(--font-size-32)', marginBottom: 'var(--space-8)' }}>Curriculum &amp; User Administration</h1>
          <p style={{ color: 'var(--color-text-muted)', margin: 0 }}>Review pending uploads, inspect published materials, and manage user account activations.</p>
        </div>

        {success && (
          <div className="mb-6">
            <Alert variant="success">{success}</Alert>
          </div>
        )}
        {error && (
          <div className="mb-6">
            <Alert variant="error">{error.message || 'Something went wrong.'}</Alert>
          </div>
        )}

        {/* Tab Navigation with Counts from Database */}
        <div style={{ display: 'flex', gap: 'var(--space-8)', borderBottom: '2px solid var(--color-border)', marginBottom: 'var(--space-24)' }}>
          <button type="button" className="btn" style={tabStyle('pending')} onClick={() => goTab('pending')}>
            Pending Review Queue ({pendingCount})
          </button>
          <button type="button" className="btn" style={tabStyle('all')} onClick={() => goTab('all')}>
            All Content ({allMaterialsCount})
          </button>
          <button type="button" className="btn" style={tabStyle('users')} onClick={() => goTab('users')}>
            Users Management ({usersCount})
          </button>
        </div>

        {/* TAB 1: PENDING QUEUE */}
        {activeTab === 'pending' && (
          pendingMaterials.length > 0 ? (
            <div className="table-wrapper">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Submitted</th>
                    <th>Resource Title &amp; Topic</th>
                    <th>Subject &amp; Sem</th>
                    <th>Contributor</th>
                    <th style={{ minWidth: '280px' }}>Review Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {pendingMaterials.map((item) => (
                    <tr key={item.id} className="table-row-hover">
                      <td style={{ fontSize: 'var(--font-size-12)', color: 'var(--color-text-muted)', whiteSpace: 'nowrap' }}>
                        {item.created_at}
                      </td>
                      <td>
                        <Link to={`/materials/${item.id}`} style={{ fontWeight: 700, color: 'var(--color-text)' }}>
                          {item.title}
                        </Link>
                        <div style={{ fontSize: 'var(--font-size-12)', color: 'var(--color-text-muted)' }}>
                          Topic: {item.topic} &bull; File: {item.original_filename} ({(item.file_extension || '').toUpperCase()})
                        </div>
                      </td>
                      <td style={{ whiteSpace: 'nowrap' }}>
                        <div>{item.subject_name}</div>
                        <span className="badge badge-info">Semester {item.semester}</span>
                      </td>
                      <td style={{ fontSize: 'var(--font-size-12)' }}>
                        {item.uploader_name}<br />
                        <span style={{ color: 'var(--color-text-muted)' }}>{item.uploader_email}</span>
                      </td>
                      <td>
                        <div style={{ display: 'flex', gap: 'var(--space-8)', marginBottom: 'var(--space-8)', flexWrap: 'wrap' }}>
                          <Link to={`/materials/${item.id}`} className="btn btn-secondary btn-sm admin-action-btn">Inspect</Link>
                          <button
                            type="button"
                            className="btn btn-primary btn-sm admin-action-btn"
                            disabled={busyId === item.id}
                            onClick={() => onApprove(item)}
                          >
                            {busyId === item.id ? 'Working...' : 'Approve'}
                          </button>
                        </div>

                        {/* Declarative Reject Details Box */}
                        <div className="reject-box" style={{ marginTop: '6px' }}>
                          <button
                            type="button"
                            className="btn btn-danger btn-sm admin-action-btn"
                            style={{ display: 'inline-flex', cursor: 'pointer' }}
                            onClick={() => {
                              setOpenRejectId(openRejectId === item.id ? null : item.id);
                              setRejectReason('');
                            }}
                          >
                            Reject...
                          </button>
                          {openRejectId === item.id && (
                            <div style={{ backgroundColor: 'var(--color-bg)', border: '1px solid var(--color-border)', padding: '12px', borderRadius: 'var(--radius)', marginTop: '6px' }}>
                              <form onSubmit={(e) => onReject(e, item)}>
                                <label htmlFor={`rejection-${item.id}`} className="form-label" style={{ fontSize: '12px' }}>
                                  Rejection reason <span className="required">*</span>
                                </label>
                                <textarea
                                  id={`rejection-${item.id}`}
                                  name="rejection_reason"
                                  className="form-control"
                                  rows="2"
                                  placeholder="Provide constructive feedback for the uploader..."
                                  required
                                  value={rejectReason}
                                  onChange={(e) => setRejectReason(e.target.value)}
                                  style={{ marginBottom: '8px', minHeight: '60px' }}
                                />
                                <button type="submit" className="btn btn-danger btn-sm" disabled={busyId === item.id}>
                                  Confirm rejection
                                </button>
                              </form>
                            </div>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="empty-state">
              <h3 className="empty-state-title">Pending queue is empty</h3>
              <p className="empty-state-text">There are no study materials awaiting administrative quality review.</p>
            </div>
          )
        )}

        {/* TAB 2: ALL CONTENT */}
        {activeTab === 'all' && (
          allMaterials.length > 0 ? (
            <>
              <div style={{ display: 'flex', justifyContent: 'flex-end', alignItems: 'center', gap: 'var(--space-8)', marginBottom: 'var(--space-16)' }}>
                <label htmlFor="statusFilter" className="form-label" style={{ margin: 0, fontSize: '13px' }}>Filter by status:</label>
                <select
                  id="statusFilter"
                  className="form-control field"
                  style={{ width: 'auto', minHeight: '38px', padding: '6px 12px' }}
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                >
                  <option value="all">All statuses</option>
                  <option value="approved">Approved only</option>
                  <option value="pending">Pending only</option>
                  <option value="rejected">Rejected only</option>
                </select>
              </div>

              <div className="table-wrapper">
                <table className="data-table" id="allContentTable">
                  <thead>
                    <tr>
                      <th>Status</th>
                      <th>Resource Title</th>
                      <th>Subject</th>
                      <th>Semester</th>
                      <th>Contributor</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {visibleAll.map((item) => (
                      <tr key={item.id} className="table-row-hover" data-status={item.status}>
                        <td>
                          <span className={STATUS_BADGE[item.status]}>{STATUS_LABEL[item.status]}</span>
                        </td>
                        <td>
                          <Link to={`/materials/${item.id}`} style={{ fontWeight: 700, color: 'var(--color-text)' }}>
                            {item.title}
                          </Link>
                          <div style={{ fontSize: 'var(--font-size-12)', color: 'var(--color-text-muted)' }}>
                            Topic: {item.topic} &bull; {item.original_filename}
                          </div>
                        </td>
                        <td>{item.subject_name}</td>
                        <td>Semester {item.semester}</td>
                        <td style={{ fontSize: 'var(--font-size-12)' }}>{item.uploader_name}</td>
                        <td>
                          <div style={{ display: 'flex', gap: 'var(--space-8)' }}>
                            <Link to={`/admin/materials/${item.id}/edit`} className="btn btn-secondary btn-sm admin-action-btn">Edit</Link>
                            <button
                              type="button"
                              className="btn btn-danger btn-sm admin-action-btn"
                              disabled={busyId === item.id}
                              onClick={() => onDelete(item)}
                            >
                              Delete
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          ) : (
            <div className="empty-state">
              <h3 className="empty-state-title">No content uploaded yet</h3>
              <p className="empty-state-text">No curriculum documents exist in the database.</p>
            </div>
          )
        )}

        {/* TAB 3: USERS MANAGEMENT */}
        {activeTab === 'users' && (
          usersList.length > 0 ? (
            <>
              <div style={{ display: 'flex', justifyContent: 'flex-end', alignItems: 'center', gap: 'var(--space-8)', marginBottom: 'var(--space-16)' }}>
                <label htmlFor="roleFilter" className="form-label" style={{ margin: 0, fontSize: '13px' }}>Filter by role:</label>
                <select
                  id="roleFilter"
                  className="form-control field"
                  style={{ width: 'auto', minHeight: '38px', padding: '6px 12px' }}
                  value={roleFilter}
                  onChange={(e) => setRoleFilter(e.target.value)}
                >
                  <option value="all">All roles</option>
                  <option value="student">Student</option>
                  <option value="teacher">Teacher</option>
                  <option value="admin">Admin</option>
                </select>
              </div>

              <div className="table-wrapper">
                <table className="data-table" id="usersTable">
                  <thead>
                    <tr>
                      <th>Status</th>
                      <th>User Full Name</th>
                      <th>Email Address</th>
                      <th>Role</th>
                      <th>Registered Date</th>
                      <th>Account Control</th>
                    </tr>
                  </thead>
                  <tbody>
                    {visibleUsers.map((u) => (
                      <tr key={u.id} className="table-row-hover" data-role={u.role}>
                        <td>
                          {u.is_active === 1 ? (
                            <span className="badge badge-approved">Active</span>
                          ) : (
                            <span className="badge badge-rejected">Deactivated</span>
                          )}
                        </td>
                        <td style={{ fontWeight: 600 }}>{u.name}</td>
                        <td style={{ fontSize: 'var(--font-size-14)' }}>{u.email}</td>
                        <td>
                          <span className="badge badge-neutral">{u.role.toUpperCase()}</span>
                        </td>
                        <td style={{ fontSize: 'var(--font-size-12)', color: 'var(--color-text-muted)' }}>{u.created_at}</td>
                        <td>
                          {u.role !== 'admin' ? (
                            <button
                              type="button"
                              className={`btn ${u.is_active === 1 ? 'btn-danger' : 'btn-primary'} btn-sm admin-action-btn`}
                              disabled={busyId === u.id}
                              onClick={() => onToggleUser(u)}
                            >
                              {u.is_active === 1 ? 'Deactivate account' : 'Activate account'}
                            </button>
                          ) : (
                            <span style={{ fontSize: 'var(--font-size-12)', color: 'var(--color-text-muted)' }}>Protected admin</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          ) : (
            <div className="empty-state">
              <h3 className="empty-state-title">No registered users found</h3>
              <p className="empty-state-text">There are currently no student or teacher accounts.</p>
            </div>
          )
        )}
      </div>
    </main>
  );
}
