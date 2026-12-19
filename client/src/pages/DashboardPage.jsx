import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { PlusCircle, Package, ShieldCheck, Bell, CheckCheck, Trash2 } from 'lucide-react';
import api from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../components/ToastProvider';
import { ItemCard } from '../components/ItemCard';
import { StatusBadge } from '../components/StatusBadge';
import { EmptyState } from '../components/EmptyState';
import { formatDate, timeAgo } from '../utils/constants';

export function DashboardPage() {
  const { user, notifications, unreadCount, markNotificationRead, markAllNotificationsRead } =
    useAuth();
  const toast = useToast();

  const [tab, setTab] = useState('reports');
  const [myItems, setMyItems] = useState([]);
  const [myClaims, setMyClaims] = useState([]);
  const [loading, setLoading] = useState(true);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [itemsRes, claimsRes] = await Promise.all([
        api.get('/items?mine=true&limit=50'),
        api.get('/claims/mine'),
      ]);
      setMyItems(itemsRes.data.data.items || []);
      setMyClaims(claimsRes.data.data.claims || []);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleWithdraw = async (claimId) => {
    if (!window.confirm('Withdraw this pending ownership claim?')) return;
    try {
      await api.delete(`/claims/${claimId}`);
      toast.info('Claim withdrawn.');
      loadData();
    } catch (err) {
      toast.error(err.message);
    }
  };

  return (
    <div className="container page-section">
      <div className="page-header">
        <div>
          <h1 className="page-title">My Activity</h1>
          <p className="page-subtitle">
            Welcome back, <strong>{user?.name}</strong>. Track your reports, claims, and match alerts.
          </p>
        </div>
        <Link to="/report" className="btn btn-primary">
          <PlusCircle size={16} /> New Report
        </Link>
      </div>

      <div className="type-tabs">
        <button
          type="button"
          className={`type-tab ${tab === 'reports' ? 'active' : ''}`}
          onClick={() => setTab('reports')}
        >
          <Package size={14} style={{ verticalAlign: -2, marginRight: 5 }} />
          My Reports ({myItems.length})
        </button>
        <button
          type="button"
          className={`type-tab ${tab === 'claims' ? 'active' : ''}`}
          onClick={() => setTab('claims')}
        >
          <ShieldCheck size={14} style={{ verticalAlign: -2, marginRight: 5 }} />
          My Claims ({myClaims.length})
        </button>
        <button
          type="button"
          className={`type-tab ${tab === 'notifications' ? 'active' : ''}`}
          onClick={() => setTab('notifications')}
        >
          <Bell size={14} style={{ verticalAlign: -2, marginRight: 5 }} />
          Notifications {unreadCount > 0 ? `(${unreadCount})` : ''}
        </button>
      </div>

      {loading && tab !== 'notifications' ? (
        <div className="spinner" />
      ) : tab === 'reports' ? (
        myItems.length === 0 ? (
          <EmptyState
            icon={Package}
            title="You haven't posted any reports yet"
            description="Report a lost or found item to start receiving automatic Smart Match Suggestions."
            action={
              <Link to="/report" className="btn btn-primary">
                Report an Item
              </Link>
            }
          />
        ) : (
          <div className="items-grid">
            {myItems.map((item) => (
              <ItemCard key={item._id} item={item} />
            ))}
          </div>
        )
      ) : tab === 'claims' ? (
        myClaims.length === 0 ? (
          <EmptyState
            icon={ShieldCheck}
            title="No ownership claims submitted"
            description="Browse found items or Smart Matches to submit a claim for something that belongs to you."
            action={
              <Link to="/browse" className="btn btn-secondary">
                Browse Reports
              </Link>
            }
          />
        ) : (
          <div className="card table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Item</th>
                  <th>Status</th>
                  <th>Your Ownership Proof</th>
                  <th>Admin Note</th>
                  <th>Submitted</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {myClaims.map((claim) => (
                  <tr key={claim._id}>
                    <td>
                      {claim.item ? (
                        <Link to={`/items/${claim.item._id}`} style={{ fontWeight: 700, color: 'var(--primary)' }}>
                          {claim.item.title}
                        </Link>
                      ) : (
                        'Deleted Item'
                      )}
                      <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                        {claim.item?.location}
                      </div>
                    </td>
                    <td>
                      <StatusBadge value={claim.status} />
                    </td>
                    <td style={{ maxWidth: 280, fontSize: '0.86rem', color: 'var(--text-secondary)' }}>
                      {claim.ownershipProof}
                    </td>
                    <td style={{ maxWidth: 220, fontSize: '0.86rem' }}>
                      {claim.adminNote || <span style={{ color: 'var(--text-muted)' }}>—</span>}
                    </td>
                    <td style={{ fontSize: '0.84rem', color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>
                      {formatDate(claim.createdAt)}
                    </td>
                    <td>
                      {claim.status === 'pending' && (
                        <button
                          type="button"
                          className="btn btn-sm btn-danger-outline"
                          onClick={() => handleWithdraw(claim._id)}
                        >
                          <Trash2 size={14} /> Withdraw
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )
      ) : (
        <div className="card">
          <div className="notif-header">
            <span>All Notifications ({notifications.length})</span>
            {unreadCount > 0 && (
              <button type="button" className="btn btn-sm btn-ghost" onClick={markAllNotificationsRead}>
                <CheckCheck size={14} /> Mark all read
              </button>
            )}
          </div>
          {notifications.length === 0 ? (
            <div style={{ padding: '2.5rem', textAlign: 'center', color: 'var(--text-muted)' }}>
              No notifications yet.
            </div>
          ) : (
            notifications.map((n) => (
              <div
                key={n._id}
                className={`notif-item ${n.read ? '' : 'unread'}`}
                onClick={() => markNotificationRead(n._id)}
              >
                <div className="notif-title">
                  <span>{n.title}</span>
                  <span style={{ fontSize: '0.75rem', fontWeight: 400, color: 'var(--text-muted)' }}>
                    {timeAgo(n.createdAt)}
                  </span>
                </div>
                <div className="notif-msg">{n.message}</div>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}
