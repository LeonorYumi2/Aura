import type {
  CatalogFilter,
  CategoryRepository,
  Fragrance,
  ProductRepository,
} from '../domain/fragrance';

const normalizeSearch = (value: string) =>
  value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();

export function searchFragrances(products: Fragrance[], search = ''): Fragrance[] {
  const normalized = normalizeSearch(search);
  if (!normalized) return products;

  const terms = normalized.split(/\s+/);
  return products.filter(({ name, brand }) => {
    const searchable = normalizeSearch(`${name} ${brand}`);
    return terms.every((term) => searchable.includes(term));
  });
}

export function createCatalogUseCases(products: ProductRepository, categories: CategoryRepository) {
  return {
    async listCatalog({ search, gender, family }: CatalogFilter = {}, signal?: AbortSignal) {
      const catalog = await products.list({ gender, family }, signal);
      return searchFragrances(catalog, search);
    },

    listCategories: (signal?: AbortSignal) => categories.listCategories(signal),

    listFeaturedProducts: (signal?: AbortSignal) => products.list({ featured: true }, signal),

    getProductDetail(id: string, signal?: AbortSignal) {
      const productId = id.trim();
      return productId ? products.getById(productId, signal) : Promise.resolve(null);
    },
  };
}
