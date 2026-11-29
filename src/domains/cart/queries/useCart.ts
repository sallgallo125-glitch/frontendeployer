import { useQuery } from "@tanstack/react-query";

import { apiClient, type ApiResponse } from "@/lib/api-client";
import type { Cart } from "@/types/cart";

import { getOrCreateCartId } from "../utils/cartSession";

/** Clé du cache : le même panier pour tous les composants (en-tête, page panier, commande). */
export const cartQueryKey = (cartId: string) => ["cart", cartId] as const;

/**
 * Panier courant. Avec le BFF, il est rattaché au cookie httpOnly `lo_panier` ;
 * avec les mocks, à l'en-tête X-Mock-Session (identifiant de `cartSession`).
 * Une erreur reste une erreur : on n'affiche jamais un faux panier vide.
 */
export function useCart(cartId?: string) {
  const actualCartId = cartId || getOrCreateCartId();

  return useQuery({
    queryKey: cartQueryKey(actualCartId),
    queryFn: () => apiClient.get<ApiResponse<Cart>>("/v1/cart"),
    enabled: Boolean(actualCartId),
  });
}
