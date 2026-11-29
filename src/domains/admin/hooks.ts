import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { adminApi } from "./api";
import type { AdminArticleFormValues, AdminBannerFormValues, AdminFaqFormValues } from "./schemas";

export const adminKeys = {
  session: ["admin", "session"] as const,
  dashboard: ["admin", "dashboard"] as const,
  customers: (q: string, status: string) => ["admin", "customers", q, status] as const,
  customer: (id: string) => ["admin", "customer", id] as const,
  articles: ["admin", "content", "blog"] as const,
  faqs: ["admin", "content", "faqs"] as const,
  banners: ["admin", "marketing", "banners"] as const,
  resellers: (status: string) => ["admin", "marketing", "resellers", status] as const,
  brandPages: ["admin", "catalog", "brand-pages"] as const,
};

export function useAdminBrandPages() {
  return useQuery({ queryKey: adminKeys.brandPages, queryFn: adminApi.listBrandPages });
}

/** Session admin : 401 sans session, 403 si le compte n'est pas administrateur. */
export function useAdminSession() {
  return useQuery({
    queryKey: adminKeys.session,
    queryFn: adminApi.getSession,
    retry: false,
    staleTime: 60_000,
  });
}

export function useAdminDashboard() {
  return useQuery({ queryKey: adminKeys.dashboard, queryFn: adminApi.getDashboard });
}

export function useAdminCustomers(q: string, status: string) {
  return useQuery({
    queryKey: adminKeys.customers(q, status),
    queryFn: () => adminApi.listCustomers({ q, status }),
  });
}

export function useAdminCustomer(id: string) {
  return useQuery({ queryKey: adminKeys.customer(id), queryFn: () => adminApi.getCustomer(id) });
}

export function useAdminArticles() {
  return useQuery({ queryKey: adminKeys.articles, queryFn: adminApi.listArticles });
}

export function useCreateArticle() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (values: AdminArticleFormValues) => adminApi.createArticle(values),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: adminKeys.articles });
      void queryClient.invalidateQueries({ queryKey: adminKeys.dashboard });
    },
  });
}

export function useAdminFaqs() {
  return useQuery({ queryKey: adminKeys.faqs, queryFn: adminApi.listFaqs });
}

export function useCreateFaq() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (values: AdminFaqFormValues) => adminApi.createFaq(values),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: adminKeys.faqs });
      void queryClient.invalidateQueries({ queryKey: adminKeys.dashboard });
    },
  });
}

export function useAdminBanners() {
  return useQuery({ queryKey: adminKeys.banners, queryFn: adminApi.listBanners });
}

export function useCreateBanner() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (values: AdminBannerFormValues) => adminApi.createBanner(values),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: adminKeys.banners });
      void queryClient.invalidateQueries({ queryKey: adminKeys.dashboard });
    },
  });
}

export function useToggleBanner() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: { id: string; active: boolean }) =>
      adminApi.toggleBanner(input.id, input.active),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: adminKeys.banners });
      void queryClient.invalidateQueries({ queryKey: adminKeys.dashboard });
    },
  });
}

export function useAdminResellerApplications(status: string) {
  return useQuery({
    queryKey: adminKeys.resellers(status),
    queryFn: () => adminApi.listResellerApplications(status),
  });
}

export function useUpdateResellerApplication() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: { id: string; status: string }) =>
      adminApi.updateResellerApplication(input.id, input.status),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["admin", "marketing", "resellers"] });
      void queryClient.invalidateQueries({ queryKey: adminKeys.dashboard });
    },
  });
}
