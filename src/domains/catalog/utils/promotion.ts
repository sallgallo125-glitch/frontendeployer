import type { PricePromotion } from "@/types/catalog";

/** Fuseau d'affichage des échéances : l'ERP envoie les dates en UTC. */
export const FUSEAU_DAKAR = "Africa/Dakar";

/**
 * « jusqu'au 21 oct. » à l'heure de Dakar, ou `null` si l'ERP ne communique
 * pas de fin (ou une date illisible) : rien n'est alors affiché.
 */
export function libelleFinPromotion(promotion: PricePromotion | null | undefined): string | null {
  if (!promotion?.endsAt) return null;
  const fin = new Date(promotion.endsAt);
  if (Number.isNaN(fin.getTime())) return null;
  const jour = new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "short", timeZone: FUSEAU_DAKAR }).format(fin);
  return `jusqu'au ${jour}`;
}
