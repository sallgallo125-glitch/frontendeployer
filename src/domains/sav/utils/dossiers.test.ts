import { describe, expect, it } from "vitest";
import type { DossierSav, LivraisonSav } from "../types";
import { dossierEnCours, estAnnulable, joursEnlevement, livraisonActive, numeroDossier } from "./dossiers";

const livraison = (statut: LivraisonSav["statut"]): LivraisonSav => ({
  dossierId: "D1",
  type: "enlevement",
  livreur: null,
  jour: 0,
  creneau: "09h – 11h",
  statut,
  code: "1234",
});

describe("numeroDossier", () => {
  it("suit l'année en cours et le nombre de dossiers", () => {
    const maintenant = new Date("2026-10-30T12:00:00").getTime();
    expect(numeroDossier(0, maintenant)).toBe("LMIH-LO-2026-0001");
    expect(numeroDossier(11, maintenant)).toBe("LMIH-LO-2026-0012");
  });
});

describe("livraisonActive", () => {
  const dossier = { id: "D1" } as DossierSav;

  it("montre un enlèvement à planifier dès la demande", () => {
    expect(livraisonActive(dossier, [livraison("a_planifier")])?.statut).toBe("a_planifier");
  });

  it("ignore les livraisons d'un autre dossier", () => {
    expect(livraisonActive({ id: "D2" } as DossierSav, [livraison("a_planifier")])).toBeUndefined();
  });
});

describe("joursEnlevement", () => {
  const jourDeSemaine = (t: number) => new Date(t).getDay();

  it("propose les 3 prochains jours, jamais le dimanche", () => {
    // Vendredi 30 octobre 2026 : samedi, lundi, mardi.
    const jours = joursEnlevement(new Date(2026, 9, 30, 15, 0));
    expect(jours).toHaveLength(3);
    expect(jours.map(jourDeSemaine)).toEqual([6, 1, 2]);
  });

  it("démarre à minuit, le lendemain", () => {
    const [premier] = joursEnlevement(new Date(2026, 9, 27, 15, 0));
    expect(new Date(premier!)).toEqual(new Date(2026, 9, 28, 0, 0));
  });
});

describe("dossierEnCours", () => {
  const dossiers = [
    { id: "A", serie: "111", etape: "cloture" },
    { id: "B", serie: "222", etape: "diagnostic" },
  ] as DossierSav[];

  it("trouve la réparation ouverte d'un appareil", () => {
    expect(dossierEnCours(dossiers, "222")?.id).toBe("B");
  });

  it("ignore une réparation terminée", () => {
    expect(dossierEnCours(dossiers, "111")).toBeUndefined();
  });
});

describe("estAnnulable", () => {
  it("laisse annuler tant que l'appareil n'est pas à l'atelier", () => {
    expect(estAnnulable({ etape: "brouillon" } as DossierSav)).toBe(true);
    expect(estAnnulable({ etape: "collecte" } as DossierSav)).toBe(true);
    expect(estAnnulable({ etape: "recu" } as DossierSav)).toBe(false);
  });
});
