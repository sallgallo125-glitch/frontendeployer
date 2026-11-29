import { http, type RequestHandler } from "msw";

import {
  deliveryMethodsFixture,
  deliveryRateContext,
  deliveryStoresFixture,
  deliveryZonesFixture,
} from "../fixtures/delivery";
import { deliveryOptionsFixture } from "../fixtures/delivery-options";
import { fail, networkLatency, ok } from "../latency";

const fcfa = (n: number) => `${new Intl.NumberFormat("fr-FR").format(Math.round(n))} FCFA`;

/**
 * Domaine delivery (lecture seule) — 02_API_CONTRACTS.md §5.
 * `GET /v1/delivery/zones`, `GET /v1/delivery/methods` et
 * `POST /v1/delivery/quote` suivent le contrat. Extensions explicites et
 * documentées pour la phase frontend : `GET /v1/delivery/stores`, et les
 * champs optionnels `orderAmountXof` / `weightKg` du devis (nécessaires au
 * calculateur du prototype). Toute la formule tarifaire vit ici, jamais
 * dans un composant React (DATABASE.md §11.3).
 */
export const deliveryHandlers: RequestHandler[] = [
  /** Même contrat que le BFF (GET /api/v1/delivery/options → ERP /livraison/options). */
  http.get("*/v1/delivery/options", async () => {
    await networkLatency(150, 300);
    return ok(deliveryOptionsFixture);
  }),

  http.get("*/v1/delivery/zones", async () => {
    await networkLatency();
    return ok(
      deliveryZonesFixture.map((zone) => ({
        id: zone.id,
        region: zone.region,
        zoneLabel: zone.zoneLabel,
        etaText: zone.etaText,
        expressAvailable: zone.expressAvailable,
        freeShippingThresholdXof: zone.freeShippingThresholdXof,
      })),
    );
  }),

  http.get("*/v1/delivery/methods", async () => {
    await networkLatency();
    return ok(deliveryMethodsFixture);
  }),

  /** Extension documentée : points de vente et de retrait affichés sur la carte. */
  http.get("*/v1/delivery/stores", async () => {
    await networkLatency();
    return ok(deliveryStoresFixture);
  }),

  http.post("*/v1/delivery/quote", async ({ request }) => {
    await networkLatency(400, 900);
    const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;

    const zoneId = typeof body?.["zoneId"] === "string" ? (body["zoneId"] as string) : "";
    const methodId = typeof body?.["methodId"] === "string" ? (body["methodId"] as string) : "";
    const cartId = typeof body?.["cartId"] === "string" ? (body["cartId"] as string) : "";
    const num = (key: string) => {
      const raw = body?.[key];
      const value = typeof raw === "number" ? raw : Number(raw ?? 0);
      return Number.isFinite(value) ? value : NaN;
    };
    let orderAmountXof = num("orderAmountXof");
    let weightKg = num("weightKg");

    if (cartId && (!Number.isFinite(orderAmountXof) || orderAmountXof <= 0)) {
      const { getOrCreateCart } = await import("../db");
      orderAmountXof = getOrCreateCart(cartId).subtotalXof;
    }
    if (!Number.isFinite(weightKg) || weightKg < 0) weightKg = 3;

    const normalizedZoneId = zoneId.startsWith("zone-") ? zoneId : `zone-${zoneId}`;
    const zone =
      deliveryZonesFixture.find((z) => z.id === zoneId) ??
      deliveryZonesFixture.find((z) => z.id === normalizedZoneId) ??
      deliveryZonesFixture.find((z) => z.id.replace(/^zone-/, "") === zoneId.replace(/^zone-/, ""));
    const method =
      deliveryMethodsFixture.find((m) => m.id === methodId) ??
      deliveryMethodsFixture.find((m) => m.code === methodId);

    const fields: Record<string, string> = {};
    if (!zone) fields["zoneId"] = "Zone de livraison inconnue.";
    if (!method) fields["methodId"] = "Mode de réception inconnu.";
    if (!Number.isFinite(orderAmountXof) || orderAmountXof < 0)
      fields["orderAmountXof"] = "Montant invalide.";
    if (Object.keys(fields).length > 0 || !zone || !method) {
      return fail("VALIDATION_ERROR", "Certains champs sont invalides.", fields);
    }

    let feeXof = zone.standardFeeXof;
    let weightSurchargeXof =
      weightKg > deliveryRateContext.freeWeightKg
        ? Math.ceil(weightKg - deliveryRateContext.freeWeightKg) *
          deliveryRateContext.surchargePerExtraKgXof
        : 0;
    let etaText = `${zone.zoneLabel} · ${zone.etaText}`;
    let noticeText = "";

    if (method.code === "PICKUP") {
      feeXof = 0;
      weightSurchargeXof = 0;
      etaText = "Retrait en showroom · prêt sous 2 h";
      noticeText = "Retrait gratuit à la Médina ou à Sandaga, du lundi au samedi de 9 h à 19 h";
    } else if (method.code === "EXPRESS") {
      if (!zone.expressAvailable) {
        feeXof = zone.standardFeeXof;
        etaText = `${zone.zoneLabel} · ${zone.etaText} (express non disponible)`;
        noticeText = "La livraison express n'est proposée que dans Dakar et sa banlieue";
      } else {
        feeXof = zone.expressFeeXof;
        etaText = `${zone.zoneLabel} · sous 4 h`;
        noticeText = "Livraison express : commandez avant 15 h pour une remise le jour même";
      }
    } else if (orderAmountXof >= zone.freeShippingThresholdXof) {
      feeXof = 0;
      weightSurchargeXof = 0;
      noticeText = `Livraison offerte : votre commande dépasse ${fcfa(zone.freeShippingThresholdXof)}`;
    } else {
      noticeText = `Livraison offerte dès ${fcfa(zone.freeShippingThresholdXof)} d'achat dans cette zone`;
    }

    return ok({
      feeXof,
      freeShippingThresholdXof: zone.freeShippingThresholdXof,
      etaText,
      weightSurchargeXof,
      freeShipping: feeXof === 0 && method.code !== "PICKUP",
      totalXof: orderAmountXof + feeXof + weightSurchargeXof,
      noticeText,
    });
  }),

  /**
   * Suivi public — extension documentée pour la phase frontend (à valider
   * dans 02_API_CONTRACTS.md). Le téléphone doit correspondre à la commande :
   * sinon NOT_FOUND, pour ne pas révéler qu'un numéro existe.
   */
  http.post("*/v1/delivery/tracking", async ({ request }) => {
    await networkLatency(400, 900);
    const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
    const orderNumber = String(body?.["orderNumber"] ?? "").trim().toUpperCase();
    const phone = String(body?.["phone"] ?? "").replace(/\D/g, "").slice(-9);
    if (!orderNumber || phone.length !== 9) {
      return fail("VALIDATION_ERROR", "Numéro de commande et téléphone requis.");
    }
    const order = trackingFixture.find((o) => o.orderNumber === orderNumber && o.phone === phone);
    if (!order) return fail("NOT_FOUND", "Aucune commande ne correspond à ce numéro et ce téléphone.");
    return ok(buildTracking(order));
  }),
];

/* ---------- Suivi de colis (données de démonstration) ---------- */

type TrackingCode = "CONFIRMED" | "PREPARED" | "SHIPPED" | "DELIVERED";

interface TrackingFixture {
  orderNumber: string;
  /** 9 chiffres, sans indicatif. */
  phone: string;
  reached: TrackingCode;
  /** Minutes écoulées depuis chaque étape atteinte (la plus récente en dernier). */
  minutesAgo: number[];
  details: Record<TrackingCode, string>;
}

const TRACKING_STEPS: { code: TrackingCode; label: string }[] = [
  { code: "CONFIRMED", label: "Commande confirmée" },
  { code: "PREPARED", label: "Colis préparé en entrepôt" },
  { code: "SHIPPED", label: "En cours de livraison" },
  { code: "DELIVERED", label: "Livré" },
];

const trackingFixture: TrackingFixture[] = [
  {
    orderNumber: "LM-2614",
    phone: "771234567",
    reached: "SHIPPED",
    minutesAgo: [330, 190, 45],
    details: {
      CONFIRMED: "Paiement Wave validé",
      PREPARED: "Showroom Médina, Dakar",
      SHIPPED: "Livreur Ibrahima · +221 77 xxx xx xx",
      DELIVERED: "Estimé aujourd'hui avant 18 h · Almadies, Dakar",
    },
  },
  {
    orderNumber: "LM-2598",
    phone: "781112233",
    reached: "DELIVERED",
    minutesAgo: [2900, 2700, 1500, 1380],
    details: {
      CONFIRMED: "Paiement Orange Money validé",
      PREPARED: "Showroom Sandaga, Dakar",
      SHIPPED: "Livreur Moussa · +221 78 xxx xx xx",
      DELIVERED: "Remis en main propre · Thiès",
    },
  },
  {
    orderNumber: "LM-2631",
    phone: "701234567",
    reached: "CONFIRMED",
    minutesAgo: [20],
    details: {
      CONFIRMED: "Paiement carte bancaire validé",
      PREPARED: "Préparation prévue sous 2 h",
      SHIPPED: "Départ prévu demain matin",
      DELIVERED: "Estimé demain · Saint-Louis",
    },
  },
];

function buildTracking(order: TrackingFixture) {
  const reachedIndex = TRACKING_STEPS.findIndex((step) => step.code === order.reached);
  const now = Date.now();
  return {
    orderNumber: order.orderNumber,
    status: order.reached,
    steps: TRACKING_STEPS.map((step, index) => {
      const done = index < reachedIndex || order.reached === "DELIVERED";
      const current = index === reachedIndex && order.reached !== "DELIVERED";
      const minutes = order.minutesAgo[index];
      return {
        code: step.code,
        label: step.label,
        status: done ? "DONE" : current ? "CURRENT" : "PENDING",
        at: index <= reachedIndex && minutes !== undefined ? new Date(now - minutes * 60_000).toISOString() : null,
        detail: order.details[step.code],
      };
    }),
  };
}
