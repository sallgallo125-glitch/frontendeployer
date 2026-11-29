import { describe, expect, it } from "vitest";
import { calculateCheckoutTotals } from "./checkoutTotals";

describe("calculateCheckoutTotals", () => {
  it("applique une remise et les frais de zone standard", () => {
    expect(calculateCheckoutTotals(100000, "STANDARD", "dakar-banlieue", "LO10")).toEqual({
      subtotalXof: 100000,
      promoDiscountXof: 10000,
      deliveryFeeXof: 3000,
      totalXof: 93000,
      promoStatus: "APPLIED",
    });
  });

  it("rend le retrait gratuit", () => {
    expect(calculateCheckoutTotals(100000, "PICKUP", "dakar-centre")).toMatchObject({
      deliveryFeeXof: 0,
      totalXof: 100000,
      promoStatus: "NOT_PROVIDED",
    });
  });

  it("signale un code inconnu sans remise", () => {
    expect(calculateCheckoutTotals(100000, "STANDARD", "dakar-centre", "UNKNOWN")).toMatchObject({
      promoDiscountXof: 0,
      promoStatus: "INVALID_OR_EXPIRED",
    });
  });
});