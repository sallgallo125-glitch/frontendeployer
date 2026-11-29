import { http, type RequestHandler } from "msw";

import {
  digitsOnly as digits,
  giftCards as cards,
  matchCardIdentity,
  nextGiftCardCode,
  normalizeName as normName,
  registerFailedCheck,
  type GiftCardRecord,
} from "../giftcard-store";
import { fail, networkLatency, ok } from "../latency";
import { recordAudit } from "../lo-plus-admin/store";
import { loPlusConfig } from "../lo-plus-config";
import { currentUser, newId } from "../session-db";

type GiftCardRecordFixture = GiftCardRecord;

const FORMATS = ["DIGITAL", "PHYSICAL"] as const;
const CHANNELS = ["EMAIL", "WHATSAPP", "SMS", "SHOWROOM", "HOME"] as const;

function addMonths(months: number) {
  const date = new Date();
  date.setMonth(date.getMonth() + months);
  return date.toISOString().slice(0, 10);
}

const fcfa = (n: number) => `${n.toLocaleString("fr-FR")} FCFA`;
const nowIso = () => new Date().toISOString().slice(0, 16);

/** Vue « Mes cartes cadeaux » d'une carte, du point de vue du client. */
function toMyCard(card: GiftCardRecordFixture, userId: string) {
  const bought = card.buyerCustomerId === userId;
  return {
    id: card.id,
    code: card.code,
    amountXof: card.amountXof,
    balanceXof: card.remainingBalanceXof,
    format: card.format,
    deliveryChannel: card.deliveryChannel,
    status: card.status,
    role: bought ? "BOUGHT" : "RECEIVED",
    counterpartName: bought ? card.beneficiaryName : (card.buyerName ?? null),
    purchasedOn: card.createdAt,
    validUntil: card.validUntil,
    message: card.message ?? null,
    usages: [...(card.usages ?? [])].reverse(),
    canSuspend: card.status === "ACTIVE" || card.status === "PENDING",
    canReactivate: card.status === "SUSPENDED",
  };
}

function ownedCard(request: Request, id: string) {
  const user = currentUser(request);
  if (!user) return { denied: fail("UNAUTHORIZED", "Session expirée ou absente.") } as const;
  const card = cards.find(
    (c) => c.id === id && (c.buyerCustomerId === user.id || c.beneficiaryCustomerId === user.id),
  );
  // Une carte d'un autre client répond comme une carte inexistante.
  if (!card) return { denied: fail("NOT_FOUND", "Cette carte cadeau est introuvable.") } as const;
  return { user, card } as const;
}

/**
 * Domaine giftcard — extension du contrat (docs/contrats/lo-plus.md), règles
 * du cahier LO+ §5.10. Le solde exposé (`giftCardAppliedXof`) est le montant
 * mobilisable au paiement, ce qui garde le checkout de Dev A inchangé.
 */
export const giftCardHandlers: RequestHandler[] = [
  /**
   * Règles publiques de la carte cadeau : bornes, validité, frais de remise et
   * niveau de contrôle du porteur. Elles viennent de la configuration LO+, que
   * le back-office peut modifier : la page ne doit rien écrire en dur.
   */
  http.get("*/v1/gift-cards/config", async () => {
    await networkLatency();
    return ok({
      minXof: loPlusConfig.cadeauMin,
      maxXof: loPlusConfig.cadeauMax,
      stepXof: loPlusConfig.cadeauPas,
      messageMaxLength: loPlusConfig.cadeauMsgMax,
      validityMonths: loPlusConfig.cadeauValiditeMois,
      homeDeliveryFeeXof: loPlusConfig.fraisLivraisonCadeau,
      security: {
        enabled: loPlusConfig.cadeauSecurite,
        otpThresholdXof: loPlusConfig.cadeauOtpSeuil,
        otpValidityMinutes: loPlusConfig.cadeauOtpMin,
        maxAttempts: loPlusConfig.cadeauEssaisMax,
      },
    });
  }),

  http.post("*/v1/gift-cards", async ({ request }) => {
    await networkLatency(600, 1200);
    const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
    const str = (key: string) => (typeof body?.[key] === "string" ? String(body[key]).trim() : "");
    const rawAmount = body?.["amountXof"];
    const amountXof = typeof rawAmount === "number" ? rawAmount : Number(rawAmount);
    const format = str("format");
    const channel = str("deliveryChannel");

    const fields: Record<string, string> = {};
    if (!Number.isFinite(amountXof) || !Number.isInteger(amountXof)) {
      fields["amountXof"] = "Indiquez un montant.";
    } else if (amountXof < loPlusConfig.cadeauMin) {
      fields["amountXof"] = `Montant minimum : ${fcfa(loPlusConfig.cadeauMin)}.`;
    } else if (amountXof > loPlusConfig.cadeauMax) {
      fields["amountXof"] = `Montant maximum : ${fcfa(loPlusConfig.cadeauMax)}.`;
    } else if (amountXof % loPlusConfig.cadeauPas !== 0) {
      fields["amountXof"] = `Le montant doit être un multiple de ${fcfa(loPlusConfig.cadeauPas)}.`;
    }
    if (!FORMATS.includes(format as (typeof FORMATS)[number]))
      fields["format"] = "Format invalide.";
    if (!CHANNELS.includes(channel as (typeof CHANNELS)[number]))
      fields["deliveryChannel"] = "Canal d'envoi invalide.";
    else if (channel === "HOME" && format !== "PHYSICAL")
      fields["deliveryChannel"] = "Seule une carte physique peut être livrée à domicile.";
    if (str("beneficiaryName").length < 2)
      fields["beneficiaryName"] = "Indiquez le nom du bénéficiaire.";
    // Sécurité (cadeauSecurite) : pas de « client de passage ».
    if (loPlusConfig.cadeauSecurite && str("buyerName").length < 2)
      fields["buyerName"] = "Indiquez votre prénom et nom.";
    if (loPlusConfig.cadeauSecurite && digits(str("buyerPhone")).length < 9)
      fields["buyerPhone"] = "Numéro trop court (9 chiffres).";
    if (!/^\d{4}-\d{2}-\d{2}$/.test(str("sendDate"))) fields["sendDate"] = "Date invalide.";
    if (str("message").length > loPlusConfig.cadeauMsgMax)
      fields["message"] = `Message trop long (${loPlusConfig.cadeauMsgMax} caractères).`;

    if (Object.keys(fields).length > 0) {
      return fail("VALIDATION_ERROR", "Certains champs sont invalides.", fields);
    }

    const user = currentUser(request);
    const card: GiftCardRecordFixture = {
      id: newId("gc"),
      code: nextGiftCardCode(),
      amountXof,
      remainingBalanceXof: amountXof,
      beneficiaryName: str("beneficiaryName"),
      format: format as GiftCardRecordFixture["format"],
      deliveryChannel: channel,
      // Une carte fraîchement commandée reste PENDING : son activation dépend
      // du paiement, qui appartient au domaine de Dev A.
      status: "PENDING",
      createdAt: new Date().toISOString().slice(0, 10),
      validUntil: addMonths(loPlusConfig.cadeauValiditeMois),
      pv: "WEB",
      buyerName: str("buyerName"),
      buyerPhone: str("buyerPhone"),
      usages: [],
      ...(user ? { buyerCustomerId: user.id } : {}),
      ...(str("message") ? { message: str("message") } : {}),
    };
    cards.unshift(card);

    const deliveryFeeXof = channel === "HOME" ? loPlusConfig.fraisLivraisonCadeau : 0;
    return ok({
      id: card.id,
      code: card.code,
      amountXof: card.amountXof,
      beneficiaryName: card.beneficiaryName,
      format: card.format,
      deliveryChannel: card.deliveryChannel,
      status: card.status,
      validUntil: card.validUntil,
      deliveryFeeXof,
      totalXof: card.amountXof + deliveryFeeXof,
    });
  }),

  http.get("*/v1/gift-cards/mine", async ({ request }) => {
    await networkLatency();
    const user = currentUser(request);
    if (!user) return fail("UNAUTHORIZED", "Session expirée ou absente.");
    const mine = cards
      .filter((c) => c.buyerCustomerId === user.id || c.beneficiaryCustomerId === user.id)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .map((c) => toMyCard(c, user.id));
    return ok(mine);
  }),

  /** Suspension à la demande du client : réversible (cahier §5.10.3). */
  http.post("*/v1/gift-cards/mine/:id/suspension", async ({ request, params }) => {
    await networkLatency(400, 800);
    const owned = ownedCard(request, String(params["id"]));
    if ("denied" in owned) return owned.denied;
    const { card, user } = owned;
    if (card.status !== "ACTIVE" && card.status !== "PENDING") {
      return fail(
        "CONFLICT",
        "Seule une carte active ou en attente d'activation peut être suspendue.",
      );
    }
    card.suspendedFrom = card.status;
    card.status = "SUSPENDED";
    card.failedChecks = 0;
    card.suspension = {
      motif: "Suspendue par le client depuis son espace",
      by: "CLIENT",
      at: nowIso(),
    };
    recordAudit(
      "cadeau",
      card.id,
      `Carte cadeau ${card.code} suspendue par son titulaire depuis l'espace client`,
      "warn",
      "Client (site web)",
    );
    return ok(toMyCard(card, user.id));
  }),

  /**
   * Réactivation après contrôle d'identité : nom et 4 derniers chiffres du
   * téléphone de l'acheteur ou du bénéficiaire. Gel après 3 échecs.
   */
  http.post("*/v1/gift-cards/mine/:id/reactivation", async ({ request, params }) => {
    await networkLatency(500, 1000);
    const owned = ownedCard(request, String(params["id"]));
    if ("denied" in owned) return owned.denied;
    const { card, user } = owned;
    if (card.status !== "SUSPENDED") {
      return fail("CONFLICT", "Cette carte n'est pas suspendue.");
    }

    const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
    const fullName = typeof body?.["fullName"] === "string" ? body["fullName"] : "";
    const phoneLast4 = typeof body?.["phoneLast4"] === "string" ? body["phoneLast4"].trim() : "";
    if (normName(fullName).length < 2 || !/^\d{4}$/.test(phoneLast4)) {
      return fail("VALIDATION_ERROR", "Certains champs sont invalides.", {
        ...(normName(fullName).length < 2 ? { fullName: "Indiquez le nom complet." } : {}),
        ...(!/^\d{4}$/.test(phoneLast4)
          ? { phoneLast4: "Saisissez les 4 derniers chiffres." }
          : {}),
      });
    }

    if (!matchCardIdentity(card, fullName, phoneLast4)) {
      const check = registerFailedCheck(card, loPlusConfig.cadeauEssaisMax, nowIso());
      recordAudit(
        "securite",
        card.id,
        `Réactivation refusée sur la carte cadeau ${card.code} depuis l'espace client : identité non reconnue${check.frozen ? " — carte gelée" : ""}`,
        check.frozen ? "critical" : "warn",
        "Client (site web)",
      );
      if (check.frozen) {
        return fail(
          "FORBIDDEN",
          "Contrôle échoué trop de fois : la carte est gelée. Le service client vous contactera ; vous pouvez aussi vous présenter en boutique.",
        );
      }
      return fail(
        "VALIDATION_ERROR",
        `Identité non reconnue : le nom et les 4 derniers chiffres doivent être ceux de l'acheteur ou du bénéficiaire (${check.left} essai${check.left > 1 ? "s" : ""} restant${check.left > 1 ? "s" : ""}).`,
      );
    }

    card.status = card.suspendedFrom ?? "ACTIVE";
    delete card.suspendedFrom;
    delete card.suspension;
    card.failedChecks = 0;
    recordAudit(
      "cadeau",
      card.id,
      `Carte cadeau ${card.code} réactivée par son titulaire après vérification d'identité`,
      "info",
      "Client (site web)",
    );
    return ok(toMyCard(card, user.id));
  }),

  http.get("*/v1/gift-cards/:code/balance", async ({ params }) => {
    await networkLatency(400, 900);
    const code = String(params["code"]).trim().toUpperCase();
    const card = cards.find((c) => c.code.toUpperCase() === code);
    if (!card) return fail("NOT_FOUND", "Aucune carte cadeau ne correspond à ce code.");

    // Seule une carte ACTIVE est mobilisable au paiement.
    const applicable = card.status === "ACTIVE" ? card.remainingBalanceXof : 0;

    return ok({
      giftCardCode: card.code,
      giftCardStatus: card.status,
      giftCardAppliedXof: applicable,
      amountXof: card.amountXof,
      balanceXof: card.remainingBalanceXof,
      validUntil: card.validUntil,
    });
  }),
];
