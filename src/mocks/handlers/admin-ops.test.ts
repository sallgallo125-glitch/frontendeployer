import { describe, expect, it } from "vitest";

import { performanceSummary, stockState } from "./admin-ops";

describe("stockState", () => {
  it("signale une rupture à zéro ou en négatif", () => {
    expect(stockState(0, 5)).toBe("OUT");
    expect(stockState(-2, 5)).toBe("OUT");
  });

  it("signale un stock bas jusqu'au seuil inclus", () => {
    expect(stockState(1, 5)).toBe("LOW");
    expect(stockState(5, 5)).toBe("LOW");
  });

  it("signale un stock correct au-dessus du seuil", () => {
    expect(stockState(6, 5)).toBe("OK");
  });

  it("traite un seuil à zéro : tout stock positif est correct", () => {
    expect(stockState(1, 0)).toBe("OK");
    expect(stockState(0, 0)).toBe("OUT");
  });
});

const mois = (revenueXof: number, orders: number, marginRate: number, targetXof: number) => ({
  month: "jan.",
  revenueXof,
  orders,
  averageBasketXof: orders > 0 ? Math.round(revenueXof / orders) : 0,
  marginRate,
  targetXof,
  gapPercent: 0,
});

describe("performanceSummary", () => {
  it("additionne chiffre d'affaires, commandes et objectifs", () => {
    const resume = performanceSummary([
      mois(1_000_000, 50, 20, 900_000),
      mois(3_000_000, 150, 20, 1_100_000),
    ]);

    expect(resume.revenueXof).toBe(4_000_000);
    expect(resume.orders).toBe(200);
    expect(resume.targetXof).toBe(2_000_000);
  });

  it("calcule le panier moyen arrondi", () => {
    const resume = performanceSummary([mois(1_000_000, 3, 20, 1_000_000)]);
    expect(resume.averageBasketXof).toBe(333_333);
  });

  it("pondère le taux de marge par le chiffre d'affaires, pas par le nombre de mois", () => {
    const resume = performanceSummary([
      mois(1_000_000, 10, 10, 1_000_000),
      mois(3_000_000, 30, 30, 3_000_000),
    ]);

    // Moyenne simple : 20 %. Moyenne pondérée : (10×1 + 30×3) / 4 = 25 %.
    expect(resume.marginRate).toBe(25);
  });

  it("exprime l'écart à l'objectif en pourcentage signé", () => {
    expect(performanceSummary([mois(1_100_000, 10, 20, 1_000_000)]).targetGapPercent).toBe(10);
    expect(performanceSummary([mois(900_000, 10, 20, 1_000_000)]).targetGapPercent).toBe(-10);
  });

  it("ne divise pas par zéro sur une liste vide", () => {
    const resume = performanceSummary([]);
    expect(resume).toEqual({
      revenueXof: 0,
      orders: 0,
      targetXof: 0,
      averageBasketXof: 0,
      marginRate: 0,
      targetGapPercent: 0,
    });
  });
});
