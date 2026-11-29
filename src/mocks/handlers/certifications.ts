import { http, HttpResponse, type RequestHandler } from "msw";

import { certificationMetadata } from "@/domains/certification/documents";

import { certificationById, certificationsFixture } from "../fixtures/certifications";
import { fail, networkLatency, ok } from "../latency";

/**
 * Domaine certification — documents d'agrément.
 *
 * Trois règles, reprises telles quelles par NestJS au mois 2 :
 *   1. le fichier n'est jamais servi par une adresse fixe et devinable ;
 *   2. l'aperçu s'obtient par un jeton à durée de vie courte, à usage unique ;
 *   3. l'image renvoyée est filigranée et non mise en cache.
 *
 * Ici le filigrane est dessiné par le navigateur (démonstration) ; en
 * production il sera incrusté côté serveur, avant l'envoi des octets.
 */

const VALIDITE_MS = 2 * 60 * 1000;

interface Jeton {
  certificationId: string;
  reference: string;
  expiresAt: number;
}

const jetons = new Map<string, Jeton>();

/** Réinitialisation pour les tests. */
export function resetCertificationTokens() {
  jetons.clear();
}

/** Référence courte inscrite dans le filigrane, pour tracer une fuite. */
function nouvelleReference() {
  const bytes = new Uint8Array(3);
  crypto.getRandomValues(bytes);
  return [...bytes]
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("")
    .toUpperCase();
}

/** Métadonnées publiques : le champ `asset` est retiré de la réponse. */
const publique = certificationMetadata;

export const certificationHandlers: RequestHandler[] = [
  /** Métadonnées publiques : jamais l'adresse du fichier. */
  http.get("*/v1/certifications", async () => {
    await networkLatency();
    return ok(certificationsFixture.map(publique));
  }),

  /**
   * Demande d'aperçu : renvoie une adresse à usage unique, valable deux
   * minutes, et la référence à inscrire dans le filigrane.
   */
  http.post("*/v1/certifications/:id/preview", async ({ params }) => {
    await networkLatency(200, 500);
    const certificat = certificationById(String(params["id"]));
    if (!certificat) return fail("NOT_FOUND", "Ce document n'existe pas.");

    const jeton = crypto.randomUUID();
    const reference = nouvelleReference();
    jetons.set(jeton, {
      certificationId: certificat.id,
      reference,
      expiresAt: Date.now() + VALIDITE_MS,
    });

    return ok({
      url: `/api/v1/certifications/${certificat.id}/image?token=${jeton}`,
      expiresAt: new Date(Date.now() + VALIDITE_MS).toISOString(),
      validitySeconds: VALIDITE_MS / 1000,
      reference,
      watermark: `LO Multimédia · document protégé · réf. ${reference}`,
      landscape: certificat.landscape,
      alt: certificat.alt,
      // En production, le serveur couvrira ces zones lui-même sur l'image.
      maskedAreas: certificat.masks,
    });
  }),

  /**
   * Octets de l'image, seulement sur présentation d'un jeton valide. Le jeton
   * est consommé : recharger l'adresse ne donne rien, la partager non plus.
   */
  http.get("*/v1/certifications/:id/image", async ({ params, request }) => {
    const jetonBrut = new URL(request.url).searchParams.get("token") ?? "";
    const jeton = jetons.get(jetonBrut);
    jetons.delete(jetonBrut);

    if (!jeton || jeton.certificationId !== String(params["id"]) || jeton.expiresAt < Date.now()) {
      return fail("FORBIDDEN", "Lien d'aperçu expiré : rouvrez le document.");
    }

    const certificat = certificationById(jeton.certificationId);
    if (!certificat) return fail("NOT_FOUND", "Ce document n'existe pas.");

    // Adresse du fichier empaqueté, résolue depuis l'origine de la page : elle
    // n'apparaît jamais dans une réponse, seul ce gestionnaire la connaît.
    const fichier = await fetch(new URL(certificat.asset, request.url));
    return new HttpResponse(await fichier.arrayBuffer(), {
      headers: {
        "Content-Type": "image/png",
        // Ni cache navigateur, ni cache partagé : l'image ne survit pas à la visite.
        "Cache-Control": "no-store, no-cache, must-revalidate",
        "Content-Disposition": "inline",
        "X-Robots-Tag": "noindex, noimageindex",
      },
    });
  }),

  /**
   * Vérification publique d'un agrément : rend une copie volée sans valeur,
   * puisque n'importe qui peut contrôler le titulaire et la validité.
   */
  http.post("*/v1/certifications/verify", async ({ request }) => {
    await networkLatency(400, 900);
    const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
    const saisi = typeof body?.["number"] === "string" ? body["number"] : "";
    const normalise = saisi.replace(/[\s.]/g, "").toUpperCase();

    if (normalise.length < 6) {
      return fail("VALIDATION_ERROR", "Saisissez le numéro complet inscrit sur le document.", {
        number: "Numéro trop court.",
      });
    }

    const certificat = certificationsFixture.find(
      (item) => item.number.replace(/[\s.]/g, "").toUpperCase() === normalise,
    );

    if (!certificat) {
      return ok({
        found: false,
        message:
          "Aucun agrément ne correspond à ce numéro. Un document présenté sous ce numéro n'est pas délivré à LO Multimédia.",
      });
    }

    const expire = certificat.validUntil < new Date().toISOString().slice(0, 10);
    return ok({
      found: true,
      ...publique(certificat),
      status: expire ? "EXPIRED" : certificat.status,
      message: expire
        ? "Cet agrément a expiré : demandez la version en cours de validité."
        : `Agrément valide, délivré à ${certificat.holder}.`,
    });
  }),
];
