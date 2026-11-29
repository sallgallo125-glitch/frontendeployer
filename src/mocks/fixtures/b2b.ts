import type { QuoteDetail, QuoteSummary } from "@/domains/b2b/types";

/**
 * Fixtures du domaine b2b.
 * `ORG-DEMO` est l'organisation de démonstration : c'est la seule qui porte des
 * devis, parce que les contrats ne décrivent aucun mécanisme d'approbation
 * d'organisation côté frontend.
 */

export const DEMO_ORGANIZATION = {
  id: "ORG-DEMO",
  name: "Sénégal Digital Services SARL",
  /** Statut de démonstration : une organisation déjà validée côté LO Multimédia. */
  status: "APPROVED",
};

export const demoQuotes: QuoteSummary[] = [
  {
    id: "qt-1001",
    quoteNumber: "DEV-2026-1001",
    status: "SENT",
    totalXof: 8_450_000,
    validUntil: "2026-10-15",
  },
  {
    id: "qt-1002",
    quoteNumber: "DEV-2026-1002",
    status: "ACCEPTED",
    totalXof: 2_180_000,
    validUntil: "2026-09-30",
  },
  {
    id: "qt-1003",
    quoteNumber: "DEV-2026-0987",
    status: "EXPIRED",
    totalXof: 640_000,
    validUntil: "2026-08-12",
  },
];

export const demoQuoteDetails: QuoteDetail[] = [
  {
    id: "qt-1001",
    quoteNumber: "DEV-2026-1001",
    status: "SENT",
    items: [
      {
        description: "Ordinateur portable HP ProBook 450 G10 — i7 / 16 Go / 512 Go",
        quantity: 10,
        unitPriceXof: 685_000,
        totalXof: 6_850_000,
      },
      {
        description: "Station d'accueil USB-C HP G5",
        quantity: 10,
        unitPriceXof: 95_000,
        totalXof: 950_000,
      },
      {
        description: "Installation, paramétrage et formation sur site",
        quantity: 1,
        unitPriceXof: 650_000,
        totalXof: 650_000,
      },
    ],
    subtotalXof: 8_450_000,
    discountXof: 420_000,
    taxXof: 1_445_400,
    totalXof: 8_450_000,
    paymentTermsDays: 30,
    validUntil: "2026-10-15",
    signedDocumentPath: null,
  },
  {
    id: "qt-1002",
    quoteNumber: "DEV-2026-1002",
    status: "ACCEPTED",
    items: [
      {
        description: "Caméra de vidéosurveillance Hikvision 4 Mp",
        quantity: 12,
        unitPriceXof: 125_000,
        totalXof: 1_500_000,
      },
      {
        description: "Enregistreur NVR 16 canaux + disque 4 To",
        quantity: 1,
        unitPriceXof: 480_000,
        totalXof: 480_000,
      },
      {
        description: "Câblage et mise en service",
        quantity: 1,
        unitPriceXof: 200_000,
        totalXof: 200_000,
      },
    ],
    subtotalXof: 2_180_000,
    discountXof: 0,
    taxXof: 392_400,
    totalXof: 2_180_000,
    paymentTermsDays: 15,
    validUntil: "2026-09-30",
    signedDocumentPath: null,
  },
  {
    id: "qt-1003",
    quoteNumber: "DEV-2026-0987",
    status: "EXPIRED",
    items: [
      {
        description: "Imprimante multifonction Canon i-SENSYS MF463dw",
        quantity: 2,
        unitPriceXof: 320_000,
        totalXof: 640_000,
      },
    ],
    subtotalXof: 640_000,
    discountXof: 0,
    taxXof: 115_200,
    totalXof: 640_000,
    paymentTermsDays: 0,
    validUntil: "2026-08-12",
    signedDocumentPath: null,
  },
];
