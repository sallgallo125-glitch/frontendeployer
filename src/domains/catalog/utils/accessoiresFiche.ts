/**
 * Accessoires proposés sur la fiche produit. Le contrat ERP n'a pas (encore) de
 * lien « accessoires » entre produits : le site cherche dans le catalogue ce dont
 * chaque type d'appareil a besoin, et ne garde que les produits dont la compatibilité
 * (groupe « Compatibilité » de la fiche technique) correspond au produit.
 * Fonctions pures, testées seules ; dans le doute, l'accessoire n'est pas proposé.
 */

/** Fiche d'un accessoire ou d'un consommable, repérée à son slug ou à son nom. */
const ACCESSOIRES = /accessoire|cartouche|toner|consommable/i;
/** Consommables : toujours propres à un modèle, jamais proposés sans compatibilité connue. */
const CONSOMMABLES = /cartouche|toner|encre|consommable/i;
/** Au-delà, la rangée d'accessoires n'aide plus le client à choisir. */
const ACCESSOIRES_MAX = 12;

/**
 * Ce que cherche chaque type d'appareil, du plus utile au moins utile (une recherche
 * par mot). Le premier type reconnu l'emporte : téléphones avant « portable ».
 */
const BESOINS_PAR_APPAREIL: { appareil: RegExp; besoins: string[] }[] = [
  {
    appareil: /smartphone|telephon|tablette/,
    besoins: ["coque", "verre trempé", "chargeur", "écouteurs", "batterie externe", "câble USB", "carte mémoire"],
  },
  {
    appareil: /portable|laptop/,
    // Ordre = priorité d'affichage : d'abord ce qui accompagne un portable (transport, saisie, stockage).
    besoins: ["sacoche", "sac", "souris", "chargeur", "disque dur", "clavier", "support", "câble HDMI", "écran", "casque", "écouteurs", "enceinte"],
  },
  {
    appareil: /ordinateur|all in one/,
    besoins: ["écran", "enceinte", "casque", "souris", "disque dur", "support", "clavier", "webcam", "câble HDMI", "onduleur"],
  },
  { appareil: /ecran|moniteur/, besoins: ["câble HDMI", "support", "clavier", "souris"] },
  { appareil: /televis|\btv\b/, besoins: ["câble HDMI", "barre de son", "support mural", "enceinte"] },
  { appareil: /audio|casque|enceinte/, besoins: ["batterie externe", "câble audio", "housse"] },
  { appareil: /imprimante|impression/, besoins: ["cartouche", "toner", "encre", "papier", "câble USB"] },
  { appareil: /routeur|switch|reseau|repeteur|access point/, besoins: ["câble LAN", "onduleur"] },
];

const normaliser = (texte: string) =>
  texte.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

/**
 * Accessoires à chercher pour ce produit, ou aucun : type d'appareil inconnu, ou
 * fiche d'un accessoire (pas d'accessoires d'accessoire).
 */
export function besoinsAccessoires(
  categorie: { slug: string; name: string } | null | undefined,
  filAriane: { slug: string }[] | null | undefined,
): string[] {
  if (!categorie) return [];
  const libelles = [categorie.slug, categorie.name, ...(filAriane ?? []).map((etape) => etape.slug)];
  if (libelles.some((libelle) => ACCESSOIRES.test(libelle))) return [];
  const texte = normaliser(`${categorie.slug} ${categorie.name}`);
  return BESOINS_PAR_APPAREIL.find(({ appareil }) => appareil.test(texte))?.besoins ?? [];
}

/**
 * Candidats à partir des recherches (une par besoin, dans le même ordre) : le besoin
 * doit figurer dans le nom, pas seulement dans la description. Ni le produit lui-même,
 * ni un produit de son rayon, ni doublon.
 */
export function candidatsAccessoires<T extends { id: string; name: string; category: { slug: string } }>(
  produit: { id: string; category: { slug: string } },
  besoins: string[],
  resultats: (T[] | undefined)[],
): T[] {
  const vus = new Set([produit.id]);
  const retenus: T[] = [];
  besoins.forEach((besoin, index) => {
    for (const article of resultats[index] ?? []) {
      if (vus.has(article.id) || article.category.slug === produit.category.slug) continue;
      if (!normaliser(article.name).includes(normaliser(besoin))) continue;
      vus.add(article.id);
      retenus.push(article);
    }
  });
  return retenus.slice(0, ACCESSOIRES_MAX);
}

/** Un consommable, repéré à sa catégorie, n'est jamais proposé sans compatibilité connue. */
export function estConsommable(categorie: { slug: string; name: string }): boolean {
  return CONSOMMABLES.test(categorie.slug) || CONSOMMABLES.test(categorie.name);
}

/** Codes de modèle d'un texte (« L3250 », « M404 », « 2700 ») : mots d'au moins 3 signes contenant un chiffre. */
function codesModele(texte: string): string[] {
  return normaliser(texte)
    .split(/[^a-z0-9]+/)
    .filter((mot) => mot.length >= 3 && /\d/.test(mot));
}

/**
 * L'accessoire convient-il au produit ?
 * - compatibilité citant des modèles : l'un d'eux figure dans le nom du produit ;
 * - compatibilité générale (« Smartphones et tablettes USB-C ») : elle cite la catégorie du produit ;
 * - pas de compatibilité connue : accessoire générique, sauf pour un consommable.
 */
export function estAccessoireCompatible(
  produit: { name: string; categorie: string },
  compatibiliteAccessoire: string | null,
  consommable: boolean,
): boolean {
  if (!compatibiliteAccessoire || compatibiliteAccessoire.trim() === "") return !consommable;
  const codes = codesModele(compatibiliteAccessoire);
  if (codes.length > 0) {
    const motsProduit = normaliser(produit.name).split(/[^a-z0-9]+/);
    // Même code, ou code suivi d'un suffixe de version en lettres (« M404 » → « M404dn »),
    // jamais d'un autre chiffre (« 2700 » ≠ « 27001 »).
    return codes.some((code) =>
      motsProduit.some((mot) => mot === code || (mot.startsWith(code) && /^[a-z]+$/.test(mot.slice(code.length)))),
    );
  }
  const radical = normaliser(produit.categorie).trim().replace(/s$/, "");
  return radical.length > 0 && normaliser(compatibiliteAccessoire).includes(radical);
}
