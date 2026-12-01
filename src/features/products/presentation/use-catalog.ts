import { useCallback, useEffect, useState } from 'react';

import { catalogUseCases } from '@/di/catalog';

import { searchFragrances } from '../application/catalog-use-cases';
import type { CatalogFilter, Category, Fragrance } from '../domain/fragrance';

type QueryState<T> =
  | { status: 'loading'; data: null; error: null }
  | { status: 'success' | 'empty'; data: T; error: null }
  | { status: 'error'; data: null; error: string };

export type CatalogQueryResult<T> = QueryState<T> & { retry: () => void };

type QueryResponse<T> = {
  load: (signal: AbortSignal) => Promise<T>;
  attempt: number;
  result: QueryState<T>;
};

function useCatalogQuery<T>(
  load: (signal: AbortSignal) => Promise<T>,
  emptyData: T | undefined,
  errorMessage: string,
): CatalogQueryResult<T> {
  const [attempt, setAttempt] = useState(0);
  const [response, setResponse] = useState<QueryResponse<T> | null>(null);
  const retry = useCallback(() => setAttempt((current) => current + 1), []);

  useEffect(() => {
    if (emptyData !== undefined) return;

    const controller = new AbortController();
    async function fetchData() {
      try {
        const data = await load(controller.signal);
        if (controller.signal.aborted) return;

        const isEmpty = data === null || (Array.isArray(data) && data.length === 0);
        setResponse({
          load, attempt, result: { status: isEmpty ? 'empty' : 'success', data, error: null },
        });
      } catch {
        if (controller.signal.aborted) return;
        setResponse({
          load, attempt, result: { status: 'error', data: null, error: errorMessage },
        });
      }
    }

    void fetchData();
    return () => controller.abort();
  }, [load, attempt, emptyData, errorMessage]);

  if (emptyData !== undefined) {
    return { status: 'empty', data: emptyData, error: null, retry };
  }
  if (response?.load !== load || response.attempt !== attempt) {
    return { status: 'loading', data: null, error: null, retry };
  }

  return { ...response.result, retry };
}

export function useCatalog({ search, gender, family }: CatalogFilter = {}): CatalogQueryResult<Fragrance[]> {
  const load = useCallback(
    (signal: AbortSignal) => catalogUseCases.listCatalog({ gender, family }, signal),
    [gender, family],
  );
  const query = useCatalogQuery(load, undefined, 'No pudimos cargar el catálogo.');

  if (query.status !== 'success' && query.status !== 'empty') return query;
  const data = searchFragrances(query.data, search);
  return { ...query, status: data.length === 0 ? 'empty' : 'success', data };
}

export function useCategories(): CatalogQueryResult<Category[]> {
  return useCatalogQuery(
    catalogUseCases.listCategories, undefined, 'No pudimos cargar las familias olfativas.',
  );
}

export function useFeaturedProducts(): CatalogQueryResult<Fragrance[]> {
  return useCatalogQuery(
    catalogUseCases.listFeaturedProducts, undefined, 'No pudimos cargar las fragancias destacadas.',
  );
}

export function useProductDetail(id: string | null | undefined): CatalogQueryResult<Fragrance | null> {
  const productId = id?.trim() ?? '';
  const load = useCallback(
    (signal: AbortSignal) => catalogUseCases.getProductDetail(productId, signal),
    [productId],
  );
  return useCatalogQuery(load, productId ? undefined : null, 'No pudimos cargar la fragancia.');
}
