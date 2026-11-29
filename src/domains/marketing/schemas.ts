import { z } from "zod";

import { RESELLER_CATEGORIES } from "./types";

/** Schémas de validation du domaine marketing (programme revendeur). */

export const resellerBenefitSchema = z.object({
  id: z.string(),
  icon: z.string(),
  title: z.string(),
  description: z.string(),
});

export const resellerTierSchema = z.object({
  id: z.string(),
  volume: z.string(),
  discount: z.string(),
  payment: z.string(),
});

export const resellerProgramSchema = z.object({
  benefits: z.array(resellerBenefitSchema),
  tiers: z.array(resellerTierSchema),
});

export const resellerApplicationReceiptSchema = z.object({
  status: z.string(),
  reference: z.string(),
});

/* ---------- Formulaire de candidature ---------- */

export const resellerApplicationSchema = z.object({
  companyName: z
    .string()
    .trim()
    .min(2, { message: "Indiquez la raison sociale." })
    .max(150, { message: "Raison sociale trop longue." }),
  ninea: z
    .string()
    .trim()
    .min(5, { message: "Numéro NINEA invalide." })
    .max(30, { message: "Numéro NINEA trop long." }),
  tradeRegister: z
    .string()
    .trim()
    .min(3, { message: "Numéro de registre de commerce invalide." })
    .max(40, { message: "Numéro trop long." }),
  city: z
    .string()
    .trim()
    .min(2, { message: "Indiquez votre ville." })
    .max(80, { message: "Ville trop longue." }),
  contactName: z
    .string()
    .trim()
    .min(2, { message: "Indiquez le nom du responsable." })
    .max(120, { message: "Nom trop long." }),
  phone: z
    .string()
    .trim()
    .regex(/^[0-9+\s().-]+$/, { message: "Numéro invalide." })
    .refine((value) => value.replace(/\D/g, "").length >= 9, { message: "Numéro trop court." }),
  email: z
    .string()
    .trim()
    .min(1, { message: "Renseignez votre e-mail professionnel." })
    .email({ message: "Adresse e-mail invalide." })
    .max(255, { message: "Adresse e-mail trop longue." }),
  category: z.enum(RESELLER_CATEGORIES),
  activity: z
    .string()
    .trim()
    .min(20, { message: "Décrivez votre activité (20 caractères minimum)." })
    .max(2000, { message: "Description trop longue (2000 caractères maximum)." }),
});

export type ResellerApplicationValues = z.infer<typeof resellerApplicationSchema>;
