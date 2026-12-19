import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Sparkles, PlusCircle } from 'lucide-react';
import api from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../components/ToastProvider';
import { MatchCard } from '../components/MatchCard';
import { EmptyState } from '../components/EmptyState';

export function MatchesPage() {
  const { user, isAdmin } = useAuth();
  const toast = useToast();
  const [matches, setMatches] = useState([]);
  const [status, setStatus] = useState('all');
  const [scope, setScope] = useState('all');
  const [loading, setLoading] = useState(true);

  const loadMatches = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (status !== 'all') params.set('status', status);
      if (scope === 'mine' && user) params.set('scope', 'mine');
      const res = await api.get(`/matches?${params.toString()}`);
      setMatches(res.data.data.matches || []);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  }, [status, scope, user, toast]);

  useEffect(() => {
    loadMatches();
  }, [loadMatches]);

  const handleDismiss = async (matchId) => {
    try {
      await api.patch(`/matches/${matchId}/status`, { status: 'dismissed' });
      toast.info('Match dismissed.');
      loadMatches();
    } catch (err) {
      toast.error(err.message);
    }
  };

  return (
    <div className="container page-section">
      <div className="page-header">
        <div>
          <h1 className="page-title" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <Sparkles size={26} color="var(--match)" /> Smart Match Suggestions
          </h1>
          <p className="page-subtitle">
            Automatically paired lost and found reports scored by category, location, keywords, color/brand, and date.
          </p>
        </div>
        <Link to="/report" className="btn btn-primary">
          <PlusCircle size={16} /> Report Item
        </Link>
      </div>

      <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.75rem', marginBottom: '1.25rem' }}>
        <div className="type-tabs" style={{ marginBottom: 0 }}>
          {[
            { key: 'all', label: 'All Statuses' },
            { key: 'suggested', label: 'Suggested' },
            { key: 'confirmed', label: 'Confirmed' },
            { key: 'dismissed', label: 'Dismissed' },
          ].map((tab) => (
            <button
              key={tab.key}
              type="button"
              className={`type-tab ${status === tab.key ? 'active' : ''}`}
              onClick={() => setStatus(tab.key)}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {user && (
          <div className="type-tabs" style={{ marginBottom: 0 }}>
            <button
              type="button"
              className={`type-tab ${scope === 'all' ? 'active' : ''}`}
              onClick={() => setScope('all')}
            >
              All Matches
            </button>
            <button
              type="button"
              className={`type-tab ${scope === 'mine' ? 'active' : ''}`}
              onClick={() => setScope('mine')}
            >
              My Reports Only
            </button>
          </div>
        )}
      </div>

      {loading ? (
        <div className="spinner" />
      ) : matches.length === 0 ? (
        <EmptyState
          icon={Sparkles}
          title="No smart matches in this view"
          description="When lost and found reports share similar categories, locations, or descriptions, they will appear here automatically."
          action={
            <Link to="/report" className="btn btn-primary">
              Submit a Report
            </Link>
          }
        />
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          {matches.map((match) => {
            const involved =
              user &&
              (String(match.lostItem?.reporter?._id || match.lostItem?.reporter) === String(user._id) ||
                String(match.foundItem?.reporter?._id || match.foundItem?.reporter) === String(user._id));
            return (
              <MatchCard
                key={match._id}
                match={match}
                canDismiss={Boolean(involved || isAdmin)}
                onDismiss={handleDismiss}
              />
            );
          })}
        </div>
      )}
    </div>
  );
}
