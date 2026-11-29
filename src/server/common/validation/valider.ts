/**
 * Validation des entrées, unique pour tout le BFF. Elle sert l'ergonomie :
 * l'ERP reste juge et ses refus sont relayés.
 */
import type { z } from "zod";

import { erreurBff } from "../errors/erreur-api";

/** `400 VALIDATION_INVALIDE` avec `details.champs = { "chemin.pointé": ["message"] }`. */
export function validerDonnees<S extends z.ZodTypeAny>(schema: S, donnees: unknown): z.infer<S> {
  const resultat = schema.safeParse(donnees);
  if (resultat.success) return resultat.data;
  const champs: Record<string, string[]> = {};
  for (const probleme of resultat.error.issues) {
    const chemin = probleme.path.join(".") || "corps";
    (champs[chemin] ??= []).push(probleme.message);
  }
  throw erreurBff("VALIDATION_INVALIDE", { details: { champs } });
}

export async function validerCorps<S extends z.ZodTypeAny>(
  request: Request,
  schema: S,
): Promise<z.infer<S>> {
  const corps: unknown = await request.json().catch(() => undefined);
  if (corps === undefined) {
    throw erreurBff("VALIDATION_INVALIDE", {
      message: "Le corps de la requête doit être un JSON valide.",
      details: { champs: { corps: ["JSON attendu"] } },
    });
  }
  return validerDonnees(schema, corps);
}
