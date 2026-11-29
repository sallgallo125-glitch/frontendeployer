import { useMutation, useQueryClient } from "@tanstack/react-query";

import { showToast } from "@/components/ui/Toast";
import { apiClient, apiErrorMessage, type ApiResponse } from "@/lib/api-client";
import type { Cart, UpdateCartItemInput } from "@/types/cart";

import { cartQueryKey } from "../queries/useCart";
import { getOrCreateCartId } from "../utils/cartSession";

export function useUpdateCartItem() {
  const queryClient = useQueryClient();
  const cartId = getOrCreateCartId();

  return useMutation({
    mutationFn: ({ itemId, quantity }: UpdateCartItemInput) =>
      apiClient.patch<ApiResponse<Cart>>(`/v1/cart/items/${encodeURIComponent(itemId)}`, {
        quantity,
      }),
    onSuccess: (panier) => queryClient.setQueryData(cartQueryKey(cartId), panier),
    onError: (error) => {
      showToast(apiErrorMessage(error, "Impossible de modifier la quantité."), "error");
      void queryClient.invalidateQueries({ queryKey: cartQueryKey(cartId) });
    },
  });
}
