import { z } from "zod";

import { LOYALTY_SHARE_NETWORKS } from "./types";

/** Schémas de validation du domaine loyalty (programme LO+). */

const tierCodeSchema = z.enum(["BLEU", "SILVER", "GOLD", "PLATINUM"]);

export const loyaltyTierSchema = z.object({
  code: tierCodeSchema,
  name: z.string(),
  icon: z.string(),
  minSpendXof: z.number(),
  thresholdLabel: z.string(),
  multiplier: z.number(),
  pointsValidityMonths: z.number(),
  birthdayVoucherXof: z.number(),
  shipping: z.string(),
  sav: z.string(),
  benefits: z.array(z.string()),
});

export const loyaltyStepSchema = z.object({
  id: z.string(),
  title: z.string(),
  description: z.string(),
});

export const loyaltyRewardSchema = z.object({
  id: z.string(),
  icon: z.string(),
  category: z.enum(["VOUCHER", "DELIVERY", "SAV", "ACCESSORY", "LMCARE", "WARRANTY"]),
  title: z.string(),
  points: z.number(),
  description: z.string(),
  stock: z.number().nullable(),
  freeValue: z.boolean(),
});

export const loyaltyRulesSchema = z.object({
  pointValueXof: z.number(),
  trancheXof: z.number(),
  referrerPoints: z.number(),
  refereePoints: z.number(),
  referralMinPurchaseXof: z.number(),
  creditDelayHours: z.number(),
  note: z.string(),
});

export const loyaltyEventSchema = z.object({
  code: z.string(),
  label: z.string(),
  multiplier: z.number(),
  condition: z.string(),
});

export const loyaltyPointsPaymentSchema = z.object({
  minPoints: z.number(),
  maxPercent: z.number(),
  pointValueXof: z.number(),
  combineRule: z.enum(["max", "produit"]),
});

export const loyaltyAccountSchema = z.object({
  cardNumber: z.string(),
  memberName: z.string(),
  points: z.number(),
  tierCode: tierCodeSchema,
});

export const loyaltyProgramSchema = z.object({
  tiers: z.array(loyaltyTierSchema),
  steps: z.array(loyaltyStepSchema),
  rewards: z.array(loyaltyRewardSchema),
  rules: loyaltyRulesSchema,
  events: z.array(loyaltyEventSchema),
  pointsPayment: loyaltyPointsPaymentSchema,
  userAccount: loyaltyAccountSchema.nullable(),
});

export const loyaltySimulationSchema = z.object({
  points: z.number(),
  tierCode: tierCodeSchema,
  tierName: z.string(),
  multiplier: z.number(),
  pointsValueXof: z.number(),
  birthdayVoucherXof: z.number(),
  shipping: z.string(),
  note: z.string(),
});

export const loyaltyMembershipReceiptSchema = z.object({
  status: z.string(),
  cardNumber: z.string(),
  tierCode: tierCodeSchema,
});

/* ---------- Espace membre ---------- */

export const loyaltyMemberSchema = z.object({
  cardNumber: z.string(),
  firstName: z.string(),
  memberName: z.string(),
  cardStatus: z.enum(["ACTIVE", "BLOCKED"]),
  memberSince: z.string(),
  tier: z.object({
    code: tierCodeSchema,
    name: z.string(),
    multiplier: z.number(),
    pointsValidityMonths: z.number(),
    birthdayVoucherXof: z.number(),
    shipping: z.string(),
    sav: z.string(),
  }),
  points: z.number(),
  pointsValueXof: z.number(),
  pendingPoints: z.number(),
  expiringPoints: z.number(),
  expiringOn: z.string().nullable(),
  debtPoints: z.number(),
  progress: z.object({
    spend12mXof: z.number(),
    nextTierName: z.string().nullable(),
    remainingXof: z.number(),
    percent: z.number(),
  }),
});

export const loyaltyHistorySchema = z.object({
  pending: z.array(
    z.object({ id: z.string(), label: z.string(), points: z.number(), creditOn: z.string() }),
  ),
  movements: z.array(
    z.object({
      id: z.string(),
      date: z.string(),
      type: z.enum(["CREDIT", "DEBIT", "CONVERSION", "EXPIRATION", "ADJUSTMENT", "REGULARIZATION"]),
      label: z.string(),
      points: z.number(),
      balanceAfter: z.number(),
    }),
  ),
});

export const loyaltyQrTokenSchema = z.object({
  token: z.string(),
  issuedAt: z.string(),
  expiresAt: z.string(),
  validityMinutes: z.number(),
});

export const loyaltyExchangeSchema = z.object({
  points: z.number(),
  pointValueXof: z.number(),
  items: z.array(
    loyaltyRewardSchema.extend({
      valueXof: z.number(),
      available: z.boolean(),
      unavailableReason: z.string().nullable(),
    }),
  ),
});

export const loyaltyVoucherSchema = z.object({
  code: z.string(),
  title: z.string(),
  valueXof: z.number(),
  pointsUsed: z.number(),
  newBalance: z.number(),
  expiresOn: z.string().nullable(),
});

export const loyaltyReferralsSchema = z.object({
  code: z.string(),
  referrerPoints: z.number(),
  refereePoints: z.number(),
  minPurchaseXof: z.number(),
  sharePoints: z.number(),
  shares: z.array(
    z.object({ network: z.enum(LOYALTY_SHARE_NETWORKS), doneThisMonth: z.boolean() }),
  ),
  referrals: z.array(
    z.object({
      id: z.string(),
      name: z.string(),
      status: z.enum(["REGISTERED", "ACTIVE"]),
      date: z.string(),
      points: z.number(),
    }),
  ),
  referredBy: z.string().nullable(),
});

export const loyaltyChallengesSchema = z.object({
  challenges: z.array(
    z.object({
      code: z.string(),
      label: z.string(),
      reward: z.string(),
      frequency: z.enum(["MONTHLY", "ONCE"]),
      done: z.boolean(),
      percent: z.number(),
      progressLabel: z.string(),
    }),
  ),
  badges: z.array(
    z.object({
      code: z.string(),
      label: z.string(),
      condition: z.string(),
      points: z.number(),
      icon: z.string(),
      earnedOn: z.string().nullable(),
    }),
  ),
});

/* ---------- Formulaires ---------- */

export const loyaltySimulationInputSchema = z.object({
  annualBudget: z.coerce
    .number({ message: "Indiquez un budget en FCFA." })
    .int({ message: "Indiquez un montant entier." })
    .min(0, { message: "Le budget ne peut pas être négatif." })
    .max(1_000_000_000, { message: "Montant trop élevé." }),
  referrals: z.coerce
    .number({ message: "Indiquez un nombre de filleuls." })
    .int({ message: "Indiquez un nombre entier." })
    .min(0, { message: "Le nombre ne peut pas être négatif." })
    .max(500, { message: "Nombre trop élevé." }),
});

export type LoyaltySimulationValues = z.infer<typeof loyaltySimulationInputSchema>;

export const loyaltyMembershipSchema = z.object({
  fullName: z
    .string()
    .trim()
    .min(2, { message: "Indiquez votre prénom et nom." })
    .max(120, { message: "Nom trop long." }),
  phone: z
    .string()
    .trim()
    .regex(/^[0-9+\s().-]+$/, { message: "Numéro invalide." })
    .refine((value) => value.replace(/\D/g, "").length >= 9, { message: "Numéro trop court." }),
  email: z
    .string()
    .trim()
    .min(1, { message: "Renseignez votre e-mail." })
    .email({ message: "Adresse e-mail invalide." })
    .max(255, { message: "Adresse e-mail trop longue." }),
  city: z
    .string()
    .trim()
    .min(2, { message: "Indiquez votre ville." })
    .max(80, { message: "Ville trop longue." }),
  acceptTerms: z.literal(true, {
    errorMap: () => ({ message: "Vous devez accepter le règlement du programme." }),
  }),
});

export type LoyaltyMembershipValues = z.infer<typeof loyaltyMembershipSchema>;

/** Conversion de points : `points` n'est requis que pour un bon à valeur libre. */
export interface LoyaltyConversionValues {
  rewardId: string;
  points?: number;
}
