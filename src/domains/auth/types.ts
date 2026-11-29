/** Modèles du domaine auth — contrat BFF ↔ front dans src/types/account.ts. */
import type { AccountProfile, LoginRequest, RegisterRequest } from "@/types/account";

/** Rôles renvoyés par le backend simulé (aucun rôle inventé côté frontend). */
export type AuthRole = "CUSTOMER" | "ADMIN" | "RESELLER";

/**
 * Utilisateur connecté. `role` n'existe que dans les mocks (admin, revendeur) :
 * le canal e-commerce de l'ERP ne connaît que des clients.
 */
export type AuthUser = Pick<AccountProfile, "id" | "firstName" | "lastName" | "email" | "phone"> &
  Partial<Omit<AccountProfile, "id" | "firstName" | "lastName" | "email" | "phone">> & {
    role?: AuthRole;
  };

export interface AuthSession {
  user: AuthUser | null;
  /** Mocks MSW uniquement : avec le BFF, la session voyage dans un cookie httpOnly. */
  token?: string;
}

export type LoginPayload = LoginRequest;
export type RegisterPayload = RegisterRequest;

export interface ForgotPasswordPayload {
  email: string;
}
