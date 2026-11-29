import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { giftCardApi } from "./api";
import type { GiftCardReactivationValues, GiftCardValues } from "./schemas";

export const giftCardKeys = {
  config: ["gift-cards", "config"] as const,
  mine: ["gift-cards", "mine"] as const,
};

/** Règles publiques de la carte cadeau (bornes, validité, contrôle du porteur). */
export function useGiftCardConfig() {
  return useQuery({
    queryKey: giftCardKeys.config,
    queryFn: giftCardApi.getConfig,
    retry: 2,
    retryDelay: 1000,
    staleTime: 5 * 60 * 1000, // 5 minutes
  });
}

/** Émission d'une carte cadeau — POST /v1/gift-cards. */
export function useCreateGiftCard() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (values: GiftCardValues) => giftCardApi.create(values),
    // Une carte achetée connecté apparaît dans « Mes cartes cadeaux ».
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: giftCardKeys.mine }),
  });
}

/**
 * Consultation du solde — GET /v1/gift-cards/:code/balance.
 * Mutation plutôt que query : la lecture est déclenchée à la demande de
 * l'utilisateur, jamais au montage de la page.
 */
export function useGiftCardBalance() {
  return useMutation({
    mutationFn: (code: string) => giftCardApi.getBalance(code),
  });
}

/** Cartes achetées ou reçues par le client connecté. */
export function useMyGiftCards() {
  return useQuery({ queryKey: giftCardKeys.mine, queryFn: giftCardApi.getMine });
}

export function useSuspendGiftCard() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => giftCardApi.suspend(id),
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: giftCardKeys.mine }),
  });
}

export function useReactivateGiftCard() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, values }: { id: string; values: GiftCardReactivationValues }) =>
      giftCardApi.reactivate(id, values),
    // Rafraîchi même en cas d'échec : trois échecs gèlent la carte.
    onSettled: () => void queryClient.invalidateQueries({ queryKey: giftCardKeys.mine }),
  });
}
