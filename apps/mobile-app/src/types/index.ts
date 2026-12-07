// Global TypeScript types and interfaces
export interface UserProfile {
  id: string;
  name: string;
  email: string;
  avatarUrl?: string;
}

export interface Category {
  id: string;
  name: string;
  icon?: string;
  itemCount?: number;
}

export interface ProductItem {
  id: string;
  title: string;
  price: number;
  imageUrl?: string;
  isWishlisted?: boolean;
}
