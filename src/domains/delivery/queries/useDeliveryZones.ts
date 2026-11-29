import { useQuery } from "@tanstack/react-query";
import { apiClient } from "@/lib/api-client";
import type { DeliveryZone } from "@/types/checkout";

export function useDeliveryZones() {
  return useQuery({
    queryKey: ["delivery-zones"],
    queryFn: () => apiClient<DeliveryZone[]>("/api/v1/delivery/zones"),
  });
}
