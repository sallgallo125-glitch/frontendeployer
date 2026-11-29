import { useQuery } from '@tanstack/react-query';
import { apiClient } from '@/lib/api-client';
import type { SearchSuggestionsData } from '@/types/search';

export function useSearchSuggestions(query: string) {
  return useQuery({
    queryKey: ['search-suggestions', query],
    queryFn: async () => {
      const response = await apiClient<SearchSuggestionsData>(
        `/api/v1/search/suggestions?q=${encodeURIComponent(query)}`
      );
      return response;
    },
    enabled: query.length > 2,
  });
}
