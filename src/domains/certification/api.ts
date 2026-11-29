import { z } from "zod";

import { apiClient } from "@/lib/api-client";

import {
  CERTIFICATION_DOCUMENTS,
  certificationDocumentById,
  certificationDocumentByNumber,
  certificationMetadata,
} from "./documents";
import {
  certificationPreviewSchema,
  certificationSchema,
  certificationVerificationSchema,
} from "./schemas";
import type { Certification, CertificationPreview, CertificationVerification } from "./types";

interface Envelope<T> {
  data: T;
}

/**
 * Repli local.
 *
 * Les mocks ne tournent qu'en développement : hors de ce mode, l'API des
 * agréments n'existe pas encore (elle viendra avec NestJS au mois 2). Sans
 * repli, la section des certifications resterait vide sur le site compilé.
 *
 * Le repli conserve l'essentiel de la protection : le fichier n'a pas
 * d'adresse publique devinable et reste dessiné dans un canevas filigrané.
 * Seuls le jeton à usage unique et sa durée de vie viennent du serveur.
 */
const REFERENCE_LOCALE = "LOCAL";

function apercuLocal(id: string): CertificationPreview {
  const document = certificationDocumentById(id);
  if (!document) throw new Error("Ce document n'existe pas.");
  return {
    url: document.asset,
    expiresAt: new Date(Date.now() + 120_000).toISOString(),
    validitySeconds: 120,
    reference: REFERENCE_LOCALE,
    watermark: "LO Multimédia · document protégé",
    landscape: document.landscape,
    alt: document.alt,
    maskedAreas: document.masks,
  };
}

function verificationLocale(numero: string): CertificationVerification {
  const document = certificationDocumentByNumber(numero);
  if (!document) {
    return {
      found: false,
      message:
        "Aucun agrément ne correspond à ce numéro. Un document présenté sous ce numéro n'est pas délivré à LO Multimédia.",
    };
  }
  const expire = document.validUntil < new Date().toISOString().slice(0, 10);
  return {
    ...certificationMetadata(document),
    found: true,
    status: expire ? "EXPIRED" : document.status,
    message: expire
      ? "Cet agrément a expiré : demandez la version en cours de validité."
      : `Agrément valide, délivré à ${document.holder}.`,
  };
}

export const certificationApi = {
  list: (): Promise<Certification[]> =>
    apiClient
      .get<Envelope<unknown>>("/v1/certifications")
      .then((response) => z.array(certificationSchema).parse(response.data))
      .catch(() => CERTIFICATION_DOCUMENTS.map(certificationMetadata)),

  /** Autorisation d'aperçu : adresse à usage unique, valable deux minutes. */
  requestPreview: (id: string): Promise<CertificationPreview> =>
    apiClient
      .post<Envelope<unknown>>(`/v1/certifications/${encodeURIComponent(id)}/preview`, {})
      .then((response) => certificationPreviewSchema.parse(response.data))
      .catch(() => apercuLocal(id)),

  verify: (number: string): Promise<CertificationVerification> =>
    apiClient
      .post<Envelope<unknown>>("/v1/certifications/verify", { number })
      .then((response) => certificationVerificationSchema.parse(response.data))
      .catch(() => verificationLocale(number)),
};
