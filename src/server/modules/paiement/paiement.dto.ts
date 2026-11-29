/** Entrées des routes de paiement. */
import { z } from "zod";

import { MOYENS_PAIEMENT } from "./prestataire";

/** Ouverture d'une session de paiement : le moyen choisi par le client. */
export const schemaOuvertureSession = z.object({
  method: z.enum(MOYENS_PAIEMENT, {
    errorMap: () => ({ message: `Moyen attendu : ${MOYENS_PAIEMENT.join(" ou ")}` }),
  }),
});

/** Page de démonstration : ce que le « client » fait chez le prestataire simulé. */
export const schemaConclusionDemo = z.object({
  outcome: z.enum(["PAID", "FAILED"], {
    errorMap: () => ({ message: "Issue attendue : PAID ou FAILED" }),
  }),
  /** Démonstration seulement : simuler un montant encaissé différent (anomalie). */
  amountXof: z.number().int().positive().optional(),
});
