import { existsSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import categoriesFixture from "@/mocks/fixtures/categories.json";
import type { Category } from "@/types/catalog";
import {
  categoriesRacines,
  cleSousCategorie,
  marquesDesProduits,
  meilleurePromotion,
  normaliserCle,
  photoSousCategorie,
  photosParSousCategorie,
  totalProduits,
  trouverContenuUnivers,
} from "./megaMenu";

const categorie = (c: Partial<Category> & Pick<Category, "slug" | "name">): Category => ({
  id: c.slug,
  parentId: null,
  sortOrder: 0,
  ...c,
});

describe("méga-menu", () => {
  it("normalise accents, esperluette et espaces", () => {
    expect(normaliserCle("Image & Son")).toBe("image-et-son");
    expect(normaliserCle("  Téléphonie ")).toBe("telephonie");
  });

  it("reconnaît l'univers par le slug ou par le nom", () => {
    expect(trouverContenuUnivers({ slug: "informatique", name: "x" })?.image).toBe("informatique");
    expect(trouverContenuUnivers({ slug: "web-tel", name: "Téléphonie" })?.image).toBe(
      "smartphones",
    );
    expect(trouverContenuUnivers({ slug: "web-img", name: "Image et son" })?.image).toBe(
      "multimedia",
    );
    expect(
      trouverContenuUnivers({ slug: "smartphones-tablettes", name: "Smartphones & Tablettes" })
        ?.image,
    ).toBe("smartphones");
  });

  it("ne prête aucun contenu à une catégorie inconnue", () => {
    expect(trouverContenuUnivers({ slug: "bagagerie", name: "Bagagerie" })).toBeNull();
  });

  it("garde les racines dans l'ordre du catalogue", () => {
    const racines = categoriesRacines([
      categorie({ slug: "b", name: "B", sortOrder: 2 }),
      categorie({ slug: "enfant", name: "Enfant", parentId: "a" }),
      categorie({ slug: "a", name: "A", sortOrder: 1 }),
    ]);
    expect(racines.map((c) => c.slug)).toEqual(["a", "b"]);
  });

  it("additionne les produits, ou ne donne aucun total s'il manque un nombre", () => {
    expect(
      totalProduits([
        categorie({ slug: "a", name: "A", productCount: 221 }),
        categorie({ slug: "b", name: "B", productCount: 145 }),
      ]),
    ).toBe(366);
    expect(
      totalProduits([
        categorie({ slug: "a", name: "A", productCount: 3 }),
        categorie({ slug: "b", name: "B" }),
      ]),
    ).toBeNull();
    expect(totalProduits([])).toBeNull();
  });

  it("classe les marques par nombre de produits, sans doublon, avec un plafond", () => {
    const p = (slug: string) => ({ brand: { id: slug, slug, name: slug.toUpperCase() } });
    const marques = marquesDesProduits(
      [p("hp"), p("dell"), p("hp"), p("acer"), p("dell"), p("hp")],
      2,
    );
    expect(marques).toEqual([
      { slug: "hp", name: "HP" },
      { slug: "dell", name: "DELL" },
    ]);
  });

  it("prend la photo du produit le plus récent de chaque sous-catégorie", () => {
    const p = (slug: string, image: string) => ({
      category: { id: slug, name: slug, slug },
      primaryImageUrl: image,
    });
    const photos = photosParSousCategorie(
      [
        p("portables", "a.jpg"),
        p("ecrans", ""),
        p("portables", "b.jpg"),
        p("ecrans", "c.jpg"),
        p("autre", "d.jpg"),
      ],
      ["portables", "ecrans", "souris"],
    );
    expect(photos.get("portables")).toBe("a.jpg");
    expect(photos.get("ecrans")).toBe("c.jpg");
    expect(photos.has("souris")).toBe(false);
    expect(photos.has("autre")).toBe(false);
  });

  it("place Informatique en premier, puis les univers dans l'ordre de la maquette", () => {
    const noms = [
      "Électroménager",
      "Jeux vidéo & consoles",
      "Informatique",
      "Multimédia & audio",
      "Smartphones & tablettes",
    ];
    const racines = categoriesRacines(
      noms.map((name) => categorie({ slug: name, name, sortOrder: 0 })),
    );
    expect(racines.map((c) => c.name)).toEqual([
      "Informatique",
      "Smartphones & tablettes",
      "Multimédia & audio",
      "Électroménager",
      "Jeux vidéo & consoles",
    ]);
  });

  it("met les catégories inconnues après les univers reconnus", () => {
    const racines = categoriesRacines([
      categorie({ slug: "bagagerie", name: "Bagagerie", sortOrder: 1 }),
      categorie({ slug: "informatique", name: "Informatique", sortOrder: 9 }),
    ]);
    expect(racines.map((c) => c.slug)).toEqual(["informatique", "bagagerie"]);
  });

  it("normalise le nom d'une sous-catégorie sans tenir compte de « & », « et » ni de l'apostrophe", () => {
    expect(cleSousCategorie("Switch & points d'accès")).toBe(
      cleSousCategorie("Switch et points d’accès"),
    );
    expect(cleSousCategorie("Enregistreurs NVR / DVR")).toBe(
      cleSousCategorie("Enregistreurs NVR et DVR"),
    );
    expect(photoSousCategorie("Inconnue")).toBeUndefined();
  });

  it("chaque sous-catégorie du catalogue fictif a sa photo, et le fichier existe", () => {
    const sous = (categoriesFixture as { children?: { name: string }[] }[]).flatMap(
      (r) => r.children ?? [],
    );
    expect(sous.length).toBeGreaterThanOrEqual(50);
    for (const { name } of sous) {
      const photo = photoSousCategorie(name);
      expect(photo, name).toBeDefined();
      expect(existsSync(join(process.cwd(), "public", photo as string)), name).toBe(true);
    }
  });
});

describe("meilleurePromotion", () => {
  const produit = (name: string, salePriceXof: number, compareAtPriceXof: number | null, discountPercent?: number) => ({
    name,
    salePriceXof,
    ...(compareAtPriceXof === null ? {} : { compareAtPriceXof }),
    ...(discountPercent === undefined ? {} : { discountPercent }),
  });

  it("garde la plus forte remise envoyée par l'ERP", () => {
    const produits = [produit("A", 90, 100, 10), produit("B", 70, 100, 30), produit("C", 80, 100, 20)];
    expect(meilleurePromotion(produits)?.name).toBe("B");
  });

  it("ne retient aucune remise sans prix barré réel (jamais un pourcentage inventé)", () => {
    expect(meilleurePromotion([produit("A", 100, null, 15), produit("B", 100, 100, 5), produit("C", 100, 120)])).toBeNull();
  });

  it("renvoie null sans promotion en cours (catalogue réel d'aujourd'hui)", () => {
    expect(meilleurePromotion([produit("A", 100, null), produit("B", 50, null)])).toBeNull();
  });
});
