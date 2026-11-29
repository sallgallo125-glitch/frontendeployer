import type { Brand, Category } from "@/types/catalog";
import {
  CATEGORIES_BOUTIQUE,
  MARQUES_BOUTIQUE,
  type CategorieReferentiel,
  type EntreeReferentiel,
} from "../data/referentielBoutique";

/** Entrée d'un filtre de la boutique : `connue` = le catalogue (ERP) la connaît. */
export interface FiltreCategorie {
  nom: string;
  slug: string;
  connue: boolean;
  nombre: number;
  sousCategories: FiltreCategorie[];
}

export interface FiltreMarque {
  nom: string;
  slug: string;
  connue: boolean;
  nombre: number;
}

/** Même règle de slug que l'ERP : minuscules, sans accents, tirets. */
export function slugifier(texte: string): string {
  return texte
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function aplatir(categories: Category[]): Map<string, Category> {
  const index = new Map<string, Category>();
  const parcourir = (liste: Category[]) =>
    liste.forEach((categorie) => {
      index.set(categorie.slug, categorie);
      parcourir(categorie.children ?? []);
    });
  parcourir(categories);
  return index;
}

const depuisApi = (categorie: Category): FiltreCategorie => ({
  nom: categorie.name,
  slug: categorie.slug,
  connue: true,
  nombre: categorie.productCount ?? 0,
  sousCategories: (categorie.children ?? []).map(depuisApi),
});

/**
 * Catégories affichées : le référentiel de la boutique (même vides, avec leur
 * nombre de produits), relié à l'ERP par slug ; puis les catégories de l'ERP
 * qu'aucune entrée du référentiel ne couvre (ex. Impression, Image et son).
 */
export function construireCategoriesBoutique(
  api: Category[],
  referentiel: CategorieReferentiel[] = CATEGORIES_BOUTIQUE,
): FiltreCategorie[] {
  const index = aplatir(api);
  const couvertes = new Set<string>();

  // Slug exact, sinon la catégorie de l'ERP (ou des mocks) au nom le plus proche
  // (« Smartphones & tablettes » ↔ « Smartphone & Tablette ») : pas de doublon.
  const relier = (entree: EntreeReferentiel, candidats: Category[]): Omit<FiltreCategorie, "sousCategories"> => {
    const slug = entree.erp ?? slugifier(entree.nom);
    const categorie =
      (couvertes.has(slug) ? undefined : index.get(slug)) ??
      plusProche(
        entree.nom,
        candidats.filter((c) => !couvertes.has(c.slug) && !referencees.has(c.slug)),
      );
    if (!categorie) return { nom: entree.nom, slug, connue: false, nombre: 0 };
    couvertes.add(categorie.slug);
    return { nom: entree.nom, slug: categorie.slug, connue: true, nombre: categorie.productCount ?? 0 };
  };

  // Slugs visés tels quels par le référentiel : jamais pris par un rapprochement de nom.
  const referencees = new Set(
    referentiel.flatMap((racine) =>
      [racine, ...racine.sousCategories].map((e) => e.erp ?? slugifier(e.nom)).filter((s) => index.has(s)),
    ),
  );

  const resultat: FiltreCategorie[] = referentiel.map((racine) => {
    const filtre = relier(racine, api);
    const racineApi = filtre.connue ? index.get(filtre.slug) : undefined;
    const sousCategories: FiltreCategorie[] = racine.sousCategories.map((sous) => ({
      ...relier(sous, racineApi?.children ?? []),
      sousCategories: [],
    }));
    // Sous-catégories de l'ERP absentes du référentiel : ajoutées sous la même racine.
    for (const enfant of racineApi?.children ?? []) {
      if (!couvertes.has(enfant.slug)) {
        couvertes.add(enfant.slug);
        sousCategories.push(depuisApi(enfant));
      }
    }
    return { ...filtre, sousCategories };
  });

  for (const racine of api) {
    if (!couvertes.has(racine.slug)) resultat.push(depuisApi(racine));
  }
  return resultat;
}

const MOTS_VIDES = new Set(["et", "de", "des", "du", "la", "le", "les", "en", "a"]);

/** Mots significatifs d'un nom, au singulier : « Réseaux & connectivité » → réseau, connectivite. */
function mots(nom: string): Set<string> {
  return new Set(
    slugifier(nom)
      .split("-")
      .filter((mot) => mot.length > 1 && !MOTS_VIDES.has(mot))
      .map((mot) => mot.replace(/(s|x)$/, "")),
  );
}

/** Candidat partageant le plus de mots avec `nom` (indice de Jaccard), s'il en partage au moins un. */
function plusProche(nom: string, candidats: Category[]): Category | undefined {
  const cible = mots(nom);
  let meilleur: Category | undefined;
  let score = 0;
  for (const candidat of candidats) {
    const autres = mots(candidat.name);
    const communs = [...cible].filter((mot) => autres.has(mot)).length;
    const jaccard = communs / (cible.size + autres.size - communs || 1);
    if (jaccard > score) {
      score = jaccard;
      meilleur = candidat;
    }
  }
  return meilleur;
}

/**
 * Même arbre que les filtres, au format `Category` du catalogue (méga-menu) : une
 * entrée inconnue de l'ERP reçoit un identifiant `referentiel-<slug>` et 0 produit.
 */
export function categoriesAvecReferentiel(
  api: Category[],
  referentiel: CategorieReferentiel[] = CATEGORIES_BOUTIQUE,
): Category[] {
  const index = aplatir(api);
  const versCategorie = (filtre: FiltreCategorie, parentId: string | null, rang: number): Category => {
    const reelle = index.get(filtre.slug);
    const id = reelle?.id ?? `referentiel-${filtre.slug}`;
    return {
      ...reelle,
      id,
      parentId,
      name: filtre.nom,
      slug: filtre.slug,
      sortOrder: reelle?.sortOrder ?? rang,
      productCount: filtre.nombre,
      children: filtre.sousCategories.map((sous, i) => versCategorie(sous, id, i)),
    };
  };
  return construireCategoriesBoutique(api, referentiel).map((racine, i) => versCategorie(racine, null, i));
}

/** Marques : le référentiel (même sans produit) et celles de l'ERP absentes de la liste, par ordre alphabétique. */
export function construireMarquesBoutique(api: Brand[], referentiel: string[] = MARQUES_BOUTIQUE): FiltreMarque[] {
  const parSlug = new Map(api.map((marque) => [marque.slug, marque]));
  const marques = new Map<string, FiltreMarque>();
  for (const nom of referentiel) {
    const slug = slugifier(nom);
    const marque = parSlug.get(slug);
    marques.set(slug, { nom, slug, connue: Boolean(marque), nombre: marque?.productCount ?? 0 });
  }
  for (const marque of api) {
    if (!marques.has(marque.slug)) {
      marques.set(marque.slug, { nom: marque.name, slug: marque.slug, connue: true, nombre: marque.productCount ?? 0 });
    }
  }
  return [...marques.values()].sort((a, b) => a.nom.localeCompare(b.nom, "fr", { sensitivity: "base" }));
}

/** Retrouve une catégorie (racine ou sous-catégorie) par son slug. */
export function trouverFiltre(categories: FiltreCategorie[], slug: string): FiltreCategorie | undefined {
  for (const categorie of categories) {
    if (categorie.slug === slug) return categorie;
    const sous = categorie.sousCategories.find((enfant) => enfant.slug === slug);
    if (sous) return sous;
  }
  return undefined;
}

/** Liste de slugs portée par l'URL (`a,b`) ↔ tableau, sans doublon. */
export const lireSelection = (valeur?: string): string[] =>
  [...new Set((valeur ?? "").split(",").map((slug) => slug.trim()).filter(Boolean))];
export const ecrireSelection = (slugs: string[]): string | undefined => (slugs.length > 0 ? slugs.join(",") : undefined);

/**
 * Catégories réellement demandées à l'API : une racine dont des sous-catégories
 * sont cochées s'efface derrière elles (on n'affiche que ces sous-catégories) ;
 * les entrées inconnues du catalogue sont retirées.
 */
export function categoriesDemandees(categories: FiltreCategorie[], selection: string[]): string[] {
  return selection.filter((slug) => {
    const filtre = trouverFiltre(categories, slug);
    if (!filtre?.connue) return false;
    const racine = categories.find((categorie) => categorie.slug === slug);
    return !racine?.sousCategories.some((sous) => selection.includes(sous.slug));
  });
}

/**
 * Rayons d'une marque : les catégories où elle a au moins un produit (`rayons` = slugs des
 * catégories de ses produits). Une racine reste si elle ou l'une de ses sous-catégories en
 * fait partie, avec ses seules sous-catégories concernées.
 */
export function categoriesDeLaMarque(categories: FiltreCategorie[], rayons: string[]): FiltreCategorie[] {
  const garder = new Set(rayons);
  return categories.flatMap((racine) => {
    const sousCategories = racine.sousCategories.filter((sous) => garder.has(sous.slug));
    return garder.has(racine.slug) || sousCategories.length > 0 ? [{ ...racine, sousCategories }] : [];
  });
}

/** Racine qui contient `slug` (elle-même si c'est une racine). */
export function trouverRacineFiltre(categories: FiltreCategorie[], slug: string): FiltreCategorie | undefined {
  return categories.find(
    (categorie) => categorie.slug === slug || categorie.sousCategories.some((enfant) => enfant.slug === slug),
  );
}
