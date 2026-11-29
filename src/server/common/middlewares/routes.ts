/**
 * Toute route `src/routes/api.*.ts` passe par `routePublique()` ou `routeClient()`
 * (vérifié par `routes-protegees.test.ts`). Ils apportent :
 * - un `X-Request-Id` (repris du front ou généré), renvoyé dans la réponse ;
 * - le refus des requêtes d'écriture venues d'une autre origine (CSRF) ;
 * - la conversion de toute erreur en enveloppe `{ success: false, error }` ;
 * - pour `routeClient()`, l'exigence d'une session (cookie) ; une session
 *   invalide efface le cookie.
 */
import { cookieSessionEfface, lireIdSession } from "../../core/session/cookie-session";
import { erreurBff } from "../errors/erreur-api";
import { normaliserErreur, repondreErreur } from "../http/reponses";

export interface ContexteRoute {
  request: Request;
  params: Record<string, string>;
  requestId: string;
  /** Identifiant de session lu dans le cookie, s'il y en a un. */
  idSession: string | null;
}

export interface ContexteRouteClient extends ContexteRoute {
  idSession: string;
}

type GestionnaireTanStack = (contexte: { request: Request; params?: unknown }) => Promise<Response>;

const METHODES_LECTURE = new Set(["GET", "HEAD", "OPTIONS"]);
const CODES_SESSION_PERDUE = new Set(["CLIENT_NON_AUTHENTIFIE", "SESSION_INVALIDE"]);

/** Une écriture n'est acceptée que si elle vient du site lui-même (ou d'un appel serveur à serveur). */
function origineAutorisee(request: Request): boolean {
  if (METHODES_LECTURE.has(request.method)) return true;
  // Posé par le navigateur, impossible à falsifier depuis une page.
  const site = request.headers.get("Sec-Fetch-Site");
  if (site) return site === "same-origin" || site === "none";
  const origine = request.headers.get("Origin");
  if (!origine) return true;
  try {
    return new URL(origine).host === request.headers.get("Host");
  } catch {
    return false;
  }
}

function lireRequestId(request: Request): string {
  const recu = request.headers.get("X-Request-Id");
  return recu && /^[\w.-]{8,128}$/.test(recu) ? recu : crypto.randomUUID();
}

function envelopper<C extends ContexteRoute>(
  exigerSession: boolean,
  gestionnaire: (contexte: C) => Promise<Response>,
): GestionnaireTanStack {
  return async ({ request, params }) => {
    const requestId = lireRequestId(request);
    const idSession = lireIdSession(request);
    let reponse: Response;
    try {
      if (!origineAutorisee(request)) throw erreurBff("ORIGINE_REFUSEE");
      if (exigerSession && !idSession) throw erreurBff("CLIENT_NON_AUTHENTIFIE");
      reponse = await gestionnaire({
        request,
        params: (params ?? {}) as Record<string, string>,
        requestId,
        idSession,
      } as C);
    } catch (erreur) {
      const erreurApi = normaliserErreur(erreur, requestId);
      const entetes = new Headers();
      if (idSession && CODES_SESSION_PERDUE.has(erreurApi.code)) {
        entetes.append("Set-Cookie", cookieSessionEfface());
      }
      reponse = repondreErreur(erreurApi, entetes);
    }
    reponse.headers.set("X-Request-Id", requestId);
    return reponse;
  };
}

/** Route accessible sans compte (connexion, inscription, catalogue…). */
export function routePublique(gestionnaire: (contexte: ContexteRoute) => Promise<Response>) {
  return envelopper(false, gestionnaire);
}

/** Route réservée à un client connecté : 401 CLIENT_NON_AUTHENTIFIE sans cookie de session. */
export function routeClient(gestionnaire: (contexte: ContexteRouteClient) => Promise<Response>) {
  return envelopper(true, gestionnaire);
}
