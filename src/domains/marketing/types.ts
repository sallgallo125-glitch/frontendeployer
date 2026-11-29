/** Modèles du domaine marketing — programme revendeur. */

/** Avantage mis en avant sur la page « Devenir revendeur ». */
export interface ResellerBenefit {
  id: string;
  icon: string;
  title: string;
  description: string;
}

/** Palier de la grille de remise revendeur. */
export interface ResellerTier {
  id: string;
  volume: string;
  discount: string;
  payment: string;
}

/** Programme revendeur servi par GET /v1/marketing/reseller-program. */
export interface ResellerProgram {
  benefits: ResellerBenefit[];
  tiers: ResellerTier[];
}

/** Réponse de POST /v1/marketing/reseller-applications. */
export interface ResellerApplicationReceipt {
  status: string;
  reference: string;
}

/** Catégories proposées dans le formulaire de candidature (prototype v5). */
export const RESELLER_CATEGORIES = [
  "Informatique",
  "Smartphones",
  "Multimédia",
  "Réseau et connectivité",
  "Sécurité",
  "Électroménager",
] as const;

export type ResellerCategory = (typeof RESELLER_CATEGORIES)[number];
