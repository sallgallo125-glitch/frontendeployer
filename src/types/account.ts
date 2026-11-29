/**
 * Contrat BFF ↔ front pour les comptes clients (routes /api/v1/auth/* et
 * /api/v1/customer/*). Le BFF convertit les champs de l'ERP sans les recalculer.
 * Types uniquement : ce fichier est partagé par src/server et le front.
 */
import type { RegionCode } from "./delivery";

export interface AccountConsents {
  sms: boolean;
  email: boolean;
  whatsapp: boolean;
}

export interface AccountProfile {
  id: string;
  firstName: string;
  lastName: string;
  /** Format E.164 (`+221770000001`), non modifiable en v1. */
  phone: string;
  email: string | null;
  city: string;
  consents: AccountConsents;
  phoneVerified: boolean;
  createdAt: string;
}

/** Réponse de connexion, d'inscription et de GET /api/v1/auth/session. */
export interface AccountSession {
  user: AccountProfile | null;
}

export interface LoginRequest {
  /** Téléphone ou e-mail. */
  identifier: string;
  password: string;
}

export interface RegisterRequest {
  firstName: string;
  lastName: string;
  phone: string;
  email?: string | undefined;
  password: string;
  city: string;
  consents?: AccountConsents | undefined;
}

export interface UpdateProfileRequest {
  firstName?: string | undefined;
  lastName?: string | undefined;
  email?: string | null | undefined;
  city?: string | undefined;
  consents?: AccountConsents | undefined;
}

export interface ChangePasswordRequest {
  currentPassword: string;
  newPassword: string;
}

/** Adresse du carnet du client (10 au plus, une par défaut). */
export interface AccountAddress {
  id: string;
  label: string | null;
  recipient: string;
  phone: string;
  region: RegionCode;
  /** Zone tarifée choisie ; null si le tarif de la région s'applique. */
  deliveryZone: { code: string; name: string } | null;
  city: string;
  /** Commune ou quartier. */
  district: string;
  /** Rue, numéro, bâtiment. */
  street: string;
  instructions: string | null;
  isDefault: boolean;
}

/**
 * Ajout (POST) : `city`, `district` et `street` requis. Modification (PATCH) :
 * tout est facultatif ; `deliveryZoneCode: null` retire la zone.
 * `isDefault: false` est sans effet : on choisit une autre adresse par défaut.
 */
export interface AddressRequest {
  label?: string | null | undefined;
  recipient?: string | undefined;
  phone?: string | undefined;
  region?: RegionCode | undefined;
  deliveryZoneCode?: string | null | undefined;
  city?: string | undefined;
  district?: string | undefined;
  street?: string | undefined;
  instructions?: string | null | undefined;
  isDefault?: boolean | undefined;
}
