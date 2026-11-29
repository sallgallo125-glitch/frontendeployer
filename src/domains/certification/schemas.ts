import { z } from "zod";

/** Schémas de validation du domaine certification. */

export const certificationStatusSchema = z.enum(["VALID", "EXPIRED", "REVOKED"]);

export const certificationSchema = z.object({
  id: z.string(),
  brand: z.string(),
  name: z.string(),
  number: z.string(),
  holder: z.string(),
  issuedOn: z.string(),
  validUntil: z.string(),
  status: certificationStatusSchema,
  landscape: z.boolean(),
  alt: z.string(),
});

export const certificationMaskedAreaSchema = z.object({
  x: z.number(),
  y: z.number(),
  w: z.number(),
  h: z.number(),
  label: z.string(),
});

export const certificationPreviewSchema = z.object({
  url: z.string(),
  expiresAt: z.string(),
  validitySeconds: z.number(),
  reference: z.string(),
  watermark: z.string(),
  landscape: z.boolean(),
  alt: z.string(),
  maskedAreas: z.array(certificationMaskedAreaSchema),
});

export const certificationVerificationSchema = z.union([
  z.object({ found: z.literal(false), message: z.string() }),
  certificationSchema.extend({ found: z.literal(true), message: z.string() }),
]);

/** Formulaire public de vérification d'un agrément. */
export const certificationVerifySchema = z.object({
  number: z
    .string()
    .trim()
    .min(6, "Saisissez le numéro complet inscrit sur le document.")
    .max(40, "Numéro trop long."),
});

export type CertificationVerifyValues = z.infer<typeof certificationVerifySchema>;
