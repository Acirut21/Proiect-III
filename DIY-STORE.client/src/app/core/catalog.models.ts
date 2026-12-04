export interface PublicSubcategory {
  id: number;
  name: string;
  slug: string;
  imagePath: string | null;
}

export interface PublicCategory {
  id: number;
  name: string;
  slug: string;
  imagePath: string | null;
  subcategories: PublicSubcategory[];
}

export interface ProductCard {
  id: number;
  name: string;
  slug: string;
  price: number;
  previousPrice: number | null;
  isOnSale: boolean;
  stock: number;
  images: string[];
}

export interface ProductPage {
  items: ProductCard[];
  totalCount: number;
  page: number;
  perPage: number;
  totalPages: number;
  title: string;
}

export interface NamedSlug {
  name: string;
  slug: string;
}

export interface Review {
  id: number;
  userName: string;
  rating: number;
  title: string;
  comment: string;
  createdAt: string;
}

export interface ReviewContent {
  rating: number;
  title: string;
  comment: string;
}

export interface ReviewRequest extends ReviewContent {
  productId: number;
}

export interface ShopStock {
  shopId: number;
  city: string;
  address: string;
  phone: string;
  inStock: boolean;
}

export interface ProductDetailPage {
  id: number;
  name: string;
  slug: string;
  description: string;
  price: number;
  previousPrice: number | null;
  isOnSale: boolean;
  stock: number;
  manufacturerName: string;
  manufacturerLogoPath: string | null;
  model: string;
  category: NamedSlug;
  subcategory: NamedSlug;
  deliveryMethods: ('Courier' | 'StorePickup')[];
  images: string[];
  specifications: { name: string; value: string }[];
  similar: ProductCard[];
  reviews: Review[];
  shops: ShopStock[];
}

export interface HomeData {
  categories: PublicCategory[];
  featuredProducts: ProductCard[];
}

/** Parametrii din adresa paginii de produse (si ai apelului catre API). */
export interface ProductQuery {
  cat?: string;
  sub?: string;
  minPrice?: string;
  maxPrice?: string;
  onSale?: string;
  perPage?: string;
  page?: string;
  q?: string;
  /** Filtrul avansat, serializat (vezi product-filter.ts). */
  filter?: string;
  /** Filtre de magazin: producatori, doar pe stoc, nota minima, livrare, specificatii ("Nume|Valoare"), ordonare. */
  brand?: string | string[];
  inStock?: string;
  minRating?: string;
  delivery?: string | string[];
  spec?: string | string[];
  sort?: string;
}

export interface FacetValue {
  value: string;
  count: number;
}

export interface Facets {
  brands: FacetValue[];
  minPrice: number | null;
  maxPrice: number | null;
  inStock: number;
  onSale: number;
  delivery: FacetValue[];
  ratings: { minRating: number; count: number }[];
  specs: { name: string; values: FacetValue[] }[];
}

export interface FilterOptions {
  suppliers: string[];
  models: string[];
}
