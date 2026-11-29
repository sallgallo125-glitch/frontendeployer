import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { loPlusAdminApi, type GiftAction } from "./api";

const ROOT = ["lo-plus-admin"] as const;

export const loPlusAdminKeys = {
  root: ROOT,
  profile: [...ROOT, "profile"] as const,
  dashboard: [...ROOT, "dashboard"] as const,
  clients: (filters: object) => [...ROOT, "clients", filters] as const,
  client: (id: string) => [...ROOT, "client", id] as const,
  giftCards: (filters: object) => [...ROOT, "gift-cards", filters] as const,
  giftCard: (id: string) => [...ROOT, "gift-card", id] as const,
  disputes: (status: string) => [...ROOT, "disputes", status] as const,
  dispute: (id: string) => [...ROOT, "dispute", id] as const,
  catalogue: [...ROOT, "catalogue"] as const,
  referrals: [...ROOT, "referrals"] as const,
  gamification: [...ROOT, "gamification"] as const,
  rules: [...ROOT, "rules"] as const,
  config: [...ROOT, "config"] as const,
  audit: (filters: object) => [...ROOT, "audit", filters] as const,
  payments: (filters: object) => [...ROOT, "payments", filters] as const,
  reports: (filters: object) => [...ROOT, "reports", filters] as const,
  deliveries: [...ROOT, "deliveries"] as const,
};

/**
 * Toute action du back-office peut changer les compteurs du menu, le tableau
 * de bord et plusieurs écrans : on rafraîchit l'ensemble du back-office.
 */
function useRefreshAll() {
  const queryClient = useQueryClient();
  return () => queryClient.invalidateQueries({ queryKey: ROOT });
}

function useAction<A, R>(fn: (args: A) => Promise<R>) {
  const refresh = useRefreshAll();
  return useMutation({ mutationFn: fn, onSuccess: () => void refresh() });
}

/* ---------- Lectures ---------- */

export const useLoPlusProfile = () =>
  useQuery({ queryKey: loPlusAdminKeys.profile, queryFn: loPlusAdminApi.profile });

export const useLoPlusDashboard = () =>
  useQuery({ queryKey: loPlusAdminKeys.dashboard, queryFn: loPlusAdminApi.dashboard });

export const useLoPlusClients = (filters: {
  q: string;
  tier: string;
  status: string;
  flag: string;
}) =>
  useQuery({
    queryKey: loPlusAdminKeys.clients(filters),
    queryFn: () => loPlusAdminApi.clients(filters),
    placeholderData: (previous) => previous,
  });

export const useLoPlusClient = (id: string) =>
  useQuery({ queryKey: loPlusAdminKeys.client(id), queryFn: () => loPlusAdminApi.client(id) });

export const useLoPlusGiftCards = (filters: { status: string; q: string }) =>
  useQuery({
    queryKey: loPlusAdminKeys.giftCards(filters),
    queryFn: () => loPlusAdminApi.giftCards(filters),
    placeholderData: (previous) => previous,
  });

export const useLoPlusGiftCard = (id: string | null) =>
  useQuery({
    queryKey: loPlusAdminKeys.giftCard(id ?? ""),
    queryFn: () => loPlusAdminApi.giftCard(id ?? ""),
    enabled: Boolean(id),
  });

export const useLoPlusDisputes = (status: string) =>
  useQuery({
    queryKey: loPlusAdminKeys.disputes(status),
    queryFn: () => loPlusAdminApi.disputes(status),
    placeholderData: (previous) => previous,
  });

export const useLoPlusDispute = (id: string | null) =>
  useQuery({
    queryKey: loPlusAdminKeys.dispute(id ?? ""),
    queryFn: () => loPlusAdminApi.dispute(id ?? ""),
    enabled: Boolean(id),
  });

export const useLoPlusCatalogue = () =>
  useQuery({ queryKey: loPlusAdminKeys.catalogue, queryFn: loPlusAdminApi.catalogue });

export const useLoPlusReferrals = () =>
  useQuery({ queryKey: loPlusAdminKeys.referrals, queryFn: loPlusAdminApi.referrals });

export const useLoPlusGamification = () =>
  useQuery({ queryKey: loPlusAdminKeys.gamification, queryFn: loPlusAdminApi.gamification });

export const useLoPlusRules = () =>
  useQuery({ queryKey: loPlusAdminKeys.rules, queryFn: loPlusAdminApi.rules });

export const useLoPlusConfig = () =>
  useQuery({ queryKey: loPlusAdminKeys.config, queryFn: loPlusAdminApi.config });

/* ---------- Actions ---------- */

export const useSwitchProfile = () =>
  useAction((staffId: string) => loPlusAdminApi.switchProfile(staffId));

export const useAdjustPoints = () =>
  useAction(({ id, points, motif }: { id: string; points: number; motif: string }) =>
    loPlusAdminApi.adjust(id, points, motif),
  );

export const useDecideAdjustment = () =>
  useAction(({ id, approve }: { id: string; approve: boolean }) =>
    loPlusAdminApi.decideAdjustment(id, approve),
  );

export const useBlockCard = () =>
  useAction(({ id, type, motif }: { id: string; type: string; motif: string }) =>
    loPlusAdminApi.blockCard(id, type, motif),
  );

export const useUnblockCard = () =>
  useAction(
    ({
      id,
      identity,
    }: {
      id: string;
      identity: { fullName: string; phoneLast4: string; birthDate: string; motif: string };
    }) => loPlusAdminApi.unblockCard(id, identity),
  );

export const useMigrateCard = () =>
  useAction(({ id, motif }: { id: string; motif: string }) =>
    loPlusAdminApi.migrateCard(id, motif),
  );

export const useGiftAction = () =>
  useAction(
    ({ id, action, body }: { id: string; action: GiftAction; body: Record<string, unknown> }) =>
      loPlusAdminApi.giftAction(id, action, body),
  );

export const useOpenDispute = () => useAction(loPlusAdminApi.openDispute);

export const useNoteDispute = () =>
  useAction(({ id, text }: { id: string; text: string }) => loPlusAdminApi.noteDispute(id, text));

export const useDecideDispute = () =>
  useAction(
    ({
      id,
      decision,
      text,
      block,
    }: {
      id: string;
      decision: "fonde" | "rejete";
      text: string;
      block: boolean;
    }) => loPlusAdminApi.decideDispute(id, decision, text, block),
  );

export const useUpdateCatalogueItem = () =>
  useAction(
    ({
      id,
      values,
    }: {
      id: string;
      values: { points?: number; stock?: number | null; active?: boolean };
    }) => loPlusAdminApi.updateCatalogueItem(id, values),
  );

/** Le simulateur ne modifie rien : pas de rafraîchissement. */
export const useSimulatePoints = () => useMutation({ mutationFn: loPlusAdminApi.simulate });

export const usePreviewConfig = () => useMutation({ mutationFn: loPlusAdminApi.previewConfig });

export const useSaveConfig = () =>
  useAction(
    ({
      values,
      confirmSecurityOff,
    }: {
      values: Record<string, unknown>;
      confirmSecurityOff: boolean;
    }) => loPlusAdminApi.saveConfig(values, confirmSecurityOff),
  );

export const useSaveTiers = () => useAction(loPlusAdminApi.saveTiers);

/* ---------- Journal d'audit chaîné ---------- */

export const useLoPlusAudit = (filters: { type?: string; severity?: string; q?: string }) =>
  useQuery({
    queryKey: loPlusAdminKeys.audit(filters),
    queryFn: () => loPlusAdminApi.audit(filters),
    placeholderData: (previous) => previous,
  });

export const useVerifyAudit = () => useAction(loPlusAdminApi.verifyAudit);
export const useTamperAudit = () => useAction(loPlusAdminApi.tamperAudit);

/* ---------- Paiements en ligne ---------- */

export const useLoPlusPayments = (filters: { status?: string; provider?: string; q?: string }) =>
  useQuery({
    queryKey: loPlusAdminKeys.payments(filters),
    queryFn: () => loPlusAdminApi.payments(filters),
    placeholderData: (previous) => previous,
  });

export const useSimulatePaymentWebhook = () => useAction(loPlusAdminApi.simulatePaymentWebhook);
export const useReconcilePayment = () => useAction(loPlusAdminApi.reconcilePayment);

/* ---------- Rapports et passif financier ---------- */

export const useLoPlusReports = (params: { valeurPoint?: number; dureeValidite?: number } = {}) =>
  useQuery({
    queryKey: loPlusAdminKeys.reports(params),
    queryFn: () => loPlusAdminApi.reports(params),
    placeholderData: (previous) => previous,
  });

/* ---------- Livraisons LO+ ---------- */

export const useLoPlusDeliveries = () =>
  useQuery({
    queryKey: loPlusAdminKeys.deliveries,
    queryFn: loPlusAdminApi.deliveries,
  });

export const useConfirmDelivery = () => useAction(loPlusAdminApi.confirmDelivery);

/* ---------- Caisse (POS) ---------- */

export const useCheckoutPos = () => useAction(loPlusAdminApi.checkoutPos);

/* ---------- Horloge Time Travel ---------- */

export const useLoPlusVirtualTime = () =>
  useQuery({
    queryKey: [...ROOT, "virtual-time"] as const,
    queryFn: loPlusAdminApi.virtualTime,
  });

export const useAdvanceVirtualTime = () => useAction(loPlusAdminApi.advanceTime);
export const useResetVirtualTime = () => useAction(loPlusAdminApi.resetTime);


