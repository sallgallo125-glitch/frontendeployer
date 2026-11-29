import { useQuery } from "@tanstack/react-query";
import { apiClient } from "@/lib/api-client";
import type { FavoriteProduct } from "@/types/favorites";

export function useFavorites() {
  return useQuery({
    queryKey: ["favorites"],
    queryFn: () => apiClient<FavoriteProduct[]>("/api/v1/favorites"),
  });
}