import { http, type RequestHandler } from "msw";

import { blogArticles, blogCategories } from "../fixtures/blog";
import { faqs, legalDocuments } from "../fixtures/content";
import { fail, networkLatency, ok } from "../latency";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

/**
 * Domaine content — FAQ, documents légaux, blog, newsletter et contact.
 * La logique (tri, filtre, 404, validation serveur) vit ici, jamais dans les composants.
 */
export const contentHandlers: RequestHandler[] = [
  http.get("*/v1/content/faqs", async ({ request }) => {
    await networkLatency();
    const category = new URL(request.url).searchParams.get("category");
    const data = category ? faqs.filter((faq) => faq.category === category) : faqs;
    return ok(data, { total: data.length });
  }),

  http.get("*/v1/content/legal/:slug", async ({ params }) => {
    await networkLatency();
    const slug = String(params["slug"]);
    const doc = legalDocuments.find((item) => item.slug === slug);
    if (!doc) {
      return fail("NOT_FOUND", "Ce document légal est introuvable.");
    }
    return ok(doc);
  }),

  /** Liste des articles : tri par date décroissante, filtre optionnel par catégorie. */
  http.get("*/v1/content/blog", async ({ request }) => {
    await networkLatency(500, 1100);
    const category = new URL(request.url).searchParams.get("category");
    const data = blogArticles
      .filter((article) => !category || article.category === category)
      .sort((a, b) => b.publishedAt.localeCompare(a.publishedAt))

      .map(({ bodyHtml, ...card }) => card);

    return ok(data, { total: data.length, categories: blogCategories });
  }),

  /** Article complet (corps HTML inclus). */
  http.get("*/v1/content/blog/:slug", async ({ params }) => {
    await networkLatency(400, 900);
    const slug = String(params["slug"]);
    const article = blogArticles.find((item) => item.slug === slug);
    if (!article) {
      return fail("NOT_FOUND", "Cet article est introuvable ou n'est plus publié.");
    }
    return ok(article);
  }),

  /** Inscription newsletter — validation serveur + conflit si déjà inscrit. */
  http.post("*/v1/newsletter", async ({ request }) => {
    await networkLatency(600, 1200);
    const body = (await request.json().catch(() => null)) as { email?: unknown } | null;
    const email = typeof body?.email === "string" ? body.email.trim().toLowerCase() : "";

    if (!EMAIL_RE.test(email)) {
      return fail("VALIDATION_ERROR", "L'adresse e-mail est invalide.", {
        email: "Format invalide",
      });
    }
    if (email === "deja@lomultimedia.com") {
      return fail("CONFLICT", "Cette adresse est déjà inscrite à la newsletter.");
    }

    return ok({ status: "RECEIVED" });
  }),

  /** Message de contact — validation serveur des champs obligatoires. */
  http.post("*/v1/contact", async ({ request }) => {
    await networkLatency(600, 1200);
    const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
    const str = (key: string) => (typeof body?.[key] === "string" ? String(body[key]).trim() : "");

    const fields: Record<string, string> = {};
    if (str("name").length < 2) fields["name"] = "Indiquez votre nom complet.";
    if (!EMAIL_RE.test(str("email").toLowerCase())) fields["email"] = "Format invalide";
    if (str("phone") && str("phone").replace(/\D/g, "").length < 9) {
      fields["phone"] = "Numéro trop court.";
    }
    if (str("message").length < 10) fields["message"] = "Message trop court.";

    if (Object.keys(fields).length > 0) {
      return fail("VALIDATION_ERROR", "Certains champs sont invalides.", fields);
    }

    return ok({ status: "RECEIVED" });
  }),
];
