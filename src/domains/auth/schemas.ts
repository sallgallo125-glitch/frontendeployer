import { z } from "zod";

/**
 * Schémas Zod du contrat comptes (src/types/account.ts). Aide à la saisie
 * seulement : le serveur reste juge et ses refus s'affichent sous le champ.
 */

export const loginSchema = z.object({
  identifier: z.string().trim().min(1, "Téléphone ou email requis"),
  password: z.string().min(1, "Mot de passe requis"),
});

export const registerSchema = z.object({
  firstName: z.string().trim().min(1, "Prénom requis"),
  lastName: z.string().trim().min(1, "Nom requis"),
  phone: z
    .string()
    .trim()
    .min(1, "Téléphone requis")
    .regex(/^[+0-9\s().-]{8,}$/, "Numéro de téléphone invalide"),
  // Facultatif : un champ laissé vide n'est pas envoyé.
  email: z
    .string()
    .trim()
    .email("Format d'email invalide")
    .optional()
    .or(z.literal("").transform(() => undefined)),
  city: z.string().trim().min(1, "Ville requise"),
  password: z.string().min(12, "12 caractères minimum").max(128, "128 caractères maximum"),
});

export const forgotPasswordSchema = z.object({
  email: z.string().min(1, "Email requis").email("Format d'email invalide"),
});

export type LoginValues = z.infer<typeof loginSchema>;
/** Valeurs saisies (email vide autorisé) et valeurs envoyées (email vide retiré). */
export type RegisterValues = z.input<typeof registerSchema>;
export type RegisterOutput = z.output<typeof registerSchema>;
export type ForgotPasswordValues = z.infer<typeof forgotPasswordSchema>;
