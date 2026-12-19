import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Bell, CheckCheck, Sparkles, ShieldCheck, Info } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { timeAgo } from '../utils/constants';

export function NotificationBell() {
  const { notifications, unreadCount, markNotificationRead, markAllNotificationsRead } = useAuth();
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  const navigate = useNavigate();

  useEffect(() => {
    function handleOutside(e) {
      if (ref.current && !ref.current.contains(e.target)) {
        setOpen(false);
      }
    }
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const handleClick = async (notif) => {
    if (!notif.read) {
      await markNotificationRead(notif._id);
    }
    setOpen(false);
    if (notif.type === 'match' && notif.relatedItem?._id) {
      navigate(`/items/${notif.relatedItem._id}`);
    } else if (notif.type === 'claim_submitted') {
      navigate('/admin');
    } else if (notif.relatedItem?._id) {
      navigate(`/items/${notif.relatedItem._id}`);
    } else {
      navigate('/dashboard');
    }
  };

  const renderIcon = (type) => {
    if (type === 'match') return <Sparkles size={14} color="var(--match)" />;
    if (type === 'claim_approved' || type === 'claim_submitted') {
      return <ShieldCheck size={14} color="var(--primary)" />;
    }
    return <Info size={14} color="var(--text-muted)" />;
  };

  return (
    <div className="notif-wrapper" ref={ref}>
      <button
        type="button"
        className="btn-icon"
        aria-label="Notifications"
        onClick={() => setOpen((v) => !v)}
      >
        <Bell size={19} />
        {unreadCount > 0 && <span className="notif-badge">{unreadCount > 9 ? '9+' : unreadCount}</span>}
      </button>

      {open && (
        <div className="notif-dropdown">
          <div className="notif-header">
            <span>Notifications {unreadCount > 0 ? `(${unreadCount})` : ''}</span>
            {unreadCount > 0 && (
              <button
                type="button"
                className="btn btn-sm btn-ghost"
                onClick={markAllNotificationsRead}
              >
                <CheckCheck size={14} /> Mark all read
              </button>
            )}
          </div>

          <div className="notif-list">
            {notifications.length === 0 ? (
              <div style={{ padding: '2rem 1rem', textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.88rem' }}>
                No notifications yet. We&apos;ll alert you when a Smart Match or claim update occurs.
              </div>
            ) : (
              notifications.map((n) => (
                <div
                  key={n._id}
                  className={`notif-item ${n.read ? '' : 'unread'}`}
                  onClick={() => handleClick(n)}
                >
                  <div className="notif-title">
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}>
                      {renderIcon(n.type)}
                      {n.title}
                    </span>
                    {!n.read && (
                      <span
                        style={{
                          width: 8,
                          height: 8,
                          borderRadius: '50%',
                          background: 'var(--primary)',
                          flexShrink: 0,
                        }}
                      />
                    )}
                  </div>
                  <div className="notif-msg">{n.message}</div>
                  <div className="notif-time">{timeAgo(n.createdAt)}</div>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
