import { useQuery } from '@tanstack/react-query';
import { apiClient } from '@/lib/api-client';
import type { ProductListItem } from '@/types/catalog';

export function useSearchResults(query: string) {
  return useQuery({
    queryKey: ['search-results', query],
    queryFn: async () => {
      const response = await apiClient<ProductListItem[]>(
        `/api/v1/search?q=${encodeURIComponent(query)}`
      );
      return response;
    },
    enabled: query.length > 2,
  });
}
