import { http, type RequestHandler } from "msw";

import { resellerBenefits, resellerTiers } from "../fixtures/marketing";
import { fail, networkLatency, ok } from "../latency";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

/** Domaine marketing — programme revendeur et candidatures partenaires. */
export const marketingHandlers: RequestHandler[] = [
  http.get("*/v1/marketing/reseller-program", async () => {
    await networkLatency();
    return ok({ benefits: resellerBenefits, tiers: resellerTiers });
  }),

  /** Candidature revendeur — validation serveur puis accusé de réception. */
  http.post("*/v1/marketing/reseller-applications", async ({ request }) => {
    await networkLatency(600, 1200);
    const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
    const str = (key: string) => (typeof body?.[key] === "string" ? String(body[key]).trim() : "");

    const fields: Record<string, string> = {};
    if (str("companyName").length < 2) fields["companyName"] = "Indiquez la raison sociale.";
    if (str("ninea").length < 5) fields["ninea"] = "Numéro NINEA invalide.";
    if (str("tradeRegister").length < 3) fields["tradeRegister"] = "Numéro RC invalide.";
    if (str("city").length < 2) fields["city"] = "Indiquez votre ville.";
    if (str("contactName").length < 2) fields["contactName"] = "Indiquez le responsable.";
    if (str("phone").replace(/\D/g, "").length < 9) fields["phone"] = "Numéro trop court.";
    if (!EMAIL_RE.test(str("email").toLowerCase())) fields["email"] = "Format invalide";
    if (str("activity").length < 20) fields["activity"] = "Description trop courte.";

    if (Object.keys(fields).length > 0) {
      return fail("VALIDATION_ERROR", "Certains champs sont invalides.", fields);
    }

    if (str("ninea") === "0000000000") {
      return fail("CONFLICT", "Une candidature est déjà en cours pour ce NINEA.");
    }

    return ok({ status: "RECEIVED", reference: `RV-${Date.now().toString().slice(-6)}` });
  }),
];
