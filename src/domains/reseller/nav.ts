/** Sections du menu latéral de l'espace revendeur (présentation uniquement). */

export interface ResellerNavItem {
  to:
    | "/revendeur/espace"
    | "/revendeur/espace/catalogue"
    | "/revendeur/espace/panier"
    | "/revendeur/espace/commandes"
    | "/revendeur/espace/factures"
    | "/revendeur/espace/credit";
  label: string;
  icon: string;
}

export const RESELLER_NAV: ResellerNavItem[] = [
  { to: "/revendeur/espace", label: "Tableau de bord", icon: "📊" },
  { to: "/revendeur/espace/catalogue", label: "Catalogue remisé", icon: "🏷️" },
  { to: "/revendeur/espace/panier", label: "Panier revendeur", icon: "🛒" },
  { to: "/revendeur/espace/commandes", label: "Commandes", icon: "📦" },
  { to: "/revendeur/espace/factures", label: "Factures", icon: "🧾" },
  { to: "/revendeur/espace/credit", label: "Ligne de crédit", icon: "💳" },
];
