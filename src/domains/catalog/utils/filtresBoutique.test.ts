import { describe, expect, it } from "vitest";
import type { Category } from "@/types/catalog";
import {
  categoriesAvecReferentiel,
  categoriesDeLaMarque,
  categoriesDemandees,
  construireCategoriesBoutique,
  construireMarquesBoutique,
  ecrireSelection,
  lireSelection,
  slugifier,
} from "./filtresBoutique";

const categorie = (slug: string, name: string, productCount: number, children: Category[] = []): Category => ({
  id: slug,
  parentId: null,
  name,
  slug,
  sortOrder: 1,
  productCount,
  children,
});

const api: Category[] = [
  categorie("informatique", "Informatique", 8, [categorie("ordinateurs-portables", "Ordinateurs portables", 5)]),
  categorie("impression", "Impression", 5, [categorie("imprimantes", "Imprimantes", 3)]),
];

describe("categoriesAvecReferentiel (méga-menu)", () => {
  const arbre = categoriesAvecReferentiel(api, [
    {
      nom: "Informatique",
      erp: "informatique",
      sousCategories: [{ nom: "Ordinateur portable", erp: "ordinateurs-portables" }, { nom: "Webcam" }],
    },
    { nom: "Électroménager", sousCategories: [{ nom: "Réfrigérateur" }] },
  ]);

  it("garde l'identifiant et le nombre de l'ERP pour une catégorie connue", () => {
    expect(arbre[0]).toMatchObject({ id: "informatique", parentId: null, name: "Informatique", productCount: 8 });
    expect(arbre[0]!.children?.[0]).toMatchObject({ id: "ordinateurs-portables", parentId: "informatique", productCount: 5 });
  });

  it("ajoute les catégories vides avec 0 produit, rattachées à leur parent", () => {
    expect(arbre[0]!.children?.[1]).toMatchObject({ id: "referentiel-webcam", parentId: "informatique", productCount: 0 });
    expect(arbre[1]).toMatchObject({ id: "referentiel-electromenager", parentId: null, productCount: 0 });
    expect(arbre[1]!.children?.[0]).toMatchObject({ slug: "refrigerateur", parentId: "referentiel-electromenager" });
  });

  it("garde à la fin les catégories de l'ERP que le référentiel ne couvre pas", () => {
    expect(arbre.at(-1)).toMatchObject({ slug: "impression", productCount: 5 });
  });
});

describe("construireCategoriesBoutique", () => {
  const filtres = construireCategoriesBoutique(api, [
    {
      nom: "Informatique",
      erp: "informatique",
      sousCategories: [{ nom: "Ordinateur portable", erp: "ordinateurs-portables" }, { nom: "Webcam" }],
    },
    { nom: "Électroménager", sousCategories: [{ nom: "Micro-ondes" }] },
  ]);

  it("affiche le référentiel même sans produit, relié à l'ERP par slug", () => {
    expect(filtres[0]).toMatchObject({ nom: "Informatique", slug: "informatique", connue: true, nombre: 8 });
    expect(filtres[0]?.sousCategories).toEqual([
      { nom: "Ordinateur portable", slug: "ordinateurs-portables", connue: true, nombre: 5, sousCategories: [] },
      { nom: "Webcam", slug: "webcam", connue: false, nombre: 0, sousCategories: [] },
    ]);
    expect(filtres[1]).toMatchObject({ nom: "Électroménager", slug: "electromenager", connue: false, nombre: 0 });
  });

  it("ajoute à la fin les catégories de l'ERP que le référentiel ne couvre pas", () => {
    expect(filtres.map((filtre) => filtre.nom)).toEqual(["Informatique", "Électroménager", "Impression"]);
    expect(filtres[2]?.sousCategories[0]).toMatchObject({ nom: "Imprimantes", connue: true, nombre: 3 });
  });
});

describe("construireMarquesBoutique", () => {
  it("fusionne référentiel et ERP, sans doublon, par ordre alphabétique", () => {
    const marques = construireMarquesBoutique(
      [
        { id: "apple", name: "Apple", slug: "apple", productCount: 2 },
        { id: "tecno", name: "Tecno", slug: "tecno", productCount: 3 },
      ],
      ["Zebra", "Apple", "TP-Link"],
    );
    expect(marques.map((marque) => `${marque.nom}:${marque.nombre}:${marque.connue}`)).toEqual([
      "Apple:2:true",
      "Tecno:3:true",
      "TP-Link:0:false",
      "Zebra:0:false",
    ]);
  });
});

describe("slugifier", () => {
  it("suit la règle de l'ERP", () => {
    expect(slugifier("Clé wifi & carte réseau")).toBe("cle-wifi-carte-reseau");
    expect(slugifier("TP-Link")).toBe("tp-link");
  });
});

describe("sélection multiple", () => {
  it("lit et écrit la liste portée par l'URL", () => {
    expect(lireSelection("hp,dell,hp")).toEqual(["hp", "dell"]);
    expect(lireSelection(undefined)).toEqual([]);
    expect(ecrireSelection(["hp", "dell"])).toBe("hp,dell");
    expect(ecrireSelection([])).toBeUndefined();
  });

  it("une racine s'efface derrière ses sous-catégories cochées ; les entrées inconnues sont retirées", () => {
    const arbre = construireCategoriesBoutique(api, []);
    expect(categoriesDemandees(arbre, ["informatique", "impression"])).toEqual(["informatique", "impression"]);
    expect(categoriesDemandees(arbre, ["informatique", "ordinateurs-portables", "impression"])).toEqual([
      "ordinateurs-portables",
      "impression",
    ]);
    expect(categoriesDemandees(arbre, ["inexistante"])).toEqual([]);
  });
});

describe("categoriesDeLaMarque", () => {
  const arbre = construireCategoriesBoutique(api, [
    {
      nom: "Informatique",
      erp: "informatique",
      sousCategories: [{ nom: "Ordinateur portable", erp: "ordinateurs-portables" }, { nom: "Webcam" }],
    },
    { nom: "Électroménager", sousCategories: [{ nom: "Micro-ondes" }] },
  ]);

  it("ne garde que les rayons de la marque, et leurs seules sous-catégories concernées", () => {
    expect(categoriesDeLaMarque(arbre, ["ordinateurs-portables"])).toEqual([
      expect.objectContaining({
        slug: "informatique",
        sousCategories: [expect.objectContaining({ slug: "ordinateurs-portables" })],
      }),
    ]);
  });

  it("garde une racine où la marque a des produits rangés directement, sans ses sous-catégories vides", () => {
    expect(categoriesDeLaMarque(arbre, ["impression"])).toEqual([expect.objectContaining({ slug: "impression", sousCategories: [] })]);
  });

  it("aucun rayon pour une marque sans produit", () => {
    expect(categoriesDeLaMarque(arbre, [])).toEqual([]);
  });
});
