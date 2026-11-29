/**
 * Entrées du tunnel de commande. Pas de commande sans compte en v1 :
 * toutes ces routes passent par routeClient().
 */
import { z } from "zod";

const MODES_LIVRAISON = ["LIVRAISON_DOMICILE", "RETRAIT_BOUTIQUE"] as const;
const MODES_PAIEMENT = ["A_LA_LIVRAISON", "EN_BOUTIQUE", "EN_LIGNE"] as const;
const STATUTS = [
  "EN_ATTENTE_PAIEMENT",
  "PAIEMENT_A_VERIFIER",
  "EN_ATTENTE_CONFIRMATION",
  "CONFIRMEE",
  "EN_PREPARATION",
  "PRETE_POUR_RETRAIT",
  "EXPEDIEE",
  "LIVREE",
  "ANNULEE",
  "EXPIREE",
] as const;

const destination = z.object({
  deliveryMode: z.enum(MODES_LIVRAISON, {
    errorMap: () => ({ message: "Mode de livraison requis" }),
  }),
  addressId: z.string().trim().min(1).optional(),
  storeId: z.string().trim().min(1).optional(),
});

/** À domicile : une adresse du carnet ; en retrait : une boutique. */
function exigerDestination<T extends z.infer<typeof destination>>(
  valeurs: T,
  ctx: z.RefinementCtx,
) {
  if (valeurs.deliveryMode === "LIVRAISON_DOMICILE" && !valeurs.addressId) {
    ctx.addIssue({
      code: "custom",
      path: ["addressId"],
      message: "Choisissez une adresse de livraison",
    });
  }
  if (valeurs.deliveryMode === "RETRAIT_BOUTIQUE" && !valeurs.storeId) {
    ctx.addIssue({
      code: "custom",
      path: ["storeId"],
      message: "Choisissez une boutique de retrait",
    });
  }
}

export const schemaRecapitulatif = destination.superRefine(exigerDestination);

export const schemaCommande = destination
  .extend({
    paymentMode: z.enum(MODES_PAIEMENT, {
      errorMap: () => ({ message: "Mode de paiement requis" }),
    }),
    expectedTotal: z
      .number({ required_error: "Total attendu requis" })
      .int("Total attendu : montant entier en XOF")
      .nonnegative(),
    note: z
      .string()
      .trim()
      .max(500, "500 caractères au maximum")
      .transform((valeur) => valeur || undefined)
      .optional(),
  })
  .superRefine(exigerDestination);

export const schemaAnnulation = z.object({
  reason: z
    .string()
    .trim()
    .max(500, "500 caractères au maximum")
    .transform((valeur) => valeur || undefined)
    .optional(),
});

export const schemaFiltreCommandes = z.object({
  status: z.enum(STATUTS, { errorMap: () => ({ message: "Statut inconnu" }) }).optional(),
  page: z.coerce.number().int().min(1, "Page invalide").optional(),
  limit: z.coerce.number().int().min(1, "Limite invalide").optional(),
});
