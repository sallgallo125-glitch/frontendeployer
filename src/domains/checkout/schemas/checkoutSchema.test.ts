import { describe, expect, it } from "vitest";
import { checkoutDeliverySchema } from "./checkoutSchema";

describe("checkoutDeliverySchema", () => {
  it("refuse une adresse incomplète", () => {
    const result = checkoutDeliverySchema.safeParse({
      address: { firstName: "", lastName: "", phone: "", line1: "", city: "Dakar" },
      zoneId: "",
    });

    expect(result.success).toBe(false);
  });

  it("accepte une adresse valide", () => {
    const result = checkoutDeliverySchema.safeParse({
      address: {
        firstName: "Aminata",
        lastName: "Diop",
        phone: "+221771234567",
        line1: "Rue 10, Almadies",
        city: "Dakar",
      },
      zoneId: "dakar-centre",
    });

    expect(result.success).toBe(true);
  });
});