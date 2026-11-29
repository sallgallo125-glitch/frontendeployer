/** Formatage local du domaine admin (aucune logique métier). */

export const formatXof = (value: number) =>
  `${new Intl.NumberFormat("fr-FR").format(Math.round(value))} FCFA`;

export const formatDate = (value: string) => {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat("fr-FR", { dateStyle: "medium" }).format(date);
};

export const RESELLER_STATUS_LABELS: Record<string, string> = {
  PENDING: "En attente",
  APPROVED: "Approuvée",
  REJECTED: "Refusée",
};

export const BANNER_POSITION_LABELS: Record<string, string> = {
  HOME_HERO: "Accueil — bandeau principal",
  HOME_STRIP: "Accueil — bande promo",
  CATEGORY: "Page catégorie",
};

export const BRAND_PAGE_STATUS_LABELS: Record<string, string> = {
  READY: "Prête",
  TO_ENRICH: "À enrichir",
};
