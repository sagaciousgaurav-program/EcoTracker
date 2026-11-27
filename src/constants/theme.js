export const COLORS = {
  primary: '#166534',      // Forest Green
  primaryDark: '#14532D',
  primaryLight: '#DCFCE7',
  secondary: '#86EFAC',    // Light Green
  accent: '#10B981',       // Emerald
  background: '#F8FAF7',   // Off-white
  surface: '#FFFFFF',
  surfaceAlt: '#F0F7F2',
  text: '#132A1C',         // Dark Green / Charcoal
  textSecondary: '#4B6353',
  textMuted: '#7C9082',
  border: '#DCE8DF',
  danger: '#DC2626',
  dangerLight: '#FEE2E2',
  warning: '#D97706',
  warningLight: '#FEF3C7',
  info: '#0284C7',
  categories: {
    transport: '#0284C7',
    electricity: '#D97706',
    food: '#16A34A',
    lifestyle: '#7C3AED',
  },
};

export const SPACING = {
  xs: 4,
  sm: 8,
  md: 14,
  lg: 20,
  xl: 28,
};

export const RADIUS = {
  sm: 10,
  md: 16,
  lg: 22,
  pill: 999,
};

export const AVATAR_MAP = {
  leaf: { icon: 'leaf', bg: '#DCFCE7', color: '#166534', label: 'Leaf' },
  tree: { icon: 'tree', bg: '#D1FAE5', color: '#065F46', label: 'Tree' },
  sun: { icon: 'white-balance-sunny', bg: '#FEF3C7', color: '#B45309', label: 'Sun' },
  earth: { icon: 'earth', bg: '#DBEAFE', color: '#1D4ED8', label: 'Earth' },
  flower: { icon: 'flower', bg: '#FCE7F3', color: '#BE185D', label: 'Flower' },
  mountain: { icon: 'image-filter-hdr', bg: '#E0E7FF', color: '#3730A3', label: 'Peak' },
  wave: { icon: 'waves', bg: '#CFFAFE', color: '#0E7490', label: 'Wave' },
  bike: { icon: 'bike', bg: '#ECFCCB', color: '#3F6212', label: 'Bike' },
  recycle: { icon: 'recycle', bg: '#DCFCE7', color: '#15803D', label: 'Recycle' },
  bee: { icon: 'bee', bg: '#FEF9C3', color: '#A16207', label: 'Bee' },
};

export const CATEGORY_META = {
  transport: { label: 'Transportation', icon: 'bus', color: '#0284C7', bg: '#E0F2FE' },
  electricity: { label: 'Electricity', icon: 'lightning-bolt', color: '#D97706', bg: '#FEF3C7' },
  food: { label: 'Food & Diet', icon: 'food-apple', color: '#16A34A', bg: '#DCFCE7' },
  lifestyle: { label: 'Lifestyle', icon: 'bottle-soda-classic-outline', color: '#7C3AED', bg: '#EDE9FE' },
};
