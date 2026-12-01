/** Catalog entities and contracts independent of the persistence provider. */
export type OlfactoryFamily = 'floral' | 'citrus' | 'woody' | 'amber';
export type FragranceGender = 'women' | 'men';
export type FragranceIntensity = 1 | 2 | 3 | 4 | 5;

export type Category = {
  id: string;
  name: string;
  slug: OlfactoryFamily;
  description: string | null;
  createdAt: string;
};

export type Fragrance = {
  id: string;
  sellerId: string;
  categoryId: string;
  name: string;
  brand: string;
  gender: FragranceGender;
  family: OlfactoryFamily;
  price: number;
  volumeMl: number;
  concentration: string;
  description: string;
  topNotes: string[];
  heartNotes: string[];
  baseNotes: string[];
  intensity: FragranceIntensity;
  occasion: string | null;
  imageKey: string | null;
  isFeatured: boolean;
  isActive: boolean;
  createdAt: string;
};

export type CatalogFilter = {
  search?: string;
  gender?: FragranceGender;
  family?: OlfactoryFamily;
};

export type ProductFilter = Omit<CatalogFilter, 'search'> & { featured?: boolean };

export interface ProductRepository {
  list(filter?: ProductFilter, signal?: AbortSignal): Promise<Fragrance[]>;
  getById(id: string, signal?: AbortSignal): Promise<Fragrance | null>;
  listBySeller(sellerId: string, signal?: AbortSignal): Promise<Fragrance[]>;
}

export interface CategoryRepository {
  listCategories(signal?: AbortSignal): Promise<Category[]>;
}
