import { describe, expect, it } from "vitest";
import { referencementFiche } from "./referencementFiche";

const produit = {
  name: "Lenovo IdeaPad Slim 3",
  slug: "lenovo-ideapad-slim-3",
  brand: { id: "lenovo", name: "Lenovo", slug: "lenovo" },
  shortDescription: "Portable fin et léger.",
  description: "Portable fin et léger. Écran 15 pouces.",
  primaryImageUrl: "https://exemple.test/lenovo.jpg",
};

describe("referencementFiche", () => {
  it("titre, description, adresse canonique sans configuration et image de partage", () => {
    expect(referencementFiche(produit, "https://lomultimedia.sn")).toEqual({
      titre: "Lenovo IdeaPad Slim 3 | LO Multimédia Dakar",
      description: "Portable fin et léger.",
      adresseCanonique: "https://lomultimedia.sn/products/lenovo-ideapad-slim-3",
      image: "https://exemple.test/lenovo.jpg",
    });
  });

  it("coupe une description trop longue et en écrit une neutre si le produit n'en a pas", () => {
    const long = referencementFiche({ ...produit, shortDescription: "a ".repeat(200) }, "https://x.test");
    expect(long.description.length).toBeLessThanOrEqual(160);
    expect(long.description.endsWith("…")).toBe(true);
    expect(referencementFiche({ ...produit, shortDescription: "", description: "" }, "https://x.test").description).toBe(
      "Lenovo IdeaPad Slim 3 de Lenovo, garanti et livré par LO Multimédia à Dakar.",
    );
  });

  it("aucune image de partage sans photo réelle (champ vide ou emoji)", () => {
    expect(referencementFiche({ ...produit, primaryImageUrl: "" }, "https://x.test").image).toBeNull();
    expect(referencementFiche({ ...produit, primaryImageUrl: "💻" }, "https://x.test").image).toBeNull();
  });
});
