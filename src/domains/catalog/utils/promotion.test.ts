import { describe, expect, it } from "vitest";
import { libelleFinPromotion } from "./promotion";

describe("libelleFinPromotion", () => {
  it("affiche la fin de l'offre à l'heure de Dakar", () => {
    expect(libelleFinPromotion({ label: "Rentrée", endsAt: "2026-10-21T23:59:59Z" })).toBe("jusqu'au 21 oct.");
  });

  it("n'affiche rien sans promotion, sans fin communiquée ou avec une date illisible", () => {
    expect(libelleFinPromotion(null)).toBeNull();
    expect(libelleFinPromotion(undefined)).toBeNull();
    expect(libelleFinPromotion({ label: null, endsAt: null })).toBeNull();
    expect(libelleFinPromotion({ label: null, endsAt: "pas une date" })).toBeNull();
  });
});
