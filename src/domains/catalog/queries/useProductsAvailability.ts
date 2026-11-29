import { useQuery } from '@tanstack/react-query';
import { apiClient } from '@/lib/api-client';
import type { AvailabilityRequestItem, ProductAvailability } from '@/types/catalog';

/**
 * Disponibilité temps réel d'un lot de produits (panier, favoris, comparateur...),
 * en une seule requête. Une entrée par demande, dans le même ordre ; `found: false`
 * pour un produit retiré du catalogue.
 */
export function useProductsAvailability(items: AvailabilityRequestItem[]) {
  return useQuery({
    queryKey: ['products-availability', items.map((item) => `${item.productId}:${item.variantId ?? ''}`)],
    queryFn: () =>
      apiClient.post<{ data: ProductAvailability[] }>('/api/v1/products/availability', { items }),
    select: (reponse) => reponse.data,
    enabled: items.length > 0,
    // Le stock bouge : ne pas garder une disponibilité plus d'une minute.
    staleTime: 60_000,
  });
}
