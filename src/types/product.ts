export interface Product {
  id: string;
  name: string;
  slug: string;
  sku: string;
  category: string;
  brand: string;
  shortDescription: string;
  specifications: string;
  price: number;
  comparePrice: number | null;
  warranty: string;
  imageUrl: string;
  stockQty: number;
  inStock: boolean;
  isFeatured: boolean;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export type ProductInput = Omit<Product, 'id' | 'createdAt' | 'updatedAt'>;

export interface StoreFilters {
  categories: string[];
  brands: string[];
}

export interface CartItem {
  productId: string;
  slug: string;
  name: string;
  sku: string;
  brand: string;
  price: number;
  imageUrl: string;
  warranty: string;
  quantity: number;
}

export interface PublicBranding {
  name: string;
  logo: string | null;
  address: string;
  phone: string;
  secondaryPhone?: string;
  whatsappNumber?: string;
  email: string;
  businessHours?: string;
  googleMapsEmbedUrl?: string;
}
