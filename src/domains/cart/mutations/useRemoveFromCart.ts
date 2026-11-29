import { useMutation, useQueryClient } from "@tanstack/react-query";

import { showToast } from "@/components/ui/Toast";
import { apiClient, apiErrorMessage, type ApiResponse } from "@/lib/api-client";
import type { Cart } from "@/types/cart";

import { cartQueryKey } from "../queries/useCart";
import { getOrCreateCartId } from "../utils/cartSession";

export function useRemoveFromCart() {
  const queryClient = useQueryClient();
  const cartId = getOrCreateCartId();

  return useMutation({
    mutationFn: (itemId: string) =>
      apiClient.delete<ApiResponse<Cart>>(`/v1/cart/items/${encodeURIComponent(itemId)}`),
    onSuccess: (panier) => queryClient.setQueryData(cartQueryKey(cartId), panier),
    onError: (error) => {
      showToast(apiErrorMessage(error, "Impossible de retirer ce produit."), "error");
      void queryClient.invalidateQueries({ queryKey: cartQueryKey(cartId) });
    },
  });
}
