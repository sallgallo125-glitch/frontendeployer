import { useQuery } from "@tanstack/react-query";
import { apiClient } from "@/lib/api-client";
import type { DeliveryQuote } from "@/types/checkout";

interface DeliveryQuoteInput {
  cartId: string;
  methodId: string;
  zoneId: string;
}

export function useDeliveryQuote(input: DeliveryQuoteInput) {
  return useQuery({
    queryKey: ["delivery-quote", input],
    queryFn: async () => {
      return apiClient<DeliveryQuote>("/api/v1/delivery/quote", {
        method: "POST",
        body: JSON.stringify(input),
      });
    },
    enabled: Boolean(input.cartId && input.zoneId),
  });
}