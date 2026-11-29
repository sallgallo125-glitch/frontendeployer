import { apiClient } from "@/lib/api-client";

import type { AuthSession, ForgotPasswordPayload, LoginPayload, RegisterPayload } from "./types";

interface Envelope<T> {
  data: T;
}

export const authApi = {
  /** Session en cours (cookie BFF ou jeton mock) ; `user: null` si personne n'est connecté. */
  session: () =>
    apiClient.get<Envelope<AuthSession>>("/v1/auth/session").then((response) => response.data),

  login: (payload: LoginPayload) =>
    apiClient
      .post<Envelope<AuthSession>>("/v1/auth/login", payload)
      .then((response) => response.data),

  register: (payload: RegisterPayload) =>
    apiClient
      .post<Envelope<AuthSession>>("/v1/auth/register", payload)
      .then((response) => response.data),

  logout: () =>
    apiClient
      .post<Envelope<{ status: string }>>("/v1/auth/logout")
      .then((response) => response.data),

  forgotPassword: (payload: ForgotPasswordPayload) =>
    apiClient
      .post<Envelope<{ status: string }>>("/v1/auth/forgot-password", payload)
      .then((response) => response.data),
};
