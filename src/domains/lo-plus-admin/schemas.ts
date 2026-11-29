import { z } from "zod";

/** Schémas des réponses du back-office LO+ (routes /v1/admin/lo-plus/*). */

const tone = z.string();
const tierCode = z.enum(["BLEU", "SILVER", "GOLD", "PLATINUM"]);

/* ---------- Profil ---------- */

export const profileSchema = z.object({
  current: z.object({
    id: z.string(),
    name: z.string(),
    role: z.string(),
    noPerso: z.boolean(),
    pv: z.string().nullable(),
  }),
  rights: z.array(z.string()),
  profiles: z.array(z.object({ id: z.string(), name: z.string(), role: z.string() })),
  actionLabels: z.record(z.string()),
  matrix: z.array(z.object({ id: z.string(), acts: z.array(z.string()), noPerso: z.boolean() })),
  badges: z.object({ clients: z.number(), litiges: z.number(), cadeaux: z.number() }),
});
export type LoPlusProfile = z.infer<typeof profileSchema>;

/* ---------- Briques partagées ---------- */

const blockSchema = z.object({
  type: z.string(),
  label: z.string(),
  short: z.string(),
  tone,
  help: z.string(),
  motif: z.string(),
  byName: z.string(),
  at: z.string(),
  definitive: z.boolean(),
  hoursLeft: z.number().nullable(),
  overdue: z.boolean(),
});
export type CardBlockView = z.infer<typeof blockSchema>;

export const giftSummarySchema = z.object({
  id: z.string(),
  code: z.string(),
  amountXof: z.number(),
  balanceXof: z.number(),
  format: z.enum(["DIGITAL", "PHYSICAL"]),
  status: z.string(),
  statusLabel: z.string(),
  statusTone: tone,
  buyerName: z.string().nullable(),
  beneficiaryName: z.string(),
  soldOn: z.string(),
  activatedOn: z.string().nullable(),
  validUntil: z.string(),
  pv: z.string(),
  disputeId: z.string().nullable(),
});
export type GiftSummary = z.infer<typeof giftSummarySchema>;

const adjustmentSchema = z.object({
  id: z.string(),
  clientId: z.string(),
  clientName: z.string(),
  points: z.number(),
  valueXof: z.number(),
  motif: z.string(),
  byName: z.string(),
  at: z.string(),
  status: z.enum(["attente", "valide", "refuse"]),
  decidedByName: z.string().nullable(),
  decidedAt: z.string().nullable(),
  mine: z.boolean(),
  canDecide: z.boolean(),
  why: z.string().nullable(),
});
export type AdjustmentView = z.infer<typeof adjustmentSchema>;

const disputeSummarySchema = z.object({
  id: z.string(),
  at: z.string(),
  byName: z.string(),
  status: z.enum(["ouvert", "instruction", "fonde", "rejete"]),
  statusLabel: z.string(),
  statusTone: tone,
  motif: z.string(),
  motifLabel: z.string(),
  amountXof: z.number(),
  cardId: z.string(),
  cardCode: z.string(),
  declarantName: z.string(),
  ageHours: z.number(),
  mine: z.boolean(),
});
export type DisputeSummary = z.infer<typeof disputeSummarySchema>;

const auditSchema = z.object({
  id: z.string(),
  at: z.string(),
  user: z.string(),
  type: z.string(),
  ref: z.string(),
  message: z.string(),
  severity: z.enum(["info", "warn", "critical"]),
});

/* ---------- Tableau de bord ---------- */

export const dashboardSchema = z.object({
  today: z.string(),
  now: z.string(),
  masked: z.boolean(),
  kpis: z.object({
    clients: z.number(),
    activeClients: z.number(),
    pointsInCirculation: z.number(),
    liabilityXof: z.number(),
    pointValueXof: z.number(),
    conversionRate: z.number(),
    pointsConverted: z.number(),
    pointsIssued: z.number(),
    expirationRate: z.number(),
    pointsExpired: z.number(),
    revenueXof: z.number(),
  }),
  tiles: z.object({
    disputesOpen: z.number(),
    disputesInstruction: z.number(),
    disputedXof: z.number(),
    frozenGiftCards: z.number(),
    suspendedGiftCards: z.number(),
    blockedLoyaltyCards: z.number(),
    definitiveBlocks: z.number(),
    giftLiabilityXof: z.number(),
    giftToActivate: z.number(),
  }),
  todo: z.object({
    adjustments: z.array(adjustmentSchema),
    disputes: z.array(disputeSummarySchema),
    giftCardsToActivate: z.array(giftSummarySchema),
    canActivate: z.boolean(),
    whyActivate: z.string().nullable(),
    frozenGiftCards: z.array(giftSummarySchema.extend({ reason: z.string() })),
    blockedCards: z.array(
      z.object({
        clientId: z.string(),
        clientName: z.string(),
        cardNumber: z.string(),
        block: blockSchema.nullable(),
      }),
    ),
    canBlock: z.boolean(),
    expiring: z.array(
      z.object({
        clientId: z.string(),
        clientName: z.string(),
        points: z.number(),
        firstDate: z.string(),
        days: z.number(),
        balance: z.number().nullable(),
      }),
    ),
    debts: z.array(z.object({ clientId: z.string(), clientName: z.string(), debt: z.number() })),
    alerteExpirationJours: z.number(),
    seuilAjustement: z.number(),
  }),
  tiers: z.array(
    z.object({
      code: tierCode,
      name: z.string(),
      color: z.string(),
      minSpendXof: z.number(),
      clients: z.number(),
      percent: z.number(),
      points: z.number().nullable(),
      validity: z.number(),
      multiplier: z.number(),
    }),
  ),
  activity: z.array(auditSchema),
  canAudit: z.boolean(),
  shortcuts: z.object({
    catalogue: z.number(),
    giftLiabilityXof: z.number(),
    referralsRegistered: z.number(),
  }),
});
export type Dashboard = z.infer<typeof dashboardSchema>;

/* ---------- Clients ---------- */

export const clientRowSchema = z.object({
  id: z.string(),
  name: z.string(),
  initials: z.string(),
  cardNumber: z.string(),
  phone: z.string().nullable(),
  tierCode,
  tierName: z.string(),
  points: z.number().nullable(),
  pointsValueXof: z.number().nullable(),
  pendingPoints: z.number(),
  expiringPoints: z.number(),
  debtPoints: z.number(),
  spend12mXof: z.number(),
  nextTierName: z.string().nullable(),
  remainingXof: z.number(),
  percent: z.number(),
  lastPurchase: z.string().nullable(),
  block: blockSchema.nullable(),
  pendingAdjustment: z.object({ points: z.number() }).nullable(),
  lmcare: z.boolean(),
  migrated: z.boolean(),
});
export type ClientRow = z.infer<typeof clientRowSchema>;

export const clientListSchema = z.object({
  total: z.number(),
  rows: z.array(clientRowSchema),
  counts: z.object({
    expire: z.number(),
    dette: z.number(),
    attente: z.number(),
    lmcare: z.number(),
  }),
  pendingAdjustments: z.number(),
  seuilAjustement: z.number(),
  masked: z.boolean(),
});
export type ClientList = z.infer<typeof clientListSchema>;

export const clientDetailSchema = clientRowSchema.extend({
  email: z.string().nullable(),
  commune: z.string(),
  birthDate: z.string().nullable(),
  createdAt: z.string(),
  channel: z.string(),
  lmcareName: z.string().nullable(),
  referralCode: z.string(),
  referredBy: z.string().nullable(),
  tier: z.object({
    code: tierCode,
    name: z.string(),
    multiplier: z.number(),
    validity: z.number(),
    birthdayVoucherXof: z.number(),
  }),
  lots: z.array(
    z.object({
      id: z.string(),
      acquiredOn: z.string(),
      expiresOn: z.string(),
      points: z.number(),
      remaining: z.number(),
      source: z.string(),
      daysLeft: z.number(),
    }),
  ),
  movements: z.array(
    z.object({
      id: z.string(),
      date: z.string(),
      type: z.string(),
      label: z.string(),
      points: z.number(),
      balanceAfter: z.number(),
    }),
  ),
  pending: z.array(
    z.object({ id: z.string(), label: z.string(), points: z.number(), creditOn: z.string() }),
  ),
  oldCards: z.array(z.object({ number: z.string(), until: z.string(), motif: z.string() })),
  referrals: z.array(
    z.object({
      id: z.string(),
      name: z.string(),
      status: z.enum(["REGISTERED", "ACTIVE"]),
      date: z.string(),
      points: z.number(),
    }),
  ),
  badges: z.array(
    z.object({
      code: z.string(),
      label: z.string(),
      condition: z.string(),
      icon: z.string(),
      earnedOn: z.string().nullable(),
    }),
  ),
  giftCards: z.array(giftSummarySchema.extend({ role: z.string() })),
  adjustments: z.array(adjustmentSchema),
  rights: z.object({
    adjust: z.boolean(),
    block: z.boolean(),
    gel: z.boolean(),
    decide: z.boolean(),
    whyAdjust: z.string().nullable(),
    whyBlock: z.string().nullable(),
  }),
  seuilAjustement: z.number(),
  quatreYeux: z.boolean(),
});
export type ClientDetail = z.infer<typeof clientDetailSchema>;

export const adjustmentResultSchema = z.object({
  applied: z.boolean(),
  client: clientDetailSchema,
});

/* ---------- Cartes cadeaux ---------- */

export const giftListSchema = z.object({
  kpis: z.object({
    soldCount: z.number(),
    soldXof: z.number(),
    usedXof: z.number(),
    liabilityXof: z.number(),
    toActivate: z.number(),
    frozen: z.number(),
    suspended: z.number(),
    blocked: z.number(),
    digital: z.number(),
    physical: z.number(),
  }),
  byValue: z.array(z.object({ value: z.number(), count: z.number() })),
  counts: z.record(z.number()),
  rows: z.array(giftSummarySchema),
});
export type GiftList = z.infer<typeof giftListSchema>;

const actorStamp = { byName: z.string(), at: z.string(), motif: z.string() };

export const giftDetailSchema = giftSummarySchema.extend({
  deliveryChannel: z.string(),
  message: z.string().nullable(),
  people: z.array(
    z.object({ role: z.string(), name: z.string().nullable(), phone: z.string().nullable() }),
  ),
  usages: z.array(
    z.object({
      id: z.string(),
      at: z.string(),
      amountXof: z.number(),
      channel: z.string(),
      balanceAfterXof: z.number(),
      method: z.enum(["qr", "code", "app"]),
      terminal: z.string().nullable(),
      disputeId: z.string().nullable(),
      contestable: z.boolean(),
    }),
  ),
  failedChecks: z.number(),
  maxChecks: z.number(),
  freeze: z
    .object({
      kind: z.enum(["DOUTE", "SECURITE", "LITIGE"]),
      disputeId: z.string().optional(),
      ...actorStamp,
    })
    .nullable(),
  block: z.object({ type: z.enum(["perte", "vol", "fraude"]), ...actorStamp }).nullable(),
  suspension: z.object(actorStamp).nullable(),
  transfer: z
    .object({ toId: z.string(), toCode: z.string(), amountXof: z.number(), at: z.string() })
    .nullable(),
  replaces: z.string().nullable(),
  disputes: z.array(
    z.object({ id: z.string(), status: z.string(), amountXof: z.number(), at: z.string() }),
  ),
  actions: z.object({
    activate: z.boolean(),
    suspend: z.boolean(),
    reactivate: z.boolean(),
    freeze: z.boolean(),
    unfreeze: z.boolean(),
    block: z.boolean(),
    reissue: z.boolean(),
    dispute: z.boolean(),
  }),
});
export type GiftDetail = z.infer<typeof giftDetailSchema>;

/* ---------- Litiges ---------- */

export const disputeListSchema = z.object({
  kpis: z.object({
    open: z.number(),
    instruction: z.number(),
    disputedXof: z.number(),
    founded: z.number(),
    rejected: z.number(),
    blocks: z.number(),
  }),
  counts: z.object({
    ouvert: z.number(),
    instruction: z.number(),
    fonde: z.number(),
    rejete: z.number(),
  }),
  rows: z.array(disputeSummarySchema),
  blocks: z.array(
    z.object({
      kind: z.enum(["cadeau", "fidelite"]),
      id: z.string(),
      label: z.string(),
      family: z.enum(["temp", "cli", "def"]),
      statusLabel: z.string(),
      statusTone: tone,
      motif: z.string(),
      at: z.string(),
      amountXof: z.number().nullable(),
    }),
  ),
  motifs: z.record(z.string()),
  channels: z.record(z.string()),
  canOpen: z.boolean(),
});
export type DisputeList = z.infer<typeof disputeListSchema>;

export const disputeDetailSchema = disputeSummarySchema.extend({
  detail: z.string().nullable(),
  declarantPhone: z.string().nullable(),
  channelLabel: z.string(),
  notes: z.array(
    z.object({ at: z.string(), by: z.string(), text: z.string(), byName: z.string() }),
  ),
  decision: z
    .object({
      text: z.string(),
      by: z.string(),
      at: z.string(),
      blocked: z.boolean(),
      byName: z.string(),
    })
    .nullable(),
  card: giftSummarySchema.nullable(),
  usage: z
    .object({
      at: z.string(),
      amountXof: z.number(),
      channel: z.string(),
      method: z.enum(["qr", "code", "app"]),
      terminal: z.string().nullable(),
      balanceAfterXof: z.number(),
    })
    .nullable(),
  clues: z.array(z.object({ side: z.enum(["lo", "client", "neutre"]), text: z.string() })),
  trail: z.array(
    z.object({
      at: z.string(),
      user: z.string(),
      type: z.string(),
      message: z.string(),
      severity: z.string(),
    }),
  ),
  canNote: z.boolean(),
  canDecide: z.boolean(),
  whyNotDecide: z.string().nullable(),
});
export type DisputeDetail = z.infer<typeof disputeDetailSchema>;

/* ---------- Catalogue, parrainage, badges ---------- */

export const catalogueSchema = z.object({
  canEdit: z.boolean(),
  why: z.string().nullable(),
  pointValueXof: z.number(),
  activeCount: z.number(),
  items: z.array(
    z.object({
      id: z.string(),
      icon: z.string(),
      category: z.string(),
      title: z.string(),
      description: z.string(),
      points: z.number(),
      stock: z.number().nullable(),
      freeValue: z.boolean(),
      active: z.boolean(),
      valueXof: z.number(),
    }),
  ),
});
export type Catalogue = z.infer<typeof catalogueSchema>;

export const referralsSchema = z.object({
  rules: z.object({
    referrerPoints: z.number(),
    refereePoints: z.number(),
    minPurchaseXof: z.number(),
    sharePoints: z.number(),
  }),
  kpis: z.object({
    total: z.number(),
    active: z.number(),
    registered: z.number(),
    pointsGiven: z.number(),
    referrers: z.number(),
  }),
  rows: z.array(
    z.object({
      id: z.string(),
      referrerId: z.string(),
      referrerName: z.string(),
      referrerCode: z.string(),
      refereeName: z.string(),
      status: z.enum(["REGISTERED", "ACTIVE"]),
      date: z.string(),
      points: z.number(),
    }),
  ),
});
export type Referrals = z.infer<typeof referralsSchema>;

export const gamificationSchema = z.object({
  clients: z.number(),
  badges: z.array(
    z.object({
      code: z.string(),
      label: z.string(),
      condition: z.string(),
      points: z.number(),
      icon: z.string(),
      holders: z.number(),
    }),
  ),
  challenges: z.array(
    z.object({
      code: z.string(),
      label: z.string(),
      reward: z.string(),
      frequency: z.enum(["MONTHLY", "ONCE"]),
      target: z.number(),
      unit: z.string(),
      completed: z.number(),
    }),
  ),
});
export type Gamification = z.infer<typeof gamificationSchema>;

/* ---------- Règles et configuration ---------- */

export const rulesSchema = z.object({
  tiers: z.array(
    z.object({
      code: tierCode,
      name: z.string(),
      color: z.string(),
      minSpendXof: z.number(),
      thresholdLabel: z.string(),
      multiplier: z.number(),
      pointsValidityMonths: z.number(),
      birthdayVoucherXof: z.number(),
      shipping: z.string(),
      sav: z.string(),
      benefits: z.array(z.string()),
    }),
  ),
  events: z.array(
    z.object({
      code: z.string(),
      label: z.string(),
      multiplier: z.number(),
      condition: z.string(),
    }),
  ),
  cumul: z.enum(["max", "produit"]),
  trancheXof: z.number(),
  pointValueXof: z.number(),
  seuilAccessoireXof: z.number(),
  delaiCreditH: z.number(),
});
export type Rules = z.infer<typeof rulesSchema>;

export const simulationSchema = z.object({
  tierName: z.string(),
  basePoints: z.number(),
  tierMultiplier: z.number(),
  eventMultiplier: z.number(),
  points: z.number(),
  valueXof: z.number(),
  carryXof: z.number(),
  events: z.array(z.string()),
  formula: z.string(),
});
export type Simulation = z.infer<typeof simulationSchema>;

export const configSchema = z.object({
  canEdit: z.boolean(),
  why: z.string().nullable(),
  groups: z.array(
    z.object({
      title: z.string(),
      items: z.array(
        z.object({
          key: z.string(),
          label: z.string(),
          help: z.string(),
          type: z.enum(["int", "select", "bool", "text"]),
          unit: z.string().nullable(),
          min: z.number().nullable(),
          max: z.number().nullable(),
          options: z.array(z.tuple([z.string(), z.string()])).nullable(),
          value: z.union([z.number(), z.string(), z.boolean()]),
        }),
      ),
    }),
  ),
  tiers: z.array(
    z.object({
      code: tierCode,
      name: z.string(),
      color: z.string(),
      minSpendXof: z.number(),
      multiplier: z.number(),
      validity: z.number(),
      birthdayVoucherXof: z.number(),
      shipping: z.string(),
    }),
  ),
  examples: z.array(
    z.object({
      code: tierCode,
      name: z.string(),
      color: z.string(),
      points: z.number(),
      valueXof: z.number(),
    }),
  ),
});
export type Config = z.infer<typeof configSchema>;

export const configPreviewSchema = z.object({
  errors: z.record(z.string()),
  changes: z.array(
    z.object({ key: z.string(), label: z.string(), before: z.string(), after: z.string() }),
  ),
  warnings: z.array(z.string()),
  securityOff: z.boolean(),
  liability: z
    .object({ points: z.number(), beforeXof: z.number(), afterXof: z.number() })
    .nullable(),
});
export type ConfigPreview = z.infer<typeof configPreviewSchema>;

export const configSavedSchema = z.object({ applied: z.number(), config: configSchema });

/* ---------- Journal d'audit chaîné ---------- */

export const chainIntegritySchema = z.object({
  valid: z.boolean(),
  totalEntries: z.number(),
  invalidIndex: z.number().nullable(),
  invalidEntryId: z.string().nullable(),
  message: z.string(),
});
export type ChainIntegrity = z.infer<typeof chainIntegritySchema>;

export const auditEntrySchema = z.object({
  id: z.string(),
  seq: z.number(),
  at: z.string(),
  user: z.string(),
  type: z.string(),
  ref: z.string(),
  message: z.string(),
  severity: z.enum(["info", "warn", "critical"]),
  prevHash: z.string(),
  hash: z.string(),
  tampered: z.boolean().optional(),
});
export type ChainedAuditItem = z.infer<typeof auditEntrySchema>;

export const auditListSchema = z.object({
  entries: z.array(auditEntrySchema),
  totalCount: z.number(),
  filteredCount: z.number(),
  chainIntegrity: chainIntegritySchema,
});
export type AuditList = z.infer<typeof auditListSchema>;

/* ---------- Paiements en ligne & Rapprochement ---------- */

export const onlinePaymentSchema = z.object({
  id: z.string(),
  provider: z.enum(["WAVE", "ORANGE_MONEY", "FREE_MONEY", "CB"]),
  transactionRef: z.string(),
  orderRef: z.string().nullable(),
  customerName: z.string(),
  customerPhone: z.string(),
  amountXof: z.number(),
  feeXof: z.number(),
  receivedAt: z.string(),
  status: z.enum(["RAPPROCHE", "A_VERIFIER", "ORPHELIN", "RECU"]),
  reconciledAt: z.string().nullable(),
  reconciledBy: z.string().nullable(),
  notes: z.string().optional(),
});
export type OnlinePaymentItem = z.infer<typeof onlinePaymentSchema>;

export const paymentsListSchema = z.object({
  payments: z.array(onlinePaymentSchema),
  kpis: z.object({
    totalVolumeXof: z.number(),
    totalFeesXof: z.number(),
    reconciledCount: z.number(),
    pendingCount: z.number(),
    orphanCount: z.number(),
    reconciliationRate: z.number(),
  }),
});
export type PaymentsList = z.infer<typeof paymentsListSchema>;

/* ---------- Rapports et passif financier ---------- */

export const loyaltyReportsSchema = z.object({
  kpis: z.object({
    passifTotalXof: z.number(),
    pointsActifs: z.number(),
    pointsEmis30j: z.number(),
    pointsConsommes30j: z.number(),
    pointsExpires30j: z.number(),
    tauxRedemption: z.number(),
    valeurPointXof: z.number(),
    dureeValiditeMois: z.number(),
  }),
  byTier: z.array(
    z.object({
      tierCode: z.string(),
      tierName: z.string(),
      color: z.string(),
      memberCount: z.number(),
      pointsSum: z.number(),
      passifXof: z.number(),
      avgSpendXof: z.number(),
    }),
  ),
  byPointOfSale: z.array(
    z.object({
      pvCode: z.string(),
      pvName: z.string(),
      pointsEmis: z.number(),
      pointsConsommes: z.number(),
      volumeVentesXof: z.number(),
    }),
  ),
  monthlyHistory: z.array(
    z.object({
      month: z.string(),
      emis: z.number(),
      consommes: z.number(),
      expires: z.number(),
      passifFinDeMoisXof: z.number(),
    }),
  ),
});
export type LoyaltyReports = z.infer<typeof loyaltyReportsSchema>;

/* ---------- Livraisons LO+ ---------- */

export const loDeliverySchema = z.object({
  id: z.string(),
  orderRef: z.string(),
  customerName: z.string(),
  customerPhone: z.string(),
  address: z.string(),
  city: z.string(),
  itemsSummary: z.string(),
  totalXof: z.number(),
  pendingPoints: z.number(),
  status: z.enum(["EN_ATTENTE_LIVRAISON", "LIVRE", "RETOURNE"]),
  otpCode: z.string(),
  carrier: z.string(),
  deliveredAt: z.string().nullable(),
  pointsCreditedAt: z.string().nullable(),
  hoursUntilCredit: z.number().nullable(),
});
export type LoDeliveryItem = z.infer<typeof loDeliverySchema>;

export const deliveriesListSchema = z.object({
  deliveries: z.array(loDeliverySchema),
  pendingCount: z.number(),
  deliveredCount: z.number(),
});
export type DeliveriesList = z.infer<typeof deliveriesListSchema>;

/* ---------- Horloge de simulation (Time Travel) ---------- */

export const virtualTimeSchema = z.object({
  iso: z.string(),
  display: z.string(),
  offsetHours: z.number(),
});
export type VirtualTime = z.infer<typeof virtualTimeSchema>;


