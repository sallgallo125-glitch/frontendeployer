import { z } from "zod";

/**
 * Schémas des rubriques d'exploitation de l'administration : commandes, stock, catégories,
 * SAV, livraisons, avis, publicité, notifications, chatbot, performance, statistiques,
 * utilisateurs et paramètres.
 */

/* ---------- Commandes ---------- */

export const ADMIN_ORDER_STATUSES = [
  "PENDING_PAYMENT",
  "PAID",
  "PREPARING",
  "SHIPPED",
  "DELIVERED",
  "RETURN_REQUESTED",
  "CANCELLED",
] as const;

export const adminOrderSchema = z.object({
  id: z.string(),
  reference: z.string(),
  createdAt: z.string(),
  customerName: z.string(),
  itemsCount: z.number(),
  totalXof: z.number(),
  deliveryLabel: z.string(),
  paymentMethod: z.string(),
  status: z.enum(ADMIN_ORDER_STATUSES),
});
export type AdminOrder = z.infer<typeof adminOrderSchema>;

export const adminOrdersMetaSchema = z.object({
  total: z.number(),
  toPrepare: z.number(),
  shipping: z.number(),
  unpaid: z.number(),
  returns: z.number(),
});
export type AdminOrdersMeta = z.infer<typeof adminOrdersMetaSchema>;

/* ---------- Produits et stock ---------- */

export const ADMIN_STOCK_STATES = ["OUT", "LOW", "OK"] as const;

export const adminInventoryLineSchema = z.object({
  id: z.string(),
  reference: z.string(),
  name: z.string(),
  category: z.string(),
  priceXof: z.number(),
  stock: z.number(),
  threshold: z.number(),
  location: z.string(),
  state: z.enum(ADMIN_STOCK_STATES),
});
export type AdminInventoryLine = z.infer<typeof adminInventoryLineSchema>;

export const adminInventoryMetaSchema = z.object({
  total: z.number(),
  catalogue: z.number(),
  low: z.number(),
  out: z.number(),
  categories: z.array(z.string()),
});
export type AdminInventoryMeta = z.infer<typeof adminInventoryMetaSchema>;

/* ---------- Catégories ---------- */

export const adminCategorySchema = z.object({
  id: z.string(),
  name: z.string(),
  slug: z.string(),
  sortOrder: z.number(),
  children: z.array(z.string()),
  productCount: z.number(),
});
export type AdminCategory = z.infer<typeof adminCategorySchema>;

export const adminCategoriesMetaSchema = z.object({ total: z.number(), subCategories: z.number() });

/* ---------- Tickets SAV ---------- */

export const ADMIN_SAV_STATUSES = [
  "DIAGNOSTIC",
  "WAITING_PART",
  "QUOTE_SENT",
  "REPAIRING",
  "READY",
  "CLOSED",
] as const;

export const adminSavTicketSchema = z.object({
  id: z.string(),
  reference: z.string(),
  customerName: z.string(),
  device: z.string(),
  issue: z.string(),
  underWarranty: z.boolean(),
  technician: z.string(),
  openedAt: z.string(),
  status: z.enum(ADMIN_SAV_STATUSES),
});
export type AdminSavTicket = z.infer<typeof adminSavTicketSchema>;

export const adminSavMetaSchema = z.object({
  total: z.number(),
  open: z.number(),
  underWarranty: z.number(),
  ready: z.number(),
});
export type AdminSavMeta = z.infer<typeof adminSavMetaSchema>;

/* ---------- Livraisons ---------- */

export const adminDeliveryZoneSchema = z.object({
  id: z.string(),
  region: z.string(),
  zoneLabel: z.string(),
  etaText: z.string(),
  standardFeeXof: z.number(),
  expressFeeXof: z.number(),
  expressAvailable: z.boolean(),
  freeShippingThresholdXof: z.number(),
});
export type AdminDeliveryZone = z.infer<typeof adminDeliveryZoneSchema>;

export const adminDeliveryMetaSchema = z.object({
  total: z.number(),
  expressZones: z.number(),
  todayDeliveries: z.number(),
  onTimeRate: z.number(),
  pickups: z.number(),
  collectedFeesXof: z.number(),
});
export type AdminDeliveryMeta = z.infer<typeof adminDeliveryMetaSchema>;

/* ---------- Avis clients ---------- */

export const ADMIN_REVIEW_STATUSES = ["PENDING", "PUBLISHED", "HIDDEN"] as const;

export const adminReviewSchema = z.object({
  id: z.string(),
  author: z.string(),
  productName: z.string(),
  rating: z.number(),
  excerpt: z.string(),
  createdAt: z.string(),
  status: z.enum(ADMIN_REVIEW_STATUSES),
});
export type AdminReview = z.infer<typeof adminReviewSchema>;

export const adminReviewsMetaSchema = z.object({
  total: z.number(),
  pending: z.number(),
  published: z.number(),
  average: z.number(),
  distribution: z.array(z.object({ note: z.number(), count: z.number() })),
});
export type AdminReviewsMeta = z.infer<typeof adminReviewsMetaSchema>;

/* ---------- Performance ---------- */

export const adminPerformanceSchema = z.object({
  months: z.array(
    z.object({
      month: z.string(),
      revenueXof: z.number(),
      orders: z.number(),
      averageBasketXof: z.number(),
      marginRate: z.number(),
      targetXof: z.number(),
      gapPercent: z.number(),
    }),
  ),
  channels: z.array(
    z.object({ channel: z.string(), revenueXof: z.number(), share: z.number(), trend: z.string() }),
  ),
  categories: z.array(
    z.object({
      category: z.string(),
      revenueXof: z.number(),
      marginRate: z.number(),
      trend: z.string(),
    }),
  ),
});
export type AdminPerformance = z.infer<typeof adminPerformanceSchema>;

export const adminPerformanceMetaSchema = z.object({
  summary: z.object({
    revenueXof: z.number(),
    orders: z.number(),
    targetXof: z.number(),
    averageBasketXof: z.number(),
    marginRate: z.number(),
    targetGapPercent: z.number(),
  }),
});
export type AdminPerformanceMeta = z.infer<typeof adminPerformanceMetaSchema>;

/* ---------- Statistiques ---------- */

export const adminStatisticsSchema = z.object({
  categorySales: z.array(z.object({ category: z.string(), revenueXof: z.number() })),
  payments: z.array(z.object({ method: z.string(), share: z.number() })),
  traffic: z.array(z.object({ source: z.string(), share: z.number(), trend: z.string() })),
  topProducts: z.array(
    z.object({
      rank: z.number(),
      name: z.string(),
      units: z.number(),
      revenueXof: z.number(),
      marginRate: z.number(),
    }),
  ),
});
export type AdminStatistics = z.infer<typeof adminStatisticsSchema>;

/* ---------- Publicité et pop-ups ---------- */

const adminCampaignStatus = z.enum(["RUNNING", "SCHEDULED", "ARCHIVED"]);

export const adminAdsSchema = z.object({
  ads: z.array(
    z.object({
      id: z.string(),
      name: z.string(),
      placement: z.string(),
      format: z.string(),
      period: z.string(),
      impressions: z.number(),
      clicks: z.number(),
      status: adminCampaignStatus,
    }),
  ),
  popups: z.array(
    z.object({
      id: z.string(),
      name: z.string(),
      event: z.string(),
      trigger: z.string(),
      pages: z.string(),
      period: z.string(),
      views: z.number(),
      conversionRate: z.number(),
      status: adminCampaignStatus,
    }),
  ),
});
export type AdminAds = z.infer<typeof adminAdsSchema>;

export const adminAdsMetaSchema = z.object({
  running: z.number(),
  impressions: z.number(),
  clicks: z.number(),
  clickRate: z.number(),
  popupsScheduled: z.number(),
});
export type AdminAdsMeta = z.infer<typeof adminAdsMetaSchema>;

/* ---------- Notifications clients ---------- */

export const ADMIN_NOTIFICATION_CHANNELS = ["WHATSAPP", "SMS", "EMAIL", "PUSH"] as const;

export const adminNotificationSchema = z.object({
  id: z.string(),
  name: z.string(),
  channel: z.enum(ADMIN_NOTIFICATION_CHANNELS),
  segment: z.string(),
  scheduledAt: z.string(),
  recipients: z.number(),
  readRate: z.number().nullable(),
  clickRate: z.number().nullable(),
  status: z.enum(["SENT", "SCHEDULED", "AUTOMATIC", "DRAFT"]),
});
export type AdminNotification = z.infer<typeof adminNotificationSchema>;

export const adminNotificationsSchema = z.object({
  campaigns: z.array(adminNotificationSchema),
  segments: z.array(z.string()),
});
export type AdminNotifications = z.infer<typeof adminNotificationsSchema>;

export const adminNotificationsMetaSchema = z.object({
  sentRecipients: z.number(),
  scheduled: z.number(),
  automatic: z.number(),
});
export type AdminNotificationsMeta = z.infer<typeof adminNotificationsMetaSchema>;

export const adminNotificationFormSchema = z.object({
  name: z.string().min(3, "Donnez un nom d’au moins 3 caractères."),
  channel: z.enum(ADMIN_NOTIFICATION_CHANNELS),
  segment: z.string().min(1, "Choisissez un segment de clients."),
  scheduledAt: z.string(),
  message: z.string().min(10, "Le message doit faire au moins 10 caractères."),
});
export type AdminNotificationFormValues = z.infer<typeof adminNotificationFormSchema>;

/* ---------- Chatbot ---------- */

export const adminChatbotSchema = z.object({
  scenarios: z.array(
    z.object({
      id: z.string(),
      intent: z.string(),
      triggers: z.string(),
      action: z.string(),
      enabled: z.boolean(),
    }),
  ),
  kpis: z.object({
    conversationsOffHours: z.number(),
    qualifiedLeads: z.number(),
    autoResolutionRate: z.number(),
    averageResponseSeconds: z.number(),
  }),
});
export type AdminChatbot = z.infer<typeof adminChatbotSchema>;

/* ---------- Utilisateurs, droits et paramètres ---------- */

export const ADMIN_USER_ROLES = [
  "ADMIN",
  "CATALOG",
  "SALES",
  "SUPPORT",
  "DELIVERY",
  "ACCOUNTING",
] as const;
export const ADMIN_USER_STATUSES = ["ACTIVE", "SUSPENDED", "INVITED"] as const;

export const adminUserSchema = z.object({
  id: z.string(),
  name: z.string(),
  email: z.string(),
  phone: z.string(),
  role: z.enum(ADMIN_USER_ROLES),
  site: z.string(),
  lastLoginAt: z.string(),
  twoFactor: z.boolean(),
  status: z.enum(ADMIN_USER_STATUSES),
});
export type AdminUser = z.infer<typeof adminUserSchema>;

export const adminUsersMetaSchema = z.object({
  total: z.number(),
  active: z.number(),
  admins: z.number(),
  twoFactor: z.number(),
  suspended: z.number(),
});
export type AdminUsersMeta = z.infer<typeof adminUsersMetaSchema>;

export const adminSettingsSchema = z.object({
  settings: z.object({
    currency: z.string(),
    displayedCurrencies: z.string(),
    languages: z.string(),
    vatRate: z.number(),
    freeShippingThresholdXof: z.number(),
    withdrawalDays: z.number(),
  }),
  integrations: z.array(
    z.object({ name: z.string(), status: z.enum(["CONNECTED", "TEST"]), detail: z.string() }),
  ),
  permissions: z.array(
    z.object({
      module: z.string(),
      levels: z.record(z.string(), z.enum(["FULL", "READ", "NONE"])),
    }),
  ),
});
export type AdminSettingsBundle = z.infer<typeof adminSettingsSchema>;

export const adminSettingsFormSchema = z.object({
  vatRate: z.coerce.number().min(0, "TVA entre 0 et 40 %.").max(40, "TVA entre 0 et 40 %."),
  freeShippingThresholdXof: z.coerce.number().min(0, "Montant positif attendu."),
  withdrawalDays: z.coerce.number().min(7, "La loi sénégalaise impose 7 jours minimum."),
  displayedCurrencies: z.string(),
  languages: z.string(),
});
export type AdminSettingsFormValues = z.infer<typeof adminSettingsFormSchema>;

/* ---------- Journal d'activité ---------- */

export const adminActivitySchema = z.object({ at: z.string(), who: z.string(), text: z.string() });
export type AdminActivity = z.infer<typeof adminActivitySchema>;
