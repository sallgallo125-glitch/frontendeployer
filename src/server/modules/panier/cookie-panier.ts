/** Cookie du panier : identifiant opaque, indépendant du compte (visiteur ou client). */
import { ecrireCookie, lireCookie } from "../../common/http/cookies";
import { DUREE_PANIER_SECONDES } from "./source-paniers";

export const NOM_COOKIE_PANIER = "lo_panier";

export function lireIdPanier(request: Request): string | null {
  return lireCookie(request, NOM_COOKIE_PANIER);
}

/** Reposé à chaque modification : prolonge la durée de vie du panier. */
export function cookiePanier(idPanier: string): string {
  return ecrireCookie(NOM_COOKIE_PANIER, idPanier, DUREE_PANIER_SECONDES);
}
