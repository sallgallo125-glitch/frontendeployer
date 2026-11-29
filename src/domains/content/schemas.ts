import { z } from "zod";

import { CONTACT_SUBJECTS } from "./types";

/** Schémas de validation des réponses API et des formulaires du domaine content. */

export const faqSchema = z.object({
  id: z.string(),
  category: z.string(),
  question: z.string(),
  answer: z.string(),
});

export const faqListSchema = z.array(faqSchema);

export const legalDocumentSchema = z.object({
  slug: z.string(),
  title: z.string(),
  bodyHtml: z.string(),
  updatedAt: z.string(),
});

/* ---------- Blog ---------- */

export const blogArticleCardSchema = z.object({
  id: z.string(),
  slug: z.string(),
  title: z.string(),
  excerpt: z.string(),
  coverUrl: z.string(),
  publishedAt: z.string(),
  category: z.string().optional(),
  readingMinutes: z.number().optional(),
});

export const blogArticleListSchema = z.array(blogArticleCardSchema);

export const blogArticleSchema = blogArticleCardSchema.extend({
  bodyHtml: z.string(),
});

/* ---------- Accusés de réception ---------- */

export const submissionReceiptSchema = z.object({
  status: z.string(),
});

/* ---------- Formulaires ---------- */

export const newsletterSchema = z.object({
  email: z
    .string()
    .trim()
    .min(1, { message: "Renseignez votre adresse e-mail." })
    .email({ message: "Adresse e-mail invalide." })
    .max(255, { message: "Adresse e-mail trop longue." }),
});

export type NewsletterValues = z.infer<typeof newsletterSchema>;

export const contactSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, { message: "Indiquez votre nom complet." })
    .max(120, { message: "Nom trop long." }),
  email: z
    .string()
    .trim()
    .min(1, { message: "Renseignez votre adresse e-mail." })
    .email({ message: "Adresse e-mail invalide." })
    .max(255, { message: "Adresse e-mail trop longue." }),
  phone: z
    .string()
    .trim()
    .max(30, { message: "Numéro trop long." })
    .regex(/^[0-9+\s().-]*$/, { message: "Numéro invalide." })
    .refine((value) => value === "" || value.replace(/\D/g, "").length >= 9, {
      message: "Numéro trop court.",
    }),
  subject: z.enum(CONTACT_SUBJECTS),
  message: z
    .string()
    .trim()
    .min(10, { message: "Détaillez votre demande (10 caractères minimum)." })
    .max(2000, { message: "Message trop long (2000 caractères maximum)." }),
});

export type ContactValues = z.infer<typeof contactSchema>;
