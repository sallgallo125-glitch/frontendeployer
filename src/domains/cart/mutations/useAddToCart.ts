import { useMutation, useQueryClient, type QueryClient } from "@tanstack/react-query";

import { showToast } from "@/components/ui/Toast";
import { apiClient, apiErrorMessage, type ApiResponse } from "@/lib/api-client";
import type { AddToCartInput, Cart } from "@/types/cart";

import { cartQueryKey } from "../queries/useCart";
import { getOrCreateCartId } from "../utils/cartSession";

/**
 * Slug du produit, retrouvé dans les listes et fiches déjà chargées : il permet
 * au BFF d'afficher l'image et le lien de la ligne (il le vérifie auprès de l'ERP).
 */
function trouverSlugEnCache(queryClient: QueryClient, productId: string): string | undefined {
  for (const requete of queryClient.getQueryCache().getAll()) {
    const donnees = (requete.state.data as { data?: unknown } | undefined)?.data;
    const candidats = Array.isArray(donnees) ? donnees : [donnees];
    for (const candidat of candidats) {
      const produit = candidat as { id?: unknown; slug?: unknown } | null | undefined;
      if (String(produit?.id) === productId && typeof produit?.slug === "string") {
        return produit.slug;
      }
    }
  }
  return undefined;
}

export function useAddToCart() {
  const queryClient = useQueryClient();
  const cartId = getOrCreateCartId();

  return useMutation({
    mutationFn: (input: AddToCartInput) =>
      apiClient.post<ApiResponse<Cart>>("/v1/cart/items", {
        ...input,
        productSlug: input.productSlug ?? trouverSlugEnCache(queryClient, input.productId),
      }),
    onSuccess: (panier) => {
      queryClient.setQueryData(cartQueryKey(cartId), panier);
      showToast("Produit ajouté au panier !", "success");
    },
    // Refus réel (rupture, quantité insuffisante, variante à choisir…) : jamais de ligne inventée.
    onError: (error) => {
      showToast(apiErrorMessage(error, "Impossible d'ajouter ce produit au panier."), "error");
    },
  });
}
