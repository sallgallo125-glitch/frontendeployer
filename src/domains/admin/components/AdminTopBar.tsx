import { Link } from "@tanstack/react-router";

import { LoIcon } from "@/components/ui/lo-icon";

/**
 * Barre supérieure du back-office. Elle remplace le header du site public :
 * pas de recherche produit, pas de navigation catégories, juste l'identité de
 * l'espace et le retour vers la boutique.
 */
export function AdminTopBar() {
  return (
    <header className="admin-topbar">
      <div className="container-lo admin-topbar-int">
        <Link to="/admin" className="admin-topbar-marque">
          <img src="/logos/logo.png" alt="" aria-hidden="true" />
          <span>
            LO Multimédia
            <small>Administration</small>
          </span>
        </Link>

        <Link to="/" className="admin-topbar-boutique">
          <LoIcon name="🏪" size={16} aria-hidden="true" />
          Voir la boutique
        </Link>
      </div>
    </header>
  );
}
