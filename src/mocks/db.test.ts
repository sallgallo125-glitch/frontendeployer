import { describe, expect, it } from "vitest";
import productsFixture from "./fixtures/products.json";
import { addItemToCart } from "./db";

describe("cart mock rules", () => {
  it("ajoute un produit disponible", () => {
    const product = productsFixture.find((item) => item.stockStatus === "IN_STOCK");
    expect(product).toBeDefined();

    const cart = addItemToCart(`test-cart-${Date.now()}`, {
      productId: product!.id,
      quantity: 1,
    });

    expect(cart.items).toHaveLength(1);
    expect(cart.itemCount).toBe(1);
  });

  it("garde la configuration choisie sur la ligne du panier", () => {
    const product = productsFixture.find((item) => item.slug === "macbook-air-m2-13-2023");
    const variant = product?.variants.find((item) => item.sku === "MBA-M2-16-512-GS");
    expect(variant).toBeDefined();

    const cart = addItemToCart(`test-cart-${Date.now()}`, {
      productId: product!.id,
      variantId: variant!.id,
      quantity: 1,
    });

    expect(cart.items[0]?.unitPriceXof).toBe(product!.salePriceXof + variant!.priceDeltaXof);
    expect(cart.items[0]?.selectedOptions).toEqual([
      { groupName: "Mémoire RAM", label: "16 Go" },
      { groupName: "Stockage SSD", label: "512 Go" },
    ]);
  });

  it("refuse un produit en rupture", () => {
    const product = productsFixture.find((item) => item.stockStatus === "OUT_OF_STOCK");
    if (!product) return;

    expect(() =>
      addItemToCart(`test-cart-${Date.now()}`, {
        productId: product.id,
        quantity: 1,
      })
    ).toThrow("OUT_OF_STOCK");
  });
});