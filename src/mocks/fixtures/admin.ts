/**
 * Fixtures du domaine admin (périmètre Dev B).
 *
 * Les formes suivent `12_OUT_OF_SCOPE_DOMAINS.md` §7 (« même pattern CRUD que
 * les domaines publics, préfixés /api/v1/admin/… ») et réutilisent les champs
 * déjà figés côté public : cartes cadeaux (§2), candidatures revendeur (§5),
 * bannières marketing (`02_API_CONTRACTS.md` §9), blog et FAQ (§8).
 */

export interface AdminCustomerFixture {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  city: string;
  status: "ACTIVE" | "INACTIVE";
  loyaltyTierCode: "BLEU" | "SILVER" | "GOLD" | "PLATINUM";
  loyaltyPoints: number;
  ordersCount: number;
  totalSpentXof: number;
  createdAt: string;
  lastOrderAt: string | null;
}

export const adminCustomersFixture: AdminCustomerFixture[] = [
  {
    id: "cus-001",
    firstName: "Awa",
    lastName: "Diop",
    email: "awa.diop@example.com",
    phone: "+221 77 123 45 67",
    city: "Dakar",
    status: "ACTIVE",
    loyaltyTierCode: "SILVER",
    loyaltyPoints: 457,
    ordersCount: 12,
    totalSpentXof: 2140000,
    createdAt: "2025-03-14",
    lastOrderAt: "2026-09-02",
  },
  {
    id: "cus-002",
    firstName: "Mamadou",
    lastName: "Fall",
    email: "m.fall@example.com",
    phone: "+221 76 233 71 09",
    city: "Thiès",
    status: "ACTIVE",
    loyaltyTierCode: "SILVER",
    loyaltyPoints: 780,
    ordersCount: 5,
    totalSpentXof: 780000,
    createdAt: "2025-11-02",
    lastOrderAt: "2026-08-21",
  },
  {
    id: "cus-003",
    firstName: "Fatou",
    lastName: "Ndiaye",
    email: "fatou.ndiaye@example.com",
    phone: "+221 78 904 55 12",
    city: "Dakar",
    status: "ACTIVE",
    loyaltyTierCode: "PLATINUM",
    loyaltyPoints: 5320,
    ordersCount: 27,
    totalSpentXof: 5320000,
    createdAt: "2024-07-19",
    lastOrderAt: "2026-09-08",
  },
  {
    id: "cus-004",
    firstName: "Cheikh",
    lastName: "Sow",
    email: "cheikh.sow@example.com",
    phone: "+221 70 118 62 44",
    city: "Saint-Louis",
    status: "INACTIVE",
    loyaltyTierCode: "BLEU",
    loyaltyPoints: 120,
    ordersCount: 1,
    totalSpentXof: 129000,
    createdAt: "2026-01-25",
    lastOrderAt: "2026-02-03",
  },
  {
    id: "cus-005",
    firstName: "Aminata",
    lastName: "Bâ",
    email: "aminata.ba@example.com",
    phone: "+221 77 640 22 90",
    city: "Mbour",
    status: "ACTIVE",
    loyaltyTierCode: "SILVER",
    loyaltyPoints: 640,
    ordersCount: 4,
    totalSpentXof: 512000,
    createdAt: "2026-04-11",
    lastOrderAt: "2026-08-30",
  },
  {
    id: "cus-006",
    firstName: "Ibrahima",
    lastName: "Sarr",
    email: "i.sarr@example.com",
    phone: "+221 76 771 30 05",
    city: "Dakar",
    status: "ACTIVE",
    loyaltyTierCode: "BLEU",
    loyaltyPoints: 210,
    ordersCount: 2,
    totalSpentXof: 214000,
    createdAt: "2026-06-30",
    lastOrderAt: "2026-07-14",
  },
];

export interface GiftCardUsageFixture {
  id: string;
  date: string;
  amountXof: number;
  channel: string;
  balanceAfterXof: number;
  /** Moyen de validation : QR dynamique, code saisi au clavier, application. */
  method?: "qr" | "code" | "app";
  terminal?: string;
  /** Utilisation contestée par un litige. */
  disputeId?: string;
}

export interface AdminGiftCardFixture {
  id: string;
  code: string;
  amountXof: number;
  remainingBalanceXof: number;
  beneficiaryName: string;
  format: "DIGITAL" | "PHYSICAL";
  deliveryChannel: string;
  /**
   * SUSPENDED : suspendue à la demande du client (réversible après contrôle
   * d'identité). FROZEN : gelée (doute, sécurité ou litige). CANCELLED :
   * bloquée définitivement (perte, vol, fraude) — cahier §5.10.
   */
  status: "PENDING" | "ACTIVE" | "USED" | "EXPIRED" | "CANCELLED" | "SUSPENDED" | "FROZEN";
  createdAt: string;
  validUntil: string;
  /* Identités connues sur la carte (contrôle du porteur, cahier §5.10.2). */
  buyerCustomerId?: string;
  buyerName?: string;
  buyerPhone?: string;
  beneficiaryCustomerId?: string;
  beneficiaryPhone?: string;
  message?: string;
  usages?: GiftCardUsageFixture[];
  /** Contrôles d'identité échoués consécutifs ; gel au-delà du seuil configuré. */
  failedChecks?: number;
  /** Statut à rétablir à la réactivation d'une carte suspendue. */
  suspendedFrom?: "ACTIVE" | "PENDING";
  suspension?: { motif: string; by: string; at: string };
  /** Gel (statut FROZEN) : doute, sécurité (échecs de contrôle) ou litige en cours. */
  freeze?: {
    kind: "DOUTE" | "SECURITE" | "LITIGE";
    disputeId?: string;
    motif: string;
    by: string;
    at: string;
  };
  /** Blocage définitif (statut CANCELLED) : perte, vol ou fraude. */
  block?: { type: "perte" | "vol" | "fraude"; motif: string; by: string; at: string };
  activatedOn?: string;
  /** Remplacement d'une carte perdue ou volée : le solde passe sur une nouvelle carte. */
  replaces?: string;
  replacedBy?: string;
  transfer?: { toId: string; amountXof: number; at: string };
  /** Point de vente : LO, EL (Élite), PR (Prestige), PM (Prime), WEB. */
  pv?: string;
}

export const adminGiftCardsFixture: AdminGiftCardFixture[] = [
  {
    id: "gc-001",
    code: "LO-GC-4821",
    amountXof: 100000,
    remainingBalanceXof: 100000,
    beneficiaryName: "Sokhna Mbaye",
    format: "DIGITAL",
    deliveryChannel: "EMAIL",
    status: "PENDING",
    createdAt: "2026-09-09",
    validUntil: "2027-09-09",
    buyerName: "Mamadou Fall",
    buyerPhone: "+221 76 233 71 09",
    beneficiaryPhone: "+221 77 802 15 44",
    pv: "LO",
    usages: [],
  },
  {
    id: "gc-002",
    code: "LO-GC-7734",
    amountXof: 50000,
    remainingBalanceXof: 12500,
    beneficiaryName: "Ousmane Diallo",
    format: "DIGITAL",
    deliveryChannel: "WHATSAPP",
    status: "FROZEN",
    createdAt: "2026-07-21",
    validUntil: "2027-07-21",
    activatedOn: "2026-07-21",
    buyerName: "Fatou Ndiaye",
    buyerPhone: "+221 78 904 55 12",
    beneficiaryPhone: "+221 70 655 21 08",
    pv: "EL",
    freeze: {
      kind: "LITIGE",
      disputeId: "LIT-2026-0001",
      motif: "Litige ouvert : le bénéficiaire conteste une utilisation",
      by: "U3",
      at: "2026-09-18T15:40",
    },
    usages: [
      {
        id: "us-101",
        date: "2026-07-21T17:05",
        amountXof: 25000,
        channel: "Boutique LO Multimédia Élite",
        balanceAfterXof: 25000,
        method: "code",
        terminal: "CAISSE-EL-02",
        disputeId: "LIT-2026-0001",
      },
      {
        id: "us-102",
        date: "2026-08-02T11:20",
        amountXof: 12500,
        channel: "Site web",
        balanceAfterXof: 12500,
        method: "app",
        terminal: "WEB",
      },
    ],
  },
  {
    id: "gc-003",
    code: "LO-GC-1290",
    amountXof: 250000,
    remainingBalanceXof: 0,
    beneficiaryName: "Direction Sonatel",
    format: "PHYSICAL",
    deliveryChannel: "SHOWROOM",
    status: "USED",
    createdAt: "2026-05-02",
    validUntil: "2027-05-02",
    activatedOn: "2026-05-02",
    buyerName: "Cheikh Sow",
    buyerPhone: "+221 70 118 62 44",
    pv: "PR",
    usages: [
      {
        id: "us-201",
        date: "2026-05-20T10:12",
        amountXof: 250000,
        channel: "Boutique LO Multimédia Prestige",
        balanceAfterXof: 0,
        method: "qr",
        terminal: "CAISSE-PR-01",
      },
    ],
  },
  {
    id: "gc-004",
    code: "LO-GC-9911",
    amountXof: 30000,
    remainingBalanceXof: 30000,
    beneficiaryName: "Marième Gueye",
    format: "DIGITAL",
    deliveryChannel: "SMS",
    status: "EXPIRED",
    createdAt: "2025-08-14",
    validUntil: "2026-08-14",
    activatedOn: "2025-08-14",
    buyerName: "Aminata Bâ",
    buyerPhone: "+221 77 640 22 90",
    pv: "WEB",
    usages: [],
  },
  /* Cartes du compte de démonstration (Awa Diop) : une achetée, une reçue. */
  {
    id: "gc-005",
    code: "LO-GC-5208",
    amountXof: 50000,
    remainingBalanceXof: 50000,
    beneficiaryName: "Mariama Diop",
    format: "DIGITAL",
    deliveryChannel: "WHATSAPP",
    status: "ACTIVE",
    createdAt: "2026-08-30",
    validUntil: "2027-08-30",
    activatedOn: "2026-08-30",
    buyerCustomerId: "c1f0a6d2-3c2b-4b9f-9c11-2f6a1d0e7a01",
    buyerName: "Awa Diop",
    buyerPhone: "+221 77 123 45 67",
    beneficiaryPhone: "+221 76 440 18 92",
    message: "Joyeux anniversaire petite sœur ! Choisis-toi un beau téléphone.",
    pv: "WEB",
    usages: [],
  },
  {
    id: "gc-006",
    code: "LO-GC-3316",
    amountXof: 100000,
    remainingBalanceXof: 37500,
    beneficiaryName: "Awa Diop",
    format: "PHYSICAL",
    deliveryChannel: "SHOWROOM",
    status: "ACTIVE",
    createdAt: "2026-06-12",
    validUntil: "2027-06-12",
    activatedOn: "2026-06-12",
    buyerName: "Ibrahima Sarr",
    buyerPhone: "+221 78 902 33 71",
    beneficiaryCustomerId: "c1f0a6d2-3c2b-4b9f-9c11-2f6a1d0e7a01",
    beneficiaryPhone: "+221 77 123 45 67",
    message: "Bonne retraite de ta vieille imprimante :)",
    pv: "EL",
    usages: [
      {
        id: "us-001",
        date: "2026-07-03T16:30",
        amountXof: 42500,
        channel: "Boutique LO Multimédia Élite",
        balanceAfterXof: 57500,
        method: "qr",
        terminal: "CAISSE-EL-01",
      },
      {
        id: "us-002",
        date: "2026-08-19T20:05",
        amountXof: 20000,
        channel: "Site web",
        balanceAfterXof: 37500,
        method: "app",
        terminal: "WEB",
      },
    ],
  },
  /* Cas du back-office : suspension à la demande du client, carte volée à réémettre. */
  {
    id: "gc-007",
    code: "LO-GC-6045",
    amountXof: 25000,
    remainingBalanceXof: 25000,
    beneficiaryName: "Khady Mbengue",
    format: "PHYSICAL",
    deliveryChannel: "SHOWROOM",
    status: "SUSPENDED",
    suspendedFrom: "ACTIVE",
    suspension: {
      motif: "La cliente ne retrouve plus sa carte, elle préfère la suspendre",
      by: "U3",
      at: "2026-09-19T09:15",
    },
    createdAt: "2026-08-05",
    validUntil: "2027-08-05",
    activatedOn: "2026-08-05",
    buyerName: "Khady Mbengue",
    buyerPhone: "+221 77 350 61 27",
    pv: "PM",
    usages: [],
  },
  {
    id: "gc-008",
    code: "LO-GC-2587",
    amountXof: 500000,
    remainingBalanceXof: 320000,
    beneficiaryName: "Moussa Diallo",
    format: "PHYSICAL",
    deliveryChannel: "HOME",
    status: "CANCELLED",
    block: {
      type: "vol",
      motif: "Sac volé au marché Sandaga, plainte déposée",
      by: "U2",
      at: "2026-09-16T12:00",
    },
    createdAt: "2026-04-10",
    validUntil: "2027-04-10",
    activatedOn: "2026-04-12",
    buyerName: "Moussa Diallo",
    buyerPhone: "+221 77 918 44 03",
    pv: "LO",
    usages: [
      {
        id: "us-301",
        date: "2026-06-01T12:48",
        amountXof: 180000,
        channel: "Boutique LO Multimédia",
        balanceAfterXof: 320000,
        method: "qr",
        terminal: "CAISSE-LO-03",
      },
    ],
  },
];

export interface AdminBannerFixture {
  id: string;
  title: string;
  imageUrl: string;
  linkUrl: string;
  position: "HOME_HERO" | "HOME_STRIP" | "CATEGORY";
  active: boolean;
  startsAt: string;
  endsAt: string;
}

export const adminBannersFixture: AdminBannerFixture[] = [
  {
    id: "ban-001",
    title: "Rentrée informatique — jusqu'à −30 %",
    imageUrl: "https://images.unsplash.com/photo-1517336714731-489689fd1ca8?w=1200",
    linkUrl: "/boutique",
    position: "HOME_HERO",
    active: true,
    startsAt: "2026-09-01",
    endsAt: "2026-09-30",
  },
  {
    id: "ban-002",
    title: "Kit Starlink : installation incluse à Dakar",
    imageUrl: "https://images.unsplash.com/photo-1451187580459-43490279c0fa?w=1200",
    linkUrl: "/boutique",
    position: "HOME_STRIP",
    active: true,
    startsAt: "2026-08-15",
    endsAt: "2026-10-15",
  },
  {
    id: "ban-003",
    title: "Cartes cadeaux LO — l'idée qui plaît toujours",
    imageUrl: "https://images.unsplash.com/photo-1513885535751-8b9238bd345a?w=1200",
    linkUrl: "/carte-cadeau",
    position: "CATEGORY",
    active: false,
    startsAt: "2026-11-20",
    endsAt: "2026-12-31",
  },
];

export interface AdminResellerApplicationFixture {
  id: string;
  companyName: string;
  city: string;
  contactName: string;
  phone: string;
  email: string;
  targetCategory: string;
  estimatedMonthlyVolumeXof: number;
  status: "PENDING" | "APPROVED" | "REJECTED";
  createdAt: string;
}

export const adminResellerApplicationsFixture: AdminResellerApplicationFixture[] = [
  {
    id: "res-001",
    companyName: "Techno Plus SARL",
    city: "Dakar",
    contactName: "Modou Kane",
    phone: "+221 77 220 44 18",
    email: "contact@technoplus.sn",
    targetCategory: "Informatique",
    estimatedMonthlyVolumeXof: 3500000,
    status: "PENDING",
    createdAt: "2026-09-07",
  },
  {
    id: "res-002",
    companyName: "Sahel Mobile",
    city: "Touba",
    contactName: "Aliou Ndour",
    phone: "+221 76 501 88 32",
    email: "aliou@sahelmobile.sn",
    targetCategory: "Smartphones",
    estimatedMonthlyVolumeXof: 1200000,
    status: "APPROVED",
    createdAt: "2026-08-19",
  },
  {
    id: "res-003",
    companyName: "Baobab Bureautique",
    city: "Ziguinchor",
    contactName: "Nafissatou Coly",
    phone: "+221 78 330 12 74",
    email: "nafi@baobab-bureau.sn",
    targetCategory: "Papeterie",
    estimatedMonthlyVolumeXof: 450000,
    status: "REJECTED",
    createdAt: "2026-07-30",
  },
];
