/**
 * Comptes LO+ des clients de la session mockée (aucune persistance).
 *
 * Toute règle métier passe par `loyalty-engine.ts` ; ce module ne fait que
 * tenir l'état et assembler les réponses du contrat.
 */

import type {
  LoyaltyChallenges,
  LoyaltyExchange,
  LoyaltyHistory,
  LoyaltyMember,
  LoyaltyMovement,
  LoyaltyMovementType,
  LoyaltyPendingCredit,
  LoyaltyQrToken,
  LoyaltyReferral,
  LoyaltyReferrals,
  LoyaltyShareNetwork,
  LoyaltyVoucher,
} from "@/domains/loyalty/types";
import { LOYALTY_SHARE_NETWORKS } from "@/domains/loyalty/types";

import {
  activeCatalogue,
  loyaltyBadges,
  loyaltyCatalogue,
  loyaltyChallengeDefs,
  loyaltyEngineConfig,
  loyaltyRules,
  loyaltyTiers,
  type LoyaltyBadgeCode,
  type LoyaltyChallengeCode,
} from "./fixtures/loyalty";
import {
  addDays,
  addMonths,
  balance,
  cardNumberFromBody,
  debitFifo,
  expiringSoon,
  isoDay,
  tierProgress,
  type PointLot,
} from "./loyalty-engine";

/** Compte de démonstration (fixtures/customer.ts) : Awa Diop. */
export const DEMO_MEMBER_USER_ID = "c1f0a6d2-3c2b-4b9f-9c11-2f6a1d0e7a01";

export interface MemberIdentity {
  id: string;
  firstName: string;
  lastName: string;
}

/** Blocage de la carte de fidélité (cahier §5.7) : trois situations à ne jamais confondre. */
export type CardBlockType = "doute" | "demande_client" | "perte" | "vol" | "fraude";

export interface CardBlock {
  type: CardBlockType;
  motif: string;
  by: string;
  at: string;
}

export const DEFINITIVE_BLOCKS: CardBlockType[] = ["perte", "vol", "fraude"];

export interface MemberState {
  userId: string;
  cardNumber: string;
  /** Toujours cohérent avec `block` : BLOCKED dès qu'un blocage existe. */
  cardStatus: "ACTIVE" | "BLOCKED";
  block: CardBlock | null;
  /** Numéros remplacés par une migration : solde et historique suivent le client. */
  oldCards: { number: string; until: string; motif: string }[];
  memberSince: string;
  spend12mXof: number;
  lots: PointLot[];
  /** Ordre chronologique. */
  movements: LoyaltyMovement[];
  pending: LoyaltyPendingCredit[];
  debtPoints: number;
  /** Reliquat éligible reporté sur l'achat suivant (< une tranche, cahier §5.3). */
  carryXof: number;
  referralCode: string;
  referrals: LoyaltyReferral[];
  referredBy: string | null;
  shares: { network: LoyaltyShareNetwork; on: string }[];
  badges: { code: LoyaltyBadgeCode; earnedOn: string }[];
  challengeProgress: Record<LoyaltyChallengeCode, number>;
  conversions: number;
  qrTokens: Map<string, string>;
}

const members = new Map<string, MemberState>();
let sequence = 0;

export const today = () => isoDay(new Date());
/** Libellé de date lisible, pour les textes stockés côté serveur. */
const dateFr = (iso: string) =>
  new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "long", timeZone: "UTC" }).format(
    new Date(`${iso}T00:00:00Z`),
  );
const nextId = (prefix: string) => `${prefix}-${(++sequence).toString(36).padStart(4, "0")}`;

/* ---------- Écritures (toujours via le moteur) ---------- */

function recordMovement(
  state: MemberState,
  on: string,
  type: LoyaltyMovementType,
  label: string,
  points: number,
) {
  state.movements.push({
    id: nextId("mv"),
    date: on,
    type,
    label,
    points,
    balanceAfter: balance(state.lots, on),
  });
}

/**
 * Crédite un lot de points. Une dette éventuelle (retour après consommation,
 * ajustement négatif) est d'abord apurée par ce crédit (cahier §5.5).
 */
export function creditPoints(
  state: MemberState,
  points: number,
  label: string,
  on: string,
  validityMonths: number,
  source: string,
  type: LoyaltyMovementType = "CREDIT",
) {
  if (points <= 0) return;
  const repaid = Math.min(state.debtPoints, points);
  state.debtPoints -= repaid;
  state.lots.push({
    id: nextId("lot"),
    points,
    remaining: points - repaid,
    acquiredOn: on,
    expiresOn: addMonths(on, validityMonths),
    source,
  });
  recordMovement(
    state,
    on,
    type,
    repaid ? `${label} (dont ${repaid} pts de dette apurée)` : label,
    points,
  );
}

/**
 * Retire des points même au-delà du solde : le reste devient une dette,
 * apurée par les prochains crédits (ajustement négatif, retour produit).
 */
export function debitAllowingDebt(state: MemberState, points: number, label: string, on: string) {
  const available = balance(state.lots, on);
  const fromLots = Math.min(available, points);
  if (fromLots > 0) debitFifo(state.lots, fromLots, on);
  state.debtPoints += points - fromLots;
  recordMovement(state, on, "ADJUSTMENT", label, -points);
}

function debitPoints(
  state: MemberState,
  points: number,
  label: string,
  on: string,
  type: LoyaltyMovementType,
): boolean {
  if (!debitFifo(state.lots, points, on)) return false;
  recordMovement(state, on, type, label, -points);
  return true;
}

/**
 * Paiement d'une commande en points (cahier §5.4) : débit immédiat, les
 * points qui expirent le plus tôt d'abord. Refuse si le solde a changé.
 */
export function payWithPoints(state: MemberState, points: number, label: string): boolean {
  return debitPoints(state, points, label, today(), "DEBIT");
}

/** Crédit différé d'une commande en ligne (délai de rétractation, delaiCreditH). */
export function addPendingCredit(state: MemberState, label: string, points: number, creditOn: string) {
  if (points <= 0) return;
  state.pending.push({ id: nextId("att"), label, points, creditOn });
}

export function currentTier(state: MemberState) {
  return tierProgress(state.spend12mXof, loyaltyTiers).current;
}

/* ---------- Création des comptes ---------- */

function referralCodeFor(identity: MemberIdentity) {
  const letters = identity.firstName
    .normalize("NFD")
    .replace(/[^A-Za-z]/g, "")
    .toUpperCase()
    .slice(0, 4)
    .padEnd(3, "X");
  const digits = [...identity.id].reduce((acc, ch) => (acc * 31 + ch.charCodeAt(0)) % 10000, 7);
  return `${letters}-${String(digits).padStart(4, "0")}`;
}

function cardBodyFor(userId: string) {
  const hash = [...userId].reduce((acc, ch) => (acc * 131 + ch.charCodeAt(0)) % 1e7, 17);
  return `4052${String(hash).padStart(7, "0")}`;
}

function emptyState(identity: MemberIdentity, since: string): MemberState {
  return {
    userId: identity.id,
    cardNumber: cardNumberFromBody(cardBodyFor(identity.id)),
    cardStatus: "ACTIVE",
    block: null,
    oldCards: [],
    memberSince: since,
    spend12mXof: 0,
    lots: [],
    movements: [],
    pending: [],
    debtPoints: 0,
    carryXof: 0,
    referralCode: referralCodeFor(identity),
    referrals: [],
    referredBy: null,
    shares: [],
    badges: [],
    challengeProgress: { CATS3: 0, FILLEUL1: 0, CONV1: 0, LMCARE: 0, DEP500: 0 },
    conversions: 0,
    qrTokens: new Map(),
  };
}

/**
 * Compte de démonstration, daté par rapport à aujourd'hui pour que les
 * alertes (points qui expirent, crédit en attente) restent visibles.
 */
function seedDemo(identity: MemberIdentity): MemberState {
  const d = (offset: number) => addDays(today(), offset);
  const state = emptyState(identity, d(-400));
  state.cardNumber = cardNumberFromBody("40521800321");
  state.spend12mXof = 2_450_000;
  state.referralCode = "AWA-7K21";

  creditPoints(state, 120, "Achat en boutique LO Multimédia Élite", d(-340), 12, "achat");
  creditPoints(state, 5, "Badge « Premier achat »", d(-339), 12, "badge");
  creditPoints(state, 180, "Achat sur le site", d(-200), 12, "achat");
  debitPoints(state, 65, "Échange : Coque de protection smartphone", d(-150), "CONVERSION");
  state.conversions = 1;
  creditPoints(state, 10, "Défi réussi : première conversion", d(-150), 12, "defi");
  creditPoints(state, 15, "Badge « Streak 3 mois »", d(-95), 12, "badge");
  creditPoints(state, 96, "Achat en boutique LO Multimédia Prestige", d(-60), 12, "achat");
  creditPoints(state, 10, "Badge « Promotion Bleu → Silver »", d(-60), 12, "badge");
  creditPoints(state, 50, "Parrainage : premier achat de Fatou S.", d(-40), 12, "parrainage");
  creditPoints(state, 36, "Achat sur le site", d(-12), 12, "achat");

  state.pending.push({
    id: "att-0001",
    label: `Commande en ligne du ${dateFr(d(-1))}`,
    points: 30,
    creditOn: d(1),
  });
  state.badges = [
    { code: "PREMIER_ACHAT", earnedOn: d(-339) },
    { code: "STREAK_3", earnedOn: d(-95) },
    { code: "PROMO_SILVER", earnedOn: d(-60) },
  ];
  state.referrals = [
    { id: "par-0001", name: "Fatou S.", status: "ACTIVE", date: d(-40), points: 50 },
    { id: "par-0002", name: "Moussa D.", status: "REGISTERED", date: d(-8), points: 0 },
  ];
  state.challengeProgress = { CATS3: 2, FILLEUL1: 1, CONV1: 1, LMCARE: 0, DEP500: 185_000 };
  return state;
}

/**
 * Compte LO+ d'un client, créé à la première demande. `seed` permet au
 * back-office de donner un historique aux clients de démonstration.
 */
export function memberFor(
  identity: MemberIdentity,
  seed?: (state: MemberState) => void,
  since?: string,
): MemberState {
  let state = members.get(identity.id);
  if (!state) {
    if (identity.id === DEMO_MEMBER_USER_ID) state = seedDemo(identity);
    else {
      state = emptyState(identity, since ?? today());
      seed?.(state);
    }
    members.set(identity.id, state);
  }
  return state;
}

/** Tous les comptes déjà ouverts pendant la session. */
export function allMembers() {
  return [...members.values()];
}

/* ---------- Cycle de vie de la carte (cahier §5.7) ---------- */

export function blockCard(state: MemberState, block: CardBlock) {
  state.block = block;
  state.cardStatus = "BLOCKED";
}

export function unblockCard(state: MemberState) {
  state.block = null;
  state.cardStatus = "ACTIVE";
}

/** Nouvelle carte : le solde et l'historique restent rattachés au client. */
export function migrateCard(state: MemberState, motif: string, on: string) {
  const old = state.cardNumber;
  let body = "";
  do body = `4052${String(Math.floor(Math.random() * 1e7)).padStart(7, "0")}`;
  while (cardNumberFromBody(body) === old);
  state.oldCards.push({ number: old, until: on, motif });
  state.cardNumber = cardNumberFromBody(body);
  unblockCard(state);
  return { old, current: state.cardNumber };
}

/** Réinitialisation pour les tests. */
export function resetMembers() {
  members.clear();
  sequence = 0;
}

/* ---------- Réponses du contrat ---------- */

export function memberPayload(state: MemberState, identity: MemberIdentity): LoyaltyMember {
  const on = today();
  const progress = tierProgress(state.spend12mXof, loyaltyTiers);
  const tier = progress.current;
  const points = balance(state.lots, on);
  const expiring = expiringSoon(state.lots, on, loyaltyEngineConfig.expiryAlertDays);
  return {
    cardNumber: state.cardNumber,
    firstName: identity.firstName,
    memberName: `${identity.firstName} ${identity.lastName}`.trim(),
    cardStatus: state.cardStatus,
    memberSince: state.memberSince,
    tier: {
      code: tier.code,
      name: tier.name,
      multiplier: tier.multiplier,
      pointsValidityMonths: tier.pointsValidityMonths,
      birthdayVoucherXof: tier.birthdayVoucherXof,
      shipping: tier.shipping,
      sav: tier.sav,
    },
    points,
    pointsValueXof: points * loyaltyRules.pointValueXof,
    pendingPoints: state.pending.reduce((total, p) => total + p.points, 0),
    expiringPoints: expiring.points,
    expiringOn: expiring.firstDate,
    debtPoints: state.debtPoints,
    progress: {
      spend12mXof: state.spend12mXof,
      nextTierName: progress.next?.name ?? null,
      remainingXof: progress.remainingXof,
      percent: progress.percent,
    },
  };
}

export function historyPayload(state: MemberState): LoyaltyHistory {
  return {
    pending: [...state.pending],
    movements: [...state.movements].reverse().slice(0, 50),
  };
}

export function exchangePayload(state: MemberState): LoyaltyExchange {
  const points = balance(state.lots, today());
  return {
    points,
    pointValueXof: loyaltyRules.pointValueXof,
    items: activeCatalogue().map((item) => {
      let reason: string | null = null;
      if (state.cardStatus !== "ACTIVE") reason = "Carte bloquée";
      else if (item.stock !== null && item.stock <= 0) reason = "Épuisé";
      else if (points < item.points) reason = `Il vous manque ${item.points - points} points`;
      return {
        ...item,
        valueXof: item.points * loyaltyRules.pointValueXof,
        available: reason === null,
        unavailableReason: reason,
      };
    }),
  };
}

export type ConversionOutcome =
  | { ok: true; voucher: LoyaltyVoucher }
  | {
      ok: false;
      code: "NOT_FOUND" | "VALIDATION_ERROR" | "CONFLICT" | "FORBIDDEN";
      message: string;
    };

function voucherCode() {
  const part = () => Math.random().toString(36).slice(2, 6).toUpperCase().padEnd(4, "0");
  return `BON-${part()}-${part()}`;
}

/** Échange de points contre un article du catalogue (débit FIFO, §5.5). */
export function convertPoints(
  state: MemberState,
  rewardId: string,
  requestedPoints: number | undefined,
): ConversionOutcome {
  const item = loyaltyCatalogue.find((entry) => entry.id === rewardId && entry.active);
  if (!item) return { ok: false, code: "NOT_FOUND", message: "Cet article n'est plus proposé." };
  if (state.cardStatus !== "ACTIVE")
    return { ok: false, code: "FORBIDDEN", message: "Carte bloquée : échange impossible." };
  if (item.stock !== null && item.stock <= 0)
    return { ok: false, code: "CONFLICT", message: "Cet article est épuisé." };

  let points = item.points;
  if (item.freeValue) {
    if (
      requestedPoints === undefined ||
      !Number.isInteger(requestedPoints) ||
      requestedPoints < item.points
    )
      return {
        ok: false,
        code: "VALIDATION_ERROR",
        message: `Minimum ${item.points} points pour un bon d'achat.`,
      };
    points = requestedPoints;
  }

  const on = today();
  if (!debitPoints(state, points, `Échange : ${item.title}`, on, "CONVERSION"))
    return { ok: false, code: "CONFLICT", message: "Solde de points insuffisant." };
  if (item.stock !== null) item.stock -= 1;

  state.conversions += 1;
  state.challengeProgress.CONV1 = state.conversions;
  if (state.conversions === 1) {
    creditPoints(
      state,
      10,
      "Défi réussi : première conversion",
      on,
      currentTier(state).pointsValidityMonths,
      "defi",
    );
  }

  return {
    ok: true,
    voucher: {
      code: voucherCode(),
      title: item.freeValue
        ? `${item.title} de ${(points * loyaltyRules.pointValueXof).toLocaleString("fr-FR")} FCFA`
        : item.title,
      valueXof: points * loyaltyRules.pointValueXof,
      pointsUsed: points,
      newBalance: balance(state.lots, on),
      expiresOn: item.freeValue ? addMonths(on, loyaltyEngineConfig.voucherValidityMonths) : null,
    },
  };
}

const monthOf = (iso: string) => iso.slice(0, 7);

export function referralsPayload(state: MemberState): LoyaltyReferrals {
  const month = monthOf(today());
  return {
    code: state.referralCode,
    referrerPoints: loyaltyRules.referrerPoints,
    refereePoints: loyaltyRules.refereePoints,
    minPurchaseXof: loyaltyRules.referralMinPurchaseXof,
    sharePoints: loyaltyEngineConfig.sharePoints,
    shares: LOYALTY_SHARE_NETWORKS.map((network) => ({
      network,
      doneThisMonth: state.shares.some((s) => s.network === network && monthOf(s.on) === month),
    })),
    referrals: [...state.referrals],
    referredBy: state.referredBy,
  };
}

/** Partage du code : +5 points par réseau et par mois (bonPartage). */
export function shareCode(
  state: MemberState,
  network: string,
): { ok: true } | { ok: false; message: string } {
  const known = LOYALTY_SHARE_NETWORKS.find((n) => n === network);
  if (!known) return { ok: false, message: "Réseau social inconnu." };
  const on = today();
  if (state.shares.some((s) => s.network === known && monthOf(s.on) === monthOf(on)))
    return { ok: false, message: `Vous avez déjà partagé votre code sur ${known} ce mois-ci.` };
  state.shares.push({ network: known, on });
  creditPoints(
    state,
    loyaltyEngineConfig.sharePoints,
    `Partage du code de parrainage sur ${known}`,
    on,
    currentTier(state).pointsValidityMonths,
    "partage",
  );
  return { ok: true };
}

export function challengesPayload(state: MemberState): LoyaltyChallenges {
  const fcfa = (n: number) => `${n.toLocaleString("fr-FR")} FCFA`;
  return {
    challenges: loyaltyChallengeDefs.map((def) => {
      const value = state.challengeProgress[def.code];
      const shown = Math.min(value, def.target);
      return {
        code: def.code,
        label: def.label,
        reward: def.reward,
        frequency: def.frequency,
        done: value >= def.target,
        percent: Math.min(100, Math.floor((100 * value) / def.target)),
        progressLabel:
          def.unit === "FCFA"
            ? `${fcfa(shown)} sur ${fcfa(def.target)}`
            : `${shown} sur ${def.target} ${def.unit}`,
      };
    }),
    badges: loyaltyBadges.map((badge) => ({
      code: badge.code,
      label: badge.label,
      condition: badge.condition,
      points: badge.points,
      icon: badge.icon,
      earnedOn: state.badges.find((b) => b.code === badge.code)?.earnedOn ?? null,
    })),
  };
}

/**
 * Jeton de QR dynamique : opaque, aléatoire, conservé côté serveur avec son
 * échéance. En production il sera signé par NestJS (cahier §9.3) ; la clé ne
 * transite jamais vers le navigateur.
 */
export function issueQrToken(state: MemberState): LoyaltyQrToken {
  const bytes = new Uint8Array(24);
  crypto.getRandomValues(bytes);
  const body = btoa(String.fromCharCode(...bytes))
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");
  const issued = new Date();
  const expires = new Date(issued.getTime() + loyaltyEngineConfig.qrValidityMinutes * 60_000);
  const token = `LOPLUS1.${body}`;
  state.qrTokens.set(token, expires.toISOString());
  return {
    token,
    issuedAt: issued.toISOString(),
    expiresAt: expires.toISOString(),
    validityMinutes: loyaltyEngineConfig.qrValidityMinutes,
  };
}
