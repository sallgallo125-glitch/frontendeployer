import type { OptionGroup, PricePromotion, ProductDetail, ProductVariant, StockStatus } from "@/types/catalog";

type ConfigurableProduct = Pick<
  ProductDetail,
  "salePriceXof" | "compareAtPriceXof" | "discountPercent" | "promotion" | "stockStatus" | "optionGroups" | "variants"
>;

export interface VariantPricing {
  priceXof: number;
  compareAtPriceXof?: number;
  discountPercent?: number;
  promotion?: PricePromotion | null;
}

export type OptionState = "selected" | "available" | "otherConfiguration" | "soldOut";

/**
 * Variante demandée par l'adresse (?variante=SKU), sinon la configuration de base (supplément nul,
 * celle dont le prix est affiché dans les listes), sinon la première en stock, sinon la première.
 */
export function findInitialVariant(
  product: ConfigurableProduct,
  sku?: string,
): ProductVariant | undefined {
  const inStock = product.variants.filter((variant) => variant.stockStatus !== "OUT_OF_STOCK");
  return (
    (sku ? product.variants.find((variant) => variant.sku === sku) : undefined) ??
    inStock.find((variant) => variant.priceDeltaXof === 0) ??
    inStock[0] ??
    product.variants[0]
  );
}

/**
 * Variante retenue quand le client clique sur une option : une variante en stock qui contient
 * cette option et garde le plus possible des autres choix en cours.
 */
export function pickVariantForOption(
  product: ConfigurableProduct,
  current: ProductVariant | undefined,
  optionId: string,
): ProductVariant | undefined {
  let best: ProductVariant | undefined;
  let bestScore = -1;
  for (const variant of product.variants) {
    if (!variant.optionIds.includes(optionId)) continue;
    const shared = current
      ? variant.optionIds.filter((id) => current.optionIds.includes(id)).length
      : 0;
    // Le stock prime : on ne bascule jamais vers une configuration épuisée s'il existe mieux.
    const score = (variant.stockStatus === "OUT_OF_STOCK" ? 0 : 1000) + shared;
    if (score > bestScore) {
      best = variant;
      bestScore = score;
    }
  }
  return best;
}

/**
 * - selected : fait partie de la variante choisie ;
 * - available : se combine en stock avec les autres choix en cours ;
 * - otherConfiguration : existe en stock, mais oblige à changer un autre choix ;
 * - soldOut : aucune variante en stock ne la contient.
 */
export function getOptionState(
  product: ConfigurableProduct,
  current: ProductVariant | undefined,
  group: OptionGroup,
  optionId: string,
): OptionState {
  if (current?.optionIds.includes(optionId)) return "selected";

  const inStock = product.variants.filter(
    (variant) => variant.optionIds.includes(optionId) && variant.stockStatus !== "OUT_OF_STOCK",
  );
  if (inStock.length === 0) return "soldOut";

  const groupOptionIds = new Set(group.options.map((option) => option.id));
  const otherChoices = current?.optionIds.filter((id) => !groupOptionIds.has(id)) ?? [];
  const combines = inStock.some((variant) =>
    otherChoices.every((id) => variant.optionIds.includes(id)),
  );
  return combines ? "available" : "otherConfiguration";
}

/**
 * Prix de la configuration choisie, remise comprise, **recopiés de l'ERP** :
 * le site ne calcule ni remise ni prix barré (contrat 1.5.0).
 * - variante avec sa propre remise (ERP) : celle de la variante ;
 * - sinon, configuration de base (supplément nul) : la remise du produit ;
 * - sinon : le prix seul, plutôt que d'inventer une remise.
 */
export function getVariantPricing(
  product: ConfigurableProduct,
  variant: ProductVariant | undefined,
): VariantPricing {
  const deltaXof = variant?.priceDeltaXof ?? 0;
  const priceXof = product.salePriceXof + deltaXof;
  const source =
    variant && (variant.compareAtPriceXof !== undefined || variant.promotion != null)
      ? variant
      : deltaXof === 0
        ? product
        : undefined;
  if (!source || source.compareAtPriceXof === undefined || source.compareAtPriceXof <= priceXof) {
    return { priceXof };
  }
  return {
    priceXof,
    compareAtPriceXof: source.compareAtPriceXof,
    ...(source.discountPercent !== undefined ? { discountPercent: source.discountPercent } : {}),
    promotion: source.promotion ?? null,
  };
}

export function getVariantStockStatus(
  product: ConfigurableProduct,
  variant: ProductVariant | undefined,
): StockStatus {
  if (product.stockStatus === "OUT_OF_STOCK") return "OUT_OF_STOCK";
  return variant?.stockStatus ?? product.stockStatus;
}
