import { http, type RequestHandler } from "msw";

import { currentUser, db, newId } from "../session-db";
import { resellerCatalogueFixture, type ResellerCartItemFixture } from "../fixtures/reseller";
import { fail, networkLatency, ok } from "../latency";

/**
 * Domaine reseller (12_OUT_OF_SCOPE_DOMAINS.md §5) + les deux contrats partagés
 * réutilisés par le parcours B2B : `GET /v1/products` (catalogue, §2 de
 * 02_API_CONTRACTS.md) et `/v1/cart/...` (§3). Aucun endpoint inventé.
 *
 * Limites assumées et volontaires :
 * - aucun PDF de facture n'est généré, seule la liste est servie ;
 * - `POST /v1/reseller/credit-line-requests` retourne TOUJOURS `PENDING` :
 *   aucun moteur de décision, même simulé.
 */

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

/** Prix revendeur = prix public moins la remise du palier du profil. */
function resellerPrice(salePriceXof: number) {
  const percent = db.resellerProfile.discountTier.discountPercent;
  return Math.round(salePriceXof * (1 - percent / 100));
}

function cartOf(cartId: string) {
  if (!db.carts.has(cartId)) db.carts.set(cartId, []);
  return db.carts.get(cartId)!;
}

function cartPayload(cartId: string) {
  const items = cartOf(cartId);
  return {
    id: cartId,
    items,
    subtotalXof: items.reduce((total, item) => total + item.lineTotalXof, 0),
    itemCount: items.reduce((count, item) => count + item.quantity, 0),
  };
}

/** Session revendeur obligatoire : 401 sans session, 403 avec un autre rôle. */
function guardReseller(request: Request) {
  const user = currentUser(request);
  if (!user) return { error: fail("UNAUTHORIZED", "Connexion requise.") };
  if (user.role !== "RESELLER") {
    return { error: fail("FORBIDDEN", "Cet espace est réservé aux comptes revendeurs.") };
  }
  return { user };
}

export const resellerHandlers: RequestHandler[] = [
  /* ---------- Candidature revendeur ---------- */
  http.post("*/v1/reseller/applications", async ({ request }) => {
    await networkLatency(600, 1200);
    const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
    const str = (key: string) => (typeof body?.[key] === "string" ? String(body[key]).trim() : "");
    const num = (key: string) => (typeof body?.[key] === "number" ? Number(body[key]) : NaN);

    const fields: Record<string, string> = {};
    if (str("companyName").length < 2) fields["companyName"] = "Indiquez la raison sociale.";
    if (str("ninea").length < 5) fields["ninea"] = "Numéro NINEA invalide.";
    if (str("tradeRegister").length < 3) fields["tradeRegister"] = "Numéro RC invalide.";
    if (str("city").length < 2) fields["city"] = "Indiquez votre ville.";
    if (str("contactName").length < 2) fields["contactName"] = "Indiquez le responsable.";
    if (str("phone").replace(/\D/g, "").length < 9) fields["phone"] = "Numéro trop court.";
    if (!EMAIL_RE.test(str("email").toLowerCase())) fields["email"] = "Format invalide";
    if (!str("targetCategoryId")) fields["targetCategoryId"] = "Choisissez une catégorie.";
    if (
      !Number.isFinite(num("estimatedMonthlyVolumeXof")) ||
      num("estimatedMonthlyVolumeXof") < 1
    ) {
      fields["estimatedMonthlyVolumeXof"] = "Indiquez un volume mensuel estimé.";
    }
    if (Object.keys(fields).length > 0) {
      return fail("VALIDATION_ERROR", "Certains champs sont invalides.", fields);
    }
    if (str("ninea") === "0000000000") {
      return fail("CONFLICT", "Une candidature est déjà en cours pour ce NINEA.");
    }

    return ok({ id: newId("rapp"), status: "PENDING" });
  }),

  /* ---------- Profil et grille de remise ---------- */
  http.get("*/v1/reseller/profile", async ({ request }) => {
    await networkLatency();
    const guard = guardReseller(request);
    if (guard.error) return guard.error;
    return ok(db.resellerProfile);
  }),

  /* ---------- Catalogue (contrat partagé §2) ---------- */
  http.get("*/v1/products", async ({ request }) => {
    await networkLatency();
    const url = new URL(request.url);
    const category = url.searchParams.get("category");
    const q = url.searchParams.get("q")?.trim().toLowerCase() ?? "";

    let produits = resellerCatalogueFixture;
    if (category) produits = produits.filter((p) => p.category.slug === category);
    if (q) {
      produits = produits.filter(
        (p) => p.name.toLowerCase().includes(q) || p.brand.name.toLowerCase().includes(q),
      );
    }

    return ok(produits, { page: 1, pageSize: produits.length, total: produits.length });
  }),

  /* ---------- Panier (contrat partagé §3) ---------- */
  http.get("*/v1/cart/:cartId", async ({ params }) => {
    await networkLatency(200, 500);
    return ok(cartPayload(String(params["cartId"])));
  }),

  http.post("*/v1/cart/:cartId/items", async ({ params, request }) => {
    await networkLatency(300, 700);
    const cartId = String(params["cartId"]);
    const body = (await request.json().catch(() => null)) as {
      productId?: string;
      quantity?: number;
    } | null;

    const quantity = Number(body?.quantity ?? 1);
    if (!Number.isInteger(quantity) || quantity < 1 || quantity > 999) {
      return fail("VALIDATION_ERROR", "Quantité invalide.", { quantity: "Entre 1 et 999." });
    }

    const produit = resellerCatalogueFixture.find((p) => p.id === body?.productId);
    if (!produit) return fail("NOT_FOUND", "Produit introuvable.");
    if (produit.stockStatus === "OUT_OF_STOCK") {
      return fail("CONFLICT", "Ce produit est en rupture de stock.");
    }

    const items = cartOf(cartId);
    const unitPriceXof = resellerPrice(produit.salePriceXof);
    const existante = items.find((item) => item.productId === produit.id);
    if (existante) {
      existante.quantity += quantity;
      existante.unitPriceXof = unitPriceXof;
      existante.lineTotalXof = existante.quantity * unitPriceXof;
    } else {
      const ligne: ResellerCartItemFixture = {
        id: newId("ci"),
        productId: produit.id,
        productName: produit.name,
        productSlug: produit.slug,
        imageUrl: produit.primaryImageUrl,
        quantity,
        unitPriceXof,
        lineTotalXof: quantity * unitPriceXof,
      };
      items.push(ligne);
    }

    return ok(cartPayload(cartId));
  }),

  http.patch("*/v1/cart/:cartId/items/:itemId", async ({ params, request }) => {
    await networkLatency(200, 500);
    const cartId = String(params["cartId"]);
    const body = (await request.json().catch(() => null)) as { quantity?: number } | null;
    const quantity = Number(body?.quantity ?? 0);
    if (!Number.isInteger(quantity) || quantity < 1 || quantity > 999) {
      return fail("VALIDATION_ERROR", "Quantité invalide.", { quantity: "Entre 1 et 999." });
    }
    const ligne = cartOf(cartId).find((item) => item.id === String(params["itemId"]));
    if (!ligne) return fail("NOT_FOUND", "Ligne de panier introuvable.");
    ligne.quantity = quantity;
    ligne.lineTotalXof = quantity * ligne.unitPriceXof;
    return ok(cartPayload(cartId));
  }),

  http.delete("*/v1/cart/:cartId/items/:itemId", async ({ params }) => {
    await networkLatency(200, 500);
    const cartId = String(params["cartId"]);
    const items = cartOf(cartId);
    const index = items.findIndex((item) => item.id === String(params["itemId"]));
    if (index === -1) return fail("NOT_FOUND", "Ligne de panier introuvable.");
    items.splice(index, 1);
    return ok(cartPayload(cartId));
  }),

  /* ---------- Commandes revendeur ---------- */
  http.post("*/v1/reseller/orders", async ({ request }) => {
    await networkLatency(700, 1300);
    const guard = guardReseller(request);
    if (guard.error) return guard.error;

    const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
    const str = (key: string) => (typeof body?.[key] === "string" ? String(body[key]).trim() : "");

    const fields: Record<string, string> = {};
    if (!str("cartId")) fields["cartId"] = "Panier introuvable.";
    if (!str("deliveryMethodCode")) fields["deliveryMethodCode"] = "Choisissez un mode de retrait.";
    if (!str("zoneId")) fields["zoneId"] = "Choisissez une zone.";
    if (str("address").length < 5) fields["address"] = "Adresse trop courte.";
    if (Object.keys(fields).length > 0) {
      return fail("VALIDATION_ERROR", "Certains champs sont invalides.", fields);
    }

    const items = cartOf(str("cartId"));
    if (items.length === 0) return fail("CONFLICT", "Votre panier revendeur est vide.");

    const totalXof = items.reduce((total, item) => total + item.lineTotalXof, 0);
    const numero = `RV-2026-${String(300 + db.resellerOrders.length).padStart(6, "0")}`;
    const commande = {
      id: newId("ro"),
      orderNumber: numero,
      status: "PENDING" as const,
      items: items.map((item) => ({
        id: newId("roi"),
        productName: item.productName,
        quantity: item.quantity,
        unitPriceXof: item.unitPriceXof,
      })),
      totalXof,
      paymentTermsDays: db.resellerCreditLine.paymentTermDays,
      createdAt: new Date().toISOString(),
      deliveryMethodCode: str("deliveryMethodCode"),
      zoneId: str("zoneId"),
      address: str("address"),
    };
    db.resellerOrders.unshift(commande);

    const emission = new Date();
    const echeance = new Date(emission.getTime() + commande.paymentTermsDays * 86_400_000);
    db.resellerInvoices.unshift({
      id: newId("inv"),
      invoiceNumber: numero.replace("RV", "FA"),
      orderNumber: numero,
      issuedAt: emission.toISOString(),
      dueAt: echeance.toISOString(),
      amountXof: totalXof,
      status: "DUE",
    });

    db.carts.set(str("cartId"), []);

    return ok({
      id: commande.id,
      orderNumber: commande.orderNumber,
      status: commande.status,
      totalXof: commande.totalXof,
      paymentTermsDays: commande.paymentTermsDays,
    });
  }),

  http.get("*/v1/reseller/orders/:id", async ({ params, request }) => {
    await networkLatency();
    const guard = guardReseller(request);
    if (guard.error) return guard.error;
    const commande = db.resellerOrders.find((order) => order.id === String(params["id"]));
    if (!commande) return fail("NOT_FOUND", "Commande introuvable.");
    return ok(commande);
  }),

  http.get("*/v1/reseller/orders", async ({ request }) => {
    await networkLatency();
    const guard = guardReseller(request);
    if (guard.error) return guard.error;
    return ok(db.resellerOrders, {
      page: 1,
      pageSize: db.resellerOrders.length,
      total: db.resellerOrders.length,
    });
  }),

  /* ---------- Factures (liste seule, aucun PDF) ---------- */
  http.get("*/v1/reseller/invoices", async ({ request }) => {
    await networkLatency();
    const guard = guardReseller(request);
    if (guard.error) return guard.error;
    return ok(db.resellerInvoices);
  }),

  /* ---------- Ligne de crédit ---------- */
  http.post("*/v1/reseller/credit-line-requests", async ({ request }) => {
    await networkLatency(700, 1300);
    const guard = guardReseller(request);
    if (guard.error) return guard.error;

    const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
    const num = (key: string) => (typeof body?.[key] === "number" ? Number(body[key]) : NaN);
    const reason = typeof body?.["reason"] === "string" ? String(body["reason"]).trim() : "";

    const fields: Record<string, string> = {};
    if (!Number.isFinite(num("requestedLimitXof")) || num("requestedLimitXof") < 100000) {
      fields["requestedLimitXof"] = "Montant minimum : 100 000 FCFA.";
    }
    if (![15, 30, 45, 60].includes(num("requestedTermDays"))) {
      fields["requestedTermDays"] = "Délai non proposé.";
    }
    if (reason.length < 20) fields["reason"] = "Décrivez votre besoin (20 caractères minimum).";
    if (Object.keys(fields).length > 0) {
      return fail("VALIDATION_ERROR", "Certains champs sont invalides.", fields);
    }

    // RÈGLE STRICTE : jamais d'auto-approbation, même simulée.
    const demande = { id: newId("clr"), status: "PENDING" as const };
    db.resellerCreditRequests.unshift(demande);
    return ok(demande);
  }),

  http.get("*/v1/reseller/credit-line", async ({ request }) => {
    await networkLatency();
    const guard = guardReseller(request);
    if (guard.error) return guard.error;
    return ok(db.resellerCreditLine);
  }),
];
