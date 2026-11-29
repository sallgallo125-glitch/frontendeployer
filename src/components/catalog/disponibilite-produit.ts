import type { AvailabilityDetail, StockStatus } from "@/types/catalog";

export interface BadgeDisponibilite {
  libelle: string;
  ton: "disponible" | "limite" | "commande" | "rupture" | "inconnue";
  estEnRupture: boolean;
}

export function obtenirBadgeDisponibiliteProduit(
  stockStatus?: StockStatus,
  disponibilite?: AvailabilityDetail,
): BadgeDisponibilite | null {
  if (disponibilite) {
    switch (disponibilite.state) {
      case "IN_STOCK":
        return { libelle: "En stock", ton: "disponible", estEnRupture: false };
      case "LOW_STOCK": {
        const quantite = disponibilite.availableQuantity;
        if (quantite === 0) {
          return { libelle: "Rupture de stock", ton: "rupture", estEnRupture: true };
        }
        if (quantite !== null && Number.isInteger(quantite) && quantite > 5) {
          return { libelle: "En stock", ton: "disponible", estEnRupture: false };
        }
        const libelle =
          quantite !== null && Number.isInteger(quantite) && quantite > 0
            ? `Plus que ${quantite} en stock !`
            : "Stock limité";
        return { libelle, ton: "limite", estEnRupture: false };
      }
      case "BACKORDER":
        return { libelle: "Sur commande", ton: "commande", estEnRupture: false };
      case "OUT_OF_STOCK":
        return { libelle: "Rupture de stock", ton: "rupture", estEnRupture: true };
      case "UNKNOWN":
        return { libelle: "Disponibilité à confirmer", ton: "inconnue", estEnRupture: false };
    }
  }

  switch (stockStatus) {
    case "IN_STOCK":
      return { libelle: "En stock", ton: "disponible", estEnRupture: false };
    case "LOW_STOCK":
      return { libelle: "Stock limité", ton: "limite", estEnRupture: false };
    case "OUT_OF_STOCK":
      return { libelle: "Rupture de stock", ton: "rupture", estEnRupture: true };
    default:
      return null;
  }
}
