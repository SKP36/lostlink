import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  Link2,
  PlusCircle,
  Sparkles,
  Search,
  LayoutDashboard,
  ShieldCheck,
  LogOut,
  Menu,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { NotificationBell } from './NotificationBell';

export function Navbar() {
  const { user, isAdmin, logout } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    setMenuOpen(false);
    navigate('/');
  };

  return (
    <header className="navbar">
      <div className="container navbar-inner">
        <Link to="/" className="brand" onClick={() => setMenuOpen(false)}>
          <span className="brand-mark">
            <Link2 size={19} strokeWidth={2.4} />
          </span>
          <span>LostLink</span>
        </Link>

        <nav className="nav-links" aria-label="Primary navigation">
          <NavLink to="/browse" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
            <Search size={16} /> Browse
          </NavLink>
          <NavLink to="/matches" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
            <Sparkles size={16} /> Smart Matches
          </NavLink>
          {user && (
            <NavLink to="/dashboard" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
              <LayoutDashboard size={16} /> My Activity
            </NavLink>
          )}
          {isAdmin && (
            <NavLink to="/admin" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
              <ShieldCheck size={16} /> Admin
            </NavLink>
          )}
        </nav>

        <div className="nav-actions">
          <Link to="/report" className="btn btn-primary btn-sm">
            <PlusCircle size={16} /> Report Item
          </Link>

          {user ? (
            <>
              <NotificationBell />
              <span className="user-chip" title={user.email}>
                {user.name.split(' ')[0]}
                {isAdmin && <span className="badge badge-admin">Admin</span>}
              </span>
              <button type="button" className="btn-icon" onClick={handleLogout} title="Sign out" aria-label="Sign out">
                <LogOut size={18} />
              </button>
            </>
          ) : (
            <>
              <Link to="/login" className="btn btn-ghost btn-sm">
                Sign in
              </Link>
              <Link to="/register" className="btn btn-secondary btn-sm">
                Register
              </Link>
            </>
          )}
        </div>

        <button
          type="button"
          className="mobile-menu-btn"
          aria-label="Toggle navigation menu"
          onClick={() => setMenuOpen((o) => !o)}
        >
          {menuOpen ? <X size={20} /> : <Menu size={20} />}
        </button>
      </div>

      {menuOpen && (
        <div className="mobile-drawer">
          <NavLink to="/browse" className="nav-link" onClick={() => setMenuOpen(false)}>
            <Search size={16} /> Browse Items
          </NavLink>
          <NavLink to="/matches" className="nav-link" onClick={() => setMenuOpen(false)}>
            <Sparkles size={16} /> Smart Matches
          </NavLink>
          <NavLink to="/report" className="nav-link" onClick={() => setMenuOpen(false)}>
            <PlusCircle size={16} /> Report Lost / Found
          </NavLink>
          {user && (
            <NavLink to="/dashboard" className="nav-link" onClick={() => setMenuOpen(false)}>
              <LayoutDashboard size={16} /> My Activity
            </NavLink>
          )}
          {isAdmin && (
            <NavLink to="/admin" className="nav-link" onClick={() => setMenuOpen(false)}>
              <ShieldCheck size={16} /> Admin Panel
            </NavLink>
          )}
          <div style={{ borderTop: '1px solid var(--border)', margin: '0.4rem 0' }} />
          {user ? (
            <button type="button" className="btn btn-secondary btn-sm" onClick={handleLogout}>
              <LogOut size={15} /> Sign out ({user.name})
            </button>
          ) : (
            <div style={{ display: 'flex', gap: '0.5rem' }}>
              <Link to="/login" className="btn btn-secondary btn-sm" style={{ flex: 1 }} onClick={() => setMenuOpen(false)}>
                Sign in
              </Link>
              <Link to="/register" className="btn btn-primary btn-sm" style={{ flex: 1 }} onClick={() => setMenuOpen(false)}>
                Register
              </Link>
            </div>
          )}
        </div>
      )}
    </header>
  );
}
