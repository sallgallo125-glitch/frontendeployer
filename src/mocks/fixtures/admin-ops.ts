/**
 * Données de démonstration des rubriques d'exploitation de l'administration :
 * commandes, stock, SAV, livraisons, avis, publicité, notifications, chatbot,
 * performance, statistiques, utilisateurs et paramètres.
 *
 * Reprises du prototype `docs/design/LO_prototype_v5.html` (onglets de l'espace admin).
 */

/* ---------- Commandes ---------- */

export const ADMIN_ORDER_STATUSES = [
  "PENDING_PAYMENT",
  "PAID",
  "PREPARING",
  "SHIPPED",
  "DELIVERED",
  "RETURN_REQUESTED",
  "CANCELLED",
] as const;

export interface AdminOrderFixture {
  id: string;
  reference: string;
  createdAt: string;
  customerName: string;
  itemsCount: number;
  totalXof: number;
  deliveryLabel: string;
  paymentMethod: string;
  status: (typeof ADMIN_ORDER_STATUSES)[number];
}

export const adminOrdersFixture: AdminOrderFixture[] = [
  {
    id: "LM-2614",
    reference: "LM-2614",
    createdAt: "2026-09-05",
    customerName: "Aminata Diop",
    itemsCount: 3,
    totalXof: 1220000,
    deliveryLabel: "Almadies · express",
    paymentMethod: "Wave",
    status: "PAID",
  },
  {
    id: "LM-2613",
    reference: "LM-2613",
    createdAt: "2026-09-05",
    customerName: "Ousmane Fall",
    itemsCount: 1,
    totalXof: 425000,
    deliveryLabel: "Saly · standard",
    paymentMethod: "Orange Money",
    status: "DELIVERED",
  },
  {
    id: "LM-2612",
    reference: "LM-2612",
    createdAt: "2026-09-04",
    customerName: "Cabinet Sarr & Fils",
    itemsCount: 14,
    totalXof: 3480000,
    deliveryLabel: "Plateau · livraison",
    paymentMethod: "Bon de commande",
    status: "PREPARING",
  },
  {
    id: "LM-2611",
    reference: "LM-2611",
    createdAt: "2026-09-04",
    customerName: "Mariama Sow",
    itemsCount: 2,
    totalXof: 186500,
    deliveryLabel: "Thiès · standard",
    paymentMethod: "Free Money",
    status: "SHIPPED",
  },
  {
    id: "LM-2610",
    reference: "LM-2610",
    createdAt: "2026-09-03",
    customerName: "Lycée de Thiès",
    itemsCount: 26,
    totalXof: 2150000,
    deliveryLabel: "Thiès · transporteur",
    paymentMethod: "Virement",
    status: "PENDING_PAYMENT",
  },
  {
    id: "LM-2609",
    reference: "LM-2609",
    createdAt: "2026-09-03",
    customerName: "ONG Espoir Sahel",
    itemsCount: 9,
    totalXof: 1675000,
    deliveryLabel: "Saint-Louis",
    paymentMethod: "Virement",
    status: "DELIVERED",
  },
  {
    id: "LM-2608",
    reference: "LM-2608",
    createdAt: "2026-09-02",
    customerName: "Ibrahima Ndiaye",
    itemsCount: 1,
    totalXof: 64000,
    deliveryLabel: "Retrait Médina",
    paymentMethod: "Espèces",
    status: "DELIVERED",
  },
  {
    id: "LM-2607",
    reference: "LM-2607",
    createdAt: "2026-09-02",
    customerName: "Fatou Ba",
    itemsCount: 4,
    totalXof: 238900,
    deliveryLabel: "Guédiawaye",
    paymentMethod: "Wave",
    status: "RETURN_REQUESTED",
  },
  {
    id: "LM-2606",
    reference: "LM-2606",
    createdAt: "2026-09-01",
    customerName: "Boutique Sandaga Tech",
    itemsCount: 18,
    totalXof: 4120000,
    deliveryLabel: "Retrait Sandaga",
    paymentMethod: "Bon de commande",
    status: "PAID",
  },
  {
    id: "LM-2605",
    reference: "LM-2605",
    createdAt: "2026-09-01",
    customerName: "Cheikh Mbaye",
    itemsCount: 2,
    totalXof: 92000,
    deliveryLabel: "Pikine",
    paymentMethod: "Orange Money",
    status: "CANCELLED",
  },
];

/* ---------- Produits et stock ---------- */

export interface AdminInventoryFixture {
  id: string;
  reference: string;
  name: string;
  category: string;
  priceXof: number;
  stock: number;
  threshold: number;
  location: string;
}

export const adminInventoryFixture: AdminInventoryFixture[] = [
  {
    id: "inv-hp450",
    reference: "INF-HP450",
    name: "HP ProBook 450 G10",
    category: "Informatique",
    priceXof: 795000,
    stock: 23,
    threshold: 6,
    location: "Entrepôt central",
  },
  {
    id: "inv-pav15",
    reference: "INF-PAV15",
    name: "HP Pavilion 15-eg2000",
    category: "Informatique",
    priceXof: 490000,
    stock: 14,
    threshold: 5,
    location: "Showroom Médina",
  },
  {
    id: "inv-mba-m2",
    reference: "INF-MBAM2",
    name: 'Apple MacBook Air 13" M2',
    category: "Informatique",
    priceXof: 790000,
    stock: 7,
    threshold: 4,
    location: "Showroom Sandaga",
  },
  {
    id: "inv-star1",
    reference: "RES-STAR1",
    name: "Kit Starlink Standard",
    category: "Réseau et connectivité",
    priceXof: 425000,
    stock: 6,
    threshold: 8,
    location: "Entrepôt central",
  },
  {
    id: "inv-a480",
    reference: "PAP-A480",
    name: "Ramette A4 80 g Navigator",
    category: "Papeterie et fournitures",
    priceXof: 3900,
    stock: 4,
    threshold: 40,
    location: "Entrepôt central",
  },
  {
    id: "inv-ps5s",
    reference: "JEU-PS5S",
    name: "PlayStation 5 Slim 1 To",
    category: "Jeux vidéo et consoles",
    priceXof: 445000,
    stock: 18,
    threshold: 5,
    location: "Showroom Sandaga",
  },
  {
    id: "inv-kasp3",
    reference: "SEC-KASP3",
    name: "Kaspersky Premium 3 postes",
    category: "Sécurité",
    priceXof: 32500,
    stock: 120,
    threshold: 10,
    location: "Licence numérique",
  },
  {
    id: "inv-tv55",
    reference: "ELE-TV55",
    name: 'Samsung Crystal UHD 55"',
    category: "Électroménager",
    priceXof: 385000,
    stock: 9,
    threshold: 4,
    location: "Entrepôt central",
  },
  {
    id: "inv-a55",
    reference: "SMA-A55",
    name: "Samsung Galaxy A55 128 Go",
    category: "Smartphones",
    priceXof: 245000,
    stock: 31,
    threshold: 8,
    location: "Showroom Médina",
  },
  {
    id: "inv-toner",
    reference: "INF-T106A",
    name: "Toner HP 106A noir",
    category: "Informatique",
    priceXof: 25000,
    stock: 11,
    threshold: 15,
    location: "Entrepôt central",
  },
  {
    id: "inv-dualsense",
    reference: "JEU-DS5B",
    name: "Manette DualSense blanche",
    category: "Jeux vidéo et consoles",
    priceXof: 42000,
    stock: 0,
    threshold: 6,
    location: "Showroom Sandaga",
  },
  {
    id: "inv-cam3",
    reference: "SEC-CP3",
    name: "Caméra IP Tenda CP3",
    category: "Sécurité",
    priceXof: 32000,
    stock: 52,
    threshold: 10,
    location: "Entrepôt central",
  },
];

/* ---------- Tickets SAV ---------- */

export const ADMIN_SAV_STATUSES = [
  "DIAGNOSTIC",
  "WAITING_PART",
  "QUOTE_SENT",
  "REPAIRING",
  "READY",
  "CLOSED",
] as const;

export interface AdminSavTicketFixture {
  id: string;
  reference: string;
  customerName: string;
  device: string;
  issue: string;
  underWarranty: boolean;
  technician: string;
  openedAt: string;
  status: (typeof ADMIN_SAV_STATUSES)[number];
}

export const adminSavTicketsFixture: AdminSavTicketFixture[] = [
  {
    id: "sav-0431",
    reference: "SAV-0431",
    customerName: "Fatou Ba",
    device: "HP ProBook 440",
    issue: "Écran noir au démarrage",
    underWarranty: true,
    technician: "Ibrahima",
    openedAt: "2026-09-05",
    status: "DIAGNOSTIC",
  },
  {
    id: "sav-0430",
    reference: "SAV-0430",
    customerName: "Cheikh Diop",
    device: "Lenovo ThinkPad T14",
    issue: "Clavier hors service",
    underWarranty: true,
    technician: "Mour",
    openedAt: "2026-09-04",
    status: "WAITING_PART",
  },
  {
    id: "sav-0429",
    reference: "SAV-0429",
    customerName: "Ndeye Aw",
    device: "Imprimante HP LaserJet",
    issue: "Bourrage papier récurrent",
    underWarranty: false,
    technician: "Ibrahima",
    openedAt: "2026-09-03",
    status: "QUOTE_SENT",
  },
  {
    id: "sav-0428",
    reference: "SAV-0428",
    customerName: "ONG Espoir Sahel",
    device: "Kit Starlink",
    issue: "Perte de signal intermittente",
    underWarranty: true,
    technician: "Mour",
    openedAt: "2026-09-02",
    status: "REPAIRING",
  },
  {
    id: "sav-0427",
    reference: "SAV-0427",
    customerName: "Aminata Diop",
    device: "ASUS Vivobook 15",
    issue: "Batterie qui ne tient plus",
    underWarranty: true,
    technician: "Sokhna",
    openedAt: "2026-09-01",
    status: "READY",
  },
  {
    id: "sav-0426",
    reference: "SAV-0426",
    customerName: "Boutique Sandaga Tech",
    device: "Onduleur APC 1500 VA",
    issue: "Batteries à remplacer",
    underWarranty: false,
    technician: "Sokhna",
    openedAt: "2026-08-29",
    status: "CLOSED",
  },
];

/* ---------- Avis clients ---------- */

export const ADMIN_REVIEW_STATUSES = ["PENDING", "PUBLISHED", "HIDDEN"] as const;

export interface AdminReviewFixture {
  id: string;
  author: string;
  productName: string;
  rating: number;
  excerpt: string;
  createdAt: string;
  status: (typeof ADMIN_REVIEW_STATUSES)[number];
}

export const adminReviewsFixture: AdminReviewFixture[] = [
  {
    id: "rev-1",
    author: "Ibrahima N.",
    productName: "Lenovo ThinkPad E14",
    rating: 5,
    excerpt: "Machine solide, livrée le lendemain à Sacré-Cœur.",
    createdAt: "2026-09-05",
    status: "PENDING",
  },
  {
    id: "rev-2",
    author: "Fatou B.",
    productName: "Caméra IP Tenda CP3",
    rating: 4,
    excerpt: "Bonne image de jour, correcte de nuit.",
    createdAt: "2026-09-04",
    status: "PENDING",
  },
  {
    id: "rev-3",
    author: "Cheikh D.",
    productName: "Kit Starlink Standard",
    rating: 5,
    excerpt: "Installé en deux heures avec test de débit devant moi.",
    createdAt: "2026-09-04",
    status: "PENDING",
  },
  {
    id: "rev-4",
    author: "Ndeye A.",
    productName: "Imprimante HP LaserJet",
    rating: 3,
    excerpt: "Bourrages fréquents avec du papier fin.",
    createdAt: "2026-09-03",
    status: "PENDING",
  },
  {
    id: "rev-5",
    author: "Aminata D.",
    productName: 'Apple MacBook Air 13" M2',
    rating: 5,
    excerpt: "Configuration faite en showroom, rien à redire.",
    createdAt: "2026-09-02",
    status: "PUBLISHED",
  },
  {
    id: "rev-6",
    author: "Moussa B.",
    productName: "Samsung Galaxy A55",
    rating: 2,
    excerpt: "Livraison en retard de deux jours en région.",
    createdAt: "2026-08-30",
    status: "HIDDEN",
  },
];

/* ---------- Publicité et pop-ups ---------- */

export interface AdminAdFixture {
  id: string;
  name: string;
  placement: string;
  format: string;
  period: string;
  impressions: number;
  clicks: number;
  status: "RUNNING" | "SCHEDULED" | "ARCHIVED";
}

export const adminAdsFixture: AdminAdFixture[] = [
  {
    id: "ad-1",
    name: "Starlink — installation offerte",
    placement: "Rail gauche · slide 1",
    format: "300 × 600",
    period: "01/09 – 30/09",
    impressions: 28400,
    clicks: 1240,
    status: "RUNNING",
  },
  {
    id: "ad-2",
    name: "HP ProBook 450 — −25 %",
    placement: "Rail gauche · slide 2",
    format: "300 × 600",
    period: "05/09 – 05/10",
    impressions: 26100,
    clicks: 982,
    status: "RUNNING",
  },
  {
    id: "ad-3",
    name: "Rentrée — papeterie scolaire",
    placement: "Rail droit · slide 1",
    format: "300 × 600",
    period: "15/08 – 30/09",
    impressions: 31700,
    clicks: 1517,
    status: "RUNNING",
  },
  {
    id: "ad-4",
    name: "Programme Lo+ — fidélité",
    placement: "Rail droit · slide 2",
    format: "300 × 600",
    period: "permanent",
    impressions: 22800,
    clicks: 734,
    status: "RUNNING",
  },
  {
    id: "ad-5",
    name: "Kaspersky — licences officielles",
    placement: "Bannière partenaire (accueil)",
    format: "970 × 250",
    period: "01/09 – 31/12",
    impressions: 19400,
    clicks: 611,
    status: "RUNNING",
  },
  {
    id: "ad-6",
    name: "Noël 2026 — idées cadeaux",
    placement: "Carrousel d'accueil · slide 3",
    format: "1600 × 640",
    period: "01/12 – 05/01",
    impressions: 0,
    clicks: 0,
    status: "SCHEDULED",
  },
  {
    id: "ad-7",
    name: "Black Friday — −40 %",
    placement: "Bandeau haut de site",
    format: "1600 × 90",
    period: "24/11 – 01/12",
    impressions: 0,
    clicks: 0,
    status: "SCHEDULED",
  },
  {
    id: "ad-8",
    name: "Ramadan — électroménager",
    placement: "Bannière catégorie",
    format: "970 × 250",
    period: "terminée",
    impressions: 16900,
    clicks: 458,
    status: "ARCHIVED",
  },
];

export interface AdminPopupFixture {
  id: string;
  name: string;
  event: string;
  trigger: string;
  pages: string;
  period: string;
  views: number;
  conversionRate: number;
  status: "RUNNING" | "SCHEDULED" | "ARCHIVED";
}

export const adminPopupsFixture: AdminPopupFixture[] = [
  {
    id: "pop-1",
    name: "Rentrée scolaire — −20 % papeterie",
    event: "Rentrée 2026",
    trigger: "3 s après l'arrivée",
    pages: "Accueil, Papeterie",
    period: "15/08 – 30/09",
    views: 12400,
    conversionRate: 6.1,
    status: "RUNNING",
  },
  {
    id: "pop-2",
    name: "Inscription Lo+ — 500 points offerts",
    event: "Fidélité",
    trigger: "Intention de sortie",
    pages: "Tout le site",
    period: "permanent",
    views: 28700,
    conversionRate: 4.3,
    status: "RUNNING",
  },
  {
    id: "pop-3",
    name: "Black Friday — compte à rebours",
    event: "Black Friday",
    trigger: "À l'arrivée",
    pages: "Accueil, Offres",
    period: "24/11 – 01/12",
    views: 0,
    conversionRate: 0,
    status: "SCHEDULED",
  },
  {
    id: "pop-4",
    name: "Noël — cartes cadeaux",
    event: "Fêtes de fin d'année",
    trigger: "50 % de défilement",
    pages: "Accueil, Carte cadeau",
    period: "01/12 – 31/12",
    views: 0,
    conversionRate: 0,
    status: "SCHEDULED",
  },
  {
    id: "pop-5",
    name: "Portes ouvertes showroom Médina",
    event: "Événement showroom",
    trigger: "À l'arrivée",
    pages: "Accueil, À propos",
    period: "terminé",
    views: 9100,
    conversionRate: 7.8,
    status: "ARCHIVED",
  },
];

/* ---------- Notifications clients ---------- */

export const ADMIN_NOTIFICATION_CHANNELS = ["WHATSAPP", "SMS", "EMAIL", "PUSH"] as const;

export interface AdminNotificationFixture {
  id: string;
  name: string;
  channel: (typeof ADMIN_NOTIFICATION_CHANNELS)[number];
  segment: string;
  scheduledAt: string;
  recipients: number;
  readRate: number | null;
  clickRate: number | null;
  status: "SENT" | "SCHEDULED" | "AUTOMATIC" | "DRAFT";
}

export const adminNotificationsFixture: AdminNotificationFixture[] = [
  {
    id: "cmp-1",
    name: "Rentrée scolaire 2026",
    channel: "EMAIL",
    segment: "Tous les clients",
    scheduledAt: "2026-08-15",
    recipients: 2840,
    readRate: 41,
    clickRate: 9.2,
    status: "SENT",
  },
  {
    id: "cmp-2",
    name: "Ventes privées Lo+",
    channel: "WHATSAPP",
    segment: "Membres Lo+ Or et Platine",
    scheduledAt: "2026-09-02",
    recipients: 642,
    readRate: 89,
    clickRate: 21.4,
    status: "SENT",
  },
  {
    id: "cmp-3",
    name: "Relance paniers abandonnés",
    channel: "EMAIL",
    segment: "Panier abandonné < 7 j",
    scheduledAt: "—",
    recipients: 318,
    readRate: 52,
    clickRate: 17.9,
    status: "AUTOMATIC",
  },
  {
    id: "cmp-4",
    name: "Rappel garantie à échéance",
    channel: "SMS",
    segment: "Achats de 11 mois",
    scheduledAt: "—",
    recipients: 96,
    readRate: 78,
    clickRate: 12.1,
    status: "AUTOMATIC",
  },
  {
    id: "cmp-5",
    name: "Black Friday — avant-première",
    channel: "WHATSAPP",
    segment: "Clients actifs 12 mois",
    scheduledAt: "2026-11-22",
    recipients: 1940,
    readRate: null,
    clickRate: null,
    status: "SCHEDULED",
  },
  {
    id: "cmp-6",
    name: "Nouveautés gaming",
    channel: "PUSH",
    segment: "Segment jeux vidéo",
    scheduledAt: "—",
    recipients: 0,
    readRate: null,
    clickRate: null,
    status: "DRAFT",
  },
];

export const adminSegmentsFixture = [
  "Tous les clients (2 840)",
  "Membres Lo+ (642)",
  "Clients actifs 12 mois (1 940)",
  "Revendeurs (48)",
  "Panier abandonné (318)",
  "Clients de Dakar",
  "Clients des régions",
  "Clients inactifs 6 mois",
];

/* ---------- Chatbot IA ---------- */

export interface AdminChatbotScenarioFixture {
  id: string;
  intent: string;
  triggers: string;
  action: string;
  enabled: boolean;
}

export const adminChatbotScenariosFixture: AdminChatbotScenarioFixture[] = [
  {
    id: "sc-1",
    intent: "Suivi de commande",
    triggers: "« où est ma commande », « colis », numéro LM-…",
    action: "Affiche le suivi en direct",
    enabled: true,
  },
  {
    id: "sc-2",
    intent: "Frais de livraison",
    triggers: "« prix livraison », « combien pour Thiès »",
    action: "Ouvre le calculateur",
    enabled: true,
  },
  {
    id: "sc-3",
    intent: "Disponibilité produit",
    triggers: "nom de produit + « en stock »",
    action: "Interroge le stock en temps réel",
    enabled: true,
  },
  {
    id: "sc-4",
    intent: "Demande de devis",
    triggers: "« devis », « appel d'offres », « bon de commande »",
    action: "Crée une fiche commerciale",
    enabled: true,
  },
  {
    id: "sc-5",
    intent: "Panne et SAV",
    triggers: "« ne s'allume plus », « réparation », « garantie »",
    action: "Ouvre un pré-ticket SAV",
    enabled: true,
  },
  {
    id: "sc-6",
    intent: "Devenir revendeur",
    triggers: "« revendeur », « grossiste », « remise pro »",
    action: "Envoie le formulaire partenaire",
    enabled: false,
  },
];

export const adminChatbotKpisFixture = {
  conversationsOffHours: 342,
  qualifiedLeads: 89,
  autoResolutionRate: 71,
  averageResponseSeconds: 1.8,
};

/* ---------- Performance ---------- */

export interface AdminMonthlyPerformanceFixture {
  month: string;
  revenueXof: number;
  orders: number;
  averageBasketXof: number;
  marginRate: number;
  targetXof: number;
}

export const adminMonthlyPerformanceFixture: AdminMonthlyPerformanceFixture[] = [
  {
    month: "Oct. 2025",
    revenueXof: 9200000,
    orders: 84,
    averageBasketXof: 109500,
    marginRate: 20.1,
    targetXof: 10000000,
  },
  {
    month: "Nov. 2025",
    revenueXof: 10400000,
    orders: 96,
    averageBasketXof: 108300,
    marginRate: 20.6,
    targetXof: 10500000,
  },
  {
    month: "Déc. 2025",
    revenueXof: 15600000,
    orders: 142,
    averageBasketXof: 109800,
    marginRate: 22.4,
    targetXof: 14000000,
  },
  {
    month: "Janv. 2026",
    revenueXof: 8200000,
    orders: 71,
    averageBasketXof: 115400,
    marginRate: 19.8,
    targetXof: 9000000,
  },
  {
    month: "Févr. 2026",
    revenueXof: 9600000,
    orders: 82,
    averageBasketXof: 117000,
    marginRate: 20.4,
    targetXof: 9500000,
  },
  {
    month: "Mars 2026",
    revenueXof: 11000000,
    orders: 94,
    averageBasketXof: 117000,
    marginRate: 21,
    targetXof: 10500000,
  },
  {
    month: "Avr. 2026",
    revenueXof: 12200000,
    orders: 101,
    averageBasketXof: 120800,
    marginRate: 21.3,
    targetXof: 11500000,
  },
  {
    month: "Mai 2026",
    revenueXof: 11600000,
    orders: 98,
    averageBasketXof: 118400,
    marginRate: 21.1,
    targetXof: 12000000,
  },
  {
    month: "Juin 2026",
    revenueXof: 13200000,
    orders: 108,
    averageBasketXof: 122200,
    marginRate: 21.7,
    targetXof: 12500000,
  },
  {
    month: "Juil. 2026",
    revenueXof: 14400000,
    orders: 116,
    averageBasketXof: 124100,
    marginRate: 21.9,
    targetXof: 13500000,
  },
  {
    month: "Août 2026",
    revenueXof: 17600000,
    orders: 145,
    averageBasketXof: 121400,
    marginRate: 22.8,
    targetXof: 16000000,
  },
  {
    month: "Sept. 2026",
    revenueXof: 18400000,
    orders: 147,
    averageBasketXof: 125200,
    marginRate: 23.1,
    targetXof: 17000000,
  },
];

export const adminChannelsFixture = [
  { channel: "Boutique en ligne", revenueXof: 7360000, share: 40, trend: "UP" as const },
  { channel: "Showroom Médina", revenueXof: 5152000, share: 28, trend: "UP" as const },
  { channel: "Showroom Sandaga", revenueXof: 3128000, share: 17, trend: "FLAT" as const },
  { channel: "Revendeurs et gros", revenueXof: 1840000, share: 10, trend: "UP" as const },
  { channel: "Marchés et appels d'offres", revenueXof: 920000, share: 5, trend: "DOWN" as const },
];

export const adminCategoryPerformanceFixture = [
  { category: "Informatique", revenueXof: 6400000, marginRate: 18.4, trend: "UP" as const },
  {
    category: "Smartphones et tablettes",
    revenueXof: 3200000,
    marginRate: 14.2,
    trend: "UP" as const,
  },
  {
    category: "Réseau et connectivité",
    revenueXof: 2900000,
    marginRate: 26.8,
    trend: "UP" as const,
  },
  {
    category: "Papeterie et fournitures",
    revenueXof: 2300000,
    marginRate: 29.5,
    trend: "UP" as const,
  },
  {
    category: "Jeux vidéo et consoles",
    revenueXof: 1600000,
    marginRate: 16,
    trend: "FLAT" as const,
  },
  {
    category: "Sécurité et vidéosurveillance",
    revenueXof: 1100000,
    marginRate: 27.3,
    trend: "UP" as const,
  },
  { category: "Électroménager", revenueXof: 900000, marginRate: 19.1, trend: "DOWN" as const },
];

/* ---------- Statistiques ---------- */

export const adminPaymentSplitFixture = [
  { method: "Wave", share: 38 },
  { method: "Orange Money", share: 24 },
  { method: "Espèces en showroom", share: 15 },
  { method: "Virement et bon de commande", share: 13 },
  { method: "Carte bancaire", share: 7 },
  { method: "Free Money", share: 3 },
];

export const adminTrafficSourcesFixture = [
  { source: "Recherche Google (organique)", share: 42, trend: "UP" as const },
  { source: "Direct et favoris", share: 21, trend: "FLAT" as const },
  { source: "Facebook et Instagram", share: 17, trend: "UP" as const },
  { source: "WhatsApp (liens partagés)", share: 11, trend: "UP" as const },
  { source: "YouTube", share: 6, trend: "UP" as const },
  { source: "Newsletter", share: 3, trend: "FLAT" as const },
];

export const adminTopProductsFixture = [
  { rank: 1, name: "Ramette A4 80 g Navigator", units: 412, revenueXof: 1606800, marginRate: 18 },
  { rank: 2, name: "Samsung Galaxy A55 128 Go", units: 34, revenueXof: 8330000, marginRate: 11 },
  { rank: 3, name: "HP ProBook 450 G10", units: 19, revenueXof: 15105000, marginRate: 14 },
  { rank: 4, name: "Kaspersky Premium 3 postes", units: 96, revenueXof: 3120000, marginRate: 32 },
  { rank: 5, name: "Kit Starlink Standard", units: 21, revenueXof: 8925000, marginRate: 16 },
  { rank: 6, name: "PlayStation 5 Slim 1 To", units: 14, revenueXof: 6230000, marginRate: 9 },
  { rank: 7, name: "Toner HP 106A noir", units: 78, revenueXof: 1950000, marginRate: 26 },
  { rank: 8, name: "Caméra IP Tenda CP3", units: 52, revenueXof: 1664000, marginRate: 29 },
];

/* ---------- Utilisateurs et accès ---------- */

export const ADMIN_USER_ROLES = [
  "ADMIN",
  "CATALOG",
  "SALES",
  "SUPPORT",
  "DELIVERY",
  "ACCOUNTING",
] as const;

export interface AdminUserFixture {
  id: string;
  name: string;
  email: string;
  phone: string;
  role: (typeof ADMIN_USER_ROLES)[number];
  site: string;
  lastLoginAt: string;
  twoFactor: boolean;
  status: "ACTIVE" | "SUSPENDED" | "INVITED";
}

export const adminUsersFixture: AdminUserFixture[] = [
  {
    id: "u-1",
    name: "Modou Lo",
    email: "modou@lomultimedia.com",
    phone: "+221 77 998 04 04",
    role: "ADMIN",
    site: "Direction",
    lastLoginAt: "2026-09-18",
    twoFactor: true,
    status: "ACTIVE",
  },
  {
    id: "u-2",
    name: "Prime Diallo",
    email: "prime@lomultimedia.com",
    phone: "+221 76 621 11 11",
    role: "ADMIN",
    site: "Direction",
    lastLoginAt: "2026-09-18",
    twoFactor: true,
    status: "ACTIVE",
  },
  {
    id: "u-3",
    name: "Fatou Diagne",
    email: "fatou@lomultimedia.com",
    phone: "+221 78 412 66 20",
    role: "CATALOG",
    site: "Showroom Médina",
    lastLoginAt: "2026-09-17",
    twoFactor: true,
    status: "ACTIVE",
  },
  {
    id: "u-4",
    name: "Ibrahima Ndour",
    email: "ibrahima@lomultimedia.com",
    phone: "+221 70 336 18 45",
    role: "SUPPORT",
    site: "Atelier Médina",
    lastLoginAt: "2026-09-17",
    twoFactor: true,
    status: "ACTIVE",
  },
  {
    id: "u-5",
    name: "Awa Sarr",
    email: "awa@lomultimedia.com",
    phone: "+221 77 205 77 12",
    role: "SALES",
    site: "Showroom Sandaga",
    lastLoginAt: "2026-09-16",
    twoFactor: false,
    status: "ACTIVE",
  },
  {
    id: "u-6",
    name: "Cheikh Mbaye",
    email: "cheikh@lomultimedia.com",
    phone: "+221 76 884 03 91",
    role: "DELIVERY",
    site: "Logistique Dakar",
    lastLoginAt: "2026-09-18",
    twoFactor: false,
    status: "ACTIVE",
  },
  {
    id: "u-7",
    name: "Ndeye Ba",
    email: "ndeye@lomultimedia.com",
    phone: "+221 78 990 44 07",
    role: "ACCOUNTING",
    site: "Siège",
    lastLoginAt: "2026-09-15",
    twoFactor: true,
    status: "ACTIVE",
  },
  {
    id: "u-8",
    name: "Alioune Sow",
    email: "alioune@lomultimedia.com",
    phone: "+221 70 112 58 33",
    role: "CATALOG",
    site: "Siège",
    lastLoginAt: "2026-08-29",
    twoFactor: false,
    status: "SUSPENDED",
  },
  {
    id: "u-9",
    name: "Sokhna Fall",
    email: "sokhna@lomultimedia.com",
    phone: "—",
    role: "SALES",
    site: "Showroom Médina",
    lastLoginAt: "—",
    twoFactor: false,
    status: "INVITED",
  },
];

export const ADMIN_PERMISSION_LEVELS = ["FULL", "READ", "NONE"] as const;

export interface AdminPermissionRowFixture {
  module: string;
  levels: Record<string, (typeof ADMIN_PERMISSION_LEVELS)[number]>;
}

export const adminPermissionsFixture: AdminPermissionRowFixture[] = [
  {
    module: "Performance et statistiques",
    levels: { ADMIN: "FULL", CATALOG: "READ", SALES: "READ", SUPPORT: "NONE", ACCOUNTING: "FULL" },
  },
  {
    module: "Produits, stock et marques",
    levels: { ADMIN: "FULL", CATALOG: "FULL", SALES: "READ", SUPPORT: "READ", ACCOUNTING: "NONE" },
  },
  {
    module: "Commandes et livraisons",
    levels: { ADMIN: "FULL", CATALOG: "READ", SALES: "FULL", SUPPORT: "READ", ACCOUNTING: "READ" },
  },
  {
    module: "Tickets SAV",
    levels: { ADMIN: "FULL", CATALOG: "NONE", SALES: "READ", SUPPORT: "FULL", ACCOUNTING: "NONE" },
  },
  {
    module: "Publicité et pop-ups",
    levels: { ADMIN: "FULL", CATALOG: "FULL", SALES: "READ", SUPPORT: "NONE", ACCOUNTING: "NONE" },
  },
  {
    module: "Notifications clients",
    levels: { ADMIN: "FULL", CATALOG: "READ", SALES: "FULL", SUPPORT: "NONE", ACCOUNTING: "NONE" },
  },
  {
    module: "Cartes cadeaux et Lo+",
    levels: { ADMIN: "FULL", CATALOG: "NONE", SALES: "FULL", SUPPORT: "NONE", ACCOUNTING: "READ" },
  },
  {
    module: "Utilisateurs et accès",
    levels: { ADMIN: "FULL", CATALOG: "NONE", SALES: "NONE", SUPPORT: "NONE", ACCOUNTING: "NONE" },
  },
];

export const adminSettingsFixture = {
  currency: "XOF",
  displayedCurrencies: "FCFA + EUR + USD",
  languages: "Français + Anglais + Arabe",
  vatRate: 18,
  freeShippingThresholdXof: 250000,
  withdrawalDays: 7,
};

export const adminIntegrationsFixture = [
  {
    name: "CRM LMIH",
    status: "CONNECTED" as const,
    detail: "Synchronisation toutes les 5 minutes",
  },
  { name: "Wave Business API", status: "CONNECTED" as const, detail: "Paiements instantanés" },
  { name: "Orange Money API", status: "CONNECTED" as const, detail: "Paiements instantanés" },
  { name: "WhatsApp Business", status: "CONNECTED" as const, detail: "Notifications de livraison" },
  { name: "Google Analytics 4", status: "CONNECTED" as const, detail: "Suivi d'audience" },
  {
    name: "Passerelle carte bancaire",
    status: "TEST" as const,
    detail: "Mise en production prévue",
  },
];

/* ---------- Journal d'activité (tableau de bord) ---------- */

export const adminActivityLogFixture = [
  {
    at: "Aujourd'hui 14:52",
    who: "Modou",
    text: "a validé la commande LM-2614 et généré la facture.",
  },
  {
    at: "Aujourd'hui 13:20",
    who: "Prime",
    text: "a publié 4 nouveaux produits dans « Papeterie ».",
  },
  {
    at: "Aujourd'hui 11:07",
    who: "Système",
    text: "a synchronisé 128 avis clients depuis le CRM LMIH.",
  },
  { at: "Hier 17:44", who: "Fatou", text: "a créé le code promo RENTREE20 (−20 %, papeterie)." },
  { at: "Hier 15:31", who: "Modou", text: "a approuvé la candidature revendeur de Tech Kaolack." },
  {
    at: "Hier 09:12",
    who: "Ibrahima",
    text: "a clôturé le ticket SAV SAV-0426 (batteries remplacées).",
  },
];
