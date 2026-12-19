export const ITEM_CATEGORIES = [
  'Wallet & ID Cards',
  'Electronics',
  'Keys',
  'Bags & Backpacks',
  'Jewelry & Watches',
  'Books & Stationery',
  'Clothing & Accessories',
  'Water Bottles & Lunchboxes',
  'Documents',
  'Other',
];

export const SUGGESTED_LOCATIONS = [
  'Central Library',
  'Student Union / Cafeteria',
  'Engineering Block',
  'Science Lab Building',
  'Main Auditorium',
  'Sports Complex / Gym',
  'Parking Lot A',
  'Campus Shuttle Stop',
  'Administration Office',
  'Computer Lab',
];

export function formatDate(dateStr) {
  if (!dateStr) return '';
  return new Date(dateStr).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function timeAgo(dateStr) {
  if (!dateStr) return '';
  const diffSec = Math.floor((Date.now() - new Date(dateStr).getTime()) / 1000);
  if (diffSec < 60) return 'Just now';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDay = Math.floor(diffHr / 24);
  if (diffDay < 30) return `${diffDay}d ago`;
  return formatDate(dateStr);
}

export function getScoreLabel(score) {
  if (score >= 80) return { label: 'Strong Match', className: 'score-high' };
  if (score >= 55) return { label: 'Likely Match', className: 'score-medium' };
  return { label: 'Possible Match', className: 'score-low' };
}

export function getCategoryAccent(category) {
  const map = {
    'Wallet & ID Cards': { bg: '#FEF3C7', color: '#B45309' },
    Electronics: { bg: '#E0E7FF', color: '#4338CA' },
    Keys: { bg: '#DCFCE7', color: '#15803D' },
    'Bags & Backpacks': { bg: '#F3E8FF', color: '#7E22CE' },
    'Jewelry & Watches': { bg: '#FCE7F3', color: '#BE185D' },
    'Books & Stationery': { bg: '#E0F2FE', color: '#0369A1' },
    'Clothing & Accessories': { bg: '#FFE4E6', color: '#BE123C' },
    'Water Bottles & Lunchboxes': { bg: '#CCFBF1', color: '#0F766E' },
    Documents: { bg: '#F1F5F9', color: '#334155' },
    Other: { bg: '#F3F4F6', color: '#4B5563' },
  };
  return map[category] || map.Other;
}
