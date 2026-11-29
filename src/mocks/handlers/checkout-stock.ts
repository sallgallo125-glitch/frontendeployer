import { http, HttpResponse } from "msw";

import type { InsufficientStockDetails } from "@/types/order";

/**
 * Refus de stock du tunnel branché sur l'ERP (POST /api/v1/orders → 409
 * STOCK_INSUFFISANT), au format du BFF (`InsufficientStockDetails`).
 * Le stock appartient au produit : `requestedQuantity` cumule les lignes de
 * toutes ses variantes, `availableQuantity` est le stock du produit entier.
 */
export const SCENARIOS_STOCK = {
  /** Une ligne, 3 demandés pour 1 en stock. */
  uneLigne: {
    articleId: "p-1",
    productId: "p-1",
    variantId: null,
    requestedQuantity: 3,
    availableQuantity: 1,
  },
  /** Deux variantes du même produit (2 + 3 = 5 demandés, 4 en stock). */
  deuxVariantes: {
    articleId: "p-1",
    productId: "p-1",
    variantId: "v-noir",
    requestedQuantity: 5,
    availableQuantity: 4,
  },
  /** Plus aucun exemplaire : seul le retrait est possible. */
  epuise: {
    articleId: "p-1",
    productId: "p-1",
    variantId: null,
    requestedQuantity: 2,
    availableQuantity: 0,
  },
  /** Stock momentanément illisible : pas une rupture, il faut réessayer. */
  illisible: {
    articleId: "p-1",
    productId: "p-1",
    variantId: null,
    requestedQuantity: 2,
    availableQuantity: null,
  },
  /** ERP plus ancien : ni productId ni variantId (repli sur articleId). */
  sansProduitId: {
    articleId: "p-1",
    requestedQuantity: 3,
    availableQuantity: 1,
  },
} satisfies Record<string, InsufficientStockDetails>;

/** Réponse 409 STOCK_INSUFFISANT, dans l'enveloppe d'erreur du BFF. */
export function refusStockInsuffisant(details: InsufficientStockDetails) {
  return HttpResponse.json(
    {
      error: {
        code: "STOCK_INSUFFISANT",
        message: "Le stock ne couvre plus la quantité demandée.",
        details,
      },
    },
    { status: 409 },
  );
}

/**
 * Fait répondre POST /api/v1/orders par un refus de stock. À poser par-dessus
 * les autres : `server.use(...)` (tests) ou `worker.use(...)`. Il n'est pas dans
 * `checkoutHandlers` (checkout.ts, contrat historique `CreateOrderInput`) : le
 * tunnel ERP (`CheckoutErp`) n'est monté que lorsque `commandesViaErp` laisse
 * passer /orders vers le BFF, donc un handler de liste ne l'atteindrait jamais.
 */
export function simulerStockInsuffisant(details: InsufficientStockDetails) {
  return http.post("*/api/v1/orders", () => refusStockInsuffisant(details));
}
