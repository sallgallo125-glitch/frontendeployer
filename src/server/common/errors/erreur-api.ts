import { CODES_ERREUR_BFF, type CodeErreurBff } from "./codes-erreur";

/**
 * Erreur renvoyée au front sous la forme `{ success: false, error: { code, message, details } }`.
 * `code` est soit un code de l'ERP relayé tel quel, soit un code du catalogue
 * du BFF (`codes-erreur.ts`). Décider d'un comportement sur `code`, jamais sur `message`.
 */
export class ErreurApi extends Error {
  constructor(
    public readonly statut: number,
    public readonly code: string,
    message: string,
    public readonly details: Record<string, unknown> | null = null,
    public readonly requestId: string | null = null,
  ) {
    super(message);
    this.name = "ErreurApi";
  }
}

/** Erreur d'un code du catalogue du BFF, avec son statut et son message par défaut. */
export function erreurBff(
  code: CodeErreurBff,
  options: { message?: string; details?: Record<string, unknown>; requestId?: string } = {},
): ErreurApi {
  const definition = CODES_ERREUR_BFF[code];
  return new ErreurApi(
    definition.statut,
    code,
    options.message ?? definition.message,
    options.details ?? null,
    options.requestId ?? null,
  );
}

/**
 * Renomme les champs fautifs d'une erreur ERP vers les noms du front
 * (`details.champs` et `details.champ`). Les chemins pointés gardent leur suite :
 * `adresse.commune` → `address.district`. Un champ sans correspondance garde son nom.
 */
export function renommerChampsErreur(
  erreur: unknown,
  correspondance: Record<string, string>,
): unknown {
  if (!(erreur instanceof ErreurApi) || !erreur.details) return erreur;

  const renommer = (chemin: string) =>
    chemin
      .split(".")
      .map((segment) => correspondance[segment] ?? segment)
      .join(".");

  const details: Record<string, unknown> = { ...erreur.details };
  const champs = details["champs"];
  if (typeof champs === "object" && champs !== null) {
    details["champs"] = Object.fromEntries(
      Object.entries(champs).map(([chemin, messages]) => [renommer(chemin), messages]),
    );
  }
  const champ = details["champ"];
  if (typeof champ === "string") details["champ"] = renommer(champ);

  return new ErreurApi(erreur.statut, erreur.code, erreur.message, details, erreur.requestId);
}
