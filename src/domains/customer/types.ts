/** Modèles du domaine customer — alignés sur 02_API_CONTRACTS.md §4 et §7. */
import type {
  AccountAddress,
  AccountProfile,
  AddressRequest,
  ChangePasswordRequest,
  UpdateProfileRequest,
} from "@/types/account";

/** Profil du client : contrat BFF ↔ front (src/types/account.ts). */
export type CustomerProfile = AccountProfile;

/** Adresse du carnet : contrat BFF ↔ front (src/types/account.ts). */
export type CustomerAddress = AccountAddress;
export type AddressPayload = AddressRequest;

export interface CustomerReview {
  id: string;
  productId: string;
  productName: string;
  productSlug: string;
  rating: number;
  comment: string;
  status: "PUBLISHED" | "PENDING";
  createdAt: string;
}

export interface Favorite {
  productId: string;
  slug: string;
  name: string;
  salePriceXof: number;
  imageUrl: string;
}

export interface SupportTicket {
  id: string;
  reference: string;
  subject: string;
  productName: string;
  status: "OPEN" | "IN_PROGRESS" | "RESOLVED" | "CLOSED";
  createdAt: string;
  updatedAt: string;
}

/** Le téléphone ne se modifie pas en v1 (contrat ERP). */
export type UpdateProfilePayload = UpdateProfileRequest;
export type ChangePasswordPayload = ChangePasswordRequest;
