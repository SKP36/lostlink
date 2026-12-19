import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Sparkles,
  Search,
  ArrowRight,
  MapPin,
  PackageCheck,
  AlertCircle,
  CheckCircle2,
  ArrowLeftRight,
} from 'lucide-react';
import api from '../api/client';
import { ItemCard } from '../components/ItemCard';
import { StatusBadge } from '../components/StatusBadge';

export function HomePage() {
  const [stats, setStats] = useState({
    lostOpen: 0,
    foundOpen: 0,
    totalMatches: 0,
    resolvedItems: 0,
  });
  const [recentItems, setRecentItems] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const [statsRes, itemsRes] = await Promise.all([
          api.get('/items/stats'),
          api.get('/items?limit=6&sort=newest'),
        ]);
        if (!active) return;
        setStats(statsRes.data.data);
        setRecentItems(itemsRes.data.data.items);
      } catch {
        // Leave default empty stats
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, []);

  return (
    <div>
      <section className="hero">
        <div className="container hero-grid">
          <div>
            <div className="hero-eyebrow">
              <Sparkles size={14} /> Powered by Smart Match Suggestions
            </div>
            <h1 className="hero-title">
              Reuniting lost belongings with their owners, <span>faster.</span>
            </h1>
            <p className="hero-subtitle">
              Report lost or found items on campus or in your workplace, upload photos, and let
              LostLink automatically match similar reports by category, location, description, and
              date — notifying both people immediately.
            </p>
            <div className="hero-actions">
              <Link to="/report?type=lost" className="btn btn-lost btn-lg">
                <AlertCircle size={18} /> I Lost Something
              </Link>
              <Link to="/report?type=found" className="btn btn-primary btn-lg">
                <PackageCheck size={18} /> I Found Something
              </Link>
              <Link to="/browse" className="btn btn-secondary btn-lg">
                <Search size={18} /> Browse Reports
              </Link>
            </div>
          </div>

          <div className="hero-visual-card" aria-label="Smart match preview example">
            <div className="match-preview-header">
              <span style={{ fontWeight: 700, fontSize: '0.92rem' }}>Live Smart Match Example</span>
              <span className="score-pill score-high">
                <Sparkles size={13} /> 92% Match
              </span>
            </div>
            <div className="match-pair-mini">
              <div className="mini-report">
                <StatusBadge value="lost" />
                <div className="mini-report-title">Black Leather Wallet</div>
                <div className="mini-report-meta">
                  <MapPin size={12} /> Central Library · Wallet &amp; ID Cards
                </div>
              </div>
              <div className="match-connector">
                <ArrowLeftRight size={15} />
                Same category · Exact location · Shared keywords
              </div>
              <div className="mini-report">
                <StatusBadge value="found" />
                <div className="mini-report-title">Found Black Wallet near Library</div>
                <div className="mini-report-meta">
                  <MapPin size={12} /> Central Library · Wallet &amp; ID Cards
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <div className="container">
        <div className="stats-grid">
          <div className="stat-card">
            <div className="stat-icon" style={{ background: 'var(--lost-soft)', color: 'var(--lost-text)' }}>
              <AlertCircle size={22} />
            </div>
            <div>
              <div className="stat-value">{stats.lostOpen}</div>
              <div className="stat-label">Active Lost Reports</div>
            </div>
          </div>

          <div className="stat-card">
            <div className="stat-icon" style={{ background: 'var(--found-soft)', color: 'var(--found-text)' }}>
              <PackageCheck size={22} />
            </div>
            <div>
              <div className="stat-value">{stats.foundOpen}</div>
              <div className="stat-label">Active Found Reports</div>
            </div>
          </div>

          <div className="stat-card">
            <div className="stat-icon" style={{ background: 'var(--match-soft)', color: 'var(--match)' }}>
              <Sparkles size={22} />
            </div>
            <div>
              <div className="stat-value">{stats.totalMatches}</div>
              <div className="stat-label">Smart Matches Detected</div>
            </div>
          </div>

          <div className="stat-card">
            <div className="stat-icon" style={{ background: 'var(--primary-soft)', color: 'var(--primary-text)' }}>
              <CheckCircle2 size={22} />
            </div>
            <div>
              <div className="stat-value">{stats.resolvedItems}</div>
              <div className="stat-label">Items Reunited</div>
            </div>
          </div>
        </div>
      </div>

      <section className="page-section container">
        <div className="page-header">
          <div>
            <h2 className="page-title">Recent Reports</h2>
            <p className="page-subtitle">Latest lost and found items reported by the community</p>
          </div>
          <Link to="/browse" className="btn btn-secondary">
            View all reports <ArrowRight size={16} />
          </Link>
        </div>

        {loading ? (
          <div className="spinner" />
        ) : recentItems.length === 0 ? (
          <div className="empty-state">
            <p style={{ color: 'var(--text-secondary)', marginBottom: '1rem' }}>
              No reports yet. Be the first to post a lost or found item!
            </p>
            <Link to="/report" className="btn btn-primary">
              Report an Item
            </Link>
          </div>
        ) : (
          <div className="items-grid">
            {recentItems.map((item) => (
              <ItemCard key={item._id} item={item} />
            ))}
          </div>
        )}
      </section>

      <section className="container" style={{ paddingBottom: '2rem' }}>
        <div style={{ marginBottom: '1.5rem' }}>
          <h2 className="page-title">How Smart Match Works</h2>
          <p className="page-subtitle">Three simple steps from losing an item to safe handover</p>
        </div>

        <div className="steps-grid">
          <div className="step-card">
            <div className="step-number">1</div>
            <h3 style={{ margin: '0 0 0.4rem', fontSize: '1.08rem' }}>Report with Details &amp; Photo</h3>
            <p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: '0.92rem' }}>
              Submit a lost or found report with category, location, date, color, brand, and an
              optional photo so others can recognize it quickly.
            </p>
          </div>

          <div className="step-card">
            <div className="step-number">2</div>
            <h3 style={{ margin: '0 0 0.4rem', fontSize: '1.08rem' }}>Automatic Matching &amp; Alerts</h3>
            <p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: '0.92rem' }}>
              Our scoring engine compares category, location overlap, description keywords, color,
              brand, and date proximity — notifying both reporters right away.
            </p>
          </div>

          <div className="step-card">
            <div className="step-number">3</div>
            <h3 style={{ margin: '0 0 0.4rem', fontSize: '1.08rem' }}>Verified Admin Handover</h3>
            <p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: '0.92rem' }}>
              Owners submit distinguishing proof in a claim request. An administrator reviews and
              approves the claim before resolving both linked reports.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
