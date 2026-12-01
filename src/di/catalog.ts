import { createCatalogUseCases } from '@/features/products/application/catalog-use-cases';
import { SupabaseCatalogRepository } from '@/features/products/data/supabase-catalog-repository';

const repository = new SupabaseCatalogRepository();

export const catalogUseCases = createCatalogUseCases(repository, repository);
