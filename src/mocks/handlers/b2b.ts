import { http, type RequestHandler } from "msw";

import { DEMO_ORGANIZATION, demoQuoteDetails, demoQuotes } from "../fixtures/b2b";
import { newId } from "../session-db";
import { fail, networkLatency, ok } from "../latency";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

/**
 * Domaine b2b — 12_OUT_OF_SCOPE_DOMAINS.md §3.
 * Quatre endpoints seulement. Aucune approbation d'organisation simulée :
 * `POST /v1/organizations` répond toujours `status: "PENDING"`.
 */
export const b2bHandlers: RequestHandler[] = [
  http.post("*/v1/organizations", async ({ request }) => {
    await networkLatency(600, 1200);
    const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
    const str = (key: string) => (typeof body?.[key] === "string" ? String(body[key]).trim() : "");

    const fields: Record<string, string> = {};
    if (str("name").length < 2) fields["name"] = "Indiquez la raison sociale.";
    if (str("organizationType").length < 2) fields["organizationType"] = "Forme juridique requise.";
    if (str("ninea").length < 5) fields["ninea"] = "Numéro NINEA invalide.";
    if (str("tradeRegister").length < 3) fields["tradeRegister"] = "Numéro RC invalide.";
    if (!EMAIL_RE.test(str("contactEmail").toLowerCase()))
      fields["contactEmail"] = "Format invalide";
    if (str("contactPhone").replace(/\D/g, "").length < 9)
      fields["contactPhone"] = "Numéro trop court.";

    if (Object.keys(fields).length > 0) {
      return fail("VALIDATION_ERROR", "Certains champs sont invalides.", fields);
    }

    if (str("ninea") === "0000000000") {
      return fail("CONFLICT", "Une organisation existe déjà avec ce NINEA.", {
        ninea: "NINEA déjà enregistré",
      });
    }

    return ok({ id: newId("org"), name: str("name"), status: "PENDING" });
  }),

  http.post("*/v1/quote-requests", async ({ request }) => {
    await networkLatency(600, 1200);
    const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
    const str = (key: string) => (typeof body?.[key] === "string" ? String(body[key]).trim() : "");

    const fields: Record<string, string> = {};
    if (str("organizationId").length < 3) fields["organizationId"] = "Identifiant requis.";
    if (str("contactName").length < 2) fields["contactName"] = "Indiquez le contact.";
    if (str("phone").replace(/\D/g, "").length < 9) fields["phone"] = "Numéro trop court.";
    if (!EMAIL_RE.test(str("email").toLowerCase())) fields["email"] = "Format invalide";
    if (str("requestType").length < 2) fields["requestType"] = "Nature de la demande requise.";
    if (str("subject").length < 4) fields["subject"] = "Objet trop court.";
    if (str("message").length < 20) fields["message"] = "Description trop courte.";
    if (str("targetDate").length < 4) fields["targetDate"] = "Date souhaitée requise.";

    if (Object.keys(fields).length > 0) {
      return fail("VALIDATION_ERROR", "Certains champs sont invalides.", fields);
    }

    return ok({ id: newId("qr"), status: "OPEN" });
  }),

  http.get("*/v1/organizations/:id/quotes", async ({ params }) => {
    await networkLatency();
    // Seule l'organisation de démonstration porte des devis : pour toute autre,
    // la liste est vide (état « aucun devis »).
    const id = String(params["id"]);
    return ok(id === DEMO_ORGANIZATION.id ? demoQuotes : []);
  }),

  http.get("*/v1/quotes/:id", async ({ params }) => {
    await networkLatency();
    const quote = demoQuoteDetails.find((q) => q.id === String(params["id"]));
    if (!quote) return fail("NOT_FOUND", "Devis introuvable.");
    return ok(quote);
  }),
];
