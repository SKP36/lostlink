import { Link } from 'react-router-dom';
import { Link2 } from 'lucide-react';

export function Footer() {
  return (
    <footer className="footer">
      <div className="container footer-inner">
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--text)', fontWeight: 700 }}>
          <Link2 size={17} color="var(--primary)" />
          <span>LostLink</span>
          <span style={{ color: 'var(--text-muted)', fontWeight: 400 }}>
            — Smart Lost &amp; Found Platform (MERN Stack)
          </span>
        </div>
        <div style={{ display: 'flex', gap: '1.25rem' }}>
          <Link to="/browse">Browse</Link>
          <Link to="/matches">Smart Matches</Link>
          <Link to="/report">Report Item</Link>
        </div>
      </div>
    </footer>
  );
}
