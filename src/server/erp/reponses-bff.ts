/**
 * BFF — réponses renvoyées au site, au format que `api-client.ts` attend :
 * succès `{ data, meta }`, erreur `{ error: { code, message } }`.
 */
import { ErreurErp } from "./erp-catalogue";

export function repondre<T>(data: T, meta?: Record<string, unknown>): Response {
  return Response.json(meta ? { data, meta } : { data });
}

export function repondreErreur(erreur: unknown): Response {
  if (erreur instanceof ErreurErp) {
    // Le détail interne (clé absente, ERP injoignable) reste dans les journaux du serveur.
    // `requestId` : le même identifiant se retrouve dans les journaux de l'ERP (V2.3).
    // 401/403 : l'ERP refuse la clé du canal, une panne de configuration du serveur — jamais
    // un 401 transmis au navigateur (il le prendrait pour une session perdue).
    const panneServeur = erreur.statut >= 500 || erreur.statut === 401 || erreur.statut === 403;
    if (panneServeur) {
      console.error("[BFF catalogue]", erreur.statut, erreur.code, erreur.message, `requestId=${erreur.requestId ?? "?"}`);
      return Response.json(
        { error: { code: "ERP_INDISPONIBLE", message: "Le catalogue est momentanément indisponible." } },
        { status: 502 },
      );
    }
    return Response.json({ error: { code: erreur.code, message: erreur.message } }, { status: erreur.statut });
  }
  console.error("[BFF catalogue]", erreur);
  return Response.json(
    { error: { code: "ERP_INDISPONIBLE", message: "Le catalogue est momentanément indisponible." } },
    { status: 502 },
  );
}

/** Enchaîne l'appel et la conversion, en transformant toute erreur en réponse propre. */
export async function traiter(action: () => Promise<Response>): Promise<Response> {
  try {
    return await action();
  } catch (erreur) {
    return repondreErreur(erreur);
  }
}
