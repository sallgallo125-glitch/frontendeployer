import { useQuery } from "@tanstack/react-query";

import { apiClient, type ApiResponse } from "@/lib/api-client";
import type { DeliveryOptions } from "@/types/delivery";

/**
 * Modes, régions, zones et boutiques de retrait, servis par l'ERP via le BFF :
 * jamais de liste codée en dur dans le site (contrat §7.1).
 */
export function useDeliveryOptions() {
  return useQuery({
    queryKey: ["delivery", "options"],
    queryFn: () =>
      apiClient.get<ApiResponse<DeliveryOptions>>("/v1/delivery/options").then((r) => r.data),
    // Relues toutes les 5 minutes au plus, comme la configuration de l'ERP.
    staleTime: 5 * 60_000,
  });
}
