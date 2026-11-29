import { describe, expect, it } from "vitest";
import { deviseValide, equivalentDevise } from "./devise";

const EUR = { code: "EUR", label: "Euro", symbol: "€", rateToXof: 655.957 };

describe("equivalentDevise", () => {
  it("divise le montant XOF par le taux de l'ERP, arrondi à 2 décimales, présenté comme « environ »", () => {
    expect(equivalentDevise(795000, EUR)).toBe("≈ 1 211,97 €");
  });

  it("ne montre rien en XOF, sans devise ou avec un taux inutilisable", () => {
    expect(equivalentDevise(795000, undefined)).toBeNull();
    expect(equivalentDevise(795000, { ...EUR, code: "XOF" })).toBeNull();
    expect(equivalentDevise(795000, { ...EUR, rateToXof: 0 })).toBeNull();
  });
});

describe("deviseValide", () => {
  it("ne retient qu'une devise proposée par l'ERP", () => {
    expect(deviseValide("EUR", [EUR])).toBe(EUR);
    expect(deviseValide("USD", [EUR])).toBeUndefined();
    expect(deviseValide("EUR", [])).toBeUndefined();
  });
});
