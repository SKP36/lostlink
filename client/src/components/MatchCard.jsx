import { Link } from 'react-router-dom';
import { ArrowLeftRight, Sparkles, MapPin, Calendar, X } from 'lucide-react';
import { StatusBadge } from './StatusBadge';
import { CategoryIcon } from './CategoryIcon';
import { formatDate, getCategoryAccent, getScoreLabel } from '../utils/constants';
import { resolveImageUrl } from '../utils/imageUrl';

function MatchMiniItem({ item }) {
  if (!item) return null;
  const imgUrl = resolveImageUrl(item.imageUrl);
  const accent = getCategoryAccent(item.category);

  return (
    <Link to={`/items/${item._id}`} className="match-item-box">
      <div className="match-thumb" style={{ background: accent.bg, color: accent.color }}>
        {imgUrl ? (
          <img src={imgUrl} alt={item.title} className="match-thumb" />
        ) : (
          <CategoryIcon category={item.category} size={24} />
        )}
      </div>
      <div style={{ minWidth: 0, flex: 1 }}>
        <div style={{ display: 'flex', gap: '0.35rem', alignItems: 'center', marginBottom: '0.25rem' }}>
          <StatusBadge value={item.type} />
          <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{item.category}</span>
        </div>
        <div style={{ fontWeight: 700, fontSize: '0.94rem', marginBottom: '0.2rem' }}>{item.title}</div>
        <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.25rem' }}>
            <MapPin size={12} /> {item.location}
          </span>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.25rem' }}>
            <Calendar size={12} /> {formatDate(item.dateOccurred)}
          </span>
        </div>
      </div>
    </Link>
  );
}

export function MatchCard({ match, onDismiss, canDismiss = false }) {
  const { score, breakdown = {}, reasons = [], status, lostItem, foundItem } = match;
  const scoreMeta = getScoreLabel(score);

  const metrics = [
    { label: 'Category', value: breakdown.category || 0, max: 30 },
    { label: 'Location', value: breakdown.location || 0, max: 25 },
    { label: 'Keywords', value: breakdown.description || 0, max: 30 },
    { label: 'Color/Brand', value: breakdown.attributes || 0, max: 10 },
    { label: 'Date', value: breakdown.date || 0, max: 5 },
  ];

  return (
    <div className="match-card">
      <div className="match-card-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', flexWrap: 'wrap' }}>
          <span className={`score-pill ${scoreMeta.className}`}>
            <Sparkles size={14} />
            {score}% · {scoreMeta.label}
          </span>
          <StatusBadge value={status} />
        </div>

        <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
          {foundItem && (
            <Link
              to={`/items/${foundItem._id}?matchedItemId=${lostItem?._id || ''}`}
              className="btn btn-sm btn-primary"
            >
              Inspect &amp; Claim
            </Link>
          )}
          {canDismiss && status === 'suggested' && onDismiss && (
            <button
              type="button"
              className="btn btn-sm btn-ghost"
              onClick={() => onDismiss(match._id)}
              title="Dismiss suggestion"
            >
              <X size={15} /> Dismiss
            </button>
          )}
        </div>
      </div>

      <div className="match-compare-grid">
        <MatchMiniItem item={lostItem} />
        <div style={{ display: 'grid', placeItems: 'center', color: 'var(--match)' }}>
          <ArrowLeftRight size={20} />
        </div>
        <MatchMiniItem item={foundItem} />
      </div>

      <div className="match-breakdown">
        {metrics.map((m) => (
          <div key={m.label}>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.75rem', fontWeight: 600 }}>
              <span style={{ color: 'var(--text-secondary)' }}>{m.label}</span>
              <span>
                {m.value}/{m.max}
              </span>
            </div>
            <div className="breakdown-bar-track">
              <div
                className="breakdown-bar-fill"
                style={{ width: `${Math.min(100, (m.value / m.max) * 100)}%` }}
              />
            </div>
          </div>
        ))}
      </div>

      {reasons.length > 0 && (
        <div className="reasons-list">
          {reasons.map((reason, idx) => (
            <span key={idx} className="reason-chip">
              {reason}
            </span>
          ))}
        </div>
      )}
    </div>
  );
}
