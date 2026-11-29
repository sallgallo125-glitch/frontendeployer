/**
 * Méga-menu « rayonnage » : les catégories, sous-catégories, nombres de produits,
 * nouveautés et marques viennent du catalogue (ERP) ; seul le contenu marketing
 * (phrase d'accroche, offre mise en avant, image) est écrit ici, par univers.
 * Une catégorie sans contenu reconnu s'affiche sans accroche ni offre — jamais
 * de valeur inventée à la place d'une donnée du catalogue.
 */
import type { Category, ProductListItem } from "@/types/catalog";
import { PHOTOS_SOUS_CATEGORIES } from "./megaMenuPhotos";

export interface OffreUnivers {
  etiquette: string;
  titre: string;
  texte: string;
  action: string;
  /** Lien de l'offre ; par défaut, la catégorie dans la boutique. */
  lien?: string;
}

export interface ContenuUnivers {
  /** Nom des fichiers `public/mega-menu/<image>-icone.webp` et `-offre.webp`. */
  image: string;
  /** Morceaux cherchés dans le slug ou le nom de la catégorie (sans accents, minuscules). */
  cles: readonly string[];
  accroche: string;
  offre: OffreUnivers;
}

export const CONTENU_UNIVERS: readonly ContenuUnivers[] = [
  {
    image: "informatique",
    cles: ["informatique", "ordinateur"],
    accroche: "Ordinateurs, impression, composants et accessoires",
    offre: {
      etiquette: "Nos engagements",
      titre: "Ordinateurs et accessoires d’origine",
      texte: "Garantie constructeur incluse et SAV agréé à Dakar.",
      action: "Voir l’informatique",
    },
  },
  {
    image: "smartphones",
    cles: ["smartphone", "telephon", "tablette", "mobile"],
    accroche: "Smartphones, tablettes, montres et accessoires",
    offre: {
      etiquette: "Nos engagements",
      titre: "Smartphones et tablettes d’origine",
      texte: "Garantie constructeur incluse, à découvrir dans nos showrooms.",
      action: "Découvrir",
    },
  },
  {
    image: "multimedia",
    cles: ["multimedia", "image-et-son", "audio"],
    accroche: "Son, image, photo et studio",
    offre: {
      etiquette: "Pour les pros",
      titre: "Équipez votre salle de réunion",
      texte: "Vidéoprojecteurs, écrans et sonorisation pour les entreprises.",
      action: "Voir l’équipement",
    },
  },
  {
    image: "reseau",
    cles: ["reseau", "connectivite", "starlink"],
    accroche: "Internet, Wi-Fi, câblage et énergie",
    offre: {
      etiquette: "Disponible",
      titre: "Kits Starlink et accessoires",
      texte: "Internet haut débit partout au Sénégal.",
      action: "Voir le kit",
    },
  },
  {
    image: "securite",
    cles: ["securite", "surveillance"],
    accroche: "Vidéosurveillance, alarmes et contrôle d’accès",
    offre: {
      etiquette: "Sécurité",
      titre: "Protégez votre maison ou votre bureau",
      texte: "Caméras, enregistreurs, alarmes et contrôle d’accès.",
      action: "Voir la sécurité",
    },
  },
  {
    image: "electromenager",
    cles: ["electromenager", "climatis"],
    accroche: "TV, froid, climatisation et énergie",
    offre: {
      etiquette: "Saison chaude",
      titre: "Climatisation et ventilation",
      texte: "Livraison à Dakar en 24 h, garantie constructeur incluse.",
      action: "Voir l’électroménager",
    },
  },
  {
    image: "papeterie",
    cles: ["papeterie", "fourniture", "bureautique"],
    accroche: "Bureau, école et consommables",
    offre: {
      etiquette: "Entreprises",
      titre: "Fournitures pour votre bureau",
      texte: "Un compte pro pour commander et être facturé au nom de l’entreprise.",
      action: "Ouvrir un compte pro",
      lien: "/revendeur",
    },
  },
  {
    image: "jeux",
    cles: ["jeu", "console", "gaming", "gamer"],
    accroche: "Consoles, PC gamer et accessoires",
    offre: {
      etiquette: "Gaming",
      titre: "Consoles, jeux et accessoires",
      texte: "À découvrir dans nos showrooms de Sandaga et Médina.",
      action: "Voir les jeux",
    },
  },
];

/** « Image et Son » → « image-et-son » : minuscules, sans accents, mots séparés par des tirets. */
export function normaliserCle(texte: string): string {
  return texte
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/&/g, "et")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

/** Contenu marketing de l'univers reconnu dans le slug ou le nom de la catégorie, sinon `null`. */
export function trouverContenuUnivers(
  categorie: Pick<Category, "slug" | "name">,
  contenus: readonly ContenuUnivers[] = CONTENU_UNIVERS,
): ContenuUnivers | null {
  const cibles = [normaliserCle(categorie.slug), normaliserCle(categorie.name)];
  return (
    contenus.find((c) => c.cles.some((cle) => cibles.some((cible) => cible.includes(cle)))) ?? null
  );
}

/**
 * Catégories racines. Les univers reconnus (Informatique en tête, puis les suivants dans l'ordre
 * de `CONTENU_UNIVERS`) passent d'abord ; les autres suivent, par ordre du catalogue puis par nom.
 * L'ordre ne dépend donc pas de la source : l'ERP ne fournit aucun rang (tri alphabétique par défaut).
 */
export function categoriesRacines(
  categories: readonly Category[],
  contenus: readonly ContenuUnivers[] = CONTENU_UNIVERS,
): Category[] {
  const rang = (c: Category) => {
    const contenu = trouverContenuUnivers(c, contenus);
    return contenu ? contenus.indexOf(contenu) : Number.POSITIVE_INFINITY;
  };
  return categories
    .filter((c) => !c.parentId)
    .sort(
      (a, b) =>
        rang(a) - rang(b) || a.sortOrder - b.sortOrder || a.name.localeCompare(b.name, "fr"),
    );
}

/** Total des produits publiés, ou `null` si une racine n'a pas de nombre (jamais un total partiel). */
export function totalProduits(racines: readonly Category[]): number | null {
  if (racines.length === 0 || racines.some((c) => typeof c.productCount !== "number")) return null;
  return racines.reduce((somme, c) => somme + (c.productCount ?? 0), 0);
}

/**
 * Le produit de l'univers à la plus forte remise **envoyée par l'ERP** (promotion en cours, prix
 * barré réel), ou `null`. Le panneau d'offre l'affiche à la place du texte de l'univers : on ne
 * montre jamais un pourcentage écrit à la main. À égalité, le premier de la liste (le plus récent).
 */
export function meilleurePromotion<P extends Pick<ProductListItem, "discountPercent" | "compareAtPriceXof" | "salePriceXof">>(
  produits: readonly P[],
): P | null {
  let meilleur: P | null = null;
  for (const produit of produits) {
    const remise = produit.discountPercent ?? 0;
    const barre = produit.compareAtPriceXof ?? 0;
    if (remise <= 0 || barre <= produit.salePriceXof) continue;
    if (!meilleur || remise > (meilleur.discountPercent ?? 0)) meilleur = produit;
  }
  return meilleur;
}

/** Marques présentes parmi les produits, les plus représentées d'abord (à égalité : ordre alphabétique). */
export function marquesDesProduits(
  produits: readonly Pick<ProductListItem, "brand">[],
  maximum = 6,
): { slug: string; name: string }[] {
  const compte = new Map<string, { slug: string; name: string; n: number }>();
  for (const { brand } of produits) {
    if (!brand?.slug) continue;
    const existant = compte.get(brand.slug);
    if (existant) existant.n += 1;
    else compte.set(brand.slug, { slug: brand.slug, name: brand.name, n: 1 });
  }
  return [...compte.values()]
    .sort((a, b) => b.n - a.n || a.name.localeCompare(b.name, "fr"))
    .slice(0, maximum)
    .map(({ slug, name }) => ({ slug, name }));
}

/**
 * Photo de chaque sous-catégorie : celle du premier produit rencontré dans la liste
 * (passée du plus récent au plus ancien) qui porte une image. Une sous-catégorie sans
 * produit illustré n'a pas d'entrée : le menu affiche alors l'illustration de l'univers.
 */
export function photosParSousCategorie(
  produits: readonly Pick<ProductListItem, "category" | "primaryImageUrl">[],
  slugs: readonly string[],
): Map<string, string> {
  const voulus = new Set(slugs);
  const photos = new Map<string, string>();
  for (const { category, primaryImageUrl } of produits) {
    const slug = category?.slug;
    if (!slug || !primaryImageUrl || !voulus.has(slug) || photos.has(slug)) continue;
    photos.set(slug, primaryImageUrl);
  }
  return photos;
}

/** Nom de sous-catégorie normalisé : minuscules, apostrophe droite, « & », « et », « / » et virgules ignorés. */
export function cleSousCategorie(nom: string): string {
  return nom
    .toLowerCase()
    .replace(/\u2019/g, "'")
    .replace(/[&/,]/g, " ")
    .replace(/\bet\b/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/** Photo propre à la sous-catégorie (fichier du site), ou `undefined` si elle n'en a pas. */
export function photoSousCategorie(
  nom: string,
  photos: Readonly<Record<string, string>> = PHOTOS_SOUS_CATEGORIES,
): string | undefined {
  return photos[cleSousCategorie(nom)];
}
