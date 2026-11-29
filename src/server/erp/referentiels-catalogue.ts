/**
 * BFF — catégories et marques du catalogue, gardées en cache court (V2.2 ;
 * contrat §7 : « cache possible » pour ces référentiels).
 *
 * - durée réglable par `ERP_DUREE_CACHE_REFERENTIELS_MS` (1 000 à 600 000,
 *   60 000 par défaut), lue une seule fois ;
 * - ERP injoignable : la dernière version connue est servie (jamais une liste
 *   inventée) ; sans version connue, l'erreur remonte ;
 * - **jamais** pour les produits, les prix ni les disponibilités : ils ne
 *   vieillissent pas silencieusement (contrat §7.1).
 */
import { appelerCatalogueErp, type CategorieErp, type MarqueErp } from "./erp-catalogue";

const DUREE_PAR_DEFAUT_MS = 60_000;
const BORNES_DUREE_MS = { min: 1_000, max: 600_000 };

let dureeMs: number | undefined;
const caches = new Map<string, { valeur: unknown; jusqua: number }>();

function lireDureeCacheMs(): number {
  if (dureeMs !== undefined) return dureeMs;
  const processus = (globalThis as { process?: { env?: Record<string, string | undefined> } })
    .process;
  const brut = processus?.env?.["ERP_DUREE_CACHE_REFERENTIELS_MS"]?.trim();
  if (!brut) return (dureeMs = DUREE_PAR_DEFAUT_MS);
  const valeur = Number(brut);
  if (!Number.isInteger(valeur) || valeur < BORNES_DUREE_MS.min || valeur > BORNES_DUREE_MS.max) {
    throw new Error(
      `ERP_DUREE_CACHE_REFERENTIELS_MS = « ${brut} » : un nombre entier de millisecondes entre ${BORNES_DUREE_MS.min} et ${BORNES_DUREE_MS.max} est attendu.`,
    );
  }
  return (dureeMs = valeur);
}

/** Pour les tests : vide les caches et relit le réglage. */
export function viderCacheReferentiels(): void {
  caches.clear();
  dureeMs = undefined;
}

async function lireAvecCache<T>(cle: string, lire: () => Promise<T>): Promise<T> {
  const enCache = caches.get(cle) as { valeur: T; jusqua: number } | undefined;
  if (enCache && enCache.jusqua > Date.now()) return enCache.valeur;
  try {
    const valeur = await lire();
    caches.set(cle, { valeur, jusqua: Date.now() + lireDureeCacheMs() });
    return valeur;
  } catch (erreur) {
    if (enCache) {
      console.error(`[BFF catalogue] ${cle} : ERP injoignable, dernière version servie`, erreur);
      return enCache.valeur;
    }
    throw erreur;
  }
}

/** Arborescence des catégories (`GET /ecommerce/catalogue/categories`). */
export function lireCategoriesErp(): Promise<CategorieErp[]> {
  return lireAvecCache(
    "categories",
    async () => (await appelerCatalogueErp<CategorieErp[]>("/categories")).data,
  );
}

/** Marques et leur nombre de produits (`GET /ecommerce/catalogue/marques`). */
export function lireMarquesErp(): Promise<MarqueErp[]> {
  return lireAvecCache(
    "marques",
    async () => (await appelerCatalogueErp<MarqueErp[]>("/marques")).data,
  );
}
