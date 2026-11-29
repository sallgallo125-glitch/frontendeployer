import { describe, expect, it } from "vitest";
import { besoinsAccessoires, candidatsAccessoires, estAccessoireCompatible, estConsommable } from "./accessoiresFiche";

const categorie = (slug: string, name: string) => ({ slug, name });
const article = (id: string, name: string, slug = "autre") => ({ id, name, category: { slug, name: slug } });

describe("besoinsAccessoires", () => {
  it.each([
    [categorie("ordinateurs-portables", "Ordinateurs portables"), ["enceinte", "casque", "sac", "souris", "disque dur", "support"]],
    [categorie("ordinateurs-de-bureau", "Ordinateurs de bureau"), ["écran", "enceinte", "casque", "souris", "disque dur", "support"]],
    [categorie("ecrans", "Écrans"), ["câble HDMI", "support"]],
    [categorie("smartphones", "Smartphones"), ["coque", "verre trempé", "chargeur", "écouteurs"]],
    [categorie("tablettes", "Tablettes"), ["coque", "chargeur"]],
    [categorie("televiseurs", "Téléviseurs"), ["câble HDMI", "barre de son", "support mural"]],
    [categorie("audio", "Audio"), ["batterie externe"]],
    [categorie("imprimantes", "Imprimantes"), ["cartouche", "toner", "encre", "papier"]],
    [categorie("routeurs", "Routeur Wifi"), ["câble LAN", "onduleur"]],
  ])("%o", (cat, attendus) => {
    expect(besoinsAccessoires(cat, [])).toEqual(expect.arrayContaining(attendus));
  });

  it("un ordinateur de bureau n'a pas besoin de sac", () => {
    expect(besoinsAccessoires(categorie("ordinateurs-de-bureau", "Ordinateurs de bureau"), [])).not.toContain("sac");
  });

  it("fiche d'un accessoire : pas d'accessoires d'accessoire", () => {
    expect(besoinsAccessoires(categorie("accessoires-telephonie", "Accessoires téléphonie"), [])).toEqual([]);
    expect(besoinsAccessoires(categorie("cartouches-et-toners", "Cartouches et toners"), [{ slug: "impression" }])).toEqual([]);
    expect(besoinsAccessoires(categorie("smartphones", "Coques"), [{ slug: "accessoires-telephonie" }])).toEqual([]);
  });

  it("type inconnu ou absent : aucune section", () => {
    expect(besoinsAccessoires(categorie("informatique", "Informatique"), [])).toEqual([]);
    expect(besoinsAccessoires(undefined, undefined)).toEqual([]);
  });
});

describe("candidatsAccessoires", () => {
  const produit = { id: "p1", category: { slug: "ordinateurs-portables" } };

  it("garde l'ordre des besoins et retire les doublons", () => {
    const casque = article("a", "Casque Sony");
    const cable = article("b", "Câble HDMI 2 m");
    expect(candidatsAccessoires(produit, ["casque", "câble HDMI"], [[casque, casque], [cable]])).toEqual([casque, cable]);
  });

  it("exige le besoin dans le nom : une mention dans la description ne suffit pas", () => {
    const telephone = article("t", "Samsung Galaxy S24", "smartphones");
    const ecran = article("e", "Samsung Écran 24 pouces", "ecrans");
    expect(candidatsAccessoires(produit, ["écran"], [[telephone, ecran]])).toEqual([ecran]);
  });

  it("ne propose ni le produit lui-même, ni un produit de sa catégorie", () => {
    const lui = { ...article("p1", "Écran portable"), category: { slug: "x", name: "x" } };
    const voisin = article("v", "Écran du même rayon", "ordinateurs-portables");
    expect(candidatsAccessoires(produit, ["écran"], [[lui, voisin]])).toEqual([]);
  });

  it("s'arrête à 12 accessoires", () => {
    const liste = Array.from({ length: 20 }, (_, i) => article(`c${i}`, `Casque ${i}`));
    expect(candidatsAccessoires(produit, ["casque"], [liste])).toHaveLength(12);
  });

  it("gère une recherche pas encore revenue", () => {
    expect(candidatsAccessoires(produit, ["casque", "souris"], [undefined])).toEqual([]);
  });
});

describe("estConsommable", () => {
  it("reconnaît cartouches, toners et encres par leur catégorie", () => {
    expect(estConsommable({ slug: "cartouches-et-toners", name: "Cartouches et toners" })).toBe(true);
    expect(estConsommable({ slug: "audio", name: "Audio" })).toBe(false);
  });
});

describe("estAccessoireCompatible", () => {
  const ecotank = { name: "Epson EcoTank L3250 multifonction Wi-Fi", categorie: "Imprimantes" };
  const smartTank = { name: "HP Smart Tank 580 multifonction Wi-Fi", categorie: "Imprimantes" };
  const galaxy = { name: "Samsung Galaxy S24 128 Go", categorie: "Smartphones" };

  it("garde un consommable qui cite le modèle du produit", () => {
    expect(estAccessoireCompatible(ecotank, "EcoTank L3250, L3210, L5290", true)).toBe(true);
  });

  it("écarte un consommable pour d'autres modèles", () => {
    expect(estAccessoireCompatible(smartTank, "EcoTank L3250, L3210, L5290", true)).toBe(false);
    expect(estAccessoireCompatible(smartTank, "HP DeskJet 2700 / 4100", true)).toBe(false);
  });

  it("reconnaît le modèle suivi d'un suffixe de version (M404 → M404dn)", () => {
    const laserjet = { name: "HP LaserJet Pro M404dn", categorie: "Imprimantes" };
    expect(estAccessoireCompatible(laserjet, "HP LaserJet Pro M404 / M428", true)).toBe(true);
    expect(estAccessoireCompatible({ name: "HP DeskJet 27001", categorie: "Imprimantes" }, "HP DeskJet 2700 / 4100", true)).toBe(false);
  });

  it("ne confond pas un modèle avec un modèle voisin", () => {
    expect(estAccessoireCompatible({ name: "HP DeskJet 2710", categorie: "Imprimantes" }, "HP DeskJet 2700 / 4100", true)).toBe(false);
  });

  it("garde un accessoire dont la compatibilité générale cite la catégorie", () => {
    expect(estAccessoireCompatible(galaxy, "Smartphones et tablettes USB-C", false)).toBe(true);
  });

  it("écarte un accessoire dont la compatibilité générale vise autre chose", () => {
    expect(estAccessoireCompatible(galaxy, "Ordinateurs portables USB-C", false)).toBe(false);
  });

  it("sans compatibilité connue : accessoire générique gardé, consommable écarté", () => {
    expect(estAccessoireCompatible(galaxy, null, false)).toBe(true);
    expect(estAccessoireCompatible(smartTank, null, true)).toBe(false);
    expect(estAccessoireCompatible(smartTank, "  ", true)).toBe(false);
  });
});
