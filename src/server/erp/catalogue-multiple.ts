/**
 * BFF — filtres multiples de la boutique (plusieurs catégories, plusieurs marques).
 *
 * Le contrat ERP n'accepte qu'un slug de catégorie et un slug de marque par
 * requête : le BFF interroge l'ERP une fois par catégorie (l'ERP y inclut les
 * sous-catégories), filtre lui-même les marques (un produit n'en a qu'une),
 * fusionne les résultats sans doublon, puis applique le tri et la pagination.
 * Sans catégorie : une requête par marque. Une case = « OU » dans son filtre ;
 * deux filtres = « ET ». Le nombre de valeurs est plafonné : une seule requête
 * du site ne déclenche jamais plus de `VALEURS_MAX_PAR_FILTRE` lectures (× pages).
 */
import { appelerCatalogueErp, ErreurErp, type MetaPaginationErp, type ProduitResumeErp, type TriCatalogue } from "./erp-catalogue";

/** Taille de page maximale acceptée par l'ERP (§6.4 : `limit` ≤ 100). */
const LIMITE_ERP = 100;
/** Garde-fou : pages lues au plus par requête (soit 1 000 produits). */
const PAGES_MAX_PAR_COMBINAISON = 10;
/** Garde-fou : valeurs acceptées par filtre (catégories, marques) dans une même recherche. */
export const VALEURS_MAX_PAR_FILTRE = 20;

type ParametresErp = Record<string, string | number | boolean | undefined>;

/** « a,b , a » → ["a", "b"] (vide → []). */
export function lireListe(valeur: string | number | boolean | undefined): string[] {
  if (typeof valeur !== "string") return [];
  return [...new Set(valeur.split(",").map((slug) => slug.trim()).filter(Boolean))];
}

/** Vrai dès qu'un filtre porte plusieurs valeurs : il faut alors fusionner plusieurs appels. */
export function demandeFiltresMultiples(parametres: ParametresErp): boolean {
  return lireListe(parametres["categorie"]).length > 1 || lireListe(parametres["marque"]).length > 1;
}

/**
 * Requêtes à envoyer à l'ERP : une par catégorie (avec la marque si elle est seule),
 * sinon une par marque. Plusieurs marques avec des catégories : filtrées par le BFF
 * (`garderMarques`), jamais une requête par couple catégorie × marque.
 */
export function requetesErp(categories: string[], marques: string[]): { categorie?: string; marque?: string }[] {
  const [premiere] = marques;
  const marqueSeule = marques.length === 1 && premiere ? { marque: premiere } : {};
  if (categories.length > 0) return categories.map((categorie) => ({ categorie, ...marqueSeule }));
  return marques.length > 0 ? marques.map((marque) => ({ marque })) : [{}];
}

/** Garde les produits d'une des marques cochées (aucune restriction si moins de deux marques). */
export function garderMarques(produits: ProduitResumeErp[], marques: string[]): ProduitResumeErp[] {
  return marques.length > 1 ? produits.filter((produit) => marques.includes(produit.marque.slug)) : produits;
}

/** Fusionne les résultats sans doublon puis trie (tri stable : la pertinence garde l'ordre de l'ERP). */
export function fusionnerProduits(listes: ProduitResumeErp[][], tri?: TriCatalogue): ProduitResumeErp[] {
  const parId = new Map<string, ProduitResumeErp>();
  for (const produit of listes.flat()) if (!parId.has(produit.id)) parId.set(produit.id, produit);
  const produits = [...parId.values()];
  switch (tri) {
    case "PRIX_CROISSANT":
      return produits.sort((a, b) => a.prix.montant - b.prix.montant);
    case "PRIX_DECROISSANT":
      return produits.sort((a, b) => b.prix.montant - a.prix.montant);
    case "NOM_A_Z":
      return produits.sort((a, b) => a.designation.localeCompare(b.designation, "fr", { sensitivity: "base" }));
    case "NOUVEAUTES":
      // Le résumé n'a pas de date : les nouveautés passent devant, dans l'ordre de l'ERP.
      return produits.sort((a, b) => Number(b.nouveaute) - Number(a.nouveaute));
    default:
      return produits;
  }
}

/** Entier positif, sinon la valeur par défaut ; plafonné à `max` s'il est donné. */
function entierPositif(valeur: unknown, parDefaut: number, max = Infinity): number {
  return typeof valeur === "number" && Number.isInteger(valeur) && valeur >= 1 ? Math.min(valeur, max) : parDefaut;
}

/**
 * Découpe une page dans la liste fusionnée, avec une méta au format de l'ERP.
 * Page ou taille invalide (négative, décimale, NaN) : 1 et 20, comme l'ERP ; taille plafonnée à 100.
 */
export function paginer<T>(liste: T[], pageDemandee: unknown = 1, limiteDemandee: unknown = 20): { data: T[]; meta: MetaPaginationErp } {
  const page = entierPositif(pageDemandee, 1);
  const limite = entierPositif(limiteDemandee, 20, LIMITE_ERP);
  const debut = (page - 1) * limite;
  return {
    data: liste.slice(debut, debut + limite),
    meta: { page, limit: limite, total: liste.length, totalPages: Math.max(1, Math.ceil(liste.length / limite)) },
  };
}

/** Tous les produits d'une requête ; slug inconnu de l'ERP (404) → aucun produit. */
async function lireCombinaison(parametres: ParametresErp): Promise<ProduitResumeErp[]> {
  const produits: ProduitResumeErp[] = [];
  try {
    for (let page = 1; page <= PAGES_MAX_PAR_COMBINAISON; page++) {
      const reponse = await appelerCatalogueErp<ProduitResumeErp[]>("/produits", { ...parametres, page, limit: LIMITE_ERP });
      produits.push(...reponse.data);
      if (!reponse.meta || page >= reponse.meta.totalPages) break;
    }
  } catch (erreur) {
    if (erreur instanceof ErreurErp && erreur.statut === 404) return [];
    throw erreur;
  }
  return produits;
}

/** Recherche avec plusieurs catégories et/ou marques : une lecture ERP par catégorie (ou marque), fusion, tri, pagination. */
export async function rechercherProduitsMultiples(parametres: ParametresErp) {
  const { categorie, marque, page, limit, ...autres } = parametres;
  const categories = lireListe(categorie);
  const marques = lireListe(marque);
  if (categories.length > VALEURS_MAX_PAR_FILTRE || marques.length > VALEURS_MAX_PAR_FILTRE) {
    throw new ErreurErp(
      400,
      "VALIDATION_INVALIDE",
      `Une recherche accepte au plus ${VALEURS_MAX_PAR_FILTRE} catégories et ${VALEURS_MAX_PAR_FILTRE} marques.`,
    );
  }
  const listes = await Promise.all(
    requetesErp(categories, marques).map(async (requete) => garderMarques(await lireCombinaison({ ...autres, ...requete }), marques)),
  );
  const produits = fusionnerProduits(listes, autres["tri"] as TriCatalogue | undefined);
  return paginer(produits, page, limit);
}
