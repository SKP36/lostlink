import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft,
  MapPin,
  Calendar,
  Tag,
  Palette,
  User,
  Sparkles,
  ShieldCheck,
  Trash2,
  RefreshCw,
  X,
} from 'lucide-react';
import api from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../components/ToastProvider';
import { StatusBadge } from '../components/StatusBadge';
import { CategoryIcon } from '../components/CategoryIcon';
import { MatchCard } from '../components/MatchCard';
import { formatDate, getCategoryAccent } from '../utils/constants';
import { resolveImageUrl } from '../utils/imageUrl';

export function ItemDetailPage() {
  const { id } = useParams();
  const [searchParams] = useSearchParams();
  const preselectedMatchedItemId = searchParams.get('matchedItemId') || '';
  const navigate = useNavigate();
  const { user, isAdmin, fetchNotifications } = useAuth();
  const toast = useToast();

  const [item, setItem] = useState(null);
  const [matches, setMatches] = useState([]);
  const [claimCount, setClaimCount] = useState(0);
  const [userClaim, setUserClaim] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Claim Modal state
  const [claimOpen, setClaimOpen] = useState(false);
  const [ownershipProof, setOwnershipProof] = useState('');
  const [contactInfo, setContactInfo] = useState('');
  const [claimSubmitting, setClaimSubmitting] = useState(false);
  const [rescanning, setRescanning] = useState(false);

  const loadItem = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get(`/items/${id}`);
      setItem(res.data.data.item);
      setMatches(res.data.data.matches || []);
      setClaimCount(res.data.data.claimCount || 0);
      setUserClaim(res.data.data.userClaim || null);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadItem();
  }, [loadItem]);

  useEffect(() => {
    if (user && !contactInfo) {
      setContactInfo(user.email || user.phone || '');
    }
  }, [user, contactInfo]);

  const handleSubmitClaim = async (e) => {
    e.preventDefault();
    setClaimSubmitting(true);
    try {
      await api.post('/claims', {
        itemId: item._id,
        matchedItemId: preselectedMatchedItemId || undefined,
        ownershipProof,
        contactInfo,
      });
      toast.success('Claim submitted! An admin will verify and approve it shortly.');
      setClaimOpen(false);
      setOwnershipProof('');
      await Promise.all([loadItem(), fetchNotifications()]);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setClaimSubmitting(false);
    }
  };

  const handleDelete = async () => {
    if (!window.confirm('Are you sure you want to permanently delete this report?')) return;
    try {
      await api.delete(`/items/${item._id}`);
      toast.success('Report deleted.');
      navigate('/browse');
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleRecompute = async () => {
    setRescanning(true);
    try {
      const res = await api.post(`/matches/recompute/${item._id}`);
      setMatches(res.data.data.matches || []);
      toast.success(res.data.message);
      await fetchNotifications();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setRescanning(false);
    }
  };

  const handleDismissMatch = async (matchId) => {
    try {
      await api.patch(`/matches/${matchId}/status`, { status: 'dismissed' });
      setMatches((prev) => prev.filter((m) => m._id !== matchId));
      toast.info('Match suggestion dismissed.');
    } catch (err) {
      toast.error(err.message);
    }
  };

  if (loading) {
    return (
      <div className="container page-section">
        <div className="spinner" />
      </div>
    );
  }

  if (error || !item) {
    return (
      <div className="container page-section">
        <div className="alert alert-error">{error || 'Item not found.'}</div>
        <Link to="/browse" className="btn btn-secondary">
          <ArrowLeft size={16} /> Back to Browse
        </Link>
      </div>
    );
  }

  const isOwner = user && String(user._id) === String(item.reporter?._id);
  const canManage = isOwner || isAdmin;
  const canClaim = user && !isOwner && item.status === 'open' && (!userClaim || userClaim.status === 'rejected');
  const imgUrl = resolveImageUrl(item.imageUrl);
  const accent = getCategoryAccent(item.category);

  return (
    <div className="container page-section">
      <div style={{ marginBottom: '1.25rem' }}>
        <Link to="/browse" className="btn btn-ghost btn-sm">
          <ArrowLeft size={16} /> Back to Browse
        </Link>
      </div>

      <div className="detail-grid">
        <div className="detail-photo" style={{ background: accent.bg }}>
          {imgUrl ? (
            <img src={imgUrl} alt={item.title} />
          ) : (
            <div style={{ color: accent.color, textAlign: 'center', padding: '2rem' }}>
              <CategoryIcon category={item.category} size={64} />
              <div style={{ marginTop: '0.6rem', fontWeight: 600 }}>No photograph uploaded</div>
            </div>
          )}
        </div>

        <div className="card">
          <div className="card-body">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap', marginBottom: '0.75rem' }}>
              <div style={{ display: 'flex', gap: '0.4rem' }}>
                <StatusBadge value={item.type} />
                <StatusBadge value={item.status} />
              </div>
              {claimCount > 0 && (
                <span style={{ fontSize: '0.82rem', color: 'var(--text-muted)', fontWeight: 600 }}>
                  {claimCount} claim{claimCount === 1 ? '' : 's'} submitted
                </span>
              )}
            </div>

            <h1 style={{ margin: '0 0 0.65rem', fontSize: '1.65rem', fontWeight: 800, letterSpacing: '-0.02em' }}>
              {item.title}
            </h1>

            <p style={{ margin: '0 0 1.25rem', color: 'var(--text-secondary)', lineHeight: 1.65, whiteSpace: 'pre-line' }}>
              {item.description}
            </p>

            <div className="detail-meta-list">
              <div>
                <div className="meta-label">
                  <Tag size={12} style={{ verticalAlign: -1 }} /> Category
                </div>
                <div className="meta-value">{item.category}</div>
              </div>
              <div>
                <div className="meta-label">
                  <MapPin size={12} style={{ verticalAlign: -1 }} /> Location
                </div>
                <div className="meta-value">
                  {item.location}
                  {item.locationDetail && (
                    <div style={{ fontSize: '0.82rem', fontWeight: 400, color: 'var(--text-muted)' }}>
                      {item.locationDetail}
                    </div>
                  )}
                </div>
              </div>
              <div>
                <div className="meta-label">
                  <Calendar size={12} style={{ verticalAlign: -1 }} /> Date {item.type === 'lost' ? 'Lost' : 'Found'}
                </div>
                <div className="meta-value">{formatDate(item.dateOccurred)}</div>
              </div>
              <div>
                <div className="meta-label">
                  <Palette size={12} style={{ verticalAlign: -1 }} /> Color / Brand
                </div>
                <div className="meta-value">
                  {[item.color, item.brand].filter(Boolean).join(' · ') || 'Not specified'}
                </div>
              </div>
              <div>
                <div className="meta-label">
                  <User size={12} style={{ verticalAlign: -1 }} /> Reported By
                </div>
                <div className="meta-value">
                  {item.reporter?.name || 'Community Member'}
                  {item.reporter?.department && (
                    <div style={{ fontSize: '0.8rem', fontWeight: 400, color: 'var(--text-muted)' }}>
                      {item.reporter.department}
                    </div>
                  )}
                </div>
              </div>
              {(item.reporter?.email || item.reporter?.phone) && (
                <div>
                  <div className="meta-label">Contact</div>
                  <div className="meta-value" style={{ fontSize: '0.85rem' }}>
                    {item.reporter.email && <div>{item.reporter.email}</div>}
                    {item.reporter.phone && <div>{item.reporter.phone}</div>}
                  </div>
                </div>
              )}
            </div>

            {userClaim && (
              <div className={`alert ${userClaim.status === 'approved' ? 'alert-success' : userClaim.status === 'pending' ? 'alert-match' : 'alert-error'}`}>
                <ShieldCheck size={18} style={{ flexShrink: 0, marginTop: 2 }} />
                <div>
                  <strong>Your claim status: {userClaim.status}</strong>
                  {userClaim.adminNote && <div style={{ fontSize: '0.86rem' }}>Admin note: {userClaim.adminNote}</div>}
                </div>
              </div>
            )}

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.65rem' }}>
              {canClaim && (
                <button type="button" className="btn btn-primary" onClick={() => setClaimOpen(true)}>
                  <ShieldCheck size={17} /> {item.type === 'found' ? 'Claim This Item' : 'Report I Found This'}
                </button>
              )}

              {!user && item.status === 'open' && (
                <Link to="/login" state={{ from: `/items/${item._id}` }} className="btn btn-primary">
                  Sign in to Claim Ownership
                </Link>
              )}

              {canManage && item.status === 'open' && (
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={handleRecompute}
                  disabled={rescanning}
                >
                  <RefreshCw size={15} /> {rescanning ? 'Scanning...' : 'Re-scan Matches'}
                </button>
              )}

              {canManage && (
                <button type="button" className="btn btn-danger-outline" onClick={handleDelete}>
                  <Trash2 size={15} /> Delete Report
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Smart Match Suggestions Section */}
      <section style={{ marginTop: '2.75rem' }}>
        <div className="page-header" style={{ marginBottom: '1.1rem' }}>
          <div>
            <h2 className="page-title" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <Sparkles size={22} color="var(--match)" /> Smart Match Suggestions ({matches.length})
            </h2>
            <p className="page-subtitle">
              Ranked by category, location overlap, description keywords, color/brand, and date proximity.
            </p>
          </div>
        </div>

        {matches.length === 0 ? (
          <div className="card">
            <div className="card-body" style={{ color: 'var(--text-secondary)', fontSize: '0.93rem' }}>
              No strong matches detected yet. LostLink will automatically notify the reporter as soon as a matching{' '}
              {item.type === 'lost' ? 'found' : 'lost'} item is submitted.
            </div>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            {matches.map((match) => (
              <MatchCard
                key={match._id}
                match={match}
                canDismiss={canManage}
                onDismiss={handleDismissMatch}
              />
            ))}
          </div>
        )}
      </section>

      {/* Claim Ownership Modal */}
      {claimOpen && (
        <div className="modal-backdrop" onClick={() => setClaimOpen(false)}>
          <div className="modal-panel" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 style={{ margin: 0, fontSize: '1.15rem' }}>Submit Ownership Claim</h3>
              <button type="button" className="btn-icon" onClick={() => setClaimOpen(false)} aria-label="Close">
                <X size={18} />
              </button>
            </div>
            <form onSubmit={handleSubmitClaim}>
              <div className="modal-body">
                <p style={{ marginTop: 0, fontSize: '0.9rem', color: 'var(--text-secondary)' }}>
                  Your claim for <strong>{item.title}</strong> will be reviewed by an administrator
                  before handover. Provide details only the owner would know.
                </p>

                <div className="form-group">
                  <label className="form-label" htmlFor="ownershipProof">
                    Proof / Distinguishing Details *
                  </label>
                  <textarea
                    id="ownershipProof"
                    className="textarea"
                    required
                    minLength={10}
                    maxLength={1000}
                    placeholder="e.g., Last 4 digits of ID inside, unique scratch, wallpaper, keychain, serial number..."
                    value={ownershipProof}
                    onChange={(e) => setOwnershipProof(e.target.value)}
                  />
                </div>

                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label" htmlFor="contactInfo">
                    Preferred Contact for Handover *
                  </label>
                  <input
                    id="contactInfo"
                    className="input"
                    type="text"
                    required
                    placeholder="Email or phone number"
                    value={contactInfo}
                    onChange={(e) => setContactInfo(e.target.value)}
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setClaimOpen(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={claimSubmitting}>
                  {claimSubmitting ? 'Submitting...' : 'Submit for Admin Approval'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
