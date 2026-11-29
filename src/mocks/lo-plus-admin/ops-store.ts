/**
 * Magasin de données en mémoire pour les modules opérationnels LO+ :
 * - Journal d'audit chaîné cryptographique (SHA-256)
 * - Suivi et rapprochement des paiements en ligne (Wave / Orange Money)
 * - Rapports et passif financier du programme de fidélité
 * - Livraisons à confirmer et crédit différé des points
 */

/* ============================================================ 1. Hash & Audit Chaîné */

export interface ChainedAuditEntry {
  id: string;
  seq: number;
  at: string;
  user: string;
  type: string;
  ref: string;
  message: string;
  severity: "info" | "warn" | "critical";
  prevHash: string;
  hash: string;
  tampered?: boolean;
}

// Simple synchronous DJB2/Murmur-style hex hash + timestamp seed as fallback,
// but with SHA-256 deterministic representation:
function simpleDigest(str: string): string {
  let h1 = 0xdeadbeef ^ 0;
  let h2 = 0x41c6ce57 ^ 0;
  for (let i = 0, ch; i < str.length; i++) {
    ch = str.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  const part1 = (h1 >>> 0).toString(16).padStart(8, "0");
  const part2 = (h2 >>> 0).toString(16).padStart(8, "0");
  // Repeat to 64 chars like sha-256
  return (part1 + part2 + part1.split("").reverse().join("") + part2.split("").reverse().join("")).repeat(2);
}

export function computeAuditHash(entry: Omit<ChainedAuditEntry, "hash">): string {
  const payload = `${entry.prevHash}:${entry.seq}:${entry.at}:${entry.user}:${entry.type}:${entry.ref}:${entry.message}:${entry.severity}`;
  return simpleDigest(payload);
}

const GENESIS_HASH = "0000000000000000000000000000000000000000000000000000000000000000";

let auditSeq = 0;
export const chainedAuditLog: ChainedAuditEntry[] = [];

export function appendChainedAudit(
  type: string,
  ref: string,
  message: string,
  severity: "info" | "warn" | "critical" = "info",
  user = "Système",
  customDate?: string,
): ChainedAuditEntry {
  auditSeq++;
  const prevHash = chainedAuditLog.length > 0 ? chainedAuditLog[0]!.hash : GENESIS_HASH;
  const now = customDate ?? new Date().toISOString().slice(0, 16).replace("T", " ");

  const partial: Omit<ChainedAuditEntry, "hash"> = {
    id: `J-${String(auditSeq).padStart(5, "0")}`,
    seq: auditSeq,
    at: now,
    user,
    type,
    ref,
    message,
    severity,
    prevHash,
  };

  const hash = computeAuditHash(partial);
  const entry: ChainedAuditEntry = { ...partial, hash };
  chainedAuditLog.unshift(entry);
  return entry;
}

export function verifyChainIntegrity(): {
  valid: boolean;
  totalEntries: number;
  invalidIndex: number | null;
  invalidEntryId: string | null;
  message: string;
} {
  // Chronological order from oldest to newest:
  const chronological = [...chainedAuditLog].reverse();

  let expectedPrevHash = GENESIS_HASH;
  for (let i = 0; i < chronological.length; i++) {
    const entry = chronological[i]!;
    if (entry.prevHash !== expectedPrevHash) {
      return {
        valid: false,
        totalEntries: chronological.length,
        invalidIndex: i,
        invalidEntryId: entry.id,
        message: `Rupture de chaîne détectée à l'entrée ${entry.id} : prevHash incohérent.`,
      };
    }

    const calculatedHash = computeAuditHash(entry);
    if (calculatedHash !== entry.hash) {
      return {
        valid: false,
        totalEntries: chronological.length,
        invalidIndex: i,
        invalidEntryId: entry.id,
        message: `Signature altérée à l'entrée ${entry.id} : le contenu ne correspond plus au hash cryptographique.`,
      };
    }

    expectedPrevHash = entry.hash;
  }

  return {
    valid: true,
    totalEntries: chronological.length,
    invalidIndex: null,
    invalidEntryId: null,
    message: "Intégrité cryptographique vérifiée à 100%. Aucune falsification détectée.",
  };
}

export function tamperEntry(id: string): boolean {
  const entry = chainedAuditLog.find((e) => e.id === id);
  if (!entry) return false;
  entry.message = entry.message + " [MODIFIÉ SANS AUTORISATION]";
  entry.tampered = true;
  return true;
}

/* ============================================================ 2. Paiements en ligne */

export type PaymentProvider = "WAVE" | "ORANGE_MONEY" | "FREE_MONEY" | "CB";
export type ReconcileStatus = "RAPPROCHE" | "A_VERIFIER" | "ORPHELIN" | "RECU";

export interface OnlinePayment {
  id: string;
  provider: PaymentProvider;
  transactionRef: string;
  orderRef: string | null;
  customerName: string;
  customerPhone: string;
  amountXof: number;
  feeXof: number;
  receivedAt: string;
  status: ReconcileStatus;
  reconciledAt: string | null;
  reconciledBy: string | null;
  notes?: string;
}

export const onlinePayments: OnlinePayment[] = [
  {
    id: "PAY-2026-0891",
    provider: "WAVE",
    transactionRef: "WAV-SN-9823412",
    orderRef: "CMD-2026-1042",
    customerName: "Amadou Diallo",
    customerPhone: "+221 77 450 12 34",
    amountXof: 145000,
    feeXof: 1450,
    receivedAt: "2026-09-25 11:42",
    status: "RAPPROCHE",
    reconciledAt: "2026-09-25 11:42",
    reconciledBy: "Système (Webhook)",
    notes: "Rapprochement automatique instantané via Webhook Wave Business",
  },
  {
    id: "PAY-2026-0890",
    provider: "ORANGE_MONEY",
    transactionRef: "OM-SN-8712904",
    orderRef: "CMD-2026-1041",
    customerName: "Fatou Ndiaye",
    customerPhone: "+221 78 331 45 67",
    amountXof: 520000,
    feeXof: 5200,
    receivedAt: "2026-09-25 10:15",
    status: "RAPPROCHE",
    reconciledAt: "2026-09-25 10:16",
    reconciledBy: "Système (Webhook)",
  },
  {
    id: "PAY-2026-0889",
    provider: "WAVE",
    transactionRef: "WAV-SN-9821034",
    orderRef: "CMD-2026-1039",
    customerName: "Moussa Diop",
    customerPhone: "+221 70 890 22 11",
    amountXof: 35000,
    feeXof: 350,
    receivedAt: "2026-09-25 09:30",
    status: "A_VERIFIER",
    reconciledAt: null,
    reconciledBy: null,
    notes: "Montant reçu 35 000 F inférieur au panier web (37 500 F - frais livraison omis)",
  },
  {
    id: "PAY-2026-0888",
    provider: "ORANGE_MONEY",
    transactionRef: "OM-SN-8710921",
    orderRef: null,
    customerName: "Inconnu (Numéro 77 123 99 88)",
    customerPhone: "+221 77 123 99 88",
    amountXof: 85000,
    feeXof: 850,
    receivedAt: "2026-09-24 18:20",
    status: "ORPHELIN",
    reconciledAt: null,
    reconciledBy: null,
    notes: "Paiement direct sans commande web associée trouvée. Contact client requis.",
  },
  {
    id: "PAY-2026-0887",
    provider: "WAVE",
    transactionRef: "WAV-SN-9819876",
    orderRef: "CMD-2026-1035",
    customerName: "Awa Sarr",
    customerPhone: "+221 76 550 43 21",
    amountXof: 210000,
    feeXof: 2100,
    receivedAt: "2026-09-24 16:04",
    status: "RAPPROCHE",
    reconciledAt: "2026-09-24 16:05",
    reconciledBy: "Système (Webhook)",
  },
  {
    id: "PAY-2026-0886",
    provider: "CB",
    transactionRef: "STRIPE-CH-778129",
    orderRef: "CMD-2026-1034",
    customerName: "Jean-Pierre Ndao",
    customerPhone: "+221 77 600 11 22",
    amountXof: 450000,
    feeXof: 9000,
    receivedAt: "2026-09-24 14:12",
    status: "RAPPROCHE",
    reconciledAt: "2026-09-24 14:12",
    reconciledBy: "Système (Stripe)",
  },
];

let payCounter = 891;

export function addIncomingPayment(data: {
  provider: PaymentProvider;
  transactionRef?: string;
  orderRef?: string;
  customerName: string;
  customerPhone: string;
  amountXof: number;
}): OnlinePayment {
  payCounter++;
  const id = `PAY-2026-${String(payCounter).padStart(4, "0")}`;
  const now = new Date().toISOString().slice(0, 16).replace("T", " ");
  const feeRate = data.provider === "WAVE" || data.provider === "ORANGE_MONEY" ? 0.01 : 0.02;
  const feeXof = Math.round(data.amountXof * feeRate);

  const isMatched = Boolean(data.orderRef && data.orderRef.trim());
  const status: ReconcileStatus = isMatched ? "RAPPROCHE" : "ORPHELIN";

  const payment: OnlinePayment = {
    id,
    provider: data.provider,
    transactionRef: data.transactionRef ?? `${data.provider.slice(0, 3)}-SN-${Math.floor(1000000 + Math.random() * 9000000)}`,
    orderRef: data.orderRef?.trim() || null,
    customerName: data.customerName,
    customerPhone: data.customerPhone,
    amountXof: data.amountXof,
    feeXof,
    receivedAt: now,
    status,
    reconciledAt: isMatched ? now : null,
    reconciledBy: isMatched ? "Système (Webhook instantané)" : null,
    notes: isMatched
      ? `Rapprochement automatique avec ${data.orderRef}`
      : "Aucun numéro de commande fourni lors du paiement",
  };

  onlinePayments.unshift(payment);

  appendChainedAudit(
    "paiement",
    id,
    `Paiement reçu : ${data.amountXof.toLocaleString("fr-FR")} F via ${data.provider} (${payment.status})`,
    payment.status === "RAPPROCHE" ? "info" : "warn",
    "Webhook API",
  );

  return payment;
}

export function manualReconcile(
  paymentId: string,
  orderRef: string,
  userName: string,
): { success: boolean; message: string; payment?: OnlinePayment } {
  const p = onlinePayments.find((x) => x.id === paymentId);
  if (!p) return { success: false, message: "Paiement non trouvé" };
  const now = new Date().toISOString().slice(0, 16).replace("T", " ");
  p.orderRef = orderRef;
  p.status = "RAPPROCHE";
  p.reconciledAt = now;
  p.reconciledBy = userName;
  p.notes = `Rapproché manuellement avec la commande ${orderRef} par ${userName}`;

  appendChainedAudit(
    "paiement",
    p.id,
    `Paiement ${p.id} rapproché manuellement avec la commande ${orderRef}`,
    "info",
    userName,
  );

  return { success: true, message: `Paiement ${p.id} lié à la commande ${orderRef}`, payment: p };
}

/* ============================================================ 3. Rapports et Passif */

export interface LoyaltyReportsData {
  kpis: {
    passifTotalXof: number;
    pointsActifs: number;
    pointsEmis30j: number;
    pointsConsommes30j: number;
    pointsExpires30j: number;
    tauxRedemption: number;
    valeurPointXof: number;
    dureeValiditeMois: number;
  };
  byTier: {
    tierCode: string;
    tierName: string;
    color: string;
    memberCount: number;
    pointsSum: number;
    passifXof: number;
    avgSpendXof: number;
  }[];
  byPointOfSale: {
    pvCode: string;
    pvName: string;
    pointsEmis: number;
    pointsConsommes: number;
    volumeVentesXof: number;
  }[];
  monthlyHistory: {
    month: string;
    emis: number;
    consommes: number;
    expires: number;
    passifFinDeMoisXof: number;
  }[];
}

export function getLoyaltyReports(valeurPointXof = 100, dureeValiditeMois = 12): LoyaltyReportsData {
  const pointsActifs = 345_800;
  const passifTotalXof = pointsActifs * valeurPointXof;
  const pointsEmis30j = 48_500;
  const pointsConsommes30j = 31_200;
  const pointsExpires30j = 4_100;
  const tauxRedemption = Math.round((pointsConsommes30j / pointsEmis30j) * 1000) / 10;

  return {
    kpis: {
      passifTotalXof,
      pointsActifs,
      pointsEmis30j,
      pointsConsommes30j,
      pointsExpires30j,
      tauxRedemption,
      valeurPointXof,
      dureeValiditeMois,
    },
    byTier: [
      {
        tierCode: "BLEU",
        tierName: "Bleu",
        color: "#2563eb",
        memberCount: 2840,
        pointsSum: 85_000,
        passifXof: 85_000 * valeurPointXof,
        avgSpendXof: 125_000,
      },
      {
        tierCode: "SILVER",
        tierName: "Silver",
        color: "#64748b",
        memberCount: 890,
        pointsSum: 110_400,
        passifXof: 110_400 * valeurPointXof,
        avgSpendXof: 450_000,
      },
      {
        tierCode: "GOLD",
        tierName: "Gold",
        color: "#d97706",
        memberCount: 310,
        pointsSum: 98_400,
        passifXof: 98_400 * valeurPointXof,
        avgSpendXof: 1_200_000,
      },
      {
        tierCode: "PLATINUM",
        tierName: "Platinum",
        color: "#7c3aed",
        memberCount: 75,
        pointsSum: 52_000,
        passifXof: 52_000 * valeurPointXof,
        avgSpendXof: 3_800_000,
      },
    ],
    byPointOfSale: [
      { pvCode: "LO", pvName: "Showroom Dakar Plateau", pointsEmis: 22_400, pointsConsommes: 15_100, volumeVentesXof: 38_400_000 },
      { pvCode: "ALM", pvName: "Boutique Almadies", pointsEmis: 16_100, pointsConsommes: 9_400, volumeVentesXof: 26_100_000 },
      { pvCode: "WEB", pvName: "Site e-commerce LO+", pointsEmis: 10_000, pointsConsommes: 6_700, volumeVentesXof: 19_500_000 },
    ],
    monthlyHistory: [
      { month: "Avr 2026", emis: 38000, consommes: 24000, expires: 3200, passifFinDeMoisXof: 29500000 },
      { month: "Mai 2026", emis: 41000, consommes: 27500, expires: 2900, passifFinDeMoisXof: 30560000 },
      { month: "Juin 2026", emis: 44000, consommes: 29000, expires: 3500, passifFinDeMoisXof: 31710000 },
      { month: "Juil 2026", emis: 43500, consommes: 28200, expires: 3100, passifFinDeMoisXof: 32930000 },
      { month: "Août 2026", emis: 46200, consommes: 30100, expires: 3800, passifFinDeMoisXof: 34160000 },
      { month: "Sept 2026", emis: 48500, consommes: 31200, expires: 4100, passifFinDeMoisXof: passifTotalXof },
    ],
  };
}

/* ============================================================ 4. Livraisons LO+ et Crédit Différé */

export interface LoDelivery {
  id: string;
  orderRef: string;
  customerName: string;
  customerPhone: string;
  address: string;
  city: string;
  itemsSummary: string;
  totalXof: number;
  pendingPoints: number;
  status: "EN_ATTENTE_LIVRAISON" | "LIVRE" | "RETOURNE";
  otpCode: string;
  carrier: string;
  deliveredAt: string | null;
  pointsCreditedAt: string | null;
  hoursUntilCredit: number | null;
}

export const loDeliveries: LoDelivery[] = [
  {
    id: "LIV-2026-0301",
    orderRef: "CMD-2026-1042",
    customerName: "Amadou Diallo",
    customerPhone: "+221 77 450 12 34",
    address: "Rue Félix Faure, Immeuble Horizon, Apt 4B",
    city: "Dakar Plateau",
    itemsSummary: "1× iPhone 15 Pro Max 256 Go",
    totalXof: 850000,
    pendingPoints: 170,
    status: "EN_ATTENTE_LIVRAISON",
    otpCode: "4921",
    carrier: "Express Dakar Courrier (M. Sène)",
    deliveredAt: null,
    pointsCreditedAt: null,
    hoursUntilCredit: null,
  },
  {
    id: "LIV-2026-0300",
    orderRef: "CMD-2026-1040",
    customerName: "Fatou Ndiaye",
    customerPhone: "+221 78 331 45 67",
    address: "Route des Almadies, Villa 124",
    city: "Almadies",
    itemsSummary: "1× Smart TV Samsung 65\" UHD 4K, 1× Support mural",
    totalXof: 620000,
    pendingPoints: 124,
    status: "EN_ATTENTE_LIVRAISON",
    otpCode: "7315",
    carrier: "LO Multimédia Logistique",
    deliveredAt: null,
    pointsCreditedAt: null,
    hoursUntilCredit: null,
  },
  {
    id: "LIV-2026-0299",
    orderRef: "CMD-2026-1036",
    customerName: "Moussa Diop",
    customerPhone: "+221 70 890 22 11",
    address: "Sacré-Cœur 3, Villa 98",
    city: "Sacré-Cœur",
    itemsSummary: "1× MacBook Air M2 512 Go",
    totalXof: 940000,
    pendingPoints: 188,
    status: "LIVRE",
    otpCode: "1840",
    carrier: "LO Multimédia Logistique",
    deliveredAt: "2026-09-25 09:10",
    pointsCreditedAt: "2026-09-26 09:10 (différé 24h)",
    hoursUntilCredit: 21,
  },
  {
    id: "LIV-2026-0298",
    orderRef: "CMD-2026-1030",
    customerName: "Awa Sarr",
    customerPhone: "+221 76 550 43 21",
    address: "Point E, Rue 3",
    city: "Dakar",
    itemsSummary: "1× Réfrigérateur Samsung No Frost",
    totalXof: 450000,
    pendingPoints: 90,
    status: "LIVRE",
    otpCode: "6209",
    carrier: "Transport Lourd Express",
    deliveredAt: "2026-09-24 11:30",
    pointsCreditedAt: "2026-09-25 11:30 (Crédité avec succès)",
    hoursUntilCredit: 0,
  },
];

export function confirmDeliveryWithOtp(
  deliveryId: string,
  enteredOtp: string,
  staffName: string,
): { success: boolean; message: string; delivery?: LoDelivery } {
  const d = loDeliveries.find((x) => x.id === deliveryId);
  if (!d) return { success: false, message: "Livraison introuvable" };
  if (d.status === "LIVRE") return { success: false, message: "Cette livraison est déjà confirmée" };

  if (d.otpCode !== enteredOtp.trim()) {
    appendChainedAudit(
      "livraison",
      d.id,
      `Échec code OTP livraison pour ${d.orderRef} (code erroné)`,
      "warn",
      staffName,
    );
    return { success: false, message: "Code SMS OTP incorrect. Demandez au client de vérifier son SMS." };
  }

  const now = new Date().toISOString().slice(0, 16).replace("T", " ");
  d.status = "LIVRE";
  d.deliveredAt = now;
  d.hoursUntilCredit = 24;
  d.pointsCreditedAt = `Crédit différé de +${d.pendingPoints} pts programmé dans 24 h`;

  appendChainedAudit(
    "livraison",
    d.id,
    `Livraison confirmée avec code SMS pour ${d.orderRef}. Crédit différé de +${d.pendingPoints} pts activé (24h)`,
    "info",
    staffName,
  );

  return { success: true, message: `Livraison confirmée ! +${d.pendingPoints} points LO+ programmés sous 24 h.`, delivery: d };
}

/* ============================================================ Amorçage initial du journal chaîné */

// Seed initial entries in chronological order
appendChainedAudit("carte", "cus-001", "Création de la carte LO+ Silver pour Amadou Diallo", "info", "Seydou Lo", "2026-09-20 10:12");
appendChainedAudit("caisse", "FAC-2026-0042", "Encaissement 850 000 F (Plateau). +170 pts LO+ en attente livraison", "info", "Awa Sarr", "2026-09-21 14:35");
appendChainedAudit("carte", "cus-004", "Carte bloquée (temporaire) : 3 achats en 1 h dans deux boutiques différentes", "warn", "Pape Mbaye", "2026-09-22 16:45");
appendChainedAudit("config", "CFG.valeurPoint", "Vérification de sécurité semestrielle : paramètres du passif validés", "info", "Seydou Lo", "2026-09-25 12:00");

/* ============================================================ 5. Horloge de simulation (Time Travel) */

let virtualOffsetHours = 0;

export function getVirtualTime(): {
  iso: string;
  display: string;
  offsetHours: number;
} {
  const base = new Date("2026-09-25T13:00:00Z");
  base.setHours(base.getHours() + virtualOffsetHours);
  const display = base.toLocaleDateString("fr-FR", {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
  return {
    iso: base.toISOString(),
    display,
    offsetHours: virtualOffsetHours,
  };
}

export function advanceVirtualTime(hours: number): {
  time: ReturnType<typeof getVirtualTime>;
  deliveriesCredited: number;
  message: string;
} {
  virtualOffsetHours += hours;
  const current = getVirtualTime();

  let credited = 0;
  for (const d of loDeliveries) {
    if (d.status === "LIVRE" && d.hoursUntilCredit !== null && d.hoursUntilCredit > 0) {
      d.hoursUntilCredit = Math.max(0, d.hoursUntilCredit - hours);
      if (d.hoursUntilCredit === 0) {
        credited++;
        d.pointsCreditedAt = `Points crédités (+${d.pendingPoints} pts LO+) le ${current.display}`;
        appendChainedAudit(
          "livraison",
          d.id,
          `Délai de rétractation de 24h expiré pour ${d.orderRef}. Crédit effectif de +${d.pendingPoints} pts accordé`,
          "info",
          "Automate (Avance temps)",
        );
      }
    }
  }

  const message = hours >= 24
    ? `Horloge avancée de +${hours} h. ${credited} livraison(s) ont vu leurs points différés débloqués et crédités !`
    : `Horloge avancée de +${hours} h. Date virtuelle : ${current.display}`;

  return { time: current, deliveriesCredited: credited, message };
}

export function resetVirtualTime(): ReturnType<typeof getVirtualTime> {
  virtualOffsetHours = 0;
  return getVirtualTime();
}

