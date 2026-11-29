import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import type { ProductDetail } from "@/types/catalog";
import { SectionsFiche } from "./SectionsFiche";

const produitVide = {
  description: "",
  highlights: [],
  specifications: [],
  boxContents: [],
  warrantyMonths: 0,
  reviews: { count: 0, average: 0, items: [] },
} as unknown as ProductDetail;

const produitComplet = {
  ...produitVide,
  description: "Un ordinateur polyvalent.",
  highlights: ["Écran Full HD"],
  specifications: [
    { group: "Processeur", items: [{ label: "Processeur", value: "Intel Core i5" }] },
    { group: "Mémoire", items: [{ label: "RAM", value: "8 Go" }] },
    { group: "Stockage", items: [{ label: "SSD", value: "512 Go" }] },
    { group: "Écran", items: [{ label: "Écran", value: "15,6 pouces" }] },
  ],
  boxContents: ["Chargeur"],
  warrantyMonths: 12,
  reviews: {
    count: 1,
    average: 4.5,
    items: [{ id: "1", author: "Awa D.", rating: 4.5, comment: "Très bien", createdAt: "2026-10-01T10:00:00Z" }],
  },
} as unknown as ProductDetail;

const rendre = (product: ProductDetail, onglet: "description" | "avis" | "livraison" = "description") =>
  renderToStaticMarkup(<SectionsFiche product={product} onglet={onglet} onChangerOnglet={() => {}} />);

describe("SectionsFiche", () => {
  it("produit complet : trois onglets et les trois blocs sous Description", () => {
    const html = rendre(produitComplet);
    expect(html).toContain("Avis clients");
    expect(html).toContain("Livraison &amp; retours");
    expect(html).toContain("Caractéristiques principales");
    expect(html).toContain("Détails techniques");
    expect(html).toContain("Écran Full HD");
    expect(html).toContain("Chargeur");
  });

  it("3 caractéristiques ou moins : pas de bloc principal, le panneau les montre déjà", () => {
    const html = rendre({ ...produitComplet, specifications: (produitComplet.specifications as ProductDetail["specifications"]).slice(0, 3) });
    expect(html).not.toContain("Caractéristiques principales");
    expect(html).toContain("Détails techniques");
  });

  it("sans avis : pas d'onglet Avis et aucune note inventée", () => {
    const html = rendre({ ...produitComplet, reviews: produitVide.reviews });
    expect(html).not.toContain("Avis clients");
    expect(html).not.toContain("0/5");
  });

  it("produit sans contenu : un bloc Garantie et retours, sans barre d'onglets", () => {
    const html = rendre(produitVide);
    expect(html).toContain("Garantie et retours");
    expect(html).not.toContain('role="tablist"');
    expect(html).not.toContain("Caractéristiques principales");
  });

  it("onglet demandé absent : le premier onglet disponible s'ouvre", () => {
    const html = rendre({ ...produitComplet, reviews: produitVide.reviews }, "avis");
    expect(html).toContain("Caractéristiques principales");
  });

  it("n'annonce une garantie que si sa durée est connue", () => {
    expect(rendre(produitVide)).not.toContain("Garantie constructeur");
    expect(rendre(produitComplet, "livraison")).toContain("Garantie constructeur");
  });
});
