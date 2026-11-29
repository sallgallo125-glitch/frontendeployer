/**
 * Signature HMAC-SHA256 des webhooks, en-tête `t=<horodatage>,v1=<hex>[,v1=…]`.
 * Ce qui est signé dépend du prestataire : `${t}.${corps}` par défaut
 * (démonstration), `${t}${corps}` chez Wave. Plusieurs `v1` coexistent pendant
 * un changement de secret : un seul doit correspondre.
 * Web Crypto : fonctionne sous Node comme sur Cloudflare.
 */

/** Au-delà, un webhook signé est refusé (protection contre le rejeu d'un vieux message). */
export const TOLERANCE_SIGNATURE_SECONDES = 5 * 60;

/** Message effectivement signé, à partir de l'horodatage et du corps brut. */
export type FormatSigne = (horodatage: number, corps: string) => string;
export const FORMAT_POINT: FormatSigne = (horodatage, corps) => `${horodatage}.${corps}`;
/** docs.wave.com/webhook : horodatage et corps brut concaténés, sans séparateur. */
export const FORMAT_WAVE: FormatSigne = (horodatage, corps) => `${horodatage}${corps}`;

export async function hmacHex(secret: string, message: string): Promise<string> {
  const encodeur = new TextEncoder();
  const cle = await crypto.subtle.importKey(
    "raw",
    encodeur.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const signature = await crypto.subtle.sign("HMAC", cle, encodeur.encode(message));
  return [...new Uint8Array(signature)]
    .map((octet) => octet.toString(16).padStart(2, "0"))
    .join("");
}

/** Comparaison en temps constant : ne révèle pas où deux signatures diffèrent. */
export function egalesEnTempsConstant(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let difference = 0;
  for (let i = 0; i < a.length; i += 1) difference |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return difference === 0;
}

export async function signer(
  secret: string,
  corps: string,
  horodatage = Math.floor(Date.now() / 1000),
  format: FormatSigne = FORMAT_POINT,
): Promise<string> {
  return `t=${horodatage},v1=${await hmacHex(secret, format(horodatage, corps))}`;
}

export async function signatureValide(
  secret: string,
  corps: string,
  entete: string | null,
  maintenantSecondes = Math.floor(Date.now() / 1000),
  format: FormatSigne = FORMAT_POINT,
): Promise<boolean> {
  if (!entete) return false;
  const parties = entete.split(",").map((partie) => {
    const [cle = "", ...valeur] = partie.trim().split("=");
    return { cle, valeur: valeur.join("=") };
  });
  const horodatage = Number(parties.find((partie) => partie.cle === "t")?.valeur);
  const recues = parties.filter((partie) => partie.cle === "v1" && partie.valeur);
  if (!Number.isInteger(horodatage) || recues.length === 0) return false;
  if (Math.abs(maintenantSecondes - horodatage) > TOLERANCE_SIGNATURE_SECONDES) return false;
  const calculee = await hmacHex(secret, format(horodatage, corps));
  return recues.some((recue) => egalesEnTempsConstant(calculee, recue.valeur));
}
