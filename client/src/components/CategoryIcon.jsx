import {
  Wallet,
  Smartphone,
  KeyRound,
  Briefcase,
  Watch,
  BookOpen,
  Shirt,
  CupSoda,
  FileText,
  Package,
} from 'lucide-react';

export function CategoryIcon({ category, size = 28 }) {
  const icons = {
    'Wallet & ID Cards': Wallet,
    Electronics: Smartphone,
    Keys: KeyRound,
    'Bags & Backpacks': Briefcase,
    'Jewelry & Watches': Watch,
    'Books & Stationery': BookOpen,
    'Clothing & Accessories': Shirt,
    'Water Bottles & Lunchboxes': CupSoda,
    Documents: FileText,
    Other: Package,
  };
  const Icon = icons[category] || Package;
  return <Icon size={size} strokeWidth={1.75} />;
}
