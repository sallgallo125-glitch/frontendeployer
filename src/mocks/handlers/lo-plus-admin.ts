import { http, type RequestHandler } from "msw";

import {
  activeCatalogue,
  loyaltyBadges,
  loyaltyCatalogue,
  loyaltyChallengeDefs,
  loyaltyEvents,
  loyaltyTiers,
  TIER_COLORS,
} from "../fixtures/loyalty";
import {
  giftCardById,
  giftCardLiability,
  giftCards,
  matchCardIdentity,
  nextGiftCardCode,
  registerFailedCheck,
  type GiftCardRecord,
} from "../giftcard-store";
import { fail, networkLatency, ok } from "../latency";
import {
  CONFIG_GROUPS,
  SENSITIVE_KEYS,
  loPlusConfig,
  syncConfig,
  validateConfig,
} from "../lo-plus-config";
import { addMonths, cascadePoints, daysBetween, tierForSpend } from "../loyalty-engine";
import {
  DEFINITIVE_BLOCKS,
  allMembers,
  blockCard,
  migrateCard,
  today,
  unblockCard,
  type CardBlockType,
} from "../loyalty-members";
import {
  DISPUTE_CHANNELS,
  DISPUTE_MOTIFS,
  adjustments,
  clientById,
  clientProfiles,
  clientSummary,
  decideAdjustment,
  decideDispute,
  disputeEvidence,
  disputes,
  memberOf,
  noteDispute,
  nowMinute,
  openDispute,
  openDisputes,
  recentAudit,
  recordAudit,
  requestAdjustment,
  type ClientProfile,
  type Dispute,
} from "../lo-plus-admin/store";
import {
  chainedAuditLog,
  verifyChainIntegrity,
  tamperEntry,
  appendChainedAudit,
  onlinePayments,
  addIncomingPayment,
  manualReconcile,
  getLoyaltyReports,
  loDeliveries,
  confirmDeliveryWithOtp,
  getVirtualTime,
  advanceVirtualTime,
  resetVirtualTime,
  type PaymentProvider,
} from "../lo-plus-admin/ops-store";
import {
  STAFF,
  STAFF_ACTIONS,
  can,
  maskName,
  setActingStaff,
  staffFor,
  staffName,
  whyNot,
  type StaffAction,
  type StaffMember,
} from "../lo-plus-admin/staff";
import { currentUser } from "../session-db";

/* ============================================================ Aides */

/** Session administrateur + profil LO+ actif. */
function session(request: Request) {
  const user = currentUser(request);
  if (!user) return { denied: fail("UNAUTHORIZED", "Session administrateur requise.") } as const;
  if (user.role !== "ADMIN")
    return { denied: fail("FORBIDDEN", "Votre compte n'a pas accès au back-office LO+.") } as const;
  return { staff: staffFor(request) } as const;
}

/** Refus d'une action : réponse 403 et trace au journal (cahier §3.1). */
function denied(staff: StaffMember, action: StaffAction, ref: string) {
  recordAudit(
    "refus",
    ref,
    `Action refusée à ${staff.name} (${staff.role}) : ${STAFF_ACTIONS[action]}`,
    "warn",
    staff.name,
  );
  return fail("FORBIDDEN", whyNot(staff, action));
}

async function readBody(request: Request) {
  return ((await request.json().catch(() => null)) ?? {}) as Record<string, unknown>;
}
const str = (body: Record<string, unknown>, key: string) =>
  typeof body[key] === "string" ? String(body[key]).trim() : "";

const fcfa = (n: number) => `${Math.round(n).toLocaleString("fr-FR")} F`;
const hoursBetween = (from: string, to: string) =>
  (Date.parse(`${to}:00Z`) - Date.parse(`${from}:00Z`)) / 3_600_000;

const fullName = (p: ClientProfile) => `${p.firstName} ${p.lastName}`;
const nameFor = (staff: StaffMember, p: ClientProfile) => maskName(staff, fullName(p));
const phoneFor = (staff: StaffMember, phone: string | undefined) =>
  !phone ? null : staff.noPerso ? "•• ••• •• ••" : phone;

/* ---------- Cartes de fidélité ---------- */

export const CARD_BLOCK_TYPES: Record<
  CardBlockType,
  { label: string; short: string; tone: "warning" | "critical"; help: string }
> = {
  doute: {
    label: "Blocage temporaire (doute)",
    short: "Temporaire",
    tone: "warning",
    help: "Levé par le responsable après vérification, sous 72 h.",
  },
  demande_client: {
    label: "Bloquée à la demande du client",
    short: "Demande du client",
    tone: "warning",
    help: "Levée uniquement après vérification d'identité du client.",
  },
  perte: {
    label: "Bloquée : carte perdue",
    short: "Perdue",
    tone: "critical",
    help: "Définitif : nouvelle carte à émettre.",
  },
  vol: {
    label: "Bloquée : carte volée",
    short: "Volée",
    tone: "critical",
    help: "Définitif : nouvelle carte à émettre.",
  },
  fraude: {
    label: "Bloquée : fraude avérée",
    short: "Fraude",
    tone: "critical",
    help: "Définitif : nouvelle carte à émettre.",
  },
};

function blockView(profile: ClientProfile) {
  const block = memberOf(profile).block;
  if (!block) return null;
  const type = CARD_BLOCK_TYPES[block.type];
  const definitive = DEFINITIVE_BLOCKS.includes(block.type);
  const elapsed = hoursBetween(block.at, nowMinute());
  return {
    type: block.type,
    label: type.label,
    short: type.short,
    tone: type.tone,
    help: type.help,
    motif: block.motif,
    byName: staffName(block.by),
    at: block.at,
    definitive,
    hoursLeft:
      block.type === "doute" ? Math.max(0, Math.round(loPlusConfig.gelMaxHeures - elapsed)) : null,
    overdue: block.type === "doute" && elapsed > loPlusConfig.gelMaxHeures,
  };
}

/* ---------- Cartes cadeaux ---------- */

const GIFT_STATUS: Record<GiftCardRecord["status"], { label: string; tone: string }> = {
  PENDING: { label: "Vendue, à activer", tone: "warning" },
  ACTIVE: { label: "Active", tone: "good" },
  USED: { label: "Épuisée", tone: "neutral" },
  EXPIRED: { label: "Expirée", tone: "critical" },
  CANCELLED: { label: "Bloquée définitivement", tone: "critical" },
  SUSPENDED: { label: "Suspendue à la demande du client", tone: "warning" },
  FROZEN: { label: "Gelée", tone: "warning" },
};

function giftStatus(card: GiftCardRecord) {
  if (card.status === "ACTIVE" && card.remainingBalanceXof < card.amountXof)
    return { label: "Active (utilisée en partie)", tone: "good" };
  if (card.status === "FROZEN") {
    const kind = card.freeze?.kind;
    return {
      label:
        kind === "LITIGE"
          ? "Gelée : litige en cours"
          : kind === "SECURITE"
            ? "Gelée : sécurité"
            : "Blocage temporaire (doute)",
      tone: "warning",
    };
  }
  if (card.status === "CANCELLED" && card.block) {
    const label = {
      perte: "Bloquée : carte perdue",
      vol: "Bloquée : carte volée",
      fraude: "Bloquée : fraude avérée",
    }[card.block.type];
    return {
      label: card.transfer ? "Bloquée : solde transféré sur une nouvelle carte" : label,
      tone: "critical",
    };
  }
  return GIFT_STATUS[card.status];
}

function giftSummary(staff: StaffMember, card: GiftCardRecord) {
  const status = giftStatus(card);
  return {
    id: card.id,
    code: card.code,
    amountXof: card.amountXof,
    balanceXof: card.remainingBalanceXof,
    format: card.format,
    status: card.status,
    statusLabel: status.label,
    statusTone: status.tone,
    buyerName: card.buyerName ? maskName(staff, card.buyerName) : null,
    beneficiaryName: maskName(staff, card.beneficiaryName),
    soldOn: card.createdAt,
    activatedOn: card.activatedOn ?? null,
    validUntil: card.validUntil,
    pv: card.pv ?? "LO",
    disputeId: card.freeze?.disputeId ?? null,
  };
}

const CHANNEL_LABELS: Record<string, string> = {
  EMAIL: "E-mail",
  WHATSAPP: "WhatsApp",
  SMS: "SMS",
  SHOWROOM: "Retrait en boutique",
  HOME: "Livraison à domicile",
};

function giftDetail(staff: StaffMember, card: GiftCardRecord) {
  const usable = card.status === "ACTIVE" || card.status === "PENDING";
  const people = [
    { role: "Acheteur", name: card.buyerName ?? null, phone: card.buyerPhone },
    { role: "Bénéficiaire", name: card.beneficiaryName, phone: card.beneficiaryPhone },
  ].map((p) => ({
    role: p.role,
    name: p.name ? maskName(staff, p.name) : null,
    phone: phoneFor(staff, p.phone),
  }));
  const openOnCard = openDisputes().filter((d) => d.giftCardId === card.id);
  return {
    ...giftSummary(staff, card),
    deliveryChannel: CHANNEL_LABELS[card.deliveryChannel] ?? card.deliveryChannel,
    message: card.message ?? null,
    people,
    usages: (card.usages ?? []).map((u) => ({
      id: u.id,
      at: u.date,
      amountXof: u.amountXof,
      channel: u.channel,
      balanceAfterXof: u.balanceAfterXof,
      method: u.method ?? "code",
      terminal: u.terminal ?? null,
      disputeId: u.disputeId ?? null,
      contestable: !openOnCard.some((d) => d.usageId === u.id),
    })),
    failedChecks: card.failedChecks ?? 0,
    maxChecks: loPlusConfig.cadeauEssaisMax,
    freeze: card.freeze ? { ...card.freeze, byName: staffName(card.freeze.by) } : null,
    block: card.block ? { ...card.block, byName: staffName(card.block.by) } : null,
    suspension: card.suspension
      ? { ...card.suspension, byName: staffName(card.suspension.by) }
      : null,
    transfer: card.transfer
      ? { ...card.transfer, toCode: giftCardById(card.transfer.toId)?.code ?? card.transfer.toId }
      : null,
    replaces: card.replaces ? (giftCardById(card.replaces)?.code ?? card.replaces) : null,
    disputes: disputes
      .filter((d) => d.giftCardId === card.id)
      .map((d) => ({ id: d.id, status: d.status, amountXof: d.amountXof, at: d.at })),
    actions: {
      activate: card.status === "PENDING" && can(staff, "giftactivate"),
      suspend:
        usable && (can(staff, "litige") || can(staff, "giftactivate") || can(staff, "block")),
      reactivate: card.status === "SUSPENDED" && can(staff, "giftactivate"),
      freeze:
        usable &&
        (can(staff, "litige") ||
          can(staff, "giftactivate") ||
          can(staff, "block") ||
          can(staff, "gel")),
      unfreeze:
        card.status === "FROZEN" && card.freeze?.kind !== "LITIGE" && can(staff, "litige_decide"),
      block: card.status !== "CANCELLED" && card.status !== "USED" && can(staff, "block"),
      reissue:
        card.status === "CANCELLED" &&
        (card.block?.type === "perte" || card.block?.type === "vol") &&
        !card.transfer &&
        card.remainingBalanceXof > 0 &&
        can(staff, "litige_decide"),
      dispute: can(staff, "litige") && (card.usages ?? []).length > 0,
    },
  };
}

/* ---------- Litiges ---------- */

const DISPUTE_STATUS: Record<Dispute["status"], { label: string; tone: string }> = {
  ouvert: { label: "Ouvert", tone: "warning" },
  instruction: { label: "En instruction", tone: "info" },
  fonde: { label: "Fondé : client remboursé", tone: "good" },
  rejete: { label: "Rejeté : utilisation confirmée", tone: "neutral" },
};

function disputeSummary(staff: StaffMember, dispute: Dispute) {
  const card = giftCardById(dispute.giftCardId);
  return {
    id: dispute.id,
    at: dispute.at,
    byName: staffName(dispute.by),
    status: dispute.status,
    statusLabel: DISPUTE_STATUS[dispute.status].label,
    statusTone: DISPUTE_STATUS[dispute.status].tone,
    motif: dispute.motif,
    motifLabel: DISPUTE_MOTIFS[dispute.motif],
    amountXof: dispute.amountXof,
    cardId: dispute.giftCardId,
    cardCode: card?.code ?? dispute.giftCardId,
    declarantName: maskName(staff, dispute.declarant.name),
    ageHours: Math.round(hoursBetween(dispute.at, nowMinute())),
    mine: dispute.by === staff.id,
  };
}

/* ============================================================ Routes */

const BASE = "*/v1/admin/lo-plus";

export const loPlusAdminHandlers: RequestHandler[] = [
  /* ---------- Profil actif ---------- */

  http.get(`${BASE}/me`, async ({ request }) => {
    await networkLatency(150, 300);
    const s = session(request);
    if ("denied" in s) return s.denied;
    return ok(profilePayload(s.staff));
  }),

  http.put(`${BASE}/me`, async ({ request }) => {
    await networkLatency(150, 300);
    const s = session(request);
    if ("denied" in s) return s.denied;
    const body = await readBody(request);
    const member = setActingStaff(request, str(body, "staffId"));
    if (!member) return fail("VALIDATION_ERROR", "Profil inconnu.");
    recordAudit(
      "session",
      member.id,
      `Changement de profil : ${member.name} (${member.role})`,
      "info",
      member.name,
    );
    return ok(profilePayload(member));
  }),

  /* ---------- Tableau de bord ---------- */

  http.get(`${BASE}/dashboard`, async ({ request }) => {
    await networkLatency();
    const s = session(request);
    if ("denied" in s) return s.denied;
    return ok(dashboardPayload(s.staff));
  }),

  /* ---------- Clients et cartes ---------- */

  http.get(`${BASE}/clients`, async ({ request }) => {
    await networkLatency();
    const s = session(request);
    if ("denied" in s) return s.denied;
    const url = new URL(request.url);
    const q = (url.searchParams.get("q") ?? "").trim().toLowerCase();
    const tier = url.searchParams.get("tier") ?? "";
    const status = url.searchParams.get("status") ?? "";
    const flag = url.searchParams.get("flag") ?? "";

    const all = clientProfiles.map((profile) => clientRow(s.staff, profile));
    const counts = {
      expire: all.filter((r) => r.expiringPoints > 0).length,
      dette: all.filter((r) => r.debtPoints > 0).length,
      attente: all.filter((r) => r.pendingAdjustment !== null).length,
      lmcare: all.filter((r) => r.lmcare).length,
    };
    let rows = all;
    if (q && !s.staff.noPerso) {
      const digits = q.replace(/\s/g, "");
      rows = rows.filter((r) => {
        const p = clientById(r.id);
        return (
          !!p &&
          (fullName(p).toLowerCase().includes(q) ||
            p.email.toLowerCase().includes(q) ||
            p.phone.replace(/\s/g, "").includes(digits) ||
            r.cardNumber.replace(/\s/g, "").includes(digits) ||
            memberOf(p).referralCode.toLowerCase().includes(q))
        );
      });
    }
    if (tier) rows = rows.filter((r) => r.tierCode === tier);
    if (status === "active") rows = rows.filter((r) => r.block === null);
    else if (status === "bloquee") rows = rows.filter((r) => r.block !== null);
    else if (status === "definitif") rows = rows.filter((r) => r.block?.definitive);
    else if (status === "migree") rows = rows.filter((r) => r.migrated);
    else if (status) rows = rows.filter((r) => r.block?.type === status);
    if (flag === "expire") rows = rows.filter((r) => r.expiringPoints > 0);
    if (flag === "dette") rows = rows.filter((r) => r.debtPoints > 0);
    if (flag === "attente") rows = rows.filter((r) => r.pendingAdjustment !== null);
    if (flag === "lmcare") rows = rows.filter((r) => r.lmcare);

    return ok({
      total: clientProfiles.length,
      rows: rows.sort((a, b) => a.name.localeCompare(b.name, "fr")),
      counts,
      pendingAdjustments: adjustments.filter((a) => a.status === "attente").length,
      seuilAjustement: loPlusConfig.seuilAjustement,
      masked: !!s.staff.noPerso,
    });
  }),

  http.get(`${BASE}/clients/:id`, async ({ request, params }) => {
    await networkLatency();
    const s = session(request);
    if ("denied" in s) return s.denied;
    const profile = clientById(String(params["id"]));
    if (!profile) return fail("NOT_FOUND", "Client introuvable.");
    return ok(clientDetail(s.staff, profile));
  }),

  http.post(`${BASE}/clients/:id/adjustments`, async ({ request, params }) => {
    await networkLatency(400, 800);
    const s = session(request);
    if ("denied" in s) return s.denied;
    const profile = clientById(String(params["id"]));
    if (!profile) return fail("NOT_FOUND", "Client introuvable.");
    if (!can(s.staff, "adjust")) return denied(s.staff, "adjust", profile.id);
    const body = await readBody(request);
    const result = requestAdjustment(s.staff, profile, Number(body["points"]), str(body, "motif"));
    if (!result.ok) return fail(result.code, result.message);
    return ok({ applied: result.value.applied, client: clientDetail(s.staff, profile) });
  }),

  http.post(`${BASE}/adjustments/:id/decision`, async ({ request, params }) => {
    await networkLatency(400, 800);
    const s = session(request);
    if ("denied" in s) return s.denied;
    const body = await readBody(request);
    const result = decideAdjustment(s.staff, String(params["id"]), body["approve"] === true);
    if (!result.ok) {
      recordAudit(
        "refus",
        String(params["id"]),
        `Décision sur ajustement refusée : ${result.message}`,
        "warn",
        s.staff.name,
      );
      return fail(result.code, result.message);
    }
    return ok({ status: "OK" });
  }),

  http.post(`${BASE}/clients/:id/block`, async ({ request, params }) => {
    await networkLatency(400, 800);
    const s = session(request);
    if ("denied" in s) return s.denied;
    const profile = clientById(String(params["id"]));
    if (!profile) return fail("NOT_FOUND", "Client introuvable.");
    const body = await readBody(request);
    const type = str(body, "type") as CardBlockType;
    const motif = str(body, "motif");
    if (!(type in CARD_BLOCK_TYPES))
      return fail("VALIDATION_ERROR", "Type de blocage inconnu.", {
        type: "Choisissez un type de blocage.",
      });
    // Un vendeur peut bloquer temporairement en cas de doute ; le reste est réservé.
    if (!(can(s.staff, "block") || (type === "doute" && can(s.staff, "gel"))))
      return denied(s.staff, "block", profile.id);
    if (motif.length < 5)
      return fail("VALIDATION_ERROR", "Motif obligatoire (5 caractères minimum).", {
        motif: "5 caractères minimum.",
      });
    const state = memberOf(profile);
    if (state.block) return fail("CONFLICT", "La carte est déjà bloquée.");
    blockCard(state, { type, motif, by: s.staff.id, at: nowMinute() });
    recordAudit(
      "carte",
      profile.id,
      `Carte ${state.cardNumber} bloquée (${CARD_BLOCK_TYPES[type].short.toLowerCase()}) : ${motif}`,
      type === "doute" ? "warn" : "critical",
      s.staff.name,
    );
    return ok(clientDetail(s.staff, profile));
  }),

  http.post(`${BASE}/clients/:id/unblock`, async ({ request, params }) => {
    await networkLatency(400, 800);
    const s = session(request);
    if ("denied" in s) return s.denied;
    const profile = clientById(String(params["id"]));
    if (!profile) return fail("NOT_FOUND", "Client introuvable.");
    if (!can(s.staff, "block")) return denied(s.staff, "block", profile.id);
    const state = memberOf(profile);
    const block = state.block;
    if (!block) return fail("CONFLICT", "La carte n'est pas bloquée.");
    if (DEFINITIVE_BLOCKS.includes(block.type))
      return fail(
        "CONFLICT",
        `${CARD_BLOCK_TYPES[block.type].label} : elle ne peut plus être réactivée. Remplacez la carte.`,
      );
    const body = await readBody(request);
    let verification = "";
    if (block.type === "doute") {
      if (!can(s.staff, "litige_decide")) return denied(s.staff, "litige_decide", profile.id);
      verification = str(body, "motif");
      if (verification.length < 5)
        return fail("VALIDATION_ERROR", "Indiquez ce qui a été vérifié (5 caractères minimum).", {
          motif: "5 caractères minimum.",
        });
    }
    if (block.type === "demande_client") {
      const nameOk =
        str(body, "fullName").toLowerCase().replace(/\s+/g, " ") ===
        fullName(profile).toLowerCase();
      const phoneOk =
        profile.phone.replace(/\D/g, "").endsWith(str(body, "phoneLast4")) &&
        str(body, "phoneLast4").length === 4;
      const birthOk = !profile.birthDate || str(body, "birthDate") === profile.birthDate;
      if (!(nameOk && phoneOk && birthOk)) {
        recordAudit(
          "securite",
          profile.id,
          `Déblocage refusé : identité non vérifiée (${fullName(profile)})`,
          "warn",
          s.staff.name,
        );
        return fail(
          "VALIDATION_ERROR",
          "Identité non vérifiée : nom, 4 derniers chiffres du téléphone et date de naissance du client doivent correspondre à la fiche.",
        );
      }
    }
    unblockCard(state);
    recordAudit(
      "carte",
      profile.id,
      `Carte ${state.cardNumber} réactivée (${CARD_BLOCK_TYPES[block.type].short.toLowerCase()})${verification ? ` : ${verification}` : ""}`,
      "info",
      s.staff.name,
    );
    return ok(clientDetail(s.staff, profile));
  }),

  http.post(`${BASE}/clients/:id/migrate`, async ({ request, params }) => {
    await networkLatency(400, 800);
    const s = session(request);
    if ("denied" in s) return s.denied;
    const profile = clientById(String(params["id"]));
    if (!profile) return fail("NOT_FOUND", "Client introuvable.");
    if (!can(s.staff, "block")) return denied(s.staff, "block", profile.id);
    const body = await readBody(request);
    const motif = str(body, "motif");
    if (motif.length < 5)
      return fail("VALIDATION_ERROR", "Motif obligatoire (5 caractères minimum).", {
        motif: "5 caractères minimum.",
      });
    const state = memberOf(profile);
    if (state.block && !DEFINITIVE_BLOCKS.includes(state.block.type))
      return fail(
        "CONFLICT",
        "Un blocage temporaire se lève, il ne se remplace pas : levez d'abord le blocage.",
      );
    const { old, current } = migrateCard(state, motif, today());
    recordAudit(
      "carte",
      profile.id,
      `Carte migrée : ${old} → ${current} (${motif}). Solde et historique conservés`,
      "warn",
      s.staff.name,
    );
    return ok(clientDetail(s.staff, profile));
  }),

  /* ---------- Cartes cadeaux ---------- */

  http.get(`${BASE}/gift-cards`, async ({ request }) => {
    await networkLatency();
    const s = session(request);
    if ("denied" in s) return s.denied;
    const url = new URL(request.url);
    const status = url.searchParams.get("status") ?? "";
    const q = (url.searchParams.get("q") ?? "").trim().toLowerCase();
    const sold = giftCards.filter((c) => !c.replaces);
    let rows = [...giftCards].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    if (status) rows = rows.filter((c) => c.status === status);
    if (q)
      rows = rows.filter(
        (c) =>
          c.code.toLowerCase().includes(q) ||
          (!s.staff.noPerso &&
            `${c.buyerName ?? ""} ${c.beneficiaryName}`.toLowerCase().includes(q)),
      );
    const byValue = [25000, 50000, 100000, 500000].map((value) => ({
      value,
      count: sold.filter((c) => c.amountXof === value).length,
    }));
    return ok({
      kpis: {
        soldCount: sold.length,
        soldXof: sold.reduce((t, c) => t + c.amountXof, 0),
        usedXof: sold.reduce((t, c) => t + (c.amountXof - c.remainingBalanceXof), 0),
        liabilityXof: giftCardLiability(),
        toActivate: giftCards.filter((c) => c.status === "PENDING").length,
        frozen: giftCards.filter((c) => c.status === "FROZEN").length,
        suspended: giftCards.filter((c) => c.status === "SUSPENDED").length,
        blocked: giftCards.filter((c) => c.status === "CANCELLED").length,
        digital: sold.filter((c) => c.format === "DIGITAL").length,
        physical: sold.filter((c) => c.format === "PHYSICAL").length,
      },
      byValue,
      counts: Object.fromEntries(
        (["PENDING", "ACTIVE", "USED", "EXPIRED", "CANCELLED", "SUSPENDED", "FROZEN"] as const).map(
          (k) => [k, giftCards.filter((c) => c.status === k).length],
        ),
      ),
      rows: rows.map((c) => giftSummary(s.staff, c)),
    });
  }),

  http.get(`${BASE}/gift-cards/:id`, async ({ request, params }) => {
    await networkLatency();
    const s = session(request);
    if ("denied" in s) return s.denied;
    const card = giftCardById(String(params["id"]));
    if (!card) return fail("NOT_FOUND", "Carte cadeau introuvable.");
    return ok(giftDetail(s.staff, card));
  }),

  http.post(`${BASE}/gift-cards/:id/:action`, async ({ request, params }) => {
    await networkLatency(400, 800);
    const s = session(request);
    if ("denied" in s) return s.denied;
    const card = giftCardById(String(params["id"]));
    if (!card) return fail("NOT_FOUND", "Carte cadeau introuvable.");
    const body = await readBody(request);
    const result = giftAction(s.staff, card, String(params["action"]), body);
    if (result) return result;
    return ok(giftDetail(s.staff, card));
  }),

  /* ---------- Litiges ---------- */

  http.get(`${BASE}/disputes`, async ({ request }) => {
    await networkLatency();
    const s = session(request);
    if ("denied" in s) return s.denied;
    const status = new URL(request.url).searchParams.get("status") ?? "";
    const open = openDisputes();
    const rows = disputes
      .filter((d) => !status || d.status === status)
      .sort((a, b) => b.at.localeCompare(a.at))
      .map((d) => disputeSummary(s.staff, d));
    const blocks = [
      ...giftCards
        .filter(
          (c) =>
            c.status === "FROZEN" ||
            c.status === "SUSPENDED" ||
            (c.status === "CANCELLED" && c.block),
        )
        .map((c) => ({
          kind: "cadeau" as const,
          id: c.id,
          label: `Carte cadeau ${c.code}`,
          family: c.status === "CANCELLED" ? "def" : c.status === "SUSPENDED" ? "cli" : "temp",
          statusLabel: giftStatus(c).label,
          statusTone: giftStatus(c).tone,
          motif: c.freeze?.motif ?? c.suspension?.motif ?? c.block?.motif ?? "",
          at: c.freeze?.at ?? c.suspension?.at ?? c.block?.at ?? c.createdAt,
          amountXof: c.remainingBalanceXof,
        })),
      ...clientProfiles
        .filter((p) => memberOf(p).block)
        .map((p) => {
          const b = blockView(p);
          return {
            kind: "fidelite" as const,
            id: p.id,
            label: `Carte LO+ de ${nameFor(s.staff, p)}`,
            family: b?.definitive ? "def" : b?.type === "demande_client" ? "cli" : "temp",
            statusLabel: b?.label ?? "",
            statusTone: b?.tone ?? "warning",
            motif: b?.motif ?? "",
            at: b?.at ?? "",
            amountXof: null,
          };
        }),
    ];
    return ok({
      kpis: {
        open: open.length,
        instruction: open.filter((d) => d.status === "instruction").length,
        disputedXof: open.reduce((t, d) => t + d.amountXof, 0),
        founded: disputes.filter((d) => d.status === "fonde").length,
        rejected: disputes.filter((d) => d.status === "rejete").length,
        blocks: blocks.length,
      },
      counts: {
        ouvert: disputes.filter((d) => d.status === "ouvert").length,
        instruction: disputes.filter((d) => d.status === "instruction").length,
        fonde: disputes.filter((d) => d.status === "fonde").length,
        rejete: disputes.filter((d) => d.status === "rejete").length,
      },
      rows,
      blocks,
      motifs: DISPUTE_MOTIFS,
      channels: DISPUTE_CHANNELS,
      canOpen: can(s.staff, "litige"),
    });
  }),

  http.get(`${BASE}/disputes/:id`, async ({ request, params }) => {
    await networkLatency();
    const s = session(request);
    if ("denied" in s) return s.denied;
    const dispute = disputes.find((d) => d.id === String(params["id"]));
    if (!dispute) return fail("NOT_FOUND", "Litige introuvable.");
    return ok(disputeDetail(s.staff, dispute));
  }),

  http.post(`${BASE}/disputes`, async ({ request }) => {
    await networkLatency(400, 800);
    const s = session(request);
    if ("denied" in s) return s.denied;
    if (!can(s.staff, "litige")) return denied(s.staff, "litige", "LITIGE");
    const body = await readBody(request);
    const result = openDispute(s.staff, {
      giftCardId: str(body, "giftCardId"),
      usageId: str(body, "usageId"),
      motif: str(body, "motif"),
      detail: str(body, "detail"),
      declarantName: str(body, "declarantName"),
      declarantPhone: str(body, "declarantPhone"),
      channel: str(body, "channel"),
    });
    if (!result.ok) return fail(result.code, result.message);
    return ok(disputeDetail(s.staff, result.value));
  }),

  http.post(`${BASE}/disputes/:id/notes`, async ({ request, params }) => {
    await networkLatency(300, 600);
    const s = session(request);
    if ("denied" in s) return s.denied;
    const id = String(params["id"]);
    if (!can(s.staff, "litige")) return denied(s.staff, "litige", id);
    const body = await readBody(request);
    const result = noteDispute(s.staff, id, str(body, "text"));
    if (!result.ok) return fail(result.code, result.message);
    const dispute = disputes.find((d) => d.id === id);
    return dispute ? ok(disputeDetail(s.staff, dispute)) : fail("NOT_FOUND", "Litige introuvable.");
  }),

  http.post(`${BASE}/disputes/:id/decision`, async ({ request, params }) => {
    await networkLatency(400, 800);
    const s = session(request);
    if ("denied" in s) return s.denied;
    const id = String(params["id"]);
    if (!can(s.staff, "litige_decide")) return denied(s.staff, "litige_decide", id);
    const body = await readBody(request);
    const decision = str(body, "decision") === "fonde" ? "fonde" : "rejete";
    const result = decideDispute(s.staff, id, decision, str(body, "text"), body["block"] === true);
    if (!result.ok) {
      recordAudit(
        "refus",
        id,
        `Décision refusée sur le litige : ${result.message}`,
        "warn",
        s.staff.name,
      );
      return fail(result.code, result.message);
    }
    const dispute = disputes.find((d) => d.id === id);
    return dispute ? ok(disputeDetail(s.staff, dispute)) : fail("NOT_FOUND", "Litige introuvable.");
  }),

  /* ---------- Catalogue d'échange ---------- */

  http.get(`${BASE}/catalogue`, async ({ request }) => {
    await networkLatency();
    const s = session(request);
    if ("denied" in s) return s.denied;
    return ok(cataloguePayload(s.staff));
  }),

  http.patch(`${BASE}/catalogue/:id`, async ({ request, params }) => {
    await networkLatency(300, 600);
    const s = session(request);
    if ("denied" in s) return s.denied;
    const item = loyaltyCatalogue.find((i) => i.id === String(params["id"]));
    if (!item) return fail("NOT_FOUND", "Article introuvable.");
    if (!can(s.staff, "catalogue")) return denied(s.staff, "catalogue", item.id);
    const body = await readBody(request);
    const fields: Record<string, string> = {};
    const points = body["points"] === undefined ? item.points : Number(body["points"]);
    const stock =
      body["stock"] === undefined
        ? item.stock
        : body["stock"] === null || body["stock"] === ""
          ? null
          : Number(body["stock"]);
    if (!Number.isInteger(points) || points < 1 || points > 100000)
      fields["points"] = "Entre 1 et 100 000 points.";
    if (stock !== null && (!Number.isInteger(stock) || stock < 0))
      fields["stock"] = "Stock entier positif, ou vide pour illimité.";
    if (Object.keys(fields).length)
      return fail("VALIDATION_ERROR", "Certains champs sont invalides.", fields);
    const changes: string[] = [];
    if (points !== item.points) changes.push(`coût ${item.points} → ${points} pts`);
    if (stock !== item.stock)
      changes.push(`stock ${item.stock ?? "illimité"} → ${stock ?? "illimité"}`);
    if (body["active"] !== undefined && Boolean(body["active"]) !== item.active)
      changes.push(body["active"] ? "réactivé" : "suspendu");
    item.points = points;
    item.stock = stock;
    if (body["active"] !== undefined) item.active = Boolean(body["active"]);
    if (changes.length)
      recordAudit(
        "catalogue",
        item.id,
        `Catalogue : « ${item.title} » ${changes.join(", ")}`,
        "info",
        s.staff.name,
      );
    return ok(cataloguePayload(s.staff));
  }),

  /* ---------- Parrainage ---------- */

  http.get(`${BASE}/referrals`, async ({ request }) => {
    await networkLatency();
    const s = session(request);
    if ("denied" in s) return s.denied;
    const rows = clientProfiles.flatMap((p) =>
      memberOf(p).referrals.map((r) => ({
        id: r.id,
        referrerId: p.id,
        referrerName: nameFor(s.staff, p),
        referrerCode: memberOf(p).referralCode,
        refereeName: maskName(s.staff, r.name),
        status: r.status,
        date: r.date,
        points: r.points,
      })),
    );
    return ok({
      rules: {
        referrerPoints: loPlusConfig.bonParrain,
        refereePoints: loPlusConfig.bonFilleul,
        minPurchaseXof: loPlusConfig.achatMinParrainage,
        sharePoints: loPlusConfig.bonPartage,
      },
      kpis: {
        total: rows.length,
        active: rows.filter((r) => r.status === "ACTIVE").length,
        registered: rows.filter((r) => r.status === "REGISTERED").length,
        pointsGiven:
          rows.reduce((t, r) => t + r.points, 0) +
          rows.filter((r) => r.status === "ACTIVE").length * loPlusConfig.bonFilleul,
        referrers: new Set(rows.map((r) => r.referrerId)).size,
      },
      rows: rows.sort((a, b) => b.date.localeCompare(a.date)),
    });
  }),

  /* ---------- Badges et défis ---------- */

  http.get(`${BASE}/gamification`, async ({ request }) => {
    await networkLatency();
    const s = session(request);
    if ("denied" in s) return s.denied;
    const states = clientProfiles.map(memberOf);
    return ok({
      clients: states.length,
      badges: loyaltyBadges.map((b) => ({
        ...b,
        holders: states.filter((st) => st.badges.some((x) => x.code === b.code)).length,
      })),
      challenges: loyaltyChallengeDefs.map((c) => ({
        ...c,
        completed: states.filter((st) => st.challengeProgress[c.code] >= c.target).length,
      })),
    });
  }),

  /* ---------- Paliers et règles ---------- */

  http.get(`${BASE}/rules`, async ({ request }) => {
    await networkLatency();
    const s = session(request);
    if ("denied" in s) return s.denied;
    return ok(rulesPayload());
  }),

  http.post(`${BASE}/rules/simulate`, async ({ request }) => {
    await networkLatency(200, 400);
    const s = session(request);
    if ("denied" in s) return s.denied;
    const body = await readBody(request);
    const amount = Number(body["amountXof"]);
    const carry = Number(body["carryXof"] ?? 0);
    if (!Number.isFinite(amount) || amount < 0 || amount > 1_000_000_000)
      return fail("VALIDATION_ERROR", "Montant invalide.", {
        amountXof: "Montant entre 0 et 1 milliard de F.",
      });
    if (!Number.isFinite(carry) || carry < 0 || carry >= loPlusConfig.tranche)
      return fail("VALIDATION_ERROR", "Reliquat invalide.", {
        carryXof: `Entre 0 et ${fcfa(loPlusConfig.tranche - 1)}.`,
      });
    const tier =
      loyaltyTiers.find((t) => t.code === str(body, "tierCode")) ?? tierForSpend(0, loyaltyTiers);
    const codes = Array.isArray(body["events"]) ? (body["events"] as unknown[]).map(String) : [];
    const events = loyaltyEvents.filter((e) => codes.includes(e.code));
    const eventMultiplier = events.length
      ? loPlusConfig.cumulEvenements === "produit"
        ? events.reduce((m, e) => m * e.multiplier, 1)
        : Math.max(...events.map((e) => e.multiplier))
      : 1;
    const result = cascadePoints({
      eligibleXof: amount,
      carryXof: carry,
      trancheXof: loPlusConfig.tranche,
      tierMultiplier: tier.multiplier,
      eventMultiplier,
    });
    const mult = (n: number) => `×${String(Math.round(n * 100) / 100).replace(".", ",")}`;
    return ok({
      tierName: tier.name,
      basePoints: result.basePoints,
      tierMultiplier: tier.multiplier,
      eventMultiplier,
      points: result.points,
      valueXof: result.points * loPlusConfig.valeurPoint,
      carryXof: result.carryXof,
      events: events.map((e) => e.label),
      formula: `${result.basePoints} pts de base ${mult(tier.multiplier)} (${tier.name})${events.length ? ` ${mult(eventMultiplier)} (${loPlusConfig.cumulEvenements === "produit" ? "produit des événements" : "meilleur événement"})` : ""} = ${result.points} pts`,
    });
  }),

  /* ---------- Configuration ---------- */

  http.get(`${BASE}/config`, async ({ request }) => {
    await networkLatency();
    const s = session(request);
    if ("denied" in s) return s.denied;
    return ok(configPayload(s.staff));
  }),

  http.post(`${BASE}/config/preview`, async ({ request }) => {
    await networkLatency(200, 400);
    const s = session(request);
    if ("denied" in s) return s.denied;
    if (!can(s.staff, "config")) return denied(s.staff, "config", "CFG");
    const body = await readBody(request);
    const values = (body["values"] ?? {}) as Record<string, unknown>;
    const r = validateConfig(values);
    const liability = allMembers().reduce(
      (t, st) => t + st.lots.reduce((u, l) => u + l.remaining, 0),
      0,
    );
    const pointValue = r.changes.find((c) => c.key === "valeurPoint");
    return ok({
      errors: r.errors,
      changes: r.changes,
      warnings: r.warnings,
      securityOff: r.securityOff,
      liability: pointValue
        ? {
            points: liability,
            beforeXof: liability * loPlusConfig.valeurPoint,
            afterXof: liability * r.next.valeurPoint,
          }
        : null,
    });
  }),

  http.put(`${BASE}/config`, async ({ request }) => {
    await networkLatency(300, 600);
    const s = session(request);
    if ("denied" in s) return s.denied;
    if (!can(s.staff, "config")) return denied(s.staff, "config", "CFG");
    const body = await readBody(request);
    const r = validateConfig((body["values"] ?? {}) as Record<string, unknown>);
    if (Object.keys(r.errors).length)
      return fail("VALIDATION_ERROR", "Corrigez les champs signalés.", r.errors);
    if (r.securityOff && body["confirmSecurityOff"] !== true)
      return fail(
        "VALIDATION_ERROR",
        "Cochez la case pour confirmer la désactivation de la sécurité.",
        {
          confirmSecurityOff: "Confirmation obligatoire.",
        },
      );
    Object.assign(loPlusConfig, r.next);
    syncConfig();
    for (const change of r.changes) {
      recordAudit(
        "config",
        `CFG.${change.key}`,
        `Configuration : ${change.label} : ${change.before} → ${change.after}`,
        change.key === "cadeauSecurite" && r.securityOff
          ? "critical"
          : SENSITIVE_KEYS.includes(change.key)
            ? "warn"
            : "info",
        s.staff.name,
      );
    }
    return ok({ applied: r.changes.length, config: configPayload(s.staff) });
  }),

  http.put(`${BASE}/config/tiers`, async ({ request }) => {
    await networkLatency(300, 600);
    const s = session(request);
    if ("denied" in s) return s.denied;
    if (!can(s.staff, "config")) return denied(s.staff, "config", "PALIERS");
    const body = await readBody(request);
    const input = Array.isArray(body["tiers"]) ? (body["tiers"] as Record<string, unknown>[]) : [];
    const fields: Record<string, string> = {};
    const rows = loyaltyTiers.map((tier, i) => {
      const row = input.find((x) => x["code"] === tier.code) ?? {};
      const minSpend =
        i === 0 ? 0 : Number(String(row["minSpendXof"] ?? tier.minSpendXof).replace(/\s/g, ""));
      const multiplier = Number(String(row["multiplier"] ?? tier.multiplier).replace(",", "."));
      if (i > 0 && (!Number.isInteger(minSpend) || minSpend < 0))
        fields[`${tier.code}.minSpendXof`] =
          `${tier.name} : le seuil doit être un nombre entier positif.`;
      if (!Number.isFinite(multiplier) || multiplier < 1 || multiplier > 5)
        fields[`${tier.code}.multiplier`] =
          `${tier.name} : le multiplicateur doit être compris entre 1 et 5.`;
      return { tier, minSpend, multiplier };
    });
    if (!Object.keys(fields).length)
      for (let i = 1; i < rows.length; i++) {
        const cur = rows[i];
        const prev = rows[i - 1];
        if (!cur || !prev) continue;
        if (cur.minSpend <= prev.minSpend)
          fields[`${cur.tier.code}.minSpendXof`] =
            `Le seuil de ${cur.tier.name} (${fcfa(cur.minSpend)}) doit être supérieur à celui de ${prev.tier.name} (${fcfa(prev.minSpend)}).`;
        if (cur.multiplier < prev.multiplier)
          fields[`${cur.tier.code}.multiplier`] =
            `Le multiplicateur de ${cur.tier.name} ne peut pas être inférieur à celui de ${prev.tier.name}.`;
      }
    if (Object.keys(fields).length)
      return fail("VALIDATION_ERROR", "Corrigez les paliers signalés.", fields);
    let changed = 0;
    for (const r of rows) {
      if (r.minSpend !== r.tier.minSpendXof || r.multiplier !== r.tier.multiplier) {
        recordAudit(
          "config",
          `PALIERS.${r.tier.code}`,
          `Configuration : palier ${r.tier.name} : seuil ${fcfa(r.tier.minSpendXof)} → ${fcfa(r.minSpend)}, multiplicateur ×${r.tier.multiplier} → ×${r.multiplier}`,
          "warn",
          s.staff.name,
        );
        r.tier.minSpendXof = r.minSpend;
        r.tier.multiplier = r.multiplier;
        r.tier.thresholdLabel =
          r.minSpend === 0
            ? "Dès l'adhésion"
            : `Dès ${r.minSpend.toLocaleString("fr-FR")} FCFA d'achats sur 12 mois`;
        changed++;
      }
    }
    return ok({ applied: changed, config: configPayload(s.staff) });
  }),

  /* ---------- Journal d'audit chaîné ---------- */

  http.get(`${BASE}/audit`, async ({ request }) => {
    await networkLatency(100, 250);
    const s = session(request);
    if ("denied" in s) return s.denied;
    if (!can(s.staff, "audit")) return denied(s.staff, "audit", "AUDIT");

    const url = new URL(request.url);
    const type = url.searchParams.get("type") || "";
    const severity = url.searchParams.get("severity") || "";
    const q = (url.searchParams.get("q") || "").toLowerCase().trim();

    let filtered = chainedAuditLog;
    if (type) filtered = filtered.filter((e) => e.type === type);
    if (severity) filtered = filtered.filter((e) => e.severity === severity);
    if (q) {
      filtered = filtered.filter(
        (e) =>
          e.message.toLowerCase().includes(q) ||
          e.ref.toLowerCase().includes(q) ||
          e.user.toLowerCase().includes(q) ||
          e.id.toLowerCase().includes(q),
      );
    }

    const verification = verifyChainIntegrity();

    return ok({
      entries: filtered,
      totalCount: chainedAuditLog.length,
      filteredCount: filtered.length,
      chainIntegrity: verification,
    });
  }),

  http.post(`${BASE}/audit/verify`, async ({ request }) => {
    await networkLatency(150, 300);
    const s = session(request);
    if ("denied" in s) return s.denied;
    if (!can(s.staff, "audit")) return denied(s.staff, "audit", "AUDIT");

    const verification = verifyChainIntegrity();
    return ok(verification);
  }),

  http.post(`${BASE}/audit/tamper`, async ({ request }) => {
    await networkLatency(100, 200);
    const s = session(request);
    if ("denied" in s) return s.denied;
    if (!can(s.staff, "audit")) return denied(s.staff, "audit", "AUDIT");

    const body = await readBody(request);
    const entryId = str(body, "id") || (chainedAuditLog.length > 2 ? chainedAuditLog[2]!.id : chainedAuditLog[0]?.id);
    if (!entryId) return fail("NOT_FOUND", "Aucune entrée disponible.");

    tamperEntry(entryId);
    return ok({ success: true, tamperedId: entryId, message: `L'entrée ${entryId} a été altérée pour simuler une tentative de fraude.` });
  }),

  /* ---------- Paiements en ligne & Rapprochement ---------- */

  http.get(`${BASE}/paiements`, async ({ request }) => {
    await networkLatency(150, 300);
    const s = session(request);
    if ("denied" in s) return s.denied;
    if (!can(s.staff, "paiements_voir")) return denied(s.staff, "paiements_voir", "PAIEMENTS");

    const url = new URL(request.url);
    const status = url.searchParams.get("status") || "";
    const provider = url.searchParams.get("provider") || "";
    const q = (url.searchParams.get("q") || "").toLowerCase().trim();

    let filtered = onlinePayments;
    if (status) filtered = filtered.filter((p) => p.status === status);
    if (provider) filtered = filtered.filter((p) => p.provider === provider);
    if (q) {
      filtered = filtered.filter(
        (p) =>
          p.transactionRef.toLowerCase().includes(q) ||
          p.customerName.toLowerCase().includes(q) ||
          p.customerPhone.includes(q) ||
          (p.orderRef && p.orderRef.toLowerCase().includes(q)),
      );
    }

    const totalVolumeXof = onlinePayments.reduce((s, p) => s + p.amountXof, 0);
    const totalFeesXof = onlinePayments.reduce((s, p) => s + p.feeXof, 0);
    const reconciledCount = onlinePayments.filter((p) => p.status === "RAPPROCHE").length;
    const pendingCount = onlinePayments.filter((p) => p.status === "A_VERIFIER").length;
    const orphanCount = onlinePayments.filter((p) => p.status === "ORPHELIN").length;

    return ok({
      payments: filtered,
      kpis: {
        totalVolumeXof,
        totalFeesXof,
        reconciledCount,
        pendingCount,
        orphanCount,
        reconciliationRate: Math.round((reconciledCount / onlinePayments.length) * 1000) / 10,
      },
    });
  }),

  http.post(`${BASE}/paiements/webhook`, async ({ request }) => {
    await networkLatency(200, 400);
    const s = session(request);
    if ("denied" in s) return s.denied;
    if (!can(s.staff, "paiement_verifier")) return denied(s.staff, "paiement_verifier", "PAIEMENT_TEST");

    const body = await readBody(request);
    const provider = (str(body, "provider") || "WAVE") as PaymentProvider;
    const customerName = str(body, "customerName") || "Client Web (Test)";
    const customerPhone = str(body, "customerPhone") || "+221 77 000 00 00";
    const orderRef = str(body, "orderRef") || undefined;
    const amountXof = Number(body["amountXof"]) || 50000;

    const payment = addIncomingPayment({
      provider,
      customerName,
      customerPhone,
      ...(orderRef ? { orderRef } : {}),
      amountXof,
    });

    return ok({ payment, message: `Paiement ${payment.id} reçu et traité.` });
  }),

  http.post(`${BASE}/paiements/rapprocher`, async ({ request }) => {
    await networkLatency(150, 300);
    const s = session(request);
    if ("denied" in s) return s.denied;
    if (!can(s.staff, "paiement_verifier")) return denied(s.staff, "paiement_verifier", "RAPPROCHEMENT");

    const body = await readBody(request);
    const paymentId = str(body, "paymentId");
    const orderRef = str(body, "orderRef");

    if (!paymentId || !orderRef) {
      return fail("VALIDATION_ERROR", "L'identifiant du paiement et la commande sont requis.");
    }

    const res = manualReconcile(paymentId, orderRef, s.staff.name);
    if (!res.success) return fail("CONFLICT", res.message);
    return ok(res);
  }),

  /* ---------- Rapports et passif financier ---------- */

  http.get(`${BASE}/rapports`, async ({ request }) => {
    await networkLatency(150, 350);
    const s = session(request);
    if ("denied" in s) return s.denied;

    const url = new URL(request.url);
    const pointVal = Number(url.searchParams.get("valeurPoint")) || loPlusConfig.valeurPoint || 100;
    const validMois = Number(url.searchParams.get("dureeValidite")) || 12;

    const data = getLoyaltyReports(pointVal, validMois);
    return ok(data);
  }),

  /* ---------- Livraisons LO+ et code SMS OTP ---------- */

  http.get(`${BASE}/livraisons`, async ({ request }) => {
    await networkLatency(100, 250);
    const s = session(request);
    if ("denied" in s) return s.denied;
    if (!can(s.staff, "livraison")) return denied(s.staff, "livraison", "LIVRAISONS");

    return ok({
      deliveries: loDeliveries,
      pendingCount: loDeliveries.filter((d) => d.status === "EN_ATTENTE_LIVRAISON").length,
      deliveredCount: loDeliveries.filter((d) => d.status === "LIVRE").length,
    });
  }),

  http.post(`${BASE}/livraisons/confirmer`, async ({ request }) => {
    await networkLatency(200, 450);
    const s = session(request);
    if ("denied" in s) return s.denied;
    if (!can(s.staff, "livraison")) return denied(s.staff, "livraison", "CONFIRMER_LIVRAISON");

    const body = await readBody(request);
    const deliveryId = str(body, "deliveryId");
    const otp = str(body, "otp");

    if (!deliveryId || !otp) {
      return fail("VALIDATION_ERROR", "Identifiant de livraison et code OTP requis.");
    }

    const res = confirmDeliveryWithOtp(deliveryId, otp, s.staff.name);
    if (!res.success) return fail("VALIDATION_ERROR", res.message);
    return ok(res);
  }),

  /* ---------- Encaissement Caisse (POS) ---------- */

  http.post(`${BASE}/caisse/encaisser`, async ({ request }) => {
    await networkLatency(200, 400);
    const s = session(request);
    if ("denied" in s) return s.denied;
    if (!can(s.staff, "pos")) return denied(s.staff, "pos", "POS");

    const body = await readBody(request);
    const totalXof = Number(body["totalXof"]) || 0;
    const points = Number(body["points"]) || 0;
    const clientName = str(body, "clientName") || "Comptant";
    const ref = `FAC-2026-${String(Math.floor(1000 + Math.random() * 9000))}`;

    appendChainedAudit(
      "caisse",
      ref,
      `Encaissement de ${totalXof.toLocaleString("fr-FR")} F pour ${clientName} (+${points} pts LO+)`,
      "info",
      s.staff.name,
    );

    return ok({ success: true, invoiceRef: ref, message: "Encaissement validé et enregistré." });
  }),

  /* ---------- Horloge de simulation (Time Travel) ---------- */

  http.get(`${BASE}/time-travel`, async () => {
    return ok(getVirtualTime());
  }),

  http.post(`${BASE}/time-travel`, async ({ request }) => {
    const body = await readBody(request);
    const hours = Number(body["hours"]) || 24;
    const res = advanceVirtualTime(hours);
    return ok(res);
  }),

  http.post(`${BASE}/time-travel/reset`, async () => {
    const res = resetVirtualTime();
    return ok({ time: res, message: "Horloge réinitialisée à l'heure normale." });
  }),
];

/* ============================================================ Assemblage des réponses */

function profilePayload(staff: StaffMember) {
  return {
    current: {
      id: staff.id,
      name: staff.name,
      role: staff.role,
      noPerso: !!staff.noPerso,
      pv: staff.pv ?? null,
    },
    rights: staff.acts,
    profiles: STAFF.map((m) => ({ id: m.id, name: m.name, role: m.role })),
    actionLabels: STAFF_ACTIONS,
    matrix: STAFF.map((m) => ({ id: m.id, acts: m.acts, noPerso: !!m.noPerso })),
    badges: {
      clients: adjustments.filter((a) => a.status === "attente").length,
      litiges: openDisputes().length,
      cadeaux: giftCards.filter((c) => c.status === "PENDING" || c.status === "FROZEN").length,
    },
  };
}

function clientRow(staff: StaffMember, profile: ClientProfile) {
  const sum = clientSummary(profile);
  const block = blockView(profile);
  const pending =
    adjustments.find((a) => a.clientId === profile.id && a.status === "attente") ?? null;
  return {
    id: profile.id,
    name: nameFor(staff, profile),
    initials: `${profile.firstName.slice(0, 1)}${profile.lastName.slice(0, 1)}`.toUpperCase(),
    cardNumber: sum.state.cardNumber,
    phone: phoneFor(staff, profile.phone),
    tierCode: sum.tier.code,
    tierName: sum.tier.name,
    points: staff.noPerso ? null : sum.points,
    pointsValueXof: staff.noPerso ? null : Math.max(0, sum.points) * loPlusConfig.valeurPoint,
    pendingPoints: sum.pendingPoints,
    expiringPoints: sum.expiringPoints,
    debtPoints: sum.state.debtPoints,
    spend12mXof: sum.state.spend12mXof,
    nextTierName: sum.progress.next?.name ?? null,
    remainingXof: sum.progress.remainingXof,
    percent: sum.progress.percent,
    lastPurchase: sum.lastPurchase,
    block,
    pendingAdjustment: pending ? { points: pending.points } : null,
    lmcare: !!profile.lmcare,
    migrated: sum.state.oldCards.length > 0,
  };
}

function clientDetail(staff: StaffMember, profile: ClientProfile) {
  const sum = clientSummary(profile);
  const state = sum.state;
  const on = today();
  const hide = !!staff.noPerso;
  return {
    ...clientRow(staff, profile),
    email: hide ? null : profile.email,
    commune: profile.commune,
    birthDate: hide ? null : profile.birthDate,
    createdAt: profile.createdAt,
    channel: { WEB: "Site web / application", ERP: "ERP LMIH (boutique)", SAV: "Centre SAV" }[
      profile.channel
    ],
    lmcareName: profile.lmcare,
    referralCode: state.referralCode,
    referredBy: state.referredBy ? maskName(staff, state.referredBy) : null,
    tier: {
      code: sum.tier.code,
      name: sum.tier.name,
      multiplier: sum.tier.multiplier,
      validity: sum.tier.pointsValidityMonths,
      birthdayVoucherXof: sum.tier.birthdayVoucherXof,
    },
    lots: hide
      ? []
      : state.lots
          .filter((l) => l.remaining > 0 && l.expiresOn >= on)
          .sort((a, b) => a.expiresOn.localeCompare(b.expiresOn))
          .map((l) => ({
            id: l.id,
            acquiredOn: l.acquiredOn,
            expiresOn: l.expiresOn,
            points: l.points,
            remaining: l.remaining,
            source: l.source,
            daysLeft: daysBetween(on, l.expiresOn),
          })),
    movements: hide ? [] : [...state.movements].reverse().slice(0, 40),
    pending: hide ? [] : state.pending,
    oldCards: state.oldCards,
    referrals: state.referrals.map((r) => ({ ...r, name: maskName(staff, r.name) })),
    badges: loyaltyBadges.map((b) => ({
      code: b.code,
      label: b.label,
      condition: b.condition,
      icon: b.icon,
      earnedOn: state.badges.find((x) => x.code === b.code)?.earnedOn ?? null,
    })),
    giftCards: giftCards
      .filter(
        (c) => c.buyerCustomerId === profile.userId || c.beneficiaryCustomerId === profile.userId,
      )
      .map((c) => ({
        ...giftSummary(staff, c),
        role: c.buyerCustomerId === profile.userId ? "achetée" : "reçue",
      })),
    adjustments: adjustments
      .filter((a) => a.clientId === profile.id)
      .map((a) => adjustmentView(staff, a)),
    rights: {
      adjust: can(staff, "adjust"),
      block: can(staff, "block"),
      gel: can(staff, "gel"),
      decide: can(staff, "litige_decide"),
      whyAdjust: can(staff, "adjust") ? null : whyNot(staff, "adjust"),
      whyBlock: can(staff, "block") ? null : whyNot(staff, "block"),
    },
    seuilAjustement: loPlusConfig.seuilAjustement,
    quatreYeux: loPlusConfig.quatreYeux,
  };
}

function adjustmentView(staff: StaffMember, a: (typeof adjustments)[number]) {
  const profile = clientById(a.clientId);
  const mine = a.by === staff.id;
  const canDecide =
    a.status === "attente" && can(staff, "adjust_appr") && !(mine && loPlusConfig.quatreYeux);
  return {
    id: a.id,
    clientId: a.clientId,
    clientName: profile ? nameFor(staff, profile) : a.clientId,
    points: a.points,
    valueXof: Math.abs(a.points) * loPlusConfig.valeurPoint,
    motif: a.motif,
    byName: staffName(a.by),
    at: a.at,
    status: a.status,
    decidedByName: a.decidedBy ? staffName(a.decidedBy) : null,
    decidedAt: a.decidedAt ?? null,
    mine,
    canDecide,
    why:
      canDecide || a.status !== "attente"
        ? null
        : !can(staff, "adjust_appr")
          ? whyNot(staff, "adjust_appr")
          : "Quatre yeux : la personne qui demande ne peut pas valider.",
  };
}

function disputeDetail(staff: StaffMember, dispute: Dispute) {
  const evidence = disputeEvidence(dispute);
  const closed = dispute.status === "fonde" || dispute.status === "rejete";
  const canDecide = !closed && can(staff, "litige_decide") && dispute.by !== staff.id;
  return {
    ...disputeSummary(staff, dispute),
    detail: staff.noPerso ? null : dispute.detail,
    declarantPhone: phoneFor(staff, dispute.declarant.phone),
    channelLabel: DISPUTE_CHANNELS[dispute.channel],
    notes: dispute.notes.map((n) => ({ ...n, byName: staffName(n.by) })),
    decision: dispute.decision
      ? { ...dispute.decision, byName: staffName(dispute.decision.by) }
      : null,
    card: evidence.card ? giftSummary(staff, evidence.card) : null,
    usage: evidence.usage
      ? {
          at: evidence.usage.date,
          amountXof: evidence.usage.amountXof,
          channel: evidence.usage.channel,
          method: evidence.usage.method ?? "code",
          terminal: evidence.usage.terminal ?? null,
          balanceAfterXof: evidence.usage.balanceAfterXof,
        }
      : null,
    clues: evidence.clues,
    trail: evidence.trail.map((e) => ({
      at: e.at,
      user: e.user,
      type: e.type,
      message: e.message,
      severity: e.severity,
    })),
    canNote: !closed && can(staff, "litige"),
    canDecide,
    whyNotDecide: closed
      ? null
      : !can(staff, "litige_decide")
        ? whyNot(staff, "litige_decide")
        : dispute.by === staff.id
          ? "Quatre yeux : la personne qui a ouvert le litige ne peut pas le trancher."
          : null,
  };
}

function cataloguePayload(staff: StaffMember) {
  return {
    canEdit: can(staff, "catalogue"),
    why: can(staff, "catalogue") ? null : whyNot(staff, "catalogue"),
    pointValueXof: loPlusConfig.valeurPoint,
    items: loyaltyCatalogue.map((item) => ({
      ...item,
      valueXof: item.points * loPlusConfig.valeurPoint,
    })),
    activeCount: activeCatalogue().length,
  };
}

function rulesPayload() {
  return {
    tiers: loyaltyTiers.map((t) => ({ ...t, color: TIER_COLORS[t.code] })),
    events: loyaltyEvents,
    cumul: loPlusConfig.cumulEvenements,
    trancheXof: loPlusConfig.tranche,
    pointValueXof: loPlusConfig.valeurPoint,
    seuilAccessoireXof: loPlusConfig.seuilAccessoire,
    delaiCreditH: loPlusConfig.delaiCreditH,
  };
}

function configPayload(staff: StaffMember) {
  return {
    canEdit: can(staff, "config"),
    why: can(staff, "config") ? null : whyNot(staff, "config"),
    groups: CONFIG_GROUPS.map((g) => ({
      title: g.title,
      items: g.items.map((item) => ({
        key: item.key,
        label: item.label,
        help: item.help,
        type: item.type,
        unit: item.unit ?? null,
        min: item.min ?? null,
        max: item.max ?? null,
        options: item.options ?? null,
        value: loPlusConfig[item.key],
      })),
    })),
    tiers: loyaltyTiers.map((t) => ({
      code: t.code,
      name: t.name,
      color: TIER_COLORS[t.code],
      minSpendXof: t.minSpendXof,
      multiplier: t.multiplier,
      validity: t.pointsValidityMonths,
      birthdayVoucherXof: t.birthdayVoucherXof,
      shipping: t.shipping,
    })),
    examples: loyaltyTiers.map((t) => {
      const r = cascadePoints({
        eligibleXof: 100000,
        carryXof: 0,
        trancheXof: loPlusConfig.tranche,
        tierMultiplier: t.multiplier,
        eventMultiplier: 1,
      });
      return {
        code: t.code,
        name: t.name,
        color: TIER_COLORS[t.code],
        points: r.points,
        valueXof: r.points * loPlusConfig.valeurPoint,
      };
    }),
  };
}

function dashboardPayload(staff: StaffMember) {
  const on = today();
  const hide = !!staff.noPerso;
  const rows = clientProfiles.map((p) => ({ p, sum: clientSummary(p) }));
  const states = rows.map((r) => r.sum.state);
  const issued = states.reduce(
    (t, st) => t + st.movements.filter((m) => m.points > 0).reduce((u, m) => u + m.points, 0),
    0,
  );
  const converted = states.reduce(
    (t, st) =>
      t + st.movements.filter((m) => m.type === "CONVERSION").reduce((u, m) => u - m.points, 0),
    0,
  );
  const expired = states.reduce(
    (t, st) =>
      t + st.movements.filter((m) => m.type === "EXPIRATION").reduce((u, m) => u - m.points, 0),
    0,
  );
  const circulation = rows.reduce((t, r) => t + Math.max(0, r.sum.points), 0);
  const pct = (a: number, b: number) => (b ? Math.round((1000 * a) / b) / 10 : 0);
  const open = openDisputes();
  const frozen = giftCards.filter((c) => c.status === "FROZEN");
  const suspended = giftCards.filter((c) => c.status === "SUSPENDED");
  const blockedClients = rows.filter((r) => r.sum.state.block);

  return {
    today: on,
    now: nowMinute(),
    masked: hide,
    kpis: {
      clients: rows.length,
      activeClients: rows.filter((r) => !r.sum.state.block).length,
      pointsInCirculation: circulation,
      liabilityXof: circulation * loPlusConfig.valeurPoint,
      pointValueXof: loPlusConfig.valeurPoint,
      conversionRate: pct(converted, issued),
      pointsConverted: converted,
      pointsIssued: issued,
      expirationRate: pct(expired, issued),
      pointsExpired: expired,
      revenueXof: rows.reduce((t, r) => t + r.sum.state.spend12mXof, 0),
    },
    tiles: {
      disputesOpen: open.length,
      disputesInstruction: open.filter((d) => d.status === "instruction").length,
      disputedXof: open.reduce((t, d) => t + d.amountXof, 0),
      frozenGiftCards: frozen.length,
      suspendedGiftCards: suspended.length,
      blockedLoyaltyCards: blockedClients.filter(
        (r) => !DEFINITIVE_BLOCKS.includes(r.sum.state.block?.type ?? "doute"),
      ).length,
      definitiveBlocks: blockedClients.filter((r) =>
        DEFINITIVE_BLOCKS.includes(r.sum.state.block?.type ?? "doute"),
      ).length,
      giftLiabilityXof: giftCardLiability(),
      giftToActivate: giftCards.filter((c) => c.status === "PENDING").length,
    },
    todo: {
      adjustments: adjustments
        .filter((a) => a.status === "attente")
        .map((a) => adjustmentView(staff, a)),
      disputes: open.sort((a, b) => a.at.localeCompare(b.at)).map((d) => disputeSummary(staff, d)),
      giftCardsToActivate: giftCards
        .filter((c) => c.status === "PENDING")
        .map((c) => giftSummary(staff, c)),
      canActivate: can(staff, "giftactivate"),
      whyActivate: can(staff, "giftactivate") ? null : whyNot(staff, "giftactivate"),
      frozenGiftCards: [...frozen, ...suspended].map((c) => ({
        ...giftSummary(staff, c),
        reason:
          c.freeze?.kind === "LITIGE"
            ? `Litige ${c.freeze.disputeId} ouvert le ${c.freeze.at.slice(8, 10)}/${c.freeze.at.slice(5, 7)}/${c.freeze.at.slice(0, 4)} · le solde n'est plus utilisable le temps de l'enquête`
            : c.freeze
              ? `${c.freeze.motif} · décision du responsable sous ${loPlusConfig.gelMaxHeures} h`
              : `${c.suspension?.motif ?? "Demande du client"} · réactivée seulement après vérification d'identité`,
      })),
      blockedCards: blockedClients.map((r) => ({
        clientId: r.p.id,
        clientName: nameFor(staff, r.p),
        cardNumber: r.sum.state.cardNumber,
        block: blockView(r.p),
      })),
      canBlock: can(staff, "block"),
      expiring: rows
        .filter((r) => r.sum.expiringPoints > 0 && r.sum.expiringOn)
        .sort((a, b) => (a.sum.expiringOn ?? "").localeCompare(b.sum.expiringOn ?? ""))
        .map((r) => ({
          clientId: r.p.id,
          clientName: nameFor(staff, r.p),
          points: r.sum.expiringPoints,
          firstDate: r.sum.expiringOn ?? on,
          days: daysBetween(on, r.sum.expiringOn ?? on),
          balance: hide ? null : r.sum.points,
        })),
      debts: rows
        .filter((r) => r.sum.state.debtPoints > 0)
        .map((r) => ({
          clientId: r.p.id,
          clientName: nameFor(staff, r.p),
          debt: r.sum.state.debtPoints,
        })),
      alerteExpirationJours: loPlusConfig.alerteExpirationJours,
      seuilAjustement: loPlusConfig.seuilAjustement,
    },
    tiers: loyaltyTiers.map((t) => {
      const inTier = rows.filter((r) => r.sum.tier.code === t.code);
      return {
        code: t.code,
        name: t.name,
        color: TIER_COLORS[t.code],
        minSpendXof: t.minSpendXof,
        clients: inTier.length,
        percent: rows.length ? Math.round((100 * inTier.length) / rows.length) : 0,
        points: hide ? null : inTier.reduce((u, r) => u + Math.max(0, r.sum.points), 0),
        validity: t.pointsValidityMonths,
        multiplier: t.multiplier,
      };
    }),
    activity: recentAudit(9),
    canAudit: can(staff, "audit"),
    shortcuts: {
      catalogue: activeCatalogue().length,
      giftLiabilityXof: giftCardLiability(),
      referralsRegistered: clientProfiles.reduce(
        (t, p) => t + memberOf(p).referrals.filter((r) => r.status === "REGISTERED").length,
        0,
      ),
    },
  };
}

/* ============================================================ Actions sur une carte cadeau */

function giftAction(
  staff: StaffMember,
  card: GiftCardRecord,
  action: string,
  body: Record<string, unknown>,
) {
  const at = nowMinute();
  const motif = str(body, "motif");
  const need = (act: StaffAction) => (can(staff, act) ? null : denied(staff, act, card.id));

  switch (action) {
    case "activate": {
      const refused = need("giftactivate");
      if (refused) return refused;
      if (card.status !== "PENDING")
        return fail("CONFLICT", "Seule une carte vendue et pas encore activée peut être activée.");
      card.status = "ACTIVE";
      card.activatedOn = today();
      card.validUntil = addMonths(today(), loPlusConfig.cadeauValiditeMois);
      recordAudit(
        "cadeau",
        card.id,
        `Carte cadeau ${card.code} activée : valable jusqu'au ${card.validUntil}`,
        "info",
        staff.name,
      );
      return null;
    }
    case "suspend": {
      if (!(can(staff, "litige") || can(staff, "giftactivate") || can(staff, "block")))
        return denied(staff, "giftactivate", card.id);
      if (card.status !== "ACTIVE" && card.status !== "PENDING")
        return fail("CONFLICT", "Carte déjà bloquée, gelée ou suspendue.");
      card.suspendedFrom = card.status;
      card.status = "SUSPENDED";
      card.suspension = { motif: motif || "Demande du client", by: staff.id, at };
      recordAudit(
        "cadeau",
        card.id,
        `Carte cadeau ${card.code} suspendue à la demande du client : ${card.suspension.motif}`,
        "warn",
        staff.name,
      );
      return null;
    }
    case "reactivate": {
      const refused = need("giftactivate");
      if (refused) return refused;
      if (card.status !== "SUSPENDED")
        return fail("CONFLICT", "La carte n'est pas suspendue à la demande du client.");
      const person = matchCardIdentity(card, str(body, "fullName"), str(body, "phoneLast4"));
      if (!person) {
        const check = registerFailedCheck(card, loPlusConfig.cadeauEssaisMax, at);
        recordAudit(
          "securite",
          card.id,
          `Réactivation refusée sur la carte cadeau ${card.code} : identité non reconnue${check.frozen ? " — carte gelée" : ""}`,
          check.frozen ? "critical" : "warn",
          staff.name,
        );
        return fail(
          check.frozen ? "FORBIDDEN" : "VALIDATION_ERROR",
          check.frozen
            ? "Contrôle échoué trop de fois : carte gelée. Le responsable doit la dégeler après appel du client."
            : `Identité non reconnue : nom et 4 derniers chiffres du téléphone de l'acheteur ou du bénéficiaire (${check.left} essai(s) restant(s)).`,
        );
      }
      card.status = card.suspendedFrom ?? "ACTIVE";
      delete card.suspendedFrom;
      delete card.suspension;
      card.failedChecks = 0;
      recordAudit(
        "cadeau",
        card.id,
        `Carte cadeau ${card.code} réactivée à la demande de ${person.name} (${person.role}) après vérification d'identité`,
        "info",
        staff.name,
      );
      return null;
    }
    case "freeze": {
      if (!(
        can(staff, "litige") ||
        can(staff, "giftactivate") ||
        can(staff, "block") ||
        can(staff, "gel")
      ))
        return denied(staff, "gel", card.id);
      if (card.status !== "ACTIVE" && card.status !== "PENDING")
        return fail("CONFLICT", "Carte déjà gelée, suspendue ou bloquée.");
      if (motif.length < 10)
        return fail("VALIDATION_ERROR", "Décrivez le doute (10 caractères minimum).", {
          motif: "10 caractères minimum.",
        });
      card.suspendedFrom = card.status;
      card.status = "FROZEN";
      card.freeze = { kind: "DOUTE", motif, by: staff.id, at };
      recordAudit(
        "securite",
        card.id,
        `Carte cadeau ${card.code} bloquée temporairement (doute) : ${motif}`,
        "warn",
        staff.name,
      );
      return null;
    }
    case "unfreeze": {
      const refused = need("litige_decide");
      if (refused) return refused;
      if (card.status !== "FROZEN" || !card.freeze)
        return fail("CONFLICT", "La carte n'est pas gelée.");
      if (card.freeze.kind === "LITIGE")
        return fail("CONFLICT", "Un litige est en cours : tranchez-le pour dégeler la carte.");
      if (motif.length < 10)
        return fail("VALIDATION_ERROR", "Motif obligatoire (10 caractères minimum).", {
          motif: "10 caractères minimum.",
        });
      card.status = card.suspendedFrom ?? "ACTIVE";
      delete card.suspendedFrom;
      delete card.freeze;
      card.failedChecks = 0;
      recordAudit(
        "securite",
        card.id,
        `Carte cadeau ${card.code} dégelée : ${motif}`,
        "warn",
        staff.name,
      );
      return null;
    }
    case "block": {
      const refused = need("block");
      if (refused) return refused;
      const type = str(body, "type");
      if (type !== "perte" && type !== "vol" && type !== "fraude")
        return fail("VALIDATION_ERROR", "Choisissez perte, vol ou fraude.", {
          type: "Type obligatoire.",
        });
      if (card.status === "CANCELLED" || card.status === "USED")
        return fail("CONFLICT", "Carte déjà bloquée ou épuisée.");
      if (motif.length < 10)
        return fail("VALIDATION_ERROR", "Motif obligatoire (10 caractères minimum).", {
          motif: "10 caractères minimum.",
        });
      if (card.freeze?.kind === "LITIGE")
        return fail(
          "CONFLICT",
          "Un litige est en cours sur cette carte : tranchez-le, avec blocage si la fraude est confirmée.",
        );
      card.status = "CANCELLED";
      delete card.freeze;
      delete card.suspension;
      delete card.suspendedFrom;
      card.block = { type, motif, by: staff.id, at };
      recordAudit(
        "cadeau",
        card.id,
        `Carte cadeau ${card.code} bloquée définitivement (${type}) : ${motif}`,
        "critical",
        staff.name,
      );
      return null;
    }
    case "reissue": {
      const refused = need("litige_decide");
      if (refused) return refused;
      if (
        card.status !== "CANCELLED" ||
        (card.block?.type !== "perte" && card.block?.type !== "vol")
      )
        return fail("CONFLICT", "Seule une carte perdue ou volée se remplace.");
      if (card.transfer) return fail("CONFLICT", "Solde déjà transféré.");
      if (card.remainingBalanceXof <= 0) return fail("CONFLICT", "Aucun solde à transférer.");
      const buyer = matchCardIdentity(card, str(body, "fullName"), str(body, "phoneLast4"), [
        "acheteur",
      ]);
      if (!buyer)
        return fail(
          "VALIDATION_ERROR",
          "Identité de l'acheteur non vérifiée (nom et 4 derniers chiffres du téléphone).",
        );
      const replacement: GiftCardRecord = {
        id: `gc-${Date.now().toString(36)}`,
        code: nextGiftCardCode(),
        amountXof: card.remainingBalanceXof,
        remainingBalanceXof: card.remainingBalanceXof,
        beneficiaryName: card.beneficiaryName,
        format: "DIGITAL",
        deliveryChannel: "SMS",
        status: "ACTIVE",
        createdAt: today(),
        activatedOn: today(),
        validUntil: card.validUntil,
        replaces: card.id,
        pv: card.pv ?? "LO",
        usages: [],
        ...(card.buyerName ? { buyerName: card.buyerName } : {}),
        ...(card.buyerPhone ? { buyerPhone: card.buyerPhone } : {}),
        ...(card.buyerCustomerId ? { buyerCustomerId: card.buyerCustomerId } : {}),
        ...(card.beneficiaryPhone ? { beneficiaryPhone: card.beneficiaryPhone } : {}),
        ...(card.beneficiaryCustomerId
          ? { beneficiaryCustomerId: card.beneficiaryCustomerId }
          : {}),
        ...(card.message ? { message: card.message } : {}),
      };
      giftCards.unshift(replacement);
      card.transfer = { toId: replacement.id, amountXof: card.remainingBalanceXof, at };
      card.replacedBy = replacement.id;
      card.remainingBalanceXof = 0;
      recordAudit(
        "cadeau",
        card.id,
        `Carte cadeau ${card.code} remplacée : ${fcfa(replacement.amountXof)} transférés sur la carte ${replacement.code} (identité de ${buyer.name} vérifiée)`,
        "warn",
        staff.name,
      );
      return null;
    }
    default:
      return fail("NOT_FOUND", "Action inconnue.");
  }
}
