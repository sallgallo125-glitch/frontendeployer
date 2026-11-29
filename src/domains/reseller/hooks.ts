import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { resellerApi } from "./api";
import type { CreditLineRequestValues, ResellerOrderFormValues } from "./schemas";

export const resellerKeys = {
  profile: ["reseller", "profile"] as const,
  catalogue: (category: string, q: string) => ["reseller", "catalogue", category, q] as const,
  cart: ["reseller", "cart"] as const,
  orders: ["reseller", "orders"] as const,
  order: (id: string) => ["reseller", "orders", id] as const,
  invoices: ["reseller", "invoices"] as const,
  creditLine: ["reseller", "credit-line"] as const,
};

/** Profil revendeur — sert aussi de garde d'accès (401 / 403). */
export function useResellerProfile() {
  return useQuery({
    queryKey: resellerKeys.profile,
    queryFn: resellerApi.getProfile,
    retry: false,
    staleTime: 60_000,
  });
}

export function useResellerCatalogue(filtres: { category?: string; q?: string }) {
  return useQuery({
    queryKey: resellerKeys.catalogue(filtres.category ?? "", filtres.q ?? ""),
    queryFn: () => resellerApi.getCatalogue(filtres),
  });
}

export function useResellerCart() {
  return useQuery({ queryKey: resellerKeys.cart, queryFn: resellerApi.getCart });
}

export function useAddToResellerCart() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: { productId: string; quantity: number }) =>
      resellerApi.addCartItem(payload),
    onSuccess: (cart) => queryClient.setQueryData(resellerKeys.cart, cart),
  });
}

export function useUpdateResellerCartItem() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: { itemId: string; quantity: number }) =>
      resellerApi.updateCartItem(payload),
    onSuccess: (cart) => queryClient.setQueryData(resellerKeys.cart, cart),
  });
}

export function useRemoveResellerCartItem() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (itemId: string) => resellerApi.removeCartItem(itemId),
    onSuccess: (cart) => queryClient.setQueryData(resellerKeys.cart, cart),
  });
}

export function useCreateResellerOrder() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (values: ResellerOrderFormValues) => resellerApi.createOrder(values),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: resellerKeys.cart });
      void queryClient.invalidateQueries({ queryKey: resellerKeys.orders });
      void queryClient.invalidateQueries({ queryKey: resellerKeys.invoices });
    },
  });
}

export function useResellerOrders() {
  return useQuery({ queryKey: resellerKeys.orders, queryFn: resellerApi.getOrders });
}

export function useResellerOrder(id: string | null) {
  return useQuery({
    queryKey: resellerKeys.order(id ?? "none"),
    queryFn: () => resellerApi.getOrder(id!),
    enabled: Boolean(id),
  });
}

export function useResellerInvoices() {
  return useQuery({ queryKey: resellerKeys.invoices, queryFn: resellerApi.getInvoices });
}

export function useResellerCreditLine() {
  return useQuery({ queryKey: resellerKeys.creditLine, queryFn: resellerApi.getCreditLine });
}

/** Demande de ligne de crédit : la réponse reste toujours « en attente ». */
export function useRequestCreditLine() {
  return useMutation({
    mutationFn: (values: CreditLineRequestValues) => resellerApi.requestCreditLine(values),
  });
}
