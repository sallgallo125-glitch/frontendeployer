import type { ResellerBenefit, ResellerTier } from "@/domains/marketing/types";

/** Fixtures du domaine marketing — programme revendeur (prototype v5). */

export const resellerBenefits: ResellerBenefit[] = [
  {
    id: "remises",
    icon: "💰",
    title: "Remises par palier",
    description: "De 8 à 22 % selon le volume mensuel",
  },
  {
    id: "stock",
    icon: "📦",
    title: "Stock prioritaire",
    description: "Réservation avant mise en vente publique",
  },
  {
    id: "paiement",
    icon: "📄",
    title: "Paiement à 30 jours",
    description: "Après trois commandes réglées",
  },
  {
    id: "formation",
    icon: "🎓",
    title: "Formation produit",
    description: "Sessions techniques trimestrielles",
  },
  {
    id: "sav",
    icon: "🛠️",
    title: "SAV prioritaire",
    description: "Traitement accéléré des dossiers de garantie",
  },
];

export const resellerTiers: ResellerTier[] = [
  { id: "p1", volume: "500 000 – 2 M FCFA", discount: "8 %", payment: "Comptant" },
  { id: "p2", volume: "2 – 5 M FCFA", discount: "13 %", payment: "15 jours" },
  { id: "p3", volume: "5 – 12 M FCFA", discount: "18 %", payment: "30 jours" },
  { id: "p4", volume: "Plus de 12 M FCFA", discount: "22 %", payment: "30 jours + encours" },
];
