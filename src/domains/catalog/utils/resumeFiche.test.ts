import { describe, expect, it } from "vitest";
import { caracteristiquesEssentielles, compatibilite, organiserFicheTechnique } from "./resumeFiche";

const fiche = [
  { group: "Compatibilité", items: [{ label: "Imprimantes", value: "EcoTank L3250, L3210" }] },
  { group: "Processeur", items: [{ label: "Processeur", value: "Intel Core i5" }] },
  { group: "Mémoire", items: [{ label: "RAM", value: "8 Go" }, { label: "Type", value: "DDR4" }] },
  { group: "Écran", items: [{ label: "Écran", value: " " }] },
  { group: "Informations produit", items: [{ label: "Référence fabricant", value: "82XB" }] },
];

describe("caracteristiquesEssentielles", () => {
  it("prend la première ligne remplie de chaque groupe, sans références ni compatibilité", () => {
    expect(caracteristiquesEssentielles(fiche, 2)).toEqual([
      { label: "Processeur", value: "Intel Core i5" },
      { label: "RAM", value: "8 Go" },
    ]);
  });

  it("complète avec les lignes suivantes des groupes jusqu'au maximum", () => {
    expect(caracteristiquesEssentielles(fiche, 5)).toEqual([
      { label: "Processeur", value: "Intel Core i5" },
      { label: "RAM", value: "8 Go" },
      { label: "Type", value: "DDR4" },
    ]);
  });

  it("reprend les informations produit après les autres groupes, jamais les références", () => {
    const groupes = [
      {
        group: "Informations produit",
        items: [
          { label: "Référence fabricant", value: "82XB" },
          { label: "Garantie", value: "12 mois" },
          { label: "Code article", value: "PRD-1" },
          { label: "Poids", value: "3,9 kg" },
        ],
      },
      { group: "Impression", items: [{ label: "Technologie", value: "Jet d'encre" }] },
    ];
    expect(caracteristiquesEssentielles(groupes)).toEqual([
      { label: "Technologie", value: "Jet d'encre" },
      { label: "Garantie", value: "12 mois" },
      { label: "Poids", value: "3,9 kg" },
    ]);
  });

  it("écarte les valeurs qui disent seulement une absence, pas « Sans fil »", () => {
    const groupes = [
      { group: "Écran", items: [{ label: "Écran", value: "Sans écran" }] },
      { group: "Options", items: [{ label: "Lecteur", value: "Aucun" }] },
      { group: "Réseau", items: [{ label: "Connexion", value: "Sans fil" }] },
    ];
    expect(caracteristiquesEssentielles(groupes)).toEqual([{ label: "Connexion", value: "Sans fil" }]);
  });

  it("s'arrête au maximum demandé", () => {
    expect(caracteristiquesEssentielles(fiche, 1)).toHaveLength(1);
  });

  it("renvoie une liste vide sans fiche technique", () => {
    expect(caracteristiquesEssentielles(undefined)).toEqual([]);
  });
});

describe("compatibilite", () => {
  it("lit le groupe Compatibilité", () => {
    expect(compatibilite(fiche)).toBe("EcoTank L3250, L3210");
  });

  it("renvoie null sans groupe Compatibilité", () => {
    expect(compatibilite(fiche.slice(1))).toBeNull();
  });
});

describe("organiserFicheTechnique", () => {
  it("réunit les groupes d'une ligne, garde les autres et met les références à la fin", () => {
    const resultat = organiserFicheTechnique([
      { group: "Processeur", items: [{ label: "Processeur", value: "Intel Core i5" }] },
      { group: "Mémoire", items: [{ label: "RAM", value: "8 Go" }, { label: "Type", value: "DDR4" }] },
      { group: "Écran", items: [{ label: "Écran", value: "15,6\"" }] },
      { group: "Informations produit", items: [{ label: "Référence fabricant", value: "82XB" }, { label: "Poids", value: "1,6 kg" }] },
      { group: "Vide", items: [{ label: "X", value: " " }] },
    ]);
    expect(resultat.groupes).toEqual([
      {
        titre: null,
        items: [
          { label: "Processeur", value: "Intel Core i5" },
          { label: "Écran", value: "15,6\"" },
          { label: "Poids", value: "1,6 kg" },
        ],
      },
      { titre: "Mémoire", items: [{ label: "RAM", value: "8 Go" }, { label: "Type", value: "DDR4" }] },
    ]);
    expect(resultat.references).toEqual([{ label: "Référence fabricant", value: "82XB" }]);
  });
});
