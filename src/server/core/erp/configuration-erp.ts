/**
 * Cache de `GET /configuration` : version du contrat, limites, durées et
 * modes de paiement actifs. Le contrat demande de la relire toutes les ~5 min.
 */
import type { components } from "../../shared/erp-types/ecommerce";
import { clientErp, type ClientErp } from "./client-erp";

export type ConfigurationErp = components["schemas"]["ConfigurationPubliqueDto"];

const DUREE_DE_VIE_MS = 5 * 60_000;

export interface CacheConfiguration {
  lire(): Promise<ConfigurationErp>;
}

export function creerCacheConfiguration(
  client: ClientErp,
  options: { dureeDeVieMs?: number; maintenant?: () => number } = {},
): CacheConfiguration {
  const dureeDeVieMs = options.dureeDeVieMs ?? DUREE_DE_VIE_MS;
  const maintenant = options.maintenant ?? Date.now;
  let valeur: ConfigurationErp | undefined;
  let expireA = 0;
  let enCours: Promise<ConfigurationErp> | undefined;

  async function recharger(): Promise<ConfigurationErp> {
    try {
      const reponse = await client.appeler<ConfigurationErp>({ chemin: "/configuration" });
      valeur = reponse.data;
      expireA = maintenant() + dureeDeVieMs;
      return valeur;
    } catch (erreur) {
      // La configuration change rarement : mieux vaut l'ancienne valeur qu'une panne.
      if (valeur) return valeur;
      throw erreur;
    } finally {
      enCours = undefined;
    }
  }

  return {
    lire() {
      if (valeur && maintenant() < expireA) return Promise.resolve(valeur);
      enCours ??= recharger();
      return enCours;
    },
  };
}

let cacheParDefaut: CacheConfiguration | undefined;

export function configurationErp(): Promise<ConfigurationErp> {
  cacheParDefaut ??= creerCacheConfiguration(clientErp());
  return cacheParDefaut.lire();
}
