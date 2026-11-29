import { afterEach, describe, expect, it, vi } from "vitest";
import {
  demandeFiltresMultiples,
  fusionnerProduits,
  garderMarques,
  lireListe,
  paginer,
  rechercherProduitsMultiples,
  requetesErp,
} from "./catalogue-multiple";
import type { ProduitResumeErp } from "./erp-catalogue";

const produit = (id: string, montant: number, designation = id, nouveaute = false): ProduitResumeErp => ({
  id,
  slug: id,
  codeArticle: id,
  designation,
  marque: { libelle: "HP", slug: "hp" },
  categorie: { id: "c1", libelle: "Portables", slug: "ordinateurs-portables" },
  prix: { montant, montantBarre: null, remisePourcentage: null, devise: "XOF" },
  disponibilite: { statut: "EN_STOCK", quantiteDisponible: null, delaiApprovisionnementJours: null },
  imagePrincipale: null,
  nouveaute,
  aDesVariantes: false,
});

describe("lireListe / demandeFiltresMultiples", () => {
  it("découpe, nettoie et dédoublonne une liste de slugs", () => {
    expect(lireListe("hp, dell,,hp")).toEqual(["hp", "dell"]);
    expect(lireListe(undefined)).toEqual([]);
  });

  it("ne passe en mode multiple qu'au-delà d'une valeur", () => {
    expect(demandeFiltresMultiples({ categorie: "a", marque: "hp" })).toBe(false);
    expect(demandeFiltresMultiples({ categorie: "a,b" })).toBe(true);
    expect(demandeFiltresMultiples({ marque: "hp,dell" })).toBe(true);
  });
});

describe("requetesErp / garderMarques", () => {
  it("une requête par catégorie, jamais une par couple catégorie × marque", () => {
    expect(requetesErp(["a", "b"], ["hp", "dell"])).toEqual([{ categorie: "a" }, { categorie: "b" }]);
  });

  it("une marque seule part avec chaque catégorie", () => {
    expect(requetesErp(["a", "b"], ["hp"])).toEqual([
      { categorie: "a", marque: "hp" },
      { categorie: "b", marque: "hp" },
    ]);
  });

  it("sans catégorie : une requête par marque", () => {
    expect(requetesErp([], ["hp", "dell"])).toEqual([{ marque: "hp" }, { marque: "dell" }]);
  });

  it("filtre les marques cochées dans les produits reçus (OU), sans rien retirer pour une seule marque", () => {
    const dell = { ...produit("d", 1), marque: { libelle: "Dell", slug: "dell" } };
    const lenovo = { ...produit("l", 1), marque: { libelle: "Lenovo", slug: "lenovo" } };
    expect(garderMarques([produit("h", 1), dell, lenovo], ["hp", "dell"]).map((p) => p.id)).toEqual(["h", "d"]);
    expect(garderMarques([produit("h", 1), dell], ["hp"]).map((p) => p.id)).toEqual(["h", "d"]);
  });
});

describe("fusionnerProduits", () => {
  const a = produit("a", 300, "Zeta");
  const b = produit("b", 100, "Alpha", true);
  const c = produit("c", 200, "Beta");

  it("retire les doublons et garde l'ordre de l'ERP en pertinence", () => {
    expect(fusionnerProduits([[a, b], [b, c]]).map((p) => p.id)).toEqual(["a", "b", "c"]);
  });

  it("trie par prix, nom ou nouveauté", () => {
    expect(fusionnerProduits([[a, b, c]], "PRIX_CROISSANT").map((p) => p.id)).toEqual(["b", "c", "a"]);
    expect(fusionnerProduits([[a, b, c]], "PRIX_DECROISSANT").map((p) => p.id)).toEqual(["a", "c", "b"]);
    expect(fusionnerProduits([[a, b, c]], "NOM_A_Z").map((p) => p.id)).toEqual(["b", "c", "a"]);
    expect(fusionnerProduits([[a, b, c]], "NOUVEAUTES").map((p) => p.id)).toEqual(["b", "a", "c"]);
  });
});

describe("paginer", () => {
  it("découpe la page demandée et calcule la méta", () => {
    expect(paginer([1, 2, 3, 4, 5], 2, 2)).toEqual({ data: [3, 4], meta: { page: 2, limit: 2, total: 5, totalPages: 3 } });
    expect(paginer([], 1, 12).meta).toEqual({ page: 1, limit: 12, total: 0, totalPages: 1 });
  });

  it("ramène une page ou une taille invalide aux valeurs par défaut, et plafonne la taille à 100", () => {
    expect(paginer([1, 2, 3], -1, 2)).toEqual({ data: [1, 2], meta: { page: 1, limit: 2, total: 3, totalPages: 2 } });
    expect(paginer([1, 2, 3], Number.NaN, 0).meta).toMatchObject({ page: 1, limit: 20 });
    expect(paginer([1, 2, 3], 1, 100_000).meta.limit).toBe(100);
  });
});

describe("rechercherProduitsMultiples", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
  });

  it("interroge l'ERP par combinaison, ignore un slug inconnu (404) et pagine le tout", async () => {
    vi.stubEnv("ERP_CLE_CANAL", "cle-test");
    const appels: string[] = [];
    vi.stubGlobal(
      "fetch",
      vi.fn(async (url: string) => {
        const recherche = new URL(url).searchParams;
        appels.push(`${recherche.get("categorie")}|${recherche.get("limit")}`);
        if (recherche.get("categorie") === "inconnue") {
          return new Response(JSON.stringify({ success: false, error: { code: "CATEGORIE_INTROUVABLE", message: "" } }), { status: 404 });
        }
        const data = recherche.get("categorie") === "a" ? [produit("p1", 500), produit("p2", 100)] : [produit("p2", 100), produit("p3", 300)];
        return new Response(JSON.stringify({ success: true, data, meta: { page: 1, limit: 100, total: 2, totalPages: 1 } }));
      }),
    );

    const resultat = await rechercherProduitsMultiples({ categorie: "a,b,inconnue", tri: "PRIX_CROISSANT", page: 1, limit: 2 });

    expect(appels.sort()).toEqual(["a|100", "b|100", "inconnue|100"]);
    expect(resultat.data.map((p) => p.id)).toEqual(["p2", "p3"]);
    expect(resultat.meta).toEqual({ page: 1, limit: 2, total: 3, totalPages: 2 });
  });

  it("plusieurs catégories et plusieurs marques : une lecture par catégorie, marques filtrées par le BFF", async () => {
    vi.stubEnv("ERP_CLE_CANAL", "cle-test");
    const appels: string[] = [];
    const dell = { ...produit("p-dell", 200), marque: { libelle: "Dell", slug: "dell" } };
    const lenovo = { ...produit("p-lenovo", 300), marque: { libelle: "Lenovo", slug: "lenovo" } };
    vi.stubGlobal(
      "fetch",
      vi.fn(async (url: string) => {
        const recherche = new URL(url).searchParams;
        appels.push(`${recherche.get("categorie")}|${recherche.get("marque")}`);
        return new Response(
          JSON.stringify({ success: true, data: [produit("p-hp", 100), dell, lenovo], meta: { page: 1, limit: 100, total: 3, totalPages: 1 } }),
        );
      }),
    );

    const resultat = await rechercherProduitsMultiples({ categorie: "a,b", marque: "hp,dell" });

    expect(appels.sort()).toEqual(["a|null", "b|null"]);
    expect(resultat.data.map((p) => p.id)).toEqual(["p-hp", "p-dell"]);
  });

  it("refuse plus de 20 valeurs dans un filtre, sans appeler l'ERP (400 VALIDATION_INVALIDE)", async () => {
    vi.stubEnv("ERP_CLE_CANAL", "cle-test");
    const fetch = vi.fn();
    vi.stubGlobal("fetch", fetch);
    const marques = Array.from({ length: 21 }, (_, index) => `m${index}`).join(",");

    await expect(rechercherProduitsMultiples({ marque: marques })).rejects.toMatchObject({ statut: 400, code: "VALIDATION_INVALIDE" });
    expect(fetch).not.toHaveBeenCalled();
  });
});
