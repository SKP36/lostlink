import { Link } from 'react-router-dom';
import { MapPin, Calendar, Sparkles } from 'lucide-react';
import { StatusBadge } from './StatusBadge';
import { CategoryIcon } from './CategoryIcon';
import { formatDate, getCategoryAccent } from '../utils/constants';
import { resolveImageUrl } from '../utils/imageUrl';

export function ItemCard({ item }) {
  const imgUrl = resolveImageUrl(item.imageUrl);
  const accent = getCategoryAccent(item.category);

  return (
    <Link to={`/items/${item._id}`} className="item-card">
      <div className="item-media" style={{ background: accent.bg }}>
        {imgUrl ? (
          <img src={imgUrl} alt={item.title} loading="lazy" />
        ) : (
          <div className="item-media-placeholder" style={{ color: accent.color }}>
            <CategoryIcon category={item.category} size={36} />
            <span>No photo attached</span>
          </div>
        )}

        <div className="item-badges-overlay">
          <div style={{ display: 'flex', gap: '0.35rem' }}>
            <StatusBadge value={item.type} />
            {item.status !== 'open' && <StatusBadge value={item.status} />}
          </div>
          {item.matchCount > 0 && item.status === 'open' && (
            <span className="badge badge-match" title={`Top match score: ${item.topMatchScore}%`}>
              <Sparkles size={11} />
              {item.matchCount} Match{item.matchCount > 1 ? 'es' : ''}
            </span>
          )}
        </div>
      </div>

      <div className="item-body">
        <div className="item-category">{item.category}</div>
        <h3 className="item-title">{item.title}</h3>
        <p className="item-desc">{item.description}</p>

        <div className="item-meta">
          <div className="item-meta-row">
            <MapPin size={14} />
            <span>{item.location}</span>
          </div>
          <div className="item-meta-row">
            <Calendar size={14} />
            <span>
              {item.type === 'lost' ? 'Lost' : 'Found'} {formatDate(item.dateOccurred)}
            </span>
          </div>
        </div>
      </div>
    </Link>
  );
}
