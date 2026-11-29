/**
 * Entrées des routes panier. Les plafonds (quantité max, nombre de lignes…)
 * restent jugés par l'ERP, qui les signale en anomalies.
 */
import { z } from "zod";

const quantite = z
  .number({ required_error: "Quantité requise", invalid_type_error: "Quantité : nombre attendu" })
  .int("Quantité : nombre entier attendu")
  .min(1, "Quantité minimale : 1")
  .max(999, "Quantité maximale : 999");

export const schemaAjoutPanier = z.object({
  productId: z.string({ required_error: "Produit requis" }).trim().min(1, "Produit requis"),
  variantId: z.string().trim().min(1).optional(),
  quantity: quantite,
  productSlug: z.string().trim().min(1).optional(),
  // Accessoires et formules de service : absents du contrat ERP v1, ignorés.
  addonIds: z.array(z.string()).optional(),
  servicePlanId: z.string().optional(),
});

export const schemaQuantitePanier = z.object({ quantity: quantite });
