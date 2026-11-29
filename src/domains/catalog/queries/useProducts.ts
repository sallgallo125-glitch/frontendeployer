import { useQuery } from '@tanstack/react-query';
import { apiClient } from '@/lib/api-client';
import type { ProductListItem, ProductsQueryParams } from '@/types/catalog';

export function useProducts(params: ProductsQueryParams = {}, options: { enabled?: boolean } = {}) {
  const queryParams = new URLSearchParams();

  if (params.category) queryParams.set('category', params.category);
  if (params.brand) queryParams.set('brand', params.brand);
  if (params.q) queryParams.set('q', params.q);
  if (params.minPrice) queryParams.set('minPrice', params.minPrice.toString());
  if (params.maxPrice) queryParams.set('maxPrice', params.maxPrice.toString());
  if (params.availability) queryParams.set('availability', params.availability);
  if (params.sort) queryParams.set('sort', params.sort);
  if (params.page) queryParams.set('page', params.page.toString());
  if (params.pageSize) queryParams.set('pageSize', params.pageSize.toString());

  const queryString = queryParams.toString();
  const endpoint = `/api/v1/products${queryString ? `?${queryString}` : ''}`;

  return useQuery({
    queryKey: ['products', params],
    queryFn: async () => {
      const response = await apiClient<ProductListItem[]>(endpoint);
      return response;
    },
    // Désactivable : inutile d'interroger l'API pour une catégorie qu'elle ne connaît pas.
    enabled: options.enabled ?? true,
  });
}
