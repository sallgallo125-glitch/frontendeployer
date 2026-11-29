/**
 * Moteur du programme LO+ — règles du cahier des charges LMIH v1.0.
 *
 * Fonctions pures, sans état ni accès réseau : elles deviendront le service
 * NestJS au mois 2. Aucun composant React ne doit reproduire ces calculs.
 */

import type { LoyaltyTierCode } from "@/domains/loyalty/types";

export interface EngineTier {
  code: LoyaltyTierCode;
  name: string;
  minSpendXof: number;
  multiplier: number;
  pointsValidityMonths: number;
}

/** Lot de points : chaque crédit a sa propre date d'expiration (§5.5). */
export interface PointLot {
  id: string;
  points: number;
  remaining: number;
  acquiredOn: string;
  expiresOn: string;
  source: string;
}

/* ---------- Dates (ISO AAAA-MM-JJ, sans fuseau) ---------- */

export function isoDay(date: Date): string {
  return date.toISOString().slice(0, 10);
}

export function addDays(iso: string, days: number): string {
  const d = new Date(`${iso}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return isoDay(d);
}

export function addMonths(iso: string, months: number): string {
  const d = new Date(`${iso}T00:00:00Z`);
  d.setUTCMonth(d.getUTCMonth() + months);
  return isoDay(d);
}

export function daysBetween(fromIso: string, toIso: string): number {
  const from = Date.parse(`${fromIso}T00:00:00Z`);
  const to = Date.parse(`${toIso}T00:00:00Z`);
  return Math.round((to - from) / 86_400_000);
}

/* ---------- Carte : 12 chiffres avec clé de Luhn (§5.7) ---------- */

export function luhnCheckDigit(body: string): number {
  let sum = 0;
  // La clé sera ajoutée à droite : on double un chiffre sur deux en partant du dernier.
  for (let i = 0; i < body.length; i++) {
    let digit = Number(body[body.length - 1 - i]);
    if (i % 2 === 0) {
      digit *= 2;
      if (digit > 9) digit -= 9;
    }
    sum += digit;
  }
  return (10 - (sum % 10)) % 10;
}

export function isValidCardNumber(value: string): boolean {
  const digits = value.replace(/\s/g, "");
  if (!/^\d{12}$/.test(digits)) return false;
  return luhnCheckDigit(digits.slice(0, 11)) === Number(digits[11]);
}

/** Numéro formaté « 4052 1800 3217 » à partir d'un corps de 11 chiffres. */
export function cardNumberFromBody(body11: string): string {
  const digits = `${body11}${luhnCheckDigit(body11)}`;
  return `${digits.slice(0, 4)} ${digits.slice(4, 8)} ${digits.slice(8, 12)}`;
}

/* ---------- Paliers (§5.2) ---------- */

function sortedTiers<T extends EngineTier>(tiers: T[]): T[] {
  return [...tiers].sort((a, b) => a.minSpendXof - b.minSpendXof);
}

/** Palier correspondant à un total d'achats éligibles sur 12 mois. */
export function tierForSpend<T extends EngineTier>(spendXof: number, tiers: T[]): T {
  const ordered = sortedTiers(tiers);
  const first = ordered[0];
  if (!first) throw new Error("Aucun palier configuré");
  return ordered.reduce((current, tier) => (spendXof >= tier.minSpendXof ? tier : current), first);
}

export interface TierProgress<T extends EngineTier> {
  current: T;
  next: T | null;
  remainingXof: number;
  /** Avancement vers le palier suivant, de 0 à 100. */
  percent: number;
}

export function tierProgress<T extends EngineTier>(spendXof: number, tiers: T[]): TierProgress<T> {
  const ordered = sortedTiers(tiers);
  const current = tierForSpend(spendXof, ordered);
  const next = ordered.find((tier) => tier.minSpendXof > current.minSpendXof) ?? null;
  if (!next) return { current, next: null, remainingXof: 0, percent: 100 };
  const span = next.minSpendXof - current.minSpendXof;
  const done = Math.max(0, spendXof - current.minSpendXof);
  return {
    current,
    next,
    remainingXof: Math.max(0, next.minSpendXof - spendXof),
    percent: Math.min(100, Math.floor((done / span) * 100)),
  };
}

/* ---------- Cascade de calcul (§5.3) ---------- */

export interface CascadeInput {
  /** Montant éligible de la facture, exclusions déjà retirées. */
  eligibleXof: number;
  /** Reliquat éligible reporté des factures précédentes (< une tranche). */
  carryXof: number;
  trancheXof: number;
  tierMultiplier: number;
  /** Meilleur multiplicateur d'événement (1 si aucun). */
  eventMultiplier: number;
}

export interface CascadeResult {
  points: number;
  basePoints: number;
  carryXof: number;
}

export function cascadePoints(input: CascadeInput): CascadeResult {
  const cumul = input.carryXof + Math.max(0, input.eligibleXof);
  const basePoints = Math.floor(cumul / input.trancheXof);
  const carryXof = cumul - basePoints * input.trancheXof;
  const points = Math.floor(basePoints * input.tierMultiplier * input.eventMultiplier);
  return { points, basePoints, carryXof };
}

export interface YearSimulation<T extends EngineTier> {
  points: number;
  tier: T;
}

/**
 * Simulation annuelle : le budget est réparti en 12 achats mensuels égaux.
 * Chaque achat applique la cascade avec le palier atteint à ce moment-là
 * (promotion immédiate en cours d'année, §5.2), puis on ajoute les bonus de
 * parrainage.
 */
export function simulateYear<T extends EngineTier>(
  annualBudgetXof: number,
  referrals: number,
  tiers: T[],
  rules: { trancheXof: number; referrerPoints: number },
): YearSimulation<T> {
  const monthly = Math.floor(Math.max(0, annualBudgetXof) / 12);
  const remainder = Math.max(0, annualBudgetXof) - monthly * 12;
  let spend = 0;
  let carry = 0;
  let points = 0;
  for (let month = 0; month < 12; month++) {
    const purchase = monthly + (month === 11 ? remainder : 0);
    spend += purchase;
    const tier = tierForSpend(spend, tiers);
    const result = cascadePoints({
      eligibleXof: purchase,
      carryXof: carry,
      trancheXof: rules.trancheXof,
      tierMultiplier: tier.multiplier,
      eventMultiplier: 1,
    });
    carry = result.carryXof;
    points += result.points;
  }
  points += Math.max(0, Math.floor(referrals)) * rules.referrerPoints;
  return { points, tier: tierForSpend(spend, tiers) };
}

/* ---------- Solde, expiration et débit FIFO (§5.5) ---------- */

export function activeLots(lots: PointLot[], today: string): PointLot[] {
  return lots.filter((lot) => lot.remaining > 0 && lot.expiresOn >= today);
}

export function balance(lots: PointLot[], today: string): number {
  return activeLots(lots, today).reduce((total, lot) => total + lot.remaining, 0);
}

export function expiringSoon(
  lots: PointLot[],
  today: string,
  alertDays: number,
): { points: number; firstDate: string | null } {
  const soon = activeLots(lots, today)
    .filter((lot) => daysBetween(today, lot.expiresOn) <= alertDays)
    .sort((a, b) => a.expiresOn.localeCompare(b.expiresOn));
  return {
    points: soon.reduce((total, lot) => total + lot.remaining, 0),
    firstDate: soon[0]?.expiresOn ?? null,
  };
}

/**
 * Débite `points` en consommant d'abord les lots qui expirent le plus tôt.
 * Modifie les lots reçus ; refuse si le solde est insuffisant.
 */
export function debitFifo(lots: PointLot[], points: number, today: string): boolean {
  if (points <= 0 || balance(lots, today) < points) return false;
  let rest = points;
  for (const lot of activeLots(lots, today).sort((a, b) =>
    a.expiresOn.localeCompare(b.expiresOn),
  )) {
    if (rest === 0) break;
    const used = Math.min(lot.remaining, rest);
    lot.remaining -= used;
    rest -= used;
  }
  return true;
}
