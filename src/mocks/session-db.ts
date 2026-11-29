import type { AccountConsents, AccountProfile } from "@/types/account";
/**
 * "Base de données" en mémoire des mocks.
 * Aucune persistance : tout disparaît au rechargement de la page, exactement
 * comme une session serveur qu'on ne stocke pas côté navigateur.
 */

import {
  customerAddressesFixture,
  customerProfileFixture,
  customerReviewsFixture,
  favoritesFixture,
  supportTicketsFixture,
  type CustomerAddressFixture,
  type CustomerProfileFixture,
  type CustomerReviewFixture,
  type FavoriteFixture,
  type SupportTicketFixture,
} from "./fixtures/customer";
import { ordersFixture, type OrderFixture } from "./fixtures/orders";
import {
  resellerAccountFixture,
  resellerCreditLineFixture,
  resellerInvoicesFixture,
  resellerOrdersFixture,
  resellerProfileFixture,
  type ResellerCartItemFixture,
  type ResellerCreditLineFixture,
  type ResellerInvoiceFixture,
  type ResellerOrderFixture,
  type ResellerProfileFixture,
} from "./fixtures/reseller";

/**
 * Rôles de la session simulée : ADMIN (12_OUT_OF_SCOPE_DOMAINS.md §7) et
 * RESELLER (§5, compte B2B revendeur). Aucun autre rôle n'est inventé.
 */
export type MockRole = "CUSTOMER" | "ADMIN" | "RESELLER";

export interface MockUser extends CustomerProfileFixture {
  password: string;
  role: MockRole;
  /** Champs du contrat comptes (src/types/account.ts), facultatifs sur les fixtures. */
  city?: string;
  consents?: AccountConsents;
}

interface MockDb {
  users: MockUser[];
  sessions: Map<string, string>; // token -> userId
  addresses: CustomerAddressFixture[];
  reviews: CustomerReviewFixture[];
  favorites: FavoriteFixture[];
  tickets: SupportTicketFixture[];
  orders: OrderFixture[];
  resetTokens: Map<string, string>; // token -> email
  /* ---------- Domaine revendeur (simulation, §5 hors périmètre) ---------- */
  resellerProfile: ResellerProfileFixture;
  resellerOrders: ResellerOrderFixture[];
  resellerInvoices: ResellerInvoiceFixture[];
  resellerCreditLine: ResellerCreditLineFixture;
  /** Demandes de ligne de crédit : toujours PENDING, jamais approuvées ici. */
  resellerCreditRequests: { id: string; status: "PENDING" }[];
  /** Paniers mockés : cartId → lignes (le panier revendeur a son propre id). */
  carts: Map<string, ResellerCartItemFixture[]>;
}

export const db: MockDb = {
  users: [
    // Le compte de démonstration porte le rôle ADMIN : il sert aussi à la démo
    // de l'espace d'administration simulé.
    { ...customerProfileFixture, password: "demo1234", role: "ADMIN" },
    // Compte revendeur de démonstration : même page de connexion, rôle différent.
    { ...resellerAccountFixture, password: "revendeur1234", role: "RESELLER" },
  ],
  sessions: new Map(),
  addresses: [...customerAddressesFixture],
  reviews: [...customerReviewsFixture],
  favorites: [...favoritesFixture],
  tickets: [...supportTicketsFixture],
  orders: [...ordersFixture],
  resetTokens: new Map(),
  resellerProfile: { ...resellerProfileFixture },
  resellerOrders: [...resellerOrdersFixture],
  resellerInvoices: [...resellerInvoicesFixture],
  resellerCreditLine: {
    ...resellerCreditLineFixture,
    installments: [...resellerCreditLineFixture.installments],
  },
  resellerCreditRequests: [],
  carts: new Map(),
};

export function newId(prefix: string) {
  return `${prefix}-${Math.random().toString(36).slice(2, 10)}`;
}

export function createSession(userId: string) {
  const token = `mock-session-${Math.random().toString(36).slice(2)}${Date.now().toString(36)}`;
  db.sessions.set(token, userId);
  return token;
}

export function readToken(request: Request): string | null {
  const header = request.headers.get("authorization");
  if (!header?.startsWith("Bearer ")) return null;
  return header.slice(7).trim() || null;
}

/** Retourne l'utilisateur de la session, ou null si la requête n'est pas authentifiée. */
export function currentUser(request: Request): MockUser | null {
  const token = readToken(request);
  if (!token) return null;
  const userId = db.sessions.get(token);
  if (!userId) return null;
  return db.users.find((u) => u.id === userId) ?? null;
}

/** Profil au format du contrat comptes (comme le BFF), plus le rôle propre aux mocks. */
export function accountProfile(user: MockUser): AccountProfile & { role: MockRole } {
  return {
    id: user.id,
    firstName: user.firstName,
    lastName: user.lastName,
    phone: user.phone,
    email: user.email || null,
    city: user.city ?? "Dakar",
    consents: user.consents ?? { sms: false, email: false, whatsapp: false },
    phoneVerified: false,
    createdAt: "2026-01-15T10:00:00.000Z",
    role: user.role,
  };
}

export function publicUser(user: MockUser): Omit<MockUser, "password"> {
  const { password: _password, ...rest } = user;
  return rest;
}
