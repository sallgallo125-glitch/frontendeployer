import { http, type RequestHandler } from "msw";

import {
  activeCatalogue,
  loyaltyEvents,
  loyaltyRules,
  loyaltySteps,
  loyaltyTiers,
} from "../fixtures/loyalty";
import { loPlusConfig } from "../lo-plus-config";
import { fail, networkLatency, ok } from "../latency";
import { cardNumberFromBody, simulateYear } from "../loyalty-engine";
import {
  challengesPayload,
  convertPoints,
  exchangePayload,
  historyPayload,
  issueQrToken,
  memberFor,
  memberPayload,
  referralsPayload,
  shareCode,
} from "../loyalty-members";
import { currentUser } from "../session-db";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

/** Membre LO+ de la session, ou réponse 401 si la requête n'est pas authentifiée. */
function sessionMember(request: Request) {
  const user = currentUser(request);
  if (!user) return { denied: fail("UNAUTHORIZED", "Session expirée ou absente.") } as const;
  return { user, state: memberFor(user) } as const;
}

/**
 * Domaine loyalty — programme LO+ (cahier des charges LMIH v1.0).
 *
 * `GET /v1/loyalty/program` suit 02_API_CONTRACTS.md §9 : `userAccount` reste
 * `null` sur cette route publique. L'espace membre passe par les routes
 * `/v1/loyalty/me/*`, extension documentée dans docs/contrats/lo-plus.md.
 */
export const loyaltyHandlers: RequestHandler[] = [
  http.get("*/v1/loyalty/program", async () => {
    await networkLatency();
    return ok({
      tiers: loyaltyTiers,
      steps: loyaltySteps,
      rewards: activeCatalogue(),
      rules: loyaltyRules,
      // Multiplicateurs d'événement (§5.3) et bornes du paiement en points
      // (§5.4) : la page publique les affiche sans jamais les recalculer.
      events: loyaltyEvents.map((event) => ({ ...event })),
      pointsPayment: {
        minPoints: loPlusConfig.ptsPaiementMin,
        maxPercent: loPlusConfig.ptsPaiementMaxPct,
        pointValueXof: loPlusConfig.valeurPoint,
        combineRule: loPlusConfig.cumulEvenements,
      },
      userAccount: null,
    });
  }),

  /** Simulation annuelle : cascade de calcul du cahier (§5.3), tout le calcul reste ici. */
  http.post("*/v1/loyalty/simulations", async ({ request }) => {
    await networkLatency(400, 900);
    const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
    const num = (key: string) => {
      const raw = body?.[key];
      const value = typeof raw === "number" ? raw : Number(raw);
      return Number.isFinite(value) ? value : NaN;
    };

    const annualBudget = num("annualBudget");
    const referrals = num("referrals");

    const fields: Record<string, string> = {};
    if (!Number.isFinite(annualBudget) || annualBudget < 0)
      fields["annualBudget"] = "Budget invalide.";
    if (!Number.isFinite(referrals) || referrals < 0)
      fields["referrals"] = "Nombre de filleuls invalide.";
    if (Object.keys(fields).length > 0) {
      return fail("VALIDATION_ERROR", "Certains champs sont invalides.", fields);
    }

    const { points, tier } = simulateYear(annualBudget, referrals, loyaltyTiers, loyaltyRules);

    return ok({
      points,
      tierCode: tier.code,
      tierName: tier.name,
      multiplier: tier.multiplier,
      pointsValueXof: points * loyaltyRules.pointValueXof,
      birthdayVoucherXof: tier.birthdayVoucherXof,
      shipping: tier.shipping,
      note: "Estimation sur 12 achats mensuels égaux, hors événements multiplicateurs (anniversaire, Journée LO+) et hors exclusions (cartes cadeaux, livraison, petits accessoires).",
    });
  }),

  /** Adhésion gratuite : carte de 12 chiffres avec clé de Luhn, palier Bleu. */
  http.post("*/v1/loyalty/memberships", async ({ request }) => {
    await networkLatency(600, 1200);
    const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
    const str = (key: string) => (typeof body?.[key] === "string" ? String(body[key]).trim() : "");

    const fields: Record<string, string> = {};
    if (str("fullName").length < 2) fields["fullName"] = "Indiquez votre prénom et nom.";
    if (str("phone").replace(/\D/g, "").length < 9) fields["phone"] = "Numéro trop court.";
    if (!EMAIL_RE.test(str("email").toLowerCase())) fields["email"] = "Adresse e-mail invalide.";
    if (str("city").length < 2) fields["city"] = "Indiquez votre ville.";
    if (body?.["acceptTerms"] !== true)
      fields["acceptTerms"] = "Vous devez accepter le règlement du programme.";

    if (Object.keys(fields).length > 0) {
      return fail("VALIDATION_ERROR", "Certains champs sont invalides.", fields);
    }

    // Une seule carte par client : refus d'un doublon de téléphone ou d'e-mail (§ création client).
    if (str("email").toLowerCase() === "membre@lo.sn") {
      return fail("CONFLICT", "Une carte LO+ existe déjà pour cette adresse e-mail.");
    }

    const body11 = `4052${Date.now().toString().slice(-7)}`;
    return ok({
      status: "RECEIVED",
      cardNumber: cardNumberFromBody(body11),
      tierCode: "BLEU",
    });
  }),

  /* ---------- Espace membre ---------- */

  http.get("*/v1/loyalty/me", async ({ request }) => {
    await networkLatency();
    const session = sessionMember(request);
    if ("denied" in session) return session.denied;
    return ok(memberPayload(session.state, session.user));
  }),

  http.get("*/v1/loyalty/me/movements", async ({ request }) => {
    await networkLatency();
    const session = sessionMember(request);
    if ("denied" in session) return session.denied;
    return ok(historyPayload(session.state));
  }),

  http.post("*/v1/loyalty/me/qr", async ({ request }) => {
    await networkLatency(250, 600);
    const session = sessionMember(request);
    if ("denied" in session) return session.denied;
    if (session.state.cardStatus !== "ACTIVE") {
      return fail("FORBIDDEN", "Carte bloquée : rendez-vous dans un point de vente LO Multimédia.");
    }
    return ok(issueQrToken(session.state));
  }),

  http.get("*/v1/loyalty/me/exchange", async ({ request }) => {
    await networkLatency();
    const session = sessionMember(request);
    if ("denied" in session) return session.denied;
    return ok(exchangePayload(session.state));
  }),

  http.post("*/v1/loyalty/me/conversions", async ({ request }) => {
    await networkLatency(500, 1000);
    const session = sessionMember(request);
    if ("denied" in session) return session.denied;

    const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
    const rewardId = typeof body?.["rewardId"] === "string" ? body["rewardId"] : "";
    const rawPoints = body?.["points"];
    const points = rawPoints === undefined ? undefined : Number(rawPoints);

    const result = convertPoints(session.state, rewardId, points);
    if (!result.ok) {
      return result.code === "VALIDATION_ERROR"
        ? fail(result.code, result.message, { points: result.message })
        : fail(result.code, result.message);
    }
    return ok(result.voucher);
  }),

  http.get("*/v1/loyalty/me/referrals", async ({ request }) => {
    await networkLatency();
    const session = sessionMember(request);
    if ("denied" in session) return session.denied;
    return ok(referralsPayload(session.state));
  }),

  http.post("*/v1/loyalty/me/shares", async ({ request }) => {
    await networkLatency(300, 700);
    const session = sessionMember(request);
    if ("denied" in session) return session.denied;

    const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
    const result = shareCode(session.state, String(body?.["network"] ?? ""));
    if (!result.ok) return fail("CONFLICT", result.message);
    return ok(referralsPayload(session.state));
  }),

  http.get("*/v1/loyalty/me/challenges", async ({ request }) => {
    await networkLatency();
    const session = sessionMember(request);
    if ("denied" in session) return session.denied;
    return ok(challengesPayload(session.state));
  }),
];
