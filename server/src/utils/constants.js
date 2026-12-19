const ITEM_CATEGORIES = [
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

const RELATED_CATEGORIES = {
  'Wallet & ID Cards': ['Documents', 'Bags & Backpacks'],
  Documents: ['Wallet & ID Cards', 'Books & Stationery'],
  Electronics: ['Bags & Backpacks', 'Other'],
  'Bags & Backpacks': ['Wallet & ID Cards', 'Clothing & Accessories'],
  'Jewelry & Watches': ['Clothing & Accessories', 'Electronics'],
  'Clothing & Accessories': ['Bags & Backpacks', 'Jewelry & Watches'],
  'Books & Stationery': ['Documents', 'Bags & Backpacks'],
};

const ITEM_TYPES = ['lost', 'found'];
const ITEM_STATUSES = ['open', 'claimed', 'resolved', 'archived'];
const CLAIM_STATUSES = ['pending', 'approved', 'rejected'];
const MATCH_STATUSES = ['suggested', 'dismissed', 'confirmed'];

const SUGGESTED_LOCATIONS = [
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

module.exports = {
  ITEM_CATEGORIES,
  RELATED_CATEGORIES,
  ITEM_TYPES,
  ITEM_STATUSES,
  CLAIM_STATUSES,
  MATCH_STATUSES,
  SUGGESTED_LOCATIONS,
};
