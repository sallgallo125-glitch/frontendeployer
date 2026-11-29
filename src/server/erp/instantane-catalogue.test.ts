import { describe, expect, it } from "vitest";
import { filtrerProduits } from "./instantane-catalogue";

const produit = (slug: string, designation: string, montant: number, marque = "hp") => ({
  id: slug,
  slug,
  designation,
  marque: { slug: marque, nom: marque },
  prix: { montant },
  disponibilite: { statut: slug === "c" ? "RUPTURE" : "EN_STOCK" },
});
const copie = {
  produits: [produit("a", "Écran 24", 100), produit("b", "Toner", 300, "canon"), produit("c", "Souris", 200)],
  details: { a: { ...produit("a", "", 0), filAriane: [{ slug: "informatique" }, { slug: "ecrans" }] } },
};

describe("filtrerProduits", () => {
  it("filtre par recherche sans accent, marque et catégorie parente", () => {
    expect(filtrerProduits(copie, { recherche: "ecran" }).data.map((p) => p.slug)).toEqual(["a"]);
    expect(filtrerProduits(copie, { marque: "canon" }).data.map((p) => p.slug)).toEqual(["b"]);
    expect(filtrerProduits(copie, { categorie: "informatique" }).data.map((p) => p.slug)).toEqual(["a"]);
  });

  it("trie, retire les ruptures et pagine", () => {
    expect(filtrerProduits(copie, { tri: "PRIX_DECROISSANT" }).data[0]?.slug).toBe("b");
    expect(filtrerProduits(copie, { disponibleUniquement: true }).meta.total).toBe(2);
    expect(filtrerProduits(copie, { limit: 2, page: 2 })).toMatchObject({ data: [{ slug: "c" }], meta: { totalPages: 2 } });
  });
});
