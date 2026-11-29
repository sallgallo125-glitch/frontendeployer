import { describe, expect, it } from "vitest";
import {
  construireSuggestions,
  convertirCategorie,
  convertirDemandesDisponibilite,
  convertirDisponibiliteDetaillee,
  convertirDisponibiliteProduit,
  convertirMeta,
  convertirProduitDetail,
  convertirProduitResume,
  convertirRemise,
  convertirRechercheProduits,
  convertirStatutStock,
  convertirVideos,
} from "./convertir-catalogue";
import type { DisponibiliteErp, ProduitDetailErp } from "./erp-catalogue";

const dispo = (statut: DisponibiliteErp["statut"]): DisponibiliteErp => ({
  statut,
  quantiteDisponible: null,
  delaiApprovisionnementJours: null,
});

const produit: ProduitDetailErp = {
  id: "p1",
  slug: "lenovo-ideapad-prd-2026-0001",
  codeArticle: "PRD-2026-0001",
  designation: "Lenovo IdeaPad",
  marque: { libelle: "Lenovo", slug: "lenovo" },
  categorie: { id: "c2", libelle: "Ordinateurs portables", slug: "ordinateurs-portables" },
  prix: { montant: 425000, montantBarre: 459000, remisePourcentage: 7, devise: "XOF" },
  disponibilite: dispo("EN_STOCK"),
  imagePrincipale: { url: "https://img/1.png", texteAlternatif: "face", principale: true, ordre: 1 },
  nouveaute: true,
  aDesVariantes: true,
  reference: "82XB",
  description: "Portable fin et léger. Garantie 1 an.",
  caracteristiques: [
    { groupe: "Mémoire", libelle: "RAM", valeur: "8 Go" },
    { groupe: "Mémoire", libelle: "Disque", valeur: "512 Go" },
    { groupe: null, libelle: "Couleur", valeur: "Gris" },
  ],
  images: [
    { url: "https://img/2.png", texteAlternatif: "profil", principale: false, ordre: 2 },
    { url: "https://img/1.png", texteAlternatif: "face", principale: true, ordre: 1 },
  ],
  variantes: [
    { id: "v1", code: "8GO", libelle: "8 Go / 512 Go", prix: { montant: 425000, montantBarre: null, remisePourcentage: null, devise: "XOF" }, disponibilite: dispo("EN_STOCK") },
    { id: "v2", code: "16GO", libelle: "16 Go / 512 Go", prix: { montant: 475000, montantBarre: null, remisePourcentage: null, devise: "XOF" }, disponibilite: dispo("RUPTURE") },
  ],
  garantieJours: 365,
  poidsKg: 1.6,
  dimensions: null,
  filAriane: [],
  dateMiseEnLigne: "2026-09-20",
};

describe("convertirStatutStock", () => {
  it("ramène les 5 états ERP aux 3 états du site, sur commande et inconnu restant commandables", () => {
    expect(convertirStatutStock(dispo("EN_STOCK"))).toBe("IN_STOCK");
    expect(convertirStatutStock(dispo("STOCK_LIMITE"))).toBe("LOW_STOCK");
    expect(convertirStatutStock(dispo("SUR_COMMANDE"))).toBe("LOW_STOCK");
    expect(convertirStatutStock(dispo("INCONNUE"))).toBe("LOW_STOCK");
    expect(convertirStatutStock(dispo("RUPTURE"))).toBe("OUT_OF_STOCK");
  });

  it("garde le détail exact : quantité restante, délai, stock inconnu", () => {
    expect(convertirDisponibiliteDetaillee({ statut: "STOCK_LIMITE", quantiteDisponible: 2, delaiApprovisionnementJours: null }))
      .toEqual({ state: "LOW_STOCK", availableQuantity: 2, leadTimeDays: null });
    expect(convertirDisponibiliteDetaillee({ statut: "SUR_COMMANDE", quantiteDisponible: null, delaiApprovisionnementJours: 10 }))
      .toEqual({ state: "BACKORDER", availableQuantity: null, leadTimeDays: 10 });
    expect(convertirDisponibiliteDetaillee(dispo("INCONNUE")).state).toBe("UNKNOWN");
  });
});

describe("convertirRechercheProduits", () => {
  it("traduit les paramètres du site vers ceux du contrat", () => {
    const parametres = new URLSearchParams("q=ideapad&category=informatique&brand=lenovo&minPrice=1000&maxPrice=9000&page=2&pageSize=12&sort=price_desc&availability=IN_STOCK");
    expect(convertirRechercheProduits(parametres)).toEqual({
      recherche: "ideapad",
      categorie: "informatique",
      marque: "lenovo",
      prixMin: 1000,
      prixMax: 9000,
      page: 2,
      limit: 12,
      tri: "PRIX_DECROISSANT",
      disponibleUniquement: true,
    });
  });

  it("replie le tri par note (absent du contrat) sur la pertinence", () => {
    expect(convertirRechercheProduits(new URLSearchParams("sort=rating"))["tri"]).toBe("PERTINENCE");
  });
});

describe("disponibilités par lot", () => {
  it("omet la variante absente plutôt que d'envoyer un champ vide à l'ERP", () => {
    expect(convertirDemandesDisponibilite([{ productId: "p1" }, { productId: "p1", variantId: "v2" }])).toEqual([
      { produitId: "p1" },
      { produitId: "p1", varianteId: "v2" },
    ]);
  });

  it("convertit une disponibilité trouvée, quantité et délai compris", () => {
    expect(
      convertirDisponibiliteProduit({
        produitId: "p1",
        varianteId: null,
        trouve: true,
        disponibilite: { statut: "STOCK_LIMITE", quantiteDisponible: 2, delaiApprovisionnementJours: null },
      }),
    ).toEqual({ productId: "p1", variantId: null, found: true, stockStatus: "LOW_STOCK", availabilityState: "LOW_STOCK", availableQuantity: 2, leadTimeDays: null });
  });

  it("signale un produit inconnu sans statut inventé", () => {
    expect(convertirDisponibiliteProduit({ produitId: "x", varianteId: "v", trouve: false, disponibilite: null })).toEqual({
      productId: "x",
      variantId: "v",
      found: false,
      stockStatus: null,
      availabilityState: null,
      availableQuantity: null,
      leadTimeDays: null,
    });
  });
});

describe("construireSuggestions", () => {
  const categories = [
    { id: "c1", code: "telephonie", libelle: "Téléphonie", slug: "telephonie", nombreProduits: 4, sousCategories: [
      { id: "c2", code: "smartphones", libelle: "Smartphones", slug: "smartphones", nombreProduits: 3, sousCategories: [] },
    ] },
  ];

  it("trouve les sous-catégories et ignore les accents", () => {
    expect(construireSuggestions("telephon", [], categories).categories).toEqual([{ name: "Téléphonie", slug: "telephonie" }]);
    expect(construireSuggestions("smart", [], categories).categories).toEqual([{ name: "Smartphones", slug: "smartphones" }]);
  });

  it("présente les produits de l'ERP au format du site", () => {
    expect(construireSuggestions("lenovo", [produit], []).products).toEqual([
      { id: "p1", name: "Lenovo IdeaPad", slug: "lenovo-ideapad-prd-2026-0001", primaryImageUrl: "https://img/1.png", salePriceXof: 425000 },
    ]);
  });
});

describe("fiche enrichie (contrat 1.3.0)", () => {
  const enrichi: ProduitDetailErp = {
    ...produit,
    avis: { noteMoyenne: 4.1, nombreAvis: 10 },
    avisRecents: [{ auteur: "Awa D.", note: 5, commentaire: "Parfait.", date: "2026-09-20T10:00:00.000Z" }],
    pointsForts: ["Garantie constructeur 12 mois assurée à Dakar"],
    disponibilitesParSite: [{ siteId: "medina", libelle: "Showroom Médina", disponibilite: dispo("STOCK_LIMITE") }],
    groupesOptions: [
      { code: "RAM", libelle: "Mémoire RAM", options: [{ code: "8GO", libelle: "8 Go" }, { code: "16GO", libelle: "16 Go" }] },
      { code: "SSD", libelle: "Stockage SSD", options: [{ code: "512GO", libelle: "512 Go" }] },
    ],
    variantes: [
      { ...produit.variantes[0]!, options: [{ groupe: "RAM", valeur: "8GO" }, { groupe: "SSD", valeur: "512GO" }] },
      { ...produit.variantes[1]!, options: [{ groupe: "RAM", valeur: "16GO" }, { groupe: "SSD", valeur: "512GO" }] },
    ],
    complements: [
      { id: "win11-pro", type: "LICENCE", libelle: "Windows 11 Pro", description: "Installé gratuitement", prix: { montant: 39000, montantBarre: 55000, remisePourcentage: 29, devise: "XOF" } },
      { id: "onduleur", type: "ACCESSOIRE", libelle: "Onduleur 650 VA", description: null, prix: { montant: 38000, montantBarre: null, remisePourcentage: null, devise: "XOF" } },
    ],
    delaisLivraisonIndicatifs: [{ libelle: "Livraison express Dakar", delai: "45 min" }],
  };
  const detail = convertirProduitDetail(enrichi);

  it("reprend la note, le nombre d'avis et les avis récents", () => {
    expect(detail).toMatchObject({ ratingAverage: 4.1, ratingCount: 10 });
    expect(detail.reviews).toEqual({
      average: 4.1,
      count: 10,
      items: [{ id: "avis-1", author: "Awa D.", rating: 5, comment: "Parfait.", createdAt: "2026-09-20T10:00:00.000Z" }],
    });
  });

  it("construit un sélecteur par groupe d'options, chaque variante pointant vers ses valeurs", () => {
    expect(detail.optionGroups.map((groupe) => groupe.name)).toEqual(["Mémoire RAM", "Stockage SSD"]);
    expect(detail.variants.map((variante) => variante.optionIds)).toEqual([
      ["opt-ram-8go", "opt-ssd-512go"],
      ["opt-ram-16go", "opt-ssd-512go"],
    ]);
  });

  it("convertit compléments, points forts, showrooms et délais", () => {
    expect(detail.addons).toEqual([
      { id: "win11-pro", name: "Windows 11 Pro", addonType: "SERVICE", priceXof: 39000, isRequired: false, category: "LICENCE", compareAtPriceXof: 55000, discountPercent: 29, promotion: null, description: "Installé gratuitement" },
      { id: "onduleur", name: "Onduleur 650 VA", addonType: "ACCESSORY", priceXof: 38000, isRequired: false, category: "ACCESSORY", promotion: null },
    ]);
    expect(detail.highlights).toEqual(["Garantie constructeur 12 mois assurée à Dakar"]);
    expect(detail.showroomAvailability).toEqual([{ siteId: "medina", siteName: "Showroom Médina", stockStatus: "LOW_STOCK" }]);
    expect(detail.deliveryEstimates).toEqual([{ label: "Livraison express Dakar", delay: "45 min" }]);
  });

  it("reste compatible avec un ERP 1.2.0 (aucun champ enrichi)", () => {
    expect(convertirProduitDetail(produit)).toMatchObject({ ratingCount: 0, highlights: [], addons: [], showroomAvailability: [] });
  });
});

describe("convertirMeta", () => {
  it("expose limit sous le nom pageSize attendu par le site", () => {
    expect(convertirMeta({ page: 1, limit: 20, total: 19, totalPages: 1 })).toEqual({ page: 1, pageSize: 20, total: 19, totalPages: 1 });
  });
});

describe("convertirCategorie", () => {
  it("conserve l'arborescence avec le parent de chaque sous-catégorie", () => {
    const categorie = convertirCategorie({
      id: "c1", code: "informatique", libelle: "Informatique", slug: "informatique", nombreProduits: 8,
      sousCategories: [{ id: "c2", code: "pc", libelle: "Ordinateurs portables", slug: "ordinateurs-portables", nombreProduits: 5, sousCategories: [] }],
    });
    expect(categorie.name).toBe("Informatique");
    expect(categorie.children?.[0]).toMatchObject({ id: "c2", parentId: "c1", sortOrder: 1 });
  });
});

describe("convertirProduitResume", () => {
  it("n'expose pas de prix barré quand l'ERP n'en donne pas", () => {
    const resume = convertirProduitResume({ ...produit, prix: { ...produit.prix, montantBarre: null } });
    expect(resume).not.toHaveProperty("compareAtPriceXof");
  });

  it("marque les nouveautés et laisse les notes à zéro (absentes du contrat)", () => {
    const resume = convertirProduitResume(produit);
    expect(resume).toMatchObject({ name: "Lenovo IdeaPad", salePriceXof: 425000, compareAtPriceXof: 459000, tags: ["Nouveauté"], ratingCount: 0 });
  });
});

describe("convertirVideos (champ proposé, pas encore au contrat)", () => {
  it("sans vidéo envoyée par l'ERP : aucune vidéo dans la galerie", () => {
    expect(convertirVideos(undefined)).toEqual([]);
    expect(convertirProduitDetail(produit).media.every((media) => media.type === "image")).toBe(true);
  });

  it("place les vidéos après les photos, dans l'ordre de l'ERP, avec vignette, titre et durée", () => {
    const detail = convertirProduitDetail({
      ...produit,
      videos: [
        { url: "https://exemple.test/b.mp4", titre: "Prise en main", vignetteUrl: null, dureeSecondes: null, ordre: 2 },
        { url: "https://exemple.test/a.mp4", titre: "Présentation", vignetteUrl: "https://exemple.test/a.jpg", dureeSecondes: 168, ordre: 1 },
      ],
    });
    const videos = detail.media.filter((media) => media.type === "video");
    expect(videos).toEqual([
      { id: "video-1", type: "video", url: "https://exemple.test/a.mp4", isPrimary: false, sortOrder: 1001, title: "Présentation", posterUrl: "https://exemple.test/a.jpg", durationSeconds: 168 },
      { id: "video-2", type: "video", url: "https://exemple.test/b.mp4", isPrimary: false, sortOrder: 1002, title: "Prise en main" },
    ]);
    expect(detail.media.at(-1)?.type).toBe("video");
    expect(detail.media[0]?.type).toBe("image");
  });
});

describe("convertirProduitDetail", () => {
  const detail = convertirProduitDetail(produit);

  it("regroupe les caractéristiques par groupe d'affichage, puis les informations produit de l'ERP", () => {
    expect(detail.specifications).toEqual([
      { group: "Mémoire", items: [{ label: "RAM", value: "8 Go" }, { label: "Disque", value: "512 Go" }] },
      { group: "Caractéristiques", items: [{ label: "Couleur", value: "Gris" }] },
      {
        group: "Informations produit",
        items: [
          { label: "Référence fabricant", value: "82XB" },
          { label: "Code article", value: "PRD-2026-0001" },
          { label: "Garantie", value: "12 mois" },
          { label: "Poids", value: "1,6 kg" },
        ],
      },
    ]);
  });

  it("expose le fil d'Ariane, la référence, la remise et la disponibilité détaillée", () => {
    const avecAriane = convertirProduitDetail({
      ...produit,
      filAriane: [{ id: "c1", libelle: "Informatique", slug: "informatique" }],
    });
    expect(avecAriane.breadcrumb).toEqual([{ name: "Informatique", slug: "informatique" }]);
    expect(avecAriane.manufacturerReference).toBe("82XB");
    expect(avecAriane.discountPercent).toBe(7);
    expect(avecAriane.variants[1]?.availability).toEqual({ state: "OUT_OF_STOCK", availableQuantity: null, leadTimeDays: null });
  });

  it("trie les images et convertit la garantie en mois", () => {
    expect(detail.media.map((media) => media.url)).toEqual(["https://img/1.png", "https://img/2.png"]);
    expect(detail.warrantyMonths).toBe(12);
    expect(detail.shortDescription).toBe("Portable fin et léger.");
  });

  it("présente chaque variante comme une option avec son écart de prix", () => {
    expect(detail.optionGroups[0]?.options.map((option) => option.label)).toEqual(["8 Go / 512 Go", "16 Go / 512 Go"]);
    expect(detail.variants[1]).toMatchObject({ sku: "16GO", priceDeltaXof: 50000, optionIds: ["opt-v2"], stockStatus: "OUT_OF_STOCK" });
  });

  it("n'a aucun groupe d'options pour un produit sans variante", () => {
    expect(convertirProduitDetail({ ...produit, variantes: [], aDesVariantes: false }).optionGroups).toEqual([]);
  });
});

describe("convertirRemise (contrat 1.5.0)", () => {
  it("recopie prix barré, pourcentage et promotion de l'ERP, sans rien calculer", () => {
    expect(
      convertirRemise({ montant: 39000, montantBarre: 55000, remisePourcentage: 29, devise: "XOF", promotion: { libelle: "Rentrée", finLe: "2026-10-21T23:59:59Z" } }),
    ).toEqual({ compareAtPriceXof: 55000, discountPercent: 29, promotion: { label: "Rentrée", endsAt: "2026-10-21T23:59:59Z" } });
  });

  it("garde une promotion sans nom ni fin, et n'invente rien sans promotion", () => {
    expect(convertirRemise({ montant: 1, montantBarre: 2, remisePourcentage: 50, devise: "XOF", promotion: { libelle: null, finLe: null } }).promotion).toEqual({ label: null, endsAt: null });
    expect(convertirRemise({ montant: 1, montantBarre: null, remisePourcentage: null, devise: "XOF", promotion: null })).toEqual({ promotion: null });
    expect(convertirRemise({ montant: 1, montantBarre: null, remisePourcentage: null, devise: "XOF" })).toEqual({ promotion: null });
  });
});

describe("convertirProduitResume — variantes", () => {
  it("indique si le produit a des variantes (la carte propose alors « Choisir »)", () => {
    expect(convertirProduitResume({ ...produit, aDesVariantes: true }).hasVariants).toBe(true);
    expect(convertirProduitResume({ ...produit, aDesVariantes: false }).hasVariants).toBe(false);
  });
});

describe("convertirProduitResume — seconde vue (Étape 3, E2)", () => {
  it("reprend imageSecondaireUrl en secondaryImageUrl, rien quand l'ERP ne l'envoie pas", () => {
    expect(convertirProduitResume({ ...produit, imageSecondaireUrl: "https://x/dos.jpg" }).secondaryImageUrl).toBe("https://x/dos.jpg");
    expect(convertirProduitResume({ ...produit }).secondaryImageUrl).toBeUndefined();
  });
});
