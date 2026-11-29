/**
 * Enveloppe des réponses du BFF au front — la même que celle de l'ERP :
 * `{ success: true, data, meta }` ou `{ success: false, error: { code, message, details } }`.
 * Ne jamais construire ces objets à la main dans une route.
 */
import { CODES_ERREUR_BFF } from "../errors/codes-erreur";
import { ErreurApi, erreurBff } from "../errors/erreur-api";

/** Codes de l'ERP qui trahissent un BFF mal configuré : jamais présentés comme tels au front. */
const CODES_CANAL = new Set(["CANAL_NON_AUTHENTIFIE", "CANAL_NON_CONFIGURE"]);

export function repondreSucces<T>(
  data: T,
  options: { statut?: number; meta?: unknown; entetes?: HeadersInit } = {},
): Response {
  return Response.json(
    { success: true, data, meta: options.meta ?? null },
    { status: options.statut ?? 200, ...(options.entetes ? { headers: options.entetes } : {}) },
  );
}

/** Ramène toute erreur à une `ErreurApi` présentable au front. */
export function normaliserErreur(erreur: unknown, requestId: string): ErreurApi {
  if (!(erreur instanceof ErreurApi)) {
    console.error(`[BFF] ${requestId} erreur inattendue`, erreur);
    return erreurBff("ERREUR_INTERNE", { requestId });
  }
  const id = erreur.requestId ?? requestId;
  if (CODES_CANAL.has(erreur.code)) {
    console.error(`[BFF] ${id} canal ERP refusé : ${erreur.code}`);
    return erreurBff("BFF_NON_CONFIGURE", { requestId: id });
  }
  if (erreur.statut >= 500) {
    // Le détail technique reste dans les journaux ; le front reçoit le message du catalogue.
    console.error(`[BFF] ${id} ${erreur.code} : ${erreur.message}`);
    const connu = erreur.code in CODES_ERREUR_BFF;
    return connu
      ? erreurBff(erreur.code as keyof typeof CODES_ERREUR_BFF, { requestId: id })
      : erreurBff("ERREUR_INTERNE", { requestId: id });
  }
  return erreur;
}

export function repondreErreur(erreur: ErreurApi, entetes?: HeadersInit): Response {
  return Response.json(
    {
      success: false,
      error: { code: erreur.code, message: erreur.message, details: erreur.details },
    },
    { status: erreur.statut, ...(entetes ? { headers: entetes } : {}) },
  );
}
