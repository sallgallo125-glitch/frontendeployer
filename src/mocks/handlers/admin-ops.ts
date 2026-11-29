import { http, type RequestHandler } from "msw";

import categoriesFixture from "../fixtures/categories.json";
import productsFixture from "../fixtures/products.json";
import { deliveryZonesFixture } from "../fixtures/delivery";
import {
  ADMIN_ORDER_STATUSES,
  adminActivityLogFixture,
  adminAdsFixture,
  adminCategoryPerformanceFixture,
  adminChannelsFixture,
  adminChatbotKpisFixture,
  adminChatbotScenariosFixture,
  adminIntegrationsFixture,
  adminInventoryFixture,
  adminMonthlyPerformanceFixture,
  adminNotificationsFixture,
  adminOrdersFixture,
  adminPaymentSplitFixture,
  adminPermissionsFixture,
  adminPopupsFixture,
  adminReviewsFixture,
  adminSavTicketsFixture,
  adminSegmentsFixture,
  adminSettingsFixture,
  adminTopProductsFixture,
  adminTrafficSourcesFixture,
  adminUsersFixture,
  type AdminNotificationFixture,
} from "../fixtures/admin-ops";
import { fail, networkLatency, ok } from "../latency";
import { currentUser } from "../session-db";

/**
 * Domaine admin — rubriques d'exploitation reprises du prototype : commandes, stock,
 * catégories, SAV, livraisons, avis, publicité, notifications, chatbot, performance,
 * statistiques, utilisateurs et paramètres.
 *
 * Toutes les règles (seuils de stock, totaux de performance, filtres) vivent ici,
 * jamais dans les composants React.
 */

/** Garde de session : 401 sans session, 403 si le rôle n'est pas ADMIN. */
function guard(request: Request) {
  const user = currentUser(request);
  if (!user) return fail("UNAUTHORIZED", "Session administrateur requise.");
  if (user.role !== "ADMIN") {
    return fail("FORBIDDEN", "Votre compte n'a pas accès à l'administration.");
  }
  return null;
}

const asString = (value: unknown) => (typeof value === "string" ? value.trim() : "");
const param = (request: Request, name: string) => new URL(request.url).searchParams.get(name) ?? "";

/* ---------- Règles métier exportées pour les tests ---------- */

export type StockState = "OUT" | "LOW" | "OK";

/** Un produit est en rupture à 0, en stock bas sous son seuil d'alerte. */
export function stockState(stock: number, threshold: number): StockState {
  if (stock <= 0) return "OUT";
  if (stock <= threshold) return "LOW";
  return "OK";
}

/** Totaux des 12 derniers mois : chiffre d'affaires, commandes, panier moyen, marge, objectif. */
export function performanceSummary(months: typeof adminMonthlyPerformanceFixture) {
  const revenueXof = months.reduce((total, month) => total + month.revenueXof, 0);
  const orders = months.reduce((total, month) => total + month.orders, 0);
  const targetXof = months.reduce((total, month) => total + month.targetXof, 0);
  const marginRate = months.reduce(
    (total, month) => total + month.marginRate * month.revenueXof,
    0,
  );
  return {
    revenueXof,
    orders,
    targetXof,
    averageBasketXof: orders > 0 ? Math.round(revenueXof / orders) : 0,
    marginRate: revenueXof > 0 ? Math.round((marginRate / revenueXof) * 10) / 10 : 0,
    targetGapPercent:
      targetXof > 0 ? Math.round(((revenueXof - targetXof) / targetXof) * 1000) / 10 : 0,
  };
}

/* ---------- État mutable (rien n'est persisté : tout repart au rechargement) ---------- */

const store = {
  orders: adminOrdersFixture.map((order) => ({ ...order })),
  inventory: adminInventoryFixture.map((line) => ({ ...line })),
  tickets: adminSavTicketsFixture.map((ticket) => ({ ...ticket })),
  reviews: adminReviewsFixture.map((review) => ({ ...review })),
  notifications: adminNotificationsFixture.map((campaign) => ({ ...campaign })),
  scenarios: adminChatbotScenariosFixture.map((scenario) => ({ ...scenario })),
  users: adminUsersFixture.map((user) => ({ ...user })),
  settings: { ...adminSettingsFixture },
};

export const adminOpsHandlers: RequestHandler[] = [
  /* ---------- Commandes ---------- */

  http.get("*/v1/admin/orders", async ({ request }) => {
    await networkLatency();
    const denied = guard(request);
    if (denied) return denied;

    const status = param(request, "status");
    const q = param(request, "q").toLowerCase();
    const list = store.orders.filter((order) => {
      if (status && order.status !== status) return false;
      if (q && !`${order.reference} ${order.customerName}`.toLowerCase().includes(q)) return false;
      return true;
    });

    return ok(list, {
      total: list.length,
      toPrepare: store.orders.filter((o) => o.status === "PAID" || o.status === "PREPARING").length,
      shipping: store.orders.filter((o) => o.status === "SHIPPED").length,
      unpaid: store.orders.filter((o) => o.status === "PENDING_PAYMENT").length,
      returns: store.orders.filter((o) => o.status === "RETURN_REQUESTED").length,
    });
  }),

  http.patch("*/v1/admin/orders/:id", async ({ request, params }) => {
    await networkLatency();
    const denied = guard(request);
    if (denied) return denied;

    const body = (await request.json().catch(() => null)) as { status?: unknown } | null;
    const status = asString(body?.status);
    if (!ADMIN_ORDER_STATUSES.includes(status as (typeof ADMIN_ORDER_STATUSES)[number])) {
      return fail("VALIDATION_ERROR", "Statut de commande inconnu.", { status: "Statut invalide" });
    }
    const order = store.orders.find((item) => item.id === params["id"]);
    if (!order) return fail("NOT_FOUND", "Cette commande n'existe pas.");
    order.status = status as (typeof ADMIN_ORDER_STATUSES)[number];
    return ok(order);
  }),

  /* ---------- Produits et stock ---------- */

  http.get("*/v1/admin/inventory", async ({ request }) => {
    await networkLatency();
    const denied = guard(request);
    if (denied) return denied;

    const q = param(request, "q").toLowerCase();
    const category = param(request, "category");
    const state = param(request, "state");
    const rows = store.inventory
      .map((line) => ({ ...line, state: stockState(line.stock, line.threshold) }))
      .filter((line) => {
        if (q && !`${line.reference} ${line.name}`.toLowerCase().includes(q)) return false;
        if (category && line.category !== category) return false;
        if (state && line.state !== state) return false;
        return true;
      });

    const all = store.inventory.map((line) => stockState(line.stock, line.threshold));
    return ok(rows, {
      total: rows.length,
      catalogue: store.inventory.length,
      low: all.filter((s) => s === "LOW").length,
      out: all.filter((s) => s === "OUT").length,
      categories: [...new Set(store.inventory.map((line) => line.category))],
    });
  }),

  http.patch("*/v1/admin/inventory/:id", async ({ request, params }) => {
    await networkLatency();
    const denied = guard(request);
    if (denied) return denied;

    const body = (await request.json().catch(() => null)) as { stock?: unknown } | null;
    const stock = Number(body?.stock);
    if (!Number.isFinite(stock) || stock < 0) {
      return fail("VALIDATION_ERROR", "Quantité de stock invalide.", {
        stock: "Nombre positif attendu",
      });
    }
    const line = store.inventory.find((item) => item.id === params["id"]);
    if (!line) return fail("NOT_FOUND", "Cette référence n'existe pas.");
    line.stock = Math.round(stock);
    return ok({ ...line, state: stockState(line.stock, line.threshold) });
  }),

  /* ---------- Catégories ---------- */

  http.get("*/v1/admin/catalog/categories", async ({ request }) => {
    await networkLatency();
    const denied = guard(request);
    if (denied) return denied;

    const rows = (
      categoriesFixture as {
        id: string;
        name: string;
        slug: string;
        sortOrder: number;
        children?: { id: string; name: string; slug: string }[];
      }[]
    ).map((category) => ({
      id: category.id,
      name: category.name,
      slug: category.slug,
      sortOrder: category.sortOrder,
      children: (category.children ?? []).map((child) => child.name),
      productCount: productsFixture.filter((product) => {
        const slugs = [category.slug, ...(category.children ?? []).map((child) => child.slug)];
        return slugs.includes(product.category.slug);
      }).length,
    }));

    return ok(rows, {
      total: rows.length,
      subCategories: rows.reduce((total, row) => total + row.children.length, 0),
    });
  }),

  /* ---------- Tickets SAV ---------- */

  http.get("*/v1/admin/sav/tickets", async ({ request }) => {
    await networkLatency();
    const denied = guard(request);
    if (denied) return denied;

    const status = param(request, "status");
    const list = store.tickets.filter((ticket) => !status || ticket.status === status);
    const open = store.tickets.filter((ticket) => ticket.status !== "CLOSED");
    return ok(list, {
      total: list.length,
      open: open.length,
      underWarranty: open.filter((ticket) => ticket.underWarranty).length,
      ready: store.tickets.filter((ticket) => ticket.status === "READY").length,
    });
  }),

  http.patch("*/v1/admin/sav/tickets/:id", async ({ request, params }) => {
    await networkLatency();
    const denied = guard(request);
    if (denied) return denied;

    const body = (await request.json().catch(() => null)) as { status?: unknown } | null;
    const status = asString(body?.status);
    const ticket = store.tickets.find((item) => item.id === params["id"]);
    if (!ticket) return fail("NOT_FOUND", "Ce ticket n'existe pas.");
    if (!status) return fail("VALIDATION_ERROR", "Statut manquant.", { status: "Statut requis" });
    ticket.status = status as (typeof adminSavTicketsFixture)[number]["status"];
    return ok(ticket);
  }),

  /* ---------- Livraisons ---------- */

  http.get("*/v1/admin/delivery/zones", async ({ request }) => {
    await networkLatency();
    const denied = guard(request);
    if (denied) return denied;

    return ok(deliveryZonesFixture, {
      total: deliveryZonesFixture.length,
      expressZones: deliveryZonesFixture.filter((zone) => zone.expressAvailable).length,
      todayDeliveries: 14,
      onTimeRate: 94,
      pickups: 6,
      collectedFeesXof: 218000,
    });
  }),

  /* ---------- Avis clients ---------- */

  http.get("*/v1/admin/reviews", async ({ request }) => {
    await networkLatency();
    const denied = guard(request);
    if (denied) return denied;

    const status = param(request, "status");
    const list = store.reviews.filter((review) => !status || review.status === status);
    const published = store.reviews.filter((review) => review.status === "PUBLISHED");
    const average =
      published.length > 0
        ? Math.round(
            (published.reduce((total, review) => total + review.rating, 0) / published.length) * 10,
          ) / 10
        : 0;
    return ok(list, {
      total: list.length,
      pending: store.reviews.filter((review) => review.status === "PENDING").length,
      published: published.length,
      average,
      distribution: [5, 4, 3, 2, 1].map((note) => ({
        note,
        count: store.reviews.filter((review) => review.rating === note).length,
      })),
    });
  }),

  http.patch("*/v1/admin/reviews/:id", async ({ request, params }) => {
    await networkLatency();
    const denied = guard(request);
    if (denied) return denied;

    const body = (await request.json().catch(() => null)) as { status?: unknown } | null;
    const status = asString(body?.status);
    if (!["PENDING", "PUBLISHED", "HIDDEN"].includes(status)) {
      return fail("VALIDATION_ERROR", "Statut d'avis inconnu.", { status: "Statut invalide" });
    }
    const review = store.reviews.find((item) => item.id === params["id"]);
    if (!review) return fail("NOT_FOUND", "Cet avis n'existe pas.");
    review.status = status as (typeof adminReviewsFixture)[number]["status"];
    return ok(review);
  }),

  /* ---------- Performance ---------- */

  http.get("*/v1/admin/performance", async ({ request }) => {
    await networkLatency();
    const denied = guard(request);
    if (denied) return denied;

    const months = adminMonthlyPerformanceFixture;
    const current = months[months.length - 1];
    return ok(
      {
        months: months.map((month) => ({
          ...month,
          gapPercent:
            Math.round(((month.revenueXof - month.targetXof) / month.targetXof) * 1000) / 10,
        })),
        channels: adminChannelsFixture,
        categories: adminCategoryPerformanceFixture,
      },
      { summary: performanceSummary(months), current },
    );
  }),

  /* ---------- Statistiques ---------- */

  http.get("*/v1/admin/statistics", async ({ request }) => {
    await networkLatency();
    const denied = guard(request);
    if (denied) return denied;

    return ok({
      categorySales: adminCategoryPerformanceFixture.map((row) => ({
        category: row.category,
        revenueXof: row.revenueXof,
      })),
      payments: adminPaymentSplitFixture,
      traffic: adminTrafficSourcesFixture,
      topProducts: adminTopProductsFixture,
    });
  }),

  /* ---------- Publicité et pop-ups ---------- */

  http.get("*/v1/admin/marketing/ads", async ({ request }) => {
    await networkLatency();
    const denied = guard(request);
    if (denied) return denied;

    const impressions = adminAdsFixture.reduce((total, ad) => total + ad.impressions, 0);
    const clicks = adminAdsFixture.reduce((total, ad) => total + ad.clicks, 0);
    return ok(
      { ads: adminAdsFixture, popups: adminPopupsFixture },
      {
        running: adminAdsFixture.filter((ad) => ad.status === "RUNNING").length,
        impressions,
        clicks,
        clickRate: impressions > 0 ? Math.round((clicks / impressions) * 10000) / 100 : 0,
        popupsScheduled: adminPopupsFixture.filter((popup) => popup.status === "SCHEDULED").length,
      },
    );
  }),

  /* ---------- Notifications clients ---------- */

  http.get("*/v1/admin/notifications", async ({ request }) => {
    await networkLatency();
    const denied = guard(request);
    if (denied) return denied;

    const sent = store.notifications.filter((campaign) => campaign.status === "SENT");
    return ok(
      { campaigns: store.notifications, segments: adminSegmentsFixture },
      {
        sentRecipients: sent.reduce((total, campaign) => total + campaign.recipients, 0),
        scheduled: store.notifications.filter((campaign) => campaign.status === "SCHEDULED").length,
        automatic: store.notifications.filter((campaign) => campaign.status === "AUTOMATIC").length,
      },
    );
  }),

  http.post("*/v1/admin/notifications", async ({ request }) => {
    await networkLatency();
    const denied = guard(request);
    if (denied) return denied;

    const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
    const fields: Record<string, string> = {};
    const name = asString(body?.["name"]);
    const channel = asString(body?.["channel"]);
    const segment = asString(body?.["segment"]);
    const message = asString(body?.["message"]);
    const scheduledAt = asString(body?.["scheduledAt"]);

    if (name.length < 3) fields["name"] = "Donnez un nom d'au moins 3 caractères.";
    if (!["WHATSAPP", "SMS", "EMAIL", "PUSH"].includes(channel))
      fields["channel"] = "Choisissez un canal.";
    if (!segment) fields["segment"] = "Choisissez un segment de clients.";
    if (message.length < 10) fields["message"] = "Le message doit faire au moins 10 caractères.";
    if (Object.keys(fields).length > 0) {
      return fail("VALIDATION_ERROR", "Vérifiez les champs de la campagne.", fields);
    }

    const campaign: AdminNotificationFixture = {
      id: `cmp-${store.notifications.length + 1}`,
      name,
      channel: channel as AdminNotificationFixture["channel"],
      segment,
      scheduledAt: scheduledAt || "—",
      recipients: 0,
      readRate: null,
      clickRate: null,
      status: scheduledAt ? "SCHEDULED" : "DRAFT",
    };
    store.notifications = [campaign, ...store.notifications];
    return ok(campaign);
  }),

  /* ---------- Chatbot IA ---------- */

  http.get("*/v1/admin/chatbot", async ({ request }) => {
    await networkLatency();
    const denied = guard(request);
    if (denied) return denied;

    return ok(
      { scenarios: store.scenarios, kpis: adminChatbotKpisFixture },
      { enabled: store.scenarios.filter((scenario) => scenario.enabled).length },
    );
  }),

  http.patch("*/v1/admin/chatbot/:id", async ({ request, params }) => {
    await networkLatency();
    const denied = guard(request);
    if (denied) return denied;

    const body = (await request.json().catch(() => null)) as { enabled?: unknown } | null;
    const scenario = store.scenarios.find((item) => item.id === params["id"]);
    if (!scenario) return fail("NOT_FOUND", "Ce scénario n'existe pas.");
    scenario.enabled = Boolean(body?.enabled);
    return ok(scenario);
  }),

  /* ---------- Utilisateurs et accès ---------- */

  http.get("*/v1/admin/users", async ({ request }) => {
    await networkLatency();
    const denied = guard(request);
    if (denied) return denied;

    const q = param(request, "q").toLowerCase();
    const role = param(request, "role");
    const list = store.users.filter((user) => {
      if (role && user.role !== role) return false;
      if (q && !`${user.name} ${user.email} ${user.site}`.toLowerCase().includes(q)) return false;
      return true;
    });

    return ok(list, {
      total: list.length,
      active: store.users.filter((user) => user.status === "ACTIVE").length,
      admins: store.users.filter((user) => user.role === "ADMIN").length,
      twoFactor: store.users.filter((user) => user.twoFactor).length,
      suspended: store.users.filter((user) => user.status === "SUSPENDED").length,
    });
  }),

  http.patch("*/v1/admin/users/:id", async ({ request, params }) => {
    await networkLatency();
    const denied = guard(request);
    if (denied) return denied;

    const body = (await request.json().catch(() => null)) as { status?: unknown } | null;
    const status = asString(body?.status);
    if (!["ACTIVE", "SUSPENDED", "INVITED"].includes(status)) {
      return fail("VALIDATION_ERROR", "Statut de compte inconnu.", { status: "Statut invalide" });
    }
    const user = store.users.find((item) => item.id === params["id"]);
    if (!user) return fail("NOT_FOUND", "Ce compte n'existe pas.");
    // Sécurité : l'administration doit toujours garder un administrateur actif.
    if (user.role === "ADMIN" && status !== "ACTIVE") {
      const otherActiveAdmins = store.users.filter(
        (item) => item.role === "ADMIN" && item.id !== user.id && item.status === "ACTIVE",
      );
      if (otherActiveAdmins.length === 0) {
        return fail("CONFLICT", "Impossible de suspendre le dernier administrateur actif.");
      }
    }
    user.status = status as (typeof adminUsersFixture)[number]["status"];
    return ok(user);
  }),

  /* ---------- Paramètres, droits et intégrations ---------- */

  http.get("*/v1/admin/settings", async ({ request }) => {
    await networkLatency();
    const denied = guard(request);
    if (denied) return denied;

    return ok({
      settings: store.settings,
      integrations: adminIntegrationsFixture,
      permissions: adminPermissionsFixture,
    });
  }),

  http.patch("*/v1/admin/settings", async ({ request }) => {
    await networkLatency();
    const denied = guard(request);
    if (denied) return denied;

    const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
    const fields: Record<string, string> = {};
    const vatRate = Number(body?.["vatRate"]);
    const freeShippingThresholdXof = Number(body?.["freeShippingThresholdXof"]);
    const withdrawalDays = Number(body?.["withdrawalDays"]);

    if (!Number.isFinite(vatRate) || vatRate < 0 || vatRate > 40)
      fields["vatRate"] = "TVA entre 0 et 40 %.";
    if (!Number.isFinite(freeShippingThresholdXof) || freeShippingThresholdXof < 0) {
      fields["freeShippingThresholdXof"] = "Montant positif attendu.";
    }
    if (!Number.isFinite(withdrawalDays) || withdrawalDays < 7) {
      fields["withdrawalDays"] = "La loi sénégalaise impose 7 jours minimum.";
    }
    if (Object.keys(fields).length > 0) {
      return fail("VALIDATION_ERROR", "Vérifiez les paramètres saisis.", fields);
    }

    store.settings = {
      ...store.settings,
      vatRate,
      freeShippingThresholdXof,
      withdrawalDays,
      displayedCurrencies:
        asString(body?.["displayedCurrencies"]) || store.settings.displayedCurrencies,
      languages: asString(body?.["languages"]) || store.settings.languages,
    };
    return ok(store.settings);
  }),

  /* ---------- Journal d'activité ---------- */

  http.get("*/v1/admin/activity", async ({ request }) => {
    await networkLatency();
    const denied = guard(request);
    if (denied) return denied;
    return ok(adminActivityLogFixture, { total: adminActivityLogFixture.length });
  }),
];
