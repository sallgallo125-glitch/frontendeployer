import { useMutation, useQueryClient } from "@tanstack/react-query";
import { apiClient } from "@/lib/api-client";
import { getOrCreateCartId } from "@/domains/cart/utils/cartSession";
import type { CreateOrderInput, Order } from "@/types/checkout";

export function useCreateOrder() {
  const queryClient = useQueryClient();
  const cartId = getOrCreateCartId();

  return useMutation({
    mutationFn: async (input: CreateOrderInput) => {
      const response = await apiClient<Order>("/api/v1/orders", {
        method: "POST",
        body: JSON.stringify(input),
      });
      return response.data;
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["cart", cartId] });
    },
  });
}
