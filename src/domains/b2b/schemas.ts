import { z } from "zod";

import { ORGANIZATION_TYPES, QUOTE_REQUEST_TYPES } from "./types";

/** Schémas de validation du domaine b2b. */

const phone = z
  .string()
  .trim()
  .regex(/^[0-9+\s().-]+$/, { message: "Numéro invalide." })
  .refine((value) => value.replace(/\D/g, "").length >= 9, { message: "Numéro trop court." });

const email = z
  .string()
  .trim()
  .min(1, { message: "Renseignez un e-mail professionnel." })
  .email({ message: "Adresse e-mail invalide." })
  .max(255, { message: "Adresse e-mail trop longue." });

/* ---------- Réponses serveur ---------- */

export const organizationReceiptSchema = z.object({
  id: z.string(),
  name: z.string(),
  status: z.string(),
});

export const quoteRequestReceiptSchema = z.object({
  id: z.string(),
  status: z.string(),
});

export const quoteSummarySchema = z.object({
  id: z.string(),
  quoteNumber: z.string(),
  status: z.string(),
  totalXof: z.number(),
  validUntil: z.string(),
});

export const quoteListSchema = z.array(quoteSummarySchema);

export const quoteItemSchema = z.object({
  description: z.string(),
  quantity: z.number(),
  unitPriceXof: z.number(),
  totalXof: z.number(),
});

export const quoteDetailSchema = z.object({
  id: z.string(),
  quoteNumber: z.string(),
  status: z.string(),
  items: z.array(quoteItemSchema),
  subtotalXof: z.number(),
  discountXof: z.number(),
  taxXof: z.number(),
  totalXof: z.number(),
  paymentTermsDays: z.number(),
  validUntil: z.string(),
  signedDocumentPath: z.string().nullable(),
});

/* ---------- Formulaires ---------- */

/** POST /v1/organizations — payload strictement contractuel. */
export const organizationSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, { message: "Indiquez la raison sociale." })
    .max(150, { message: "Raison sociale trop longue." }),
  organizationType: z.enum(ORGANIZATION_TYPES),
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
  contactEmail: email,
  contactPhone: phone,
});

export type OrganizationValues = z.infer<typeof organizationSchema>;

/** POST /v1/quote-requests — payload strictement contractuel. */
export const quoteRequestSchema = z.object({
  organizationId: z
    .string()
    .trim()
    .min(3, { message: "Indiquez l'identifiant de votre organisation." }),
  contactName: z
    .string()
    .trim()
    .min(2, { message: "Indiquez le nom du contact." })
    .max(120, { message: "Nom trop long." }),
  phone,
  email,
  requestType: z.enum(QUOTE_REQUEST_TYPES),
  subject: z
    .string()
    .trim()
    .min(4, { message: "Indiquez l'objet de la demande." })
    .max(150, { message: "Objet trop long." }),
  message: z
    .string()
    .trim()
    .min(20, { message: "Détaillez votre besoin (20 caractères minimum)." })
    .max(2000, { message: "Message trop long (2000 caractères maximum)." }),
  targetDate: z.string().trim().min(1, { message: "Indiquez une date souhaitée." }),
});

export type QuoteRequestValues = z.infer<typeof quoteRequestSchema>;
