import { useQuery } from '@tanstack/react-query';
import { apiClient } from '@/lib/api-client';
import type { Category } from '@/types/catalog';

export function useCategories() {
  return useQuery({
    queryKey: ['categories'],
    queryFn: async () => {
      const response = await apiClient<Category[]>('/api/v1/categories');
      return response.data;
    },
    staleTime: 5 * 60 * 1000,
  });
}
