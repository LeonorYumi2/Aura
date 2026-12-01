import type {
  Category,
  Fragrance,
  FragranceIntensity,
  OlfactoryFamily,
} from '../domain/fragrance';

export type CategoryRow = {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  created_at: string;
};

export type ProductRow = {
  id: string;
  seller_id: string;
  category_id: string;
  name: string;
  brand: string;
  gender: string;
  price: number;
  volume_ml: number;
  concentration: string;
  description: string;
  top_notes: string[] | null;
  heart_notes: string[] | null;
  base_notes: string[] | null;
  intensity: number;
  occasion: string | null;
  image_key: string | null;
  is_featured: boolean;
  is_active: boolean;
  created_at: string;
  categories: Pick<CategoryRow, 'slug'>;
};

function mapFamily(slug: string): OlfactoryFamily {
  if (slug === 'floral' || slug === 'citrus' || slug === 'woody' || slug === 'amber') return slug;
  throw new Error('Familia olfativa no válida.');
}

function mapIntensity(intensity: number): FragranceIntensity {
  if (intensity === 1 || intensity === 2 || intensity === 3 || intensity === 4 || intensity === 5) {
    return intensity;
  }
  throw new Error('Intensidad de fragancia no válida.');
}

export function mapCategory(row: CategoryRow): Category {
  return {
    id: row.id,
    name: row.name,
    slug: mapFamily(row.slug),
    description: row.description,
    createdAt: row.created_at,
  };
}

export function mapProduct(row: ProductRow): Fragrance {
  if (row.gender !== 'women' && row.gender !== 'men') throw new Error('Género de fragancia no válido.');

  return {
    id: row.id,
    sellerId: row.seller_id,
    categoryId: row.category_id,
    name: row.name,
    brand: row.brand,
    gender: row.gender,
    family: mapFamily(row.categories.slug),
    price: row.price,
    volumeMl: row.volume_ml,
    concentration: row.concentration,
    description: row.description,
    topNotes: row.top_notes ?? [],
    heartNotes: row.heart_notes ?? [],
    baseNotes: row.base_notes ?? [],
    intensity: mapIntensity(row.intensity),
    occasion: row.occasion,
    imageKey: row.image_key,
    isFeatured: row.is_featured,
    isActive: row.is_active,
    createdAt: row.created_at,
  };
}
