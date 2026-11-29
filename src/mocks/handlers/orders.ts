import { HttpResponse, http, type RequestHandler } from "msw";

import type { Order, OrderSummary } from "@/types/order";

import { currentUser, db } from "../session-db";
import { fail, networkLatency, ok } from "../latency";

function resume(commande: Order): OrderSummary {
  const {
    id,
    reference,
    status,
    paymentStatus,
    createdAt,
    totalXof,
    itemCount,
    deliveryMode,
    cancellable,
  } = commande;
  return {
    id,
    reference,
    status,
    paymentStatus,
    createdAt,
    totalXof,
    itemCount,
    deliveryMode,
    cancellable,
  };
}

/** Domaine orders : même contrat que le BFF (liste, détail, annulation). */
export const ordersHandlers: RequestHandler[] = [
  http.get("/api/v1/orders", async ({ request }) => {
    await networkLatency();
    if (!currentUser(request)) return fail("UNAUTHORIZED", "Session expirée ou absente.");
    const statut = new URL(request.url).searchParams.get("status");
    const commandes = db.orders.filter((commande) => !statut || commande.status === statut);
    return ok(commandes.map(resume), {
      page: 1,
      limit: 20,
      total: commandes.length,
      totalPages: 1,
    });
  }),

  http.get("/api/v1/orders/:reference", async ({ request, params }) => {
    await networkLatency();
    if (!currentUser(request)) return fail("UNAUTHORIZED", "Session expirée ou absente.");
    const commande = db.orders.find((o) => o.reference === params["reference"]);
    if (!commande) return fail("NOT_FOUND", "Commande introuvable.");
    return ok(commande);
  }),

  http.post("/api/v1/orders/:reference/cancel", async ({ request, params }) => {
    await networkLatency();
    if (!currentUser(request)) return fail("UNAUTHORIZED", "Session expirée ou absente.");
    const commande = db.orders.find((o) => o.reference === params["reference"]);
    if (!commande) return fail("NOT_FOUND", "Commande introuvable.");
    if (commande.status === "ANNULEE") return ok(commande);
    if (!commande.cancellable) {
      return HttpResponse.json(
        {
          error: {
            code: "ANNULATION_IMPOSSIBLE",
            message: "Cette commande ne peut plus être annulée en ligne : contactez-nous.",
            details: { currentStatus: commande.status },
          },
        },
        { status: 409 },
      );
    }
    commande.status = "ANNULEE";
    commande.cancellable = false;
    commande.history.push({ status: "ANNULEE", date: new Date().toISOString(), comment: null });
    return ok(commande);
  }),
];
