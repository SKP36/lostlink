export function StatusBadge({ value }) {
  if (!value) return null;
  const normalized = String(value).toLowerCase();
  return <span className={`badge badge-${normalized}`}>{normalized}</span>;
}
