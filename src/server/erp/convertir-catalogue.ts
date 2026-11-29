/**
 * BFF — conversion entre le contrat ERP (français) et les types du site (anglais).
 *
 * Fonctions pures, sans appel réseau : tout ce que le site affiche passe par
 * ici, pour que les pages n'aient jamais à connaître la forme de l'ERP.
 * Contrat 1.3.0 : avis, points forts, stock par showroom, options, compléments
 * et délais sont convertis ; ce qui reste sans équivalent (questions, contenu
 * de la boîte, formules de service) reçoit une valeur neutre (liste vide) —
 * jamais une valeur inventée.
 */
import type {
  AvailabilityDetail,
  AvailabilityRequestItem,
  Brand,
  ProductAddon,
  ProductAvailability,
  Category,
  DisplayCurrency,
  PricePromotion,
  ProductDetail,
  ProductListItem,
  ProductMedia,
  ProductsQueryParams,
  SpecificationGroup,
  StockStatus,
} from "@/types/catalog";
import type {
  CategorieErp,
  DemandeDisponibiliteErp,
  DisponibiliteErp,
  DeviseAffichageErp,
  DisponibiliteProduitErp,
  FicheEnrichieErp,
  MarqueErp,
  MetaPaginationErp,
  PrixErp,
  ProduitDetailErp,
  ProduitResumeErp,
  TriCatalogue,
  TypeComplementErp,
} from "./erp-catalogue";

/**
 * `stockStatus` du site n'a que 3 états. `SUR_COMMANDE` et `INCONNUE`
 * (stock temps réel indisponible) restent commandables : affichés comme
 * stock faible, jamais comme rupture. Le détail exact passe par
 * `convertirDisponibiliteDetaillee`.
 */
export function convertirStatutStock(disponibilite: DisponibiliteErp): StockStatus {
  switch (disponibilite.statut) {
    case "EN_STOCK":
      return "IN_STOCK";
    case "STOCK_LIMITE":
    case "SUR_COMMANDE":
    case "INCONNUE":
      return "LOW_STOCK";
    case "RUPTURE":
      return "OUT_OF_STOCK";
  }
}

const ETATS_DETAILLES: Record<DisponibiliteErp["statut"], AvailabilityDetail["state"]> = {
  EN_STOCK: "IN_STOCK",
  STOCK_LIMITE: "LOW_STOCK",
  SUR_COMMANDE: "BACKORDER",
  RUPTURE: "OUT_OF_STOCK",
  INCONNUE: "UNKNOWN",
};

/** Disponibilité exacte de l'ERP (5 états, quantité restante, délai). */
export function convertirDisponibiliteDetaillee(disponibilite: DisponibiliteErp): AvailabilityDetail {
  return {
    state: ETATS_DETAILLES[disponibilite.statut],
    availableQuantity: disponibilite.quantiteDisponible,
    leadTimeDays: disponibilite.delaiApprovisionnementJours,
  };
}

const TRIS: Record<NonNullable<ProductsQueryParams["sort"]>, TriCatalogue> = {
  price_asc: "PRIX_CROISSANT",
  price_desc: "PRIX_DECROISSANT",
  newest: "NOUVEAUTES",
  // Pas de notes dans le contrat : repli sur la pertinence.
  rating: "PERTINENCE",
};

/** Traduit les paramètres de recherche du site en paramètres du contrat ERP. */
export function convertirRechercheProduits(parametres: URLSearchParams): Record<string, string | number | boolean | undefined> {
  const tri = parametres.get("sort") as ProductsQueryParams["sort"] | null;
  const nombre = (nom: string) => {
    const valeur = parametres.get(nom);
    return valeur ? Number(valeur) : undefined;
  };
  return {
    page: nombre("page"),
    limit: nombre("pageSize"),
    recherche: parametres.get("q") ?? undefined,
    categorie: parametres.get("category") ?? undefined,
    marque: parametres.get("brand") ?? undefined,
    prixMin: nombre("minPrice"),
    prixMax: nombre("maxPrice"),
    // Le contrat ne sait filtrer que « disponible uniquement ».
    disponibleUniquement: parametres.get("availability") === "IN_STOCK" ? true : undefined,
    tri: tri ? TRIS[tri] : undefined,
  };
}

/** Traduit les demandes du site vers le contrat (variante omise plutôt que vide). */
export function convertirDemandesDisponibilite(demandes: AvailabilityRequestItem[]): DemandeDisponibiliteErp[] {
  return demandes.map((demande) =>
    demande.variantId ? { produitId: demande.productId, varianteId: demande.variantId } : { produitId: demande.productId },
  );
}

export function convertirDisponibiliteProduit(reponse: DisponibiliteProduitErp): ProductAvailability {
  return {
    productId: reponse.produitId,
    variantId: reponse.varianteId,
    found: reponse.trouve,
    stockStatus: reponse.disponibilite ? convertirStatutStock(reponse.disponibilite) : null,
    availabilityState: reponse.disponibilite ? convertirDisponibiliteDetaillee(reponse.disponibilite).state : null,
    availableQuantity: reponse.disponibilite?.quantiteDisponible ?? null,
    leadTimeDays: reponse.disponibilite?.delaiApprovisionnementJours ?? null,
  };
}

/**
 * Suggestions de la barre de recherche : produits trouvés par l'ERP, et catégories
 * (à tous les niveaux) dont le nom contient le texte saisi, sans tenir compte des accents.
 */
export function construireSuggestions(texte: string, produits: ProduitResumeErp[], categories: CategorieErp[], maxCategories = 3) {
  const normaliser = (valeur: string) => valeur.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
  const recherche = normaliser(texte.trim());
  const toutes: CategorieErp[] = [];
  const aplatir = (liste: CategorieErp[]) => liste.forEach((categorie) => { toutes.push(categorie); aplatir(categorie.sousCategories); });
  aplatir(categories);
  return {
    products: produits.map((produit) => ({
      id: produit.id,
      name: produit.designation,
      slug: produit.slug,
      primaryImageUrl: produit.imagePrincipale?.url ?? "",
      salePriceXof: produit.prix.montant,
    })),
    categories: recherche
      ? toutes
          .filter((categorie) => normaliser(categorie.libelle).includes(recherche))
          .slice(0, maxCategories)
          .map((categorie) => ({ name: categorie.libelle, slug: categorie.slug }))
      : [],
  };
}

/**
 * Champs de remise d'un prix (produit, variante, complément), recopiés de l'ERP
 * sans aucun calcul : prix barré, pourcentage et promotion n'existent que si
 * l'ERP les envoie (contrat 1.5.0 : un prix barré n'existe que sous promotion).
 */
export function convertirRemise(prix: PrixErp): {
  compareAtPriceXof?: number;
  discountPercent?: number;
  promotion: PricePromotion | null;
} {
  return {
    ...(prix.montantBarre !== null ? { compareAtPriceXof: prix.montantBarre } : {}),
    ...(prix.remisePourcentage !== null ? { discountPercent: prix.remisePourcentage } : {}),
    promotion: prix.promotion ? { label: prix.promotion.libelle, endsAt: prix.promotion.finLe } : null,
  };
}

/**
 * Devises d'affichage de l'ERP, dans son ordre et sans en ajouter. Une entrée
 * sans taux positif est écartée (elle ne permettrait aucun équivalent).
 */
export function convertirDevisesAffichage(devises: DeviseAffichageErp[] = []): DisplayCurrency[] {
  return devises
    .filter((devise) => Number.isFinite(devise.tauxVersXof) && devise.tauxVersXof > 0)
    .map((devise) => ({ code: devise.code, label: devise.libelle, symbol: devise.symbole, rateToXof: devise.tauxVersXof }));
}

export function convertirMeta(meta: MetaPaginationErp | undefined) {
  if (!meta) return undefined;
  return { page: meta.page, pageSize: meta.limit, total: meta.total, totalPages: meta.totalPages };
}

export function convertirCategorie(categorie: CategorieErp, parentId: string | null = null, ordre = 1): Category {
  return {
    id: categorie.id,
    parentId,
    name: categorie.libelle,
    slug: categorie.slug,
    sortOrder: ordre,
    children: categorie.sousCategories.map((enfant, index) => convertirCategorie(enfant, categorie.id, index + 1)),
    productCount: categorie.nombreProduits,
  };
}

export function convertirMarque(marque: MarqueErp): Brand {
  // Le contrat n'expose pas d'identifiant de marque : le slug est stable et unique.
  return { id: marque.slug, name: marque.libelle, slug: marque.slug, productCount: marque.nombreProduits };
}

export function convertirProduitResume(produit: ProduitResumeErp): ProductListItem {
  const resume: ProductListItem = {
    id: produit.id,
    slug: produit.slug,
    name: produit.designation,
    brand: { id: produit.marque.slug, name: produit.marque.libelle, slug: produit.marque.slug },
    category: { id: produit.categorie.id, name: produit.categorie.libelle, slug: produit.categorie.slug },
    salePriceXof: produit.prix.montant,
    primaryImageUrl: produit.imagePrincipale?.url ?? "",
    tags: produit.nouveaute ? ["Nouveauté"] : [],
    // Contrat 1.3.0 ; un ERP 1.2.0 n'envoie pas d'avis → « aucun avis ».
    ratingAverage: produit.avis?.noteMoyenne ?? 0,
    ratingCount: produit.avis?.nombreAvis ?? 0,
    stockStatus: convertirStatutStock(produit.disponibilite),
    availability: convertirDisponibiliteDetaillee(produit.disponibilite),
    ...convertirRemise(produit.prix),
    hasVariants: produit.aDesVariantes,
    // Étape 3 (E2) : seconde vue au survol, absente si l'article n'a qu'une image.
    ...(produit.imageSecondaireUrl && { secondaryImageUrl: produit.imageSecondaireUrl }),
  };
  return resume;
}

function premierePhrase(texte: string): string {
  const fin = texte.search(/[.!?](\s|$)/);
  return fin === -1 ? texte : texte.slice(0, fin + 1);
}

function formaterPoids(poidsKg: number): string {
  return poidsKg < 1 ? `${Math.round(poidsKg * 1000)} g` : `${String(poidsKg).replace(".", ",")} kg`;
}

function regrouperCaracteristiques(produit: ProduitDetailErp): SpecificationGroup[] {
  const groupes = new Map<string, SpecificationGroup>();
  for (const caracteristique of produit.caracteristiques) {
    const nom = caracteristique.groupe ?? "Caractéristiques";
    const groupe = groupes.get(nom) ?? { group: nom, items: [] };
    groupe.items.push({ label: caracteristique.libelle, value: caracteristique.valeur });
    groupes.set(nom, groupe);
  }
  // Informations fournies par l'ERP hors caractéristiques : affichées dans le même tableau.
  const informations = [
    { label: "Référence fabricant", value: produit.reference },
    { label: "Code article", value: produit.codeArticle },
    ...(produit.garantieJours ? [{ label: "Garantie", value: `${Math.round(produit.garantieJours / 30)} mois` }] : []),
    ...(produit.poidsKg !== null ? [{ label: "Poids", value: formaterPoids(produit.poidsKg) }] : []),
    ...(produit.dimensions ? [{ label: "Dimensions", value: produit.dimensions }] : []),
  ].filter((ligne) => ligne.value);
  return [...groupes.values(), { group: "Informations produit", items: informations }];
}

const identifiantOption = (groupe: string, valeur: string) => `opt-${groupe}-${valeur}`.toLowerCase();

/**
 * Options de la fiche. Contrat 1.3.0 : un sélecteur par groupe (RAM, stockage,
 * couleur...), chaque variante pointant vers sa valeur dans chaque groupe ; le
 * prix reste celui de la variante. Sans groupes (ERP 1.2.0 ou produit simple) :
 * chaque variante devient une option d'un unique groupe « Configuration ».
 */
function construireOptions(produit: ProduitDetailErp): Pick<ProductDetail, "optionGroups" | "variants"> {
  const groupes = produit.groupesOptions ?? [];
  const parGroupes = groupes.length > 0;
  const optionGroups: ProductDetail["optionGroups"] = parGroupes
    ? groupes.map((groupe) => ({
        id: `opt-${groupe.code}`.toLowerCase(),
        name: groupe.libelle,
        code: groupe.code,
        selectionType: "SINGLE",
        required: true,
        options: groupe.options.map((option) => ({
          id: identifiantOption(groupe.code, option.code),
          label: option.libelle,
          code: option.code,
        })),
      }))
    : produit.variantes.length > 0
      ? [
          {
            id: "opt-configuration",
            name: "Configuration",
            code: "configuration",
            selectionType: "SINGLE",
            required: true,
            options: produit.variantes.map((variante) => ({
              id: `opt-${variante.id}`,
              label: variante.libelle,
              code: variante.code,
            })),
          },
        ]
      : [];
  const variants = produit.variantes.map((variante) => ({
    id: variante.id,
    sku: variante.code,
    priceDeltaXof: variante.prix.montant - produit.prix.montant,
    ...convertirRemise(variante.prix),
    optionIds: parGroupes
      ? (variante.options ?? []).map((option) => identifiantOption(option.groupe, option.valeur))
      : [`opt-${variante.id}`],
    stockStatus: convertirStatutStock(variante.disponibilite),
    availability: convertirDisponibiliteDetaillee(variante.disponibilite),
  }));
  return { optionGroups, variants };
}

const CATEGORIES_COMPLEMENT: Record<TypeComplementErp, NonNullable<ProductAddon["category"]>> = {
  LICENCE: "LICENCE",
  STOCKAGE: "STORAGE",
  ACCESSOIRE: "ACCESSORY",
  SERVICE: "SERVICE",
};

/** Compléments 1.3.0 → accessoires/services du site ; licences et stockage gardent leur catégorie. */
export function convertirComplements(complements: FicheEnrichieErp["complements"] = []): ProductAddon[] {
  return complements.map((complement) => {
    const addon: ProductAddon = {
      id: complement.id,
      name: complement.libelle,
      addonType: complement.type === "ACCESSOIRE" ? "ACCESSORY" : "SERVICE",
      priceXof: complement.prix.montant,
      isRequired: false,
      category: CATEGORIES_COMPLEMENT[complement.type],
      ...convertirRemise(complement.prix),
    };
    if (complement.description) addon.description = complement.description;
    return addon;
  });
}

function convertirImages(images: ProduitDetailErp["images"]): ProductMedia[] {
  return [...images]
    .sort((a, b) => a.ordre - b.ordre)
    .map((image) => ({
      id: `img-${image.ordre}`,
      type: "image" as const,
      url: image.url,
      isPrimary: image.principale,
      sortOrder: image.ordre,
    }));
}

/** Vidéos (champ proposé, pas encore au contrat) : après les photos, dans l'ordre de l'ERP. */
export function convertirVideos(videos: ProduitDetailErp["videos"] = []): ProductMedia[] {
  return [...videos]
    .sort((a, b) => a.ordre - b.ordre)
    .map((video) => ({
      id: `video-${video.ordre}`,
      type: "video" as const,
      url: video.url,
      isPrimary: false,
      sortOrder: 1000 + video.ordre,
      title: video.titre,
      ...(video.vignetteUrl ? { posterUrl: video.vignetteUrl } : {}),
      ...(video.dureeSecondes ? { durationSeconds: video.dureeSecondes } : {}),
    }));
}

export function convertirProduitDetail(produit: ProduitDetailErp): ProductDetail {
  const description = produit.description ?? "";
  const avisRecents = produit.avisRecents ?? [];
  const resume = convertirProduitResume(produit);
  return {
    ...resume,
    manufacturerReference: produit.reference,
    breadcrumb: produit.filAriane.map((categorie) => ({ name: categorie.libelle, slug: categorie.slug })),
    deliveryEstimates: (produit.delaisLivraisonIndicatifs ?? []).map((delai) => ({ label: delai.libelle, delay: delai.delai })),
    shortDescription: premierePhrase(description),
    description,
    warrantyMonths: produit.garantieJours ? Math.round(produit.garantieJours / 30) : 0,
    highlights: produit.pointsForts ?? [],
    specifications: regrouperCaracteristiques(produit),
    boxContents: [],
    media: [...convertirImages(produit.images), ...convertirVideos(produit.videos)],
    ...construireOptions(produit),
    addons: convertirComplements(produit.complements),
    servicePlans: [],
    showroomAvailability: (produit.disponibilitesParSite ?? []).map((site) => ({
      siteId: site.siteId,
      siteName: site.libelle,
      stockStatus: convertirStatutStock(site.disponibilite),
    })),
    reviews: {
      average: resume.ratingAverage,
      count: resume.ratingCount,
      items: avisRecents.map((avis, index) => ({
        id: `avis-${index + 1}`,
        author: avis.auteur,
        rating: avis.note,
        comment: avis.commentaire,
        createdAt: avis.date,
      })),
    },
    questions: [],
  };
}
