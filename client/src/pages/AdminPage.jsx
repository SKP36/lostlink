import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ShieldCheck,
  CheckCircle2,
  XCircle,
  Users,
  Package,
  Sparkles,
  Clock,
  Trash2,
} from 'lucide-react';
import api from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../components/ToastProvider';
import { StatusBadge } from '../components/StatusBadge';
import { formatDate } from '../utils/constants';

export function AdminPage() {
  const { fetchNotifications } = useAuth();
  const toast = useToast();

  const [tab, setTab] = useState('claims');
  const [overview, setOverview] = useState(null);
  const [claims, setClaims] = useState([]);
  const [items, setItems] = useState([]);
  const [claimFilter, setClaimFilter] = useState('all');
  const [notes, setNotes] = useState({});
  const [loading, setLoading] = useState(true);

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [ovRes, claimsRes, itemsRes] = await Promise.all([
        api.get('/admin/overview'),
        api.get(`/admin/claims?status=${claimFilter}`),
        api.get('/items?limit=50&sort=newest'),
      ]);
      setOverview(ovRes.data.data);
      setClaims(claimsRes.data.data.claims || []);
      setItems(itemsRes.data.data.items || []);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  }, [claimFilter, toast]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const handleReview = async (claimId, status) => {
    const adminNote = (notes[claimId] || '').trim();
    try {
      await api.patch(`/admin/claims/${claimId}/review`, { status, adminNote });
      toast.success(`Claim ${status} successfully.`);
      await Promise.all([loadAll(), fetchNotifications()]);
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleStatusChange = async (itemId, status) => {
    try {
      await api.patch(`/admin/items/${itemId}/status`, { status });
      toast.success(`Item marked as ${status}.`);
      loadAll();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleDeleteItem = async (itemId) => {
    if (!window.confirm('Delete this report permanently along with its matches and claims?')) return;
    try {
      await api.delete(`/items/${itemId}`);
      toast.success('Report deleted.');
      loadAll();
    } catch (err) {
      toast.error(err.message);
    }
  };

  return (
    <div className="container page-section">
      <div className="page-header">
        <div>
          <h1 className="page-title" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <ShieldCheck size={27} color="var(--primary)" /> Admin Approval Panel
          </h1>
          <p className="page-subtitle">
            Review ownership proof, approve or reject claims, and manage active campus reports.
          </p>
        </div>
      </div>

      {overview && (
        <div className="stats-grid" style={{ marginTop: 0, marginBottom: '2rem' }}>
          <div className="stat-card">
            <div className="stat-icon" style={{ background: 'var(--warning-soft)', color: 'var(--warning-text)' }}>
              <Clock size={21} />
            </div>
            <div>
              <div className="stat-value">{overview.pendingClaims}</div>
              <div className="stat-label">Pending Claims</div>
            </div>
          </div>

          <div className="stat-card">
            <div className="stat-icon" style={{ background: 'var(--found-soft)', color: 'var(--found-text)' }}>
              <Package size={21} />
            </div>
            <div>
              <div className="stat-value">{overview.totalItems}</div>
              <div className="stat-label">Total Reports ({overview.resolvedItems} resolved)</div>
            </div>
          </div>

          <div className="stat-card">
            <div className="stat-icon" style={{ background: 'var(--match-soft)', color: 'var(--match)' }}>
              <Sparkles size={21} />
            </div>
            <div>
              <div className="stat-value">{overview.totalMatches}</div>
              <div className="stat-label">Smart Matches ({overview.confirmedMatches} confirmed)</div>
            </div>
          </div>

          <div className="stat-card">
            <div className="stat-icon" style={{ background: 'var(--primary-soft)', color: 'var(--primary-text)' }}>
              <Users size={21} />
            </div>
            <div>
              <div className="stat-value">{overview.totalUsers}</div>
              <div className="stat-label">Registered Users</div>
            </div>
          </div>
        </div>
      )}

      <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.75rem', marginBottom: '1.25rem' }}>
        <div className="type-tabs" style={{ marginBottom: 0 }}>
          <button
            type="button"
            className={`type-tab ${tab === 'claims' ? 'active' : ''}`}
            onClick={() => setTab('claims')}
          >
            Claim Approval Queue
          </button>
          <button
            type="button"
            className={`type-tab ${tab === 'items' ? 'active' : ''}`}
            onClick={() => setTab('items')}
          >
            Manage Reports ({items.length})
          </button>
        </div>

        {tab === 'claims' && (
          <select
            className="select"
            style={{ width: 180 }}
            value={claimFilter}
            onChange={(e) => setClaimFilter(e.target.value)}
            aria-label="Filter claims by status"
          >
            <option value="all">All Claims</option>
            <option value="pending">Pending Only</option>
            <option value="approved">Approved Only</option>
            <option value="rejected">Rejected Only</option>
          </select>
        )}
      </div>

      {loading ? (
        <div className="spinner" />
      ) : tab === 'claims' ? (
        claims.length === 0 ? (
          <div className="empty-state">
            <h3 style={{ marginTop: 0 }}>No claims in this queue</h3>
            <p style={{ color: 'var(--text-secondary)', marginBottom: 0 }}>
              New ownership claim submissions will appear here for review.
            </p>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            {claims.map((claim) => (
              <div key={claim._id} className="card">
                <div className="card-body">
                  <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.75rem', marginBottom: '0.85rem' }}>
                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                        <StatusBadge value={claim.status} />
                        {claim.item && (
                          <Link
                            to={`/items/${claim.item._id}`}
                            style={{ fontWeight: 700, fontSize: '1.05rem', color: 'var(--primary)' }}
                          >
                            {claim.item.title}
                          </Link>
                        )}
                        <span style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                          ({claim.item?.type} · {claim.item?.location})
                        </span>
                      </div>
                      <div style={{ fontSize: '0.84rem', color: 'var(--text-secondary)', marginTop: '0.25rem' }}>
                        Claimed by <strong>{claim.claimant?.name}</strong> ({claim.claimant?.email}) ·{' '}
                        {formatDate(claim.createdAt)}
                      </div>
                    </div>

                    {claim.matchedItem && (
                      <Link to={`/items/${claim.matchedItem._id}`} className="badge badge-match">
                        <Sparkles size={12} /> Linked Match: {claim.matchedItem.title}
                      </Link>
                    )}
                  </div>

                  <div
                    style={{
                      background: 'var(--bg)',
                      border: '1px solid var(--border)',
                      borderRadius: 'var(--radius-sm)',
                      padding: '0.85rem',
                      fontSize: '0.9rem',
                      marginBottom: '0.9rem',
                    }}
                  >
                    <div className="meta-label" style={{ marginBottom: '0.25rem' }}>
                      Ownership Proof Submitted
                    </div>
                    <div>{claim.ownershipProof}</div>
                    <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)', marginTop: '0.45rem' }}>
                      Handover contact: <strong>{claim.contactInfo}</strong>
                    </div>
                  </div>

                  {claim.status === 'pending' ? (
                    <div style={{ display: 'flex', gap: '0.65rem', flexWrap: 'wrap', alignItems: 'center' }}>
                      <input
                        type="text"
                        className="input"
                        style={{ flex: 1, minWidth: 220 }}
                        placeholder="Optional pickup/verification note for user..."
                        value={notes[claim._id] || ''}
                        onChange={(e) =>
                          setNotes((prev) => ({ ...prev, [claim._id]: e.target.value }))
                        }
                      />
                      <button
                        type="button"
                        className="btn btn-primary btn-sm"
                        onClick={() => handleReview(claim._id, 'approved')}
                      >
                        <CheckCircle2 size={15} /> Approve Claim
                      </button>
                      <button
                        type="button"
                        className="btn btn-danger-outline btn-sm"
                        onClick={() => handleReview(claim._id, 'rejected')}
                      >
                        <XCircle size={15} /> Reject
                      </button>
                    </div>
                  ) : (
                    <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                      Reviewed by <strong>{claim.reviewedBy?.name || 'Admin'}</strong>
                      {claim.reviewedAt ? ` on ${formatDate(claim.reviewedAt)}` : ''}
                      {claim.adminNote ? ` — "${claim.adminNote}"` : ''}
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        )
      ) : (
        <div className="card table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Item</th>
                <th>Type</th>
                <th>Category</th>
                <th>Location</th>
                <th>Reporter</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {items.map((item) => (
                <tr key={item._id}>
                  <td>
                    <Link to={`/items/${item._id}`} style={{ fontWeight: 600, color: 'var(--primary)' }}>
                      {item.title}
                    </Link>
                  </td>
                  <td>
                    <StatusBadge value={item.type} />
                  </td>
                  <td style={{ fontSize: '0.85rem' }}>{item.category}</td>
                  <td style={{ fontSize: '0.85rem' }}>{item.location}</td>
                  <td style={{ fontSize: '0.85rem' }}>{item.reporter?.name || '—'}</td>
                  <td>
                    <select
                      className="select"
                      style={{ padding: '0.3rem 0.5rem', fontSize: '0.82rem', width: 125 }}
                      value={item.status}
                      onChange={(e) => handleStatusChange(item._id, e.target.value)}
                    >
                      <option value="open">Open</option>
                      <option value="claimed">Claimed</option>
                      <option value="resolved">Resolved</option>
                      <option value="archived">Archived</option>
                    </select>
                  </td>
                  <td>
                    <button
                      type="button"
                      className="btn btn-sm btn-danger-outline"
                      onClick={() => handleDeleteItem(item._id)}
                    >
                      <Trash2 size={14} /> Delete
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
