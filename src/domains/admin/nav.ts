/** Sections du menu latéral de l'administration (présentation uniquement). */

export interface AdminNavItem {
  to:
    | "/admin"
    | "/admin/performance"
    | "/admin/statistiques"
    | "/admin/commandes"
    | "/admin/produits"
    | "/admin/categories"
    | "/admin/marques"
    | "/admin/livraisons"
    | "/admin/clients"
    | "/admin/sav"
    | "/admin/avis"
    | "/admin/contenu"
    | "/admin/publicite"
    | "/admin/notifications"
    | "/admin/chatbot"
    | "/admin/marketing"
    | "/admin/lo-plus"
    | "/admin/lo-plus/cartes-cadeaux"
    | "/admin/revendeurs"
    | "/admin/utilisateurs"
    | "/admin/parametres";
  label: string;
  icon: string;
  /** Intitulé du groupe affiché au-dessus du premier élément qui le porte. */
  groupe: string;
}

export const ADMIN_NAV: AdminNavItem[] = [
  { to: "/admin", label: "Tableau de bord", icon: "📊", groupe: "Pilotage" },
  { to: "/admin/performance", label: "Performance", icon: "📈", groupe: "Pilotage" },
  { to: "/admin/statistiques", label: "Statistiques", icon: "📉", groupe: "Pilotage" },

  { to: "/admin/commandes", label: "Commandes", icon: "🧾", groupe: "Ventes" },
  { to: "/admin/livraisons", label: "Livraisons", icon: "🚚", groupe: "Ventes" },
  { to: "/admin/clients", label: "Clients", icon: "👥", groupe: "Ventes" },

  { to: "/admin/produits", label: "Produits et stock", icon: "📦", groupe: "Catalogue" },
  { to: "/admin/categories", label: "Catégories", icon: "🗂️", groupe: "Catalogue" },
  { to: "/admin/marques", label: "Pages marques", icon: "🏷️", groupe: "Catalogue" },

  { to: "/admin/sav", label: "Tickets SAV", icon: "🛠️", groupe: "Service client" },
  { to: "/admin/avis", label: "Avis clients", icon: "⭐", groupe: "Service client" },
  { to: "/admin/chatbot", label: "Chatbot IA", icon: "🤖", groupe: "Service client" },

  { to: "/admin/contenu", label: "Contenu", icon: "📝", groupe: "Communication" },
  { to: "/admin/publicite", label: "Publicité et pop-ups", icon: "📢", groupe: "Communication" },
  { to: "/admin/notifications", label: "Notifications", icon: "🔔", groupe: "Communication" },
  { to: "/admin/marketing", label: "Marketing", icon: "📣", groupe: "Communication" },

  { to: "/admin/lo-plus", label: "Back-office LO+", icon: "🎯", groupe: "Fidélisation" },
  {
    to: "/admin/lo-plus/cartes-cadeaux",
    label: "Cartes cadeaux",
    icon: "🎁",
    groupe: "Fidélisation",
  },
  { to: "/admin/revendeurs", label: "Revendeurs", icon: "🤝", groupe: "Fidélisation" },

  { to: "/admin/utilisateurs", label: "Utilisateurs", icon: "🔐", groupe: "Administration" },
  { to: "/admin/parametres", label: "Paramètres", icon: "⚙️", groupe: "Administration" },
];
