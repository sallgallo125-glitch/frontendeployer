import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useRef } from "react";

import { ApiError, apiClient, type ApiResponse } from "@/lib/api-client";
import type {
  CheckoutDelivery,
  CheckoutSummary,
  Order,
  OrderStatus,
  OrderSummary,
  PlaceOrderRequest,
  PlacedOrder,
} from "@/types/order";

/**
 * Domaine orders — tunnel de commande et suivi, contrat BFF ↔ front
 * (src/types/order.ts). Montants, statuts et `cancellable` viennent de l'ERP.
 */
export type { Order, OrderStatus, OrderSummary } from "@/types/order";

export const ordersKeys = {
  all: ["orders"] as const,
  list: (status?: OrderStatus) => ["orders", "list", status ?? "toutes"] as const,
  detail: (reference: string) => ["orders", "detail", reference] as const,
  summary: (destination: CheckoutDelivery) => ["checkout", "summary", destination] as const,
};

export const ordersApi = {
  list: (status?: OrderStatus) =>
    apiClient
      .get<ApiResponse<OrderSummary[]>>("/v1/orders", { query: { status } })
      .then((r) => r.data),
  get: (reference: string) =>
    apiClient
      .get<ApiResponse<Order>>(`/v1/orders/${encodeURIComponent(reference)}`)
      .then((r) => r.data),
  cancel: (reference: string, reason?: string) =>
    apiClient
      .post<ApiResponse<Order>>(`/v1/orders/${encodeURIComponent(reference)}/cancel`, {
        ...(reason ? { reason } : {}),
      })
      .then((r) => r.data),
  summary: (destination: CheckoutDelivery) =>
    apiClient
      .post<ApiResponse<CheckoutSummary>>("/v1/checkout/summary", destination)
      .then((r) => r.data),
  place: (demande: PlaceOrderRequest, idempotencyKey: string) =>
    apiClient
      .post<ApiResponse<PlacedOrder>>("/v1/orders", demande, {
        headers: { "Idempotency-Key": idempotencyKey },
      })
      .then((r) => r.data),
};

export function useOrders(status?: OrderStatus, enabled = true) {
  return useQuery({
    queryKey: ordersKeys.list(status),
    queryFn: () => ordersApi.list(status),
    enabled,
    retry: false,
  });
}

export function useOrder(
  reference: string | null,
  options: { refetchInterval?: number | false } = {},
) {
  return useQuery({
    queryKey: ordersKeys.detail(reference ?? ""),
    queryFn: () => ordersApi.get(reference ?? ""),
    enabled: Boolean(reference),
    retry: false,
    refetchInterval: options.refetchInterval ?? false,
  });
}

export function useCancelOrder() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ reference, reason }: { reference: string; reason?: string }) =>
      ordersApi.cancel(reference, reason),
    onSuccess: (commande) => {
      queryClient.setQueryData(ordersKeys.detail(commande.reference), commande);
      void queryClient.invalidateQueries({ queryKey: ordersKeys.all });
    },
  });
}

/**
 * Récapitulatif validé par l'ERP pour une destination complète ; relu à chaque
 * changement de destination (jamais mis en cache longtemps : prix et frais).
 */
export function useCheckoutSummary(destination: CheckoutDelivery | null) {
  return useQuery({
    queryKey: ordersKeys.summary(destination ?? { deliveryMode: "LIVRAISON_DOMICILE" }),
    queryFn: () => ordersApi.summary(destination!),
    enabled: destination !== null,
    retry: false,
    staleTime: 0,
  });
}

/** Une réponse définitive (créée, ou refus métier 4xx) clôt la tentative. */
function estDefinitive(erreur: unknown): boolean {
  return erreur instanceof ApiError && erreur.status >= 400 && erreur.status < 500;
}

/**
 * Passe la commande avec une `Idempotency-Key` par tentative (contrat §7.3) :
 * - gardée tant qu'il n'y a pas de réponse définitive : un nouvel essai après
 *   une coupure ou un délai dépassé réutilise LA MÊME clé (pas de doublon) ;
 * - remplacée après une commande créée ou un refus (total modifié, rupture…).
 */
export function usePlaceOrder() {
  const queryClient = useQueryClient();
  const cle = useRef<string | null>(null);

  return useMutation({
    mutationFn: (demande: PlaceOrderRequest) => {
      cle.current ??= crypto.randomUUID();
      return ordersApi.place(demande, cle.current);
    },
    onSuccess: () => {
      cle.current = null;
      void queryClient.invalidateQueries({ queryKey: ["cart"] });
      void queryClient.invalidateQueries({ queryKey: ordersKeys.all });
    },
    onError: (erreur) => {
      if (estDefinitive(erreur)) cle.current = null;
    },
  });
}
