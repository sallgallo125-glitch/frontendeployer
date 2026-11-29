import { describe, expect, it } from "vitest";
import {
  aDescription,
  completerProduits,
  aDesElements,
  delaisLivraisonAffiches,
  familleCaracteristique,
  noteAffichee,
  ongletsFiche,
  resumeDistinct,
} from "./sectionsFiche";

describe("sections de la fiche produit avec des données vides (V1)", () => {
  it("masque la description quand l'ERP n'en a pas (null, vide ou blanche) et sans points forts", () => {
    expect(aDescription({ description: null, highlights: [] })).toBe(false);
    expect(aDescription({ description: "", highlights: [] })).toBe(false);
    expect(aDescription({ description: "   ", highlights: [] })).toBe(false);
  });

  it("garde la description si le texte ou un point fort existe", () => {
    expect(aDescription({ description: "Ordinateur fin.", highlights: [] })).toBe(true);
    expect(aDescription({ description: null, highlights: ["Écran 15 pouces"] })).toBe(true);
  });

  it("n'affiche jamais « 0.0 / 5 » sans avis", () => {
    expect(noteAffichee({ count: 0, average: 0 })).toBeNull();
    expect(noteAffichee({ count: 0, average: null })).toBeNull();
    expect(noteAffichee({ count: 3, average: null })).toBeNull();
  });

  it("affiche la note réelle quand il y a des avis", () => {
    expect(noteAffichee({ count: 12, average: 4.25 })).toBe("4.3 / 5");
  });

  it("n'invente aucun délai de livraison", () => {
    expect(delaisLivraisonAffiches([])).toBeNull();
    expect(delaisLivraisonAffiches([{ label: " ", delay: "24 h" }])).toBeNull();
  });

  it("affiche les délais fournis par les données", () => {
    expect(
      delaisLivraisonAffiches([
        { label: "Dakar", delay: "24 h" },
        { label: "Régions", delay: "48-72 h" },
      ]),
    ).toBe("Dakar : 24 h · Régions : 48-72 h");
  });

  it("une liste vide ou absente masque sa section (questions, contenu de la boîte, compléments)", () => {
    expect(aDesElements([])).toBe(false);
    expect(aDesElements(undefined)).toBe(false);
    expect(aDesElements(null)).toBe(false);
    expect(aDesElements(["Chargeur"])).toBe(true);
  });
});

describe("ongletsFiche", () => {
  it("montre les trois onglets quand tout est renseigné", () => {
    expect(ongletsFiche({ aDesInformations: true, aDesAvis: true })).toEqual(["description", "avis", "livraison"]);
  });

  it("retire les onglets sans contenu ; Livraison et retours reste toujours", () => {
    expect(ongletsFiche({ aDesInformations: true, aDesAvis: false })).toEqual(["description", "livraison"]);
    expect(ongletsFiche({ aDesInformations: false, aDesAvis: true })).toEqual(["avis", "livraison"]);
    expect(ongletsFiche({ aDesInformations: false, aDesAvis: false })).toEqual(["livraison"]);
  });
});

describe("onglet LMCare", () => {
  it("se place en dernier, seulement pour un appareil", () => {
    expect(ongletsFiche({ aDesInformations: true, aDesAvis: false, aLmCare: true })).toEqual(["description", "livraison", "lmcare"]);
  });
});

describe("familleCaracteristique", () => {
  it.each([
    ["Écran", "ecran"],
    ["Taille d'écran", "ecran"],
    ["Processeur", "processeur"],
    ["RAM", "memoire"],
    ["Mémoire vive", "memoire"],
    ["Stockage", "stockage"],
    ["SSD", "stockage"],
    ["Batterie", "batterie"],
    ["Système d'exploitation", "systeme"],
    ["Caméra principale", "photo"],
    ["Appareil photo", "photo"],
    ["Connectivité", "connectivite"],
    ["Wi-Fi", "connectivite"],
    ["Garantie", "garantie"],
    ["Puissance", "puissance"],
    ["Charge", "puissance"],
    ["Sortie", "connectique"],
    ["Ports", "connectique"],
    ["Entrées", "connectique"],
    ["Connexion", "connectivite"],
    ["Pages", "impression"],
    ["Fonctions", "impression"],
    ["Réduction de bruit", "audio"],
    ["Type", "type"],
    ["Technologie", "type"],
    ["Couleur", "couleur"],
    ["Diagonale", "ecran"],
    ["Longueur", "dimensions"],
    ["Smart TV", "systeme"],
  ])("%s → %s", (libelle, famille) => {
    expect(familleCaracteristique(libelle)).toBe(famille);
  });

  it("une caractéristique inconnue reste neutre", () => {
    expect(familleCaracteristique("Indice")).toBe("autre");
  });
});

describe("resumeDistinct", () => {
  it("masque un résumé identique à la description, même avec des espaces ou une autre casse", () => {
    expect(resumeDistinct("Toner d'origine.", "Toner d'origine.")).toBeNull();
    expect(resumeDistinct(" toner  d'origine. ", "Toner d'origine.")).toBeNull();
  });

  it("garde un résumé plus court que la description", () => {
    expect(resumeDistinct("Première phrase.", "Première phrase. Deuxième phrase.")).toBe("Première phrase.");
  });

  it("garde le résumé sans description, rien sans résumé", () => {
    expect(resumeDistinct("Toner d'origine.", "")).toBe("Toner d'origine.");
    expect(resumeDistinct("  ", "Toner d'origine.")).toBeNull();
  });
});

describe("completerProduits", () => {
  const p = (id: string, salePriceXof: number) => ({ id, salePriceXof });

  it("garde les produits proches, puis complète au prix le plus voisin", () => {
    const liste = completerProduits([p("a", 500)], [p("a", 500), p("b", 900), p("c", 120), p("d", 2000)], 100, new Set(), 3);
    expect(liste.map((x) => x.id)).toEqual(["a", "c", "b"]);
  });

  it("écarte les produits exclus et les doublons", () => {
    expect(completerProduits([p("a", 1)], [p("a", 1), p("b", 2)], 1, new Set(["b"]), 5).map((x) => x.id)).toEqual(["a"]);
  });
});
