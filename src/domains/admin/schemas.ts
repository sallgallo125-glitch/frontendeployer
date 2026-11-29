import { z } from "zod";

/**
 * Schémas du domaine admin (périmètre Dev B).
 * Les formes reflètent strictement les réponses des endpoints
 * `/api/v1/admin/…` décrits dans `12_OUT_OF_SCOPE_DOMAINS.md` §7.
 */

/* ---------- Session ---------- */

export const adminSessionSchema = z.object({
  id: z.string(),
  firstName: z.string(),
  lastName: z.string(),
  email: z.string(),
  role: z.literal("ADMIN"),
});
export type AdminSession = z.infer<typeof adminSessionSchema>;

/* ---------- Dashboard ---------- */

export const adminDashboardSchema = z.object({
  kpis: z.object({
    revenueXof: z.number(),
    ordersCount: z.number(),
    customersCount: z.number(),
    averageBasketXof: z.number(),
  }),
  content: z.object({ articlesCount: z.number(), faqsCount: z.number() }),
  loyalty: z.object({
    tiersCount: z.number(),
    rewardsCount: z.number(),
    referrerPoints: z.number(),
  }),
  giftCards: z.object({
    total: z.number(),
    pending: z.number(),
    outstandingBalanceXof: z.number(),
  }),
  marketing: z.object({ bannersCount: z.number(), activeBannersCount: z.number() }),
  resellers: z.object({ total: z.number(), pending: z.number() }),
  recentCustomers: z.array(
    z.object({
      id: z.string(),
      firstName: z.string(),
      lastName: z.string(),
      city: z.string(),
      createdAt: z.string(),
      totalSpentXof: z.number(),
    }),
  ),
});
export type AdminDashboard = z.infer<typeof adminDashboardSchema>;

/* ---------- Clients ---------- */

export const adminCustomerSchema = z.object({
  id: z.string(),
  firstName: z.string(),
  lastName: z.string(),
  email: z.string(),
  phone: z.string(),
  city: z.string(),
  status: z.enum(["ACTIVE", "INACTIVE"]),
  loyaltyTierCode: z.enum(["BLEU", "SILVER", "GOLD", "PLATINUM"]),
  loyaltyPoints: z.number(),
  ordersCount: z.number(),
  totalSpentXof: z.number(),
  createdAt: z.string(),
  lastOrderAt: z.string().nullable(),
});
export type AdminCustomer = z.infer<typeof adminCustomerSchema>;

/* ---------- Contenu ---------- */

export const adminArticleSchema = z.object({
  id: z.string(),
  slug: z.string(),
  title: z.string(),
  excerpt: z.string(),
  coverUrl: z.string(),
  publishedAt: z.string(),
  category: z.string(),
  readingMinutes: z.number(),
});
export type AdminArticle = z.infer<typeof adminArticleSchema>;

export const adminFaqSchema = z.object({
  id: z.string(),
  category: z.string(),
  question: z.string(),
  answer: z.string(),
});
export type AdminFaq = z.infer<typeof adminFaqSchema>;

export const adminArticleFormSchema = z.object({
  title: z.string().trim().min(5, { message: "Titre trop court (5 caractères minimum)." }),
  excerpt: z.string().trim().min(20, { message: "Résumé trop court (20 caractères minimum)." }),
  category: z.string().trim().min(2, { message: "Indiquez une catégorie." }),
  readingMinutes: z.coerce
    .number({ message: "Indiquez un temps de lecture." })
    .int({ message: "Nombre entier attendu." })
    .min(1, { message: "1 minute minimum." })
    .max(60, { message: "60 minutes maximum." }),
});
export type AdminArticleFormValues = z.infer<typeof adminArticleFormSchema>;

export const adminFaqFormSchema = z.object({
  category: z.string().trim().min(2, { message: "Indiquez une catégorie." }),
  question: z.string().trim().min(10, { message: "Question trop courte." }),
  answer: z.string().trim().min(20, { message: "Réponse trop courte." }),
});
export type AdminFaqFormValues = z.infer<typeof adminFaqFormSchema>;

/* ---------- Marketing ---------- */

export const ADMIN_BANNER_POSITIONS = ["HOME_HERO", "HOME_STRIP", "CATEGORY"] as const;

export const adminBannerSchema = z.object({
  id: z.string(),
  title: z.string(),
  imageUrl: z.string(),
  linkUrl: z.string(),
  position: z.enum(ADMIN_BANNER_POSITIONS),
  active: z.boolean(),
  startsAt: z.string(),
  endsAt: z.string(),
});
export type AdminBanner = z.infer<typeof adminBannerSchema>;

export const adminBannerFormSchema = z.object({
  title: z.string().trim().min(5, { message: "Titre trop court." }),
  imageUrl: z
    .string()
    .trim()
    .regex(/^https?:\/\//, { message: "URL d'image invalide (http/https)." }),
  linkUrl: z.string().trim().startsWith("/", { message: "Lien interne attendu (ex : /boutique)." }),
  position: z.enum(ADMIN_BANNER_POSITIONS),
  active: z.boolean(),
});
export type AdminBannerFormValues = z.infer<typeof adminBannerFormSchema>;

/* ---------- Revendeurs ---------- */

export const ADMIN_RESELLER_STATUSES = ["PENDING", "APPROVED", "REJECTED"] as const;

export const adminResellerApplicationSchema = z.object({
  id: z.string(),
  companyName: z.string(),
  contactName: z.string(),
  email: z.string(),
  phone: z.string(),
  city: z.string(),
  targetCategory: z.string(),
  estimatedMonthlyVolumeXof: z.number(),
  status: z.enum(ADMIN_RESELLER_STATUSES),
  createdAt: z.string(),
});
export type AdminResellerApplication = z.infer<typeof adminResellerApplicationSchema>;

/* ---------- Pages marques (suivi SEO) ---------- */

export const ADMIN_BRAND_PAGE_STATUSES = ["READY", "TO_ENRICH"] as const;

export const adminBrandPageSchema = z.object({
  id: z.string(),
  name: z.string(),
  slug: z.string(),
  url: z.string(),
  seoTitle: z.string().nullable(),
  productCount: z.number(),
  missing: z.array(z.string()),
  status: z.enum(ADMIN_BRAND_PAGE_STATUSES),
});
export type AdminBrandPage = z.infer<typeof adminBrandPageSchema>;
