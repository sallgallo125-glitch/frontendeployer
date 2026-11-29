import { z } from "zod";

import { apiClient } from "@/lib/api-client";

import {
  adjustmentResultSchema,
  catalogueSchema,
  clientDetailSchema,
  clientListSchema,
  configPreviewSchema,
  configSavedSchema,
  configSchema,
  dashboardSchema,
  disputeDetailSchema,
  disputeListSchema,
  gamificationSchema,
  giftDetailSchema,
  giftListSchema,
  profileSchema,
  referralsSchema,
  rulesSchema,
  simulationSchema,
  auditListSchema,
  chainIntegritySchema,
  paymentsListSchema,
  loyaltyReportsSchema,
  deliveriesListSchema,
  onlinePaymentSchema,
  loDeliverySchema,
  virtualTimeSchema,
} from "./schemas";

interface Envelope<T> {
  data: T;
}

const BASE = "/v1/admin/lo-plus";

const get = <S extends z.ZodTypeAny>(path: string, schema: S): Promise<z.infer<S>> =>
  apiClient.get<Envelope<unknown>>(`${BASE}${path}`).then((r) => schema.parse(r.data));

const post = <S extends z.ZodTypeAny>(
  path: string,
  body: unknown,
  schema: S,
): Promise<z.infer<S>> =>
  apiClient.post<Envelope<unknown>>(`${BASE}${path}`, body).then((r) => schema.parse(r.data));

const put = <S extends z.ZodTypeAny>(path: string, body: unknown, schema: S): Promise<z.infer<S>> =>
  apiClient.put<Envelope<unknown>>(`${BASE}${path}`, body).then((r) => schema.parse(r.data));

const patch = <S extends z.ZodTypeAny>(
  path: string,
  body: unknown,
  schema: S,
): Promise<z.infer<S>> =>
  apiClient.patch<Envelope<unknown>>(`${BASE}${path}`, body).then((r) => schema.parse(r.data));

const query = (params: Record<string, string>) => {
  const search = new URLSearchParams(Object.entries(params).filter(([, v]) => v !== "")).toString();
  return search ? `?${search}` : "";
};

export type GiftAction =
  "activate" | "suspend" | "reactivate" | "freeze" | "unfreeze" | "block" | "reissue";

export const loPlusAdminApi = {
  profile: () => get("/me", profileSchema),
  switchProfile: (staffId: string) => put("/me", { staffId }, profileSchema),

  dashboard: () => get("/dashboard", dashboardSchema),

  clients: (filters: { q: string; tier: string; status: string; flag: string }) =>
    get(`/clients${query(filters)}`, clientListSchema),
  client: (id: string) => get(`/clients/${encodeURIComponent(id)}`, clientDetailSchema),
  adjust: (id: string, points: number, motif: string) =>
    post(
      `/clients/${encodeURIComponent(id)}/adjustments`,
      { points, motif },
      adjustmentResultSchema,
    ),
  decideAdjustment: (id: string, approve: boolean) =>
    post(
      `/adjustments/${encodeURIComponent(id)}/decision`,
      { approve },
      z.object({ status: z.string() }),
    ),
  blockCard: (id: string, type: string, motif: string) =>
    post(`/clients/${encodeURIComponent(id)}/block`, { type, motif }, clientDetailSchema),
  unblockCard: (
    id: string,
    identity: { fullName: string; phoneLast4: string; birthDate: string; motif: string },
  ) => post(`/clients/${encodeURIComponent(id)}/unblock`, identity, clientDetailSchema),
  migrateCard: (id: string, motif: string) =>
    post(`/clients/${encodeURIComponent(id)}/migrate`, { motif }, clientDetailSchema),

  giftCards: (filters: { status: string; q: string }) =>
    get(`/gift-cards${query(filters)}`, giftListSchema),
  giftCard: (id: string) => get(`/gift-cards/${encodeURIComponent(id)}`, giftDetailSchema),
  giftAction: (id: string, action: GiftAction, body: Record<string, unknown>) =>
    post(`/gift-cards/${encodeURIComponent(id)}/${action}`, body, giftDetailSchema),

  disputes: (status: string) => get(`/disputes${query({ status })}`, disputeListSchema),
  dispute: (id: string) => get(`/disputes/${encodeURIComponent(id)}`, disputeDetailSchema),
  openDispute: (body: {
    giftCardId: string;
    usageId: string;
    motif: string;
    detail: string;
    declarantName: string;
    declarantPhone: string;
    channel: string;
  }) => post("/disputes", body, disputeDetailSchema),
  noteDispute: (id: string, text: string) =>
    post(`/disputes/${encodeURIComponent(id)}/notes`, { text }, disputeDetailSchema),
  decideDispute: (id: string, decision: "fonde" | "rejete", text: string, block: boolean) =>
    post(
      `/disputes/${encodeURIComponent(id)}/decision`,
      { decision, text, block },
      disputeDetailSchema,
    ),

  catalogue: () => get("/catalogue", catalogueSchema),
  updateCatalogueItem: (
    id: string,
    values: { points?: number; stock?: number | null; active?: boolean },
  ) => patch(`/catalogue/${encodeURIComponent(id)}`, values, catalogueSchema),

  referrals: () => get("/referrals", referralsSchema),
  gamification: () => get("/gamification", gamificationSchema),

  rules: () => get("/rules", rulesSchema),
  simulate: (body: { amountXof: number; tierCode: string; events: string[]; carryXof: number }) =>
    post("/rules/simulate", body, simulationSchema),

  config: () => get("/config", configSchema),
  previewConfig: (values: Record<string, unknown>) =>
    post("/config/preview", { values }, configPreviewSchema),
  saveConfig: (values: Record<string, unknown>, confirmSecurityOff: boolean) =>
    put("/config", { values, confirmSecurityOff }, configSavedSchema),
  saveTiers: (tiers: { code: string; minSpendXof: string; multiplier: string }[]) =>
    put("/config/tiers", { tiers }, configSavedSchema),

  /* Journal d'audit chaîné */
  audit: (params: { type?: string; severity?: string; q?: string } = {}) =>
    get(`/audit${query(params as Record<string, string>)}`, auditListSchema),
  verifyAudit: () => post("/audit/verify", {}, chainIntegritySchema),
  tamperAudit: (id?: string) =>
    post("/audit/tamper", { id }, z.object({ success: z.boolean(), tamperedId: z.string(), message: z.string() })),

  /* Paiements en ligne */
  payments: (params: { status?: string; provider?: string; q?: string } = {}) =>
    get(`/paiements${query(params as Record<string, string>)}`, paymentsListSchema),
  simulatePaymentWebhook: (body: {
    provider: string;
    customerName: string;
    customerPhone: string;
    orderRef?: string;
    amountXof: number;
  }) => post("/paiements/webhook", body, z.object({ payment: onlinePaymentSchema, message: z.string() })),
  reconcilePayment: (body: { paymentId: string; orderRef: string }) =>
    post("/paiements/rapprocher", body, z.object({ success: z.boolean(), message: z.string() })),

  /* Rapports et passif financier */
  reports: (params: { valeurPoint?: number; dureeValidite?: number } = {}) =>
    get(
      `/rapports${query({
        valeurPoint: params.valeurPoint ? String(params.valeurPoint) : "",
        dureeValidite: params.dureeValidite ? String(params.dureeValidite) : "",
      })}`,
      loyaltyReportsSchema,
    ),

  /* Livraisons */
  deliveries: () => get("/livraisons", deliveriesListSchema),
  confirmDelivery: (body: { deliveryId: string; otp: string }) =>
    post("/livraisons/confirmer", body, z.object({ success: z.boolean(), message: z.string() })),

  /* Caisse */
  checkoutPos: (body: { totalXof: number; points: number; clientName: string }) =>
    post("/caisse/encaisser", body, z.object({ success: z.boolean(), invoiceRef: z.string(), message: z.string() })),

  /* Horloge de simulation (Time Travel) */
  virtualTime: () => get("/time-travel", virtualTimeSchema),
  advanceTime: (hours: number) =>
    post(
      "/time-travel",
      { hours },
      z.object({ time: virtualTimeSchema, deliveriesCredited: z.number(), message: z.string() }),
    ),
  resetTime: () =>
    post("/time-travel/reset", {}, z.object({ time: virtualTimeSchema, message: z.string() })),
};
