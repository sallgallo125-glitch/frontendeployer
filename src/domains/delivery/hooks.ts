import { useMutation, useQuery } from "@tanstack/react-query";

import { deliveryApi } from "./api";
import type { DeliveryQuoteValues, OrderTrackingValues } from "./schemas";

export const deliveryKeys = {
  zones: ["delivery", "zones"] as const,
  methods: ["delivery", "methods"] as const,
  stores: ["delivery", "stores"] as const,
};

/** Zones de livraison (lecture seule). */
export function useDeliveryZones() {
  return useQuery({
    queryKey: deliveryKeys.zones,
    queryFn: deliveryApi.getZones,
    staleTime: 5 * 60_000,
  });
}

/** Modes de réception disponibles. */
export function useDeliveryMethods() {
  return useQuery({
    queryKey: deliveryKeys.methods,
    queryFn: deliveryApi.getMethods,
    staleTime: 5 * 60_000,
  });
}

/** Showrooms et points de retrait. */
export function useDeliveryStores() {
  return useQuery({
    queryKey: deliveryKeys.stores,
    queryFn: deliveryApi.getStores,
    staleTime: 5 * 60_000,
  });
}

/** Devis de livraison — la formule tarifaire est appliquée par le serveur. */
export function useDeliveryQuote() {
  return useMutation({
    mutationFn: (values: DeliveryQuoteValues) => deliveryApi.quote(values),
  });
}

/** Suivi public d'une commande — les étapes viennent du serveur. */
export function useOrderTracking() {
  return useMutation({
    mutationFn: (values: OrderTrackingValues) => deliveryApi.track(values),
  });
}
