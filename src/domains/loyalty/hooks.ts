import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { loyaltyApi } from "./api";
import type {
  LoyaltyConversionValues,
  LoyaltyMembershipValues,
  LoyaltySimulationValues,
} from "./schemas";
import type { LoyaltyShareNetwork } from "./types";

export const loyaltyKeys = {
  program: ["loyalty", "program"] as const,
  member: ["loyalty", "me"] as const,
  history: ["loyalty", "me", "movements"] as const,
  exchange: ["loyalty", "me", "exchange"] as const,
  referrals: ["loyalty", "me", "referrals"] as const,
  challenges: ["loyalty", "me", "challenges"] as const,
};

/** Programme LO+ : paliers, étapes, catalogue d'échange et règles. */
export function useLoyaltyProgram() {
  return useQuery({
    queryKey: loyaltyKeys.program,
    queryFn: loyaltyApi.getProgram,
    staleTime: 5 * 60_000,
  });
}

/** Simulation de points — le calcul est réalisé par le serveur. */
export function useLoyaltySimulation() {
  return useMutation({
    mutationFn: (values: LoyaltySimulationValues) => loyaltyApi.simulate(values),
  });
}

/** Adhésion au programme LO+. */
export function useLoyaltyMembership() {
  return useMutation({
    mutationFn: (values: LoyaltyMembershipValues) => loyaltyApi.join(values),
  });
}

/* ---------- Espace membre ---------- */

export function useLoyaltyMember() {
  return useQuery({ queryKey: loyaltyKeys.member, queryFn: loyaltyApi.getMember });
}

export function useLoyaltyHistory() {
  return useQuery({ queryKey: loyaltyKeys.history, queryFn: loyaltyApi.getHistory });
}

export function useLoyaltyExchange() {
  return useQuery({ queryKey: loyaltyKeys.exchange, queryFn: loyaltyApi.getExchange });
}

export function useLoyaltyReferrals() {
  return useQuery({ queryKey: loyaltyKeys.referrals, queryFn: loyaltyApi.getReferrals });
}

export function useLoyaltyChallenges() {
  return useQuery({ queryKey: loyaltyKeys.challenges, queryFn: loyaltyApi.getChallenges });
}

/**
 * Émission d'un QR dynamique. Mutation et non query : chaque ouverture ou
 * renouvellement demande un nouveau jeton au serveur, jamais mis en cache.
 */
export function useIssueLoyaltyQr() {
  return useMutation({ mutationFn: loyaltyApi.issueQr });
}

/** Un échange ou un partage change le solde : tout l'espace membre est rafraîchi. */
function useInvalidateMember() {
  const queryClient = useQueryClient();
  return () => queryClient.invalidateQueries({ queryKey: loyaltyKeys.member });
}

export function useConvertPoints() {
  const invalidate = useInvalidateMember();
  return useMutation({
    mutationFn: (values: LoyaltyConversionValues) => loyaltyApi.convert(values),
    onSuccess: () => void invalidate(),
  });
}

export function useShareReferralCode() {
  const queryClient = useQueryClient();
  const invalidate = useInvalidateMember();
  return useMutation({
    mutationFn: (network: LoyaltyShareNetwork) => loyaltyApi.share(network),
    onSuccess: (referrals) => {
      queryClient.setQueryData(loyaltyKeys.referrals, referrals);
      void invalidate();
    },
  });
}
