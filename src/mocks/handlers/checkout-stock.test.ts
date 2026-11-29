import { setupServer } from "msw/node";
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest";

import {
  lignesEnCause,
  lireRefusStock,
  quantiteCible,
} from "@/domains/checkout/utils/refus-commande";
import type { CartItem } from "@/types/cart";

import { SCENARIOS_STOCK, simulerStockInsuffisant } from "./checkout-stock";

// Chemins relatifs des mocks, résolus par MSW contre `location` (absente sous Node).
vi.stubGlobal("location", new URL("http://localhost/"));

const server = setupServer();
beforeAll(() => server.listen({ onUnhandledRequest: "error" }));
afterEach(() => server.resetHandlers());
afterAll(() => {
  server.close();
  vi.unstubAllGlobals();
});

const ligne = (id: string, quantity: number, variantId?: string): CartItem => ({
  id,
  productId: "p-1",
  ...(variantId ? { variantId } : {}),
  productName: "Produit",
  productSlug: "produit",
  imageUrl: "",
  quantity,
  unitPriceXof: 1000,
  lineTotalXof: 1000 * quantity,
});

async function refus(scenario: keyof typeof SCENARIOS_STOCK) {
  server.use(simulerStockInsuffisant(SCENARIOS_STOCK[scenario]));
  const reponse = await fetch("http://localhost/api/v1/orders", { method: "POST", body: "{}" });
  const corps = (await reponse.json()) as {
    error: { code: string; details: Record<string, unknown> };
  };
  return { statut: reponse.status, code: corps.error.code, details: corps.error.details };
}

describe("mock du refus de stock : lisible par le tunnel", () => {
  it("409 STOCK_INSUFFISANT, deux variantes du même produit : les deux lignes en cause", async () => {
    const { statut, code, details } = await refus("deuxVariantes");
    expect(statut).toBe(409);
    expect(code).toBe("STOCK_INSUFFISANT");

    const lu = lireRefusStock(details);
    const lignes = [ligne("l-1", 2, "v-noir"), ligne("l-2", 3, "v-blanc")];
    expect(lu).not.toBeNull();
    const enCause = lignesEnCause(lu!, lignes);
    expect(enCause).toHaveLength(2);
    expect(quantiteCible(lu!, lignes[0]!, enCause)).toBe(1);
    expect(quantiteCible(lu!, lignes[1]!, enCause)).toBe(2);
  });

  it("stock illisible : availableQuantity null, aucune quantité cible", async () => {
    const { details } = await refus("illisible");
    const lu = lireRefusStock(details);
    expect(lu?.availableQuantity).toBeNull();
    const lignes = [ligne("l-1", 2)];
    expect(quantiteCible(lu!, lignes[0]!, lignes)).toBeNull();
  });

  it("ERP sans produitId : retrouvé par articleId", async () => {
    const { details } = await refus("sansProduitId");
    expect(details).not.toHaveProperty("productId");
    const lu = lireRefusStock(details);
    expect(lignesEnCause(lu!, [ligne("l-1", 3)])).toHaveLength(1);
  });
});
