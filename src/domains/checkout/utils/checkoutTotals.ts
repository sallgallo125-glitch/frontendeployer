import type { CheckoutValidationResult } from "@/types/checkout";

/** Montants de base de la commande ; points et carte cadeau s'ajoutent côté serveur. */
export type CheckoutBaseTotals = Pick<
  CheckoutValidationResult,
  "subtotalXof" | "promoDiscountXof" | "deliveryFeeXof" | "totalXof" | "promoStatus"
>;

export type DeliveryMethodCode = "STANDARD" | "EXPRESS" | "PICKUP";

const PROMO_CODES = new Set(["WELCOME10", "LO10"]);

export function calculateCheckoutTotals(
  subtotalXof: number,
  deliveryMethodCode: DeliveryMethodCode,
  zoneId: string,
  promoCode = "",
): CheckoutBaseTotals {
  let deliveryFeeXof = 2500;

  if (deliveryMethodCode === "PICKUP") {
    deliveryFeeXof = 0;
  } else if (deliveryMethodCode === "EXPRESS") {
    deliveryFeeXof = 4500;
  } else {
    const normalizedZoneId = zoneId.replace(/^zone-/, "");
    const zoneFees: Record<string, number> = {
      "dakar-centre": 2500,
      "dakar-banlieue": 3000,
      rufisque: 4000,
      thies: 5000,
      regions: 7000,
    };
    deliveryFeeXof = zoneFees[normalizedZoneId] ?? 2500;
  }

  if (subtotalXof >= 500000 && deliveryMethodCode === "STANDARD") {
    deliveryFeeXof = 0;
  }

  const normalizedPromoCode = promoCode.trim().toUpperCase();
  const promoApplied = normalizedPromoCode.length > 0 && PROMO_CODES.has(normalizedPromoCode);
  const promoDiscountXof = promoApplied ? Math.round(subtotalXof * 0.1) : 0;
  const promoStatus = promoCode.trim()
    ? promoApplied
      ? "APPLIED"
      : "INVALID_OR_EXPIRED"
    : "NOT_PROVIDED";

  return {
    subtotalXof,
    promoDiscountXof,
    deliveryFeeXof,
    totalXof: Math.max(0, subtotalXof - promoDiscountXof + deliveryFeeXof),
    promoStatus,
  };
}
