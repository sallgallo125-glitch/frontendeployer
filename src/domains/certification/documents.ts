/**
 * Documents d'agrément : métadonnées et fichiers empaquetés.
 *
 * Source unique, partagée par l'application et par les mocks. Les images sont
 * maintenant référencées par des chemins publics pour assurer le chargement correct.
 *
 * Les numéros et les dates sont des valeurs de démonstration, à remplacer par
 * les références réelles imprimées sur les documents.
 */

// Chemins publics des images de certifications
const apple = "/certifications/certificat_apple.png";
const canon = "/certifications/certificat_canon.png";
const dell = "/certifications/certificat_dell.png";
const hikvision = "/certifications/certificat_hikvision.png";
const hp = "/certifications/certificat_hp.png";
const kaspersky = "/certifications/certificat_kaspersky.png";
const lenovo = "/certifications/certificat_lenovo.png";
const tenda = "/certifications/certificat_tenda.png";

import type { Certification } from "./types";

/**
 * Zone masquée sur l'affichage public, en proportions du document redressé
 * (0 = bord gauche ou haut, 1 = bord droit ou bas). On y couvre ce qui
 * permettrait de refabriquer un document crédible : signatures, numéros de
 * référence et identifiants de société.
 */
export interface CertificationMask {
  x: number;
  y: number;
  w: number;
  h: number;
  /** Ce que la zone contient, pour la relecture et l'accessibilité. */
  label: string;
}

export interface CertificationDocument extends Certification {
  /** Adresse du fichier empaqueté : réservée au serveur et au repli local. */
  asset: string;
  masks: CertificationMask[];
}

export const CERTIFICATION_DOCUMENTS: CertificationDocument[] = [
  {
    id: "cert-hp",
    brand: "HP",
    name: "Certificat HP Amplify Power",
    number: "HP-AMP-2026-0148",
    holder: "LO Multimédia SARL",
    issuedOn: "2026-01-15",
    validUntil: "2027-01-14",
    status: "VALID",
    landscape: true,
    alt: "Certificat officiel HP Amplify Power",
    asset: hp,
    masks: [
      { x: 0.74, y: 0.425, w: 0.24, h: 0.06, label: "numéro d'identification de la société" },
      { x: 0.03, y: 0.7, w: 0.52, h: 0.13, label: "signatures" },
    ],
  },
  {
    id: "cert-apple",
    brand: "Apple",
    name: "Certificat Apple Authorised Reseller",
    number: "APL-AR-2026-0377",
    holder: "LO Multimédia SARL",
    issuedOn: "2026-02-01",
    validUntil: "2027-01-31",
    status: "VALID",
    landscape: false,
    alt: "Certificat officiel Apple Authorised Reseller",
    asset: apple,
    masks: [
      { x: 0.19, y: 0.6, w: 0.19, h: 0.05, label: "référence Apple" },
      { x: 0.1, y: 0.81, w: 0.24, h: 0.1, label: "signature" },
    ],
  },
  {
    id: "cert-lenovo",
    brand: "Lenovo",
    name: "Certificat Lenovo Partner Gold",
    number: "LNV-PG-2026-0092",
    holder: "LO Multimédia SARL",
    issuedOn: "2026-01-08",
    validUntil: "2027-01-07",
    status: "VALID",
    landscape: true,
    alt: "Certificat officiel Lenovo Partner Gold",
    asset: lenovo,
    masks: [{ x: 0.06, y: 0.71, w: 0.3, h: 0.13, label: "signature" }],
  },
  {
    id: "cert-dell",
    brand: "Dell",
    name: "Certificat Dell Technologies",
    number: "DELL-PT-2026-0231",
    holder: "LO Multimédia SARL",
    issuedOn: "2026-03-02",
    validUntil: "2027-03-01",
    status: "VALID",
    landscape: true,
    alt: "Certificat officiel Dell Technologies",
    asset: dell,
    masks: [{ x: 0.04, y: 0.65, w: 0.27, h: 0.14, label: "signature" }],
  },
  {
    id: "cert-canon",
    brand: "Canon",
    name: "Certificat Canon Partner Gold",
    number: "CAN-PG-2026-0064",
    holder: "LO Multimédia SARL",
    issuedOn: "2026-02-20",
    validUntil: "2027-02-19",
    status: "VALID",
    landscape: false,
    alt: "Certificat officiel Canon Partner Gold",
    asset: canon,
    masks: [{ x: 0.55, y: 0.73, w: 0.36, h: 0.15, label: "signature" }],
  },
  {
    id: "cert-kaspersky",
    brand: "Kaspersky",
    name: "Certificat Kaspersky Revendeur Agréé",
    number: "KAS-RA-2026-0519",
    holder: "LO Multimédia SARL",
    issuedOn: "2026-01-22",
    validUntil: "2027-01-21",
    status: "VALID",
    landscape: false,
    alt: "Certificat officiel Kaspersky Revendeur Agréé",
    asset: kaspersky,
    masks: [{ x: 0.55, y: 0.73, w: 0.36, h: 0.15, label: "signature" }],
  },
  {
    id: "cert-hikvision",
    brand: "Hikvision",
    name: "Agrément Hikvision Distributeur National",
    number: "HIK-DN-2026-0007",
    holder: "LO Multimédia SARL",
    issuedOn: "2026-02-10",
    validUntil: "2027-02-09",
    status: "VALID",
    landscape: false,
    alt: "Agrément officiel Hikvision Distributeur National",
    asset: hikvision,
    masks: [{ x: 0.13, y: 0.655, w: 0.74, h: 0.11, label: "signatures" }],
  },
  {
    id: "cert-tenda",
    brand: "Tenda",
    name: "Certificat Tenda Partenaire Réseau",
    number: "TND-PR-2026-0183",
    holder: "LO Multimédia SARL",
    issuedOn: "2026-03-14",
    validUntil: "2027-03-13",
    status: "VALID",
    landscape: true,
    alt: "Certificat officiel Tenda Partenaire Réseau",
    asset: tenda,
    masks: [{ x: 0.28, y: 0.56, w: 0.46, h: 0.14, label: "signature" }],
  },
];

/** Métadonnées publiques : ni l'adresse du fichier, ni les zones masquées. */
export const certificationMetadata = ({
  asset: _asset,
  masks: _masks,
  ...metadata
}: CertificationDocument): Certification => metadata;

export const certificationDocumentById = (id: string) =>
  CERTIFICATION_DOCUMENTS.find((document) => document.id === id) ?? null;

/** Recherche par numéro, insensible à la casse, aux espaces et aux points. */
export const certificationDocumentByNumber = (numero: string) => {
  const cherche = numero.replace(/[\s.]/g, "").toUpperCase();
  return (
    CERTIFICATION_DOCUMENTS.find(
      (document) => document.number.replace(/[\s.]/g, "").toUpperCase() === cherche,
    ) ?? null
  );
};
