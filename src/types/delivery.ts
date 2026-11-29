/**
 * Contrat BFF ↔ front des options de livraison (GET /api/v1/delivery/options).
 * Régions, zones, frais et boutiques viennent de l'ERP : jamais de grille codée
 * en dur dans le site. Types uniquement.
 */

export type RegionCode =
  | "DAKAR"
  | "DIOURBEL"
  | "FATICK"
  | "KAFFRINE"
  | "KAOLACK"
  | "KEDOUGOU"
  | "KOLDA"
  | "LOUGA"
  | "MATAM"
  | "SAINT_LOUIS"
  | "SEDHIOU"
  | "TAMBACOUNDA"
  | "THIES"
  | "ZIGUINCHOR";

export type DeliveryMode = "LIVRAISON_DOMICILE" | "RETRAIT_BOUTIQUE";
export type PaymentMode = "A_LA_LIVRAISON" | "EN_BOUTIQUE" | "EN_LIGNE";

export interface DeliveryModeOption {
  code: DeliveryMode;
  name: string;
  description: string;
  /** Montant unique (0 au retrait) ; null à domicile : frais par région ou zone. */
  feeXof: number | null;
  /** Vrai si certaines destinations ont des frais fixés seulement à la confirmation. */
  feeToConfirm: boolean;
  acceptedPaymentModes: PaymentMode[];
}

export interface DeliveryRegion {
  code: RegionCode;
  name: string;
  /** Région proposée d'office (Dakar). */
  isDefault: boolean;
  /** Frais sans zone choisie ; null : à confirmer par téléphone. */
  feeXof: number | null;
  minDays: number;
  maxDays: number;
  hasZones: boolean;
}

export interface DeliveryZone {
  code: string;
  name: string;
  region: RegionCode;
  /** null : à confirmer par téléphone. */
  feeXof: number | null;
  minDays: number;
  maxDays: number;
}

export interface PickupStore {
  id: string;
  code: string;
  name: string;
  address: string;
  city: string;
  phone: string | null;
  openingHours: string;
  preparationHours: number;
}

export interface DeliveryOptions {
  modes: DeliveryModeOption[];
  /** Région par défaut en tête, puis ordre alphabétique (ordre de l'ERP). */
  regions: DeliveryRegion[];
  zones: DeliveryZone[];
  stores: PickupStore[];
}
