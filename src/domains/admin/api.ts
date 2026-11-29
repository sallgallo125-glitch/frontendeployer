import { apiClient } from "@/lib/api-client";

import {
  adminArticleSchema,
  adminBannerSchema,
  adminBrandPageSchema,
  adminCustomerSchema,
  adminDashboardSchema,
  adminFaqSchema,
  adminResellerApplicationSchema,
  adminSessionSchema,
  type AdminArticleFormValues,
  type AdminBannerFormValues,
  type AdminFaqFormValues,
} from "./schemas";
import { z } from "zod";

interface Envelope<T, M = unknown> {
  data: T;
  meta?: M;
}

/** Toutes les données de l'admin transitent par le réseau (mocké par MSW). */
export const adminApi = {
  getSession: () =>
    apiClient
      .get<Envelope<unknown>>("/v1/admin/session")
      .then((response) => adminSessionSchema.parse(response.data)),

  getDashboard: () =>
    apiClient
      .get<Envelope<unknown>>("/v1/admin/dashboard")
      .then((response) => adminDashboardSchema.parse(response.data)),

  listCustomers: (params: { q?: string; status?: string }) =>
    apiClient
      .get<Envelope<unknown>>("/v1/admin/customers", {
        query: { q: params.q || undefined, status: params.status || undefined },
      })
      .then((response) => z.array(adminCustomerSchema).parse(response.data)),

  getCustomer: (id: string) =>
    apiClient
      .get<Envelope<unknown>>(`/v1/admin/customers/${id}`)
      .then((response) => adminCustomerSchema.parse(response.data)),

  listArticles: () =>
    apiClient
      .get<Envelope<unknown>>("/v1/admin/content/blog")
      .then((response) => z.array(adminArticleSchema).parse(response.data)),

  createArticle: (values: AdminArticleFormValues) =>
    apiClient
      .post<Envelope<unknown>>("/v1/admin/content/blog", values)
      .then((response) => adminArticleSchema.parse(response.data)),

  listFaqs: () =>
    apiClient
      .get<Envelope<unknown>>("/v1/admin/content/faqs")
      .then((response) => z.array(adminFaqSchema).parse(response.data)),

  createFaq: (values: AdminFaqFormValues) =>
    apiClient
      .post<Envelope<unknown>>("/v1/admin/content/faqs", values)
      .then((response) => adminFaqSchema.parse(response.data)),

  listBanners: () =>
    apiClient
      .get<Envelope<unknown>>("/v1/admin/marketing/banners")
      .then((response) => z.array(adminBannerSchema).parse(response.data)),

  createBanner: (values: AdminBannerFormValues) =>
    apiClient
      .post<Envelope<unknown>>("/v1/admin/marketing/banners", values)
      .then((response) => adminBannerSchema.parse(response.data)),

  toggleBanner: (id: string, active: boolean) =>
    apiClient
      .patch<Envelope<unknown>>(`/v1/admin/marketing/banners/${id}`, { active })
      .then((response) => adminBannerSchema.parse(response.data)),

  listResellerApplications: (status?: string) =>
    apiClient
      .get<Envelope<unknown>>("/v1/admin/marketing/reseller-applications", {
        query: { status: status || undefined },
      })
      .then((response) => z.array(adminResellerApplicationSchema).parse(response.data)),

  updateResellerApplication: (id: string, status: string) =>
    apiClient
      .patch<Envelope<unknown>>(`/v1/admin/marketing/reseller-applications/${id}`, { status })
      .then((response) => adminResellerApplicationSchema.parse(response.data)),

  /** Suivi SEO des pages /marque/:slug (statut calculé côté API). */
  listBrandPages: () =>
    apiClient
      .get<Envelope<unknown>>("/v1/admin/catalog/brands")
      .then((response) => z.array(adminBrandPageSchema).parse(response.data)),
};
