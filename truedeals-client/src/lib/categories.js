import {
  Heart,
  BookOpen,
  Car,
  Droplet,
  Dumbbell,
  Lamp,
  Laptop,
  Puzzle,
  Shirt,
  Smartphone,
  Sofa,
  Sparkles,
  Tv,
} from 'lucide-react';

// Categories a product can belong to. Keep in sync with CATEGORIES in the server's utils/constants.js.
export const PRODUCT_CATEGORIES = [
  'Fashion',
  'Mobiles',
  'Electronics',
  'Beauty',
  'Home',
  'Appliances',
  'Toys',
  'Health & Wellness',
  'Auto accessories',
  'Sports',
  'Furniture',
  'Books',
  'General',
];

// Icon bar on the shop page. "For You" shows every product.
export const ALL_CATEGORY = 'For You';

export const CATEGORY_NAV = [
  { label: ALL_CATEGORY, icon: Sparkles },
  { label: 'Fashion', icon: Shirt },
  { label: 'Mobiles', icon: Smartphone },
  { label: 'Electronics', icon: Laptop },
  { label: 'Beauty', icon: Droplet },
  { label: 'Home', icon: Lamp },
  { label: 'Appliances', icon: Tv },
  { label: 'Toys', icon: Puzzle },
  { label: 'Health & Wellness', icon: Heart },
  { label: 'Auto accessories', icon: Car },
  { label: 'Sports', icon: Dumbbell },
  { label: 'Furniture', icon: Sofa },
  { label: 'Books', icon: BookOpen },
];
