import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { customerApi } from "./api";
import type { AddressPayload, ChangePasswordPayload, UpdateProfilePayload } from "./types";

export const customerKeys = {
  profile: ["customer", "profile"] as const,
  addresses: ["customer", "addresses"] as const,
  reviews: ["customer", "reviews"] as const,
  tickets: ["customer", "support-tickets"] as const,
  favorites: ["customer", "favorites"] as const,
};

/** Les requêtes du compte ne partent jamais sans session (évite un 401 inutile). */
function authOptions(enabled: boolean) {
  return { enabled, retry: false } as const;
}

export function useProfile(enabled = true) {
  return useQuery({
    queryKey: customerKeys.profile,
    queryFn: customerApi.getProfile,
    ...authOptions(enabled),
  });
}

export function useUpdateProfile() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: UpdateProfilePayload) => customerApi.updateProfile(payload),
    onSuccess: (profile) => queryClient.setQueryData(customerKeys.profile, profile),
  });
}

export function useChangePassword() {
  return useMutation({
    mutationFn: (payload: ChangePasswordPayload) => customerApi.changePassword(payload),
  });
}

export function useAddresses(enabled = true) {
  return useQuery({
    queryKey: customerKeys.addresses,
    queryFn: customerApi.getAddresses,
    ...authOptions(enabled),
  });
}

/**
 * Toute modification relit le carnet : changer l'adresse par défaut, ou en
 * supprimer une, modifie aussi les autres côté ERP.
 */
function useMutationCarnet<TVariables>(mutationFn: (variables: TVariables) => Promise<unknown>) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: customerKeys.addresses }),
  });
}

export function useAddAddress() {
  return useMutationCarnet((payload: AddressPayload) => customerApi.addAddress(payload));
}

export function useUpdateAddress() {
  return useMutationCarnet(({ id, payload }: { id: string; payload: AddressPayload }) =>
    customerApi.updateAddress(id, payload),
  );
}

export function useDeleteAddress() {
  return useMutationCarnet((id: string) => customerApi.deleteAddress(id));
}

export function useCustomerReviews(enabled = true) {
  return useQuery({
    queryKey: customerKeys.reviews,
    queryFn: customerApi.getReviews,
    ...authOptions(enabled),
  });
}

export function useSupportTickets(enabled = true) {
  return useQuery({
    queryKey: customerKeys.tickets,
    queryFn: customerApi.getSupportTickets,
    ...authOptions(enabled),
  });
}

export function useFavorites(enabled = true) {
  return useQuery({
    queryKey: customerKeys.favorites,
    queryFn: customerApi.getFavorites,
    ...authOptions(enabled),
  });
}

export function useRemoveFavorite() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (productId: string) => customerApi.removeFavorite(productId),
    onSuccess: (favorites) => queryClient.setQueryData(customerKeys.favorites, favorites),
  });
}
