import { apiClient } from "@/lib/api-client";

import type {
  CustomerAddress,
  CustomerProfile,
  CustomerReview,
  Favorite,
  SupportTicket,
  UpdateProfilePayload,
  ChangePasswordPayload,
  AddressPayload,
} from "./types";
import type { AccountSession } from "@/types/account";

interface Envelope<T> {
  data: T;
}

export const customerApi = {
  getProfile: () =>
    apiClient.get<Envelope<CustomerProfile>>("/v1/customer/profile").then((r) => r.data),

  updateProfile: (payload: UpdateProfilePayload) =>
    apiClient.patch<Envelope<CustomerProfile>>("/v1/customer/profile", payload).then((r) => r.data),

  /** Le BFF remplace alors les jetons de la session ; le cookie ne change pas. */
  changePassword: (payload: ChangePasswordPayload) =>
    apiClient.patch<Envelope<AccountSession>>("/v1/customer/password", payload).then((r) => r.data),

  getAddresses: () =>
    apiClient.get<Envelope<CustomerAddress[]>>("/v1/customer/addresses").then((r) => r.data),

  addAddress: (payload: AddressPayload) =>
    apiClient
      .post<Envelope<CustomerAddress>>("/v1/customer/addresses", payload)
      .then((r) => r.data),

  updateAddress: (id: string, payload: AddressPayload) =>
    apiClient
      .patch<Envelope<CustomerAddress>>(`/v1/customer/addresses/${encodeURIComponent(id)}`, payload)
      .then((r) => r.data),

  deleteAddress: (id: string) =>
    apiClient
      .delete<Envelope<{ status: string }>>(`/v1/customer/addresses/${encodeURIComponent(id)}`)
      .then((r) => r.data),

  getReviews: () =>
    apiClient.get<Envelope<CustomerReview[]>>("/v1/customer/reviews").then((r) => r.data),

  getSupportTickets: () =>
    apiClient.get<Envelope<SupportTicket[]>>("/v1/customer/support-tickets").then((r) => r.data),

  getFavorites: () => apiClient.get<Envelope<Favorite[]>>("/v1/favorites").then((r) => r.data),

  removeFavorite: (productId: string) =>
    apiClient.delete<Envelope<Favorite[]>>(`/v1/favorites/${productId}`).then((r) => r.data),
};
