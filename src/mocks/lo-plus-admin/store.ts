/**
 * Mémoire du back-office LO+ : journal, clients et cartes, ajustements de
 * points (quatre yeux), litiges. Règles reprises du moteur du prototype LMIH
 * (demanderAjustement, decisionAjustement, ouvrirLitige, trancherLitige…).
 * Aucune persistance : tout repart au rechargement.
 */

import { adminCustomersFixture } from "../fixtures/admin";
import { loyaltyTiers } from "../fixtures/loyalty";
import { giftCardById, type GiftCardRecord } from "../giftcard-store";
import { addDays, balance, expiringSoon, tierProgress } from "../loyalty-engine";
import {
  DEMO_MEMBER_USER_ID,
  blockCard,
  creditPoints,
  debitAllowingDebt,
  currentTier,
  memberFor,
  today,
  type MemberState,
} from "../loyalty-members";
import { loPlusConfig } from "../lo-plus-config";
import { can, staffName, type StaffMember } from "./staff";

/** Horodatage à la minute, sans fuseau (comme le prototype). */
export const nowMinute = () => new Date().toISOString().slice(0, 16);
const hoursAgo = (h: number) => new Date(Date.now() - h * 3_600_000).toISOString().slice(0, 16);

/**
 * Un compteur par type d'identifiant, qui démarre après les identifiants des
 * données de démonstration (AJ-0001, LIT-2026-0001) pour ne jamais les réutiliser.
 */
const COUNTER_START = { J: 0, AJ: 1, LIT: 1 } as const;
const counters: Record<keyof typeof COUNTER_START, number> = { ...COUNTER_START };
const nextNumber = (kind: keyof typeof COUNTER_START) => String(++counters[kind]).padStart(4, "0");

/* ============================================================ Journal */

export type AuditSeverity = "info" | "warn" | "critical";

export interface AuditEntry {
  id: string;
  at: string;
  user: string;
  type: string;
  ref: string;
  message: string;
  severity: AuditSeverity;
}

const auditLog: AuditEntry[] = [];

export function recordAudit(
  type: string,
  ref: string,
  message: string,
  severity: AuditSeverity = "info",
  user = "Système",
) {
  auditLog.unshift({
    id: `J-${nextNumber("J")}`,
    at: nowMinute(),
    user,
    type,
    ref,
    message,
    severity,
  });
}

export const recentAudit = (count: number) => auditLog.slice(0, count);

/* ============================================================ Clients et cartes */

export interface ClientProfile {
  id: string;
  /** Clé du compte LO+ (le client de démonstration partage celui du site). */
  userId: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  commune: string;
  birthDate: string | null;
  createdAt: string;
  channel: "WEB" | "ERP" | "SAV";
  lmcare: string | null;
}

const PROFILE_EXTRAS: Record<
  string,
  Pick<ClientProfile, "commune" | "birthDate" | "channel" | "lmcare">
> = {
  "cus-001": {
    commune: "Mermoz-Sacré-Cœur",
    birthDate: "1991-03-14",
    channel: "WEB",
    lmcare: null,
  },
  "cus-002": { commune: "Thiès", birthDate: "1985-11-02", channel: "ERP", lmcare: null },
  "cus-003": {
    commune: "Almadies",
    birthDate: "1979-09-25",
    channel: "ERP",
    lmcare: "LMCARE Premium 12 mois",
  },
  "cus-004": { commune: "Saint-Louis", birthDate: "1994-06-08", channel: "SAV", lmcare: null },
  "cus-005": { commune: "Mbour", birthDate: "1998-01-30", channel: "WEB", lmcare: null },
  "cus-006": {
    commune: "Parcelles Assainies",
    birthDate: "1988-12-17",
    channel: "ERP",
    lmcare: null,
  },
};

export const clientProfiles: ClientProfile[] = adminCustomersFixture.map((customer) => ({
  id: customer.id,
  userId: customer.id === "cus-001" ? DEMO_MEMBER_USER_ID : customer.id,
  firstName: customer.firstName,
  lastName: customer.lastName,
  email: customer.email,
  phone: customer.phone,
  createdAt: customer.createdAt,
  ...(PROFILE_EXTRAS[customer.id] ?? {
    commune: "Dakar",
    birthDate: null,
    channel: "ERP",
    lmcare: null,
  }),
}));

/**
 * Historique de démonstration d'un client du back-office : dépenses sur 12
 * mois et points de la fiche admin, répartis en deux lots (dont un qui
 * expire bientôt pour exercer les alertes).
 */
function seedClient(profile: ClientProfile, state: MemberState) {
  const customer = adminCustomersFixture.find((c) => c.id === profile.id);
  if (!customer) return;
  const d = (offset: number) => addDays(today(), offset);
  state.spend12mXof = customer.totalSpentXof;
  const soon = Math.round(customer.loyaltyPoints * 0.3);
  const later = customer.loyaltyPoints - soon;
  const validity = currentTier(state).pointsValidityMonths;
  creditPoints(state, soon, "Achat en boutique LO Multimédia", d(-340), 12, "achat");
  creditPoints(state, later, "Achats en boutique et sur le site", d(-90), validity, "achat");
  state.badges = [{ code: "PREMIER_ACHAT", earnedOn: d(-340) }];

  if (profile.id === "cus-004") {
    blockCard(state, {
      type: "doute",
      motif: "Trois achats en une heure dans deux boutiques différentes",
      by: "U3",
      at: hoursAgo(20),
    });
  }
  if (profile.id === "cus-006") {
    debitAllowingDebt(state, 250, "Retour d'un téléviseur après consommation des points", d(-6));
  }
  if (profile.id === "cus-003") {
    state.referrals = [
      { id: "par-0101", name: "Aminata B.", status: "ACTIVE", date: d(-120), points: 50 },
      { id: "par-0102", name: "Ibrahima S.", status: "ACTIVE", date: d(-45), points: 50 },
      { id: "par-0103", name: "Khady M.", status: "REGISTERED", date: d(-3), points: 0 },
    ];
    state.badges.push(
      { code: "PROMO_PLATINUM", earnedOn: d(-200) },
      { code: "LMCARE", earnedOn: d(-150) },
    );
  }
  if (profile.id === "cus-005") state.referredBy = "Fatou Ndiaye";
}

export function memberOf(profile: ClientProfile): MemberState {
  return memberFor(
    { id: profile.userId, firstName: profile.firstName, lastName: profile.lastName },
    (state) => seedClient(profile, state),
    profile.createdAt,
  );
}

export const clientById = (id: string) => clientProfiles.find((c) => c.id === id) ?? null;

export const clientByUserId = (userId: string) =>
  clientProfiles.find((c) => c.userId === userId) ?? null;

/** Résumé chiffré d'un client, calculé par le moteur. */
export function clientSummary(profile: ClientProfile) {
  const state = memberOf(profile);
  const on = today();
  const progress = tierProgress(state.spend12mXof, loyaltyTiers);
  const expiring = expiringSoon(state.lots, on, loPlusConfig.alerteExpirationJours);
  return {
    state,
    tier: progress.current,
    progress,
    points: balance(state.lots, on) - state.debtPoints,
    expiringPoints: expiring.points,
    expiringOn: expiring.firstDate,
    pendingPoints: state.pending.reduce((total, p) => total + p.points, 0),
    lastPurchase: [...state.movements].reverse().find((m) => m.type === "CREDIT")?.date ?? null,
  };
}

/* ============================================================ Ajustements (quatre yeux) */

export interface Adjustment {
  id: string;
  clientId: string;
  points: number;
  motif: string;
  by: string;
  at: string;
  status: "attente" | "valide" | "refuse";
  decidedBy?: string;
  decidedAt?: string;
}

export const adjustments: Adjustment[] = [
  {
    id: "AJ-0001",
    clientId: "cus-003",
    points: 800,
    motif: "Geste commercial : réfrigérateur livré avec 10 jours de retard",
    by: "U2",
    at: hoursAgo(26),
    status: "attente",
  },
];

type Outcome<T = undefined> =
  | { ok: true; value: T }
  | {
      ok: false;
      code: "FORBIDDEN" | "VALIDATION_ERROR" | "CONFLICT" | "NOT_FOUND";
      message: string;
    };
const refuse = (
  code: "FORBIDDEN" | "VALIDATION_ERROR" | "CONFLICT" | "NOT_FOUND",
  message: string,
) => ({ ok: false, code, message }) as const;

function applyAdjustment(
  profile: ClientProfile,
  points: number,
  motif: string,
  by: string,
  approvedBy?: string,
) {
  const state = memberOf(profile);
  const label = `Ajustement manuel : ${motif}`;
  if (points > 0)
    creditPoints(
      state,
      points,
      label,
      today(),
      currentTier(state).pointsValidityMonths,
      "ajustement",
      "ADJUSTMENT",
    );
  else debitAllowingDebt(state, -points, label, today());
  recordAudit(
    "ajustement",
    profile.id,
    `Ajustement ${points > 0 ? "+" : ""}${points} pts appliqué à ${profile.firstName} ${profile.lastName} : ${motif} (demandé par ${staffName(by)}${approvedBy ? `, validé par ${staffName(approvedBy)}` : ""})`,
    Math.abs(points) > loPlusConfig.seuilAjustement ? "warn" : "info",
    staffName(approvedBy ?? by),
  );
}

/** Ajustement manuel : appliqué tout de suite sous le seuil, sinon mis en attente d'un second valideur. */
export function requestAdjustment(
  staff: StaffMember,
  profile: ClientProfile,
  rawPoints: number,
  motif: string,
): Outcome<{ applied: boolean; adjustment: Adjustment | null }> {
  if (!can(staff, "adjust"))
    return refuse("FORBIDDEN", `Votre rôle (${staff.role}) ne permet pas d'ajuster des points.`);
  const points = Math.trunc(rawPoints);
  if (!points) return refuse("VALIDATION_ERROR", "Nombre de points nul.");
  if (motif.trim().length < 10)
    return refuse("VALIDATION_ERROR", "Motif obligatoire (10 caractères minimum).");
  if (!loPlusConfig.quatreYeux || Math.abs(points) <= loPlusConfig.seuilAjustement) {
    applyAdjustment(profile, points, motif.trim(), staff.id);
    return { ok: true, value: { applied: true, adjustment: null } };
  }
  const adjustment: Adjustment = {
    id: `AJ-${nextNumber("AJ")}`,
    clientId: profile.id,
    points,
    motif: motif.trim(),
    by: staff.id,
    at: nowMinute(),
    status: "attente",
  };
  adjustments.push(adjustment);
  recordAudit(
    "ajustement",
    adjustment.id,
    `Ajustement de ${points > 0 ? "+" : ""}${points} pts demandé pour ${profile.firstName} ${profile.lastName} : en attente d'un second regard (${adjustment.motif})`,
    "warn",
    staff.name,
  );
  return { ok: true, value: { applied: false, adjustment } };
}

export function decideAdjustment(staff: StaffMember, id: string, approve: boolean): Outcome {
  const adjustment = adjustments.find((a) => a.id === id);
  if (!adjustment || adjustment.status !== "attente")
    return refuse("NOT_FOUND", "Demande introuvable ou déjà traitée.");
  if (!can(staff, "adjust_appr"))
    return refuse("FORBIDDEN", "Votre rôle ne permet pas de valider un ajustement.");
  if (loPlusConfig.quatreYeux && adjustment.by === staff.id)
    return refuse("FORBIDDEN", "Quatre yeux : la personne qui demande ne peut pas valider.");
  const profile = clientById(adjustment.clientId);
  if (!profile) return refuse("NOT_FOUND", "Client introuvable.");
  adjustment.status = approve ? "valide" : "refuse";
  adjustment.decidedBy = staff.id;
  adjustment.decidedAt = nowMinute();
  if (approve)
    applyAdjustment(profile, adjustment.points, adjustment.motif, adjustment.by, staff.id);
  else
    recordAudit(
      "ajustement",
      adjustment.id,
      `Ajustement refusé par ${staff.name}`,
      "warn",
      staff.name,
    );
  return { ok: true, value: undefined };
}

/* ============================================================ Litiges (cahier §5.10.4) */

export const DISPUTE_MOTIFS = {
  non_utilisee: "Le client affirme ne pas avoir utilisé la carte",
  montant: "Montant débité différent de l'achat",
  doublon: "Débit en double",
  perdue: "Carte perdue ou volée : utilisation frauduleuse",
  points: "Points payés non reconnus",
  autre: "Autre motif",
} as const;
export type DisputeMotif = keyof typeof DISPUTE_MOTIFS;

export const DISPUTE_CHANNELS = {
  boutique: "En boutique",
  telephone: "Par téléphone",
  sms: "Par SMS (réponse STOP)",
  app: "Application ou site",
  sav: "Centre SAV",
  email: "Par e-mail",
} as const;
export type DisputeChannel = keyof typeof DISPUTE_CHANNELS;

export type DisputeStatus = "ouvert" | "instruction" | "fonde" | "rejete";

export interface Dispute {
  id: string;
  at: string;
  by: string;
  status: DisputeStatus;
  motif: DisputeMotif;
  detail: string;
  declarant: { name: string; phone: string };
  channel: DisputeChannel;
  giftCardId: string;
  usageId: string;
  amountXof: number;
  notes: { at: string; by: string; text: string }[];
  decision: { text: string; by: string; at: string; blocked: boolean } | null;
}

export const disputes: Dispute[] = [
  {
    id: "LIT-2026-0001",
    at: hoursAgo(44),
    by: "U3",
    status: "instruction",
    motif: "non_utilisee",
    detail:
      "Le bénéficiaire affirme n'avoir jamais fait d'achat à LO Multimédia Élite le jour où il a reçu la carte.",
    declarant: { name: "Ousmane Diallo", phone: "+221 70 655 21 08" },
    channel: "telephone",
    giftCardId: "gc-002",
    usageId: "us-101",
    amountXof: 25000,
    notes: [
      {
        at: hoursAgo(30),
        by: "U3",
        text: "Appel au bénéficiaire : il était à Thiès ce jour-là. Vidéo de la caisse EL-02 demandée à la boutique.",
      },
    ],
    decision: null,
  },
];

export const openDisputes = () =>
  disputes.filter((d) => d.status === "ouvert" || d.status === "instruction");

export function disputeEvidence(dispute: Dispute) {
  const card = giftCardById(dispute.giftCardId);
  const usage = card?.usages?.find((u) => u.id === dispute.usageId) ?? null;
  const clues: { side: "lo" | "client" | "neutre"; text: string }[] = [];
  if (card && usage) {
    clues.push(
      usage.method === "qr"
        ? {
            side: "lo",
            text: "Carte présentée par QR code dynamique (jeton valable 5 minutes) : le porteur avait la carte ou l'application en main.",
          }
        : usage.method === "app"
          ? {
              side: "lo",
              text: "Utilisée depuis l'application ou le site avec le code de la carte.",
            }
          : {
              side: "neutre",
              text: "Code saisi au clavier : le porteur connaissait le code, sans preuve de présence de la carte.",
            },
    );
    clues.push({
      side: "neutre",
      text: `Utilisation au point de vente ${usage.channel}, terminal ${usage.terminal ?? "inconnu"}, le ${usage.date.slice(0, 10)} à ${usage.date.slice(11, 16) || "—"}.`,
    });
    if (card.activatedOn && usage.date.slice(0, 10) === card.activatedOn)
      clues.push({
        side: "client",
        text: "Utilisée le jour même de l'activation : à vérifier avec le bénéficiaire.",
      });
    const sameDay = (card.usages ?? []).filter(
      (u) => u.date.slice(0, 10) === usage.date.slice(0, 10),
    ).length;
    if (sameDay > 1)
      clues.push({
        side: "client",
        text: "Plusieurs utilisations le même jour : possible débit en double.",
      });
  }
  const trail = recentAudit(500).filter(
    (e) => e.ref === dispute.id || e.ref === dispute.giftCardId,
  );
  return { card, usage, clues, trail };
}

export function openDispute(
  staff: StaffMember,
  input: {
    giftCardId: string;
    usageId: string;
    motif: string;
    detail: string;
    declarantName: string;
    declarantPhone: string;
    channel: string;
  },
): Outcome<Dispute> {
  if (!can(staff, "litige"))
    return refuse("FORBIDDEN", "Votre rôle ne permet pas d'ouvrir un litige.");
  const card = giftCardById(input.giftCardId);
  const usage = card?.usages?.find((u) => u.id === input.usageId);
  if (!card || !usage)
    return refuse("VALIDATION_ERROR", "Choisissez l'utilisation contestée de la carte.");
  if (!input.declarantName.trim())
    return refuse("VALIDATION_ERROR", "Indiquez qui conteste (nom du client).");
  if (input.detail.trim().length < 10)
    return refuse("VALIDATION_ERROR", "Décrivez la contestation (10 caractères minimum).");
  if (openDisputes().some((d) => d.giftCardId === card.id && d.usageId === usage.id))
    return refuse("CONFLICT", "Un litige est déjà ouvert sur cette utilisation.");
  const motif = (input.motif in DISPUTE_MOTIFS ? input.motif : "non_utilisee") as DisputeMotif;
  const channel = (
    input.channel in DISPUTE_CHANNELS ? input.channel : "boutique"
  ) as DisputeChannel;
  const dispute: Dispute = {
    id: `LIT-${today().slice(0, 4)}-${nextNumber("LIT")}`,
    at: nowMinute(),
    by: staff.id,
    status: "ouvert",
    motif,
    detail: input.detail.trim(),
    declarant: { name: input.declarantName.trim(), phone: input.declarantPhone.trim() },
    channel,
    giftCardId: card.id,
    usageId: usage.id,
    amountXof: usage.amountXof,
    notes: [],
    decision: null,
  };
  disputes.push(dispute);
  usage.disputeId = dispute.id;
  freezeForDispute(card, dispute, staff);
  recordAudit(
    "litige",
    dispute.id,
    `Litige ouvert sur la carte cadeau ${card.code} (${usage.amountXof.toLocaleString("fr-FR")} F) : ${DISPUTE_MOTIFS[motif]}. Déclarant : ${dispute.declarant.name}. Carte gelée le temps de l'enquête.`,
    "warn",
    staff.name,
  );
  return { ok: true, value: dispute };
}

function freezeForDispute(card: GiftCardRecord, dispute: Dispute, staff: StaffMember) {
  if (card.status === "ACTIVE" || card.status === "PENDING") card.suspendedFrom = card.status;
  if (card.status !== "CANCELLED") {
    card.status = "FROZEN";
    card.freeze = {
      kind: "LITIGE",
      disputeId: dispute.id,
      motif: `Litige ${dispute.id} en cours`,
      by: staff.id,
      at: nowMinute(),
    };
  }
}

export function noteDispute(staff: StaffMember, id: string, text: string): Outcome {
  const dispute = disputes.find((d) => d.id === id);
  if (!dispute) return refuse("NOT_FOUND", "Litige introuvable.");
  if (!can(staff, "litige"))
    return refuse("FORBIDDEN", "Votre rôle ne permet pas de noter une enquête.");
  if (!text.trim()) return refuse("VALIDATION_ERROR", "Note vide.");
  if (dispute.status !== "ouvert" && dispute.status !== "instruction")
    return refuse("CONFLICT", "Litige déjà clos.");
  dispute.notes.push({ at: nowMinute(), by: staff.id, text: text.trim() });
  if (dispute.status === "ouvert") dispute.status = "instruction";
  recordAudit(
    "litige",
    dispute.id,
    `Litige ${dispute.id} : élément d'enquête ajouté : ${text.trim().slice(0, 120)}`,
    "info",
    staff.name,
  );
  return { ok: true, value: undefined };
}

/** Décision à quatre yeux : fondé (recrédit, blocage éventuel) ou rejeté. */
export function decideDispute(
  staff: StaffMember,
  id: string,
  decision: "fonde" | "rejete",
  text: string,
  blockCardToo: boolean,
): Outcome {
  const dispute = disputes.find((d) => d.id === id);
  if (!dispute) return refuse("NOT_FOUND", "Litige introuvable.");
  if (!can(staff, "litige_decide"))
    return refuse("FORBIDDEN", "Votre rôle ne permet pas de trancher un litige.");
  if (dispute.by === staff.id)
    return refuse(
      "FORBIDDEN",
      "Quatre yeux : la personne qui a ouvert le litige ne peut pas le trancher.",
    );
  if (dispute.status !== "ouvert" && dispute.status !== "instruction")
    return refuse("CONFLICT", "Litige déjà clos.");
  if (text.trim().length < 10)
    return refuse("VALIDATION_ERROR", "Motif de la décision obligatoire (10 caractères minimum).");

  const card = giftCardById(dispute.giftCardId);
  if (card) {
    const stillFrozen = card.status === "FROZEN" && card.freeze?.disputeId === dispute.id;
    if (decision === "fonde") {
      card.remainingBalanceXof = Math.min(
        card.amountXof,
        card.remainingBalanceXof + dispute.amountXof,
      );
    }
    if (stillFrozen) {
      delete card.freeze;
      card.status = card.remainingBalanceXof > 0 ? (card.suspendedFrom ?? "ACTIVE") : "USED";
      delete card.suspendedFrom;
    }
    if (decision === "fonde" && blockCardToo) {
      card.status = "CANCELLED";
      card.block = {
        type: "fraude",
        motif: `Utilisation frauduleuse reconnue (litige ${dispute.id})`,
        by: staff.id,
        at: nowMinute(),
      };
    }
  }
  dispute.status = decision;
  dispute.decision = {
    text: text.trim(),
    by: staff.id,
    at: nowMinute(),
    blocked: decision === "fonde" && blockCardToo,
  };
  recordAudit(
    "litige",
    dispute.id,
    `Litige ${dispute.id} ${decision === "fonde" ? `FONDÉ : ${dispute.amountXof.toLocaleString("fr-FR")} F recrédités sur la carte${blockCardToo ? " (carte bloquée)" : ""}` : "REJETÉ : utilisation confirmée"} — ${text.trim().slice(0, 140)}`,
    decision === "fonde" ? "warn" : "info",
    staff.name,
  );
  return { ok: true, value: undefined };
}

/* ============================================================ Amorçage du journal */

recordAudit(
  "carte",
  "cus-004",
  "Carte bloquée (temporaire) : trois achats en une heure dans deux boutiques différentes",
  "warn",
  "Pape Mbaye",
);
recordAudit(
  "cadeau",
  "gc-008",
  "Carte cadeau LO-GC-2587 bloquée définitivement (volée) : sac volé au marché Sandaga",
  "critical",
  "Awa Sarr",
);
recordAudit(
  "litige",
  "LIT-2026-0001",
  "Litige ouvert sur la carte cadeau LO-GC-7734 (25 000 F) : le client affirme ne pas avoir utilisé la carte",
  "warn",
  "Pape Mbaye",
);
recordAudit(
  "cadeau",
  "gc-007",
  "Carte cadeau LO-GC-6045 suspendue à la demande du client",
  "warn",
  "Pape Mbaye",
);
recordAudit(
  "ajustement",
  "AJ-0001",
  "Ajustement de +800 pts demandé pour Fatou Ndiaye : en attente d'un second regard",
  "warn",
  "Awa Sarr",
);

/* ============================================================ Réinitialisation (tests) */

const SEED = {
  adjustments: structuredClone(adjustments),
  disputes: structuredClone(disputes),
  audit: structuredClone(auditLog),
};

export function resetBackOffice() {
  adjustments.splice(0, adjustments.length, ...structuredClone(SEED.adjustments));
  disputes.splice(0, disputes.length, ...structuredClone(SEED.disputes));
  auditLog.splice(0, auditLog.length, ...structuredClone(SEED.audit));
  Object.assign(counters, COUNTER_START);
}
