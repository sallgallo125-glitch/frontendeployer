import { http, type RequestHandler } from "msw";

import { currentUser, db, newId } from "../session-db";
import {
  adminBannersFixture,
  adminCustomersFixture,
  adminResellerApplicationsFixture,
  type AdminBannerFixture,
  type AdminResellerApplicationFixture,
} from "../fixtures/admin";
import { blogArticles } from "../fixtures/blog";
import { faqs } from "../fixtures/content";
import { loyaltyCatalogue, loyaltyRules, loyaltyTiers } from "../fixtures/loyalty";
import { giftCardLiability, giftCards } from "../giftcard-store";
import { fail, networkLatency, ok } from "../latency";

/**
 * Domaine admin — périmètre Dev B (clients, contenu, fidélité, cartes cadeaux,
 * marketing, candidatures revendeur).
 *
 * Endpoints dérivés de `12_OUT_OF_SCOPE_DOMAINS.md` §7 : « même pattern CRUD
 * que les domaines publics, préfixés /api/v1/admin/… ». Aucun endpoint des
 * domaines Dev A (catalogue, commandes, SAV) n'est implémenté ici.
 *
 * Sécurité : session simulée uniquement (§7 note) — un seul rôle `ADMIN`,
 * aucun RBAC granulaire.
 */

/** État mutable de l'admin (rien n'est persisté : tout repart au rechargement). */
const store = {
  banners: adminBannersFixture.map((banner) => ({ ...banner })),
  resellerApplications: adminResellerApplicationsFixture.map((application) => ({ ...application })),
};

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
const asNumber = (value: unknown) => {
  const parsed = typeof value === "number" ? value : Number(value);
  return Number.isFinite(parsed) ? parsed : NaN;
};

export const adminHandlers: RequestHandler[] = [
  /* ---------- Dashboard ---------- */

  http.get("*/v1/admin/dashboard", async ({ request }) => {
    await networkLatency();
    const denied = guard(request);
    if (denied) return denied;

    const customers = adminCustomersFixture;
    const revenueXof = customers.reduce((total, c) => total + c.totalSpentXof, 0);
    const ordersCount = customers.reduce((total, c) => total + c.ordersCount, 0);

    return ok({
      kpis: {
        revenueXof,
        ordersCount,
        customersCount: customers.length,
        averageBasketXof: ordersCount > 0 ? Math.round(revenueXof / ordersCount) : 0,
      },
      content: {
        articlesCount: blogArticles.length,
        faqsCount: faqs.length,
      },
      loyalty: {
        tiersCount: loyaltyTiers.length,
        rewardsCount: loyaltyCatalogue.filter((item) => item.active).length,
        referrerPoints: loyaltyRules.referrerPoints,
      },
      giftCards: {
        total: giftCards.length,
        pending: giftCards.filter((card) => card.status === "PENDING").length,
        outstandingBalanceXof: giftCardLiability(),
      },
      marketing: {
        bannersCount: store.banners.length,
        activeBannersCount: store.banners.filter((banner) => banner.active).length,
      },
      resellers: {
        total: store.resellerApplications.length,
        pending: store.resellerApplications.filter((a) => a.status === "PENDING").length,
      },
      recentCustomers: [...customers]
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
        .slice(0, 4)
        .map(({ id, firstName, lastName, city, createdAt, totalSpentXof }) => ({
          id,
          firstName,
          lastName,
          city,
          createdAt,
          totalSpentXof,
        })),
    });
  }),

  /* ---------- Clients ---------- */

  http.get("*/v1/admin/customers", async ({ request }) => {
    await networkLatency();
    const denied = guard(request);
    if (denied) return denied;

    const url = new URL(request.url);
    const q = (url.searchParams.get("q") ?? "").trim().toLowerCase();
    const status = url.searchParams.get("status");

    const data = adminCustomersFixture
      .filter((customer) => {
        const haystack =
          `${customer.firstName} ${customer.lastName} ${customer.email} ${customer.city}`.toLowerCase();
        return (!q || haystack.includes(q)) && (!status || customer.status === status);
      })
      .sort((a, b) => b.totalSpentXof - a.totalSpentXof);

    return ok(data, { total: data.length });
  }),

  http.get("*/v1/admin/customers/:id", async ({ request, params }) => {
    await networkLatency();
    const denied = guard(request);
    if (denied) return denied;

    const customer = adminCustomersFixture.find((item) => item.id === String(params["id"]));
    if (!customer) return fail("NOT_FOUND", "Ce client est introuvable.");
    return ok(customer);
  }),

  /* ---------- Contenu : blog ---------- */

  http.get("*/v1/admin/content/blog", async ({ request }) => {
    await networkLatency();
    const denied = guard(request);
    if (denied) return denied;

    const data = [...blogArticles]
      .sort((a, b) => b.publishedAt.localeCompare(a.publishedAt))

      .map(({ bodyHtml, ...card }) => card);
    return ok(data, { total: data.length });
  }),

  http.post("*/v1/admin/content/blog", async ({ request }) => {
    await networkLatency(500, 1000);
    const denied = guard(request);
    if (denied) return denied;

    const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
    const fields: Record<string, string> = {};
    if (asString(body?.["title"]).length < 5) fields["title"] = "Titre trop court.";
    if (asString(body?.["excerpt"]).length < 20) fields["excerpt"] = "Résumé trop court.";
    if (asString(body?.["category"]).length < 2) fields["category"] = "Catégorie requise.";
    if (Object.keys(fields).length > 0) {
      return fail("VALIDATION_ERROR", "Certains champs sont invalides.", fields);
    }

    const title = asString(body?.["title"]);
    const slug =
      asString(body?.["slug"]) ||
      title
        .toLowerCase()
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/(^-|-$)/g, "");

    if (blogArticles.some((article) => article.slug === slug)) {
      return fail("CONFLICT", "Un article utilise déjà ce lien.", { slug: "Lien déjà utilisé" });
    }

    const article = {
      id: newId("art"),
      slug,
      title,
      excerpt: asString(body?.["excerpt"]),
      coverUrl:
        asString(body?.["coverUrl"]) ||
        "https://images.unsplash.com/photo-1518770660439-4636190af475?w=800&q=70",
      publishedAt: new Date().toISOString().slice(0, 10),
      category: asString(body?.["category"]),
      readingMinutes: Number.isFinite(asNumber(body?.["readingMinutes"]))
        ? Math.max(1, Math.round(asNumber(body?.["readingMinutes"])))
        : 5,
      bodyHtml: `<p>${asString(body?.["excerpt"])}</p>`,
    };
    blogArticles.unshift(article);

    const { bodyHtml, ...card } = article;
    return ok(card);
  }),

  http.patch("*/v1/admin/content/blog/:id", async ({ request, params }) => {
    await networkLatency(400, 900);
    const denied = guard(request);
    if (denied) return denied;

    const article = blogArticles.find((item) => item.id === String(params["id"]));
    if (!article) return fail("NOT_FOUND", "Cet article est introuvable.");

    const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
    const title = asString(body?.["title"]);
    const excerpt = asString(body?.["excerpt"]);
    const category = asString(body?.["category"]);

    const fields: Record<string, string> = {};
    if (body?.["title"] !== undefined && title.length < 5) fields["title"] = "Titre trop court.";
    if (body?.["excerpt"] !== undefined && excerpt.length < 20)
      fields["excerpt"] = "Résumé trop court.";
    if (Object.keys(fields).length > 0) {
      return fail("VALIDATION_ERROR", "Certains champs sont invalides.", fields);
    }

    if (title) article.title = title;
    if (excerpt) article.excerpt = excerpt;
    if (category) article.category = category;

    const { bodyHtml, ...card } = article;
    return ok(card);
  }),

  /* ---------- Contenu : FAQ ---------- */

  http.get("*/v1/admin/content/faqs", async ({ request }) => {
    await networkLatency();
    const denied = guard(request);
    if (denied) return denied;
    return ok(faqs, { total: faqs.length });
  }),

  http.post("*/v1/admin/content/faqs", async ({ request }) => {
    await networkLatency(500, 1000);
    const denied = guard(request);
    if (denied) return denied;

    const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
    const fields: Record<string, string> = {};
    if (asString(body?.["category"]).length < 2) fields["category"] = "Catégorie requise.";
    if (asString(body?.["question"]).length < 10) fields["question"] = "Question trop courte.";
    if (asString(body?.["answer"]).length < 20) fields["answer"] = "Réponse trop courte.";
    if (Object.keys(fields).length > 0) {
      return fail("VALIDATION_ERROR", "Certains champs sont invalides.", fields);
    }

    const faq = {
      id: newId("faq"),
      category: asString(body?.["category"]),
      question: asString(body?.["question"]),
      answer: asString(body?.["answer"]),
    };
    faqs.push(faq);
    return ok(faq);
  }),

  http.patch("*/v1/admin/content/faqs/:id", async ({ request, params }) => {
    await networkLatency(400, 900);
    const denied = guard(request);
    if (denied) return denied;

    const faq = faqs.find((item) => item.id === String(params["id"]));
    if (!faq) return fail("NOT_FOUND", "Cette question est introuvable.");

    const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
    const question = asString(body?.["question"]);
    const answer = asString(body?.["answer"]);
    const category = asString(body?.["category"]);

    const fields: Record<string, string> = {};
    if (body?.["question"] !== undefined && question.length < 10)
      fields["question"] = "Question trop courte.";
    if (body?.["answer"] !== undefined && answer.length < 20)
      fields["answer"] = "Réponse trop courte.";
    if (Object.keys(fields).length > 0) {
      return fail("VALIDATION_ERROR", "Certains champs sont invalides.", fields);
    }

    if (question) faq.question = question;
    if (answer) faq.answer = answer;
    if (category) faq.category = category;
    return ok(faq);
  }),

  /* ---------- Marketing : bannières ---------- */

  http.get("*/v1/admin/marketing/banners", async ({ request }) => {
    await networkLatency();
    const denied = guard(request);
    if (denied) return denied;
    return ok(store.banners, { total: store.banners.length });
  }),

  http.post("*/v1/admin/marketing/banners", async ({ request }) => {
    await networkLatency(500, 1000);
    const denied = guard(request);
    if (denied) return denied;

    const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
    const fields: Record<string, string> = {};
    if (asString(body?.["title"]).length < 5) fields["title"] = "Titre trop court.";
    if (!/^https?:\/\//.test(asString(body?.["imageUrl"])))
      fields["imageUrl"] = "URL d'image invalide.";
    if (!asString(body?.["linkUrl"]).startsWith("/")) fields["linkUrl"] = "Lien interne attendu.";
    if (Object.keys(fields).length > 0) {
      return fail("VALIDATION_ERROR", "Certains champs sont invalides.", fields);
    }

    const position = asString(body?.["position"]) as AdminBannerFixture["position"];
    const banner: AdminBannerFixture = {
      id: newId("ban"),
      title: asString(body?.["title"]),
      imageUrl: asString(body?.["imageUrl"]),
      linkUrl: asString(body?.["linkUrl"]),
      position: (["HOME_HERO", "HOME_STRIP", "CATEGORY"] as const).includes(position)
        ? position
        : "HOME_STRIP",
      active: body?.["active"] !== false,
      startsAt: asString(body?.["startsAt"]) || new Date().toISOString().slice(0, 10),
      endsAt: asString(body?.["endsAt"]) || "",
    };
    store.banners.unshift(banner);
    return ok(banner);
  }),

  http.patch("*/v1/admin/marketing/banners/:id", async ({ request, params }) => {
    await networkLatency(300, 800);
    const denied = guard(request);
    if (denied) return denied;

    const banner = store.banners.find((item) => item.id === String(params["id"]));
    if (!banner) return fail("NOT_FOUND", "Cette bannière est introuvable.");

    const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
    if (typeof body?.["active"] === "boolean") banner.active = body["active"];
    if (asString(body?.["title"])) banner.title = asString(body?.["title"]);
    if (asString(body?.["linkUrl"]).startsWith("/")) banner.linkUrl = asString(body?.["linkUrl"]);
    return ok(banner);
  }),

  /* ---------- Revendeurs : candidatures ---------- */

  http.get("*/v1/admin/marketing/reseller-applications", async ({ request }) => {
    await networkLatency();
    const denied = guard(request);
    if (denied) return denied;

    const status = new URL(request.url).searchParams.get("status");
    const data = store.resellerApplications
      .filter((application) => !status || application.status === status)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    return ok(data, { total: data.length });
  }),

  http.patch("*/v1/admin/marketing/reseller-applications/:id", async ({ request, params }) => {
    await networkLatency(400, 900);
    const denied = guard(request);
    if (denied) return denied;

    const application = store.resellerApplications.find((item) => item.id === String(params["id"]));
    if (!application) return fail("NOT_FOUND", "Cette candidature est introuvable.");

    const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
    const status = asString(body?.["status"]) as AdminResellerApplicationFixture["status"];
    if (!(["PENDING", "APPROVED", "REJECTED"] as const).includes(status)) {
      return fail("VALIDATION_ERROR", "Statut de candidature invalide.", {
        status: "Statut inconnu.",
      });
    }
    application.status = status;
    return ok(application);
  }),

  /* ---------- Session admin courante ---------- */

  http.get("*/v1/admin/session", async ({ request }) => {
    await networkLatency(150, 350);
    const user = currentUser(request);
    if (!user) return fail("UNAUTHORIZED", "Session administrateur requise.");
    if (user.role !== "ADMIN") return fail("FORBIDDEN", "Accès réservé aux administrateurs.");
    return ok({
      id: user.id,
      firstName: user.firstName,
      lastName: user.lastName,
      email: user.email,
      role: "ADMIN",
    });
  }),
];

/** Exposé pour les tests manuels : nombre de comptes admin disponibles. */
export const adminAccountsCount = () => db.users.filter((user) => user.role === "ADMIN").length;
