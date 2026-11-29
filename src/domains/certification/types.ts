/** Modèles du domaine certification (documents d'agrément). */

export type CertificationStatus = "VALID" | "EXPIRED" | "REVOKED";

/** Métadonnées publiques d'un agrément : jamais l'adresse du fichier. */
export interface Certification {
  id: string;
  brand: string;
  name: string;
  number: string;
  holder: string;
  issuedOn: string;
  validUntil: string;
  status: CertificationStatus;
  landscape: boolean;
  alt: string;
}

/** Zone couverte sur l'affichage, en proportions du document redressé. */
export interface CertificationMaskedArea {
  x: number;
  y: number;
  w: number;
  h: number;
  label: string;
}

/** Autorisation d'aperçu : adresse à usage unique et texte du filigrane. */
export interface CertificationPreview {
  url: string;
  expiresAt: string;
  validitySeconds: number;
  reference: string;
  watermark: string;
  landscape: boolean;
  alt: string;
  /** Signatures, numéros et identifiants à couvrir avant affichage. */
  maskedAreas: CertificationMaskedArea[];
}

/** Réponse de la vérification publique d'un numéro d'agrément. */
export type CertificationVerification =
  { found: false; message: string } | (Certification & { found: true; message: string });
