import { describe, expect, it } from "vitest";
import type { OptionGroup, ProductVariant } from "@/types/catalog";
import {
  findInitialVariant,
  getOptionState,
  getVariantPricing,
  getVariantStockStatus,
  pickVariantForOption,
} from "./productVariants";

const ram: OptionGroup = {
  id: "ram",
  name: "Mémoire RAM",
  code: "ram",
  selectionType: "SINGLE",
  required: true,
  options: [
    { id: "ram-8", label: "8 Go", code: "8gb" },
    { id: "ram-16", label: "16 Go", code: "16gb" },
    { id: "ram-24", label: "24 Go", code: "24gb" },
  ],
};

const ssd: OptionGroup = {
  id: "ssd",
  name: "Stockage SSD",
  code: "ssd",
  selectionType: "SINGLE",
  required: true,
  options: [
    { id: "ssd-256", label: "256 Go", code: "256gb" },
    { id: "ssd-512", label: "512 Go", code: "512gb" },
  ],
};

const v8x256: ProductVariant = { id: "v1", sku: "M2-8-256", priceDeltaXof: 0, optionIds: ["ram-8", "ssd-256"], stockStatus: "IN_STOCK" };
const v16x512: ProductVariant = { id: "v2", sku: "M2-16-512", priceDeltaXof: 280000, optionIds: ["ram-16", "ssd-512"], stockStatus: "LOW_STOCK" };
const v8x512: ProductVariant = { id: "v3", sku: "M2-8-512", priceDeltaXof: 150000, optionIds: ["ram-8", "ssd-512"], stockStatus: "OUT_OF_STOCK" };
const v24x512: ProductVariant = { id: "v4", sku: "M2-24-512", priceDeltaXof: 500000, optionIds: ["ram-24", "ssd-512"], stockStatus: "OUT_OF_STOCK" };

const product = {
  salePriceXof: 790000,
  compareAtPriceXof: 850000,
  stockStatus: "IN_STOCK" as const,
  optionGroups: [ram, ssd],
  variants: [v8x256, v16x512, v8x512, v24x512],
};

describe("findInitialVariant", () => {
  it("reprend la variante demandée dans l'adresse", () => {
    expect(findInitialVariant(product, "M2-16-512")).toBe(v16x512);
  });

  it("ouvre sur la configuration de base, même si des configurations moins chères la précèdent", () => {
    const v4x256: ProductVariant = { id: "v0", sku: "M2-4-256", priceDeltaXof: -60000, optionIds: ["ram-4", "ssd-256"], stockStatus: "IN_STOCK" };
    expect(findInitialVariant({ ...product, variants: [v4x256, ...product.variants] })).toBe(v8x256);
  });

  it("retombe sur la première variante en stock si le SKU est inconnu ou absent", () => {
    const epuiseeEnPremier = { ...product, variants: [v8x512, v16x512] };
    expect(findInitialVariant(epuiseeEnPremier, "INCONNU")).toBe(v16x512);
    expect(findInitialVariant(epuiseeEnPremier)).toBe(v16x512);
  });
});

describe("pickVariantForOption", () => {
  it("bascule vers la seule configuration en stock qui contient l'option", () => {
    expect(pickVariantForOption(product, v8x256, "ram-16")).toBe(v16x512);
    // 8 Go / 512 Go est épuisée : on passe par 16 Go / 512 Go.
    expect(pickVariantForOption(product, v8x256, "ssd-512")).toBe(v16x512);
  });

  it("garde les autres choix quand la combinaison existe", () => {
    const v16x256: ProductVariant = { id: "v5", sku: "M2-16-256", priceDeltaXof: 130000, optionIds: ["ram-16", "ssd-256"], stockStatus: "IN_STOCK" };
    const complet = { ...product, variants: [...product.variants, v16x256] };
    expect(pickVariantForOption(complet, v8x256, "ram-16")).toBe(v16x256);
  });
});

describe("getOptionState", () => {
  it("distingue option choisie, autre configuration et épuisée", () => {
    expect(getOptionState(product, v8x256, ram, "ram-8")).toBe("selected");
    expect(getOptionState(product, v8x256, ram, "ram-16")).toBe("otherConfiguration");
    expect(getOptionState(product, v8x256, ram, "ram-24")).toBe("soldOut");
    expect(getOptionState(product, v8x256, ssd, "ssd-512")).toBe("otherConfiguration");
  });

  it("marque disponible une option qui se combine avec les autres choix", () => {
    const v16x256: ProductVariant = { id: "v5", sku: "M2-16-256", priceDeltaXof: 130000, optionIds: ["ram-16", "ssd-256"], stockStatus: "IN_STOCK" };
    const complet = { ...product, variants: [...product.variants, v16x256] };
    expect(getOptionState(complet, v8x256, ram, "ram-16")).toBe("available");
  });
});

describe("getVariantPricing", () => {
  it("ajoute le supplément de la variante", () => {
    expect(getVariantPricing(product, v16x512)).toEqual({ priceXof: 1070000 });
  });

  it("n'affiche le prix barré que pour la configuration de base", () => {
    expect(getVariantPricing(product, v8x256)).toEqual({ priceXof: 790000, compareAtPriceXof: 850000, promotion: null });
    const { compareAtPriceXof: _, ...sansPromo } = product;
    expect(getVariantPricing(sansPromo, v8x256)).toEqual({ priceXof: 790000 });
  });

  it("recopie la remise et la promotion de l'ERP sans rien calculer", () => {
    const promo = { label: "Rentrée", endsAt: "2026-10-21T23:59:59Z" };
    expect(getVariantPricing({ ...product, discountPercent: 7, promotion: promo }, v8x256)).toEqual({
      priceXof: 790000,
      compareAtPriceXof: 850000,
      discountPercent: 7,
      promotion: promo,
    });
  });

  it("utilise la remise propre d'une variante quand l'ERP en envoie une", () => {
    const promo = { label: null, endsAt: null };
    const variante = { ...v16x512, compareAtPriceXof: 1200000, discountPercent: 11, promotion: promo };
    expect(getVariantPricing(product, variante)).toEqual({
      priceXof: 1070000,
      compareAtPriceXof: 1200000,
      discountPercent: 11,
      promotion: promo,
    });
  });
});

describe("getVariantStockStatus", () => {
  it("suit le stock de la variante choisie", () => {
    expect(getVariantStockStatus(product, v16x512)).toBe("LOW_STOCK");
    expect(getVariantStockStatus(product, undefined)).toBe("IN_STOCK");
  });

  it("reste en rupture si tout le produit l'est", () => {
    expect(getVariantStockStatus({ ...product, stockStatus: "OUT_OF_STOCK" }, v8x256)).toBe("OUT_OF_STOCK");
  });
});
