import { z } from "zod";

/** Schémas de validation du domaine delivery. */

export const deliveryZoneSchema = z.object({
  id: z.string(),
  region: z.string(),
  zoneLabel: z.string(),
  etaText: z.string(),
  expressAvailable: z.boolean(),
  freeShippingThresholdXof: z.number(),
});

export const deliveryMethodSchema = z.object({
  id: z.string(),
  code: z.enum(["STANDARD", "EXPRESS", "PICKUP"]),
  label: z.string(),
  etaText: z.string(),
  icon: z.string(),
  hint: z.string(),
});

export const deliveryStoreSchema = z.object({
  id: z.string(),
  name: z.string(),
  kind: z.enum(["SIEGE", "SHOWROOM"]),
  address: z.string(),
  phone: z.string(),
  hours: z.string(),
  note: z.string(),
  mapLeft: z.number(),
  mapTop: z.number(),
});

export const deliveryQuoteSchema = z.object({
  feeXof: z.number(),
  freeShippingThresholdXof: z.number(),
  etaText: z.string(),
  weightSurchargeXof: z.number(),
  freeShipping: z.boolean(),
  totalXof: z.number(),
  noticeText: z.string(),
});

/* ---------- Formulaire du calculateur ---------- */

export const deliveryQuoteInputSchema = z.object({
  zoneId: z.string().min(1, { message: "Choisissez une zone de livraison." }),
  methodId: z.string().min(1, { message: "Choisissez un mode de réception." }),
  orderAmountXof: z.coerce
    .number({ message: "Indiquez un montant en FCFA." })
    .min(0, { message: "Le montant ne peut pas être négatif." })
    .max(1_000_000_000, { message: "Montant trop élevé." }),
  weightKg: z.coerce
    .number({ message: "Indiquez un poids en kg." })
    .min(0, { message: "Le poids ne peut pas être négatif." })
    .max(1000, { message: "Poids trop élevé." }),
});

export type DeliveryQuoteValues = z.infer<typeof deliveryQuoteInputSchema>;

/* ---------- Suivi de colis public (POST /v1/delivery/tracking) ---------- */

export const trackingStepSchema = z.object({
  code: z.enum(["CONFIRMED", "PREPARED", "SHIPPED", "DELIVERED"]),
  label: z.string(),
  status: z.enum(["DONE", "CURRENT", "PENDING"]),
  /** Horodatage ISO de l'étape ; absent tant qu'elle n'est pas atteinte. */
  at: z.string().nullable(),
  detail: z.string(),
});

export const orderTrackingSchema = z.object({
  orderNumber: z.string(),
  status: z.enum(["CONFIRMED", "PREPARED", "SHIPPED", "DELIVERED", "CANCELLED"]),
  steps: z.array(trackingStepSchema),
});

export const orderTrackingInputSchema = z.object({
  orderNumber: z
    .string()
    .trim()
    .regex(/^LM-\d{3,8}$/i, { message: "Numéro de commande au format LM-1234." }),
  phone: z
    .string()
    .trim()
    .regex(/^(\+?221)?\s?[3-7]\d(\s?\d){7}$/, { message: "Numéro de téléphone sénégalais invalide." }),
});

export type TrackingStep = z.infer<typeof trackingStepSchema>;
export type OrderTracking = z.infer<typeof orderTrackingSchema>;
export type OrderTrackingValues = z.infer<typeof orderTrackingInputSchema>;
