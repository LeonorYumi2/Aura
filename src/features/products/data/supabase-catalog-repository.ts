import { getSupabaseClient } from '@/infrastructure/supabase';

import type { CategoryRepository, ProductFilter, ProductRepository } from '../domain/fragrance';
import { mapCategory, mapProduct, type CategoryRow, type ProductRow } from './catalog-mappers';

const PRODUCT_COLUMNS = [
  'id', 'seller_id', 'category_id', 'name', 'brand', 'gender', 'price', 'volume_ml',
  'concentration', 'description', 'top_notes', 'heart_notes', 'base_notes', 'intensity',
  'occasion', 'image_key', 'is_featured', 'is_active', 'created_at', 'categories!inner(slug)',
].join(',');

export class SupabaseCatalogRepository implements ProductRepository, CategoryRepository {
  async list(filter: ProductFilter = {}, signal?: AbortSignal) {
    const query = this.productQuery().eq('is_active', true);
    if (filter.gender) query.eq('gender', filter.gender);
    if (filter.family) query.eq('categories.slug', filter.family);
    if (filter.featured !== undefined) query.eq('is_featured', filter.featured);

    return this.readProducts(query, signal);
  }

  async getById(id: string, signal?: AbortSignal) {
    const query = this.productQuery().eq('is_active', true).eq('id', id);
    if (signal) query.abortSignal(signal);

    const { data, error } = await query.maybeSingle().overrideTypes<ProductRow, { merge: false }>();
    if (error) throw new Error('No se pudo cargar la fragancia.');
    return data ? mapProduct(data) : null;
  }

  listBySeller(sellerId: string, signal?: AbortSignal) {
    return this.readProducts(this.productQuery().eq('seller_id', sellerId), signal);
  }

  async listCategories(signal?: AbortSignal) {
    const query = getSupabaseClient()
      .schema('public')
      .from('categories')
      .select('id,name,slug,description,created_at')
      .order('name')
      .order('id');
    if (signal) query.abortSignal(signal);

    const { data, error } = await query.overrideTypes<CategoryRow[], { merge: false }>();
    if (error) throw new Error('No se pudieron cargar las familias olfativas.');
    return data.map(mapCategory);
  }

  private productQuery() {
    return getSupabaseClient().schema('public').from('products').select(PRODUCT_COLUMNS);
  }

  private async readProducts(query: ReturnType<SupabaseCatalogRepository['productQuery']>, signal?: AbortSignal) {
    if (signal) query.abortSignal(signal);

    const { data, error } = await query.order('name').order('id').overrideTypes<ProductRow[], { merge: false }>();
    if (error) throw new Error('No se pudo cargar el catálogo.');
    return data.map(mapProduct);
  }
}
