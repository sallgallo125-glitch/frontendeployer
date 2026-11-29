import { useQuery } from '@tanstack/react-query';
import { apiClient, ApiError } from '@/lib/api-client';
import type { ProductDetail } from '@/types/catalog';

export function useProduct(slug: string) {
  return useQuery({
    queryKey: ['product', slug],
    queryFn: async () => {
      // Slug encodé : un « ? », un « / » ou un « .. » venu de l'adresse ne change jamais la route appelée.
      const response = await apiClient<ProductDetail>(`/api/v1/products/${encodeURIComponent(slug)}`);
      return response;
    },
    enabled: Boolean(slug),
    // Un produit introuvable ne réapparaîtra pas en réessayant : page « introuvable » immédiate.
    retry: peutReessayerLectureProduit,
  });
}

/** Un 404 PRODUIT_INTROUVABLE est définitif ; les erreurs réseau/503 restent réessayables. */
export function peutReessayerLectureProduit(tentatives: number, erreur: unknown): boolean {
  return !(erreur instanceof ApiError && erreur.status === 404) && tentatives < 3;
}
