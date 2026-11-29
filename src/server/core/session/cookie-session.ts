/**
 * Cookie de session du BFF : seul lien entre le navigateur et sa session.
 */
import {
  ecrireCookie,
  effacerCookie,
  genererIdentifiantOpaque,
  lireCookie,
} from "../../common/http/cookies";
import { DUREE_SESSION_SECONDES } from "./source-sessions";

export const NOM_COOKIE_SESSION = "lo_session";

export const genererIdSession = genererIdentifiantOpaque;

export function lireIdSession(request: Request): string | null {
  return lireCookie(request, NOM_COOKIE_SESSION);
}

export function cookieSession(idSession: string): string {
  return ecrireCookie(NOM_COOKIE_SESSION, idSession, DUREE_SESSION_SECONDES);
}

export function cookieSessionEfface(): string {
  return effacerCookie(NOM_COOKIE_SESSION);
}
