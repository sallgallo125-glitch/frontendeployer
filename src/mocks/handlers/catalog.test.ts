import { describe, expect, it } from "vitest";
import type { Brand } from "@/types/catalog";
import brandsFixture from "../fixtures/brands.json";
import productsFixture from "../fixtures/products.json";
import { brandPageRows } from "./catalog";

const complete: Brand = {
  id: "brand-hp",
  name: "HP",
  slug: "hp",
  logoUrl: "/logos/partenaires/hp.svg",
  description: "PC, imprimantes, consommables",
  seoTitle: "HP chez LO Multimédia",
};

describe("brandPageRows", () => {
  it("marque prête une page complète avec au moins un produit", () => {
    const [row] = brandPageRows([complete], [{ brand: { slug: "hp" } }, { brand: { slug: "apple" } }]);
    expect(row).toMatchObject({ url: "/marque/hp", productCount: 1, missing: [], status: "READY" });
  });

  it("liste ce qui manque à une page à enrichir", () => {
    const { logoUrl: _logo, seoTitle: _titre, ...sansLogoNiTitre } = complete;
    const [row] = brandPageRows([sansLogoNiTitre], []);
    expect(row).toMatchObject({
      seoTitle: null,
      productCount: 0,
      missing: ["Logo", "Titre SEO", "Produits en ligne"],
      status: "TO_ENRICH",
    });
  });

  it("couvre les 44 marques des fixtures avec des slugs uniques", () => {
    const rows = brandPageRows(brandsFixture as Brand[], productsFixture);
    expect(rows).toHaveLength(44);
    expect(new Set(rows.map((row) => row.slug)).size).toBe(44);
  });
});
