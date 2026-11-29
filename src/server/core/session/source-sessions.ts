/**
 * Session web d'un client connecté. Elle reste côté serveur : le navigateur
 * ne reçoit que son identifiant opaque, dans un cookie httpOnly.
 * Voir docs/back/CONTEXTE-ERP-ECOMMERCE.md §5.2.
 */
export interface SessionClient {
  clientId: string;
  accessToken: string;
  refreshToken: string;
  /** Instant (ms epoch) où l'accessToken expire, d'après `expireDansSecondes`. */
  accessExpireA: number;
}

/** Durée de vie du refreshToken, donc de la session : 30 jours. */
export const DUREE_SESSION_SECONDES = 30 * 24 * 60 * 60;

/**
 * Port de stockage des sessions. Adaptateur actuel : mémoire (une instance,
 * perdu au redémarrage). En production : Redis, Cloudflare KV… — changer
 * l'adaptateur dans `sessionsClient()` (sessions-client.ts), rien d'autre.
 */
export interface SourceSessions {
  trouver(idSession: string): Promise<SessionClient | null>;
  enregistrer(idSession: string, session: SessionClient): Promise<void>;
  supprimer(idSession: string): Promise<void>;
}

export type EntreesSessions = Map<string, { session: SessionClient; expireA: number }>;

export function creerSourceSessionsMemoire(
  options: { dureeSecondes?: number; maintenant?: () => number; entrees?: EntreesSessions } = {},
): SourceSessions {
  const dureeMs = (options.dureeSecondes ?? DUREE_SESSION_SECONDES) * 1000;
  const maintenant = options.maintenant ?? Date.now;
  const entrees: EntreesSessions = options.entrees ?? new Map();

  return {
    async trouver(idSession) {
      const entree = entrees.get(idSession);
      if (!entree) return null;
      if (maintenant() >= entree.expireA) {
        entrees.delete(idSession);
        return null;
      }
      return entree.session;
    },
    async enregistrer(idSession, session) {
      entrees.set(idSession, { session, expireA: maintenant() + dureeMs });
    },
    async supprimer(idSession) {
      entrees.delete(idSession);
    },
  };
}
