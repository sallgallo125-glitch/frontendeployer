import { z } from "zod";

import { CREDIT_TERM_DAYS } from "./types";

/* ---------- Réponses serveur ---------- */

export const resellerProfileSchema = z.object({
  companyName: z.string(),
  status: z.string(),
  discountTier: z.object({ name: z.string(), discountPercent: z.number() }),
});

export const resellerProductSchema = z.object({
  id: z.string(),
  slug: z.string(),
  name: z.string(),
  brand: z.object({ id: z.string(), name: z.string(), slug: z.string() }),
  category: z.object({ id: z.string(), name: z.string(), slug: z.string() }),
  salePriceXof: z.number(),
  compareAtPriceXof: z.number().nullable(),
  primaryImageUrl: z.string(),
  tags: z.array(z.string()),
  ratingAverage: z.number(),
  ratingCount: z.number(),
  stockStatus: z.string(),
});

export const resellerCatalogueSchema = z.array(resellerProductSchema);

export const resellerCartItemSchema = z.object({
  id: z.string(),
  productId: z.string(),
  productName: z.string(),
  productSlug: z.string(),
  imageUrl: z.string(),
  quantity: z.number(),
  unitPriceXof: z.number(),
  lineTotalXof: z.number(),
});

export const resellerCartSchema = z.object({
  id: z.string(),
  items: z.array(resellerCartItemSchema),
  subtotalXof: z.number(),
  itemCount: z.number(),
});

export const resellerOrderSchema = z.object({
  id: z.string(),
  orderNumber: z.string(),
  status: z.string(),
  items: z.array(
    z.object({
      id: z.string(),
      productName: z.string(),
      quantity: z.number(),
      unitPriceXof: z.number(),
    }),
  ),
  totalXof: z.number(),
  paymentTermsDays: z.number(),
  createdAt: z.string(),
  deliveryMethodCode: z.string(),
  zoneId: z.string(),
  address: z.string(),
});

export const resellerOrderListSchema = z.array(resellerOrderSchema);

export const resellerOrderReceiptSchema = z.object({
  id: z.string(),
  orderNumber: z.string(),
  status: z.string(),
  totalXof: z.number(),
  paymentTermsDays: z.number(),
});

export const resellerInvoiceSchema = z.object({
  id: z.string(),
  invoiceNumber: z.string(),
  orderNumber: z.string(),
  issuedAt: z.string(),
  dueAt: z.string(),
  amountXof: z.number(),
  status: z.string(),
});

export const resellerInvoiceListSchema = z.array(resellerInvoiceSchema);

export const resellerCreditLineSchema = z.object({
  approvedLimitXof: z.number(),
  paymentTermDays: z.number(),
  status: z.string(),
  installments: z.array(
    z.object({
      installmentNumber: z.number(),
      amountXof: z.number(),
      dueAt: z.string(),
      status: z.string(),
    }),
  ),
});

export const resellerCreditRequestReceiptSchema = z.object({
  id: z.string(),
  status: z.string(),
});

/* ---------- Formulaires ---------- */

/** POST /v1/reseller/orders — validation miroir du contrat simulé. */
export const resellerOrderFormSchema = z.object({
  deliveryMethodCode: z.string().trim().min(1, { message: "Choisissez un mode de retrait." }),
  zoneId: z.string().trim().min(1, { message: "Choisissez une zone." }),
  address: z
    .string()
    .trim()
    .min(5, { message: "Adresse trop courte." })
    .max(200, { message: "Adresse trop longue." }),
});

export type ResellerOrderFormValues = z.infer<typeof resellerOrderFormSchema>;

/** POST /v1/reseller/credit-line-requests — reste toujours « en attente ». */
export const creditLineRequestSchema = z.object({
  requestedLimitXof: z.coerce
    .number({ invalid_type_error: "Indiquez un montant." })
    .min(100000, { message: "Montant minimum : 100 000 FCFA." })
    .max(100000000, { message: "Montant trop élevé." }),
  requestedTermDays: z.coerce
    .number({ invalid_type_error: "Choisissez un délai." })
    .refine((value) => (CREDIT_TERM_DAYS as readonly number[]).includes(value), {
      message: "Délai non proposé.",
    }),
  reason: z
    .string()
    .trim()
    .min(20, { message: "Décrivez votre besoin (20 caractères minimum)." })
    .max(1000, { message: "Message trop long." }),
});

export type CreditLineRequestValues = z.infer<typeof creditLineRequestSchema>;

/** Quantité d'une ligne de panier (1 à 999 côté contrat simulé). */
export const cartQuantitySchema = z.number().int().min(1).max(999);
