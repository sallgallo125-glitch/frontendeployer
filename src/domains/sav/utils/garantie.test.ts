import { describe, expect, it } from "vitest";
import type { SaisieAppareil, VenteSav } from "../types";
import {
  appareilDepuisSaisie,
  cleLuhnValide,
  controlerGarantie,
  moisGarantieDeclares,
  motifRefusSaisie,
  verifierJustificatif,
  verifierSerie,
} from "./garantie";

const MAINTENANT = new Date("2026-10-23T12:00:00").getTime();

/** Ventes fournies par l'ERP quand son module SAV existera. */
const VENTES: VenteSav[] = [
  { serie: "353876112345679", categorie: "phone", marque: "Samsung", modele: "Galaxy A54", facture: "FA-LO-2026-004512", bonLivraison: "BL-LO-2026-01877", date: "2026-03-14", moisGarantie: 12, client: "Client A" },
  { serie: "X5NZ012345", categorie: "print", marque: "Epson", modele: "EcoTank L3250", facture: "FA-LO-2026-004890", bonLivraison: null, date: "2026-03-30", moisGarantie: 12, client: "Client B" },
];

const saisie = (partielle: Partial<SaisieAppareil>): SaisieAppareil => ({
  categorie: "phone",
  marque: "Samsung",
  modele: "Galaxy A54",
  serie: "",
  justificatif: "FAC",
  numeroJustificatif: "",
  dateAchat: "",
  fichier: null,
  ...partielle,
});

describe("verifierSerie", () => {
  it("valide un IMEI dont la clé de Luhn est juste", () => {
    expect(cleLuhnValide("353876112345679")).toBe(true);
    expect(verifierSerie("phone", "Samsung", "35387 6112 345679").etat).toBe("ok");
  });

  it("refuse un IMEI de mauvaise longueur ou de mauvaise clé", () => {
    expect(verifierSerie("phone", "Samsung", "1234").message).toContain("15 chiffres");
    expect(verifierSerie("phone", "Samsung", "353876112345678").message).toContain("Clé de contrôle");
  });

  it("applique le format de la marque hors IMEI", () => {
    expect(verifierSerie("pc", "Lenovo", "pf3xk9lm")).toMatchObject({ etat: "ok", valeur: "PF3XK9LM" });
    expect(verifierSerie("pc", "Lenovo", "PF3XK9").etat).toBe("bad");
  });
});

describe("verifierJustificatif", () => {
  it("accepte le numéro tel qu'il figure sur le document, quel que soit le vendeur", () => {
    expect(verifierJustificatif("FAC", "fa-lo-2026-004512")).toMatchObject({ etat: "ok", valeur: "FA-LO-2026-004512" });
    expect(verifierJustificatif("BL", "BL/2026.0042")).toMatchObject({ etat: "ok", valeur: "BL/2026.0042" });
  });

  it("refuse un numéro trop court ou avec des caractères inattendus", () => {
    expect(verifierJustificatif("FAC", "12").etat).toBe("bad");
    expect(verifierJustificatif("FAC", "FA 2026 #12").etat).toBe("bad");
  });

  it("ne demande rien sans justificatif", () => {
    expect(verifierJustificatif("NONE", "").etat).toBe("na");
    expect(verifierJustificatif("FAC", "  ").etat).toBe("wait");
  });
});

describe("controlerGarantie avec le registre de l'ERP", () => {
  it("valide la garantie quand n° de série et facture correspondent à une vente", () => {
    const c = controlerGarantie(
      saisie({ serie: "353876112345679", numeroJustificatif: "FA-LO-2026-004512", dateAchat: "2026-03-14", fichier: "facture.pdf" }),
      MAINTENANT,
      VENTES,
    );
    expect(c.verdict.garantie).toBe("ok");
    expect(c.venteReconnue?.modele).toBe("Galaxy A54");
  });

  it("signale un justificatif qui concerne un autre appareil", () => {
    const c = controlerGarantie(
      saisie({ serie: "353876112345679", numeroJustificatif: "FA-LO-2026-004890", dateAchat: "2026-03-14", fichier: "f.pdf" }),
      MAINTENANT,
      VENTES,
    );
    expect(c.verdict.garantie).toBe("refus");
  });

  it("demande la confirmation du technicien quand un choc est déclaré", () => {
    const c = controlerGarantie(
      saisie({ serie: "353876112345679", numeroJustificatif: "FA-LO-2026-004512", fichier: undefined, conditions: ["Choc / chute"] }),
      MAINTENANT,
      VENTES,
    );
    expect(c.verdict.garantie).toBe("verif");
  });
});

describe("controlerGarantie sans registre (avant le module SAV de l'ERP)", () => {
  const complete = saisie({ serie: "353876112345679", numeroJustificatif: "FA-2026-77", dateAchat: "2026-03-14", fichier: "f.pdf" });

  it("retient une garantie déclarée, à confirmer", () => {
    const c = controlerGarantie(complete, MAINTENANT);
    expect(c.verdict).toMatchObject({ garantie: "verif", titre: "Garantie à confirmer", ton: "warn" });
    expect(c.verdict.sousTitre).toContain("14/03/2027");
  });

  it("ne parle ni de registre ni d'appareil inconnu", () => {
    const detail = JSON.stringify(controlerGarantie(complete, MAINTENANT).points);
    expect(detail).not.toContain("Appareil reconnu");
    expect(detail).not.toContain("Introuvable");
    expect(detail).not.toContain("Absent de nos ventes");
  });

  it("déclare une garantie expirée à partir de la date d'achat", () => {
    const c = controlerGarantie({ ...complete, dateAchat: "2024-01-10" }, MAINTENANT);
    expect(c.verdict).toMatchObject({ garantie: "hors", ton: "crit" });
  });

  it("laisse le technicien confirmer quand un choc est déclaré", () => {
    const c = controlerGarantie({ ...complete, conditions: ["Choc / chute"] }, MAINTENANT);
    expect(c.verdict).toMatchObject({ garantie: "verif", titre: "Garantie à confirmer par le technicien" });
  });

  it("attend les éléments manquants sans parler d'incohérence", () => {
    const c = controlerGarantie({ ...complete, dateAchat: "" }, MAINTENANT);
    expect(c.verdict.garantie).toBe("pending");
    expect(controlerGarantie({ ...complete, numeroJustificatif: "12" }, MAINTENANT).verdict.garantie).toBe("pending");
  });

  it("passe hors garantie sans justificatif", () => {
    const c = controlerGarantie(saisie({ categorie: "pc", marque: "Lenovo", serie: "PF3XK9LM", justificatif: "NONE" }), MAINTENANT);
    expect(c.verdict.garantie).toBe("hors");
  });
});

describe("durée de garantie déclarée", () => {
  it("prend la durée du constructeur, sinon celle du type d'appareil", () => {
    expect(moisGarantieDeclares("pc", "Lenovo")).toBe(12);
    expect(moisGarantieDeclares("pc", "Asus")).toBe(24);
    expect(moisGarantieDeclares("phone", "Samsung")).toBe(12);
    expect(moisGarantieDeclares("tv", "LG")).toBe(24);
  });

  it("garde la même durée dans le contrôle et sur l'appareil enregistré", () => {
    const s = saisie({ categorie: "pc", marque: "Lenovo", serie: "PF3XK9LM", numeroJustificatif: "FA-2026-77", dateAchat: "2026-03-14", fichier: "f.pdf" });
    const c = controlerGarantie(s, MAINTENANT);
    expect(c.verdict.sousTitre).toContain("14/03/2027");
    expect(appareilDepuisSaisie(s, c, MAINTENANT).moisGarantie).toBe(12);
  });

  it("lit la marque dans le nom saisi quand elle n'est pas dans la liste", () => {
    const s = saisie({ marque: "Autre", modele: "Google Pixel 8", serie: "353876112345679", justificatif: "NONE" });
    expect(appareilDepuisSaisie(s, controlerGarantie(s, MAINTENANT), MAINTENANT)).toMatchObject({ marque: "Google", modele: "Pixel 8" });
  });

  it("n'accorde aucune garantie sans justificatif", () => {
    const s = saisie({ serie: "353876112345679", justificatif: "NONE" });
    expect(appareilDepuisSaisie(s, controlerGarantie(s, MAINTENANT), MAINTENANT).moisGarantie).toBe(0);
  });
});

describe("motifRefusSaisie", () => {
  it("exige le fichier du justificatif", () => {
    const s = saisie({ serie: "353876112345679", numeroJustificatif: "FA-LO-2026-004512", dateAchat: "2026-03-14" });
    expect(motifRefusSaisie(s, controlerGarantie(s, MAINTENANT), MAINTENANT)).toBe("Ajoutez la photo du justificatif.");
  });

  it("refuse une date d'achat future", () => {
    const s = saisie({ serie: "353876112345679", numeroJustificatif: "FA-LO-2026-004512", dateAchat: "2027-01-01", fichier: "f.pdf" });
    expect(motifRefusSaisie(s, controlerGarantie(s, MAINTENANT), MAINTENANT)).toBe("La date d'achat est dans le futur.");
  });
});
