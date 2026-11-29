import { useQuery } from '@tanstack/react-query';
import { apiClient } from '@/lib/api-client';
import type { Brand } from '@/types/catalog';

export function useBrands() {
  return useQuery({
    queryKey: ['brands'],
    queryFn: async () => {
      const response = await apiClient<Brand[]>('/api/v1/brands');
      return response.data;
    },
    staleTime: 5 * 60 * 1000,
  });
}
