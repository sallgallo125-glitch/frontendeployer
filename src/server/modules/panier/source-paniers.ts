/**
 * Panier temporaire du site : il appartient au BFF (contrat §3), pas à l'ERP.
 * Il ne garde que les lignes demandées ; prix, montants et disponibilité sont
 * redemandés à l'ERP à chaque lecture (POST /commandes/validation).
 */

export interface LignePanierStockee {
  /** Identifiant de ligne propre au site (PATCH / DELETE). */
  id: string;
  produitId: string;
  varianteId: string | null;
  quantite: number;
  /** Image et lien de la fiche, lus dans le catalogue de l'ERP à l'ajout. Jamais de prix. */
  affichage: { slug: string; imageUrl: string } | null;
}

/** Un panier inactif est oublié après 30 jours. */
export const DUREE_PANIER_SECONDES = 30 * 24 * 60 * 60;

export interface SourcePaniers {
  trouver(idPanier: string): Promise<LignePanierStockee[] | null>;
  enregistrer(idPanier: string, lignes: LignePanierStockee[]): Promise<void>;
}

export type EntreesPaniers = Map<string, { lignes: LignePanierStockee[]; expireA: number }>;

/** Adaptateur mémoire (une instance, perdu au redémarrage) — comme les sessions. */
export function creerSourcePaniersMemoire(
  options: { maintenant?: () => number; entrees?: EntreesPaniers } = {},
): SourcePaniers {
  const maintenant = options.maintenant ?? Date.now;
  const entrees: EntreesPaniers = options.entrees ?? new Map();

  return {
    async trouver(idPanier) {
      const entree = entrees.get(idPanier);
      if (!entree) return null;
      if (maintenant() >= entree.expireA) {
        entrees.delete(idPanier);
        return null;
      }
      return entree.lignes;
    },
    async enregistrer(idPanier, lignes) {
      entrees.set(idPanier, { lignes, expireA: maintenant() + DUREE_PANIER_SECONDES * 1000 });
    },
  };
}
