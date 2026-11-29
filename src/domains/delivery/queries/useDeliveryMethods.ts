import { useQuery } from "@tanstack/react-query";
import { apiClient } from "@/lib/api-client";
import type { DeliveryMethod } from "@/types/checkout";

export function useDeliveryMethods() {
  return useQuery({
    queryKey: ["delivery-methods"],
    queryFn: () => apiClient<DeliveryMethod[]>("/api/v1/delivery/methods"),
  });
}
