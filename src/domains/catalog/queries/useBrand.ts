import { useQuery } from '@tanstack/react-query';
import { ApiError, apiClient } from '@/lib/api-client';
import type { Brand } from '@/types/catalog';

export function useBrand(slug: string) {
  return useQuery({
    queryKey: ['brand', slug],
    queryFn: async () => {
      const response = await apiClient<Brand>(`/api/v1/brands/${slug}`);
      return response.data;
    },
    enabled: Boolean(slug),
    staleTime: 5 * 60 * 1000,
    // Une marque inexistante (404) ne réapparaîtra pas : inutile de réessayer.
    retry: (failureCount, error) =>
      !(error instanceof ApiError && error.status === 404) && failureCount < 2,
  });
}

export function isBrandNotFound(error: unknown) {
  return error instanceof ApiError && error.status === 404;
}
