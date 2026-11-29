/**
 * Modèles du domaine b2b — alignés sur 12_OUT_OF_SCOPE_DOMAINS.md §3
 * et 02_API_CONTRACTS.md. Aucun champ inventé au-delà des contrats.
 */

/** Réponse de POST /v1/organizations. */
export interface OrganizationReceipt {
  id: string;
  name: string;
  /** Le contrat ne prévoit que PENDING à la création. */
  status: string;
}

/** Réponse de POST /v1/quote-requests. */
export interface QuoteRequestReceipt {
  id: string;
  status: string;
}

/** Élément de GET /v1/organizations/:id/quotes. */
export interface QuoteSummary {
  id: string;
  quoteNumber: string;
  status: string;
  totalXof: number;
  validUntil: string;
}

/** Ligne de devis (GET /v1/quotes/:id). */
export interface QuoteItem {
  description: string;
  quantity: number;
  unitPriceXof: number;
  totalXof: number;
}

/** Réponse de GET /v1/quotes/:id. */
export interface QuoteDetail {
  id: string;
  quoteNumber: string;
  status: string;
  items: QuoteItem[];
  subtotalXof: number;
  discountXof: number;
  taxXof: number;
  totalXof: number;
  paymentTermsDays: number;
  validUntil: string;
  /** Reste `null` en phase frontend-only : aucun PDF signé généré. */
  signedDocumentPath: string | null;
}

/** Formes juridiques proposées dans le formulaire (choix d'interface). */
export const ORGANIZATION_TYPES = [
  "SARL",
  "SA",
  "GIE",
  "ONG / Association",
  "Administration publique",
  "Autre",
] as const;

export type OrganizationType = (typeof ORGANIZATION_TYPES)[number];

/** Natures de demande de devis (choix d'interface). */
export const QUOTE_REQUEST_TYPES = [
  "Équipement informatique",
  "Parc de smartphones",
  "Réseau et connectivité",
  "Vidéosurveillance et sécurité",
  "Impression et bureautique",
  "Autre besoin",
] as const;

export type QuoteRequestType = (typeof QUOTE_REQUEST_TYPES)[number];

/** Libellés d'affichage des statuts de devis. */
export const QUOTE_STATUS_LABELS: Record<string, string> = {
  OPEN: "Demande ouverte",
  SENT: "Devis envoyé",
  ACCEPTED: "Devis accepté",
  EXPIRED: "Devis expiré",
  REJECTED: "Devis refusé",
};
