/**
 * Paiement d'une commande en points LO+ et par carte cadeau (cahier LO+ §5.4
 * et §5.10.2). Tout le calcul vit ici, côté serveur mocké : le checkout
 * n'affiche que les montants renvoyés par `POST /v1/checkout/validate`.
 *
 * Ordre d'imputation : montant de la commande (après promo, livraison
 * comprise) → points → carte cadeau → reste payé par le mode choisi.
 */

import type {
  CheckoutGiftCardInput,
  CheckoutGiftCardQuote,
  CheckoutLoyaltyQuote,
} from "@/types/checkout";

import {
  digitsOnly,
  giftCards,
  matchCardIdentity,
  normalizeName,
  registerFailedCheck,
  type GiftCardRecord,
} from "./giftcard-store";
import { recordAudit } from "./lo-plus-admin/store";
import { loPlusConfig } from "./lo-plus-config";
import { addDays, balance, cascadePoints } from "./loyalty-engine";
import {
  addPendingCredit,
  currentTier,
  payWithPoints,
  today,
  type MemberState,
} from "./loyalty-members";

const fcfa = (n: number) => `${n.toLocaleString("fr-FR")} FCFA`;
const pts = (n: number) => `${n.toLocaleString("fr-FR")} point${n > 1 ? "s" : ""}`;
const nowMinute = () => new Date().toISOString().slice(0, 16);

/* ---------- Points LO+ ---------- */

export type PointsOutcome =
  { ok: true; quote: CheckoutLoyaltyQuote } | { ok: false; message: string };

/** Points rapportés par la part de la commande qui n'est pas payée en points. */
function pointsToEarn(state: MemberState, eligibleXof: number) {
  return cascadePoints({
    eligibleXof,
    carryXof: state.carryXof,
    trancheXof: loPlusConfig.tranche,
    tierMultiplier: currentTier(state).multiplier,
    eventMultiplier: 1,
  });
}

/**
 * Bornes du paiement en points : minimum `ptsPaiementMin`, maximum
 * `ptsPaiementMaxPct` % du montant et jamais plus que le solde.
 * `requested` absent ou 0 : aucun point utilisé, mais les bornes sont données.
 */
export function quotePoints(
  state: MemberState | null,
  orderXof: number,
  merchandiseXof: number,
  requested: number | undefined,
): PointsOutcome {
  const valeur = loPlusConfig.valeurPoint;
  const base: CheckoutLoyaltyQuote = {
    eligible: false,
    reason: null,
    balance: 0,
    pointValueXof: valeur,
    minPoints: loPlusConfig.ptsPaiementMin,
    maxPoints: 0,
    maxPercent: loPlusConfig.ptsPaiementMaxPct,
    pointsApplied: 0,
    pointsDiscountXof: 0,
    pointsToEarn: 0,
  };
  const wants = requested ?? 0;

  if (!state) {
    if (wants > 0) return { ok: false, message: "Connectez-vous pour payer avec vos points LO+." };
    return {
      ok: true,
      quote: { ...base, reason: "Connectez-vous pour payer avec vos points LO+." },
    };
  }

  const solde = balance(state.lots, today());
  const maxPoints = Math.max(
    0,
    Math.min(solde, Math.floor((orderXof * loPlusConfig.ptsPaiementMaxPct) / 100 / valeur)),
  );
  let reason: string | null = null;
  if (state.cardStatus !== "ACTIVE")
    reason = "Votre carte LO+ est bloquée : paiement en points impossible.";
  else if (solde < loPlusConfig.ptsPaiementMin)
    reason = `Il faut au moins ${pts(loPlusConfig.ptsPaiementMin)} pour payer en points (solde : ${pts(solde)}).`;
  else if (maxPoints < loPlusConfig.ptsPaiementMin)
    reason = "Le montant de cette commande est trop faible pour un paiement en points.";

  const quote: CheckoutLoyaltyQuote = {
    ...base,
    balance: solde,
    maxPoints,
    eligible: !reason,
    reason,
  };

  if (wants !== 0) {
    if (!Number.isInteger(wants) || wants < 0)
      return { ok: false, message: "Nombre de points invalide." };
    if (reason) return { ok: false, message: reason };
    if (wants < loPlusConfig.ptsPaiementMin)
      return {
        ok: false,
        message: `Minimum ${pts(loPlusConfig.ptsPaiementMin)} pour payer en points.`,
      };
    if (wants > maxPoints)
      return {
        ok: false,
        message:
          maxPoints === solde
            ? `Vous avez ${pts(solde)} : impossible d'en utiliser ${pts(wants)}.`
            : `Maximum ${pts(maxPoints)} sur cette commande (${loPlusConfig.ptsPaiementMaxPct} % du montant).`,
      };
    quote.pointsApplied = wants;
    quote.pointsDiscountXof = wants * valeur;
  }

  // La part payée en points ne rapporte pas de points ; la livraison non plus.
  quote.pointsToEarn = pointsToEarn(
    state,
    Math.max(0, merchandiseXof - quote.pointsDiscountXof),
  ).points;
  return { ok: true, quote };
}

/* ---------- Carte cadeau : contrôle du porteur ---------- */

interface Authorization {
  id: string;
  cardId: string;
  cartId: string;
  otpVerified: boolean;
  holder: "acheteur" | "bénéficiaire" | null;
  expiresAt: number;
}

interface PendingOtp {
  code: string;
  destination: string;
  expiresAt: number;
}

const AUTH_MINUTES = 15;
const authorizations = new Map<string, Authorization>();
const otps = new Map<string, PendingOtp>();

/** Réinitialisation pour les tests. */
export function resetCheckoutPayments() {
  authorizations.clear();
  otps.clear();
}

export const findCardByCode = (code: string) => {
  const wanted = code.trim().toUpperCase();
  return giftCards.find((card) => card.code.toUpperCase() === wanted) ?? null;
};

const maskPhone = (phone: string) => {
  const d = digitsOnly(phone);
  return `+221 ${d.slice(-9, -7)} ** ** ${d.slice(-2)}`;
};

/** Ce que le contrôle exige pour ce montant (prototype : `exigencesSecurite`, moyen « app »). */
export function securityRequirements(card: GiftCardRecord, amountXof: number) {
  const reasons: string[] = [];
  const phones = [card.beneficiaryPhone, card.buyerPhone].filter(
    (phone): phone is string => digitsOnly(phone).length >= 9,
  );
  if (!loPlusConfig.cadeauSecurite)
    return { identity: false, otp: false, noPhone: false, destination: null, reasons };

  const offered =
    !!card.buyerName &&
    !!card.beneficiaryName &&
    normalizeName(card.buyerName) !== normalizeName(card.beneficiaryName);
  let otp = false;
  if (offered) {
    otp = true;
    reasons.push("Carte achetée par une autre personne que le bénéficiaire");
  }
  if (amountXof >= loPlusConfig.cadeauOtpSeuil) {
    otp = true;
    reasons.push(
      `Montant de ${fcfa(amountXof)} : confirmation obligatoire à partir de ${fcfa(loPlusConfig.cadeauOtpSeuil)}`,
    );
  }
  if (!reasons.length) reasons.push("Contrôle standard : nom et 4 derniers chiffres du téléphone");
  return {
    identity: true,
    otp,
    noPhone: phones.length === 0,
    destination: phones[0] ?? null,
    reasons,
  };
}

function unusableReason(card: GiftCardRecord): string | null {
  switch (card.status) {
    case "ACTIVE":
      return card.validUntil < today()
        ? "Cette carte cadeau est expirée."
        : card.remainingBalanceXof <= 0
          ? "Le solde de cette carte cadeau est épuisé."
          : null;
    case "PENDING":
      return "Cette carte cadeau n'est pas encore activée.";
    case "SUSPENDED":
      return "Cette carte cadeau est suspendue : réactivez-la depuis votre espace client.";
    case "FROZEN":
      return "Cette carte cadeau est gelée par sécurité. Contactez le service client ou présentez-vous en boutique.";
    case "USED":
      return "Le solde de cette carte cadeau est épuisé.";
    case "EXPIRED":
      return "Cette carte cadeau est expirée.";
    default:
      return "Cette carte cadeau est bloquée et ne peut plus être utilisée.";
  }
}

/** Envoi (simulé) du code de confirmation au bénéficiaire, ou à défaut à l'acheteur. */
export function sendGiftCardOtp(code: string) {
  const card = findCardByCode(code);
  if (!card)
    return {
      ok: false as const,
      status: "NOT_FOUND" as const,
      message: "Aucune carte cadeau ne correspond à ce code.",
    };
  const blocked = unusableReason(card);
  if (blocked) return { ok: false as const, status: "CONFLICT" as const, message: blocked };
  const { destination } = securityRequirements(card, 0);
  if (!destination)
    return {
      ok: false as const,
      status: "CONFLICT" as const,
      message:
        "Aucun téléphone n'est connu sur cette carte : présentez-vous en boutique avec une pièce d'identité.",
    };
  const otp = String(100000 + Math.floor(Math.random() * 900000));
  otps.set(card.id, {
    code: otp,
    destination,
    expiresAt: Date.now() + loPlusConfig.cadeauOtpMin * 60_000,
  });
  recordAudit(
    "securite",
    card.id,
    `Code de confirmation envoyé par SMS au ${maskPhone(destination)} pour la carte cadeau ${card.code} (paiement sur le site)`,
    "info",
    "Client (site web)",
  );
  return {
    ok: true as const,
    result: {
      destination: maskPhone(destination),
      channel: "SMS" as const,
      validityMinutes: loPlusConfig.cadeauOtpMin,
      demoMessage: `LO Multimédia : code de confirmation ${otp} pour utiliser la carte cadeau ${card.code}. Valable ${loPlusConfig.cadeauOtpMin} minutes. Ne le donnez à personne.`,
    },
  };
}

function failCheck(
  card: GiftCardRecord,
  motif: string,
  quote: CheckoutGiftCardQuote,
): CheckoutGiftCardQuote {
  const check = registerFailedCheck(card, loPlusConfig.cadeauEssaisMax, nowMinute());
  recordAudit(
    "securite",
    card.id,
    `Paiement sur le site refusé avec la carte cadeau ${card.code} : ${motif}${check.frozen ? " — carte gelée" : ""}`,
    check.frozen ? "critical" : "warn",
    "Client (site web)",
  );
  if (check.frozen) {
    otps.delete(card.id);
    return {
      ...quote,
      status: "REJECTED",
      appliedXof: 0,
      balanceAfterXof: null,
      otpRequired: false,
      attemptsLeft: 0,
      message:
        "Contrôle échoué trop de fois : la carte est gelée. Le service client vous contactera ; vous pouvez aussi vous présenter en boutique.",
    };
  }
  return {
    ...quote,
    status: quote.status === "OTP_REQUIRED" ? "OTP_REQUIRED" : "IDENTITY_REQUIRED",
    appliedXof: 0,
    balanceAfterXof: null,
    attemptsLeft: check.left,
    message: `${motif.charAt(0).toUpperCase()}${motif.slice(1)} (${check.left} essai${check.left > 1 ? "s" : ""} restant${check.left > 1 ? "s" : ""}).`,
  };
}

/**
 * Contrôle d'une carte cadeau pour un montant restant dû. Une carte
 * autorisée reçoit un `authorizationId`, que la commande consomme.
 */
export function quoteGiftCard(
  input: CheckoutGiftCardInput,
  dueXof: number,
  cartId: string,
): {
  quote: CheckoutGiftCardQuote;
  card: GiftCardRecord | null;
  authorization: Authorization | null;
} {
  const code = String(input.code ?? "")
    .trim()
    .toUpperCase();
  const empty: CheckoutGiftCardQuote = {
    code,
    status: "REJECTED",
    message: null,
    balanceXof: null,
    payableXof: 0,
    appliedXof: 0,
    balanceAfterXof: null,
    validUntil: null,
    otpRequired: false,
    reasons: [],
    otpDestination: null,
    attemptsLeft: null,
    authorizationId: null,
  };
  const card = findCardByCode(code);
  if (!card) {
    if (code)
      recordAudit(
        "canal",
        code,
        `Code de carte cadeau inconnu saisi au paiement : ${code}`,
        "warn",
        "Client (site web)",
      );
    return {
      quote: { ...empty, message: "Aucune carte cadeau ne correspond à ce code." },
      card: null,
      authorization: null,
    };
  }

  const blocked = unusableReason(card);
  if (blocked)
    return { quote: { ...empty, code: card.code, message: blocked }, card, authorization: null };

  const applied = Math.min(card.remainingBalanceXof, Math.max(0, dueXof));
  const req = securityRequirements(card, applied);
  const quote: CheckoutGiftCardQuote = {
    ...empty,
    code: card.code,
    balanceXof: card.remainingBalanceXof,
    payableXof: applied,
    validUntil: card.validUntil,
    otpRequired: req.otp,
    reasons: req.reasons,
    otpDestination: req.destination ? maskPhone(req.destination) : null,
    attemptsLeft: loPlusConfig.cadeauEssaisMax - (card.failedChecks ?? 0),
  };
  if (applied <= 0)
    return {
      quote: { ...quote, message: "Le montant de la commande est déjà couvert." },
      card,
      authorization: null,
    };
  if (req.noPhone)
    return {
      quote: {
        ...quote,
        message:
          "Aucun téléphone n'est connu sur cette carte : elle ne peut pas être utilisée sur le site. Présentez-vous en boutique avec une pièce d'identité.",
      },
      card,
      authorization: null,
    };

  const authorized = (auth: Authorization): ReturnType<typeof quoteGiftCard> => ({
    quote: {
      ...quote,
      status: "AUTHORIZED",
      appliedXof: applied,
      balanceAfterXof: card.remainingBalanceXof - applied,
      authorizationId: auth.id,
      message: auth.holder
        ? `Porteur contrôlé (${auth.holder}) : ${fcfa(applied)} seront réglés avec la carte.`
        : `${fcfa(applied)} seront réglés avec la carte.`,
    },
    card,
    authorization: auth,
  });

  // Carte déjà contrôlée pendant ce paiement : pas de nouveau contrôle,
  // sauf si le nouveau montant exige un code de confirmation non encore saisi.
  const previous = input.authorizationId ? authorizations.get(input.authorizationId) : undefined;
  if (
    previous &&
    previous.cardId === card.id &&
    previous.cartId === cartId &&
    previous.expiresAt > Date.now() &&
    (!req.otp || previous.otpVerified)
  )
    return authorized(previous);

  if (req.identity) {
    const fullName = input.fullName ?? "";
    const last4 = (input.phoneLast4 ?? "").trim();
    if (normalizeName(fullName).length < 2 || !/^\d{4}$/.test(last4))
      return {
        quote: {
          ...quote,
          status: "IDENTITY_REQUIRED",
          message:
            previous && req.otp && !previous.otpVerified
              ? "Le montant réglé avec la carte exige maintenant un code de confirmation : contrôlez de nouveau le porteur."
              : null,
        },
        card,
        authorization: null,
      };
    const holder = matchCardIdentity(card, fullName, last4);
    if (!holder)
      return {
        quote: failCheck(
          card,
          "identité non reconnue : le nom et les 4 derniers chiffres doivent être ceux de l'acheteur ou du bénéficiaire",
          quote,
        ),
        card,
        authorization: null,
      };

    if (req.otp) {
      const sent = otps.get(card.id);
      const typed = (input.otp ?? "").trim();
      if (!typed)
        return {
          quote: {
            ...quote,
            status: "OTP_REQUIRED",
            message: sent
              ? "Saisissez le code de confirmation reçu par SMS."
              : "Envoyez le code de confirmation, puis saisissez-le.",
          },
          card,
          authorization: null,
        };
      if (!sent || sent.expiresAt < Date.now()) {
        otps.delete(card.id);
        return {
          quote: {
            ...quote,
            status: "OTP_REQUIRED",
            message: "Code expiré : envoyez un nouveau code.",
          },
          card,
          authorization: null,
        };
      }
      if (typed !== sent.code)
        return {
          quote: failCheck(card, "code de confirmation incorrect", {
            ...quote,
            status: "OTP_REQUIRED",
          }),
          card,
          authorization: null,
        };
      otps.delete(card.id);
    }

    card.failedChecks = 0;
    const auth: Authorization = {
      id: `aut-${crypto.randomUUID()}`,
      cardId: card.id,
      cartId,
      otpVerified: req.otp,
      holder: holder.role,
      expiresAt: Date.now() + AUTH_MINUTES * 60_000,
    };
    authorizations.set(auth.id, auth);
    return authorized(auth);
  }

  // Sécurité désactivée dans la configuration : aucune vérification du porteur.
  const auth: Authorization = {
    id: `aut-${crypto.randomUUID()}`,
    cardId: card.id,
    cartId,
    otpVerified: false,
    holder: null,
    expiresAt: Date.now() + AUTH_MINUTES * 60_000,
  };
  authorizations.set(auth.id, auth);
  return authorized(auth);
}

/**
 * Autorisation présentée à la commande : encore valide, liée au panier, et
 * suffisante pour le montant final.
 */
export function checkAuthorization(authorizationId: string, dueXof: number, cartId: string) {
  const auth = authorizations.get(authorizationId);
  const card = auth ? giftCards.find((c) => c.id === auth.cardId) : undefined;
  if (!auth || !card || auth.cartId !== cartId || auth.expiresAt <= Date.now())
    return {
      ok: false as const,
      message: "Le contrôle de la carte cadeau a expiré : vérifiez-la de nouveau.",
    };
  const blocked = unusableReason(card);
  if (blocked) return { ok: false as const, message: blocked };
  const applied = Math.min(card.remainingBalanceXof, Math.max(0, dueXof));
  if (securityRequirements(card, applied).otp && !auth.otpVerified)
    return {
      ok: false as const,
      message: "Ce montant exige un code de confirmation : contrôlez de nouveau la carte cadeau.",
    };
  return { ok: true as const, auth, card, applied };
}

/* ---------- Écritures de la commande ---------- */

export function debitGiftCard(
  card: GiftCardRecord,
  authorizationId: string,
  amountXof: number,
  orderNumber: string,
) {
  authorizations.delete(authorizationId);
  if (amountXof <= 0) return;
  card.remainingBalanceXof -= amountXof;
  card.usages = [
    ...(card.usages ?? []),
    {
      id: `us-${crypto.randomUUID().slice(0, 8)}`,
      date: nowMinute(),
      amountXof,
      channel: "Site web",
      balanceAfterXof: card.remainingBalanceXof,
      method: "app",
      terminal: "WEB",
    },
  ];
  if (card.remainingBalanceXof === 0) card.status = "USED";
  recordAudit(
    "cadeau",
    card.id,
    `Carte cadeau ${card.code} utilisée sur le site pour ${fcfa(amountXof)} (commande ${orderNumber}) ; solde ${fcfa(card.remainingBalanceXof)}`,
    "info",
    "Client (site web)",
  );
}

export function debitOrderPoints(state: MemberState, points: number, orderNumber: string) {
  if (points <= 0) return true;
  return payWithPoints(state, points, `Paiement de la commande ${orderNumber}`);
}

/**
 * Points de la commande : en attente pendant `delaiCreditH` heures (délai de
 * rétractation), comme au cahier §5.3. Le reliquat de tranche est reporté.
 */
export function creditOrderPoints(state: MemberState, eligibleXof: number, orderNumber: string) {
  const result = pointsToEarn(state, eligibleXof);
  state.carryXof = result.carryXof;
  const days = Math.max(1, Math.ceil(loPlusConfig.delaiCreditH / 24));
  addPendingCredit(
    state,
    `Commande en ligne ${orderNumber}`,
    result.points,
    addDays(today(), days),
  );
  return result.points;
}
