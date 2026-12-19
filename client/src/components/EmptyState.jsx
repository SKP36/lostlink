export function EmptyState({ icon: Icon, title, description, action }) {
  return (
    <div className="empty-state">
      {Icon && (
        <div className="empty-icon">
          <Icon size={24} />
        </div>
      )}
      <h3 style={{ margin: '0 0 0.4rem', fontSize: '1.1rem' }}>{title}</h3>
      <p style={{ margin: '0 auto 1.25rem', maxWidth: 420, color: 'var(--text-secondary)', fontSize: '0.92rem' }}>
        {description}
      </p>
      {action}
    </div>
  );
}
