/**
 * Sections de la fiche produit : on n'affiche que ce que la donnée porte
 * (contrat e-commerce §11 : « le site n'invente jamais une valeur à la place
 * d'une donnée vide : il masque la section »). Fonctions pures, testées seules.
 */

/** Texte non vide après suppression des espaces. */
const nonVide = (texte: string | null | undefined): texte is string =>
  typeof texte === "string" && texte.trim().length > 0;

/** La section « Description » a quelque chose à montrer (texte ou points forts). */
export function aDescription(produit: {
  description?: string | null;
  highlights: string[];
}): boolean {
  return nonVide(produit.description) || produit.highlights.length > 0;
}

/**
 * Note moyenne à afficher, ou `null` : sans avis, la note n'existe pas
 * (jamais « 0.0 / 5 »).
 */
export function noteAffichee(avis: {
  count: number;
  average: number | null | undefined;
}): string | null {
  if (avis.count <= 0 || avis.average === null || avis.average === undefined || avis.average <= 0)
    return null;
  return `${avis.average.toFixed(1)} / 5`;
}

/** Délais de livraison venus des données (jamais un délai écrit en dur), ou `null`. */
export function delaisLivraisonAffiches(
  delais: { label: string; delay: string }[] | null | undefined,
): string | null {
  const lignes = (delais ?? [])
    .filter((d) => nonVide(d.label) && nonVide(d.delay))
    .map((d) => `${d.label} : ${d.delay}`);
  return lignes.length > 0 ? lignes.join(" · ") : null;
}

/** Une liste a au moins un élément utile (questions, contenu de la boîte, compléments…). */
export function aDesElements<T>(liste: readonly T[] | null | undefined): boolean {
  return Array.isArray(liste) && liste.length > 0;
}

export type OngletFiche = "description" | "avis" | "livraison" | "lmcare";

/**
 * Onglets à montrer sous la zone d'achat : sans contenu, pas d'onglet.
 * « Livraison et retours » reste toujours : ses informations ne dépendent pas du produit.
 */
export function ongletsFiche(contenu: { aDesInformations: boolean; aDesAvis: boolean; aLmCare?: boolean }): OngletFiche[] {
  return [
    ...(contenu.aDesInformations ? (["description"] as const) : []),
    ...(contenu.aDesAvis ? (["avis"] as const) : []),
    "livraison",
    ...(contenu.aLmCare ? (["lmcare"] as const) : []),
  ];
}

export type FamilleCaracteristique =
  | "ecran"
  | "processeur"
  | "memoire"
  | "stockage"
  | "batterie"
  | "systeme"
  | "photo"
  | "connectivite"
  | "garantie"
  | "puissance"
  | "connectique"
  | "impression"
  | "audio"
  | "type"
  | "couleur"
  | "dimensions"
  | "autre";

const FAMILLES: [RegExp, FamilleCaracteristique][] = [
  [/[ée]cran|affichage|r[ée]solution|diagonale|d[ée]finition/i, "ecran"],
  [/processeur|\bcpu\b|puce/i, "processeur"],
  [/\bram\b|m[ée]moire/i, "memoire"],
  [/stockage|\bssd\b|\bhdd\b|disque|capacit[ée]/i, "stockage"],
  [/batterie|autonomie/i, "batterie"],
  [/syst[èe]me|\bos\b|smart tv/i, "systeme"],
  [/cam[ée]ra|photo|capteur/i, "photo"],
  [/connectivit[ée]|connexion|wi-?fi|bluetooth|r[ée]seau|\b[45]g\b/i, "connectivite"],
  [/garantie/i, "garantie"],
  [/puissance|\bcharge\b/i, "puissance"],
  [/\bports?\b|sortie|entr[ée]es?|\bhdmi\b|\busb\b|norme/i, "connectique"],
  [/pages|impression|fonctions|vitesse/i, "impression"],
  [/audio|r[ée]duction de bruit|haut-parleur/i, "audio"],
  [/\btype\b|technologie|format/i, "type"],
  [/couleur/i, "couleur"],
  [/longueur|taille|dimensions?|poids/i, "dimensions"],
];

/** Famille d'une caractéristique, d'après son libellé : elle choisit l'icône affichée. */
export function familleCaracteristique(libelle: string): FamilleCaracteristique {
  return FAMILLES.find(([motif]) => motif.test(libelle))?.[1] ?? "autre";
}

const normaliserTexte = (texte: string) => texte.trim().replace(/\s+/g, " ").toLowerCase();

/** Résumé à montrer près du prix, ou `null` s'il répéterait mot pour mot la description. */
export function resumeDistinct(resume: string | null | undefined, description: string | null | undefined): string | null {
  if (!nonVide(resume)) return null;
  return nonVide(description) && normaliserTexte(resume) === normaliserTexte(description) ? null : resume;
}

/**
 * Complète une rangée de recommandations : les produits proches d'abord, puis les
 * autres du catalogue au prix le plus voisin, sans doublon ni produit exclu.
 */
export function completerProduits<T extends { id: string; salePriceXof: number }>(
  proches: T[],
  catalogue: T[],
  prixReference: number,
  exclus: ReadonlySet<string>,
  nombre: number,
): T[] {
  const autres = [...catalogue].sort(
    (a, b) => Math.abs(a.salePriceXof - prixReference) - Math.abs(b.salePriceXof - prixReference),
  );
  const vus = new Set(exclus);
  return [...proches, ...autres]
    .filter((produit) => {
      if (vus.has(produit.id)) return false;
      vus.add(produit.id);
      return true;
    })
    .slice(0, nombre);
}
