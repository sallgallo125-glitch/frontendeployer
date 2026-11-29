import { z } from "zod";

import { GIFT_CARD_FORMATS } from "./data";

/**
 * Validation du formulaire de carte cadeau (côté client). Les bornes suivent
 * le cahier LO+ §5.1 : 5 000 à 1 000 000 FCFA par pas de 1 000, message de
 * 200 caractères. Le serveur revalide tout.
 */
export const giftCardSchema = z.object({
  amountXof: z.coerce
    .number({ invalid_type_error: "Indiquez un montant." })
    .int({ message: "Montant invalide." })
    .min(5000, { message: "Montant minimum : 5 000 FCFA." })
    .max(1000000, { message: "Montant maximum : 1 000 000 FCFA." })
    .refine((value) => value % 1000 === 0, {
      message: "Le montant doit être un multiple de 1 000 FCFA.",
    }),
  format: z.enum(GIFT_CARD_FORMATS),
  recipient: z
    .string()
    .trim()
    .min(2, { message: "Indiquez le nom du bénéficiaire." })
    .max(120, { message: "Nom trop long." }),
  // Identité de l'acheteur obligatoire (cahier §5.10.1) : elle sert au
  // contrôle du porteur à chaque utilisation de la carte.
  buyerName: z
    .string()
    .trim()
    .min(2, { message: "Indiquez votre prénom et nom." })
    .max(120, { message: "Nom trop long." }),
  buyerPhone: z
    .string()
    .trim()
    .min(1, { message: "Indiquez votre téléphone." })
    .regex(/^[0-9+\s().-]+$/, { message: "Numéro invalide." })
    .refine((value) => value.replace(/\D/g, "").length >= 9, {
      message: "Numéro trop court (9 chiffres).",
    }),
  sendDate: z
    .string()
    .trim()
    .min(1, { message: "Choisissez une date d'envoi." })
    .regex(/^\d{4}-\d{2}-\d{2}$/, { message: "Date invalide." }),
  message: z.string().trim().max(200, { message: "Message trop long (200 caractères)." }),
});

export type GiftCardValues = z.infer<typeof giftCardSchema>;

/** Consultation de solde : le code figure sur la carte (ex. LO-GC-7734). */
export const giftCardBalanceLookupSchema = z.object({
  code: z
    .string()
    .trim()
    .min(4, { message: "Saisissez le code de la carte." })
    .max(32, { message: "Code trop long." }),
});

export type GiftCardBalanceLookupValues = z.infer<typeof giftCardBalanceLookupSchema>;

/** Réactivation d'une carte suspendue : nom et 4 derniers chiffres du téléphone. */
export const giftCardReactivationSchema = z.object({
  fullName: z.string().trim().min(2, { message: "Indiquez le nom complet." }),
  phoneLast4: z
    .string()
    .trim()
    .regex(/^\d{4}$/, { message: "Saisissez les 4 derniers chiffres." }),
});

export type GiftCardReactivationValues = z.infer<typeof giftCardReactivationSchema>;

const giftCardStatusSchema = z.enum([
  "PENDING",
  "ACTIVE",
  "USED",
  "EXPIRED",
  "CANCELLED",
  "SUSPENDED",
  "FROZEN",
]);
const deliveryChannelSchema = z.enum(["EMAIL", "WHATSAPP", "SMS", "SHOWROOM", "HOME"]);

/** Réponse de POST /v1/gift-cards. */
export const giftCardOrderSchema = z.object({
  id: z.string(),
  code: z.string(),
  amountXof: z.number(),
  beneficiaryName: z.string(),
  format: z.enum(["DIGITAL", "PHYSICAL"]),
  deliveryChannel: deliveryChannelSchema,
  status: giftCardStatusSchema,
  validUntil: z.string(),
  deliveryFeeXof: z.number(),
  totalXof: z.number(),
});

/** Réponse de GET /v1/gift-cards/:code/balance (champs compatibles checkout). */
export const giftCardConfigSchema = z.object({
  minXof: z.number(),
  maxXof: z.number(),
  stepXof: z.number(),
  messageMaxLength: z.number(),
  validityMonths: z.number(),
  homeDeliveryFeeXof: z.number(),
  security: z.object({
    enabled: z.boolean(),
    otpThresholdXof: z.number(),
    otpValidityMinutes: z.number(),
    maxAttempts: z.number(),
  }),
});

export const giftCardBalanceSchema = z.object({
  giftCardCode: z.string(),
  giftCardStatus: giftCardStatusSchema,
  giftCardAppliedXof: z.number(),
  amountXof: z.number(),
  balanceXof: z.number(),
  validUntil: z.string(),
});

export const myGiftCardSchema = z.object({
  id: z.string(),
  code: z.string(),
  amountXof: z.number(),
  balanceXof: z.number(),
  format: z.enum(["DIGITAL", "PHYSICAL"]),
  deliveryChannel: deliveryChannelSchema,
  status: giftCardStatusSchema,
  role: z.enum(["BOUGHT", "RECEIVED"]),
  counterpartName: z.string().nullable(),
  purchasedOn: z.string(),
  validUntil: z.string(),
  message: z.string().nullable(),
  usages: z.array(
    z.object({
      id: z.string(),
      date: z.string(),
      amountXof: z.number(),
      channel: z.string(),
      balanceAfterXof: z.number(),
    }),
  ),
  canSuspend: z.boolean(),
  canReactivate: z.boolean(),
});
