/**
 * Fixtures du domaine reseller (12_OUT_OF_SCOPE_DOMAINS.md §5).
 *
 * Tout est simulé : aucun octroi de crédit réel, aucune facture PDF, aucun
 * paiement. Les formes respectent 02_API_CONTRACTS.md (catalogue, panier) et
 * les contrats revendeur du document hors périmètre.
 */

export interface ResellerProfileFixture {
  companyName: string;
  status: "PENDING" | "APPROVED" | "REJECTED";
  discountTier: { name: string; discountPercent: number };
}

export interface ResellerProductFixture {
  id: string;
  slug: string;
  name: string;
  brand: { id: string; name: string; slug: string };
  category: { id: string; name: string; slug: string };
  salePriceXof: number;
  compareAtPriceXof: number | null;
  primaryImageUrl: string;
  tags: string[];
  ratingAverage: number;
  ratingCount: number;
  stockStatus: "IN_STOCK" | "LOW_STOCK" | "OUT_OF_STOCK";
}

export interface ResellerCartItemFixture {
  id: string;
  productId: string;
  productName: string;
  productSlug: string;
  imageUrl: string;
  quantity: number;
  unitPriceXof: number;
  lineTotalXof: number;
}

export interface ResellerOrderItemFixture {
  id: string;
  productName: string;
  quantity: number;
  unitPriceXof: number;
}

export interface ResellerOrderFixture {
  id: string;
  orderNumber: string;
  status: "PENDING" | "CONFIRMED" | "SHIPPED" | "DELIVERED" | "CANCELLED";
  items: ResellerOrderItemFixture[];
  totalXof: number;
  paymentTermsDays: number;
  createdAt: string;
  deliveryMethodCode: string;
  zoneId: string;
  address: string;
}

export interface ResellerInvoiceFixture {
  id: string;
  invoiceNumber: string;
  orderNumber: string;
  issuedAt: string;
  dueAt: string;
  amountXof: number;
  status: "PAID" | "DUE" | "OVERDUE";
}

export interface ResellerInstallmentFixture {
  installmentNumber: number;
  amountXof: number;
  dueAt: string;
  status: "PAID" | "DUE" | "UPCOMING";
}

export interface ResellerCreditLineFixture {
  approvedLimitXof: number;
  paymentTermDays: number;
  status: "NONE" | "PENDING" | "APPROVED" | "SUSPENDED";
  installments: ResellerInstallmentFixture[];
}

/** Compte revendeur de démonstration (rôle RESELLER côté mock). */
export const resellerAccountFixture = {
  id: "u-reseller-01",
  firstName: "Fatou",
  lastName: "Ndoye",
  email: "revendeur@lomultimedia.com",
  phone: "+221 77 512 44 09",
};

export const resellerProfileFixture: ResellerProfileFixture = {
  companyName: "Sen Digital Distribution",
  status: "APPROVED",
  discountTier: { name: "Palier 3 — Argent", discountPercent: 18 },
};

const IMG = "https://images.unsplash.com/";

export const resellerCatalogueFixture: ResellerProductFixture[] = [
  {
    id: "p-01",
    slug: "hp-pavilion-15",
    name: "HP Pavilion 15 — i5 / 16 Go / 512 Go",
    brand: { id: "b-hp", name: "HP", slug: "hp" },
    category: { id: "c-pc", name: "Ordinateurs portables", slug: "ordinateurs-portables" },
    salePriceXof: 549000,
    compareAtPriceXof: 599000,
    primaryImageUrl: `${IMG}photo-1496181133206-80ce9b88a853?w=600&q=70`,
    tags: ["EN STOCK"],
    ratingAverage: 4.6,
    ratingCount: 128,
    stockStatus: "IN_STOCK",
  },
  {
    id: "p-02",
    slug: "lenovo-ideapad-3",
    name: "Lenovo IdeaPad 3 — Ryzen 5 / 8 Go",
    brand: { id: "b-lenovo", name: "Lenovo", slug: "lenovo" },
    category: { id: "c-pc", name: "Ordinateurs portables", slug: "ordinateurs-portables" },
    salePriceXof: 389000,
    compareAtPriceXof: null,
    primaryImageUrl: `${IMG}photo-1517336714731-489689fd1ca8?w=600&q=70`,
    tags: ["EN STOCK"],
    ratingAverage: 4.3,
    ratingCount: 64,
    stockStatus: "IN_STOCK",
  },
  {
    id: "p-03",
    slug: "imprimante-epson-ecotank",
    name: "Imprimante Epson EcoTank L3260",
    brand: { id: "b-epson", name: "Epson", slug: "epson" },
    category: { id: "c-impr", name: "Impression", slug: "impression" },
    salePriceXof: 189000,
    compareAtPriceXof: 205000,
    primaryImageUrl: `${IMG}photo-1612815154858-60aa4c59eaa6?w=600&q=70`,
    tags: ["PROMO"],
    ratingAverage: 4.5,
    ratingCount: 41,
    stockStatus: "LOW_STOCK",
  },
  {
    id: "p-04",
    slug: "kit-starlink-standard",
    name: "Kit Starlink Standard",
    brand: { id: "b-starlink", name: "Starlink", slug: "starlink" },
    category: { id: "c-reseau", name: "Réseau et connectivité", slug: "reseau" },
    salePriceXof: 425000,
    compareAtPriceXof: null,
    primaryImageUrl: `${IMG}photo-1544197150-b99a580bb7a8?w=600&q=70`,
    tags: ["NOUVEAU"],
    ratingAverage: 4.8,
    ratingCount: 22,
    stockStatus: "IN_STOCK",
  },
  {
    id: "p-05",
    slug: "camera-hikvision-4mp",
    name: "Caméra Hikvision 4 MP — pack 4 unités",
    brand: { id: "b-hik", name: "Hikvision", slug: "hikvision" },
    category: { id: "c-secu", name: "Sécurité", slug: "securite" },
    salePriceXof: 315000,
    compareAtPriceXof: 349000,
    primaryImageUrl: `${IMG}photo-1557324232-b8917d3c3dcb?w=600&q=70`,
    tags: ["PROMO"],
    ratingAverage: 4.4,
    ratingCount: 37,
    stockStatus: "IN_STOCK",
  },
  {
    id: "p-06",
    slug: "samsung-galaxy-a35",
    name: "Samsung Galaxy A35 — 256 Go",
    brand: { id: "b-samsung", name: "Samsung", slug: "samsung" },
    category: { id: "c-tel", name: "Smartphones", slug: "smartphones" },
    salePriceXof: 179000,
    compareAtPriceXof: null,
    primaryImageUrl: `${IMG}photo-1610945415295-d9bbf067e59c?w=600&q=70`,
    tags: ["EN STOCK"],
    ratingAverage: 4.5,
    ratingCount: 96,
    stockStatus: "IN_STOCK",
  },
  {
    id: "p-07",
    slug: "onduleur-apc-1500va",
    name: "Onduleur APC Back-UPS 1500 VA",
    brand: { id: "b-apc", name: "APC", slug: "apc" },
    category: { id: "c-energie", name: "Énergie", slug: "energie" },
    salePriceXof: 145000,
    compareAtPriceXof: null,
    primaryImageUrl: `${IMG}photo-1518770660439-4636190af475?w=600&q=70`,
    tags: ["EN STOCK"],
    ratingAverage: 4.2,
    ratingCount: 18,
    stockStatus: "LOW_STOCK",
  },
  {
    id: "p-08",
    slug: "videoprojecteur-epson-eb",
    name: "Vidéoprojecteur Epson EB-E10",
    brand: { id: "b-epson", name: "Epson", slug: "epson" },
    category: { id: "c-multi", name: "Multimédia", slug: "multimedia" },
    salePriceXof: 265000,
    compareAtPriceXof: null,
    primaryImageUrl: `${IMG}photo-1626379953822-baec19c3accd?w=600&q=70`,
    tags: ["EN STOCK"],
    ratingAverage: 4.1,
    ratingCount: 12,
    stockStatus: "OUT_OF_STOCK",
  },
];

export const resellerOrdersFixture: ResellerOrderFixture[] = [
  {
    id: "ro-0002",
    orderNumber: "RV-2026-000212",
    status: "SHIPPED",
    items: [
      {
        id: "roi-1",
        productName: "HP Pavilion 15 — i5 / 16 Go",
        quantity: 6,
        unitPriceXof: 450180,
      },
      { id: "roi-2", productName: "Onduleur APC 1500 VA", quantity: 4, unitPriceXof: 118900 },
    ],
    totalXof: 3176680,
    paymentTermsDays: 30,
    createdAt: "2026-08-28T10:20:00Z",
    deliveryMethodCode: "PICKUP_SHOWROOM",
    zoneId: "z-dakar",
    address: "Showroom LO Multimédia — Dakar Plateau",
  },
  {
    id: "ro-0001",
    orderNumber: "RV-2026-000188",
    status: "DELIVERED",
    items: [
      {
        id: "roi-3",
        productName: "Samsung Galaxy A35 — 256 Go",
        quantity: 12,
        unitPriceXof: 146780,
      },
    ],
    totalXof: 1761360,
    paymentTermsDays: 30,
    createdAt: "2026-07-09T08:05:00Z",
    deliveryMethodCode: "DELIVERY_DAKAR",
    zoneId: "z-dakar",
    address: "Marché Colobane, boutique 42, Dakar",
  },
];

export const resellerInvoicesFixture: ResellerInvoiceFixture[] = [
  {
    id: "inv-0002",
    invoiceNumber: "FA-2026-000212",
    orderNumber: "RV-2026-000212",
    issuedAt: "2026-08-28T10:30:00Z",
    dueAt: "2026-09-27T10:30:00Z",
    amountXof: 3176680,
    status: "DUE",
  },
  {
    id: "inv-0001",
    invoiceNumber: "FA-2026-000188",
    orderNumber: "RV-2026-000188",
    issuedAt: "2026-07-09T08:20:00Z",
    dueAt: "2026-08-08T08:20:00Z",
    amountXof: 1761360,
    status: "PAID",
  },
];

export const resellerCreditLineFixture: ResellerCreditLineFixture = {
  approvedLimitXof: 4000000,
  paymentTermDays: 30,
  status: "APPROVED",
  installments: [
    { installmentNumber: 1, amountXof: 1058893, dueAt: "2026-09-27T00:00:00Z", status: "DUE" },
    { installmentNumber: 2, amountXof: 1058893, dueAt: "2026-10-27T00:00:00Z", status: "UPCOMING" },
    { installmentNumber: 3, amountXof: 1058894, dueAt: "2026-11-27T00:00:00Z", status: "UPCOMING" },
  ],
};
