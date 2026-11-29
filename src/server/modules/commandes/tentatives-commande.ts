/**
 * Mémoire des tentatives de commande : corps exact envoyé à l'ERP, par session
 * et par `Idempotency-Key`. Si la réponse à une commande créée se perd, le
 * panier est déjà vidé ; le rejeu avec la même clé doit pourtant renvoyer à
 * l'ERP le même contenu, pour qu'il réponde la même commande
 * (sinon CLE_IDEMPOTENCE_REUTILISEE, ou PANIER_VIDE côté BFF).
 */

/** Durée de conservation des clés côté ERP (configuration : 24 h). */
const DUREE_MS = 24 * 60 * 60 * 1000;

export type EntreesTentatives = Map<string, { corps: unknown; expireA: number }>;

export interface TentativesCommande {
  trouver(cle: string): Promise<unknown | null>;
  enregistrer(cle: string, corps: unknown): Promise<void>;
}

/** Adaptateur mémoire (une instance), comme les sessions et les paniers. */
export function creerTentativesMemoire(
  options: { maintenant?: () => number; entrees?: EntreesTentatives } = {},
): TentativesCommande {
  const maintenant = options.maintenant ?? Date.now;
  const entrees: EntreesTentatives = options.entrees ?? new Map();
  return {
    async trouver(cle) {
      const entree = entrees.get(cle);
      if (!entree) return null;
      if (maintenant() >= entree.expireA) {
        entrees.delete(cle);
        return null;
      }
      return entree.corps;
    },
    async enregistrer(cle, corps) {
      entrees.set(cle, { corps, expireA: maintenant() + DUREE_MS });
    },
  };
}
