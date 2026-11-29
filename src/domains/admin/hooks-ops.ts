import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { adminOpsApi } from "./api-ops";
import type { AdminNotificationFormValues, AdminSettingsFormValues } from "./schemas-ops";

export const adminOpsKeys = {
  orders: (status: string, q: string) => ["admin", "orders", status, q] as const,
  inventory: (q: string, category: string, state: string) =>
    ["admin", "inventory", q, category, state] as const,
  categories: ["admin", "catalog", "categories"] as const,
  savTickets: (status: string) => ["admin", "sav", status] as const,
  deliveryZones: ["admin", "delivery", "zones"] as const,
  reviews: (status: string) => ["admin", "reviews", status] as const,
  performance: ["admin", "performance"] as const,
  statistics: ["admin", "statistics"] as const,
  ads: ["admin", "marketing", "ads"] as const,
  notifications: ["admin", "notifications"] as const,
  chatbot: ["admin", "chatbot"] as const,
  users: (q: string, role: string) => ["admin", "users", q, role] as const,
  settings: ["admin", "settings"] as const,
  activity: ["admin", "activity"] as const,
};

/* ---------- Commandes ---------- */

export function useAdminOrders(status: string, q: string) {
  return useQuery({
    queryKey: adminOpsKeys.orders(status, q),
    queryFn: () => adminOpsApi.listOrders({ status, q }),
  });
}

export function useUpdateOrderStatus() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, status }: { id: string; status: string }) =>
      adminOpsApi.updateOrderStatus(id, status),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["admin", "orders"] });
    },
  });
}

/* ---------- Produits et stock ---------- */

export function useAdminInventory(q: string, category: string, state: string) {
  return useQuery({
    queryKey: adminOpsKeys.inventory(q, category, state),
    queryFn: () => adminOpsApi.listInventory({ q, category, state }),
  });
}

export function useUpdateStock() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, stock }: { id: string; stock: number }) =>
      adminOpsApi.updateStock(id, stock),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["admin", "inventory"] });
    },
  });
}

/* ---------- Catégories ---------- */

export function useAdminCategories() {
  return useQuery({ queryKey: adminOpsKeys.categories, queryFn: adminOpsApi.listCategories });
}

/* ---------- SAV ---------- */

export function useAdminSavTickets(status: string) {
  return useQuery({
    queryKey: adminOpsKeys.savTickets(status),
    queryFn: () => adminOpsApi.listSavTickets(status),
  });
}

export function useUpdateSavStatus() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, status }: { id: string; status: string }) =>
      adminOpsApi.updateSavStatus(id, status),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["admin", "sav"] });
    },
  });
}

/* ---------- Livraisons ---------- */

export function useAdminDeliveryZones() {
  return useQuery({ queryKey: adminOpsKeys.deliveryZones, queryFn: adminOpsApi.listDeliveryZones });
}

/* ---------- Avis ---------- */

export function useAdminReviews(status: string) {
  return useQuery({
    queryKey: adminOpsKeys.reviews(status),
    queryFn: () => adminOpsApi.listReviews(status),
  });
}

export function useUpdateReviewStatus() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, status }: { id: string; status: string }) =>
      adminOpsApi.updateReviewStatus(id, status),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["admin", "reviews"] });
    },
  });
}

/* ---------- Performance et statistiques ---------- */

export function useAdminPerformance() {
  return useQuery({ queryKey: adminOpsKeys.performance, queryFn: adminOpsApi.getPerformance });
}

export function useAdminStatistics() {
  return useQuery({ queryKey: adminOpsKeys.statistics, queryFn: adminOpsApi.getStatistics });
}

/* ---------- Publicité ---------- */

export function useAdminAds() {
  return useQuery({ queryKey: adminOpsKeys.ads, queryFn: adminOpsApi.getAds });
}

/* ---------- Notifications ---------- */

export function useAdminNotifications() {
  return useQuery({ queryKey: adminOpsKeys.notifications, queryFn: adminOpsApi.getNotifications });
}

export function useCreateNotification() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (values: AdminNotificationFormValues) => adminOpsApi.createNotification(values),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: adminOpsKeys.notifications });
    },
  });
}

/* ---------- Chatbot ---------- */

export function useAdminChatbot() {
  return useQuery({ queryKey: adminOpsKeys.chatbot, queryFn: adminOpsApi.getChatbot });
}

export function useToggleScenario() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, enabled }: { id: string; enabled: boolean }) =>
      adminOpsApi.toggleScenario(id, enabled),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: adminOpsKeys.chatbot });
    },
  });
}

/* ---------- Utilisateurs et paramètres ---------- */

export function useAdminUsers(q: string, role: string) {
  return useQuery({
    queryKey: adminOpsKeys.users(q, role),
    queryFn: () => adminOpsApi.listUsers({ q, role }),
  });
}

export function useUpdateUserStatus() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, status }: { id: string; status: string }) =>
      adminOpsApi.updateUserStatus(id, status),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["admin", "users"] });
    },
  });
}

export function useAdminSettings() {
  return useQuery({ queryKey: adminOpsKeys.settings, queryFn: adminOpsApi.getSettings });
}

export function useUpdateSettings() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (values: AdminSettingsFormValues) => adminOpsApi.updateSettings(values),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: adminOpsKeys.settings });
    },
  });
}

/* ---------- Journal d'activité ---------- */

export function useAdminActivity() {
  return useQuery({ queryKey: adminOpsKeys.activity, queryFn: adminOpsApi.listActivity });
}
