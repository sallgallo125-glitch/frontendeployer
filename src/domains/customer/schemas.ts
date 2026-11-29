import { z } from "zod";

/** Champs strictement limités au contrat `PATCH /api/v1/customer/profile` (téléphone non modifiable). */
export const profileSchema = z.object({
  firstName: z.string().trim().min(1, "Prénom requis"),
  lastName: z.string().trim().min(1, "Nom requis"),
  // Vide = pas d'e-mail (null), l'e-mail étant facultatif.
  email: z
    .string()
    .trim()
    .email("Format d'email invalide")
    .or(z.literal("").transform(() => null)),
  city: z.string().trim().min(1, "Ville requise"),
  consents: z.object({ sms: z.boolean(), email: z.boolean(), whatsapp: z.boolean() }),
});

export type ProfileValues = z.input<typeof profileSchema>;
export type ProfileOutput = z.output<typeof profileSchema>;

export const passwordSchema = z
  .object({
    currentPassword: z.string().min(1, "Mot de passe actuel requis"),
    newPassword: z.string().min(12, "12 caractères minimum").max(128, "128 caractères maximum"),
    confirmation: z.string(),
  })
  .refine((valeurs) => valeurs.newPassword === valeurs.confirmation, {
    path: ["confirmation"],
    message: "Les deux mots de passe ne correspondent pas",
  });

export type PasswordValues = z.infer<typeof passwordSchema>;
