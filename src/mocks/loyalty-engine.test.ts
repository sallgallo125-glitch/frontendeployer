import { describe, expect, it } from "vitest";

import { loyaltyRules, loyaltyTiers } from "./fixtures/loyalty";
import {
  addMonths,
  balance,
  cardNumberFromBody,
  cascadePoints,
  debitFifo,
  expiringSoon,
  isValidCardNumber,
  luhnCheckDigit,
  simulateYear,
  tierForSpend,
  tierProgress,
  type PointLot,
} from "./loyalty-engine";

const lot = (id: string, remaining: number, expiresOn: string): PointLot => ({
  id,
  points: remaining,
  remaining,
  acquiredOn: "2026-01-01",
  expiresOn,
  source: "test",
});

describe("numéro de carte (clé de Luhn, cahier §5.7)", () => {
  it("calcule la clé de contrôle d'un numéro connu", () => {
    // 7992739871 → clé 3 (exemple de référence de l'algorithme de Luhn).
    expect(luhnCheckDigit("7992739871")).toBe(3);
  });

  it("produit des numéros de 12 chiffres valides", () => {
    const numero = cardNumberFromBody("40521800321");
    expect(numero).toMatch(/^\d{4} \d{4} \d{4}$/);
    expect(isValidCardNumber(numero)).toBe(true);
  });

  it("refuse un numéro dont un chiffre a été modifié", () => {
    const numero = cardNumberFromBody("40521800321").replace(/ /g, "");
    const altere = `${numero.slice(0, 5)}${(Number(numero[5]) + 1) % 10}${numero.slice(6)}`;
    expect(isValidCardNumber(altere)).toBe(false);
  });
});

describe("paliers (cahier §5.2)", () => {
  it("attribue le palier selon les achats sur 12 mois, seuils inclus", () => {
    expect(tierForSpend(0, loyaltyTiers).code).toBe("BLEU");
    expect(tierForSpend(1_999_999, loyaltyTiers).code).toBe("BLEU");
    expect(tierForSpend(2_000_000, loyaltyTiers).code).toBe("SILVER");
    expect(tierForSpend(3_000_000, loyaltyTiers).code).toBe("GOLD");
    expect(tierForSpend(5_000_000, loyaltyTiers).code).toBe("PLATINUM");
  });

  it("mesure la progression vers le palier suivant", () => {
    const progression = tierProgress(2_450_000, loyaltyTiers);
    expect(progression.current.code).toBe("SILVER");
    expect(progression.next?.code).toBe("GOLD");
    expect(progression.remainingXof).toBe(550_000);
    expect(progression.percent).toBe(45);
  });

  it("indique le niveau maximum au palier Platinium", () => {
    const progression = tierProgress(8_000_000, loyaltyTiers);
    expect(progression.next).toBeNull();
    expect(progression.percent).toBe(100);
  });
});

describe("cascade de calcul (cahier §5.3)", () => {
  it("compte les tranches complètes et reporte le reliquat", () => {
    const r = cascadePoints({
      eligibleXof: 125_000,
      carryXof: 0,
      trancheXof: 10_000,
      tierMultiplier: 1,
      eventMultiplier: 1,
    });
    expect(r).toEqual({ points: 12, basePoints: 12, carryXof: 5_000 });
  });

  it("utilise le reliquat de la facture précédente", () => {
    const r = cascadePoints({
      eligibleXof: 5_000,
      carryXof: 5_000,
      trancheXof: 10_000,
      tierMultiplier: 1,
      eventMultiplier: 1,
    });
    expect(r.basePoints).toBe(1);
    expect(r.carryXof).toBe(0);
  });

  it("applique palier puis événement et arrondit à l'entier inférieur", () => {
    const r = cascadePoints({
      eligibleXof: 70_000,
      carryXof: 0,
      trancheXof: 10_000,
      tierMultiplier: 1.2,
      eventMultiplier: 1.5,
    });
    // 7 × 1,2 × 1,5 = 12,6 → 12
    expect(r.points).toBe(12);
  });

  it("simule une année avec promotion immédiate en cours d'année", () => {
    // 2 400 000 F sur 12 mois : 200 000 F par mois, Silver atteint au 10e mois.
    const { points, tier } = simulateYear(2_400_000, 0, loyaltyTiers, loyaltyRules);
    expect(tier.code).toBe("SILVER");
    // 9 mois × 20 pts (×1) + 3 mois × 24 pts (×1,2)
    expect(points).toBe(9 * 20 + 3 * 24);
  });

  it("ajoute les points de parrainage", () => {
    const sans = simulateYear(500_000, 0, loyaltyTiers, loyaltyRules).points;
    const avec = simulateYear(500_000, 2, loyaltyTiers, loyaltyRules).points;
    expect(avec - sans).toBe(2 * loyaltyRules.referrerPoints);
  });
});

describe("solde, expiration et débit FIFO (cahier §5.5)", () => {
  const today = "2026-09-22";

  it("ignore les lots expirés dans le solde", () => {
    const lots = [lot("a", 50, "2026-09-21"), lot("b", 30, "2026-10-01")];
    expect(balance(lots, today)).toBe(30);
  });

  it("signale les points qui expirent dans la fenêtre d'alerte", () => {
    const lots = [
      lot("a", 40, "2026-10-10"),
      lot("b", 30, "2027-06-01"),
      lot("c", 5, "2026-10-01"),
    ];
    expect(expiringSoon(lots, today, 30)).toEqual({ points: 45, firstDate: "2026-10-01" });
  });

  it("consomme d'abord les lots qui expirent le plus tôt", () => {
    const lots = [lot("tard", 100, "2027-09-01"), lot("tot", 60, "2026-12-01")];
    expect(debitFifo(lots, 80, today)).toBe(true);
    expect(lots.find((l) => l.id === "tot")?.remaining).toBe(0);
    expect(lots.find((l) => l.id === "tard")?.remaining).toBe(80);
  });

  it("refuse un débit supérieur au solde sans rien modifier", () => {
    const lots = [lot("a", 20, "2027-01-01")];
    expect(debitFifo(lots, 21, today)).toBe(false);
    expect(lots[0]?.remaining).toBe(20);
  });

  it("ajoute des mois à une date ISO", () => {
    expect(addMonths("2025-10-17", 12)).toBe("2026-10-17");
  });
});
