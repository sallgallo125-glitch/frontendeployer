/**
 * Agréments servis par les mocks.
 *
 * Source unique : `src/domains/certification/documents.ts`. Les fichiers ne
 * sont plus dans `public/` ; seul le gestionnaire connaît leur adresse, et ne
 * la met jamais dans une réponse.
 */

import {
  CERTIFICATION_DOCUMENTS,
  certificationDocumentById,
  type CertificationDocument,
} from "@/domains/certification/documents";

export type CertificationFixture = CertificationDocument;

export const certificationsFixture = CERTIFICATION_DOCUMENTS;

export const certificationById = certificationDocumentById;
