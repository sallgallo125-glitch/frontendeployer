/**
 * Fixtures du domaine delivery.
 * Les barèmes reproduisent `delivery_rate_cards` / `rate_context`
 * (DATABASE.md §11.3) : ils ne sont utilisés que par le handler MSW.
 */

export interface DeliveryZoneFixture {
  id: string;
  region: string;
  zoneLabel: string;
  /** Délai indicatif de la zone en mode standard. */
  etaText: string;
  standardFeeXof: number;
  expressFeeXof: number;
  expressAvailable: boolean;
  freeShippingThresholdXof: number;
}

export interface DeliveryMethodFixture {
  id: string;
  code: "STANDARD" | "EXPRESS" | "PICKUP";
  label: string;
  etaText: string;
  icon: string;
  hint: string;
}

export interface DeliveryStoreFixture {
  id: string;
  name: string;
  kind: "SIEGE" | "SHOWROOM";
  address: string;
  phone: string;
  hours: string;
  note: string;
  /** Position sur la carte schématique, en pourcentage. */
  mapLeft: number;
  mapTop: number;
}

export const deliveryZonesFixture: DeliveryZoneFixture[] = [
  {
    id: "zone-dakar-centre",
    region: "Dakar",
    zoneLabel: "Dakar centre (Plateau, Médina, Point E…)",
    etaText: "24 h",
    standardFeeXof: 2000,
    expressFeeXof: 5000,
    expressAvailable: true,
    freeShippingThresholdXof: 250000,
  },
  {
    id: "zone-dakar-banlieue",
    region: "Dakar",
    zoneLabel: "Banlieue de Dakar (Pikine, Guédiawaye, Rufisque)",
    etaText: "24 à 48 h",
    standardFeeXof: 3500,
    expressFeeXof: 7000,
    expressAvailable: true,
    freeShippingThresholdXof: 300000,
  },
  {
    id: "zone-thies",
    region: "Thiès",
    zoneLabel: "Thiès / Mbour / Saly",
    etaText: "48 h",
    standardFeeXof: 5000,
    expressFeeXof: 0,
    expressAvailable: false,
    freeShippingThresholdXof: 500000,
  },
  {
    id: "zone-regions",
    region: "Régions",
    zoneLabel: "Autres régions (Saint-Louis, Kaolack, Touba…)",
    etaText: "48 à 72 h",
    standardFeeXof: 8000,
    expressFeeXof: 0,
    expressAvailable: false,
    freeShippingThresholdXof: 750000,
  },
  {
    id: "zone-casamance",
    region: "Casamance",
    zoneLabel: "Casamance (Ziguinchor, Kolda, Sédhiou)",
    etaText: "72 h",
    standardFeeXof: 12000,
    expressFeeXof: 0,
    expressAvailable: false,
    freeShippingThresholdXof: 1000000,
  },
];

export const deliveryMethodsFixture: DeliveryMethodFixture[] = [
  {
    id: "method-standard",
    code: "STANDARD",
    label: "Livraison standard",
    etaText: "24 à 72 h",
    icon: "🚛",
    hint: "24 à 72 h",
  },
  {
    id: "method-express",
    code: "EXPRESS",
    label: "Livraison express",
    etaText: "Le jour même",
    icon: "⚡",
    hint: "Sous 4 h · Dakar",
  },
  {
    id: "method-pickup",
    code: "PICKUP",
    label: "Retrait showroom",
    etaText: "Immédiat",
    icon: "🏪",
    hint: "Gratuit en showroom",
  },
];

/** Règles de tarification appliquées uniquement côté handler. */
export const deliveryRateContext = {
  freeWeightKg: 5,
  surchargePerExtraKgXof: 500,
};

export const deliveryStoresFixture: DeliveryStoreFixture[] = [
  {
    id: "store-medina",
    name: "Showroom Médina — siège social",
    kind: "SIEGE",
    address: "Avenue Blaise Diagne, Médina, Dakar",
    phone: "+221 33 822 30 60 · WhatsApp +221 77 998 04 04",
    hours: "Lundi au samedi, 9 h – 19 h",
    note: "Atelier SAV sur place",
    mapLeft: 34,
    mapTop: 46,
  },
  {
    id: "store-sandaga",
    name: "Showroom Sandaga",
    kind: "SHOWROOM",
    address: "Marché Sandaga, Dakar Plateau",
    phone: "+221 33 823 81 87",
    hours: "Lundi au samedi, 9 h – 19 h",
    note: "Retrait de commande gratuit",
    mapLeft: 26,
    mapTop: 64,
  },
  {
    id: "store-almadies",
    name: "Point retrait Almadies",
    kind: "SHOWROOM",
    address: "Route des Almadies, Dakar",
    phone: "+221 77 998 04 04",
    hours: "Lundi au samedi, 10 h – 19 h",
    note: "Retrait de commande gratuit",
    mapLeft: 58,
    mapTop: 32,
  },
  {
    id: "store-pikine",
    name: "Relais Pikine",
    kind: "SHOWROOM",
    address: "Avenue Cheikh Anta Diop, Pikine",
    phone: "+221 77 998 04 04",
    hours: "Lundi au samedi, 9 h – 18 h",
    note: "Point relais partenaire",
    mapLeft: 72,
    mapTop: 62,
  },
];
