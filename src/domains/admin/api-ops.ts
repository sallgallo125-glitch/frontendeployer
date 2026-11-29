import { z } from "zod";

import { apiClient } from "@/lib/api-client";

import {
  adminActivitySchema,
  adminAdsMetaSchema,
  adminAdsSchema,
  adminCategoriesMetaSchema,
  adminCategorySchema,
  adminChatbotSchema,
  adminDeliveryMetaSchema,
  adminDeliveryZoneSchema,
  adminInventoryLineSchema,
  adminInventoryMetaSchema,
  adminNotificationSchema,
  adminNotificationsMetaSchema,
  adminNotificationsSchema,
  adminOrderSchema,
  adminOrdersMetaSchema,
  adminPerformanceMetaSchema,
  adminPerformanceSchema,
  adminReviewSchema,
  adminReviewsMetaSchema,
  adminSavMetaSchema,
  adminSavTicketSchema,
  adminSettingsSchema,
  adminStatisticsSchema,
  adminUserSchema,
  adminUsersMetaSchema,
  type AdminNotificationFormValues,
  type AdminSettingsFormValues,
} from "./schemas-ops";

interface Envelope<T, M = unknown> {
  data: T;
  meta?: M;
}

/** Lit une réponse { data, meta } et valide les deux parties. */
async function getWithMeta<D, M>(
  path: string,
  dataSchema: z.ZodType<D>,
  metaSchema: z.ZodType<M>,
  query?: Record<string, string | undefined>,
): Promise<{ data: D; meta: M }> {
  const response = await apiClient.get<Envelope<unknown, unknown>>(path, query ? { query } : {});
  return { data: dataSchema.parse(response.data), meta: metaSchema.parse(response.meta) };
}

/** Rubriques d'exploitation de l'administration (tout passe par le réseau, mocké par MSW). */
export const adminOpsApi = {
  /* Commandes */
  listOrders: (params: { status?: string; q?: string }) =>
    getWithMeta("/v1/admin/orders", z.array(adminOrderSchema), adminOrdersMetaSchema, {
      status: params.status || undefined,
      q: params.q || undefined,
    }),

  updateOrderStatus: (id: string, status: string) =>
    apiClient
      .patch<Envelope<unknown>>(`/v1/admin/orders/${id}`, { status })
      .then((response) => adminOrderSchema.parse(response.data)),

  /* Produits et stock */
  listInventory: (params: { q?: string; category?: string; state?: string }) =>
    getWithMeta(
      "/v1/admin/inventory",
      z.array(adminInventoryLineSchema),
      adminInventoryMetaSchema,
      {
        q: params.q || undefined,
        category: params.category || undefined,
        state: params.state || undefined,
      },
    ),

  updateStock: (id: string, stock: number) =>
    apiClient
      .patch<Envelope<unknown>>(`/v1/admin/inventory/${id}`, { stock })
      .then((response) => adminInventoryLineSchema.parse(response.data)),

  /* Catégories */
  listCategories: () =>
    getWithMeta(
      "/v1/admin/catalog/categories",
      z.array(adminCategorySchema),
      adminCategoriesMetaSchema,
    ),

  /* SAV */
  listSavTickets: (status?: string) =>
    getWithMeta("/v1/admin/sav/tickets", z.array(adminSavTicketSchema), adminSavMetaSchema, {
      status: status || undefined,
    }),

  updateSavStatus: (id: string, status: string) =>
    apiClient
      .patch<Envelope<unknown>>(`/v1/admin/sav/tickets/${id}`, { status })
      .then((response) => adminSavTicketSchema.parse(response.data)),

  /* Livraisons */
  listDeliveryZones: () =>
    getWithMeta(
      "/v1/admin/delivery/zones",
      z.array(adminDeliveryZoneSchema),
      adminDeliveryMetaSchema,
    ),

  /* Avis */
  listReviews: (status?: string) =>
    getWithMeta("/v1/admin/reviews", z.array(adminReviewSchema), adminReviewsMetaSchema, {
      status: status || undefined,
    }),

  updateReviewStatus: (id: string, status: string) =>
    apiClient
      .patch<Envelope<unknown>>(`/v1/admin/reviews/${id}`, { status })
      .then((response) => adminReviewSchema.parse(response.data)),

  /* Performance et statistiques */
  getPerformance: () =>
    getWithMeta("/v1/admin/performance", adminPerformanceSchema, adminPerformanceMetaSchema),

  getStatistics: () =>
    apiClient
      .get<Envelope<unknown>>("/v1/admin/statistics")
      .then((response) => adminStatisticsSchema.parse(response.data)),

  /* Publicité */
  getAds: () => getWithMeta("/v1/admin/marketing/ads", adminAdsSchema, adminAdsMetaSchema),

  /* Notifications */
  getNotifications: () =>
    getWithMeta("/v1/admin/notifications", adminNotificationsSchema, adminNotificationsMetaSchema),

  createNotification: (values: AdminNotificationFormValues) =>
    apiClient
      .post<Envelope<unknown>>("/v1/admin/notifications", values)
      .then((response) => adminNotificationSchema.parse(response.data)),

  /* Chatbot */
  getChatbot: () =>
    apiClient
      .get<Envelope<unknown>>("/v1/admin/chatbot")
      .then((response) => adminChatbotSchema.parse(response.data)),

  toggleScenario: (id: string, enabled: boolean) =>
    apiClient
      .patch<Envelope<unknown>>(`/v1/admin/chatbot/${id}`, { enabled })
      .then(() => undefined),

  /* Utilisateurs et paramètres */
  listUsers: (params: { q?: string; role?: string }) =>
    getWithMeta("/v1/admin/users", z.array(adminUserSchema), adminUsersMetaSchema, {
      q: params.q || undefined,
      role: params.role || undefined,
    }),

  updateUserStatus: (id: string, status: string) =>
    apiClient
      .patch<Envelope<unknown>>(`/v1/admin/users/${id}`, { status })
      .then((response) => adminUserSchema.parse(response.data)),

  getSettings: () =>
    apiClient
      .get<Envelope<unknown>>("/v1/admin/settings")
      .then((response) => adminSettingsSchema.parse(response.data)),

  updateSettings: (values: AdminSettingsFormValues) =>
    apiClient
      .patch<Envelope<unknown>>("/v1/admin/settings", values)
      .then((response) => adminSettingsSchema.shape.settings.parse(response.data)),

  /* Journal d'activité */
  listActivity: () =>
    apiClient
      .get<Envelope<unknown>>("/v1/admin/activity")
      .then((response) => z.array(adminActivitySchema).parse(response.data)),
};
