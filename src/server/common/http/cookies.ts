/**
 * Cookies du BFF : toujours httpOnly (illisibles en JS), Secure et
 * SameSite=Lax (pas envoyés sur un POST venu d'un autre site).
 */

export function lireCookie(request: Request, nom: string): string | null {
  const entete = request.headers.get("Cookie");
  if (!entete) return null;
  for (const morceau of entete.split(";")) {
    const [cle, ...valeur] = morceau.trim().split("=");
    if (cle === nom) return valeur.join("=") || null;
  }
  return null;
}

export function ecrireCookie(nom: string, valeur: string, maxAgeSecondes: number): string {
  return `${nom}=${valeur}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${maxAgeSecondes}`;
}

export function effacerCookie(nom: string): string {
  return ecrireCookie(nom, "", 0);
}

/** Identifiant opaque de 256 bits, en base64url (session, panier). */
export function genererIdentifiantOpaque(): string {
  const octets = crypto.getRandomValues(new Uint8Array(32));
  return btoa(String.fromCharCode(...octets))
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");
}
